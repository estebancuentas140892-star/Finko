/**
 * pago-sin-guardar.js - "No se guardó el pago", en el teléfono
 * ([ADR 377](../../docs/DECISIONS/377-los-tres-casos-de-inicio.md) D1).
 *
 * Al celular le falta espacio y el pago no quedó. El pago sigue pendiente y
 * "Intentar otra vez" lo repite con lo mismo que la persona ya había dicho:
 * cuánto y con qué. En Inicio lo dice un cuadro encima de los grupos; en las
 * demás ventanas, un aviso.
 *
 * Vive en memoria: si se cierra Finko, el pago vuelve a salir con "Ya lo pagué".
 */

import { icon } from '../infra/icons.js';
import { comprobarGuardado } from '../infra/guardado.js';
import { registrarAccion } from './actions.js';
import { mostrarToast } from './toast.js';

/** @type {{ id: string, lodemas: boolean, reintentar: () => void } | null} */
let _fallo = null;
/** Pinta Inicio con el cuadro y dice si el pago está ahí; lo pasa `atencion-hoy.js`. */
let _enInicio = () => false;

export const pagoSinGuardar = () => _fallo;

/** El pago se dejó para después o ya no está: el cuadro sobra. */
export function olvidarPagoSinGuardar(id) {
  if (_fallo?.id === id) _fallo = null;
}

const _TITULO = 'No se guardó el pago';
const _VARIOS = 'No se guardaron los pagos';
const _porQue = lodemas => `A tu celular le falta espacio. Libera un poco e intenta otra vez.${lodemas ? ' Todo lo demás sigue guardado.' : ''}`;

export const htmlPagoSinGuardar = ({ lodemas }) => `
    <div class="gru-fallo" id="pago-sin-guardar" tabindex="-1">${icon('alert')}<p><b>${_TITULO}</b> ${_porQue(lodemas)}</p></div>`;

/**
 * Los grupos con el pago que no se guardó de primero en el suyo y con
 * "Intentar otra vez" en lugar de "Ya lo pagué". Pura.
 * @param {ReturnType<typeof import('./inicio-grupos.js').enGrupos>} grupos
 * @param {string|undefined} id
 */
export function conPagoSinGuardar(grupos, id) {
  const clave = `pago:${id}`;
  return grupos.map((g) => {
    const c = g.cosas.find(x => x.clave === clave);
    if (!c) return g;
    const botones = [...c.botones.slice(0, -1), { texto: 'Intentar otra vez', accion: 'pago-reintentar', hace: 'repite' }];
    return { ...g, cosas: [{ ...c, botones }, ...g.cosas.filter(x => x !== c)] };
  });
}

/**
 * ¿Quedó guardado el pago que se acaba de hacer? Si no, lo quita y lo dice.
 * @param {{ id: string|null, deshacer: () => void, reintentar: () => void }} pago `id` null: varios a la vez.
 * @returns {boolean}
 */
export function quedoElPago({ id, deshacer, reintentar }) {
  const r = comprobarGuardado(deshacer);
  if (r.ok) { olvidarPagoSinGuardar(id); return true; }
  _fallo = id ? { id, lodemas: r.lodemas, reintentar } : null;
  if (!_fallo || !_enInicio(id)) {
    _fallo = null;
    mostrarToast({ titulo: id ? _TITULO : _VARIOS, detalle: _porQue(r.lodemas), tono: 'alerta', accion: { texto: 'Intentar otra vez', alTocar: reintentar } });
  }
  return false;
}

/** Se llama una vez, desde `initAtencionHoy()`. */
export function initPagoSinGuardar(enInicio) {
  _enInicio = enInicio;
  registrarAccion('pago-reintentar', () => _fallo?.reintentar());
}
