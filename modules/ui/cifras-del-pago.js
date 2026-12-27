/**
 * cifras-del-pago.js - lo que muestra el aviso de un pago (ADR 349): cómo
 * quedó la cuenta de donde salió y, si lo usó, el fondo. Lo usan un pago fijo
 * y una deuda.
 */

import { logoDeEntidad } from '../infra/bancos.js';
import { icon } from '../infra/icons.js';
import { f } from '../infra/utils.js';

const _sinLogo = icono => `<span class="fk-toast__sin-logo" aria-hidden="true">${icon(icono)}</span>`;

/** Las `cifras` de `mostrarToast()`. Vacío si no salió de ninguna cuenta. */
export const cifrasDelPago = (cuenta, fondo = null) => (!cuenta ? [] : [
  { logo: logoDeEntidad(cuenta.banco) || _sinLogo('cuentas'), texto: `Te queda en ${cuenta.nombre}`, valor: f(cuenta.saldo) },
  ...(fondo ? [{ logo: _sinLogo('sello-fondo'), texto: 'Te queda en tu fondo', valor: f(fondo.queda) }] : []),
]);
