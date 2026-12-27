/**
 * compromisos/logic/deudas-plan.js - las cuentas de Deudas en el teléfono
 * (ADR 283): cuánto se debe, qué toca este mes, en qué orden pagar según la
 * forma que la persona elija y cuándo termina cada cosa. Funciones puras: no
 * leen S ni tocan el DOM. Las palabras están en `deudas-textos.js`.
 */

import { pagosPendientesDelMes } from '../../../infra/estado-obligacion.js';
import { interesDelMes, tarjetaEnCero, tasaDelMes, tasaSabida } from '../../../infra/interes-deuda.js';
import { simularEstrategiaPago, simularPagoDeuda } from './estrategia.js';
import { diasEntre } from './fijos-mes.js';
import { compromisosActivos, esDeuda, vencimientosDesde } from './modelo.js';
import { avanceDeDeuda, mesMas } from './motor-deudas.js';

const _n = v => Number(v) || 0;

/** Lo que se propone abonar de más mientras la persona no elija otro valor. */
export const EXTRA_DE_ENTRADA = 100_000;
export const FORMAS = Object.freeze(['avalancha', 'bolaNieve']);
/** La bola de nieve se recomienda si su primera deuda termina al menos así de antes... */
const MESES_QUE_ANIMAN = 2;
/** ...y no cuesta más que esta parte de los intereses de la avalancha. */
const CUESTA_CASI_LO_MISMO = 0.03;

export const esTarjeta = c => c?.tipo === 'deuda-entidad' && c.categoria === 'Tarjeta de crédito';

const _finDeMes = (hoyISO) => {
  const [a, m] = hoyISO.split('-').map(Number);
  return `${hoyISO.slice(0, 7)}-${String(new Date(a, m, 0).getDate()).padStart(2, '0')}`;
};

/** Las cuotas de este mes que faltan, de la más vieja a la más nueva. */
export function cuotasDelMes(compromisos, gastos, hoyISO) {
  const mes = hoyISO.slice(0, 7);
  return pagosPendientesDelMes(compromisos.filter(c => esDeuda(c.tipo)), gastos, mes, _finDeMes(hoyISO))
    .map((p) => {
      const fecha = p.desde ?? `${mes}-${String(p.dia).padStart(2, '0')}`;
      return { id: p.id, c: compromisos.find(c => c.id === p.id), monto: p.monto, fecha, dias: diasEntre(hoyISO, fecha), pendientes: p.pendientes };
    })
    .sort((a, b) => a.dias - b.dias);
}

/** La próxima fecha de una deuda, después de este mes si lo de este mes ya se pagó. 'YYYY-MM-DD' o ''. */
export function proximaFecha(c, faltaEsteMes, hoyISO) {
  const [a, m, d] = hoyISO.split('-').map(Number);
  const fechas = vencimientosDesde(c, new Date(a, m - 1, d), 400).map(v => v.fecha);
  return fechas.find(f => faltaEsteMes || f.slice(0, 7) > hoyISO.slice(0, 7)) ?? '';
}

/** Cómo va una deuda con su cuota: cuántas le quedan, cuándo termina y si baja. */
export function comoVa(c, { gastos, hoyISO, faltaEsteMes }) {
  const saldo = _n(c.saldoTotal);
  const cuota = _n(c.cuotaMensual);
  const tasaEA = tasaSabida(c);
  const interes = interesDelMes(c, gastos, hoyISO);
  const noBaja = cuota > 0 && cuota < saldo && interes > 0 && cuota <= interes;
  const avance = avanceDeDeuda(c, gastos);
  let r = cuota > 0 && !noBaja ? simularPagoDeuda(saldo, tasaEA ?? 0, cuota) : null;
  // Sin saber el interés valen las cuotas que dijo la persona, mientras no haya pagado otra.
  const dichas = tasaEA === null && !avance.pagos ? _n(c.cuotasRestantes) : 0;
  if (dichas && r) r = { ...r, meses: dichas };
  return {
    ...avance, cuotas: r?.completo ? r.meses : null, estimadas: !dichas && tasaEA !== 0,
    saldo, cuota, tasaEA, interes, noBaja,
    meses: r?.completo ? r.meses : null, intereses: r?.completo ? r.intereses : null,
    termina: r?.completo ? mesMas(hoyISO, faltaEsteMes ? r.meses - 1 : r.meses) : null,
  };
}

/** De mayor a menor interés: primero el que se sabe, después el que falta y al final lo que no cobra. */
const _porInteres = (a, b) => (_peso(b) - _peso(a)) || (_n(b.tasaEA) - _n(a.tasaEA)) || (a.saldo - b.saldo);
const _peso = d => (d.tasaEA > 0 ? 2 : d.tasaEA === null ? 1 : 0);
const _porTamano = (a, b) => (a.saldo - b.saldo) || _porInteres(a, b);

/** Una forma de pagar, de principio a fin. */
function _camino(forma, deudas, extra, hoyISO, faltaAlgo) {
  const lista = [...deudas].sort(forma === 'bolaNieve' ? _porTamano : _porInteres);
  const r = simularEstrategiaPago(lista.map(d => ({ id: d.id, descripcion: '', saldo: d.saldo, tasaEA: d.tasaEA ?? 0, cuota: d.cuota })), extra, forma);
  const mes = n => mesMas(hoyISO, faltaAlgo ? n - 1 : n);
  const primera = [...r.orden].filter(o => o.mesPagado).sort((a, b) => a.mesPagado - b.mesPagado)[0] ?? null;
  return {
    forma, orden: lista.map(d => d.id), completo: r.completo, meses: r.meses, intereses: Math.round(r.interesesTotales),
    termina: r.completo ? mes(r.meses) : null,
    // La que acaba primero puede no ser la que recibe lo de más: acaba con sus propias cuotas.
    primera: primera && { id: primera.id, meses: primera.mesPagado, termina: mes(primera.mesPagado), sola: primera.id !== lista[0].id },
  };
}

/** Cuál conviene: 'avalancha', 'bolaNieve', 'igual' (dan el mismo orden) o '' (ninguna termina). */
export function queConviene({ avalancha: a, bolaNieve: b }) {
  if (a.orden.join() === b.orden.join()) return 'igual';
  if (!a.completo || !b.completo) return a.completo ? 'avalancha' : b.completo ? 'bolaNieve' : '';
  const cuesta = b.intereses - a.intereses;
  if (cuesta <= 0) return 'bolaNieve';
  return a.primera.meses - b.primera.meses >= MESES_QUE_ANIMAN && cuesta <= a.intereses * CUESTA_CASI_LO_MISMO ? 'bolaNieve' : 'avalancha';
}

/**
 * Todo lo que Deudas muestra.
 * @param {{ compromisos: import('../../../core/state.js').Compromiso[], gastos: import('../../../core/state.js').Gasto[], hoyISO: string,
 *   forma?: string|null, extra?: number, libre?: number|null }} d `forma`: la que la persona eligió. `libre`: lo que le
 *   queda este mes después de sus pagos; null si no se sabe.
 */
export function planDeDeudas({ compromisos, gastos, hoyISO, forma = null, extra = EXTRA_DE_ENTRADA, libre = null }) {
  // Una tarjeta en $0 no es una deuda terminada: se sigue usando (ADR 340).
  const todas = compromisosActivos(compromisos ?? []).filter(c => esDeuda(c.tipo) && !tarjetaEnCero(c));
  const vivas = todas.filter(c => _n(c.saldoTotal) > 0);
  const porPagar = cuotasDelMes(vivas, gastos, hoyISO);
  const faltan = new Set(porPagar.map(p => p.id));
  const deudas = vivas.map(c => ({ id: c.id, c, ...comoVa(c, { gastos, hoyISO, faltaEsteMes: faltan.has(c.id) }) }));
  const terminadas = todas.filter(c => !(_n(c.saldoTotal) > 0)).map(c => ({ id: c.id, c, ...avanceDeDeuda(c, gastos) }));

  const debes = deudas.reduce((s, d) => s + d.saldo, 0);
  const bajado = deudas.reduce((s, d) => s + (d.total - d.saldo), 0);
  const conFecha = deudas.filter(d => d.termina);
  const base = {
    hay: todas.length > 0, deudas, terminadas, porPagar, debes, bajado, pct: debes + bajado > 0 ? Math.round((bajado / (debes + bajado)) * 100) : 0,
    termina: conFecha.length ? conFecha.map(d => d.termina).sort().at(-1) : null,
    sinFecha: deudas.filter(d => !d.termina), interesDelMes: deudas.reduce((s, d) => s + d.interes, 0),
    faltaInteres: deudas.filter(d => d.tasaEA === null), extra,
  };
  if (deudas.length < 2) return { ...base, plan: null, orden: deudas.map(d => _paso(d, { base, primero: deudas[0]?.id, libre, hoyISO, gastos })) };

  const formas = Object.fromEntries(FORMAS.map(f => [f, _camino(f, deudas, extra, hoyISO, faltan.size > 0)]));
  const recomendada = queConviene(formas);
  const elegida = recomendada === 'igual' ? 'avalancha' : FORMAS.includes(forma) ? forma : recomendada || 'avalancha';
  const vencidas = porPagar.filter(p => p.dias < 0).map(p => p.id);
  const ids = [...vencidas, ...formas[elegida].orden.filter(id => !vencidas.includes(id))];
  const orden = ids.map(id => _paso(deudas.find(d => d.id === id), { base, primero: ids[0], libre, hoyISO, gastos }));
  // El ahorro compara dos caminos que terminan: cada deuda con su cuota, y el elegido. La que no
  // tiene cuota ni cobra interés no cambia la cuenta; otra sin final la deja sin comparar.
  const comparable = conFecha.length > 0 && deudas.every(d => d.meses || (!d.cuota && d.tasaEA === 0));
  const solo = comparable ? { meses: Math.max(...conFecha.map(d => d.meses)), intereses: conFecha.reduce((s, d) => s + d.intereses, 0), termina: base.termina } : null;
  const con = formas[elegida];
  return {
    ...base, orden,
    plan: {
      formas, recomendada, elegida, con, solo, vencidas, sigue: ids.find(id => !vencidas.includes(id)) ?? null,
      antes: solo && con.completo ? Math.max(0, solo.meses - con.meses) : 0,
      ahorra: solo && con.completo ? Math.max(0, solo.intereses - con.intereses) : 0,
    },
  };
}

/** Lo pagado este mes a una deuda. */
const _pagadoEsteMes = (id, gastos, hoyISO) => (gastos ?? [])
  .filter(g => g.compromisoId === id && !g.consumoTC && String(g.fecha).startsWith(hoyISO.slice(0, 7)))
  .reduce((s, g) => s + _n(g.monto), 0);

/**
 * Qué hacer con una deuda. Solo la primera recibe lo de más.
 * `que`: 'al-dia' (venció), 'mas' (la cuota y lo de más), 'ademas' (la cuota ya está: solo lo de más), 'luego' (este mes ya
 * se abonó todo), 'cuota', 'sube' (la cuota no la baja) o 'espera'. `termina`: con ese pago queda en cero.
 */
function _paso(d, { base, primero, libre, hoyISO, gastos }) {
  const falta = base.porPagar.find(p => p.id === d.id);
  const paso = { ...d, falta: falta ?? null };
  if (falta?.dias < 0) return { ...paso, que: 'al-dia', monto: falta.monto, acaba: falta.monto >= d.saldo };
  if (d.id === primero && !(libre !== null && libre < 1)) {
    const extra = libre === null ? base.extra : Math.min(base.extra, libre);
    const ya = _pagadoEsteMes(d.id, gastos, hoyISO);
    const que = falta ? 'mas' : ya >= d.cuota + base.extra ? 'luego' : 'ademas';
    const monto = Math.round(que === 'ademas' ? extra : (falta?.monto ?? d.cuota) + (que === 'luego' ? base.extra : extra));
    if (libre === null || libre >= base.extra || monto >= d.saldo || que === 'luego') return { ...paso, que, monto: Math.min(monto, d.saldo), acaba: monto >= d.saldo };
    return { ...paso, que: d.cuota ? 'cuota' : 'espera', noAlcanza: true };
  }
  if (d.noBaja) return { ...paso, que: 'sube' };
  return { ...paso, que: d.cuota ? 'cuota' : 'espera', ...(d.id === primero ? { noAlcanza: true } : {}) };
}

/** Con qué cuota una deuda que no baja sí termina: la que la acaba en unos dos años. */
export function cuotaQueLaBaja({ saldo, tasaEA }) {
  const i = tasaDelMes(tasaEA);
  const cuota = Math.ceil((saldo * i) / (1 - Math.pow(1 + i, -24)) / 1000) * 1000;
  return { cuota, meses: simularPagoDeuda(saldo, tasaEA, cuota).meses };
}

/** Qué cambia en el camino de una deuda si se abona de más hoy: meses menos, o 0. */
export function mesesMenos({ saldo, tasaEA, cuota }, baja) {
  if (!(cuota > 0)) return 0;
  const antes = simularPagoDeuda(saldo, tasaEA ?? 0, cuota);
  const luego = simularPagoDeuda(Math.max(0, saldo - baja), tasaEA ?? 0, cuota);
  return antes.completo && luego.completo ? Math.max(0, antes.meses - 1 - luego.meses) : 0;
}
