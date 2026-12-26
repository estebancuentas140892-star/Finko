/**
 * router.js - hash routing
 * Maps URL hash → section visibility.
 * Contract: sections have id="sec-{hash}" and use .active class.
 */

const SECTIONS = new Map([
  ['dash',        'sec-dash'],
  ['movimientos', 'sec-movimientos'],
  ['gast',        'sec-gast'],
  ['compromisos', 'sec-compromisos'],
  // GAS.7a (ADR 179 D1): las pestañas Fijos y Deudas del bloque Gastos son
  // dos lentes de la misma sección. Cada una tiene su hash para que la barra
  // marque cuál está activa; las dos muestran `sec-compromisos`.
  ['fijos',       'sec-compromisos'],
  ['deudas',      'sec-compromisos'],
  ['agenda',      'sec-agenda'],
  ['personales',  'sec-personales'],
  ['tesoreria',   'sec-tesoreria'],
  ['fondo',       'sec-fondo'],
  ['metas',       'sec-metas'],
  ['apartados',   'sec-apartados'],
  ['inversion',   'sec-inversion'],
  ['presupuesto', 'sec-presupuesto'],
  ['analisis',    'sec-analisis'],
  ['config',      'sec-config'],
  // ADR 273: solo en el teléfono; ui/menu-mas.js lo devuelve a Inicio en ancho.
  ['mas',         'sec-mas'],
]);

// Hashes retirados: redirigen al destino indicado (bookmarks viejos, etc.).
// ADR 101 D2: Aprende y Tu progreso salieron de la app del adulto. Un enlace
// viejo a cualquiera de los dos llega a Inicio en vez de quedar en blanco.
// ADR 213 (revisa el 212 D2): la lente Todo (`#ahorro`) se retiró; un enlace
// viejo llega al fondo, la primera de las cuatro lentes.
const REDIRECTS = new Map([
  ['calc', 'dash'],
  ['aprende', 'dash'],
  ['progreso', 'dash'],
  ['ahorro', 'fondo'],
]);

const DEFAULT_HASH = 'dash';

/** Donde el aviso de lo recién hecho sale arriba: abajo taparía los botones. */
const AVISO_ARRIBA = new Set(['sec-dash', 'sec-gast', 'sec-compromisos', 'sec-presupuesto']);

function currentHash() {
  return location.hash.slice(1) || DEFAULT_HASH;
}

/**
 * La sección dueña de un hash, nombrada por su propio hash: `fijos` y
 * `deudas` son de `compromisos` (ADR 179 D1); el resto, de sí mismo. Un hash
 * que no es de ninguna sección se devuelve tal cual.
 *
 * @param {string} hash
 * @returns {string}
 */
export function seccionDelHash(hash) {
  const id = SECTIONS.get(hash);
  return id ? id.slice('sec-'.length) : hash;
}

/** Muestra la sección del hash y oculta las demás. Devuelve su id. */
function showSection(hash) {
  const resolved = REDIRECTS.get(hash) ?? hash;
  if (resolved !== hash) {
    history.replaceState(null, '', `#${resolved}`);
    hash = resolved;
  }
  const targetId = SECTIONS.get(hash) ?? SECTIONS.get(DEFAULT_HASH);

  for (const [, sectionId] of SECTIONS) {
    const el = document.getElementById(sectionId);
    if (el) el.classList.toggle('active', sectionId === targetId);
  }
  // Para lo que vive fuera de las secciones (los avisos). Va como clase y no
  // con `body:has(...)`, que recalcula la página entera (ADR 313 D1).
  document.body.classList.toggle('aviso-arriba', AVISO_ARRIBA.has(targetId));
  return targetId;
}

/**
 * Mueve el foco a la sección recién mostrada. Tiene tabindex="-1" +
 * aria-labelledby: al recibir foco, el lector de pantalla anuncia el título
 * de la sección como landmark.
 *
 * Con un modal abierto no: una acción que navega y abre un modal en el mismo
 * tick (ir-a-crear-cuenta) le sacaría el foco al modal, porque el `inert` del
 * fondo llega un cuadro después de abrirlo (PERF.11, modales.js).
 */
function enfocarSeccion(targetId) {
  if (document.querySelector('.modal-overlay[data-open]')) return;
  document.getElementById(targetId)?.focus({ preventScroll: true });
}

export function initRouter(onNavigate) {
  let inicial = true;
  const handler = () => {
    const hash = currentHash();
    const targetId = showSection(hash);
    // Con el hash ya resuelto: un hash retirado (`#ahorro`) marca la lente a
    // la que redirige (ADR 213), no la vieja.
    onNavigate?.(currentHash());
    // El foco va al final, después de onNavigate (PERF.12): `focus()` obliga
    // a estilizar y maquetar en el acto la sección recién mostrada (~120 ms
    // con Gastos en un teléfono de gama media), y si onNavigate toca clases
    // después, el cuadro vuelve a estilizar ~900 elementos. Al final, una sola
    // pasada. En la carga inicial no se mueve, para no robar el foco antes
    // del skip link.
    if (!inicial) enfocarSeccion(targetId);
    inicial = false;
  };

  window.addEventListener('hashchange', handler);
  handler();
}

export function navigate(hash) {
  location.hash = hash;
}

export { SECTIONS, REDIRECTS, DEFAULT_HASH };
