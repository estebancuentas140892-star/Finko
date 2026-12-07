/**
 * teclado-letras.js - el teclado de letras de Finko (GUI.3, ADR 219 D4 y D5).
 *
 * Un QWERTY en español dentro de la bandeja, solo para los nombres que el
 * flujo abre solo ("¿A quién le debes?", "¿Cuál entidad?", "¿A quién le
 * prestaste?"). Mide lo mismo que el de números (232 px desde 760 de alto),
 * escribe en el mismo campo con `inputmode="none"` y despacha `input`, como
 * si se hubiera tecleado; el teclado del teléfono queda a un toque y la
 * elección se recuerda en `S.config.tecladoTelefono`, la misma del de
 * números.
 *
 * - Cuatro filas en una rejilla de 20 medias columnas: 10 letras con la ñ en
 *   su lugar; mayúscula, 7 letras y borrar; "123", tilde, espacio, punto y la
 *   acción (el mismo botón de seguir del motor, `ubicarAccion`).
 * - Mayúscula automática según el propósito del campo (`data-texto`): un
 *   nombre, en cada palabra; una nota, al empezar una frase. Un toque en
 *   mayúscula, la próxima letra; dos toques seguidos, todas.
 * - La tilde tiene su tecla (la próxima vocal sale con tilde) y mantener una
 *   vocal ofrece sus variantes: sin gestos obligatorios.
 * - "123" trae números y signos (con ¿ y ¡); "#+=", lo poco común; "ABC"
 *   vuelve a las letras.
 * - Tocar una tecla no le quita el foco al campo: el lector lee lo escrito y
 *   un teclado físico sigue escribiendo.
 * - GUI.4 (ADR 219 D6): encima, hasta tres sugerencias de Finko con lo que ya
 *   está en el dispositivo (`infra/sugerencias-nombres.js`). Las fuentes las
 *   deja el dominio en el contenedor del campo (`data-sugiere`). Tocar una
 *   completa el texto; si es una opción de la lista, la elige y sigue.
 *
 * Funciones puras (probadas en `teclado-letras.test.js`): `aplicarTecla`,
 * `mayusculaSugerida`, `siguienteMayus`. El montaje: `htmlTecladoLetras` y
 * `montarTecladoLetras`.
 */

import { S } from '../core/state.js';
import { save } from '../core/storage.js';
import { marcarCambios } from './hojas.js';
import { recogerBandeja, vigilarBandeja } from './teclado-finko.js';
import { sugerirAlEscribir, leerSugerencias } from '../infra/sugerencias-nombres.js';
import { resolverMarca, tejaMarca } from '../infra/marcas.js';
import { esc } from '../infra/utils.js';

const MQ_MOVIL = '(max-width: 1023.98px)';
const _esMovil = () => window.matchMedia?.(MQ_MOVIL).matches === true;

/** Dos toques en mayúscula, dentro de este tiempo, la dejan fija. */
export const DOBLE_TOQUE_MS = 400;
/** Lo que hay que mantener una vocal para ver sus variantes. */
export const MANTENER_MS = 450;

/** Las tres capas: sus tres primeras filas. La cuarta es de todas. */
export const CAPAS = Object.freeze({
  letras: Object.freeze([
    ...'qwertyuiop', ...'asdfghjklñ', 'mayus', ...'zxcvbnm', 'borrar',
  ]),
  numeros: Object.freeze([
    ...'1234567890', '-', '/', ':', ';', '(', ')', '$', '&', '@', '"',
    'signos', '.', ',', '?', '!', "'", '¿', '¡', 'borrar',
  ]),
  signos: Object.freeze([
    '[', ']', '{', '}', '#', '%', '^', '*', '+', '=',
    '_', '\\', '|', '~', '<', '>', '€', '£', '¥', '•',
    'numeros', '.', ',', '?', '!', "'", 'º', 'ª', 'borrar',
  ]),
});

/** La vocal con tilde. */
const TILDES = Object.freeze({ a: 'á', e: 'é', i: 'í', o: 'ó', u: 'ú' });
/** Lo que ofrece mantener una tecla. */
export const VARIANTES = Object.freeze({ a: ['á'], e: ['é'], i: ['í'], o: ['ó'], u: ['ú', 'ü'], n: ['ñ'] });

/** Los nombres de las teclas que no son una letra (lo que dice el lector). */
const NOMBRES = Object.freeze({
  mayus: 'Mayúscula', borrar: 'Borrar', espacio: 'Espacio', tilde: 'Tilde: la próxima vocal sale con tilde',
  numeros: 'Números y signos', signos: 'Más signos', letras: 'Letras',
  '.': 'Punto', ',': 'Coma', '?': 'Signo de cierre de pregunta', '¿': 'Signo de apertura de pregunta',
  '!': 'Signo de cierre de exclamación', '¡': 'Signo de apertura de exclamación', '-': 'Guion',
  '/': 'Barra', ':': 'Dos puntos', ';': 'Punto y coma', '(': 'Abre paréntesis', ')': 'Cierra paréntesis',
  '"': 'Comillas', "'": 'Apóstrofo', '@': 'Arroba', '&': 'Y comercial', $: 'Pesos', '#': 'Numeral',
  '%': 'Por ciento', '*': 'Asterisco', '+': 'Más', '=': 'Igual', _: 'Guion bajo', '\\': 'Barra invertida',
  '|': 'Barra vertical', '~': 'Virgulilla', '<': 'Menor que', '>': 'Mayor que', '•': 'Viñeta',
  '[': 'Abre corchete', ']': 'Cierra corchete', '{': 'Abre llave', '}': 'Cierra llave', '^': 'Circunflejo',
  '€': 'Euros', '£': 'Libras', '¥': 'Yenes', º: 'Ordinal masculino', ª: 'Ordinal femenino',
});

/** Lo que se ve en una tecla de función. */
const ROTULOS = Object.freeze({ numeros: '123', signos: '#+=', letras: 'ABC', espacio: 'espacio', tilde: '´' });

const _esLetra = (t) => /^\p{L}$/u.test(t);

/**
 * ¿La próxima letra va en mayúscula, según el propósito? Un nombre
 * (`persona`, `entidad`) la lleva al empezar cada palabra; una nota, al
 * empezar o tras ". ", "? " o "! ". Lo demás (referencias, llaves), nunca.
 * @param {string} antes Lo escrito antes del cursor.
 * @param {string} [proposito] El `data-texto` del campo.
 * @returns {boolean}
 */
export function mayusculaSugerida(antes, proposito = 'persona') {
  const v = String(antes ?? '');
  if (proposito === 'persona' || proposito === 'entidad') return v === '' || /\s$/.test(v);
  if (proposito === 'nota') return v.trim() === '' || /[.?!¿¡]\s+$/.test(v);
  return false;
}

/**
 * El estado de mayúscula tras tocar su tecla: `no` → `una`; `una` → `fija`
 * con un segundo toque seguido, o `no`; `fija` → `no`.
 * @param {'no'|'una'|'fija'} actual
 * @param {boolean} dobleToque
 * @returns {'no'|'una'|'fija'}
 */
export function siguienteMayus(actual, dobleToque) {
  if (actual === 'no') return 'una';
  if (actual === 'una') return dobleToque ? 'fija' : 'no';
  return 'no';
}

/**
 * Lo que produce una tecla sobre lo escrito. Pura: escribe en la selección
 * (`inicio` a `fin`), borra la selección o el carácter de antes, y aplica la
 * tilde pendiente y la mayúscula. Tras escribir, la mayúscula de un toque se
 * apaga y la sugerida se recalcula; la fija se queda.
 * @param {{ valor?: string, inicio?: number, fin?: number, mayus?: 'no'|'una'|'fija', tilde?: boolean, proposito?: string }} estado
 * @param {string} tecla Una letra o signo, `espacio`, `borrar` o `tilde`.
 * @returns {{ valor: string, cursor: number, mayus: 'no'|'una'|'fija', tilde: boolean }}
 */
export function aplicarTecla(estado, tecla) {
  const valor = String(estado.valor ?? '');
  const inicio = Math.max(0, Math.min(estado.inicio ?? valor.length, valor.length));
  const fin = Math.max(inicio, Math.min(estado.fin ?? inicio, valor.length));
  const mayus = estado.mayus ?? 'no';
  const tilde = Boolean(estado.tilde);
  const proposito = estado.proposito ?? 'persona';
  const tras = (nuevo, cursor, t = false) => {
    const sugerida = mayusculaSugerida(nuevo.slice(0, cursor), proposito);
    return { valor: nuevo, cursor, mayus: mayus === 'fija' ? 'fija' : (sugerida ? 'una' : 'no'), tilde: t };
  };
  if (tecla === 'tilde') return { valor, cursor: fin, mayus, tilde: !tilde };
  if (tecla === 'borrar') {
    if (inicio !== fin) return tras(valor.slice(0, inicio) + valor.slice(fin), inicio);
    if (inicio === 0) return { valor, cursor: 0, mayus, tilde: false };
    // Un carácter entero, aunque sea de dos unidades (un emoji pegado).
    const previo = Array.from(valor.slice(0, inicio)).pop() ?? '';
    const desde = inicio - previo.length;
    return tras(valor.slice(0, desde) + valor.slice(inicio), desde);
  }
  let ch = tecla === 'espacio' ? ' ' : tecla;
  if (tilde && TILDES[ch.toLowerCase()]) {
    const con = TILDES[ch.toLowerCase()];
    ch = ch === ch.toUpperCase() && _esLetra(ch) && ch !== ch.toLowerCase() ? con.toUpperCase() : con;
  }
  if (mayus !== 'no' && _esLetra(ch)) ch = ch.toLocaleUpperCase('es');
  const nuevo = valor.slice(0, inicio) + ch + valor.slice(fin);
  return tras(nuevo, inicio + ch.length);
}

/** Una tecla de la rejilla. */
function _tecla(t) {
  if (t === 'mayus') {
    return '<button type="button" class="kl__k kl__k--fn kl__k--ancha" data-l="mayus" aria-label="Mayúscula" aria-pressed="false"><svg class="icon" aria-hidden="true"><use href="#i-mayus"/></svg></button>';
  }
  if (t === 'borrar') {
    return '<button type="button" class="kl__k kl__k--fn kl__k--ancha" data-l="borrar" aria-label="Borrar"><svg class="icon" aria-hidden="true"><use href="#i-borrar"/></svg></button>';
  }
  if (t === 'numeros' || t === 'signos' || t === 'letras') {
    return `<button type="button" class="kl__k kl__k--fn kl__k--ancha kl__k--capa" data-capa-a="${t}" aria-label="${NOMBRES[t]}">${ROTULOS[t]}</button>`;
  }
  const esc = t.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const nombre = NOMBRES[t] ?? t;
  return `<button type="button" class="kl__k${_esLetra(t) ? ' kl__k--letra' : ''}" data-l="${esc}" data-ver="${esc}" aria-label="${nombre.replace(/"/g, '&quot;')}">${esc}</button>`;
}

const _iniciales = (n) => String(n ?? '').trim().split(/\s+/).filter(Boolean).slice(0, 2)
  .map(p => p.charAt(0).toLocaleUpperCase('es')).join('');

/**
 * GUI.4: un chip de sugerencia: su teja (su ícono, el logo de la entidad o
 * las iniciales), el nombre y de dónde sale ("en la lista", "ya está en Finko").
 * @param {import('../infra/sugerencias-nombres.js').FuenteNombre} s
 * @param {number} i
 * @returns {string}
 */
function _chip(s, i) {
  const marca = s.clase === 'entidad' && !s.icono ? resolverMarca(s.n) : null;
  const teja = s.icono
    ? `<span class="kl__chip-teja kl__chip-teja--icono" aria-hidden="true"><svg class="icon" aria-hidden="true"><use href="#${esc(s.icono)}"/></svg></span>`
    : marca
    ? `<span class="kl__chip-teja" aria-hidden="true">${tejaMarca(marca)}</span>`
    : `<span class="kl__chip-ini${s.clase === 'entidad' ? ' kl__chip-ini--entidad' : ''}" aria-hidden="true">${esc(_iniciales(s.n))}</span>`;
  return `<button type="button" class="kl__chip" data-sugerencia="${i}" aria-label="${esc(`${s.n}, ${s.nota}`)}">`
    + `${teja}<span class="kl__chip-n">${esc(s.n)}</span><span class="kl__chip-nota">${esc(s.nota)}</span></button>`;
}

/**
 * El teclado de letras, su fila de sugerencias (GUI.4) y la cabecera de la
 * bandeja (el ícono del teclado del teléfono y "Ocultar", ADR 218 D2).
 * La acción no va aquí: el motor pone su botón al final (`ubicarAccion`).
 * @param {{ etiqueta?: string }} [opciones]
 * @returns {string}
 */
export function htmlTecladoLetras({ etiqueta = 'Teclado de letras de Finko' } = {}) {
  const capas = Object.entries(CAPAS).map(([nombre, teclas]) =>
    `<div class="kl__capa" data-capa="${nombre}"${nombre === 'letras' ? '' : ' hidden'}>${teclas.map(_tecla).join('')}</div>`).join('');
  return `
    <div class="kl-zona" data-kl-zona>
      <div class="kl__sugiere" role="group" aria-label="Sugerencias de Finko" data-kl-sugiere aria-hidden="true"></div>
      <div class="kl" role="group" aria-label="${etiqueta}" data-sin-arrastre data-mayus="no">
        ${capas}
        <button type="button" class="kl__k kl__k--fn kl__k--ancha kl__k--capa" data-capa-a="numeros" data-kl-cambia aria-label="${NOMBRES.numeros}">123</button>
        <button type="button" class="kl__k kl__k--fn" data-l="tilde" aria-label="${NOMBRES.tilde}" aria-pressed="false">´</button>
        <button type="button" class="kl__k kl__k--espacio" data-l="espacio" aria-label="Espacio">espacio</button>
        <button type="button" class="kl__k" data-l="." data-ver="." aria-label="Punto">.</button>
      </div>
      <div class="kp__cab">
        <button type="button" class="kp__sistema kp__sistema--icono" data-kp-sistema aria-label="Usar el teclado del teléfono"><svg class="icon" aria-hidden="true"><use href="#i-teclado"/></svg></button>
        <button type="button" class="kp__ocultar" data-kp-ocultar aria-label="Ocultar el teclado"><svg class="icon" aria-hidden="true"><use href="#i-chevron-down"/></svg></button>
      </div>
    </div>`;
}

/**
 * Monta el teclado de letras de `raiz` (`[data-kl-zona]`). No tiene campo
 * propio: `conectar(campo)` lo une al de la pregunta de ahora (el motor lo
 * cambia en cada pregunta). En el teléfono el campo queda con
 * `inputmode="none"`, salvo que la persona haya elegido el del sistema.
 * @param {HTMLElement} raiz
 * @returns {{ conectar: (campo: HTMLInputElement|HTMLTextAreaElement|null) => void, refrescar: () => void }}
 */
export function montarTecladoLetras(raiz) {
  const kl = raiz.querySelector('.kl');
  const sistema = raiz.querySelector('[data-kp-sistema]');
  const cambia = kl.querySelector('[data-kl-cambia]');
  const tildeK = kl.querySelector('[data-l="tilde"]');
  const mayusK = kl.querySelector('[data-l="mayus"]');
  const sug = raiz.querySelector('[data-kl-sugiere]');
  let campo = null;
  let fuentes = [];
  let sugeridas = [];
  let desde = 0;
  let mayus = 'no';
  let tilde = false;
  let ultimoMayus = 0;
  let largo = false;
  let reloj = 0;
  const usarSistema = () => !_esMovil() || S.config?.tecladoTelefono === true;
  const proposito = () => campo?.dataset.texto || 'persona';

  const pintar = () => {
    kl.dataset.mayus = mayus;
    mayusK.setAttribute('aria-pressed', String(mayus !== 'no'));
    tildeK.setAttribute('aria-pressed', String(tilde));
    for (const k of kl.querySelectorAll('.kl__k--letra')) {
      const l = k.dataset.l;
      k.dataset.ver = mayus === 'no' ? l : l.toLocaleUpperCase('es');
    }
  };
  const capa = (nombre) => {
    for (const c of kl.querySelectorAll('[data-capa]')) c.hidden = c.dataset.capa !== nombre;
    // La primera tecla de la cuarta fila va y vuelve: "123" o "ABC".
    const a = nombre === 'letras' ? 'numeros' : 'letras';
    cambia.dataset.capaA = a;
    cambia.textContent = ROTULOS[a];
    cambia.setAttribute('aria-label', NOMBRES[a]);
  };
  const aplicarModo = () => {
    const sis = usarSistema();
    raiz.classList.toggle('kl-oculto', sis);
    if (campo) campo.inputMode = sis ? 'text' : 'none';
    sistema.setAttribute('aria-label', sis ? 'Usar el teclado de Finko' : 'Usar el teclado del teléfono');
  };
  const sugerirMayus = () => {
    if (!campo || mayus === 'fija') return;
    const fin = campo.selectionStart ?? campo.value.length;
    mayus = mayusculaSugerida(campo.value.slice(0, fin), proposito()) ? 'una' : 'no';
  };
  const cerrarVariantes = () => raiz.querySelector('.kl__var')?.remove();

  // GUI.4 (ADR 219 D6): hasta tres nombres que Finko ya conoce, encima.
  const pintarSugerencias = () => {
    ({ sugeridas, desde } = campo ? sugerirAlEscribir(campo.value, fuentes) : { sugeridas: [], desde: 0 });
    const html = sugeridas.map(_chip).join('');
    if (sug.innerHTML !== html) sug.innerHTML = html;
    sug.setAttribute('aria-hidden', String(sugeridas.length === 0));
  };
  const usarSugerencia = (s, e) => {
    if (!campo || !s) return;
    const igual = String(s.elige ?? '').indexOf('=');
    const opcion = igual > 0
      ? campo.form?.querySelector(`input[type="radio"][name="${CSS.escape(s.elige.slice(0, igual))}"][value="${CSS.escape(s.elige.slice(igual + 1))}"]`)
      : null;
    if (opcion) {
      // Una opción de la lista es elegir: marca su teja y sigue, como tocarla.
      campo.value = '';
      campo.dispatchEvent(new Event('input', { bubbles: true }));
      opcion.checked = true;
      opcion.dispatchEvent(new Event('change', { bubbles: true }));
      if (e?.isTrusted) marcarCambios(campo);
      campo.dispatchEvent(new CustomEvent('preguntas:elegido', { bubbles: true }));
      return;
    }
    // Lo demás solo completa el texto (o su última palabra) y espera "Siguiente".
    campo.value = campo.value.slice(0, desde) + s.n;
    campo.dispatchEvent(new Event('input', { bubbles: true }));
    if (e?.isTrusted) marcarCambios(campo);
    const fin = campo.value.length;
    try { campo.setSelectionRange(fin, fin); } catch { /* un campo sin selección */ }
  };

  const escribir = (tecla, e) => {
    if (!campo) return;
    const r = aplicarTecla({
      valor: campo.value,
      inicio: campo.selectionStart ?? campo.value.length,
      fin: campo.selectionEnd ?? campo.value.length,
      mayus, tilde, proposito: proposito(),
    }, tecla);
    if (r.valor !== campo.value) {
      campo.value = r.valor;
      campo.dispatchEvent(new Event('input', { bubbles: true }));
      if (e?.isTrusted) marcarCambios(campo);
    }
    try { campo.setSelectionRange(r.cursor, r.cursor); } catch { /* un campo sin selección */ }
    mayus = r.mayus;
    tilde = r.tilde;
    pintar();
  };

  // Tocar una tecla no le quita el foco al campo.
  raiz.addEventListener('pointerdown', (e) => {
    if (e.target.closest('.kl button, .kl__var button, .kl__sugiere button')) e.preventDefault();
    const k = e.target.closest('.kl__k--letra');
    clearTimeout(reloj);
    largo = false;
    if (!k || e.button > 0) return;
    const opciones = VARIANTES[k.dataset.l];
    if (!opciones) return;
    reloj = setTimeout(() => {
      largo = true;
      cerrarVariantes();
      const ver = (v) => (mayus === 'no' ? v : v.toLocaleUpperCase('es'));
      k.insertAdjacentHTML('beforeend', `<span class="kl__var" role="group" aria-label="Variantes de ${k.dataset.l}">${opciones.map(v => `<button type="button" class="kl__var-k" data-variante="${v}">${ver(v)}</button>`).join('')}</span>`);
    }, MANTENER_MS);
  });
  for (const tipo of ['pointerup', 'pointercancel', 'pointerleave']) raiz.addEventListener(tipo, () => clearTimeout(reloj));
  raiz.addEventListener('contextmenu', (e) => { if (e.target.closest('.kl')) e.preventDefault(); });

  raiz.addEventListener('click', (e) => {
    const chip = e.target.closest('[data-sugerencia]');
    if (chip) {
      usarSugerencia(sugeridas[Number(chip.dataset.sugerencia)], e);
      return;
    }
    const variante = e.target.closest('[data-variante]');
    if (variante) {
      e.stopPropagation();
      const v = variante.dataset.variante;
      cerrarVariantes();
      largo = false;
      // La variante ya trae su tilde: la tilde pendiente no se suma.
      tilde = false;
      escribir(v, e);
      return;
    }
    const k = e.target.closest('.kl__k');
    if (k) {
      if (largo) { largo = false; return; }
      cerrarVariantes();
      if (k.dataset.capaA) { capa(k.dataset.capaA); return; }
      const t = k.dataset.l;
      if (t === 'mayus') {
        const ahora = Date.now();
        mayus = siguienteMayus(mayus, ahora - ultimoMayus < DOBLE_TOQUE_MS);
        ultimoMayus = ahora;
        pintar();
        return;
      }
      escribir(t, e);
      return;
    }
    cerrarVariantes();
    if (e.target.closest('[data-kp-ocultar]')) {
      if (document.activeElement === campo) campo.blur();
      const bandeja = raiz.closest('.papel-teclado, .bandeja');
      const pregunta = bandeja?.querySelector('[data-preguntas-t]')?.textContent.trim() ?? '';
      recogerBandeja(bandeja, true, { pregunta, valor: campo?.value.trim() || 'Sin escribir' });
      return;
    }
    if (e.target.closest('[data-kp-sistema]')) {
      S.config.tecladoTelefono = S.config.tecladoTelefono !== true;
      save();
      aplicarModo();
      campo?.focus();
    }
  });

  const alEscribirFuera = () => { sugerirMayus(); pintar(); pintarSugerencias(); };
  const bandeja = raiz.closest('.papel-teclado, .bandeja');
  if (bandeja) vigilarBandeja(bandeja);

  return {
    conectar(nuevo) {
      if (campo === nuevo) { aplicarModo(); return; }
      campo?.removeEventListener('input', alEscribirFuera);
      campo = nuevo;
      fuentes = leerSugerencias(campo?.closest('[data-sugiere]'));
      tilde = false;
      mayus = 'no';
      capa('letras');
      cerrarVariantes();
      if (campo) {
        campo.addEventListener('input', alEscribirFuera);
        campo.setAttribute('autocomplete', 'off');
      }
      sugerirMayus();
      aplicarModo();
      pintar();
      pintarSugerencias();
    },
    refrescar() { aplicarModo(); sugerirMayus(); pintar(); },
  };
}
