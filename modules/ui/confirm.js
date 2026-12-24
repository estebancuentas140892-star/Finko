/**
 * confirm.js - modal de confirmacion estetico que reemplaza window.confirm().
 *
 * Antes: los dominios usaban `dialogo(msg)` que llamaba `window.confirm(msg)`,
 * mostrando el dialogo nativo del browser, completamente fuera de la estetica
 * de Finko. Romper el look era el reporte del usuario.
 *
 * Ahora: `confirmar({ ... })` crea un overlay con el estilo de los demas modales
 * de la app y retorna Promise<boolean>. Los call-sites se vuelven async/await.
 *
 * Uso:
 *   const ok = await confirmar({
 *     titulo: 'Eliminar cuenta',
 *     mensaje: `¿Quieres eliminar "Davivienda Ahorros"?`,
 *     confirmarTexto: 'Eliminar',
 *     peligroso: true,
 *   });
 *   if (!ok) return;
 */

import { trapFocus, releaseFocus, despertarOverlay } from '../infra/a11y.js';
import { esc as _esc } from '../infra/utils.js';
import { icon } from '../infra/icons.js';

/**
 * @typedef {{
 *   titulo?:          string,
 *   mensaje:          string,
 *   confirmarTexto?:  string,
 *   cancelarTexto?:   string,
 *   peligroso?:       boolean,
 *   palabra?:         string,
 *   aviso?:           { titulo: string, texto: string, accion: string },
 *   soloAceptar?:     boolean,
 *   icono?:           string,
 *   tarjeta?:         string,
 *   apilado?:         boolean,
 *   casilla?:         { texto: string, marcada: boolean },
 * }} OpcionesConfirmar
 *
 * `palabra` (APR.3a, ADR 093 P1): el botón de confirmar queda apagado hasta
 * que se escriba esa palabra. Es para lo que un niño podría aceptar sin leer,
 * como borrar todo desde la pantalla del PIN.
 *
 * `aviso` (ADR 136 D3): un aviso dentro de la hoja con una salida antes de
 * confirmar ("Guardar respaldo primero"). Tocarla cierra la hoja y resuelve
 * `'aviso'`, que no es `true`: quien lo pide decide qué hacer con ella.
 *
 * `soloAceptar` (MOV.3, ADR 154 D5): un aviso que no pide decidir nada ("No
 * se puede deshacer"): sin botón de cancelar, solo el de aceptar.
 *
 * GAS.15f ([ADR 194](../../docs/DECISIONS/194-el-historial-del-lienzo.md) D2):
 * `icono` (el ícono del sprite en un círculo, sobre el título), `tarjeta`
 * (HTML ya escapado de lo que se va a tocar, entre el título y el mensaje) y
 * `apilado` (el botón de confirmar a todo el ancho y "Cancelar" debajo).
 *
 * `casilla` (Etapa 1, [ADR 226](../../docs/DECISIONS/226-proteger-y-arrancar-bien.md) D1):
 * una casilla sobre los botones ("Descargar un respaldo antes de borrar").
 * El objeto es de quien llama: al confirmar, `casilla.marcada` queda con lo
 * que la persona dejó. Así la promesa sigue resolviendo `true` o `false`.
 */

/**
 * Muestra el modal de confirmacion y resuelve cuando el usuario toma decision.
 * @param {OpcionesConfirmar} opciones
 * @returns {Promise<boolean|'aviso'>} true si confirma, false si cancela,
 *   `'aviso'` si tocó la salida del aviso.
 */
export function confirmar(opciones) {
  const {
    titulo         = 'Confirmar',
    mensaje,
    confirmarTexto = 'Aceptar',
    cancelarTexto  = 'Cancelar',
    peligroso      = false,
    palabra        = '',
    aviso          = null,
    soloAceptar    = false,
    icono          = '',
    tarjeta        = '',
    apilado        = false,
    casilla        = null,
  } = opciones;
  const _coincide = (texto) => String(texto ?? '').trim().toLocaleUpperCase('es') === palabra.toLocaleUpperCase('es');

  return new Promise(resolve => {
    const overlay = document.createElement('div');
    overlay.className = 'modal-overlay';
    despertarOverlay(overlay);
    overlay.dataset.open = '';
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');
    overlay.setAttribute('aria-labelledby', 'confirm-title');
    overlay.innerHTML = `
      <div class="modal modal--confirm${icono || apilado ? ' modal--confirm-ficha' : ''}" role="document">
        <header class="modal__header">
          ${icono ? `<span class="confirm__icono${peligroso ? ' confirm__icono--peligro' : ''}" aria-hidden="true">${icon(icono)}</span>` : ''}
          <h2 id="confirm-title" class="modal__title">${_esc(titulo)}</h2>
        </header>
        <div class="modal__body">
          ${tarjeta ? `<div class="confirm__tarjeta">${tarjeta}</div>` : ''}
          <p class="confirm__mensaje">${_esc(mensaje)}</p>
          ${aviso ? `
          <div class="nudge nudge-medium confirm__aviso" role="note">
            <span class="nudge__icon" aria-hidden="true">${icon('alert')}</span>
            <div class="nudge__body">
              <p class="nudge__title">${_esc(aviso.titulo)}</p>
              <p class="nudge__desc">${_esc(aviso.texto)}</p>
              <button type="button" class="btn btn-secondary confirm__aviso-accion" data-role="aviso">${icon('download')}${_esc(aviso.accion)}</button>
            </div>
          </div>` : ''}
          ${palabra ? `
          <div class="form-group">
            <label for="confirm-palabra" class="label">Escribe ${_esc(palabra)} para confirmar</label>
            <input id="confirm-palabra" class="input" type="text" autocomplete="off" autocapitalize="characters" spellcheck="false" />
          </div>` : ''}
          ${casilla ? `
          <div class="form-group form-group--checkbox confirm__casilla">
            <label class="checkbox-row">
              <input type="checkbox" id="confirm-casilla"${casilla.marcada ? ' checked' : ''} />
              <span>${_esc(casilla.texto)}</span>
            </label>
          </div>` : ''}
        </div>
        <div class="modal__footer${apilado ? ' modal__footer--apilado' : ''}">
          ${apilado ? '' : soloAceptar ? '' : `<button type="button" class="btn btn-ghost" data-role="cancelar">${_esc(cancelarTexto)}</button>`}
          <button type="button" class="btn ${peligroso ? 'btn-danger' : 'btn-primary'}" data-role="confirmar"${palabra ? ' disabled' : ''}>${_esc(confirmarTexto)}</button>
          ${apilado && !soloAceptar ? `<button type="button" class="btn btn-ghost" data-role="cancelar">${_esc(cancelarTexto)}</button>` : ''}
        </div>
      </div>`;

    document.body.appendChild(overlay);

    const panel = overlay.querySelector('.modal');
    trapFocus(panel);

    // Focus en el boton primario (confirmar) por defecto; con palabra, en el
    // campo donde se escribe.
    setTimeout(() => {
      overlay.querySelector(palabra ? '#confirm-palabra' : '[data-role="confirmar"]')?.focus();
    }, 0);
    if (palabra) {
      overlay.querySelector('#confirm-palabra')?.addEventListener('input', (e) => {
        const boton = overlay.querySelector('[data-role="confirmar"]');
        if (boton) boton.disabled = !_coincide(e.target.value);
      });
    }
    /** Con palabra, confirmar solo vale si está escrita. */
    const _puedeConfirmar = () => !palabra || _coincide(overlay.querySelector('#confirm-palabra')?.value);

    function _cerrar(valor) {
      if (casilla && valor === true) casilla.marcada = overlay.querySelector('#confirm-casilla')?.checked === true;
      releaseFocus();
      overlay.remove();
      document.removeEventListener('keydown', _onKey);
      resolve(valor);
    }

    function _onKey(e) {
      if (e.key === 'Escape') {
        e.stopPropagation();
        _cerrar(false);
      } else if (e.key === 'Enter' && !e.target.matches('[data-role="cancelar"]')) {
        e.preventDefault();
        if (_puedeConfirmar()) _cerrar(true);
      }
    }

    overlay.addEventListener('click', e => {
      const target = e.target.closest('[data-role]');
      if (target?.dataset.role === 'confirmar') { if (_puedeConfirmar()) _cerrar(true); }
      else if (target?.dataset.role === 'cancelar') _cerrar(false);
      else if (target?.dataset.role === 'aviso') _cerrar('aviso');
      // Click en backdrop (fuera del panel) cancela.
      else if (e.target === overlay) _cerrar(false);
    });

    document.addEventListener('keydown', _onKey);
  });
}

