/**
 * inicio-rediseno.test.js - Inicio en el teléfono: el saldo, los pagos y las
 * hojas del pago (INI.2, ADR 152; la pantalla, según el ADR 270).
 *
 * Cubre en el navegador lo que los unitarios no pueden medir:
 * - ADR 304: la cifra con su ojo al lado y, debajo, Bancos, Efectivo y el
 *   fondo en una sola figura; con nombres y valores al límite, nada choca.
 * - ADR 284: cada pago con su botón y "Ver todos", con el lote al pie.
 * - D5 (INI.2c): la hoja "Pagos para hoy", tarjetas que se tocan enteras.
 * - D6 (INI.2d): "¿Desde qué cuenta pagas?", el aviso de lo que falta, volver
 *   al lote con las mismas casillas y pagar desde la marcada.
 * - D7 (INI.2e): "Completa el pago" reparte en el orden en que se marcan las
 *   cuentas y paga solo con el pago cubierto.
 * - "Estás al día": sin nada por resolver.
 *
 * Reloj fijo: lo vencido y lo de hoy dependen del día del mes.
 */

import { test, expect } from '@playwright/test';
import { sembrar, estadoBase } from './helpers/estado.js';
import { cosa, cuantas, ficha, verTodos } from './helpers/inicio.js';
import { abrirLote } from './helpers/lote.js';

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

/** El caso del tablero: un arriendo vencido ayer, Netflix y Claro hoy, el colegio el jueves. */
function estado(extra = {}) {
  return estadoBase({
    config: { nivel: 'intermedio' },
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

/** Los saldos del estado vivo de la app, en el orden de las cuentas. */
const saldosDe = page => page.evaluate(async () => (await import('/modules/core/state.js')).S.cuentas.map(c => c.saldo));

test.describe('la parte de arriba de Inicio (ADR 304 y 308)', () => {
  test.use({ viewport: { width: 390, height: 844 } });

  const EFECTIVO = { id: 'c4', nombre: 'Efectivo', banco: 'Efectivo', tipo: 'Efectivo', saldo: 120_000, activa: true, fechaCreacion: '2025-01-01T00:00:00.000Z' };
  const FONDO = { fondoEmergencia: { activo: true, metaMeses: 3, montoActual: 800_000 }, aportes: [] };
  const partes = page => page.locator('#saldo-partes .ini-parte');

  test('el saludo va junto al logo, y el rótulo y la cifra empiezan en el mismo borde; sin efectivo, un renglón dice dónde está', async ({ page }) => {
    await abrir(page);
    await expect(page.locator('#saludo-franja')).toHaveText('Buenos días,');
    await expect(page.locator('#saludo-inicio')).toHaveText('Linay Muñoz');
    // 3.894.400 menos los 2.135.916 de los pagos.
    await expect(page.locator('#hero-saldo-label')).toHaveText('Puedes gastar');
    await expect(page.locator('#saldo-total')).toHaveText('$1.758.484');
    await expect(partes(page)).toHaveText([/En total tienes\s*Sin descontar tus pagos\s*\$3\.894\.400/, /Todo está en tus\s3 bancos/]);
    await expect(partes(page).locator('b')).toHaveCount(1);
    await expect(partes(page).locator('.bank-avatar')).toHaveCount(3);
    await expect(page.locator('#sec-dash')).not.toContainText('Dónde está tu dinero', { useInnerText: true });

    const m = await page.evaluate(() => {
      const caja = (s) => document.querySelector(s).getBoundingClientRect();
      const cifra = document.querySelector('#saldo-total .hero-inicio__cifra');
      return {
        izquierdas: ['#hero-saldo-label', '#saldo-total'].map(s => Math.round(caja(s).left)),
        logoYSaludo: caja('#saludo-inicio').left > caja('.perfil-inicio__marca').right && caja('#saludo-inicio').top < caja('.perfil-inicio__marca').bottom,
        dentro: cifra.getBoundingClientRect().right <= caja('#saldo-ojo').left,
        tam: parseFloat(getComputedStyle(cifra).fontSize),
      };
    });
    expect(new Set(m.izquierdas).size).toBe(1);
    expect(m.logoYSaludo).toBe(true);
    expect(m.dentro).toBe(true);
    expect(m.tam).toBeGreaterThanOrEqual(46);
  });

  for (const ancho of [390, 360, 320]) {
    test(`a ${ancho}, el total, Bancos y Efectivo y el fondo son una sola figura, y los bancos suman el total`, async ({ page }) => {
      await page.setViewportSize({ width: ancho, height: 844 });
      await abrir(page, estado({ cuentas: [...CUENTAS, EFECTIVO], ahorro: FONDO }));
      await expect(partes(page).locator('b')).toHaveText(['$4.014.400', '$3.894.400', '$120.000', '$800.000']);
      await expect(partes(page).nth(1).locator('.bank-avatar')).toHaveCount(3);
      // 4.014.400 menos 800.000 del fondo y 2.135.916 de los pagos.
      await expect(page.locator('#hero-saldo-label')).toHaveText('Puedes gastar');
      await expect(page.locator('#saldo-total')).toHaveText('$1.078.484');
      const m = await page.evaluate(() => {
        const [t, b, e, f] = [...document.querySelectorAll('#saldo-partes .ini-parte')].map(x => x.getBoundingClientRect());
        const puntas = x => { const s = getComputedStyle(x); return [s.borderTopLeftRadius, s.borderTopRightRadius, s.borderBottomRightRadius, s.borderBottomLeftRadius].map(parseFloat); };
        const junto = b.top === e.top;
        return {
          bordes: [b.left, window.innerWidth - e.right],
          espacios: [b.top - t.bottom, junto ? e.left - b.right : e.top - b.bottom, f.top - e.bottom, document.querySelector('.gru-fichas').getBoundingClientRect().top - f.bottom],
          puntas: [puntas(document.querySelector('.ini-parte--total')), puntas(document.querySelector('.ini-partes .ini-parte--fondo'))],
          aLoAncho: [t, f].every(x => Math.abs(x.left - b.left) < 1 && Math.abs(x.right - e.right) < 1),
          alto: Math.min(t.height, b.height, e.height, f.height),
          enteros: [...document.querySelectorAll('#saldo-partes b, #saldo-partes .ini-parte__cab > span')].every(x => x.scrollWidth <= x.clientWidth || !x.clientWidth),
          sobra: document.documentElement.scrollWidth - document.documentElement.clientWidth,
        };
      });
      const lado = ancho === 320 ? 8 : 12;
      for (const borde of m.bordes) expect(borde).toBeCloseTo(lado, 0);
      for (const espacio of m.espacios) expect(espacio).toBeCloseTo(5, 0);
      // Redonda por fuera y en punta entre una y otra; abajo sigue en los cuadros (ADR 361).
      expect(m.puntas).toEqual([[26, 26, 5, 5], [5, 5, 5, 5]]);
      expect(m.aLoAncho).toBe(true);
      expect(m.alto).toBeGreaterThanOrEqual(44);
      expect(m.enteros).toBe(true);
      expect(m.sobra).toBe(0);
    });
  }

  test('cada parte lleva a su sección: el total y las cuentas a Mis cuentas y el fondo a Fondo', async ({ page }) => {
    await abrir(page, estado({ cuentas: [...CUENTAS, EFECTIVO], ahorro: FONDO }));
    for (const cual of [0, 2]) {
      await partes(page).nth(cual).click();
      await page.waitForSelector('#sec-tesoreria.active');
      await page.goBack();
      await page.waitForSelector('#sec-dash.active');
    }
    await partes(page).nth(3).click();
    await page.waitForSelector('#sec-fondo.active');
  });

  // Los casos extremos (DISENO, sección 6): un nombre pegado, valores enormes
  // y cinco bancos, con la letra del sistema al 130 %.
  for (const ancho of [320, 393]) {
    test(`a ${ancho} con la letra al 130 %, un nombre larguísimo y valores exagerados no tocan el ojo ni se salen`, async ({ page }) => {
      await page.setViewportSize({ width: ancho, height: 700 });
      await page.addInitScript(() => document.addEventListener('DOMContentLoaded', () => { document.documentElement.style.fontSize = '20.8px'; }));
      const cuentas = ['Bancolombia', 'Nequi', 'Davivienda', 'Banco de Bogotá', 'Daviplata'].map((banco, i) => (
        { id: `b${i}`, nombre: banco, banco, tipo: 'Ahorros', saldo: 199_999_999_999, activa: true, fechaCreacion: '2025-01-01T00:00:00.000Z' }));
      await abrir(page, estado({
        perfil: { nombre: 'Mariadelosangelesfernandarestrepovillegas', smmlv: 1750905 },
        cuentas: [...cuentas, { ...EFECTIVO, saldo: 99_999_999_999 }], ahorro: FONDO,
      }));
      // Lo que hay menos los 800.000 del fondo y los 2.135.916 de los pagos.
      await expect(page.locator('#saldo-total')).toHaveText('$1.099.997.064.078');
      await expect(partes(page).nth(0).locator('b')).toHaveText('$1.099.999.999.994');
      await expect(page.locator('#saludo-inicio')).toBeHidden();
      await expect(page.locator('#saludo-franja')).toHaveText('Buenos días');
      await expect(partes(page).nth(1).locator('.hero-inicio__fichas-mas')).toHaveText('+3');
      await page.waitForTimeout(200);
      const m = await page.evaluate(() => {
        const caja = (s) => document.querySelector(s).getBoundingClientRect();
        return {
          cifraYOjo: caja('#saldo-total .hero-inicio__cifra').right <= caja('#saldo-ojo').left + 1,
          ojoDentro: caja('#saldo-ojo').right <= window.innerWidth,
          enteros: [...document.querySelectorAll('#saldo-partes b')].every(x => x.getBoundingClientRect().right <= x.closest('.ini-parte').getBoundingClientRect().right),
          sobra: document.documentElement.scrollWidth - document.documentElement.clientWidth,
        };
      });
      expect(m).toEqual({ cifraYOjo: true, ojoDentro: true, enteros: true, sobra: 0 });
    });
  }

  test('a 320px el saldo de mil millones cabe', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 700 });
    await abrir(page, estado({ cuentas: [{ ...CUENTAS[0], saldo: 1_234_567_890 }], compromisos: [] }));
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

// ADR 314: lo que puedes gastar en grande, y debajo el total y dónde está, en los tres niveles.
test.describe('la figura de la portada (ADR 308 y 314)', () => {
  test.use({ viewport: { width: 390, height: 844 } });

  const banco = (id, nombre, saldo) => ({ id, nombre, banco: nombre, tipo: nombre === 'Efectivo' ? 'Efectivo' : 'Ahorros', saldo, activa: true, fechaCreacion: '2025-01-01T00:00:00.000Z' });
  const ver = async (page, nivel, o) => { await abrir(page, { ...estado(o), config: { ...estado(o).config, nivel } }); };

  for (const nivel of ['principiante', 'intermedio', 'avanzado']) {
    test(`${nivel}: en grande lo que puede gastar, debajo el total y un banco en cada ficha`, async ({ page }) => {
      await ver(page, nivel, { cuentas: [banco('a', 'Bancolombia', 5_300_000), banco('b', 'Davivienda', 1_850_000)] });
      await expect(page.locator('#hero-saldo-label')).toHaveText('Puedes gastar');
      await expect(page.locator('#saldo-total')).toHaveText('$5.014.084');
      const dice = page.locator('#panel-falta .ini-dice');
      await expect(dice).toContainText(nivel === 'principiante' ? /Recuerda: debes pagar \$2\.135\.916 hasta el\s\d+\. No te gastes ese dinero\./ : /Es lo que te queda al descontar los \$2\.135\.916 que debes pagar hasta el\s\d+\./);
      // Nadie los ha pagado: Finko no puede decir que ya los descontó.
      await expect(page.locator('#sec-dash')).not.toContainText(/descontamos|descontad|Después de tus pagos/i);
      // Cuánto es por día, solo en Principiante.
      await expect(dice.getByText('para cada día')).toHaveCount(nivel === 'principiante' ? 1 : 0);
      await expect(page.locator('#saldo-partes .ini-parte')).toContainText(['En total tienes', 'Bancolombia', 'Davivienda']);
      await expect(page.locator('#saldo-partes b')).toHaveText(['$7.150.000', '$5.300.000', '$1.850.000']);
    });
  }

  test('todo en un banco lo dice en un renglón que lleva a Mis cuentas, y sin pagos no se repite el total', async ({ page }) => {
    await ver(page, 'intermedio', { cuentas: [banco('a', 'Bancolombia', 5_300_000)], compromisos: [] });
    await expect(page.locator('#saldo-total')).toHaveText('$5.300.000');
    await expect(page.locator('#hero-saldo-label')).toHaveText('En total tienes');
    await expect(page.locator('#panel-falta')).toHaveText(/^\s*Anota tus pagos y te decimos cuánto de esto puedes gastar\.\s*$/);
    await expect(page.locator('#saldo-partes .ini-parte')).toHaveText(/^\s*Todo está en Bancolombia\s*$/);
    await page.locator('#saldo-partes .ini-parte').click();
    await expect(page.locator('#sec-tesoreria.active')).toBeVisible();
  });

  test('el fondo que está en un CDT cuenta en el total, dice hasta cuándo y deja cambiar la respuesta (ADR 270 D9)', async ({ page }) => {
    // Con su versión: sin ella, la migración de los datos viejos quita la respuesta del fondo.
    await ver(page, 'intermedio', { _version: 61, config: { ultimaVersionVista: 9999 }, cuentas: [banco('a', 'Nequi', 9_000_000)], ahorro: { fondoEmergencia: { activo: true, metaMeses: 3, montoActual: 2_000_000, acceso: 'fecha', accesoHasta: '2099-03-15' }, aportes: [] } });
    await expect(page.locator('#saldo-partes .ini-parte--total b')).toHaveText('$9.000.000');
    const fondo = page.locator('#saldo-partes .ini-partes .ini-parte--fondo');
    await expect(fondo).toContainText('En un CDT hasta el 15 de marzo de 2099');
    await expect(page.locator('#saldo-total')).toHaveText('$4.864.084');
    await fondo.click();
    await expect(page.locator('#modal-inicio-plan[data-open]')).toBeVisible();
  });
});

test.describe('INI.7b - los pagos de Inicio (ADR 284 D2, ADR 309)', () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test('uno a la vista, con su valor y su botón; "Ver todos" los trae y ofrece marcar varios juntos', async ({ page }) => {
    await abrir(page);
    const lista = page.locator('#panel-atencion-hoy');
    await expect.poll(async () => (await cuantas(page)).slice(0, 2)).toEqual([['urgente', 1], ['pendientes', 3]]);
    await expect(lista.locator('.gru-cosa__que')).toHaveText('Arriendo');
    await expect(lista.locator('.gru-franja')).toHaveText('Venció ayer');
    await expect(lista.locator('.gru-cosa__monto')).toHaveText('$1.350.000');
    await expect(lista.locator('.res-boton')).toHaveText(['Ya lo pagué', 'Ahora no']);
    // Lo que queda: 3.894.400 menos 2.135.916.
    await expect(page.locator('#hero-saldo-label')).toHaveText('Puedes gastar');
    await expect(page.locator('#saldo-total')).toHaveText('$1.758.484');
    const m = await page.evaluate(() => ({
      altos: [...document.querySelectorAll('#panel-atencion-hoy :is(a, button)')].map(b => Math.round(b.getBoundingClientRect().height)),
      sobra: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      cifras: getComputedStyle(document.querySelector('#panel-atencion-hoy .gru-cosa__monto')).fontVariantNumeric,
    }));
    for (const alto of m.altos) expect(alto).toBeGreaterThanOrEqual(44);
    expect(m.sobra).toBe(0);
    // En Onest, el 1 de ancho fijo deja huecos en una cifra grande (ADR 301 D1).
    expect(m.cifras).toBe('proportional-nums');

    const hoja = await verTodos(page, 'pendientes');
    await expect(hoja.locator('.res-textos p')).toHaveText(['El plan Claro vence hoy', 'Netflix vence hoy', /^El colegio vence el\sjueves/]);
    await expect(hoja.locator('.res-monto').first()).toHaveText('$65.000');
    await expect(hoja.locator('a[href="#agenda"]')).toContainText('4 pagos hasta el 30');
    await expect(hoja.locator('a[href="#agenda"]')).toContainText('$2.135.916');
    await hoja.getByRole('button', { name: 'Marcar varios pagos juntos' }).click();
    await expect(page.locator('#modal-resolver[data-open]')).toHaveCount(0);
    await expect(page.locator('#modal-pago-lote')).toHaveAttribute('data-open', '');
    await expect(page.locator('#modal-pago-lote .lote-row__check:checked')).toHaveCount(3);
  });

  test('el botón de un pago lo paga solo a él y se puede deshacer (ADR 277 D2)', async ({ page }) => {
    await abrir(page);
    // Netflix es el segundo: se deja el plan Claro para llegar a él.
    await ficha(page, 'pendientes').click();
    await cosa(page).getByRole('button', { name: /^Ahora no/ }).click();
    const fila = cosa(page).filter({ hasText: 'Netflix' });
    const boton = fila.getByRole('button', { name: /^Ya lo pagué/ });
    // TEL.1c (ADR 199 D18): el nombre empieza por lo que se ve.
    await expect(boton).toHaveAttribute('aria-label', 'Ya lo pagué. Netflix vence hoy');
    await boton.click();
    const hoja = page.locator('#modal-fijo[data-open]');
    await expect(hoja).toBeVisible();
    await expect(page.locator('#modal-pago-lote[data-open]')).toHaveCount(0);
    await hoja.locator('[data-action="fijo-con"]').first().click();
    await expect(page.locator('.fk-toast')).toContainText('Pagaste Netflix');
    await expect(fila).toHaveCount(0);
    await page.locator('.fk-toast__accion', { hasText: 'Deshacer' }).click();
    await expect(fila).toHaveCount(1);
  });
});

test.describe('INI.2c - la hoja "Pagos para hoy" (ADR 152 D5; GAS.20f, ADR 209 D12)', () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test('cada pago va en el papel con su logo y su estado; "Pagas en total" y "Sale de"', async ({ page }) => {
    await abrir(page);
    await abrirLote(page);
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
    await abrirLote(page);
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
    await abrirLote(page);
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
    await abrirLote(page);
    const hoja = page.locator('#modal-pago-lote');
    await hoja.locator('[data-action="compromisos-confirmar-lote"]').click();
    await expect(hoja).not.toHaveAttribute('data-open', '');
    await expect(page.locator('.modal--cuenta-pago')).toHaveCount(0);
    await expect(page.locator('#panel-atencion-hoy')).not.toContainText('pagos para hoy');
    // Bancolombia queda en $726.600; las tres suman esto. Lo que puede gastar no
    // cambia: ya contaba esos pagos (ADR 314).
    await expect(page.locator('#saldo-partes .ini-parte--total b')).toHaveText('$2.440.500');
    await expect(page.locator('#saldo-total')).toHaveText('$1.758.484');
    expect(await saldosDe(page)).toEqual([1_373_900, 726_600, 340_000]);
  });
});

test.describe('INI.2e - "Completa el pago" (ADR 152 D7)', () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test('Bogotá no alcanza: Nequi completa los $80.000 y el pago sale de las dos', async ({ page }) => {
    await abrir(page);
    await abrirLote(page);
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
    // El pago sale de los bancos y el total lo dice.
    await expect(page.locator('#saldo-partes .ini-parte--total b')).toHaveText('$2.440.500');
    expect(await saldosDe(page)).toEqual([0, 2_180_500, 260_000]);
  });

  test('volver desde "Completa el pago" regresa a la cuenta con Bogotá marcada', async ({ page }) => {
    await abrir(page);
    await abrirLote(page);
    await page.locator('#modal-pago-lote [data-action="compromisos-lote-cuenta"]').click();
    await page.locator('.modal--cuenta-pago .cuenta-pago__opcion').nth(0).click();
    await page.locator('.modal--cuenta-pago [data-role="confirmar"]').click();
    await page.locator('.modal--completar [data-role="volver"]').click();
    await expect(page.locator('.modal--completar')).toHaveCount(0);
    await expect(page.locator('.modal--cuenta-pago input[name="cuentaId"]:checked')).toHaveValue('c1');
    await expect(page.locator('.modal--cuenta-pago .cuenta-pago__falta')).toBeVisible();
  });
});

test.describe('INI.2f - "Estás al día" (ADR 284 D4)', () => {
  test.use({ viewport: { width: 390, height: 844 } });

  // Pagado el 10: no queda nada en noviembre.
  const PAGADO = { id: 'g9', descripcion: 'Seguro', categoria: 'Servicios', monto: 90_000, fecha: '2026-11-10', cuentaId: 'c1', compromisoId: 'k9', fechaCreacion: '2026-11-10T15:00:00.000Z' };
  const alDia = () => estado({ compromisos: [fijo('k9', 'Seguro', 90_000, 10)], gastos: [PAGADO] });

  for (const [ancho, letra] of [[320, 16], [320, 20.8], [412, 16]]) {
    test(`a ${ancho} con la letra a ${letra}, lo dice y nada se sale`, async ({ page }) => {
      await page.setViewportSize({ width: ancho, height: 640 });
      await abrir(page, alDia());
      await page.addStyleTag({ content: `html { font-size: ${letra}px; }` });
      await expect(page.locator('#atencion-hoy-titulo')).toHaveText('Estás al día');
      // Nada por resolver: si algo sale, es un consejo.
      await expect(ficha(page, 'urgente')).toHaveCount(0);
      await expect(ficha(page, 'pendientes')).toHaveCount(0);
      const sobra = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      expect(sobra).toBe(0);
    });
  }

  test('escritorio no cambia: no sale', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await abrir(page, estado({ compromisos: [] }));
    await expect(page.locator('#panel-atencion-hoy')).toBeHidden();
  });
});
