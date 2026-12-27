/**
 * onboarding-nino.js - el camino del niño en la primera visita (APR.6a,
 * [ADR 100](../../docs/DECISIONS/100-el-nino-empieza-solo.md) y
 * [ADR 271](../../docs/DECISIONS/271-primer-uso-nombre-y-donde-esta-tu-dinero.md) D6).
 *
 * En la primera pantalla (onboarding.js) quien lo cuida escribe el nombre y
 * acepta los documentos. Aquí sigue el niño, en su voz (ADR 093 D6): cuántos
 * años tiene (7 a 12) y su dibujo, del catálogo de Familia y sin fotos.
 *
 * Ni PIN, ni correo, ni cuenta. El teléfono queda como teléfono propio del
 * niño (`S.config.dispositivoNino`, el modo de NUBE.3): entra directo a su
 * perfil y no ofrece "Cambiar de perfil". Todo se queda en el teléfono.
 *
 * Vive dentro del mismo overlay del onboarding (`#onboarding`): onboarding.js
 * le pasa sus formularios.
 */

import { S } from '../core/state.js';
import { save } from '../core/storage.js';
import { cerrarModal } from './modales.js';
import { announce } from '../infra/a11y.js';
import { esc, hoy } from '../infra/utils.js';
import { icon } from '../infra/icons.js';
import { DIBUJOS, htmlDibujo, htmlTino } from '../infra/ilustraciones.js';
import { crearNino, entrarComo, EDAD_MIN, EDAD_MAX } from '../infra/perfiles.js';
import { mostrarErroresForm } from '../infra/form-errors.js';
import { registrarAvisoNino } from './aceptacion-legal.js';

/** Cómo nombra el perfil a su adulto cuando nadie lo nombró (ADR 100 D4). */
export const TE_NOMBRA_SIN_TUTOR = 'Tu familia';

/** Lo que se va eligiendo, en memoria hasta terminar. */
let _datos = { nombre: '', edad: null, dibujo: '' };

// ── PURAS ────────────────────────────────────────────────────────

/**
 * Valida lo que el niño eligió, con su voz. Pura.
 *
 * @param {{ edad?: unknown, dibujo?: unknown }} d
 * @returns {string[]}
 */
export function validarNino(d) {
  const errores = [];
  const edad = Number(d.edad);
  if (!Number.isInteger(edad) || edad < EDAD_MIN || edad > EDAD_MAX) errores.push('Elige cuántos años tienes.');
  if (!DIBUJOS.some(x => x.id === d.dibujo)) errores.push('Elige tu dibujo.');
  return errores;
}

/**
 * Lo que cambia en el estado cuando el niño termina: su perfil, el teléfono
 * como suyo y el aviso legal del niño. Pura: devuelve las piezas, no toca S.
 *
 * @param {{ nombre: string, edad: number, dibujo: string }} d
 * @param {string} hoyISO
 * @param {string} id
 */
export function perfilNinoSolo(d, hoyISO, id) {
  return crearNino({ nombre: d.nombre, edad: d.edad, dibujo: d.dibujo, teNombra: TE_NOMBRA_SIN_TUTOR }, hoyISO, id);
}

/** Su edad y su dibujo (ADR 093 D8). */
export function htmlNino(d = _datos) {
  const edades = [];
  for (let e = EDAD_MIN; e <= EDAD_MAX; e++) {
    edades.push(`
          <label class="onboarding-edad"><input class="sr-only" type="radio" name="edad" value="${e}"${Number(d.edad) === e ? ' checked' : ''} /><span>${e}</span></label>`);
  }
  const dibujos = DIBUJOS.map((x, i) => `
          <label class="familia-dibujo kdibujo kdibujo--propio" style="--d: var(--fk-dom-${x.dominio})"><input class="sr-only" type="radio" name="dibujo" value="${x.id}"${(d.dibujo ? d.dibujo === x.id : i === 0) ? ' checked' : ''} />${htmlDibujo(x.id, { tamano: 48 })}<span class="sr-only">${esc(x.nombre)}</span></label>`).join('');
  return `
    <form class="kform kprimera" id="form-onboarding-nino" novalidate>
      <div class="kprimera__arriba">
        <button type="button" class="knino-cambiar kprimera__volver onboarding__volver" data-action="onboarding-volver">${icon('arrow-left')}<span>Volver</span></button>
      </div>
      <div class="knino-fila knino-tino kprimera__tino">
        ${htmlTino('saluda', { tamano: 96 })}
        <h2 class="bubble kprimera__globo" id="onboarding-nino-titulo" tabindex="-1">¡Hola, ${esc(d.nombre)}! Soy Tino.</h2>
      </div>
      <fieldset class="kfield onboarding-edades">
        <legend class="kfield__etiqueta">¿Cuántos años tienes?</legend>
        <div class="kedades">${edades.join('')}
        </div>
        <button type="button" class="kprimera__enlace" data-action="onboarding-adulto">Tengo 13 años o más</button>
      </fieldset>
      <fieldset class="kfield">
        <legend class="kfield__etiqueta">Elige tu dibujo</legend>
        <div class="kdibujos">${dibujos}
        </div>
      </fieldset>
      <div class="kprimera__pie">
        <button type="submit" class="kbtn kbtn--block">Empezar</button>
      </div>
    </form>`;
}

// ── DOM ──────────────────────────────────────────────────────────

/**
 * Sigue el camino del niño, con el nombre que ya escribió quien lo cuida.
 * @param {string} nombre
 */
export function empezarCaminoNino(nombre) {
  _datos = { ..._datos, nombre };
  const overlay = document.getElementById('onboarding');
  const body = overlay?.querySelector('#onboarding-body');
  if (!body) return;
  // Va con su piel (ADR 124 D9).
  overlay.classList.remove('primer-uso');
  delete document.documentElement.dataset.primerUso;
  overlay.classList.add('kid-piel');
  body.innerHTML = htmlNino();
  body.querySelector('#onboarding-nino-titulo')?.focus({ preventScroll: true });
}

function _terminar() {
  const perfil = perfilNinoSolo(_datos, hoy(), `n-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`);
  S.perfiles = [...(Array.isArray(S.perfiles) ? S.perfiles : []), perfil];
  if (!S.config || typeof S.config !== 'object') S.config = {};
  S.config.dispositivoNino = perfil.id;
  S.config.primerUsoISO = hoy();
  registrarAvisoNino();
  S.onboarded = true;
  save();

  // Como al arrancar un teléfono del niño (quien-usa.js): su piel, sin
  // "Cambiar de perfil". No se avisa `onboarding:completado`: lo escuchan
  // piezas del adulto (logros, instalar).
  const overlay = document.getElementById('onboarding');
  if (overlay) cerrarModal(overlay);
  overlay?.removeAttribute('data-bloqueante');
  overlay?.removeAttribute('data-atras');
  document.body.classList.add('kid-propio');
  entrarComo(perfil.id);
  announce(`¡Hola, ${perfil.nombre}! Ya puedes empezar.`);
}

/**
 * Atiende el formulario del niño.
 * @param {HTMLFormElement} form
 */
export function manejarFormNino(form) {
  if (form.id !== 'form-onboarding-nino') return;
  const datos = new FormData(form);
  _datos.edad = datos.get('edad') === null ? null : Number(datos.get('edad'));
  _datos.dibujo = String(datos.get('dibujo') ?? '');
  const errores = validarNino(_datos);
  if (errores.length) mostrarErroresForm(form, errores, 'Falta un dato:');
  else _terminar();
}
