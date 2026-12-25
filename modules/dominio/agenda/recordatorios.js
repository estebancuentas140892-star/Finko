/**
 * agenda/recordatorios.js - tus recordatorios (MEJ.6c,
 * [ADR 292](../../../docs/DECISIONS/292-tus-recordatorios.md)).
 *
 * Un recordatorio es algo que la persona quiere que le avisen: un concepto,
 * una fecha, una hora, cada cuánto se repite y cuántos días antes avisar.
 * Es para lo que no es un pago (una cita, renovar el SOAT): los pagos ya
 * avisan solos y van al calendario del teléfono desde Ajustes (ADR 237).
 *
 * Las fechas salen del mismo motor que los pagos (`infra/vencimientos.js`):
 * un recordatorio "cada mes el 31" cae el 30 en abril, como un pago fijo, y
 * uno "cada quincena el 5" cae el 5 y el 20. Así el Calendario, Por resolver
 * y el archivo para el calendario del teléfono dicen las mismas fechas.
 *
 * Puro: no lee `S`, no toca el DOM; la fecha de hoy entra como argumento.
 */

import { ocurrenciasEnMes, ocurrenciasEnRango } from '../../infra/vencimientos.js';
import { DIAS_EN_CALENDARIO } from '../../infra/calendario-ics.js';
import { fechaVencimientoInversion, nombreDeInversion } from '../inversiones/logic.js';

/** Cada cuánto se repite, en el orden de la hoja. `frecuencia` es la del motor de fechas. */
export const REPETICIONES = Object.freeze([
  Object.freeze({ id: 'una-vez',   texto: 'Una vez',       cada: '',              frecuencia: 'Única vez' }),
  Object.freeze({ id: 'semanal',   texto: 'Cada semana',   cada: 'cada semana',   frecuencia: 'Semanal' }),
  Object.freeze({ id: 'quincenal', texto: 'Cada quincena', cada: 'cada quincena', frecuencia: 'Quincenal' }),
  Object.freeze({ id: 'mensual',   texto: 'Cada mes',      cada: 'cada mes',      frecuencia: 'Mensual' }),
  Object.freeze({ id: 'anual',     texto: 'Cada año',      cada: 'cada año',      frecuencia: 'Anual' }),
]);

/** Cuántos días antes avisar, en el orden de la hoja. */
export const ANTICIPACIONES = Object.freeze([
  Object.freeze({ dias: 0, texto: 'El mismo día' }),
  Object.freeze({ dias: 1, texto: '1 día antes' }),
  Object.freeze({ dias: 3, texto: '3 días antes' }),
  Object.freeze({ dias: 7, texto: '7 días antes' }),
]);

/** La hora con la que arranca la hoja: la de la mañana, antes de salir. */
export const HORA_POR_DEFECTO = '08:00';

/** El concepto más largo que se guarda. */
export const MAX_CONCEPTO = 60;

const _RX_FECHA = /^(\d{4})-(\d{2})-(\d{2})$/;
const _RX_HORA = /^([01]\d|2[0-3]):([0-5]\d)$/;
const _DIA_MS = 86_400_000;

const _repeticion = (id) => REPETICIONES.find(r => r.id === id) ?? null;

/** Días entre dos fechas 'YYYY-MM-DD' (b - a), sin horas ni cambios de hora. */
function _dias(aISO, bISO) {
  const a = _RX_FECHA.exec(aISO);
  const b = _RX_FECHA.exec(bISO);
  if (!a || !b) return NaN;
  return Math.round((Date.UTC(+b[1], +b[2] - 1, +b[3]) - Date.UTC(+a[1], +a[2] - 1, +a[3])) / _DIA_MS);
}

/** 'YYYY-MM-DD' más `n` días. */
function _sumarDias(iso, n) {
  const m = _RX_FECHA.exec(iso);
  const d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3] + n));
  return d.toISOString().slice(0, 10);
}

/** ¿La fecha existe en el calendario? ("2026-02-30" no). */
function _fechaValida(iso) {
  const m = _RX_FECHA.exec(String(iso ?? ''));
  if (!m) return false;
  const d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
  return d.getUTCFullYear() === +m[1] && d.getUTCMonth() === +m[2] - 1 && d.getUTCDate() === +m[3];
}

/**
 * El recordatorio con la forma de un pago, para el motor de fechas: el día
 * del mes, la frecuencia y el primer día (nada cae antes de él).
 *
 * @param {Recordatorio} r
 * @returns {{ diaPago: number, frecuencia: string, fechaInicio: string, fechaCreacion: string }|null}
 */
export function comoItemDeFechas(r) {
  if (!r || !_fechaValida(r.fecha)) return null;
  const rep = _repeticion(r.repeticion) ?? _repeticion('una-vez');
  return { diaPago: +r.fecha.slice(8, 10), frecuencia: rep.frecuencia, fechaInicio: r.fecha, fechaCreacion: r.fecha };
}

/**
 * Los días de un mes en que cae un recordatorio.
 *
 * @param {Recordatorio} r
 * @param {number} year
 * @param {number} month 0 a 11.
 * @returns {number[]}
 */
export function diasDelRecordatorio(r, year, month) {
  const item = comoItemDeFechas(r);
  return item ? ocurrenciasEnMes(item, year, month) : [];
}

/**
 * Los recordatorios de un mes, por día, cada día ordenado por hora.
 *
 * @param {Recordatorio[]} lista
 * @param {number} year
 * @param {number} month 0 a 11.
 * @returns {Record<number, Array<Recordatorio & { dia: number }>>}
 */
export function recordatoriosDelMes(lista, year, month) {
  /** @type {Record<number, Array<Recordatorio & { dia: number }>>} */
  const porDia = {};
  for (const r of Array.isArray(lista) ? lista : []) {
    for (const dia of diasDelRecordatorio(r, year, month)) {
      (porDia[dia] ??= []).push({ ...r, dia });
    }
  }
  for (const d of Object.keys(porDia)) porDia[d].sort((a, b) => String(a.hora).localeCompare(String(b.hora)));
  return porDia;
}

/** Las inversiones con monto y fecha de vencimiento, cada una con su fecha. */
function _conVencimiento(inversiones) {
  return (Array.isArray(inversiones) ? inversiones : [])
    .filter(i => Number(i?.monto) > 0)
    .map(inv => ({ inv, fecha: fechaVencimientoInversion(inv) }))
    .filter(x => x.fecha !== null);
}

/** Si alguna inversión tiene una fecha que mostrar en el Calendario. */
export const hayVencimientos = inversiones => _conVencimiento(inversiones).length > 0;

/**
 * Lo que va en el Calendario además de los pagos: los recordatorios propios y
 * el día en que vence cada inversión (BUG-047). Ese sale de la inversión, con
 * `inversionId`: no se guarda, no se cambia acá y no aparece en "Tus
 * recordatorios".
 *
 * @param {Recordatorio[]} lista
 * @param {object[]} inversiones `S.inversiones`.
 * @param {number} year
 * @param {number} month 0 a 11.
 * @param {string} hoyISO 'YYYY-MM-DD': dice si vence o si ya venció.
 * @returns {ReturnType<typeof recordatoriosDelMes>}
 */
export function avisosDelMes(lista, inversiones, year, month, hoyISO) {
  const porDia = recordatoriosDelMes(lista, year, month);
  const prefijo = `${year}-${String(month + 1).padStart(2, '0')}-`;
  for (const { inv, fecha } of _conVencimiento(inversiones)) {
    if (!fecha.startsWith(prefijo)) continue;
    const dia = Number(fecha.slice(8, 10));
    const vencida = fecha < hoyISO;
    (porDia[dia] ??= []).unshift({ id: `vence:${inv.id}`, inversionId: inv.id, vencida, concepto: `${nombreDeInversion(inv)} ${vencida ? 'venció' : 'vence'}`, fecha, dia });
  }
  return porDia;
}

/**
 * La próxima fecha del recordatorio desde `desdeISO` (incluido), o null si
 * ya pasó (uno de una vez) o no tiene fecha válida.
 *
 * @param {Recordatorio} r
 * @param {string} desdeISO 'YYYY-MM-DD'.
 * @returns {string|null}
 */
export function proximaFecha(r, desdeISO) {
  const item = comoItemDeFechas(r);
  if (!item || !_fechaValida(desdeISO)) return null;
  // Un año y una semana alcanzan para cualquier repetición, la anual incluida.
  return ocurrenciasEnRango(item, desdeISO, _sumarDias(desdeISO, 372))[0] ?? null;
}

/**
 * Lo que hay que avisar hoy: cada recordatorio cuya próxima fecha está
 * dentro de sus días de aviso (el mismo día, o 1, 3 o 7 días antes). Lo más
 * cercano primero y, el mismo día, por hora.
 *
 * @param {Recordatorio[]} lista
 * @param {string} hoyISO 'YYYY-MM-DD'.
 * @returns {Array<{ recordatorio: Recordatorio, fecha: string, dias: number }>}
 */
export function recordatoriosParaAvisar(lista, hoyISO) {
  if (!_fechaValida(hoyISO)) return [];
  const out = [];
  for (const r of Array.isArray(lista) ? lista : []) {
    const fecha = proximaFecha(r, hoyISO);
    if (!fecha) continue;
    const dias = _dias(hoyISO, fecha);
    const antes = Number(r.anticipacion) || 0;
    if (dias >= 0 && dias <= antes) out.push({ recordatorio: r, fecha, dias });
  }
  return out.sort((a, b) => a.dias - b.dias || String(a.recordatorio.hora).localeCompare(String(b.recordatorio.hora)));
}

/**
 * Revisa lo que llega de la hoja. Devuelve el recordatorio limpio o los
 * errores por campo, en palabras para la persona.
 *
 * @param {{ concepto?: unknown, fecha?: unknown, hora?: unknown, repeticion?: unknown, anticipacion?: unknown }} datos
 * @returns {{ ok: true, valor: Omit<Recordatorio, 'id'|'fechaCreacion'|'version'> } | { ok: false, errores: Record<string, string> }}
 */
export function validarRecordatorio(datos) {
  const concepto = String(datos?.concepto ?? '').trim().replace(/\s+/g, ' ');
  const fecha = String(datos?.fecha ?? '');
  const hora = String(datos?.hora ?? '') || HORA_POR_DEFECTO;
  const errores = {};
  if (!concepto) errores.concepto = 'Escribe qué quieres recordar.';
  else if (concepto.length > MAX_CONCEPTO) errores.concepto = `Usa hasta ${MAX_CONCEPTO} letras.`;
  if (!_fechaValida(fecha)) errores.fecha = 'Elige el día.';
  if (!_RX_HORA.test(hora)) errores.hora = 'Elige la hora.';
  if (Object.keys(errores).length) return { ok: false, errores };
  const anticipacion = ANTICIPACIONES.some(a => a.dias === Number(datos?.anticipacion)) ? Number(datos.anticipacion) : 0;
  return {
    ok: true,
    valor: {
      concepto,
      fecha,
      hora,
      repeticion: _repeticion(String(datos?.repeticion ?? ''))?.id ?? 'una-vez',
      anticipacion,
    },
  };
}

/** "08:00" → "8:00 a. m."; "13:30" → "1:30 p. m.". */
export function horaLegible(hora) {
  const m = _RX_HORA.exec(String(hora ?? ''));
  if (!m) return '';
  const h = +m[1];
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${m[2]} ${h < 12 ? 'a. m.' : 'p. m.'}`;
}

/** "8:00 a. m., cada mes" o "8:00 a. m." si es de una vez. */
export function textoCuando(r) {
  const cada = _repeticion(r?.repeticion)?.cada ?? '';
  const hora = horaLegible(r?.hora);
  return [hora, cada].filter(Boolean).join(', ');
}

/** "Te avisa el mismo día" o "Te avisa 3 días antes y el mismo día". */
export function textoAviso(r) {
  const n = Number(r?.anticipacion) || 0;
  if (n === 0) return 'Te avisa el mismo día';
  return `Te avisa ${n === 1 ? '1 día' : `${n} días`} antes y el mismo día`;
}

/** "hoy", "mañana" o "en 3 días". */
export function textoFaltan(dias) {
  const d = Number(dias) || 0;
  if (d <= 0) return 'hoy';
  if (d === 1) return 'mañana';
  return `en ${d} días`;
}

// ── PARA EL CALENDARIO DEL TELÉFONO ─────────────────────────────

/**
 * Los eventos del archivo de calendario de un recordatorio: uno por fecha del
 * próximo año, con la alarma de los días antes y la del mismo día. Una fecha
 * por evento y no una regla de repetición, como los pagos (ADR 237 D2): el
 * 31 que cae en 30 y la quincena salen del mismo motor que el Calendario.
 * Sin montos ni cuentas: el calendario se ve fuera de Finko (ADR 144).
 *
 * @param {Recordatorio} r
 * @param {string} hoyISO 'YYYY-MM-DD' desde donde contar.
 * @returns {Array<import('../../infra/calendario-ics.js').EventoICS>}
 */
export function eventosDelRecordatorio(r, hoyISO) {
  const item = comoItemDeFechas(r);
  if (!item || !_RX_FECHA.test(String(hoyISO ?? ''))) return [];
  const antes = Number(r.anticipacion) || 0;
  const hora = _RX_HORA.test(String(r.hora)) ? r.hora : HORA_POR_DEFECTO;
  return ocurrenciasEnRango(item, hoyISO, _sumarDias(hoyISO, DIAS_EN_CALENDARIO)).map(fecha => ({
    uid: `${r.id}-${fecha.replace(/-/g, '')}@finko`,
    fecha,
    hora,
    titulo: r.concepto,
    descripcion: 'Recordatorio de Finko.',
    alarmasDias: antes > 0 ? [antes, 0] : [0],
    secuencia: Number(r.version) || 0,
  }));
}

/**
 * @typedef {object} Recordatorio
 * @property {string} id
 * @property {string} concepto      Lo que hay que recordar, escrito por la persona.
 * @property {string} fecha         'YYYY-MM-DD': el primer día.
 * @property {string} hora          'HH:MM'.
 * @property {'una-vez'|'semanal'|'quincenal'|'mensual'|'anual'} repeticion
 * @property {0|1|3|7} anticipacion Días antes del aviso.
 * @property {string} fechaCreacion ISO (la pone `infra/crud.js`).
 * @property {number} version       Sube con cada cambio: el calendario lo usa para actualizar.
 */
