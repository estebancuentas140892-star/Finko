/**
 * cotizaciones.js - las tasas de cambio a pesos, en un solo lugar (MON.1,
 * ADR 222).
 *
 * Fuente: Frankfurter (api.frankfurter.dev, sin clave ni cuota). El dólar
 * sale de la TRM del Banco de la República (proveedor BANREP); las demás
 * monedas, de la tasa de referencia que Frankfurter da hacia COP. Si una
 * moneda no tiene tasa directa, se pasa por el dólar cuando las dos tasas son
 * de fechas compatibles, y queda marcado (`indirecta`).
 *
 * Qué se guarda: `S.config.cotizaciones` (viaja con `config`):
 *   tasas:    { USD: { tasa, fecha, consultada, fuente, indirecta } }
 *   catalogo: { codigos: string[], consultado }
 * `tasa` son pesos por unidad, sin redondear. `fecha` es la de la tasa (la
 * que publicó la fuente); `consultada`, cuándo se pidió.
 *
 * Offline-first: nada se bloquea sin red. Se usa la última tasa válida con su
 * fecha; una consulta que falla no toca lo guardado y nunca se guarda una
 * tasa en cero. Una moneda se consulta a lo sumo cada `HORAS_ENTRE_CONSULTAS`
 * y solo las que usa algún fijo (o la que se acaba de elegir). A la fuente
 * solo le llegan códigos de moneda: ningún monto ni dato tuyo.
 */

import { S } from '../core/state.js';
import { save } from '../core/storage.js';
import { MONEDA_BASE, esCodigoMoneda } from './monedas.js';
import { fechaLegible, hoy } from './utils.js';

export const URL_COTIZACIONES = 'https://api.frankfurter.dev/v2';

/** Una moneda no se vuelve a pedir antes de esto. */
export const HORAS_ENTRE_CONSULTAS = 12;

/** Una tasa más vieja que esto se avisa como desactualizada (fines de semana y festivos caben). */
export const DIAS_DESACTUALIZADA = 4;

/** Dos tasas de un cruce indirecto valen juntas si sus fechas se separan a lo sumo esto. */
export const DIAS_CRUCE_COMPATIBLE = 3;

/** El catálogo de monedas se refresca a lo sumo cada semana. */
const DIAS_CATALOGO = 7;

const ESPERA_MS = 6000;
const _RX_FECHA = /^\d{4}-\d{2}-\d{2}$/;

// ── PURAS ────────────────────────────────────────────────────────

/**
 * ¿Sirve esta cotización? Tasa positiva y finita, y fecha legible.
 * @param {object|null|undefined} c
 * @returns {boolean}
 */
export function cotizacionValida(c) {
  return Boolean(c) && Number.isFinite(Number(c.tasa)) && Number(c.tasa) > 0 && _RX_FECHA.test(String(c.fecha ?? ''));
}

/** Días entre dos fechas `YYYY-MM-DD` (b menos a). */
export function diasEntre(a, b) {
  return Math.round((Date.parse(`${b}T12:00:00Z`) - Date.parse(`${a}T12:00:00Z`)) / 86_400_000);
}

/**
 * 'sin-tasa', 'reciente' o 'desactualizada'.
 * @param {object|null} c
 * @param {string} [hoyISO]
 * @returns {'sin-tasa'|'reciente'|'desactualizada'}
 */
export function estadoCotizacion(c, hoyISO = hoy()) {
  if (!cotizacionValida(c)) return 'sin-tasa';
  return diasEntre(c.fecha, hoyISO) > DIAS_DESACTUALIZADA ? 'desactualizada' : 'reciente';
}

/**
 * ¿Toca pedirla otra vez? Sin cotización, o pedida hace más de
 * `HORAS_ENTRE_CONSULTAS`. La escrita por la persona también se renueva.
 * @param {object|null} c
 * @param {number} [ahora] ms
 * @returns {boolean}
 */
export function debeConsultarse(c, ahora = Date.now()) {
  if (!cotizacionValida(c)) return true;
  const antes = Date.parse(c.consultada ?? '');
  return !Number.isFinite(antes) || ahora - antes > HORAS_ENTRE_CONSULTAS * 3_600_000;
}

/**
 * De dónde viene, en palabras: "TRM del 16 de dic", "Tasa del 12 de dic",
 * "Tasa del 12 de dic, por el dólar" o "Tasa que escribiste el 12 de dic".
 * @param {object|null} c
 * @returns {string}
 */
export function textoCotizacion(c) {
  if (!cotizacionValida(c)) return '';
  const fecha = fechaLegible(c.fecha);
  if (c.fuente === 'usuario') return `Tasa que escribiste el ${fecha}`;
  const base = c.fuente === 'BANREP' ? `TRM del ${fecha}` : `Tasa del ${fecha}`;
  return c.indirecta ? `${base}, por el dólar` : base;
}

/**
 * La tasa a pesos de una respuesta de `/rates`: la fila con `quote` igual
 * al destino. `null` si no viene o no es válida.
 * @param {unknown} respuesta
 * @param {string} base
 * @param {string} [destino]
 * @returns {{ tasa: number, fecha: string }|null}
 */
export function leerTasaDeRespuesta(respuesta, base, destino = MONEDA_BASE) {
  if (!Array.isArray(respuesta)) return null;
  const fila = respuesta.find(r => r?.base === base && r?.quote === destino);
  const c = fila ? { tasa: Number(fila.rate), fecha: String(fila.date ?? '') } : null;
  return cotizacionValida(c) ? c : null;
}

/**
 * Los códigos de monedas vigentes de `/currencies`: solo monedas (no
 * criptomonedas), que el navegador conoce y con datos del último mes.
 * @param {unknown} respuesta
 * @param {string} hoyISO
 * @returns {string[]}
 */
export function codigosDeCatalogo(respuesta, hoyISO) {
  if (!Array.isArray(respuesta)) return [];
  return respuesta
    .filter(m => m?.type === 'currency' && esCodigoMoneda(m.iso_code)
      && (!m.end_date || diasEntre(m.end_date, hoyISO) <= 30))
    .map(m => m.iso_code)
    .sort();
}

// ── CON RED ──────────────────────────────────────────────────────

async function _pedir(ruta, fetchFn) {
  const control = typeof globalThis.AbortController === 'function' ? new globalThis.AbortController() : null;
  const reloj = control ? setTimeout(() => control.abort(), ESPERA_MS) : 0;
  try {
    const r = await fetchFn(`${URL_COTIZACIONES}${ruta}`, control ? { signal: control.signal } : undefined);
    if (!r?.ok) return null;
    return await r.json();
  } catch {
    return null;
  } finally {
    if (reloj) clearTimeout(reloj);
  }
}

/**
 * Pide la tasa de una moneda a pesos. El dólar, de la TRM (BANREP) y, si no
 * llega, de la referencia de Frankfurter. Sin tasa directa, cruza por el
 * dólar con fechas compatibles. `null` si no hay una tasa confiable.
 *
 * @param {string} codigo
 * @param {{ fetchFn?: Function, ahora?: number }} [opciones]
 * @returns {Promise<object|null>} la cotización, sin guardar.
 */
export async function consultarTasa(codigo, { fetchFn = globalThis.fetch, ahora = Date.now() } = {}) {
  const c = String(codigo).toUpperCase();
  if (!esCodigoMoneda(c) || c === MONEDA_BASE || typeof fetchFn !== 'function') return null;
  const consultada = new Date(ahora).toISOString();
  const directa = async (base, proveedor = '') => leerTasaDeRespuesta(
    await _pedir(`/rates?base=${base}&quotes=${MONEDA_BASE}${proveedor ? `&providers=${proveedor}` : ''}`, fetchFn), base);

  if (c === 'USD') {
    const trm = await directa('USD', 'BANREP');
    if (trm) return { ...trm, consultada, fuente: 'BANREP', indirecta: false };
  }
  const d = await directa(c);
  if (d) return { ...d, consultada, fuente: 'frankfurter', indirecta: false };
  if (c === 'USD') return null;

  // Sin tasa directa: por el dólar, si las dos fechas casan.
  const aUsd = leerTasaDeRespuesta(await _pedir(`/rates?base=${c}&quotes=USD`, fetchFn), c, 'USD');
  if (!aUsd) return null;
  const usd = await consultarTasa('USD', { fetchFn, ahora });
  if (!usd || Math.abs(diasEntre(aUsd.fecha, usd.fecha)) > DIAS_CRUCE_COMPATIBLE) return null;
  return {
    tasa: aUsd.tasa * usd.tasa,
    fecha: aUsd.fecha < usd.fecha ? aUsd.fecha : usd.fecha,
    consultada,
    fuente: 'frankfurter',
    indirecta: true,
  };
}

// ── LO GUARDADO ──────────────────────────────────────────────────

function _registro() {
  if (!S.config) S.config = {};
  const r = S.config.cotizaciones;
  if (!r || typeof r !== 'object') S.config.cotizaciones = { tasas: {}, catalogo: null };
  if (!S.config.cotizaciones.tasas) S.config.cotizaciones.tasas = {};
  return S.config.cotizaciones;
}

/**
 * La última cotización guardada de una moneda, o `null`.
 * @param {string} codigo
 * @returns {object|null}
 */
export function cotizacionDe(codigo) {
  const c = S.config?.cotizaciones?.tasas?.[String(codigo).toUpperCase()];
  return cotizacionValida(c) ? c : null;
}

/**
 * Guarda una cotización si es válida. Una inválida (o en cero) no reemplaza
 * nada: devuelve `false`.
 * @param {string} codigo
 * @param {object} c
 * @returns {boolean}
 */
export function guardarCotizacion(codigo, c) {
  if (!cotizacionValida(c)) return false;
  _registro().tasas[String(codigo).toUpperCase()] = {
    tasa: Number(c.tasa), fecha: c.fecha, consultada: c.consultada ?? new Date().toISOString(),
    fuente: c.fuente ?? 'frankfurter', indirecta: c.indirecta === true,
  };
  save();
  return true;
}

/**
 * La tasa que escribió la persona (sin red, o porque su banco cobra otra):
 * queda como la última de esa moneda, con fecha de hoy y fuente "usuario".
 * @param {string} codigo
 * @param {number} tasa
 * @returns {boolean}
 */
export function guardarTasaEscrita(codigo, tasa) {
  return guardarCotizacion(codigo, { tasa, fecha: hoy(), consultada: new Date().toISOString(), fuente: 'usuario', indirecta: false });
}

/**
 * Pone al día las monedas pedidas que lo necesiten, una consulta por moneda
 * y todas a la vez. Sin red o con error, lo guardado queda como estaba.
 *
 * @param {string[]} codigos
 * @param {{ fetchFn?: Function, ahora?: number, forzar?: boolean }} [opciones]
 * @returns {Promise<{ actualizadas: string[], fallidas: string[] }>}
 */
export async function actualizarCotizaciones(codigos, { fetchFn = globalThis.fetch, ahora = Date.now(), forzar = false } = {}) {
  const pedir = [...new Set(codigos.map(c => String(c).toUpperCase()))]
    .filter(c => esCodigoMoneda(c) && c !== MONEDA_BASE && (forzar || debeConsultarse(cotizacionDe(c), ahora)));
  const resultado = { actualizadas: [], fallidas: [] };
  if (pedir.length === 0) return resultado;
  if (globalThis.navigator?.onLine === false) return { actualizadas: [], fallidas: pedir };
  const tasas = await Promise.all(pedir.map(c => consultarTasa(c, { fetchFn, ahora })));
  pedir.forEach((c, i) => {
    if (tasas[i] && guardarCotizacion(c, tasas[i])) resultado.actualizadas.push(c);
    else resultado.fallidas.push(c);
  });
  return resultado;
}

/**
 * Los códigos del catálogo guardado (vacío si nunca se pidió).
 * @returns {string[]}
 */
export function codigosGuardados() {
  const codigos = S.config?.cotizaciones?.catalogo?.codigos;
  return Array.isArray(codigos) ? codigos : [];
}

/**
 * Refresca el catálogo de monedas si tiene más de una semana. Sin red, se
 * queda el que había (o las frecuentes de `monedas.js`).
 * @param {{ fetchFn?: Function, ahora?: number }} [opciones]
 * @returns {Promise<boolean>} si cambió.
 */
export async function actualizarCatalogo({ fetchFn = globalThis.fetch, ahora = Date.now() } = {}) {
  const previo = S.config?.cotizaciones?.catalogo;
  const hoyISO = new Date(ahora).toISOString().slice(0, 10);
  if (previo?.consultado && diasEntre(previo.consultado.slice(0, 10), hoyISO) < DIAS_CATALOGO) return false;
  if (globalThis.navigator?.onLine === false || typeof fetchFn !== 'function') return false;
  const codigos = codigosDeCatalogo(await _pedir('/currencies', fetchFn), hoyISO);
  if (codigos.length === 0) return false;
  _registro().catalogo = { codigos, consultado: new Date(ahora).toISOString() };
  save();
  return true;
}
