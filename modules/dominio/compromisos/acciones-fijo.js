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
import { cobroDelFijo, fijoEnMoneda } from '../../infra/cobro-textos.js';
import { dineroDeInicio } from '../../infra/inicio.js';
import { marcaEnCategoriaAgenda, resolverMarca, servicioPorNombre } from '../../infra/marcas.js';
import { cambioDelCobro, redondearEnMoneda } from '../../infra/monedas.js';
import { anotarPagadoPorFuera, aplicarPagosCompromisos } from '../../infra/pago-compromiso.js';
import { updSaldo } from '../../infra/render.js';
import { situacionDelFijo } from '../../infra/vencimientos.js';
import { hoy } from '../../infra/utils.js';
import { cambiaElValor, fondoQueUsa, pagosHechos, promedioDePagos, situacionDelPago } from './logic/fijos-mes.js';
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
 * @param {{ id: string, monto: number, cuentaId: string|null, fecha?: string, adjuntoId?: string|null, veces?: number, valorNuevo?: boolean, enMoneda?: import('../../infra/cobro-textos.js').EnMoneda|null }} d
 *   `enMoneda`: lo que cobraron en otra moneda; si no se dice, lo de siempre de ese fijo. `cuentaId` null: lo pagó con una cuenta que no está en Finko, y ninguna cambia.
 *   `veces`: cuántos vencimientos cubre.
 * @returns {{ ok: true, gastoId: string, deshacer: () => void } | { ok: false, falta: number }} `falta`: lo que no alcanza en esa cuenta.
 */
export function pagarFijo({ id, monto, cuentaId, fecha = hoy(), adjuntoId = null, veces = 1, valorNuevo = false, enMoneda = null }) {
  const c = fijoPorId(id);
  const cuenta = _activas().find(x => x.id === cuentaId);
  if (cuentaId && !((Number(cuenta?.saldo) || 0) >= monto)) return { ok: false, falta: monto - (Number(cuenta?.saldo) || 0) };
  const antes = { monto: c.monto, valorDe: c.valorDe ?? null, ...(c.factura ? { factura: c.factura } : {}) };
  const espera = situacionDelPago(c, S.gastos ?? [], { hoyISO: hoy() }).factura;
  const foto = adjuntoId ?? espera?.adjuntoId ?? null;
  let gastoId;
  if (cuentaId) {
    aplicarPagosCompromisos([{ comp: c, fecha, partes: [{ cuentaId, monto }], periodos: veces, adjuntoId: foto }]);
    gastoId = S.gastos.at(-1).id;
  } else {
    gastoId = anotarPagadoPorFuera(c, fecha, { monto, adjuntoId: foto, periodos: veces });
  }
  // ADR 280 D4: sale lo que cobró el banco; la tasa es la de ese día, y el fijo sigue con la suya.
  const cobro = enMoneda ?? _loDeSiempre(c, veces);
  if (cobro) editar('gastos', gastoId, cambioDelCobro(cobro));
  // La factura que lo esperaba se va con el pago (ADR 312).
  if (espera) {
    const { cobro: de, servicios } = espera;
    if (de) editar('gastos', gastoId, { cobro: de, ...(servicios ? { servicios } : {}) });
    editar('compromisos', id, { factura: null });
  }
  if (cambiaElValor(c)) editar('compromisos', id, { monto: promedioDePagos(pagosHechos(c, S.gastos)), valorDe: null });
  else if (valorNuevo) editar('compromisos', id, { monto });
  updSaldo();
  return { ok: true, gastoId, deshacer: () => { deshacerPago(gastoId, antes); } };
}

/** Lo que cobran cada vez en otra moneda, por los vencimientos que se pagan; null si es en pesos. */
function _loDeSiempre(c, veces) {
  const cobro = cobroDelFijo(c);
  return cobro && { ...cobro, montoOriginal: redondearEnMoneda(cobro.montoOriginal * veces, cobro.moneda) };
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

const _DEL_CAMBIO = ['moneda', 'montoOriginal', 'tasaCambio', 'tasaFecha', 'tasaFuente', 'tasaIndirecta', 'montoEstimado', 'cobroEstimado', 'periodo'];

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
  // Lo que se cobró en otra moneda, con la tasa de ese día, no cambia (ADR 280 D5).
  const enSuMoneda = Object.fromEntries(_DEL_CAMBIO.map(k => [k, g[k] ?? null]));
  const conSuCobro = (r, monto, corregido = false) => {
    if (g.moneda || S.gastos.find(x => x.id === r.gastoId).moneda) editar('gastos', r.gastoId, { ...enSuMoneda, ...(corregido ? { cobroEstimado: null } : {}) });
    if (cobro) editar('gastos', r.gastoId, { cobro, ...(servicios && monto === de.monto ? { servicios } : {}) });
    return r;
  };
  const de = { id: g.compromisoId, monto: Number(g.monto), cuentaId: g.cuentaId ?? null, fecha: g.fecha, adjuntoId: g.adjuntoId ?? null, veces: g.periodos ?? 1 };
  deshacerPago(gastoId);
  const r = pagarFijo({ ...de, ...cambios });
  if (r.ok) return conSuCobro(r, cambios.monto ?? de.monto, 'monto' in cambios);
  return { ...r, gastoId: conSuCobro(pagarFijo(de), de.monto).gastoId };
}

/**
 * Cambia datos del fijo. Si el nombre nuevo menciona otra empresa, la guardada
 * cambia con él: de Netflix a ViX.
 * @returns {() => void} Cómo volver atrás.
 */
export function cambiarFijo(id, datos) {
  const c = fijoPorId(id);
  const marca = resolverMarca(datos.descripcion) ?? servicioPorNombre(datos.descripcion, { fijo: true });
  const cambios = marca ? { ...datos, marcaId: marcaEnCategoriaAgenda(marca.id, c.categoria) ? marca.id : null } : datos;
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
 * @param {{ nombre: string, monto: number, frecuencia?: string|null, diaPago: number, categoria?: string|null, marca?: string|null, conSuNombre?: boolean,
 *   cuentaId?: string|null, cuotasTotal?: number|null, fechaInicio?: string|null, automatico?: boolean, montoVariable?: boolean,
 *   enMoneda?: import('../../infra/cobro-textos.js').EnMoneda|null }} d `enMoneda`: lo cobran en otra moneda y `monto` son sus pesos.
 * @returns {{ id: string, deshacer: () => void }}
 */
export function crearFijo({ nombre, monto, frecuencia, diaPago, categoria = null, marca = null, conSuNombre = false, cuentaId = null, cuotasTotal = null, fechaInicio = null, automatico, montoVariable, enMoneda = null }) {
  const propias = (S.categoriasPersonalizadas ?? []).filter(c => c.seccion === 'fijo');
  const c = {
    ...normalizarCompromiso({
      tipo: 'fijo', descripcion: categoria ? '' : nombre, nombreServicio: nombre, monto: String(monto), frecuencia: frecuencia ?? 'Mensual', diaPago: String(diaPago),
      categoria: categoria ?? '', marcaId: marca ?? '', fechaInicio: fechaInicio ?? '', debitoAutomatico: automatico ? 'on' : '', cuentaDebitoId: automatico ? cuentaId ?? '' : '',
    }, propias),
    cuentaPagoId: automatico ? null : cuentaId,
  };
  // El nombre es el que la persona dijo, no el de su categoría ni el de la empresa que escogió aparte.
  if (nombre && (!c.marcaId || conSuNombre)) Object.assign(c, { descripcion: nombre, nota: '' });
  if (montoVariable !== undefined) c.montoVariable = montoVariable;
  if (cuotasTotal > 0) c.cuotasTotal = cuotasTotal;
  if (enMoneda) Object.assign(c, fijoEnMoneda({ ...enMoneda, monto }));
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

// ── DE DÍA A DÍA A FIJOS, Y AL REVÉS (ADR 279) ───────────────────

/** Lo que un gasto cambia al pasar de un lado al otro. */
const _DEL_GASTO = ['compromisoId', 'categoria', 'subcategoriaId', 'caracter', 'descripcion', 'nota', 'eraGasto'];
const _datosDe = g => Object.fromEntries(_DEL_GASTO.map(k => [k, g[k] ?? null]));

/** El vencimiento que un pago cubre, aunque se haya hecho otro día: el de su mes, su quincena o su semana. */
export function elQueCubre(fecha, { frecuencia, diaPago, semana }) {
  const [a, m, d] = fecha.split('-').map(Number);
  const iso = x => [x.getFullYear(), x.getMonth() + 1, x.getDate()].map(n => String(n).padStart(2, '0')).join('-');
  if (frecuencia === 'Semanal') return iso(new Date(a, m - 1, d - (Number.isInteger(semana) ? (new Date(a, m - 1, d).getDay() - semana + 7) % 7 : 0)));
  if (frecuencia === 'Diario') return fecha;
  const ultimo = new Date(a, m, 0).getDate();
  if (frecuencia !== 'Quincenal') return iso(new Date(a, m - 1, Math.min(diaPago, ultimo)));
  const primero = diaPago > 15 ? diaPago - 15 : diaPago;
  const segundo = Math.min(primero + 15, ultimo);
  return iso(new Date(a, m - 1, d >= segundo ? segundo : d >= primero ? primero : d));
}

/**
 * Un gasto del día a día pasa a ser el pago de un fijo: de uno que ya existe
 * (`fijoId`) o de uno nuevo. El dinero no se mueve: ya salió de la cuenta.
 * @param {string} gastoId
 * @param {{ fijoId?: string|null, nombre: string, monto: number, frecuencia: string, diaPago: number, semana?: number, categoria?: string|null, marca?: string|null, enMoneda?: object|null }} d
 * @returns {{ id: string, deshacer: () => void }}
 */
export function pasarGastoAFijo(gastoId, d) {
  const g = S.gastos.find(x => x.id === gastoId);
  const antes = _datosDe(g);
  const nuevo = d.fijoId ? null : crearFijo({ ...d, cuentaId: g.cuentaId ?? null, fechaInicio: elQueCubre(g.fecha, d) });
  const id = d.fijoId ?? nuevo.id;
  const c = fijoPorId(id);
  const valorDeAntes = { monto: c.monto, valorDe: c.valorDe ?? null };
  editar('gastos', gastoId, {
    compromisoId: id, categoria: 'Gastos fijos', subcategoriaId: null, caracter: null, descripcion: `Pago: ${c.descripcion}`, nota: '',
    eraGasto: { categoria: antes.categoria, subcategoriaId: antes.subcategoriaId, caracter: antes.caracter },
  });
  if (d.fijoId && cambiaElValor(c)) editar('compromisos', id, { monto: promedioDePagos(pagosHechos(c, S.gastos)), valorDe: null });
  updSaldo();
  return {
    id,
    deshacer: () => {
      editar('gastos', gastoId, antes);
      if (nuevo) nuevo.deshacer(); else editar('compromisos', id, valorDeAntes);
      updSaldo();
    },
  };
}

/** ¿Este fijo se puede devolver a Día a día? Solo si tiene un único pago: con más, ya se repitió. */
export function eraSoloEstaVez(c) {
  const pagos = pagosHechos(c, S.gastos ?? []);
  return !c.cuotasTotal && !losDentroDe(c.id).length && pagos.length === 1 && pagos[0].partes === 1 && pagos[0].veces === 1;
}

/**
 * "Era solo esta vez": su único pago vuelve a ser un gasto y el fijo se quita.
 * @param {string} id
 * @param {{ categoria: string, subcategoriaId: string|null, caracter: string|null }} detalle Si no se sabe de qué categoría era.
 * @returns {() => void} Cómo volver atrás.
 */
export function pasarFijoAGasto(id, detalle) {
  const c = fijoPorId(id);
  const g = S.gastos.find(x => x.compromisoId === id);
  const antes = _datosDe(g);
  editar('gastos', g.id, { ...(g.eraGasto ?? detalle), compromisoId: null, descripcion: '', nota: c.descripcion || c.categoria || '', eraGasto: null });
  const volver = borrarFijo(id);
  return () => { volver(); editar('gastos', g.id, antes); updSaldo(); };
}
