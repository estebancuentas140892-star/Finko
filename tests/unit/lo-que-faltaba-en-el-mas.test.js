/** lo-que-faltaba-en-el-mas.test.js - los datos nuevos del + y "¿Ya te llegó?" (ADR 376). */

import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../../modules/infra/render.js', async original => ({ ...(await original()), renderAll: vi.fn() }));

const { S } = await import('../../modules/core/state.js');
const { normalizarCompromiso } = await import('../../modules/dominio/compromisos/logic/modelo.js');
const { leerDatoPago } = await import('../../modules/infra/llaves.js');
const { frecuenciaPrincipalIngresos, montoCobroPrincipal } = await import('../../modules/infra/vencimientos.js');
const { guardarLoDeMano } = await import('../../modules/ui/mano-guardar.js');
const { aviso, comoQueda, detalle, falta, textoDelInteres, totalDelFondo } = await import('../../modules/ui/mano-datos.js');
const { anotarElQueSeEsperaba, ingresosPorConfirmar } = await import('../../modules/ui/ingresos-por-llegar.js');

const HOY = '2026-12-22';
const d = { hoyISO: HOY, nivel: 'intermedio', ocultos: false, plata: n => `$${n}` };
const m = (tipo, con = {}) => ({ tipo, monto: 100000, nombre: 'Algo', fecha: HOY, desde: HOY, ...con });
const guardar = x => guardarLoDeMano(x, { ...d, cuentas: S.cuentas, tarjetas: [], cadaMes: false, factura: () => null });
const saldo = () => S.cuentas[0].saldo;

beforeEach(() => {
  vi.useFakeTimers({ now: new Date(`${HOY}T10:00:00`), toFake: ['Date'] });
  Object.assign(S, {
    cuentas: [{ id: 'a', nombre: 'Bancolombia', banco: 'Bancolombia', tipo: 'Ahorros', saldo: 1000000, activa: true }], gastos: [], ingresos: [], ingresosPuntuales: [],
    compromisos: [{ id: 'f', tipo: 'fijo', descripcion: 'Arriendo', monto: 100000, frecuencia: 'Mensual', diaPago: 5, activo: true, fechaCreacion: '2026-10-01' }],
    metas: [], apartados: [], personales: [], presupuestos: [], inversiones: [], ahorro: { fondoEmergencia: null, aportes: [] },
  });
  S.config = { ...S.config, ingresoTodavia: {} };
});

describe('una deuda, con lo que dice el extracto', () => {
  it('el interés se guarda como se dijo, al mes o al año; vacío es que no se sabe y 0, que no cobran', () => {
    guardar(m('deudas', { aQuien: 'banco', interes: '1,4', interesUnidad: 'mensual' }));
    guardar(m('deudas', { aQuien: 'banco', interes: '24', interesUnidad: 'EA' }));
    guardar(m('deudas', { aQuien: 'banco' }));
    guardar(m('deudas', { aQuien: 'almacen', interes: '0' }));
    expect(S.compromisos.slice(1).map(c => [c.tasa, c.tasaUnidad])).toEqual([[0.014, 'mensual'], [0.24, 'EA'], [null, 'EA'], [0, 'EA']]);
    expect(textoDelInteres({ aQuien: 'banco', interes: '1,4', interesUnidad: 'mensual' })).toBe('1,4 % al mes');
    expect(textoDelInteres({ aQuien: 'almacen', interes: '0' })).toBe('No tiene');
    expect(textoDelInteres({ aQuien: 'banco' })).toBe('');
  });

  it('24 al mes parece muy alto; 24 al año, no', () => {
    const con = interesUnidad => aviso(m('deudas', { aQuien: 'banco', interes: '24', interesUnidad }), S, d)?.clave;
    expect(con('mensual')).toBe('interes');
    expect(con('EA')).toBeUndefined();
  });

  it('en un almacén, las cuotas que faltan dicen cuándo termina', () => {
    const x = m('deudas', { aQuien: 'almacen', cuota: 20000, cuotasRestantes: 6, diaPago: 28 });
    expect(detalle(x, S, d)).toContain('mayo de 2027');
    guardar(x);
    expect(S.compromisos.at(-1)).toMatchObject({ tipo: 'deuda-entidad', categoria: 'Compra a cuotas', cuotasRestantes: 6 });
  });

  it('la tienda fía: sin cuotas ni interés, con o sin día', () => {
    guardar(m('deudas', { aQuien: 'tienda', cuota: 5000, interes: '3' }));
    expect(S.compromisos.at(-1)).toMatchObject({ tipo: 'deuda-personal', cuotaMensual: 0, tasa: 0, diaPago: null });
    guardar(m('deudas', { aQuien: 'tienda', diaPago: 28 }));
    expect(S.compromisos.at(-1)).toMatchObject({ tipo: 'deuda-personal', frecuencia: 'Única vez', fechaInicio: '2026-12-28' });
  });

  it('"Se paga sola" pide la cuota y el día, y no saca dinero todavía', () => {
    const sola = con => m('deudas', { aQuien: 'banco', automatico: true, cuentaDebitoId: 'a', ...con });
    expect(falta(sola(), S).campo).toBe('cuota');
    expect(falta(sola({ cuota: 9000 }), S).campo).toBe('dia');
    const lista = sola({ cuota: 9000, diaPago: 28 });
    expect(falta(lista, S)).toBeNull();
    expect(detalle(lista, S, d)).toContain('lo confirmas con un toque');
    guardar(lista);
    expect(S.compromisos.at(-1)).toMatchObject({ debitoAutomatico: true, cuentaDebitoId: 'a' });
    expect(saldo()).toBe(1000000);
  });

  it('los datos para pagar quedan en la deuda, y el formulario del computador no los borra', () => {
    guardar(m('deudas', { aQuien: 'banco', pago: '310 456 7890' }));
    const c = S.compromisos.at(-1);
    expect(c.datosPago).toEqual({ llave: { tipo: 'Celular', valor: '3104567890' } });
    expect({ ...c, ...normalizarCompromiso({ tipo: 'deuda-entidad', descripcion: 'Otro', saldoTotal: 5, frecuencia: 'Mensual' }) }.datosPago).toEqual(c.datosPago);
  });

  it('una sola casilla distingue la llave de la cuenta, y rechaza el número de una tarjeta', () => {
    expect(leerDatoPago('@maria123').pago).toEqual({ llave: { tipo: 'Alfanumérica', valor: '@maria123' } });
    expect(leerDatoPago('Ana@Correo.co').pago).toEqual({ llave: { tipo: 'Correo', valor: 'ana@correo.co' } });
    expect(leerDatoPago('123-456789-01').pago).toEqual({ numeroCuenta: '123-456789-01' });
    expect(leerDatoPago('ana@').error).not.toBe('');
    expect(leerDatoPago('4111 1111 1111 1111')).toMatchObject({ pago: null, error: expect.stringContaining('tarjeta') });
    expect(leerDatoPago('  ')).toEqual({ pago: null, error: '' });
  });
});

describe('una tarjeta, con su cupo', () => {
  const t = con => m('tarjeta', { nombre: 'Davivienda', aQuien: 'tarjeta', cupo: 2500000, ...con });

  it('pide el cupo; puede no deber nada', () => {
    expect(falta(t({ cupo: null }), S).campo).toBe('cupo');
    expect(falta(t({ monto: null }), S).campo).toBe('monto');
    expect(falta(t({ monto: 0 }), S)).toBeNull();
  });

  it('con deuda queda en Deudas; en cero, en Mis cuentas. Las cuentas no cambian y se deshace', () => {
    const conDeuda = guardar(t({ monto: 640000 }));
    expect(conDeuda.parte).toBe('deudas');
    expect(S.compromisos.at(-1)).toMatchObject({ categoria: 'Tarjeta de crédito', cupoTotal: 2500000, saldoTotal: 640000 });
    expect(aviso(t({ monto: 0 }), S, d).clave).toBe('repetido');
    conDeuda.deshacer();
    expect(guardar(t({ monto: 0 })).parte).toBe('tesoreria');
    expect(S.compromisos).toHaveLength(2);
    expect(saldo()).toBe(1000000);
  });
});

describe('el fondo, para cuántos meses', () => {
  it('empieza con los meses que se eligieron y dice cuánto lleva', () => {
    expect(comoQueda(m('fondo', { meses: 6 }), S, d)).toContain('Llevas $100000 de $600000');
    const { deshacer } = guardar(m('fondo', { meses: 6 }));
    expect(S.ahorro.fondoEmergencia).toMatchObject({ activo: true, metaMeses: 6 });
    deshacer();
    expect(totalDelFondo(S)).toBe(0);
    expect(S.ahorro.fondoEmergencia.activo).toBe(false);
  });
});

describe('"¿Ya te llegó?"', () => {
  const espera = con => m('ingreso', { nombre: 'Trabajo extra', cuentaId: 'a', porLlegar: true, ...con });

  it('pide el día, no suma a la cuenta y Finko pregunta ese día', () => {
    expect(falta(espera(), S).campo).toBe('llegaEl');
    guardar(espera({ llegaEl: '2026-12-30' }));
    expect(saldo()).toBe(1000000);
    expect(S.ingresosPuntuales).toHaveLength(0);
    expect(ingresosPorConfirmar(S, '2026-12-29')).toEqual([]);
    expect(ingresosPorConfirmar(S, '2026-12-30')[0].pasa).toBe('llega hoy. ¿Ya te llegó?');
    // Lo de una sola vez no se olvida.
    expect(ingresosPorConfirmar(S, '2027-03-30')).toHaveLength(1);
  });

  it('con "Todavía no" vuelve a preguntar al otro día', () => {
    guardar(espera({ llegaEl: HOY }));
    S.config.ingresoTodavia = { [S.ingresos[0].id]: HOY };
    expect(ingresosPorConfirmar(S, HOY)).toEqual([]);
    expect(ingresosPorConfirmar(S, '2026-12-23')).toHaveLength(1);
  });

  it('al llegar entra a la cuenta una sola vez, y se puede deshacer', () => {
    guardar(espera({ llegaEl: HOY }));
    const [{ id }] = S.ingresos;
    const deshacer = anotarElQueSeEsperaba(id, { monto: 100000, descripcion: 'Trabajo extra', categoria: '', fecha: HOY, cuentaId: 'a' });
    expect(saldo()).toBe(1100000);
    expect(ingresosPorConfirmar(S, HOY)).toEqual([]);
    deshacer();
    expect(saldo()).toBe(1000000);
    expect(ingresosPorConfirmar(S, HOY)).toHaveLength(1);
  });

  it('el de cada mes vuelve a preguntar el mes siguiente, no antes del primero', () => {
    guardar(espera({ frecuencia: 'Mensual', llegaEl: '2027-01-15' }));
    expect(ingresosPorConfirmar(S, '2027-01-14')).toEqual([]);
    expect(ingresosPorConfirmar(S, '2027-01-15')).toHaveLength(1);
    anotarElQueSeEsperaba(S.ingresos[0].id, { monto: 100000, descripcion: 'Trabajo extra', categoria: '', fecha: '2027-01-16', cuentaId: 'a' });
    expect(ingresosPorConfirmar(S, '2027-01-20')).toEqual([]);
    expect(ingresosPorConfirmar(S, '2027-02-15')).toHaveLength(1);
  });

  it('cada quincena no pide el día: es el 15 o el 30', () => {
    const x = espera({ frecuencia: 'Quincenal' });
    expect(falta(x, S)).toBeNull();
    guardar(x);
    expect(S.ingresos[0]).toMatchObject({ diaPago: 15, fechaInicio: '2026-12-30' });
  });

  it('uno de una sola vez no cambia cada cuánto cobra ni cuánto', () => {
    const lista = [{ frecuencia: 'Única vez', monto: 900000, activo: true }, { frecuencia: 'Quincenal', monto: 700000, activo: true }];
    expect(frecuenciaPrincipalIngresos(lista)).toBe('Quincenal');
    expect(montoCobroPrincipal([...lista, { frecuencia: 'Mensual', monto: 1, activo: true }, { frecuencia: 'Mensual', monto: 2, activo: true }])).toBe(3);
  });
});
