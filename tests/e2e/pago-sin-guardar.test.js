/**
 * pago-sin-guardar.test.js - al celular le falta espacio y el pago no queda (ADR 377 D1).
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

test.describe('ADR 377 D1 - No se guardó el pago', () => {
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

  for (const nivel of ['principiante', 'intermedio', 'avanzado']) {
    test(`${nivel}: los automáticos tampoco quedan a medias`, async ({ page }) => {
      const base = estado(nivel);
      base.compromisos = [{ ...fijo('k2', 'Internet', 90_000, 8), debitoAutomatico: true, cuentaDebitoId: 'c1' }];
      base.ingresos = [{ id: 'i1', descripcion: 'Salario', monto: 2_000_000, frecuencia: 'Mensual', diaPago: 10, activo: true, cuentaId: 'c1', creditoAutomatico: true, fechaCreacion: '2026-08-01T15:00:00.000Z' }];
      await page.clock.setFixedTime(new Date('2026-08-13T10:00:00'));
      await sembrar(page, base);
      await page.goto('/#dash');
      const hoja = page.locator('#modal-automaticos[data-open]');
      await expect(hoja).toBeVisible();
      await page.waitForTimeout(600);
      await llenar(page);
      await hoja.locator('[data-action="agenda-confirmar-automaticos"]').click();
      const aviso = page.locator('.fk-toast');
      await expect(aviso).toContainText('No se guardaron los movimientos');
      const st = await leerEstado(page);
      expect(st.gastos).toHaveLength(0);
      expect(st.ingresosPuntuales ?? []).toHaveLength(0);
      expect(st.cuentas[0].saldo).toBe(3_000_000);

      await liberar(page);
      await aviso.getByRole('button', { name: 'Intentar otra vez' }).click();
      await expect(hoja).toBeVisible();
      await hoja.locator('[data-action="agenda-confirmar-automaticos"]').click();
      await expect.poll(async () => (await leerEstado(page)).cuentas[0].saldo).toBe(4_910_000);
      expect((await leerEstado(page)).gastos).toHaveLength(1);
    });
  }

  test('desde Calendario lo dice un aviso y no lo da por pagado', async ({ page }) => {
    await abrir(page, 'intermedio');
    await llenar(page);
    // La misma acción que usan Calendario y la factura escaneada, con el valor nuevo.
    const pagar = () => page.evaluate(() => {
      const b = Object.assign(document.createElement('button'), { type: 'button' });
      Object.assign(b.dataset, { action: 'agenda-marcar-pagado-fijo', id: 'k2', mes: '2026-08', monto: '95000', actualizarValor: '' });
      document.getElementById('sec-agenda').append(b);
      b.click();
    });
    await page.goto('/#agenda');
    await pagar();
    const aviso = page.locator('.fk-toast');
    await expect(aviso).toContainText('No se guardó el pago');
    const st = await leerEstado(page);
    expect(st.gastos).toHaveLength(0);
    expect(st.cuentas[0].saldo).toBe(3_000_000);
    expect(st.compromisos.find(c => c.id === 'k2').monto).toBe(90_000);

    await liberar(page);
    await aviso.getByRole('button', { name: 'Intentar otra vez' }).click();
    await expect.poll(async () => (await leerEstado(page)).cuentas[0].saldo).toBe(2_905_000);
    expect((await leerEstado(page)).compromisos.find(c => c.id === 'k2').monto).toBe(95_000);
  });

  test('un abono: el formulario sigue abierto con lo escrito', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.clock.setFixedTime(new Date('2026-08-13T10:00:00'));
    await sembrar(page, estado('intermedio'));
    await page.goto('/#compromisos');
    await page.waitForTimeout(600);
    await page.evaluate(() => {
      const b = document.createElement('button');
      Object.assign(b.dataset, { action: 'abrir-abono', id: 'd1' });
      document.getElementById('sec-compromisos').append(b);
      b.click();
    });
    const form = page.locator('#form-abono');
    await form.locator('[name="monto"]').fill('5000');
    await llenar(page);
    await form.evaluate(f => f.requestSubmit());
    await expect(page.locator('.fk-toast')).toContainText('No se guardó el abono');
    await expect(form.locator('[name="monto"]')).toHaveValue('5.000');
    const st = await leerEstado(page);
    expect(st.compromisos.find(c => c.id === 'd1').saldoTotal).toBe(9_000);
    expect(st.cuentas[0].saldo).toBe(3_000_000);

    await liberar(page);
    await page.locator('.fk-toast').getByRole('button', { name: 'Intentar otra vez' }).click();
    await expect.poll(async () => (await leerEstado(page)).compromisos.find(c => c.id === 'd1').saldoTotal).toBe(4_000);
    expect((await leerEstado(page)).cuentas[0].saldo).toBe(2_995_000);
    await expect(page.locator('#modal-abono[data-open]')).toHaveCount(0);
  });
});
