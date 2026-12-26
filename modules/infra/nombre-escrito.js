/**
 * infra/nombre-escrito.js - lo que la persona escribe como nombre (ADR 312):
 * a qué servicio se parece si se le fue una letra, y sus mayúsculas en orden.
 * Lo que ya es un servicio lo resuelve `nombreDelServicio()` (marcas.js). Puro.
 */

import { MARCAS } from '../core/constants.js';
import { distancia } from './buscar.js';
import { nombreDelServicio, normalizarAlias, resolverMarca, servicioPorNombre } from './marcas.js';

const _pegado = t => normalizarAlias(t).replace(/ /g, '');
/** Con menos letras, una sola ya es otra palabra: "Claro" y "Clara". */
const _MINIMO = 6;

/** ¿Es la misma con dos letras cambiadas de lugar? "Netlfix". */
function _alReves(a, b) {
  if (a.length !== b.length) return false;
  const i = [...a].findIndex((c, k) => c !== b[k]);
  return i >= 0 && a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2);
}

/**
 * El servicio que casi se escribió: "Netflx" se parece a Netflix. Se pregunta,
 * nunca se cambia solo. Lo que ya es un servicio, o se parece a dos: null.
 * @param {string} nombre
 * @returns {(typeof MARCAS)[number] | null}
 */
export function servicioParecido(nombre) {
  const n = _pegado(nombre);
  if (n.length < _MINIMO || servicioPorNombre(nombre, { fijo: true }) || resolverMarca(nombre)) return null;
  const cerca = MARCAS.filter(m => [m.nombre, ...m.aliases].map(_pegado).some(a => a.length >= _MINIMO && a[0] === n[0]
    && (_alReves(a, n) || (Math.abs(a.length - n.length) <= 2 && distancia(a, n) <= (Math.min(a.length, n.length) >= 8 ? 2 : 1)))));
  return cerca.length === 1 ? cerca[0] : null;
}

/** Se escriben así, en mayúsculas. */
const _SIGLAS = new Set(['SOAT', 'EPM', 'ETB', 'TV', 'EPS', 'ARL', 'IVA', 'ICETEX', 'SENA', 'UNE', 'CHEC', 'ESSA', 'BBVA', 'HBO', 'IA', 'PC', 'USB', 'II', 'III']);
const _minuscula = p => (_SIGLAS.has(p.toUpperCase()) ? p.toUpperCase() : p.toLowerCase());
/** Cuántas veces una minúscula pasa a mayúscula: "iPhone" una, "GimNaSio" dos. */
const _saltos = p => (p.match(/\p{Ll}(?=\p{Lu})/gu) ?? []).length;

/**
 * El nombre con sus mayúsculas en orden: "GIMNASIO DEL BARRIO" y "gimNaSio
 * del barrio" son "Gimnasio del barrio". Lo que está bien escrito no cambia.
 * @param {string} nombre
 */
export function nombreOrdenado(nombre) {
  const t = nombre.replace(/\s+/g, ' ').trim();
  const gritado = !/\p{Ll}/u.test(t) && (t.match(/\p{Lu}/gu) ?? []).length > 4;
  const palabras = t.split(' ').map(p => (gritado || _saltos(p) > 1 ? _minuscula(p) : p)).join(' ');
  return palabras.charAt(0).toUpperCase() + palabras.slice(1);
}

/**
 * Como queda lo que se escribió: el nombre completo del servicio o, si no es
 * uno, el mismo con sus mayúsculas en orden. "DireCtV" es "DirecTV".
 * @param {string} nombre
 * @param {{ fijo?: boolean }} [opciones] Como en `servicioPorNombre`.
 */
export function nombreArreglado(nombre, opciones) {
  const deServicio = nombreDelServicio(nombre, opciones);
  return deServicio === nombre ? nombreOrdenado(nombre) : deServicio;
}
