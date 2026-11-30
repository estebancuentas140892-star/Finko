/**
 * formularios-deuda.test.js - DEU.1 (ADR 207): los formularios de deuda del
 * lienzo "Finko · Formularios de deuda", en el teléfono de referencia
 * (393 x 873).
 *
 * - D1: desde la pestaña Deudas, Registrar abre la deuda de la puerta que se
 *   ve; sin deudas no hay pista y se pregunta "¿Con quién es?".
 * - D2: la hoja se titula con el tipo.
 * - D3: la entidad en cuatro columnas, "Otra" escrita y el tipo debajo, sin
 *   desplazar.
 * - D9 y D10: "Cómo pagas" en una fecha con el calendario de Finko, y la
 *   factura de la persona sin débito automático.
 */

import { test, expect } from '@playwright/test';
import { sembrar, estadoBase, leerEstado } from './helpers/estado.js';

test.use({ viewport: { width: 393, height: 873 } });

const hoy = new Date();
const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const CUENTA = { id: 'c1', nombre: 'Nequi', banco: 'Nequi', tipo: 'Nequi', saldo: 900_000, activa: true, fechaCreacion: '2026-01-01T00:00:00.000Z' };
const DEUDAS = [
  { id: 'd1', tipo: 'deuda-entidad', descripcion: 'Libre inversión Davivienda', categoria: 'Libre inversión', saldoTotal: 6_000_000, cuotaMensual: 400_000, frecuencia: 'Mensual', diaPago: 28, activo: true, fechaCreacion: iso(hoy) },
  { id: 'd2', tipo: 'deuda-personal', descripcion: 'Andrés', categoria: 'Familiar', saldoTotal: 800_000, cuotaMensual: 200_000, frecuencia: 'Mensual', diaPago: 28, activo: true, fechaCreacion: iso(hoy) },
];

/** Cierra la hoja con su X; si pide descartar lo escrito, lo descarta. */
async function cerrarHoja(page) {
  await page.locator('#modal-compromiso[data-open] .modal__close').click();
  const dialogo = page.locator('body > .modal-overlay[data-open]:not([id]) [data-role="confirmar"]');
  if (await dialogo.count()) await dialogo.click();
  await expect(page.locator('#modal-compromiso[data-open]')).toHaveCount(0);
}

test.describe('DEU.1a (ADR 207 D1 y D2): desde la pestaña, directo al formulario', () => {
  test('Registrar abre la deuda de la puerta que se ve, con su título', async ({ page }) => {
    await sembrar(page, estadoBase({ cuentas: [CUENTA], compromisos: DEUDAS }));
    await page.goto('/#deudas');
    await expect(page.locator('.deuda-inv__fila[data-id="d1"]')).toBeVisible({ timeout: 10_000 });
    const registrar = page.locator('.nav-item--registrar');
    await expect(registrar).toHaveAttribute('aria-label', 'Agregar deuda con una entidad');
    await registrar.click();
    const hoja = page.locator('#modal-compromiso[data-open]');
    await expect(hoja.locator('.modal__title')).toHaveText('Deuda con una entidad');
    await expect(hoja.locator('.modal__teja use')).toHaveAttribute('href', '#i-deudas');
    await expect(hoja.locator('[data-preguntas-t]')).toHaveText('¿Con qué entidad es?');
    await expect(hoja.locator('.deuda-con')).toHaveCount(0);
    await cerrarHoja(page);

    await page.locator('.deudas-puerta').nth(1).click();
    await expect(registrar).toHaveAttribute('aria-label', 'Agregar deuda con una persona');
    await registrar.click();
    await expect(hoja.locator('.modal__title')).toHaveText('Deuda con una persona');
    await expect(hoja.locator('.modal__teja use')).toHaveAttribute('href', '#i-personales');
    await expect(hoja.locator('[data-preguntas-t]')).toHaveText('¿A quién le debes?');
    await expect(hoja.locator('.preguntas__cab .etapa')).toHaveText(['Persona', 'Cuánto', 'Cómo pagas', 'Revisar']);
  });

  test('sin deudas no hay puerta: Registrar pregunta "¿Con quién es?"', async ({ page }) => {
    await sembrar(page, estadoBase({ cuentas: [CUENTA] }));
    await page.goto('/#deudas');
    await expect(page.locator('#sec-compromisos .deudas-vacio')).toBeVisible({ timeout: 10_000 });
    await page.locator('.nav-item--registrar').click();
    const hoja = page.locator('#modal-compromiso[data-open]');
    await expect(hoja.locator('[data-preguntas-t]')).toHaveText('¿Con quién es?');
    await expect(hoja.locator('.modal__title')).toHaveText('Nueva deuda');
    // Elegir el tipo le pone su título a la hoja.
    await hoja.locator('[data-tipo="deuda-personal"]').click();
    await expect(hoja.locator('.modal__title')).toHaveText('Deuda con una persona');
  });
});

test.describe('DEU.1a (ADR 207 D3): la entidad, "Otra" escrita y el tipo debajo', () => {
  test('cuatro columnas sin desplazar; escribir en "Otra" la elige y nombra la deuda', async ({ page }) => {
    await sembrar(page, estadoBase({ cuentas: [CUENTA], compromisos: DEUDAS }));
    await page.goto('/#deudas');
    await expect(page.locator('.deuda-inv__fila[data-id="d1"]')).toBeVisible({ timeout: 10_000 });
    await page.locator('.deudas-agregar').click();
    const form = page.locator('#modal-compromiso[data-open] #form-compromiso');
    await expect(form.locator('.deuda-entidad__n')).toHaveText(['Bancolombia', 'Davivienda', 'BBVA', 'Bogotá', 'Popular', 'Colpatria', 'Occidente', 'AV Villas', 'Nubank', 'Lulo Bank', 'Daviplata']);
    const columnas = await form.locator('.deuda-entidad').evaluate(el => getComputedStyle(el).gridTemplateColumns.split(' ').length);
    expect(columnas).toBe(4);
    // Todo cabe sobre "Continuar": la pista de la tarjeta, lo último.
    const pie = await page.locator('#modal-compromiso [data-preguntas-pie]').boundingBox();
    const pista = await form.locator('.deuda-sin-tarjeta').boundingBox();
    expect(pista.y + pista.height).toBeLessThanOrEqual(pie.y);

    const otra = form.locator('#comp-entidad-otra');
    await otra.fill('Cooperativa Confiar');
    await expect(form.locator('#comp-entidad-otra-radio')).toBeChecked();
    await expect(form.locator('#comp-entidad-otra-teja')).toHaveText('CC');
    await form.locator('.chip-cat', { hasText: 'Vehículo' }).click();
    await form.locator('[data-preguntas-seguir]').click();
    await expect(form.locator('.preguntas__cab .etapa').first()).toHaveText('Cooperativa Confiar');
    await expect(form.locator('[data-preguntas-s]')).toHaveText('Lo que te falta pagarle a Cooperativa Confiar, no lo que te prestaron.');
    for (const t of ['2', '0', '0', '0', '000']) await form.locator(`[data-pregunta-on] [data-tecla="${t}"]`).click();
    await form.locator('[data-preguntas-seguir]').click();
    await form.locator('#comp-cuota').fill('150000');
    await form.locator('[data-pregunta-on] [data-dia="31"]').last().click();
    await expect(form.locator('#comp-cuota-confirma')).toHaveText('Pagas $150.000 el último día de cada mes.');
    await form.locator('[data-preguntas-seguir]').click();
    // ADR 207 D6: la tasa primero, con su porqué.
    await expect(form.locator('[data-resumen-notas] .recibo__fila').first()).toContainText('Tasa de interés');
    await expect(form.locator('[data-resumen-notas] .recibo__fila').first()).toContainText('Hace más preciso tu plan');
    await form.locator('button[type="submit"]').click();
    const dialogo = page.locator('body > .modal-overlay[data-open]:not([id])');
    if (await dialogo.count()) await dialogo.locator('[data-role="confirmar"]').click();
    await expect.poll(async () => (await leerEstado(page)).compromisos?.at(-1)?.descripcion).toBe('Vehículo Cooperativa Confiar');
    expect((await leerEstado(page)).compromisos.at(-1)).toMatchObject({ saldoTotal: 2_000_000, cuotaMensual: 150_000, diaPago: 31 });
  });

  test('a 360 x 740 también van cuatro columnas, sin palabras partidas', async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 740 });
    await sembrar(page, estadoBase({ cuentas: [CUENTA], compromisos: DEUDAS }));
    await page.goto('/#deudas');
    await expect(page.locator('.deuda-inv__fila[data-id="d1"]')).toBeVisible({ timeout: 10_000 });
    await page.locator('.deudas-agregar').click();
    const form = page.locator('#modal-compromiso[data-open] #form-compromiso');
    await expect(form.locator('[data-preguntas-t]')).toHaveText('¿Con qué entidad es?');
    expect(await form.locator('.deuda-entidad').evaluate(el => getComputedStyle(el).gridTemplateColumns.split(' ').length)).toBe(4);
    const cortados = await form.locator('.deuda-entidad__n').evaluateAll(els => els.filter(e => e.scrollWidth > e.clientWidth + 1).map(e => e.textContent));
    expect(cortados).toEqual([]);
  });
});

test.describe('DEU.1c (ADR 207 D9 y D10): la deuda con una persona', () => {
  test('en una fecha, con el calendario de Finko; la factura sin débito automático', async ({ page }) => {
    await sembrar(page, estadoBase({ cuentas: [CUENTA], compromisos: DEUDAS }));
    await page.goto('/#deudas');
    await expect(page.locator('.deuda-inv__fila[data-id="d1"]')).toBeVisible({ timeout: 10_000 });
    await page.locator('.deudas-puerta').nth(1).click();
    await page.locator('.deudas-agregar').click();
    const form = page.locator('#modal-compromiso[data-open] #form-compromiso');
    const titulo = form.locator('[data-preguntas-t]');
    await form.locator('#comp-descripcion').fill('Juan Diego');
    await form.locator('.chip-cat', { hasText: 'Prestamista' }).click();
    await form.locator('[data-preguntas-seguir]').click();
    await expect(titulo).toHaveText('¿Cuánto le debes a Juan Diego?');
    await expect(form.locator('[data-preguntas-s]')).toHaveText('Lo que te falta pagarle, no lo que te prestó.');
    for (const t of ['1', '2', '0', '0', '000']) await form.locator(`[data-pregunta-on] [data-tecla="${t}"]`).click();
    await form.locator('[data-preguntas-seguir]').click();
    await expect(titulo).toHaveText('¿Cómo le vas a pagar?');
    await expect(form.locator('.deuda-seg__t')).toHaveText(['Cada mes', 'En una fecha', 'Cuando pueda']);
    // Las tres en un renglón.
    const altos = await form.locator('.deuda-seg__op').evaluateAll(els => new Set(els.map(e => Math.round(e.getBoundingClientRect().top))).size);
    expect(altos).toBe(1);
    await form.locator('.deuda-seg__op', { hasText: 'Cuando pueda' }).click();
    await expect(form.locator('#comp-como-confirma')).toHaveText('Sin cuota ni fecha: abonas cuando puedas.');
    await form.locator('.deuda-seg__op', { hasText: 'En una fecha' }).click();
    await expect(form.locator('#comp-calendario')).toBeVisible();
    await form.locator('#comp-calendario [data-calf-mover="1"]').click();
    const dia = form.locator('#comp-calendario [data-calf-dia]').nth(14);
    const fecha = await dia.getAttribute('data-calf-dia');
    await dia.click();
    await expect(form.locator('#comp-como-confirma')).toContainText('Le pagas todo el');
    await expect(form.locator('#comp-como-confirma')).toContainText(`${Number(fecha.slice(8))} de`);
    await form.locator('[data-preguntas-seguir]').click();
    await expect(titulo).toHaveText('Así queda tu deuda');
    await expect(form.locator('.preguntas__cab .etapa').nth(2)).toHaveText('En una fecha');
    // "Te prestó el": el rótulo arriba y la fecha entera, con las filas.
    await expect(form.locator('[data-resumen-filas]')).toContainText('Te prestó el');
    await expect(form.locator('[data-resumen-filas]')).toContainText(/Hoy, \d+ de [a-z]+/);
    // Sin débito automático: es de los bancos.
    await expect(form.locator('[data-resumen-notas]')).not.toContainText('Débito automático');
    await expect(form.locator('[data-resumen-notas] .recibo__fila', { hasText: 'Para pagar' })).toContainText('Llave o número de cuenta');
    // Con Prestamista, la ayuda de lo que suelen cobrar.
    await form.locator('[data-resumen-notas] .recibo__fila', { hasText: 'Te cobra interés' }).click();
    await expect(form.locator('#comp-cobra-interes-ayuda')).toBeVisible();
    await form.locator('[data-preguntas-seguir]').click();
    await form.locator('button[type="submit"]').click();
    const dialogo = page.locator('body > .modal-overlay[data-open]:not([id])');
    if (await dialogo.count()) await dialogo.locator('[data-role="confirmar"]').click();
    await expect.poll(async () => (await leerEstado(page)).compromisos?.at(-1)?.descripcion).toBe('Juan Diego');
    expect((await leerEstado(page)).compromisos.at(-1)).toMatchObject({
      tipo: 'deuda-personal', categoria: 'Prestamista particular', saldoTotal: 1_200_000,
      frecuencia: 'Única vez', fechaInicio: fecha, diaPago: Number(fecha.slice(8)),
    });
  });
});
