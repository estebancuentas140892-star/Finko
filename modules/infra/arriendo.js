/**
 * arriendo.js - cuánto puede subir un arriendo de vivienda al cumplir el año
 * ([ADR 297](../../docs/DECISIONS/297-el-tope-del-arriendo-con-el-ipc.md)).
 *
 * Ley 820 de 2003, art. 20: sube una vez al año, cuando se cumple el
 * contrato, y como máximo el IPC del año calendario anterior. Sirve igual al
 * arriendo que se paga (un fijo) y al que se cobra (un ingreso).
 *
 * Puro: sin DOM ni estado. El IPC va a mano en `constants.js`; sin la cifra
 * del año, el tope es null y nadie inventa uno.
 */

import { IPC_ARRIENDO_POR_ANIO } from '../core/constants.js';

/** El aviso sale estos días antes de que se cumpla el contrato. */
export const DIAS_ANTES = 30;
/** Y sigue estos días después, si no se ha resuelto. */
export const DIAS_DESPUES = 30;

const _dos = n => String(n).padStart(2, '0');
const _ultimoDia = (anio, mes) => new Date(anio, mes, 0).getDate();
const _dias = (desde, hasta) => {
  const [a, m, d] = desde.split('-').map(Number);
  const [b, n, e] = hasta.split('-').map(Number);
  return Math.round((Date.UTC(b, n - 1, e) - Date.UTC(a, m - 1, d)) / 86_400_000);
};

/** Lo que se anota como arriendo y no es una vivienda: la ley 820 no le pone tope. */
const _NO_ES_VIVIENDA = /\b(?:administraci[oó]n|local|oficina|bodega|parqueadero|garaje|consultorio)\b/i;

/** Un arriendo de vivienda, activo y en pesos: el fijo que se paga o el ingreso que se cobra. */
export function esArriendo(x) {
  if (x?.categoria !== 'Arriendo' || x.activo === false || x.noEsVivienda) return false;
  if (_NO_ES_VIVIENDA.test(`${x.descripcion ?? ''} ${x.nota ?? ''}`)) return false;
  if (x.tipo !== undefined && x.tipo !== 'fijo') return false;
  return !x.moneda && !(Number(x.cuotasTotal) > 0);
}

/** El mes en que empezó el contrato ('YYYY-MM'): el que dijo la persona o el del primer pago. null si no se sabe. */
export function mesDelContrato(x) {
  const mes = x?.contratoDesde ?? x?.fechaInicio?.slice(0, 7) ?? null;
  return /^\d{4}-\d{2}$/.test(mes ?? '') ? mes : null;
}

/** Cuándo se cumple cada año: el mes del contrato y el día en que se paga. null sin el mes. */
export function seCumple(x) {
  const mes = mesDelContrato(x);
  if (!mes) return null;
  return { mes: Number(mes.slice(5, 7)), dia: Number(x.diaPago) || Number(x.fechaInicio?.slice(8, 10)) || 1 };
}

/** El día que se dice: el 30 de febrero es el 28 (en un año bisiesto, el aumento cae el 29). */
export const diaQueSeDice = ({ mes, dia }) => Math.min(dia, _ultimoDia(2001, mes));

/** El IPC con que puede subir un arriendo en `anio`: el del año anterior. null si aún no está. */
export const ipcParaSubirEn = anio => IPC_ARRIENDO_POR_ANIO[anio - 1] ?? null;

/** Lo máximo: el valor más el IPC, en pesos enteros hacia abajo para no pasar de lo que permite la ley. */
export function topeDelArriendo(monto, ipc) {
  const base = Math.round(Number(monto) || 0);
  return base + Math.floor((base * Math.round(ipc * 10_000)) / 10_000);
}

/**
 * El aumento que viene o que acaba de pasar, si hoy cae cerca y la persona
 * no lo ha resuelto ese año. El primero llega al cumplir doce meses.
 *
 * El tope sale del valor de antes de la fecha: lo último que se pagó, si
 * quien llama lo sabe, y si no, el valor anotado. Así, si la persona ya
 * cambió el valor por otro lado, el tope no crece con él.
 *
 * @param {object} x El fijo o el ingreso.
 * @param {string} hoyISO 'YYYY-MM-DD'
 * @param {{ valorDeAntes?: (fecha: string) => number|null }} [o] Lo último que se pagó antes de esa fecha.
 * @returns {{ fecha: string, anio: number, ipc: number|null, tope: number|null, base: number, monto: number, yaCambio: boolean }|null}
 *   `ipc` y `tope` en null mientras el DANE no publique la cifra del año. `yaCambio`: el valor anotado ya no es el de antes.
 */
export function aumentoDelArriendo(x, hoyISO, { valorDeAntes = () => null } = {}) {
  if (!esArriendo(x)) return null;
  const cumple = seCumple(x);
  if (!cumple) return null;
  const desde = Number(mesDelContrato(x).slice(0, 4));
  const anioHoy = Number(hoyISO.slice(0, 4));
  for (const anio of [anioHoy - 1, anioHoy, anioHoy + 1]) {
    if (anio <= desde || Number(x.aumentoRevisado) === anio) continue;
    const fecha = `${anio}-${_dos(cumple.mes)}-${_dos(Math.min(cumple.dia, _ultimoDia(anio, cumple.mes)))}`;
    const faltan = _dias(hoyISO.slice(0, 10), fecha);
    if (faltan > DIAS_ANTES || faltan < -DIAS_DESPUES) continue;
    const ipc = ipcParaSubirEn(anio);
    const monto = Math.round(Number(x.monto) || 0);
    const base = Math.round(Number(valorDeAntes(fecha)) || 0) || monto;
    return { fecha, anio, ipc, tope: ipc === null ? null : topeDelArriendo(base, ipc), base, monto, yaCambio: base !== monto };
  }
  return null;
}
