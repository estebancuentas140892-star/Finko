/**
 * compromisos/logic/etapas.js - pausar, reactivar y terminar un gasto fijo
 * (ETP.1, [ADR 236](../../../../docs/DECISIONS/236-gastos-fijos-por-etapas.md)).
 *
 * Un fijo guarda `pausas` (`[{ desde, hasta }]`, `hasta` null es "hasta que
 * lo reactives") y `fechaFin` (su último pago). El motor de vencimientos los
 * lee (`ocurrenciasEnMes`); acá solo se calculan los valores nuevos, sin
 * mutar nada. Sub-módulo puro de compromisos/logic.js: sin DOM y sin S.
 */

import { pausasDelFijo, ocurrenciasEnRango } from '../../../infra/vencimientos.js';
import { fechaInicioValida } from './modelo.js';

/** 'YYYY-MM-DD' del día anterior. */
function _diaAnterior(iso) {
  const [y, m, d] = iso.split('-').map(Number);
  const x = new Date(y, m - 1, d - 1);
  return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`;
}

/**
 * Las pausas con una nueva (D3). Las que se tocan o se pisan se juntan en
 * una: dos pausas sobre el mismo día no se cuentan dos veces.
 *
 * @param {object} c el fijo
 * @param {unknown} desde 'YYYY-MM-DD'
 * @param {unknown} [hasta] 'YYYY-MM-DD' o vacío (hasta que lo reactives)
 * @returns {{ pausas: Array<{desde:string, hasta:string|null}> } | { error: string }}
 */
export function pausasConNueva(c, desde, hasta = null) {
  const d = fechaInicioValida(desde);
  if (!d) return { error: 'Elige desde qué día lo pausas.' };
  const vacio = hasta === null || hasta === undefined || String(hasta).trim() === '';
  const h = vacio ? null : fechaInicioValida(hasta);
  if (!vacio && !h) return { error: 'La fecha final no es válida.' };
  if (h && h < d) return { error: 'La pausa no puede terminar antes de empezar.' };
  const todas = [...pausasDelFijo(c), { desde: d, hasta: h }].sort((a, b) => a.desde.localeCompare(b.desde));
  const out = [];
  for (const p of todas) {
    const ultima = out.at(-1);
    // Se juntan si se pisan o si una empieza el día después de la otra.
    if (ultima && (ultima.hasta === null || p.desde <= ultima.hasta || _diaAnterior(p.desde) === ultima.hasta)) {
      if (ultima.hasta !== null) ultima.hasta = p.hasta === null || p.hasta > ultima.hasta ? p.hasta : ultima.hasta;
    } else {
      out.push({ ...p });
    }
  }
  return { pausas: out };
}

/**
 * La pausa que salta un solo pago (D4): solo el día del próximo vencimiento
 * desde hoy que no esté ya en pausa. null si no vuelve a vencer en un año.
 *
 * @param {object} c el fijo
 * @param {string} hoyISO
 * @returns {string|null} la fecha que se salta
 */
export function proximoPagoParaSaltar(c, hoyISO) {
  const [y, m, d] = hoyISO.slice(0, 10).split('-').map(Number);
  const tope = new Date(y + 1, m - 1, d);
  const fin = `${tope.getFullYear()}-${String(tope.getMonth() + 1).padStart(2, '0')}-${String(tope.getDate()).padStart(2, '0')}`;
  return ocurrenciasEnRango(c, hoyISO.slice(0, 10), fin)[0] ?? null;
}

/**
 * Reactivar (D5): la pausa que corre hoy termina ayer; si empezaba hoy, se
 * quita. Las pausas programadas para después se quedan.
 *
 * @param {object} c el fijo
 * @param {string} hoyISO
 * @returns {Array<{desde:string, hasta:string|null}>}
 */
export function pausasAlReactivar(c, hoyISO) {
  const hoyCorto = hoyISO.slice(0, 10);
  const ayer = _diaAnterior(hoyCorto);
  return pausasDelFijo(c).flatMap((p) => {
    const corre = p.desde <= hoyCorto && (p.hasta === null || p.hasta >= hoyCorto);
    if (!corre) return [p];
    return p.desde < hoyCorto ? [{ desde: p.desde, hasta: ayer }] : [];
  });
}

/**
 * Las pausas sin la que empieza en `desde` (quitar una programada).
 * @param {object} c
 * @param {string} desde
 */
export function pausasSinLa(c, desde) {
  return pausasDelFijo(c).filter(p => p.desde !== desde);
}

/**
 * El último pago (D6): una fecha real, no antes del primer pago.
 *
 * @param {object} c el fijo
 * @param {unknown} valor 'YYYY-MM-DD'
 * @returns {{ fechaFin: string } | { error: string }}
 */
export function validarFechaFin(c, valor) {
  const fin = fechaInicioValida(valor);
  if (!fin) return { error: 'Elige la fecha del último pago.' };
  const inicio = fechaInicioValida(c?.fechaInicio);
  if (inicio && fin < inicio) return { error: 'El último pago no puede ser antes del primero.' };
  return { fechaFin: fin };
}
