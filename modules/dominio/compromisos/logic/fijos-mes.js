/**
 * compromisos/logic/fijos-mes.js - las cuentas de Fijos en el teléfono (ADR
 * 277): qué falta y qué se pagó en un mes, los pagos que ese mes no tocan, en
 * qué cuota va una compra y cuánto suele llegar uno que cambia. Puro: recibe
 * los datos y no toca el DOM ni S.
 *
 * El calendario no se calcula aquí: es el de `infra/vencimientos.js`, el mismo
 * de Inicio, Por pagar y el Calendario.
 */

import { esFijoEnOtraMoneda } from '../../../infra/monedas.js';
import {
  NOTA_PAGO_REPARTIDO, coberturaDeVencimientos, etapaDelFijo, ocurrenciasEnRango, vencimientoDeCadaPago, vencimientosSinPagar,
} from '../../../infra/vencimientos.js';

/** @typedef {import('../../../core/state.js').Compromiso} Compromiso */

/** Lo que vence de hoy a seis días va en "Esta semana". */
const DIAS_DE_LA_SEMANA = 6;
/** Con cuántos pagos se saca lo que suele llegar. */
const PAGOS_DEL_PROMEDIO = 3;

const _dos = n => String(n).padStart(2, '0');
const _iso = d => `${d.getFullYear()}-${_dos(d.getMonth() + 1)}-${_dos(d.getDate())}`;
const _fecha = (iso) => { const [a, m, d] = iso.split('-').map(Number); return new Date(a, m - 1, d); };
const _masDias = (iso, n) => { const d = _fecha(iso); d.setDate(d.getDate() + n); return _iso(d); };
const _masAnios = (iso, n) => { const d = _fecha(iso); d.setFullYear(d.getFullYear() + n); return _iso(d); };
const _finDeMes = (prefijo) => { const [a, m] = prefijo.split('-').map(Number); return _iso(new Date(a, m, 0)); };
/** Un día de un mes; el 31 en un mes de 30 es el 30. */
const _diaEn = (anio, mes, dia) => _iso(new Date(anio, mes, Math.min(dia, new Date(anio, mes + 1, 0).getDate())));

export const diasEntre = (desde, hasta) => Math.round((_fecha(hasta) - _fecha(desde)) / 86_400_000);

/** 'YYYY-MM' de `n` meses después. */
export function mesMas(prefijo, n) {
  const [a, m] = prefijo.split('-').map(Number);
  return _iso(new Date(a, m - 1 + n, 1)).slice(0, 7);
}

// ── CÓMO ES EL PAGO ──────────────────────────────────────────────

/**
 * ¿Llega distinto cada vez? Lo que la persona dijo o, si no ha dicho nada, los
 * servicios públicos. En otra moneda ya se pregunta cuánto cobraron.
 * @param {Compromiso} c
 */
export const cambiaElValor = c => !esFijoEnOtraMoneda(c) && (c.montoVariable ?? c.categoria === 'Servicios públicos');

/** ¿`monto` es un estimado para ese vencimiento? No, si ya se anotó cuánto llegó. */
export const esEstimado = (c, fecha) => cambiaElValor(c) && !(fecha && c.valorDe === fecha);

/** El vencimiento de la factura que llega hoy: el que falta o, con ese ya pagado, el que sigue. @param {ReturnType<typeof situacionDelPago>} s */
export const venceLoQueLlega = s => (s.estado === 'pagado' ? s.vuelve : s.fecha);

/** La factura que ya se guardó para ese vencimiento y espera su pago (ADR 312). */
export const facturaQueEspera = (c, fecha) => (fecha && c.factura?.vence === fecha ? c.factura : null);

/** En qué cuota va una compra en esa fecha; null si no es una compra a cuotas. */
export function cuotaDe(c, fecha) {
  const total = Number(c.cuotasTotal) || 0;
  if (!total || !c.fechaFin || !fecha) return null;
  const faltan = fecha < c.fechaFin ? ocurrenciasEnRango(c, _masDias(fecha, 1), c.fechaFin).length : 0;
  return { n: Math.max(1, total - faltan), total };
}

// ── LO YA PAGADO ─────────────────────────────────────────────────

const _enMoneda = ({ moneda, montoOriginal, monto, tasaCambio, tasaFecha, tasaFuente, montoEstimado, cobroEstimado }) => (moneda && montoOriginal > 0
  ? { moneda, montoOriginal, monto: Number(monto), tasaCambio, tasaFecha, tasaFuente, montoEstimado, cobroEstimado } : null);

/**
 * Los pagos de un fijo, del más viejo al más nuevo. Uno repartido entre
 * varias cuentas es uno solo.
 * @param {Compromiso} c
 * @param {object[]} gastos
 * @returns {{ id: string, fecha: string, vence: string|null, monto: number, veces: number, cuentaId: string|null, adjuntoId: string|null, partes: number,
 *   cobro: object|null, servicios: { nombre: string, monto: number }[]|null, enMoneda: object|null }[]} `enMoneda`: lo que cobraron en otra moneda, con su tasa.
 */
export function pagosHechos(c, gastos = []) {
  const vencimientos = vencimientoDeCadaPago(c, gastos);
  const grupos = new Map();
  for (const g of gastos) {
    if (g?.compromisoId !== c.id || g.consumoTC || typeof g.fecha !== 'string') continue;
    const fecha = g.fecha.slice(0, 10);
    const clave = g.operacionId ?? (g.nota === NOTA_PAGO_REPARTIDO ? `rep:${fecha}` : g.id);
    const previo = grupos.get(clave);
    if (previo) {
      previo.monto += Number(g.monto) || 0;
      previo.partes += 1;
      for (const k of ['monto', 'montoOriginal', 'montoEstimado']) if (previo.enMoneda) previo.enMoneda[k] += Number(g[k]) || 0;
      continue;
    }
    grupos.set(clave, {
      id: g.id, fecha, vence: vencimientos.get(g.id)?.vence ?? null, monto: Number(g.monto) || 0,
      veces: g.periodos > 1 ? g.periodos : 1, cuentaId: g.cuentaId ?? null, adjuntoId: g.adjuntoId ?? null, partes: 1, cobro: g.cobro ?? null, servicios: g.servicios ?? null, enMoneda: _enMoneda(g),
    });
  }
  return [...grupos.values()].sort((a, b) => a.fecha.localeCompare(b.fecha));
}

/**
 * Lo último que se pagó por un periodo antes de una fecha. null sin pagos.
 * El arriendo sube sobre ese valor ([ADR 297](../../../../docs/DECISIONS/297-el-tope-del-arriendo-con-el-ipc.md)).
 */
export function pagadoAntesDe(c, gastos, fecha) {
  return pagosHechos(c, gastos).filter(p => p.veces === 1 && (p.vence ?? p.fecha) < fecha).at(-1)?.monto ?? null;
}

/** Lo que suele llegar: el promedio de los últimos pagos, en cientos. null sin pagos. */
export function promedioDePagos(pagos) {
  const ultimos = pagos.slice(-PAGOS_DEL_PROMEDIO);
  if (!ultimos.length) return null;
  return Math.round(ultimos.reduce((s, p) => s + p.monto / p.veces, 0) / ultimos.length / 100) * 100;
}

// ── EL MES ───────────────────────────────────────────────────────

/** Lo próximo que toca después de `desde`, sin contar lo ya pagado. */
export function proximoDespuesDe(c, gastos, desde, hoyISO) {
  const { fechas, cubiertas } = coberturaDeVencimientos(c, gastos, _masAnios(hoyISO, 2), { hoyISO });
  return fechas.slice(cubiertas).find(f => f > desde) ?? null;
}

const _pendiente = (c, fecha, hoyISO) => ({
  c, id: c.id, fecha, dias: diasEntre(hoyISO, fecha), monto: Number(c.monto) || 0,
  estimado: esEstimado(c, fecha), enMoneda: esFijoEnOtraMoneda(c), automatico: c.debitoAutomatico === true, cuota: cuotaDe(c, fecha),
});

function _pagado(c, p, prefijoMes, anterior) {
  const enElMes = p.fecha.startsWith(prefijoMes);
  return {
    c, id: c.id, pago: p, monto: p.monto,
    // Pagado antes o después de su mes: la hoja lleva el día en que tocaba.
    fecha: enElMes ? p.fecha : p.vence, enOtroMes: enElMes ? null : p.fecha,
    automatico: c.debitoAutomatico === true, cuota: cuotaDe(c, p.vence ?? p.fecha),
    diferencia: cambiaElValor(c) && anterior && p.veces === 1 && anterior.veces === 1 ? { monto: p.monto - anterior.monto, mes: (anterior.vence ?? anterior.fecha).slice(0, 7) } : null,
  };
}

/**
 * Fijos en un mes. En el mes en curso, lo que quedó debiendo de antes también
 * falta; en otro mes, solo lo suyo.
 *
 * @param {{ compromisos?: Compromiso[], gastos?: object[], prefijoMes: string, hoyISO: string }} d
 * @returns {{ momento: 'antes'|'ahora'|'despues', hay: boolean, vencidos: object[], semana: object[], despues: object[],
 *   pagados: object[], noTocan: { c: Compromiso, id: string, fecha: string|null }[], pausados: Compromiso[], terminados: Compromiso[],
 *   falta: number, pagado: number, cuantos: number, hechos: number, cambian: Compromiso[], enMoneda: Compromiso[], proximo: { c: Compromiso, fecha: string }|null }}
 *   `cuantos` y `hechos` cuentan pagos: una quincena son dos. `proximo`: lo
 *   que sigue después de este mes.
 */
export function fijosDelMes({ compromisos = [], gastos = [], prefijoMes, hoyISO }) {
  const esteMes = hoyISO.slice(0, 7);
  const momento = prefijoMes === esteMes ? 'ahora' : prefijoMes < esteMes ? 'antes' : 'despues';
  const fin = _finDeMes(prefijoMes);
  const fijos = compromisos.filter(c => c?.tipo === 'fijo');
  const activos = fijos.filter(c => c.activo !== false);
  const pendientes = [];
  const pagados = [];
  const noTocan = [];
  const pausados = [];
  const terminados = [];
  for (const c of fijos) {
    const pagos = pagosHechos(c, gastos);
    const suyos = pagos.map((p, i) => [p, pagos[i - 1]]).filter(([p]) => p.fecha.startsWith(prefijoMes) || p.vence?.startsWith(prefijoMes));
    pagados.push(...suyos.map(([p, anterior]) => _pagado(c, p, prefijoMes, anterior)));
    if (c.activo === false) continue;
    const { fechas, cubiertas } = coberturaDeVencimientos(c, gastos, fin, { hoyISO });
    const faltan = fechas.slice(cubiertas).filter(f => momento === 'ahora' || f.startsWith(prefijoMes));
    pendientes.push(...faltan.map(f => _pendiente(c, f, hoyISO)));
    if (momento === 'antes') continue;
    const { estado } = etapaDelFijo(c, hoyISO);
    if (estado === 'pausado') { if (momento === 'ahora') pausados.push(c); continue; }
    if (faltan.length || suyos.length) continue;
    if (estado === 'terminado') { if (momento === 'ahora') terminados.push(c); continue; }
    const fecha = proximoDespuesDe(c, gastos, fin, hoyISO);
    if (fecha || !c.diaPago) noTocan.push({ c, id: c.id, fecha });
  }
  const porFecha = (a, b) => (a.fecha ?? '9999').localeCompare(b.fecha ?? '9999');
  pendientes.sort((a, b) => porFecha(a, b) || b.monto - a.monto);
  pagados.sort((a, b) => porFecha(b, a));
  noTocan.sort(porFecha);
  const hechos = pagados.reduce((s, p) => s + p.pago.veces, 0);
  const proximo = activos.map(c => ({ c, fecha: proximoDespuesDe(c, gastos, fin, hoyISO) })).filter(x => x.fecha).sort(porFecha)[0] ?? null;
  return {
    momento, hay: activos.length > 0 || pagados.length > 0,
    vencidos: pendientes.filter(p => p.dias < 0),
    semana: pendientes.filter(p => p.dias >= 0 && p.dias <= DIAS_DE_LA_SEMANA),
    despues: pendientes.filter(p => p.dias > DIAS_DE_LA_SEMANA),
    pagados, noTocan, pausados, terminados,
    falta: pendientes.reduce((s, p) => s + p.monto, 0),
    pagado: pagados.reduce((s, p) => s + p.monto, 0),
    cuantos: pendientes.length + hechos, hechos,
    cambian: [...new Set(pendientes.filter(p => p.estimado).map(p => p.c))],
    enMoneda: [...new Set(pendientes.filter(p => p.enMoneda).map(p => p.c))],
    proximo,
  };
}

// ── UN PAGO ──────────────────────────────────────────────────────

/**
 * Un fijo por dentro: qué le toca ahora y cómo va.
 * @param {Compromiso} c
 * @param {object[]} gastos
 * @param {{ hoyISO: string, prefijoMes?: string, pagoId?: string }} d `pagoId`: el pago que se quiere ver, aunque falte otro.
 * @returns {{ estado: 'vencido'|'falta'|'pagado'|'pausado'|'no-toca'|'termino', fecha: string|null, monto: number, estimado: boolean,
 *   pago: object|null, cuota: { n: number, total: number }|null, pagos: object[], vuelve: string|null, factura: object|null }} `factura`: la que espera ese pago.
 */
export function situacionDelPago(c, gastos, { hoyISO, prefijoMes = hoyISO.slice(0, 7), pagoId = '' }) {
  const m = fijosDelMes({ compromisos: [c], gastos, prefijoMes, hoyISO });
  const pagos = pagosHechos(c, gastos);
  const visto = pagoId ? m.pagados.find(p => p.pago.id === pagoId) : null;
  const [falta] = visto ? [] : [...m.vencidos, ...m.semana, ...m.despues];
  const base = { pagos, pago: null, cuota: null, factura: null, monto: Number(c.monto) || 0, estimado: esEstimado(c, null) };
  if (falta) return { ...base, estado: falta.dias < 0 ? 'vencido' : 'falta', fecha: falta.fecha, estimado: falta.estimado, cuota: falta.cuota, vuelve: null, factura: facturaQueEspera(c, falta.fecha) };
  const etapa = etapaDelFijo(c, hoyISO);
  const vuelve = proximoDespuesDe(c, gastos, _finDeMes(prefijoMes), hoyISO);
  if (etapa.estado === 'pausado' && !visto) return { ...base, estado: 'pausado', fecha: null, vuelve: _alReactivar(c, hoyISO) };
  const hecho = visto ?? m.pagados[0];
  const termino = !vuelve && Boolean(c.fechaFin);
  if (hecho) return { ...base, estado: 'pagado', fecha: hecho.pago.fecha, monto: hecho.monto, estimado: false, pago: hecho.pago, cuota: hecho.cuota, vuelve };
  if (termino) {
    const ultimo = pagos.at(-1) ?? null;
    return { ...base, estado: 'termino', fecha: ultimo?.fecha ?? c.fechaFin, monto: ultimo?.monto ?? base.monto, estimado: false, pago: ultimo, cuota: cuotaDe(c, c.fechaFin), vuelve: null };
  }
  return { ...base, estado: 'no-toca', fecha: vuelve, vuelve, estimado: esEstimado(c, vuelve), factura: facturaQueEspera(c, vuelve) };
}

/** Cuándo volvería a tocar si se reactivara hoy. */
function _alReactivar(c, hoyISO) {
  return ocurrenciasEnRango({ ...c, pausas: [] }, hoyISO, _masAnios(hoyISO, 2))[0] ?? null;
}

/** Los meses del año (0 a 11) en que toca. */
export function mesesQueToca(c, hoyISO) {
  const desde = proximoDespuesDe({ ...c, pausas: [], fechaFin: null }, [], hoyISO, hoyISO) ?? hoyISO;
  return [...new Set(ocurrenciasEnRango({ ...c, pausas: [], fechaFin: null }, desde, _masDias(_masAnios(desde, 1), -1)).map(f => Number(f.slice(5, 7)) - 1))].sort((a, b) => a - b);
}

/** Cuántos meses hay entre un pago y otro; 0 si no va por meses. */
export const MESES_DE = Object.freeze({ Mensual: 1, Bimestral: 2, Trimestral: 3, Semestral: 6, Anual: 12 });

/** El dinero del fondo que se iría en un pago, según lo libre. */
export function fondoQueUsa(monto, dinero) {
  if (!dinero || !(dinero.guardado > 0)) return null;
  const usa = Math.min(dinero.guardado, monto - Math.max(0, dinero.libre));
  return usa > 0 ? { usa, libre: monto - usa, queda: dinero.guardado - usa } : null;
}

/**
 * Lo que cambia en el fijo con otra fecha de pago. Lo pagado se queda como
 * está; con algo vencido no se cambia cada cuánto (ADR 189 D2).
 *
 * @param {Compromiso} c
 * @param {{ frecuencia: string, dia?: number, mes?: string, semana?: number }} nuevo `dia`, del mes; `mes` ('YYYY-MM'),
 *   cuándo vuelve uno de varios meses; `semana`, el día de la semana (0, domingo).
 * @param {{ gastos?: object[], hoyISO: string }} d
 * @returns {{ cambios: object } | { error: string }}
 */
export function cambiosDeCuando(c, { frecuencia, dia, mes, semana }, { gastos = [], hoyISO }) {
  const otra = frecuencia !== c.frecuencia;
  const meses = MESES_DE[frecuencia] ?? 0;
  const [anio, m] = (mes ?? hoyISO.slice(0, 7)).split('-').map(Number);
  const vuelve = mes && meses > 1 ? _diaEn(anio, m - 1, dia) : null;
  const deSemana = frecuencia === 'Semanal' && Number.isInteger(semana) ? _masDias(hoyISO, (semana - _fecha(hoyISO).getDay() + 7) % 7) : null;
  const otroCiclo = otra || (vuelve && vuelve !== proximoDespuesDe(c, gastos, _masDias(hoyISO, -1), hoyISO)) || (deSemana && _fecha(deSemana).getDay() !== _fecha(c.fechaInicio ?? hoyISO).getDay());
  if (!otroCiclo) {
    if (frecuencia === 'Semanal') return { cambios: {} };
    const cambios = { diaPago: dia };
    if (c.fechaInicio) cambios.fechaInicio = _diaEn(Number(c.fechaInicio.slice(0, 4)), Number(c.fechaInicio.slice(5, 7)) - 1, dia);
    if (c.fechaFin && c.cuotasTotal) cambios.fechaFin = _diaEn(Number(c.fechaFin.slice(0, 4)), Number(c.fechaFin.slice(5, 7)) - 1, dia);
    return { cambios };
  }
  if (vencimientosSinPagar(c, gastos, _masDias(hoyISO, -1)).pendientes.length) return { error: 'Tiene un pago vencido. Márcalo como pagado y después cambia cada cuánto se paga.' };
  const inicio = vuelve ?? deSemana;
  const pagos = pagosHechos(c, gastos);
  // El calendario nuevo no cuenta lo de antes: ni lo que se pagó hoy, si la próxima ya se eligió.
  const reinicio = pagos.length ? { reinicio: inicio && inicio > hoyISO ? _masDias(hoyISO, 1) : hoyISO } : {};
  return { cambios: { frecuencia, diaPago: deSemana ? Number(deSemana.slice(8)) : dia, fechaInicio: inicio, ...reinicio } };
}
