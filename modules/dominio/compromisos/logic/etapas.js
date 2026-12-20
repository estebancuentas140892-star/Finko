/**
 * compromisos/logic/etapas.js - pausar, reactivar y terminar un gasto fijo
 * (ETP.1, [ADR 236](../../../../docs/DECISIONS/236-gastos-fijos-por-etapas.md)).
 *
 * Un fijo guarda `pausas` (`[{ desde, hasta }]`, `hasta` null es "hasta que
 * lo reactives") y `fechaFin` (su último pago). El motor de vencimientos los
 * lee (`ocurrenciasEnMes`); acá solo se calculan los valores nuevos, sin
 * mutar nada. Sub-módulo puro de compromisos/logic.js: sin DOM y sin S.
 */

import { pausasDelFijo, ocurrenciasEnRango, pausaQueCubre, vezDePausa } from '../../../infra/vencimientos.js';
import { fechaInicioValida } from './modelo.js';

/** 'YYYY-MM-DD' del día anterior. */
function _diaAnterior(iso) {
  const [y, m, d] = iso.split('-').map(Number);
  const x = new Date(y, m - 1, d - 1);
  return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`;
}

/** 'YYYY-MM-DD' un año después (el 29 de febrero cae el 28 si no hay). */
function _unAnioDespues(iso) {
  return vezDePausa({ desde: iso, hasta: iso, cadaAnio: true }, 1).desde;
}

/**
 * Las pausas con una nueva (D3). Las que se tocan o se pisan se juntan en
 * una: dos pausas sobre el mismo día no se cuentan dos veces. Con
 * `cadaAnio` (ETP.2, D8) la nueva se repite cada año: pide fecha final, dura
 * menos de un año y no se junta con las de una sola vez.
 *
 * @param {object} c el fijo
 * @param {unknown} desde 'YYYY-MM-DD'
 * @param {unknown} [hasta] 'YYYY-MM-DD' o vacío (hasta que lo reactives)
 * @param {{ cadaAnio?: boolean }} [opciones]
 * @returns {{ pausas: Array<{desde:string, hasta:string|null, cadaAnio?:true}> } | { error: string }}
 */
export function pausasConNueva(c, desde, hasta = null, { cadaAnio = false } = {}) {
  const d = fechaInicioValida(desde);
  if (!d) return { error: 'Elige desde qué día lo pausas.' };
  const vacio = hasta === null || hasta === undefined || String(hasta).trim() === '';
  const h = vacio ? null : fechaInicioValida(hasta);
  if (!vacio && !h) return { error: 'La fecha final no es válida.' };
  if (h && h < d) return { error: 'La pausa no puede terminar antes de empezar.' };
  const actuales = pausasDelFijo(c);
  const anuales = actuales.filter(p => p.cadaAnio);
  if (cadaAnio) {
    if (!h) return { error: 'Para repetirla cada año, elige hasta qué día.' };
    if (h >= _unAnioDespues(d)) return { error: 'Una pausa que se repite cada año dura menos de un año.' };
    if (!anuales.some(p => p.desde === d && p.hasta === h)) anuales.push({ desde: d, hasta: h, cadaAnio: true });
  }
  const todas = [...actuales.filter(p => !p.cadaAnio), ...(cadaAnio ? [] : [{ desde: d, hasta: h }])]
    .sort((a, b) => a.desde.localeCompare(b.desde));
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
  return { pausas: [...out, ...anuales].sort((a, b) => a.desde.localeCompare(b.desde)) };
}

/**
 * Las veces de una pausa de cada año antes de la vez `k`, como pausas de una
 * sola vez (ETP.2, D8): al cortar la serie, lo pasado sigue en pausa y nada
 * de antes vuelve a vencer.
 * @param {{ desde: string, hasta: string, cadaAnio: true }} p
 * @param {number} k
 */
function _vecesAntes(p, k) {
  return Array.from({ length: Math.max(0, k) }, (_, i) => vezDePausa(p, i));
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
 * quita. Las pausas programadas para después se quedan. La de cada año
 * (ETP.2, D8) se corta solo este año: sus veces pasadas quedan como pausas de
 * una sola vez y la serie sigue desde el año que viene.
 *
 * @param {object} c el fijo
 * @param {string} hoyISO
 * @returns {Array<{desde:string, hasta:string|null, cadaAnio?:true}>}
 */
export function pausasAlReactivar(c, hoyISO) {
  const hoyCorto = hoyISO.slice(0, 10);
  const ayer = _diaAnterior(hoyCorto);
  return pausasDelFijo(c).flatMap((p) => {
    const vez = pausaQueCubre(p, hoyCorto);
    if (!vez) return [p];
    const corta = vez.desde < hoyCorto ? [{ desde: vez.desde, hasta: ayer }] : [];
    if (!p.cadaAnio) return corta;
    return [..._vecesAntes(p, vez.k), ...corta, { ...vezDePausa(p, vez.k + 1), cadaAnio: true }];
  });
}

/**
 * Las pausas sin la que empieza en `desde` (quitar una programada). Quitar
 * una de cada año (ETP.2, D8) deja de repetirla: las veces que ya empezaron
 * se quedan como pausas de una sola vez.
 * @param {object} c
 * @param {string} desde
 * @param {string} [hoyISO]
 */
export function pausasSinLa(c, desde, hoyISO = '') {
  const hoyCorto = String(hoyISO).slice(0, 10);
  return pausasDelFijo(c).flatMap((p) => {
    if (p.desde !== desde) return [p];
    if (!p.cadaAnio || !hoyCorto) return [];
    const veces = [];
    for (let k = 0; vezDePausa(p, k).desde <= hoyCorto; k++) veces.push(vezDePausa(p, k));
    return veces;
  });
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

/**
 * El primer pago de un fijo nuevo sin fecha de primer pago, si su último pago
 * cae antes (ADR 236 D9): sin `fechaInicio`, el primero es el próximo
 * vencimiento desde hoy, y un último pago anterior dejaría un fijo que nunca
 * vence. Con `fechaInicio`, la regla ya la cubre `validarCompromiso`.
 *
 * @param {object} c el fijo normalizado, con `fechaFin`
 * @param {string} hoyIso 'YYYY-MM-DD'
 * @returns {string|null} la fecha del primer pago, o null si no hay choque
 */
export function primerPagoTrasElFin(c, hoyIso) {
  const fin = fechaInicioValida(c?.fechaFin);
  if (!fin || fechaInicioValida(c?.fechaInicio)) return null;
  const enUnAnio = `${Number(hoyIso.slice(0, 4)) + 1}${hoyIso.slice(4)}`;
  const [primero] = ocurrenciasEnRango({ ...c, fechaFin: null, pausas: [] }, hoyIso, enUnAnio);
  return primero && fin < primero ? primero : null;
}
