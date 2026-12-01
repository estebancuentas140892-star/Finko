/**
 * papel.js - las piezas del papel que comparten los formularios de Gastos
 * (GAS.20, ADR 209). Puras: devuelven HTML. El motor que las mueve es
 * `ui/preguntas.js` (modo `data-papel`); cada dominio arma su papel con
 * estas piezas y las pinta en sus renglones.
 */

import { esc as _esc, f } from '../infra/utils.js';
import { montoEnPalabras } from './teclado-finko.js';

const _PUNTOS = '<span class="papel__puntos" aria-hidden="true"></span>';

/**
 * Una fila del papel con su ícono, la raya, el rótulo pequeño, el valor y,
 * debajo, lo que se sigue de él ("Sale de / Bancolombia / Te quedan
 * $2.460.000"). `alerta` la pinta en ámbar (la cuenta no alcanza).
 *
 * @param {{ icono: string, rotulo: string, valor: string, sub?: string, alerta?: boolean, chev?: boolean }} d
 *   `icono`: id del símbolo del sprite.
 * @returns {string} HTML del contenido (el renglón lo pone quien llama).
 */
export function htmlFilaPapel({ icono, rotulo, valor, sub = '', alerta = false, chev = false }) {
  return `<span class="papel__ico" aria-hidden="true"><svg class="icon" aria-hidden="true"><use href="#${_esc(icono)}"/></svg></span>`
    + '<span class="papel__barra" aria-hidden="true"></span>'
    + `<span class="papel__txt"><span class="papel__k-chico">${_esc(rotulo)}</span><span class="papel__v-fila">${_esc(valor)}</span>`
    + `${sub ? `<span class="papel__sub${alerta ? ' papel__sub--alerta' : ''}">${_esc(sub)}</span>` : ''}</span>`
    + (chev ? '<svg class="icon papel__chev" aria-hidden="true"><use href="#i-chevron-right"/></svg>' : '');
}

/**
 * La fecha del papel: "Hoy" o "Sábado 28 de noviembre".
 * @param {string} iso 'YYYY-MM-DD'
 * @param {string} hoyIso
 * @returns {string}
 */
export function fechaPapel(iso, hoyIso) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso ?? '').slice(0, 10));
  if (!m) return '';
  if (iso.slice(0, 10) === hoyIso) return 'Hoy';
  const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  const anio = m[1] === hoyIso.slice(0, 4) ? '' : ` de ${m[1]}`;
  return `${_DIAS[d.getDay()]} ${Number(m[3])} de ${_MESES[Number(m[2]) - 1]}${anio}`;
}

const _DIAS = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
const _MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];

/**
 * Un renglón de texto del papel: lo respondido o, si falta, su rótulo sobre
 * la línea punteada ("Tipo de crédito ........").
 * @param {string} rotulo
 * @param {string} [valor]
 * @returns {string} HTML.
 */
export function htmlRenglonPapel(rotulo, valor = '') {
  const v = String(valor ?? '').trim();
  return v ? `<span class="papel__v">${_esc(v)}</span>` : `<span class="papel__k">${_esc(rotulo)}</span>${_PUNTOS}`;
}

/**
 * La cifra del papel ("DEBES HOY", "LE DEBES"): el monto grande y su lectura
 * en palabras, o el "$" sobre la línea punteada.
 * GAS.20b (ADR 209 D7): `caret`, la pregunta que lleva el cursor (en el fijo,
 * "monto"), y `sufijo`, lo que va junto a la cifra ("cada mes").
 *
 * @param {string} rotulo
 * @param {number} monto
 * @param {{ caret?: string, sufijo?: string }} [opciones]
 * @returns {string} HTML.
 */
export function htmlCifraPapel(rotulo, monto, { caret = 'saldo', sufijo = '' } = {}) {
  const n = Number(monto) || 0;
  const palabras = montoEnPalabras(n);
  const cifra = n > 0
    ? `<span class="papel__monto" data-papel-caret-de="${_esc(caret)}">${_esc(f(n))}</span>`
    : `<span class="papel__monto papel__monto--vacio" data-papel-caret-de="${_esc(caret)}"><span class="papel__signo">$</span>${_PUNTOS}</span>`;
  const fila = sufijo ? `<span class="papel__monto-fila">${cifra}<span class="papel__sufijo">${_esc(sufijo)}</span></span>` : cifra;
  return `<span class="papel__k-cifra">${_esc(rotulo)}</span>${fila}`
    + (n > 0 ? `<span class="papel__lee">${_esc(palabras.charAt(0).toLowerCase() + palabras.slice(1))}</span>` : '');
}
