/**
 * tarjeta-en-cero.test.js - la tarjeta de crédito como medio de pago (ADR 340):
 * se crea sin deber nada, su deuda sale al usarla y se puede agregar desde
 * "¿De dónde salió?" sin perder el gasto que se está anotando.
 */

import { test, expect } from '@playwright/test';
import { estadoBase, leerEstado, sembrarSiVacio } from './helpers/estado.js';
import { CON_QUE, CUANTO, MAS, aLaPregunta, esperar, llenarAMano, nombrar } from './helpers/registrar.js';

test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

const VIEJA = '2026-09-01T15:00:00.000Z';
const CUENTA = { id: 'c1', nombre: 'Nequi', banco: 'Nequi', tipo: 'Nequi', saldo: 842_000, activa: true, fechaCreacion: VIEJA };
const VISA = {
  id: 'tc', tipo: 'deuda-entidad', categoria: 'Tarjeta de crédito', descripcion: 'Tarjeta Bancolombia', saldoTotal: 0, cupoTotal: 3_000_000, cuotaMensual: 0,
  frecuencia: 'Mensual', diaPago: 10, tasa: null, tasaUnidad: 'EA', activo: true, fechaCreacion: VIEJA,
};

async function abrir(page, donde, extra = {}) {
  await page.clock.setFixedTime(new Date('2026-12-22T10:00:00'));
  await sembrarSiVacio(page, estadoBase({ cuentas: [CUENTA], ...extra }));
  await page.goto(`/#${donde}`);
}
const teclas = async (page, zona, ...cuales) => { for (const t of cuales) await page.locator(`${zona} [data-tecla="${t}"]:visible`).tap(); };
const siguiente = page => page.locator('#modal-compromiso [data-preguntas-seguir]:visible').tap();
const tarjeta = async page => (await leerEstado(page)).compromisos.find(c => c.categoria === 'Tarjeta de crédito');

/** De escoger el banco a guardarla, sin deber nada. */
async function crearla(page) {
  await page.locator('#modal-agregar-cuenta [data-action="cuenta-agregar-entidad"]').first().tap();
  await page.locator('#modal-agregar-cuenta [data-action="cuenta-agregar-continuar"]').tap();
  const hoja = page.locator('#modal-compromiso[data-open]');
  await expect(hoja).toContainText('¿Cuál es el cupo de tu tarjeta?');
  await teclas(page, '#modal-compromiso', '3', '000', '000');
  await siguiente(page);
  await expect(hoja).toContainText('¿Cuánto debes hoy en ella?');
  // Sin responder no sigue: vacío no es lo mismo que cero.
  await siguiente(page);
  await expect(hoja).toContainText('¿Cuánto debes hoy en ella?');
  await hoja.getByRole('button', { name: /No debo nada/ }).tap();
  await siguiente(page);
  // Sin deuda no hay un mínimo que preguntar.
  await expect(hoja).toContainText('¿Qué día pagas la tarjeta?');
  await hoja.getByRole('button', { name: '10', exact: true }).tap();
  await expect(hoja.locator('#comp-papel-pago')).toContainText('El 10 de cada mes');
  await hoja.getByRole('button', { name: 'Guardar tarjeta' }).tap();
  await expect(hoja).toHaveCount(0);
}

test('se crea en Mis cuentas sin deber nada, y no sale en Deudas', async ({ page }) => {
  await abrir(page, 'tesoreria');
  await page.locator('[data-action="nueva-cuenta"]:visible').first().tap();
  await page.locator('#modal-agregar-cuenta [data-action="cuenta-agregar-tipo"][data-tipo="tarjeta"]').tap();
  await crearla(page);
  await expect(page.locator('#tesoreria-tarjetas')).toContainText('$3.000.000');
  await expect.poll(async () => (await tarjeta(page))?.saldoTotal).toBe(0);
  expect(await tarjeta(page)).toMatchObject({ cupoTotal: 3_000_000, cuotaMensual: 0, diaPago: 10 });
  await page.goto('/#deudas');
  await expect(page.locator('#sec-compromisos.active')).toBeVisible();
  await expect(page.locator('#sec-compromisos')).not.toContainText('terminaste');
  await expect(page.locator('#sec-compromisos')).not.toContainText('Tarjeta');
});

test('desde "¿De dónde salió?": se crea y el gasto sigue como estaba, ya con ella', async ({ page }) => {
  await abrir(page, 'dash');
  await page.locator('.nav-item--registrar').tap();
  await llenarAMano(page);
  await aLaPregunta(page, CUANTO);
  await teclas(page, '#mano-teclas', '8', '0', '000');
  await nombrar(page, 'Zapatos');
  await aLaPregunta(page, CON_QUE);
  await page.locator('#mano-form [data-hoja="cuenta"]').tap();
  await page.getByRole('button', { name: 'Agregar tarjeta de crédito' }).tap();
  await crearla(page);
  await expect(page.locator('#modal-mano[data-open]')).toBeVisible();
  await page.locator('#mano-mini [data-campo="cuotas"][data-valor="1"]').tap();
  await esperar(page, '80.000', 'Zapatos');
  await aLaPregunta(page, MAS);
  await expect(page.locator('#preg-lleva')).toContainText('con Tarjeta');
  await expect(page.locator('.fk-toast')).toHaveCount(0);
  await page.locator('#mano-pie [data-action="mano-guardar"]').tap();
  await expect.poll(async () => (await tarjeta(page))?.saldoTotal).toBe(80_000);
  const st = await leerEstado(page);
  expect(st.cuentas[0].saldo).toBe(842_000);
  expect(st.gastos[0]).toMatchObject({ monto: 80_000, consumoTC: true });
});

test('si se cierra sin crearla, vuelve al gasto', async ({ page }) => {
  await abrir(page, 'dash');
  await page.locator('.nav-item--registrar').tap();
  await llenarAMano(page);
  await aLaPregunta(page, CUANTO);
  await teclas(page, '#mano-teclas', '8', '0', '000');
  await nombrar(page, 'Zapatos');
  await aLaPregunta(page, CON_QUE);
  await page.locator('#mano-form [data-hoja="cuenta"]').tap();
  await page.getByRole('button', { name: 'Agregar tarjeta de crédito' }).tap();
  await page.locator('#modal-agregar-cuenta [data-action="modal-close"]:visible').first().tap();
  await esperar(page, '80.000', 'Zapatos');
  await expect(page.locator('#preg-lleva')).toContainText('con Nequi');
  await expect(page.locator('.fk-toast')).toHaveCount(0);
});

test('la primera compra no la deja vencida, aunque lleve meses en Finko', async ({ page }) => {
  await abrir(page, 'dash', { compromisos: [VISA] });
  await page.locator('.nav-item--registrar').tap();
  await llenarAMano(page);
  await aLaPregunta(page, CUANTO);
  await teclas(page, '#mano-teclas', '8', '0', '000');
  await nombrar(page, 'Zapatos');
  await aLaPregunta(page, CON_QUE);
  await page.locator('.preg-panel [data-valor="tc:tc"]').tap();
  await page.locator('#mano-mini [data-campo="cuotas"][data-valor="1"]').tap();
  await page.locator('#mano-pie [data-action="mano-guardar"]').tap();
  await expect.poll(async () => (await tarjeta(page)).fechaInicio).toBe('2027-01-01');
  await page.goto('/#deudas');
  const deudas = page.locator('#sec-compromisos');
  await expect(deudas).toContainText('10 de enero');
  await expect(deudas).not.toContainText(/venci/i);
});
