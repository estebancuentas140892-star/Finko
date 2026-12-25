/**
 * infra/inicio.js - las cifras de Inicio y sus pagos del mes (INI.9, [ADR 270](../../docs/DECISIONS/270-inicio-por-niveles-en-el-telefono.md)).
 *
 * Una sola cuenta para toda la pantalla, sin DOM:
 *
 *   total        todo lo que suman tus cuentas activas
 *   guardado     lo que de ese dinero es tu fondo (vive dentro del saldo, ADR 020)
 *   usado        lo que ya se gastó del fondo: lo marcado que las cuentas no tienen
 *   libre        total - guardado
 *   pagos        lo vencido y lo que vence hasta el último día del mes
 *   queda        libre - pagos, sin contar lo que todavía no llega
 *   minimo       lo más bajo que llega a quedar yendo día por día, con cada
 *                ingreso fijo desde que llega; negativo es lo que falta (ADR 302)
 *
 * Metas y reservas no se restan: ese dinero ya salió del saldo (ADR 145).
 */

import { cuantoPuedesGastar, pagosPendientesDelMes } from './estado-obligacion.js';
import { calcularMontoTotalFondo } from '../dominio/ahorro/logic.js';
import { compromisosProximos } from '../dominio/compromisos/logic.js';
import { TOLERANCIA_INGRESO_PARECIDO } from '../dominio/tesoreria/logic/ingresos.js';
import { accesoAlFondo, fondoALaMano } from './plan-pagos.js';
import { FRECUENCIAS_DATABLES, ocurrenciasEnRango } from './vencimientos.js';

/** Días que Inicio mira aunque el mes se acabe antes. */
export const DIAS_A_LA_VISTA = 7;

// ── LO QUE TODAVÍA NO LLEGA (ADR 302) ────────────────────────────

/** Uno anotado sin decir de cuál ingreso es cuenta como ese a esta distancia de su día. */
const _DIAS_CERCA = 7;
const _dia = iso => Math.round(Date.UTC(...iso.slice(0, 10).split('-').map((n, i) => Number(n) - (i === 1 ? 1 : 0))) / 86_400_000);
const _iso = dia => new Date(dia * 86_400_000).toISOString().slice(0, 10);

/**
 * Los días de cobro que ya tienen su ingreso anotado. Cada anotado va con el
 * más cercano; si ese ya tenía uno, el que entró después es el siguiente, que
 * se adelantó. Nunca corre más de un cobro: uno de más en marzo no tapa el de hoy.
 */
function _yaLlegaron(i, puntuales, cobros, desde) {
  const parecido = p => Math.abs(Number(p.monto) - i.monto) <= i.monto * TOLERANCIA_INGRESO_PARECIDO;
  const suyos = puntuales.filter(p => /^\d{4}-\d{2}-\d{2}/.test(p?.fecha ?? '') && (p.ingresoId ? p.ingresoId === i.id : parecido(p)))
    .map(p => ({ dia: _dia(p.fecha), suyo: Boolean(p.ingresoId) }))
    .filter(p => p.dia >= desde)
    .sort((a, b) => a.dia - b.dia);
  const llegaron = new Set();
  const conUno = new Set();
  for (const p of suyos) {
    const lejos = c => Math.abs(c - p.dia);
    let k = cobros.reduce((mejor, c, n) => (lejos(c) < lejos(cobros[mejor]) ? n : mejor), 0);
    if (conUno.has(k) && p.dia > cobros[k]) k += 1;
    else conUno.add(k);
    if (cobros[k] !== undefined && (p.suyo || lejos(cobros[k]) <= _DIAS_CERCA)) llegaron.add(cobros[k]);
  }
  return llegaron;
}

/**
 * Los ingresos fijos que se esperan de hoy a `dias` días. Solo los que tienen
 * un día: uno por semana o variable no se sabe cuándo llega. El que ya debió
 * llegar y no está anotado tampoco cuenta.
 *
 * @param {{ ingresos?: import('../core/state.js').Ingreso[],
 *   ingresosPuntuales?: import('../core/state.js').IngresoPuntual[], hoyISO: string, dias: number }} datos
 * @returns {{ monto: number, dias: number }[]} por fecha; `dias` 0 es hoy.
 */
export function ingresosPorLlegar({ ingresos, ingresosPuntuales, hoyISO, dias }) {
  const hoy = _dia(hoyISO);
  return (ingresos ?? [])
    .filter(i => i?.id && i.activo !== false && Number(i.monto) > 0 && FRECUENCIAS_DATABLES.includes(i.frecuencia))
    .flatMap((i) => {
      // Desde un año atrás: lo anotado en su día se queda con ese cobro, no con el que viene.
      const cobros = ocurrenciasEnRango(i, _iso(hoy - 400), _iso(hoy + dias)).map(_dia);
      const llegaron = _yaLlegaron({ id: i.id, monto: Number(i.monto) }, ingresosPuntuales ?? [], cobros, hoy - 366);
      return cobros.filter(c => c >= hoy && !llegaron.has(c)).map(c => ({ monto: Number(i.monto), dias: c - hoy }));
    })
    .sort((a, b) => a.dias - b.dias);
}

/**
 * Lo más bajo que llega a quedar el dinero de hoy a `hasta` días, si cada
 * ingreso cuenta desde el día en que llega: solo puede pasar justo antes de un
 * ingreso o al final.
 *
 * @param {{ libre: number, llegan: { monto: number, dias: number }[], hasta: number,
 *   pagosHasta: (dias: number) => number }} datos
 * @returns {{ minimo: number, dias: number }} y a cuántos días pasa.
 */
export function loMasBajo({ libre, llegan, hasta, pagosHasta }) {
  const cortes = [...new Set(llegan.map(i => i.dias - 1).filter(d => d >= 0 && d < hasta)), hasta];
  return cortes
    .map(d => ({ minimo: Math.round(libre + llegan.filter(i => i.dias <= d).reduce((a, i) => a + i.monto, 0) - pagosHasta(d)), dias: d }))
    .reduce((a, b) => (b.minimo < a.minimo ? b : a));
}

/** "hasta el 14" o "de hoy": los pagos que no alcanzan. */
export const cualesPagos = ({ minimoEl, ultimoDia, dias }) => (minimoEl === ultimoDia - dias + 1 ? 'de hoy' : `hasta el ${minimoEl}`);

/** ¿Lo que falta ya cuenta algún ingreso por llegar? */
export const yaCuentaIngresos = ({ llegan, minimoEl }) => llegan.some(d => d <= minimoEl);

/** "tu ingreso del 30" o, si son varios, "lo que te llega antes". */
export function conQueAlcanza({ llegan, ultimoDia, dias }) {
  if (llegan.length !== 1) return 'lo que te llega antes';
  return llegan[0] === ultimoDia - dias + 1 ? 'tu ingreso de hoy' : `tu ingreso del ${llegan[0]}`;
}

// ── LAS CIFRAS ───────────────────────────────────────────────────

/**
 * @param {{ disponible: number, ahorro?: import('../core/state.js').Ahorro,
 *   compromisos?: import('../core/state.js').Compromiso[],
 *   gastos?: import('../core/state.js').Gasto[], ingresos?: import('../core/state.js').Ingreso[],
 *   ingresosPuntuales?: import('../core/state.js').IngresoPuntual[], hoyISO: string }} datos
 *   Quien lee `minimo` pasa también los ingresos; sin ellos es igual a `queda`.
 * @returns {{ total: number, guardado: number, usado: number, aLaMano: boolean,
 *   acceso: 'mano'|'banco'|'fecha'|'', accesoHasta: string|null, libre: number, pagos: number,
 *   queda: number, minimo: number, minimoEl: number, llegan: number[], dias: number, porDia: number,
 *   ultimoDia: number, conPagos: boolean } | null}
 *   `disponible` llega como la suma de las cuentas; `aLaMano`: el fondo se puede usar hoy.
 *   `conPagos`: hay un fijo o una deuda anotados. `minimoEl` y `llegan`: días de este mes.
 */
export function dineroDeInicio({ disponible, ahorro, compromisos, gastos, ingresos, ingresosPuntuales, hoyISO }) {
  const total = Number(disponible) || 0;
  const fondo = ahorro?.fondoEmergencia;
  const marcado = fondo?.activo ? calcularMontoTotalFondo(fondo.montoActual, ahorro.aportes) : 0;
  // El fondo no puede ser más que el dinero que hay.
  const guardado = Math.min(marcado, Math.max(0, total));
  const usado = marcado - guardado;
  const libre = total - guardado;
  const r = cuantoPuedesGastar({ disponible: libre, compromisos, gastos, hoyISO });
  if (!r) return null;
  const aLaMano = guardado === 0 || fondoALaMano(fondo, hoyISO);
  const hoy = Number(hoyISO.slice(8));
  const hasta = r.dias - 1;
  const llegan = r.pagos > 0 ? ingresosPorLlegar({ ingresos, ingresosPuntuales, hoyISO, dias: hasta }) : [];
  const bajo = loMasBajo({
    libre, llegan, hasta,
    pagosHasta: d => (d === hasta ? r.pagos : pagosPendientesDelMes(compromisos, gastos, hoyISO.slice(0, 7), `${hoyISO.slice(0, 8)}${String(hoy + d).padStart(2, '0')}`)
      .reduce((a, p) => a + (Number(p.monto) || 0), 0)),
  });
  return {
    total, guardado, usado, aLaMano,
    acceso: accesoAlFondo(fondo, hoyISO), accesoHasta: fondo?.accesoHasta ?? null, libre, pagos: r.pagos, queda: r.libre, dias: r.dias, porDia: r.porDia,
    minimo: bajo.minimo, minimoEl: hoy + bajo.dias, llegan: llegan.map(i => hoy + i.dias),
    ultimoDia: hoy + hasta,
    conPagos: (compromisos ?? []).some(c => c.activo !== false),
  };
}

/**
 * Lo que va en grande en la portada (ADR 314), igual en los tres niveles: lo que
 * se puede gastar o, si no alcanza, lo que falta. Cuando alcanza sin que sobre,
 * lo dice en palabras: nunca se lee "Puedes gastar $0". Sin nada que gastar ni
 * que pagar queda el total.
 *
 * @param {ReturnType<typeof dineroDeInicio>} dinero
 * @returns {'gastar'|'falta'|'alcanza'|'total'}
 */
export function portadaDeInicio(dinero) {
  if (dinero?.pagos > 0 && dinero.minimo < 0) return 'falta';
  if (dinero?.queda > 0) return 'gastar';
  return dinero?.pagos > 0 ? 'alcanza' : 'total';
}

/** Hasta cuándo son los pagos del mes: "hasta el 31" o, el último día, "de hoy". */
export const hastaFinDeMes = ({ ultimoDia, dias }) => (dias > 1 ? `hasta el ${ultimoDia}` : 'de hoy');

/**
 * El rótulo y la cifra grande de la portada. Sin `monto`, `frase` ocupa su lugar.
 * @param {ReturnType<typeof dineroDeInicio>} dinero
 * @returns {{ rotulo: string, monto?: number, frase?: string }}
 */
export function cifraDeInicio(dinero) {
  switch (portadaDeInicio(dinero)) {
    case 'gastar': return { rotulo: 'Puedes gastar', monto: dinero.queda };
    case 'falta': return { rotulo: 'Te faltan', monto: -dinero.minimo };
    case 'alcanza': return { rotulo: `Para tus pagos ${hastaFinDeMes(dinero)}`, frase: dinero.queda === 0 ? 'Te alcanza justo' : 'Te alcanza' };
    default: return { rotulo: 'En total tienes', monto: dinero?.total ?? 0 };
  }
}

/**
 * Los pagos que Inicio muestra. `ahora` es lo vencido y lo de hoy; `delMes`,
 * lo que vence de mañana al último día; `despues`, lo del otro mes que cae en
 * los próximos días. `ahora` y `delMes` suman los `pagos` de
 * `dineroDeInicio()`: lo que se lee en la lista es lo que se descontó.
 *
 * @param {{ compromisos?: import('../core/state.js').Compromiso[],
 *   gastos?: import('../core/state.js').Gasto[], hoyISO: string }} datos
 * @returns {{ ahora: object[], delMes: object[], despues: object[] }}
 *   Cada pago: `{ id, descripcion, monto, dias }` (`dias` negativo si venció).
 */
export function pagosDeInicio({ compromisos = [], gastos = [], hoyISO }) {
  const [anio, mes, dia] = hoyISO.split('-').map(Number);
  const prefijo = hoyISO.slice(0, 7);
  const ultimo = new Date(anio, mes, 0).getDate();
  const faltan = ultimo - dia;
  const ahora = pagosPendientesDelMes(compromisos, gastos, prefijo, hoyISO)
    .map(p => ({ id: p.id, descripcion: p.descripcion, monto: Number(p.monto) || 0, dias: p.diasRestantes }))
    // Como en la hoja del pago: lo más atrasado primero y, el mismo día, lo de más valor.
    .sort((a, b) => a.dias - b.dias || b.monto - a.monto);
  const yaVa = new Map(ahora.map(p => [p.id, p.monto]));
  const proximos = compromisosProximos(compromisos, Math.max(faltan, DIAS_A_LA_VISTA), new Date(anio, mes - 1, dia), gastos);
  const fecha = new Map(proximos.map(c => [c.id, c.diasRestantes]));

  // Un fijo con lo de hoy y otro cobro este mes (quincenal, semanal) sale dos
  // veces: lo de ahora y lo que falta.
  const delMes = pagosPendientesDelMes(compromisos, gastos, prefijo, `${prefijo}-${String(ultimo).padStart(2, '0')}`)
    .map(p => ({
      id: p.id, descripcion: p.descripcion,
      monto: (Number(p.monto) || 0) - (yaVa.get(p.id) ?? 0),
      dias: Math.min(faltan, Math.max(1, fecha.get(p.id) ?? p.dia - dia)),
    }))
    .filter(p => p.monto > 0)
    .sort((a, b) => a.dias - b.dias);

  const despues = proximos
    .filter(c => c.diasRestantes > faltan)
    .map(c => ({ id: c.id, descripcion: c.descripcion, monto: Number(c.monto ?? c.cuotaMensual) || 0, dias: c.diasRestantes }));
  return { ahora, delMes, despues };
}
