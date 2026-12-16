/**
 * dolares.js - los gastos fijos que se cobran en dólares (USD.1).
 *
 * Puro, sin DOM y sin S. Finko no consulta ninguna tasa en internet: la da el
 * usuario al crear el fijo y en cada cobro ("¿A cómo está el dólar hoy?").
 * Lo leen compromisos (el formulario y la ficha), agenda (pagar un fijo),
 * `infra/pago-compromiso.js` (el registro de cada pago) y la hoja de la tasa
 * (`ui/tasa-dolar.js`).
 */

/**
 * Lee un número como lo escribe una persona en Colombia: "15,99", "15.99",
 * "4.000" o "4.123,45". Con coma, la coma es el decimal y los puntos son
 * miles; sin coma, un solo punto con uno o dos dígitos detrás es decimal y
 * si no, separa miles. `null` si no hay un número positivo.
 *
 * @param {string|number|null|undefined} texto
 * @returns {number|null} redondeado a centésimas.
 */
export function leerDecimal(texto) {
  if (typeof texto === 'number') return texto > 0 ? Math.round(texto * 100) / 100 : null;
  let t = String(texto ?? '').trim().replace(/[^\d.,]/g, '');
  if (!t) return null;
  if (t.includes(',')) t = t.replace(/\./g, '').replace(',', '.');
  else if (!/^\d+\.\d{1,2}$/.test(t)) t = t.replace(/\./g, '');
  const n = Number(t);
  return Number.isFinite(n) && n > 0 ? Math.round(n * 100) / 100 : null;
}

/**
 * Los pesos de un cobro en dólares: valor en dólares por la tasa.
 *
 * @param {number} montoUSD
 * @param {number} tasaUSD pesos por dólar.
 * @returns {number} pesos redondeados; 0 si falta un dato.
 */
export function pesosDeDolares(montoUSD, tasaUSD) {
  const usd = Number(montoUSD);
  const tasa = Number(tasaUSD);
  return usd > 0 && tasa > 0 ? Math.round(usd * tasa) : 0;
}

/**
 * Un número con la coma decimal de Colombia; sin decimales si es entero.
 * @param {number} n
 * @returns {string}
 */
export function decimalCO(n) {
  const v = Number(n) || 0;
  return v.toLocaleString('es-CO', { minimumFractionDigits: Number.isInteger(v) ? 0 : 2, maximumFractionDigits: 2 });
}

/**
 * "USD 15,99" (o "USD 50").
 * @param {number} montoUSD
 * @returns {string}
 */
export function textoDolares(montoUSD) {
  return `USD ${decimalCO(montoUSD)}`;
}

/**
 * "$4.123,45" o "$4.000": la tasa, que puede traer centavos.
 * @param {number} tasaUSD
 * @returns {string}
 */
export function textoTasaDolar(tasaUSD) {
  return `$${decimalCO(tasaUSD)}`;
}

/**
 * Si un gasto fijo se cobra en dólares.
 * @param {{ tipo?: string, montoUSD?: number|null }} c
 * @returns {boolean}
 */
export function esFijoEnDolares(c) {
  return c?.tipo === 'fijo' && Number(c?.montoUSD) > 0;
}
