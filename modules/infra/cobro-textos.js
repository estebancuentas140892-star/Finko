/**
 * infra/cobro-textos.js - un cobro en otra moneda, contado en pesos (ADR
 * 280): cuánto es hoy, cómo se dice y qué se guarda. Los pesos van en grande
 * ("Cerca de $35.000") y la otra moneda explica de dónde salen ("USD 10, con
 * el dólar a $3.500 de hoy"). Sin DOM.
 *
 * Las tasas son las de `cotizaciones.js`; las cuentas, de `monedas.js`.
 */

import { cotizacionDe, cotizacionEnFecha, cotizacionValida, debeConsultarse, estadoCotizacion } from './cotizaciones.js';
import { esCodigoMoneda, esFijoEnOtraMoneda, infoMoneda, pesosDe, textoEnMoneda, textoTasa } from './monedas.js';
import { diaCorto, f, formateadorFecha, hoy } from './utils.js';

/** @typedef {{ tasa: number, fecha: string, hasta?: string, fuente?: string, indirecta?: boolean }} Cotizacion */
/**
 * Un cobro en otra moneda y la tasa con que se pasa a pesos.
 * @typedef {{ moneda: string, montoOriginal: number, cot: Cotizacion|null, estimado?: boolean }} EnMoneda
 */

// ── CÓMO SE LLAMA ────────────────────────────────────────────────

/** Las que se nombran con una palabra; las demás, como las llama el navegador. */
const _CORTOS = { USD: 'dólar', EUR: 'euro', GBP: 'libra', BRL: 'real', PEN: 'sol' };

/** "dólar", "dólares" y "el": para hablar de una moneda. */
export function nombreDeMoneda(codigo) {
  const uno = _CORTOS[codigo] ?? infoMoneda(codigo).nombre.toLowerCase();
  if (!esCodigoMoneda(codigo)) return { uno: codigo, varios: codigo, el: 'el' };
  const plural = p => p + (/[aeiouáéó]$/.test(p) ? 's' : 'es');
  return { uno, varios: uno.split(' ').map(plural).join(' '), el: /a(?:\s|$)/.test(uno.split(' ')[0]) ? 'la' : 'el' };
}

const _elNombre = (codigo) => { const { el, uno } = nombreDeMoneda(codigo); return `${el} ${uno}`; };

// ── CUÁNTO ES ────────────────────────────────────────────────────

const _rige = (c, dia) => c.fecha >= dia || String(c.hasta ?? '') >= dia;

/**
 * La tasa con que se cuenta un cobro de ese día: la de hoy o, si fue antes y
 * se conoce, la de entonces.
 * @param {string} moneda
 * @param {string} [fecha] El día del cobro.
 * @returns {{ cot: Cotizacion|null, vieja: boolean }} `vieja`: hacía falta una más nueva y no llegó.
 */
export function valorDelDia(moneda, fecha = hoy()) {
  const deEseDia = fecha < hoy() ? cotizacionEnFecha(moneda, fecha) : null;
  if (deEseDia) return { cot: deEseDia, vieja: false };
  const cot = cotizacionDe(moneda);
  return { cot, vieja: Boolean(cot) && _faltaUnaNueva(cot) };
}

const _sinRed = () => typeof navigator !== 'undefined' && navigator.onLine === false;
const _faltaUnaNueva = c => !_rige(c, hoy()) && debeConsultarse(c) && (_sinRed() || estadoCotizacion(c) === 'desactualizada');

/** El cobro de un fijo en otra moneda, con la tasa de la que salen sus pesos; null si es en pesos. */
export function cobroDelFijo(c) {
  if (!esFijoEnOtraMoneda(c)) return null;
  const guardada = cotizacionDe(c.moneda);
  const suya = { tasa: c.tasaCambio, fecha: c.tasaFecha, fuente: c.tasaFuente, indirecta: c.tasaIndirecta };
  // La guardada es la misma, y sabe hasta cuándo rige.
  const cot = guardada && guardada.tasa === c.tasaCambio && guardada.fecha === c.tasaFecha ? guardada : cotizacionValida(suya) ? suya : null;
  return { moneda: c.moneda, montoOriginal: Number(c.montoOriginal), cot, vieja: Boolean(cot) && _faltaUnaNueva(cot) };
}

/** Los pesos de ese cobro, sin centavos: es un estimado. null si no hay tasa. */
export const pesosEstimados = ({ moneda, montoOriginal, cot }) => (moneda && cot ? Math.round(pesosDe(montoOriginal, cot.tasa)) : null);

/** Lejos de lo calculado: seguro se escribió mal. El impuesto y la comisión del banco no llegan a tanto. */
export const esMuyDistinto = (monto, estimado) => estimado > 0 && (monto > estimado * 1.5 || monto < estimado * 0.6);

// ── CÓMO SE DICE ─────────────────────────────────────────────────

const _fechaLarga = iso => formateadorFecha('es-CO', { day: 'numeric', month: 'long', ...(iso.slice(0, 4) === hoy().slice(0, 4) ? {} : { year: 'numeric' }) }).format(new Date(`${iso}T12:00:00`));

/** "$3.500". Las que valen pocos pesos, con decimales; en Avanzado, todas. */
const _tasa = (n, nivel) => (nivel === 'avanzado' || n < 100 ? textoTasa(n) : f(Math.round(n)));
const _esTrm = c => c?.fuente === 'BANREP';

/** "con el dólar a $3.500 de hoy" o, en Avanzado, "con la TRM de $3.500 del 22 de diciembre". */
export function conLaTasa(moneda, cot, nivel) {
  if (nivel === 'avanzado') return `${_esTrm(cot) ? 'con la TRM de' : `con ${_elNombre(moneda)} a`} ${_tasa(cot.tasa, nivel)} del ${_fechaLarga(_rige(cot, hoy()) && cot.fecha < hoy() ? hoy() : cot.fecha)}`;
  const dia = _rige(cot, hoy()) ? 'hoy' : diaCorto(cot.fecha, hoy()).toLowerCase();
  return `con ${_elNombre(moneda)} a ${_tasa(cot.tasa, nivel)} ${['hoy', 'ayer'].includes(dia) ? 'de' : 'del'} ${dia}`;
}

/** "Te cobraron el dólar a $3.640." */
export const aComoLoCobraron = ({ moneda, montoOriginal }, monto, nivel) => `Te cobraron ${_elNombre(moneda)} a ${_tasa(monto / montoOriginal, nivel)}.`;

/**
 * La línea que va debajo de los pesos.
 * @param {EnMoneda & { monto?: number|null, buscando?: boolean }} c
 * @param {string} nivel
 */
export function lineaDelCobro({ moneda, montoOriginal, cot, estimado, monto, buscando = false }, nivel) {
  const cuanto = textoEnMoneda(montoOriginal, moneda);
  if (monto > 0 && !estimado) return `${cuanto}. ${aComoLoCobraron({ moneda, montoOriginal }, monto, nivel)}`;
  if (cot) return `${cuanto}, ${conLaTasa(moneda, cot, nivel)}`;
  if (buscando) return `${cuanto}. Buscando a cómo está ${_elNombre(moneda)}.`;
  return `${cuanto}. ${_sinRed() ? 'Sin internet no sabemos' : 'No pudimos saber'} a cómo está ${_elNombre(moneda)}.`;
}

/** Se usó una tasa vieja: se dice. */
export const avisoDeTasaVieja = moneda => `${_sinRed() ? 'Sin internet.' : `No pudimos consultar ${_elNombre(moneda)}.`} Usamos el último valor que tenemos de${nombreDeMoneda(moneda).el === 'el' ? 'l' : ' la'} ${nombreDeMoneda(moneda).uno}.`;
export const avisoDeSinTasa = moneda => `Cuando ${_sinRed() ? 'vuelva el internet' : 'lo sepamos'}, lo calculamos con ${_elNombre(moneda)} de ese día.`;

/** En Avanzado, qué es la TRM. */
export const queEsLaTrm = (cot, nivel) => (nivel === 'avanzado' && _esTrm(cot) ? 'TRM: el valor oficial del dólar en Colombia. Cambia cada día.' : '');

export const NO_CAMBIA = moneda => `Lo que ya pagaste no cambia si ${_elNombre(moneda)} sube o baja.`;

/** "En dólares", para una ficha o un renglón. */
export const enQueMoneda = moneda => `En ${nombreDeMoneda(moneda).varios}`;

/** Lo que un gasto o un pago guardó de su cobro, para preguntar otra vez cuánto fue. @returns {EnMoneda} */
export const cobroDelGasto = g => ({ moneda: g.moneda, montoOriginal: g.montoOriginal, cot: g.tasaCambio > 0 && g.tasaFecha ? { tasa: g.tasaCambio, fecha: g.tasaFecha, fuente: g.tasaFuente } : null });

/**
 * Cómo se cobró algo ya pagado: los renglones de su recibo.
 * @param {{ moneda: string, montoOriginal: number, monto: number, tasaCambio?: number|null, tasaFecha?: string|null, tasaFuente?: string|null, cobroEstimado?: boolean|null }} g
 * @returns {[string, string][]}
 */
export function filasDelCobro(g, nivel) {
  const filas = [[enQueMoneda(g.moneda), textoEnMoneda(g.montoOriginal, g.moneda)]];
  const nombre = _elNombre(g.moneda);
  if (g.cobroEstimado) return [...filas, [`${nombre[0].toUpperCase()}${nombre.slice(1)} ese día`, _tasa(g.tasaCambio, nivel)]];
  if (nivel === 'avanzado' && g.tasaCambio > 0 && g.tasaFecha) filas.push([`${g.tasaFuente === 'BANREP' ? 'TRM' : `${nombre[0].toUpperCase()}${nombre.slice(1)}`} del ${_fechaLarga(g.tasaFecha)}`, _tasa(g.tasaCambio, nivel)]);
  return [...filas, [`Te cobraron ${nombre} a`, _tasa(g.monto / g.montoOriginal, nivel)]];
}

/** Avanzado: cuánto más cobró el banco que la tasa de ese día. '' si no se sabe o es igual. */
export function loQueCobroDeMas(g, nivel) {
  const mas = g.monto - g.montoEstimado;
  if (nivel !== 'avanzado' || g.cobroEstimado || !(g.montoEstimado > 0) || Math.abs(mas) < 1) return '';
  return `El banco cobró ${f(Math.abs(Math.round(mas)))} ${mas > 0 ? 'más' : 'menos'} que ${g.tasaFuente === 'BANREP' ? 'la TRM' : 'la tasa de ese día'}, el ${Math.max(1, Math.round((Math.abs(mas) / g.montoEstimado) * 100))}\u00a0%.`;
}

// ── LO QUE SE GUARDA ─────────────────────────────────────────────

/**
 * Lo que guarda un fijo que se cobra en otra moneda. Sin tasa, valen los
 * pesos que la persona dijo, hasta que se sepa.
 * @param {EnMoneda & { monto?: number|null }} c
 */
export function fijoEnMoneda({ moneda, montoOriginal, cot, monto = null }) {
  const dicha = !cot && monto > 0 ? { tasa: monto / montoOriginal, fecha: hoy(), fuente: 'usuario', indirecta: false } : null;
  const c = cot ?? dicha;
  return {
    moneda, montoOriginal, tasaCambio: c?.tasa ?? null, tasaFecha: c?.fecha ?? null, tasaFuente: c?.fuente ?? null, tasaIndirecta: c ? c.indirecta === true : null,
    monto: c ? pesosDe(montoOriginal, c.tasa) : 0,
  };
}

/** Un fijo que vuelve a cobrarse en pesos. */
export const fijoEnPesos = monto => ({ moneda: null, montoOriginal: null, tasaCambio: null, tasaFecha: null, tasaFuente: null, tasaIndirecta: null, monto });

/** Las que se ofrecen en "¿En qué moneda te lo cobran?": las que más cobran fuera de Colombia. */
export const OTRAS_MONEDAS = Object.freeze(['GBP', 'BRL', 'MXN', 'CLP', 'PEN']);
