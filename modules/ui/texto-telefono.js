/**
 * texto-telefono.js - ENT.5 (ADR 218 D9): el teclado del teléfono según lo
 * que se escribe.
 *
 * Nombres, notas, descripciones y entidades siguen con el teclado del
 * sistema (autocorrección, tildes, sugerencias, dictado y lectores de
 * pantalla); Finko no hace un QWERTY propio. Lo que cambia es cómo se
 * configura: mayúsculas, autocorrección, el juego de teclas y lo que dice
 * Enter. Cada campo dice su propósito con `data-texto`:
 *
 * - `persona`: "¿A quién le debes?", "¿A quién le prestaste?", el titular.
 * - `entidad`: "¿Cuál entidad?", el nombre de una meta, una inversión, una
 *   reserva, una cuenta, un servicio o una categoría.
 * - `nota`: la nota, "¿Para qué fue?", la descripción de un ingreso o un fijo.
 * - `busqueda`: el buscador del desplegable de Finko.
 * - `identificador`: el número de una cuenta. Numérico, sin miles.
 * - `referencia`: la referencia o el contrato de un pago. Texto sin
 *   autocorrección: hay contratos con letras.
 * - `llave`: una llave de Bre-B; el tipo elige el teclado (el de marcar para
 *   un celular). `data-texto-tipo` dice el nombre de los radios del tipo; en
 *   una fila `[data-llave-fila]`, son los de la fila.
 *
 * - Pura: `atributosTexto`.
 * - DOM: `vestirTexto` y `vestirTextos`.
 */

/** Lo que cada propósito pone en el campo. */
export const PROPOSITOS_TEXTO = Object.freeze({
  persona:       Object.freeze({ autocapitalize: 'words',     autocorrect: 'off', spellcheck: 'false', inputmode: 'text',    enterkeyhint: 'next' }),
  entidad:       Object.freeze({ autocapitalize: 'words',     autocorrect: 'on',  spellcheck: 'true',  inputmode: 'text',    enterkeyhint: 'next' }),
  nota:          Object.freeze({ autocapitalize: 'sentences', autocorrect: 'on',  spellcheck: 'true',  inputmode: 'text',    enterkeyhint: 'done' }),
  busqueda:      Object.freeze({ autocapitalize: 'off',       autocorrect: 'off', spellcheck: 'false', inputmode: 'search',  enterkeyhint: 'search' }),
  identificador: Object.freeze({ autocapitalize: 'off',       autocorrect: 'off', spellcheck: 'false', inputmode: 'numeric', enterkeyhint: 'done' }),
  referencia:    Object.freeze({ autocapitalize: 'off',       autocorrect: 'off', spellcheck: 'false', inputmode: 'text',    enterkeyhint: 'done' }),
});

/** El juego de teclas de cada tipo de llave de Bre-B. */
export const TECLADO_LLAVE = Object.freeze({
  'Celular':      'tel',
  'Correo':       'email',
  'Documento':    'numeric',
  'Alfanumérica': 'text',
  'Otro':         'text',
});

/**
 * Los atributos de un campo de texto según su propósito. Pura.
 *
 * @param {string} proposito Uno de `PROPOSITOS_TEXTO`, o `llave`.
 * @param {string} [tipoLlave] El tipo de llave marcado (`TECLADO_LLAVE`).
 * @returns {Record<string, string>|null}
 */
export function atributosTexto(proposito, tipoLlave = '') {
  if (proposito === 'llave') {
    return {
      autocapitalize: 'off', autocorrect: 'off', spellcheck: 'false',
      inputmode: TECLADO_LLAVE[tipoLlave] ?? 'text', enterkeyhint: 'done',
    };
  }
  return PROPOSITOS_TEXTO[proposito] ?? null;
}

/**
 * Pone en el campo los atributos de su propósito. Una llave busca su tipo en
 * los radios `data-texto-tipo` de su fila o de su formulario.
 *
 * @param {HTMLInputElement|HTMLTextAreaElement} input
 * @param {string} [tipoLlave] El tipo, si quien llama ya lo sabe.
 */
export function vestirTexto(input, tipoLlave) {
  const proposito = input.dataset.texto;
  let tipo = tipoLlave;
  if (proposito === 'llave' && tipo === undefined) {
    const nombre = input.dataset.textoTipo;
    const fila = input.closest('[data-llave-fila]');
    const marcado = nombre
      ? (fila ?? input.form ?? document).querySelector(`input[name="${CSS.escape(nombre)}"]:checked`)
      : fila?.querySelector('input[type="radio"]:checked');
    tipo = marcado?.value ?? '';
  }
  const a = atributosTexto(proposito, tipo);
  if (!a) return;
  for (const [k, v] of Object.entries(a)) {
    // GUI.3 (ADR 219 D4): el teclado de letras de Finko decide su inputmode.
    if (k === 'inputmode' && 'tecladoLetras' in input.dataset) continue;
    input.setAttribute(k, v);
  }
}

/** Formularios que ya cambian el teclado de la llave con su tipo. */
const _vigilados = new WeakSet();

/**
 * Viste los campos de texto de un formulario y, si tiene llaves, cambia su
 * teclado cuando cambia el tipo.
 *
 * @param {HTMLFormElement} form
 */
export function vestirTextos(form) {
  for (const campo of form.querySelectorAll(':is(input, textarea)[data-texto]')) vestirTexto(campo);
  if (_vigilados.has(form) || !form.querySelector('input[data-texto="llave"]')) return;
  _vigilados.add(form);
  form.addEventListener('change', (e) => {
    if (e.target.type !== 'radio') return;
    for (const input of form.querySelectorAll('input[data-texto="llave"]')) vestirTexto(input);
  });
}
