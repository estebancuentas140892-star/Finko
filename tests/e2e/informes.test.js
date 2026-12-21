/**
 * informes.test.js - "Tu informe" en el navegador de verdad (MEJ.5, ADR 233).
 *
 * Cubre:
 * - La tarjeta "Tu informe" de Análisis abre la hoja; "Descargar en PDF" baja
 *   el .pdf del mes con su nombre y el logo de Finko; con Excel elegido baja
 *   un .xlsx, que es un ZIP con el libro adentro.
 * - La fila "Descargar un informe" de Ajustes abre la misma hoja.
 * - A 320, 360, 375, 393 y 430 px, y con la letra al 130 %, nada se sale de la
 *   hoja ni de la tarjeta, y los botones miden al menos 44 px.
 *
 * Todos los datos son inventados.
 */

import { test, expect } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import { sembrar, estadoBase } from './helpers/estado.js';

test.use({ viewport: { width: 390, height: 844 } });

const hoyISO = new Date().toISOString().slice(0, 10);
const CUENTA = { id: 'bc', nombre: 'Ahorros', banco: 'Bancolombia', tipo: 'Ahorros', saldo: 1_000_000, activa: true, fechaCreacion: '2026-01-01' };
const ESTADO = estadoBase({
  cuentas: [CUENTA],
  gastos: [
    { id: 'g1', monto: 45_900, categoria: 'Mercado', fecha: hoyISO, cuentaId: 'bc', nota: 'Exito' },
    { id: 'g2', monto: 12_000, categoria: 'Restaurantes', fecha: hoyISO, cuentaId: 'bc' },
  ],
});

const quieta = page => page.waitForFunction(() => document.getAnimations()
  .every(a => a.playState !== 'running' || a.effect?.getTiming().iterations === Infinity));

async function abrirDesdeAnalisis(page) {
  await sembrar(page, ESTADO);
  await page.goto('/#analisis');
  await page.waitForSelector('#sec-analisis.active', { timeout: 10_000 });
  await page.locator('.informe-entrada [data-action="informe-abrir"]').click();
  await expect(page.locator('#modal-informe[data-open]')).toHaveCount(1);
}

test.describe('Tu informe (ADR 233)', () => {
  test('desde Análisis: la hoja cuenta los movimientos del mes y descarga el PDF con el logo', async ({ page }) => {
    await abrirDesdeAnalisis(page);
    await expect(page.locator('#modal-informe [data-informe-cuenta]')).toContainText('2 movimientos');
    await expect(page.locator('#modal-informe [data-informe-descargar]')).toHaveText('Descargar en PDF');
    const [descarga] = await Promise.all([
      page.waitForEvent('download'),
      page.locator('#modal-informe [data-informe-descargar]').click(),
    ]);
    expect(descarga.suggestedFilename()).toBe(`finko-informe-${hoyISO.slice(0, 8)}01-al-${hoyISO}.pdf`);
    const pdf = (await readFile(await descarga.path())).toString('latin1');
    expect(pdf.startsWith('%PDF-1.4')).toBe(true);
    expect(pdf).toContain('(Informe financiero personal) Tj');
    expect(pdf).toContain('(Exito) Tj');
    expect(pdf).toContain('/Filter /DCTDecode');
    expect(pdf.trimEnd().endsWith('%%EOF')).toBe(true);
    await expect(page.locator('#modal-informe[data-open]')).toHaveCount(0);
  });

  test('con Excel elegido, el botón lo dice y baja el libro', async ({ page }) => {
    await abrirDesdeAnalisis(page);
    await page.locator('#modal-informe .informe__formatos label', { hasText: 'Excel' }).click();
    await expect(page.locator('#modal-informe [data-informe-descargar]')).toHaveText('Descargar en Excel');
    const [descarga] = await Promise.all([
      page.waitForEvent('download'),
      page.locator('#modal-informe [data-informe-descargar]').click(),
    ]);
    expect(descarga.suggestedFilename()).toBe(`finko-informe-${hoyISO.slice(0, 8)}01-al-${hoyISO}.xlsx`);
    const bytes = await readFile(await descarga.path());
    expect(bytes.subarray(0, 2).toString('latin1')).toBe('PK');
    expect(bytes.includes(Buffer.from('xl/workbook.xml'))).toBe(true);
    await expect(page.locator('#modal-informe[data-open]')).toHaveCount(0);
  });

  test('"Elegir las fechas" muestra desde y hasta, y avisa si no sirven', async ({ page }) => {
    await abrirDesdeAnalisis(page);
    await page.selectOption('#informe-periodo', 'fechas');
    await expect(page.locator('#informe-desde')).toBeVisible();
    await page.fill('#informe-desde', hoyISO);
    await page.fill('#informe-hasta', `${hoyISO.slice(0, 8)}01`);
    await page.locator('#informe-hasta').dispatchEvent('change');
    await expect(page.locator('#modal-informe [data-informe-cuenta]')).toContainText('la primera fecha no puede ser después');
  });

  test('Ajustes ya no lo repite: el informe vive en Análisis (ADR 265)', async ({ page }) => {
    await sembrar(page, ESTADO);
    await page.goto('/#config');
    await page.waitForSelector('#sec-config.active', { timeout: 10_000 });
    await page.locator('[data-action="config-fila"][data-fila="datos"]').click();
    await expect(page.locator('#config-fila-datos [data-action="importar-datos"]')).toBeVisible();
    await expect(page.locator('#panel-config [data-action="informe-abrir"]')).toHaveCount(0);
  });
});

test.describe('La hoja y la tarjeta del informe en cada ancho de teléfono', () => {
  for (const ancho of [320, 360, 375, 393, 430]) {
    test(`a ${ancho} px y con la letra al 130 % nada se sale`, async ({ page }) => {
      await page.setViewportSize({ width: ancho, height: 740 });
      await page.addInitScript(() => {
        document.addEventListener('DOMContentLoaded', () => { document.documentElement.style.fontSize = '20.8px'; });
      });
      await sembrar(page, ESTADO);
      await page.goto('/#analisis');
      await page.waitForSelector('#sec-analisis.active', { timeout: 10_000 });
      const desbordes = (selector) => page.evaluate((sel) => {
        const fuera = [...document.querySelectorAll(`${sel} *`)].filter((el) => {
          const r = el.getBoundingClientRect();
          return r.width > 0 && (r.right > window.innerWidth + 0.5 || r.left < -0.5);
        });
        return { pagina: document.documentElement.scrollWidth - window.innerWidth, fuera: fuera.map(el => el.className || el.tagName) };
      }, selector);
      expect(await desbordes('.informe-entrada')).toEqual({ pagina: 0, fuera: [] });
      expect((await page.locator('.informe-entrada__boton').boundingBox()).height).toBeGreaterThanOrEqual(44);

      await page.locator('.informe-entrada__boton').click();
      await expect(page.locator('#modal-informe[data-open]')).toHaveCount(1);
      await page.selectOption('#informe-periodo', 'fechas');
      await quieta(page);
      expect(await desbordes('#modal-informe .informe')).toEqual({ pagina: 0, fuera: [] });
      for (const alto of await page.locator('#modal-informe .informe__formatos label span').evaluateAll(els => els.map(e => e.getBoundingClientRect().height))) {
        expect(alto).toBeGreaterThanOrEqual(44);
      }
      for (const alto of await page.locator('#modal-informe .modal__footer .btn').evaluateAll(els => els.filter(e => e.offsetParent).map(e => e.getBoundingClientRect().height))) {
        expect(alto).toBeGreaterThanOrEqual(44);
      }
    });
  }
});
