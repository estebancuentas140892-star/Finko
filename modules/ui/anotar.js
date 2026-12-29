/**
 * anotar.js - "¿Qué anotamos?", la pantalla de Registrar en el celular (ADR
 * 275). Una caja donde se cuenta lo que pasó, escrito, hablado, pegado de un
 * mensaje o leído de una foto: Finko lo llena y la persona corrige lo que no
 * quedó bien. El gasto, el ingreso y el pago fijo se guardan aquí; lo demás
 * se termina en "Llenar a mano" (`mano.js`, ADR 288), con los datos puestos.
 *
 * - Entender una frase: `documentos/entender.js`.
 * - Las cuentas (qué queda, qué falta): `anotar-datos.js`. El HTML:
 *   `anotar-vista.js`. Un pago fijo: `anotar-fijo.js` (ADR 277); con varios
 *   servicios, `anotar-reparto.js` (ADR 278). Cada cosa que se anota: `anotar-tipos.js`.
 * - Guardar: las mismas funciones de los formularios (`anotarGastos`,
 *   `anotarIngreso`, `anotarPagoPersonal`).
 *
 * En Día a día, Fijos, Deudas y Límites pregunta lo de ahí: `anotar-seccion.js`
 * (ADR 293).
 *
 * Lo que la persona corrige con un toque (`_e.corregido`) gana sobre lo que
 * Finko entienda, aunque siga escribiendo.
 */

import { S } from '../core/state.js';
import { save } from '../core/storage.js';
import { CON_CUAL_TARJETA, TARJETA_PREFIJO } from '../core/constants.js';
import { announce } from '../infra/a11y.js';
import { listarAdjuntos } from '../infra/adjuntos.js';
import { lineaDelCobro, pesosEstimados, valorDelDia } from '../infra/cobro-textos.js';
import { actualizarCotizaciones, cotizacionDe, debeConsultarse } from '../infra/cotizaciones.js';
import { ejemploQueToca } from '../infra/ejemplos.js';
import { desdeMiles } from '../infra/miles.js';
import { nombreDelServicio } from '../infra/marcas.js';
import { esFijoEnOtraMoneda } from '../infra/monedas.js';
import { nivelActual } from '../infra/nivel.js';
import { montosOcultos } from '../infra/privacidad.js';
import { parte } from '../infra/partes.js';
import { bancoClase } from '../infra/bancos.js';
import { FIJO_O_DIA, sueleSerFijo } from '../infra/suele-ser-fijo.js';
import { esc, f, hoy } from '../infra/utils.js';
import { normalizarCuenta } from '../dominio/tesoreria/logic/cuentas.js';
import { anotarIngreso } from '../dominio/tesoreria/acciones/ingresos.js';
import { igualarSaldo } from '../dominio/tesoreria/acciones/cuentas.js';
import { fijoPorId } from '../dominio/compromisos/acciones-fijo.js';
import { conArticulo, nombreDelFijo } from '../dominio/compromisos/fijos-textos.js';
import { anotarGastos } from '../dominio/gastos/index.js';
import { anotarPagoPersonal } from '../dominio/personales/index.js';
import { calcularPendiente } from '../dominio/personales/logic.js';
import { anotarDelExtracto, guardarConElGasto, leerArchivo, leerMensaje, tarjetasConCupo } from '../dominio/documentos/index.js';
import { agregarTarjeta } from './agregar-tarjeta.js';
import { cambiosDeCuando, proximoDespuesDe } from '../dominio/compromisos/logic/fijos-mes.js';
import { empresaDicha } from '../dominio/documentos/apartado.js';
import { bancoSinCuenta, cuentaDicha, entender, monedaDicha, pareceMensaje, pesosDelCobro, traeCodigo } from '../dominio/documentos/entender.js';
import { pagoLeido } from '../dominio/documentos/pago-dicho.js';
import { MAX_DICTADO } from '../dominio/documentos/dictado.js';
import { MENSAJES_ERROR, pareceFijo, porcentajeDeProgreso, textoDeProgreso } from '../dominio/documentos/view.js';
import { dispatch, registrarAccion } from './actions.js';
import { htmlCalendario, montarCalendario } from './calendario-finko.js';
import { abrirMiniHoja, cerrarMiniHoja, htmlMiniHoja } from './mini-hoja.js';
import { abrirModal, cerrarModal } from './modales.js';
import { destinosAbono } from './registrar.js';
import { hojaCobro, hojaMoneda } from './en-moneda.js';
import { htmlCuando } from './fijo-vista.js';
import { noPreguntarMas, yaDijoQueNo } from './pasar-a-fijos.js';
import { decirDondeQuedo } from './quedo-en.js';
import { antesDeAnotar, pedirAlGuardar, sinLugar } from './pedir-lugar.js';
import { avisarPago } from './recibo-fijo.js';
import { mostrarToast } from './toast.js';
import { escuchar, hayVoz } from './voz.js';
import { TIPOS } from './anotar-tipos.js';
import { FORMAS, SECCIONES, desdeElLugar, htmlDeLaSeccion, htmlEsOtraCosa } from './anotar-seccion.js';
import { abrirMano, borradorDeMano, olvidarBorrador, registrarMano } from './mano.js';
import { deLaAnotacion, lineasDeComoQueda, resumen } from './mano-datos.js';
import { sugeridoEn } from './mano-tipos.js';
import { leerFrase, noSeEntendio, queFalloAlOir } from './lo-dicho.js';
import { htmlBorrador, htmlLlenarAMano } from './mano-vista.js';
import * as datos from './anotar-datos.js';
import * as fijo from './anotar-fijo.js';
import { faltaRepartir } from './reparto.js';
import { accionesDelReparto, alElegirFijo, cuentaDelReparto, pantallaDelReparto, repartoDe } from './anotar-reparto.js';
import * as vista from './anotar-vista.js';

/** Cuánto espera después de una tecla para volver a pintar, y para contarlo al lector de pantalla. */
const ESPERA_PINTAR = 120;
/** Lo que dura un toque: al salir del valor, se repinta después. */
const ESPERA_TOQUE = 300;
const ESPERA_DECIR = 900;

const _el = id => document.getElementById(id);
const _overlay = () => _el('modal-anotar');
const _caja = () => _el('anotar-texto');

/** @returns {EstadoAnotar} */
const _nuevo = () => ({
  tipo: '', lugar: '', texto: '', deVoz: false, base: null, mensaje: null, leido: null, adjunto: null, extracto: null,
  firme: false, fijoId: '', modo: '', fallo: '', oido: '', corregido: [], uno: null, repetidoVisto: false, cambio: false, reparto: null, cadaMes: '', antes: null,
  yaDijo: false,
});

/** Empezar de cero sin salir de donde se abrió. */
const _otraVez = () => ({ ..._nuevo(), lugar: _e.lugar });

/**
 * @typedef {object} EstadoAnotar
 * @property {string} tipo     Lo que la persona eligió; '' deja que Finko decida.
 * @property {string} lugar    La parte donde se tocó el +: su pantalla o, si no tiene, lo que se sugiere.
 * @property {boolean} yaDijo  Dijo dónde va: no se le avisa que es de otra parte.
 * @property {boolean} firme   La eligió en "¿Dónde va?": Finko ya no la cambia.
 * @property {string} texto    Lo que hay en la caja.
 * @property {boolean} deVoz   Lo último lo dijo hablando.
 * @property {object|null} base     Lo leído de un mensaje o un archivo, en vez de la frase.
 * @property {{ texto: string, de: string, completo: boolean }|null} mensaje
 * @property {object|null} leido    El archivo leído (`leerArchivo`).
 * @property {{ archivo: File }|null} adjunto  La factura que se guarda con el gasto.
 * @property {object|null} extracto
 * @property {string} fijoId  El pago fijo cuya factura se pidió leer.
 * @property {''|'voz'|'leyendo'|'fallo-voz'|'fallo-archivo'|'codigo'|'sin-pago'} modo  Lo que tapa el resultado.
 * @property {string} fallo    El código de lo que falló.
 * @property {string} oido
 * @property {object[]} corregido  Por gasto, lo que la persona cambió con un toque.
 * @property {number|null} uno     Cuál de varios gastos se está mirando.
 * @property {boolean} repetidoVisto
 * @property {boolean} cambio      El cambio en efectivo quedó en otra cuenta.
 * @property {''|'si'|'no'} cadaMes  Lo que respondió a "¿Lo pagas cada mes?" (ADR 279).
 * @property {object|null} antes   Cómo iba el gasto antes de decir que sí, por si se arrepiente.
 * @property {object|null} reparto Una factura o un pago con varios servicios (ADR 278).
 */
let _e = _nuevo();
/** @type {ReturnType<typeof escuchar>|null} */
let _escucha = null;
/** @type {AbortController|null} */
let _lectura = null;
/** La foto de la hoja "Ver la foto"; se suelta al cerrar. */
let _foto = '';
/** Lo que se va eligiendo en "¿Cuándo se paga?". */
let _cuando = {};
let _pintarLuego = 0;
let _decirLuego = 0;

// ── LO QUE FINKO SABE ────────────────────────────────────────────

const _cuentas = () => datos.activas(S.cuentas ?? []);

const _contexto = () => ({
  hoyISO: hoy(), nivel: nivelActual(), ocultos: montosOcultos(), cuentas: _cuentas(), tarjetas: tarjetasConCupo(),
  personalizadas: S.categoriasPersonalizadas ?? [], leido: _e.leido, adjunto: _e.adjunto, cadaMes: _e.cadaMes === 'si',
  conFactura: Boolean(_e.adjunto), esPdf: _esPdf(_e.adjunto?.archivo), colilla: _e.leido?.colilla,
});

/** ¿Se está en el + de esa sección, sin haber elegido otra cosa? */
const _enElMasDe = lugar => !_e.tipo && _e.lugar === lugar;

function _entender(texto, tipo = _e.tipo) {
  return leerFrase(texto, { tipo, firme: _e.firme, enFijos: _e.lugar === 'fijos' });
}

/** Una frase con una sola cosa se lee pensando en la sección donde se dijo. */
function _loDicho() {
  const r = _entender(_e.texto);
  if (r.lista.length !== 1 || _e.tipo || _e.firme) return r;
  return { ...r, lista: [desdeElLugar(r.lista[0], { texto: _e.texto, lugar: _e.lugar, releer: (t, tipo) => _entender(t, tipo).lista[0] })] };
}

/** De la frase (o de lo leído) a lo que se anota, con las correcciones encima. */
function _pensar() {
  const deLoLeido = _e.base ? { pregunta: null, lista: [_e.base] } : _loDicho();
  // Se dijo un gasto más o uno menos: lo corregido ya no se sabe de cuál es.
  if (_e.corregido.length > deLoLeido.lista.length) _e.corregido = [];
  return { pregunta: deLoLeido.pregunta, lista: deLoLeido.lista.map((a, i) => _enPesos({ ...a, ...(_e.corregido[i] ?? {}) })) };
}

/**
 * Un cobro en otra moneda, con sus pesos: los que cobró el banco, si se
 * saben, o los que da la tasa de ese día (ADR 280). "Ya pagué Netflix" toma
 * la moneda de su fijo.
 */
function _enPesos(a) {
  const c = a.tipo === 'pago-fijo' && !a.moneda ? fijoPorId(a.fijoId) : null;
  const { moneda, montoOriginal } = esFijoEnOtraMoneda(c) ? c : a;
  if (!moneda || !(montoOriginal > 0) || !['gasto', 'fijos', 'pago-fijo'].includes(a.tipo) || (a.tipo === 'fijos' && a.cuotas > 1)) return a;
  const dia = valorDelDia(moneda, a.tipo === 'fijos' && !a.yaPago ? hoy() : a.fecha ?? hoy());
  const enMoneda = { moneda, montoOriginal, ...dia, estimado: !(a.monto > 0) && Boolean(dia.cot), buscando: _buscando.has(moneda) };
  return { ...a, moneda, montoOriginal, monto: a.monto > 0 ? a.monto : pesosEstimados(enMoneda), enMoneda };
}

/** Lo mismo, sin el estimado: así no pasa por lo que de verdad cobraron. */
const _sinEstimado = a => ({ ...a, enMoneda: undefined, monto: a.enMoneda?.estimado ? null : a.monto });

/** Las monedas que se están consultando y las que ya se consultaron desde que se abrió. */
const _buscando = new Set();
const _pedidas = new Set();

/** La tasa que falta, sin frenar: cuando llega, se cuenta otra vez. */
function _pedirTasas() {
  if (_e.modo || _e.extracto || !(_e.base || _e.texto.trim())) return;
  for (const { enMoneda } of _pensar().lista) {
    const moneda = enMoneda?.moneda;
    if (!moneda || _pedidas.has(moneda) || !debeConsultarse(cotizacionDe(moneda))) continue;
    _pedidas.add(moneda);
    _buscando.add(moneda);
    actualizarCotizaciones([moneda]).finally(() => {
      _buscando.delete(moneda);
      if (_overlay().hasAttribute('data-open') && document.activeElement?.id !== 'anotar-monto') _pintar();
      // Quiso guardar mientras se buscaba: si no se supo la tasa, sigue escribir los pesos.
      if (_e.quisoGuardar) { _e.quisoGuardar = false; _el('anotar-monto')?.focus(); }
    });
  }
}

/** Lo que se está mirando: el único, o el que se abrió de varios. */
const _actual = () => _pensar().lista[_e.uno ?? 0] ?? null;

/** El reparto de lo que se mira, o null. Se guarda para no perder lo elegido al repintar. */
const _reparto = (a = _actual()) => { _e.reparto = repartoDe(a, _e.leido, _e.reparto); return _e.reparto; };

/** Guarda lo que la persona cambió con un toque. */
function _corregir(cambio) {
  const i = _e.uno ?? 0;
  _e.corregido[i] = { ...(_e.corregido[i] ?? {}), partes: undefined, ...cambio };
  _e.repetidoVisto = false;
}

// ── LAS PANTALLAS ────────────────────────────────────────────────

const _GUARDAR = { texto: 'Guardar gasto', accion: 'anotar-guardar' };
const _HABLAR = () => (hayVoz()
  ? { texto: 'Hablar', accion: 'anotar-hablar', icono: 'micro' }
  : { texto: 'Escribirlo', accion: 'anotar-escribir', icono: 'edit' });

/**
 * Lo que va en la pantalla ahora.
 * @returns {{ titulo: string, caja?: boolean, arriba?: string, cuerpo: string, pie: object[], decir?: string }}
 */
function _pantalla() {
  const d = _contexto();
  if (_e.modo === 'voz') {
    return { titulo: _tituloVacio(), arriba: vista.htmlEscucha({ previo: _e.texto, oido: _e.oido, oye: Boolean(_escucha), ejemplo: _caja().placeholder.replace(/^Ejemplo: /, '') }), cuerpo: '',
      pie: _escucha ? [{ texto: 'Terminar', accion: 'anotar-listo', icono: 'check' }]
        : [{ texto: 'Empezar a hablar', accion: 'anotar-empezar', icono: 'micro' }] };
  }
  if (_e.modo === 'leyendo') {
    return { titulo: 'Leyendo tu archivo', cuerpo: vista.htmlLeyendo({ vista: _foto }), pie: [{ texto: 'Mejor lo escribo', accion: 'anotar-escribir', principal: false }] };
  }
  if (_e.modo === 'fallo-archivo') return _pantallaDelArchivoQueNo();
  if (_e.modo === 'fallo-voz') return _pantallaDeLaVozQueNo();
  if (_e.modo === 'codigo' || _e.modo === 'sin-pago') return _pantallaDelMensajeQueNo();
  if (_e.extracto) return _pantallaDelExtracto(d);
  if (!_e.base && !_e.texto.trim()) return _pantallaVacia(d);

  const { pregunta, lista } = _pensar();
  const mensaje = _e.mensaje ? { arriba: vista.htmlMensaje(_e.mensaje) } : { caja: !_e.leido };
  if (pregunta) {
    const p = parte(pregunta);
    return {
      titulo: '¿Qué anotamos?', caja: true, cuerpo: vista.htmlAviso(`Eso se ve en ${p.nombre}`, 'Aquí se anota.'),
      pie: [{ texto: `Abrir ${p.nombre}`, accion: 'anotar-ir', datos: { lugar: pregunta } }], decir: `Eso se ve en ${p.nombre}.`,
    };
  }
  if (lista.length > 1 && _e.uno === null) return _pantallaDeVarios(lista, d);
  const a = lista[_e.uno ?? 0];
  if (_e.deVoz && noSeEntendio(a)) { _e.fallo = 'no-entendio'; return _pantallaDeLaVozQueNo(); }
  const p = _pantallaDe(a, d);
  const otra = _e.uno === null && !_e.yaDijo ? htmlEsOtraCosa(a, _e.lugar) : '';
  return { ...mensaje, ...p, cuerpo: otra + p.cuerpo };
}

/** Lo que Finko entendió, según qué es. */
function _pantallaDe(a, d) {
  if (a.tipo === 'gasto') return _pantallaDelGasto(a, d);
  if (a.tipo === 'ingreso') return _pantallaDelIngreso(a, d);
  if (a.tipo === 'pago-fijo') return { ...(_e.leido ? { arriba: fijo.htmlFacturaLeida(_e.leido, d.hoyISO, _esPdf(_e.adjunto?.archivo)) } : {}), ...(_reparto(a) ? pantallaDelReparto(_e.reparto, a, d) : fijo.pantallaDelPago(a, d)) };
  return a.tipo === 'fijos' ? fijo.pantallaDelNuevo(a, { ...d, pregunta: _preguntaCadaMes(a) }) : _pantallaDeOtro(a);
}

const _seccion = () => (_e.tipo ? null : SECCIONES[_e.lugar] ?? null);
const _tituloVacio = () => (_e.tipo ? TIPOS[_e.tipo].elegir : _seccion()?.titulo ?? '¿Qué anotamos?');

/** Sin nada escrito: contarlo en la caja o llenarlo a mano, con lo de este lugar primero (ADR 288). */
function _pantallaVacia(d) {
  const titulo = _tituloVacio();
  if (_e.tipo === 'pago-fijo') return { titulo, caja: true, cuerpo: fijo.vacioDelPago(d), pie: [] };
  const borrador = _e.tipo ? null : borradorDeMano();
  const primera = !(S.gastos?.length || S.ingresosPuntuales?.length);
  const antes = (borrador ? htmlBorrador(borrador, resumen(borrador)) : '') + (primera ? vista.htmlPista() : '');
  if (_seccion()) return { titulo, caja: true, pie: [], cuerpo: antes + htmlDeLaSeccion(_e.lugar, { ...d, seguido: _e.lugar === 'gast' ? _loDeSiempre('gasto', d) : '' }) };
  const sugerido = _e.tipo || sugeridoEn(_e.lugar);
  const donde = !_e.tipo && sugerido !== 'gasto' ? `Estás en ${parte(_e.lugar).nombre}` : '';
  return { titulo, caja: true, pie: [], cuerpo: antes + htmlLlenarAMano({ sugerido, donde }) + _loDeSiempre(_e.tipo || 'gasto', d) };
}

const _seguidos = d => datos.loQueMasAnotas(S.gastos, d.hoyISO)
  .map(g => ({ id: g.id, nombre: datos.nombreDelGasto(g), monto: g.monto, logo: vista.logoDelGasto(g, datos.nombreDelGasto(g), d.personalizadas) }));

/** Lo que la persona ya anotó de eso, a un toque. */
function _loDeSiempre(tipo, d) {
  if (tipo === 'gasto') return vista.htmlSeguido('Lo que más anotas', _seguidos(d), 'gast');
  if (tipo === 'fijos') return fijo.vacioDelNuevo();
  if (tipo !== 'ingreso') return '';
  const lista = datos.loUltimoQueLlego(S.ingresosPuntuales, d.hoyISO).map(i => ({ id: i.id, nombre: i.descripcion, monto: i.monto, logo: '' }));
  return vista.htmlSeguido('Lo último que te llegó', lista, 'tesoreria');
}

function _pantallaDeLaVozQueNo() {
  const [titulo, texto] = queFalloAlOir(_e.fallo);
  return {
    titulo: _tituloVacio(), caja: true, cuerpo: vista.htmlAviso(titulo, texto), decir: `${titulo}. ${texto}`,
    pie: [{ texto: 'Escribirlo', accion: 'anotar-escribir', principal: false }, { texto: ['no-entendio', 'no-speech'].includes(_e.fallo) ? 'Hablar otra vez' : 'Intentar otra vez', accion: 'anotar-hablar', icono: 'micro' }],
  };
}

function _pantallaDelMensajeQueNo() {
  const [titulo, texto] = _e.modo === 'codigo'
    ? ['Este mensaje no trae un gasto', 'Parece un código de seguridad. Finko no lo guarda.']
    : _e.fallo === 'rechazado' ? ['Ese pago no se hizo', 'El mensaje dice que lo rechazaron. No hay nada que anotar.']
      : ['Finko no encontró un pago', 'Este mensaje no dice cuánto pagaste o cuánto te llegó.'];
  return {
    titulo: '¿Qué anotamos?', arriba: _e.mensaje ? vista.htmlMensaje(_e.mensaje) : '', cuerpo: vista.htmlAviso(titulo, texto), decir: `${titulo}. ${texto}`,
    pie: [{ texto: 'Escribirlo', accion: 'anotar-escribir', principal: false }, { texto: 'Pegar otro', accion: 'anotar-pegar', icono: 'nota' }],
  };
}

function _pantallaDelArchivoQueNo() {
  const { titulo, texto } = _e.fallo === 'no-se-lee'
    ? { titulo: 'No se alcanza a leer', texto: 'Acércate un poco más o busca más luz.' }
    : MENSAJES_ERROR[_e.fallo] ?? MENSAJES_ERROR.motor;
  return {
    titulo: 'Tu archivo', cuerpo: vista.htmlAviso(titulo, texto), decir: `${titulo}. ${texto}`,
    pie: [{ texto: 'Mejor lo escribo', accion: 'anotar-escribir', principal: false }, { texto: 'Intentar con otro', accion: 'anotar-hoja', datos: { hoja: 'archivo' }, icono: 'camara' }],
  };
}

// ── UN GASTO ─────────────────────────────────────────────────────

function _pantallaDelGasto(a, d) {
  const compra = _e.leido?.propuesta?.compra ?? null;
  const deLaFoto = Boolean(_e.leido);
  const ya = deLaFoto && !_e.repetidoVisto ? datos.facturaYaAnotada(compra, a.monto, S.gastos) : null;
  if (ya) {
    return {
      titulo: 'La factura', cuerpo: vista.htmlAviso('Esta factura ya está anotada', `La guardaste con ${datos.nombreDelGasto(ya) || 'un gasto'}, ${f(ya.monto)}, ${vista.diaCorto(ya.fecha, d.hoyISO).toLowerCase()}.`),
      pie: [{ texto: 'Guardarla otra vez', accion: 'anotar-otro', principal: false }, { texto: 'Leer otra', accion: 'anotar-hoja', datos: { hoja: 'archivo' }, icono: 'camara' }], decir: 'Esta factura ya está anotada.',
    };
  }
  const dudoso = deLaFoto && _e.leido.propuesta?.revisarMonto === true && !_e.corregido[0]?.monto;
  // La que está en otra moneda va como un gasto contado: los pesos son un cálculo, no lo que dice el papel.
  const enPapel = deLaFoto && !a.enMoneda;
  const tarjeta = enPapel ? vista.htmlFactura(a, {
    ...d, compra, dudoso, rotulo: _e.leido.interpretacion?.numero ? 'Factura leída' : 'Recibo leído', impuestos: _e.leido.interpretacion?.impuestos,
  }) : vista.htmlTarjeta(a, d);
  return {
    ...(deLaFoto && !enPapel ? { arriba: fijo.htmlFacturaLeida(_e.leido, d.hoyISO, _esPdf(_e.adjunto?.archivo)) } : {}),
    titulo: enPapel ? 'La factura' : 'Tu gasto', cuerpo: `${tarjeta}<div id="anotar-cada">${_preguntaCadaMes(a)}</div><div id="anotar-si">${_siSeGuarda(a, d)}</div>`, pie: _pieDelGasto(a, dudoso),
    decir: a.monto > 0 ? `${a.nombre || 'Gasto sin nombre'}, ${a.enMoneda?.estimado ? 'cerca de ' : ''}${f(a.monto)}.` : `${a.nombre || 'Un gasto'}. Falta cuánto fue.`,
  };
}

/**
 * "¿Lo pagas cada mes?", solo cuando el nombre suena a pago fijo. No frena:
 * sin responder, se guarda como gasto. En Avanzado no se pregunta, y a quien
 * eligió "Gasto" en "¿Dónde va?" tampoco: ya respondió.
 */
function _preguntaCadaMes(a) {
  const nivel = nivelActual();
  const seguro = _e.firme || _e.uno !== null || _e.leido || a.cuotas > 1 || datos.esTarjeta(a.cuentaId ?? '') || yaDijoQueNo(a.nombre);
  if (!_e.cadaMes && (a.tipo !== 'gasto' || nivel === 'avanzado' || seguro || !sueleSerFijo(a.nombre, a.monto))) return '';
  return vista.htmlCadaMes({ elegido: _e.cadaMes, frase: nivel === 'principiante' && !S.config.fijoExplicado ? FIJO_O_DIA : '' });
}

/** Responde "¿Lo pagas cada mes?". Con "Sí", el gasto pasa a ser un fijo ya pagado; con "No", vuelve a como iba. */
function _ponerCadaMes(valor) {
  if (valor === _e.cadaMes) return;
  if (valor === 'si') {
    const a = _sinEstimado(_actual());
    const antes = { tipo: _e.tipo, firme: _e.firme, base: _e.base, corregido: _e.corregido };
    _ponerTipo('fijos');
    Object.assign(_e, { cadaMes: 'si', antes });
    _corregir({ yaPago: true, monto: a.monto, moneda: a.moneda, montoOriginal: a.montoOriginal, nombre: nombreDelServicio(a.nombre, { fijo: true }), fecha: a.fecha, cuentaId: a.cuentaId, bancoNuevo: a.bancoNuevo, frecuencia: 'Mensual', diaPago: Number(a.fecha.slice(8)) });
  } else Object.assign(_e, _e.antes ?? {}, { cadaMes: 'no', antes: null });
  _pintar({ decir: 'ya' });
  _overlay().querySelector(`[data-action="anotar-cada-mes"][data-valor="${valor}"]`)?.focus({ preventScroll: true });
}

/** Si se cambia lo que se contó, la respuesta era de otra cosa. */
function _olvidarCadaMes() {
  Object.assign(_e, _e.antes ? { ..._e.antes, corregido: [] } : {}, { cadaMes: '', antes: null });
}

/** Lo que va debajo de la tarjeta: cambia mientras se escribe el valor. */
function _siSeGuarda(a, d = _contexto()) {
  if (vista.avisoDeMoneda(a)) return vista.avisoDeMoneda(a) + (a.tipo === 'fijos' ? fijo.siSeGuardaElNuevo(a, d) : '');
  if (a.tipo === 'ingreso') return _siSeGuardaElIngreso(a, d);
  if (a.tipo === 'pago-fijo') return fijo.siSeGuardaElPago(a, d);
  if (a.tipo === 'fijos') return fijo.siSeGuardaElNuevo(a, d);
  const problema = datos.problemaDelGasto(a, { cuentas: d.cuentas, gastos: S.gastos ?? [], repetidoVisto: _e.repetidoVisto });
  if (problema?.tipo === 'monto') {
    return _e.leido && !a.enMoneda ? vista.htmlLineas('', [{ icono: 'info', html: 'Finko no encontró el total. Escríbelo y listo.' }]) : '';
  }
  if (problema?.tipo === 'alcanza') {
    const tiene = d.ocultos ? '' : ` tienes ${f(Math.max(0, problema.cuenta.saldo))}`;
    return vista.htmlAviso(`En ${problema.cuenta.nombre}${tiene || ' no alcanza'}`, `Te faltan ${f(problema.falta)}. ${problema.usar || problema.completar ? '¿Pagaste con otra cuenta?' : '¿Tenías más dinero del que dice Finko?'}`);
  }
  if (problema?.tipo === 'repetido') {
    return vista.htmlAviso(`${vista.diaCorto(a.fecha, d.hoyISO)} ya anotaste uno igual`, `${datos.nombreDelGasto(problema.igual)}, ${f(a.monto)}.`);
  }
  const lineas = [];
  if (datos.faltaLaTarjeta(a)) lineas.push({ icono: 'info', html: CON_CUAL_TARJETA });
  if (!a.nombre) lineas.push({ icono: 'info', html: 'Puedes guardarlo así y ponerle nombre después.' });
  if (sinLugar() && _sale(a)) lineas.push({ icono: 'info', html: a.bancoNuevo ? `Falta cuánto tienes en ${esc(a.bancoNuevo)}.` : 'Falta de dónde salió.' });
  else if (a.bancoNuevo && !a.cuentaDicha) lineas.push({ icono: 'info', html: `No tienes una cuenta de ${esc(a.bancoNuevo)}. ${a.cuentaId ? 'Revisa con cuál pagaste.' : ''}` });
  if (_e.leido?.lectura?.lector === 'telefono') {
    lineas.push({ icono: 'alert', aviso: true, html: `${_e.leido.lectura.sinIa === 'sin-red' ? 'Se leyó sin internet, y así' : 'La leyó tu celular, y así'} Finko se equivoca más. Mira que el total sea el de tu factura.` });
  }
  if (a.partes) lineas.push({ icono: 'cuentas', html: a.partes.map(p => `${esc(d.cuentas.find(c => c.id === p.cuentaId)?.nombre)} pone <b>${esc(f(p.monto))}</b>`).join(' y ') + '.' });
  const antes = vista.htmlDelValor(a, d) + vista.htmlLineas('', lineas);
  const cambio = _e.leido?.propuesta?.cambio;
  const productos = _e.leido?.interpretacion?.productos ?? [];
  return antes + vista.htmlSiGuardasElGasto({
    nivel: d.nivel, ocultos: d.ocultos,
    cuenta: a.partes ? null : datos.quedaEnLaCuenta(a, d.cuentas), cerca: a.enMoneda?.estimado,
    limite: datos.limiteDelGasto(a, { presupuestos: S.presupuestos, gastos: S.gastos, hoyISO: d.hoyISO }),
    libre: d.nivel === 'avanzado' && !datos.esTarjeta(a.cuentaId) ? datos.dineroConEsto(-a.monto, { ...S, hoyISO: d.hoyISO }).despues?.libre ?? null : null,
    promedio: d.nivel === 'avanzado' ? datos.promedioDiario(a, S.gastos, d.hoyISO) : null,
  })
  + (cambio && d.cuentas.length > 1 && d.nivel !== 'principiante' ? `<label class="ano-casilla"><input type="checkbox" id="anotar-cambio"${_e.cambio ? ' checked' : ''} /><span>El cambio, ${esc(f(cambio))}, quedó en otra cuenta</span></label>` : '')
  + (productos.length > 1 ? vista.enlace({ texto: `Ver las ${productos.length} cosas que compraste`, accion: 'anotar-hoja', datos: { hoja: 'compraste' } }) : '')
  + (d.nivel !== 'principiante' && !_e.leido && !a.enMoneda ? vista.enlace({ texto: 'Ver todos los datos', accion: 'anotar-formulario' }) : '');
}

/** Los botones de abajo de lo que se guarda aquí mismo. */
function _pieDe(a) {
  if (a.tipo === 'ingreso') return _pieDelIngreso(a);
  if (a.tipo === 'pago-fijo') return fijo.pieDelPago(a, _contexto());
  return a.tipo === 'fijos' ? fijo.pieDelNuevo(a, _contexto()) : _pieDelGasto(a);
}

function _pieDelGasto(a, dudoso = false) {
  const problema = datos.problemaDelGasto(a, { cuentas: _cuentas(), gastos: S.gastos ?? [], repetidoVisto: _e.repetidoVisto });
  const deVarios = _e.uno !== null;
  if (problema?.tipo === 'alcanza') {
    const corregir = { texto: `Corregir lo que tienes en ${problema.cuenta.nombre}`, accion: 'anotar-hoja', datos: { hoja: 'saldo' }, principal: false };
    if (problema.usar) return [corregir, { texto: `Usar ${problema.usar.nombre}`, accion: 'anotar-poner', datos: { campo: 'cuentaId', valor: problema.usar.id } }];
    if (problema.completar) return [corregir, { texto: `Completar con ${problema.completar.nombre}`, accion: 'anotar-completar', datos: { id: problema.completar.id } }];
    return [{ ...corregir, principal: true }];
  }
  if (problema?.tipo === 'repetido' && !deVarios) {
    return [{ texto: 'Guardar otro', accion: 'anotar-otro', principal: false }, { texto: 'No guardar, es el mismo', accion: 'anotar-cerrar' }];
  }
  if (deVarios) return [{ texto: 'Listo', accion: 'anotar-cerrar-uno' }];
  if (sinLugar() && _sale(a)) return [{ ..._GUARDAR, texto: 'Seguir' }];
  return [dudoso ? { ..._GUARDAR, texto: 'Está bien, guardar' } : _GUARDAR];
}

function _pantallaDeVarios(lista, d) {
  const falta = datos.noAlcanzaParaVarios(lista, d.cuentas);
  const n = lista.length;
  return {
    titulo: 'Tus gastos', caja: true,
    cuerpo: vista.htmlVarios(lista, d) + (falta ? vista.htmlAviso(`En ${falta.cuenta.nombre} no alcanza para todos`, `Te faltan ${f(falta.falta)}. Toca un gasto y elige con qué lo pagaste.`) : ''),
    pie: [{ texto: `Guardar los ${n}`, accion: 'anotar-guardar' }],
    decir: `Son ${n} gastos, ${f(lista.reduce((s, a) => s + (a.monto || 0), 0))}.`,
  };
}

// ── UN INGRESO ───────────────────────────────────────────────────

const _repite = a => datos.repeticionDelIngreso(a, S);

function _pantallaDelIngreso(a, d) {
  const repite = _repite(a);
  const conTodo = { ...d, repite };
  return {
    titulo: 'Tu ingreso', cuerpo: `${_e.leido?.colilla ? vista.htmlColilla(a, conTodo) : vista.htmlTarjeta(a, conTodo)}<div id="anotar-si">${_siSeGuarda(a, d)}</div>`, pie: _pieDelIngreso(a),
    decir: a.monto > 0 ? `${a.nombre || 'Ingreso sin nombre'}, ${f(a.monto)}.` : `${a.nombre || 'Un ingreso'}. Falta cuánto fue.`,
  };
}

const _deuda = a => (a.personaId ? (S.personales ?? []).find(p => p.id === a.personaId) ?? null : null);

function _siSeGuardaElIngreso(a, d) {
  if (!(a.monto > 0)) {
    const siempre = datos.montoDeSiempre(a, S);
    return siempre ? `<div class="ano-propuesta"><p>La última vez fueron <b>${esc(f(siempre))}</b>.</p>${vista.enlace({ texto: 'Usar ese valor', accion: 'anotar-poner', datos: { campo: 'monto', valor: siempre } })}</div>` : '';
  }
  const quien = _deuda(a);
  if (quien) {
    const debe = calcularPendiente(quien);
    return vista.htmlLineas('¿Es de lo que te debe?', [
      { icono: 'personales', html: `${esc(quien.persona)} te debe <b>${esc(f(debe))}</b>. ${a.monto >= debe ? 'Quedaría a paz y salvo.' : `Le quedarían <b>${esc(f(debe - a.monto))}</b>.`}` },
    ]);
  }
  const repite = _repite(a);
  const antes = a.bancoNuevo ? vista.htmlAviso(`No tienes la cuenta ${a.bancoNuevo}`, `Al guardar, Finko la agrega con estos ${f(a.monto)}.`) : '';
  return antes + vista.htmlSiGuardasElIngreso({
    nivel: d.nivel, ocultos: d.ocultos, repite,
    dinero: datos.dineroConEsto(a.monto, { ...S, hoyISO: d.hoyISO }, { monto: a.monto, fecha: a.fecha, ingresoId: repite.fijo?.id }),
    proximo: new Intl.DateTimeFormat('es-CO', { month: 'long' }).format(new Date(Number(a.fecha.slice(0, 4)), Number(a.fecha.slice(5, 7)), 1)),
  });
}

function _pieDelIngreso(a) {
  if (a.monto > 0 && _deuda(a)) {
    return [{ texto: 'No, es otra cosa', accion: 'anotar-poner', datos: { campo: 'personaId', valor: '' }, principal: false }, { texto: 'Sí, bajar su deuda', accion: 'anotar-guardar' }];
  }
  if (a.bancoNuevo) return [{ texto: 'Usar otra cuenta', accion: 'anotar-hoja', datos: { hoja: 'cuenta' }, principal: false }, { texto: 'Guardar y agregar cuenta', accion: 'anotar-guardar' }];
  return [{ texto: 'Guardar ingreso', accion: 'anotar-guardar' }];
}

// ── LO QUE SE REVISA EN SU FORMULARIO ────────────────────────────

function _pantallaDeOtro(a) {
  const t = TIPOS[a.tipo];
  return {
    titulo: t.titulo, cuerpo: vista.htmlTarjetaDeOtro(a) + vista.avisoDeMoneda(a), decir: `${t.rotulo}: ${a.nombre}${a.monto > 0 ? `, ${f(a.monto)}` : ''}.`,
    pie: [{ texto: 'Revisar y guardar', accion: 'anotar-formulario' }],
  };
}

function _pantallaDelExtracto(d) {
  const { extracto, ya, marcados, cuentaId } = _e.extracto;
  const n = marcados.size;
  const nuevos = extracto.movimientos.length - ya.size;
  return {
    titulo: 'Tu extracto',
    cuerpo: vista.htmlExtractoLeido({ extracto, ya, marcados, cuentas: d.cuentas, cuenta: d.cuentas.find(c => c.id === cuentaId) ?? null, hoyISO: d.hoyISO }),
    pie: nuevos ? [{ texto: n === 1 ? 'Agregar uno' : n ? `Agregar los ${n}` : 'Agregar', accion: 'anotar-extracto' }] : [{ texto: 'Listo', accion: 'anotar-cerrar' }],
    decir: nuevos ? `${nuevos} movimientos nuevos.` : 'Ya tenías todo.',
  };
}

// ── PINTAR ───────────────────────────────────────────────────────

/** Botones, enlaces o, con `html`, una línea que va sobre el botón. */
const _htmlPie = pie => pie.map(b => b.html ?? (b.enlace ? vista.enlace(b) : vista.boton(b))).join('');

/**
 * Pinta la pantalla. La caja no se repinta: así no se pierde el teclado.
 * @param {{ decir?: 'ya'|'luego'|'', arriba?: boolean }} [opciones]
 */
function _pintar({ decir = '', arriba = false } = {}) {
  clearTimeout(_pintarLuego);
  _pedirTasas();
  const p = _pantalla();
  _el('anotar-titulo').textContent = p.titulo;
  _el('anotar-atras').hidden = _e.modo !== 'voz';
  _overlay().dataset.parte = SECCIONES[_e.lugar] ? _e.lugar : 'registrar';
  _el('anotar-caja').hidden = !p.caja;
  _el('anotar-arriba').innerHTML = p.arriba ?? '';
  const cuerpo = _el('anotar-cuerpo');
  // La tarjeta entra una vez; al corregirla o seguir escribiendo, no se mueve.
  cuerpo.classList.toggle('ano-quieto', Boolean(cuerpo.querySelector('.ano-tarjeta')));
  cuerpo.innerHTML = p.cuerpo;
  _el('anotar-pie').innerHTML = _htmlPie(p.pie);
  if (p.caja) {
    // Varios gastos o el pago de un fijo no tienen un formulario donde quepan.
    const { lista } = _e.texto.trim() ? _pensar() : { lista: [] };
    _pintarCaja(lista.length === 1 && lista[0].tipo !== 'pago-fijo');
  }
  if (arriba) _el('anotar-form').scrollTop = 0;
  clearTimeout(_decirLuego);
  if (decir && p.decir) _decirLuego = setTimeout(() => announce(p.decir), decir === 'ya' ? 0 : ESPERA_DECIR);
}

/** La caja: sus botones y su alto, que crece con lo que se escribe. */
function _pintarCaja(mano = _el('anotar-caja-pie').dataset.hay === 'mano') {
  const caja = _caja();
  if (caja.value !== _e.texto) caja.value = _e.texto;
  const hay = Boolean(_e.texto.trim());
  const pie = _el('anotar-caja-pie');
  const estado = !hay ? 'false' : mano ? 'mano' : 'true';
  if (pie.dataset.hay !== estado) {
    pie.dataset.hay = estado;
    pie.innerHTML = vista.htmlBotonesDeLaCaja({ texto: hay, voz: hayVoz(), mano, formas: _seccion()?.formas ?? FORMAS });
  }
  caja.style.height = 'auto';
  caja.style.height = `${caja.scrollHeight}px`;
}

/** Lo de abajo de la tarjeta y el pie, sin tocar el campo donde se escribe. */
function _pintarCuentas() {
  const a = _actual();
  const si = _el('anotar-si');
  if (!a || !si) return;
  si.innerHTML = _siSeGuarda(a);
  const cada = _el('anotar-cada');
  if (cada) cada.innerHTML = _preguntaCadaMes(a);
  _el('anotar-pie').innerHTML = _htmlPie(_pieDe(a));
}

// ── ABRIR Y CERRAR ───────────────────────────────────────────────

/**
 * @param {{ tipo?: string, lugar?: string, hoja?: string, texto?: string, deVoz?: boolean, fijoId?: string, pegar?: boolean, mensaje?: string, archivo?: File|null, rapido?: boolean, forma?: string, estado?: EstadoAnotar }} [opciones]
 *   `estado`: vuelve a lo que se estaba anotando. `rapido`: abre "Apunte
 *   rápido", que solo llega aquí con lo que él no resuelve: un archivo, un
 *   mensaje o una frase con varias cosas. `forma`: por dónde empieza.
 */
export function abrirAnotar({ tipo = '', lugar = '', hoja = '', texto = '', fijoId = '', pegar = false, mensaje = '', deVoz = false, archivo = null, rapido = false, forma = '', estado = null } = {}) {
  _registrar();
  if (rapido) {
    const abrir = () => abrirMano({ rapido, lugar, tipo, forma });
    // Con una tarjeta de crédito sí hay con qué pagar (ADR 364).
    if (sinLugar() && !tarjetasConCupo().length) antesDeAnotar(abrir); else abrir();
    return;
  }
  _cerrarHoja();
  _e = estado ?? { ..._nuevo(), tipo, lugar, texto, deVoz, fijoId };
  _pedidas.clear();
  _caja().value = _e.texto;
  _el('anotar-caja-pie').dataset.hay = '';
  _ponerEjemplo();
  const overlay = _overlay();
  if (!overlay.hasAttribute('data-open')) abrirModal(overlay);
  _pintar({ arriba: true });
  if (hoja) _abrirHoja(hoja);
  if (pegar) _pegar();
  if (mensaje) _leerMensaje(mensaje);
  if (archivo) _llegaArchivo(archivo);
}

/** El ejemplo de la caja, uno distinto cada vez. */
function _ponerEjemplo() {
  const deAqui = _seccion();
  _caja().placeholder = deAqui ? ejemploQueToca(`anotar-${_e.lugar}`, deAqui.ejemplos) : ejemploQueToca(`anotar-${_e.tipo || 'todo'}`, TIPOS[_e.tipo || 'gasto'].ejemplos);
}

function _soltar() {
  _escucha?.soltar();
  _escucha = null;
  _lectura?.abort();
  _lectura = null;
  clearTimeout(_pintarLuego);
  clearTimeout(_decirLuego);
  _soltarFoto();
}

function _soltarFoto() {
  if (_foto.startsWith('blob:')) URL.revokeObjectURL(_foto);
  _foto = '';
}

/**
 * Cierra y hace otra acción de Finko, como si se hubiera tocado su botón.
 * @param {string} accion
 * @param {Record<string, any>} [con] Sus `data-*`.
 */
function _irA(accion, con = {}) {
  cerrarModal(_overlay());
  const puente = document.createElement('button');
  puente.dataset.action = accion;
  for (const [k, v] of Object.entries(con)) if (v !== undefined && v !== null && v !== '' && v !== false) puente.dataset[k] = v === true ? '' : String(v);
  dispatch(puente, new Event('click'));
}

/** Agregar una cuenta en su formulario y volver a lo que se anotaba. */
function _agregarCuenta() {
  const estado = _e;
  const antes = new Set((S.cuentas ?? []).map(c => c.id));
  _irA('nueva-cuenta');
  const hoja = _el('modal-cuenta');
  const vigia = new MutationObserver(() => {
    if (hoja.hasAttribute('data-open')) return;
    vigia.disconnect();
    const nueva = (S.cuentas ?? []).find(c => !antes.has(c.id));
    setTimeout(() => {
      abrirAnotar({ estado });
      if (nueva) _poner('cuentaId', nueva.id);
    }, 0);
  });
  vigia.observe(hoja, { attributes: true, attributeFilter: ['data-open'] });
}

/** Lo mismo con una tarjeta de crédito (ADR 340). */
function _agregarTarjeta() {
  const estado = _e;
  _cerrarHoja();
  cerrarModal(_overlay());
  agregarTarjeta((origen) => {
    abrirAnotar({ estado });
    if (origen) _poner('cuentaId', origen);
  });
}

/** Lo que se está anotando, en su formulario y con lo que ya se sabe. */
function _alFormulario() {
  const a = _actual();
  const conSuHoja = TIPOS[a.tipo].formulario;
  if (conSuHoja) {
    const { accion, datos: con } = conSuHoja(a.tipo === 'pago-fijo' ? { ...a, mes: hoy().slice(0, 7), adjuntoId: _guardarFactura() } : a);
    _irA(accion, con);
    return;
  }
  const { adjunto } = _e;
  cerrarModal(_overlay());
  abrirMano({ tipo: a.tipo, con: { ...deLaAnotacion(a), ...(adjunto ? { adjunto } : {}) } });
}

/** "No, es una deuda": lo dicho sí era de aquí. En Día a día basta con releerlo; en las demás falta decir cuál. */
function _noEsEso() {
  if (_e.lugar === 'gast') { _ponerTipo('gasto'); _botonDelPie()?.focus({ preventScroll: true }); return; }
  const a = _actual();
  const [tipo] = SECCIONES[_e.lugar].suyos;
  const eraDe = a.tipo === 'ingreso-fijo' ? 'ingreso' : a.personaId ? 'me-pagaron' : a.tipo;
  _aMano({ tipo, con: { ...deLaAnotacion(a), tipo: eraDe }, eraDe });
}

/** "Llenar a mano", sin nada escrito. */
function _aMano(opciones) {
  cerrarModal(_overlay());
  abrirMano(opciones);
}

// ── LA VOZ ───────────────────────────────────────────────────────

/** La ventana de hablar, con el micrófono apagado: la persona decide cuándo empieza (ADR 338). */
function _hablar() {
  if (!hayVoz()) { _escribir(); return; }
  _escucha?.soltar();
  _escucha = null;
  Object.assign(_e, { modo: 'voz', oido: '', fallo: '' });
  _pintar({ arriba: true });
  _el('anotar-pie').querySelector('.ini-boton--dinero')?.focus({ preventScroll: true });
}

/** De la ventana de hablar a la caja, sin lo que se alcanzó a oír. */
function _dejarDeHablar() {
  _escucha?.soltar();
  _escucha = null;
  _e.modo = '';
  _pintar({ arriba: true });
  _overlay().querySelector('[data-action="anotar-hablar"]')?.focus({ preventScroll: true });
}

function _empezarAOir() {
  if (_escucha) return;
  _escucha = escuchar({
    alOir: (oido) => {
      _e.oido = oido;
      const lugar = _el('anotar-oido');
      if (lugar) lugar.innerHTML = vista.htmlOido([_e.texto, oido].filter(Boolean).join(' '));
      const hoja = _el('anotar-form');
      hoja.scrollTop = hoja.scrollHeight;
    },
    alTerminar: ({ oido, fallo }) => {
      _escucha = null;
      if (fallo === 'aborted') { _hablar(); return; } // paró sin decir nada: puede empezar otra vez
      const texto = [_e.texto, oido].filter(Boolean).join(' ').slice(0, MAX_DICTADO);
      Object.assign(_e, { texto, deVoz: Boolean(oido), modo: oido ? '' : 'fallo-voz', fallo: oido ? '' : fallo });
      _pintar({ decir: 'ya', arriba: true });
      _el('anotar-pie').querySelector('.ini-boton--dinero')?.focus({ preventScroll: true });
    },
  });
  _pintar();
  _botonDelPie()?.focus({ preventScroll: true });
}

/** Deja la caja lista para escribir. */
function _escribir() {
  _soltar();
  Object.assign(_e, { modo: '', deVoz: false, fallo: '', base: null, mensaje: null, leido: null, extracto: null });
  _pintar({ arriba: true });
  _caja().focus();
}

function _borrar() {
  Object.assign(_e, { ..._otraVez(), tipo: _e.tipo });
  delete _overlay().dataset.cambios;
  _pintar({ arriba: true });
  _caja().focus();
}

// ── EL MENSAJE DEL BANCO ─────────────────────────────────────────

async function _pegar() {
  let texto = '';
  try { texto = (await navigator.clipboard?.readText?.()) ?? ''; } catch { /* el celular no dejó leer lo copiado */ }
  if (texto.trim()) { _leerMensaje(texto); return; }
  _escribir();
  mostrarToast({ titulo: 'Pega el mensaje en la caja', detalle: 'Mantén el dedo en la caja y elige Pegar.', icono: 'nota' });
}

/** ¿Lo que se lee aquí es la factura o el mensaje de un pago fijo? */
const _dePago = () => _e.tipo === 'pago-fijo' || _enElMasDe('fijos');

/**
 * El abono a la deuda que nombra lo leído. Si no nombra ninguna: con `pagado`
 * se pregunta a cuál; sin él, null. El mensaje de que se pagó la tarjeta lo es
 * en cualquier parte, si esa tarjeta está en Finko (BUG-055).
 * @param {object} leido
 * @param {{ pagado?: boolean, tarjeta?: { banco: string }|null }} [con] `tarjeta`: la que el mensaje dice que se pagó.
 */
function _abonoDeLoLeido({ nombre, monto, fecha, cuentaId }, { pagado = false, tarjeta = null } = {}) {
  const pago = _entender(tarjeta ? `Pagué la tarjeta ${tarjeta.banco}` : `Aboné ${nombre}`).lista[0];
  if (_e.lugar !== 'deudas' && !(tarjeta && pago?.tipo === 'abono')) return null;
  const deudas = destinosAbono(S.compromisos);
  const suya = deudas.find(x => x.id === pago?.deudaId);
  return suya || (pagado && deudas.length) ? { tipo: 'abono', monto, fecha, cuentaId, deudaId: suya?.id ?? null, nombre: suya?.label ?? '' } : null;
}

async function _leerMensaje(texto) {
  const limpio = texto.trim();
  const dePago = _dePago();
  Object.assign(_e, { ..._otraVez(), tipo: _e.tipo === 'pago-fijo' ? _e.tipo : '', mensaje: { texto: limpio, de: '', completo: false } });
  const mio = _e;
  const { interpretacion, propuesta, ingreso } = await leerMensaje(limpio);
  if (mio !== _e || !_overlay().hasAttribute('data-open')) return;
  _e.mensaje.de = interpretacion.banco?.valor ?? interpretacion.establecimiento?.valor ?? '';
  // En dólares o euros no hay propuesta: queda el pago, con lo que cobraron en pesos si el mensaje lo dice.
  const enOtra = !propuesta && !ingreso && interpretacion.total && interpretacion.moneda && interpretacion.moneda !== 'COP' && interpretacion.sentido !== 'entra'
    ? { nota: interpretacion.establecimiento?.valor ?? '', monto: pesosDelCobro(limpio), fecha: interpretacion.fecha?.valor } : null;
  const p = propuesta ?? ingreso ?? enOtra;
  if (interpretacion.aviso === 'rechazado') Object.assign(_e, { modo: 'sin-pago', fallo: 'rechazado' });
  else if (!p && traeCodigo(limpio)) {
    // El código no se queda ni en la pantalla.
    Object.assign(_e, { modo: 'codigo', mensaje: null });
  } else if (!p) _e.modo = 'sin-pago';
  else {
    const categoria = propuesta?.categoria ?? null;
    const nombre = p.nota || propuesta?.compra?.negocio || '';
    const pago = propuesta || enOtra ? _pagoDeLoLeido({ empresa: empresaDicha(limpio, { documento: true }), nombre, monto: p.monto, dePago }) : null;
    // Lo comprado con la tarjeta de crédito no sale de una cuenta (BUG-056).
    const deCredito = !pago && interpretacion.medioPago?.valor === 'tarjeta-credito';
    const { cuentaId: suTarjeta = null, conCual } = (deCredito && _entender(`Compra con la tarjeta de crédito ${interpretacion.banco?.valor ?? ''}`).lista[0]) || {};
    _e.base = {
      ...pago, marca: pago?.marca ?? null,
      tipo: pago ? 'pago-fijo' : propuesta || enOtra ? 'gasto' : 'ingreso', monto: p.monto,
      ...(enOtra ? { moneda: interpretacion.moneda, montoOriginal: monedaDicha(limpio)?.valor ?? interpretacion.total.valor } : {}), nombre, fecha: p.fecha ?? hoy(), categoria,
      ...datos.detalleDe(p.nota, categoria),
      ...(datos.esTarjeta(suTarjeta) ? { cuotas: 1 } : conCual ? { conCual } : {}),
      cuentaId: deCredito ? (datos.esTarjeta(suTarjeta) ? suTarjeta : null) : p.cuentaId ?? cuentaDicha(limpio, _cuentas()) ?? (pago ? null : datos.cuentaDeSiempre(_cuentas(), S.gastos, categoria)),
      bancoNuevo: p.cuentaId ? null : bancoSinCuenta(_e.mensaje.de ? `con ${_e.mensaje.de}` : limpio, _cuentas()),
    };
    // Un retiro no es un gasto: el dinero sigue siendo suyo, en Efectivo (BUG-051). De un banco que no está en Finko, se pregunta de cuál salió.
    const retiro = interpretacion.retiro && propuesta && !pago?.fijoId;
    if (retiro) _e.base = { tipo: 'transferir', retiro, nombre: 'Retiro en efectivo', monto: p.monto, fecha: p.fecha ?? hoy(), cuentaId: p.cuentaId ?? cuentaDicha(limpio, _cuentas()) ?? (interpretacion.banco ? '' : null) };
    // Lo comprado con la tarjeta de crédito no la paga: es un gasto.
    const tarjeta = interpretacion.pagaTarjeta;
    if (propuesta && !retiro && !_e.tipo && interpretacion.medioPago?.valor !== 'tarjeta-credito') _e.base = _abonoDeLoLeido({ ..._e.base, cuentaId: p.cuentaId ?? (tarjeta ? null : cuentaDicha(limpio, _cuentas())) }, { pagado: true, tarjeta }) ?? _e.base;
  }
  _pintar({ decir: 'ya', arriba: true });
}

/**
 * El pago fijo de un mensaje o una factura, o null si es otra cosa. Donde ya
 * se eligió pagar un fijo, siempre lo es: si no se sabe cuál, se pregunta.
 */
function _pagoDeLoLeido({ empresa, nombre, monto, dePago }) {
  const fijos = fijo.fijosPagables(hoy());
  const pago = pagoLeido({ nombre, monto, marca: empresa?.id ?? empresa?.marca, categoria: empresa?.categoria }, fijos, { porNombre: dePago });
  if (dePago && !pago.fijoId && !pago.cuales.length && !nombre) return { ...pago, cuales: fijos.filter(x => x.pendiente).map(x => x.id) };
  return dePago || pago.fijoId || pago.cuales.length ? { ...pago, marca: empresa?.id ?? empresa?.marca ?? null } : null;
}

// ── LA FACTURA, LA COLILLA Y EL EXTRACTO ─────────────────────────

const _esPdf = archivo => archivo?.type === 'application/pdf' || /\.pdf$/i.test(archivo?.name ?? '');

/** Un archivo escogido: si el gasto ya tiene su valor, solo se le une; si no, se lee. */
function _llegaArchivo(archivo) {
  if (!archivo) return;
  const a = !_e.leido && !_e.base && _e.texto.trim() ? _actual() : null;
  const deVarios = _reparto(_actual());
  // Falta repartir y llega la factura: ella dice cuánto es cada servicio.
  if (deVarios && !deVarios.deFactura && faltaRepartir(deVarios) > 0) { _leerArchivo(archivo, { cuentaId: _cuentaDelFijo(_actual()), fecha: _actual().fecha }); return; }
  if (['gasto', 'pago-fijo'].includes(a?.tipo) && a.monto > 0 || (deVarios && !_e.leido)) {
    _soltarFoto();
    _e.adjunto = { archivo };
    _pintar();
    announce(`La factura se guarda con este ${a?.tipo === 'gasto' ? 'gasto' : 'pago'}.`);
    return;
  }
  // "Ya pagué la luz" y su factura: de ella sale cuánto fue.
  if (a?.tipo === 'pago-fijo' && a.fijoId) _e.fijoId = a.fijoId;
  _leerArchivo(archivo);
}

/** @param {{ cuentaId?: string|null, fecha?: string }|null} [delPago] Lo que ya dijo el mensaje del banco: con qué y cuándo se pagó. */
async function _leerArchivo(archivo, delPago = null) {
  _soltar();
  _e = { ..._otraVez(), tipo: _e.tipo, fijoId: _e.fijoId, modo: 'leyendo' };
  const mio = _e;
  if (!_esPdf(archivo)) _foto = URL.createObjectURL(archivo);
  _lectura = new AbortController();
  _pintar({ arriba: true });
  try {
    const leido = await leerArchivo(archivo, { senal: _lectura.signal, alProgreso: p => { if (mio === _e) _avanzar(p); } });
    if (mio !== _e) return;
    _e.modo = '';
    if (leido.extracto) _e.extracto = leido;
    else _tomarLoLeido(leido);
    if (delPago && _e.base) Object.assign(_e.base, { ...(delPago.cuentaId ? { cuentaId: delPago.cuentaId } : {}), fecha: delPago.fecha });
  } catch (e) {
    if (mio !== _e || e?.codigo === 'cancelado') return;
    Object.assign(_e, { modo: 'fallo-archivo', fallo: e?.codigo ?? 'motor' });
  }
  _pintar({ decir: 'ya', arriba: true });
}

function _avanzar(p) {
  if (p?.vista && !_foto) { _foto = p.vista; _pintar(); }
  const barra = _el('anotar-barra');
  if (!barra) return;
  const pct = porcentajeDeProgreso(p);
  barra.style.width = pct ? `${pct}%` : '';
  barra.parentElement.setAttribute('aria-valuenow', String(pct));
  if (_el('anotar-frase').textContent !== textoDeProgreso(p)) _el('anotar-frase').textContent = textoDeProgreso(p);
}

/**
 * De lo leído a lo que se anota: la colilla es un ingreso; la cuenta de un
 * fijo, su pago; lo demás, un gasto. En el + de Fijos y en el de Deudas se
 * registra (ADR 298): el valor que llegó o, si no existe, uno nuevo. Solo un
 * comprobante dice que ya se pagó.
 */
function _tomarLoLeido(leido) {
  const { interpretacion: i, propuesta: p, colilla, nuevoFijo } = leido;
  Object.assign(_e, { leido, adjunto: leido });
  if (colilla) {
    const { nombre, categoria, monto, fecha } = colilla;
    const anterior = [...(S.ingresosPuntuales ?? [])].reverse().find(x => x.categoria === categoria && _cuentas().some(c => c.id === x.cuentaId));
    const yaTieneSueldo = (S.ingresos ?? []).some(x => x.activo !== false && x.categoria === categoria);
    _e.base = {
      tipo: 'ingreso', nombre, categoria, monto, fecha, cuentaId: anterior?.cuentaId ?? datos.cuentaDeSiempre(_cuentas(), S.gastos),
      frecuencia: nombre === 'Sueldo' && !yaTieneSueldo ? 'Mensual' : undefined,
    };
    return;
  }
  if (!i?.total && !i?.establecimiento && !i?.productos?.length) { Object.assign(_e, { modo: 'fallo-archivo', fallo: 'no-se-lee', leido: null, adjunto: null }); return; }
  const nombre = p?.nota || p?.compra?.negocio || i.establecimiento?.valor || '';
  const enOtra = !p && i.moneda && i.moneda !== 'COP' && i.total;
  const pagado = i.tipo === 'comprobante';
  const monto = p?.monto ?? (enOtra ? pesosDelCobro(leido.lectura?.texto, { rotulados: true }) : null);
  const otra = enOtra ? { moneda: i.moneda, montoOriginal: i.total.valor } : {};
  const pago = leido.servicios.length > 1 ? { fijoId: null, cuales: [] } : _e.fijoId ? { fijoId: _e.fijoId } : _pagoDeLoLeido({ empresa: nuevoFijo, nombre, monto, dePago: _dePago() });
  if (pago) {
    const registra = _enElMasDe('fijos') && !pagado;
    _e.base = { tipo: 'pago-fijo', ...pago, ...otra, nombre, monto, fecha: hoy(), soloValor: registra, diaPago: nuevoFijo?.['dia-pago'] ?? undefined };
    if (registra && !pago.fijoId && !pago.cuales.length && leido.servicios.length < 2 && (pareceFijo(i, nuevoFijo) || sueleSerFijo(nombre, monto))) _e.base = { ..._leidoComo('fijos', _e.base), yaPago: false };
    return;
  }
  const categoria = datos.categoriaDeSiempre(S.gastos, nombre) ?? p?.categoria ?? null;
  const efectivo = i.medioPago?.valor === 'efectivo' ? _cuentas().find(c => bancoClase(c.banco) === 'efectivo') : null;
  _e.base = {
    tipo: 'gasto', ...otra, nombre, categoria, monto, fecha: p?.fecha ?? i.fecha?.valor ?? hoy(), ...datos.detalleDe(nombre, categoria),
    cuentaId: efectivo?.id ?? datos.cuentaDeSiempre(_cuentas(), S.gastos, categoria),
  };
  if (enOtra || !_enElMasDe('deudas')) return;
  const deQuien = nombre || i.destinatario?.valor || i.banco?.valor || '';
  // Las cuotas que el papel no dijo se preguntan: aquí no se suponen.
  _e.base = _abonoDeLoLeido({ ..._e.base, nombre: deQuien, cuentaId: efectivo?.id }, { pagado })
    ?? { ..._leidoComo('deudas', { ..._e.base, nombre: deQuien }), cuotas: null, cuota: null, diaPago: null };
}

// ── LAS HOJAS CHICAS ─────────────────────────────────────────────


const _LISTO = '<button type="button" class="ini-boton ini-boton--dinero" data-action="anotar-dato">Listo</button>';

/** Para la hoja: '' es una que no está en Finko; sin elegir, ninguna. */
const _elegidaDelFijo = (a) => { const id = _cuentaDelFijo(a); return id === null ? '' : id || undefined; };

const _enDeudas = () => _enElMasDe('deudas') && !_e.texto.trim();

/** El contenido de cada hoja. */
const HOJAS = {
  parte: () => ({ titulo: '¿Dónde va?', cuerpo: vista.htmlHojaParte(_actual()?.tipo) }),
  cuenta: () => {
    const ingreso = _actual()?.tipo === 'ingreso';
    const { cuentas, tarjetas, ocultos } = _contexto();
    const a = _actual();
    if (a?.tipo === 'pago-fijo' || a?.tipo === 'fijos') {
      return {
        titulo: a.tipo === 'fijos' && !a.yaPago ? '¿Con qué lo pagas?' : '¿Con qué lo pagaste?',
        cuerpo: vista.htmlHojaCuenta({ cuentas, tarjetas: [], elegida: _elegidaDelFijo(a), ocultos, otra: 'anotar-agregar-cuenta', porFuera: true }),
      };
    }
    if (_e.extracto) return { titulo: '¿De qué cuenta es?', cuerpo: vista.htmlHojaCuenta({ cuentas, tarjetas: [], elegida: _e.extracto.cuentaId, ocultos }) };
    return {
      titulo: ingreso ? '¿A dónde llegó?' : '¿Con qué pagaste?',
      cuerpo: vista.htmlHojaCuenta({ cuentas, tarjetas: ingreso ? [] : tarjetas, elegida: ingreso && _actual()?.bancoNuevo ? null : _actual()?.cuentaId, ocultos, otra: ingreso ? 'anotar-bancos' : 'anotar-agregar-cuenta', otraTarjeta: ingreso ? '' : 'anotar-agregar-tarjeta' }),
    };
  },
  bancos: () => ({ titulo: '¿A dónde llegó?', sub: 'Finko agrega la cuenta al guardar.', cuerpo: vista.htmlHojaBancos() }),
  fecha: () => ({ titulo: '¿Cuándo fue?', cuerpo: vista.htmlHojaFecha({ fecha: _actual().fecha, hoyISO: hoy(), ayerISO: datos.ayer(hoy()), calendario: htmlCalendario() }) }),
  categoria: () => {
    return {
      titulo: '¿En qué fue?', sub: 'Si la cambias, Finko la recuerda para la próxima.',
      cuerpo: vista.htmlHojaCategoria({ categorias: datos.categoriasParaElegir(S), elegida: _actual()?.categoria }),
    };
  },
  repite: () => ({ titulo: '¿Cada cuánto llega?', cuerpo: vista.htmlHojaRepite({ elegida: _repite(_actual()).frecuencia, frecuencia: _repite(_actual()).frecuencia }) }),
  cuotas: () => ({ titulo: '¿A cuántas cuotas?', cuerpo: vista.htmlHojaCuotas(Number(_actual()?.cuotas) || 1) }),
  cobro: () => _hojaDelCobro(),
  moneda: () => {
    const { moneda, montoOriginal, monto } = _actual();
    return hojaMoneda({
      moneda, montoOriginal, monto,
      alListo: (r) => { _cerrarHoja(); _corregir({ moneda: r.moneda, montoOriginal: r.montoOriginal ?? null, monto: r.monto ?? null }); _pintar({ decir: 'ya' }); _enfocar('moneda'); },
    });
  },
  monto: () => ({ titulo: '¿Cuánto fue?', cuerpo: vista.htmlHojaDato({ campo: 'monto', rotulo: 'Valor', valor: _valorALaVista() }), pie: _LISTO }),
  nombre: () => ({ titulo: _actual()?.tipo === 'fijos' ? '¿Cómo se llama?' : '¿Qué fue?', cuerpo: vista.htmlHojaDato({ campo: 'nombre', rotulo: 'Nombre', valor: _actual()?.nombre }), pie: _LISTO }),
  saldo: () => {
    const cuenta = _cuentas().find(c => c.id === _cuentaALaVista());
    return { titulo: `¿Cuánto tienes en ${cuenta.nombre}?`, sub: `Antes de este ${_actual().tipo === 'gasto' ? 'gasto' : 'pago'}.`, cuerpo: vista.htmlHojaDato({ campo: 'saldo', rotulo: 'Tienes', valor: montosOcultos() ? '' : cuenta.saldo }), pie: _LISTO };
  },
  archivo: () => (S.config.avisoFoto ? {
    titulo: _dePago() ? 'La factura' : _enDeudas() ? 'Tu deuda' : 'Una factura',
    cuerpo: vista.htmlHojaArchivo(_dePago() || _actual()?.tipo === 'pago-fijo' ? 'Fijos' : _enDeudas() ? 'Deudas' : _e.texto.trim() ? 'Día a día' : ''),
    pie: `<button type="button" class="ano-enlace" data-action="anotar-documentos" id="anotar-documentos" hidden>Tus documentos guardados</button>${vista.boton({ texto: 'Tomar la foto', accion: 'anotar-archivo', datos: { fuente: 'camara' }, icono: 'camara' })}`,
  } : HOJAS.aviso()),
  aviso: () => ({
    titulo: 'Antes de la primera foto', cuerpo: vista.htmlHojaAviso(),
    pie: vista.boton({ texto: 'Mejor lo escribo', accion: 'anotar-sin-foto', principal: false }) + vista.boton({ texto: 'Entendido', accion: 'anotar-aviso-visto' }),
  }),
  foto: () => {
    const { archivo, lectura } = _e.adjunto ?? {};
    if (!_foto && archivo && !_esPdf(archivo)) _foto = URL.createObjectURL(archivo);
    return {
      titulo: 'Tu factura', cuerpo: vista.htmlHojaFoto({ vista: _foto || lectura?.vista || '', nombre: archivo?.name }),
      pie: `<div class="ano-dias">${vista.boton({ texto: 'Quitar', accion: 'anotar-quitar-foto', principal: false })}${vista.boton({ texto: 'Cambiarla', accion: 'anotar-hoja', datos: { hoja: 'archivo' }, principal: false })}</div>`,
    };
  },
  cual: () => fijo.hojaCual(_contexto(), { soloValor: Boolean(_actual()?.soloValor) }),
  cuando: () => {
    const { frecuencia, diaPago, fechaInicio, cuotas } = _actual();
    const primero = fechaInicio ?? proximoDespuesDe({ tipo: 'fijo', frecuencia: frecuencia ?? 'Mensual', diaPago }, [], '', hoy()) ?? hoy();
    _cuando = { frecuencia: frecuencia ?? 'Mensual', dia: diaPago, mes: primero.slice(0, 7), semana: new Date(`${primero}T12:00:00`).getDay(), compra: cuotas > 1 };
    return { titulo: '¿Cuándo se paga?', cuerpo: _htmlCuando(), pie: vista.boton({ texto: 'Listo', accion: 'anotar-cuando-listo' }) };
  },
  compraste: () => {
    const { productos } = _e.leido.interpretacion;
    return { titulo: 'Lo que compraste', cuerpo: vista.htmlHojaCompraste({ productos, suma: productos.reduce((s, p) => s + p.valor, 0), total: _actual().monto }), pie: '<button type="button" class="ini-boton ini-boton--dinero" data-mini-cerrar>Listo</button>' };
  },
};

/** "¿Cuánto te cobraron?". Al pagar un fijo se pregunta antes de guardar: `alListo` lo guarda. */
function _hojaDelCobro({ texto, alListo } = {}) {
  const { enMoneda, monto } = _actual();
  return hojaCobro({
    ...enMoneda, monto: enMoneda.estimado ? null : monto, texto,
    alListo: (valor) => { _cerrarHoja(); _corregir({ monto: valor }); if (alListo) { alListo(); return; } _pintar({ decir: 'ya' }); _enfocar('cobro'); },
  });
}

const _mini = () => _el('anotar-mini').firstElementChild;
const _htmlCuando = () => htmlCuando(_cuando, { hoyISO: hoy(), compra: _cuando.compra, accion: 'anotar-cuando' });
/** Un pago fijo muestra su valor y su cuenta aunque la persona no los haya dicho. */
const _cuentaDelFijo = a => (_reparto(a) ? cuentaDelReparto(_e.reparto, a, _cuentas()) : fijo.cuentaDelPago(a, _contexto()));
const _deUnFijo = () => ['pago-fijo', 'fijos'].includes(_actual()?.tipo);
const _valorALaVista = () => (_deUnFijo() ? fijo.montoDelPago(_actual(), _contexto()) : _actual()?.monto);
const _cuentaALaVista = () => (_deUnFijo() ? _cuentaDelFijo(_actual()) : _actual()?.cuentaId);

/** "Cada mes, el 6": el primer día que le toca sale de lo elegido. */
function _ponerCuando() {
  const { frecuencia, diaPago, fechaInicio } = cambiosDeCuando({ tipo: 'fijo' }, _cuando, { hoyISO: hoy() }).cambios;
  _cerrarHoja();
  _corregir({ frecuencia, diaPago, fechaInicio: fechaInicio ?? null });
  _pintar({ decir: 'ya' });
  _enfocar('cuando');
}

function _cerrarHoja() {
  const mini = _mini();
  if (mini && !mini.hidden) cerrarMiniHoja(mini);
}

function _abrirHoja(nombre, origen = null, contenido = HOJAS[nombre]()) {
  _cerrarHoja();
  const { titulo, sub = null, cuerpo, pie = '' } = contenido;
  _el('anotar-mini').innerHTML = htmlMiniHoja({ id: 'anotar-hoja', titulo, sub: sub && esc(sub), cuerpo, pie });
  const mini = _mini();
  mini.dataset.hoja = nombre;
  abrirMiniHoja(mini, { origen });
  if (nombre === 'fecha') montarCalendario(mini.querySelector('[data-calendario-finko]'), { valor: _actual().fecha, alElegir: iso => _poner('fecha', iso) });
  if (nombre === 'archivo') listarAdjuntos().then(({ length }) => { const b = _el('anotar-documentos'); if (b && length) b.hidden = false; }).catch(() => {});
}

/** Una respuesta de una hoja: se cierra y la tarjeta queda corregida. */
function _poner(campo, valor) {
  const hoja = _mini()?.dataset.hoja;
  _cerrarHoja();
  if (_e.extracto) { _e.extracto.cuentaId = valor; _pintar(); _enfocar(hoja); return; }
  if (campo === 'tipo') { _ponerTipo(valor); _enfocar('parte'); return; }
  if (campo === 'cuentaId') {
    // "A 6 cuotas" se dijo antes de saber con cuál.
    const { conCual, cuotas } = _actual() ?? {};
    _corregir({ cuentaId: valor, bancoNuevo: null, cuentaDicha: true, cuotas: datos.esTarjeta(valor) ? (conCual && cuotas) || 1 : null });
  }
  else if (campo === 'bancoNuevo') _corregir({ bancoNuevo: valor });
  else if (campo === 'categoria') _corregir({ categoria: valor, ...datos.detalleDe(_actual()?.nombre, valor) });
  else if (campo === 'personaId') _corregir({ personaId: null });
  else _corregir({ [campo]: ['monto', 'cuotas'].includes(campo) ? Number(valor) : valor });
  _pintar({ decir: 'ya' });
  _enfocar(hoja);
}

/** El botón que sigue. Lo que falta por llenar va antes, y no es lo que sigue. */
const _botonDelPie = () => _el('anotar-pie').querySelector('.ini-boton') ?? _el('anotar-pie').querySelector('button');

/** El foco vuelve a la ficha que se tocó, que se acaba de pintar otra vez. */
const _enfocar = hoja => (_overlay().querySelector(`[data-hoja="${hoja}"]:not(.mini-hoja)`) ?? _botonDelPie())?.focus({ preventScroll: true });

/** Lo leído de un mensaje o de un archivo, como otra cosa: queda el valor, el nombre y la cuenta. */
function _leidoComo(tipo, a) {
  const nuevoFijo = tipo === 'fijos' && _e.leido?.nuevoFijo ? { ..._e.leido.nuevoFijo } : null;
  // Lo leído de una factura trae el día con el nombre de su campo.
  if (nuevoFijo) nuevoFijo.diaPago = nuevoFijo['dia-pago'] ?? undefined;
  const [otra] = entender({ texto: `${a.nombre} ${a.monto ?? ''}`, tipo, hoy: hoy(), cuentas: _cuentas() }).lista;
  return { ...otra, ...nuevoFijo, tipo, monto: a.monto, moneda: a.moneda, montoOriginal: a.montoOriginal, nombre: a.nombre, fecha: tipo === 'ingreso' || tipo === 'gasto' ? a.fecha : otra.fecha, cuentaId: a.cuentaId };
}

/** "¿Dónde va?": con una frase se vuelve a leer; de un mensaje o una foto queda el valor y el nombre. */
function _ponerTipo(tipo) {
  const a = _sinEstimado(_actual());
  Object.assign(_e, { cadaMes: '', antes: null, yaDijo: true });
  _e.uno = null;
  if (_e.base) {
    _e.base = _leidoComo(tipo, a);
    _e.corregido = [];
  } else {
    Object.assign(_e, { tipo, firme: true });
    const { monto, moneda, montoOriginal } = _e.corregido[0] ?? {};
    _e.corregido = monto || moneda ? [{ monto, ...(moneda ? { moneda, montoOriginal } : {}) }] : [];
  }
  // Se estaba pagando: el fijo nuevo queda pagado de una vez.
  if (tipo === 'fijos' && (a.tipo === 'pago-fijo' || _e.base)) _corregir({ yaPago: true });
  _pintar({ decir: 'ya', arriba: true });
}

/** "Listo" de una hoja con una casilla. */
function _ponerDato() {
  const campo = _mini()?.dataset.hoja;
  const texto = _el('anotar-dato').value;
  if (campo === 'nombre') { _poner('nombre', texto.trim()); return; }
  const valor = desdeMiles(texto);
  if (!(valor > 0)) { _el('anotar-dato').focus(); announce('Escribe un valor.', 'assertive'); return; }
  if (campo === 'saldo') {
    igualarSaldo(_cuentaALaVista(), valor);
    _cerrarHoja();
    _pintar({ decir: 'ya' });
    _enfocar('cuenta');
  } else _poner('monto', valor);
}

/** La cámara o los archivos. La primera vez, antes se dice a dónde va la foto. */
function _escogerArchivo(fuente) {
  if (!S.config.avisoFoto) { _abrirHoja('aviso'); _mini().dataset.fuente = fuente; return; }
  const entrada = _el(fuente === 'camara' ? 'anotar-camara' : 'anotar-archivo');
  entrada.value = '';
  entrada.click();
}

// ── GUARDAR ──────────────────────────────────────────────────────

/** Lo que el gasto lleva, con los nombres del formulario. */
function _datosDelGasto(a) {
  const compra = _e.leido?.propuesta?.compra ?? {};
  const negocio = compra.negocio ?? '';
  return {
    monto: a.monto, categoria: a.categoria ?? 'Otros', subcategoriaId: a.subcategoriaId ?? '', caracter: a.caracter ?? '', fecha: a.fecha,
    cuentaId: a.cuentaId ?? '', cuotas: a.cuotas ?? '', enMoneda: a.enMoneda,
    // ADR 263: si el nombre es el del negocio, no se repite como nota.
    nota: a.nombre === negocio ? '' : a.nombre,
    compraNegocio: negocio, compraHora: compra.hora, compraPagaste: compra.pagaste, compraFactura: compra.factura, compraNit: compra.nit,
  };
}

/** Lo que sale de una cuenta y no de una tarjeta. */
const _sale = a => (a.tipo === 'gasto' || a.tipo === 'pago-fijo' || (a.tipo === 'fijos' && a.yaPago)) && !datos.esTarjeta(a.cuentaId) && !a.enMoneda?.estimado && !datos.faltaLaTarjeta(a);

/**
 * Sin ningún lugar, lo que ya se pagó pregunta de dónde salió y después se guarda (ADR 364).
 * @returns {boolean} si se fue a preguntar
 */
function _pideLugar(lista, seguir = _guardar) {
  if (!sinLugar()) return false;
  const cuales = lista.map((a, i) => ({ a, i })).filter(({ a }) => _sale(a));
  const sale = cuales.reduce((t, { a }) => t + (a.tipo === 'pago-fijo' ? fijo.montoDelPago(a, _contexto()) : a.monto || 0), 0);
  if (!(sale > 0)) return false;
  const estado = _e;
  _cerrarHoja();
  cerrarModal(_overlay());
  pedirAlGuardar({
    que: cuales[0].a.tipo === 'gasto' ? 'gasto' : 'pago', sale, banco: cuales[0].a.bancoNuevo,
    alVolver: () => abrirAnotar({ estado }),
    alListo: (cuentaId) => {
      for (const { i } of cuales) estado.corregido[i] = { ...(estado.corregido[i] ?? {}), cuentaId, bancoNuevo: null, cuentaDicha: true };
      abrirAnotar({ estado });
      seguir();
    },
  });
  return true;
}

function _guardar() {
  const { lista } = _pensar();
  const a = lista[0];
  if (!a) return;
  if (lista.length > 1) { if (lista.some(x => !(x.monto > 0)) || !_pideLugar(lista)) _guardarVarios(lista); return; }
  // Un fijo nuevo en otra moneda se guarda sin sus pesos: se calculan cuando se sepa la tasa.
  const sinTasa = a.tipo === 'fijos' && a.enMoneda && !a.yaPago;
  if (!(_valorALaVista() > 0) && !sinTasa) {
    if (a.enMoneda?.buscando) { _e.quisoGuardar = true; announce(lineaDelCobro(a.enMoneda, nivelActual())); return; }
    (_el('anotar-monto') ?? _overlay().querySelector('[data-hoja="monto"]'))?.focus();
    announce('Escribe cuánto fue.', 'assertive');
    return;
  }
  if (_pideLugar(lista)) return;
  if (a.tipo === 'ingreso') _guardarIngreso(a);
  else if (a.tipo === 'pago-fijo') _guardarPago(a);
  else if (a.tipo === 'fijos') _guardarFijo(a);
  else _guardarGasto(a);
}

const _enTexto = (html) => { const x = document.createElement('template'); x.innerHTML = html; return x.content.textContent; };
/** Lo que necesita `lineasDeComoQueda()`: con el ojo cerrado, sin saldos. */
const _dichos = () => ({ hoyISO: hoy(), nivel: nivelActual(), plata: n => (montosOcultos() ? '$ ••••••' : f(n)) });
/** "Almuerzo, $22.000. En Nequi te quedan $320.500." */
const _loAnotado = (a, queda) => [`${a.nombre ? `${a.nombre}, ` : ''}${f(a.monto)}`, ...queda.map(_enTexto)];

function _guardarGasto(a) {
  if (datos.faltaLaTarjeta(a)) { _abrirHoja('cuenta'); announce(CON_CUAL_TARJETA, 'assertive'); return; }
  const adjuntoId = _e.adjunto ? guardarConElGasto(_e.adjunto) : null;
  const cambio = _e.cambio && _e.leido?.propuesta?.cambio ? { monto: _e.leido.propuesta.cambio, origenId: a.cuentaId, nota: `Cambio de ${a.nombre || 'una compra'}`, intro: 'Pasa el cambio a la cuenta donde quedó.' } : null;
  const queda = a.partes ? [] : lineasDeComoQueda({ tipo: 'gasto', monto: a.monto, cuentaId: a.cuentaId }, S, _dichos());
  const { ids: [id], deshacer, sugerir } = anotarGastos([{ datos: _datosDelGasto(a), adjuntoId, partes: a.partes }]);
  if (_e.cadaMes === 'no') noPreguntarMas(a.nombre);
  if (cambio) _irA('abrir-transferencia', cambio); else cerrarModal(_overlay());
  decirDondeQuedo({ parte: 'gast', deshacer, despues: sugerir, enAviso: Boolean(cambio), ver: { accion: 'gasto-detalle', id }, detalle: _loAnotado(a, queda) });
}

const _guardarFactura = () => (_e.adjunto ? guardarConElGasto(_e.adjunto) : null);

function _guardarPago(a) {
  // Sale lo que de verdad cobraron: con un estimado, se pregunta (ADR 280 D4).
  if (a.enMoneda?.estimado) { _abrirHoja('cobro', null, _hojaDelCobro({ texto: 'Ya lo pagué', alListo: () => _guardarPago(_actual()) })); return; }
  const r = fijo.guardarElPago(a, _contexto(), _guardarFactura);
  if (r.falta) { _abrirHoja(r.falta); return; }
  cerrarModal(_overlay());
  avisarPago(r, { desdeAnotar: true });
}

/** La factura llegó, pero se paga después: queda el valor. */
function _pagarDespues() {
  const r = fijo.guardarElValor(_actual(), _contexto());
  cerrarModal(_overlay());
  mostrarToast({ titulo: `Guardaste el valor de ${conArticulo(nombreDelFijo(fijoPorId(r.id)))}`, detalle: 'Cuando lo pagues, márcalo con un toque.', accion: { texto: 'Deshacer', alTocar: r.deshacer } });
}

function _guardarFijo(a) {
  const r = fijo.guardarElNuevo(a, _contexto(), _guardarFactura);
  if (r.falta) { _abrirHoja(r.falta); return; }
  if (_e.cadaMes) { S.config.fijoExplicado = true; save(); }
  cerrarModal(_overlay());
  mostrarToast({ titulo: r.titulo, detalle: r.detalle, accion: { texto: 'Deshacer', alTocar: r.deshacer } });
}

/** El fijo que se tocó. Sin nada escrito, queda en la caja para completarlo. */
function _elegirFijo(id) {
  _cerrarHoja();
  if (_reparto()) { _ponerReparto(alElegirFijo(_e.reparto, id)); return; }
  if (!_e.texto.trim() && !_e.base) _e.texto = `Ya pagué ${conArticulo(nombreDelFijo(fijoPorId(id)))}`;
  if (_e.base) _e.base.tipo = 'pago-fijo'; else _e.tipo = 'pago-fijo';
  _corregir({ fijoId: id, siguiente: false });
  _pintar({ decir: 'ya', arriba: true });
  _el('anotar-pie').querySelector('.ini-boton--dinero')?.focus({ preventScroll: true });
}

/** El reparto como quedó, con el foco en lo que se tocó. */
function _ponerReparto(r, foco = '') {
  _e.reparto = r;
  _pintar({ decir: 'ya' });
  (foco && _overlay().querySelector(`#anotar-form ${foco}`) || _botonDelPie() || _el('anotar-titulo'))?.focus({ preventScroll: true });
}

/** Una compra a cuotas con tarjeta: el gasto entero, en la tarjeta (ADR 051). */
function _compraConTarjeta() {
  const a = _sinEstimado(_actual());
  const [tarjeta] = tarjetasConCupo();
  if (!tarjeta) { _irA('comp-nueva-deuda-con-datos', { tipo: 'deuda-entidad', nombre: a.nombre, categoria: 'Tarjeta de crédito', saldo: (a.monto ?? 0) * a.cuotas, cuota: a.monto, cuotas: a.cuotas }); return; }
  _ponerTipo('gasto');
  _corregir({ nombre: a.nombre, monto: a.monto ? a.monto * a.cuotas : null, cuentaId: TARJETA_PREFIJO + tarjeta.id, cuotas: a.cuotas, cuentaDicha: true });
  _pintar({ decir: 'ya', arriba: true });
}

function _guardarVarios(lista) {
  const sinValor = lista.findIndex(a => !(a.monto > 0));
  if (sinValor >= 0) {
    _overlay().querySelector(`[data-action="anotar-abrir-uno"][data-n="${sinValor}"]`)?.focus();
    announce(`Falta cuánto fue ${lista[sinValor].nombre} en pesos.`, 'assertive');
    return;
  }
  const sinTarjeta = lista.findIndex(datos.faltaLaTarjeta);
  if (sinTarjeta >= 0) {
    _overlay().querySelector(`[data-action="anotar-abrir-uno"][data-n="${sinTarjeta}"]`)?.click();
    announce(CON_CUAL_TARJETA, 'assertive');
    return;
  }
  const falta = datos.noAlcanzaParaVarios(lista, _cuentas());
  if (falta) { announce(`En ${falta.cuenta.nombre} no alcanza para todos.`, 'assertive'); return; }
  const { deshacer } = anotarGastos(lista.map(a => ({ datos: _datosDelGasto(a) })));
  cerrarModal(_overlay());
  decirDondeQuedo({ parte: 'gast', titulo: 'Quedaron en Día a día', deshacer, detalle: `${lista.length} gastos, ${f(lista.reduce((s, a) => s + a.monto, 0))}.` });
}

function _guardarIngreso(a) {
  const quien = _deuda(a);
  if (quien) {
    if (!a.cuentaId) { _abrirHoja('cuenta'); return; }
    const { deshacer } = anotarPagoPersonal({ id: quien.id, monto: a.monto, cuentaId: a.cuentaId, fecha: a.fecha });
    cerrarModal(_overlay());
    mostrarToast({ titulo: `${quien.persona} te pagó ${f(a.monto)}`, detalle: 'Quedó en Me deben.', accion: { texto: 'Deshacer', alTocar: deshacer } });
    return;
  }
  if (!a.bancoNuevo && !a.cuentaId) { _abrirHoja(_cuentas().length ? 'cuenta' : 'bancos'); return; }
  const { frecuencia, fijo } = _repite(a);
  const queda = lineasDeComoQueda({ tipo: 'ingreso', monto: a.monto, cuentaId: a.bancoNuevo ? null : a.cuentaId, bancoNuevo: a.bancoNuevo }, S, _dichos());
  const { id, deshacer } = anotarIngreso(
    { monto: a.monto, descripcion: a.nombre || 'Ingreso', categoria: a.categoria ?? '', fecha: a.fecha, cuentaId: a.cuentaId ?? '' },
    {
      fijoId: frecuencia ? fijo?.id ?? null : null,
      repite: frecuencia && !fijo ? { frecuencia, diaPago: a.diaPago ?? (frecuencia === 'Quincenal' ? 15 : Number(a.fecha.slice(8))) } : null,
      cuentaNueva: a.bancoNuevo ? normalizarCuenta({ banco: a.bancoNuevo, nombre: a.bancoNuevo, tipo: bancoClase(a.bancoNuevo) === 'banco' ? 'Ahorros' : '', saldo: 0 }) : null,
    },
  );
  cerrarModal(_overlay());
  decirDondeQuedo({ parte: 'movimientos', deshacer, ver: { accion: 'ingreso-detalle', id }, detalle: _loAnotado(a, queda) });
}

function _guardarExtracto() {
  const { extracto, marcados, cuentaId, mod } = _e.extracto;
  if (!marcados.size) return;
  if (_cuentas().length && !cuentaId) { _abrirHoja('cuenta'); return; }
  cerrarModal(_overlay());
  anotarDelExtracto(mod, extracto.movimientos.filter(m => marcados.has(m.n)), cuentaId);
}

/** Lo que se repite: un toque y queda lleno. */
function _seguido(id) {
  const g = (S.gastos ?? []).find(x => x.id === id);
  if (g) {
    const cuentaId = g.consumoTC ? TARJETA_PREFIJO + g.compromisoId : g.cuentaId;
    _e.base = {
      tipo: 'gasto', monto: Number(g.monto), nombre: datos.nombreDelGasto(g), fecha: hoy(), categoria: g.categoria, subcategoriaId: g.subcategoriaId, caracter: g.caracter, cuotas: g.cuotas,
      cuentaId: _cuentas().some(c => c.id === cuentaId) || tarjetasConCupo().some(t => TARJETA_PREFIJO + t.id === cuentaId) ? cuentaId : datos.cuentaDeSiempre(_cuentas(), S.gastos, g.categoria),
    };
  } else {
    const i = (S.ingresosPuntuales ?? []).find(x => x.id === id);
    if (!i) return;
    _e.base = { tipo: 'ingreso', monto: Number(i.monto), nombre: i.descripcion, categoria: i.categoria, fecha: hoy(), cuentaId: _cuentas().some(c => c.id === i.cuentaId) ? i.cuentaId : null };
  }
  // Se ve como si lo hubiera escrito: la caja sigue ahí para cambiarlo.
  const { base } = _e;
  _e.texto = `${base.nombre} ${f(base.monto)}`;
  _e.corregido = [base];
  _e.base = null;
  _pintar({ decir: 'ya', arriba: true });
  _el('anotar-pie').querySelector('.ini-boton--dinero')?.focus({ preventScroll: true });
}

function _quitarFoto() {
  _cerrarHoja();
  const antes = { adjunto: _e.adjunto, foto: _foto };
  _e.adjunto = null;
  _foto = '';
  if (_e.leido) { _e.base = _sinEstimado(_actual()); _e.leido = null; _e.corregido = []; }
  _pintar();
  _enfocar('archivo');
  mostrarToast({ titulo: 'Quitaste la factura', detalle: `El ${_deUnFijo() ? 'pago' : 'gasto'} sigue igual.`, accion: { texto: 'Deshacer', alTocar: () => { _e.adjunto = antes.adjunto; _pintar(); } } });
}

// ── CONECTAR ─────────────────────────────────────────────────────

let _listo = false;

function _registrar() {
  if (_listo) return;
  _listo = true;
  registrarMano();
  const acciones = {
    'anotar-hablar': _hablar,
    'anotar-empezar': _empezarAOir,
    'anotar-atras': _dejarDeHablar,
    'anotar-listo': () => _escucha?.terminar(),
    'anotar-escribir': _escribir,
    'anotar-cerrar': () => cerrarModal(_overlay()),
    'anotar-borrar': _borrar,
    'anotar-pegar': _pegar,
    'anotar-ver-mensaje': () => { _e.mensaje.completo = !_e.mensaje.completo; _pintar(); _overlay().querySelector('[data-action="anotar-ver-mensaje"]')?.focus(); },
    'anotar-seguido': el => _seguido(el.dataset.id),
    'anotar-cual': el => _elegirFijo(el.dataset.id),
    'anotar-pagar-despues': _pagarDespues,
    'anotar-compra-tarjeta': _compraConTarjeta,
    'anotar-cuando': (el) => {
      const { campo, valor } = el.dataset;
      _cuando[campo] = campo === 'dia' || campo === 'semana' ? Number(valor) : valor;
      _mini().querySelector('.mini-hoja__cuerpo').innerHTML = _htmlCuando();
      _mini().querySelector(`[data-campo="${campo}"][data-valor="${valor}"]`)?.focus({ preventScroll: true });
    },
    'anotar-cuando-listo': _ponerCuando,
    'anotar-otra-cosa': () => _aMano(),
    'anotar-no-es': _noEsEso,
    'mano-seguir-borrador': () => _aMano({ borrador: true }),
    'mano-quitar-borrador': () => { olvidarBorrador(); _pintar(); _el('anotar-titulo').focus({ preventScroll: true }); announce('Descartaste lo que llevabas.'); },
    'anotar-hoja': el => _abrirHoja(el.dataset.hoja, el),
    'anotar-bancos': () => _abrirHoja('bancos'),
    'anotar-agregar-cuenta': _agregarCuenta,
    'anotar-agregar-tarjeta': _agregarTarjeta,
    'anotar-poner': el => _poner(el.dataset.campo, el.dataset.valor),
    'anotar-dato': _ponerDato,
    'anotar-completar': (el) => {
      const a = _actual();
      const { falta } = datos.problemaDelGasto(a, { cuentas: _cuentas(), gastos: [] });
      _corregir({ partes: [{ cuentaId: a.cuentaId, monto: a.monto - falta }, { cuentaId: el.dataset.id, monto: falta }] });
      _pintar({ decir: 'ya' });
      _enfocar('');
    },
    'anotar-cada-mes': el => _ponerCadaMes(el.dataset.valor),
    'anotar-otro': () => { _e.repetidoVisto = true; _guardar(); },
    'anotar-abrir-uno': (el) => { _e.uno = Number(el.dataset.n); _pintar({ decir: 'ya', arriba: true }); _enfocar('monto'); },
    'anotar-cerrar-uno': () => { const n = _e.uno; _e.uno = null; _pintar(); _overlay().querySelector(`[data-n="${n}"]`)?.focus(); },
    'anotar-guardar': _guardar,
    'anotar-formulario': _alFormulario,
    'anotar-ir': el => _irA('ir-a-seccion', { target: el.dataset.lugar }),
    'anotar-archivo': el => _escogerArchivo(el.dataset.fuente),
    'anotar-aviso-visto': () => {
      const { fuente } = _mini().dataset;
      S.config.avisoFoto = hoy();
      save();
      if (fuente) { _cerrarHoja(); _escogerArchivo(fuente); } else _abrirHoja('archivo');
    },
    'anotar-sin-foto': () => { _cerrarHoja(); _caja().focus(); },
    'anotar-quitar-foto': _quitarFoto,
    'anotar-documentos': () => _irA('escanear-documentos'),
    'anotar-extracto': _guardarExtracto,
    ...accionesDelReparto({
      reparto: _reparto, poner: _ponerReparto, contexto: _contexto, anotacion: _actual, cerrarHoja: _cerrarHoja, factura: _guardarFactura,
      hoja: (contenido, origen) => _abrirHoja('reparto', origen, contenido), elegirCuenta: () => _abrirHoja('cuenta'), pedirLugar: seguir => _pideLugar([_actual()], seguir), cerrar: () => cerrarModal(_overlay()),
    }),
  };
  for (const [nombre, fn] of Object.entries(acciones)) registrarAccion(nombre, fn);

  const overlay = _overlay();
  _caja().maxLength = MAX_DICTADO;
  _caja().addEventListener('input', () => {
    const texto = _caja().value;
    if (pareceMensaje(texto)) { _leerMensaje(texto); return; }
    const vacio = !texto.trim();
    Object.assign(_e, { texto, deVoz: false, modo: '', fallo: '', repetidoVisto: false });
    if (_e.cadaMes) _olvidarCadaMes();
    if (vacio) _e.corregido = [];
    _pintarCaja();
    clearTimeout(_pintarLuego);
    _pintarLuego = setTimeout(() => { _pintar({ decir: 'luego' }); if (vacio) delete overlay.dataset.cambios; }, ESPERA_PINTAR);
  });
  overlay.addEventListener('input', (e) => {
    if (e.target.id !== 'anotar-monto') return;
    _corregir({ monto: desdeMiles(e.target.value) });
    _pintarCuentas();
  });
  overlay.addEventListener('change', (e) => {
    const campo = e.target;
    if (campo.id === 'anotar-camara' || campo.id === 'anotar-archivo') { _cerrarHoja(); _llegaArchivo(campo.files?.[0]); }
    // El valor quedó escrito: pasa a verse grande, como los demás. Espera un
    // momento, porque salir del campo suele ser tocar otro botón: si se
    // repinta ya, ese botón desaparece antes de recibir el toque.
    if (campo.id === 'anotar-monto' && _actual()?.monto > 0) {
      clearTimeout(_pintarLuego);
      _pintarLuego = setTimeout(_pintar, ESPERA_TOQUE);
    }
    if (campo.id === 'anotar-cambio') _e.cambio = campo.checked;
    if (campo.id === 'anotar-ya-pago') { _corregir({ yaPago: campo.checked }); _pintar(); _el('anotar-ya-pago')?.focus({ preventScroll: true }); }
    if (campo.dataset.anotarMov) {
      const n = Number(campo.dataset.anotarMov);
      if (campo.checked) _e.extracto.marcados.add(n); else _e.extracto.marcados.delete(n);
      _pintar();
      overlay.querySelector(`[data-anotar-mov="${n}"]`)?.focus({ preventScroll: true });
    }
  });
  overlay.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && e.target.id === 'anotar-dato') { e.preventDefault(); _ponerDato(); }
    if (e.key === 'Enter' && ['reparto-monto', 'reparto-nombre'].includes(e.target.id)) { e.preventDefault(); _mini().querySelector('[data-action="reparto-dato"]').click(); }
  });
  _el('anotar-form').addEventListener('submit', e => e.preventDefault());
  new MutationObserver(() => { if (!overlay.hasAttribute('data-open')) _soltar(); }).observe(overlay, { attributes: true, attributeFilter: ['data-open'] });
}
