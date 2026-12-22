/**
 * compromisos/acciones-deuda.js - lo que se hace con una deuda desde el
 * teléfono (ADR 283): pagarla o abonarle, anotar lo que cobraron de más,
 * corregirla, elegir la forma de pagar, pasarla de lugar y borrarla. Cada
 * acción devuelve cómo deshacerla. No abre pantallas: eso es de
 * `ui/recibo-deuda.js`.
 */

import { S } from '../../core/state.js';
import { save } from '../../core/storage.js';
import { cuentaHabitualDe } from '../../infra/cuenta-helper.js';
import { editar, eliminar, guardar } from '../../infra/crud.js';
import { aplicarDeshacer, planDeshacer } from '../../infra/deshacer.js';
import { interesDelPago, loQueBaja } from '../../infra/interes-deuda.js';
import { aplicarPagosCompromisos } from '../../infra/pago-compromiso.js';
import { updSaldo } from '../../infra/render.js';
import { hoy } from '../../infra/utils.js';
import { ocurrenciasEnRango } from '../../infra/vencimientos.js';
import { normalizarPersonal } from '../personales/logic.js';
import { dineroDeHoy, fijoPorId } from './acciones-fijo.js';
import { enFrase } from './deudas-textos.js';
import { comoVa, cuotasDelMes, planDeDeudas } from './logic/deudas-plan.js';
import { cuotaDe, situacionDelPago } from './logic/fijos-mes.js';
import { esDeuda, reversionAvancesAlBorrar } from './logic.js';

const _activas = () => (S.cuentas ?? []).filter(c => c.activa !== false);
const _n = v => Number(v) || 0;
export const deudaPorId = id => (S.compromisos ?? []).find(c => c.id === id && esDeuda(c.tipo)) ?? null;

/** Deudas como está hoy, con la forma y el valor de más que la persona eligió. */
export function deudasDeHoy(cambios = {}) {
  const { forma = null, extra } = { ...(S.config?.planDeudas ?? {}), ...cambios };
  return planDeDeudas({
    compromisos: S.compromisos ?? [], gastos: S.gastos ?? [], hoyISO: hoy(), forma, ...(extra > 0 ? { extra } : {}),
    libre: _activas().length ? Math.max(0, dineroDeHoy()?.queda ?? 0) : null,
  });
}

/** La cuota de este mes que falta de una deuda, o null. */
export const cuotaPendiente = c => cuotasDelMes([c], S.gastos ?? [], hoy())[0] ?? null;

/** Lo más que se puede pagar: lo que se debe y el interés del mes que falta. */
export const loMaximo = c => _n(c.saldoTotal) + interesDelPago(c, S.gastos ?? [], Number.MAX_SAFE_INTEGER, hoy());

/** La cuenta con que se paga: la del último pago o, si solo hay una, esa. */
export function cuentaDeLaDeuda(c) {
  const id = cuentaHabitualDe(c.id, S.gastos, S.cuentas);
  return _activas().find(x => x.id === id) ?? (_activas().length === 1 ? _activas()[0] : null);
}

/**
 * Paga la cuota o abona otro valor. La deuda baja sin el interés del mes ni
 * lo que se diga en `cargo`.
 * @param {{ id: string, monto: number, cuentaId: string|null, cargo?: { tipo: 'mora'|'seguros'|'otro', monto: number }|null, fecha?: string }} d
 *   `cuentaId` null: se pagó con dinero que no está en Finko.
 * @returns {{ ok: true, gastoId: string, saldo: number, deshacer: () => void } | { ok: false, falta: number }}
 */
export function pagarDeuda({ id, monto, cuentaId, cargo = null, fecha = hoy() }) {
  const cuenta = _activas().find(x => x.id === cuentaId);
  if (cuentaId && !(_n(cuenta?.saldo) >= monto)) return { ok: false, falta: monto - _n(cuenta?.saldo) };
  aplicarPagosCompromisos([{ comp: deudaPorId(id), fecha, partes: [{ cuentaId, monto }], cargo }]);
  const gastoId = S.gastos.at(-1).id;
  updSaldo();
  return { ok: true, gastoId, saldo: _n(deudaPorId(id).saldoTotal), deshacer: () => { deshacerPagoDeuda(gastoId); } };
}

/** Quita un pago: el dinero vuelve a su cuenta y la deuda, a lo que era. */
export function deshacerPagoDeuda(gastoId) {
  if (!aplicarDeshacer(planDeshacer(S, gastoId))) return false;
  updSaldo();
  return true;
}

/**
 * Lo que el banco cobró de más en un pago ya hecho: sale de la misma cuenta y
 * no baja la deuda.
 * @returns {ReturnType<typeof pagarDeuda>}
 */
export function anotarCargo(gastoId, cargo) {
  const { compromisoId: id, monto, cuentaId, fecha } = S.gastos.find(g => g.id === gastoId);
  const antes = { id, monto: _n(monto), cuentaId: cuentaId ?? null, fecha };
  deshacerPagoDeuda(gastoId);
  const r = pagarDeuda({ ...antes, monto: antes.monto + cargo.monto, cargo });
  return r.ok ? r : { ...r, gastoId: pagarDeuda(antes).gastoId };
}

/** Los pagos de una deuda, del más nuevo al más viejo. */
export const pagosDeLaDeuda = id => (S.gastos ?? []).filter(g => g.compromisoId === id && !g.consumoTC).sort((a, b) => b.fecha.localeCompare(a.fecha));

/** Cambia datos de una deuda (o de un fijo que pasa a serlo). @returns {() => void} Cómo volver atrás. */
export function cambiarDeuda(id, cambios) {
  const c = S.compromisos.find(x => x.id === id);
  const antes = Object.fromEntries(Object.keys(cambios).map(k => [k, c[k] ?? null]));
  editar('compromisos', id, cambios);
  updSaldo();
  return () => { editar('compromisos', id, antes); updSaldo(); };
}

/** La forma de pagar y cuánto abonar de más cada mes. */
export function elegirPlan(cambios) {
  const antes = S.config.planDeudas ?? null;
  S.config.planDeudas = { ...(antes ?? {}), ...cambios };
  save();
  return () => { S.config.planDeudas = antes; save(); };
}

const _mover = (cuentaId, delta) => {
  const cuenta = (S.cuentas ?? []).find(c => c.id === cuentaId);
  if (cuenta) editar('cuentas', cuentaId, { saldo: _n(cuenta.saldo) + delta });
};

/** Borra una deuda. Lo que ya se pagó sigue en Movimientos; el dinero que entró con ella sale de su cuenta. */
export function borrarDeuda(id) {
  const c = { ...deudaPorId(id) };
  const mueve = Object.entries(reversionAvancesAlBorrar(c));
  if (c.cuentaOrigenId) mueve.push([c.cuentaOrigenId, -_n(c.montoAcreditado)]);
  for (const [cuentaId, delta] of mueve) _mover(cuentaId, delta);
  eliminar('compromisos', id);
  updSaldo();
  return () => {
    if (deudaPorId(id)) return;
    guardar('compromisos', c);
    for (const [cuentaId, delta] of mueve) _mover(cuentaId, -delta);
    updSaldo();
    save();
  };
}

// ── DE UN LUGAR A OTRO ───────────────────────────────────────────

const _DE_LA_DEUDA = ['tipo', 'saldoTotal', 'cuotaMensual', 'tasa', 'tasaUnidad', 'categoria', 'icono', 'cuotasRestantes', 'fechaInicio', 'fechaPrestamo', 'frecuencia'];

/**
 * La deuda pasa a ser un pago fijo: la misma, con sus pagos. Lo que faltaba
 * queda guardado en `eraDeuda` por si vuelve.
 * @returns {() => void} Cómo volver atrás.
 */
export function pasarDeudaAFijos(id) {
  const c = deudaPorId(id);
  const falta = cuotaPendiente(c);
  const { cuotas } = comoVa(c, { gastos: S.gastos ?? [], hoyISO: hoy(), faltaEsteMes: Boolean(falta) });
  const [a, m] = hoy().split('-').map(Number);
  // Lo ya cubierto no vuelve a vencer.
  const desde = falta ? `${falta.fecha.slice(0, 7)}-01` : `${m === 12 ? a + 1 : a}-${String(m === 12 ? 1 : m + 1).padStart(2, '0')}-01`;
  const [da, dm] = desde.split('-').map(Number);
  const fin = cuotas ? new Date(da, dm - 1 + cuotas, 0) : null;
  const dia = _n(c.diaPago);
  return cambiarDeuda(id, {
    tipo: 'fijo', monto: _n(c.cuotaMensual), frecuencia: 'Mensual', categoria: null, saldoTotal: null, cuotaMensual: null, tasa: null, tasaUnidad: null, cuotasRestantes: null,
    fechaInicio: null, reinicio: desde,
    cuotasTotal: cuotas ? cuotas + new Set(pagosDeLaDeuda(id).map(g => g.fecha.slice(0, 7))).size : null,
    fechaFin: fin ? `${fin.getFullYear()}-${String(fin.getMonth() + 1).padStart(2, '0')}-${String(Math.min(dia, fin.getDate())).padStart(2, '0')}` : null,
    eraDeuda: { ...Object.fromEntries(_DE_LA_DEUDA.map(k => [k, c[k] ?? null])), pagos: pagosDeLaDeuda(id).map(g => g.id) },
  });
}

/** ¿Este fijo se puede llevar a Deudas? Una compra a cuotas que falta por terminar, o una deuda que se había pasado. */
export const puedeSerDeuda = c => Boolean(c.eraDeuda) || (_n(c.cuotasTotal) > 0 && _cuotasPorPagar(c) > 0);

function _cuotasPorPagar(c) {
  const s = situacionDelPago(c, S.gastos ?? [], { hoyISO: hoy() });
  const cuota = cuotaDe(c, s.fecha ?? hoy());
  if (!cuota) return c.fechaFin && c.fechaFin >= hoy() ? ocurrenciasEnRango(c, hoy(), c.fechaFin).length : 0;
  return cuota.total - cuota.n + (s.pago ? 0 : 1);
}

/** La compra a cuotas pasa a Deudas con lo que le falta; la que ya fue deuda vuelve como era. */
export function pasarFijoADeudas(id) {
  const c = fijoPorId(id);
  const deFijo = { monto: null, cuotasTotal: null, fechaFin: null, reinicio: null, montoVariable: null, eraDeuda: null };
  if (c.eraDeuda) {
    const { pagos, ...datos } = c.eraDeuda;
    const despues = pagosDeLaDeuda(id).filter(g => !pagos.includes(g.id)).reduce((s, g) => s + loQueBaja(g), 0);
    return cambiarDeuda(id, { ...deFijo, ...datos, saldoTotal: Math.max(0, _n(datos.saldoTotal) - despues) });
  }
  const quedan = _cuotasPorPagar(c);
  return cambiarDeuda(id, {
    ...deFijo, tipo: 'deuda-entidad', saldoTotal: quedan * _n(c.monto), cuotaMensual: _n(c.monto), frecuencia: 'Mensual', tasa: 0, tasaUnidad: 'EA', cuotasRestantes: quedan, categoria: null, fechaInicio: null,
  });
}

/** Era al revés: me lo deben a mí. Sale de Deudas y queda en Me deben. */
export function pasarDeudaAMeDeben(id) {
  const c = { ...deudaPorId(id) };
  const persona = enFrase(c, [c]).replace(/^(?:tu|el|la) (.)/, (_, x) => x.toUpperCase());
  const { id: nuevo } = guardar('personales', normalizarPersonal({ persona, monto: _n(c.saldoTotal), fecha: hoy() }));
  eliminar('compromisos', id);
  updSaldo();
  return () => {
    eliminar('personales', nuevo);
    if (!deudaPorId(id)) guardar('compromisos', c);
    updSaldo();
    save();
  };
}
