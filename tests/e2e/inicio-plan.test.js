/**
 * inicio-plan.test.js - "Ver opciones" cuando el dinero no alcanza
 * (INI.9b, ADR 270 D8), y cuándo no falta porque llega un ingreso antes (ADR 302).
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
    await page.locator('#panel-falta [data-action="inicio-opciones"]').click();
    const hoja = page.locator('#modal-inicio-plan[data-open]');
    await expect(hoja).toBeVisible();
    await expect(hoja).toContainText('Arriendo');
    const opcion = hoja.locator('.ini-opcion:has(input)').first();
    await opcion.click();
    await hoja.locator('.ini-boton--dinero').click();

    await expect(page.locator('#panel-falta .ini-plan')).toBeVisible();
    await expect.poll(async () => (await leerEstado(page)).config.planPagos).toBeTruthy();
    await page.reload();
    await expect(page.locator('#panel-falta .ini-plan')).toBeVisible();
  });
});

test.describe('ADR 302: lo que falta cuenta el ingreso que llega antes del pago', () => {
  const abrir = async (page, nivel, { diaPago, monto = 900_000 }) => {
    await page.clock.setFixedTime(new Date('2026-12-22T10:00:00-05:00'));
    await sembrarSiVacio(page, estadoBase({
      perfil: { nombre: 'Laura' }, config: { nivel },
      cuentas: [{ id: 'c1', nombre: 'Nequi', banco: 'Nequi', tipo: 'Nequi', saldo: 200_000, activa: true }],
      ingresos: [{ id: 'i1', descripcion: 'Sueldo', categoria: 'Salario', monto, frecuencia: 'Mensual', diaPago, activo: true }],
      compromisos: [{ id: 'k1', tipo: 'fijo', descripcion: 'Arriendo', monto: 500_000, frecuencia: 'Mensual', diaPago: 28, activo: true, fechaCreacion: '2026-12-01T00:00:00.000Z' }],
    }));
    await page.goto('/');
    await page.waitForSelector('#sec-dash.active');
    // Lo que falta va en la portada, junto al dinero (ADR 301 D3).
    return page.locator('#panel-falta');
  };

  for (const nivel of ['principiante', 'intermedio', 'avanzado']) {
    test(`en ${nivel}, si llega antes no hay alerta, y la portada dice con qué alcanza`, async ({ page }) => {
      const falta = await abrir(page, nivel, { diaPago: 25 });
      await expect(falta.locator('button')).toHaveCount(0);
      await expect(page.locator('#hero-saldo-label')).toHaveText('En total tienes');
      await expect(page.locator('#saldo-total')).toHaveText('$200.000');
      await expect(falta).toContainText(/Lo necesitas todo para tus pagos hasta el\s31\./);
      await expect(falta).toContainText(/Te alcanza cuando llegue tu ingreso del\s25\./);
      await expect(page.locator('#panel-atencion-hoy .gru-franja')).toHaveText(/^Vence en \d días$/);
      await expect(page.locator('#panel-atencion-hoy .gru-cosa__que')).toHaveText('Arriendo');
      // Lo que llega no se promete como dinero para gastar.
      await expect(page.locator('#sec-dash')).not.toContainText('Puedes gastar');
    });

    test(`en ${nivel}, si llega después sí falta, y la hoja dice lo mismo`, async ({ page }) => {
      const falta = await abrir(page, nivel, { diaPago: 30 });
      await expect(page.locator('#hero-saldo-label')).toHaveText('Te faltan');
      await expect(page.locator('#saldo-total')).toHaveText('$300.000');
      await expect(falta).toContainText('Para tus pagos hasta el 29');
      await falta.locator('[data-action="inicio-opciones"]').click();
      const hoja = page.locator('#modal-inicio-plan[data-open]');
      await expect(hoja).toContainText('Te faltan $300.000');
      await expect(hoja).toContainText('Para tus pagos hasta el 29');
      await expect(hoja).toContainText('Esperar otro ingreso');
    });
  }

  test('si llega antes y no alcanza, falta menos', async ({ page }) => {
    const falta = await abrir(page, 'principiante', { diaPago: 25, monto: 100_000 });
    await expect(page.locator('#hero-saldo-label')).toHaveText('Te faltan');
    await expect(page.locator('#saldo-total')).toHaveText('$200.000');
    await expect(falta).toContainText(/Para tus pagos hasta el\s31, contando lo que te llega antes\./);
  });
});
