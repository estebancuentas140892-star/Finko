/**
 * teclado-porcentaje.test.js - ENT.2 (ADR 218 D5 y D6): el teclado de
 * porcentaje en el teléfono.
 *
 *  - D5: la tasa de una deuda abre el teclado de Finko con la coma en lugar
 *    de "000"; la cifra lleva el "%" y su unidad ("% E.A.", "% al mes") y la
 *    lectura dice la unidad completa. Se ve con coma y se guarda con punto.
 *  - D6: 0,28 % E.A. en una entidad pone el renglón en ámbar y ofrece
 *    "Usar 28 %" o "Dejar 0,28 %"; nunca lo cambia solo.
 *  - Me deben: el interés al mes, con un decimal.
 */

import { test, expect } from '@playwright/test';
import { sembrar, estadoBase } from './helpers/estado.js';

test.use({ viewport: { width: 393, height: 852 } });

const CUENTA = { id: 'c1', nombre: 'Bancolombia', banco: 'Bancolombia', tipo: 'Ahorros', saldo: 2_450_000, activa: true, fechaCreacion: '2026-01-01T00:00:00.000Z' };

const abrir = (page, accion) => page.evaluate((a) => {
  const b = document.createElement('button');
  b.dataset.action = a;
  document.body.appendChild(b);
  b.click();
  b.remove();
}, accion);

const estado = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('fk_v1')));

async function inicio(page) {
  await sembrar(page, estadoBase({ cuentas: [CUENTA], config: { ultimaVersionVista: 9999 } }));
  await page.goto('/#dash');
  await page.waitForSelector('#sec-dash.active', { timeout: 10_000 });
}

const marcar = async (hoja, teclas) => {
  for (const t of teclas) await hoja.locator(`[data-pregunta-on] [data-tecla="${t}"]`).click();
};

/** axe sobre la hoja abierta: solo lo serio y lo crítico. */
async function violaciones(page) {
  await page.addScriptTag({ path: 'node_modules/axe-core/axe.min.js' });
  return page.evaluate(async () => {
    const raiz = [...document.querySelectorAll('.modal-overlay[data-open]')].at(-1);
    const r = await window.axe.run(raiz, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] } });
    return r.violations.filter(v => v.impact === 'serious' || v.impact === 'critical')
      .map(v => `${v.id}: ${v.nodes.map(n => n.html.slice(0, 90)).join(' | ')}`);
  });
}

/** Deuda con una entidad hasta la tasa: monto, cuota, día y "Tasa". */
async function deudaEnLaTasa(page) {
  await inicio(page);
  await abrir(page, 'nuevo-compromiso');
  const hoja = page.locator('.modal-overlay[data-open]').last();
  await hoja.locator('[data-tipo="deuda-entidad"]').click();
  await hoja.locator('.deuda-entidad__op').first().click();
  await hoja.locator('.papel-teclado .chip-cat').first().click();
  await marcar(hoja, ['4', '5', '000', '000']);
  await hoja.locator('[data-preguntas-seguir]').click();
  await marcar(hoja, ['3', '2', '0', '000']);
  await hoja.locator('[data-preguntas-seguir]').click();
  await hoja.locator('[data-pregunta-on] [data-dia="10"]').click();
  await hoja.locator('.papel__mas', { hasText: 'Tasa' }).click();
  await expect(hoja.locator('[data-pregunta-on] #comp-tasa')).toBeVisible();
  return hoja;
}

test.describe('ENT.2 - el teclado de porcentaje', () => {
  test('D5: la tasa E.A. con coma, "% E.A.", la lectura y la coma que se apaga; se guarda con punto', async ({ page }) => {
    const hoja = await deudaEnLaTasa(page);
    const on = hoja.locator('[data-pregunta-on]');
    await expect(on.locator('.kp')).toHaveAttribute('aria-label', 'Teclado para escribir la tasa');
    await expect(on.locator('[data-tecla="000"]')).toHaveCount(0);
    await expect(on.locator('[data-tecla=","]')).toBeVisible();
    // El "%" y la unidad aparecen con la primera tecla.
    await expect(on.locator('.kp-cifra__u')).toBeHidden();
    await marcar(hoja, ['2', '8', ',', '5']);
    await expect(on.locator('#comp-tasa')).toHaveValue('28,5');
    await expect(on.locator('.kp-cifra__u')).toHaveText('% E.A.');
    await expect(on.locator('.kp-cifra__u')).toBeVisible();
    await expect(on.locator('#comp-tasa-lee')).toHaveText('Veintiocho coma cinco por ciento efectivo anual');
    await expect(on.locator('[data-tecla=","]')).toHaveAttribute('aria-disabled', 'true');
    // Dos decimales y nada más: los números se apagan y no escriben.
    await marcar(hoja, ['5']);
    await expect(on.locator('#comp-tasa')).toHaveValue('28,55');
    await expect(on.locator('[data-tecla="7"]')).toHaveClass(/kp__k--off/);
    await on.locator('[data-tecla="7"]').click({ force: true });
    await expect(on.locator('#comp-tasa')).toHaveValue('28,55');
    await on.locator('[data-tecla="borrar"]').click();
    await expect(on.locator('#comp-tasa')).toHaveValue('28,5');
    expect(await violaciones(page)).toEqual([]);
    await hoja.locator('[data-preguntas-seguir]').click();
    await hoja.locator('button[type="submit"]').click();
    const dialogo = page.locator('body > .modal-overlay[data-open]:not([id])');
    if (await dialogo.count()) await dialogo.locator('[data-role="confirmar"]').click();
    await expect(page.locator('#modal-compromiso[data-open]')).toHaveCount(0);
    await expect.poll(async () => (await estado(page)).compromisos?.length).toBe(1);
    expect((await estado(page)).compromisos[0]).toMatchObject({ tasa: 0.285, tasaUnidad: 'EA' });
  });

  test('D6: 0,28 % E.A. avisa en ámbar; "Usar 28 %" corrige y "Dejar" respeta lo escrito', async ({ page }) => {
    const hoja = await deudaEnLaTasa(page);
    const on = hoja.locator('[data-pregunta-on]');
    const aviso = on.locator('#comp-tasa-baja');
    await marcar(hoja, ['0', ',', '2', '8']);
    await expect(aviso).toBeVisible();
    await expect(aviso.locator('#comp-tasa-baja-t')).toHaveText('0,28 % E.A. es muy bajo para un crédito. ¿Es 28 %?');
    await expect(hoja.locator('#grupo-comp-tasa')).toHaveClass(/form-group--ambar/);
    // No lo cambia solo.
    await expect(on.locator('#comp-tasa')).toHaveValue('0,28');
    expect(await violaciones(page)).toEqual([]);
    await aviso.locator('[data-tasa-baja="usar"]').click();
    await expect(on.locator('#comp-tasa')).toHaveValue('28');
    await expect(aviso).toBeHidden();
    await expect(on.locator('#comp-tasa-lee')).toHaveText('Veintiocho por ciento efectivo anual');
    // Otra vez bajo: "Dejar" lo deja y el aviso se va.
    for (let i = 0; i < 3; i++) await on.locator('[data-tecla="borrar"]').click();
    await marcar(hoja, ['0', ',', '5']);
    await expect(aviso.locator('[data-tasa-baja="dejar"]')).toHaveText('Dejar 0,5 %');
    await aviso.locator('[data-tasa-baja="dejar"]').click();
    await expect(aviso).toBeHidden();
    await expect(on.locator('#comp-tasa')).toHaveValue('0,5');
    await expect(hoja.locator('#grupo-comp-tasa')).not.toHaveClass(/form-group--ambar/);
  });

  test('Me deben: el interés al mes con un decimal y su lectura', async ({ page }) => {
    await inicio(page);
    await abrir(page, 'nuevo-personal');
    const hoja = page.locator('.modal-overlay[data-open]').last();
    await hoja.locator('input[name="persona"]').first().fill('Camila');
    await hoja.locator('[data-preguntas-seguir]').click();
    await marcar(hoja, ['2', '0', '0', '000']);
    await hoja.locator('[data-preguntas-seguir]').click();
    await hoja.locator('[data-pregunta-on] input[type="radio"]').first().check({ force: true });
    await hoja.locator('button:visible', { hasText: 'Interés' }).first().click();
    const on = hoja.locator('[data-pregunta-on]');
    await marcar(hoja, [',', '5']);
    await expect(on.locator('#pers-tasa')).toHaveValue('0,5');
    // Un decimal: el segundo no cabe.
    await expect(on.locator('[data-tecla="5"]')).toHaveAttribute('aria-disabled', 'true');
    await expect(on.locator('.kp-cifra__u')).toHaveText('% al mes');
    await expect(on.locator('#pers-tasa-lee')).toHaveText('Cero coma cinco por ciento al mes');
    expect(await violaciones(page)).toEqual([]);
  });
});
