/**
 * etapas-fijo.test.js - ETP.1 (ADR 236): pausar, saltar un pago, reactivar y
 * el último pago de un gasto fijo, desde su ficha en el teléfono.
 */

import { test, expect } from '@playwright/test';
import { sembrar, estadoBase } from './helpers/estado.js';

const hoy = new Date();
const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const HOY = iso(hoy);
const fijo = { id: 'f1', tipo: 'fijo', descripcion: 'Transporte escolar', categoria: 'Transporte', monto: 300_000, frecuencia: 'Mensual', diaPago: 28, activo: true, fechaCreacion: HOY };

const fijoGuardado = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('fk_v1')).compromisos.find(c => c.id === 'f1'));

test.describe('Gastos fijos por etapas (ETP.1, ADR 236)', () => {
  test.use({ viewport: { width: 393, height: 740 } });

  test('pausar hasta reactivarlo lo pasa a "En pausa"; reactivar lo devuelve', async ({ page }) => {
    await sembrar(page, estadoBase({ compromisos: [fijo] }));
    await page.goto('/#fijos');
    await page.locator('.deuda-card--fila [data-action="compromiso-detalle"]').first().click({ timeout: 10_000 });
    const ficha = page.locator('.ficha-fijo__etapas');
    await expect(ficha.locator('.ficha-fijo__etapas-estado')).toHaveText('Se paga sin pausas.');
    await ficha.locator('[data-action="fijo-etapas-mas"]').click();
    await expect(ficha.locator('#fijo-pausa-desde')).toHaveValue(HOY);
    await ficha.locator('[data-action="fijo-pausar"]').click();
    await expect(ficha.locator('.ficha-fijo__etapas-estado')).toHaveText('En pausa hasta que lo reactives.');
    await expect(page.locator('.ficha-fijo__registrar')).toHaveCount(0);
    await expect.poll(async () => (await fijoGuardado(page)).pausas).toEqual([{ desde: HOY, hasta: null }]);

    await page.keyboard.press('Escape');
    await expect(page.locator('#porpagar-pausa')).toHaveText('En pausa');

    await page.locator('.deuda-card--fila [data-action="compromiso-detalle"]').first().click();
    await page.locator('[data-action="fijo-reactivar"]').click();
    await expect(page.locator('.ficha-fijo__etapas-estado')).toHaveText('Se paga sin pausas.');
    await expect.poll(async () => (await fijoGuardado(page)).pausas).toEqual([]);
  });

  test('saltar el próximo pago y deshacerlo', async ({ page }) => {
    await sembrar(page, estadoBase({ compromisos: [fijo] }));
    await page.goto('/#fijos');
    await page.locator('.deuda-card--fila [data-action="compromiso-detalle"]').first().click({ timeout: 10_000 });
    const saltar = page.locator('[data-action="fijo-saltar"]');
    const fecha = await saltar.getAttribute('data-fecha');
    await saltar.click();
    await expect.poll(async () => (await fijoGuardado(page)).pausas).toEqual([{ desde: fecha, hasta: fecha }]);
    await page.locator('.fk-toast__accion', { hasText: 'Deshacer' }).click();
    await expect.poll(async () => (await fijoGuardado(page)).pausas).toEqual([]);
  });
});
