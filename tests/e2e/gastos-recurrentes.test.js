/**
 * REC.1: en Día a día, un gasto que se repite con el mismo valor cada mes
 * trae "¿Es un gasto fijo?"; "Agregar a mis fijos" abre el gasto fijo con el
 * valor, cada cuánto y el día puestos, y la sugerencia no vuelve.
 */
import { test, expect } from '@playwright/test';
import { sembrar, estadoBase, leerEstado } from './helpers/estado.js';

test.use({ viewport: { width: 390, height: 844 }, hasTouch: true });

const CUENTA = { id: 'c1', nombre: 'Nequi', banco: 'Nequi', tipo: 'Nequi', saldo: 3_000_000, activa: true, fechaCreacion: '2026-01-01T00:00:00.000Z' };
const gasto = (id, fecha) => ({ id, categoria: 'Entretenimiento', monto: 45_000, fecha, cuentaId: 'c1' });
const ESTADO = estadoBase({
  cuentas: [CUENTA],
  gastos: [gasto('g1', '2026-09-12'), gasto('g2', '2026-10-12'), gasto('g3', '2026-11-12'), gasto('g4', '2026-12-12')],
  config: { ultimaVersionVista: 9999 },
});

test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-12-16T10:00:00'));
});

test('"¿Es un gasto fijo?": "Agregar a mis fijos" abre el fijo lleno y no vuelve a sugerirlo', async ({ page }) => {
  await sembrar(page, ESTADO);
  await page.goto('/#gast');
  await expect(page.locator('#sec-gast.active')).toBeVisible({ timeout: 10_000 });
  const sug = page.locator('.gastos-recurrente');
  await expect(sug.locator('.sugerencia__titulo')).toHaveText('¿Es un gasto fijo?');
  await expect(sug.locator('.sugerencia__texto')).toHaveText('Pagas $45.000 en Entretenimiento cada mes: ya van 4 veces. Si lo agregas a tus fijos, Finko te lo recuerda.');
  await sug.locator('[data-action="gastos-recurrente-agregar"]').click();
  const form = page.locator('#modal-gasto-fijo[data-open] #form-gasto-fijo');
  await expect(form).toBeVisible();
  await expect(form.locator('[name="monto"]')).toHaveValue('45.000');
  await expect(form.locator('[name="frecuencia"]')).toHaveValue('Mensual');
  await expect(form.locator('[name="diaPago"]')).toHaveValue('12');
  await expect(sug).toHaveCount(0);
  await expect.poll(async () => (await leerEstado(page)).config.recurrentesDescartados).toEqual(['Entretenimiento||45000|Mensual']);
});

test('"No es un gasto fijo" la quita y no vuelve', async ({ page }) => {
  await sembrar(page, ESTADO);
  await page.goto('/#gast');
  await expect(page.locator('#sec-gast.active')).toBeVisible({ timeout: 10_000 });
  await page.locator('.gastos-recurrente [aria-label="No es un gasto fijo"]').click();
  await expect(page.locator('.gastos-recurrente')).toHaveCount(0);
  await expect.poll(async () => (await leerEstado(page)).config.recurrentesDescartados).toEqual(['Entretenimiento||45000|Mensual']);
});
