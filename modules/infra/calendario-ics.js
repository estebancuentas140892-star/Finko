/**
 * infra/calendario-ics.js - los pagos de Finko en el calendario del teléfono
 * (MEJ.6, [ADR 235](../../docs/DECISIONS/235-recordatorios-en-el-calendario-del-telefono.md)).
 *
 * Finko no tiene servidor y un service worker no puede leer `localStorage`
 * (ADR 066 D1): con la app cerrada no tiene cómo avisar. El calendario del
 * teléfono sí: avisa a su hora con la app cerrada, en iPhone y en Android, sin
 * permisos ni cuenta. Este módulo arma el archivo `.ics` (RFC 5545) con un
 * evento por vencimiento y su alarma.
 *
 * Un evento por fecha y no una regla de repetición (D2): las fechas salen de
 * `vencimientosDesde()`, la misma regla del Calendario y de "Por pagar" (el 31
 * que cae en 30, el quincenal, el bimestral en su ciclo, la fecha del primer
 * pago). Una `RRULE` reimplementaría esa regla en el formato de otro.
 *
 * Puro: sin DOM y sin `S` (salvo `f()`, que lee la preferencia de centavos).
 * La entrega del archivo vive en `config/index.js`.
 */

import { compromisosActivos, esDeuda, vencimientosDesde } from '../dominio/compromisos/logic.js';
import { f } from './utils.js';

/** Cuántos días hacia adelante entran en el archivo (D2): un año. */
export const DIAS_EN_CALENDARIO = 365;

/** Con cuánta anticipación avisa el calendario (D3). El primero es el sugerido. */
export const AVISOS_PREVIOS = Object.freeze([
  Object.freeze({ dias: 1, label: 'Un día antes' }),
  Object.freeze({ dias: 0, label: 'El mismo día' }),
  Object.freeze({ dias: 3, label: 'Tres días antes' }),
]);

/** Hora sugerida del aviso (D3). */
export const HORA_AVISO = '08:00';

/**
 * Los vencimientos que van al calendario: gastos fijos y deudas activas, sin
 * las deudas saldadas ni los fijos diarios (365 alarmas al año serían ruido,
 * no un recordatorio).
 *
 * @param {import('../core/state.js').Compromiso[]} compromisos
 * @param {Date} [hoy=new Date()]
 * @returns {Array<{ id: string, fecha: string, nombre: string, monto: number }>}
 *   En orden cronológico.
 */
export function vencimientosParaCalendario(compromisos, hoy = new Date()) {
  const out = [];
  for (const c of compromisosActivos(Array.isArray(compromisos) ? compromisos : [])) {
    if (c.frecuencia === 'Diario') continue;
    const deuda = esDeuda(c.tipo);
    if (deuda && c.saldoTotal != null && Number(c.saldoTotal) <= 0) continue;
    const monto  = Number(deuda ? c.cuotaMensual : c.monto) || 0;
    const nombre = String(c.descripcion ?? '').trim() || (deuda ? 'tu deuda' : 'tu gasto fijo');
    for (const { fecha } of vencimientosDesde(c, hoy, DIAS_EN_CALENDARIO)) {
      out.push({ id: String(c.id), fecha, nombre, monto });
    }
  }
  return out.sort((a, b) => a.fecha.localeCompare(b.fecha) || a.nombre.localeCompare(b.nombre));
}

/**
 * Arma el `.ics` de los vencimientos.
 *
 * @param {ReturnType<typeof vencimientosParaCalendario>} vencimientos
 * @param {object} [opciones]
 * @param {string} [opciones.hora='08:00'] 'HH:MM' del aviso, hora local.
 * @param {number} [opciones.avisoDias=1] Días antes en que suena la alarma.
 * @param {boolean} [opciones.conMonto=true] false con el ojo o el candado
 *   puestos (D4, como la notificación del ADR 144 D1).
 * @param {Date} [opciones.ahora=new Date()] Sello `DTSTAMP`.
 * @returns {string} Texto con fin de línea CRLF.
 */
export function generarICS(vencimientos, { hora = HORA_AVISO, avisoDias = 1, conMonto = true, ahora = new Date() } = {}) {
  const [hh, mm] = _hora(hora);
  const dias = Number.isInteger(avisoDias) && avisoDias >= 0 ? avisoDias : 1;
  const sello = ahora.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
  const lineas = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Finko//Recordatorios de pagos//ES',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'X-WR-CALNAME:Pagos de Finko',
  ];
  for (const v of vencimientos) {
    const fecha = v.fecha.replace(/-/g, '');
    const titulo = conMonto && v.monto > 0 ? `Pagar ${v.nombre}: ${f(v.monto)}` : `Pagar ${v.nombre}`;
    lineas.push(
      'BEGIN:VEVENT',
      `UID:${_texto(v.id)}-${fecha}@finko`,
      `DTSTAMP:${sello}`,
      // Hora flotante: suena a esa hora donde esté el teléfono (D3).
      `DTSTART:${fecha}T${hh}${mm}00`,
      'DURATION:PT15M',
      `SUMMARY:${_texto(titulo)}`,
      `DESCRIPTION:${_texto('Recordatorio de Finko. Cuando pagues, regístralo en Finko.')}`,
      'TRANSP:TRANSPARENT',
      'BEGIN:VALARM',
      'ACTION:DISPLAY',
      `DESCRIPTION:${_texto(titulo)}`,
      `TRIGGER:${dias === 0 ? 'PT0M' : `-P${dias}D`}`,
      'END:VALARM',
      'END:VEVENT',
    );
  }
  lineas.push('END:VCALENDAR');
  return lineas.map(_plegar).join('\r\n') + '\r\n';
}

/** Nombre del archivo: con la fecha, para no pisar uno viejo sin saberlo. */
export function nombreArchivoICS(hoyISO) {
  return `finko-pagos-${hoyISO}.ics`;
}

// ── INTERNAS ─────────────────────────────────────────────────────

/** 'HH:MM' válida o la sugerida. */
function _hora(hora) {
  const m = /^(\d{2}):(\d{2})$/.exec(String(hora ?? ''));
  if (!m || Number(m[1]) > 23 || Number(m[2]) > 59) return _hora(HORA_AVISO);
  return [m[1], m[2]];
}

/** Escapa un valor TEXT (RFC 5545 3.3.11). */
function _texto(s) {
  return String(s)
    .replace(/\\/g, '\\\\')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
    .replace(/\r?\n/g, '\\n');
}

/**
 * Pliega una línea a 75 octetos (RFC 5545 3.1): la continuación empieza con
 * un espacio. Cuenta bytes UTF-8 y no corta un carácter por la mitad.
 */
function _plegar(linea) {
  const enc = new TextEncoder();
  if (enc.encode(linea).length <= 75) return linea;
  const partes = [];
  let actual = '';
  let bytes = 0;
  let limite = 75;
  for (const ch of linea) {
    const n = enc.encode(ch).length;
    if (bytes + n > limite) {
      partes.push(actual);
      actual = '';
      bytes = 0;
      limite = 74; // el espacio inicial ocupa un octeto
    }
    actual += ch;
    bytes += n;
  }
  partes.push(actual);
  return partes.join('\r\n ');
}
