/**
 * quedo-en.js - "Quedó en Día a día": lo que dice Finko al guardar desde el +
 * (ADR 288 y 293), igual si se escribió, se dijo o se llenó a mano. La
 * persona sigue donde estaba: "Ver" la lleva y "Deshacer" lo quita.
 */

import { verCuadroDelDia } from '../dominio/gastos/index.js';
import { parte } from '../infra/partes.js';
import { dispatch } from './actions.js';
import { abrirFactura } from './factura-sellada.js';
import { mostrarToast } from './toast.js';

const _enTelefono = () => window.matchMedia?.('(max-width: 1023.98px)').matches === true;

/** Lo que, en el teléfono, se dice con su factura. */
const _CON_FACTURA = new Set(['gasto-detalle', 'ingreso-detalle']);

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
 *   `escena`: las de `mostrarToast()`. `volver`: a lo que se había llenado, al
 *   deshacer. Un gasto o un ingreso, en el teléfono, no se dice con un aviso: sale su
 *   factura con el sello (ADR 381 D1). `enAviso`: se abrió otra ventana, y no va encima.
 */
export function decirDondeQuedo({ parte: donde, deshacer, ver = null, titulo, detalle = '', despues, otro, volver, enAviso, cifras, escena }) {
  if (donde === 'gast') verCuadroDelDia();
  if (_CON_FACTURA.has(ver?.accion) && !enAviso && _enTelefono() && abrirFactura(ver.id, { recien: true, titulo: titulo ?? `Quedó en ${parte(donde).nombre}`, donde, deshacer, otro, volver, despues })) return;
  mostrarToast({
    titulo: titulo ?? `Quedó en ${parte(donde).nombre}`, detalle, cifras, escena,
    accion: { texto: 'Deshacer', alTocar: deshacer },
    enlace: otro ? { texto: 'Anotar otro', alTocar: otro } : { texto: 'Ver', alTocar: () => (ver ? _irA(ver.accion, { id: ver.id }) : _irA('ir-a-seccion', { target: donde })) },
  });
  despues?.();
}
