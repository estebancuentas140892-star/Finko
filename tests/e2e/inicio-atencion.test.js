/**
 * inicio-atencion.test.js - Inicio como centro de atención rápida
 * (INI.1, ADR 149).
 *
 * Cubre en el navegador:
 * - Lo que pide una decisión y lo que solo conviene saber van en los grupos
 *   del teléfono (ADR 309); Novedades y Por completar, en el computador.
 * - D3: desde Inicio se abre el gasto sin nombre y se contesta la pregunta de
 *   gusto o necesidad; al resolverse, la fila se va.
 * - Sin nada por completar ni novedades, no hay tarjetas vacías.
 * - Escritorio: los dos bloques van lado a lado; con uno solo, ocupa la fila.
 *
 * Reloj fijo: los 30 días de un gasto sin nombre y los 7 de una meta
 * alcanzada dependen de la fecha.
 */

import { test, expect } from '@playwright/test';
import { sembrar, estadoBase } from './helpers/estado.js';
import { cosa, ficha, verTodos } from './helpers/inicio.js';

const HOY = new Date('2026-11-16T10:00:00');
// GAS.9c (ADR 183 D3): sin pagos, lo que vence desde la creación está vencido;
// los fijos nacen el día 1 del mes del escenario.
const FIJO_CREADO = '2026-11-01T15:00:00.000Z';

const CUENTA = { id: 'c1', nombre: 'Nequi', banco: 'Nequi', tipo: 'Nequi', saldo: 3_000_000, activa: true, fechaCreacion: '2025-01-01T00:00:00.000Z' };

/** Un arriendo vencido, un colegio en dos días, un límite pasado, dos gastos en
 *  Otros sin nombre, tres domicilios sin contestar y una meta alcanzada hace dos días. */
function completo() {
  return estadoBase({
    config: { nivel: 'intermedio' },
    perfil: { nombre: 'Laura', smmlv: 1750905 },
    cuentas: [CUENTA],
    compromisos: [
      { id: 'k1', descripcion: 'Arriendo', tipo: 'fijo', categoria: 'Vivienda', monto: 1_350_000, frecuencia: 'Mensual', diaPago: 13, activo: true, fechaCreacion: FIJO_CREADO },
      { id: 'k2', descripcion: 'Colegio', tipo: 'fijo', categoria: 'Educación', monto: 682_016, frecuencia: 'Mensual', diaPago: 18, activo: true, fechaCreacion: FIJO_CREADO },
    ],
    presupuestos: [{ id: 'p1', categoria: 'Restaurantes', montoMensual: 100_000, activo: true, fechaCreacion: '2025-01-01T00:00:00.000Z' }],
    gastos: [
      { id: 'g1', monto: 18_000, categoria: 'Otros', fecha: '2026-11-16', cuentaId: 'c1' },
      { id: 'g2', monto: 9_000, categoria: 'Otros', fecha: '2026-11-14', cuentaId: 'c1' },
      { id: 'd1', monto: 15_000, categoria: 'Restaurantes', subcategoriaId: 'rest-domicilio', fecha: '2026-11-15', cuentaId: 'c1' },
      { id: 'd2', monto: 16_000, categoria: 'Restaurantes', subcategoriaId: 'rest-domicilio', fecha: '2026-11-13', cuentaId: 'c1' },
      { id: 'd3', monto: 14_000, categoria: 'Restaurantes', subcategoriaId: 'rest-domicilio', fecha: '2026-11-11', cuentaId: 'c1' },
      { id: 'r1', monto: 90_000, categoria: 'Restaurantes', fecha: '2026-11-12', cuentaId: 'c1' },
    ],
    metas: [{
      id: 'm1', nombre: 'Moto', montoObjetivo: 2_000_000, montoActual: 2_000_000, completada: true,
      fechaCreacion: '2026-01-01T00:00:00.000Z',
      aportes: [{ id: 'a1', fecha: '2026-11-14', monto: 2_000_000, cuentaId: 'c1' }],
    }],
  });
}

async function abrir(page, estado = completo()) {
  await page.clock.setFixedTime(HOY);
  await sembrar(page, estado);
  await page.goto('/#dash');
  await page.waitForSelector('#sec-dash.active', { timeout: 10_000 });
}

test.describe('INI.1 - Inicio en el teléfono (ADR 149)', () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test('debajo del dinero solo van los grupos (ADR 309, ADR 304)', async ({ page }) => {
    await abrir(page);
    for (const id of ['#panel-novedades', '#panel-por-completar']) await expect(page.locator(id)).toBeHidden();
    const tops = await page.evaluate(() => ['#saldo-partes', '#panel-atencion-hoy']
      .map(s => document.querySelector(s).getBoundingClientRect().top));
    expect(tops[0]).toBeLessThan(tops[1]);
    const sobra = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(sobra).toBe(0);
  });

  test('el límite pasado y la meta alcanzada están en Consejos', async ({ page }) => {
    await abrir(page);
    await expect(page.locator('#panel-atencion-hoy .gru-cosa__que')).toHaveText('Arriendo');
    await ficha(page, 'consejos').click();
    const limite = cosa(page, 'limite:');
    await expect(limite).toContainText('Restaurantes pasó su límite por $35.000');
    await expect(limite).toContainText('Llevas $135.000 de $100.000');
    const hoja = await verTodos(page, 'consejos');
    await expect(hoja.locator('.res-fila', { hasText: 'Completaste tu meta: Moto' }).locator('a')).toHaveAttribute('href', '#metas');
  });

  test('"Completar" abre el gasto sin nombre y, con nota, la fila pasa al siguiente (D3)', async ({ page }) => {
    await abrir(page);
    const hoja = await verTodos(page, 'pendientes');
    await expect(hoja).toContainText('2 gastos no dicen en qué fueron');
    await hoja.locator('[data-action="editar-gasto"]').click();
    await expect(page.locator('#modal-resolver[data-open]')).toHaveCount(0);
    await expect(page.locator('#modal-gasto')).toHaveAttribute('data-open', '');
    // El campo de la nota vive en otra etapa de la hoja: se llena directo.
    await page.locator('#modal-gasto [name="nota"]').evaluate((el) => {
      el.value = 'Regalo';
      el.dispatchEvent(new Event('input', { bubbles: true }));
    });
    await page.locator('#modal-gasto [type="submit"]').evaluate(b => b.click());
    await expect(page.locator('#modal-gasto')).not.toHaveAttribute('data-open', '');
    await expect(await verTodos(page, 'pendientes')).toContainText('Un gasto no dice en qué fue');
  });

  test('la pregunta de gusto o necesidad se contesta desde Inicio y se va (D3)', async ({ page }) => {
    await abrir(page);
    const hoja = await verTodos(page, 'consejos');
    await expect(hoja).toContainText('Domicilio va 3 veces este mes. ¿Fue una necesidad o un deseo?');
    await hoja.locator('[data-respuesta="necesidad"]').click();
    await expect(hoja).toHaveCount(0);
    const otra = await verTodos(page, 'consejos');
    await expect(otra).toContainText('Restaurantes pasó su límite');
    await expect(otra).not.toContainText('Domicilio');
  });

  test('en los tres niveles no hay gastos del mes ni indicadores; lo que se sale, en Consejos (ADR 287, ADR 309)', async ({ page }) => {
    const estado = completo();
    estado.gastos = [...(estado.gastos ?? []), { id: 'tope', categoria: 'Ropa', descripcion: 'Tenis', monto: 85000, fecha: '2026-11-15', cuentaId: CUENTA.id, necesidad: 'necesidad' }];
    estado.presupuestos = [{ id: 'pr', categoria: 'Ropa', montoMensual: 100_000, activo: true, fechaCreacion: '2025-01-01T00:00:00.000Z' }];
    for (const nivel of ['principiante', 'intermedio', 'avanzado']) {
      await abrir(page, { ...estado, config: { ...estado.config, nivel } });
      await ficha(page, 'consejos').click();
      await expect(cosa(page, 'limite-alerta:')).toContainText('Ropa está cerca de su límite');
      await expect(page.locator('#sec-dash')).not.toContainText(/Gastos del mes|Tu patrimonio|Indicadores|Saldo libre proyectado/);
      await expect(page.locator('#saldo-partes')).toBeVisible();
    }
  });

  test('sin nada por completar ni novedades, no hay tarjetas vacías', async ({ page }) => {
    await abrir(page, estadoBase({ perfil: { nombre: 'Laura', smmlv: 1750905 }, cuentas: [CUENTA] }));
    // ADR 271 D5: con una cuenta y nada más, solo lo primero por anotar.
    await expect(page.locator('#panel-atencion-hoy')).toBeHidden();
    await expect(page.locator('#panel-primeros-pasos')).toBeVisible();
    await expect(page.locator('#panel-por-completar')).toBeHidden();
    await expect(page.locator('#panel-novedades')).toBeHidden();
    await expect(page.locator('.inicio-seguimiento')).toBeHidden();
  });
});

test.describe('INI.1 - Inicio en escritorio (ADR 149)', () => {
  test.use({ viewport: { width: 1280, height: 900 } });

  test('Por completar y Novedades van lado a lado; los avisos de siempre no las repiten', async ({ page }) => {
    await abrir(page);
    const completar = page.locator('#panel-por-completar');
    const novedades = page.locator('#panel-novedades');
    await expect(completar).toBeVisible();
    await expect(novedades).toBeVisible();
    // offsetTop/offsetLeft: la caja de layout, sin la animación de entrada
    // del bento (que desplaza cada celda con su propio retraso).
    const [a, b] = await page.evaluate(() => ['#panel-por-completar', '#panel-novedades']
      .map(s => { const e = document.querySelector(s); return { y: e.offsetTop, x: e.offsetLeft, w: e.offsetWidth }; }));
    expect(a.y).toBe(b.y);
    expect(b.x).toBeGreaterThanOrEqual(a.x + a.w);
    await expect(page.locator('#panel-limites')).toHaveCount(0);
    await expect(page.locator('#panel-avisos')).not.toContainText('Restaurantes');
  });

  test('con un solo bloque, ocupa la fila', async ({ page }) => {
    const estado = completo();
    estado.metas = [];
    estado.presupuestos = [];
    await abrir(page, estado);
    const completar = page.locator('#panel-por-completar');
    await expect(completar).toBeVisible();
    await expect(page.locator('#panel-novedades')).toBeHidden();
    const ancho = await page.evaluate(() => ({
      celda: document.querySelector('#panel-por-completar').getBoundingClientRect().width,
      fila: document.querySelector('.inicio-seguimiento .bento__group-cells').getBoundingClientRect().width,
    }));
    expect(Math.round(ancho.celda)).toBe(Math.round(ancho.fila));
  });
});

test('Urgente, Pendientes y Consejos van sobre el borde de la portada (ADR 333)', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await page.clock.setFixedTime(HOY);
  await sembrar(page, completo());
  await page.goto('/#dash');
  await expect(ficha(page, 'urgente')).toBeVisible();
  const medir = () => page.evaluate(() => {
    const cuadros = [...document.querySelectorAll('#panel-atencion-hoy .cuadro')].map(e => e.getBoundingClientRect());
    const portada = document.querySelector('.banda-inicio');
    return { sube: Math.round(portada.getBoundingClientRect().bottom - cuadros[0].top), libre: Math.round(cuadros[0].top - document.querySelector('#saldo-partes').getBoundingClientRect().bottom), altos: new Set(cuadros.map(r => Math.round(r.height))).size };
  });
  // Terminan la figura del dinero: a 5 px, como todas sus piezas (ADR 361).
  await expect.poll(async () => (await medir()).libre, 'cuando acaba la entrada').toBe(5);
  const encima = await medir();
  expect(encima.sube).toBeGreaterThan(20);
  expect(encima.altos).toBe(1);
});

test('de "Ver opciones" a los cuadros, la parte de arriba es una sola figura (ADR 361)', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await page.clock.setFixedTime(HOY);
  const datos = completo();
  await sembrar(page, { ...datos, cuentas: datos.cuentas.map(c => ({ ...c, saldo: 1000 })) });
  await page.goto('/#dash');
  await expect(page.locator('.ini-dice__boton')).toBeVisible();
  await expect(ficha(page, 'urgente')).toBeVisible();
  await page.evaluate(() => Promise.all(document.getAnimations().filter(a => a.effect.getComputedTiming().iterations !== Infinity).map(a => a.finished.catch(() => {}))));
  const m = await page.evaluate(() => {
    const piezas = ['.ini-dice__boton', '.ini-parte--total', '.ini-partes', '.gru-fichas'].map(q => document.querySelector(q).getBoundingClientRect());
    const puntas = el => { const s = getComputedStyle(el); return [s.borderTopLeftRadius, s.borderTopRightRadius, s.borderBottomRightRadius, s.borderBottomLeftRadius].map(parseFloat); };
    const cuadros = document.querySelectorAll('.gru-fichas > .cuadro');
    return {
      lados: piezas.every(r => Math.abs(r.left - piezas[0].left) < 1 && Math.abs(r.right - piezas[0].right) < 1),
      espacios: piezas.slice(1).map((r, i) => r.top - piezas[i].bottom),
      boton: puntas(document.querySelector('.ini-dice__boton')),
      total: puntas(document.querySelector('.ini-parte--total')),
      abajo: [puntas(cuadros[0])[3], puntas(cuadros[cuadros.length - 1])[2]],
      sobra: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    };
  });
  expect(m.lados).toBe(true);
  for (const espacio of m.espacios) expect(Math.abs(espacio - 5)).toBeLessThanOrEqual(1);
  expect(m.boton).toEqual([26, 26, 5, 5]);
  expect(m.total).toEqual([5, 5, 5, 5]);
  expect(m.abajo).toEqual([26, 26]);
  expect(m.sobra).toBe(0);
});
