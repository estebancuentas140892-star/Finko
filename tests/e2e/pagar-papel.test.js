/**
 * pagar-papel.test.js - pagar en papel (GAS.20f, ADR 209 D12).
 *
 * A 390 px: marcar pagado un fijo abre su papel ("Pagar Arriendo"): el fijo
 * con su mes, "Pagas" y "Sale de" con lo que le queda a la cuenta; abajo,
 * "¿Desde qué cuenta pagas?" con cómo queda cada una. Marcar otra cuenta la
 * dice en el papel; la que no alcanza, en ámbar. A 320 px nada se sale.
 * "Pagar varios" (el lote) se prueba en `inicio-rediseno.test.js`.
 */

import { test, expect } from '@playwright/test';
import { sembrar, estadoBase } from './helpers/estado.js';
import { abrirFichaDelFijo } from './helpers/registrar.js';

const CREADA = '2025-01-01T00:00:00.000Z';
const CUENTAS = [
  { id: 'c1', nombre: 'Bancolombia Ahorros', banco: 'Bancolombia', tipo: 'Ahorros', saldo: 2_870_000, activa: true, fechaCreacion: CREADA },
  { id: 'c2', nombre: 'Nequi', banco: 'Nequi', tipo: 'Nequi', saldo: 342_500, activa: true, fechaCreacion: CREADA },
  { id: 'c3', nombre: 'Efectivo', banco: '', tipo: 'Efectivo', saldo: 95_000, activa: true, fechaCreacion: CREADA },
];
const ARRIENDO = {
  id: 'f1', tipo: 'fijo', descripcion: 'Arriendo', categoria: 'Arriendo', monto: 1_350_000, frecuencia: 'Mensual', diaPago: 28,
  activo: true, fechaCreacion: CREADA, debitoAutomatico: false, cuentaDebitoId: null,
};

async function abrirPago(page) {
  await page.clock.setFixedTime(new Date('2026-11-18T10:00:00'));
  await sembrar(page, estadoBase({ cuentas: CUENTAS, compromisos: [ARRIENDO] }));
  await page.goto('/#compromisos');
  await page.waitForSelector('#sec-compromisos.active', { timeout: 10_000 });
  await abrirFichaDelFijo(page, 'f1');
  await page.locator('#modal-detalle-fila [data-target-action="agenda-marcar-pagado-fijo"]').click();
  const hoja = page.locator('.modal--pago-papel');
  await expect(hoja).toBeVisible();
  return hoja;
}

test.describe('GAS.20f - pagar un fijo en papel (ADR 209 D12)', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true });

  test('el papel del pago, cómo queda cada cuenta y "Pagar $1.350.000"', async ({ page }) => {
    const hoja = await abrirPago(page);
    await expect(hoja.locator('#cuenta-pref-title')).toHaveText('Pagar Arriendo');
    const papel = hoja.locator('.papel');
    await expect(papel.locator('.factura__tipo')).toHaveText('Pago');
    await expect(papel.locator('.papel__quien .papel__v')).toHaveText(['Arriendo', 'Gasto fijo de noviembre']);
    await expect(papel.locator('.papel__cifra .papel__k-cifra')).toHaveText('Pagas');
    await expect(papel.locator('.papel__cifra .papel__monto')).toHaveText('$1.350.000');
    const sale = papel.locator('[data-role="papel-sale"]');
    await expect(sale.locator('.papel__v-fila')).toHaveText('Bancolombia');
    await expect(sale.locator('.papel__sub')).toHaveText('Te quedan $1.520.000');

    await expect(hoja.locator('#cuenta-pref-pregunta')).toHaveText('¿Desde qué cuenta pagas?');
    await expect(hoja.locator('.cuenta-pago__nombre')).toHaveText(['Bancolombia Ahorros', 'Nequi Depósito de bajo monto', 'Efectivo']);
    await expect(hoja.locator('.cuenta-pago__sub')).toHaveText(['Te quedan $1.520.000', 'No alcanza: tiene $342.500', 'No alcanza: tiene $95.000']);
    await expect(hoja.locator('.cuenta-pago__sub--alerta')).toHaveCount(2);
    const pagar = hoja.locator('[data-role="confirmar"]');
    await expect(pagar).toHaveText('Pagar $1.350.000');

    // Marcar Nequi: el papel la dice, en ámbar, y el botón ofrece completar.
    await hoja.locator('.cuenta-pago__opcion').nth(1).click();
    await expect(sale.locator('.papel__v-fila')).toHaveText('Nequi');
    await expect(sale.locator('.papel__sub')).toHaveText('Tiene $342.500, faltan $1.007.500');
    await expect(sale).toHaveClass(/papel__fila--alerta/);
    await expect(pagar).toHaveText('Completar con otra cuenta');

    // Volver a Bancolombia y pagar: sale de ahí.
    await hoja.locator('.cuenta-pago__opcion').nth(0).click();
    await expect(sale).not.toHaveClass(/papel__fila--alerta/);
    await pagar.click();
    await expect(hoja).toHaveCount(0);
    await expect.poll(() => page.evaluate(async () => {
      const { S } = await import('/modules/core/state.js');
      return S.cuentas.find(c => c.id === 'c1').saldo;
    })).toBe(1_520_000);
  });

  test('a 320 px el papel y las cuentas caben a lo ancho y el botón se alcanza', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 568 });
    const hoja = await abrirPago(page);
    const medidas = await hoja.evaluate((h) => ({
      sobra: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      sobraHoja: h.scrollWidth - h.clientWidth,
      boton: Math.round(h.querySelector('[data-role="confirmar"]').getBoundingClientRect().height),
    }));
    expect(medidas).toEqual({ sobra: 0, sobraHoja: 0, boton: 48 });
    await hoja.locator('[data-role="confirmar"]').scrollIntoViewIfNeeded();
    await expect(hoja.locator('[data-role="confirmar"]')).toBeInViewport();
  });
});
