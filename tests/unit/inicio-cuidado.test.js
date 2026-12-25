/**
 * inicio-cuidado.test.js - "Ten cuidado" en Inicio (ADR 287).
 */
import { describe, expect, it } from 'vitest';
import { cuidadosDeHoy, htmlCuidado } from '../../modules/ui/inicio-cuidado.js';
import { frasesDeCuentas } from '../../modules/dominio/analisis/telefono.js';
import { f } from '../../modules/infra/utils.js';

const hoyISO = '2026-12-22';
const gasto = (monto, x = {}) => ({ id: `g${monto}`, categoria: 'Mercado', monto, fecha: '2026-12-10', cuentaId: 'a', ...x });
const sueldo = (monto) => ({ id: 'i', descripcion: 'Sueldo', monto, frecuencia: 'Mensual', activo: true });
const claves = (state, avisos = []) => cuidadosDeHoy(state, { hoyISO, avisos }).filas.map(x => x.clave);
const limite = { tipo: 'limite-alerta', nombre: 'Ropa', monto: 85_000, extra: { asignado: 100_000 } };

describe('cuidadosDeHoy()', () => {
  it('sin nada que se salga no hay bloque', () => {
    const c = cuidadosDeHoy({}, { hoyISO });
    expect(c).toEqual({ filas: [], limites: [] });
    expect(htmlCuidado(c, { oculto: false })).toBe('');
  });

  it('gastar más de lo que recibe: con sueldo, solo lo de este mes, y cuenta lo que entró una vez', () => {
    const state = { ingresos: [sueldo(1_000_000)], gastos: [gasto(1_200_000), gasto(900_000, { fecha: '2026-11-10' })] };
    expect(cuidadosDeHoy(state, { hoyISO }).filas[0]).toMatchObject({ clave: 'gastas-mas', dato: [`Has gastado ${f(1_200_000)}`, `Recibes ${f(1_000_000)}`] });
    expect(claves({ ...state, ingresosPuntuales: [{ id: 'p', monto: 300_000, fecha: '2026-12-15' }] })).toEqual([]);
    expect(claves({ ...state, ingresosPuntuales: [{ id: 'p', monto: 300_000, fecha: '2026-11-15' }] })).toEqual(['gastas-mas']);
    expect(claves({ ...state, ingresos: [] })).toEqual([]);
    expect(claves({ ...state, gastos: [gasto(1_000_000)] })).toEqual([]);
  });

  it('una inversión entra quince días antes de vencer y sale al pasar la fecha', () => {
    const cdt = (fechaInicio) => ({ inversiones: [{ id: 'v', tipo: 'CDT', nombre: 'CDT', monto: 1, plazoMeses: 6, fechaInicio }] });
    expect(cuidadosDeHoy(cdt('2026-07-04'), { hoyISO }).filas[0].titulo).toBe('Tu CDT vence el 4 de enero');
    expect(cuidadosDeHoy(cdt('2026-06-22'), { hoyISO }).filas[0].titulo).toBe('Tu CDT vence hoy');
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
    expect(c.filas.map(x => x.clave)).toEqual(['avances']);
    expect(c.limites).toEqual([limite]);
  });
});

describe('htmlCuidado()', () => {
  const filas = [{ clave: 'x', icono: 'saldo', titulo: '<b>CDT</b> vence hoy', dato: ['Has gastado $1.200.000', 'Recibes $900'], href: '#gast' }];
  it('escapa los nombres y, con el ojo puesto, tapa cada cifra', () => {
    expect(htmlCuidado({ filas, limites: [] }, { oculto: false })).toContain('&lt;b&gt;CDT');
    const oculto = htmlCuidado({ filas, limites: [limite] }, { oculto: true });
    expect(oculto).not.toMatch(/\$\s?\d/);
    expect(oculto).toContain('Ropa está cerca de su límite');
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
