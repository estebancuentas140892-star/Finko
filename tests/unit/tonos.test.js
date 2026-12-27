/** infra/tonos.js: los cuatro tonos del cuadro de una marca (ADR 311). */
import { describe, it, expect } from 'vitest';
import { blancoSeLee, tonosDeMarca } from '../../modules/infra/tonos.js';
import { MARCAS, BANCOS_CO } from '../../modules/core/constants.js';

const canales = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
const claridad = hex => { const [r, g, b] = canales(hex); return 0.299 * r + 0.587 * g + 0.114 * b; };
const lineal = v => (v / 255 <= 0.04045 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4);
const luminancia = hex => { const [r, g, b] = canales(hex).map(lineal); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
const contraste = (a, b) => { const [x, y] = [luminancia(a), luminancia(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); };

/** Los del dibujo aprobado: color, luz, fondo y sombra. */
const _APROBADOS = [
  ['#e50914', '#fe7466', '#dc0813', '#9a0007'], // Netflix
  ['#1ed760', '#8ffea5', '#07ab48', '#0a8f3c'], // Spotify
  ['#ffd400', '#ffeeb6', '#fcbf0c', '#c99703'], // Bancolombia
  ['#1f0020', '#a472a4', '#5e235f', '#420e43'], // Nequi
  ['#019df4', '#87c9ff', '#0197ea', '#0667a2'], // Movistar
  ['#50c800', '#95f176', '#45a80f', '#348507'], // Duolingo
  ['#031742', '#698ac5', '#1b3e82', '#082761'], // DirecTV
  ['#000000', '#98a2a6', '#2a2f31', '#181b1d'], // Uber
  ['#d97757', '#fdaa8f', '#d27151', '#99472b'], // Claude
];

describe('tonosDeMarca', () => {
  it('la luz es más clara que el color, y el fondo y la sombra, más oscuros', () => {
    for (const { id, color } of [...MARCAS, ...BANCOS_CO]) {
      const t = tonosDeMarca(color);
      expect(Object.values(t).every(v => /^#[0-9a-f]{6}$/.test(v)), `${id} ${JSON.stringify(t)}`).toBe(true);
      expect(claridad(t.luz), id).toBeGreaterThanOrEqual(claridad(t.color));
      expect(claridad(t.base), id).toBeLessThan(claridad(t.color));
      expect(claridad(t.hondo), id).toBeLessThan(claridad(t.base));
    }
  });

  it('da los tonos aprobados', () => {
    const cerca = (hex, esperado) => canales(hex).every((v, i) => Math.abs(v - canales(esperado)[i]) <= 11);
    for (const [color, ...esperados] of _APROBADOS) {
      const { luz, base, hondo } = tonosDeMarca(color);
      expect([luz, base, hondo].every((v, i) => cerca(v, esperados[i])), `${color}: ${luz} ${base} ${hondo}`).toBe(true);
    }
  });

  it('ninguna empresa queda oscura, y lo que lleva encima se lee (ADR 323)', () => {
    for (const { id, color, simbolo, texto } of [...MARCAS, ...BANCOS_CO]) {
      const { base } = tonosDeMarca(color);
      if (color.toLowerCase() !== '#000000' && color.toLowerCase() !== '#1b1b1b') expect(claridad(base), id).toBeGreaterThan(35);
      expect(contraste(blancoSeLee(base) ? '#ffffff' : texto, base), id).toBeGreaterThanOrEqual(simbolo ? 3 : 4.5);
    }
  });

  it('las iniciales van en blanco donde se leen', () => {
    expect(['#d9140e', '#003781', '#1f0020'].map(c => blancoSeLee(tonosDeMarca(c).base))).toEqual([true, true, true]);
    expect(['#fdb924', '#f8ea1c', '#eb6608', '#ffffff'].map(c => blancoSeLee(tonosDeMarca(c).base))).toEqual([false, false, false, false]);
  });

  it('un blanco se queda blanco y un negro sin color igual tiene luz', () => {
    expect(tonosDeMarca('#FFFFFF')).toEqual({ color: '#ffffff', luz: '#ffffff', base: '#edf1f0', hondo: '#bfcac7' });
    expect(claridad(tonosDeMarca('#000000').luz)).toBeGreaterThan(100);
  });
});
