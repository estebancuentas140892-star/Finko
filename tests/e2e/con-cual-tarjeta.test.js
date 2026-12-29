/**
 * con-cual-tarjeta.test.js - "con tarjeta de crédito" cuando hay varias
 * (BUG-057): Finko pregunta con cuál en Apunte rápido, en el + de una
 * sección, entre varios gastos, en el mensaje del banco y en el computador.
 */

import { test, expect } from '@playwright/test';
import { sembrar, estadoBase, leerEstado } from './helpers/estado.js';
import { MAS, aLaPregunta, abrirLaCaja, abrirHojaDelComputador, escogerQue, guardarAMano, llenarAMano } from './helpers/registrar.js';

test.use({ viewport: { width: 360, height: 780 } });

const cta = (id, banco, saldo) => ({ id, nombre: banco, banco, tipo: 'Ahorros', saldo, activa: true });
const tarjeta = (id, descripcion, saldoTotal) => ({ id, tipo: 'deuda-entidad', categoria: 'Tarjeta de crédito', descripcion, saldoTotal, cupoTotal: 5000000, cuotaMensual: 50000, frecuencia: 'Mensual', diaPago: 28, tasa: 25, activo: true, fechaCreacion: '2026-12-01' });
const CON_CUAL = 'Tienes varias tarjetas. Elige con cuál pagaste.';

async function abrir(page, { nivel = 'intermedio', seccion = 'dash', dos = 'Mastercard Davivienda' } = {}) {
  await page.clock.setFixedTime(new Date('2026-12-22T10:00:00'));
  await sembrar(page, estadoBase({
    cuentas: [cta('b', 'Bancolombia', 1000000), cta('n', 'Nequi', 200000)],
    compromisos: [tarjeta('v', 'Visa Bancolombia', 500000), tarjeta('m', dos, 200000)],
    config: { ...estadoBase().config, nivel },
  }));
  await page.goto(`/#${seccion}`);
  await page.waitForSelector(`#sec-${seccion}.active`);
}
/** El + de Inicio, hablando. */
async function decir(page, texto) {
  await page.evaluate(() => { window.SpeechRecognition = window.webkitSpeechRecognition = class { start() { window.__escucha = this; } stop() { this.onend?.(); } abort() {} }; });
  await page.click('.nav-item--registrar');
  await escogerQue(page);
  await page.click('[data-action="apunte-hablar"]');
  await page.click('[data-action="apunte-empezar"]');
  await page.waitForFunction(() => window.__escucha);
  await page.evaluate(t => window.__escucha.onresult({ results: [[{ transcript: t }]] }), texto);
  await page.click('[data-action="apunte-listo"]');
}
const como = async (page) => { const s = await leerEstado(page); return { cuentas: s.cuentas.map(c => c.saldo), deben: s.compromisos.map(c => c.saldoTotal), gastos: s.gastos.length }; };
const opcion = (page, texto) => page.locator('.ano-opcion', { hasText: texto });

for (const nivel of ['principiante', 'intermedio', 'avanzado']) {
  test(`en ${nivel}, Apunte rápido no la descuenta de una cuenta: pregunta con cuál`, async ({ page }) => {
    await abrir(page, { nivel });
    await decir(page, 'Almuerzo 30 mil con tarjeta de crédito');
    await expect(page.locator('.preg__q')).toHaveText('¿Con qué pagaste?');
    expect((await como(page)).gastos).toBe(0);
    await page.locator('.preg-panel button', { hasText: 'Mastercard' }).click();
    await page.click('#mano-mini [data-campo="cuotas"][data-valor="1"]');
    await guardarAMano(page);
    await expect.poll(() => como(page)).toEqual({ cuentas: [1000000, 200000], deben: [500000, 230000], gastos: 1 });
  });

  test(`en ${nivel}, el + de Día a día abre la lista y respeta las cuotas dichas`, async ({ page }) => {
    await abrir(page, { nivel, seccion: 'gast' });
    await abrirLaCaja(page);
    await page.fill('#anotar-texto', 'Zapatos 300 mil con tarjeta de crédito a 6 cuotas');
    await expect(page.locator('#anotar-cuerpo')).toContainText(CON_CUAL);
    await page.getByRole('button', { name: 'Guardar gasto' }).click();
    await opcion(page, 'Visa').click();
    await expect(page.locator('#anotar-cuerpo')).toContainText('6 cuotas');
    await page.getByRole('button', { name: 'Guardar gasto' }).click();
    await expect.poll(() => como(page)).toEqual({ cuentas: [1000000, 200000], deben: [800000, 200000], gastos: 1 });
    expect((await leerEstado(page)).gastos[0].cuotas).toBe(6);
  });
}

test('entre varios gastos, lleva al que le falta y después guarda los dos', async ({ page }) => {
  await abrir(page, { seccion: 'gast' });
  await abrirLaCaja(page);
  await page.fill('#anotar-texto', 'Almuerzo 20 mil con Nequi y zapatos 100 mil con tarjeta de crédito');
  await expect(page.locator('#anotar-cuerpo')).toContainText('Falta la tarjeta');
  await page.getByRole('button', { name: 'Guardar los 2' }).click();
  await expect(page.locator('#anotar-cuerpo')).toContainText(CON_CUAL);
  await page.locator('#anotar-cuerpo [data-hoja="cuenta"]').click();
  await opcion(page, 'Mastercard').click();
  await page.getByRole('button', { name: 'Listo' }).click();
  await page.getByRole('button', { name: 'Guardar los 2' }).click();
  await expect.poll(() => como(page)).toEqual({ cuentas: [1000000, 180000], deben: [500000, 300000], gastos: 2 });
});

test('de lo escrito a todos los datos, la pregunta sigue; "es de una cuenta" también vale', async ({ page }) => {
  await abrir(page, { seccion: 'gast' });
  await abrirLaCaja(page);
  await page.fill('#anotar-texto', 'Almuerzo 30 mil con tarjeta de crédito');
  await page.getByRole('button', { name: 'Ver todos los datos' }).click();
  await expect(page.locator('#mano-form [data-hoja="cuenta"]')).toHaveText('¿Con qué pagaste?');
  await page.locator('#mano-pie [data-action="mano-guardar"]').click();
  await expect(page.locator('#mano-form')).toContainText(CON_CUAL);
  await page.locator('#mano-form [data-hoja="cuenta"]').click();
  await opcion(page, 'Nequi').click();
  await page.locator('#mano-pie [data-action="mano-guardar"]').click();
  await expect.poll(() => como(page)).toEqual({ cuentas: [1000000, 170000], deben: [500000, 200000], gastos: 1 });
});

test('el mensaje del banco con dos tarjetas suyas: también pregunta', async ({ page }) => {
  await abrir(page, { dos: 'Mastercard Bancolombia' });
  await page.click('.nav-item--registrar');
  await llenarAMano(page);
  // La hoja se pinta un momento después del toque; con el equipo cargado, el pegado llegaba antes.
  await aLaPregunta(page, MAS);
  await page.click('#mano-cuerpo [data-hoja="nombre"]');
  await page.locator('#mano-casilla').waitFor();
  await page.evaluate((t) => {
    const pegado = new window.DataTransfer();
    pegado.setData('text', t);
    document.getElementById('mano-casilla').dispatchEvent(new window.ClipboardEvent('paste', { clipboardData: pegado, bubbles: true, cancelable: true }));
  }, 'Bancolombia: Compraste $45.900 en EXITO COLOMBIA con tu T.Cred *1234 el 22/12/2026 a las 09:12.');
  await expect(page.locator('#anotar-cuerpo')).toContainText(CON_CUAL);
  await page.getByRole('button', { name: 'Guardar gasto' }).click();
  await opcion(page, 'Mastercard').click();
  await page.getByRole('button', { name: 'Guardar gasto' }).click();
  await expect.poll(() => como(page)).toEqual({ cuentas: [1000000, 200000], deben: [500000, 245900], gastos: 1 });
});

test('en el computador no queda marcada la cuenta de siempre', async ({ page }) => {
  await abrir(page);
  await page.setViewportSize({ width: 1280, height: 800 });
  await abrirHojaDelComputador(page, 'gasto');
  await page.fill('#escaner-dictado', 'Almuerzo 30 mil con tarjeta de crédito');
  await page.click('#modal-escaner [data-escaner-form-dictado] [type="submit"]');
  const hoja = page.locator('#modal-gasto[data-open]');
  await expect(hoja).toContainText(CON_CUAL);
  await expect(hoja.locator('[name="cuentaId"]:checked')).toHaveCount(0);
  await hoja.locator('[type="submit"]').click();
  await expect(hoja).toContainText('Elige de qué cuenta sale el dinero');
  await hoja.locator('label', { hasText: 'Mastercard' }).click();
  await hoja.locator('[type="submit"]').click();
  await expect.poll(() => como(page)).toEqual({ cuentas: [1000000, 200000], deben: [500000, 230000], gastos: 1 });
});
