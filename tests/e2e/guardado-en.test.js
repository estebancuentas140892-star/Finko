/**
 * guardado-en.test.js - "¿Dónde lo guardas?" (AH.9, ADR 174 D3 y D4; GUA.1,
 * ADR 217).
 *
 * - Lo guardado se ve con su tipo: en la hoja de Nequi ("Meta · Bolsillo
 *   «Viaje»"), en la ficha de la meta, y aportar propone Nequi.
 * - En el teléfono, una pregunta por pantalla: la cuenta, saldo o separado,
 *   el espacio de esa entidad y el nombre ("Omitir" o "Listo"). Nu no
 *   pregunta el espacio (solo tiene la Cajita); una entidad sin catálogo
 *   confirmado pide escribirlo; Efectivo no tiene pasos. Cambiar a otra
 *   entidad quita solo su espacio y lo avisa.
 * - En escritorio los pasos se ven juntos, cada uno cuando hace falta.
 * - axe (WCAG 2.2 AA) y zonas de 44 px en cada pantalla, a 320 y 393 px, en
 *   oscuro y en claro, y nada se sale a 320 px con la letra al 115 %.
 */

import { test, expect } from '@playwright/test';
import { sembrar, estadoBase } from './helpers/estado.js';

const CUENTAS = [
  { id: 'c1', nombre: 'Bancolombia', banco: 'Bancolombia', tipo: 'Ahorros', saldo: 2_000_000, activa: true, fechaCreacion: '2026-01-01T00:00:00.000Z' },
  { id: 'c2', nombre: 'Nequi', banco: 'Nequi', tipo: 'Ahorros', saldo: 400_000, activa: true, fechaCreacion: '2026-01-01T00:00:00.000Z' },
  { id: 'c3', nombre: 'Nu', banco: 'Nubank', tipo: 'Ahorros', saldo: 300_000, activa: true, fechaCreacion: '2026-01-01T00:00:00.000Z' },
  { id: 'c4', nombre: 'Davivienda', banco: 'Davivienda', tipo: 'Ahorros', saldo: 100_000, activa: true, fechaCreacion: '2026-01-01T00:00:00.000Z' },
  { id: 'ce', nombre: 'Efectivo', banco: 'Efectivo', tipo: 'Efectivo', saldo: 50_000, activa: true, fechaCreacion: '2026-01-01T00:00:00.000Z' },
];
const META = (extra = {}) => ({
  id: 'm1', nombre: 'Viaje a la playa', montoObjetivo: 2_000_000, montoActual: 300_000, fechaLimite: null,
  categoria: null, icono: null, nota: '', completada: false, planAportes: [],
  guardadoEn: null, fechaCreacion: '2026-01-01T00:00:00.000Z', ...extra,
});

const metaGuardada = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('fk_v1')).metas[0]);

/** Abre la ficha de la meta y toca "Dónde lo guardas" (o su renglón). */
async function abrirDonde(page) {
  await page.goto('/#metas');
  await page.locator('#lista-metas [data-id="m1"] .list-item__detalle').first().click({ timeout: 10_000 });
  const ficha = page.locator('#modal-detalle-fila[data-open]');
  await ficha.locator('[data-paso="Dónde lo guardas"]').click();
  const form = page.locator('#modal-meta[data-open] #form-meta');
  await expect(form).toHaveAttribute('data-pregunta-actual', 'guardado');
  return form;
}

const titulo = (form) => form.locator('[data-preguntas-t]');

/** Toca una opción de la pantalla a la vista y espera la siguiente. */
async function elegir(form, texto, siguiente) {
  await form.locator('[data-pregunta-on] label', { hasText: texto }).first().click();
  if (siguiente) await expect(form).toHaveAttribute('data-pregunta-actual', siguiente);
}

/** Toca un espacio por su id y espera la siguiente pantalla. */
async function espacio(form, id, siguiente) {
  await form.locator(`[data-pregunta-on] label:has(> input[name="guardadoEspacio"][value="${id}"])`).click();
  if (siguiente) await expect(form).toHaveAttribute('data-pregunta-actual', siguiente);
}

/** Toca una cuenta por su id y espera la siguiente pantalla. */
async function cuenta(form, id, siguiente) {
  await form.locator(`[data-pregunta-on] label:has(> input[name="guardadoCuentaId"][value="${id}"])`).click();
  if (siguiente) await expect(form).toHaveAttribute('data-pregunta-actual', siguiente);
}

test.describe('¿Dónde lo guardas? (AH.9, ADR 174; GUA.1, ADR 217)', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true });

  test('la meta en el Bolsillo de Nequi: en la hoja de Nequi, en su ficha y al aportar', async ({ page }) => {
    const guardadoEn = { cuentaId: 'c2', lugar: 'separado', espacio: 'nequi-bolsillo', bolsillo: 'Viaje' };
    await sembrar(page, estadoBase({ cuentas: CUENTAS, metas: [META({ guardadoEn })] }));
    await page.goto('/#tesoreria');
    const sec = page.locator('#sec-tesoreria');
    await sec.locator('.cuenta-card[data-id="c2"] .list-item__detalle').click({ timeout: 10_000 });
    const hoja = page.locator('#modal-detalle-fila[data-open]');
    // MCD.1b (ADR 210 D6): "Guardado aquí" es una fila del papel de la cuenta.
    const aqui = hoja.locator('.papel__fila--guardado');
    await expect(aqui.locator('.papel__k-chico')).toHaveText('Guardado aquí');
    await expect(aqui.locator('.papel__v-fila')).toHaveText('Viaje a la playa · $300.000');
    await expect(aqui.locator('.papel__sub')).toHaveText('Meta · Bolsillo «Viaje»: ya salió de este saldo');
    await page.keyboard.press('Escape');
    await expect(page.locator('#modal-detalle-fila[data-open]')).toHaveCount(0);

    // Bancolombia no tiene nada guardado.
    await sec.locator('.cuenta-card[data-id="c1"] .list-item__detalle').click();
    await expect(page.locator('#modal-detalle-fila[data-open] .detalle-fila__titulo')).toHaveText('Bancolombia');
    await expect(page.locator('#modal-detalle-fila[data-open] .papel__fila--guardado')).toHaveCount(0);
    await page.keyboard.press('Escape');

    // La ficha de la meta dice dónde está, y aportar propone Nequi.
    await page.goto('/#metas');
    await page.locator('#lista-metas [data-id="m1"] .list-item__detalle').first().click({ timeout: 10_000 });
    const ficha = page.locator('#modal-detalle-fila[data-open]');
    // AHO.4c (ADR 216 D2): en la ficha, el renglón "Guardado en".
    await expect(ficha.locator('.meta-ficha__dato[data-paso="Dónde lo guardas"]')).toContainText('Guardado en');
    await expect(ficha.locator('.meta-ficha__dato[data-paso="Dónde lo guardas"] .meta-ficha__v')).toHaveText('Nequi · Bolsillo «Viaje»');
    await ficha.locator('[data-target-action="abonar-meta"]').click();
    await expect(page.locator('#modal-abono-meta[data-open] input[name="cuentaId"][value="c2"]')).toBeChecked();
  });

  test('un dato de antes (cuenta y bolsillo) se lee sin migrar: separado, con su nombre', async ({ page }) => {
    await sembrar(page, estadoBase({ cuentas: CUENTAS, metas: [META({ guardadoEn: { cuentaId: 'c2', bolsillo: 'Viaje' } })] }));
    await page.goto('/#metas');
    await page.locator('#lista-metas [data-id="m1"] .list-item__detalle').first().click({ timeout: 10_000 });
    await expect(page.locator('#modal-detalle-fila[data-open] .meta-ficha__dato[data-paso="Dónde lo guardas"] .meta-ficha__v')).toHaveText('Nequi · Separado «Viaje»');
  });

  test('Nequi, una pregunta por pantalla: separado, Bolsillo, su nombre y el papel dice el tipo', async ({ page }) => {
    await sembrar(page, estadoBase({ cuentas: CUENTAS, metas: [META()] }));
    const form = await abrirDonde(page);
    await expect(titulo(form)).toHaveText('¿En qué cuenta lo guardas?');
    await expect(form.locator('[data-guardado-ahora-no]')).toBeVisible();
    await expect(form.locator('[data-guardado-quitar]')).toBeHidden();
    await cuenta(form, 'c2', 'guardadoLugar');
    await expect(titulo(form)).toHaveText('¿Dónde tienes ese dinero?');
    await expect(form.locator('[data-preguntas-s]')).toHaveText('Piensa en cómo lo ves en tu app de Nequi.');
    await expect(form.locator('[data-pregunta-on] .guardado-lugar__t')).toHaveText(['En mi saldo disponible', 'Lo tengo separado para ahorrar']);
    await expect(form.locator('[data-pregunta-on] .guardado-lugar__svg')).toHaveCount(2);
    await elegir(form, 'Lo tengo separado', 'guardadoEspacio');
    await expect(titulo(form)).toHaveText('¿En qué espacio de Nequi?');
    await expect(form.locator('[data-pregunta-on] .guardado-esp__n')).toHaveText(['Bolsillo', 'Bolsillo Interesante', 'Meta', 'Colchón']);
    await expect(form.locator('[data-pregunta-on] .guardado-esp__chip')).toHaveText('A plazo');
    await expect(form.locator('[data-pregunta-on] .guardado-esp__no')).toHaveText('No lo veo aquí');
    await espacio(form, 'nequi-bolsillo', 'guardadoNombre');
    await expect(titulo(form)).toHaveText('¿Qué nombre le pusiste a tu Bolsillo?');
    await expect(form.locator('[data-preguntas-saltar]')).toHaveText('Omitir');
    // La línea "Guardado en" crece paso a paso; lo de antes se toca para volver.
    const camino = form.locator('[data-pregunta-on] [data-guardado-camino]');
    await expect(camino.locator('.guardado-camino__pieza')).toHaveText(['Separado para ahorrar', 'Bolsillo', 'Nombre']);
    await camino.getByRole('button', { name: 'Cambiar el espacio: Bolsillo' }).click();
    await expect(form).toHaveAttribute('data-pregunta-actual', 'guardadoEspacio');
    await espacio(form, 'nequi-bolsillo', 'guardadoNombre');
    await form.locator('input[name="guardadoBolsillo"]').fill('Viaje a Cartagena');
    await form.locator('input[name="guardadoBolsillo"]').press('Enter');
    await expect(form).toHaveAttribute('data-pregunta-actual', 'resumen');
    const fila = form.locator('[data-papel-extra] .papel__fila', { hasText: 'Guardado en' });
    await expect(fila.locator('.papel__v-fila')).toHaveText('Nequi · Bolsillo');
    await expect(fila.locator('.papel__sub')).toHaveText(['«Viaje a Cartagena»', 'En tu app lo verás aparte, en tu Bolsillo.']);
    await form.locator('button[type="submit"]').click();
    await expect.poll(async () => (await metaGuardada(page)).guardadoEn)
      .toEqual({ cuentaId: 'c2', lugar: 'separado', espacio: 'nequi-bolsillo', bolsillo: 'Viaje a Cartagena' });
  });

  test('cambiar de Nequi a Nu quita solo el Colchón y lo avisa; Nu va derecho a su Cajita', async ({ page }) => {
    const guardadoEn = { cuentaId: 'c2', lugar: 'separado', espacio: 'nequi-colchon', bolsillo: 'Viaje' };
    await sembrar(page, estadoBase({ cuentas: CUENTAS, metas: [META({ guardadoEn })] }));
    const form = await abrirDonde(page);
    await expect(form.locator('[data-guardado-quitar]')).toBeVisible();
    await expect(form.locator('[data-guardado-ahora-no]')).toBeHidden();
    await cuenta(form, 'c3', 'guardadoLugar');
    const aviso = form.locator('[data-pregunta-on] [data-guardado-aviso]');
    await expect(aviso).toBeVisible();
    await expect(aviso).toHaveText('Cambiaste de Nequi a Nu. Quitamos «Colchón», que era de Nequi. Tu nombre «Viaje» sigue aquí.');
    await expect(form.locator('[data-pregunta-on] .guardado-lugar__s').last()).toHaveText('En una Cajita de Nu.');
    // "Separado" sigue marcado: tocarlo de nuevo sigue (elegir avanza).
    await expect(form.locator('[data-pregunta-on] input[value="separado"]')).toBeChecked();
    await elegir(form, 'Lo tengo separado', 'guardadoNombre');
    await expect(aviso).toBeHidden();
    await expect(titulo(form)).toHaveText('¿Qué nombre le pusiste a tu Cajita?');
    await expect(form.locator('input[name="guardadoBolsillo"]')).toHaveValue('Viaje');
    await form.locator('[data-preguntas-seguir]').click();
    await form.locator('button[type="submit"]').click();
    await expect.poll(async () => (await metaGuardada(page)).guardadoEn)
      .toEqual({ cuentaId: 'c3', lugar: 'separado', espacio: 'nu-cajita', bolsillo: 'Viaje' });
  });

  test('sin catálogo confirmado pide escribirlo; Efectivo no tiene pasos; "Quitar" lo borra', async ({ page }) => {
    await sembrar(page, estadoBase({ cuentas: CUENTAS, metas: [META()] }));
    let form = await abrirDonde(page);
    await cuenta(form, 'c4', 'guardadoLugar');
    await elegir(form, 'Lo tengo separado', 'guardadoNombre');
    await expect(titulo(form)).toHaveText('¿Cómo se llama ese espacio en Davivienda?');
    await expect(form.locator('[data-preguntas-s]')).toHaveText('Escríbelo como aparece en tu app. Aún no tenemos los espacios de Davivienda.');
    // "Omitir": sin nombre, separado.
    await form.locator('[data-preguntas-saltar]').click();
    await expect(form).toHaveAttribute('data-pregunta-actual', 'resumen');
    await expect(form.locator('[data-papel-extra] .papel__fila', { hasText: 'Guardado en' }).locator('.papel__v-fila')).toHaveText('Davivienda · Separado');

    // Efectivo: elegirlo vuelve al papel con "Efectivo".
    await form.locator('[data-papel-extra] .papel__fila', { hasText: 'Guardado en' }).click();
    await cuenta(form, 'ce', 'resumen');
    await expect(form.locator('[data-papel-extra] .papel__fila', { hasText: 'Guardado en' }).locator('.papel__v-fila')).toHaveText('Efectivo');
    await expect(form.locator('[data-papel-extra] .papel__fila', { hasText: 'Guardado en' }).locator('.papel__sub')).toHaveCount(0);
    await form.locator('button[type="submit"]').click();
    await expect.poll(async () => (await metaGuardada(page)).guardadoEn).toEqual({ cuentaId: 'ce', lugar: null, espacio: null, bolsillo: null });

    // "Quitar dónde lo guardas" lo borra todo.
    await page.keyboard.press('Escape');
    form = await abrirDonde(page);
    await form.locator('[data-guardado-quitar]').click();
    await expect(form).toHaveAttribute('data-pregunta-actual', 'resumen');
    await expect(form.locator('[data-papel-extra] .papel__mas', { hasText: 'Dónde lo guardas' })).toBeVisible();
    await form.locator('button[type="submit"]').click();
    await expect.poll(async () => (await metaGuardada(page)).guardadoEn).toBeNull();
  });
});

test.describe('¿Dónde lo guardas? en escritorio (GUA.1, ADR 217 D2)', () => {
  test.use({ viewport: { width: 1280, height: 900 } });

  test('los pasos aparecen cuando hacen falta, sin "Ahora no"', async ({ page }) => {
    await sembrar(page, estadoBase({ cuentas: CUENTAS, metas: [META()] }));
    await page.goto('/#metas');
    await page.waitForSelector('#sec-metas.active', { timeout: 10_000 });
    await page.evaluate(() => {
      const b = document.createElement('button');
      Object.assign(b.dataset, { action: 'editar-meta', id: 'm1' });
      document.body.appendChild(b);
      b.click();
      b.remove();
    });
    const form = page.locator('#modal-meta[data-open] #form-meta');
    const grupo = form.locator('[data-guardado-grupo]');
    await expect(grupo.locator('[data-guardado-paso="lugar"]')).toBeHidden();
    await expect(grupo.locator('[data-guardado-ahora-no]')).toBeHidden();
    await grupo.locator('label', { hasText: 'Nequi' }).first().click();
    await expect(grupo.locator('[data-guardado-paso="lugar"]')).toBeVisible();
    await expect(grupo.locator('.guardado-en__k').first()).toBeVisible();
    await grupo.locator('.guardado-lugar__op', { hasText: 'Lo tengo separado' }).click();
    await expect(grupo.locator('[data-guardado-paso="espacio"]')).toBeVisible();
    await grupo.locator('.guardado-esp__op', { hasText: 'Meta' }).click();
    await expect(grupo.locator('[data-guardado-nombre-k]')).toHaveText('¿Qué nombre le pusiste a tu Meta?');
    await grupo.locator('input[name="guardadoBolsillo"]').fill('Moto');
    await form.locator('button[type="submit"]').click();
    await expect.poll(async () => (await metaGuardada(page)).guardadoEn)
      .toEqual({ cuentaId: 'c2', lugar: 'separado', espacio: 'nequi-meta', bolsillo: 'Moto' });
  });
});

/** axe sobre la hoja abierta: solo lo serio y lo crítico. */
async function violaciones(page) {
  await page.addScriptTag({ path: 'node_modules/axe-core/axe.min.js' });
  return page.evaluate(async () => {
    const raiz = [...document.querySelectorAll('.modal-overlay[data-open]')].at(-1) ?? document.body;
    const r = await window.axe.run(raiz, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] } });
    return r.violations.filter(v => v.impact === 'serious' || v.impact === 'critical')
      .map(v => `${v.id}: ${v.nodes.map(n => n.html.slice(0, 90)).join(' | ')}`);
  });
}

/** Los controles de la pantalla a la vista cuya zona de toque queda bajo 44 px. */
function zonasChicas() {
  const raiz = document.querySelector('#modal-meta[data-open] [data-pregunta-on]');
  const pie = document.querySelector('#modal-meta[data-open] [data-preguntas-pie]');
  const visible = (e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(e).visibility !== 'hidden' && !e.closest('[hidden], [inert]'); };
  const sel = 'button:not(:disabled), input:not([type="hidden"]):not([type="radio"]):not([type="checkbox"]), label:has(> input[type="radio"])';
  const controles = [...raiz.querySelectorAll(sel), ...(pie ? pie.querySelectorAll(sel) : [])].filter(visible);
  const out = [];
  for (const c of controles) {
    c.scrollIntoView({ block: 'center', inline: 'nearest' });
    const r = c.getBoundingClientRect();
    const cx = r.left + r.width / 2;
    const cy = r.top + r.height / 2;
    const es = (x, y) => { const e = document.elementFromPoint(x, y); return Boolean(e && (e === c || c.contains(e) || e.closest('label') === c)); };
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

/** Lo que se sale de su caja a lo ancho en la pantalla a la vista. */
function seSale() {
  const raiz = document.querySelector('#modal-meta[data-open] [data-pregunta-on]');
  const ancho = document.documentElement.clientWidth;
  return [...raiz.querySelectorAll('*')].filter((e) => {
    const r = e.getBoundingClientRect();
    return r.width > 0 && (r.right > ancho + 0.5 || r.left < -0.5);
  }).map(e => `${e.className || e.tagName}`.slice(0, 50));
}

for (const tema of ['dark', 'light']) {
  for (const ancho of [320, 393]) {
    test.describe(`"¿Dónde lo guardas?" accesible a ${ancho} px, tema ${tema === 'dark' ? 'oscuro' : 'claro'} (GUA.1)`, () => {
      test.use({ viewport: { width: ancho, height: 740 }, colorScheme: tema, hasTouch: true });
      test.beforeEach(async ({ page }) => {
        if (tema === 'light') await page.addInitScript(() => localStorage.setItem('fk_theme', 'light'));
        // La letra del sistema al 115 % (el Redmi de Esteban).
        if (ancho === 320) await page.addInitScript(() => document.addEventListener('DOMContentLoaded', () => { document.documentElement.style.fontSize = '18.4px'; }));
      });

      test('cada pantalla: axe, toques de 44 px y nada se sale', async ({ page }) => {
        await sembrar(page, estadoBase({ cuentas: CUENTAS, metas: [META()] }));
        const form = await abrirDonde(page);
        const malos = [];
        const revisar = async (pantalla) => {
          await page.waitForTimeout(250);
          for (const v of await violaciones(page)) malos.push(`${pantalla} axe ${v}`);
          for (const z of await page.evaluate(zonasChicas)) malos.push(`${pantalla} toque ${z}`);
          for (const s of await page.evaluate(seSale)) malos.push(`${pantalla} se sale ${s}`);
        };
        await revisar('cuenta');
        await cuenta(form, 'c2', 'guardadoLugar');
        await revisar('lugar');
        await elegir(form, 'Lo tengo separado', 'guardadoEspacio');
        await revisar('espacio');
        await espacio(form, 'nequi-interesante', 'guardadoNombre');
        await revisar('nombre');
        // De Nequi a Nu: el aviso.
        await form.locator('[data-preguntas-seguir]').click();
        await form.locator('[data-papel-extra] .papel__fila', { hasText: 'Guardado en' }).click();
        await cuenta(form, 'c3', 'guardadoLugar');
        await expect(form.locator('[data-pregunta-on] [data-guardado-aviso]')).toBeVisible();
        await revisar('aviso');
        expect(malos).toEqual([]);
      });
    });
  }
}
