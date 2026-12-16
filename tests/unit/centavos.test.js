/**
 * CEN.1 (ADR 221): "Mostrar centavos". Apagado, todo igual que siempre
 * (redondeado); encendido, lo que trae centavos los dice y los campos de
 * dinero leen y escriben la coma.
 */
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { S, createInitialState } from '../../modules/core/state.js';
import { f } from '../../modules/infra/utils.js';
import { miles, desdeMiles } from '../../modules/infra/miles.js';
import { montoEnPalabras, htmlTecladoFinko, montarTecladoFinko } from '../../modules/ui/teclado-finko.js';

beforeEach(() => { Object.assign(S, createInitialState()); });
afterEach(() => { S.config.centavos = false; document.body.innerHTML = ''; });

describe('apagado: lo de siempre', () => {
  it('f redondea', () => {
    expect(f(5000.6)).toBe('$5.001');
    expect(f(5000)).toBe('$5.000');
    expect(f(-1200)).toBe('-$1.200');
  });

  it('miles y desdeMiles son enteros', () => {
    expect(miles('1500000')).toBe('1.500.000');
    expect(miles(5000.6)).toBe('5.001');
    expect(desdeMiles('1.500.000')).toBe(1_500_000);
    expect(desdeMiles('-120.000')).toBe(-120_000);
    expect(desdeMiles('')).toBeNull();
  });

  it('el teclado trae "000"', () => {
    document.body.innerHTML = htmlTecladoFinko();
    expect(document.querySelector('[data-tecla="000"]')).not.toBeNull();
    expect(document.querySelector('[data-tecla=","]')).toBeNull();
  });
});

describe('encendido', () => {
  beforeEach(() => { S.config.centavos = true; });

  it('f dice los centavos solo si los hay', () => {
    expect(f(5000.6)).toBe('$5.000,60');
    expect(f(5000.05)).toBe('$5.000,05');
    expect(f(5000)).toBe('$5.000');
    expect(f(-5000.6)).toBe('-$5.000,60');
    expect(f(0.5)).toBe('$0,50');
    expect(f(5000.996)).toBe('$5.001');
  });

  it('miles escribe la coma y hasta dos decimales', () => {
    expect(miles('5000,6')).toBe('5.000,6');
    expect(miles('5000,')).toBe('5.000,');
    expect(miles('5000,678')).toBe('5.000,67');
    expect(miles(5000.6)).toBe('5.000,60');
    expect(miles(5000)).toBe('5.000');
    expect(miles('1500000')).toBe('1.500.000');
  });

  it('desdeMiles lee el campo ("5.000,60") y lo que entrega el formulario ("5000.6")', () => {
    expect(desdeMiles('5.000,60')).toBe(5000.6);
    expect(desdeMiles('5.000,6')).toBe(5000.6);
    expect(desdeMiles('5000.6')).toBe(5000.6);
    expect(desdeMiles('5.000')).toBe(5000);
    expect(desdeMiles('1.500.000')).toBe(1_500_000);
    expect(desdeMiles('-1.200,50')).toBe(-1200.5);
    expect(desdeMiles(',')).toBeNull();
  });

  it('la lectura en palabras dice los centavos', () => {
    expect(montoEnPalabras(5000.6)).toBe('Cinco mil pesos con sesenta centavos');
    expect(montoEnPalabras(1.01)).toBe('Un peso con un centavo');
    expect(montoEnPalabras(0.5)).toBe('Cincuenta centavos');
  });

  it('el teclado cambia "000" por la coma y escribe hasta dos decimales', () => {
    document.body.innerHTML = `<div id="r">${htmlTecladoFinko()}</div><input id="m" data-miles />`;
    const raiz = document.getElementById('r');
    const campo = document.getElementById('m');
    montarTecladoFinko(raiz, campo);
    expect(raiz.querySelector('[data-tecla="000"]')).toBeNull();
    for (const t of ['5', '0', '0', '0', ',', '6', '0', '9']) raiz.querySelector(`[data-tecla="${t}"]`).click();
    expect(campo.value).toBe('5.000,60');
    expect(desdeMiles(campo.value)).toBe(5000.6);
  });
});
