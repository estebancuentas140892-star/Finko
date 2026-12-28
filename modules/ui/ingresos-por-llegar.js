/**
 * ingresos-por-llegar.js - "¿Ya te llegó?" en Inicio ([ADR 376](../../docs/DECISIONS/376-lo-que-faltaba-en-el-mas.md)).
 *
 * Un ingreso que se anotó con "Todavía no" no suma a ninguna cuenta. El día en
 * que se esperaba, "Por resolver" pregunta si llegó: con "Sí" se anota y la
 * cuenta sube; con "Todavía no", vuelve a preguntar al otro día.
 *
 * `ingresosPorConfirmar()` es pura.
 */

import { S, EventBus } from '../core/state.js';
import { save } from '../core/storage.js';
import { editar } from '../infra/crud.js';
import { montosOcultos } from '../infra/privacidad.js';
import { renderAll } from '../infra/render.js';
import { f, hoy } from '../infra/utils.js';
import { ocurrenciasEnRango } from '../infra/vencimientos.js';
import { fechaLarga } from '../dominio/compromisos/fijos-textos.js';
import { anotarIngreso } from '../dominio/tesoreria/acciones/ingresos.js';
import { registrarAccion } from './actions.js';
import { mostrarToast } from './toast.js';

/** Hasta cuándo se pregunta por uno que no llegó. */
const DIAS_QUE_ESPERA = 31;
/** Si se anotó estos días antes de la fecha, ya era ese. */
const DIAS_ANTES = 3;

const _UNA_VEZ = 'Única vez';
const _mas = (iso, n) => { const [a, m, d] = iso.split('-').map(Number); return new Date(Date.UTC(a, m - 1, d + n)).toISOString().slice(0, 10); };

/** El último día en que tocaba y no se ha anotado, o null. */
function _fechaSinLlegar(ingreso, puntuales, hoyISO) {
  const desde = _mas(hoyISO, -DIAS_QUE_ESPERA);
  // Lo de una sola vez no se vence: se pregunta hasta que diga que llegó o lo borre.
  const fecha = ingreso.frecuencia === _UNA_VEZ ? (ingreso.fechaInicio <= hoyISO ? ingreso.fechaInicio : null)
    : ocurrenciasEnRango(ingreso, ingreso.fechaInicio > desde ? ingreso.fechaInicio : desde, hoyISO).at(-1);
  if (!fecha) return null;
  return puntuales.some(p => p.ingresoId === ingreso.id && p.fecha >= _mas(fecha, -DIAS_ANTES)) ? null : fecha;
}

/**
 * Los ingresos que ya debían haber llegado, como pendientes de "Por resolver".
 * @param {object} state
 * @param {string} hoyISO
 */
export function ingresosPorConfirmar(state, hoyISO) {
  return (state.ingresos ?? []).flatMap((i) => {
    if (!i.porConfirmar || i.activo === false || state.config?.ingresoTodavia?.[i.id] === hoyISO) return [];
    const fecha = _fechaSinLlegar(i, state.ingresosPuntuales ?? [], hoyISO);
    if (!fecha) return [];
    const que = i.descripcion || 'Tu ingreso';
    return [{
      clave: `llega:${i.id}:${fecha}`, tono: '', deHoy: true, parte: 'tesoreria', que,
      pasa: `${fecha === hoyISO ? 'llega hoy' : `llegaba el ${fechaLarga(fecha, hoyISO)}`}. ¿Ya te llegó?`,
      sub: 'Todavía no suma a tu dinero', monto: Number(i.monto) || 0,
      botones: [
        { texto: 'Todavía no', largo: `Todavía no me llega: ${que}`, accion: 'ingreso-todavia', datos: { id: i.id }, salta: true },
        { texto: 'Sí', largo: `Sí, ya me llegó: ${que}`, accion: 'ingreso-llego', datos: { id: i.id }, hace: 'listo' },
      ],
    }];
  });
}

/** Los ids de los que se preguntan así: su aviso de "te llega hoy" sobra. */
export const losQueSeEsperan = state => new Set((state.ingresos ?? []).filter(i => i.porConfirmar).map(i => i.id));

/**
 * Lo que se esperaba ya llegó: entra a su cuenta. Si era de una sola vez, deja de esperarse.
 * @returns {() => void} Deshacer.
 */
export function anotarElQueSeEsperaba(id, datos, cuentaNueva = null) {
  const { deshacer } = anotarIngreso(datos, { fijoId: id, cuentaNueva });
  const unaVez = S.ingresos.find(x => x.id === id)?.frecuencia === _UNA_VEZ;
  if (unaVez) editar('ingresos', id, { activo: false });
  return () => { deshacer(); if (unaVez) editar('ingresos', id, { activo: true }); };
}

function _todavia(id) {
  const antes = S.config.ingresoTodavia ?? {};
  // Lo de otros días ya no dice nada.
  S.config.ingresoTodavia = { ...Object.fromEntries(Object.entries(antes).filter(([, dia]) => dia === hoy())), [id]: hoy() };
  save();
  EventBus.emit('state:change', { section: 'config' });
  mostrarToast({ titulo: 'Listo. Mañana lo ves otra vez en Inicio' });
}

async function _llego(id) {
  const i = (S.ingresos ?? []).find(x => x.id === id);
  if (!i) return;
  const cuenta = (S.cuentas ?? []).find(c => c.id === i.cuentaId && c.activa !== false);
  // Sin saber a cuál cuenta llegó, se pregunta: es lo único que falta.
  if (!cuenta) {
    const { abrirMano } = await import('./mano.js');
    abrirMano({ tipo: 'ingreso', con: { nombre: i.descripcion, monto: i.monto, categoria: i.categoria ?? null, frecuencia: null, repiteDicho: true, fecha: hoy(), esperado: id } });
    return;
  }
  const deshacer = anotarElQueSeEsperaba(id, { monto: i.monto, descripcion: i.descripcion, categoria: i.categoria ?? '', fecha: hoy(), cuentaId: cuenta.id });
  renderAll();
  mostrarToast({
    titulo: 'Quedó en Movimientos',
    detalle: montosOcultos('dash') ? i.descripcion : [`${i.descripcion}, ${f(i.monto)}`, `${cuenta.nombre} sube a ${f(S.cuentas.find(c => c.id === cuenta.id).saldo)}`],
    accion: { texto: 'Deshacer', alTocar: () => { deshacer(); renderAll(); } },
  });
}

/** Se llama una vez desde `initAtencionHoy()`. */
export function initIngresosPorLlegar() {
  registrarAccion('ingreso-todavia', el => _todavia(el.dataset.id));
  registrarAccion('ingreso-llego', el => _llego(el.dataset.id));
}
