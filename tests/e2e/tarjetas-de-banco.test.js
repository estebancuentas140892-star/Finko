/**
 * tarjetas-de-banco.test.js - ADR 372: Mis cuentas en el teléfono, con cada
 * cuenta y tarjeta de crédito en los colores de su banco, en los tres niveles.
 */
import { test, expect } from '@playwright/test';
import { sembrar, estadoBase, leerEstado } from './helpers/estado.js';
import { abrirFicha } from './helpers/mis-cuentas.js';

const CREADA = '2026-01-01T00:00:00.000Z';
const ESTADO = (nivel) => estadoBase({
  config: { nivel },
  cuentas: [
    { id: 'c1', nombre: 'Bancolombia Ahorros', banco: 'Bancolombia', tipo: 'Ahorros', saldo: 1_240_000, activa: true, fechaCreacion: CREADA, exenta4x1000: true },
    { id: 'c2', nombre: 'Davivienda Ahorros', banco: 'Davivienda', tipo: 'Ahorros', saldo: 380_000, activa: true, fechaCreacion: CREADA, exenta4x1000: false },
    { id: 'c3', nombre: 'Nequi', banco: 'Nequi', tipo: 'Nequi', saldo: 185_000, activa: true, fechaCreacion: CREADA },
  ],
  compromisos: [{
    id: 't1', tipo: 'deuda-entidad', categoria: 'Tarjeta de crédito', descripcion: 'Tarjeta Bancolombia', saldoTotal: 734_500, cupoTotal: 4_000_000,
    cuotaMensual: 186_500, diaPago: 10, tasa: 0.2534, tasaUnidad: 'EA', frecuencia: 'Mensual', activo: true, fechaCreacion: new Date().toISOString(),
  }],
});
const tarjeta = (page, id) => page.locator(`#sec-tesoreria .cuenta-card[data-id="${id}"]`);

test.describe('las tarjetas de banco en el teléfono (ADR 372)', () => {
  test.use({ viewport: { width: 393, height: 787 }, hasTouch: true });

  for (const nivel of ['principiante', 'intermedio', 'avanzado']) {
    test(`${nivel}: una abierta a la vez, y abierta se ve entera sobre la barra`, async ({ page }) => {
      await sembrar(page, ESTADO(nivel));
      await page.goto('/#tesoreria');
      await expect(tarjeta(page, 'c1')).toHaveClass(/cuenta-card--abierta/, { timeout: 10_000 });
      await expect(tarjeta(page, 'c1').locator('.cuenta-card__dato')).toHaveText(['4x1000Exenta', 'Cuota de manejoAgrégala']);
      await expect(tarjeta(page, 'c2').locator('.cuenta-card__cuerpo')).toBeHidden();

      await tarjeta(page, 't1').locator('.list-item__detalle').click();
      await expect(tarjeta(page, 'c1').locator('.cuenta-card__cuerpo')).toBeHidden();
      await expect(tarjeta(page, 't1').locator('.cuenta-card__cifra')).toHaveText('$734.500');
      await expect(tarjeta(page, 't1').locator('.cuenta-card__dato')).toHaveCount(nivel === 'avanzado' ? 6 : 4);
      // La página se desliza hasta la tarjeta: se mide donde termina.
      await expect.poll(() => tarjeta(page, 't1').evaluate(e => e.getBoundingClientRect().bottom - document.querySelector('.bottom-nav, #sidebar').getBoundingClientRect().top)).toBeLessThanOrEqual(0);

      // Otro toque, su ficha.
      await tarjeta(page, 't1').locator('.list-item__detalle').click();
      await expect(page.locator('#modal-detalle-fila[data-open] .factura__tipo')).toHaveText('Tarjeta de crédito');
    });
  }

  test('lo que falta se agrega desde la tarjeta: el corte y la cuota de manejo de la de crédito', async ({ page }) => {
    await sembrar(page, ESTADO('principiante'));
    await page.goto('/#tesoreria');
    await tarjeta(page, 't1').locator('.list-item__detalle').click({ timeout: 10_000 });

    await tarjeta(page, 't1').getByRole('button', { name: 'Agrega la fecha de corte' }).click();
    const form = page.locator('#modal-compromiso[data-open] #form-compromiso');
    await expect(form.locator('[data-preguntas-t]')).toHaveText('¿Qué día es el corte?');
    await form.locator('[data-pregunta-on] [data-dia="20"]').first().click();
    await form.locator('button[type="submit"]:visible').click();
    await expect(page.locator('#modal-compromiso[data-open]')).toHaveCount(0);
    await expect(tarjeta(page, 't1').locator('.cuenta-card__dato').nth(2)).toHaveText('Fecha de corteDía 20');

    await tarjeta(page, 't1').getByRole('button', { name: 'Agrega la cuota de manejo' }).click();
    await expect(form.locator('[data-preguntas-t]')).toHaveText('¿Cuánto te cobran de cuota de manejo?');
    for (const t of ['2', '4', '5', '0', '0']) await form.locator(`[data-pregunta-on] [data-tecla="${t}"]`).first().click();
    await form.locator('[data-preguntas-seguir]:visible').click();
    await form.locator('button[type="submit"]:visible').click();
    await expect(tarjeta(page, 't1').locator('.cuenta-card__dato').nth(3)).toHaveText('Cuota de manejo$24.500 al mes');

    // Es un dato: ni sube la deuda ni crea un gasto fijo.
    await expect.poll(async () => (await leerEstado(page)).compromisos[0].cuotaManejo).toBe(24_500);
    const { compromisos } = await leerEstado(page);
    expect(compromisos).toHaveLength(1);
    expect(compromisos[0]).toMatchObject({ saldoTotal: 734_500, diaCorte: 20 });
  });

  test('"No me cobran" queda dicho en la cuenta', async ({ page }) => {
    await sembrar(page, ESTADO('principiante'));
    await page.goto('/#tesoreria');
    await tarjeta(page, 'c1').getByRole('button', { name: 'Agrega la cuota de manejo' }).click({ timeout: 10_000 });
    const form = page.locator('#modal-cuenta[data-open] #form-cuenta');
    await form.locator('[data-preguntas-saltar]:visible').click();
    await form.locator('button[type="submit"]:visible').click();
    await expect(page.locator('#modal-cuenta[data-open]')).toHaveCount(0);
    await expect(tarjeta(page, 'c1').locator('.cuenta-card__dato').nth(1)).toHaveText('Cuota de manejoNo cobra');
    await abrirFicha(page, 'c1');
    await expect(page.locator('#modal-detalle-fila[data-open] .papel__filas')).toContainText('No te cobran');
  });
});

test('en el computador siguen como estaban', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await sembrar(page, ESTADO('avanzado'));
  await page.goto('/#tesoreria');
  await expect(tarjeta(page, 't1').locator('.cuenta-card__saldo')).toHaveText('$3.265.500', { timeout: 10_000 });
  await expect(page.locator('#sec-tesoreria').locator('.cuenta-card__cuerpo:visible, .cuenta-card__marca:visible, .cuenta-card__debes:visible, .cuenta-card__chip:visible, .cuenta-card__largo:visible, .cuenta-card__credito:visible')).toHaveCount(0);
});
