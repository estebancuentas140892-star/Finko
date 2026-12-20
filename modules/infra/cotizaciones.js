/**
 * cotizaciones.js - las tasas de cambio a pesos, en un solo lugar (MON.1,
 * ADR 222).
 *
 * Fuente: el dólar sale de la TRM oficial que certifica la Superintendencia
 * Financiera, en datos.gov.co (conjunto `32sa-8pi3`, con su vigencia: la del
 * viernes rige sábado, domingo y lunes). Si no llega, de Frankfurter
 * (api.frankfurter.dev, sin clave ni cuota): la TRM del Banco de la
 * República (proveedor BANREP), que no trae la de fin de semana, o su
 * referencia. Las demás
 * monedas, de la tasa de referencia que Frankfurter da hacia COP. Si una
 * moneda no tiene tasa directa, se pasa por el dólar cuando las dos tasas son
 * de fechas compatibles, y queda marcado (`indirecta`).
 *
 * Qué se guarda: `S.config.cotizaciones` (viaja con `config`):
 *   tasas:     { USD: { tasa, fecha, hasta?, consultada, fuente, indirecta } }
 *   catalogo:  { codigos: string[], consultado }
 *   historial: { USD: [[fecha, tasa, fuente, indirecta 0|1], ...] } (INT.2)
 * `tasa` son pesos por unidad, sin redondear. `fecha` es la de la tasa (la
 * que publicó la fuente, o desde cuándo rige); `hasta`, solo en la TRM de
 * datos.gov.co, hasta cuándo rige; `consultada`, cuándo se pidió. El historial guarda
 * las tasas de referencia que llegaron (no las escritas a mano), una por
 * fecha y las últimas `HISTORIAL_MAX`, para usar la tasa de un día pasado sin
 * volver a la red.
 *
 * Offline-first: nada se bloquea sin red. Se usa la última tasa válida con su
 * fecha; una consulta que falla no toca lo guardado y nunca se guarda una
 * tasa en cero. Una moneda se consulta a lo sumo cada `HORAS_ENTRE_CONSULTAS`
 * (y no se consulta si ya se tiene la tasa de hoy), y solo las que usa algún
 * fijo (o la que se acaba de elegir). A la fuente solo le llegan códigos de
 * moneda: ningún monto ni dato tuyo.
 *
 * La red pasa por `infra/fuentes.js` (INT.1, ADR 223): el interruptor de la
 * persona, el tope de pedidos, la pausa tras fallos y el tiempo límite viven
 * allá. Este módulo solo sabe leer la respuesta de Frankfurter.
 */

import { S } from '../core/state.js';
import { save } from '../core/storage.js';
import { MONEDA_BASE, esCodigoMoneda } from './monedas.js';
import { fechaLegible, hoy } from './utils.js';
import { FUENTES, pedirFuente, puedeConsultar } from './fuentes.js';

export const URL_COTIZACIONES = FUENTES.tasas.url;

/** El conjunto de la Superfinanciera en datos.gov.co: "Tasa de Cambio Representativa del Mercado (TRM)". */
const CONJUNTO_TRM = '32sa-8pi3';

/** Una moneda no se vuelve a pedir antes de esto. */
export const HORAS_ENTRE_CONSULTAS = 12;

/** Una tasa más vieja que esto se avisa como desactualizada (fines de semana y festivos caben). */
export const DIAS_DESACTUALIZADA = 4;

/** Dos tasas de un cruce indirecto valen juntas si sus fechas se separan a lo sumo esto. */
export const DIAS_CRUCE_COMPATIBLE = 3;

/** El catálogo de monedas se refresca a lo sumo cada semana. */
const DIAS_CATALOGO = 7;

/** Tasas de referencia que se conservan por moneda (unos cuatro meses de días hábiles). */
export const HISTORIAL_MAX = 90;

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

/** 'YYYY-MM-DD' del día local de un instante en ms. */
function _diaLocal(ms) {
  const d = new Date(ms);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/**
 * ¿Toca pedirla otra vez? Sin cotización, o pedida hace más de
 * `HORAS_ENTRE_CONSULTAS`. La escrita por la persona también se renueva.
 * Una tasa de referencia que ya es la de hoy (o de mañana: la TRM se publica
 * el día hábil anterior), o cuya vigencia cubre hoy, no se vuelve a pedir:
 * no hay una más nueva (INT.2).
 * @param {object|null} c
 * @param {number} [ahora] ms
 * @returns {boolean}
 */
export function debeConsultarse(c, ahora = Date.now()) {
  if (!cotizacionValida(c)) return true;
  const dia = _diaLocal(ahora);
  if (c.fuente !== 'usuario' && (c.fecha >= dia || (_RX_FECHA.test(String(c.hasta ?? '')) && c.hasta >= dia))) return false;
  const antes = Date.parse(c.consultada ?? '');
  return !Number.isFinite(antes) || ahora - antes > HORAS_ENTRE_CONSULTAS * 3_600_000;
}

/**
 * De dónde viene, en palabras: "TRM del 16 de dic", "TRM del 19 de dic al
 * 21 de dic" (la del fin de semana), "Tasa del 12 de dic",
 * "Tasa del 12 de dic, por el dólar" o "Tasa que escribiste el 12 de dic".
 * @param {object|null} c
 * @returns {string}
 */
export function textoCotizacion(c) {
  if (!cotizacionValida(c)) return '';
  const fecha = fechaLegible(c.fecha);
  if (c.fuente === 'usuario') return `Tasa que escribiste el ${fecha}`;
  const hasta = _RX_FECHA.test(String(c.hasta ?? '')) && c.hasta > c.fecha ? ` al ${fechaLegible(c.hasta)}` : '';
  const base = c.fuente === 'BANREP' ? `TRM del ${fecha}${hasta}` : `Tasa del ${fecha}`;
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

/**
 * La TRM vigente de una respuesta de datos.gov.co (conjunto `32sa-8pi3`):
 * la primera fila, con su vigencia. `null` si no sirve.
 * @param {unknown} respuesta
 * @returns {{ tasa: number, fecha: string, hasta: string }|null}
 */
export function leerTrmDeDatos(respuesta) {
  const fila = Array.isArray(respuesta) ? respuesta[0] : null;
  if (!fila || (fila.unidad && fila.unidad !== MONEDA_BASE)) return null;
  const c = { tasa: Number(fila.valor), fecha: String(fila.vigenciadesde ?? '').slice(0, 10), hasta: String(fila.vigenciahasta ?? '').slice(0, 10) };
  if (!_RX_FECHA.test(c.hasta) || c.hasta < c.fecha) c.hasta = c.fecha;
  return cotizacionValida(c) ? c : null;
}

// ── CON RED ──────────────────────────────────────────────────────

/** Lo que llega de Frankfurter sirve si es una lista (de tasas o de monedas). */
const _esLista = (json) => Array.isArray(json);

/** Un pedido a la fuente de tasas, con las protecciones de `infra/fuentes.js`. */
function _pedir(ruta, fetchFn, ahora) {
  return pedirFuente('tasas', ruta, { fetchFn, validar: _esLista, ahora });
}

/** La TRM que rige hoy (la de mañana ya puede estar publicada: no se toma). */
function _rutaTrm(ahora) {
  const limite = encodeURIComponent(`vigenciadesde <= '${_diaLocal(ahora)}T00:00:00'`);
  return `/${CONJUNTO_TRM}.json?$where=${limite}&$order=vigenciadesde%20DESC&$limit=1`;
}

/**
 * Pide la tasa de una moneda a pesos. El dólar, de la TRM vigente hoy en
 * datos.gov.co; si no llega, de la TRM (BANREP) o la referencia de
 * Frankfurter. Sin tasa directa, cruza por el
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
    await _pedir(`/rates?base=${base}&quotes=${MONEDA_BASE}${proveedor ? `&providers=${proveedor}` : ''}`, fetchFn, ahora), base);

  if (c === 'USD') {
    const vigente = leerTrmDeDatos(await pedirFuente('datos', _rutaTrm(ahora), { fetchFn, validar: _esLista, ahora }));
    if (vigente) return { ...vigente, consultada, fuente: 'BANREP', indirecta: false };
    const trm = await directa('USD', 'BANREP');
    if (trm) return { ...trm, consultada, fuente: 'BANREP', indirecta: false };
  }
  const d = await directa(c);
  if (d) return { ...d, consultada, fuente: 'frankfurter', indirecta: false };
  if (c === 'USD') return null;

  // Sin tasa directa: por el dólar, si las dos fechas casan.
  const aUsd = leerTasaDeRespuesta(await _pedir(`/rates?base=${c}&quotes=USD`, fetchFn, ahora), c, 'USD');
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
 * INT.2: anota una tasa de referencia en el historial de su moneda. Una por
 * fecha (la nueva reemplaza a la de la misma fecha), en orden y con las
 * últimas `HISTORIAL_MAX`. Las escritas por la persona no entran: son lo que
 * cobró su banco, no la referencia del día.
 */
function _anotarEnHistorial(codigo, c) {
  if (c.fuente === 'usuario') return;
  const reg = _registro();
  if (!reg.historial || typeof reg.historial !== 'object') reg.historial = {};
  const previa = Array.isArray(reg.historial[codigo]) ? reg.historial[codigo] : [];
  const lista = previa.filter(e => Array.isArray(e) && e[0] !== c.fecha);
  lista.push([c.fecha, Number(c.tasa), c.fuente ?? 'frankfurter', c.indirecta === true ? 1 : 0]);
  lista.sort((a, b) => String(a[0]).localeCompare(String(b[0])));
  reg.historial[codigo] = lista.slice(-HISTORIAL_MAX);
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
  const m = String(codigo).toUpperCase();
  const guardada = {
    tasa: Number(c.tasa), fecha: c.fecha, consultada: c.consultada ?? new Date().toISOString(),
    fuente: c.fuente ?? 'frankfurter', indirecta: c.indirecta === true,
  };
  if (_RX_FECHA.test(String(c.hasta ?? '')) && c.hasta > c.fecha) guardada.hasta = c.hasta;
  _registro().tasas[m] = guardada;
  _anotarEnHistorial(m, guardada);
  save();
  return true;
}

/**
 * INT.2: las tasas de referencia guardadas de una moneda, de la más vieja a
 * la más nueva.
 * @param {string} codigo
 * @returns {{ tasa: number, fecha: string, fuente: string, indirecta: boolean }[]}
 */
export function historialDe(codigo) {
  const lista = S.config?.cotizaciones?.historial?.[String(codigo).toUpperCase()];
  if (!Array.isArray(lista)) return [];
  return lista
    .map(e => (Array.isArray(e) ? { fecha: String(e[0] ?? ''), tasa: Number(e[1]), fuente: String(e[2] ?? 'frankfurter'), indirecta: e[3] === 1 } : null))
    .filter(cotizacionValida);
}

/**
 * INT.2: la tasa de referencia de un día pasado, del historial y sin red: la
 * del último día publicado hasta esa fecha, si no tiene más de
 * `DIAS_DESACTUALIZADA` días (un fin de semana o un festivo caben). `null`
 * si el historial no la tiene: quien la pide sigue con la tasa que tenía.
 * @param {string} codigo
 * @param {string} fechaISO 'YYYY-MM-DD'
 * @returns {{ tasa: number, fecha: string, fuente: string, indirecta: boolean }|null}
 */
export function cotizacionEnFecha(codigo, fechaISO) {
  if (!_RX_FECHA.test(String(fechaISO ?? ''))) return null;
  const previas = historialDe(codigo).filter(c => c.fecha <= fechaISO);
  const c = previas[previas.length - 1];
  return c && diasEntre(c.fecha, fechaISO) <= DIAS_DESACTUALIZADA ? c : null;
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
  // Sin red, apagado por la persona o la fuente en pausa: lo guardado queda.
  if (!puedeConsultar('tasas', ahora)) return { actualizadas: [], fallidas: pedir };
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
  if (!puedeConsultar('tasas', ahora) || typeof fetchFn !== 'function') return false;
  const codigos = codigosDeCatalogo(await _pedir('/currencies', fetchFn, ahora), hoyISO);
  if (codigos.length === 0) return false;
  _registro().catalogo = { codigos, consultado: new Date(ahora).toISOString() };
  save();
  return true;
}
