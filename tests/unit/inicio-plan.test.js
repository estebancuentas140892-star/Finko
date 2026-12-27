/**
 * inicio-plan.test.js - "Ver opciones" y el fondo que no está a la mano
 * (INI.9b, ADR 270 D8 y D9): festivos, cuentas, textos y lo que se guarda.
 */
import { beforeEach, afterEach, describe, expect, it, vi } from 'vitest';
import { S } from '../../modules/core/state.js';
import { festivosDe, abreElBanco } from '../../modules/infra/festivos.js';
import {
  accesoAlFondo, diaDeBanco, fechaDelFondo, opcionesParaPagar, pagoQueNoAlcanza,
  planVigente, recordarEl, textoDelPlan,
} from '../../modules/infra/plan-pagos.js';
import { dineroDeInicio, pagosDeInicio } from '../../modules/infra/inicio.js';
import { htmlOpciones, htmlPregunta, initInicioPlan, planDeInicio } from '../../modules/ui/inicio-plan.js';
import { dispatch } from '../../modules/ui/actions.js';

/** Toca un botón con esa acción. */
function despachar(action, datos = {}) {
  const el = document.createElement('button');
  Object.assign(el.dataset, { action, ...datos });
  dispatch(el, new Event('click'));
}

const HOY = '2026-12-22'; // martes
const fijo = (id, descripcion, monto, diaPago) => ({ id, tipo: 'fijo', descripcion, monto, frecuencia: 'Mensual', diaPago, activo: true, fechaCreacion: '2026-12-10' });
const COMPROMISOS = [fijo('f1', 'Cuota', 410000, 18), fijo('f2', 'Arriendo', 1350000, 26)];
const fondo = (x = {}) => ({ fondoEmergencia: { activo: true, metaMeses: 3, montoActual: 2400000, ...x }, aportes: [], compromisoMensual: 0 });
const dinero = (x = {}, disponible = 3307500) => dineroDeInicio({ disponible, ahorro: fondo(x), compromisos: COMPROMISOS, gastos: [], hoyISO: HOY });
const pago = { id: 'f2', descripcion: 'Arriendo', monto: 1350000, dias: 4 };

beforeEach(() => { vi.useFakeTimers(); vi.setSystemTime(new Date(2026, 11, 22, 10)); });
afterEach(() => vi.useRealTimers());

describe('festivos de Colombia', () => {
  it('los de 2026 son los 18 de la ley', () => {
    expect([...festivosDe(2026)].sort()).toEqual([
      '2026-01-01', '2026-01-12', '2026-03-23', '2026-04-02', '2026-04-03', '2026-05-01', '2026-05-18',
      '2026-06-08', '2026-06-15', '2026-06-29', '2026-07-20', '2026-08-07', '2026-08-17', '2026-10-12',
      '2026-11-02', '2026-11-16', '2026-12-08', '2026-12-25',
    ]);
  });
  it('el banco no abre en fin de semana ni en festivo', () => {
    expect(abreElBanco(new Date(2026, 11, 24))).toBe(true);
    expect(abreElBanco(new Date(2026, 11, 25))).toBe(false);
    expect(abreElBanco(new Date(2026, 11, 26))).toBe(false);
  });
});

describe('las cuentas', () => {
  it('el fondo cuenta en el total y nunca en lo que se puede gastar, esté a la mano o no (ADR 308 D3)', () => {
    expect(dinero()).toMatchObject({ total: 3307500, libre: 907500, aLaMano: true, acceso: '' });
    for (const acceso of ['banco', 'fecha']) {
      expect(dinero({ acceso })).toMatchObject({ total: 3307500, guardado: 2400000, aLaMano: false, queda: -852500 });
    }
  });
  it('cuando llega la fecha del CDT se vuelve a preguntar', () => {
    expect(accesoAlFondo(fondo({ acceso: 'fecha', accesoHasta: '2026-12-22' }).fondoEmergencia, HOY)).toBe('');
    expect(accesoAlFondo(fondo({ acceso: 'fecha', accesoHasta: '2027-03-15' }).fondoEmergencia, HOY)).toBe('fecha');
    expect(accesoAlFondo(fondo({ acceso: 'raro' }).fondoEmergencia, HOY)).toBe('');
  });
  it('el pago que no alcanza es el primero que el dinero libre no cubre', () => {
    const pagos = pagosDeInicio({ compromisos: COMPROMISOS, gastos: [], hoyISO: HOY });
    expect(pagoQueNoAlcanza(pagos, 907500)).toMatchObject({ id: 'f2', dias: 4 });
    expect(pagoQueNoAlcanza(pagos, 100000).id).toBe('f1');
    expect(pagoQueNoAlcanza(pagos, 9000000)).toBeNull();
    // Con un ingreso que llega antes, ese pago sí alcanza; si llega después, no.
    expect(pagoQueNoAlcanza(pagos, 907500, [{ monto: 900000, dias: 4 }])).toBeNull();
    expect(pagoQueNoAlcanza(pagos, 907500, [{ monto: 900000, dias: 5 }]).id).toBe('f2');
  });
  it('el día de ir al banco es el último que abre antes del pago', () => {
    expect(diaDeBanco(4, HOY)).toMatchObject({ fecha: new Date(2026, 11, 24), tarde: false, festivo: new Date(2026, 11, 25) });
    expect(diaDeBanco(0, HOY)).toMatchObject({ fecha: new Date(2026, 11, 22), tarde: false });
    // Sábado 26 con pago el domingo 27: ya no abre antes.
    expect(diaDeBanco(1, '2026-12-26')).toMatchObject({ fecha: new Date(2026, 11, 28), tarde: true });
  });
  it('la fecha del fondo lleva el año solo si falta un año', () => {
    expect(fechaDelFondo('2027-03-15', HOY)).toBe('15 de marzo');
    expect(fechaDelFondo('2028-03-15', HOY)).toBe('15 de marzo de 2028');
  });
});

describe('las opciones', () => {
  const ids = (x, d) => opcionesParaPagar({ dinero: dinero(x, d), pago, hoyISO: HOY }).map(o => o.id);
  it('dependen de si el fondo se puede usar y de si alcanza', () => {
    expect(ids({ acceso: 'mano' })).toEqual(['fondo', 'esperar']);
    expect(ids({ acceso: 'banco' })).toEqual(['fondo', 'esperar']);
    expect(ids({ acceso: 'fecha' })).toEqual(['esperar', 'fecha', 'no']);
    expect(ids({ montoActual: 0 }, 100000)).toEqual(['esperar', 'fecha']);
    expect(ids({ acceso: 'mano', montoActual: 100000 }, 200000)).toEqual(['fondo', 'esperar', 'fecha']);
  });
  it('dicen cómo queda el fondo y hasta cuándo ir al banco', () => {
    const [mano] = opcionesParaPagar({ dinero: dinero({ acceso: 'mano' }), pago, hoyISO: HOY });
    expect(mano).toMatchObject({ titulo: 'Usar tu fondo', texto: '', usa: 852500, queda: 1547500 });
    const [banco] = opcionesParaPagar({ dinero: dinero({ acceso: 'banco' }), pago, hoyISO: HOY });
    expect(banco).toMatchObject({ titulo: 'Sacar de tu fondo', texto: 'Ve al banco a más tardar el jueves 24. El viernes es festivo.' });
    const [todo] = opcionesParaPagar({ dinero: dinero({ acceso: 'mano', montoActual: 100000 }, 200000), pago, hoyISO: HOY });
    expect(todo).toMatchObject({ titulo: 'Usar todo tu fondo', usa: 100000, queda: 0 });
    expect(todo.texto).toMatch(/^Aún te faltarían \$[\d.]+\.$/);
  });
  it('si Finko ya espera un ingreso, lo que falta lo cuenta y se habla de otro (ADR 302)', () => {
    const sueldo = { id: 'i1', descripcion: 'Sueldo', monto: 300000, frecuencia: 'Mensual', diaPago: 24, activo: true };
    const con = dineroDeInicio({ disponible: 3307500, ahorro: fondo({ acceso: 'mano' }), compromisos: COMPROMISOS, gastos: [], ingresos: [sueldo], hoyISO: HOY });
    const o = opcionesParaPagar({ dinero: con, pago, hoyISO: HOY });
    expect(o[0].queda).toBe(1847500);
    expect(o[1]).toMatchObject({ titulo: 'Esperar otro ingreso', texto: 'Te lo recordamos el viernes 25' });
    const html = htmlOpciones({ dinero: con, pago, hoyISO: HOY });
    expect(html).toContain('$552.500');
    expect(html).toContain('Hasta el 31');
    expect(html).toContain('Ya contamos lo que te llega antes');
  });
  it('escapa el nombre del pago', () => {
    const html = htmlOpciones({ dinero: dinero({ acceso: 'fecha' }), pago: { ...pago, descripcion: '<img src=x>' }, hoyISO: HOY });
    expect(html).not.toContain('<img');
  });
  it('ninguna viene marcada, y el plan que ya había sí lo dice (ADR 357)', () => {
    const datos = { dinero: dinero({ acceso: 'mano' }), pago, hoyISO: HOY };
    expect(htmlOpciones(datos)).not.toContain('aria-current');
    expect(htmlOpciones(datos, 'esperar')).toMatch(/data-plan="esperar" aria-current="true"/);
  });
  it('con los valores ocultos no hay barra que los deje ver', () => {
    const html = htmlOpciones({ dinero: dinero({ acceso: 'mano' }), pago, hoyISO: HOY }, '', true);
    expect(html).toContain('Te quedarían');
    expect(html).not.toMatch(/fondo-barra__linea|--queda:|1\.547\.500/);
  });
  it('el plan dice "Usarías": todavía no se descuenta nada (ADR 360)', () => {
    const html = htmlOpciones({ dinero: dinero({ acceso: 'mano' }), pago, hoyISO: HOY });
    expect(html).toContain('Usarías');
    expect(html).toContain('fondo-barra__linea');
  });
});

describe('el plan', () => {
  const plan = (tipo, x = {}) => ({ tipo, mes: '2026-12', hasta: null, ...x });
  it('vale por el mes, mientras falte dinero y se pueda hacer', () => {
    expect(planVigente(plan('fondo'), dinero({ acceso: 'mano' }), HOY)).toBeTruthy();
    expect(planVigente(plan('fondo', { mes: '2026-11' }), dinero(), HOY)).toBeNull();
    expect(planVigente(plan('fondo'), dinero({}, 9000000), HOY)).toBeNull();
    expect(planVigente(plan('fondo'), dinero({ acceso: 'fecha' }), HOY)).toBeNull();
    expect(planVigente(null, dinero(), HOY)).toBeNull();
  });
  it('esperar vale hasta la víspera del pago', () => {
    expect(recordarEl(4, HOY)).toBe('2026-12-25');
    expect(recordarEl(0, HOY)).toBe('2026-12-23');
    const p = plan('esperar', { hasta: '2026-12-25' });
    expect(planVigente(p, dinero(), '2026-12-24')).toBeTruthy();
    expect(planVigente(p, dinero(), '2026-12-25')).toBeNull();
  });
  it('se dice en una pieza', () => {
    expect(textoDelPlan(plan('fondo'), { dinero: dinero({ acceso: 'mano' }), pago, hoyISO: HOY })).toEqual({ titulo: 'Tu plan: usar tu fondo', texto: 'Después vuelves a ahorrarlo' });
    expect(textoDelPlan(plan('fondo'), { dinero: dinero({ acceso: 'banco' }), pago, hoyISO: HOY })).toEqual({ titulo: 'Tu plan: sacar $852.500 de tu fondo', texto: 'Ve al banco a más tardar el jueves 24. El viernes es festivo.' });
  });
});

describe('dónde está el fondo', () => {
  it('la pregunta marca la respuesta que ya había', () => {
    expect(htmlPregunta()).toContain('una sola vez');
    expect(htmlPregunta('banco')).toMatch(/data-acceso="banco" aria-current="true"/);
  });
});

describe('la hoja', () => {
  const hoja = () => document.getElementById('modal-inicio-plan');
  const enviar = (id) => document.getElementById(id).dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
  beforeEach(() => {
    document.body.innerHTML = '<div class="modal-overlay" id="modal-inicio-plan"><div id="inicio-plan-body"></div></div>';
    Object.assign(S, { cuentas: [{ id: 'a', nombre: 'Bancolombia', banco: 'Bancolombia', saldo: 3307500, activa: true }], ahorro: fondo(), compromisos: COMPROMISOS, gastos: [], ingresos: [], personales: [], apartados: [] });
    S.config = { ...S.config, planPagos: null };
    initInicioPlan();
  });
  it('pregunta una vez, guarda la respuesta y ofrece las opciones', () => {
    despachar('inicio-opciones');
    expect(hoja().textContent).toContain('¿Puedes usar tu fondo?');
    despachar('inicio-fondo-responder', { acceso: 'banco' });
    expect(S.ahorro.fondoEmergencia.acceso).toBe('banco');
    expect(hoja().textContent).toContain('Sacar de tu fondo');
    despachar('inicio-plan-elegir', { plan: 'fondo' });
    expect(S.config.planPagos).toEqual({ tipo: 'fondo', mes: '2026-12', hasta: null });
    expect(planDeInicio().titulo).toContain('$852.500');
    despachar('inicio-opciones');
    expect(hoja().textContent).toContain('Te faltan $852.500');
  });
  it('un CDT pide su fecha, y sin saberla también sigue', () => {
    despachar('inicio-opciones');
    despachar('inicio-fondo-responder', { acceso: 'fecha' });
    document.querySelector('[name="hasta"]').value = '2027-03-15';
    enviar('form-inicio-fondo-fecha');
    expect(S.ahorro.fondoEmergencia).toMatchObject({ acceso: 'fecha', accesoHasta: '2027-03-15' });
    expect(hoja().textContent).toContain('El fondo no se puede usar');
    despachar('inicio-fondo-sin-fecha');
    expect(S.ahorro.fondoEmergencia.accesoHasta).toBeNull();
  });
  it('sin fondo no pregunta', () => {
    S.ahorro = fondo({ activo: false });
    S.cuentas[0].saldo = 500000;
    despachar('inicio-opciones');
    expect(hoja().textContent).toContain('Te faltan');
  });
});
