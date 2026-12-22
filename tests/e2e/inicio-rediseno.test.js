/**
 * inicio-rediseno.test.js - Inicio en el teléfono: el saldo, los pagos y las
 * hojas del pago (INI.2, ADR 152; la pantalla, según el ADR 270).
 *
 * Cubre en el navegador lo que los unitarios no pueden medir:
 * - ADR 270 D7: el saludo y el saldo alineados con las piezas, y "Dónde está
 *   tu dinero" con Bancos y Efectivo, cada uno abriendo su grupo.
 * - D2 (INI.2a): las cuentas abiertas con su tipo debajo del nombre y "Ver mis
 *   cuentas" al pie.
 * - ADR 270 D3: cada pago con su botón, y "Pagar los N" con el lote.
 * - D5 (INI.2c): la hoja "Pagos para hoy", tarjetas que se tocan enteras.
 * - D6 (INI.2d): "¿Desde qué cuenta pagas?", el aviso de lo que falta, volver
 *   al lote con las mismas casillas y pagar desde la marcada.
 * - D7 (INI.2e): "Completa el pago" reparte en el orden en que se marcan las
 *   cuentas y paga solo con el pago cubierto.
 * - "Todo al día": sin más pagos este mes, Tino descansa; con alguno, no.
 *
 * Reloj fijo: lo vencido y lo de hoy dependen del día del mes.
 */

import { test, expect } from '@playwright/test';
import { sembrar, estadoBase } from './helpers/estado.js';

const HOY = new Date('2026-11-16T10:00:00');
// GAS.9c (ADR 183 D3): sin pagos, lo que vence desde la creación está vencido;
// los fijos nacen el día 1 del mes del escenario.
const FIJO_CREADO = '2026-11-01T15:00:00.000Z';

const CUENTAS = [
  { id: 'c1', nombre: 'Banco de Bogotá', banco: 'Banco de Bogotá', tipo: 'Ahorros', saldo: 1_373_900, activa: true, fechaCreacion: '2025-01-01T00:00:00.000Z' },
  { id: 'c2', nombre: 'Bancolombia', banco: 'Bancolombia', tipo: 'Ahorros', saldo: 2_180_500, activa: true, fechaCreacion: '2025-01-01T00:00:00.000Z' },
  { id: 'c3', nombre: 'Nequi', banco: 'Nequi', tipo: 'Nequi', saldo: 340_000, activa: true, fechaCreacion: '2025-01-01T00:00:00.000Z' },
];

const fijo = (id, descripcion, monto, diaPago, categoria = 'Servicios') => ({
  id, descripcion, tipo: 'fijo', categoria, monto, frecuencia: 'Mensual',
  diaPago, activo: true, fechaCreacion: FIJO_CREADO,
});

// ORI.1f (ADR 215 D5): la hamaca es un premio; sale con la guía de primeros
// pasos completa (una cuenta, un gasto y un fijo o una deuda).
const GASTO_VIEJO = { id: 'g0', descripcion: 'Mercado', categoria: 'Mercado', monto: 42_000, fecha: '2026-11-14', cuentaId: 'c1', caracter: 'necesidad' };

/** El caso del tablero: un arriendo vencido ayer, Netflix y Claro hoy, el colegio el jueves. */
function estado(extra = {}) {
  return estadoBase({
    perfil: { nombre: 'Linay Muñoz', smmlv: 1750905 },
    cuentas: CUENTAS,
    compromisos: [
      fijo('k1', 'Arriendo', 1_350_000, 15, 'Vivienda'),
      fijo('k2', 'Netflix', 38_900, 16, 'Entretenimiento'),
      fijo('k3', 'Plan Claro', 65_000, 16),
      fijo('k4', 'Colegio', 682_016, 19, 'Educación'),
    ],
    ...extra,
  });
}

async function abrir(page, st = estado()) {
  await page.clock.setFixedTime(HOY);
  await sembrar(page, st);
  await page.goto('/#dash');
  await page.waitForSelector('#sec-dash.active', { timeout: 10_000 });
}

test.describe('el saldo y dónde está (ADR 152 D2, ADR 270 D4 y D7)', () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test('el saludo y el saldo empiezan donde el texto de las piezas; sin efectivo, solo Bancos', async ({ page }) => {
    await abrir(page);
    await expect(page.locator('#hero-saldo-label')).toHaveText('Hola, Linay Muñoz. Tu dinero disponible');
    await expect(page.locator('#saldo-total')).toHaveText('$3.894.400');
    await expect(page.locator('#saldo-bancos')).toHaveText('$3.894.400');
    await expect(page.locator('#saldo-lado-efectivo')).toBeHidden();
    await expect(page.locator('#donde-titulo')).toHaveText('Dónde está tu dinero');

    const m = await page.evaluate(() => {
      const caja = (s) => document.querySelector(s).getBoundingClientRect();
      const cifra = document.querySelector('#saldo-total .hero-inicio__cifra');
      return {
        izquierdas: ['#hero-saldo-label', '#saldo-total', '#atencion-hoy-titulo', '#donde-titulo'].map(s => Math.round(caja(s).left)),
        dentro: cifra.getBoundingClientRect().right <= window.innerWidth,
        tam: parseFloat(getComputedStyle(cifra).fontSize),
      };
    });
    expect(new Set(m.izquierdas).size).toBe(1);
    expect(m.dentro).toBe(true);
    expect(m.tam).toBeGreaterThanOrEqual(56);
  });

  test('las cuentas abiertas dicen su tipo y llevan a Mis cuentas', async ({ page }) => {
    await abrir(page);
    await page.click('#saldo-lado-bancos');
    const filas = page.locator('#saldo-detalle .hero-inicio__cuenta');
    await expect(filas).toHaveCount(3);
    await expect(filas.nth(0).locator('.hero-inicio__cuenta-tipo')).toHaveText('Ahorros');
    await expect(filas.nth(2).locator('.hero-inicio__cuenta-tipo')).toHaveText('Depósito de bajo monto');
    await expect(filas.nth(2).locator('.hero-inicio__cuenta-saldo')).toHaveText('$340.000');
    const ir = page.locator('#saldo-detalle-caja .hero-inicio__ir-cuentas');
    await expect(ir).toHaveText('Ver mis cuentas');
    await expect(ir).toHaveAttribute('href', '#tesoreria');
    const sobra = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(sobra).toBe(0);
  });

  // INI.7a (ADR 184 D1) y ADR 270 D4: Bancos y Efectivo con su monto, que
  // suman el saldo. Cada uno abre su grupo. Lado a lado si caben; si no, uno
  // debajo del otro, siempre con los montos enteros.
  for (const ancho of [390, 360, 320]) {
    test(`a ${ancho}, Bancos y Efectivo enteros, y cada uno abre su grupo`, async ({ page }) => {
      await page.setViewportSize({ width: ancho, height: 844 });
      const efectivo = { id: 'c4', nombre: 'Efectivo', banco: 'Efectivo', tipo: 'Efectivo', saldo: 120_000, activa: true, fechaCreacion: '2025-01-01T00:00:00.000Z' };
      await abrir(page, estado({ cuentas: [...CUENTAS, efectivo] }));
      await expect(page.locator('#saldo-total')).toHaveText('$4.014.400');
      await expect(page.locator('#saldo-bancos')).toHaveText('$3.894.400');
      await expect(page.locator('#saldo-efectivo')).toHaveText('$120.000');
      await expect(page.locator('#saldo-detalle-fichas .bank-avatar')).toHaveCount(3);
      await expect(page.locator('#saldo-lado-bancos')).toHaveAttribute('aria-label', 'Bancos $3.894.400. Ver tus cuentas de banco');
      await expect(page.locator('#saldo-lado-efectivo')).toHaveAttribute('aria-label', 'Efectivo $120.000. Ver tu efectivo');
      const medidas = await page.evaluate(() => {
        const b = document.querySelector('#saldo-lado-bancos').getBoundingClientRect();
        const e = document.querySelector('#saldo-lado-efectivo').getBoundingClientRect();
        const entero = (s) => { const m = document.querySelector(s); return m.scrollWidth <= m.clientWidth; };
        return {
          izquierda: b.left,
          derecha: window.innerWidth - e.right,
          espacio: b.top === e.top ? e.left - b.right : e.top - b.bottom,
          mismaLinea: b.top === e.top,
          alto: Math.min(b.height, e.height),
          enteros: entero('#saldo-bancos') && entero('#saldo-efectivo'),
          flecha: document.querySelector('#saldo-fichas use[href="#i-chevron-down"]') === null,
        };
      });
      const lado = ancho === 320 ? 8 : 10;
      expect(medidas.izquierda).toBeCloseTo(lado, 0);
      expect(medidas.derecha).toBeCloseTo(lado, 0);
      expect(medidas.espacio).toBeCloseTo(8, 0);
      if (ancho === 390) expect(medidas.mismaLinea).toBe(true);
      expect(medidas.alto).toBeGreaterThanOrEqual(52);
      expect(medidas.enteros).toBe(true);
      expect(medidas.flecha).toBe(true);

      await page.click('#saldo-lado-efectivo');
      await expect(page.locator('#saldo-lado-efectivo')).toHaveAttribute('aria-expanded', 'true');
      await expect(page.locator('#saldo-detalle .hero-inicio__grupo')).toHaveText(['En efectivo']);
      await expect(page.locator('#saldo-detalle .hero-inicio__cuenta-saldo')).toHaveText(['$120.000']);
      await expect(page.locator('#saldo-detalle .hero-inicio__cuenta-tipo')).toHaveText(['Lo que llevas encima']);
      await page.click('#saldo-lado-bancos');
      await expect(page.locator('#saldo-lado-efectivo')).toHaveAttribute('aria-expanded', 'false');
      await expect(page.locator('#saldo-detalle .hero-inicio__grupo')).toHaveText(['En bancos · 3 cuentas']);
      await expect(page.locator('#saldo-detalle .hero-inicio__cuenta')).toHaveCount(3);
      await page.click('#saldo-lado-bancos');
      await expect(page.locator('#saldo-detalle-caja')).toBeHidden();
    });
  }

  test('a 320, las cifras largas caben enteras', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    const cuentas = [
      { ...CUENTAS[1], saldo: 128_450_900 },
      { id: 'c4', nombre: 'Efectivo', banco: 'Efectivo', tipo: 'Efectivo', saldo: 2_380_000, activa: true, fechaCreacion: '2025-01-01T00:00:00.000Z' },
    ];
    await abrir(page, estado({ cuentas }));
    await expect(page.locator('#saldo-bancos')).toHaveText('$128.450.900');
    const m = await page.evaluate(() => {
      const caja = (s) => document.querySelector(s).getBoundingClientRect();
      const entero = (s) => { const x = document.querySelector(s); return x.scrollWidth <= x.clientWidth; };
      return {
        dentro: caja('#saldo-lado-bancos').left >= 0 && caja('#saldo-lado-efectivo').right <= window.innerWidth,
        enteros: entero('#saldo-bancos') && entero('#saldo-efectivo'),
        sobra: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      };
    });
    expect(m).toEqual({ dentro: true, enteros: true, sobra: 0 });
  });

  test('a 320px el saldo de mil millones cabe', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 700 });
    await abrir(page, estado({ cuentas: [{ ...CUENTAS[0], saldo: 1_234_567_890 }] }));
    await expect(page.locator('#saldo-total')).toHaveText('$1.234.567.890');
    const dentro = await page.evaluate(() => {
      const b = document.querySelector('#saldo-total .hero-inicio__cifra').getBoundingClientRect();
      return b.left >= 0 && b.right <= window.innerWidth;
    });
    expect(dentro).toBe(true);
  });
});

// INI.6d (ADR 181 D4): entre el encabezado y el saldo no puede verse una raya.
// Con el ADR 270 los dos van sobre el mismo papel, sin fondo propio.
test.describe('INI.6d - el encabezado y el saldo sin junta', () => {
  test.use({ viewport: { width: 412, height: 640 }, deviceScaleFactor: 2.625 });

  for (const tema of ['light', 'dark']) {
    test(`tema ${tema}: ninguno de los dos pinta su fondo, ni borde ni sombra`, async ({ page }) => {
      await page.emulateMedia({ reducedMotion: 'reduce', colorScheme: tema });
      await abrir(page);
      const fondos = await page.evaluate(() => ['.perfil-inicio', '.hero-inicio'].map(s => {
        const c = getComputedStyle(document.querySelector(`#sec-dash ${s}`));
        return [c.backgroundImage, c.backgroundColor, c.borderBottomWidth, c.borderTopWidth, c.boxShadow].join(' ');
      }));
      const nada = 'none rgba(0, 0, 0, 0) 0px 0px none';
      expect(fondos).toEqual([nada, nada]);
    });
  }
});

test.describe('INI.7b - los pagos de Inicio (ADR 270 D3)', () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test('cada pago tiene su botón y "Pagar los 3" abre el lote', async ({ page }) => {
    await abrir(page);
    const lista = page.locator('#panel-atencion-hoy');
    const pagos = lista.locator('.ini-ahora');
    await expect(pagos.locator('.ini-nombre')).toHaveText(['Arriendo', 'Plan Claro', 'Netflix']);
    await expect(pagos.locator('.ini-ahora__estado')).toHaveText(['Venció ayer', 'Vence hoy', 'Vence hoy']);
    await expect(pagos.locator('.ini-ahora__pagar')).toHaveText(['Pagar $1.350.000', 'Pagar $65.000', 'Pagar $38.900']);
    await expect(pagos.nth(0).locator('.ini-ahora__estado use')).toHaveAttribute('href', '#i-alert');
    await expect(pagos.nth(1).locator('.ini-ahora__estado use')).toHaveAttribute('href', '#i-clock');
    // El colegio, el jueves, y lo que queda: 3.894.400 menos 2.135.916.
    await expect(lista.locator('.ini-proximo .ini-dia')).toHaveText('jueves19');
    await expect(lista.locator('.ini-despues__cifra')).toHaveText('$1.758.484');
    const pagar = lista.locator('[data-action="inicio-pagar-lote"]');
    await expect(pagar).toHaveText('Pagar los 3');
    const m = await page.evaluate(() => ({
      altos: [...document.querySelectorAll('#panel-atencion-hoy .ini-boton')].map(b => Math.round(b.getBoundingClientRect().height)),
      sobra: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      cifras: getComputedStyle(document.querySelector('#panel-atencion-hoy .ini-cifra')).fontVariantNumeric,
    }));
    for (const alto of m.altos) expect(alto).toBeGreaterThanOrEqual(48);
    expect(m.sobra).toBe(0);
    expect(m.cifras).toContain('tabular-nums');
    await pagar.click();
    await expect(page.locator('#modal-pago-lote')).toHaveAttribute('data-open', '');
    await expect(page.locator('#modal-pago-lote .lote-row__check:checked')).toHaveCount(3);
  });

  test('el botón de un pago lo paga solo a él y se puede deshacer (ADR 277 D2)', async ({ page }) => {
    await abrir(page);
    const boton = page.locator('#panel-atencion-hoy .ini-ahora', { hasText: 'Netflix' }).locator('button');
    // TEL.1c (ADR 199 D18): el nombre empieza por lo que se ve.
    await expect(boton).toHaveAttribute('aria-label', 'Pagar $38.900, Netflix');
    await boton.click();
    const hoja = page.locator('#modal-fijo[data-open]');
    await expect(hoja).toBeVisible();
    await expect(page.locator('#modal-pago-lote[data-open]')).toHaveCount(0);
    await hoja.locator('[data-action="fijo-con"]').first().click();
    await expect(page.locator('.fk-toast')).toContainText('Pagaste Netflix');
    await expect(page.locator('#panel-atencion-hoy .ini-ahora', { hasText: 'Netflix' })).toHaveCount(0);
    await page.locator('.fk-toast__accion', { hasText: 'Deshacer' }).click();
    await expect(page.locator('#panel-atencion-hoy .ini-ahora', { hasText: 'Netflix' })).toHaveCount(1);
  });
});

test.describe('INI.2c - la hoja "Pagos para hoy" (ADR 152 D5; GAS.20f, ADR 209 D12)', () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test('cada pago va en el papel con su logo y su estado; "Pagas en total" y "Sale de"', async ({ page }) => {
    await abrir(page);
    await page.locator('#panel-atencion-hoy [data-action="inicio-pagar-lote"]').click();
    const hoja = page.locator('#modal-pago-lote');
    await expect(hoja).toHaveAttribute('data-open', '');
    await expect(hoja.locator('#modal-pago-lote-title')).toHaveText('Pagos para hoy');
    await expect(hoja.locator('.modal__teja')).toHaveCount(0);
    const filas = hoja.locator('.lote-row');
    await expect(filas.locator('.lote-row__name')).toHaveText(['Arriendo', 'Plan Claro', 'Netflix']);
    await expect(filas.locator('.lote-row__sub')).toHaveText(['Venció el 15', 'Vence hoy', 'Vence hoy']);
    await expect(filas.nth(2).locator('.lote-row__logo .bank-avatar')).toBeVisible();
    // GAS.20f (ADR 209 D12): las filas van en el papel del pago, con "Pagas
    // en total" y "Sale de" (la de mayor saldo, con lo que le queda).
    await expect(hoja.locator('.papel .factura__tipo')).toHaveText('Pagos');
    await expect(hoja.locator('.papel .lote-row')).toHaveCount(3);
    const cifra = hoja.locator('[data-role="lote-cifra"]');
    await expect(cifra.locator('.papel__k-cifra')).toHaveText('Pagas en total');
    await expect(cifra.locator('.papel__monto')).toHaveText('$1.453.900');
    const sale = hoja.locator('[data-role="lote-sale"]');
    await expect(sale.locator('.papel__v-fila')).toHaveText('Bancolombia');
    await expect(sale.locator('.papel__sub')).toHaveText('Te quedan $726.600');
    await expect(hoja.locator('[data-role="lote-cta-texto"]')).toHaveText('Pagar 3 pagos');

    // La tarjeta se toca entera: la casilla la cubre toda.
    await filas.nth(0).click({ position: { x: 120, y: 20 } });
    await expect(filas.nth(0).locator('.lote-row__check')).not.toBeChecked();
    await expect(cifra.locator('.papel__monto')).toHaveText('$103.900');
    await expect(hoja.locator('[data-role="lote-cta-texto"]')).toHaveText('Pagar 2 pagos');

    await filas.nth(1).click();
    await filas.nth(2).click();
    const boton = hoja.locator('[data-action="compromisos-confirmar-lote"]');
    await expect(boton).toBeDisabled();
    await expect(boton).toHaveText('Elige al menos un pago');
    await expect(cifra.locator('.papel__monto--vacio')).toBeVisible();
    await expect(hoja.locator('[data-role="lote-sale-caja"]')).toBeHidden();
  });
});

test.describe('INI.2d - "¿Desde qué cuenta pagas?" (ADR 152 D6)', () => {
  test.use({ viewport: { width: 390, height: 844 } });

  // GAS.20f (ADR 209 D12): en el teléfono, la hoja de la cuenta se abre
  // tocando "Sale de" en el papel del lote.
  async function hastaLaCuenta(page) {
    await abrir(page);
    await page.locator('#panel-atencion-hoy [data-action="inicio-pagar-lote"]').click();
    await page.locator('#modal-pago-lote [data-action="compromisos-lote-cuenta"]').click();
    const hoja = page.locator('.modal--cuenta-pago');
    await expect(hoja.locator('#cuenta-pref-title')).toHaveText('¿Desde qué cuenta pagas?');
    return hoja;
  }

  test('la propuesta es la de mayor saldo; la que no alcanza lo dice', async ({ page }) => {
    const hoja = await hastaLaCuenta(page);
    await expect(hoja.locator('.cuenta-pago__total')).toHaveText('Total a pagar $1.453.900');
    await expect(hoja.locator('input[name="cuentaId"]:checked')).toHaveValue('c2');
    await expect(hoja.locator('.cuenta-pago__tipo')).toHaveText(['Cuenta de ahorros', 'Cuenta de ahorros', 'Depósito de bajo monto']);
    const boton = hoja.locator('[data-role="confirmar"]');
    await expect(boton).toHaveText('Pagar $1.453.900');

    await hoja.locator('.cuenta-pago__opcion').nth(0).click();
    await expect(hoja.locator('.cuenta-pago__falta')).toContainText('faltan $80.000');
    await expect(boton).toHaveText('Completar con otra cuenta');
  });

  test('volver regresa al lote con las mismas casillas', async ({ page }) => {
    await abrir(page);
    await page.locator('#panel-atencion-hoy [data-action="inicio-pagar-lote"]').click();
    const lote = page.locator('#modal-pago-lote');
    await lote.locator('.lote-row').nth(2).click();
    await lote.locator('[data-action="compromisos-lote-cuenta"]').click();
    const hoja = page.locator('.modal--cuenta-pago');
    await expect(hoja.locator('.cuenta-pago__total')).toHaveText('Total a pagar $1.415.000');
    await hoja.locator('[data-role="volver"]').click();
    await expect(hoja).toHaveCount(0);
    await expect(lote).toHaveAttribute('data-open', '');
    await expect(lote.locator('.lote-row__check')).toHaveCount(3);
    await expect(lote.locator('.lote-row__check:checked')).toHaveCount(2);
  });

  test('GAS.20f: "Pagar 3 pagos" sale de Bancolombia sin otra hoja, y Atención hoy queda sin pagos', async ({ page }) => {
    await abrir(page);
    await page.locator('#panel-atencion-hoy [data-action="inicio-pagar-lote"]').click();
    const hoja = page.locator('#modal-pago-lote');
    await hoja.locator('[data-action="compromisos-confirmar-lote"]').click();
    await expect(hoja).not.toHaveAttribute('data-open', '');
    await expect(page.locator('.modal--cuenta-pago')).toHaveCount(0);
    await expect(page.locator('#panel-atencion-hoy')).not.toContainText('pagos para hoy');
    await page.click('#saldo-lado-bancos');
    await expect(page.locator('#saldo-detalle .hero-inicio__cuenta').nth(1)).toContainText('$726.600');
  });
});

test.describe('INI.2e - "Completa el pago" (ADR 152 D7)', () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test('Bogotá no alcanza: Nequi completa los $80.000 y el pago sale de las dos', async ({ page }) => {
    await abrir(page);
    await page.locator('#panel-atencion-hoy [data-action="inicio-pagar-lote"]').click();
    await page.locator('#modal-pago-lote [data-action="compromisos-lote-cuenta"]').click();
    const cuenta = page.locator('.modal--cuenta-pago').first();
    await cuenta.locator('.cuenta-pago__opcion').nth(0).click();
    await cuenta.locator('[data-role="confirmar"]').click();

    const hoja = page.locator('.modal--completar');
    await expect(hoja.locator('#cuenta-multi-title')).toHaveText('Completa el pago');
    await expect(hoja.locator('.cuenta-multi__check:checked')).toHaveCount(1);
    await expect(hoja.locator('[data-role="resumen"]')).toHaveText('Faltan $80.000');
    const pagar = hoja.locator('[data-role="confirmar"]');
    await expect(pagar).toBeDisabled();
    await expect(pagar).toHaveText('Elige otra cuenta');

    await hoja.locator('.cuenta-multi__row').nth(2).click();
    await expect(hoja.locator('.cuenta-multi__usa')).toHaveText(['Usa $1.373.900', 'Usa $80.000']);
    await expect(hoja.locator('[data-role="resumen"]')).toHaveText('Pago completo');
    await expect(hoja.locator('[data-role="cubierto"]')).toHaveText('$1.453.900 de $1.453.900');
    // Nada se sale de la hoja a lo ancho.
    const sobra = await hoja.locator('.modal__body').evaluate(b => b.scrollWidth - b.clientWidth);
    expect(sobra).toBe(0);

    await pagar.click();
    await expect(hoja).toHaveCount(0);
    // INI.6a (ADR 181 D1): el pago sale de los bancos y la ficha lo dice.
    await expect(page.locator('#saldo-bancos')).toHaveText('$2.440.500');
    await page.click('#saldo-lado-bancos');
    const saldos = page.locator('#saldo-detalle .hero-inicio__cuenta-saldo');
    await expect(saldos).toHaveText(['$0', '$2.180.500', '$260.000']);
  });

  test('volver desde "Completa el pago" regresa a la cuenta con Bogotá marcada', async ({ page }) => {
    await abrir(page);
    await page.locator('#panel-atencion-hoy [data-action="inicio-pagar-lote"]').click();
    await page.locator('#modal-pago-lote [data-action="compromisos-lote-cuenta"]').click();
    await page.locator('.modal--cuenta-pago .cuenta-pago__opcion').nth(0).click();
    await page.locator('.modal--cuenta-pago [data-role="confirmar"]').click();
    await page.locator('.modal--completar [data-role="volver"]').click();
    await expect(page.locator('.modal--completar')).toHaveCount(0);
    await expect(page.locator('.modal--cuenta-pago input[name="cuentaId"]:checked')).toHaveValue('c1');
    await expect(page.locator('.modal--cuenta-pago .cuenta-pago__falta')).toBeVisible();
  });
});

test.describe('INI.2f - "Todo al día" (ADR 152 D8, ADR 270 D3)', () => {
  test.use({ viewport: { width: 390, height: 844 } });

  // Pagado el 10: no queda nada en noviembre; el próximo es el 10 de diciembre.
  const PAGADO = { id: 'g9', descripcion: 'Seguro', categoria: 'Servicios', monto: 90_000, fecha: '2026-11-10', cuentaId: 'c1', compromisoId: 'k9', fechaCreacion: '2026-11-10T15:00:00.000Z' };
  const alDia = () => estado({ compromisos: [fijo('k9', 'Seguro', 90_000, 10)], gastos: [GASTO_VIEJO, PAGADO] });

  test('sin más pagos este mes, Tino descansa en la lista y dice cuándo es el próximo', async ({ page }) => {
    await abrir(page, alDia());
    const pieza = page.locator('#panel-atencion-hoy .ini-al-dia');
    await expect(pieza.getByRole('heading', { level: 3 })).toHaveText('Todo al día');
    await expect(pieza.locator('.ini-al-dia__texto')).toHaveText(/^No tienes más pagos en noviembre\. El próximo es el [a-záéíóú]+ 10/);
    await expect(pieza.locator('img')).toHaveAttribute('src', 'assets/tino/tino-hamaca.svg');
    await expect(pieza.locator('img')).toHaveAttribute('alt', '');
  });

  for (const [ancho, letra] of [[320, 16], [320, 20.8], [412, 16]]) {
    test(`a ${ancho} con la letra a ${letra}, Tino y su mensaje caben en la pieza`, async ({ page }) => {
      await page.setViewportSize({ width: ancho, height: 640 });
      await abrir(page, alDia());
      await page.addStyleTag({ content: `html { font-size: ${letra}px; }` });
      const pieza = page.locator('#panel-atencion-hoy .ini-al-dia');
      await expect(pieza.locator('img')).toBeVisible();
      const m = await pieza.evaluate(p => {
        const c = p.getBoundingClientRect();
        return {
          dentro: [...p.querySelectorAll('img, h3, p')].every(e => {
            const r = e.getBoundingClientRect();
            return r.left >= c.left && r.right <= c.right && r.bottom <= c.bottom;
          }),
          sobra: document.documentElement.scrollWidth - document.documentElement.clientWidth,
        };
      });
      expect(m).toEqual({ dentro: true, sobra: 0 });
    });
  }

  test('con algún pago del mes pendiente, Tino no sale', async ({ page }) => {
    await abrir(page);
    await expect(page.locator('#panel-atencion-hoy .ini-ahora')).toHaveCount(3);
    await expect(page.locator('#panel-atencion-hoy .ini-al-dia')).toHaveCount(0);
  });

  test('escritorio no cambia: Tino no sale', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await abrir(page, estado({ compromisos: [] }));
    await expect(page.locator('.ini-al-dia:visible')).toHaveCount(0);
  });
});
