/**
 * hojas.js - toda hoja se cierra de tres formas (ADR 118, MV2.3 tanda 3).
 *
 * Regla RN8 del canvas móvil: una hoja se cierra deslizándola hacia abajo,
 * con la ✕ y con el atrás del sistema en Android, y el foco vuelve al control
 * que la abrió. La ✕ y la vuelta del foco ya existían (`modales.js`,
 * `infra/a11y.js`); este módulo agrega las otras dos.
 *
 * Las dos hacen exactamente lo que hace Escape: despachan un Escape dentro de
 * la hoja y cada diálogo lo atiende como siempre (el cierre genérico de
 * `actions.js`, o el suyo: confirmar, la contraseña del respaldo, el selector
 * de cuenta). Ninguna hoja aprende un cierre nuevo, y una que no se deja
 * cerrar con Escape (las bloqueantes) tampoco se cierra con estas.
 *
 * - **Atrás del sistema**: un `CloseWatcher` por diálogo abierto. El navegador
 *   le entrega el atrás sin tocar el historial, así que `volver.js` y el
 *   router siguen igual. Sin la API (iOS no tiene atrás del sistema) no hace
 *   nada y el atrás sigue siendo el de la página.
 * - **Deslizar**: un arrastre hacia abajo que empieza en una hoja pegada al
 *   borde inferior con su contenido arriba del todo. Si no llega al umbral,
 *   la hoja vuelve a su sitio.
 *
 * Solo bajo 1024px, como el resto de las hojas del teléfono.
 *
 * FORM.2a (ADR 142 D8): **cerrar con cambios pregunta.** Un deslizón corto y
 * rápido descartaba una deuda a medio llenar. Si la persona escribió o eligió
 * algo en el formulario de la hoja desde que se abrió, cualquiera de las tres
 * formas (y la ✕) pregunta "¿Salir sin guardar?" antes de cerrar. Guardar no
 * pregunta: el dominio cierra con `cerrarModal`, que no pasa por acá.
 */

import { observarTrap } from '../infra/a11y.js';
import { cerrarModal } from './modales.js';
import { confirmar } from './confirm.js';

const MQ_MOVIL = '(max-width: 1023.98px)';

/** Lo que hay que arrastrar para que la hoja se cierre (o un cuarto de su alto, si es menos). */
export const UMBRAL_CIERRE_PX = 120;

/** Un arrastre corto pero rápido también cierra (px/ms). */
export const VELOCIDAD_CIERRE = 0.6;

/** Lo que hay que mover el dedo antes de que cuente como arrastre. */
const UMBRAL_INICIO_PX = 8;

// ── PURAS ────────────────────────────────────────────────────────

/**
 * ¿El arrastre cierra la hoja? Pura.
 *
 * @param {number} dy Lo bajado, en px.
 * @param {number} ms Lo que duró el gesto.
 * @param {number} altoHoja Alto de la hoja, en px.
 * @returns {boolean}
 */
export function arrastreCierra(dy, ms, altoHoja) {
  if (!(dy > 0)) return false;
  const umbral = Math.min(UMBRAL_CIERRE_PX, (altoHoja || Infinity) / 4);
  if (dy >= umbral) return true;
  return dy >= 40 && ms > 0 && dy / ms >= VELOCIDAD_CIERRE;
}

// ── DOM ──────────────────────────────────────────────────────────

const _esMovil = () => window.matchMedia?.(MQ_MOVIL).matches === true;

/** Una hoja que no se cierra con Escape no se cierra con estas (LEG.2). */
const _bloqueante = (el) => el?.closest?.('[data-bloqueante]') != null;

/** La primera vez no se cierra, pero el atrás del sistema devuelve un paso (ADR 346 D5). */
const _sinAtras = (el) => _bloqueante(el) && el.closest('[data-atras]') == null;

/**
 * Cierra la hoja como lo haría Escape: el evento nace en el foco, si está
 * dentro de la hoja, y sube hasta `document` pasando por los manejadores
 * propios del diálogo.
 *
 * @param {HTMLElement} panel
 */
export function cerrarComoEscape(panel) {
  const activo = document.activeElement;
  const origen = activo && panel.contains(activo) ? activo : panel;
  origen.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
}

// ── Atrás del sistema ──────────────────────────────────────────

/** Un vigía por hoja abierta: { panel, watcher }. */
const _vigias = [];

const _abierta = (panel) =>
  panel.isConnected && panel.closest('.modal-overlay')?.hasAttribute('data-open') === true;

/**
 * Suelta los vigías de las hojas que ya se cerraron. El trap no es una pila
 * (una hoja sobre otra lo pisa) y los diálogos propios sueltan el foco antes
 * de quitarse del documento, así que no alcanza con contar aperturas y
 * cierres: se mira si la hoja sigue abierta.
 */
function _podar() {
  for (let i = _vigias.length - 1; i >= 0; i--) {
    if (!_abierta(_vigias[i].panel)) _vigias.splice(i, 1)[0].watcher.destroy();
  }
}

function _alCambiarTrap(panel) {
  _podar();
  queueMicrotask(_podar);
  const Vigia = window.CloseWatcher;
  if (!panel || typeof Vigia !== 'function' || !_esMovil() || _sinAtras(panel)) return;
  if (_vigias.some(v => v.panel === panel)) return;
  const watcher = new Vigia();
  const vigia = { panel, watcher };
  watcher.onclose = () => {
    // Un vigía sirve una sola vez: si la hoja sigue abierta (la persona
    // eligió seguir editando), `pedirCierre` arma otro.
    const i = _vigias.indexOf(vigia);
    if (i >= 0) _vigias.splice(i, 1);
    watcher.destroy();
    if (_abierta(panel)) cerrarComoEscape(panel);
  };
  _vigias.push(vigia);
}

// ── Cerrar con cambios pregunta (ADR 142 D8) ─────────────────────

/**
 * Marca la hoja cuyo formulario la persona tocó. Solo cuenta lo que hace
 * ella: un formulario que el dominio llena al abrir (repetir un gasto, la
 * plantilla de un frecuente) despacha eventos que no son de confianza. Un
 * buscador no es un dato que se pierda.
 *
 * @param {Event} e
 */
function _alCambiar(e) {
  if (!e.isTrusted || e.target?.type === 'search') return;
  marcarCambios(e.target);
}

/**
 * Marca como tocada la hoja abierta que contiene `el`, si está dentro de su
 * formulario. La usan los controles propios que escriben en un campo por
 * código (el teclado de Finko, ADR 142 D3): su `input` no es de confianza,
 * pero lo hizo la persona.
 *
 * @param {Element | null} el
 */
export function marcarCambios(el) {
  const overlay = el?.closest?.('.modal-overlay[data-open]');
  if (overlay && el.closest('form')) overlay.dataset.cambios = '';
}

/**
 * Vuelve a armar el atrás del sistema de una hoja abierta. Un vigía sirve
 * una sola vez: quien atiende el atrás sin cerrar la hoja (una mini-hoja
 * dentro de ella, ADR 142 D6) lo llama para que el próximo atrás también
 * llegue.
 *
 * @param {HTMLElement | null} panel `.modal` de la hoja.
 */
export function vigilarHoja(panel) {
  if (panel && _abierta(panel)) _alCambiarTrap(panel);
}

/**
 * Cierra la hoja. En el teléfono, si su formulario tiene cambios sin
 * guardar, antes pregunta; "Seguir editando" la deja tal como estaba.
 *
 * @param {HTMLElement} overlay `.modal-overlay` abierto.
 * @returns {Promise<boolean>} Si se cerró.
 */
export async function pedirCierre(overlay) {
  if ('cambios' in overlay.dataset && _esMovil() && !_bloqueante(overlay)) {
    const salir = await confirmar({
      titulo: '¿Salir sin guardar?',
      mensaje: 'Lo que escribiste se pierde. Si sigues, queda tal como lo dejaste.',
      confirmarTexto: 'Salir sin guardar',
      cancelarTexto: 'Seguir editando',
      peligroso: true,
    });
    if (salir !== true) {
      // El atrás del sistema ya gastó su vigía: se arma otro para esta hoja.
      const panel = overlay.querySelector('.modal');
      if (panel && _abierta(panel)) _alCambiarTrap(panel);
      return false;
    }
  }
  cerrarModal(overlay);
  return true;
}

// ── Deslizar hacia abajo ───────────────────────────────────────

/**
 * ¿La hoja está pegada al borde de abajo? Las centradas no se arrastran.
 * Chrome 159 lee `flex-end` como `flow-end`: valen los dos nombres.
 */
function _pegadaAbajo(overlay) {
  return ['flex-end', 'flow-end'].includes(getComputedStyle(overlay).alignItems);
}

/** ¿Algo entre el dedo y la hoja está desplazado hacia abajo? Ahí el gesto es leer. */
function _contenidoDesplazado(desde, panel) {
  for (let el = desde; el && el !== panel.parentElement; el = el.parentElement) {
    if (el.scrollTop > 0) return true;
  }
  return false;
}

/**
 * ENT.1 (ADR 218 D3): sobre una bandeja con el teclado de Finko a la vista,
 * deslizar hacia abajo recoge la bandeja (ui/teclado-finko.js), no cierra la
 * hoja. Recogida, la hoja se arrastra como siempre.
 * @param {Element} el
 * @returns {boolean}
 */
function _bandejaConTeclado(el) {
  const bandeja = el.closest?.('.papel-teclado, .bandeja');
  if (!bandeja || 'recogida' in bandeja.dataset) return false;
  // GUI.3: el teclado de letras también (`.kl`).
  return [...bandeja.querySelectorAll('.kp, .kp-menu, .kl')].some(k => k.getClientRects().length > 0);
}

function _alTocar(e) {
  if (e.touches.length !== 1 || !_esMovil()) return;
  const panel = e.target.closest?.('.modal-overlay[data-open] > .modal');
  if (!panel) return;
  const overlay = panel.parentElement;
  if (_bloqueante(overlay) || overlay.classList.contains('leccion-overlay')) return;
  if (e.target.closest('input, textarea, select, [contenteditable="true"], [data-sin-arrastre]')) return;
  if (_bandejaConTeclado(e.target)) return;
  if (!_pegadaAbajo(overlay) || _contenidoDesplazado(e.target, panel)) return;

  const x0 = e.touches[0].clientX;
  const y0 = e.touches[0].clientY;
  const t0 = performance.now();
  let dy = 0;
  let arrastrando = false;

  const mover = (ev) => {
    const t = ev.touches[0];
    dy = t.clientY - y0;
    if (!arrastrando) {
      // De lado o hacia arriba no es cerrar: se suelta el gesto.
      if (Math.abs(t.clientX - x0) > Math.abs(dy) || dy < -UMBRAL_INICIO_PX) return soltar();
      if (dy < UMBRAL_INICIO_PX) return;
      arrastrando = true;
      panel.dataset.arrastre = '';
    }
    ev.preventDefault();
    panel.style.setProperty('--fk-hoja-arrastre', `${Math.max(0, dy)}px`);
  };

  const terminar = () => {
    const cierra = arrastrando && arrastreCierra(dy, performance.now() - t0, panel.offsetHeight);
    soltar();
    if (cierra) cerrarComoEscape(panel);
  };

  function soltar() {
    panel.removeEventListener('touchmove', mover);
    panel.removeEventListener('touchend', terminar);
    panel.removeEventListener('touchcancel', soltar);
    delete panel.dataset.arrastre;
    panel.style.removeProperty('--fk-hoja-arrastre');
  }

  panel.addEventListener('touchmove', mover, { passive: false });
  panel.addEventListener('touchend', terminar);
  panel.addEventListener('touchcancel', soltar);
}

// ── INIT ─────────────────────────────────────────────────────────

/** Se llama una vez desde bootstrap.js. */
export function initHojas() {
  observarTrap(_alCambiarTrap);
  document.addEventListener('touchstart', _alTocar, { passive: true });
  document.addEventListener('input', _alCambiar, { capture: true, passive: true });
  document.addEventListener('change', _alCambiar, { capture: true, passive: true });
}
