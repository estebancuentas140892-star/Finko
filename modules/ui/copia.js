/**
 * copia.js - la hoja "Guardar una copia" (Ubicarse, ADR 273 D5). Se abre desde
 * Más y desde el buscador; el archivo lo crea Ajustes (`config/index.js`), que
 * también la ofrece.
 */

import { icon } from '../infra/icons.js';
import { navigate } from '../infra/router.js';
import { guardarCopia } from '../dominio/config/index.js';
import { registrarAccion } from './actions.js';
import { abrirModal, cerrarModal } from './modales.js';
import { renderMas } from './menu-mas.js';

const _hoja = () => document.getElementById('modal-copia');

/** El aviso verde de Más. Se va al salir de la pantalla. */
function _avisar() {
  renderMas();
  const aviso = document.getElementById('mas-aviso');
  if (!aviso) return;
  aviso.innerHTML = `
      <div class="mas-aviso"><span class="mas-aviso__icono">${icon('check')}</span><p><b>Copia creada</b>Guárdala fuera de este celular.</p></div>`;
}

function _pintarFallo(fallo) {
  const error = document.getElementById('copia-error');
  const boton = document.getElementById('copia-crear');
  if (error) {
    error.innerHTML = fallo ? `
          <div class="pu-fallo">${icon('alert')}<p><b>No se creó la copia</b>Puede que a tu celular le falte espacio. Libera un poco e intenta otra vez. Tus datos siguen aquí.</p></div>` : '';
  }
  if (boton) boton.textContent = fallo ? 'Intentar otra vez' : 'Crear la copia';
}

function _abrir() {
  const hoja = _hoja();
  if (!hoja) return;
  _pintarFallo(false);
  abrirModal(hoja);
}

async function _crear(boton) {
  if (boton.disabled) return;
  boton.disabled = true;
  const como = await guardarCopia();
  boton.disabled = false;
  if (como === 'cancelada') return;
  _pintarFallo(como === 'fallo');
  if (como === 'fallo') return;
  cerrarModal(_hoja());
  if (location.hash === '#mas') { _avisar(); return; }
  window.addEventListener('hashchange', () => setTimeout(_avisar, 0), { once: true });
  navigate('mas');
}

/** Se llama una sola vez desde bootstrap.js. */
export function initCopia() {
  registrarAccion('copia-abrir', _abrir);
  registrarAccion('copia-crear', _crear);
}
