/**
 * barra-en-hoja.js - la barra de abajo, con su +, dentro del detalle de una
 * deuda (ADR 293). La hoja tapa la barra de la app y deja el fondo sin toques,
 * así que aquí va una copia: sus enlaces cierran la hoja y tocan los de verdad.
 * El + es el de su sección: lo que se ve se paga desde la misma hoja (ADR 298).
 * El detalle de un pago fijo ya no la lleva: tapaba sus botones (ADR 315 D6).
 *
 * La copia existe solo mientras la hoja está abierta: en la app hay un solo
 * botón de Registrar.
 */

import { EventBus } from '../core/state.js';
import { cerrarModal, registrarAlAbrir } from './modales.js';

/** Las hojas que la llevan. */
const HOJAS = new Set(['modal-deuda']);

const _deLaApp = () => document.querySelector('#sidebar .nav-group');

function _poner(overlay) {
  const original = _deLaApp();
  if (!original || overlay.querySelector('.sidebar--hoja')) return;
  const barra = document.createElement('nav');
  barra.className = 'sidebar sidebar--hoja';
  barra.setAttribute('aria-label', 'Secciones');
  const grupo = original.cloneNode(true);
  grupo.removeAttribute('role');
  for (const el of grupo.querySelectorAll('[id], [aria-labelledby]')) { el.removeAttribute('id'); el.removeAttribute('aria-labelledby'); }
  const fila = document.createElement('div');
  fila.className = 'sidebar__nav';
  fila.append(grupo);
  barra.append(fila);
  barra.addEventListener('click', (e) => {
    const enlace = e.target.closest('a.nav-item');
    if (!enlace) return;
    e.preventDefault();
    e.stopPropagation();
    cerrarModal(overlay);
    original.querySelector(`a.nav-item[href="${enlace.getAttribute('href')}"]`)?.click();
  });
  overlay.querySelector('.modal').append(barra);
}

/** Se llama una vez al arrancar. @param {() => boolean} enTelefono */
export function initBarraEnHojas(enTelefono) {
  registrarAlAbrir((overlay) => { if (HOJAS.has(overlay.id) && enTelefono()) _poner(overlay); });
  EventBus.on('modal:cambio', () => {
    for (const barra of document.querySelectorAll('.modal-overlay:not([data-open]) .sidebar--hoja')) barra.remove();
  });
}
