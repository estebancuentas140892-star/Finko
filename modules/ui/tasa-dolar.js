/**
 * tasa-dolar.js - "¿A cómo está el dólar hoy?" (USD.1).
 *
 * La hoja que se abre al registrar el cobro de uno o varios gastos fijos en
 * dólares, y solo entonces (nunca al abrir la app). Trae puesta la última
 * tasa usada; cada fijo dice su valor en dólares y sus pesos con la tasa
 * escrita, que se recalculan al escribir. Una sola tasa sirve para todos los
 * fijos de la hoja (el lote) y se puede cambiar. Mismo armazón que
 * `confirmar()` (ui/confirm.js): un overlay que devuelve una promesa.
 */

import { trapFocus, releaseFocus, despertarOverlay } from '../infra/a11y.js';
import { esc as _esc, f } from '../infra/utils.js';
import { leerDecimal, pesosDeDolares, textoDolares, decimalCO } from '../infra/dolares.js';

/**
 * @param {{ fijos: { descripcion: string, montoUSD: number }[], tasa?: number|null, confirmarTexto?: string }} opciones
 *   `tasa`: la que se propone (la última usada).
 * @returns {Promise<number|null>} la tasa escrita, o null si se canceló.
 */
export function pedirTasaDolar({ fijos, tasa = null, confirmarTexto = 'Seguir' }) {
  return new Promise((resolve) => {
    const overlay = document.createElement('div');
    overlay.className = 'modal-overlay';
    despertarOverlay(overlay);
    overlay.dataset.open = '';
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');
    overlay.setAttribute('aria-labelledby', 'tasa-dolar-titulo');
    const varios = fijos.length > 1;
    const filas = fijos.map((c, i) => `
          <li class="tasa-dolar__fila">
            <span class="tasa-dolar__nombre">${_esc(c.descripcion)}<span class="tasa-dolar__usd">${_esc(textoDolares(c.montoUSD))}</span></span>
            <span class="tasa-dolar__pesos" data-pesos="${i}"></span>
          </li>`).join('');
    overlay.innerHTML = `
      <div class="modal modal--confirm tasa-dolar" role="document">
        <header class="modal__header">
          <h2 id="tasa-dolar-titulo" class="modal__title">¿A cómo está el dólar hoy?</h2>
        </header>
        <div class="modal__body">
          <p class="confirm__mensaje">${varios ? 'La misma tasa sirve para todos; puedes cambiarla.' : 'Finko pasa el cobro a pesos con esta tasa.'}</p>
          <div class="form-group">
            <label for="tasa-dolar-valor" class="label">Un dólar, en pesos</label>
            <input id="tasa-dolar-valor" class="input" type="text" inputmode="decimal" autocomplete="off"
                   placeholder="Ej. 4.000" value="${tasa > 0 ? _esc(decimalCO(tasa)) : ''}" aria-describedby="tasa-dolar-error" />
            <p class="form-error" id="tasa-dolar-error" role="alert" hidden>Escribe a cuánto está el dólar. Por ejemplo: 4.000</p>
          </div>
          <ul class="tasa-dolar__lista" aria-live="polite">${filas}
          </ul>
        </div>
        <div class="modal__footer">
          <button type="button" class="btn btn-ghost" data-role="cancelar">Cancelar</button>
          <button type="button" class="btn btn-primary" data-role="confirmar">${_esc(confirmarTexto)}</button>
        </div>
      </div>`;
    document.body.appendChild(overlay);
    trapFocus(overlay.querySelector('.modal'));

    const campo = overlay.querySelector('#tasa-dolar-valor');
    const error = overlay.querySelector('#tasa-dolar-error');
    const pintar = () => {
      const t = leerDecimal(campo.value) ?? 0;
      fijos.forEach((c, i) => {
        const el = overlay.querySelector(`[data-pesos="${i}"]`);
        if (el) el.textContent = t > 0 ? f(pesosDeDolares(c.montoUSD, t)) : '';
      });
      if (t > 0) error.hidden = true;
    };
    campo.addEventListener('input', pintar);
    pintar();
    setTimeout(() => campo.focus(), 0);

    function cerrar(valor) {
      releaseFocus();
      overlay.remove();
      document.removeEventListener('keydown', alTeclear);
      resolve(valor);
    }
    function seguir() {
      const t = leerDecimal(campo.value);
      if (!t) {
        error.hidden = false;
        campo.focus();
        return;
      }
      cerrar(t);
    }
    function alTeclear(e) {
      if (e.key === 'Escape') { e.stopPropagation(); cerrar(null); }
      else if (e.key === 'Enter') { e.preventDefault(); seguir(); }
    }
    overlay.addEventListener('click', (e) => {
      const rol = e.target.closest('[data-role]')?.dataset.role;
      if (rol === 'confirmar') seguir();
      else if (rol === 'cancelar' || e.target === overlay) cerrar(null);
    });
    document.addEventListener('keydown', alTeclear);
  });
}
