/**
 * hoja-perfil.js - la hoja "Tu perfil" que abre el avatar de Inicio en móvil
 * (MV2.15c, [ADR 099](../../docs/DECISIONS/099-inicio-movil-hoy-en-una-lista.md) D6 y D7).
 *
 * El avatar dejó de ser una teja decorativa: es la puerta a tu perfil,
 * Familia, la copia en la nube y Ajustes. El engranaje que vivía al lado del
 * saludo salió del encabezado; Ajustes queda aquí y en "Más".
 *
 * No hay pantalla nueva ni lógica nueva:
 * - Cada fila lleva a su bloque de Ajustes, que ya existe.
 * - "Comparte Finko" (ADR 226 D4) abre la hoja de compartir del sistema o,
 *   sin ella, lleva a su bloque de Ajustes.
 * - El tema se escoge aquí y se ve de una vez, sin cerrar la hoja (ADR 370).
 *   Es su único lugar en el teléfono.
 * - El nivel también, en el mismo toque: toda la app se repinta detrás de la
 *   hoja, que sigue abierta (ADR 384). En el computador vive en Ajustes.
 * - "Pasarle el teléfono a {nombre}" usa el cambio de perfil de siempre
 *   (`entrarComo`, ADR 093 D1): de adulto a niño es libre, y volver pide el
 *   PIN en "¿Quién usa Finko?". Nada del adulto entra a la app del niño.
 *
 * Solo existe bajo 1024px: el botón que la abre no se ve en escritorio.
 */

import { S } from '../core/state.js';
import { esc } from '../infra/utils.js';
import { icon, iconoCategoria } from '../infra/icons.js';
import { inicialesDe, renderAll } from '../infra/render.js';
import { announce } from '../infra/a11y.js';
import { NIVELES, nivelActual, datosNivel, elegirNivel } from '../infra/nivel.js';
import { navigate } from '../infra/router.js';
import { ninos, entrarComo } from '../infra/perfiles.js';
import { leerSesion, leerToken, estadoSync, haceCuanto } from '../infra/nube.js';
import { registrarAccion } from './actions.js';
import { abrirModal, cerrarModal } from './modales.js';
import { compartirFinko } from './compartir-finko.js';
import { temaElegido, elegirTema } from './shell.js';

/** El bloque de Ajustes al que lleva cada fila: su título es el ancla. */
const TITULO_BLOQUE = {
  perfil:    'config-perfil-title',
  familia:   'config-familia-title',
  nube:      'config-nube-title',
};

/** Las tres formas de ver Finko (ADR 370). */
const TEMAS = [
  { tema: 'light', nombre: 'Claro', icono: 'sun' },
  { tema: 'dark', nombre: 'Oscuro', icono: 'moon' },
  { tema: 'auto', nombre: 'Como el celular', icono: 'celular' },
];

// ── PURAS ────────────────────────────────────────────────────────

/**
 * Lo que dice la fila de Familia: quién está, o la invitación a agregar.
 *
 * @param {Array<{nombre: string, edad: number}>} hijos
 * @returns {string}
 */
export function textoFamilia(hijos) {
  if (hijos.length === 0) return 'Agrega a tus hijos';
  if (hijos.length === 1) return `${hijos[0].nombre}, ${hijos[0].edad} años`;
  if (hijos.length === 2) return `${hijos[0].nombre} y ${hijos[1].nombre}`;
  return `${hijos.length} niños`;
}

/**
 * ADR 121 D2: lo que dice la fila "Copia en la nube". Sin cuenta, la
 * invitación; con cuenta, el estado de la sincronización, y sin un estado que
 * decir, el correo.
 *
 * @param {{ correo: string, nube?: { enLinea: boolean, pendiente: boolean, ultimaSubida: string } | null }} d
 * @param {Date} [ahora]
 * @returns {string}
 */
export function textoNube(d, ahora = new Date()) {
  if (!d.correo) return 'Úsala también en otro teléfono';
  const n = d.nube;
  if (n && !n.enLinea) return 'Sin conexión · tus cambios quedan en este teléfono y se envían al volver';
  if (n?.pendiente) return 'Hay cambios por subir: se suben solos en un momento';
  if (n?.ultimaSubida) return `En la nube ${haceCuanto(n.ultimaSubida, ahora)}`;
  return d.correo;
}

/**
 * Lo que la hoja necesita, leído del estado. Sin DOM.
 *
 * @param {typeof S} [state=S]
 * @param {{ access_token?: string } | null} [sesion=leerSesion()]
 */
export function datosHojaPerfil(state = S, sesion = leerSesion()) {
  const nombre = typeof state.perfil?.nombre === 'string' ? state.perfil.nombre.trim() : '';
  const correo = sesion?.access_token ? (leerToken(sesion.access_token).email ?? '') : '';
  const nube = correo
    ? { ...estadoSync(), enLinea: typeof navigator === 'undefined' || navigator.onLine !== false }
    : null;
  return {
    nombre,
    hijos: ninos(state).map(p => ({ id: p.id, nombre: p.nombre, edad: p.edad })),
    correo,
    nube,
    nivel: nivelActual(state.config),
    tema: temaElegido(),
  };
}

/** Una fila de la lista: teja, qué es, para qué, y la flecha de seguir. */
function _fila({ icono, dom, titulo, sub, datos }) {
  return `
        <button type="button" class="hoja-perfil__fila" ${datos}>
          <span class="hoja-perfil__teja hoja-perfil__teja--${dom}" aria-hidden="true">${icono}</span>
          <span class="hoja-perfil__textos">
            <span class="hoja-perfil__t">${esc(titulo)}</span>
            <span class="hoja-perfil__s">${esc(sub)}</span>
          </span>
          ${icon('chevron-right', 'icon icon--sm hoja-perfil__seguir')}
        </button>`;
}

/** Una barra más por nivel: 1, 2 o 3 encendidas. */
const _barras = (n) => `<svg class="nivel-barras" viewBox="0 0 24 24" aria-hidden="true">${[[3, 14, 6], [9.5, 9, 11], [16, 4, 16]]
  .map(([x, y, h], i) => `<rect x="${x}" y="${y}" width="4.5" height="${h}" rx="1.5"${i < n ? '' : ' class="nivel-barras__off"'}/>`).join('')}</svg>`;

/** Los tres niveles, en las mismas teclas del tema, y qué trae el escogido (ADR 384). */
function _htmlNivel(nivel) {
  const teclas = NIVELES.map((n, i) => `
        <button type="button" class="tema-tecla" data-action="nivel-elegir" data-nivel="${n.id}" aria-pressed="${n.id === nivel}">
          ${_barras(i + 1)}<span>${n.nombre}</span>
        </button>`).join('');
  return `
    <div class="hoja-perfil__tema hoja-perfil__nivel" role="group" aria-labelledby="perfil-nivel-titulo">
      <h3 class="hoja-perfil__t" id="perfil-nivel-titulo">Tu nivel</h3>
      <div class="tema-teclas">${teclas}
      </div>
      <p class="hoja-perfil__frase" id="perfil-nivel-frase">${esc(datosNivel(nivel).corta)}</p>
    </div>`;
}

/** Tres teclas que encajan; la escogida queda apretada. */
function _htmlTema(tema) {
  const teclas = TEMAS.map(t => `
        <button type="button" class="tema-tecla" data-action="tema-elegir" data-tema="${t.tema}" aria-pressed="${t.tema === tema}">
          ${icon(t.icono)}<span>${t.nombre}</span>
        </button>`).join('');
  return `
    <div class="hoja-perfil__tema" role="group" aria-labelledby="perfil-tema-titulo">
      <h3 class="hoja-perfil__t" id="perfil-tema-titulo">Cómo se ve Finko</h3>
      <div class="tema-teclas">${teclas}
      </div>
    </div>`;
}

/**
 * HTML de la hoja. Puro respecto al estado.
 *
 * @param {ReturnType<typeof datosHojaPerfil>} d
 * @returns {string}
 */
export function htmlHojaPerfil(d) {
  const titulo = d.nombre || 'Tu perfil';
  const pasar = d.hijos.map(h => `
        <button type="button" class="hoja-perfil__pasar" data-action="perfil-pasar" data-id="${esc(h.id)}">
          <span class="hoja-perfil__teja hoja-perfil__teja--metas" aria-hidden="true">${icon('transferencia')}</span>
          <span class="hoja-perfil__textos">
            <span class="hoja-perfil__t">Pasarle el teléfono a ${esc(h.nombre)}</span>
            <span class="hoja-perfil__s">Abre su app. Para volver, se pide tu PIN</span>
          </span>
          ${icon('chevron-right', 'icon icon--sm hoja-perfil__seguir')}
        </button>`).join('');

  const filas = [
    _fila({ icono: icon('edit'), dom: 'tesoreria', titulo: 'Tu nombre y tu perfil', sub: 'Cómo te saluda Finko',
      datos: 'data-action="perfil-ir" data-bloque="perfil"' }),
    _fila({ icono: icon('personales'), dom: 'personales', titulo: 'Familia', sub: textoFamilia(d.hijos),
      datos: 'data-action="perfil-ir" data-bloque="familia"' }),
    _fila({ icono: iconoCategoria('c-escudo'), dom: 'ahorro', titulo: 'Copia en la nube',
      sub: textoNube(d),
      datos: 'data-action="perfil-ir" data-bloque="nube"' }),
    _fila({ icono: icon('compartir'), dom: 'metas', titulo: 'Comparte Finko', sub: 'Recomiéndala a alguien',
      datos: 'data-action="perfil-compartir"' }),
    _fila({ icono: icon('ajustes'), dom: 'analisis', titulo: 'Ajustes', sub: 'PIN, avisos, respaldo y la app',
      datos: 'data-action="perfil-ir" data-bloque=""' }),
  ].join('');

  return `
    <div class="hoja-perfil__cabeza">
      <span class="hoja-perfil__avatar" aria-hidden="true">${d.nombre ? esc(inicialesDe(d.nombre)) : icon('personales')}</span>
      <div class="hoja-perfil__textos">
        <h2 class="hoja-perfil__titulo" id="perfil-hoja-titulo">${esc(titulo)}</h2>
        <p class="hoja-perfil__s">Tu perfil en este teléfono</p>
      </div>
    </div>
    ${_htmlNivel(d.nivel)}
    ${_htmlTema(d.tema)}
    ${pasar}
    <div class="hoja-perfil__lista">${filas}
    </div>`;
}

// ── DOM ──────────────────────────────────────────────────────────

function _abrir() {
  const hoja = document.getElementById('modal-perfil');
  const cuerpo = document.getElementById('perfil-hoja-body');
  if (!hoja || !cuerpo) return;
  cuerpo.innerHTML = htmlHojaPerfil(datosHojaPerfil());
  abrirModal(hoja);
}

function _cerrarHoja(el) {
  const overlay = el.closest('.modal-overlay');
  if (overlay) cerrarModal(overlay);
}

/**
 * Baja hasta el bloque de Ajustes y le pasa el foco a su título. Corre en un
 * `hashchange` puesto al tocar la fila, o sea detrás del router y de
 * volver.js, que dejan la sección nueva arriba (ADR 098 D2).
 */
function _irABloque(bloque) {
  const id = TITULO_BLOQUE[bloque];
  if (!id) return;
  requestAnimationFrame(() => {
    const titulo = document.getElementById(id);
    if (!titulo) return;
    // ADR 112 D5: bajo 1024px el bloque es una fila de Ajustes; se abre y el
    // foco va a su botón, que ya es enfocable.
    const fila = titulo.querySelector('.config-fila__boton');
    if (fila?.getAttribute('aria-expanded') === 'false') fila.click();
    (titulo.closest('.config-section') ?? titulo).scrollIntoView({ block: 'start', behavior: 'instant' });
    if (!fila) titulo.setAttribute('tabindex', '-1');
    (fila ?? titulo).focus({ preventScroll: true });
  });
}

/**
 * Cambia el nivel sin cerrar la hoja: se corrige en su sitio, para no perder
 * el foco ni lo que ya se había deslizado.
 */
function _elegirNivel(el) {
  const nivel = el.dataset.nivel ?? '';
  if (!elegirNivel(nivel)) return;
  renderAll();
  const { nombre, corta } = datosNivel(nivel);
  document.querySelectorAll('#modal-perfil [data-nivel]').forEach(t => t.setAttribute('aria-pressed', String(t.dataset.nivel === nivel)));
  const frase = document.getElementById('perfil-nivel-frase');
  if (frase) frase.textContent = corta;
  announce(`Ahora ves Finko en nivel ${nombre}. ${corta}`);
}

/** Se llama una vez desde bootstrap.js. */
export function initHojaPerfil() {
  registrarAccion('perfil-abrir', _abrir);

  registrarAccion('nivel-elegir', _elegirNivel);

  registrarAccion('tema-elegir', (el) => elegirTema(el.dataset.tema));

  registrarAccion('perfil-ir', (el) => {
    _cerrarHoja(el);
    const bloque = el.dataset.bloque ?? '';
    if (bloque) window.addEventListener('hashchange', () => _irABloque(bloque), { once: true });
    navigate('config');
  });

  // ADR 226 D4 y ADR 265: un toque. Sin la hoja del sistema, copia el enlace.
  registrarAccion('perfil-compartir', (el) => {
    _cerrarHoja(el);
    compartirFinko();
  });

  // De adulto a niño es libre (ADR 093 D1); volver pide el PIN.
  registrarAccion('perfil-pasar', (el) => {
    _cerrarHoja(el);
    entrarComo(el.dataset.id ?? null);
  });
}
