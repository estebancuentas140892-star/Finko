/**
 * equipo-limitado.test.js - Finko responde igual en un celular limitado
 * (PERF.20, ADR 313).
 *
 * No mide tiempos, que cambian con la máquina: cuenta cuántos elementos
 * recalcula el navegador en cada toque. Con `body:has(...)` eran todos, tres
 * veces por toque, y en un Android económico se sentía medio segundo.
 */

import { test, expect, devices } from '@playwright/test';
import { sembrar, estadoBase } from './helpers/estado.js';

const { defaultBrowserType, ...pixel } = devices['Pixel 5'];
void defaultBrowserType;
test.use(pixel);

const DATOS = {
  cuentas: [{ id: 'c1', nombre: 'Ahorros', banco: 'Bancolombia', tipo: 'ahorros', saldo: 2_500_000, activa: true }],
  gastos: Array.from({ length: 40 }, (_, i) => ({ id: `g${i}`, descripcion: `Mercado ${i}`, monto: 20_000, categoria: 'Mercado', fecha: '2026-01-05', cuentaId: 'c1' })),
};

/** El recálculo de estilo más grande que provoca `accion`, en elementos. */
async function recalculoMayor(browser, page, accion) {
  await browser.startTracing(page, { categories: ['devtools.timeline'] });
  await accion();
  await page.waitForTimeout(400);
  const { traceEvents } = JSON.parse((await browser.stopTracing()).toString());
  const cuentas = traceEvents.filter((e) => e.name === 'UpdateLayoutTree').map((e) => e.args?.elementCount ?? 0);
  expect(cuentas.length, 'la traza trae los recálculos').toBeGreaterThan(0);
  return Math.max(...cuentas);
}

for (const nivel of ['principiante', 'intermedio', 'avanzado']) {
  test(`${nivel}: un toque no recalcula la página entera`, async ({ browser, page }) => {
    await sembrar(page, estadoBase({ ...DATOS, config: { nivel } }));
    await page.goto('/#dash');
    await page.waitForSelector('#sec-dash.active');
    await page.waitForTimeout(1500);
    // La app entera, sin lo que vive dentro de las hojas cerradas.
    const total = await page.evaluate(() => document.querySelectorAll('.app-shell *').length);

    for (const seccion of ['gast', 'dash', 'mas']) {
      const mayor = await recalculoMayor(browser, page, async () => {
        await page.locator(`.sidebar__nav [data-section="${seccion}"]`).filter({ visible: true }).first().tap();
        await page.waitForSelector(`#sec-${seccion}.active`);
      });
      expect(mayor, `al entrar a ${seccion}, de ${total} elementos`).toBeLessThan(total / 3);
    }

    const hoja = page.locator('.modal-overlay[data-open]');
    const mayor = await recalculoMayor(browser, page, async () => {
      await page.locator('.sidebar__nav .nav-item--registrar').tap();
      await expect(hoja).toHaveCount(1);
    });
    // La hoja que se abre también se calcula: cuenta en el total.
    const conHoja = total + await hoja.locator('*').count();
    expect(mayor, `al abrir Registrar, de ${conHoja} elementos`).toBeLessThan(conHoja / 3);
  });

  test(`${nivel}: la tecla de Registrar cambia de tamaño con su nombre`, async ({ page }) => {
    await sembrar(page, estadoBase({ ...DATOS, config: { nivel } }));
    await page.goto('/#dash');
    await page.waitForSelector('#sec-dash.active');
    const conNombre = nivel === 'principiante';
    await expect(page.locator('[data-pieza="nombre-registrar"]')).toBeVisible({ visible: conNombre });
    const medida = await page.evaluate(() => getComputedStyle(document.body).getPropertyValue('--barra-mas').trim());
    expect(medida).toBe(conNombre ? '52px' : '58px');
  });
}

test('un celular con poca memoria lleva el diseño sencillo: igual, sin movimiento', async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(navigator, 'deviceMemory', { get: () => 2 }));
  await sembrar(page, estadoBase(DATOS));
  await page.goto('/#dash');
  await page.waitForSelector('#sec-dash.active');
  await expect(page.locator('html')).toHaveAttribute('data-detalle', 'sencillo');
  const barra = page.locator('.sidebar__nav [data-section="gast"]').filter({ visible: true }).first();
  expect(await barra.evaluate((el) => getComputedStyle(el).transitionProperty)).toBe('none');
  await barra.tap();
  await expect(page.locator('#sec-gast.active')).toBeVisible();
});

test('un celular con memoria de sobra lleva el diseño completo', async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(navigator, 'deviceMemory', { get: () => 8 }));
  await sembrar(page, estadoBase(DATOS));
  await page.goto('/#dash');
  await page.waitForSelector('#sec-dash.active');
  await expect(page.locator('html')).not.toHaveAttribute('data-detalle', 'sencillo');
});
