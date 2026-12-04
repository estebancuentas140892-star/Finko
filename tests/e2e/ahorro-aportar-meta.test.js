/**
 * ahorro-aportar-meta.test.js - AHO.1e (ADR 212 D8): en el teléfono, aportar
 * a una meta se hace en papel y teclado: la libreta con el sello "APORTE",
 * "Aportas" con las fichas "Tu cuota" y "Lo que falta", el antes y el después
 * con su barra y, al final, "Sale de" con lo que le queda y "Aportar $X".
 */

import { test, expect } from '@playwright/test';
import { sembrar, estadoBase } from './helpers/estado.js';

test.use({ viewport: { width: 390, height: 844 } });

const CUENTAS = [
  { id: 'c1', nombre: 'Bancolombia', banco: 'Bancolombia', tipo: 'Ahorros', saldo: 3_000_000, activa: true, fechaCreacion: '2026-01-01T00:00:00.000Z' },
  { id: 'c2', nombre: 'Nequi', banco: 'Nequi', tipo: 'Nequi', saldo: 342_500, activa: true, fechaCreacion: '2026-01-01T00:00:00.000Z' },
];
const INGRESOS = [
  { id: 'i1', descripcion: 'Salario', monto: 4_000_000, frecuencia: 'Quincenal', diaPago: 15, activo: true, fechaCreacion: '2026-01-01' },
];

/** Fecha local a N días de hoy (no UTC: ver pruebas con fecha). */
function enDias(n) {
  const d = new Date();
  d.setHours(12, 0, 0, 0);
  d.setDate(d.getDate() + n);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

const META = {
  id: 'm1', nombre: 'Viaje a Cartagena', montoObjetivo: 2_500_000, montoActual: 2_010_000, fechaLimite: enDias(200),
  categoria: 'Viajes', nota: '', completada: false, planAportes: [], aportes: [],
  guardadoEn: { cuentaId: 'c2', bolsillo: 'Viaje' }, fechaCreacion: '2026-01-01T00:00:00.000Z',
};

const estado = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('fk_v1')));

test.describe('AHO.1e (ADR 212 D8): aportar a una meta en papel', () => {
  test('la cuota viene puesta; "Lo que falta" la cambia; al final "Sale de" y "Aportar $245.000"', async ({ page }) => {
    await sembrar(page, estadoBase({ cuentas: CUENTAS, ingresos: INGRESOS, metas: [META] }));
    await page.goto('/#metas');
    await page.waitForSelector('#sec-metas.active', { timeout: 10_000 });
    await page.locator('[data-action="abonar-meta"][data-id="m1"]:visible').first().click();

    const hoja = page.locator('#modal-abono-meta');
    const form = hoja.locator('#form-abono-meta');
    await expect(hoja.locator('.modal__title')).toHaveText('Aportar a una meta');
    await expect(form).toHaveAttribute('data-pregunta-actual', 'monto');
    await expect(form.locator('.aporte-papel .papel__quien')).toContainText('Llevas $2.010.000 de $2.500.000');
    await expect(form.locator('#abono-meta-monto')).toBeHidden();
    await expect(form.locator('[data-pregunta-on] .atajo-monto__k')).toHaveText(['Tu cuota', 'Lo que falta']);

    // "Lo que falta": con este aporte la logras.
    await form.locator('[data-pregunta-on] .atajo-monto', { hasText: 'Lo que falta' }).click();
    await expect(form.locator('#aporte-meta-papel-monto .papel__monto')).toHaveText('$490.000');
    await expect(form.locator('.aporte-papel__v')).toHaveText('$2.500.000 de $2.500.000 · 100%');

    // Con el teclado: $245.000, el antes y el después.
    const teclado = (t) => form.locator(`[data-pregunta-on] [data-tecla="${t}"]`).click();
    for (let i = 0; i < 7; i++) await teclado('borrar');
    for (const t of ['2', '4', '5', '000']) await teclado(t);
    await expect(form.locator('#aporte-meta-papel-monto .papel__monto')).toHaveText('$245.000');
    await expect(form.locator('.aporte-papel__v')).toHaveText('$2.255.000 de $2.500.000 · 90%');
    await expect(form.locator('.aporte-papel__lg')).toHaveText('Antes 80%Después 90%');
    await form.locator('[data-preguntas-seguir]').click();

    // Con todo respondido: lo que falta después y de dónde sale.
    await expect(form).toHaveAttribute('data-pregunta-actual', 'resumen');
    await expect(form.locator('.aporte-papel__falta')).toHaveText('Después te faltan $245.000.');
    const cuenta = form.locator('#aporte-meta-papel-cuenta');
    await expect(cuenta.locator('.papel__v-fila')).toHaveText('Nequi');
    await expect(cuenta.locator('.papel__sub')).toHaveText('Te quedan $97.500 · es donde la guardas, bolsillo Viaje');
    await expect(form.locator('button[type="submit"]')).toHaveText('Aportar $245.000');
    await form.locator('button[type="submit"]').click();

    await expect.poll(async () => (await estado(page)).metas[0].montoActual).toBe(2_255_000);
    const s = await estado(page);
    expect(s.cuentas.find(c => c.id === 'c2').saldo).toBe(97_500);
  });

  test('"Sale de" se toca para cambiar la cuenta; si no alcanza, lo dice', async ({ page }) => {
    await sembrar(page, estadoBase({ cuentas: CUENTAS, ingresos: INGRESOS, metas: [META] }));
    await page.goto('/#metas');
    await page.waitForSelector('#sec-metas.active', { timeout: 10_000 });
    await page.locator('[data-action="abonar-meta"][data-id="m1"]:visible').first().click();
    const form = page.locator('#form-abono-meta');
    await form.locator('[data-pregunta-on] .atajo-monto', { hasText: 'Lo que falta' }).click();
    await form.locator('[data-preguntas-seguir]').click();
    await expect(form).toHaveAttribute('data-pregunta-actual', 'resumen');
    const cuenta = form.locator('#aporte-meta-papel-cuenta');
    await expect(cuenta.locator('.papel__sub')).toHaveText('Tiene $342.500, faltan $147.500 · es donde la guardas, bolsillo Viaje');
    await cuenta.click();
    await expect(form).toHaveAttribute('data-pregunta-actual', 'cuenta');
    await form.locator('[data-pregunta-on] .cuenta-sel__row', { hasText: 'Bancolombia' }).click();
    await expect(form).toHaveAttribute('data-pregunta-actual', 'resumen');
    await expect(cuenta.locator('.papel__sub')).toHaveText('Te quedan $2.510.000');
    await expect(form.locator('.aporte-papel__falta')).toHaveText('Con este aporte logras tu meta.');
  });
});
