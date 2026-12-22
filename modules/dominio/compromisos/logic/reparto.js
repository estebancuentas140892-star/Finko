/**
 * compromisos/logic/reparto.js - una factura o un pago con varios servicios
 * (ADR 278): a qué pago fijo va cada parte, cuál es el que los reúne a todos y
 * qué ya estaba anotado. Puro.
 */

import { marcaPorId, resolverMarca } from '../../../infra/marcas.js';
import { serviciosEn } from '../../../infra/servicios-publicos.js';
import { diasEntre, pagosHechos } from './fijos-mes.js';

/** @typedef {import('../../../core/state.js').Compromiso} Compromiso */

/** Un pago anotado hace menos de estos días es el de esta misma factura, no el del mes que viene. */
const DIAS_DEL_MISMO_PAGO = 15;

const _marca = c => (marcaPorId(c.marcaId) ?? resolverMarca(`${c.descripcion ?? ''} ${c.nota ?? ''}`))?.id ?? null;
const _nombre = c => `${c.descripcion ?? ''} ${c.nota ?? ''}`;
/** Los que se usan y los que quedaron dentro de otro: esos vuelven si la factura se reparte. */
const _sirve = c => c?.tipo === 'fijo' && (c.activo !== false || Boolean(c.dentroDe));

/** El pago fijo de un servicio: el de su nombre y, si hay varios, el de valor más parecido. */
export function fijoDelServicio({ nombre, monto }, fijos) {
  const [servicio] = serviciosEn(nombre);
  const suyos = fijos.filter(c => _sirve(c) && (!c.categoria || c.categoria === 'Servicios públicos') && serviciosEn(_nombre(c)).join() === servicio);
  return suyos.sort((a, b) => Math.abs(a.monto - monto) - Math.abs(b.monto - monto))[0] ?? null;
}

/**
 * El pago fijo que reúne todos los servicios de una factura ("EPM", "Agua y luz").
 * @param {Compromiso[]} fijos
 * @param {{ marca: string|null, guardado?: string|null }} d `guardado`: el que se usó la última vez.
 */
export function fijoQueReune(fijos, { marca, guardado = null }) {
  const de = fijos.filter(c => c?.tipo === 'fijo');
  return de.find(c => c.id === guardado)
    ?? de.find(c => c.activo !== false && marca && _marca(c) === marca && serviciosEn(_nombre(c)).length !== 1)
    ?? de.find(c => c.activo !== false && c.categoria === 'Servicios públicos' && (serviciosEn(_nombre(c)).length > 1 || /servicios/i.test(_nombre(c))))
    ?? null;
}

/** El pago de este fijo que la persona ya había anotado para esta factura, o null. */
export function yaAnotado(c, gastos, fechaISO) {
  const ultimo = pagosHechos(c, gastos).at(-1);
  if (!ultimo || ultimo.cobro || ultimo.veces > 1 || ultimo.partes > 1) return null;
  return Math.abs(diasEntre(ultimo.fecha, fechaISO)) < DIAS_DEL_MISMO_PAGO ? ultimo : null;
}

/** La factura que ya se guardó: la misma empresa, el mismo total y la misma fecha. */
export const cobroGuardado = ({ de, total, fecha }, gastos) => gastos.find(g => g.cobro && g.cobro.de === de && g.cobro.total === total && g.cobro.fecha === fecha)?.cobro ?? null;

/** Los pagos que salieron de un mismo cobro, o de una misma foto. */
export const pagosDelCobro = (cobroId, gastos) => gastos.filter(g => g.cobro?.id === cobroId);
