/**
 * documentos/index.js - la hoja "Escanear un recibo" (ADR 228).
 *
 * Se abre desde la hoja Registrar (`data-action="escanear-abrir"`). Pinta los
 * estados de `view.js` y llama al motor, que se importa con `import()` la
 * primera vez: abrir Finko no carga nada del lector.
 *
 * No importa ningún dominio (regla 10 del ADN): lo que se haga con lo leído
 * (registrar un gasto, abonar a una deuda, pagar un gasto fijo) sale por
 * `registrar-abrir` con `data-*`. El gasto y el abono se confirman en su
 * formulario; el pago del fijo, en "Pago de X" de esta hoja (LEC.4c).
 *
 * Un mensaje del banco (ADR 231) entra por la misma hoja: "Pegar un mensaje
 * del banco" (`mensaje-abrir` desde Registrar, `escanear-pegar` desde aquí) o
 * compartido desde otra app (`abrirMensajeCompartido`). Lo lee
 * `mensajes.js` y su resultado lleva a los mismos destinos, más el ingreso.
 */

import { registrarAccion } from '../../ui/actions.js';
import { abrirModal } from '../../ui/modales.js';
import { announce } from '../../infra/a11y.js';
import { f, hoy } from '../../infra/utils.js';
import { desdeMiles } from '../../infra/miles.js';
import { S } from '../../core/state.js';
import { destinosAbono, destinosPagoFijo } from '../../ui/registrar.js';
import {
  htmlInicioEscaner, htmlLeyendo, htmlResultado, htmlElegirDeuda, htmlElegirFijo, htmlRevisarFijo, fechaDelPagoFijo,
  htmlErrorEscaner, textoDeProgreso, porcentajeDeProgreso, htmlPegarMensaje, htmlResultadoMensaje,
} from './view.js';

/** @type {AbortController|null} */
let _controlador = null;
/** El turno de lectura vigente: una lectura vieja que termina tarde no pinta. */
let _turno = 0;
/** @type {Promise<typeof import('./motor.js')>|null} */
let _motor = null;
/** @type {Promise<typeof import('./logic.js')>|null} */
let _logica = null;
/** @type {Promise<typeof import('./mensajes.js')>|null} */
let _mensajes = null;
/** La última lectura con su interpretación y su propuesta (LEC.4b). */
let _ultimo = null;

const _overlay = () => document.getElementById('modal-escaner');
const _cuerpo = () => document.getElementById('modal-escaner-body');

function _cargarMotor() {
  _motor ??= import('./motor.js');
  _motor.catch(() => { _motor = null; });
  return _motor;
}

function _cargarLogica() {
  _logica ??= import('./logic.js');
  _logica.catch(() => { _logica = null; });
  return _logica;
}

function _cargarMensajes() {
  _mensajes ??= import('./mensajes.js');
  _mensajes.catch(() => { _mensajes = null; });
  return _mensajes;
}

function _cancelar() {
  _turno++;
  _controlador?.abort();
  _controlador = null;
  _ultimo = null;
}

/** El mes en curso, 'YYYY-MM': el del pago de un fijo desde un recibo. */
const _mes = () => hoy().slice(0, 7);

/** LEC.4c: los fijos con algo por pagar este mes. */
const _fijos = () => destinosPagoFijo(S.compromisos, S.gastos, _mes());

/** El resultado a la vista, para volver a él desde "¿A qué deuda abonas?". */
function _pintarResultado() {
  if (!_ultimo) return;
  const cuantos = { deudas: destinosAbono(S.compromisos).length, fijos: _fijos().length };
  if (_ultimo.lectura?.fuente === 'mensaje') {
    _pintar(htmlResultadoMensaje({ ..._ultimo, texto: _ultimo.lectura.texto, ...cuantos }));
    return;
  }
  _pintar(htmlResultado({ ..._ultimo, ...cuantos }));
}

/** LEC.4c: los fijos por pagar, para pagar uno con lo que dice el recibo. */
function _elegirFijo() {
  const fijos = _fijos();
  if (!_ultimo?.propuesta || !fijos.length) return;
  _pintar(htmlElegirFijo({ propuesta: _ultimo.propuesta, fijos }));
}

/** LEC.4c: "Pago de X", con el valor del recibo para revisar antes de pagar. */
function _revisarFijo(el) {
  const fijo = _fijos().find(x => x.id === el?.dataset?.id);
  if (!_ultimo?.propuesta || !fijo) return;
  _pintar(htmlRevisarFijo({ propuesta: _ultimo.propuesta, fijo, mes: _mes(), fecha: fechaDelPagoFijo(_ultimo.propuesta, hoy()) }));
}

/** Corregir el valor del pago lleva la cifra al botón "Pagar". */
function _alCorregirValor(campo) {
  const boton = _cuerpo()?.querySelector('[data-escaner-pagar]');
  if (!boton) return;
  const valor = desdeMiles(campo.value) ?? 0;
  boton.dataset.monto = String(valor);
  boton.disabled = !(valor > 0);
  const texto = boton.querySelector('[data-escaner-pagar-texto]');
  if (texto) texto.textContent = valor > 0 ? `Pagar ${f(valor)}` : 'Escribe cuánto pagaste';
}

/** LEC.4b: las deudas con saldo, para abonarles lo que dice el recibo. */
function _elegirDeuda() {
  const deudas = destinosAbono(S.compromisos);
  if (!_ultimo?.propuesta || !deudas.length) return;
  _pintar(htmlElegirDeuda({ propuesta: _ultimo.propuesta, deudas }));
}

function _pintar(html, { foco = true } = {}) {
  const cuerpo = _cuerpo();
  if (!cuerpo) return;
  cuerpo.innerHTML = html;
  if (foco) cuerpo.querySelector('.btn, summary, [tabindex="0"]')?.focus();
}

async function _pintarInicio({ foco = true } = {}) {
  _pintar(htmlInicioEscaner({ descargado: true }), { foco });
  // El aviso de la primera descarga solo si de verdad falta: se pregunta al
  // caché sin frenar la apertura de la hoja.
  try {
    const motor = await _cargarMotor();
    if (!(await motor.lectorDescargado())) {
      const cuerpo = _cuerpo();
      if (cuerpo?.querySelector('[data-escaner-estado="inicio"]') && !cuerpo.querySelector('[data-escaner-primera-vez]')) {
        _pintar(htmlInicioEscaner({ descargado: false }), { foco: false });
      }
    }
  } catch {
    // Sin el motor el aviso no importa: al leer, el error lo dirá.
  }
}

/** El título de la hoja: un recibo o un mensaje del banco. */
function _titulo(texto) {
  const titulo = document.getElementById('modal-escaner-title');
  if (titulo) titulo.textContent = texto;
}

function _abrir() {
  const overlay = _overlay();
  if (!overlay) return;
  _cancelar();
  _titulo('Escanear un recibo');
  _pintarInicio({ foco: false });
  abrirModal(overlay);
}

// ── MENSAJES DEL BANCO (ADR 231) ─────────────────────────────────

const _puedeLeerCopiado = () => typeof navigator !== 'undefined' && typeof navigator.clipboard?.readText === 'function';

/** Estado "pegar", con el recuadro listo para recibir el mensaje. */
function _pintarPegar({ texto = '', aviso = '', foco = true } = {}) {
  _cancelar();
  _titulo('Un mensaje del banco');
  _pintar(htmlPegarMensaje({ texto, aviso, portapapeles: _puedeLeerCopiado() }), { foco: false });
  if (foco) _cuerpo()?.querySelector('#escaner-mensaje')?.focus();
}

/** "Pegar un mensaje del banco" desde Registrar: la hoja abre en "pegar". */
function _abrirMensaje() {
  const overlay = _overlay();
  if (!overlay) return;
  _pintarPegar({ foco: false });
  abrirModal(overlay);
}

/** "Pegar lo que copiaste": el portapapeles al recuadro. El sistema puede pedir permiso. */
async function _pegarCopiado() {
  const recuadro = _cuerpo()?.querySelector('#escaner-mensaje');
  if (!recuadro) return;
  try {
    const texto = await navigator.clipboard.readText();
    if (!texto?.trim()) {
      _pintarPegar({ aviso: 'No hay nada copiado. Copia el mensaje del banco y vuelve a intentarlo.' });
      return;
    }
    await _leerTexto(texto);
  } catch {
    _pintarPegar({ texto: recuadro.value, aviso: 'Tu teléfono no dejó pegar desde aquí. Mantén presionado el recuadro y elige "Pegar".' });
  }
}

/**
 * Lee un mensaje del banco y pinta lo que dice. Nada se guarda aquí: cada
 * destino se confirma en su formulario.
 * @param {string} texto
 */
async function _leerTexto(texto) {
  const limpio = String(texto ?? '').trim();
  if (!limpio) {
    _pintarPegar({ aviso: 'Pega el mensaje del banco en el recuadro.' });
    return;
  }
  _cancelar();
  const turno = _turno;
  _titulo('Un mensaje del banco');
  try {
    const [logica, mensajes] = await Promise.all([_cargarLogica(), _cargarMensajes()]);
    if (turno !== _turno) return;
    const interpretacion = mensajes.interpretarMensaje({ texto: limpio, hoy: hoy() });
    const entra = interpretacion.sentido === 'entra';
    const propuesta = entra ? null : logica.propuestaDeGasto(interpretacion, hoy());
    if (propuesta && !propuesta.categoria) propuesta.categoria = mensajes.categoriaDelComercio(propuesta.nota, S.gastos);
    const ingreso = entra ? mensajes.propuestaDeIngreso(interpretacion, hoy()) : null;
    const repetido = mensajes.gastoYaAnotado(propuesta, S.gastos, hoy());
    _ultimo = { lectura: { fuente: 'mensaje', texto: limpio }, interpretacion, propuesta, ingreso, repetido };
    _pintarResultado();
    announce(interpretacion.total && interpretacion.aviso !== 'rechazado'
      ? `Listo. Finko encontró ${f(interpretacion.total.valor)}.`
      : 'Finko no encontró un pago en este mensaje.');
  } catch {
    if (turno !== _turno) return;
    _pintar(htmlErrorEscaner('motor'));
  }
}

/**
 * Abre la hoja con un mensaje que llegó desde "Compartir" de otra app (ADR
 * 231 D3), por la acción `mensaje-compartido` que dispara
 * `ui/accion-arranque.js` cuando la app arranca con uno.
 * @param {string} texto
 */
export function abrirMensajeCompartido(texto) {
  const overlay = _overlay();
  if (!overlay) return;
  abrirModal(overlay);
  _leerTexto(texto);
}

function _elegir(el) {
  const fuente = el?.dataset?.fuente === 'camara' ? 'camara' : 'archivo';
  const input = document.getElementById(`escaner-input-${fuente}`);
  if (!input) return;
  input.value = '';
  input.click();
}

/** Lleva la barra y la frase al avance que manda el motor. */
function _pintarProgreso(p) {
  const cuerpo = _cuerpo();
  if (!cuerpo?.querySelector('[data-escaner-estado="leyendo"]')) return;
  if (p?.vista && !cuerpo.querySelector('.escaner__vista')) {
    cuerpo.querySelector('.escaner__tino')?.insertAdjacentHTML('afterend', '<img class="escaner__vista" alt="Vista previa del documento">');
    cuerpo.querySelector('.escaner__tino')?.remove();
    const img = cuerpo.querySelector('.escaner__vista');
    if (img) img.src = p.vista;
  }
  const pct = porcentajeDeProgreso(p);
  const barra = cuerpo.querySelector('[data-escaner-barra]');
  if (barra) barra.style.width = `${pct}%`;
  cuerpo.querySelector('[role="progressbar"]')?.setAttribute('aria-valuenow', String(pct));
  const cifra = cuerpo.querySelector('[data-escaner-pct]');
  if (cifra) cifra.textContent = p?.etapa === 'leyendo' ? `${pct} %` : '';
  // La región viva cambia solo con la etapa: se oye una vez, no cada punto.
  const frase = cuerpo.querySelector('[data-escaner-frase]');
  const texto = textoDeProgreso(p);
  if (frase && frase.textContent !== texto) frase.textContent = texto;
}

async function _leer(archivo) {
  if (!archivo) return;
  _cancelar();
  const turno = _turno;
  _controlador = new AbortController();
  const senal = _controlador.signal;
  _pintar(htmlLeyendo({}));
  try {
    const [motor, logica] = await Promise.all([_cargarMotor(), _cargarLogica()]);
    const lectura = await motor.leerDocumento(archivo, {
      senal,
      alProgreso: p => { if (turno === _turno) _pintarProgreso(p); },
    });
    if (turno !== _turno) return;
    const interpretacion = logica.interpretarDocumento({ texto: lectura.texto, qr: lectura.qr, fuente: lectura.fuente, hoy: hoy() });
    const propuesta = logica.propuestaDeGasto(interpretacion, hoy());
    _ultimo = { lectura, interpretacion, propuesta };
    _pintarResultado();
    announce(interpretacion.total
      ? `Listo. Finko encontró un total de ${f(interpretacion.total.valor)}.`
      : 'Listo: Finko terminó de leer el documento.');
  } catch (e) {
    if (turno !== _turno) return;
    const codigo = e?.codigo ?? 'motor';
    if (codigo === 'cancelado') {
      _pintarInicio();
      return;
    }
    _pintar(htmlErrorEscaner(codigo));
    announce('No se pudo leer el documento.');
  } finally {
    if (turno === _turno) _controlador = null;
  }
}

/**
 * Conecta la hoja. La llama `ui/bootstrap.js` una vez.
 */
export function initDocumentos() {
  registrarAccion('escanear-abrir', _abrir);
  registrarAccion('escanear-elegir', _elegir);
  registrarAccion('escanear-otra-vez', () => { _cancelar(); _pintarInicio(); });
  registrarAccion('escanear-cancelar', () => { _cancelar(); _pintarInicio(); });
  registrarAccion('escanear-elegir-deuda', _elegirDeuda);
  registrarAccion('escanear-volver', _pintarResultado);
  registrarAccion('escanear-elegir-fijo', _elegirFijo);
  registrarAccion('escanear-revisar-fijo', _revisarFijo);
  registrarAccion('mensaje-abrir', _abrirMensaje);
  // ADR 231 D3: "Compartir" de otra app; la dispara ui/accion-arranque.js.
  registrarAccion('mensaje-compartido', el => abrirMensajeCompartido(el?.dataset?.texto ?? ''));
  registrarAccion('escanear-pegar', () => _pintarPegar());
  registrarAccion('escanear-pegar-copiado', _pegarCopiado);

  const overlay = _overlay();
  if (!overlay) return;
  overlay.addEventListener('change', (e) => {
    const input = e.target;
    if (input?.matches?.('input[type="file"][data-escaner-input]')) _leer(input.files?.[0] ?? null);
  });
  overlay.addEventListener('submit', (e) => {
    const form = e.target;
    if (!form?.matches?.('[data-escaner-form-mensaje]')) return;
    e.preventDefault();
    _leerTexto(form.querySelector('#escaner-mensaje')?.value ?? '');
  });
  overlay.addEventListener('input', (e) => {
    if (e.target?.matches?.('[data-escaner-monto-fijo]')) _alCorregirValor(e.target);
  });
  // Cerrar la hoja (la ✕, deslizar, Escape o el atrás) suelta la lectura en
  // curso: no se sigue gastando batería en algo que ya nadie mira.
  new MutationObserver(() => {
    if (overlay.getAttribute('aria-hidden') === 'true') _cancelar();
  }).observe(overlay, { attributes: true, attributeFilter: ['aria-hidden'] });
}
