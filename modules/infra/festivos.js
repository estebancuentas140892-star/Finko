/**
 * infra/festivos.js - los festivos de Colombia, calculados (INI.9b, [ADR 270](../../docs/DECISIONS/270-inicio-por-niveles-en-el-telefono.md) D8).
 *
 * No son un dato externo que se vence (ADN 12): los fija la Ley 51 de 1983.
 * Unos van en su fecha, otros pasan al lunes siguiente y los de Semana Santa
 * se cuentan desde la Pascua. Sin DOM.
 */

/** En su fecha, caiga el día que caiga: [mes, día]. */
const _FIJOS = [[1, 1], [5, 1], [7, 20], [8, 7], [12, 8], [12, 25]];
/** Si no caen lunes, pasan al lunes siguiente. */
const _AL_LUNES = [[1, 6], [3, 19], [6, 29], [8, 15], [10, 12], [11, 1], [11, 11]];
/** Días desde la Pascua: jueves y viernes santos, Ascensión, Corpus Christi y Sagrado Corazón (ya en lunes). */
const _DESDE_PASCUA = [-3, -2, 43, 64, 71];

const _iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

/** El domingo de Pascua (algoritmo de Butcher). */
function _pascua(anio) {
  const a = anio % 19;
  const b = Math.floor(anio / 100);
  const c = anio % 100;
  const h = (19 * a + b - Math.floor(b / 4) - Math.floor((b - Math.floor((b + 8) / 25) + 1) / 3) + 15) % 30;
  const l = (32 + 2 * (b % 4) + 2 * Math.floor(c / 4) - h - (c % 4)) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const n = h + l - 7 * m + 114;
  return new Date(anio, Math.floor(n / 31) - 1, (n % 31) + 1);
}

const _porAnio = new Map();

/** @param {number} anio @returns {Set<string>} fechas ISO. */
export function festivosDe(anio) {
  if (_porAnio.has(anio)) return _porAnio.get(anio);
  const lunes = ([mes, dia]) => {
    const d = new Date(anio, mes - 1, dia);
    return new Date(anio, mes - 1, dia + ((8 - d.getDay()) % 7));
  };
  const p = _pascua(anio);
  const fechas = new Set([
    ..._FIJOS.map(([mes, dia]) => new Date(anio, mes - 1, dia)),
    ..._AL_LUNES.map(lunes),
    ..._DESDE_PASCUA.map(n => new Date(anio, p.getMonth(), p.getDate() + n)),
  ].map(_iso));
  _porAnio.set(anio, fechas);
  return fechas;
}

/** @param {Date} d */
export const esFestivo = (d) => festivosDe(d.getFullYear()).has(_iso(d));

/** ¿Abre el banco? De lunes a viernes, sin festivos: el sábado no todas las oficinas abren. @param {Date} d */
export const abreElBanco = (d) => d.getDay() >= 1 && d.getDay() <= 5 && !esFestivo(d);
