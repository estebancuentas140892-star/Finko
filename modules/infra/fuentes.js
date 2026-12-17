/**
 * fuentes.js - la única puerta de Finko hacia datos externos (INT.1,
 * ADR 223).
 *
 * Ningún dominio ni pantalla llama a una API por su cuenta: piden a esta
 * capa con el nombre lógico de la fuente (`tasas`) y la capa decide si sale
 * a la red. Así una fuente se cambia por otra tocando el registro y el
 * adaptador que lee su respuesta, no cada módulo que la usa.
 *
 * Recorrido de cada pedido, en orden:
 *   1. La persona apagó los servicios externos (`S.config.serviciosExternos`
 *      en `false`): no sale nada.
 *   2. La fuente está apagada en el registro (`activa: false`): no sale nada.
 *   3. Sin conexión: no se intenta.
 *   4. En pausa tras `fallosParaPausar` fallos seguidos: no se intenta.
 *   5. Llegó al tope de pedidos de la sesión: no se intenta.
 *   6. Un pedido igual en curso se comparte en vez de repetirse.
 *   7. Tiempo límite; una respuesta 5xx, sin JSON o que el dominio no valida
 *      cuenta como fallo. Un 4xx no: es la pregunta, no la fuente.
 * Cualquier "no" devuelve `null` y el dominio sigue con lo que tenía
 * guardado: una fuente caída nunca impide usar Finko.
 *
 * Los contadores viven en memoria (por sesión y por dispositivo): no se
 * guardan ni viajan con la nube. Lo que evita consultar entre sesiones es la
 * caché de cada dominio (por ejemplo, la tasa con su `consultada`).
 */

import { S } from '../core/state.js';

/**
 * El registro de fuentes externas. Cada una con su URL y sus límites.
 * `maxPorSesion` alcanza de sobra para un uso normal (una consulta por
 * moneda al abrir) y corta un error que repita pedidos sin fin.
 */
export const FUENTES = Object.freeze({
  tasas: Object.freeze({
    nombre: 'Frankfurter',
    url: 'https://api.frankfurter.dev/v2',
    activa: true,
    esperaMs: 6000,
    maxPorSesion: 60,
    fallosParaPausar: 3,
    pausaMs: 30 * 60_000,
  }),
  // IND.2b (ADR 225): datos abiertos del Estado (Socrata, sin clave, CORS
  // abierto). Hoy, la certificación del interés bancario corriente de la
  // Superfinanciera, de la que sale la tasa de usura.
  datos: Object.freeze({
    nombre: 'datos.gov.co',
    url: 'https://www.datos.gov.co/resource',
    activa: true,
    esperaMs: 8000,
    maxPorSesion: 10,
    fallosParaPausar: 3,
    pausaMs: 30 * 60_000,
  }),
});

/** @typedef {{ pedidos: number, fallosSeguidos: number, pausadaHasta: number, ultimoOk: number, enCurso: Map<string, Promise<unknown>> }} EstadoFuente */

/** @type {Map<string, EstadoFuente>} */
const _estado = new Map();

function _de(id) {
  if (!_estado.has(id)) _estado.set(id, { pedidos: 0, fallosSeguidos: 0, pausadaHasta: 0, ultimoOk: 0, enCurso: new Map() });
  return /** @type {EstadoFuente} */ (_estado.get(id));
}

/**
 * ¿La persona deja que Finko consulte servicios externos? Encendido salvo
 * que lo haya apagado en Configuración.
 * @returns {boolean}
 */
export function serviciosExternosActivos() {
  return S.config?.serviciosExternos !== false;
}

/**
 * Por qué no se consultaría esta fuente ahora, o `null` si se puede.
 * @param {string} id
 * @param {number} [ahora] ms
 * @returns {null|'apagado-por-ti'|'desconocida'|'apagada'|'sin-conexion'|'en-pausa'|'tope'}
 */
export function motivoParaNoConsultar(id, ahora = Date.now()) {
  if (!serviciosExternosActivos()) return 'apagado-por-ti';
  const fuente = FUENTES[id];
  if (!fuente) return 'desconocida';
  if (!fuente.activa) return 'apagada';
  if (globalThis.navigator?.onLine === false) return 'sin-conexion';
  const e = _de(id);
  if (e.pausadaHasta > ahora) return 'en-pausa';
  if (e.pedidos >= fuente.maxPorSesion) return 'tope';
  return null;
}

/**
 * ¿Se puede consultar esta fuente ahora?
 * @param {string} id
 * @param {number} [ahora] ms
 * @returns {boolean}
 */
export function puedeConsultar(id, ahora = Date.now()) {
  return motivoParaNoConsultar(id, ahora) === null;
}

function _fallo(id, fuente, ahora) {
  const e = _de(id);
  e.fallosSeguidos += 1;
  if (e.fallosSeguidos >= fuente.fallosParaPausar) {
    e.pausadaHasta = ahora + fuente.pausaMs;
    e.fallosSeguidos = 0;
  }
}

async function _pedir(id, fuente, ruta, fetchFn, validar, ahora) {
  const e = _de(id);
  e.pedidos += 1;
  const control = typeof globalThis.AbortController === 'function' ? new globalThis.AbortController() : null;
  const reloj = control ? setTimeout(() => control.abort(), fuente.esperaMs) : 0;
  try {
    const r = await fetchFn(`${fuente.url}${ruta}`, control ? { signal: control.signal } : undefined);
    if (!r?.ok) {
      // 4xx: la pregunta no tiene respuesta (una moneda sin tasa directa),
      // la fuente está bien. 5xx o sin estado: la fuente falló.
      const status = Number(r?.status);
      if (!(status >= 400 && status < 500)) _fallo(id, fuente, ahora);
      return null;
    }
    const json = await r.json();
    if (!validar(json)) { _fallo(id, fuente, ahora); return null; }
    e.fallosSeguidos = 0;
    e.ultimoOk = ahora;
    return json;
  } catch {
    _fallo(id, fuente, ahora);
    return null;
  } finally {
    if (reloj) clearTimeout(reloj);
  }
}

/**
 * Pide `ruta` a la fuente `id` pasando por todas las protecciones. Devuelve
 * el JSON validado, o `null` si no se consultó o la respuesta no sirve.
 *
 * @param {string} id nombre lógico de la fuente (`tasas`).
 * @param {string} ruta lo que va después de la URL base (`/rates?base=USD`).
 * @param {{ fetchFn?: Function, validar?: (json: unknown) => boolean, ahora?: number }} [opciones]
 * @returns {Promise<unknown|null>}
 */
export async function pedirFuente(id, ruta, { fetchFn = globalThis.fetch, validar = () => true, ahora = Date.now() } = {}) {
  if (typeof fetchFn !== 'function' || motivoParaNoConsultar(id, ahora) !== null) return null;
  const fuente = FUENTES[id];
  const e = _de(id);
  const enCurso = e.enCurso.get(ruta);
  if (enCurso) return enCurso;
  const promesa = _pedir(id, fuente, ruta, fetchFn, validar, ahora)
    .finally(() => { e.enCurso.delete(ruta); });
  e.enCurso.set(ruta, promesa);
  return promesa;
}

/**
 * Cómo va una fuente en esta sesión, para mostrarlo o para las pruebas.
 * @param {string} id
 * @returns {{ pedidos: number, fallosSeguidos: number, pausadaHasta: number, ultimoOk: number }}
 */
export function estadoFuente(id) {
  const { pedidos, fallosSeguidos, pausadaHasta, ultimoOk } = _de(id);
  return { pedidos, fallosSeguidos, pausadaHasta, ultimoOk };
}

/** Vuelve a cero los contadores de todas las fuentes (pruebas). */
export function reiniciarFuentes() {
  _estado.clear();
}
