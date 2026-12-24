/**
 * anotar-seccion.js - el + según la sección (ADR 293). En Día a día, Fijos,
 * Deudas y Límites, la pantalla del + pregunta lo de ahí: su título, sus
 * ejemplos, sus formas de contarlo y lo que se elige con un toque. En las
 * demás sigue "¿Qué anotamos?". Puro: `ui/anotar.js` le da los datos.
 *
 * Abierto desde el detalle de una deuda o de un pago fijo, eso ya viene
 * elegido y solo falta cuánto fue.
 */

import { SUBCATEGORIAS_GASTO, TARJETA_PREFIJO } from '../core/constants.js';
import { bancoAvatar } from '../infra/bancos.js';
import { icon, iconoCategoria } from '../infra/icons.js';
import { parte } from '../infra/partes.js';
import { sueleSerFijo } from '../infra/suele-ser-fijo.js';
import { esc, f } from '../infra/utils.js';
import { normal } from '../dominio/documentos/entender.js';
import { TIPOS } from './anotar-tipos.js';
import { FORMULARIOS } from './mano-tipos.js';
import { htmlClases, htmlLogoDe, htmlLosQueHay } from './mano-vista.js';

/** Una forma de contarlo. @typedef {{ accion: string, icono: string, texto: string, datos?: Record<string, string> }} Forma */

const _HABLAR = { accion: 'anotar-hablar', icono: 'micro', texto: 'Hablar' };
const _PEGAR = { accion: 'anotar-pegar', icono: 'nota', texto: 'Pegar mensaje' };
const _archivo = texto => ({ accion: 'anotar-hoja', icono: 'camara', texto, datos: { hoja: 'archivo' } });

/** Las de siempre, donde el + no es de una sección. */
export const FORMAS = [_HABLAR, _archivo('Foto o archivo'), _PEGAR];

/**
 * @typedef {object} Seccion
 * @property {string} titulo
 * @property {string[]} ejemplos
 * @property {Forma[]} formas  La primera va en verde.
 * @property {string[]} suyos  Los tipos que son de aquí.
 * @property {string} no       "No, es ...": lo que se responde si Finko entendió otra cosa.
 * @property {string} [tipo]   Lo que se crea aquí, si también se puede pagar lo que ya hay.
 * @property {string} [nuevo]  La pregunta de lo que se crea.
 */

/** @type {Readonly<Record<string, Seccion>>} */
export const SECCIONES = Object.freeze({
  gast: {
    titulo: '¿En qué gastaste?', ejemplos: ['"Almuerzo 18 mil"', '"Ayer, taxi 16.800 con Nequi"', '"Mercado, 186 mil con Bancolombia"'],
    formas: [
      _HABLAR, { accion: 'anotar-archivo', icono: 'camara', texto: 'Tomar foto', datos: { fuente: 'camara' } },
      { accion: 'anotar-archivo', icono: 'doc', texto: 'Subir foto o PDF', datos: { fuente: 'archivo' } }, _PEGAR,
    ],
    suyos: ['gasto'], no: 'un gasto',
  },
  fijos: {
    titulo: '¿Qué pago fijo es?', ejemplos: ['"Pagué la luz, 95 mil"', '"Internet, 120 mil cada 6"', '"El arriendo, 900 mil, el 5"'],
    formas: [_archivo('Foto o PDF de la factura'), _HABLAR, _PEGAR], suyos: ['fijos', 'pago-fijo'], no: 'un pago fijo', tipo: 'fijos', nuevo: '¿Qué quieres crear?',
  },
  deudas: {
    titulo: '¿Qué deuda es?', ejemplos: ['"Aboné 200 mil a la tarjeta"', '"Le debo 300 mil a mi hermana"', '"Un crédito de 5 millones a 24 cuotas"'],
    formas: [_HABLAR, _archivo('Extracto o comprobante'), _PEGAR], suyos: ['deudas', 'abono'], no: 'una deuda', tipo: 'deudas', nuevo: '¿A quién le debes?',
  },
  presupuesto: {
    titulo: '¿Cuál es tu límite?', ejemplos: ['"Máximo 300 mil en restaurantes"', '"No más de 150 mil en ropa"', '"80 mil en domicilios"'],
    formas: [_HABLAR], suyos: ['presupuesto'], no: 'un límite',
  },
});

/** Con uno ya elegido: la pregunta, los ejemplos y cómo se llama lo de siempre. */
const _ELEGIDO = {
  abono: { ejemplos: ['"Aboné 500 mil con Bancolombia"', '"Ya pagué la cuota"'], valor: 'La cuota', formas: SECCIONES.deudas.formas },
  'pago-fijo': { ejemplos: ['"Ya lo pagué"', '"95 mil con Nequi"'], valor: 'Lo de siempre', formas: [_HABLAR, _archivo('Factura o comprobante'), _PEGAR] },
};

/** Lo que cambia al abrir: el título, los ejemplos y las formas, según dónde se está y si ya hay uno elegido. */
export function deLaSeccion(lugar, elegido = null) {
  const s = SECCIONES[lugar];
  if (!s || !elegido) return s ?? null;
  const { ejemplos, formas } = _ELEGIDO[elegido.tipo];
  return { ...s, ejemplos, formas, titulo: FORMULARIOS[elegido.tipo].cuanto };
}

// ── LO QUE SE DICE, LEÍDO DESDE AQUÍ ─────────────────────────────

/** La parte de una categoría que nombra la frase: "domicilios" es de Restaurantes. @returns {{ id: string, categorias: string[] }|null} */
function _parteDicha(texto) {
  const palabras = ` ${normal(texto)} `;
  return SUBCATEGORIAS_GASTO.find(({ nombre }) => { const n = normal(nombre); return n.length > 3 && (palabras.includes(` ${n} `) || palabras.includes(` ${n}s `)); }) ?? null;
}

/** "No más de 80 mil en domicilios": el límite es solo de esa parte. */
function _limiteDeUnaParte(a, texto) {
  const suya = a.tipo === 'presupuesto' && !a.categoria ? _parteDicha(texto) : null;
  return suya ? { ...a, nombre: suya.nombre, categoria: suya.categorias[0], subcategoriaId: suya.id, soloParte: true } : a;
}

/**
 * La frase, leída pensando en dónde se dijo: "Luz 95 mil" en Fijos es un
 * pago; "Restaurantes 300 mil" en Límites, un límite; "500 mil" con una deuda
 * elegida, un abono a esa.
 * @param {object} a Lo que entendió `entender()`.
 * @param {{ texto: string, lugar: string, elegido?: { tipo: string, id: string, nombre: string, valor: number|null }|null, conCuenta: string|null, releer: (texto: string) => object }} d
 *   `conCuenta`: la cuenta que nombra la frase. `releer`: la entiende otra vez.
 */
export function desdeElLugar(a, { texto, lugar, elegido = null, conCuenta, releer }) {
  const [abono, pago] = [elegido?.tipo === 'abono', elegido?.tipo === 'pago-fijo'];
  if (abono && ((a.tipo === 'abono' && (conCuenta || !a.deudaId)) || (a.tipo === 'gasto' && !a.nombre))) {
    return { ...a, tipo: 'abono', deudaId: elegido.id, nombre: elegido.nombre, monto: a.monto ?? elegido.valor, cuentaId: conCuenta };
  }
  if (pago && ((a.tipo === 'pago-fijo' && !a.fijoId) || (a.tipo === 'gasto' && !a.nombre))) {
    return { ...a, tipo: 'pago-fijo', fijoId: elegido.id, cuales: [], nombre: elegido.nombre, cuentaId: conCuenta };
  }
  if (a.tipo !== 'gasto') return _limiteDeUnaParte(a, texto);
  if (lugar === 'fijos' && a.nombre && sueleSerFijo(a.nombre, a.monto)) return releer(`Pagué ${texto}`);
  if (lugar === 'deudas') {
    const r = releer(`Aboné ${texto}`);
    return r.deudaId && (!a.nombre || normal(r.nombre).includes(normal(a.nombre))) ? r : a;
  }
  if (lugar === 'presupuesto' && a.nombre && ([a.categoria, _parteDicha(a.nombre)?.nombre].some(n => n && normal(a.nombre).startsWith(normal(n))))) {
    return _limiteDeUnaParte(releer(`Máximo ${texto}`), texto);
  }
  return a;
}

// ── LAS PANTALLAS ────────────────────────────────────────────────

/** Cada tipo, después de "Esto parece". */
export const UNO = {
  gasto: 'un gasto', ingreso: 'un ingreso', 'ingreso-fijo': 'un ingreso', fijos: 'un pago fijo', 'pago-fijo': 'un pago fijo', deudas: 'una deuda', abono: 'un abono', presto: 'un préstamo', 'me-pagaron': 'un pago que te hicieron',
  presupuesto: 'un límite', fondo: 'dinero para tu fondo', transferir: 'una transferencia', metas: 'una meta', apartados: 'una reserva', inversion: 'una inversión',
};

/**
 * "Esto parece un gasto": lo dicho no es de aquí. Se guarda donde va y la
 * persona sigue en su sección.
 */
export function htmlEsOtraCosa(a, lugar) {
  const s = SECCIONES[lugar];
  if (!s || s.suyos.includes(a.tipo)) return '';
  const donde = parte(a.personaId ? 'personales' : TIPOS[a.tipo].parte);
  const queda = a.tipo === 'ingreso' && !a.personaId ? parte('movimientos').nombre : donde.nombre;
  return `
  <section class="ano-parece" data-parte="${donde.id}">
    <span class="parte-icono" aria-hidden="true">${icon(TIPOS[a.tipo].icono ?? donde.icono)}</span>
    <div><h3>Esto parece ${UNO[a.personaId ? 'me-pagaron' : a.tipo]}</h3><p>Se guarda en ${queda}. Tú sigues en ${parte(lugar).nombre}.</p>
      <button type="button" class="ano-enlace ano-enlace--izquierda" data-action="anotar-no-es">No, es ${s.no}</button></div>
  </section>`;
}

const _otraCosa = '<button type="button" class="ano-enlace" data-action="anotar-otra-cosa">Anotar otra cosa</button>';
const _titulo = texto => `<h3 class="ano-titulo">${texto}</h3>`;

/** Pagar lo que ya existe o crear lo nuevo: las dos a la vista, una abierta. */
function _htmlCaminos({ tipo, nuevo }, { opcion, hay, pendientes }) {
  const [deNuevo, deSiempre] = FORMULARIOS[tipo].caminos;
  if (!hay.length) return `<section>${_titulo(nuevo)}${htmlClases(tipo)}</section>`;
  const abierta = opcion || (pendientes ? deSiempre.tipo : deNuevo.tipo);
  const teja = c => `
    <button type="button" class="ano-camino" data-action="anotar-opcion" data-valor="${c.tipo}" aria-pressed="${c.tipo === abierta}">
      <span class="ano-camino__cab"><span class="parte-icono" aria-hidden="true">${icon(c.icono)}</span>${c.tipo === abierta ? `<span class="mano-listo">${icon('check')}</span>` : ''}</span><b>${c.titulo}</b>
    </button>`;
  return `<div class="ano-caminos" role="group" aria-label="Qué vas a anotar" data-parte="${FORMULARIOS[tipo].parte}">${teja(deSiempre)}${teja(deNuevo)}</div>
  <section>${abierta === deSiempre.tipo ? _titulo('¿Cuál pagaste?') + htmlLosQueHay(deSiempre.tipo, hay) : _titulo(nuevo) + htmlClases(tipo)}</section>`;
}

/** "¿Con qué pagaste?": tocar una cuenta abre el gasto con ella puesta. */
const _htmlConQue = ({ cuentas, tarjetas, ocultos }) => {
  const teja = (id, dibujo, nombre, sub) => `<button type="button" class="ano-cuenta" data-action="mano-abrir" data-tipo="gasto" data-cuenta="${esc(id)}">${dibujo}<span class="mano-textos"><b>${esc(nombre)}</b>${sub ? `<span>${esc(sub)}</span>` : ''}</span></button>`;
  const todas = [
    ...cuentas.map(c => teja(c.id, bancoAvatar(c.banco, c.icono), c.nombre, ocultos ? '' : f(c.saldo ?? 0))),
    ...tarjetas.map(t => teja(TARJETA_PREFIJO + t.id, `<span class="ano-logo" data-parte="deudas">${icon('deudas')}</span>`, t.descripcion || 'Tu tarjeta', 'Se suma a tu deuda')),
  ];
  return `<section data-parte="gast">${_titulo(todas.length ? '¿Con qué pagaste?' : 'O llénalo a mano')}<div class="mano-tejas">${todas.join('')
    || `<button type="button" class="ano-cuenta" data-action="mano-abrir" data-tipo="gasto"><span class="parte-icono" aria-hidden="true">${icon('edit')}</span><span class="mano-textos"><b>Llenar a mano</b></span></button>`}</div></section>`;
};

const _INCLUYE = [['todo', 'c-etiqueta', 'Toda la categoría', 'Todo lo que gastas en ella'], ['parte', 'i-analisis', 'Solo una parte', 'Por ejemplo, los domicilios']];
const _htmlQueIncluye = () => `
  <section>${_titulo('¿Qué incluye el límite?')}<div class="mano-tejas">${_INCLUYE.map(([solo, dibujo, titulo, texto]) => `
    <button type="button" class="mano-teja mano-teja--alta" data-action="mano-abrir" data-tipo="presupuesto" data-solo="${solo}" data-parte="presupuesto"><span class="parte-icono" aria-hidden="true">${iconoCategoria(dibujo)}</span><b>${titulo}</b><span>${texto}</span></button>`).join('')}</div></section>`;

/** Con uno ya elegido: cuánto fue, a un toque. */
function _htmlElegido({ tipo, id, nombre, valor, sub, aQuien }) {
  const opcion = (dato, titulo, texto) => `<li><button type="button" class="mano-opcion ano-valor-dicho" data-action="mano-abrir" data-tipo="${tipo}" data-id="${esc(id)}" data-valor="${dato}"><span class="mano-textos"><b>${titulo}</b>${texto ? `<span>${texto}</span>` : ''}</span>${icon('chevron-right')}</button></li>`;
  return `
  <section class="ano-elegido" data-parte="${FORMULARIOS[tipo].parte}">
    <div class="ano-elegido__cual">${htmlLogoDe(tipo, { nombre, aQuien })}<span class="mano-textos"><b>${esc(nombre)}</b><span>${sub}</span></span><button type="button" class="ano-enlace" data-action="anotar-opcion" data-valor="${tipo}" aria-label="Cambiar cuál">Cambiar</button></div>
    <ul class="mano-lista" role="list">${valor > 0 ? opcion(valor, esc(f(valor)), _ELEGIDO[tipo].valor) : ''}${opcion('', valor > 0 ? 'Otro valor' : 'Escribir el valor', '')}</ul>
  </section>`;
}

/**
 * Lo que va debajo de la caja, sin nada escrito.
 * @param {string} lugar
 * @param {{ opcion: string, elegido: object|null, hay: object[], pendientes: boolean, cuentas: object[], tarjetas: object[], ocultos: boolean, seguido: string }} d
 *   `hay`: lo que se puede pagar aquí. `seguido`: "Lo que más anotas", ya en HTML.
 */
export function htmlDeLaSeccion(lugar, d) {
  const cuerpo = d.elegido ? _htmlElegido(d.elegido)
    : lugar === 'gast' ? _htmlConQue(d) + d.seguido
      : lugar === 'presupuesto' ? _htmlQueIncluye()
        : _htmlCaminos(SECCIONES[lugar], d);
  return cuerpo + _otraCosa;
}
