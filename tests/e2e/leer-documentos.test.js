/**
 * leer-documentos.test.js - a quien se le pide aceptar los términos otra vez
 * puede leerlos: el documento se abre encima de la pregunta (ADR 378 D1).
 */

import { test, expect } from '@playwright/test';
import { estadoBase, sembrar } from './helpers/estado.js';

for (const [aparato, viewport] of [['teléfono', { width: 393, height: 787 }], ['computador', { width: 1280, height: 800 }]]) {
  for (const nivel of ['principiante', 'intermedio', 'avanzado']) {
    test(`los términos se leen encima del aviso, ${aparato}, ${nivel}`, async ({ page }) => {
      await page.setViewportSize(viewport);
      await sembrar(page, estadoBase({ config: { nivel, legalAceptado: { version: 'vieja', fecha: '2026-01-01' } } }));
      await page.goto('/');
      const encima = () => page.evaluate(() => document.elementFromPoint(window.innerWidth / 2, window.innerHeight / 2)?.closest('.modal-overlay')?.id);
      await expect.poll(encima).toBe('aceptacion-legal');
      await page.locator('#aceptacion-legal [data-doc="terminos"]').click();
      await expect.poll(encima).toBe('modal-legal');
      await expect(page.locator('#modal-legal-body')).toContainText('Finko es gratis y no es un banco');
      await page.keyboard.press('Escape');
      await expect.poll(encima).toBe('aceptacion-legal');
    });
  }
}
