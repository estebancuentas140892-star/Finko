/**
 * nombre-persona.js - el nombre que alguien escribe para que Finko lo salude
 * (ADR 382). Puro, sin DOM.
 */

/**
 * Qué escribió quien no puso un nombre, o null. Basta una letra y que no haya
 * una arroba: los nombres raros pasan.
 * @param {string} texto
 * @returns {'correo' | 'numero' | 'letras' | null}
 */
export function noEsNombre(texto) {
  const t = String(texto ?? '').trim();
  if (!t) return null;
  if (t.includes('@')) return 'correo';
  if (/\p{L}/u.test(t)) return null;
  return /\d/.test(t) ? 'numero' : 'letras';
}

/** Las que van en minúscula dentro de un nombre: "María de los Ángeles". */
const _MENORES = new Set(['de', 'del', 'la', 'las', 'los', 'y']);

/**
 * El nombre con sus mayúsculas, solo si se escribió todo igual: "maria" o
 * "LAURA". Con mayúsculas y minúsculas mezcladas, o unas iniciales ("JP"), queda como está.
 * @param {string} texto
 * @returns {string}
 */
export function conMayuscula(texto) {
  const t = String(texto ?? '');
  const bajo = t.toLocaleLowerCase('es');
  if (t !== bajo && t !== t.toLocaleUpperCase('es')) return t;
  return t.replace(/\S+/gu, (palabra, donde) => {
    const p = palabra.toLocaleLowerCase('es');
    if (donde > 0 && _MENORES.has(p)) return p;
    // Unas iniciales no tienen vocales.
    if (palabra !== p && !/[aeiouáéíóúüy]/.test(p)) return palabra;
    return p.replace(/(^|[-'’])(\p{L})/gu, (_, antes, letra) => antes + letra.toLocaleUpperCase('es'));
  });
}
