/**
 * miles.js - el separador de miles de los campos de dinero (ADR 120).
 *
 * Puro, sin DOM. Vivía duplicado en `apartados/view.js` y `config/view.js`;
 * con el resto de los campos de dinero son muchos más lectores, así que sube
 * a infra (regla 3 del ADR 060). Los dos dominios lo reexportan con el mismo
 * nombre de siempre.
 *
 * CEN.1 (ADR 221): con "Mostrar centavos" (`centavosActivos()`, ADR 265), la coma es
 * el decimal: "5.000,60" se lee 5000.6 y un número con centavos se escribe
 * con ellos. Sin la opción, todo es entero como siempre.
 */

import { centavosActivos } from './nivel.js';

const _conCentavos = () => centavosActivos();

/**
 * Un valor copiado del banco trae sus centavos ("$2.500.000,00"). Sin centavos
 * se quitan: leídos como dígitos, multiplicaban el valor por cien (ADR 378 D5).
 */
const _sinCentavos = (texto) => (_conCentavos() ? texto : texto.replace(/,\d{2}\s*$/, ''));

/**
 * Agrupa miles con punto para mostrar dentro de un campo de texto.
 * Devuelve '' si no hay dígitos. Conserva un "-" al comienzo: el saldo de una
 * cuenta puede estar en negativo (sobregiro) y editarla no debe volverlo
 * positivo.
 *
 * @param {string | number | null | undefined} valor
 * @returns {string} - ej. `980.000`, `-120.000`
 */
export function miles(valor) {
  // Un número se escribe entero o, con centavos, con su coma.
  if (typeof valor === 'number' && Number.isFinite(valor) && !Number.isInteger(valor)) {
    const c = _conCentavos() ? Math.round(Math.abs(valor) * 100) % 100 : 0;
    if (!c) return miles(Math.round(valor));
    return miles(`${valor < 0 ? '-' : ''}${Math.trunc(Math.abs(valor))},${String(c).padStart(2, '0')}`);
  }
  const texto = _sinCentavos(String(valor ?? ''));
  const signo = /^\s*-/.test(texto) ? '-' : '';
  const coma = _conCentavos() ? texto.indexOf(',') : -1;
  const entero = coma >= 0 ? texto.slice(0, coma) : texto;
  const digitos = entero.replace(/\D/g, '').replace(/^0+(?=\d)/, '');
  const fraccion = coma >= 0 ? `,${texto.slice(coma + 1).replace(/\D/g, '').slice(0, 2)}` : '';
  if (digitos === '' && !fraccion) return signo;
  return signo + (digitos || '0').replace(/\B(?=(\d{3})+(?!\d))/g, '.') + fraccion;
}

/**
 * Inversa de `miles()`: lee lo escrito en el campo y devuelve el número.
 * `null` si no quedó ningún dígito (campo vacío, distinto de cero).
 *
 * @param {string | number | null | undefined} texto
 * @returns {number | null}
 */
export function desdeMiles(texto) {
  const crudo = _sinCentavos(String(texto ?? ''));
  const signo = /^\s*-/.test(crudo) ? -1 : 1;
  if (_conCentavos()) {
    // "5.000,60" (el campo) o "5000.6" (lo que entrega el formulario).
    const m = /^([^,]*),(\d*)\D*$/.exec(crudo) ?? /^(\D*\d+)\.(\d{1,2})\D*$/.exec(crudo);
    if (m) {
      const entero = Number(m[1].replace(/\D/g, '') || 0);
      const cent = Number((m[2] + '00').slice(0, 2));
      if (m[1].replace(/\D/g, '') === '' && m[2] === '') return null;
      return signo * (entero + cent / 100);
    }
  }
  const digitos = crudo.replace(/\D/g, '');
  if (digitos === '') return null;
  return signo * Number(digitos);
}

/**
 * Dónde dejar el cursor después de reformatear: con los mismos dígitos a su
 * derecha que tenía antes. Así borrar o escribir en medio del número no manda
 * el cursor al final.
 *
 * @param {string} formateado Valor nuevo del campo.
 * @param {number} digitosALaDerecha Dígitos que había a la derecha del cursor.
 * @returns {number} Posición del cursor en `formateado`.
 */
export function posicionTrasMiles(formateado, digitosALaDerecha) {
  let vistos = 0;
  for (let i = formateado.length; i > 0; i--) {
    if (vistos === digitosALaDerecha) return i;
    if (/\d/.test(formateado[i - 1])) vistos += 1;
  }
  return vistos === digitosALaDerecha ? 0 : formateado.length;
}
