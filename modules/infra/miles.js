/**
 * miles.js - el separador de miles de los campos de dinero (ADR 120).
 *
 * Puro, sin DOM. Vivía duplicado en `apartados/view.js` y `config/view.js`;
 * con el resto de los campos de dinero son muchos más lectores, así que sube
 * a infra (regla 3 del ADR 060). Los dos dominios lo reexportan con el mismo
 * nombre de siempre.
 *
 * La coma es siempre el decimal (ADR 387): "5.000,60" se ve así mientras se
 * escribe, porque el teclado hace cuentas. Lo que se lee depende de "Mostrar
 * centavos" (`centavosActivos()`, ADR 221 y 265): con la opción, 5000.6; sin
 * ella, 5001, que es lo mismo que la app muestra en todas partes.
 */

import { centavosActivos } from './nivel.js';

const _conCentavos = () => centavosActivos();

/** "$2,500,000", "2,500.00" o, sin centavos, "2,500": la coma separa miles. Se pasa a como se escribe acá. */
const _comoAca = (texto) => ((!_conCentavos() && /^[^\d]*\d{1,3},\d{3}$/.test(texto)) || /^[^\d]*\d{1,3}(,\d{3})+(\.\d{1,2}|,\d{3})\D*$/.test(texto) ? texto.replace(/,/g, '').replace('.', ',') : texto);

const _NUM = '\\d[\\d.,]*';
const _CON_PALABRA = new RegExp(`^\\s*\\$?\\s*(${_NUM})\\s*(mil|mill[oó]n|millones)(?:\\s*(${_NUM})\\s*mil)?(?:\\s+(?:de\\s+)?pesos)?\\s*$`, 'i');
const _A_MEDIAS = new RegExp(`^\\s*\\$?\\s*${_NUM}\\s*(?:m|mi|mil|mill|millo|mill[oó]n|millone|millones|mill(?:[oó]n|ones)\\s*${_NUM}\\s*(?:m|mi|mil)?)\\s*$`, 'i');

/** "50 mil", "1,5 millones" o "2 millones 300 mil" en dígitos; lo demás, igual (ADR 382 D3). */
function _sinPalabras(texto) {
  const m = _CON_PALABRA.exec(texto);
  if (!m) return texto;
  const [, n, palabra, resto] = m;
  const veces = /^mil$/i.test(palabra) ? 1_000 : 1_000_000;
  if (resto && veces === 1_000) return texto;
  // Un punto con tres cifras separa miles; con una o dos, o una coma, es decimal.
  const valor = (t) => Number(/^\d{1,3}(\.\d{3})+$/.test(t) ? t.replace(/\./g, '') : t.replace(',', '.'));
  const total = Math.round(valor(n) * veces) + (resto ? valor(resto) * 1_000 : 0);
  return Number.isFinite(total) ? String(total) : texto;
}

/** ¿Se está escribiendo "50 mil" o "2 millones"? Mientras tanto las letras se dejan ver. */
export const conPalabraAMedias = (texto) => _A_MEDIAS.test(String(texto ?? ''));

const _limpio = (texto) => _comoAca(_sinPalabras(texto));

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
  // Un número calculado se escribe entero o, con centavos, con su coma.
  if (typeof valor === 'number' && Number.isFinite(valor) && !Number.isInteger(valor)) {
    const c = _conCentavos() ? Math.round(Math.abs(valor) * 100) % 100 : 0;
    if (!c) return miles(Math.round(valor));
    return miles(`${valor < 0 ? '-' : ''}${Math.trunc(Math.abs(valor))},${String(c).padStart(2, '0')}`);
  }
  const texto = _limpio(String(valor ?? ''));
  const signo = /^\s*-/.test(texto) ? '-' : '';
  const coma = texto.indexOf(',');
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
  const crudo = _limpio(String(texto ?? ''));
  const signo = /^\s*-/.test(crudo) ? -1 : 1;
  // "5.000,60" (el campo) o "5000.6" (lo que entrega el formulario).
  const m = /^([^,]*),(\d*)\D*$/.exec(crudo) ?? /^(\D*\d+)\.(\d{1,2})\D*$/.exec(crudo);
  if (m) {
    const entero = Number(m[1].replace(/\D/g, '') || 0);
    const cent = Number((m[2] + '00').slice(0, 2));
    if (m[1].replace(/\D/g, '') === '' && m[2] === '') return null;
    return signo * (_conCentavos() ? entero + cent / 100 : Math.round(entero + cent / 100));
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
