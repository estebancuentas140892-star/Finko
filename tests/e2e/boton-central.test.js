/**
 * boton-central.test.js - el "+" del teléfono es el mismo en toda la app (ADR
 * 288, que supera al 148): abre "¿Qué anotamos?" y pone primero lo del lugar.
 */

import { test, expect } from '@playwright/test';
import { sembrar, estadoBase } from './helpers/estado.js';

test.use({ viewport: { width: 390, height: 844 } });

const CUENTA = { id: 'c1', nombre: 'Nequi', banco: 'Nequi', tipo: 'Nequi', saldo: 500000, activa: true, fechaCreacion: '2026-07-01T00:00:00.000Z' };

const LUGARES = [
  ['dash', 'Gasto', 'Algo que pagaste'], ['gast', 'Gasto', 'Algo que pagaste'], ['movimientos', 'Gasto', 'Algo que pagaste'], ['agenda', 'Gasto', 'Algo que pagaste'],
  ['analisis', 'Gasto', 'Algo que pagaste'], ['config', 'Gasto', 'Algo que pagaste'],
  ['fijos', 'Pago fijo', 'Estás en Fijos'], ['deudas', 'Deuda', 'Estás en Deudas'], ['presupuesto', 'Límite', 'Estás en Límites'], ['fondo', 'Fondo', 'Estás en Fondo'],
  ['apartados', 'Reserva', 'Estás en Reservas'], ['metas', 'Meta', 'Estás en Metas'], ['inversion', 'Inversión', 'Estás en Inversión'],
  ['personales', 'Me deben', 'Estás en Me deben'], ['tesoreria', 'Cuenta', 'Estás en Mis cuentas'],
];

for (const [hash, nombre, donde] of LUGARES) {
  test(`en #${hash} abre "¿Qué anotamos?" y sugiere ${nombre}`, async ({ page }) => {
    await sembrar(page, estadoBase({ cuentas: [CUENTA] }));
    await page.goto(`/#${hash}`);
    await page.waitForSelector(`#sec-${['fijos', 'deudas'].includes(hash) ? 'compromisos' : hash}.active`, { timeout: 10_000 });
    const central = page.locator('.nav-item--registrar');
    await expect(central).toHaveAttribute('aria-label', 'Registrar: gasto, ingreso, pago o ahorro');
    await central.click();
    await expect(page.locator('.modal-overlay[data-open]')).toHaveCount(1);
    await expect(page.locator('#anotar-titulo')).toHaveText('¿Qué anotamos?');
    await expect(page.locator('.mano-sugerido b')).toHaveText(nombre);
    await expect(page.locator('.mano-sugerido')).toContainText(donde);
    await page.click('.mano-sugerido');
    await expect(page.locator('#modal-mano[data-open] #mano-titulo')).toHaveText(nombre);
    await expect(page.locator('.modal-overlay[data-open]')).toHaveCount(1);
  });
}
