/**
 * compromisos/acciones-fijo.js - lo que se hace con un pago fijo desde el
 * teléfono (ADR 277): pagarlo, corregirlo, crearlo, pausarlo y borrarlo. Cada
 * acción devuelve cómo deshacerla. No abre pantallas: eso es de
 * `ui/recibo-fijo.js` y `ui/anotar.js`.
 */

import { S } from '../../core/state.js';
import { save } from '../../core/storage.js';
import { cuentaHabitualDe } from '../../infra/cuenta-helper.js';
import { editar, eliminar, guardar } from '../../infra/crud.js';
import { aplicarDeshacer, planDeshacer } from '../../infra/deshacer.js';
import { dineroDeInicio } from '../../infra/inicio.js';
import { anotarPagadoPorFuera, aplicarPagosCompromisos } from '../../infra/pago-compromiso.js';
import { updSaldo } from '../../infra/render.js';
import { situacionDelFijo } from '../../infra/vencimientos.js';
import { hoy } from '../../infra/utils.js';
import { cambiaElValor, fondoQueUsa, pagosHechos, promedioDePagos } from './logic/fijos-mes.js';
import { pausasAlReactivar, pausasConNueva } from './logic/etapas.js';
import { normalizarCompromiso } from './logic/modelo.js';

const _activas = () => (S.cuentas ?? []).filter(c => c.activa !== false);
export const fijoPorId = id => (S.compromisos ?? []).find(c => c.id === id && c.tipo === 'fijo') ?? null;

/**
 * La cuenta con que se paga un fijo: la que la persona eligió, la del último
 * pago o, si solo hay una, esa.
 * @returns {object|null}
 */
export function cuentaDelFijo(c) {
  const de = id => _activas().find(x => x.id === id);
  return de(c.debitoAutomatico ? c.cuentaDebitoId : c.cuentaPagoId) ?? de(cuentaHabitualDe(c.id, S.gastos, S.cuentas))
    ?? (_activas().length === 1 ? _activas()[0] : null);
}

export const dineroDeHoy = () => dineroDeInicio({
  disponible: _activas().reduce((s, c) => s + (Number(c.saldo) || 0), 0), ahorro: S.ahorro, compromisos: S.compromisos, gastos: S.gastos, hoyISO: hoy(),
});

/** Lo que un pago de ese valor se llevaría del fondo, o null. */
export const fondoDelPago = monto => fondoQueUsa(monto, dineroDeHoy());

/**
 * Paga un fijo: cubre lo más viejo que falte. En uno que cambia, su valor
 * queda en lo que suele llegar; lo mismo hace `valorNuevo` (el de su factura)
 * en los demás (ADR 257).
 *
 * @param {{ id: string, monto: number, cuentaId: string|null, fecha?: string, adjuntoId?: string|null, veces?: number, valorNuevo?: boolean }} d
 *   `cuentaId` null: lo pagó con una cuenta que no está en Finko, y ninguna cambia.
 *   `veces`: cuántos vencimientos cubre.
 * @returns {{ ok: true, gastoId: string, deshacer: () => void } | { ok: false, falta: number }} `falta`: lo que no alcanza en esa cuenta.
 */
export function pagarFijo({ id, monto, cuentaId, fecha = hoy(), adjuntoId = null, veces = 1, valorNuevo = false }) {
  const c = fijoPorId(id);
  const cuenta = _activas().find(x => x.id === cuentaId);
  if (cuentaId && !((Number(cuenta?.saldo) || 0) >= monto)) return { ok: false, falta: monto - (Number(cuenta?.saldo) || 0) };
  const antes = { monto: c.monto, valorDe: c.valorDe ?? null };
  let gastoId;
  if (cuentaId) {
    aplicarPagosCompromisos([{ comp: c, fecha, partes: [{ cuentaId, monto }], periodos: veces, adjuntoId }]);
    gastoId = S.gastos.at(-1).id;
  } else {
    gastoId = anotarPagadoPorFuera(c, fecha, { monto, adjuntoId, periodos: veces });
  }
  if (cambiaElValor(c)) editar('compromisos', id, { monto: promedioDePagos(pagosHechos(c, S.gastos)), valorDe: null });
  else if (valorNuevo) editar('compromisos', id, { monto });
  updSaldo();
  return { ok: true, gastoId, deshacer: () => { deshacerPago(gastoId, antes); } };
}

/**
 * Quita un pago y devuelve el dinero a su cuenta.
 * @param {string} gastoId
 * @param {object} [fijoDeAntes] Lo que el pago había cambiado en el fijo.
 * @returns {boolean} false si ya no estaba.
 */
export function deshacerPago(gastoId, fijoDeAntes = null) {
  const { compromisoId } = (S.gastos ?? []).find(g => g.id === gastoId) ?? {};
  if (!compromisoId || !aplicarDeshacer(planDeshacer(S, gastoId))) return false;
  if (fijoDeAntes && fijoPorId(compromisoId)) editar('compromisos', compromisoId, fijoDeAntes);
  updSaldo();
  return true;
}

/**
 * Corrige un pago ya hecho: cuánto fue, con qué o su factura. Si la cuenta no
 * alcanza, no cambia nada.
 * @param {string} gastoId
 * @param {{ monto?: number, cuentaId?: string|null, adjuntoId?: string|null }} cambios
 * @returns {ReturnType<typeof pagarFijo>}
 */
export function corregirPago(gastoId, cambios) {
  const g = S.gastos.find(x => x.id === gastoId);
  if (Object.keys(cambios).join() === 'adjuntoId') {
    const antes = g.adjuntoId ?? null;
    editar('gastos', gastoId, cambios);
    return { ok: true, gastoId, deshacer: () => editar('gastos', gastoId, { adjuntoId: antes }) };
  }
  // De una factura con varios servicios: sigue siendo de ella, y lo que trae vale mientras sume el pago.
  const { cobro, servicios } = g;
  const conSuCobro = (r, monto) => { if (cobro) editar('gastos', r.gastoId, { cobro, ...(servicios && monto === de.monto ? { servicios } : {}) }); return r; };
  const de = { id: g.compromisoId, monto: Number(g.monto), cuentaId: g.cuentaId ?? null, fecha: g.fecha, adjuntoId: g.adjuntoId ?? null, veces: g.periodos ?? 1 };
  deshacerPago(gastoId);
  const r = pagarFijo({ ...de, ...cambios });
  if (r.ok) return conSuCobro(r, cambios.monto ?? de.monto);
  return { ...r, gastoId: conSuCobro(pagarFijo(de), de.monto).gastoId };
}

/** Cambia datos del fijo. @returns {() => void} Cómo volver atrás. */
export function cambiarFijo(id, cambios) {
  const c = fijoPorId(id);
  const antes = Object.fromEntries(Object.keys(cambios).map(k => [k, c[k] ?? null]));
  editar('compromisos', id, cambios);
  updSaldo();
  return () => { editar('compromisos', id, antes); updSaldo(); };
}

export const pausarFijo = id => cambiarFijo(id, { pausas: pausasConNueva(fijoPorId(id), hoy(), null).pausas });
/** Reactivar uno en pausa, o uno al que se le había puesto un último pago. */
export const reactivarFijo = id => cambiarFijo(id, { pausas: pausasAlReactivar(fijoPorId(id), hoy()), fechaFin: null });

/** Los pagos que se guardaron dentro de este (ADR 278): la luz y el agua, dentro de EPM. */
export const losDentroDe = id => (S.compromisos ?? []).filter(c => c.dentroDe === id);

/**
 * Vuelven a estar aparte los que estaban dentro de un fijo que se borra. Lo de
 * este mes no se debe si ya se pagó con él.
 * @returns {() => void} Cómo volver atrás.
 */
export function soltarLosDeAdentro(id) {
  const mes = hoy().slice(0, 7);
  const [a, m] = mes.split('-').map(Number);
  const pagado = (S.gastos ?? []).some(g => g.compromisoId === id && g.fecha.startsWith(mes));
  const reinicio = pagado ? `${m === 12 ? a + 1 : a}-${String(m === 12 ? 1 : m + 1).padStart(2, '0')}-01` : `${mes}-01`;
  const atras = losDentroDe(id).map(c => cambiarFijo(c.id, { activo: true, dentroDe: null, reinicio }));
  return () => atras.forEach(volver => volver());
}

/** Borra el fijo. Lo que ya se pagó se queda en Movimientos. */
export function borrarFijo(id) {
  const c = { ...fijoPorId(id) };
  const volverAdentro = soltarLosDeAdentro(id);
  eliminar('compromisos', id);
  updSaldo();
  return () => {
    if (fijoPorId(id)) return;
    guardar('compromisos', c);
    volverAdentro();
    updSaldo();
    save();
  };
}

/**
 * Crea un fijo con lo que se contó. El primero es su próximo día de pago.
 * @param {{ nombre: string, monto: number, frecuencia?: string|null, diaPago: number, categoria?: string|null, marca?: string|null,
 *   cuentaId?: string|null, cuotasTotal?: number|null, fechaInicio?: string|null, automatico?: boolean, montoVariable?: boolean }} d
 * @returns {{ id: string, deshacer: () => void }}
 */
export function crearFijo({ nombre, monto, frecuencia, diaPago, categoria = null, marca = null, cuentaId = null, cuotasTotal = null, fechaInicio = null, automatico, montoVariable }) {
  const propias = (S.categoriasPersonalizadas ?? []).filter(c => c.seccion === 'fijo');
  const c = {
    ...normalizarCompromiso({
      tipo: 'fijo', descripcion: categoria ? '' : nombre, nombreServicio: nombre, monto: String(monto), frecuencia: frecuencia ?? 'Mensual', diaPago: String(diaPago),
      categoria: categoria ?? '', marcaId: marca ?? '', fechaInicio: fechaInicio ?? '', debitoAutomatico: automatico ? 'on' : '', cuentaDebitoId: automatico ? cuentaId ?? '' : '',
    }, propias),
    cuentaPagoId: automatico ? null : cuentaId,
  };
  // El nombre es el que la persona dijo, no el de su categoría.
  if (nombre && !c.marcaId) Object.assign(c, { descripcion: nombre, nota: '' });
  if (montoVariable !== undefined) c.montoVariable = montoVariable;
  if (cuotasTotal > 0) c.cuotasTotal = cuotasTotal;
  const { id } = guardar('compromisos', c);
  if (cuotasTotal > 0) editar('compromisos', id, { fechaFin: _ultimaCuota(fijoPorId(id), cuotasTotal) });
  updSaldo();
  return { id, deshacer: () => { eliminar('compromisos', id); updSaldo(); } };
}

function _ultimaCuota(c, total) {
  const primera = situacionDelFijo(c, [], hoy()).fecha;
  const [a, m] = primera.split('-').map(Number);
  const ultima = new Date(a, m - 1 + total, 0);
  const dia = Math.min(c.diaPago, ultima.getDate());
  return `${ultima.getFullYear()}-${String(ultima.getMonth() + 1).padStart(2, '0')}-${String(dia).padStart(2, '0')}`;
}
