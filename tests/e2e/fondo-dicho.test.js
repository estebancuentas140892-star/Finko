/**
 * fondo-dicho.test.js - "saqué 100 mil del fondo" (BUG-064): baja el fondo y
 * las cuentas no cambian, porque el fondo es parte de ellas. Antes se
 * entendía como un retiro del cajero y se movía dinero del banco a Efectivo.
 */

import { test, expect } from '@playwright/test';
import { sembrar, estadoBase, leerEstado } from './helpers/estado.js';
import { abrirLaCaja, conMicrofono, decir, escogerQue } from './helpers/registrar.js';

const cuenta = (id, nombre, saldo) => ({ id, nombre, banco: nombre, tipo: nombre === 'Bancolombia' ? 'Ahorros' : nombre, saldo, activa: true, fechaCreacion: '2026-01-01' });
const CUENTAS = [cuenta('b', 'Bancolombia', 1_000_000), cuenta('e', 'Efectivo', 50_000)];
const fondo = montoActual => ({ fondoEmergencia: { activo: montoActual > 0, metaMeses: 3, montoActual }, aportes: [], compromisoMensual: 0 });
const FRASE = 'Ayer saqué 100 mil del fondo';

async function abrir(page, { nivel = 'principiante', lugar = 'gast', hay = 500_000 } = {}) {
  await conMicrofono(page);
  await page.clock.setFixedTime(new Date('2026-12-22T10:00:00'));
  await sembrar(page, estadoBase({ cuentas: CUENTAS, ahorro: fondo(hay), config: { ultimaVersionVista: 9999, semanaVista: '2099-01-01', nivel } }));
  await page.goto(`/#${lugar}`);
  await page.waitForSelector(`#sec-${lugar}.active`, { timeout: 10_000 });
  if (lugar === 'dash') await page.click('.nav-item--registrar');
  else await abrirLaCaja(page);
}
const contar = async page => {
  await page.fill('#anotar-texto', FRASE);
  await expect(page.locator('#anotar-cuerpo')).toContainText('Sale de tu fondo');
  await page.locator('#anotar-pie').getByRole('button', { name: 'Revisar y guardar' }).click();
};
const guardar = page => page.locator('#mano-pie [data-action="mano-guardar"]').click();
const resumen = async page => {
  const s = await leerEstado(page);
  return { cuentas: s.cuentas.map(c => c.saldo), fondo: s.ahorro.aportes.map(a => [a.monto, a.fecha]), gastos: s.gastos.length, transferencias: (s.transferencias ?? []).length };
};
const SIN_CAMBIOS = { cuentas: [1_000_000, 50_000], fondo: [], gastos: 0, transferencias: 0 };
const SACADO = { ...SIN_CAMBIOS, fondo: [[-100_000, '2026-12-21']] };

test.use({ viewport: { width: 360, height: 780 }, hasTouch: true });

for (const [nivel, lugar] of [['principiante', 'gast'], ['intermedio', 'tesoreria'], ['avanzado', 'movimientos']]) {
  test(`${nivel}, en ${lugar}: baja el fondo, no las cuentas, y se puede deshacer`, async ({ page }) => {
    await abrir(page, { nivel, lugar });
    await contar(page);
    await expect(page.locator('#modal-mano')).toContainText('En tu fondo quedan $400.000. El dinero sigue en tus cuentas.');
    await guardar(page);
    await expect.poll(() => resumen(page)).toEqual(SACADO);
    await page.getByRole('button', { name: 'Deshacer' }).click();
    await expect.poll(() => resumen(page)).toEqual(SIN_CAMBIOS);
  });
}

test('en el Apunte rápido de Inicio lleva al fondo, con el valor y la fecha', async ({ page }) => {
  await abrir(page, { lugar: 'dash' });
  await escogerQue(page);
  await decir(page, FRASE);
  await expect(page.locator('#mano-cuerpo')).toContainText('Esto parece dinero que sacas de tu fondo');
  await page.locator('#modal-mano').getByRole('button', { name: 'Seguir' }).click();
  await guardar(page);
  await expect.poll(() => resumen(page)).toEqual(SACADO);
});

test('con el fondo vacío lo dice y no guarda nada', async ({ page }) => {
  await abrir(page, { hay: 0 });
  await contar(page);
  await expect(page.locator('#modal-mano')).toContainText('Tu fondo está vacío');
  await guardar(page);
  await expect(page.locator('#modal-mano[data-open]')).toHaveCount(1);
  expect(await resumen(page)).toEqual(SIN_CAMBIOS);
});
