/**
 * proteger-y-compartir.test.js - Etapa 1 (ADR 226): borrar todo con
 * protección y "Comparte Finko".
 *
 * Lo que los unitarios no cubren:
 * - D1: el flujo real de "Borrar todos mis datos": la hoja cuenta lo que se
 *   va, el botón espera la palabra ELIMINAR, el respaldo se descarga de
 *   verdad antes de borrar y, tras la recarga, Finko arranca de cero, sin
 *   los documentos guardados en el teléfono (ADR 228 D10).
 * - D1: sin la palabra no se borra nada.
 * - D4: "Comparte Finko" en Ajustes llama a la hoja del sistema con el enlace
 *   de la app y, sin ella, deja los destinos a la vista.
 */

import { test, expect } from '@playwright/test';
import { estadoBase, leerEstado, conLegalAlDia } from './helpers/estado.js';
import { STORAGE_KEY } from '../../modules/core/storage.js';

const CUENTA = { id: 'c1', nombre: 'Nequi', banco: 'Nequi', tipo: 'Nequi', saldo: 500_000, activa: true, fechaCreacion: '2026-07-01T00:00:00.000Z' };
const GASTO = (id) => ({ id, descripcion: `Gasto ${id}`, monto: 10_000, fecha: '2026-12-10', categoria: 'alimentacion', cuentaId: 'c1' });

/**
 * Siembra una sola vez por pestaña: el borrado limpia `localStorage` y la
 * recarga no debe volver a llenarlo.
 */
async function sembrarUnaVez(page, estado) {
  await page.addInitScript(([clave, st]) => {
    if (globalThis.sessionStorage.getItem('fk-e2e-sembrado')) return;
    localStorage.setItem(clave, JSON.stringify(st));
    globalThis.sessionStorage.setItem('fk-e2e-sembrado', '1');
  }, [STORAGE_KEY, conLegalAlDia(estado)]);
}

test.describe('ADR 226 D1: borrar todos tus datos', () => {
  test('cuenta lo que se va, pide ELIMINAR, descarga el respaldo y borra', async ({ page }) => {
    await sembrarUnaVez(page, estadoBase({ cuentas: [CUENTA], gastos: [GASTO('g1'), GASTO('g2')] }));
    await page.goto('/#config');
    // Un documento guardado en el teléfono, con la base abierta como la deja el escáner.
    const guardados = await page.evaluate(async () => {
      const m = await import('/modules/infra/adjuntos.js');
      await m.guardarAdjunto({ ficha: { titulo: 'Recibo de prueba' }, archivo: new Blob(['x'], { type: 'image/jpeg' }) });
      return (await m.listarAdjuntos()).length;
    });
    expect(guardados).toBe(1);
    await page.locator('[data-action="resetear-app"]').click();

    const hoja = page.locator('.modal-overlay[data-open]').filter({ has: page.locator('#confirm-title') });
    await expect(hoja.locator('#confirm-title')).toHaveText('¿Borrar todos tus datos?');
    await expect(hoja.locator('[data-borra="gastos"]')).toContainText('2 gastos');
    await expect(hoja.locator('[data-borra="cuentas"]')).toContainText('1 cuenta');

    const borrar = hoja.locator('[data-role="confirmar"]');
    await expect(borrar).toBeDisabled();
    await expect(hoja.locator('#confirm-casilla')).toBeChecked();
    await hoja.locator('#confirm-palabra').fill('eliminar');
    await expect(borrar).toBeEnabled();

    const [descarga] = await Promise.all([page.waitForEvent('download'), borrar.click()]);
    expect(descarga.suggestedFilename()).toMatch(/^finko-backup-\d{4}-\d{2}-\d{2}\.json$/);

    // Tras la recarga, Finko arranca de cero: el onboarding vuelve.
    await expect(page.locator('#onboarding[data-open]')).toBeVisible({ timeout: 10_000 });
    const st = await leerEstado(page);
    expect(st.gastos ?? []).toHaveLength(0);
    expect(st.cuentas ?? []).toHaveLength(0);
    const bases = await page.evaluate(async () => (await indexedDB.databases()).map(b => b.name));
    expect(bases).not.toContain('fk_adjuntos');
  });

  test('sin la palabra no se borra nada', async ({ page }) => {
    await sembrarUnaVez(page, estadoBase({ cuentas: [CUENTA], gastos: [GASTO('g1')] }));
    await page.goto('/#config');
    await page.locator('[data-action="resetear-app"]').click();

    const hoja = page.locator('.modal-overlay[data-open]').filter({ has: page.locator('#confirm-title') });
    await hoja.locator('#confirm-palabra').fill('borrar');
    await expect(hoja.locator('[data-role="confirmar"]')).toBeDisabled();
    await hoja.locator('#confirm-palabra').press('Enter');
    await page.keyboard.press('Escape');
    await expect(hoja).toHaveCount(0);

    const st = await leerEstado(page);
    expect(st.gastos).toHaveLength(1);
    expect(st.cuentas).toHaveLength(1);
  });
});

test.describe('ADR 226 D4: Comparte Finko', () => {
  test('con la hoja del sistema, "Compartir" manda la frase y el enlace de la app', async ({ page }) => {
    await page.addInitScript(() => {
      window.__compartido = null;
      navigator.share = (datos) => { window.__compartido = datos; return Promise.resolve(); };
    });
    await sembrarUnaVez(page, estadoBase({ perfil: { nombre: 'Laura', smmlv: 1750905 } }));
    await page.goto('/#config');

    await page.locator('[data-action="compartir-finko"]').click();
    const datos = await page.evaluate(() => window.__compartido);
    expect(datos.title).toBe('Finko');
    expect(datos.url).toBe(new URL('/', page.url()).href);
    expect(datos.text).toContain('Te recomiendo Finko');
    expect(datos.text).not.toContain('Laura');
  });

  test('sin la hoja del sistema, "Compartir" copia el enlace (ADR 265)', async ({ page }) => {
    await page.addInitScript(() => {
      delete globalThis.Navigator.prototype.share;
      window.__copiado = null;
      Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: (t) => { window.__copiado = t; return Promise.resolve(); } } });
    });
    await sembrarUnaVez(page, estadoBase());
    await page.goto('/#config');

    const bloque = page.locator('section[aria-labelledby="config-compartir-title"]');
    await expect(bloque.locator('button, a')).toHaveCount(1);
    await bloque.locator('[data-action="compartir-finko"]').click();
    await expect.poll(() => page.evaluate(() => window.__copiado)).toBe(new URL('/', page.url()).href);
    await expect(page.locator('.fk-toast')).toContainText('Copiaste el enlace de Finko');
  });
});
