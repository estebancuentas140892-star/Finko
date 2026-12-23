/**
 * Límites en el teléfono (ADR 290): cuánto queda, cada límite por dentro,
 * poner, cambiar y quitar, los meses y los gastos pequeños.
 */

import { test, expect } from '@playwright/test';
import { estadoBase, sembrar } from './helpers/estado.js';

const limite = (id, categoria, montoMensual, x = {}) => ({ id, categoria, montoMensual, activo: true, fechaCreacion: '2026-10-02T15:00:00.000Z', ...x });
const gasto = (id, categoria, monto, fecha, x = {}) => ({ id, categoria, monto, fecha, cuentaId: 'b', nota: '', ...x });
const GASTOS = [
  gasto('r1', 'Restaurantes', 118_000, '2026-12-05', { subcategoriaId: 'rest-almuerzo' }),
  gasto('r2', 'Restaurantes', 68_000, '2026-12-12', { subcategoriaId: 'rest-domicilio' }),
  gasto('m1', 'Mercado', 598_900, '2026-12-10'),
  gasto('o1', 'Ropa', 189_900, '2026-12-11'),
  gasto('m0', 'Mercado', 791_600, '2026-11-10'),
  gasto('r0', 'Restaurantes', 141_000, '2026-11-12'),
];
const ESTADO = {
  config: { nivel: 'intermedio' },
  cuentas: [{ id: 'b', nombre: 'Bancolombia', tipo: 'Ahorros', banco: 'Bancolombia', saldo: 3_000_000, activa: true, fechaCreacion: '2026-10-01T00:00:00.000Z' }],
  presupuestos: [limite('lr', 'Restaurantes', 150_000), limite('lm', 'Mercado', 900_000)],
  gastos: GASTOS,
};

test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

async function abrir(page, cambios = {}) {
  await page.clock.setFixedTime(new Date('2026-12-22T10:00:00'));
  await sembrar(page, estadoBase({ ...ESTADO, ...cambios }));
  await page.goto('/#presupuesto');
  await expect(page.locator('#sec-presupuesto.active .dia-cabeza')).toBeVisible();
}
const guardado = page => page.evaluate(() => JSON.parse(localStorage.getItem('fk_v1')).presupuestos);
const sec = page => page.locator('#sec-presupuesto');
const hoja = page => page.locator('#modal-limite[data-open]');
const fila = (page, id) => page.locator(`.lim-fila[data-id="${id}"]`);

test('dice cuánto queda, qué límite se pasó y qué no tiene límite', async ({ page }) => {
  await abrir(page);
  await expect(sec(page).locator('.dia-cabeza')).toContainText('$265.100');
  await expect(sec(page).locator('.dia-cabeza')).toContainText('Faltan 10 días, contando hoy');
  await expect(page.locator('.lim-fila .lim-nombre')).toHaveText(['Restaurantes', 'Mercado']);
  await expect(fila(page, 'lr')).toContainText('Te pasaste $36.000');
  await expect(fila(page, 'lm')).toContainText(/Puedes gastar \$30\.100 por\sdía/);
  await expect(page.locator('.lim-sin')).toContainText(['Ropa']);
});

test('por dentro: en qué se va, sus gastos y los meses anteriores; un gasto abre su recibo', async ({ page }) => {
  await abrir(page);
  await fila(page, 'lr').click();
  await expect(hoja(page).locator('#limite-hoja-titulo')).toHaveText('Restaurantes');
  await expect(hoja(page)).toContainText(/Vuelve a empezar el\s1 de\senero/);
  await expect(hoja(page).locator('.lim-parte')).toHaveCount(2);
  await expect(hoja(page).getByRole('heading', { name: '2 gastos' })).toBeVisible();
  await expect(hoja(page).locator('.lim-antes')).toContainText('Noviembre');
  await hoja(page).locator('[data-action="gasto-detalle"]').first().click();
  await expect(hoja(page)).toHaveCount(0);
  await expect(page.locator('.modal-overlay[data-open]')).toHaveCount(1);
});

test('cambiarlo guarda cuánto era antes: noviembre no cambia', async ({ page }) => {
  await abrir(page);
  await fila(page, 'lm').click();
  await hoja(page).locator('[data-action="limite-cambiar"]').click();
  await expect(page.locator('#mano-monto')).toHaveValue('900.000');
  await page.fill('#mano-monto', '700000');
  await page.locator('#mano-pie').getByRole('button', { name: 'Cambiar límite' }).click();
  await expect(page.locator('.fk-toast')).toContainText('Cambiaste el límite de Mercado');
  await expect.poll(async () => (await guardado(page)).find(p => p.id === 'lm')).toMatchObject({ montoMensual: 700_000, montosAntes: [{ hasta: '2026-11', monto: 900_000 }] });
  await sec(page).locator('.dia-mes').click();
  await hoja(page).locator('[data-action="limite-ir-mes"][data-mes="10"]').click();
  await expect(fila(page, 'lm')).toContainText(/Gastaste \$791\.600 de\s\$900\.000/);
  await expect(page.locator('button.lim-sin')).toHaveCount(0);
});

test('abrir "Cambiar límite" y salir no deja nada a medias', async ({ page }) => {
  await abrir(page);
  await fila(page, 'lm').click();
  await hoja(page).locator('[data-action="limite-cambiar"]').click();
  await page.keyboard.press('Escape');
  await expect(page.locator('.modal-overlay[data-open]')).toHaveCount(0);
  await expect(page.getByText('Guardamos lo que llevabas')).toHaveCount(0);
});

test('quitarlo pregunta, no borra gastos y se puede deshacer', async ({ page }) => {
  await abrir(page);
  await fila(page, 'lr').click();
  await hoja(page).locator('[data-action="limite-quitar"]').click();
  await expect(hoja(page)).toContainText('Tus 2 gastos no se borran');
  await hoja(page).locator('[data-action="limite-dejar"]').click();
  await expect(hoja(page).locator('#limite-hoja-titulo')).toHaveText('Restaurantes');
  await hoja(page).locator('[data-action="limite-quitar"]').click();
  await hoja(page).locator('[data-action="limite-quitar-si"]').click();
  await expect(page.locator('.lim-fila')).toHaveCount(1);
  await page.locator('.fk-toast__accion').click();
  await expect(page.locator('.lim-fila')).toHaveCount(2);
  await expect.poll(async () => (await guardado(page)).map(p => p.id).sort()).toEqual(['lm', 'lr']);
});

test('poner uno a lo que no tiene: llega con la categoría y un valor que deja aire', async ({ page }) => {
  await abrir(page);
  await page.locator('.lim-sin[data-categoria="Ropa"]').click();
  await expect(page.locator('#mano-monto')).toHaveValue('240.000');
  await expect(page.locator('#modal-mano')).not.toContainText('te avisa');
  await page.locator('#mano-pie [data-action="mano-guardar"]').click();
  await expect(page.locator('.lim-fila', { hasText: 'Ropa' })).toContainText('Te quedan $50.100');
  await expect(page.locator('.lim-fila', { hasText: 'Ropa' })).not.toContainText('Cerca de su límite');
});

test('la primera vez ofrece uno por donde empezar', async ({ page }) => {
  await abrir(page, { presupuestos: [], gastos: [], config: { nivel: 'principiante' } });
  await expect(sec(page)).toContainText('Todavía no tienes límites');
  await page.locator('[data-action="limite-primero"]').click();
  await expect(page.locator('#mano-monto')).toHaveValue('100.000');
  await page.locator('#mano-pie [data-action="mano-guardar"]').click();
  await expect(page.locator('.lim-fila .lim-nombre')).toHaveText(['Restaurantes']);
});

test('los gastos pequeños se suman y proponen un límite', async ({ page }) => {
  const cafes = [1, 2, 3].map(n => gasto(`c${n}`, 'Café', 4_500, `2026-12-0${n}`));
  await abrir(page, { gastos: [...GASTOS, ...cafes] });
  await page.locator('.lim-pequenos').click();
  await expect(hoja(page)).toContainText('$13.500');
  await expect(hoja(page)).toContainText('3 veces');
  await hoja(page).getByRole('button', { name: 'Ponerle un límite a Café' }).click();
  await expect(page.locator('#mano-cuerpo [data-valor="Café"]')).toHaveAttribute('aria-pressed', 'true');
});

for (const [ancho, letra] of [[320, '16px'], [320, '20.8px'], [430, '16px']]) {
  test(`a ${ancho} con la letra a ${letra} nada se sale, ni en la lista ni por dentro`, async ({ page }) => {
    await page.setViewportSize({ width: ancho, height: 800 });
    await abrir(page, {
      config: { nivel: 'avanzado' },
      categoriasPersonalizadas: [{ id: 'x', nombre: 'Clases de natación de los niños en el club de la caja de compensación', icono: 'c-otros' }],
      presupuestos: [...ESTADO.presupuestos, limite('lx', 'Clases de natación de los niños en el club de la caja de compensación', 38_000_000)],
      gastos: [...GASTOS, gasto('x1', 'Clases de natación de los niños en el club de la caja de compensación', 41_200_000, '2026-12-03')],
    });
    await page.evaluate((t) => { document.documentElement.style.fontSize = t; }, letra);
    const seSale = sel => page.evaluate(s => [...document.querySelectorAll(`${s} *`)].filter(e => e.getClientRects().length && e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).display !== 'inline' && getComputedStyle(e).textOverflow !== 'ellipsis').map(e => e.className), sel);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    expect(await seSale('.lim-hoja')).toEqual([]);
    await fila(page, 'lx').click();
    await expect(hoja(page)).toBeVisible();
    expect(await seSale('#limite-hoja-cuerpo')).toEqual([]);
  });
}
