/**
 * apunte.js - "Apunte rápido", el + de Inicio (ADR 293): lo que pasa sin
 * avisar y hay que apuntar ya. Un gasto, un ingreso, una transferencia o un
 * préstamo, con el valor primero y todo en una pantalla. Aquí van sus
 * palabras y su HTML, puros; quien lo mueve es `ui/mano.js`, con las mismas
 * cuentas y las mismas hojas de "Llenar a mano".
 */

import { icon } from '../infra/icons.js';
import { parte } from '../infra/partes.js';
import { esc, f, sinPunto } from '../infra/utils.js';
import { boton, enlace, htmlFicha, htmlOido } from './anotar-vista.js';
import * as datos from './mano-datos.js';
import { FORMULARIOS } from './mano-tipos.js';
import { htmlTecladoFinko } from './teclado-finko.js';

/** Los cuatro, en su orden. `tipos`: los de FORMULARIOS que caben ahí; el primero es con el que abre. */
export const OPCIONES = Object.freeze([
  { nombre: 'Gasto', tipos: ['gasto'], ejemplo: 'Almuerzo 18 mil' },
  { nombre: 'Ingreso', tipos: ['ingreso'], ejemplo: 'Me llegaron 250 mil' },
  { nombre: 'Transferencia', tipos: ['transferir'], ejemplo: 'Saqué 200 mil del cajero' },
  { nombre: 'Préstamo', tipos: ['presto', 'deudas'], ejemplo: 'Le presté 50 mil a Andrés' },
]);

/** ¿Se puede apuntar aquí? */
export const cabeEnElApunte = tipo => OPCIONES.some(o => o.tipos.includes(tipo));

/** Lo que aquí se pregunta distinto que en el formulario completo. */
const _PALABRAS = {
  gasto: { que: '¿En qué fue?', ejemplo: 'Almuerzo' },
  ingreso: { que: '¿De dónde llegó?', ejemplo: 'Sueldo' },
  presto: { que: '¿A quién?', ejemplo: 'Andrés', nombre: 'Escribe a quién le prestaste.' },
  deudas: { cuanto: '¿Cuánto te prestaron?', que: '¿Quién te prestó?', ejemplo: 'Ana', monto: 'Escribe cuánto te prestaron.', nombre: 'Escribe quién te prestó.' },
  transferir: { destino: 'Elige a dónde llegó.' },
};
export const palabras = tipo => _PALABRAS[tipo] ?? {};

/** Lo que falta, dicho con las palabras de aquí. */
export function falta(m, s) {
  const x = datos.falta(m, s);
  return x && { ...x, texto: palabras(m.tipo)[x.campo] ?? x.texto };
}

const _b = t => `<b>${esc(t)}</b>`;

/** Lo que ayuda a decidir, en una línea, o ''. */
export function detalle(m, s, d) {
  const quien = m.nombre.trim();
  switch (m.tipo) {
    case 'transferir': return m.monto > 0 && (m.comision > 0 || datos.cobroDelGobierno(m, s) > 0) ? datos.detalle(m, s, d) : 'Solo cambia de lugar. No cuenta como gasto ni como ingreso.';
    case 'presto': return m.monto > 0 ? `${quien ? `${esc(quien)} te debe ${_b(f(m.monto))}. ` : ''}No cuenta como gasto.` : '';
    case 'deudas': return m.monto > 0 ? `${quien ? `Le debes ${_b(f(m.monto))} a ${esc(quien)}. ` : ''}No cuenta como ingreso.` : '';
    case 'ingreso': return d.nivel === 'principiante' ? '' : datos.detalle(m, s, d);
    default: return datos.detalle(m, s, d);
  }
}

const _PRESTAMO = new Set(['presto', 'deudas']);

/** Cómo queda la cuenta, sobre el botón. */
export function comoQueda(m, s, d) {
  if (!(m.monto > 0)) return '';
  if (!_PRESTAMO.has(m.tipo)) return datos.comoQueda(m, s, d);
  const c = datos.cuentaDe(m, s);
  if (!c) return 'Tus cuentas no cambian.';
  const saldo = Number(c.saldo) || 0;
  return m.tipo === 'presto' ? `En ${esc(c.nombre)} te quedan ${esc(d.plata(saldo - m.monto))}.` : `${esc(c.nombre)} sube a ${esc(d.plata(saldo + m.monto))}.`;
}

/** Lo mismo, para el aviso: cada dato en su línea. */
export const lineasDeComoQueda = (m, s, d) => (m.monto > 0 && !_PRESTAMO.has(m.tipo) ? datos.lineasDeComoQueda(m, s, d) : sinPunto(comoQueda(m, s, d)));

// ── LO QUE SE VE ─────────────────────────────────────────────────

const _icono = tipo => icon(FORMULARIOS[tipo].icono ?? parte(FORMULARIOS[tipo].parte).icono);

/** Los cuatro, arriba. */
export const htmlOpciones = tipo => `
  <div class="apu-opciones" role="group" aria-label="Qué vas a apuntar">${OPCIONES.map(o => `
    <button type="button" class="apu-opcion" data-action="apunte-opcion" data-tipo="${o.tipos[0]}" data-parte="${FORMULARIOS[o.tipos[0]].parte}" aria-pressed="${o.tipos.includes(tipo)}"><span class="parte-icono" aria-hidden="true">${_icono(o.tipos[0])}</span><b>${o.nombre}</b></button>`).join('')}
  </div>`;

/** Hablar y tomar foto. Sin voz en este navegador, solo la foto. */
export const htmlFormas = voz => `
  <div class="apu-formas juntas-en-dos">${voz ? `<button type="button" class="apu-forma" data-action="apunte-hablar">${icon('micro')}<span>Hablar</span></button>` : ''}<button type="button" class="apu-forma" data-action="apunte-foto">${icon('camara')}<span>Tomar foto</span></button></div>`;

/** Prestar o que presten: las dos son un préstamo, al revés. */
export const htmlQuienPresto = tipo => `
  <div class="apu-lados" role="group" aria-label="Quién prestó">${[['presto', 'Presté'], ['deudas', 'Me prestaron']].map(([t, texto]) => `
    <button type="button" class="apu-lado" data-action="apunte-opcion" data-tipo="${t}" aria-pressed="${t === tipo}">${t === tipo ? icon('check') : ''}<span>${texto}</span></button>`).join('')}
  </div>`;

const _accion = (accion, icono, texto, { datos: con = {}, puesta = null, parte: deParte = '' } = {}) => `<button type="button" class="ano-ficha apu-accion" data-action="${accion}"${Object.entries(con).map(([k, v]) => ` data-${k}="${esc(v)}"`).join('')}${deParte ? ` data-parte="${deParte}"` : ''}${puesta === null ? '' : ` aria-pressed="${puesta}"`}>${icon(icono)}<span>${texto}</span></button>`;

/**
 * Lo de una transferencia: a dónde más pudo llegar, cuándo y para quién.
 * @param {{ fecha: string, efectivo: boolean, sacado: boolean, falta: boolean }} d `fecha`: su ficha. `efectivo`: ¿pudo salir en efectivo? `sacado`: ya está elegido. `falta`: no hay otra cuenta suya en Finko.
 */
export const htmlDeLaTransferencia = ({ fecha, efectivo, sacado, falta: sinOtra }) => `
  <div class="ano-fichas">${efectivo ? _accion('apunte-efectivo', 'saldo', 'Saqué efectivo', { puesta: sacado, parte: 'tesoreria' }) : ''}${sinOtra ? _accion('mano-hoja', 'cuentas', 'Otra cuenta mía', { datos: { hoja: 'otraCuenta' } }) : ''}${fecha}${_accion('mano-hoja', 'personales', 'Fue para alguien más', { datos: { hoja: 'paraQuien' } })}</div>`;

/** "¿Fue para alguien más?": entonces no es una transferencia. */
export const htmlParaQuien = () => `
  <ul class="ano-opciones juntas" role="list">${[['gasto', 'Un gasto', 'Le pagaste algo o se lo regalaste'], ['presto', 'Un préstamo', 'Te lo va a devolver']].map(([tipo, titulo, texto]) => `
    <li><button type="button" class="mano-opcion" data-action="apunte-opcion" data-tipo="${tipo}" data-parte="${FORMULARIOS[tipo].parte}"><span class="parte-icono" aria-hidden="true">${_icono(tipo)}</span><span class="mano-textos"><b>${titulo}</b><span>${texto}</span></span></button></li>`).join('')}</ul>`;

/** Lo que Finko cree que es. @param {{ titulo: string, texto: string, parte: string, icono: string, no: string, accion: string }} x */
export const htmlParece = x => `
  <section class="ano-parece" data-parte="${x.parte}">
    <span class="parte-icono" aria-hidden="true">${icon(x.icono)}</span>
    <div><h3>${esc(x.titulo)}</h3><p>${esc(x.texto)}</p>${x.no ? `<button type="button" class="ano-enlace ano-enlace--izquierda" data-action="${x.accion}">${esc(x.no)}</button>` : ''}</div>
  </section>`;

/** Mientras oye: unos ejemplos o lo que va oyendo. */
export const htmlOyendo = oido => `
  <section class="apu-oye" aria-label="Te escucho">
    <p class="apu-oye__t">${icon('micro')}<b>Te escucho</b></p>
    <div id="apunte-oido">${htmlLoOido(oido)}</div>
  </section>`;
export const htmlLoOido = oido => (oido ? `<p class="ano-oido">${htmlOido(oido)}</p>`
  : `<ul class="apu-ejemplos alternan" role="list">${OPCIONES.map(o => `<li data-parte="${FORMULARIOS[o.tipos[0]].parte}"><span class="parte-icono" aria-hidden="true">${_icono(o.tipos[0])}</span><span>“${o.ejemplo}”</span></li>`).join('')}</ul>`);
export const htmlPieOyendo = () => boton({ texto: 'Listo', accion: 'apunte-listo' }) + enlace({ texto: 'Mejor lo escribo', accion: 'apunte-escribir' });

export const htmlOtraCosa = () => enlace({ texto: 'Anotar otra cosa', accion: 'mano-cambiar' });
export const htmlTeclas = () => `<div class="kp-zona apu-teclas">${htmlTecladoFinko({ sistema: false })}</div>`;
export const fichaDeLaFactura = () => htmlFicha('factura', `${icon('check')}<span>Con factura</span>`, { accion: 'mano-hoja', flecha: false });
