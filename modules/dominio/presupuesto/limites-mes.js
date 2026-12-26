/**
 * limites-mes.js - las cuentas de Límites en el teléfono (ADR 290). Puras:
 * cómo va cada límite en el mes que se mira, cuánto era entonces, qué valor
 * sugerir y qué gastos son pequeños.
 *
 * El mes va 0-11, como en `infra/mes-bloque.js`.
 */

import { CATEGORIAS_GASTO_USUARIO, SUBCATEGORIAS_GASTO } from '../../core/constants.js';
import { historicoCategoria } from '../../infra/sugerencias-categoria.js';
import { esDelDiaADia, gastosMes } from '../gastos/logic.js';
import { UMBRAL_ALERTA, calcularProgreso, cubreLaCategoria, esLimiteDeUnaParte, esLimitePorSubcategoria, presupuestosActivos, sinLimiteDelMes } from './logic.js';

/** Con qué se empieza si la persona todavía no ha gastado. */
export const PARA_EMPEZAR = Object.freeze({ categoria: 'Restaurantes', monto: 100_000 });
/** Cuántos meses anteriores se miran. */
const MESES_ANTES = 3;
/** Un "por día" más chico que esto no le dice nada a nadie. */
const MINIMO_POR_DIA = 100;

const _n = v => Number(v) || 0;
const _clave = (anio, mes) => `${anio}-${String(mes + 1).padStart(2, '0')}`;
const _categoria = g => g.categoria ?? 'Otros';
const _suma = lista => lista.reduce((s, g) => s + _n(g.monto), 0);

/** El mes que cae `n` meses antes. */
function _antes(anio, mes, n = 1) {
  const x = anio * 12 + mes - n;
  return { anio: Math.floor(x / 12), mes: x % 12 };
}

// ── CUÁNTO ERA EL LÍMITE ─────────────────────────────────────────

/** El mes en que se puso, en la hora de la persona. '' si no se sabe. */
function _desde(p) {
  const d = new Date(p.fechaCreacion ?? '');
  return Number.isNaN(d.getTime()) ? '' : _clave(d.getFullYear(), d.getMonth());
}

/** Lo que valía el límite en un mes (`YYYY-MM`), o null si aún no existía. */
export function montoDelMes(p, clave) {
  if (_desde(p) > clave) return null;
  const antes = [...(p.montosAntes ?? [])].sort((a, b) => a.hasta.localeCompare(b.hasta)).find(x => x.hasta >= clave);
  return _n(antes ? antes.monto : p.montoMensual);
}

/**
 * Lo que hay que escribir al cambiar un límite para que los meses que ya
 * pasaron conserven el suyo.
 * @param {string} hoyISO
 * @returns {{ montoMensual: number, montosAntes: { hasta: string, monto: number }[] }}
 */
export function conMontoNuevo(p, monto, hoyISO) {
  const previos = p.montosAntes ?? [];
  const [a, m] = hoyISO.split('-').map(Number);
  const pasado = _antes(a, m - 1);
  const hasta = _clave(pasado.anio, pasado.mes);
  const yaEsta = _desde(p) > hasta || previos.some(x => x.hasta >= hasta) || _n(p.montoMensual) === monto;
  return { montoMensual: monto, montosAntes: yaEsta ? previos : [...previos, { hasta, monto: _n(p.montoMensual) }] };
}

// ── CÓMO VA CADA UNO ─────────────────────────────────────────────

const _partesConLimite = p => SUBCATEGORIAS_GASTO.filter(h => h.categorias.includes(p.categoria) && _n(p.subcategorias?.[h.id]) > 0);

/** Cómo se llama un límite: su categoría o, si es de una parte, esa parte. */
export const nombreDelLimite = p => (esLimiteDeUnaParte(p) ? _partesConLimite(p).map(h => h.nombre).join(' y ') || p.categoria : p.categoria);

/** Los días que faltan, contando hoy; 0 si el mes no es el de hoy. */
export function diasQueFaltan({ anio, mes, hoyISO }) {
  return hoyISO.startsWith(_clave(anio, mes)) ? new Date(anio, mes + 1, 0).getDate() - Number(hoyISO.slice(8, 10)) + 1 : 0;
}

/**
 * @typedef {object} Limite  Un límite en el mes que se mira.
 * @property {import('../../core/state.js').Presupuesto} p
 * @property {string} nombre
 * @property {string} parteDe    La categoría, si es de una sola parte.
 * @property {boolean} yaSumada  Su categoría también tiene límite: no se suma otra vez.
 * @property {number} gastado
 * @property {number} limite
 * @property {number} queda      Negativo si se pasó.
 * @property {boolean} paso
 * @property {boolean} cerca
 * @property {number} porDia     Lo que puede gastar cada día; 0 si no se dice.
 */

/** @returns {Limite|null} null si ese mes todavía no tenía límite. */
export function limiteEnElMes(p, { presupuestos = [], gastos = [], anio, mes, hoyISO }) {
  const limite = montoDelMes(p, _clave(anio, mes));
  if (!limite) return null;
  const { gastado } = calcularProgreso(p, gastos, anio, mes + 1);
  const parte = esLimiteDeUnaParte(p);
  const queda = limite - gastado;
  const dias = diasQueFaltan({ anio, mes, hoyISO });
  const porDia = dias && queda > 0 ? Math.floor(queda / dias / MINIMO_POR_DIA) * MINIMO_POR_DIA : 0;
  return {
    p, nombre: nombreDelLimite(p), parteDe: parte ? p.categoria : '',
    yaSumada: parte && presupuestosActivos(presupuestos).some(x => x.categoria === p.categoria && !esLimiteDeUnaParte(x) && montoDelMes(x, _clave(anio, mes))),
    gastado, limite, queda, paso: queda < 0, cerca: queda >= 0 && gastado >= limite * UMBRAL_ALERTA, porDia,
  };
}

/**
 * Los límites del mes, el más lleno primero, y lo que suman.
 * @param {{ presupuestos: object[], gastos: object[], anio: number, mes: number, hoyISO: string }} d
 */
export function limitesDelMes(d) {
  const filas = presupuestosActivos(d.presupuestos).map(p => limiteEnElMes(p, d)).filter(Boolean)
    .sort((a, b) => b.gastado / b.limite - a.gastado / a.limite || b.limite - a.limite);
  const cuentan = filas.filter(x => !x.yaSumada);
  const total = cuentan.reduce((s, x) => s + x.limite, 0);
  const usado = cuentan.reduce((s, x) => s + x.gastado, 0);
  return { filas, total, usado, queda: total - usado, dias: diasQueFaltan(d), pasado: _clave(d.anio, d.mes) < d.hoyISO.slice(0, 7) };
}

/** Las categorías que pueden llevar límite y no tienen: lo que suma cada una en el mes. */
export function sinLimite({ presupuestos = [], gastos = [], personalizadas = [], anio, mes }) {
  const enteras = presupuestosActivos(presupuestos).filter(p => !esLimiteDeUnaParte(p) && montoDelMes(p, _clave(anio, mes)));
  const puede = c => CATEGORIAS_GASTO_USUARIO.includes(c) || personalizadas.some(x => x.nombre === c);
  return sinLimiteDelMes(enteras, gastos, anio, mes + 1).filter(x => x.gastado > 0 && puede(x.categoria));
}

// ── POR DENTRO ───────────────────────────────────────────────────

/** Los gastos que cuenta un límite en el mes, el más reciente primero. */
export function gastosDelLimite(p, { gastos = [], anio, mes }) {
  const parte = esLimiteDeUnaParte(p);
  return gastosMes(gastos, anio, mes + 1)
    .filter(g => esDelDiaADia(g) && cubreLaCategoria(p, _categoria(g)) && (!parte || _n(p.subcategorias[g.subcategoriaId]) > 0))
    .sort((a, b) => b.fecha.localeCompare(a.fecha));
}

/**
 * En qué se va un límite, de más a menos. Vacío si todo es de lo mismo o no
 * se sabe de qué parte es.
 * @returns {{ nombre: string, gastado: number, limite: number }[]}
 */
export function partesDelLimite(p, d) {
  if (esLimiteDeUnaParte(p)) return [];
  const suyos = gastosDelLimite(p, d);
  const limites = Object.assign({}, ...presupuestosActivos(d.presupuestos).filter(x => x.categoria === p.categoria && esLimitePorSubcategoria(x)).map(x => x.subcategorias));
  const partes = SUBCATEGORIAS_GASTO.filter(h => h.categorias.includes(p.categoria))
    .map(h => ({ nombre: h.nombre, gastado: _suma(suyos.filter(g => g.subcategoriaId === h.id)), limite: _n(limites[h.id]) }))
    .filter(x => x.gastado > 0).sort((a, b) => b.gastado - a.gastado);
  const resto = _suma(suyos) - partes.reduce((s, x) => s + x.gastado, 0);
  if (partes.length && resto > 0) partes.push({ nombre: 'Lo demás', gastado: resto, limite: 0 });
  return partes.length > 1 ? partes : [];
}

/**
 * Cómo le fue en los meses anteriores, del más viejo al más nuevo, desde el
 * primero con gastos. `limite` es null si entonces no tenía.
 * @returns {{ anio: number, mes: number, gastado: number, limite: number|null }[]}
 */
export function mesesAnteriores(p, { gastos = [], anio, mes }) {
  const lista = Array.from({ length: MESES_ANTES }, (_, i) => {
    const x = _antes(anio, mes, MESES_ANTES - i);
    return { ...x, gastado: calcularProgreso(p, gastos, x.anio, x.mes + 1).gastado, limite: montoDelMes(p, _clave(x.anio, x.mes)) };
  });
  const desde = lista.findIndex(x => x.gastado > 0);
  return desde < 0 ? [] : lista.slice(desde);
}

/** Lo que gasta al mes, en miles. 0 con menos de dos meses con gastos. */
export function promedioDe(meses) {
  const con = meses.filter(x => x.gastado > 0);
  const media = con.reduce((s, x) => s + x.gastado, 0) / con.length;
  return con.length < 2 ? 0 : Math.round(media / 1000) * 1000 || Math.round(media);
}

// ── LO QUE SE SUGIERE ────────────────────────────────────────────

/**
 * Un límite que deja aire: un poco más que el promedio y que lo de este mes no
 * lo ponga ya cerca. 0 si no hay con qué calcularlo.
 */
export function valorSugerido(gastos, categoria, hoyISO) {
  const { actual, promedio } = historicoCategoria((gastos ?? []).filter(esDelDiaADia), categoria, hoyISO);
  const base = Math.max(promedio * 1.1, actual / UMBRAL_ALERTA);
  if (!(base > 0)) return 0;
  const paso = base < 50_000 ? 5_000 : 10_000;
  const valor = Math.ceil(base / paso) * paso;
  return actual < valor * UMBRAL_ALERTA ? valor : valor + paso;
}

/** Por cuál empezar: en la que más ha gastado este mes. */
export function primerLimite(d) {
  const [mayor] = sinLimite(d);
  if (!mayor) return { ...PARA_EMPEZAR, gastado: 0 };
  return { categoria: mayor.categoria, monto: valorSugerido(d.gastos, mayor.categoria, d.hoyISO), gastado: mayor.gastado };
}

// ── GASTOS PEQUEÑOS ──────────────────────────────────────────────

/**
 * Los gastos de hasta `tope` en el mes, juntos por nombre. Ya están contados
 * en su categoría: aquí solo se ven sumados.
 *
 * @param {{ presupuestos: object[], gastos: object[], anio: number, mes: number }} d
 * @param {number} tope
 * @param {(g: object) => string} nombreDe
 * @returns {{ cuantos: number, total: number, grupos: { nombre: string, categoria: string, veces: number, total: number }[], paraLimite: string }}
 */
export function gastosPequenos(d, tope, nombreDe) {
  const suyos = gastosMes(d.gastos ?? [], d.anio, d.mes + 1).filter(g => esDelDiaADia(g) && _n(g.monto) > 0 && _n(g.monto) <= tope);
  const grupos = new Map();
  for (const g of suyos) {
    const nombre = nombreDe(g);
    const clave = nombre.toLocaleLowerCase('es');
    const x = grupos.get(clave) ?? { nombre, categoria: _categoria(g), veces: 0, total: 0 };
    x.veces += 1;
    x.total += _n(g.monto);
    grupos.set(clave, x);
  }
  const porCategoria = c => _suma(suyos.filter(g => _categoria(g) === c));
  const [mayor] = sinLimite(d).map(x => x.categoria).filter(c => porCategoria(c) > 0).sort((a, b) => porCategoria(b) - porCategoria(a));
  return { cuantos: suyos.length, total: _suma(suyos), grupos: [...grupos.values()].sort((a, b) => b.total - a.total), paraLimite: mayor ?? '' };
}
