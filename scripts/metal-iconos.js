#!/usr/bin/env node
/**
 * metal-iconos.js - el metal de los íconos propios (ADR 322).
 *
 * Cada dibujo de assets/svg/iconos/propios/ empieza con el mismo cuadro de los
 * bancos (ADR 311) en su color, más vivo: luces arriba, sombra abajo. Encima van
 * las líneas en negro, y junto a cada una, un filo de luz. Este script escribe ese
 * cuadro con los tonos de infra/tonos.js, y el canto de cada uno en
 * infra/cantos.js (ADR 353); el dibujo no lo toca. Va en un <pattern> para que cada ícono
 * en pantalla sea una sola figura, y no seis.
 *
 * Uso desde la raíz, al cambiar un color de tokens.css o al llegar un dibujo:
 *   node scripts/metal-iconos.js && python3 scripts/sync-sprite.py
 */

import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { tonosDeIcono } from '../modules/infra/tonos.js';

export const CARPETA = resolve('assets/svg/iconos/propios');
const TOKENS = readFileSync(resolve('styles/tokens.css'), 'utf8');

/** El dibujo que no se llama como su color. */
const COLOR_DE = { 'carro-o-moto': 'carro' };

/**
 * Los de las categorías que solo están en Fijos (ADR 323 D3): su figura de línea
 * sobre el metal, mientras el usuario las dibuja. No pintan barras: no son tokens.
 */
export const COLOR_FIJO = {
  'arriendo': '#c9a06a', 'administracion': '#a98f6f', 'servicios-publicos': '#f2c230', 'servicio-domestico': '#bd688f',
  'parqueadero': '#6b9efe', 'ayuda-familia': '#fd93c7', 'donaciones': '#ff8a80',
  'internet': '#4fc3e8', 'celular': '#5b8def', 'streaming': '#be9afd', 'suscripciones': '#c474d6',
  'medicina': '#5ab8b2', 'seguridad-social': '#6ed8ad', 'seguros': '#59a7d8', 'gimnasio': '#8fcf5a',
  'transporte-escolar': '#f5a742', 'cuota-manejo': '#7e77fa', 'impuestos': '#9aa6bd',
};

/** El color de las líneas. El filo de luz lo cambia a blanco en aspecto.css. */
export const LINEA = 'var(--fk-icono-linea, #000)';

/** Las luces y sombras de `.bank-avatar::before`, pasadas a un cuadro de 24. */
const CAPAS = [
  ['luz1', 'luz', 'translate(3.4 4.1) scale(8.2 9.6)', '.1'],
  ['luz2', 'luz', 'translate(20.4 3.6) scale(8.2 8.6)', '.1'],
  ['lado', 'color', 'translate(21.1 11.5) scale(8.2 12.5)', '0'],
  ['hondo1', 'hondo', 'translate(2.4 21.6) scale(9.6 12)', '0'],
  ['hondo2', 'hondo', 'translate(12 26.9) scale(26.4 12)', '0'],
];

/** Un brillo en el borde de arriba y sombra hacia el pie: da volumen (ADR 353). [dónde, tono, cuánto] */
const VOLUMEN = [['0', 'brillo', '.85'], ['.045', 'brillo', '.5'], ['.075', 'brillo', '0'], ['.66', 'pie', '0'], ['1', 'pie', '.9']];

/** El contorno de un dibujo que llena su cuadro. Con otro, trae un vacío: su canto sigue la figura. */
const CUADRO_LLENO = 'M0 0h24v24H0z';

/** @param {string} nombre El del archivo, sin `.svg`. @returns {string} Su color claro, el mismo en los dos temas. */
export function colorDeIcono(nombre) {
  if (COLOR_FIJO[nombre]) return COLOR_FIJO[nombre];
  const token = nombre.startsWith('parte-') ? `${nombre}-fuerte` : `cat-${COLOR_DE[nombre] ?? nombre}`;
  return TOKENS.match(new RegExp(`--fk-${token}:\\s*(#\\w{6})`))[1];
}

/**
 * @param {string} nombre El del archivo, sin `.svg`.
 * @param {string} cuadro El contorno: el cuadro completo, menos lo que el dibujo deja vacío.
 * @param {number} figuras Cuántas trae el dibujo.
 */
export function metalDeIcono(nombre, cuadro, figuras) {
  const tonos = tonosDeIcono(colorDeIcono(nombre));
  const pintar = relleno => `<path fill="${relleno}" stroke="none" d="M0 0h24v24H0z"/>`;
  const degradados = CAPAS.map(([capa, tono, donde, desde]) =>
    `<radialGradient id="metal-${capa}-${nombre}" cx="0" cy="0" r="1" gradientUnits="userSpaceOnUse" gradientTransform="${donde}">`
    + `<stop offset="${desde}" stop-color="${tonos[tono]}"/><stop offset="1" stop-color="${tonos[tono]}" stop-opacity="0"/></radialGradient>`);
  const volumen = `<linearGradient id="metal-volumen-${nombre}" x1="0" y1="0" x2="0" y2="24" gradientUnits="userSpaceOnUse">`
    + VOLUMEN.map(([donde, tono, cuanto]) => `<stop offset="${donde}" stop-color="${tono === 'brillo' ? '#fff' : tonos[tono]}" stop-opacity="${cuanto}"/>`).join('') + '</linearGradient>';
  const capas = [...CAPAS].reverse().map(([capa]) => pintar(`url(#metal-${capa}-${nombre})`));
  const filo = Array.from({ length: figuras }, (_, i) => `<use href="#linea-${nombre}-${i + 1}" x=".4" y=".55"/>`);
  return `<defs>${degradados.join('')}${volumen}<pattern id="metal-${nombre}" width="24" height="24" patternUnits="userSpaceOnUse">${pintar(tonos.base)}${capas.join('')}${pintar(`url(#metal-volumen-${nombre})`)}${filo.join('')}</pattern></defs>`
    + `<path fill="url(#metal-${nombre})" fill-rule="evenodd" stroke="none" d="${cuadro}"/>`;
}

/** Cada figura del dibujo lleva su nombre: el filo de luz es la misma figura, en blanco y corrida. */
export function dibujoDeIcono(nombre, dibujo) {
  let i = 0;
  return dibujo.replace(/ id="linea-[^"]+"/g, '')
    .replaceAll('"#000"', `"${LINEA}"`)
    .replace(/<(path|rect|circle)/g, etiqueta => `${etiqueta} id="linea-${nombre}-${++i}"`);
}

/** Separa un archivo en su metal, el contorno y el dibujo. */
export function partesDeIcono(svg) {
  const [, metal, cuadro, dibujo] = svg.match(/^<svg[^>]*>(<defs>.*?<\/defs><path fill="url\(#metal-[^>]* d="([^"]+)"\/>)(.*)<\/svg>\s*$/s);
  return { metal, cuadro, dibujo };
}

/** El módulo que le dice a la app el canto de cada ícono. @param {string[]} nombres @param {(nombre: string) => string} cuadroDe */
export function moduloDeCantos(nombres, cuadroDe) {
  const enOrden = [...nombres].sort();
  const calados = enOrden.filter(n => cuadroDe(n) !== CUADRO_LLENO);
  return `/**
 * infra/cantos.js - el tono del canto de cada ícono propio (ADR 353), y cuáles
 * dejan un vacío por fuera. Lo escribe scripts/metal-iconos.js: no se edita.
 */

export const CANTO = {
${enOrden.map(n => `  '${n}': '${tonosDeIcono(colorDeIcono(n)).canto}',`).join('\n')}
};

export const CALADOS = [${calados.map(n => `'${n}'`).join(', ')}];
`;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const cuadros = {};
  for (const archivo of readdirSync(CARPETA).filter(a => a.endsWith('.svg'))) {
    const ruta = join(CARPETA, archivo);
    const svg = readFileSync(ruta, 'utf8');
    const nombre = archivo.slice(0, -4);
    const { metal, cuadro, dibujo } = partesDeIcono(svg);
    cuadros[nombre] = cuadro;
    const nuevo = dibujoDeIcono(nombre, dibujo);
    const figuras = nuevo.split(' id="linea-').length - 1;
    writeFileSync(ruta, svg.replace(metal + dibujo, () => metalDeIcono(nombre, cuadro, figuras) + nuevo));
  }
  writeFileSync(resolve('modules/infra/cantos.js'), moduloDeCantos(Object.keys(cuadros), n => cuadros[n]));
}
