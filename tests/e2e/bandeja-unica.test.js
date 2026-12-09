/**
 * bandeja-unica.test.js - ENT.1 (ADR 218): una sola bandeja para el teclado
 * de Finko en el teléfono.
 *
 *  - D1: las teclas miden lo mismo en todas las bandejas (52; 46 bajo 760 de
 *    alto) y el papel, Monto · Revisar, las preguntas sin papel y el Límite
 *    usan la misma pieza.
 *  - D2: la salida al teclado del teléfono es siempre el ícono, con
 *    "Ocultar" al lado; los dos con zona de 44 x 44 y axe sin violaciones.
 *  - D3: "Ocultar" o deslizar la bandeja hacia abajo la recoge en una barra
 *    con la pregunta y lo escrito; tocarla la abre con lo escrito intacto y
 *    deslizar no cierra la hoja.
 *  - D4: mantener "borrar" vacía la cifra.
 */

import { test, expect } from '@playwright/test';
import { sembrar, estadoBase } from './helpers/estado.js';

test.use({ viewport: { width: 393, height: 852 } });

const CUENTA = { id: 'c1', nombre: 'Bancolombia', banco: 'Bancolombia', tipo: 'Ahorros', saldo: 2_450_000, activa: true, fechaCreacion: '2026-01-01T00:00:00.000Z' };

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

const abrir = (page, accion, datos = {}) => page.evaluate(([a, d]) => {
  const b = document.createElement('button');
  b.dataset.action = a;
  Object.assign(b.dataset, d);
  document.body.appendChild(b);
  b.click();
  b.remove();
}, [accion, datos]);

async function inicio(page) {
  await sembrar(page, estadoBase({ cuentas: [CUENTA], config: { ultimaVersionVista: 9999 } }));
  await page.goto('/#dash');
  await page.waitForSelector('#sec-dash.active', { timeout: 10_000 });
}

/** "Deuda con una entidad" hasta "¿Cuánto debes hoy?". */
async function deudaEnElMonto(page) {
  await inicio(page);
  await abrir(page, 'nuevo-compromiso');
  const hoja = page.locator('.modal-overlay[data-open]').last();
  await hoja.locator('[data-tipo="deuda-entidad"]').click();
  await hoja.locator('.deuda-entidad__op').first().click();
  await hoja.locator('.papel-teclado .chip-cat').first().click();
  await expect(hoja.locator('.papel-teclado [data-pregunta-on] .kp')).toBeVisible();
  return hoja;
}

const altoTecla = (loc) => loc.evaluate(el => Math.round(el.getBoundingClientRect().height));

/** Desliza con el dedo, de arriba abajo, desde el centro de `selector`. */
const deslizar = (page, selector, dy) => page.evaluate(([sel, d]) => {
  const el = [...document.querySelectorAll(sel)].find(e => e.getClientRects().length > 0);
  const r = el.getBoundingClientRect();
  const x = r.left + r.width / 2;
  const y = r.top + r.height / 2;
  const toque = (yy) => new window.Touch({ identifier: 1, target: el, clientX: x, clientY: yy });
  el.dispatchEvent(new window.TouchEvent('touchstart', { bubbles: true, cancelable: true, touches: [toque(y)], changedTouches: [toque(y)] }));
  el.dispatchEvent(new window.TouchEvent('touchmove', { bubbles: true, cancelable: true, touches: [toque(y + d)], changedTouches: [toque(y + d)] }));
  el.dispatchEvent(new window.TouchEvent('touchend', { bubbles: true, cancelable: true, touches: [], changedTouches: [toque(y + d)] }));
}, [selector, dy]);

test.describe('ENT.1 - la bandeja del papel', () => {
  test('D1 y D2: teclas de 52, el ícono del teléfono y "Ocultar" junto a la pregunta, con zonas de 44 y axe', async ({ page }) => {
    const hoja = await deudaEnElMonto(page);
    const on = hoja.locator('.papel-teclado [data-pregunta-on]');
    expect(await altoTecla(on.locator('[data-tecla="5"]'))).toBe(52);
    await expect(on.locator('.kp__cab .kp__sistema--icono')).toHaveAttribute('aria-label', 'Usar el teclado del teléfono');
    await expect(on.locator('.kp__cab [data-kp-ocultar]')).toHaveAttribute('aria-label', 'Ocultar el teclado');
    // Los dos botones van arriba a la derecha, sin tapar la pregunta.
    const [pregunta, cab] = await Promise.all([
      hoja.locator('.papel-teclado [data-preguntas-t]').boundingBox(),
      on.locator('.kp__cab').boundingBox(),
    ]);
    expect(pregunta.x + pregunta.width).toBeLessThanOrEqual(cab.x + 1);
    await revisar(page);
  });

  test('D3: "Ocultar" recoge la bandeja con lo escrito y tocar la barra la abre igual', async ({ page }) => {
    const hoja = await deudaEnElMonto(page);
    const on = hoja.locator('.papel-teclado [data-pregunta-on]');
    for (const t of ['4', '5', '000', '000']) await on.locator(`[data-tecla="${t}"]`).click();
    await on.locator('[data-kp-ocultar]').click();
    const barra = hoja.locator('.papel-teclado > .bandeja-barra');
    await expect(barra).toBeVisible();
    await expect(barra.locator('.bandeja-barra__q')).toHaveText('¿Cuánto debes hoy?');
    await expect(barra.locator('.bandeja-barra__v')).toHaveText('$45.000.000');
    await expect(barra).toBeFocused();
    await expect(on.locator('.kp')).toBeHidden();
    expect(await altoTecla(barra)).toBeGreaterThanOrEqual(76);
    // El papel entero, sin tira.
    await expect(hoja.locator('form.form-papel--tira')).toHaveCount(0);
    await revisar(page);
    await barra.click();
    await expect(on.locator('.kp')).toBeVisible();
    await expect(barra).toBeHidden();
    await expect(on.locator('input[data-miles]')).toHaveValue('45.000.000');
    await on.locator('[data-tecla="borrar"]').click();
    await expect(on.locator('input[data-miles]')).toHaveValue('4.500.000');
  });

  test('D3: deslizar la bandeja hacia abajo la recoge y no cierra la hoja', async ({ page }) => {
    const hoja = await deudaEnElMonto(page);
    await deslizar(page, '.modal-overlay[data-open] .papel-teclado [data-preguntas-t]', 90);
    await expect(hoja.locator('.papel-teclado > .bandeja-barra')).toBeVisible();
    await expect(hoja).toHaveAttribute('data-open', /.*/);
    // Un deslizamiento corto no recoge.
    await hoja.locator('.papel-teclado > .bandeja-barra').click();
    await deslizar(page, '.modal-overlay[data-open] .papel-teclado [data-preguntas-t]', 20);
    await expect(hoja.locator('.papel-teclado > .bandeja-barra')).toBeHidden();
  });

  test('D3: otra pregunta abre con la bandeja abierta', async ({ page }) => {
    const hoja = await deudaEnElMonto(page);
    const on = hoja.locator('.papel-teclado [data-pregunta-on]');
    for (const t of ['3', '000', '000']) await on.locator(`[data-tecla="${t}"]`).click();
    await on.locator('[data-kp-ocultar]').click();
    await hoja.locator('.papel-teclado > .bandeja-barra').click();
    await hoja.locator('[data-preguntas-seguir]').click();
    await expect(hoja.locator('.papel-teclado [data-preguntas-t]')).not.toHaveText('¿Cuánto debes hoy?');
    await expect(hoja.locator('.papel-teclado[data-recogida]')).toHaveCount(0);
  });

  test('D4: mantener "borrar" vacía la cifra', async ({ page }) => {
    const hoja = await deudaEnElMonto(page);
    const on = hoja.locator('.papel-teclado [data-pregunta-on]');
    for (const t of ['7', '000', '000']) await on.locator(`[data-tecla="${t}"]`).click();
    const campo = on.locator('input[data-miles]');
    await expect(campo).toHaveValue('7.000.000');
    const caja = await on.locator('[data-tecla="borrar"]').boundingBox();
    await page.mouse.move(caja.x + caja.width / 2, caja.y + caja.height / 2);
    await page.mouse.down();
    await page.waitForTimeout(750);
    await page.mouse.up();
    await expect(campo).toHaveValue('');
    // Un toque corto quita solo el último dígito.
    for (const t of ['1', '2']) await on.locator(`[data-tecla="${t}"]`).click();
    await on.locator('[data-tecla="borrar"]').click();
    await expect(campo).toHaveValue('1');
  });
});

test.describe('ENT.1 - la misma bandeja fuera del papel', () => {
  test('Monto · Revisar: la pregunta, el ícono, "Ocultar", las teclas de 52 y "Siguiente" en el teclado', async ({ page }) => {
    await inicio(page);
    await abrir(page, 'nuevo-ingreso-puntual');
    const hoja = page.locator('.modal-overlay[data-open]').last();
    const bandeja = hoja.locator('.bandeja--etapa');
    await expect(bandeja.locator('.bandeja__q')).toHaveText('¿Cuánto te llegó?');
    await expect(bandeja.locator('.kp__sistema--icono')).toHaveAttribute('aria-label', 'Usar el teclado del teléfono');
    await expect(bandeja.locator('[data-kp-ocultar]')).toBeVisible();
    // GUI.2 (ADR 219 D3): "Siguiente" es la cuarta columna del teclado.
    await expect(bandeja.locator('.kp > [data-etapa-seguir]')).toBeVisible();
    await expect(hoja.locator('.kp__sistema:not(.kp__sistema--icono)')).toHaveCount(0);
    expect(await altoTecla(bandeja.locator('[data-tecla="5"]'))).toBe(52);
    await revisar(page);
    // El ícono cambia al teclado del teléfono y vuelve, con la cifra intacta.
    for (const t of ['8', '000']) await bandeja.locator(`[data-tecla="${t}"]`).click();
    await bandeja.locator('.kp__sistema--icono').click();
    // Las teclas se van; "Siguiente" queda como botón ancho.
    await expect(bandeja.locator('.kp__k').first()).toBeHidden();
    await expect(bandeja.locator('[data-etapa-seguir]')).toBeVisible();
    await expect(bandeja.locator('.kp__sistema--icono')).toHaveAttribute('aria-label', 'Usar el teclado de Finko');
    await bandeja.locator('.kp__sistema--icono').click();
    await expect(bandeja.locator('.kp')).toBeVisible();
    await expect(hoja.locator('.pmonto__in')).toHaveValue('8.000');
    // Recoger y seguir: "Seguir" abre, no avanza.
    await bandeja.locator('[data-kp-ocultar]').click();
    await expect(bandeja.locator('.bandeja-barra__v')).toHaveText('$8.000');
    await bandeja.locator('.bandeja-barra').click();
    await expect(hoja.locator('form')).toHaveAttribute('data-etapa-actual', 'monto');
    await expect(bandeja.locator('.kp')).toBeVisible();
  });

  // GUI.6a (ADR 219 D8): el Ingreso fijo ya tiene su papel y Nuevo límite
  // también (GAS.20d); las preguntas sin papel siguen al editar un límite.
  test('preguntas sin papel (editar un límite): el teclado en su bandeja, con los dos botones arriba', async ({ page }) => {
    await sembrar(page, estadoBase({
      cuentas: [CUENTA],
      presupuestos: [{ id: 'p1', categoria: 'Mercado', montoMensual: 300_000, activo: true }],
      config: { ultimaVersionVista: 9999 },
    }));
    await page.goto('/#dash');
    await page.waitForSelector('#sec-dash.active', { timeout: 10_000 });
    await page.evaluate(() => {
      const b = document.createElement('button');
      b.dataset.action = 'editar-presupuesto';
      b.dataset.id = 'p1';
      document.body.appendChild(b);
      b.click();
      b.remove();
    });
    const hoja = page.locator('#modal-presupuesto[data-open]');
    await hoja.locator('[data-preguntas-ir="monto"]').first().click();
    const bandeja = hoja.locator('[data-pregunta-on] .bandeja--suelta');
    await expect(bandeja.locator('.kp')).toBeVisible();
    expect(await altoTecla(bandeja.locator('[data-tecla="5"]'))).toBe(52);
    const [cab, kp] = await Promise.all([bandeja.locator('.kp__cab').boundingBox(), bandeja.locator('.kp').boundingBox()]);
    expect(cab.y + cab.height).toBeLessThanOrEqual(kp.y + 1);
    await revisar(page);
    await bandeja.locator('[data-tecla="2"]').click();
    await bandeja.locator('[data-kp-ocultar]').click();
    await expect(bandeja.locator('.bandeja-barra__q')).toHaveText('¿Cuánto es lo máximo al mes?');
    // El 2 se escribe tras los $300.000 que ya tenía el límite.
    await expect(bandeja.locator('.bandeja-barra__v')).toHaveText('$3.000.002');
  });
});

test.describe('ENT.1 - la escala compacta', () => {
  test.use({ viewport: { width: 360, height: 740 } });
  test('bajo 760 de alto las teclas bajan a 46', async ({ page }) => {
    const hoja = await deudaEnElMonto(page);
    expect(await altoTecla(hoja.locator('.papel-teclado [data-pregunta-on] [data-tecla="5"]'))).toBe(46);
  });
});
