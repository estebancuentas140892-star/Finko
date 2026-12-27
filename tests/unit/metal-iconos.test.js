/**
 * metal-iconos.test.js - el metal de los íconos propios (ADR 322): cada dibujo
 * lleva el cuadro de los bancos en su color y las líneas en negro.
 */

import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { CARPETA, colorDeIcono, metalDeIcono, partesDeIcono } from '../../scripts/metal-iconos.js';
import { blancoSeLee, tonosDeIcono } from '../../modules/infra/tonos.js';

const NOMBRES = readdirSync(CARPETA).map(a => a.slice(0, -4));
const partes = nombre => partesDeIcono(readFileSync(join(CARPETA, `${nombre}.svg`), 'utf8'));

describe('el metal de los íconos propios (ADR 322)', () => {
  it.each(NOMBRES)('%s lleva los tonos de su color (si falla: node scripts/metal-iconos.js)', nombre => {
    const { metal, cuadro } = partes(nombre);
    expect(metal).toBe(metalDeIcono(nombre, cuadro));
    expect(metal).toContain(tonosDeIcono(colorDeIcono(nombre)).luz);
  });

  it.each(NOMBRES)('%s tiene las líneas en negro', nombre => {
    const colores = [...partes(nombre).dibujo.matchAll(/(?:fill|stroke)="([^"]+)"/g)].map(m => m[1]);
    expect(new Set(colores.filter(c => c !== 'none'))).toEqual(new Set(['#000']));
  });

  it.each(NOMBRES)('%s: el cuadro es claro', nombre => {
    // Si ni el blanco se lee encima, el cuadro es claro y la línea negra resalta.
    expect(blancoSeLee(tonosDeIcono(colorDeIcono(nombre)).base)).toBe(false);
  });
});
