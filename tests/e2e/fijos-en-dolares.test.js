/**
 * USD.1: un gasto fijo que se cobra en dólares.
 * - Crear en el teléfono: "¿Te lo cobran en dólares?" pregunta el valor en
 *   dólares y a cómo está el dólar hoy, y dice los pesos.
 * - Pagar: "¿A cómo está el dólar hoy?" antes de la cuenta; el pago guarda
 *   dólares, tasa, pesos y período.
 * - Pagar varios: una sola tasa para todos los fijos en dólares.
 * - Editar en escritorio: trae el valor y la tasa; otra tasa cambia los pesos.
 */
import { test, expect } from '@playwright/test';
import { sembrar, estadoBase, leerEstado } from './helpers/estado.js';

const CREADA = '2025-01-01T00:00:00.000Z';
const CUENTA = { id: 'c1', nombre: 'Bancolombia Ahorros', banco: 'Bancolombia', tipo: 'Ahorros', saldo: 2_000_000, activa: true, fechaCreacion: CREADA };
const NETFLIX = {
  id: 'f1', tipo: 'fijo', descripcion: 'Netflix', categoria: 'Streaming', monto: 63_960, montoUSD: 15.99, tasaUSD: 4_000,
  frecuencia: 'Mensual', diaPago: 18, activo: true, fechaCreacion: '2026-11-01T12:00:00.000Z', debitoAutomatico: false, cuentaDebitoId: null,
};
const ICLOUD = { ...NETFLIX, id: 'f2', descripcion: 'iCloud', categoria: 'Suscripciones', monto: 11_960, montoUSD: 2.99, tasaUSD: 4_000 };
const AGUA = { ...NETFLIX, id: 'f3', descripcion: 'Agua', categoria: 'Servicios', monto: 80_000, montoUSD: null, tasaUSD: null };

const abrir = (page, accion, datos = {}) => page.evaluate(({ a, d }) => {
  const b = document.createElement('button');
  b.dataset.action = a;
  Object.assign(b.dataset, d);
  document.body.appendChild(b);
  b.click();
  b.remove();
}, { a: accion, d: datos });

const pagosDe = async (page, id) => (await leerEstado(page)).gastos.filter(g => g.compromisoId === id);

test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-11-18T10:00:00'));
});

test.describe('en el teléfono', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true });

  test('crear: "¿Te lo cobran en dólares?" pide el valor y la tasa, y dice los pesos', async ({ page }) => {
    await sembrar(page, estadoBase({ cuentas: [CUENTA], config: { ultimaVersionVista: 9999 } }));
    await page.goto('/#fijos');
    await page.waitForSelector('#sec-compromisos.active', { timeout: 10_000 });
    await abrir(page, 'nuevo-gasto-fijo');
    const form = page.locator('#form-gasto-fijo');
    await expect(form).toHaveAttribute('data-pregunta-actual', 'monto');
    await form.locator('[data-pregunta-on] [data-moneda="USD"]').click();
    await expect(form).toHaveAttribute('data-pregunta-actual', 'usd');
    await expect(form.locator('[name="moneda"]')).toHaveValue('USD');
    await form.locator('[name="montoUSD"]').fill('50');
    await form.locator('[name="tasaUSD"]').fill('4.000');
    await expect(form.locator('#gfijo-usd-cuenta')).toHaveText('USD 50 × $4.000 = $200.000. Cuando lo pagues, Finko te pregunta la tasa de ese día.');
    await expect(form.locator('[name="monto"]')).toHaveValue('200.000');
    await form.locator('[data-preguntas-seguir]:visible').click();
    await expect(form).toHaveAttribute('data-pregunta-actual', 'que');
    // "Es en pesos" vuelve a "¿Cuánto pagas?".
    await form.locator('[data-preguntas-volver]:visible').click();
    await form.locator('[data-pregunta-on] [data-moneda="COP"]').click();
    await expect(form).toHaveAttribute('data-pregunta-actual', 'monto');
    await expect(form.locator('[name="moneda"]')).toHaveValue('COP');
  });

  test('pagar: "¿A cómo está el dólar hoy?" con la última tasa; el pago guarda dólares, tasa y período', async ({ page }) => {
    await sembrar(page, estadoBase({ cuentas: [CUENTA, { ...CUENTA, id: 'c2', nombre: 'Nequi', banco: 'Nequi', tipo: 'Nequi' }], compromisos: [NETFLIX], config: { ultimaVersionVista: 9999 } }));
    await page.goto('/#compromisos');
    await page.waitForSelector('#sec-compromisos.active', { timeout: 10_000 });
    await abrir(page, 'agenda-marcar-pagado-fijo', { id: 'f1' });
    const hoja = page.locator('.tasa-dolar');
    await expect(hoja.locator('#tasa-dolar-titulo')).toHaveText('¿A cómo está el dólar hoy?');
    await expect(hoja.locator('#tasa-dolar-valor')).toHaveValue('4.000');
    await expect(hoja.locator('.tasa-dolar__pesos')).toHaveText('$63.960');
    await hoja.locator('#tasa-dolar-valor').fill('4.200');
    await expect(hoja.locator('.tasa-dolar__pesos')).toHaveText('$67.158');
    await hoja.locator('[data-role="confirmar"]').click();
    const pago = page.locator('.modal--pago-papel');
    await expect(pago.locator('[data-role="confirmar"]')).toHaveText('Pagar $67.158');
    await pago.locator('[data-role="confirmar"]').click();
    await expect.poll(async () => (await pagosDe(page, 'f1')).length).toBe(1);
    expect((await pagosDe(page, 'f1'))[0]).toMatchObject({ monto: 67_158, montoUSD: 15.99, tasaUSD: 4_200, periodo: '2026-11-18' });
    expect((await leerEstado(page)).compromisos[0]).toMatchObject({ montoUSD: 15.99, tasaUSD: 4_200, monto: 67_158 });
  });

  test('pagar varios: una sola tasa para los fijos en dólares; el de pesos no cambia', async ({ page }) => {
    await sembrar(page, estadoBase({ cuentas: [CUENTA], compromisos: [NETFLIX, ICLOUD, AGUA], config: { ultimaVersionVista: 9999 } }));
    await page.goto('/');
    await page.locator('#panel-atencion-hoy [data-action="inicio-pagar-lote"]').click();
    const lote = page.locator('#modal-pago-lote');
    await expect(lote).toHaveAttribute('data-open', '');
    await expect(lote.locator('.lote-row__check:checked')).toHaveCount(3);
    await lote.locator('[data-action="compromisos-confirmar-lote"]').click();
    const hoja = page.locator('.tasa-dolar');
    await expect(hoja.locator('.tasa-dolar__nombre')).toHaveText(['iCloudUSD 2,99', 'NetflixUSD 15,99']);
    await hoja.locator('#tasa-dolar-valor').fill('4.100,50');
    await expect(hoja.locator('.tasa-dolar__pesos')).toHaveText(['$12.260', '$65.567']);
    await hoja.locator('[data-role="confirmar"]').click();
    await expect.poll(async () => (await leerEstado(page)).gastos.length).toBe(3);
    const { gastos } = await leerEstado(page);
    const de = (id) => gastos.find(g => g.compromisoId === id);
    expect(de('f1')).toMatchObject({ monto: 65_567, montoUSD: 15.99, tasaUSD: 4100.5 });
    expect(de('f2')).toMatchObject({ monto: 12_260, montoUSD: 2.99, tasaUSD: 4100.5 });
    expect(de('f3').monto).toBe(80_000);
    expect(de('f3')).not.toHaveProperty('tasaUSD');
  });
});

test.describe('en escritorio', () => {
  test.use({ viewport: { width: 1280, height: 900 } });

  test('editar: trae el valor y la tasa; otra tasa cambia los pesos y se guarda', async ({ page }) => {
    await sembrar(page, estadoBase({ compromisos: [{ ...NETFLIX, diaPago: 28 }], config: { ultimaVersionVista: 9999 } }));
    await page.goto('/#compromisos');
    await page.waitForSelector('#sec-compromisos.active', { timeout: 10_000 });
    await abrir(page, 'agenda-editar-fijo', { id: 'f1' });
    const form = page.locator('#modal-gasto-fijo[data-open] #form-gasto-fijo');
    await expect(form.locator('[name="moneda"]')).toHaveValue('USD');
    await expect(form.locator('[name="montoUSD"]')).toHaveValue('15,99');
    await expect(form.locator('[name="tasaUSD"]')).toHaveValue('4.000');
    await form.locator('[name="tasaUSD"]').fill('4.200');
    await expect(form.locator('[name="monto"]')).toHaveValue('67.158');
    await form.locator('button[type="submit"]').click();
    await expect.poll(async () => (await leerEstado(page)).compromisos[0].tasaUSD).toBe(4_200);
    expect((await leerEstado(page)).compromisos[0]).toMatchObject({ montoUSD: 15.99, monto: 67_158 });
  });

  test('un fijo en pesos se crea como siempre', async ({ page }) => {
    await sembrar(page, estadoBase({ cuentas: [CUENTA], config: { ultimaVersionVista: 9999 } }));
    await page.goto('/#compromisos');
    await page.waitForSelector('#sec-compromisos.active', { timeout: 10_000 });
    await abrir(page, 'nuevo-gasto-fijo');
    const form = page.locator('#modal-gasto-fijo[data-open] #form-gasto-fijo');
    await expect(form.locator('#gfijo-usd')).toBeHidden();
    await expect(form.locator('[name="moneda"]')).toHaveValue('COP');
  });
});
