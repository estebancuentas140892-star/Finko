/**
 * tarjeta-viva.js - las piezas de la tarjeta viva de Ahorro (AHO.4, ADR 216).
 *
 * El papel es la metáfora de Gastos: dinero que sale y deja un comprobante.
 * Ahorro es dinero que se queda y crece hacia algo, así que la vista previa
 * de sus formularios muestra eso que crece: una tarjeta en el tono profundo
 * de su lente (la receta de las tarjetas de identidad, ADR 127), sin sello,
 * sin lomo y sin cortes. El motor que la mueve es el del papel
 * (`ui/preguntas.js`, modo `data-papel` con `data-papel-viva`): lo
 * respondido se ve, lo que falta va en una línea y, si no cabe sobre el
 * control, se recoge en la tira.
 *
 * La gramática (D1): lleno es lo que ya tienes, rayado lo que suma este
 * movimiento y punteado lo que sale. Puras: devuelven HTML.
 */

import { esc as _esc, f } from '../infra/utils.js';
import { SILUETAS } from '../infra/svg.js';
import { bancoAvatar } from '../infra/bancos.js';
import { montoEnPalabras } from './teclado-finko.js';

/** Lado de la retícula de las siluetas (`infra/svg.js`). */
const _LADO = 24;
/** Lo que ocupa la silueta en su retícula: de la punta (2.4) a la base (21.6). */
const _ARRIBA = 2.4;
const _ABAJO = 21.6;

const _clamp = (x) => Math.max(0, Math.min(100, Number(x) || 0));
const _n = (x) => Number(x.toFixed(2));

/**
 * La figura de una meta en la tarjeta: la silueta de su forma con lo que ya
 * tienes lleno y lo que suma este aporte rayado. Sin forma, la caja.
 *
 * Los ids del recorte y del rayado llevan la clave: la tira copia la figura
 * con sus ids renombrados (`ui/preguntas.js`), así que dos copias no chocan.
 *
 * @param {{ forma?: string|null, antes?: number, suma?: number, clave: string, etiqueta?: string }} d
 *   `antes` y `suma`: porcentajes (0 a 100). `etiqueta`: lo que dice al
 *   lector; sin ella, decorativa.
 * @returns {string} HTML del `<svg>`.
 */
export function figuraViva({ forma = null, antes = 0, suma = 0, clave, etiqueta = '' }) {
  const d = SILUETAS[forma] ?? SILUETAS.caja;
  const pa = _clamp(antes);
  const ps = Math.max(0, _clamp(pa + suma) - pa);
  const alto = _ABAJO - _ARRIBA;
  const yA = _ABAJO - (alto * pa) / 100;
  const yS = _ABAJO - (alto * (pa + ps)) / 100;
  const k = `tv-${String(clave).replace(/[^a-zA-Z0-9_-]/g, '')}`;
  const sem = etiqueta ? `role="img" aria-label="${_esc(etiqueta)}"` : 'aria-hidden="true" focusable="false"';
  return `<svg class="tviva-fig" viewBox="0 0 ${_LADO} ${_LADO}" ${sem}>`
    + `<defs><clipPath id="${k}-c"><path d="${d}"/></clipPath>`
    + `<pattern id="${k}-p" width="2.4" height="2.4" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect class="tviva-fig__raya" width="1.2" height="2.4"/></pattern></defs>`
    + `<path class="tviva-fig__vacia" d="${d}"/>`
    + `<g clip-path="url(#${k}-c)">`
    + (pa > 0 ? `<rect class="tviva-fig__llena" x="0" y="${_n(yA)}" width="${_LADO}" height="${_n(_ABAJO - yA)}"/>` : '')
    + (ps > 0 ? `<rect x="0" y="${_n(yS)}" width="${_LADO}" height="${_n(yA - yS)}" fill="url(#${k}-p)"/>` : '')
    + '</g>'
    + `<path class="tviva-fig__borde" d="${d}"/>`
    + '</svg>';
}

/**
 * Una línea de consecuencia (D1): la pastilla con lo que cambia y la frase,
 * una sola vez ("80 % → 84 %" · "Después te faltan $400.000").
 *
 * @param {{ pill: string, texto: string, tono?: 'avance'|'logro'|'bien'|'atras'|'tiempo' }} d
 * @returns {string}
 */
export function htmlConsecuenciaViva({ pill, texto, tono = 'avance' }) {
  return `<p class="tviva__consec"><span class="tviva__pill tviva__pill--${_esc(tono)}">${_esc(pill)}</span>`
    + `<span class="tviva__consec-t">${_esc(texto)}</span></p>`;
}

/**
 * Una línea de la tarjeta con su ícono: lo que no es consecuencia ("Sin
 * fecha: la meta queda abierta").
 *
 * @param {{ texto: string, negrita?: string, icono?: string, tono?: 'suave'|'claro'|'alerta' }} d
 *   `negrita`: lo que va primero en negrita; `icono`: id del sprite.
 * @returns {string}
 */
export function htmlLineaViva({ texto, negrita = '', icono = '', tono = 'suave' }) {
  const ico = icono ? `<svg class="icon" aria-hidden="true"><use href="#${_esc(icono)}"/></svg>` : '';
  return `<p class="tviva__linea tviva__linea--${_esc(tono)}">${ico}<span>${negrita ? `<b>${_esc(negrita)}</b>` : ''}${_esc(texto)}</span></p>`;
}

/**
 * El camino (D4): un punto por aporte entre hoy y la fecha, con la bandera en
 * la fecha, y debajo el plan ("3 aportes de $173.400" · "uno al mes").
 * Más de 14 aportes se dibujan como 14: el texto dice cuántos son.
 * `despues` (" · en 207 días") se dice mientras se elige la fecha y no en la
 * tarjeta completa (captura.css). `etiqueta` dice el camino entero cuando la
 * bandera no es una fecha (AHO.4e: "3 meses").
 *
 * @param {{ n: number, hasta: string, plan: string, resto?: string, despues?: string, etiqueta?: string }} d
 * @returns {string}
 */
export function htmlCaminoViva({ n, hasta, plan, resto = '', despues = '', etiqueta = '' }) {
  const puntos = Array.from({ length: Math.max(0, Math.min(14, Number(n) || 0)) }, () => '<span class="tviva-camino__p"></span>').join('');
  return `<div class="tviva-camino">`
    + `<div class="tviva-camino__ruta" role="img" aria-label="${_esc(etiqueta || `${n} ${n === 1 ? 'aporte' : 'aportes'} desde hoy hasta el ${hasta}`)}">`
    + '<span class="tviva-camino__hoy">Hoy</span>'
    + `<span class="tviva-camino__puntos">${puntos}</span>`
    + `<span class="tviva-camino__fin"><svg class="icon" aria-hidden="true"><use href="#i-bandera"/></svg>${_esc(hasta)}</span>`
    + '</div>'
    + `<p class="tviva-camino__plan"><b>${_esc(plan)}</b>${_esc(resto)}${despues ? `<span class="tviva-camino__despues">${_esc(despues)}</span>` : ''}</p>`
    + '</div>';
}

/**
 * Los meses del fondo (D6): un bloque por mes de la meta; cada uno se llena
 * con lo que cubre lo que tienes y raya lo que suma este aporte. Debajo, "1
 * mes" y "N meses" en los extremos.
 *
 * @param {{ meses: number, antes: number, despues: number, etiqueta: string }} d
 *   `antes` y `despues`: meses cubiertos (con decimales).
 * @returns {string}
 */
export function htmlBloquesViva({ meses, antes, despues, etiqueta }) {
  const n = Math.max(1, Math.round(Number(meses) || 1));
  const a0 = Math.max(0, Number(antes) || 0);
  const d0 = Math.max(a0, Number(despues) || 0);
  const bloques = Array.from({ length: n }, (_, i) => {
    const a = Math.max(0, Math.min(1, a0 - i)) * 100;
    const s = Math.max(0, Math.min(1, d0 - i) * 100 - a);
    return `<span class="tviva-bloques__b"><span class="tviva-bloques__a" style="width:${_n(a)}%"></span><span class="tviva-bloques__s" style="left:${_n(a)}%;width:${_n(s)}%"></span></span>`;
  }).join('');
  return `<div class="tviva-bloques" role="img" aria-label="${_esc(etiqueta)}">`
    + `<span class="tviva-bloques__fila">${bloques}</span>`
    + `<span class="tviva-bloques__ley" aria-hidden="true"><span>1 mes</span>${n > 1 ? `<span>${n} meses</span>` : ''}</span>`
    + '</div>';
}

/**
 * La barra de una reserva o de una inversión (D10 a D12): lleno lo que ya
 * tienes, rayado lo que suma; la rayita de hoy marca dónde deberías ir. Al
 * usar la reserva, la barra va vacía y punteada (`salida`). En la inversión
 * (AHO.4h, `tiempo`), lo que pone el tiempo va rayado en blanco.
 *
 * @param {{ antes: number, suma?: number, hoy?: number|null, izq?: string, der?: string, salida?: boolean, tiempo?: boolean, etiqueta: string }} d
 *   Porcentajes de 0 a 100; `hoy`: dónde va la rayita (o null).
 * @returns {string}
 */
export function htmlBarraViva({ antes, suma = 0, hoy = null, izq = '', der = '', salida = false, tiempo = false, etiqueta }) {
  const a = _clamp(antes);
  const s = Math.max(0, _clamp(a + suma) - a);
  const rayita = hoy === null || hoy === undefined ? ''
    : `<span class="tviva-barra__hoy" style="left:${_n(_clamp(hoy))}%" aria-hidden="true"><span>hoy</span></span>`;
  return `<div class="tviva-barra${salida ? ' tviva-barra--salida' : ''}${tiempo ? ' tviva-barra--tiempo' : ''}${rayita ? ' tviva-barra--con-hoy' : ''}">`
    + rayita
    + `<span class="tviva-barra__pista" role="img" aria-label="${_esc(etiqueta)}"><span class="tviva-barra__a" style="width:${_n(a)}%"></span><span class="tviva-barra__s" style="left:${_n(a)}%;width:${_n(s)}%"></span></span>`
    + (izq || der ? `<span class="tviva-barra__ley"><span>${_esc(izq)}</span><span>${_esc(der)}</span></span>` : '')
    + '</div>';
}

/**
 * Un dato de la tarjeta completa que se toca para cambiarlo (D2): abre solo
 * su pregunta.
 *
 * @param {{ texto: string, pregunta: string, etiqueta?: string, icono?: string, clase?: string }} d
 *   `icono`: el de la derecha (AHO.4f: "Cada mes" lleva `i-chevron-down`).
 * @returns {string}
 */
export function htmlFichaViva({ texto, pregunta, etiqueta = '', icono = 'i-edit', clase = '' }) {
  return `<button type="button" class="tviva__chip${clase ? ` ${_esc(clase)}` : ''}" data-preguntas-ir="${_esc(pregunta)}" aria-label="${_esc(etiqueta || `${texto}. Cambiar`)}">`
    + `${_esc(texto)}<svg class="icon" aria-hidden="true"><use href="#${_esc(icono)}"/></svg></button>`;
}

/**
 * La cifra grande de la tarjeta con su lectura debajo (D3): en palabras
 * mientras hay cifra; sin ella, "$0" y lo que se puede hacer. La cifra que
 * se escribe no se tapa con el ojo (D13): es la que estás escribiendo.
 *
 * @param {number} monto
 * @param {{ caret: string, vacio?: string, signo?: string, sub?: string }} d
 *   `caret`: la pregunta que lleva el cursor; `signo`: "-" en la salida;
 *   `sub`: lo que va debajo en vez de la lectura (AHO.4e: "Esta quincena
 *   llevas $0").
 * @returns {string}
 */
export function htmlCifraViva(monto, { caret, vacio = 'Escribe la cifra o toca una ficha', signo = '', sub = '' }) {
  const n = Math.max(0, Number(monto) || 0);
  const palabras = n > 0 ? montoEnPalabras(n) : '';
  const texto = `${signo}${f(n)}`;
  // El largo decide la letra: la cifra no baja de línea (captura.css).
  return `<span class="papel__monto tviva__big${n > 0 ? '' : ' tviva__big--cero'}" data-papel-caret-de="${_esc(caret)}" style="--tv-largo:${texto.length}">${_esc(texto)}</span>`
    + `<span class="tviva__sub">${_esc(sub || (n > 0 ? palabras.charAt(0).toLowerCase() + palabras.slice(1) : vacio))}</span>`;
}

/**
 * "Sale de" en la bandeja (D5): el logo del banco, la cuenta y lo que le
 * queda; si no alcanza, en ámbar con lo que tiene y lo que falta. Se toca
 * para cambiarla (`data-preguntas-ir`).
 *
 * @param {{ cuenta: { nombre?: string, banco?: string, icono?: string|null, saldo?: number }, monto: number, pregunta?: string, nota?: string, oculto?: boolean }} d
 *   `nota`: lo que va después ("es donde la guardas"); `oculto`: el ojo
 *   cerrado tapa el saldo que ya existe (D13).
 * @returns {{ html: string, alcanza: boolean, sub: string }}
 */
export function saleViva({ cuenta, monto, pregunta = 'cuenta', nota = '', oculto = false, mascara = '' }) {
  const tiene = Number(cuenta?.saldo) || 0;
  const m = Math.max(0, Number(monto) || 0);
  const alcanza = tiene >= m;
  const $ = (n) => (oculto ? mascara : f(n));
  const sub = alcanza
    ? `Te quedan ${$(tiene - m)}${nota ? ` · ${nota}` : ''}`
    : `Tiene ${$(tiene)}, faltan ${f(m - tiene)}`;
  const html = `<button type="button" class="tviva-sale${alcanza ? '' : ' tviva-sale--aviso'}" data-preguntas-ir="${_esc(pregunta)}" aria-label="${_esc(`Sale de ${cuenta?.nombre ?? ''}. ${sub}. Cambiar la cuenta`)}">`
    + `<span class="tviva-sale__logo" aria-hidden="true">${bancoAvatar(cuenta?.banco, cuenta?.icono ?? null)}</span>`
    + `<span class="tviva-sale__txt"><span class="tviva-sale__t">Sale de ${_esc(cuenta?.nombre ?? '')}</span><span class="tviva-sale__s">${_esc(sub)}</span></span>`
    + '<svg class="icon tviva-sale__chev" aria-hidden="true"><use href="#i-chevron-right"/></svg></button>';
  return { html, alcanza, sub };
}
