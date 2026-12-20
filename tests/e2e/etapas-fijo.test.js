/**
 * etapas-fijo.test.js - ETP.1 (ADR 236) y PAU.1 (ADR 252): pausar en un
 * toque, reanudar, "Ya no lo pago", saltar un pago y las fechas plegadas de
 * un gasto fijo, desde su ficha en el teléfono.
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

  test('PAU.1: Pausar en un toque lo pasa a "En pausa"; Reanudar desde la fila lo devuelve', async ({ page }) => {
    await sembrar(page, estadoBase({ compromisos: [fijo] }));
    await page.goto('/#fijos');
    await page.locator('.deuda-card--fila [data-action="compromiso-detalle"]').first().click({ timeout: 10_000 });
    const ficha = page.locator('.ficha-fijo__etapas');
    await expect(ficha.locator('.ficha-fijo__etapas-t')).toHaveText('¿Lo dejas de pagar un tiempo?');
    // Sin fechas a la vista: están plegadas.
    await expect(ficha.locator('#fijo-pausa-desde')).toBeHidden();
    await ficha.locator('[data-action="fijo-pausar-ya"]').click();
    await expect(ficha.locator('.ficha-fijo__etapas-estado')).toHaveText('En pausa hasta que lo reanudes. No vence, no te avisa y no suma en tus gastos del mes.');
    await expect(ficha.locator('[data-action="fijo-reactivar"]')).toHaveText('Reanudar');
    await expect(page.locator('.ficha-fijo__registrar')).toHaveCount(0);
    await expect.poll(async () => (await fijoGuardado(page)).pausas).toEqual([{ desde: HOY, hasta: null }]);

    await page.keyboard.press('Escape');
    await expect(page.locator('#porpagar-pausa')).toHaveText('En pausa');
    await page.locator('.deuda-card--pausa [data-action="fijo-reactivar"]').click();
    await expect.poll(async () => (await fijoGuardado(page)).pausas).toEqual([]);
    await expect(page.locator('#porpagar-pausa')).toHaveCount(0);
  });

  test('PAU.1: "Ya no lo pago" lo termina ayer y "Volver a pagarlo" lo devuelve', async ({ page }) => {
    // Con un primer pago de hace meses, para que haya un ayer válido.
    await sembrar(page, estadoBase({ compromisos: [{ ...fijo, fechaInicio: null, fechaCreacion: '2026-01-01' }] }));
    await page.goto('/#fijos');
    await page.locator('.deuda-card--fila [data-action="compromiso-detalle"]').first().click({ timeout: 10_000 });
    await page.locator('[data-action="fijo-terminar"]').click();
    const ayer = iso(new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate() - 1));
    await expect.poll(async () => (await fijoGuardado(page)).fechaFin).toBe(ayer);
    const ficha = page.locator('.ficha-fijo__etapas');
    await expect(ficha.locator('.ficha-fijo__etapas-t')).toHaveText('Ya no lo pagas');
    await ficha.locator('[data-action="fijo-quitar-fin"]').first().click();
    await expect.poll(async () => (await fijoGuardado(page)).fechaFin).toBeNull();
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

  test('ETP.2: una pausa que se repite cada año se guarda y se lista sin año', async ({ page }) => {
    await sembrar(page, estadoBase({ compromisos: [fijo] }));
    await page.goto('/#fijos');
    await page.locator('.deuda-card--fila [data-action="compromiso-detalle"]').first().click({ timeout: 10_000 });
    const ficha = page.locator('.ficha-fijo__etapas');
    await expect(ficha.locator('[data-action="fijo-etapas-mas"]')).toHaveText('Programar con fechas');
    await ficha.locator('[data-action="fijo-etapas-mas"]').click();
    const anio = hoy.getFullYear() + 1;
    await ficha.locator('#fijo-pausa-desde').fill(`${anio}-07-01`);
    await ficha.locator('#fijo-pausa-hasta').fill(`${anio}-07-31`);
    await ficha.locator('#fijo-pausa-cada-anio').check();
    await ficha.locator('[data-action="fijo-pausar"]').click();
    await expect.poll(async () => (await fijoGuardado(page)).pausas).toEqual([{ desde: `${anio}-07-01`, hasta: `${anio}-07-31`, cadaAnio: true }]);
    await expect(page.locator('.ficha-fijo__pausa')).toContainText('Cada año, del 1 de jul al 31 de jul');
  });
});
