/**
 * mas-por-seccion.test.js - en el teléfono, el + pregunta lo de la sección
 * donde se toca (ADR 292), y un ingreso que no ha llegado no suma.
 */

import { test, expect } from '@playwright/test';
import { estadoBase, sembrarSiVacio } from './helpers/estado.js';

test.use({ viewport: { width: 390, height: 844 } });

const cta = (id, nombre, saldo) => ({ id, nombre, banco: nombre, tipo: 'Ahorros', saldo, activa: true });
const DEUDA = { id: 'd', tipo: 'deuda-entidad', descripcion: 'Davivienda', categoria: 'Libre inversión', saldoTotal: 900000, cuotaMensual: 150000, tasa: 0, diaPago: 28, frecuencia: 'Mensual', activo: true, fechaCreacion: '2026-10-01' };
const ARRIENDO = { id: 'f', tipo: 'fijo', descripcion: 'Arriendo', categoria: 'Arriendo', monto: 900000, frecuencia: 'Mensual', diaPago: 26, cuentaPagoId: 'a', activo: true, fechaCreacion: '2026-12-01' };
const BASE = { cuentas: [cta('a', 'Bancolombia', 1000000), cta('b', 'Nequi', 200000)], compromisos: [DEUDA, ARRIENDO] };
const datos = page => page.evaluate(() => JSON.parse(localStorage.getItem('fk_v1')));

async function abrir(page, lugar, extra = {}) {
  await page.clock.setFixedTime(new Date('2026-12-22T10:00:00'));
  await sembrarSiVacio(page, estadoBase({ ...BASE, ...extra }));
  await page.goto(`/#${lugar}`);
  await page.waitForSelector('.section.active');
  await page.click('.nav-item--registrar');
  await expect(page.locator('#modal-anotar[data-open]')).toHaveCount(1);
}
const guardar = page => page.click('#mano-pie [data-action="mano-guardar"]');
const marcada = page => page.locator('.mano-dos__una[aria-pressed="true"]');

for (const [lugar, titulo, formas] of [
  ['gast', '¿En qué gastaste?', ['Tomar foto', 'Subir foto o PDF', 'Pegar mensaje']],
  ['fijos', '¿Qué pago fijo es?', ['Foto o PDF de la factura', 'Pegar mensaje']],
  ['deudas', '¿Qué deuda es?', ['Extracto o comprobante', 'Pegar mensaje']],
  ['presupuesto', '¿Cuál es tu límite?', []],
]) {
  test(`en #${lugar} pregunta "${titulo}" y ofrece solo lo que sirve ahí`, async ({ page }) => {
    await abrir(page, lugar);
    await expect(page.locator('#anotar-titulo')).toHaveText(titulo);
    const hay = (await page.locator('.ano-forma').allTextContents()).map(t => t.trim()).filter(t => t !== 'Hablar');
    expect(hay).toEqual(formas);
    await page.getByRole('button', { name: 'Anotar otra cosa' }).click();
    await expect(page.locator('#modal-mano [data-action="mano-tipo"]').first()).toBeVisible();
    await expect(page.locator('.modal-overlay[data-open]')).toHaveCount(1);
  });
}

test('en Día a día, con qué se pagó ya va puesto', async ({ page }) => {
  await abrir(page, 'gast');
  await page.locator('#modal-anotar .mano-teja', { hasText: 'Nequi' }).click();
  await page.fill('#mano-monto', '18000');
  await page.fill('#mano-nombre', 'Almuerzo');
  await guardar(page);
  await expect.poll(async () => (await datos(page)).gastos.map(g => [g.monto, g.cuentaId])).toEqual([[18000, 'b']]);
});

test('en Fijos se paga el que ya existe, o se crea otro', async ({ page }) => {
  await abrir(page, 'fijos');
  await expect(marcada(page)).toHaveText('Pagar uno que ya tengo');
  await page.locator('.mano-opcion', { hasText: 'Arriendo' }).click();
  await page.getByRole('button', { name: 'Guardar pago' }).click();
  await expect.poll(async () => (await datos(page)).gastos.map(g => g.compromisoId)).toEqual(['f']);

  await page.click('.nav-item--registrar');
  await page.getByRole('button', { name: 'Crear uno nuevo' }).click();
  await page.getByRole('button', { name: 'Suscripción' }).click();
  await page.fill('#mano-monto', '44900');
  await page.fill('#mano-nombre', 'Netflix');
  await guardar(page);
  await expect.poll(async () => (await datos(page)).compromisos.find(c => c.descripcion === 'Netflix')?.monto).toBe(44900);
});

test('en Deudas se abona, o se agrega una con su interés al año y a dónde se paga', async ({ page }) => {
  await abrir(page, 'deudas');
  await expect(marcada(page)).toHaveText('Abonar');
  await page.locator('.mano-opcion', { hasText: 'Davivienda' }).click();
  await expect(page.locator('#mano-monto')).toHaveValue('150.000');
  await guardar(page);
  await expect.poll(async () => (await datos(page)).compromisos[0].saldoTotal).toBe(750000);

  await page.click('.nav-item--registrar');
  await page.getByRole('button', { name: 'Agregar una deuda' }).click();
  await expect(page.locator('.mano-teja', { hasText: 'Tarjeta de crédito' })).toHaveCount(0);
  await page.locator('.mano-teja', { hasText: 'Banco' }).click();
  await page.fill('#mano-monto', '2000000');
  await page.fill('#mano-nombre', 'Banco de Bogotá');
  await page.click('#mano-form [data-hoja="interes"]');
  await page.fill('#mano-casilla', '24');
  await page.getByRole('button', { name: 'Al año' }).click();
  await page.click('#mano-mini .ini-boton');
  await page.click('.mano-mas__ver');
  await page.click('#mano-form [data-hoja="pago"]');
  await page.fill('#mano-casilla', '3001234567');
  await page.click('#mano-mini .ini-boton');
  await guardar(page);
  const nueva = async () => (await datos(page)).compromisos.find(c => c.descripcion === 'Banco de Bogotá');
  await expect.poll(async () => Math.round(((await nueva())?.tasa ?? 0) * 100)).toBe(24);
  expect((await nueva()).datosPago).toBeTruthy();
  await page.locator('#sec-compromisos').getByRole('button', { name: /Banco de Bogotá/ }).first().click();
  await expect(page.getByRole('button', { name: /^Copiar/ })).toBeVisible();
});

test('lo que es de otra parte se dice, y se puede quedar aquí con su valor', async ({ page }) => {
  await abrir(page, 'deudas');
  await page.fill('#anotar-texto', 'almuerzo 18 mil con nequi');
  await expect(page.locator('.ano-otro-lugar')).toContainText('Esto parece un gasto');
  await expect(page.locator('.ano-otro-lugar')).toContainText('Se guarda en Día a día. Tú sigues en Deudas.');
  await page.getByRole('button', { name: 'No, es una deuda' }).click();
  await expect(page.locator('#mano-titulo')).toHaveText('Deuda');
  await expect(page.locator('#mano-monto')).toHaveValue('18.000');
});

test('un límite de una parte vive junto al de toda la categoría', async ({ page }) => {
  await abrir(page, 'presupuesto', { presupuestos: [{ id: 'p', categoria: 'Restaurantes', montoMensual: 300000, activo: true, fechaCreacion: '2026-11-01' }] });
  await page.locator('.mano-teja', { hasText: 'Solo una parte' }).click();
  await page.locator('[data-campo="categoria"][data-valor="Restaurantes"]').click();
  await page.locator('[data-campo="parteId"]', { hasText: 'Domicilio' }).click();
  await page.fill('#mano-monto', '80000');
  await guardar(page);
  await expect.poll(async () => (await datos(page)).presupuestos.map(p => [p.categoria, p.montoMensual, Boolean(p.soloParte)])).toEqual([['Restaurantes', 300000, false], ['Restaurantes', 80000, true]]);
});

test('un ingreso que no ha llegado no suma; el día que llega, Inicio pregunta', async ({ page }) => {
  await abrir(page, 'dash', { compromisos: [] });
  await page.click('#modal-anotar [data-action="mano-abrir"][data-tipo="ingreso"]');
  await page.fill('#mano-monto', '900000');
  await page.fill('#mano-nombre', 'Trabajo extra');
  await page.click('[data-campo="porLlegar"][data-valor="1"]');
  await page.click('#mano-form [data-hoja="llega"]');
  await page.locator('#mano-mini').getByRole('button', { name: 'Mes', exact: true }).click();
  await page.locator('#mano-mini [data-action="mano-llega"][data-valor="24"]').click();
  await page.click('#mano-mini .ini-boton');
  await expect(page.locator('#mano-queda')).toContainText('No suma a tu dinero');
  await guardar(page);
  await expect.poll(async () => (await datos(page)).ingresos.map(i => [i.descripcion, i.porConfirmar])).toEqual([['Trabajo extra', true]]);
  expect((await datos(page)).cuentas.map(c => c.saldo)).toEqual([1000000, 200000]);
  await expect(page.locator('[data-clave^="llega:"]')).toHaveCount(0);

  await page.clock.setFixedTime(new Date('2026-12-24T10:00:00'));
  await page.reload();
  const fila = page.locator('#panel-atencion-hoy [data-clave^="llega:"]');
  await expect(fila).toContainText('Trabajo extra llega hoy. ¿Ya te llegó?');
  await fila.getByRole('button', { name: /^Sí/ }).click();
  await expect(fila).toHaveCount(0);
  const total = async () => (await datos(page)).cuentas.reduce((s, c) => s + c.saldo, 0);
  await expect.poll(total).toBe(2100000);
  await page.getByRole('button', { name: 'Deshacer' }).click();
  await expect.poll(total).toBe(1200000);
  await expect(fila).toHaveCount(1);
  await fila.getByRole('button', { name: /^Todavía no/ }).click();
  await expect(fila).toHaveCount(0);
});

for (const [ancho, letra] of [[320, 16], [360, 20.8], [430, 16]]) {
  test(`a ${ancho} px y letra de ${letra} px nada se sale ni queda chico`, async ({ page }) => {
    await page.setViewportSize({ width: ancho, height: 780 });
    for (const lugar of ['gast', 'fijos', 'deudas', 'presupuesto']) {
      await abrir(page, lugar);
      await page.addStyleTag({ content: `html{font-size:${letra}px !important}` });
      for (const boton of [null, page.locator('.mano-dos__una').last()]) {
        if (boton && !(await boton.count())) continue;
        if (boton) await boton.click();
        const malo = await page.evaluate(() => [...document.querySelectorAll('#modal-anotar button')].filter(e => e.checkVisibility()).filter((e) => { const b = e.getBoundingClientRect(); return b.right > window.innerWidth + 0.5 || b.left < -0.5 || b.height < 44 || e.scrollWidth > e.clientWidth + 1; }).map(e => `${e.className}: ${e.textContent.trim()}`));
        expect(malo, lugar).toEqual([]);
      }
      await page.click('#anotar-cerrar, #modal-anotar [data-action="modal-close"]');
    }
  });
}
