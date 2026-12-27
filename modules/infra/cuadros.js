/**
 * infra/cuadros.js - los cuadros de una sección: los montados sobre el borde de la portada, en el
 * teléfono ([ADR 327](../../docs/DECISIONS/327-la-barra-de-metal-y-los-cuadros-sobre-el-borde.md)).
 *
 * Cada uno es un botón que cambia lo que se ve en la sección: su ícono, su
 * nombre y lo importante, centrados. Sus colores los pone la sección con
 * `--cuadro-*` (`styles/piezas-metal.css`). Van justo después de la portada.
 *
 * Y los de empezar, cuando la sección está vacía (ADR 329).
 *
 * Puro: recibe los datos y devuelve HTML.
 */

import { icon } from './icons.js';
import { tejaMarca } from './marcas.js';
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

/**
 * Por dónde empezar en una sección vacía: cuadros de metal como los de los
 * bancos, cada uno en su color y con la línea negra de las categorías (ADR 329).
 * El último es "otro", en plata, y abre lo mismo sin nada escogido.
 * @param {{ accion: string, dato: string, otro: string,
 *   cuadros: { valor: string, nombre: string, dibujo: string, color: string }[] }} datos
 *   `dato`: el `data-*` donde va el valor.
 */
export function htmlCuadrosParaEmpezar({ accion, dato, otro, cuadros }) {
  return `
    <div class="para-empezar pu-lugares">${cuadros.map(({ valor, nombre, dibujo, color }) => `
      <button type="button" class="pu-lugar" data-action="${accion}" data-${dato}="${esc(valor)}" aria-haspopup="dialog" style="--marca-fondo:${color};--marca-tinta:#000">${tejaMarca({ color, texto: '#000000', simbolo: dibujo })}<span>${esc(nombre)}</span></button>`).join('')}
      <button type="button" class="pu-lugar pu-lugar--otro" data-action="${accion}" aria-haspopup="dialog"><span class="pu-lugar__logo" aria-hidden="true">${icon('plus')}</span><span>${esc(otro)}</span></button>
    </div>`;
}
