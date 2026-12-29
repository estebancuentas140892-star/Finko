/**
 * a11y.js - utilidades de accesibilidad.
 *
 * - `announce`: notifica a screen readers sin interrumpir la UI.
 * - `trapFocus` / `releaseFocus`: ciclo de foco para modales (WCAG 2.4.3).
 * - `observarTrap`: avisa cuando se abre o se cierra un diálogo (todos pasan
 *   por el trap, también los que no usan `abrirModal`).
 */

import { ajustarCifrasAlPintar } from './cifra-que-cabe.js';

/** Suscriptores de `observarTrap`. */
const _observadores = new Set();

/**
 * Avisa a `fn` cada vez que un diálogo atrapa el foco (`fn(panel)`) o lo
 * suelta (`fn(null)`). Lo usa `ui/hojas.js` para que el atrás del sistema
 * cierre la hoja abierta (ADR 118).
 *
 * @param {(panel: HTMLElement | null) => void} fn
 * @returns {() => void} Cancela la suscripción.
 */
export function observarTrap(fn) {
  _observadores.add(fn);
  return () => _observadores.delete(fn);
}

/** Selector de todos los elementos interactivos dentro de un contenedor. */
// `a[href]` y no `[href]`: el `<use href>` de cada ícono SVG también tiene
// href, y el de la teja del título (ADR 123) quedaba primero; el foco de
// apertura caía en un dibujo que no lo recibe y se perdía en <body>.
const FOCUSABLE_SELECTOR = [
  'button:not([disabled])',
  'a[href]',
  'area[href]',
  'input:not([disabled])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
].join(', ');

/** Lo que recibe el foco de verdad: ni lo escondido ni lo que una hoja encima deja quieto (ADR 385 D7). */
const _alcanzables = (el) => [...el.querySelectorAll(FOCUSABLE_SELECTOR)]
  .filter(x => !x.closest('[inert]') && (x.checkVisibility?.({ visibilityProperty: true }) ?? true));

/** Elemento que tenía el foco antes de abrir el modal. */
let _prevFocus = null;

/** Contenedor del trap activo. */
let _trapEl = null;

// ── LIVE REGION ──────────────────────────────────────────────────

/**
 * Anuncia un mensaje a los screen readers sin cambiar el foco.
 * `polite` espera a que el lector termine; `assertive` interrumpe.
 *
 * @param {string} msg
 * @param {'polite' | 'assertive'} [politeness='polite']
 */
export function announce(msg, politeness = 'polite') {
  const region = _getOrCreateLiveRegion(politeness);
  // Vaciar primero para forzar re-anuncio si el mensaje es idéntico al anterior.
  region.textContent = '';
  requestAnimationFrame(() => {
    region.textContent = msg;
  });
}

/**
 * Obtiene (o crea) la live region aria del tipo indicado.
 * Se inyecta una sola vez en `document.body` con clase `sr-only`.
 *
 * @param {'polite' | 'assertive'} politeness
 * @returns {HTMLElement}
 */
function _getOrCreateLiveRegion(politeness) {
  const id = `fk-live-${politeness}`;
  let el = document.getElementById(id);
  if (!el) {
    el = document.createElement('div');
    el.id = id;
    el.setAttribute('aria-live', politeness);
    el.setAttribute('aria-atomic', 'true');
    el.className = 'sr-only';
    document.body.appendChild(el);
  }
  return el;
}

// ── TRAP DE FOCO ─────────────────────────────────────────────────

/**
 * Activa el trap de foco dentro de `el`.
 * Guarda el elemento activo para restaurarlo en `releaseFocus`.
 * Mueve el foco al primer elemento interactivo del contenedor.
 *
 * @param {HTMLElement} el - contenedor del modal o panel.
 */
export function trapFocus(el) {
  _prevFocus = document.activeElement;
  _trapEl = el;
  el.addEventListener('keydown', _handleTrap);

  _alcanzables(el)[0]?.focus();
  _observadores.forEach(fn => fn(el));
}

/**
 * Libera el trap de foco y devuelve el foco al elemento anterior.
 */
export function releaseFocus() {
  if (_trapEl) {
    _trapEl.removeEventListener('keydown', _handleTrap);
    _trapEl = null;
  }
  _prevFocus?.focus();
  _prevFocus = null;
  _observadores.forEach(fn => fn(null));
}

/**
 * Despierta un overlay antes de abrirlo (PERF.16). Cerrado y sin abrir nunca,
 * un `.modal-overlay` lleva `display: none` (`styles/modals.css`):
 * el navegador no estiliza ni maqueta su contenido, y eso le quitaba al
 * arranque ~310 ms de bloqueo a 4x. `data-vivo` lo devuelve al render y la
 * lectura de estilo fija el punto de partida de la animacion de entrada; sin
 * ella la hoja apareceria ya en su sitio. Queda vivo: reabrirlo no paga nada.
 *
 * Va antes de poner `data-open`. Un overlay abierto sin despertar igual se ve
 * (el CSS tambien mira `data-open`), solo que sin animacion de entrada.
 *
 * @param {HTMLElement} overlay
 */
export function despertarOverlay(overlay) {
  if (!overlay || 'vivo' in overlay.dataset) return;
  overlay.dataset.vivo = '';
  ajustarCifrasAlPintar();
  const panel = overlay.querySelector('.modal');
  if (panel && typeof getComputedStyle === 'function') void getComputedStyle(panel).transform;
}

/**
 * Handler interno: cicla el foco con Tab / Shift+Tab dentro del trap.
 *
 * @param {KeyboardEvent} e
 */
function _handleTrap(e) {
  if (e.key !== 'Tab' || !_trapEl) return;

  const focusable = _alcanzables(_trapEl);
  if (focusable.length === 0) {
    e.preventDefault();
    return;
  }

  const first = focusable[0];
  const last = focusable[focusable.length - 1];

  if (e.shiftKey && document.activeElement === first) {
    e.preventDefault();
    last.focus();
  } else if (!e.shiftKey && document.activeElement === last) {
    e.preventDefault();
    first.focus();
  }
}
