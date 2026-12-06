/**
 * ahorro-aportar-fondo.test.js - AHO.4e (ADR 216 D8; antes AHO.1f): en el
 * teléfono, aportar al fondo y tu compromiso son la tarjeta viva. Aportar:
 * "Apartas" con "Sigue en tus cuentas", las fichas "Tu compromiso" y "Lo
 * que falta", los meses que se llenan, "Cubres hasta el ... · N días más",
 * la fecha de hoy y "+ Nota" en una fila; un toque aporta. Tu compromiso:
 * una pregunta con "Sugerido" y "Sin compromiso", el camino a tus meses y
 * "Guardar compromiso" o "Quitar compromiso".
 */

import { test, expect } from '@playwright/test';
import { sembrar, estadoBase } from './helpers/estado.js';

test.use({ viewport: { width: 390, height: 844 } });

const CUENTAS = [
  { id: 'c1', nombre: 'Bancolombia', banco: 'Bancolombia', tipo: 'Ahorros', saldo: 3_000_000, activa: true, fechaCreacion: '2026-01-01T00:00:00.000Z' },
];
const INGRESOS = [
  { id: 'i1', descripcion: 'Salario', monto: 4_000_000, frecuencia: 'Quincenal', diaPago: 15, activo: true, fechaCreacion: '2026-01-01' },
];
const COMPROMISOS = [
  { id: 'f1', tipo: 'fijo', descripcion: 'Arriendo', monto: 1_850_200, categoria: 'Arriendo', frecuencia: 'Mensual', diaPago: 5, activo: true, fechaCreacion: '2026-01-01' },
];
const AHORRO = (compromisoMensual = 150_000) => ({ fondoEmergencia: { activo: true, metaMeses: 3, montoActual: 2_400_000 }, aportes: [], compromisoMensual });

const estado = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('fk_v1')));

async function abrirAporte(page, datos = {}) {
  await sembrar(page, estadoBase({ cuentas: CUENTAS, ingresos: INGRESOS, compromisos: COMPROMISOS, ahorro: AHORRO(), ...datos }));
  await page.goto('/#fondo');
  await page.waitForSelector('#sec-fondo.active', { timeout: 10_000 });
  await page.locator('.fondo-movil [data-action="ahorro-nuevo-aporte"]').click();
  return page.locator('#form-aporte');
}

async function abrirCompromiso(page, datos = {}) {
  await sembrar(page, estadoBase({ cuentas: CUENTAS, ingresos: INGRESOS, compromisos: COMPROMISOS, ahorro: AHORRO(), ...datos }));
  await page.goto('/#fondo');
  await page.waitForSelector('#sec-fondo.active', { timeout: 10_000 });
  await page.locator('#sec-fondo [data-action="ahorro-editar-compromiso"]:visible').first().click();
  return page.locator('#form-compromiso');
}

test.describe('AHO.4e (ADR 216 D8): aportar al fondo con la tarjeta viva', () => {
  test('tu compromiso viene puesto; con $300.000 ganas 5 días, lo cumples y un toque aporta', async ({ page }) => {
    const form = await abrirAporte(page);
    const hoja = page.locator('#modal-ahorro');
    await expect(hoja.locator('.modal__title')).toHaveText('Aportar al fondo');
    await expect(form).toHaveAttribute('data-pregunta-actual', 'monto');
    await expect(form.locator('#aporte-monto')).toBeHidden();
    await expect(form.locator('.tviva__pill--cuentas')).toHaveText('Sigue en tus cuentas');
    await expect(form.locator('[data-pregunta-on] .atajo-monto__k')).toHaveText(['Tu compromiso', 'Lo que falta']);
    await expect(form.locator('#aporte-fondo-papel-monto .tviva__big')).toHaveText('$150.000');
    await expect(form.locator('#aporte-fondo-fecha-b .fondo-aporta__larga')).toContainText('Hoy, ');
    await expect(form.locator('[data-preguntas-seguir]')).toHaveText('Aportar $150.000');

    const teclado = (t) => form.locator(`[data-pregunta-on] [data-tecla="${t}"]`).click();
    for (let i = 0; i < 7; i++) await teclado('borrar');
    await expect(form.locator('[data-preguntas-seguir]')).toHaveClass(/preguntas__seguir--apagado/);
    await expect(form.locator('#aporte-fondo-papel-monto .tviva__sub')).toHaveText('Escribe la cifra o toca una ficha');
    for (const t of ['3', '0', '0', '000']) await teclado(t);
    await expect(form.locator('#aporte-fondo-papel-monto .tviva__big')).toHaveText('$300.000');
    await expect(form.locator('#aporte-fondo-viva-bloques .tviva-bloques')).toHaveAttribute('aria-label', 'Pasas de 1 mes y 9 días a 1 mes y 14 días de 3 meses');
    const lineas = form.locator('#aporte-fondo-viva-lineas .tviva__linea');
    await expect(lineas.first()).toContainText(' · 5 días más');
    await expect(lineas.nth(1)).toHaveText('Cumples tu compromiso de la quincena');
    await expect(form.locator('[data-preguntas-seguir]')).toHaveText('Aportar $300.000');
    await form.locator('[data-preguntas-seguir]').click();

    await expect.poll(async () => (await estado(page)).ahorro.aportes.length).toBe(1);
    const s = await estado(page);
    expect(s.ahorro.aportes[0].monto).toBe(300_000);
    expect(s.cuentas[0].saldo).toBe(3_000_000);
    const aviso = page.locator('.fk-toast').last();
    await expect(aviso.locator('.fk-toast__titulo')).toHaveText('Apartaste $300.000 para el fondo');
    await expect(aviso.locator('.fk-toast__detalle')).toContainText(' · sigue en tus cuentas');
  });

  test('la fecha se toca en la fila: el calendario elige y la tarjeta completa la dice', async ({ page }) => {
    const form = await abrirAporte(page);
    await form.locator('#aporte-fondo-fecha-b').click();
    await expect(form).toHaveAttribute('data-pregunta-actual', 'fecha');
    await expect(form.locator('[data-preguntas-t]')).toHaveText('¿Cuándo lo apartaste?');
    await expect(form.locator('[data-aporte-hoy]')).toHaveAttribute('aria-pressed', 'true');
    const dia = form.locator('#aporte-calendario [data-calf-dia]:not(.calf__dia--hoy)').first();
    const iso = await dia.getAttribute('data-calf-dia');
    await dia.click();
    await expect(form).toHaveAttribute('data-pregunta-actual', 'resumen');
    const fila = form.locator('#aporte-fondo-papel-fecha');
    await expect(fila).toBeVisible();
    await expect(fila.locator('.papel__v-fila')).not.toContainText('Hoy');
    await expect(form.locator('button[type="submit"]')).toHaveText('Aportar $150.000');
    await form.locator('button[type="submit"]').click();
    await expect.poll(async () => (await estado(page)).ahorro.aportes[0]?.fecha).toBe(iso);
  });

  test('"+ Nota" en la fila: la nota queda en la tarjeta completa y se guarda', async ({ page }) => {
    const form = await abrirAporte(page);
    await form.locator('#aporte-fondo-nota-b').click();
    await expect(form).toHaveAttribute('data-pregunta-actual', 'nota');
    await form.locator('#aporte-nota').fill('Prima de diciembre');
    await form.locator('[data-preguntas-seguir]').click();
    await expect(form).toHaveAttribute('data-pregunta-actual', 'resumen');
    await expect(form.locator('#aporte-fondo-papel-nota .papel__v-fila')).toHaveText('Prima de diciembre');
    await form.locator('button[type="submit"]').click();
    await expect.poll(async () => (await estado(page)).ahorro.aportes[0]?.nota).toBe('Prima de diciembre');
  });
});

test.describe('AHO.4e (ADR 216 D8): tu compromiso con la tarjeta viva', () => {
  test('cada quincena: la cifra de hoy, el camino a tus 3 meses y "Guardar compromiso"', async ({ page }) => {
    const form = await abrirCompromiso(page);
    await expect(page.locator('#modal-ahorro .modal__title')).toHaveText('Tu compromiso');
    await expect(form).toHaveAttribute('data-pregunta-actual', 'monto');
    await expect(form.locator('[data-preguntas-t]')).toHaveText('¿Cuánto quieres apartar cada quincena?');
    await expect(form.locator('#compromiso-viva-k')).toHaveText('Cada quincena apartas');
    await expect(form.locator('#compromiso-viva-cifra .tviva__big')).toHaveText('$150.000');
    await expect(form.locator('#compromiso-viva-cifra .tviva__sub')).toHaveText('Esta quincena llevas $0');
    await expect(form.locator('[data-pregunta-on] .atajo-monto__k')).toHaveText(['Sugerido', 'Sin compromiso']);
    await expect(form.locator('.tviva-camino__plan')).toContainText(' · en 22 quincenas');

    const teclado = (t) => form.locator(`[data-pregunta-on] [data-tecla="${t}"]`).click();
    for (let i = 0; i < 7; i++) await teclado('borrar');
    for (const t of ['3', '0', '0', '000']) await teclado(t);
    await expect(form.locator('.tviva-camino__plan')).toContainText('Llegas a tus 3 meses hacia ');
    await expect(form.locator('.tviva-camino__plan')).toContainText(' · en 11 quincenas');
    await expect(form.locator('[data-preguntas-seguir]')).toHaveText('Guardar compromiso');
    await form.locator('[data-preguntas-seguir]').click();

    await expect.poll(async () => (await estado(page)).ahorro.compromisoMensual).toBe(300_000);
    const aviso = page.locator('.fk-toast').last();
    await expect(aviso.locator('.fk-toast__titulo')).toHaveText('Tu compromiso: $300.000 cada quincena');
    await expect(aviso.locator('.fk-toast__detalle')).toHaveText('Te avisamos en Inicio si falta');
  });

  test('"Sin compromiso" deja $0 y el botón dice "Quitar compromiso"', async ({ page }) => {
    const form = await abrirCompromiso(page);
    await form.locator('[data-pregunta-on] [data-atajo-monto="0"]').click();
    await expect(form.locator('#compromiso-viva-camino')).toHaveText('Sin compromiso: Finko no te recuerda apartar.');
    await expect(form.locator('[data-preguntas-seguir]')).toHaveText('Quitar compromiso');
    await form.locator('[data-preguntas-seguir]').click();
    await expect.poll(async () => (await estado(page)).ahorro.compromisoMensual).toBe(0);
    await expect(page.locator('.fk-toast').last().locator('.fk-toast__titulo')).toHaveText('Quitaste el compromiso');
  });

  test('sin ingresos ni compromiso: vacío y apagado; "Afinar con tu ingreso" trae el sugerido', async ({ page }) => {
    const form = await abrirCompromiso(page, { ingresos: [], ahorro: AHORRO(0) });
    await expect(form.locator('[data-preguntas-t]')).toHaveText('¿Cuánto quieres apartar cada mes?');
    await expect(form.locator('[data-preguntas-seguir]')).toHaveClass(/preguntas__seguir--apagado/);
    await expect(form.locator('[data-pregunta-on] [data-atajo-monto="0"]')).toHaveCount(0);
    await form.locator('.compromiso-afinar').click();
    await expect(form).toHaveAttribute('data-pregunta-actual', 'ingreso');
    for (const t of ['2', '000', '000']) await form.locator(`[data-pregunta-on] [data-tecla="${t}"]`).click();
    await form.locator('[data-preguntas-seguir]').click();
    await expect(form).toHaveAttribute('data-pregunta-actual', 'monto');
    await expect(form.locator('[data-pregunta-on] .atajo-monto__k')).toHaveText(['Sugerido']);
    await form.locator('[data-pregunta-on] .atajo-monto').first().click();
    await expect(form.locator('[data-preguntas-seguir]')).not.toHaveClass(/preguntas__seguir--apagado/);
    await form.locator('[data-preguntas-seguir]').click();
    await expect.poll(async () => (await estado(page)).ahorro.compromisoMensual).toBeGreaterThan(0);
    expect((await estado(page)).ingresos).toEqual([]);
  });
});
