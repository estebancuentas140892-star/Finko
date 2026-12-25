/**
 * mano-datos.js - las cuentas de "Llenar a mano" (ADR 288): qué falta para
 * guardar, qué conviene revisar y cómo queda todo si se guarda. Puro: recibe
 * lo que se llena (`m`), los datos de Finko (`s`) y cómo se ven (`d`).
 *
 * El HTML que sale de aquí ya va escapado.
 */

import { BANCOS_CO, CON_CUAL_TARJETA, SUBCATEGORIAS_GASTO, TARJETA_PREFIJO } from '../core/constants.js';
import { calcularMontoTotalFondo } from '../dominio/ahorro/logic.js';
import { avisoTasaAlta } from '../dominio/compromisos/logic/modelo.js';
import { fijosDelMes, fondoQueUsa } from '../dominio/compromisos/logic/fijos-mes.js';
import { fechaLarga, mesDe } from '../dominio/compromisos/fijos-textos.js';
import { nombreDeuda } from '../dominio/compromisos/deudas-textos.js';
import { esTarjeta } from '../dominio/compromisos/logic/deudas-plan.js';
import { calcularPendiente } from '../dominio/personales/logic.js';
import { calcularProgreso } from '../dominio/presupuesto/logic.js';
import { normal } from '../dominio/documentos/entender.js';
import { costoGMF, retirosGMFDelMes, trasladoMismoBanco } from '../infra/gmf.js';
import { dineroDeInicio } from '../infra/inicio.js';
import { interesDelPago } from '../infra/interes-deuda.js';
import { marcaPorId } from '../infra/marcas.js';
import { proyectarInversion } from '../infra/portafolio.js';
import { hijoPorId } from '../infra/taxonomia.js';
import { diaCorto, esc, f, hoy, sinPunto } from '../infra/utils.js';
import * as datos from './anotar-datos.js';
import { fijosParaPagar } from './anotar-fijo.js';
import { FORMULARIOS, claseDe } from './mano-tipos.js';

/**
 * @typedef {object} Mano  Lo que se está llenando.
 * @property {string} tipo        Uno de FORMULARIOS.
 * @property {number|null} monto
 * @property {string} nombre
 * @property {string} fecha
 * @property {string|null} [cuentaId]   '' es una que no está en Finko.
 * @property {boolean} [conCual]  Pagó con una de varias tarjetas y falta decir cuál.
 * @property {string|null} [destinoId]  A dónde llega (Entre cuentas).
 * @property {boolean} [retiro]   Lo sacó en efectivo: con eso se sabe de dónde salió y a dónde llega.
 * @property {string|null} [categoria]
 * @property {string} [id]        La deuda, el fijo, la meta, la reserva o el préstamo que ya existe.
 * @property {string|null} [hasta] Para cuándo: el último día del mes elegido.
 * @property {number|null} [diaPago]
 * @property {string} [frecuencia]
 * @property {'persona'|'banco'|'tarjeta'|'almacen'|'otra'} [aQuien]
 * @property {'servicio'|'suscripcion'|'arriendo'|'otro'|'compra'} [queEs]
 * @property {{ nombre?: string, categoria?: string }} [escogido] Lo que se tocó en la cuadrícula: dice su categoría mientras se llame así.
 * @property {string|null} [marca]   La empresa que cobra (`MARCAS`).
 * @property {boolean} [soloParte]  El límite es de una sola parte de su categoría: `subcategoriaId`.
 * @property {string|null} [subcategoriaId]
 * @property {number|null} [cuota]
 * @property {string} [cambia]     El límite que se vino a cambiar: su categoría.
 * @property {{ categoria: string, monto: number, porque: string }|null} [sugerido] El valor con que se abrió un límite.
 * @property {string} [interes]    Como se escribió, en %.
 */

/** @typedef {{ hoyISO: string, nivel: string, ocultos: boolean, plata: (n: number) => string }} Como */

/** Una cuenta que todavía no está en Finko y se crea al guardar: "nueva:Daviplata". */
const _NUEVA = 'nueva:';
export const cuentaNueva = nombre => _NUEVA + nombre;
export const esNueva = id => String(id ?? '').startsWith(_NUEVA);
export const EFECTIVO_NUEVO = cuentaNueva('Efectivo');

const _n = v => Number(v) || 0;
const _b = t => `<b>${esc(t)}</b>`;
export const mesYAnio = iso => `${mesDe(iso)} de ${iso.slice(0, 4)}`;
export const cuentaDe = (m, s, id = m.cuentaId) => datos.activas(s.cuentas).find(c => c.id === id) ?? null;
/** A dónde llega: una cuenta suya o la que se va a crear, en cero. @returns {{ id: string, nombre: string, banco: string, saldo: number }|null} */
export function destinoDe(m, s) {
  if (!esNueva(m.destinoId)) return m.destinoId ? cuentaDe(m, s, m.destinoId) : null;
  const nombre = m.destinoId.slice(_NUEVA.length);
  return { id: m.destinoId, nombre, banco: bancoDelNombre(nombre) ?? 'Otro', saldo: 0 };
}
export const tasaDe = m => Number(String(m.interes ?? '').replace(',', '.').replace(/[^\d.]/g, '')) || 0;

/** Cuántos meses hay de una fecha a otra; mínimo uno. */
export function mesesHasta(hasta, desde) {
  const [a, m] = desde.split('-').map(Number);
  const [b, n] = hasta.split('-').map(Number);
  return Math.max(1, (b - a) * 12 + n - m);
}

// ── LO QUE YA EXISTE ─────────────────────────────────────────────

const _VIVOS = {
  'pago-fijo': fijosParaPagar,
  abono: s => (s.compromisos ?? []).filter(c => String(c.tipo).startsWith('deuda') && c.activo !== false && _n(c.saldoTotal) > 0)
    .map(c => ({ id: c.id, nombre: nombreDeuda(c), debe: _n(c.saldoTotal), cuota: _n(c.cuotaMensual), aQuien: esTarjeta(c) ? 'tarjeta' : c.tipo === 'deuda-personal' ? 'persona' : c.categoria === 'Compra a cuotas' ? 'almacen' : 'banco' })),
  'me-pagaron': s => (s.personales ?? []).filter(p => !p.liquidado).map(p => ({ id: p.id, nombre: p.persona, debe: calcularPendiente(p) })),
};

/** Entre qué se puede elegir en un pago, un abono o un pago que llegó. */
export const deCuales = (tipo, s, hoyISO = hoy()) => _VIVOS[tipo]?.(s, hoyISO) ?? [];
const _elegido = (m, s) => deCuales(m.tipo, s, m.desde).find(x => x.id === m.id) ?? null;

/** Los que se ofrecen: de los fijos, lo que falta este mes; si no falta nada, los demás. */
export function losQueSeOfrecen(tipo, s, hoyISO) {
  const todos = deCuales(tipo, s, hoyISO);
  const faltan = todos.filter(x => x.pendiente);
  return faltan.length ? faltan : todos;
}

export const totalDelFondo = s => calcularMontoTotalFondo(s.ahorro?.fondoEmergencia?.montoActual, s.ahorro?.aportes);

/** ¿Se vino a cambiar el límite que ya tiene esa categoría? */
export const cambiaSuLimite = m => m.tipo === 'presupuesto' && Boolean(m.cambia) && m.cambia === m.categoria;

/** El límite que ya tiene esa categoría entera. */
export const limiteDe = (categoria, s) => (s.presupuestos ?? []).find(p => p.categoria === categoria && !p.soloParte) ?? null;

/** El que ya tiene esa parte sola. */
export const limiteDeLaParte = (m, s) => (s.presupuestos ?? []).find(p => p.categoria === m.categoria && p.soloParte && _n(p.subcategorias?.[m.subcategoriaId]) > 0) ?? null;
/** "Restaurantes" o, si el límite es de una parte, "Domicilio". */
export const nombreDelLimite = m => (m.soloParte && hijoPorId(SUBCATEGORIAS_GASTO, m.subcategoriaId)?.nombre) || m.categoria;

/** ¿El valor va a cambiar cada vez? Lo que dijo la persona o, si no, los servicios públicos. */
export const cambiaCadaVez = m => m.cambia ?? (categoriaDelFijo(m) === 'Servicios públicos' && Boolean(m.nombre.trim()));
/** La que dice su nombre o, si no dice nada, la de lo que se eligió crear. */
export const categoriaDelFijo = m => m.categoria ?? claseDe(m)?.categoria ?? null;

/** El próximo día `dia` del mes, contando hoy. */
export function proximoDia(dia, hoyISO) {
  const [a, m, d] = hoyISO.split('-').map(Number);
  const ultimo = n => new Date(a, n, 0).getDate();
  const mes = Math.min(dia, ultimo(m)) >= d ? m : m + 1;
  const fecha = new Date(a, mes - 1, Math.min(dia, ultimo(mes)));
  return [fecha.getFullYear(), fecha.getMonth() + 1, fecha.getDate()].map(n => String(n).padStart(2, '0')).join('-');
}
/** A una persona se le puede pagar todo un solo día; con cuota, cada mes. */
export const enUnaFecha = m => m.tipo === 'deudas' && m.aQuien === 'persona' && Boolean(m.diaPago) && !(m.cuota > 0);

/** El banco o la app que nombra una cuenta: "Nequi", "la de Bancolombia". */
export function bancoDelNombre(nombre) {
  const dicho = ` ${normal(nombre)} `;
  return BANCOS_CO.find(b => b.id !== 'Otro' && [b.id, ...(b.aliases ?? [])].some(a => dicho.includes(` ${normal(a)} `)))?.id ?? null;
}

// ── LO QUE SALE ──────────────────────────────────────────────────

/** Los que sacan dinero de una cuenta. */
const _SACAN = new Set(['gasto', 'transferir', 'pago-fijo', 'abono', 'inversion', 'presto']);
/** Los que lo suben. */
const _SUBEN = new Set(['ingreso', 'me-pagaron']);

/** El 4x1000 de pasar dinero, como lo cobra el banco (ADR 165). */
export function cobroDelGobierno(m, s) {
  const origen = cuentaDe(m, s);
  const destino = destinoDe(m, s);
  if (!origen || !destino || trasladoMismoBanco(origen, destino)) return 0;
  return costoGMF(origen, m.monto, retirosGMFDelMes(origen.id, s, m.fecha));
}

/** Todo lo que sale de la cuenta, o 0. */
export function loQueSale(m, s) {
  if (m.tipo === 'fijos' ? !m.yaPago : !_SACAN.has(m.tipo)) return 0;
  return _n(m.monto) + (m.tipo === 'transferir' ? _n(m.comision) + cobroDelGobierno(m, s) : 0);
}

// ── QUÉ FALTA ────────────────────────────────────────────────────

/**
 * Lo primero que falta para guardar, o null.
 * @param {Mano} m
 * @param {object} s
 * @returns {{ campo: string, texto: string }|null}
 */
export function falta(m, s) {
  const t = FORMULARIOS[m.tipo];
  // Una cuenta puede estar en cero, y un cobro en otra moneda sin su tasa se calcula después.
  const sinValor = m.tipo === 'cuenta' ? m.monto === null : !(m.monto > 0) && !(m.tipo === 'fijos' && m.moneda && !m.yaPago);
  if (sinValor) return { campo: 'monto', texto: t.faltaValor };
  if (t.que && t.faltaNombre && !m.nombre.trim() && !(m.tipo === 'cuenta' && m.banco)) return { campo: 'nombre', texto: claseDe(m)?.falta ?? t.faltaNombre };
  if (m.queEs === 'compra' && m.tipo === 'fijos' && !(m.cuotas > 1)) return { campo: 'cuotas', texto: 'Elige cuántas cuotas son.' };
  // `siguiente`: el fijo de este mes ya está pagado y va el que sigue; no está entre los que faltan.
  if (t.cual && !(m.tipo === 'presupuesto' ? m.categoria : m.siguiente || _elegido(m, s))) return { campo: 'cual', texto: t.faltaNombre };
  if (m.tipo === 'presupuesto' && m.soloParte && !m.subcategoriaId) return { campo: 'parte', texto: 'Elige cuál parte.' };
  if (m.tipo === 'transferir') {
    if (!cuentaDe(m, s)) return { campo: 'cuenta', texto: 'Elige de qué cuenta salió.' };
    if (!destinoDe(m, s) || m.destinoId === m.cuentaId) return { campo: 'destino', texto: 'Elige a qué cuenta llegó.' };
  }
  if (datos.faltaLaTarjeta(m)) return { campo: 'cuenta', texto: CON_CUAL_TARJETA };
  if (_SUBEN.has(m.tipo) && !m.cuentaId && !m.bancoNuevo) return { campo: 'cuenta', texto: 'Elige a dónde llegó.' };
  if (m.tipo === 'cuenta' && !m.banco) return { campo: 'banco', texto: 'Elige dónde está ese dinero.' };
  return null;
}

// ── QUÉ CONVIENE REVISAR ─────────────────────────────────────────

const _boton = (texto, accion, con = {}) => ({ texto, accion, datos: con });

/** La cuenta no alcanza: nunca queda debajo de cero (ADR 163). */
function _noAlcanza(m, s, d) {
  const sale = loQueSale(m, s);
  const cuenta = cuentaDe(m, s);
  if (!sale || !cuenta || _n(cuenta.saldo) >= sale) return null;
  const otra = datos.activas(s.cuentas).filter(c => c.id !== m.cuentaId && c.id !== m.destinoId && _n(c.saldo) >= sale).sort((a, b) => _n(b.saldo) - _n(a.saldo))[0];
  return {
    clave: 'alcanza', frena: true, titulo: d.ocultos ? `En ${cuenta.nombre} no alcanza` : `En ${cuenta.nombre} tienes ${f(Math.max(0, _n(cuenta.saldo)))}`,
    texto: `Te faltan ${f(sale - _n(cuenta.saldo))}. ${otra ? '¿Fue con otra cuenta?' : '¿Tenías más dinero del que dice Finko?'}`,
    botones: [otra && _boton(`Usar ${otra.nombre}`, 'mano-poner', { campo: 'cuentaId', valor: otra.id }), _boton(otra ? 'Corregir lo que tengo' : `Corregir lo que tienes en ${cuenta.nombre}`, 'mano-hoja', { hoja: 'saldo' })].filter(Boolean),
  };
}

/** Lo más que se puede abonar: lo que se debe y el interés del mes que falta. */
function _loMaximo(m, s) {
  const c = s.compromisos.find(x => x.id === m.id);
  return _n(c.saldoTotal) + interesDelPago(c, s.gastos ?? [], Number.MAX_SAFE_INTEGER, m.fecha);
}

/** Un valor mayor que lo que se debe, lo que deben o lo que hay en el fondo. */
function _sePasa(m, s, d) {
  const x = _elegido(m, s);
  const tope = m.tipo === 'abono' && x ? _loMaximo(m, s) : m.tipo === 'me-pagaron' && x ? x.debe : m.tipo === 'fondo-sacar' ? totalDelFondo(s) : null;
  if (tope === null || !(m.monto > tope)) return null;
  if (m.tipo === 'fondo-sacar' && !(tope > 0)) return { clave: 'pasa', frena: true, titulo: 'Tu fondo está vacío', texto: 'Todavía no hay dinero para sacar.', botones: [] };
  const frase = m.tipo === 'abono' ? `Debes ${d.plata(tope)}` : m.tipo === 'me-pagaron' ? `${x.nombre} te debe ${d.plata(tope)}` : `En tu fondo tienes ${d.plata(tope)}`;
  return { clave: 'pasa', frena: true, titulo: frase, texto: 'Escribe un valor menor.', botones: [_boton('Usar todo', 'mano-poner', { campo: 'monto', valor: tope })] };
}

const _mismo = (a, b) => Boolean(normal(a)) && normal(a) === normal(b);

/** Lo que ya está anotado y se parece. No frena: el botón dice que se guarda otro. */
function _yaEsta(m, s, d) {
  if (m.tipo === 'gasto') {
    const igual = datos.gastoIgual(m, s.gastos);
    return igual && { clave: 'repetido', titulo: `${diaCorto(m.fecha, d.hoyISO)} ya anotaste uno igual`, texto: `${m.nombre}, ${f(m.monto)}. ¿Es otro?`, guardar: 'Guardar otro', botones: [] };
  }
  if (m.tipo === 'fijos') {
    const c = (s.compromisos ?? []).find(x => x.tipo === 'fijo' && x.activo !== false && _mismo(x.descripcion, m.nombre));
    return c && { clave: 'repetido', titulo: `Ya tienes ${c.descripcion} en Fijos`, texto: `Pagas ${d.plata(_n(c.monto))}`, guardar: 'Crear otro', botones: [_boton('Ya lo pagué', 'mano-ya-pague', { id: c.id })] };
  }
  if (m.tipo === 'deudas') {
    const tarjeta = m.aQuien === 'tarjeta';
    const c = _VIVOS.abono(s).find(x => _mismo(x.nombre, tarjeta ? nombreDeuda({ tipo: 'deuda-entidad', categoria: 'Tarjeta de crédito', descripcion: m.nombre }) : m.nombre));
    if (c && tarjeta) return { clave: 'repetido', titulo: `${c.nombre} ya está en Deudas`, texto: `Debes ${d.plata(c.debe)}. Lo que compras con ella se suma solo.`, guardar: 'Guardar otra tarjeta', botones: [_boton('Verla', 'mano-ver-deuda', { id: c.id })] };
    return c && { clave: 'repetido', titulo: `Ya le debes a ${c.nombre}`, texto: `Son ${d.plata(c.debe)}. ¿Es más dinero de lo mismo?`, guardar: 'Guardar otra deuda', botones: [_boton('Sumarlo', 'mano-sumar', { id: c.id })] };
  }
  if (m.tipo === 'cuenta') {
    const c = datos.activas(s.cuentas).find(x => _mismo(x.nombre, m.nombre));
    return c && { clave: 'repetido', titulo: `Ya tienes una cuenta ${c.nombre}`, texto: 'Ponle otro nombre para no confundirlas.', botones: [] };
  }
  return null;
}

/**
 * El aviso que toca, o null: uno a la vez. `frena`: así no se guarda.
 * `guardar`: lo que dice el botón mientras el aviso está.
 * @param {Mano} m
 * @param {object} s
 * @param {Como} d
 * @returns {{ clave: string, titulo: string, texto: string, frena?: boolean, suave?: boolean, guardar?: string, botones: object[] }|null}
 */
export function aviso(m, s, d) {
  // Un pago que ya está se dice apenas tiene nombre, sin esperar el valor.
  if (!(m.monto > 0)) return m.tipo === 'fijos' ? _yaEsta(m, s, d) || null : null;
  const deMas = _sePasa(m, s, d) ?? _noAlcanza(m, s, d);
  if (deMas) return deMas;
  if (m.tipo === 'deudas' && avisoTasaAlta({ tipo: m.aQuien === 'persona' ? 'deuda-personal' : 'deuda-entidad', tasa: tasaDe(m) || '' })) {
    return { clave: 'interes', titulo: 'El interés parece muy alto', texto: 'Revisa que esté bien.', botones: [] };
  }
  const limite = m.tipo !== 'presupuesto' || cambiaSuLimite(m) ? null : m.soloParte ? limiteDeLaParte(m, s) : limiteDe(m.categoria, s);
  if (limite) {
    const antes = _n(m.soloParte ? limite.subcategorias[m.subcategoriaId] : limite.montoMensual);
    return { clave: 'limite', suave: true, guardar: 'Cambiar límite', titulo: `Ya tienes un límite de ${nombreDelLimite(m)}`, texto: `Es de ${f(antes)} al mes. Si guardas, cambia por este.`, botones: [] };
  }
  return _yaEsta(m, s, d) || null;
}

/**
 * Lo que se dice debajo del nombre: que ese pago ya está o que se parece a un
 * servicio (`m.parecido`, que se mira al salir del campo).
 * @returns {ReturnType<typeof aviso>}
 */
export function avisoDelNombre(m, s, d) {
  if (!['fijos', 'gasto'].includes(m.tipo)) return null;
  const ya = m.tipo === 'fijos' && _yaEsta(m, s, d);
  if (ya) return ya;
  const marca = m.parecido && marcaPorId(m.parecido);
  return marca ? { clave: 'parecido', suave: true, titulo: `¿Es ${marca.nombre}?`, texto: 'Así queda con su logo.', botones: [_boton(`Sí, es ${marca.nombre}`, 'mano-es-ese', { si: '1' }), _boton('No', 'mano-es-ese')] } : null;
}

// ── CÓMO QUEDA ───────────────────────────────────────────────────

const _progresoDelLimite = (m, s, d) => {
  const [anio, mes] = d.hoyISO.split('-').map(Number);
  const parte = m.soloParte && m.subcategoriaId ? { subcategorias: { [m.subcategoriaId]: _n(m.monto) || 1 }, soloParte: true } : {};
  return calcularProgreso({ categoria: m.categoria, montoMensual: _n(m.monto), ...parte }, s.gastos ?? [], anio, mes);
};

/** Lo que un pago se lleva del fondo de emergencia, en una línea, o ''. */
export function usaElFondo(m, s, d) {
  const cuenta = cuentaDe(m, s);
  if (!['pago-fijo', 'abono'].includes(m.tipo) || !(m.monto > 0) || !cuenta) return '';
  const dinero = dineroDeInicio({ disponible: datos.activas(s.cuentas).reduce((t, c) => t + _n(c.saldo), 0), ahorro: s.ahorro, compromisos: s.compromisos, gastos: s.gastos, hoyISO: d.hoyISO });
  const fondo = fondoQueUsa(m.monto, dinero);
  return fondo ? (d.ocultos ? 'Este pago usa tu fondo.' : `Usa ${_b(f(fondo.usa))} de tu fondo. Quedaría en ${_b(f(fondo.queda))}.`) : '';
}

const _alMes = m => m.monto / mesesHasta(m.hasta, m.desde);
const _inversion = (m) => ({ tipo: m.clase ?? 'Otro', monto: m.monto, tasaEA: tasaDe(m), plazoMeses: m.hasta ? mesesHasta(m.hasta, m.fecha) : 0 });

/**
 * Lo que ayuda a decidir, en una línea, o ''.
 * @returns {string}
 */
export function detalle(m, s, d) {
  if (!(m.monto > 0)) return '';
  const avanzado = d.nivel === 'avanzado';
  const dinero = (signo, llego) => datos.dineroConEsto(signo * m.monto, { ...s, hoyISO: d.hoyISO }, llego);
  switch (m.tipo) {
    case 'gasto': {
      const limite = d.nivel === 'principiante' ? null : datos.limiteDelGasto(m, { presupuestos: s.presupuestos, gastos: s.gastos, hoyISO: d.hoyISO });
      if (limite) return limite.pasa > 0 ? `Pasas tu límite de ${esc(limite.nombre)} por ${_b(f(limite.pasa))}.` : `${esc(limite.nombre)} llega a ${_b(f(limite.gastado))} de ${esc(f(limite.limite))} este mes.`;
      if (!avanzado || !m.categoria || !m.fecha.startsWith(d.hoyISO.slice(0, 7))) return '';
      return `${esc(m.categoria)} llega a ${_b(f(_progresoDelLimite(m, s, d).gastado + m.monto))} este mes.`;
    }
    case 'ingreso': {
      const { antes, despues } = dinero(1, { monto: m.monto, fecha: m.fecha, ingresoId: m.frecuencia ? m.fijoId : null });
      if (!despues?.conPagos || antes.minimo >= 0) return '';
      return despues.minimo < 0 ? `Va para tus pagos. Todavía te faltarían ${_b(d.plata(-despues.minimo))}.` : `Cubres los ${_b(d.plata(-antes.minimo))} que te faltaban para tus pagos.`;
    }
    case 'transferir': {
      const cobro = cobroDelGobierno(m, s);
      const partes = [m.comision > 0 && `El banco te cobró ${_b(f(m.comision))} por pasarlo.`, cobro > 0 && `El 4x1000 son ${_b(f(cobro))}.`].filter(Boolean);
      return partes.length ? partes.join(' ') : 'Solo cambia de lugar. Tienes el mismo dinero.';
    }
    case 'fijos': {
      if (m.queEs === 'compra') return m.cuotas > 1 && m.monto > 0 ? `Son ${m.cuotas} cuotas de ${esc(f(m.monto))}: ${_b(f(m.monto * m.cuotas))} en total.` : '';
      if (cambiaCadaVez(m)) return 'Como cambia cada vez, Finko te pregunta cuánto llegó.';
      if (d.nivel === 'principiante' || (m.frecuencia ?? 'Mensual') !== 'Mensual') return '';
      const mes = fijosDelMes({ compromisos: s.compromisos, gastos: s.gastos, prefijoMes: d.hoyISO.slice(0, 7), hoyISO: d.hoyISO });
      return `Con este, tus fijos suman ${_b(f(mes.falta + mes.pagado + m.monto))} en ${mesDe(d.hoyISO)}.`;
    }
    case 'deudas': {
      if (enUnaFecha(m)) return `Lo verás en Inicio unos días antes del ${Number(proximoDia(m.diaPago, d.hoyISO).slice(8))}.`;
      if (!(m.cuota > 0)) return '';
      if (avanzado) return `La cuota es el ${Math.round((m.cuota / m.monto) * 100)} % de lo que debes.`;
      const n = Math.ceil(m.monto / m.cuota);
      return `La pagas en cerca de ${n === 1 ? 'un mes' : `${n} meses`}, sin contar intereses.`;
    }
    case 'abono': { const c = cuentaDe(m, s); return c ? `En ${esc(c.nombre)} te quedan ${_b(d.plata(_n(c.saldo) - m.monto))}.` : ''; }
    case 'presupuesto':
      if (m.soloParte && limiteDe(m.categoria, s)) return `${esc(m.categoria)} sigue con su límite de ${_b(f(_n(limiteDe(m.categoria, s).montoMensual)))}.`;
      return avanzado && m.categoria ? `Vas en el ${_progresoDelLimite(m, s, d).porcentaje} % del límite.` : '';
    case 'fondo': {
      const queda = (dinero(0).antes?.minimo ?? 0) - m.monto;
      return dinero(0).antes?.conPagos && queda < 0 ? `Si lo guardas, te faltarían ${_b(d.plata(-queda))} para tus pagos.` : '';
    }
    case 'apartados': case 'metas': return avanzado && m.hasta ? `Son cerca de ${_b(f(Math.round((_alMes(m) * 12) / 52)))} por semana.` : '';
    case 'presto': {
      const c = cuentaDe(m, s);
      return c ? `En ${esc(c.nombre)} te quedan ${_b(d.plata(_n(c.saldo) - m.monto))}.` : '';
    }
    case 'inversion': {
      const r = proyectarInversion(_inversion(m));
      return r?.rendimiento > 0 ? `Al ${esc(m.interes)} % al año ganarías cerca de ${_b(f(Math.round(r.rendimiento)))} en ${mesesHasta(m.hasta, m.fecha)} meses.` : 'Queda aparte: no suma en tu dinero disponible.';
    }
    case 'me-pagaron': { const c = cuentaDe(m, s); return c ? `${esc(c.nombre)} sube a ${_b(d.plata(_n(c.saldo) + m.monto))}.` : ''; }
    case 'cuenta': {
      const total = datos.activas(s.cuentas).reduce((t, c) => t + _n(c.saldo), 0) + m.monto;
      return avanzado && total > m.monto ? `Sería el ${Math.round((m.monto / total) * 100)} % de tu dinero.` : '';
    }
    default: return '';
  }
}

/** Cómo va hoy, mientras no hay valor. */
function _comoVa(m, s, d) {
  if (m.tipo === 'fijos') return m.moneda ? 'Lo calculamos en pesos el día que lo pagues.' : 'Lo verás en Inicio unos días antes.';
  if (m.tipo === 'deudas') {
    const debe = _VIVOS.abono(s).reduce((t, c) => t + c.debe, 0);
    return debe ? `Hoy debes ${esc(d.plata(debe))} en total.` : '';
  }
  if (m.tipo !== 'presupuesto' || !m.categoria) return '';
  const { gastado } = _progresoDelLimite(m, s, d);
  return gastado ? `Este mes llevas ${esc(f(gastado))} en ${esc(nombreDelLimite(m))}.` : '';
}

/** Las frases de cómo queda: una o varias, cada una con un dato. */
function _consecuencia(m, s, d) {
  if (!(m.monto > 0)) return _comoVa(m, s, d);
  const cuenta = cuentaDe(m, s);
  const x = _elegido(m, s);
  const quedan = c => `En ${esc(c.nombre)} te quedan ${esc(d.plata(_n(c.saldo) - loQueSale(m, s)))}.`;
  switch (m.tipo) {
    case 'gasto': {
      if (datos.esTarjeta(m.cuentaId)) {
        const t = (s.compromisos ?? []).find(c => TARJETA_PREFIJO + c.id === m.cuentaId);
        return t ? [`Tu tarjeta sube a ${esc(d.plata(_n(t.saldoTotal) + m.monto))}.`, 'Tus cuentas no cambian.'] : '';
      }
      if (datos.faltaLaTarjeta(m)) return '';
      return cuenta ? quedan(cuenta) : 'Tus cuentas no cambian.';
    }
    case 'ingreso': return cuenta ? `${esc(cuenta.nombre)} sube a ${esc(d.plata(_n(cuenta.saldo) + m.monto))}.` : m.bancoNuevo ? `Finko agrega tu cuenta ${esc(m.bancoNuevo)} con ${esc(f(m.monto))}.` : '';
    case 'transferir': {
      const destino = destinoDe(m, s);
      return cuenta && destino && cuenta.id !== destino.id ? [`${esc(cuenta.nombre)} queda en ${esc(d.plata(_n(cuenta.saldo) - loQueSale(m, s)))}.`, `${esc(destino.nombre)} queda en ${esc(d.plata(_n(destino.saldo) + m.monto))}.`] : '';
    }
    case 'fijos': {
      if (m.yaPago) return cuenta ? quedan(cuenta) : 'Tus cuentas no cambian.';
      if (m.primera === d.hoyISO) return ['Es para hoy.', 'Lo ves en Inicio.'];
      return [`${m.primera ? `El ${fechaLarga(m.primera, d.hoyISO)}` : 'Cada vez'} ${m.automatico ? 'se descuentan' : 'pagas'} ${esc(f(m.monto))}${cuenta ? ` ${m.automatico ? 'de' : 'desde'} ${esc(cuenta.nombre)}` : ''}.`, 'Lo verás en Inicio unos días antes.'];
    }
    case 'deudas': return `En total debes ${esc(d.plata(_VIVOS.abono(s).reduce((t, c) => t + c.debe, 0) + m.monto))}.`;
    case 'pago-fijo': return cuenta ? quedan(cuenta) : 'Tus cuentas no cambian.';
    case 'abono': {
      if (!x) return '';
      const c = s.compromisos.find(y => y.id === x.id);
      const saldo = x.debe - (m.monto - interesDelPago(c, s.gastos ?? [], m.monto, m.fecha));
      return saldo > 0 ? `Quedas debiendo ${esc(d.plata(saldo))}.` : 'Con este abono, terminas de pagarla.';
    }
    case 'presupuesto': {
      if (!m.categoria) return '';
      const { gastado, restante } = _progresoDelLimite(m, s, d);
      if (!gastado) return 'Lo verás en Inicio cuando te acerques.';
      return restante >= 0 ? [`Este mes llevas ${esc(f(gastado))}.`, `Te quedan ${esc(f(restante))}.`] : [`Este mes ya llevas ${esc(f(gastado))}.`, 'Quedaría pasado.'];
    }
    case 'fondo': return [`Tu fondo queda en ${esc(d.plata(totalDelFondo(s) + m.monto))}.`, `El dinero sigue en ${cuenta ? esc(cuenta.nombre) : 'tus cuentas'}.`];
    case 'fondo-sacar': return [`En tu fondo quedan ${esc(d.plata(totalDelFondo(s) - m.monto))}.`, 'El dinero sigue en tus cuentas.'];
    case 'apartados': case 'metas':
      return m.hasta ? `Guarda ${esc(f(Math.ceil(_alMes(m))))} al mes y en ${mesYAnio(m.hasta)} ${m.tipo === 'metas' ? 'la' : 'lo'} tienes.` : '¿Para cuándo es? Con la fecha te decimos cuánto guardar al mes.';
    case 'inversion': return cuenta ? quedan(cuenta) : 'Tus cuentas no cambian.';
    case 'presto': return `${esc(m.nombre.trim() || 'Esa persona')} te debe ${esc(f(m.monto))}.`;
    case 'me-pagaron': return x ? (x.debe - m.monto > 0 ? `${esc(x.nombre)} te queda debiendo ${esc(d.plata(x.debe - m.monto))}.` : `${esc(x.nombre)} queda a paz y salvo.`) : '';
    case 'cuenta': return `Tu dinero disponible sube a ${esc(d.plata(datos.activas(s.cuentas).reduce((t, c) => t + _n(c.saldo), 0) + m.monto))}.`;
    default: return '';
  }
}

/**
 * La línea que va sobre el botón: cómo queda si se guarda o, sin valor
 * todavía, cómo va hoy.
 * @returns {string}
 */
export const comoQueda = (m, s, d) => [_consecuencia(m, s, d)].flat().join(' ');

/**
 * Lo mismo, para el aviso de lo que se guardó: cada dato en su línea y sin
 * punto final (regla del 2026-12-24, `docs/DISENO.md` sección 6).
 * @returns {string[]}
 */
export const lineasDeComoQueda = (m, s, d) => sinPunto(_consecuencia(m, s, d));

// ── CAMBIAR DE TIPO ──────────────────────────────────────────────

/** El campo del nombre es una persona: "Droguería" no sirve ahí. */
const _DE_ALGUIEN = new Set(['deudas', 'presto']);

/**
 * Lo mismo, como otra cosa: queda el valor, el nombre, la cuenta y la fecha.
 * @param {Mano} m
 * @param {string} tipo
 * @returns {Partial<Mano>}
 */
export function loQueQueda(m, tipo) {
  const nombre = _DE_ALGUIEN.has(tipo) === _DE_ALGUIEN.has(m.tipo) ? m.nombre : '';
  const cuentaId = (datos.esTarjeta(m.cuentaId) || datos.faltaLaTarjeta(m)) && tipo !== 'gasto' ? undefined : m.cuentaId;
  // Lo que se puso solo (la cuota, el arriendo de siempre) era de lo otro.
  const monto = m.montoPuesto && m.monto === m.montoPuesto ? null : m.monto;
  return { monto, nombre, fecha: m.fecha, ...(cuentaId === undefined ? {} : { cuentaId }), ...(m.nota ? { nota: m.nota } : {}) };
}

/**
 * Lo que Finko entendió de una frase o un archivo, para seguir a mano. En un
 * préstamo, una meta o una reserva la fecha que se dice es para cuándo.
 * @param {object} a La anotación de `entender()`.
 * @returns {Partial<Mano>}
 */
export function deLaAnotacion(a) {
  const paraCuando = ['presto', 'metas', 'apartados'].includes(a.tipo);
  const limpio = {
    tipo: a.personaId ? 'me-pagaron' : a.tipo, monto: a.monto > 0 ? a.monto : null, nombre: a.nombre ?? '', categoria: a.categoria ?? null, cuentaId: a.cuentaId ?? (a.conCual ? null : undefined), conCual: a.conCual,
    destinoId: a.destinoId, cuotas: a.cuotas ?? undefined, cuota: a.cuota ?? undefined, diaPago: a.diaPago ?? undefined, frecuencia: a.frecuencia ?? undefined, yaPago: a.yaPago ?? undefined, id: a.deudaId ?? a.personaId ?? a.fijoId ?? undefined,
    ...(['abono', 'pago-fijo'].includes(a.tipo) && a.cuentaId ? { cuentaDicha: true } : {}), ...(a.soloParte ? { soloParte: true, subcategoriaId: a.subcategoriaId } : {}), ...(a.retiro ? { retiro: true } : {}),
    ...(paraCuando ? { hasta: a.fecha ?? null } : { fecha: a.fecha ?? undefined }), ...(a.bancoNuevo && a.tipo === 'ingreso' ? { bancoNuevo: a.bancoNuevo } : {}),
    ...(a.moneda ? { moneda: a.moneda, montoOriginal: a.montoOriginal, pesosDichos: a.monto > 0 && !a.enMoneda?.estimado } : {}),
    ...(a.categoria ? { categoriaDicha: true } : {}), ...(a.frecuencia ? { repiteDicho: true } : {}),
    ...(a.deTipo ? { aQuien: a.categoria === 'Tarjeta de crédito' ? 'tarjeta' : a.deTipo === 'deuda-personal' ? 'persona' : 'banco' } : {}),
  };
  return Object.fromEntries(Object.entries(limpio).filter(([, v]) => v !== undefined));
}

/** ¿Hay algo que valga la pena guardar como borrador? */
export const llevaAlgo = m => m.monto > 0 || Boolean(m.nombre.trim());

/** "Gasto: Droguería, $100.000". */
export const resumen = (m) => {
  const que = [m.nombre.trim() || m.categoria || '', m.monto > 0 ? f(m.monto) : ''].filter(Boolean).join(', ');
  return `${FORMULARIOS[m.tipo].nombre}: ${que}`;
};
