/**
 * bloque-ahorro.js - la cabecera y las pestañas del bloque Ahorro (móvil).
 *
 * Ficha 04 de la auditoría móvil (ADR 069 D7, hallazgos AH2/AH3/AH5): dentro
 * de Ahorro no se podía ir de lado. De Metas a Reservas había que subir a la
 * casa y volver a bajar (2 toques y un scroll), mientras que en el bloque
 * Gastos cambiar de lente cuesta 1 toque. Los dos bloques de la barra tenían
 * la misma promesa y dos modelos internos distintos.
 *
 * ADR 104 (MV2.12): ir de lado es una barra y filtrar, un chip. Las hijas
 * pintan la barra del bloque Gastos (`.bloque-tabs`), con la etiqueta corta y
 * el nombre completo para el lector de pantalla. Reservas lleva un punto
 * junto a su nombre cuando una reserva está lista para reiniciar.
 *
 * AHO.2 ([ADR 213](../../docs/DECISIONS/213-ahorro-sin-todo-como-gastos.md),
 * revisa el 212 D1 y D2): sin la lente Todo. La cabecera es la de Gastos,
 * igual en las cuatro lentes: la fila del nombre (la teja verde, "Ahorro" y
 * el ojo) y debajo las cuatro pestañas en dos pares que se envuelven (una
 * fila si caben; si no, 2 x 2, TEL.1b). Sin línea de para qué: lo que pide
 * atención lo dice Inicio y cómo vas lo dice cada lente. El dibujo es el de
 * Gastos (`:is(.bloque-gastos, .bloque-ahorro)` en las hojas de estilo).
 *
 * El orden de las modalidades es el de `MODALIDADES_AHORRO`, que es el único
 * que significa algo: va por certeza de uso, de lo que ojalá no uses a lo que
 * crece solo. Ninguna hija puede reordenarlo por su cuenta (AH3). La entrada
 * "Ahorro" de la barra de abajo abre la primera, como "Gastos" abre Día a día.
 *
 * Solo se ve bajo 1024px (responsive.css e identidad.css): en escritorio la
 * subnav del sidebar ya permite el salto lateral.
 */

import { S } from '../core/state.js';
import { registrarRender } from '../infra/render.js';
import { MODALIDADES_AHORRO, partirEtiquetaModalidad } from '../dominio/ahorro/logic.js';
import { apartadosActivos, estaListoParaReiniciar } from '../dominio/apartados/logic.js';
import { pintarEstadoLente } from './bloque-gastos.js';
import { htmlBotonAyuda } from './orientacion.js';

/**
 * Las cuatro pestañas, en su orden. `seccion` de `MODALIDADES_AHORRO` es el
 * hash de destino, no la clave del dominio (el fondo vive en `#fondo` desde
 * DIS.18).
 */
export const MODALIDADES_BLOQUE_AHORRO = MODALIDADES_AHORRO.map(m => ({
  hash: m.seccion, etiqueta: m.label, corto: partirEtiquetaModalidad(m).corto,
}));

/** Las cuatro secciones que reciben la cabecera. */
const HIJAS = MODALIDADES_BLOQUE_AHORRO.map(m => m.hash);

/** La única modalidad que avisa desde la barra (ADR 104 D3). */
const HASH_RESERVAS = 'apartados';

/** La pestaña que depende del nivel (ADR 230 D12): `piezas.js` la oculta. */
const PIEZA_DE_PESTANA = { inversion: 'ahorro-inversion' };

// ── RENDER ───────────────────────────────────────────────────────

/**
 * Devuelve el HTML de las pestañas. Pura: no lee S, no toca el DOM.
 *
 * Las etiquetas son constantes del dominio, no datos del usuario: no pasan
 * por esc(). Quien marca la celda vigente es markActiveNav() (shell.js), con
 * el mismo mecanismo del resto del nav: la barra es navegación. El punto de
 * Reservas nace oculto; su estado lo escribe sincronizarBloqueAhorro().
 *
 * Dos pares, como Gastos (TEL.1b, ADR 199 D5): Fondo y Reservas, Metas e
 * Inversión. Una fila mientras las cuatro quepan; si no, 2 x 2 en el mismo
 * orden de lectura.
 *
 * @returns {string} HTML listo para inyectar.
 */
export function htmlBarraBloqueAhorro() {
  const celda = ({ hash, etiqueta, corto }) => {
    const punto = hash === HASH_RESERVAS
      ? '<span class="badge bloque-tabs__badge bloque-tabs__badge--punto" aria-hidden="true" hidden></span>'
      : '';
    const pieza = PIEZA_DE_PESTANA[hash] ? ` data-pieza="${PIEZA_DE_PESTANA[hash]}"` : '';
    return `
          <a class="bloque-tabs__tab" href="#${hash}" data-section="${hash}"${pieza} aria-label="${etiqueta}">
            <span class="bloque-tabs__label">${corto}</span>${punto}
          </a>`;
  };
  const pares = [MODALIDADES_BLOQUE_AHORRO.slice(0, 2), MODALIDADES_BLOQUE_AHORRO.slice(2)]
    .map(par => `
        <div class="bloque-tabs__par">${par.map(celda).join('')}
        </div>`).join('');

  return `<nav class="bloque-tabs bloque-tabs--ahorro" aria-label="Formas de ahorro">${pares}</nav>`;
}

/**
 * La cabecera entera, la misma en las cuatro lentes: la fila del nombre con
 * su ojo y debajo las pestañas (ADR 213). Pura.
 *
 * El ojo es el de cada sección (`bloque-saldo-visibilidad`, ADR 166): tapa
 * la lente donde está (`claveDelOjo` lee `sec-*`). ORI.1a (ADR 215 D2): el
 * (?) antes del ojo abre la hoja de la pestaña a la vista.
 *
 * @returns {string} HTML.
 */
export function htmlBloqueAhorro() {
  return `
    <div class="bloque-ahorro">
      <div class="bloque-ahorro__cab">
        <span class="cat-teja bloque-ahorro__teja" data-dom="ahorro" aria-hidden="true"><svg class="icon" aria-hidden="true"><use href="#i-ahorro"/></svg></span>
        <p class="bloque-ahorro__titulo">Ahorro</p>
        ${htmlBotonAyuda('bloque-ahorro__ayuda')}
        <button type="button" class="bloque-ahorro__lupa" data-action="buscar-abrir"
                aria-haspopup="dialog" aria-label="Buscar en Finko"><svg class="icon" aria-hidden="true"><use href="#i-search"/></svg></button>
        <button type="button" class="bloque-ahorro__ojo" data-action="bloque-saldo-visibilidad"
                aria-pressed="false" aria-label="Ocultar tus saldos"><svg class="icon" aria-hidden="true"><use href="#i-eye"/></svg></button>
      </div>
      ${htmlBarraBloqueAhorro()}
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
    n => (n === 1 ? 'una lista para reiniciar' : `${n} listas para reiniciar`), 'punto');
}

// ── INIT ─────────────────────────────────────────────────────────

/**
 * Inyecta la cabecera en las cuatro lentes y engancha el punto de Reservas
 * al render global. Se llama una sola vez desde bootstrap.js, antes del
 * router: markActiveNav corre en su primera pasada y necesita las celdas ya
 * en el DOM para marcar la vigente.
 */
export function initBloqueAhorro() {
  for (const hash of HIJAS) {
    const slot = document.getElementById(`chips-${hash}`);
    if (slot) slot.innerHTML = htmlBloqueAhorro();
  }
  sincronizarBloqueAhorro();
  registrarRender(() => sincronizarBloqueAhorro());
}
