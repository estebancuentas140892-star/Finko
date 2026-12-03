/**
 * agenda/listas.js - piezas del Calendario que comparten el escritorio y el
 * teléfono: la teja de cada evento y la frase de lo próximo (ADR 134 D2).
 *
 * Las listas del mes bajo el calendario del teléfono (ADR 134 D4) se fueron
 * con la agenda partida por tu próximo ingreso (ADR 211, agenda/telefono.js).
 *
 * Puede leer S. No puede mutarlo.
 */

import { S } from '../../core/state.js';
import { esc as _esc, fechaLegible, formateadorFecha } from '../../infra/utils.js';
import { tejaCategoria } from '../../infra/icons.js';
import { resolverMarca, tejaMarca } from '../../infra/marcas.js';
import { iconoDeCategoriaGasto } from '../../core/constants.js';
import { ICONO_TIPO } from '../compromisos/logic.js';
import { pendientesDePagoDelMes, eventosIngresosDelMes } from './logic.js';

const _DIA_CORTO = formateadorFecha('es-CO', { weekday: 'short', timeZone: 'UTC' });
const _DIA_LARGO = formateadorFecha('es-CO', { weekday: 'long', timeZone: 'UTC' });

/** "Mar", "Sáb": el día de la semana corto, con mayúscula y sin punto. */
function _diaSemana(iso, largo = false) {
  const t = (largo ? _DIA_LARGO : _DIA_CORTO).format(new Date(`${iso}T12:00:00Z`)).replace('.', '');
  return t.charAt(0).toUpperCase() + t.slice(1);
}

/**
 * La teja de un evento del calendario: la marca si el nombre la menciona, la
 * categoría de un gasto fijo, o el ícono de su tipo (mismo criterio que el
 * detalle del día, MK.2 y AG.2).
 *
 * @param {object} c compromiso o ingreso del mapa de eventos.
 * @returns {string}
 */
export function iconoEvento(c) {
  const tipo = c.tipo ?? 'fijo';
  if (tipo === 'ingreso') return tejaCategoria('i-saldo', 'ahorro');
  const marca = resolverMarca(`${c.descripcion ?? ''} ${c.nota ?? ''}`);
  if (marca) return tejaMarca(marca);
  const simbolo = tipo === 'fijo'
    ? (c.icono || (c.categoria ? iconoDeCategoriaGasto(c.categoria, S.categoriasPersonalizadas) : null))
    : null;
  return simbolo ? tejaCategoria(simbolo, 'presupuesto') : tejaCategoria(`i-${ICONO_TIPO[tipo] ?? 'recurring'}`, 'compromisos');
}

const _MESES_LARGOS = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio',
  'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];

/**
 * La frase de lo próximo (D2): "Lo próximo: Colegio, mañana. Tu siguiente
 * ingreso llega el 1 de dic." Solo para el mes en curso: el pago sin pagar
 * más cercano desde hoy y el ingreso que sigue, aunque caiga el mes que viene.
 *
 * Con `largo` dice el mes entero ("el 15 de diciembre"), como la banda del
 * teléfono (ADR 211 D2).
 *
 * @param {{ eventos: Record<number, any[]>, year: number, month: number, hoyISO: string, largo?: boolean }} p
 * @returns {string} '' si no hay nada que decir.
 */
export function fraseLoProximo({ eventos, year, month, hoyISO, largo = false }) {
  const mm = String(month + 1).padStart(2, '0');
  const prefijo = `${year}-${mm}`;
  const ultimo = new Date(year, month + 1, 0).getDate();
  const diaHoy = Number(hoyISO.slice(8, 10));
  const pendientes = pendientesDePagoDelMes(eventos, S.gastos ?? [], prefijo, `${prefijo}-${String(ultimo).padStart(2, '0')}`)
    .filter(p => p.dia >= diaHoy);
  const partes = [];
  if (pendientes.length > 0) {
    const p = pendientes[0];
    const cuando = p.dia === diaHoy ? 'hoy'
      : p.dia === diaHoy + 1 ? 'mañana'
        : `el ${_diaSemana(`${prefijo}-${String(p.dia).padStart(2, '0')}`, true).toLowerCase()} ${p.dia}`;
    partes.push(`Lo próximo: <strong>${_esc(p.descripcion)}, ${cuando}</strong>.`);
  }
  const ingresos = S.ingresos ?? [];
  const deEsteMes = Object.keys(eventosIngresosDelMes(ingresos, year, month)).map(Number).filter(d => d > diaHoy);
  let siguiente = null;
  if (deEsteMes.length > 0) {
    siguiente = `${prefijo}-${String(Math.min(...deEsteMes)).padStart(2, '0')}`;
  } else {
    const sy = month === 11 ? year + 1 : year;
    const sm = (month + 1) % 12;
    const delQueSigue = Object.keys(eventosIngresosDelMes(ingresos, sy, sm)).map(Number);
    if (delQueSigue.length > 0) {
      siguiente = `${sy}-${String(sm + 1).padStart(2, '0')}-${String(Math.min(...delQueSigue)).padStart(2, '0')}`;
    }
  }
  if (siguiente) {
    const fecha = largo
      ? `${Number(siguiente.slice(8, 10))} de ${_MESES_LARGOS[Number(siguiente.slice(5, 7)) - 1]}`
      : fechaLegible(siguiente);
    partes.push(`Tu siguiente ingreso llega el ${fecha}.`);
  }
  return partes.join(' ');
}
