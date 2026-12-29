/**
 * entrada.js - cómo empieza el + (ADR 381 D13 a D22): qué se quiere anotar y
 * cómo contarlo, una cosa por pantalla. Arriba se lee, con Tino apoyado en el
 * borde; abajo se toca. Aquí va su HTML; quien lo mueve es `ui/mano.js`.
 */

import { htmlTinoEnCapas, htmlTinoSol } from '../infra/ilustraciones.js';
import { icon, isotipo } from '../infra/icons.js';
import { OPCIONES } from './apunte.js';

/** Las que ya tienen el Tino hecho para su ventana; las demás esperan el suyo con el de la libreta. */
const _TINO = { gasto: 'gaste', retiro: 'retire' };
export const tinoDe = es => (_TINO[es] ? htmlTinoEnCapas(_TINO[es], 'ent__tino') : htmlTinoSol('anota', { clase: 'ent__tino' }));

/** Menos alto libre que esta parte del ancho, y Tino se vería pequeño: mejor no sale. */
const TINO_GRANDE = 0.55;
/** En una pantalla ancha Tino no crece más que en un celular grande. */
const ANCHO_DE_CELULAR = 430;

/** Los cuatro cuadros de "cómo". Sin voz en el navegador, Leer documento ocupa el renglón. */
const _FORMAS = [
  { accion: 'apunte-hablar', icono: 'anota-hablar', nombre: 'Hablar', frase: 'Dilo como lo contarías', voz: true },
  { accion: 'apunte-documento', icono: 'anota-documento', nombre: 'Leer documento', frase: 'Una factura, un recibo' },
  { accion: 'apunte-mensaje', icono: 'anota-mensaje', nombre: 'Mensaje' },
  { accion: 'apunte-escribir', icono: 'anota-a-mano', nombre: 'A mano' },
];

const _cuadro = ({ datos, icono, nombre, frase = '', clase = '' }) => `
  <button type="button" class="ent-cuadro${clase}" ${datos}>${icon(icono, 'anota-dibujo')}<b>${nombre}</b>${frase ? `<small>${frase}</small>` : ''}</button>`;

const _punta = cierra => (cierra
  ? `<button type="button" class="ent-punta ent-punta--cerrar" data-action="modal-close" aria-label="Cerrar">${icon('x')}</button>`
  : `<button type="button" class="ent-punta" data-action="mano-atras" aria-label="Volver">${icon('chevron-right')}</button>`);

/** El nombre de la barra: con el logo de Finko, en dorado (ADR 381 D23). */
export const htmlNombre = texto => `${isotipo({ metal: true })}<span class="ent-nombre">${texto}</span>`;

const _pantalla = ({ es, cierra, nombre, titulo, tino, cuadros }) => `
  <div class="ent" data-es="${es}">
    <header class="ent__cab">
      ${_punta(cierra)}
      <p class="ent__barra">${htmlNombre(nombre)}</p>
      <h2 class="ent__titulo" tabindex="-1">${titulo}</h2>
      ${tino}
    </header>
    ${cuadros}
  </div>`;

export const TITULO_QUE = '¿Qué quieres anotar?';

/** Qué se anota. El color dice qué pasa con el dinero; Gasté, lo que más se anota, queda abajo, cerca del dedo (ADR 381 D25). */
const _DIBUJO = { ingreso: 'anota-recibi', prestamo: 'anota-preste', retiro: 'anota-retire', transferencia: 'anota-transferi', gasto: 'barra-gastos' };
const _GASTO = OPCIONES.find(o => o.es === 'gasto');
const _EN_ORDEN = [...OPCIONES.filter(o => o !== _GASTO), _GASTO];
export const htmlQue = () => _pantalla({
  es: 'apunte', cierra: true, nombre: 'Apunte rápido', titulo: TITULO_QUE, tino: htmlTinoSol('asomado', { clase: 'ent__tino' }),
  cuadros: `<div class="ent-cuadros" role="group" aria-label="Qué vas a anotar">${_EN_ORDEN.map(o => _cuadro({
    datos: `data-es="${o.es}" data-action="apunte-opcion" data-tipo="${o.tipos[0]}"${o.retiro ? ' data-retiro' : ''}`, icono: _DIBUJO[o.es], nombre: o.verbo, frase: o.frase, clase: o === _GASTO ? ' ent-cuadro--gasto' : '',
  })).join('')}</div>`,
});

/**
 * Cómo se anota.
 * @param {typeof OPCIONES[number]} o Lo que se escogió.
 * @param {{ voz: boolean, cierra: boolean }} d `voz`: ¿este navegador puede oír? `cierra`: es la primera pantalla, no hay a dónde volver.
 */
export const htmlComo = (o, { voz, cierra }) => _pantalla({
  es: o.es, cierra, nombre: o.verbo, titulo: o.cuenta, tino: tinoDe(o.es),
  cuadros: `<div class="ent-cuadros ent-cuadros--como${voz ? '' : ' ent-cuadros--sin-voz'}" role="group" aria-label="Cómo lo anotas">${_FORMAS.filter(x => voz || !x.voz).map(x => _cuadro({
    datos: `data-modo="${x.accion.slice(7)}" data-action="${x.accion}"${x.accion === 'apunte-documento' ? ' aria-haspopup="dialog"' : ''}`, icono: x.icono, nombre: x.nombre, frase: x.frase, clase: x.frase ? '' : ' ent-cuadro--corto',
  })).join('')}</div>`,
});

/** De dónde sale el documento que Finko lee. */
export const htmlDocumento = () => `
  <ul class="ano-opciones juntas" role="list">${[['apunte-foto', 'camara', 'Tomar una foto', 'De la factura o el recibo'], ['apunte-archivo', 'doc', 'Escoger un archivo', 'Una foto o un PDF']].map(([accion, icono, nombre, frase]) => `
    <li><button type="button" class="mano-opcion" data-action="${accion}"><span class="parte-icono" aria-hidden="true">${icon(icono)}</span><span class="mano-textos"><b>${nombre}</b><span>${frase}</span></span></button></li>`).join('')}</ul>`;

/** Tino sale grande o no sale (ADR 381 D19). Se mide otra vez si cambia el tamaño de la pantalla. */
export function acomodarTino(lugar) {
  const ent = lugar.querySelector('.ent');
  if (!ent) return;
  ent.classList.remove('ent--sin-tino');
  const cab = ent.querySelector('.ent__cab');
  const libre = cab.clientHeight - ent.querySelector('.ent__barra').offsetHeight - ent.querySelector('.ent__titulo').offsetHeight;
  ent.classList.toggle('ent--sin-tino', libre < Math.min(ent.clientWidth, ANCHO_DE_CELULAR) * TINO_GRANDE);
}
