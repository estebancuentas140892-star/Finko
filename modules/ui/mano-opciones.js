/**
 * mano-opciones.js - lo que el + pregunta en cada sección (ADR 292): con qué
 * se pagó en Día a día, pagar o crear en Fijos, abonar o agregar en Deudas y
 * qué incluye un límite. Lo usan "¿Qué anotamos?" y "¿Qué es?". Puro.
 *
 * Las respuestas llegan a "Llenar a mano" en los `data-*` de su botón
 * (`loQueYaDijo`).
 */

import { SUBCATEGORIAS_GASTO, TARJETA_PREFIJO } from '../core/constants.js';
import { bancoAvatar } from '../infra/bancos.js';
import { logoEnElNombre, marcaPorNombre } from '../infra/fila-pago.js';
import { icon } from '../infra/icons.js';
import { esc } from '../infra/utils.js';

/**
 * @typedef {object} Lugar
 * @property {string} tipo      El formulario de mano-tipos.js.
 * @property {string} titulo
 * @property {string[]} ejemplos
 * @property {Array<'voz'|'camara'|'subir'|'archivo'|'mensaje'>} formas  La primera es la principal.
 * @property {string} [archivo] Cómo se llama ahí la foto o el PDF.
 */

/** @type {Readonly<Record<string, Lugar>>} */
export const LUGARES = Object.freeze({
  gast: {
    tipo: 'gasto', titulo: '¿En qué gastaste?', formas: ['voz', 'camara', 'subir', 'mensaje'],
    ejemplos: ['"Almuerzo 18 mil"', '"Ayer, taxi 16.800"', '"Mercado, 186 mil con Bancolombia"'],
  },
  fijos: {
    tipo: 'fijos', titulo: '¿Qué pago fijo es?', formas: ['archivo', 'voz', 'mensaje'], archivo: 'Foto o PDF de la factura',
    ejemplos: ['"Pagué la luz, 95 mil"', '"Internet, 120 mil cada 6"', '"Pagué el arriendo ayer"'],
  },
  deudas: {
    tipo: 'deudas', titulo: '¿Qué deuda es?', formas: ['voz', 'archivo', 'mensaje'], archivo: 'Extracto o comprobante',
    ejemplos: ['"Aboné 200 mil a la tarjeta"', '"Le debo 300 mil a mi hermana"', '"Un crédito de 5 millones a 24 cuotas"'],
  },
  presupuesto: {
    tipo: 'presupuesto', titulo: '¿Cuál es tu límite?', formas: ['voz'],
    ejemplos: ['"Máximo 300 mil en restaurantes"', '"No más de 150 mil en ropa"'],
  },
});

/** Lo que es de cada lugar: lo demás se guarda en otra parte y se dice. */
const _ES_DE = { gast: ['gasto'], fijos: ['fijos', 'pago-fijo'], deudas: ['deudas', 'abono'], presupuesto: ['presupuesto'] };
/** ¿Lo que se contó es de otra sección? */
export const esDeOtroLugar = (tipo, lugar) => Boolean(LUGARES[lugar]) && !_ES_DE[lugar].includes(tipo);

/** Los tipos que preguntan algo antes del formulario. */
export const tieneOpciones = tipo => ['fijos', 'deudas', 'presupuesto'].includes(tipo);

/** Las clases de pago fijo y cómo se pregunta cada una. */
export const CLASES_FIJO = Object.freeze({
  servicio: { nombre: 'Servicio', icono: 'lightbulb', que: '¿Qué servicio es?', ejemplo: 'Luz' },
  suscripcion: { nombre: 'Suscripción', icono: 'recurring', que: '¿Qué suscripción es?', ejemplo: 'Netflix' },
  arriendo: { nombre: 'Arriendo', icono: 'home', que: '¿Qué arriendas?', ejemplo: 'El apartamento' },
  otro: { nombre: 'Otro pago', icono: 'agenda', que: '¿Qué pagas?', ejemplo: 'Gimnasio' },
});

/** A quién se le debe. La tarjeta solo llega de una frase: se agrega en Mis cuentas. */
export const A_QUIEN = Object.freeze({
  banco: { nombre: 'Banco', ficha: 'Un banco', icono: 'cuentas', que: '¿Cuál banco es?', ejemplo: 'Banco de Bogotá', sub: 'Un crédito o un préstamo' },
  tienda: { nombre: 'Almacén o tienda', ficha: 'Un almacén o una tienda', icono: 'bolsa', que: '¿Cuál almacén o tienda es?', ejemplo: 'Tienda de don Luis', sub: 'Algo a cuotas o fiado' },
  otra: { nombre: 'Otra', ficha: 'Otra entidad', icono: 'doc', que: '¿A quién le debes?', ejemplo: 'La universidad', sub: 'Una cooperativa, la universidad' },
  persona: { nombre: 'Familia, un amigo o un vecino', ficha: 'Una persona', icono: 'personales', que: '¿A quién le debes?', ejemplo: 'Ana', sub: 'Familia, un amigo o un vecino' },
  tarjeta: { nombre: 'Tarjeta de crédito', ficha: 'Una tarjeta de crédito', icono: 'deudas', que: '¿Cuál tarjeta es?', ejemplo: 'Tarjeta Davivienda', sub: '' },
});

/** ¿Esa categoría tiene partes que puedan llevar su límite? */
export const tienePartes = categoria => SUBCATEGORIAS_GASTO.some(h => h.categorias.includes(categoria));

// ── LAS PIEZAS ───────────────────────────────────────────────────

const _datos = con => Object.entries(con).filter(([, v]) => v !== undefined && v !== null && v !== '').map(([k, v]) => ` data-${k}="${esc(v)}"`).join('');
const _icono = dibujo => `<span class="parte-icono" aria-hidden="true">${icon(dibujo)}</span>`;
const _teja = (tipo, con, imagen, texto, sub = '') => `
  <button type="button" class="mano-teja" data-action="mano-abrir" data-tipo="${tipo}"${_datos(con)}>${imagen}<span class="mano-textos"><b>${texto}</b>${sub ? `<span>${sub}</span>` : ''}</span></button>`;
const _titulo = texto => `<h3 class="ano-titulo">${texto}</h3>`;
const _seccion = (...partes) => `<section class="mano-elegir">${partes.join('')}</section>`;

/** Lo que ya existe, para tocarlo. */
const _fila = (accion, con, dibujo, nombre, sub) => `
    <li><button type="button" class="mano-opcion" data-action="${accion}"${_datos(con)}>
      ${_icono(dibujo)}<span class="mano-textos"><b>${logoEnElNombre(marcaPorNombre(nombre))}${esc(nombre)}</b><span>${sub}</span></span>${icon('chevron-right')}
    </button></li>`;
const _lista = filas => `<ul class="mano-filas" role="list">${filas.join('')}</ul>`;

/** Las dos cosas que se pueden hacer: la marcada muestra lo suyo debajo. */
const _dos = (tipo, elegida, opciones) => `
  <div class="mano-dos" role="group" aria-label="Qué vas a hacer">${opciones.map(([id, dibujo, texto]) => `
    <button type="button" class="mano-dos__una" data-action="mano-opcion" data-tipo="${tipo}" data-cual="${id}" aria-pressed="${id === elegida}">
      <span class="mano-teja__cab">${_icono(dibujo)}${id === elegida ? `<span class="mano-listo" aria-hidden="true">${icon('check')}</span>` : ''}</span><b>${texto}</b>
    </button>`).join('')}
  </div>`;

// ── CADA SECCIÓN ─────────────────────────────────────────────────

function _gasto({ cuentas, tarjetas, plata }) {
  if (!cuentas.length && !tarjetas.length) return '';
  const tejas = cuentas.map(c => _teja('gasto', { 'cuenta-id': c.id }, bancoAvatar(c.banco, c.icono), esc(c.nombre), esc(plata(Math.max(0, Number(c.saldo) || 0)))));
  tejas.push(...tarjetas.map(t => _teja('gasto', { 'cuenta-id': TARJETA_PREFIJO + t.id }, _icono('deudas'), esc(tarjetas.length > 1 ? t.descripcion || 'Tu tarjeta' : 'Tu tarjeta'), 'Se suma a tu deuda')));
  return _seccion(_titulo('¿Con qué pagaste?'), `<div class="mano-tejas">${tejas.join('')}</div>`);
}

function _fijos({ fijos }, elegida) {
  const cual = elegida || (fijos.length ? 'pagar' : 'crear');
  const abajo = cual === 'pagar'
    ? _seccion(_titulo('¿Cuál pagaste?'), fijos.length ? _lista(fijos.map(x => _fila('mano-pagar-fijo', { id: x.id }, 'agenda', x.nombre, esc(x.sub)))) : '<p class="mano-nada">Todavía no tienes pagos fijos. Crea el primero.</p>')
    : _seccion(_titulo('¿Qué quieres crear?'), `<div class="mano-tejas">${Object.entries(CLASES_FIJO).map(([id, c]) => _teja('fijos', { clase: id }, _icono(c.icono), c.nombre)).join('')}</div>`);
  return _dos('fijos', cual, [['pagar', 'saldo', 'Pagar uno que ya tengo'], ['crear', 'plus', 'Crear uno nuevo']]) + abajo;
}

const _DIBUJO_DEUDA = { 'deuda-personal': 'personales', tarjeta: 'deudas' };

function _deudas({ deudas, plata }, elegida) {
  const cual = elegida || (deudas.length ? 'abonar' : 'agregar');
  const quien = id => _teja('deudas', { 'a-quien': id }, _icono(A_QUIEN[id].icono), A_QUIEN[id].nombre);
  const abajo = cual === 'abonar'
    ? _seccion(_titulo('¿Cuál pagaste?'), deudas.length
      ? _lista(deudas.map(x => _fila('mano-abrir', { tipo: 'abono', id: x.id, monto: Math.min(x.cuota, x.debe) || '' }, _DIBUJO_DEUDA[x.clase] ?? 'cuentas', x.nombre, `Debes ${esc(plata(x.debe))}${x.cuota ? `. ${x.clase === 'tarjeta' ? 'Mínimo' : 'Cuota'} ${esc(plata(x.cuota))}` : ''}`)))
      : '<p class="mano-nada">No tienes deudas anotadas.</p>')
    : _seccion(
      _titulo('¿A quién le debes?'), '<h4 class="mano-grupo">A una entidad</h4>',
      `<div class="mano-tejas">${['banco', 'tienda', 'otra'].map(quien).join('')}</div>`,
      '<h4 class="mano-grupo">A una persona</h4>', quien('persona'),
      `<p class="mano-nada">¿Es una tarjeta de crédito? <button type="button" class="ano-enlace" data-action="mano-ir" data-a="tc-agregar">Agrégala en Mis cuentas</button></p>`,
    );
  return _dos('deudas', cual, [['abonar', 'saldo', 'Abonar'], ['agregar', 'plus', 'Agregar una deuda']]) + abajo;
}

const _limite = () => _seccion(_titulo('¿Qué incluye el límite?'), `<div class="mano-tejas">
  ${[['', 'presupuesto', 'Toda la categoría', 'Todo lo que gastas en ella'], ['1', 'analisis', 'Solo una parte', 'Por ejemplo, los domicilios']].map(([parte, dibujo, titulo, sub]) => `
  <button type="button" class="mano-teja mano-teja--alta" data-action="mano-abrir" data-tipo="presupuesto" data-solo-parte="${parte}">${_icono(dibujo)}<b>${titulo}</b><span>${sub}</span></button>`).join('')}</div>`);

const _DE = { gasto: ['gast', _gasto], fijos: ['fijos', _fijos], deudas: ['deudas', _deudas], presupuesto: ['presupuesto', _limite] };

/**
 * Lo que se pregunta antes del formulario.
 * @param {string} tipo  gasto, fijos, deudas o presupuesto.
 * @param {{ cuentas: object[], tarjetas: object[], fijos: { id: string, nombre: string, sub: string }[],
 *   deudas: { id: string, nombre: string, debe: number, cuota: number, clase: string }[], plata: (n: number) => string }} d
 * @param {string} [elegida] La opción tocada; sin ella, la que sirve según lo que ya hay.
 */
export function htmlOpciones(tipo, d, elegida = '') {
  const [parte, html] = _DE[tipo];
  const dentro = html(d, elegida);
  return dentro && `<div class="mano-opciones" data-mano-opciones="${tipo}" data-parte="${parte}">${dentro}</div>`;
}

/** "Anotar otra cosa": todo lo demás. */
export const htmlOtraCosa = () => '<button type="button" class="ano-enlace mano-otra" data-action="mano-abrir" data-tipo="">Anotar otra cosa</button>';

/** Lo que dice el botón que se tocó, para el formulario; null si no dice nada. */
export function loQueYaDijo({ cuentaId, clase, aQuien, id, monto, soloParte }) {
  const dicho = {
    ...(cuentaId ? { cuentaId } : {}), ...(clase ? { clase } : {}), ...(aQuien ? { aQuien } : {}), ...(id ? { id } : {}), ...(Number(monto) > 0 ? { monto: Number(monto) } : {}),
    ...(soloParte === undefined ? {} : { soloParte: soloParte === '1' }),
  };
  return Object.keys(dicho).length ? dicho : null;
}
