/**
 * semana.test.js - "Tu semana con Tino" (SEM.1, ADR 269).
 *
 * Cubre en el navegador, en el teléfono:
 * - La tarjeta sale el lunes; los tres pasos, ir atrás y lo elegido se guarda.
 * - Al terminar no vuelve, y el lunes siguiente cuenta cómo le fue.
 * - Cerrar a la mitad la deja en Inicio; "Ahora no" la guarda.
 * - Con pocos gastos, un solo paso.
 * - axe en los dos temas y 320 px con la letra al 130 %.
 * - El jueves, y en escritorio, no sale.
 */

import { test, expect } from '@playwright/test';
import { sembrarSiVacio, estadoBase, leerEstado } from './helpers/estado.js';
import { cosa, ficha } from './helpers/inicio.js';

const CREADO = '2026-12-01T15:00:00.000Z';
const g = (id, fecha, monto, categoria, o = {}) => ({ id, fecha, monto, categoria, cuentaId: 'c1', fechaCreacion: `${fecha}T17:00:00.000Z`, ...o });
const fijo = (id, descripcion, monto, diaPago) => ({ id, descripcion, tipo: 'fijo', categoria: 'Servicios', monto, frecuencia: 'Mensual', diaPago, activo: true, fechaCreacion: CREADO });

const GASTOS = [
  g('a1', '2026-12-08', 200_000, 'Mercado'), g('a2', '2026-12-09', 50_000, 'Restaurantes'), g('a3', '2026-12-12', 36_000, 'Antojos'),
  g('b1', '2026-12-14', 18_000, 'Antojos'), g('b2', '2026-12-16', 24_000, 'Bus, taxi y apps'), g('b3', '2026-12-17', 32_000, 'Restaurantes'),
  g('b4', '2026-12-18', 45_000, 'Restaurantes'), g('b5', '2026-12-19', 98_000, 'Mercado'), g('b6', '2026-12-19', 14_000, 'Antojos'), g('b7', '2026-12-20', 14_000, 'Mercado'),
  g('p1', '2026-12-18', 180_000, 'Gastos fijos', { compromisoId: 'k1' }),
];
const estado = (o = {}) => estadoBase({
  perfil: { nombre: 'Laura', smmlv: 1750905 },
  cuentas: [{ id: 'c1', nombre: 'Nequi', banco: 'Nequi', tipo: 'Nequi', saldo: 962_000, activa: true, fechaCreacion: CREADO }],
  gastos: GASTOS,
  compromisos: [fijo('k1', 'EPM', 180_000, 18), fijo('k2', 'Claro', 95_000, 24)],
  metas: [{ id: 'm1', nombre: 'Viaje', montoObjetivo: 900_000, montoActual: 350_000, aportes: [{ id: 'x', fecha: '2026-12-15', monto: 50_000, cuentaId: 'c1' }], fechaCreacion: CREADO }],
  ...o,
});

async function abrir(page, st = estado(), dia = '2026-12-21') {
  await page.clock.setFixedTime(new Date(`${dia}T10:00:00`));
  await sembrarSiVacio(page, st);
  await page.goto('/#dash');
  await page.waitForSelector('#sec-dash.active');
}

const tarjeta = (page) => cosa(page, 'semana');
/** Va de última en Consejos: se deja lo que haya antes. */
const irASemana = async (page) => {
  await ficha(page, 'consejos').click();
  for (let i = 0; i < 6 && !(await tarjeta(page).count()); i++) await cosa(page).getByRole('button', { name: /^(Ahora no|Cerrar)/ }).tap();
};
const hoja = (page) => page.locator('#modal-semana');
const boton = (page, name) => hoja(page).getByRole('button', { name, exact: true });

test.describe('SEM.1 - Tu semana con Tino (ADR 269)', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

  test('tres pasos, elige qué cuidar y el otro lunes sabe cómo le fue', async ({ page }) => {
    await abrir(page);
    await irASemana(page);
    await expect(tarjeta(page)).toContainText('Tu semana está lista');
    await tarjeta(page).getByRole('button', { name: 'Verla' }).tap();
    await expect(hoja(page)).toContainText('$245.000');
    await expect(hoja(page)).toContainText('$41.000 menos que la semana anterior');
    await expect(hoja(page)).toContainText('El sábado fue el día de más gasto: $112.000, casi todo en Mercado.');

    await boton(page, 'Siguiente').tap();
    await expect(hoja(page)).toContainText('Pagaste EPM a tiempo');
    await expect(hoja(page)).toContainText('Para Viaje');
    await expect(hoja(page)).toContainText('Anotaste gastos en 6 días');
    await boton(page, 'Atrás').tap();
    await expect(hoja(page)).toContainText('1 de 3');
    await boton(page, 'Siguiente').tap();
    await boton(page, 'Siguiente').tap();
    await expect(hoja(page)).toContainText('El jueves');
    await expect(hoja(page)).toContainText('Después de pagarlo te quedan $867.000.');
    await hoja(page).locator('.semana__opcion', { hasText: 'Restaurantes' }).tap();
    await expect(hoja(page)).toContainText('El próximo lunes Tino te cuenta cómo te fue.');
    await boton(page, 'Listo').tap();
    await expect(tarjeta(page)).toBeHidden();
    await expect.poll(async () => (await leerEstado(page)).config).toMatchObject({
      semanaVista: '2026-12-21', semanaCuidar: { categoria: 'Restaurantes', base: 77_000, desde: '2026-12-21' },
    });

    const st = await leerEstado(page);
    st.gastos.push(g('c1', '2026-12-22', 38_000, 'Restaurantes'), g('c2', '2026-12-23', 20_000, 'Mercado'), g('c3', '2026-12-26', 20_000, 'Mercado'));
    await page.evaluate((s) => localStorage.setItem('fk_v1', JSON.stringify(s)), st);
    await page.clock.setFixedTime(new Date('2026-12-28T10:00:00'));
    await page.reload();
    await irASemana(page);
    await tarjeta(page).getByRole('button', { name: 'Verla' }).tap();
    await boton(page, 'Siguiente').tap();
    await expect(hoja(page)).toContainText('Cuidaste Restaurantes');
    await expect(hoja(page)).toContainText('Bajaste de $77.000 a $38.000');
  });

  test('cerrar a la mitad la deja en Inicio; "Ahora no" la guarda', async ({ page }) => {
    await abrir(page);
    await irASemana(page);
    await tarjeta(page).getByRole('button', { name: 'Verla' }).tap();
    await boton(page, 'Cerrar').tap();
    await expect(tarjeta(page)).toBeVisible();
    await tarjeta(page).getByRole('button', { name: 'Ahora no' }).tap();
    await expect(tarjeta(page)).toBeHidden();
    await expect.poll(async () => (await leerEstado(page)).config?.semanaVista).toBe('2026-12-21');
  });

  test('con pocos gastos, un solo paso con lo que viene', async ({ page }) => {
    await abrir(page, estado({ gastos: GASTOS.slice(-2) }));
    await irASemana(page);
    await tarjeta(page).getByRole('button', { name: 'Verla' }).tap();
    await expect(hoja(page)).toContainText('Esta semana viene así');
    await expect(hoja(page)).toContainText('Claro');
    await expect(hoja(page)).not.toContainText('de 3');
    await boton(page, 'Listo').tap();
    await expect(tarjeta(page)).toBeHidden();
  });

  test('el jueves ya no sale', async ({ page }) => {
    await abrir(page, estado(), '2026-12-24');
    await expect(page.locator('#panel-atencion-hoy')).toBeVisible();
    await expect(tarjeta(page)).toBeHidden();
  });

  for (const tema of ['light', 'dark']) {
    test(`tema ${tema}: los tres pasos pasan axe`, async ({ page }) => {
      await page.emulateMedia({ colorScheme: tema, reducedMotion: 'reduce' });
      await page.addInitScript(t => localStorage.setItem('fk_theme', t), tema);
      await abrir(page);
      await expect(page.locator('body')).toHaveClass(tema === 'light' ? /light-theme/ : /^(?!.*light-theme)/);
      await page.addScriptTag({ path: 'node_modules/axe-core/axe.min.js' });
      const axe = async (sel) => {
        const malas = await page.evaluate(async (s) => {
          const r = await window.axe.run(s, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] } });
          return r.violations.map(v => `${v.id}: ${v.nodes.map(n => n.target).join(' ')}`);
        }, sel);
        expect(malas).toEqual([]);
      };
      await irASemana(page);
      await axe('#panel-atencion-hoy');
      await tarjeta(page).getByRole('button', { name: 'Verla' }).tap();
      await page.waitForTimeout(400);
      await axe('#modal-semana');
      await boton(page, 'Siguiente').tap();
      await axe('#modal-semana');
      await boton(page, 'Siguiente').tap();
      await hoja(page).locator('.semana__opcion', { hasText: 'Restaurantes' }).tap();
      await axe('#modal-semana');
    });
  }

  test('a 320 px con la letra al 130 % nada se desborda', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await abrir(page);
    await irASemana(page);
    await page.addStyleTag({ content: 'html { font-size: 20.8px !important; }' });
    const desborda = (sel) => page.evaluate((s) => [...document.querySelectorAll(`${s}, ${s} *`)]
      .filter(e => !e.closest('.sr-only, svg') && e.clientWidth > 0 && getComputedStyle(e).display !== 'inline' && e.scrollWidth > e.clientWidth + 1)
      .map(e => e.className), sel);
    expect(await desborda('#panel-atencion-hoy')).toEqual([]);
    await tarjeta(page).getByRole('button', { name: 'Verla' }).tap();
    expect(await desborda('#modal-semana .modal__body')).toEqual([]);
    for (let i = 0; i < 2; i++) {
      await boton(page, 'Siguiente').tap();
      expect(await desborda('#modal-semana .modal__body')).toEqual([]);
    }
  });
});

test('escritorio no la muestra', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await abrir(page);
  await expect(tarjeta(page)).toBeHidden();
});
