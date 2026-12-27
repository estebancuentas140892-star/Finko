/**
 * franja.js - la franja del celular (la hora, la señal y la batería) lleva el
 * color de lo que Finko tiene justo debajo ([ADR 342](../../docs/DECISIONS/342-la-franja-del-celular-es-finko.md)).
 *
 * El celular solo deja poner ahí un color liso, el de `<meta name="theme-color">`:
 * el de la parte de arriba (`--franja`, en `aspecto.css`), el fondo si ya se bajó
 * y no se ve, y cualquiera de los dos oscurecido si hay una ventana encima. Las
 * dos etiquetas siguen al sistema, no al tema de Finko: se cambian ambas (ADR
 * 098 D11). En el computador quedan como estaban.
 */

import { EventBus } from '../core/state.js';

const MQ_TELEFONO = '(max-width: 1023px)';

/** `rgb()`, `rgba()` o `color(srgb)`, como los da el navegador, en [r, g, b, a]; `null` si es otra cosa. */
export function leerColor(texto) {
  if (!/^(rgba?|color)\(/.test(texto ?? '')) return null;
  const n = (texto.match(/\d*\.?\d+(?:e-?\d+)?/g) ?? []).map(Number);
  if (n.length < 3) return null;
  const escala = texto.startsWith('color') ? 255 : 1;
  return [...n.slice(0, 3).map(x => x * escala), n[3] ?? 1];
}

/**
 * El color de abajo con sus velos encima, del más hondo al de más arriba.
 * @param {string} base
 * @param {string[]} velos
 * @returns {string}
 */
export function colorConVelos(base, velos) {
  const abajo = leerColor(base);
  if (!abajo) return base;
  const final = velos.map(leerColor).filter(Boolean)
    .reduce((c, v) => c.map((x, i) => (i < 3 ? x * (1 - v[3]) + v[i] * v[3] : x)), abajo);
  return `rgb(${final.slice(0, 3).map(Math.round).join(', ')})`;
}

const _abiertas = () => [...document.querySelectorAll('.modal-overlay[data-open]')];
const _tocaArriba = el => el.getBoundingClientRect().top <= 0;

/** Si la portada ya no se ve, la última vez que se miró: al bajar, casi nunca cambia. */
let _fuera = false;

/** ¿Se bajó tanto que la portada ya no se ve? La placa de Gastos y Ahorro se queda arriba. */
function _portadaFuera(seccion) {
  if (seccion.querySelector('.bloque-tabs')) return false;
  const portada = [...seccion.querySelectorAll('.portada')].filter(p => p.offsetHeight > 0).pop();
  return portada ? portada.getBoundingClientRect().bottom <= 0 : false;
}

/** Pone en la franja el color de lo que se ve arriba. */
export function sincronizarFranja() {
  if (!window.matchMedia?.(MQ_TELEFONO).matches) return;
  const hojas = _abiertas();
  const pantalla = hojas.filter(h => h.classList.contains('con-portada')).pop();
  const seccion = document.querySelector('.section.active');
  const arriba = pantalla ?? seccion ?? document.body;
  const estilo = getComputedStyle(arriba);
  _fuera = !pantalla && Boolean(seccion) && _portadaFuera(seccion);
  const lisa = document.body.classList.contains('kid') || _fuera;
  const base = (lisa ? '' : estilo.getPropertyValue('--franja').trim()) || getComputedStyle(document.body).backgroundColor;
  const encima = pantalla ? hojas.slice(hojas.indexOf(pantalla) + 1) : hojas;
  const velos = [...encima, ...document.querySelectorAll('.modal-overlay[data-open] .mini-hoja:not([hidden]) > .mini-hoja__velo')]
    .filter(_tocaArriba).map(v => getComputedStyle(v).backgroundColor);
  const color = colorConVelos(base, velos);
  if (!color) return;
  document.querySelectorAll('meta[name="theme-color"]').forEach((m) => {
    if (m.getAttribute('content') !== color) m.setAttribute('content', color);
  });
}

/**
 * Lo mismo al cambiar de sección, bajar o abrir una ventana. Después de pintar:
 * leer el estilo en el toque obligaría a calcularlo dos veces.
 */
let _pedida = false;
export function pedirFranja() {
  if (_pedida || typeof requestAnimationFrame !== 'function') return;
  _pedida = true;
  requestAnimationFrame(() => setTimeout(() => {
    _pedida = false;
    if (typeof document !== 'undefined') sincronizarFranja();
  }, 0));
}

/** Al bajar solo se mira si la portada salió o volvió. */
let _bajando = false;
function _alBajar() {
  if (_bajando) return;
  _bajando = true;
  requestAnimationFrame(() => {
    _bajando = false;
    const seccion = document.querySelector('.section.active');
    if (seccion && _portadaFuera(seccion) !== _fuera) pedirFranja();
  });
}

/** Se llama una vez desde bootstrap.js. */
export function initFranja() {
  EventBus.on('modal:cambio', pedirFranja);
  window.addEventListener('scroll', _alBajar, { passive: true });
}
