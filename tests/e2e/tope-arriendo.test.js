/**
 * tope-arriendo.test.js - cuánto puede subir el arriendo (ARR.1, ADR 297).
 *
 * Cubre en el navegador, en el teléfono y en los tres niveles:
 * - Principiante: la frase, el valor nuevo y "Actualizar"; se deshace.
 * - Intermedio: el porcentaje; "Otro valor" avisa en ámbar si pasa la ley
 *   y se deja guardar igual.
 * - Avanzado: cómo se calcula y la ley; la ficha del fijo dice cuándo se
 *   cumple el contrato y el tope.
 * - Sin el mes del contrato, se pide como un dato que falta.
 * - El arriendo que se cobra, con su nombre.
 * - En 320 px nada se sale de la pantalla.
 *
 * Reloj fijo en el 22 de diciembre de 2026: el contrato de Laura se cumple
 * el 30 y sube con el IPC de 2025 (5,10 %): de $1.350.000 a $1.418.850.
 */

import { test, expect } from '@playwright/test';
import { estadoBase, leerEstado, sembrar } from './helpers/estado.js';
import { cosa } from './helpers/inicio.js';

const HOY = new Date('2026-12-22T10:00:00');
const CUENTA = { id: 'c1', nombre: 'Nequi', banco: 'Nequi', tipo: 'Nequi', saldo: 5_000_000, activa: true, fechaCreacion: '2025-01-01T00:00:00.000Z' };
const ARRIENDO = {
  id: 'k1', descripcion: 'Arriendo', tipo: 'fijo', categoria: 'Arriendo', monto: 1_350_000, frecuencia: 'Mensual', diaPago: 30,
  activo: true, fechaCreacion: '2026-11-01T15:00:00.000Z', contratoDesde: '2024-12',
};
// El de noviembre ya se pagó: el siguiente es el del 30, el primero con el valor nuevo.
const PAGO = { id: 'g1', compromisoId: 'k1', categoria: 'Arriendo', monto: 1_350_000, fecha: '2026-11-30', cuentaId: 'c1' };

const laura = (nivel, o = {}) => estadoBase({
  perfil: { nombre: 'Laura', smmlv: 1750905 }, cuentas: [CUENTA], compromisos: [ARRIENDO], gastos: [PAGO], config: { nivel }, ...o,
});

async function abrir(page, estado) {
  await page.clock.setFixedTime(HOY);
  await sembrar(page, estado);
  await page.goto('/#dash');
  await page.waitForSelector('#sec-dash.active', { timeout: 10_000 });
}

const fila = page => cosa(page, 'arriendo:k1:2026');
const fijo = async page => (await leerEstado(page)).compromisos.find(c => c.id === 'k1');

test.describe('ARR.1 - el tope del arriendo (ADR 297)', () => {
  test.use({ viewport: { width: 393, height: 852 } });

  test('Principiante: la frase, el valor y un toque; se deshace', async ({ page }) => {
    await abrir(page, laura('principiante'));
    await expect(fila(page).locator('.gru-cosa__que')).toHaveText('Tu arriendo puede subir hasta');
    await expect(fila(page).locator('.gru-cosa__monto')).toHaveText('$1.418.850');
    await expect(fila(page).locator('.gru-cosa__dato')).toHaveText('Desde el 30 de diciembre');
    await fila(page).locator('[data-action="resolver-subir-arriendo"]').click();
    await expect(page.locator('.fk-toast')).toContainText('Actualizaste tu arriendo');
    await expect.poll(async () => (await fijo(page)).monto).toBe(1_418_850);
    await expect(fila(page)).toHaveCount(0);
    await page.locator('.fk-toast__accion').click();
    await expect.poll(async () => (await fijo(page)).monto).toBe(1_350_000);
    await expect(fila(page)).toHaveCount(1);
  });

  test('Intermedio: el porcentaje; "Otro valor" avisa si pasa la ley y guarda igual', async ({ page }) => {
    await abrir(page, laura('intermedio'));
    await expect(fila(page)).toContainText('Sube 5,10 %, lo que subieron los precios en 2025');
    await fila(page).locator('[data-action="resolver-arriendo"]').click();
    const hoja = page.locator('#modal-resolver[data-open]');
    await expect(hoja).toContainText('Lo máximo que permite la ley es $1.418.850.');
    await hoja.locator('#resolver-arriendo').fill('1.400.000');
    await expect(hoja.locator('#resolver-arriendo-aviso')).toBeEmpty();
    await hoja.locator('#resolver-arriendo').fill('1.500.000');
    await expect(hoja.locator('#resolver-arriendo-aviso')).toContainText('Es más de lo que permite la ley ($1.418.850)');
    await hoja.locator('[data-action="resolver-guardar-arriendo"]').click();
    await expect.poll(async () => (await fijo(page)).monto).toBe(1_500_000);
    expect((await fijo(page)).aumentoRevisado).toBe(2026);
    await expect(page.locator('#modal-resolver[data-open]')).toHaveCount(0);
    await expect(fila(page)).toHaveCount(0);
  });

  test('Avanzado: cómo se calcula; la ficha del fijo dice el contrato y el tope', async ({ page }) => {
    await abrir(page, laura('avanzado'));
    await expect(fila(page)).toContainText('IPC de 2025 (5,10 %), como dice la Ley 820 de 2003');
    await page.goto('/#fijos');
    await page.locator('#sec-compromisos [data-action="fijo-ver"][data-id="k1"]').first().click({ timeout: 10_000 });
    const ficha = page.locator('#modal-fijo[data-open]');
    await expect(ficha.locator('[data-hoja="contrato"]')).toContainText('Contrato: cada 30 de diciembre');
    await expect(ficha).toContainText('puede subir hasta $1.418.850');
    await ficha.locator('[data-hoja="contrato"]').click();
    await page.locator('#fijo-mini [data-action="fijo-contrato"][data-campo="vivienda"][data-valor=""]').click();
    await page.locator('#fijo-mini [data-action="fijo-guardar-contrato"]').click();
    await expect.poll(async () => (await fijo(page)).noEsVivienda).toBe(true);
    await expect(ficha.locator('[data-hoja="contrato"]')).toContainText('Local u oficina');
    await expect(ficha).not.toContainText('puede subir hasta');
  });

  test('sin el mes del contrato, lo pide una vez y lo guarda', async ({ page }) => {
    await abrir(page, laura('intermedio', { compromisos: [{ ...ARRIENDO, contratoDesde: undefined }] }));
    const falta = cosa(page, 'dato:contrato:k1');
    await expect(falta).toContainText('Falta el mes en que empezó tu arriendo');
    await falta.locator('[data-action="resolver-contrato"]').click();
    const hoja = page.locator('#modal-resolver[data-open]');
    await hoja.locator('[data-campo="mes"][data-valor="2"]').click();
    await hoja.locator('[data-campo="anio"][data-valor="2025"]').click();
    await expect(hoja).toContainText('Se cumple cada 28 de febrero');
    await hoja.locator('[data-action="resolver-guardar-contrato"]').click();
    await expect.poll(async () => (await fijo(page)).contratoDesde).toBe('2025-02');
    await expect(falta).toHaveCount(0);
  });

  test('el arriendo que se cobra, con su nombre', async ({ page }) => {
    const ingreso = { id: 'i1', descripcion: 'Arriendo apartamento', categoria: 'Arriendo', monto: 900_000, frecuencia: 'Mensual', diaPago: 30, activo: true, fechaCreacion: '2025-01-01T00:00:00.000Z', contratoDesde: '2024-12' };
    await abrir(page, laura('intermedio', { compromisos: [], gastos: [], ingresos: [ingreso] }));
    const cobra = cosa(page, 'arriendo:i1:2026');
    await expect(cobra).toContainText('El arriendo apartamento puede subir hasta $945.900');
    await expect(cobra).toContainText('Desde el 30 de diciembre');
    await cobra.locator('[data-action="resolver-subir-arriendo"]').click();
    await expect.poll(async () => (await leerEstado(page)).ingresos[0].monto).toBe(945_900);
  });
});

test.describe('ARR.1 - en 320 px', () => {
  test.use({ viewport: { width: 320, height: 640 } });

  test('la fila y la hoja caben sin salirse', async ({ page }) => {
    await abrir(page, laura('avanzado'));
    await expect(fila(page)).toBeVisible();
    const sobra = () => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(await sobra()).toBe(0);
    await fila(page).locator('[data-action="resolver-arriendo"]').click();
    await page.locator('#resolver-arriendo').fill('1.500.000');
    const hoja = await page.locator('#modal-resolver[data-open] .modal').evaluate(el => el.scrollWidth - el.clientWidth);
    expect(hoja).toBe(0);
  });
});
