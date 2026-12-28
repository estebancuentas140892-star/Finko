/**
 * quedo-en.js - "Quedó en Día a día": lo que dice Finko al guardar desde el +
 * (ADR 288 y 293), igual si se escribió, se dijo o se llenó a mano. La
 * persona sigue donde estaba: "Ver" la lleva y "Deshacer" lo quita.
 */

import { verCuadroDelDia } from '../dominio/gastos/index.js';
import { parte } from '../infra/partes.js';
import { dispatch } from './actions.js';
import { mostrarToast } from './toast.js';

function _irA(accion, datos) {
  const puente = document.createElement('button');
  Object.assign(puente.dataset, { action: accion, ...datos });
  dispatch(puente, new Event('click'));
}

/**
 * @param {import('./mano-guardar.js').Guardado} r `parte`: dónde quedó. `ver`:
 *   lo que abre su detalle; sin él, "Ver" va a la parte. `titulo`: lo que se
 *   dice si no es "Quedó en ...". `despues`: lo que se ofrece al terminar.
 *   `otro`: apuntar otro, en lugar de "Ver" ("Apunte rápido"). `cifras` y
 *   `escena`: las de `mostrarToast()`.
 */
export function decirDondeQuedo({ parte: donde, deshacer, ver = null, titulo, detalle = '', despues, otro, cifras, escena }) {
  if (donde === 'gast') verCuadroDelDia();
  mostrarToast({
    titulo: titulo ?? `Quedó en ${parte(donde).nombre}`, detalle, cifras, escena,
    accion: { texto: 'Deshacer', alTocar: deshacer },
    enlace: otro ? { texto: 'Anotar otro', alTocar: otro } : { texto: 'Ver', alTocar: () => (ver ? _irA(ver.accion, { id: ver.id }) : _irA('ir-a-seccion', { target: donde })) },
  });
  despues?.();
}
