/**
 * infra/interes-deuda.js - cuánto de un pago baja una deuda y cuánto se va en
 * intereses u otros cobros (ADR 283). Puro: no lee S ni toca el DOM.
 *
 * Un pago guarda en su gasto lo que no bajó la deuda: `interes` (el del mes)
 * y `cargo` (mora, seguros u otro cobro). Los pagos de antes del ADR 283 no
 * lo llevan: bajaron la deuda enteros y así se quedan.
 */

const _n = v => Number(v) || 0;

/** La tasa efectiva anual, en su equivalente de un mes. */
export const tasaDelMes = tasaEA => (tasaEA > 0 ? Math.pow(1 + tasaEA, 1 / 12) - 1 : 0);

/** La tasa anual de una deuda, o null si no se sabe: a un banco nunca se le supone 0 %. */
export function tasaSabida(c) {
  const vacia = c?.tasa === null || c?.tasa === undefined || c?.tasa === '';
  if (vacia) return c?.tipo === 'deuda-entidad' ? null : 0;
  const tasa = _n(c.tasa);
  return c.tasaUnidad === 'mensual' ? Math.pow(1 + tasa, 12) - 1 : tasa;
}

/** Lo que un gasto baja su deuda: lo pagado menos el interés y los otros cobros. */
export const loQueBaja = g => Math.max(0, _n(g?.monto) - _n(g?.interes) - _n(g?.cargo?.monto));

const _esTarjeta = c => c?.tipo === 'deuda-entidad' && c.categoria === 'Tarjeta de crédito';

/**
 * Una tarjeta con cupo que no debe nada: es un medio de pago, no una deuda
 * terminada (ADR 340). Sigue en Mis cuentas y en "¿De dónde salió?".
 * @param {import('../core/state.js').Compromiso} c
 */
export const tarjetaEnCero = c => _esTarjeta(c) && _n(c.cupoTotal) > 0 && c.saldoTotal !== null && c.saldoTotal !== undefined && _n(c.saldoTotal) <= 0;

/**
 * Lo que cambia en una tarjeta que no debía nada al usarla: se empieza a pagar
 * el mes siguiente a la compra (ADR 247). Los días de pago de antes no cuentan
 * como vencidos, aunque la tarjeta lleve meses en Finko (ADR 340).
 * @param {import('../core/state.js').Compromiso} c La tarjeta como estaba.
 * @param {string} fecha 'YYYY-MM-DD' de la compra o el avance.
 * @param {number} [previo] Lo que ya sumaba esa misma compra, si se edita.
 * @returns {{ fechaInicio?: string }}
 */
export function empiezaADeber(c, fecha, previo = 0) {
  const m = /^(\d{4})-(\d{2})-\d{2}/.exec(fecha ?? '');
  if (!m || !_esTarjeta(c) || _n(c.saldoTotal) - previo > 0) return {};
  const [a, mes] = [Number(m[1]), Number(m[2])];
  return { fechaInicio: mes === 12 ? `${a + 1}-01-01` : `${a}-${String(mes + 1).padStart(2, '0')}-01` };
}

/** 'YYYY-MM' del mes anterior. */
const _mesAntes = (mes) => { const [a, m] = mes.split('-').map(Number); return m === 1 ? `${a - 1}-12` : `${a}-${String(m - 1).padStart(2, '0')}`; };

/**
 * El interés de un mes. En una tarjeta, las compras recientes a una sola
 * cuota no cobran: se pagan completas en el próximo pago.
 * @param {import('../core/state.js').Compromiso} c
 * @param {import('../core/state.js').Gasto[]} gastos
 * @param {string} fecha 'YYYY-MM-DD'
 */
export function interesDelMes(c, gastos, fecha) {
  const desde = `${_mesAntes(fecha.slice(0, 7))}-01`;
  const deUnaCuota = (gastos ?? [])
    .filter(g => g.consumoTC && !g.avanceTC && g.compromisoId === c.id && !(_n(g.cuotas) > 1) && g.fecha >= desde)
    .reduce((s, g) => s + _n(g.monto), 0);
  return Math.round(Math.max(0, _n(c.saldoTotal) - deUnaCuota) * tasaDelMes(tasaSabida(c)));
}

/**
 * De un pago, cuánto es interés: el del mes, si otro pago de ese mes no lo
 * cubrió ya. Pagar lo que se debe, sin más, termina la deuda.
 * @param {import('../core/state.js').Compromiso} c Como está antes del pago.
 * @param {import('../core/state.js').Gasto[]} gastos
 * @param {number} monto Sin mora ni seguros.
 * @param {string} fecha 'YYYY-MM-DD'
 */
export function interesDelPago(c, gastos, monto, fecha) {
  const mes = String(fecha).slice(0, 7);
  const yaPagado = (gastos ?? []).filter(g => g.compromisoId === c.id && String(g.fecha).startsWith(mes)).reduce((s, g) => s + _n(g.interes), 0);
  const falta = Math.max(0, interesDelMes(c, gastos, fecha) - yaPagado);
  const saldo = _n(c.saldoTotal);
  return Math.min(falta, monto >= saldo ? monto - saldo : monto);
}
