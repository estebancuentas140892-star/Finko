/** El consejo del día en Inicio, en el teléfono (ADR 286, ADR 309): su porqué, sus botones y dejarlo. */
import { test, expect } from '@playwright/test';
import { estadoBase, sembrar } from './helpers/estado.js';
import { cosa, ficha } from './helpers/inicio.js';

test.use({ hasTouch: true, isMobile: true });

const gasto = (id, categoria, monto, fecha) => ({ id, categoria, monto, fecha, cuentaId: 'a', fechaCreacion: `${fecha}T10:00:00` });
const marta = (o = {}) => estadoBase({
  config: { nivel: 'principiante' },
  cuentas: [{ id: 'a', nombre: 'Nequi', tipo: 'Ahorros', banco: 'Nequi', saldo: 420_000, activa: true }, { id: 'b', nombre: 'Efectivo', tipo: 'Efectivo', saldo: 60_000, activa: true }],
  compromisos: [{ id: 'cel', tipo: 'fijo', descripcion: 'Celular', monto: 45_000, frecuencia: 'Mensual', diaPago: 26, activo: true, fechaCreacion: '2026-12-10' }],
  gastos: [gasto('g1', 'Mercado', 120_000, '2026-12-01'), gasto('g2', 'Salud', 44_000, '2026-12-12'), gasto('g3', 'Ropa', 50_000, '2026-12-21')],
  ...o,
});

test.beforeEach(async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 780 });
  await page.clock.setFixedTime(new Date('2026-12-22T10:00:00'));
});

test('por qué, guardar en el fondo y deshacer', async ({ page }) => {
  await sembrar(page, marta());
  await page.goto('/#dash');
  await ficha(page, 'consejos').click();
  const tarjeta = cosa(page, 'consejo:');
  await expect(tarjeta.locator('.gru-cosa__que')).toHaveText('Guarda para una emergencia');
  await expect(tarjeta.locator('.gru-cosa__monto')).toHaveText('$50.000');
  await expect(tarjeta.locator('.gru-porcion')).toBeVisible();
  await expect(tarjeta).toContainText('Te quedarían cerca de $288.000 este mes');
  await expect(tarjeta.getByRole('button', { name: 'Guardarlos. Guarda $50.000 para una emergencia' })).toBeVisible();
  await tarjeta.getByRole('button', { name: 'Ver por qué' }).click();
  const hoja = page.locator('#modal-consejo[data-open]');
  await expect(hoja).toContainText('Gastarías hasta el 31');
  await expect(hoja.locator('.cons-linea')).toHaveCount(3);
  await page.addScriptTag({ path: 'node_modules/axe-core/axe.min.js' });
  expect(await page.evaluate(async () => (await window.axe.run('#modal-consejo', { runOnly: ['wcag2a', 'wcag2aa', 'wcag22aa'] })).violations.map(v => v.id))).toEqual([]);
  await hoja.getByRole('button', { name: 'Guardar $50.000' }).click();
  await hoja.getByRole('button', { name: 'Efectivo' }).click();
  await hoja.getByLabel('Cuánto guardas').fill('90000');
  await expect(hoja).toContainText('En Efectivo tienes $60.000.');
  await hoja.getByRole('button', { name: 'Nequi' }).click();
  await hoja.getByRole('button', { name: 'Guardar', exact: true }).click();
  await expect(hoja).toHaveCount(0);
  await expect(tarjeta).toHaveCount(0);
  await expect(page.locator('#sec-dash')).toContainText('$345.000');
  await page.locator('.fk-toast').getByRole('button', { name: 'Deshacer' }).click();
  await expect(tarjeta.locator('.gru-cosa__monto')).toHaveText('$50.000');
});

for (const nivel of ['principiante', 'intermedio']) {
  test(`${nivel}: guardar para una emergencia no dice que Finko mueve el dinero`, async ({ page }) => {
    await sembrar(page, marta({ config: { nivel } }));
    await page.goto('/#dash');
    await ficha(page, 'consejos').click();
    await cosa(page, 'consejo:').getByRole('button', { name: 'Ver por qué' }).click();
    const hoja = page.locator('#modal-consejo[data-open]');
    await expect(hoja).toContainText('Ya sin tus pagos');
    await hoja.getByRole('button', { name: 'Guardar $50.000' }).click();
    await expect(hoja).toContainText('Siguen en Nequi. En Finko cuentan como tu fondo.');
  });
}

for (const [width, height] of [[320, 640], [360, 740], [393, 787]]) {
  test(`por qué cabe sin deslizar en ${width} x ${height}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await sembrar(page, marta());
    await page.goto('/#dash');
    await ficha(page, 'consejos').click();
    await cosa(page, 'consejo:').getByRole('button', { name: 'Ver por qué' }).click();
    const cuerpo = page.locator('#modal-consejo[data-open] #consejo-cuerpo');
    await expect(cuerpo.getByRole('button', { name: 'Guardar $50.000' })).toBeInViewport({ ratio: 1 });
    expect(await cuerpo.evaluate(e => e.scrollHeight - e.clientHeight)).toBeLessThanOrEqual(1);
  });
}

test('avanzado: ese consejo no sale', async ({ page }) => {
  await sembrar(page, marta({ config: { nivel: 'avanzado' } }));
  await page.goto('/#dash');
  await ficha(page, 'consejos').click();
  await expect(page.locator('#panel-atencion-hoy')).not.toContainText('para una emergencia');
});

test('"Ahora no" lo quita y se puede devolver', async ({ page }) => {
  await sembrar(page, marta());
  await page.goto('/#dash');
  await ficha(page, 'consejos').click();
  await cosa(page, 'consejo:').getByRole('button', { name: 'Ahora no' }).click();
  await expect(cosa(page, 'consejo:')).toHaveCount(0);
  const deshacer = page.locator('.fk-toast').getByRole('button', { name: 'Deshacer' });
  // El repintado que sigue al guardado no se lleva el aviso.
  await page.waitForTimeout(400);
  await deshacer.click();
  await ficha(page, 'consejos').click();
  await expect(cosa(page, 'consejo:')).toBeVisible();
});

test('en el computador no hay consejo', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await sembrar(page, marta());
  await page.goto('/#dash');
  await expect(page.locator('#sec-dash.active')).toBeVisible();
  await expect(page.locator('#panel-atencion-hoy')).toBeHidden();
});
