/**
 * formulario-sabido.js - pone en un formulario nuevo lo que ya se sabe
 * (ADR 275 D6): lo que se le contó a Finko en "¿Qué anotamos?" llega puesto
 * y el formulario abre en lo primero que falta o, con todo, en su resumen.
 */

import { miles } from '../infra/miles.js';

/** Los campos que llevan puntos de miles. */
const _DE_DINERO = new Set(['monto', 'montoObjetivo']);

/**
 * Llamarlo antes de abrir la hoja. Sin nada que poner, no toca el formulario.
 * @param {HTMLFormElement|null} form
 * @param {Record<string, string|number|null|undefined>} valores Nombre del campo y su valor.
 */
export function ponerSabido(form, valores) {
  const puestos = Object.entries(valores).filter(([, v]) => v !== undefined && v !== null && v !== '');
  if (!form || !puestos.length) return;
  for (const [nombre, valor] of puestos) {
    const texto = _DE_DINERO.has(nombre) ? miles(Math.round(Number(valor))) : String(valor);
    const campos = [...form.querySelectorAll(`[name="${nombre}"]`)];
    const radio = campos.find(c => c.type === 'radio' && c.value === texto);
    const campo = radio ?? campos.find(c => c.type !== 'radio');
    if (!campo) continue;
    if (radio) radio.checked = true; else campo.value = texto;
    for (const evento of ['input', 'change']) campo.dispatchEvent(new Event(evento, { bubbles: true }));
  }
  form.dataset.preguntasInicio = 'pendiente';
}
