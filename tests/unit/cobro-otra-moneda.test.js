/**
 * cobro-otra-moneda.test.js - un cobro en dólares o euros contado en pesos
 * (ADR 280): el estimado, cómo se dice, qué guarda un gasto y un fijo, y que
 * lo pagado no cambia cuando cambia la tasa.
 */

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { S } from '../../modules/core/state.js';
import { corregirPago, crearFijo, eraSoloEstaVez, fijoPorId, pagarFijo, pasarFijoAGasto, pasarGastoAFijo } from '../../modules/dominio/compromisos/acciones-fijo.js';
import { fijosDelMes } from '../../modules/dominio/compromisos/logic/fijos-mes.js';
import { frecuenciaDicha, nombradosEnLaFrase } from '../../modules/dominio/documentos/apartado.js';
import { entender, pesosDelCobro } from '../../modules/dominio/documentos/entender.js';
import { incluyeEstimados } from '../../modules/dominio/compromisos/fijos-textos.js';
import { cobroDelFijo, esMuyDistinto, filasDelCobro, fijoEnMoneda, lineaDelCobro, loQueCobroDeMas, nombreDeMoneda, pesosEstimados, valorDelDia } from '../../modules/infra/cobro-textos.js';

const plano = t => t.replace(/\u00a0/g, ' ');
const TRM = { tasa: 3500, fecha: '2026-12-22', fuente: 'BANREP', indirecta: false, consultada: '2026-12-22T09:00:00Z' };
const DIEZ = { moneda: 'USD', montoOriginal: 10, cot: TRM };
const netflix = (x = {}) => ({ id: 'net', tipo: 'fijo', descripcion: 'Netflix', monto: 35_000, diaPago: 22, frecuencia: 'Mensual', activo: true, fechaCreacion: '2026-12-01', moneda: 'USD', montoOriginal: 10, tasaCambio: 3500, tasaFecha: '2026-12-22', tasaFuente: 'BANREP', ...x });

beforeEach(() => {
  vi.useFakeTimers({ now: new Date('2026-12-22T10:00:00') });
  S.config = { cotizaciones: { tasas: { USD: TRM }, catalogo: null } };
  S.ahorro = { fondoEmergencia: { activo: false } };
  S.categoriasPersonalizadas = [];
  S.cuentas = [{ id: 'n', nombre: 'Nequi', banco: 'Nequi', activa: true, saldo: 420_000 }];
  S.gastos = [];
  S.compromisos = [netflix()];
});
afterEach(() => vi.useRealTimers());

describe('cómo se dice', () => {
  it('los pesos salen de la tasa, y la línea dice cuál', () => {
    expect(pesosEstimados(DIEZ)).toBe(35_000);
    expect(pesosEstimados({ ...DIEZ, cot: null })).toBeNull();
    expect(plano(lineaDelCobro({ ...DIEZ, estimado: true }, 'principiante'))).toBe('USD 10, con el dólar a $3.500 de hoy');
    expect(plano(lineaDelCobro({ ...DIEZ, estimado: true }, 'avanzado'))).toBe('USD 10, con la TRM de $3.500 del 22 de diciembre');
    expect(plano(lineaDelCobro({ ...DIEZ, monto: 36_400 }, 'intermedio'))).toBe('USD 10. Te cobraron el dólar a $3.640.');
    expect(plano(lineaDelCobro({ ...DIEZ, cot: { ...TRM, fecha: '2026-12-18' }, estimado: true }, 'intermedio'))).toBe('USD 10, con el dólar a $3.500 del viernes 18');
    expect(plano(lineaDelCobro({ ...DIEZ, cot: null }, 'intermedio'))).toBe('USD 10. No pudimos saber a cómo está el dólar.');
  });

  it('cada moneda con su artículo', () => {
    expect(nombreDeMoneda('EUR')).toEqual({ uno: 'euro', varios: 'euros', el: 'el' });
    expect(nombreDeMoneda('GBP')).toMatchObject({ varios: 'libras', el: 'la' });
    expect(incluyeEstimados([netflix()])).toBe('Incluye un estimado: Netflix se cobra en dólares.');
    expect(incluyeEstimados([])).toBe('');
  });

  it('el recibo compara con la TRM solo en Avanzado', () => {
    const g = { moneda: 'USD', montoOriginal: 10, monto: 36_400, tasaCambio: 3500, tasaFecha: '2026-12-22', tasaFuente: 'BANREP', montoEstimado: 35_000 };
    expect(filasDelCobro(g, 'intermedio').map(x => x.map(plano))).toEqual([['En dólares', 'USD 10'], ['Te cobraron el dólar a', '$3.640']]);
    expect(filasDelCobro(g, 'avanzado')).toHaveLength(3);
    expect(plano(loQueCobroDeMas(g, 'avanzado'))).toBe('El banco cobró $1.400 más que la TRM, el 4 %.');
    expect(loQueCobroDeMas(g, 'principiante')).toBe('');
  });

  it('un valor muy lejos de lo calculado se pide revisar', () => {
    expect([10, 36_400, 364_000, null].map(m => esMuyDistinto(m, 35_000))).toEqual([true, false, true, true]);
    expect(esMuyDistinto(10, null)).toBe(false);
  });
});

describe('lo que se entiende', () => {
  it.each([
    ['Compraste USD 10,00 en NETFLIX. Te cobramos $36.400', {}, 36_400],
    ['Compraste USD 10,00 en NETFLIX. Saldo disponible $1.200.000', {}, null],
    ['Compra US$20,00 en OPENAI', {}, null],
    ['Total $20.00 USD', { rotulados: true }, null],
    ['Total $20.00 USD. Charged COP 72.800', { rotulados: true }, 72_800],
    [undefined, {}, null],
  ])('%s', (texto, d, pesos) => { expect(pesosDelCobro(texto, d)).toBe(pesos); });

  it('"cada 15" es cada quincena, salvo que sea el día o un valor', () => {
    expect(['cada 15', 'cada quince dias', 'cada 15 de mes', 'cada 15 mil'].map(frecuenciaDicha)).toEqual(['Quincenal', 'Quincenal', '', ''].map(x => x || frecuenciaDicha('pan')));
  });

  it('cada cuánto se paga no queda en el nombre', () => {
    for (const texto of ['Hosting 10 dólares cada mes', 'Hosting 40 mil cada 15']) {
      expect(entender({ texto, hoy: '2026-12-22', cuentas: [], tarjetas: [], personales: [], fijos: [] }).lista[0]).toMatchObject({ tipo: 'fijos', nombre: 'Hosting' });
    }
  });

  it('una palabra que solo une no nombra un fijo', () => {
    expect(nombradosEnLaFrase('camisa 10 dolares con nequi', [{ id: 'c', label: 'Curso con profesores' }])).toEqual([]);
    expect(nombradosEnLaFrase('el curso', [{ id: 'c', label: 'Curso con profesores' }])).toEqual(['c']);
  });
});

describe('un fijo en dólares', () => {
  it('al pagarlo sale lo que cobró el banco y guarda la tasa; el fijo sigue con la suya', () => {
    pagarFijo({ id: 'net', monto: 36_400, cuentaId: 'n', enMoneda: DIEZ });
    expect(S.gastos[0]).toMatchObject({ monto: 36_400, moneda: 'USD', montoOriginal: 10, tasaCambio: 3500, montoEstimado: 35_000 });
    expect(S.gastos[0].cobroEstimado).toBeFalsy();
    expect(S.cuentas[0].saldo).toBe(383_600);
    expect(fijoPorId('net')).toMatchObject({ monto: 35_000, montoOriginal: 10, tasaCambio: 3500 });
  });

  it('si sube el dólar, lo pagado no cambia; corregirlo conserva su tasa', () => {
    pagarFijo({ id: 'net', monto: 36_400, cuentaId: 'n', enMoneda: DIEZ });
    S.config.cotizaciones.tasas.USD = { ...TRM, tasa: 4200 };
    const r = corregirPago(S.gastos[0].id, { monto: 37_000 });
    expect(r.ok).toBe(true);
    expect(S.gastos.at(-1)).toMatchObject({ monto: 37_000, moneda: 'USD', montoOriginal: 10, tasaCambio: 3500, montoEstimado: 35_000 });
    expect(S.cuentas[0].saldo).toBe(383_000);
  });

  it('el mes dice cuáles son estimados', () => {
    const m = fijosDelMes({ compromisos: S.compromisos, prefijoMes: '2026-12', hoyISO: '2026-12-22' });
    expect(m.enMoneda.map(c => c.id)).toEqual(['net']);
  });

  it('uno nuevo se guarda en su moneda, también sin saber la tasa', () => {
    const a = crearFijo({ nombre: 'Spotify', monto: null, enMoneda: { ...DIEZ, montoOriginal: 5, estimado: true }, frecuencia: 'Mensual', diaPago: 8 });
    expect(fijoPorId(a.id)).toMatchObject({ moneda: 'USD', montoOriginal: 5, monto: 17_500, tasaCambio: 3500 });
    expect(fijoEnMoneda({ moneda: 'USD', montoOriginal: 5, cot: null })).toMatchObject({ monto: 0, tasaCambio: null });
    expect(fijoEnMoneda({ moneda: 'USD', montoOriginal: 5, cot: null, monto: 18_000 })).toMatchObject({ monto: 18_000, tasaCambio: 3600, tasaFuente: 'usuario' });
  });

  it('pasar a Fijos conserva la moneda, y volver a Día a día también', () => {
    S.compromisos = [];
    S.gastos = [{ id: 'g', nota: 'Hosting', categoria: 'Suscripciones', monto: 36_400, fecha: '2026-12-22', cuentaId: 'n', moneda: 'USD', montoOriginal: 10, tasaCambio: 3500, tasaFecha: '2026-12-22', montoEstimado: 35_000 }];
    pasarGastoAFijo('g', { nombre: 'Hosting', monto: 36_400, frecuencia: 'Mensual', diaPago: 22, enMoneda: DIEZ });
    expect(S.compromisos[0]).toMatchObject({ moneda: 'USD', montoOriginal: 10, monto: 35_000 });
    expect(S.gastos[0]).toMatchObject({ compromisoId: S.compromisos[0].id, monto: 36_400, moneda: 'USD' });
    expect(eraSoloEstaVez(S.compromisos[0])).toBe(true);
    pasarFijoAGasto(S.compromisos[0].id, { categoria: 'Otros' });
    expect(S.gastos[0]).toMatchObject({ compromisoId: null, monto: 36_400, moneda: 'USD', montoOriginal: 10 });
    expect(S.cuentas[0].saldo).toBe(420_000);
  });
});

it('sin tasa guardada no inventa una; uno en pesos no es un cobro en otra moneda', () => {
  S.config = {};
  expect(valorDelDia('USD')).toEqual({ cot: null, vieja: false });
  expect(cobroDelFijo({ tipo: 'fijo', monto: 1000 })).toBeNull();
});
