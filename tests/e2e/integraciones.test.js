/**
 * INT.1 y REC.2 (ADR 223): la única puerta a internet y los gastos
 * recurrentes por concepto. Frankfurter se simula con `page.route` y se
 * cuentan sus pedidos: los tests no dependen de la red.
 * - Ajustes, "Valores al día" (IND.1, ADR 224): el dólar de hoy con su
 *   fecha y el interruptor que apaga toda consulta.
 * - Apagado, abrir la app no pide ninguna tasa y el fijo queda como estaba;
 *   encendido, la tasa llega y el fijo se pone al día.
 * - Día a día nombra el gasto que se repite por su concepto y un gasto
 *   ocasional del mismo valor no lo esconde.
 * - Inflación y usura (IND.2, ADR 225): Ajustes las muestra con su
 *   fuente y una deuda con entidad sobre la usura vigente avisa en ámbar.
 */
import { test, expect } from '@playwright/test';
import { sembrar, estadoBase, leerEstado } from './helpers/estado.js';

const CREADA = '2025-01-01T00:00:00.000Z';
const CUENTA = { id: 'c1', nombre: 'Nequi', banco: 'Nequi', tipo: 'Nequi', saldo: 3_000_000, activa: true, fechaCreacion: CREADA };
const SPOTIFY = {
  id: 'f1', tipo: 'fijo', descripcion: 'Spotify', categoria: 'Streaming', monto: 43_960,
  moneda: 'EUR', montoOriginal: 10.99, tasaCambio: 4_000, tasaFecha: '2026-11-01', tasaFuente: 'frankfurter', tasaIndirecta: false,
  frecuencia: 'Mensual', diaPago: 18, activo: true, fechaCreacion: '2026-11-01T12:00:00.000Z', debitoAutomatico: false, cuentaDebitoId: null,
};

/** Frankfurter simulado (EUR a 4.500) que cuenta los pedidos. */
async function simularTasas(page) {
  const pedidos = [];
  await page.route('https://api.frankfurter.dev/**', (route) => {
    pedidos.push(route.request().url());
    const url = new URL(route.request().url());
    if (url.searchParams.get('base') === 'USD' && url.searchParams.get('providers') === 'BANREP') {
      return route.fulfill({ json: [{ date: '2026-11-18', base: 'USD', quote: 'COP', rate: 3_812.5 }] });
    }
    if (url.searchParams.get('base') === 'EUR' && url.searchParams.get('quotes') === 'COP') {
      return route.fulfill({ json: [{ date: '2026-11-18', base: 'EUR', quote: 'COP', rate: 4_500 }] });
    }
    return route.fulfill({ status: 422, json: { status: 422 } });
  });
  return pedidos;
}

test.describe('INT.1: los servicios externos', () => {
  test.beforeEach(async ({ page }) => {
    await page.clock.setFixedTime(new Date('2026-11-18T10:00:00'));
  });

  test('Ajustes: "Valores al día" muestra el dólar de hoy y se apaga', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    const pedidos = await simularTasas(page);
    await sembrar(page, estadoBase({ cuentas: [CUENTA], config: { ultimaVersionVista: 9999 } }));
    await page.goto('/#config');
    await expect.poll(async () => (await leerEstado(page)).config.cotizaciones?.tasas?.USD?.tasa).toBe(3_812.5);
    expect(pedidos.filter(u => u.includes('providers=BANREP'))).toHaveLength(1);
    await page.goto('/#dash');
    await page.goto('/#config');
    const valores = page.locator('.config-section--tasas .config-info--valores');
    await expect(valores).toContainText('Dólar hoy');
    await expect(valores).toContainText('$3.812,50');
    await expect(valores).toContainText('TRM del');
    const interruptor = page.locator('#toggle-servicios-externos');
    await expect(interruptor).toBeChecked();
    await expect(page.locator('.config-section--tasas .form-hint')).toContainText('nunca tus valores');
    await page.locator('label[for="toggle-servicios-externos"]').click();
    await expect.poll(async () => (await leerEstado(page)).config.serviciosExternos).toBe(false);
    await expect(page.locator('.config-section--tasas .form-hint')).toContainText('no se conecta a ningún servicio');
  });

  test('teléfono: la fila "Valores al día" dice su estado y se abre con el interruptor', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await sembrar(page, estadoBase({ cuentas: [CUENTA], config: { ultimaVersionVista: 9999, serviciosExternos: false } }));
    await page.goto('/#config');
    const fila = page.locator('[data-action="config-fila"][data-fila="tasas"]');
    await expect(fila.locator('.config-fila__estado')).toHaveText('Consultas apagadas');
    await fila.click();
    await expect(page.locator('#toggle-servicios-externos')).not.toBeChecked();
    await page.locator('label[for="toggle-servicios-externos"]').click();
    await expect.poll(async () => (await leerEstado(page)).config.serviciosExternos).toBe(true);
    await expect(page.locator('[data-action="config-fila"][data-fila="tasas"] .config-fila__estado')).not.toHaveText('Consultas apagadas');
  });

  test('apagado: abrir la app no pide tasas y el fijo queda con la suya', async ({ page }) => {
    const pedidos = await simularTasas(page);
    await sembrar(page, estadoBase({ cuentas: [CUENTA], compromisos: [SPOTIFY], config: { ultimaVersionVista: 9999, serviciosExternos: false } }));
    await page.goto('/#fijos');
    await page.waitForSelector('#sec-compromisos.active', { timeout: 10_000 });
    await page.waitForTimeout(800);
    expect(pedidos).toEqual([]);
    expect((await leerEstado(page)).compromisos[0]).toMatchObject({ tasaCambio: 4_000, monto: 43_960 });
  });

  test('encendido: la tasa llega una vez y el fijo se pone al día', async ({ page }) => {
    const pedidos = await simularTasas(page);
    await sembrar(page, estadoBase({ cuentas: [CUENTA], compromisos: [SPOTIFY], config: { ultimaVersionVista: 9999 } }));
    await page.goto('/#fijos');
    await page.waitForSelector('#sec-compromisos.active', { timeout: 10_000 });
    await expect.poll(async () => (await leerEstado(page)).compromisos[0].tasaCambio).toBe(4_500);
    expect(pedidos.filter(u => u.includes('base=EUR&quotes=COP'))).toHaveLength(1);
    const estado = await leerEstado(page);
    expect(estado.compromisos[0].monto).toBe(49_455);
    expect(estado.config.cotizaciones.historial.EUR).toEqual([['2026-11-18', 4_500, 'frankfurter', 0]]);
  });
});

test.describe('REC.2: el gasto que se repite, por su concepto', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true });

  test('nombra el concepto y un gasto ocasional del mismo valor no lo esconde', async ({ page }) => {
    await page.clock.setFixedTime(new Date('2026-12-16T10:00:00'));
    const g = (id, fecha, descripcion) => ({ id, categoria: 'Entretenimiento', monto: 45_000, fecha, cuentaId: 'c1', descripcion });
    await sembrar(page, estadoBase({
      cuentas: [CUENTA],
      gastos: [g('g1', '2026-09-12', 'Netflix'), g('g2', '2026-10-12', 'Netflix'), g('g3', '2026-10-25', 'Cine'), g('g4', '2026-11-12', 'Netflix'), g('g5', '2026-12-12', 'Netflix')],
      config: { ultimaVersionVista: 9999 },
    }));
    await page.goto('/#gast');
    await expect(page.locator('#sec-gast.active')).toBeVisible({ timeout: 10_000 });
    const sug = page.locator('.gastos-recurrente');
    await expect(sug.locator('.sugerencia__texto')).toHaveText('Pagas $45.000 en Netflix cada mes: ya van 4 veces. Si lo agregas a tus fijos, Finko te lo recuerda.');
    await sug.locator('[data-action="gastos-recurrente-agregar"]').click();
    const form = page.locator('#modal-gasto-fijo[data-open] #form-gasto-fijo');
    await expect(form).toBeVisible();
    await expect(form.locator('[name="descripcion"]')).toHaveValue('Netflix');
    await expect.poll(async () => (await leerEstado(page)).config.recurrentesDescartados).toEqual(['Entretenimiento||c:netflix|Mensual']);
  });
});

test.describe('IND.1: el salario mínimo se pone al día solo', () => {
  test('un salario mínimo con el valor de 2025 pasa al de 2026 y lo avisa', async ({ page }) => {
    await page.clock.setFixedTime(new Date('2026-02-03T10:00:00'));
    const salario = { id: 'i1', descripcion: 'Salario', categoria: 'Salario mínimo', monto: 1_462_000, frecuencia: 'Mensual', diaPago: 30, activo: true, creditoAutomatico: false, fechaCreacion: CREADA };
    const otro = { ...salario, id: 'i2', descripcion: 'Arriendo que cobro', categoria: 'Arriendo', monto: 1_462_000 };
    await sembrar(page, estadoBase({ cuentas: [CUENTA], ingresos: [salario, otro], config: { ultimaVersionVista: 9999, serviciosExternos: false } }));
    await page.goto('/#tesoreria');
    await expect.poll(async () => (await leerEstado(page)).ingresos.map(i => i.monto)).toEqual([2_000_000, 1_462_000]);
    await expect(page.locator('.fk-toast').first()).toContainText('Tu salario mínimo ya tiene el valor de 2026');
  });
});

test.describe('IND.2: inflación y tasa de usura', () => {
  const INDICADORES = {
    inflacion: { valor: 0.0531, periodo: '2026-10', fuente: 'DANE', consultada: '2026-11-18T08:00:00.000Z' },
    usura: { valor: 0.2502, desde: '2026-11-01', hasta: '2026-11-30', fuente: 'SFC', consultada: '2026-11-18T08:00:00.000Z' },
  };

  test.beforeEach(async ({ page }) => {
    await page.clock.setFixedTime(new Date('2026-11-18T10:00:00'));
  });

  test('Ajustes: la inflación del mes y la usura vigente, con su fuente', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await sembrar(page, estadoBase({ cuentas: [CUENTA], config: { ultimaVersionVista: 9999, serviciosExternos: false, indicadores: INDICADORES } }));
    await page.goto('/#config');
    const valores = page.locator('.config-section--tasas .config-info--valores');
    await expect(valores).toContainText('Inflación anual');
    await expect(valores).toContainText('5,31 %');
    await expect(valores).toContainText('IPC a octubre de 2026, DANE');
    await expect(valores).toContainText('Tasa de usura');
    await expect(valores).toContainText('25,02 % E.A.');
    await expect(valores).toContainText('Vigente en noviembre de 2026');
  });

  test('IND.2b: la usura llega sola de datos.gov.co y Ajustes la muestra', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await simularTasas(page);
    const pedidos = [];
    await page.route('https://www.datos.gov.co/**', (route) => {
      // TRM.1: la TRM también sale de datos.gov.co; acá solo cuenta la usura.
      if (route.request().url().includes('/32sa-8pi3.json')) return route.fulfill({ json: [], headers: { 'Access-Control-Allow-Origin': '*' } });
      pedidos.push(route.request().url());
      return route.fulfill({
        json: [{ resolucion: '1707', fecha_resolucion: '2026-10-30T00:00:00.000', vigencia_desde: '2026-11-01T00:00:00.000', vigencia_hasta: '2026-11-30T00:00:00.000', interes_bancario_corriente: '18.89%', modalidad: 'CONSUMO Y ORDINARIO' }],
        headers: { 'Access-Control-Allow-Origin': '*' },
      });
    });
    await sembrar(page, estadoBase({ cuentas: [CUENTA], config: { ultimaVersionVista: 9999 } }));
    await page.goto('/#config');
    await expect.poll(async () => (await leerEstado(page)).config.indicadores?.usura?.valor).toBe(0.2834);
    expect(pedidos).toHaveLength(1);
    expect(pedidos[0]).toContain('/resource/pare-7x5i.json');
    await page.goto('/#dash');
    await page.goto('/#config');
    const valores = page.locator('.config-section--tasas .config-info--valores');
    await expect(valores).toContainText('28,34 % E.A.');
    await expect(valores).toContainText('Vigente en noviembre de 2026, Superintendencia Financiera');
  });

  test('TRM.1: el dólar de hoy es la TRM vigente de datos.gov.co, con su vigencia', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await simularTasas(page);
    const hoy = await page.evaluate(() => new Date().toLocaleDateString('en-CA'));
    const trm = [];
    await page.route('https://www.datos.gov.co/**', (route) => {
      const url = decodeURIComponent(route.request().url());
      if (!url.includes('/32sa-8pi3.json')) return route.fulfill({ json: [], headers: { 'Access-Control-Allow-Origin': '*' } });
      trm.push(url);
      return route.fulfill({
        json: [{ valor: '3445.69', unidad: 'COP', vigenciadesde: `${hoy}T00:00:00.000`, vigenciahasta: `${hoy}T00:00:00.000` }],
        headers: { 'Access-Control-Allow-Origin': '*' },
      });
    });
    await sembrar(page, estadoBase({ cuentas: [CUENTA], config: { ultimaVersionVista: 9999 } }));
    await page.goto('/#config');
    await expect.poll(async () => (await leerEstado(page)).config.cotizaciones?.tasas?.USD?.tasa).toBe(3445.69);
    expect(trm[0]).toContain(`vigenciadesde <= '${hoy}T00:00:00'`);
    await page.goto('/#dash');
    await page.goto('/#config');
    await expect(page.locator('.config-section--tasas .config-info--valores')).toContainText('$3.445,69');
  });

  test('TRM.1: con Ajustes abierto, el dólar nuevo se pinta sin recargar', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await simularTasas(page);
    const hoy = await page.evaluate(() => new Date().toLocaleDateString('en-CA'));
    await page.route('https://www.datos.gov.co/**', (route) => {
      const url = decodeURIComponent(route.request().url());
      const json = url.includes('/32sa-8pi3.json') ? [{ valor: '3445.69', unidad: 'COP', vigenciadesde: `${hoy}T00:00:00.000`, vigenciahasta: `${hoy}T00:00:00.000` }] : [];
      return route.fulfill({ json, headers: { 'Access-Control-Allow-Origin': '*' } });
    });
    // La de antes de ayer, pedida hace dos días: toca pedir la de hoy.
    const viejo = { tasa: 3459.43, fecha: '2026-01-02', hasta: '2026-01-02', fuente: 'BANREP', indirecta: false, consultada: '2026-01-02T12:00:00.000Z' };
    await sembrar(page, estadoBase({ cuentas: [CUENTA], config: { ultimaVersionVista: 9999, cotizaciones: { tasas: { USD: viejo } } } }));
    await page.goto('/#config');
    const fila = page.locator('.config-fila__boton[data-fila="tasas"] .config-fila__estado');
    await expect(fila).toHaveText('Dólar $3.445,69');
  });

  test('una deuda con entidad sobre la usura vigente avisa en ámbar y se guarda igual', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await sembrar(page, estadoBase({ cuentas: [CUENTA], config: { ultimaVersionVista: 9999, serviciosExternos: false, indicadores: INDICADORES } }));
    await page.goto('/#compromisos');
    await page.waitForSelector('#sec-compromisos.active', { timeout: 10_000 });
    await page.evaluate(() => { const b = document.createElement('button'); b.dataset.action = 'nuevo-compromiso'; document.body.appendChild(b); b.click(); b.remove(); });
    const form = page.locator('#form-compromiso');
    await form.locator('[data-tipo="deuda-entidad"]').click();
    await form.locator('.deuda-entidad__op', { hasText: 'Bancolombia' }).click();
    await form.locator('.papel-teclado .chip-cat', { hasText: 'Libre inversión' }).click();
    for (const t of ['1', '000', '000']) await form.locator(`[data-pregunta-on] [data-tecla="${t}"]`).click();
    await form.locator('[data-preguntas-seguir]').click();
    for (const t of ['1', '0', '0', '000']) await form.locator(`[data-pregunta-on] [data-tecla="${t}"]`).click();
    await form.locator('[data-preguntas-seguir]').click();
    await form.locator('[data-pregunta-on] [data-dia="10"]').click();
    await expect(form).toHaveAttribute('data-pregunta-actual', 'resumen');
    await form.locator('.papel__mas', { hasText: 'Tasa de interés' }).click();
    await form.locator('#comp-tasa').fill('24');
    await expect(form.locator('#comp-tasa-aviso')).toBeHidden();
    await form.locator('#comp-tasa').fill('30');
    await expect(form.locator('#comp-tasa-aviso')).toContainText('supera la tasa de usura vigente (25,02 %)');
    await form.locator('[data-preguntas-seguir]').click();
    await form.locator('button[type="submit"]').click();
    const dialogo = page.locator('body > .modal-overlay[data-open]:not([id])');
    if (await dialogo.count()) await dialogo.locator('[data-role="confirmar"]').click();
    await expect.poll(async () => (await leerEstado(page)).compromisos?.at(-1)?.tasa).toBe(0.3);
  });
});
