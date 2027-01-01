/**
 * onboarding.js - la primera vez en Finko (INI.10,
 * [ADR 271](../../docs/DECISIONS/271-primer-uso-nombre-y-donde-esta-tu-dinero.md)).
 *
 * Dos pantallas dentro de `#onboarding`:
 * 1. "¿Cómo te llamas?", con la casilla de los documentos. Con "Es para un
 *    niño" pregunta por el niño, y quien lo cuida acepta por él; sigue en
 *    onboarding-nino.js. "Tengo un código de mi familia" abre la hoja de
 *    config/nube.js (NUBE.3).
 * 2. "¿Dónde tienes tu dinero?" (ui/lugares.js), que se puede dejar para
 *    después.
 *
 * Contrato:
 * - Aceptar en la primera pantalla es lo que guarda el perfil y
 *   `S.onboarded`. Antes de eso no se guarda nada.
 * - El nivel no se pregunta: queda Principiante (NIVEL_AL_EMPEZAR) y se
 *   cambia en Ajustes.
 * - Quien cierra en la segunda pantalla vuelve a ella con lo que escribió.
 */

import { S, EventBus } from '../core/state.js';
import { save, STORAGE_KEY } from '../core/storage.js';
import { abrirModal, cerrarModal } from './modales.js';
import { renderAll } from '../infra/render.js';
import { announce } from '../infra/a11y.js';
import { esc, f, hoy } from '../infra/utils.js';
import { icon, isotipo } from '../infra/icons.js';
import { htmlTinoSol, LUNA, SOL } from '../infra/ilustraciones.js';
import { desdeMiles, miles } from '../infra/miles.js';
import { conMayuscula, noEsNombre } from '../infra/nombre-persona.js';
import { NIVEL_AL_EMPEZAR } from '../infra/nivel.js';
import { NOMBRE_MAX } from '../infra/perfiles.js';
import { registrarAccion } from './actions.js';
import { toggleTheme } from './shell.js';
import { mostrarToast } from './toast.js';
import { vigilarHoja } from './hojas.js';
import { DIGITOS_MAX } from './calculadora.js';
import { cerrarTecladoFlotante } from './teclado-flotante.js';
import { registrarAceptacion } from './aceptacion-legal.js';
import { empezarCaminoNino, manejarFormNino } from './onboarding-nino.js';
import {
  abrirLugar, bancoDelLugar, dudaEnBorrador, dudaEnLugar, elQuePaga, faltaEnBorrador, guardarLugares, htmlFalta, htmlOtrosLugares, htmlPasoLugares, largoDelMonto, largoDelSaludo, leerBorrador, letrasDeLaPregunta, lugarDelBanco, nombreDelLugar, notaDelMonto, preguntaDelLugar, quitarLugar, responderDuda, saludo,
} from './lugares.js';

const _overlay = () => document.getElementById('onboarding');
const _cuerpo = () => document.querySelector('#onboarding #onboarding-body');

/** A quién saluda Tino mientras se escribe: con la mayúscula que va a quedar. */
const _aQuien = (nombre) => (noEsNombre(nombre) ? '' : conMayuscula(nombre));

/** Lo escrito en la primera pantalla, para no perderlo al cambiar de "para quién". */
let _paso1 = { nombre: '', acepto: false, nino: false };

/** La segunda pantalla se abrió desde Inicio: su flecha vuelve ahí. */
let _desdeInicio = false;

/**
 * Se abrió al registrar algo sin tener ningún lugar (ADR 364, ui/pedir-lugar.js).
 * @type {(import('./lugares.js').Pedido & { alListo: (cuentaId: string) => void, alVolver?: () => void }) | null}
 */
let _pedido = null;

export function initOnboarding() {
  registrarAccion('onboarding-nino', () => _cambiarPara(true));
  registrarAccion('onboarding-adulto', () => _cambiarPara(false));
  registrarAccion('onboarding-volver', _volver);
  registrarAccion('onboarding-tema', () => toggleTheme());
  registrarAccion('onboarding-leer', _abrirLeer);
  registrarAccion('onboarding-leer-cerrar', _cerrarLeer);
  registrarAccion('onboarding-despues', _dejarParaDespues);
  registrarAccion('lugar-abrir', (el) => {
    const id = el?.dataset?.lugar ?? '';
    if (el?.closest('#onboarding')) _tocarLugar(id);
    else _abrirDesdeInicio(id);
  });
  registrarAccion('lugar-otros', (el) => {
    if (el?.closest('#onboarding')) _abrirOtros();
    else _abrirDesdeInicio();
  });
  registrarAccion('lugar-otros-cerrar', _cerrarOtros);
  registrarAccion('lugar-agregar', _agregarOtro);
  registrarAccion('lugar-son-mil', () => _responder(true));
  registrarAccion('lugar-seguro', () => _responder());
  registrarAccion('lugar-corregir', () => {
    _pintarLugares();
    document.getElementById('lugar-monto').select();
  });
  document.addEventListener('click', _soltarDobleToque, { capture: true });
  document.addEventListener('input', _alEscribir);
  // Con ratón, soltar el foco al apretar baja el teclado: el botón se corría y el clic caía por fuera.
  document.addEventListener('mousedown', (e) => {
    if (e.target?.closest?.('#form-lugares button')) e.preventDefault();
  });
  // El nombre va en un <textarea> para que baje de renglón: Enter continúa.
  // Se mira antes de que nadie la cierre: un documento legal se cierra solo, sin llevarse la hoja de abajo.
  document.addEventListener('keydown', () => { _arriba = document.querySelector('#modal-legal[data-open]') ?? [...document.querySelectorAll('.modal-overlay[data-open]')].at(-1); }, { capture: true });
  document.addEventListener('keydown', (e) => {
    document.querySelector('.pu-aceptar[data-con-dedo]')?.removeAttribute('data-con-dedo');
    if (e.key === 'Escape') { _atras(e); return; }
    if (e.key !== 'Enter' || e.target?.id !== 'onboarding-nombre') return;
    e.preventDefault();
    e.target.form.requestSubmit();
  });

  window.addEventListener('storage', _enOtraVentana);
  // Al girar el celular, y al llegar la letra de Finko, el nombre vuelve a buscar su tamaño.
  const acomodar = () => { _acomodarNombre(document.getElementById('onboarding-nombre')); _acomodarGusto(); };
  window.addEventListener('resize', acomodar);
  document.fonts?.ready.then(acomodar);

  const sinCuentas = !(S.cuentas ?? []).some(c => c.activa !== false);
  if (!S.onboarded) {
    _abrir();
    _pintarNombre();
  } else if (sinCuentas && S.config?.primerUso && !S.config.primerUso.despues) {
    _abrir();
    _recordarElAbierto();
    _pintarLugares();
  }
  _quitarCielo();
}

/** Fuera de la vista quedó Inicio (infra/llegada.js): vuelve cuando el saludo ya lo tapa. */
function _quitarCielo() {
  const raiz = document.documentElement;
  if (!raiz.dataset.llegada) return;
  const quitar = () => { delete raiz.dataset.llegada; };
  const overlay = _overlay();
  if (!('open' in (overlay?.dataset ?? {}))) { quitar(); return; }
  Promise.all((overlay.getAnimations?.({ subtree: true }) ?? []).map((a) => a.finished)).then(quitar, quitar);
}

/**
 * Finko abierto dos veces: si en la otra ventana ya se terminó, esta se pone al
 * día. Antes seguía con su copia vieja y borraba lo que se llenó allá (ADR 385 D6).
 */
function _enOtraVentana(e) {
  if (e.key !== STORAGE_KEY || !e.newValue || !('open' in (_overlay()?.dataset ?? {}))) return;
  let otra;
  try { otra = JSON.parse(e.newValue); } catch { return; }
  if (S.onboarded ? otra.cuentas?.length > (S.cuentas ?? []).length : otra.onboarded) location.reload();
}

/** La ventana que estaba encima al apretar la tecla. */
let _arriba = null;

/** El último toque, y si desde entonces cambió la pantalla. */
let _toque = null;

/**
 * Un toque doble no hace dos cosas (ADR 378 D2): el segundo caía en lo que
 * apareció debajo del dedo, y al tocar dos veces "Continuar" se abría un banco.
 */
function _soltarDobleToque(e) {
  const t = _toque;
  _toque = { x: e.clientX, y: e.clientY, cuando: e.timeStamp, cambio: false };
  // Con el teclado (detail 0) no hay dedo que caiga en otro lado.
  if (!t?.cambio || !e.detail || e.timeStamp - t.cuando > 400 || Math.hypot(e.clientX - t.x, e.clientY - t.y) > 24) return;
  e.preventDefault();
  e.stopImmediatePropagation();
}

const _cambioLaPantalla = () => { if (_toque) _toque.cambio = true; };

function _abrir() {
  const overlay = _overlay();
  if (!overlay) return;
  // Solo se sale contestando: ni deslizar hacia abajo, ni Escape, ni el atrás
  // la cierran (ADR 346 D5).
  overlay.dataset.bloqueante = '';
  if (!('open' in overlay.dataset)) abrirModal(overlay);
  overlay.addEventListener('submit', _alEnviar);
}

/**
 * El atrás del sistema y Escape devuelven un paso; en el nombre, que es el
 * primero, no hacen nada. Con otra hoja encima, la que se cierra es esa.
 */
function _atras(e) {
  const overlay = _overlay();
  if (!overlay) return;
  if (_arriba !== overlay) {
    // Ya se cerró la de encima: que la misma tecla no llegue al vigía de esta.
    if (e.isTrusted && 'open' in overlay.dataset) e.preventDefault();
    return;
  }
  // Una sola vez: sin esto, la tecla también dispara el vigía del atrás.
  e.preventDefault();
  if (overlay.querySelector('#form-nube-codigo-nino')) cerrarHojaCodigo();
  else if (overlay.querySelector('.pu-hoja--leer')) _cerrarLeer();
  else if (overlay.querySelector('.pu-otros')) _cerrarOtros();
  else if (overlay.querySelector('#form-lugares, #form-onboarding-nino')) _volver();
  else return;
  permitirAtras();
}

/**
 * Un paso atrás. Con un lugar abierto, a los lugares; lo que quedó sin terminar no se guarda
 * (ADR 378 D3). Borrar el valor y volver es como se quita un lugar: se dice y se deshace (ADR 408 D5).
 */
function _volver() {
  const b = _borrador();
  if (document.getElementById('form-lugares') && _vuelveALosLugares(b)) {
    const quedaFuera = faltaEnBorrador(b) !== null;
    _anotarBorrador(quedaFuera ? quitarLugar(b, b.abierto) : { ...b, abierto: null });
    _pintarLugares();
    if (quedaFuera && _comoEstaba) _ofrecerDeshacer(_comoEstaba);
  } else if (_desdeInicio) _dejarParaDespues();
  else {
    // Quien ya aceptó y vuelve ve su nombre y la casilla como los dejó.
    if (S.onboarded) _paso1 = { nombre: S.perfil?.nombre ?? '', acepto: true, nino: false };
    _pintarNombre();
  }
}

/** Quien tocó un solo lugar en Inicio, o lo abrió para registrar algo, vuelve allá. */
const _vuelveALosLugares = (b) => b.abierto !== null && (!_desdeInicio || b.lugares.length > 1);

/** Un vigía del atrás sirve una sola vez: se arma en cada paso que tenga uno anterior. */
export function permitirAtras() {
  const overlay = _overlay();
  overlay.toggleAttribute('data-atras', overlay.querySelector('#form-lugares, #form-onboarding-nino, #form-nube-codigo-nino, .pu-hoja--leer') != null);
  vigilarHoja(overlay.querySelector('.modal'));
}

/** Pinta una pantalla y lleva el foco a su título, o a lo que falta. */
function _pintar(html, foco) {
  const cuerpo = _cuerpo();
  if (!cuerpo) return;
  _overlay().classList.remove('kid-piel');
  _overlay().classList.add('primer-uso');
  // La página de atrás no se mueve mientras se pregunta (ADR 346).
  document.documentElement.dataset.primerUso = '';
  cuerpo.innerHTML = html;
  _cambioLaPantalla();
  permitirAtras();
  _acomodarNombre(cuerpo.querySelector('#onboarding-nombre'));
  _acomodarGusto();
  const el = cuerpo.querySelector(foco);
  el?.focus({ preventScroll: el.tabIndex < 0 });
  if (el?.tabIndex < 0) _overlay().scrollTop = 0;
}

// ── 1. EL NOMBRE ─────────────────────────────────────────────────

const _NO_ES_NOMBRE = { correo: 'Es un correo.', numero: 'Es un número.', letras: 'Ahí no hay letras.', mensaje: 'Es un mensaje.' };

/** En la del niño, en un celular pequeño no cabe la frase de abajo: ahí Tino se presenta en el saludo (ADR 386). */
const _saludoDeTino = (nombre, nino) => (_aQuien(nombre) ? saludo(_aQuien(nombre)) : nino ? '¡Hola<span class="pu-globo__soy" aria-hidden="true">, soy Tino</span>!' : '¡Hola! Soy Tino');

/** El sol o la luna: el estilo muestra el que va con el tema, y su texto dice a cuál pasa. */
const _HTML_TEMA = `<button type="button" class="pu__tema" data-action="onboarding-tema"><span>${SOL}<span class="sr-only">Cambiar a tema oscuro</span></span><span>${LUNA}<span class="sr-only">Cambiar a tema claro</span></span></button>`;

/** El cuerpo y, por delante del cuadro, la mano. El estilo pone el dibujo de día o el de noche. */
const _HTML_TINO = '<span class="pu__tino" data-pose="balcon" aria-hidden="true"><i></i><i></i></span>';

/**
 * La primera pantalla (ADR 324): Tino saluda y, debajo, todo lo que se toca.
 * @param {{ nombre?: string, acepto?: boolean, nino?: boolean, falta?: Array<'nombre' | 'casilla'>, conSalidas?: boolean }} [d]
 *   `conSalidas`: los enlaces al niño y al código, que sobran cuando la
 *   persona ya aceptó y solo volvió a corregir su nombre.
 * @returns {string}
 */
export function htmlPasoNombre({ nombre = '', acepto = false, nino = false, falta = [], conSalidas = true } = {}) {
  const doc = (id, texto) => `<button type="button" data-action="abrir-legal" data-doc="${id}">${texto}</button>`;
  const t = nino
    ? { titulo: '¿Cómo se llama?', campo: 'Escribe solo su nombre', ejemplo: 'Su nombre', tino: 'Soy Tino. Este Finko es para un niño.', falta: 'Escribe su nombre para seguir.',
        acepto: 'Soy su mamá, papá o quien lo cuida, y acepto los términos y el tratamiento de sus datos',
        aceptar: 'Toca aquí para decir que lo cuidas y aceptar los términos', datos: 'Sus datos' }
    : { titulo: '¿Cómo te llamas?', campo: '¿Cómo te llamas?', ejemplo: 'Tu nombre', tino: 'Te ayudo con tu dinero', falta: 'Escribe tu nombre para seguir',
        acepto: 'Acepto los términos y el tratamiento de mis datos',
        aceptar: 'Toca aquí para aceptar los términos', datos: 'Mis datos' };
  const faltaNombre = falta.includes('nombre');
  const otro = noEsNombre(nombre);
  const pideNombre = otro ? `${_NO_ES_NOMBRE[otro]} Escribe ${otro === 'mensaje' ? 'solo ' : ''}${nino ? 'su nombre.' : 'tu nombre'}` : t.falta;
  const faltaCasilla = falta.includes('casilla');
  const titulo = `<h2 class="pu__titulo" id="onboarding-titulo" tabindex="-1">${t.titulo}</h2>`;
  return `
    <form class="pu pu--nombre${nino ? '' : ' pu--saludo pu--paisaje'}" id="form-onboarding" novalidate>
      <div class="pu-llegada">
        <p class="pu-llegada__marca"><span class="pu__marca" aria-hidden="true">${isotipo({ metal: true })}</span><b>Finko</b></p>
        <p class="pu-globo"><b id="onboarding-saludo" data-largo="${largoDelSaludo(_aQuien(nombre))}">${_saludoDeTino(nombre, nino)}</b><span>${t.tino}</span></p>
        ${nino ? htmlTinoSol('saluda', { tamano: 300, clase: 'pu__tino' }) : `${titulo}${_HTML_TINO}${_HTML_TEMA}`}
      </div>
      <div class="pu-cuadro">
        ${nino ? titulo : ''}
        <section class="pu-nombre">
          <label for="onboarding-nombre">${t.campo}</label>
          ${faltaNombre ? htmlFalta('onboarding-falta-nombre', pideNombre, 'aviso-sombrero') : ''}
          <textarea id="onboarding-nombre" name="nombre" rows="1" maxlength="${nino ? NOMBRE_MAX : 60}" placeholder="${t.ejemplo}"
                    autocomplete="${nino ? 'off' : 'given-name'}" autocapitalize="words" spellcheck="false" enterkeyhint="next"
                    aria-required="true"${faltaNombre ? ' aria-invalid="true" aria-describedby="onboarding-falta-nombre"' : ''}>${esc(nombre)}</textarea>
          ${nino ? '' : `<span class="pu-nombre__ejemplo" aria-hidden="true">${t.ejemplo}</span>`}
        </section>
        <section class="pu-casilla${faltaCasilla ? ' pu-casilla--falta' : ''}">
          <label class="pu-aceptar">
            <input type="checkbox" class="sr-only" name="acepto" id="onboarding-acepto" aria-required="true"${acepto ? ' checked' : ''}${faltaCasilla ? ' aria-invalid="true" aria-describedby="onboarding-falta-casilla"' : ''} />
            <span class="pu-casilla__marca" aria-hidden="true">${icon('check')}</span>
            <span class="pu-aceptar__texto">${t.acepto}</span>
            ${faltaCasilla ? `<span class="pu-aceptar__texto" id="onboarding-falta-casilla" role="alert">${t.aceptar}</span>` : ''}
          </label>
          ${nino
    ? `<div class="pu-leer">${doc('terminos-y-condiciones', 'Términos')}${doc('tratamiento-de-datos-personales', t.datos)}${doc('politica-de-privacidad', 'Privacidad')}</div>`
    : '<button type="button" class="pu-leer-uno" data-action="onboarding-leer" aria-label="Leer lo que aceptas" aria-haspopup="dialog">Leer</button>'}
        </section>
        ${nino ? '' : `<div class="pu-docs">${doc('terminos-y-condiciones', 'Términos y condiciones')}${doc('tratamiento-de-datos-personales', 'Tratamiento de mis datos')}${doc('politica-de-privacidad', 'Política de privacidad')}</div>`}
        <div class="pu__pie">
          <button type="submit" class="pu-boton">Continuar</button>
        </div>
      ${conSalidas ? `
      <div class="pu__salidas">
        <button type="button" class="pu-enlace pu-enlace--suave" data-action="${nino ? 'onboarding-adulto' : 'onboarding-nino'}">${nino ? 'Es para mí' : 'Es para un niño'}</button>
        <button type="button" class="pu-enlace pu-enlace--suave" data-action="nube-codigo-nino">Tengo un código familiar</button>
      </div>` : ''}
      </div>
    </form>
    <div id="onboarding-hoja"></div>`;
}

function _pintarNombre(falta = []) {
  _desdeInicio = false;
  const foco = falta[0] === 'nombre' ? '#onboarding-nombre' : falta[0] === 'casilla' ? '#onboarding-acepto' : '#onboarding-titulo';
  _pintar(htmlPasoNombre({ ..._paso1, falta, conSalidas: !S.onboarded }), foco);
}

function _leerPaso1() {
  const form = document.getElementById('form-onboarding');
  if (!form) return;
  _paso1.nombre = conMayuscula(String(form.elements.nombre.value).replace(/\s+/g, ' ').trim());
  _paso1.acepto = form.elements.acepto.checked;
}

/** "Es para un niño" y "Es para mí": quien acepta cambia, así que la casilla se marca de nuevo. */
function _cambiarPara(nino) {
  _leerPaso1();
  _paso1 = { nombre: nino ? _paso1.nombre.slice(0, NOMBRE_MAX) : _paso1.nombre, acepto: false, nino };
  _pintarNombre();
}

function _enviarNombre() {
  _leerPaso1();
  const falta = [(!_paso1.nombre || noEsNombre(_paso1.nombre)) && 'nombre', !_paso1.acepto && 'casilla'].filter(Boolean);
  if (falta.length) {
    const conDedo = 'teclado' in document.documentElement.dataset;
    _pintarNombre(falta);
    // Quien viene del teclado del celular no necesita la línea del foco (ADR 392 D12).
    document.querySelector('.pu-aceptar')?.toggleAttribute('data-con-dedo', conDedo);
    return;
  }
  if (_paso1.nino) { empezarCaminoNino(_paso1.nombre); permitirAtras(); return; }

  if (!S.config || typeof S.config !== 'object') S.config = {};
  S.perfil.nombre = _paso1.nombre;
  if (!S.onboarded) {
    registrarAceptacion();
    S.onboarded = true;
    // Desde aquí corre el aviso de respaldo atrasado (ADR 043 D2.2).
    S.config.primerUsoISO = hoy();
    S.config.nivel = NIVEL_AL_EMPEZAR;
    S.config.primerUso = { lugares: [], abierto: null };
    EventBus.emit('onboarding:completado');
  }
  save();
  renderAll();
  _pintarLugares();
}

/** Achica la letra de `el` desde su tamaño hasta que `cabe` diga que sí, sin bajar de `minimo`. */
function _achicar(el, minimo, cabe) {
  el.style.fontSize = '';
  let px = Math.floor(parseFloat(getComputedStyle(el).fontSize));
  while (!cabe(px) && px > minimo) { px -= 1; el.style.fontSize = `${px}px`; }
}

/**
 * En el teléfono el nombre se lee siempre completo (ADR 407 D3): en un renglón mientras la letra
 * no baje de 20 px; si no cabe, en varios. Nunca de menos de 16: el iPhone acercaría la pantalla.
 */
function _acomodarNombre(campo) {
  if (!campo) return;
  if (!campo.closest('.pu--saludo') || !window.matchMedia?.('(max-width: 1023px)').matches) { campo.style.fontSize = ''; _ajustarNombre(campo); return; }
  const caja = parseFloat(getComputedStyle(campo.parentElement).minHeight) - 12;
  let alto = 0;
  const medir = () => { campo.style.height = '0'; alto = campo.scrollHeight; return alto; };
  let unRenglon = false;
  _achicar(campo, 20, (px) => { unRenglon = medir() < px * 1.8; return unRenglon; });
  if (!unRenglon) _achicar(campo, 16, (px) => px <= 22 && medir() <= caja);
  campo.style.height = `${alto}px`;
  _acomodarSaludo(document.getElementById('onboarding-saludo'));
}

/** El saludo no toca el logo ni la esquina, y un nombre no se parte: si ni pequeño cabe, saluda sin él. */
function _acomodarSaludo(b, corto = '¡Hola!') {
  const cabe = () => b.scrollWidth <= b.clientWidth + 1 && b.scrollHeight <= b.clientHeight + 1;
  _achicar(b, 14, cabe);
  if (cabe()) return;
  b.textContent = corto;
  b.style.fontSize = '';
}

/** El de los lugares, igual; al girar el celular vuelve a probar con el nombre (ADR 409 D3). */
function _acomodarGusto() {
  const b = document.querySelector('#onboarding .pu--anota .pu-globo > b');
  if (!b) return;
  b.textContent = b.dataset.completo ??= b.textContent;
  _acomodarSaludo(b, '¡Mucho gusto!');
}

/** El campo crece con el nombre, hasta cuatro renglones, y la letra baja si es largo. */
function _ajustarNombre(campo) {
  const n = campo.value.length;
  campo.dataset.largo = n > 22 ? 'largo' : n > 12 ? 'medio' : 'corto';
  campo.style.height = 'auto';
  campo.style.height = `${campo.scrollHeight}px`;
}

/** Cierra la hoja del código de la familia (config/nube.js). */
export function cerrarHojaCodigo() {
  const hoja = document.getElementById('onboarding-hoja');
  cerrarTecladoFlotante();
  if (hoja) hoja.innerHTML = '';
  permitirAtras();
  document.getElementById('form-onboarding')?.removeAttribute('inert');
  document.querySelector('#onboarding [data-action="nube-codigo-nino"]')?.focus();
}

/**
 * Los tres documentos que se aceptan (ADR 392 D5). Al cerrar uno se vuelve a
 * esta hoja: `abrir-legal` abre su ventana encima.
 */
export function htmlLeer() {
  const doc = (id, texto) => `<button type="button" class="pu-leer-doc" data-action="abrir-legal" data-doc="${id}">${texto}</button>`;
  return `
    <div class="pu-velo" data-action="onboarding-leer-cerrar"></div>
    <section class="pu-hoja pu-hoja--codigo pu-hoja--leer" role="dialog" aria-labelledby="onboarding-leer-titulo">
      <div class="pu-hoja__cabeza">
        <h2 id="onboarding-leer-titulo" tabindex="-1">Lo que aceptas</h2>
        <button type="button" class="pu-hoja__cerrar" data-action="onboarding-leer-cerrar" aria-label="Cerrar">${icon('x')}</button>
      </div>
      ${doc('terminos-y-condiciones', 'Términos y condiciones')}
      ${doc('tratamiento-de-datos-personales', 'Tratamiento de mis datos')}
      ${doc('politica-de-privacidad', 'Política de privacidad')}
    </section>`;
}

function _abrirLeer() {
  document.getElementById('onboarding-hoja').innerHTML = htmlLeer();
  document.getElementById('form-onboarding').inert = true;
  document.getElementById('onboarding-leer-titulo').focus();
  _cambioLaPantalla();
  permitirAtras();
}

function _cerrarLeer() {
  document.getElementById('onboarding-hoja').innerHTML = '';
  document.getElementById('form-onboarding').inert = false;
  permitirAtras();
  document.querySelector('#onboarding [data-action="onboarding-leer"]')?.focus();
}

// ── 2. DÓNDE TIENES TU DINERO ────────────────────────────────────

const _borrador = () => leerBorrador(S.config?.primerUso);

function _anotarBorrador(b) {
  S.config.primerUso = b;
  save();
}

/** El lugar abierto, con el valor que ya traía, o null si es nuevo. */
let _comoEstaba = null;

function _recordarElAbierto() {
  const b = _borrador();
  _comoEstaba = b.lugares.find(l => l.id === b.abierto && l.monto !== null) ?? null;
}

function _abrirLugar(id) {
  _anotarBorrador(abrirLugar(_borrador(), id));
  _recordarElAbierto();
}

/** Termina el lugar abierto, o pregunta lo que falta. `sigue`: lo que se quería hacer. */
function _terminado(sigue) {
  let b = _borrador();
  // No tener nada es normal: no hay que escribir el 0 (ADR 408 D3).
  if (faltaEnBorrador(b) === 'monto') {
    b = { ...b, lugares: b.lugares.map(l => (l.id === b.abierto ? { ...l, monto: 0 } : l)) };
    _anotarBorrador(b);
  }
  const falta = faltaEnBorrador(b) ?? dudaEnBorrador(b);
  if (!falta) return true;
  _alResponder = sigue;
  _pintarLugares({ falta });
  return false;
}

/** Lo que se quería hacer cuando Finko preguntó por un valor raro. */
let _alResponder = null;

function _responder(mil) {
  _anotarBorrador(responderDuda(_borrador(), mil));
  _alResponder?.();
}

function _pintarLugares({ falta = null, fallo = false } = {}) {
  const b = _borrador();
  const duda = falta === 'poco' || falta === 'mucho';
  const campo = b.abierto && (duda ? 'duda' : falta ?? (b.abierto.startsWith('otro') && !b.lugares.find(l => l.id === b.abierto).nombre ? 'nombre' : 'monto'));
  _pintar(
    htmlPasoLugares(b, { nombre: S.perfil?.nombre, volver: _vuelveALosLugares(b) ? 'Los lugares' : _pedido?.volver ?? (_desdeInicio ? 'Inicio' : 'Tu nombre'), falta, fallo, pedido: _pedido }),
    campo && !fallo ? `#lugar-${campo}` : '#lugares-titulo',
  );
}

/** Lo que se empezó a escribir y quedó sin nombre o sin monto se termina antes de seguir. */
function _quedaAMedias(sigue) {
  const b = _borrador();
  const abierto = b.lugares.find(l => l.id === b.abierto);
  if (!abierto || (abierto.monto === null && !abierto.nombre.trim())) return false;
  return !_terminado(sigue);
}

function _tocarLugar(id) {
  if (_quedaAMedias(() => _tocarLugar(id))) return;
  _abrirLugar(id);
  _pintarLugares();
}

/** Quitar un lugar se deshace (ADR 385 D3). */
function _ofrecerDeshacer(l) {
  // Mientras dura, el saludo y la frase que quedan debajo no se ven a medias (ADR 409 D8).
  const avisa = (si) => _overlay()?.toggleAttribute('data-avisa', si);
  avisa(true);
  mostrarToast({
    alCerrar: () => avisa(false),
    titulo: `Quitaste ${nombreDelLugar(l)}`, lugar: { banco: bancoDelLugar(l) }, detalle: `Tenía ${f(l.monto)}`,
    accion: { texto: 'Deshacer', alTocar: () => {
      const b = _borrador();
      if (!document.getElementById('form-lugares') || b.lugares.some(x => x.id === l.id)) return;
      _anotarBorrador({ ...b, lugares: [...b.lugares, l] });
      _pintarLugares();
    } },
  });
}

/** Termina el lugar abierto y vuelve a mostrar los demás. */
function _agregarOtro() {
  if (!_terminado(_agregarOtro)) return;
  _anotarBorrador({ ..._borrador(), abierto: null });
  _pintarLugares();
}

/** "Otro lugar": más bancos en una hoja, sobre la misma pantalla. */
function _abrirOtros() {
  if (_quedaAMedias(_abrirOtros)) return;
  document.getElementById('onboarding-hoja').innerHTML = htmlOtrosLugares(_borrador().lugares);
  document.getElementById('form-lugares').setAttribute('inert', '');
  _cambioLaPantalla();
  document.getElementById('otros-titulo').focus();
}

function _cerrarOtros() {
  document.getElementById('onboarding-hoja').innerHTML = '';
  _cambioLaPantalla();
  document.getElementById('form-lugares').removeAttribute('inert');
  document.querySelector('#onboarding [data-action="lugar-otros"]')?.focus();
}

/** Desde los lugares de Inicio: la misma pantalla, con el que se tocó abierto, o la hoja de los demás. */
function _abrirDesdeInicio(id) {
  _desdeInicio = true;
  if (id) _abrirLugar(id);
  _abrir();
  _pintarLugares();
  if (!id) _abrirOtros();
}

/** Lo mismo, porque se va a registrar algo: al guardar sigue con eso, y la flecha vuelve a donde estaba. */
export function abrirParaRegistrar(pedido) {
  _desdeInicio = true;
  _pedido = pedido;
  const id = lugarDelBanco(pedido.banco);
  // El de siempre empieza por la pregunta; lo que se dejó escrito sigue en la lista.
  if (id) _abrirLugar(id);
  else _anotarBorrador({ ..._borrador(), abierto: null });
  _abrir();
  _pintarLugares();
}

/** Lo que faltaba ya está: se va su aviso. */
function _quitarFalta(campo) {
  document.getElementById(campo.getAttribute('aria-describedby') ?? '')?.remove();
  campo.removeAttribute('aria-invalid');
  campo.removeAttribute('aria-describedby');
  campo.closest('.pu-casilla--falta')?.classList.remove('pu-casilla--falta');
}

function _alEscribir(e) {
  const campo = e.target;
  _toque = null; // quien escribió ya vio la pantalla nueva
  if (campo.closest('#form-onboarding') && campo.hasAttribute('aria-invalid') && (campo.type === 'checkbox' ? campo.checked : campo.value.trim() && !noEsNombre(campo.value))) _quitarFalta(campo);
  if (campo.id === 'onboarding-nombre') {
    const b = document.getElementById('onboarding-saludo');
    b.innerHTML = _saludoDeTino(campo.value, _paso1.nino);
    b.dataset.largo = largoDelSaludo(_aQuien(campo.value));
    _acomodarNombre(campo);
    return;
  }
  if (campo.id !== 'lugar-monto' && campo.id !== 'lugar-nombre') return;
  // Un lugar no arranca debiendo: el menos que trae un valor pegado se quita.
  if (campo.id === 'lugar-monto' && campo.value.includes('-')) campo.value = campo.value.replace(/-/g, '');
  // Un número larguísimo no pasa de lo que cabe (ADR 382 D5).
  const digitos = campo.id === 'lugar-monto' ? miles(campo.value).split(',')[0].replace(/\D/g, '') : '';
  if (digitos.length > DIGITOS_MAX) campo.value = miles(digitos.slice(0, DIGITOS_MAX));
  if (campo.id === 'lugar-monto' && document.getElementById('lugar-duda')) {
    document.getElementById('lugar-duda').remove();
    _quitarFalta(campo);
  }
  if (campo.hasAttribute('aria-invalid') && campo.value.trim()) _quitarFalta(campo);
  const b = _borrador();
  const lugar = b.lugares.find(l => l.id === b.abierto);
  if (!lugar) return;
  if (campo.id === 'lugar-nombre') lugar.nombre = campo.value;
  else lugar.monto = desdeMiles(campo.value);
  _anotarBorrador(b);

  // Solo lo que depende de lo escrito: repintar todo cerraría el teclado.
  campo.closest('.pu-monto')?.setAttribute('data-largo', largoDelMonto(lugar.monto));
  const nota = document.getElementById('lugar-nota');
  nota.innerHTML = notaDelMonto(b, lugar.id, _pedido);
  nota.hidden = !nota.textContent;
  if (campo.id !== 'lugar-nombre') return;
  const pregunta = preguntaDelLugar(b, lugar.id, _pedido);
  const titulo = document.getElementById('lugares-titulo');
  titulo.textContent = pregunta;
  titulo.style.setProperty('--letras', letrasDeLaPregunta(pregunta));
  document.querySelector('.pu-valor__pregunta').textContent = pregunta;
}

function _enviarLugares() {
  if (!_terminado(_enviarLugares)) return;
  const b = _borrador();
  // Un lugar cerrado siempre está completo salvo que venga de un borrador viejo o de volver sin contestar.
  const pendiente = b.lugares.find(l => l.monto === null || dudaEnLugar(l));
  if (pendiente) {
    _tocarLugar(pendiente.id);
    if (pendiente.monto !== null) _terminado(_enviarLugares);
    return;
  }
  const antes = new Set((S.cuentas ?? []).map(c => c.id));
  if (!guardarLugares({ ...b, abierto: null }, _pedido)) { _pintarLugares({ fallo: true }); return; }
  const nuevas = S.cuentas.filter(c => !antes.has(c.id));
  const paga = b.lugares.findIndex(l => l.id === elQuePaga(b, _pedido));
  _entrar(alListo => alListo(nuevas[paga].id));
}

/** Lo escrito se queda: vuelve al tocar un lugar en Inicio. */
function _dejarParaDespues() {
  _anotarBorrador({ ..._borrador(), despues: true });
  _entrar();
}

// ── ENTRAR ───────────────────────────────────────────────────────

function _alEnviar(e) {
  e.preventDefault();
  const form = /** @type {HTMLFormElement} */ (e.target);
  if (form.id === 'form-onboarding') _enviarNombre();
  else if (form.id === 'form-lugares') _enviarLugares();
  else manejarFormNino(form);
}

/** @param {(alListo: (cuentaId: string) => void) => void} [listo] Con el lugar ya guardado. */
function _entrar(listo) {
  const pedido = _pedido;
  _pedido = null;
  _desdeInicio = false;
  const overlay = _overlay();
  _cambioLaPantalla();
  if (overlay) cerrarModal(overlay);
  overlay?.removeAttribute('data-bloqueante');
  overlay?.removeAttribute('data-atras');
  overlay?.classList.remove('primer-uso');
  delete document.documentElement.dataset.primerUso;
  renderAll();
  if (pedido) { if (listo) listo(pedido.alListo); else pedido.alVolver?.(); return; }
  _arrancarArriba();
  announce(`Hola, ${S.perfil?.nombre ?? ''}. Este es tu Inicio.`);
}

/**
 * Inicio arranca arriba (ADR 226 D2). En el teléfono, el teclado podía dejar
 * la página corrida al cerrarse: se suelta el foco del campo y se salta a 0,
 * otra vez en el cuadro siguiente por si el teclado termina de bajar después.
 */
function _arrancarArriba() {
  const activo = document.activeElement;
  if (activo?.matches?.('input, textarea, select')) activo.blur();
  const saltar = () => window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
  saltar();
  window.requestAnimationFrame?.(saltar);
}
