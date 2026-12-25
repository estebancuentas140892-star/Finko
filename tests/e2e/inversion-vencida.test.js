/**
 * inversion-vencida.test.js - un CDT que ya venció lo dice en Inicio, en el
 * Calendario y en Inversión (BUG-047): antes seguía en "vence el".
 */

import { test, expect } from '@playwright/test';
import { sembrar, estadoBase, leerEstado } from './helpers/estado.js';
import { cosa, ficha as cuadro } from './helpers/inicio.js';

const CUENTAS = [{ id: 'b', nombre: 'Bancolombia', banco: 'Bancolombia', tipo: 'Ahorros', saldo: 3_000_000, activa: true, fechaCreacion: '2026-01-01' }];
// Venció el 18 de diciembre de 2026.
const CDT = { id: 'i', tipo: 'CDT', nombre: 'CDT Bancolombia', monto: 1_000_000, tasaEA: 9, plazoMeses: 6, fechaInicio: '2026-06-18', cuentaId: 'b', fechaCreacion: '2026-06-18' };

async function abrir(page, { nivel = 'principiante', lugar = 'dash' } = {}) {
  await page.clock.setFixedTime(new Date('2026-12-23T10:00:00'));
  await sembrar(page, estadoBase({ cuentas: CUENTAS, inversiones: [CDT], config: { ultimaVersionVista: 9999, semanaVista: '2099-01-01', nivel } }));
  await page.goto(`/#${lugar}`);
  await page.waitForSelector(`#sec-${lugar}.active`, { timeout: 10_000 });
}
const pendiente = page => cosa(page, 'aviso:inversion-vencida:');
const ficha = page => page.locator('#modal-detalle-fila[data-open]');

test.describe('teléfono', () => {
  test.use({ viewport: { width: 360, height: 780 }, hasTouch: true });

  for (const nivel of ['principiante', 'intermedio', 'avanzado']) {
    test(`${nivel}: Inicio lo dice y abre su ficha`, async ({ page }) => {
      await abrir(page, { nivel });
      await cuadro(page, 'pendientes').click();
      await expect(pendiente(page).locator('.gru-franja')).toHaveText(/^Venció (?:ayer|hace \d+ días)$/);
      await expect(pendiente(page).locator('.gru-cosa__que')).toHaveText('CDT Bancolombia');
      await pendiente(page).getByRole('button', { name: /^Revisar/ }).click();
      await expect(ficha(page)).toContainText('venció el 18 de dic');
      await expect(ficha(page)).toContainText('Si se renovó');
    });
  }

  test('"Ahora no" lo deja para el mes siguiente; Deshacer lo devuelve', async ({ page }) => {
    await abrir(page);
    await pendiente(page).getByRole('button', { name: /^Ahora no/ }).click();
    await expect(pendiente(page)).toHaveCount(0);
    await expect.poll(async () => (await leerEstado(page)).config.dejadoEsteMes).toEqual({ 'inversion:i': '2026-12' });
    await page.getByRole('button', { name: 'Deshacer' }).click();
    await expect(pendiente(page)).toHaveCount(1);
  });

  test('el Calendario lo tiene en su día, y de ahí se abre su ficha sin que el día la tape', async ({ page }) => {
    await abrir(page, { lugar: 'agenda' });
    await page.locator('[data-action="agenda-mostrar-dia"][data-day="18"]').click();
    const dia = page.locator('#modal-dia-calendario[data-open]');
    await expect(dia).toContainText('CDT Bancolombia venció');
    await dia.getByRole('button', { name: /^Ver/ }).click();
    await expect(ficha(page)).toBeVisible();
    await expect(dia).toHaveCount(0);
  });

  test('si se renovó y se le cambia la fecha, deja de estar por resolver', async ({ page }) => {
    await abrir(page);
    await pendiente(page).getByRole('button', { name: /^Revisar/ }).click();
    await ficha(page).getByRole('button', { name: /Editar la inversión/ }).click();
    await page.getByRole('button', { name: /^Fecha de inicio/ }).click();
    await page.locator('.campo-finko', { hasText: 'Jueves 18 de junio' }).click();
    const fechas = page.locator('#inv-fecha-mini');
    for (let i = 0; i < 6; i++) await fechas.getByRole('button', { name: 'Mes siguiente' }).click();
    await fechas.getByRole('button', { name: 'viernes 18 de diciembre' }).click();
    await page.getByRole('button', { name: 'Listo', exact: true }).click();
    await page.getByRole('button', { name: /^Guardar/ }).click();
    await expect.poll(async () => (await leerEstado(page)).inversiones[0].fechaInicio).toBe('2026-12-18');
    await page.goto('/#dash');
    await expect(pendiente(page)).toHaveCount(0);
  });
});

test.describe('computador', () => {
  test.use({ viewport: { width: 1280, height: 900 } });

  test('Inicio lo avisa, e Inversión dice que venció', async ({ page }) => {
    await abrir(page, { nivel: 'avanzado' });
    await expect(page.locator('#panel-avisos')).toContainText('Venció el 18 de dic');
    await page.goto('/#inversion');
    await expect(page.locator('#panel-inversion')).toContainText('venció el 18 de dic');
  });
});
