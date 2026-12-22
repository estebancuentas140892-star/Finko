/**
 * ubicarse.test.js - encontrar cada parte de Finko en el teléfono (ADR 272 y 273).
 *
 * Más por grupos y por nivel, la lupa en el mismo lugar de todas las
 * secciones, buscar con palabras de la calle, guardar una copia y las medidas:
 * 320 px con la letra al 130 % y axe en los dos temas.
 */

import { test, expect } from '@playwright/test';
import { sembrar, estadoBase } from './helpers/estado.js';

const CREADA = '2026-01-01T00:00:00.000Z';
const hoyIso = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};
const ESTADO = (mas = {}) => estadoBase({
  cuentas: [
    { id: 'c1', nombre: 'Bancolombia', banco: 'Bancolombia', tipo: 'Ahorros', saldo: 2_400_000, activa: true, fechaCreacion: CREADA },
    { id: 'c2', nombre: 'Efectivo', banco: 'Efectivo', tipo: 'Efectivo', saldo: 60_000, activa: true, fechaCreacion: CREADA },
  ],
  gastos: [
    { id: 'g1', descripcion: 'Tenis para correr', monto: 189_000, categoria: 'Ropa', fecha: hoyIso(), cuentaId: 'c1' },
    { id: 'g2', descripcion: 'Mercado', monto: 82_000, categoria: 'Mercado', fecha: hoyIso(), cuentaId: 'c1' },
  ],
  compromisos: [{ id: 'f1', tipo: 'fijo', descripcion: 'Arriendo', monto: 950_000, frecuencia: 'Mensual', diaPago: 28, activo: true, fechaCreacion: CREADA }],
  personales: [{ id: 'p1', persona: 'Camila', monto: 180_000, pagado: 0, fecha: hoyIso(), liquidado: false, fechaCreacion: CREADA }],
  ...mas,
});

const ir = async (page, seccion) => {
  await page.goto(`/#${seccion}`);
  await expect(page.locator(`#sec-${seccion}.active`)).toBeVisible({ timeout: 10_000 });
};
const buscar = async (page, texto) => {
  await page.locator('#buscar-campo').fill(texto);
  return page.locator('#buscar-body');
};

/** axe sobre una parte de la pantalla: ninguna falta, ni leve. */
const violaciones = async (page, sel) => {
  if (!await page.evaluate(() => 'axe' in window)) await page.addScriptTag({ path: 'node_modules/axe-core/axe.min.js' });
  return page.evaluate(async (s) => (await window.axe.run(s)).violations.map(v => v.id), sel);
};

test.describe('Ubicarse en el teléfono (ADR 273)', () => {
  test.use({ viewport: { width: 393, height: 852 }, hasTouch: true });

  test('la lupa está en el mismo lugar en todas las secciones y abre con el foco en el campo', async ({ page }) => {
    await sembrar(page, ESTADO());
    const sitios = new Set();
    for (const s of ['gast', 'fondo', 'metas', 'tesoreria', 'movimientos', 'personales', 'agenda', 'analisis']) {
      await ir(page, s);
      const lupa = page.locator(`#sec-${s} [data-action="buscar-abrir"]:visible`);
      await expect(lupa).toHaveCount(1);
      sitios.add(Math.round((await lupa.boundingBox()).x));
      await lupa.click();
      await expect(page.locator('#modal-buscar[data-open]')).toHaveCount(1);
      await expect(page.locator('#buscar-campo')).toBeFocused();
      await page.keyboard.press('Escape');
      await expect(page.locator('#modal-buscar[data-open]')).toHaveCount(0);
    }
    expect([...sitios]).toHaveLength(1);
  });

  test('sin escribir hay una ficha por parte; "tope" lleva a Límites', async ({ page }) => {
    await sembrar(page, ESTADO());
    await ir(page, 'tesoreria');
    await page.locator('#sec-tesoreria .section__lupa').click();
    await expect(page.locator('#buscar-body h3')).toHaveText(['Gastos', 'Ahorro', 'Más']);

    const cuerpo = await buscar(page, 'tope');
    await expect(page.locator('#buscar-cuenta')).toHaveText('1 resultado');
    await cuerpo.locator('.buscar-parte', { hasText: 'Límites' }).click();
    await expect(page.locator('#sec-presupuesto.active')).toBeVisible();
    await expect(page.locator('#modal-buscar[data-open]')).toHaveCount(0);
  });

  test('encuentra un gasto, un pago y una persona, y cada uno abre lo suyo', async ({ page }) => {
    await sembrar(page, ESTADO());
    await ir(page, 'tesoreria');
    const lupa = page.locator('#sec-tesoreria .section__lupa');

    await lupa.click();
    let cuerpo = await buscar(page, 'más de 100 mil');
    await expect(cuerpo.locator('.buscar-fila', { hasText: 'Mercado' })).toHaveCount(0);
    await cuerpo.locator('.buscar-fila', { hasText: 'Tenis para correr' }).click();
    await expect(page.locator('#modal-detalle-fila[data-open], #modal-detalle-gasto[data-open]')).toContainText('Tenis para correr');
    await page.keyboard.press('Escape');

    await lupa.click();
    cuerpo = await buscar(page, 'arriendo');
    await cuerpo.locator('.buscar-fila[data-parte="fijos"]').click();
    await expect(page.locator('.modal-overlay[data-open]')).toContainText('Arriendo');
    await page.keyboard.press('Escape');

    await lupa.click();
    cuerpo = await buscar(page, 'camila');
    await expect(cuerpo.locator('.buscar-fila')).toContainText('Te debe');
    await cuerpo.locator('.buscar-fila').click();
    await expect(page.locator('#sec-personales.active')).toBeVisible();
  });

  test('sin resultados ofrece las tres partes más cercanas; borrar vuelve a las fichas', async ({ page }) => {
    await sembrar(page, ESTADO());
    await ir(page, 'mas');
    await page.locator('.mas-buscar').click();
    const cuerpo = await buscar(page, 'zapote');
    await expect(cuerpo.locator('.buscar__nada h3')).toHaveText('No encontramos “zapote”');
    await expect(cuerpo.locator('.ficha-parte')).toHaveCount(3);
    await page.locator('.buscar__borrar').click();
    await expect(page.locator('#buscar-campo')).toBeFocused();
    await expect(cuerpo.locator('h3')).toHaveText(['Gastos', 'Ahorro', 'Más']);
  });

  test('con el ojo cerrado en esta sección o en la del dato, buscar no lo destapa', async ({ page }) => {
    await sembrar(page, ESTADO({ config: { ocultarPorSeccion: { movimientos: true, tesoreria: true } } }));
    await ir(page, 'gast');
    await page.locator('#tabs-gast .bloque-gastos__lupa').click();
    let cuerpo = await buscar(page, 'tenis');
    await expect(cuerpo.locator('.buscar-fila__monto')).toHaveText(/•/);
    await page.keyboard.press('Escape');

    await ir(page, 'tesoreria');
    await page.locator('#sec-tesoreria .section__lupa').click();
    cuerpo = await buscar(page, 'arriendo');
    await expect(cuerpo.locator('.buscar-fila__monto')).toHaveText(/•/);
  });

  test('guardar una copia: se crea, avisa y Más dice que hay una', async ({ page }) => {
    await sembrar(page, ESTADO());
    await ir(page, 'mas');
    const copia = page.locator('#sec-mas [data-parte="copia"]');
    await expect(copia).toContainText('Todavía no tienes ninguna');
    await copia.click();
    const archivo = page.waitForEvent('download');
    await page.locator('#copia-crear').click();
    expect((await archivo).suggestedFilename()).toMatch(/\.json$/);
    await expect(page.locator('#mas-aviso')).toContainText('Copia creada');
    await expect(copia).toContainText('La última es de hoy');
  });

  test('a 320 px con la letra al 130 % nada se sale en Más ni en el buscador', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await page.addInitScript(() => {
      document.addEventListener('DOMContentLoaded', () => { document.documentElement.style.fontSize = '20.8px'; });
    });
    await sembrar(page, ESTADO());
    const sobra = (sel) => page.locator(sel).evaluate(el => el.scrollWidth - el.clientWidth);
    await ir(page, 'mas');
    expect(await sobra('html')).toBeLessThanOrEqual(0);
    await page.locator('.mas-buscar').click();
    expect(await sobra('#buscar-body')).toBeLessThanOrEqual(0);
    await buscar(page, 'mercado');
    expect(await sobra('#buscar-body')).toBeLessThanOrEqual(0);
  });

  for (const tema of ['dark', 'light']) {
    test(`Más y el buscador pasan axe en ${tema}`, async ({ page }) => {
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await page.addInitScript((t) => localStorage.setItem('fk_theme', t), tema);
      await sembrar(page, ESTADO());
      await ir(page, 'mas');
      expect(await violaciones(page, '#sec-mas')).toEqual([]);
      await page.locator('.mas-buscar').click();
      await buscar(page, 'mercado');
      await page.waitForTimeout(400);
      expect(await violaciones(page, '#modal-buscar')).toEqual([]);
    });
  }
});

test.describe('en el computador no cambia', () => {
  test.use({ viewport: { width: 1280, height: 800 } });

  test('#mas lleva a Inicio y las secciones no llevan lupa', async ({ page }) => {
    await sembrar(page, ESTADO());
    await page.goto('/#mas');
    await expect(page.locator('#sec-dash.active')).toBeVisible({ timeout: 10_000 });
    await ir(page, 'tesoreria');
    await expect(page.locator('#sec-tesoreria .section__lupa')).toBeHidden();
    await expect(page.locator('#topbar-primario')).toBeVisible();
  });
});
