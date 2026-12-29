/**
 * a11y-calendario-analisis.test.js - CYA (ADR 211): el Calendario y Análisis
 * del lienzo en el teléfono, pantalla por pantalla, en oscuro y en claro,
 * con la misma vara que a11y-gastos.test.js (GAS.17, ADR 198):
 *  - axe sin violaciones graves de WCAG 2.0, 2.1 y 2.2 (A y AA);
 *  - cada control habilitado con una zona de toque de al menos 44 x 44 px,
 *    medida tocando.
 */

import { test, expect } from '@playwright/test';
import { sembrar, estadoBase } from './helpers/estado.js';

const hoy = new Date();
const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const delMes = (atras, dia) => iso(new Date(hoy.getFullYear(), hoy.getMonth() - atras, dia));
const CREADO = '2026-01-01T00:00:00.000Z';

const ESTADO = estadoBase({
  cuentas: [
    { id: 'c1', nombre: 'Bancolombia', banco: 'Bancolombia', tipo: 'Ahorros', saldo: 2_400_000, activa: true, fechaCreacion: CREADO },
    { id: 'c2', nombre: 'Nequi', banco: 'Nequi', tipo: 'Nequi', saldo: 300_000, activa: true, fechaCreacion: CREADO },
  ],
  ingresos: [{ id: 'i1', descripcion: 'Salario', monto: 2_100_000, frecuencia: 'Quincenal', diaPago: 15, activo: true, cuentaId: 'c1', fechaCreacion: '2026-01-01' }],
  compromisos: [
    { id: 'f1', tipo: 'fijo', descripcion: 'Arriendo', monto: 1_200_000, frecuencia: 'Mensual', diaPago: 5, categoria: 'Arriendo', activo: true, fechaCreacion: '2026-01-01' },
    { id: 'f2', tipo: 'fijo', descripcion: 'Netflix', monto: 44_900, frecuencia: 'Mensual', diaPago: 20, categoria: 'Suscripciones', activo: true, fechaCreacion: '2026-01-01' },
    { id: 'd1', tipo: 'deuda-entidad', descripcion: 'Tarjeta Bancolombia', saldoTotal: 900_000, cuotaMensual: 150_000, tasa: 0.28, tasaUnidad: 'EA', frecuencia: 'Mensual', diaPago: 12, categoria: 'Tarjeta de crédito', activo: true, fechaCreacion: '2026-01-01' },
  ],
  presupuestos: [{ id: 'p1', categoria: 'Restaurantes', montoMensual: 300_000, activo: true, fechaCreacion: CREADO }],
  gastos: [
    { id: 'g0', categoria: 'Mercado', monto: 250_000, fecha: delMes(2, 8), cuentaId: 'c1' },
    { id: 'g1', categoria: 'Restaurantes', subcategoriaId: 'rest-domicilio', monto: 48_500, fecha: delMes(1, 13), cuentaId: 'c2' },
    { id: 'g2', categoria: 'Restaurantes', subcategoriaId: 'rest-almuerzo', monto: 34_000, fecha: delMes(1, 18), cuentaId: 'c1' },
    { id: 'g3', categoria: 'Mercado', monto: 180_000, fecha: delMes(1, 6), cuentaId: 'c1' },
    { id: 'g4', categoria: 'Restaurantes', monto: 22_000, fecha: delMes(0, 1), cuentaId: 'c2' },
  ],
});

/** axe sobre la hoja abierta (o la sección): solo lo serio y lo crítico. */
async function violaciones(page) {
  await page.addScriptTag({ path: 'node_modules/axe-core/axe.min.js' });
  return page.evaluate(async () => {
    const raiz = [...document.querySelectorAll('.modal-overlay[data-open]')].at(-1) ?? document.querySelector('main') ?? document.body;
    const r = await window.axe.run(raiz, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] } });
    return r.violations.filter(v => v.impact === 'serious' || v.impact === 'critical')
      .map(v => `${v.id}: ${v.nodes.map(n => n.html.slice(0, 90)).join(' | ')}`);
  });
}

/** Los controles habilitados de la sección o la hoja cuya zona de toque real queda bajo 44 px. */
function zonasChicas() {
  const raiz = [...document.querySelectorAll('.modal-overlay[data-open]')].at(-1) ?? document.querySelector('section.section.active') ?? document.querySelector('main');
  const visible = (e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(e).visibility !== 'hidden' && !e.closest('[hidden], [inert]'); };
  const controles = [...raiz.querySelectorAll('button:not(:disabled), a[href], input:not([type="hidden"]):not([type="radio"]):not([type="checkbox"]), select, textarea')].filter(e => visible(e) && !e.closest('.kp__aparte'));
  const out = [];
  for (const c of controles) {
    c.scrollIntoView({ block: 'center', inline: 'nearest', behavior: 'instant' });
    const r = c.getBoundingClientRect();
    const cx = r.left + r.width / 2;
    const cy = r.top + r.height / 2;
    const es = (x, y) => { const e = document.elementFromPoint(x, y); return Boolean(e && (e === c || c.contains(e))); };
    const nombre = (c.getAttribute('aria-label') || c.textContent || c.id || c.className).replace(/\s+/g, ' ').trim().slice(0, 40);
    if (!es(cx, cy)) { out.push(`tapado: ${nombre}`); continue; }
    let up = 0; while (up < 30 && es(cx, cy - up - 1)) up++;
    let dn = 0; while (dn < 30 && es(cx, cy + dn + 1)) dn++;
    let lf = 0; while (lf < 30 && es(cx - lf - 1, cy)) lf++;
    let rt = 0; while (rt < 30 && es(cx + rt + 1, cy)) rt++;
    const w = lf + rt + 1;
    const h = up + dn + 1;
    if (w < 44 || h < 44) out.push(`${w}x${h}: ${nombre}`);
  }
  return out;
}

async function revisar(page, pantalla, malos) {
  await page.waitForTimeout(250);
  for (const v of await violaciones(page)) malos.push(`${pantalla} axe ${v}`);
  for (const z of await page.evaluate(zonasChicas)) malos.push(`${pantalla} toque ${z}`);
}

/** Cierra lo que se abra solo al entrar (novedades, débitos del día). */
async function despejar(page) {
  for (let i = 0; i < 3 && await page.locator('.modal-overlay[data-open]').count(); i++) {
    await page.keyboard.press('Escape');
    await page.waitForTimeout(300);
  }
}

for (const tema of ['dark', 'light']) {
  test.describe(`Calendario y Análisis accesibles, tema ${tema === 'dark' ? 'oscuro' : 'claro'} (CYA, ADR 211)`, () => {
    test.use({ viewport: { width: 393, height: 740 }, colorScheme: tema });
    test.beforeEach(async ({ page }) => {
      if (tema === 'light') await page.addInitScript(() => localStorage.setItem('fk_theme', 'light'));
      await sembrar(page, ESTADO);
    });

    test('el Calendario: la banda, el mes, la agenda y el taco del día', async ({ page }) => {
      test.setTimeout(90_000);
      const malos = [];
      await page.goto('/#agenda');
      await expect(page.locator('#sec-agenda.active .cal-mes')).toBeVisible({ timeout: 10_000 });
      await despejar(page);
      await revisar(page, 'calendario', malos);
      await page.locator('.cal-d[data-day="12"]').click();
      await expect(page.locator('#modal-dia-calendario[data-open] .taco')).toHaveCount(1);
      await revisar(page, 'taco', malos);
      expect(malos, malos.join('\n')).toEqual([]);
    });

    test('Análisis: Tus gastos, su periodo, una categoría y Tu situación', async ({ page }) => {
      test.setTimeout(120_000);
      const malos = [];
      await page.goto('/#analisis');
      await expect(page.locator('#sec-analisis.active .ana-periodo-fila')).toBeVisible({ timeout: 10_000 });
      await despejar(page);
      await page.locator('.ana-periodo-fila [data-delta="-1"]').click();
      await expect(page.locator('.hero-analisis .ana-consulta')).toHaveCount(1);
      await revisar(page, 'tus gastos', malos);
      await page.locator('.ana-periodo-tipo').click();
      await expect(page.locator('#modal-detalle-fila[data-open] .ana-opcion')).toHaveCount(4);
      await revisar(page, 'hoja del periodo', malos);
      await page.locator('#modal-detalle-fila[data-open] .ana-opcion[data-periodo="anio"]').click();
      await expect(page.locator('.ana-barras--anio')).toBeVisible();
      await revisar(page, 'año', malos);
      await page.locator('.ana-parte--abre[data-categoria="Restaurantes"]').click();
      await expect(page.locator('#ana-cat-titulo')).toHaveText('Restaurantes');
      await revisar(page, 'categoría', malos);
      await page.locator('.ana-volver').click();
      await page.locator('.ana-lentes__tab[data-lente="situacion"]').click();
      await expect(page.locator('.ana-escala')).toBeVisible();
      await revisar(page, 'tu situación', malos);
      expect(malos, malos.join('\n')).toEqual([]);
    });
  });
}
