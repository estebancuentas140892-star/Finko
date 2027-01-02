/**
 * captura-guiada.test.js - GUI (ADR 219), la captura guiada del lienzo
 * "Finko · Captura guiada", en el teléfono de referencia (393 x 873).
 *
 * - GUI.1 (D1 y D2): en el papel, la bandeja dice dónde estás: "Anterior",
 *   "N de M" y sus segmentos; el segmento que entra con "Otra"; "Siguiente"
 *   entre preguntas y "Listo" solo al volver al papel completo; "Todo listo"
 *   con su título; zonas de 44 y axe.
 * - GUI.2 (D3): "Siguiente" es la cuarta columna del teclado, a todo el
 *   alto, y el pie se va; gris sin escribir (y responde); con el teclado del
 *   teléfono, un botón ancho; guardar sigue en el pie; Monto · Revisar y la
 *   mini-hoja de un monto suelto; claro y oscuro.
 * - GUI.3 (D4 y D5): el teclado de letras de Finko en "¿A quién le debes?",
 *   "¿Cuál entidad?" y "¿A quién le prestaste?": medidas del lienzo, la
 *   mayúscula por palabra, la tilde, "123", el teclado del teléfono como
 *   barra con "Siguiente", 320 x 568 y axe.
 * - GUI.4 (D6): las sugerencias sobre las letras: una persona de Finko
 *   completa y espera "Siguiente"; una entidad de la lista con teja se elige
 *   y el formulario sigue; Me deben lee las personas de Deudas y la fila se
 *   va con el teclado del teléfono.
 * - GUI.5a (D7): las letras en "¿Qué quieres lograr?" de una meta, en
 *   "Escribir otro" de una reserva (las plantillas se eligen desde la
 *   sugerencia) y en "¿Cómo la llamas?" de una inversión (los bancos de la
 *   lista completan por la última palabra).
 * - GUI.7 (D9): "¿Qué significa?" con Tino: la ⓘ junto a la pregunta en
 *   la tasa y las cuotas que faltan de una deuda, el 4x1000 y la cuota de
 *   manejo de una cuenta, la tasa y el plazo de una inversión; abre la
 *   mini-hoja y se vuelve sin perder lo escrito.
 * - GUI.6b (D8): editar una reserva en el teléfono abre la tarjeta viva
 *   completa con su plantilla, la cifra y la nota; cambiar la cifra guarda
 *   y deja lo apartado.
 */

import { test, expect } from '@playwright/test';
import { sembrar, estadoBase, leerEstado } from './helpers/estado.js';
import { legalVigente } from '../../modules/core/constants.js';

test.use({ viewport: { width: 393, height: 873 } });

const CUENTA = { id: 'c1', nombre: 'Nequi', banco: 'Nequi', tipo: 'Nequi', saldo: 900_000, activa: true, fechaCreacion: '2026-01-01T00:00:00.000Z' };
const FOTOS = process.env.GUI_FOTOS || '';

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

/**
 * Los controles de la bandeja cuya zona de toque real queda bajo 44 px. Lo
 * que una pregunta deslizable deja fuera de su vista (GUI.5b) se mide al
 * deslizarla, no tapado.
 */
function zonasChicasBandeja() {
  const hoja = [...document.querySelectorAll('.modal-overlay[data-open]')].at(-1);
  const bandeja = [...hoja.querySelectorAll('.papel-teclado, .bandeja')].find(b => b.getClientRects().length > 0);
  const visible = (e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(e).visibility !== 'hidden'; };
  const enVista = (e) => {
    const r = e.getBoundingClientRect();
    for (let a = e.parentElement; a && a !== bandeja; a = a.parentElement) {
      if (!/auto|scroll/.test(getComputedStyle(a).overflowY)) continue;
      const v = a.getBoundingClientRect();
      if (r.top < v.top || r.bottom > v.bottom) return false;
    }
    return true;
  };
  const out = [];
  for (const c of [...bandeja.querySelectorAll('button:not(:disabled)')].filter(e => visible(e) && !e.closest('.kp__aparte')).filter(enVista)) {
    const r = c.getBoundingClientRect();
    const cx = r.left + r.width / 2;
    const cy = r.top + r.height / 2;
    const es = (x, y) => { const e = document.elementFromPoint(x, y); return Boolean(e && (e === c || c.contains(e))); };
    const nombre = (c.getAttribute('aria-label') || c.textContent).replace(/\s+/g, ' ').trim().slice(0, 40);
    if (!es(cx, cy)) { out.push(`tapado: ${nombre}`); continue; }
    let up = 0; while (up < 30 && es(cx, cy - up - 1)) up++;
    let dn = 0; while (dn < 30 && es(cx, cy + dn + 1)) dn++;
    let lf = 0; while (lf < 30 && es(cx - lf - 1, cy)) lf++;
    let rt = 0; while (rt < 30 && es(cx + rt + 1, cy)) rt++;
    if (lf + rt + 1 < 44 || up + dn + 1 < 44) out.push(`${lf + rt + 1}x${up + dn + 1}: ${nombre}`);
  }
  return out;
}

async function revisar(page) {
  await page.waitForTimeout(250);
  expect(await violaciones(page)).toEqual([]);
  expect(await page.evaluate(zonasChicasBandeja)).toEqual([]);
}

/** Una captura para revisar a ojo, solo con GUI_FOTOS. */
async function foto(page, nombre) {
  if (!FOTOS) return;
  await page.waitForTimeout(300);
  await page.screenshot({ path: `${FOTOS}/${nombre}.png` });
}

const abrir = (page, accion) => page.evaluate((a) => {
  const b = document.createElement('button');
  b.dataset.action = a;
  document.body.appendChild(b);
  b.click();
  b.remove();
}, accion);

async function marcar(form, teclas) {
  for (const t of teclas) await form.locator(`[data-pregunta-on] [data-tecla="${t}"]`).click();
}

/** Abre una deuda con "Otra" entidad y llega a "¿Cuánto debes hoy?". */
async function deudaEnElMonto(page) {
  await sembrar(page, estadoBase({ cuentas: [CUENTA], config: { ultimaVersionVista: 9999 } }));
  await page.goto('/#dash');
  await page.waitForSelector('#sec-dash.active', { timeout: 10_000 });
  await abrir(page, 'nuevo-compromiso');
  const form = page.locator('.modal-overlay[data-open]').last().locator('form');
  if (await form.locator('.deuda-con').count()) await form.locator('.deuda-con__op', { hasText: 'entidad' }).first().click();
  await form.locator('.deuda-entidad__op--otra').click();
  const otra = form.locator('.papel #comp-entidad-otra');
  await otra.fill('Cooperativa Confiar');
  await otra.press('Enter');
  await form.locator('.papel-teclado .chip-cat', { hasText: 'Vehículo' }).click();
  await expect(form.locator('[data-preguntas-t]')).toHaveText('¿Cuánto debes hoy?');
  return form;
}

/** La caja de un elemento, redondeada. */
const caja = (loc) => loc.evaluate((el) => {
  const r = el.getBoundingClientRect();
  return { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) };
});
test.describe('GUI.1 (ADR 219 D1 y D2): la bandeja dice dónde estás', () => {
  test('una deuda con "Otra" entidad: el progreso, "Anterior", "Siguiente", "Todo listo" y la corrección', async ({ page }) => {
    await sembrar(page, estadoBase({ cuentas: [CUENTA], config: { ultimaVersionVista: 9999 } }));
    await page.goto('/#dash');
    await page.waitForSelector('#sec-dash.active', { timeout: 10_000 });
    await abrir(page, 'nuevo-compromiso');
    const hoja = page.locator('.modal-overlay[data-open]').last();
    const form = hoja.locator('form');
    if (await form.locator('[data-pregunta-on] .deuda-con, .deuda-con').count()) {
      await form.locator('.deuda-con__op', { hasText: 'entidad' }).first().click();
    }
    const titulo = form.locator('[data-preguntas-t]');
    const paso = form.locator('[data-preguntas-paso-t]');
    const anterior = form.locator('.preg__anterior');
    const seguir = form.locator('[data-preguntas-seguir]');
    await expect(titulo).toHaveText('¿Con qué entidad es?');
    await expect(paso).toHaveText('1 de 5');
    await expect(anterior).toBeHidden();
    await expect(form.locator('.preg__seg')).toHaveCount(5);
    await foto(page, 'gui1-1-entidad');

    // "Otra" suma una pregunta: el progreso gana su segmento.
    await form.locator('.deuda-entidad__op--otra').click();
    const otra = form.locator('.papel #comp-entidad-otra');
    await expect(otra).toBeFocused();
    await otra.fill('Cooperativa Confiar');
    await otra.press('Enter');
    await expect(titulo).toHaveText('¿Qué crédito es?');
    await expect(paso).toHaveText('3 de 6');
    await expect(form.locator('.preg__seg')).toHaveCount(6);
    await expect(form.locator('.preg__seg--hecho')).toHaveCount(2);
    await expect(anterior).toBeVisible();

    // "Anterior" vuelve con la respuesta puesta.
    await anterior.click();
    await expect(otra).toHaveValue('Cooperativa Confiar');
    await otra.press('Enter');
    await expect(titulo).toHaveText('¿Qué crédito es?');
    await form.locator('.papel-teclado .chip-cat', { hasText: 'Vehículo' }).click();

    // Lo que se escribe sigue con "Siguiente".
    await expect(titulo).toHaveText('¿Cuánto debes hoy?');
    await expect(paso).toHaveText('4 de 6');
    await marcar(form, ['4', '5', '0', '0', '000']);
    await expect(seguir).toHaveText('Siguiente');
    await foto(page, 'gui1-2-cifra');
    await revisar(page);
    await seguir.click();
    await expect(titulo).toHaveText('¿Cuánto pagas cada mes?');
    await expect(paso).toHaveText('5 de 6');
    await marcar(form, ['3', '2', '0', '000']);
    await seguir.click();
    await expect(paso).toHaveText('6 de 6');
    await form.locator('[data-pregunta-on] [data-dia="10"]').click();

    // El papel completo: "Todo listo", su título y sin "Anterior".
    await expect(form).toHaveAttribute('data-pregunta-actual', 'resumen');
    await expect(paso).toHaveText('Todo listo');
    await expect(titulo).toHaveText('Así queda tu deuda');
    await expect(form.locator('[data-preguntas-s]')).toHaveText('Toca un dato para cambiarlo.');
    await expect(anterior).toBeHidden();
    await expect(form.locator('.preg__seg--hecho')).toHaveCount(6);
    await foto(page, 'gui1-3-resumen');
    await revisar(page);

    // Corregir desde el papel completo: "Listo" y "Anterior" vuelve a él.
    await form.locator('#comp-papel-saldo').click();
    await expect(paso).toHaveText('Corrigiendo · vuelve al resumen');
    await expect(seguir).toHaveText('Listo');
    await foto(page, 'gui1-4-corrige');
    await anterior.click();
    await expect(form).toHaveAttribute('data-pregunta-actual', 'resumen');

    await form.locator('button[type="submit"]').click();
    const dialogo = page.locator('body > .modal-overlay[data-open]:not([id])');
    if (await dialogo.count()) await dialogo.locator('[data-role="confirmar"]').click();
    await expect.poll(async () => (await leerEstado(page)).compromisos?.at(-1)?.saldoTotal).toBe(4_500_000);
    expect((await leerEstado(page)).compromisos.at(-1)).toMatchObject({ cuotaMensual: 320_000, diaPago: 10 });
  });
});

for (const tema of ['light', 'dark']) {
  test.describe(`GUI.2 (ADR 219 D3): "Siguiente" vive dentro del teclado, tema ${tema === 'dark' ? 'oscuro' : 'claro'}`, () => {
    test.use({ colorScheme: tema });
    test.beforeEach(async ({ page }) => {
      await page.addInitScript((t) => { localStorage.setItem('fk_theme', t); }, tema);
    });

    test('la deuda: una tecla más, gris sin escribir, ancho con el teclado del teléfono', async ({ page }) => {
      const form = await deudaEnElMonto(page);
      const kp = form.locator('[data-pregunta-on] .kp');
      const accion = kp.locator('> [data-preguntas-seguir]');
      await expect(accion).toBeVisible();
      await expect(accion).toHaveText('Siguiente');
      await expect(form.locator('[data-preguntas-pie]')).toBeHidden();
      // Es una tecla más: abajo a la derecha, del alto de las demás y de dos de ancho.
      const k1 = await caja(kp.locator('[data-tecla="1"]'));
      const mas = await caja(kp.locator('[data-tecla="+"]'));
      const borrar = await caja(kp.locator('[data-tecla="borrar"]'));
      const a = await caja(accion);
      expect(Math.abs((a.x + a.w) - (mas.x + mas.w))).toBeLessThanOrEqual(1);
      expect(Math.abs(a.y - borrar.y)).toBeLessThanOrEqual(1);
      expect(Math.abs(a.h - borrar.h)).toBeLessThanOrEqual(1);
      expect(k1.h).toBe(52);
      expect(k1.w).toBeGreaterThanOrEqual(70);
      expect(k1.w).toBeLessThanOrEqual(90);
      // Sin escribir se ve gris y responde: no avanza y dice qué falta.
      await expect(kp).toHaveClass(/kp--vacio/);
      // El dorado es un degradado (ADR 344): se compara el fondo completo.
      const gris = await accion.evaluate(el => getComputedStyle(el).background);
      await accion.click();
      await expect(form.locator('[data-preguntas-t]')).toHaveText('¿Cuánto debes hoy?');
      await foto(page, `gui2-1-vacio-${tema}`);
      expect(await violaciones(page)).toEqual([]);
      await marcar(form, ['4', '5', '0', '0', '000']);
      await expect(kp).not.toHaveClass(/kp--vacio/);
      expect(await accion.evaluate(el => getComputedStyle(el).background)).not.toBe(gris);
      await foto(page, `gui2-2-cifra-${tema}`);
      await revisar(page);
      // Con el teclado del teléfono, las teclas se van y la acción queda ancha.
      await form.locator('[data-pregunta-on] [data-kp-sistema]').press('Enter');
      await expect(kp.locator('[data-tecla="5"]')).toBeHidden();
      await expect(accion).toBeVisible();
      expect((await caja(accion)).w).toBeGreaterThan(300);
      expect((await caja(accion)).h).toBeGreaterThanOrEqual(44);
      await foto(page, `gui2-3-telefono-${tema}`);
      await form.locator('[data-pregunta-on] [data-kp-sistema]').press('Enter');
      await expect(kp.locator('[data-tecla="5"]')).toBeVisible();
      // Tocarla sigue.
      await accion.click();
      await expect(form.locator('[data-preguntas-t]')).toHaveText('¿Cuánto pagas cada mes?');
      await expect(form.locator('[data-pregunta-on] .kp > [data-preguntas-seguir]')).toHaveText('Siguiente');
    });
  });
}

test.describe('GUI.2 (ADR 219 D3): guardar no es una tecla; Monto · Revisar y la mini-hoja', () => {
  test('aportar a una meta: el botón ancho de guardar y el teclado de tres columnas', async ({ page }) => {
    const META = {
      id: 'm1', nombre: 'Viaje', montoObjetivo: 2_500_000, montoActual: 2_000_000, fechaLimite: '2027-12-31',
      categoria: 'Viajes', nota: '', completada: false, planAportes: [], aportes: [],
      guardadoEn: { cuentaId: 'c1' }, fechaCreacion: '2026-01-01T00:00:00.000Z',
    };
    await sembrar(page, estadoBase({ cuentas: [CUENTA], metas: [META], config: { ultimaVersionVista: 9999 } }));
    await page.goto('/#metas');
    await page.waitForSelector('#sec-metas.active', { timeout: 10_000 });
    await page.locator('[data-action="abonar-meta"][data-id="m1"]:visible').first().click();
    const form = page.locator('#form-abono-meta');
    await expect(form).toHaveAttribute('data-pregunta-actual', 'monto');
    await expect(form.locator('.kp > [data-preguntas-seguir]')).toHaveCount(0);
    await expect(form.locator('[data-pregunta-on] .kp')).not.toHaveClass(/kp--accion/);
    const guardar = form.locator('[data-preguntas-pie] [data-preguntas-seguir]');
    await expect(guardar).toBeVisible();
    await expect(guardar).toHaveAttribute('data-seguir-dice', 'guarda');
    expect((await caja(guardar)).w).toBeGreaterThan(300);
    await foto(page, 'gui2-4-guardar');
  });

  test('Monto · Revisar: "Siguiente" en el teclado, sin pie; la mini-hoja cierra con "Listo" en el teclado', async ({ page }) => {
    await sembrar(page, estadoBase({ cuentas: [CUENTA], config: { ultimaVersionVista: 9999 } }));
    await page.goto('/#tesoreria');
    await page.waitForSelector('#sec-tesoreria.active', { timeout: 10_000 });
    await page.locator('#tesoreria-transferir .transferir-accion').click();
    await page.locator('#registrar-vista-destino .registrar__destino-item', { hasText: 'Lo saqué en efectivo' }).click();
    const form = page.locator('#modal-transferencia[data-open] #form-transferencia[data-modo="retiro"]');
    const bandeja = form.locator('.bandeja--etapa');
    const seguir = bandeja.locator('.kp > [data-etapa-seguir]');
    await expect(seguir).toHaveText('Siguiente');
    await expect(bandeja.locator('.modal__footer')).toHaveCount(0);
    await expect(bandeja.locator('.kp')).toHaveClass(/kp--vacio/);
    for (const t of ['2', '0', '0', '000']) await bandeja.locator(`[data-tecla="${t}"]`).click();
    await foto(page, 'gui2-5-monto');
    await revisar(page);
    await seguir.click();
    await expect(form.locator('[data-etapa="revisar"]')).toBeVisible();
    // La comisión: "Listo" es la cuarta columna de su teclado y no se ve gris sin escribir.
    await form.locator('.recibo--sueltos .recibo__fila').click();
    const mini = form.locator('.mini-hoja:not([hidden])');
    const listo = mini.locator('.kp > [data-mini-cerrar]');
    await expect(listo).toHaveText('Listo');
    await expect(listo).toHaveAttribute('data-vacio-sigue', '');
    await expect(mini.locator('.modal__footer')).toHaveCount(0);
    await foto(page, 'gui2-6-mini');
    await listo.click();
    await expect(form.locator('.mini-hoja:not([hidden])')).toHaveCount(0);
  });
});


/** Las letras, la tilde y el punto (la excepción a la zona de 44, ADR 219 D5) no cuentan. */
const sinLetras = (zonas) => zonas.filter(z => !/^\d+x\d+: (?:\p{Ll}|Punto|Tilde: .*)$/u.test(z));

/** Escribe con el teclado de letras de Finko. */
async function teclear(form, texto) {
  for (const ch of texto) {
    const tecla = ch === ' ' ? 'espacio' : ch.toLowerCase();
    await form.locator(`.kl [data-l="${tecla}"]:visible`).first().click();
  }
}

test.describe('GUI.3 (ADR 219 D4 y D5): el teclado de letras de Finko', () => {
  test('¿A quién le debes?: las letras en la bandeja, la mayúscula por palabra y "Siguiente" en la cuarta fila', async ({ page }) => {
    await sembrar(page, estadoBase({ cuentas: [CUENTA], config: { ultimaVersionVista: 9999 } }));
    await page.goto('/#dash');
    await page.waitForSelector('#sec-dash.active', { timeout: 10_000 });
    await abrir(page, 'nuevo-compromiso');
    const form = page.locator('.modal-overlay[data-open]').last().locator('form');
    await form.locator('.deuda-con__op', { hasText: 'persona' }).first().click();
    const titulo = form.locator('[data-preguntas-t]');
    await expect(titulo).toHaveText('¿A quién le debes?');
    await expect(titulo).toBeVisible();
    const nombre = form.locator('.papel #comp-descripcion');
    await expect(nombre).toHaveAttribute('inputmode', 'none');
    await expect(nombre).toBeFocused();
    const kl = form.locator('.kl');
    await expect(kl).toBeVisible();
    await expect(kl).toHaveAttribute('aria-label', 'Teclado de letras de Finko');
    // Medidas del lienzo a 393 x 873: letras de 44 de alto y de 25 a 36 de ancho; el bloque de 194 (sin sugerencias).
    const q = await caja(kl.locator('[data-l="q"]'));
    expect(q.h).toBe(44);
    expect(q.w).toBeGreaterThanOrEqual(25);
    expect(q.w).toBeLessThanOrEqual(36);
    expect((await caja(kl)).h).toBe(194);
    const accion = kl.locator('> [data-preguntas-seguir]');
    await expect(accion).toHaveText('Siguiente');
    await expect(form.locator('[data-preguntas-pie]')).toBeHidden();
    await teclear(form, 'juan diego');
    await expect(nombre).toHaveValue('Juan Diego');
    await expect(nombre).toBeFocused();
    await expect(form.locator('#comp-papel-teja')).toHaveText('JD');
    await kl.locator('[data-l="borrar"]:visible').click();
    await expect(nombre).toHaveValue('Juan Dieg');
    await teclear(form, 'o');
    await foto(page, 'gui3-1-persona');
    await page.waitForTimeout(250);
    expect(await violaciones(page)).toEqual([]);
    expect(sinLetras(await page.evaluate(zonasChicasBandeja))).toEqual([]);
    await accion.click();
    await expect(titulo).toHaveText('¿Quién es para ti?');
    await expect(form.locator('#comp-papel-nombre')).toHaveText('Juan Diego');
    await expect(kl).toBeHidden();
    // "Anterior" vuelve al nombre con las letras.
    await form.locator('.preg__anterior').click();
    await expect(titulo).toHaveText('¿A quién le debes?');
    await expect(kl).toBeVisible();
  });

  test('¿Cuál entidad?: la tilde, "123" y el teclado del teléfono como barra con "Siguiente"', async ({ page }) => {
    const form = await (async () => {
      await sembrar(page, estadoBase({ cuentas: [CUENTA], config: { ultimaVersionVista: 9999 } }));
      await page.goto('/#dash');
      await page.waitForSelector('#sec-dash.active', { timeout: 10_000 });
      await abrir(page, 'nuevo-compromiso');
      const f = page.locator('.modal-overlay[data-open]').last().locator('form');
      if (await f.locator('.deuda-con').count()) await f.locator('.deuda-con__op', { hasText: 'entidad' }).first().click();
      await f.locator('.deuda-entidad__op--otra').click();
      return f;
    })();
    const titulo = form.locator('[data-preguntas-t]');
    await expect(titulo).toHaveText('¿Cuál entidad?');
    const otra = form.locator('.papel #comp-entidad-otra');
    await expect(otra).toHaveAttribute('inputmode', 'none');
    const kl = form.locator('.kl');
    await teclear(form, 'fondo de empleados ');
    await kl.locator('[data-l="tilde"]').click();
    await expect(kl.locator('[data-l="tilde"]')).toHaveAttribute('aria-pressed', 'true');
    await teclear(form, 'a');
    await kl.locator('[data-kl-cambia]').click();
    await kl.locator('[data-capa="numeros"] [data-l="1"]').click();
    await kl.locator('[data-kl-cambia]').click();
    await expect(otra).toHaveValue('Fondo De Empleados Á1');
    await foto(page, 'gui3-2-entidad');
    // El teclado del teléfono: las letras se van y queda "Siguiente" ancho bajo la pregunta.
    await form.locator('.kl-zona [data-kp-sistema]').click();
    await expect(otra).toHaveAttribute('inputmode', 'text');
    await expect(kl.locator('[data-l="q"]')).toBeHidden();
    const accion = kl.locator('> [data-preguntas-seguir]');
    await expect(accion).toBeVisible();
    expect((await caja(accion)).w).toBeGreaterThan(300);
    await expect(titulo).toBeVisible();
    await form.locator('.kl-zona [data-kp-sistema]').click();
    await expect(kl.locator('[data-l="q"]')).toBeVisible();
    await accion.click();
    await expect(titulo).toHaveText('¿Qué crédito es?');
  });

  test('a 320 x 568: letras de 40 de alto y nada fuera de la pantalla', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 568 });
    await sembrar(page, estadoBase({ cuentas: [CUENTA], config: { ultimaVersionVista: 9999 } }));
    await page.goto('/#dash');
    await page.waitForSelector('#sec-dash.active', { timeout: 10_000 });
    await abrir(page, 'nuevo-personal');
    const form = page.locator('.modal-overlay[data-open]').last().locator('form');
    await expect(form.locator('[data-preguntas-t]')).toHaveText('¿A quién le prestaste?');
    const kl = form.locator('.kl');
    await expect(kl).toBeVisible();
    const q = await caja(kl.locator('[data-l="q"]'));
    expect(q.h).toBe(40);
    expect(q.w).toBeGreaterThanOrEqual(24);
    // La hoja termina de subir antes de medir.
    await page.waitForTimeout(300);
    const accion = kl.locator('> [data-preguntas-seguir]');
    const a = await caja(accion);
    expect(a.x + a.w).toBeLessThanOrEqual(320);
    expect(a.y + a.h).toBeLessThanOrEqual(568);
    // "Siguiente" cabe en sus 2,5 letras: sin la flecha bajo 390 de ancho.
    await expect(accion.locator('.icon')).toBeHidden();
    expect(await accion.evaluate(b => b.scrollWidth <= b.clientWidth)).toBe(true);
    await teclear(form, 'ana');
    await expect(form.locator('.papel #pers-persona')).toHaveValue('Ana');
    await foto(page, 'gui3-3-me-deben-320');
    expect(await violaciones(page)).toEqual([]);
  });
  test.describe('tema claro', () => {
    test.use({ colorScheme: 'light' });
    test('¿A quién le prestaste?: las teclas en claro, con axe', async ({ page }) => {
      await page.addInitScript(() => { localStorage.setItem('fk_theme', 'light'); });
      await sembrar(page, estadoBase({ cuentas: [CUENTA], config: { ultimaVersionVista: 9999 } }));
      await page.goto('/#dash');
      await page.waitForSelector('#sec-dash.active', { timeout: 10_000 });
      await abrir(page, 'nuevo-personal');
      const form = page.locator('.modal-overlay[data-open]').last().locator('form');
      await expect(form.locator('.kl')).toBeVisible();
      await teclear(form, 'ana mar');
      await form.locator('.kl [data-l="tilde"]').click();
      await teclear(form, 'ia');
      await expect(form.locator('.papel #pers-persona')).toHaveValue('Ana María');
      await foto(page, 'gui3-4-claro');
      await page.waitForTimeout(250);
      expect(await violaciones(page)).toEqual([]);
      expect(sinLetras(await page.evaluate(zonasChicasBandeja))).toEqual([]);
    });
  });
});


test.describe('GUI.4 (ADR 219 D6): las sugerencias de Finko', () => {
  test('¿A quién le debes?: "Juan Diego ya está en Finko" completa el nombre y espera "Siguiente"', async ({ page }) => {
    await sembrar(page, estadoBase({
      cuentas: [CUENTA],
      personales: [{ id: 'pe1', persona: 'Juan Diego', monto: 100_000, pagado: 0, fecha: '2026-11-01', fechaLimite: '2026-11-16', liquidado: false, fechaCreacion: '2026-11-01T00:00:00.000Z' }],
      config: { ultimaVersionVista: 9999 },
    }));
    await page.goto('/#dash');
    await page.waitForSelector('#sec-dash.active', { timeout: 10_000 });
    await abrir(page, 'nuevo-compromiso');
    const form = page.locator('.modal-overlay[data-open]').last().locator('form');
    await form.locator('.deuda-con__op', { hasText: 'persona' }).first().click();
    const fila = form.locator('[data-kl-sugiere]');
    // La fila ya mide sus 32: el bloque, 232 como el de números.
    expect((await caja(fila)).h).toBe(32);
    expect((await caja(form.locator('.kl-zona .kl'))).h + 32 + 6).toBe(232);
    await expect(fila.locator('.kl__chip')).toHaveCount(0);
    await teclear(form, 'ju');
    const chip = fila.locator('.kl__chip');
    await expect(chip).toHaveCount(1);
    await expect(chip).toHaveAccessibleName('Juan Diego, ya está en Finko');
    await expect(chip.locator('.kl__chip-ini')).toHaveText('JD');
    await foto(page, 'gui4-1-persona');
    await page.waitForTimeout(250);
    expect(await violaciones(page)).toEqual([]);
    await chip.click();
    const nombre = form.locator('.papel #comp-descripcion');
    await expect(nombre).toHaveValue('Juan Diego');
    await expect(nombre).toBeFocused();
    await expect(form.locator('[data-preguntas-t]')).toHaveText('¿A quién le debes?');
    await expect(chip).toHaveCount(0);
    await form.locator('.kl > [data-preguntas-seguir]').click();
    await expect(form.locator('[data-preguntas-t]')).toHaveText('¿Quién es para ti?');
  });

  test('¿Cuál entidad?: "Davivienda en la lista" es elegir: marca su logo y sigue', async ({ page }) => {
    await sembrar(page, estadoBase({ cuentas: [CUENTA], config: { ultimaVersionVista: 9999 } }));
    await page.goto('/#dash');
    await page.waitForSelector('#sec-dash.active', { timeout: 10_000 });
    await abrir(page, 'nuevo-compromiso');
    const form = page.locator('.modal-overlay[data-open]').last().locator('form');
    if (await form.locator('.deuda-con').count()) await form.locator('.deuda-con__op', { hasText: 'entidad' }).first().click();
    await form.locator('.deuda-entidad__op--otra').click();
    await expect(form.locator('[data-preguntas-t]')).toHaveText('¿Cuál entidad?');
    await teclear(form, 'davi');
    const chips = form.locator('[data-kl-sugiere] .kl__chip');
    await expect(chips).toHaveCount(2);
    await expect(chips.nth(0)).toHaveAccessibleName('Davivienda, en la lista');
    await expect(chips.nth(1)).toHaveAccessibleName('Daviplata, en la lista');
    await expect(chips.nth(0).locator('.bank-avatar')).toBeVisible();
    await foto(page, 'gui4-2-entidad');
    await page.waitForTimeout(250);
    expect(await violaciones(page)).toEqual([]);
    await chips.nth(0).click();
    await expect(form.locator('[data-preguntas-t]')).toHaveText('¿Qué crédito es?');
    await expect(form.locator('input[name="entidad"][value="Davivienda"]')).toBeChecked();
    await expect(form.locator('#grupo-comp-entidad-otra')).toBeHidden();
    await expect(form.locator('#comp-papel-entidad')).toContainText('Davivienda');
    // "Anterior" vuelve a la entidad con Davivienda marcada, no a "Otra".
    await form.locator('.preg__anterior').click();
    await expect(form.locator('[data-preguntas-t]')).toHaveText('¿Con qué entidad es?');
  });

  test('Me deben: las personas de Deudas también; con el teclado del teléfono la fila se va', async ({ page }) => {
    await sembrar(page, estadoBase({
      cuentas: [CUENTA],
      compromisos: [{ id: 'd1', tipo: 'deuda-personal', descripcion: 'Mamá', saldoTotal: 500_000, cuotaMensual: 0, diaPago: 10, frecuencia: 'Mensual', categoria: 'Familiar', activo: true, fechaCreacion: '2026-11-01T00:00:00.000Z' }],
      config: { ultimaVersionVista: 9999 },
    }));
    await page.goto('/#dash');
    await page.waitForSelector('#sec-dash.active', { timeout: 10_000 });
    await abrir(page, 'nuevo-personal');
    const form = page.locator('.modal-overlay[data-open]').last().locator('form');
    await expect(form.locator('[data-preguntas-t]')).toHaveText('¿A quién le prestaste?');
    await form.locator('.kl [data-l="m"]:visible').click();
    const chip = form.locator('[data-kl-sugiere] .kl__chip');
    await expect(chip).toHaveAccessibleName('Mamá, ya está en Finko');
    await form.locator('.kl-zona [data-kp-sistema]').click();
    await expect(form.locator('[data-kl-sugiere]')).toBeHidden();
    await form.locator('.kl-zona [data-kp-sistema]').click();
    await expect(chip).toBeVisible();
  });
  test.describe('tema claro', () => {
    test.use({ colorScheme: 'light' });
    test('los chips en claro: la persona con sus iniciales y la nota, con axe', async ({ page }) => {
      await page.addInitScript(() => { localStorage.setItem('fk_theme', 'light'); });
      await sembrar(page, estadoBase({
        cuentas: [CUENTA],
        personales: [{ id: 'pe1', persona: 'Juan Diego', monto: 100_000, pagado: 0, fecha: '2026-11-01', fechaLimite: '2026-11-16', liquidado: false, fechaCreacion: '2026-11-01T00:00:00.000Z' }],
        config: { ultimaVersionVista: 9999 },
      }));
      await page.goto('/#dash');
      await page.waitForSelector('#sec-dash.active', { timeout: 10_000 });
      await abrir(page, 'nuevo-personal');
      const form = page.locator('.modal-overlay[data-open]').last().locator('form');
      await expect(form.locator('.kl')).toBeVisible();
      await teclear(form, 'ju');
      await expect(form.locator('[data-kl-sugiere] .kl__chip')).toHaveAccessibleName('Juan Diego, ya está en Finko');
      await foto(page, 'gui4-4-claro');
      await page.waitForTimeout(250);
      expect(await violaciones(page)).toEqual([]);
    });
  });
});


test.describe('GUI.5 (ADR 219 D7): las letras en Metas, Reservas e Inversiones', () => {
  test('nueva meta: "¿Qué quieres lograr?" con las letras en la tarjeta viva', async ({ page }) => {
    await sembrar(page, estadoBase({ cuentas: [CUENTA], config: { ultimaVersionVista: 9999 } }));
    await page.goto('/#metas');
    await page.waitForSelector('#sec-metas.active', { timeout: 10_000 });
    await abrir(page, 'nueva-meta');
    const form = page.locator('.modal-overlay[data-open]').last().locator('form');
    await expect(form.locator('[data-preguntas-t]')).toHaveText('¿Qué quieres lograr?');
    const kl = form.locator('.kl');
    await expect(kl).toBeVisible();
    await expect(form.locator('#meta-nombre')).toHaveAttribute('inputmode', 'none');
    await teclear(form, 'viaje');
    await expect(form.locator('#meta-nombre')).toHaveValue('Viaje');
    await foto(page, 'gui5-1-meta');
    await page.waitForTimeout(250);
    expect(await violaciones(page)).toEqual([]);
    await kl.locator('> [data-preguntas-seguir]').click();
    await expect(form.locator('[data-preguntas-t]')).not.toHaveText('¿Qué quieres lograr?');
    await expect(kl).toBeHidden();
  });

  test('nueva reserva: "Escribir otro" abre las letras y una plantilla sugerida se elige', async ({ page }) => {
    await sembrar(page, estadoBase({ cuentas: [CUENTA], config: { ultimaVersionVista: 9999 } }));
    await page.goto('/#apartados');
    await page.waitForSelector('#sec-apartados.active', { timeout: 10_000 });
    await abrir(page, 'nuevo-apartado');
    const form = page.locator('.modal-overlay[data-open]').last().locator('form');
    await form.locator('.reserva-teja--otro').click();
    await expect(form.locator('[data-preguntas-t]')).toHaveText('¿Cómo se llama ese pago?');
    await expect(form.locator('.kl')).toBeVisible();
    await teclear(form, 'matr');
    const chip = form.locator('[data-kl-sugiere] .kl__chip');
    await expect(chip.first()).toHaveAccessibleName(/^Matrícula/);
    await expect(chip.first().locator('.kl__chip-teja--icono use')).toHaveCount(1);
    await foto(page, 'gui5-2-reserva');
    await page.waitForTimeout(250);
    expect(await violaciones(page)).toEqual([]);
    await chip.first().click();
    await expect(form.locator('[data-preguntas-t]')).toHaveText('¿Cuánto necesitas reunir?');
    await expect(form.locator('#apartado-nombre')).toHaveValue(/^Matrícula/);
  });

  test('nueva inversión: "CDT Banc" sugiere Bancolombia y deja "Cdt Bancolombia"', async ({ page }) => {
    await sembrar(page, estadoBase({ cuentas: [CUENTA], inversiones: [], config: { ultimaVersionVista: 9999 } }));
    await page.goto('/#inversion');
    await page.waitForSelector('#sec-inversion.active', { timeout: 10_000 });
    await abrir(page, 'inversion-nueva');
    const form = page.locator('.modal-overlay[data-open]').last().locator('form');
    await form.locator('.inv-teja', { hasText: 'CDT' }).click();
    await expect(form.locator('[data-preguntas-t]')).toHaveText('¿Cómo la llamas?');
    await teclear(form, 'cdt banc');
    const chips = form.locator('[data-kl-sugiere] .kl__chip');
    await expect(chips.first()).toHaveAccessibleName('Bancolombia, en la lista');
    await chips.first().click();
    await expect(form.locator('#inv-nombre')).toHaveValue('Cdt Bancolombia');
    await expect(form.locator('[data-preguntas-t]')).toHaveText('¿Cómo la llamas?');
    await foto(page, 'gui5-3-inversion');
    await form.locator('.kl > [data-preguntas-seguir]').click();
    await expect(form.locator('[data-preguntas-t]')).toHaveText('¿Cuánto invertiste?');
  });
});


test.describe('GUI.7 (ADR 219 D9): "¿Qué significa?" con Tino', () => {
  test('la tasa de una deuda: la ⓘ junto a la pregunta abre a Tino y se vuelve sin perder lo escrito', async ({ page }) => {
    await sembrar(page, estadoBase({ cuentas: [CUENTA], config: { ultimaVersionVista: 9999 } }));
    await page.goto('/#dash');
    await page.waitForSelector('#sec-dash.active', { timeout: 10_000 });
    await abrir(page, 'nuevo-compromiso');
    const form = page.locator('.modal-overlay[data-open]').last().locator('form');
    if (await form.locator('.deuda-con').count()) await form.locator('.deuda-con__op', { hasText: 'entidad' }).first().click();
    await form.locator('.deuda-entidad__op', { hasText: 'Bancolombia' }).click();
    await form.locator('.papel-teclado .chip-cat', { hasText: 'Libre inversión' }).click();
    const titulo = form.locator('[data-preguntas-t]');
    await expect(titulo).toHaveText('¿Cuánto debes hoy?');
    // Una pregunta sin término financiero no lleva la ⓘ.
    await expect(titulo.locator('.preg__que')).toHaveCount(0);
    for (const t of ['1', '000', '000']) await form.locator(`[data-pregunta-on] [data-tecla="${t}"]`).click();
    await form.locator('[data-preguntas-seguir]').click();
    for (const t of ['1', '0', '0', '000']) await form.locator(`[data-pregunta-on] [data-tecla="${t}"]`).click();
    await form.locator('[data-preguntas-seguir]').click();
    await form.locator('[data-pregunta-on] [data-dia="10"]').click();
    await expect(form).toHaveAttribute('data-pregunta-actual', 'resumen');
    await form.locator('.papel__mas', { hasText: 'Tasa de interés' }).click();
    await expect(titulo).toHaveText(/Tasa de interés/);
    const que = titulo.locator('.preg__que');
    await expect(que).toHaveAccessibleName('¿Qué significa?');
    for (const t of ['2', '8']) await form.locator(`[data-pregunta-on] [data-tecla="${t}"]`).click();
    await que.click();
    const mini = form.locator('#comp-tasa-ayuda');
    await expect(mini).toBeVisible();
    await expect(mini.locator('.tino-sol[data-pose="asomado"]')).toBeVisible();
    await foto(page, 'gui7-1-tasa');
    await page.waitForTimeout(250);
    expect(await violaciones(page)).toEqual([]);
    await mini.locator('.mini-hoja__pie [data-mini-cerrar]').click();
    await expect(mini).toBeHidden();
    await expect(form.locator('#comp-tasa')).toHaveValue(/^28/);
    await expect(titulo).toHaveText(/Tasa de interés/);
    expect(await page.evaluate(zonasChicasBandeja)).toEqual([]);
    // Las cuotas que faltan también.
    await form.locator('[data-preguntas-seguir]').click();
    await form.locator('.papel__mas', { hasText: 'Cuotas que faltan' }).click();
    await titulo.locator('.preg__que').click();
    await expect(form.locator('#comp-cuotas-ayuda')).toBeVisible();
    await expect(form.locator('#comp-cuotas-ayuda .ayuda-tino__txt')).toContainText('extracto');
  });

  test('el 4x1000 y la cuota de manejo de una cuenta, la tasa y el plazo de una inversión llevan su ⓘ', async ({ page }) => {
    await sembrar(page, estadoBase({ cuentas: [CUENTA], inversiones: [], config: { ultimaVersionVista: 9999 } }));
    await page.goto('/#inversion');
    await page.waitForSelector('#sec-inversion.active', { timeout: 10_000 });
    await abrir(page, 'inversion-nueva');
    const inv = page.locator('.modal-overlay[data-open]').last().locator('form');
    await expect(inv.locator('.inv-tasa')).toHaveAttribute('data-ayuda-tino', 'inv-tasa-ayuda');
    await expect(inv.locator('.inv-plazo')).toHaveAttribute('data-ayuda-tino', 'inv-plazo-ayuda');
    await expect(inv.locator('#inv-tasa-ayuda .ayuda-tino__txt')).toContainText('efectiva anual');
    await expect(inv.locator('#inv-plazo-ayuda .ayuda-tino__txt')).toContainText('Sin plazo no se proyecta');
    await page.goto('/#tesoreria');
    await abrir(page, 'nueva-cuenta');
    const cuenta = page.locator('#form-cuenta');
    await expect(cuenta.locator('#form-group-4x1000')).toHaveAttribute('data-ayuda-tino', 'cuenta-4x1000-ayuda');
    await expect(cuenta.locator('#cuenta-4x1000-ayuda .ayuda-tino__txt')).toContainText('$4 por cada $1.000');
    await expect(cuenta.locator('#cuenta-cuota-ayuda .ayuda-tino__txt')).toContainText('cada mes');
  });
});


test.describe('GUI.6 (ADR 219 D8): la vista previa donde faltaba', () => {
  test('editar una reserva: la tarjeta viva completa primero, cambiar la cifra y "Actualizar reserva"', async ({ page }) => {
    await sembrar(page, estadoBase({
      cuentas: [CUENTA],
      apartados: [{ id: 'a1', nombre: 'SOAT', montoObjetivo: 520_000, montoActual: 100_000, fechaObjetivo: '2027-03-15', frecuenciaAporte: 'Mensual', completado: false, nota: 'la moto', fechaCreacion: '2026-01-01T00:00:00.000Z' }],
      config: { ultimaVersionVista: 9999 },
    }));
    await page.goto('/#apartados');
    await page.waitForSelector('#sec-apartados.active', { timeout: 10_000 });
    await page.locator('[data-action="reserva-detalle"][data-id="a1"]').first().click();
    await page.locator('#modal-detalle-fila [data-target-action="editar-apartado"]').click();
    const form = page.locator('.modal-overlay[data-open]').last().locator('#form-apartado');
    await expect(form).toHaveAttribute('data-pregunta-actual', 'resumen');
    await expect(form.locator('#reserva-viva-nombre')).toHaveText('SOAT');
    await expect(form.locator('#reserva-viva-objetivo')).toContainText('520.000');
    await expect(form.locator('#apartado-nota')).toHaveValue('la moto');
    // La plantilla de la reserva queda marcada aunque sea de las otras.
    await expect(form.locator('input[name="plantilla"][value="SOAT"]')).toBeChecked();
    await expect(form.locator('button[type="submit"]')).toContainText('Actualizar reserva');
    await foto(page, 'gui6-2-reserva');
    await page.waitForTimeout(250);
    expect(await violaciones(page)).toEqual([]);
    // La tarjeta completa es el resumen: la cifra se cambia desde su ficha.
    await expect(form.locator('#reserva-viva-teja svg')).toHaveCount(1);
    await expect(form.locator('.preguntas__cab .preg__s')).toBeHidden();
    await form.locator('#reserva-viva-chips [data-preguntas-ir="objetivo"]').click();
    await expect(form.locator('[data-preguntas-t]')).toHaveText('¿Cuánto necesitas reunir?');
    await expect(form.locator('#apartado-objetivo')).toHaveValue('520.000');
    for (let i = 0; i < 6; i++) await form.locator('[data-pregunta-on] [data-tecla="borrar"]').click();
    for (const t of ['6', '0', '0', '000']) await form.locator(`[data-pregunta-on] [data-tecla="${t}"]`).click();
    await expect(form.locator('#apartado-objetivo')).toHaveValue('600.000');
    await form.locator('[data-preguntas-seguir]:visible').click();
    await expect(form).toHaveAttribute('data-pregunta-actual', 'resumen');
    await form.locator('button[type="submit"]').click();
    await expect(page.locator('#modal-apartado[data-open]')).toHaveCount(0);
    await expect.poll(async () => (await leerEstado(page)).apartados[0]?.montoObjetivo).toBe(600_000);
    const estado = await leerEstado(page);
    expect(estado.apartados).toHaveLength(1);
    expect(estado.apartados[0]).toMatchObject({ id: 'a1', nombre: 'SOAT', montoObjetivo: 600_000, montoActual: 100_000, fechaObjetivo: '2027-03-15', frecuenciaAporte: 'Mensual', nota: 'la moto' });
  });
});

test.describe('GUI.6a (ADR 219 D8): el ingreso fijo con su papel', () => {
  test('nuevo: tejas, letras, cifra y fichas; "Recibes $X cada quincena" y "Llega"; el día desde "Agrega si quieres"', async ({ page }) => {
    await sembrar(page, estadoBase({ cuentas: [CUENTA], config: { ultimaVersionVista: 9999 } }));
    await page.goto('/#tesoreria');
    await page.waitForSelector('#sec-tesoreria.active', { timeout: 10_000 });
    await abrir(page, 'nuevo-ingreso');
    const form = page.locator('.modal-overlay[data-open]').last().locator('#form-ingreso');
    const titulo = form.locator('[data-preguntas-t]');
    await expect(form).toHaveAttribute('data-papel', '');
    await expect(titulo).toHaveText('¿Qué tipo de ingreso es?');
    // MEJ.2c (ADR 227 D4): 17 tipos en tres grupos.
    await expect(form.locator('.ingreso-teja')).toHaveCount(17);
    await foto(page, 'gui6-1-ingreso-tipo');
    await page.waitForTimeout(250);
    expect(await violaciones(page)).toEqual([]);
    await form.locator('.ingreso-teja', { hasText: /^\s*Salario\s*$/ }).click();
    await expect(titulo).toHaveText('¿Cómo lo llamas?');
    await expect(form.locator('.kl')).toBeVisible();
    await teclear(form, 'salario empresa');
    await expect(form.locator('#ingreso-desc')).toHaveValue('Salario empresa');
    await form.locator('.kl > [data-preguntas-seguir]').click();
    await expect(titulo).toHaveText('¿Cuánto recibes?');
    for (const t of ['2', '5', '0', '0', '000']) await form.locator(`[data-pregunta-on] [data-tecla="${t}"]`).click();
    await form.locator('[data-preguntas-seguir]:visible').click();
    await expect(titulo).toHaveText('¿Cada cuánto?');
    await form.locator('.chip-fecha', { hasText: 'Quincenal' }).click();
    await expect(form).toHaveAttribute('data-pregunta-actual', 'resumen');
    const papel = form.locator('[data-papel-hoja]');
    await expect(papel.locator('#ingreso-papel-nombre')).toContainText('Salario empresa');
    await expect(papel.locator('#ingreso-papel-tipo')).toContainText('Salario');
    await expect(papel.locator('#ingreso-papel-monto')).toContainText('Recibes');
    await expect(papel.locator('#ingreso-papel-monto')).toContainText('$2.500.000');
    await expect(papel.locator('#ingreso-papel-monto')).toContainText('cada quincena');
    await expect(papel.locator('#ingreso-papel-llega')).toContainText('Cada quincena');
    await foto(page, 'gui6-1-ingreso-papel');
    await page.waitForTimeout(250);
    expect(await violaciones(page)).toEqual([]);
    await form.locator('.papel__mas', { hasText: 'Día de pago' }).click();
    await form.locator('[data-pregunta-on] [data-dia="15"]').click();
    await expect(form).toHaveAttribute('data-pregunta-actual', 'resumen');
    await expect(papel.locator('#ingreso-papel-llega')).toContainText('los días 15 y 30');
    await form.locator('button[type="submit"]').click();
    await expect(page.locator('#modal-ingreso[data-open]')).toHaveCount(0);
    await expect.poll(async () => (await leerEstado(page)).ingresos?.length ?? 0).toBe(1);
    const estado = await leerEstado(page);
    expect(estado.ingresos.at(-1)).toMatchObject({ descripcion: 'Salario empresa', monto: 2_500_000, frecuencia: 'Quincenal', categoria: 'Salario', diaPago: 15 });
  });

  // 2026-12-16: el salario mínimo pregunta si incluye el auxilio de transporte.
  test('salario mínimo: "¿Tu salario incluye el auxilio de transporte?" pone el monto con o sin él', async ({ page }) => {
    await sembrar(page, estadoBase({ cuentas: [CUENTA], config: { ultimaVersionVista: 9999 } }));
    await page.goto('/#tesoreria');
    await page.waitForSelector('#sec-tesoreria.active', { timeout: 10_000 });
    await abrir(page, 'nuevo-ingreso');
    const form = page.locator('.modal-overlay[data-open]').last().locator('#form-ingreso');
    const titulo = form.locator('[data-preguntas-t]');
    await form.locator('.ingreso-teja', { hasText: 'Salario mínimo' }).click();
    // El nombre ya va puesto ("Salario mínimo"): sigue directo a lo del auxilio.
    await expect(titulo).toHaveText('¿Tu salario incluye el auxilio de transporte?');
    await expect(form.locator('#ingreso-desc')).toHaveValue('Salario mínimo');
    await page.waitForTimeout(250);
    expect(await violaciones(page)).toEqual([]);
    await form.locator('.chip-fecha', { hasText: 'Sí, con auxilio' }).click();
    // El monto ya va puesto (salario + auxilio del año): sigue a cada cuánto.
    const { smmlv, auxilioTransporte } = legalVigente();
    const conPuntos = n => String(n).replace(/\B(?=(\d{3})+$)/g, '.');
    await expect(titulo).toHaveText('¿Cada cuánto?');
    await expect(form.locator('#ingreso-monto')).toHaveValue(conPuntos(smmlv + auxilioTransporte));
    await form.locator('.chip-fecha', { hasText: 'Quincenal' }).click();
    await expect(form).toHaveAttribute('data-pregunta-actual', 'resumen');
    await expect(form.locator('#ingreso-monto')).toHaveValue(conPuntos((smmlv + auxilioTransporte) / 2));
    await form.locator('button[type="submit"]').click();
    await expect.poll(async () => (await leerEstado(page)).ingresos?.length ?? 0).toBe(1);
    expect((await leerEstado(page)).ingresos.at(-1)).toMatchObject({ categoria: 'Salario mínimo', monto: (smmlv + auxilioTransporte) / 2, frecuencia: 'Quincenal' });
  });

  test('editar: el papel completo primero; "Actualizar" sin tocar nada guarda lo mismo', async ({ page }) => {
    const ING = { id: 'i1', descripcion: 'Arriendo apartamento', monto: 1_200_000, frecuencia: 'Mensual', categoria: 'Arriendo', diaPago: 5, activo: true, creditoAutomatico: false, cuentaId: 'c1' };
    await sembrar(page, estadoBase({ cuentas: [CUENTA], ingresos: [ING], config: { ultimaVersionVista: 9999 } }));
    await page.goto('/#tesoreria');
    await page.waitForSelector('#sec-tesoreria.active', { timeout: 10_000 });
    await page.evaluate(() => {
      const b = document.createElement('button');
      b.dataset.action = 'editar-ingreso';
      b.dataset.id = 'i1';
      document.body.appendChild(b);
      b.click();
    });
    const form = page.locator('.modal-overlay[data-open]').last().locator('#form-ingreso');
    await expect(form).toHaveAttribute('data-pregunta-actual', 'resumen');
    await expect(form.locator('input[name="categoria"][value="Arriendo"]')).toBeChecked();
    await expect(form.locator('input[name="frecuencia"][value="Mensual"]')).toBeChecked();
    await expect(form.locator('#ingreso-papel-monto')).toContainText('cada mes');
    await expect(form.locator('#ingreso-papel-llega')).toContainText('Cada mes, el día 5');
    await expect(form.locator('button[type="submit"]')).toContainText('Actualizar ingreso fijo');
    await foto(page, 'gui6-1-ingreso-editar');
    await form.locator('button[type="submit"]').click();
    await expect(page.locator('#modal-ingreso[data-open]')).toHaveCount(0);
    const estado = await leerEstado(page);
    expect(estado.ingresos).toHaveLength(1);
    expect(estado.ingresos[0]).toMatchObject({ id: 'i1', descripcion: 'Arriendo apartamento', monto: 1_200_000, frecuencia: 'Mensual', categoria: 'Arriendo', diaPago: 5, cuentaId: 'c1' });
  });
});

test.describe('GUI.6c: Agregar cuenta entra al mismo progreso (ADR 219 D8)', () => {
  const abrirAgregar = async (page) => {
    await page.goto('/#tesoreria');
    await page.waitForSelector('#sec-tesoreria.active', { timeout: 10_000 });
    await page.evaluate(() => { const b = document.createElement('button'); b.dataset.action = 'nueva-cuenta'; document.body.appendChild(b); b.click(); b.remove(); });
    return page.locator('#modal-agregar-cuenta[data-open]');
  };
  /** La hoja de Agregar no tiene bandeja: axe solo. */
  const revisarHoja = async (page) => {
    await page.waitForTimeout(250);
    expect(await violaciones(page)).toEqual([]);
  };

  test('del tipo al 4x1000: la hoja y el formulario cuentan juntos; "Anterior" vuelve a la hoja con el banco marcado', async ({ page }) => {
    await sembrar(page, estadoBase({ cuentas: [CUENTA] }));
    const hoja = await abrirAgregar(page);
    const pasoHoja = hoja.locator('.agregar-cuenta__paso .preg__paso-t');
    await expect(pasoHoja).toHaveText('1 de 4');
    await expect(hoja.locator('.agregar-cuenta__paso .preg__anterior')).toHaveCount(0);
    await revisarHoja(page);
    await hoja.locator('[data-action="cuenta-agregar-tipo"][data-tipo="ahorros"]').click();
    await expect(pasoHoja).toHaveText('2 de 4');
    await expect(hoja.locator('.agregar-cuenta__paso .preg__seg--hecho')).toHaveCount(1);
    await revisarHoja(page);
    await foto(page, 'gui6c-hoja-banco');
    await hoja.locator('[data-action="cuenta-agregar-entidad"][data-banco="Bancolombia"]').click();

    const form = page.locator('#modal-cuenta[data-open] #form-cuenta');
    await expect(form).toHaveAttribute('data-pregunta-actual', 'saldo');
    const paso = form.locator('[data-preguntas-paso-t]');
    await expect(paso).toHaveText('3 de 4');
    await expect(form.locator('.preg__seg')).toHaveCount(4);
    await expect(form.locator('.preg__seg--hecho')).toHaveCount(2);
    await foto(page, 'gui6c-form-saldo');

    // "Anterior" en la primera pregunta propia vuelve a la hoja, con la entidad marcada.
    await form.locator('[data-preguntas-volver]').click();
    await expect(page.locator('#modal-cuenta[data-open]')).toHaveCount(0);
    await expect(pasoHoja).toHaveText('2 de 4');
    await expect(hoja.locator('[data-action="cuenta-agregar-entidad"][data-banco="Bancolombia"]')).toHaveAttribute('aria-pressed', 'true');
    await hoja.locator('[data-action="cuenta-agregar-atras"]').click();
    await expect(pasoHoja).toHaveText('1 de 4');
    await hoja.locator('[data-action="cuenta-agregar-tipo"][data-tipo="ahorros"]').click();
    await hoja.locator('[data-action="cuenta-agregar-entidad"][data-banco="Bancolombia"]').click();

    await expect(paso).toHaveText('3 de 4');
    for (const t of ['1', '5', '0', '0', '000']) await form.locator(`[data-pregunta-on] [data-tecla="${t}"]`).click();
    await form.locator('[data-preguntas-seguir]:visible').click();
    await expect(form).toHaveAttribute('data-pregunta-actual', 'gmf');
    await expect(paso).toHaveText('4 de 4');
    await form.locator('#form-group-4x1000 label').filter({ has: page.locator('input[value="no"]') }).click();
    await expect(form).toHaveAttribute('data-pregunta-actual', 'resumen');
    await expect(paso).toHaveText('Todo listo');
    await form.locator('button[type="submit"]').click();
    await expect.poll(async () => (await leerEstado(page)).cuentas.length).toBe(2);
    const nueva = (await leerEstado(page)).cuentas.at(-1);
    expect(nueva).toMatchObject({ banco: 'Bancolombia', tipo: 'Ahorros', saldo: 1_500_000 });
  });

  test('el efectivo descuenta lo que no tiene: 2 de 2, y "Anterior" vuelve a qué quieres agregar', async ({ page }) => {
    await sembrar(page, estadoBase({ cuentas: [CUENTA] }));
    const hoja = await abrirAgregar(page);
    await hoja.locator('[data-action="cuenta-agregar-tipo"][data-tipo="efectivo"]').click();
    const form = page.locator('#modal-cuenta[data-open] #form-cuenta');
    await expect(form.locator('[data-preguntas-paso-t]')).toHaveText('2 de 2');
    await form.locator('[data-preguntas-volver]').click();
    await expect(hoja.locator('.agregar-cuenta__paso .preg__paso-t')).toHaveText('1 de 4');
    await expect(hoja.locator('.limite-pasos__pregunta')).toHaveText('¿Qué quieres agregar?');
  });

  test('la tarjeta: la hoja dice 2 de 6, su deuda sigue en 3 de 6 y "Anterior" vuelve al banco', async ({ page }) => {
    await sembrar(page, estadoBase({ cuentas: [CUENTA] }));
    const hoja = await abrirAgregar(page);
    await hoja.locator('[data-action="cuenta-agregar-tipo"][data-tipo="tarjeta"]').click();
    await expect(hoja.locator('.agregar-cuenta__paso .preg__paso-t')).toHaveText('2 de 6');
    await hoja.locator('[data-action="cuenta-agregar-entidad"][data-banco="Bancolombia"]').click();
    await hoja.locator('[data-action="cuenta-agregar-continuar"]').click();
    const form = page.locator('#modal-compromiso[data-open] #form-compromiso');
    await expect(form).toHaveAttribute('data-pregunta-actual', 'cupo');
    await expect(form.locator('[data-preguntas-paso-t]')).toHaveText('3 de 6');
    await form.locator('[data-preguntas-volver]').click();
    await expect(page.locator('#modal-compromiso[data-open]')).toHaveCount(0);
    await expect(hoja.locator('.agregar-cuenta__paso .preg__paso-t')).toHaveText('2 de 6');
    await expect(hoja.locator('[data-action="cuenta-agregar-continuar"]')).toHaveText('Continuar con Bancolombia');
  });

  test('"¿No está tu entidad?" la escribe con las letras de Finko, en el mismo progreso', async ({ page }) => {
    await sembrar(page, estadoBase({ cuentas: [CUENTA] }));
    const hoja = await abrirAgregar(page);
    await hoja.locator('[data-action="cuenta-agregar-tipo"][data-tipo="corriente"]').click();
    await hoja.locator('[data-action="cuenta-agregar-escribir"]').click();
    const form = page.locator('#modal-cuenta[data-open] #form-cuenta');
    await expect(form).toHaveAttribute('data-pregunta-actual', 'entidad');
    await expect(form.locator('[data-preguntas-t]')).toHaveText('¿Cómo se llama tu entidad?');
    // El nombre suma un paso: 3 de 5 (el tipo ya lo dijo la hoja).
    await expect(form.locator('[data-preguntas-paso-t]')).toHaveText('3 de 5');
    const kl = form.locator('.kl');
    await expect(kl).toBeVisible();
    for (const l of ['c', 'o', 'n', 'f', 'i', 'a', 'r']) await kl.locator(`[data-l="${l}"]`).click();
    await expect(form.locator('#cuenta-entidad-nombre')).toHaveValue('Confiar');
    await expect(form.locator('#cuenta-papel-banco')).toContainText('Confiar');
    // Las letras, la tilde y el punto miden menos de 44 (ADR 219 D5).
    await page.waitForTimeout(250);
    expect(await violaciones(page)).toEqual([]);
    expect(sinLetras(await page.evaluate(zonasChicasBandeja))).toEqual([]);
    await foto(page, 'gui6c-entidad');
    await form.locator('[data-preguntas-seguir]:visible').click();
    await expect(form).toHaveAttribute('data-pregunta-actual', 'saldo');
    await expect(form.locator('[data-preguntas-paso-t]')).toHaveText('4 de 5');
    // "Anterior" vuelve al nombre; desde el nombre, a la hoja.
    await form.locator('[data-preguntas-volver]').click();
    await expect(form).toHaveAttribute('data-pregunta-actual', 'entidad');
    await expect(form.locator('#cuenta-entidad-nombre')).toHaveValue('Confiar');
    await form.locator('[data-preguntas-volver]').click();
    await expect(page.locator('#modal-cuenta[data-open]')).toHaveCount(0);
    await expect(hoja.locator('.agregar-cuenta__paso .preg__paso-t')).toHaveText('2 de 4');
  });

  test('editar una cuenta no arrastra los pasos de Agregar ni el nombre escrito', async ({ page }) => {
    await sembrar(page, estadoBase({ cuentas: [CUENTA] }));
    const hoja = await abrirAgregar(page);
    await hoja.locator('[data-action="cuenta-agregar-tipo"][data-tipo="corriente"]').click();
    await hoja.locator('[data-action="cuenta-agregar-escribir"]').click();
    const form = page.locator('#modal-cuenta[data-open] #form-cuenta');
    await form.locator('.kl [data-l="x"]').click();
    await page.locator('#modal-cuenta [data-action="modal-close"]').first().click();
    // Con algo escrito, el teléfono pregunta antes de salir (ADR 142 D8).
    await page.getByRole('button', { name: 'Salir sin guardar' }).click();
    await expect(page.locator('#modal-cuenta[data-open]')).toHaveCount(0);
    await page.evaluate(() => { const b = document.createElement('button'); b.dataset.action = 'editar-cuenta'; b.dataset.id = 'c1'; document.body.appendChild(b); b.click(); b.remove(); });
    const editar = page.locator('#modal-cuenta[data-open] #form-cuenta');
    await expect(editar).toHaveAttribute('data-pregunta-actual', 'resumen');
    expect(await editar.evaluate(f => [f.dataset.pasosAntes ?? '', f.dataset.pasosFuera ?? '', new FormData(f).has('nombre')])).toEqual(['', '', false]);
  });
});

test.describe('GUI.5b (ADR 219 D7): las letras en Gastos fijos', () => {
  const hastaQuePagas = async (page) => {
    await sembrar(page, estadoBase({ cuentas: [CUENTA], config: { ultimaVersionVista: 9999 } }));
    await page.goto('/#fijos');
    await page.waitForSelector('#sec-compromisos.active', { timeout: 10_000 });
    await abrir(page, 'nuevo-gasto-fijo');
    const form = page.locator('#form-gasto-fijo');
    for (const t of ['8', '5', '000']) await form.locator(`[data-pregunta-on] [data-tecla="${t}"]`).click();
    await form.locator('[data-preguntas-seguir]:visible').click();
    return form;
  };

  test('"No está aquí" escribe la empresa con las letras; elegir un logo las quita', async ({ page }) => {
    const form = await hastaQuePagas(page);
    await form.locator('.chip-cat', { hasText: 'Servicios públicos' }).click();
    await expect(form).toHaveAttribute('data-pregunta-actual', 'empresa');
    const kl = form.locator('.kl');
    await expect(kl).toBeHidden();
    await form.locator('[data-plataforma-grupo]:not([hidden]) .chip-cat--sin').click();
    await expect(form.locator('#gfijo-sin-empresa')).toBeVisible();
    await expect(kl).toBeVisible();
    await expect(form.locator('.kl > [data-preguntas-seguir]')).toBeVisible();
    await teclear(form, 'agua del conjunto');
    await expect(form.locator('#gfijo-servicio')).toHaveValue('Agua Del Conjunto');
    await expect(form.locator('#gfijo-papel-que')).toHaveText('Agua Del Conjunto');
    await page.waitForTimeout(250);
    expect(await violaciones(page)).toEqual([]);
    expect(sinLetras(await page.evaluate(zonasChicasBandeja))).toEqual([]);
    await foto(page, 'gui5b-1-sin-empresa');
    // Elegir una empresa de la lista quita la tarjeta y las letras.
    await form.locator('[data-plataforma-grupo]:not([hidden]) .chip-cat--marca').first().click();
    await expect(form.locator('#gfijo-sin-empresa')).toBeHidden();
    await expect(kl).toBeHidden();
  });

  test('"Crea tu categoría" escribe su nombre con las letras; sus íconos se deslizan sobre el teclado', async ({ page }) => {
    const form = await hastaQuePagas(page);
    await form.locator('.chip-cat', { hasText: 'Crear categoría' }).click();
    await expect(form).toHaveAttribute('data-pregunta-actual', 'nueva');
    const kl = form.locator('.kl');
    await expect(kl).toBeVisible();
    await teclear(form, 'parqueadero');
    await expect(form.locator('#gfijo-categoria-nueva-nombre')).toHaveValue('Parqueadero');
    await expect(form.locator('.kl > [data-preguntas-seguir]')).toBeVisible();
    await page.waitForTimeout(250);
    expect(await violaciones(page)).toEqual([]);
    expect(sinLetras(await page.evaluate(zonasChicasBandeja))).toEqual([]);
    await foto(page, 'gui5b-2-categoria');
    // Los íconos se deslizan entre la pregunta y el teclado: "Anterior" y
    // el teclado siguen en su sitio, y cada ícono se toca entero.
    const pregunta = form.locator('#gfijo-categoria-nueva-fields');
    await pregunta.evaluate(e => { e.scrollTop = e.scrollHeight; });
    await page.waitForTimeout(150);
    await expect(form.locator('[data-preguntas-volver]:visible')).toBeInViewport({ ratio: 1 });
    expect(sinLetras(await page.evaluate(zonasChicasBandeja))).toEqual([]);
    const ultimo = form.locator('.icono-picker__btn').last();
    await ultimo.click();
    await expect(ultimo).toHaveAttribute('aria-pressed', 'true');
    await foto(page, 'gui5b-3-iconos');
    await form.locator('.kl > [data-preguntas-seguir]').click();
    await expect(form).toHaveAttribute('data-pregunta-actual', 'cuando');
    await expect(form.locator('.kl')).toBeHidden();
  });

  test('con la letra al 115 %: a 360 x 640 todo en su sitio; a 320 x 568 la bandeja empieza abajo con el campo y el teclado enteros', async ({ page }) => {
    await page.addInitScript(() => {
      document.addEventListener('DOMContentLoaded', () => { document.documentElement.style.fontSize = '18.4px'; });
    });
    for (const [w, h, cabe] of [[360, 640, true], [320, 568, false]]) {
      await page.setViewportSize({ width: w, height: h });
      const form = await hastaQuePagas(page);
      await form.locator('.chip-cat', { hasText: 'Servicios públicos' }).click();
      await form.locator('[data-plataforma-grupo]:not([hidden]) .chip-cat--sin').click();
      await teclear(form, 'agua');
      await page.waitForTimeout(200);
      // El campo cabe justo en el alto mínimo de la pregunta: medio píxel de
      // redondeo no cuenta.
      await expect(form.locator('#gfijo-servicio')).toBeInViewport({ ratio: 0.98 });
      await expect(form.locator('.kl > [data-preguntas-seguir]')).toBeInViewport({ ratio: 1 });
      if (cabe) await expect(form.locator('[data-preguntas-volver]:visible')).toBeInViewport({ ratio: 1 });
      await foto(page, `gui5b-4-${w}`);
    }
  });
});
