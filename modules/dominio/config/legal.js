/**
 * config/legal.js - catálogo del Centro Legal + carga de sus documentos.
 *
 * Los textos viven en `docs/legal/*.md` (fuente de verdad, LEG.1): este
 * módulo los lista, los trae con `fetch` (mismo origen, cacheados por el
 * service worker para lectura offline) y arma su HTML. Sin DOM: `index.js`
 * abre el modal.
 */

import { esc } from '../../infra/utils.js';
import { mdToHtml } from '../../infra/markdown.js';

/** @typedef {{ id: string, titulo: string, archivo: string }} DocumentoLegal */

/**
 * Versión del paquete legal. Solo es para nosotros: ninguna pantalla la
 * muestra. Quien aceptó otra vuelve a aceptar (ui/aceptacion-legal.js).
 */
export const VERSION_LEGAL = '0.3';

/**
 * LEG.3: qué cambió desde la versión anterior, para la ventana "Lo que cambió"
 * (ADR 398 D11). Una idea por línea, con el ícono y el
 * color de lo que nombra. Se reescribe en cada subida de `VERSION_LEGAL`.
 */
export const CAMBIOS_LEGALES = [
  { icono: 'doc', color: 'movimientos', texto: 'Los términos ahora son cortos, por preguntas' },
  { icono: 'cloud', color: 'tesoreria', texto: 'Si creas una cuenta, queda una copia en la nube' },
  { icono: 'camara', color: 'metas', texto: 'La foto de un recibo se lee fuera de tu celular' },
  { icono: 'micro', color: 'inversion', texto: '"Hablar" usa el servicio de voz de tu navegador' },
];

/**
 * Tres documentos (ADR 398). Los dos primeros se aceptan.
 * @type {DocumentoLegal[]}
 */
export const DOCUMENTOS_LEGALES = [
  { id: 'terminos',           titulo: 'Términos de uso',    archivo: 'terminos.md' },
  { id: 'tus-datos',          titulo: 'Tus datos',          archivo: 'tus-datos.md' },
  { id: 'marcas-y-licencias', titulo: 'Marcas y licencias', archivo: 'marcas-y-licencias.md' },
];

/**
 * Busca un documento del catálogo por id. `null` si no existe (id desconocido
 * o corrupto, por ejemplo un `data-doc-link` con typo en el markdown fuente).
 * @param {string} id
 * @returns {DocumentoLegal | null}
 */
export function documentoLegalPorId(id) {
  return DOCUMENTOS_LEGALES.find(d => d.id === id) ?? null;
}

/**
 * Trae el contenido crudo (Markdown) de un documento legal desde `docs/legal/`.
 * Mismo origen: el service worker lo sirve desde cache si el dispositivo
 * está offline y el archivo ya fue precacheado.
 * @param {DocumentoLegal} doc
 * @returns {Promise<string>}
 */
export async function cargarDocumentoLegal(doc) {
  const res = await fetch(`./docs/legal/${doc.archivo}`);
  if (!res.ok) throw new Error(`No se pudo cargar ${doc.archivo}: HTTP ${res.status}`);
  return res.text();
}

/**
 * Lo importante arriba y, debajo, cada `## pregunta` cerrada: se abre una a la
 * vez (ADR 398). El título `#` no se repite: ya va en la ventana.
 * @param {string} md
 * @returns {string}
 */
export function htmlPorPreguntas(md) {
  const [cabeza, ...preguntas] = md.split(/^## /m);
  const una = (texto) => {
    const fin = texto.indexOf('\n');
    return `<details name="legal"><summary>${esc(texto.slice(0, fin).trim())}</summary><div>${mdToHtml(texto.slice(fin))}</div></details>`;
  };
  return `<div class="legal-doc__resumen">${mdToHtml(cabeza.replace(/^# .*$/m, ''))}</div>
    <div>${preguntas.map(una).join('')}</div>`;
}
