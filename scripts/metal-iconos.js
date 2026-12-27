#!/usr/bin/env node
/**
 * metal-iconos.js - el metal de los íconos propios (ADR 322).
 *
 * Cada dibujo de assets/svg/iconos/propios/ empieza con el mismo cuadro de los
 * bancos (ADR 311) en su color: luces arriba, sombra abajo. Encima van las
 * líneas en negro. Este script escribe ese cuadro con los tonos de
 * infra/tonos.js; el dibujo no lo toca. Va en un <pattern> para que cada ícono
 * en pantalla sea una sola figura, y no seis.
 *
 * Uso desde la raíz, al cambiar un color de tokens.css o al llegar un dibujo:
 *   node scripts/metal-iconos.js && python3 scripts/sync-sprite.py
 */

import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { tonosDeMarca } from '../modules/infra/tonos.js';

export const CARPETA = resolve('assets/svg/iconos/propios');
const TOKENS = readFileSync(resolve('styles/tokens.css'), 'utf8');

/** El dibujo que no se llama como su color. */
const COLOR_DE = { 'carro-o-moto': 'carro' };

/** Las luces y sombras de `.bank-avatar::before`, pasadas a un cuadro de 24. */
const CAPAS = [
  ['luz1', 'luz', 'translate(3.4 4.1) scale(8.2 9.6)', '.1'],
  ['luz2', 'luz', 'translate(20.4 3.6) scale(8.2 8.6)', '.1'],
  ['lado', 'color', 'translate(21.1 11.5) scale(8.2 12.5)', '0'],
  ['hondo1', 'hondo', 'translate(2.4 21.6) scale(9.6 12)', '0'],
  ['hondo2', 'hondo', 'translate(12 26.9) scale(26.4 12)', '0'],
];

/** @param {string} nombre El del archivo, sin `.svg`. @returns {string} Su color claro, el mismo en los dos temas. */
export function colorDeIcono(nombre) {
  const token = nombre.startsWith('parte-') ? `${nombre}-fuerte` : `cat-${COLOR_DE[nombre] ?? nombre}`;
  return TOKENS.match(new RegExp(`--fk-${token}:\\s*(#\\w{6})`))[1];
}

/**
 * @param {string} nombre El del archivo, sin `.svg`.
 * @param {string} cuadro El contorno: el cuadro completo, menos lo que el dibujo deja vacío.
 */
export function metalDeIcono(nombre, cuadro) {
  const tonos = tonosDeMarca(colorDeIcono(nombre));
  const pintar = relleno => `<path fill="${relleno}" stroke="none" d="M0 0h24v24H0z"/>`;
  const degradados = CAPAS.map(([capa, tono, donde, desde]) =>
    `<radialGradient id="metal-${capa}-${nombre}" cx="0" cy="0" r="1" gradientUnits="userSpaceOnUse" gradientTransform="${donde}">`
    + `<stop offset="${desde}" stop-color="${tonos[tono]}"/><stop offset="1" stop-color="${tonos[tono]}" stop-opacity="0"/></radialGradient>`);
  const capas = [...CAPAS].reverse().map(([capa]) => pintar(`url(#metal-${capa}-${nombre})`));
  return `<defs>${degradados.join('')}<pattern id="metal-${nombre}" width="24" height="24" patternUnits="userSpaceOnUse">${pintar(tonos.base)}${capas.join('')}</pattern></defs>`
    + `<path fill="url(#metal-${nombre})" fill-rule="evenodd" stroke="none" d="${cuadro}"/>`;
}

/** Separa un archivo en su metal, el contorno y el dibujo. */
export function partesDeIcono(svg) {
  const [, metal, cuadro, dibujo] = svg.match(/^<svg[^>]*>(<defs>.*?<\/defs><path fill="url\(#metal-[^>]* d="([^"]+)"\/>)(.*)<\/svg>\s*$/s);
  return { metal, cuadro, dibujo };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  for (const archivo of readdirSync(CARPETA).filter(a => a.endsWith('.svg'))) {
    const ruta = join(CARPETA, archivo);
    const svg = readFileSync(ruta, 'utf8');
    const { metal, cuadro } = partesDeIcono(svg);
    writeFileSync(ruta, svg.replace(metal, () => metalDeIcono(archivo.slice(0, -4), cuadro)));
  }
}
