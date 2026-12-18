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
 * teléfono (`infra/adjuntos.js`): nada sale del teléfono.
 */

import { registrarAccion } from '../../ui/actions.js';
import { abrirModal } from '../../ui/modales.js';
import { announce } from '../../infra/a11y.js';
import { f, hoy } from '../../infra/utils.js';
import { desdeMiles } from '../../infra/miles.js';
import { S } from '../../core/state.js';
import { destinosAbono, destinosPagoFijo } from '../../ui/registrar.js';
import { confirmar } from '../../ui/confirm.js';
import { guardarAdjunto, listarAdjuntos, leerAdjunto, borrarAdjunto } from '../../infra/adjuntos.js';
import {
  htmlInicioEscaner, htmlLeyendo, htmlResultado, htmlElegirDeuda, htmlElegirFijo, htmlRevisarFijo, fechaDelPagoFijo,
  htmlErrorEscaner, textoDeProgreso, porcentajeDeProgreso,
  htmlBotonDocumentos, htmlAvisoGuardar, htmlGuardado, htmlDocumentos, htmlDocumento, datosParaGuardar, nombreDelDocumento,
} from './view.js';

/** @type {AbortController|null} */
let _controlador = null;
/** El turno de lectura vigente: una lectura vieja que termina tarde no pinta. */
let _turno = 0;
/** @type {Promise<typeof import('./motor.js')>|null} */
let _motor = null;
/** @type {Promise<typeof import('./logic.js')>|null} */
let _logica = null;
/** La última lectura con su interpretación, su propuesta y el archivo (LEC.4b, LEC.5a). */
let _ultimo = null;
/** Cuántos documentos hay guardados: lo último que dijo la base (LEC.5a). */
let _guardados = 0;
/** Cada vez que la persona va a otro estado: una carga vieja no pinta encima. */
let _paso = 0;
/** El blob: del enlace "Descargar" a la vista; se suelta al salir de ahí. */
let _descarga = null;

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

function _cancelar() {
  _turno++;
  _paso++;
  _controlador?.abort();
  _controlador = null;
  _ultimo = null;
  _soltarDescarga();
}

function _soltarDescarga() {
  if (_descarga) URL.revokeObjectURL(_descarga);
  _descarga = null;
}

/** El mes en curso, 'YYYY-MM': el del pago de un fijo desde un recibo. */
const _mes = () => hoy().slice(0, 7);

/** LEC.4c: los fijos con algo por pagar este mes. */
const _fijos = () => destinosPagoFijo(S.compromisos, S.gastos, _mes());

/** El resultado a la vista, para volver a él desde "¿A qué deuda abonas?". */
function _pintarResultado() {
  if (!_ultimo) return;
  _pintar(htmlResultado({ ..._ultimo, deudas: destinosAbono(S.compromisos).length, fijos: _fijos().length }));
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
  _soltarDescarga();
  cuerpo.innerHTML = html;
  if (foco) cuerpo.querySelector('.btn, summary, [tabindex="0"]')?.focus();
}

/** "Tus documentos (N)" en el inicio, cuando la base responde. */
async function _contarDocumentos() {
  try {
    _guardados = (await listarAdjuntos()).length;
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

function _abrir() {
  const overlay = _overlay();
  if (!overlay) return;
  _cancelar();
  _pintarInicio({ foco: false });
  abrirModal(overlay);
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
    _ultimo = { lectura, interpretacion, propuesta, archivo };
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
    fichas = await listarAdjuntos();
  } catch {
    // Sin almacén no hay nada guardado: la lista lo dice.
  }
  if (paso !== _paso) return;
  _guardados = fichas.length;
  _pintar(htmlDocumentos({ fichas }));
}

/** Un documento guardado: cómo se ve, sus datos, descargarlo y borrarlo. */
async function _verDocumento(el) {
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
    _verDocumentos();
    return;
  }
  const descarga = URL.createObjectURL(doc.archivo);
  _pintar(htmlDocumento({ ficha: doc.ficha, imagen, descarga }));
  _descarga = descarga;
}

/** "Borrar el documento", con confirmación: no se puede deshacer. */
async function _borrarDocumento(el) {
  const id = el?.dataset?.id;
  if (!id) return;
  const ok = await confirmar({
    titulo: 'Borrar el documento',
    mensaje: 'Se borra de este teléfono y no se puede recuperar.',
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
  registrarAccion('escanear-guardar', _guardar);
  registrarAccion('escanear-documentos', _verDocumentos);
  registrarAccion('escanear-ver-documento', _verDocumento);
  registrarAccion('escanear-borrar-documento', _borrarDocumento);

  const overlay = _overlay();
  if (!overlay) return;
  overlay.addEventListener('change', (e) => {
    const input = e.target;
    if (input?.matches?.('input[type="file"][data-escaner-input]')) _leer(input.files?.[0] ?? null);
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
