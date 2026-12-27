/**
 * papel.js - las piezas del papel que comparten los formularios de Gastos
 * (GAS.20, ADR 209). Puras: devuelven HTML. El motor que las mueve es
 * `ui/preguntas.js` (modo `data-papel`); cada dominio arma su papel con
 * estas piezas y las pinta en sus renglones.
 */

import { esc as _esc, f } from '../infra/utils.js';
import { montoEnPalabras } from './teclado-finko.js';
import { htmlFacturaSello } from './factura.js';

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
 * GAS.20f (ADR 209 D12): "Sale de" en el papel de un pago o un abono: la
 * cuenta y lo que le queda ("Te quedan $1.520.000") o, si no alcanza, lo que
 * tiene y lo que falta, en ámbar.
 *
 * @param {{ nombre?: string, saldo?: number }} cuenta
 * @param {number} monto
 * @param {{ chev?: boolean }} [opciones] `chev`: la flecha de "se toca para cambiarla".
 * @returns {{ html: string, sub: string, alcanza: boolean }}
 */
export function saleDePapel(cuenta, monto, { chev = false } = {}) {
  const tiene = Number(cuenta?.saldo) || 0;
  const m = Number(monto) || 0;
  const alcanza = tiene >= m;
  const sub = alcanza ? `Te quedan ${f(tiene - m)}` : `Tiene ${f(tiene)}, faltan ${f(m - tiene)}`;
  const html = htmlFilaPapel({ icono: 'i-cuentas', rotulo: 'Sale de', valor: cuenta?.nombre ?? '', sub, alerta: !alcanza, chev });
  return { html, sub, alcanza };
}

/**
 * GAS.20f (ADR 209 D12): el papel de un pago ya decidido (pagar un fijo):
 * el sello, lo que se paga con su teja y su mes, "Pagas" y "Sale de". No se
 * toca: lo que se elige va debajo, en "¿Desde qué cuenta pagas?".
 *
 * @param {{ sello?: string, teja?: string, nombre: string, sub?: string, monto: number, cuenta?: { nombre?: string, saldo?: number }|null }} d
 * @returns {string} HTML del `.papel` (sin su zona).
 */
export function htmlPapelPago({ sello = 'Pago', teja = '', nombre, sub = '', monto, cuenta = null }) {
  const sale = cuenta ? saleDePapel(cuenta, monto) : null;
  const corte = (clase) => `<div class="papel__corte papel__corte--${clase}" aria-hidden="true"></div>`;
  return `<div class="papel" data-papel-hoja tabindex="-1" aria-label="${_esc(`Pagas ${f(monto)}: ${nombre}`)}">
          <div class="papel__hoja">
          ${htmlFacturaSello(sello)}
          ${corte('puntos')}
          <div class="papel__quien">
            <span class="papel__teja-caja" aria-hidden="true">${teja ? `<span class="papel__teja papel__teja--cat">${teja}</span>` : ''}</span>
            <div class="papel__quien-txt">
              <p class="papel__l papel__l--n papel__l--quieto"><span class="papel__v">${_esc(nombre)}</span></p>${sub ? `
              <p class="papel__l papel__l--s papel__l--quieto"><span class="papel__v">${_esc(sub)}</span></p>` : ''}
            </div>
          </div>
          ${corte('guiones')}
          <div class="papel__cifra papel__cifra--quieta">${htmlCifraPapel('Pagas', monto)}</div>${sale ? `
          ${corte('guiones')}
          <div class="papel__fila papel__fila--quieta${sale.alcanza ? '' : ' papel__fila--alerta'}" data-role="papel-sale">${sale.html}</div>` : ''}
          </div>
        </div>`;
}

/**
 * GAS.20e (ADR 209 D4): "Sale de" y "Fecha" van en un par; si alguno no
 * cabe en su mitad (un nombre largo, 320 px), uno debajo del otro. Se mide
 * con el par a la vista. `forzar`: apilarlos igual (la cuenta que no alcanza
 * toma la fila).
 * @param {HTMLElement|null} par
 * @param {boolean} [forzar]
 */
export function apilarParPapel(par, forzar = false) {
  if (!par) return;
  par.classList.remove('papel__par--apilado');
  const noCabe = [...par.children].some(c => !c.hidden && c.scrollWidth > c.clientWidth + 1);
  par.classList.toggle('papel__par--apilado', forzar || noCabe);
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
export function htmlCifraPapel(rotulo, monto, { caret = 'saldo', sufijo = '', cero = false } = {}) {
  const n = Number(monto) || 0;
  const palabras = montoEnPalabras(n);
  const cifra = n > 0 || cero
    ? `<span class="papel__monto" data-papel-caret-de="${_esc(caret)}">${_esc(f(n))}</span>`
    : `<span class="papel__monto papel__monto--vacio" data-papel-caret-de="${_esc(caret)}"><span class="papel__signo">$</span>${_PUNTOS}</span>`;
  const fila = sufijo ? `<span class="papel__monto-fila">${cifra}<span class="papel__sufijo">${_esc(sufijo)}</span></span>` : cifra;
  return `<span class="papel__k-cifra">${_esc(rotulo)}</span>${fila}`
    + (n > 0 ? `<span class="papel__lee">${_esc(palabras.charAt(0).toLowerCase() + palabras.slice(1))}</span>` : '');
}

/**
 * MCD.1e (ADR 210 D7): la tarjeta dibujada del papel de una tarjeta de
 * crédito: el chip, el logo de su banco, el nombre y el cupo.
 * @param {{ logo?: string, banco: string, cupo?: string }} d `logo`: HTML de
 *   la teja del banco; `cupo`: el cupo ya escrito ("$4.000.000"), o '' si falta.
 * @returns {string} HTML.
 */
export function htmlTarjetaPapel({ logo = '', banco, cupo = '' }) {
  return '<span class="papel-tarjeta" aria-hidden="true">'
    + `<span class="papel-tarjeta__arriba"><span class="papel-tarjeta__chip"></span>${logo ? `<span class="papel-tarjeta__logo">${logo}</span>` : ''}</span>`
    + `<span class="papel-tarjeta__abajo"><span class="papel-tarjeta__banco">${_esc(banco)}</span> `
    + `<span class="papel-tarjeta__cupo">Cupo ${cupo ? `<strong>${_esc(cupo)}</strong>` : _PUNTOS}</span></span>`
    + '</span>';
}

/**
 * MCD.1e (ADR 210 D7): el medidor de lo usado del cupo, bajo la cifra: la
 * barra y su leyenda ("Usaste $1.250.000 de tu cupo"). `alerta`: pasó el cupo.
 * @param {{ pct: number, leyenda: string, alerta?: boolean }} d `leyenda`: HTML ya escapado.
 * @returns {string} HTML.
 */
export function htmlMedidorPapel({ pct, leyenda, alerta = false }) {
  const ancho = Math.max(0, Math.min(100, Math.round(Number(pct) || 0)));
  return `<span class="papel-medidor${alerta ? ' papel-medidor--alerta' : ''}">`
    + `<span class="papel-medidor__barra" aria-hidden="true"><span class="papel-medidor__usado" style="width:${ancho}%"></span></span>`
    + `<span class="papel-medidor__ley">${leyenda}</span></span>`;
}
