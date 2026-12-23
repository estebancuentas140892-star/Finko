/**
 * mano.js - "Llenar a mano" (ADR 288): un solo formulario, en el teléfono,
 * para todo lo que se anota en Finko. Se abre desde el +, y se cambia de tipo
 * sin perder lo escrito.
 *
 * - Qué hay y cómo se llama: `mano-tipos.js`. Las cuentas y los avisos:
 *   `mano-datos.js`. El HTML: `mano-vista.js`. Guardar: `mano-guardar.js`.
 * - Se pinta entero al tocar algo; mientras se escribe, solo lo que cambia
 *   (`_pintarCuentas`), para no perder el teclado.
 */

import { S } from '../core/state.js';
import { save } from '../core/storage.js';
import { iconoDeCategoriaGasto, SUBCATEGORIAS_GASTO } from '../core/constants.js';
import { announce } from '../infra/a11y.js';
import { bancoClase } from '../infra/bancos.js';
import { lineaDelCobro, pesosEstimados, valorDelDia } from '../infra/cobro-textos.js';
import { icon, iconoCategoria } from '../infra/icons.js';
import { desdeMiles } from '../infra/miles.js';
import { textoEnMoneda } from '../infra/monedas.js';
import { nivelActual, seOfreceLugar } from '../infra/nivel.js';
import { parte } from '../infra/partes.js';
import { nombreDelServicio } from '../infra/marcas.js';
import { montosOcultos } from '../infra/privacidad.js';
import { sueleSerFijo } from '../infra/suele-ser-fijo.js';
import { hijosDeCategoria } from '../infra/taxonomia.js';
import { esc, f, hoy } from '../infra/utils.js';
import { cuandoSePaga } from '../dominio/compromisos/fijos-textos.js';
import { cambiosDeCuando, proximoDespuesDe } from '../dominio/compromisos/logic/fijos-mes.js';
import { entender } from '../dominio/documentos/entender.js';
import { guardarConElGasto, tarjetasConCupo } from '../dominio/documentos/index.js';
import { TIPOS_INVERSION } from '../dominio/inversiones/logic.js';
import { igualarSaldo } from '../dominio/tesoreria/acciones/cuentas.js';
import { dispatch, registrarAccion } from './actions.js';
import * as sabe from './anotar-datos.js';
import { cadaCuanto } from './anotar-tipos.js';
import * as hojas from './anotar-vista.js';
import { htmlCalendario, montarCalendario } from './calendario-finko.js';
import { hojaMoneda } from './en-moneda.js';
import { htmlCuando } from './fijo-vista.js';
import * as datos from './mano-datos.js';
import { guardarLoDeMano, sumarALaDeuda } from './mano-guardar.js';
import { FORMULARIOS, grandeDe, loQueSeElige } from './mano-tipos.js';
import * as vista from './mano-vista.js';
import { abrirMiniHoja, cerrarMiniHoja, htmlMiniHoja } from './mini-hoja.js';
import { abrirModal, cerrarModal } from './modales.js';
import { mostrarToast } from './toast.js';

/** Cuántas categorías se ofrecen de una vez en un límite. */
const CATEGORIAS_A_LA_VISTA = 5;

const _el = id => document.getElementById(id);
const _overlay = () => _el('modal-mano');
const _mini = () => _el('mano-mini').firstElementChild;

/** @type {import('./mano-datos.js').Mano & Record<string, any>} */
let _m;
/**
 * Cómo está la pantalla. `cambiar`: se llegó a "¿Qué es?" con algo ya
 * llenado. `mas`: los datos de más están a la vista. `error`: lo que faltó al
 * tocar Guardar. `listo`: ya se guardó, no hay borrador que dejar.
 * @type {{ pantalla: 'form'|'todas'|'camino', cambiar: boolean, mas: boolean, error: { campo: string, texto: string }|null, listo: boolean }}
 */
let _p;
/** Lo que se estaba llenando antes de ir a agregar una cuenta. */
let _volver = null;
let _cuando = {};
let _anio = 0;

// ── LO QUE FINKO SABE ────────────────────────────────────────────

const _oculto = () => montosOcultos();
/** @returns {import('./mano-datos.js').Como & Record<string, any>} */
const _d = () => ({
  hoyISO: hoy(), nivel: nivelActual(), ocultos: _oculto(), plata: n => (_oculto() ? '$ ••••••' : f(n)),
  cuentas: sabe.activas(S.cuentas ?? []), tarjetas: tarjetasConCupo(), cadaMes: false,
  factura: () => (_m.adjunto ? guardarConElGasto(_m.adjunto) : null),
});

/** Si no se dice con cuál, la de siempre. */
const _CON_CUENTA = new Set(['gasto', 'ingreso', 'transferir', 'fijos', 'abono', 'fondo', 'metas-aporte', 'apartados-aporte', 'inversion', 'presto', 'me-pagaron']);

/** Completa lo que la persona no tiene que decir. */
function _completar(m) {
  const { cuentas, hoyISO } = _d();
  m.fecha ??= hoyISO;
  m.desde = hoyISO;
  if (_CON_CUENTA.has(m.tipo) && m.cuentaId === undefined) m.cuentaId = sabe.cuentaDeSiempre(cuentas, S.gastos ?? [], m.categoria) ?? cuentas[0]?.id ?? null;
  if (m.tipo === 'transferir' && !m.destinoId) {
    const otra = cuentas.find(c => c.id !== m.cuentaId);
    m.destinoId = otra?.id ?? (cuentas.some(c => bancoClase(c.banco) === 'efectivo') ? null : datos.EFECTIVO_NUEVO);
  }
  if (m.tipo === 'fijos') {
    m.frecuencia ??= 'Mensual';
    m.diaPago ??= Number(hoyISO.slice(8));
    m.primera = m.fechaInicio ?? proximoDespuesDe({ tipo: 'fijo', activo: true, frecuencia: m.frecuencia, diaPago: m.diaPago, fechaInicio: null }, [], '', hoyISO);
  }
  const fondo = S.ahorro?.fondoEmergencia;
  if (m.tipo === 'fondo' && fondo?.activo) m.cuentaId = fondo.guardadoEn?.cuentaId ?? null;
  if (m.tipo === 'deudas') m.aQuien ??= 'persona';
  const cuales = datos.deCuales(m.tipo, S);
  if (cuales.length === 1) m.id = cuales[0].id;
  _porElNombre(m);
  return m;
}

/** Lo que el nombre dice: la categoría de un gasto o cada cuánto llega un ingreso. */
function _porElNombre(m) {
  if (m.tipo === 'cuenta' && !m.bancoDicho) m.banco = datos.bancoDelNombre(m.nombre) ?? m.banco ?? null;
  if (m.tipo === 'gasto' && !m.categoriaDicha) {
    m.categoria = m.nombre.trim()
      ? sabe.categoriaDeSiempre(S.gastos ?? [], m.nombre) ?? sabe.categoriaDeSiempre(S.gastos ?? [], nombreDelServicio(m.nombre)) ?? entender({ texto: `${m.nombre} 1000`, tipo: 'gasto', firme: true, hoy: hoy(), cuentas: [] }).lista[0]?.categoria ?? null
      : null;
  }
  if (m.tipo === 'ingreso' && !m.repiteDicho) {
    const { frecuencia, fijo } = sabe.repeticionDelIngreso({ ...m, categoria: m.categoria ?? null }, S);
    Object.assign(m, { frecuencia, fijoId: fijo?.id ?? null });
  }
}

/**
 * "Prime" queda como "Prime Video" al salir del campo, a la vista (ADR 291).
 * Si la persona lo vuelve a escribir corto, así se queda.
 */
function _nombreCompleto() {
  if (!['gasto', 'fijos'].includes(_m?.tipo) || _m.nombreCorto === _m.nombre) return;
  const nombre = nombreDelServicio(_m.nombre, { fijo: _m.tipo === 'fijos' });
  if (nombre === _m.nombre) return;
  Object.assign(_m, { nombreCorto: _m.nombre, nombre });
  const campo = _el('mano-nombre');
  if (campo) { campo.value = nombre; _crecer(); }
}

const _nuevo = (tipo, con = {}) => _completar({ tipo, monto: null, nombre: '', ...con });

/** Cambia de tipo sin perder lo que sirve. */
function _pasarA(tipo) {
  _m = _nuevo(tipo, _m ? datos.loQueQueda(_m, tipo) : {});
  Object.assign(_p, { pantalla: 'form', cambiar: false, mas: false, error: null });
}

/** ¿Se ofrece? Inversión, por ejemplo, no se le ofrece a Principiante. */
const _ofrece = tipo => (tipo === 'gasto' ? true : seOfreceLugar(FORMULARIOS[tipo].parte));

/** ¿Hay que preguntar cuál de las dos cosas es? Solo si ya hay algo a qué sumarle. */
const _preguntaCual = (tipo) => { const otro = loQueSeElige(tipo); return Boolean(otro) && datos.hayDe(otro, S); };

/** La otra moneda, con sus pesos (ADR 280). */
function _enPesos() {
  if (!_m.moneda) { _m.enMoneda = undefined; return; }
  const dia = valorDelDia(_m.moneda, _m.fecha);
  const e = { moneda: _m.moneda, montoOriginal: _m.montoOriginal, ...dia };
  if (!_m.pesosDichos) _m.monto = pesosEstimados(e);
  _m.enMoneda = { ...e, monto: _m.monto, estimado: !_m.pesosDichos && Boolean(dia.cot) };
}

// ── LAS PIEZAS DE CADA FORMULARIO ────────────────────────────────

const _A_DONDE = new Set(['ingreso', 'me-pagaron']);
const _preguntaDeLaCuenta = tipo => (_A_DONDE.has(tipo) ? '¿A dónde llegó?' : tipo === 'fondo' ? '¿Dónde está?' : tipo === 'fijos' && !_m.yaPago ? '¿Con qué lo pagas?' : '¿Con qué pagaste?');

function _fichas(d) {
  const m = _m;
  const lista = [];
  const cuenta = () => vista.htmlFichaCuenta(m, { ...d, tarjetas: m.tipo === 'gasto' ? d.tarjetas : [], pregunta: _preguntaDeLaCuenta(m.tipo) });
  const fecha = () => hojas.htmlFichaDeLaFecha(m, { hoyISO: d.hoyISO, accion: 'mano-hoja' });
  const mes = (con, sin) => vista.ficha('mes', 'agenda', m.hasta ? `${con} ${datos.mesYAnio(m.hasta)}` : sin);
  switch (m.tipo) {
    case 'gasto':
      if (d.cuentas.length || d.tarjetas.length) lista.push(cuenta());
      if (sabe.esTarjeta(m.cuentaId)) lista.push(vista.ficha('cuotas', '', m.cuotas > 1 ? `${m.cuotas} cuotas` : 'Una cuota'));
      lista.push(fecha());
      if (d.nivel !== 'principiante' || !m.nombre.trim()) lista.push(hojas.htmlFichaDeLaCategoria(m, { personalizadas: S.categoriasPersonalizadas ?? [], accion: 'mano-hoja' }));
      break;
    case 'ingreso': lista.push(cuenta(), fecha(), vista.ficha('repite', 'recurring', m.frecuencia ? cadaCuanto(m.frecuencia) : 'Solo esta vez')); break;
    case 'transferir': case 'fondo-sacar': lista.push(fecha()); break;
    case 'fijos':
      if (d.cuentas.length) lista.push(cuenta());
      lista.push(vista.ficha('cuando', 'agenda', cuandoSePaga({ tipo: 'fijo', activo: true, frecuencia: m.frecuencia, diaPago: m.diaPago, fechaInicio: m.fechaInicio ?? null }, m.primera)));
      if (d.nivel !== 'principiante' && m.cuentaId) lista.push(vista.fichaQueCambia('automatico', m.automatico ? 'recurring' : 'personales', m.automatico ? 'Se descuenta solo' : 'Lo pago yo', m.automatico ? '' : '1'));
      break;
    case 'deudas':
      lista.push(vista.ficha('aQuien', m.aQuien === 'persona' ? 'personales' : 'cuentas', _A_QUIEN[m.aQuien]), vista.ficha('dia', 'agenda', m.diaPago ? `El ${m.diaPago} de cada mes` : 'Sin fecha'));
      break;
    case 'presupuesto':
      lista.push(`<span class="mano-dicho">${icon('recurring')}Cada mes</span>`);
      if (m.categoria && !datos.cambiaSuLimite(m) && hijosDeCategoria(SUBCATEGORIAS_GASTO, m.categoria).length) lista.push(hojas.htmlFicha('parte', '<span>Solo una parte</span>', { accion: 'mano-solo-parte', flecha: false }));
      break;
    case 'fondo': if (d.cuentas.length && !S.ahorro?.fondoEmergencia?.activo) lista.push(cuenta()); lista.push(fecha()); break;
    case 'metas': case 'apartados': lista.push(mes('Para', '¿Para cuándo?')); break;
    case 'metas-aporte': case 'apartados-aporte': if (d.cuentas.length) lista.push(cuenta()); break;
    case 'inversion': if (d.cuentas.length) lista.push(cuenta()); lista.push(fecha(), mes('Hasta', 'Sin fecha de salida')); break;
    case 'presto': if (d.cuentas.length) lista.push(cuenta()); lista.push(fecha(), mes('Te paga en', 'Sin fecha de pago')); break;
    case 'cuenta': lista.push(hojas.htmlFicha('banco', m.banco ? `${vista.logoDelBanco(m.banco)}<span>${esc(m.banco)}</span>` : `${icon('cuentas')}<span>¿Dónde está?</span>`, { accion: 'mano-hoja' })); break;
    default: if (d.cuentas.length) lista.push(cuenta()); lista.push(fecha());
  }
  return `<div class="ano-fichas">${lista.join('')}</div>`;
}

const _A_QUIEN = { persona: 'Una persona', banco: 'Un banco o una tienda', tarjeta: 'Una tarjeta de crédito' };

/** Lo que no hace falta para guardar. */
function _filas() {
  const m = _m;
  const nota = { hoja: 'nota', icono: 'nota', rotulo: 'Una nota', valor: m.nota };
  const interes = { hoja: 'interes', icono: 'percent', rotulo: m.tipo === 'inversion' ? 'Cuánto te da al año' : _interesDelMes() ? 'Interés al mes' : 'Interés al año', valor: m.interes ? `${m.interes} %` : '' };
  const moneda = { hoja: 'moneda', icono: 'saldo', rotulo: m.tipo === 'gasto' ? 'Pagué en otra moneda' : 'Me lo cobran en otra moneda', valor: m.moneda ? textoEnMoneda(m.montoOriginal, m.moneda) : '' };
  const factura = { hoja: 'factura', icono: 'camara', rotulo: 'Factura', valor: m.adjunto ? 'Agregada' : '' };
  switch (m.tipo) {
    case 'gasto': return [factura, moneda];
    case 'transferir': return [{ hoja: 'comision', icono: 'cuentas', rotulo: 'El banco cobró por pasarlo', valor: m.comision ? f(m.comision) : '' }, nota];
    case 'fijos': return [
      { campo: 'yaPago', icono: 'check-circle', rotulo: 'Ya pagué el primero', puesto: Boolean(m.yaPago) }, { campo: 'cambia', icono: 'cambia', rotulo: 'El valor cambia cada vez', puesto: Boolean(m.cambia) },
      moneda, ...(m.yaPago ? [factura] : []),
    ];
    case 'deudas': return [
      { hoja: 'cuota', icono: 'recurring', rotulo: 'Cuota de cada mes', valor: m.cuota ? f(m.cuota) : '' }, interes,
      ...(sabe.activas(S.cuentas).length ? [{ campo: 'meEntro', icono: 'entra', rotulo: 'Ese dinero me entró hoy', puesto: Boolean(m.meEntro) }] : []),
      ...(m.meEntro ? [{ hoja: 'cuenta', icono: 'cuentas', rotulo: 'A qué cuenta entró', valor: datos.cuentaDe(m, S)?.nombre ?? 'Elegir' }] : []), nota,
    ];
    case 'inversion': return [{ hoja: 'clase', icono: 'inversion', rotulo: 'Qué es', valor: m.clase ?? '' }, interes];
    case 'presto': return [interes, nota];
    case 'fondo': case 'fondo-sacar': case 'metas': case 'apartados': return [nota];
    default: return [];
  }
}

/** Una persona cobra al mes; un banco dice su tasa al año. */
const _interesDelMes = () => _m.tipo === 'presto' || (_m.tipo === 'deudas' && _m.aQuien === 'persona');

/** "¿Lo pagas cada mes?", cuando el nombre suena a pago fijo. */
function _siEsFijo(d) {
  if (_m.tipo !== 'gasto' || d.nivel === 'avanzado' || _m.noEsFijo || _m.cuotas > 1 || sabe.esTarjeta(_m.cuentaId) || !sueleSerFijo(_m.nombre, _m.monto)) return '';
  return vista.htmlAviso({ suave: true, titulo: '¿Lo pagas cada mes?', texto: 'Si es así, va mejor en Fijos.', botones: [{ texto: 'Sí, es fijo', accion: 'mano-es-fijo', datos: {} }, { texto: 'No', accion: 'mano-no-es-fijo', datos: {} }] });
}

function _enOtraMoneda(d) {
  const e = _m.enMoneda;
  if (!e) return '';
  return vista.htmlDetalle(esc(lineaDelCobro(e, d.nivel))) + (_m.monto > 0 || _m.tipo === 'fijos' ? '' : vista.htmlDetalle('Escribe arriba cuánto te cobraron en pesos.'));
}

/** De dónde salió el valor con que se abrió un límite (ADR 290). */
const _elSugerido = () => (_m.sugerido && _m.categoria === _m.sugerido.categoria && _m.monto === _m.sugerido.monto ? vista.htmlDetalle(`Te sugerimos ${esc(f(_m.monto))} ${esc(_m.sugerido.porque)}. Lo puedes cambiar.`) : '');

/** Lo que cambia mientras se escribe. */
const _htmlSi = (d) => {
  const aviso = datos.aviso(_m, S, d);
  return _elSugerido() + _enOtraMoneda(d) + (aviso?.frena ? '' : vista.htmlDetalle(datos.detalle(_m, S, d))) + vista.htmlAviso(aviso) + (aviso ? '' : _siEsFijo(d));
};

function _htmlPie(d) {
  const aviso = datos.aviso(_m, S, d);
  return vista.htmlPie(aviso?.frena ? '' : datos.comoQueda(_m, S, d), aviso?.guardar ?? (datos.cambiaSuLimite(_m) ? 'Cambiar límite' : FORMULARIOS[_m.tipo].guardar));
}

/** Lo último que llegó, para no escribirlo otra vez. */
function _loUltimo(d) {
  if (_m.tipo !== 'ingreso' || datos.llevaAlgo(_m)) return '';
  const lista = sabe.loUltimoQueLlego(S.ingresosPuntuales, d.hoyISO).map(i => ({ id: i.id, nombre: i.descripcion, monto: i.monto, logo: '' }));
  return hojas.htmlSeguido('Lo último que te llegó', lista, 'tesoreria', 'mano-ultimo');
}

function _cuerpo(d) {
  const t = FORMULARIOS[_m.tipo];
  const error = campo => (_p.error?.campo === campo ? _p.error.texto : '');
  const partes = [];
  if (_m.tipo === 'transferir') partes.push(vista.htmlEntre(_m, d.cuentas, error('cuenta') || error('destino')));
  if (t.que) partes.push(vista.htmlNombre(_m, error('nombre')));
  if (t.cual && _m.tipo === 'presupuesto') partes.push(vista.htmlEnQue(_m, _categorias(d), error('cual')));
  else if (t.cual) partes.push(vista.htmlCual(_m, datos.deCuales(_m.tipo, S).map(x => ({ ...x, sub: vista.subDe(_m.tipo, x, d.plata) })), error('cual')));
  partes.push(_fichas(d));
  const suelto = ['cuenta', 'banco'].map(error).find(Boolean);
  if (suelto && _m.tipo !== 'transferir') partes.push(vista.htmlError('dato', suelto));
  partes.push(`<div id="mano-si">${_htmlSi(d)}</div>`, vista.htmlMas(_filas(), _p.mas), _loUltimo(d));
  return partes.join('');
}

/** Las que más se usan y, si es otra, la elegida primero. */
function _categorias(d) {
  const todas = sabe.categoriasParaElegir(S).map(c => ({ nombre: c.nombre, html: iconoCategoria(c.icono) }));
  const primeras = todas.slice(0, CATEGORIAS_A_LA_VISTA);
  if (!_m.categoria || primeras.some(c => c.nombre === _m.categoria)) return primeras;
  return [{ nombre: _m.categoria, html: iconoCategoria(iconoDeCategoriaGasto(_m.categoria, d.personalizadas ?? S.categoriasPersonalizadas ?? [])) }, ...primeras.slice(0, -1)];
}

// ── PINTAR ───────────────────────────────────────────────────────

/** @param {{ arriba?: boolean, foco?: string }} [opciones] `foco`: a quién vuelve el foco, que se acaba de pintar otra vez. */
function _pintar({ arriba = false, foco = '' } = {}) {
  const d = _d();
  const overlay = _overlay();
  const form = _p.pantalla === 'form';
  const tipo = _m?.tipo ?? '';
  if (form) _enPesos();
  overlay.dataset.pantalla = _p.pantalla;
  overlay.dataset.parte = _p.pantalla === 'todas' ? 'registrar' : FORMULARIOS[tipo].parte;
  _el('mano-titulo').textContent = _p.pantalla === 'todas' ? '¿Qué es?' : FORMULARIOS[tipo].nombre;
  _el('mano-atras').hidden = _p.pantalla !== 'todas' || !_m;
  _el('mano-cambiar').hidden = !form || Boolean(_volver);
  const arribaDe = {
    form: () => vista.htmlValor(_m, _p.error?.campo === 'monto' ? _p.error.texto : ''),
    todas: () => (_p.cambiar && datos.llevaAlgo(_m) ? '<p class="mano-sub">Conservas lo que ya llenaste.</p>' : ''),
    camino: () => `<p class="mano-pregunta">${tipo === 'fondo' ? '¿Qué vas a hacer?' : '¿Qué vas a anotar?'}</p>`,
  };
  _el('mano-arriba').innerHTML = arribaDe[_p.pantalla]();
  _el('mano-cuerpo').innerHTML = form ? _cuerpo(d) : _p.pantalla === 'camino' ? vista.htmlCaminos(tipo) : vista.htmlTodas({ elegido: _m ? grandeDe(tipo) : '', ofrece: _ofrece });
  _el('mano-pie').innerHTML = form ? _htmlPie(d) : '';
  _crecer();
  if (arriba) _el('mano-form').scrollTop = 0;
  if (foco) overlay.querySelector(foco)?.focus({ preventScroll: true });
}

/** El nombre crece con lo que se escribe, en vez de cortarse. */
function _crecer() {
  const nombre = _el('mano-nombre');
  if (!nombre) return;
  nombre.style.height = 'auto';
  nombre.style.height = `${nombre.scrollHeight}px`;
}

/** Lo que depende de lo escrito, sin tocar el campo. */
function _pintarCuentas() {
  const d = _d();
  _el('mano-si').innerHTML = _htmlSi(d);
  _el('mano-pie').innerHTML = _htmlPie(d);
}

/** Las fichas dependen del nombre: la categoría de un gasto, el banco de una cuenta. */
const _pintarFichas = () => { _el('mano-cuerpo').querySelector(':scope > .ano-fichas').outerHTML = _fichas(_d()); };

// ── ABRIR Y CERRAR ───────────────────────────────────────────────

/**
 * @param {{ tipo?: string, con?: object, borrador?: boolean }} [opciones]
 *   Sin `tipo`, abre "¿Qué es?". `con`: lo que ya se sabe (`deLaAnotacion`).
 *   `borrador`: sigue con lo que se dejó a medias.
 */
export function abrirMano({ tipo = '', con = null, borrador = false } = {}) {
  _registrar();
  _volver = null;
  _p = { pantalla: 'form', cambiar: false, mas: false, error: null, listo: false };
  _m = null;
  if (borrador && S.config.borrador) _m = _completar({ ...S.config.borrador });
  else if (tipo) {
    _m = _nuevo(tipo, con ?? {});
    if (!con && _preguntaCual(tipo)) _p.pantalla = 'camino';
  } else _p.pantalla = 'todas';
  const overlay = _overlay();
  if (!overlay.hasAttribute('data-open')) abrirModal(overlay);
  _pintar({ arriba: true });
  if (borrador) olvidarBorrador();
  if (_p.pantalla === 'form') _el('mano-titulo').focus({ preventScroll: true });
}

/** Lo que se dejó a medias, para ofrecerlo en el +. */
export const borradorDeMano = () => (S.config.borrador && FORMULARIOS[S.config.borrador.tipo] ? S.config.borrador : null);

export function olvidarBorrador() {
  if (!S.config.borrador) return;
  delete S.config.borrador;
  save();
}

/** Un límite que se abrió con su valor y no se tocó: no hay nada que guardar. */
const _comoSeAbrio = () => _m.tipo === 'presupuesto' && (_m.monto === _m.sugerido?.monto || (datos.cambiaSuLimite(_m) && _m.monto === Number(datos.limiteDe(_m.categoria, S)?.montoMensual)));

/** Al cerrar sin guardar, lo que se llevaba queda esperando. */
function _alCerrar() {
  _cerrarHoja();
  if (_volver) { const estado = _volver; setTimeout(() => _regresar(estado, null), 0); return; }
  if (_p.listo || !_m || !datos.llevaAlgo(_m) || _comoSeAbrio()) return;
  // El archivo y la tasa no se guardan con el borrador: se leen otra vez.
  const { adjunto: _a, enMoneda: _e, ...borrador } = _m;
  S.config.borrador = borrador;
  save();
  mostrarToast({ titulo: 'Guardamos lo que llevabas', detalle: `${datos.resumen(_m)}.`, icono: 'edit', accion: { texto: 'Seguir', alTocar: () => abrirMano({ borrador: true }) } });
}

function _irA(accion, con = {}) {
  const puente = document.createElement('button');
  Object.assign(puente.dataset, { action: accion, ...con });
  dispatch(puente, new Event('click'));
}

// ── AGREGAR UNA CUENTA Y VOLVER ──────────────────────────────────

function _agregarCuenta() {
  const campo = _mini()?.dataset.hoja === 'destino' ? 'destinoId' : 'cuentaId';
  _cerrarHoja();
  _volver = { m: _m, p: _p, campo };
  _p = { pantalla: 'form', cambiar: false, mas: false, error: null, listo: false };
  _m = _nuevo('cuenta');
  _pintar({ arriba: true, foco: '#mano-titulo' });
}

/** Otra vez lo de antes, con la cuenta nueva puesta si se guardó. */
function _regresar({ m, p, campo }, cuentaId) {
  _volver = null;
  _m = m;
  _p = p;
  if (cuentaId) _m[campo] = cuentaId;
  if (!_overlay().hasAttribute('data-open')) abrirModal(_overlay());
  _pintar({ foco: `[data-hoja="${campo === 'destinoId' ? 'destino' : 'cuenta'}"]` });
}

// ── LAS HOJAS CHICAS ─────────────────────────────────────────────

const _LISTO = hojas.boton({ texto: 'Listo', accion: 'mano-casilla' });
const _PONER = 'mano-poner';
const _casilla = (titulo, tipo, rotulo, valor, sub = null) => ({ titulo, sub, cuerpo: vista.htmlHojaCasilla({ tipo, rotulo, valor }), pie: _LISTO });

const _TITULO_CUENTA = { ingreso: '¿A dónde llegó?', 'me-pagaron': '¿A dónde llegó?', transferir: '¿De dónde sale?', fondo: '¿Dónde está?', deudas: '¿A qué cuenta entró?' };
/** Los que pueden salir de una cuenta que no está en Finko. */
const _POR_FUERA = new Set(['fijos', 'abono', 'metas-aporte', 'apartados-aporte', 'inversion', 'presto']);

const HOJAS = {
  cuenta: () => {
    const { cuentas, tarjetas, ocultos } = _d();
    if (!cuentas.length && _m.tipo === 'ingreso') return { titulo: '¿A dónde llegó?', sub: 'Finko agrega la cuenta al guardar.', cuerpo: hojas.htmlHojaBancos({ accion: _PONER, elegido: _m.bancoNuevo }) };
    return {
      titulo: _TITULO_CUENTA[_m.tipo] ?? (_m.tipo === 'fijos' && !_m.yaPago ? '¿Con qué lo pagas?' : '¿De dónde salió?'),
      cuerpo: hojas.htmlHojaCuenta({ cuentas, tarjetas: _m.tipo === 'gasto' ? tarjetas : [], elegida: _m.cuentaId, ocultos, accion: _PONER, otra: 'mano-agregar-cuenta', porFuera: _POR_FUERA.has(_m.tipo) }),
    };
  },
  destino: () => {
    const { cuentas, ocultos } = _d();
    const conEfectivo = cuentas.some(c => bancoClase(c.banco) === 'efectivo');
    return {
      titulo: '¿A dónde llega?',
      cuerpo: hojas.htmlHojaCuenta({
        cuentas: [...cuentas.filter(c => c.id !== _m.cuentaId), ...(conEfectivo ? [] : [{ id: datos.EFECTIVO_NUEVO, banco: 'Efectivo', nombre: 'Efectivo', saldo: 0 }])],
        tarjetas: [], elegida: _m.destinoId, ocultos, accion: 'mano-destino', otra: 'mano-agregar-cuenta',
      }),
    };
  },
  banco: () => ({ titulo: '¿Dónde está?', cuerpo: hojas.htmlHojaBancos({ accion: _PONER, campo: 'banco', elegido: _m.banco, otro: true }) }),
  fecha: () => ({ titulo: '¿Cuándo fue?', cuerpo: hojas.htmlHojaFecha({ fecha: _m.fecha, hoyISO: hoy(), ayerISO: sabe.ayer(hoy()), calendario: htmlCalendario(), accion: _PONER }) }),
  categoria: () => ({ titulo: '¿En qué fue?', sub: _m.tipo === 'gasto' ? 'Si la cambias, Finko la recuerda para la próxima.' : null, cuerpo: hojas.htmlHojaCategoria({ categorias: sabe.categoriasParaElegir(S), elegida: _m.categoria, accion: _PONER }) }),
  cuotas: () => ({ titulo: '¿A cuántas cuotas?', cuerpo: hojas.htmlHojaCuotas(Number(_m.cuotas) || 1, _PONER) }),
  repite: () => ({ titulo: '¿Cada cuánto llega?', cuerpo: hojas.htmlHojaRepite({ elegida: _m.frecuencia, frecuencia: _m.frecuencia, accion: _PONER }) }),
  cuando: () => {
    const primero = _m.primera ?? hoy();
    _cuando = { frecuencia: _m.frecuencia, dia: _m.diaPago, mes: primero.slice(0, 7), semana: new Date(`${primero}T12:00:00`).getDay() };
    return { titulo: '¿Cuándo se paga?', cuerpo: _htmlCuando(), pie: hojas.boton({ texto: 'Listo', accion: 'mano-cuando-listo' }) };
  },
  mes: () => {
    _anio = Number((_m.hasta ?? hoy()).slice(0, 4)) + (!_m.hasta && hoy().slice(5, 7) === '12' ? 1 : 0);
    return { titulo: { presto: '¿Cuándo te paga?', inversion: '¿Hasta cuándo?' }[_m.tipo] ?? '¿Para cuándo es?', cuerpo: _htmlMes() };
  },
  dia: () => ({ titulo: '¿Qué día pagas?', cuerpo: vista.htmlHojaDia(_m.diaPago, 'No tiene fecha') }),
  aQuien: () => ({ titulo: '¿A quién le debes?', cuerpo: _opciones('aQuien', Object.entries(_A_QUIEN), _m.aQuien) }),
  clase: () => ({ titulo: '¿Qué es?', cuerpo: _opciones('clase', TIPOS_INVERSION.map(t => [t, t === 'Otro' ? 'Otra cosa' : t]), _m.clase) }),
  cuota: () => _casilla('¿Cuánto pagas cada mes?', 'pesos', 'La cuota', _m.cuota),
  comision: () => _casilla('¿Cuánto te cobró el banco?', 'pesos', 'El cobro', _m.comision),
  interes: () => {
    const titulo = _m.tipo === 'inversion' ? '¿Cuánto te da al año?' : _interesDelMes() ? '¿Cuánto cobran al mes?' : '¿Cuánto cobra al año?';
    return _casilla(_m.tipo === 'presto' ? '¿Cuánto le cobras al mes?' : titulo, 'porcentaje', 'El interés', _m.interes, _m.tipo === 'deudas' && !_interesDelMes() ? 'Está en tu extracto como E.A.' : null);
  },
  nota: () => _casilla('Una nota', 'texto', 'Lo que quieras recordar', _m.nota),
  saldo: () => { const c = datos.cuentaDe(_m, S); return _casilla(`¿Cuánto tienes en ${c.nombre}?`, 'pesos', 'Tienes', _oculto() ? '' : c.saldo, 'Antes de lo que estás anotando.'); },
  moneda: () => hojaMoneda({
    moneda: _m.moneda, montoOriginal: _m.montoOriginal, monto: _m.monto,
    alListo: (r) => {
      _cerrarHoja();
      Object.assign(_m, { moneda: r.moneda, montoOriginal: r.montoOriginal ?? null, monto: r.monto ?? null, pesosDichos: false });
      _pintar({ foco: '[data-hoja="moneda"]' });
    },
  }),
};

const _opciones = (campo, lista, elegido) => `<ul class="ano-opciones" role="list">${lista.map(([valor, texto]) => hojas.opcion({ accion: _PONER, campo, valor, elegida: valor === elegido, html: `<b>${esc(texto)}</b>` })).join('')}</ul>`;
const _htmlCuando = () => htmlCuando(_cuando, { hoyISO: hoy(), accion: 'mano-cuando' });
const _htmlMes = () => vista.htmlHojaMes({ anio: _anio, hasta: _m.hasta ?? null, hoyISO: hoy(), sin: { presto: 'No quedamos en una fecha', inversion: 'Sin fecha de salida' }[_m.tipo] ?? 'Todavía no sé' });

function _cerrarHoja() {
  const mini = _mini();
  if (mini && !mini.hidden) cerrarMiniHoja(mini);
}

function _abrirHoja(nombre, origen = null) {
  if (nombre === 'factura') { const campo = _el('mano-archivo'); campo.value = ''; campo.click(); return; }
  _cerrarHoja();
  const { titulo, sub = null, cuerpo, pie = '' } = HOJAS[nombre]();
  _el('mano-mini').innerHTML = htmlMiniHoja({ id: 'mano-hoja', titulo, sub: sub && esc(sub), cuerpo, pie });
  const mini = _mini();
  mini.dataset.hoja = nombre;
  abrirMiniHoja(mini, { origen });
  if (nombre === 'fecha') montarCalendario(mini.querySelector('[data-calendario-finko]'), { valor: _m.fecha, alElegir: iso => _poner('fecha', iso) });
}

const _SI_NO = new Set(['automatico', 'yaPago', 'cambia', 'meEntro']);
const _NUMEROS = new Set(['cuotas', 'diaPago', 'monto', 'cuota', 'comision']);

/** Lo que se eligió de una hoja, una ficha o un aviso. */
function _poner(campo, valor) {
  const hoja = _mini()?.hidden === false ? _mini().dataset.hoja : '';
  _cerrarHoja();
  _m[campo] = _SI_NO.has(campo) ? valor === '1' : _NUMEROS.has(campo) ? Number(valor) || null : valor;
  if (campo === 'cuentaId') {
    Object.assign(_m, { cuotas: sabe.esTarjeta(valor) ? 1 : null, bancoNuevo: null });
    if (valor === _m.destinoId) _m.destinoId = null;
    if (!valor) _m.automatico = false;
    _completar(_m);
  }
  if (campo === 'bancoNuevo') _m.cuentaId = null;
  if (campo === 'categoria') _m.categoriaDicha = true;
  if (campo === 'banco') _m.bancoDicho = true;
  if (campo === 'frecuencia') Object.assign(_m, { repiteDicho: true, fijoId: null });
  if (campo === 'meEntro' && _m.meEntro) _m.cuentaId = sabe.cuentaDeSiempre(sabe.activas(S.cuentas), S.gastos ?? []) ?? sabe.activas(S.cuentas)[0]?.id;
  if (campo === 'monto') _m.pesosDichos = true;
  _p.error = null;
  _pintar({ foco: hoja ? `#mano-form [data-hoja="${hoja}"]` : campo === 'monto' ? '#mano-pie .ini-boton' : `#mano-form [data-campo="${campo}"]${campo === 'id' || campo === 'categoria' ? `[data-valor="${CSS.escape(valor)}"]` : ''}` });
}

/** "Listo" de una hoja con una casilla. */
function _ponerCasilla() {
  const hoja = _mini().dataset.hoja;
  const texto = _el('mano-casilla').value.trim();
  if (hoja === 'saldo') {
    const saldo = desdeMiles(texto);
    if (saldo === null || !(saldo >= 0)) { _el('mano-casilla').focus(); return; }
    igualarSaldo(_m.cuentaId, saldo);
    _cerrarHoja();
    _pintar({ foco: '#mano-pie .ini-boton' });
    return;
  }
  _poner(hoja, hoja === 'nota' || hoja === 'interes' ? texto : String(desdeMiles(texto) ?? ''));
}

// ── GUARDAR ──────────────────────────────────────────────────────

const _SITIO = { cual: '.mano-opcion, [data-campo="categoria"]', cuenta: '#mano-form [data-hoja="cuenta"]', destino: '#mano-form [data-hoja="destino"]', banco: '#mano-form [data-hoja="banco"]' };

function _guardar() {
  if (_p.listo) return;
  _nombreCompleto();
  const falta = datos.falta(_m, S);
  if (falta) {
    _p.error = falta;
    _pintar();
    const sitio = _overlay().querySelector(_SITIO[falta.campo] ?? `#mano-${falta.campo}`);
    sitio?.focus();
    sitio?.scrollIntoView?.({ block: 'center' });
    announce(falta.texto, 'assertive');
    return;
  }
  const d = _d();
  const aviso = datos.aviso(_m, S, d);
  if (aviso?.frena) {
    announce(`${aviso.titulo}. ${aviso.texto}`, 'assertive');
    _overlay().querySelector('.mano-aviso button')?.focus();
    return;
  }
  _terminar(() => guardarLoDeMano(_m, d));
}

/** Guarda, cierra y dice dónde quedó. */
function _terminar(guardar) {
  const queda = _enTexto(datos.comoQueda(_m, S, _d()));
  const antes = new Set((S.cuentas ?? []).map(c => c.id));
  const que = datos.resumen(_m).replace(/^[^:]+: /, '');
  const r = guardar();
  if (_volver) { _regresar(_volver, S.cuentas.find(c => !antes.has(c.id))?.id); announce('La cuenta quedó agregada.'); return; }
  _p.listo = true;
  cerrarModal(_overlay());
  mostrarToast({
    titulo: r.titulo ?? `Quedó en ${parte(r.parte).nombre}`, detalle: r.detalle ?? [que && `${que}.`, queda].filter(Boolean).join(' '),
    accion: { texto: 'Deshacer', alTocar: r.deshacer },
    enlace: { texto: 'Ver', alTocar: () => (r.ver ? _irA(r.ver.accion, { id: r.ver.id }) : _irA('ir-a-seccion', { target: r.parte })) },
  });
  r.despues?.();
}

const _enTexto = (html) => { const x = document.createElement('template'); x.innerHTML = html; return x.content.textContent; };

// ── CONECTAR ─────────────────────────────────────────────────────

let _listo = false;

function _registrar() {
  if (_listo) return;
  _listo = true;
  const acciones = {
    'mano-cambiar': () => { Object.assign(_p, { pantalla: 'todas', cambiar: true, error: null }); _pintar({ arriba: true, foco: '#mano-titulo' }); },
    'mano-atras': () => { Object.assign(_p, { pantalla: 'form', cambiar: false }); _pintar({ arriba: true, foco: '#mano-cambiar' }); },
    'mano-tipo': ({ dataset: { tipo } }) => {
      if (_m && grandeDe(_m.tipo) === tipo && !_preguntaCual(tipo)) { Object.assign(_p, { pantalla: 'form', cambiar: false }); _pintar({ foco: '#mano-titulo' }); return; }
      _pasarA(tipo);
      if (_preguntaCual(tipo)) _p.pantalla = 'camino';
      _pintar({ arriba: true, foco: '#mano-titulo' });
    },
    'mano-camino': ({ dataset: { tipo } }) => { _pasarA(tipo); _pintar({ arriba: true, foco: '#mano-titulo' }); },
    'mano-solo-parte': () => { _p.listo = true; cerrarModal(_overlay()); _irA('limite-por-parte', { categoria: _m.categoria }); },
    'mano-hoja': el => _abrirHoja(el.dataset.hoja, el),
    [_PONER]: el => _poner(el.dataset.campo, el.dataset.valor),
    'mano-destino': el => _poner('destinoId', el.dataset.valor),
    'mano-voltear': () => {
      if (_m.destinoId === datos.EFECTIVO_NUEVO || !_m.destinoId) { announce('Esa cuenta todavía no tiene dinero.', 'assertive'); return; }
      Object.assign(_m, { cuentaId: _m.destinoId, destinoId: _m.cuentaId });
      _pintar({ foco: '[data-action="mano-voltear"]' });
    },
    'mano-agregar-cuenta': _agregarCuenta,
    'mano-casilla': _ponerCasilla,
    'mano-cuando': (el) => {
      const { campo, valor } = el.dataset;
      _cuando[campo] = campo === 'dia' || campo === 'semana' ? Number(valor) : valor;
      _mini().querySelector('.mini-hoja__cuerpo').innerHTML = _htmlCuando();
      _mini().querySelector(`[data-campo="${campo}"][data-valor="${valor}"]`)?.focus({ preventScroll: true });
    },
    'mano-cuando-listo': () => {
      const { frecuencia, diaPago, fechaInicio } = cambiosDeCuando({ tipo: 'fijo' }, _cuando, { hoyISO: hoy() }).cambios;
      _cerrarHoja();
      _completar(Object.assign(_m, { frecuencia, diaPago, fechaInicio: fechaInicio ?? null }));
      _pintar({ foco: '#mano-form [data-hoja="cuando"]' });
    },
    'mano-anio': (el) => { _anio = Number(el.dataset.valor); _mini().querySelector('.mini-hoja__cuerpo').innerHTML = _htmlMes(); _mini().querySelector(`[data-valor="${_anio + 1}"]`)?.focus({ preventScroll: true }); },
    'mano-mes': ({ dataset: { valor } }) => { const [a, m] = valor.split('-').map(Number); _poner('hasta', valor ? `${valor}-${new Date(a, m, 0).getDate()}` : null); _overlay().querySelector('#mano-form [data-hoja="mes"]')?.focus({ preventScroll: true }); },
    'mano-mas': () => { _p.mas = !_p.mas; _pintar({ foco: '.mano-mas__ver' }); },
    'mano-es-fijo': () => {
      const { fecha } = _m;
      _pasarA('fijos');
      _completar(Object.assign(_m, { yaPago: true, diaPago: Number(fecha.slice(8)) }));
      _p.mas = true;
      _nombreCompleto();
      _pintar({ arriba: true, foco: '#mano-titulo' });
      announce('Ahora es un pago fijo.');
    },
    'mano-no-es-fijo': () => { _m.noEsFijo = true; _pintarCuentas(); _el('mano-pie').querySelector('button')?.focus({ preventScroll: true }); },
    'mano-ya-pague': ({ dataset: { id } }) => { _p.listo = true; cerrarModal(_overlay()); _irA('fijo-ver', { id }); },
    'mano-sumar': ({ dataset: { id } }) => _terminar(() => sumarALaDeuda(id, _m)),
    'mano-ultimo': ({ dataset: { id } }) => {
      const i = (S.ingresosPuntuales ?? []).find(x => x.id === id);
      if (!i) return;
      _m = _nuevo('ingreso', { monto: Number(i.monto), nombre: i.descripcion, categoria: i.categoria ?? null, ...(sabe.activas(S.cuentas).some(c => c.id === i.cuentaId) ? { cuentaId: i.cuentaId } : {}) });
      _pintar({ foco: '#mano-pie .ini-boton' });
    },
    'mano-guardar': _guardar,
  };
  for (const [nombre, fn] of Object.entries(acciones)) registrarAccion(nombre, fn);

  const overlay = _overlay();
  overlay.addEventListener('input', ({ target }) => {
    if (target.id === 'mano-monto') {
      Object.assign(_m, { monto: desdeMiles(target.value), pesosDichos: true });
      target.parentElement.style.setProperty('--n', vista.anchoDelValor(target.value));
    } else if (target.id === 'mano-nombre') {
      _m.nombre = target.value.replace(/\n/g, ' ');
      _porElNombre(_m);
      _crecer();
      _pintarFichas();
    } else return;
    if (_p.error && !datos.falta(_m, S)) _quitarError();
    _enPesos();
    _pintarCuentas();
  });
  overlay.addEventListener('change', ({ target }) => {
    if (target.id === 'mano-nombre') { _nombreCompleto(); return; }
    if (target.id !== 'mano-archivo' || !target.files?.[0]) return;
    _m.adjunto = { archivo: target.files[0] };
    _pintar({ foco: '#mano-form [data-hoja="factura"]' });
    announce('La factura se guarda con lo que anotas.');
  });
  overlay.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter') return;
    if (e.target.id === 'mano-casilla') { e.preventDefault(); _ponerCasilla(); }
    if (e.target.id === 'mano-monto') { e.preventDefault(); (_el('mano-nombre') ?? e.target).focus(); }
    if (e.target.id === 'mano-nombre') { e.preventDefault(); e.target.blur(); }
  });
  new MutationObserver(() => { if (!overlay.hasAttribute('data-open')) _alCerrar(); }).observe(overlay, { attributes: true, attributeFilter: ['data-open'] });
}

/** Lo que faltaba ya está: se va el mensaje, sin repintar el campo. */
function _quitarError() {
  _p.error = null;
  for (const x of _overlay().querySelectorAll('.mano-error')) x.remove();
  for (const x of _overlay().querySelectorAll('[data-error]')) delete x.dataset.error;
  for (const x of _overlay().querySelectorAll('[aria-invalid]')) { x.removeAttribute('aria-invalid'); x.removeAttribute('aria-describedby'); }
}
