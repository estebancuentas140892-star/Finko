/**
 * cuadricula.js - logos e íconos para escoger de un toque (ADR 312): cuántos
 * van en cada renglón, la punta de cada uno y los grupos en sus tarjetas, que
 * juntas forman una sola figura. Las medidas están en `styles/mano.css`.
 */

import { icon } from '../infra/icons.js';
import { esc } from '../infra/utils.js';

/** El orden que ya se escogió para unas cantidades; las demás salen de la cuenta. */
const _A_MANO = { 5: [3, 2], 7: [2, 3, 2] };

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
  if (!lado || (filas.length === 1 && n === 1)) return '';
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

/** Un grupo: su título y sus opciones, repartidas. @param {{ titulo?: string, opciones: Opcion[] }} g */
function _grupo({ titulo, opciones }, cuatro) {
  const filas = renglones(opciones.length, cuatro);
  const seParte = opciones.some(o => o.nombre.length > 15);
  let desde = 0;
  const cuerpo = filas.map((n, fila) => {
    const suyas = opciones.slice(desde, desde + n);
    desde += n;
    // Con un nombre largo ("Administración") o con todos ("YouTube Music" y
    // "Amazon Music"), los puestos se abren parejos: los logos quedan a la misma distancia.
    const largo = opciones.some(o => o.nombre.length > 13) || suyas.every(o => o.nombre.length > 11);
    const clase = `cuadricula__renglon${largo ? ' cuadricula__renglon--largo' : ''}${seParte ? ' cuadricula__renglon--baja' : ''}`;
    return `<div class="${clase}" style="--n:${n}">${suyas.map((o, i) => `
      <button type="button" class="cuadricula__uno" data-forma="${formaEnLaCuadricula(filas, fila, i)}" ${o.datos}${o.dicho ? ` aria-label="${esc(o.dicho)}"` : ''}${'elegido' in o ? ` aria-pressed="${Boolean(o.elegido)}"` : ''}>${o.dibujo}<span>${esc(o.nombre)}</span></button>`).join('')}</div>`;
  }).join('');
  return `<section class="cuadro"${titulo ? ` aria-label="${esc(titulo)}"` : ''}>${titulo ? `<h3 class="cuadro__titulo">${esc(titulo)}</h3>` : ''}${cuerpo}</section>`;
}

/**
 * Los grupos, cada uno en su tarjeta. Los de uno o dos van lado a lado.
 * @param {Array<{ titulo?: string, opciones: Opcion[] }>} grupos
 * @param {{ datos: string, texto: string }|null} [otra] "No está aquí", en su propio renglón.
 */
export function htmlCuadricula(grupos, otra = null, cuatro = cabenCuatro()) {
  const cuadros = [];
  let espera = null;
  for (const g of grupos) {
    const html = _grupo(g, cuatro);
    if (g.opciones.length > 2) { if (espera) cuadros.push(espera); espera = null; cuadros.push(html); continue; }
    if (espera) { cuadros.push(`<div class="cuadros__par">${espera}${html}</div>`); espera = null; } else espera = html;
  }
  if (espera) cuadros.push(espera);
  if (otra) cuadros.push(`<button type="button" class="cuadro cuadro--otra" ${otra.datos}><span class="parte-icono" aria-hidden="true">${icon('edit')}</span><span class="mano-textos"><b>No está aquí</b><span>${otra.texto}</span></span>${icon('chevron-right')}</button>`);
  return `<div class="cuadros">${cuadros.join('')}</div>`;
}

/** Si un renglón no cabe ni así, sus nombres bajan a otra línea. Se mide todo antes de cambiar algo. */
export function acomodarCuadricula(contenedor) {
  const seSalen = [...contenedor.querySelectorAll('.cuadricula__renglon')].filter(r => r.scrollWidth > r.clientWidth + 1);
  seSalen.forEach(r => r.classList.add('cuadricula__renglon--baja'));
}
