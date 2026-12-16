/**
 * USD.1: editar un gasto fijo en dólares trae el valor y la tasa; cambiar la
 * tasa cambia los pesos y se guarda.
 */
import { test, expect } from '@playwright/test';
import { sembrar, estadoBase, leerEstado } from './helpers/estado.js';

const CREADA = '2025-01-01T00:00:00.000Z';
const NETFLIX = {
  id: 'f1', tipo: 'fijo', descripcion: 'Netflix', categoria: 'Streaming', monto: 63_960, montoUSD: 15.99, tasaUSD: 4_000,
  frecuencia: 'Mensual', diaPago: 28, activo: true, fechaCreacion: CREADA, debitoAutomatico: false, cuentaDebitoId: null,
};

test.use({ viewport: { width: 1280, height: 900 } });

test('editar: "En dólares" con lo guardado; otra tasa cambia los pesos y se guarda', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-11-18T10:00:00'));
  await sembrar(page, estadoBase({ compromisos: [NETFLIX], config: { ultimaVersionVista: 9999 } }));
  await page.goto('/#compromisos');
  await page.waitForSelector('#sec-compromisos.active', { timeout: 10_000 });
  await page.evaluate(() => {
    const b = document.createElement('button');
    b.dataset.action = 'agenda-editar-fijo';
    b.dataset.id = 'f1';
    document.body.appendChild(b);
    b.click();
  });
  const form = page.locator('#modal-gasto-fijo[data-open] #form-gasto-fijo');
  await expect(form.locator('[name="montoUSD"]')).toHaveValue('15,99');
  await expect(form.locator('[name="tasaUSD"]')).toHaveValue('4.000');
  await form.locator('[name="tasaUSD"]').fill('4.200');
  await expect(form.locator('[name="monto"]')).toHaveValue('67.158');
  await form.locator('button[type="submit"]').click();
  await expect.poll(async () => (await leerEstado(page)).compromisos[0].tasaUSD).toBe(4_200);
  expect((await leerEstado(page)).compromisos[0]).toMatchObject({ montoUSD: 15.99, monto: 67_158 });
});
