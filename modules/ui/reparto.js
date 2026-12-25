/**
 * reparto.js - una factura con varios servicios, o un pago del que solo se
 * sabe el total, en "¿Qué anotamos?" (ADR 278): repartirlo entre los pagos
 * fijos o guardarlo como uno solo.
 *
 * El reparto (`r`) es lo que la persona va eligiendo; vive mientras la
 * pantalla está abierta. Las cuentas salen de `cuentasDelReparto`; el HTML,
 * de `reparto-vista.js`; a cuál fijo va cada servicio, de
 * `compromisos/logic/reparto.js`.
 */

import { S } from '../core/state.js';
import { save } from '../core/storage.js';
import { editar, genId } from '../infra/crud.js';
import { SERVICIOS, serviciosEn } from '../infra/servicios-publicos.js';
import { f, hoy } from '../infra/utils.js';
import { cambiarFijo, cuentaDelFijo, crearFijo, dineroDeHoy, deshacerPago, fijoPorId, pagarFijo } from '../dominio/compromisos/acciones-fijo.js';
import { conArticulo, lista, mayuscula, nombreDelFijo } from '../dominio/compromisos/fijos-textos.js';
import { fondoQueUsa, situacionDelPago, venceLoQueLlega } from '../dominio/compromisos/logic/fijos-mes.js';
import { cobroGuardado, fijoDelServicio, fijoQueReune, pagosDelCobro, yaAnotado } from '../dominio/compromisos/logic/reparto.js';
import { OTROS_COBROS } from '../dominio/documentos/servicios.js';
import { anotarGastos } from '../dominio/gastos/index.js';

/**
 * @typedef {object} Parte
 * @property {string} k
 * @property {string} nombre
 * @property {number} monto        0: todavía no se sabe si va.
 * @property {'fijo'|'nuevo'|'gasto'} destino
 * @property {string|null} fijoId
 *
 * @typedef {object} Reparto
 * @property {boolean} deFactura   Los valores salieron de la factura.
 * @property {string} empresa
 * @property {string|null} marca
 * @property {number} total
 * @property {string} fecha        La de la factura o la del pago.
 * @property {''|'repartir'|'uno'} modo '': falta elegir.
 * @property {boolean} recordado   Se eligió solo, como la vez pasada.
 * @property {string|null} unoId   El pago fijo que ya reúne todo.
 * @property {Parte[]} partes
 */

const _fijos = () => (S.compromisos ?? []).filter(c => c.tipo === 'fijo');
const _guardada = marca => (marca ? S.config.facturas?.[marca] ?? null : null);

let _siguiente = 0;
const _parte = x => ({ k: `p${_siguiente += 1}`, monto: 0, destino: 'nuevo', fijoId: null, ...x });

/** @returns {Reparto} De una factura leída con sus servicios. */
export function repartoDeFactura({ empresa, marca, total, fecha, servicios }) {
  const antes = _guardada(marca);
  const reune = fijoQueReune(_fijos(), { marca, guardado: antes?.fijoId });
  const modo = antes?.modo ?? (reune ? 'uno' : '');
  return {
    deFactura: true, empresa: empresa || 'Servicios', marca, total, fecha, modo, recordado: Boolean(antes), unoId: reune?.id ?? null,
    partes: servicios.map((s) => {
      const c = fijoDelServicio(s, _fijos());
      const suelto = antes?.sueltos ? antes.sueltos.includes(s.nombre) : s.nombre === OTROS_COBROS;
      return _parte({ nombre: c ? nombreDelFijo(c) : s.nombre, monto: s.monto, destino: c ? 'fijo' : suelto ? 'gasto' : 'nuevo', fijoId: c?.id ?? null });
    }),
  };
}

/** @returns {Reparto} De un pago del que solo se sabe el total. `cuales`: los fijos entre los que se pregunta. */
export function repartoDelTotal({ empresa, marca, total, fecha, cuales }) {
  const reune = fijoQueReune(_fijos(), { marca, guardado: _guardada(marca)?.fijoId });
  return {
    deFactura: false, empresa: empresa || 'Servicios', marca, total, fecha, modo: 'repartir', recordado: false, unoId: reune?.id ?? null,
    partes: cuales.map(id => _parte({ nombre: nombreDelFijo(fijoPorId(id)), destino: 'fijo', fijoId: id })),
  };
}

/** ¿El total es de varios pagos? Es más de lo que suele llegar en cualquiera de ellos. */
export const sonVarios = (monto, cuales) => cuales.length > 1 && monto > 0 && cuales.every((id) => {
  const siempre = Number(fijoPorId(id)?.monto) || 0;
  return siempre > 0 && monto > siempre * 1.5;
});

// ── LAS CUENTAS ──────────────────────────────────────────────────

export const conMonto = r => r.partes.filter(p => p.monto > 0);
export const faltaRepartir = r => r.total - r.partes.reduce((s, p) => s + p.monto, 0);

/** Los fijos que quedarían dentro del que reúne todo. */
export function losDeAdentro(r) {
  const partes = r.deFactura || !conMonto(r).length ? r.partes : conMonto(r);
  return partes.map(p => (p.fijoId ? fijoPorId(p.fijoId) : null)).filter(c => c && c.id !== r.unoId && c.activo !== false);
}

/** Lo que ya se había anotado de esta factura y ahora cambia por su valor. */
function _reemplazos(r, fecha) {
  const ids = r.modo === 'uno' ? [r.unoId, ...losDeAdentro(r).map(c => c.id)] : [...conMonto(r).map(p => p.fijoId), r.unoId];
  return [...new Set(ids)].map(id => (id ? fijoPorId(id) : null)).filter(c => c && (c.activo !== false || c.dentroDe))
    .map(c => ({ c, pago: yaAnotado(c, S.gastos ?? [], fecha) })).filter(x => x.pago);
}

/** Con qué se paga: lo que la persona eligió o la cuenta de siempre de esos pagos. */
export function cuentaDelReparto(r, a, cuentas) {
  if (a.cuentaId === '') return null;
  if (cuentas.some(c => c.id === a.cuentaId)) return a.cuentaId;
  if (!cuentas.length) return null;
  const de = [r.unoId, ...r.partes.map(p => p.fijoId)].map(id => (id && fijoPorId(id) ? cuentaDelFijo(fijoPorId(id)) : null)).find(Boolean);
  return de?.id ?? (cuentas.length === 1 ? cuentas[0].id : '');
}

/**
 * Todo lo que la pantalla necesita saber.
 * @returns {{ falta: number, listo: boolean, cuenta: object|null, cuentaId: string|null, sale: number, queda: number, corto: number,
 *   reemplaza: Map<string, number>, fondo: object|null, repetida: object|null }}
 *   `cuentaId`: null, con una que no está en Finko; '', sin elegir. `corto`: lo que no alcanza.
 */
export function cuentasDelReparto(r, a, cuentas) {
  const cuentaId = cuentaDelReparto(r, a, cuentas);
  const cuenta = cuentas.find(c => c.id === cuentaId) ?? null;
  const reemplazos = _reemplazos(r, a.fecha);
  const vuelve = reemplazos.reduce((s, x) => s + (x.pago.cuentaId ? x.pago.monto : 0), 0);
  const aLaMisma = cuentaId ? reemplazos.reduce((s, x) => s + (x.pago.cuentaId === cuentaId ? x.pago.monto : 0), 0) : 0;
  const tiene = (Number(cuenta?.saldo) || 0) + aLaMisma;
  const falta = faltaRepartir(r);
  const dinero = cuenta ? dineroDeHoy() : null;
  return {
    falta, listo: r.modo === 'uno' || (r.modo === 'repartir' && falta === 0), cuenta, cuentaId, sale: r.total - aLaMisma, queda: tiene - r.total,
    corto: cuenta ? Math.max(0, r.total - tiene) : 0, reemplaza: new Map(reemplazos.map(x => [x.c.id, x.pago.monto])),
    fondo: dinero ? fondoQueUsa(r.total, { ...dinero, libre: dinero.libre + vuelve }) : null,
    repetida: cobroGuardado({ de: r.empresa, total: r.total, fecha: r.fecha }, S.gastos ?? []),
  };
}

/** Lo que quedó de una factura guardada: cada pago con su nombre y su valor. */
export const pagosDeLaFactura = cobro => pagosDelCobro(cobro.id, S.gastos ?? []).map((g) => {
  const c = g.compromisoId ? fijoPorId(g.compromisoId) : null;
  return { id: g.id, nombre: c ? nombreDelFijo(c) : g.nota || g.descripcion || OTROS_COBROS, monto: Number(g.monto) || 0 };
});

/** Los pagos que todavía esperan con esa factura (ADR 312). */
const _esperan = cobro => _fijos().filter(c => cobro?.id && c.factura?.cobro?.id === cobro.id);

/** Los de una factura repartida: los que ya se pagaron y los que faltan. */
export const pagosDeEsaFoto = cobro => [...pagosDeLaFactura(cobro), ..._esperan(cobro).map(c => ({ id: c.id, nombre: nombreDelFijo(c), monto: Number(c.monto) || 0 }))];

/**
 * Pone o quita la foto de un pago, hecho o por hacer. La de una factura
 * repartida es una sola: cambia en todos sus pagos.
 * @param {{ gasto?: object, fijo?: object, vence?: string }} de El gasto o, si falta pagarlo, el fijo y su vencimiento.
 * @param {string|null} adjuntoId
 * @returns {() => void} Cómo volver atrás.
 */
export function ponerFoto({ gasto = null, fijo = null, vence = '' }, adjuntoId) {
  const cobro = gasto?.cobro ?? fijo?.factura?.cobro ?? null;
  const pagados = cobro ? pagosDelCobro(cobro.id, S.gastos ?? []) : gasto ? [gasto] : [];
  const esperan = cobro ? _esperan(cobro) : fijo ? [fijo] : [];
  const antes = [
    ...pagados.map(g => ['gastos', g.id, { adjuntoId: g.adjuntoId ?? null }]),
    ...esperan.map(c => ['compromisos', c.id, { factura: c.factura ?? null }]),
  ];
  pagados.forEach(g => editar('gastos', g.id, { adjuntoId }));
  esperan.forEach(c => editar('compromisos', c.id, { factura: c.factura || adjuntoId ? { vence, ...c.factura, adjuntoId } : null }));
  return () => antes.forEach(([donde, id, cambios]) => editar(donde, id, cambios));
}

/** "la luz, el agua y el gas", de una factura que ya se guardó. */
export function loQueTrajo(cobro) {
  const pagos = pagosDeLaFactura(cobro);
  return pagos.length > 1 ? conArticulos(pagos) : '';
}

// ── LO QUE LA PERSONA CAMBIA ─────────────────────────────────────

const _otra = (r, k, cambio) => ({ ...r, partes: r.partes.map(p => (p.k === k ? { ...p, ...cambio } : p)) });

/** Marca o desmarca un pago: con lo de siempre, sin pasarse de lo que falta. */
export function marcar(r, k) {
  const p = r.partes.find(x => x.k === k);
  if (p.monto > 0) return p.destino === 'fijo' ? _otra(r, k, { monto: 0 }) : { ...r, partes: r.partes.filter(x => x.k !== k) };
  const siempre = Number(fijoPorId(p.fijoId)?.monto) || 0;
  const falta = faltaRepartir(r);
  return falta > 0 ? _otra(r, k, { monto: siempre > 0 ? Math.min(siempre, falta) : falta }) : r;
}

export const ponerMonto = (r, k, monto) => _otra(r, k, { monto });
export const ponerDestino = (r, k, destino) => _otra(r, k, { destino });
/** Lo más que puede valer esa parte. */
export const maximoDe = (r, k) => faltaRepartir(r) + (r.partes.find(p => p.k === k)?.monto ?? 0);

/** Otro de sus pagos fijos. Con `k`, esa parte va a él; sin `k`, se suma con lo que falta. */
export function ponerFijo(r, k, fijoId) {
  const c = fijoPorId(fijoId);
  if (k) {
    const { monto } = r.partes.find(p => p.k === k);
    const ya = r.partes.find(p => p.fijoId === fijoId && p.k !== k);
    if (ya) return { ...r, partes: r.partes.filter(p => p.k !== k).map(p => (p.k === ya.k ? { ...p, monto: p.monto + monto } : p)) };
    return _otra(r, k, { nombre: nombreDelFijo(c), destino: 'fijo', fijoId });
  }
  const falta = faltaRepartir(r);
  const ya = r.partes.find(p => p.fijoId === fijoId);
  if (ya) return _otra(r, ya.k, { monto: ya.monto + falta });
  return { ...r, partes: [...r.partes, _parte({ nombre: nombreDelFijo(c), monto: Math.min(Number(c.monto) || falta, falta), destino: 'fijo', fijoId })] };
}

/** Uno que no está en Fijos: se crea o queda como un gasto de esta vez. */
export function ponerNuevo(r, k, { nombre, monto, destino }) {
  if (k) return _otra(r, k, { nombre, monto, destino, fijoId: null });
  return { ...r, partes: [...r.partes, _parte({ nombre, monto, destino })] };
}

/** Lo que suele llegar junto y todavía no está en el reparto, para no escribirlo. */
export function nombresSugeridos(r) {
  const hay = new Set(r.partes.flatMap(p => serviciosEn(p.nombre)));
  return [...SERVICIOS.filter(s => !hay.has(s.clave) && !fijoDelServicio({ nombre: s.nombre, monto: 0 }, _fijos())).map(s => s.nombre), 'Teléfono'].slice(0, 3);
}

// ── GUARDAR ──────────────────────────────────────────────────────

/**
 * Guarda el reparto: devuelve lo que se había anotado de esta factura, pone
 * cada pago y recuerda cómo se guardó.
 * @param {Reparto} r
 * @param {{ fecha: string, cuentas: object[], cuentaId?: string|null, diaPago?: number }} a
 * @param {() => string|null} factura Guarda la foto y da su id.
 * @param {{ soloValor?: boolean }} [como] `soloValor`: deja en cada fijo cuánto llegó y su factura, sin pagarlo (ADR 298 y 312).
 * @returns {{ titulo: string, detalle: string, deshacer: () => void }}
 */
export function guardarReparto(r, a, factura, { soloValor = false } = {}) {
  const { cuentaId } = cuentasDelReparto(r, a, a.cuentas);
  const adjuntoId = factura();
  const cobro = { id: genId(), de: r.empresa, total: r.total, fecha: r.fecha };
  /** Cómo volver atrás, de lo último a lo primero. */
  const atras = [];
  const cambiar = (c, cambios) => {
    const antes = Object.fromEntries(Object.keys(cambios).map(k => [k, c[k] ?? null]));
    editar('compromisos', c.id, cambios);
    atras.push(() => editar('compromisos', c.id, antes));
  };
  const pagar = (id, monto, extra = {}) => {
    if (soloValor) {
      const fecha = venceLoQueLlega(situacionDelPago(fijoPorId(id), S.gastos ?? [], { hoyISO: hoy() }));
      atras.push(cambiarFijo(id, { monto, valorDe: fecha, factura: { vence: fecha, adjuntoId, cobro, ...extra } }));
      return;
    }
    const { gastoId, deshacer } = pagarFijo({ id, monto, cuentaId, fecha: a.fecha, adjuntoId });
    editar('gastos', gastoId, { cobro, ...extra });
    atras.push(deshacer);
  };
  const crear = (d) => {
    // Sin pagar, el primero es el día que dice la factura; pagado, hoy.
    const cuando = soloValor && a.diaPago ? { diaPago: a.diaPago } : { diaPago: Number(a.fecha.slice(8)), fechaInicio: a.fecha };
    const { id, deshacer } = crearFijo({ frecuencia: 'Mensual', ...cuando, categoria: 'Servicios públicos', cuentaId: cuentaId || null, ...d });
    atras.push(deshacer);
    return id;
  };
  // Vuelve a contar desde este mes: lo que pasó mientras estuvo guardado no se debe.
  const volverAUsar = (c) => { if (c.activo === false) cambiar(c, { activo: true, dentroDe: null, reinicio: `${a.fecha.slice(0, 7)}-01` }); };

  for (const { c, pago } of _reemplazos(r, a.fecha)) {
    const { id, monto, cuentaId: con, fecha, adjuntoId: foto } = pago;
    deshacerPago(id);
    atras.push(() => pagarFijo({ id: c.id, monto, cuentaId: con, fecha, adjuntoId: foto }));
  }

  const adentro = losDeAdentro(r);
  let unoId = r.unoId;
  if (r.modo === 'uno') {
    if (unoId) volverAUsar(fijoPorId(unoId));
    else unoId = crear({ nombre: r.empresa, monto: r.total, marca: r.marca });
    for (const c of adentro) cambiar(c, { activo: false, dentroDe: unoId });
    pagar(unoId, r.total, r.deFactura ? { servicios: r.partes.map(({ nombre, monto }) => ({ nombre, monto })) } : {});
  } else {
    const uno = unoId ? fijoPorId(unoId) : null;
    if (uno && uno.activo !== false && !r.partes.some(p => p.fijoId === unoId)) cambiar(uno, { activo: false });
    for (const p of conMonto(r)) {
      if (p.destino === 'gasto') {
        // Lo de una sola vez no queda en Fijos: se anota al pagar.
        if (soloValor) continue;
        const { deshacer } = anotarGastos([{ datos: { monto: p.monto, categoria: 'Servicios públicos', fecha: a.fecha, cuentaId: cuentaId ?? '', nota: p.nombre }, adjuntoId }]);
        editar('gastos', S.gastos.at(-1).id, { cobro });
        atras.push(deshacer);
      } else {
        if (p.fijoId) volverAUsar(fijoPorId(p.fijoId));
        pagar(p.fijoId ?? crear({ nombre: p.nombre, monto: p.monto }), p.monto);
      }
    }
  }
  _recordar(r, unoId, atras);
  return { ...(soloValor ? _losValores(r) : _loQuePaso(r, adentro, cuentaId)), deshacer: () => atras.reverse().forEach(volver => volver()) };
}

function _recordar(r, fijoId, atras) {
  if (!r.marca || (!r.deFactura && r.modo === 'repartir')) return;
  const antes = S.config.facturas ?? {};
  const sueltos = r.modo === 'uno' ? {} : { sueltos: r.partes.filter(p => p.destino === 'gasto').map(p => p.nombre) };
  S.config.facturas = { ...antes, [r.marca]: { modo: r.modo, fijoId, ...sueltos } };
  save();
  atras.push(() => { S.config.facturas = antes; save(); });
}

/** "la luz, el agua y otros cobros". */
export const conArticulos = partes => lista(partes.map(p => (p.nombre === OTROS_COBROS ? OTROS_COBROS.toLowerCase() : conArticulo(p.nombre))));

const _suma = partes => partes.reduce((s, p) => s + p.monto, 0);

function _losValores(r) {
  const partes = r.modo === 'uno' ? [{ nombre: r.empresa }] : conMonto(r).filter(p => p.destino !== 'gasto');
  const varios = partes.length > 1;
  return { titulo: varios ? `Guardaste los valores de ${r.empresa}` : `Guardaste el valor de ${conArticulos(partes)}`, queda: '', detalle: [varios ? `Son ${f(_suma(partes))}` : '', `${varios ? 'Quedan' : 'Queda'} en Fijos, sin pagar`] };
}

function _loQuePaso(r, adentro, cuentaId) {
  const cuenta = (S.cuentas ?? []).find(c => c.id === cuentaId);
  const queda = cuenta ? `${cuenta.nombre} queda en ${f(cuenta.saldo)}.` : '';
  if (r.modo === 'uno') {
    const nombres = adentro.map(nombreDelFijo);
    return { titulo: `Pagaste ${conArticulo(r.empresa)}`, queda, detalle: nombres.length ? `${mayuscula(lista(nombres.map(conArticulo)))} ${nombres.length > 1 ? 'están' : 'está'} dentro de ${r.empresa}.` : 'Quedó en Fijos.' };
  }
  const partes = conMonto(r);
  const sueltos = partes.filter(p => p.destino === 'gasto');
  return {
    titulo: `Pagaste ${partes.length > 3 ? `${partes.length} pagos` : conArticulos(partes)}`, queda,
    detalle: sueltos.length ? `${mayuscula(conArticulos(sueltos))} ${sueltos.length > 1 || sueltos[0].nombre === OTROS_COBROS ? 'quedaron' : 'quedó'} en Día a día.` : partes.length > 1 ? 'Quedaron en Fijos.' : 'Quedó en Fijos.',
  };
}
