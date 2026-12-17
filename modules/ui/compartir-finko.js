/**
 * compartir-finko.js - "Comparte Finko": recomendar la app a alguien
 * (Etapa 1, [ADR 226](../../docs/DECISIONS/226-proteger-y-arrancar-bien.md) D4).
 *
 * Qué hace:
 * 1. Con la Web Share API (Android, iPhone, Chrome de escritorio), "Compartir"
 *    abre la hoja del sistema: WhatsApp, Telegram, correo y lo demás que la
 *    persona tenga instalado, en un toque.
 * 2. Sin ella (Firefox de escritorio, navegadores viejos), los mismos
 *    destinos quedan a la vista como enlaces: WhatsApp, Telegram, correo y
 *    "Copiar enlace".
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
import { esc } from '../infra/utils.js';
import { registrarAccion } from './actions.js';
import { mostrarToast } from './toast.js';

/** La frase que acompaña el enlace. Sin datos de la persona. */
export const TEXTO_COMPARTIR =
  'Te recomiendo Finko: una app gratis para organizar tu dinero, tus gastos y tus deudas. No necesitas crear una cuenta.';

/** Asunto del correo. */
const ASUNTO_CORREO = 'Te recomiendo Finko';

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
 * Los enlaces de cada destino, para cuando no hay hoja del sistema.
 *
 * @param {string} texto
 * @param {string} url
 * @returns {{ whatsapp: string, telegram: string, correo: string }}
 */
export function enlacesCompartir(texto, url) {
  const juntos = encodeURIComponent(`${texto} ${url}`);
  return {
    whatsapp: `https://wa.me/?text=${juntos}`,
    telegram: `https://t.me/share/url?url=${encodeURIComponent(url)}&text=${encodeURIComponent(texto)}`,
    correo: `mailto:?subject=${encodeURIComponent(ASUNTO_CORREO)}&body=${juntos}`,
  };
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
 *
 * @param {{ puede: boolean, url: string }} d
 * @returns {string}
 */
export function htmlCompartirFinko({ puede, url }) {
  const e = enlacesCompartir(TEXTO_COMPARTIR, url);
  const destino = (href, texto) => `
        <a class="btn btn-secondary compartir-finko__destino" href="${esc(href)}" target="_blank" rel="noopener noreferrer">${texto}</a>`;
  return `
    <section class="config-section" aria-labelledby="config-compartir-title">
      <h2 class="config-section__title" id="config-compartir-title">Comparte Finko</h2>
      <div class="compartir-finko__tino">
        ${htmlTinoSol('compartir', { tamano: 88 })}
        <p class="compartir-finko__txt">¿Conoces a alguien a quien le sirva? Mándale el enlace. Solo se comparte la app: nada de tus datos.</p>
      </div>
      ${puede ? `<button type="button" class="btn btn-primary compartir-finko__principal" data-action="compartir-finko">
        ${icon('compartir', 'icon icon--sm')}<span>Compartir</span>
      </button>` : ''}
      <div class="compartir-finko__destinos" role="group" aria-label="${puede ? 'Otras formas de compartir' : 'Compartir por'}">
        ${destino(e.whatsapp, 'WhatsApp')}
        ${destino(e.telegram, 'Telegram')}
        ${destino(e.correo, 'Correo')}
        <button type="button" class="btn btn-secondary compartir-finko__destino" data-action="copiar-enlace-finko">Copiar enlace</button>
      </div>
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
  registrarAccion('copiar-enlace-finko', () => { _copiarEnlace(); });
}
