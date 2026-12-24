/**
 * helpers/lote.js - abrir "Pagos para hoy", el lote de pagos, desde Inicio.
 *
 * Desde el ADR 284, en el teléfono el lote se ofrece al pie de "Ver todos",
 * que solo sale con más de tres pendientes. Los tests del lote no dependen de
 * cuántos haya: llaman la misma acción.
 */

/** @param {import('@playwright/test').Page} page */
export const abrirLote = page => page.evaluate(() => {
  const b = document.createElement('button');
  b.dataset.action = 'inicio-pagar-lote';
  document.body.appendChild(b);
  b.click();
  b.remove();
});
