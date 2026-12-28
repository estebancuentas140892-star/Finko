/**
 * Abre la ficha de una cuenta o tarjeta de Mis cuentas en el teléfono (ADR 370):
 * si su tarjeta está cerrada, un toque la abre y otro lleva a la ficha.
 */
export async function abrirFicha(page, id) {
  const boton = page.locator(`#sec-tesoreria .cuenta-card[data-id="${id}"] .list-item__detalle`);
  await boton.waitFor({ timeout: 10_000 });
  if (await boton.getAttribute('data-action') === 'cuenta-abrir') await boton.click();
  await boton.click();
}
