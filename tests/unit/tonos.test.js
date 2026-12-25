/** infra/tonos.js: los cuatro tonos del cuadro de una marca (ADR 311). */
import { describe, it, expect } from 'vitest';
import { blancoSeLee, tonosDeMarca } from '../../modules/infra/tonos.js';
import { MARCAS, BANCOS_CO } from '../../modules/core/constants.js';

const canales = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
const claridad = hex => { const [r, g, b] = canales(hex); return 0.299 * r + 0.587 * g + 0.114 * b; };

/** Los del dibujo aprobado: color, luz, fondo y sombra. */
const _APROBADOS = [
  ['#e50914', '#fe7a6c', '#b10009', '#5b0000'], // Netflix
  ['#1ed760', '#9dffaf', '#01a545', '#00531e'], // Spotify
  ['#ffd400', '#ffeba5', '#e0a50b', '#6b4d00'], // Bancolombia
  ['#1f0020', '#644763', '#160017', '#070007'], // Nequi
  ['#019df4', '#90ccfe', '#0077bc', '#003a60'], // Movistar
  ['#50c800', '#8cf865', '#3c9903', '#184c00'], // Duolingo
  ['#031742', '#4c6186', '#000e34', '#000317'], // DirecTV
  ['#000000', '#6e777b', '#0e1112', '#000000'], // Uber
  ['#d97757', '#feae95', '#ac5639', '#592514'], // Claude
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

  it('las iniciales van en blanco donde se leen', () => {
    expect(['#d9140e', '#eb6608', '#65a518'].map(c => blancoSeLee(tonosDeMarca(c).base))).toEqual([true, true, true]);
    expect(['#fdb924', '#f8ea1c', '#ffffff'].map(c => blancoSeLee(tonosDeMarca(c).base))).toEqual([false, false, false]);
  });

  it('un blanco se queda blanco y un negro sin color igual tiene luz', () => {
    expect(tonosDeMarca('#FFFFFF')).toEqual({ color: '#ffffff', luz: '#ffffff', base: '#edf1f0', hondo: '#bfcac7' });
    expect(claridad(tonosDeMarca('#000000').luz)).toBeGreaterThan(100);
  });
});
