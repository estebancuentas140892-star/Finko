/**
 * movimientos/extracto.js - los datos del extracto de un mes (MEJ.5, ADR 235).
 *
 * El extracto cuenta un mes con la misma regla de los saldos (ADR 143): cada
 * cambio de saldo deja una fila, así que el saldo de una cuenta en cualquier
 * fecha es su saldo de hoy menos lo que las filas posteriores le hicieron.
 * Con eso salen el saldo al empezar y al terminar el mes, sin guardar nada
 * nuevo, y la ecuación cuadra siempre: empezaste + entró - salió = terminaste.
 *
 * Puro: no lee `S` ni el DOM. Devuelve datos y cifras, no texto con formato
 * de pesos: el formato es de quien dibuja (`extracto-pdf.js`).
 */

import { ocurrenciasEnMes } from '../../infra/vencimientos.js';
import { efectoEnCuenta, esRetiro, CATEGORIA_POR_TIPO } from './logic.js';

/** Cuántas categorías se nombran antes de juntar el resto en "Otras". */
export const CATEGORIAS_VISIBLES = 7;

/** La categoría del 4x1000 y las comisiones (ADR 235 D5). */
export const CATEGORIA_CARGOS = '4x1000 y comisiones';

const _MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];

/** Días del mes de 'YYYY-MM'. */
function _diasDelMes(prefijoMes) {
  const [a, m] = prefijoMes.split('-').map(Number);
  return new Date(Date.UTC(a, m, 0)).getUTCDate();
}

/** "noviembre de 2026" de 'YYYY-MM'. */
export function nombreDelMes(prefijoMes) {
  const m = /^(\d{4})-(\d{2})$/.exec(prefijoMes ?? '');
  if (!m) return '';
  return `${_MESES[Number(m[2]) - 1]} de ${m[1]}`;
}

/** El mes siguiente de 'YYYY-MM'. */
function _mesSiguiente(prefijoMes) {
  const [a, m] = prefijoMes.split('-').map(Number);
  return m === 12 ? `${a + 1}-01` : `${a}-${String(m + 1).padStart(2, '0')}`;
}

/** Cuánto le hizo un movimiento a cada cuenta: Map cuentaId → pesos. */
function _efectos(m, ids) {
  const out = new Map();
  for (const id of ids) {
    const e = efectoEnCuenta([m], id);
    if (e !== 0) out.set(id, e);
  }
  return out;
}

/** La categoría con la que un movimiento suma en "En qué se fue tu dinero". */
function _categoria(m) {
  if (m.tipo === 'gasto') return m.categoria || 'Otros';
  if (m.tipo === 'aporte-meta') return 'Metas de ahorro';
  if (m.tipo === 'aporte-reserva') return 'Reservas';
  return CATEGORIA_POR_TIPO[m.tipo] || 'Otros';
}

/**
 * Los datos del extracto de un mes.
 *
 * @param {{
 *   movimientos: import('./logic.js').Movimiento[],  El historial completo, sin filtros.
 *   cuentas: import('../../core/state.js').Cuenta[],
 *   compromisos?: import('../../core/state.js').Compromiso[],
 *   prefijoMes: string,  'YYYY-MM'.
 *   hoyISO?: string,     'YYYY-MM-DD'. En el mes en curso, el extracto llega hasta hoy (D6).
 * }} entrada
 * @returns {null | {
 *   mes: string, nombreMes: string, desde: string, hasta: string, dias: number, corte: number, enCurso: boolean,
 *   inicial: number, entro: number, salio: number, final: number,
 *   cuentas: Array<{ id: string, nombre: string, inicial: number, final: number }>,
 *   filas: Array<{ fecha: string, descripcion: string, categoria: string, cuenta: string,
 *     entro: number, salio: number, saldo: number, entreCuentas: boolean, gmf: number }>,
 *   categorias: Array<{ nombre: string, monto: number }>,
 *   serie: number[], bajo: { dia: number, saldo: number },
 *   aMetas: number, aDeudas: number, gmf: number, entreCuentas: number, sinCuenta: number,
 *   vienen: Array<{ fecha: string, descripcion: string, tipo: string, monto: number }>,
 * }}  null si el mes no es válido.
 */
export function datosDelExtracto({ movimientos = [], cuentas = [], compromisos = [], prefijoMes, hoyISO = '' }) {
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(prefijoMes ?? '')) return null;
  const dias = _diasDelMes(prefijoMes);
  const desde = `${prefijoMes}-01`;
  // D6: el mes en curso llega hasta hoy; lo anotado con fecha futura queda después.
  const enCurso = /^\d{4}-\d{2}-\d{2}$/.test(hoyISO) && hoyISO.startsWith(`${prefijoMes}-`);
  const corte = enCurso ? Number(hoyISO.slice(8, 10)) : dias;
  const hasta = `${prefijoMes}-${String(corte).padStart(2, '0')}`;
  const lista = (cuentas ?? []).filter(c => c && c.id);
  const ids = lista.map(c => c.id);
  const nombre = (id) => lista.find(c => c.id === id)?.nombre ?? 'Cuenta eliminada';

  // El saldo de cada cuenta al empezar y al terminar: el de hoy menos lo que
  // hicieron las filas de después (ADR 143).
  const ini = new Map(lista.map(c => [c.id, Number(c.saldo) || 0]));
  const fin = new Map(ini);
  const delMes = [];
  for (const m of movimientos ?? []) {
    if (typeof m?.fecha !== 'string') continue;
    const f = m.fecha.slice(0, 10);
    if (f < desde) continue;
    const ef = _efectos(m, ids);
    for (const [id, e] of ef) {
      ini.set(id, ini.get(id) - e);
      if (f > hasta) fin.set(id, fin.get(id) - e);
    }
    if (f <= hasta) delMes.push({ m, ef });
  }

  const suma = (mapa) => [...mapa.values()].reduce((a, b) => a + b, 0);
  const inicial = suma(ini);
  delMes.reverse().sort((a, b) => a.m.fecha.localeCompare(b.m.fecha));

  let saldo = inicial;
  let entro = 0; let salio = 0; let gmf = 0; let aMetas = 0; let aDeudas = 0;
  let entreCuentas = 0; let sinCuenta = 0;
  const porCat = new Map();
  const sumar = (cat, v) => { if (v > 0) porCat.set(cat, (porCat.get(cat) ?? 0) + v); };
  const porDia = new Array(dias + 1).fill(null);
  const filas = [];

  for (const { m, ef } of delMes) {
    const efecto = [...ef.values()].reduce((a, b) => a + b, 0);
    const esTraslado = m.tipo === 'transferencia';
    if (!esTraslado && efecto === 0) {
      // Sin cuenta, importado sin efecto o un aporte al fondo: no movió tus saldos.
      if (m.direccion !== 'neutro') sinCuenta += 1;
      continue;
    }
    saldo += efecto;
    const cargo = (Number(m.costoGMF) || 0) + (Number(m.comision) || 0);
    let fila;
    if (esTraslado) {
      entreCuentas += 1;
      const desc = esRetiro(m, lista) ? `Retiro de ${nombre(m.cuentaOrigenId)}` : `De ${nombre(m.cuentaOrigenId)} a ${nombre(m.cuentaDestinoId)}`;
      fila = { descripcion: desc, categoria: 'Entre tus cuentas', cuenta: `${nombre(m.cuentaOrigenId)} a ${nombre(m.cuentaDestinoId)}`, entreCuentas: true };
      sumar(CATEGORIA_CARGOS, -efecto);
    } else {
      const categoria = _categoria(m);
      fila = { descripcion: m.descripcion || categoria, categoria, cuenta: nombre(m.cuentaId), entreCuentas: false };
      if (efecto < 0) {
        sumar(categoria, -efecto - cargo);
        sumar(CATEGORIA_CARGOS, Math.min(cargo, -efecto));
      }
      if (m.tipo === 'aporte-meta' || m.tipo === 'aporte-reserva') aMetas += -efecto;
      if (m.tipo === 'gasto' && m.categoria === 'Deudas') aDeudas += Number(m.monto) || 0;
    }
    if (efecto > 0) entro += efecto; else salio += -efecto;
    gmf += Number(m.costoGMF) || 0;
    filas.push({
      ...fila,
      fecha: m.fecha.slice(0, 10),
      entro: efecto > 0 ? efecto : 0,
      salio: efecto < 0 ? -efecto : 0,
      saldo,
      gmf: Number(m.costoGMF) || 0,
    });
    porDia[Number(m.fecha.slice(8, 10))] = saldo;
  }

  // El saldo total al cerrar cada día (para la curva).
  const serie = [];
  let ultimo = inicial;
  for (let d = 1; d <= corte; d++) {
    if (porDia[d] !== null) ultimo = porDia[d];
    serie.push(ultimo);
  }
  const minimo = Math.min(inicial, ...serie);
  const bajo = { dia: serie.indexOf(minimo) + 1 || 1, saldo: minimo };

  const ordenadas = [...porCat.entries()].map(([n, v]) => ({ nombre: n, monto: v })).sort((a, b) => b.monto - a.monto || a.nombre.localeCompare(b.nombre));
  const categorias = ordenadas.slice(0, CATEGORIAS_VISIBLES);
  const resto = ordenadas.slice(CATEGORIAS_VISIBLES);
  if (resto.length > 0) categorias.push({ nombre: 'Otras', monto: resto.reduce((a, c) => a + c.monto, 0) });

  // Una cuenta entra si estaba activa, tuvo saldo o se movió en el mes.
  const movidas = new Set(delMes.flatMap(({ ef }) => [...ef.keys()]));
  const cuentasExt = lista
    .filter(c => c.activa !== false || ini.get(c.id) !== 0 || fin.get(c.id) !== 0 || movidas.has(c.id))
    .map(c => ({ id: c.id, nombre: c.nombre, inicial: ini.get(c.id), final: fin.get(c.id) }));

  return {
    mes: prefijoMes,
    nombreMes: nombreDelMes(prefijoMes),
    desde, hasta, dias, corte, enCurso,
    inicial, entro, salio, final: suma(fin),
    cuentas: cuentasExt,
    filas, categorias, serie, bajo,
    aMetas, aDeudas, gmf, entreCuentas, sinCuenta,
    vienen: pagosDelMes(compromisos, _mesSiguiente(prefijoMes)),
  };
}

/**
 * Lo que toca pagar en un mes según los gastos fijos y las deudas activas
 * (la sección "Lo que viene"), del primer día al último.
 *
 * @param {import('../../core/state.js').Compromiso[]} compromisos
 * @param {string} prefijoMes 'YYYY-MM'.
 * @returns {Array<{ fecha: string, descripcion: string, tipo: string, monto: number }>}
 */
export function pagosDelMes(compromisos, prefijoMes) {
  const m = /^(\d{4})-(\d{2})$/.exec(prefijoMes ?? '');
  if (!m) return [];
  const out = [];
  for (const c of compromisos ?? []) {
    if (!c || c.activo === false) continue;
    const esFijo = c.tipo === 'fijo';
    const monto = Number(esFijo ? c.monto : c.cuotaMensual) || 0;
    if (monto <= 0) continue;
    if (!esFijo && (Number(c.saldoTotal) || 0) <= 0 && c.saldoTotal !== undefined) continue;
    for (const d of ocurrenciasEnMes(c, Number(m[1]), Number(m[2]) - 1)) {
      out.push({
        fecha: `${prefijoMes}-${String(d).padStart(2, '0')}`,
        descripcion: c.descripcion || (esFijo ? 'Gasto fijo' : 'Deuda'),
        tipo: esFijo ? 'Gasto fijo' : 'Deuda',
        monto,
      });
    }
  }
  return out.sort((a, b) => a.fecha.localeCompare(b.fecha) || a.descripcion.localeCompare(b.descripcion));
}
