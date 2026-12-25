/**
 * anotar-fijo.js - un pago fijo en "¿Qué anotamos?" (ADR 277): pagar uno que
 * ya existe, contado, hablado o leído de su factura, y agregar uno nuevo. Se
 * guardan ahí mismo.
 *
 * Cada función recibe lo entendido (`a`) y lo que Finko sabe (`d`, el contexto
 * de `ui/anotar.js`) y devuelve la pantalla. A cuál corresponde lo que se
 * contó: `documentos/pago-dicho.js`. Pagar y crear: `compromisos/acciones-fijo.js`.
 */

import { S } from '../core/state.js';
import { bancoAvatar } from '../infra/bancos.js';
import { icon } from '../infra/icons.js';
import { logoEnElNombre, marcaDePago } from '../infra/fila-pago.js';
import { marcaPorId } from '../infra/marcas.js';
import { esFijoEnOtraMoneda, textoEnMoneda } from '../infra/monedas.js';
import { seMuestra } from '../infra/nivel.js';
import { esc, f } from '../infra/utils.js';
import { cambiarFijo, crearFijo, cuentaDelFijo, elQueCubre, fijoPorId, fondoDelPago, pagarFijo } from '../dominio/compromisos/acciones-fijo.js';
import { conArticulo, cuandoSePaga, diaDelMes, fechaLarga, mayuscula, mesDe, nombreDelFijo } from '../dominio/compromisos/fijos-textos.js';
import { cambiaElValor, cuotaDe, fijosDelMes, proximoDespuesDe, situacionDelPago } from '../dominio/compromisos/logic/fijos-mes.js';
import { cambiaCadaMes } from '../dominio/documentos/view.js';
import { problemaDelGasto } from './anotar-datos.js';
import {
  avisoDeMoneda, boton, diaCorto, enlace, htmlAviso, htmlCuanto, htmlDelValor, htmlFicha, htmlFichaDeLaFecha, htmlFichaDeLaMoneda, htmlFichaDelCobro, htmlLineas, htmlNombre,
} from './anotar-vista.js';
import { htmlFichaCuenta } from './fijo-vista.js';

// ── LOS QUE SE PUEDEN PAGAR ──────────────────────────────────────

/** @returns {{ c: object, fecha: string|null, pendiente: boolean, estimado: boolean, pago: object|null }[]} Primero lo que falta este mes, por fecha. */
function _losQueHay(hoyISO, s = S) {
  const m = fijosDelMes({ compromisos: s.compromisos ?? [], gastos: s.gastos ?? [], prefijoMes: hoyISO.slice(0, 7), hoyISO });
  const vistos = new Set();
  const de = (lista, pendiente) => lista.map(x => ({ c: x.c ?? x, fecha: x.fecha ?? null, pendiente, estimado: cambiaElValor(x.c ?? x), pago: x.pago ?? null }));
  return [...de([...m.vencidos, ...m.semana, ...m.despues], true), ...de([...m.noTocan, ...m.pausados, ...m.pagados], false)]
    .filter(x => x.c.activo !== false && !vistos.has(x.c.id) && vistos.add(x.c.id));
}

/** Los fijos como los busca `pago-dicho.js`. */
export const fijosPagables = hoyISO => _losQueHay(hoyISO).map(({ c, pendiente }) => ({
  id: c.id, label: nombreDelFijo(c), monto: Number(c.monto) || 0, categoria: c.categoria ?? null, pendiente,
  marca: marcaDePago(c)?.id ?? null,
}));

/** "hoy", "el viernes 18", "el 5 de diciembre": el día en que se pagó. */
const _elDia = (iso, hoyISO) => { const dia = diaCorto(iso, hoyISO).toLowerCase(); return ['hoy', 'ayer'].includes(dia) ? dia : `el ${dia}`; };

function _cuando({ fecha, pago }, hoyISO) {
  if (pago) return `Se pagó ${_elDia(pago.fecha, hoyISO)}`;
  if (!fecha) return '';
  if (fecha === hoyISO) return 'Es hoy';
  if (fecha < hoyISO) return `Venció el ${fecha.startsWith(hoyISO.slice(0, 7)) ? diaDelMes(fecha) : fechaLarga(fecha, hoyISO)}`;
  return `El ${fecha.startsWith(hoyISO.slice(0, 7)) ? diaDelMes(fecha) : fechaLarga(fecha, hoyISO)}`;
}

function _valorDe({ c, estimado }) {
  if (esFijoEnOtraMoneda(c) && !(c.monto > 0)) return textoEnMoneda(c.montoOriginal, c.moneda);
  return `${estimado || esFijoEnOtraMoneda(c) ? 'Cerca de ' : ''}${f(c.monto)}`;
}

/**
 * Los que se pueden pagar desde "Llenar a mano": primero lo que falta. Uno que
 * cambia cada vez o está en otra moneda llega sin valor: se pregunta.
 * @returns {{ id: string, nombre: string, monto: number|null, cuando: string, son: string, pendiente: boolean }[]}
 */
export const fijosParaPagar = (s, hoyISO) => _losQueHay(hoyISO, s).filter(x => !x.pago).map(x => ({
  id: x.c.id, nombre: nombreDelFijo(x.c), pendiente: x.pendiente, monto: x.estimado || esFijoEnOtraMoneda(x.c) ? null : Number(x.c.monto) || null,
  cuando: x.fecha > hoyISO ? _cuando(x, hoyISO).replace('El', 'Vence el') : _cuando(x, hoyISO), son: _valorDe(x).replace(/^\$/, 'Son $'),
}));

/** Los fijos para tocar el que se pagó. */
const _htmlLista = (lista, d, { conDia = true } = {}) => `
  <ul class="ano-lista juntas" role="list" data-parte="fijos">${lista.map(x => `
    <li><button type="button" class="ano-cual" data-action="anotar-cual" data-id="${esc(x.c.id)}">
      <span class="ano-cual__textos"><b>${logoEnElNombre(marcaDePago(x.c))}${esc(nombreDelFijo(x.c))}</b>${conDia && _cuando(x, d.hoyISO) ? `<span>${_cuando(x, d.hoyISO)}</span>` : ''}</span>
      ${d.ocultos ? '' : `<b class="ano-cual__valor">${esc(_valorDe(x))}</b>`}
    </button></li>`).join('')}
  </ul>`;

const _CUAL = soloValor => (soloValor ? '¿Cuál es?' : '¿Cuál pagaste?');

/** "¿Cuál pagaste?": lo que falta este mes y, si no falta nada, los demás. `sin`: los que no se ofrecen. */
export function hojaCual(d, { sin = [], soloValor = false } = {}) {
  const todos = _losQueHay(d.hoyISO).filter(x => !sin.includes(x.c.id));
  const faltan = todos.filter(x => x.pendiente);
  return {
    titulo: _CUAL(soloValor), cuerpo: _htmlLista(faltan.length ? faltan : todos.filter(x => !x.pago), d),
    pie: `<div class="ano-dias">${boton({ texto: 'Crear pago fijo', accion: 'anotar-poner', datos: { campo: 'tipo', valor: 'fijos' }, principal: false })}${boton({ texto: 'Solo esta vez', accion: 'anotar-poner', datos: { campo: 'tipo', valor: 'gasto' }, principal: false })}</div>`,
  };
}

// ── SIN NADA ESCRITO ─────────────────────────────────────────────

const LOS_PRIMEROS = 3;

/** Los próximos pagos, para un toque. */
export function vacioDelPago(d) {
  const faltan = _losQueHay(d.hoyISO).filter(x => x.pendiente).slice(0, LOS_PRIMEROS);
  return `${faltan.length ? `<section><h3 class="ano-titulo">O toca el que pagaste</h3>${_htmlLista(faltan, d, { conDia: false })}</section>` : ''}`;
}

const _comoSePaga = (parteDe, dibujo, titulo, texto) => `
      <li data-parte="${parteDe}"><span class="ano-logo" aria-hidden="true">${icon(dibujo)}</span><span class="ano-cual__textos"><b>${titulo}</b><span>${texto}</span></span></li>`;

/** Dónde va una compra a cuotas: así no queda anotada dos veces. */
export const vacioDelNuevo = () => `
    <section><h3 class="ano-titulo">¿Es una compra a cuotas?</h3>
      <ul class="ano-compra" role="list">
        ${_comoSePaga('fijos', 'bolsa', 'La pagas aparte', 'Va aquí, como la nevera con el almacén.')}
        ${_comoSePaga('deudas', 'deudas', 'Con tarjeta de crédito', 'Va en Deudas, dentro de la tarjeta.')}
      </ul>
    </section>`;

// ── PAGAR UNO QUE YA EXISTE ──────────────────────────────────────

/** Lo que hay que saber de ese pago: cuánto, con qué y a cuál mes va. */
function _delPago(a, d) {
  const c = fijoPorId(a.fijoId);
  const s = situacionDelPago(c, S.gastos ?? [], { hoyISO: d.hoyISO });
  const fecha = s.estado === 'pagado' ? s.vuelve : s.fecha ?? s.vuelve ?? null;
  const cuenta = a.cuentaId === '' ? null : d.cuentas.find(x => x.id === a.cuentaId) ?? cuentaDelFijo(c);
  return {
    c, s, fecha, cuenta, cuentaId: a.cuentaId === '' || !d.cuentas.length ? null : cuenta?.id ?? '',
    monto: a.monto ?? (a.enMoneda || s.estimado || s.estado === 'pagado' ? null : Number(c.monto) || null),
  };
}

/** "Luz de enero"; de una quincena, "Clases del 15 de enero". */
function _nombreDelPago(c, fecha, hoyISO) {
  const nombre = nombreDelFijo(c);
  if (!fecha) return nombre;
  return ['Semanal', 'Quincenal', 'Diario'].includes(c.frecuencia) ? `${nombre} del ${fechaLarga(fecha, hoyISO)}` : `${nombre} de ${mesDe(fecha)}`;
}

/** A cuál mes va ese pago, antes de guardarlo: "Arriendo de diciembre. Se guarda en Fijos". `siguiente`: el de este mes ya está pagado. */
export function aCualMesVa(a, d) {
  const { c, s, fecha } = _delPago(a, d);
  const nombre = _nombreDelPago(c, s.estado === 'pagado' ? s.pago.vence ?? s.pago.fecha : fecha, d.hoyISO);
  if (s.estado !== 'pagado') return { siguiente: false, texto: `${nombre}. Se guarda en Fijos, no en Día a día.` };
  const ella = _esElla(c);
  return { siguiente: true, texto: `${mayuscula(conArticulo(nombre))} ya está ${ella ? 'pagada' : 'pagado'}. ${fecha ? `Si guardas, queda como ${ella ? 'la' : 'el'} de ${mesDe(fecha)}.` : ''}`.trim() };
}

const _esElla = c => conArticulo(nombreDelFijo(c)).startsWith('la ');

const _cabeza = (rotulo, cambiar, dicho) => `
    <div class="ano-tarjeta__cabeza"><span class="parte-icono" aria-hidden="true">${icon('recurring')}</span><span>${rotulo}</span><button type="button" class="ano-tarjeta__cambiar" data-action="anotar-hoja" data-hoja="${cambiar}" aria-haspopup="dialog" aria-label="${dicho}">Cambiar</button></div>`;

/** Una pregunta con sus respuestas, en la tarjeta de los fijos. */
const _pregunta = (titulo, cuerpo) => `
  <section class="ano-tarjeta ano-pregunta" data-parte="fijos" aria-label="${esc(titulo)}">
    <div class="ano-tarjeta__cabeza"><span class="parte-icono" aria-hidden="true">${icon('recurring')}</span><h3>${esc(titulo)}</h3></div>
    ${cuerpo}
  </section>`;

const _respuesta = (accion, datos, titulo, texto) => `
      <li><button type="button" class="ano-cual" data-action="${accion}"${Object.entries(datos).map(([k, v]) => ` data-${k}="${esc(v)}"`).join('')}><span class="ano-cual__textos"><b>${titulo}</b><span>${texto}</span></span>${icon('chevron-right')}</button></li>`;

function _preguntarCual(a, d) {
  const lista = _losQueHay(d.hoyISO).filter(x => a.cuales.includes(x.c.id));
  const cual = _CUAL(a.soloValor);
  return {
    titulo: 'Tu pago', decir: cual, pie: [],
    cuerpo: _pregunta(cual, `${_htmlLista(lista, d)}<ul class="ano-lista juntas" role="list">${_respuesta('anotar-hoja', { hoja: 'cual' }, 'Otro pago', 'No es ninguno de estos')}</ul>`),
  };
}

function _noExiste(a, d) {
  const hay = _losQueHay(d.hoyISO).length > 0;
  const titulo = a.nombre ? `No tienes “${a.nombre}” en tus pagos fijos` : 'No encontramos ese pago en tus fijos';
  return {
    titulo: 'Tu pago', decir: `${titulo}.`,
    cuerpo: _pregunta(titulo, '<p class="ano-tarjeta__detalle">Si lo pagas seguido, créalo y queda pagado de una vez.</p>')
      + (hay ? enlace({ texto: 'Es otro que ya tengo', accion: 'anotar-hoja', datos: { hoja: 'cual' } }) : ''),
    pie: [
      { texto: 'Solo esta vez', accion: 'anotar-poner', datos: { campo: 'tipo', valor: 'gasto' }, principal: false },
      { texto: 'Crear pago fijo', accion: 'anotar-poner', datos: { campo: 'tipo', valor: 'fijos' } },
    ],
  };
}

function _yaPagado({ c, s, fecha }, d) {
  const ella = _esElla(c);
  const cuenta = (S.cuentas ?? []).find(x => x.id === s.pago.cuentaId);
  const titulo = `${mayuscula(conArticulo(_nombreDelPago(c, s.pago.vence ?? s.pago.fecha, d.hoyISO)))} ya está ${ella ? 'pagada' : 'pagado'}`;
  const cuanto = d.ocultos ? 'Lo pagaste' : `Fueron ${f(s.pago.monto)}`;
  return {
    titulo: 'Tu pago fijo', decir: `${titulo}.`,
    cuerpo: htmlAviso(titulo, `${cuanto}${cuenta ? ` con ${cuenta.nombre}` : ''}, ${_elDia(s.pago.fecha, d.hoyISO)}. No ${ella ? 'la' : 'lo'} sumamos otra vez.`)
      + enlace({ texto: 'Era otro pago', accion: 'anotar-hoja', datos: { hoja: 'cual' } }),
    pie: [
      ...(fecha ? [{ texto: `Es ${ella ? 'la' : 'el'} de ${mesDe(fecha)}`, accion: 'anotar-poner', datos: { campo: 'siguiente', valor: '1' }, principal: false }] : []),
      { texto: `${ella ? 'Dejarla' : 'Dejarlo'} así`, accion: 'anotar-cerrar' },
    ],
  };
}

/**
 * ¿Solo se guarda cuánto llegó? En el + de Fijos nadie ha dicho que lo pagó:
 * pagarlo está en el fijo (ADR 298).
 */
const _soloElValor = (a, { s, monto }) => Boolean(a.soloValor) && !a.enMoneda && s.estado !== 'pagado' && Boolean(s.fecha) && monto > 0;
const _yaTieneEseValor = ({ c, s, monto }) => !s.estimado && monto === Number(c.monto);

/**
 * La pantalla de un pago fijo: la tarjeta para guardarlo o, si falta algo por
 * saber, la pregunta.
 * @returns {{ titulo: string, cuerpo: string, pie: object[], decir: string }}
 */
export function pantallaDelPago(a, d) {
  if (!fijoPorId(a.fijoId)) return a.cuales?.length ? _preguntarCual(a, d) : _noExiste(a, d);
  const p = _delPago(a, d);
  if (p.s.estado === 'pagado' && !a.siguiente) return _yaPagado(p, d);
  const nombre = _nombreDelPago(p.c, p.fecha, d.hoyISO);
  const fichas = _soloElValor(a, p) ? [] : [
    d.cuentas.length ? htmlFichaCuenta({ cuenta: p.cuenta, porFuera: p.cuentaId === null, accion: 'anotar-hoja' }) : '', htmlFichaDeLaFecha(a, { hoyISO: d.hoyISO }),
    htmlFicha(d.adjunto ? 'foto' : 'archivo', `${icon(d.adjunto ? 'check' : 'camara')}<span>${d.adjunto ? 'Con factura' : 'Factura'}</span>`, { flecha: false, contorno: !d.adjunto }),
    a.enMoneda && p.monto > 0 ? htmlFichaDelCobro(a.enMoneda) : '',
  ];
  return {
    titulo: 'Tu pago fijo', pie: pieDelPago(a, d), decir: p.monto > 0 ? `${nombre}, ${a.enMoneda?.estimado ? 'cerca de ' : ''}${f(p.monto)}.` : `${nombre}. Falta cuánto fue.`,
    cuerpo: `
  <section class="ano-tarjeta" data-parte="fijos" aria-label="Pago fijo que ya tienes">
    ${_cabeza('Pago fijo que ya tienes', 'cual', a.soloValor ? 'Cambiar cuál es' : 'Cambiar cuál pagaste')}
    ${htmlCuanto({ ...a, monto: p.monto }, d)}
    <p class="ano-nombre"><span>${logoEnElNombre(marcaDePago(p.c))}${esc(nombre)}</span></p>
    ${fichas.length ? `<div class="ano-fichas">${fichas.join('')}</div>` : ''}
  </section>
  <div id="anotar-si">${siSeGuardaElPago(a, d)}</div>`,
  };
}

/** La cuenta que no alcanza, o null. */
const _noAlcanza = (monto, cuentaId, d) => {
  const problema = cuentaId ? problemaDelGasto({ monto, cuentaId }, { cuentas: d.cuentas, gastos: [], repetidoVisto: true }) : null;
  return problema?.tipo === 'alcanza' ? problema : null;
};

const _avisoNoAlcanza = (problema, d) => htmlAviso(`En ${problema.cuenta.nombre} ${d.ocultos ? 'no alcanza' : `tienes ${f(Math.max(0, problema.cuenta.saldo))}`}`, `Te faltan ${f(problema.falta)}. ¿Pagaste con otra cuenta?`);

/** El aviso y las líneas de cómo quedan la cuenta y el fondo. */
function _comoQueda(monto, cuenta, d, cerca = false) {
  if (!cuenta) return [];
  const fondo = fondoDelPago(monto);
  return [
    { icono: 'cuentas', html: d.ocultos ? 'Tus saldos siguen ocultos.' : `En ${esc(cuenta.nombre)} ${cerca ? 'te quedarían cerca de' : 'te quedan'} <b>${esc(f((Number(cuenta.saldo) || 0) - monto))}</b>.` },
    ...(fondo ? [{ icono: 'alert', aviso: true, html: d.ocultos ? 'Este pago usa tu fondo.' : `Usa <b>${esc(f(fondo.usa))}</b> de tu fondo. Quedaría en ${esc(f(fondo.queda))}.` }] : []),
  ];
}

const _bancoSinAnotar = a => (a.bancoNuevo && !a.cuentaDicha ? [{ icono: 'info', html: `No tienes una cuenta de ${esc(a.bancoNuevo)}. Revisa con cuál pagaste.` }] : []);

/** ADR 257: la factura de una cuenta que cambia (internet, celular) deja su valor nuevo. */
const _valorNuevo = (c, monto, d) => Boolean(d.leido) && cambiaCadaMes(c, d.leido.interpretacion) && monto !== Number(c.monto);

export function siSeGuardaElPago(a, d) {
  const p = _delPago(a, d);
  const { c, fecha, monto, cuenta, cuentaId } = p;
  if (!(monto > 0)) return '';
  if (_soloElValor(a, p)) {
    const ya = _yaTieneEseValor(p);
    return htmlLineas(ya ? '' : 'Si lo guardas', [{ icono: 'recurring', html: `${ya ? 'Ya tiene ese valor en Fijos.' : 'Queda su valor en Fijos, sin pagar.'} Cuando lo pagues, lo marcas ahí.` }]);
  }
  const problema = _noAlcanza(monto, cuentaId, d);
  if (problema) return _avisoNoAlcanza(problema, d);
  const cuota = cuotaDe(c, fecha);
  return htmlDelValor(a, d) + htmlLineas('Si lo guardas', [
    ..._bancoSinAnotar(a), ..._comoQueda(monto, cuentaId ? cuenta : null, d, a.enMoneda?.estimado),
    ...(cuota ? [{ icono: 'check', html: `Es la cuota ${cuota.n} de ${cuota.total}.` }] : []),
    { icono: 'recurring', html: 'Queda en Fijos. No se suma en Día a día.' },
  ]);
}

function _pieConCuenta(monto, cuentaId, d, guardar) {
  const problema = _noAlcanza(monto, cuentaId, d);
  if (!problema) return [guardar];
  const corregir = { texto: `Corregir lo que tienes en ${problema.cuenta.nombre}`, accion: 'anotar-hoja', datos: { hoja: 'saldo' }, principal: false };
  return [corregir, problema.usar
    ? { texto: `Usar ${problema.usar.nombre}`, accion: 'anotar-poner', datos: { campo: 'cuentaId', valor: problema.usar.id } }
    : { texto: 'Elegir con qué pagaste', accion: 'anotar-hoja', datos: { hoja: 'cuenta' } }];
}

export function pieDelPago(a, d) {
  const p = _delPago(a, d);
  const { s, monto, cuentaId } = p;
  if (_soloElValor(a, p)) return [_yaTieneEseValor(p) ? { texto: 'Listo', accion: 'anotar-cerrar' } : { texto: 'Guardar el valor', accion: 'anotar-pagar-despues' }];
  const pie = _pieConCuenta(monto, cuentaId, d, { texto: 'Guardar pago', accion: 'anotar-guardar' });
  // Se leyó la factura de uno que cambia: puede que todavía no se haya pagado.
  return d.leido && s.estimado && s.fecha && monto > 0 ? [...pie, { texto: 'Guardar el valor y pagar después', accion: 'anotar-pagar-despues', enlace: true }] : pie;
}

/** Deja en el fijo lo que llegó, con su factura y sin pagarlo. @param {() => string|null} factura Guarda la foto y da su id. */
export function guardarElValor(a, d, factura) {
  const { c, s, monto } = _delPago(a, d);
  const adjuntoId = factura();
  return { id: c.id, deshacer: cambiarFijo(c.id, { monto, valorDe: s.fecha, ...(adjuntoId ? { factura: { vence: s.fecha, adjuntoId } } : {}) }) };
}

/**
 * Guarda el pago.
 * @param {() => string|null} factura Guarda la factura y da su id.
 * @returns {{ falta: 'monto'|'cuenta' } | { id: string, cuentaId: string|null, fondo: object|null, deshacer: () => void }}
 */
export function guardarElPago(a, d, factura) {
  const { c, monto, cuentaId } = _delPago(a, d);
  if (!(monto > 0)) return { falta: 'monto' };
  if (cuentaId === '' || _noAlcanza(monto, cuentaId, d)) return { falta: 'cuenta' };
  const fondo = cuentaId ? fondoDelPago(monto) : null;
  const { deshacer } = pagarFijo({ id: c.id, monto, cuentaId, fecha: a.fecha, adjuntoId: factura(), valorNuevo: _valorNuevo(c, monto, d), enMoneda: a.enMoneda });
  return { id: c.id, cuentaId, fondo, deshacer };
}

/** La cuenta que muestra la tarjeta, aunque la persona no la haya dicho. */
export const cuentaDelPago = (a, d) => (a.tipo === 'pago-fijo' ? _delPago(a, d).cuentaId : _cuentaDelNuevo(a, d));
export const montoDelPago = (a, d) => (a.tipo === 'pago-fijo' ? _delPago(a, d).monto : a.monto);

/** La factura leída, en lugar de la caja. */
export function htmlFacturaLeida({ interpretacion, propuesta, nuevoFijo }, hoyISO, esPdf) {
  const de = (marcaPorId(nuevoFijo?.marca)?.nombre ?? propuesta?.compra?.negocio) || interpretacion.establecimiento?.valor;
  const fecha = interpretacion.fecha?.valor;
  return `
  <div class="ano-caja ano-caja--leida">
    <p class="ano-caja__de">${icon('check')}<b>${de ? `Factura de ${esc(de)}` : 'Factura leída'}</b></p>
    ${fecha ? `<p class="ano-caja__mensaje">Factura del ${fechaLarga(fecha, hoyISO)}</p>` : ''}
    <div class="ano-caja__pie">
      <button type="button" class="ano-caja__boton" data-action="anotar-hoja" data-hoja="archivo" aria-haspopup="dialog">Leer otra</button>
      <button type="button" class="ano-caja__boton" data-action="anotar-hoja" data-hoja="foto" aria-haspopup="dialog">${esPdf ? 'Ver el archivo' : 'Ver la foto'}</button>
    </div>
  </div>`;
}

// ── AGREGAR UNO NUEVO ────────────────────────────────────────────

const _comoFijo = a => ({ tipo: 'fijo', activo: true, frecuencia: a.frecuencia ?? 'Mensual', diaPago: a.diaPago, fechaInicio: a.fechaInicio ?? null });
/** El primer día que le toca. */
const _primero = (a, hoyISO) => a.fechaInicio ?? proximoDespuesDe(_comoFijo(a), [], '', hoyISO);
/** Si ya se pagó uno, hace falta saber con qué; si no, es solo una ayuda. */
const _cuentaDelNuevo = (a, d) => (a.cuentaId === '' || (!d.cuentas.length && a.yaPago) ? null : a.cuentaId || (d.cuentas.length === 1 ? d.cuentas[0].id : ''));

/** Con qué se paga una compra a cuotas: aparte va en Fijos; con tarjeta, en Deudas. */
const _preguntarComo = () => ({
  titulo: 'Tu compra', decir: '¿Cómo la pagas?', pie: [],
  cuerpo: _pregunta('¿Cómo la pagas?', `<ul class="ano-lista juntas" role="list">
      ${_respuesta('anotar-poner', { campo: 'aparte', valor: '1' }, 'Aparte, al almacén', 'Va en Fijos, como la nevera')}
      ${_respuesta('anotar-compra-tarjeta', {}, 'Con tarjeta de crédito', 'Va en Deudas, dentro de la tarjeta')}
    </ul>`) + htmlLineas('', [{ icono: 'info', html: 'Así no queda anotada dos veces.' }]),
});

/** Lo que en Colombia siempre se cobra en pesos: no se ofrece otra moneda. */
const _EN_PESOS = ['Arriendo', 'Administración', 'Servicios públicos', 'Internet y TV', 'Celular'];

export function pantallaDelNuevo(a, d) {
  if (a.cuotas > 1 && !a.aparte) return _preguntarComo();
  const cuenta = d.cuentas.find(c => c.id === _cuentaDelNuevo(a, d));
  const compra = a.cuotas > 1;
  const nombre = a.nombre || 'Pago fijo';
  const contenido = cuenta ? `${bancoAvatar(cuenta.banco, cuenta.icono)}<span>${esc(cuenta.nombre)}</span>` : `${icon('cuentas')}<span>${a.cuentaId === '' ? 'Con otra cuenta' : a.yaPago ? '¿Con qué pagaste?' : '¿Con qué lo pagas?'}</span>`;
  const rotulo = compra ? 'Compra a cuotas' : 'Pago fijo nuevo';
  return {
    titulo: compra ? 'Tu compra' : 'Tu pago fijo', pie: pieDelNuevo(a, d), decir: a.monto > 0 ? `${nombre}, ${a.enMoneda?.estimado ? 'cerca de ' : ''}${f(a.monto)}.` : `${nombre}. Falta cuánto es.`,
    cuerpo: `
  <section class="ano-tarjeta" data-parte="fijos" aria-label="${rotulo}">
    ${_cabeza(rotulo, 'parte', 'Cambiar dónde va')}
    ${htmlCuanto(a, d, compra ? '¿De cuánto es la cuota?' : '¿Cuánto es?')}
    ${htmlNombre(a.nombre, 'Pago sin nombre')}
    <div class="ano-fichas">
      ${d.cuentas.length ? htmlFicha('cuenta', contenido) : ''}
      ${htmlFicha('cuando', `${icon('agenda')}<span>${esc(cuandoSePaga(_comoFijo(a), _primero(a, d.hoyISO)))}</span>`)}
      ${compra ? htmlFicha('cuotas', `<span>${a.cuotas} cuotas</span>`) : a.enMoneda || (seMuestra('otra-moneda') && !_EN_PESOS.includes(a.categoria)) ? htmlFichaDeLaMoneda(a.enMoneda?.moneda) : ''}
      ${a.enMoneda && a.yaPago && a.monto > 0 ? htmlFichaDelCobro(a.enMoneda) : ''}
    </div>
  </section>
  ${d.pregunta ?? ''}
  <div id="anotar-si">${avisoDeMoneda(a)}${siSeGuardaElNuevo(a, d)}</div>`,
  };
}

export function siSeGuardaElNuevo(a, d) {
  const cuentaId = _cuentaDelNuevo(a, d);
  const problema = a.yaPago ? _noAlcanza(a.monto, cuentaId, d) : null;
  if (problema) return _avisoNoAlcanza(problema, d);
  const repetido = _losQueHay(d.hoyISO).find(x => nombreDelFijo(x.c).toLowerCase() === String(a.nombre).toLowerCase());
  const lineas = [];
  if (repetido) lineas.push({ icono: 'alert', aviso: true, html: `Ya tienes “${esc(nombreDelFijo(repetido.c))}” en tus pagos fijos.` });
  lineas.push(..._bancoSinAnotar(a));
  if (a.monto > 0 && a.yaPago) lineas.push(..._comoQueda(a.monto, d.cuentas.find(c => c.id === cuentaId), d, a.enMoneda?.estimado));
  if (a.cuotas > 1 && a.monto > 0) lineas.push({ icono: 'check', html: `Son ${a.cuotas} cuotas de ${esc(f(a.monto))}: <b>${esc(f(a.monto * a.cuotas))}</b> en total.` });
  lineas.push(d.cadaMes ? { icono: 'recurring', html: 'Queda pagado en Fijos. No se suma en Día a día.' } : { icono: 'agenda', html: 'Lo verás en Inicio unos días antes' });
  return htmlDelValor(a, d) + htmlLineas('Si lo guardas', lineas)
    + (typeof a.yaPago === 'boolean' && !d.cadaMes ? `<label class="ano-casilla"><input type="checkbox" id="anotar-ya-pago"${a.yaPago ? ' checked' : ''} /><span>Ya pagué ${a.cuotas > 1 ? 'la primera cuota' : 'el primero'}</span></label>` : '')
    + (d.nivel === 'principiante' ? '' : enlace({ texto: 'Ver todos los datos', accion: 'anotar-formulario' }));
}

export function pieDelNuevo(a, d) {
  return _pieConCuenta(a.yaPago ? a.monto : 0, a.yaPago ? _cuentaDelNuevo(a, d) : '', d, { texto: a.cuotas > 1 ? 'Guardar compra' : 'Guardar pago fijo', accion: 'anotar-guardar' });
}

/**
 * Crea el fijo y, si ya se pagó, lo deja pagado.
 * @param {() => string|null} factura Guarda la factura y da su id.
 * @returns {{ falta: 'monto'|'nombre'|'cuenta' } | { titulo: string, detalle: string, deshacer: () => void }}
 */
export function guardarElNuevo(a, d, factura) {
  if (!(a.monto > 0) && !(a.enMoneda && !a.yaPago)) return { falta: 'monto' };
  if (!a.nombre) return { falta: 'nombre' };
  const cuentaId = _cuentaDelNuevo(a, d);
  if (a.yaPago && (cuentaId === '' || _noAlcanza(a.monto, cuentaId, d))) return { falta: 'cuenta' };
  // Lo pagado ayer es el primero: si no, cubriría el del mes que viene.
  const desde = d.cadaMes ? elQueCubre(a.fecha, a) : a.fechaInicio ?? (a.yaPago && Number(a.fecha.slice(8)) === a.diaPago ? a.fecha : null);
  const { id, deshacer } = crearFijo({
    nombre: a.nombre, monto: a.monto, frecuencia: a.frecuencia, diaPago: a.diaPago, categoria: a.categoria, marca: a.marca, conSuNombre: a.conSuNombre,
    automatico: Boolean(a.automatico && cuentaId), montoVariable: a.cambia, cuentaId: cuentaId || null, cuotasTotal: a.cuotas > 1 ? a.cuotas : null, fechaInicio: desde, enMoneda: a.enMoneda,
  });
  const c = fijoPorId(id);
  const pago = a.yaPago ? pagarFijo({ id, monto: a.monto, cuentaId, fecha: a.fecha, adjuntoId: factura(), enMoneda: a.enMoneda }) : null;
  const proximo = proximoDespuesDe(c, S.gastos ?? [], '', d.hoyISO);
  const foto = a.yaPago ? null : factura();
  if (foto && proximo) cambiarFijo(id, { factura: { vence: situacionDelPago(c, S.gastos ?? [], { hoyISO: d.hoyISO }).fecha ?? proximo, adjuntoId: foto } });
  return {
    id, titulo: `${pago ? 'Agregaste y pagaste' : 'Agregaste'} ${conArticulo(nombreDelFijo(c))}`, detalle: `${pago && proximo ? `Vuelve el ${fechaLarga(proximo, d.hoyISO)}` : cuandoSePaga(c, proximo)}.`,
    deshacer: () => { pago?.deshacer(); deshacer(); },
  };
}
