/**
 * documentos/pago-dicho.js - a cuál pago fijo corresponde lo que se contó, un
 * mensaje del banco o una factura (ADR 277): por su nombre, por la empresa que
 * cobra o por el valor. Si puede ser de varios, los da todos para preguntar.
 * Puro.
 */

import { dichosPorSuNombre, nombradosEnLaFrase } from './apartado.js';

/**
 * @typedef {{ id: string, label: string, monto: number, marca?: string|null, categoria?: string|null, pendiente?: boolean }} FijoPagable
 */

const _normal = t => String(t ?? '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();

/** Cuánto puede alejarse un valor de lo que suele llegar para seguir siendo ese pago. */
const SE_PARECE = 0.2;

/** ¿La frase habla de un pago hecho o de una cuenta por pagar? */
export const hablaDeUnPago = texto => /\b(?:pague|pagamos|pagado|pagada|recibo|recibos|factura)\b/.test(_normal(texto));

/** "El recibo", "los servicios": un pago fijo sin decir cuál. */
const _SIN_DECIR_CUAL = /\b(?:recibo|recibos|factura|servicios)\b/;

const _pendientes = (fijos) => { const faltan = fijos.filter(x => x.pendiente !== false); return faltan.length ? faltan : fijos; };

/** De los que pueden ser: el único, el único de un valor parecido o, si no, todos. */
function _elegir(posibles, monto) {
  if (posibles.length === 1) return { fijoId: posibles[0].id, cuales: [] };
  const cerca = monto > 0 ? posibles.filter(x => x.monto > 0 && Math.abs(x.monto - monto) <= x.monto * SE_PARECE) : [];
  if (cerca.length === 1) return { fijoId: cerca[0].id, cuales: [] };
  return { fijoId: null, cuales: _pendientes(posibles).map(x => x.id) };
}

/** Los de la empresa que cobra; sin ninguno, los de su clase que no dicen empresa ("Luz", de EPM). */
function _deLaEmpresa({ marca, categoria }, fijos) {
  const suyos = fijos.filter(x => x.marca === marca);
  return suyos.length ? suyos : fijos.filter(x => !x.marca && x.categoria === categoria);
}

/**
 * El pago fijo del que habla una frase.
 * @param {{ texto: string, monto: number|null, marca?: string|null, categoria?: string|null, fijoId?: string|null }} dicho
 *   `fijoId`: el que ya se reconoció por su nombre.
 * @param {FijoPagable[]} fijos
 * @returns {{ fijoId: string|null, cuales: string[] }} `cuales`: entre cuáles hay que preguntar.
 */
export function pagoDicho({ texto, monto, marca = null, categoria = null, fijoId = null }, fijos) {
  if (fijoId) return { fijoId, cuales: [] };
  const frase = _normal(texto);
  if (marca) return _elegir(_deLaEmpresa({ marca, categoria }, fijos), monto);
  const nombrados = dichosPorSuNombre(frase, fijos);
  if (nombrados.length) return { fijoId: nombrados.length === 1 ? nombrados[0] : null, cuales: nombrados.length === 1 ? [] : nombrados };
  // "El recibo de la luz" sin tener la luz en Fijos no es el del agua.
  if (!_SIN_DECIR_CUAL.test(frase) || (categoria && !/\bservicios\b/.test(frase))) return { fijoId: null, cuales: [] };
  const servicios = _pendientes(fijos.filter(x => x.categoria === 'Servicios públicos'));
  return servicios.length === 1 ? { fijoId: servicios[0].id, cuales: [] } : { fijoId: null, cuales: servicios.map(x => x.id) };
}

/**
 * El pago fijo de un mensaje del banco o de una factura.
 * @param {{ nombre?: string, monto: number|null, marca?: string|null, categoria?: string|null }} leido `nombre`: el negocio o la empresa.
 * @param {FijoPagable[]} fijos
 * @param {{ porNombre?: boolean }} [opciones] También por el nombre: donde ya se sabe que es un pago fijo.
 * @returns {{ fijoId: string|null, cuales: string[] }}
 */
export function pagoLeido({ nombre = '', monto, marca = null, categoria = null }, fijos, { porNombre = false } = {}) {
  const posibles = marca ? _deLaEmpresa({ marca, categoria }, fijos) : [];
  if (posibles.length) return _elegir(posibles, monto);
  const nombrados = porNombre ? nombradosEnLaFrase(_normal(nombre), fijos) : [];
  return _elegir(fijos.filter(x => nombrados.includes(x.id)), monto);
}
