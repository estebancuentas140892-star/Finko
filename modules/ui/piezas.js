/**
 * piezas.js - oculta en la navegación lo que el nivel no ofrece
 * (NIV.2a, [ADR 230](../../docs/DECISIONS/230-niveles-de-experiencia.md) D12).
 *
 * Un enlace marcado con `data-pieza="..."` se ve solo si `seMuestra()` lo
 * dice: la tabla de `infra/nivel.js` para el nivel de la persona, o que ya
 * tenga datos ahí. Ocultar el enlace no bloquea nada: el lugar sigue en su
 * dirección y vuelve a la vista al cambiar de nivel o al anotar algo ahí.
 */

import { S, EventBus } from '../core/state.js';
import { registrarRender } from '../infra/render.js';
import { seMuestra } from '../infra/nivel.js';

/**
 * Pone o quita `hidden` en cada `[data-pieza]` bajo `raiz`.
 * @param {ParentNode} [raiz=document]
 * @param {typeof S} [state=S]
 */
export function sincronizarPiezas(raiz = document, state = S) {
  for (const el of raiz.querySelectorAll('[data-pieza]')) {
    el.hidden = !seMuestra(el.dataset.pieza, state);
  }
  // Con su nombre debajo, la moneda de la barra se achica (`aspecto.css`). Va
  // como clase y no con `body:has(...)`: ver PERF.20 en scripts/perf/BASELINE.md.
  document.body.classList.toggle('con-nombre-registrar', seMuestra('nombre-registrar', state));
}

/** Engancha la sincronización al render global y al cambio de nivel. */
export function initPiezas() {
  sincronizarPiezas();
  registrarRender(() => sincronizarPiezas());
  EventBus.on('nivel:cambio', () => sincronizarPiezas());
}
