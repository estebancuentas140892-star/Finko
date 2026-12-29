/**
 * mano.js - "Llenar a mano" (ADR 288): un solo formulario, en el teléfono,
 * para todo lo que se anota en Finko. Se abre desde el +, y se cambia de tipo
 * sin perder lo escrito.
 *
 * - Qué hay y cómo se llama: `mano-tipos.js`. Las cuentas y los avisos:
 *   `mano-datos.js`. El HTML: `mano-vista.js`. Guardar: `mano-guardar.js`.
 * - "Apunte rápido", el + de Inicio (ADR 293) y de Día a día (ADR 324), es
 *   esta misma pantalla con menos: `_p.rapido`. Lo suyo está en `apunte.js`.
 * - Se pinta entero al tocar algo; mientras se escribe, solo lo que cambia
 *   (`_pintarCuentas`), para no perder el teclado.
 */

import { S } from '../core/state.js';
import { save } from '../core/storage.js';
import { CARRO_O_MOTO, iconoDeCategoriaGasto, SUBCATEGORIAS_GASTO, TARJETA_PREFIJO } from '../core/constants.js';
import { announce } from '../infra/a11y.js';
import { bancoClase } from '../infra/bancos.js';
import { lineaDelCobro, pesosEstimados, valorDelDia } from '../infra/cobro-textos.js';
import { icon, iconoCategoria } from '../infra/icons.js';
import { desdeMiles, miles } from '../infra/miles.js';
import { esFijoEnOtraMoneda, textoEnMoneda } from '../infra/monedas.js';
import { nivelActual, seMuestra, seOfreceLugar } from '../infra/nivel.js';
import { marcaPorNombre } from '../infra/fila-pago.js';
import { nombreDelServicio, tejaMarca } from '../infra/marcas.js';
import { parte } from '../infra/partes.js';
import { montosOcultos } from '../infra/privacidad.js';
import { agregarTarjeta } from './agregar-tarjeta.js';
import { sueleSerFijo } from '../infra/suele-ser-fijo.js';
import { hijosDeCategoria } from '../infra/taxonomia.js';
import { esc, f, hoy } from '../infra/utils.js';
import { elVehiculo, primeroLosVehiculos } from '../infra/vehiculo.js';
import { cuentaDeLaDeuda } from '../dominio/compromisos/acciones-deuda.js';
import { cuentaDelFijo } from '../dominio/compromisos/acciones-fijo.js';
import { cuandoSePaga, fechaLarga } from '../dominio/compromisos/fijos-textos.js';
import { cambiosDeCuando, proximoDespuesDe } from '../dominio/compromisos/logic/fijos-mes.js';
import { entender, pareceMensaje } from '../dominio/documentos/entender.js';
import { guardarConElGasto, tarjetasConCupo } from '../dominio/documentos/index.js';
import { TIPOS_INVERSION } from '../dominio/inversiones/logic.js';
import { igualarSaldo } from '../dominio/tesoreria/acciones/cuentas.js';
import { dispatch, registrarAccion } from './actions.js';
import * as sabe from './anotar-datos.js';
import { cadaCuanto } from './anotar-tipos.js';
import { aCualMesVa } from './anotar-fijo.js';
import { UNO } from './anotar-seccion.js';
import * as hojas from './anotar-vista.js';
import * as apunte from './apunte.js';
import { htmlCalendario, montarCalendario } from './calendario-finko.js';
import { hojaMoneda } from './en-moneda.js';
import { TITULO_QUE, acomodarTino, htmlComo, htmlDocumento, htmlNombre, htmlQue, tinoDe } from './entrada.js';
import { pedirFranja } from './franja.js';
import { htmlPapel, htmlRenglones, htmlTotal, LAPIZ, recordarRenglones } from './factura-viva.js';
import { htmlCuando } from './fijo-vista.js';
import { leerFrase, noSeEntendio, queFalloAlOir } from './lo-dicho.js';
import * as datos from './mano-datos.js';
import { guardarLoDeMano, sumarALaDeuda } from './mano-guardar.js';
import { CLASES, FORMULARIOS, claseDe, grandeDe } from './mano-tipos.js';
import * as vista from './mano-vista.js';
import { abrirMiniHoja, cerrarMiniHoja, htmlMiniHoja } from './mini-hoja.js';
import { abrirModal, cerrarModal } from './modales.js';
import { noPreguntarMas, yaDijoQueNo } from './pasar-a-fijos.js';
import { pedirAlGuardar, pedirParaElFondo, sinLugar } from './pedir-lugar.js';
import * as preg from './tres-preguntas.js';
import { decirDondeQuedo } from './quedo-en.js';
import { montarTecladoFinko } from './teclado-finko.js';
import { mostrarToast } from './toast.js';
import { escuchar, hayVoz } from './voz.js';

/** Cuántas categorías se ofrecen de una vez en un límite, y cuántas de sus partes. */
const CATEGORIAS_A_LA_VISTA = 5;
const PARTES_A_LA_VISTA = 4;
/** Cuánto hay que deslizar a la derecha para volver un paso. */
const DESLIZA_PX = 80;

const _el = id => document.getElementById(id);
const _overlay = () => _el('modal-mano');
const _mini = () => _el('mano-mini').firstElementChild;

/** @type {import('./mano-datos.js').Mano & Record<string, any>} */
let _m;
/**
 * Cómo está la pantalla. `cambiar`: se llegó a "¿Qué es?" con algo ya
 * llenado. `mas`: los datos de más están a la vista. `error`: lo que faltó al
 * tocar Guardar. `listo`: ya se guardó, no hay borrador que dejar. `desde`: a
 * dónde vuelve la flecha de "¿Qué es?".
 * En "Apunte rápido" (`rapido`), antes del formulario van 'que' (qué se
 * anota) y 'como' (cómo se cuenta), una cosa por pantalla (ADR 381 D13).
 * `lugar`, 'gast' si el + se tocó en Día a día; `mano`, si en 'como' se tocó
 * "A mano"; `deComo`, si Hablar se tocó en 'como'; `escribe`, si ya se empezó a escribir a mano, y entonces las formas y
 * los ejemplos le dejan su lugar a Guardar y al teclado; `teclas`, si el teclado está a la vista;
 * `oyendo` y `oido`, la ventana de hablar (el micrófono está encendido solo si hay `_escucha`); `dicho`, lo último que se oyó, que se puede corregir; `fallo`, por qué no se oyó; `parece`, la otra
 * cosa que Finko cree que es; `nombres`, lo escrito de una cosa y de una
 * persona, para que ir y volver no lo borre; `paso`, la pregunta que se responde (ADR 381 D1), o sin él, la primera que falte.
 * @type {{ pantalla: 'que'|'como'|'form'|'todas'|'camino', desde?: 'form'|'camino', cambiar: boolean, mas: boolean, error: { campo: string, texto: string }|null, listo: boolean, rapido?: boolean, lugar?: string, mano?: boolean, deComo?: boolean, escribe?: boolean, teclas?: boolean, oyendo?: boolean, oido?: string, dicho?: string, fallo?: [string, string]|null, parece?: object|null, nombres?: Record<string, string>, paso?: number }}
 */
let _p;
/** Lo que se estaba llenando antes de ir a agregar una cuenta. */
let _volver = null;
let _cuando = {};
let _anio = 0;
/** @type {ReturnType<typeof escuchar>|null} */
let _escucha = null;

const _estado = (con = {}) => ({ pantalla: 'form', cambiar: false, mas: false, error: null, listo: false, ...con });
const _apunteNuevo = (lugar = '') => _estado({ rapido: true, lugar, mano: false, escribe: false, teclas: false, oyendo: false, oido: '', dicho: '', fallo: null, parece: null, nombres: {} });
/** ¿Se está viendo "Apunte rápido"? */
const _enElApunte = () => Boolean(_p?.rapido) && _p.pantalla === 'form';
/** Un gasto y un ingreso se llenan con tres preguntas (ADR 381 D1); los demás, todavía sobre la factura. */
const _enPreguntas = () => _enElApunte() && !_p.oyendo && preg.conPreguntas(_m?.tipo);
/** ¿Se está escogiendo qué se anota o cómo? */
const _enLaEntrada = () => ['que', 'como'].includes(_p?.pantalla);
/** ¿Ya se está llenando a mano? Mientras no, abajo están las formas de contarlo. */
const _escribe = () => _p.escribe || datos.llevaAlgo(_m);

// ── LO QUE FINKO SABE ────────────────────────────────────────────

const _oculto = () => montosOcultos();
/** @returns {import('./mano-datos.js').Como & Record<string, any>} */
const _d = () => ({
  hoyISO: hoy(), nivel: nivelActual(), ocultos: _oculto(), plata: n => (_oculto() ? '$ ••••••' : f(n)),
  cuentas: sabe.activas(S.cuentas ?? []), tarjetas: tarjetasConCupo(), cadaMes: false,
  factura: () => (_m.adjunto ? guardarConElGasto(_m.adjunto) : null),
});

/** Si no se dice con cuál, la de siempre. */
const _CON_CUENTA = new Set(['gasto', 'ingreso', 'transferir', 'fijos', 'pago-fijo', 'abono', 'fondo', 'inversion', 'presto', 'me-pagaron']);

/** En las tres preguntas, con más de una cuenta, la escoge la persona (ADR 381 D2). */
const _seEscoge = tipo => Boolean(_p?.rapido) && preg.conPreguntas(tipo) && sabe.activas(S.cuentas ?? []).length + (tipo === 'gasto' ? tarjetasConCupo().length : 0) > 1;

/** Completa lo que la persona no tiene que decir. */
function _completar(m) {
  const { cuentas, hoyISO } = _d();
  m.fecha ??= hoyISO;
  m.desde = hoyISO;
  const cuales = datos.losQueSeOfrecen(m.tipo, S, hoyISO);
  if (cuales.length === 1) m.id ??= cuales[0].id;
  _porElElegido(m);
  // Un retiro sale de un banco y llega a Efectivo, sin preguntar (ADR 171 D3).
  if (m.retiro === false) delete m.retiro;
  if (m.retiro) {
    const bancos = cuentas.filter(c => bancoClase(c.banco) !== 'efectivo');
    if (m.cuentaId === undefined || cuentas.some(c => c.id === m.cuentaId && !bancos.includes(c))) m.cuentaId = sabe.cuentaDeSiempre(bancos, S.gastos ?? []) ?? bancos[0]?.id ?? null;
    m.destinoId ??= _elEfectivo();
    delete m.retiro;
  }
  if ((_CON_CUENTA.has(m.tipo) || m.meEntro) && m.cuentaId === undefined && !_seEscoge(m.tipo)) m.cuentaId = sabe.cuentaDeSiempre(cuentas, S.gastos ?? [], m.categoria) ?? cuentas[0]?.id ?? null;
  if (m.tipo === 'transferir' && !m.destinoId) {
    const otra = cuentas.find(c => c.id !== m.cuentaId);
    // Con una sola cuenta, "Apunte rápido" pregunta a dónde pasó.
    m.destinoId = otra?.id ?? (_p.rapido || cuentas.some(c => bancoClase(c.banco) === 'efectivo') ? null : datos.EFECTIVO_NUEVO);
  }
  if (m.tipo === 'fijos') {
    m.frecuencia ??= 'Mensual';
    m.diaPago ??= Number(hoyISO.slice(8));
    m.primera = m.fechaInicio ?? proximoDespuesDe({ tipo: 'fijo', activo: true, frecuencia: m.frecuencia, diaPago: m.diaPago, fechaInicio: null }, [], '', hoyISO);
  }
  const fondo = S.ahorro?.fondoEmergencia;
  if (m.tipo === 'fondo' && fondo?.activo) m.cuentaId = fondo.guardadoEn?.cuentaId ?? null;
  if (m.tipo === 'deudas') m.aQuien ??= 'persona';
  _porElNombre(m);
  if (m.tipo === 'fijos') m.queEs ??= _CLASE_DE[m.categoria] ?? 'otro';
  return m;
}

/** De la categoría que dice el nombre a lo que se está creando. */
const _CLASE_DE = { 'Servicios públicos': 'servicio', 'Internet y TV': 'servicio', Celular: 'servicio', Streaming: 'suscripcion', Suscripciones: 'suscripcion', Gimnasio: 'suscripcion', Arriendo: 'arriendo' };

/**
 * Lo que ya se sabe del que se paga: la cuenta de siempre y cuánto es. Un
 * valor que la persona escribió no se toca.
 */
function _porElElegido(m) {
  const c = ['abono', 'pago-fijo'].includes(m.tipo) ? (S.compromisos ?? []).find(x => x.id === m.id) : null;
  if (!c) return;
  if (!m.cuentaDicha) m.cuentaId = (m.tipo === 'abono' ? cuentaDeLaDeuda(c) : cuentaDelFijo(c))?.id;
  if (esFijoEnOtraMoneda(c) && !m.pesosDichos) Object.assign(m, { moneda: c.moneda, montoOriginal: c.montoOriginal });
  if (m.monto && m.monto !== m.montoPuesto) return;
  const { monto = null, cuota = 0, debe = 0 } = datos.deCuales(m.tipo, S, m.desde).find(x => x.id === m.id) ?? {};
  m.monto = m.montoPuesto = m.tipo === 'abono' ? Math.min(cuota, debe) || null : monto;
}

/** Lo que el nombre dice: la categoría de un gasto o cada cuánto llega un ingreso. */
function _porElNombre(m) {
  if (m.tipo === 'cuenta' && !m.bancoDicho) m.banco = datos.bancoDelNombre(m.nombre) ?? m.banco ?? null;
  if (m.tipo === 'gasto' && !m.categoriaDicha) {
    const dicha = m.nombre.trim()
      ? sabe.categoriaDeSiempre(S.gastos ?? [], m.nombre) ?? sabe.categoriaDeSiempre(S.gastos ?? [], nombreDelServicio(m.nombre)) ?? entender({ texto: `${m.nombre} 1000`, tipo: 'gasto', firme: true, hoy: hoy(), cuentas: [] }).lista[0]?.categoria ?? null
      : null;
    m.categoria = elVehiculo(dicha, S.gastos);
  }
  if (m.tipo === 'fijos' && !m.categoriaDicha) {
    m.categoria = m.nombre.trim() ? entender({ texto: `${m.nombre} 1000`, tipo: 'fijos', firme: true, hoy: hoy(), cuentas: [] }).lista[0]?.categoria ?? null : null;
  }
  if (m.tipo === 'ingreso' && _p.rapido && !m.categoriaDicha) m.categoria = m.nombre.trim() ? _ingresoPorElNombre(m.nombre) : null;
  if (m.tipo === 'ingreso' && !m.repiteDicho) {
    const { frecuencia, fijo } = sabe.repeticionDelIngreso({ ...m, categoria: m.categoria ?? null }, S);
    Object.assign(m, { frecuencia, fijoId: fijo?.id ?? null });
  }
}

const _ingresoPorElNombre = nombre => entender({ texto: `${nombre} 1000`, tipo: 'ingreso', firme: true, hoy: hoy(), cuentas: [] }).lista[0]?.categoria ?? null;

/**
 * "Prime" queda como "Prime Video" al salir del campo, a la vista (ADR 291).
 * Si la persona lo vuelve a escribir corto, así se queda.
 */
function _nombreCompleto() {
  if (_enElApunte()) _soloElNombre();
  if (!['gasto', 'fijos'].includes(_m?.tipo) || _m.nombreCorto === _m.nombre) return;
  const nombre = nombreDelServicio(_m.nombre, { fijo: _m.tipo === 'fijos' });
  if (nombre === _m.nombre) return;
  Object.assign(_m, { nombreCorto: _m.nombre, nombre });
  const campo = _el('mano-nombre');
  if (campo) { campo.value = nombre; _crecer(); }
}

const _nuevo = (tipo, con = {}) => _completar({ tipo, monto: null, nombre: '', ...con });

/** Cambia de tipo sin perder lo que sirve. @param {object} [con] Lo que se eligió al tocarlo. */
function _pasarA(tipo, con = {}) {
  _m = _nuevo(tipo, { ...(_m?.tipo === tipo ? _m : _m ? datos.loQueQueda(_m, tipo) : {}), ...con });
  Object.assign(_p, { pantalla: 'form', cambiar: false, mas: false, error: null });
}

/** ¿Se ofrece? Inversión, por ejemplo, no se le ofrece a Principiante. */
const _ofrece = tipo => (tipo === 'gasto' ? true : seOfreceLugar(FORMULARIOS[tipo].parte));

/** ¿Se pregunta algo antes? De qué clase es lo nuevo o, si hay dinero en el fondo, si se guarda o se saca. */
const _preguntaCual = tipo => Boolean(FORMULARIOS[tipo].clases || (FORMULARIOS[tipo].caminos && datos.totalDelFondo(S) > 0));

/** Entre cuáles se elige: los que se ofrecen y el que ya se eligió, aunque no toque. Con lo que se dice de cada uno. */
function _entreCuales() {
  const d = _d();
  const lista = datos.losQueSeOfrecen(_m.tipo, S, d.hoyISO);
  const suyo = lista.some(x => x.id === _m.id) ? [] : datos.deCuales(_m.tipo, S, d.hoyISO).filter(x => x.id === _m.id);
  return [...suyo, ...lista].map(x => ({ ...x, sub: vista.subDe(_m.tipo, d.ocultos ? { ...x, son: '' } : x, d.plata) }));
}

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
  const laClase = () => { const c = claseDe(m); return hojas.htmlFicha('clase', `${iconoCategoria(c.icono)}<span>${c.ficha}</span>`, { accion: 'mano-hoja' }); };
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
      lista.push(vista.ficha('cuando', 'agenda', _elDia(m, d.hoyISO)), laClase());
      if (d.nivel !== 'principiante' && m.cuentaId) lista.push(vista.fichaQueCambia('automatico', m.automatico ? 'recurring' : 'personales', m.automatico ? 'Se descuenta solo' : 'Lo pago yo', m.automatico ? '' : '1'));
      break;
    case 'deudas':
      lista.push(laClase());
      if (m.aQuien === 'persona') lista.push(vista.ficha('dia', 'agenda', datos.enUnaFecha(m) ? `El ${fechaLarga(datos.proximoDia(m.diaPago, d.hoyISO), d.hoyISO)}` : m.diaPago ? _cadaMes(m) : '¿Cuándo le pagas?'));
      break;
    case 'presupuesto':
      lista.push(`<span class="mano-dicho">${icon('agenda')}Cada mes</span>`);
      break;
    case 'fondo': if (d.cuentas.length && !S.ahorro?.fondoEmergencia?.activo) lista.push(cuenta()); lista.push(fecha()); break;
    case 'metas': case 'apartados': lista.push(mes('Para', '¿Para cuándo?')); break;
    case 'inversion': if (d.cuentas.length) lista.push(cuenta()); lista.push(fecha(), mes('Hasta', 'Sin fecha de salida')); break;
    case 'presto': if (d.cuentas.length) lista.push(cuenta()); lista.push(fecha(), mes('Te paga en', 'Sin fecha de pago')); break;
    case 'cuenta': lista.push(hojas.htmlFicha('banco', m.banco ? `${vista.logoDelBanco(m.banco)}<span>${esc(m.banco)}</span>` : `${icon('cuentas')}<span>¿Dónde está?</span>`, { accion: 'mano-hoja' })); break;
    default: if (d.cuentas.length) lista.push(cuenta()); lista.push(fecha());
  }
  return `<div class="ano-fichas">${lista.join('')}</div>`;
}

const _cadaMes = m => `El ${m.diaPago} de cada mes`;
/** "El 28"; si no es cada mes, cómo se repite. */
const _elDia = (m, hoyISO) => (m.frecuencia === 'Mensual' ? `El ${m.diaPago}`
  : ['Bimestral', 'Trimestral', 'Semestral', 'Anual'].includes(m.frecuencia) && m.primera ? `El ${fechaLarga(m.primera, hoyISO)}`
    : cuandoSePaga({ tipo: 'fijo', activo: true, frecuencia: m.frecuencia, diaPago: m.diaPago, fechaInicio: m.fechaInicio ?? null }, m.primera));

/** Lo que dice el extracto de una deuda con una entidad: va a la vista, y se puede dejar así. */
const _filasDeLaDeuda = m => [
  { hoja: 'cuota', icono: 'recurring', rotulo: 'Cuota de cada mes', valor: m.cuota ? f(m.cuota) : '' },
  { hoja: 'interes', icono: 'percent', rotulo: _interesDelMes() ? 'Interés al mes' : 'Interés al año', valor: m.interes ? `${m.interes} %` : '' },
];
const _partesDe = categoria => hijosDeCategoria(SUBCATEGORIAS_GASTO, categoria);

/** Lo que no hace falta para guardar. */
function _filas() {
  const m = _m;
  const nota = { hoja: 'nota', icono: 'nota', rotulo: 'Una nota', valor: m.nota };
  const interes = { hoja: 'interes', icono: 'percent', rotulo: m.tipo === 'inversion' ? 'Cuánto te da al año' : _interesDelMes() ? 'Interés al mes' : 'Interés al año', valor: m.interes ? `${m.interes} %` : '' };
  const moneda = { hoja: 'moneda', icono: 'saldo', rotulo: m.tipo === 'gasto' ? 'Pagué en otra moneda' : 'Me lo cobran en otra moneda', valor: m.moneda ? textoEnMoneda(m.montoOriginal, m.moneda) : '' };
  // Lo que ya viene en otra moneda se puede corregir en todos los niveles (ADR 230 D17).
  const enOtra = m.moneda || seMuestra('otra-moneda') ? [moneda] : [];
  const factura = { hoja: 'factura', icono: 'camara', rotulo: 'Factura', valor: m.adjunto ? 'Agregada' : '' };
  switch (m.tipo) {
    case 'gasto': return [factura, ...enOtra];
    case 'transferir': return [{ hoja: 'comision', icono: 'cuentas', rotulo: 'El banco cobró por pasarlo', valor: m.comision ? f(m.comision) : '' }, nota];
    case 'fijos': return [
      { campo: 'yaPago', icono: 'check-circle', rotulo: 'Ya pagué el primero', puesto: Boolean(m.yaPago) }, { campo: 'cambia', icono: 'cambia', rotulo: 'El valor cambia cada vez', puesto: datos.cambiaCadaVez(m) },
      ...enOtra, ...(m.yaPago ? [factura] : []),
    ];
    case 'deudas': return [
      ...(m.aQuien === 'persona' ? _filasDeLaDeuda(m) : []),
      ...(sabe.activas(S.cuentas).length ? [{ campo: 'meEntro', icono: 'entra', rotulo: 'Ese dinero me entró hoy', puesto: Boolean(m.meEntro) }] : []),
      ...(m.meEntro ? [{ hoja: 'cuenta', icono: 'cuentas', rotulo: 'A qué cuenta entró', valor: datos.cuentaDe(m, S)?.nombre ?? 'Elegir' }] : []), nota,
    ];
    case 'pago-fijo': return [factura];
    // El que se vino a cambiar es de toda la categoría.
    case 'presupuesto': return m.categoria && !datos.cambiaSuLimite(m) && _partesDe(m.categoria).length ? [{ campo: 'soloParte', icono: 'filtro', rotulo: 'Solo una parte', puesto: Boolean(m.soloParte) }] : [];
    case 'inversion': return [{ hoja: 'claseInversion', icono: 'inversion', rotulo: 'Qué es', valor: m.clase ?? '' }, interes];
    case 'presto': return [interes, nota];
    case 'fondo': case 'fondo-sacar': case 'metas': case 'apartados': return [nota];
    default: return [];
  }
}

/** Una persona cobra al mes; un banco dice su tasa al año. */
const _interesDelMes = () => _m.tipo === 'presto' || (_m.tipo === 'deudas' && _m.aQuien === 'persona');

/** "¿Lo pagas cada mes?", cuando el nombre suena a pago fijo. */
function _siEsFijo(d) {
  if (_m.tipo !== 'gasto' || d.nivel === 'avanzado' || _m.noEsFijo || _m.cuotas > 1 || sabe.esTarjeta(_m.cuentaId) || !sueleSerFijo(_m.nombre, _m.monto) || yaDijoQueNo(_m.nombre)) return '';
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
  return _elSugerido() + _enOtraMoneda(d) + (aviso?.frena ? '' : vista.htmlDetalle(datos.usaElFondo(_m, S, d), 'alert') + vista.htmlDetalle(datos.detalle(_m, S, d))) + vista.htmlAviso(aviso) + (aviso ? '' : _siEsFijo(d));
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
  if (_m.tipo === 'transferir') partes.push(vista.htmlEntre({ sale: datos.cuentaDe(_m, S), llega: datos.destinoDe(_m, S) }, error('cuenta') || error('destino')));
  if (t.que) partes.push(vista.htmlNombre(_m, error('nombre')));
  if (_m.tipo === 'fijos') partes.push(vista.htmlCadaCuanto(_m, cadaCuanto(_m.frecuencia)));
  if (t.cual && _m.tipo === 'presupuesto') {
    partes.push(vista.htmlEnQue(_m, _categorias(d), error('cual')));
    if (_m.soloParte && _m.categoria) { const todas = _partesDe(_m.categoria); partes.push(vista.htmlCualParte(_m, _aLaVista(todas), todas.length > PARTES_A_LA_VISTA, error('parte'))); }
  } else if (t.cual) partes.push(vista.htmlCual(_m, _entreCuales(), error('cual')));
  partes.push(_fichas(d));
  if (_m.tipo === 'deudas' && _m.aQuien !== 'persona') {
    partes.push(vista.htmlComoLaPagas([..._filasDeLaDeuda(_m), { hoja: 'dia', icono: 'agenda', rotulo: 'Día de pago', valor: _m.diaPago ? _cadaMes(_m) : '' }], `${['banco', 'tarjeta'].includes(_m.aQuien) ? 'Está en tu extracto. ' : ''}Si no lo sabes, déjalo así.`));
  }
  const suelto = ['cuenta', 'banco'].map(error).find(Boolean);
  if (suelto && _m.tipo !== 'transferir') partes.push(vista.htmlError('dato', suelto));
  partes.push(`<div id="mano-si">${_htmlSi(d)}</div>`, vista.htmlMas(_filas(), _p.mas), _loUltimo(d));
  return partes.join('');
}

/** Las primeras partes y, si es otra, la elegida primero. */
const _aLaVista = (todas) => {
  const primeras = todas.slice(0, PARTES_A_LA_VISTA);
  const suya = todas.find(x => x.id === _m.subcategoriaId);
  return !suya || primeras.includes(suya) ? primeras : [suya, ...primeras.slice(0, -1)];
};

/** Las que más se usan y, si es otra, la elegida primero. */
function _categorias(d) {
  const todas = primeroLosVehiculos(sabe.categoriasParaElegir(S), _m.categoria).map(c => ({ nombre: c.nombre, html: iconoCategoria(c.icono) }));
  const primeras = todas.slice(0, CATEGORIAS_A_LA_VISTA);
  if (!_m.categoria || primeras.some(c => c.nombre === _m.categoria)) return primeras;
  return [{ nombre: _m.categoria, html: iconoCategoria(iconoDeCategoriaGasto(_m.categoria, d.personalizadas ?? S.categoriasPersonalizadas ?? [])) }, ...primeras.slice(0, -1)];
}

// ── "APUNTE RÁPIDO" (ADR 293) ────────────────────────────────────

/** Lo que Finko puede guardar desde aquí aunque se haya escrito en Gasto. */
const _SE_GUARDA_AQUI = new Set(['pago-fijo', 'abono', 'presto', 'transferir', 'ingreso', 'me-pagaron']);

const _elEfectivo = () => _d().cuentas.find(c => bancoClase(c.banco) === 'efectivo')?.id ?? datos.EFECTIVO_NUEVO;
/** ¿Es un retiro? Una transferencia que llega al efectivo. */
const _esRetiro = m => m.tipo === 'transferir' && Boolean(m.destinoId) && m.destinoId === _elEfectivo();
const _claseDelApunte = m => (_esRetiro(m) ? 'retiro' : m.tipo);
/** Lo que entendió de la frase, listo para llenar: de un préstamo, el dinero entró. */
const _con = a => ({ ...datos.deLaAnotacion(a), ...(_mePrestaron(a) ? { aQuien: 'persona', meEntro: true } : {}) });
const _mePrestaron = a => a.tipo === 'deudas' && a.deTipo === 'deuda-personal' && /\bme prest/i.test(a.texto);
/** Lo que se va a guardar: lo que se llena o, si Finko entendió otra cosa, esa. */
const _loQueSeGuarda = () => (_enElApunte() && _p.parece?.m) || _m;

/**
 * Lo escrito en "¿En qué fue?": si trae el valor, lo pone arriba; si suena a
 * otra cosa, queda en `_p.parece` para decirlo antes de guardar.
 * @param {boolean} [conValor] `false` mientras se escribe el valor a mano: ese manda.
 */
function _pensar(conValor = true) {
  _p.parece = null;
  if (_m.tipo !== 'gasto') return;
  if (_m.montoDicho && _m.monto === _m.montoDicho) Object.assign(_m, { monto: null, montoDicho: null });
  const texto = _m.nombre.trim();
  if (texto.length < 3) { _ponerValor(); return; }
  let frase = texto;
  let lista = leerFrase(frase, { sinSuponer: true }).lista;
  // El valor ya está arriba: la frase se completa con él.
  if (lista.length === 1 && !(lista[0].monto > 0) && _m.monto > 0) { frase = `${texto}, ${_m.monto}`; lista = leerFrase(frase, { sinSuponer: true }).lista; }
  const [a] = lista;
  if (!a) return;
  if (!_m.noEs) _p.parece = lista.length > 1 ? _sonVarios(lista, frase) : _otraCosa(a, frase);
  const cuanto = _p.parece?.m?.monto ?? (lista.length === 1 ? a.monto : null);
  if (conValor && !(_m.monto > 0) && cuanto > 0) _m.monto = _m.montoDicho = cuanto;
  if (_p.parece?.m) _p.parece.m.monto = _m.monto;
  if (!_p.parece && a.tipo === 'gasto') {
    // "Con la tarjeta de crédito" también dice con qué: no sale de una cuenta.
    if (a.cuentaDicha && !_m.cuentaDicha) Object.assign(_m, { cuentaId: a.cuentaId, cuotas: sabe.esTarjeta(a.cuentaId) ? a.cuotas : null });
    if (a.conCual && !_m.cuentaDicha) Object.assign(_m, { cuentaId: null, conCual: true, cuotas: a.cuotas });
    if (a.fechaDicha && !_m.fechaDicha) _m.fecha = a.fecha;
  }
  _ponerValor();
}

/** El valor que salió de la frase, a la vista. */
function _ponerValor() {
  const campo = _el('mano-monto');
  if (!campo || document.activeElement === campo) return;
  const texto = _m.monto > 0 ? miles(_m.monto) : '';
  if (campo.value === texto) return;
  campo.value = texto;
  _medirValor(campo.parentElement, texto);
}

const _parteDe = tipo => FORMULARIOS[tipo].parte;
const _tarjetaDe = (tipo, con) => ({ parte: _parteDe(tipo), icono: tipo === 'pago-fijo' ? 'recurring' : FORMULARIOS[tipo].icono ?? parte(_parteDe(tipo)).icono, no: 'No, es un gasto', accion: 'apunte-no-es', ...con });
const _sonVarios = (lista, texto) => ({ clave: 'varios', ..._tarjetaDe('gasto', { titulo: `Son ${lista.length} ${lista.every(x => x.tipo === 'gasto') ? 'gastos' : 'cosas'}`, texto: 'Toca “Seguir” y los revisas antes de guardar.', no: 'No, es uno solo' }), seguir: () => _enLaCaja({ texto }) });

/** La otra cosa que parece ser, o null si es un gasto. */
function _otraCosa(a, texto) {
  if (a.moneda) return { clave: 'moneda', ..._tarjetaDe('gasto', { titulo: 'Fue en otra moneda', texto: 'Toca “Seguir” y Finko lo pasa a pesos.', no: '' }), seguir: () => _enLaCaja({ texto }) };
  // Un pago que no se sabe de qué es, aquí es un gasto: "¿Lo pagas cada mes?" pregunta lo demás.
  if (a.tipo === 'gasto' || (a.tipo === 'pago-fijo' && !a.fijoId && !a.cuales?.length)) return null;
  const tipo = a.personaId ? 'me-pagaron' : a.tipo;
  const titulo = `Esto parece ${UNO[tipo]}`;
  const seguir = { texto: 'Toca “Seguir” y revisas lo que Finko entendió.' };
  if (tipo === 'ingreso-fijo' || (tipo === 'pago-fijo' && !a.fijoId) || (tipo === 'abono' && !a.deudaId)) return { clave: tipo, ..._tarjetaDe(tipo === 'ingreso-fijo' ? 'ingreso' : tipo, { titulo, ...seguir }), seguir: () => _enLaCaja({ texto }) };
  const con = _con(a);
  const m = _nuevo(tipo, {
    ...con, ...(con.monto > 0 ? {} : { monto: _m.monto }), ...(_m.cuentaDicha ? { cuentaId: _m.cuentaId, cuentaDicha: true } : {}), ...(_m.fechaDicha ? { fecha: _m.fecha } : {}),
  });
  // Solo tiene Efectivo: falta decir de qué cuenta salió.
  const sinCuenta = tipo === 'transferir' && !m.cuentaId;
  if (sinCuenta || (!_SE_GUARDA_AQUI.has(tipo) && !_mePrestaron(a))) return { clave: tipo, ..._tarjetaDe(tipo, { titulo, ...seguir }), seguir: () => { _p = _estado(); _m = m; _pintar({ arriba: true, foco: '#mano-titulo' }); } };
  const donde = parte(tipo === 'ingreso' ? 'movimientos' : _parteDe(tipo)).nombre;
  let que = `Se guarda en ${donde}. No cuenta como ${tipo === 'deudas' ? 'ingreso' : 'gasto'}.`;
  if (tipo === 'ingreso') que = `Se guarda en ${donde}.`;
  if (tipo === 'transferir') que = `De ${datos.cuentaDe(m, S)?.nombre ?? 'tu cuenta'} a ${datos.destinoDe(m, S)?.nombre ?? 'otra'}. No cuenta como gasto.`;
  if (tipo === 'pago-fijo') { const mes = aCualMesVa({ ...a, cuentaId: m.cuentaId }, _d()); que = mes.texto; m.siguiente = mes.siguiente; }
  return { clave: tipo, ..._tarjetaDe(tipo, { titulo, texto: que }), m };
}

/** "Almuerzo 18 mil con Nequi", al salir del campo: el valor y la cuenta ya están en su lugar, queda "Almuerzo". */
function _soloElNombre() {
  if (_m.tipo !== 'gasto' || _p.parece || !_m.montoDicho || _m.nombre !== (_el('mano-nombre')?.value ?? _m.nombre)) { _m.montoDicho = _p.parece ? _m.montoDicho : null; return; }
  const { nombre } = leerFrase(_m.nombre, { tipo: 'gasto', firme: true }).lista[0] ?? {};
  _m.montoDicho = null;
  if (!nombre || nombre === _m.nombre) return;
  _m.nombre = nombre;
  if (_el('mano-nombre')) _el('mano-nombre').value = nombre;
  _crecer();
}

/** La ventana de hablar no lleva nada aquí. Después, lo que se oyó, para corregirlo; antes, qué se puede decir (ADR 338). */
function _arribaDelApunte() {
  if (_p.oyendo) return '';
  if (_p.dicho) return apunte.htmlDicho(_p.dicho);
  return _escribe() ? '' : apunte.htmlEjemplo(_claseDelApunte(_m), _p.lugar);
}

const _recuerda = recordarRenglones();
/** Lo que lleva la factura ahora mismo. */
const _datosDelApunte = (d) => {
  if (_p.parece?.seguir) return [];
  const m = _loQueSeGuarda();
  return apunte.datosDeLaFactura(m, { ...d, personalizadas: S.categoriasPersonalizadas ?? [], retiro: _esRetiro(m), parece: Boolean(_p.parece) });
};

let _pintados = '';
const _renglones = (d) => {
  const lista = _datosDelApunte(d);
  _pintados = JSON.stringify(lista);
  return htmlRenglones(lista, { accion: 'mano-hoja', nuevos: _recuerda(lista, _p) });
};

/** El campo crece con el valor. En la factura todas las letras miden lo mismo: basta contarlas. */
function _medirValor(campo, texto) {
  campo.style.setProperty('--n', vista.anchoDelValor(texto));
  campo.style.setProperty('--letras', String(texto.length || 1));
}

/** Cómo queda la cuenta, al pie de la factura. */
function _quedaDelApunte(d) {
  if (!_escribe() || _p.parece?.seguir) return '';
  const m = _loQueSeGuarda();
  return datos.aviso(m, S, d)?.frena ? '' : vista.htmlQueda(apunte.comoQueda(m, S, d));
}

/** Al hablar, Finko ya puso qué es: el espacio queda para los datos (ADR 338 D9). */
const _yaSabeQueEs = () => Boolean(_p.dicho) && !_p.fallo && _p.lugar !== 'gast';

/** El logo de la empresa que se nombró. */
const _logoDelNombre = () => { const marca = marcaPorNombre(_m.nombre); return marca ? tejaMarca(marca) : ''; };

/** Lo que conviene saber mientras se escribe. */
function _siDelApunte(d) {
  const { parece } = _p;
  if (parece?.seguir) return apunte.htmlParece(parece);
  const m = _loQueSeGuarda();
  const aviso = datos.aviso(m, S, d);
  // "No cuenta como gasto" ya lo dijo la tarjeta.
  const detalle = parece && ['transferir', 'deudas', 'presto'].includes(m.tipo) ? '' : apunte.detalle(m, S, d);
  return (parece ? apunte.htmlParece(parece) : '') + (aviso?.frena ? '' : vista.htmlDetalle(datos.usaElFondo(m, S, d), 'alert') + vista.htmlDetalle(detalle, detalle.startsWith('Pasas') ? 'alert' : 'info'))
    + vista.htmlAviso(aviso) + (aviso || parece ? '' : _siEsFijo(d));
}

function _cuerpoDelApunte(d) {
  if (_p.oyendo) return apunte.htmlOyendo(_p.oido, Boolean(_escucha));
  const error = campo => (_p.error?.campo === campo ? _p.error.texto : '');
  const dicho = apunte.palabras(_claseDelApunte(_m));
  const partes = [];
  const borrador = datos.llevaAlgo(_m) ? null : borradorDeMano();
  if (_p.fallo) partes.push(vista.htmlAviso({ titulo: _p.fallo[0], texto: _p.fallo[1], botones: [] }));
  if (borrador) partes.push(vista.htmlBorrador(borrador, datos.resumen(borrador).replace(/^[^:]+: /, ''), { seguir: 'apunte-seguir', quitar: 'apunte-descartar' }));
  if (!_escribe() && !_p.mano) partes.push(apunte.htmlAMano());
  const yaSabeQueEs = _yaSabeQueEs();
  const enGastos = _p.lugar === 'gast';
  if (['presto', 'deudas'].includes(_m.tipo)) partes.push(apunte.htmlQuienPresto(_m.tipo));
  if (_m.tipo === 'transferir' && d.cuentas.length === 1 && !_m.destinoId) partes.push(`<p class="apu-pregunta">Solo tienes ${esc(d.cuentas[0].nombre)} en Finko. ¿A dónde pasó ese dinero?</p>`);
  const retiro = _esRetiro(_m);
  const conNombre = _m.tipo !== 'transferir';
  partes.push(`<section class="fac fac--mano" aria-label="Tu factura">${htmlPapel({
    tipo: apunte.nombreDeLaFactura(_m.tipo, retiro),
    cuerpo: `
    ${conNombre ? vista.htmlNombre(_m, error('nombre'), { ...dicho, enPapel: true, alLado: `<span class="fac__logo" id="apunte-logo" aria-hidden="true">${_logoDelNombre()}</span>${LAPIZ}` }) : ''}
    <div class="apu-valor">${htmlTotal(vista.htmlValor(_m, error('monto'), { ...dicho, enPapel: true }))}</div>
    ${conNombre || retiro ? '' : vista.htmlEntre({ sale: datos.cuentaDe(_m, S), llega: datos.destinoDe(_m, S), sinElegir: '¿A dónde?' }, error('cuenta') || error('destino'))}
    <div id="apunte-fichas">${_renglones(d)}</div>`,
    pie: `<div id="apunte-queda">${_quedaDelApunte(d)}</div>`,
  })}</section>`);
  if ((_m.tipo !== 'transferir' || _esRetiro(_m)) && error('cuenta')) partes.push(vista.htmlError('dato', error('cuenta')));
  partes.push(`<div id="mano-si">${_siDelApunte(d)}</div>`, _loQueMasAnotas(d), enGastos && !yaSabeQueEs ? apunte.htmlOtraCosa() : '');
  return partes.join('');
}

// ── LAS TRES PREGUNTAS (ADR 381) ─────────────────────────────────

const _dePreguntas = () => {
  const d = _d();
  return { ...d, tipo: _m.tipo, cuentas: _sinLoQueSeCorrige().filter(c => d.cuentas.some(x => x.id === c.id)), tarjetas: _m.tipo === 'gasto' ? d.tarjetas : [], personalizadas: S.categoriasPersonalizadas ?? [],
    depende: _m.tipo === 'gasto' && sabe.puedeSerDeseo(_m.caracter ? '' : _m.nombre, _m.categoria, S.categoriasPersonalizadas ?? []), inicial: [...String(S.perfil?.nombre ?? '').trim()][0]?.toUpperCase() ?? '' };
};

/** Las cuentas como estarían sin el ingreso que se corrige: a eso se le suma lo nuevo. */
function _sinLoQueSeCorrige() {
  const cuentas = S.cuentas ?? [];
  const antes = _m.corrige && (S.ingresosPuntuales ?? []).find(i => i.id === _m.corrige);
  return !antes || antes.sinEfectoSaldo ? cuentas : cuentas.map(c => (c.id === antes.cuentaId ? { ...c, saldo: Number(c.saldo) - Number(antes.monto) } : c));
}

/** Lo que lleva cada pregunta: lo que cambia mientras se escribe. */
function _estadoDeLasPreguntas(d) {
  const m = _loQueSeGuarda();
  const aviso = _p.parece?.seguir ? null : datos.aviso(m, S, d);
  return { m, aviso, falta: preg.sinResponder({ ..._m, cuentaId: m.cuentaId }, d) };
}

/** Lo que conviene saber: al final, con todo dicho. Lo que no se oyó, donde se esté. */
function _siDeLasPreguntas(d, { aviso }) {
  const partes = [];
  if (_p.fallo) partes.push(vista.htmlAviso({ titulo: _p.fallo[0], texto: _p.fallo[1], botones: hayVoz() ? [{ texto: 'Hablar otra vez', accion: 'apunte-hablar', datos: {} }] : [] }));
  if (_m.moneda && [preg.CUANTO, preg.MAS].includes(_p.paso)) partes.push(_enOtraMoneda(d));
  if (_p.paso !== preg.MAS) return partes.join('');
  if (_p.parece) partes.push(apunte.htmlParece(_p.parece));
  if (_p.parece?.seguir) return partes.join('');
  partes.push(vista.htmlAviso(aviso));
  if (!aviso && !_p.parece) partes.push(_siEsFijo(d));
  return partes.join('');
}

/** "Te quedan $978.000" y, si pasa un límite o usa el fondo, también. */
function _subDeLasPreguntas(d, { m, aviso }) {
  // La cuenta ya se lee encima: "Te quedan $978.000".
  const s = { ...S, cuentas: _sinLoQueSeCorrige() };
  const lineas = apunte.lineasDeComoQueda(m, s, d).map(x => x.replace(/^En .+ te quedan/, 'Te quedan')).map(x => (m.tipo === 'ingreso' && m.cuentaId ? x.replace(/^.+ sube a /, 'Ahora tienes ') : x));
  const queda = aviso?.frena || m.sinEfectoSaldo ? '' : [...lineas, datos.usaElFondo(m, s, d), apunte.detalle(m, s, d)].filter(Boolean).map(x => `<span>${x}</span>`).join(' ');
  return preg.htmlSub(_p.paso, queda, _p.error);
}

const _pieDeLasPreguntas = ({ m, aviso }) => preg.htmlPie(_p.paso, {
  seguir: _p.paso === preg.MAS && Boolean(_p.parece?.seguir), escrito: _m.monto > 0,
  texto: aviso?.guardar ?? (['pago-fijo', 'abono'].includes(m.tipo) ? FORMULARIOS[m.tipo].guardar : _agrego() || _p.parece ? 'Generar la factura' : 'No, generar la factura'),
});
/** ¿Ya agregó algo de lo que no hace falta? */
const _agrego = () => Boolean(_m.corrige || _m.nombre.trim() || _m.adjunto || _m.frecuencia);

/** Lo que se lee; la línea de abajo (`preg-sub`) se llena aparte. */
function _arribaDeLasPreguntas(d, e) {
  const error = _p.error?.campo === 'monto' ? _p.error.texto : '';
  const campo = _p.paso === preg.CUANTO ? vista.htmlValor(_m, error, apunte.palabras(_m.tipo)) : '';
  return `${preg.htmlArriba({ ..._m, cuentaId: e.m.cuentaId }, d, _p.paso, { campo, parece: Boolean(_p.parece), tino: tinoDe(_laOpcion().es) })}<div id="preg-sub"></div>${_p.dicho ? apunte.htmlDicho(_p.dicho) : ''}`;
}

/** Sin nada todavía: lo que quedó a medias o lo que más anota. */
function _antesDeLasPreguntas(d) {
  if (_p.paso !== preg.EN_QUE || datos.llevaAlgo(_m)) return '';
  const borrador = borradorDeMano();
  if (borrador) return vista.htmlBorrador(borrador, datos.resumen(borrador).replace(/^[^:]+: /, ''), { seguir: 'apunte-seguir', quitar: 'apunte-descartar' });
  const seguidos = _p.lugar === 'gast' ? _losSeguidos(d) : [];
  return seguidos.length ? preg.htmlSeguidos(seguidos) : '';
}

/** Lo que se toca en cada una. */
const _PANELES = {
  [preg.EN_QUE]: () => (_m.tipo === 'ingreso' ? preg.htmlDeQue(_m) : preg.htmlEnQue(_m, primeroLosVehiculos(sabe.categoriasParaElegir(S), _m.categoria))),
  [preg.CON_QUE]: d => preg.htmlConQue(_loQueSeGuarda(), d),
  [preg.CUANDO]: d => preg.htmlCuando(_m, d),
  [preg.MAS]: d => preg.htmlAlgoMas(_m, d, { conPartes: _m.tipo === 'gasto' && _partesDe(_m.categoria).length > 0, conCuotas: sabe.esTarjeta(_m.cuentaId), conMoneda: Boolean(_m.moneda) || seMuestra('otra-moneda'), parece: Boolean(_p.parece) }),
};

/** Lo último que se puso en cada lugar. Mientras se escribe solo se toca lo que cambió: un toque que empezó no se pierde. */
let _puesto = {};
const _cambiar = (id, html) => { if (_puesto[id] !== html) _el(id).innerHTML = _puesto[id] = html; };
const _lasPartes = (d, e) => ({ 'preg-sub': _subDeLasPreguntas(d, e), 'mano-si': _siDeLasPreguntas(d, e), 'preg-medio': _antesDeLasPreguntas(d), 'mano-pie': _pieDeLasPreguntas(e) });

function _pintarPreguntas() {
  const d = _dePreguntas();
  // Si parece otra cosa, primero se dice: no se pregunta lo de un gasto.
  _p.paso ??= _p.parece ? preg.MAS : preg.sinResponder(_m, d);
  const e = _estadoDeLasPreguntas(d);
  _el('mano-titulo').innerHTML = htmlNombre(_m.corrige ? 'Corrige tu ingreso' : _laOpcion().verbo);
  _el('mano-arriba').innerHTML = _arribaDeLasPreguntas(d, e);
  _el('mano-cuerpo').innerHTML = `<div id="mano-si"></div><div id="preg-medio"></div>${_PANELES[_p.paso]?.(d) ?? ''}`;
  _puesto = {};
  for (const [id, html] of Object.entries(_lasPartes(d, e))) _cambiar(id, html);
  _p.teclas = _p.paso === preg.CUANTO;
  Object.assign(_overlay().dataset, { paso: String(_p.paso), es: _laOpcion().es });
  _alFinalDeLaCharla();
}

/** Lo último que se dijo siempre se ve; lo de antes, deslizando. */
function _alFinalDeLaCharla() {
  const charla = _el('mano-arriba').firstElementChild;
  requestAnimationFrame(() => {
    charla.scrollTop = charla.scrollHeight;
    if (charla.scrollHeight > charla.clientHeight + 1) charla.tabIndex = 0; // con teclado también se llega a lo de antes
  });
}

/** Mientras se escribe la cifra: todo, menos el campo. */
function _refrescarPreguntas() {
  const d = _dePreguntas();
  for (const [id, html] of Object.entries(_lasPartes(d, _estadoDeLasPreguntas(d)))) _cambiar(id, html);
}

/** A una pregunta. El foco queda en ella o, en el valor, en su campo. */
function _irAPregunta(paso) {
  Object.assign(_p, { paso, error: null });
  _pintar({ arriba: true, foco: _deLaPregunta() });
}

const _deLaPregunta = () => (_p.paso === preg.CUANTO ? '#mano-monto' : '.preg__q');

/** Lo que casi siempre vuelve. Se pregunta cada cuánto, para que no quede como de una sola vez sin querer. */
const _VUELVEN = new Set(['Salario', 'Salario mínimo', 'Pensión', 'Arriendo']);
const _faltaCadaCuanto = () => _m.tipo === 'ingreso' && !_m.corrige && !_m.repiteDicho && !_m.frecuencia && _VUELVEN.has(_m.categoria);

/** Con una tarjeta de crédito, a cuántas cuotas también se pregunta. */
const _faltanCuotas = () => _m.tipo === 'gasto' && sabe.esTarjeta(_m.cuentaId) && !_m.cuotasDichas && !(_m.cuotas > 1);

/** De una respondida a la que falta; si no falta ninguna, a "¿Quieres agregar algo más?". */
function _seguirPreguntando() {
  const falta = preg.sinResponder(_m, _dePreguntas());
  if (falta === _p.paso && falta !== preg.MAS) {
    _p.error = falta === preg.CON_QUE && sabe.faltaLaTarjeta(_m) ? datos.falta(_m) : preg.faltaEn(_m.tipo, falta);
    _pintar({ foco: _deLaPregunta() });
    announce(_p.error.texto, 'assertive');
    return;
  }
  const hoja = _p.paso === preg.EN_QUE && _faltaCadaCuanto() ? 'repite' : _p.paso === preg.CON_QUE && _faltanCuotas() ? 'cuotas' : '';
  if (hoja) { _pintar(); _abrirHoja(hoja); return; }
  _irAPregunta(falta);
}

/** Los gastos que se repiten. */
const _losSeguidos = d => sabe.loQueMasAnotas(S.gastos, d.hoyISO).map((g) => { const nombre = sabe.nombreDelGasto(g); return { id: g.id, nombre, monto: g.monto, logo: hojas.logoDelGasto(g, nombre, S.categoriasPersonalizadas ?? []) }; });

/** En Día a día, los gastos que se repiten: un toque y queda lleno. */
function _loQueMasAnotas(d) {
  if (_p.lugar !== 'gast' || _escribe()) return '';
  const lista = _losSeguidos(d);
  return hojas.htmlSeguido('Lo que más anotas', lista, 'gast', 'apunte-seguido');
}

function _pieDelApunte(d) {
  if (_p.oyendo) return apunte.htmlPieOyendo(Boolean(_escucha));
  if (!_escribe() && !_p.mano) return apunte.htmlFormas(hayVoz());
  if (_p.parece?.seguir) return vista.htmlPie('', 'Seguir');
  const m = _loQueSeGuarda();
  const aviso = datos.aviso(m, S, d);
  return vista.htmlPie('', aviso?.guardar ?? (['pago-fijo', 'abono'].includes(m.tipo) ? FORMULARIOS[m.tipo].guardar : 'Guardar'));
}

/** Al tocar un campo, las formas y los ejemplos se van, sin repintar el campo que se tocó. */
function _empezarAEscribir() {
  if (_escribe() && _overlay().hasAttribute('data-escribe')) return;
  _p.escribe = true;
  _overlay().setAttribute('data-escribe', '');
  _el('mano-arriba').innerHTML = '';
  _el('mano-pie').innerHTML = _pieDelApunte(_d());
}

const _verTeclas = (ver) => { _p.teclas = ver; _el('mano-teclas').hidden = !ver; };

/** El teclado de Finko escribe en el valor, que se acaba de pintar otra vez. */
function _pintarTeclas() {
  const lugar = _el('mano-teclas');
  const ver = _enElApunte() && !_p.oyendo;
  lugar.innerHTML = ver ? apunte.htmlTeclas() : '';
  lugar.hidden = !ver || !_p.teclas;
  if (ver) montarTecladoFinko(lugar.firstElementChild, _el('mano-monto'), null, { sistema: false });
}

const _DE_QUE = tipo => (['presto', 'deudas'].includes(tipo) ? 'persona' : 'cosa');

/** Otra de las cinco: queda el valor, la cuenta y la fecha, y al volver, el nombre. */
function _otraOpcion(tipo, retiro = false) {
  _cerrarHoja();
  if (_p.oyendo) { _escucha?.soltar(); _escucha = null; Object.assign(_p, { oyendo: false }); }
  if (tipo !== _m.tipo || retiro !== _esRetiro(_m)) {
    if (_m.nombre.trim()) _p.nombres[_DE_QUE(_m.tipo)] = _m.nombre;
    const queda = datos.loQueQueda(_m, tipo);
    // La cuenta que Finko puso sola en otro no responde por la persona: se pregunta.
    if (_seEscoge(tipo) && !_m.cuentaDicha) delete queda.cuentaId;
    _m = _nuevo(tipo, { ...queda, nombre: queda.nombre || _p.nombres[_DE_QUE(tipo)] || '', ...(tipo === 'deudas' ? { aQuien: 'persona', meEntro: true } : {}), ...(tipo === 'transferir' ? { retiro, destinoId: null } : {}) });
    if (!retiro) _noEsUnRetiro();
    Object.assign(_p, { error: null, fallo: null, paso: undefined, teclas: _escribe() && !(_m.monto > 0) });
  }
  if (_p.pantalla === 'que') { _entrar('como'); return; }
  _pintar({ foco: _yaSabeQueEs() ? '.apu-dicho' : ['presto', 'deudas'].includes(tipo) ? `.apu-lado[data-tipo="${tipo}"]` : '#mano-titulo' });
}

/** Una transferencia que no va al efectivo: si la otra cuenta es esa, se escoge otra. */
function _noEsUnRetiro() {
  if (_esRetiro(_m)) _m.destinoId = _d().cuentas.find(c => ![_m.cuentaId, _m.destinoId].includes(c.id))?.id ?? null;
}

/** A "¿Qué quieres anotar?" o a cómo se cuenta. Lo que ya se llenó queda. @param {'que'|'como'} pantalla */
function _entrar(pantalla) {
  Object.assign(_p, { pantalla, mano: false, escribe: false, teclas: false, dicho: '', error: null, fallo: null });
  _pintar({ arriba: true, foco: '.ent__titulo' });
}

/** "A mano": a la primera pregunta. En Día a día, con lo que más anota encima, que se llena con un toque. */
function _aMano() {
  Object.assign(_p, { pantalla: 'form', mano: true, paso: preg.EN_QUE });
  if (_enPreguntas()) { _irAPregunta(preg.EN_QUE); return; }
  const conLista = Boolean(_loQueMasAnotas(_d()));
  _pintar({ arriba: true, foco: conLista ? '#mano-titulo' : '#mano-monto' });
}

/** Un paso atrás: del formulario a cómo se cuenta, y de ahí a qué se anota. */
function _volverUnPaso() {
  if (_p.oyendo) {
    _escucha?.soltar();
    _escucha = null;
    _p.oyendo = false;
    if (!_p.deComo) { _pintar({ arriba: true, foco: _focoSinVoz() }); return; }
  }
  if (_enPreguntas() && _p.paso > preg.EN_QUE) {
    const d = _dePreguntas();
    let paso = _p.paso - 1;
    while (preg.seSalta(paso, d)) paso -= 1;
    _irAPregunta(paso);
  }
  else if (_m.corrige) cerrarModal(_overlay()); // ya se sabe qué es: no hay a dónde más volver
  else if (_p.pantalla === 'como') _entrar('que');
  else if (_enElApunte()) _entrar('como');
  else { Object.assign(_p, { pantalla: _p.desde, cambiar: false }); _pintar({ arriba: true, foco: _p.rapido ? '#mano-titulo' : '#mano-cambiar' }); }
}

/** Deslizar el dedo a la derecha también vuelve un paso: arriba el pulgar no llega fácil (ADR 381 D16). */
function _volverDeslizando(overlay) {
  let desde = null;
  overlay.addEventListener('touchstart', ({ touches, target }) => {
    desde = touches.length === 1 && _puedeVolver() && !target.closest('input, textarea, #mano-teclas, #mano-mini') ? touches[0] : null;
  }, { passive: true });
  overlay.addEventListener('touchend', ({ changedTouches: [fin] }) => {
    const [dx, dy] = desde ? [fin.clientX - desde.clientX, Math.abs(fin.clientY - desde.clientY)] : [0, 0];
    desde = null;
    if (dx > DESLIZA_PX && dx > dy * 2) _volverUnPaso();
  }, { passive: true });
}
const _puedeVolver = () => (_p.pantalla === 'como' ? _p.lugar !== 'gast' : _enElApunte());

function _ponerOtraCuenta(nombre) { _poner('destinoId', datos.cuentaNueva(nombre)); }

/** Lo que aquí no cabe (un archivo, un mensaje, varias cosas en una frase) sigue en "¿Qué anotamos?". */
async function _enLaCaja(con) {
  _p.listo = true;
  cerrarModal(_overlay());
  const { abrirAnotar } = await import('./anotar.js');
  abrirAnotar({ lugar: _p.lugar || 'dash', ...con });
}

/** @param {'camara'|'archivo'} [fuente] */
function _tomarFoto(fuente = 'camara') {
  _cerrarHoja();
  if (!S.config.avisoFoto) { _abrirHoja('aviso'); _mini().dataset.fuente = fuente; return; }
  const campo = _el(`mano-${fuente}`);
  campo.value = '';
  campo.click();
}

/** Con el valor ya puesto, la foto es la factura de ese gasto; si no, Finko la lee. */
function _llegaLaFoto(archivo) {
  if (!archivo) return;
  if (_m.tipo !== 'gasto' || !(_m.monto > 0)) { _enLaCaja({ archivo }); return; }
  _m.adjunto = { archivo };
  _p.pantalla = 'form';
  _pintar({ foco: '#mano-form [data-hoja="factura"]' });
  announce('La factura se guarda con este gasto.');
}

/** Si no se oyó, se vuelve a donde se puede intentar otra vez. */
const _focoSinVoz = () => (_escribe() ? '#mano-monto' : '[data-action="apunte-hablar"]');

/** La ventana de hablar, con el micrófono apagado: la persona decide cuándo empieza (ADR 338). */
function _hablar() {
  _escucha?.soltar();
  _escucha = null;
  // Al volver, a donde se tocó Hablar.
  if (!_p.oyendo) _p.deComo = _p.pantalla === 'como';
  Object.assign(_p, { pantalla: 'form', oyendo: true, oido: '', fallo: null, error: null });
  _pintar({ arriba: true, foco: '#mano-pie button' });
}

function _empezarAOir() {
  if (_escucha) return;
  _p.dicho = '';
  _escucha = escuchar({
    alOir: (oido) => {
      _p.oido = oido;
      _el('apunte-oido').innerHTML = apunte.htmlLoOido(oido);
      if (oido) { const hoja = _el('mano-form'); hoja.scrollTop = hoja.scrollHeight; } // lo último que dijo, a la vista
    },
    alTerminar: ({ oido, fallo }) => {
      _escucha = null;
      if (fallo === 'aborted') { _hablar(); return; } // paró sin decir nada: puede empezar otra vez
      Object.assign(_p, { oyendo: false, teclas: false });
      if (oido) _loOido(oido);
      else { _p.fallo = queFalloAlOir(fallo); _pintar({ foco: _focoSinVoz() }); announce(_p.fallo.join('. '), 'assertive'); }
    },
  });
  _pintar({ arriba: true, foco: '#mano-pie button' });
}

/** De lo que se dijo a la hoja llena: solo falta guardar. */
function _loOido(texto) {
  Object.assign(_p, { dicho: texto, fallo: null, error: null, paso: undefined });
  const { lista, pregunta } = leerFrase(texto, { sinSuponer: true });
  const [a] = lista;
  if (pregunta || lista.length > 1 || a?.moneda) { _enLaCaja({ texto, deVoz: true }); return; }
  if (!a || noSeEntendio(a)) {
    _p.fallo = ['Finko no entendió', 'Corrige lo que oyó, dilo otra vez o llena la factura.'];
    _pintar({ foco: _focoSinVoz() });
    announce(_p.fallo.join('. '), 'assertive');
    return;
  }
  const cabe = apunte.cabeEnElApunte(a.tipo) && !a.personaId && (a.tipo !== 'deudas' || _mePrestaron(a));
  const con = cabe ? _con(a) : { nombre: texto, ...(_con(a).fecha ? { fecha: _con(a).fecha } : {}) };
  _m = _nuevo(cabe ? a.tipo : 'gasto', { ...con, monto: con.monto ?? (_m.montoDicho ? null : _m.monto) ?? null, // el valor de otra frase no se queda en esta
    ...(_m.adjunto ? { adjunto: _m.adjunto } : {}), fechaDicha: true }); // sin decir cuándo, es hoy: se lee al final
  _pintar({ arriba: true, foco: '#mano-pie .ini-boton' });
  announce([_p.parece?.titulo ?? datos.resumen(_m), _el('mano-queda')?.textContent].filter(Boolean).join('. '));
}

// ── PINTAR ───────────────────────────────────────────────────────

/** @param {{ arriba?: boolean, foco?: string }} [opciones] `foco`: a quién vuelve el foco, que se acaba de pintar otra vez. */
function _pintar({ arriba = false, foco = '' } = {}) {
  const d = _d();
  const overlay = _overlay();
  const form = _p.pantalla === 'form';
  const rapido = _enElApunte();
  const tipo = _m?.tipo ?? '';
  const entrada = _enLaEntrada();
  if (form) _enPesos();
  if (rapido) _pensar();
  const preguntas = _enPreguntas();
  if (!preguntas) delete overlay.dataset.es;
  overlay.dataset.pantalla = preguntas ? 'preguntas' : rapido ? 'apunte' : _p.pantalla;
  overlay.toggleAttribute('data-escribe', rapido && !_p.oyendo && _escribe());
  overlay.dataset.parte = ['que', 'todas'].includes(_p.pantalla) ? 'registrar' : FORMULARIOS[tipo].parte;
  pedirFranja(); // cada paso trae su color
  _pintarEntrada(entrada);
  _el('mano-titulo').textContent = entrada ? _tituloDeLaEntrada() : rapido ? apunte.tituloDe(tipo, _esRetiro(_m)) : _p.pantalla === 'todas' ? '¿Qué es?' : FORMULARIOS[tipo].titulo ?? FORMULARIOS[tipo].nombre;
  _el('mano-atras').hidden = !rapido && (_p.pantalla !== 'todas' || !_m);
  _el('mano-cambiar').hidden = rapido || entrada || _p.pantalla === 'todas' || Boolean(_volver);
  _ponerLaBarra(preguntas);
  if (preguntas) _pintarPreguntas();
  else if (!entrada) _pintarFormulario({ d, form, rapido, tipo });
  _pintarTeclas();
  _crecer();
  if (arriba) _el('mano-form').scrollTop = 0;
  if (foco) (overlay.querySelector(foco) ?? (preguntas ? overlay.querySelector(_deLaPregunta()) : null))?.focus({ preventScroll: true });
}

/** En las preguntas, la barra de cómo se anota: volver y cerrar son sus puntas (ADR 381 D18 y D21). */
function _ponerLaBarra(si) {
  const barra = _overlay().querySelector('.anotar__cab');
  if (barra.hasAttribute('data-es') === si) return;
  barra.toggleAttribute('data-es', si);
  if (si) barra.dataset.es = _laOpcion().es;
  const [atras, cerrar] = [_el('mano-atras'), barra.querySelector('[data-action="modal-close"]')];
  atras.innerHTML = icon(si ? 'chevron-right' : 'arrow-left');
  for (const b of [atras, cerrar]) { b.classList.toggle('ent-punta', si); b.classList.toggle('boton-cab', !si); }
  cerrar.classList.toggle('ent-punta--cerrar', si);
}

function _pintarFormulario({ d, form, rapido, tipo }) {
  const arribaDe = {
    form: () => (rapido ? _arribaDelApunte() : vista.htmlValor(_m, _p.error?.campo === 'monto' ? _p.error.texto : '')),
    todas: () => (_p.cambiar && datos.llevaAlgo(_m) ? '<p class="mano-sub">Conservas lo que ya llenaste.</p>' : ''),
    camino: () => `<p class="mano-pregunta">${_QUE_ES[tipo] ?? '¿Qué vas a anotar?'}</p>`,
  };
  _el('mano-arriba').innerHTML = arribaDe[_p.pantalla]();
  _el('mano-cuerpo').innerHTML = rapido ? _cuerpoDelApunte(d) : form ? _cuerpo(d) : _p.pantalla === 'camino' ? (FORMULARIOS[tipo].clases ? `<section class="mano-elegir">${vista.htmlClases(tipo)}</section>` : vista.htmlCaminos(tipo)) : vista.htmlTodas({ elegido: _m ? grandeDe(tipo) : '', ofrece: _ofrece, delApunte: _p.rapido && _p.lugar !== 'gast', otraMoneda: seMuestra('otra-moneda') });
  _el('mano-pie').innerHTML = rapido ? _pieDelApunte(d) : form ? _htmlPie(d) : '';
}

const _laOpcion = () => apunte.opcionDe(_m.tipo, _esRetiro(_m));
const _tituloDeLaEntrada = () => (_p.pantalla === 'que' ? TITULO_QUE : _laOpcion().cuenta);

/** Qué se anota y cómo: ocupan toda la ventana, y el formulario espera vacío. */
function _pintarEntrada(entrada) {
  const lugar = _el('mano-entrada');
  lugar.hidden = !entrada;
  lugar.innerHTML = !entrada ? '' : _p.pantalla === 'que' ? htmlQue() : htmlComo(_laOpcion(), { voz: hayVoz(), cierra: _p.lugar === 'gast' });
  if (!entrada) return;
  for (const id of ['mano-arriba', 'mano-cuerpo', 'mano-pie']) _el(id).innerHTML = '';
  acomodarTino(lugar);
}

const _QUE_ES = { fondo: '¿Qué vas a hacer?', fijos: '¿Qué pago fijo es?', deudas: '¿Qué deuda es?' };

/** El nombre crece con lo que se escribe, en vez de cortarse. */
function _crecer() {
  const nombre = _el('mano-nombre');
  if (nombre?.tagName !== 'TEXTAREA') return;
  nombre.style.height = 'auto';
  nombre.style.height = `${nombre.scrollHeight}px`;
}

/** Lo que depende de lo escrito, sin tocar el campo. */
function _pintarCuentas() {
  if (_enPreguntas()) { _refrescarPreguntas(); return; }
  const d = _d();
  const rapido = _enElApunte();
  _el('mano-si').innerHTML = rapido ? _siDelApunte(d) : _htmlSi(d);
  if (rapido) _el('apunte-queda').innerHTML = _quedaDelApunte(d);
  _el('mano-pie').innerHTML = rapido ? _pieDelApunte(d) : _htmlPie(d);
}

/** Las fichas dependen del nombre: la categoría de un gasto, el banco de una cuenta. */
const _pintarFichas = () => {
  if (_enPreguntas()) return;
  if (_enElApunte()) {
    // Si nada cambió no se repinta: así termina de resaltarse lo que acaba de entrar.
    if (JSON.stringify(_datosDelApunte(_d())) !== _pintados) _el('apunte-fichas').innerHTML = _renglones(_d());
    if (_el('apunte-logo')) _el('apunte-logo').innerHTML = _logoDelNombre();
    return;
  }
  _el('mano-cuerpo').querySelector(':scope > .ano-fichas').outerHTML = _fichas(_d());
};

// ── ABRIR Y CERRAR ───────────────────────────────────────────────

/**
 * @param {{ tipo?: string, con?: object, eraDe?: string, borrador?: boolean, rapido?: boolean, lugar?: string, forma?: string }} [opciones]
 *   Sin `tipo`, abre "¿Qué es?". `con`: lo que ya se sabe (`deLaAnotacion`).
 *   `eraDe`: de qué tipo era lo de `con`, si Finko había entendido otra cosa.
 *   `borrador`: sigue con lo que se dejó a medias. `rapido`: "Apunte rápido";
 *   sin `tipo`, pregunta qué se anota. `lugar`: 'gast' desde Día a día. `forma`: empieza ya
 *   por ahí: 'hablar', 'foto', 'archivo', 'mensaje' o 'escribir'.
 */
export function abrirMano({ tipo = '', con = null, eraDe = '', borrador = false, rapido = false, lugar = '', forma = '' } = {}) {
  registrarMano();
  _volver = null;
  _m = null;
  const { rapido: delApunte, lugar: deLugar = lugar, ...dejado } = (borrador && S.config.borrador) || {};
  _p = rapido || delApunte ? _apunteNuevo(deLugar) : _estado();
  if (dejado.tipo) _m = _completar(dejado);
  else if (rapido) {
    _m = _nuevo(tipo || 'gasto', con ?? {});
    if (!con?.retiro) _noEsUnRetiro();
    if (!forma) _p.pantalla = tipo || lugar === 'gast' ? 'como' : 'que';
  }
  else if (tipo) {
    if (eraDe) { _m = _nuevo(eraDe, con); _pasarA(tipo); } else _m = _nuevo(tipo, con ?? {});
    if ((!con || eraDe) && _preguntaCual(tipo)) _p.pantalla = 'camino';
  } else _p.pantalla = 'todas';
  const overlay = _overlay();
  if (!overlay.hasAttribute('data-open')) abrirModal(overlay);
  _pintar({ arriba: true });
  if (borrador) olvidarBorrador();
  if (_enLaEntrada()) overlay.querySelector('.ent__titulo').focus({ preventScroll: true });
  else if (_p.pantalla === 'form') _el(_p.rapido && _escribe() && !_enPreguntas() ? 'mano-monto' : 'mano-titulo').focus({ preventScroll: true });
  if (_enElApunte()) _FORMAS[forma]?.();
}

const _FORMAS = {
  hablar: _hablar, foto: () => _tomarFoto('camara'), archivo: () => _tomarFoto('archivo'), mensaje: () => _enLaCaja({ pegar: true }),
  escribir: () => _aMano(),
  seguir: () => { _m.fechaDicha = true; Object.assign(_p, { pantalla: 'form', mano: true, paso: undefined }); _pintar({ arriba: true, foco: '#mano-pie button' }); },
};

/**
 * Lo que se tocó en el + o en "¿Qué deuda es?": su formulario con eso puesto.
 * Lo que ya se llevaba queda.
 * @param {{ tipo?: string, clase?: string, cuenta?: string, solo?: string }} dicho Sus `data-*`.
 */
function _abrirCon({ tipo = '', clase, cuenta, solo }) {
  const con = { ...(clase ? { [FORMULARIOS[tipo].clases]: clase } : {}), ...(cuenta ? { cuentaId: cuenta, cuentaDicha: true } : {}), ...(solo ? { soloParte: solo === 'parte' } : {}) };
  const anotar = _el('modal-anotar');
  if (anotar.hasAttribute('data-open')) cerrarModal(anotar);
  if (!_overlay().hasAttribute('data-open')) { abrirMano({ tipo, con: Object.keys(con).length ? con : null }); return; }
  _pasarA(tipo, con);
  _pintar({ arriba: true, foco: '#mano-titulo' });
}

/** Lo que se dejó a medias, para ofrecerlo en el +. */
export const borradorDeMano = () => (S.config.borrador && FORMULARIOS[S.config.borrador.tipo] ? S.config.borrador : null);

export function olvidarBorrador() {
  if (!S.config.borrador) return;
  delete S.config.borrador;
  save();
}

/** Un límite que se abrió con su valor y no se tocó: no hay nada que guardar. */
const _comoSeAbrio = () => (_m.montoPuesto > 0 && _m.monto === _m.montoPuesto && !_m.nombre.trim()) || _m.tipo === 'presupuesto' && (_m.monto === _m.sugerido?.monto || (datos.cambiaSuLimite(_m) && _m.monto === Number(datos.limiteDe(_m.categoria, S)?.montoMensual)));

/** Al cerrar sin guardar, lo que se llevaba queda esperando. */
function _alCerrar() {
  _cerrarHoja();
  _escucha?.soltar();
  _escucha = null;
  if (_volver) { const estado = _volver; setTimeout(() => _regresar(estado, null), 0); return; }
  if (_p.listo || !_m || _m.corrige || !datos.llevaAlgo(_m) || _comoSeAbrio()) return;
  // El archivo y la tasa no se guardan con el borrador: se leen otra vez.
  const { adjunto: _a, enMoneda: _e, ...borrador } = _m;
  S.config.borrador = { ...borrador, ...(_p.rapido ? { rapido: true, lugar: _p.lugar } : {}) };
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
  _p = _estado();
  _m = _nuevo('cuenta');
  _pintar({ arriba: true, foco: '#mano-titulo' });
}

/** La tarjeta se crea en la hoja de Mis cuentas; al cerrarla se vuelve aquí (ADR 340). */
function _agregarTarjeta() {
  const estado = { m: _m, p: _p, campo: 'cuentaId' };
  _cerrarHoja();
  _m = null; // Sin esto, al cerrar diría "Guardamos lo que llevabas".
  cerrarModal(_overlay());
  agregarTarjeta((origen) => {
    _regresar(estado, null);
    if (origen) _poner('cuentaId', origen);
  });
}

/** Otra vez lo de antes, con la cuenta nueva puesta si se guardó. */
function _regresar({ m, p, campo }, cuentaId) {
  _volver = null;
  _m = m;
  _p = p;
  if (cuentaId) _m[campo] = cuentaId;
  if (!_overlay().hasAttribute('data-open')) abrirModal(_overlay());
  if (_enPreguntas() && cuentaId) { _pintar(); _seguirPreguntando(); return; } // ya se dijo con cuál
  _pintar({ foco: `[data-hoja="${campo === 'destinoId' ? 'destino' : 'cuenta'}"]` });
}

// ── LAS HOJAS CHICAS ─────────────────────────────────────────────

const _LISTO = hojas.boton({ texto: 'Listo', accion: 'mano-casilla' });
const _PONER = 'mano-poner';
const _casilla = (titulo, tipo, rotulo, valor, sub = null, ejemplo = '') => ({ titulo, sub, cuerpo: vista.htmlHojaCasilla({ tipo, rotulo, valor, ejemplo }), pie: _LISTO });

const _TITULO_CUENTA = { ingreso: '¿A dónde llegó?', 'me-pagaron': '¿A dónde llegó?', transferir: '¿De dónde sale?', fondo: '¿Dónde está?', deudas: '¿A qué cuenta entró?' };
/** Los que pueden salir de una cuenta que no está en Finko. */
const _POR_FUERA = new Set(['fijos', 'abono', 'inversion', 'presto']);

const HOJAS = {
  cuenta: () => {
    const { cuentas, tarjetas, ocultos } = _d();
    if (!cuentas.length && _m.tipo === 'ingreso') return { titulo: '¿A dónde llegó?', sub: 'Finko agrega la cuenta al guardar.', cuerpo: hojas.htmlHojaBancos({ accion: _PONER, elegido: _m.bancoNuevo }) };
    return {
      titulo: _TITULO_CUENTA[_m.tipo] ?? (_m.tipo === 'fijos' && !_m.yaPago ? '¿Con qué lo pagas?' : '¿De dónde salió?'),
      cuerpo: hojas.htmlHojaCuenta({ cuentas, tarjetas: _m.tipo === 'gasto' ? tarjetas : [], elegida: _m.cuentaId, ocultos, accion: _PONER, otra: 'mano-agregar-cuenta', otraTarjeta: _m.tipo === 'gasto' ? 'mano-agregar-tarjeta' : '', porFuera: _POR_FUERA.has(_m.tipo) }),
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
  // En las preguntas, Hoy y Ayer ya están en la pantalla: aquí va solo el calendario.
  fecha: () => (_enPreguntas() ? { titulo: '¿Qué día fue?', cuerpo: htmlCalendario() } : { titulo: _m.tipo === 'ingreso' ? '¿Cuándo lo recibiste?' : '¿Cuándo fue?', cuerpo: hojas.htmlHojaFecha({ fecha: _m.fecha, hoyISO: hoy(), ayerISO: sabe.ayer(hoy()), calendario: htmlCalendario(), accion: _PONER }) }),
  categoria: () => ({ titulo: '¿En qué fue?', sub: _m.tipo === 'gasto' && _m.nombre.trim() ? 'Si la cambias, Finko la recuerda para la próxima.' : null, cuerpo: hojas.htmlHojaCategoria({ categorias: sabe.categoriasParaElegir(S), elegida: _m.categoria, accion: _PONER }) }),
  cuotas: () => ({ titulo: '¿A cuántas cuotas?', cuerpo: hojas.htmlHojaCuotas(Number(_m.cuotas) || 1, _PONER) }),
  repite: () => ({ titulo: '¿Cada cuánto llega?', cuerpo: hojas.htmlHojaRepite({ elegida: _faltaCadaCuanto() ? null : _m.frecuencia, frecuencia: _m.frecuencia, accion: _PONER }) }),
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
  clase: () => {
    const campo = FORMULARIOS[_m.tipo].clases;
    return { titulo: campo === 'aQuien' ? '¿A quién le debes?' : '¿Qué pagas?', cuerpo: _opciones(campo, Object.entries(CLASES[campo]).filter(([id]) => id !== 'tarjeta' || _m[campo] === id).map(([id, c]) => [id, c.ficha, c.para]), _m[campo]) };
  },
  cual: () => ({ titulo: FORMULARIOS[_m.tipo].cual, cuerpo: vista.htmlHojaCual(_m, _entreCuales()) }),
  parte: () => ({ titulo: '¿Cuál parte?', cuerpo: _opciones('subcategoriaId', _partesDe(_m.categoria).map(x => [x.id, x.nombre]), _m.subcategoriaId) }),
  claseInversion: () => ({ titulo: '¿Qué es?', cuerpo: _opciones('clase', TIPOS_INVERSION.map(t => [t, t === 'Otro' ? 'Otra cosa' : t]), _m.clase) }),
  cuota: () => _casilla('¿Cuánto pagas cada mes?', 'pesos', 'La cuota', _m.cuota),
  comision: () => _casilla('¿Cuánto te cobró el banco?', 'pesos', 'El cobro', _m.comision),
  interes: () => {
    const titulo = _m.tipo === 'inversion' ? '¿Cuánto te da al año?' : _interesDelMes() ? '¿Cuánto cobran al mes?' : '¿Cuánto cobra al año?';
    return _casilla(_m.tipo === 'presto' ? '¿Cuánto le cobras al mes?' : titulo, 'porcentaje', 'El interés', _m.interes, _m.tipo === 'deudas' && !_interesDelMes() ? 'Está en tu extracto como E.A.' : null);
  },
  nombre: () => {
    const partes = _m.tipo === 'gasto' ? _partesDe(_m.categoria) : [];
    const casilla = _casilla(_m.tipo === 'gasto' ? '¿Qué fue?' : 'Ponle un nombre', 'texto', partes.length ? 'O escríbelo' : 'Escríbelo', _m.nombre, null, preg.ejemploDeNombre(_m.tipo));
    return { ...casilla, cuerpo: preg.htmlQueFue(partes, _m.nombre) + casilla.cuerpo };
  },
  corregir: () => ({ titulo: '¿Qué quieres cambiar?', cuerpo: preg.htmlHojaCorregir({ ..._m, cuentaId: _loQueSeGuarda().cuentaId }, _dePreguntas()) }),
  nota: () => _casilla('Una nota', 'texto', 'Lo que quieras recordar', _m.nota),
  otraCuenta: () => ({
    titulo: '¿Cuál es la otra cuenta?', sub: 'Finko la agrega al guardar.',
    cuerpo: hojas.htmlHojaBancos({ accion: 'apunte-otra-cuenta', campo: 'banco', elegido: datos.destinoDe(_m, S)?.banco, otro: true }),
  }),
  dicho: () => ({ titulo: '¿Qué dijiste?', cuerpo: vista.htmlHojaDicho(_p.dicho) + (_yaSabeQueEs() ? apunte.htmlNoEsEso(apunte.nombreDeLaFactura(_m.tipo, _esRetiro(_m))) : ''), pie: _LISTO }),
  documento: () => ({ titulo: 'Leer documento', cuerpo: htmlDocumento() }),
  queEs: () => ({ titulo: '¿Qué es?', cuerpo: apunte.htmlQueEs(_m.tipo, _esRetiro(_m)) }),
  nombreDeOtra: () => _casilla('¿Cómo se llama esa cuenta?', 'texto', 'Su nombre', ''),
  paraQuien: () => ({ titulo: '¿Fue para alguien más?', cuerpo: apunte.htmlParaQuien() }),
  aviso: () => ({
    titulo: 'Antes de la primera foto', cuerpo: hojas.htmlHojaAviso(),
    pie: hojas.boton({ texto: 'Mejor lo escribo', accion: 'apunte-sin-foto', principal: false }) + hojas.boton({ texto: 'Entendido', accion: 'apunte-aviso-visto' }),
  }),
  saldo: () => { const c = datos.cuentaDe(_loQueSeGuarda(), S); return _casilla(`¿Cuánto tienes en ${c.nombre}?`, 'pesos', 'Tienes', _oculto() ? '' : c.saldo, 'Antes de lo que estás anotando.'); },
  moneda: () => hojaMoneda({
    moneda: _m.moneda, montoOriginal: _m.montoOriginal, monto: _m.monto,
    alListo: (r) => {
      _cerrarHoja();
      Object.assign(_m, { moneda: r.moneda, montoOriginal: r.montoOriginal ?? null, monto: r.monto ?? null, pesosDichos: false });
      _pintar({ foco: '[data-hoja="moneda"]' });
    },
  }),
};

const _opciones = (campo, lista, elegido) => `<ul class="ano-opciones juntas" role="list">${lista.map(([valor, texto, para]) => hojas.opcion({ accion: _PONER, campo, valor, elegida: valor === elegido, html: `<b>${esc(texto)}</b>${para ? `<span>${esc(para)}</span>` : ''}` })).join('')}</ul>`;
const _htmlCuando = () => htmlCuando(_cuando, { hoyISO: hoy(), accion: 'mano-cuando' });
const _htmlMes = () => vista.htmlHojaMes({ anio: _anio, hasta: _m.hasta ?? null, hoyISO: hoy(), sin: { presto: 'No quedamos en una fecha', inversion: 'Sin fecha de salida' }[_m.tipo] ?? 'Todavía no sé' });

function _cerrarHoja() {
  const mini = _mini();
  if (mini && !mini.hidden) cerrarMiniHoja(mini);
}

function _abrirHoja(nombre, origen = null) {
  if (nombre === 'factura') { const campo = _el('mano-archivo'); campo.value = ''; campo.click(); return; }
  _cerrarHoja();
  if (_enElApunte() && !_enPreguntas() && _m.monto > 0) _verTeclas(false);
  const { titulo, sub = null, cuerpo, pie = '' } = HOJAS[nombre]();
  _el('mano-mini').innerHTML = htmlMiniHoja({ id: 'mano-hoja', titulo, sub: sub && esc(sub), cuerpo, pie });
  const mini = _mini();
  mini.dataset.hoja = nombre;
  abrirMiniHoja(mini, { origen });
  if (nombre === 'fecha') montarCalendario(mini.querySelector('[data-calendario-finko]'), { valor: _m.fecha, yaPaso: _enPreguntas(), alElegir: iso => _poner('fecha', iso) });
}

const _SI_NO = new Set(['automatico', 'yaPago', 'cambia', 'meEntro', 'soloParte']);
const _NUMEROS = new Set(['cuotas', 'diaPago', 'monto', 'cuota', 'comision']);

/** Lo que se eligió de una hoja, una ficha o un aviso. */
function _poner(campo, valor) {
  const hoja = _mini()?.hidden === false ? _mini().dataset.hoja : '';
  _cerrarHoja();
  _m[campo] = _SI_NO.has(campo) ? valor === '1' : _NUMEROS.has(campo) ? Number(valor) || null : valor;
  if (campo === 'id') _porElElegido(_m);
  if (campo === 'cada') _ponerCuando({ frecuencia: valor, dia: _m.diaPago, mes: (_m.primera ?? hoy()).slice(0, 7) });
  if (campo === 'categoria' || campo === 'soloParte') Object.assign(_m, { subcategoriaId: null, caracter: null });
  if (campo === 'categoria' && !_partesDe(valor).length) _m.soloParte = false;
  if (campo === 'fecha') _m.fechaDicha = true;
  if (campo === 'cuentaId') {
    Object.assign(_m, { cuentaDicha: true, cuotas: sabe.esTarjeta(valor) ? (_m.conCual && _m.cuotas) || 1 : null, bancoNuevo: null });
    if (valor === _m.destinoId) _m.destinoId = null;
    if (!valor) _m.automatico = false;
    _completar(_m);
  }
  if (campo === 'bancoNuevo') _m.cuentaId = null;
  if (campo === 'categoria') _m.categoriaDicha = true;
  if (campo === 'cuotas') _m.cuotasDichas = true;
  if (campo === 'nombre') { _porElNombre(_m); _nombreCompleto(); }
  if (campo === 'fuente') _completar(Object.assign(_m, { categoria: sabe.FUENTES.find(x => x.nombre === valor).categoria, categoriaDicha: true }));
  if (campo === 'banco') _m.bancoDicho = true;
  if (campo === 'frecuencia') Object.assign(_m, { repiteDicho: true, fijoId: null });
  if (campo === 'meEntro' && _m.meEntro) _m.cuentaId = sabe.cuentaDeSiempre(sabe.activas(S.cuentas), S.gastos ?? []) ?? sabe.activas(S.cuentas)[0]?.id;
  if (campo === 'monto') _m.pesosDichos = true;
  _p.error = null;
  if (_enPreguntas()) {
    // Lo que se escoge pasa solo a lo siguiente; lo de "algo más" se queda ahí.
    if (campo === 'categoria' && _m.categoria === CARRO_O_MOTO) _pintar({ foco: _deLaPregunta() });
    else if (_p.paso !== preg.MAS) _seguirPreguntando();
    else _pintar({ foco: hoja ? `#mano-form [data-hoja="${hoja}"]` : '#mano-pie .ini-boton' });
    return;
  }
  _pintar({ foco: hoja ? `#mano-form [data-hoja="${hoja}"]` : campo === 'monto' ? '#mano-pie .ini-boton' : `#mano-form [data-campo="${campo}"]${campo === 'id' || campo === 'categoria' ? `[data-valor="${CSS.escape(valor)}"]` : ''}` });
}

/** Cada cuánto y qué día: el primero que le toca sale de ahí. */
function _ponerCuando(cuando) {
  const { frecuencia, diaPago, fechaInicio } = cambiosDeCuando({ tipo: 'fijo' }, cuando, { hoyISO: hoy() }).cambios;
  _completar(Object.assign(_m, { frecuencia, diaPago, fechaInicio: fechaInicio ?? null }));
}

/** "Listo" de una hoja con una casilla. */
function _ponerCasilla() {
  const hoja = _mini().dataset.hoja;
  const texto = _el('mano-casilla').value.trim();
  if (hoja === 'saldo') {
    const saldo = desdeMiles(texto);
    if (saldo === null || !(saldo >= 0)) { _el('mano-casilla').focus(); return; }
    igualarSaldo(_loQueSeGuarda().cuentaId, saldo);
    _cerrarHoja();
    _pintar({ foco: '#mano-pie .ini-boton' });
    return;
  }
  if (hoja === 'dicho') { if (!texto) { _el('mano-casilla').focus(); return; } _cerrarHoja(); if (texto !== _p.dicho) _loOido(texto); return; }
  if (hoja === 'nombreDeOtra') { if (texto) _ponerOtraCuenta(texto); else _el('mano-casilla').focus(); return; }
  _poner(hoja, ['nota', 'interes', 'nombre'].includes(hoja) ? texto : String(desdeMiles(texto) ?? ''));
}

// ── GUARDAR ──────────────────────────────────────────────────────

const _SITIO = { cual: '.mano-opcion, [data-campo="categoria"]', parte: '[data-campo="subcategoriaId"]', cuenta: ':is(#mano-form, #mano-pie) [data-hoja="cuenta"]', destino: '#mano-form [data-hoja="destino"]', banco: '#mano-form [data-hoja="banco"]' };

/** Cómo se llama lo que sale, para pedir su lugar. */
const _QUE_SALE = { gasto: 'gasto', presto: 'préstamo', inversion: 'dinero' };

/**
 * Lo que salió de una cuenta, sin ninguna cuenta: se pregunta de dónde y después
 * se guarda (ADR 364). Lo prestado desde Me deben puede ser viejo: no se pide.
 */
function _pideLugar(m) {
  const sale = datos.loQueSale(m, S);
  const alFondo = m.tipo === 'fondo';
  if (!sinLugar() || !(sale > 0 || alFondo) || m.tipo === 'transferir' || sabe.esTarjeta(m.cuentaId) || sabe.faltaLaTarjeta(m) || (m.tipo === 'presto' && !_enElApunte())) return false;
  const estado = { m: _m, p: _p, campo: 'cuentaId' };
  _cerrarHoja();
  _m = null; // Sin esto, al cerrar diría "Guardamos lo que llevabas".
  cerrarModal(_overlay());
  const con = { alVolver: () => _regresar(estado, null), alListo: (cuentaId) => { _regresar(estado, cuentaId); _guardar(); } };
  if (alFondo) pedirParaElFondo(con); else pedirAlGuardar({ que: _QUE_SALE[m.tipo] ?? 'pago', sale, banco: m.bancoNuevo, ...con });
  return true;
}

function _guardar() {
  if (_p.listo) return;
  if (_p.parece?.seguir) { _p.parece.seguir(); return; }
  _nombreCompleto();
  if (_enPreguntas()) {
    if (_p.paso !== preg.MAS || _estadoDeLasPreguntas(_dePreguntas()).falta !== preg.MAS) { _seguirPreguntando(); return; }
  }
  const m = _loQueSeGuarda();
  const falta = _enElApunte() ? apunte.falta(m, S, _esRetiro(m)) : datos.falta(m, S);
  if (falta) {
    _p.error = falta;
    _pintar();
    const sitio = _overlay().querySelector(_SITIO[falta.campo] ?? `#mano-${falta.campo}`);
    sitio?.focus();
    sitio?.scrollIntoView?.({ block: 'center' });
    announce(falta.texto, 'assertive');
    return;
  }
  if (_pideLugar(m)) return;
  const d = _d();
  const aviso = datos.aviso(m, S, d);
  if (aviso?.frena) {
    announce(`${aviso.titulo}. ${aviso.texto}`, 'assertive');
    _overlay().querySelector('.mano-aviso button')?.focus();
    return;
  }
  _terminar(() => {
    const r = guardarLoDeMano(m, d);
    if (m.tipo === 'gasto' && m.noEsFijo) noPreguntarMas(m.nombre);
    return r;
  }, m);
}

/** Guarda, cierra y dice dónde quedó. */
function _terminar(guardar, m = _m) {
  const rapido = _enElApunte();
  const queda = (rapido ? apunte : datos).lineasDeComoQueda(m, S, _d()).map(_enTexto);
  const eraRetiro = _esRetiro(_m);
  const { lugar } = _p;
  const antes = new Set((S.cuentas ?? []).map(c => c.id));
  const elegido = datos.deCuales(m.tipo, S).find(x => x.id === m.id);
  const nombre = elegido?.nombre ?? (rapido && !m.nombre.trim() ? _sinNombre(m) : m.nombre);
  const que = datos.resumen({ ...m, nombre }).replace(/^[^:]+: /, '');
  const r = guardar();
  if (_volver) { _regresar(_volver, S.cuentas.find(c => !antes.has(c.id))?.id); announce('La cuenta quedó agregada.'); return; }
  _p.listo = true;
  cerrarModal(_overlay());
  decirDondeQuedo({ detalle: [que, ...queda].filter(Boolean), ...r, ...(rapido ? { volver: () => abrirMano({ rapido: true, tipo: m.tipo, lugar, con: m, forma: 'seguir' }), otro: () => abrirMano({ rapido: true, tipo: _m.tipo, lugar: _p.lugar, ...(eraRetiro ? { con: { retiro: true } } : {}) }) } : {}) });
}

/** "De Bancolombia a Nequi" o "Sin nombre": así se dice en el aviso lo que no lleva nombre. */
const _sinNombre = m => (m.tipo === 'transferir' ? `De ${datos.cuentaDe(m, S).nombre} a ${datos.destinoDe(m, S).nombre}` : (m.tipo === 'ingreso' && sabe.fuenteDe(m)) || m.categoria || 'Sin nombre');

const _enTexto = (html) => { const x = document.createElement('template'); x.innerHTML = html; return x.content.textContent; };

// ── CONECTAR ─────────────────────────────────────────────────────

let _listo = false;

/** Conecta la pantalla. También la llama el +, que tiene los mismos botones. */
export function registrarMano() {
  if (_listo) return;
  _listo = true;
  const acciones = {
    'mano-cambiar': () => { _cerrarHoja(); Object.assign(_p, { desde: _p.pantalla, pantalla: 'todas', cambiar: true, error: null }); _pintar({ arriba: true, foco: '#mano-titulo' }); },
    'mano-atras': _volverUnPaso,
    'mano-tipo': ({ dataset: { tipo } }) => {
      _p.rapido = false;
      if (_m?.tipo === tipo && !_preguntaCual(tipo)) { Object.assign(_p, { pantalla: 'form', cambiar: false }); _pintar({ foco: '#mano-titulo' }); return; }
      _pasarA(tipo);
      if (_preguntaCual(tipo)) _p.pantalla = 'camino';
      _pintar({ arriba: true, foco: '#mano-titulo' });
    },
    'mano-camino': ({ dataset: { tipo } }) => { _pasarA(tipo); _pintar({ arriba: true, foco: '#mano-titulo' }); },
    'mano-abrir': el => _abrirCon(el.dataset),
    'mano-hoja': el => _abrirHoja(el.dataset.hoja, el),
    [_PONER]: el => _poner(el.dataset.campo, el.dataset.valor),
    'mano-destino': el => _poner('destinoId', el.dataset.valor),
    'mano-voltear': () => {
      if (datos.esNueva(_m.destinoId) || !_m.destinoId) { announce('Esa cuenta todavía no tiene dinero.', 'assertive'); return; }
      Object.assign(_m, { cuentaId: _m.destinoId, destinoId: _m.cuentaId });
      _pintar({ foco: '[data-action="mano-voltear"]' });
    },
    'mano-agregar-cuenta': _agregarCuenta,
    'mano-agregar-tarjeta': _agregarTarjeta,
    'mano-casilla': _ponerCasilla,
    'mano-cuando': (el) => {
      const { campo, valor } = el.dataset;
      _cuando[campo] = campo === 'dia' || campo === 'semana' ? Number(valor) : valor;
      _mini().querySelector('.mini-hoja__cuerpo').innerHTML = _htmlCuando();
      _mini().querySelector(`[data-campo="${campo}"][data-valor="${valor}"]`)?.focus({ preventScroll: true });
    },
    'mano-cuando-listo': () => {
      _cerrarHoja();
      _ponerCuando(_cuando);
      _pintar({ foco: '#mano-form [data-hoja="cuando"]' });
    },
    'mano-anio': (el) => { _anio = Number(el.dataset.valor); _mini().querySelector('.mini-hoja__cuerpo').innerHTML = _htmlMes(); _mini().querySelector(`[data-valor="${_anio + 1}"]`)?.focus({ preventScroll: true }); },
    'mano-mes': ({ dataset: { valor } }) => { const [a, m] = valor.split('-').map(Number); _poner('hasta', valor ? `${valor}-${new Date(a, m, 0).getDate()}` : null); _overlay().querySelector('#mano-form [data-hoja="mes"]')?.focus({ preventScroll: true }); },
    'mano-mas': () => { _p.mas = !_p.mas; _pintar({ foco: '.mano-mas__ver' }); },
    'mano-es-fijo': () => {
      const { fecha } = _m;
      _p.rapido = false;
      _pasarA('fijos');
      _completar(Object.assign(_m, { yaPago: true, diaPago: Number(fecha.slice(8)) }));
      _p.mas = true;
      _nombreCompleto();
      _pintar({ arriba: true, foco: '#mano-titulo' });
      announce('Ahora es un pago fijo.');
    },
    'mano-no-es-fijo': () => { _m.noEsFijo = true; _pintarCuentas(); _el('mano-pie').querySelector('button')?.focus({ preventScroll: true }); },
    'mano-ya-pague': ({ dataset: { id } }) => { _p.listo = true; cerrarModal(_overlay()); _irA('fijo-ver', { id }); },
    'mano-ver-deuda': ({ dataset: { id } }) => { _p.listo = true; cerrarModal(_overlay()); _irA('compromiso-detalle', { id }); },
    'mano-sumar': ({ dataset: { id } }) => _terminar(() => sumarALaDeuda(id, _m)),
    'mano-ultimo': ({ dataset: { id } }) => {
      const i = (S.ingresosPuntuales ?? []).find(x => x.id === id);
      if (!i) return;
      _m = _nuevo('ingreso', { monto: Number(i.monto), nombre: i.descripcion, categoria: i.categoria ?? null, ...(sabe.activas(S.cuentas).some(c => c.id === i.cuentaId) ? { cuentaId: i.cuentaId } : {}) });
      _pintar({ foco: '#mano-pie .ini-boton' });
    },
    'mano-guardar': _guardar,
    'apunte-opcion': ({ dataset: { tipo, retiro } }) => _otraOpcion(tipo, retiro !== undefined),
    'preg-ir': ({ dataset: { paso } }) => { _cerrarHoja(); _irAPregunta(Number(paso)); },
    'apunte-hablar': _hablar,
    'apunte-empezar': _empezarAOir,
    'apunte-listo': () => _escucha?.terminar(),
    'apunte-escribir': _FORMAS.escribir,
    'apunte-documento': el => _abrirHoja('documento', el),
    'apunte-foto': _FORMAS.foto,
    'apunte-archivo': _FORMAS.archivo,
    'apunte-aviso-visto': () => { const { fuente } = _mini().dataset; S.config.avisoFoto = hoy(); save(); _cerrarHoja(); _tomarFoto(fuente); },
    'apunte-sin-foto': () => { _cerrarHoja(); if (_p.pantalla === 'como') _aMano(); },
    'apunte-otra-cuenta': ({ dataset: { valor } }) => { if (valor === 'Otro') _abrirHoja('nombreDeOtra'); else _ponerOtraCuenta(valor); },
    'apunte-no-es': () => { _m.noEs = true; _p.paso = undefined; _pintar({ foco: '#mano-pie .ini-boton' }); },
    'apunte-mensaje': _FORMAS.mensaje,
    'apunte-seguido': ({ dataset: { id } }) => {
      const g = (S.gastos ?? []).find(x => x.id === id);
      if (!g) return;
      const cuentaId = g.consumoTC ? TARJETA_PREFIJO + g.compromisoId : g.cuentaId;
      const { cuentas, tarjetas } = _d();
      const sigue = cuentas.some(c => c.id === cuentaId) || tarjetas.some(t => TARJETA_PREFIJO + t.id === cuentaId);
      _m = _nuevo('gasto', { monto: Number(g.monto), nombre: sabe.nombreDelGasto(g), categoria: g.categoria, categoriaDicha: true, subcategoriaId: g.subcategoriaId, caracter: g.caracter, cuotas: g.cuotas, ...(sigue ? { cuentaId, cuentaDicha: true } : {}), fechaDicha: true });
      _p.paso = undefined;
      _pintar({ arriba: true, foco: '#mano-pie .ini-boton' });
    },
    'apunte-seguir': () => { const dejado = S.config.borrador; abrirMano({ borrador: true, ...(dejado && apunte.cabeEnElApunte(dejado.tipo) ? { rapido: true } : {}) }); },
    'apunte-descartar': () => { olvidarBorrador(); _pintar({ foco: '#mano-titulo' }); announce('Descartaste lo que llevabas.'); },
  };
  for (const [nombre, fn] of Object.entries(acciones)) registrarAccion(nombre, fn);

  const overlay = _overlay();
  _volverDeslizando(overlay);
  window.addEventListener('resize', () => acomodarTino(_el('mano-entrada')));
  overlay.addEventListener('input', ({ target }) => {
    if (target.id === 'mano-monto') {
      Object.assign(_m, { monto: desdeMiles(target.value), pesosDichos: true, montoDicho: null });
      _medirValor(target.parentElement, target.value);
      if (_p.rapido) _pensar(false);
    } else if (target.id === 'mano-nombre') {
      _m.nombre = target.value.replace(/\n/g, ' ');
      _porElNombre(_m);
      _crecer();
      if (_p.rapido) _pensar();
      _pintarFichas();
    } else return;
    if (_p.error && (_enPreguntas() || !datos.falta(_m, S))) _quitarError();
    _enPesos();
    _pintarCuentas();
  });
  // El mensaje del banco no cabe en el nombre, y cortado diría otro valor: se lee completo.
  overlay.addEventListener('paste', (e) => {
    const nombra = e.target.id === 'mano-nombre' || (e.target.id === 'mano-casilla' && _mini()?.dataset.hoja === 'nombre');
    const texto = _p.rapido && nombra ? e.clipboardData?.getData('text') ?? '' : '';
    if (!pareceMensaje(texto)) return;
    e.preventDefault();
    _enLaCaja({ mensaje: texto });
  });
  overlay.addEventListener('change', ({ target }) => {
    if (target.id === 'mano-nombre') { _nombreCompleto(); if (_p.parece) announce(`${_p.parece.titulo}. ${_p.parece.texto}`); return; }
    if (target.id === 'mano-camara' || (target.id === 'mano-archivo' && (_enElApunte() || _enLaEntrada()))) { _llegaLaFoto(target.files?.[0]); return; }
    if (target.id !== 'mano-archivo' || !target.files?.[0]) return;
    _m.adjunto = { archivo: target.files[0] };
    _pintar({ foco: '#mano-form [data-hoja="factura"]' });
    announce('La factura se guarda con lo que anotas.');
  });
  overlay.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter') return;
    if (e.target.id === 'mano-casilla') { e.preventDefault(); _ponerCasilla(); }
    if (_enPreguntas() && e.target.id === 'mano-monto') { e.preventDefault(); e.target.blur(); _seguirPreguntando(); return; }
    if (e.target.id === 'mano-monto') { e.preventDefault(); (_el('mano-nombre') ?? e.target).focus(); }
    if (e.target.id === 'mano-nombre') { e.preventDefault(); e.target.blur(); }
  });
  // El teclado de Finko está mientras se escribe el valor; el nombre usa el del celular.
  overlay.addEventListener('focusin', ({ target }) => { if (!_enElApunte() || _p.oyendo || _enPreguntas() || !['mano-monto', 'mano-nombre'].includes(target.id)) return; _empezarAEscribir(); _verTeclas(target.id === 'mano-monto');
    // En una pantalla baja el teclado puede tapar justo lo que se escribe.
    target.closest('.apu-valor, .mano-nombre')?.scrollIntoView?.({ block: 'nearest' });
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
