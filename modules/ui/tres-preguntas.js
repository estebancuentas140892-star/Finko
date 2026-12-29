/**
 * tres-preguntas.js - las tres preguntas de lo que se anota (ADR 381 D1, D2 y
 * D8): de un gasto, cuánto, en qué y con qué; de un ingreso, cuánto, de qué y a dónde. Arriba se lee la que se responde, con su respuesta en
 * grande; abajo se toca todo. Aquí van sus palabras y su HTML, puros; quien
 * las mueve es `ui/mano.js`.
 */

import { CARRO_O_MOTO, CATEGORIA_INGRESO_ICONO, TARJETA_PREFIJO, iconoDeCategoriaGasto } from '../core/constants.js';
import { bancoAvatar } from '../infra/bancos.js';
import { icon, iconoCategoria } from '../infra/icons.js';
import { diaCorto, esc, f } from '../infra/utils.js';
import { boton } from './anotar-vista.js';
import { FUENTES, faltaLaTarjeta, fuenteDe } from './anotar-datos.js';
import { cadaCuanto } from './anotar-tipos.js';
import { htmlError } from './mano-vista.js';

export const CUANTO = 0;
export const EN_QUE = 1;
export const CON_QUE = 2;

const _ESCOGE = 'Escoge una abajo.';
/** Las palabras de cada tipo. `falta`: lo que se dice si se toca Seguir sin responder. */
const _DE = Object.freeze({
  gasto: { cortas: ['Cuánto', 'En qué', 'Con qué'], largas: ['¿Cuánto fue?', '¿En qué fue?', '¿Con qué pagaste?'], uno: 'Un gasto', falta: 'Escribe cuánto fue.', escribe: 'En qué fue. Escríbelo, si quieres', otra: 'Otra cuenta o tarjeta' },
  ingreso: { cortas: ['Cuánto', 'De qué', 'A dónde'], largas: ['¿Cuánto te llegó?', '¿De qué fue?', '¿A dónde llegó?'], uno: 'Un ingreso', falta: 'Escribe cuánto te llegó.', escribe: 'De qué fue. Escríbelo, si quieres', otra: 'Otra cuenta' },
});
/** ¿Se llena con preguntas? Los demás, todavía sobre la factura. */
export const conPreguntas = tipo => tipo in _DE;

/** Cuántas categorías y cuántas cuentas caben a la vista. */
const CATEGORIAS = 8;
const CUENTAS = 6;
/** Sin ninguna cuenta en Finko: a dónde llega casi siempre. */
const LUGARES = ['Bancolombia', 'Nequi', 'Daviplata', 'Efectivo'];

/** @typedef {{ tipo: string, cuentas: object[], tarjetas: object[], personalizadas: object[], hoyISO: string, plata: (n: number) => string }} Como */

/** La última que se pregunta: sin ninguna cuenta en Finko, de dónde salió un gasto se dice al aprobar (ADR 364). */
export const ultima = d => (d.tipo === 'ingreso' || d.cuentas.length || d.tarjetas.length ? CON_QUE : EN_QUE);

/** Con qué pagó o a dónde llegó: la cuenta o la tarjeta, o null. */
function _conQue(m, d) {
  const id = String(m.cuentaId ?? '');
  const c = d.cuentas.find(x => x.id === id);
  if (c) return { nombre: c.nombre, html: bancoAvatar(c.banco, c.icono) };
  if (m.bancoNuevo) return { nombre: m.bancoNuevo, html: bancoAvatar(m.bancoNuevo) };
  const t = d.tarjetas.find(x => TARJETA_PREFIJO + x.id === id);
  return t ? { nombre: t.descripcion || 'Tarjeta', html: _dibujo(icon('deudas')) } : null;
}
const _dibujo = html => `<span class="ano-logo" aria-hidden="true">${html}</span>`;
const _categoria = (m, d) => (d.tipo === 'ingreso' ? fuenteDe(m) : m.categoria === CARRO_O_MOTO ? '¿Moto o carro?' : m.categoria);
const _deLaCategoria = (m, d) => _dibujo(d.tipo === 'ingreso' ? iconoCategoria(_iconoDe(m)) : iconoCategoria(iconoDeCategoriaGasto(m.categoria, d.personalizadas)));
const _iconoDe = m => FUENTES.find(x => x.nombre === fuenteDe(m))?.icono ?? CATEGORIA_INGRESO_ICONO[m.categoria] ?? 'c-otros';

/** La primera sin responder, o -1. */
export function sinResponder(m, d) {
  if (!(m.monto > 0)) return CUANTO;
  if (!m.nombre.trim() && !m.categoria) return EN_QUE;
  return ultima(d) === CON_QUE && (faltaLaTarjeta(m) || !_conQue(m, d)) ? CON_QUE : -1;
}

/** Lo que se dice si se toca Seguir sin responder. El campo es el de `mano-datos.falta`. */
export const faltaEn = (tipo, paso) => ({ campo: ['monto', 'nombre', 'cuenta'][paso], texto: paso === CUANTO ? _DE[tipo].falta : _ESCOGE });

/** La respuesta de cada una, en su casilla: HTML ya escapado, o '' si falta. */
const _respuesta = (paso, m, d) => (paso === CUANTO ? (m.monto > 0 ? f(m.monto) : '')
  : paso === EN_QUE ? esc(m.nombre.trim() || _categoria(m, d) || '') : esc(_conQue(m, d)?.nombre ?? ''));

/** La palabra más larga: la letra se achica para no partirla. */
const _letras = texto => String(Math.max(1, ...texto.replace(/&[^;]+;/g, '.').split(/\s+/).map(x => x.length)));

/** Las preguntas, siempre a la vista. @param {boolean} mal Con esa cuenta no alcanza. */
export const htmlCasillas = (m, d, paso, mal) => `
  <div class="preg" role="group" aria-label="Lo que llevas">${_DE[d.tipo].cortas.slice(0, ultima(d) + 1).map((q, i) => {
    const r = _respuesta(i, m, d);
    return `<button type="button" class="preg__una${i === CON_QUE && mal ? ' preg__una--mal' : ''}" data-action="preg-ir" data-paso="${i}"${i === paso ? ' aria-current="step"' : ''}><span>${q}</span> <b${r ? '' : ' data-falta'} style="--letras:${_letras(r)}">${r || 'Falta'}</b></button>`;
  }).join('')}</div>`;

const _grande = (respuesta, dibujo, falta) => (respuesta
  ? `<p class="preg__grande${respuesta.length > 18 ? ' preg__grande--larga' : ''}">${dibujo}<span>${respuesta}</span></p>`
  : `<p class="preg__grande preg__grande--falta">${falta}</p>`);

/**
 * Lo que se lee arriba en las que se escogen; la del valor lleva su campo.
 * @param {string} logo El de la empresa que se nombró, o ''.
 */
export function htmlArriba(m, d, paso, logo) {
  const cuenta = paso === CON_QUE ? _conQue(m, d) : null;
  const dibujo = cuenta?.html ?? (paso === EN_QUE ? logo || (m.categoria ? _deLaCategoria(m, d) : '') : '');
  return `<h3 class="preg__q">${_DE[d.tipo].largas[paso]}</h3>${_grande(_respuesta(paso, m, d), dibujo, 'Escoge abajo')}`;
}

/**
 * La línea de abajo: lo que falta o lo que ayuda. `corrige`: es uno que ya estaba.
 * @param {string} queda Cómo queda la cuenta, HTML ya escapado.
 * @param {{ campo: string, texto: string }|null} error
 */
export function htmlSub(m, d, paso, queda, error) {
  if (error && error.campo !== 'monto') return htmlError(error.campo, error.texto);
  const uno = m.monto > 0 ? `${_DE[d.tipo].uno} de ${f(m.monto)}` : '';
  const linea = paso === CON_QUE ? (_conQue(m, d) ? queda : uno)
    : paso === EN_QUE ? (m.nombre.trim() && _categoria(m, d) && _categoria(m, d) !== m.nombre.trim() ? esc(_categoria(m, d)) : uno) : '';
  return linea ? `<p class="preg__linea"${paso === CON_QUE ? ' id="mano-queda"' : ''}>${linea}</p>` : '';
}

/**
 * El verde es de lo que ya se puede aprobar. Seguir, de plata, solo después de
 * escribir (la cifra o en qué fue): lo que se escoge pasa solo a lo siguiente.
 */
export const htmlPie = (lista, texto, escribe) => (lista ? boton({ accion: 'mano-guardar', texto, icono: 'check' })
  : escribe ? boton({ accion: 'mano-guardar', texto: 'Seguir', principal: false }) : '<p class="preg-pista">Toca una para seguir</p>');

/** Lo que no hace falta para anotarlo: cuándo y, de un gasto, la foto y, si aplica, las cuotas y la otra moneda; de un ingreso, si se repite. */
export function htmlExtras(m, d, { conCuotas, conMoneda }) {
  const uno = (hoja, icono, texto, accion = 'mano-hoja') => `<button type="button" data-action="${accion}" data-hoja="${hoja}" aria-haspopup="dialog">${icon(icono)}<span>${texto}</span></button>`;
  const fecha = uno('fecha', 'agenda', esc(diaCorto(m.fecha, d.hoyISO)));
  if (d.tipo === 'ingreso') return `<div class="preg-extras">${fecha}${m.corrige ? '' : uno('repite', 'recurring', m.frecuencia ? cadaCuanto(m.frecuencia) : 'Solo esta vez')}</div>`;
  return `<div class="preg-extras">${[
    fecha,
    uno('factura', m.adjunto ? 'check' : 'camara', m.adjunto ? 'Con foto' : 'Agregar foto', 'apunte-archivo'),
    conCuotas ? uno('cuotas', 'deudas', m.cuotas > 1 ? `${m.cuotas} cuotas` : 'Una cuota') : '',
    conMoneda ? uno('moneda', 'saldo', m.moneda ? 'En otra moneda' : 'Otra moneda') : '',
  ].join('')}</div>`;
}

/** En Día a día, lo que más anota: un toque y queda lleno. */
export const htmlSeguidos = lista => `
  <section class="preg-seguidos"><h3>Lo que más anotas</h3><div>${lista.slice(0, 2).map(g => `
    <button type="button" data-action="apunte-seguido" data-id="${esc(g.id)}">${g.logo}<span>${esc(g.nombre)} <b>${esc(f(g.monto))}</b></span></button>`).join('')}</div></section>`;

const _poner = (campo, valor, elegida, cuerpo) => `<button type="button" data-action="mano-poner" data-campo="${campo}" data-valor="${esc(valor)}" aria-pressed="${elegida}">${cuerpo}</button>`;

/** Las primeras y, si es otra, la elegida al final. */
const _aLaVista = (lista, cuantas, elegida) => (elegida && lista.indexOf(elegida) >= cuantas ? [...lista.slice(0, cuantas - 1), elegida] : lista.slice(0, cuantas));

const _escribirlo = (m, d) => `<input type="text" id="mano-nombre" maxlength="60" autocomplete="off" autocapitalize="sentences" enterkeyhint="next" aria-label="${_DE[d.tipo].escribe}" placeholder="Escríbelo, si quieres" value="${esc(m.nombre)}">`;

/** De qué: escribirlo o escoger entre lo que más llega. */
export const htmlDeQue = (m, d) => `
  <div class="preg-panel preg-panel--que">
    ${_escribirlo(m, d)}
    <div class="preg-rejilla">${FUENTES.map(x => _poner('fuente', x.nombre, x.nombre === fuenteDe(m), `${_dibujo(iconoCategoria(x.icono))}<span>${x.nombre}</span>`)).join('')}</div>
  </div>`;

/** En qué: escribirlo o escoger. @param {{ nombre: string, icono: string }[]} categorias */
export const htmlEnQue = (m, d, categorias) => `
  <div class="preg-panel preg-panel--que">
    ${_escribirlo(m, d)}
    <div class="preg-rejilla">${_aLaVista(categorias, CATEGORIAS, categorias.find(c => c.nombre === m.categoria)).map(c => _poner('categoria', c.nombre, c.nombre === m.categoria, `${_dibujo(iconoCategoria(c.icono))}<span>${esc(c.nombre)}</span>`)).join('')}
      <button type="button" data-action="mano-hoja" data-hoja="categoria" aria-haspopup="dialog">${_dibujo(icon('plus'))}<span>Ver más</span></button>
    </div>
  </div>`;

/** Con qué o a dónde: cada cuenta con lo que tiene; la tarjeta, con lo que se debe. Sin ninguna cuenta, dónde está: Finko la agrega. */
export function htmlConQue(m, d) {
  const id = String(m.cuentaId ?? '');
  const todas = [
    ...d.cuentas.map(c => ({ id: c.id, nombre: c.nombre, html: bancoAvatar(c.banco, c.icono), sub: d.plata(Number(c.saldo) || 0) })),
    ...d.tarjetas.map(t => ({ id: TARJETA_PREFIJO + t.id, nombre: t.descripcion || 'Tarjeta', html: _dibujo(icon('deudas')), sub: `Debes ${d.plata(Number(t.saldoTotal) || 0)}` })),
  ];
  if (!todas.length) {
    return `
  <div class="preg-panel preg-panel--con">
    <div class="preg-rejilla preg-rejilla--cuentas">${_aLaVista(LUGARES, LUGARES.length, m.bancoNuevo).map(b => _poner('bancoNuevo', b, b === m.bancoNuevo, `${bancoAvatar(b)}<span style="--letras:${_letras(esc(b))}">${esc(b)}</span>`)).join('')}</div>
    <button type="button" class="preg-otra" data-action="mano-hoja" data-hoja="cuenta" aria-haspopup="dialog">Ver todos</button>
  </div>`;
  }
  return `
  <div class="preg-panel preg-panel--con">
    <div class="preg-rejilla preg-rejilla--cuentas">${_aLaVista(todas, CUENTAS, todas.find(c => c.id === id)).map(c => _poner('cuentaId', c.id, c.id === id, `${c.html}<span style="--letras:${_letras(esc(c.nombre))}">${esc(c.nombre)}<small>${esc(c.sub)}</small></span>`)).join('')}</div>
    <button type="button" class="preg-otra" data-action="mano-hoja" data-hoja="cuenta" aria-haspopup="dialog">${todas.length > CUENTAS ? 'Ver todas' : _DE[d.tipo].otra}</button>
  </div>`;
}
