/**
 * REC.1: Finko reconoce un gasto del día a día que se repite con el mismo
 * valor cada quincena o cada mes y sugiere pasarlo a los gastos fijos.
 * REC.2: el concepto separa los grupos, el valor que varía se acepta en lo
 * mensual con el mismo concepto y lo que ya es fijo no se sugiere.
 */
import { describe, it, expect } from 'vitest';
import { detectarGastosRecurrentes } from '../../modules/dominio/gastos/logic.js';

const g = (fecha, monto, extra = {}) => ({ id: `${fecha}-${monto}`, categoria: 'Deporte', monto, fecha, ...extra });

describe('detectarGastosRecurrentes() (REC.1)', () => {
  it('mensual: tres pagos del mismo valor, uno por mes', () => {
    const gastos = [g('2026-09-05', 120_000), g('2026-10-05', 120_000), g('2026-11-04', 121_000), g('2026-11-20', 9_000)];
    expect(detectarGastosRecurrentes(gastos, '2026-12-01')).toEqual([{
      clave: 'Deporte||121000|Mensual', categoria: 'Deporte', subcategoriaId: null, concepto: null,
      monto: 121_000, varia: false, frecuencia: 'Mensual', veces: 3, fechas: ['2026-09-05', '2026-10-05', '2026-11-04'], ultimoId: '2026-11-04-121000', ultimaFecha: '2026-11-04', diaPago: 4,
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

describe('detectarGastosRecurrentes() con concepto (REC.2)', () => {
  const s = (fecha, monto, descripcion, extra = {}) => g(fecha, monto, { categoria: 'Entretenimiento', descripcion, ...extra });

  it('dos suscripciones del mismo valor en la misma categoría son dos grupos', () => {
    const gastos = [
      s('2026-09-03', 45_000, 'Netflix'), s('2026-09-10', 45_000, 'Disney+'),
      s('2026-10-03', 45_000, 'NETFLIX'), s('2026-10-10', 45_000, 'disney +'),
      s('2026-11-03', 45_000, 'Netflix'), s('2026-11-10', 45_000, 'Disney+'),
    ];
    const r = detectarGastosRecurrentes(gastos, '2026-11-20');
    expect(r.map(x => x.concepto).sort()).toEqual(['Disney+', 'Netflix']);
    expect(r.every(x => x.frecuencia === 'Mensual' && x.veces === 3)).toBe(true);
    expect(r.map(x => x.clave).sort()).toEqual(['Entretenimiento||c:disney|Mensual', 'Entretenimiento||c:netflix|Mensual']);
  });

  it('los números y signos del extracto no cambian el concepto', () => {
    const gastos = [s('2026-09-03', 45_000, 'COMPRA NETFLIX.COM 4521'), s('2026-10-03', 45_000, 'compra netflix com 8890'), s('2026-11-03', 45_000, 'Compra Netflix.com')];
    expect(detectarGastosRecurrentes(gastos, '2026-11-20')[0]).toMatchObject({ clave: 'Entretenimiento||c:compra netflix com|Mensual', veces: 3 });
  });

  it('un gasto ocasional parecido con otro concepto no rompe la cadencia', () => {
    const gastos = [s('2026-09-03', 45_000, 'Netflix'), s('2026-09-21', 45_000, 'Cine'), s('2026-10-03', 45_000, 'Netflix'), s('2026-11-03', 45_000, 'Netflix')];
    const r = detectarGastosRecurrentes(gastos, '2026-11-20');
    expect(r).toHaveLength(1);
    expect(r[0]).toMatchObject({ concepto: 'Netflix', veces: 3 });
  });

  it('el mismo concepto cada mes acepta un valor que varía hasta 20 % y sugiere el promedio', () => {
    const luz = [s('2026-09-12', 82_000, 'Energía EPM'), s('2026-10-12', 95_000, 'Energia EPM'), s('2026-11-11', 88_000, 'energía epm')];
    const [r] = detectarGastosRecurrentes(luz, '2026-11-25');
    expect(r).toMatchObject({ concepto: 'energía epm', varia: true, monto: 88_300, frecuencia: 'Mensual', clave: 'Entretenimiento||c:energia epm|Mensual' });
  });

  it('sin concepto, o cada quincena, el valor que varía más del 5 % no cuenta', () => {
    expect(detectarGastosRecurrentes([g('2026-09-12', 82_000), g('2026-10-12', 95_000), g('2026-11-11', 88_000)], '2026-11-25')).toEqual([]);
    expect(detectarGastosRecurrentes([s('2026-11-01', 50_000, 'Gym'), s('2026-11-15', 58_000, 'Gym'), s('2026-11-30', 52_000, 'Gym')], '2026-12-05')).toEqual([]);
    expect(detectarGastosRecurrentes([s('2026-09-12', 82_000, 'Luz'), s('2026-10-12', 120_000, 'Luz'), s('2026-11-11', 88_000, 'Luz')], '2026-11-25')).toEqual([]);
  });

  it('con concepto, "No es un gasto fijo" vale aunque el valor cambie el mes siguiente', () => {
    const luz = [s('2026-09-12', 82_000, 'Luz'), s('2026-10-12', 95_000, 'Luz'), s('2026-11-11', 88_000, 'Luz')];
    expect(detectarGastosRecurrentes(luz, '2026-11-25', { descartados: ['Entretenimiento||c:luz|Mensual'] })).toEqual([]);
    const otroMes = [...luz, s('2026-12-11', 91_000, 'Luz')];
    expect(detectarGastosRecurrentes(otroMes, '2026-12-20', { descartados: ['Entretenimiento||c:luz|Mensual'] })).toEqual([]);
  });

  it('un gasto sin concepto se junta con el grupo por su valor', () => {
    const gastos = [s('2026-09-03', 45_000, 'Netflix'), g('2026-10-03', 45_000, { categoria: 'Entretenimiento' }), s('2026-11-03', 45_000, 'Netflix')];
    expect(detectarGastosRecurrentes(gastos, '2026-11-20')[0]).toMatchObject({ concepto: 'Netflix', veces: 3 });
  });

  it('la nota cuenta como concepto si no hay descripción', () => {
    const gastos = [g('2026-09-03', 30_000, { nota: 'Clases de inglés' }), g('2026-10-03', 30_000, { nota: 'clases de ingles' }), g('2026-11-03', 30_000, { nota: 'Clases de inglés' })];
    expect(detectarGastosRecurrentes(gastos, '2026-11-20')[0]).toMatchObject({ concepto: 'Clases de inglés', clave: 'Deporte||c:clases de ingles|Mensual' });
  });

  it('no sugiere lo que ya es un gasto fijo activo', () => {
    const netflix = [s('2026-09-03', 45_000, 'Netflix'), s('2026-10-03', 45_000, 'Netflix'), s('2026-11-03', 45_000, 'Netflix')];
    const fijo = { id: 'f1', tipo: 'fijo', descripcion: 'Netflix Premium', frecuencia: 'Mensual', monto: 52_000, activo: true };
    expect(detectarGastosRecurrentes(netflix, '2026-11-20', { fijos: [fijo] })).toEqual([]);
    // Un fijo inactivo, de otra frecuencia o una deuda no lo esconden.
    expect(detectarGastosRecurrentes(netflix, '2026-11-20', { fijos: [{ ...fijo, activo: false }] })).toHaveLength(1);
    expect(detectarGastosRecurrentes(netflix, '2026-11-20', { fijos: [{ ...fijo, frecuencia: 'Anual' }] })).toHaveLength(1);
    expect(detectarGastosRecurrentes(netflix, '2026-11-20', { fijos: [{ ...fijo, tipo: 'deuda-entidad' }] })).toHaveLength(1);
    // Otro nombre no lo esconde aunque valga lo mismo.
    expect(detectarGastosRecurrentes(netflix, '2026-11-20', { fijos: [{ ...fijo, descripcion: 'Internet', monto: 45_000 }] })).toHaveLength(1);
  });

  it('sin concepto, un fijo de la misma frecuencia y valor lo esconde', () => {
    const gym = [g('2026-09-05', 120_000), g('2026-10-05', 120_000), g('2026-11-05', 120_000)];
    expect(detectarGastosRecurrentes(gym, '2026-11-20', { fijos: [{ tipo: 'fijo', descripcion: 'Gimnasio', frecuencia: 'Mensual', monto: 118_000 }] })).toEqual([]);
    expect(detectarGastosRecurrentes(gym, '2026-11-20', { fijos: [{ tipo: 'fijo', descripcion: 'Gimnasio', frecuencia: 'Mensual', monto: 90_000 }] })).toHaveLength(1);
  });
});
