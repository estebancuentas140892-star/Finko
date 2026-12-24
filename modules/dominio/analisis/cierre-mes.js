/**
 * analisis/cierre-mes.js - el total de cada fin de mes (NIV.3a,
 * [ADR 299](../../../docs/DECISIONS/299-el-total-de-cada-fin-de-mes.md)).
 *
 * Una fila por mes en `S.cierresMes`. La del mes en curso sigue a los datos;
 * al cambiar de mes queda como estaba y no se vuelve a tocar. Así el cierre es
 * el de verdad aunque la persona no abra Finko el último día: con la app
 * cerrada, nada cambia.
 *
 * Puro: recibe el estado y devuelve datos. Las cifras son las de "Lo que
 * realmente tienes" (`calcularActivos()` y `calcularPasivos()`).
 */

import { calcularActivos, calcularPasivos } from './logic.js';

/**
 * @typedef {Object} CierreMes
 * Lo que la persona tenía y debía al terminar un mes, por partes. "Lo que
 * tienes" es la suma de las cinco primeras; no se guarda aparte.
 * @property {string} id           El mes, 'YYYY-MM'. Uno por mes.
 * @property {number} cuentas      COP.
 * @property {number} metas        COP.
 * @property {number} apartados    COP.
 * @property {number} inversiones  COP.
 * @property {number} porCobrar    COP.
 * @property {number} deudas       COP que debía.
 */

/**
 * El cierre de `mes` con los datos de ahora.
 *
 * @param {Record<string, any>} estado
 * @param {string} mes 'YYYY-MM'
 * @returns {CierreMes}
 */
export function cierreDelMes(estado, mes) {
  const a = calcularActivos(
    estado.cuentas ?? [], estado.metas ?? [], estado.apartados ?? [], estado.inversiones ?? [], estado.personales ?? [],
  );
  return {
    id:          mes,
    cuentas:     a.totalCuentas,
    metas:       a.totalMetas,
    apartados:   a.totalApartados,
    inversiones: a.totalInversiones,
    porCobrar:   a.totalPorCobrar,
    deudas:      calcularPasivos(estado.compromisos ?? []).total,
  };
}

/**
 * Los cierres con el del mes en curso al día, en orden. Devuelve la **misma**
 * lista si no hay nada que guardar, para que quien llama no escriba de más.
 *
 * Sin nada anotado y sin historia no se empieza: un mes en cero de quien aún
 * no usa Finko no dice nada.
 *
 * @param {Record<string, any>} estado
 * @param {string} mes 'YYYY-MM' en curso
 * @returns {CierreMes[]}
 */
export function cierresAlDia(estado, mes) {
  const cierres = Array.isArray(estado.cierresMes) ? estado.cierresMes : [];
  const nuevo = cierreDelMes(estado, mes);
  const partes = Object.keys(nuevo).filter(k => k !== 'id');
  if (cierres.length === 0 && partes.every(k => nuevo[k] === 0)) return cierres;

  const anterior = cierres.find(c => c?.id === mes);
  if (anterior && partes.every(k => anterior[k] === nuevo[k])) return cierres;
  return [...cierres.filter(c => c?.id !== mes), nuevo].sort((x, y) => String(x?.id).localeCompare(String(y?.id)));
}
