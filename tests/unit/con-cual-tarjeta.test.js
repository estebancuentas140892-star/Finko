/**
 * con-cual-tarjeta.test.js - "con tarjeta de crédito" cuando hay varias
 * (BUG-057): ni se elige una ni se descuenta de la cuenta de siempre.
 */

import { describe, expect, it } from 'vitest';
import { entender } from '../../modules/dominio/documentos/entender.js';
import { faltaLaTarjeta } from '../../modules/ui/anotar-datos.js';
import { htmlVarios } from '../../modules/ui/anotar-vista.js';
import * as md from '../../modules/ui/mano-datos.js';

const HOY = '2026-12-22';
const cta = (id, banco) => ({ id, nombre: banco, banco, tipo: 'Ahorros', saldo: 1000000, activa: true });
const CUENTAS = [cta('b', 'Bancolombia'), cta('n', 'Nequi')];
const VISA = { id: 'v', descripcion: 'Visa Bancolombia' };
const MASTER = { id: 'm', descripcion: 'Mastercard Davivienda' };
const leer = (texto, tarjetas = [VISA, MASTER]) => entender({ texto, hoy: HOY, cuentas: CUENTAS, tarjetas, personales: [], cuentaDeSiempre: () => 'n' }).lista;
const uno = (...x) => leer(...x)[0];

describe('entender: con varias tarjetas se pregunta con cuál', () => {
  it.each(['Almuerzo 30 mil con tarjeta de crédito', 'almuerzo 30 mil con la tarjeta', 'pagué 30 mil del almuerzo con mi tarjeta de crédito', 'almuerzo 30 mil tarjeta de crédito'])('"%s" no toma la cuenta de siempre', (frase) => {
    expect(uno(frase)).toMatchObject({ tipo: 'gasto', monto: 30000, cuentaId: null, cuentaDicha: false, conCual: true });
  });

  it('las cuotas dichas se guardan para cuando se elija', () => {
    expect(uno('Zapatos 300 mil con tarjeta de crédito a 6 cuotas')).toMatchObject({ cuentaId: null, conCual: true, cuotas: 6 });
  });

  it('dos del mismo banco: tampoco se elige ni se usa su cuenta', () => {
    const dos = [VISA, { id: 'x', descripcion: 'Mastercard Bancolombia' }];
    expect(uno('Almuerzo 30 mil con la tarjeta de crédito Bancolombia', dos)).toMatchObject({ cuentaId: null, conCual: true });
    expect(uno('Almuerzo 30 mil con la Visa Bancolombia', dos)).toMatchObject({ cuentaId: 'tc:v' });
  });

  it('si se dijo con qué, no se pregunta', () => {
    expect(uno('Almuerzo 30 mil con la Visa')).toMatchObject({ cuentaId: 'tc:v', cuotas: 1 });
    expect(uno('Almuerzo 30 mil con Nequi')).toMatchObject({ cuentaId: 'n', cuentaDicha: true });
    for (const frase of ['Almuerzo 30 mil con la Visa', 'Almuerzo 30 mil con Nequi', 'Almuerzo 30 mil', 'Almuerzo 30 mil con tarjeta débito', 'Almuerzo 30 mil con la tarjeta Nequi']) expect(uno(frase).conCual).toBeUndefined();
  });

  it('con una sola es esa, y sin ninguna queda como antes', () => {
    expect(uno('Almuerzo 30 mil con tarjeta de crédito', [VISA])).toMatchObject({ cuentaId: 'tc:v' });
    expect(uno('Almuerzo 30 mil con tarjeta de crédito', []).conCual).toBeUndefined();
  });

  it('entre varios gastos, solo el de la tarjeta', () => {
    const lista = leer('Almuerzo 20 mil con Nequi y zapatos 100 mil con tarjeta de crédito');
    expect(lista.map(faltaLaTarjeta)).toEqual([false, true]);
    expect(htmlVarios(lista, { cuentas: CUENTAS, tarjetas: [VISA, MASTER], hoyISO: HOY })).toContain('Falta la tarjeta, hoy');
  });
});

describe('a mano: no se guarda sin decir con cuál', () => {
  const S = { cuentas: CUENTAS, compromisos: [], gastos: [] };
  const D = { hoyISO: HOY, nivel: 'principiante', ocultos: false, plata: String };
  const m = md.deLaAnotacion(uno('Zapatos 300 mil con tarjeta de crédito a 6 cuotas'));

  it('pide la tarjeta y no dice que las cuentas no cambian', () => {
    expect(m).toMatchObject({ cuentaId: null, conCual: true, cuotas: 6 });
    expect(md.falta(m, S)).toEqual({ campo: 'cuenta', texto: 'Tienes varias tarjetas. Elige con cuál pagaste.' });
    expect(md.comoQueda(m, S, D)).toBe('');
  });

  it('con la tarjeta o una cuenta elegida, se guarda', () => {
    expect(md.falta({ ...m, cuentaId: 'tc:v' }, S)).toBeNull();
    expect(md.falta({ ...m, cuentaId: 'n' }, S)).toBeNull();
    // '' es una cuenta que no está en Finko.
    expect(md.falta({ ...m, cuentaId: '' }, S)).toBeNull();
  });

  it('al cambiar a otra cosa, vuelve la cuenta de siempre', () => {
    expect(md.loQueQueda(m, 'ingreso')).not.toHaveProperty('cuentaId');
    expect(md.loQueQueda({ ...m, cuentaId: 'n' }, 'ingreso').cuentaId).toBe('n');
  });
});
