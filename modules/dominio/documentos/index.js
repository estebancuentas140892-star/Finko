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
 * Guardar el documento y "Tus documentos" (LEC.5a) usan el almacén del
 * teléfono (`infra/adjuntos.js`): nada sale del teléfono. Al registrar desde
 * el recibo (LEC.5b, ADR 232 D6), el botón lleva `data-adjunto-id` y el
 * documento se guarda mientras el formulario abre; cuando el gasto queda
 * guardado con ese id, el documento se une a él.
 *
 * LEC.7: si el recibo trae cambio y la persona marca que quedó en otra
 * cuenta, al guardar el gasto se abre "Transferir entre cuentas" con el
 * cambio y la cuenta del gasto como origen (`abrir-transferencia` por
 * `registrar-abrir`, sin importar `tesoreria/`). La persona elige adónde y
 * confirma; si cancela el gasto, no se ofrece nada.
 *
 * Un mensaje del banco (ADR 231) entra por la misma hoja: "Pegar un mensaje
 * del banco" (`mensaje-abrir` desde Registrar, `escanear-pegar` desde aquí) o
 * compartido desde otra app (`abrirMensajeCompartido`). Lo lee
 * `mensajes.js` y su resultado lleva a los mismos destinos, más el ingreso.
 */

import { registrarAccion } from '../../ui/actions.js';
import { abrirModal, cerrarModal } from '../../ui/modales.js';
import { announce } from '../../infra/a11y.js';
import { f, hoy } from '../../infra/utils.js';
import { desdeMiles } from '../../infra/miles.js';
import { S, EventBus } from '../../core/state.js';
import { TARJETA_PREFIJO } from '../../core/constants.js';
import { marcaPorId, resolverMarca } from '../../infra/marcas.js';
import { genId, guardar, eliminar } from '../../infra/crud.js';
import { mostrarToast } from '../../ui/toast.js';
import { copiarTexto } from '../../infra/portapapeles.js';
import { destinosAbono, destinosPagoFijo } from '../../ui/registrar.js';
import { confirmar } from '../../ui/confirm.js';
import { guardarAdjunto, listarAdjuntos, leerAdjunto, borrarAdjunto, vincularAdjunto, fichasSueltas } from '../../infra/adjuntos.js';
import {
  htmlInicioEscaner, htmlAntesDeElegir, htmlLeyendo, htmlResultado, htmlElegirDeuda, htmlElegirFijo, htmlRevisarFijo, fechaDelPagoFijo,
  cambiaCadaMes, textoDelValorFijo,
  htmlErrorEscaner, textoDeProgreso, porcentajeDeProgreso, htmlPegarMensaje, htmlResultadoMensaje,
  htmlDictar, htmlResultadoDictado, htmlFranjaDicho, DICTAR_SEGUN, htmlAntesDeDictar, PREGUNTA_ANTES,
  htmlBotonDocumentos, htmlAvisoGuardar, htmlGuardado, htmlDocumentos, htmlDocumento, datosParaGuardar, nombreDelDocumento,
  htmlDocumentoAusente, MENSAJES_GUARDAR, htmlExtracto, textoAgregarExtracto,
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
/** La última lectura con su interpretación, su propuesta y el archivo (LEC.4b, LEC.5a). */
let _ultimo = null;
/** Cuántos documentos hay guardados: lo último que dijo la base (LEC.5a). */
let _guardados = 0;
/** Cada vez que la persona va a otro estado: una carga vieja no pinta encima. */
let _paso = 0;
/** El blob: del enlace "Descargar" a la vista; se suelta al salir de ahí. */
let _descarga = null;
/**
 * LEC.5b: los documentos guardados al registrar que esperan su gasto. Cada
 * uno con la promesa de su guardado (true si quedó en el teléfono).
 * @type {Map<string, Promise<boolean>>}
 */
const _pendientes = new Map();
/**
 * LEC.7: el cambio que espera su gasto. `antes` son los gastos que ya había al
 * tocar "Registrar como gasto": el nuevo es el que no está ahí.
 * @type {{ monto: number, nota: string, antes: Set<string> }|null}
 */
let _cambio = null;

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

/** @type {Promise<typeof import('./dictado.js')>|null} */
let _dictado = null;

function _cargarDictado() {
  _dictado ??= import('./dictado.js');
  _dictado.catch(() => { _dictado = null; });
  return _dictado;
}

/** @type {Promise<typeof import('./apartado.js')>|null} */
let _apartado = null;
/** El módulo de apartados ya cargado: lo usa la hoja al cambiar de apartado. */
let _apartadoListo = null;

function _cargarApartado() {
  _apartado ??= import('./apartado.js').then((m) => { _apartadoListo = m; return m; });
  _apartado.catch(() => { _apartado = null; });
  return _apartado;
}

/** @type {Promise<typeof import('./extracto.js')>|null} */
let _extractoMod = null;
/**
 * El extracto del banco abierto (ADR 264): lo leído, lo que ya está en Finko,
 * lo marcado y la cuenta elegida.
 * @type {{ extracto: import('./extracto.js').Extracto, ya: Set<number>, marcados: Set<number>, cuentaId: string|null, mod: typeof import('./extracto.js') }|null}
 */
let _extracto = null;

function _cargarExtracto() {
  _extractoMod ??= import('./extracto.js');
  _extractoMod.catch(() => { _extractoMod = null; });
  return _extractoMod;
}

function _cargarMensajes() {
  _mensajes ??= import('./mensajes.js');
  _mensajes.catch(() => { _mensajes = null; });
  return _mensajes;
}

function _cancelar() {
  _soltarMicrofono();
  _turno++;
  _paso++;
  _controlador?.abort();
  _controlador = null;
  _ultimo = null;
  _extracto = null;
  _soltarDescarga();
}

function _soltarDescarga() {
  if (_descarga) URL.revokeObjectURL(_descarga);
  _descarga = null;
}

/** El mes en curso, 'YYYY-MM': el del pago de un fijo desde un recibo. */
const _mes = () => hoy().slice(0, 7);

/** LEC.7: cuántas cuentas activas hay (con una sola, el cambio no tiene adónde ir). */
const _cuentasActivas = () => (S.cuentas ?? []).filter(c => c.activa !== false).length;

/**
 * LEC.4c: los fijos con algo por pagar este mes. DIC.3: con la empresa que
 * cobra (la elegida en "¿Cuál plataforma?" o la de su nombre), para
 * reconocerlo cuando se dice "la de Claro" o se escanea su cuenta.
 */
const _fijos = () => destinosPagoFijo(S.compromisos, S.gastos, _mes()).map((x) => {
  const c = (S.compromisos ?? []).find(k => k.id === x.id);
  const marca = marcaPorId(c?.marcaId) ?? resolverMarca(`${c?.descripcion ?? ''} ${c?.nota ?? ''}`);
  // ADR 257: la luz o el internet cambian cada mes; pagarlos desde su factura deja el valor nuevo.
  return { ...x, marca: marca?.id ?? null, empresa: marca?.nombre ?? '', cambia: cambiaCadaMes(c, _ultimo?.interpretacion) };
});

/**
 * Las tarjetas de crédito que reciben compras (ADR 051 D1): con cupo y
 * activas. Mismo criterio que el selector del gasto; se lee S, no se importa
 * el dominio que las pinta (ADN 10).
 */
const _tarjetas = () => (S.compromisos ?? []).filter(c => c.tipo === 'deuda-entidad'
  && c.categoria === 'Tarjeta de crédito' && (Number(c.cupoTotal) || 0) > 0 && c.activo !== false);

/** El resultado a la vista, para volver a él desde "¿A qué deuda abonas?". */
function _pintarResultado({ foco = true } = {}) {
  if (!_ultimo) return;
  const cuantos = { deudas: destinosAbono(S.compromisos).length, fijos: _fijos().length };
  if (_ultimo.lectura?.fuente === 'dictado') {
    // DIC.3 (ADR 243): el apartado a la vista, lo que la frase nombra y los demás.
    const a = _ultimo.analisis;
    const fijo = a?.fijoId ? _fijos().find(x => x.id === a.fijoId) ?? null : null;
    const deuda = a?.deudaId ? destinosAbono(S.compromisos).find(x => x.id === a.deudaId) ?? null : null;
    const otros = _apartadoListo?.otrosApartados(_ultimo.apartado, cuantos) ?? [];
    _pintar(htmlResultadoDictado({
      ..._ultimo, texto: _ultimo.lectura.texto, ...cuantos, fijo, deuda, otros, aMano: _puerta.aMano, aManoTipo: _puerta.aManoTipo,
    }), { foco });
    return;
  }
  if (_ultimo.lectura?.fuente === 'mensaje') {
    _pintar(htmlResultadoMensaje({ ..._ultimo, texto: _ultimo.lectura.texto, ...cuantos }), { foco });
    return;
  }
  _pintar(htmlResultado({
    ..._ultimo, ...cuantos, cuentas: _cuentasActivas(), nuevoFijo: _ultimo.nuevoFijo ?? null, fijoDeLaCuenta: _ultimo.fijoDeLaCuenta ?? null,
    contexto: _puerta.contexto,
    guardarAlRegistrar: _ultimo.guardarAlRegistrar !== false, cambioAOtraCuenta: _ultimo.cambioAOtraCuenta === true,
  }), { foco });
}

// ── La colilla: tocar un dato para cambiarlo ────────────────────

/** Abre la casilla de un dato de la colilla. */
function _editarDato(el) {
  const campo = el?.dataset?.campo;
  if (!_ultimo?.interpretacion || !campo) return;
  _ultimo.editando = campo;
  _pintarResultado({ foco: false });
  const input = _cuerpo()?.querySelector('#fk-escaner-editar');
  input?.focus();
  if (input?.type === 'text') input.select?.();
}

/** Cierra la casilla y deja el foco en el lápiz del mismo dato. */
function _cerrarEdicion(campo) {
  if (!_ultimo) return;
  _ultimo.editando = null;
  // Lo escrito ya quedó en la colilla (o se descartó): cerrar la hoja no
  // pregunta "¿Salir sin guardar?" (ADR 142 D8) por esa casilla.
  const overlay = _overlay();
  if (overlay) delete overlay.dataset.cambios;
  _pintarResultado({ foco: false });
  _cuerpo()?.querySelector(`.escaner__editar[data-campo="${campo}"]`)?.focus();
}

/**
 * "Listo": lo escrito manda. La propuesta del gasto se vuelve a armar con
 * el dato nuevo; en un mensaje del banco se cambian el monto, la fecha y la
 * nota de lo que ya se propuso.
 */
async function _guardarDato(form) {
  const campo = form?.dataset?.escanerEditar;
  if (!_ultimo?.interpretacion || !campo) return;
  const logica = await _cargarLogica();
  const texto = form.querySelector('[name="valor"]')?.value ?? '';
  const nuevo = logica.cambiarDato(_ultimo.interpretacion, campo, texto);
  if (!nuevo) {
    const input = form.querySelector('[name="valor"]');
    input?.setAttribute('aria-invalid', 'true');
    input?.focus();
    announce('No entendí ese dato. Revísalo.');
    return;
  }
  _ultimo.interpretacion = nuevo;
  if (_ultimo.lectura?.fuente === 'mensaje') {
    for (const p of [_ultimo.propuesta, _ultimo.ingreso]) {
      if (!p) continue;
      if (campo === 'total' && nuevo.total) { p.monto = nuevo.total.valor; p.revisarMonto = false; }
      if (campo === 'fecha') p.fecha = nuevo.fecha?.valor ?? null;
      if (campo === 'establecimiento') {
        p.nota = String(nuevo.establecimiento?.valor ?? '').slice(0, 60);
        // ADR 263: el negocio de arriba de la factura sigue al lugar corregido.
        if (p.compra?.negocio) p.compra.negocio = p.nota.trim();
      }
    }
  } else {
    _ultimo.propuesta = logica.propuestaDeGasto(nuevo, hoy());
  }
  announce('Listo, cambiaste el dato.');
  _cerrarEdicion(campo);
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
  // ADR 257: "Antes $X, ahora $Y" sigue a la cifra corregida.
  const fijo = _fijos().find(x => x.id === boton.dataset.id);
  const aviso = _cuerpo()?.querySelector('[data-escaner-valor-fijo]');
  if (fijo && aviso) aviso.textContent = textoDelValorFijo(fijo, valor);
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
  _soltarDescarga();
  cuerpo.innerHTML = html;
  if (foco) cuerpo.querySelector('.btn, summary, [tabindex="0"]')?.focus();
}

/**
 * Los documentos guardados, sin los que quedaron sueltos (LEC.5b): los de un
 * gasto que ya no existe se borran aquí, con la base ya abierta, y no al
 * abrir Finko. Así un gasto deshecho a tiempo no pierde su documento.
 */
async function _listar() {
  const fichas = await listarAdjuntos();
  const sueltas = new Set(fichasSueltas(fichas, S.gastos));
  for (const id of sueltas) {
    try {
      await borrarAdjunto(id);
    } catch {
      // Se intenta de nuevo la próxima vez.
    }
  }
  return fichas.filter(x => !sueltas.has(x.id));
}

/** "Tus documentos (N)" en el inicio, cuando la base responde. */
async function _contarDocumentos() {
  try {
    _guardados = (await _listar()).length;
  } catch {
    return;
  }
  const hueco = _cuerpo()?.querySelector('[data-escaner-estado="inicio"] [data-escaner-guardados]');
  if (!hueco) return;
  hueco.innerHTML = _guardados > 0 ? htmlBotonDocumentos(_guardados) : '';
  hueco.hidden = !(_guardados > 0);
}

async function _pintarInicio({ foco = true } = {}) {
  _pintar(htmlInicioEscaner({ descargado: true, guardados: _guardados }), { foco });
  _contarDocumentos();
  // El aviso de la primera descarga solo si de verdad falta: se pregunta al
  // caché sin frenar la apertura de la hoja.
  try {
    const motor = await _cargarMotor();
    if (!(await motor.lectorDescargado())) {
      const cuerpo = _cuerpo();
      if (cuerpo?.querySelector('[data-escaner-estado="inicio"]') && !cuerpo.querySelector('[data-escaner-primera-vez]')) {
        _pintar(htmlInicioEscaner({ descargado: false, guardados: _guardados }), { foco: false });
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
  _puerta = { contexto: '', aMano: 'nuevo-gasto', aManoTipo: '' };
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
  _titulo('Un mensaje que te llegó');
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
      _pintarPegar({ aviso: 'No hay nada copiado. Copia el mensaje y vuelve a intentarlo.' });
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
    _pintarPegar({ aviso: 'Pega el mensaje en el recuadro.' });
    return;
  }
  _cancelar();
  const turno = _turno;
  _titulo('Un mensaje que te llegó');
  try {
    const [logica, mensajes] = await Promise.all([_cargarLogica(), _cargarMensajes()]);
    if (turno !== _turno) return;
    const interpretacion = mensajes.interpretarMensaje({ texto: limpio, hoy: hoy() });
    const entra = interpretacion.sentido === 'entra';
    const propuesta = entra ? null : logica.propuestaDeGasto(interpretacion, hoy());
    if (propuesta && !propuesta.categoria) propuesta.categoria = mensajes.categoriaDelComercio(propuesta.nota, S.gastos);
    const ingreso = entra ? mensajes.propuestaDeIngreso(interpretacion, hoy()) : null;
    // El banco que escribe dice de qué cuenta salió (o a cuál entró) el dinero.
    const cuentaId = mensajes.cuentaDelMensaje(interpretacion, S.cuentas);
    if (cuentaId) for (const p of [propuesta, ingreso]) if (p) p.cuentaId = cuentaId;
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

/** Tocar "Tomar foto" o "Elegir imagen o PDF": primero su consejo. */
function _antesDeElegir(el) {
  _pintar(htmlAntesDeElegir(el?.dataset?.fuente === 'camara' ? 'camara' : 'archivo'));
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
    const [motor, logica, apartado] = await Promise.all([_cargarMotor(), _cargarLogica(), _cargarApartado()]);
    const lectura = await motor.leerDocumento(archivo, {
      senal,
      alProgreso: p => { if (turno === _turno) _pintarProgreso(p); },
    });
    if (turno !== _turno) return;
    // ADR 264: un PDF con la tabla de movimientos es el extracto del banco.
    if (lectura.filas?.length) {
      const mod = await _cargarExtracto();
      if (turno !== _turno) return;
      const extracto = mod.leerExtracto(lectura.filas, { hoy: hoy(), gastos: S.gastos ?? [] });
      if (extracto) { _abrirExtracto(mod, extracto); return; }
    }
    const interpretacion = logica.interpretarDocumento({ texto: lectura.texto, qr: lectura.qr, fuente: lectura.fuente, hoy: hoy() });
    const propuesta = logica.propuestaDeGasto(interpretacion, hoy());
    // DIC.3 (ADR 243 D4): lo leído también puede ser un gasto fijo nuevo.
    const nuevoFijo = apartado.fijoDelDocumento(interpretacion, propuesta, lectura.texto);
    // La cuenta de una empresa que ya tiene su gasto fijo ("la de Claro"): es su pago.
    const deLaEmpresa = nuevoFijo?.marca ? _fijos().filter(x => x.marca === nuevoFijo.marca) : [];
    const fijoDeLaCuenta = deLaEmpresa.length === 1 ? deLaEmpresa[0] : null;
    _ultimo = { lectura, interpretacion, propuesta, archivo, nuevoFijo, fijoDeLaCuenta };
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

// ── EL EXTRACTO DEL BANCO (ADR 264) ──────────────────────────────

const _cuentasDelExtracto = () => (S.cuentas ?? []).filter(c => c?.activa !== false);

function _abrirExtracto(mod, extracto) {
  const cuentas = _cuentasDelExtracto();
  const ya = mod.yaAnotados(extracto.movimientos, { gastos: S.gastos ?? [], ingresosPuntuales: S.ingresosPuntuales ?? [] });
  const marcados = new Set(extracto.movimientos
    .filter(m => mod.vieneMarcado(m, ya) && (m.sentido === 'sale' || cuentas.length))
    .map(m => m.n));
  _extracto = { extracto, ya, marcados, cuentaId: mod.cuentaDelExtracto(extracto, cuentas), mod };
  _pintarExtracto();
  const n = extracto.movimientos.length;
  announce(`Listo. Finko encontró ${n} movimiento${n === 1 ? '' : 's'} en el extracto.`);
}

function _pintarExtracto() {
  if (!_extracto) return;
  _pintar(htmlExtracto({ ..._extracto, cuentas: _cuentasDelExtracto() }));
}

/** El botón de agregar dice cuántos hay marcados. */
function _contarMarcados() {
  const boton = _cuerpo()?.querySelector('[data-action="extracto-agregar"]');
  if (!boton || !_extracto) return;
  const n = _extracto.marcados.size;
  boton.disabled = n === 0;
  const texto = boton.querySelector('[data-extracto-agregar-texto]');
  if (texto) texto.textContent = textoAgregarExtracto(n);
}

function _agregarExtracto() {
  if (!_extracto || !_extracto.marcados.size) return;
  const { extracto, marcados, cuentaId, mod } = _extracto;
  if (_cuentasDelExtracto().length && !cuentaId) {
    const select = _cuerpo()?.querySelector('[data-extracto-cuenta]');
    select?.setAttribute('aria-invalid', 'true');
    select?.focus();
    announce('Elige de cuál de tus cuentas es el extracto.', 'assertive');
    return;
  }
  const elegidos = extracto.movimientos.filter(m => marcados.has(m.n));
  const { gastos, ingresos } = mod.registrosDelExtracto(elegidos, cuentaId);
  const hechos = [
    ...gastos.map(g => ({ coleccion: 'gastos', id: guardar('gastos', g).id })),
    ...ingresos.map(i => ({ coleccion: 'ingresosPuntuales', id: guardar('ingresosPuntuales', i).id })),
  ];
  _extracto = null;
  const overlay = _overlay();
  if (overlay) cerrarModal(overlay);
  const partes = [
    gastos.length ? `${gastos.length} gasto${gastos.length === 1 ? '' : 's'}` : '',
    ingresos.length ? `${ingresos.length} ingreso${ingresos.length === 1 ? '' : 's'}` : '',
  ].filter(Boolean).join(' y ');
  mostrarToast({
    titulo: `Agregaste ${partes} del extracto`,
    detalle: 'El saldo de tus cuentas no cambió: el banco ya lo había descontado o sumado.',
    accion: {
      texto: 'Deshacer',
      alTocar: () => {
        for (const h of hechos) eliminar(h.coleccion, h.id);
        announce('Listo: lo del extracto no quedó anotado.');
      },
    },
  });
  announce(`Agregaste ${partes} del extracto.`);
}

// ── GUARDAR EN EL TELÉFONO (LEC.5a, ADR 228 D10) ─────────────────

function _comoDataUrl(blob) {
  return new Promise((resolver, rechazar) => {
    const r = new FileReader();
    r.onload = () => resolver(String(r.result));
    r.onerror = () => rechazar(r.error);
    r.readAsDataURL(blob);
  });
}

/** "Guardar el documento": la foto comprimida o el PDF, con lo que se leyó. */
async function _guardar(boton) {
  const ultimo = _ultimo;
  if (!ultimo?.archivo || boton?.disabled) return;
  const paso = _paso;
  const texto = boton.querySelector('[data-escaner-guardar-texto]');
  const antes = texto?.textContent ?? '';
  boton.disabled = true;
  if (texto) texto.textContent = 'Guardando…';
  _cuerpo()?.querySelector('[data-escaner-guardar-aviso]')?.remove();
  try {
    const motor = await _cargarMotor();
    const listo = await motor.archivoParaGuardar(ultimo.archivo);
    const ficha = await guardarAdjunto({
      ficha: { ...datosParaGuardar(ultimo), nombre: listo.nombre, mime: listo.mime },
      archivo: listo.archivo,
      // Un PDF no se puede mostrar en la hoja: se guarda su primera página.
      vista: listo.mime === 'application/pdf' ? ultimo.lectura?.vista : null,
    });
    _guardados++;
    if (paso !== _paso) return;
    _pintar(htmlGuardado({ ficha }));
    announce(`${nombreDelDocumento(ficha)} quedó guardado en tu teléfono.`);
  } catch (e) {
    if (paso !== _paso) return;
    boton.disabled = false;
    if (texto) texto.textContent = antes;
    boton.insertAdjacentHTML('afterend', htmlAvisoGuardar(e?.codigo ?? 'falla'));
  }
}

/** "Tus documentos": la lista de los guardados. */
async function _verDocumentos() {
  const paso = ++_paso;
  let fichas = [];
  try {
    fichas = await _listar();
  } catch {
    // Sin almacén no hay nada guardado: la lista lo dice.
  }
  if (paso !== _paso) return;
  _guardados = fichas.length;
  _pintar(htmlDocumentos({ fichas }));
}

/** Cómo se dice el gasto al que está unido un documento, o ''. */
function _registradoCon(adjuntoId) {
  const partes = (S.gastos ?? []).filter(g => g.adjuntoId === adjuntoId);
  if (!partes.length) return '';
  const total = partes.reduce((a, g) => a + (Number(g.monto) || 0), 0);
  return `${partes[0].descripcion?.trim() || partes[0].categoria || 'Gasto'}, ${f(total)}`;
}

/**
 * Un documento guardado: cómo se ve, sus datos, descargarlo y borrarlo.
 * Desde el gasto (LEC.5b) la hoja está cerrada: se abre aquí.
 */
async function _verDocumento(el) {
  const overlay = _overlay();
  if (overlay && !overlay.hasAttribute('data-open')) {
    _cancelar();
    _pintar('', { foco: false });
    abrirModal(overlay);
  }
  const paso = ++_paso;
  let doc = null;
  let imagen = null;
  try {
    doc = await leerAdjunto(el?.dataset?.id);
    if (doc) imagen = doc.ficha.mime.startsWith('image/') ? await _comoDataUrl(doc.archivo) : doc.vista;
  } catch {
    doc = null;
  }
  if (paso !== _paso) return;
  if (!doc) {
    _pintar(htmlDocumentoAusente());
    return;
  }
  const descarga = URL.createObjectURL(doc.archivo);
  _pintar(htmlDocumento({ ficha: doc.ficha, imagen, descarga, registrado: _registradoCon(doc.ficha.id) }));
  _descarga = descarga;
}

/** "Borrar el documento", con confirmación: no se puede deshacer. */
async function _borrarDocumento(el) {
  const id = el?.dataset?.id;
  if (!id) return;
  const unido = (S.gastos ?? []).some(g => g.adjuntoId === id);
  const ok = await confirmar({
    titulo: 'Borrar el documento',
    mensaje: `Se borra de este teléfono y no se puede recuperar.${unido ? ' El gasto se queda, sin el documento.' : ''}`,
    confirmarTexto: 'Borrar',
    peligroso: true,
    icono: 'trash',
  });
  if (ok !== true) return;
  try {
    await borrarAdjunto(id);
  } catch {
    announce('No se pudo borrar el documento. Inténtalo otra vez.', 'assertive');
    return;
  }
  announce('Documento borrado.');
  await _verDocumentos();
}

// ── GUARDAR AL REGISTRAR (LEC.5b, ADR 232 D6) ────────────────────

/**
 * Al tocar un botón que registra desde el recibo, con la casilla marcada: el
 * botón lleva el id del documento a su formulario y el documento se guarda
 * mientras tanto. Corre antes que `registrar-abrir`, que cierra la hoja.
 * @param {HTMLElement} boton
 */
function _prepararDocumento(boton) {
  const ultimo = _ultimo;
  if (!ultimo?.archivo || ultimo.guardarAlRegistrar === false) {
    delete boton.dataset.adjuntoId;
    return;
  }
  ultimo.adjuntoId ??= genId();
  boton.dataset.adjuntoId = ultimo.adjuntoId;
  if (_pendientes.has(ultimo.adjuntoId)) return;
  const guardado = _guardarParaRegistrar(ultimo);
  _pendientes.set(ultimo.adjuntoId, guardado);
  // Con una sola cuenta, el pago de un fijo queda registrado antes que el documento.
  guardado.then(ok => { if (ok) _vincularPendientes(); });
}

async function _guardarParaRegistrar(ultimo) {
  try {
    const motor = await _cargarMotor();
    const listo = await motor.archivoParaGuardar(ultimo.archivo);
    await guardarAdjunto({
      ficha: { ...datosParaGuardar(ultimo), id: ultimo.adjuntoId, nombre: listo.nombre, mime: listo.mime },
      archivo: listo.archivo,
      vista: listo.mime === 'application/pdf' ? ultimo.lectura?.vista : null,
    });
    _guardados++;
    return true;
  } catch (e) {
    mostrarToast({
      titulo: 'No se pudo guardar el documento',
      detalle: MENSAJES_GUARDAR[e?.codigo] ?? MENSAJES_GUARDAR.falla,
      tono: 'alerta',
    });
    return false;
  }
}

/** Une cada documento que espera a su gasto, si el gasto ya quedó guardado. */
async function _vincularPendientes() {
  for (const [id, guardado] of [..._pendientes]) {
    if (!(await guardado)) {
      _pendientes.delete(id);
      continue;
    }
    const gasto = (S.gastos ?? []).find(g => g.adjuntoId === id);
    if (!gasto || !_pendientes.delete(id)) continue;
    try {
      await vincularAdjunto(id, { coleccion: 'gastos', id: gasto.id });
    } catch {
      // Sin unir queda como un documento guardado solo: se ve en Tus documentos.
    }
  }
}

/**
 * LEC.7: al tocar "Registrar como gasto" con la casilla del cambio marcada,
 * se anota el cambio para ofrecerlo cuando el gasto quede guardado.
 * @param {HTMLElement} boton
 */
function _prepararCambio(boton) {
  const monto = Number(boton.dataset.cambio);
  const marcada = _overlay()?.querySelector('[data-escaner-cambio-otra-cuenta]')?.checked === true;
  _cambio = boton.dataset.targetAction === 'nuevo-gasto' && marcada && monto > 0
    ? { monto, nota: boton.dataset.nota ?? '', antes: new Set((S.gastos ?? []).map(g => g.id)) }
    : null;
}

/**
 * LEC.7: la hoja del gasto se cerró. Si quedó guardado un gasto nuevo desde
 * una cuenta, se abre la transferencia del cambio con esa cuenta de origen;
 * si la persona canceló, el cambio se olvida. Un cuadro después: el gasto
 * termina de cerrar su hoja y soltar el foco antes de abrir la otra.
 */
function _ofrecerCambio() {
  const cambio = _cambio;
  _cambio = null;
  const gasto = (S.gastos ?? []).find(g => !cambio.antes.has(g.id));
  const origen = (S.cuentas ?? []).find(c => c.id === gasto?.cuentaId && c.activa !== false);
  if (!origen || _cuentasActivas() < 2) return;
  setTimeout(() => {
    const puente = document.createElement('button');
    puente.type = 'button';
    puente.hidden = true;
    Object.assign(puente.dataset, {
      action: 'registrar-abrir', targetAction: 'abrir-transferencia',
      monto: String(cambio.monto), origenId: origen.id,
      nota: ['Cambio', cambio.nota].filter(Boolean).join(' de ').slice(0, 60),
      intro: 'Pasa el cambio a la cuenta donde quedó.',
    });
    document.body.appendChild(puente);
    puente.click();
    puente.remove();
  }, 0);
}

// ── CUÉNTALE A FINKO (ADR 242) ───────────────────────────────────

/** El reconocimiento de voz del navegador, si lo hay (Chrome, Safari). */
const _Reconocedor = () => globalThis.SpeechRecognition ?? globalThis.webkitSpeechRecognition ?? null;

/** @type {any} El reconocimiento en curso, o null. */
let _escucha = null;
/** @type {(() => void)|null} "Terminar" de la escucha en curso. */
let _terminarEscucha = null;

/** Suelta el micrófono sin leer lo que alcanzó a oír. */
function _soltarMicrofono() {
  const escucha = _escucha;
  _escucha = null;
  _terminarEscucha = null;
  if (!escucha) return;
  escucha.onresult = null;
  escucha.onerror = null;
  escucha.onend = null;
  try { escucha.abort(); } catch { /* ya había parado */ }
}

/**
 * La sección que abrió la hoja de dictar (DIC.3, ADR 243 D3): su pista y el
 * formulario de "Escribir a mano". Sin sección, la del gasto nuevo.
 */
let _puerta = { contexto: '', aMano: 'nuevo-gasto', aManoTipo: '' };

/** Estado "dictar", con el recuadro y "Hablar" si el navegador sabe escuchar. */
function _pintarDictar({ texto = '', aviso = '', foco = true, escuchando = false } = {}) {
  if (!escuchando) _cancelar();
  _titulo(DICTAR_SEGUN[_puerta.contexto]?.titulo ?? DICTAR_SEGUN[''].titulo);
  _pintar(htmlDictar({ texto, aviso, microfono: Boolean(_Reconocedor()), escuchando, ..._puerta }), { foco: false });
  if (foco && !escuchando) _cuerpo()?.querySelector('#escaner-dictado')?.focus();
}

/**
 * La puerta del gasto nuevo (ADR 242 D4): "Registrar gasto" en Gastos, el
 * botón central del teléfono en Gastos y la teja "Gasto" de Registrar abren
 * la hoja en "dictar", con el escáner y "Escribir a mano" debajo.
 */
function _abrirDictado(el) {
  const overlay = _overlay();
  if (!overlay) return;
  const contexto = el?.dataset?.contexto ?? '';
  _puerta = {
    contexto: contexto in DICTAR_SEGUN ? contexto : '',
    aMano: el?.dataset?.aMano || 'nuevo-gasto',
    aManoTipo: '',
  };
  // ADR 245 D2: Deudas y Por pagar preguntan primero qué es; luego, la voz.
  if (_puerta.contexto in PREGUNTA_ANTES) {
    _cancelar();
    _titulo(DICTAR_SEGUN[_puerta.contexto].titulo);
    _pintar(htmlAntesDeDictar({ contexto: _puerta.contexto }), { foco: false });
  } else {
    _pintarDictar({ foco: false });
  }
  // DIC.3: el escáner y la vuelta a dictar se cargan con la hoja.
  _cargarApartado().catch(() => {});
  abrirModal(overlay);
}

/**
 * La respuesta a "¿Con quién es la deuda?" (o "¿Qué vas a agregar?"): la
 * hoja pasa a "dictar" con esa pista, y "Escribir a mano" abre el formulario
 * de ese tipo (ADR 245 D2).
 */
function _elegirTipoDictado(el) {
  const tipo = el?.dataset?.tipo ?? '';
  if (!(tipo in DICTAR_SEGUN) || tipo in PREGUNTA_ANTES) return;
  _puerta = { contexto: tipo, aMano: 'comp-elegir-tipo-nuevo-ir', aManoTipo: tipo };
  _pintarDictar({ foco: false });
}

/** "Escanear un recibo" desde "dictar": el inicio del escáner con su título. */
function _dictarEscanear() {
  _cancelar();
  _titulo('Escanear un recibo');
  _pintarInicio();
}

/** "Decirlo otra vez": vuelve al recuadro con lo que se dijo, para corregirlo. */
function _volverADictar() {
  const texto = _ultimo?.lectura?.fuente === 'dictado' ? _ultimo.lectura.texto : '';
  _pintarDictar({ texto });
}

/** Qué decir cuando el micrófono del navegador falla. */
const _AVISO_VOZ = {
  'not-allowed': 'Finko no tiene permiso para el micrófono. Actívalo en los permisos del sitio o de la app. Mientras, usa el micrófono del teclado.',
  'service-not-allowed': 'Tu teléfono no dejó usar el micrófono aquí. Toca el recuadro y usa el micrófono del teclado.',
  'no-speech': 'No te escuché. Toca "Hablar" y cuéntalo otra vez.',
  'audio-capture': 'No encontré un micrófono. Escríbelo en el recuadro.',
  network: 'Para escucharte, tu teléfono necesita internet. Escríbelo o usa el micrófono del teclado.',
  'no-arranca': 'No pude abrir el micrófono. Toca "Hablar" otra vez o usa el micrófono del teclado.',
  'voz-negada': 'El teléfono no dejó escuchar. Cierra Finko y ábrelo otra vez. Mientras, usa el micrófono del teclado.',
};

/**
 * Pide el micrófono con `getUserMedia` cuando la voz respondió `not-allowed`
 * (2026-12-20): en Android, Chrome puede negar la voz sin mostrar la
 * pregunta del permiso; `getUserMedia` sí la muestra. Suelta el micrófono
 * enseguida y dice si quedó permitido.
 * @returns {Promise<'si'|'no'|'sin-microfono'>}
 */
async function _pedirMicrofono() {
  try {
    const flujo = await globalThis.navigator.mediaDevices.getUserMedia({ audio: true });
    flujo.getTracks().forEach(pista => pista.stop());
    return 'si';
  } catch (e) {
    return e?.name === 'NotFoundError' ? 'sin-microfono' : 'no';
  }
}

/** Ya se pidió el permiso tras este toque de "Hablar": no se pregunta dos veces. */
let _yaPidioPermiso = false;
/** El permiso pedido quedó concedido y la voz igual dijo `not-allowed`. */
let _permisoConcedido = false;

/**
 * "Hablar" y "Terminar". Lo que se oye va al recuadro mientras se habla; al
 * terminar, Finko lo lee. El navegador decide dónde se convierte la voz en
 * texto (en Chrome y Safari, en los servidores de Google o de Apple).
 *
 * "Terminar" no espera al navegador (2026-12-20): en algunos teléfonos
 * `stop()` no corta la escucha ni avisa `onend`, y el botón quedaba en
 * "Terminar" con el micrófono abierto. Al tocarlo, Finko suelta el micrófono
 * con `abort()` y lee lo que ya está en el recuadro.
 */
function _alternarEscucha(_el, { reintento = false } = {}) {
  if (_escucha) {
    _terminarEscucha?.();
    return;
  }
  // Cada toque de "Hablar" empieza limpio; solo la vuelta tras el permiso los conserva.
  if (!reintento) { _yaPidioPermiso = false; _permisoConcedido = false; }
  const Reconocedor = _Reconocedor();
  if (!Reconocedor) return;
  const previo = _cuerpo()?.querySelector('#escaner-dictado')?.value?.trim() ?? '';
  let oido = '';
  let fallo = '';
  const escucha = new Reconocedor();
  escucha.lang = 'es-CO';
  escucha.interimResults = true;
  escucha.continuous = false;
  escucha.maxAlternatives = 1;
  /** Cierra la escucha una sola vez: al terminar sola o al tocar "Terminar". */
  const cerrar = (tocado) => {
    if (_escucha !== escucha) return;
    _escucha = null;
    _terminarEscucha = null;
    escucha.onresult = null;
    escucha.onerror = null;
    escucha.onend = null;
    if (tocado) {
      try { escucha.abort(); } catch { try { escucha.stop(); } catch { /* ya había parado */ } }
    }
    const texto = [previo, oido].filter(Boolean).join(' ');
    if (oido) {
      _leerDictado(texto);
      return;
    }
    if (fallo === 'not-allowed' && !tocado && !_yaPidioPermiso && globalThis.navigator?.mediaDevices?.getUserMedia) {
      _yaPidioPermiso = true;
      _pintarDictar({ texto, foco: false });
      _pedirMicrofono().then((permiso) => {
        if (!_cuerpo()?.querySelector('#escaner-dictado')) return;
        if (permiso === 'si') { _permisoConcedido = true; _alternarEscucha(null, { reintento: true }); return; }
        const otro = permiso === 'sin-microfono' ? _AVISO_VOZ['audio-capture'] : _AVISO_VOZ['not-allowed'];
        _pintarDictar({ texto, aviso: otro, foco: false });
        announce(otro);
      });
      return;
    }
    const clave = fallo === 'not-allowed' && _permisoConcedido ? 'voz-negada' : fallo;
    const aviso = fallo === 'aborted' ? '' : (_AVISO_VOZ[clave] ?? _AVISO_VOZ['no-speech']);
    _pintarDictar({ texto, aviso, foco: false });
    if (aviso) announce(aviso);
  };
  escucha.onresult = (e) => {
    oido = Array.from(e.results).map(r => r[0]?.transcript ?? '').join(' ').trim();
    const recuadro = _cuerpo()?.querySelector('#escaner-dictado');
    if (recuadro) recuadro.value = [previo, oido].filter(Boolean).join(' ');
  };
  escucha.onerror = (e) => { fallo = e?.error ?? 'otro'; };
  escucha.onend = () => cerrar(false);
  _escucha = escucha;
  _terminarEscucha = () => cerrar(true);
  try {
    escucha.start();
  } catch {
    _escucha = null;
    _terminarEscucha = null;
    _pintarDictar({ texto: previo, aviso: _AVISO_VOZ['no-arranca'], foco: false });
    return;
  }
  _pintarDictar({ texto: previo, escuchando: true, foco: false });
  _cuerpo()?.querySelector('[data-action="dictar-escuchar"]')?.focus();
}

/**
 * Lee lo dicho y pinta la colilla del gasto. Nada se guarda aquí: cada
 * destino se confirma en su formulario.
 * @param {string} texto
 */
async function _leerDictado(texto) {
  const limpio = String(texto ?? '').trim();
  if (!limpio) {
    _pintarDictar({ aviso: 'Cuéntale en el recuadro qué pasó.' });
    return;
  }
  _cancelar();
  const turno = _turno;
  _titulo(DICTAR_SEGUN[_puerta.contexto]?.titulo ?? DICTAR_SEGUN[''].titulo);
  try {
    const [dictado, mensajes, apartado] = await Promise.all([_cargarDictado(), _cargarMensajes(), _cargarApartado()]);
    if (turno !== _turno) return;
    const interpretacion = dictado.interpretarDictado({
      texto: limpio,
      hoy: hoy(),
      categoriaDelLugar: lugar => mensajes.categoriaDelComercio(lugar, S.gastos),
    });
    // DIC.3 (ADR 243): Finko decide el apartado; la persona puede elegir
    // otro, así que el gasto y el ingreso quedan listos los dos.
    const propuesta = dictado.propuestaDelDictado({ ...interpretacion, sentido: 'sale' }, hoy());
    // ADR 244: "a 12 cuotas con la Visa" llega al gasto pagado con esa tarjeta.
    const tarjeta = propuesta ? dictado.tarjetaDelDictado(interpretacion, limpio, _tarjetas()) : null;
    if (tarjeta) Object.assign(propuesta, { cuentaId: TARJETA_PREFIJO + tarjeta.id, tarjeta: tarjeta.descripcion ?? '' });
    if (propuesta) propuesta.tarjetas = _tarjetas().length;
    const ingreso = mensajes.propuestaDeIngreso({ ...interpretacion, sentido: 'entra' }, hoy());
    const repetido = mensajes.gastoYaAnotado(propuesta, S.gastos, hoy());
    const analisis = apartado.apartadoDelDictado({
      texto: limpio,
      interp: tarjeta ? { ...interpretacion, conTarjeta: true } : interpretacion,
      fijos: _fijos(),
      deudas: destinosAbono(S.compromisos),
      contexto: _puerta.contexto.startsWith('deuda') ? 'deuda' : _puerta.contexto,
      tipoDeuda: _puerta.contexto.startsWith('deuda-') ? _puerta.contexto : '',
      tarjetas: _tarjetas().length,
      hoy: hoy(),
    });
    // La empresa dicha ("la de Claro") queda en la nota del gasto si no hay otra.
    if (propuesta && !propuesta.nota && analisis.fijo.marca) propuesta.nota = analisis.fijo.nombre;
    _ultimo = {
      lectura: { fuente: 'dictado', texto: limpio }, interpretacion, propuesta, ingreso, repetido, analisis, apartado: analisis.apartado,
    };
    _pintarResultado();
    announce(interpretacion.total
      ? `Listo. Finko entendió ${f(interpretacion.total.valor)}.`
      : 'Finko no entendió cuánto fue.');
    if (interpretacion.total) _irALaFactura();
  } catch {
    if (turno !== _turno) return;
    _pintar(htmlErrorEscaner('motor'));
  }
}

// ── DIC.5 (ADR 248) y ADR 256: de lo dicho, a una sola factura ─

/**
 * La factura de lo dicho mientras está abierta, con lo dicho y su puerta:
 * cerrar la hoja de la voz los suelta (`_cancelar`), y la franja los usa.
 * @type {{ hoja: Element, ultimo: object, puerta: object }|null}
 */
let _hojaDicha = null;

/**
 * ADR 248 D1: Finko entendió cuánto fue, así que él mismo toca el botón de
 * la colilla. La factura del apartado (o "Pago de X", o la lista para elegir
 * la deuda o el fijo) sale de una vez: ahí se cambia lo que haga falta y se
 * registra. ADR 256 D1: también con un aviso (ya lo anotaste, las cuotas sin
 * tarjeta), que va en la franja de arriba de la factura.
 */
function _irALaFactura() {
  const res = _cuerpo()?.querySelector('[data-escaner-estado="resultado"][data-fuente="dictado"]');
  const boton = res?.querySelector('.escaner__acciones .btn-primary');
  if (!boton || boton.disabled) return;
  if (boton.dataset.action !== 'registrar-abrir') {
    // La lista para elegir el fijo o la deuda vive en la misma hoja.
    if (_overlay()?.getAttribute('aria-hidden') === 'true') abrirModal(_overlay());
    boton.click();
    return;
  }
  const franja = htmlFranjaDicho({
    texto: _ultimo?.lectura?.texto ?? '',
    avisos: res.querySelector('.escaner__avisos')?.outerHTML ?? '',
    destinos: res.querySelector('.escaner__destinos')?.outerHTML ?? '',
  });
  const abiertas = () => [...document.querySelectorAll('.modal-overlay[data-open]:not(#modal-escaner)')];
  const antes = new Set(abiertas());
  const dicho = { ultimo: _ultimo, puerta: { ..._puerta } };
  boton.click();
  _ponerFranja(franja, dicho, antes, abiertas);
}

/**
 * ADR 256 D2: la colilla ya no vuelve al cerrar la factura; lo que solo ella
 * tenía (lo que dijiste, el aviso, "¿Va en otro lado?" y "Decirlo otra vez")
 * va en una franja bajo el título de la factura. Sale al cerrarla. La hoja
 * puede tardar un cuadro en abrir (un formulario que se carga al pedirlo).
 */
function _ponerFranja(franja, dicho, antes, abiertas, intentos = 30) {
  const hoja = abiertas().find(o => !antes.has(o));
  if (!hoja) {
    if (intentos > 0) requestAnimationFrame(() => _ponerFranja(franja, dicho, antes, abiertas, intentos - 1));
    return;
  }
  _quitarFranja();
  hoja.querySelector('.modal__header')?.insertAdjacentHTML('afterend', franja);
  _hojaDicha = { hoja, ...dicho };
  const vigia = new MutationObserver(() => {
    if (hoja.getAttribute('aria-hidden') !== 'true') return;
    vigia.disconnect();
    hoja.querySelector('[data-dicho-franja]')?.remove();
    if (_hojaDicha?.hoja === hoja) _hojaDicha = null;
  });
  vigia.observe(hoja, { attributes: true, attributeFilter: ['aria-hidden'] });
}

/**
 * Quita la franja de la factura abierta. Con `cerrar` (otro apartado,
 * decirlo otra vez), cierra la factura y devuelve lo dicho y su puerta.
 */
function _quitarFranja({ cerrar = false } = {}) {
  const actual = _hojaDicha;
  _hojaDicha = null;
  actual?.hoja.querySelector('[data-dicho-franja]')?.remove();
  if (!cerrar || !actual) return;
  cerrarModal(actual.hoja);
  _ultimo = actual.ultimo;
  _puerta = actual.puerta;
}

/** "Copiar el texto": el texto leído de la misma sección, para pegarlo donde se quiera. */
async function _copiarTextoLeido(el) {
  const texto = el?.closest?.('details')?.querySelector('pre')?.textContent ?? '';
  if (await copiarTexto(texto)) mostrarToast({ titulo: 'Copiaste el texto leído' });
  else mostrarToast({ titulo: 'No se pudo copiar', detalle: 'Mantén el dedo sobre el texto para seleccionarlo y copiarlo.', tono: 'alerta' });
}

/**
 * Conecta la hoja. La llama `ui/bootstrap.js` una vez.
 */
export function initDocumentos() {
  registrarAccion('escanear-abrir', _abrir);
  registrarAccion('escanear-elegir', _antesDeElegir);
  registrarAccion('escanear-abrir-entrada', _elegir);
  registrarAccion('escanear-otra-vez', () => { _cancelar(); _pintarInicio(); });
  registrarAccion('escanear-cancelar', () => { _cancelar(); _pintarInicio(); });
  registrarAccion('escanear-elegir-deuda', _elegirDeuda);
  registrarAccion('escanear-volver', _pintarResultado);
  registrarAccion('escanear-elegir-fijo', _elegirFijo);
  registrarAccion('escanear-revisar-fijo', _revisarFijo);
  registrarAccion('escanear-guardar', _guardar);
  registrarAccion('extracto-agregar', _agregarExtracto);
  registrarAccion('escanear-documentos', _verDocumentos);
  registrarAccion('escanear-ver-documento', _verDocumento);
  registrarAccion('escanear-borrar-documento', _borrarDocumento);
  registrarAccion('mensaje-abrir', _abrirMensaje);
  // ADR 231 D3: "Compartir" de otra app; la dispara ui/accion-arranque.js.
  registrarAccion('mensaje-compartido', el => abrirMensajeCompartido(el?.dataset?.texto ?? ''));
  registrarAccion('escanear-pegar', () => _pintarPegar());
  registrarAccion('escanear-pegar-copiado', _pegarCopiado);
  registrarAccion('escanear-copiar-texto', _copiarTextoLeido);
  registrarAccion('escanear-editar', _editarDato);
  registrarAccion('escanear-editar-cancelar', () => _cerrarEdicion(_ultimo?.editando));
  // ADR 242: contarle a Finko el gasto, con la voz o con el teclado.
  registrarAccion('escanear-dictar', (el) => {
    // ADR 256 D2: "Decirlo otra vez" desde la factura la cierra y vuelve a la voz.
    if (el?.closest?.('[data-dicho-franja]')) {
      _quitarFranja({ cerrar: true });
      _titulo(DICTAR_SEGUN[_puerta.contexto]?.titulo ?? DICTAR_SEGUN[''].titulo);
      abrirModal(_overlay());
    }
    _volverADictar();
  });
  registrarAccion('dictar-escuchar', _alternarEscucha);
  registrarAccion('gasto-elegir-forma', _abrirDictado);
  // DIC.3 (ADR 243 D3): la misma hoja desde otra sección (`data-contexto`,
  // `data-a-mano`), como "Cuéntaselo a Finko" en los ingresos.
  registrarAccion('dictar-abrir', _abrirDictado);
  registrarAccion('dictar-escanear', _dictarEscanear);
  registrarAccion('dictar-elegir-tipo', _elegirTipoDictado);
  // DIC.3 (ADR 243): "¿Va en otro lado?" cambia el apartado de lo dicho, y
  // Fijos, Deudas e Ingresos abren la hoja con su pista (ningún dominio
  // importa a otro: llegan por el bus).
  registrarAccion('dictar-apartado', (el) => {
    // ADR 256 D2: desde la franja de la factura, esa factura se cierra.
    const desdeFactura = Boolean(el?.closest?.('[data-dicho-franja]'));
    if (desdeFactura) _quitarFranja({ cerrar: true });
    if (!_ultimo?.analisis || !el?.dataset?.apartado) return;
    _ultimo.apartado = el.dataset.apartado;
    _pintarResultado({ foco: !desdeFactura });
    // ADR 248 D1: elegir otro apartado también lleva a su factura.
    _irALaFactura();
  });
  EventBus.on('dictado:abrir', ({ contexto = '', aMano = '' } = {}) => _abrirDictado({ dataset: { contexto, aMano } }));

  const overlay = _overlay();
  if (!overlay) return;
  overlay.addEventListener('change', (e) => {
    const input = e.target;
    if (input?.matches?.('input[type="file"][data-escaner-input]')) _leer(input.files?.[0] ?? null);
    if (input?.matches?.('[data-escaner-guardar-al-registrar]') && _ultimo) _ultimo.guardarAlRegistrar = input.checked;
    if (input?.matches?.('[data-escaner-cambio-otra-cuenta]') && _ultimo) _ultimo.cambioAOtraCuenta = input.checked;
    if (input?.matches?.('[data-extracto-mov]') && _extracto) {
      const n = Number(input.dataset.extractoMov);
      if (input.checked) _extracto.marcados.add(n); else _extracto.marcados.delete(n);
      _contarMarcados();
    }
    if (input?.matches?.('[data-extracto-cuenta]') && _extracto) {
      _extracto.cuentaId = input.value || null;
      input.removeAttribute('aria-invalid');
    }
  });
  overlay.addEventListener('submit', (e) => {
    const form = e.target?.closest?.('form[data-escaner-editar]');
    if (!form) return;
    e.preventDefault();
    _guardarDato(form);
  });
  overlay.addEventListener('keydown', (e) => {
    const form = e.target?.closest?.('form[data-escaner-editar]');
    if (!form || e.isComposing) return;
    // Una sola casilla: Enter es "Listo" (en las hojas, `ui/teclado.js` no envía).
    if (e.key === 'Enter') { e.preventDefault(); _guardarDato(form); return; }
    if (e.key !== 'Escape') return;
    // Escape cierra la casilla, no la hoja: en captura, antes que los
    // manejadores de la hoja (que preguntan si cerrar con cambios).
    // Sin preventDefault, Chrome además lo toma como el atrás (CloseWatcher).
    e.preventDefault();
    e.stopPropagation();
    _cerrarEdicion(_ultimo?.editando);
  }, { capture: true });
  // LEC.5b: antes de que `registrar-abrir` (en document) cierre la hoja.
  overlay.addEventListener('click', (e) => {
    const boton = e.target?.closest?.('[data-escaner-registra]');
    if (!boton || boton.disabled) return;
    _prepararDocumento(boton);
    _prepararCambio(boton);
  });
  EventBus.on('state:change', ({ section } = {}) => {
    if (section === 'gastos' && _pendientes.size) _vincularPendientes();
  });
  overlay.addEventListener('submit', (e) => {
    const form = e.target;
    if (form?.matches?.('[data-escaner-form-dictado]')) {
      e.preventDefault();
      const texto = form.querySelector('#escaner-dictado')?.value ?? '';
      _soltarMicrofono();
      _leerDictado(texto);
      return;
    }
    if (!form?.matches?.('[data-escaner-form-mensaje]')) return;
    e.preventDefault();
    _leerTexto(form.querySelector('#escaner-mensaje')?.value ?? '');
  });
  overlay.addEventListener('input', (e) => {
    if (e.target?.matches?.('[data-escaner-monto-fijo]')) _alCorregirValor(e.target);
    // ADR 245 D1: "Listo" solo cuando hay algo escrito en el recuadro.
    if (e.target?.matches?.('#escaner-dictado')) {
      const listo = _cuerpo()?.querySelector('[data-escaner-listo]');
      if (listo) listo.hidden = !e.target.value.trim();
    }
  });
  // Cerrar la hoja (la ✕, deslizar, Escape o el atrás) suelta la lectura en
  // curso: no se sigue gastando batería en algo que ya nadie mira.
  new MutationObserver(() => {
    if (overlay.getAttribute('aria-hidden') === 'true') _cancelar();
  }).observe(overlay, { attributes: true, attributeFilter: ['aria-hidden'] });
  // LEC.7: el cambio espera a que se cierre la hoja del gasto (guardado o no).
  const hojaGasto = document.getElementById('modal-gasto');
  if (hojaGasto) {
    new MutationObserver(() => {
      if (_cambio && hojaGasto.getAttribute('aria-hidden') === 'true') _ofrecerCambio();
    }).observe(hojaGasto, { attributes: true, attributeFilter: ['aria-hidden'] });
  }
}
