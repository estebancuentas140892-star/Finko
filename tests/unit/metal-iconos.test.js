/**
 * metal-iconos.test.js - la familia de íconos (ADR 396): cada dibujo es una sola
 * figura llena, con el metal de su color de día y de noche, y ninguno se confunde.
 */

import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { CARPETA, COLORES, HOJA, contraste, degradados, hoja, metalDe, nombres } from '../../scripts/metal-iconos.js';
import { icon, iconoCategoria } from '../../modules/infra/icons.js';

const NOMBRES = nombres();

describe('la familia de íconos (ADR 396)', () => {
  it('cada dibujo tiene su color, y cada color su dibujo', () => {
    expect(NOMBRES).toEqual(Object.keys(COLORES).sort());
  });

  it.each(NOMBRES)('%s es una sola figura llena, sin color ni degradado propios', nombre => {
    expect(readFileSync(join(CARPETA, `${nombre}.svg`), 'utf8'))
      .toMatch(/^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg" viewBox="0 0 24 24"><path fill-rule="evenodd" d="[^"]+"\/><\/svg>\n$/);
  });

  it('su metal y su canto están al día (si falla: node scripts/metal-iconos.js)', () => {
    expect(readFileSync('index.html', 'utf8')).toContain(degradados());
    expect(readFileSync(HOJA, 'utf8')).toBe(hoja());
  });

  it('se ve sobre una tarjeta blanca de día y sobre una oscura de noche', () => {
    const apagados = NOMBRES.filter(n => contraste(metalDe(n).dia[2], '#ffffff') < 3 || Math.min(...metalDe(n).noche.slice(0, 4).map(c => contraste(c, '#1b2321'))) < 3);
    expect(apagados).toEqual([]);
  });

  it('las partes se separan de su propio botón, en Más y en Buscar: 3 a 1 (el brillo de la esquina, de día, no cuenta)', () => {
    const botones = archivo => Object.fromEntries([...readFileSync(archivo, 'utf8').matchAll(/--fk-parte-([a-z]+): linear-gradient\(150deg, (#\w+), (#\w+)\)/g)].map(m => [m[1], [m[2], m[3]]]));
    const pegados = [['dia', 'styles/themes.css', 1], ['noche', 'styles/tokens.css', 0]].flatMap(([cual, archivo, desde]) => {
      const fondos = botones(archivo);
      return NOMBRES.filter(n => n.startsWith('parte-')).filter(n => (fondos[n.slice(6)] ?? fondos.config)
        .some(fondo => metalDe(n)[cual].slice(desde, 4).some(tono => contraste(tono, fondo) < 3))).map(n => `${n}, ${cual}`);
    });
    expect(pegados).toEqual([]);
  });

  it('la app le pone sus dos metales y su canto; los demás íconos no los llevan', () => {
    const mercado = iconoCategoria('p-mercado');
    expect(mercado).toContain('--metal:url(#metal-mercado)');
    expect(mercado).toContain('--metal-noche:url(#metal-mercado-noche)');
    expect(mercado).toContain('--canto:var(--canto-mercado)');
    expect(iconoCategoria('c-libro') + icon('home')).not.toContain('--metal');
  });
});

/** Un color en OKLab, donde la distancia entre dos se parece a la que ve el ojo. */
function oklab(hex) {
  const [r, g, b] = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255).map(v => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  const [l, m, s] = [[0.4122, 0.5363, 0.0514], [0.2119, 0.6807, 0.1074], [0.0883, 0.2817, 0.63]].map(([x, y, z]) => Math.cbrt(x * r + y * g + z * b));
  return [0.2105 * l + 0.7936 * m - 0.0041 * s, 1.978 * l - 2.4286 * m + 0.4506 * s, 0.0259 * l + 0.7828 * m - 0.8087 * s];
}

// De noche los tonos quedan más cerca: así los aprobó el usuario, viéndolos juntos.
it.each([['dia', 0.05], ['noche', 0.035]])('ninguna categoría de Día a día se confunde con otra: %s', (cual, minimo) => {
  const dia = ['mercado', 'restaurantes', 'cafe', 'antojos', 'bus', 'moto', 'carro', 'salud', 'hogar', 'familia', 'mascotas', 'cuidado', 'educacion', 'entretenimiento', 'ropa', 'tecnologia', 'otros'];
  const colores = dia.map(n => oklab(metalDe(n)[cual][1]));
  const parecidas = dia.flatMap((a, i) => dia.slice(0, i)
    .filter((b, j) => Math.hypot(...colores[i].map((v, k) => v - colores[j][k])) < minimo)
    .map(b => `${a} y ${b}`));
  expect(parecidas).toEqual([]);
});
