/**
 * Día a día en el teléfono (ADR 276): las piezas, el recibo que se corrige
 * dato por dato, borrar con deshacer, el mes y las pestañas de Gastos.
 */

import { test, expect } from '@playwright/test';
import { estadoBase, sembrar } from './helpers/estado.js';
import { aCorregir } from './helpers/registrar.js';

const HOY = '2026-12-22T10:00:00';
const g = (id, nota, categoria, monto, dia, cuentaId = 'a') => ({ id, nota, categoria, monto, fecha: `2026-12-${dia}`, cuentaId, fechaCreacion: `2026-12-${dia}T10:00:00` });
const ESTADO = estadoBase({
  config: { nivel: 'intermedio' },
  cuentas: [
    { id: 'a', nombre: 'Nequi', tipo: 'Nequi', banco: 'Nequi', saldo: 400_000, activa: true },
    { id: 'b', nombre: 'Efectivo', tipo: 'Efectivo', banco: '', saldo: 10_000, activa: true },
  ],
  presupuestos: [{ id: 'p1', categoria: 'Restaurantes', montoMensual: 100_000, activo: true }],
  gastos: [
    g('g1', 'Almuerzo de trabajo', 'Restaurantes', 22_000, '22'), g('g2', 'Cena', 'Restaurantes', 164_000, '18'),
    g('g3', 'Mercado del mes', 'Mercado', 412_600, '10'), g('g4', 'Zapatos', 'Ropa', 189_900, '10'),
    g('g5', 'Gasolina', 'Carro o moto', 120_000, '19'), g('g6', 'Cine', 'Entretenimiento', 52_000, '08'), g('g7', 'Farmacia', 'Salud', 38_700, '16'),
    { ...g('g8', 'Pan', 'Mercado', 9_000, '01'), fecha: '2026-11-15' },
  ],
});

test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

async function abrir(page, estado = ESTADO) {
  await page.clock.setFixedTime(new Date(HOY));
  await sembrar(page, estado);
  await page.goto('/#gast');
  await expect(page.locator('.dia-total')).toBeVisible();
}

const cuadro = (page, id) => page.locator(`.cuadro[data-cuadro="${id}"]`);
const guardado = page => page.evaluate(() => JSON.parse(localStorage.getItem('fk_v1')));
const hoja = page => page.locator('#modal-dia[data-open]');

test('las piezas crecen con lo que llevan y abren sus gastos', async ({ page }) => {
  await abrir(page);
  await expect(page.locator('.dia-total')).toHaveText('$999.200');
  await cuadro(page, 'en-que').click();
  const mercado = page.locator('.dia-pieza[data-categoria="Mercado"]');
  const carro = page.locator('.dia-pieza[data-categoria="Carro o moto"]');
  const alto = async l => (await l.boundingBox()).height;
  expect(await alto(mercado)).toBeGreaterThan(await alto(carro) * 1.5);
  await expect(page.locator('.dia-pieza[data-categoria="Restaurantes"]')).toContainText('Te pasaste $86.000');

  await page.locator('.dia-pieza[data-categoria="Restaurantes"]').click();
  // Cada categoría trae su Tino, y se va con ella (ADR 339).
  await expect(hoja(page).locator('.tino-asomado')).toHaveAttribute('data-pose', 'restaurante');
  await expect(hoja(page)).toContainText('Te pasaste $86.000');
  await expect(hoja(page).locator('.dia-gasto')).toHaveCount(2);
  await hoja(page).locator('.dia-gasto', { hasText: 'Cena' }).click();
  // Su factura, con el sello, encima de la categoría (ADR 381).
  const factura = page.locator('#modal-factura[data-open]');
  await expect(factura.locator('h2')).toHaveText('Tu gasto');
  await expect(factura.locator('.fsel__que')).toHaveText('Cena');
  await expect(factura.getByRole('img', { name: 'Sello de Finko: anotado' })).toBeVisible();
  await expect(factura.locator('.fac__fila', { hasText: 'Te quedan' })).toHaveCount(0);
  await page.keyboard.press('Escape');
  await expect(factura).toHaveCount(0);
  await page.keyboard.press('Escape');
  await page.locator('.dia-pieza--otras').click();
  await expect(hoja(page).locator('.dia-otra')).toHaveCount(2);
  await hoja(page).locator('.dia-otra', { hasText: 'Salud' }).click();
  await expect(hoja(page).locator('.dia-gasto')).toHaveText(/Farmacia/);
});

test('el recibo se corrige dato por dato, sin formulario', async ({ page }) => {
  await abrir(page);
  await page.locator('.dia-gasto', { hasText: 'Almuerzo de trabajo' }).click();
  await aCorregir(page);
  await hoja(page).locator('[data-hoja="corregir"]').click();
  await page.locator('#recibo-monto').fill('25000');
  await page.locator('#recibo-nombre').fill('Almuerzo con Camila');
  await page.locator('[data-action="recibo-guardar"]').click();
  await expect(page.locator('.fk-toast')).toContainText('Corregiste Almuerzo con Camila');
  await expect(page.locator('.fk-toast')).toContainText('Nequi queda en $397.000');
  await expect(page.locator('.dia-total')).toHaveText('$1.002.200');
  await page.locator('.dia-gasto', { hasText: 'Almuerzo con Camila' }).click();
  await aCorregir(page);
  await expect(hoja(page).locator('.ano-valor')).toHaveText('$25.000');

  await hoja(page).locator('[data-hoja="fecha"]').click();
  await page.locator('#recibo-hoja [data-calf-dia="2026-12-20"]').click();
  await expect(hoja(page).locator('[data-hoja="fecha"]')).toHaveText('Domingo 20');

  await hoja(page).locator('[data-hoja="categoria"]').click();
  await page.locator('#recibo-hoja').getByRole('button', { name: 'Mercado', exact: true }).click();
  await expect(hoja(page).locator('[data-hoja="categoria"]')).toHaveText('Mercado');

  // Efectivo no alcanza: lo dice y no cambia nada.
  await hoja(page).locator('[data-hoja="cuenta"]').click();
  await page.locator('#recibo-hoja').getByRole('button', { name: /Efectivo/ }).click();
  await expect(page.locator('#recibo-hoja [role="alert"]')).toContainText('No tienes saldo suficiente en Efectivo');

  await page.waitForTimeout(400);
  const s = await guardado(page);
  expect(s.gastos.find(x => x.id === 'g1')).toMatchObject({ monto: 25_000, nota: 'Almuerzo con Camila', fecha: '2026-12-20', categoria: 'Mercado', cuentaId: 'a' });
  expect(s.cuentas[0].saldo).toBe(397_000);
});

test('corregir el valor se puede deshacer, y el aviso sale arriba', async ({ page }) => {
  await abrir(page);
  await page.locator('.dia-gasto', { hasText: 'Almuerzo de trabajo' }).click();
  await aCorregir(page);
  await hoja(page).locator('[data-hoja="corregir"]').click();
  await page.locator('#recibo-monto').fill('30000');
  await page.locator('[data-action="recibo-guardar"]').click();
  await expect(hoja(page)).toHaveCount(0);
  await expect(page.locator('.dia-total')).toHaveText('$1.007.200');
  const aviso = page.locator('.fk-toast');
  await expect.poll(async () => (await aviso.boundingBox()).y).toBeLessThan(40);
  await aviso.getByRole('button', { name: 'Deshacer' }).click();
  await expect(page.locator('.dia-total')).toHaveText('$999.200');
  await page.waitForTimeout(400);
  const s = await guardado(page);
  expect(s.gastos.find(x => x.id === 'g1')).toMatchObject({ monto: 22_000, nota: 'Almuerzo de trabajo' });
  expect(s.cuentas[0].saldo).toBe(400_000);
});

test('borrar no pregunta y se puede deshacer', async ({ page }) => {
  await abrir(page);
  await page.locator('.dia-gasto', { hasText: 'Almuerzo de trabajo' }).click();
  await page.click('#modal-factura [data-action="factura-borrar"]');
  await expect(page.locator('.fk-toast')).toContainText('Nequi vuelve a $422.000');
  await expect(page.locator('.dia-total')).toHaveText('$977.200');
  await page.locator('.fk-toast').getByRole('button', { name: 'Deshacer' }).click();
  await expect(page.locator('.dia-total')).toHaveText('$999.200');
  await page.waitForTimeout(400);
  const s = await guardado(page);
  expect(s.cuentas[0].saldo).toBe(400_000);
  expect(s.gastos.filter(x => x.id === 'g1')).toHaveLength(1);
});

test('la factura se pone, se ve y se quita', async ({ page }) => {
  await abrir(page);
  await page.locator('.dia-gasto', { hasText: 'Almuerzo de trabajo' }).click();
  await aCorregir(page);
  await hoja(page).locator('[data-hoja="factura"]').click();
  await page.locator('#dia-archivo').setInputFiles({ name: 'factura.png', mimeType: 'image/png', buffer: Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64') });
  await expect(hoja(page).locator('[data-hoja="foto"]')).toHaveText('Con factura');
  await page.waitForTimeout(800);
  await hoja(page).locator('[data-hoja="foto"]').click();
  await expect(page.locator('#recibo-foto img')).toBeVisible();
  await page.locator('[data-action="recibo-quitar-factura"]').click();
  await expect(hoja(page).locator('[data-hoja="factura"]')).toHaveText('Factura');
});

test('otro mes: se elige y todo cambia', async ({ page }) => {
  await abrir(page);
  await page.locator('.dia-mes').click();
  await hoja(page).getByRole('button', { name: /Noviembre/ }).click();
  await expect(page.locator('.dia-total')).toHaveText('$9.000');
  await expect(page.locator('.dia-mes')).toContainText('noviembre');
});

test('las pestañas no avisan (ADR 284) y quedan pegadas al bajar', async ({ page }) => {
  await abrir(page);
  const limites = page.locator('#tabs-gast [data-section="presupuesto"]');
  await expect(limites).toHaveAttribute('aria-label', 'Límites');
  await expect(page.locator('#tabs-gast .bloque-tabs__badge:visible')).toHaveCount(0);
  await page.evaluate(() => window.scrollTo(0, 500));
  await page.waitForTimeout(200);
  expect((await limites.boundingBox()).y).toBeLessThan(40);
});

for (const nivel of ['principiante', 'intermedio', 'avanzado']) {
  test(`dos cuadros en ${nivel}: abre Historial y cambiar no mueve lo de arriba (ADR 317)`, async ({ page }) => {
    await abrir(page, { ...ESTADO, config: { ...ESTADO.config, nivel } });
    await expect(cuadro(page, 'historial')).toHaveAttribute('aria-pressed', 'true');
    await expect(cuadro(page, 'historial')).toContainText('7 gastos');
    await expect(cuadro(page, 'en-que')).toContainText(/En qué se va\s+\S+/);
    await expect(page.locator('.dia-pieza')).toHaveCount(0);
    await expect(page.locator('.dia-para')).toHaveText('Lo que gastaste, día por día.');
    const antes = (await cuadro(page, 'en-que').boundingBox()).y;
    await cuadro(page, 'en-que').click();
    await expect(cuadro(page, 'en-que')).toBeFocused();
    expect((await cuadro(page, 'en-que').boundingBox()).y).toBe(antes);
    await expect(page.locator('.dia-gasto')).toHaveCount(0);
    await expect(page.locator('.dia-media')).toHaveCount(nivel === 'avanzado' ? 1 : 0);
    await cuadro(page, 'historial').click();
    await expect(page.locator('.dia-para')).toHaveCount(0);

    // Cambiar de mes y cerrar una hoja no cambian el cuadro; volver a entrar, sí.
    await cuadro(page, 'en-que').click();
    await page.locator('.dia-mes').click();
    await hoja(page).getByRole('button', { name: /Noviembre/ }).click();
    await expect(cuadro(page, 'en-que')).toHaveAttribute('aria-pressed', 'true');
    await expect(cuadro(page, 'en-que')).toContainText('Mercado');
    await page.locator('.dia-semana--todo').click();
    await expect(page).toHaveURL(/#analisis$/);
    await page.goBack();
    await expect(cuadro(page, 'historial')).toHaveAttribute('aria-pressed', 'true');
  });
}

test('"Ver gastos", en un consejo de Inicio, abre En qué se va', async ({ page }) => {
  // La pregunta de Moto o Carro (ADR 319) sale antes del consejo: "De los dos" la contesta.
  await page.clock.setFixedTime(new Date(HOY));
  await sembrar(page, { ...ESTADO, presupuestos: [{ id: 'p1', categoria: 'Restaurantes', montoMensual: 200_000, activo: true }] });
  await page.goto('/#dash');
  const consejos = page.locator('.gru-ficha[data-grupo="consejos"]');
  await consejos.click();
  const ver = page.locator('#panel-atencion-hoy').getByRole('link', { name: /^Ver gastos/ });
  for (let i = 0; i < 6 && !(await ver.count()); i++) await page.locator('#panel-atencion-hoy').getByRole('button', { name: /^(Ahora no|Cerrar|De los dos)/ }).click();
  await ver.click();
  await expect(page).toHaveURL(/#gast$/);
  await expect(cuadro(page, 'en-que')).toHaveAttribute('aria-pressed', 'true');
});

test('lo que se anota con el + queda a la vista, en Historial', async ({ page }) => {
  await abrir(page);
  await cuadro(page, 'en-que').click();
  await page.evaluate(async () => {
    const { decirDondeQuedo } = await import('/modules/ui/quedo-en.js');
    decirDondeQuedo({ parte: 'gast', deshacer: () => {} });
  });
  await expect(cuadro(page, 'historial')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('.dia-gasto').first()).toContainText('Almuerzo de trabajo');
});

test('en 320 y con la letra grande nada se sale ni se parte', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.addInitScript(() => document.addEventListener('DOMContentLoaded', () => { document.documentElement.style.fontSize = '21px'; }));
  await abrir(page);
  const revisar = () => page.evaluate(() => {
    const raro = [];
    if (document.documentElement.scrollWidth > window.innerWidth) raro.push('se desplaza de lado');
    const w = document.createTreeWalker(document.getElementById('sec-gast'), 4);
    for (let n = w.nextNode(); n; n = w.nextNode()) {
      if (!n.data.trim() || !n.parentElement.checkVisibility()) continue;
      for (const m of n.data.matchAll(/\S+/g)) {
        const r = document.createRange(); r.setStart(n, m.index); r.setEnd(n, m.index + m[0].length);
        const cajas = [...r.getClientRects()].filter(x => x.width > 0);
        if (new Set(cajas.map(x => Math.round(x.top))).size > 1 || cajas.some(x => x.right > window.innerWidth)) raro.push(m[0]);
      }
    }
    return raro;
  });
  expect(await revisar()).toEqual([]);
  await cuadro(page, 'en-que').click();
  expect(await revisar()).toEqual([]);
});
