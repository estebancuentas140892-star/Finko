/**
 * compartir-finko.js - "Comparte Finko": recomendar la app a alguien
 * (Etapa 1, [ADR 226](../../docs/DECISIONS/226-proteger-y-arrancar-bien.md) D4).
 *
 * Qué hace (ADR 265): un solo botón, "Compartir". Abre la hoja del sistema
 * (Android, iPhone, Chrome de escritorio) y la persona elige dónde: WhatsApp,
 * Telegram, correo o lo que tenga instalado. Sin esa hoja (Firefox de
 * escritorio, navegadores viejos), copia el enlace y lo dice.
 *
 * Lo que se comparte es el enlace de la app y una frase fija. Nunca un dato
 * de la persona: ni su nombre, ni cifras, ni nada de `S`. El enlace sale del
 * origen donde corre Finko, así que un cambio de dominio no toca este código.
 *
 * Lo usan Ajustes (Información) y la hoja "Tu perfil" del avatar.
 */

import { icon } from '../infra/icons.js';
import { htmlTinoSol } from '../infra/ilustraciones.js';
import { copiarTexto } from '../infra/portapapeles.js';
import { registrarAccion } from './actions.js';
import { mostrarToast } from './toast.js';

/** La frase que acompaña el enlace. Sin datos de la persona. */
export const TEXTO_COMPARTIR =
  'Te recomiendo Finko: una app gratis para organizar tu dinero, tus gastos y tus deudas. No necesitas crear una cuenta.';

// ── PURAS ────────────────────────────────────────────────────────

/**
 * El enlace de la app: la raíz del origen donde corre Finko.
 *
 * @param {string} origen `location.origin`.
 * @returns {string}
 */
export function enlaceFinko(origen) {
  return `${String(origen ?? '').replace(/\/+$/, '')}/`;
}

/**
 * Si el navegador tiene la hoja de compartir del sistema.
 *
 * @param {Navigator|undefined} nav
 * @returns {boolean}
 */
export function puedeCompartir(nav = globalThis.navigator) {
  return typeof nav?.share === 'function';
}

/**
 * El bloque "Comparte Finko" de Ajustes. Abre con su `<h2>` y cierra con
 * `</section>`, como todo bloque de Ajustes, así en móvil es una fila más.
 * ADR 265: solo el botón; dónde compartir lo elige la persona.
 *
 * @returns {string}
 */
export function htmlCompartirFinko() {
  return `
    <section class="config-section" aria-labelledby="config-compartir-title">
      <h2 class="config-section__title" id="config-compartir-title">Comparte Finko</h2>
      <div class="compartir-finko__tino">
        ${htmlTinoSol('compartir', { tamano: 112 })}
        <p class="compartir-finko__txt">¿Conoces a alguien a quien le sirva? Mándale el enlace. Solo se comparte la app: nada de tus datos.</p>
      </div>
      <button type="button" class="btn btn-primary compartir-finko__principal" data-action="compartir-finko">
        ${icon('compartir', 'icon icon--sm')}<span>Compartir</span>
      </button>
    </section>`;
}

// ── DOM ──────────────────────────────────────────────────────────

/** Copia el enlace y lo dice; si no se pudo, lo deja a la vista. */
async function _copiarEnlace() {
  const url = enlaceFinko(location.origin);
  if (await copiarTexto(url)) {
    mostrarToast({ titulo: 'Copiaste el enlace de Finko', detalle: 'Pégalo en el chat o el correo que quieras.' });
    return;
  }
  mostrarToast({ titulo: 'No se pudo copiar', detalle: `Aquí está el enlace: ${url}`, tono: 'alerta' });
}

/**
 * Abre la hoja de compartir del sistema. Debe correr dentro del toque: el
 * navegador solo la abre así. Si la persona la cierra, no pasa nada; si el
 * navegador falla, se copia el enlace.
 *
 * @returns {Promise<void>}
 */
export async function compartirFinko() {
  const url = enlaceFinko(location.origin);
  if (!puedeCompartir()) {
    await _copiarEnlace();
    return;
  }
  try {
    await navigator.share({ title: 'Finko', text: TEXTO_COMPARTIR, url });
  } catch (err) {
    if (err?.name === 'AbortError') return;
    await _copiarEnlace();
  }
}

/** Se llama una vez desde bootstrap.js. */
export function initCompartirFinko() {
  registrarAccion('compartir-finko', () => { compartirFinko(); });
}
