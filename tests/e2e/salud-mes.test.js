/**
 * salud-mes.test.js - "Salud de tu dinero" al empezar el mes (BUG-044,
 * ADR 303): sale de meses completos, así que el primer gasto del mes no la
 * mueve, y lo que todavía no se puede medir dice qué le falta.
 */

import { test, expect } from '@playwright/test';
import { sembrarSiVacio, estadoBase } from './helpers/estado.js';
import { aLaPregunta, CUANTO, cerrarFactura, guardarAMano, llenarAMano, nombrar } from './helpers/registrar.js';

const CUENTA = { id: 'c1', nombre: 'Nequi', banco: 'Nequi', tipo: 'Nequi', saldo: 3_600_000, activa: true, fechaCreacion: '2026-01-01T00:00:00.000Z' };
/** Un mes anotado de principio a fin, que suma `total`. */
const mes = (ym, total) => ['02', '09', '17', '27'].map(d => ({
  id: `${ym}-${d}`, fecha: `${ym}-${d}`, monto: total / 4, categoria: 'Mercado', cuentaId: 'c1', descripcion: 'Mercado',
}));
const HISTORIA = [...mes('2026-10', 1_100_000), ...mes('2026-11', 1_300_000), ...mes('2026-12', 1_200_000)];

async function abrir(page, nivel, gastos) {
  await page.clock.setFixedTime(new Date('2027-01-02T10:00:00'));
  await sembrarSiVacio(page, estadoBase({ cuentas: [CUENTA], gastos, config: { ultimaVersionVista: 9999, semanaVista: '2099-01-01', nivel } }));
}

/** Abre Tu situación; en Principiante, por "Ver el análisis completo". */
async function salud(page, nivel) {
  await page.goto('/#analisis');
  if (nivel === 'principiante') await page.locator('[data-action="analisis-ver-completo"]').click();
  await page.locator('.ana-lentes__tab[data-lente="situacion"]').click();
  await expect(page.locator('.ana-salud__num')).toBeVisible();
  return page.locator('.ana-salud');
}

test.describe('teléfono', () => {
  test.use({ viewport: { width: 360, height: 780 }, hasTouch: true });

  for (const nivel of ['principiante', 'intermedio', 'avanzado']) {
    test(`${nivel}: el primer gasto del mes, anotado con el +, no mueve la salud`, async ({ page }) => {
      await abrir(page, nivel, HISTORIA);
      const tarjeta = await salud(page, nivel);
      const factor = i => tarjeta.locator('.ana-factor').nth(i);
      // 3.600.000 cubre tres meses de 1.200.000: la mitad de seis.
      await expect(factor(1).locator('.ana-factor__valor')).toHaveText('50 de 100');
      await expect(factor(2).locator('.ana-factor__valor')).toHaveText('93 de 100');
      const antes = await tarjeta.innerText();

      await page.goto('/#dash');
      await page.click('.nav-item--registrar');
      await expect(page.locator('#modal-mano[data-open]')).toBeVisible();
      await llenarAMano(page);
      await aLaPregunta(page, CUANTO);
      for (const t of ['1', '000']) await page.click(`#mano-teclas [data-tecla="${t}"]`);
      await nombrar(page, 'Pan');
      await guardarAMano(page);
      await cerrarFactura(page, '$1.000');
      await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem('fk_v1')).gastos.length)).toBe(HISTORIA.length + 1);

      expect(await (await salud(page, nivel)).innerText()).toBe(antes);
    });
  }

  test('quien apenas empieza: Liquidez y Control dicen qué les falta', async ({ page }) => {
    await abrir(page, 'intermedio', [{ ...HISTORIA[0], id: 'g', fecha: '2027-01-02', monto: 2_500 }]);
    const tarjeta = await salud(page, 'intermedio');
    await expect(tarjeta.locator('.ana-salud__num')).toHaveText('55');
    await expect(tarjeta.locator('.ana-factor__valor')).toHaveText(['100 de 100', '0 de 100']);
    await expect(tarjeta.locator('.ana-factor').nth(1)).toContainText('Falta un mes completo de gastos anotados');
    await expect(tarjeta.locator('.ana-factor').nth(2)).toContainText('Faltan dos meses completos de gastos anotados');
    await expect(tarjeta.locator('.ana-salud__frase')).toHaveText('Lo que más la frena es tu fondo de emergencia: todavía no lo tienes.');
  });

  test('en 320 px, con la letra normal van en dos columnas y con la letra grande en una, sin desbordes', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 780 });
    await abrir(page, 'intermedio', HISTORIA);
    const lista = (await salud(page, 'intermedio')).locator('.ana-factores__lista');
    const columnas = () => lista.evaluate(el => window.getComputedStyle(el).gridTemplateColumns.split(' ').length);
    expect(await columnas()).toBe(2);
    await page.evaluate(() => { document.documentElement.style.fontSize = '130%'; });
    expect(await columnas()).toBe(1);
    const desborde = () => lista.evaluate(el => Math.max(...[...el.querySelectorAll('.ana-factor__nombre, .ana-factor__valor')]
      .map(x => x.getBoundingClientRect().right)) - el.getBoundingClientRect().right);
    expect(await desborde()).toBeLessThanOrEqual(0.5);
  });
});

test('computador: el factor sin medir lo dice, sin barra ni promesa de 25 puntos', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await abrir(page, 'intermedio', mes('2026-12', 1_200_000));
  await page.goto('/#analisis');
  const hero = page.locator('.score-hero');
  await expect(hero.locator('.score-hero__factor-valor')).toHaveText(['100', '50', '0']);
  await expect(hero.locator('.score-hero__factor').nth(2)).toContainText('Falta otro mes completo de gastos anotados');
  await expect(hero.locator('.score-hero__factor').nth(2).locator('[role="progressbar"]')).toHaveCount(0);
  await expect(page.locator('#panel-analisis')).toContainText('Activarlo sube tu score.');
});
