/**
 * mano-guardar.js - guardar lo que se llenó a mano (ADR 288). Cada tipo usa
 * las mismas funciones de su formulario de siempre y devuelve dónde quedó,
 * cómo verlo y cómo deshacerlo. No abre pantallas: eso es de `ui/mano.js`.
 */

import { S, EventBus } from '../core/state.js';
import { save } from '../core/storage.js';
import { calcularMontoTotalFondo, calcularObjetivoFondo, calcularProgresoFondo } from '../dominio/ahorro/logic.js';
import { calcularProgreso as progresoDeReserva, normalizarApartado } from '../dominio/apartados/logic.js';
import { borrarDeuda, cambiarDeuda, pagarDeuda } from '../dominio/compromisos/acciones-deuda.js';
import { datosDeFormaPago, normalizarCompromiso } from '../dominio/compromisos/logic/modelo.js';
import { cuentaEfectivoNueva } from '../dominio/compromisos/logic/avances.js';
import { empresaDicha } from '../dominio/documentos/apartado.js';
import { anotarGastos } from '../dominio/gastos/index.js';
import { normalizarInversion } from '../dominio/inversiones/logic.js';
import { calcularProgreso as progresoDeMeta, generarPlanAportes, normalizarMeta } from '../dominio/metas/logic.js';
import { anotarPagoPersonal } from '../dominio/personales/index.js';
import { normalizarPersonal } from '../dominio/personales/logic.js';
import { conMontoNuevo } from '../dominio/presupuesto/limites-mes.js';
import { normalizarPresupuesto } from '../dominio/presupuesto/logic.js';
import { anotarIngreso } from '../dominio/tesoreria/acciones/ingresos.js';
import { normalizarCuenta } from '../dominio/tesoreria/logic/cuentas.js';
import { calcularTransferencia, normalizarTransferencia } from '../dominio/tesoreria/logic/transferencias.js';
import { bancoClase } from '../infra/bancos.js';
import { gastosFijosMensuales } from '../infra/bolsas.js';
import { editar, eliminar, filasDeAporte, genId, guardar } from '../infra/crud.js';
import { aplicarDeshacer, planDeshacer } from '../infra/deshacer.js';
import { renderAll } from '../infra/render.js';
import { f, hoy } from '../infra/utils.js';
import { detalleDe } from './anotar-datos.js';
import { guardarElNuevo, guardarElPago } from './anotar-fijo.js';
import { categoriaDelFijo, cobroDelGobierno, destinoDe, enUnaFecha, esNueva, limiteDe, limiteDeLaParte, mesesHasta, nombreDelLimite, proximoDia, tasaDe } from './mano-datos.js';
import { claseDe } from './mano-tipos.js';

/** @typedef {import('./mano-datos.js').Mano & Record<string, any>} Mano */
/**
 * @typedef {object} Guardado
 * @property {string} parte   Dónde quedó (infra/partes.js).
 * @property {() => void} deshacer
 * @property {{ accion: string, id: string }|null} [ver]  Lo que abre su detalle; sin él, se va a la parte.
 * @property {string} [titulo]  Lo que dice el aviso, si no es "Quedó en …".
 * @property {string} [detalle]
 * @property {() => void} [despues] Lo que se ofrece al terminar.
 */

const _n = v => Number(v) || 0;

function _mover(cuentaId, delta) {
  const cuenta = (S.cuentas ?? []).find(c => c.id === cuentaId);
  if (cuenta && delta) editar('cuentas', cuentaId, { saldo: _n(cuenta.saldo) + delta });
}

/** Guarda algo nuevo; si sacó o puso dinero en una cuenta, al deshacer vuelve. */
function _nuevo(coleccion, item, { cuentaId = null, delta = 0 } = {}) {
  const { id } = guardar(coleccion, item);
  _mover(cuentaId, delta);
  return { id, deshacer: () => { if (eliminar(coleccion, id)) _mover(cuentaId, -delta); } };
}

/** Cambia algo que ya estaba. Al deshacer vuelve a como iba. */
function _cambio(coleccion, id, cambios, { cuentaId = null, delta = 0 } = {}) {
  const x = S[coleccion].find(y => y.id === id);
  const antes = Object.fromEntries(Object.keys(cambios).map(k => [k, x[k]]));
  editar(coleccion, id, cambios);
  _mover(cuentaId, delta);
  return () => { if (editar(coleccion, id, antes)) _mover(cuentaId, -delta); };
}

/** Un aporte a una meta o a una reserva: sale de su cuenta (ADR 145). */
function _aporte(coleccion, m, conLoNuevo) {
  const x = S[coleccion].find(y => y.id === m.id);
  const montoActual = _n(x.montoActual) + m.monto;
  const splits = m.cuentaId ? [{ cuentaId: m.cuentaId, monto: m.monto }] : [];
  return _cambio(coleccion, m.id, {
    montoActual, aportes: [...(x.aportes ?? []), ...filasDeAporte(splits, m.monto, hoy())], ...conLoNuevo({ ...x, montoActual }),
  }, { cuentaId: m.cuentaId, delta: -m.monto });
}

/** El fondo, con un aporte más o, si se sacó dinero, con uno en negativo. */
function _alFondo(monto, m) {
  const { ahorro } = S;
  const fondoAntes = ahorro.fondoEmergencia ? { ...ahorro.fondoEmergencia } : null;
  const fondo = ahorro.fondoEmergencia ??= { activo: false, metaMeses: 3, montoActual: 0 };
  const aporte = { id: genId(), monto, fecha: m.fecha, nota: m.nota?.trim() || (monto < 0 ? 'Lo que sacaste del fondo' : undefined) };
  // El primer guardado empieza el fondo, en la cuenta donde está el dinero.
  if (!fondo.activo) Object.assign(fondo, { activo: true, ...(m.cuentaId ? { guardadoEn: { cuentaId: m.cuentaId, lugar: 'disponible', espacio: null, bolsillo: null } } : {}) });
  ahorro.aportes = [...(ahorro.aportes ?? []), aporte];
  const contar = () => {
    fondo.completado = calcularProgresoFondo(calcularMontoTotalFondo(fondo.montoActual, ahorro.aportes), calcularObjetivoFondo(gastosFijosMensuales(S.compromisos), fondo.metaMeses)).completado;
    save();
    EventBus.emit('state:change', { section: 'ahorro' });
  };
  contar();
  return () => {
    ahorro.aportes = ahorro.aportes.filter(a => a.id !== aporte.id);
    // Si lo empezó este aporte y nada más lo usa, vuelve a como estaba.
    if (!fondoAntes?.activo && !ahorro.aportes.length) ahorro.fondoEmergencia = fondoAntes ?? { activo: false, metaMeses: 3, montoActual: 0 };
    else { contar(); return; }
    save();
    EventBus.emit('state:change', { section: 'ahorro' });
  };
}

const _cuentaEn = (banco, nombre, saldo) => normalizarCuenta({ banco, nombre, tipo: bancoClase(banco) === 'banco' || banco === 'Otro' ? 'Ahorros' : '', saldo });

/** @type {Record<string, (m: Mano, d: object) => Guardado>} */
const _GUARDAR = {
  gasto(m, d) {
    const categoria = m.categoria ?? 'Otros';
    const { ids: [id], deshacer, sugerir } = anotarGastos([{
      datos: { monto: m.monto, categoria, ...detalleDe(m.nombre, categoria), fecha: m.fecha, cuentaId: m.cuentaId ?? '', cuotas: m.cuotas ?? '', nota: m.nombre.trim(), enMoneda: m.enMoneda },
      adjuntoId: d.factura(),
    }]);
    return { parte: 'gast', deshacer, despues: sugerir, ver: { accion: 'gasto-detalle', id } };
  },

  ingreso(m) {
    const { deshacer } = anotarIngreso(
      { monto: m.monto, descripcion: m.nombre.trim() || 'Ingreso', categoria: m.categoria ?? '', fecha: m.fecha, cuentaId: m.cuentaId ?? '' },
      {
        fijoId: m.frecuencia ? m.fijoId ?? null : null,
        repite: m.frecuencia && !m.fijoId ? { frecuencia: m.frecuencia, diaPago: m.frecuencia === 'Quincenal' ? 15 : Number(m.fecha.slice(8)) } : null,
        cuentaNueva: m.bancoNuevo ? _cuentaEn(m.bancoNuevo, m.bancoNuevo, 0) : null,
      },
    );
    return { parte: 'movimientos', deshacer };
  },

  transferir(m) {
    const cobro = cobroDelGobierno(m, S);
    const destino = destinoDe(m, S);
    const nueva = esNueva(m.destinoId) ? guardar('cuentas', destino.banco === 'Efectivo' ? cuentaEfectivoNueva() : _cuentaEn(destino.banco, destino.nombre, 0)).id : null;
    const t = normalizarTransferencia({ cuentaOrigenId: m.cuentaId, cuentaDestinoId: nueva ?? m.destinoId, monto: m.monto, fecha: m.fecha, nota: m.nota }, cobro, m.comision);
    for (const { cuentaId, saldo } of calcularTransferencia(t, S.cuentas).actualizaciones) editar('cuentas', cuentaId, { saldo });
    const { id } = guardar('transferencias', t);
    return {
      parte: 'movimientos',
      deshacer: () => {
        const plan = planDeshacer(S, id);
        if (!plan.ok) return;
        aplicarDeshacer(plan);
        if (nueva && !_n(S.cuentas.find(c => c.id === nueva)?.saldo)) eliminar('cuentas', nueva);
      },
    };
  },

  fijos(m, d) {
    const nombre = m.nombre.trim();
    const empresa = empresaDicha(nombre, { documento: true });
    const { id, deshacer } = guardarElNuevo({
      ...m, tipo: 'fijos', nombre, categoria: m.categoria ?? empresa?.categoria ?? categoriaDelFijo(m), marca: empresa?.id ?? empresa?.marca ?? null,
      frecuencia: m.frecuencia ?? 'Mensual',
    }, d, d.factura);
    return { parte: 'fijos', deshacer, ver: { accion: 'fijo-ver', id } };
  },

  'pago-fijo'(m, d) {
    const r = guardarElPago({ ...m, fijoId: m.id }, d, d.factura);
    return { parte: 'fijos', deshacer: r.deshacer, ver: { accion: 'fijo-ver', id: m.id } };
  },

  deudas(m) {
    const persona = m.aQuien === 'persona';
    const recibe = m.meEntro && m.cuentaId ? m.cuentaId : null;
    const deuda = normalizarCompromiso(datosDeFormaPago({
      tipo: persona ? 'deuda-personal' : 'deuda-entidad', descripcion: m.nombre, saldoTotal: m.monto, cuotaMensual: m.cuota ?? '', diaPago: m.diaPago ?? '', frecuencia: 'Mensual',
      categoria: claseDe(m)?.categoria ?? '', tasa: tasaDe(m) || '', tasaUnidad: persona ? 'mensual' : 'EA', nota: m.nota ?? '',
      ...(persona ? { formaPago: enUnaFecha(m) ? 'fecha' : m.cuota > 0 ? 'cuotas' : 'cuando', fechaInicio: enUnaFecha(m) ? proximoDia(m.diaPago, hoy()) : '', cobraInteres: 'on' } : {}),
    }));
    if (recibe) Object.assign(deuda, { cuentaOrigenId: recibe, montoAcreditado: deuda.saldoTotal });
    const { id } = guardar('compromisos', deuda);
    _mover(recibe, m.monto);
    return { parte: 'deudas', deshacer: () => { borrarDeuda(id); }, ver: { accion: 'deuda-ver', id } };
  },

  abono(m) {
    const r = pagarDeuda({ id: m.id, monto: m.monto, cuentaId: m.cuentaId || null, fecha: m.fecha });
    return { parte: 'deudas', deshacer: r.deshacer, ver: { accion: 'deuda-ver', id: m.id } };
  },

  presupuesto(m) {
    const nombre = nombreDelLimite(m);
    if (m.soloParte) {
      const suyo = limiteDeLaParte(m, S);
      if (!suyo) return { parte: 'presupuesto', deshacer: _nuevo('presupuestos', normalizarPresupuesto({ categoria: m.categoria, modoLimite: 'subcategorias', soloParte: '1', [`limiteSub.${m.subcategoriaId}`]: String(m.monto) })).deshacer, detalle: `${nombre}, ${f(m.monto)}.` };
      const subcategorias = { ...suyo.subcategorias, [m.subcategoriaId]: m.monto };
      return {
        parte: 'presupuesto', deshacer: _cambio('presupuestos', suyo.id, { ...conMontoNuevo(suyo, Object.values(subcategorias).reduce((t, n) => t + _n(n), 0), hoy()), subcategorias }),
        titulo: `Cambiaste el límite de ${nombre}`, detalle: `Ahora es ${f(m.monto)} al mes.`,
      };
    }
    const ya = limiteDe(m.categoria, S);
    if (ya) {
      return {
        parte: 'presupuesto', deshacer: _cambio('presupuestos', ya.id, { ...conMontoNuevo(ya, m.monto, hoy()), subcategorias: null }),
        titulo: `Cambiaste el límite de ${ya.categoria}`, detalle: `Ahora es ${f(m.monto)} al mes.`,
      };
    }
    return { parte: 'presupuesto', deshacer: _nuevo('presupuestos', normalizarPresupuesto({ categoria: m.categoria, montoMensual: m.monto })).deshacer, detalle: `${m.categoria}, ${f(m.monto)}.` };
  },

  fondo: m => ({ parte: 'fondo', deshacer: _alFondo(m.monto, m) }),
  'fondo-sacar': m => ({ parte: 'fondo', deshacer: _alFondo(-m.monto, m) }),

  metas(m) {
    const meta = normalizarMeta({ nombre: m.nombre, montoObjetivo: m.monto, fechaLimite: m.hasta ?? '', nota: m.nota });
    return { parte: 'metas', deshacer: _nuevo('metas', { ...meta, planAportes: generarPlanAportes(meta, S.ingresos) }).deshacer };
  },

  'metas-aporte': m => ({
    parte: 'metas',
    deshacer: _aporte('metas', m, (x) => {
      const { completada } = progresoDeMeta(x);
      return { completada, planAportes: generarPlanAportes({ ...x, completada }, S.ingresos) };
    }),
  }),

  apartados: m => ({ parte: 'apartados', deshacer: _nuevo('apartados', normalizarApartado({ nombre: m.nombre, montoObjetivo: m.monto, fechaObjetivo: m.hasta ?? '', nota: m.nota })).deshacer }),
  'apartados-aporte': m => ({ parte: 'apartados', deshacer: _aporte('apartados', m, x => ({ completado: progresoDeReserva(x).completado })) }),

  inversion(m) {
    const inversion = normalizarInversion({
      tipo: m.clase ?? 'Otro', nombre: m.nombre, monto: m.monto, tasaEA: tasaDe(m) || '', plazoMeses: m.hasta ? mesesHasta(m.hasta, m.fecha) : '', fechaInicio: m.fecha,
      origen: m.cuentaId ? 'cuenta' : '', cuentaId: m.cuentaId ?? '',
    });
    return { parte: 'inversion', deshacer: _nuevo('inversiones', inversion, { cuentaId: m.cuentaId, delta: -m.monto }).deshacer };
  },

  presto(m) {
    const prestamo = normalizarPersonal({ persona: m.nombre, monto: m.monto, fecha: m.fecha, fechaLimite: m.hasta ?? '', motivo: m.nota, tasa: tasaDe(m) || '', cuentaId: m.cuentaId ?? '' });
    return { parte: 'personales', deshacer: _nuevo('personales', prestamo, { cuentaId: m.cuentaId, delta: -m.monto }).deshacer };
  },

  'me-pagaron': m => ({ parte: 'personales', deshacer: anotarPagoPersonal({ id: m.id, monto: m.monto, cuentaId: m.cuentaId, fecha: m.fecha }).deshacer }),

  cuenta(m) {
    return { parte: 'tesoreria', deshacer: _nuevo('cuentas', _cuentaEn(m.banco, m.nombre, m.monto)).deshacer };
  },
};

/**
 * Guarda lo que se llenó. Quien llama ya revisó `falta()` y `aviso()`.
 * @param {Mano} m
 * @param {object} d El contexto de `ui/mano.js`.
 * @returns {Guardado}
 */
export function guardarLoDeMano(m, d) {
  const r = _GUARDAR[m.tipo](m, d);
  renderAll();
  return { ...r, deshacer: () => { r.deshacer(); renderAll(); } };
}

/** "Sumarlo": lo nuevo entra a una deuda que ya estaba. */
export function sumarALaDeuda(id, m) {
  const saldo = _n(S.compromisos.find(c => c.id === id)?.saldoTotal);
  const recibe = m.meEntro && m.cuentaId ? m.cuentaId : null;
  const volver = cambiarDeuda(id, { saldoTotal: saldo + m.monto });
  _mover(recibe, m.monto);
  renderAll();
  return { parte: 'deudas', ver: { accion: 'deuda-ver', id }, deshacer: () => { volver(); _mover(recibe, -m.monto); renderAll(); } };
}
