/**
 * infra/cuadros.js - los cuadros montados sobre el borde de la portada, en el
 * teléfono ([ADR 327](../../docs/DECISIONS/327-la-barra-de-metal-y-los-cuadros-sobre-el-borde.md)).
 *
 * Cada uno es un botón que cambia lo que se ve en la sección: su ícono, su
 * nombre y lo importante, centrados. Sus colores los pone la sección con
 * `--cuadro-*` (`styles/piezas-metal.css`). Van justo después de la portada.
 *
 * Puro: recibe los datos y devuelve HTML.
 */

import { icon } from './icons.js';
import { esc } from './utils.js';

/**
 * @param {{ accion: string, rotulo: string, abierto: string,
 *   cuadros: { id: string, nombre: string, dato: string, icono: string }[] }} datos
 */
export function htmlCuadros({ accion, rotulo, abierto, cuadros }) {
  return `
    <div class="cuadros"><div class="cuadros__fila" role="group" aria-label="${esc(rotulo)}">${cuadros.map(({ id, nombre, dato, icono }) => `
      <button type="button" class="cuadro" data-action="${accion}" data-cuadro="${id}" aria-pressed="${id === abierto}">
        ${icon(icono)}<span class="cuadro__nombre">${esc(nombre)}</span> <b class="cuadro__dato">${esc(dato)}</b>
      </button>`).join('')}
    </div></div>`;
}
