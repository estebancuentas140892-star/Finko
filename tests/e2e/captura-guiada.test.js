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
 */

import { test, expect } from '@playwright/test';
import { sembrar, estadoBase, leerEstado } from './helpers/estado.js';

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

/** Los controles de la bandeja cuya zona de toque real queda bajo 44 px. */
function zonasChicasBandeja() {
  const hoja = [...document.querySelectorAll('.modal-overlay[data-open]')].at(-1);
  const bandeja = [...hoja.querySelectorAll('.papel-teclado, .bandeja')].find(b => b.getClientRects().length > 0);
  const visible = (e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(e).visibility !== 'hidden'; };
  const out = [];
  for (const c of [...bandeja.querySelectorAll('button:not(:disabled)')].filter(visible)) {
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

    test('la deuda: cuarta columna a todo el alto, gris sin escribir, ancho con el teclado del teléfono', async ({ page }) => {
      const form = await deudaEnElMonto(page);
      const kp = form.locator('[data-pregunta-on] .kp');
      const accion = kp.locator('> [data-preguntas-seguir]');
      await expect(accion).toBeVisible();
      await expect(accion).toHaveText('Siguiente');
      await expect(form.locator('[data-preguntas-pie]')).toBeHidden();
      // La columna va de la primera fila a la última, a la derecha de las teclas.
      const k1 = await caja(kp.locator('[data-tecla="1"]'));
      const k3 = await caja(kp.locator('[data-tecla="3"]'));
      const borrar = await caja(kp.locator('[data-tecla="borrar"]'));
      const a = await caja(accion);
      expect(a.x).toBeGreaterThan(k3.x + k3.w);
      expect(Math.abs(a.y - k1.y)).toBeLessThanOrEqual(1);
      expect(Math.abs((a.y + a.h) - (borrar.y + borrar.h))).toBeLessThanOrEqual(1);
      expect(k1.h).toBe(52);
      expect(k1.w).toBeGreaterThanOrEqual(70);
      expect(k1.w).toBeLessThanOrEqual(90);
      // Sin escribir se ve gris y responde: no avanza y dice qué falta.
      await expect(kp).toHaveClass(/kp--vacio/);
      const gris = await accion.evaluate(el => getComputedStyle(el).backgroundColor);
      await accion.click();
      await expect(form.locator('[data-preguntas-t]')).toHaveText('¿Cuánto debes hoy?');
      await foto(page, `gui2-1-vacio-${tema}`);
      expect(await violaciones(page)).toEqual([]);
      await marcar(form, ['4', '5', '0', '0', '000']);
      await expect(kp).not.toHaveClass(/kp--vacio/);
      expect(await accion.evaluate(el => getComputedStyle(el).backgroundColor)).not.toBe(gris);
      await foto(page, `gui2-2-cifra-${tema}`);
      await revisar(page);
      // Con el teclado del teléfono, las teclas se van y la acción queda ancha.
      await form.locator('[data-pregunta-on] .kp__sistema--icono').click();
      await expect(kp.locator('[data-tecla="5"]')).toBeHidden();
      await expect(accion).toBeVisible();
      expect((await caja(accion)).w).toBeGreaterThan(300);
      expect((await caja(accion)).h).toBeGreaterThanOrEqual(44);
      await foto(page, `gui2-3-telefono-${tema}`);
      await form.locator('[data-pregunta-on] .kp__sistema--icono').click();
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
