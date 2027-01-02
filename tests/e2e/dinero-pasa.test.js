/**
 * dinero-pasa.test.js - lo que se ve al transferir y al retirar (ADR 368).
 * Desde Mis cuentas y desde el +, en los tres niveles: la escena, cuánto
 * queda en cada lugar y "Deshacer", que deja todo como estaba.
 */

import { test, expect } from '@playwright/test';
import { sembrar, estadoBase, leerEstado } from './helpers/estado.js';

test.use({ viewport: { width: 393, height: 787 }, hasTouch: true });

const cuenta = (id, nombre, tipo, saldo, mas = {}) => ({ id, nombre, banco: nombre, tipo, saldo, activa: true, fechaCreacion: '2026-01-01T00:00:00.000Z', ...mas });
const BANCO = cuenta('c1', 'Bancolombia', 'Ahorros', 1_000_000, { exenta4x1000: false });
const NEQUI = cuenta('c2', 'Nequi', 'Nequi', 300_000);

/** Mis cuentas, "Transferir o retirar", la opción y el monto. */
async function mover(page, opcion, monto = '200.000') {
  await page.goto('/#tesoreria');
  await page.locator('#tesoreria-transferir .transferir-accion').click();
  await page.locator('#registrar-vista-destino .registrar__destino-item', { hasText: opcion }).click();
  const form = page.locator('#modal-transferencia[data-open] #form-transferencia');
  await form.waitFor();
  await form.evaluate((el, v) => {
    const campo = el.querySelector('[name="monto"]');
    campo.value = v;
    campo.dispatchEvent(new Event('input', { bubbles: true }));
    el.requestSubmit();
  }, monto);
  return page.locator('.fk-toast');
}

for (const nivel of ['principiante', 'intermedio', 'avanzado']) {
  test(`${nivel}: transferir cruza de un banco al otro, sin 4x1000 desde 2027, y se deshace`, async ({ page }) => {
    await page.clock.setFixedTime(new Date('2027-01-05T12:00:00-05:00')); // ADR 403
    await sembrar(page, estadoBase({ config: { nivel }, cuentas: [BANCO, NEQUI] }));
    const aviso = await mover(page, 'A otra cuenta tuya');
    await expect(aviso.locator('.fk-toast__titulo')).toHaveText('Pasaste $200.000 a Nequi');
    await expect(aviso.locator('.escena--cruza')).toBeVisible();
    await expect(aviso.locator('.fk-toast__detalle')).toHaveCount(0);
    await expect(aviso.locator('.fk-toast__cifra b')).toHaveText(['$800.000', '$500.000']);
    await aviso.getByRole('button', { name: 'Deshacer' }).click();
    await expect.poll(async () => { const s = await leerEstado(page); return [...s.cuentas.map(c => c.saldo), s.transferencias.length]; }).toEqual([1_000_000, 300_000, 0]);
  });

  test(`${nivel}: el retiro sale de un cajero; deshacerlo quita el efectivo que creó`, async ({ page }) => {
    await sembrar(page, estadoBase({ config: { nivel }, cuentas: [BANCO] }));
    const aviso = await mover(page, 'Lo saqué en efectivo');
    await expect(aviso.locator('.fk-toast__titulo')).toHaveText('Retiraste $200.000');
    await expect(aviso.locator('.escena--cajero .cajero__pantalla')).toHaveText('Bancolombia');
    await expect(aviso.locator('.fk-toast__cifra').last()).toHaveText('Tienes en efectivo $200.000');
    await aviso.getByRole('button', { name: 'Deshacer' }).click();
    await expect.poll(async () => (await leerEstado(page)).cuentas.map(c => c.saldo)).toEqual([1_000_000]);
  });
}

test('"Ver" lleva a Movimientos', async ({ page }) => {
  await sembrar(page, estadoBase({ cuentas: [BANCO, NEQUI] }));
  await (await mover(page, 'A otra cuenta tuya')).getByRole('button', { name: 'Ver', exact: true }).click();
  await expect(page.locator('#sec-movimientos.active')).toBeVisible();
});

test('en un celular muy pequeño no se tapa qué pasó: se va la escena', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await sembrar(page, estadoBase({ cuentas: [BANCO, NEQUI] }));
  const aviso = await mover(page, 'Lo saqué en efectivo');
  await expect(aviso.locator('.escena')).toHaveCount(0);
  expect((await aviso.boundingBox()).y).toBeGreaterThanOrEqual(0);
});

test('con menos movimiento, la escena queda en el final desde el principio', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await sembrar(page, estadoBase({ cuentas: [BANCO, NEQUI] }));
  const aviso = await mover(page, 'A otra cuenta tuya');
  await expect(aviso.locator('.escena__fajo--llega')).toHaveCSS('opacity', '1');
  await expect(aviso.locator('.escena__fajo').first()).toHaveCSS('opacity', '0');
});
