/** apunte.test.js - las palabras y las piezas de "Apunte rápido" (ADR 293). */

import { describe, expect, it } from 'vitest';
import * as apunte from '../../modules/ui/apunte.js';
import { cuentaNueva } from '../../modules/ui/mano-datos.js';
import { f } from '../../modules/infra/utils.js';

const HOY = '2026-12-22';
const S = {
  cuentas: [{ id: 'a', nombre: 'Bancolombia', banco: 'Bancolombia', tipo: 'Ahorros', saldo: 1000000, activa: true }],
  gastos: [], compromisos: [], presupuestos: [], metas: [], apartados: [], personales: [], ingresos: [], ingresosPuntuales: [], inversiones: [],
  ahorro: { aportes: [] }, config: {}, perfil: {},
};
const como = (nivel = 'intermedio') => ({ hoyISO: HOY, nivel, ocultos: false, plata: f });
const m = (tipo, con = {}) => ({ tipo, monto: 50000, nombre: 'Ana', fecha: HOY, cuentaId: 'a', ...con });
const texto = html => html.replace(/<[^>]+>/g, '');

it('caben un gasto, un ingreso, una transferencia y los dos préstamos; lo demás, no', () => {
  expect(['gasto', 'ingreso', 'transferir', 'presto', 'deudas'].every(apunte.cabeEnElApunte)).toBe(true);
  expect(['fijos', 'metas', 'abono', 'cuenta'].some(apunte.cabeEnElApunte)).toBe(false);
});

it('"Me prestaron" deja marcado Préstamo', () => {
  const marcados = [...apunte.htmlOpciones('deudas').matchAll(/aria-pressed="true"[\s\S]*?<b>(.*?)<\/b>/g)].map(x => x[1]);
  expect(marcados).toEqual(['Préstamo']);
});

describe('lo que falta, con las palabras de cada una', () => {
  it.each([
    ['gasto', { monto: null }, 'monto', 'Escribe cuánto fue.'],
    ['presto', { nombre: '' }, 'nombre', 'Escribe a quién le prestaste.'],
    ['deudas', { nombre: '', meEntro: true, aQuien: 'persona' }, 'nombre', 'Escribe quién te prestó.'],
    ['deudas', { monto: null }, 'monto', 'Escribe cuánto te prestaron.'],
    ['transferir', { destinoId: null }, 'destino', 'Elige a dónde llegó.'],
  ])('%s %o', (tipo, con, campo, dicho) => expect(apunte.falta(m(tipo, con), S)).toMatchObject({ campo, texto: dicho }));
  it('un gasto y un ingreso se guardan sin nombre', () => expect([apunte.falta(m('gasto', { nombre: '' }), S)]).toEqual([null]));
});

describe('lo que queda y lo que no cuenta', () => {
  it('prestar baja la cuenta; que presten la sube', () => {
    expect(apunte.comoQueda(m('presto'), S, como())).toBe(`En Bancolombia te quedan ${f(950000)}.`);
    expect(apunte.comoQueda(m('deudas', { meEntro: true }), S, como())).toBe(`Bancolombia sube a ${f(1050000)}.`);
    expect(apunte.comoQueda(m('presto', { cuentaId: null }), S, como())).toBe('Tus cuentas no cambian.');
  });
  it('sin valor no dice nada', () => expect(apunte.comoQueda(m('gasto', { monto: null }), S, como())).toBe(''));
  it('pasar a una cuenta nueva la nombra', () => expect(apunte.comoQueda(m('transferir', { destinoId: cuentaNueva('Daviplata') }), S, como())).toContain(`Daviplata queda en ${f(50000)}`));
  it('un préstamo no es un gasto ni un ingreso', () => {
    expect(texto(apunte.detalle(m('presto'), S, como()))).toBe(`Ana te debe ${f(50000)}. No cuenta como gasto.`);
    expect(texto(apunte.detalle(m('deudas'), S, como()))).toBe(`Le debes ${f(50000)} a Ana. No cuenta como ingreso.`);
    expect(apunte.detalle(m('transferir', { monto: null }), S, como())).toBe('Solo cambia de lugar. No cuenta como gasto ni como ingreso.');
  });
  it('a quien empieza no le habla de sus pagos', () => expect(apunte.detalle(m('ingreso'), S, como('principiante'))).toBe(''));
});

it('sin voz en el celular solo ofrece la foto', () => {
  expect(apunte.htmlFormas(false)).not.toContain('apunte-hablar');
  expect(apunte.htmlFormas(false)).toContain('apunte-foto');
});

it('lo escrito por la persona no entra como HTML', () => {
  expect(apunte.detalle(m('presto', { nombre: '<img src=x>' }), S, como())).not.toContain('<img');
  expect(apunte.htmlParece({ titulo: 'x', texto: '<img src=x>', parte: 'gast', icono: 'info', no: '', accion: 'y' })).not.toContain('<img');
});
