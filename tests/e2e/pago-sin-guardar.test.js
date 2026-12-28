/**
 * pago-sin-guardar.test.js - al celular le falta espacio y el pago no queda (ADR 376 D1).
 *
 * El celular "lleno" se simula: guardar falla si lo que se escribe pesa más
 * que lo que ya había. Así lo de antes cabe y el pago nuevo no.
 */

import { test, expect } from '@playwright/test';
import { sembrar, estadoBase, leerEstado } from './helpers/estado.js';
import { cosa, ficha, verTodos } from './helpers/inicio.js';

const fijo = (id, descripcion, monto, diaPago) => ({
  id, descripcion, tipo: 'fijo', categoria: 'Vivienda', monto, frecuencia: 'Mensual', diaPago, activo: true, fechaCreacion: '2026-08-01T15:00:00.000Z',
});

const estado = nivel => estadoBase({
  perfil: { nombre: 'Laura', smmlv: 1750905 },
  config: { nivel },
  cuentas: [{ id: 'c1', nombre: 'Bancolombia', banco: 'Bancolombia', tipo: 'Ahorros', saldo: 3_000_000, activa: true, fechaCreacion: '2025-01-01T00:00:00.000Z' }],
  compromisos: [
    fijo('k1', 'Arriendo', 1_350_000, 5), fijo('k2', 'Internet', 90_000, 8), fijo('k3', 'Colegio', 200_000, 14),
    { id: 'd1', descripcion: 'Cuota de tu tía', tipo: 'deuda-personal', saldoTotal: 9_000, montoInicial: 9_000, cuotaMensual: 900, tasa: 0, diaPago: 9, frecuencia: 'Mensual', activo: true, fechaCreacion: '2026-08-01T15:00:00.000Z' },
  ],
});

const llenar = page => page.evaluate(() => {
  const real = Storage.prototype.setItem;
  window.__real = real;
  const tope = Object.fromEntries(Object.keys(localStorage).map(k => [k, localStorage.getItem(k).length + 40]));
  Storage.prototype.setItem = function (k, v) {
    if (v.length > (tope[k] ?? 0)) throw new DOMException('lleno', 'QuotaExceededError');
    real.call(this, k, v);
  };
});
const liberar = page => page.evaluate(() => { Storage.prototype.setItem = window.__real; });

async function abrir(page, nivel) {
  await page.clock.setFixedTime(new Date('2026-08-13T10:00:00'));
  await sembrar(page, estado(nivel));
  await page.goto('/#dash');
  await page.waitForSelector('#panel-atencion-hoy:not([hidden]) [data-clave]');
  // La app guarda lo suyo al abrir: el tope se mide después.
  await page.waitForTimeout(600);
}

const boton = (page, clave, texto) => cosa(page, clave).getByRole('button', { name: new RegExp(`^${texto}`) });
const cuadro = page => page.locator('#pago-sin-guardar');

test.describe('ADR 376 D1 - No se guardó el pago', () => {
  test.use({ viewport: { width: 390, height: 844 } });

  for (const nivel of ['principiante', 'intermedio', 'avanzado']) {
    test(`${nivel}: lo dice, no lo da por pagado y deja intentar otra vez`, async ({ page }) => {
      await abrir(page, nivel);
      await llenar(page);
      await boton(page, 'pago:k1', 'Ya lo pagué').click();

      await expect(cuadro(page)).toContainText('No se guardó el pago');
      await expect(cuadro(page)).toContainText('Todo lo demás sigue guardado.');
      await expect(cuadro(page)).toBeFocused();
      await expect(page.locator('.fk-toast')).toHaveCount(0);
      const st = await leerEstado(page);
      expect(st.gastos).toHaveLength(0);
      expect(st.cuentas[0].saldo).toBe(3_000_000);

      // Sigue lleno: lo vuelve a decir y no lo cobra dos veces.
      await boton(page, 'pago:k1', 'Intentar otra vez').click();
      await expect(cuadro(page)).toBeFocused();

      await liberar(page);
      await boton(page, 'pago:k1', 'Intentar otra vez').click();
      await expect(cuadro(page)).toHaveCount(0);
      await expect(page.locator('.fk-toast')).toBeVisible();
      await expect(cosa(page, 'pago:k1')).toHaveCount(0);
      await expect.poll(async () => (await leerEstado(page)).gastos.length).toBe(1);
      expect((await leerEstado(page)).cuentas[0].saldo).toBe(1_650_000);
    });
  }

  test('una deuda, desde "Ver todos": cierra la hoja y queda de primera', async ({ page }) => {
    await abrir(page, 'principiante');
    const hoja = await verTodos(page, 'urgente');
    await llenar(page);
    await hoja.locator('[data-clave="pago:d1"]').getByRole('button', { name: /^Ya l[oa] pagué/ }).click();
    const conQue = page.locator('[data-action="deuda-con"], [data-action="deuda-pagar-con"]').first();
    if (await conQue.isVisible().catch(() => false)) await conQue.click();
    await expect(cuadro(page)).toBeVisible();
    await expect(page.locator('#modal-resolver[data-open]')).toHaveCount(0);
    await expect(cosa(page)).toHaveAttribute('data-clave', 'pago:d1');
    expect((await leerEstado(page)).compromisos.find(c => c.id === 'd1').saldoTotal).toBe(9_000);

    await liberar(page);
    await boton(page, 'pago:d1', 'Intentar otra vez').click();
    await expect.poll(async () => (await leerEstado(page)).compromisos.find(c => c.id === 'd1').saldoTotal).toBe(8_100);
    await expect(cuadro(page)).toHaveCount(0);
  });

  test('"Ahora no" quita el cuadro, y mirar otro grupo no', async ({ page }) => {
    await abrir(page, 'principiante');
    await llenar(page);
    await boton(page, 'pago:k1', 'Ya lo pagué').click();
    await expect(cuadro(page)).toBeVisible();
    await ficha(page, 'pendientes').click();
    await expect(cuadro(page)).toBeVisible();
    await ficha(page, 'urgente').click();
    await liberar(page);
    await boton(page, 'pago:k1', 'Ahora no').click();
    await expect(cuadro(page)).toHaveCount(0);
  });

  test('varios a la vez: ninguno queda a medias', async ({ page }) => {
    await abrir(page, 'intermedio');
    const hoja = await verTodos(page, 'urgente');
    await hoja.locator('[data-action="inicio-pagar-lote"]').click();
    const lote = page.locator('#modal-pago-lote[data-open]');
    await expect(lote).toBeVisible();
    await llenar(page);
    await lote.locator('[data-action="compromisos-confirmar-lote"]').click();
    const aviso = page.locator('.fk-toast');
    // Si no hay una cuenta habitual, pregunta con cuál.
    const cuenta = page.locator('[data-splitter-confirmar], .cuenta-opcion').first();
    if (await cuenta.isVisible().catch(() => false)) await cuenta.click();
    await expect(aviso).toContainText('No se guardaron los pagos');
    const st = await leerEstado(page);
    expect(st.gastos).toHaveLength(0);
    expect(st.cuentas[0].saldo).toBe(3_000_000);
    expect(st.compromisos.find(c => c.id === 'd1').saldoTotal).toBe(9_000);
    await aviso.getByRole('button', { name: 'Intentar otra vez' }).click();
    await expect(lote).toBeVisible();
  });

  test('en Gastos lo dice un aviso', async ({ page }) => {
    await abrir(page, 'principiante');
    await page.goto('/#compromisos');
    await llenar(page);
    await page.locator('#sec-compromisos [data-action="inicio-pagar-uno"][data-id="k1"], #sec-compromisos [data-action="fijo-pagar"][data-id="k1"]').first().click();
    await expect(page.locator('.fk-toast')).toContainText('No se guardó el pago');
    expect((await leerEstado(page)).gastos).toHaveLength(0);
  });
});
