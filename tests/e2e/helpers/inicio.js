/**
 * helpers/inicio.js - los grupos de Inicio en el teléfono (ADR 309): Urgente,
 * Pendientes y Consejos, con una sola cosa a la vista. En Avanzado, la lista
 * del grupo abierto.
 */

const PANEL = '#panel-atencion-hoy';

/** @param {import('@playwright/test').Page} page @param {'urgente'|'pendientes'|'consejos'} id */
export const ficha = (page, id) => page.locator(`${PANEL} .gru-ficha[data-grupo="${id}"]`);

/** Cuántas cosas dice cada cuadro, en su orden: `[['urgente', 1], ['pendientes', 3]]`. */
export const cuantas = page => page.locator(`${PANEL} .gru-ficha`).evaluateAll(els => els.map(e => [e.dataset.grupo, Number(e.querySelector('.gru-ficha__cuantas').textContent)]));

/** La que está a la vista: la tarjeta o, en Avanzado, las filas. Con `clave`, solo esa. */
export const cosa = (page, clave) => page.locator(`${PANEL} :is(article, li)[data-clave${clave ? `^="${clave}"` : ''}]`);

/** Abre "Ver todos" de un grupo, que sale cuando tiene más de una cosa. */
export async function verTodos(page, id) {
  await ficha(page, id).click();
  await page.locator(`${PANEL} [data-action="resolver-todos"]`).click();
  return page.locator('#modal-resolver[data-open]');
}
