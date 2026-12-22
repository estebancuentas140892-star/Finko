/**
 * copia.js - guardar una copia y recuperarla en otro celular (Ubicarse,
 * ADR 274). Dos hojas del teléfono, que se abren desde Más, el buscador y
 * Ajustes:
 * - **Guardar una copia**: con o sin contraseña; al quedar guardada ofrece
 *   enviarla fuera del celular.
 * - **Recuperar tus datos**: se escoge el archivo, se escribe la contraseña si
 *   la tiene y Finko vuelve a abrir en Más con todo.
 *
 * El archivo, el PIN y el cifrado son de Ajustes (`config/index.js`).
 */

import { S } from '../core/state.js';
import { save } from '../core/storage.js';
import { announce } from '../infra/a11y.js';
import { validarContrasena, cifradoDisponible } from '../infra/cripto-respaldo.js';
import { icon } from '../infra/icons.js';
import { esc, hoy, formateadorFecha } from '../infra/utils.js';
import { guardarCopia, enviarCopia, puedeEnviarCopia, leerCopia, recuperarCopia } from '../dominio/config/index.js';
import { registrarAccion } from './actions.js';
import { esIOS } from './install-prompt.js';
import { abrirModal, cerrarModal } from './modales.js';
import { avisarEnMas, renderMas } from './menu-mas.js';

/** Dónde queda anotado, durante la recarga, de cuándo es lo que se recuperó. */
const CLAVE_RECUPERADA = 'fk_copia_recuperada';

/** La copia recién guardada, para poder enviarla. Se olvida al cerrar. */
let _copia = null;
/** El archivo escogido en "Recuperar tus datos". */
let _elegida = null;

/** "22 de diciembre de 2026". */
function _fecha(iso) {
  const [anio, mes, dia] = iso.split('-').map(Number);
  return formateadorFecha('es-CO', { day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(anio, mes - 1, dia));
}

const _el = (id) => document.getElementById(id);

// ── PIEZAS DE LAS DOS HOJAS ──────────────────────────────────────

const _htmlFallo = (titulo, texto) => `<div class="pu-fallo">${icon('alert')}<p><b>${titulo}</b>${texto}</p></div>`;

const _htmlBien = (titulo, texto) => `<div class="mas-aviso"><span class="mas-aviso__icono">${icon('check')}</span><p><b>${titulo}</b>${texto}</p></div>`;

/** Una contraseña que se puede mirar: así no hace falta escribirla dos veces. */
function _htmlClave(autocompletar, nota) {
  return `
      <div class="copia-clave">
        <label for="copia-clave">Contraseña de la copia</label>
        <div class="copia-clave__fila">
          <input type="password" id="copia-clave" autocomplete="${autocompletar}" autocapitalize="off" spellcheck="false" aria-describedby="copia-clave-nota copia-clave-error" />
          <button type="button" class="copia-clave__ver" data-action="copia-ver-clave" aria-pressed="false" aria-label="Ver la contraseña">${icon('eye')}</button>
        </div>
        <p id="copia-clave-nota">${nota}</p>
        <p id="copia-clave-error" class="copia-clave__error" role="alert"></p>
      </div>`;
}

function _errorDeClave(texto) {
  const campo = _el('copia-clave');
  _el('copia-clave-error').textContent = texto;
  campo?.setAttribute('aria-invalid', 'true');
  campo?.focus();
}

function _verClave(boton) {
  const campo = _el('copia-clave');
  const ver = campo.type === 'password';
  campo.type = ver ? 'text' : 'password';
  boton.setAttribute('aria-pressed', String(ver));
  boton.innerHTML = icon(ver ? 'eye-off' : 'eye');
}

/** Mientras se crea o se abre la copia (con contraseña tarda un momento). */
async function _ocupado(boton, texto, tarea) {
  const antes = boton.textContent;
  boton.disabled = true;
  boton.textContent = texto;
  try {
    return await tarea();
  } finally {
    boton.disabled = false;
    boton.textContent = antes;
  }
}

// ── GUARDAR UNA COPIA ────────────────────────────────────────────

function _pintarGuardar() {
  const conClave = S.config?.respaldoCifrado === true && cifradoDisponible();
  _el('copia-titulo').textContent = 'Guardar una copia';
  _el('copia-cuerpo').innerHTML = `
      <div id="copia-fallo" role="alert"></div>
      <p class="ini-hoja__nota">${esIOS()
    ? 'Finko pone todo lo que has anotado en un archivo. Tú eliges dónde guardarlo: tu correo, la nube o Archivos.'
    : 'Finko pone todo lo que has anotado en un archivo y lo guarda en este celular.'}</p>
      ${cifradoDisponible() ? `
      <label class="copia-fila" for="copia-con-clave">
        ${icon('lock')}
        <span class="copia-fila__textos"><b>Ponerle contraseña</b><span>Para que solo tú puedas abrirla</span></span>
        <span class="toggle"><input type="checkbox" role="switch" id="copia-con-clave"${conClave ? ' checked' : ''} /><span class="toggle__track" aria-hidden="true"></span></span>
      </label>` : ''}
      <div id="copia-clave-lugar"></div>`;
  _el('copia-pie').innerHTML = '<button type="submit" class="ini-boton ini-boton--dinero" id="copia-crear">Guardar la copia</button>';
  _pintarClave(conClave);
}

function _pintarClave(conClave) {
  _el('copia-clave-lugar').innerHTML = conClave
    ? _htmlClave('new-password', 'Apúntala. Sin ella nadie puede abrir la copia, ni Finko.') : '';
}

/** Es la misma preferencia del interruptor de Ajustes. */
function _alternarClave(el) {
  S.config = { ...S.config, respaldoCifrado: el.checked };
  save();
  _pintarClave(el.checked);
  if (el.checked) _el('copia-clave').focus();
}

function _pintarGuardada() {
  const iphone = esIOS();
  _el('copia-titulo').textContent = 'Tu copia quedó guardada';
  _el('copia-cuerpo').innerHTML = `
      ${iphone ? _htmlBien('Copia creada', 'Está donde la guardaste.') : _htmlBien('Está en Descargas', 'Desde hoy, en este celular.')}
      ${iphone ? '' : `<p class="ini-hoja__nota">Si pierdes el celular, la pierdes con él. ${puedeEnviarCopia(_copia) ? 'Envíala a otro lugar:' : 'Búscala en Descargas y envíala a tu correo.'}</p>`}
      ${!iphone && puedeEnviarCopia(_copia) ? `
      <button type="button" class="copia-fila" data-action="copia-enviar">
        ${icon('compartir')}
        <span class="copia-fila__textos"><b>Enviar la copia</b><span>A tu correo, a la nube o a otra app</span></span>
        ${icon('chevron-right')}
      </button>` : ''}
      <p class="ini-hoja__nota copia-donde">En un celular nuevo la recuperas en <b>Ajustes, Recuperar tus datos</b>.</p>`;
  _el('copia-pie').innerHTML = `<button type="button" class="ini-hoja__enlace" data-action="modal-close">${iphone ? 'Listo' : 'Más tarde'}</button>`;
  announce('Tu copia quedó guardada.');
}

function _abrirGuardar() {
  _copia = null;
  _pintarGuardar();
  abrirModal(_el('modal-copia'));
}

async function _guardar(e) {
  e.preventDefault();
  const boton = _el('copia-crear');
  if (!boton || boton.disabled) return;
  const campo = _el('copia-clave');
  const error = campo ? validarContrasena(campo.value) : null;
  if (error) { _errorDeClave(error); return; }
  const r = await _ocupado(boton, 'Guardando…', () => guardarCopia(campo?.value ?? null));
  if (r.como === 'cancelada') return;
  if (r.como === 'fallo') {
    _el('copia-fallo').innerHTML = _htmlFallo('No se guardó la copia', 'Puede que a tu celular le falte espacio. Libera un poco e intenta otra vez. Tus datos siguen aquí.');
    boton.textContent = 'Intentar otra vez';
    return;
  }
  _copia = r;
  _pintarGuardada();
  _el('modal-copia').querySelector('.modal__close').focus();
  renderMas();
}

async function _enviar() {
  const como = await enviarCopia(_copia);
  if (como === 'enviada') { cerrarModal(_el('modal-copia')); return; }
  if (como === 'no') announce('No se pudo abrir el menú de compartir. La copia sigue en Descargas.', 'assertive');
}

// ── RECUPERAR TUS DATOS ──────────────────────────────────────────

const _hayDatos = () => [S.cuentas, S.gastos, S.compromisos].some(lista => (lista ?? []).length > 0);

function _pintarRecuperar(fallo = '') {
  const c = _elegida;
  _el('recuperar-cuerpo').innerHTML = `
      <div id="recuperar-fallo" role="alert">${fallo}</div>
      ${c ? `
      <button type="button" class="copia-fila copia-fila--elegida" data-action="recuperar-escoger" aria-label="Copia de Finko${c.fecha ? `, ${_fecha(c.fecha)}` : ''}. Escoger otro archivo">
        ${icon('download')}
        <span class="copia-fila__textos"><b>Copia de Finko</b><span>${esc(c.fecha ? _fecha(c.fecha) : c.nombre)}</span></span>
        ${icon('check')}
      </button>
      ${c.cifrada ? _htmlClave('off', 'La que le pusiste cuando la guardaste.') : ''}`
    : '<p class="ini-hoja__nota">Escoge el archivo de tu copia. Puede estar en tu correo, en la nube o en Descargas.</p>'}
      ${_hayDatos() ? `<p class="ini-hoja__nota copia-reemplaza">${icon('alert')}<span>La copia reemplaza todo lo que hay hoy en este celular.</span></p>` : ''}`;
  _el('recuperar-pie').innerHTML = c
    ? '<button type="submit" class="ini-boton ini-boton--dinero" id="recuperar-crear">Recuperar mis datos</button>'
    : '<button type="button" class="ini-boton ini-boton--dinero" data-action="recuperar-escoger">Escoger el archivo</button>';
}

function _abrirRecuperar() {
  _elegida = null;
  _pintarRecuperar();
  abrirModal(_el('modal-recuperar'));
}

async function _escogido(input) {
  const archivo = input.files?.[0];
  input.value = '';
  if (!archivo) return;
  const copia = await leerCopia(archivo).catch(() => null);
  _elegida = copia && { ...copia, nombre: archivo.name };
  _pintarRecuperar(copia ? '' : _htmlFallo('Ese archivo no es una copia de Finko', 'Busca uno que se llame finko-backup.'));
  (_el('copia-clave') ?? _el('recuperar-crear') ?? _el('recuperar-pie').firstElementChild).focus();
}

const _FALLOS = {
  danada: ['Esta copia no se puede abrir', 'El archivo está dañado. Prueba con otra copia. Tus datos siguen aquí.'],
  espacio: ['No se recuperaron tus datos', 'A tu celular le falta espacio. Libera un poco e intenta otra vez.'],
};

async function _recuperar(e) {
  e.preventDefault();
  const boton = _el('recuperar-crear');
  if (!boton || boton.disabled) return;
  const campo = _el('copia-clave');
  if (campo && !campo.value) { _errorDeClave('Escribe la contraseña.'); return; }
  const como = await _ocupado(boton, 'Recuperando…', () => recuperarCopia(_elegida, campo?.value ?? ''));
  if (como === 'clave') { _errorDeClave('Esa contraseña no abre esta copia.'); return; }
  if (_FALLOS[como]) { _el('recuperar-fallo').innerHTML = _htmlFallo(..._FALLOS[como]); return; }
  if (como !== 'ok') return;
  try { globalThis.sessionStorage.setItem(CLAVE_RECUPERADA, _elegida.fecha || hoy()); } catch { /* sin aviso, pero con sus datos. */ }
  // Finko vuelve a abrir en Más: ahí se ve el total y dónde está todo.
  history.replaceState(null, '', '#mas');
  location.reload();
}

/** Tras la recarga: "Tus datos volvieron". */
function _avisarRecuperada() {
  let fecha = null;
  try {
    fecha = globalThis.sessionStorage.getItem(CLAVE_RECUPERADA);
    globalThis.sessionStorage.removeItem(CLAVE_RECUPERADA);
  } catch { /* sin sessionStorage no hay aviso. */ }
  if (!fecha) return;
  const texto = `Todo está como lo dejaste el ${_fecha(fecha)}.`;
  avisarEnMas({ titulo: 'Tus datos volvieron', texto });
  announce(`Tus datos volvieron. ${texto}`);
}

/** Se llama una sola vez desde bootstrap.js, después de `initMenuMas()`. */
export function initCopia() {
  registrarAccion('copia-abrir', _abrirGuardar);
  registrarAccion('copia-ver-clave', _verClave);
  registrarAccion('copia-enviar', _enviar);
  registrarAccion('recuperar-abrir', _abrirRecuperar);
  registrarAccion('recuperar-escoger', () => _el('recuperar-archivo').click());
  _el('copia-form')?.addEventListener('submit', _guardar);
  // `change` y no `data-action`: el toque delegado devolvería el interruptor.
  _el('copia-form')?.addEventListener('change', (e) => { if (e.target.id === 'copia-con-clave') _alternarClave(e.target); });
  _el('recuperar-form')?.addEventListener('submit', _recuperar);
  // Aquí no hay nada que perder al cerrar: no se pregunta "¿Salir sin guardar?".
  for (const id of ['copia-form', 'recuperar-form']) {
    for (const tipo of ['input', 'change']) _el(id)?.addEventListener(tipo, (e) => { delete e.currentTarget.closest('.modal-overlay').dataset.cambios; });
  }
  _el('recuperar-archivo')?.addEventListener('change', (e) => _escogido(e.target));
  _avisarRecuperada();
}
