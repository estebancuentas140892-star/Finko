/**
 * dictado-apartados.test.js - Cuéntale a Finko en cada apartado (DIC.3,
 * ADR 243), en el navegador de verdad y con el ancho de un teléfono.
 *
 * Cubre:
 * - Fijos: el botón central abre la voz con la pista de la pestaña; lo
 *   dicho arma la colilla del gasto fijo y "Crear el gasto fijo" abre su
 *   formulario lleno. Nada se guarda sin confirmar.
 * - Ingresos: "Cuéntaselo a Finko" lleva el sueldo dicho a la factura del
 *   ingreso fijo, con todo respondido: se guarda desde ahí.
 * - Una deuda con una persona abre en lo primero que falta.
 * - "¿Va en otro lado?" cambia el apartado.
 */

import { test, expect } from '@playwright/test';
import { sembrar, estadoBase, leerEstado } from './helpers/estado.js';

test.use({ viewport: { width: 390, height: 844 } });

const CUENTA = { id: 'bc', nombre: 'Ahorros', banco: 'Bancolombia', tipo: 'Ahorros', saldo: 1_000_000, activa: true, fechaCreacion: '2026-01-01' };

async function decir(page, texto) {
  const hoja = page.locator('#modal-escaner[data-open]');
  await expect(hoja.locator('[data-escaner-estado="dictar"]')).toBeVisible();
  await hoja.locator('#escaner-dictado').fill(texto);
  await hoja.locator('[data-escaner-form-dictado] [type="submit"]').click();
  const resultado = hoja.locator('[data-escaner-estado="resultado"]');
  await expect(resultado).toBeVisible();
  return resultado;
}

test.describe('Cuéntale a Finko en cada apartado (ADR 243)', () => {
  test('Fijos: la voz arma el gasto fijo y abre su formulario lleno, sin guardarlo', async ({ page }) => {
    await sembrar(page, estadoBase({ cuentas: [CUENTA] }));
    await page.goto('/#fijos');
    await page.waitForSelector('#sec-compromisos.active', { timeout: 10_000 });
    await page.click('.nav-item--registrar');
    await expect(page.locator('#modal-escaner-title')).toHaveText('Nuevo gasto fijo');
    const resultado = await decir(page, 'Pago el arriendo, 1.200.000 pesos el 5 de cada mes');
    await expect(resultado).toHaveAttribute('data-apartado', 'nuevo-fijo');
    await expect(resultado.locator('.escaner__apartado')).toContainText('Gasto fijo nuevo');
    await expect(resultado.locator('.escaner__total-valor')).toHaveText('$1.200.000');
    await expect(resultado.locator('.escaner__campo', { hasText: 'Qué es' })).toContainText('Arriendo');
    await expect(resultado.locator('.escaner__campo', { hasText: 'Día de pago' })).toContainText('5');

    await resultado.locator('[data-target-action="comp-nuevo-fijo-con-datos"]').click();
    const form = page.locator('#modal-gasto-fijo[data-open] #form-gasto-fijo');
    await expect(form).toBeVisible();
    await expect(form.locator('[name="monto"]')).toHaveValue('1.200.000');
    await expect(form.locator('[name="categoria"]:checked')).toHaveValue('Arriendo');
    await expect(form.locator('[name="diaPago"]')).toHaveValue('5');
    // Con todo respondido, el papel ya es la factura para revisar y guardar.
    await expect(form).toHaveAttribute('data-pregunta-actual', 'resumen');
    expect((await leerEstado(page)).compromisos).toHaveLength(0);
    await form.locator('[type="submit"]').click();
    await expect.poll(async () => (await leerEstado(page)).compromisos.length).toBe(1);
    expect((await leerEstado(page)).compromisos[0]).toMatchObject({ tipo: 'fijo', categoria: 'Arriendo', monto: 1_200_000, diaPago: 5 });
  });

  test('Ingresos: el sueldo dicho llega a la factura del ingreso fijo', async ({ page }) => {
    await sembrar(page, estadoBase({ cuentas: [CUENTA] }));
    await page.goto('/#tesoreria');
    await page.waitForSelector('#sec-tesoreria.active', { timeout: 10_000 });
    await page.locator('[data-action="dictar-abrir"][data-contexto="ingreso"]').first().click();
    await expect(page.locator('#modal-escaner-title')).toHaveText('Nuevo ingreso');
    const resultado = await decir(page, 'me pagan el sueldo de 3 millones cada mes el 30');
    await expect(resultado).toHaveAttribute('data-apartado', 'ingreso-fijo');
    await resultado.locator('[data-escaner-registra][data-target-action="nuevo-ingreso"]').click();
    const form = page.locator('#modal-ingreso[data-open] #form-ingreso');
    await expect(form).toBeVisible();
    await expect(form.locator('[name="monto"]')).toHaveValue('3.000.000');
    await expect(form.locator('[name="descripcion"]')).toHaveValue('Sueldo');
    await expect(form).toHaveAttribute('data-pregunta-actual', 'resumen');
    expect((await leerEstado(page)).ingresos ?? []).toHaveLength(0);
  });

  test('una deuda con una persona abre en lo primero que falta; "¿Va en otro lado?" cambia el apartado', async ({ page }) => {
    await sembrar(page, estadoBase({ cuentas: [CUENTA] }));
    await page.goto('/#gast');
    await page.waitForSelector('#sec-gast.active', { timeout: 10_000 });
    await page.click('.nav-item--registrar');
    const resultado = await decir(page, 'le debo a mi mamá 500 mil');
    await expect(resultado).toHaveAttribute('data-apartado', 'nueva-deuda');
    await expect(resultado.locator('.escaner__campo', { hasText: 'Con' }).first()).toContainText('Mamá');

    await resultado.locator('[data-action="dictar-apartado"][data-apartado="gasto"]').click();
    await expect(resultado).toHaveAttribute('data-apartado', 'gasto');
    await expect(resultado.locator('[data-escaner-registra][data-target-action="nuevo-gasto"]')).toBeVisible();
    await resultado.locator('[data-action="dictar-apartado"][data-apartado="nueva-deuda"]').click();

    await resultado.locator('[data-target-action="comp-nueva-deuda-con-datos"]').click();
    const form = page.locator('#modal-compromiso[data-open] #form-compromiso');
    await expect(form).toBeVisible();
    await expect(form.locator('[name="descripcion"]')).toHaveValue('Mamá');
    await expect(form.locator('[name="saldoTotal"]')).toHaveValue('500.000');
    // Falta cómo le vas a pagar: el formulario abre ahí, no desde el principio.
    await expect(form).toHaveAttribute('data-pregunta-actual', 'como');
    expect((await leerEstado(page)).compromisos).toHaveLength(0);
  });
});
