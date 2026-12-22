/**
 * ejemplos.js - los ejemplos que cambian dentro de una caja de texto (ADR 273
 * D6). Salen en orden y solo se repiten cuando ya salieron todos. Cada caja
 * lleva su cuenta en `S.config.ejemplos`; nunca se guardan como un dato.
 */

import { S } from '../core/state.js';
import { save } from '../core/storage.js';

/**
 * El ejemplo que toca, y deja listo el siguiente.
 * @param {string} caja      Nombre de la caja ("buscar", "lugar").
 * @param {readonly string[]} lista
 * @returns {string}
 */
export function ejemploQueToca(caja, lista) {
  const n = Math.max(0, Math.trunc(Number(S.config?.ejemplos?.[caja]) || 0));
  S.config.ejemplos = { ...(S.config.ejemplos ?? {}), [caja]: (n + 1) % lista.length };
  save();
  return `Ejemplo: ${lista[n % lista.length]}`;
}
