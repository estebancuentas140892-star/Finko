/**
 * factura-ingreso.test.js - "Recibí", una pregunta a la vez, y su factura (ADR 381
 * D1, D3 y D5): de qué, cuánto, a dónde y cuándo. Después se abre, se corrige y se
 * borra, y el saldo de la cuenta siempre cuadra.
 */

import { test, expect } from '@playwright/test';
import { sembrar, estadoBase, leerEstado } from './helpers/estado.js';
import { CON_QUE, CUANDO, CUANTO, EN_QUE, MAS, aLaPregunta, cerrarFactura, guardarAMano, llenarAMano } from './helpers/registrar.js';

const cta = (id, nombre, saldo) => ({ id, nombre, banco: nombre, tipo: 'Ahorros', saldo, activa: true });
const CUENTAS = [cta('a', 'Bancolombia', 1_000_000), cta('b', 'Nequi', 200_000)];
const VENTA = { id: 'i', descripcion: 'Torta <b>', monto: 80_000, categoria: 'Venta', cuentaId: 'b', fecha: '2026-12-20' };
const factura = page => page.locator('#modal-factura[data-open]');
const teclas = async (page, ...ts) => { await aLaPregunta(page, CUANTO); for (const t of ts) await page.click(`#mano-teclas [data-tecla="${t}"]`); };
const poner = (page, valor) => page.click(`.preg-panel [data-valor="${valor}"]`);
const seguir = page => page.click('#mano-pie [data-action="mano-guardar"]');
const hoy = page => page.getByRole('button', { name: 'Hoy' }).click();
const lleva = page => page.locator('.preg-yo');
const plata = async (page) => { const s = await leerEstado(page); return [s.ingresosPuntuales.map(i => [i.descripcion, i.monto, i.categoria, i.cuentaId]), s.cuentas.map(c => c.saldo)]; };

async function abrir(page, lugar = 'dash', extra = {}) {
  await page.clock.setFixedTime(new Date('2026-12-22T10:00:00'));
  await sembrar(page, estadoBase({ cuentas: CUENTAS, ...extra }));
  await page.goto(`/#${lugar}`);
  await page.waitForSelector(`#sec-${lugar}.active`);
}
async function empezar(page) {
  await page.click('.nav-item--registrar');
  await llenarAMano(page, 'ingreso');
  await expect(page.locator('#modal-mano[data-pantalla="preguntas"]')).toHaveCount(1);
}
const abrirla = async (page) => {
  await page.goto('/#movimientos');
  await page.locator('#sec-movimientos [data-action="ingreso-detalle"]').first().click();
  await expect(factura(page)).toHaveCount(1);
};

test.use({ viewport: { width: 393, height: 787 } });

for (const nivel of ['principiante', 'intermedio', 'avanzado']) {
  test(`${nivel}: una pregunta a la vez, la factura y Deshacer deja las cuentas como estaban`, async ({ page }) => {
    await abrir(page, 'dash', { config: { ...estadoBase().config, nivel } });
    await empezar(page);
    const pregunta = page.locator('.preg__q');
    await expect(pregunta).toHaveText('¿De qué fue?');
    await poner(page, 'Una venta');
    await teclas(page, '5', '0', '000');
    await seguir(page);
    await expect(pregunta).toHaveText('¿A dónde llegó?');
    await expect(lleva(page)).toHaveText(['Una venta', '$50.000']);
    await poner(page, 'b');
    await expect(pregunta).toHaveText('¿Cuándo lo recibiste?');
    await hoy(page);
    await expect(pregunta).toHaveText('¿Quieres agregar algo más?');
    await expect(lleva(page)).toHaveText(['Una venta', '$50.000', 'Nequi', 'Hoy']);
    await expect(page.locator('#modal-mano')).toContainText('Ahora tienes $250.000');
    await guardarAMano(page);
    await expect(factura(page)).toContainText('Quedó en Movimientos');
    await expect(factura(page).locator('.fsel__que')).toHaveText('Una venta');
    await expect(factura(page).locator('.fac__fila')).toHaveText(['Fue de Una venta', 'Llegó a Nequi', 'Ahora tienes $250.000', 'Fecha Hoy']);
    await expect.poll(() => plata(page)).toEqual([[['Una venta', 50_000, 'Venta', 'b']], [1_000_000, 250_000]]);
    await factura(page).getByRole('button', { name: 'Deshacer' }).click();
    await expect.poll(() => plata(page)).toEqual([[], [1_000_000, 200_000]]);
  });

  test(`${nivel}: desde Movimientos se corrige y se borra, y el saldo cuadra`, async ({ page }) => {
    await abrir(page, 'movimientos', { ingresosPuntuales: [VENTA], config: { ...estadoBase().config, nivel } });
    await abrirla(page);
    await expect(factura(page).locator('.fsel__que')).toHaveText('Torta <b>');
    await expect(factura(page).locator('.fac__fila')).toHaveText(['Fue de Una venta', 'Llegó a Nequi', 'Fecha Domingo 20']);
    await factura(page).getByRole('button', { name: 'Corregir' }).click();
    await expect(page.locator('#modal-mano[data-pantalla="preguntas"]')).toContainText('Corrige tu ingreso');
    await aLaPregunta(page, CON_QUE);
    await poner(page, 'a');
    await expect(page.locator('#modal-mano')).toContainText('Ahora tienes $1.080.000');
    await guardarAMano(page);
    await cerrarFactura(page, 'Quedó corregido', 'Llegó a Bancolombia');
    await expect.poll(() => plata(page)).toEqual([[['Torta <b>', 80_000, 'Venta', 'a']], [1_080_000, 120_000]]);
    await abrirla(page);
    await factura(page).getByRole('button', { name: 'Borrar' }).click();
    await expect(page.locator('.fk-toast')).toContainText('Bancolombia queda en $1.000.000');
    await expect.poll(() => plata(page)).toEqual([[], [1_000_000, 120_000]]);
    await page.locator('.fk-toast').getByRole('button', { name: 'Deshacer' }).click();
    await expect.poll(() => plata(page)).toEqual([[['Torta <b>', 80_000, 'Venta', 'a']], [1_080_000, 120_000]]);
  });
}

test('corregir y deshacer vuelve al ingreso de antes, no lo quita', async ({ page }) => {
  await abrir(page, 'movimientos', { ingresosPuntuales: [VENTA] });
  await abrirla(page);
  await factura(page).getByRole('button', { name: 'Corregir' }).click();
  await aLaPregunta(page, EN_QUE);
  await poner(page, 'Un regalo');
  await guardarAMano(page);
  await factura(page).getByRole('button', { name: 'Deshacer' }).click();
  await expect.poll(() => plata(page)).toEqual([[['Torta <b>', 80_000, 'Venta', 'b']], [1_000_000, 200_000]]);
});

test('dejar una corrección a medias no cambia nada ni queda como borrador', async ({ page }) => {
  await abrir(page, 'movimientos', { ingresosPuntuales: [VENTA] });
  await abrirla(page);
  await factura(page).getByRole('button', { name: 'Corregir' }).click();
  await teclas(page, '9');
  await page.click('#modal-mano [data-action="modal-close"]');
  await expect(page.locator('#modal-mano[data-open]')).toHaveCount(0);
  await expect.poll(() => plata(page)).toEqual([[['Torta <b>', 80_000, 'Venta', 'b']], [1_000_000, 200_000]]);
  await page.goto('/#dash');
  await page.click('.nav-item--registrar');
  await expect(page.locator('.mano-borrador')).toHaveCount(0);
});

test('con solo una tarjeta de crédito se dice dónde está, y Finko agrega esa cuenta', async ({ page }) => {
  await abrir(page, 'dash', { cuentas: [], compromisos: [{ id: 't', tipo: 'deuda-entidad', descripcion: 'Visa', categoria: 'Tarjeta de crédito', saldoTotal: 0, cupoTotal: 2_000_000, activo: true, fechaCreacion: '2026-11-01' }] });
  await empezar(page);
  await poner(page, 'Un regalo');
  await teclas(page, '3', '0', '000');
  await seguir(page);
  await expect(page.locator('.preg-panel')).not.toContainText('Visa');
  await poner(page, 'Nequi');
  await guardarAMano(page);
  await cerrarFactura(page, 'Un regalo', 'Llegó a Nequi', '$30.000');
  await expect.poll(async () => (await leerEstado(page)).cuentas.map(c => [c.nombre, c.saldo])).toEqual([['Nequi', 30_000]]);
});

test('la celebración del primer ingreso espera a que se cierre la factura', async ({ page }) => {
  await abrir(page);
  await empezar(page);
  await poner(page, 'Un regalo');
  await teclas(page, '3', '000');
  await guardarAMano(page);
  await expect(page.locator('#modal-factura[data-open]:not([data-sale])')).toHaveCount(1);
  await expect(page.locator('.fk-toast')).toHaveCount(0);
  await cerrarFactura(page, 'Un regalo');
  await expect(page.locator('.fk-toast')).toContainText('Registraste tu primer ingreso');
});

test('el sueldo pregunta cada cuánto llega, y queda también como ingreso fijo', async ({ page }) => {
  await abrir(page);
  await empezar(page);
  await poner(page, 'Sueldo');
  await expect(page.locator('#mano-mini')).toContainText('¿Cada cuánto llega?');
  await expect(page.locator('#mano-mini [aria-pressed="true"]')).toHaveCount(0);
  await page.locator('#mano-mini [data-valor="Mensual"]').click();
  await teclas(page, '2', '000', '000');
  await aLaPregunta(page, MAS);
  await expect(page.locator('.preg-lista')).toContainText('Cada mes');
  await guardarAMano(page);
  await cerrarFactura(page, 'Llega Cada mes');
  await expect.poll(async () => (await leerEstado(page)).ingresos.map(i => [i.descripcion, i.frecuencia])).toEqual([['Sueldo', 'Mensual']]);
});

test('se elige uno a uno: solo la cifra y el final llevan botón, y ninguna cuenta viene puesta', async ({ page }) => {
  await abrir(page);
  await empezar(page);
  const boton = page.locator('#mano-pie').getByRole('button');
  await expect(boton).toHaveCount(0);
  await poner(page, 'Un regalo');
  await expect(boton).toHaveText('Seguir');
  await seguir(page);
  await expect(page.locator('#mano-error-monto')).toHaveText('Escribe cuánto recibiste.');
  await teclas(page, '7', '000');
  await seguir(page);
  await expect(boton).toHaveCount(0);
  await expect(page.locator('.preg-panel [aria-pressed="true"]')).toHaveCount(0);
  await poner(page, 'b');
  await expect(boton).toHaveCount(0);
  await page.getByRole('button', { name: 'Ayer' }).click();
  await expect(boton).toHaveText('No, generar la factura');
  await page.click('#mano-cuerpo [data-hoja="nombre"]');
  await page.fill('#mano-casilla', 'Rifa');
  await page.click('#mano-mini [data-action="mano-casilla"]');
  await expect(boton).toHaveText('Generar la factura');
  await expect(lleva(page)).toHaveText(['Rifa', '$7.000', 'Nequi', 'Ayer']);
});

test('con una sola cuenta no hay nada que escoger: pasa a cuándo', async ({ page }) => {
  await abrir(page, 'dash', { cuentas: [CUENTAS[0]] });
  await empezar(page);
  await teclas(page, '7', '000');
  await seguir(page);
  await expect(page.locator('.preg__q')).toHaveText('¿Cuándo lo recibiste?');
  await expect(lleva(page)).toHaveText(['Una venta', '$7.000', 'Bancolombia']);
});

test('lo que cobra quien trabaja por su cuenta es un servicio', async ({ page }) => {
  await abrir(page);
  await empezar(page);
  await poner(page, 'Un servicio');
  await teclas(page, '6', '0', '000');
  await guardarAMano(page);
  await expect(factura(page)).toContainText('$60.000');
  await expect.poll(async () => (await plata(page))[0]).toEqual([['Un servicio', 60_000, 'Servicios prestados', 'a']]);
});

test('otro día se escoge en el calendario y sigue', async ({ page }) => {
  await abrir(page);
  await empezar(page);
  await aLaPregunta(page, CUANDO);
  await page.click('.preg-panel [data-hoja="fecha"]');
  await page.locator('#mano-mini').getByRole('button', { name: /^(viernes,? )?18/i }).first().click();
  await expect(page.locator('.preg__q')).toHaveText('¿Quieres agregar algo más?');
  await expect(lleva(page).last()).toContainText('iernes 18');
});

test('"Ver dónde quedó" lleva a su renglón en Movimientos', async ({ page }) => {
  await abrir(page, 'dash', { ingresosPuntuales: [VENTA] });
  await empezar(page);
  await poner(page, 'Otro');
  await teclas(page, '8', '000');
  await guardarAMano(page);
  await factura(page).getByRole('button', { name: 'Ver dónde quedó' }).click();
  await expect(page.locator('#sec-movimientos.active')).toHaveCount(1);
  await expect(page.locator('.fsel__rollo')).toHaveCount(0);
  await expect(factura(page)).toHaveCount(0);
});

for (const [ancho, alto] of [[320, 568], [360, 640], [430, 932]]) {
  for (const tema of ['light', 'dark']) {
    test(`a ${ancho} por ${alto}, en ${tema}, cada pregunta y la factura caben y se leen`, async ({ page }) => {
      await page.addInitScript(t => localStorage.setItem('fk_theme', t), tema);
      await page.setViewportSize({ width: ancho, height: alto });
      await abrir(page);
      await page.addScriptTag({ path: 'node_modules/axe-core/axe.min.js' });
      const revisar = async (cual) => {
        const mide = await page.evaluate((sel) => {
          const caja = document.querySelector(sel);
          const ver = [...caja.querySelectorAll('button, input:not(#mano-monto)')].filter(b => b.checkVisibility()).map(b => ({ b, r: b.getBoundingClientRect() }));
          return {
            seSale: ver.filter(({ r }) => r.right > window.innerWidth + 0.5 || r.left < -0.5 || r.bottom > window.innerHeight + 0.5).map(({ b }) => b.className),
            chicos: ver.filter(({ r }) => Math.min(r.height, r.width) < 43.5).map(({ b, r }) => `${b.outerHTML.slice(0, 120)} ${r.width}x${r.height}`),
          };
        }, cual);
        expect(mide).toEqual({ seSale: [], chicos: [] });
        await page.waitForFunction(s => getComputedStyle(document.querySelector(s)).opacity === '1', cual);
        // Lo dicho entra en 0,3 s: los colores se miden ya quieto.
        await page.waitForFunction(s => document.querySelector(s).getAnimations({ subtree: true }).every(x => x.playState !== 'running' || x.effect.getTiming().iterations === Infinity), cual);
        expect(await page.evaluate(async s => (await window.axe.run(s, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'] })).violations.flatMap(v => v.nodes.map(n => `${v.id}: ${n.html.slice(0, 90)}`)), cual)).toEqual([]);
      };
      await empezar(page);
      await revisar('#modal-mano');
      await poner(page, 'Trabajo extra');
      await teclas(page, '9', '9', '9', '000', '000');
      await revisar('#modal-mano');
      for (const paso of [CON_QUE, CUANDO, MAS]) { await aLaPregunta(page, paso); await revisar('#modal-mano'); }
      await guardarAMano(page);
      await expect(page.locator('#modal-factura[data-open]:not([data-sale])')).toHaveCount(1);
      await revisar('#modal-factura');
    });
  }
}
