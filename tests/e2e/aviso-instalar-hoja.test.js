/**
 * aviso-instalar-hoja.test.js - el aviso "Instala Finko en tu celular" no
 * tapa una hoja abierta. En Safari del iPhone (sin instalar) quedaba encima
 * de "Con una entidad" y de "Seguir" en las hojas, y no se podían tocar.
 */

import { test, expect, devices } from '@playwright/test';
import { sembrar, estadoBase } from './helpers/estado.js';
import { hacer } from './helpers/registrar.js';

test.use({ viewport: { width: 390, height: 664 }, userAgent: devices['iPhone 13'].userAgent, hasTouch: true });

test('con una hoja abierta el aviso se esconde y vuelve al cerrarla', async ({ page }) => {
  await sembrar(page, estadoBase());
  await page.goto('/#deudas');
  await page.waitForSelector('#sec-compromisos.active', { timeout: 10_000 });
  const aviso = page.locator('#install-banner');
  await expect(aviso).toBeVisible();

  await hacer(page, 'comp-elegir-tipo-nuevo');
  await expect(aviso).toBeHidden();
  await page.click('#modal-escaner [data-action="dictar-elegir-tipo"][data-tipo="deuda-entidad"]', { timeout: 5_000 });
  await page.click('#modal-escaner [data-escaner-a-mano]', { timeout: 5_000 });
  await expect(page.locator('#modal-compromiso[data-open]')).toHaveCount(1);

  await page.keyboard.press('Escape');
  await expect(page.locator('.modal-overlay[data-open]')).toHaveCount(0);
  await expect(aviso).toBeVisible();
});
