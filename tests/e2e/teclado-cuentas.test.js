/**
 * teclado-cuentas.test.js - el teclado de los valores hace cuentas (ADR 387).
 *
 *  - Las mismas teclas en los tres niveles; lo que se guarda es el resultado.
 *  - El porcentaje pregunta qué se quiere saber y nunca se guarda como dinero.
 *  - Lo que no da se dice y no deja seguir.
 *  - Con teclado físico y lector: signos, Tab, Escape y lo que se anuncia.
 *  - El interruptor de Ajustes cambia al teclado del teléfono.
 */

import { test, expect } from '@playwright/test';
import { sembrar, estadoBase } from './helpers/estado.js';
import { hacer } from './helpers/registrar.js';

test.use({ viewport: { width: 393, height: 852 }, hasTouch: true });

const CUENTA = { id: 'c1', nombre: 'Bancolombia', banco: 'Bancolombia', tipo: 'Ahorros', saldo: 2_450_000, activa: true, fechaCreacion: '2026-01-01T00:00:00.000Z' };
const datos = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('fk_v1')));

async function gasto(page, config = {}) {
  await sembrar(page, estadoBase({ cuentas: [CUENTA], config: { ultimaVersionVista: 9999, ...config } }));
  await page.goto('/#gast');
  await page.waitForSelector('#sec-gast.active', { timeout: 10_000 });
  await hacer(page, 'nuevo-gasto');
  return page.locator('#form-gasto');
}
const tocar = async (form, ...teclas) => { for (const t of teclas) await form.locator(`[data-tecla="${t}"]`).tap(); };
/** Lo que depende de la categoría no hace falta: se omite. */
async function pasarDetalle(form) {
  await expect(form).toHaveAttribute('data-etapa-actual', 'detalle');
  const otra = form.locator('[data-etapa="detalle"] fieldset:not([disabled]) .chip-cat', { hasText: 'Otra cosa' });
  if (await otra.count()) await otra.click();
  if (await form.getAttribute('data-etapa-actual') === 'detalle') {
    await form.locator('[data-etapa="detalle"] [data-caracter-grupo] .chip-cat', { hasText: 'Necesidad' }).click();
  }
  await expect(form).toHaveAttribute('data-etapa-actual', 'revisar');
}
const escoger = (form, clave) => form.locator(`[data-kp-porcentaje="${clave}"]`).tap();

for (const nivel of ['principiante', 'intermedio', 'avanzado']) {
  test(`en ${nivel}, parte una cuenta y guarda el resultado`, async ({ page }) => {
    const form = await gasto(page, { nivel });
    await expect(form.locator('.kp .kp__k')).toHaveCount(18);
    await tocar(form, '1', '2', '0', '000', '÷', '3');
    await expect(form.locator('#gasto-monto')).toHaveValue('40.000');
    await expect(form.locator('.kp-cuenta:visible')).toHaveText('120.000 ÷ 3');
    await form.locator('[data-gasto-seguir="monto"]').click();
    await form.locator('.teja-op', { hasText: 'Mercado' }).click();
    await pasarDetalle(form);
  await form.locator('.recibo__pie [type="submit"]').click();
    await expect.poll(async () => (await datos(page)).gastos[0]?.monto).toBe(40_000);
  });
}

for (const [nivel, monto] of [['principiante', 12_501], ['intermedio', 12_500.5]]) {
  test(`los centavos en ${nivel} se guardan como se muestran`, async ({ page }) => {
    const form = await gasto(page, { nivel });
    await tocar(form, '1', '2', '5', '0', '0', ',', '5');
    await expect(form.locator('#gasto-monto')).toHaveValue('12.500,5');
    await form.locator('[data-gasto-seguir="monto"]').click();
    await form.locator('.teja-op', { hasText: 'Mercado' }).click();
    await pasarDetalle(form);
    await form.locator('.recibo__pie [type="submit"]').click();
    await expect.poll(async () => (await datos(page)).gastos[0]?.monto).toBe(monto);
  });
}

test('el porcentaje: saca, compara, suma y quita; volver deja el valor', async ({ page }) => {
  const form = await gasto(page);
  const valor = form.locator('#gasto-monto');
  const dice = form.locator('.kp-cuenta:visible');
  await tocar(form, '5', '0', '0', '000', '%');
  await expect(form.locator('.kp-menu')).toBeVisible();
  await expect(form.locator('.kp')).toBeHidden();
  await escoger(form, '');
  await expect(valor).toHaveValue('500.000');
  await tocar(form, '%');
  await escoger(form, '×');
  await expect(dice).toHaveText('¿Qué porcentaje?');
  await tocar(form, '3');
  await expect(valor).toHaveValue('15.000');
  await expect(dice).toContainText('3 % de 500.000');
  await expect(dice).toContainText('Sumado, $515.000');
  await expect(dice).toContainText('Restado, $485.000');
});

test('lo que no da se dice en la factura, y "Listo" no sigue', async ({ page }) => {
  const form = await gasto(page);
  await tocar(form, '÷');
  await expect(form.locator('.kp-cuenta:visible')).toHaveText('Escribe primero el valor');
  await tocar(form, '8', '000', '÷', '0');
  await expect(form.locator('.kp-cuenta:visible')).toHaveText('No se puede dividir entre cero');
  await expect(form.locator('#gasto-monto')).toHaveValue('');
  await form.locator('[data-gasto-seguir="monto"]').tap();
  await expect(form).toHaveAttribute('data-etapa-actual', 'monto');
  await tocar(form, '2');
  await expect(form.locator('#gasto-monto')).toHaveValue('4.000');
});

test('con teclado físico y lector: signos, lo que se anuncia, Tab y Escape', async ({ page }) => {
  await sembrar(page, estadoBase({ cuentas: [CUENTA], config: { ultimaVersionVista: 9999 } }));
  await page.goto('/#fijos');
  await page.waitForSelector('#sec-compromisos.active', { timeout: 10_000 });
  await page.evaluate(() => { const b = document.createElement('button'); b.dataset.action = 'abrir-perfil-fiscal'; document.body.appendChild(b); b.click(); b.remove(); });
  const campo = page.locator('#modal-fiscal [name="consignaciones"]');
  await campo.focus();
  const bandeja = page.locator('.bandeja--flotante');
  await expect(bandeja).toBeVisible();
  await page.keyboard.type('90000/2');
  await expect(campo).toHaveValue('45.000');
  await expect(bandeja.locator('[data-kp-dice]')).toHaveText('$45.000. 90.000 ÷ 2');
  // Los dos botones que no se ven salen al llegar con Tab.
  const sistema = bandeja.locator('[data-kp-sistema]');
  await sistema.focus();
  await expect(bandeja).toBeVisible();
  expect((await sistema.boundingBox()).height).toBeGreaterThanOrEqual(44);
  await campo.focus();
  await page.keyboard.press('Escape');
  await expect(page.locator('.bandeja--flotante')).toHaveCount(0);
  await expect(campo).toBeFocused();
  await expect(campo).toHaveValue('45.000');
});

test('en la primera vez, sin Ajustes a la mano: se escribe sin ver las teclas y se pasa al del teléfono', async ({ page }) => {
  await page.goto('/');
  await page.locator('#onboarding-nombre').fill('Camila');
  await page.locator('#onboarding .pu-casilla__marca').click();
  await page.locator('#form-onboarding [type="submit"]').click();
  await expect(page.locator('#lugares-titulo')).toBeVisible();
  await page.waitForTimeout(410); // dos toques seguidos cuentan como uno
  await page.locator('#onboarding .tl-tarjeta[data-tarjeta="nequi"] .tl-cara').press('Enter');
  const campo = page.locator('#lugar-monto');
  await campo.focus();
  const bandeja = page.locator('.bandeja--flotante');
  // Las teclas de Finko tienen nombre y dicen el valor.
  await bandeja.getByRole('button', { name: '5', exact: true }).press('Enter');
  await bandeja.getByRole('button', { name: 'Tres ceros' }).press('Enter');
  await expect(bandeja.locator('[data-kp-dice]')).toHaveText('$5.000');
  // Y desde ahí mismo se llega al teclado del teléfono, en este y en los siguientes valores.
  await bandeja.getByRole('button', { name: 'Usar el teclado del teléfono' }).press('Enter');
  await expect(bandeja).toHaveCount(0);
  await expect(campo).toBeFocused();
  await expect(campo).toHaveAttribute('inputmode', /numeric|decimal/);
  await campo.fill('420000');
  await campo.press('Enter');
  await page.locator('#form-lugares [type="submit"]').press('Enter');
  await expect.poll(async () => (await datos(page)).cuentas.map(c => c.saldo)).toEqual([420_000]);
});

test('en Ajustes se cambia al teclado del teléfono, y se vuelve', async ({ page }) => {
  await sembrar(page, estadoBase({ cuentas: [CUENTA], config: { ultimaVersionVista: 9999 } }));
  await page.goto('/#config');
  await page.locator('label[for="toggle-teclado"]').tap();
  await expect(page.locator('#toggle-teclado')).toBeChecked();
  await expect.poll(async () => (await datos(page)).config.tecladoTelefono).toBe(true);
  await page.locator('label[for="toggle-teclado"]').tap();
  await expect.poll(async () => (await datos(page)).config.tecladoTelefono).toBe(false);
});
