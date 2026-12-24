/**
 * letra-y-categorias.test.js - Etapa 3 de la nueva etapa de mejoras (MEJ.3,
 * ADR 229).
 *
 * MEJ.3a (D1, D2): el tamaño de la letra salió de Ajustes (ADR 265); queda
 * probar que nadie se queda con el que había guardado.
 * MEJ.3b y 3c (D3 a D5): tus categorías en Ajustes: crear, cambiar nombre e
 * ícono, archivar y borrar sin perder ningún registro.
 */

import { test, expect } from '@playwright/test';
import { sembrar, sembrarSiVacio, estadoBase, leerEstado } from './helpers/estado.js';

const CUENTA = {
  id: 'c1', nombre: 'Bancolombia Ahorros', banco: 'Bancolombia', tipo: 'Ahorros',
  saldo: 2_400_000, activa: true, fechaCreacion: '2026-01-01T00:00:00.000Z',
};

const letraRaiz = (page) => page.evaluate(() => getComputedStyle(document.documentElement).fontSize);
const sinDesborde = (page) => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);

test.describe('MEJ.3a retirado: la letra es la del teléfono (ADR 265)', () => {
  test('un tamaño guardado se borra al abrir y Ajustes ya no lo ofrece', async ({ page }) => {
    await page.setViewportSize({ width: 393, height: 852 });
    await sembrar(page, estadoBase({ cuentas: [CUENTA], config: { ultimaVersionVista: 9999 } }));
    await page.addInitScript(() => localStorage.setItem('fk_letra', 'muy-grande'));
    await page.goto('/#config');
    await expect.poll(() => letraRaiz(page)).toBe('16px');
    expect(await page.evaluate(() => localStorage.getItem('fk_letra'))).toBeNull();
    await expect(page.locator('#sec-config .config-fila__boton')).not.toHaveCount(0);
    await expect(page.locator('input[name="letra"]')).toHaveCount(0);
    await expect(page.locator('[data-fila="apariencia"]')).toHaveCount(0);
  });
});

const PILATES = { id: 'cp1', nombre: 'Pilates', icono: 'c-pesa', seccion: 'gasto', fechaCreacion: '2026-01-01T00:00:00.000Z' };
const conCategorias = (extra = {}) => estadoBase({
  cuentas: [CUENTA],
  config: { ultimaVersionVista: 9999 },
  categoriasPersonalizadas: [PILATES],
  gastos: [
    { id: 'g1', categoria: 'Pilates', monto: 90_000, fecha: '2026-12-10', cuentaId: 'c1', descripcion: 'Clase' },
    { id: 'g2', categoria: 'Pilates', monto: 90_000, fecha: '2026-12-03', cuentaId: 'c1', descripcion: 'Clase' },
  ],
  presupuestos: [{ id: 'p1', categoria: 'Pilates', montoMensual: 200_000, activo: true, fechaCreacion: '2026-12-01T00:00:00.000Z' }],
  ...extra,
});

const accion = (page, a, datos = {}) => page.evaluate(([x, d]) => {
  const b = document.createElement('button');
  b.dataset.action = x;
  Object.assign(b.dataset, d);
  document.body.appendChild(b);
  b.click();
  b.remove();
}, [a, datos]);

async function abrirCategorias(page) {
  await page.goto('/#config');
  const fila = page.locator('[data-action="config-fila"][data-fila="categorias"]');
  await fila.click();
  return fila;
}

test.describe('MEJ.3b: tus categorías en Ajustes, con alguna tuya (ADR 229 D3, ADR 265)', () => {
  test.beforeEach(async ({ page }) => {
    await page.clock.setFixedTime(new Date('2026-12-17T10:00:00'));
    await page.setViewportSize({ width: 393, height: 852 });
  });

  test('cambiar el nombre pasa cada gasto y su límite al nombre nuevo', async ({ page }) => {
    await sembrarSiVacio(page, conCategorias());
    const fila = await abrirCategorias(page);
    await expect(fila.locator('.config-fila__estado')).toHaveText('1 tuya');
    await expect(page.locator('.cats-propias__sub')).toHaveText('Gastos · 2 gastos');
    await page.locator('.cats-propias__fila').click();
    const hoja = page.locator('#modal-detalle-fila[data-open]');
    await expect(hoja.locator('#detalle-fila-titulo')).toHaveText('Pilates');
    await expect(hoja.locator('.cats-ficha .form-hint')).toContainText('2 gastos pasan al nombre nuevo');
    await hoja.locator('#cat-propia-nombre').fill('Yoga');
    await hoja.locator('.icono-picker__btn[data-icon="c-amigos"]').click();
    await hoja.getByRole('button', { name: 'Guardar cambios' }).click();
    await expect(page.locator('.fk-toast')).toContainText('Guardaste Yoga');
    await expect.poll(async () => (await leerEstado(page)).gastos.map(g => g.categoria)).toEqual(['Yoga', 'Yoga']);
    const e = await leerEstado(page);
    expect(e.categoriasPersonalizadas[0]).toMatchObject({ nombre: 'Yoga', icono: 'c-amigos' });
    expect(e.presupuestos[0].categoria).toBe('Yoga');
  });

  test('un nombre que ya existe no se guarda y lo dice', async ({ page }) => {
    await sembrarSiVacio(page, conCategorias());
    await abrirCategorias(page);
    await page.locator('.cats-propias__fila').click();
    const hoja = page.locator('#modal-detalle-fila[data-open]');
    await hoja.locator('#cat-propia-nombre').fill('mercado');
    await hoja.getByRole('button', { name: 'Guardar cambios' }).click();
    await expect(hoja).toContainText('Ya tienes una categoría con ese nombre');
    expect((await leerEstado(page)).categoriasPersonalizadas[0].nombre).toBe('Pilates');
  });

  test('crear una nueva para gastos fijos desde Ajustes', async ({ page }) => {
    await sembrarSiVacio(page, conCategorias());
    await abrirCategorias(page);
    await page.getByRole('button', { name: 'Nueva categoría' }).click();
    const hoja = page.locator('#modal-detalle-fila[data-open]');
    await expect(hoja.locator('#detalle-fila-titulo')).toHaveText('Nueva categoría');
    await hoja.locator('#cat-propia-nombre').fill('Club');
    await hoja.locator('label:has(input[name="seccion"][value="fijo"])').click();
    await hoja.locator('.icono-picker__btn[data-icon="c-amigos"]').click();
    await hoja.getByRole('button', { name: 'Crear categoría' }).click();
    await expect(page.locator('.fk-toast')).toContainText('Creaste Club');
    await expect.poll(async () => (await leerEstado(page)).categoriasPersonalizadas.length).toBe(2);
    expect((await leerEstado(page)).categoriasPersonalizadas[1]).toMatchObject({ nombre: 'Club', icono: 'c-amigos', seccion: 'fijo' });
    await expect(page.locator('.cats-propias__nombre')).toHaveText(['Club', 'Pilates']);
  });

  test('a 320 px la lista y la ficha caben', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await sembrarSiVacio(page, conCategorias());
    await abrirCategorias(page);
    expect(await sinDesborde(page)).toBe(true);
    await page.locator('.cats-propias__fila').click();
    const hoja = page.locator('#modal-detalle-fila[data-open]');
    await expect(hoja.getByRole('button', { name: 'Guardar cambios' })).toBeVisible();
    const caja = await hoja.locator('.modal').boundingBox();
    for (const b of await hoja.locator('.btn').all()) {
      const r = await b.boundingBox();
      if (r) expect(r.x + r.width).toBeLessThanOrEqual(caja.x + caja.width + 1);
    }
  });
});

test.describe('MEJ.3c: archivar y borrar sin perder registros (ADR 229 D4 y D5)', () => {
  test.beforeEach(async ({ page }) => {
    await page.clock.setFixedTime(new Date('2026-12-17T10:00:00'));
  });

  test('archivada: sale de los formularios, pero el gasto que la tiene la sigue mostrando', async ({ page }) => {
    await page.setViewportSize({ width: 393, height: 852 });
    await sembrarSiVacio(page, conCategorias());
    await abrirCategorias(page);
    await page.locator('.cats-propias__fila').click();
    await page.locator('#modal-detalle-fila[data-open]').getByRole('button', { name: 'Archivar' }).click();
    await expect(page.locator('.fk-toast')).toContainText('Archivaste Pilates');
    await expect.poll(async () => (await leerEstado(page)).categoriasPersonalizadas[0].archivada).toBe(true);
    await expect(page.locator('.cats-propias__sub')).toHaveText(/^Archivada · 2 gastos$/);

    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto('/#gast');
    await page.waitForSelector('#sec-gast.active');
    await accion(page, 'nuevo-gasto');
    const nuevo = page.locator('#modal-gasto[data-open]');
    await expect(nuevo.locator('input[name="categoria"][value="Mercado"]').locator('xpath=..')).toBeVisible();
    await expect(nuevo.locator('label:has(input[name="categoria"][value="Pilates"])')).toBeHidden();
    await page.keyboard.press('Escape');
    await accion(page, 'editar-gasto', { id: 'g1' });
    const editar = page.locator('#modal-gasto[data-open]');
    await expect(editar.locator('label:has(input[name="categoria"][value="Pilates"])')).toBeVisible();
    await expect(editar.locator('input[name="categoria"][value="Pilates"]')).toBeChecked();
  });

  test('reactivar la devuelve a los formularios', async ({ page }) => {
    await page.setViewportSize({ width: 393, height: 852 });
    await sembrarSiVacio(page, conCategorias({ categoriasPersonalizadas: [{ ...PILATES, archivada: true }] }));
    await abrirCategorias(page);
    await page.locator('.cats-propias__fila').click();
    await page.locator('#modal-detalle-fila[data-open]').getByRole('button', { name: 'Reactivar' }).click();
    await expect(page.locator('.fk-toast')).toContainText('Reactivaste Pilates');
    await expect.poll(async () => (await leerEstado(page)).categoriasPersonalizadas[0].archivada).toBeUndefined();
  });

  test('borrar con registros los pasa a otra, su límite con ellos, y se puede deshacer', async ({ page }) => {
    await page.setViewportSize({ width: 393, height: 852 });
    await sembrarSiVacio(page, conCategorias());
    await abrirCategorias(page);
    await page.locator('.cats-propias__fila').click();
    const hoja = page.locator('#modal-detalle-fila[data-open]');
    await hoja.getByRole('button', { name: 'Borrar' }).click();
    await expect(hoja.locator('#detalle-fila-titulo')).toHaveText('Borrar Pilates');
    await expect(hoja.locator('[data-cat-limite]')).toContainText('$200.000');
    await hoja.locator('#cat-borrar-destino').selectOption('Restaurantes');
    await hoja.getByRole('button', { name: 'Pasarlos y borrar Pilates' }).click();
    await expect(page.locator('.fk-toast')).toContainText('Pasaste 2 registros a Restaurantes');
    await expect.poll(async () => (await leerEstado(page)).categoriasPersonalizadas.length).toBe(0);
    let e = await leerEstado(page);
    expect(e.gastos.map(g => g.categoria)).toEqual(['Restaurantes', 'Restaurantes']);
    expect(e.presupuestos[0].categoria).toBe('Restaurantes');

    await page.locator('.fk-toast').getByRole('button', { name: 'Deshacer' }).click();
    await expect.poll(async () => (await leerEstado(page)).categoriasPersonalizadas.length).toBe(1);
    e = await leerEstado(page);
    expect(e.gastos.map(g => g.categoria)).toEqual(['Pilates', 'Pilates']);
    expect(e.presupuestos[0].categoria).toBe('Pilates');
  });

  test('borrar una sin registros pide confirmar y se va', async ({ page }) => {
    await page.setViewportSize({ width: 393, height: 852 });
    await sembrarSiVacio(page, conCategorias({ gastos: [], presupuestos: [] }));
    await abrirCategorias(page);
    await page.locator('.cats-propias__fila').click();
    await page.locator('#modal-detalle-fila[data-open]').getByRole('button', { name: 'Borrar' }).click();
    const confirmar = page.locator('.modal-overlay[data-open]').filter({ has: page.locator('#confirm-title') });
    await expect(confirmar.locator('#confirm-title')).toHaveText('¿Borrar Pilates?');
    await confirmar.getByRole('button', { name: 'Borrar' }).click();
    await expect.poll(async () => (await leerEstado(page)).categoriasPersonalizadas.length).toBe(0);
    // ADR 265: sin ninguna tuya, la fila sale de Ajustes.
    await expect(page.locator('[data-fila="categorias"]')).toHaveCount(0);
  });
});
