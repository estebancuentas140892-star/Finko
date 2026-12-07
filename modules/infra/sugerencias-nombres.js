/**
 * GUI.4 (ADR 219 D6): las sugerencias de Finko sobre el teclado de letras.
 *
 * Salen de lo que ya está en el dispositivo: las entidades de la lista y de
 * Mis cuentas y las personas de Deudas y Me deben. Se comparan sin tildes ni
 * mayúsculas (`normalizarAlias`), tres como máximo, y nunca corrigen solas:
 * tocar una completa el texto y espera "Siguiente"; si es una opción de la
 * lista ("Davivienda" en "¿Cuál entidad?"), tocarla la elige como su teja.
 *
 * Cada dominio entrega sus fuentes en el campo (`atributoSugerencias`): el
 * teclado no sabe de dónde salen. Las personas las leen Deudas y Me deben a
 * la vez, por eso viven aquí y no en el `logic.js` de uno de los dos
 * (ADR 060, regla 3).
 */
import { normalizarAlias } from './marcas.js';
import { esc } from './utils.js';

/** Cuántas sugerencias caben sobre el teclado. */
export const MAX_SUGERENCIAS = 3;
export const NOTA_LISTA = 'en la lista';
export const NOTA_FINKO = 'ya está en Finko';

/**
 * @typedef {Object} FuenteNombre
 * @property {string} n                  El nombre como se escribe.
 * @property {string} nota               "en la lista" o "ya está en Finko".
 * @property {'entidad'|'persona'} [clase] Cómo se dibuja su teja.
 * @property {string[]} [a]              Otros nombres que también lo encuentran ("BBVA").
 * @property {string} [elige]            "nombre=valor" del radio de la lista que elige.
 * @property {string} [icono]            El símbolo de su teja (una plantilla de reserva).
 */

/**
 * Hasta `max` fuentes que empiezan como lo escrito: primero las que empiezan
 * por ahí, después las que tienen una palabra que empieza por ahí; a igual
 * puesto, en el orden en que llegaron. Un nombre repetido cuenta una vez (el
 * primero que llega). Lo que ya está escrito entero no se sugiere, salvo que
 * elija una opción de la lista.
 * @param {string} texto
 * @param {FuenteNombre[]} fuentes
 * @param {number} [max]
 * @returns {FuenteNombre[]}
 */
export function sugerirNombres(texto, fuentes, max = MAX_SUGERENCIAS) {
  const q = normalizarAlias(texto);
  if (!q || !Array.isArray(fuentes)) return [];
  const vistos = new Set();
  const halladas = [];
  fuentes.forEach((fuente, i) => {
    const n = normalizarAlias(fuente?.n);
    if (!n || vistos.has(n)) return;
    vistos.add(n);
    if (n === q && !fuente.elige) return;
    let puesto = Infinity;
    for (const clave of [n, ...(fuente.a ?? []).map(normalizarAlias)]) {
      if (clave.startsWith(q)) puesto = 0;
      else if (puesto > 1 && clave.includes(` ${q}`)) puesto = 1;
    }
    if (puesto < Infinity) halladas.push({ fuente, puesto, i });
  });
  return halladas.sort((x, y) => x.puesto - y.puesto || x.i - y.i).slice(0, max).map(h => h.fuente);
}

/**
 * Lo que se sugiere mientras se escribe: lo escrito entero y, si nada
 * empieza así, la última palabra ("CDT Banc" sugiere "Bancolombia", que
 * completa "CDT Bancolombia"). Una sugerencia de la última palabra solo
 * completa: no elige una opción de la lista, y no vuelve a ofrecer un nombre
 * con el que el texto ya termina ("Juan Diego" no sugiere "Juan Diego" por
 * "Diego").
 * @param {string} texto
 * @param {FuenteNombre[]} fuentes
 * @param {number} [max]
 * @returns {{ sugeridas: FuenteNombre[], desde: number }} `desde`: dónde empieza lo que se reemplaza.
 */
export function sugerirAlEscribir(texto, fuentes, max = MAX_SUGERENCIAS) {
  const t = String(texto ?? '');
  const enteras = sugerirNombres(t, fuentes, max);
  if (enteras.length) return { sugeridas: enteras, desde: 0 };
  const desde = t.search(/(?<=\s)\S+$/);
  if (desde <= 0) return { sugeridas: [], desde: 0 };
  const escrito = normalizarAlias(t);
  const soloCompletan = (Array.isArray(fuentes) ? fuentes : [])
    .filter(s => {
      const n = normalizarAlias(s?.n);
      return n && escrito !== n && !escrito.endsWith(` ${n}`);
    })
    .map(({ elige: _elige, ...resto }) => resto);
  return { sugeridas: sugerirNombres(t.slice(desde), soloCompletan, max), desde };
}

/**
 * Las personas que ya están en Finko: a quién le debes (Deudas) y a quién le
 * prestaste (Me deben), sin repetir.
 * @param {Array<{ tipo?: string, descripcion?: string }>} [compromisos]
 * @param {Array<{ persona?: string }>} [personales]
 * @returns {string[]}
 */
export function personasEnFinko(compromisos = [], personales = []) {
  return _unicos([
    ...(compromisos ?? []).filter(c => c?.tipo === 'deuda-personal').map(c => c.descripcion),
    ...(personales ?? []).map(p => p?.persona),
  ]);
}

/**
 * Las entidades de Mis cuentas (sin el efectivo ni "Otro").
 * @param {Array<{ banco?: string }>} [cuentas]
 * @returns {string[]}
 */
export function entidadesEnFinko(cuentas = []) {
  return _unicos((cuentas ?? []).map(c => c?.banco).filter(b => b !== 'Efectivo' && b !== 'Otro'));
}

/**
 * Las personas como fuentes ("ya está en Finko").
 * @param {Parameters<typeof personasEnFinko>[0]} compromisos
 * @param {Parameters<typeof personasEnFinko>[1]} personales
 * @returns {FuenteNombre[]}
 */
export function fuentesPersonas(compromisos, personales) {
  return personasEnFinko(compromisos, personales).map(n => ({ n, nota: NOTA_FINKO, clase: 'persona' }));
}

/**
 * Las entidades de la lista de Finko como fuentes ("en la lista"): primero
 * las de Mis cuentas, después las demás, sin el efectivo ni "Otro". `elige`
 * dice qué radio marca una entidad que el formulario tiene como teja.
 * @param {Array<{ id: string }>} lista Las entidades (`BANCOS_CO`).
 * @param {{ cuentas?: Array<{ banco?: string }>, alias?: Record<string, string>, elige?: (id: string) => string|undefined }} [opciones]
 * @returns {FuenteNombre[]}
 */
export function fuentesEntidades(lista, { cuentas = [], alias = {}, elige = () => undefined } = {}) {
  const ids = (lista ?? []).map(b => b?.id).filter(id => id && id !== 'Efectivo' && id !== 'Otro');
  const orden = [...new Set([...entidadesEnFinko(cuentas).filter(id => ids.includes(id)), ...ids])];
  return orden.map((id) => {
    const fuente = { n: id, nota: NOTA_LISTA, clase: 'entidad' };
    if (alias[id] && alias[id] !== id) fuente.a = [alias[id]];
    const opcion = elige(id);
    if (opcion) fuente.elige = opcion;
    return fuente;
  });
}

/**
 * Las fuentes de un campo, para su contenedor: ` data-sugiere="…"`, o '' si
 * no hay ninguna.
 * @param {FuenteNombre[]} fuentes
 * @returns {string}
 */
export function atributoSugerencias(fuentes) {
  return fuentes?.length ? ` data-sugiere="${esc(JSON.stringify(fuentes))}"` : '';
}

/** Lee las fuentes que dejó el dominio; [] si no hay o no se entienden. */
export function leerSugerencias(el) {
  const crudo = el?.dataset?.sugiere;
  if (!crudo) return [];
  try {
    const fuentes = JSON.parse(crudo);
    return Array.isArray(fuentes) ? fuentes : [];
  } catch {
    return [];
  }
}

function _unicos(nombres) {
  const vistos = new Set();
  const salen = [];
  for (const crudo of nombres) {
    const t = String(crudo ?? '').trim().replace(/\s+/g, ' ');
    const k = normalizarAlias(t);
    if (!k || vistos.has(k)) continue;
    vistos.add(k);
    salen.push(t);
  }
  return salen;
}
