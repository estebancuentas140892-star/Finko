/** apunte.test.js - las palabras y las piezas de "Apunte rápido" (ADR 293 y 324). */

import { describe, expect, it } from 'vitest';
import { readFileSync, statSync } from 'node:fs';
import { TINO_EN_CAPAS } from '../../modules/infra/ilustraciones.js';
import * as apunte from '../../modules/ui/apunte.js';
import { htmlComo, htmlQue } from '../../modules/ui/entrada.js';
import { cuentaNueva } from '../../modules/ui/mano-datos.js';
import { f } from '../../modules/infra/utils.js';
import { leerFrase } from '../../modules/ui/lo-dicho.js';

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

it('"Me prestaron" es un préstamo, con su propio título', () => {
  expect([apunte.opcionDe('deudas').nombre, apunte.tituloDe('deudas'), apunte.tituloDe('presto')]).toEqual(['Préstamo', 'Me prestaron', 'Presté']);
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

describe('las formas de contarlo (ADR 324)', () => {
  const formas = (...con) => [...apunte.htmlFormas(...con).matchAll(/data-action="(.*?)"(?: data-forma="(.*?)")?/g)].map(x => x[2] ?? x[1]);
  it('las cinco, a un toque', () => expect(formas(true)).toEqual(['apunte-hablar', 'apunte-foto', 'apunte-archivo', 'apunte-mensaje', 'apunte-escribir']));
  it('sin voz en el celular, todo lo demás sigue', () => expect(formas(false)).toEqual(['apunte-foto', 'apunte-archivo', 'apunte-mensaje', 'apunte-escribir']));
  it('desde Inicio son las mismas', () => expect(formas(true, { desdeInicio: true, tipo: 'gasto' })).toEqual(['hablar', 'foto', 'archivo', 'mensaje', 'escribir']));
});

describe('un retiro es una transferencia al efectivo (ADR 324)', () => {
  it('cada uno se llama distinto', () => expect([apunte.tituloDe('transferir'), apunte.tituloDe('transferir', true), apunte.tituloDe('gasto')]).toEqual(['Transferí', 'Retiré', 'Gasté']));
  it('dice lo que falta con sus palabras', () => expect(apunte.falta(m('transferir', { monto: null }), S, true).texto).toBe('Escribe cuánto sacaste.'));
});

describe('cómo empieza el + (ADR 381 D13 a D22)', () => {
  const nombres = html => [...html.matchAll(/<b>(.*?)<\/b>/g)].map(x => x[1]);
  it('los cinco, y solo cerrar', () => {
    expect(nombres(htmlQue())).toEqual(['Gasté', 'Me llegó', 'Presté', 'Retiré', 'Transferí']);
    expect(htmlQue()).toContain('modal-close');
    expect(htmlQue()).not.toContain('mano-atras');
  });
  it('cómo se cuenta: sin voz en el navegador, sin Hablar', () => {
    const [gasto] = apunte.OPCIONES;
    expect(nombres(htmlComo(gasto, { voz: true, cierra: false }))).toEqual(['Hablar', 'Leer documento', 'Mensaje', 'A mano']);
    expect(nombres(htmlComo(gasto, { voz: false, cierra: true }))).toEqual(['Leer documento', 'Mensaje', 'A mano']);
  });
  it('cada Tino de Registrar tiene sus dos capas, livianas y guardadas para abrir sin internet', () => {
    const sw = readFileSync('service-worker.js', 'utf-8');
    for (const pose of Object.keys(TINO_EN_CAPAS)) for (const capa of ['', '-f']) {
      expect(statSync(`assets/tino/tino-${pose}${capa}.webp`).size, pose).toBeLessThan(80 * 1024);
      expect(sw).toContain(`'./assets/tino/tino-${pose}${capa}.webp'`);
    }
  });
});

it('lo que propone decir, Finko lo entiende', () => {
  const tipos = ['gasto', 'ingreso', 'presto', 'deudas', 'transferir', 'retiro'];
  for (const t of tipos) for (const lugar of ['', 'gast']) {
    const frase = apunte.ejemploDe(t, lugar);
    expect(apunte.htmlEjemplo(t, lugar)).toContain(`“${frase}”`);
    expect(leerFrase(frase).lista, frase).toEqual([expect.objectContaining({ monto: expect.any(Number) })]);
  }
});

it('lo escrito por la persona no entra como HTML', () => {
  expect(apunte.detalle(m('presto', { nombre: '<img src=x>' }), S, como())).not.toContain('<img');
  expect(apunte.htmlParece({ titulo: 'x', texto: '<img src=x>', parte: 'gast', icono: 'info', no: '', accion: 'y' })).not.toContain('<img');
});
