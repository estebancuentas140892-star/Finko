/**
 * pago-dicho.test.js - a cuál pago fijo corresponde lo que se contó o se leyó
 * (ADR 277 D6): uno que ya existe nunca queda anotado como un gasto aparte.
 */

import { describe, it, expect } from 'vitest';
import { entender } from '../../modules/dominio/documentos/entender.js';
import { pagoLeido } from '../../modules/dominio/documentos/pago-dicho.js';

const f = (id, label, monto, categoria, x = {}) => ({ id, label, monto, categoria, marca: null, pendiente: true, ...x });
const FIJOS = [
  f('luz', 'Luz', 89_000, 'Servicios públicos'), f('agu', 'Agua', 61_000, 'Servicios públicos', { pendiente: false }), f('arr', 'Arriendo', 1_350_000, 'Arriendo'),
  f('int', 'Internet', 120_000, 'Internet y TV', { marca: 'claro' }), f('net', 'Netflix', 44_900, 'Streaming', { marca: 'netflix', pendiente: false }),
];
const uno = (texto, extra = {}) => entender({ texto, hoy: '2026-12-22', cuentas: [{ id: 'n', nombre: 'Nequi', banco: 'Nequi' }], tarjetas: [], personales: [], fijos: FIJOS, ...extra }).lista[0];

describe('desde Registrar', () => {
  it.each([
    ['Ya pagué la luz, 92 mil con Nequi', { tipo: 'pago-fijo', fijoId: 'luz', monto: 92_000, cuentaId: 'n' }],
    ['ya pague la energia', { tipo: 'pago-fijo', fijoId: 'luz', monto: null }],
    ['Pagué Netflix', { tipo: 'pago-fijo', fijoId: 'net' }],
    ['compré agua, 2 mil', { tipo: 'gasto', monto: 2_000 }],
    ['Pagué el recibo, 92 mil', { tipo: 'pago-fijo', fijoId: 'luz' }],
    ['pagué el gas, 38 mil', { tipo: 'gasto', monto: 38_000 }],
    ['almuerzo 22 mil', { tipo: 'gasto' }],
  ])('%s', (frase, espera) => { expect(uno(frase)).toMatchObject(espera); });

  it('aunque se haya empezado por un gasto; si la persona lo vuelve gasto, se respeta', () => {
    expect(uno('Pagué el arriendo', { tipo: 'gasto' })).toMatchObject({ tipo: 'pago-fijo', fijoId: 'arr' });
    expect(uno('Pagué el arriendo', { tipo: 'gasto', firme: true }).tipo).toBe('gasto');
  });
});

describe('desde Fijos', () => {
  const pago = (texto, extra) => uno(texto, { tipo: 'pago-fijo', ...extra });

  it('si puede ser de dos, los da para preguntar', () => {
    const dos = FIJOS.map(x => ({ ...x, pendiente: true }));
    expect(pago('Ya pagué el recibo, 92 mil', { fijos: dos })).toMatchObject({ fijoId: null, cuales: ['luz', 'agu'] });
    const luces = [f('l1', 'Luz de la casa', 80_000, 'Servicios públicos'), f('l2', 'Luz de la finca', 40_000, 'Servicios públicos')];
    expect(pago('Ya pagué la luz', { fijos: luces })).toMatchObject({ fijoId: null, cuales: ['l1', 'l2'] });
  });

  it('si no existe, da el nombre para crearlo', () => {
    expect(pago('Ya pagué el gas, 38 mil con Nequi')).toMatchObject({ tipo: 'pago-fijo', fijoId: null, cuales: [], nombre: 'Gas', monto: 38_000 });
  });

  it('con el + tocado en Fijos también; sin decir que se pagó, sigue siendo un gasto', () => {
    expect(uno('Ya pagué el gas, 38 mil con Nequi', { enFijos: true })).toMatchObject({ tipo: 'pago-fijo', fijoId: null, cuales: [], nombre: 'Gas' });
    expect(uno('almuerzo 22 mil', { enFijos: true }).tipo).toBe('gasto');
    expect(uno('Ya pagué el gas, 38 mil', { enFijos: true, tipo: 'gasto', firme: true }).tipo).toBe('gasto');
  });

  it('"cada 6" es uno nuevo', () => {
    expect(pago('Gas, 38 mil cada 6')).toMatchObject({ tipo: 'fijos', nombre: 'Gas', monto: 38_000, diaPago: 6, yaPago: null });
  });

  it('uno nuevo: a cuotas y pagado de una vez', () => {
    expect(uno('Lavadora, 110 mil a 12 cuotas', { tipo: 'fijos' })).toMatchObject({ tipo: 'fijos', nombre: 'Lavadora', monto: 110_000, cuotas: 12 });
    expect(uno('Seguro, 80 mil cada 6 meses', { tipo: 'fijos' })).toMatchObject({ cuotas: null, frecuencia: 'Semestral' });
    expect(uno('Ayer pagué el gas, 38 mil', { tipo: 'fijos' })).toMatchObject({ yaPago: true, diaPago: 21 });
  });
});

describe('de un mensaje o una factura', () => {
  const epm = monto => pagoLeido({ nombre: 'EPM', monto, marca: 'epm', categoria: 'Servicios públicos' }, FIJOS);
  it('la empresa que no dice cuál se decide por el valor', () => {
    expect(epm(92_400).fijoId).toBe('luz');
    expect(epm(61_000).fijoId).toBe('agu');
  });
  it('si el valor no se parece a ninguno, pregunta entre los que faltan', () => {
    expect(epm(300_000)).toEqual({ fijoId: null, cuales: ['luz'] });
  });
  it('la marca de un fijo gana; un negocio cualquiera no es un fijo', () => {
    expect(pagoLeido({ nombre: 'Claro', monto: 1, marca: 'claro', categoria: 'Celular' }, FIJOS).fijoId).toBe('int');
    expect(pagoLeido({ nombre: 'Agua Bendita', monto: 90_000 }, FIJOS)).toEqual({ fijoId: null, cuales: [] });
    expect(pagoLeido({ nombre: 'Arriendo Casa', monto: 1 }, FIJOS, { porNombre: true }).fijoId).toBe('arr');
  });
});

describe('en dólares o euros', () => {
  it.each([
    ['Hosting 1.200 dólares', 'gasto', 'Hosting', 'USD', 1200], ['ChatGPT US$20', 'gasto', 'ChatGPT', 'USD', 20],
    ['Camisa, 15,99 usd con Nequi', 'gasto', 'Camisa', 'USD', 15.99], ['Cena 30 euros', 'gasto', 'Cena', 'EUR', 30],
    ['Gasté veinte dólares en una camisa', 'gasto', 'Camisa', 'USD', 20], ['Pagué Netflix 10 dólares', 'pago-fijo', 'Netflix', 'USD', 10],
  ])('%s: no se guarda como pesos', (frase, tipo, nombre, moneda, montoOriginal) => {
    expect(uno(frase)).toMatchObject({ tipo, nombre, monto: null, moneda, montoOriginal });
  });

  it('si también se dicen los pesos, son los que cobraron (ADR 280)', () => {
    expect(uno('Hosting 10 dólares, 42 mil pesos')).toMatchObject({ nombre: 'Hosting', monto: 42_000, moneda: 'USD', montoOriginal: 10 });
  });

  it('comprar dólares con pesos es un gasto en pesos', () => {
    expect(uno('Compré dólares, 500 mil')).toMatchObject({ monto: 500_000 });
  });

  it('en una lista, solo ese queda sin valor', () => {
    const { lista } = entender({ texto: 'Hosting 10 dólares, taxi 16 mil', hoy: '2026-12-22', cuentas: [], tarjetas: [], personales: [], fijos: [] });
    expect(lista.map(a => [a.nombre, a.monto, a.moneda ?? 'COP'])).toEqual([['Hosting', null, 'USD'], ['Taxi', 16_000, 'COP']]);
  });
});
