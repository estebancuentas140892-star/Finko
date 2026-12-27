/**
 * metal-iconos.test.js - el metal de los íconos propios (ADR 322): cada dibujo
 * lleva el cuadro de los bancos en su color, las líneas en negro y su filo de luz.
 */

import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { CARPETA, LINEA, colorDeIcono, metalDeIcono, moduloDeCantos, partesDeIcono } from '../../scripts/metal-iconos.js';
import { blancoSeLee, tonosDeIcono } from '../../modules/infra/tonos.js';
import { CANTO } from '../../modules/infra/cantos.js';
import { icon, iconoCategoria } from '../../modules/infra/icons.js';

const NOMBRES = readdirSync(CARPETA).map(a => a.slice(0, -4));
const partes = nombre => partesDeIcono(readFileSync(join(CARPETA, `${nombre}.svg`), 'utf8'));

describe('el metal de los íconos propios (ADR 322)', () => {
  it.each(NOMBRES)('%s lleva los tonos de su color (si falla: node scripts/metal-iconos.js)', nombre => {
    const { metal, cuadro, dibujo } = partes(nombre);
    const figuras = [...dibujo.matchAll(/<(?:path|rect|circle)/g)].length;
    expect(metal).toBe(metalDeIcono(nombre, cuadro, figuras));
    expect(metal).toContain(tonosDeIcono(colorDeIcono(nombre)).luz);
  });

  it.each(NOMBRES)('%s tiene las líneas en negro, y cada una su filo de luz', nombre => {
    const colores = [...partes(nombre).dibujo.matchAll(/(?:fill|stroke)="([^"]+)"/g)].map(m => m[1]);
    expect(new Set(colores.filter(c => c !== 'none'))).toEqual(new Set([LINEA]));
    const ids = [...partes(nombre).dibujo.matchAll(/ id="([^"]+)"/g)].map(m => m[1]);
    expect([...partes(nombre).metal.matchAll(/<use href="#([^"]+)"/g)].map(m => m[1])).toEqual(ids);
  });

  it.each(NOMBRES)('%s: el cuadro es claro', nombre => {
    // Si ni el blanco se lee encima, el cuadro es claro y la línea negra resalta.
    expect(blancoSeLee(tonosDeIcono(colorDeIcono(nombre)).base)).toBe(false);
  });
});

describe('el canto de los íconos propios (ADR 353)', () => {
  it('infra/cantos.js está al día (si falla: node scripts/metal-iconos.js)', () => {
    expect(readFileSync('modules/infra/cantos.js', 'utf8')).toBe(moduloDeCantos([...NOMBRES].sort(), n => partes(n).cuadro));
  });

  it('cada ícono lleva el canto de su color; los que dejan un vacío, el que sigue su figura', () => {
    expect(iconoCategoria('p-mercado')).toContain(`--canto:${CANTO.mercado}`);
    expect(iconoCategoria('p-mercado')).not.toContain('icono-propio--calado');
    expect(iconoCategoria('p-restaurantes')).toContain('icono-propio--calado');
  });

  it('los demás íconos no llevan canto', () => {
    expect(iconoCategoria('c-libro') + icon('home')).not.toContain('--canto');
  });

  it.each([['antojos', 'mercado'], ['mascotas', 'familia'], ['mascotas', 'hogar']])('%s no se confunde con %s', (a, b) => {
    const rgb = n => [1, 3, 5].map(i => parseInt(tonosDeIcono(colorDeIcono(n)).base.slice(i, i + 2), 16));
    const [x, y] = [rgb(a), rgb(b)];
    expect(Math.hypot(...x.map((v, i) => v - y[i]))).toBeGreaterThan(45);
  });
});
