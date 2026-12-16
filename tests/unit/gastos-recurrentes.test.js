/**
 * REC.1: Finko reconoce un gasto del día a día que se repite con el mismo
 * valor cada quincena o cada mes y sugiere pasarlo a los gastos fijos.
 */
import { describe, it, expect } from 'vitest';
import { detectarGastosRecurrentes } from '../../modules/dominio/gastos/logic.js';

const g = (fecha, monto, extra = {}) => ({ id: `${fecha}-${monto}`, categoria: 'Deporte', monto, fecha, ...extra });

describe('detectarGastosRecurrentes() (REC.1)', () => {
  it('mensual: tres pagos del mismo valor, uno por mes', () => {
    const gastos = [g('2026-09-05', 120_000), g('2026-10-05', 120_000), g('2026-11-04', 121_000), g('2026-11-20', 9_000)];
    expect(detectarGastosRecurrentes(gastos, '2026-12-01')).toEqual([{
      clave: 'Deporte||121000|Mensual', categoria: 'Deporte', subcategoriaId: null,
      monto: 121_000, frecuencia: 'Mensual', veces: 3, ultimaFecha: '2026-11-04', diaPago: 4,
    }]);
  });

  it('quincenal: cada 15 días', () => {
    const gastos = [g('2026-11-01', 50_000), g('2026-11-15', 50_000), g('2026-11-30', 50_000)];
    expect(detectarGastosRecurrentes(gastos, '2026-12-05')[0]).toMatchObject({ frecuencia: 'Quincenal', veces: 3 });
  });

  it('dos veces no basta; un valor distinto (más del 5 %) no cuenta', () => {
    expect(detectarGastosRecurrentes([g('2026-10-05', 120_000), g('2026-11-05', 120_000)], '2026-11-20')).toEqual([]);
    expect(detectarGastosRecurrentes([g('2026-09-05', 120_000), g('2026-10-05', 150_000), g('2026-11-05', 120_000)], '2026-11-20')).toEqual([]);
  });

  it('espacios que no son quincena ni mes, o mezclados, no son recurrentes', () => {
    expect(detectarGastosRecurrentes([g('2026-10-01', 30_000), g('2026-10-08', 30_000), g('2026-10-15', 30_000)], '2026-10-20')).toEqual([]);
    expect(detectarGastosRecurrentes([g('2026-09-01', 30_000), g('2026-09-16', 30_000), g('2026-10-16', 30_000)], '2026-10-20')).toEqual([]);
  });

  it('si dejó de pagarse (más de medio período tarde), ya no se sugiere', () => {
    const gastos = [g('2026-07-05', 120_000), g('2026-08-05', 120_000), g('2026-09-05', 120_000)];
    expect(detectarGastosRecurrentes(gastos, '2026-10-25')).toEqual([]);
  });

  it('no cuentan los pagos de un fijo o una deuda, las compras con tarjeta ni lo ya respondido', () => {
    const base = [g('2026-09-05', 120_000), g('2026-10-05', 120_000), g('2026-11-05', 120_000)];
    expect(detectarGastosRecurrentes(base.map(x => ({ ...x, compromisoId: 'c1' })), '2026-11-20')).toEqual([]);
    expect(detectarGastosRecurrentes(base.map(x => ({ ...x, consumoTC: true })), '2026-11-20')).toEqual([]);
    expect(detectarGastosRecurrentes(base.map(x => ({ ...x, categoria: 'Gastos fijos' })), '2026-11-20')).toEqual([]);
    expect(detectarGastosRecurrentes(base, '2026-11-20', { descartados: ['Deporte||120000|Mensual'] })).toEqual([]);
  });

  it('la subcategoría separa los grupos', () => {
    const gastos = [g('2026-09-05', 80_000, { subcategoriaId: 'a' }), g('2026-10-05', 80_000, { subcategoriaId: 'b' }), g('2026-11-05', 80_000, { subcategoriaId: 'a' })];
    expect(detectarGastosRecurrentes(gastos, '2026-11-20')).toEqual([]);
  });
});
