/**
 * compromisos/logic/compras.js - las compras a cuotas de una tarjeta (ADR 244).
 *
 * La tarjeta sigue siendo una sola deuda (ADR 051 D2): cada compra suma al
 * saldo y su parte a la cuota. Lo que este módulo agrega es solo lectura:
 * de los consumos diferidos se deriva en qué cuota va cada compra, cuánto le
 * falta y en qué mes termina. Nada se guarda; el saldo y la cuota de la
 * tarjeta no cambian por esto.
 *
 * Supuestos, dichos en la hoja: la primera cuota se cobra el mes siguiente a
 * la compra y el valor de cada una es la compra dividida en las cuotas, sin
 * intereses (el banco los suma aparte, con la tasa de la tarjeta).
 *
 * Pura: sin DOM y sin S.
 */

/** Meses entre dos 'YYYY-MM' (b menos a). */
function _mesesEntre(a, b) {
  const [ya, ma] = a.split('-').map(Number);
  const [yb, mb] = b.split('-').map(Number);
  return (yb - ya) * 12 + (mb - ma);
}

/** 'YYYY-MM' de sumar `n` meses a 'YYYY-MM'. */
function _mesMas(mes, n) {
  const [y, m] = mes.split('-').map(Number);
  const total = y * 12 + (m - 1) + n;
  return `${Math.floor(total / 12)}-${String((total % 12) + 1).padStart(2, '0')}`;
}

/**
 * Las compras a cuotas de una tarjeta que aún tienen cuotas por pagar, de la
 * que termina primero a la última. La compra sale de la lista el mes
 * siguiente a su última cuota.
 *
 * @param {{ id: string }} tarjeta
 * @param {Array<{ id: string, compromisoId?: string, consumoTC?: boolean, cuotas?: number, monto: number, fecha: string, nota?: string, categoria?: string }>} gastos
 * @param {string} hoyISO 'YYYY-MM-DD'.
 * @returns {Array<{ id: string, nombre: string, fecha: string, monto: number, cuotas: number,
 *   vas: number, valorCuota: number, falta: number, empieza: string, termina: string }>}
 *   `vas`: la cuota de este mes (0 si aún no empieza); `falta`: lo que queda
 *   con la de este mes, sin intereses; `empieza` y `termina`: 'YYYY-MM' de la
 *   primera y la última cuota.
 */
export function comprasACuotas(tarjeta, gastos, hoyISO) {
  const mesHoy = String(hoyISO ?? '').slice(0, 7);
  if (!tarjeta?.id || !/^\d{4}-\d{2}$/.test(mesHoy)) return [];
  return (gastos ?? [])
    .filter(g => g.consumoTC && g.compromisoId === tarjeta.id && Number(g.cuotas) > 1
      && Number(g.monto) > 0 && /^\d{4}-\d{2}/.test(String(g.fecha ?? '')))
    .map(g => {
      const cuotas = Number(g.cuotas);
      const monto = Number(g.monto);
      const mesCompra = g.fecha.slice(0, 7);
      const vas = Math.max(0, _mesesEntre(mesCompra, mesHoy));
      const valorCuota = Math.round(monto / cuotas);
      return {
        id: g.id,
        nombre: String(g.nota ?? '').trim() || String(g.compra?.negocio ?? '').trim() || g.categoria || 'Compra',
        fecha: g.fecha,
        monto,
        cuotas,
        vas,
        valorCuota,
        falta: Math.max(0, monto - valorCuota * Math.max(0, vas - 1)),
        empieza: _mesMas(mesCompra, 1),
        termina: _mesMas(mesCompra, cuotas),
      };
    })
    .filter(c => c.vas <= c.cuotas)
    .sort((a, b) => a.termina.localeCompare(b.termina) || a.fecha.localeCompare(b.fecha));
}
