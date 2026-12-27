/**
 * inicio-cuidado.test.js - lo que se está saliendo, en Inicio (ADR 287 y 309).
 */
import { describe, expect, it } from 'vitest';
import { cuidadosDeHoy } from '../../modules/ui/inicio-cuidado.js';
import { frasesDeCuentas } from '../../modules/dominio/analisis/telefono.js';
import { f } from '../../modules/infra/utils.js';

const hoyISO = '2026-12-22';
const gasto = (monto, x = {}) => ({ id: `g${monto}`, categoria: 'Mercado', monto, fecha: '2026-12-10', cuentaId: 'a', ...x });
const sueldo = (monto) => ({ id: 'i', descripcion: 'Sueldo', monto, frecuencia: 'Mensual', activo: true });
const claves = (state, avisos = []) => { const c = cuidadosDeHoy(state, { hoyISO, avisos }); return [...c.pendientes, ...c.consejos].map(x => x.clave); };
const limite = { id: 'limite-alerta:p', tipo: 'limite-alerta', nombre: 'Ropa', monto: 85_000, extra: { asignado: 100_000 } };

describe('cuidadosDeHoy()', () => {
  it('sin nada que se salga, nada', () => {
    expect(cuidadosDeHoy({}, { hoyISO })).toEqual({ pendientes: [], consejos: [] });
  });

  it('gastar más de lo que recibe: con sueldo, solo lo de este mes, y cuenta lo que entró una vez', () => {
    const state = { ingresos: [sueldo(1_000_000)], gastos: [gasto(1_200_000), gasto(900_000, { fecha: '2026-11-10' })] };
    expect(cuidadosDeHoy(state, { hoyISO }).consejos[0]).toMatchObject({ clave: 'gastas-mas', lineas: [`Has gastado ${f(1_200_000)}`, `Recibes ${f(1_000_000)}`] });
    expect(claves({ ...state, ingresosPuntuales: [{ id: 'p', monto: 300_000, fecha: '2026-12-15' }] })).toEqual([]);
    expect(claves({ ...state, ingresosPuntuales: [{ id: 'p', monto: 300_000, fecha: '2026-11-15' }] })).toEqual(['gastas-mas']);
    expect(claves({ ...state, ingresos: [] })).toEqual([]);
    expect(claves({ ...state, gastos: [gasto(1_000_000)] })).toEqual([]);
  });

  it('una inversión por cumplirse dice cuánto recibes y qué día (ADR 354)', () => {
    const de = inv => cuidadosDeHoy({ inversiones: [{ id: 'v', nombre: 'CDT', monto: 5_000_000, plazoMeses: 6, fechaInicio: '2026-07-04', ...inv }] }, { hoyISO }).pendientes[0];
    const cdt = de({ tipo: 'CDT', tasaEA: 9.5 });
    expect(cdt.cerca).toBe(true);
    expect(cdt.monto).toBeGreaterThan(5_000_000);
    expect(Number.isInteger(cdt.monto)).toBe(true);
    expect(cdt.lineas).toEqual(['Lo recibes el 4 de enero. Si no le avisas al banco, puede renovarse solo.']);
    // Sin tasa no hay ganancia que calcular.
    expect(de({ tipo: 'Fondo' })).toMatchObject({ monto: 5_000_000, cerca: false, lineas: ['Es lo que pusiste. Se cumple el 4 de enero. Algunas inversiones se renuevan solas.'] });
  });
  it('una inversión entra quince días antes de vencer y sale al pasar la fecha', () => {
    const cdt = (fechaInicio) => ({ inversiones: [{ id: 'v', tipo: 'CDT', nombre: 'CDT', monto: 1, plazoMeses: 6, fechaInicio }] });
    expect(cuidadosDeHoy(cdt('2026-07-04'), { hoyISO }).pendientes[0]).toMatchObject({ clave: 'inversion-por-vencer:v', parte: 'inversion', que: 'Tu CDT', pasa: 'vence el 4 de enero' });
    expect(cuidadosDeHoy(cdt('2026-06-22'), { hoyISO }).pendientes[0].pasa).toBe('vence hoy');
    expect(claves(cdt('2026-07-07'))).toEqual([]);
    expect(claves(cdt('2026-06-21'))).toEqual([]);
  });

  it('una reserva entra cuando le falta un aporte completo', () => {
    const soat = (montoActual) => ({ apartados: [{ id: 'r', nombre: 'SOAT', montoObjetivo: 600_000, montoActual, fechaObjetivo: '2027-03-22', fechaCreacion: '2026-09-22', frecuenciaAporte: 'Mensual' }] });
    expect(claves(soat(0))).toEqual(['reserva:r']);
    expect(claves(soat(600_000))).toEqual([]);
  });

  it('los avances y el límite que se acerca salen de los avisos del motor', () => {
    const avances = { tipo: 'avances-seguidos', monto: 800_000, extra: { cuantos: 2 } };
    const c = cuidadosDeHoy({}, { hoyISO, avisos: [avances, limite, { tipo: 'limite-excedido', nombre: 'Café' }] });
    expect(c.pendientes).toEqual([]);
    expect(c.consejos).toMatchObject([{ clave: 'avances', parte: 'deudas' }, { clave: 'limite-alerta:p', parte: 'presupuesto', que: 'Ropa está cerca de su límite', llevas: [85_000, 100_000], barra: 85 }]);
    // Avisar no pide nada: se puede cerrar.
    expect(c.consejos.every(x => x.botones[0].salta)).toBe(true);
  });
});

describe('frasesDeCuentas(): lo que Avanzado leía en Inicio, ahora en Análisis', () => {
  it('cuánto cubre y cuánto está guardado', () => {
    expect(frasesDeCuentas({ total: 7_150_000, guardado: 2_400_000 }, { total: 9_450_000, deudasSinSaldo: 0 })).toEqual([
      'Con tus cuentas pagarías hoy el 76 % de tu deuda.', 'El 34 % de tus cuentas está en tu fondo.',
    ]);
    expect(frasesDeCuentas({ total: 10, guardado: 0 }, { total: 5, deudasSinSaldo: 0 })).toEqual(['Con tus cuentas podrías pagar hoy toda tu deuda.']);
  });
  it('sin cuentas, sin deudas o sin saber cuánto debe, calla', () => {
    expect(frasesDeCuentas({}, { total: 5, deudasSinSaldo: 0 })).toEqual([]);
    expect(frasesDeCuentas({ total: 10, guardado: 0 }, { total: 0, deudasSinSaldo: 0 })).toEqual([]);
    expect(frasesDeCuentas({ total: 10, guardado: 0 }, { total: 5, deudasSinSaldo: 1 })).toEqual([]);
  });
});
