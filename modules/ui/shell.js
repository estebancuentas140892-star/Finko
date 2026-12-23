/**
 * shell.js - navigation state, theme toggle y sidebar colapsable.
 */

import { EventBus } from '../core/state.js';
import { updSaldo } from '../infra/render.js';
import { seccionDelHash } from '../infra/router.js';
import { initLetra } from './letra.js';

const THEME_KEY    = 'fk_theme';
const LIGHT_CLASS  = 'light-theme';
const SIDEBAR_KEY  = 'fk_sidebar_collapsed';

/**
 * Secciones que en móvil NO están en la barra inferior y viven dentro del
 * menú "Más". Cuando el usuario está en una de ellas, el botón "Más" se
 * resalta como activo (antes ninguna pestaña se resaltaba: cero "estás aquí").
 * Al sumar secciones nuevas al menú "Más", agregarlas aquí. Ahorro y sus 4
 * modalidades salieron del set en AH.7a (ADR 065): la casa subió a la barra
 * inferior y se resalta ella misma, con o sin hija adentro. Calendario entró
 * en el mismo movimiento, al bajar de la barra al menú. Deudas y Límites
 * salieron en la ficha 01 de la auditoría móvil (ADR 069): pasaron a ser
 * lentes del bloque Gastos, que se resalta él mismo.
 */
const MAS_SECTIONS = new Set([
  'tesoreria', 'movimientos', 'personales',
  'agenda', 'analisis', 'config',
]);

/**
 * Bloque Gastos (ADR 069): la portada (`gast`) y sus otras dos lentes. La
 * entrada de la barra inferior se resalta en las tres, igual que la de
 * Ahorro se resalta en sus 4 modalidades: en móvil es la única puerta al
 * bloque, así que sin esto navegar a "Por pagar" dejaba la barra sin
 * "estás aquí".
 */
const GRUPO_GASTOS = new Set(['gast', 'compromisos', 'fijos', 'deudas', 'presupuesto']);

/**
 * Bloque Inicio (APR.1c, ADR 092 D1): la portada Hoy (`dash`) y sus lentes
 * Aprende y Tu progreso. Mismo trato que el bloque Gastos: la entrada de la
 * barra inferior se resalta en las tres, con la clase de bloque y no
 * `active`, porque en escritorio esas lentes tienen filas propias.
 */
const GRUPO_INICIO = new Set(['dash', 'aprende', 'progreso']);

/**
 * Grupo Ahorro: sus cuatro lentes (Todo, `ahorro`, se retiró con el ADR 213).
 * Dos usos, uno por plataforma:
 *
 * - Desktop (INT.1b, ADR 059 D6): `.nav-subnav` solo se despliega mientras el
 *   hash activo pertenece al set; el resto del tiempo el grupo paga 1 fila en
 *   vez de 5.
 * - Móvil (AH.7a, ADR 065 D3): la entrada de la barra inferior se resalta en
 *   las cuatro. En móvil es la única puerta al grupo, así que hereda el "estás
 *   aquí" de grupo que antes daba el botón "Más".
 */
const GRUPO_AHORRO = new Set(['fondo', 'metas', 'apartados', 'inversion']);

/**
 * Umbral de monitor (DSK.10b, ADR 079 D4/D7). Desde acá la barra no se
 * pliega y el sub-nivel de Ahorro deja de depender del hash. Es el ancho en
 * el que el colapso deja de comprar píxeles: con la sección topada en 1440,
 * el contenido mide 1376 esté la barra expandida o colapsada, así que el
 * control cambiaba once nombres por cero espacio.
 */
const MQ_MONITOR = '(min-width: 1680px)';

function _enMonitor() {
  return window.matchMedia?.(MQ_MONITOR).matches === true;
}

/**
 * Despliega o repliega el sub-nivel del grupo Ahorro.
 *
 * Dos motivos para estar abierto, y basta uno: el hash pertenece al grupo
 * (INT.1b, ADR 059 D6) o la ventana llegó a monitor (ADR 079 D7), donde la
 * barra tiene sitio de sobra y el mapa completo se lee sin entrar a ningún
 * sitio. Bajo 1680 sigue pagando 1 fila en vez de 5, que es lo que resolvió
 * BUG-026.
 *
 * aria-controls, no data-section: la barra inferior también lleva una
 * entrada con data-section="ahorro" desde AH.7a, así que data-section no
 * identifica a la fila del grupo en el sidebar.
 *
 * @param {string} hash
 */
function _syncSubnavAhorro(hash) {
  const subnav  = document.getElementById('nav-subnav-ahorro');
  const trigger = document.querySelector('[aria-controls="nav-subnav-ahorro"]');
  if (!subnav || !trigger) return;

  const abierto = GRUPO_AHORRO.has(hash) || _enMonitor();
  subnav.hidden = !abierto;
  trigger.setAttribute('aria-expanded', String(abierto));
}

// ── THEME ───────────────────────────────────────────────────────

// Timer para quitar .theme-transitioning. Se guarda para resetear si el
// usuario hace toggle varias veces seguidas.
let _transitionTimer = null;

/**
 * Aplica el tema (dark/light) y activa una transicion suave.
 *
 * CFG.7: si el navegador soporta View Transitions API y el usuario no pidio
 * reduced-motion, el crossfade lo hace el navegador en un solo paint
 * (document.startViewTransition). Es mejora progresiva: donde no hay soporte
 * (Firefox, navegadores viejos) cae a la tecnica "class transitioning"
 * existente (.theme-transitioning, 280ms en themes.css), sin regresion.
 *
 * @param {boolean} light - true = tema claro, false = tema oscuro.
 */
function applyTheme(light) {
  conFundido(() => _ponerTema(light));
}

/** El cambio de tema en sí, sin fundido: lo envuelve `applyTheme`. */
function _ponerTema(light, { alArrancar = false } = {}) {
  document.body.classList.toggle(LIGHT_CLASS, light);
  localStorage.setItem(THEME_KEY, light ? 'light' : 'dark');
  _syncThemeButton(light);
  // Al arrancar, un cuadro después (MV2.28): `getComputedStyle` obliga a
  // estilizar el documento entero en el acto (40 ms a 4x en pleno arranque).
  if (alArrancar && typeof requestAnimationFrame === 'function') requestAnimationFrame(sincronizarColorBarra);
  else sincronizarColorBarra();
  EventBus.emit('theme:change', { light });
}

/**
 * ADR 098 D11 (hallazgo N15): las dos `<meta name="theme-color">` siguen el
 * tema del sistema operativo, no el de Finko. Con el teléfono en oscuro y
 * Finko en claro, la barra de estado quedaba negra sobre una app blanca. En
 * móvil las dos pasan a decir lo que se ve arriba: el color de la portada
 * (`--portada-1`, ADR 285) o, sin portada, el fondo vigente (`--fk-bg-base`,
 * que también cambia con la piel del perfil niño); en escritorio se dejan
 * como estaban.
 */
export function sincronizarColorBarra() {
  if (!window.matchMedia?.('(max-width: 1023px)').matches) return;
  const arriba = [...document.querySelectorAll('.con-portada[data-open]')].pop()
    ?? document.querySelector('.section.active')
    ?? document.body;
  const estilo = getComputedStyle(arriba);
  const color = (document.body.classList.contains('kid') ? '' : estilo.getPropertyValue('--portada-1').trim())
    || estilo.getPropertyValue('--fk-bg-base').trim();
  if (!color) return;
  document.querySelectorAll('meta[name="theme-color"]').forEach((m) => {
    m.setAttribute('content', color);
  });
}

/**
 * Lo mismo al cambiar de sección o abrir una pantalla completa. Después de
 * pintar: leer el estilo en el toque obligaría a calcularlo dos veces.
 */
let _barraPedida = false;
export function pedirColorBarra() {
  if (_barraPedida || typeof requestAnimationFrame !== 'function') return;
  _barraPedida = true;
  requestAnimationFrame(() => setTimeout(() => {
    _barraPedida = false;
    if (typeof document !== 'undefined') sincronizarColorBarra();
  }, 0));
}
EventBus.on('modal:cambio', pedirColorBarra);

/**
 * Aplica un cambio de piel con el fundido del cambio de tema (CFG.7): lo usan
 * el tema y el cambio de perfil (APR.3a, ADR 093 D1: "la app cambia de piel,
 * no de lugar"). View Transitions donde hay soporte; si no, la técnica
 * "class transitioning" de themes.css. Con reduce-motion, inmediato.
 *
 * @param {() => void} swap - el cambio de clases, síncrono.
 * @returns {Promise<void>} resuelve cuando el cambio ya está aplicado (con View
 *   Transitions ocurre un cuadro después): ahí se puede mover el foco.
 */
export function conFundido(swap) {
  const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

  // Con la página oculta no hay cuadros que fundir: el navegador aborta la
  // transición (InvalidStateError) o la deja esperando hasta su timeout.
  if (!reducedMotion && document.startViewTransition && document.visibilityState === 'visible') {
    const vt = document.startViewTransition(swap);
    // Una transición abortada rechaza `ready`: sin este catch llega a la
    // consola como "Uncaught (in promise)". El cambio igual se aplica.
    vt.ready.catch(() => {});
    return vt.updateCallbackDone.catch(() => {});
  }

  // Fallback: tecnica previa (class transitioning con CSS).
  if (_transitionTimer) clearTimeout(_transitionTimer);
  document.body.classList.add('theme-transitioning');
  swap();
  _transitionTimer = setTimeout(() => {
    document.body.classList.remove('theme-transitioning');
    _transitionTimer = null;
  }, 350);
  return Promise.resolve();
}

function _syncThemeButton(light) {
  // Puede haber más de un toggle a la vez: el checkbox de "Apariencia" en
  // Ajustes y el botón de icono del menú "Más" (NAV2.1a, ADR 040 D3).
  document.querySelectorAll('[data-action="theme-toggle"]').forEach((el) => {
    if (el.type === 'checkbox') {
      setTimeout(() => { el.checked = light; }, 0);
      return;
    }
    // Botón de icono: el glifo refleja el tema vigente (luna en oscuro,
    // sol en claro), misma convención que la sección Apariencia.
    const use = el.querySelector('.icon use');
    if (use) use.setAttribute('href', light ? '#i-sun' : '#i-moon');
    el.setAttribute('aria-pressed', String(light));
  });
}

export function toggleTheme() {
  applyTheme(!document.body.classList.contains(LIGHT_CLASS));
}

// ── ACTIVE NAV ──────────────────────────────────────────────────

export function markActiveNav(hash) {
  pedirColorBarra();
  // .nav-item: sidebar + barra inferior. .bloque-tabs__tab: las lentes del bloque Gastos (ADR 069) y las cuatro modalidades de Ahorro (ADR 104),
  // que son navegación y ya traen data-section.
  document.querySelectorAll(
    '.nav-item[data-section], .bloque-tabs__tab[data-section]'
  ).forEach(item => {
    // ADR 179 D1: una pestaña se enciende con su hash exacto (Fijos no es
    // Deudas); una fila del sidebar, con su sección (`#fijos` y `#deudas`
    // son Por pagar en escritorio).
    const active = item.classList.contains('bloque-tabs__tab')
      ? item.dataset.section === hash
      : item.dataset.section === seccionDelHash(hash);
    item.classList.toggle('active', active);
    item.setAttribute('aria-current', active ? 'page' : 'false');
  });

  // "Más" (barra inferior móvil, ADR 273) se enciende también en las
  // secciones que viven adentro, para no perder el "estás aquí". No toma el
  // nombre de esa sección (hallazgo H5 de la ficha 01, ADR 069): el lugar lo
  // dice el encabezado (R33).
  const masBtn = document.querySelector('.nav-item[data-section="mas"]');
  if (masBtn && MAS_SECTIONS.has(hash)) {
    masBtn.classList.add('active');
    masBtn.setAttribute('aria-current', 'page');
  }

  // La entrada de Gastos en la barra inferior (ADR 069) se resalta en las
  // tres lentes del bloque. Clase propia y no `active`: en escritorio esa
  // misma fila del sidebar convive con las filas de Deudas y de Límites, y
  // encender dos a la vez diría que el usuario está en dos sitios. La clase
  // solo se pinta bajo 1024px (responsive.css), donde esas filas no existen.
  const gastosBtn = document.querySelector('.nav-item[data-section="gast"]');
  if (gastosBtn) {
    gastosBtn.classList.toggle('nav-item--bloque-activo', GRUPO_GASTOS.has(hash) && hash !== 'gast');
  }
  const inicioBtn = document.querySelector('.nav-item[data-section="dash"]');
  if (inicioBtn) {
    inicioBtn.classList.toggle('nav-item--bloque-activo', GRUPO_INICIO.has(hash) && hash !== 'dash');
  }

  // La entrada de Ahorro en la barra inferior (AH.7a) se resalta en sus cuatro
  // lentes: en móvil es la única puerta al grupo. Su data-section ("ahorro")
  // no es un hash (ADR 213), así que el bucle de arriba nunca la enciende.
  // La entrada de desktop no entra: allá cada hija tiene su propia fila.
  const ahorroBtn = document.querySelector('.nav-item--mobile-only[data-section="ahorro"]');
  if (ahorroBtn) {
    const enGrupo = GRUPO_AHORRO.has(hash);
    ahorroBtn.classList.toggle('active', enGrupo);
    ahorroBtn.setAttribute('aria-current', enGrupo ? 'page' : 'false');
  }

  _syncSubnavAhorro(hash);
  ajustarRieles();

  _syncTopbar(hash);
  _syncBotonCentral(document.querySelector('.section.active'));

  // Cinta de saldo de la barra (INT.1d): su visibilidad depende del hash
  // (no se pinta en Inicio) y no todos los dominios llaman updSaldo() en su
  // propio listener de hashchange. markActiveNav corre en las 13 secciones,
  // así que es el único punto que garantiza la sincronía sin agregar un
  // listener por dominio.
  updSaldo();
}

/**
 * ORI.1g (ADR 215 D6): las pestañas de Gastos y Ahorro son un riel de una
 * fila; si no caben (320 px con la letra al 130 %), se desplaza. La activa
 * queda a la vista y el borde derecho se desvanece mientras quede algo por
 * ver (`data-sigue`, identidad.css). Un riel oculto mide 0 y se salta: se
 * ajusta cuando su sección se muestra.
 * @param {ParentNode} [raiz=document]
 */
export function ajustarRieles(raiz = document) {
  raiz.querySelectorAll(':is(.bloque-gastos, .bloque-ahorro) .bloque-tabs').forEach((riel) => {
    _vigilarRiel(riel);
    if (!riel.clientWidth) return;
    const activa = riel.querySelector('.bloque-tabs__tab.active');
    if (activa && riel.scrollWidth > riel.clientWidth + 1) {
      const r = riel.getBoundingClientRect();
      const a = activa.getBoundingClientRect();
      if (a.left < r.left) riel.scrollLeft -= r.left - a.left + 8;
      else if (a.right > r.right) riel.scrollLeft += a.right - r.right + 32;
    }
    _marcarRiel(riel);
  });
}

function _marcarRiel(riel) {
  riel.toggleAttribute('data-sigue', riel.scrollLeft + riel.clientWidth < riel.scrollWidth - 1);
}

// Las pestañas cambian de ancho sin que cambie la ventana: cuando llega la
// fuente o cambia la letra del sistema. Se vigila cada pestaña una vez.
const _pestanasVigiladas = new WeakSet();
let _vigiaRiel = null;
function _vigilarRiel(riel) {
  if (typeof ResizeObserver === 'undefined') return;
  _vigiaRiel ??= new ResizeObserver(() => ajustarRieles());
  riel.querySelectorAll('.bloque-tabs__tab').forEach((tab) => {
    if (_pestanasVigiladas.has(tab)) return;
    _pestanasVigiladas.add(tab);
    _vigiaRiel.observe(tab);
  });
}

/**
 * Escribe la teja + título de la barra superior (INT.1c, ADR 059 D1).
 *
 * No duplica un mapa de nombres/íconos por sección: lee la teja y el h1 que
 * cada sección ya pinta en su `.section__header` (R33), que showSection()
 * ya marcó `.active` antes de que corra este handler (initRouter llama
 * onNavigate después de showSection). Único caso especial, Inicio: su
 * header es `.perfil-inicio`, sin `.cat-teja` propia (el hero ya nombra la
 * app), así que cae al rótulo neutro.
 *
 * @param {string} _hash
 */
function _syncTopbar(_hash) {
  const iconWrap = document.getElementById('topbar-icon');
  const iconUse  = document.getElementById('topbar-icon-use');
  const titleEl  = document.getElementById('topbar-title');
  if (!iconWrap || !iconUse || !titleEl) return;

  const activo = document.querySelector('.section.active');
  const teja   = activo?.querySelector('.section__header .cat-teja');
  const h1     = activo?.querySelector('.section__header .section__title');

  const dom   = teja?.dataset.dom;
  const icono = teja?.querySelector('use')?.getAttribute('href') ?? '#i-home';
  const titulo = h1?.textContent.trim() || 'Inicio';

  if (dom) iconWrap.dataset.dom = dom;
  else delete iconWrap.dataset.dom;
  iconUse.setAttribute('href', icono);
  titleEl.textContent = titulo;

  _syncPrimarioTopbar(activo);
}

/**
 * Secciones cuyo encabezado no lleva primario pero sí tienen algo que
 * registrar (ADR 148 D3). Por cada una, las acciones a buscar dentro de la
 * sección, en orden: la primera que esté pintada gana. El Fondo no se "crea"
 * muchas veces: se aporta, y sin fondo se empieza.
 */
const _ALTA_SIN_ENCABEZADO = {
  'sec-fondo': ['ahorro-nuevo-aporte', 'ahorro-activar-fondo'],
};

/**
 * El botón de alta de una sección (ADR 148): el que dispara el botón central
 * de la barra de abajo. Es el mismo `.btn-primary` del encabezado que copia
 * la barra superior, así que no hay un mapa sección a acción que mantener.
 * A diferencia de la barra superior, acá sí cuenta el primario que solo
 * existe en el teléfono (`data-solo-movil`, ADR 133 D6).
 *
 * @param {Element|null} activo - `.section.active`.
 * @returns {HTMLElement|null} El botón con su `data-action`, o null si la
 *   sección no tiene alta a la vista (el botón central abre la hoja).
 */
export function altaDeSeccion(activo) {
  if (!activo) return null;
  const primario = activo.querySelector('.section__header > .btn-primary[data-action]');
  if (primario) return primario.hidden ? null : primario;
  for (const accion of _ALTA_SIN_ENCABEZADO[activo.id] ?? []) {
    const el = activo.querySelector(`[data-action="${accion}"]`);
    if (el) return el;
  }
  return null;
}

/**
 * ADR 148 D4: el nombre accesible del botón central dice lo que va a abrir.
 * Donde abre la hoja vuelve al que trae en el HTML, que se guarda la primera
 * vez en `data-aria-base`.
 *
 * @param {Element|null} activo - `.section.active`.
 */
/**
 * DEU.1a (ADR 207 D1): para quien cambia lo que abre el alta sin navegar ni
 * guardar (la puerta de Deudas que se ve).
 */
export function sincronizarBotonCentral() {
  _syncBotonCentral(document.querySelector('.section.active'));
}

function _syncBotonCentral(activo) {
  const boton = document.querySelector('.nav-item--registrar');
  if (!boton) return;
  boton.dataset.ariaBase ??= boton.getAttribute('aria-label') ?? '';
  const alta = altaDeSeccion(activo);
  const nombre = alta
    ? (alta.getAttribute('aria-label') || alta.dataset.barra || alta.textContent.trim())
    : '';
  boton.setAttribute('aria-label', nombre || boton.dataset.ariaBase);
}

/**
 * Espeja el primario del encabezado de la sección activa en la barra
 * (INT.1e, ADR 059 D3), en secundario. No duplica un mapa de acciones por
 * sección: lee el único `.btn-primary` que cada encabezado ya declara (R1,
 * un solo primario por pantalla) y copia texto + aria-label + data-action.
 * El texto sale de `data-barra` cuando el botón lo trae: en móvil ese botón
 * lleva el nombre corto ("+ Cuenta", ADR 106 D4) y acá va el completo.
 * MEJ.2a (ADR 227 D2): con `data-barra`, ese texto es también su nombre
 * accesible; el `aria-label` del encabezado es del teléfono, donde el botón
 * puede abrir otra cosa (en Mis cuentas, la hoja con ingresos).
 * Sin ese botón (Análisis, Ahorro, Movimientos, Fondo, Inversión, Ajustes)
 * o con `hidden` propio del dominio (ej. Deudas sin deudas activas), el
 * botón de la barra se oculta.
 *
 * @param {Element|null} activo - `.section.active`.
 */
function _syncPrimarioTopbar(activo) {
  const btnTop = document.getElementById('topbar-primario');
  if (!btnTop) return;

  // ADR 133 D6: un primario que solo existe en el teléfono no sube a la barra.
  const origen = activo?.querySelector('.section__header > .btn-primary:not([data-solo-movil])');
  if (!origen || origen.hidden) {
    btnTop.hidden = true;
    _syncJerarquiaPrimarios(false);
    return;
  }

  btnTop.textContent = origen.dataset.barra || origen.textContent.trim();
  const aria = origen.dataset.barra ? null : origen.getAttribute('aria-label');
  if (aria) btnTop.setAttribute('aria-label', aria);
  else btnTop.removeAttribute('aria-label');
  btnTop.dataset.action = origen.dataset.action;
  if (origen.dataset.modal) btnTop.dataset.modal = origen.dataset.modal;
  else delete btnTop.dataset.modal;
  btnTop.hidden = false;
  _syncJerarquiaPrimarios(true);
}

/**
 * D2 del ADR 079 (DSK.10a): un solo botón lleno por pantalla, y es el de la
 * pantalla.
 *
 * Hasta acá el primario de la sección viajaba a la barra superior en
 * `.btn-secondary`, a la izquierda del `.btn-primary` de "Registrar": la
 * acción propia de la pantalla quedaba más callada que una que no le
 * pertenece (en Gastos las dos empezaban por la misma palabra).
 *
 * Es una regla, no un mapa por sección: la decide la misma condición que
 * `_syncPrimarioTopbar` ya evalúa. Cuando la sección no tiene primario propio
 * (Análisis, Ahorro, Movimientos, Fondo, Inversión, Ajustes), "Registrar"
 * recupera el lleno, porque entonces sí es la acción principal disponible.
 *
 * @param {boolean} seccionTienePrimario
 */
function _syncJerarquiaPrimarios(seccionTienePrimario) {
  const btnTop     = document.getElementById('topbar-primario');
  const registrar  = document.querySelector('.topbar__registrar');
  if (btnTop) {
    btnTop.classList.toggle('btn-primary',   seccionTienePrimario);
    btnTop.classList.toggle('btn-secondary', !seccionTienePrimario);
  }
  if (registrar) {
    registrar.classList.toggle('btn-primary',   !seccionTienePrimario);
    registrar.classList.toggle('btn-secondary', seccionTienePrimario);
  }
}

// ── SIDEBAR COLLAPSE ────────────────────────────────────────────

/**
 * Sincroniza el boton colapsar: aria-expanded, aria-label y label de texto.
 * @param {boolean} collapsed
 */
function _syncCollapseButton(collapsed) {
  const btn = document.querySelector('[data-action="sidebar-toggle"]');
  if (!btn) return;
  btn.setAttribute('aria-expanded', String(!collapsed));
  btn.setAttribute('aria-label', collapsed ? 'Expandir navegación' : 'Colapsar navegación');
  const label = btn.querySelector('.nav-item__label');
  if (label) label.textContent = collapsed ? 'Expandir' : 'Colapsar';
}

/**
 * Agrega/quita title en los nav items del sidebar para mostrar un tooltip
 * nativo del navegador cuando los labels estan ocultos (modo colapsado).
 * @param {boolean} collapsed
 */
function _syncNavTitles(collapsed) {
  document.querySelectorAll('#sidebar .nav-item').forEach(item => {
    const label = item.querySelector('.nav-item__label');
    if (!label) return;
    if (collapsed) {
      item.title = label.textContent.trim();
    } else {
      item.removeAttribute('title');
    }
  });
}

let _sidebarTimer = null;

/**
 * Alterna el estado colapsado del sidebar y persiste en localStorage.
 * Activa la transicion CSS solo durante el toggle (clase sidebar-animating),
 * no en la carga inicial ni al redimensionar la ventana.
 */
export function toggleSidebarCollapse() {
  // En monitor no hay nada que plegar (ADR 079 D4): el botón está oculto,
  // así que esto solo cubre una llamada programática.
  if (_enMonitor()) return;

  // Activar transicion antes del toggle de clase
  if (_sidebarTimer) clearTimeout(_sidebarTimer);
  document.body.classList.add('sidebar-animating');

  const collapsed = document.body.classList.toggle('sidebar-collapsed');
  localStorage.setItem(SIDEBAR_KEY, String(collapsed));
  _syncCollapseButton(collapsed);
  _syncNavTitles(collapsed);

  // Limpiar la clase de transicion cuando el layout ya termino de animar
  _sidebarTimer = setTimeout(() => {
    document.body.classList.remove('sidebar-animating');
    _sidebarTimer = null;
  }, 300);
}

/**
 * Aplica al ancho actual las dos reglas de barra que dependen de él
 * (DSK.10b, ADR 079 D4 y D7).
 *
 * El estado persistido se **ignora** en monitor, no se borra: al volver por
 * debajo de 1680 el usuario recupera la barra como la dejó. Sin este
 * recálculo al cruzar el umbral, ensanchar la ventana con la barra plegada
 * la dejaba plegada y sin botón para desplegarla.
 */
function _syncBarraPorAncho() {
  const colapsada = !_enMonitor() && localStorage.getItem(SIDEBAR_KEY) === 'true';
  document.body.classList.toggle('sidebar-collapsed', colapsada);
  _syncCollapseButton(colapsada);
  _syncNavTitles(colapsada);
  _syncSubnavAhorro(location.hash.replace('#', ''));
}

/**
 * Restaura el estado del sidebar al iniciar la app y lo deja atado al ancho.
 * Se llama sincronamente antes del primer render para evitar parpadeo.
 */
export function initSidebarCollapse() {
  _syncBarraPorAncho();
  window.matchMedia?.(MQ_MONITOR).addEventListener?.('change', _syncBarraPorAncho);
}

// ── INIT ────────────────────────────────────────────────────────

export function initShell() {
  const saved = localStorage.getItem(THEME_KEY);
  // Al arrancar no hay tema anterior que fundir. Con fundido, el arranque
  // abría una View Transition: el tema claro llegaba un cuadro tarde (220 ms
  // de oscuro a claro en cada apertura) y, con la página oculta o el hilo
  // ocupado, la transición se abortaba con error en consola (PERF.11).
  _ponerTema(saved === 'light', { alArrancar: true });
  // ADR 265: borra el tamaño de letra que hubiera quedado de MEJ.3a.
  initLetra();

  // El primario de la barra (INT.1e) puede quedar desactualizado sin
  // navegar: Deudas oculta "+ Nueva deuda" al saldar la última, Límites
  // oculta "+ Límite" sin plan del mes. Un solo listener genérico evita un
  // mapa sección → evento (los nombres de section de state:change no son
  // 1:1 con el hash, ej. presupuesto emite 'presupuestos'), y el costo de
  // releer un `.btn-primary` en cada cambio es despreciable.
  EventBus.on('state:change', () => {
    const activo = document.querySelector('.section.active');
    _syncPrimarioTopbar(activo);
    _syncBotonCentral(activo);
  });

  // ORI.1g (ADR 215 D6): el desvanecido sigue al dedo y al ancho.
  document.addEventListener('scroll', (e) => {
    if (e.target?.matches?.('.bloque-tabs')) _marcarRiel(e.target);
  }, { capture: true, passive: true });
  window.addEventListener('resize', () => ajustarRieles(), { passive: true });
}
