/**
 * barra-del-fondo.js - cuánto queda y cuánto se usa del fondo, en una sola
 * barra (ADR 356). La llevan "Te faltan" y "Este pago usa tu fondo".
 */

import { esc, f } from '../infra/utils.js';
import { MASCARA } from './inicio-mes.js';

const _parte = (clase, crece, texto, valor) => `<span class="fondo-barra__parte fondo-barra__parte--${clase}"${crece ? ` style="flex-grow:${crece}"` : ''}><span>${texto}</span> <b>${esc(valor)}</b></span>`;

/**
 * Con los valores ocultos no hay barra: lo que mide cada parte también los dice.
 * @param {{ queda: number, usa: number, oculto?: boolean, quedan?: string }} datos `quedan`: cómo se dice lo que queda.
 */
export function htmlBarraDelFondo({ queda, usa, oculto = false, quedan = 'Te quedan' }) {
  const parte = (clase, n, texto) => _parte(clase, oculto ? 0 : n, texto, oculto ? MASCARA : f(n));
  const abre = oculto ? '<span class="fondo-barra fondo-barra--aparte fondo-barra--oculta">' : `<span class="fondo-barra" style="--queda:${((queda / (queda + usa)) * 100).toFixed(2)}%">`;
  return `${abre}${queda > 0 ? `${parte('queda', queda, quedan)} ` : ''}${parte('usa', usa, queda > 0 ? 'Usas' : 'Usas todo')}</span>`;
}

/** Si un valor no cabe en su parte, los dos van encima y la barra queda delgada. Con la ventana ya abierta. */
export function ajustarBarraDelFondo(raiz) {
  for (const barra of raiz.querySelectorAll('.fondo-barra:not(.fondo-barra--oculta)')) {
    barra.classList.toggle('fondo-barra--aparte', [...barra.children].some(p => p.scrollWidth > p.clientWidth));
  }
}
