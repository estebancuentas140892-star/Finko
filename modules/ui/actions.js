/**
 * actions.js - delegador central de data-action.
 *
 * Contrato:
 * - Es el ÚNICO lugar que registra addEventListener en document.
 * - Los dominios llaman registrarAccion() en su propio bootstrap para añadir handlers.
 * - Las acciones built-in del shell (theme-toggle, modal-*) se registran en initAcciones().
 */

import { toggleTheme, toggleSidebarCollapse, altaDeSeccion } from './shell.js';
import { abrirModal, cerrarModal } from './modales.js';
import { pedirCierre } from './hojas.js';
import { navigate } from '../infra/router.js';
import { S, EventBus } from '../core/state.js';
import { save } from '../core/storage.js';
import { updSaldo, alternarDetalleCuentas, cerrarDetalleCuentas } from '../infra/render.js';
import { alternarMontosOcultos } from '../infra/privacidad.js';
import { announce } from '../infra/a11y.js';

/** Mapa de acciones registradas: nombre → función handler. */
const _acciones = new Map();

/**
 * Registra una acción. Los dominios la llaman durante su inicialización.
 * Si el nombre ya existe, sobreescribe silenciosamente.
 *
 * @param {string} nombre - valor de `data-action` en el HTML.
 * @param {(el: HTMLElement, e: Event) => void} fn
 */
export function registrarAccion(nombre, fn) {
  _acciones.set(nombre, fn);
}

/** La función registrada con ese nombre, para envolverla (ui/anotar-puerta.js). */
export const accionRegistrada = nombre => _acciones.get(nombre) ?? null;

/**
 * Despacha un click al handler registrado.
 * Separada de _handleClick para facilitar tests.
 *
 * @param {HTMLElement} el - elemento con data-action.
 * @param {Event} e
 */
export function dispatch(el, e) {
  const fn = _acciones.get(el.dataset.action);
  if (fn) {
    e.preventDefault();
    fn(el, e);
  }
}

/** @param {MouseEvent} e */
function _handleClick(e) {
  const el = e.target.closest('[data-action]');
  if (el) dispatch(el, e);
}

// INT.1h: cuatro atajos de escritorio. N registra, G + inicial salta de
// sección, ? abre la ayuda, Esc cierra (ya existía). Letra → sección, elegida
// para no chocar entre sí (no es la inicial visible en todos los casos).
const _MAPA_SECCION_ATAJO = {
  i: 'dash',        // Inicio
  g: 'gast',        // Gastos
  c: 'agenda',      // Calendario
  f: 'compromisos', // Gastos fijos
  t: 'tesoreria',   // Mis cuentas (tesorería)
  m: 'movimientos', // Movimientos
  d: 'personales',  // Me deben
  l: 'presupuesto', // Límites
  a: 'analisis',    // Análisis
  h: 'fondo',       // Ahorro (abre en el fondo, ADR 125)
  j: 'config',      // Ajustes
};

/** Ventana para completar "G + letra" antes de que el prefijo caduque. */
const _G_TIMEOUT_MS = 900;
let _gArmado = false;
let _gTimer = null;

function _desarmarG() {
  _gArmado = false;
  clearTimeout(_gTimer);
  _gTimer = null;
}

/**
 * Riesgo P8 (ADR 059): un atajo de una sola tecla choca con el modo de
 * navegación por letras de un lector de pantalla y con la escritura normal.
 * Mitigación: campo de texto/contenteditable siempre gana, un modal abierto
 * siempre gana (foco atrapado), y el interruptor de Ajustes (WCAG 2.1.4)
 * apaga los tres atajos de letra sin tocar Escape.
 */
function _atajoBloqueado(e) {
  if (e.ctrlKey || e.altKey || e.metaKey) return true;
  const el = e.target;
  if (el && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName))) return true;
  if (document.querySelector('.modal-overlay[data-open]')) return true;
  return false;
}

/** @param {KeyboardEvent} e */
/**
 * INI.3 (ADR 153 D2): un toque fuera de la ficha y de su caja cierra el
 * detalle. El ojo no cuenta: enmascara el total y el detalle abierto juntos
 * (IN.2, ADR 034 D4), así que actúa sobre lo que se está mirando.
 */
const _NO_CIERRA_DETALLE = '#saldo-fichas, #saldo-detalle-caja, [data-action="saldo-visibilidad"], [data-action="bloque-saldo-visibilidad"]';
function _cerrarDetalleSiFuera(e) {
  if (!e.target?.closest?.(_NO_CIERRA_DETALLE)) cerrarDetalleCuentas();
}

function _handleKeydown(e) {
  if (e.key === 'Escape') {
    // La de arriba: con una hoja sobre otra, la última abierta en el
    // documento es la que se ve (ADR 118, el atrás y el deslizar pasan por acá).
    const abiertas = document.querySelectorAll('.modal-overlay[data-open]');
    const open = abiertas[abiertas.length - 1];
    // data-bloqueante (LEG.2): gate de aceptación legal, sin salida hasta aceptar.
    // Con cambios sin guardar, en el teléfono pregunta antes (ADR 142 D8).
    if (open && !('bloqueante' in open.dataset)) pedirCierre(open);
    // INI.3 (ADR 153 D2): sin hoja abierta, Escape cierra el detalle por
    // cuenta de Inicio y devuelve el foco a la ficha que lo abrió (INI.7a,
    // ADR 184 D1: la de Bancos o la de Efectivo).
    else if (!open) {
      const ficha = document.querySelector('#saldo-fichas [aria-expanded="true"]');
      if (cerrarDetalleCuentas()) ficha?.focus();
    }
    return;
  }

  // ADR 112 D4: los atajos son de escritorio. Sin mouse ni trackpad no
  // existen, y así un teléfono con teclado bluetooth no queda con atajos que
  // no tiene dónde apagar (WCAG 2.1.4).
  if (window.matchMedia?.('(any-pointer: fine)').matches === false) return;
  if (_atajoBloqueado(e)) { _desarmarG(); return; }

  // ADR 265: el interruptor vive en la lista de atajos, así que "?" la abre
  // siempre (es como se vuelven a encender); N y G se apagan con él.
  if (e.key === '?') {
    const overlay = document.getElementById('modal-atajos');
    const interruptor = document.getElementById('toggle-atajos');
    if (interruptor) interruptor.checked = S.config?.atajosTeclado !== false;
    if (overlay) abrirModal(overlay);
    return;
  }

  if (S.config?.atajosTeclado === false) return;

  if (_gArmado) {
    _desarmarG();
    const destino = _MAPA_SECCION_ATAJO[e.key.toLowerCase()];
    if (destino) navigate(destino);
    return;
  }

  if (e.key.toLowerCase() === 'g') {
    _gArmado = true;
    _gTimer = setTimeout(_desarmarG, _G_TIMEOUT_MS);
    return;
  }

  if (e.key.toLowerCase() === 'n') {
    _acciones.get('registrar-abrir-hoja')?.();
  }
}

/**
 * Registra las acciones built-in y activa la escucha en document.
 * Llamada una sola vez desde bootstrap.js.
 */
export function initAcciones() {
  registrarAccion('theme-toggle', () => toggleTheme());
  // ADR 265: el interruptor de los atajos, en su propia lista (WCAG 2.1.4).
  registrarAccion('toggle-atajos', (el) => {
    if (!S.config) S.config = {};
    const activo = el.checked;
    S.config.atajosTeclado = activo;
    save();
    // dispatch() cancela el click y el navegador revierte `checked` después:
    // se vuelve a poner en el tick siguiente, como el tema en Ajustes.
    setTimeout(() => { el.checked = activo; }, 0);
    announce(activo ? 'Atajos de teclado activados.' : 'Atajos de teclado desactivados. Con ? vuelves a esta lista.');
  });
  registrarAccion('sidebar-toggle', () => toggleSidebarCollapse());

  registrarAccion('modal-open', (el) => {
    const overlay = document.getElementById(el.dataset.modal);
    if (overlay) abrirModal(overlay);
  });

  registrarAccion('modal-close', (el) => {
    const overlay = el.closest('.modal-overlay');
    if (overlay) pedirCierre(overlay);
  });

  // Cierra el modal abierto (si lo hay) y navega a una sección. Necesaria
  // porque dispatch() hace e.preventDefault() para toda data-action, lo que
  // cancela la navegación nativa de un <a href="#seccion">: sin esta acción,
  // un enlace dentro de un modal solo cerraría el modal sin cambiar de sección.
  // El destino sale de data-target o, en su defecto, del hash del href.
  // Reutilizable por todos los CTA "ir a Mis cuentas / a otra sección".
  registrarAccion('ir-a-seccion', (el) => {
    const overlay = el.closest('.modal-overlay');
    if (overlay) cerrarModal(overlay);
    const destino = el.dataset.target
      || (el.getAttribute('href') || '').replace(/^#/, '');
    if (destino) navigate(destino);
  });

  // Falta una cuenta para completar una acción (registrar un ingreso o gasto,
  // abonar a una deuda...). En vez de solo informar el requisito, cierra el
  // modal actual, navega a Mis cuentas y abre de una vez el formulario de nueva
  // cuenta: el usuario resuelve el bloqueo sin salir a buscar dónde. Emite por
  // EventBus 'cuenta:crear' (tesoreria escucha y abre su modal), así el shell no
  // importa el dominio (ADN 10). CTA único reutilizable por todo "necesitas una
  // cuenta".
  registrarAccion('ir-a-crear-cuenta', (el) => {
    const overlay = el.closest('.modal-overlay');
    if (overlay) cerrarModal(overlay);
    navigate('tesoreria');
    EventBus.emit('cuenta:crear');
  });

  // Hoja "Registrar" (NAV.A2, ADR 024): cada teja cierra la hoja y dispara su
  // acción destino (nuevo-gasto, nuevo-ingreso-puntual...). Cerrar primero
  // libera el foco y el `inert` del fondo antes de que la acción destino abra
  // su propio modal, evitando dos modales anidados. Desacoplado: no importa
  // dominios, solo invoca por nombre la acción ya registrada.
  registrarAccion('registrar-abrir', (el, e) => {
    const overlay = el.closest('.modal-overlay');
    if (overlay) cerrarModal(overlay);
    const destino = el.dataset.targetAction;
    const fn = destino && _acciones.get(destino);
    if (fn) fn(el, e);
  });

  // ADR 148: el botón central de la barra de abajo registra según la sección.
  // Dispara el alta que la sección activa ya declara (el primario de su
  // encabezado), con ese botón como origen: es el mismo toque, hecho desde el
  // pulgar. Sin alta a la vista, o si su acción no está registrada, abre la
  // hoja "Registrar" de siempre. Igual que `registrar-abrir`, invoca por
  // nombre y no importa dominios.
  registrarAccion('registrar-segun-seccion', (_el, e) => {
    const origen = altaDeSeccion(document.querySelector('.section.active'));
    const fn = origen && _acciones.get(origen.dataset.action);
    if (fn) { fn(origen, e); return; }
    _acciones.get('registrar-abrir-hoja')?.();
  });

  // ADR 132 D9: el selector de cuenta plegado se abre con "Cambiar" y se
  // vuelve a plegar en cuanto se elige otra cuenta. Es de infra
  // (`renderSelectorCuenta`) y lo usan formularios de varios dominios, así
  // que su acción es de las built-in.
  registrarAccion('cuenta-sel-cambiar', (el) => {
    const caja = el.closest('.cuenta-sel');
    const abierta = caja?.classList.toggle('cuenta-sel--abierta') === true;
    el.setAttribute('aria-expanded', String(abierta));
  });
  document.addEventListener('change', (e) => {
    const radio = e.target;
    if (!(radio instanceof HTMLInputElement) || !radio.classList.contains('cuenta-sel__radio')) return;
    const caja = radio.closest('.cuenta-sel--abierta');
    if (!caja) return;
    caja.classList.remove('cuenta-sel--abierta');
    caja.querySelector('.cuenta-sel__cambiar')?.setAttribute('aria-expanded', 'false');
  });

  // Ojo del hero (IN.2): alterna entre monto visible y enmascarado, estilo
  // app bancaria, para usar Finko en lugares públicos. El flip con `!== true`
  // es defensivo: cualquier valor raro heredado en S.config cae en "ocultar".
  registrarAccion('saldo-visibilidad', () => {
    alternarMontosOcultos('dash');
    save();
    updSaldo();
  });

  // Detalle por cuenta del hero (IN.8c, ADR 034 D4): expande/colapsa in situ.
  // Estado solo de UI en memoria: sin save(), sin tocar S.config.
  // INI.7a (ADR 184 D1): cada ficha de la banda abre su grupo.
  registrarAccion('saldo-detalle', (el) => {
    alternarDetalleCuentas(el?.dataset?.lado ?? null);
  });

  // INI.3 (ADR 153 D2): el detalle se abre solo con su ficha. Se cierra al
  // navegar (no sigue abierto al volver a Inicio) y con cualquier toque fuera
  // de la ficha y de la caja, también el que abre otra acción de Inicio.
  window.addEventListener('hashchange', cerrarDetalleCuentas);
  document.addEventListener('click', _cerrarDetalleSiFuera);

  document.addEventListener('click', _handleClick);
  document.addEventListener('keydown', _handleKeydown);
}
