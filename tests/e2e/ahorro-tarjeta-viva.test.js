/**
 * ahorro-tarjeta-viva.test.js - AHO.4 (ADR 216 D14): la tarjeta viva de
 * Ahorro en todos los teléfonos. Por cada formulario:
 *  - a 320 x 640 con la letra al 130 %, nada se sale ni se corta (la cifra
 *    de diez dígitos tampoco): la tarjeta se compacta y, si no cabe, se
 *    recoge en su tira;
 *  - axe sin violaciones graves de WCAG 2.2 AA y zonas de toque de 44 px,
 *    en oscuro y en claro (la tarjeta es igual en los dos).
 */

import { test, expect } from '@playwright/test';
import { sembrar, estadoBase } from './helpers/estado.js';
import { hacer } from './helpers/registrar.js';

const CUENTAS = [
  { id: 'c1', nombre: 'Bancolombia', banco: 'Bancolombia', tipo: 'Ahorros', saldo: 3_000_000, activa: true, fechaCreacion: '2026-01-01T00:00:00.000Z' },
  { id: 'c2', nombre: 'Nequi', banco: 'Nequi', tipo: 'Nequi', saldo: 342_500, activa: true, fechaCreacion: '2026-01-01T00:00:00.000Z' },
];
const INGRESOS = [
  { id: 'i1', descripcion: 'Salario', monto: 4_000_000, frecuencia: 'Quincenal', diaPago: 15, activo: true, fechaCreacion: '2026-01-01' },
];
function enDias(n) {
  const d = new Date();
  d.setHours(12, 0, 0, 0);
  d.setDate(d.getDate() + n);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
const META = {
  id: 'm1', nombre: 'Viaje a San Andrés con toda la familia', montoObjetivo: 2_500_000, montoActual: 2_000_000, fechaLimite: enDias(200),
  categoria: 'Viajes', nota: '', completada: false, planAportes: [], aportes: [],
  guardadoEn: { cuentaId: 'c2', bolsillo: 'Viaje' }, fechaCreacion: '2026-01-01T00:00:00.000Z',
};
const ESTADO = () => estadoBase({ cuentas: CUENTAS, ingresos: INGRESOS, metas: [META] });
/** AHO.4c: la meta con sus aportes, y una lograda. */
const CON_APORTES = (extra = {}) => ({
  ...META,
  aportes: [
    { id: 'a1', fecha: enDias(-40), monto: 1_500_000, cuentaId: 'c1', origen: 'distribucion' },
    { id: 'a2', fecha: enDias(-10), monto: 500_000, cuentaId: 'c2' },
  ],
  ...extra,
});
/** AHO.4d: el fondo, sin activar y activo con aportes. */
const FIJO = (monto) => [{ id: 'f1', tipo: 'fijo', descripcion: 'Arriendo', monto, categoria: 'Arriendo', frecuencia: 'Mensual', diaPago: 5, activo: true, fechaCreacion: '2026-01-01' }];
const FONDO = (activo, montoActual = 0) => ({
  fondoEmergencia: { activo, metaMeses: 3, montoActual },
  aportes: activo ? [{ id: 'a1', fecha: enDias(-10), monto: 900_000 }] : [],
  compromisoMensual: 0,
});
const LOGRADA = {
  id: 'm2', nombre: 'Celular nuevo', montoObjetivo: 1_200_000, montoActual: 1_200_000, completada: true, categoria: 'Celular',
  planAportes: [], aportes: [{ id: 'b1', fecha: enDias(-6), monto: 400_000, cuentaId: 'c1' }], fechaCreacion: '2026-01-01T00:00:00.000Z',
};

/** AHO.4g: una reserva a medio camino (un aporte atrás) y una lista para usar. */
const RESERVA = (extra = {}) => ({
  id: 'r1', nombre: 'SOAT', icono: 'c-carro', montoObjetivo: 520_000, montoActual: 100_000,
  fechaCreacion: enDias(-91), fechaObjetivo: enDias(89), frecuenciaAporte: 'Mensual',
  recurrente: true, periodoMeses: 12, completado: false, aportes: [], guardadoEn: { cuentaId: 'c2', bolsillo: 'SOAT' }, ...extra,
});
const RESERVA_LISTA = (extra = {}) => RESERVA({ id: 'r2', nombre: 'Impuestos', icono: 'c-recibo', montoActual: 520_000, completado: true, fechaObjetivo: enDias(20), ...extra });

/** axe sobre la hoja abierta: solo lo serio y lo crítico. */
async function violaciones(page) {
  await page.addScriptTag({ path: 'node_modules/axe-core/axe.min.js' });
  return page.evaluate(async () => {
    const raiz = [...document.querySelectorAll('.modal-overlay[data-open]')].at(-1) ?? document.body;
    const r = await window.axe.run(raiz, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] } });
    return r.violations.filter(v => v.impact === 'serious' || v.impact === 'critical')
      .map(v => `${v.id}: ${v.nodes.map(n => n.html.slice(0, 90)).join(' | ')}`);
  });
}

/** Los controles habilitados cuya zona de toque real queda bajo 44 px. */
function zonasChicas() {
  const raiz = [...document.querySelectorAll('.modal-overlay[data-open]')].at(-1);
  const visible = (e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(e).visibility !== 'hidden' && !e.closest('[hidden], [inert]'); };
  const controles = [...raiz.querySelectorAll('button:not(:disabled), a[href], input:not([type="hidden"]):not([type="radio"]):not([type="checkbox"]), select, textarea, label:has(> input[type="radio"]), label:has(> input[type="checkbox"])')].filter(visible);
  const out = [];
  for (const c of controles) {
    c.scrollIntoView({ block: 'center', inline: 'nearest' });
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
    // Las letras, la tilde y el punto del teclado de letras son la excepción
    // a la zona de 44 (ADR 219 D5); sus demás teclas, no.
    if (c.matches('.kl__k:not(.kl__k--ancha):not(.kl__k--espacio)')) continue;
    if (lf + rt + 1 < 44 || up + dn + 1 < 44) out.push(`${lf + rt + 1}x${up + dn + 1}: ${nombre}`);
  }
  return out;
}

/** Lo que se sale de la pantalla o se corta dentro de la hoja abierta. */
function cortados() {
  const raiz = [...document.querySelectorAll('.modal-overlay[data-open]')].at(-1);
  const ancho = document.documentElement.clientWidth;
  const sel = '.tviva__big, .tviva__titulo, .tviva__eyebrow, .tviva__sub, .tviva__consec-t, .tviva__pill, .tviva-sale__t, .tviva-sale__s, '
    + '.tviva__que, .tviva__chip, .tviva-camino__plan, .tviva-camino__fin, .tviva__linea, .tviva-pista, .papel__mas-t, '
    + '.papel-tira__t, .papel-tira__s, .papel__falta, .atajo-monto, .preg__t, [data-preguntas-seguir], '
    + '.meta-ficha__k, .meta-ficha__v, .meta-ficha__mas, .meta-ficha__h, .meta-ficha__n, .meta-ficha__dia, .meta-ficha__de, '
    + '.meta-ficha__aporte-m b, .meta-ficha__aporte-m small, .meta-ficha__plan-l, .meta-ficha__q, .meta-ficha__botones .btn, .meta-ficha__pie .btn, '
    + '.fondo-meses__b, .fondo-meses__por, .fondo-viva__quitar-b, .fondo-viva__quitar-s, '
    + '.fondo-aporta__fecha-t, .fondo-aporta__nota, .tviva__pill--cuentas, .compromiso-afinar, '
    + '.reserva-teja .teja-op__t, .reserva-teja__s, .tviva-barra__ley > span, '
    + '.inv-teja .teja-op__t, .inv-teja__s, .inv-origen-op__n, .inv-origen-op__s, .inv-origen-op__der, #inv-viva-nombre, #inv-viva-k';
  const rango = document.createRange();
  return [...raiz.querySelectorAll(sel)].filter(e => e.getClientRects().length).filter(e => {
    const r = e.getBoundingClientRect();
    rango.selectNodeContents(e);
    const t = rango.getBoundingClientRect();
    return r.right > ancho + 0.5 || r.left < -0.5 || t.right > ancho + 0.5 || e.scrollWidth > e.clientWidth + 1;
  }).map(e => `${e.className}: ${e.textContent.trim().slice(0, 40)}`);
}

test.describe('AHO.4 (ADR 216 D14): a 320 px con la letra al 130 % nada se corta', () => {
  test.use({ viewport: { width: 320, height: 640 }, hasTouch: true });

  test('aportar a una meta, con una cifra de diez dígitos', async ({ page }) => {
    await sembrar(page, ESTADO());
    await page.addInitScript(() => {
      document.addEventListener('DOMContentLoaded', () => { document.documentElement.style.fontSize = '20.8px'; });
    });
    await page.goto('/#metas');
    await page.waitForSelector('#sec-metas.active', { timeout: 10_000 });
    await page.locator('[data-action="abonar-meta"][data-id="m1"]:visible').first().click();
    const form = page.locator('#form-abono-meta');
    await expect(form).toHaveAttribute('data-pregunta-actual', 'monto');
    expect(await page.evaluate(cortados)).toEqual([]);

    for (let i = 0; i < 9; i++) await form.locator('[data-pregunta-on] [data-tecla="borrar"]').click();
    for (const t of ['1', '000', '000', '000']) await form.locator(`[data-pregunta-on] [data-tecla="${t}"]`).click();
    await expect(form.locator('.papel-tira__t')).toHaveText('$1.000.000.000');
    await expect(form).toHaveClass(/form-papel--tira/);
    await expect(form.locator('.papel-tira__s')).toHaveText('Aportas');
    expect(await page.evaluate(cortados)).toEqual([]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);

    // La tira abre la tarjeta entera; ahí tampoco se corta nada.
    await form.locator('[data-papel-tira]').click();
    await expect(form).toHaveClass(/form-papel--abierta/);
    expect(await page.evaluate(cortados)).toEqual([]);
  });

  test('la meta nueva, con un nombre largo y una cifra de diez dígitos (AHO.4b)', async ({ page }) => {
    await sembrar(page, ESTADO());
    await page.addInitScript(() => {
      document.addEventListener('DOMContentLoaded', () => { document.documentElement.style.fontSize = '20.8px'; });
    });
    await page.goto('/#metas');
    await page.waitForSelector('#sec-metas.active', { timeout: 10_000 });
    await page.locator('[data-action="nueva-meta"]:visible').first().click();
    const form = page.locator('#form-meta');
    await form.locator('#meta-nombre').fill('Emprendimiento de panadería artesanal');
    expect(await page.evaluate(cortados)).toEqual([]);
    await form.locator('#meta-nombre').press('Enter');
    await expect(form).toHaveAttribute('data-pregunta-actual', 'categoria');
    expect(await page.evaluate(cortados)).toEqual([]);
    await form.locator('.meta-teja', { hasText: 'Emprendimiento' }).click();
    for (const t of ['1', '000', '000', '000']) await form.locator(`[data-pregunta-on] [data-tecla="${t}"]`).click();
    expect(await page.evaluate(cortados)).toEqual([]);
    await form.locator('[data-preguntas-seguir]').click();
    await form.locator('[data-meta-sin-fecha]').click();
    await expect(form).toHaveAttribute('data-pregunta-actual', 'resumen');
    expect(await page.evaluate(cortados)).toEqual([]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  });

  test('la ficha de una meta y cambiar solo la fecha, con cifras de diez dígitos (AHO.4c)', async ({ page }) => {
    await sembrar(page, estadoBase({ cuentas: CUENTAS, ingresos: INGRESOS, metas: [CON_APORTES({ montoObjetivo: 1_000_000_000, montoActual: 250_000_000 })] }));
    await page.addInitScript(() => {
      document.addEventListener('DOMContentLoaded', () => { document.documentElement.style.fontSize = '20.8px'; });
    });
    await page.goto('/#metas');
    await page.waitForSelector('#sec-metas.active', { timeout: 10_000 });
    await page.locator('[data-action="meta-detalle"][data-id="m1"]').first().click();
    const hoja = page.locator('#modal-detalle-fila[data-open]');
    await expect(hoja.locator('.meta-ficha .tviva__big')).toHaveText('$250.000.000');
    expect(await page.evaluate(cortados)).toEqual([]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);

    await hoja.locator('.meta-ficha__dato[data-action="meta-fecha"]').click();
    await hoja.locator('[data-calf-mover="-1"]').click();
    await hoja.locator('[data-calf-dia]').last().click();
    await expect(hoja.locator('[data-meta-fecha-cambiar]')).toBeEnabled();
    expect(await page.evaluate(cortados)).toEqual([]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  });

  test('activar el fondo con cifras de diez dígitos; los meses en cuatro por fila (AHO.4d)', async ({ page }) => {
    await sembrar(page, estadoBase({ cuentas: CUENTAS, ingresos: INGRESOS, compromisos: FIJO(1_850_200_000), ahorro: FONDO(false) }));
    await page.addInitScript(() => {
      document.addEventListener('DOMContentLoaded', () => { document.documentElement.style.fontSize = '20.8px'; });
    });
    await page.goto('/#fondo');
    await page.waitForSelector('#sec-fondo.active', { timeout: 10_000 });
    await page.locator('#sec-fondo [data-action="ahorro-activar-fondo"]:visible').first().click();
    const form = page.locator('#form-fondo');
    await expect(form).toHaveAttribute('data-pregunta-actual', 'meses');
    expect(await page.evaluate(cortados)).toEqual([]);
    expect((await page.evaluate(zonasChicas)).filter(z => /^\d/.test(z))).toEqual([]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);

    await form.locator('[data-fondo-meses="12"]').click();
    await expect(form).toHaveAttribute('data-pregunta-actual', 'monto');
    for (const t of ['2', '4', '0', '0', '000', '000']) await form.locator(`[data-pregunta-on] [data-tecla="${t}"]`).click();
    await expect(form.locator('#fondo-viva-cifra .tviva__big')).toHaveText('$2.400.000.000');
    expect(await page.evaluate(cortados)).toEqual([]);
    await form.locator('[data-preguntas-seguir]').click();
    await expect(form).toHaveAttribute('data-pregunta-actual', 'resumen');
    expect(await page.evaluate(cortados)).toEqual([]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  });

  test('la reserva nueva: todas las plantillas, un nombre largo y una cifra de diez dígitos (AHO.4f)', async ({ page }) => {
    await sembrar(page, estadoBase({ cuentas: CUENTAS, ingresos: INGRESOS, apartados: [] }));
    await page.addInitScript(() => {
      document.addEventListener('DOMContentLoaded', () => { document.documentElement.style.fontSize = '20.8px'; });
    });
    await page.goto('/#apartados');
    await page.waitForSelector('#sec-apartados.active', { timeout: 10_000 });
    await hacer(page, 'nuevo-apartado');
    const form = page.locator('#form-apartado');
    await expect(form).toHaveAttribute('data-pregunta-actual', 'plantilla');
    await form.locator('[data-reserva-mas]').click();
    expect(await page.evaluate(cortados)).toEqual([]);
    await form.locator('.reserva-teja--otro').click();
    await form.locator('#apartado-nombre').fill('Mantenimiento anual de la motocicleta');
    expect(await page.evaluate(cortados)).toEqual([]);
    await form.locator('#apartado-nombre').press('Enter');
    await expect(form).toHaveAttribute('data-pregunta-actual', 'objetivo');
    for (const t of ['2', '4', '0', '0', '000', '000']) await form.locator(`[data-pregunta-on] [data-tecla="${t}"]`).click();
    expect(await page.evaluate(cortados)).toEqual([]);
    await form.locator('[data-preguntas-seguir]').click();
    await form.locator('[data-calf-mover="1"]').click();
    await form.locator('[data-calf-dia]:not([disabled])').last().click();
    await expect(form).toHaveAttribute('data-pregunta-actual', 'resumen');
    expect(await page.evaluate(cortados)).toEqual([]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  });

  test('aportar a una reserva y "Ya la usé", con un nombre largo y cifras de diez dígitos (AHO.4g)', async ({ page }) => {
    const nombre = 'Mantenimiento anual de la motocicleta';
    const grande = { nombre, montoObjetivo: 2_400_000_000, guardadoEn: null };
    await sembrar(page, estadoBase({
      cuentas: CUENTAS, ingresos: INGRESOS,
      apartados: [RESERVA({ ...grande, montoActual: 900_000_000 }), RESERVA_LISTA({ ...grande, montoActual: 2_400_000_000 })],
    }));
    await page.addInitScript(() => {
      document.addEventListener('DOMContentLoaded', () => { document.documentElement.style.fontSize = '20.8px'; });
    });
    await page.goto('/#apartados');
    await page.waitForSelector('#sec-apartados.active', { timeout: 10_000 });
    await page.locator('.reserva-fila[data-id="r1"] .bolsa-circulo').click();
    const form = page.locator('#form-aporte-apartado');
    await expect(form).toHaveAttribute('data-pregunta-actual', 'monto');
    for (let i = 0; i < 12; i++) await form.locator('[data-pregunta-on] [data-tecla="borrar"]').click();
    for (const t of ['1', '2', '0', '0', '000', '000']) await form.locator(`[data-pregunta-on] [data-tecla="${t}"]`).click();
    expect(await page.evaluate(cortados)).toEqual([]);
    await form.locator('[data-pregunta-on] .atajo-monto', { hasText: 'Lo que falta' }).click();
    await expect(form.locator('.tviva__pill')).toHaveText('Reunida');
    expect(await page.evaluate(cortados)).toEqual([]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);

    await page.reload();
    await page.waitForSelector('#sec-apartados.active', { timeout: 10_000 });
    await page.locator('.reserva-fila[data-id="r2"] .bolsa-circulo--hecho').click();
    await expect(page.locator('.tviva-usar .tviva__big')).toHaveText('−$2.400.000.000');
    expect(await page.evaluate(cortados)).toEqual([]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  });

  test('aportar al fondo y tu compromiso con cifras de diez dígitos; la fecha corta (AHO.4e)', async ({ page }) => {
    const ahorro = { ...FONDO(true, 1_800_000_000), compromisoMensual: 150_000_000 };
    await sembrar(page, estadoBase({ cuentas: CUENTAS, ingresos: INGRESOS, compromisos: FIJO(1_850_200_000), ahorro }));
    await page.addInitScript(() => {
      document.addEventListener('DOMContentLoaded', () => { document.documentElement.style.fontSize = '20.8px'; });
    });
    await page.goto('/#fondo');
    await page.waitForSelector('#sec-fondo.active', { timeout: 10_000 });
    await page.locator('.fondo-movil [data-action="ahorro-nuevo-aporte"]').click();
    const form = page.locator('#form-aporte');
    await expect(form).toHaveAttribute('data-pregunta-actual', 'monto');
    await expect(form.locator('.fondo-aporta__corta')).toBeVisible();
    await expect(form.locator('.fondo-aporta__corta')).toContainText('Hoy, ');
    await expect(form.locator('.fondo-aporta__nota-t')).toBeHidden();
    for (let i = 0; i < 12; i++) await form.locator('[data-pregunta-on] [data-tecla="borrar"]').click();
    for (const t of ['2', '4', '0', '0', '000', '000']) await form.locator(`[data-pregunta-on] [data-tecla="${t}"]`).click();
    await expect(form.locator('#aporte-fondo-papel-monto .tviva__big')).toHaveText('$2.400.000.000');
    expect(await page.evaluate(cortados)).toEqual([]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);

    await page.reload();
    await page.waitForSelector('#sec-fondo.active', { timeout: 10_000 });
    await page.locator('#sec-fondo [data-action="ahorro-editar-compromiso"]:visible').first().click();
    const comp = page.locator('#form-compromiso');
    await expect(comp).toHaveAttribute('data-pregunta-actual', 'monto');
    await expect(comp.locator('#compromiso-viva-cifra .tviva__big')).toHaveText('$150.000.000');
    expect(await page.evaluate(cortados)).toEqual([]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  });

  test('registrar una inversión: las tejas, el origen, la tasa, el plazo y la tarjeta completa con diez dígitos (AHO.4h)', async ({ page }) => {
    const cuentas = [{ ...CUENTAS[0], saldo: 9_999_000_000 }, CUENTAS[1]];
    await sembrar(page, estadoBase({ cuentas, ingresos: INGRESOS, inversiones: [] }));
    await page.addInitScript(() => {
      document.addEventListener('DOMContentLoaded', () => { document.documentElement.style.fontSize = '20.8px'; });
    });
    await page.goto('/#inversion');
    await page.waitForSelector('#sec-inversion.active', { timeout: 10_000 });
    await hacer(page, 'inversion-nueva');
    const form = page.locator('#form-inversion');
    await expect(form).toHaveAttribute('data-pregunta-actual', 'clase');
    expect(await page.evaluate(cortados)).toEqual([]);
    await form.locator('.inv-teja', { hasText: 'CDT' }).click();
    await form.locator('#inv-nombre').fill('CDT Bancolombia a 360 días con renovación automática');
    await form.locator('[data-preguntas-seguir]').click();
    await expect(form).toHaveAttribute('data-pregunta-actual', 'monto');
    for (const t of ['2', '4', '0', '0', '000', '000']) await form.locator(`[data-pregunta-on] [data-tecla="${t}"]`).click();
    expect(await page.evaluate(cortados)).toEqual([]);
    await form.locator('[data-preguntas-seguir]').click();
    await expect(form).toHaveAttribute('data-pregunta-actual', 'origen');
    expect(await page.evaluate(cortados)).toEqual([]);
    await form.locator('.inv-origen-op', { hasText: 'Bancolombia' }).click();
    await form.locator('.papel__mas', { hasText: 'Tasa' }).click();
    for (const t of ['1', '0', ',', '2', '5']) await form.locator(`[data-pregunta-on] [data-tecla="${t}"]`).click();
    expect(await page.evaluate(cortados)).toEqual([]);
    await form.locator('[data-preguntas-seguir]').click();
    await form.locator('.papel__mas', { hasText: 'Plazo' }).click();
    for (const t of ['1', '2', '0']) await form.locator(`[data-pregunta-on] [data-tecla="${t}"]`).click();
    expect(await page.evaluate(cortados)).toEqual([]);
    await form.locator('[data-preguntas-seguir]').click();
    await expect(form).toHaveAttribute('data-pregunta-actual', 'resumen');
    await expect(form.locator('#inv-viva-chips .tviva__chip')).toHaveCount(3);
    expect(await page.evaluate(cortados)).toEqual([]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  });
});

for (const tema of ['dark', 'light']) {
  test.describe(`La tarjeta viva accesible, tema ${tema === 'dark' ? 'oscuro' : 'claro'} (AHO.4, ADR 216)`, () => {
    test.use({ viewport: { width: 393, height: 740 }, colorScheme: tema, hasTouch: true });

    test('aportar a una meta: la cifra, sin cifra, sin saldo y la celebración', async ({ page }) => {
      await sembrar(page, ESTADO());
      await page.addInitScript((t) => { localStorage.setItem('fk_theme', t); }, tema);
      await page.goto('/#metas');
      await page.waitForSelector('#sec-metas.active', { timeout: 10_000 });
      await page.locator('[data-action="abonar-meta"][data-id="m1"]:visible').first().click();
      const form = page.locator('#form-abono-meta');
      const malos = [];
      const revisar = async (pantalla) => {
        await page.waitForTimeout(250);
        for (const v of await violaciones(page)) malos.push(`${pantalla} axe ${v}`);
        for (const z of await page.evaluate(zonasChicas)) malos.push(`${pantalla} toque ${z}`);
      };
      await revisar('con la cuota');
      for (let i = 0; i < 9; i++) await form.locator('[data-pregunta-on] [data-tecla="borrar"]').click();
      await form.locator('[data-preguntas-seguir]').click();
      await revisar('sin cifra, con el error');
      await form.locator('[data-pregunta-on] .atajo-monto', { hasText: 'Lo que falta' }).click();
      await revisar('no alcanza, logro');
      await form.locator('[data-preguntas-seguir]').click();
      await form.locator('[data-pregunta-on] .cuenta-sel__row', { hasText: 'Bancolombia' }).click();
      await expect(form).toHaveAttribute('data-pregunta-actual', 'resumen');
      await revisar('la tarjeta completa');
      await form.locator('button[type="submit"]').click();
      await expect(page.locator('[data-celebra-meta]')).toBeVisible();
      await revisar('la celebración');
      expect(malos).toEqual([]);
    });

    test('la meta nueva: el nombre, qué es, la cifra, la fecha y la tarjeta completa (AHO.4b)', async ({ page }) => {
      await sembrar(page, ESTADO());
      await page.addInitScript((t) => { localStorage.setItem('fk_theme', t); }, tema);
      await page.goto('/#metas');
      await page.waitForSelector('#sec-metas.active', { timeout: 10_000 });
      await page.locator('[data-action="nueva-meta"]:visible').first().click();
      const form = page.locator('#form-meta');
      const malos = [];
      const revisar = async (pantalla) => {
        await page.waitForTimeout(250);
        for (const v of await violaciones(page)) malos.push(`${pantalla} axe ${v}`);
        for (const z of await page.evaluate(zonasChicas)) malos.push(`${pantalla} toque ${z}`);
      };
      await revisar('el nombre');
      await form.locator('#meta-nombre').fill('Computador para estudiar');
      await form.locator('[data-preguntas-seguir]').click();
      await revisar('qué es');
      await form.locator('.meta-teja', { hasText: 'Computador' }).click();
      for (const t of ['3', '2', '0', '0', '000']) await form.locator(`[data-pregunta-on] [data-tecla="${t}"]`).click();
      await revisar('cuánto');
      await form.locator('[data-preguntas-seguir]').click();
      await revisar('para cuándo');
      await form.locator('[data-calf-mover="1"]').click();
      await form.locator('[data-calf-dia]:not([disabled])').last().click();
      await expect(form).toHaveAttribute('data-pregunta-actual', 'resumen');
      await revisar('la tarjeta completa');
      expect(malos).toEqual([]);
    });

    test('la ficha de una meta, cambiar solo la fecha y la lograda (AHO.4c)', async ({ page }) => {
      await sembrar(page, estadoBase({ cuentas: CUENTAS, ingresos: INGRESOS, metas: [CON_APORTES(), LOGRADA] }));
      await page.addInitScript((t) => { localStorage.setItem('fk_theme', t); }, tema);
      await page.goto('/#metas');
      await page.waitForSelector('#sec-metas.active', { timeout: 10_000 });
      await page.locator('[data-action="meta-detalle"][data-id="m1"]').first().click();
      const hoja = page.locator('#modal-detalle-fila[data-open]');
      const malos = [];
      const revisar = async (pantalla) => {
        await page.waitForTimeout(250);
        for (const v of await violaciones(page)) malos.push(`${pantalla} axe ${v}`);
        for (const z of await page.evaluate(zonasChicas)) malos.push(`${pantalla} toque ${z}`);
      };
      await expect(hoja.locator('.meta-ficha')).toBeVisible();
      await revisar('la ficha');
      await hoja.locator('.meta-ficha__dato[data-action="meta-fecha"]').click();
      await revisar('el calendario');
      await hoja.locator('[data-calf-mover="-1"]').click();
      await hoja.locator('[data-calf-dia]').last().click();
      await expect(hoja.locator('[data-meta-fecha-cambiar]')).toBeEnabled();
      await revisar('antes y ahora');
      await page.keyboard.press('Escape');
      await expect(page.locator('#modal-detalle-fila[data-open]')).toHaveCount(0);
      await page.locator('[data-action="meta-detalle"][data-id="m2"]').first().click();
      await expect(hoja.locator('.meta-ficha--lograda')).toBeVisible();
      await revisar('la lograda');
      expect(malos).toEqual([]);
    });

    test('activar y ajustar el fondo (AHO.4d)', async ({ page }) => {
      await sembrar(page, estadoBase({ cuentas: CUENTAS, ingresos: INGRESOS, compromisos: FIJO(1_850_200), ahorro: FONDO(false) }));
      await page.addInitScript((t) => { localStorage.setItem('fk_theme', t); }, tema);
      await page.goto('/#fondo');
      await page.waitForSelector('#sec-fondo.active', { timeout: 10_000 });
      await page.locator('#sec-fondo [data-action="ahorro-activar-fondo"]:visible').first().click();
      const form = page.locator('#form-fondo');
      const malos = [];
      const revisar = async (pantalla) => {
        await page.waitForTimeout(250);
        for (const v of await violaciones(page)) malos.push(`${pantalla} axe ${v}`);
        for (const z of await page.evaluate(zonasChicas)) malos.push(`${pantalla} toque ${z}`);
      };
      await expect(form).toHaveAttribute('data-pregunta-actual', 'meses');
      await revisar('los meses');
      await form.locator('[data-fondo-meses="3"]').click();
      await expect(form).toHaveAttribute('data-pregunta-actual', 'monto');
      for (const t of ['2', '4', '0', '0', '000']) await form.locator(`[data-pregunta-on] [data-tecla="${t}"]`).click();
      await revisar('lo que tienes');
      await form.locator('[data-preguntas-seguir]').click();
      await expect(form).toHaveAttribute('data-pregunta-actual', 'resumen');
      await revisar('la tarjeta completa');
      await form.locator('button[type="submit"]').click();
      await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem('fk_v1')).ahorro.fondoEmergencia.activo)).toBe(true);
      await page.locator('.fk-toast__cerrar, .fk-toast [aria-label="Cerrar"]').first().click().catch(() => {});
      await page.locator('#sec-fondo [data-action="ahorro-editar"]:visible').first().click();
      await expect(form).toHaveAttribute('data-pregunta-actual', 'resumen');
      await expect(form.locator('.fondo-viva__quitar')).toBeVisible();
      await revisar('ajustar');
      expect(malos).toEqual([]);
    });

    test('la reserva nueva: las plantillas, escribir otro, la cifra, la fecha, la frecuencia y la tarjeta completa (AHO.4f)', async ({ page }) => {
      await sembrar(page, estadoBase({ cuentas: CUENTAS, ingresos: INGRESOS, apartados: [] }));
      await page.addInitScript((t) => { localStorage.setItem('fk_theme', t); }, tema);
      await page.goto('/#apartados');
      await page.waitForSelector('#sec-apartados.active', { timeout: 10_000 });
      await hacer(page, 'nuevo-apartado');
      const form = page.locator('#form-apartado');
      const malos = [];
      const revisar = async (pantalla) => {
        await page.waitForTimeout(250);
        for (const v of await violaciones(page)) malos.push(`${pantalla} axe ${v}`);
        for (const z of await page.evaluate(zonasChicas)) malos.push(`${pantalla} toque ${z}`);
      };
      await expect(form).toHaveAttribute('data-pregunta-actual', 'plantilla');
      await revisar('las plantillas');
      await form.locator('[data-reserva-mas]').click();
      await revisar('las 16 más');
      await form.locator('.reserva-teja--otro').click();
      await expect(form).toHaveAttribute('data-pregunta-actual', 'nombre');
      await revisar('escribir otro');
      await form.locator('#apartado-nombre').fill('Revisión de la moto');
      await form.locator('#apartado-nombre').press('Enter');
      for (const t of ['5', '2', '0', '000']) await form.locator(`[data-pregunta-on] [data-tecla="${t}"]`).click();
      await revisar('cuánto');
      await form.locator('[data-preguntas-seguir]').click();
      await revisar('para cuándo');
      await form.locator('[data-calf-mover="1"]').click();
      await form.locator('[data-calf-dia]:not([disabled])').last().click();
      await expect(form).toHaveAttribute('data-pregunta-actual', 'resumen');
      await revisar('la tarjeta completa');
      await form.locator('.reserva-viva__frec').click();
      await expect(form).toHaveAttribute('data-pregunta-actual', 'frecuencia');
      await revisar('cada cuánto');
      expect(malos).toEqual([]);
    });

    test('aportar a una reserva y "Ya la usé" (AHO.4g)', async ({ page }) => {
      await sembrar(page, estadoBase({ cuentas: CUENTAS, ingresos: INGRESOS, apartados: [RESERVA(), RESERVA_LISTA()] }));
      await page.addInitScript((t) => { localStorage.setItem('fk_theme', t); }, tema);
      await page.goto('/#apartados');
      await page.waitForSelector('#sec-apartados.active', { timeout: 10_000 });
      await page.locator('.reserva-fila[data-id="r1"] .bolsa-circulo').click();
      const form = page.locator('#form-aporte-apartado');
      const malos = [];
      const revisar = async (pantalla) => {
        await page.waitForTimeout(250);
        for (const v of await violaciones(page)) malos.push(`${pantalla} axe ${v}`);
        for (const z of await page.evaluate(zonasChicas)) malos.push(`${pantalla} toque ${z}`);
      };
      await expect(form).toHaveAttribute('data-pregunta-actual', 'monto');
      await revisar('con lo que te toca');
      for (let i = 0; i < 9; i++) await form.locator('[data-pregunta-on] [data-tecla="borrar"]').click();
      await form.locator('[data-preguntas-seguir]').click();
      await revisar('sin cifra, con el error');
      await form.locator('[data-pregunta-on] .atajo-monto', { hasText: 'Lo que falta' }).click();
      await revisar('reunida, no alcanza');
      await form.locator('[data-preguntas-seguir]').click();
      await form.locator('[data-pregunta-on] .cuenta-sel__row', { hasText: 'Bancolombia' }).click();
      await expect(form).toHaveAttribute('data-pregunta-actual', 'resumen');
      await revisar('la tarjeta completa');
      await form.locator('button[type="submit"]').click();
      await expect(page.locator('#modal-aporte-apartado[data-open]')).toHaveCount(0);
      await page.locator('.reserva-fila[data-id="r2"] .bolsa-circulo--hecho').click();
      await expect(page.locator('.tviva-usar')).toBeVisible();
      await revisar('ya la usé');
      expect(malos).toEqual([]);
    });

    test('aportar al fondo y tu compromiso (AHO.4e)', async ({ page }) => {
      const ahorro = { ...FONDO(true, 1_800_000), compromisoMensual: 150_000 };
      await sembrar(page, estadoBase({ cuentas: CUENTAS, ingresos: [], compromisos: FIJO(1_850_200), ahorro }));
      await page.addInitScript((t) => { localStorage.setItem('fk_theme', t); }, tema);
      await page.goto('/#fondo');
      await page.waitForSelector('#sec-fondo.active', { timeout: 10_000 });
      await page.locator('.fondo-movil [data-action="ahorro-nuevo-aporte"]').click();
      const form = page.locator('#form-aporte');
      const malos = [];
      const revisar = async (pantalla) => {
        await page.waitForTimeout(250);
        for (const v of await violaciones(page)) malos.push(`${pantalla} axe ${v}`);
        for (const z of await page.evaluate(zonasChicas)) malos.push(`${pantalla} toque ${z}`);
      };
      await expect(form).toHaveAttribute('data-pregunta-actual', 'monto');
      await revisar('aportar');
      await form.locator('#aporte-fondo-fecha-b').click();
      await expect(form).toHaveAttribute('data-pregunta-actual', 'fecha');
      await revisar('la fecha');
      await form.locator('[data-aporte-hoy]').click();
      await expect(form).toHaveAttribute('data-pregunta-actual', 'resumen');
      await revisar('la tarjeta completa');
      await page.keyboard.press('Escape');
      await page.locator('#sec-fondo [data-action="ahorro-editar-compromiso"]:visible').first().click();
      const comp = page.locator('#form-compromiso');
      await expect(comp).toHaveAttribute('data-pregunta-actual', 'monto');
      await revisar('tu compromiso');
      await comp.locator('[data-pregunta-on] [data-atajo-monto="0"]').click();
      await revisar('sin compromiso');
      await comp.locator('.compromiso-afinar').click();
      await expect(comp).toHaveAttribute('data-pregunta-actual', 'ingreso');
      await revisar('afinar con tu ingreso');
      expect(malos).toEqual([]);
    });

    test('registrar una inversión (AHO.4h)', async ({ page }) => {
      await sembrar(page, estadoBase({ cuentas: CUENTAS, ingresos: INGRESOS, inversiones: [] }));
      await page.addInitScript((t) => { localStorage.setItem('fk_theme', t); }, tema);
      await page.goto('/#inversion');
      await page.waitForSelector('#sec-inversion.active', { timeout: 10_000 });
      await hacer(page, 'inversion-nueva');
      const form = page.locator('#form-inversion');
      const malos = [];
      const revisar = async (pantalla) => {
        await page.waitForTimeout(250);
        for (const v of await violaciones(page)) malos.push(`${pantalla} axe ${v}`);
        for (const z of await page.evaluate(zonasChicas)) malos.push(`${pantalla} toque ${z}`);
      };
      await expect(form).toHaveAttribute('data-pregunta-actual', 'clase');
      await revisar('las tejas');
      await form.locator('.inv-teja', { hasText: 'CDT' }).click();
      await form.locator('#inv-nombre').fill('CDT Bancolombia');
      await revisar('el nombre');
      await form.locator('[data-preguntas-seguir]').click();
      for (const t of ['1', '000', '000']) await form.locator(`[data-pregunta-on] [data-tecla="${t}"]`).click();
      await revisar('la cifra');
      await form.locator('[data-preguntas-seguir]').click();
      await expect(form).toHaveAttribute('data-pregunta-actual', 'origen');
      await revisar('de dónde salió, una no alcanza');
      await form.locator('.inv-origen-op', { hasText: 'Bancolombia' }).click();
      await expect(form).toHaveAttribute('data-pregunta-actual', 'resumen');
      await revisar('sin tasa ni plazo');
      await form.locator('.papel__mas', { hasText: 'Tasa' }).click();
      for (const t of ['1', '0', ',', '2']) await form.locator(`[data-pregunta-on] [data-tecla="${t}"]`).click();
      await revisar('la tasa con coma');
      await form.locator('[data-preguntas-seguir]').click();
      await form.locator('.papel__mas', { hasText: 'Plazo' }).click();
      for (const t of ['1', '2']) await form.locator(`[data-pregunta-on] [data-tecla="${t}"]`).click();
      await revisar('el plazo');
      await form.locator('[data-preguntas-seguir]').click();
      await expect(form).toHaveAttribute('data-pregunta-actual', 'resumen');
      await revisar('la tarjeta completa');
      expect(malos).toEqual([]);
    });
  });
}
