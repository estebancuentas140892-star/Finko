/**
 * inicio-plan.test.js - "Ver opciones" cuando el dinero no alcanza
 * (INI.9b, ADR 270 D8).
 */

import { test, expect } from '@playwright/test';
import { estadoBase, leerEstado, sembrarSiVacio } from './helpers/estado.js';

test.use({ viewport: { width: 393, height: 852 }, hasTouch: true });

test.describe('ADR 270 D8: ver opciones para pagar', () => {
  test.beforeEach(async ({ page }) => {
    await page.clock.setFixedTime(new Date('2026-12-22T10:00:00-05:00'));
    await sembrarSiVacio(page, estadoBase({
      perfil: { nombre: 'Laura' },
      config: { nivel: 'principiante' },
      cuentas: [{ id: 'c1', nombre: 'Nequi', banco: 'Nequi', tipo: 'Nequi', saldo: 200_000, activa: true }],
      compromisos: [{ id: 'k1', tipo: 'fijo', descripcion: 'Arriendo', monto: 500_000, frecuencia: 'Mensual', diaPago: 26, activo: true, fechaCreacion: '2026-10-01T00:00:00.000Z' }],
    }));
    await page.goto('/');
    await page.waitForSelector('#sec-dash.active');
  });

  test('elegir una opción guarda el plan, y Inicio lo dice hasta cambiarlo', async ({ page }) => {
    await page.locator('#panel-fondo-aparte [data-action="inicio-opciones"]').click();
    const hoja = page.locator('#modal-inicio-plan[data-open]');
    await expect(hoja).toBeVisible();
    await expect(hoja).toContainText('Arriendo');
    const opcion = hoja.locator('.ini-opcion:has(input)').first();
    await opcion.click();
    await hoja.locator('.ini-boton--dinero').click();

    await expect(page.locator('#panel-fondo-aparte .ini-plan')).toBeVisible();
    await expect.poll(async () => (await leerEstado(page)).config.planPagos).toBeTruthy();
    await page.reload();
    await expect(page.locator('#panel-fondo-aparte .ini-plan')).toBeVisible();
  });
});
