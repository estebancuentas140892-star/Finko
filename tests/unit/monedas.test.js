/**
 * MON.1 (ADR 222): gastos fijos en cualquier moneda. El catálogo sale de
 * Intl y de la fuente de tasas; la tasa se guarda centralizada con su fecha
 * y su fuente; cada pago guarda moneda, valor original, tasa, fecha de la
 * tasa, lo estimado y lo que de verdad te cobraron, y nunca se recalcula.
 */
import { describe, it, expect, beforeEach, afterEach, vi, onTestFinished } from 'vitest';
import { S, createInitialState } from '../../modules/core/state.js';
import {
  MONEDA_BASE, esCodigoMoneda, infoMoneda, catalogoMonedas, leerDecimal, redondearEnMoneda,
  pesosDe, textoEnMoneda, textoTasa, esFijoEnOtraMoneda,
} from '../../modules/infra/monedas.js';
import {
  cotizacionValida, estadoCotizacion, debeConsultarse, textoCotizacion, leerTasaDeRespuesta,
  codigosDeCatalogo, consultarTasa, cotizacionDe, guardarCotizacion, guardarTasaEscrita,
  actualizarCotizaciones, actualizarCatalogo, codigosGuardados, historialDe, cotizacionEnFecha, HISTORIAL_MAX,
} from '../../modules/infra/cotizaciones.js';
import { reiniciarFuentes } from '../../modules/infra/fuentes.js';
import { normalizarCompromiso, validarCompromiso } from '../../modules/dominio/compromisos/logic.js';
import { aplicarPagosCompromisos, anotarPagadoPorFuera, cambioDelPago } from '../../modules/infra/pago-compromiso.js';
import { pedirCobroEnMoneda } from '../../modules/ui/cobro-moneda.js';
import { htmlDetalleFijo } from '../../modules/dominio/compromisos/views/detalle.js';
import { renderFormGastoFijo } from '../../modules/dominio/compromisos/views/formularios.js';

// Las pruebas con fechas de 2026 dejan el reloj en ese año.
const en2026 = () => { vi.setSystemTime(new Date(2026, 11, 20, 12)); onTestFinished(() => { vi.useRealTimers(); }); };

const AHORA = Date.parse('2026-12-16T15:00:00Z');

// Los contadores de la capa de fuentes (tope, fallos) son de la sesión: cada
// prueba empieza de cero.
beforeEach(() => { reiniciarFuentes(); });

/** Un fetch falso: responde según la ruta pedida, o falla. */
function fetchFalso(tabla, pedidas = []) {
  return async (url) => {
    pedidas.push(url);
    const ruta = url.replace('https://api.frankfurter.dev/v2', '');
    if (!(ruta in tabla)) return { ok: false, status: 422, json: async () => ({ status: 422 }) };
    const r = tabla[ruta];
    if (r instanceof Error) throw r;
    return { ok: true, json: async () => r };
  };
}
const fila = (base, quote, rate, date = '2026-12-16') => [{ date, base, quote, rate }];

const TABLA = {
  '/rates?base=USD&quotes=COP&providers=BANREP': fila('USD', 'COP', 3505.18),
  '/rates?base=USD&quotes=COP':                  fila('USD', 'COP', 3505.64),
  '/rates?base=EUR&quotes=COP':                  fila('EUR', 'COP', 4123.4567),
  '/rates?base=MXN&quotes=COP':                  fila('MXN', 'COP', 194.6, '2026-12-15'),
  '/rates?base=CLP&quotes=COP':                  fila('CLP', 'COP', 3.8123),
  '/rates?base=JPY&quotes=COP':                  fila('JPY', 'COP', 23.41),
};

describe('el catálogo de monedas', () => {
  it('reconoce monedas ISO y deja fuera metales, unidades y basura', () => {
    expect(esCodigoMoneda('EUR')).toBe(true);
    expect(esCodigoMoneda('mxn')).toBe(true);
    expect(esCodigoMoneda('XAU')).toBe(false);
    expect(esCodigoMoneda('XYZ')).toBe(false);
    expect(esCodigoMoneda('EU')).toBe(false);
    expect(esCodigoMoneda('')).toBe(false);
  });

  it('cada moneda trae nombre, símbolo, decimales y región', () => {
    expect(infoMoneda('EUR')).toMatchObject({ codigo: 'EUR', simbolo: '€', decimales: 2, region: 'Unión Europea' });
    expect(infoMoneda('USD').nombre.toLowerCase()).toContain('dólar');
    expect(infoMoneda('CLP').decimales).toBe(0);
    expect(infoMoneda('JPY').decimales).toBe(0);
    expect(infoMoneda('KWD').decimales).toBe(3);
  });

  it('las frecuentes primero, el resto por nombre, sin COP ni códigos raros', () => {
    const { frecuentes, otras } = catalogoMonedas(['COP', 'XAU', 'PYG', 'EUR', 'BOB']);
    expect(frecuentes.map(m => m.codigo).slice(0, 4)).toEqual(['USD', 'EUR', 'MXN', 'CLP']);
    expect(otras.map(m => m.codigo)).toEqual(expect.arrayContaining(['PYG', 'BOB']));
    expect([...frecuentes, ...otras].some(m => m.codigo === MONEDA_BASE || m.codigo === 'XAU')).toBe(false);
    const nombres = otras.map(m => m.nombre);
    expect(nombres).toEqual([...nombres].sort((a, b) => a.localeCompare(b, 'es')));
  });

  it('del /currencies se queda con monedas vigentes', () => {
    const respuesta = [
      { iso_code: 'EUR', type: 'currency', end_date: '2026-12-16' },
      { iso_code: 'PYG', type: 'currency' },
      { iso_code: 'BTC', type: 'crypto' },
      { iso_code: 'VEF', type: 'currency', end_date: '2018-08-20' },
      { iso_code: 'XAU', type: 'currency' },
    ];
    expect(codigosDeCatalogo(respuesta, '2026-12-16')).toEqual(['EUR', 'PYG']);
    expect(codigosDeCatalogo({ status: 422 }, '2026-12-16')).toEqual([]);
  });
});

describe('precisión decimal', () => {
  it('lee como escribe una persona en Colombia, sin redondear', () => {
    expect(leerDecimal('15,99')).toBe(15.99);
    expect(leerDecimal('15.99')).toBe(15.99);
    expect(leerDecimal('1.234,50')).toBe(1234.5);
    expect(leerDecimal('4.000')).toBe(4000);
    expect(leerDecimal('3,8123')).toBe(3.8123);
    expect(leerDecimal('0')).toBeNull();
    expect(leerDecimal('')).toBeNull();
  });

  it('valor por tasa, sin redondeos en el camino: a centavos al final', () => {
    expect(pesosDe(15.99, 4123.4567)).toBe(65934.07);
    expect(pesosDe(0.1, 0.2)).toBe(0.02);
    expect(pesosDe(15_000, 3.8123)).toBe(57184.5);
    expect(pesosDe(15.99, 0)).toBe(0);
  });

  it('cada moneda con sus decimales', () => {
    expect(redondearEnMoneda(10.456, 'USD')).toBe(10.46);
    expect(redondearEnMoneda(1500.6, 'CLP')).toBe(1501);
    expect(redondearEnMoneda(1.23456, 'KWD')).toBe(1.235);
    expect(textoEnMoneda(15.99, 'USD')).toBe('USD 15,99');
    expect(textoEnMoneda(1500, 'JPY')).toBe('JPY 1.500');
    expect(textoTasa(3505.18)).toBe('$3.505,18');
    expect(textoTasa(3.8123)).toBe('$3,8123');
  });
});

describe('las tasas: consultar', () => {
  it('USD sin la TRM de datos.gov.co: la del Banco de la República en Frankfurter', async () => {
    const pedidas = [];
    const c = await consultarTasa('USD', { fetchFn: fetchFalso(TABLA, pedidas), ahora: AHORA });
    expect(c).toMatchObject({ tasa: 3505.18, fecha: '2026-12-16', fuente: 'BANREP', indirecta: false });
    expect(pedidas).toHaveLength(2);
    expect(pedidas[0]).toContain('https://www.datos.gov.co/resource/32sa-8pi3.json');
  });

  it('USD sin TRM: la referencia de Frankfurter', async () => {
    const { ['/rates?base=USD&quotes=COP&providers=BANREP']: _, ...sinTrm } = TABLA;
    expect(await consultarTasa('USD', { fetchFn: fetchFalso(sinTrm), ahora: AHORA }))
      .toMatchObject({ tasa: 3505.64, fuente: 'frankfurter', indirecta: false });
  });

  it.each([
    ['EUR', 4123.4567, '2026-12-16'],
    ['MXN', 194.6, '2026-12-15'],
    ['CLP', 3.8123, '2026-12-16'],
    ['JPY', 23.41, '2026-12-16'],
  ])('%s a pesos: directa, con su fecha', async (codigo, tasa, fecha) => {
    expect(await consultarTasa(codigo, { fetchFn: fetchFalso(TABLA), ahora: AHORA }))
      .toEqual({ tasa, fecha, consultada: new Date(AHORA).toISOString(), fuente: 'frankfurter', indirecta: false });
  });

  it('sin tasa directa: cruza por el dólar y lo marca como indirecta', async () => {
    en2026();
    const tabla = { ...TABLA, '/rates?base=BOB&quotes=USD': fila('BOB', 'USD', 0.1447, '2026-12-15') };
    const c = await consultarTasa('BOB', { fetchFn: fetchFalso(tabla), ahora: AHORA });
    expect(c.indirecta).toBe(true);
    expect(c.tasa).toBeCloseTo(0.1447 * 3505.18, 10);
    expect(c.fecha).toBe('2026-12-15');
    expect(textoCotizacion(c)).toBe('Tasa del 15 de dic, por el dólar');
  });

  it('el cruce con fechas que no casan no da tasa', async () => {
    const tabla = { ...TABLA, '/rates?base=BOB&quotes=USD': fila('BOB', 'USD', 0.1447, '2026-11-20') };
    expect(await consultarTasa('BOB', { fetchFn: fetchFalso(tabla), ahora: AHORA })).toBeNull();
  });

  it('sin conexión, error o respuesta rara: null, nunca una tasa inventada', async () => {
    expect(await consultarTasa('EUR', { fetchFn: fetchFalso({ '/rates?base=EUR&quotes=COP': new TypeError('Failed to fetch') }) })).toBeNull();
    expect(await consultarTasa('EUR', { fetchFn: fetchFalso({}) })).toBeNull();
    expect(await consultarTasa('EUR', { fetchFn: fetchFalso({ '/rates?base=EUR&quotes=COP': fila('EUR', 'COP', 0) }) })).toBeNull();
    expect(await consultarTasa('EUR', { fetchFn: fetchFalso({ '/rates?base=EUR&quotes=COP': { status: 422 } }) })).toBeNull();
    expect(await consultarTasa('COP', { fetchFn: fetchFalso(TABLA) })).toBeNull();
    expect(await consultarTasa('XYZ', { fetchFn: fetchFalso(TABLA) })).toBeNull();
  });

  it('leerTasaDeRespuesta toma la fila de esa moneda', () => {
    expect(leerTasaDeRespuesta(fila('EUR', 'COP', 4100), 'EUR')).toEqual({ tasa: 4100, fecha: '2026-12-16' });
    expect(leerTasaDeRespuesta(fila('EUR', 'USD', 1.17), 'EUR')).toBeNull();
    expect(leerTasaDeRespuesta(null, 'EUR')).toBeNull();
  });
});

describe('las tasas: guardar y saber si están al día', () => {
  beforeEach(() => { Object.assign(S, createInitialState()); });
  afterEach(() => { delete globalThis.navigator.__onLine; });

  it('reciente, desactualizada (fin de semana largo o festivo) o sin tasa', () => {
    expect(estadoCotizacion({ tasa: 4100, fecha: '2026-12-12' }, '2026-12-16')).toBe('reciente');
    expect(estadoCotizacion({ tasa: 4100, fecha: '2026-12-11' }, '2026-12-16')).toBe('desactualizada');
    expect(estadoCotizacion(null, '2026-12-16')).toBe('sin-tasa');
    expect(estadoCotizacion({ tasa: 0, fecha: '2026-12-16' }, '2026-12-16')).toBe('sin-tasa');
  });

  it('no se pregunta más de una vez cada 12 horas', () => {
    const c = { tasa: 4100, fecha: '2026-12-15', consultada: '2026-12-16T10:00:00Z' };
    expect(debeConsultarse(c, Date.parse('2026-12-16T20:00:00Z'))).toBe(false);
    expect(debeConsultarse(c, Date.parse('2026-12-16T23:00:00Z'))).toBe(true);
    expect(debeConsultarse(null)).toBe(true);
  });

  it('INT.2: la tasa de referencia de hoy (o de mañana) no se vuelve a pedir; la escrita sí', () => {
    const ahora = new Date(2026, 11, 16, 23, 0).getTime();
    const antes = new Date(2026, 11, 16, 6, 0).toISOString();
    expect(debeConsultarse({ tasa: 4100, fecha: '2026-12-16', consultada: antes, fuente: 'frankfurter' }, ahora)).toBe(false);
    expect(debeConsultarse({ tasa: 3505, fecha: '2026-12-17', consultada: antes, fuente: 'BANREP' }, ahora)).toBe(false);
    expect(debeConsultarse({ tasa: 4100, fecha: '2026-12-16', consultada: antes, fuente: 'usuario' }, ahora)).toBe(true);
  });

  it('nunca guarda una tasa en cero ni sin fecha', () => {
    expect(guardarCotizacion('EUR', { tasa: 0, fecha: '2026-12-16' })).toBe(false);
    expect(guardarCotizacion('EUR', { tasa: 4100, fecha: '' })).toBe(false);
    expect(cotizacionDe('EUR')).toBeNull();
    expect(cotizacionValida({ tasa: -1, fecha: '2026-12-16' })).toBe(false);
  });

  it('una sola consulta por moneda, aunque la pidan varios fijos', async () => {
    const pedidas = [];
    const r = await actualizarCotizaciones(['EUR', 'eur', 'EUR', 'COP'], { fetchFn: fetchFalso(TABLA, pedidas), ahora: AHORA });
    expect(r).toEqual({ actualizadas: ['EUR'], fallidas: [] });
    expect(pedidas).toHaveLength(1);
    expect(cotizacionDe('EUR')).toMatchObject({ tasa: 4123.4567, fecha: '2026-12-16', fuente: 'frankfurter' });
    // Recién pedida: no vuelve a consultar.
    await actualizarCotizaciones(['EUR'], { fetchFn: fetchFalso(TABLA, pedidas), ahora: AHORA + 3_600_000 });
    expect(pedidas).toHaveLength(1);
  });

  it('con un error de conexión, la última tasa válida se queda', async () => {
    guardarCotizacion('EUR', { tasa: 4000, fecha: '2026-12-10', consultada: '2026-12-10T12:00:00Z' });
    const r = await actualizarCotizaciones(['EUR'], { fetchFn: fetchFalso({ '/rates?base=EUR&quotes=COP': new TypeError('red') }), ahora: AHORA });
    expect(r.fallidas).toEqual(['EUR']);
    expect(cotizacionDe('EUR')).toMatchObject({ tasa: 4000, fecha: '2026-12-10' });
    expect(estadoCotizacion(cotizacionDe('EUR'), '2026-12-16')).toBe('desactualizada');
  });

  it('sin conexión ni siquiera lo intenta', async () => {
    const pedidas = [];
    const onLine = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(globalThis.navigator), 'onLine');
    Object.defineProperty(globalThis.navigator, 'onLine', { configurable: true, get: () => false });
    try {
      const r = await actualizarCotizaciones(['EUR'], { fetchFn: fetchFalso(TABLA, pedidas), ahora: AHORA });
      expect(r).toEqual({ actualizadas: [], fallidas: ['EUR'] });
      expect(pedidas).toHaveLength(0);
    } finally {
      delete globalThis.navigator.onLine;
      if (onLine) Object.defineProperty(Object.getPrototypeOf(globalThis.navigator), 'onLine', onLine);
    }
  });

  it('la tasa escrita a mano queda como de la persona y de hoy', () => {
    expect(guardarTasaEscrita('MXN', 200)).toBe(true);
    expect(cotizacionDe('MXN')).toMatchObject({ tasa: 200, fuente: 'usuario' });
    expect(textoCotizacion(cotizacionDe('MXN'))).toMatch(/^Tasa que escribiste el /);
    expect(guardarTasaEscrita('MXN', 0)).toBe(false);
  });

  it('INT.1: con los servicios externos apagados no sale ningún pedido y lo guardado queda', async () => {
    guardarCotizacion('EUR', { tasa: 4000, fecha: '2026-12-10', consultada: '2026-12-10T12:00:00Z' });
    S.config.serviciosExternos = false;
    const pedidas = [];
    expect(await actualizarCotizaciones(['EUR', 'USD'], { fetchFn: fetchFalso(TABLA, pedidas), ahora: AHORA }))
      .toEqual({ actualizadas: [], fallidas: ['EUR', 'USD'] });
    expect(await actualizarCatalogo({ fetchFn: fetchFalso(TABLA, pedidas), ahora: AHORA })).toBe(false);
    expect(await consultarTasa('EUR', { fetchFn: fetchFalso(TABLA, pedidas), ahora: AHORA })).toBeNull();
    expect(pedidas).toHaveLength(0);
    expect(cotizacionDe('EUR')).toMatchObject({ tasa: 4000 });
  });

  it('INT.1: tres fallos seguidos de la fuente la ponen en pausa y no se insiste', async () => {
    const pedidas = [];
    const caida = fetchFalso({ '/rates?base=EUR&quotes=COP': new TypeError('red') }, pedidas);
    await actualizarCotizaciones(['EUR'], { fetchFn: caida, ahora: AHORA });
    await actualizarCotizaciones(['EUR'], { fetchFn: caida, ahora: AHORA });
    await actualizarCotizaciones(['EUR'], { fetchFn: caida, ahora: AHORA });
    // Cada intento pide la directa (falla la red) y el cruce por el dólar (un
    // 422, que no cuenta como fallo); el tercer fallo corta el cruce.
    expect(pedidas).toHaveLength(5);
    const r = await actualizarCotizaciones(['EUR'], { fetchFn: fetchFalso(TABLA, pedidas), ahora: AHORA + 60_000 });
    expect(r.fallidas).toEqual(['EUR']);
    expect(pedidas).toHaveLength(5);
    // Pasada la pausa, vuelve a intentar.
    await actualizarCotizaciones(['EUR'], { fetchFn: fetchFalso(TABLA, pedidas), ahora: AHORA + 31 * 60_000 });
    expect(pedidas).toHaveLength(6);
    expect(cotizacionDe('EUR')).toMatchObject({ tasa: 4123.4567 });
  });

  it('el catálogo se guarda y se refresca a lo sumo cada semana', async () => {
    const pedidas = [];
    const tabla = { '/currencies': [{ iso_code: 'EUR', type: 'currency' }, { iso_code: 'PYG', type: 'currency' }] };
    expect(await actualizarCatalogo({ fetchFn: fetchFalso(tabla, pedidas), ahora: AHORA })).toBe(true);
    expect(codigosGuardados()).toEqual(['EUR', 'PYG']);
    expect(await actualizarCatalogo({ fetchFn: fetchFalso(tabla, pedidas), ahora: AHORA + 86_400_000 })).toBe(false);
    expect(pedidas).toHaveLength(1);
  });
});

describe('INT.2: el historial de tasas', () => {
  beforeEach(() => { Object.assign(S, createInitialState()); });

  it('guarda una tasa de referencia por fecha, en orden', () => {
    guardarCotizacion('USD', { tasa: 3500, fecha: '2026-12-15', fuente: 'BANREP' });
    guardarCotizacion('USD', { tasa: 3480, fecha: '2026-12-12', fuente: 'BANREP' });
    guardarCotizacion('USD', { tasa: 3510, fecha: '2026-12-15', fuente: 'BANREP' });
    expect(historialDe('USD')).toEqual([
      { fecha: '2026-12-12', tasa: 3480, fuente: 'BANREP', indirecta: false },
      { fecha: '2026-12-15', tasa: 3510, fuente: 'BANREP', indirecta: false },
    ]);
    expect(cotizacionDe('USD')).toMatchObject({ tasa: 3510, fecha: '2026-12-15' });
  });

  it('la tasa escrita a mano no entra al historial', () => {
    guardarCotizacion('EUR', { tasa: 4100, fecha: '2026-12-15', fuente: 'frankfurter' });
    guardarTasaEscrita('EUR', 4300);
    expect(historialDe('EUR').map(c => c.tasa)).toEqual([4100]);
    expect(cotizacionDe('EUR')).toMatchObject({ tasa: 4300, fuente: 'usuario' });
  });

  it('conserva las últimas HISTORIAL_MAX', () => {
    for (let i = 0; i < HISTORIAL_MAX + 10; i++) {
      const fecha = new Date(Date.UTC(2026, 0, 1) + i * 86_400_000).toISOString().slice(0, 10);
      guardarCotizacion('MXN', { tasa: 190 + i, fecha, fuente: 'frankfurter' });
    }
    const h = historialDe('MXN');
    expect(h).toHaveLength(HISTORIAL_MAX);
    expect(h[0].tasa).toBe(200);
  });

  it('la tasa de un día pasado: la del último día publicado, sin red', () => {
    guardarCotizacion('USD', { tasa: 3480, fecha: '2026-12-11', fuente: 'BANREP' });
    guardarCotizacion('USD', { tasa: 3510, fecha: '2026-12-15', fuente: 'BANREP' });
    expect(cotizacionEnFecha('USD', '2026-12-13')).toMatchObject({ tasa: 3480, fecha: '2026-12-11' });
    expect(cotizacionEnFecha('USD', '2026-12-15')).toMatchObject({ tasa: 3510 });
    // Más de 4 días sin tasa, antes de la primera o una fecha rara: no hay.
    expect(cotizacionEnFecha('USD', '2026-12-25')).toBeNull();
    expect(cotizacionEnFecha('USD', '2026-12-01')).toBeNull();
    expect(cotizacionEnFecha('USD', 'ayer')).toBeNull();
    expect(cotizacionEnFecha('EUR', '2026-12-15')).toBeNull();
  });
});

const datos = (extra = {}) => ({
  tipo: 'fijo', descripcion: 'Spotify', categoria: 'Streaming', monto: '60000', frecuencia: 'Mensual', diaPago: '5', ...extra,
});

describe('el fijo en otra moneda (normalizar y validar)', () => {
  it('guarda moneda, valor, tasa con su fecha y fuente; monto son los pesos estimados', () => {
    expect(normalizarCompromiso(datos({ moneda: 'EUR', monto: '', montoOriginal: '10,99', tasaCambio: '4.123,4567', tasaFecha: '2026-12-16', tasaFuente: 'frankfurter' })))
      .toMatchObject({ moneda: 'EUR', montoOriginal: 10.99, tasaCambio: 4123.4567, tasaFecha: '2026-12-16', tasaFuente: 'frankfurter', tasaIndirecta: false, monto: 45316.79 });
  });

  it('en pesos: todo lo de moneda en null y el monto escrito, como siempre', () => {
    expect(normalizarCompromiso(datos())).toMatchObject({ moneda: null, montoOriginal: null, tasaCambio: null, monto: 60_000 });
    expect(normalizarCompromiso(datos({ moneda: 'COP', montoOriginal: '15', tasaCambio: '4000' })))
      .toMatchObject({ moneda: null, montoOriginal: null, tasaCambio: null, monto: 60_000 });
  });

  it('valida la moneda, el valor y la tasa; en otra moneda no pide los pesos', () => {
    expect(validarCompromiso(datos({ moneda: 'EUR', monto: '', montoOriginal: '10,99', tasaCambio: '4100' }))).toEqual([]);
    expect(validarCompromiso(datos({ moneda: 'XYZ', monto: '', montoOriginal: '10', tasaCambio: '4100' }))).toContain('Elige la moneda de la lista.');
    expect(validarCompromiso(datos({ moneda: 'MXN', monto: '', montoOriginal: '', tasaCambio: '200' })))
      .toEqual(['Escribe cuánto te cobran en MXN. Por ejemplo: 15,99']);
    expect(validarCompromiso(datos({ moneda: 'MXN', monto: '', montoOriginal: '300', tasaCambio: '' }))[0]).toMatch(/^Escribe a cuánto está el /);
    expect(validarCompromiso(datos({ moneda: 'COP', monto: '' }))).toContain('Escribe cuánto pagas. Por ejemplo: 85.000');
  });
});

describe('cada cobro: estimado, real y la tasa de ese día', () => {
  const SPOTIFY = {
    id: 'k1', descripcion: 'Spotify', tipo: 'fijo', categoria: 'Streaming', moneda: 'EUR', montoOriginal: 10.99,
    tasaCambio: 4000, tasaFecha: '2026-11-14', tasaFuente: 'frankfurter', tasaIndirecta: false, monto: 43_960,
    frecuencia: 'Mensual', diaPago: 16, activo: true, fechaCreacion: '2026-11-01T12:00:00.000Z',
  };
  const AGUA = { id: 'k2', descripcion: 'Agua', tipo: 'fijo', categoria: 'Servicios', monto: 80_000, moneda: null, montoOriginal: null, tasaCambio: null, frecuencia: 'Mensual', diaPago: 10, activo: true, fechaCreacion: '2026-11-01T12:00:00.000Z' };
  const COT = { tasa: 4123.4567, fecha: '2026-12-16', fuente: 'frankfurter', indirecta: false };
  const pagos = (id) => S.gastos.filter(g => g.compromisoId === id).sort((a, b) => a.fecha.localeCompare(b.fecha));

  beforeEach(() => {
    Object.assign(S, createInitialState());
    S.cuentas = [
      { id: 'c1', nombre: 'Bancolombia', banco: 'Otro', tipo: 'Ahorros', saldo: 1_000_000, activa: true, fechaCreacion: '2025-01-01T00:00:00.000Z' },
      { id: 'c2', nombre: 'Nu', banco: 'Otro', tipo: 'Ahorros', saldo: 1_000_000, activa: true, fechaCreacion: '2025-01-01T00:00:00.000Z' },
    ];
    S.compromisos = [{ ...SPOTIFY }, { ...AGUA }];
    S.gastos = [];
  });

  it('esFijoEnOtraMoneda', () => {
    expect(esFijoEnOtraMoneda(SPOTIFY)).toBe(true);
    expect(esFijoEnOtraMoneda(AGUA)).toBe(false);
    expect(esFijoEnOtraMoneda({ ...SPOTIFY, tipo: 'deuda-entidad' })).toBe(false);
    expect(esFijoEnOtraMoneda({ ...SPOTIFY, moneda: 'COP' })).toBe(false);
  });

  it('cambioDelPago: valor original, tasa, fecha, estimado y período', () => {
    expect(cambioDelPago(SPOTIFY, { pesos: 46_000, total: 46_000, periodo: '2026-12-16', cotizacion: COT })).toEqual({
      moneda: 'EUR', montoOriginal: 10.99, tasaCambio: 4123.4567, tasaFecha: '2026-12-16', tasaIndirecta: false,
      montoEstimado: 45316.79, periodo: '2026-12-16',
    });
    expect(cambioDelPago(AGUA, { pesos: 80_000, total: 80_000 })).toBeNull();
    expect(cambioDelPago(SPOTIFY, { pesos: 1, total: 1, cotizacion: { tasa: 0 } })).toBeNull();
  });

  it('el pago guarda lo que de verdad te cobraron aparte de lo estimado', () => {
    aplicarPagosCompromisos([{ comp: S.compromisos[0], fecha: '2026-12-16', partes: [{ cuentaId: 'c1', monto: 46_500 }], cotizacion: COT }]);
    expect(pagos('k1')[0]).toMatchObject({
      monto: 46_500, montoEstimado: 45316.79, moneda: 'EUR', montoOriginal: 10.99,
      tasaCambio: 4123.4567, tasaFecha: '2026-12-16', tasaIndirecta: false,
      // Salda el vencimiento más viejo sin pagar (el de noviembre).
      periodo: '2026-11-16',
    });
    // El saldo baja con lo real, no con lo estimado.
    expect(S.cuentas[0].saldo).toBe(1_000_000 - 46_500);
    // El fijo propone esa tasa la próxima vez.
    expect(S.compromisos[0]).toMatchObject({ tasaCambio: 4123.4567, tasaFecha: '2026-12-16', monto: 45316.79, montoOriginal: 10.99 });
  });

  it('una tasa nueva no cambia los pagos de antes', () => {
    aplicarPagosCompromisos([{ comp: S.compromisos[0], fecha: '2026-11-16', partes: [{ cuentaId: 'c1', monto: 44_000 }], cotizacion: { tasa: 4000, fecha: '2026-11-16' } }]);
    aplicarPagosCompromisos([{ comp: S.compromisos[0], fecha: '2026-12-16', partes: [{ cuentaId: 'c1', monto: 46_500 }], cotizacion: COT }]);
    const [nov, dic] = pagos('k1');
    expect(nov).toMatchObject({ monto: 44_000, tasaCambio: 4000, tasaFecha: '2026-11-16', montoEstimado: 43_960, periodo: '2026-11-16' });
    expect(dic).toMatchObject({ monto: 46_500, tasaCambio: 4123.4567, periodo: '2026-12-16' });
  });

  it('repartido entre dos cuentas: el valor original y lo estimado se reparten', () => {
    aplicarPagosCompromisos([{ comp: S.compromisos[0], fecha: '2026-12-16', partes: [{ cuentaId: 'c1', monto: 23_000 }, { cuentaId: 'c2', monto: 23_000 }], cotizacion: COT }]);
    const partes = pagos('k1');
    expect(partes).toHaveLength(2);
    expect(partes.map(g => g.montoOriginal)).toEqual([5.5, 5.49]);
    expect(partes.reduce((a, g) => a + g.montoOriginal, 0)).toBeCloseTo(10.99, 10);
    expect(partes.reduce((a, g) => a + g.montoEstimado, 0)).toBeCloseTo(45316.79, 10);
    expect(partes.every(g => g.tasaCambio === 4123.4567 && g.moneda === 'EUR')).toBe(true);
  });

  it('varios períodos de una vez: el valor original por cada uno', () => {
    aplicarPagosCompromisos([{ comp: S.compromisos[0], fecha: '2026-12-16', partes: [{ cuentaId: 'c1', monto: 91_000 }], periodos: 2, cotizacion: COT }]);
    expect(pagos('k1')[0]).toMatchObject({ montoOriginal: 21.98, montoEstimado: 90633.58 });
  });

  it('sin tasa nueva, con la última del fijo', () => {
    aplicarPagosCompromisos([{ comp: S.compromisos[0], fecha: '2026-11-16', partes: [{ cuentaId: 'c1', monto: 43_960 }] }]);
    expect(pagos('k1')[0]).toMatchObject({ tasaCambio: 4000, tasaFecha: '2026-11-14', montoEstimado: 43_960 });
    expect(S.compromisos[0].tasaCambio).toBe(4000);
  });

  it('un fijo en pesos se paga igual que siempre', () => {
    aplicarPagosCompromisos([{ comp: S.compromisos[1], fecha: '2026-11-10', partes: [{ cuentaId: 'c1', monto: 80_000 }], cotizacion: COT }]);
    const pago = pagos('k2')[0];
    expect(pago.monto).toBe(80_000);
    for (const campo of ['moneda', 'montoOriginal', 'tasaCambio', 'montoEstimado', 'periodo']) expect(pago).not.toHaveProperty(campo);
    expect(S.compromisos[1]).toMatchObject({ monto: 80_000, tasaCambio: null });
  });

  it('pagado por fuera: con la última tasa del fijo', () => {
    const id = anotarPagadoPorFuera(S.compromisos[0], '2026-11-16');
    expect(S.gastos.find(g => g.id === id)).toMatchObject({ monto: 43_960, moneda: 'EUR', montoOriginal: 10.99, tasaCambio: 4000, periodo: '2026-11-16' });
  });

  it('INT.2: "pagado por fuera" usa la tasa de ese día si el historial la tiene', () => {
    guardarCotizacion('EUR', { tasa: 4050, fecha: '2026-11-13', fuente: 'frankfurter' });
    guardarCotizacion('EUR', { tasa: 4120, fecha: '2026-12-16', fuente: 'frankfurter' });
    const id = anotarPagadoPorFuera(S.compromisos[0], '2026-11-16');
    expect(S.gastos.find(g => g.id === id)).toMatchObject({
      monto: 44_509.5, montoEstimado: 44_509.5, moneda: 'EUR', montoOriginal: 10.99, tasaCambio: 4050, tasaFecha: '2026-11-13', periodo: '2026-11-16',
    });
  });

  it('la ficha dice la moneda, lo estimado y de dónde salió la tasa', () => {
    document.body.innerHTML = htmlDetalleFijo(S.compromisos[0], { prefijoMes: '2026-11' });
    const filaMoneda = document.querySelector('[data-paso="moneda"]');
    expect(filaMoneda.textContent).toContain('EUR 10,99 ≈ $43.960');
    document.body.innerHTML = htmlDetalleFijo(S.compromisos[1], { prefijoMes: '2026-11' });
    expect(document.querySelector('[data-paso="moneda"]')).toBeNull();
  });
});

describe('el formulario: pesos u otra moneda', () => {
  it('arranca en pesos, con "¿Te lo cobran en otra moneda?" y la lista de monedas', () => {
    Object.assign(S, createInitialState());
    S.config.cotizaciones = { tasas: {}, catalogo: { codigos: ['EUR', 'PYG', 'BOB'], consultado: '2026-12-16T00:00:00Z' } };
    document.body.innerHTML = renderFormGastoFijo();
    const form = document.querySelector('#form-gasto-fijo');
    expect(form.querySelector('[data-pregunta-id="monto"] [data-moneda="otra"]').textContent).toBe('¿Te lo cobran en otra moneda?');
    const bloque = form.querySelector('#gfijo-otra');
    expect(bloque.hidden).toBe(true);
    const select = bloque.querySelector('select[name="moneda"]');
    expect(select.value).toBe('COP');
    const grupos = [...select.querySelectorAll('optgroup')].map(g => g.label);
    expect(grupos).toEqual(['Las más usadas', 'Todas']);
    expect(select.querySelector('optgroup option').value).toBe('USD');
    expect([...select.querySelectorAll('optgroup')[1].querySelectorAll('option')].map(o => o.value)).toEqual(expect.arrayContaining(['PYG', 'BOB']));
    expect(bloque.querySelector('[name="montoOriginal"]').getAttribute('inputmode')).toBe('decimal');
    expect(bloque.querySelector('[name="tasaCambio"]')).not.toBeNull();
    expect(bloque.querySelector('[data-moneda="COP"]').textContent).toBe('Es en pesos');
  });
});

describe('"¿Cuánto te cobraron?"', () => {
  afterEach(() => { document.body.innerHTML = ''; });
  const FIJOS = [
    { id: 'a', descripcion: 'Spotify', moneda: 'EUR', montoOriginal: 10.99 },
    { id: 'b', descripcion: 'iCloud', moneda: 'USD', montoOriginal: 2.99 },
  ];
  const hoyISO = new Date().toISOString().slice(0, 10);

  it('una tasa por moneda, lo estimado por fijo y lo real que se puede corregir', async () => {
    const promesa = pedirCobroEnMoneda({ fijos: FIJOS, cotizaciones: {
      EUR: { tasa: 4100, fecha: hoyISO, fuente: 'frankfurter' },
      USD: { tasa: 3505.18, fecha: hoyISO, fuente: 'BANREP' },
    } });
    expect(document.querySelector('#cobro-real-0').value).toBe('45.059');
    expect(document.querySelector('#cobro-tasa-USD-fuente').textContent).toMatch(/^TRM del /);
    const real = document.querySelector('#cobro-real-0');
    real.value = '46.200';
    real.dispatchEvent(new Event('input', { bubbles: true }));
    // Cambiar la tasa del dólar no pisa lo que ya escribiste del otro.
    const tasa = document.querySelector('#cobro-tasa-USD');
    tasa.value = '3.600';
    tasa.dispatchEvent(new Event('input', { bubbles: true }));
    expect(document.querySelector('#cobro-real-0').value).toBe('46.200');
    expect(document.querySelector('#cobro-real-1').value).toBe('10.764');
    document.querySelector('[data-role="confirmar"]').click();
    const r = await promesa;
    expect(r.reales).toEqual({ a: 46_200, b: 10_764 });
    expect(r.cotizaciones.EUR).toMatchObject({ tasa: 4100, fuente: 'frankfurter' });
    expect(r.cotizaciones.USD).toMatchObject({ tasa: 3600, fuente: 'usuario', fecha: hoyISO });
  });

  it('una tasa vieja se avisa; sin tasa no sigue; cancelar devuelve null', async () => {
    const promesa = pedirCobroEnMoneda({ fijos: FIJOS, cotizaciones: { EUR: { tasa: 4100, fecha: '2026-01-02', fuente: 'frankfurter' }, USD: null } });
    expect(document.querySelector('#cobro-tasa-EUR-fuente').textContent).toContain('No se pudo actualizar');
    expect(document.querySelector('#cobro-tasa-USD-fuente').textContent).toContain('Sin conexión');
    document.querySelector('[data-role="confirmar"]').click();
    expect(document.querySelector('#cobro-moneda-error').hidden).toBe(false);
    document.querySelector('[data-role="cancelar"]').click();
    await expect(promesa).resolves.toBeNull();
  });
});
