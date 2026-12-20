/**
 * etapas-fijo.test.js - ETP.1 (ADR 236): pausar, saltar un pago, reactivar y
 * el último pago de un gasto fijo, desde su ficha en el teléfono.
 */

import { test, expect } from '@playwright/test';
import { sembrar, estadoBase } from './helpers/estado.js';

const hoy = new Date();
const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const HOY = iso(hoy);
const fijo = { id: 'f1', tipo: 'fijo', descripcion: 'Transporte escolar', categoria: 'Transporte', monto: 300_000, frecuencia: 'Mensual', diaPago: 28, activo: true, fechaCreacion: HOY };

const fijoGuardado = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('fk_v1')).compromisos.find(c => c.id === 'f1'));

test.describe('Gastos fijos por etapas (ETP.1, ADR 236)', () => {
  test.use({ viewport: { width: 393, height: 740 } });

  test('pausar hasta reactivarlo lo pasa a "En pausa"; reactivar lo devuelve', async ({ page }) => {
    await sembrar(page, estadoBase({ compromisos: [fijo] }));
    await page.goto('/#fijos');
    await page.locator('.deuda-card--fila [data-action="compromiso-detalle"]').first().click({ timeout: 10_000 });
    const ficha = page.locator('.ficha-fijo__etapas');
    await expect(ficha.locator('.ficha-fijo__etapas-estado')).toHaveText('Se paga sin pausas.');
    await ficha.locator('[data-action="fijo-etapas-mas"]').click();
    await expect(ficha.locator('#fijo-pausa-desde')).toHaveValue(HOY);
    await ficha.locator('[data-action="fijo-pausar"]').click();
    await expect(ficha.locator('.ficha-fijo__etapas-estado')).toHaveText('En pausa hasta que lo reactives.');
    await expect(page.locator('.ficha-fijo__registrar')).toHaveCount(0);
    await expect.poll(async () => (await fijoGuardado(page)).pausas).toEqual([{ desde: HOY, hasta: null }]);

    await page.keyboard.press('Escape');
    await expect(page.locator('#porpagar-pausa')).toHaveText('En pausa');

    await page.locator('.deuda-card--fila [data-action="compromiso-detalle"]').first().click();
    await page.locator('[data-action="fijo-reactivar"]').click();
    await expect(page.locator('.ficha-fijo__etapas-estado')).toHaveText('Se paga sin pausas.');
    await expect.poll(async () => (await fijoGuardado(page)).pausas).toEqual([]);
  });

  test('saltar el próximo pago y deshacerlo', async ({ page }) => {
    await sembrar(page, estadoBase({ compromisos: [fijo] }));
    await page.goto('/#fijos');
    await page.locator('.deuda-card--fila [data-action="compromiso-detalle"]').first().click({ timeout: 10_000 });
    const saltar = page.locator('[data-action="fijo-saltar"]');
    const fecha = await saltar.getAttribute('data-fecha');
    await saltar.click();
    await expect.poll(async () => (await fijoGuardado(page)).pausas).toEqual([{ desde: fecha, hasta: fecha }]);
    await page.locator('.fk-toast__accion', { hasText: 'Deshacer' }).click();
    await expect.poll(async () => (await fijoGuardado(page)).pausas).toEqual([]);
  });

  test('ETP.2: una pausa que se repite cada año se guarda y se lista sin año', async ({ page }) => {
    await sembrar(page, estadoBase({ compromisos: [fijo] }));
    await page.goto('/#fijos');
    await page.locator('.deuda-card--fila [data-action="compromiso-detalle"]').first().click({ timeout: 10_000 });
    const ficha = page.locator('.ficha-fijo__etapas');
    await ficha.locator('[data-action="fijo-etapas-mas"]').click();
    const anio = hoy.getFullYear() + 1;
    await ficha.locator('#fijo-pausa-desde').fill(`${anio}-07-01`);
    await ficha.locator('#fijo-pausa-hasta').fill(`${anio}-07-31`);
    await ficha.locator('#fijo-pausa-cada-anio').check();
    await ficha.locator('[data-action="fijo-pausar"]').click();
    await expect.poll(async () => (await fijoGuardado(page)).pausas).toEqual([{ desde: `${anio}-07-01`, hasta: `${anio}-07-31`, cadaAnio: true }]);
    await expect(page.locator('.ficha-fijo__pausa')).toContainText('Cada año, del 1 de jul al 31 de jul');
  });

  test('ETP.2: el último pago se pone al crear el fijo, desde "Agrega si quieres"', async ({ page }) => {
    await sembrar(page, estadoBase());
    await page.goto('/#compromisos');
    await page.waitForSelector('#sec-compromisos.active', { timeout: 10_000 });
    await page.evaluate(() => document.querySelector('#sec-compromisos [data-action="comp-elegir-tipo-nuevo"]')?.click());
    await page.click('#modal-escaner[data-open] [data-escaner-a-mano]');
    const form = page.locator('#form-gasto-fijo');
    for (const t of ['3', '0', '0', '000']) await form.locator(`[data-pregunta-on] [data-tecla="${t}"]`).click();
    await form.locator('[data-preguntas-seguir]').click();
    await form.locator('.chip-cat', { hasText: 'Servicios públicos' }).click();
    await form.locator('[data-pregunta-on] .chip-cat--marca:has(input[value="epm"])').click();
    // El día de pago es hoy: el primer pago es hoy y el último puede ser hoy.
    await form.locator(`[data-pregunta-on] [data-dia="${hoy.getDate()}"]`).click();
    await expect(form).toHaveAttribute('data-pregunta-actual', 'resumen');
    await form.locator('.papel__mas', { hasText: 'Último pago' }).click();
    await expect(form.locator('[data-preguntas-t]')).toHaveText('¿Hasta cuándo lo pagas?');
    // La hoja del calendario de Finko: tocar el día de hoy lo escribe.
    await form.locator('#gfijo-fin .campo-finko').click();
    await page.locator(`#gfijo-fecha-fin-mini [data-calf-dia="${HOY}"]`).click();
    await expect(form.locator('#gfijo-fin .campo-finko')).toHaveText(/^Último pago\s*\S{3} \d+ /);
    await form.getByRole('button', { name: 'Listo', exact: true }).click();
    await expect(form).toHaveAttribute('data-pregunta-actual', 'resumen');
    await expect(form.locator('.papel__filas')).toContainText('Último pago');
    await form.locator('button[type="submit"]').click();
    await expect(page.locator('#modal-gasto-fijo[data-open]')).toHaveCount(0);
    await expect.poll(async () => (await page.evaluate(() => JSON.parse(localStorage.getItem('fk_v1')))).compromisos?.at(-1)?.fechaFin).toBe(HOY);
  });

  test('ETP.2: sin primer pago, un último pago antes del próximo vencimiento no se guarda', async ({ page }) => {
    await sembrar(page, estadoBase());
    await page.goto('/#compromisos');
    await page.waitForSelector('#sec-compromisos.active', { timeout: 10_000 });
    await page.evaluate(() => document.querySelector('#sec-compromisos [data-action="comp-elegir-tipo-nuevo"]')?.click());
    await page.click('#modal-escaner[data-open] [data-escaner-a-mano]');
    const form = page.locator('#form-gasto-fijo');
    for (const t of ['3', '0', '0', '000']) await form.locator(`[data-pregunta-on] [data-tecla="${t}"]`).click();
    await form.locator('[data-preguntas-seguir]').click();
    await form.locator('.chip-cat', { hasText: 'Servicios públicos' }).click();
    await form.locator('[data-pregunta-on] .chip-cat--marca:has(input[value="epm"])').click();
    // El día de pago es ayer: el primer pago cae el mes que viene.
    const ayer = new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate() - 1);
    test.skip(ayer.getMonth() !== hoy.getMonth(), 'el día 1 no hay un ayer en el mes');
    await form.locator(`[data-pregunta-on] [data-dia="${ayer.getDate()}"]`).click();
    await form.locator('.papel__mas', { hasText: 'Último pago' }).click();
    await form.locator('#gfijo-fin .campo-finko').click();
    await page.locator(`#gfijo-fecha-fin-mini [data-calf-dia="${HOY}"]`).click();
    await form.getByRole('button', { name: 'Listo', exact: true }).click();
    await form.locator('button[type="submit"]').click();
    await expect(page.locator('#modal-gasto-fijo')).toContainText('El último pago no puede ser antes del primero');
    expect((await page.evaluate(() => JSON.parse(localStorage.getItem('fk_v1')))).compromisos ?? []).toHaveLength(0);
  });
});
