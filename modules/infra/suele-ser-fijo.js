/**
 * infra/suele-ser-fijo.js - si algo suele pagarse cada mes con fecha
 * (Netflix, el arriendo) o se compra cuando hace falta (mercado, gasolina),
 * según cómo se llama (ADR 279). Puro.
 */

import { resolverMarca, servicioPorNombre } from './marcas.js';

const _normal = t => String(t ?? '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

const _SUELE = /\b(?:netflix|spotify|disney|hbo|max|paramount|crunchyroll|deezer|vix|icloud|google one|youtube premium|(?:amazon )?prime(?: video)?|chatgpt|internet|television|tv cable|arriendo|administracion|gimnasio|gym|smart ?fit|bodytech|colegio|jardin infantil|pension|universidad|seguro|soat|membresia|mensualidad|suscripcion|medicina prepagada|prepagada|natacion|clases? de|empleada|plan (?:de datos|pospago|exequial))\b/;
/** Se repiten, pero no vuelven con fecha: mandan sobre lo de arriba ("pan del colegio"). */
const _NUNCA = /\b(?:mercado|supermercado|tienda|fruver|gasolina|restaurantes?|almuerzo|desayuno|cena|comida|domicilio|cafe|tinto|pan|onces|taxi|uber|didi|bus|metro|parqueadero|peaje|drogueria|farmacia|ropa|zapatos|uniformes?|utiles|cine|regalo|copago)\b/;
/** Una botella de agua o una pipeta no son el recibo. */
const _RECIBO_MINIMO = 15_000;
const _PLAN_MAXIMO = 150_000;

/** ¿Es un servicio para ver o para oír, aunque se diga corto ("Win+", "spoti")? */
export const seMiraOSeOye = nombre => Boolean(servicioPorNombre(nombre)?.categorias.some(c => c === 'streaming' || c === 'musica'));

/**
 * @param {string} nombre
 * @param {number|null} [monto]
 * @returns {boolean}
 */
export function sueleSerFijo(nombre, monto = null) {
  const t = _normal(nombre);
  if (_NUNCA.test(t)) return false;
  if (_SUELE.test(t) || seMiraOSeOye(nombre)) return true;
  if (/\b(?:luz|energia|agua|gas|aseo)\b/.test(t)) return !(monto > 0) || monto >= _RECIBO_MINIMO;
  // El plan del celular, no el celular que se compra ni una recarga.
  if (/\b(?:celular|telefono)\b/.test(t)) return monto > 0 && monto <= _PLAN_MAXIMO && !/\b(?:compr\w*|recarga|arreglo|cargador|forro|vidrio)\b/.test(t);
  return false;
}

/** Para no volver a preguntar por el mismo gasto: "Clases de Inglés" y "clases de ingles" son lo mismo. */
export const claveDelGasto = nombre => _normal(nombre).replace(/[^\p{L}]+/gu, ' ').trim();

/** El nombre dentro de una frase: "internet", pero "Netflix" y "SOAT" como son. */
export function enFrase(nombre) {
  const propio = /^[^\p{Ll}\s]{2,}/u.test(nombre) || resolverMarca(String(nombre).split(' ')[0]);
  return propio ? nombre : nombre.charAt(0).toLowerCase() + nombre.slice(1);
}

/** La diferencia, en una línea. Solo se muestra hasta que la persona responde una vez. */
export const FIJO_O_DIA = 'Fijo es lo que vuelve con fecha. Día a día es lo que compras cuando lo necesitas.';
