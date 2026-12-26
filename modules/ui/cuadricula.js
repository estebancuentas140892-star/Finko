/**
 * cuadricula.js - logos e íconos para escoger de un toque (ADR 312): cuántos
 * van en cada renglón, la punta de cada uno y los grupos en sus tarjetas, que
 * juntas forman una sola figura. Un grupo lleno muestra los más usados y guarda
 * el resto en "5 más". Las medidas están en `styles/mano.css`.
 */

import { lista } from '../dominio/compromisos/fijos-textos.js';
import { icon } from '../infra/icons.js';
import { esc } from '../infra/utils.js';

/** El orden que ya se escogió para unas cantidades; las demás salen de la cuenta. */
const _A_MANO = { 5: [3, 2], 7: [2, 3, 2] };
/** Desde cuántos un grupo no se muestra completo, y cuántos quedan a la vista. */
const LLENO = 8;
const A_LA_VISTA = 5;
/** Con más grupos que estos, solo los dos primeros salen abiertos. */
const GRUPOS_JUNTOS = 3;

/**
 * Cuántos van en cada renglón, sin que ninguno quede solo: diez van 3, 4 y 3
 * donde caben cuatro nombres, y 2, 3, 3 y 2 donde no.
 * @param {number} n
 * @param {boolean} [cabenCuatro]
 * @returns {number[]}
 */
export function renglones(n, cabenCuatro = true) {
  if (n <= 3) return n > 0 ? [n] : [];
  if (_A_MANO[n]) return _A_MANO[n];
  if (n === 4 && !cabenCuatro) return [2, 2];
  for (const k of cabenCuatro ? [4, 3] : [3]) {
    if (n % k === 0) return Array(n / k).fill(k);
    // Faltan dos: el primero y el último llevan uno menos.
    if ((n + 2) % k === 0) return [k - 1, ...Array((n + 2) / k - 2).fill(k), k - 1];
  }
  const k = cabenCuatro && n % 4 === 3 ? 4 : 3;
  return [...Array(Math.floor(n / k)).fill(k), n % k];
}

/**
 * La forma del que va en ese puesto. Las esquinas del grupo llevan su punta
 * hacia el centro; el que sobresale a un lado, redondo por fuera; los de en
 * medio, suaves.
 * @param {number[]} filas Lo que dio `renglones()`.
 * @returns {''|'arriba-izq'|'arriba-der'|'abajo-izq'|'abajo-der'|'izq'|'der'}
 */
export function formaEnLaCuadricula(filas, fila, puesto) {
  const n = filas[fila];
  const lado = puesto === 0 ? 'izq' : puesto === n - 1 ? 'der' : '';
  if (!lado || n === 1) return '';
  if (filas.length === 1) return lado;
  const ancho = Math.max(...filas);
  const primera = filas.indexOf(ancho);
  const ultima = filas.lastIndexOf(ancho);
  if (fila === 0 || (fila === primera && primera !== ultima)) return `arriba-${lado}`;
  if (fila === filas.length - 1 || (fila === ultima && primera !== ultima)) return `abajo-${lado}`;
  return fila === primera ? lado : '';
}

/** ¿Caben cuatro nombres en un renglón? No, en un teléfono angosto o con la letra grande. */
export const cabenCuatro = () => window.innerWidth / (parseFloat(getComputedStyle(document.documentElement).fontSize) / 16) >= 350;

/**
 * @typedef {object} Opcion
 * @property {string} nombre
 * @property {string} dibujo  Su logo o su ícono, en HTML.
 * @property {string} datos   Los `data-*` de su botón, ya escapados.
 * @property {string} [dicho] Cómo se lee, si no es su nombre.
 * @property {boolean} [elegido]
 */

/** Las opciones, repartidas en sus renglones. */
function _renglones(opciones, filas) {
  const seParte = opciones.some(o => o.nombre.length > 15);
  const hayLargo = opciones.some(o => o.nombre.length > 13);
  let desde = 0;
  return filas.map((n, fila) => {
    const suyas = opciones.slice(desde, desde + n);
    desde += n;
    // Con un nombre largo ("Administración") o con todos ("YouTube Music" y
    // "Amazon Music"), los puestos se abren parejos: los logos quedan a la misma distancia.
    const largo = hayLargo || suyas.every(o => o.nombre.length > 11);
    const clase = `cuadricula__renglon${largo ? ' cuadricula__renglon--largo' : ''}${seParte ? ' cuadricula__renglon--baja' : ''}`;
    return `<div class="${clase}" style="--n:${n}">${suyas.map((o, i) => `
      <button type="button" class="cuadricula__uno" data-forma="${formaEnLaCuadricula(filas, fila, i)}" ${o.datos}${o.dicho ? ` aria-label="${esc(o.dicho)}"` : ''}${'elegido' in o ? ` aria-pressed="${Boolean(o.elegido)}"` : ''}>${o.dibujo}<span>${esc(o.nombre)}</span></button>`).join('')}</div>`;
  }).join('');
}

/** De a tres, para que los primeros no se muevan al abrir. */
const _deATres = n => [...Array(Math.floor(n / 3)).fill(3), ...(n % 3 ? [n % 3] : [])];

const _flecha = (hacia, nombre, dicho, abierto) => ({
  nombre, dicho, dibujo: `<span class="cuadricula__flecha" aria-hidden="true">${icon(`chevron-${hacia}`)}</span>`,
  datos: `data-action="cuadricula-abrir" aria-expanded="${abierto}"`,
});

/** Un grupo lleno: los más usados y "5 más", y detrás todos, con "Menos". */
function _porPartes({ titulo = '', opciones }) {
  // La que ya está puesta no puede quedar escondida.
  const puesta = opciones.findIndex(o => o.elegido);
  const orden = puesta < A_LA_VISTA ? opciones : [...opciones.slice(0, A_LA_VISTA - 1), opciones[puesta], ...opciones.slice(A_LA_VISTA - 1).filter(o => !o.elegido)];
  const pocas = [...orden.slice(0, A_LA_VISTA), _flecha('down', `${orden.length - A_LA_VISTA} más`, `${orden.length - A_LA_VISTA} más de ${titulo}`, false)];
  const todas = [...orden, _flecha('up', 'Menos', `Menos de ${titulo}`, true)];
  return `<div class="cuadricula">${_renglones(pocas, _deATres(pocas.length))}</div><div class="cuadricula" hidden>${_renglones(todas, _deATres(todas.length))}</div>`;
}

/** Un grupo en su tarjeta; si `recogido`, solo su nombre y lo que trae. */
function _grupo(g, cuatro, recogido) {
  const { titulo, opciones } = g;
  const cuerpo = opciones.length < LLENO ? _renglones(opciones, renglones(opciones.length, cuatro)) : _porPartes(g);
  if (!recogido) return `<section class="cuadro"${titulo ? ` aria-label="${esc(titulo)}"` : ''}>${titulo ? `<h3 class="cuadro__titulo">${esc(titulo)}</h3>` : ''}${cuerpo}</section>`;
  const abierto = opciones.some(o => o.elegido);
  return `<section class="cuadro cuadro--recogido" aria-label="${esc(titulo)}">
    <h3 class="cuadro__titulo"><button type="button" data-action="cuadricula-abrir" aria-expanded="${abierto}"><span class="mano-textos"><b>${esc(titulo)}</b><span>${esc(lista(opciones.map(o => o.nombre)))}</span></span>${icon('chevron-down')}</button></h3>
    <div class="cuadro__adentro"${abierto ? '' : ' hidden'}>${cuerpo}</div></section>`;
}

/**
 * Los grupos, cada uno en su tarjeta.
 * @param {Array<{ titulo?: string, opciones: Opcion[] }>} grupos
 * @param {{ datos: string, dicho: string }|null} [otra] "No está aquí", en su propio renglón, y lo que pasa al tocarlo.
 * @param {string} [antes] Una fila más, encima de "No está aquí", ya en HTML.
 */
export function htmlCuadricula(grupos, otra = null, { cuatro = cabenCuatro(), antes = '' } = {}) {
  const cuadros = grupos.map((g, i) => _grupo(g, cuatro, grupos.length > GRUPOS_JUNTOS && i > 1));
  if (antes) cuadros.push(antes);
  if (otra) cuadros.push(`<button type="button" class="cuadro cuadro--otra" ${otra.datos} aria-label="No está aquí. ${esc(otra.dicho)}">${icon('edit')}<b>No está aquí</b></button>`);
  return `<div class="cuadros">${cuadros.join('')}</div>`;
}

/** "5 más" y "Menos", o un grupo recogido: se abren y se recogen ahí mismo. */
export function abrirEnLaCuadricula(boton) {
  const cuadro = boton.closest('.cuadro');
  const abrir = boton.getAttribute('aria-expanded') !== 'true';
  if (boton.closest('.cuadro__titulo')) {
    boton.setAttribute('aria-expanded', String(abrir));
    cuadro.querySelector('.cuadro__adentro').hidden = !abrir;
  } else {
    const [pocas, todas] = cuadro.querySelectorAll('.cuadricula');
    pocas.hidden = abrir;
    todas.hidden = !abrir;
    // Al abrir, el foco queda donde estaba: en el sexto. Al recoger, en "5 más".
    (abrir ? todas : pocas).querySelectorAll('.cuadricula__uno')[A_LA_VISTA].focus({ preventScroll: true });
  }
  acomodarCuadricula(cuadro);
  cuadro.scrollIntoView?.({ block: 'nearest' });
}

/** Si un renglón no cabe ni así, sus nombres bajan a otra línea. Se mide todo antes de cambiar algo. */
export function acomodarCuadricula(contenedor) {
  const seSalen = [...contenedor.querySelectorAll('.cuadricula__renglon')].filter(r => r.scrollWidth > r.clientWidth + 1);
  seSalen.forEach(r => r.classList.add('cuadricula__renglon--baja'));
}
