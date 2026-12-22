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
