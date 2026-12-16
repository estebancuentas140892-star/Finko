/**
 * cobro-moneda.js - "¿Cuánto te cobraron?" al pagar gastos fijos en otra
 * moneda (MON.1, ADR 222). Reemplaza a `tasa-dolar.js` (USD.2).
 *
 * Se abre al registrar el cobro de uno o varios fijos en otra moneda, y solo
 * entonces. Por cada moneda, la tasa de referencia (con su fecha y si está
 * desactualizada) en un campo que se puede cambiar; por cada fijo, su valor
 * en su moneda, lo estimado en pesos y "Te cobraron", que trae lo estimado y
 * se corrige con lo que de verdad cobró el banco (comisiones, otra tasa).
 * Una sola tasa por moneda sirve para todos los fijos de la hoja (el lote).
 * Sin tasa guardada ni red, pide escribirla. Mismo armazón que `confirmar()`
 * (ui/confirm.js): un overlay que devuelve una promesa.
 */

import { trapFocus, releaseFocus, despertarOverlay } from '../infra/a11y.js';
import { esc as _esc, f, hoy } from '../infra/utils.js';
import { miles, desdeMiles } from '../infra/miles.js';
import { infoMoneda, leerDecimal, pesosDe, textoEnMoneda, decimalCO } from '../infra/monedas.js';
import { estadoCotizacion, textoCotizacion, actualizarCotizaciones, cotizacionDe } from '../infra/cotizaciones.js';

/**
 * @param {{
 *   fijos: { id: string, descripcion: string, moneda: string, montoOriginal: number, periodos?: number }[],
 *   cotizaciones: Record<string, { tasa: number, fecha: string, fuente?: string, indirecta?: boolean }|null>,
 *   confirmarTexto?: string,
 * }} opciones
 * @returns {Promise<{ cotizaciones: Record<string, object>, reales: Record<string, number> }|null>}
 *   la tasa de cada moneda (con su fecha y fuente; "usuario" si se cambió) y
 *   los pesos cobrados de cada fijo; null si se canceló.
 */
export function pedirCobroEnMoneda({ fijos, cotizaciones, confirmarTexto = 'Seguir' }) {
  return new Promise((resolve) => {
    const monedas = [...new Set(fijos.map(c => c.moneda))];
    const overlay = document.createElement('div');
    overlay.className = 'modal-overlay';
    despertarOverlay(overlay);
    overlay.dataset.open = '';
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');
    overlay.setAttribute('aria-labelledby', 'cobro-moneda-titulo');

    const htmlTasa = (m) => {
      const info = infoMoneda(m);
      const cot = cotizaciones[m] ?? null;
      const estado = estadoCotizacion(cot);
      const aviso = estado === 'sin-tasa'
        ? 'Sin conexión y sin una tasa guardada: escribe a cuánto está.'
        : estado === 'desactualizada'
          ? `${textoCotizacion(cot)}. No se pudo actualizar: revísala.`
          : textoCotizacion(cot);
      return `
          <div class="form-group cobro-moneda__tasa" data-tasa-de="${_esc(m)}">
            <label for="cobro-tasa-${_esc(m)}" class="label">Un ${_esc(info.nombre.toLowerCase())} en pesos</label>
            <input id="cobro-tasa-${_esc(m)}" class="input" type="text" inputmode="decimal" autocomplete="off"
                   placeholder="Ej. 4.000" value="${cot ? _esc(decimalCO(cot.tasa, 4)) : ''}" data-tasa="${_esc(m)}"
                   aria-describedby="cobro-tasa-${_esc(m)}-fuente" />
            <p class="form-hint${estado === 'reciente' ? '' : ' cobro-moneda__aviso'}" id="cobro-tasa-${_esc(m)}-fuente">${_esc(aviso)}</p>
          </div>`;
    };
    const filas = fijos.map((c, i) => `
          <li class="cobro-moneda__fila">
            <span class="cobro-moneda__nombre">${_esc(c.descripcion)}<span class="cobro-moneda__original">${_esc(textoEnMoneda(c.montoOriginal * (c.periodos || 1), c.moneda))}<span data-estimado="${i}"></span></span></span>
            <span class="cobro-moneda__real">
              <label for="cobro-real-${i}" class="sr-only">Te cobraron por ${_esc(c.descripcion)}, en pesos</label>
              <input id="cobro-real-${i}" class="input" type="text" inputmode="numeric" autocomplete="off" data-miles data-real="${i}" placeholder="$" />
            </span>
          </li>`).join('');
    overlay.innerHTML = `
      <div class="modal modal--confirm cobro-moneda" role="document">
        <header class="modal__header">
          <h2 id="cobro-moneda-titulo" class="modal__title">¿Cuánto te cobraron?</h2>
        </header>
        <div class="modal__body">
          <p class="confirm__mensaje">Finko lo calcula con la tasa de referencia. Si tu banco te cobró otro valor, cámbialo.</p>
          ${monedas.map(htmlTasa).join('')}
          <p class="cobro-moneda__cab" aria-hidden="true"><span>Gasto fijo</span><span>Te cobraron</span></p>
          <ul class="cobro-moneda__lista">${filas}
          </ul>
          <p class="form-error" id="cobro-moneda-error" role="alert" hidden></p>
        </div>
        <div class="modal__footer">
          <button type="button" class="btn btn-ghost" data-role="cancelar">Cancelar</button>
          <button type="button" class="btn btn-primary" data-role="confirmar">${_esc(confirmarTexto)}</button>
        </div>
      </div>`;
    document.body.appendChild(overlay);
    trapFocus(overlay.querySelector('.modal'));

    const error = overlay.querySelector('#cobro-moneda-error');
    const campoTasa = (m) => overlay.querySelector(`[data-tasa="${CSS.escape(m)}"]`);
    const tasaDe = (m) => leerDecimal(campoTasa(m)?.value) ?? 0;
    const tocados = new Set();
    const estimado = (c) => pesosDe(c.montoOriginal * (c.periodos || 1), tasaDe(c.moneda));
    const pintar = () => {
      fijos.forEach((c, i) => {
        const e = estimado(c);
        const lee = overlay.querySelector(`[data-estimado="${i}"]`);
        if (lee) lee.textContent = e > 0 ? ` ≈ ${f(e)}` : '';
        const real = overlay.querySelector(`[data-real="${i}"]`);
        if (real && !tocados.has(i)) real.value = e > 0 ? miles(e) : '';
      });
    };
    overlay.addEventListener('input', (e) => {
      const i = e.target.dataset?.real;
      if (i !== undefined) tocados.add(Number(i));
      pintar();
      error.hidden = true;
    });
    pintar();
    setTimeout(() => (monedas.map(campoTasa).find(c => !c.value) ?? overlay.querySelector('[data-real="0"]'))?.focus(), 0);

    function cerrar(valor) {
      releaseFocus();
      overlay.remove();
      document.removeEventListener('keydown', alTeclear);
      resolve(valor);
    }
    function seguir() {
      const sinTasa = monedas.find(m => !(tasaDe(m) > 0));
      if (sinTasa) {
        error.textContent = `Escribe a cuánto está el ${infoMoneda(sinTasa).nombre.toLowerCase()}. Por ejemplo: 4.000`;
        error.hidden = false;
        campoTasa(sinTasa).focus();
        return;
      }
      const reales = {};
      for (const [i, c] of fijos.entries()) {
        const v = desdeMiles(overlay.querySelector(`[data-real="${i}"]`)?.value);
        if (!(v > 0)) {
          error.textContent = `Escribe cuánto te cobraron por ${c.descripcion}.`;
          error.hidden = false;
          overlay.querySelector(`[data-real="${i}"]`).focus();
          return;
        }
        reales[c.id] = v;
      }
      const elegidas = {};
      for (const m of monedas) {
        const cot = cotizaciones[m];
        const t = tasaDe(m);
        // Una tasa escrita (o cambiada) es de la persona y de hoy.
        elegidas[m] = cot && Math.abs(Number(cot.tasa) - t) < 1e-9
          ? { tasa: Number(cot.tasa), fecha: cot.fecha, fuente: cot.fuente ?? 'frankfurter', indirecta: cot.indirecta === true }
          : { tasa: t, fecha: hoy(), fuente: 'usuario', indirecta: false };
      }
      cerrar({ cotizaciones: elegidas, reales });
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

/**
 * MON.1 (ADR 222): pone al día las tasas de las monedas de estos fijos (sin
 * esperar más de lo que tarda una consulta; sin red, las guardadas) y abre
 * "¿Cuánto te cobraron?".
 * @param {{ comp: object, periodos?: number }[]} items
 * @returns {Promise<{ cotizaciones: object, reales: Record<string, number> }|null>}
 */
export async function pedirCobroDeFijos(items) {
  const monedas = [...new Set(items.map(x => x.comp.moneda))];
  await actualizarCotizaciones(monedas);
  const cotizaciones = Object.fromEntries(monedas.map(m => {
    const guardada = cotizacionDe(m);
    // Sin la guardada, la que trae el fijo (la de su alta o su último pago).
    const delFijo = items.map(x => x.comp).find(c => c.moneda === m && Number(c.tasaCambio) > 0);
    return [m, guardada ?? (delFijo ? { tasa: delFijo.tasaCambio, fecha: delFijo.tasaFecha ?? '', fuente: delFijo.tasaFuente, indirecta: delFijo.tasaIndirecta } : null)];
  }));
  return pedirCobroEnMoneda({
    fijos: items.map(x => ({ id: x.comp.id, descripcion: x.comp.descripcion, moneda: x.comp.moneda, montoOriginal: x.comp.montoOriginal, periodos: x.periodos ?? 1 })),
    cotizaciones,
  });
}
