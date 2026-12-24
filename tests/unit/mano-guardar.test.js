/** mano-guardar.test.js - cada formulario guarda donde es, mueve el dinero que dice y se deshace entero (ADR 288). */

import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../../modules/infra/render.js', async original => ({ ...(await original()), renderAll: vi.fn() }));

const { S } = await import('../../modules/core/state.js');
const { guardarLoDeMano, sumarALaDeuda } = await import('../../modules/ui/mano-guardar.js');
const { EFECTIVO_NUEVO, cuentaNueva, totalDelFondo } = await import('../../modules/ui/mano-datos.js');

const HOY = '2026-12-22';
const cta = (id, nombre, banco, saldo) => ({ id, nombre, banco, tipo: 'Ahorros', saldo, activa: true });
const saldo = id => S.cuentas.find(c => c.id === id).saldo;
const m = (tipo, con = {}) => ({ tipo, monto: 100000, nombre: 'Algo', fecha: HOY, desde: HOY, cuentaId: 'a', ...con });
const guardar = x => guardarLoDeMano(x, { hoyISO: HOY, nivel: 'intermedio', cuentas: S.cuentas, tarjetas: [], cadaMes: false, factura: () => null });
const COLECCIONES = ['cuentas', 'gastos', 'compromisos', 'metas', 'apartados', 'personales', 'presupuestos', 'inversiones', 'ingresosPuntuales'];
/** Lo que importa del estado: qué hay en cada lista y cuánto vale. */
const foto = () => JSON.stringify([COLECCIONES.map(c => (S[c] ?? []).map(x => [x.id, x.saldo, x.saldoTotal, x.montoActual, x.pagado, x.montoMensual, x.liquidado])), totalDelFondo(S)]);

beforeEach(() => {
  vi.useFakeTimers({ now: new Date(`${HOY}T10:00:00`), toFake: ['Date'] });
  Object.assign(S, {
    cuentas: [cta('a', 'Bancolombia', 'Bancolombia', 1000000), cta('b', 'Nequi', 'Nequi', 200000)], gastos: [], ingresos: [], ingresosPuntuales: [], inversiones: [],
    compromisos: [{ id: 'd', tipo: 'deuda-personal', descripcion: 'Ana', saldoTotal: 300000, cuotaMensual: 0, tasa: 0, activo: true, fechaCreacion: '2026-10-01' }],
    metas: [{ id: 'v', nombre: 'Viaje', montoObjetivo: 1000000, montoActual: 200000, aportes: [] }],
    apartados: [{ id: 'r', nombre: 'SOAT', montoObjetivo: 500000, montoActual: 0, aportes: [] }],
    personales: [{ id: 'p', persona: 'Luis', monto: 150000, pagado: 0, pagos: [], liquidado: false }],
    presupuestos: [{ id: 'l', categoria: 'Café', montoMensual: 40000 }],
    ahorro: { fondoEmergencia: { activo: true, metaMeses: 3, montoActual: 300000 }, aportes: [] },
  });
});

/** Tipo, lo que se llena, dónde queda y cuánto cambia la cuenta de donde sale o a donde llega. */
const CASOS = [
  ['gasto', { categoria: 'Salud' }, 'gast', -100000, () => S.gastos.length === 1],
  ['ingreso', {}, 'movimientos', 100000, () => S.ingresosPuntuales.length === 1],
  ['transferir', { destinoId: 'b' }, 'movimientos', null, () => saldo('b') === 300000 && saldo('a') <= 900000],
  ['fijos', { frecuencia: 'Mensual', diaPago: 28 }, 'fijos', 0, () => S.compromisos.length === 2 && S.gastos.length === 0],
  ['fijos', { frecuencia: 'Mensual', diaPago: 22, yaPago: true }, 'fijos', -100000, () => S.compromisos.length === 2 && S.gastos.length === 1],
  ['deudas', { aQuien: 'persona' }, 'deudas', 0, () => S.compromisos.some(c => c.tipo === 'deuda-personal' && c.descripcion === 'Algo' && c.saldoTotal === 100000)],
  ['deudas', { aQuien: 'banco', meEntro: true, cuota: 20000, diaPago: 5 }, 'deudas', 100000, () => S.compromisos.some(c => c.tipo === 'deuda-entidad' && c.cuotaMensual === 20000 && c.diaPago === 5)],
  ['abono', { id: 'd' }, 'deudas', -100000, () => S.compromisos[0].saldoTotal === 200000],
  ['presupuesto', { categoria: 'Ropa' }, 'presupuesto', 0, () => S.presupuestos.length === 2],
  ['presupuesto', { categoria: 'Café' }, 'presupuesto', 0, () => S.presupuestos.length === 1 && S.presupuestos[0].montoMensual === 100000],
  ['fondo', {}, 'fondo', 0, () => totalDelFondo(S) === 400000],
  ['fondo-sacar', {}, 'fondo', 0, () => totalDelFondo(S) === 200000],
  ['metas', { hasta: '2027-06-30' }, 'metas', 0, () => S.metas.length === 2],
  ['metas-aporte', { id: 'v' }, 'metas', -100000, () => S.metas[0].montoActual === 300000],
  ['metas-aporte', { id: 'v', cuentaId: '' }, 'metas', 0, () => S.metas[0].montoActual === 300000],
  ['apartados', { hasta: '2027-06-30' }, 'apartados', 0, () => S.apartados.length === 2],
  ['apartados-aporte', { id: 'r' }, 'apartados', -100000, () => S.apartados[0].montoActual === 100000],
  ['inversion', { clase: 'CDT', interes: '9', hasta: '2027-06-30' }, 'inversion', -100000, () => S.inversiones[0].tasaEA === 9 && S.inversiones[0].plazoMeses === 6],
  ['presto', {}, 'personales', -100000, () => S.personales.length === 2],
  ['me-pagaron', { id: 'p' }, 'personales', 100000, () => S.personales[0].pagado === 100000 || (S.personales[0].pagos ?? []).length === 1],
  ['cuenta', { banco: 'Daviplata', cuentaId: undefined }, 'tesoreria', 0, () => S.cuentas.length === 3],
];

describe('guardarLoDeMano()', () => {
  it.each(CASOS)('%s %o', (tipo, con, parte, delta, quedo) => {
    const antes = foto();
    const r = guardar(m(tipo, con));
    expect(r.parte).toBe(parte);
    expect(quedo()).toBe(true);
    if (delta !== null) expect(saldo('a')).toBe(1000000 + delta);
    r.deshacer();
    expect(foto()).toBe(antes);
  });

  it('pasar a efectivo sin tener una cuenta la crea', () => {
    const antes = foto();
    const { deshacer } = guardar(m('transferir', { destinoId: EFECTIVO_NUEVO }));
    expect(S.cuentas.at(-1)).toMatchObject({ banco: 'Efectivo', saldo: 100000 });
    deshacer();
    expect(foto()).toBe(antes);
  });

  it('pasar a una cuenta que no estaba en Finko la agrega con su banco (ADR 293)', () => {
    const antes = foto();
    const { deshacer } = guardar(m('transferir', { destinoId: cuentaNueva('Daviplata') }));
    expect(S.cuentas.at(-1)).toMatchObject({ nombre: 'Daviplata', banco: 'Daviplata', saldo: 100000 });
    deshacer();
    expect(foto()).toBe(antes);
    guardar(m('transferir', { destinoId: cuentaNueva('La alcancía') }));
    expect(S.cuentas.at(-1)).toMatchObject({ nombre: 'La alcancía', banco: 'Otro', saldo: 100000 });
  });

  it('el primer guardado empieza el fondo', () => {
    S.ahorro = { fondoEmergencia: undefined, aportes: [] };
    const { deshacer } = guardar(m('fondo'));
    expect(S.ahorro.fondoEmergencia).toMatchObject({ activo: true, guardadoEn: { cuentaId: 'a' } });
    deshacer();
    expect(S.ahorro.fondoEmergencia?.activo ?? false).toBe(false);
  });

  it('sumar a una deuda que ya estaba no crea otra', () => {
    const r = sumarALaDeuda('d', m('deudas'));
    expect(S.compromisos).toHaveLength(1);
    expect(S.compromisos[0].saldoTotal).toBe(400000);
    r.deshacer();
    expect(S.compromisos[0].saldoTotal).toBe(300000);
  });
});
