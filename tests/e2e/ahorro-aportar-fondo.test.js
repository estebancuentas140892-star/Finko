/**
 * ahorro-aportar-fondo.test.js - AHO.1f (ADR 212 D9): en el teléfono,
 * aportar al fondo se hace en papel y teclado: la libreta verde con el sello
 * "FONDO", "Apartas" con las fichas "Tu compromiso" y "Lo que falta", los
 * días que ganas con la barra partida, el compromiso, "No sale de tus
 * cuentas" y la fecha; el botón dice la cifra.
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
const AHORRO = { fondoEmergencia: { activo: true, metaMeses: 3, montoActual: 2_400_000 }, aportes: [], compromisoMensual: 150_000 };

const estado = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('fk_v1')));

test.describe('AHO.1f (ADR 212 D9): aportar al fondo en papel', () => {
  test('tu compromiso viene puesto; con $300.000 ganas 5 días y lo cumples; "No sale de tus cuentas"', async ({ page }) => {
    await sembrar(page, estadoBase({ cuentas: CUENTAS, ingresos: INGRESOS, compromisos: COMPROMISOS, ahorro: AHORRO }));
    await page.goto('/#fondo');
    await page.waitForSelector('#sec-fondo.active', { timeout: 10_000 });
    await page.locator('.fondo-movil [data-action="ahorro-nuevo-aporte"]').click();

    const hoja = page.locator('#modal-ahorro');
    const form = hoja.locator('#form-aporte');
    await expect(hoja.locator('.modal__title')).toHaveText('Aportar al fondo');
    await expect(form).toHaveAttribute('data-pregunta-actual', 'monto');
    await expect(form.locator('#aporte-monto')).toBeHidden();
    await expect(form.locator('[data-pregunta-on] .atajo-monto__k')).toHaveText(['Tu compromiso', 'Lo que falta']);
    await expect(form.locator('#aporte-fondo-papel-monto .papel__monto')).toHaveText('$150.000');

    const teclado = (t) => form.locator(`[data-pregunta-on] [data-tecla="${t}"]`).click();
    for (let i = 0; i < 7; i++) await teclado('borrar');
    for (const t of ['3', '0', '0', '000']) await teclado(t);
    await expect(form.locator('#aporte-fondo-papel-monto .papel__monto')).toHaveText('$300.000');
    await expect(form.locator('.aporte-papel__lect')).toContainText('5 días más');
    await expect(form.locator('.aporte-papel__tramos')).toHaveAttribute('aria-label', 'Pasas de 1 mes y 9 días a 1 mes y 14 días de 3 meses');
    await form.locator('[data-preguntas-seguir]').click();

    await expect(form).toHaveAttribute('data-pregunta-actual', 'resumen');
    const compromiso = form.locator('#aporte-fondo-papel-compromiso');
    await expect(compromiso.locator('.papel__v-fila')).toHaveText('Con esto lo cumples');
    await expect(compromiso).toHaveClass(/fondo-papel__ren--ok/);
    await expect(form.locator('.aporte-papel')).toContainText('No sale de tus cuentas');
    await expect(form.locator('#aporte-fondo-papel-fecha .papel__v-fila')).toContainText('Hoy, ');
    await expect(form.locator('.papel__mas-t')).toHaveText(['Nota']);
    await expect(form.locator('button[type="submit"]')).toHaveText('Aportar $300.000');
    await form.locator('button[type="submit"]').click();

    await expect.poll(async () => (await estado(page)).ahorro.aportes.length).toBe(1);
    const s = await estado(page);
    expect(s.ahorro.aportes[0].monto).toBe(300_000);
    expect(s.cuentas[0].saldo).toBe(3_000_000);
  });

  test('la fecha se toca para cambiarla', async ({ page }) => {
    await sembrar(page, estadoBase({ cuentas: CUENTAS, ingresos: INGRESOS, compromisos: COMPROMISOS, ahorro: AHORRO }));
    await page.goto('/#fondo');
    await page.waitForSelector('#sec-fondo.active', { timeout: 10_000 });
    await page.locator('.fondo-movil [data-action="ahorro-nuevo-aporte"]').click();
    const form = page.locator('#form-aporte');
    await form.locator('[data-preguntas-seguir]').click();
    await expect(form).toHaveAttribute('data-pregunta-actual', 'resumen');
    await form.locator('#aporte-fondo-papel-fecha').click();
    await expect(form).toHaveAttribute('data-pregunta-actual', 'fecha');
    await expect(form.locator('[data-preguntas-t]')).toHaveText('¿Cuándo lo apartaste?');
  });
});
