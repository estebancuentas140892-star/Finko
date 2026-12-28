/**
 * guardado.js - ¿el celular alcanzó a guardar lo que se acaba de hacer?
 * ([ADR 376](../../docs/DECISIONS/376-los-tres-casos-de-inicio.md) D1).
 *
 * `save()` escribe un momento después y sin decir si pudo. Donde un "Listo" que
 * no es cierto hace daño, como en un pago, se escribe de una vez y se mira.
 */

import { _flushNow, estadoCuota } from '../core/storage.js';

/**
 * Escribe ya. Si el celular no pudo, deshace y vuelve a escribir: lo que se ve
 * es lo que hay guardado.
 * @param {() => void} deshacer Deja `S` como estaba antes de lo que no cupo.
 * @returns {{ ok: true } | { ok: false, lodemas: boolean }} `lodemas`: todo lo de antes sí está guardado.
 */
export function comprobarGuardado(deshacer) {
  _flushNow();
  if (!estadoCuota().falloUltimoGuardado) return { ok: true };
  deshacer();
  _flushNow();
  return { ok: false, lodemas: !estadoCuota().falloUltimoGuardado };
}
