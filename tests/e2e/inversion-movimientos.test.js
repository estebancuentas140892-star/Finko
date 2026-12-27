/**
 * inversion-movimientos.test.js - invertir desde una cuenta deja su fila en
 * Movimientos (BUG-046): antes bajaba el saldo y nada lo explicaba.
 */

import { test, expect } from '@playwright/test';
import { sembrar, estadoBase, leerEstado } from './helpers/estado.js';
import { abrirLaCaja } from './helpers/registrar.js';

const CUENTAS = [{ id: 'b', nombre: 'Bancolombia', banco: 'Bancolombia', tipo: 'Ahorros', saldo: 3_000_000, activa: true, fechaCreacion: '2026-01-01' }];
const CDT = { id: 'i', tipo: 'CDT', nombre: 'CDT Bancolombia', monto: 1_000_000, tasaEA: 9, plazoMeses: 6, fechaInicio: '2026-12-10', cuentaId: 'b', fechaCreacion: '2026-12-10' };

async function abrir(page, { nivel = 'principiante', lugar = 'movimientos', ...extra } = {}) {
  await page.clock.setFixedTime(new Date('2026-12-22T10:00:00'));
  await sembrar(page, estadoBase({ cuentas: CUENTAS, ...extra, config: { ultimaVersionVista: 9999, semanaVista: '2099-01-01', nivel } }));
  await page.goto(`/#${lugar}`);
  await page.waitForSelector(`#sec-${lugar}.active`, { timeout: 10_000 });
}
const fila = page => page.locator('#lista-movimientos .list-item', { hasText: 'CDT Bancolombia' });

test.describe('teléfono', () => {
  test.use({ viewport: { width: 360, height: 780 }, hasTouch: true });

  for (const nivel of ['principiante', 'intermedio', 'avanzado']) {
    test(`${nivel}: la fila dice cuánto, qué es y de qué cuenta salió, sin signo de gasto`, async ({ page }) => {
      await abrir(page, { nivel, inversiones: [CDT] });
      await expect(fila(page)).toHaveCount(1);
      await expect(fila(page)).toContainText('Inversión');
      await expect(fila(page)).toContainText('Bancolombia');
      await expect(fila(page).locator('.list-item__amount')).toHaveText('$1.000.000');
    });
  }

  test('la que se registra con el + queda en Movimientos; Deshacer la quita', async ({ page }) => {
    await abrir(page, { nivel: 'intermedio' });
    await abrirLaCaja(page);
    await page.fill('#anotar-texto', 'Invertí 1 millón en un CDT de Bancolombia');
    await page.locator('#anotar-pie').getByRole('button', { name: /Revisar|Seguir/ }).click();
    await page.locator('#mano-pie [data-action="mano-guardar"]').click();
    await expect.poll(async () => (await leerEstado(page)).cuentas[0].saldo).toBe(2_000_000);
    await expect(page.locator('#lista-movimientos .list-item', { hasText: 'Inversión' })).toHaveCount(1);
    await page.getByRole('button', { name: 'Deshacer' }).click();
    await expect(page.locator('#lista-movimientos .list-item', { hasText: 'Inversión' })).toHaveCount(0);
  });
});

test('computador: la fila sale igual', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await abrir(page, { nivel: 'avanzado', inversiones: [CDT] });
  await expect(fila(page)).toContainText('$1.000.000');
});
