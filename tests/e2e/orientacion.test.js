/**
 * orientacion.test.js - ORI.1 (ADR 215): la orientación del teléfono.
 *
 * El (?) del encabezado abre "¿Para qué sirve?" con el texto del lugar a la
 * vista; sus filas llevan al lugar correcto y cierran la hoja. La hoja pasa
 * axe y la zona de toque de 44 px en los dos temas (misma vara que
 * a11y-gastos.test.js). En escritorio el (?) no existe.
 */

import { test, expect } from '@playwright/test';
import { sembrar, estadoBase } from './helpers/estado.js';

const CREADO = '2026-01-01T00:00:00.000Z';
const hoy = new Date();
const HOY = `${hoy.getFullYear()}-${String(hoy.getMonth() + 1).padStart(2, '0')}-${String(hoy.getDate()).padStart(2, '0')}`;
const NEQUI = { id: 'c1', nombre: 'Nequi', banco: 'Nequi', tipo: 'Nequi', saldo: 850_000, activa: true, fechaCreacion: CREADO };

const CON_DATOS = estadoBase({
  cuentas: [NEQUI],
  gastos: [{ id: 'g1', categoria: 'Café', monto: 9_500, fecha: HOY, cuentaId: 'c1' }],
});
const UNA_CUENTA = estadoBase({ cuentas: [NEQUI] });

/** axe sobre la hoja abierta: solo lo serio y lo crítico. */
async function violaciones(page) {
  await page.addScriptTag({ path: 'node_modules/axe-core/axe.min.js' });
  return page.evaluate(async () => {
    const raiz = [...document.querySelectorAll('.modal-overlay[data-open]')].at(-1) ?? document.querySelector('main');
    const r = await window.axe.run(raiz, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] } });
    return r.violations.filter(v => v.impact === 'serious' || v.impact === 'critical')
      .map(v => `${v.id}: ${v.nodes.map(n => n.html.slice(0, 90)).join(' | ')}`);
  });
}

/** Los controles de la hoja (o de la sección) cuya zona de toque real queda bajo 44 px. */
function zonasChicas() {
  const raiz = [...document.querySelectorAll('.modal-overlay[data-open]')].at(-1) ?? document.querySelector('section.section.active');
  const visible = (e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(e).visibility !== 'hidden' && !e.closest('[hidden], [inert]'); };
  const out = [];
  for (const c of [...raiz.querySelectorAll('button:not(:disabled), a[href]')].filter(visible)) {
    c.scrollIntoView({ block: 'center', inline: 'nearest', behavior: 'instant' });
    const r = c.getBoundingClientRect();
    const cx = r.left + r.width / 2;
    const cy = r.top + r.height / 2;
    const es = (x, y) => { const e = document.elementFromPoint(x, y); return Boolean(e && (e === c || c.contains(e))); };
    const nombre = (c.getAttribute('aria-label') || c.textContent || c.className).replace(/\s+/g, ' ').trim().slice(0, 40);
    if (!es(cx, cy)) { out.push(`tapado: ${nombre}`); continue; }
    let up = 0; while (up < 30 && es(cx, cy - up - 1)) up++;
    let dn = 0; while (dn < 30 && es(cx, cy + dn + 1)) dn++;
    let lf = 0; while (lf < 30 && es(cx - lf - 1, cy)) lf++;
    let rt = 0; while (rt < 30 && es(cx + rt + 1, cy)) rt++;
    if (lf + rt + 1 < 44 || up + dn + 1 < 44) out.push(`${lf + rt + 1}x${up + dn + 1}: ${nombre}`);
  }
  return out;
}

/** Cierra lo que se abra solo al entrar (novedades). */
async function despejar(page) {
  for (let i = 0; i < 3 && await page.locator('.modal-overlay[data-open]').count(); i++) {
    await page.keyboard.press('Escape');
    await page.waitForTimeout(300);
  }
}

for (const tema of ['dark', 'light']) {
  test.describe(`"¿Para qué sirve?", tema ${tema === 'dark' ? 'oscuro' : 'claro'} (ORI.1a, ADR 215)`, () => {
    test.use({ viewport: { width: 393, height: 740 }, colorScheme: tema });
    test.beforeEach(async ({ page }) => {
      if (tema === 'light') await page.addInitScript(() => localStorage.setItem('fk_theme', 'light'));
    });

    test('el (?) de Gastos abre la hoja de Día a día; una fila lleva a Deudas y la cierra', async ({ page }) => {
      await sembrar(page, CON_DATOS);
      await page.goto('/#gast');
      await expect(page.locator('#sec-gast.active')).toBeVisible({ timeout: 10_000 });
      await despejar(page);
      await page.locator('#sec-gast .bloque-gastos__ayuda').click();
      const hoja = page.locator('#modal-para-que[data-open]');
      await expect(hoja.locator('#para-que-titulo')).toHaveText('¿Para qué sirve Día a día?');
      await expect(hoja.locator('.para-que__texto')).toContainText('Gastos te muestra en qué gastas');
      await page.waitForTimeout(250);
      const malos = [...(await violaciones(page)), ...(await page.evaluate(zonasChicas))];
      expect(malos, malos.join('\n')).toEqual([]);
      await hoja.locator('.para-que__fila[href="#deudas"]').click();
      await expect(page).toHaveURL(/#deudas$/);
      await expect(page.locator('#modal-para-que[data-open]')).toHaveCount(0);
    });

    test('en Ahorro el (?) abre la hoja de la pestaña, con los cuatro lugares', async ({ page }) => {
      await sembrar(page, UNA_CUENTA);
      await page.goto('/#apartados');
      await expect(page.locator('#sec-apartados.active')).toBeVisible({ timeout: 10_000 });
      await despejar(page);
      await page.locator('#sec-apartados .bloque-ahorro__ayuda').click();
      const hoja = page.locator('#modal-para-que[data-open]');
      await expect(hoja.locator('#para-que-titulo')).toHaveText('¿Para qué sirve Reservas?');
      await expect(hoja.locator('.para-que__fila--aqui')).toContainText('Reservas · estás aquí');
      await expect(hoja.locator('a.para-que__fila')).toHaveCount(3);
      await page.waitForTimeout(250);
      const malos = [...(await violaciones(page)), ...(await page.evaluate(zonasChicas))];
      expect(malos, malos.join('\n')).toEqual([]);
    });
  });
}

test.describe('el (?) en las pantallas de Más (ORI.1a)', () => {
  test.use({ viewport: { width: 393, height: 740 } });

  test('Me deben sin préstamos: el (?) sigue en el encabezado y abre su hoja', async ({ page }) => {
    await sembrar(page, UNA_CUENTA);
    await page.goto('/#personales');
    await expect(page.locator('#sec-personales.active')).toBeVisible({ timeout: 10_000 });
    await despejar(page);
    await page.locator('#sec-personales .section__ayuda').click();
    await expect(page.locator('#modal-para-que[data-open] #para-que-titulo')).toHaveText('¿Para qué sirve Me deben?');
  });

  test('Mis cuentas con datos: el (?), el ojo y el + en una fila, sin tapar el título', async ({ page }) => {
    await sembrar(page, CON_DATOS);
    await page.goto('/#tesoreria');
    await expect(page.locator('#sec-tesoreria.active')).toBeVisible({ timeout: 10_000 });
    await despejar(page);
    const caja = async (sel) => page.locator(`#sec-tesoreria > .section__header ${sel}`).boundingBox();
    const [titulo, ayuda, ojo, mas] = await Promise.all(['.section__title', '.section__ayuda', '.section__ojo', '.btn-primary'].map(caja));
    expect(ayuda.y).toBeCloseTo(ojo.y, 0);
    expect(ojo.y).toBeCloseTo(mas.y, 0);
    expect(titulo.x + titulo.width).toBeLessThanOrEqual(ayuda.x);
    expect(ayuda.x + ayuda.width).toBeLessThan(ojo.x);
    expect(ojo.x + ojo.width).toBeLessThan(mas.x);
  });
});

test.describe('escritorio no cambia (ORI.1a)', () => {
  test.use({ viewport: { width: 1280, height: 800 } });

  test('sin (?) en ningún encabezado', async ({ page }) => {
    await sembrar(page, CON_DATOS);
    await page.goto('/#tesoreria');
    await expect(page.locator('#sec-tesoreria.active')).toBeVisible({ timeout: 10_000 });
    await expect(page.locator('.boton-ayuda:visible')).toHaveCount(0);
  });
});
