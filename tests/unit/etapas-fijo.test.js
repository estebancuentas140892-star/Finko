/**
 * ETP.1 (ADR 235): gastos fijos por etapas. Las pausas y el último pago
 * quitan vencimientos en el motor, y los cálculos de la ficha.
 */
import { describe, it, expect } from 'vitest';
import { ocurrenciasEnMes, vencimientosDelMes, etapaDelFijo, pausasDelFijo, situacionDelFijo } from '../../modules/infra/vencimientos.js';
import { pausasConNueva, pausasAlReactivar, pausasSinLa, proximoPagoParaSaltar, validarFechaFin } from '../../modules/dominio/compromisos/logic/etapas.js';
import { calcularCompromisoMensual } from '../../modules/dominio/compromisos/logic/modelo.js';

const fijo = (extra = {}) => ({ id: 'f1', tipo: 'fijo', frecuencia: 'Mensual', diaPago: 10, monto: 200000, fechaCreacion: '2026-01-01T12:00:00.000Z', ...extra });

describe('motor: pausas y último pago', () => {
  it('sin etapas, como siempre', () => {
    expect(ocurrenciasEnMes(fijo(), 2026, 6)).toEqual([10]);
  });

  it('el transporte de enero a junio: después del último pago no vence', () => {
    const c = fijo({ fechaFin: '2026-06-30' });
    expect(vencimientosDelMes(c, '2026-06')).toEqual(['2026-06-10']);
    expect(vencimientosDelMes(c, '2026-07')).toEqual([]);
    expect(vencimientosDelMes(c, '2027-01')).toEqual([]);
  });

  it('una pausa de julio salta julio y vuelve en agosto', () => {
    const c = fijo({ pausas: [{ desde: '2026-07-01', hasta: '2026-07-31' }] });
    expect(vencimientosDelMes(c, '2026-06')).toEqual(['2026-06-10']);
    expect(vencimientosDelMes(c, '2026-07')).toEqual([]);
    expect(vencimientosDelMes(c, '2026-08')).toEqual(['2026-08-10']);
  });

  it('una pausa sin fecha final no vence nunca más', () => {
    const c = fijo({ pausas: [{ desde: '2026-07-05', hasta: null }] });
    expect(vencimientosDelMes(c, '2026-12')).toEqual([]);
  });

  it('lo pausado no queda vencido sin pagar', () => {
    const c = fijo({ fechaInicio: '2026-06-10', pausas: [{ desde: '2026-07-01', hasta: null }] });
    const pagoJunio = { id: 'g1', compromisoId: 'f1', fecha: '2026-06-10', monto: 200000 };
    const sit = situacionDelFijo(c, [pagoJunio], '2026-09-20');
    expect(sit.pendientes).toBe(0);
    expect(sit.vencido).toBe(false);
  });

  it('las pausas ilegibles se ignoran', () => {
    expect(pausasDelFijo({ pausas: [{ desde: 'x' }, { desde: '2026-07-10', hasta: '2026-07-01' }, null] })).toEqual([]);
    expect(pausasDelFijo({ pausas: 'no' })).toEqual([]);
  });
});

describe('etapaDelFijo', () => {
  const c = fijo({ fechaFin: '2026-12-31', pausas: [{ desde: '2026-07-01', hasta: '2026-07-31' }, { desde: '2026-10-01', hasta: null }] });
  it('activo, con la pausa que viene', () => {
    expect(etapaDelFijo(c, '2026-06-15')).toEqual({ estado: 'activo', hasta: null, fin: '2026-12-31', proxima: { desde: '2026-07-01', hasta: '2026-07-31' } });
  });
  it('pausado con su último día', () => {
    expect(etapaDelFijo(c, '2026-07-15')).toMatchObject({ estado: 'pausado', hasta: '2026-07-31' });
  });
  it('pausado hasta reactivarlo', () => {
    expect(etapaDelFijo(c, '2026-11-01')).toMatchObject({ estado: 'pausado', hasta: null });
  });
  it('terminado después del último pago', () => {
    expect(etapaDelFijo(c, '2027-01-02')).toMatchObject({ estado: 'terminado', fin: '2026-12-31' });
  });
});

describe('pausar, reactivar y terminar', () => {
  it('pausar valida las fechas', () => {
    expect(pausasConNueva(fijo(), '')).toHaveProperty('error');
    expect(pausasConNueva(fijo(), '2026-07-10', '2026-07-01')).toHaveProperty('error');
    expect(pausasConNueva(fijo(), '2026-07-01', '2026-02-30')).toHaveProperty('error');
    expect(pausasConNueva(fijo(), '2026-07-01', '')).toEqual({ pausas: [{ desde: '2026-07-01', hasta: null }] });
  });

  it('las pausas que se pisan o se tocan se juntan', () => {
    const c = fijo({ pausas: [{ desde: '2026-07-01', hasta: '2026-07-31' }] });
    expect(pausasConNueva(c, '2026-08-01', '2026-08-15').pausas).toEqual([{ desde: '2026-07-01', hasta: '2026-08-15' }]);
    expect(pausasConNueva(c, '2026-07-20', null).pausas).toEqual([{ desde: '2026-07-01', hasta: null }]);
    expect(pausasConNueva(c, '2026-09-01', '2026-09-30').pausas).toHaveLength(2);
  });

  it('saltar el próximo pago pausa solo ese día (Netflix un mes)', () => {
    const c = fijo();
    const dia = proximoPagoParaSaltar(c, '2026-07-12');
    expect(dia).toBe('2026-08-10');
    const conSalto = { ...c, pausas: pausasConNueva(c, dia, dia).pausas };
    expect(vencimientosDelMes(conSalto, '2026-08')).toEqual([]);
    expect(vencimientosDelMes(conSalto, '2026-09')).toEqual(['2026-09-10']);
    expect(proximoPagoParaSaltar(conSalto, '2026-07-12')).toBe('2026-09-10');
  });

  it('reactivar corta la pausa de hoy y deja las programadas', () => {
    const c = fijo({ pausas: [{ desde: '2026-07-01', hasta: null }, { desde: '2026-12-01', hasta: '2026-12-31' }] });
    // La programada de diciembre está dentro de la abierta: al pausar se juntan,
    // pero un dato viejo puede traerlas separadas.
    expect(pausasAlReactivar(c, '2026-09-15')).toEqual([{ desde: '2026-07-01', hasta: '2026-09-14' }, { desde: '2026-12-01', hasta: '2026-12-31' }]);
    expect(pausasAlReactivar(fijo({ pausas: [{ desde: '2026-09-15', hasta: null }] }), '2026-09-15')).toEqual([]);
  });

  it('quitar una pausa programada', () => {
    const c = fijo({ pausas: [{ desde: '2026-07-01', hasta: '2026-07-31' }, { desde: '2026-12-01', hasta: null }] });
    expect(pausasSinLa(c, '2026-12-01')).toEqual([{ desde: '2026-07-01', hasta: '2026-07-31' }]);
  });

  it('el último pago no va antes del primero', () => {
    expect(validarFechaFin(fijo({ fechaInicio: '2026-03-10' }), '2026-02-01')).toHaveProperty('error');
    expect(validarFechaFin(fijo(), 'nada')).toHaveProperty('error');
    expect(validarFechaFin(fijo(), '2026-06-30')).toEqual({ fechaFin: '2026-06-30' });
  });

  it('en pausa o terminado no cuesta ese mes', () => {
    expect(calcularCompromisoMensual(fijo(), '2026-07-15')).toBe(200000);
    expect(calcularCompromisoMensual(fijo({ pausas: [{ desde: '2026-07-01', hasta: null }] }), '2026-07-15')).toBe(0);
    expect(calcularCompromisoMensual(fijo({ fechaFin: '2026-06-30' }), '2026-07-15')).toBe(0);
  });
});
