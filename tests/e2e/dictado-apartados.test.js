/**
 * dictado-apartados.test.js - Cuéntale a Finko en cada apartado (DIC.3,
 * ADR 243), en el navegador de verdad y con el ancho de un teléfono.
 *
 * Cubre:
 * - Fijos: el botón central abre la voz con la pista de la pestaña; lo
 *   dicho abre de una vez la factura del gasto fijo (ADR 248 D1). Nada se
 *   guarda sin confirmar; cerrarla devuelve la colilla (ADR 248 D2).
 * - Ingresos: "Cuéntaselo a Finko" lleva el sueldo dicho a la factura del
 *   ingreso fijo, con todo respondido: se guarda desde ahí.
 * - Una deuda con una persona abre en su factura, con "Cuando pueda"
 *   puesto (ADR 253 D2), y se guarda desde ahí.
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
}

/** ADR 248 D2: cerrar la factura sin guardar devuelve la colilla. */
async function volverALaColilla(page, factura) {
  await page.locator(`${factura} .modal__close`).click();
  const resultado = page.locator('#modal-escaner[data-open] [data-escaner-estado="resultado"]');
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
    await decir(page, 'Pago el arriendo, 1.200.000 pesos el 5 de cada mes');
    // ADR 248 D1: la factura del gasto fijo sale sin pasar por la colilla.
    await expect(page.locator('#modal-gasto-fijo[data-open]')).toHaveCount(1);
    const resultado = await volverALaColilla(page, '#modal-gasto-fijo');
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

  test('PAU.1 (ADR 252 D5): "Netflix cada quincena" sabe que es el 15 y el 30 y abre la factura sin preguntar', async ({ page }) => {
    await sembrar(page, estadoBase({ cuentas: [CUENTA] }));
    await page.goto('/#fijos');
    await page.waitForSelector('#sec-compromisos.active', { timeout: 10_000 });
    await page.click('.nav-item--registrar');
    await decir(page, 'Pago Netflix 22 mil cada quincena');
    const form = page.locator('#modal-gasto-fijo[data-open] #form-gasto-fijo');
    await expect(form).toBeVisible();
    await expect(form).toHaveAttribute('data-pregunta-actual', 'resumen');
    await expect(form.locator('[name="frecuencia"]')).toHaveValue('Quincenal');
    await expect(form.locator('[name="diaPago"]')).toHaveValue('15');
    await form.locator('[type="submit"]').click();
    await expect.poll(async () => (await leerEstado(page)).compromisos.length).toBe(1);
    expect((await leerEstado(page)).compromisos[0]).toMatchObject({ frecuencia: 'Quincenal', diaPago: 15, monto: 22_000 });
  });

  test('Ingresos: el sueldo dicho llega a la factura del ingreso fijo', async ({ page }) => {
    await sembrar(page, estadoBase({ cuentas: [CUENTA] }));
    await page.goto('/#tesoreria');
    await page.waitForSelector('#sec-tesoreria.active', { timeout: 10_000 });
    await page.locator('[data-action="dictar-abrir"][data-contexto="ingreso"]').first().click();
    await expect(page.locator('#modal-escaner-title')).toHaveText('Nuevo ingreso');
    await decir(page, 'me pagan el sueldo de 3 millones cada mes el 30');
    const form = page.locator('#modal-ingreso[data-open] #form-ingreso');
    await expect(form).toBeVisible();
    await expect(form.locator('[name="monto"]')).toHaveValue('3.000.000');
    await expect(form.locator('[name="descripcion"]')).toHaveValue('Sueldo');
    await expect(form).toHaveAttribute('data-pregunta-actual', 'resumen');
    expect((await leerEstado(page)).ingresos ?? []).toHaveLength(0);
  });

  test('una deuda con una persona abre en su factura, lista; "¿Va en otro lado?" cambia el apartado', async ({ page }) => {
    await sembrar(page, estadoBase({ cuentas: [CUENTA] }));
    await page.goto('/#gast');
    await page.waitForSelector('#sec-gast.active', { timeout: 10_000 });
    await page.click('.nav-item--registrar');
    await decir(page, 'le debo a mi mamá 500 mil');
    await expect(page.locator('#modal-compromiso[data-open]')).toHaveCount(1);
    const resultado = await volverALaColilla(page, '#modal-compromiso');
    await expect(resultado).toHaveAttribute('data-apartado', 'nueva-deuda');
    await expect(resultado.locator('.escaner__campo', { hasText: 'Con' }).first()).toContainText('Mamá');

    // Elegir otro apartado abre su factura (ADR 248 D1); cerrarla, la colilla de ese apartado.
    await resultado.locator('[data-action="dictar-apartado"][data-apartado="gasto"]').click();
    await expect(page.locator('#modal-gasto[data-open]')).toHaveCount(1);
    const deGasto = await volverALaColilla(page, '#modal-gasto');
    await expect(deGasto).toHaveAttribute('data-apartado', 'gasto');
    await deGasto.locator('[data-action="dictar-apartado"][data-apartado="nueva-deuda"]').click();

    const form = page.locator('#modal-compromiso[data-open] #form-compromiso');
    await expect(form).toBeVisible();
    await expect(form.locator('[name="descripcion"]')).toHaveValue('Mamá');
    await expect(form.locator('[name="saldoTotal"]')).toHaveValue('500.000');
    // ADR 253 D2: sin cuota ni día, "Cuando pueda": nada que preguntar, abre en la factura.
    await expect(form.locator('[name="formaPago"]:checked')).toHaveValue('cuando');
    await expect(form).toHaveAttribute('data-pregunta-actual', 'resumen');
    expect((await leerEstado(page)).compromisos).toHaveLength(0);
    await form.locator('[type="submit"]').click();
    await expect.poll(async () => (await leerEstado(page)).compromisos.length).toBe(1);
    expect((await leerEstado(page)).compromisos[0]).toMatchObject({ tipo: 'deuda-personal', descripcion: 'Mamá', categoria: 'Familiar' });
  });

  test('ADR 253: el sueldo de cada quincena abre la factura con el 15 y el 30, sin preguntar', async ({ page }) => {
    await sembrar(page, estadoBase({ cuentas: [CUENTA] }));
    await page.goto('/#tesoreria');
    await page.waitForSelector('#sec-tesoreria.active', { timeout: 10_000 });
    await page.locator('[data-action="dictar-abrir"][data-contexto="ingreso"]').first().click();
    await decir(page, 'me pagan el sueldo cada quincena 1.500.000');
    const form = page.locator('#modal-ingreso[data-open] #form-ingreso');
    await expect(form).toBeVisible();
    await expect(form).toHaveAttribute('data-pregunta-actual', 'resumen');
    await expect(form.locator('[name="diaPago"]')).toHaveValue('15');
    await form.locator('[type="submit"]').click();
    await expect.poll(async () => ((await leerEstado(page)).ingresos ?? []).length).toBe(1);
    expect((await leerEstado(page)).ingresos[0]).toMatchObject({ categoria: 'Salario', frecuencia: 'Quincenal', monto: 1_500_000, diaPago: 15 });
  });
});
