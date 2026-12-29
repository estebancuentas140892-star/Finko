/**
 * tres-preguntas.js - Finko pregunta y la persona elige (ADR 381 D1, D2 y D8):
 * de qué fue, cuánto, con qué cuenta y cuándo, una por pantalla y siempre en
 * el mismo lugar; al final, si quiere agregar algo más. Arriba se lee la
 * pregunta y lo que ya se dijo; abajo se toca. Aquí van sus palabras y su
 * HTML, puros; quien las mueve es `ui/mano.js`.
 */

import { CARRO_O_MOTO, TARJETA_PREFIJO } from '../core/constants.js';
import { bancoAvatar } from '../infra/bancos.js';
import { icon, iconoCategoria } from '../infra/icons.js';
import { diaCorto, esc, f, formateadorFecha } from '../infra/utils.js';
import { boton } from './anotar-vista.js';
import { FUENTES, ayer, faltaLaTarjeta, fuenteDe } from './anotar-datos.js';
import { cadaCuanto } from './anotar-tipos.js';
import { htmlError } from './mano-vista.js';

export const EN_QUE = 0;
export const CUANTO = 1;
export const CON_QUE = 2;
export const CUANDO = 3;
export const MAS = 4;

/** Las palabras de cada tipo, en el orden en que se preguntan. `falta`: lo que se dice si se toca Seguir sin escribir la cifra. */
const _DE = Object.freeze({
  gasto: { cortas: ['En qué', 'Cuánto', 'Con qué', 'Cuándo'], largas: ['¿En qué gastaste?', '¿Cuánto fue?', '¿Con qué pagaste?', '¿Cuándo fue?'], con: 'con', falta: 'Escribe cuánto fue.', otra: 'Otra cuenta o tarjeta', nombre: 'Ejemplo: almuerzo con Laura' },
  ingreso: { cortas: ['De qué', 'Cuánto', 'A dónde', 'Cuándo'], largas: ['¿De qué fue?', '¿Cuánto te llegó?', '¿A dónde llegó?', '¿Cuándo te llegó?'], con: 'a', falta: 'Escribe cuánto te llegó.', otra: 'Otra cuenta', nombre: 'Ejemplo: la torta de Marta' },
});
const _ALGO_MAS = '¿Quieres agregar algo más?';
/** ¿Se llena con preguntas? Los demás, todavía sobre la factura. */
export const conPreguntas = tipo => tipo in _DE;

/** Cuántas categorías y cuántas cuentas caben a la vista. */
const CATEGORIAS = 8;
const CUENTAS = 6;
/** Sin ninguna cuenta en Finko: a dónde llega casi siempre. */
const LUGARES = ['Bancolombia', 'Nequi', 'Daviplata', 'Efectivo'];

/** @typedef {{ tipo: string, cuentas: object[], tarjetas: object[], personalizadas: object[], hoyISO: string, plata: (n: number) => string }} Como */

/** Sin ninguna cuenta en Finko, de dónde salió un gasto se dice al final (ADR 364). */
export const seSalta = (paso, d) => paso === CON_QUE && d.tipo === 'gasto' && !d.cuentas.length && !d.tarjetas.length;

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

/** La primera sin responder; con todo, si quiere agregar algo más. */
export function sinResponder(m, d) {
  if (!m.nombre.trim() && !m.categoria) return EN_QUE;
  if (!(m.monto > 0)) return CUANTO;
  if (!seSalta(CON_QUE, d) && (faltaLaTarjeta(m) || !_conQue(m, d))) return CON_QUE;
  return m.fechaDicha ? MAS : CUANDO;
}

/** Lo que se dice si se toca Seguir sin responder. El campo es el de `mano-datos.falta`. */
export const faltaEn = (tipo, paso) => ({ campo: ['nombre', 'monto', 'cuenta', 'fecha'][paso], texto: paso === CUANTO ? _DE[tipo].falta : 'Escoge una abajo.' });

/** La respuesta de cada una, HTML ya escapado, o '' si falta. */
const _respuesta = (paso, m, d) => (paso === CUANTO ? (m.monto > 0 ? f(m.monto) : '')
  : paso === EN_QUE ? esc(m.nombre.trim() || _categoria(m, d) || '')
    : paso === CON_QUE ? esc(_conQue(m, d)?.nombre ?? '') : m.fechaDicha ? esc(diaCorto(m.fecha, d.hoyISO)) : '');

/** La palabra más larga: la letra se achica para no partirla. */
const _letras = texto => String(Math.max(1, ...texto.replace(/&[^;]+;/g, '.').split(/\s+/).map(x => x.length)));

/** "Una venta, $50.000, a Nequi": lo que ya se dijo, para leer. */
function _lleva(m, d, paso) {
  const partes = [EN_QUE, CUANTO, CON_QUE, CUANDO].filter(p => p !== paso).map((p) => {
    const r = _respuesta(p, m, d);
    return !r ? '' : `<span>${p === CON_QUE ? `${_DE[d.tipo].con} ` : ''}${p === CUANDO ? r.toLowerCase() : r}</span>`;
  }).filter(Boolean);
  return partes.length ? `<p class="preg__lleva">${partes.join(', ')}</p>` : '';
}

/** Por cuál va. @param {{ campo?: string, parece?: boolean }} [con] `campo`: en la del valor, su pregunta con el campo, ya en HTML. `parece`: Finko cree que es otra cosa. */
export const htmlArriba = (m, d, paso, { campo = '', parece = false } = {}) => `
  <div class="preg__pasos" role="img" aria-label="Pregunta ${paso + 1} de ${MAS + 1}">${[EN_QUE, CUANTO, CON_QUE, CUANDO, MAS].map(p => `<i${p <= paso ? ' data-ya' : ''}></i>`).join('')}</div>
  ${campo || `<h3 class="preg__q" tabindex="-1">${paso === MAS ? (parece ? '¿Es esto?' : _ALGO_MAS) : _DE[d.tipo].largas[paso]}</h3>`}
  <div id="preg-lleva">${_lleva(m, d, paso)}</div>`;

/**
 * La línea de abajo: lo que falta o, al final, cómo queda la cuenta.
 * @param {string} queda HTML ya escapado.
 * @param {{ campo: string, texto: string }|null} error
 */
export function htmlSub(paso, queda, error) {
  if (error && error.campo !== 'monto') return htmlError(error.campo, error.texto);
  return paso === MAS && queda ? `<p class="preg__linea" id="mano-queda">${queda}</p>` : '';
}

/** Solo hay botón al escribir la cifra y al final: lo que se escoge pasa solo a lo siguiente. @param {boolean} escrito Ya hay cifra. */
export const htmlPie = (paso, { texto, seguir, escrito }) => (seguir ? boton({ accion: 'mano-guardar', texto: 'Seguir' })
  : paso === CUANTO ? boton({ accion: 'mano-guardar', texto: 'Seguir', principal: escrito })
    : paso === MAS ? boton({ accion: 'mano-guardar', texto, icono: 'check' }) : '');

const _fila = ({ hoja, icono, texto, sub = '', puesto = false, accion = 'mano-hoja' }) => `<button type="button" data-action="${accion}" data-hoja="${hoja}" aria-haspopup="dialog">${_dibujo(icon(puesto ? 'check-circle' : icono))}<span>${texto}${sub ? `<small>${sub}</small>` : ''}</span>${icon('chevron-right')}</button>`;

const _CAMBIAR = { hoja: 'corregir', icono: 'edit', texto: 'Cambiar una respuesta' };
/** Lo que no hace falta para anotarlo, y cambiar algo de lo dicho. `parece`: Finko cree que es otra cosa, y eso va primero. */
export function htmlAlgoMas(m, d, { conCuotas, conMoneda, parece }) {
  const nombre = m.nombre.trim();
  const filas = parece ? [_CAMBIAR] : [
    { hoja: 'nombre', icono: 'nota', texto: nombre ? esc(nombre) : 'Ponerle un nombre', sub: nombre ? 'Su nombre' : '', puesto: Boolean(nombre) },
    ...(d.tipo === 'ingreso'
      ? (m.corrige ? [] : [{ hoja: 'repite', icono: 'recurring', texto: 'Cada cuánto llega', sub: m.frecuencia ? cadaCuanto(m.frecuencia) : 'Solo esta vez', puesto: Boolean(m.frecuencia) }])
      : [
        { hoja: 'factura', icono: 'camara', texto: m.adjunto ? 'Con foto' : 'Agregar foto', accion: 'apunte-archivo', puesto: Boolean(m.adjunto) },
        ...(conCuotas ? [{ hoja: 'cuotas', icono: 'deudas', texto: m.cuotas > 1 ? `${m.cuotas} cuotas` : 'Una cuota', puesto: true }] : []),
        ...(conMoneda ? [{ hoja: 'moneda', icono: 'saldo', texto: m.moneda ? 'En otra moneda' : 'Fue en otra moneda', puesto: Boolean(m.moneda) }] : []),
      ]),
    _CAMBIAR,
  ];
  return `<div class="preg-panel"><div class="preg-lista">${filas.map(_fila).join('')}</div></div>`;
}

/** Cada respuesta, para cambiar solo esa. */
export const htmlHojaCorregir = (m, d) => `<div class="preg-lista">${[EN_QUE, CUANTO, CON_QUE, CUANDO].filter(p => !seSalta(p, d)).map(p => `<button type="button" data-action="preg-ir" data-paso="${p}"><span>${_DE[d.tipo].cortas[p]}<small>${_respuesta(p, m, d) || 'Falta'}</small></span>${icon('chevron-right')}</button>`).join('')}</div>`;

export const ejemploDeNombre = tipo => _DE[tipo]?.nombre ?? '';

/** En Día a día, lo que más anota: un toque y queda lleno. */
export const htmlSeguidos = lista => `
  <section class="preg-seguidos"><h3>Lo que más anotas</h3><div>${lista.slice(0, 2).map(g => `
    <button type="button" data-action="apunte-seguido" data-id="${esc(g.id)}">${g.logo}<span>${esc(g.nombre)} <b>${esc(f(g.monto))}</b></span></button>`).join('')}</div></section>`;

const _poner = (campo, valor, elegida, cuerpo) => `<button type="button" data-action="mano-poner" data-campo="${campo}" data-valor="${esc(valor)}" aria-pressed="${elegida}">${cuerpo}</button>`;

/** Las primeras y, si es otra, la elegida al final. */
const _aLaVista = (lista, cuantas, elegida) => (elegida && lista.indexOf(elegida) >= cuantas ? [...lista.slice(0, cuantas - 1), elegida] : lista.slice(0, cuantas));

/** De qué, entre lo que más llega. */
export const htmlDeQue = (m) => `
  <div class="preg-panel">
    <div class="preg-rejilla preg-rejilla--dos">${FUENTES.map(x => _poner('fuente', x.nombre, x.nombre === fuenteDe(m), `${_dibujo(iconoCategoria(x.icono))}<span>${x.nombre}</span>`)).join('')}</div>
  </div>`;

/** En qué. @param {{ nombre: string, icono: string }[]} categorias */
export const htmlEnQue = (m, categorias) => `
  <div class="preg-panel">
    <div class="preg-rejilla">${_aLaVista(categorias, CATEGORIAS, categorias.find(c => c.nombre === m.categoria)).map(c => _poner('categoria', c.nombre, c.nombre === m.categoria, `${_dibujo(iconoCategoria(c.icono))}<span style="--letras:${_letras(esc(c.nombre))}">${esc(c.nombre)}</span>`)).join('')}
      <button type="button" data-action="mano-hoja" data-hoja="categoria" aria-haspopup="dialog">${_dibujo(icon('plus'))}<span>Ver más</span></button>
    </div>
  </div>`;

const _cuenta = (campo, valor, elegida, html, nombre, sub = '') => _poner(campo, valor, elegida, `${html}<span style="--letras:${_letras(esc(nombre))}">${esc(nombre)}${sub ? `<small>${esc(sub)}</small>` : ''}</span>`);
const _otra = texto => `<button type="button" class="preg-otra" data-action="mano-hoja" data-hoja="cuenta" aria-haspopup="dialog">${texto}</button>`;

/** Con qué o a dónde: cada cuenta con lo que tiene; la tarjeta, con lo que se debe. Sin ninguna cuenta, dónde está: Finko la agrega. */
export function htmlConQue(m, d) {
  const id = String(m.cuentaId ?? '');
  const todas = [
    ...d.cuentas.map(c => ({ id: c.id, nombre: c.nombre, html: bancoAvatar(c.banco, c.icono), sub: d.plata(Number(c.saldo) || 0) })),
    ...d.tarjetas.map(t => ({ id: TARJETA_PREFIJO + t.id, nombre: t.descripcion || 'Tarjeta', html: _dibujo(icon('deudas')), sub: `Debes ${d.plata(Number(t.saldoTotal) || 0)}` })),
  ];
  const botones = todas.length
    ? _aLaVista(todas, CUENTAS, todas.find(c => c.id === id)).map(c => _cuenta('cuentaId', c.id, c.id === id, c.html, c.nombre, c.sub))
    : _aLaVista(LUGARES, LUGARES.length, m.bancoNuevo).map(b => _cuenta('bancoNuevo', b, b === m.bancoNuevo, bancoAvatar(b), b));
  return `
  <div class="preg-panel">
    <div class="preg-lista${botones.length > 4 ? ' preg-lista--dos' : ''}">${botones.join('')}</div>
    ${_otra(!todas.length ? 'Ver todos' : todas.length > CUENTAS ? 'Ver todas' : _DE[d.tipo].otra)}
  </div>`;
}

/** Cuándo: casi siempre es hoy o ayer. */
export function htmlCuando(m, d) {
  const dia = iso => formateadorFecha('es-CO', { weekday: 'long', day: 'numeric' }).format(new Date(`${iso}T12:00:00`)).replace(/^./, x => x.toUpperCase()).replace(',', '');
  const ayerISO = ayer(d.hoyISO);
  const otro = m.fechaDicha && ![d.hoyISO, ayerISO].includes(m.fecha);
  const cuerpo = (texto, sub) => `${_dibujo(icon('agenda'))}<span>${texto}<small>${sub}</small></span>`;
  return `
  <div class="preg-panel">
    <div class="preg-lista">${[['Hoy', d.hoyISO], ['Ayer', ayerISO]].map(([t, iso]) => _poner('fecha', iso, Boolean(m.fechaDicha) && m.fecha === iso, cuerpo(t, dia(iso)))).join('')}
      <button type="button" data-action="mano-hoja" data-hoja="fecha" aria-haspopup="dialog" aria-pressed="${Boolean(otro)}">${cuerpo('Otro día', otro ? esc(diaCorto(m.fecha, d.hoyISO)) : 'Escoger en el calendario')}</button>
    </div>
  </div>`;
}
