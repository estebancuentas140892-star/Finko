/**
 * teclado-flotante.js - el teclado de Finko en cada monto suelto (ADR 251).
 *
 * El teclado de Finko nació porque el del teléfono tapaba las casillas
 * (ADR 142 D3). Los formularios por pasos lo montan en su bandeja, pero
 * quedaban montos sueltos que todavía abrían el del teléfono: el perfil
 * fiscal, la distribución del ingreso, los filtros de Movimientos, la
 * estrategia de deudas, el valor de un fijo en otra moneda, la cuota que va
 * con su día en la misma pantalla.
 *
 * Qué hace: en el teléfono, todo `input[data-miles]` que no tiene ya su
 * teclado de Finko (lo marca `montarTecladoFinko` con `data-kp-montado`), y
 * todo `input[data-teclado-flotante]` ("decimal", o "codigo" sin "Listo"), abre al
 * tocarlo una bandeja fija abajo con el mismo teclado y "Listo". La bandeja hace lo que hace el teclado
 * del teléfono con `ui/teclado.js` (ADR 115): deja en `<html>` la marca
 * `data-teclado="finko"` y el alto que queda libre, así que la hoja abierta
 * se pega encima de la bandeja y el campo sube a la vista. Nada queda tapado.
 *
 * - El campo sigue siendo el mismo: escribe con `input` (como al teclear) y,
 *   al cerrar con otro valor, avisa `change`. `FormData` no cambia.
 * - Tocar una tecla no le quita el foco al campo. Cierran la bandeja "Listo",
 *   "Ocultar", deslizarla hacia abajo, tocar fuera y que el campo pierda el
 *   foco.
 * - Con "Usar el teclado del teléfono" (`S.config.tecladoTelefono`) la
 *   bandeja no sale y manda el del teléfono, como en el resto de Finko.
 * - Solo bajo 1024 px: en escritorio el campo es el de siempre.
 *
 * Pura: `pideFlotante`. DOM: `initTecladoFlotante`.
 */

import { S } from '../core/state.js';
import { htmlTecladoFinko, montarTecladoFinko } from './teclado-finko.js';
import { llevarCampoALaVista } from './teclado.js';

const MQ_MOVIL = '(max-width: 1023.98px)';
const _esMovil = () => window.matchMedia?.(MQ_MOVIL).matches === true;

/** Los campos que piden el teclado de Finko donde no hay bandeja propia. */
export const CAMPO_FLOTANTE = 'input[data-miles], input[data-teclado-flotante]';

/** Lo que separa el campo del borde de la bandeja al subirlo a la vista. */
const AIRE_PX = 16;

const _LISTO = '<button type="button" class="btn btn-primary kp__accion" data-kp-listo data-vacio-sigue><svg class="icon" aria-hidden="true"><use href="#i-check"/></svg>Listo</button>';

/**
 * ¿Este campo abre la bandeja flotante? Pura sobre lo que recibe.
 *
 * @param {{ matches?: (s: string) => boolean, disabled?: boolean, readOnly?: boolean, dataset?: DOMStringMap } | null} campo
 * @param {{ movil: boolean, telefono: boolean, propia?: boolean }} contexto
 *   `movil`: bajo 1024 px. `telefono`: la persona eligió el teclado del
 *   teléfono. `propia`: la bandeja flotante ya es de este campo.
 * @returns {boolean}
 */
export function pideFlotante(campo, { movil, telefono, propia = false }) {
  if (!movil || telefono || !campo?.matches?.(CAMPO_FLOTANTE)) return false;
  if (campo.disabled || campo.readOnly) return false;
  return propia || !('kpMontado' in (campo.dataset ?? {}));
}

/**
 * Lo que marca `<html>` mientras la bandeja está abierta. El código de la familia
 * lleva la suya: solo sube su ventana, y lo de atrás no se mueve (ADR 390).
 */
const _marca = (campo) => (campo.dataset.tecladoFlotante === 'codigo' ? 'tecladoHoja' : 'teclado');

/** La bandeja de cada campo: se arma la primera vez y se reutiliza. */
const _bandejas = new WeakMap();

/** Lo abierto ahora. */
let _abierta = null;
/** El foco vuelve al campo sin que eso la abra otra vez. */
let _callado = false;

const _contexto = (campo) => ({ movil: _esMovil(), telefono: S.config?.tecladoTelefono === true, propia: _bandejas.has(campo) });

function _bandejaDe(campo) {
  const hecha = _bandejas.get(campo);
  if (hecha) return hecha;
  const pide = campo.dataset.tecladoFlotante;
  const modo = pide === 'decimal' || pide === 'codigo' ? pide : '';
  const bandeja = document.createElement('div');
  bandeja.className = 'bandeja bandeja--suelta bandeja--flotante';
  bandeja.dataset.kpFlotante = modo;
  bandeja.innerHTML = `<div class="kp-zona" data-kp-zona>${htmlTecladoFinko({ modo, accion: modo === 'codigo' ? '' : _LISTO })}</div>`;
  // Tocar la bandeja no le quita el foco al campo (como el de letras): ni
  // una tecla ni su borde, que además puede quedar bajo el dedo que tocó el
  // campo mientras abre.
  for (const tipo of ['pointerdown', 'mousedown']) bandeja.addEventListener(tipo, (e) => e.preventDefault());
  const teclado = montarTecladoFinko(bandeja.querySelector('[data-kp-zona]'), campo, null, { modo, max: Number(campo.dataset.tecladoMax) || 9 });
  bandeja.addEventListener('click', (e) => {
    // Con una cuenta que no da, "Listo" no la borra: arriba dice por qué.
    if (e.target.closest('[data-kp-listo]')) {
      if (bandeja.querySelector('.kp--mal')) return;
      // Donde la tecla también vuelve o quita, decide la pantalla (ADR 411).
      if ('alListo' in campo.dataset) { campo.dispatchEvent(new Event('teclado:listo', { bubbles: true })); return; }
      cerrarTecladoFlotante({ soltar: true });
    }
    // Eligió el teclado del teléfono: la bandeja se va y el campo lo abre.
    else if (e.target.closest('[data-kp-sistema]') && S.config?.tecladoTelefono === true) cerrarTecladoFlotante();
  });
  // "Ocultar" y deslizar hacia abajo recogen la bandeja: aquí, cerrarla. Con
  // Escape el foco se queda en el campo.
  bandeja.addEventListener('bandeja:cambio', (e) => { if (e.detail?.recogida) cerrarTecladoFlotante({ soltar: e.detail.foco !== false }); });
  const nueva = { bandeja, cerrarCuenta: teclado.cerrar };
  _bandejas.set(campo, nueva);
  return nueva;
}

/**
 * Cambia lo que dice la tecla grande de un campo: lo que dice es lo que hace
 * (ADR 411). El campo lleva `data-al-listo` y oye `teclado:listo`.
 * @param {HTMLInputElement} campo
 * @param {{ texto: string, tono: string, icono: string }} tecla
 */
export function rotularListo(campo, { texto, tono, icono }) {
  const boton = _bandejas.get(campo)?.bandeja.querySelector('[data-kp-listo]');
  if (!boton || (boton.dataset.tono === tono && boton.textContent === texto)) return;
  boton.dataset.tono = tono;
  boton.innerHTML = `<svg class="icon" aria-hidden="true"><use href="#i-${icono}"/></svg>${texto}`;
}

/** Dice a la página cuánto ocupan las teclas y devuelve el alto que queda libre. */
function _hacerCampo(bandeja) {
  const alto = Math.round(bandeja.getBoundingClientRect().height);
  const libre = Math.max(0, window.innerHeight - alto);
  const { style } = document.documentElement;
  style.setProperty('--fk-vv-alto', `${libre}px`);
  style.setProperty('--fk-vv-arriba', '0px');
  style.setProperty('--fk-kp-flotante', `${alto}px`);
  return libre;
}

/**
 * Abre la bandeja del campo, pega la hoja encima y sube el campo a la vista.
 * @param {HTMLInputElement} campo
 */
export function abrirTecladoFlotante(campo) {
  if (_abierta?.campo === campo) return;
  if (_abierta) cerrarTecladoFlotante();
  campo.inputMode = 'none';
  const { bandeja, cerrarCuenta } = _bandejaDe(campo);
  delete bandeja.dataset.recogida;
  document.body.append(bandeja);
  _abierta = { campo, bandeja, cerrarCuenta, valor: campo.value };
  const libre = _hacerCampo(bandeja);
  document.documentElement.dataset[_marca(campo)] = 'finko';
  requestAnimationFrame(() => {
    if (_abierta?.campo !== campo) return;
    if (llevarCampoALaVista(campo, { height: libre, offsetTop: 0 })) return;
    const r = campo.getBoundingClientRect();
    if (r.bottom > libre - AIRE_PX || r.top < 0) campo.scrollIntoView({ block: 'center', inline: 'nearest' });
  });
}

/**
 * Cierra la bandeja abierta. `soltar`: además el campo pierde el foco.
 * Si el valor cambió mientras estuvo abierta, el campo avisa `change`.
 * @param {{ soltar?: boolean }} [opciones]
 */
export function cerrarTecladoFlotante({ soltar = false } = {}) {
  const abierta = _abierta;
  if (!abierta) return;
  _abierta = null;
  const conFoco = abierta.bandeja.contains(document.activeElement);
  abierta.bandeja.remove();
  abierta.cerrarCuenta();
  const raiz = document.documentElement;
  const marca = _marca(abierta.campo);
  if (raiz.dataset[marca] === 'finko') {
    delete raiz.dataset[marca];
    raiz.style.removeProperty('--fk-vv-alto');
    raiz.style.removeProperty('--fk-vv-arriba');
  }
  raiz.style.removeProperty('--fk-kp-flotante');
  if (soltar && document.activeElement === abierta.campo) abierta.campo.blur();
  // Con teclado físico, "Listo" deja en el campo y no al principio de la página.
  if (conFoco) { _callado = true; abierta.campo.focus({ preventScroll: true }); _callado = false; }
  if (abierta.campo.value !== abierta.valor) abierta.campo.dispatchEvent(new Event('change', { bubbles: true }));
}

/**
 * Engancha la bandeja flotante. Se llama una vez desde bootstrap.js.
 *
 * El campo queda con `inputmode="none"` al tocarlo, antes de recibir el
 * foco, para que el teléfono no alcance a abrir su teclado; el foco abre la
 * bandeja.
 */
export function initTecladoFlotante() {
  // Dónde empezó el toque: el `click` de un toque que empezó en el campo
  // puede caer en un ancestro si la bandeja aparece bajo el dedo.
  let inicio = null;
  document.addEventListener('pointerdown', (e) => {
    inicio = e.target;
    const campo = e.target.closest?.(CAMPO_FLOTANTE);
    if (campo && pideFlotante(campo, _contexto(campo))) campo.inputMode = 'none';
  }, { capture: true, passive: true });
  document.addEventListener('focusin', (e) => {
    const campo = e.target;
    if (!_callado && campo?.matches?.(CAMPO_FLOTANTE) && pideFlotante(campo, _contexto(campo))) abrirTecladoFlotante(campo);
  });
  document.addEventListener('focusout', (e) => {
    if (_abierta?.campo !== e.target && !_abierta?.bandeja.contains(e.target)) return;
    // Un cuadro después: el foco que sigue ya llegó (otro monto abre su bandeja).
    // En la propia bandeja (con teclado físico) sigue abierta.
    setTimeout(() => {
      const foco = document.activeElement;
      if (_abierta && foco !== _abierta.campo && !_abierta.bandeja.contains(foco)) cerrarTecladoFlotante();
    }, 0);
  });
  // Al girar el celular las teclas miden otra cosa.
  window.addEventListener('resize', () => { if (_abierta) _hacerCampo(_abierta.bandeja); });
  // Tocar fuera cierra (un toque, no un desplazamiento: ese no da `click`).
  document.addEventListener('click', (e) => {
    if (!_abierta) {
      // El campo sigue con el foco (se escondió con Escape): tocarlo la abre otra vez.
      const campo = e.target.closest?.(CAMPO_FLOTANTE);
      if (campo && campo === document.activeElement && pideFlotante(campo, _contexto(campo))) abrirTecladoFlotante(campo);
      return;
    }
    const dentro = (el) => Boolean(el?.nodeType) && (el === _abierta.campo || _abierta.bandeja.contains(el) || Boolean(el.closest?.(CAMPO_FLOTANTE)));
    // Con `data-al-listo` su pantalla decide qué hace un toque afuera (ADR 411).
    if (dentro(e.target) || dentro(inicio) || _abierta.campo.hasAttribute('data-al-listo')) return;
    cerrarTecladoFlotante({ soltar: true });
  }, true);
}
