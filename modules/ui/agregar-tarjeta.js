/**
 * agregar-tarjeta.js - crear una tarjeta de crédito sin perder lo que se está
 * anotando ([ADR 340](../../docs/DECISIONS/340-la-tarjeta-puede-no-deber-nada.md) D4).
 *
 * El formulario es el de Mis cuentas: "Agregar cuenta" escoge el banco y
 * `modal-compromiso` pide lo demás. Este archivo solo avisa cuando se cierran.
 */

import { S } from '../core/state.js';
import { TARJETA_PREFIJO } from '../core/constants.js';
import { dispatch } from './actions.js';

const _HOJAS = ['modal-agregar-cuenta', 'modal-compromiso'];

/**
 * @param {(origen: string|null) => void} alVolver Recibe la tarjeta nueva como
 *   la guarda un gasto (`tc:` y su id), o null si se cerró sin crearla.
 */
export function agregarTarjeta(alVolver) {
  const antes = new Set((S.compromisos ?? []).map(c => c.id));
  const hojas = _HOJAS.map(id => document.getElementById(id)).filter(Boolean);
  const puente = document.createElement('button');
  puente.dataset.action = 'tc-agregar';
  dispatch(puente, new Event('click'));
  // De una hoja a la otra se pasa en el mismo instante: el observador avisa
  // después, así que si ninguna está abierta es que se terminó.
  const vigia = new MutationObserver(() => {
    if (hojas.some(h => h.hasAttribute('data-open'))) return;
    vigia.disconnect();
    const nueva = (S.compromisos ?? []).find(c => !antes.has(c.id));
    setTimeout(() => alVolver(nueva ? TARJETA_PREFIJO + nueva.id : null), 0);
  });
  hojas.forEach(h => vigia.observe(h, { attributes: true, attributeFilter: ['data-open'] }));
}
