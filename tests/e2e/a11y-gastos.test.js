/**
 * a11y-gastos.test.js - GAS.17 (ADR 198): las hojas de Gastos en el teléfono,
 * pantalla por pantalla, en oscuro y en claro:
 *  - axe sin violaciones graves de WCAG 2.0, 2.1 y 2.2 (A y AA);
 *  - cada control habilitado con una zona de toque de al menos 44 x 44 px
 *    (WCAG 2.5.8 pide 24; la regla R4 de Finko, 44), medida tocando: los
 *    seudo-elementos que agrandan la zona cuentan y lo que tapa el control no.
 *
 * Antes de GAS.17, axe solo miraba la primera pantalla de seis formularios y
 * las zonas táctiles solo las secciones, no lo que pasa dentro de las hojas.
 */

import { test, expect } from '@playwright/test';
import { sembrar, estadoBase } from './helpers/estado.js';
import { abrirFichaDelFijo, hacer } from './helpers/registrar.js';

const CUENTA = { id: 'c1', nombre: 'Nequi', banco: 'Nequi', tipo: 'Nequi', saldo: 3_000_000, activa: true, fechaCreacion: '2026-01-01T00:00:00.000Z' };
const hoy = new Date();
const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const DIA = iso(new Date(hoy.getFullYear(), hoy.getMonth(), 2));
const INI = iso(new Date(hoy.getFullYear(), hoy.getMonth(), 1));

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

/**
 * Los controles habilitados cuya zona de toque real queda bajo 44 px. Las
 * letras, el punto y la tilde del teclado de Finko son la excepción del
 * ADR 219 D5 (GUI.5b las trae a "No está aquí").
 */
function zonasChicas() {
  const raiz = [...document.querySelectorAll('.modal-overlay[data-open]')].at(-1) ?? document.querySelector('main');
  const visible = (e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(e).visibility !== 'hidden' && !e.closest('[hidden], [inert]'); };
  const letra = (e) => e.matches('.kl .kl__k--letra, .kl [data-l="."], .kl [data-l="tilde"]');
  const controles = [...raiz.querySelectorAll('button:not(:disabled), a[href], input:not([type="hidden"]):not([type="radio"]):not([type="checkbox"]), select, textarea, label:has(> input[type="radio"]), label:has(> input[type="checkbox"])')].filter(e => visible(e) && !e.closest('.kp__aparte')).filter(e => !letra(e));
  const out = [];
  for (const c of controles) {
    c.scrollIntoView({ block: 'center', inline: 'nearest', behavior: 'instant' });
    const r = c.getBoundingClientRect();
    const cx = r.left + r.width / 2;
    const cy = r.top + r.height / 2;
    const es = (x, y) => { const e = document.elementFromPoint(x, y); return Boolean(e && (e === c || c.contains(e) || e.closest('label') === c)); };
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

/** Quieta: axe mide mal un color mientras la pantalla todavía está apareciendo. */
const quieta = page => page.waitForFunction(() => document.getAnimations()
  .every(a => a.playState !== 'running' || a.effect?.getTiming().iterations === Infinity));

async function revisar(page, pantalla, malos) {
  await page.waitForTimeout(250);
  await quieta(page);
  for (const v of await violaciones(page)) malos.push(`${pantalla} axe ${v}`);
  for (const z of await page.evaluate(zonasChicas)) malos.push(`${pantalla} toque ${z}`);
}

const abrir = (page, accion, datos = {}) => page.evaluate(([a, d]) => {
  const b = document.createElement('button');
  b.dataset.action = a;
  Object.assign(b.dataset, d);
  document.body.appendChild(b);
  b.click();
  b.remove();
}, [accion, datos]);

for (const tema of ['dark', 'light']) {
  test.describe(`Hojas de Gastos accesibles, tema ${tema === 'dark' ? 'oscuro' : 'claro'} (GAS.17, ADR 198)`, () => {
    test.use({ viewport: { width: 393, height: 740 }, colorScheme: tema });
    test.beforeEach(async ({ page }) => {
      if (tema === 'light') await page.addInitScript(() => localStorage.setItem('fk_theme', 'light'));
    });

    test('el gasto fijo, de la cifra a la factura', async ({ page }) => {
      test.setTimeout(90_000);
      await sembrar(page, estadoBase({ cuentas: [CUENTA] }));
      await page.goto('/#fijos');
      await page.waitForSelector('#sec-compromisos.active', { timeout: 10_000 });
      await abrir(page, 'nuevo-gasto-fijo');
      const f = page.locator('#form-gasto-fijo');
      const malos = [];
      await revisar(page, 'monto', malos);
      for (const t of ['8', '5', '000']) await f.locator(`[data-pregunta-on] [data-tecla="${t}"]`).click();
      await f.locator('[data-preguntas-seguir]').click();
      await revisar(page, 'qué es', malos);
      await f.locator('.chip-cat', { hasText: 'Servicios públicos' }).click();
      await revisar(page, 'empresa', malos);
      await f.locator('[data-plataforma-grupo]:not([hidden]) .chip-cat--sin').click();
      await f.locator('#gfijo-servicio').fill('Agua del conjunto');
      await revisar(page, 'sin empresa', malos);
      await f.locator('[data-preguntas-seguir]').click();
      await f.locator('#gfijo-cuando .chip-fecha', { hasText: 'Otra' }).click();
      await f.locator('#gfijo-frecuencia-otra .chip-fecha', { hasText: 'Cada semana' }).click();
      await revisar(page, 'cuándo', malos);
      // GAS.20b (ADR 209 D7): elegir el día de la semana sigue; con todo
      // respondido, el papel es el resumen.
      await f.locator('.gfijo-semana__dia').nth(2).click();
      await expect(f).toHaveAttribute('data-pregunta-actual', 'resumen');
      await revisar(page, 'papel', malos);
      expect(malos, malos.join('\n')).toEqual([]);
    });

    test('el gasto del día a día y "Nuevo límite"', async ({ page }) => {
      test.setTimeout(90_000);
      await sembrar(page, estadoBase({
        cuentas: [CUENTA],
        presupuestos: [{ id: 'p1', categoria: 'Mercado', montoMensual: 400_000, activo: true, fechaCreacion: '2026-01-01T00:00:00.000Z' }],
        gastos: [{ id: 'g1', categoria: 'Café', subcategoriaId: 'cafe-tinto', monto: 4_500, fecha: DIA, cuentaId: 'c1' }],
      }));
      const malos = [];
      await page.goto('/#gast');
      await hacer(page, 'nuevo-gasto');
      const g = page.locator('#form-gasto');
      for (const t of ['4', '5', '0', '0']) await g.locator(`[data-tecla="${t}"]`).first().click();
      await g.locator('[data-gasto-seguir="monto"]').click();
      await revisar(page, 'gasto categoría', malos);
      await g.locator('.teja-op', { hasText: 'Café' }).click();
      await revisar(page, 'gasto detalle', malos);
      await page.keyboard.press('Escape');
      await page.goto('about:blank');
      await page.goto('/#presupuesto');
      await page.waitForSelector('#sec-presupuesto.active', { timeout: 10_000 });
      // ADR 293: la sugerencia de una parte abre su formulario; de ahí se llega a lo que abarca.
      await hacer(page, 'nuevo-presupuesto', { categoria: 'Café', sub: 'cafe-tinto' });
      await page.locator('#form-presupuesto [data-action="limite-paso"][data-paso="alcance"]').first().click();
      await page.locator('#form-presupuesto [data-modo="parte"]').click();
      await revisar(page, 'límite parte', malos);
      expect(malos, malos.join('\n')).toEqual([]);
    });

    test('las pestañas, la ficha del fijo y "Nueva deuda"', async ({ page }) => {
      test.setTimeout(90_000);
      await sembrar(page, estadoBase({
        cuentas: [CUENTA],
        compromisos: [{ id: 'f1', tipo: 'fijo', descripcion: 'Netflix', categoria: 'Streaming', marcaId: 'netflix', monto: 44_900, diaPago: 3, frecuencia: 'Mensual', activo: true, fechaCreacion: INI }],
        presupuestos: [{ id: 'p1', categoria: 'Restaurantes', montoMensual: 200_000, activo: true, fechaCreacion: '2026-01-01T00:00:00.000Z' }],
        gastos: [{ id: 'g1', categoria: 'Restaurantes', monto: 245_000, fecha: DIA, cuentaId: 'c1' }],
      }));
      const malos = [];
      for (const h of ['gast', 'fijos', 'deudas', 'presupuesto']) {
        await page.goto(`/#${h}`);
        await page.waitForTimeout(700);
        await revisar(page, `#${h}`, malos);
      }
      await page.goto('/#fijos');
      await abrirFichaDelFijo(page);
      await revisar(page, 'ficha del fijo', malos);
      // ETP.1 (ADR 236) y PAU.1 (ADR 252): "Programar con fechas" desplegado.
      await page.locator('[data-action="fijo-etapas-mas"]').click();
      await revisar(page, 'ficha del fijo, pausar por fechas', malos);
      await page.goto('about:blank');
      await page.goto('/#deudas');
      await page.waitForTimeout(700);
      await abrir(page, 'nuevo-compromiso');
      await revisar(page, 'nueva deuda', malos);
      expect(malos, malos.join('\n')).toEqual([]);
    });

    // GAS.20f (ADR 209 D12): pagar un fijo y pagar varios en papel.
    test('pagar un fijo y pagar varios en papel', async ({ page }) => {
      test.setTimeout(90_000);
      await sembrar(page, estadoBase({
        cuentas: [CUENTA, { id: 'c2', nombre: 'Bancolombia', banco: 'Bancolombia', tipo: 'Ahorros', saldo: 20_000, activa: true, fechaCreacion: '2026-01-01T00:00:00.000Z' }],
        compromisos: [
          { id: 'f1', tipo: 'fijo', descripcion: 'Netflix', categoria: 'Streaming', marcaId: 'netflix', monto: 44_900, diaPago: 1, frecuencia: 'Mensual', activo: true, fechaCreacion: '2026-01-01T00:00:00.000Z' },
          { id: 'f2', tipo: 'fijo', descripcion: 'Arriendo', categoria: 'Arriendo', monto: 1_350_000, diaPago: 1, frecuencia: 'Mensual', activo: true, fechaCreacion: '2026-01-01T00:00:00.000Z' },
        ],
      }));
      const malos = [];
      await page.goto('/#fijos');
      await page.waitForTimeout(700);
      await abrir(page, 'agenda-marcar-pagado-fijo', { id: 'f1' });
      await expect(page.locator('.modal--pago-papel')).toBeVisible();
      await revisar(page, 'pagar un fijo', malos);
      await page.locator('.modal--pago-papel [data-role="cancelar"]').click();
      await abrir(page, 'compromisos-pagar-lote', { tipo: 'fijo' });
      await expect(page.locator('#modal-pago-lote .pago-papel')).toBeVisible();
      await revisar(page, 'pagar varios', malos);
      expect(malos, malos.join('\n')).toEqual([]);
    });

    // GAS.20g (ADR 209 D13): las fichas del gasto y de la deuda son su papel.
    test('la ficha del gasto y la de la deuda, en papel', async ({ page }) => {
      test.setTimeout(90_000);
      await sembrar(page, estadoBase({
        cuentas: [CUENTA],
        compromisos: [{
          id: 'd1', tipo: 'deuda-entidad', descripcion: 'Libre inversión Davivienda', categoria: 'Libre inversión',
          saldoTotal: 6_200_000, cuotaMensual: 410_000, diaPago: 27, tasa: 0.22, tasaUnidad: 'EA', frecuencia: 'Mensual',
          activo: true, fechaCreacion: '2026-01-01T00:00:00.000Z',
        }],
        gastos: [{ id: 'g1', categoria: 'Café', subcategoriaId: 'cafe-tinto', caracter: 'necesidad', monto: 9_500, fecha: DIA, cuentaId: 'c1' }],
      }));
      const malos = [];
      await page.goto('/#gast');
      await page.waitForTimeout(700);
      await abrir(page, 'editar-gasto', { id: 'g1' });
      await expect(page.locator('#form-gasto[data-ficha]')).toBeVisible();
      await revisar(page, 'ficha del gasto', malos);
      await page.keyboard.press('Escape');
      await page.goto('about:blank');
      await page.goto('/#deudas');
      await page.waitForTimeout(700);
      await abrir(page, 'compromiso-detalle', { id: 'd1' });
      await expect(page.locator('#modal-deuda[data-open]')).toBeVisible();
      await revisar(page, 'el detalle de la deuda', malos);
      await page.locator('#modal-deuda [data-hoja="corregir"]').click();
      await page.locator('#deuda-mini [data-action="deuda-datos"]').click();
      await expect(page.locator('#modal-detalle-fila .ficha-papel')).toBeVisible();
      await revisar(page, 'ficha de la deuda', malos);
      expect(malos, malos.join('\n')).toEqual([]);
    });
  });
}
