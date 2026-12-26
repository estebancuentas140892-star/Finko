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
import { iconoDeCategoriaGasto } from '../core/constants.js';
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
import { datosDePago, leerDatoPago, textoLlave } from '../infra/llaves.js';
import { gastosFijosMensuales } from '../infra/bolsas.js';
import { esc, f, hoy } from '../infra/utils.js';
import { calcularObjetivoFondo } from '../dominio/ahorro/logic.js';
import { diaSemana, mayuscula, mesDe } from '../dominio/compromisos/fijos-textos.js';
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
import { A_QUIEN, CLASES_FIJO, htmlOpciones, loQueYaDijo, tieneOpciones, tienePartes } from './mano-opciones.js';
import { fijosParaPagar } from './anotar-fijo.js';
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
let _llega = {};
let _unidad = 'mensual';
/** Lo que se llevaba al tocar "Cambiar", por si se devuelve. */
let _antesDeElegir = null;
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
    if (!m.clase || (!m.claseDicha && m.nombre.trim())) m.clase = datos.claseDelFijo(m) ?? m.clase ?? 'otro';
    if (!m.cambiaDicho) m.cambia = datos.sueleCambiar(m);
    m.primera = m.fechaInicio ?? proximoDespuesDe({ tipo: 'fijo', activo: true, frecuencia: m.frecuencia, diaPago: m.diaPago, fechaInicio: null }, [], '', hoyISO);
  }
  const fondo = S.ahorro?.fondoEmergencia;
  if (m.tipo === 'fondo' && fondo?.activo) m.cuentaId = fondo.guardadoEn?.cuentaId ?? null;
  if (m.tipo === 'deudas') Object.assign(m, { aQuien: m.aQuien ?? 'persona', interesUnidad: m.interesUnidad ?? 'mensual' });
  if (m.tipo === 'ingreso' && m.porLlegar) m.proximo = datos.proximoQueLlega(m, hoyISO);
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
  if (m.tipo === 'fijos' && m.nombre.trim()) {
    if (!m.claseDicha) m.clase = datos.claseDelFijo(m) ?? m.clase;
    if (!m.cambiaDicho) m.cambia = datos.sueleCambiar(m);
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
function _pasarA(tipo, dicho = {}) {
  _m = _nuevo(tipo, { ...(_m ? datos.loQueQueda(_m, tipo) : {}), ...dicho });
  Object.assign(_p, { pantalla: 'form', cambiar: false, mas: false, error: null });
}

/** ¿Se ofrece? Inversión, por ejemplo, no se le ofrece a Principiante. */
const _ofrece = tipo => (tipo === 'gasto' ? true : seOfreceLugar(FORMULARIOS[tipo].parte));

/** ¿Hay que preguntar cuál de las dos cosas es? Solo si ya hay algo a qué sumarle. */
const _preguntaCual = (tipo) => { if (tieneOpciones(tipo)) return true; const otro = loQueSeElige(tipo); return Boolean(otro) && datos.hayDe(otro, S); };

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
const _preguntaDeLaCuenta = tipo => (_m.porLlegar && tipo === 'ingreso' ? '¿A dónde llega?' : _A_DONDE.has(tipo) ? '¿A dónde llegó?' : tipo === 'fondo' ? '¿Dónde está?' : tipo === 'fijos' && !_m.yaPago ? '¿Con qué lo pagas?' : '¿Con qué pagaste?');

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
    case 'ingreso':
      if (_m.porLlegar) { lista.push(cuenta(), vista.ficha('llega', 'agenda', m.llega ? datos.cuandoLlega(m.llega, d.hoyISO) : '¿Cuándo llega?')); break; }
      lista.push(cuenta(), fecha(), vista.ficha('repite', 'recurring', m.frecuencia ? cadaCuanto(m.frecuencia) : 'Solo esta vez'));
      break;
    case 'transferir': case 'fondo-sacar': lista.push(fecha()); break;
    case 'fijos':
      if (d.cuentas.length) lista.push(cuenta());
      lista.push(vista.ficha('cuando', 'agenda', _queDia()), vista.ficha('claseFijo', CLASES_FIJO[m.clase].icono, CLASES_FIJO[m.clase].nombre));
      if (d.nivel !== 'principiante' && m.cuentaId) lista.push(vista.fichaQueCambia('automatico', m.automatico ? 'recurring' : 'personales', m.automatico ? 'Se descuenta solo' : 'Lo pago yo', m.automatico ? '' : '1'));
      break;
    case 'deudas':
      lista.push(vista.ficha('aQuien', A_QUIEN[m.aQuien].icono, A_QUIEN[m.aQuien].ficha));
      if (m.aQuien === 'persona') lista.push(vista.ficha('dia', 'agenda', m.diaPago ? `El ${m.diaPago} de cada mes` : '¿Cuándo le pagas?'));
      break;
    case 'presupuesto':
      lista.push(`<span class="mano-dicho">${icon('recurring')}Cada mes</span>`);
      if (!datos.cambiaSuLimite(m) && (m.soloParte || (m.categoria && tienePartes(m.categoria)))) lista.push(vista.fichaQueCambia('soloParte', m.soloParte ? 'analisis' : 'presupuesto', m.soloParte ? 'Solo una parte' : 'Toda la categoría', m.soloParte ? '' : '1'));
      break;
    case 'fondo':
      if (d.cuentas.length && !S.ahorro?.fondoEmergencia?.activo) lista.push(cuenta());
      lista.push(fecha());
      if (!S.ahorro?.fondoEmergencia?.activo) lista.push(vista.ficha('meses', 'bandera', m.meses ? `Para ${m.meses === 1 ? 'un mes' : `${m.meses} meses`}` : '¿Para cuántos meses?'));
      break;
    case 'metas': case 'apartados': lista.push(mes('Para', '¿Para cuándo?')); break;
    case 'metas-aporte': case 'apartados-aporte': if (d.cuentas.length) lista.push(cuenta()); break;
    case 'inversion': if (d.cuentas.length) lista.push(cuenta()); lista.push(fecha(), mes('Hasta', 'Sin fecha de salida')); break;
    case 'presto': if (d.cuentas.length) lista.push(cuenta()); lista.push(fecha(), mes('Te paga en', 'Sin fecha de pago')); break;
    case 'cuenta': lista.push(hojas.htmlFicha('banco', m.banco ? `${vista.logoDelBanco(m.banco)}<span>${esc(m.banco)}</span>` : `${icon('cuentas')}<span>¿Dónde está?</span>`, { accion: 'mano-hoja' })); break;
    default: if (d.cuentas.length) lista.push(cuenta()); lista.push(fecha());
  }
  return `<div class="ano-fichas">${lista.join('')}</div>`;
}

/** Qué día toca un pago fijo: "El 28", "El lunes", "El 14 de agosto". */
function _queDia() {
  const { frecuencia, diaPago, primera } = _m;
  if (frecuencia === 'Semanal' && primera) return mayuscula(`el ${diaSemana(primera)}`);
  if (frecuencia === 'Quincenal') return `El ${diaPago} y ${diaPago === 15 ? 'el último día' : `el ${diaPago + 15}`}`;
  return `El ${diaPago}${frecuencia !== 'Mensual' && primera ? ` de ${mesDe(primera)}` : ''}`;
}

/** Lo que no hace falta para guardar. */
function _filas() {
  const m = _m;
  const nota = { hoja: 'nota', icono: 'nota', rotulo: 'Una nota', valor: m.nota };
  const interes = { hoja: 'interes', icono: 'percent', rotulo: m.tipo === 'inversion' ? 'Cuánto te da al año' : m.interesUnidad === 'EA' ? 'Interés al año' : 'Interés al mes', valor: m.interes ? `${m.interes} %` : '' };
  const cuota = { hoja: 'cuota', icono: 'recurring', rotulo: 'Cuota de cada mes', valor: m.cuota ? f(m.cuota) : '' };
  const moneda = { hoja: 'moneda', icono: 'saldo', rotulo: m.tipo === 'gasto' ? 'Pagué en otra moneda' : 'Me lo cobran en otra moneda', valor: m.moneda ? textoEnMoneda(m.montoOriginal, m.moneda) : '' };
  const factura = { hoja: 'factura', icono: 'camara', rotulo: 'Factura', valor: m.adjunto ? 'Agregada' : '' };
  switch (m.tipo) {
    case 'gasto': return [factura, moneda];
    case 'transferir': return [{ hoja: 'comision', icono: 'cuentas', rotulo: 'El banco cobró por pasarlo', valor: m.comision ? f(m.comision) : '' }, nota];
    case 'fijos': return [
      { campo: 'yaPago', icono: 'check-circle', rotulo: m.primera ? `Ya pagué el de ${mesDe(m.primera)}` : 'Ya pagué el primero', puesto: Boolean(m.yaPago) }, { campo: 'cambia', icono: 'cambia', rotulo: 'Cambia cada vez', puesto: Boolean(m.cambia), deSiempre: !m.cambiaDicho },
      { hoja: 'cuotas', icono: 'bolsa', rotulo: 'Es una compra a cuotas', valor: m.cuotas > 1 ? `${m.cuotas} cuotas` : '' }, moneda, ...(m.yaPago ? [factura] : []),
    ];
    case 'deudas': return [
      ...(m.aQuien === 'persona' ? [cuota, interes] : []),
      { hoja: 'pago', icono: 'key', rotulo: 'Datos para pagar', valor: m.pago ? _elDatoDePago(m.pago) : '' },
      ...(m.aQuien !== 'persona' && sabe.activas(S.cuentas).length ? [{ campo: 'automatico', icono: 'recurring', rotulo: 'Se paga sola', puesto: Boolean(m.automatico) }] : []),
      ...(m.automatico ? [{ hoja: 'cuentaDebito', icono: 'cuentas', rotulo: 'De qué cuenta sale', valor: datos.cuentaDe(m, S, m.cuentaDebitoId)?.nombre ?? 'Elegir' }] : []),
      ...(sabe.activas(S.cuentas).length ? [{ campo: 'meEntro', icono: 'entra', rotulo: 'Ese dinero me entró hoy', puesto: Boolean(m.meEntro) }] : []),
      ...(m.meEntro ? [{ hoja: 'cuenta', icono: 'cuentas', rotulo: 'A qué cuenta entró', valor: datos.cuentaDe(m, S)?.nombre ?? 'Elegir' }] : []), nota,
    ];
    case 'inversion': return [{ hoja: 'clase', icono: 'inversion', rotulo: 'Qué es', valor: m.clase ?? '' }, interes];
    case 'presto': return [interes, nota];
    case 'fondo': case 'fondo-sacar': case 'metas': case 'apartados': return [nota];
    default: return [];
  }
}

const _elDatoDePago = (texto) => { const [d] = datosDePago(leerDatoPago(texto).pago); return d ? textoLlave(d.tipo, d.valor, { ver: true }) : ''; };

/** Lo que dice el extracto de una entidad: a la vista, porque casi siempre lo hay. */
function _comoLaPagas() {
  const m = _m;
  return vista.htmlGrupo('¿Cómo la pagas?', m.aQuien === 'tienda' ? 'Si no lo sabes, déjalo así.' : 'Está en tu extracto. Si no lo sabes, déjalo así.', [
    { hoja: 'cuota', icono: 'recurring', rotulo: 'Cuota de cada mes', valor: m.cuota ? f(m.cuota) : '' },
    ...(m.aQuien === 'tienda' ? [] : [{ hoja: 'interes', icono: 'percent', rotulo: m.interesUnidad === 'EA' ? 'Interés al año' : 'Interés al mes', valor: m.interes ? `${m.interes} %` : '' }]),
    { hoja: 'dia', icono: 'agenda', rotulo: 'Día de pago', valor: m.diaPago ? `El ${m.diaPago}` : '' },
  ]);
}

/** Las que casi siempre son; "Otro" abre las demás. */
const _CADA_CUANTO = [['Mensual', 'Mes'], ['Bimestral', '2 meses'], ['Anual', 'Año']];
const _cadaCuantoSePaga = () => vista.htmlRespuestas('¿Cada cuánto se paga?', _CADA_CUANTO.map(([valor, texto]) => ({ accion: 'mano-cada', campo: 'frecuencia', valor, texto, elegida: valor === _m.frecuencia })), {
  hoja: 'cuando', texto: _CADA_CUANTO.some(([v]) => v === _m.frecuencia) ? 'Otro' : cadaCuanto(_m.frecuencia), elegida: !_CADA_CUANTO.some(([v]) => v === _m.frecuencia),
});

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
  if (_m.tipo === 'fijos' && !(_m.cuotas > 1)) partes.push(_cadaCuantoSePaga());
  if (_m.tipo === 'ingreso') partes.push(vista.htmlRespuestas('¿Ya te llegó?', [['', 'Sí'], ['1', 'Todavía no']].map(([valor, texto]) => ({ accion: _PONER, campo: 'porLlegar', valor, texto, elegida: valor === (_m.porLlegar ? '1' : '') })), null, { iguales: true }));
  if (t.cual && _m.tipo === 'presupuesto') {
    partes.push(vista.htmlEnQue(_m, _categorias(d), error('cual')));
    if (_m.soloParte && _m.categoria) partes.push(vista.htmlCualParte(_m, datos.partesDe(_m.categoria), error('parte')));
  }
  else if (t.cual) partes.push(vista.htmlCual(_m, datos.deCuales(_m.tipo, S).map(x => ({ ...x, sub: vista.subDe(_m.tipo, x, d.plata) })), error('cual')));
  partes.push(_fichas(d));
  if (_m.tipo === 'deudas' && _m.aQuien !== 'persona') partes.push(_comoLaPagas());
  const suelto = ['cuenta', 'banco', 'llega', 'cuota', 'dia'].map(error).find(Boolean);
  if (suelto && _m.tipo !== 'transferir') partes.push(vista.htmlError('dato', suelto));
  partes.push(`<div id="mano-si">${_htmlSi(d)}</div>`, vista.htmlMas(_filas(), _p.mas), _loUltimo(d));
  return partes.join('');
}

/** Las que más se usan y, si es otra, la elegida primero. */
function _categorias(d) {
  const todas = sabe.categoriasParaElegir(S).filter(c => !_m.soloParte || tienePartes(c.nombre)).map(c => ({ nombre: c.nombre, html: iconoCategoria(c.icono) }));
  const primeras = todas.slice(0, CATEGORIAS_A_LA_VISTA);
  if (!_m.categoria || primeras.some(c => c.nombre === _m.categoria)) return primeras;
  return [{ nombre: _m.categoria, html: iconoCategoria(iconoDeCategoriaGasto(_m.categoria, d.personalizadas ?? S.categoriasPersonalizadas ?? [])) }, ...primeras.slice(0, -1)];
}

/** Lo que se pregunta de una sección antes del formulario; '' si no hay nada que elegir. */
export function opcionesDe(tipo, elegida = '') {
  conectarMano();
  const { plata, cuentas, tarjetas, hoyISO, ocultos } = _d();
  return htmlOpciones(tipo, { plata, cuentas, tarjetas, fijos: fijosParaPagar({ hoyISO, ocultos }), deudas: datos.deCuales('abono', S) }, elegida);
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
  _el('mano-atras').hidden = form || !_m || (_p.pantalla === 'camino' && !_p.cambiar);
  _el('mano-cambiar').hidden = !form || Boolean(_volver);
  const arribaDe = {
    form: () => vista.htmlValor(_m, _p.error?.campo === 'monto' ? _p.error.texto : ''),
    todas: () => (_p.cambiar && datos.llevaAlgo(_m) ? '<p class="mano-sub">Conservas lo que ya llenaste.</p>' : ''),
    camino: () => (tieneOpciones(tipo) ? (_p.cambiar && datos.llevaAlgo(_m) ? '<p class="mano-sub">Conservas lo que ya llenaste.</p>' : '') : `<p class="mano-pregunta">${tipo === 'fondo' ? '¿Qué vas a hacer?' : '¿Qué vas a anotar?'}</p>`),
  };
  _el('mano-arriba').innerHTML = arribaDe[_p.pantalla]();
  _el('mano-cuerpo').innerHTML = form ? _cuerpo(d) : _p.pantalla === 'camino' ? (tieneOpciones(tipo) ? opcionesDe(tipo) : vista.htmlCaminos(tipo)) : vista.htmlTodas({ elegido: _m ? grandeDe(tipo) : '', ofrece: _ofrece });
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
  conectarMano();
  _volver = null;
  _p = { pantalla: 'form', cambiar: false, mas: false, error: null, listo: false };
  _m = null;
  if (borrador && S.config.borrador) _m = _completar({ ...S.config.borrador });
  else if (tipo) {
    _m = _nuevo(tipo, con ?? {});
    if (!con && _preguntaCual(tipo)) _p.pantalla = 'camino';
    // El valor que ya venía es el de siempre: queda por revisar la cuenta.
    if (con?.monto && tipo === 'abono') _m.pesosDichos = true;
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
  cuotas: () => ({ titulo: _m.tipo === 'fijos' ? '¿En cuántas cuotas?' : '¿A cuántas cuotas?', cuerpo: hojas.htmlHojaCuotas(Number(_m.cuotas) || 1, _PONER) }),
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
  dia: () => ({ titulo: _m.aQuien === 'persona' ? '¿Cuándo le pagas?' : '¿Qué día pagas?', cuerpo: vista.htmlHojaDia(_m.diaPago, 'No tiene fecha') }),
  aQuien: () => ({ titulo: '¿A quién le debes?', cuerpo: _opciones('aQuien', ['banco', 'tienda', 'otra', 'persona', ...(_m.aQuien === 'tarjeta' ? ['tarjeta'] : [])].map(id => [id, A_QUIEN[id].ficha, A_QUIEN[id].sub]), _m.aQuien) }),
  claseFijo: () => ({ titulo: '¿Qué clase de pago es?', cuerpo: _opciones('clase', Object.entries(CLASES_FIJO).map(([id, c]) => [id, c.nombre]), _m.clase) }),
  pago: () => _casilla('Datos para pagar', 'texto', 'Llave o número de cuenta', _m.pago, 'Cuando vayas a pagar, los copias con un toque.'),
  cuentaDebito: () => ({ titulo: '¿De qué cuenta sale?', cuerpo: _opciones('cuentaDebitoId', _d().cuentas.map(c => [c.id, c.nombre]), _m.cuentaDebitoId) }),
  meses: () => {
    const alMes = gastosFijosMensuales(S.compromisos ?? []);
    return {
      titulo: '¿Para cuántos meses?', sub: alMes > 0 ? 'Es lo que necesitas para tus pagos fijos si un mes no te llega dinero.' : 'Se mide con tus pagos fijos. Cuando los anotes, Finko te dice cuánto es.',
      cuerpo: _opciones('meses', [1, 3, 6].map(n => [String(n), n === 1 ? '1 mes' : `${n} meses`, [alMes > 0 ? f(calcularObjetivoFondo(alMes, n)) : '', n === 3 ? 'Sugerido para ti' : ''].filter(Boolean).join('. ')]), String(_m.meses ?? 3)),
    };
  },
  llega: () => {
    _llega = { frecuencia: 'Mensual', dia: Number(hoy().slice(8)), semana: 5, ...(_m.llega ?? {}) };
    return { titulo: '¿Cuándo llega?', cuerpo: vista.htmlLlega(_llega), pie: hojas.boton({ texto: 'Listo', accion: 'mano-llega-listo' }) };
  },
  clase: () => ({ titulo: '¿Qué es?', cuerpo: _opciones('clase', TIPOS_INVERSION.map(t => [t, t === 'Otro' ? 'Otra cosa' : t]), _m.clase) }),
  cuota: () => _casilla('¿Cuánto pagas cada mes?', 'pesos', 'La cuota', _m.cuota),
  comision: () => _casilla('¿Cuánto te cobró el banco?', 'pesos', 'El cobro', _m.comision),
  interes: () => {
    if (_m.tipo !== 'deudas') return _casilla(_m.tipo === 'presto' ? '¿Cuánto le cobras al mes?' : '¿Cuánto te da al año?', 'porcentaje', 'El interés', _m.interes);
    _unidad = _m.interesUnidad;
    const hoja = _casilla('¿Cuánto interés te cobran?', 'porcentaje', 'El interés', _m.interes, _m.aQuien === 'persona' ? null : 'Está en tu extracto. Al año sale como E.A.');
    return { ...hoja, cuerpo: hoja.cuerpo + vista.htmlUnidad(_unidad) };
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

const _opciones = (campo, lista, elegido) => `<ul class="ano-opciones" role="list">${lista.map(([valor, texto, sub = '']) => hojas.opcion({ accion: _PONER, campo, valor, elegida: valor === elegido, html: `<b>${esc(texto)}</b>`, sub: esc(sub) })).join('')}</ul>`;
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
  if (nombre === 'llega') _montarLlega();
}

/** "Solo una vez" se elige en el calendario; lo que ya pasó no se espera. */
function _montarLlega() {
  const calendario = _mini().querySelector('[data-calendario-finko]');
  if (calendario) montarCalendario(calendario, { valor: _llega.fecha ?? '', futura: true, alElegir: (iso) => { _llega.fecha = iso; } });
}

const _SI_NO = new Set(['automatico', 'yaPago', 'cambia', 'meEntro', 'soloParte', 'porLlegar']);
const _NUMEROS = new Set(['cuotas', 'diaPago', 'monto', 'cuota', 'comision', 'meses']);

/** Lo que se eligió de una hoja, una ficha o un aviso. */
function _poner(campo, valor) {
  const hoja = _mini()?.hidden === false ? _mini().dataset.hoja : '';
  _cerrarHoja();
  _m[campo] = _SI_NO.has(campo) ? valor === '1' : _NUMEROS.has(campo) ? Number(valor) || null : valor;
  if (campo === 'cuentaId') {
    Object.assign(_m, { bancoNuevo: null, ...(_m.tipo === 'gasto' ? { cuotas: sabe.esTarjeta(valor) ? 1 : null } : {}) });
    if (valor === _m.destinoId) _m.destinoId = null;
    if (!valor) _m.automatico = false;
    _completar(_m);
  }
  if (campo === 'bancoNuevo') _m.cuentaId = null;
  if (campo === 'categoria') Object.assign(_m, { categoriaDicha: true, parteId: null });
  if (campo === 'soloParte') Object.assign(_m, { parteId: null, ...(_m.soloParte && _m.categoria && !tienePartes(_m.categoria) ? { categoria: null } : {}) });
  if (campo === 'clase') Object.assign(_m, { claseDicha: true, cambiaDicho: false });
  if (campo === 'cambia') _m.cambiaDicho = true;
  if (campo === 'cuotas' && _m.tipo === 'fijos' && _m.cuotas > 1) Object.assign(_m, { frecuencia: 'Mensual', fechaInicio: null, cambia: false, cambiaDicho: true });
  if (campo === 'automatico' && _m.tipo === 'deudas' && _m.automatico) _m.cuentaDebitoId ??= sabe.cuentaDeSiempre(sabe.activas(S.cuentas), S.gastos ?? []) ?? sabe.activas(S.cuentas)[0]?.id;
  if (['clase', 'cuotas', 'porLlegar'].includes(campo)) _completar(_m);
  if (campo === 'banco') _m.bancoDicho = true;
  if (campo === 'frecuencia') Object.assign(_m, { repiteDicho: true, fijoId: null });
  if (campo === 'meEntro' && _m.meEntro) _m.cuentaId = sabe.cuentaDeSiempre(sabe.activas(S.cuentas), S.gastos ?? []) ?? sabe.activas(S.cuentas)[0]?.id;
  if (campo === 'monto') _m.pesosDichos = true;
  _p.error = null;
  _pintar({ foco: hoja ? `#mano-form [data-hoja="${hoja}"]` : campo === 'monto' ? '#mano-pie .ini-boton' : `#mano-form [data-campo="${campo}"]${['id', 'categoria', 'porLlegar', 'parteId'].includes(campo) ? `[data-valor="${CSS.escape(valor)}"]` : ''}` });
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
  if (hoja === 'pago') {
    const { error } = leerDatoPago(texto);
    if (error) { _el('mano-casilla-error').textContent = error; _el('mano-casilla').focus(); return; }
  }
  if (hoja === 'interes' && _m.tipo === 'deudas') _m.interesUnidad = _unidad;
  _poner(hoja, ['nota', 'interes', 'pago'].includes(hoja) ? texto : String(desdeMiles(texto) ?? ''));
}

// ── GUARDAR ──────────────────────────────────────────────────────

const _SITIO = { parte: '#mano-form [data-campo="parteId"]', llega: '#mano-form [data-hoja="llega"]', cuota: '#mano-form [data-hoja="cuota"]', dia: '#mano-form [data-hoja="dia"]', cual: '.mano-opcion, [data-campo="categoria"]', cuenta: '#mano-form [data-hoja="cuenta"]', destino: '#mano-form [data-hoja="destino"]', banco: '#mano-form [data-hoja="banco"]' };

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
  const queda = _m.porLlegar ? '' : _enTexto(datos.comoQueda(_m, S, _d()));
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

/** Cuándo se paga, como quedó elegido. */
function _ponerCuando(foco) {
  const { frecuencia, diaPago, fechaInicio } = cambiosDeCuando({ tipo: 'fijo' }, _cuando, { hoyISO: hoy() }).cambios;
  _cerrarHoja();
  _completar(Object.assign(_m, { frecuencia, diaPago, fechaInicio: fechaInicio ?? null }));
  _pintar({ foco });
}

/** Se va a otra pantalla: de aquí no queda borrador. */
function _dejarTodo() {
  if (_p) _p.listo = true;
  for (const id of ['modal-mano', 'modal-anotar']) if (_el(id)?.hasAttribute('data-open')) cerrarModal(_el(id));
}

/** Un botón que ya dice qué es: abre su formulario o, si este ya está abierto, sigue ahí con lo que se llevaba. */
function _abrirDesde({ dataset }) {
  const { tipo } = dataset;
  const dicho = loQueYaDijo(dataset);
  if (dicho?.clase) dicho.claseDicha = true;
  if (_overlay().hasAttribute('data-open') && tipo) {
    // Lo que ya se había escrito gana sobre el valor de siempre.
    if (_m?.monto > 0) delete dicho?.monto;
    _pasarA(tipo, dicho ?? {});
    _antesDeElegir = null;
    _pintar({ arriba: true, foco: '#mano-titulo' });
    return;
  }
  if (_el('modal-anotar')?.hasAttribute('data-open')) cerrarModal(_el('modal-anotar'));
  abrirMano({ tipo, con: dicho });
}

// ── CONECTAR ─────────────────────────────────────────────────────

let _listo = false;

/** Conecta sus botones la primera vez que alguna pantalla del + los muestra. */
export function conectarMano() {
  if (_listo) return;
  _listo = true;
  const acciones = {
    'mano-cambiar': () => { Object.assign(_p, { pantalla: 'todas', cambiar: true, error: null }); _pintar({ arriba: true, foco: '#mano-titulo' }); },
    'mano-atras': () => {
      if (_p.pantalla === 'camino') { Object.assign(_p, { pantalla: 'todas', cambiar: true }); _m = _antesDeElegir ?? _m; _antesDeElegir = null; _pintar({ arriba: true, foco: '#mano-titulo' }); return; }
      Object.assign(_p, { pantalla: 'form', cambiar: false }); _pintar({ arriba: true, foco: '#mano-cambiar' });
    },
    'mano-tipo': ({ dataset: { tipo } }) => {
      if (_m && grandeDe(_m.tipo) === tipo && !_preguntaCual(tipo)) { Object.assign(_p, { pantalla: 'form', cambiar: false }); _pintar({ foco: '#mano-titulo' }); return; }
      _antesDeElegir = _m;
      _pasarA(tipo);
      // Con un nombre ya escrito, qué clase de pago fijo es se sabe.
      if (_preguntaCual(tipo) && !(tipo === 'fijos' && _m.nombre.trim())) Object.assign(_p, { pantalla: 'camino', cambiar: Boolean(_antesDeElegir) });
      _pintar({ arriba: true, foco: '#mano-titulo' });
    },
    'mano-camino': ({ dataset: { tipo } }) => { _pasarA(tipo); _pintar({ arriba: true, foco: '#mano-titulo' }); },
    'mano-abrir': _abrirDesde,
    'mano-opcion': (el) => {
      const caja = el.closest('[data-mano-opciones]');
      const { tipo, cual } = el.dataset;
      const padre = caja.parentElement;
      caja.outerHTML = opcionesDe(tipo, cual);
      padre.querySelector(`[data-action="mano-opcion"][data-cual="${cual}"]`)?.focus({ preventScroll: true });
    },
    'mano-pagar-fijo': ({ dataset: { id } }) => { _dejarTodo(); _irA('fijo-pagar-este', { id }); },
    'mano-ir': (el) => { _dejarTodo(); _irA(el.dataset.a); },
    'mano-cada': (el) => {
      const primero = _m.primera ?? hoy();
      _cuando = { frecuencia: el.dataset.valor, dia: _m.diaPago, mes: el.dataset.valor === 'Mensual' ? hoy().slice(0, 7) : primero.slice(0, 7), semana: 1 };
      _ponerCuando(`#mano-form [data-action="mano-cada"][data-valor="${el.dataset.valor}"]`);
    },
    'mano-unidad': (el) => {
      _unidad = el.dataset.valor;
      for (const b of _mini().querySelectorAll('[data-action="mano-unidad"]')) b.setAttribute('aria-pressed', String(b === el));
    },
    'mano-llega': (el) => {
      const { campo, valor } = el.dataset;
      _llega[campo] = campo === 'frecuencia' ? valor : Number(valor);
      if (campo === 'frecuencia' && valor === 'Quincenal' && ![15, 1, 5].includes(_llega.dia)) _llega.dia = 15;
      _mini().querySelector('.mini-hoja__cuerpo').innerHTML = vista.htmlLlega(_llega);
      _montarLlega();
      _mini().querySelector(`[data-campo="${campo}"][data-valor="${valor}"]`)?.focus({ preventScroll: true });
    },
    'mano-llega-listo': () => {
      if (_llega.frecuencia === 'Única vez' && !_llega.fecha) { announce('Elige el día.', 'assertive'); _mini().querySelector('[data-calendario-finko] button')?.focus(); return; }
      _cerrarHoja();
      _p.error = null;
      _completar(Object.assign(_m, { llega: _llega }));
      _pintar({ foco: '#mano-form [data-hoja="llega"]' });
    },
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
    'mano-cuando-listo': () => _ponerCuando('#mano-form .ano-ficha[data-hoja="cuando"]'),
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
