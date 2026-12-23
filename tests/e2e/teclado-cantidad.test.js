/**
 * teclado-cantidad.test.js - ENT.3 (ADR 218 D7): el teclado de cantidad en
 * el teléfono.
 *
 *  - Las cuotas que faltan de una deuda abren el teclado de Finko sin coma
 *    ni "000", con la unidad junto a la cifra ("24 cuotas", "1 cuota") y la
 *    lectura ("Veinticuatro cuotas").
 *  - Lo que pasa del máximo no sigue al tocar "Listo": el renglón va en
 *    ámbar, dice "600 cuotas es lo máximo." y no borra lo escrito; escribir
 *    otra vez quita el aviso.
 *  - La inversión ofrece la ficha "Sin plazo fijo".
 */

import { test, expect } from '@playwright/test';
import { sembrar, estadoBase } from './helpers/estado.js';
import { hacer } from './helpers/registrar.js';

test.use({ viewport: { width: 393, height: 852 } });

const CUENTA = { id: 'c1', nombre: 'Bancolombia', banco: 'Bancolombia', tipo: 'Ahorros', saldo: 7_460_000, activa: true, fechaCreacion: '2026-01-01T00:00:00.000Z' };

const abrir = (page, accion) => page.evaluate((a) => {
  const b = document.createElement('button');
  b.dataset.action = a;
  document.body.appendChild(b);
  b.click();
  b.remove();
}, accion);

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

/** Deuda con una entidad hasta "Cuotas que faltan". */
async function deudaEnLasCuotas(page) {
  await sembrar(page, estadoBase({ cuentas: [CUENTA], config: { ultimaVersionVista: 9999 } }));
  await page.goto('/#dash');
  await page.waitForSelector('#sec-dash.active', { timeout: 10_000 });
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
  await hoja.locator('.papel__mas', { hasText: 'Cuotas que faltan' }).click();
  await expect(hoja.locator('[data-pregunta-on] #comp-cuotas-restantes')).toBeVisible();
  return hoja;
}

test.describe('ENT.3 - el teclado de cantidad', () => {
  test('las cuotas con su unidad y su lectura, sin coma ni "000"', async ({ page }) => {
    const hoja = await deudaEnLasCuotas(page);
    const on = hoja.locator('[data-pregunta-on]');
    await expect(on.locator('[data-tecla=","]')).toHaveCount(0);
    await expect(on.locator('[data-tecla="000"]')).toHaveCount(0);
    await marcar(hoja, ['1']);
    await expect(on.locator('.kp-cifra__u')).toHaveText('cuota');
    await expect(on.locator('#comp-cuotas-restantes-lee')).toHaveText('Una cuota');
    await marcar(hoja, ['2']);
    await expect(on.locator('#comp-cuotas-restantes')).toHaveValue('12');
    await expect(on.locator('.kp-cifra__u')).toHaveText('cuotas');
    await expect(on.locator('#comp-cuotas-restantes-lee')).toHaveText('Doce cuotas');
    expect(await violaciones(page)).toEqual([]);
    await hoja.locator('[data-preguntas-seguir]').click();
    await expect(hoja.locator('#comp-cuotas-restantes')).toBeHidden();
  });

  test('más de 600 no sigue: aviso ámbar, lo escrito se queda y escribir otra vez lo quita', async ({ page }) => {
    const hoja = await deudaEnLasCuotas(page);
    const on = hoja.locator('[data-pregunta-on]');
    await marcar(hoja, ['7', '0', '0']);
    await hoja.locator('[data-preguntas-seguir]').click();
    const aviso = on.locator('[data-rango-aviso]');
    await expect(aviso).toHaveText('600 cuotas es lo máximo.');
    await expect(aviso).toBeVisible();
    await expect(on.locator('#comp-cuotas-restantes')).toHaveValue('700');
    await expect(on.locator('#comp-cuotas-restantes')).toBeVisible();
    await expect(hoja.locator('[data-pregunta-on][data-pregunta-id]')).toHaveClass(/form-group--ambar/);
    expect(await violaciones(page)).toEqual([]);
    await on.locator('[data-tecla="borrar"]').click();
    await expect(aviso).toBeHidden();
    await expect(hoja.locator('[data-pregunta-on][data-pregunta-id]')).not.toHaveClass(/form-group--ambar/);
    await hoja.locator('[data-preguntas-seguir]').click();
    await expect(hoja.locator('#comp-cuotas-restantes')).toBeHidden();
  });

  test('la inversión ofrece "Sin plazo fijo", que escribe 0', async ({ page }) => {
    await sembrar(page, estadoBase({ cuentas: [CUENTA], inversiones: [] }));
    await page.goto('/#inversion');
    await page.waitForSelector('#sec-inversion.active', { timeout: 10_000 });
    await hacer(page, 'inversion-nueva');
    const form = page.locator('#modal-inversion #form-inversion');
    await form.locator('.inv-teja', { hasText: 'CDT' }).click();
    await form.locator('#inv-nombre').fill('CDT Bancolombia');
    await form.locator('[data-preguntas-seguir]').click();
    await marcar(form, ['5', '000', '000']);
    await form.locator('[data-preguntas-seguir]').click();
    await form.locator('.inv-origen-op', { hasText: 'Bancolombia' }).click();
    await form.locator('.papel__mas', { hasText: 'Plazo' }).click();
    await expect(form).toHaveAttribute('data-pregunta-actual', 'plazo');
    const ficha = form.locator('[data-pregunta-on] [data-atajo-monto="0"]');
    await expect(ficha).toContainText('Sin plazo fijo');
    await ficha.click();
    await expect(form.locator('#inv-plazo')).toHaveValue('0');
  });
});
