/**
 * formas.js - las formas de contarle algo a Finko (ADR 324): hablar, leer un
 * documento, pegar un mensaje y escribir. Las mismas en el + y en Inicio recién llegado.
 * Hablar y leer un documento pesan igual: ninguna va por encima de la otra.
 * Puro, y aparte de `apunte.js` para que Inicio no cargue el formulario.
 */

import { icon } from '../infra/icons.js';
import { esc } from '../infra/utils.js';

/**
 * @param {boolean} voz ¿Este navegador puede oír? Sin voz, el documento ocupa el renglón.
 * @param {{ desdeInicio?: boolean, tipo?: string }} [d] `desdeInicio`: abren el
 *   + y siguen ahí. `tipo`: qué se va a anotar.
 */
export function htmlFormas(voz, { desdeInicio = false, tipo = '' } = {}) {
  const accion = forma => (desdeInicio ? `data-action="registrar-forma" data-forma="${forma}"${tipo ? ` data-tipo="${esc(tipo)}"` : ''}` : `data-action="apunte-${forma}"`);
  const boton = (forma, icono, texto, clase) => `<button type="button" class="${clase}" ${accion(forma)}>${icon(icono)}<span>${texto}</span></button>`;
  return `
  <div class="formas${voz ? '' : ' formas--sin-voz'}">
    ${voz ? boton('hablar', 'micro', 'Hablar', 'formas__hablar') : ''}
    <div class="formas__documento" role="group" aria-label="Leer documento">
      <p aria-hidden="true">Leer documento</p>${boton('foto', 'camara', 'Foto', 'formas__de')}${boton('archivo', 'doc', 'Archivo', 'formas__de')}
    </div>
    <div class="formas__otras">${boton('mensaje', 'nota', 'Mensaje', 'formas__otra')}${boton('escribir', 'edit', 'Escribir', 'formas__otra')}</div>
  </div>`;
}
