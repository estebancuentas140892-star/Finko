/**
 * infra/ilustraciones.js - el catálogo de dibujos del niño, Tino y el frasco
 * (APR.3b, ADR 093 D7 y D8; Tino, ADR 094 y 095).
 *
 * Funciones puras que devuelven HTML de `<svg><use href="#il-*"/></svg>`
 * contra el sprite de index.html (pipeline `il-`, scripts/sync-sprite.py).
 * Las comparten el perfil niño, el alta del niño en Ajustes y la lección:
 * como ningún dominio importa a otro (ADN 10), viven acá.
 *
 * Nunca fotos ni emojis (D8): cada meta y cada avatar es un dibujo de este
 * catálogo. Desde el ADR 127 (D6) Tino también acompaña al adulto, con los
 * dibujos originales del personaje (`htmlTinoSol`), nunca con una versión
 * redibujada.
 */

import { esc } from './utils.js';

/**
 * @typedef {Object} Dibujo
 * @property {string} id      - sufijo del símbolo `il-<id>`.
 * @property {string} nombre  - texto visible y nombre accesible.
 * @property {string} dominio - sufijo de `--fk-dom-*`: el color del dibujo y
 *                              de la teja que lo aloja.
 * @property {string} [dominioB] - segundo color, para los dibujos que lo usan.
 */

/** Metas y avatares del niño, en el orden del diseño. @type {Dibujo[]} */
export const DIBUJOS = [
  { id: 'balon',     nombre: 'Balón',      dominio: 'tesoreria' },
  { id: 'libro',     nombre: 'Libro',      dominio: 'tesoreria' },
  { id: 'bici',      nombre: 'Bicicleta',  dominio: 'gastos' },
  { id: 'tenis',     nombre: 'Tenis',      dominio: 'metas' },
  { id: 'cometa',    nombre: 'Cometa',     dominio: 'personales', dominioB: 'presupuesto' },
  { id: 'colores',   nombre: 'Colores',    dominio: 'gastos' },
  { id: 'audifonos', nombre: 'Audífonos',  dominio: 'inversion' },
  { id: 'patineta',  nombre: 'Patineta',   dominio: 'ahorro' },
];

/** Las cinco poses de Tino (094 D5): nunca triste. @type {readonly string[]} */
export const POSES_TINO = Object.freeze([
  'saluda', 'explica', 'celebra', 'celebra-grande', 'anima',
  // APR.5b (ADR 094 D3, ronda 2 en el sprite por el conversor del 095 D4).
  'pensando', 'reserva', 'sembrar', 'compartir',
]);

/**
 * La pose con que Tino explica cada unidad de la ruta del niño (APR.5b, ADR
 * 094: guardar para la escasez es reserva, la semilla que crece es el interés
 * y el bosque que alimenta a otros es compartir). Las demás unidades explican
 * con `explica`.
 */
export const POSE_TINO_POR_UNIDAD = Object.freeze({
  k2: 'pensando',   // Lo que necesito y lo que quiero: decidir
  k6: 'compartir',  // Compartir y ayudar
  k7: 'reserva',    // Guardar para lo que no esperas: el paraguas
  k8: 'sembrar',    // ¿Por qué crece mi dinero?: el interés
});

/**
 * @param {string|undefined|null} unidadId
 * @returns {string} una de `POSES_TINO`.
 */
export function poseTinoDeUnidad(unidadId) {
  return POSE_TINO_POR_UNIDAD[unidadId] ?? 'explica';
}

/**
 * @param {string} id
 * @returns {Dibujo | null}
 */
export function dibujoPorId(id) {
  return DIBUJOS.find(d => d.id === id) ?? null;
}

/**
 * Un dibujo del catálogo. Con `etiqueta` es una imagen con nombre; sin ella,
 * decorativo (el texto de al lado ya lo nombra).
 *
 * @param {string} id
 * @param {{ tamano?: number, etiqueta?: string | null }} [opciones]
 * @returns {string} HTML; `''` si el id no está en el catálogo.
 */
export function htmlDibujo(id, { tamano = 48, etiqueta = null } = {}) {
  const d = dibujoPorId(id);
  if (!d) return '';
  const colores = `--il-a: var(--fk-dom-${d.dominio})${d.dominioB ? `; --fk-il-b: var(--fk-dom-${d.dominioB})` : ''}`;
  const a11y = etiqueta ? `role="img" aria-label="${esc(etiqueta)}"` : 'aria-hidden="true"';
  return `<svg class="il" width="${tamano}" height="${tamano}" viewBox="0 0 64 64" style="${colores}" ${a11y}><use href="#il-${d.id}"/></svg>`;
}

/**
 * Tino en una de sus poses. Decorativo: lo que dice va en el texto de al
 * lado. La misma imagen del adulto (ADR 325 D4), centrada en un cuadro; el
 * tono de la pose lo pone el panel que lo rodea (094 D3).
 *
 * @param {string} pose
 * @param {{ tamano?: number }} [opciones]
 * @returns {string}
 */
export function htmlTino(pose, { tamano = 96 } = {}) {
  const p = POSES_TINO.includes(pose) ? pose : 'saluda';
  return `<span class="tino" style="width:${tamano}px;height:${tamano}px" aria-hidden="true">${_imgTino(p, 'tino__img')}</span>`;
}

/**
 * Las poses del dibujo original de Tino (ADR 127 D6), una por archivo en
 * `assets/tino/`. El SVG es el que entregó Esteban, sin cambiar un trazo; la
 * app muestra el WebP que `scripts/tino.mjs` saca de él, con luz, volumen y
 * pelo (ADR 325). `tino` es la pose base.
 * Cada una con su lienzo, para reservar el alto sin saltos al cargar.
 */
export const TINO_ORIGINAL = Object.freeze({
  tino:             { ancho: 637, alto: 957 },
  saluda:           { ancho: 662, alto: 1004 },
  explica:          { ancho: 651, alto: 987 },
  celebra:          { ancho: 649, alto: 998 },
  'celebra-grande': { ancho: 755, alto: 1001 },
  anima:            { ancho: 693, alto: 1022 },
  // ADR 129: las poses de la ronda 2, para los vacíos y avisos que no tenían la suya.
  pensando:         { ancho: 499, alto: 747 },
  reserva:          { ancho: 518, alto: 799 },
  sembrar:          { ancho: 881, alto: 713 },
  compartir:        { ancho: 1103, alto: 748 },
  'con-lupa':       { ancho: 479, alto: 717 },
  'con-calendario': { ancho: 619, alto: 738 },
  'meta-cumplida':  { ancho: 978, alto: 781 },
  tranquilo:        { ancho: 1240, alto: 727 },
  // ORI.2 (ADR 215 D7): las poses de cada lugar. La factura venía con la mesa
  // de trabajo más grande que el dibujo: su viewBox se ajustó al dibujo.
  anota:            { ancho: 627, alto: 930 },
  ataja:            { ancho: 2448, alto: 1634 },
  separa:           { ancho: 1229, alto: 1124 },
  factura:          { ancho: 229, alto: 228 },
  frasco:           { ancho: 141, alto: 201 },
  cuenta:           { ancho: 158, alto: 170 },
  // TIN.4 (ADR 332): hechas para salir detrás de un cuadro.
  asomado:          { ancho: 1429, alto: 1418 },
  festeja:          { ancho: 916, alto: 845 },
  catalejo:         { ancho: 934, alto: 765 },
  grafica:          { ancho: 1019, alto: 1025 },
  piensa:           { ancho: 1080, alto: 761 },
  // TIN.5 (ADR 336)
  carriel:          { ancho: 1119, alto: 1105 },
  despertando:      { ancho: 892, alto: 1047 },
  foto:             { ancho: 1055, alto: 1142 },
  enredado:         { ancho: 720, alto: 878 },
  oreja:            { ancho: 790, alto: 804 },
  cierra:           { ancho: 578, alto: 698 },
  // TIN.7 (ADR 339)
  avion:            { ancho: 2076, alto: 1280 },
  melena:           { ancho: 1100, alto: 1177 },
  mercado:          { ancho: 971, alto: 1243 },
  restaurante:      { ancho: 948, alto: 1072 },
  cafe:             { ancho: 817, alto: 908 },
  antojo:           { ancho: 907, alto: 1100 },
  bus:              { ancho: 866, alto: 946 },
});

/**
 * El Tino de cada categoría (ADR 339): se asoma por encima de su hoja. La que
 * no está acá no lleva ninguno: su dibujo todavía no llega.
 */
export const TINO_DE_CATEGORIA = Object.freeze({
  Mercado: 'mercado',
  Restaurantes: 'restaurante',
  Café: 'cafe',
  Antojos: 'antojo',
  'Bus, taxi y apps': 'bus',
  'Cuidado personal': 'melena',
});

/**
 * Las poses que el tablero de Gastos pide y Esteban todavía no entrega
 * (ADR 182 D9), con la pose existente que sostiene el momento mientras
 * llegan. Al llegar el SVG: sumarlo a `TINO_ORIGINAL` y a `assets/tino/`,
 * correr `node scripts/tino.mjs <pose>` y poner el WebP en el SW, y borrar su línea de acá.
 */
export const POSE_TINO_INTERINA = Object.freeze({
  sorpresa:          'pensando',   // la alerta de un límite o un pago
  'sorpresa-cabeza': 'pensando',
});

/**
 * Los que se apoyan en la línea dorada (ADR 381 D19): dos imágenes del mismo tamaño, el cuerpo y
 * lo que pasa por delante de la línea dorada (la mano, el carriel). Salen de
 * `docs/relevo/tino/capas.py`; en CSS, `.ent__tino[data-pose]` dice cuánto bajan.
 */
export const TINO_EN_CAPAS = Object.freeze({
  gaste:  { ancho: 760, alto: 880 },
  retire: { ancho: 760, alto: 833 },
  escribe: { ancho: 760, alto: 823 }, // "Dime cuánto hay" (ADR 390)
});

/** @param {string} pose clave de TINO_EN_CAPAS */
export function htmlTinoEnCapas(pose, clase = '') {
  const { ancho, alto } = TINO_EN_CAPAS[pose];
  return `<span class="${esc(clase)}" data-pose="${pose}" aria-hidden="true">${['', '-f'].map(capa => `<img src="assets/tino/tino-${pose}${capa}.webp" alt="" width="${ancho}" height="${alto}" decoding="async" draggable="false">`).join('')}</span>`;
}

/** La imagen de una pose de `TINO_ORIGINAL`, con su lienzo reservado. */
function _imgTino(pose, clase) {
  const { ancho, alto } = TINO_ORIGINAL[pose];
  const archivo = pose === 'tino' ? 'tino' : `tino-${pose}`;
  return `<img class="${clase}" src="assets/tino/${archivo}.webp" alt="" width="${ancho}" height="${alto}" decoding="async" draggable="false">`;
}

/**
 * Tino del adulto (ADR 127 D6, ADR 220 D1): el dibujo original, sin fondo, a
 * lo ancho de su caja. `tamano` es ese ancho; el alto sale del dibujo (de pie
 * es más alto que ancho; acostado o con otro animal, más bajo). Decorativo:
 * lo que dice va en el texto de al lado.
 *
 * @param {string} pose - clave de TINO_ORIGINAL; otra cae en `saluda`.
 * @param {{ tamano?: number, clase?: string }} [opciones] - ancho en px.
 * @returns {string}
 */
export function htmlTinoSol(pose, { tamano = 112, clase = '' } = {}) {
  const pedida = !Object.hasOwn(TINO_ORIGINAL, pose) && Object.hasOwn(POSE_TINO_INTERINA, pose)
    ? POSE_TINO_INTERINA[pose] : pose;
  const p = Object.hasOwn(TINO_ORIGINAL, pedida) ? pedida : 'saluda';
  return `<span class="tino-sol${clase ? ` ${esc(clase)}` : ''}" style="--tino-sol:${Number(tamano) || 112}px" data-pose="${p}" aria-hidden="true">`
    + `${_imgTino(p, 'tino-sol__img')}</span>`;
}

/** Altura útil del frasco en su retícula 88x104: del fondo (y 86) a la boca (y 24). */
const _FONDO = 86;
const _BOCA = 24;

/** Color de cada frasco (D5): hues de dominio que ya existen. */
const _COLOR_FRASCO = {
  ahorrar: 'var(--fk-kid-ahorrar, var(--fk-dom-ahorro))',
  gastar: 'var(--fk-kid-gastar, var(--fk-dom-gastos))',
  compartir: 'var(--fk-kid-compartir, var(--fk-dom-personales))',
};

/**
 * Los granos de café que llenan el frasco (ADR 128), de abajo hacia arriba:
 * centro y giro de cada uno en la retícula 88x104. Filas de tres y de dos,
 * trabadas como granos que caen, dentro del relleno (x 20 a 68, fondo en
 * y 96). El giro varía para que el montón no se lea como una rejilla.
 * @type {ReadonlyArray<{ x: number, y: number, giro: number }>}
 */
export const GRANOS_FRASCO = Object.freeze([
  { x: 28, y: 89, giro: -18 }, { x: 44, y: 89, giro: 12 }, { x: 60, y: 89, giro: -8 },
  { x: 36, y: 80.5, giro: 22 }, { x: 52, y: 80.5, giro: -14 },
  { x: 28, y: 72, giro: 6 }, { x: 44, y: 72, giro: -20 }, { x: 60, y: 72, giro: 16 },
  { x: 36, y: 63.5, giro: -10 }, { x: 52, y: 63.5, giro: 18 },
  { x: 28, y: 55, giro: 14 }, { x: 44, y: 55, giro: -6 }, { x: 60, y: 55, giro: -22 },
  { x: 36, y: 46.5, giro: -16 }, { x: 52, y: 46.5, giro: 8 },
  { x: 28, y: 38, giro: 10 }, { x: 44, y: 38, giro: -12 }, { x: 60, y: 38, giro: 20 },
  { x: 36, y: 29.5, giro: -6 }, { x: 52, y: 29.5, giro: 14 },
].map(Object.freeze));

/** Medida del grano en la retícula del frasco (el símbolo `il-cafe` es 20x14). */
const _GRANO_ANCHO = 15;
const _GRANO_ALTO = 10.5;

/**
 * Los granos que caben hasta el nivel de una proporción: entra cada grano
 * cuyo centro queda bajo la superficie (con medio grano de holgura, así el
 * montón asoma un poco sobre el tinte). Con algo de dinero, aunque sea
 * poco, se ve la primera fila: el llenado mínimo (5 %) ya la alcanza.
 *
 * @param {number} proporcion - 0 a 1 contra la meta del frasco.
 * @returns {typeof GRANOS_FRASCO[number][]}
 */
export function granosFrasco(proporcion) {
  const p = Math.min(1, Math.max(0, Number(proporcion) || 0));
  if (p === 0) return [];
  const nivel = _FONDO - p * (_FONDO - _BOCA);
  return GRANOS_FRASCO.filter(g => g.y >= nivel + 2.5);
}

/** Un grano (o su hueco) en su sitio del frasco. */
function _usoGrano(simbolo, g) {
  return `<use href="#${simbolo}" x="${g.x - _GRANO_ANCHO / 2}" y="${g.y - _GRANO_ALTO / 2}" width="${_GRANO_ANCHO}" height="${_GRANO_ALTO}" transform="rotate(${g.giro} ${g.x} ${g.y})"/>`;
}

/**
 * Un frasco de vidrio con los granos de café de Tino (ADR 128 y 131): el
 * vidrio es transparente, sin líquido ni tinte, y el color del frasco va en
 * su tapa. Con `huecos`, el frasco lleno es la referencia (la mesada de
 * Gastar o Compartir) y cada grano que falta deja su hueco punteado: el
 * niño ve lo que usó. Sin `huecos` (Ahorrar), arriba queda vidrio libre para
 * seguir guardando. Ningún color va solo (R49): quien lo usa pone al lado el
 * nombre y el monto; la etiqueta es para quien no ve el dibujo.
 *
 * @param {'ahorrar'|'gastar'|'compartir'} frasco
 * @param {number} proporcion - 0 a 1 contra la referencia del frasco.
 * @param {{ etiqueta?: string | null, ancho?: number, huecos?: boolean }} [opciones]
 * @returns {string}
 */
export function htmlFrasco(frasco, proporcion, { etiqueta = null, ancho = 76, huecos = false } = {}) {
  const color = _COLOR_FRASCO[frasco] ?? _COLOR_FRASCO.ahorrar;
  const alto = Math.round(ancho * 104 / 88);
  const a11y = etiqueta ? `role="img" aria-label="${esc(etiqueta)}"` : 'aria-hidden="true"';
  const llenos = new Set(granosFrasco(proporcion));
  const granos = GRANOS_FRASCO.map(g => {
    if (llenos.has(g)) return _usoGrano('il-cafe', g);
    return huecos ? _usoGrano('il-cafe-hueco', g) : '';
  }).join('');
  return `<svg class="frasco" width="${ancho}" height="${alto}" viewBox="0 0 88 104" style="--il-a: ${color}" ${a11y}>`
    + '<use href="#il-frasco"/>'
    + granos
    + '<use href="#il-frasco-borde"/></svg>';
}

/**
 * Los ocho destellos estáticos de la celebración del niño (D9), escalonados
 * con `--i` (styles/components/nino.css). Decorativos.
 *
 * @returns {string}
 */
export function htmlDestellos() {
  return Array.from({ length: 8 }, (_, i) =>
    `<i class="destellos__punto" style="--i:${i}" aria-hidden="true"></i>`).join('');
}

/** El sol, dorado, y la luna, plateada, de la esquina de "¿Cómo te llamas?" (ADR 405 D18). */
export const SOL = '<svg viewBox="0 0 24 24"><defs><linearGradient id="m-sol" gradientUnits="userSpaceOnUse" x1="2.2" y1="1.5" x2="21.8" y2="22.5"><stop offset="0" stop-color="#fff0b8"/><stop offset="0.3" stop-color="#f6c945"/><stop offset="0.5" stop-color="#cf9414"/><stop offset="0.7" stop-color="#f3c13c"/><stop offset="1" stop-color="#cf9414"/></linearGradient></defs><g fill="url(#m-sol)" stroke="#7a4d00" stroke-width="1.15" stroke-linejoin="round" paint-order="stroke"><circle cx="12" cy="12" r="5.7"/><path d="M10.23 5.33L11.29 0.52Q12.00 0.15 12.71 0.52L13.77 5.33Q12.00 4.85 10.23 5.33ZM15.47 6.03L18.69 4.43Q19.39 4.61 19.57 5.31L17.97 8.53Q17.06 6.94 15.47 6.03ZM18.67 10.23L23.48 11.29Q23.85 12.00 23.48 12.71L18.67 13.77Q19.15 12.00 18.67 10.23ZM17.97 15.47L19.57 18.69Q19.39 19.39 18.69 19.57L15.47 17.97Q17.06 17.06 17.97 15.47ZM13.77 18.67L12.71 23.48Q12.00 23.85 11.29 23.48L10.23 18.67Q12.00 19.15 13.77 18.67ZM8.53 17.97L5.31 19.57Q4.61 19.39 4.43 18.69L6.03 15.47Q6.94 17.06 8.53 17.97ZM5.33 13.77L0.52 12.71Q0.15 12.00 0.52 11.29L5.33 10.23Q4.85 12.00 5.33 13.77ZM6.03 8.53L4.43 5.31Q4.61 4.61 5.31 4.43L8.53 6.03Q6.94 6.94 6.03 8.53Z"/></g></svg>';
export const LUNA = '<svg viewBox="0 0 24 24"><defs><linearGradient id="m-luna" gradientUnits="userSpaceOnUse" x1="2.2" y1="1.5" x2="21.8" y2="22.5"><stop offset="0" stop-color="#ffffff"/><stop offset="0.3" stop-color="#cfd7de"/><stop offset="0.5" stop-color="#98a4af"/><stop offset="0.7" stop-color="#dfe5ea"/><stop offset="1" stop-color="#98a4af"/></linearGradient></defs><g fill="url(#m-luna)"><path d="M10.3 2.1a.8.8 0 0 1 .8 1.25A8 8 0 0 0 20.9 14.9a.8.8 0 0 1 1.15.95A10.2 10.2 0 1 1 10.3 2.1Z"/><path d="M17.6 3.2l1 2.35 2.35 1-2.35 1-1 2.35-1-2.35-2.35-1 2.35-1z"/></g></svg>';
