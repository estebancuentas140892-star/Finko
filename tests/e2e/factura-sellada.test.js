/**
 * factura-sellada.test.js - la factura con el sello (ADR 381 D1, D3 y D5): sale
 * al aprobar un gasto y es la que se abre después, desde Día a día y Movimientos.
 */

import { test, expect } from '@playwright/test';
import { sembrar, estadoBase, leerEstado } from './helpers/estado.js';
import { aLaPregunta, CUANTO, MAS, cerrarFactura, guardarAMano, llenarAMano, nombrar } from './helpers/registrar.js';

const cta = (id, nombre, saldo) => ({ id, nombre, banco: nombre, tipo: 'Ahorros', saldo, activa: true });
const VISA = { id: 't', tipo: 'deuda-entidad', descripcion: 'Visa', categoria: 'Tarjeta de crédito', saldoTotal: 100_000, cuotaMensual: 50_000, cupoTotal: 3_000_000, tasaEA: 0, diaPago: 20, activo: true, fechaCreacion: '2026-11-01' };
const PAN = { id: 'g', monto: 12_000, categoria: 'Mercado', nota: 'Pan <b>', fecha: '2026-12-20', cuentaId: 'a' };
const factura = page => page.locator('#modal-factura[data-open]');

async function abrir(page, lugar, extra = {}) {
  await page.clock.setFixedTime(new Date('2026-12-22T10:00:00'));
  await sembrar(page, estadoBase({ cuentas: [cta('a', 'Bancolombia', 1_000_000), cta('b', 'Nequi', 200_000)], ...extra }));
  await page.goto(`/#${lugar}`);
  await page.waitForSelector(`#sec-${lugar}.active`);
}
async function anotar(page, monto, nombre) {
  await page.click('.nav-item--registrar');
  await llenarAMano(page);
  await aLaPregunta(page, CUANTO);
  for (const t of monto) await page.click(`#mano-teclas [data-tecla="${t}"]`);
  await nombrar(page, nombre);
}

test.use({ viewport: { width: 393, height: 787 } });

for (const nivel of ['principiante', 'intermedio', 'avanzado']) {
  test(`${nivel}: se abre desde Día a día y desde Movimientos, y se borra con Deshacer`, async ({ page }) => {
    await abrir(page, 'gast', { gastos: [PAN], config: { ...estadoBase().config, nivel } });
    await page.locator('.dia-gasto').first().click();
    await expect(factura(page).locator('.fac__fila')).toHaveText(['Categoría Mercado', 'Pagaste con Bancolombia', 'Fecha Domingo 20']);
    await expect(factura(page).locator('.fsel__que')).toHaveText('Pan <b>');
    await page.keyboard.press('Escape');
    await page.goto('/#movimientos');
    await page.locator('#sec-movimientos [data-action="gasto-detalle"]').first().click();
    await cerrarFactura(page, 'Pan <b>', '$12.000');
    await page.locator('#sec-movimientos [data-action="gasto-detalle"]').first().click();
    await factura(page).getByRole('button', { name: 'Borrar' }).click();
    await expect(page.locator('.fk-toast')).toContainText('Bancolombia vuelve a $1.012.000');
    await page.locator('.fk-toast').getByRole('button', { name: 'Deshacer' }).click();
    await expect.poll(async () => { const s = await leerEstado(page); return [s.gastos.length, s.cuentas[0].saldo]; }).toEqual([1, 1_000_000]);
  });
}

test('con tarjeta dice cuánto se debe, no cuánto queda', async ({ page }) => {
  await abrir(page, 'dash', { compromisos: [VISA] });
  await page.click('.nav-item--registrar');
  await llenarAMano(page);
  await aLaPregunta(page, MAS, { valor: '50000', cuenta: 'tc:t' });
  await guardarAMano(page);
  await cerrarFactura(page, 'Pagaste con Visa', 'Debes $150.000');
});

test('con los montos ocultos, la factura tampoco los muestra', async ({ page }) => {
  await abrir(page, 'gast', { gastos: [PAN], config: { ...estadoBase().config, ocultarPorSeccion: { gast: true } } });
  await page.locator('.dia-gasto').first().click();
  await expect(factura(page).locator('.fsel__total')).not.toContainText('12.000');
});

for (const [ancho, alto] of [[320, 568], [360, 640], [430, 932]]) {
  for (const tema of ['light', 'dark']) {
    test(`a ${ancho} por ${alto}, en ${tema}, sale completa, sin deslizar, y se lee`, async ({ page }) => {
      await page.addInitScript(t => localStorage.setItem('fk_theme', t), tema);
      await page.setViewportSize({ width: ancho, height: alto });
      await abrir(page, 'dash');
      await anotar(page, ['1', '8', '000'], 'Almuerzo');
      await guardarAMano(page);
      await expect(page.locator('#modal-factura[data-open]:not([data-sale])')).toHaveCount(1); // terminó de imprimirse
      const mide = await page.evaluate(() => {
        const boca = document.querySelector('#factura-papel');
        const papel = boca.firstElementChild.getBoundingClientRect();
        const pie = document.querySelector('#factura-pie').getBoundingClientRect();
        return { desliza: boca.scrollHeight - boca.clientHeight, tapado: papel.bottom > pie.top + 1, afuera: pie.bottom > window.innerHeight + 0.5, chicos: [...document.querySelectorAll('#modal-factura button')].filter(b => Math.min(b.getBoundingClientRect().height, b.getBoundingClientRect().width) < 43.5).length };
      });
      expect(mide.desliza).toBeLessThanOrEqual(1);
      expect(mide).toMatchObject({ tapado: false, afuera: false, chicos: 0 });
      await page.addScriptTag({ path: 'node_modules/axe-core/axe.min.js' });
      await page.waitForFunction(() => getComputedStyle(document.querySelector('#modal-factura')).opacity === '1');
      expect(await page.evaluate(async () => (await window.axe.run('#modal-factura', { runOnly: ['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'] })).violations.flatMap(v => v.nodes.map(n => `${v.id}: ${n.html.slice(0, 90)}`)))).toEqual([]);
    });
  }
}

test('"Ver dónde quedó" enrolla el papel en su renglón y lo quita', async ({ page }) => {
  await abrir(page, 'dash');
  await anotar(page, ['8', '000'], 'Pan');
  await guardarAMano(page);
  await factura(page).getByRole('button', { name: 'Ver dónde quedó' }).click();
  await expect(page.locator('#sec-gast.active .dia-gasto')).toContainText('Pan');
  await expect(page.locator('.fsel__rollo')).toHaveCount(0);
  await expect(factura(page)).toHaveCount(0);
});
