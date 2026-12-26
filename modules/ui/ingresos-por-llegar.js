/**
 * ingresos-por-llegar.js - "¿Ya te llegó?" en Inicio ([ADR 292](../../docs/DECISIONS/292-el-mas-segun-la-seccion.md)).
 *
 * Un ingreso que se anotó con "Todavía no" no suma a ninguna cuenta. El día en
 * que se esperaba, "Por resolver" pregunta si llegó: con "Sí" se anota y la
 * cuenta sube; con "Todavía no", vuelve a preguntar al otro día.
 *
 * `ingresosPorLlegar()` es pura.
 */

import { S, EventBus } from '../core/state.js';
import { editar } from '../infra/crud.js';
import { save } from '../core/storage.js';
import { f, hoy } from '../infra/utils.js';
import { inicioDeVencimientos, ocurrenciasEnRango } from '../infra/vencimientos.js';
import { fechaLarga } from '../dominio/compromisos/fijos-textos.js';
import { anotarIngreso } from '../dominio/tesoreria/acciones/ingresos.js';
import { montosOcultos } from '../infra/privacidad.js';
import { registrarAccion } from './actions.js';
import { abrirMano } from './mano.js';
import { mostrarToast } from './toast.js';

/** Hasta cuándo se pregunta por uno que no llegó. */
const DIAS_QUE_ESPERA = 31;
/** Si se anotó estos días antes de la fecha, ya era ese. */
const DIAS_ANTES = 3;

const _mas = (iso, n) => { const [a, m, d] = iso.split('-').map(Number); return new Date(Date.UTC(a, m - 1, d + n)).toISOString().slice(0, 10); };

/** El último día en que tocaba y no se ha anotado, o null. */
function _fechaSinLlegar(ingreso, puntuales, hoyISO) {
  const inicio = inicioDeVencimientos(ingreso) ?? hoyISO;
  const desde = _mas(hoyISO, -DIAS_QUE_ESPERA);
  const fecha = ocurrenciasEnRango(ingreso, inicio > desde ? inicio : desde, hoyISO).at(-1);
  if (!fecha) return null;
  return puntuales.some(p => p.ingresoId === ingreso.id && p.fecha >= _mas(fecha, -DIAS_ANTES)) ? null : fecha;
}

/**
 * Los ingresos que ya debían haber llegado, como pendientes de "Por resolver".
 * @param {object} state
 * @param {string} hoyISO
 */
export function ingresosPorLlegar(state, hoyISO) {
  return (state.ingresos ?? []).flatMap((i) => {
    if (!i.porConfirmar || i.activo === false || state.config?.ingresoTodavia?.[i.id] === hoyISO) return [];
    const fecha = _fechaSinLlegar(i, state.ingresosPuntuales ?? [], hoyISO);
    if (!fecha) return [];
    return [{
      clave: `llega:${i.id}`, tono: '', icono: 'ingresos', que: i.descripcion || 'Tu ingreso',
      pasa: `${fecha === hoyISO ? 'llega hoy' : `llegaba el ${fechaLarga(fecha, hoyISO)}`}. ¿Ya te llegó?`,
      sub: 'Todavía no suma a tu dinero.', monto: Number(i.monto) || 0,
      botones: [
        { texto: 'Todavía no', largo: `Todavía no me llega: ${i.descripcion}`, accion: 'ingreso-todavia', datos: { id: i.id } },
        { texto: 'Sí', largo: `Sí, ya me llegó: ${i.descripcion}`, accion: 'ingreso-llego', datos: { id: i.id } },
      ],
    }];
  });
}

function _todavia(id) {
  const antes = S.config.ingresoTodavia ?? {};
  // Lo de otros días ya no dice nada.
  S.config.ingresoTodavia = { ...Object.fromEntries(Object.entries(antes).filter(([, dia]) => dia === hoy())), [id]: hoy() };
  save();
  EventBus.emit('state:change', { section: 'config' });
  mostrarToast({ titulo: 'Listo, te lo preguntamos mañana en Inicio' });
}

function _llego(id) {
  const i = (S.ingresos ?? []).find(x => x.id === id);
  if (!i) return;
  const cuenta = (S.cuentas ?? []).find(c => c.id === i.cuentaId && c.activa !== false);
  // Sin saber a cuál cuenta llegó, se pregunta: es lo único que falta.
  if (!cuenta) { abrirMano({ tipo: 'ingreso', con: { nombre: i.descripcion, monto: i.monto, categoria: i.categoria ?? null, frecuencia: i.frecuencia === 'Única vez' ? null : i.frecuencia, fijoId: i.id, fecha: hoy() } }); return; }
  const { deshacer } = anotarIngreso({ monto: i.monto, descripcion: i.descripcion, categoria: i.categoria ?? '', fecha: hoy(), cuentaId: cuenta.id }, { fijoId: id });
  const unaVez = i.frecuencia === 'Única vez';
  if (unaVez) editar('ingresos', id, { activo: false });
  mostrarToast({
    titulo: 'Quedó en Movimientos',
    detalle: montosOcultos('dash') ? i.descripcion : `${i.descripcion}, ${f(i.monto)}. ${cuenta.nombre} queda en ${f(S.cuentas.find(c => c.id === cuenta.id)?.saldo ?? 0)}.`,
    accion: { texto: 'Deshacer', alTocar: () => { deshacer(); if (unaVez) editar('ingresos', id, { activo: true }); } },
  });
}

/** Se llama una vez desde `initAtencionHoy()`. */
export function initIngresosPorLlegar() {
  registrarAccion('ingreso-todavia', el => _todavia(el.dataset.id));
  registrarAccion('ingreso-llego', el => _llego(el.dataset.id));
}
