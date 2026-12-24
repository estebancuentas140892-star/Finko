/**
 * ahorro-reserva-aportar.test.js - AHO.4g (ADR 216 D11): en el teléfono,
 * aportar a una reserva es la tarjeta viva, el patrón del aporte a una
 * meta: la barra con lo que llevas y la rayita de hoy, "Aportas" grande y
 * una línea ("Te pones al día", "Sigues un aporte atrás", "Con esto la
 * reúnes completa"); abajo "Sale de", "Te toca" y "Lo que falta". "Ya la
 * usé" es una hoja corta en tinta y coral: lo que sale, la barra vacía y
 * punteada, qué pasa después y que queda como gasto en Otros sin tocar tus
 * cuentas. Los dos avisos traen "Deshacer".
 */

import { test, expect } from '@playwright/test';
import { sembrar, estadoBase } from './helpers/estado.js';

test.use({ viewport: { width: 390, height: 844 }, hasTouch: true });

const CUENTAS = [
  { id: 'c1', nombre: 'Bancolombia', banco: 'Bancolombia', tipo: 'Ahorros', saldo: 3_000_000, activa: true, fechaCreacion: '2026-01-01T00:00:00.000Z' },
  { id: 'c2', nombre: 'Nequi', banco: 'Nequi', tipo: 'Nequi', saldo: 300_000, activa: true, fechaCreacion: '2026-01-01T00:00:00.000Z' },
];

/** Fecha local a N días de hoy (no UTC: ver pruebas con fecha). */
function enDias(n) {
  const d = new Date();
  d.setHours(12, 0, 0, 0);
  d.setDate(d.getDate() + n);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

// Seis aportes al mes en 180 días; a los 91 días deberías llevar tres
// ($260.001, la rayita en el 50 %) y llevas $200.000: un aporte atrás.
const SOAT = (extra = {}) => ({
  id: 'r1', nombre: 'SOAT', icono: 'c-carro', montoObjetivo: 520_000, montoActual: 200_000,
  fechaCreacion: enDias(-91), fechaObjetivo: enDias(89), frecuenciaAporte: 'Mensual',
  recurrente: true, periodoMeses: 12, completado: false, aportes: [],
  guardadoEn: { cuentaId: 'c2', bolsillo: 'SOAT' }, ...extra,
});
const LISTA = (extra = {}) => SOAT({ montoActual: 520_000, completado: true, fechaObjetivo: enDias(20), ...extra });

const estado = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('fk_v1')));

async function ir(page, apartados, extra = {}) {
  await sembrar(page, estadoBase({ cuentas: CUENTAS, apartados, ...extra }));
  await page.goto('/#apartados');
  await page.waitForSelector('#sec-apartados.active', { timeout: 10_000 });
}

async function abrirAporte(page, extra = {}) {
  await ir(page, [SOAT()], extra);
  await page.locator('.reserva-fila[data-id="r1"] .bolsa-circulo').click();
  return page.locator('#modal-aporte-apartado #form-aporte-apartado');
}

const teclear = async (form, teclas) => {
  for (let i = 0; i < 9; i++) await form.locator('[data-pregunta-on] [data-tecla="borrar"]').click();
  for (const t of teclas) await form.locator(`[data-pregunta-on] [data-tecla="${t}"]`).click();
};

test.describe('AHO.4g (ADR 216 D11): aportar a una reserva con la tarjeta viva', () => {
  test('viene con lo que te toca; con el teclado se pone al día y el aviso trae "Deshacer"', async ({ page }) => {
    const form = await abrirAporte(page);
    await expect(page.locator('#modal-aporte-apartado .modal__title')).toHaveText('Aportar a una reserva');
    await expect(form).toHaveAttribute('data-papel-viva', 'reservas');
    await expect(form).toHaveAttribute('data-pregunta-actual', 'monto');
    await expect(form.locator('.tviva__titulo')).toHaveText(/^SOAT · para el \d+ de [a-z]+$/);
    await expect(form.locator('.tviva__teja use')).toHaveAttribute('href', '#c-carro');
    await expect(form.locator('[data-pregunta-on] .atajo-monto__k')).toHaveText(['Te toca', 'Lo que falta']);
    await expect(form.locator('#aporte-reserva-sale .tviva-sale__t')).toHaveText('Sale de Nequi');
    await expect(form.locator('#aporte-reserva-sale .tviva-sale__s')).toHaveText(/^Te quedan \$[\d.]+ · es donde la guardas$/);
    const cuota = await form.locator('.tviva__big').textContent();
    await expect(form.locator('[data-preguntas-seguir]')).toHaveText(`Aportar ${cuota}`);
    await expect(form.locator('.tviva-barra__pista')).toHaveAttribute('aria-label', /; hoy deberías ir en el 50 %$/);
    await expect(form.locator('.tviva-barra__hoy')).toHaveText('hoy');
    await expect(form.locator('.tviva-barra__ley')).toHaveText('Llevas $200.000de $520.000');

    await teclear(form, ['8', '6', '7', '0', '0']);
    await expect(form.locator('.tviva__big')).toHaveText('$86.700');
    await expect(form.locator('.tviva__pill')).toHaveText('Al día');
    await expect(form.locator('.tviva__consec-t')).toHaveText('Te pones al día · después te faltan $233.300');
    await expect(form.locator('#aporte-reserva-sale .tviva-sale__s')).toHaveText('Te quedan $213.300 · es donde la guardas');
    await form.locator('[data-preguntas-seguir]').click();

    await expect(page.locator('#modal-aporte-apartado[data-open]')).toHaveCount(0);
    await expect.poll(async () => (await estado(page)).apartados[0].montoActual).toBe(286_700);
    expect((await estado(page)).cuentas.find(c => c.id === 'c2').saldo).toBe(213_300);
    const aviso = page.locator('.fk-toast').last();
    await expect(aviso).toContainText('Aportaste $86.700 a SOAT');
    await expect(aviso).toContainText('Llevas $286.700 de $520.000');

    await aviso.locator('.fk-toast__accion').click();
    await expect.poll(async () => (await estado(page)).apartados[0].montoActual).toBe(200_000);
    const s = await estado(page);
    expect(s.cuentas.find(c => c.id === 'c2').saldo).toBe(300_000);
    expect(s.apartados[0].aportes).toEqual([]);
  });

  test('sin cifra dice que vas atrás; corta, sigue atrás; lo que falta la reúne desde otra cuenta', async ({ page }) => {
    const form = await abrirAporte(page);
    await teclear(form, []);
    await expect(form.locator('#aporte-reserva-consec')).toHaveText('Falta cuánto aportas · vas un aporte atrás');
    const boton = form.locator('[data-preguntas-seguir]');
    await expect(boton).toHaveText('Aportar');
    await expect(boton).toHaveClass(/preguntas__seguir--apagado/);

    await teclear(form, ['2', '0', '000']);
    await expect(form.locator('.tviva__pill')).toHaveText('Un aporte atrás');
    await expect(form.locator('.tviva__consec-t')).toHaveText('Sigues un aporte atrás · te faltan $300.000');

    await form.locator('[data-pregunta-on] .atajo-monto', { hasText: 'Lo que falta' }).click();
    await expect(form).toHaveAttribute('data-viva-logro', '');
    await expect(form.locator('.tviva__pill')).toHaveText('Reunida');
    await expect(form.locator('.tviva__consec-t')).toHaveText('Con esto la reúnes completa');
    await expect(form.locator('#aporte-reserva-sale .tviva-sale')).toHaveClass(/tviva-sale--aviso/);
    await expect(form.locator('#aporte-reserva-sale .tviva-sale__s')).toHaveText('Tiene $300.000, faltan $20.000');
    await expect(boton).toHaveText('Elegir otra cuenta');
    await boton.click();

    await expect(form).toHaveAttribute('data-pregunta-actual', 'cuenta');
    await form.locator('[data-pregunta-on] .cuenta-sel__row', { hasText: 'Bancolombia' }).click();
    await expect(form).toHaveAttribute('data-pregunta-actual', 'resumen');
    await expect(form.locator('#aporte-reserva-papel-cuenta .papel__sub')).toHaveText('Te quedan $2.680.000');
    await form.locator('button[type="submit"]').click();

    const aviso = page.locator('.fk-toast').last();
    await expect(aviso).toContainText('Aportaste $320.000 a SOAT');
    await expect(aviso).toContainText('La reuniste completa');
    await expect.poll(async () => (await estado(page)).apartados[0].completado).toBe(true);
    expect((await estado(page)).cuentas.find(c => c.id === 'c1').saldo).toBe(2_680_000);
    await expect(page.locator('.reserva-fila[data-id="r1"] .bolsa-circulo--hecho')).toBeVisible();
  });
});

test.describe('AHO.4g (ADR 216 D11): "Ya la usé", la hoja corta en tinta y coral', () => {
  test('lo que sale, la barra punteada y qué pasa después; queda como gasto en Otros y "Deshacer" lo devuelve', async ({ page }) => {
    const lista = LISTA();
    await ir(page, [lista]);
    await page.locator('.reserva-fila[data-id="r1"] .list-item__detalle').click();
    await page.locator('#modal-detalle-fila [data-target-action="reiniciar-apartado"]').click();

    const hoja = page.locator('#modal-aporte-apartado');
    await expect(hoja.locator('.modal__title')).toHaveText('Usar la reserva');
    const usar = hoja.locator('.tviva-usar');
    await expect(usar.locator('.tviva__eyebrow')).toHaveText('Sale de la reserva');
    await expect(usar.locator('.tviva__titulo')).toHaveText('SOAT · la reuniste completa');
    await expect(usar.locator('.tviva__big')).toHaveText('−$520.000');
    await expect(usar.locator('.tviva-barra')).toHaveClass(/tviva-barra--salida/);
    await expect(usar.locator('.tviva-barra__ley')).toHaveText('Tenías $520.000Queda en $0');
    await expect(usar.locator('.tviva__linea').first()).toHaveText(/^Empieza otra vez para el \d+ de [a-z]+ de \d{4}: se repite cada año\.$/);
    await expect(usar.locator('.tviva__linea').last()).toHaveText('Queda como gasto en Otros y no toca tus cuentas.');
    // Tinta y coral: la cifra que sale, en coral.
    expect(await usar.locator('.tviva__big').evaluate(e => getComputedStyle(e).color)).toBe('rgb(255, 179, 161)');
    await usar.locator('[data-usar-si]').click();

    await expect(page.locator('#modal-aporte-apartado[data-open]')).toHaveCount(0);
    const aviso = page.locator('.fk-toast').last();
    await expect(aviso).toContainText('Usaste $520.000 de SOAT');
    await expect(aviso).toContainText('Quedó como gasto en Otros · vuelve a empezar');
    await expect.poll(async () => (await estado(page)).apartados[0].montoActual).toBe(0);
    let s = await estado(page);
    expect(s.apartados[0].completado).toBe(false);
    expect(s.apartados[0].fechaObjetivo > lista.fechaObjetivo).toBe(true);
    expect(s.gastos).toHaveLength(1);
    expect(s.gastos[0]).toMatchObject({ monto: 520_000, categoria: 'Otros', descripcion: 'SOAT', sinEfectoSaldo: true, apartadoId: 'r1' });
    expect(s.cuentas.map(c => c.saldo)).toEqual([3_000_000, 300_000]);

    await aviso.locator('.fk-toast__accion').click();
    await expect.poll(async () => (await estado(page)).gastos.length).toBe(0);
    s = await estado(page);
    expect(s.apartados[0]).toMatchObject({ montoActual: 520_000, completado: true, fechaObjetivo: lista.fechaObjetivo });
  });

  test('con el ojo cerrado no dice los pesos que ya existen; "Cancelar" no cambia nada', async ({ page }) => {
    await ir(page, [SOAT(), LISTA({ id: 'r2', nombre: 'Impuestos', icono: 'c-recibo' })], { config: { ocultarSaldo: true } });
    await page.locator('.reserva-fila[data-id="r2"] .bolsa-circulo--hecho').click();
    const usar = page.locator('#modal-aporte-apartado .tviva-usar');
    await expect(usar.locator('.tviva__big')).toHaveText('−••••');
    await expect(usar.locator('.tviva-barra__ley')).toHaveText('Tenías ••••Queda en ••••');
    await usar.locator('[data-action="modal-close"]').click();
    await expect(page.locator('#modal-aporte-apartado[data-open]')).toHaveCount(0);
    const s = await estado(page);
    expect(s.apartados.find(a => a.id === 'r2').montoActual).toBe(520_000);
    expect(s.gastos ?? []).toHaveLength(0);

    await page.locator('.reserva-fila[data-id="r1"] .bolsa-circulo').click();
    const form = page.locator('#form-aporte-apartado');
    await teclear(form, ['8', '6', '7', '0', '0']);
    await expect(form.locator('.tviva__big')).toHaveText('$86.700');
    await expect(form.locator('.tviva__consec-t')).toHaveText('Te pones al día · después te faltan ••••');
    await expect(form.locator('.tviva-barra__ley')).toHaveText('Llevas ••••de ••••');
    await expect(form.locator('#aporte-reserva-sale .tviva-sale__s')).toHaveText('Te quedan •••• · es donde la guardas');
  });
});

test('una reserva que no se repite espera completa y se cierra al usarla (ADR 295 D1)', async ({ page }) => {
  await ir(page, [LISTA({ recurrente: false, periodoMeses: undefined })]);
  await expect(page.locator('#sec-apartados')).toContainText('$520.000');
  await page.locator('.reserva-fila[data-id="r1"] .list-item__detalle').click();
  await page.locator('#modal-detalle-fila [data-target-action="reiniciar-apartado"]').click();
  await page.locator('#modal-aporte-apartado [data-usar-si]').click();
  await expect(page.locator('.reserva-fila[data-id="r1"]')).toHaveCount(0);
  await expect.poll(async () => Boolean((await estado(page)).apartados[0].usadaEl)).toBe(true);
  expect((await estado(page)).gastos[0]).toMatchObject({ apartadoId: 'r1', monto: 520_000, sinEfectoSaldo: true });
});
