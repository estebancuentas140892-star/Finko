/**
 * lector-pesos.js - leer montos, fechas, horas, NIT y teléfonos colombianos en
 * texto que llega de afuera: lo que lee el escáner de recibos (ADR 228) y,
 * después, los mensajes del banco (MEJ.4).
 *
 * Funciones puras, sin DOM ni estado. La regla de todas: lo que no se
 * reconoce devuelve null. Ninguna completa un dato que el texto no trae.
 *
 * Montos que entiende: $25.000, $25.000,50, $25000, 25,000.00 (formato de
 * algunas cajas), $ 33 100 y los errores típicos del lector de fotos (una O
 * por un 0, una l por un 1).
 */

// ── TEXTO ────────────────────────────────────────────────────────

/** Guiones tipográficos y el signo menos: el lector y los PDF los traen por un guion. */
const _GUIONES = /[\u2010-\u2015\u2212\uFE58\uFE63\uFF0D]/g;
const _ESPACIOS_RAROS = /[\u00A0\u2000-\u200B\u202F\u205F\u3000]/g;

/**
 * Deja el texto leído listo para buscar datos: guiones y espacios raros
 * normales, una línea por renglón, sin espacios repetidos.
 *
 * @param {string} texto
 * @returns {string}
 */
export function limpiarTexto(texto) {
  return String(texto ?? '')
    .normalize('NFC')
    .replace(/\r\n?/g, '\n')
    .replace(_GUIONES, '-')
    .replace(_ESPACIOS_RAROS, ' ')
    .replace(/[\u2018\u2019\u201A\u201B]/g, "'")
    .replace(/[\u201C\u201D\u201E\u201F]/g, '"')
    .split('\n')
    .map(l => l.replace(/[ \t]+/g, ' ').trim())
    .join('\n');
}

/**
 * Un rótulo comparable: mayúsculas, sin tildes ni signos de pregunta.
 * "¿Cuánto?" → "CUANTO".
 *
 * @param {string} texto
 * @returns {string}
 */
export function normalizarRotulo(texto) {
  return String(texto ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toUpperCase()
    .replace(/[¿?¡!]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

// ── MONTOS ───────────────────────────────────────────────────────

const _MAXIMO = 1e12;

/**
 * Lee un monto suelto. Decide el formato por la forma de los grupos: punto de
 * miles y coma decimal (Colombia), coma de miles y punto decimal (algunas
 * cajas), o sin separadores.
 *
 * @param {string} texto - "$33.100", "45,900.00", "$ 120.000,00", "33100".
 * @returns {number|null} pesos (con centavos si los trae), o null.
 */
export function leerMonto(texto) {
  let s = String(texto ?? '').trim()
    .replace(/^(?:COP|US\$|USD|\$|S(?=\s?\d))\s*/i, '')
    .replace(/\s*(?:COP|PESOS)$/i, '');
  if (!/\d/.test(s)) return null;
  // El lector confunde O con 0 y l, I o | con 1: solo se corrige dentro de un número.
  s = s.replace(/[Oo]/g, '0').replace(/[lI|]/g, '1');
  // Espacio como separador de miles: "33 100" o "120 000,50".
  s = s.replace(/ (?=\d{3}(?:\D|$))/g, '');
  // A mano, el millón se marca con un apóstrofo: "1'000.000" o "2'350,000".
  // El apóstrofo pasa a ser el mismo separador de miles que trae el resto.
  s = s.replace(/^(\d{1,3})'(\d{3})([.,])(?=\d{3}(?:[.,]\d{1,2})?$)/, '$1$3$2$3');
  if (/[^\d.,]/.test(s)) return null;

  let normal = null;
  if (/^\d{1,3}(?:\.\d{3})+(?:,\d{1,2})?$/.test(s)) normal = s.replace(/\./g, '').replace(',', '.');
  else if (/^\d{1,3}(?:,\d{3})+(?:\.\d{1,2})?$/.test(s)) normal = s.replace(/,/g, '');
  else if (/^\d+,\d{1,2}$/.test(s)) normal = s.replace(',', '.');
  else if (/^\d+(?:\.\d{1,2})?$/.test(s)) normal = s;
  if (normal === null) return null;

  const n = Number(normal);
  if (!Number.isFinite(n) || n > _MAXIMO) return null;
  return Math.round(n * 100) / 100;
}

/** Un trozo que puede ser monto: dígitos con puntos y comas, y las letras que el lector confunde. */
const _TROZO_MONTO = /^[\dOolI|]{1,3}'?(?:[.,]?[\dOolI|]{3})*(?:[.,][\dOolI|]{1,2})?$|^[\dOolI|]+(?:[.,][\dOolI|]{1,2})?$/;

/**
 * Un trozo sin lo que lo cierra: dos puntos o paréntesis y, tras un número,
 * las rayas o signos con que se tapa la casilla a mano ("$500.000-----",
 * "80.060=", "1'000.000#").
 */
const _sinCierre = t => t.replace(/(?<=\d)[-=_#~*]+$/, '').replace(/[:;)]+$/, '');

/**
 * Los montos de una línea, de izquierda a derecha. Deja afuera lo que no es
 * dinero: porcentajes, fechas, horas, códigos con letras ("FE-12345", "X30",
 * "500MG") y cuentas enmascaradas ("*1234").
 *
 * `fuerte` dice si el monto trae `$` o separadores: un número pelado ("4521")
 * puede ser un código, y quien llama decide cuánto creerle.
 *
 * @param {string} linea
 * @returns {Array<{ valor: number, texto: string, fuerte: boolean }>}
 */
export function buscarMontos(linea) {
  const trozos = String(linea ?? '').split(/\s+/).filter(Boolean);
  const montos = [];
  for (let i = 0; i < trozos.length; i++) {
    // Al final, lo que cierra la casilla a mano: "$500.000-----", "80.060=", "1'000.000#".
    let t = _sinCierre(trozos[i]);
    let simbolo = false;
    if (/^(?:\$|COP|S)$/i.test(t) && i + 1 < trozos.length && /^\d/.test(trozos[i + 1])) {
      simbolo = true;
      t = _sinCierre(trozos[++i]);
    } else if (/^\$/.test(t) || (/^S\d/.test(t) && /^S\d{1,3}(?:[.,]\d{3})+/.test(t))) {
      simbolo = true;
      t = t.slice(1);
    }
    if (!/\d/.test(t) || !_TROZO_MONTO.test(t)) continue;
    // Grupos de miles separados por espacio al final de un monto: "$ 33 100".
    let unido = t;
    while (i + 1 < trozos.length && /^\d{3}(?:[.,]\d{1,2})?$/.test(trozos[i + 1]) && /^\d{1,3}$/.test(unido.replace(/ \d{3}/g, ''))
      && (simbolo || i + 2 === trozos.length)) {
      unido += ` ${trozos[++i]}`;
    }
    const valor = leerMonto(unido);
    if (valor === null) continue;
    const fuerte = simbolo || /[.,]/.test(unido) || / /.test(unido);
    montos.push({ valor, texto: (simbolo ? '$' : '') + unido, fuerte });
  }
  return montos;
}

// ── FECHAS Y HORAS ───────────────────────────────────────────────

const _MESES = {
  ENE: 1, JAN: 1, FEB: 2, MAR: 3, ABR: 4, APR: 4, MAY: 5, JUN: 6, JUL: 7,
  AGO: 8, AUG: 8, SEP: 9, SET: 9, OCT: 10, NOV: 11, DIC: 12, DEC: 12,
};
const _RX_MES = '(ENE(?:RO)?|JAN|FEB(?:RERO)?|MAR(?:ZO)?|ABR(?:IL)?|APR|MAY(?:O)?|JUN(?:IO)?|JUL(?:IO)?|AGO(?:STO)?|AUG|SEP(?:TIEMBRE)?|SET(?:IEMBRE)?|OCT(?:UBRE)?|NOV(?:IEMBRE)?|DIC(?:IEMBRE)?|DEC)\\.?';

const _FORMAS_FECHA = [
  // 15/12/2026, 15-12-26, 15.12.2026 (día primero, como en Colombia)
  { rx: /(?<!\d)(\d{1,2})[/.-](\d{1,2})[/.-](\d{4}|\d{2})(?!\d)/g, orden: ['d', 'm', 'a'] },
  // 2026/12/14, 2026-12-14
  { rx: /(?<!\d)(\d{4})[/.-](\d{1,2})[/.-](\d{1,2})(?!\d)/g, orden: ['a', 'm', 'd'] },
  // Dic 15/26, Dic 01/2026 (las cuentas de servicios). Antes que la de
  // abajo: en "Dic 01/26 - Dic 31/26" esa leería "26 - Dic 31".
  { rx: new RegExp(`\\b${_RX_MES}\\s+(\\d{1,2})[/.-](\\d{4}|\\d{2})(?!\\d)`, 'g'), orden: ['M', 'd', 'a'] },
  // 15 de diciembre de 2026, 16-dic-2026, 15 Dic 2026. Sin "/" antes del
  // día: en "NOV/25 MAY/26" (meses de un histórico) no hay ningún día.
  { rx: new RegExp(`(?<![\\d/])(\\d{1,2})(?:\\s+DE)?[\\s/.-]+${_RX_MES}(?:\\s+DE)?[\\s/.,-]+(\\d{4}|\\d{2})(?!\\d)`, 'g'), orden: ['d', 'M', 'a'] },
  // Diciembre 15 de 2026, Dic 15, 2026
  { rx: new RegExp(`\\b${_RX_MES}\\s+(\\d{1,2})(?:\\s+DE)?,?\\s+(\\d{4})(?!\\d)`, 'g'), orden: ['M', 'd', 'a'] },
];

function _iso(a, m, d) {
  if (a < 100) a += 2000;
  if (a < 2000 || a > 2099 || m < 1 || m > 12 || d < 1) return null;
  const ultimo = new Date(Date.UTC(a, m, 0)).getUTCDate();
  if (d > ultimo) return null;
  return `${a}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
}

/**
 * Las fechas de una línea, en el orden en que aparecen, como `YYYY-MM-DD`.
 * Día primero; si el "mes" pasa de 12 y el día no, se leen al revés (formato
 * de Estados Unidos). Las fechas imposibles (31 de febrero) no salen.
 *
 * @param {string} linea
 * @returns {Array<{ iso: string, texto: string, inicio: number }>}
 */
export function buscarFechas(linea) {
  const s = normalizarRotulo(linea);
  const halladas = [];
  const ocupado = [];
  for (const { rx, orden } of _FORMAS_FECHA) {
    rx.lastIndex = 0;
    let m;
    while ((m = rx.exec(s))) {
      const inicio = m.index;
      const fin = inicio + m[0].length;
      if (ocupado.some(([a, b]) => inicio < b && fin > a)) continue;
      const v = {};
      orden.forEach((k, j) => { v[k] = m[j + 1]; });
      let d = Number(v.d);
      let mes = v.M ? _MESES[v.M.slice(0, 3)] : Number(v.m);
      if (!v.M && mes > 12 && d <= 12) [d, mes] = [mes, d];
      const iso = _iso(Number(v.a), mes, d);
      if (!iso) continue;
      ocupado.push([inicio, fin]);
      halladas.push({ iso, texto: m[0], inicio });
    }
  }
  return halladas.sort((x, y) => x.inicio - y.inicio);
}

/**
 * La primera fecha de un texto, o null.
 *
 * @param {string} texto
 * @returns {string|null} `YYYY-MM-DD`
 */
export function leerFecha(texto) {
  return buscarFechas(texto)[0]?.iso ?? null;
}

/**
 * Las horas de una línea en formato de 24 horas: "18:42", "1:35 p. m." →
 * "13:35", "07:42 PM" → "19:42". Con punto como separador solo si dice a. m.
 * o p. m., para no confundir "4.50" con una hora.
 *
 * @param {string} linea
 * @returns {string[]} `HH:MM`
 */
export function buscarHoras(linea) {
  const s = normalizarRotulo(linea);
  const rx = /(?<![\d.,:])(\d{1,2})(:|\.)(\d{2})(?::\d{2})?(?![\d.,])\s*(?:([AP])\.?\s?(?:M\b\.?)?)?/g;
  const horas = [];
  let m;
  while ((m = rx.exec(s))) {
    let h = Number(m[1]);
    const min = Number(m[3]);
    const meridiano = m[4];
    if (m[2] === '.' && !meridiano) continue;
    if (min > 59) continue;
    if (meridiano) {
      if (h < 1 || h > 12) continue;
      if (meridiano === 'P' && h < 12) h += 12;
      if (meridiano === 'A' && h === 12) h = 0;
    } else if (h > 23) continue;
    horas.push(`${String(h).padStart(2, '0')}:${String(min).padStart(2, '0')}`);
  }
  return horas;
}

// ── NIT Y TELÉFONOS ──────────────────────────────────────────────

const _PESOS_DV = [3, 7, 13, 17, 19, 23, 29, 37, 41, 43, 47, 53, 59, 67, 71];

/**
 * Dígito de verificación de un NIT (algoritmo de la DIAN, módulo 11).
 *
 * @param {string} numero - solo dígitos, sin el dígito de verificación.
 * @returns {number|null}
 */
export function digitoDeVerificacion(numero) {
  const digitos = String(numero ?? '');
  if (!/^\d{1,15}$/.test(digitos)) return null;
  let suma = 0;
  [...digitos].reverse().forEach((c, i) => { suma += Number(c) * _PESOS_DV[i]; });
  const r = suma % 11;
  return r > 1 ? 11 - r : r;
}

/**
 * El NIT de una línea que lo nombra: "NIT 900.123.456-8", "NIT: 901234567 7".
 * `valido` dice si el dígito de verificación cuadra: si no cuadra, el lector
 * probablemente leyó mal un número (null si el texto no trae el dígito).
 *
 * @param {string} linea
 * @returns {{ numero: string, dv: string|null, valido: boolean|null }|null}
 */
export function leerNit(linea) {
  const s = normalizarRotulo(linea);
  const m = /\bN\.?\s?I\.?\s?T[.,]?\s*(?:NO\.?|N°|#)?\s*[:.]?\s*(\d{1,3}(?:[.\s]?\d{3}){1,3})(?:\s*-\s*|\s+)?(\d)?(?!\d)/.exec(s);
  if (!m) return null;
  const numero = m[1].replace(/\D/g, '');
  if (numero.length < 6 || numero.length > 10) return null;
  const dv = m[2] ?? null;
  return { numero, dv, valido: dv === null ? null : Number(dv) === digitoDeVerificacion(numero) };
}

/**
 * ¿Es un teléfono colombiano? Celular (3xx de 10 dígitos), fijo con el
 * indicativo nuevo (60x, 10 dígitos) o línea gratuita (01 8000).
 *
 * @param {string} texto
 * @returns {boolean}
 */
export function pareceTelefono(texto) {
  let d = String(texto ?? '').replace(/[\s().+-]/g, '');
  if (!/^\d+$/.test(d)) return false;
  if (d.length === 12 && d.startsWith('57')) d = d.slice(2);
  return /^3\d{9}$/.test(d) || /^60\d{8}$/.test(d) || /^0?18000\d{6,7}$/.test(d);
}
