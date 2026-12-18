/**
 * informes/logic.js - lo que dice el informe de un periodo (ADR 233 D2).
 *
 * Arma, con lo que la persona registró, el contenido que el Excel y el PDF
 * pintan: el resumen, los movimientos, los gastos, los ingresos, las cuentas
 * con su saldo al inicio y al final, y las deudas. Puro: recibe las
 * colecciones de `S` como parámetros, no toca el DOM.
 *
 * Lee el historial de `movimientos/logic.js` y el modelo de
 * `compromisos/logic/modelo.js`, nunca sus `index.js` (ADR 060).
 */

import {
  movimientosCompletos, efectoEnCuenta, filaParaExcel, rangoDePeriodo,
} from '../movimientos/logic.js';
import { esDeuda, LABEL_TIPO } from '../compromisos/logic/modelo.js';
import { datosDelExtracto } from './extracto.js';

/** El aviso de cada hoja y cada página (ADR 233 D5). */
export const AVISO_INFORME = 'Informe generado por Finko con los datos que registraste. No es un extracto bancario ni tiene validez oficial.';

/**
 * Desde este día cada ajuste a mano del saldo deja su fila (ADR 143, HF.1d-1).
 * Un saldo reconstruido para antes puede no cuadrar (ADR 233 D5).
 */
export const DIA_AJUSTES_CON_FILA = '2026-11-15';

/** Los periodos que se ofrecen, en su orden, con su nombre. */
export const PERIODOS_INFORME = Object.freeze([
  ['mes', 'Este mes'],
  ['mes-pasado', 'El mes pasado'],
  ['tres-meses', 'Los últimos tres meses'],
  ['anio', 'Este año'],
  ['fechas', 'Elegir las fechas'],
]);

const _MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];

const _ISO = /^\d{4}-\d{2}-\d{2}$/;

/** "18 de diciembre de 2026". */
export function fechaLarga(iso) {
  if (!_ISO.test(String(iso ?? ''))) return '';
  const [a, m, d] = iso.split('-').map(Number);
  return `${d} de ${_MESES[m - 1]} de ${a}`;
}

/**
 * Cómo se lee un periodo: "diciembre de 2026" si es un mes entero, "1 al 18
 * de diciembre de 2026" dentro de un mes, "1 de octubre al 18 de diciembre de
 * 2026" en el mismo año y con los dos años si cruza. Pura.
 *
 * @param {string} desde 'YYYY-MM-DD'
 * @param {string} hasta 'YYYY-MM-DD'
 * @returns {string}
 */
export function etiquetaDePeriodo(desde, hasta) {
  if (!_ISO.test(desde ?? '') || !_ISO.test(hasta ?? '')) return '';
  const [a1, m1, d1] = desde.split('-').map(Number);
  const [a2, m2, d2] = hasta.split('-').map(Number);
  const ultimo = new Date(Date.UTC(a2, m2, 0)).getUTCDate();
  if (a1 === a2 && m1 === m2) {
    if (d1 === 1 && d2 === ultimo) return `${_MESES[m1 - 1]} de ${a1}`;
    if (d1 === d2) return fechaLarga(desde);
    return `${d1} al ${d2} de ${_MESES[m1 - 1]} de ${a1}`;
  }
  if (a1 === a2) return `${d1} de ${_MESES[m1 - 1]} al ${d2} de ${_MESES[m2 - 1]} de ${a1}`;
  return `${fechaLarga(desde)} al ${fechaLarga(hasta)}`;
}

/**
 * El rango del periodo elegido. "fechas" usa las que la persona escribió:
 * válidas, en orden y sin pasar de hoy; si no, null. Pura.
 *
 * @param {string} clave Una de `PERIODOS_INFORME`.
 * @param {string} hoyISO
 * @param {{ desde?: string, hasta?: string }} [fechas]
 * @returns {{ desde: string, hasta: string } | null}
 */
export function rangoDelInforme(clave, hoyISO, { desde, hasta } = {}) {
  if (clave !== 'fechas') return rangoDePeriodo(clave, hoyISO);
  if (!_ISO.test(desde ?? '') || !_ISO.test(hasta ?? '')) return null;
  if (desde > hasta || desde > hoyISO) return null;
  return { desde, hasta: hasta > hoyISO ? hoyISO : hasta };
}

/** El número del informe: la fecha y la hora en que se generó. */
export function numeroDeInforme(ahora) {
  const p = (n) => String(n).padStart(2, '0');
  return `FK-${ahora.getFullYear()}${p(ahora.getMonth() + 1)}${p(ahora.getDate())}-${p(ahora.getHours())}${p(ahora.getMinutes())}`;
}

/** "18 de diciembre de 2026, 9:05 a. m.", en la hora del teléfono. */
function _momento(ahora) {
  const p = (n) => String(n).padStart(2, '0');
  const iso = `${ahora.getFullYear()}-${p(ahora.getMonth() + 1)}-${p(ahora.getDate())}`;
  const h = ahora.getHours();
  const hora12 = h % 12 === 0 ? 12 : h % 12;
  return `${fechaLarga(iso)}, ${hora12}:${p(ahora.getMinutes())} ${h < 12 ? 'a. m.' : 'p. m.'}`;
}

/** Un monto con dos decimales como mucho: así suma igual en Excel y en el PDF. */
function _redondear(n) {
  return Math.round((Number(n) || 0) * 100) / 100;
}

/**
 * Todo lo que dice el informe de un periodo.
 *
 * @param {{
 *   gastos?: unknown[], ingresosPuntuales?: unknown[], aportes?: unknown[],
 *   transferencias?: unknown[], personales?: unknown[], categoriasPersonalizadas?: unknown[],
 *   compromisos?: unknown[], ajustesSaldo?: unknown[], metas?: unknown[], apartados?: unknown[],
 *   cuentas?: Array<{ id: string, nombre: string, tipo?: string, saldo?: number, activa?: boolean, fechaCreacion?: string }>,
 * }} fuentes Las colecciones de `S`.
 * @param {{ desde: string, hasta: string, ahora?: Date, hoyISO?: string }} periodo
 *   `hoyISO`: con él, el extracto del PDF llega hasta hoy si el periodo pasa de hoy (ADR 240 D6).
 */
export function datosDelInforme(fuentes, { desde, hasta, ahora = new Date(), hoyISO = '' }) {
  const cuentas = fuentes.cuentas ?? [];
  const todos = movimientosCompletos(fuentes);
  const enPeriodo = todos
    .filter(m => typeof m?.fecha === 'string' && m.fecha >= desde && m.fecha <= hasta)
    .reverse()
    .sort((a, b) => a.fecha.localeCompare(b.fecha));

  const movimientos = enPeriodo.map(m => {
    const fila = filaParaExcel(m, cuentas);
    return {
      fecha: fila.Fecha,
      descripcion: fila['Descripción'],
      categoria: fila['Categoría'],
      cuenta: fila.Cuenta,
      entrada: fila.Entrada === '' ? null : _redondear(fila.Entrada),
      salida: fila.Salida === '' ? null : _redondear(fila.Salida),
    };
  });

  const _fila = (m) => {
    const fila = filaParaExcel(m, cuentas);
    return { fecha: fila.Fecha, descripcion: fila['Descripción'], categoria: fila['Categoría'], cuenta: fila.Cuenta, monto: _redondear(m.monto) };
  };
  const gastos = enPeriodo.filter(m => m.tipo === 'gasto').map(_fila);
  const ingresos = enPeriodo.filter(m => m.tipo === 'ingreso').map(_fila);

  const totalGastos = _redondear(gastos.reduce((s, g) => s + g.monto, 0));
  const totalIngresos = _redondear(ingresos.reduce((s, i) => s + i.monto, 0));

  const porCategoria = [...gastos.reduce((mapa, g) => {
    const clave = g.categoria || 'Sin categoría';
    mapa.set(clave, _redondear((mapa.get(clave) ?? 0) + g.monto));
    return mapa;
  }, new Map())]
    .map(([categoria, total]) => ({ categoria, total, parte: totalGastos > 0 ? total / totalGastos : 0 }))
    .sort((a, b) => b.total - a.total || a.categoria.localeCompare(b.categoria));

  // ADR 143 D1: el saldo de una fecha pasada es el de hoy menos lo que pasó después.
  const despuesDe = (dia) => todos.filter(m => typeof m?.fecha === 'string' && m.fecha > dia);
  const desdeElInicio = todos.filter(m => typeof m?.fecha === 'string' && m.fecha >= desde);
  const despuesDelFin = despuesDe(hasta);
  const conMovimiento = new Set(enPeriodo.flatMap(m => [m.cuentaId, m.cuentaOrigenId, m.cuentaDestinoId]).filter(Boolean));
  const filasCuentas = cuentas
    .filter(c => String(c.fechaCreacion ?? '').slice(0, 10) <= hasta)
    .filter(c => c.activa !== false || conMovimiento.has(c.id))
    .map(c => {
      const hoy = Number(c.saldo) || 0;
      const inicio = _redondear(hoy - efectoEnCuenta(desdeElInicio, c.id));
      const fin = _redondear(hoy - efectoEnCuenta(despuesDelFin, c.id));
      return { nombre: c.nombre ?? '', tipo: c.tipo ?? '', inicio, movimiento: _redondear(fin - inicio), fin };
    });
  const aproximado = desde < DIA_AJUSTES_CON_FILA
    && filasCuentas.length > 0
    && cuentas.some(c => String(c.fechaCreacion ?? '').slice(0, 10) < DIA_AJUSTES_CON_FILA);

  const deudas = (fuentes.compromisos ?? [])
    .filter(c => esDeuda(c?.tipo) && (c.activo !== false || (Number(c.saldoTotal) || 0) > 0))
    .map(d => ({
      nombre: d.descripcion ?? '',
      tipo: LABEL_TIPO[d.tipo] ?? '',
      debeHoy: _redondear(d.saldoTotal),
      cuota: _redondear(d.cuotaMensual),
      pagado: _redondear((fuentes.gastos ?? [])
        .filter(g => g?.compromisoId === d.id && !g.consumoTC && g.fecha >= desde && g.fecha <= hasta)
        .reduce((s, g) => s + (Number(g.monto) || 0), 0)),
    }));

  return {
    numero: numeroDeInforme(ahora),
    generado: _momento(ahora),
    periodo: { desde, hasta, etiqueta: etiquetaDePeriodo(desde, hasta) },
    resumen: {
      ingresos: totalIngresos,
      gastos: totalGastos,
      diferencia: _redondear(totalIngresos - totalGastos),
      saldoInicio: _redondear(filasCuentas.reduce((s, c) => s + c.inicio, 0)),
      saldoFin: _redondear(filasCuentas.reduce((s, c) => s + c.fin, 0)),
      aproximado,
    },
    porCategoria,
    movimientos,
    gastos,
    ingresos,
    cuentas: filasCuentas,
    deudas,
    // ADR 240: lo que el PDF cuenta con forma de extracto.
    extracto: datosDelExtracto({ movimientos: todos, cuentas, compromisos: fuentes.compromisos ?? [], desde, hasta, hoyISO }),
  };
}
