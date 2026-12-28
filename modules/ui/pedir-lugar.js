/**
 * pedir-lugar.js - sin un lugar con dinero no hay de dónde descontar
 * ([ADR 364](../../docs/DECISIONS/364-un-lugar-antes-de-registrar.md)). Quien no
 * tiene ninguna cuenta la crea en el camino, con la misma pantalla del primer
 * uso, y sigue con lo que iba a anotar.
 *
 * - `antesDeAnotar()`: al abrir el +, antes de llenar algo.
 * - `pedirAlGuardar()`: algo que ya está lleno (un mensaje, una factura, un pago).
 */

import { S } from '../core/state.js';
import { abrirParaRegistrar } from './onboarding.js';

export const sinLugar = () => !(S.cuentas ?? []).some(c => c.activa !== false);

const _enInicio = () => document.querySelector('.section.active')?.id === 'sec-dash';
/** Ya usaba Finko y borró sus cuentas. */
const _yaAnotaba = () => [S.gastos, S.ingresosPuntuales].some(x => x?.length);

/** Pide el lugar y sigue con `alListo`. @param {() => void} alListo */
export function antesDeAnotar(alListo) {
  abrirParaRegistrar({
    ...(_yaAnotaba() ? { titulo: 'Hola otra vez', dice: 'Dime dónde está tu dinero hoy.' } : { titulo: 'Antes de anotar', dice: '¿De dónde descuento lo que gastas?' }),
    conCero: 'Con $0 no hay de dónde descontar un gasto. Un valor aproximado sirve.',
    boton: 'Guardar y seguir', volver: _enInicio() ? 'Inicio' : 'Volver', alListo,
  });
}

/** Guardar en el fondo no saca dinero: solo falta saber dónde está. */
export function pedirParaElFondo({ alListo, alVolver }) {
  abrirParaRegistrar({ titulo: 'Falta un dato', dice: 'Dime dónde lo guardas y cuánto hay.', boton: 'Guardar en el fondo', volver: 'Tu fondo', alListo, alVolver });
}

/**
 * Pide el lugar de algo que ya pasó.
 * @param {{ que: string, sale: number, banco?: string|null, alListo: (cuentaId: string) => void, alVolver?: () => void }} d
 *   `que`: "gasto", "pago". `sale`: lo que salió de ahí. `banco`: el que se nombró.
 */
export function pedirAlGuardar({ que, sale, banco = null, alListo, alVolver }) {
  abrirParaRegistrar({
    titulo: 'Falta un dato', dice: `Dime cuánto te queda y anoto tu ${que}.`, boton: `Guardar el ${que}`, volver: `Tu ${que}`,
    sale, banco, alListo, alVolver,
  });
}
