/**
 * volver.js - cada sección, a la altura en que se dejó (ADR 098 D2).
 *
 * Las secciones no llevan flecha de volver: la barra de abajo, Más y el
 * buscador ya llegan a todo (ADR 385 D13). El gesto o el botón del sistema sí
 * vuelve, y al volver se cae donde se estaba leyendo.
 *
 * Qué hace, sin tocar el router ni el modelo de hashes:
 * 1. Sella cada entrada del historial con un id propio (`history.state`).
 *    Una entrada sin sello es nueva: arranca arriba. Una con sello es un
 *    regreso: recupera su scroll.
 * 2. Al volver a Finko tras 30 minutos o más en segundo plano, abre Inicio
 *    arriba, como las apps de los bancos (Etapa 1, ADR 226 D2). Antes de eso
 *    sigue donde estaba. Si hay una hoja abierta o un campo en edición, no
 *    se mueve: perder lo que se estaba escribiendo es peor que no volver.
 *
 * Solo móvil (< 1024px): en escritorio el scroll sigue como estaba. El perfil
 * niño no usa hashes, así que esto no lo toca.
 */

const MQ_MOVIL = '(max-width: 1023px)';

/** id de entrada → scrollY. Vive lo que vive la pestaña. */
const _scrollPorEntrada = new Map();

/**
 * id de entrada → fila que estaba a la vista al salir ({ idDato, offset }).
 * El scrollY solo no alcanza: al volver, las listas se repintan y los días
 * fuera de pantalla miden lo que estima `content-visibility` (PERF.12), así
 * que la misma altura cae en otro gasto. La fila sí es la misma.
 */
const _anclaPorEntrada = new Map();

/** Momentos en que se reintenta la recuperación mientras la lista se pinta. */
const REINTENTOS_MS = [120, 300, 700];

/** Tiempo fuera de la app a partir del cual se vuelve a Inicio (ADR 226 D2). */
export const UMBRAL_INICIO_MS = 30 * 60 * 1000;

/** Campos que, con el foco puesto, indican que el usuario está escribiendo. */
const CAMPO_EN_EDICION = 'input, textarea, select, [contenteditable="true"]';

let _secuencia = 0;
let _rafScroll = 0;
let _restauracion = 0;      // turno vigente; un toque del usuario lo cancela
let _ocultaDesde = 0;       // Date.now() al pasar a segundo plano; 0 si visible

// ── PURAS ────────────────────────────────────────────────────────

/**
 * Decide si, al volver del segundo plano, Finko abre Inicio arriba. Pura.
 *
 * @param {number} msFuera Tiempo que la app estuvo oculta.
 * @param {boolean} hayHoja Hay un diálogo u hoja abierta.
 * @param {boolean} editando Hay un campo de texto con el foco.
 * @returns {boolean}
 */
export function debeVolverAInicio(msFuera, hayHoja, editando) {
  return msFuera >= UMBRAL_INICIO_MS && !hayHoja && !editando;
}

// ── DOM ──────────────────────────────────────────────────────────

function _esMovil() {
  return typeof window.matchMedia === 'function' && window.matchMedia(MQ_MOVIL).matches;
}

function _hashActual() {
  return location.hash.slice(1) || 'dash';
}

function _entradaActual() {
  return history.state?.fkEntrada ?? null;
}

/** Sella la entrada actual sin perder lo que otro haya guardado en ella. */
function _sellar() {
  _secuencia += 1;
  const id = `e${Date.now().toString(36)}${_secuencia}`;
  history.replaceState({ ...(history.state ?? {}), fkEntrada: id }, '');
}

/**
 * Salto sin animación. `reset.css` pone `scroll-behavior: smooth` en el
 * documento: sin `instant`, cambiar de sección se vería como un desplazamiento
 * largo por la pantalla nueva.
 *
 * @param {number} y
 */
function _saltar(y) {
  window.scrollTo({ top: y, left: 0, behavior: 'instant' });
}

/**
 * Anota qué fila estaba a la vista en la entrada actual, justo antes de
 * salir. `elementFromPoint` y no un recorrido de la lista: cuesta lo mismo con
 * 10 gastos que con 4000.
 */
function _anotarAncla() {
  const id = _entradaActual();
  if (!id) return;
  _scrollPorEntrada.set(id, window.scrollY);
  // Varias alturas: entre una fila y la siguiente puede caer el encabezado
  // de un día, que no es una fila.
  const x = Math.round(window.innerWidth / 2);
  for (const fy of [0.25, 0.35, 0.45, 0.55, 0.65]) {
    const el = document.elementFromPoint?.(x, Math.round(window.innerHeight * fy))
      ?.closest?.('.section.active [data-id]');
    if (el) {
      _anclaPorEntrada.set(id, { idDato: el.dataset.id, offset: el.getBoundingClientRect().top });
      return;
    }
  }
  _anclaPorEntrada.delete(id);
}

/**
 * Recupera la altura de una entrada: primero por su fila ancla, si existe;
 * si no, por el scrollY. El contenido puede pintarse unos cuadros después
 * (renderSmart), así que se reintenta un rato y se suelta en cuanto el
 * usuario toca la pantalla.
 *
 * @param {string} id
 */
function _restaurar(id) {
  const turno = ++_restauracion;
  const y = _scrollPorEntrada.get(id) ?? 0;
  const ancla = _anclaPorEntrada.get(id);
  const escapar = window.CSS?.escape ?? (v => v);

  const intento = () => {
    if (turno !== _restauracion) return;
    const el = ancla
      && document.querySelector(`.section.active [data-id="${escapar(ancla.idDato)}"]`);
    if (el) {
      const delta = el.getBoundingClientRect().top - ancla.offset;
      if (Math.abs(delta) > 2) _saltar(Math.max(0, window.scrollY + delta));
    } else if (Math.abs(window.scrollY - y) > 2) {
      _saltar(y);
    }
  };

  intento();
  if (y === 0 && !ancla) return;
  requestAnimationFrame(intento);
  for (const ms of REINTENTOS_MS) setTimeout(intento, ms);
}

function _alLlegar() {
  if (document.body.classList.contains('kid')) return;
  const id = _entradaActual();
  if (!id) _sellar();
  if (!_esMovil()) return;
  if (id) _restaurar(id);
  else _saltar(0);
}

function _alHacerScroll() {
  if (_rafScroll) return;
  _rafScroll = requestAnimationFrame(() => {
    _rafScroll = 0;
    const id = _entradaActual();
    if (id) _scrollPorEntrada.set(id, window.scrollY);
  });
}

/** Un toque puede llevar a otra sección: antes se anota qué se estaba leyendo. */
function _alTocar(e) {
  if (_esMovil() && e.target?.closest?.('a[href^="#"], [data-action], [data-modal]')) _anotarAncla();
}

/**
 * Al pasar a segundo plano anota la hora; al volver, si pasó el umbral, lleva
 * a Inicio arriba. `location.replace` y no un hash nuevo: el gesto de volver
 * no debe regresar a la pantalla que se dejó hace media hora.
 */
function _alCambiarVisibilidad() {
  if (document.visibilityState === 'hidden') {
    _ocultaDesde = Date.now();
    return;
  }
  const desde = _ocultaDesde;
  _ocultaDesde = 0;
  if (!desde || !_esMovil() || document.body.classList.contains('kid')) return;
  const hayHoja = document.querySelector('.modal-overlay[data-open]') !== null;
  const editando = document.activeElement?.matches?.(CAMPO_EN_EDICION) === true;
  if (!debeVolverAInicio(Date.now() - desde, hayHoja, editando)) return;
  if (_hashActual() === 'dash') {
    _restauracion += 1;
    _saltar(0);
  } else {
    location.replace('#dash');
  }
}

function _ajustarRestauracion() {
  if ('scrollRestoration' in history) {
    history.scrollRestoration = _esMovil() ? 'manual' : 'auto';
  }
}

// ── INIT ─────────────────────────────────────────────────────────

/**
 * Se llama una vez desde bootstrap.js, después de initRouter: su listener de
 * `hashchange` corre detrás del que muestra la sección.
 */
export function initVolver() {
  _ajustarRestauracion();
  window.matchMedia?.(MQ_MOVIL).addEventListener?.('change', _ajustarRestauracion);

  if (!_entradaActual()) _sellar();

  document.addEventListener('click', _alTocar, true);
  window.addEventListener('hashchange', _alLlegar);
  window.addEventListener('scroll', _alHacerScroll, { passive: true });
  document.addEventListener('visibilitychange', _alCambiarVisibilidad);
  // Si el usuario ya está moviendo la pantalla, la recuperación se suelta.
  const soltar = () => { _restauracion += 1; };
  for (const tipo of ['touchstart', 'wheel', 'keydown']) {
    window.addEventListener(tipo, soltar, { passive: true });
  }
}
