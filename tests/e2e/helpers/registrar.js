/**
 * helpers/registrar.js - llegar a las hojas de Registrar desde un test.
 *
 * Desde el ADR 275, en el teléfono el botón central abre "¿Qué anotamos?".
 * La hoja de tejas y las hojas de voz, escáner y mensaje siguen siendo las
 * del computador. Muchos tests las recorren con medidas de teléfono, porque
 * también son las de una ventana angosta: se abren con el ancho del
 * computador y enseguida vuelven al ancho del test.
 */

import { expect } from '@playwright/test';

/**
 * Abre la hoja de tejas y, si se pide, toca una.
 * @param {import('@playwright/test').Page} page
 * @param {string} [teja] El `data-kind` de la teja: 'gasto', 'escanear'...
 */
export async function abrirHojaDelComputador(page, teja = '') {
  const antes = page.viewportSize();
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.evaluate(() => {
    const b = document.createElement('button');
    b.dataset.action = 'registrar-abrir-hoja';
    document.body.appendChild(b);
    b.click();
    b.remove();
  });
  await expect(page.locator('#modal-registrar[data-open]')).toHaveCount(1);
  if (teja) {
    await page.click(`.registrar__tile[data-kind="${teja}"]`);
    await expect(page.locator('#modal-registrar[data-open]')).toHaveCount(0);
  }
  await page.setViewportSize(antes);
}

/**
 * Desde #fijos en el teléfono, abre un fijo y su ficha completa: las pausas
 * con fechas, saltar un pago, lo que se copia y editar (ADR 277 D4).
 * @param {import('@playwright/test').Page} page
 * @param {string} [id] Sin él, el primero de la lista.
 */
export async function abrirFichaDelFijo(page, id = '') {
  await page.locator(`#sec-compromisos [data-action="fijo-ver"]${id ? `[data-id="${id}"]` : ''}`).first().click({ timeout: 10_000 });
  await page.locator('#modal-fijo [data-hoja="corregir"]').first().click();
  await page.locator('#fijo-mini [data-action="fijo-datos"]').click();
  await expect(page.locator('#modal-detalle-fila[data-open]')).toHaveCount(1);
}

/**
 * Desde #deudas en el teléfono, abre una deuda y su ficha completa: el cupo,
 * los avances, sus pagos y editar todo (ADR 283).
 * @param {import('@playwright/test').Page} page
 * @param {string} id
 */
export async function abrirFichaDeLaDeuda(page, id) {
  await page.locator(`.deu-lista [data-id="${id}"]`).click({ timeout: 10_000 });
  await page.locator('#modal-deuda[data-open] [data-hoja="corregir"]').click();
  await page.locator('#deuda-mini [data-action="deuda-datos"]').click();
  await expect(page.locator('#modal-detalle-fila[data-open]')).toHaveCount(1);
}

/** Desde #deudas en el teléfono, "Agregar una deuda" y con quién es. */
export async function agregarDeuda(page, tipo = 'deuda-entidad') {
  await page.locator('#lista-compromisos [data-action="deuda-agregar"]:not([data-quien])').click({ timeout: 10_000 });
  await page.locator('#modal-compromiso[data-open] .deuda-con__op').nth(tipo === 'deuda-entidad' ? 0 : 1).click();
}

/**
 * Hace una acción de Finko como si se tocara su botón. Desde el ADR 288 el +
 * del teléfono ya no abre los formularios de cada sección, que siguen siendo
 * los del computador y los de "Agregar".
 * @param {import('@playwright/test').Page} page
 * @param {string} accion
 * @param {Record<string, string>} [datos] Los `data-` del botón.
 */
export async function hacer(page, accion, datos = {}) {
  await page.waitForSelector('.section.active', { timeout: 10_000 });
  await page.evaluate(([a, d]) => {
    const b = document.createElement('button');
    Object.assign(b.dataset, { action: a }, d);
    document.body.appendChild(b);
    b.click();
    b.remove();
  }, [accion, datos]);
}

/**
 * Toca el + y llega a la caja donde se cuenta con palabras. En Inicio y en
 * Día a día está detrás de "Mensaje" (ADR 324); en las demás, a la vista.
 * @param {import('@playwright/test').Page} page
 */
export async function abrirLaCaja(page) {
  await page.locator('.nav-item--registrar').click();
  await expect(page.locator(':is(#modal-anotar, #modal-mano)[data-open]')).toHaveCount(1);
  if (await page.locator('#modal-mano[data-open]').count()) {
    await escogerQue(page);
    await page.click('[data-action="apunte-mensaje"]');
  }
  await expect(page.locator('#modal-anotar[data-open]')).toHaveCount(1);
}

/**
 * Con el + recién tocado (ADR 381 D13): qué se anota y "A mano". Donde el +
 * no pregunta qué es (Día a día), va directo a cómo.
 * @param {import('@playwright/test').Page} page
 * @param {string} [tipo] 'gasto', 'ingreso', 'presto', 'transferir' o 'retiro'.
 */
export async function llenarAMano(page, tipo = 'gasto') {
  await escogerQue(page, tipo);
  await page.click('.ent [data-action="apunte-escribir"]');
}

/** Solo qué se anota: queda en cómo contarlo. */
export async function escogerQue(page, tipo = 'gasto') {
  await expect(page.locator('#modal-mano[data-open] .ent')).toHaveCount(1);
  if (await page.locator('#modal-mano[data-pantalla="que"]').count()) await page.click(tipo === 'retiro' ? '.ent [data-retiro]' : `.ent [data-tipo="${tipo}"]:not([data-retiro])`);
}

/** Atrás hasta cómo contarlo: en un gasto, pregunta por pregunta. */
export async function aComo(page) {
  await aLaPregunta(page, 0);
  await page.click('#mano-atras');
}

/** Desde el formulario, atrás hasta "¿Qué quieres anotar?" y otra cosa. */
export async function cambiarQue(page, tipo) {
  await aComo(page);
  await page.click('.ent [data-action="mano-atras"]');
  await llenarAMano(page, tipo);
}

const _enPreguntas = page => page.locator('#modal-mano[data-pantalla="preguntas"]').count();

/** A una de las tres preguntas de un gasto (ADR 381): 0 cuánto, 1 en qué, 2 con qué. En los demás formularios no hace nada. */
export async function aLaPregunta(page, paso) {
  await expect(page.locator('#modal-mano[data-open] :is(.preg, #mano-monto)').first()).toBeVisible();
  if (await _enPreguntas(page) && !(await page.locator(`.preg [data-paso="${paso}"][aria-current]`).count())) await page.click(`.preg [data-paso="${paso}"]`);
}

/** Escribe en qué fue y sale del campo, como al cerrar el teclado del celular. */
export async function nombrar(page, texto) {
  await aLaPregunta(page, 1);
  await page.fill('#mano-nombre', texto);
  await page.locator('#mano-nombre').blur();
}

/** El valor y, si se pide, el nombre que se ven. */
export async function esperar(page, valor, nombre) {
  await aLaPregunta(page, 0);
  await expect(page.locator('#mano-monto')).toHaveValue(valor);
  if (nombre === undefined) return;
  await aLaPregunta(page, 1);
  await expect(page.locator('#mano-nombre')).toHaveValue(nombre);
}

/** El botón de abajo. Un gasto se aprueba en la última pregunta. */
export async function guardarAMano(page) {
  if (await _enPreguntas(page) && !(await page.locator('.preg__una:last-child[aria-current]').count())) await page.click('.preg__una:last-child');
  await escogerCuenta(page);
  await page.click('#mano-pie [data-action="mano-guardar"]');
}

/** En la última pregunta, con varias cuentas no viene ninguna puesta (ADR 381 D2): sin decir cuál, la primera. */
export async function escogerCuenta(page, id = '') {
  if (!await _enPreguntas(page)) return;
  const cuentas = page.locator('.preg-panel [data-campo="cuentaId"]');
  if (id) await page.click(`.preg-panel [data-campo="cuentaId"][data-valor="${id}"]`);
  else if (await cuentas.count() && !(await page.locator('.preg-panel [data-campo="cuentaId"][aria-pressed="true"]').count())) await cuentas.first().click();
}

/** De la factura de un gasto, recién tocado, a su recibo, donde se corrige. */
export const aCorregir = page => page.click('#modal-factura[data-open] [data-action="factura-corregir"]');

/** Lo que dice la factura que sale al guardar un gasto; después se cierra. */
export async function cerrarFactura(page, ...textos) {
  const factura = page.locator('#modal-factura[data-open]');
  await expect(factura).toHaveCount(1);
  for (const t of textos) await expect(factura).toContainText(t);
  await factura.locator('[data-action="modal-close"]').click();
  await expect(factura).toHaveCount(0);
}
