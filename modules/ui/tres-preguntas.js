/**
 * tres-preguntas.js - una conversación con Finko (ADR 381 D1, D2 y D8): de
 * qué fue, si era necesidad o deseo, cuánto, con qué cuenta y cuándo, una a la vez; al final, si quiere
 * agregar algo más. Arriba se lee lo que Finko pregunta y lo que la persona
 * dijo; abajo se toca, siempre en el mismo lugar. Aquí van sus palabras y su
 * HTML, puros; quien las mueve es `ui/mano.js`.
 */

import { CARRO_O_MOTO, TARJETA_PREFIJO, iconoDeCategoriaGasto } from '../core/constants.js';
import { bancoAvatar } from '../infra/bancos.js';
import { marcaDePago } from '../infra/fila-pago.js';
import { icon, iconoCategoria } from '../infra/icons.js';
import { tejaMarca } from '../infra/marcas.js';
import { diaCorto, esc, f, formateadorFecha } from '../infra/utils.js';
import { boton } from './anotar-vista.js';
import { FUENTES, ayer, faltaLaTarjeta, fuenteDe } from './anotar-datos.js';
import { cadaCuanto } from './anotar-tipos.js';
import { htmlError } from './mano-vista.js';

export const EN_QUE = 0;
/** ¿Necesidad o deseo? Solo si lo que se escogió no lo dice (ADR 162). */
export const POR_QUE = 1;
export const CUANTO = 2;
export const CON_QUE = 3;
export const CUANDO = 4;
export const MAS = 5;
const _TODAS = [EN_QUE, POR_QUE, CUANTO, CON_QUE, CUANDO];

/** Las palabras de cada tipo, en el orden en que se preguntan. `falta`: lo que se dice si se toca Seguir sin escribir la cifra. */
const _DE = Object.freeze({
  gasto: { cortas: ['En qué', 'Necesidad o deseo', 'Cuánto', 'Con qué', 'Cuándo'], largas: ['¿Para qué fue?', '¿Fue una necesidad o un deseo?', '¿Cuánto fue?', '¿Con qué pagaste?', '¿Cuándo fue?'], falta: 'Escribe cuánto fue.', otra: 'Otra cuenta o tarjeta', nombre: 'Almuerzo con Laura' },
  ingreso: { cortas: ['De qué', '', 'Cuánto', 'A dónde', 'Cuándo'], largas: ['¿De qué fue?', '', '¿Cuánto recibiste?', '¿A dónde llegó?', '¿Cuándo lo recibiste?'], falta: 'Escribe cuánto recibiste.', otra: 'Otra cuenta', nombre: 'La torta de Marta' },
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
export const seSalta = (paso, d) => (paso === POR_QUE && !d.depende) || (paso === CON_QUE && d.tipo === 'gasto' && !d.cuentas.length && !d.tarjetas.length);

/** Con qué pagó o a dónde llegó: la cuenta o la tarjeta, o null. */
function _conQue(m, d) {
  const id = String(m.cuentaId ?? '');
  const c = d.cuentas.find(x => x.id === id);
  if (c) return { nombre: c.nombre, html: bancoAvatar(c.banco, c.icono) };
  if (m.bancoNuevo) return { nombre: m.bancoNuevo, html: bancoAvatar(m.bancoNuevo) };
  const t = d.tarjetas.find(x => TARJETA_PREFIJO + x.id === id);
  return t ? { nombre: t.descripcion || 'Tarjeta', html: _sello(icon('deudas')) } : null;
}
const _dibujo = html => `<span class="ano-logo" aria-hidden="true">${html}</span>`;
/** Los dibujos nuevos de cada categoría (ADR 381 D29). Las que no tienen, con el suyo de siempre. */
const _CON_METAL = ['mercado', 'restaurantes', 'cafe', 'antojos', 'bus', 'moto', 'carro', 'salud'];
const _enMetal = cual => `<span class="ano-logo" data-cat="${cual}" aria-hidden="true">${icon(`cat-${cual}`, 'anota-dibujo')}</span>`;
const _deCategoria = id => (_CON_METAL.includes(id?.slice(2)) ? _enMetal(id.slice(2)) : _dibujo(iconoCategoria(id)));
/** El mismo, en su sello del color de lo que se anota. */
const _sello = html => `<span class="ano-logo preg-sello" aria-hidden="true">${html}</span>`;
const _categoria = (m, d) => (d.tipo === 'ingreso' ? fuenteDe(m) : m.categoria === CARRO_O_MOTO ? '¿Moto o carro?' : m.categoria);

/** La primera sin responder; con todo, si quiere agregar algo más. */
export function sinResponder(m, d) {
  if (!m.nombre.trim() && !m.categoria) return EN_QUE;
  if (d.depende && !m.caracter) return POR_QUE;
  if (!(m.monto > 0)) return CUANTO;
  if (!seSalta(CON_QUE, d) && (faltaLaTarjeta(m) || !_conQue(m, d))) return CON_QUE;
  return m.fechaDicha ? MAS : CUANDO;
}

/** Lo que se dice si se toca Seguir sin responder. El campo es el de `mano-datos.falta`. */
export const faltaEn = (tipo, paso) => ({ campo: ['nombre', 'caracter', 'monto', 'cuenta', 'fecha'][paso], texto: paso === CUANTO ? _DE[tipo].falta : 'Escoge una abajo.' });

/** La respuesta de cada una, HTML ya escapado, o '' si falta. */
const _respuesta = (paso, m, d) => (paso === CUANTO ? (m.monto > 0 ? f(m.monto) : '')
  : paso === EN_QUE ? esc(_categoria(m, d) || m.nombre.trim())
    : paso === CON_QUE ? esc(_conQue(m, d)?.nombre ?? '') : paso === POR_QUE ? _razon(m)?.nombre ?? '' : m.fechaDicha ? esc(diaCorto(m.fecha, d.hoyISO)) : '');
const _RAZONES = [{ valor: 'necesidad', nombre: 'Necesidad', icono: 'razon-necesidad' }, { valor: 'gusto', nombre: 'Deseo', icono: 'razon-deseo' }];
const _razon = m => _RAZONES.find(x => x.valor === m.caracter);

/** La palabra más larga: la letra se achica para no partirla. */
const _letras = texto => String(Math.max(1, ...texto.replace(/&[^;]+;/g, '.').split(/\s+/).map(x => x.length)));

/** El dibujo de lo que escogió: el de su categoría o el logo de su cuenta. */
function _suDibujo(paso, m, d) {
  if (paso === CON_QUE) return _conQue(m, d)?.html ?? '';
  if (paso !== EN_QUE || !m.categoria) return '';
  const deQue = d.tipo === 'ingreso';
  return deQue ? _sello(iconoCategoria(FUENTES.find(x => x.nombre === fuenteDe(m))?.icono ?? 'c-otros')) : _deCategoria(iconoDeCategoriaGasto(m.categoria, d.personalizadas));
}

/** Los dos que conversan: Tino, y la persona con su inicial. */
const _TINO = '<span class="preg-cara" aria-hidden="true"></span>';
const _persona = d => `<span class="preg-cara preg-cara--yo" aria-hidden="true">${d.inicial ? esc(d.inicial) : icon('personales')}</span>`;

/** El sticker que Tino pega en la categoría, según lo que se respondió. Se ve pegarlo solo recién dicho. */
function _sticker(m, d) {
  const r = d.depende && _razon(m);
  return r ? `<span class="sr-only">, ${r.nombre}</span><span class="preg-sticker" data-razon="${r.valor}"${m.monto > 0 ? '' : ' data-nuevo'} aria-hidden="true">${icon(r.icono, 'anota-dibujo')}</span>` : '';
}

/** Lo que ya se habló: cada pregunta y, debajo, su respuesta. Necesidad o deseo no lleva renglón: queda en el sticker. La única cuenta, que ya viene puesta, espera su turno: no se responde antes de preguntar cuánto. */
const _hablado = (m, d, paso) => _TODAS.filter(p => p !== paso && p !== POR_QUE && !seSalta(p, d) && (p !== CON_QUE || m.monto > 0)).map((p) => {
  const r = _respuesta(p, m, d);
  const sticker = p === EN_QUE && paso !== POR_QUE ? _sticker(m, d) : '';
  return r && `<div class="preg-turno">${_TINO}<p class="preg-ella">${_DE[d.tipo].largas[p]}</p><p class="preg-yo">${_suDibujo(p, m, d)}<span>${r}</span>${sticker}</p>${_persona(d)}</div>`;
}).join('');

/** Las dos respuestas, en la conversación: ahí mismo se toca una. */
const _htmlRazones = (m, d) => `<div class="preg-opciones" role="group" aria-label="Escoge una">${_RAZONES.map(x => _poner('caracter', x.valor, x.valor === m.caracter, `${icon(x.icono, 'anota-dibujo')}<span>${x.nombre}</span>`)).join('')}</div>${_persona(d)}`;

/**
 * La conversación, hasta donde va: sube a medida que se habla. En la primera
 * pregunta está Tino completo, que es quien la hace.
 * @param {{ campo?: string, parece?: boolean, tino?: string }} [con] `campo`: en la del valor, su pregunta con el campo, ya en HTML. `parece`: Finko cree que es otra cosa. `tino`: su dibujo, ya en HTML.
 */
export function htmlArriba(m, d, paso, { campo = '', parece = false, tino = '' } = {}) {
  const hablado = _hablado(m, d, paso);
  const conTino = !hablado && paso === EN_QUE;
  const pregunta = `<h3 class="preg__q" tabindex="-1">${paso === MAS ? (parece ? '¿Es esto?' : _ALGO_MAS) : _DE[d.tipo].largas[paso]}</h3>`;
  return `
  <div class="preg-charla" role="group" aria-label="Lo que llevas"${conTino ? ' data-tino' : ''}><div id="preg-lleva">${hablado}</div>
    <div class="preg-ahora">${conTino ? '' : _TINO}${campo ? campo + _persona(d) : pregunta}${paso === POR_QUE ? _htmlRazones(m, d) : ''}</div>${conTino ? tino : ''}</div>`;
}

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

/** Una pieza de metal, como las de "¿Cómo lo anotas?": en el color de lo que se anota o, `plata`, de apoyo. */
const _pieza = ({ hoja, icono, texto, sub = '', puesto = false, plata = false, accion = 'mano-hoja' }) => `<button type="button"${plata ? ' class="preg-plata"' : ''} data-action="${accion}" data-hoja="${hoja}"${puesto ? ' data-puesto' : ''} aria-haspopup="dialog">${icon(puesto ? 'check-circle' : icono)}<span>${texto}${sub ? `<small>${sub}</small>` : ''}</span></button>`;

const _CAMBIAR = { hoja: 'corregir', icono: 'edit', texto: 'Cambiar una respuesta' };
/** Lo que no hace falta para anotarlo, y cambiar algo de lo dicho. `parece`: Finko cree que es otra cosa, y eso va primero. */
export function htmlAlgoMas(m, d, { conPartes, conCuotas, conMoneda, parece }) {
  const nombre = m.nombre.trim();
  const piezas = parece ? [] : [
    { hoja: 'nombre', icono: 'nota', texto: nombre ? esc(nombre) : d.tipo === 'gasto' ? '¿Qué fue?' : 'Ponerle un nombre', sub: nombre ? (d.tipo === 'gasto' ? 'Qué fue' : 'Su nombre') : conPartes ? 'Escoge o escribe' : 'Si quieres', puesto: Boolean(nombre) },
    ...(d.tipo === 'ingreso'
      ? (m.corrige ? [] : [{ hoja: 'repite', icono: 'recurring', texto: 'Cada cuánto llega', sub: m.frecuencia ? cadaCuanto(m.frecuencia) : 'Solo esta vez', puesto: Boolean(m.frecuencia) }])
      : [
        { hoja: 'factura', icono: 'camara', texto: m.adjunto ? 'Con foto' : 'Agregar foto', sub: 'La factura o el recibo', accion: 'apunte-archivo', puesto: Boolean(m.adjunto) },
        ...(conCuotas ? [{ hoja: 'cuotas', icono: 'deudas', texto: m.cuotas > 1 ? `${m.cuotas} cuotas` : 'Una cuota', puesto: true }] : []),
        ...(conMoneda ? [{ hoja: 'moneda', icono: 'saldo', texto: m.moneda ? 'En otra moneda' : 'Fue en otra moneda', puesto: Boolean(m.moneda) }] : []),
      ]),
  ];
  return `<div class="preg-panel"><div class="preg-piezas">${piezas.map(_pieza).join('')}</div>${_pieza({ ..._CAMBIAR, plata: true })}</div>`;
}

/** "¿Qué fue?": los detalles de su categoría, a un toque; al lado va la casilla para escribirlo. @param {{ nombre: string }[]} partes */
export const htmlQueFue = (partes, nombre) => (partes.length ? `<div class="preg-piezas preg-piezas--textos" role="group" aria-label="Escoge uno">${partes.map(x => _poner('nombre', x.nombre, x.nombre === nombre, `<span>${esc(x.nombre)}</span>`)).join('')}</div>` : '');

/** Cada respuesta, para cambiar solo esa. */
export const htmlHojaCorregir = (m, d) => `<div class="preg-lista">${_TODAS.filter(p => !seSalta(p, d)).map(p => `<button type="button" data-action="preg-ir" data-paso="${p}"><span>${_DE[d.tipo].cortas[p]}<small>${_respuesta(p, m, d) || 'Falta'}</small></span>${icon('chevron-right')}</button>`).join('')}</div>`;

export const ejemploDeNombre = tipo => _DE[tipo]?.nombre ?? '';

/** En Día a día, lo que más anota: un toque y queda lleno. */
export const htmlSeguidos = lista => `
  <section class="preg-seguidos"><h3>Lo que más anotas</h3><div>${lista.slice(0, 2).map(g => `
    <button type="button" data-action="apunte-seguido" data-id="${esc(g.id)}">${g.logo}<span>${esc(g.nombre)} <b>${esc(f(g.monto))}</b></span></button>`).join('')}</div></section>`;

const _poner = (campo, valor, elegida, cuerpo, con = '') => `<button type="button"${con} data-action="mano-poner" data-campo="${campo}" data-valor="${esc(valor)}" aria-pressed="${elegida}">${cuerpo}</button>`;

/** Las primeras y, si es otra, la elegida al final. */
const _aLaVista = (lista, cuantas, elegida) => (elegida && lista.indexOf(elegida) >= cuantas ? [...lista.slice(0, cuantas - 1), elegida] : lista.slice(0, cuantas));

/** De qué, entre lo que más llega. */
export const htmlDeQue = (m) => `
  <div class="preg-panel">
    <div class="preg-rejilla">${FUENTES.map(x => _poner('fuente', x.nombre, x.nombre === fuenteDe(m), `${_sello(iconoCategoria(x.icono))}<span style="--letras:${_letras(x.nombre)}">${x.nombre}</span>`)).join('')}</div>
  </div>`;

/** En qué. @param {{ nombre: string, icono: string }[]} categorias */
export const htmlEnQue = (m, categorias) => `
  <div class="preg-panel">
    <div class="preg-rejilla">${_aLaVista(categorias, CATEGORIAS, categorias.find(c => c.nombre === m.categoria)).map(c => _poner('categoria', c.nombre, c.nombre === m.categoria, `${_deCategoria(c.icono)}<span style="--letras:${_letras(esc(c.nombre))}">${esc(c.nombre)}</span>`)).join('')}
      <button type="button" data-action="mano-hoja" data-hoja="categoria" aria-haspopup="dialog">${_enMetal('mas')}<span>Ver más</span></button>
    </div>
  </div>`;

/** Una cuenta o tarjeta: casilla clara, el color de su banco solo en el logo y lo que tiene, en grande (ADR 381 D33). */
const _cuenta = (campo, valor, elegida, { html, nombre, monto = '', debe = false }) => _poner(campo, valor, elegida, `${html}${monto ? `<span class="preg-monto" style="--cifras:${monto.length}"><small>${esc(nombre)}${debe ? ', debes' : ''}</small> <b>${esc(monto)}</b></span>` : `<span style="--letras:${_letras(esc(nombre))}">${esc(nombre)}</span>`}`, ' class="preg-plata"');
/** El logo de su banco; si no se conoce, una tarjeta. */
const _logoDeTarjeta = (t) => { const m = marcaDePago(t); return m ? tejaMarca(m) : _sello(icon('deudas')); };
const _otra = (texto, icono) => `<button type="button" class="preg-otra" data-action="mano-hoja" data-hoja="cuenta" aria-haspopup="dialog">${icon(`cat-${icono}`, 'anota-dibujo')}<span>${texto}</span></button>`;

/** Con qué o a dónde: cada cuenta con lo que tiene; la tarjeta, con lo que se debe. Sin ninguna cuenta, dónde está: Finko la agrega. */
export function htmlConQue(m, d) {
  const id = String(m.cuentaId ?? '');
  const todas = [
    ...d.cuentas.map(c => ({ id: c.id, nombre: c.nombre, html: bancoAvatar(c.banco, c.icono), monto: d.plata(Number(c.saldo) || 0) })),
    ...d.tarjetas.map(t => ({ id: TARJETA_PREFIJO + t.id, nombre: t.descripcion || 'Tarjeta', html: _logoDeTarjeta(t), debe: true, monto: d.plata(Number(t.saldoTotal) || 0) })),
  ];
  const botones = todas.length
    ? _aLaVista(todas, CUENTAS, todas.find(c => c.id === id)).map(c => _cuenta('cuentaId', c.id, c.id === id, c))
    : _aLaVista(LUGARES, LUGARES.length, m.bancoNuevo).map(b => _cuenta('bancoNuevo', b, b === m.bancoNuevo, { html: bancoAvatar(b), nombre: b }));
  return `
  <div class="preg-panel">
    <div class="preg-lista${botones.length > 4 ? ' preg-lista--dos' : ''}">${botones.join('')}</div>
    ${!todas.length ? _otra('Ver todos', 'mas') : todas.length > CUENTAS ? _otra('Ver todas', 'mas') : _otra(_DE[d.tipo].otra, 'otra')}
  </div>`;
}

/** Una hoja del almanaque con su día; la de ayer, ya arrancada (ADR 381 D34). */
const _hoja = (iso, arrancada) => `<span class="preg-hoja"${arrancada ? ' data-arrancada' : ''} aria-hidden="true"><b>${Number(iso.slice(8))}</b></span>`;

/** Cuándo: casi siempre es hoy o ayer. */
export function htmlCuando(m, d) {
  const dia = (iso, con = {}) => formateadorFecha('es-CO', { weekday: 'long', day: 'numeric', ...con }).format(new Date(`${iso}T12:00:00`)).replace(/^./, x => x.toUpperCase()).replace(',', '');
  const ayerISO = ayer(d.hoyISO);
  const otro = m.fechaDicha && ![d.hoyISO, ayerISO].includes(m.fecha);
  return `
  <div class="preg-panel">
    <div class="preg-lista preg-lista--dias">${[['Hoy', d.hoyISO], ['Ayer', ayerISO]].map(([t, iso]) => _poner('fecha', iso, Boolean(m.fechaDicha) && m.fecha === iso, `${_hoja(iso, t === 'Ayer')}<span>${t}<small>${dia(iso)}</small></span>`, ' class="preg-plata"')).join('')}</div>
    <button type="button" class="preg-otra" data-action="mano-hoja" data-hoja="fecha" aria-haspopup="dialog">${icon('cat-dia', 'anota-dibujo')}<span>${otro ? `${esc(dia(m.fecha, { month: 'long' }))}<small>Cambiar el día</small>` : 'Otro día'}</span></button>
  </div>`;
}
