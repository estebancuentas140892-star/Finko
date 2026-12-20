/**
 * ETP.2 (ADR 236 D8 y D9): la pausa que se repite cada año y el último pago
 * desde el alta del fijo.
 */
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { vencimientosDelMes, etapaDelFijo, pausasDelFijo, pausaQueCubre } from '../../modules/infra/vencimientos.js';
import { pausasConNueva, pausasAlReactivar, pausasSinLa, primerPagoTrasElFin } from '../../modules/dominio/compromisos/logic/etapas.js';
import { validarCompromiso, normalizarCompromiso, calcularCompromisoMensual } from '../../modules/dominio/compromisos/logic/modelo.js';
import { S, createInitialState } from '../../modules/core/state.js';
import { htmlDetalleCompromiso } from '../../modules/dominio/compromisos/views/detalle.js';
import { irAMesActualBloque } from '../../modules/infra/mes-bloque.js';

const fijo = (extra = {}) => ({ id: 'f1', tipo: 'fijo', frecuencia: 'Mensual', diaPago: 10, monto: 200000, fechaCreacion: '2026-01-01T12:00:00.000Z', ...extra });
const julio = { desde: '2026-07-01', hasta: '2026-07-31', cadaAnio: true };

describe('motor: la pausa de cada año', () => {
  it('las vacaciones de julio no vencen este año ni los siguientes', () => {
    const c = fijo({ pausas: [julio] });
    expect(vencimientosDelMes(c, '2026-06')).toEqual(['2026-06-10']);
    expect(vencimientosDelMes(c, '2026-07')).toEqual([]);
    expect(vencimientosDelMes(c, '2027-07')).toEqual([]);
    expect(vencimientosDelMes(c, '2030-07')).toEqual([]);
    expect(vencimientosDelMes(c, '2027-08')).toEqual(['2027-08-10']);
  });

  it('antes de su primera vez no pausa', () => {
    const c = fijo({ fechaCreacion: '2025-01-01T12:00:00.000Z', pausas: [julio] });
    expect(vencimientosDelMes(c, '2025-07')).toEqual(['2025-07-10']);
  });

  it('una que cruza el año (del 15 de dic al 15 de ene)', () => {
    const c = fijo({ pausas: [{ desde: '2026-12-15', hasta: '2027-01-15', cadaAnio: true }] });
    expect(vencimientosDelMes(c, '2028-01')).toEqual([]);
    expect(vencimientosDelMes(c, '2028-02')).toEqual(['2028-02-10']);
    expect(pausaQueCubre(pausasDelFijo(c)[0], '2028-01-10')).toEqual({ desde: '2027-12-15', hasta: '2028-01-15', k: 1 });
  });

  it('el 29 de febrero cae el 28 en los años que no lo tienen', () => {
    const p = { desde: '2028-02-29', hasta: '2028-03-05', cadaAnio: true };
    expect(pausaQueCubre(p, '2029-02-28')).toEqual({ desde: '2029-02-28', hasta: '2029-03-05', k: 1 });
  });

  it('sin fecha final o de un año o más, no se repite', () => {
    expect(pausasDelFijo({ pausas: [{ desde: '2026-07-01', hasta: null, cadaAnio: true }] })).toEqual([{ desde: '2026-07-01', hasta: null }]);
    expect(pausasDelFijo({ pausas: [{ desde: '2026-07-01', hasta: '2027-07-01', cadaAnio: true }] })).toEqual([{ desde: '2026-07-01', hasta: '2027-07-01' }]);
  });

  it('la etapa: en pausa hasta el fin de la vez de este año, y la próxima vez', () => {
    const c = fijo({ pausas: [julio] });
    expect(etapaDelFijo(c, '2027-07-20')).toMatchObject({ estado: 'pausado', hasta: '2027-07-31' });
    expect(etapaDelFijo(c, '2027-09-01')).toMatchObject({ estado: 'activo', proxima: { desde: '2028-07-01', hasta: '2028-07-31' } });
    expect(calcularCompromisoMensual(c, '2027-07-20')).toBe(0);
  });
});

describe('pausar, reactivar y quitar la de cada año', () => {
  it('pide fecha final y menos de un año', () => {
    expect(pausasConNueva(fijo(), '2026-07-01', '', { cadaAnio: true })).toHaveProperty('error');
    expect(pausasConNueva(fijo(), '2026-07-01', '2027-07-01', { cadaAnio: true })).toHaveProperty('error');
    expect(pausasConNueva(fijo(), '2026-07-01', '2026-07-31', { cadaAnio: true })).toEqual({ pausas: [julio] });
  });

  it('no se junta con las de una sola vez', () => {
    const c = fijo({ pausas: [{ desde: '2026-08-01', hasta: '2026-08-05' }] });
    expect(pausasConNueva(c, '2026-07-01', '2026-07-31', { cadaAnio: true }).pausas)
      .toEqual([julio, { desde: '2026-08-01', hasta: '2026-08-05' }]);
    expect(pausasConNueva({ pausas: [julio] }, '2026-07-31', '2026-08-02').pausas).toHaveLength(2);
  });

  it('reactivar corta solo este año: lo pasado sigue en pausa y la serie sigue el próximo', () => {
    const c = fijo({ pausas: [julio] });
    const r = pausasAlReactivar(c, '2027-07-20');
    expect(r).toEqual([
      { desde: '2026-07-01', hasta: '2026-07-31' },
      { desde: '2027-07-01', hasta: '2027-07-19' },
      { desde: '2028-07-01', hasta: '2028-07-31', cadaAnio: true },
    ]);
    const despues = { ...c, pausas: r };
    expect(vencimientosDelMes(despues, '2026-07')).toEqual([]);
    expect(vencimientosDelMes(despues, '2027-08')).toEqual(['2027-08-10']);
    expect(etapaDelFijo(despues, '2027-07-20').estado).toBe('activo');
    expect(vencimientosDelMes(despues, '2029-07')).toEqual([]);
  });

  it('quitarla deja de repetirla y guarda las veces que ya empezaron', () => {
    const c = fijo({ pausas: [julio] });
    expect(pausasSinLa(c, '2026-07-01', '2027-09-01')).toEqual([
      { desde: '2026-07-01', hasta: '2026-07-31' },
      { desde: '2027-07-01', hasta: '2027-07-31' },
    ]);
    expect(pausasSinLa(c, '2026-07-01', '2026-06-01')).toEqual([]);
  });
});

describe('el último pago desde el alta', () => {
  const datos = (extra = {}) => ({ tipo: 'fijo', descripcion: 'Transporte escolar', monto: '300000', frecuencia: 'Mensual', diaPago: '5', ...extra });

  it('se guarda, y vacío queda en null', () => {
    expect(normalizarCompromiso(datos({ fechaFin: '2027-06-30' })).fechaFin).toBe('2027-06-30');
    expect(normalizarCompromiso(datos({ fechaFin: '' })).fechaFin).toBeNull();
    expect(normalizarCompromiso(datos())).not.toHaveProperty('fechaFin');
  });

  it('no va antes del primer pago ni es una fecha falsa', () => {
    expect(validarCompromiso(datos({ fechaInicio: '2027-02-05', fechaFin: '2027-01-30' }))).toContain('El último pago no puede ser antes del primero.');
    expect(validarCompromiso(datos({ fechaFin: '2027-02-30' }))).toContain('Elige la fecha del último pago con el calendario.');
    expect(validarCompromiso(datos({ fechaInicio: '2027-02-05', fechaFin: '2027-06-30' }))).toEqual([]);
  });

  it('sin primer pago, el último no puede caer antes del próximo vencimiento', () => {
    const fijo = (fechaFin) => normalizarCompromiso(datos({ fechaFin }));
    expect(primerPagoTrasElFin(fijo('2026-12-31'), '2026-12-20')).toBe('2027-01-05');
    expect(primerPagoTrasElFin(fijo('2027-01-05'), '2026-12-20')).toBeNull();
    expect(primerPagoTrasElFin(normalizarCompromiso(datos({ fechaInicio: '2027-03-05', fechaFin: '2027-06-30' })), '2026-12-20')).toBeNull();
    expect(primerPagoTrasElFin(normalizarCompromiso(datos()), '2026-12-20')).toBeNull();
  });
});

describe('la ficha con la pausa de cada año', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(2027, 8, 1, 12));
    Object.assign(S, createInitialState());
    S.cuentas = [];
    S.gastos = [];
    irAMesActualBloque();
  });
  afterEach(() => { vi.useRealTimers(); });

  it('la lista con sus días sin año y ofrece repetir cada año', () => {
    S.compromisos = [fijo({ descripcion: 'Transporte', activo: true, pausas: [julio] })];
    document.body.innerHTML = htmlDetalleCompromiso(S.compromisos[0], { prefijoMes: '2027-09', monto: 200000 });
    const pausa = document.querySelector('.ficha-fijo__pausa');
    expect(pausa.textContent).toContain('Cada año, del 1 de jul al 31 de jul');
    expect(pausa.querySelector('[data-action="fijo-quitar-pausa"]').dataset.desde).toBe('2026-07-01');
    expect(document.querySelector('#fijo-pausa-cada-anio')).not.toBeNull();
  });
});
