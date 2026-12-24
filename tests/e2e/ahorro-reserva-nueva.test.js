/**
 * ahorro-reserva-nueva.test.js - AHO.4f (ADR 216 D10; antes MV2.30 de
 * movil-mv2): en el teléfono, la reserva nueva se arma en la tarjeta viva.
 * Las plantillas en tejas con íconos de Finko (seis a la vista, "16 más" y
 * "Escribir otro"); tocar una pone el nombre y el ícono y sigue a la cifra,
 * sin fichas; elegir el día dibuja el camino de aportes, con la frecuencia
 * de tu cobro ("Cada mes", que se toca en la tarjeta). Completa, la tarjeta
 * es el resumen y "Crear reserva" guarda con un aviso que trae "Deshacer".
 */

import { test, expect } from '@playwright/test';
import { sembrar, estadoBase } from './helpers/estado.js';
import { hacer } from './helpers/registrar.js';

test.use({ viewport: { width: 390, height: 844 } });

const CUENTAS = [
  { id: 'c1', nombre: 'Nequi', banco: 'Nequi', tipo: 'Nequi', saldo: 500_000, activa: true, fechaCreacion: '2026-07-01T00:00:00.000Z' },
];
const QUINCENAL = [
  { id: 'i1', descripcion: 'Salario', monto: 4_000_000, frecuencia: 'Quincenal', diaPago: 15, activo: true, fechaCreacion: '2026-01-01' },
];
const OTRA = {
  id: 'r0', nombre: 'Predial', icono: '🏠', montoActual: 0, montoObjetivo: 900_000, fechaObjetivo: null,
  frecuenciaAporte: 'Mensual', recurrente: false, periodoMeses: null, completado: false, fechaCreacion: '2026-03-01T00:00:00.000Z',
};

/** Fecha local a N días de hoy (no UTC: ver pruebas con fecha). */
function enDias(n) {
  const d = new Date();
  d.setHours(12, 0, 0, 0);
  d.setDate(d.getDate() + n);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const diaMes = (iso) => `${Number(iso.slice(8, 10))} de ${MESES[Number(iso.slice(5, 7)) - 1]}`;

const reservas = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('fk_v1')).apartados ?? []);

async function abrir(page, ingresos = []) {
  await sembrar(page, estadoBase({ cuentas: CUENTAS, ingresos, apartados: [OTRA] }));
  await page.goto('/#apartados');
  await expect(page.locator('#sec-apartados.active')).toBeVisible({ timeout: 10_000 });
  await hacer(page, 'nuevo-apartado');
  return page.locator('#modal-apartado[data-open] #form-apartado');
}

async function elegirDia(form, iso) {
  for (let i = 0; i < 5 && !(await form.locator(`[data-calf-dia="${iso}"]`).count()); i++) {
    await form.locator('[data-calf-mover="1"]').click();
  }
  await form.locator(`[data-calf-dia="${iso}"]`).click();
}

const teclear = async (form, teclas) => {
  for (const t of teclas) await form.locator(`[data-pregunta-on] [data-tecla="${t}"]`).click();
};

test.describe('AHO.4f (ADR 216 D10): reserva nueva con la tarjeta viva', () => {
  test('SOAT pone el nombre y su ícono; la cifra sin fichas; el día dibuja el camino; "Crear reserva" con "Deshacer"', async ({ page }) => {
    const form = await abrir(page);
    await expect(page.locator('#modal-apartado .modal__title')).toHaveText('Nueva reserva');
    await expect(form).toHaveAttribute('data-papel-viva', 'reservas');
    await expect(form).toHaveAttribute('data-pregunta-actual', 'plantilla');
    await expect(form.locator('#reserva-viva-k')).toHaveText('Tu reserva');
    await expect(form.locator('#reserva-viva-lema')).toHaveText('Lo que no tienes presente y suma mucho');
    await expect(form.locator('[data-papel-falta-t]')).toHaveText('Falta para qué pago, cuánto y para cuándo');
    await expect(form.locator('[data-preguntas-s]')).toHaveText('Toca uno o escribe el tuyo.');
    await expect(form.locator('.reserva-que .reserva-teja:visible')).toHaveCount(8);
    await expect(form.locator('.reserva-teja', { hasText: 'SOAT' }).locator('use')).toHaveAttribute('href', '#c-carro');
    await form.locator('.reserva-teja', { hasText: 'SOAT' }).click();

    // "¿Cuánto necesitas reunir?": "Necesitas", el nombre chico y la cifra, sin fichas.
    await expect(form).toHaveAttribute('data-pregunta-actual', 'objetivo');
    await expect(form.locator('#reserva-viva-k')).toHaveText('Necesitas');
    await expect(form.locator('#reserva-viva-nombre')).toHaveText('SOAT');
    await expect(form.locator('#reserva-viva-lema')).toBeHidden();
    await expect(form.locator('#reserva-viva-teja use')).toHaveAttribute('href', '#c-carro');
    await expect(form.locator('[data-pregunta-on] .atajo-monto')).toHaveCount(0);
    await expect(form.locator('[data-papel-falta-t]')).toHaveText('Falta para cuándo');
    await teclear(form, ['5', '2', '0', '000']);
    await expect(form.locator('#reserva-viva-objetivo .tviva__big')).toHaveText('$520.000');
    await expect(form.locator('#reserva-viva-objetivo .tviva__sub')).toHaveText('quinientos veinte mil pesos');
    await form.locator('[data-preguntas-seguir]').click();

    // "¿Para cuándo lo necesitas?": "Cada mes" ya está en la tarjeta.
    await expect(form).toHaveAttribute('data-pregunta-actual', 'fecha');
    await expect(form.locator('#reserva-viva-chips .tviva__chip:visible')).toHaveText(['Cada mes']);
    const fecha = enDias(100);
    await elegirDia(form, fecha);
    await expect(form).toHaveAttribute('data-pregunta-actual', 'resumen');
    await expect(form).toHaveAttribute('data-viva-fase', 'lista');
    await expect(form.locator('#reserva-viva-k')).toHaveText('Tu reserva');
    await expect(form.locator('#reserva-viva-chips .tviva__chip')).toHaveText(['$520.000', diaMes(fecha), 'Cada mes']);
    await expect(form.locator('#reserva-viva-objetivo')).toBeHidden();
    await expect(form.locator('.tviva-camino__plan')).toContainText(/^\d+ aportes de \$[\d.]+ · uno al mes/);
    await expect(form.locator('.tviva-agrega .papel__mas-t')).toHaveText([
      'Dónde lo guardasLa cuenta y si está separado',
      'NotaPor ejemplo: la moto de Andrés',
    ]);
    await expect(form.locator('button[type="submit"]')).toHaveText('Crear reserva');
    await form.locator('button[type="submit"]').click();

    await expect.poll(async () => (await reservas(page)).length).toBe(2);
    const nueva = (await reservas(page)).find(r => r.id !== 'r0');
    expect(nueva).toMatchObject({ nombre: 'SOAT', icono: 'c-carro', montoObjetivo: 520_000, fechaObjetivo: fecha, frecuenciaAporte: 'Mensual', montoActual: 0 });
    const aviso = page.locator('.fk-toast').last();
    await expect(aviso.locator('.fk-toast__titulo')).toHaveText('Creaste la reserva SOAT');
    await expect(aviso.locator('.fk-toast__detalle')).toContainText(/^Tu primer aporte: \$[\d.]+ el \d+ de [a-z]+/);
    await expect(page.locator('.reserva-fila', { hasText: 'SOAT' }).locator('use[href="#c-carro"]')).toHaveCount(1);
    await aviso.locator('.fk-toast__accion').click();
    await expect.poll(async () => (await reservas(page)).length).toBe(1);
  });

  test('"16 más" muestra las demás; "Escribir otro" escribe en la tarjeta; "Sin fecha" y la nota', async ({ page }) => {
    const form = await abrir(page);
    await form.locator('[data-reserva-mas]').click();
    await expect(form.locator('[data-reserva-mas]')).toBeHidden();
    await expect(form.locator('.reserva-teja--extra', { hasText: 'Arriendo' })).toBeVisible();
    await expect(form.locator('.reserva-que .reserva-teja:visible')).toHaveCount(23);
    await form.locator('.reserva-teja--otro').click();

    await expect(form).toHaveAttribute('data-pregunta-actual', 'nombre');
    await expect(form).toHaveAttribute('data-viva-fase', 'escribe');
    await expect(form.locator('[data-papel-ranura="nombre"] #apartado-nombre')).toBeVisible();
    await expect(form.locator('#reserva-viva-teja use')).toHaveAttribute('href', '#i-apartados');
    await form.locator('#apartado-nombre').fill('Revisión de la moto');
    await form.locator('#apartado-nombre').press('Enter');

    await expect(form).toHaveAttribute('data-pregunta-actual', 'objetivo');
    await teclear(form, ['3', '0', '0', '000']);
    await form.locator('[data-preguntas-seguir]').click();
    await expect(form).toHaveAttribute('data-pregunta-actual', 'fecha');
    await form.locator('[data-reserva-sin-fecha]').click();
    await expect(form).toHaveAttribute('data-pregunta-actual', 'resumen');
    await expect(form.locator('#reserva-viva-nombre')).toHaveText('Revisión de la moto');
    await expect(form.locator('#reserva-viva-cuando')).toHaveText('Sin fecha: aportas cuando quieras, sin plan de aportes.');
    await expect(form.locator('#reserva-viva-chips .tviva__chip')).toHaveText(['$300.000', 'Sin fecha', 'Cada mes']);

    await form.locator('.tviva-agrega .papel__mas', { hasText: 'Nota' }).click();
    await expect(form).toHaveAttribute('data-pregunta-actual', 'nota');
    await form.locator('#apartado-nota').fill('La moto de Andrés');
    await form.locator('[data-preguntas-seguir]').click();
    await expect(form).toHaveAttribute('data-pregunta-actual', 'resumen');
    await form.locator('button[type="submit"]').click();

    await expect.poll(async () => (await reservas(page)).length).toBe(2);
    const nueva = (await reservas(page)).find(r => r.id !== 'r0');
    expect(nueva).toMatchObject({ nombre: 'Revisión de la moto', icono: 'i-apartados', montoObjetivo: 300_000, fechaObjetivo: null, nota: 'La moto de Andrés' });
    await expect(page.locator('.fk-toast').last().locator('.fk-toast__detalle')).toHaveText('Aporta cuando quieras');
  });

  test('la frecuencia viene de tu cobro; tocar "Cada quincena" en la tarjeta la cambia y el camino también', async ({ page }) => {
    const form = await abrir(page, QUINCENAL);
    await form.locator('.reserva-teja', { hasText: 'Aseo del hogar' }).first().click();
    await teclear(form, ['5', '2', '0', '000']);
    await form.locator('[data-preguntas-seguir]').click();
    await elegirDia(form, enDias(100));
    await expect(form).toHaveAttribute('data-pregunta-actual', 'resumen');
    await expect(form.locator('.reserva-viva__frec')).toHaveText('Cada quincena');
    await expect(form.locator('.tviva-camino__plan')).toContainText(' · uno por quincena');
    await form.locator('.reserva-viva__frec').click();

    await expect(form).toHaveAttribute('data-pregunta-actual', 'frecuencia');
    await expect(form.locator('[data-preguntas-t]')).toHaveText('¿Cada cuánto puedes aportar?');
    await expect(form.locator('.reserva-teja--frec:has(:checked)')).toHaveText('Cada quincena');
    await form.locator('.reserva-teja--frec', { hasText: 'Cada mes' }).click();
    await expect(form).toHaveAttribute('data-pregunta-actual', 'resumen');
    await expect(form.locator('.reserva-viva__frec')).toHaveText('Cada mes');
    await expect(form.locator('.tviva-camino__plan')).toContainText(' · uno al mes');
    await form.locator('button[type="submit"]').click();
    await expect.poll(async () => (await reservas(page)).find(r => r.id !== 'r0')?.frecuenciaAporte).toBe('Mensual');
  });

  test('la teja se toca para elegir otro pago; el nombre propio se queda con "Escribir otro"', async ({ page }) => {
    const form = await abrir(page);
    await form.locator('.reserva-teja', { hasText: 'Regalos' }).click();
    await expect(form).toHaveAttribute('data-pregunta-actual', 'objetivo');
    await form.locator('#reserva-viva-teja').click();
    await expect(form).toHaveAttribute('data-pregunta-actual', 'plantilla');
    await form.locator('.reserva-teja', { hasText: 'Ropa y zapatos' }).click();
    await expect(form).toHaveAttribute('data-pregunta-actual', 'objetivo');
    await expect(form.locator('#reserva-viva-nombre')).toHaveText('Ropa y zapatos');
    await expect(form.locator('#reserva-viva-teja use')).toHaveAttribute('href', '#c-ropa');
  });
});
