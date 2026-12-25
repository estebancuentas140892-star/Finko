/**
 * compromisos/fijos-textos.js - cómo se dicen las cosas de un pago fijo en el
 * teléfono (ADR 277): su nombre con artículo, cuándo toca y cada cuánto.
 * Puro. Lo usan la lista, el detalle y "¿Qué anotamos?".
 */

import { enQueMoneda } from '../../infra/cobro-textos.js';
import { diasEntre } from './logic/fijos-mes.js';

const _MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const _DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
const _fecha = iso => new Date(`${iso}T12:00:00`);

export const nombreDelFijo = c => c.descripcion || c.categoria || 'Pago fijo';

/** Los nombres que se dicen con artículo. Los demás van solos: "Pagaste Netflix". */
const _ARTICULOS = [
  ['el', /^(?:arriendo|agua|gas|internet|celular|gimnasio|gym|soat|seguro|parqueadero|colegio|tel[eé]fono|cable|plan|aseo)\b/i],
  ['la', /^(?:luz|energ[ií]a|administraci[oó]n|nevera|lavadora|universidad|mensualidad|pensi[oó]n|moto|cuota|tv|televisi[oó]n)\b/i],
];

/** "el arriendo", "la luz"; "Netflix" se queda igual. */
export function conArticulo(nombre) {
  const [articulo] = _ARTICULOS.find(([, r]) => r.test(nombre)) ?? [];
  if (!articulo) return nombre;
  const sigla = /^[^a-záéíóúñ]{2,}/.test(nombre);
  return `${articulo} ${sigla ? nombre : nombre[0].toLowerCase() + nombre.slice(1)}`;
}

/** Con mayúscula inicial. Una marca que empieza en minúscula ("iCloud") se queda como es. */
export const mayuscula = t => (/^\p{Ll}\p{Lu}/u.test(t) ? t : t.charAt(0).toUpperCase() + t.slice(1));
export const mesDe = iso => _MESES[Number(iso.slice(5, 7)) - 1];
export const mesCorto = iso => mesDe(iso).slice(0, 3);
export const diaDelMes = iso => Number(iso.slice(8, 10));
export const diaSemana = iso => _DIAS[_fecha(iso).getDay()];
export const diaSemanaCorto = iso => diaSemana(iso).slice(0, 3);

/** "5 de enero"; de otro año, "5 de enero de 2028" si está lejos. */
export function fechaLarga(iso, hoyISO) {
  const lejos = Math.abs(diasEntre(hoyISO, iso)) > 330;
  return `${diaDelMes(iso)} de ${mesDe(iso)}${lejos ? ` de ${iso.slice(0, 4)}` : ''}`;
}

/** Cuándo toca: "Hoy", "Mañana", "En 4 días", "Venció el sábado 26". */
export function cuandoToca(fecha, hoyISO) {
  const dias = diasEntre(hoyISO, fecha);
  if (dias === 0) return 'Hoy';
  if (dias === 1) return 'Mañana';
  if (dias > 1) return `En ${dias} días`;
  if (dias === -1) return 'Venció ayer';
  return `Venció el ${fecha.slice(0, 7) === hoyISO.slice(0, 7) ? `${diaSemana(fecha)} ${diaDelMes(fecha)}` : fechaLarga(fecha, hoyISO)}`;
}

/** Lo mismo contado en días, para la franja de su tarjeta: "Venció hace 2 días", "Vence mañana". */
export function franjaDe(dias) {
  if (dias < 0) return `Venció ${haceCuanto(-dias)}`;
  return dias === 0 ? 'Vence hoy' : dias === 1 ? 'Vence mañana' : `Vence en ${dias} días`;
}

/** "ayer", "hace 12 días", "hace 2 meses". */
export const haceCuanto = dias => (dias === 1 ? 'ayer' : dias < 60 ? `hace ${dias} días` : `hace ${Math.floor(dias / 30)} meses`);

const _CADA = Object.freeze({
  Diario: 'Cada día', Semanal: 'Cada semana', Quincenal: 'Cada quincena', Mensual: 'Cada mes', Bimestral: 'Cada 2 meses',
  Trimestral: 'Cada 3 meses', Semestral: 'Cada 6 meses', Anual: 'Cada año',
});
export const cadaCuanto = c => _CADA[c.frecuencia ?? 'Mensual'] ?? 'Una sola vez';

/** "Cada mes, el 26", "Cada semana, el martes", "Cada año, el 14 de agosto". */
export function cuandoSePaga(c, proximo) {
  const cada = cadaCuanto(c);
  if (c.frecuencia === 'Semanal') return proximo ? `${cada}, el ${diaSemana(proximo)}` : cada;
  if (!c.diaPago || c.frecuencia === 'Diario') return cada;
  if (c.frecuencia === 'Anual' && proximo) return `${cada}, el ${diaDelMes(proximo)} de ${mesDe(proximo)}`;
  return `${cada}, el ${c.diaPago}`;
}

/** "Cambia cada mes" o, si no es mensual, "Cambia cada vez". */
export const textoCambia = c => (c.frecuencia && c.frecuencia !== 'Mensual' ? 'Cambia cada vez' : 'Cambia cada mes');

/** Une con comas y una "y" al final. */
export function lista(palabras) {
  const y = /^h?i(?!e)/i.test(palabras.at(-1) ?? '') ? 'e' : 'y';
  return palabras.length < 2 ? palabras.join('') : `${palabras.slice(0, -1).join(', ')} ${y} ${palabras.at(-1)}`;
}

/** "La luz y el agua pueden cambiar." */
export function puedenCambiar(fijos) {
  if (!fijos.length) return '';
  if (fijos.length > 2) return 'Algunos pueden cambiar.';
  return `${mayuscula(lista(fijos.map(c => conArticulo(nombreDelFijo(c)))))} ${fijos.length === 1 ? 'puede' : 'pueden'} cambiar.`;
}

/** "Incluye un estimado: Netflix se cobra en dólares." @param {object[]} fijos Los que se cobran en otra moneda. */
export function incluyeEstimados(fijos) {
  if (!fijos.length) return '';
  const monedas = new Set(fijos.map(c => c.moneda));
  const en = monedas.size === 1 ? enQueMoneda([...monedas][0]).toLowerCase() : 'en otra moneda';
  if (fijos.length > 2) return `Incluye ${fijos.length} estimados: se cobran ${en}.`;
  return `Incluye ${fijos.length === 1 ? 'un estimado' : 'dos estimados'}: ${lista(fijos.map(c => conArticulo(nombreDelFijo(c))))} se ${fijos.length === 1 ? 'cobra' : 'cobran'} ${en}.`;
}

/** Los meses en que toca, en palabras: "enero, marzo y mayo". */
export const mesesEnPalabras = meses => lista(meses.map(m => _MESES[m]));

