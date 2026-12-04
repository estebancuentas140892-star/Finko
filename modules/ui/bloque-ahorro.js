/**
 * bloque-ahorro.js - la cabecera y el riel del bloque Ahorro (móvil).
 *
 * Ficha 04 de la auditoría móvil (ADR 069 D7, hallazgos AH2/AH3/AH5): dentro
 * de Ahorro no se podía ir de lado. De Metas a Reservas había que subir a la
 * casa y volver a bajar (2 toques y un scroll), mientras que en el bloque
 * Gastos cambiar de lente cuesta 1 toque. Los dos bloques de la barra tenían
 * la misma promesa y dos modelos internos distintos.
 *
 * ADR 104 (MV2.12): ir de lado es una barra y filtrar, un chip. Las hijas
 * pintan la barra del bloque Gastos (`.bloque-tabs`), con la etiqueta corta y
 * el nombre completo para el lector de pantalla. Reservas lleva un punto en
 * la esquina cuando una reserva está lista para reiniciar.
 *
 * AHO.1a (ADR 212 D1 y D2, revisa el ADR 125): el bloque tiene una sola
 * cabecera, la misma en las cinco lentes: la teja verde, "Ahorro" y el ojo.
 * Debajo, el riel con Todo primero (`#ahorro`, lo guardado en las cuatro
 * formas) y las cuatro modalidades; y bajo el riel, para qué sirve la lente.
 * En Todo esa línea va bajo el nombre: "Lo que guardas y para qué". Si las
 * cinco no caben (320 px con la letra grande), el riel se desliza y un
 * desvanecido avisa que hay más; nunca parte una palabra.
 *
 * El orden de las modalidades es el de `MODALIDADES_AHORRO`, que es el único
 * que significa algo: va por certeza de uso, de lo que ojalá no uses a lo que
 * crece solo. Ninguna hija puede reordenarlo por su cuenta (AH3).
 *
 * Solo se ve bajo 1024px (responsive.css e identidad.css): en escritorio la
 * subnav del sidebar ya permite el salto lateral.
 */

import { S } from '../core/state.js';
import { registrarRender } from '../infra/render.js';
import { MODALIDADES_AHORRO, partirEtiquetaModalidad } from '../dominio/ahorro/logic.js';
import { apartadosActivos, estaListoParaReiniciar } from '../dominio/apartados/logic.js';
import { pintarEstadoLente } from './bloque-gastos.js';

/** Todo: la lente que suma las cuatro (ADR 212 D2). */
const TODO = Object.freeze({
  hash: 'ahorro', etiqueta: 'Todo tu ahorro', corto: 'Todo', para: 'Lo que guardas y para qué',
});

/**
 * Las cinco celdas del riel, en su orden: Todo y las cuatro modalidades.
 * `seccion` de `MODALIDADES_AHORRO` es el hash de destino, no la clave del
 * dominio (el fondo vive en `#fondo` desde DIS.18).
 */
export const MODALIDADES_BLOQUE_AHORRO = [
  TODO,
  ...MODALIDADES_AHORRO.map(m => ({
    hash: m.seccion, etiqueta: m.label, corto: partirEtiquetaModalidad(m).corto, para: m.para,
  })),
];

/** Las cinco secciones que reciben la cabecera. */
const HIJAS = MODALIDADES_BLOQUE_AHORRO.map(m => m.hash);

/** La única modalidad que avisa desde la barra (ADR 104 D3). */
const HASH_RESERVAS = 'apartados';

// ── RENDER ───────────────────────────────────────────────────────

/**
 * Devuelve el HTML del riel. Pura: no lee S, no toca el DOM.
 *
 * Las etiquetas son constantes del dominio, no datos del usuario: no pasan
 * por esc(). Quien marca la celda vigente es markActiveNav() (shell.js), con
 * el mismo mecanismo del resto del nav: la barra es navegación. El punto de
 * Reservas nace oculto; su estado lo escribe sincronizarBloqueAhorro().
 *
 * @returns {string} HTML listo para inyectar.
 */
export function htmlBarraBloqueAhorro() {
  const celdas = MODALIDADES_BLOQUE_AHORRO.map(({ hash, etiqueta, corto }) => {
    const punto = hash === HASH_RESERVAS
      ? '<span class="badge bloque-tabs__badge bloque-tabs__badge--punto" aria-hidden="true" hidden></span>'
      : '';
    return `
      <a class="bloque-tabs__tab" href="#${hash}" data-section="${hash}" aria-label="${etiqueta}">
        <span class="bloque-tabs__label">${corto}</span>${punto}
      </a>`;
  }).join('');

  return `<nav class="bloque-tabs bloque-tabs--ahorro" aria-label="Formas de ahorro">${celdas}</nav>`;
}

/**
 * La cabecera entera de una lente: el nombre del bloque con su ojo, el riel
 * y para qué sirve la lente (ADR 212 D1). Pura.
 *
 * El ojo es el de cada sección (`bloque-saldo-visibilidad`, ADR 166): tapa
 * la lente donde está (`claveDelOjo` lee `sec-*`).
 *
 * @param {string} hash una de las cinco lentes.
 * @returns {string} HTML.
 */
export function htmlBloqueAhorro(hash) {
  const lente = MODALIDADES_BLOQUE_AHORRO.find(m => m.hash === hash) ?? TODO;
  const enTodo = lente.hash === TODO.hash;
  return `
    <div class="bloque-ahorro${enTodo ? ' bloque-ahorro--todo' : ''}">
      <div class="bloque-ahorro__cab">
        <span class="cat-teja bloque-ahorro__teja" data-dom="ahorro" aria-hidden="true"><svg class="icon" aria-hidden="true"><use href="#i-ahorro"/></svg></span>
        <p class="bloque-ahorro__titulo">Ahorro</p>
        <button type="button" class="bloque-ahorro__ojo" data-action="bloque-saldo-visibilidad"
                aria-pressed="false" aria-label="Ocultar tus saldos"><svg class="icon" aria-hidden="true"><use href="#i-eye"/></svg></button>
      </div>
      ${enTodo ? `<p class="bloque-ahorro__para bloque-ahorro__para--cab">${lente.para}</p>` : ''}
      ${htmlBarraBloqueAhorro()}
      ${enTodo ? '' : `<p class="bloque-ahorro__para">${lente.para}</p>`}
    </div>`;
}

/**
 * Cuántas reservas están listas para reiniciar. Mismo criterio que el aviso
 * `apartado-listo` del motor (infra/avisos.js): si contaran distinto, la
 * barra diría una cosa e Inicio otra.
 *
 * @param {typeof S} [state=S]
 * @returns {{reservasListas:number}}
 */
export function estadoBloqueAhorro(state = S) {
  const reservasListas = apartadosActivos(state.apartados).filter(estaListoParaReiniciar).length;
  return { reservasListas };
}

/**
 * Escribe el punto de Reservas en las copias de la barra.
 * No-op si la barra no está en el DOM.
 *
 * @param {{reservasListas:number}} [estado]
 */
export function sincronizarBloqueAhorro(estado = estadoBloqueAhorro()) {
  pintarEstadoLente(HASH_RESERVAS, estado.reservasListas, 'Reservas',
    n => (n === 1 ? 'una lista para reiniciar' : `${n} listas para reiniciar`), true);
}

// ── EL RIEL QUE SE DESLIZA (ADR 212 D1) ──────────────────────────

/**
 * Marca de qué lado al riel le queda algo por mostrar, para el desvanecido
 * de ese lado. Sin desborde no hay clase y no hay máscara.
 * @param {HTMLElement} riel
 */
export function marcarDesborde(riel) {
  const resto = riel.scrollWidth - riel.clientWidth;
  const izq = resto > 1 && riel.scrollLeft > 1;
  const der = resto > 1 && riel.scrollLeft < resto - 1;
  riel.classList.toggle('bloque-tabs--mas-izq', izq);
  riel.classList.toggle('bloque-tabs--mas-der', der);
}

/**
 * Lleva la celda vigente a la vista dentro de su riel, sin mover la página.
 * @param {HTMLElement} riel
 */
function _verVigente(riel) {
  const tab = riel.querySelector('.bloque-tabs__tab.active');
  if (!tab || riel.scrollWidth <= riel.clientWidth) { marcarDesborde(riel); return; }
  const ini = tab.offsetLeft - 12;
  const fin = tab.offsetLeft + tab.offsetWidth + 12 - riel.clientWidth;
  if (riel.scrollLeft > ini) riel.scrollLeft = Math.max(0, ini);
  else if (riel.scrollLeft < fin) riel.scrollLeft = fin;
  marcarDesborde(riel);
}

function _rieles() {
  return [...document.querySelectorAll('.bloque-ahorro .bloque-tabs--ahorro')];
}

// ── INIT ─────────────────────────────────────────────────────────

/**
 * Inyecta la cabecera en las cinco lentes y engancha el punto de Reservas al
 * render global. Se llama una sola vez desde bootstrap.js, antes del router:
 * markActiveNav corre en su primera pasada y necesita las celdas ya en el DOM
 * para marcar la vigente.
 */
export function initBloqueAhorro() {
  for (const hash of HIJAS) {
    const slot = document.getElementById(`chips-${hash}`);
    if (slot) slot.innerHTML = htmlBloqueAhorro(hash);
  }
  sincronizarBloqueAhorro();
  registrarRender(() => sincronizarBloqueAhorro());

  const rieles = _rieles();
  for (const riel of rieles) riel.addEventListener('scroll', () => marcarDesborde(riel), { passive: true });
  const alCambiar = () => requestAnimationFrame(() => _rieles().forEach(_verVigente));
  window.addEventListener('hashchange', alCambiar);
  if (typeof ResizeObserver === 'function') {
    const ro = new ResizeObserver(alCambiar);
    rieles.forEach(r => ro.observe(r));
  }
}
