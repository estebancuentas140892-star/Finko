/**
 * El aviso lleva el logo y el color del lugar del que habla (ADR 391), igual
 * en los tres niveles, y Deshacer devuelve lo que se quitó.
 */
import { test, expect } from '@playwright/test';
import { sembrar, estadoBase, leerEstado } from './helpers/estado.js';

const CUENTAS = [
  { id: 'c1', nombre: 'Nequi', banco: 'Nequi', tipo: 'Nequi', saldo: 1_500_000, activa: true, fechaCreacion: '2026-01-01T00:00:00.000Z' },
  { id: 'c2', nombre: 'Bancolombia', banco: 'Bancolombia', tipo: 'Ahorros', saldo: 300_000, activa: true, fechaCreacion: '2026-01-01T00:00:00.000Z' },
];

test.use({ viewport: { width: 320, height: 640 }, hasTouch: true });

for (const nivel of ['principiante', 'intermedio', 'avanzado']) {
  for (const tema of ['light', 'dark']) {
    test(`en ${nivel} y tema ${tema}, archivar Nequi lo dice con su color y se deshace`, async ({ page }) => {
      await page.addInitScript(t => localStorage.setItem('fk_theme', t), tema);
      await sembrar(page, estadoBase({ cuentas: CUENTAS, config: { nivel, ultimaVersionVista: 9999 } }));
      await page.goto('/#tesoreria');
      await page.evaluate(() => {
        const b = Object.assign(document.createElement('button'), { id: 'archivar' });
        Object.assign(b.dataset, { action: 'archivar-cuenta', id: 'c1' });
        document.body.append(b);
        b.click();
        b.remove();
      });
      await page.getByRole('button', { name: 'Archivar la cuenta' }).click();
      const aviso = page.locator('.fk-toast--lugar');
      await expect(aviso).toContainText('Archivaste Nequi');
      await expect(aviso.locator('.bank-avatar')).toBeVisible();
      const cerrar = await aviso.locator('.fk-toast__cerrar').boundingBox();
      expect(Math.min(cerrar.width, cerrar.height)).toBeGreaterThanOrEqual(44);
      expect(await aviso.evaluate(e => e.scrollWidth - e.clientWidth)).toBe(0);
      await aviso.getByRole('button', { name: 'Deshacer' }).click();
      await expect(aviso).toHaveCount(0);
      await expect.poll(async () => (await leerEstado(page)).cuentas.map(c => c.activa)).toEqual([true, true]);
    });
  }
}
