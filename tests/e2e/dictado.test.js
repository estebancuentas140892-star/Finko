/**
 * dictado.test.js - Cuéntale a Finko en el navegador de verdad (DIC.1, ADR 242).
 *
 * Cubre:
 * - "Cuéntale a Finko" en Registrar abre la hoja en "dictar"; lo dicho
 *   muestra la colilla (valor, fecha, categoría y nota) y "Registrar como
 *   gasto" abre el gasto con todo puesto. Solo se guarda al confirmar.
 * - "Hablar" con un reconocimiento de voz simulado (el de verdad necesita
 *   un micrófono): lo oído llega al recuadro y se lee al terminar.
 * - A 320, 375 y 430 px, y con la letra del teléfono al 130 %, nada se sale
 *   de la hoja y los botones miden al menos 44 px.
 */

import { test, expect } from '@playwright/test';
import { sembrar, estadoBase, leerEstado } from './helpers/estado.js';

test.use({ viewport: { width: 390, height: 844 } });

const CUENTA = { id: 'bc', nombre: 'Ahorros', banco: 'Bancolombia', tipo: 'Ahorros', saldo: 1_000_000, activa: true, fechaCreacion: '2026-01-01' };
const DICHO = 'ayer salí con mi mamá a comprar en el supermercado y gasté un total de 120000 pesos';

const quieta = page => page.waitForFunction(() => document.getAnimations()
  .every(a => a.playState !== 'running' || a.effect?.getTiming().iterations === Infinity));

async function abrirDictado(page) {
  await sembrar(page, estadoBase({ cuentas: [CUENTA] }));
  await page.goto('/#dash');
  await page.waitForSelector('#sec-dash.active', { timeout: 10_000 });
  await page.click('.nav-item--registrar');
  await page.click('.registrar__tile[data-kind="gasto"]');
  await expect(page.locator('#modal-escaner[data-open]')).toHaveCount(1);
  await expect(page.locator('#modal-escaner-title')).toHaveText('Registrar un gasto');
  await expect(page.locator('#modal-escaner [data-escaner-estado="dictar"]')).toBeVisible();
}

test.describe('Cuéntale a Finko (ADR 242)', () => {
  test('lo dicho arma la colilla; el gasto abre con todo puesto y se guarda al confirmar', async ({ page }) => {
    await abrirDictado(page);
    await page.fill('#escaner-dictado', DICHO);
    await page.click('#modal-escaner [data-escaner-form-dictado] [type="submit"]');
    const resultado = page.locator('#modal-escaner [data-escaner-estado="resultado"]');
    await expect(resultado).toBeVisible();
    await expect(resultado.locator('.escaner__total-valor')).toHaveText('$120.000');
    await expect(resultado.locator('.escaner__campo', { hasText: 'Categoría' })).toContainText('Mercado');
    await expect(resultado.locator('.escaner__campo', { hasText: 'Nota' })).toContainText('Supermercado con mi mamá');

    await resultado.locator('[data-escaner-registra][data-target-action="nuevo-gasto"]').click();
    await expect(page.locator('#modal-gasto[data-open]')).toHaveCount(1);
    expect((await leerEstado(page)).gastos).toHaveLength(0);
    await expect(page.locator('#form-gasto')).toHaveAttribute('data-etapa-actual', 'revisar');
    await page.locator('#form-gasto [type="submit"]').click();
    await expect.poll(async () => (await leerEstado(page)).gastos.length).toBe(1);
    const [gasto] = (await leerEstado(page)).gastos;
    expect(gasto).toMatchObject({ monto: 120000, categoria: 'Mercado', nota: 'Supermercado con mi mamá' });
  });

  test('"Hablar": lo oído llega al recuadro y se lee al terminar', async ({ page }) => {
    await page.addInitScript(() => {
      // Chrome trae su propio reconocimiento: se cambia por uno que no oye.
      window.SpeechRecognition = window.webkitSpeechRecognition = class {
        start() { window.__escucha = this; }
        stop() { this.onend?.(); }
        abort() { this.onend?.(); }
      };
    });
    await abrirDictado(page);
    await page.click('#modal-escaner [data-action="dictar-escuchar"]');
    await expect(page.locator('#modal-escaner [data-action="dictar-escuchar"]')).toHaveAttribute('aria-pressed', 'true');
    await page.evaluate(() => window.__escucha.onresult({ results: [[{ transcript: 'gasté 25 mil en el almuerzo' }]] }));
    await expect(page.locator('#escaner-dictado')).toHaveValue('gasté 25 mil en el almuerzo');
    await page.click('#modal-escaner [data-action="dictar-escuchar"]');
    const registrar = page.locator('#modal-escaner [data-escaner-registra][data-target-action="nuevo-gasto"]');
    await expect(registrar).toHaveAttribute('data-monto', '25000');
    await expect(registrar).toHaveAttribute('data-categoria', 'Restaurantes');
  });
});

test.describe('La hoja de dictar en cada ancho de teléfono', () => {
  for (const ancho of [320, 375, 430]) {
    test(`a ${ancho} px y con la letra al 130 % nada se sale, ni al dictar ni con la colilla`, async ({ page }) => {
      await page.setViewportSize({ width: ancho, height: 740 });
      await page.addInitScript(() => {
        window.SpeechRecognition = window.webkitSpeechRecognition = class { start() {} stop() {} abort() {} };
        document.addEventListener('DOMContentLoaded', () => { document.documentElement.style.fontSize = '20.8px'; });
      });
      await abrirDictado(page);
      const desbordes = () => page.evaluate(() => {
        const hoja = document.querySelector('#modal-escaner');
        const fuera = [...hoja.querySelectorAll('.escaner *')].filter((el) => {
          const r = el.getBoundingClientRect();
          return r.width > 0 && (r.right > window.innerWidth + 0.5 || r.left < -0.5);
        });
        return { pagina: document.documentElement.scrollWidth - window.innerWidth, fuera: fuera.map(el => el.className || el.tagName) };
      });
      const botones = async () => {
        for (const alto of await page.locator('#modal-escaner .escaner__boton:not([hidden])').evaluateAll(els => els.map(e => e.getBoundingClientRect().height))) {
          expect(alto).toBeGreaterThanOrEqual(44);
        }
      };
      await quieta(page);
      expect(await desbordes()).toEqual({ pagina: 0, fuera: [] });
      await botones();

      await page.fill('#escaner-dictado', DICHO);
      await page.click('#modal-escaner [data-escaner-form-dictado] [type="submit"]');
      await expect(page.locator('#modal-escaner [data-escaner-estado="resultado"]')).toBeVisible();
      await quieta(page);
      expect(await desbordes()).toEqual({ pagina: 0, fuera: [] });
      await botones();
    });
  }
});
