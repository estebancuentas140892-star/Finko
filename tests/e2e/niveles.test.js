/**
 * NIV.1 (ADR 230): niveles de experiencia. En Principiante, Análisis cuenta
 * el mes en sencillo con consejos (ADR 266) y "Ver el análisis completo" muestra lo de
 * siempre; el nivel se cambia en Ajustes y se guarda en `config.nivel`.
 */
import { test, expect } from '@playwright/test';
import { sembrar, sembrarSiVacio, estadoBase, leerEstado } from './helpers/estado.js';

const CUENTA = { id: 'c1', nombre: 'Nequi', banco: 'Nequi', tipo: 'Nequi', saldo: 1_500_000, activa: true, fechaCreacion: '2026-01-01T00:00:00.000Z' };

const hoyISO = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

const conDatos = (config = {}) => {
  const hoy = hoyISO();
  return estadoBase({
    cuentas: [CUENTA],
    gastos: [
      { id: 'g1', fecha: hoy, monto: 180_000, categoria: 'Mercado', cuentaId: 'c1', descripcion: 'Mercado' },
      { id: 'g2', fecha: hoy, monto: 42_000, categoria: 'Restaurantes', cuentaId: 'c1', descripcion: 'Almuerzo' },
    ],
    ingresosPuntuales: [{ id: 'i1', fecha: `${hoy.slice(0, 8)}01`, monto: 2_000_000, descripcion: 'Salario', categoria: 'Salario', cuentaId: 'c1' }],
    config: { ultimaVersionVista: 9999, ...config },
  });
};

test.describe('teléfono', () => {
  test.use({ viewport: { width: 393, height: 873 }, hasTouch: true });

  test('Principiante: Ahorro sin Inversión y sin hueco en las pestañas (ADR 230 D12)', async ({ page }) => {
    await sembrar(page, conDatos({ nivel: 'principiante' }));
    await page.goto('/#metas');
    const riel = page.locator('#sec-metas .bloque-tabs');
    await expect(riel.locator('[data-section="inversion"]')).toBeHidden();
    const tabs = riel.locator('.bloque-tabs__tab:visible');
    await expect(tabs).toHaveCount(3);
    // Las tres llenan el riel: el borde derecho de Metas llega al del riel.
    const finRiel = await riel.evaluate(el => {
      const r = el.getBoundingClientRect();
      return r.right - parseFloat(getComputedStyle(el).paddingRight);
    });
    const finMetas = await riel.locator('[data-section="metas"]').evaluate(el => el.getBoundingClientRect().right);
    expect(Math.abs(finRiel - finMetas)).toBeLessThan(3);
  });

  test('Principiante: Inicio dice cuánto puedes gastar, y el ojo lo tapa (ADR 230 D15)', async ({ page }) => {
    await sembrarSiVacio(page, conDatos({ nivel: 'principiante' }));
    await page.goto('/#dash');
    const libre = page.locator('#saldo-libre');
    await expect(libre).toBeVisible();
    await expect(libre).toContainText('Puedes gastar $1.500.000 hasta fin de mes');
    // Con el ojo puesto la cifra no sale.
    await page.locator('#sec-dash [data-action$="saldo-visibilidad"]:visible').first().click();
    await expect(libre).toBeHidden();
  });

  test('Principiante: así va tu mes, con consejos, el completo a un toque y de vuelta', async ({ page }) => {
    await sembrar(page, conDatos({ nivel: 'principiante' }));
    await page.goto('/#analisis');
    const esencial = page.locator('#panel-analisis .ana-esencial');
    await expect(esencial.locator('.ana-esencial__pregunta')).toHaveText(['Te entró', 'Salió', 'Te queda', '¿En qué se fue?', 'Fíjate en esto']);
    await expect(esencial.locator('.ana-esencial__cifra')).toHaveText(['$2.000.000', '$222.000', '$1.778.000']);
    await expect(esencial.locator('.ana-esencial__cat-nombre')).toHaveText(['Mercado', 'Restaurantes']);
    // ADR 266 D2: Mercado es lo que más pesa, y Finko lo dice.
    await expect(esencial.locator('[data-consejo="una-cosa"]')).toContainText('Mercado es lo que más pesa');
    await expect(esencial.locator('.ana-esencial__tino')).toBeVisible();
    // Sin desbordes a lo ancho.
    expect(await page.locator('#panel-analisis').evaluate(el => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(0);

    await esencial.locator('[data-action="analisis-ver-completo"]').click();
    await expect(page.locator('#panel-analisis .ana-esencial')).toHaveCount(0);
    await expect(page.locator('#panel-analisis .ana-lentes')).toBeVisible();
    const volver = page.locator('#panel-analisis [data-action="analisis-ver-esencial"]');
    await expect(volver).toBeFocused();
    await volver.click();
    await expect(page.locator('#panel-analisis .ana-esencial')).toBeVisible();
  });

  test('Ajustes: elegir Principiante cambia Análisis y se guarda', async ({ page }) => {
    await sembrarSiVacio(page, conDatos());
    await page.goto('/#config');
    // ADR 250: el nivel va en la fila "Tu perfil", que lo dice.
    const fila = page.locator('.config-fila__boton[data-fila="perfil"]');
    await expect(fila.locator('.config-fila__estado')).toContainText('nivel intermedio');
    await fila.click();
    await page.locator('.config-nivel__opcion', { hasText: 'Principiante' }).click();
    await expect.poll(async () => (await leerEstado(page)).config.nivel).toBe('principiante');
    await expect(page.locator('.config-nivel__radio[value="principiante"]')).toBeChecked();
    await expect(fila.locator('.config-fila__estado')).toContainText('nivel principiante');

    await page.goto('/#analisis');
    await expect(page.locator('#panel-analisis .ana-esencial')).toBeVisible();
  });
});

test('escritorio: Principiante ve te entró, salió y te queda como una cuenta', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await sembrar(page, conDatos({ nivel: 'principiante' }));
  await page.goto('/#analisis');
  const esencial = page.locator('#panel-analisis .ana-esencial');
  await expect(esencial).toBeVisible();
  await expect(esencial.locator('.ana-esencial__respuesta')).toHaveCount(3);
  // Las tres cifras en una sola tarjeta, una debajo de otra, con la cifra a la
  // derecha de su nombre (ADR 266 D1).
  const filas = await esencial.locator('.ana-esencial__respuesta').evaluateAll(els => els.map((e) => {
    const r = e.getBoundingClientRect();
    const c = e.querySelector('.ana-esencial__cifra').getBoundingClientRect();
    return { top: r.top, derecha: Math.abs(r.right - c.right) };
  }));
  expect(filas[1].top).toBeGreaterThan(filas[0].top);
  expect(filas[2].top).toBeGreaterThan(filas[1].top);
  for (const f of filas) expect(f.derecha).toBeLessThan(2);

  await esencial.locator('[data-action="analisis-ver-completo"]').click();
  await expect(page.locator('#panel-analisis > .ana-esencial__volver')).toBeVisible();
  await expect(page.locator('#panel-analisis .score-hero')).toBeVisible();
});

test('Intermedio (quien ya usaba Finko) ve Análisis como siempre', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await sembrar(page, conDatos());
  await page.goto('/#analisis');
  await expect(page.locator('#panel-analisis .score-hero')).toBeVisible();
  await expect(page.locator('#panel-analisis .ana-esencial, #panel-analisis .ana-esencial__volver')).toHaveCount(0);
});
