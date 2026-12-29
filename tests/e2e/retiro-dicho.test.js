/**
 * retiro-dicho.test.js - sacar dinero del cajero, contado como salga
 * (BUG-051, ADR 171 D3): llega a Efectivo y no es un gasto, desde el + de
 * cualquier sección, con una frase o con el mensaje del banco.
 */

import { test, expect } from '@playwright/test';
import { sembrar, estadoBase, leerEstado } from './helpers/estado.js';
import { abrirLaCaja, abrirHojaDelComputador, llenarAMano } from './helpers/registrar.js';

const cuenta = (id, nombre, saldo) => ({ id, nombre, banco: nombre, tipo: nombre === 'Bancolombia' ? 'Ahorros' : nombre, saldo, activa: true, fechaCreacion: '2026-01-01' });
const BANCOLOMBIA = cuenta('b', 'Bancolombia', 1_000_000);
const NEQUI = cuenta('n', 'Nequi', 200_000);
const EFECTIVO = cuenta('e', 'Efectivo', 50_000);
/** Lo de siempre lo paga en efectivo: de ahí no sale un retiro. */
const ALMUERZOS = ['10', '11', '12', '13'].map(d => ({ id: `g${d}`, nota: 'Almuerzo', monto: 15_000, categoria: 'Restaurantes', fecha: `2026-12-${d}`, cuentaId: 'e' }));
const MENSAJE = 'Bancolombia: Retiraste $200.000 en el cajero ALKOSTO de tu T.Deb *1234 el 21/12/2026';

async function abrir(page, { nivel = 'principiante', lugar = 'tesoreria', ...extra } = {}) {
  await page.clock.setFixedTime(new Date('2026-12-22T10:00:00'));
  await sembrar(page, estadoBase({ cuentas: [BANCOLOMBIA, NEQUI, EFECTIVO], ...extra, config: { ultimaVersionVista: 9999, semanaVista: '2099-01-01', nivel } }));
  await page.goto(`/#${lugar}`);
  await page.waitForSelector(`#sec-${lugar === 'fijos' ? 'compromisos' : lugar}.active`, { timeout: 10_000 });
}
const saldos = async page => Object.fromEntries((await leerEstado(page)).cuentas.map(c => [c.nombre, c.saldo]));

test.describe('teléfono', () => {
  test.use({ viewport: { width: 360, height: 780 }, hasTouch: true });

  const contar = async (page, texto) => {
    await abrirLaCaja(page);
    await page.fill('#anotar-texto', texto);
    await expect(page.locator('#anotar-cuerpo .ano-tarjeta')).toContainText('No es un gasto');
    await page.locator('#anotar-pie').getByRole('button', { name: 'Revisar y guardar' }).click();
    await expect(page.locator('#modal-mano[data-open]')).toHaveCount(1);
  };
  const guardar = page => page.locator('#mano-pie [data-action="mano-guardar"]').click();

  for (const [nivel, lugar] of [['principiante', 'tesoreria'], ['intermedio', 'gast'], ['avanzado', 'movimientos']]) {
    test(`${nivel}, en ${lugar}: "retiré del cajero" llega a Efectivo y no suma en gastos`, async ({ page }) => {
      await abrir(page, { nivel, lugar, gastos: ALMUERZOS });
      await contar(page, 'retiré 200 mil del cajero');
      await expect(page.locator('#mano-queda')).toHaveText('Bancolombia queda en $800.000. Efectivo queda en $250.000.');
      await guardar(page);
      await expect.poll(() => saldos(page)).toEqual({ Bancolombia: 800_000, Nequi: 200_000, Efectivo: 250_000 });
      const { gastos, transferencias } = await leerEstado(page);
      expect(gastos).toHaveLength(ALMUERZOS.length);
      expect(transferencias).toMatchObject([{ cuentaOrigenId: 'b', cuentaDestinoId: 'e', monto: 200_000 }]);
    });
  }

  test('sin una cuenta Efectivo, la crea; Deshacer la quita', async ({ page }) => {
    await abrir(page, { cuentas: [BANCOLOMBIA, NEQUI] });
    await contar(page, 'saqué 100 mil de Nequi');
    await expect(page.locator('#mano-queda')).toHaveText('Nequi queda en $100.000. Efectivo queda en $100.000.');
    await guardar(page);
    await expect.poll(() => saldos(page)).toEqual({ Bancolombia: 1_000_000, Nequi: 100_000, Efectivo: 100_000 });
    await page.getByRole('button', { name: 'Deshacer' }).click();
    await expect.poll(() => saldos(page)).toEqual({ Bancolombia: 1_000_000, Nequi: 200_000 });
  });

  for (const lugar of ['tesoreria', 'gast', 'fijos', 'compromisos']) {
    test(`el mensaje del banco de un retiro, en ${lugar}: con su cuenta y su fecha`, async ({ page }) => {
      const DEUDA = { id: 'd', tipo: 'deuda-entidad', descripcion: 'Crédito', saldoTotal: 2_000_000, cuotaMensual: 200_000, diaPago: 5, frecuencia: 'Mensual', activo: true, fechaCreacion: '2026-01-01' };
      await abrir(page, { lugar, compromisos: [DEUDA] });
      await contar(page, MENSAJE);
      await expect(page.locator('#mano-queda')).toHaveText('Bancolombia queda en $800.000. Efectivo queda en $250.000.');
      await guardar(page);
      await expect.poll(() => saldos(page)).toEqual({ Bancolombia: 800_000, Nequi: 200_000, Efectivo: 250_000 });
      const { gastos, transferencias, compromisos } = await leerEstado(page);
      expect(gastos).toHaveLength(0);
      expect(transferencias[0].fecha).toBe('2026-12-21');
      expect(compromisos[0].saldoTotal).toBe(2_000_000);
    });
  }

  test('el mensaje de un banco que no está en Finko pregunta de qué cuenta salió', async ({ page }) => {
    await abrir(page);
    await contar(page, MENSAJE.replace('Bancolombia', 'Davivienda'));
    await expect(page.locator('#mano-form')).toContainText('Elige una cuenta');
    await guardar(page);
    await expect(page.locator('.mano-error')).toHaveText('Elige de qué cuenta salió.');
    expect(await saldos(page)).toEqual({ Bancolombia: 1_000_000, Nequi: 200_000, Efectivo: 50_000 });
  });

  test('Apunte rápido: sale de un banco aunque siempre pague en efectivo', async ({ page }) => {
    await abrir(page, { lugar: 'dash', gastos: ALMUERZOS });
    await page.click('.nav-item--registrar');
    await llenarAMano(page);
    await page.fill('#mano-nombre', 'ayer saqué 100 mil del cajero');
    await expect(page.locator('#mano-cuerpo')).toContainText('De Bancolombia a Efectivo. No cuenta como gasto.');
    await guardar(page);
    await expect.poll(() => saldos(page)).toEqual({ Bancolombia: 900_000, Nequi: 200_000, Efectivo: 150_000 });
    expect((await leerEstado(page)).transferencias[0].fecha).toBe('2026-12-21');
  });

  test('Apunte rápido con solo Efectivo: "Seguir" lleva a decir de dónde salió', async ({ page }) => {
    await abrir(page, { lugar: 'dash', cuentas: [EFECTIVO] });
    await page.click('.nav-item--registrar');
    await llenarAMano(page);
    await page.fill('#mano-nombre', 'saqué 100 mil del cajero');
    await page.locator('#mano-nombre').blur();
    await page.locator('#mano-pie').getByRole('button', { name: 'Seguir' }).click();
    await expect(page.locator('#mano-titulo')).toHaveText('Entre cuentas');
    await expect(page.locator('#mano-form')).toContainText('Elige una cuenta');
  });
});

test.describe('computador', () => {
  test.use({ viewport: { width: 1280, height: 900 } });

  const leer = async (page) => {
    await abrirHojaDelComputador(page, 'mensaje');
    await page.fill('#escaner-mensaje', MENSAJE);
    await page.click('#modal-escaner [data-escaner-form-mensaje] [type="submit"]');
    await page.getByRole('button', { name: 'Anotar como retiro' }).click();
  };

  test('el mensaje abre "Retirar efectivo" con el valor, la cuenta y la fecha', async ({ page }) => {
    await abrir(page, { lugar: 'dash' });
    await leer(page);
    const form = page.locator('#modal-transferencia[data-open] #form-transferencia[data-modo="retiro"]');
    await expect(form.locator('[name="monto"]')).toHaveValue('200.000');
    await form.locator('[type="submit"]').click();
    await expect.poll(() => saldos(page)).toEqual({ Bancolombia: 800_000, Nequi: 200_000, Efectivo: 250_000 });
    const { gastos, transferencias } = await leerEstado(page);
    expect(gastos).toHaveLength(0);
    expect(transferencias[0].fecha).toBe('2026-12-21');
  });

  test('con solo Efectivo, primero pide la cuenta de donde salió', async ({ page }) => {
    await abrir(page, { lugar: 'dash', cuentas: [EFECTIVO] });
    await leer(page);
    await expect(page.getByRole('dialog', { name: 'Necesitas una cuenta primero' })).toBeVisible();
    await expect(page.locator('#modal-transferencia[data-open]')).toHaveCount(0);
  });
});
