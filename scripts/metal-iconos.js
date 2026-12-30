#!/usr/bin/env node
/**
 * metal-iconos.js - el metal de la familia de íconos (ADR 396).
 *
 * Cada dibujo de assets/svg/iconos/propios/ es una sola figura llena, sin color.
 * Su metal es un degradado que sale de un solo color: hondo de día y, de noche, el
 * mismo con más luz. Este script escribe en index.html los dos degradados
 * de cada uno, y su canto en styles/iconos.css. El tema escoge cuál se ve.
 *
 * Uso desde la raíz, al cambiar un color o al llegar un dibujo:
 *   node scripts/metal-iconos.js && python3 scripts/sync-sprite.py
 */

import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { tonosDeMarca } from '../modules/infra/tonos.js';

export const CARPETA = resolve('assets/svg/iconos/propios');
export const HOJA = resolve('styles/iconos.css');
const PAGINA = resolve('index.html');

/** El color de cada uno, el de día. Los aprobó el usuario viéndolos juntos. */
export const COLORES = {
  mercado: '#ce6404', restaurantes: '#b8451f', cafe: '#603a23', antojos: '#b07a18', bus: '#1998cb', moto: '#16426b',
  carro: '#1e59cd', salud: '#067974', hogar: '#78204f', familia: '#d13d91', mascotas: '#8a5e80', cuidado: '#029e72',
  educacion: '#4527b9', entretenimiento: '#8b46df', ropa: '#842b98', tecnologia: '#8784d5', otros: '#5b5f5b',
  arriendo: '#a3631c', administracion: '#7a5a3c', 'servicios-publicos': '#a87c00', internet: '#1f7fae',
  celular: '#2f5fb5', streaming: '#6a3fc4', suscripciones: '#a23ab0', seguros: '#33688f', medicina: '#08797c',
  'seguridad-social': '#1a8a5c', impuestos: '#4a5b7c', gimnasio: '#4f8f24', 'servicio-domestico': '#9c4a6e',
  'cuota-manejo': '#5048d8', 'transporte-escolar': '#c67a0a', parqueadero: '#2f6fe0', 'ayuda-familia': '#e0559b',
  donaciones: '#b8655a', 'parte-tesoreria': '#1d2fac', 'parte-movimientos': '#6b3a10', 'parte-personales': '#871389',
  'parte-agenda': '#5b4ba8', 'parte-analisis': '#3f4c63', 'parte-config': '#655c4a', 'parte-copia': '#1f6a55',
  'parte-gast': '#8e2900', 'parte-fijos': '#006eaa', 'parte-deudas': '#7b093a', 'parte-presupuesto': '#6e6d00',
  'parte-fondo': '#007d3f', 'parte-apartados': '#395005', 'parte-metas': '#4c1a71', 'parte-inversion': '#007174',
};

/** De noche, los que con la fórmula se parecían a otro: su viveza y, si hace falta, un giro corto del tono. */
const VIVEZA = {
  hogar: [0.42], familia: [0.85], mascotas: [0.2], educacion: [0.95, -10], entretenimiento: [0.85, 2],
  ropa: [0.55, 2], tecnologia: [0.26], arriendo: [0.5, 6], administracion: [0.18], medicina: [0.36],
  suscripciones: [0.46], 'parte-config': [0.1], 'parte-tesoreria': [0.9, -14], 'parte-analisis': [0.2], 'parte-presupuesto': [0.5, 6],
  'parte-apartados': [0.42, 12],
};

/** Los ocho primeros le gustaron sin más luz. */
const SIN_MAS_LUZ = ['mercado', 'restaurantes', 'cafe', 'antojos', 'bus', 'moto', 'carro', 'salud'];
const CASILLA_DE_NOCHE = '#3a424a';

const _rgb = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
const _hex = canales => `#${canales.map(v => Math.round(v).toString(16).padStart(2, '0')).join('')}`;
const _mezcla = (hex, parte, con = 255) => _hex(_rgb(hex).map(v => v * (1 - parte / 100) + con * parte / 100));
const _luz = hex => _rgb(hex).map(v => v / 255).map(c => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4))
  .reduce((suma, c, i) => suma + c * [0.2126, 0.7152, 0.0722][i], 0);
/** Contraste entre dos colores, como lo mide la WCAG. */
export const contraste = (a, b) => { const [x, y] = [_luz(a), _luz(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); };

/** El mismo color con más luz y sin apagarlo (ADR 396 D4). */
function _deNoche(hex, mas, viveza, giro = 0) {
  const v = _rgb(hex).map(n => n / 255);
  const max = Math.max(...v);
  const d = max - Math.min(...v);
  const l = max - d / 2;
  const suya = d ? d / (1 - Math.abs(2 * l - 1)) : 0;
  const S = viveza ?? Math.min(0.68, Math.max(suya, d > 0.02 ? 0.52 : 0) * 0.95);
  const L = Math.min(0.86, 0.4 + mas + l * 0.62);
  let H = 0;
  if (d) H = max === v[0] ? ((v[1] - v[2]) / d + 6) % 6 : max === v[1] ? (v[2] - v[0]) / d + 2 : (v[0] - v[1]) / d + 4;
  const a = S * Math.min(L, 1 - L);
  return _hex([0, 8, 4].map(n => { const k = (n + H * 2 + giro / 30 + 12) % 12; return 255 * (L - a * Math.max(-1, Math.min(k - 3, 9 - k, 1))); }));
}

/** Los cuatro tonos del metal y el canto. @param {string} nombre @returns {{ dia: string[], noche: string[] }} */
export function metalDe(nombre) {
  const { base, hondo } = tonosDeMarca(COLORES[nombre]);
  const dia = [_mezcla(base, 38), _mezcla(base, 6), hondo, _mezcla(base, 14)];
  let mas = 0;
  const noche = () => dia.map(h => _deNoche(h, mas, ...(VIVEZA[nombre] ?? [])));
  while (!SIN_MAS_LUZ.includes(nombre) && mas < 0.3 && noche().some(h => contraste(h, CASILLA_DE_NOCHE) < 3)) mas += 0.01;
  return { dia: [...dia, _mezcla(hondo, 45, 0)], noche: [...noche(), _mezcla(base, 35, 0)] };
}

/** De arriba a la izquierda a abajo a la derecha: claro, su color, hondo, claro otra vez y hondo. */
const PARADAS = [['0', 1], ['.3', 2], ['.5', 3], ['.7', 4], ['1', 3]];
const INICIO = '<!-- INICIO metal de los iconos: lo escribe scripts/metal-iconos.js -->';
const FIN = '<!-- FIN metal de los iconos -->';

export const nombres = () => readdirSync(CARPETA).filter(a => a.endsWith('.svg')).map(a => a.slice(0, -4)).sort();

const _degradado = (id, tonos) => `<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="2.2" y1="1.5" x2="21.8" y2="22.5">${PARADAS.map(([donde, i]) => `<stop offset="${donde}" stop-color="${tonos[i - 1]}"/>`).join('')}</linearGradient>`;
export const degradados = () => `${INICIO}\n    <defs>\n${nombres().map(n => {
  const { dia, noche } = metalDe(n);
  return `    ${_degradado(`metal-${n}`, dia)}${_degradado(`metal-${n}-noche`, noche)}`;
}).join('\n')}\n    </defs>\n    ${FIN}`;

const _cantos = cual => nombres().map(n => `--canto-${n}: ${metalDe(n)[cual][4]};`).join(' ');
export const hoja = () => `/* El canto de cada ícono (ADR 396): de noche y de día.
   Lo escribe scripts/metal-iconos.js: no se edita. */
:root { ${_cantos('noche')} }
body.light-theme { ${_cantos('dia')} }
`;

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  writeFileSync(HOJA, hoja());
  const pagina = readFileSync(PAGINA, 'utf8');
  const [desde, hasta] = [pagina.indexOf(INICIO), pagina.indexOf(FIN)];
  if (desde < 0 || hasta < 0) throw new Error('index.html no tiene el lugar del metal de los iconos');
  writeFileSync(PAGINA, pagina.slice(0, desde) + degradados() + pagina.slice(hasta + FIN.length));
}
