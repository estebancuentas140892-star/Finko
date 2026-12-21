/**
 * formularios-deuda.test.js - DEU.1 (ADR 207) y DEU.2 (ADR 208): los
 * formularios de deuda del lienzo "Finko · Formularios de deuda", en el
 * teléfono de referencia (393 x 873).
 *
 * - ADR 207 D1 y D2: desde la pestaña Deudas, Registrar abre la deuda de la
 *   puerta que se ve, con su título; sin deudas se pregunta "¿Con quién es?".
 * - ADR 208, papel y teclado: el papel arriba dice lo respondido y lo que
 *   falta, el renglón de ahora en frambuesa; abajo, la pregunta y su control.
 *   Elegir avanza; el dinero sigue con "Siguiente" (GUI.1); "Otra" y el nombre se
 *   escriben en el papel; con todo respondido el papel es el resumen, con lo
 *   opcional al final y un solo botón.
 * - ADR 209 (GAS.20a): lo que falta va en una línea y, si el papel no cabe
 *   sobre el control, se recoge en una tira que se abre al tocarla.
 * - ADR 209 (GAS.20c): abonar a una deuda en su papel.
 */

import { test, expect } from '@playwright/test';
import { sembrar, estadoBase, leerEstado } from './helpers/estado.js';

test.use({ viewport: { width: 393, height: 873 } });

const hoy = new Date();
const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const CUENTA = { id: 'c1', nombre: 'Nequi', banco: 'Nequi', tipo: 'Nequi', saldo: 900_000, activa: true, fechaCreacion: '2026-01-01T00:00:00.000Z' };
const DEUDAS = [
  { id: 'd1', tipo: 'deuda-entidad', descripcion: 'Libre inversión Davivienda', categoria: 'Libre inversión', saldoTotal: 6_000_000, cuotaMensual: 400_000, frecuencia: 'Mensual', diaPago: 28, activo: true, fechaCreacion: iso(hoy) },
  { id: 'd2', tipo: 'deuda-personal', descripcion: 'Andrés', categoria: 'Familiar', saldoTotal: 800_000, cuotaMensual: 200_000, frecuencia: 'Mensual', diaPago: 28, activo: true, fechaCreacion: iso(hoy) },
];

/** Cierra la hoja con su X; si pide descartar lo escrito, lo descarta. */
async function cerrarHoja(page) {
  await page.locator('#modal-compromiso[data-open] .modal__close').click();
  const dialogo = page.locator('body > .modal-overlay[data-open]:not([id]) [data-role="confirmar"]');
  if (await dialogo.count()) await dialogo.click();
  await expect(page.locator('#modal-compromiso[data-open]')).toHaveCount(0);
}

/** Guarda y, si la cuota avisa de los intereses, registra igual. */
async function guardar(page, form) {
  await form.locator('button[type="submit"]').click();
  const dialogo = page.locator('body > .modal-overlay[data-open]:not([id])');
  if (await dialogo.count()) await dialogo.locator('[data-role="confirmar"]').click();
}

/** Marca una cifra en el teclado de Finko de la pregunta a la vista. */
async function marcar(form, teclas) {
  for (const t of teclas) await form.locator(`[data-pregunta-on] [data-tecla="${t}"]`).click();
}

test.describe('ADR 207 D1 y D2: desde la pestaña, directo al formulario', () => {
  test('Registrar abre la deuda de la puerta que se ve, con su título y su papel', async ({ page }) => {
    await sembrar(page, estadoBase({ cuentas: [CUENTA], compromisos: DEUDAS }));
    await page.goto('/#deudas');
    await expect(page.locator('.deuda-inv__fila[data-id="d1"]')).toBeVisible({ timeout: 10_000 });
    const registrar = page.locator('.nav-item--registrar');
    await expect(registrar).toHaveAttribute('aria-label', 'Agregar deuda con una entidad');
    await registrar.click();
    // ADR 245 D2: primero "¿Con quién es la deuda?"; luego "Cuéntale a Finko" y, a mano, ese formulario.
    await page.click('#modal-escaner[data-open] [data-action="dictar-elegir-tipo"][data-tipo="deuda-entidad"]');
    await page.click('#modal-escaner[data-open] [data-escaner-a-mano]');
    const hoja = page.locator('#modal-compromiso[data-open]');
    await expect(hoja.locator('.modal__title')).toHaveText('Deuda con una entidad');
    // ADR 208 D1: sin teja junto al título; el sello del papel dice "Deuda".
    await expect(hoja.locator('.modal__teja')).toBeHidden();
    await expect(hoja.locator('.papel .factura__tipo')).toHaveText('Deuda');
    await expect(hoja.locator('[data-preguntas-t]')).toHaveText('¿Con qué entidad es?');
    await expect(hoja.locator('.deuda-con')).toHaveCount(0);
    await expect(hoja.locator('.etapas')).toHaveCount(0);
    await cerrarHoja(page);

    await page.locator('.deudas-puerta').nth(1).click();
    await expect(registrar).toHaveAttribute('aria-label', 'Agregar deuda con una persona');
    await registrar.click();
    await page.click('#modal-escaner[data-open] [data-action="dictar-elegir-tipo"][data-tipo="deuda-personal"]');
    await page.click('#modal-escaner[data-open] [data-escaner-a-mano]');
    await expect(hoja.locator('.modal__title')).toHaveText('Deuda con una persona');
    await expect(hoja.locator('.papel .factura__tipo')).toHaveText('Deuda personal');
    // El nombre se escribe en el papel.
    await expect(hoja.locator('.papel #comp-descripcion')).toBeVisible();
    await expect(hoja.locator('.papel .deuda-escribe__k')).toHaveText('¿A quién le debes?');
  });

  test('sin deudas no hay puerta: Registrar pregunta "¿Con quién es la deuda?" y sigue por el nombre', async ({ page }) => {
    await sembrar(page, estadoBase({ cuentas: [CUENTA] }));
    await page.goto('/#deudas');
    await expect(page.locator('#sec-compromisos .deudas-vacio')).toBeVisible({ timeout: 10_000 });
    await page.locator('.nav-item--registrar').click();
    // ADR 245 D2: la hoja de Finko pregunta antes de la voz y del escáner.
    const antes = page.locator('#modal-escaner[data-open] [data-escaner-estado="antes-de-dictar"]');
    await expect(antes).toContainText('¿Con quién es la deuda?');
    await antes.locator('[data-tipo="deuda-personal"]').click();
    await expect(page.locator('#modal-escaner-title')).toHaveText('Deuda con una persona');
    await page.click('#modal-escaner[data-open] [data-escaner-a-mano]');
    const hoja = page.locator('#modal-compromiso[data-open]');
    await expect(hoja.locator('.modal__title')).toHaveText('Deuda con una persona');
    await expect(hoja.locator('#form-compromiso')).toHaveAttribute('data-pregunta-actual', 'nombre');
    await expect(hoja.locator('.papel-zona')).toBeVisible();
  });
});

test.describe('ADR 208: deuda con una entidad', () => {
  test('logos y "Otra" escrita en el papel, el tipo, la cifra y la cuota; el papel es el resumen', async ({ page }) => {
    await sembrar(page, estadoBase({ cuentas: [CUENTA], compromisos: DEUDAS }));
    await page.goto('/#deudas');
    await expect(page.locator('.deuda-inv__fila[data-id="d1"]')).toBeVisible({ timeout: 10_000 });
    await page.locator('.deudas-agregar').click();
    const hoja = page.locator('#modal-compromiso[data-open]');
    const form = hoja.locator('#form-compromiso');
    const titulo = form.locator('[data-preguntas-t]');
    await expect(form.locator('.deuda-entidad__n')).toHaveText(['Bancolombia', 'Davivienda', 'BBVA', 'Bogotá', 'Popular', 'Colpatria', 'Occidente', 'AV Villas', 'Nubank', 'Lulo Bank', 'Daviplata', 'Otra']);
    expect(await form.locator('.deuda-entidad').evaluate(el => getComputedStyle(el).gridTemplateColumns.split(' ').length)).toBe(4);
    // La hoja mide lo que necesita: el papel y el teclado caben sin desplazar.
    await expect.poll(async () => { const c = await hoja.locator('.modal').boundingBox(); return Math.round(c.y + c.height); }).toBeLessThanOrEqual(873);
    expect((await hoja.locator('.modal').boundingBox()).y).toBeGreaterThan(0);
    // El renglón de ahora, en frambuesa; lo que falta, en una línea (ADR 209 D2).
    await expect(form.locator('#comp-papel-entidad')).toHaveClass(/papel__l--on/);
    await expect(form.locator('#comp-papel-credito')).toBeHidden();
    await expect(form.locator('[data-papel-falta-linea]')).toHaveText('Falta qué crédito es, cuánto debes, la cuota y su día');

    await form.locator('.deuda-entidad__op--otra').click();
    await expect(titulo).toHaveText('¿Cuál entidad?');
    const otra = form.locator('.papel #comp-entidad-otra');
    await expect(otra).toBeFocused();
    await otra.fill('Cooperativa Confiar');
    await expect(form.locator('#comp-papel-teja')).toHaveText('CC');
    await otra.press('Enter');
    await expect(titulo).toHaveText('¿Qué crédito es?');
    await expect(form.locator('#comp-papel-entidad')).toHaveText('Cooperativa Confiar');
    await form.locator('.papel-teclado .chip-cat', { hasText: 'Vehículo' }).click();

    // Elegir avanza: la cifra se escribe en el papel con su lectura.
    await expect(titulo).toHaveText('¿Cuánto debes hoy?');
    await expect(form.locator('[data-preguntas-s]')).toHaveText('Lo que te falta, no lo que te prestaron.');
    await expect(form.locator('[data-pregunta-on] .kp__sistema--icono')).toHaveAttribute('aria-label', 'Usar el teclado del teléfono');
    await marcar(form, ['2', '000', '000']);
    await expect(form.locator('#comp-papel-saldo .papel__monto')).toHaveText('$2.000.000');
    await expect(form.locator('#comp-papel-saldo .papel__lee')).toHaveText('dos millones de pesos');
    await expect(form.locator('[data-preguntas-seguir]')).toHaveText('Siguiente');
    await form.locator('[data-preguntas-seguir]').click();

    await expect(titulo).toHaveText('¿Cuánto pagas cada mes?');
    await marcar(form, ['1', '5', '0', '000']);
    await form.locator('[data-preguntas-seguir]').click();
    await expect(titulo).toHaveText('¿Qué día pagas la cuota?');
    await expect(form.locator('#comp-papel-pago')).toHaveClass(/papel__l--on/);
    await expect(form.locator('#comp-papel-pago')).toContainText('$150.000 el');
    await form.locator('[data-pregunta-on] .dia--ancho').click();

    // Con todo respondido: el papel es el resumen y abajo, "Guardar deuda".
    await expect(form).toHaveAttribute('data-pregunta-actual', 'resumen');
    await expect(form.locator('#comp-papel-pago')).toHaveText(/Cuota\s*\$150\.000 el último día de cada mes/);
    await expect(form.locator('.papel__agrega')).toHaveText('Agrega si quieres');
    const mas = form.locator('.papel__mas');
    await expect(mas.first()).toContainText('Tasa de interés');
    await expect(mas.first().locator('.papel__sugerida')).toHaveText('Sugerida');
    await expect(form.locator('.papel-teclado button[type="submit"]')).toBeVisible();
    await expect(form.locator('[data-preguntas-pie]')).toBeHidden();
    await guardar(page, form);
    await expect.poll(async () => (await leerEstado(page)).compromisos?.at(-1)?.descripcion).toBe('Vehículo Cooperativa Confiar');
    expect((await leerEstado(page)).compromisos.at(-1)).toMatchObject({ saldoTotal: 2_000_000, cuotaMensual: 150_000, diaPago: 31 });
  });

  test('tocar un renglón vuelve a su control con el valor puesto; el de la cuota recorre la cuota y el día', async ({ page }) => {
    await sembrar(page, estadoBase({ cuentas: [CUENTA], compromisos: DEUDAS }));
    await page.goto('/#deudas');
    await expect(page.locator('.deuda-inv__fila[data-id="d1"]')).toBeVisible({ timeout: 10_000 });
    await page.evaluate(() => { const b = document.createElement('button'); b.dataset.action = 'editar-compromiso'; b.dataset.id = 'd1'; document.body.appendChild(b); b.click(); b.remove(); });
    const form = page.locator('#modal-compromiso[data-open] #form-compromiso');
    const titulo = form.locator('[data-preguntas-t]');
    await expect(form).toHaveAttribute('data-pregunta-actual', 'resumen');
    await expect(form.locator('#comp-papel-entidad')).toHaveText('Davivienda');
    await expect(form.locator('button[type="submit"]')).toHaveText('Actualizar deuda');
    await form.locator('#comp-papel-saldo').click();
    await expect(titulo).toHaveText('¿Cuánto debes hoy?');
    await marcar(form, [...Array(7).fill('borrar'), '5', '5', '0', '0', '000']);
    await expect(form.locator('#comp-papel-saldo .papel__monto')).toHaveText('$5.500.000');
    await form.locator('[data-preguntas-seguir]').click();
    await expect(form).toHaveAttribute('data-pregunta-actual', 'resumen');
    await form.locator('#comp-papel-pago').click();
    await expect(titulo).toHaveText('¿Cuánto pagas cada mes?');
    await form.locator('[data-preguntas-seguir]').click();
    await expect(titulo).toHaveText('¿Qué día pagas la cuota?');
    await form.locator('[data-pregunta-on] [data-dia="5"]').click();
    await expect(form).toHaveAttribute('data-pregunta-actual', 'resumen');
    await guardar(page, form);
    await expect.poll(async () => (await leerEstado(page)).compromisos?.find(c => c.id === 'd1')?.saldoTotal).toBe(5_500_000);
    expect((await leerEstado(page)).compromisos.find(c => c.id === 'd1')).toMatchObject({ diaPago: 5, descripcion: 'Libre inversión Davivienda' });
  });

  test('a 360 x 740: cuatro columnas sin palabras partidas, y la hoja cabe', async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 740 });
    await sembrar(page, estadoBase({ cuentas: [CUENTA], compromisos: DEUDAS }));
    await page.goto('/#deudas');
    await expect(page.locator('.deuda-inv__fila[data-id="d1"]')).toBeVisible({ timeout: 10_000 });
    await page.locator('.deudas-agregar').click();
    const hoja = page.locator('#modal-compromiso[data-open]');
    const form = hoja.locator('#form-compromiso');
    await expect(form.locator('[data-preguntas-t]')).toHaveText('¿Con qué entidad es?');
    expect(await form.locator('.deuda-entidad').evaluate(el => getComputedStyle(el).gridTemplateColumns.split(' ').length)).toBe(4);
    const cortados = await form.locator('.deuda-entidad__n').evaluateAll(els => els.filter(e => e.scrollWidth > e.clientWidth + 1).map(e => e.textContent));
    expect(cortados).toEqual([]);
    await expect.poll(async () => { const c = await hoja.locator('.modal').boundingBox(); return Math.round(c.y + c.height); }).toBeLessThanOrEqual(740);
    expect((await hoja.locator('.modal').boundingBox()).y).toBeGreaterThanOrEqual(0);
    // El teclado de Finko cabe entero bajo el papel.
    await form.locator('.deuda-entidad__op', { hasText: 'Bancolombia' }).click();
    await form.locator('.papel-teclado .chip-cat', { hasText: 'Libre inversión' }).click();
    await expect(form.locator('[data-preguntas-t]')).toHaveText('¿Cuánto debes hoy?');
    const listo = await form.locator('[data-preguntas-seguir]').boundingBox();
    expect(listo.y + listo.height).toBeLessThanOrEqual(740);
  });
});

test.describe('ADR 208: deuda con una persona', () => {
  test('el nombre en el papel, quién es, cuánto y todo en una fecha con el calendario de Finko', async ({ page }) => {
    await sembrar(page, estadoBase({ cuentas: [CUENTA], compromisos: DEUDAS }));
    await page.goto('/#deudas');
    await expect(page.locator('.deuda-inv__fila[data-id="d1"]')).toBeVisible({ timeout: 10_000 });
    await page.locator('.deudas-puerta').nth(1).click();
    await page.locator('.deudas-agregar').click();
    const form = page.locator('#modal-compromiso[data-open] #form-compromiso');
    const titulo = form.locator('[data-preguntas-t]');
    const nombre = form.locator('.papel #comp-descripcion');
    await nombre.fill('Juan Diego');
    await expect(form.locator('#comp-papel-teja')).toHaveText('JD');
    await nombre.press('Enter');
    await expect(titulo).toHaveText('¿Quién es para ti?');
    await expect(form.locator('#comp-papel-nombre')).toHaveText('Juan Diego');
    await expect(form.locator('.papel-teclado .chip-cat__label')).toHaveText(['Familiar', 'Amigo', 'Vecino', 'Jefe o empresa', 'Prestamista', 'La tienda (fiado)', 'Otro']);
    await form.locator('.papel-teclado .chip-cat', { hasText: 'Prestamista' }).click();
    await expect(titulo).toHaveText('¿Cuánto le debes?');
    await expect(form.locator('[data-preguntas-s]')).toHaveText('Lo que te falta, no lo que te prestó.');
    await marcar(form, ['1', '2', '0', '0', '000']);
    await form.locator('[data-preguntas-seguir]').click();
    await expect(titulo).toHaveText('¿Cómo le vas a pagar?');
    await expect(form.locator('.deuda-forma__t')).toHaveText(['Una cuota cada mes', 'Todo en una fecha', 'Cuando pueda']);
    await form.locator('.deuda-forma', { hasText: 'Todo en una fecha' }).click();
    await expect(titulo).toHaveText('¿Qué día le pagas todo?');
    await expect(form.locator('#comp-papel-pago')).toContainText('Todo el');
    await form.locator('#comp-calendario [data-calf-mover="1"]').click();
    const dia = form.locator('#comp-calendario [data-calf-dia]').nth(14);
    const fecha = await dia.getAttribute('data-calf-dia');
    await dia.click();
    // Elegir la fecha sigue: con todo respondido, el papel es el resumen.
    await expect(form).toHaveAttribute('data-pregunta-actual', 'resumen');
    await expect(form.locator('#comp-papel-pago')).toContainText(`Todo el`);
    await expect(form.locator('#comp-papel-pago')).toContainText(`${Number(fecha.slice(8))} de`);
    // "Te prestó el" con las filas; sin débito automático (es de los bancos).
    await expect(form.locator('.papel__filas')).toContainText('Te prestó el');
    await expect(form.locator('.papel__filas')).toContainText(/Hoy, \d+ de [a-z]+/);
    await expect(form.locator('.papel__mas-t')).toHaveText([/^Te cobra interés/, /^Para pagar/, /^Recibí este dinero/, /^Nota/]);
    // Con Prestamista, la ayuda de lo que suelen cobrar.
    await form.locator('.papel__mas', { hasText: 'Te cobra interés' }).click();
    await expect(form.locator('#comp-cobra-interes-ayuda')).toBeVisible();
    await form.locator('[data-pregunta-on] .toggle-row').click();
    await form.locator('#comp-tasa').fill('3');
    await form.locator('[data-preguntas-seguir]').click();
    await expect(form.locator('.papel__filas')).toContainText('3 % al mes');
    await guardar(page, form);
    await expect.poll(async () => (await leerEstado(page)).compromisos?.at(-1)?.descripcion).toBe('Juan Diego');
    expect((await leerEstado(page)).compromisos.at(-1)).toMatchObject({
      tipo: 'deuda-personal', categoria: 'Prestamista particular', saldoTotal: 1_200_000,
      frecuencia: 'Única vez', fechaInicio: fecha, diaPago: Number(fecha.slice(8)),
    });
  });
});

test.describe('ADR 208: accesibilidad del papel y el teclado', () => {
  /** axe sobre la hoja abierta: solo lo serio y lo crítico (WCAG 2.2 AA). */
  async function violaciones(page) {
    await page.addScriptTag({ path: 'node_modules/axe-core/axe.min.js' });
    return page.evaluate(async () => {
      const raiz = document.querySelector('#modal-compromiso[data-open]');
      const r = await window.axe.run(raiz, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] } });
      return r.violations.filter(v => v.impact === 'serious' || v.impact === 'critical')
        .map(v => `${v.id}: ${v.nodes.map(n => n.html.slice(0, 90)).join(' | ')}`);
    });
  }

  /** Los controles a la vista cuya zona de toque queda bajo 44 px. */
  const zonasChicas = () => {
    const raiz = document.querySelector('#modal-compromiso[data-open]');
    const visible = (e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && !e.closest('[hidden]'); };
    const controles = [...raiz.querySelectorAll('.papel-teclado button, .papel button, .papel-teclado label:has(> input[type="radio"])')].filter(visible);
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
  };

  test('cada pantalla de la entidad, sin violaciones graves y con zonas de 44', async ({ page }) => {
    test.setTimeout(90_000);
    await sembrar(page, estadoBase({ cuentas: [CUENTA], compromisos: DEUDAS }));
    await page.goto('/#deudas');
    await expect(page.locator('.deuda-inv__fila[data-id="d1"]')).toBeVisible({ timeout: 10_000 });
    await page.locator('.deudas-agregar').click();
    const form = page.locator('#modal-compromiso[data-open] #form-compromiso');
    const malos = [];
    const revisar = async (pantalla) => {
      await page.waitForTimeout(300);
      for (const v of await violaciones(page)) malos.push(`${pantalla} axe ${v}`);
      for (const z of await page.evaluate(zonasChicas)) malos.push(`${pantalla} ${z}`);
    };
    await revisar('entidad');
    await form.locator('.deuda-entidad__op', { hasText: 'Davivienda' }).click();
    await expect(form.locator('[data-preguntas-t]')).toHaveText('¿Qué crédito es?');
    await revisar('credito');
    await form.locator('.papel-teclado .chip-cat', { hasText: 'Libre inversión' }).click();
    await expect(form.locator('[data-preguntas-t]')).toHaveText('¿Cuánto debes hoy?');
    await marcar(form, ['6', '000', '000']);
    await revisar('saldo');
    await form.locator('[data-preguntas-seguir]').click();
    await marcar(form, ['4', '0', '0', '000']);
    await form.locator('[data-preguntas-seguir]').click();
    await revisar('dia');
    await form.locator('[data-pregunta-on] [data-dia="28"]').click();
    await expect(form).toHaveAttribute('data-pregunta-actual', 'resumen');
    await revisar('papel');
    expect(malos).toEqual([]);
  });
});

test.describe('ADR 209 (GAS.20a): el papel crece y, si no cabe, se recoge', () => {
  test('a 320 x 568: la tira con la cifra y lo que falta; abierta, "Sigues en" la vuelve a recoger', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 568 });
    await sembrar(page, estadoBase({ cuentas: [CUENTA], compromisos: DEUDAS }));
    await page.goto('/#deudas');
    await expect(page.locator('.deuda-inv__fila[data-id="d1"]')).toBeVisible({ timeout: 10_000 });
    await page.locator('.deudas-puerta').nth(1).click();
    await page.locator('.deudas-agregar').click();
    const hoja = page.locator('#modal-compromiso[data-open]');
    const form = hoja.locator('#form-compromiso');
    const titulo = form.locator('[data-preguntas-t]');
    // Lo que se escribe en el papel no se recoge: el nombre va en su renglón.
    await expect(form).not.toHaveClass(/form-papel--tira/);
    await expect(form.locator('[data-papel-falta-linea]')).toHaveText('Falta quién es para ti, cuánto le debes y cómo le pagas');
    await form.locator('.papel #comp-descripcion').fill('Juan Diego');
    await form.locator('.papel #comp-descripcion').press('Enter');
    await expect(titulo).toHaveText('¿Quién es para ti?');
    // Dos columnas a 320: "Prestamista" cabe entero.
    expect(await form.locator('.deuda-tejas--quien').evaluate(el => getComputedStyle(el).gridTemplateColumns.split(' ').length)).toBe(2);
    await form.locator('.papel-teclado .chip-cat', { hasText: 'Amigo' }).click();
    await expect(titulo).toHaveText('¿Cuánto le debes?');
    await marcar(form, ['6', '0', '0', '000']);
    // El teclado no deja sitio al papel: la tira dice la cifra y lo que falta.
    const tira = form.locator('[data-papel-tira]');
    await expect(form).toHaveClass(/form-papel--tira/);
    await expect(tira).toBeVisible();
    await expect(tira.locator('[data-tira-t]')).toHaveText('$600.000');
    await expect(tira.locator('[data-tira-s]')).toHaveText('Falta cómo le pagas');
    await expect(form.locator('.papel')).toBeHidden();
    const tiraCaja = await tira.boundingBox();
    expect(Math.round(tiraCaja.height)).toBeLessThanOrEqual(70);
    // La hoja cabe y "Listo" se ve.
    const listo = await form.locator('[data-preguntas-seguir]').boundingBox();
    expect(listo.y + listo.height).toBeLessThanOrEqual(568);
    await tira.click();
    await expect(tira).toHaveAttribute('aria-expanded', 'true');
    await expect(form.locator('.papel')).toBeVisible();
    await expect(form.locator('#comp-papel-saldo .papel__monto')).toHaveText('$600.000');
    const sigues = form.locator('[data-papel-sigues]');
    await expect(sigues).toBeVisible();
    await expect(sigues.locator('[data-sigues-t]')).toHaveText('¿Cuánto le debes?');
    await expect(form.locator('#grupo-comp-saldo .kp')).toBeHidden();
    await sigues.locator('[data-sigues-b]').click();
    await expect(form).toHaveClass(/form-papel--tira/);
    await expect(form.locator('#grupo-comp-saldo .kp')).toBeVisible();
    await form.locator('[data-preguntas-seguir]').click();
    await expect(titulo).toHaveText('¿Cómo le vas a pagar?');
  });
});

test.describe('ADR 209 (GAS.20c): abonar a una deuda en papel', () => {
  test('la deuda, "Abonas" con las fichas, lo que falta después y "Sale de" con "Fecha" al final', async ({ page }) => {
    await sembrar(page, estadoBase({ cuentas: [CUENTA], compromisos: DEUDAS }));
    await page.goto('/#deudas');
    await expect(page.locator('.deuda-inv__fila[data-id="d1"]')).toBeVisible({ timeout: 10_000 });
    await page.evaluate(() => { const b = document.createElement('button'); b.dataset.action = 'abrir-abono'; b.dataset.id = 'd1'; document.body.appendChild(b); b.click(); b.remove(); });
    const hoja = page.locator('#modal-abono[data-open]');
    const form = hoja.locator('#form-abono');
    await expect(hoja.locator('.modal__title')).toHaveText('Abonar a una deuda');
    // El papel entero cabe a 393 x 873: la deuda, la cifra con la cuota y lo que falta después.
    await expect(form).not.toHaveClass(/form-papel--tira/);
    await expect(form.locator('.papel .factura__tipo')).toHaveText('Abono');
    await expect(form.locator('.papel__quien')).toContainText('Libre inversión');
    await expect(form.locator('.papel__quien')).toContainText('Davivienda');
    await expect(form.locator('#abono-papel-monto')).toHaveClass(/papel__l--on/);
    await expect(form.locator('#abono-papel-monto .papel__monto')).toHaveText('$400.000');
    await expect(form.locator('#abono-papel-faltan')).toContainText('Después te faltan');
    await expect(form.locator('#abono-papel-faltan')).toContainText('$5.600.000');
    // "Sale de" y "Fecha" ya vienen puestos: van al final.
    await expect(form.locator('#abono-papel-cuenta')).toBeHidden();
    await expect(form.locator('[data-preguntas-t]')).toHaveText('¿Cuánto abonas?');
    const fichas = form.locator('[data-pregunta-on] .papel-fichas .atajo-monto');
    await expect(fichas).toHaveText([/La cuota\s*\$400\.000/, /Toda la deuda\s*\$6\.000\.000/]);
    await fichas.nth(1).click();
    await expect(form.locator('#abono-papel-monto .papel__monto')).toHaveText('$6.000.000');
    await expect(form.locator('#abono-papel-faltan')).toContainText('Saldas la deuda');
    await form.locator('[data-preguntas-seguir]').click();

    // El papel completo: la cuenta no alcanza y lo dice en ámbar; el remate dice la cifra.
    await expect(form).toHaveAttribute('data-pregunta-actual', 'resumen');
    await expect(form.locator('#abono-papel-cuenta')).toContainText('Nequi');
    await expect(form.locator('#abono-papel-cuenta')).toContainText('Tiene $900.000, faltan $5.100.000');
    await expect(form.locator('#abono-papel-cuenta')).toHaveClass(/papel__fila--alerta/);
    await expect(form.locator('#abono-papel-fecha')).toContainText('Hoy');
    await expect(form.locator('.papel__mas-t')).toHaveText(['NotaAlgo que quieras recordar']);
    await expect(form.locator('button[type="submit"]')).toHaveText('Abonar $6.000.000');

    // Tocar la cifra vuelve a su teclado; la cuota cabe en la cuenta.
    await form.locator('#abono-papel-monto').click();
    await form.locator('[data-pregunta-on] .papel-fichas .atajo-monto').first().click();
    await form.locator('[data-preguntas-seguir]').click();
    await expect(form.locator('#abono-papel-cuenta')).toContainText('Te quedan $500.000');
    await expect(form.locator('#abono-papel-cuenta')).not.toHaveClass(/papel__fila--alerta/);
    // Tocar "Sale de" abre las cuentas, abiertas.
    await form.locator('#abono-papel-cuenta').click();
    await expect(form.locator('[data-preguntas-t]')).toHaveText('¿De qué cuenta sale?');
    await expect(form.locator('[data-pregunta-on] .cuenta-sel__row')).toHaveCount(1);
    await form.locator('[data-pregunta-on] .cuenta-sel__row').first().click();
    await expect(form).toHaveAttribute('data-pregunta-actual', 'resumen');
    await form.locator('button[type="submit"]').click();
    await expect(page.locator('#modal-abono[data-open]')).toHaveCount(0);
    await expect.poll(async () => (await leerEstado(page)).compromisos?.find(c => c.id === 'd1')?.saldoTotal).toBe(5_600_000);
    const estado = await leerEstado(page);
    expect(estado.gastos.at(-1)).toMatchObject({ compromisoId: 'd1', monto: 400_000, cuentaId: 'c1' });
  });
});
