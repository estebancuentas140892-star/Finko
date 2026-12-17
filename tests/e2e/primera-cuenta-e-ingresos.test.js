/**
 * primera-cuenta-e-ingresos.test.js - Etapa 2 (MEJ.2, ADR 227): primera
 * cuenta e ingresos.
 *
 * Lo que los unitarios no cubren:
 * - D1: en el teléfono, el "+" de Mis cuentas abre "Agregar" con "Dinero
 *   que entra"; cada fila cierra la hoja y abre su formulario de siempre.
 * - D2: el botón central dice lo que abre.
 * - D3: al empezar, Tino pregunta dónde manejas tu dinero; "Cuenta de
 *   nómina" abre "Agregar" ya en ese tipo y, guardada la cuenta, ofrece
 *   anotar el salario con lo que ya se sabe puesto. "Lo hago después" entra
 *   a Inicio (lo cubre smoke.test.js).
 */

import { test, expect } from '@playwright/test';
import { sembrar, estadoBase } from './helpers/estado.js';

const CREADA = '2026-01-01T00:00:00.000Z';
const CUENTA = { id: 'c1', nombre: 'Bancolombia Ahorros', banco: 'Bancolombia', tipo: 'Ahorros', saldo: 2_400_000, activa: true, fechaCreacion: CREADA };

test.describe('ADR 227 D1: el "+" de Mis cuentas también agrega ingresos', () => {
  test.use({ viewport: { width: 393, height: 873 }, hasTouch: true });

  for (const [fila, modal] of [['Un ingreso', '#modal-ingreso-puntual'], ['Un ingreso que se repite', '#modal-ingreso']]) {
    test(`"${fila}" cierra la hoja y abre su formulario`, async ({ page }) => {
      await sembrar(page, estadoBase({ cuentas: [CUENTA] }));
      await page.goto('/#tesoreria');
      await expect(page.locator('#sec-tesoreria.active')).toBeVisible({ timeout: 10_000 });

      const mas = page.locator('#sec-tesoreria > .section__header > .btn-primary');
      await expect(mas).toHaveAttribute('aria-label', 'Agregar una cuenta o un ingreso');
      await expect(page.locator('.nav-item--registrar')).toHaveAttribute('aria-label', 'Agregar una cuenta o un ingreso');
      await mas.click();

      const hoja = page.locator('#modal-agregar-cuenta[data-open]');
      await expect(hoja.locator('#agregar-entra')).toHaveText('Dinero que entra');
      await hoja.locator('.agregar-cuenta__titulo').getByText(fila, { exact: true }).click();

      await expect(page.locator('#modal-agregar-cuenta[data-open]')).toHaveCount(0);
      await expect(page.locator(`${modal}[data-open]`)).toBeVisible();
    });
  }
});

test.describe('ADR 227 D1: nada se sale a 320 px con la letra al 130 %', () => {
  test.use({ viewport: { width: 320, height: 640 }, hasTouch: true });

  test('la hoja "Agregar" con ingresos cabe sin desplazamiento de lado', async ({ page }) => {
    await sembrar(page, estadoBase({ cuentas: [CUENTA] }));
    await page.addInitScript(() => {
      document.addEventListener('DOMContentLoaded', () => { document.documentElement.style.fontSize = '20.8px'; });
    });
    await page.goto('/#tesoreria');
    await expect(page.locator('#sec-tesoreria.active')).toBeVisible({ timeout: 10_000 });
    await page.locator('#sec-tesoreria > .section__header > .btn-primary').click();
    const hoja = page.locator('#modal-agregar-cuenta[data-open]');
    await expect(hoja.locator('#agregar-entra')).toBeVisible();
    const sobra = await hoja.locator('.modal__body').evaluate(el => el.scrollWidth - el.clientWidth);
    expect(sobra).toBeLessThanOrEqual(0);
  });
});

test.describe('ADR 227 D3: la primera cuenta al empezar', () => {
  test.use({ viewport: { width: 393, height: 873 }, hasTouch: true });

  const teclear = async (zona, cifra) => { for (const t of cifra) await zona.locator(`[data-tecla="${t}"]`).first().click(); };

  test('"Cuenta de nómina" lleva a su entidad y, al guardarla, ofrece anotar el salario', async ({ page }) => {
    await page.goto('/');
    await page.locator('#onboarding [data-action="onboarding-adulto"]').click();
    await page.locator('#onboarding input[name="nombre"]').fill('Camilo');
    await page.locator('#onboarding button[type="submit"]').click();
    await page.locator('#form-onboarding-legal input[name="acepto"]').check();
    await page.locator('#form-onboarding-legal button[type="submit"]').click();

    const paso = page.locator('#onboarding[data-open] .onboarding-cuenta');
    await expect(paso.locator('.onboarding__tino')).toBeVisible();
    await expect(paso.locator('.onboarding-quien__t')).toHaveText(['Cuenta de nómina', 'Cuenta de ahorros', 'Cuenta corriente', 'Efectivo', 'Otra']);
    await paso.locator('[data-nomina="1"]').click();

    await expect(page.locator('#onboarding[data-open]')).toHaveCount(0);
    await expect(page.locator('#sec-tesoreria.active')).toBeVisible();
    const hoja = page.locator('#modal-agregar-cuenta[data-open]');
    await expect(hoja.locator('.agregar-cuenta__nombre')).toHaveText('Cuenta de nómina');
    await hoja.locator('[data-banco="Bancolombia"]').click();

    const form = page.locator('#modal-cuenta[data-open] #form-cuenta');
    await teclear(form.locator('[data-pregunta-on]'), ['1', '5', '0', '0', '000']);
    await form.locator('[data-preguntas-seguir]:visible').click();
    await form.locator('#form-group-4x1000 .cuenta-op').first().click();
    await form.locator('button[type="submit"]:visible').click();

    const oferta = page.locator('.modal-overlay[data-open]').filter({ has: page.locator('#confirm-title') });
    await expect(oferta.locator('#confirm-title')).toHaveText('¿Anotamos tu salario?');
    await expect(oferta.locator('.confirm__tarjeta')).toContainText('Guardaste Bancolombia');
    await oferta.getByRole('button', { name: 'Anotar mi salario' }).click();

    const ingreso = page.locator('#modal-ingreso[data-open] #form-ingreso');
    await expect(ingreso).toBeVisible();
    await expect(ingreso.locator('input[name="categoria"][value="Salario"]')).toBeChecked();
    await expect(ingreso.locator('[name="descripcion"]')).toHaveValue('Salario');
    await expect(ingreso.locator('[data-preguntas-t]')).toHaveText('¿Cuánto recibes?');
    // save() espera 200 ms antes de escribir: se lee cuando la cuenta ya está.
    await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem('fk_v1'))?.cuentas?.[0]?.id ?? ''))
      .not.toBe('');
    const cuentaId = await page.evaluate(() => JSON.parse(localStorage.getItem('fk_v1')).cuentas[0].id);
    await expect(ingreso.locator('[name="cuentaId"]')).toHaveValue(cuentaId);
  });

  test('el efectivo se guarda sin ofrecer el salario', async ({ page }) => {
    await page.goto('/');
    await page.locator('#onboarding [data-action="onboarding-adulto"]').click();
    await page.locator('#onboarding input[name="nombre"]').fill('Camilo');
    await page.locator('#onboarding button[type="submit"]').click();
    await page.locator('#form-onboarding-legal input[name="acepto"]').check();
    await page.locator('#form-onboarding-legal button[type="submit"]').click();
    await page.locator('#onboarding [data-action="onboarding-primera-cuenta"][data-tipo="efectivo"]').click();

    const form = page.locator('#modal-cuenta[data-open] #form-cuenta');
    await expect(form.locator('[data-preguntas-t]')).toHaveText('¿Cuánto efectivo tienes hoy?');
    await teclear(form.locator('[data-pregunta-on]'), ['9', '5', '000']);
    await form.locator('[data-preguntas-seguir]:visible').click();
    // El efectivo no es la cuenta de nómina: no ofrece el salario.
    await expect(page.locator('.fk-toast')).toContainText('Guardaste Efectivo');
    await expect(page.locator('#confirm-title')).toHaveCount(0);
    await expect(page.locator('#modal-ingreso[data-open]')).toHaveCount(0);
  });
});
