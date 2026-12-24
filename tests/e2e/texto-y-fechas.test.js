/**
 * texto-y-fechas.test.js - ENT.5 (ADR 218 D9 y D10) en el teléfono.
 *
 *  - D9: el nombre de la meta pide mayúscula en cada palabra y Enter dice
 *    "siguiente"; la nota, mayúscula al empezar y "listo".
 *  - D10: "¿Para cuándo la quieres?" salta a los doce meses tocando el mes;
 *    las flechas cambian de año y elegir un mes vuelve a sus días, con el
 *    mismo alto. Es una fecha por venir: lo que ya pasó se apaga.
 */

import { test, expect } from '@playwright/test';
import { sembrar, estadoBase } from './helpers/estado.js';
import { hacer } from './helpers/registrar.js';

test.use({ viewport: { width: 390, height: 844 } });

const CUENTAS = [
  { id: 'c1', nombre: 'Nequi', banco: 'Nequi', tipo: 'Nequi', saldo: 500_000, activa: true, fechaCreacion: '2026-07-01T00:00:00.000Z' },
];
const MESES = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];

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

test.describe('ENT.5 - el texto por propósito y saltar a mes y año', () => {
  test('la meta: su nombre con su teclado y la fecha a un año, sin pasar mes por mes', async ({ page }) => {
    await sembrar(page, estadoBase({ cuentas: CUENTAS, metas: [] }));
    await page.goto('/#metas');
    await page.waitForSelector('#sec-metas.active', { timeout: 10_000 });
    await hacer(page, 'nueva-meta');
    const form = page.locator('#form-meta');
    await expect(form).toHaveAttribute('data-pregunta-actual', 'nombre');

    // D9: el nombre de una cosa.
    const nombre = form.locator('#meta-nombre');
    await expect(nombre).toHaveAttribute('autocapitalize', 'words');
    await expect(nombre).toHaveAttribute('enterkeyhint', 'next');
    await expect(nombre).toHaveAttribute('autocorrect', 'on');
    await expect(form.locator('#meta-nota')).toHaveAttribute('autocapitalize', 'sentences');
    await expect(form.locator('#meta-nota')).toHaveAttribute('enterkeyhint', 'done');

    await nombre.fill('Viaje a Cartagena');
    await nombre.press('Enter');
    await form.locator('.meta-teja', { hasText: 'Viajes' }).click();
    for (const t of ['6', '000', '000']) await form.locator(`[data-pregunta-on] [data-tecla="${t}"]`).click();
    await form.locator('[data-preguntas-seguir]').click();
    await expect(form).toHaveAttribute('data-pregunta-actual', 'fecha');

    // D10: lo que ya pasó se apaga.
    const cal = form.locator('[data-pregunta-on] [data-calendario-finko]');
    await expect(cal.locator('[data-calf-mover="-1"]')).toBeDisabled();
    const hoy = new Date();
    if (hoy.getDate() > 1) {
      const ayer = new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate() - 1);
      const iso = `${ayer.getFullYear()}-${String(ayer.getMonth() + 1).padStart(2, '0')}-${String(ayer.getDate()).padStart(2, '0')}`;
      await expect(cal.locator(`[data-calf-dia="${iso}"]`)).toBeDisabled();
    }

    // Tocar el mes: los doce meses, en el mismo alto.
    const altoDias = await cal.locator('.calf__rejilla').evaluate(el => el.offsetHeight);
    await cal.locator('[data-calf-meses]').click();
    await expect(cal).toHaveAttribute('data-calf-vista', 'meses');
    await expect(cal.locator('[data-calf-mes]')).toHaveText(['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic']);
    expect(Math.abs(await cal.locator('.calf__meses').evaluate(el => el.offsetHeight) - altoDias)).toBeLessThanOrEqual(2);
    await expect(cal.locator('[data-calf-anio="-1"]')).toBeDisabled();
    if (hoy.getMonth() > 0) await expect(cal.locator(`[data-calf-mes="${hoy.getMonth() - 1}"]`)).toBeDisabled();
    expect(await violaciones(page)).toEqual([]);

    // Un año adelante y junio: vuelve a los días de junio.
    const anio = hoy.getFullYear() + 1;
    await cal.locator('[data-calf-anio="1"]').click();
    await expect(cal.locator('[data-calf-dias]')).toHaveText(String(anio));
    // Cambiar de año no cambia el alto.
    expect(Math.abs(await cal.locator('.calf__meses').evaluate(el => el.offsetHeight) - altoDias)).toBeLessThanOrEqual(2);
    await cal.locator('[data-calf-mes="5"]').click();
    await expect(cal).toHaveAttribute('data-calf-vista', 'dias');
    await expect(cal.locator('[data-calf-meses]')).toHaveText(`${MESES[5]} ${anio}`);
    await cal.locator(`[data-calf-dia="${anio}-06-15"]`).click();
    await expect(form).toHaveAttribute('data-pregunta-actual', 'resumen');
    await expect(form.locator('#meta-fecha')).toHaveValue(`${anio}-06-15`);
  });
});
