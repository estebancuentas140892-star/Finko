/**
 * monedas.js - las monedas en que se puede cobrar un gasto fijo (MON.1,
 * ADR 222). Reemplaza a `dolares.js` (USD.1 y USD.2).
 *
 * Puro, sin DOM y sin S. El peso colombiano (COP) es la moneda de Finko: todo
 * se compara en pesos. Las demás se cobran en su moneda y se pasan a pesos con
 * una tasa (pesos por unidad, `infra/cotizaciones.js`).
 *
 * Nada de listas que mantener: los códigos (ISO 4217) vienen de la fuente de
 * tasas, y el nombre en español, el símbolo, los decimales y el país los da el
 * navegador (`Intl`). `MONEDAS_FRECUENTES` es el arranque sin red y el orden
 * del selector, no un límite.
 */

/** La moneda de Finko. */
export const MONEDA_BASE = 'COP';

/** Las que van primero en el selector y sirven sin red la primera vez. */
export const MONEDAS_FRECUENTES = Object.freeze([
  'USD', 'EUR', 'MXN', 'CLP', 'BRL', 'ARS', 'PEN', 'GBP', 'CAD', 'AUD', 'JPY', 'CHF', 'CNY',
]);

const _ES = 'es-CO';

/** Se arma la primera vez que se pide: al abrir la app costaba más que toda la lógica (PERF.22). */
const _unaVez = (crear) => {
  let valor;
  return () => (valor === undefined ? (valor = crear()) : valor);
};
const _nombresDe = (type) => _unaVez(() => (typeof Intl.DisplayNames === 'function' ? new Intl.DisplayNames(['es'], { type, fallback: 'none' }) : null));
const _nombres = _nombresDe('currency');
const _regiones = _nombresDe('region');
const _soportadas = _unaVez(() => (typeof Intl.supportedValuesOf === 'function' ? new Set(Intl.supportedValuesOf('currency')) : null));

/**
 * ¿Es una moneda de verdad (ISO 4217) que el navegador conoce? Deja fuera
 * los metales y unidades de cuenta (XAU, XDR...): no son monedas en que
 * cobren un servicio.
 */
export function esCodigoMoneda(codigo) {
  const c = String(codigo ?? '').toUpperCase();
  if (!/^[A-Z]{3}$/.test(c) || c.startsWith('X')) return false;
  const soportadas = _soportadas();
  if (soportadas) return soportadas.has(c);
  try {
    new Intl.NumberFormat(_ES, { style: 'currency', currency: c });
    return true;
  } catch {
    return false;
  }
}

/**
 * Lo que Finko sabe de una moneda.
 *
 * @param {string} codigo ISO 4217, ej. 'EUR'.
 * @returns {{ codigo: string, nombre: string, simbolo: string, decimales: number, region: string }}
 */
export function infoMoneda(codigo) {
  const c = String(codigo ?? '').toUpperCase();
  if (!esCodigoMoneda(c)) return { codigo: c, nombre: c, simbolo: c, decimales: 2, region: '' };
  const fmt = new Intl.NumberFormat(_ES, { style: 'currency', currency: c, currencyDisplay: 'narrowSymbol' });
  const simbolo = fmt.formatToParts(0).find(p => p.type === 'currency')?.value ?? c;
  const decimales = fmt.resolvedOptions().maximumFractionDigits ?? 2;
  let nombre = c;
  try { nombre = _nombres()?.of(c) || c; } catch { /* sin nombre */ }
  let region = '';
  try { region = _regiones()?.of(c.slice(0, 2)) || ''; } catch { /* sin región */ }
  return { codigo: c, nombre: nombre.charAt(0).toUpperCase() + nombre.slice(1), simbolo, decimales, region };
}

/**
 * El catálogo para elegir: las frecuentes primero y después el resto, por
 * nombre. Sin COP (es la de Finko) y sin códigos que el navegador no conoce.
 *
 * @param {string[]} [codigos] los de la fuente de tasas; sin ellos, las frecuentes.
 * @returns {{ frecuentes: object[], otras: object[] }}
 */
export function catalogoMonedas(codigos = []) {
  const todos = new Set([...MONEDAS_FRECUENTES, ...codigos.map(c => String(c).toUpperCase())]);
  todos.delete(MONEDA_BASE);
  const validos = [...todos].filter(esCodigoMoneda);
  const frecuentes = MONEDAS_FRECUENTES.filter(c => validos.includes(c)).map(infoMoneda);
  const otras = validos.filter(c => !MONEDAS_FRECUENTES.includes(c)).map(infoMoneda)
    .sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
  return { frecuentes, otras };
}

/**
 * Lee un número como lo escribe una persona en Colombia: "15,99", "15.99",
 * "4.000" o "4.123,45". Con coma, la coma es el decimal y los puntos son
 * miles; sin coma, un solo punto con uno o dos dígitos detrás es decimal y
 * si no, separa miles. `null` si no hay un número positivo. No redondea: la
 * tasa conserva sus decimales.
 *
 * @param {string|number|null|undefined} texto
 * @returns {number|null}
 */
export function leerDecimal(texto) {
  if (typeof texto === 'number') return Number.isFinite(texto) && texto > 0 ? texto : null;
  let t = String(texto ?? '').trim().replace(/[^\d.,]/g, '');
  if (!t) return null;
  if (t.includes(',')) t = t.replace(/\./g, '').replace(',', '.');
  else if (!/^\d+\.\d{1,2}$/.test(t)) t = t.replace(/\./g, '');
  const n = Number(t);
  return Number.isFinite(n) && n > 0 ? n : null;
}

/**
 * Un valor en su moneda, redondeado a los decimales de esa moneda.
 * @param {number} valor
 * @param {string} codigo
 * @returns {number}
 */
export function redondearEnMoneda(valor, codigo) {
  const d = infoMoneda(codigo).decimales;
  const k = 10 ** d;
  return Math.round(Number(valor) * k) / k;
}

/**
 * Los pesos de un cobro: valor en su moneda por la tasa. Sin redondeos
 * intermedios; el resultado, a centavos.
 *
 * @param {number} valor en su moneda.
 * @param {number} tasa pesos por unidad.
 * @returns {number} pesos (a centavos); 0 si falta un dato.
 */
export function pesosDe(valor, tasa) {
  const v = Number(valor);
  const t = Number(tasa);
  return v > 0 && t > 0 ? Math.round(v * t * 100) / 100 : 0;
}

/**
 * Un número con la coma decimal de Colombia, con hasta `max` decimales y sin
 * ceros de relleno si es entero.
 * @param {number} n
 * @param {number} [max]
 * @returns {string}
 */
export function decimalCO(n, max = 2) {
  const v = Number(n) || 0;
  return v.toLocaleString(_ES, { minimumFractionDigits: Number.isInteger(v) ? 0 : Math.min(2, max), maximumFractionDigits: max });
}

/**
 * "USD 15,99", "EUR 30" o "JPY 1.500".
 * @param {number} valor
 * @param {string} codigo
 * @returns {string}
 */
export function textoEnMoneda(valor, codigo) {
  return `${String(codigo).toUpperCase()} ${decimalCO(valor, infoMoneda(codigo).decimales)}`;
}

/**
 * "$3.505,18" o "$0,0123": la tasa en pesos, con los decimales que traiga
 * (hasta cuatro, para monedas de poco valor como el peso chileno).
 * @param {number} tasa
 * @returns {string}
 */
export function textoTasa(tasa) {
  const t = Number(tasa) || 0;
  return `$${decimalCO(t, t < 10 ? 4 : 2)}`;
}

/**
 * Si un gasto fijo se cobra en otra moneda.
 * @param {{ tipo?: string, moneda?: string|null, montoOriginal?: number|null }} c
 * @returns {boolean}
 */
export function esFijoEnOtraMoneda(c) {
  return c?.tipo === 'fijo' && Boolean(c?.moneda) && c.moneda !== MONEDA_BASE && Number(c?.montoOriginal) > 0;
}

/** Lo que un gasto o un pago recuerda del cobro (ADR 222 D4): ya no cambia. @param {import('./cobro-textos.js').EnMoneda} c */
export const cambioDelCobro = ({ moneda, montoOriginal, cot, estimado = false }) => ({
  moneda, montoOriginal, tasaCambio: cot?.tasa ?? null, tasaFecha: cot?.fecha ?? null, tasaFuente: cot?.fuente ?? null, tasaIndirecta: cot?.indirecta === true,
  montoEstimado: cot ? pesosDe(montoOriginal, cot.tasa) : null, ...(estimado ? { cobroEstimado: true } : {}),
});
