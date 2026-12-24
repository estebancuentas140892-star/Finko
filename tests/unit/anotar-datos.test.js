/**
 * anotar-datos.test.js - lo que "¿Qué anotamos?" propone y revisa antes de
 * guardar (ADR 275 D3 y D4).
 */
import { describe, it, expect } from 'vitest';
import * as d from '../../modules/ui/anotar-datos.js';
import { htmlSiGuardasElIngreso } from '../../modules/ui/anotar-vista.js';

const HOY = '2026-12-22';
const CUENTAS = [
  { id: 'n', nombre: 'Nequi', saldo: 100000, activa: true },
  { id: 'b', nombre: 'Bancolombia', saldo: 900000, activa: true },
  { id: 'x', nombre: 'Cerrada', saldo: 5e6, activa: false },
];
const g = (id, nota, monto, fecha, extra = {}) => ({ id, nota, monto, fecha, categoria: 'Transporte', cuentaId: 'n', ...extra });

describe('lo que más anotas', () => {
  it('pide dos veces en 60 días y trae el último', () => {
    const lista = [g('1', 'Taxi', 10000, '2026-12-01'), g('2', 'taxi', 12000, '2026-12-10'), g('3', 'Cine', 30000, '2026-12-10'), g('4', 'Gas', 9000, '2026-08-01'), g('5', 'Gas', 9000, '2026-08-02')];
    expect(d.loQueMasAnotas(lista, HOY).map(x => x.id)).toEqual(['2']);
  });
  it('no propone los pagos de fijos', () => {
    expect(d.loQueMasAnotas([g('1', 'Luz', 9, '2026-12-01', { compromisoId: 'f' }), g('2', 'Luz', 9, '2026-12-02', { compromisoId: 'f' })], HOY)).toEqual([]);
  });
});

describe('dineroConEsto(): un ingreso que se anota ya no se espera (ADR 302)', () => {
  const sueldo = { id: 'i', descripcion: 'Sueldo', monto: 500000, frecuencia: 'Mensual', diaPago: 26, activo: true };
  const arriendo = { id: 'arr', tipo: 'fijo', descripcion: 'Arriendo', monto: 1800000, frecuencia: 'Mensual', diaPago: 28, activo: true, fechaCreacion: '2026-12-01' };
  const s = { cuentas: CUENTAS, compromisos: [arriendo], gastos: [], ingresos: [sueldo], ingresosPuntuales: [], hoyISO: HOY };
  it('antes y después falta lo mismo si es el que se esperaba', () => {
    const { antes, despues } = d.dineroConEsto(500000, s, { monto: 500000, fecha: HOY, ingresoId: 'i' });
    expect([antes.minimo, despues.minimo]).toEqual([-300000, -300000]);
    expect([antes.queda, despues.queda]).toEqual([-800000, -300000]);
  });
  it('uno distinto se suma al que se espera', () => {
    expect(d.dineroConEsto(200000, s, { monto: 200000, fecha: HOY }).despues.minimo).toBe(-100000);
  });
  it('un gasto no cambia lo que se espera', () => {
    expect(d.dineroConEsto(-100000, s).despues.minimo).toBe(-400000);
  });
});

describe('"Así te queda", al anotar un ingreso (ADR 302)', () => {
  const dinero = (o) => ({ antes: { total: 100, minimo: 0, conPagos: true }, despues: { total: 200, pagos: 300, guardado: 0, conPagos: true, llegan: [27], minimoEl: 31, ultimoDia: 31, dias: 10, ...o } });
  const ver = (o, nivel = 'intermedio') => htmlSiGuardasElIngreso({ nivel, ocultos: false, dinero: dinero(o), repite: {}, proximo: 'enero' }).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
  it('sobra, lo cubre un ingreso que llega antes o falta', () => {
    expect(ver({ queda: 50, minimo: 50 })).toContain('Puedes gastar $50');
    expect(ver({ queda: -100, minimo: 20 })).toContain('Lo cubre tu ingreso del 27 $100');
    expect(ver({ queda: -100, minimo: -40 })).toContain('Te faltan $40');
  });
  it('en Principiante, si ya alcanza no dice que falta', () => {
    expect(ver({ queda: -100, minimo: 20 }, 'principiante')).not.toContain('faltan');
    expect(ver({ queda: -100, minimo: -40 }, 'principiante')).toContain('Para tus pagos de este mes te faltan $40');
  });
});

describe('lo que impide guardar', () => {
  const revisar = (a, extra = {}) => d.problemaDelGasto({ fecha: HOY, cuentaId: 'n', ...a }, { cuentas: CUENTAS, gastos: [], ...extra });
  it('sin valor', () => { expect(revisar({ monto: null })).toEqual({ tipo: 'monto' }); });
  it('no alcanza: propone la cuenta que sí puede y nunca una cerrada', () => {
    const p = revisar({ monto: 380000 });
    expect(p).toMatchObject({ tipo: 'alcanza', falta: 280000 });
    expect(p.usar.id).toBe('b');
  });
  it('si ninguna alcanza sola, propone completar', () => {
    const p = revisar({ monto: 950000 });
    expect(p.usar).toBeNull();
    expect(p.completar.id).toBe('b');
  });
  it('ya anotado hoy con el mismo valor y nombre, hasta que la persona diga que es otro', () => {
    const gastos = [g('1', 'Taxi', 16800, HOY)];
    expect(revisar({ monto: 16800, nombre: 'taxi' }, { gastos })).toMatchObject({ tipo: 'repetido' });
    expect(revisar({ monto: 16800, nombre: 'taxi' }, { gastos, repetidoVisto: true })).toBeNull();
  });
  it('varios gastos juntos suman sobre la misma cuenta', () => {
    expect(d.noAlcanzaParaVarios([{ monto: 60000, cuentaId: 'n' }, { monto: 60000, cuentaId: 'n' }], CUENTAS)).toBeTruthy();
    expect(d.noAlcanzaParaVarios([{ monto: 60000, cuentaId: 'n' }, { monto: 60000, cuentaId: 'b' }], CUENTAS)).toBeNull();
  });
  it('la misma factura no entra dos veces', () => {
    const gastos = [g('1', 'x', 5000, HOY, { compra: { factura: 'FE-1' } })];
    expect(d.facturaYaAnotada({ factura: 'FE-1' }, 5000, gastos)?.id).toBe('1');
    expect(d.facturaYaAnotada({ factura: 'FE-2' }, 5000, gastos)).toBeNull();
  });
});

describe('si lo guardas', () => {
  it('el límite cuenta lo ya gastado', () => {
    const r = d.limiteDelGasto({ monto: 50000, categoria: 'Transporte', fecha: HOY }, { presupuestos: [{ id: 'p', categoria: 'Transporte', monto: 100000, montoMensual: 100000 }], gastos: [g('1', 'a', 80000, '2026-12-02')], hoyISO: HOY });
    expect(r).toMatchObject({ gastado: 130000, limite: 100000, pasa: 30000 });
  });
  it('lo que queda en la cuenta', () => {
    expect(d.quedaEnLaCuenta({ monto: 22000, cuentaId: 'n' }, CUENTAS)).toEqual({ nombre: 'Nequi', saldo: 78000 });
  });
  it('"solo esta vez" gana al ingreso fijo parecido', () => {
    expect(d.repeticionDelIngreso({ frecuencia: '', monto: 1 }, {})).toEqual({ frecuencia: '', fijo: null });
  });
});
