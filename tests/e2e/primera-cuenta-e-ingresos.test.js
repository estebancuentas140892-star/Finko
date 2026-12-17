/**
 * primera-cuenta-e-ingresos.test.js - Etapa 2 (MEJ.2, ADR 227): primera
 * cuenta e ingresos.
 *
 * Lo que los unitarios no cubren:
 * - D1: en el teléfono, el "+" de Mis cuentas abre "Agregar" con "Dinero
 *   que entra"; cada fila cierra la hoja y abre su formulario de siempre.
 * - D2: el botón central dice lo que abre.
 */

import { test, expect } from '@playwright/test';
import { sembrar, estadoBase } from './helpers/estado.js';

const CREADA = '2026-01-01T00:00:00.000Z';
const CUENTA = { id: 'c1', nombre: 'Bancolombia Ahorros', banco: 'Bancolombia', tipo: 'Ahorros', saldo: 2_400_000, activa: true, fechaCreacion: CREADA };

test.describe('ADR 227 D1: el "+" de Mis cuentas también agrega ingresos', () => {
  test.use({ viewport: { width: 393, height: 873 }, hasTouch: true });

  for (const [fila, modal] of [['Un ingreso', '#modal-ingreso-puntual'], ['Un ingreso que se repite', '#modal-ingreso']]) {
    test(`"${fila}" cierra la hoja y abre su formulario`, async ({ page }) => {
      await sembrar(page, estadoBase({ cuentas: [CUENTA] }));
      await page.goto('/#tesoreria');
      await expect(page.locator('#sec-tesoreria.active')).toBeVisible({ timeout: 10_000 });

      const mas = page.locator('#sec-tesoreria > .section__header > .btn-primary');
      await expect(mas).toHaveAttribute('aria-label', 'Agregar una cuenta o un ingreso');
      await expect(page.locator('.nav-item--registrar')).toHaveAttribute('aria-label', 'Agregar una cuenta o un ingreso');
      await mas.click();

      const hoja = page.locator('#modal-agregar-cuenta[data-open]');
      await expect(hoja.locator('#agregar-entra')).toHaveText('Dinero que entra');
      await hoja.locator('.agregar-cuenta__titulo').getByText(fila, { exact: true }).click();

      await expect(page.locator('#modal-agregar-cuenta[data-open]')).toHaveCount(0);
      await expect(page.locator(`${modal}[data-open]`)).toBeVisible();
    });
  }
});

test.describe('ADR 227 D1: nada se sale a 320 px con la letra al 130 %', () => {
  test.use({ viewport: { width: 320, height: 640 }, hasTouch: true });

  test('la hoja "Agregar" con ingresos cabe sin desplazamiento de lado', async ({ page }) => {
    await sembrar(page, estadoBase({ cuentas: [CUENTA] }));
    await page.addInitScript(() => {
      document.addEventListener('DOMContentLoaded', () => { document.documentElement.style.fontSize = '20.8px'; });
    });
    await page.goto('/#tesoreria');
    await expect(page.locator('#sec-tesoreria.active')).toBeVisible({ timeout: 10_000 });
    await page.locator('#sec-tesoreria > .section__header > .btn-primary').click();
    const hoja = page.locator('#modal-agregar-cuenta[data-open]');
    await expect(hoja.locator('#agregar-entra')).toBeVisible();
    const sobra = await hoja.locator('.modal__body').evaluate(el => el.scrollWidth - el.clientWidth);
    expect(sobra).toBeLessThanOrEqual(0);
  });
});
