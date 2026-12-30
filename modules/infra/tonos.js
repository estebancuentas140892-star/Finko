/**
 * infra/tonos.js - los cuatro tonos del cuadro de una marca (ADR 311): su
 * color, la luz, el fondo y la sombra. Salen de su color en OKLCH, donde subir
 * la claridad no cambia el tono. También si una letra blanca se lee encima. Puro.
 */

const _lineal = v => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
const _sinLineal = v => (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055);

/** @param {string} hex '#rrggbb' @returns {[number, number, number]} Claridad, color y giro en radianes. */
function _aOklch(hex) {
  const [r, g, b] = [1, 3, 5].map(i => _lineal(parseInt(hex.slice(i, i + 2), 16) / 255));
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  const A = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s;
  const B = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
  return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, Math.hypot(A, B), Math.atan2(B, A)];
}

function _aRgb(L, C, h) {
  const [A, B] = [C * Math.cos(h), C * Math.sin(h)];
  const l = (L + 0.3963377774 * A + 0.2158037573 * B) ** 3;
  const m = (L - 0.1055613458 * A - 0.0638541728 * B) ** 3;
  const s = (L - 0.0894841775 * A - 1.291485548 * B) ** 3;
  return [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s];
}

/** De vuelta a '#rrggbb'. Si la pantalla no lo alcanza, pierde color hasta que cabe. */
function _aHex(L, C, h) {
  let color = C;
  let rgb = _aRgb(L, color, h);
  while (color > 0.001 && rgb.some(v => v < -0.0005 || v > 1.0005)) { color *= 0.97; rgb = _aRgb(L, color, h); }
  return `#${rgb.map(v => Math.round(Math.min(1, Math.max(0, _sinLineal(Math.max(0, v)))) * 255).toString(16).padStart(2, '0')).join('')}`;
}

const _BLANCO = { color: '#ffffff', luz: '#ffffff', base: '#edf1f0', hondo: '#bfcac7' };
/** Un negro sin nada no tiene luces: lleva las de un gris muy oscuro. */
const _NEGRO = { color: '#3b4144', luz: '#98a2a6', base: '#2a2f31', hondo: '#181b1d' };
const _GRADOS = Math.PI / 180;

/** Desde esta claridad un color no se ve negro en un cuadro pequeño (ADR 323). */
const _PISO = 0.45;

/**
 * Los de una marca, vivos: el fondo queda en su color, y uno muy oscuro (Nequi,
 * Vanti) sube hasta que se distingue. El giro no cambia: por él se reconoce.
 * @param {string} color El de la marca, '#rrggbb'.
 * @returns {{ color: string, luz: string, base: string, hondo: string }}
 */
export function tonosDeMarca(color) {
  const suyo = color.toLowerCase();
  if (suyo === '#ffffff') return _BLANCO;
  if (suyo === '#000000') return _NEGRO;
  const [claridad, viveza, h] = _aOklch(suyo);
  // Entre dos oscuros, el más claro lo sigue siendo.
  const L = claridad < _PISO ? _PISO + (claridad - _PISO) * 0.25 : claridad;
  const C = viveza < 0.02 ? viveza : Math.min(0.26, viveza * (1 + (L - claridad) * 2.4));
  // Un amarillo más oscuro se ve verde: gira hacia el naranja.
  const amarillo = L > 0.8 && h > 80 * _GRADOS && h < 112 * _GRADOS;
  const giro = amarillo ? h - 9 * _GRADOS : h;
  let base = _aHex(L * (amarillo ? 0.95 : 0.97), C, giro);
  // Un tono medio se oscurece hasta que el logo blanco se ve (3 a 1) y, si ahí
  // tampoco se leería una letra negra, hasta que se lee la blanca (4,5 a 1).
  for (let k = 0.96; !amarillo && !_seVeLoBlanco(base); k -= 0.01) base = _aHex(L * k, C, giro);
  return {
    color: _aHex(Math.min(0.93, L + 0.03), C, h),
    luz: _aHex(Math.min(0.95, L + (L < 0.5 ? 0.24 : 0.14)), C * 0.8, h),
    base,
    hondo: _aHex(L * (amarillo ? 0.8 : 0.74), C * 0.9, giro),
  };
}

/**
 * El mismo metal, más vivo y casi sin sombra: sobre él van líneas negras, y con
 * los tonos de los bancos el ícono se veía apagado (ADR 322 D1). Conserva la
 * claridad de cada color: es lo que separa Antojos de Mercado.
 * `pie` es la sombra de abajo y `canto`, el grosor que se ve por fuera (ADR 353).
 * @param {string} color '#rrggbb' @returns {{ color: string, luz: string, base: string, hondo: string, pie: string, canto: string }}
 */
export function tonosDeIcono(color) {
  const [claridad, suyo, h] = _aOklch(color);
  const L = Math.max(0.6, Math.min(0.86, claridad * 1.02));
  const C = suyo < 0.02 ? suyo : Math.min(0.24, suyo * 1.35 + 0.01);
  return {
    color: _aHex(Math.min(0.92, L + 0.05), C, h),
    luz: _aHex(Math.min(0.95, L + 0.14), C * 0.75, h),
    base: _aHex(L, C, h),
    hondo: _aHex(L * 0.84, C, h),
    pie: _aHex(L * 0.72, C, h),
    canto: _aHex(L * 0.52, C * 0.85, h),
  };
}

/** El de una marca sobre una casilla oscura (ADR 394 D9): sube hasta que se ve, y uno casi negro queda en plata. @param {string} hex */
export function colorDeNoche(hex) {
  const [L, C, h] = _aOklch(hex);
  if (L < 0.3 && C < 0.08) return '#e6eaf0';
  return L > 0.55 ? hex : _aHex(0.7, C, h);
}

/** Contraste de lo blanco sobre ese color. @param {string} hex */
function _contraste(hex) {
  const [r, g, b] = [1, 3, 5].map(i => _lineal(parseInt(hex.slice(i, i + 2), 16) / 255));
  return 1.05 / (0.2126 * r + 0.7152 * g + 0.0722 * b + 0.05);
}

const _seVeLoBlanco = hex => { const c = _contraste(hex); return c >= 4.5 || (c >= 3 && c < 3.8); };

/** ¿Se lee una letra blanca sobre ese color, a 4,5 a 1? @param {string} hex */
export const blancoSeLee = hex => _contraste(hex) >= 4.5;

/** Lo que pide un texto de 14 px sobre su tarjeta, con aire para el brillo de encima. */
const _EN_TARJETA = 5.6;

/**
 * Los de una tarjeta entera (ADR 372), donde se lee texto pequeño: `alto` arriba,
 * `bajo` abajo, `luz` en la esquina y `franja` en la de crédito. Con letra blanca,
 * un color muy vivo (el rojo de Daviplata) se oscurece hasta que se lee.
 * @param {string} color El de la marca, '#rrggbb'.
 * @param {string} letra La que va encima, '#rrggbb'.
 * @returns {{ alto: string, bajo: string, luz: string, franja: string }}
 */
export function tonosDeTarjeta(color, letra) {
  if (letra.toLowerCase() !== '#ffffff') {
    const t = tonosDeMarca(color);
    return { alto: t.color, bajo: t.base, luz: t.luz, franja: t.color };
  }
  const [claridad, C, h] = _aOklch(color);
  let L = Math.max(0.3, claridad);
  while (L > 0.2 && _contraste(_aHex(L, C, h)) < _EN_TARJETA) L -= 0.01;
  let luz = L + 0.09;
  while (luz > L && !blancoSeLee(_aHex(luz, C, h))) luz -= 0.01;
  return { alto: _aHex(L, C, h), bajo: _aHex(L * 0.68, C * 0.9, h), luz: _aHex(luz, C, h), franja: _aHex(Math.min(luz, L + 0.05), C, h) };
}
