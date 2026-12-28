/**
 * guardado.js - ¿el celular alcanzó a guardar lo que se acaba de hacer?
 * ([ADR 377](../../docs/DECISIONS/377-el-pago-que-no-se-guardo.md) D1).
 *
 * `save()` escribe un momento después y sin decir si pudo. Donde un "Listo" que
 * no es cierto hace daño, como en un pago, se escribe de una vez y se mira.
 */

import { S } from '../core/state.js';
import { _flushNow, estadoCuota } from '../core/storage.js';
import { editar, eliminar } from './crud.js';

/**
 * Recuerda el dinero antes de un pago o un cobro. Se llama antes de tocar `S`,
 * y lo que devuelve lo deja como estaba.
 * @returns {() => void}
 */
export function recordarDinero() {
  const nuevos = ['gastos', 'ingresosPuntuales'].map(coleccion => ({ coleccion, ids: new Set(S[coleccion].map(x => x.id)) }));
  const saldos = S.cuentas.map(({ id, saldo }) => ({ id, saldo }));
  const compromisos = S.compromisos.map(({ id, monto, saldoTotal, tasaCambio, tasaFecha, tasaFuente, tasaIndirecta }) => ({ id, monto, saldoTotal, tasaCambio, tasaFecha, tasaFuente, tasaIndirecta }));
  return () => {
    for (const { coleccion, ids } of nuevos) {
      for (const { id } of S[coleccion].filter(x => !ids.has(x.id))) eliminar(coleccion, id);
    }
    for (const { id, ...antes } of saldos) editar('cuentas', id, antes);
    for (const { id, ...antes } of compromisos) editar('compromisos', id, antes);
  };
}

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
