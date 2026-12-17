/**
 * letra-y-categorias.test.js - Etapa 3 de la nueva etapa de mejoras (MEJ.3,
 * ADR 229).
 *
 * MEJ.3a (D1, D2): el tamaño de la letra en Ajustes, que se ve en el acto,
 * se guarda en este teléfono y no hace salir nada de la pantalla a 320 px.
 */

import { test, expect } from '@playwright/test';
import { sembrar, estadoBase } from './helpers/estado.js';

const CUENTA = {
  id: 'c1', nombre: 'Bancolombia Ahorros', banco: 'Bancolombia', tipo: 'Ahorros',
  saldo: 2_400_000, activa: true, fechaCreacion: '2026-01-01T00:00:00.000Z',
};

const letraRaiz = (page) => page.evaluate(() => getComputedStyle(document.documentElement).fontSize);
const sinDesborde = (page) => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);

test.describe('MEJ.3a: el tamaño de la letra (ADR 229 D1)', () => {
  test('en el teléfono se elige en Ajustes, se ve en el acto y sigue al volver', async ({ page }) => {
    await page.setViewportSize({ width: 393, height: 852 });
    await sembrar(page, estadoBase({ cuentas: [CUENTA], config: { ultimaVersionVista: 9999 } }));
    await page.goto('/#config');
    const fila = page.locator('[data-action="config-fila"][data-fila="letra"]');
    await expect(fila.locator('.config-fila__estado')).toHaveText('Normal');
    await fila.click();
    await expect(page.locator('input[name="letra"][value="normal"]')).toBeChecked();
    await page.locator('label:has(input[name="letra"][value="muy-grande"])').click();
    await expect.poll(() => letraRaiz(page)).toBe('20.8px');
    await expect(fila.locator('.config-fila__estado')).toHaveText('Muy grande');
    expect(await page.evaluate(() => localStorage.getItem('fk_letra'))).toBe('muy-grande');

    await page.reload();
    await expect.poll(() => letraRaiz(page)).toBe('20.8px');
    await page.goto('/#config');
    await page.locator('[data-action="config-fila"][data-fila="letra"]').click();
    await page.locator('label:has(input[name="letra"][value="normal"])').click();
    await expect.poll(() => letraRaiz(page)).toBe('16px');
    expect(await page.evaluate(() => localStorage.getItem('fk_letra'))).toBeNull();
  });

  test('a 320 px con Muy grande, Inicio, Mis cuentas y Ajustes no se salen de la pantalla', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await sembrar(page, estadoBase({ cuentas: [CUENTA], config: { ultimaVersionVista: 9999 } }));
    await page.addInitScript(() => localStorage.setItem('fk_letra', 'muy-grande'));
    await page.goto('/#dash');
    await expect.poll(() => letraRaiz(page)).toBe('20.8px');
    expect(await sinDesborde(page)).toBe(true);
    await page.goto('/#tesoreria');
    expect(await sinDesborde(page)).toBe(true);
    await page.goto('/#config');
    await page.locator('[data-action="config-fila"][data-fila="letra"]').click();
    const opciones = page.locator('.config-letra__opciones label');
    await expect(opciones).toHaveCount(4);
    for (const op of await opciones.all()) {
      const caja = await op.boundingBox();
      expect(caja.x + caja.width).toBeLessThanOrEqual(320);
    }
    expect(await sinDesborde(page)).toBe(true);
  });

  test('el escritorio la tiene en "La app", junto al tema', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await sembrar(page, estadoBase({ cuentas: [CUENTA], config: { ultimaVersionVista: 9999 } }));
    await page.goto('/#config');
    await page.locator('label:has(input[name="letra"][value="grande"])').click();
    await expect.poll(() => letraRaiz(page)).toBe('18.4px');
  });

  test('los campos del teléfono crecen con la letra y nunca bajan de 16 px (D2)', async ({ page }) => {
    await page.setViewportSize({ width: 393, height: 852 });
    await sembrar(page, estadoBase({ cuentas: [CUENTA], config: { ultimaVersionVista: 9999 } }));
    await page.addInitScript(() => { if (!localStorage.getItem('fk_letra')) localStorage.setItem('fk_letra', 'grande'); });
    await page.goto('/#config');
    await page.locator('[data-action="config-fila"][data-fila="perfil"]').click();
    expect(await page.locator('#config-nombre').evaluate(el => getComputedStyle(el).fontSize)).toBe('18.4px');
    await page.evaluate(() => localStorage.setItem('fk_letra', 'pequeno'));
    await page.reload();
    await page.locator('[data-action="config-fila"][data-fila="perfil"]').click();
    expect(await page.locator('#config-nombre').evaluate(el => getComputedStyle(el).fontSize)).toBe('16px');
  });
});
