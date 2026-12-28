/**
 * apunte.js - "Apunte rápido", el + de Inicio (ADR 293) y el de Día a día
 * (ADR 324): lo que pasa sin avisar y hay que apuntar ya. Un gasto, un
 * ingreso, una transferencia o un préstamo, todo en una pantalla: arriba,
 * qué se puede decir; en medio, los campos; abajo, las formas. Aquí van sus
 * palabras y su HTML, puros; quien lo mueve es `ui/mano.js`, con las mismas
 * cuentas y las mismas hojas de "Llenar a mano".
 */

import { htmlTinoSol } from '../infra/ilustraciones.js';
import { icon } from '../infra/icons.js';
import { parte } from '../infra/partes.js';
import { esc, f, sinPunto } from '../infra/utils.js';
import { SECCIONES } from './anotar-seccion.js';
import { boton, enlace, htmlOido, htmlOndas } from './anotar-vista.js';
import { datoDeLaCategoria, datoDeLaCuenta, datoDeLaFecha, datoDeLoQueSeRepite } from './factura-viva.js';
import { htmlFormas } from './formas.js';
import * as datos from './mano-datos.js';
import { FORMULARIOS } from './mano-tipos.js';
import { htmlTecladoFinko } from './teclado-finko.js';

/**
 * Los cinco, en su orden: arriba lo que entra, sale o se presta; abajo, lo que
 * solo cambia de lugar. `tipos`: los de FORMULARIOS que caben ahí; el primero
 * es con el que abre. Un retiro es una transferencia al efectivo (ADR 324).
 */
export const OPCIONES = Object.freeze([
  { nombre: 'Gasto', tipos: ['gasto'], es: 'gasto', icono: 'gastos', ejemplo: 'Almuerzo 18 mil' },
  { nombre: 'Ingreso', tipos: ['ingreso'], es: 'ingreso', icono: 'entra', ejemplo: 'Me llegaron 250 mil' },
  { nombre: 'Préstamo', tipos: ['presto', 'deudas'], es: 'prestamo', icono: 'personales', ejemplo: 'Le presté 50 mil a Andrés' },
  { nombre: 'Transferencia', tipos: ['transferir'], es: 'transferencia', icono: 'transferencia', ejemplo: 'Pasé 100 mil a Nequi' },
  { nombre: 'Retiro', tipos: ['transferir'], retiro: true, es: 'retiro', icono: 'cuentas', ejemplo: 'Saqué 200 mil del cajero' },
]);
/** Cómo se llama lo que se anota, en la cabeza de su factura. */
export const nombreDeLaFactura = (tipo, retiro = false) => OPCIONES.find(o => _esEsta(o, tipo, retiro))?.nombre ?? FORMULARIOS[tipo].nombre;
const _esEsta = (o, tipo, retiro) => o.tipos.includes(tipo) && Boolean(o.retiro) === (tipo === 'transferir' && retiro);

/** ¿Se puede apuntar aquí? */
export const cabeEnElApunte = tipo => OPCIONES.some(o => o.tipos.includes(tipo));

/** Lo que aquí se pregunta distinto que en el formulario completo. */
const _PALABRAS = {
  gasto: { que: '¿En qué fue?' },
  ingreso: { que: '¿De dónde llegó?' },
  presto: { que: '¿A quién?', nombre: 'Escribe a quién le prestaste.' },
  deudas: { cuanto: '¿Cuánto te prestaron?', que: '¿Quién te prestó?', monto: 'Escribe cuánto te prestaron.', nombre: 'Escribe quién te prestó.' },
  transferir: { destino: 'Elige a dónde llegó.' },
  retiro: { cuanto: '¿Cuánto sacaste?', monto: 'Escribe cuánto sacaste.' },
};
export const palabras = tipo => _PALABRAS[tipo] ?? {};

/** Lo que falta, dicho con las palabras de aquí. @param {boolean} [retiro] */
export function falta(m, s, retiro = false) {
  const x = datos.falta(m, s);
  return x && { ...x, texto: palabras(retiro ? 'retiro' : m.tipo)[x.campo] ?? x.texto };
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

// ── LOS DATOS DE LA FACTURA (ADR 326) ────────────────────────────

const _CUENTA = {
  gasto: ['Pagaste con', '¿Con qué pagaste?'], 'pago-fijo': ['Pagaste con', '¿Con qué pagaste?'], abono: ['Pagaste con', '¿Con qué pagaste?'],
  ingreso: ['Llegó a', '¿A dónde llegó?'], 'me-pagaron': ['Llegó a', '¿A dónde llegó?'], deudas: ['Llegó a', '¿A dónde llegó?'],
  presto: ['Salió de', '¿De dónde salió?'], transferir: ['Salió de', '¿De dónde salió?'],
};

/**
 * Lo que lleva la factura de lo que se anota, en su orden.
 * @param {{ cuentas: object[], tarjetas: object[], hoyISO: string, personalizadas: object[], retiro: boolean, parece: boolean }} d
 *   `parece`: Finko cree que es otra cosa; lo que es solo de un gasto no se pide.
 * @returns {import('./factura-viva.js').Dato[]}
 */
export function datosDeLaFactura(m, d) {
  const fecha = datoDeLaFecha(m, d.hoyISO);
  if (m.tipo === 'transferir' && !d.retiro) {
    return [
      { hoja: 'otraCuenta', rotulo: '', falta: !d.parece && d.cuentas.length < 2 ? 'Otra cuenta mía' : '', icono: 'cuentas', necesario: !m.destinoId }, fecha,
      { hoja: 'paraQuien', rotulo: '', falta: d.parece ? '' : 'Fue para alguien más', opcional: true, icono: 'personales' },
    ];
  }
  const deUnGasto = m.tipo === 'gasto';
  const conCuenta = d.cuentas.length || m.tipo === 'ingreso' || (deUnGasto && d.tarjetas.length);
  const [rotulo, falta] = _CUENTA[m.tipo] ?? _CUENTA.gasto;
  return [
    ...(deUnGasto ? [datoDeLaCategoria(m, d.personalizadas)] : []),
    ...(conCuenta ? datoDeLaCuenta(m, { ...d, tarjetas: deUnGasto ? d.tarjetas : [], rotulo, falta }) : []),
    fecha,
    ...(m.tipo === 'ingreso' ? [datoDeLoQueSeRepite(m.frecuencia), { hoja: 'llegaEl', rotulo: '', falta: d.parece ? '' : 'Todavía no me llega', opcional: true, icono: 'clock', accion: 'apunte-por-llegar' }] : []),
    ...(deUnGasto && !d.parece ? [{ hoja: 'factura', rotulo: 'Foto', valor: m.adjunto ? 'Guardada' : '', falta: 'Agregar factura', opcional: true, icono: 'camara', accion: 'apunte-archivo' }] : []),
  ];
}

// ── LO QUE SE VE ─────────────────────────────────────────────────

/**
 * Cómo decirlo, con un solo ejemplo para que todo quepa (ADR 375). Los de
 * "Hablar" sirven, menos estos dos: el gasto dice con qué se pagó, y que le presten es al revés.
 */
const _EJEMPLO = { gasto: 'Almuerzo, 18 mil con Nequi', deudas: 'Ana me prestó 80 mil' };
export const ejemploDe = (tipo, lugar) => SECCIONES[lugar]?.ejemplos[0].replace(/^"|"$/g, '')
  ?? _EJEMPLO[tipo] ?? OPCIONES.find(o => _esEsta(o, tipo === 'retiro' ? 'transferir' : tipo, tipo === 'retiro')).ejemplo;

/** El título del +, según dónde se tocó. */
export const tituloDe = lugar => SECCIONES[lugar]?.titulo ?? '¿Qué anotamos?';

/** Qué se puede decir, en la portada. */
export const htmlEjemplo = (tipo, lugar) => `
  <p class="apu-decir"><span class="apu-decir__t">${icon('micro')}Di</span> <span class="apu-decir__que">“${ejemploDe(tipo, lugar)}”</span></p>`;

/** Lo que Finko oyó: se toca para corregirlo, y lo lee otra vez (ADR 338 D8). */
export const htmlDicho = dicho => `
  <button type="button" class="apu-decir apu-dicho" data-action="mano-hoja" data-hoja="dicho" aria-haspopup="dialog">
    <span class="apu-dicho__t">${icon('micro')}Finko oyó</span>
    <span class="apu-dicho__que">“${esc(dicho)}”</span>
    <span class="apu-dicho__corregir">${icon('edit')}Corregir</span>
  </button>`;

export const htmlAMano = () => `<h3 class="apu-mano">${icon('edit')}O llena la factura</h3>`;
export const enlaceALasFormas = () => enlace({ texto: 'Hablar o leer un documento', accion: 'apunte-formas' });

const _icono = tipo => icon(FORMULARIOS[tipo].icono ?? parte(FORMULARIOS[tipo].parte).icono);

/** Los cinco y "Otra cosa", sobre los campos. @param {boolean} [retiro] */
export const htmlOpciones = (tipo, retiro = false) => `
  <div class="apu-opciones" role="group" aria-label="Qué vas a apuntar">${OPCIONES.map(o => `
    <button type="button" class="apu-opcion" data-action="apunte-opcion" data-tipo="${o.tipos[0]}"${o.retiro ? ' data-retiro' : ''} aria-pressed="${_esEsta(o, tipo, retiro)}"><b>${o.nombre}</b></button>`).join('')}
    <button type="button" class="apu-opcion" data-action="mano-cambiar"><b>Otra cosa</b></button>
  </div>`;

/**
 * Todo lo que se puede anotar, para cuando Finko entendió otra cosa (ADR 347 D4).
 * @param {string} tipo
 * @param {boolean} [retiro]
 */
export const htmlQueEs = (tipo, retiro = false) => `
  <div class="que-es">${OPCIONES.map(o => `
    <button type="button" data-es="${o.es}" data-action="apunte-opcion" data-tipo="${o.tipos[0]}"${o.retiro ? ' data-retiro' : ''} aria-pressed="${_esEsta(o, tipo, retiro)}">${icon(o.icono)}<span>${o.nombre}</span></button>`).join('')}
    <button type="button" data-es="otra" data-action="mano-cambiar">${icon('plus')}<span>Otra cosa</span></button>
  </div>`;
/** Bajo la frase que oyó. @param {string} nombre Lo que Finko cree que es. */
export const htmlNoEsEso = nombre => `<p class="apu-es">Finko lo tomó como <b>${nombre.toLowerCase()}</b>.</p><button type="button" class="ano-enlace" data-action="mano-hoja" data-hoja="queEs" aria-haspopup="dialog">Es otra cosa</button>`;

export { htmlFormas };

/** Prestar o que presten: las dos son un préstamo, al revés. */
export const htmlQuienPresto = tipo => `
  <div class="apu-lados" role="group" aria-label="Quién prestó">${[['presto', 'Presté'], ['deudas', 'Me prestaron']].map(([t, texto]) => `
    <button type="button" class="apu-lado" data-action="apunte-opcion" data-tipo="${t}" aria-pressed="${t === tipo}">${t === tipo ? icon('check') : ''}<span>${texto}</span></button>`).join('')}
  </div>`;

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

/**
 * Hablar: Tino detrás del cuadro, con unos ejemplos o lo que va oyendo (ADR 336 D6).
 * @param {string} oido
 * @param {boolean} oye ¿Ya se tocó "Empezar a hablar"? Antes, el micrófono está apagado (ADR 338).
 */
export const htmlOyendo = (oido, oye) => `
  <section class="apu-oye" aria-label="${oye ? 'Te escucho' : 'Puedes decir'}">
    ${htmlTinoSol('oreja', { clase: 'oye-tino' })}
    <div class="apu-oye__cuadro">
      <p class="apu-oye__t oye-franja">${oye ? `${htmlOndas()}<b>Te escucho</b>` : '<b>Puedes decir</b>'}</p>
      <div id="apunte-oido">${htmlLoOido(oido)}</div>
    </div>
  </section>`;
export const htmlLoOido = oido => (oido ? `<p class="ano-oido">${htmlOido(oido)}</p>`
  : `<ul class="apu-ejemplos" role="list">${OPCIONES.map(o => `<li><span class="apu-ejemplos__icono" data-es="${o.es}" aria-hidden="true">${icon(o.icono)}</span><span class="apu-ejemplos__t"><b>“${o.ejemplo}”</b> <small>${o.nombre}</small></span></li>`).join('')}</ul>`);
export const htmlPieOyendo = oye => boton(oye ? { texto: 'Terminar', accion: 'apunte-listo', icono: 'check' } : { texto: 'Empezar a hablar', accion: 'apunte-empezar', icono: 'micro' });

/** En Día a día, donde no están los seis. */
export const htmlOtraCosa = () => enlace({ texto: 'Anotar otra cosa', accion: 'mano-cambiar' });
export const htmlTeclas = () => `<div class="kp-zona apu-teclas">${htmlTecladoFinko({ sistema: false })}</div>`;
