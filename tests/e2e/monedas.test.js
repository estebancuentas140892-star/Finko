/**
 * MON.1 (ADR 222): gastos fijos en cualquier moneda, con la tasa de
 * referencia del día. Frankfurter se simula con `page.route`: los tests no
 * dependen de la red.
 * - Crear en el teléfono: "¿Te lo cobran en otra moneda?", elegir la moneda,
 *   escribir el valor y ver los pesos con la tasa del día.
 * - Sin conexión: se escribe la tasa a mano y se guarda igual.
 * - Pagar: "¿Cuánto te cobraron?" trae lo estimado y se corrige con lo real.
 * - Pagar varios: una tasa por moneda; el de pesos no cambia.
 * - Editar en escritorio: "Cambiar la tasa".
 */
import { test, expect } from '@playwright/test';
import { sembrar, estadoBase, leerEstado } from './helpers/estado.js';
import { abrirLote } from './helpers/lote.js';

const CREADA = '2025-01-01T00:00:00.000Z';
const CUENTA = { id: 'c1', nombre: 'Bancolombia Ahorros', banco: 'Bancolombia', tipo: 'Ahorros', saldo: 2_000_000, activa: true, fechaCreacion: CREADA };
const SPOTIFY = {
  id: 'f1', tipo: 'fijo', descripcion: 'Spotify', categoria: 'Streaming', monto: 43_960,
  moneda: 'EUR', montoOriginal: 10.99, tasaCambio: 4_000, tasaFecha: '2026-11-01', tasaFuente: 'frankfurter', tasaIndirecta: false,
  frecuencia: 'Mensual', diaPago: 18, activo: true, fechaCreacion: '2026-11-01T12:00:00.000Z', debitoAutomatico: false, cuentaDebitoId: null,
};
const ICLOUD = { ...SPOTIFY, id: 'f2', descripcion: 'iCloud', categoria: 'Suscripciones', moneda: 'USD', montoOriginal: 2.99, tasaCambio: 3_900, monto: 11_661 };
const AGUA = { ...SPOTIFY, id: 'f3', descripcion: 'Agua', categoria: 'Servicios', monto: 80_000, moneda: null, montoOriginal: null, tasaCambio: null, tasaFecha: null, tasaFuente: null, tasaIndirecta: null };

const TASAS = { USD: 4_000, EUR: 4_500, MXN: 200 };

/** Frankfurter simulado: la tasa de `TASAS` con fecha de hoy; o sin red. */
async function simularTasas(page, { sinRed = false } = {}) {
  await page.route('https://api.frankfurter.dev/**', (route) => {
    if (sinRed) return route.abort('internetdisconnected');
    const url = new URL(route.request().url());
    if (url.pathname.endsWith('/currencies')) {
      return route.fulfill({ json: Object.keys(TASAS).concat('COP').map(iso_code => ({ iso_code, type: 'currency' })) });
    }
    const base = url.searchParams.get('base');
    if (!(base in TASAS) || url.searchParams.get('quotes') !== 'COP') return route.fulfill({ status: 422, json: { status: 422 } });
    return route.fulfill({ json: [{ date: '2026-11-18', base, quote: 'COP', rate: TASAS[base] }] });
  });
}

const abrir = (page, accion, datos = {}) => page.evaluate(({ a, d }) => {
  const b = document.createElement('button');
  b.dataset.action = a;
  Object.assign(b.dataset, d);
  document.body.appendChild(b);
  b.click();
  b.remove();
}, { a: accion, d: datos });

/** En el teléfono, el `<select>` es el desplegable de Finko (con buscador). */
async function elegirMoneda(page, codigo) {
  await page.locator('#gfijo-moneda-finko').click();
  await page.locator(`#gfijo-moneda-mini [data-valor="${codigo}"]`).click();
}

const pagosDe = async (page, id) => (await leerEstado(page)).gastos.filter(g => g.compromisoId === id);

test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-11-18T10:00:00'));
});

test.describe('en el teléfono', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true });

  test('crear: elegir la moneda y ver los pesos con la tasa del día', async ({ page }) => {
    await simularTasas(page);
    await sembrar(page, estadoBase({ cuentas: [CUENTA], config: { ultimaVersionVista: 9999 } }));
    await page.goto('/#fijos');
    await page.waitForSelector('#sec-compromisos.active', { timeout: 10_000 });
    await abrir(page, 'nuevo-gasto-fijo');
    const form = page.locator('#form-gasto-fijo');
    await expect(form).toHaveAttribute('data-pregunta-actual', 'monto');
    await form.locator('[data-pregunta-on] [data-moneda="otra"]').click();
    await expect(form).toHaveAttribute('data-pregunta-actual', 'moneda');
    await elegirMoneda(page, 'EUR');
    await form.locator('[name="montoOriginal"]').fill('10,99');
    await expect(form.locator('#gfijo-otra-cuenta')).toHaveText('EUR 10,99 × $4.500 ≈ $49.455. Tasa del 18 de nov. Al pagarlo, escribes lo que de verdad te cobraron.');
    await expect(form.locator('[name="monto"]')).toHaveValue('49.455');
    await form.locator('[data-preguntas-seguir]:visible').click();
    await expect(form).toHaveAttribute('data-pregunta-actual', 'que');
    // "Es en pesos" vuelve a "¿Cuánto pagas?".
    await form.locator('[data-preguntas-volver]:visible').click();
    await form.locator('[data-pregunta-on] [data-moneda="COP"]').click();
    await expect(form).toHaveAttribute('data-pregunta-actual', 'monto');
    await expect(form.locator('[name="moneda"]')).toHaveValue('COP');
  });

  test('sin conexión ni tasa guardada: se escribe a mano y no bloquea', async ({ page }) => {
    await simularTasas(page, { sinRed: true });
    await sembrar(page, estadoBase({ cuentas: [CUENTA], config: { ultimaVersionVista: 9999 } }));
    await page.goto('/#fijos');
    await page.waitForSelector('#sec-compromisos.active', { timeout: 10_000 });
    await abrir(page, 'nuevo-gasto-fijo');
    const form = page.locator('#form-gasto-fijo');
    await form.locator('[data-pregunta-on] [data-moneda="otra"]').click();
    await elegirMoneda(page, 'MXN');
    await form.locator('[name="montoOriginal"]').fill('300');
    await expect(form.locator('#gfijo-otra-cuenta')).toHaveText('Sin conexión y sin una tasa guardada: escribe a cuánto está.');
    await expect(form.locator('#gfijo-tasa-grupo')).toBeVisible();
    await form.locator('[name="tasaCambio"]').fill('210,5');
    await expect(form.locator('[name="monto"]')).toHaveValue('63.150');
  });

  test('pagar: "¿Cuánto te cobraron?" trae lo estimado; el pago guarda lo real aparte', async ({ page }) => {
    await simularTasas(page);
    await sembrar(page, estadoBase({ cuentas: [CUENTA, { ...CUENTA, id: 'c2', nombre: 'Nequi', banco: 'Nequi', tipo: 'Nequi' }], compromisos: [SPOTIFY], config: { ultimaVersionVista: 9999 } }));
    await page.goto('/#compromisos');
    await page.waitForSelector('#sec-compromisos.active', { timeout: 10_000 });
    await abrir(page, 'agenda-marcar-pagado-fijo', { id: 'f1' });
    const hoja = page.locator('.cobro-moneda');
    await expect(hoja.locator('#cobro-moneda-titulo')).toHaveText('¿Cuánto te cobraron?');
    await expect(hoja.locator('#cobro-tasa-EUR')).toHaveValue('4.500');
    await expect(hoja.locator('#cobro-tasa-EUR-fuente')).toHaveText('Tasa del 18 de nov');
    await expect(hoja.locator('#cobro-real-0')).toHaveValue('49.455');
    await hoja.locator('#cobro-real-0').fill('50.120');
    await hoja.locator('[data-role="confirmar"]').click();
    const pago = page.locator('.modal--pago-papel');
    await expect(pago.locator('[data-role="confirmar"]')).toHaveText('Pagar $50.120');
    await pago.locator('[data-role="confirmar"]').click();
    await expect.poll(async () => (await pagosDe(page, 'f1')).length).toBe(1);
    expect((await pagosDe(page, 'f1'))[0]).toMatchObject({
      monto: 50_120, montoEstimado: 49_455, moneda: 'EUR', montoOriginal: 10.99,
      tasaCambio: 4_500, tasaFecha: '2026-11-18', periodo: '2026-11-18',
    });
    expect((await leerEstado(page)).compromisos[0]).toMatchObject({ tasaCambio: 4_500, monto: 49_455, montoOriginal: 10.99 });
  });

  test('pagar varios: una tasa por moneda; el de pesos no cambia', async ({ page }) => {
    await simularTasas(page);
    await sembrar(page, estadoBase({ cuentas: [CUENTA], compromisos: [SPOTIFY, ICLOUD, AGUA], config: { ultimaVersionVista: 9999 } }));
    await page.goto('/');
    await page.waitForSelector('#sec-dash.active');
    await abrirLote(page);
    const lote = page.locator('#modal-pago-lote');
    await expect(lote).toHaveAttribute('data-open', '');
    await expect(lote.locator('.lote-row__check:checked')).toHaveCount(3);
    await lote.locator('[data-action="compromisos-confirmar-lote"]').click();
    const hoja = page.locator('.cobro-moneda');
    await expect(hoja.locator('#cobro-tasa-EUR')).toHaveValue('4.500');
    await expect(hoja.locator('#cobro-tasa-USD')).toHaveValue('4.000');
    await expect(hoja.locator('#cobro-tasa-USD-fuente')).toHaveText('TRM del 18 de nov');
    await expect(hoja.locator('.cobro-moneda__fila')).toHaveCount(2);
    await hoja.locator('[data-role="confirmar"]').click();
    await expect.poll(async () => (await leerEstado(page)).gastos.length).toBe(3);
    const { gastos } = await leerEstado(page);
    const de = (id) => gastos.find(g => g.compromisoId === id);
    expect(de('f1')).toMatchObject({ monto: 49_455, moneda: 'EUR', tasaCambio: 4_500 });
    expect(de('f2')).toMatchObject({ monto: 11_960, moneda: 'USD', tasaCambio: 4_000 });
    expect(de('f3').monto).toBe(80_000);
    expect(de('f3')).not.toHaveProperty('moneda');
  });
});

test.describe('en escritorio', () => {
  test.use({ viewport: { width: 1280, height: 900 } });

  test('editar: "Cambiar la tasa" cambia los pesos y se guarda como tuya', async ({ page }) => {
    await simularTasas(page);
    await sembrar(page, estadoBase({ compromisos: [{ ...SPOTIFY, diaPago: 28 }], config: { ultimaVersionVista: 9999 } }));
    await page.goto('/#compromisos');
    await page.waitForSelector('#sec-compromisos.active', { timeout: 10_000 });
    await abrir(page, 'agenda-editar-fijo', { id: 'f1' });
    const form = page.locator('#modal-gasto-fijo[data-open] #form-gasto-fijo');
    await expect(form.locator('[name="moneda"]')).toHaveValue('EUR');
    await expect(form.locator('[name="montoOriginal"]')).toHaveValue('10,99');
    await form.locator('[data-cambiar-tasa]').click();
    await form.locator('[name="tasaCambio"]').fill('4.200');
    await expect(form.locator('[name="monto"]')).toHaveValue('46.158');
    await form.locator('button[type="submit"]').click();
    await expect.poll(async () => (await leerEstado(page)).compromisos[0].tasaCambio).toBe(4_200);
    expect((await leerEstado(page)).compromisos[0]).toMatchObject({ moneda: 'EUR', montoOriginal: 10.99, monto: 46_158, tasaFuente: 'usuario', tasaFecha: '2026-11-18' });
  });

  test('un fijo en pesos se crea como siempre', async ({ page }) => {
    await simularTasas(page);
    await sembrar(page, estadoBase({ cuentas: [CUENTA], config: { ultimaVersionVista: 9999 } }));
    await page.goto('/#compromisos');
    await page.waitForSelector('#sec-compromisos.active', { timeout: 10_000 });
    await abrir(page, 'nuevo-gasto-fijo');
    const form = page.locator('#modal-gasto-fijo[data-open] #form-gasto-fijo');
    await expect(form.locator('#gfijo-otra')).toBeHidden();
    await expect(form.locator('[name="moneda"]')).toHaveValue('COP');
  });
});
