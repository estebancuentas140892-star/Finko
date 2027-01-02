/**
 * gasto-importado.test.js - BUG-029 (HF.0c, ADR 091 P4): el gasto importado no
 * crea dinero.
 *
 * Importar gastos desde un CSV ya no existe (LIM.1), pero quien lo usó tiene
 * esos registros en su celular o en su respaldo, y el lector de extractos los
 * crea igual: con `sinEfectoSaldo`. Editarlos o borrarlos no toca el saldo.
 *
 * Reloj fijo: la lista de Gastos muestra el mes en curso. Datos inventados.
 */

import { test, expect } from '@playwright/test';
import { sembrarSiVacio, leerEstado } from './helpers/estado.js';

const HOY = new Date('2026-10-17T10:00:00');

const NOMINA  = { id: 'cta-nomina',  nombre: 'Cuenta Nómina',  banco: 'Banco de Bogotá', tipo: 'Ahorros', saldo: 500_000, activa: true };
const AHORROS = { id: 'cta-ahorros', nombre: 'Cuenta Ahorros', banco: 'Nequi',           tipo: 'Ahorros', saldo: 300_000, activa: true };

const IMPORTADOS = [
  { id: 'imp-1', fecha: '2026-10-05', monto: 120_000, descripcion: 'Mercado de prueba', categoria: 'Mercado', cuentaId: 'cta-nomina', nota: '', sinEfectoSaldo: true },
  { id: 'imp-2', fecha: '2026-10-08', monto: 45_000, descripcion: 'Bus de prueba', categoria: 'Bus, taxi y apps', cuentaId: 'cta-ahorros', nota: 'pasaje', sinEfectoSaldo: true },
];

function estado(extra = {}) {
  return {
    perfil: { nombre: 'Prueba', smmlv: 1750905 },
    onboarded: true,
    cuentas: [NOMINA, AHORROS],
    ingresos: [], ingresosPuntuales: [], compromisos: [], metas: [],
    gastos: [],
    config: {},
    ...extra,
  };
}

async function abrir(page, st, hash = '#config') {
  await page.clock.setFixedTime(HOY);
  await sembrarSiVacio(page, st);
  await page.goto(`/${hash}`);
}

/** El dinero que existe: la suma de los saldos de todas las cuentas. */
const dineroTotal = async (page) =>
  ((await leerEstado(page)).cuentas ?? []).reduce((s, c) => s + (c.saldo ?? 0), 0);

async function reabrir(page, hash = '#tesoreria') {
  await page.reload();
  await page.goto(`/${hash}`);
  await page.waitForSelector(`#sec-${hash.slice(1)}.active`, { timeout: 10_000 });
}

test.describe('BUG-029 - el gasto importado no toca el saldo', () => {

  test('editar y borrar un gasto importado deja el dinero igual, también al recargar', async ({ page }) => {
    await abrir(page, estado({ gastos: IMPORTADOS }));
    await expect.poll(() => dineroTotal(page)).toBe(800_000);
    const [mercado, transporte] = IMPORTADOS;

    // Editar el monto: antes descontaba la diferencia (770.000).
    await page.goto('/#gast');
    await page.click(`[data-action="editar-gasto"][data-id="${mercado.id}"]`);
    await page.waitForSelector('#modal-gasto[data-open]');
    const form = page.locator('#modal-gasto-body form');
    await form.locator('[name="monto"]').fill('150000');
    await form.locator('button[type="submit"]').click();
    await page.waitForSelector('#modal-gasto:not([data-open])', { state: 'attached', timeout: 5_000 });
    await expect.poll(async () => (await leerEstado(page)).gastos.find(g => g.id === mercado.id)?.monto, { timeout: 5_000 }).toBe(150_000);
    expect(await dineroTotal(page)).toBe(800_000);

    // Borrar: antes devolvía 45.000 a Cuenta Ahorros (845.000, dinero creado).
    await page.click(`[data-action="eliminar-gasto"][data-id="${transporte.id}"]`);
    await expect(page.locator('.modal--confirm')).not.toContainText('devuelve');
    await page.locator('[data-role="confirmar"]').click();
    await expect.poll(async () => (await leerEstado(page)).gastos.length, { timeout: 5_000 }).toBe(1);
    expect(await dineroTotal(page)).toBe(800_000);

    await reabrir(page);
    const st = await leerEstado(page);
    expect(st.cuentas.map(c => c.saldo)).toEqual([500_000, 300_000]);
    // El gasto queda marcado sin efecto en el saldo, y la marca sobrevive a editar y recargar.
    expect(st.gastos[0]).toMatchObject({ id: mercado.id, monto: 150_000, cuentaId: 'cta-nomina', sinEfectoSaldo: true });
  });
});
