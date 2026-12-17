/**
 * indicadores.js - IND.1 (ADR 224): los valores de Colombia que cambian con
 * el tiempo, al día sin que la persona los escriba.
 *
 * Un solo lugar decide qué se consulta y cuándo; las secciones solo leen lo
 * guardado. Cada consulta pasa por `fuentes.js` (espera máxima, tope por
 * sesión, pausa tras fallos e interruptor de Ajustes) y cada valor tiene un
 * respaldo: la última cifra guardada o la constante con fecha de
 * `core/constants.js`. Sin red, Finko sigue igual con lo último que tenía.
 *
 * - Dólar: la TRM del Banco de la República, una vez al día, por
 *   `cotizaciones.js` (la misma tasa que usan los gastos fijos en dólares).
 * - Salario mínimo y UVT: anuales, por decreto; viven en `constants.js` y los
 *   ingresos de salario mínimo se ponen al día solos (tesorería).
 */

import { actualizarCotizaciones, cotizacionDe, cotizacionValida } from './cotizaciones.js';

/**
 * Pone al día los indicadores que lo necesiten. Nunca lanza: lo que no se
 * pudo consultar queda con su último valor.
 *
 * @param {{ fetchFn?: typeof fetch, ahora?: number }} [opciones]
 * @returns {Promise<void>}
 */
export async function actualizarIndicadores({ fetchFn = globalThis.fetch, ahora = Date.now() } = {}) {
  try {
    await actualizarCotizaciones(['USD'], { fetchFn, ahora });
  } catch { /* sin red o fuente caída: queda lo guardado */ }
}

/**
 * El dólar de hoy: la última TRM guardada (o la tasa de referencia si la TRM
 * no salió), con su fecha y fuente. `null` si nunca se consultó.
 * @returns {{ tasa: number, fecha: string, fuente?: string }|null}
 */
export function dolarHoy() {
  const c = cotizacionDe('USD');
  return cotizacionValida(c) && c.fuente !== 'usuario' ? c : null;
}
