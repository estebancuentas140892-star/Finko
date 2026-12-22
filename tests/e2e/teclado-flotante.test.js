/**
 * teclado-flotante.test.js - el teclado de Finko en cada monto suelto (ADR 251).
 *
 * En el teléfono, los montos que no tenían su teclado de Finko (el perfil
 * fiscal, el valor de un fijo en otra moneda) abren una bandeja abajo con el
 * mismo teclado. La hoja se pega encima: la casilla queda a la vista, la
 * tecla escribe en ella y "Listo" cierra. Lo que ya tenía su teclado (el
 * gasto a mano) no cambia.
 */

import { test, expect } from '@playwright/test';
import { sembrar, estadoBase } from './helpers/estado.js';

test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

const CUENTA = { id: 'c1', nombre: 'Nequi', banco: 'Nequi', tipo: 'Nequi', saldo: 500000, activa: true, fechaCreacion: '2026-07-01T00:00:00.000Z' };

/** Dispara una acción de Finko como lo haría su botón. */
async function accion(page, nombre) {
  await page.evaluate((a) => {
    const b = document.createElement('button');
    b.dataset.action = a;
    b.id = 'e2e-accion';
    b.textContent = a;
    b.style.cssText = 'position:fixed;top:0;left:0;z-index:99999';
    document.body.append(b);
  }, nombre);
  await page.click('#e2e-accion');
  await page.evaluate(() => document.getElementById('e2e-accion')?.remove());
}

test.describe('ADR 251 - el teclado de Finko en los montos sueltos', () => {
  test('perfil fiscal: la bandeja abre, escribe, no tapa la casilla y "Listo" cierra', async ({ page }) => {
    await sembrar(page, estadoBase({ cuentas: [CUENTA] }));
    await page.goto('/#dash');
    await page.waitForSelector('#sec-dash.active', { timeout: 10_000 });
    await accion(page, 'abrir-perfil-fiscal');
    const campo = page.locator('#modal-fiscal[data-open] [name="consignaciones"]');
    await campo.scrollIntoViewIfNeeded();
    await campo.tap();
    const bandeja = page.locator('.bandeja--flotante');
    await expect(bandeja).toBeVisible();
    await expect(campo).toHaveAttribute('inputmode', 'none');
    await expect(campo).toBeFocused();
    for (const k of ['4', '5', '000', '000']) await bandeja.locator(`[data-tecla="${k}"]`).tap();
    await expect(campo).toHaveValue('45.000.000');
    await expect(campo).toBeFocused();
    // La hoja se pega encima: la casilla termina antes de la bandeja.
    const c = await campo.boundingBox();
    const b = await bandeja.boundingBox();
    expect(c.y + c.height).toBeLessThanOrEqual(b.y);
    // Otro monto toma la misma bandeja.
    const otro = page.locator('#modal-fiscal[data-open] [name="ingresosBrutos"]');
    await otro.tap();
    await bandeja.locator('[data-tecla="7"]').tap();
    await expect(otro).toHaveValue('7');
    await expect(page.locator('.bandeja--flotante')).toHaveCount(1);
    await bandeja.locator('[data-kp-listo]').tap();
    await expect(page.locator('.bandeja--flotante')).toHaveCount(0);
    expect(await page.evaluate(() => document.documentElement.dataset.teclado ?? null)).toBeNull();
  });

  test('un fijo en dólares: el valor se escribe con coma en la bandeja', async ({ page }) => {
    await sembrar(page, estadoBase({ cuentas: [CUENTA] }));
    await page.goto('/#fijos');
    await page.waitForSelector('#sec-compromisos.active', { timeout: 10_000 });
    await page.evaluate(() => { const b = document.createElement('button'); b.dataset.action = 'nuevo-gasto-fijo'; document.body.appendChild(b); b.click(); b.remove(); });
    await page.locator('#modal-gasto-fijo [data-moneda="otra"]').tap();
    const campo = page.locator('#gfijo-original');
    await campo.tap();
    const bandeja = page.locator('.bandeja--flotante');
    await expect(bandeja).toBeVisible();
    for (const k of ['1', '5', ',', '9', '9']) await bandeja.locator(`[data-tecla="${k}"]`).tap();
    await expect(campo).toHaveValue('15,99');
    await bandeja.locator('[data-kp-ocultar]').tap();
    await expect(page.locator('.bandeja--flotante')).toHaveCount(0);
  });

  test('el gasto a mano sigue con su propio teclado, sin bandeja flotante', async ({ page }) => {
    await sembrar(page, estadoBase({ cuentas: [CUENTA] }));
    await page.goto('/#gast');
    await page.waitForSelector('#sec-gast.active', { timeout: 10_000 });
    await page.tap('.nav-item--registrar');
    await page.tap('#modal-anotar [data-escaner-a-mano]');
    await page.locator('#modal-gasto [data-tecla="2"]:visible').first().tap();
    await expect(page.locator('#modal-gasto [name="monto"]')).toHaveValue('2');
    await expect(page.locator('.bandeja--flotante')).toHaveCount(0);
  });
});
