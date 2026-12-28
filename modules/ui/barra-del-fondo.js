/**
 * barra-del-fondo.js - cuánto queda y cuánto sale, en una línea para comparar
 * (ADR 360 y 371). La llevan "Te faltan", "Este pago usa tu fondo" y, con lo
 * que se guarda en vez de lo que se usa, "Guarda para una emergencia" (ADR 374).
 */

import { esc, f } from '../infra/utils.js';
import { MASCARA } from './inicio-mes.js';

/**
 * Con los valores ocultos no hay línea: lo que mide cada parte también los dice.
 * @param {{ queda: number, usa: number, oculto?: boolean, esPlan?: boolean, guarda?: boolean }} datos `esPlan`: todavía no se descuenta nada. `guarda`: lo que sale va al fondo.
 */
export function htmlBarraDelFondo({ queda, usa, oculto = false, esPlan = false, guarda = false }) {
  const parte = (clase, n, texto) => `<span class="fondo-barra__parte fondo-barra__parte--${clase}"><span>${texto}</span> <b>${esc(oculto ? MASCARA : f(n))}</b></span>`;
  const usas = guarda ? 'Guardas' : `${esPlan ? 'Usarías' : 'Usas'}${queda > 0 ? '' : ' todo'}`;
  const linea = oculto ? '' : `<span class="fondo-barra__linea" style="--queda:${((queda / (queda + usa)) * 100).toFixed(2)}%" aria-hidden="true"></span>`;
  return `<span class="fondo-barra${guarda ? ' fondo-barra--guarda' : ''}">${queda > 0 ? `${parte('queda', queda, esPlan ? 'Te quedarían' : 'Te quedan')} ` : ''}${parte('usa', usa, usas)}${linea}</span>`;
}
