/**
 * dictado.test.js - Cuéntale a Finko en el navegador de verdad (DIC.1, ADR 242).
 *
 * Cubre:
 * - "Cuéntale a Finko" en Registrar abre la hoja en "dictar"; lo dicho
 *   abre de una vez la factura del gasto con todo puesto (ADR 248 D1).
 *   Solo se guarda al confirmar. Es el único formulario: lo dicho, "¿Va en
 *   otro lado?" y "Decirlo otra vez" van en su franja, y cerrarla no deja
 *   otra hoja abierta (ADR 256).
 * - "Hablar" con un reconocimiento de voz simulado (el de verdad necesita
 *   un micrófono): lo oído llega al recuadro y se lee al terminar.
 * - A 320, 375 y 430 px, y con la letra del teléfono al 130 %, nada se sale
 *   de la hoja y los botones miden al menos 44 px.
 */

import { test, expect } from '@playwright/test';
import { sembrar, estadoBase, leerEstado } from './helpers/estado.js';
import { abrirHojaDelComputador } from './helpers/registrar.js';

test.use({ viewport: { width: 390, height: 844 } });

const CUENTA = { id: 'bc', nombre: 'Ahorros', banco: 'Bancolombia', tipo: 'Ahorros', saldo: 1_000_000, activa: true, fechaCreacion: '2026-01-01' };
const DICHO = 'ayer salí con mi mamá a comprar en el supermercado y gasté un total de 120000 pesos';

const quieta = page => page.waitForFunction(() => document.getAnimations()
  .every(a => a.playState !== 'running' || a.effect?.getTiming().iterations === Infinity));

async function abrirDictado(page) {
  await sembrar(page, estadoBase({ cuentas: [CUENTA] }));
  await page.goto('/#dash');
  await page.waitForSelector('#sec-dash.active', { timeout: 10_000 });
  await abrirHojaDelComputador(page, 'gasto');
  await expect(page.locator('#modal-escaner[data-open]')).toHaveCount(1);
  await expect(page.locator('#modal-escaner-title')).toHaveText('Registrar un gasto');
  await expect(page.locator('#modal-escaner [data-escaner-estado="dictar"]')).toBeVisible();
}

test.describe('Cuéntale a Finko (ADR 242)', () => {
  test('lo dicho abre la factura del gasto con todo puesto y se guarda al confirmar', async ({ page }) => {
    await abrirDictado(page);
    await page.fill('#escaner-dictado', DICHO);
    await page.click('#modal-escaner [data-escaner-form-dictado] [type="submit"]');
    // ADR 248 D1: sin la colilla en medio, la factura del gasto.
    await expect(page.locator('#modal-gasto[data-open]')).toHaveCount(1);
    await expect(page.locator('#modal-escaner[data-open]')).toHaveCount(0);
    await expect(page.locator('#form-gasto')).toHaveAttribute('data-etapa-actual', 'revisar');
    await expect(page.locator('#form-gasto [name="monto"]')).toHaveValue('120.000');
    expect((await leerEstado(page)).gastos).toHaveLength(0);
    await page.locator('#form-gasto [type="submit"]').click();
    await expect.poll(async () => (await leerEstado(page)).gastos.length).toBe(1);
    const [gasto] = (await leerEstado(page)).gastos;
    expect(gasto).toMatchObject({ monto: 120000, categoria: 'Mercado', nota: 'Supermercado con mi mamá' });
    // Registrado: la colilla no vuelve.
    await expect(page.locator('.modal-overlay[data-open]')).toHaveCount(0);
  });

  test('la factura abre completa, sin preguntas: en qué fue, necesidad o deseo y el valor aunque dudara (ADR 248 D3)', async ({ page }) => {
    await abrirDictado(page);
    await page.fill('#escaner-dictado', 'gasté 30 mil en una pizza y 5 mil en el bus');
    await page.click('#modal-escaner [data-escaner-form-dictado] [type="submit"]');
    const form = page.locator('#modal-gasto[data-open] #form-gasto');
    await expect(form).toHaveAttribute('data-etapa-actual', 'revisar');
    await expect(form.locator('[name="subcategoriaId"]:checked')).toHaveValue('rest-rapida');
    // Tocar el valor en el papel lo deja cambiar.
    await form.locator('[data-gasto-ir="monto"]').first().click();
    await expect(form).toHaveAttribute('data-etapa-actual', 'monto');
  });

  test('un gasto que "depende" se guarda sin preguntar si fue necesidad o deseo', async ({ page }) => {
    await abrirDictado(page);
    await page.fill('#escaner-dictado', 'me di un gusto, gasté 60 mil en una cena');
    await page.click('#modal-escaner [data-escaner-form-dictado] [type="submit"]');
    const form = page.locator('#modal-gasto[data-open] #form-gasto');
    await expect(form).toHaveAttribute('data-etapa-actual', 'revisar');
    await form.locator('[type="submit"]').click();
    await expect.poll(async () => (await leerEstado(page)).gastos.length).toBe(1);
    expect((await leerEstado(page)).gastos[0]).toMatchObject({ monto: 60000, categoria: 'Restaurantes', subcategoriaId: 'rest-salida', caracter: 'gusto' });
  });

  test('un solo formulario: la franja trae lo dicho y "Decirlo otra vez"; cerrar no deja otra hoja (ADR 256)', async ({ page }) => {
    await abrirDictado(page);
    await page.fill('#escaner-dictado', DICHO);
    await page.click('#modal-escaner [data-escaner-form-dictado] [type="submit"]');
    await expect(page.locator('#modal-gasto[data-open]')).toHaveCount(1);
    const franja = page.locator('#modal-gasto [data-dicho-franja]');
    await expect(franja).toContainText('supermercado');
    await franja.locator('summary').click();
    await franja.locator('[data-action="escanear-dictar"]').click();
    // Vuelve a la voz con lo dicho en el recuadro, y la factura se cerró.
    await expect(page.locator('#modal-gasto[data-open]')).toHaveCount(0);
    await expect(page.locator('#modal-escaner[data-open] [data-escaner-estado="dictar"]')).toBeVisible();
    await expect(page.locator('#escaner-dictado')).toHaveValue(DICHO);
    await page.click('#modal-escaner [data-escaner-form-dictado] [type="submit"]');
    await expect(page.locator('#modal-gasto[data-open]')).toHaveCount(1);
    await expect(page.locator('#modal-gasto [data-dicho-franja]')).toHaveCount(1);
    await page.locator('#modal-gasto .modal__close').click();
    await expect(page.locator('.modal-overlay[data-open]')).toHaveCount(0);
    await expect(page.locator('[data-dicho-franja]')).toHaveCount(0);
    expect((await leerEstado(page)).gastos).toHaveLength(0);
  });

  test('cambiar el valor desde la factura vuelve a ella, sin preguntar otra vez la categoría (ADR 256 D3)', async ({ page }) => {
    await abrirDictado(page);
    await page.fill('#escaner-dictado', DICHO);
    await page.click('#modal-escaner [data-escaner-form-dictado] [type="submit"]');
    const form = page.locator('#modal-gasto[data-open] #form-gasto');
    await expect(form).toHaveAttribute('data-etapa-actual', 'revisar');
    await form.locator('[data-gasto-ir="monto"]').first().click();
    await expect(form).toHaveAttribute('data-etapa-actual', 'monto');
    await form.locator('[name="monto"]').fill('95.000');
    await form.locator('[data-etapa="monto"] [data-gasto-seguir]').click();
    await expect(form).toHaveAttribute('data-etapa-actual', 'revisar');
    await expect(form.locator('[name="categoria"]:checked')).toHaveValue('Mercado');
    await form.locator('[type="submit"]').click();
    await expect.poll(async () => (await leerEstado(page)).gastos.length).toBe(1);
    expect((await leerEstado(page)).gastos[0]).toMatchObject({ monto: 95000, categoria: 'Mercado' });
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
    // ADR 248 D1: lo oído abre la factura del gasto con lo entendido.
    await expect(page.locator('#modal-gasto[data-open]')).toHaveCount(1);
    await expect(page.locator('#form-gasto [name="monto"]')).toHaveValue('25.000');
    await expect(page.locator('#form-gasto [name="categoria"]:checked')).toHaveValue('Restaurantes');
  });
});

test.describe('La hoja de dictar en cada ancho de teléfono', () => {
  for (const ancho of [320, 375, 430]) {
    test(`a ${ancho} px y con la letra al 130 % nada se sale, ni al dictar ni en la franja de la factura`, async ({ page }) => {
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
      // ADR 256 D2: la franja de la factura, desplegada, cabe en el ancho.
      await expect(page.locator('#modal-gasto[data-open]')).toHaveCount(1);
      await page.locator('#modal-gasto [data-dicho-franja] summary').click();
      await quieta(page);
      expect(await page.evaluate(() => {
        const fuera = [...document.querySelectorAll('#modal-gasto [data-dicho-franja] *')].filter((el) => {
          const r = el.getBoundingClientRect();
          return r.width > 0 && (r.right > window.innerWidth + 0.5 || r.left < -0.5);
        });
        return { pagina: document.documentElement.scrollWidth - window.innerWidth, fuera: fuera.map(el => el.className || el.tagName) };
      })).toEqual({ pagina: 0, fuera: [] });
      for (const alto of await page.locator('#modal-gasto [data-dicho-franja] summary, #modal-gasto [data-dicho-franja] .btn').evaluateAll(els => els.map(e => e.getBoundingClientRect().height))) {
        expect(alto).toBeGreaterThanOrEqual(44);
      }
    });
  }
});
