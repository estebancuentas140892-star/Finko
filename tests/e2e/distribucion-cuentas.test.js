/**
 * distribucion-cuentas.test.js - ADR 380 (BUG-063): "Distribuir mi ingreso"
 * paga cada fijo desde la cuenta que tiene guardada. El cálculo tiene sus
 * pruebas en `registro-saldo` y `tesoreria`; acá, lo que se ve y el recorrido.
 * Todos los datos son inventados.
 */

import { test, expect } from '@playwright/test';
import { sembrar, leerEstado } from './helpers/estado.js';

const HOY = new Date('2026-10-25T10:00:00');

const estado = (nivel, cuentaIngreso = 'nomina') => ({
  perfil: { nombre: 'Prueba', smmlv: 1750905 },
  onboarded: true,
  config: { nivel },
  cuentas: [
    { id: 'nomina', nombre: 'Cuenta Nómina', banco: 'Banco de Bogotá', tipo: 'Ahorros', saldo: 500_000, activa: true },
    { id: 'nequi', nombre: 'Nequi', banco: 'Nequi', tipo: 'Nequi', saldo: 200_000, activa: true },
  ],
  ingresos: [{
    id: 'sal', descripcion: 'Salario', monto: 3_000_000, frecuencia: 'Mensual', diaPago: 25,
    activo: true, cuentaId: cuentaIngreso, fechaCreacion: '2026-01-10T15:00:00.000Z',
  }],
  compromisos: [
    { id: 'arriendo', descripcion: 'Arriendo', tipo: 'fijo', categoria: null, frecuencia: 'Mensual', diaPago: 28, monto: 1_200_000, activo: true, cuentaPagoId: 'nequi' },
    { id: 'celular', descripcion: 'Plan del celular', tipo: 'fijo', categoria: null, frecuencia: 'Mensual', diaPago: 27, monto: 60_000, activo: true, cuentaPagoId: 'nequi' },
    { id: 'luz', descripcion: 'Luz', tipo: 'fijo', categoria: null, frecuencia: 'Mensual', diaPago: 26, monto: 90_000, activo: true },
  ],
});

async function abrir(page, nivel, cuentaIngreso) {
  await page.clock.setFixedTime(HOY);
  await sembrar(page, estado(nivel, cuentaIngreso));
  await page.goto('/#tesoreria');
  await page.waitForSelector('#sec-tesoreria.active', { timeout: 10_000 });
  await page.click('[data-action="toggle-distribuir-ingreso"]');
  await expect(page.locator('#distribuir-ingreso-panel')).toBeVisible({ timeout: 5_000 });
}

async function confirmar(page) {
  const siguiente = page.locator('[data-action="distribuir-paso-siguiente"]');
  for (let i = 0; i < 5 && await siguiente.isVisible(); i++) await siguiente.click();
  await page.click('[data-action="confirmar-distribucion"]');
}

const saldos = async (page) => {
  await page.waitForTimeout(500); // save() debounced (ADN #5)
  return Object.fromEntries((await leerEstado(page)).cuentas.map(c => [c.id, c.saldo]));
};

for (const nivel of ['principiante', 'intermedio', 'avanzado']) {
  test(`en el teléfono cada pago dice de dónde sale y deshacer lo devuelve (${nivel})`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 700 });
    await abrir(page, nivel);
    const cuentaDe = id => page.locator(`[data-nec-cuenta="${id}"]`);
    await expect(cuentaDe('celular')).toHaveText('Sale de Nequi');
    await expect(cuentaDe('arriendo')).toHaveText('Nequi no alcanza: sale de este ingreso');
    await expect(cuentaDe('luz')).toBeHidden();

    // Cambiar a dónde entró el ingreso cambia de dónde sale cada pago.
    await page.click('[data-action="distribuir-cambiar"]');
    await page.selectOption('#distribuir-cuenta', 'nequi');
    await expect(cuentaDe('celular')).toBeHidden();
    await page.selectOption('#distribuir-cuenta', 'nomina');
    await expect(cuentaDe('celular')).toHaveText('Sale de Nequi');

    await confirmar(page);
    await expect(page.locator('.distribuir-listo')).toContainText('1 pago desde Nequi');
    expect(await saldos(page)).toEqual({ nomina: 500_000 + 3_000_000 - 1_290_000, nequi: 140_000 });

    await page.click('.distribuir-listo ~ .distribuir__pie [data-action="deshacer-distribucion"]');
    expect(await saldos(page)).toEqual({ nomina: 500_000, nequi: 200_000 });
  });
}

test('en el computador, si no se sabe a dónde entró, se pregunta y se paga igual', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await abrir(page, 'intermedio', null);
  await confirmar(page);
  await page.click('.cuenta-picker__btn[data-cuenta-id="nomina"]');
  await expect(page.locator('#snackbar-distribucion')).toBeVisible();
  expect(await saldos(page)).toEqual({ nomina: 500_000 + 3_000_000 - 1_290_000, nequi: 140_000 });
});
