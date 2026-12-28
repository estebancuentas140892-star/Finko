/**
 * tarjetas-de-banco.test.js - ADR 372: cada cuenta y tarjeta de crédito con los
 * colores de su banco, y la fecha de corte y la cuota de manejo que guardan.
 */
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { S } from '../../modules/core/state.js';
import { BANCOS_CO } from '../../modules/core/constants.js';
import { tonosDeTarjeta } from '../../modules/infra/tonos.js';
import { coloresDeTarjeta } from '../../modules/infra/marcas.js';
import { normalizarCompromiso, validarCompromiso } from '../../modules/dominio/compromisos/logic.js';
import { normalizarCuenta, pagoDeTarjeta } from '../../modules/dominio/tesoreria/logic.js';
import { abrirTarjetaDeBanco, marcarCuentaNueva, renderListaCuentas, renderTarjetasTC } from '../../modules/dominio/tesoreria/view.js';

const CREADA = '2026-01-01T00:00:00.000Z';
const cuenta = (o = {}) => ({
  id: 'c1', nombre: 'Bancolombia Ahorros', banco: 'Bancolombia', tipo: 'Ahorros', saldo: 1_240_000, activa: true, fechaCreacion: CREADA, ...o,
});
const tarjeta = (o = {}) => ({
  id: 't1', tipo: 'deuda-entidad', categoria: 'Tarjeta de crédito', descripcion: 'Tarjeta Bancolombia', saldoTotal: 734_500,
  cupoTotal: 4_000_000, cuotaMensual: 186_500, diaPago: 28, frecuencia: 'Mensual', activo: true, fechaCreacion: '2026-12-01T00:00:00.000Z', ...o,
});
const datos = id => Object.fromEntries([...document.querySelectorAll(`.cuenta-card[data-id="${id}"] .cuenta-card__dato`)]
  .map(d => [d.querySelector('dt').textContent, d.querySelector('dd').textContent]));
const abiertas = () => [...document.querySelectorAll('.cuenta-card--abierta')].map(t => t.dataset.id);

beforeEach(() => {
  vi.useFakeTimers({ now: new Date(2026, 11, 28, 10) });
  document.body.innerHTML = '<div id="lista-tesoreria"></div><div id="tesoreria-tarjetas"></div>';
  S.config = { nivel: 'principiante', ocultarSaldo: false, ocultarPorSeccion: {} };
  S.cuentas = [cuenta(), cuenta({ id: 'c2', nombre: 'Nequi', banco: 'Nequi', tipo: 'Nequi', saldo: 185_000 })];
  S.compromisos = [tarjeta()];
  S.gastos = [];
  marcarCuentaNueva(null);
});
afterEach(() => { vi.useRealTimers(); });

describe('los colores', () => {
  const lineal = v => (v / 255 <= 0.04045 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4);
  const luminancia = hex => { const [r, g, b] = [1, 3, 5].map(i => lineal(parseInt(hex.slice(i, i + 2), 16))); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
  const contraste = (a, b) => { const [x, y] = [luminancia(a), luminancia(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); };

  it('la letra se lee sobre todos los tonos de todos los bancos', () => {
    for (const { id, color, texto = '#ffffff' } of BANCOS_CO) {
      for (const [parte, tono] of Object.entries(tonosDeTarjeta(color, texto))) {
        expect(contraste(texto, tono), `${id} ${parte} ${tono}`).toBeGreaterThanOrEqual(4.5);
      }
    }
  });

  it('sin marca, lleva los de Finko', () => {
    expect(coloresDeTarjeta(null)).toMatch(/^--tj-letra:#ffffff;--tj-alto:#[0-9a-f]{6};/);
  });
});

describe('lo que guarda', () => {
  const alta = o => normalizarCompromiso({ tipo: 'deuda-entidad', categoria: 'Tarjeta de crédito', descripcion: 'Tarjeta', saldoTotal: '0', cupoTotal: '1000000', ...o });

  it('el corte y la cuota de manejo de la tarjeta; 0 es "no me cobran" y vacío, que no se sabe', () => {
    expect(alta({ diaCorte: '20', cuotaManejo: '24500' })).toMatchObject({ diaCorte: 20, cuotaManejo: 24_500 });
    expect(alta({ cuotaManejo: '0' })).toMatchObject({ diaCorte: null, cuotaManejo: 0 });
    expect(alta({ diaCorte: '', cuotaManejo: '' })).toMatchObject({ diaCorte: null, cuotaManejo: null });
  });

  it('otra deuda no los guarda', () => {
    expect(alta({ categoria: 'Vivienda', diaCorte: '20', cuotaManejo: '24500' })).toMatchObject({ diaCorte: null, cuotaManejo: null });
  });

  it('un día que no existe no pasa', () => {
    const errores = validarCompromiso({ tipo: 'deuda-entidad', categoria: 'Tarjeta de crédito', descripcion: 'T', saldoTotal: 1000, cuotaMensual: 100, diaPago: 5, frecuencia: 'Mensual', cupoTotal: 5000, diaCorte: 32 });
    expect(errores.join()).toContain('fecha de corte');
  });

  it('la cuenta distingue "no me cobran" de no haberlo dicho', () => {
    const base = { banco: 'Bancolombia', tipo: 'Ahorros', saldo: '1000' };
    expect(normalizarCuenta({ ...base, sinCuotaManejo: 'si' }).sinCuotaManejo).toBe(true);
    expect(normalizarCuenta(base).sinCuotaManejo).toBe(false);
    expect(normalizarCuenta({ ...base, sinCuotaManejo: 'si', cuotaManejoActiva: 'on', cuotaManejoMonto: '9000', cuotaManejoDia: '5' }).sinCuotaManejo).toBe(false);
  });
});

describe('pagoDeTarjeta()', () => {
  const abono = (o = {}) => ({ id: 'g1', compromisoId: 't1', monto: 186_500, fecha: '2026-12-20', categoria: 'Deudas', ...o });

  it('lo de este mes, y lo que falta si abonó una parte', () => {
    expect(pagoDeTarjeta(tarjeta(), [], '2026-12-20')).toEqual({ fecha: '2026-12-28', monto: 186_500, vencido: false });
    expect(pagoDeTarjeta(tarjeta(), [abono({ monto: 86_500 })], '2026-12-20')).toMatchObject({ monto: 100_000 });
  });

  it('pagado este mes, el del siguiente, también al cambiar de año', () => {
    expect(pagoDeTarjeta(tarjeta(), [abono()], '2026-12-20')).toEqual({ fecha: '2027-01-28', monto: 186_500, vencido: false });
  });

  it('pasado su día, vencido', () => {
    expect(pagoDeTarjeta(tarjeta({ diaPago: 10 }), [], '2026-12-28')).toMatchObject({ fecha: '2026-12-10', vencido: true });
  });

  it('el día 31 en un mes corto es el último; y nunca más de lo que debe', () => {
    expect(pagoDeTarjeta(tarjeta({ diaPago: 31, saldoTotal: 50_000, fechaCreacion: '2027-02-01T12:00:00.000Z' }), [], '2027-02-10')).toEqual({ fecha: '2027-02-28', monto: 50_000, vencido: false });
  });

  it('sin deuda, o sin pago anotado, nada', () => {
    expect(pagoDeTarjeta(tarjeta({ saldoTotal: 0 }), [], '2026-12-20')).toBeNull();
    expect(pagoDeTarjeta(tarjeta({ cuotaMensual: 0, diaPago: null }), [], '2026-12-20')).toBeNull();
  });
});

describe('las tarjetas', () => {
  const pintar = () => { renderListaCuentas(); renderTarjetasTC(); };

  it('una abierta a la vez, la primera al entrar; volver a pintar no la cambia', () => {
    pintar();
    expect(abiertas()).toEqual(['c1']);
    abrirTarjetaDeBanco('t1');
    expect(abiertas()).toEqual(['t1']);
    const [cerrada, abierta] = ['c1', 't1'].map(id => document.querySelector(`.cuenta-card[data-id="${id}"] .list-item__detalle`));
    expect([cerrada.dataset.action, cerrada.getAttribute('aria-expanded')]).toEqual(['cuenta-abrir', 'false']);
    expect([abierta.dataset.action, abierta.getAttribute('aria-expanded')]).toEqual(['compromiso-detalle', 'true']);
    pintar();
    expect(abiertas()).toEqual(['t1']);
  });

  it('la cuenta dice su 4x1000 y su cuota, y pide lo que falta', () => {
    S.cuentas = [cuenta({ exenta4x1000: true, cuotaManejo: { monto: 14_500, diaCobro: 5 } }), cuenta({ id: 'c2', exenta4x1000: false, sinCuotaManejo: true }), cuenta({ id: 'c3', exenta4x1000: null }),
      cuenta({ id: 'c4', nombre: 'Efectivo', banco: 'Efectivo', tipo: 'Efectivo' })];
    pintar();
    expect(datos('c1')).toEqual({ '4x1000': 'Exenta', 'Cuota de manejo': '$14.500 al mes' });
    expect(datos('c2')).toEqual({ '4x1000': 'Lo paga', 'Cuota de manejo': 'No cobra' });
    expect(datos('c3')).toEqual({ '4x1000': '¿Es exenta?', 'Cuota de manejo': 'Agrégala' });
    expect(datos('c4')).toEqual({});
  });

  it('la de crédito dice el pago, el cupo, el corte y la cuota', () => {
    S.compromisos = [tarjeta({ diaCorte: 20, cuotaManejo: 24_500 }), tarjeta({ id: 't2', saldoTotal: 0, cuotaManejo: 0 }), tarjeta({ id: 't3', saldoTotal: 4_500_000, diaPago: 10 })];
    pintar();
    expect(datos('t1')).toEqual({ 'Paga el 28 de diciembre': '$186.500', 'Cupo que te queda': '$3.265.500', 'Fecha de corte': 'Día 20', 'Cuota de manejo': '$24.500 al mes' });
    expect(datos('t2')).toEqual({ 'Este mes': 'Nada por pagar', 'Cupo que te queda': '$4.000.000', 'Fecha de corte': 'Agrégala', 'Cuota de manejo': 'No cobra' });
    expect(datos('t3')).toMatchObject({ 'Venció el 10 de diciembre': '$186.500', 'Pasaste el cupo por': '$500.000' });
  });

  it('el interés y el cupo total, solo en Avanzado', () => {
    S.compromisos = [tarjeta({ tasa: 0.2534, tasaUnidad: 'EA' })];
    for (const nivel of ['principiante', 'intermedio']) {
      S.config.nivel = nivel;
      pintar();
      expect(datos('t1')).not.toHaveProperty('Interés');
    }
    S.config.nivel = 'avanzado';
    pintar();
    expect(datos('t1')).toMatchObject({ Interés: '1,9 % al mes', 'Cupo total': '$4.000.000' });
  });

  it('con el ojo cerrado no queda ningún monto', () => {
    S.config.ocultarSaldo = true;
    S.compromisos = [tarjeta({ cuotaManejo: 24_500 })];
    pintar();
    expect([...document.querySelectorAll('.cuenta-card__cuerpo')].map(e => e.textContent).join()).not.toMatch(/\$\s?\d/);
    expect(document.querySelector('.cuenta-card__barra-uso').style.width).toBe('0%');
  });

  it('un nombre solo "Tarjeta de crédito" no se queda sin nombre', () => {
    S.compromisos = [tarjeta({ descripcion: 'Tarjeta de crédito' }), tarjeta({ id: 't2', descripcion: 'Tarjeta de crédito Nubank' })];
    pintar();
    const sobra = id => document.querySelector(`.cuenta-card[data-id="${id}"] .cuenta-card__sobra`)?.textContent ?? '';
    expect([sobra('t1'), sobra('t2')]).toEqual(['', 'Tarjeta de crédito ']);
  });
});
