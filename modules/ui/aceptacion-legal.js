/**
 * aceptacion-legal.js - aceptación obligatoria versionada del paquete legal (LEG.2).
 *
 * Contrato:
 * - `renderBloqueAceptacion()` es el fragmento compartido (los documentos y la
 *   casilla): lo usan el gate independiente de esta misma pantalla
 *   (usuario existente cuya versión aceptada quedó vieja) y el adulto que
 *   recibe un teléfono de niño. El usuario nuevo tiene su propia casilla.
 * - `initAceptacionLegal()` solo actúa sobre usuarios YA onboarded: un usuario
 *   nuevo resuelve la aceptación dentro del wizard (onboarding.js), no acá.
 * - El overlay `#aceptacion-legal` es bloqueante (`data-bloqueante`, ver
 *   actions.js): sin botón de cerrar y el Escape global lo ignora, porque
 *   "obligatoria" significa que no hay forma de seguir usando la app sin
 *   aceptar la versión vigente.
 */

import { S, EventBus } from '../core/state.js';
import { save } from '../core/storage.js';
import { abrirModal, cerrarModal } from './modales.js';
import { announce } from '../infra/a11y.js';
import { hoy } from '../infra/utils.js';
import { icon } from '../infra/icons.js';
import { VERSION_LEGAL, CAMBIOS_LEGALES } from '../dominio/config/legal.js';
import { mostrarNovedadesSiHay } from './novedades.js';

/**
 * true si el usuario ya completó el onboarding pero no aceptó la versión
 * vigente del paquete legal (nunca aceptó ninguna, o aceptó una anterior).
 * Un usuario nuevo (S.onboarded === false) no cuenta acá: acepta en la
 * primera pantalla, ver onboarding.js.
 * @returns {boolean}
 */
export function faltaAceptarLegal() {
  if (!S.onboarded) return false;
  const aceptado = S.config?.legalAceptado;
  // LEG.3: en el teléfono de un niño aceptó un adulto por él (ADR 271 D6);
  // una versión nueva no se le pide al niño.
  if (aceptado?.via === 'nino') return false;
  return !aceptado || aceptado.version !== VERSION_LEGAL;
}

/** Cada cosa con su color, el mismo en la frase y en el botón que la explica (ADR 398 D13). */
const _iconoDe = (id, color) => `<span class="acepta__icono" style="color:var(--fk-parte-${color}-fuerte)">${icon(id)}</span>`;

const _DOCS = {
  terminos: ['doc', 'movimientos', 'Términos de uso'],
  'tus-datos': ['lock', 'fondo', 'Tus datos'],
};

/** El botón que abre un documento, con su ícono. */
export function botonDoc(id) {
  const [icono, color, titulo] = _DOCS[id];
  return `<button type="button" class="pu-leer-doc" data-action="abrir-legal" data-doc="${id}" aria-haspopup="dialog">${_iconoDe(icono, color)}${titulo}</button>`;
}

/**
 * Fragmento HTML compartido: los dos documentos para leer y la casilla de
 * "¿Cómo te llamas?" (ADR 398 D11). Sin `<form>` propio: cada llamador lo
 * envuelve en el suyo.
 * @returns {string}
 */
export function renderBloqueAceptacion() {
  return `
    <div class="acepta__docs">${botonDoc('terminos')}${botonDoc('tus-datos')}</div>
    <section class="pu-casilla">
      <label class="pu-aceptar">
        <input type="checkbox" class="sr-only" name="acepto" aria-required="true" />
        <span class="pu-casilla__marca" aria-hidden="true">${icon('check')}</span>
        <span class="pu-aceptar__texto">Acepto los términos y el tratamiento de mis datos</span>
      </label>
    </section>`;
}

/**
 * true si la casilla está marcada. Si no, la señala con su frase, como en
 * "¿Cómo te llamas?", hasta que se toque.
 * @param {HTMLFormElement} form
 * @returns {boolean}
 */
export function casillaAceptada(form) {
  const casilla = form.querySelector('[name="acepto"]');
  if (casilla?.checked) return true;
  const pieza = casilla?.closest('.pu-casilla');
  if (pieza && !pieza.classList.contains('pu-casilla--falta')) {
    pieza.classList.add('pu-casilla--falta');
    casilla.setAttribute('aria-invalid', 'true');
    pieza.querySelector('.pu-aceptar').insertAdjacentHTML('beforeend', '<span class="pu-aceptar__texto" role="alert">Toca aquí para aceptar los términos</span>');
    casilla.addEventListener('change', () => {
      pieza.classList.remove('pu-casilla--falta');
      casilla.removeAttribute('aria-invalid');
      pieza.querySelector('[role="alert"]').remove();
    }, { once: true });
  }
  casilla?.focus();
  return false;
}

/**
 * Marca S.config.legalAceptado con la versión vigente y la fecha de hoy.
 * No hace save() ni cierra ningún overlay: cada llamador decide cuándo.
 */
export function registrarAceptacion() {
  if (!S.config || typeof S.config !== 'object') S.config = {};
  S.config.legalAceptado = { version: VERSION_LEGAL, fecha: hoy() };
}

/**
 * El camino del niño (ADR 271 D6): quien lo cuida acepta por él en la primera
 * pantalla. `via: 'nino'` lo distingue de la aceptación de un adulto para sí
 * mismo; el gate solo mira la versión, así que al niño no le salta. No hace
 * save().
 */
export function registrarAvisoNino() {
  if (!S.config || typeof S.config !== 'object') S.config = {};
  S.config.legalAceptado = { version: VERSION_LEGAL, fecha: hoy(), via: 'nino' };
}

/**
 * Inicializa el gate independiente para usuarios ya onboarded. No-op si no
 * hace falta (usuario al día o todavía no completó el onboarding).
 */
export function initAceptacionLegal() {
  if (!faltaAceptarLegal()) return;

  const overlay = document.getElementById('aceptacion-legal');
  if (!overlay) return;

  const body = overlay.querySelector('#aceptacion-legal-body');
  if (body) {
    body.innerHTML = `
      <form id="form-aceptacion-legal" class="acepta" novalidate>
        <div class="acepta__cabeza">
          <svg class="sello-finko" aria-hidden="true"><use href="#id-isotipo-metal"/></svg>
          <h2 id="aceptacion-legal-titulo" tabindex="-1">Lo que cambió</h2>
        </div>
        <ul class="acepta__cambios" id="aceptacion-legal-cambio">${CAMBIOS_LEGALES.map(c => `<li>${_iconoDe(c.icono, c.color)}<span>${c.texto}</span></li>`).join('')}</ul>
        ${renderBloqueAceptacion()}
        <button type="submit" class="pu-boton">Aceptar y continuar</button>
      </form>`;
  }

  abrirModal(overlay);
  document.getElementById('aceptacion-legal-titulo')?.focus();
  overlay.addEventListener('submit', _onSubmitGate);
}

/** @param {SubmitEvent} e */
function _onSubmitGate(e) {
  e.preventDefault();
  const form = e.target;
  if (form.id !== 'form-aceptacion-legal') return;

  if (!casillaAceptada(form)) return;

  registrarAceptacion();
  save();
  EventBus.emit('legal:aceptado');

  const overlay = document.getElementById('aceptacion-legal');
  if (overlay) cerrarModal(overlay);

  announce('Gracias, quedó registrada tu aceptación.');
  mostrarNovedadesSiHay();
}
