/**
 * ahorro-inversion-nueva.test.js - AHO.4h (ADR 216 D15): en el teléfono,
 * registrar una inversión es la tarjeta viva. Las cinco clases en tejas;
 * elegir avanza al nombre (se escribe en la tarjeta) y a la cifra (teclado
 * de Finko). "¿De dónde salió el dinero?" muestra tus cuentas con lo que
 * les quedaría; las que no alcanzan lo dicen en ámbar y no se eligen, y "Ya
 * la tenía" no mueve tus cuentas. La tasa (con coma) y el plazo se agregan
 * desde "Agrega si quieres" y la barra suma lo que pone el tiempo; sin
 * ellos, la tarjeta dice que no se proyecta. Lista, "Al vencer" en grande y
 * los datos en fichas; al editar, el origen se lee y no se cambia. Los
 * avisos traen "Deshacer".
 */

import { test, expect } from '@playwright/test';
import { sembrar, estadoBase } from './helpers/estado.js';
import { hacer } from './helpers/registrar.js';

test.use({ viewport: { width: 390, height: 844 }, hasTouch: true });

const CUENTAS = [
  { id: 'c1', nombre: 'Bancolombia', banco: 'Bancolombia', tipo: 'Ahorros', saldo: 7_460_000, activa: true, fechaCreacion: '2026-01-01T00:00:00.000Z' },
  { id: 'c2', nombre: 'Davivienda', banco: 'Davivienda', tipo: 'Corriente', saldo: 3_100_000, activa: true, fechaCreacion: '2026-01-01T00:00:00.000Z' },
  { id: 'c3', nombre: 'Nequi', banco: 'Nequi', tipo: 'Nequi', saldo: 1_230_000, activa: true, fechaCreacion: '2026-01-01T00:00:00.000Z' },
];

/** Fecha local a N días de hoy (no UTC: ver pruebas con fecha). */
function enDias(n) {
  const d = new Date();
  d.setHours(12, 0, 0, 0);
  d.setDate(d.getDate() + n);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

const estado = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('fk_v1')));

async function abrirNueva(page, extra = {}) {
  await sembrar(page, estadoBase({ cuentas: CUENTAS, inversiones: [], ...extra }));
  await page.goto('/#inversion');
  await page.waitForSelector('#sec-inversion.active', { timeout: 10_000 });
  await hacer(page, 'inversion-nueva');
  const form = page.locator('#modal-inversion #form-inversion');
  await expect(form).toHaveAttribute('data-papel-viva', 'inversion');
  return form;
}

const teclear = async (form, teclas) => {
  for (let i = 0; i < 9; i++) await form.locator('[data-pregunta-on] [data-tecla="borrar"]').click();
  for (const t of teclas) await form.locator(`[data-pregunta-on] [data-tecla="${t}"]`).click();
};

/** Elige la clase, escribe el nombre y la cifra: queda en el origen. */
async function hastaElOrigen(form, clase, nombre, teclas) {
  await form.locator('.inv-teja', { hasText: clase }).click();
  await expect(form).toHaveAttribute('data-pregunta-actual', 'nombre');
  await form.locator('#inv-nombre').fill(nombre);
  await form.locator('[data-preguntas-seguir]').click();
  await expect(form).toHaveAttribute('data-pregunta-actual', 'monto');
  await teclear(form, teclas);
  await form.locator('[data-preguntas-seguir]').click();
}

test.describe('AHO.4h (ADR 216 D15): registrar una inversión con la tarjeta viva', () => {
  test('tejas, nombre, cifra y origen; la tasa con coma y el plazo proyectan; el aviso trae "Deshacer"', async ({ page }) => {
    const form = await abrirNueva(page);
    await expect(page.locator('#modal-inversion .modal__title')).toHaveText('Nueva inversión');
    await expect(form).toHaveAttribute('data-pregunta-actual', 'clase');
    await expect(form.locator('.inv-teja .teja-op__t')).toHaveText(['CDT', 'Fondo', 'Acciones', 'Cripto', 'Otro']);
    await expect(form.locator('.inv-teja__s')).toHaveText(['Plazo y tasa fijos', 'Entra y sale', 'Rentabilidad variable', 'Rentabilidad variable', 'Lo nombras tú']);
    await expect(form.locator('#inv-viva-k')).toHaveText('Tu inversión');
    await expect(form.locator('.papel__falta')).toContainText('Falta en qué, cuánto y de dónde salió');
    await expect(form.locator('select:visible, input[type="number"]:visible, input[type="date"]:visible')).toHaveCount(0);

    await form.locator('.inv-teja', { hasText: 'CDT' }).click();
    await expect(form).toHaveAttribute('data-pregunta-actual', 'nombre');
    await expect(form.locator('#inv-nombre')).toHaveAttribute('placeholder', 'Ej. CDT Bancolombia');
    await expect(form.locator('#inv-viva-teja use')).toHaveAttribute('href', '#i-lock');
    await form.locator('#inv-nombre').fill('CDT Bancolombia');
    await expect(form.locator('#inv-viva-nombre')).toContainText('CDT Bancolombia');
    await form.locator('[data-preguntas-seguir]').click();

    await expect(form).toHaveAttribute('data-pregunta-actual', 'monto');
    await expect(form.locator('#inv-viva-k')).toHaveText('Invertiste');
    await teclear(form, ['5', '000', '000']);
    await expect(form.locator('#inv-viva-cifra .tviva__big')).toHaveText('$5.000.000');
    await form.locator('[data-preguntas-seguir]').click();

    await expect(form).toHaveAttribute('data-pregunta-actual', 'origen');
    await expect(form.locator('.inv-origen-op__n')).toHaveText(['Bancolombia', 'Davivienda', 'Nequi', 'Ya la tenía']);
    await expect(form.locator('.inv-origen-op__der')).toHaveText(['Te quedan $2.460.000', 'No alcanza · tiene $3.100.000', 'No alcanza · tiene $1.230.000']);
    await expect(form.locator('.inv-origen-op--no .inv-origen-op__radio:disabled')).toHaveCount(2);
    await expect(form.locator('#inv-viva-linea')).toHaveText('Con la tasa y el plazo, Finko te dice cuánto pone el tiempo.');
    await form.locator('.inv-origen-op', { hasText: 'Bancolombia' }).click();

    await expect(form).toHaveAttribute('data-pregunta-actual', 'resumen');
    await expect(form.locator('#inv-viva-barra .tviva-barra__ley')).toHaveText('Tú $5.000.000Sin tasa, no se proyecta');
    await expect(form.locator('#inv-viva-chips .tviva__chip')).toHaveText(['Salió de Bancolombia']);
    await expect(form.locator('.papel__mas-t')).toContainText(['Tasa', 'Plazo', 'Dónde la tienes']);

    await form.locator('.papel__mas', { hasText: 'Tasa' }).click();
    await expect(form).toHaveAttribute('data-pregunta-actual', 'tasa');
    await expect(form.locator('#inv-viva-k')).toHaveText('Te dan');
    await expect(form.locator('[data-pregunta-on] [data-tecla="000"]')).toHaveCount(0);
    await teclear(form, ['1', '0', ',', '2']);
    await expect(form.locator('#inv-viva-cifra .tviva__big')).toHaveText('10,2 % EA');
    await expect(form.locator('#inv-viva-barra .tviva-barra__ley')).toHaveText('Tú $5.000.000Sin plazo, no se proyecta');
    await expect(form.locator('#inv-viva-linea')).toHaveText('Con el plazo, Finko te dice cuánto pone el tiempo.');
    await form.locator('[data-preguntas-seguir]').click();

    await form.locator('.papel__mas', { hasText: 'Plazo' }).click();
    await expect(form).toHaveAttribute('data-pregunta-actual', 'plazo');
    await expect(form.locator('#inv-viva-k')).toHaveText('La dejas');
    await expect(form.locator('[data-pregunta-on] [data-tecla=","]')).toHaveCount(0);
    await teclear(form, ['1', '2']);
    await expect(form.locator('#inv-viva-cifra .tviva__big')).toHaveText('12 meses');
    await expect(form.locator('#inv-viva-nombre')).toContainText('· 10,2 % EA');
    await expect(form.locator('#inv-viva-consec .tviva__pill')).toHaveText('+$474.300');
    await expect(form.locator('#inv-viva-consec .tviva__consec-t')).toHaveText('Al vencer tendrás $5.474.300');
    await expect(form.locator('#inv-viva-barra .tviva-barra__ley')).toHaveText('Tú $5.000.000El tiempo +$474.300');
    await form.locator('[data-preguntas-seguir]').click();

    await expect(form).toHaveAttribute('data-pregunta-actual', 'resumen');
    await expect(form.locator('#inv-viva-k')).toHaveText(/^Al vencer, el \d+ de [a-z]+ de \d{4}$/);
    await expect(form.locator('#inv-viva-cifra .tviva__big')).toHaveText('$5.474.300');
    await expect(form.locator('#inv-viva-linea')).toHaveText('Es un cálculo con tu tasa, no una promesa.');
    await expect(form.locator('#inv-viva-chips .tviva__chip')).toHaveText(['10,2 % EA', '12 meses', 'Salió de Bancolombia']);
    await expect(form.locator('.papel__mas-t')).toContainText(['Dónde la tienes']);
    await expect(form.locator('.papel__mas-t')).toHaveCount(1);

    await form.locator('button[type="submit"]').click();
    await expect(page.locator('#modal-inversion[data-open]')).toHaveCount(0);
    await expect.poll(async () => (await estado(page)).inversiones.length).toBe(1);
    let s = await estado(page);
    expect(s.inversiones[0]).toMatchObject({ tipo: 'CDT', nombre: 'CDT Bancolombia', monto: 5_000_000, tasaEA: 10.2, plazoMeses: 12, cuentaId: 'c1', fechaInicio: enDias(0) });
    expect(s.cuentas.find(c => c.id === 'c1').saldo).toBe(2_460_000);
    const aviso = page.locator('.fk-toast').last();
    await expect(aviso).toContainText('Guardaste CDT Bancolombia');
    await expect(aviso).toContainText('Bancolombia queda con $2.460.000');

    await aviso.locator('.fk-toast__accion').click();
    await expect.poll(async () => (await estado(page)).inversiones.length).toBe(0);
    s = await estado(page);
    expect(s.cuentas.find(c => c.id === 'c1').saldo).toBe(7_460_000);
  });

  test('"Ya la tenía" no mueve tus cuentas; la cuenta que deja de alcanzar se suelta', async ({ page }) => {
    const form = await abrirNueva(page);
    await hastaElOrigen(form, 'Fondo', 'Fondo de renta fija', ['1', '000', '000']);
    await expect(form).toHaveAttribute('data-pregunta-actual', 'origen');
    await expect(form.locator('.inv-origen-op--no')).toHaveCount(0);
    await form.locator('.inv-origen-op', { hasText: 'Nequi' }).click();
    await expect(form).toHaveAttribute('data-pregunta-actual', 'resumen');
    await expect(form.locator('#inv-viva-chips .tviva__chip')).toHaveText(['Salió de Nequi']);

    // Con más de lo que tiene Nequi, Nequi deja de estar elegida.
    await form.locator('#inv-viva-cifra').click();
    await expect(form).toHaveAttribute('data-pregunta-actual', 'monto');
    await teclear(form, ['2', '000', '000']);
    await form.locator('[data-preguntas-seguir]').click();
    await expect(form).toHaveAttribute('data-pregunta-actual', 'origen');
    await expect(form.locator('.inv-origen-op--no')).toHaveCount(1);
    await expect(form.locator('.inv-origen-op__radio:checked')).toHaveCount(0);
    await form.locator('.inv-origen-op', { hasText: 'Ya la tenía' }).click();
    await expect(form).toHaveAttribute('data-pregunta-actual', 'resumen');
    await expect(form.locator('#inv-viva-chips .tviva__chip')).toHaveText(['Ya la tenías']);
    await expect(form.locator('#inv-viva-k')).toHaveText('Invertiste');

    await form.locator('button[type="submit"]').click();
    await expect.poll(async () => (await estado(page)).inversiones.length).toBe(1);
    const s = await estado(page);
    expect(s.inversiones[0]).toMatchObject({ tipo: 'Fondo', nombre: 'Fondo de renta fija', monto: 2_000_000 });
    expect(s.inversiones[0].cuentaId ?? null).toBeNull();
    expect(s.cuentas.map(c => c.saldo)).toEqual([7_460_000, 3_100_000, 1_230_000]);
    const aviso = page.locator('.fk-toast').last();
    await expect(aviso).toContainText('Guardaste Fondo de renta fija');
    await expect(aviso).toContainText('No movió tus cuentas');
  });

  test('al editar, el origen se lee y no se cambia; "Deshacer" la deja como estaba', async ({ page }) => {
    const cuentas = CUENTAS.map(c => (c.id === 'c1' ? { ...c, saldo: 2_460_000 } : c));
    await sembrar(page, estadoBase({
      cuentas,
      inversiones: [{ id: 'v1', tipo: 'CDT', nombre: 'CDT Bancolombia', monto: 5_000_000, tasaEA: 10.2, plazoMeses: 12, cuentaId: 'c1', fechaInicio: enDias(-30), fechaCreacion: '2026-06-10T00:00:00.000Z' }],
    }));
    await page.goto('/#inversion');
    await page.waitForSelector('#sec-inversion.active', { timeout: 10_000 });
    await page.locator('.inv-fila[data-id="v1"] .list-item__detalle').click();
    await page.locator('#modal-detalle-fila [data-target-action="inversion-editar"]').click();
    const form = page.locator('#modal-inversion #form-inversion');
    await expect(form).toHaveAttribute('data-papel-viva', 'inversion');
    await expect(form).toHaveAttribute('data-pregunta-actual', 'resumen');
    await expect(form.locator('#inv-viva-k')).toHaveText(/^Al vencer, el /);
    await expect(form.locator('#inv-origenes')).toHaveCount(0);
    await expect(form.locator('#inv-viva-chips span.tviva__chip--fijo')).toHaveText('Salió de Bancolombia');
    await expect(form.locator('#inv-viva-chips button.tviva__chip')).toHaveText(['10,2 % EA', '12 meses']);

    await form.locator('#inv-viva-cifra').click();
    await expect(form).toHaveAttribute('data-pregunta-actual', 'monto');
    await teclear(form, ['6', '000', '000']);
    await form.locator('[data-preguntas-seguir]').click();
    await expect(form).toHaveAttribute('data-pregunta-actual', 'resumen');
    await form.locator('button[type="submit"]').click();
    await expect(page.locator('#modal-inversion[data-open]')).toHaveCount(0);
    await expect.poll(async () => (await estado(page)).inversiones[0].monto).toBe(6_000_000);
    expect((await estado(page)).cuentas.find(c => c.id === 'c1').saldo).toBe(1_460_000);
    const aviso = page.locator('.fk-toast').last();
    await expect(aviso).toContainText('Guardaste CDT Bancolombia');
    await expect(aviso).toContainText('Bancolombia queda con $1.460.000');

    await aviso.locator('.fk-toast__accion').click();
    await expect.poll(async () => (await estado(page)).inversiones[0].monto).toBe(5_000_000);
    expect((await estado(page)).cuentas.find(c => c.id === 'c1').saldo).toBe(2_460_000);
  });

  test('con el ojo cerrado las cuentas no dicen sus saldos; la cifra que escribes sí se ve', async ({ page }) => {
    const form = await abrirNueva(page, { config: { ocultarSaldo: true } });
    await hastaElOrigen(form, 'Acciones', 'Acciones de Ecopetrol', ['5', '000', '000']);
    await expect(form.locator('#inv-viva-cifra .tviva__big')).toHaveText('$5.000.000');
    await expect(form.locator('.inv-origen-op__der')).toHaveText(['Te quedan ••••', 'No alcanza · tiene ••••', 'No alcanza · tiene ••••']);
    await form.locator('.inv-origen-op', { hasText: 'Bancolombia' }).click();
    await form.locator('button[type="submit"]').click();
    const aviso = page.locator('.fk-toast').last();
    await expect(aviso).toContainText('Bancolombia queda con ••••');
  });

  test('en escritorio sigue el formulario de siempre', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await sembrar(page, estadoBase({ cuentas: CUENTAS, inversiones: [] }));
    await page.goto('/#inversion');
    await page.waitForSelector('#sec-inversion.active', { timeout: 10_000 });
    await page.locator('#sec-inversion [data-action="inversion-nueva"]:visible').first().click();
    const form = page.locator('#modal-inversion #form-inversion');
    await expect(page.locator('#modal-inversion .modal__title')).toHaveText('Registrar inversión');
    await expect(form).not.toHaveAttribute('data-papel-viva', /./);
    await expect(form.locator('.inv-teja')).toHaveCount(0);
  });
});
