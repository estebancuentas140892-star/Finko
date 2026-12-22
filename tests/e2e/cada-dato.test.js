/**
 * cada-dato.test.js - SIT.1 (ADR 202): cada dato en su sitio. Criterios de
 * aceptación del lienzo "Finko móvil: cada dato en su sitio" (página 6,
 * Especificación), medidos con el escenario largo del lienzo ("Tarjeta de
 * crédito Bancolombia Mastercard Black", "Empresas Públicas de Medellín
 * EPM", "Davivienda Cuenta de Nómina Empresarial") a 320, 360, 375, 393 y
 * 430 px con la letra al 100, 115 y 130 % (el tamaño de la raíz, como en
 * telefonos.test.js):
 *
 * 1. Ninguna unidad (`.fk-unidad`), cifra ni estado se parte en dos
 *    renglones (sus rectángulos de línea comparten renglón).
 * 2. Ningún texto visible de la sección contiene " · ".
 * 3. Al 100 %, `.fila__nombre` ocupa a lo más 2 renglones desde 360 px y 3
 *    a 320.
 * 4. En cada fila, la cifra va en el primer renglón del nombre (±1,5 px
 *    entre sus centros), salvo a 320 con la letra al 130 %.
 * 5. Nada calcula `text-overflow: ellipsis` ni `hyphens: auto`.
 */

import { test, expect } from '@playwright/test';
import { sembrar } from './helpers/estado.js';
import { estadoMovimientos } from './helpers/movimientos.js';

const hoy = new Date();
const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
/** Un día del mes corriente, `n` días antes de hoy (sin salirse del mes). */
const antes = (n) => { const d = new Date(hoy); d.setDate(Math.max(1, hoy.getDate() - n)); return iso(d); };
const enDias = (n) => Math.min(hoy.getDate() + n, 28);
const creada = '2026-01-01T00:00:00.000Z';

export const ESCENARIO_LARGO = {
  version: 1,
  perfil: { nombre: 'María Fernanda', smmlv: 1750905 },
  onboarded: true,
  cuentas: [
    { id: 'c1', nombre: 'Bancolombia Ahorros', banco: 'Bancolombia', tipo: 'Ahorros', saldo: 2_845_300, activa: true, fechaCreacion: creada },
    { id: 'c2', nombre: 'Nequi', banco: 'Nequi', tipo: 'Nequi', saldo: 150_000, activa: true, fechaCreacion: creada },
    { id: 'c3', nombre: 'Davivienda Cuenta de Nómina Empresarial', banco: 'Davivienda', tipo: 'Ahorros', saldo: 1_204_000, activa: true, fechaCreacion: creada },
    { id: 'c4', nombre: 'Scotiabank Colpatria Corriente', banco: 'Scotiabank Colpatria', tipo: 'Corriente', saldo: 380_000, activa: true, fechaCreacion: creada },
    { id: 'c5', nombre: 'Efectivo', banco: 'Efectivo', tipo: 'Efectivo', saldo: 85_000, activa: true, fechaCreacion: creada },
  ],
  ingresos: [{ id: 'i1', descripcion: 'Salario mensual', monto: 4_200_000, frecuencia: 'Mensual', diaPago: enDias(3), activo: true, fechaCreacion: '2026-01-01' }],
  gastos: [
    { id: 'g1', nota: 'Almuerzo', monto: 22_000, categoria: 'Restaurantes', subcategoriaId: 'rest-almuerzo', fecha: iso(hoy), cuentaId: 'c1' },
    { id: 'g2', monto: 8_000, categoria: 'Café', subcategoriaId: 'cafe-tinto', fecha: iso(hoy), cuentaId: 'c5' },
    { id: 'g3', monto: 12_600, categoria: 'Bus, taxi y apps', subcategoriaId: 'transp-bus', fecha: iso(hoy), cuentaId: 'c2' },
    { id: 'g4', monto: 35_000, categoria: 'Bus, taxi y apps', subcategoriaId: 'transp-taxi', fecha: antes(1), cuentaId: 'c1' },
    { id: 'g5', nota: 'Mercado quincenal en el Éxito de Laureles', monto: 385_500, categoria: 'Mercado', subcategoriaId: 'mercado-super', fecha: antes(2), cuentaId: 'c3' },
    { id: 'g6', nota: 'Domicilio Rappi hamburguesas El Corral', monto: 64_800, categoria: 'Restaurantes', subcategoriaId: 'rest-domicilio', fecha: antes(3), cuentaId: 'c4' },
    { id: 'g7', monto: 48_400, categoria: 'Bus, taxi y apps', fecha: antes(3), cuentaId: 'c1' },
  ],
  compromisos: [
    { id: 'f1', tipo: 'fijo', descripcion: 'Arriendo apartamento Laureles', monto: 1_450_000, frecuencia: 'Mensual', diaPago: enDias(2), categoria: 'Arriendo', activo: true, fechaCreacion: '2026-01-01' },
    { id: 'f2', tipo: 'fijo', descripcion: 'Empresas Públicas de Medellín EPM', monto: 229_900, frecuencia: 'Mensual', diaPago: enDias(5), categoria: 'Servicios públicos', activo: true, fechaCreacion: '2026-01-01' },
    { id: 'f3', tipo: 'fijo', descripcion: 'Seguro de vida Sura', monto: 92_000, frecuencia: 'Mensual', diaPago: 3, categoria: 'Seguros', activo: true, fechaCreacion: '2026-08-01' },
    { id: 'd1', tipo: 'deuda-entidad', descripcion: 'Tarjeta de crédito Bancolombia Mastercard Black', entidad: 'Bancolombia', saldoTotal: 12_850_000, cuotaMensual: 1_180_000, tasa: 2.1, frecuencia: 'Mensual', diaPago: 3, categoria: 'Tarjeta de crédito', fechaCreacion: '2026-01-01' },
    { id: 'd2', tipo: 'deuda-entidad', descripcion: 'Crédito de libre inversión', entidad: 'Banco de Occidente', saldoTotal: 32_400_000, cuotaMensual: 1_250_000, tasa: 1.6, frecuencia: 'Mensual', diaPago: enDias(4), categoria: 'Crédito de consumo', fechaCreacion: '2026-01-01' },
  ],
  presupuestos: [
    { id: 'p1', categoria: 'Bus, taxi y apps', montoMensual: 60_000, activo: true, fechaCreacion: creada },
    { id: 'p2', categoria: 'Mercado', montoMensual: 600_000, activo: true, fechaCreacion: creada },
  ],
  metas: [],
};

/** Las secciones del teléfono que ya siguen las reglas del ADR 202, con lo que dice que ya se pintaron. */
const SECCIONES = ['gast', 'fijos', 'deudas', 'dash', 'presupuesto', 'movimientos'];
const LISTA = {
  gast: '#sec-gast.active',
  fijos: '#sec-compromisos.active[data-lente="fijo"]',
  deudas: '#sec-compromisos.active[data-lente="deuda"]',
  dash: '#sec-dash.active',
  presupuesto: '#sec-presupuesto.active',
  movimientos: '#sec-movimientos.active',
};

/** Mide los cinco criterios en la sección activa. */
function medir({ nombreMax, alinear }) {
  const sec = document.querySelector('.section.active');
  const visible = (el) => {
    if (el.closest('[hidden], .sr-only')) return false;
    const r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0;
  };
  const out = [];
  for (const el of sec.querySelectorAll('.fk-unidad, .fila__cifra, .fila__estado [class*="estado"]')) {
    if (!visible(el)) continue;
    // Un hijo en negrita parte la unidad en dos rectángulos del mismo
    // renglón: cuenta como partida solo si un pedazo baja de renglón.
    const rects = [...el.getClientRects()].filter(r => r.width > 0);
    if (rects.some(r => r.top >= rects[0].bottom - 2)) out.push(`partida: ${el.textContent.trim()}`);
  }
  const walker = document.createTreeWalker(sec, 4); // NodeFilter.SHOW_TEXT
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    if (!n.nodeValue.includes(' · ')) continue;
    const el = n.parentElement;
    if (el && visible(el) && getComputedStyle(el).visibility !== 'hidden') out.push(`punto: ${el.textContent.trim()}`);
  }
  for (const nombre of sec.querySelectorAll('.fila__nombre')) {
    if (!visible(nombre)) continue;
    const alto = parseFloat(getComputedStyle(nombre).lineHeight);
    const renglones = Math.round(nombre.getBoundingClientRect().height / alto);
    if (nombreMax && renglones > nombreMax) out.push(`renglones ${renglones}: ${nombre.textContent.trim()}`);
    const cifra = nombre.parentElement.querySelector(':scope > .fila__der .fila__cifra');
    if (alinear && cifra && visible(cifra)) {
      const r = document.createRange();
      r.selectNodeContents(nombre);
      const primero = [...r.getClientRects()].find(x => x.width > 0);
      const c = cifra.getBoundingClientRect();
      if (primero && Math.abs((c.top + c.height / 2) - (primero.top + primero.height / 2)) > 1.5) {
        out.push(`cifra desalineada: ${nombre.textContent.trim()}`);
      }
    }
  }
  for (const el of sec.querySelectorAll('*')) {
    if (!visible(el)) continue;
    const cs = getComputedStyle(el);
    if (cs.textOverflow === 'ellipsis' && el.scrollWidth > el.clientWidth + 1) out.push(`puntos suspensivos: ${el.textContent.trim()}`);
    if (cs.hyphens === 'auto') out.push(`guiones: ${el.className}`);
  }
  return [...new Set(out)];
}

const ANCHOS = [320, 360, 375, 393, 430];
const RAICES = ['16px', '18.4px', '20.8px'];

for (const ancho of ANCHOS) {
  for (const raiz of RAICES) {
    test.describe(`${ancho} px, raíz a ${raiz}`, () => {
      test.use({ viewport: { width: ancho, height: 900 } });

      test('cada dato en su sitio (SIT.1, ADR 202)', async ({ page }) => {
        test.setTimeout(60_000);
        await page.addInitScript((tam) => {
          document.addEventListener('DOMContentLoaded', () => { document.documentElement.style.fontSize = tam; });
        }, raiz);
        await sembrar(page, ESCENARIO_LARGO);
        await page.goto('/#dash');
        await page.waitForSelector('#sec-dash.active', { timeout: 15_000 });
        // El tope de renglones del nombre vale con la letra de fábrica.
        const nombreMax = raiz === '16px' ? (ancho < 360 ? 3 : 2) : 0;
        // A 320 con la letra al 130 % la primera palabra larga ("Transporte")
        // no cabe junto a la cifra: la cifra se queda arriba a la derecha y el
        // nombre empieza debajo (ADR 202, ajustes al aplicar).
        const alinear = !(ancho < 360 && raiz === '20.8px');
        for (const sec of SECCIONES) {
          await page.evaluate(s => { location.hash = '#' + s; }, sec);
          await page.waitForSelector(LISTA[sec], { timeout: 10_000 });
          await page.waitForTimeout(400);
          expect(await page.evaluate(medir, { nombreMax, alinear }), `#${sec}`).toEqual([]);
        }
      });
    });
  }
}

test.describe('Día a día del teléfono (SIT.1a, ADR 202 D1 y D3)', () => {
  test.use({ viewport: { width: 360, height: 800 } });

  test('la fila dice lo que fue, la clasificación y la cuenta; el día, "Hoy jueves 26" sin punto', async ({ page }) => {
    test.skip((hoy.getDay() + 6) % 7 < 2, 'el gasto de hace dos días tiene que caer en esta semana');
    await sembrar(page, ESCENARIO_LARGO);
    await page.goto('/#gast');
    await page.waitForSelector('#sec-gast.active', { timeout: 15_000 });
    const fila = page.locator('#lista-gastos .list-item--fila[data-id="g5"]');
    await expect(fila.locator('.fila__nombre')).toHaveText('Mercado quincenal en el Éxito de Laureles');
    // SIT.2a (ADR 203 D2): la clasificación va a la factura; queda la cuenta.
    await expect(fila.locator('.fila__dato')).toHaveText(['Davivienda Cuenta de Nómina Empresarial Ahorros']);
    await expect(fila.locator('.fila__cifra')).toHaveText('$385.500');
    const encabezado = page.locator('#lista-gastos .gastos-dia').first().locator('.gastos-dia__label');
    await expect(encabezado).toHaveText(/^Hoy, [a-záéíóú]+ \d{1,2}$/);
  });
});

test.describe('Inicio sin información (SIT.1d, ADR 202 D9)', () => {
  test.use({ viewport: { width: 360, height: 800 } });
  const enDiasExactos = (n) => { const d = new Date(hoy); d.setDate(hoy.getDate() + n); return d.getDate(); };
  const cuenta = { id: 'c1', nombre: 'Nequi', banco: 'Nequi', tipo: 'Nequi', saldo: 500_000, activa: true, fechaCreacion: creada };

  test('sin nada hoy y con un solo pago más este mes: su día y su cifra se leen de lejos (ADR 270 D3)', async ({ page }) => {
    test.skip(hoy.getDate() > 24, 'el pago de dentro de dos días tiene que caer en este mes');
    await sembrar(page, { ...ESCENARIO_LARGO, gastos: [], presupuestos: [], cuentas: [cuenta],
      // Creado hoy: sin pagos de meses pasados que hoy aparezcan vencidos.
      compromisos: [{ id: 'f1', tipo: 'fijo', descripcion: 'Administración', monto: 320_000, frecuencia: 'Mensual', diaPago: enDiasExactos(2), categoria: 'Arriendo', activo: true, fechaCreacion: iso(hoy) }],
      ingresos: [] });
    await page.goto('/#dash');
    const lista = page.locator('#panel-atencion-hoy');
    const pago = lista.locator('.ini-proximo--grande');
    await expect(pago.locator('.ini-nombre')).toHaveText('Administración', { timeout: 15_000 });
    await expect(pago.locator('.ini-dia b')).toHaveText(String(enDiasExactos(2)));
    await expect(pago.locator('.ini-proximo__cuando')).toHaveText('En 2 días');
    await expect(lista.locator('.ini-ahora')).toHaveCount(0);
  });

  test('con un pago hoy y nada más: su botón, el enlace al Calendario y ningún "Todo al día"', async ({ page }) => {
    await sembrar(page, { ...ESCENARIO_LARGO, gastos: [], presupuestos: [], cuentas: [cuenta], ingresos: [],
      compromisos: [{ id: 'f1', tipo: 'fijo', descripcion: 'Netflix', monto: 38_900, frecuencia: 'Mensual', diaPago: hoy.getDate(), categoria: 'Suscripciones', activo: true, fechaCreacion: iso(hoy) }] });
    await page.goto('/#dash');
    const lista = page.locator('#panel-atencion-hoy');
    await expect(lista.locator('.ini-ahora__pagar')).toHaveText('Pagar $38.900', { timeout: 15_000 });
    await expect(lista.locator('.ini-enlace')).toHaveAttribute('href', '#agenda');
    await expect(lista.locator('.ini-al-dia')).toHaveCount(0);
  });
});

test.describe('Lo esencial en la fila (SIT.2, ADR 203)', () => {
  test.use({ viewport: { width: 393, height: 900 } });

  test('Día a día: dos renglones con la cuenta; la categoría no se escribe (SIT.2a, D2)', async ({ page }) => {
    test.skip((hoy.getDay() + 6) % 7 < 2, 'el gasto de hace dos días tiene que caer en esta semana');
    await sembrar(page, ESCENARIO_LARGO);
    await page.goto('/#gast');
    await page.waitForSelector('#sec-gast.active', { timeout: 15_000 });
    const alto = (id) => page.locator(`#lista-gastos .list-item--fila[data-id="${id}"]`).evaluate(e => e.getBoundingClientRect().height);
    expect(await alto('g1')).toBeLessThanOrEqual(66);
    expect(await alto('g5')).toBeLessThanOrEqual(104);
    // Tinto (Café) y Transporte público (Bus, taxi y apps): la ilustración dice la categoría.
    await expect(page.locator('#lista-gastos .list-item--fila[data-id="g2"] .fila__texto')).not.toContainText('Café');
    await expect(page.locator('#lista-gastos .list-item--fila[data-id="g3"] .fila__texto')).not.toContainText('Bus, taxi y apps');
  });

  test('"Pagar" dibuja 30 px y se toca en 44 (SIT.2a, D1)', async ({ page }) => {
    await sembrar(page, ESCENARIO_LARGO);
    await page.goto('/#fijos');
    const pagar = page.locator('.deuda-card--fila .porpagar-pagar').first();
    await expect(pagar).toBeVisible({ timeout: 15_000 });
    const caja = await pagar.boundingBox();
    expect(Math.round(caja.height)).toBe(30);
    // El toque 6 px por encima y por debajo del dibujo sigue cayendo en el botón.
    const toca = await page.evaluate(({ x, y1, y2 }) => [y1, y2].map(y => document.elementFromPoint(x, y)?.classList.contains('porpagar-pagar')),
      { x: caja.x + caja.width / 2, y1: caja.y - 6, y2: caja.y + caja.height + 6 });
    expect(toca).toEqual([true, true]);
  });
});

test.describe('Fijos, Deudas y la factura del fijo (SIT.2b, ADR 203 D5 a D7)', () => {
  test.use({ viewport: { width: 393, height: 900 } });

  test('la fila de un fijo con "Pagar" y nombre de un renglón mide hasta 66 px; el total de Deudas sin barra vacía', async ({ page }) => {
    await sembrar(page, ESCENARIO_LARGO);
    await page.goto('/#fijos');
    const sura = page.locator('.deuda-card--fila[data-id="f3"]');
    await expect(sura.locator('.porpagar-pagar')).toBeVisible({ timeout: 15_000 });
    expect(await sura.evaluate(e => e.getBoundingClientRect().height)).toBeLessThanOrEqual(66);
    await expect(sura).not.toContainText('pagos de');
    await expect(page.locator('.porpagar-grupo__pie .btn-dominio')).toHaveText(/^Pagar los \d+ por \$[\d.]+$/);
    await page.evaluate(() => { location.hash = '#deudas'; });
    await expect(page.locator('#compromisos-hero .hero-deudas')).toBeVisible({ timeout: 10_000 });
    await expect(page.locator('#compromisos-hero .hero-deudas__barra')).toHaveCount(0);
  });

  for (const ancho of ANCHOS) {
    test(`a ${ancho} px la factura del fijo dice el nombre entero y "cada mes" con la cifra`, async ({ page }) => {
      await page.setViewportSize({ width: ancho, height: 900 });
      await sembrar(page, ESCENARIO_LARGO);
      await page.goto('/#fijos');
      const epm = page.locator('.deuda-card--fila[data-id="f2"] .list-item__detalle');
      await expect(epm).toBeVisible({ timeout: 15_000 });
      await epm.click();
      const nombre = page.locator('#modal-detalle-fila[data-open] .ficha-fijo__nombre-t');
      await expect(nombre).toHaveText('Empresas Públicas de Medellín EPM');
      expect(await nombre.evaluate(e => getComputedStyle(e).textOverflow !== 'ellipsis' && e.scrollWidth <= e.clientWidth + 1)).toBe(true);
      await expect(page.locator('#modal-detalle-fila[data-open] .ficha-fijo__cab-sub')).toHaveText('Gasto fijo');
      await expect(page.locator('#modal-detalle-fila[data-open] .ficha-fijo__cada')).toHaveText('cada mes');
    });
  }
});

test.describe('Inicio y Tu plan: lo esencial (SIT.2c, ADR 203 D8 y D9)', () => {
  test.use({ viewport: { width: 393, height: 900 } });
  const fijoHoy = (id, descripcion, monto) => ({ id, tipo: 'fijo', descripcion, monto, frecuencia: 'Mensual', diaPago: hoy.getDate(), categoria: 'Suscripciones', activo: true, fechaCreacion: '2026-01-01' });
  const manana = new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate() + 1);

  test('lo que viene: el día en su recuadro, el nombre y la cifra enteros, y se toca en 44 o más (ADR 270 D3)', async ({ page }) => {
    await sembrar(page, ESCENARIO_LARGO);
    await page.goto('/#dash');
    const lista = page.locator('#panel-atencion-hoy');
    await expect(lista.locator('.ini-proximo').first()).toBeVisible({ timeout: 15_000 });
    const m = await lista.evaluate(el => [...el.querySelectorAll('.ini-proximo')].map(f => ({
      alto: f.getBoundingClientRect().height,
      cortado: [...f.querySelectorAll('.ini-nombre, .ini-cifra, .ini-dia')].some(x => x.scrollWidth > x.clientWidth + 1),
    })));
    for (const fila of m) {
      expect(fila.alto).toBeGreaterThanOrEqual(44);
      expect(fila.cortado).toBe(false);
    }
  });

  for (const raiz of ['16px', '20.8px']) {
    test(`con la raíz a ${raiz}, lo de mañana dice "Mañana" y su día cabe en el recuadro`, async ({ page }) => {
      test.skip(manana.getMonth() !== hoy.getMonth(), 'mañana tiene que caer en este mes');
      await page.addInitScript((tam) => {
        document.addEventListener('DOMContentLoaded', () => { document.documentElement.style.fontSize = tam; });
      }, raiz);
      await sembrar(page, { ...ESCENARIO_LARGO, ingresos: [],
        compromisos: [{ id: 'f9', tipo: 'fijo', descripcion: 'Servicio de internet', monto: 139_900, frecuencia: 'Mensual', diaPago: manana.getDate(), categoria: 'Servicios públicos', activo: true, fechaCreacion: iso(hoy) }] });
      await page.goto('/#dash');
      const fila = page.locator('#panel-atencion-hoy .ini-proximo');
      await expect(fila.locator('.ini-proximo__cuando')).toHaveText('Mañana', { timeout: 15_000 });
      const dia = fila.locator('.ini-dia');
      await expect(dia.locator('b')).toHaveText(String(manana.getDate()));
      expect(await dia.evaluate(t => [...t.children].every(i => {
        const [r, c] = [t.getBoundingClientRect(), i.getBoundingClientRect()];
        return c.left >= r.left - 0.5 && c.right <= r.right + 0.5;
      }))).toBe(true);
    });
  }

  test('con cinco pagos para hoy: tres a la vista y "Ver y pagar los 5"', async ({ page }) => {
    const nuevo = (...datos) => ({ ...fijoHoy(...datos), fechaCreacion: iso(hoy) });
    await sembrar(page, { ...ESCENARIO_LARGO, compromisos: [
      nuevo('a', 'Netflix', 38_900), nuevo('b', 'Spotify', 16_900), nuevo('c', 'Gimnasio Bodytech', 129_900),
      nuevo('d', 'Plan Claro Hogar internet y TV', 139_900), nuevo('e', 'Administración conjunto residencial', 320_000),
    ] });
    await page.goto('/#dash');
    const lista = page.locator('#panel-atencion-hoy');
    const todos = lista.locator('[data-action="inicio-pagar-lote"]');
    await expect(todos).toHaveText('Ver y pagar los 5', { timeout: 15_000 });
    await expect(lista.locator('.ini-ahora')).toHaveCount(3);
    await todos.click();
    await expect(page.locator('#modal-pago-lote-body input[type="checkbox"]')).toHaveCount(5);
  });

  test('Tu plan sin datos: una fila que dice cuándo se llena; escritorio sigue con sus tres grupos (D9)', async ({ page }) => {
    await sembrar(page, { ...ESCENARIO_LARGO, gastos: [], compromisos: [] });
    await page.goto('/#presupuesto');
    const plan = page.locator('#sec-presupuesto .plan-franja');
    await expect(plan.locator('.plan-franja__vacio')).toHaveText('Se llena cuando registres gastos: estilo de vida, necesidades y ahorro.', { timeout: 15_000 });
    await expect(plan.locator('.plan-franja__fila')).toHaveCount(0);
    await expect(plan.locator('.plan-franja__link')).toBeVisible();
    expect(await plan.evaluate(e => e.getBoundingClientRect().height)).toBeLessThanOrEqual(110);
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.reload();
    await page.waitForSelector('#sec-presupuesto.active', { timeout: 15_000 });
    await expect(page.locator('#sec-presupuesto .plan-franja .plan-franja__fila')).toHaveCount(3, { timeout: 10_000 });
    await expect(page.locator('#sec-presupuesto .plan-franja__vacio')).toHaveCount(0);
  });
});

test.describe('Movimientos con la fila de Día a día (MOV.5, ADR 204)', () => {
  test.use({ viewport: { width: 393, height: 900 } });

  test('cada fila dice qué fue, cuánto, qué es y de qué cuenta salió; sin " · " y a lo más 3 renglones', async ({ page }) => {
    await sembrar(page, estadoMovimientos());
    await page.goto('/#movimientos');
    const lista = page.locator('#lista-movimientos');
    await expect(lista.locator('.mov-fila.list-item--fila').first()).toBeVisible({ timeout: 15_000 });
    const filas = await lista.evaluate(el => [...el.querySelectorAll('.mov-fila')].map(f => ({
      id: f.dataset.id,
      alto: Math.round(f.getBoundingClientRect().height),
      tipo: f.querySelector('.mov-fila__tipo')?.textContent ?? '',
      cuenta: f.querySelector('.fila__cuenta-t')?.textContent ?? '',
      meta: Boolean(f.querySelector('.list-item__meta')),
    })));
    const de = (id) => filas.find(f => f.id === id);
    // Un gasto del día a día: dos renglones, como en Día a día.
    expect(de('g1')).toMatchObject({ tipo: '', cuenta: 'Nequi', meta: false });
    expect(de('g1').alto).toBeLessThanOrEqual(66);
    // Lo demás dice qué es en su renglón, sin la categoría.
    expect(de('ms0')).toMatchObject({ tipo: 'Gasto fijo', cuenta: 'Bancolombia Ahorros' });
    expect(de('i1')).toMatchObject({ tipo: 'Ingreso', cuenta: 'Bancolombia Ahorros' });
    expect(de('tr1')).toMatchObject({ tipo: 'Transferencia, 4x1000 $800', cuenta: '' });
    for (const f of filas) expect(f.alto, f.id).toBeLessThanOrEqual(88);
    await expect(lista).not.toContainText(' · ');
  });

  test('la hoja de un ingreso sigue diciendo qué es y la cuenta', async ({ page }) => {
    await sembrar(page, estadoMovimientos());
    await page.goto('/#movimientos');
    const quincena = page.locator('#lista-movimientos .mov-fila[data-id="i1"] .list-item__detalle');
    await expect(quincena).toBeVisible({ timeout: 15_000 });
    await quincena.click();
    const hoja = page.locator('#modal-detalle-fila');
    await expect(hoja).toHaveAttribute('data-open', '');
    await expect(hoja.locator('.detalle-fila__titulo')).toHaveText('Quincena');
    await expect(hoja.locator('.detalle-fila__sub')).toHaveText('Ingreso');
    await expect(hoja.locator('.detalle-fila__monto')).toHaveText('+$2.150.000');
    await expect(hoja.locator('.detalle-fila__notas li')).toHaveText(['Bancolombia Ahorros']);
  });

  test('en escritorio la fila v2 de MOV.4 no cambia', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await sembrar(page, estadoMovimientos());
    await page.goto('/#movimientos');
    const ms0 = page.locator('#lista-movimientos .mov-fila[data-id="ms0"]');
    await expect(ms0).toBeVisible({ timeout: 15_000 });
    await expect(ms0).not.toHaveClass(/list-item--fila/);
    await expect(ms0.locator('.list-item__subtitle')).toHaveText('Gasto fijo · Suscripciones');
    await expect(ms0.locator('.mov-fila__cuenta')).toHaveText('Bancolombia');
  });
});
