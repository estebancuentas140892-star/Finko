/**
 * anotar-seccion.js - el + según la sección (ADR 293 y 324). En cada sección
 * donde se anota, la pantalla del + pregunta lo de ahí: su título, sus
 * ejemplos, sus formas de contarlo y lo que se elige con un toque. Qué se va a
 * anotar solo se pregunta en Inicio. Puro: `ui/anotar.js` le da los datos.
 *
 * Solo registra lo nuevo: pagar y abonar está en cada pago fijo y en cada
 * deuda (ADR 298).
 */

import { SUBCATEGORIAS_GASTO, TARJETA_PREFIJO } from '../core/constants.js';
import { bancoAvatar } from '../infra/bancos.js';
import { icon, iconoCategoria } from '../infra/icons.js';
import { parte } from '../infra/partes.js';
import { sueleSerFijo } from '../infra/suele-ser-fijo.js';
import { esc, f, pideTodoElRenglon } from '../infra/utils.js';
import { normal } from '../dominio/documentos/entender.js';
import { TIPOS } from './anotar-tipos.js';
import { htmlClases } from './mano-vista.js';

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
 * @property {string} [nuevo]  La pregunta de lo que se crea, si se elige por lo que es.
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
    titulo: '¿Qué pago fijo es?', ejemplos: ['"Internet, 120 mil cada 6"', '"El arriendo, 900 mil, el 5"', '"Netflix, 44.900 al mes"'],
    formas: [_archivo('Foto o PDF de la factura'), _HABLAR, _PEGAR], suyos: ['fijos', 'pago-fijo'], no: 'un pago fijo', nuevo: '¿Qué quieres crear?',
  },
  deudas: {
    titulo: '¿Qué deuda es?', ejemplos: ['"Le debo 300 mil a mi hermana"', '"Un crédito de 5 millones a 24 cuotas"', '"Ana me prestó 50 mil"'],
    formas: [_HABLAR, _archivo('Foto o PDF'), _PEGAR], suyos: ['deudas', 'abono'], no: 'una deuda', nuevo: '¿A quién le debes?',
  },
  presupuesto: {
    titulo: '¿Cuál es tu límite?', ejemplos: ['"Máximo 300 mil en restaurantes"', '"No más de 150 mil en ropa"', '"80 mil en domicilios"'],
    formas: [_HABLAR], suyos: ['presupuesto'], no: 'un límite',
  },
  fondo: {
    titulo: '¿Cuánto guardas?', ejemplos: ['"Guardé 100 mil en el fondo"', '"50 mil para emergencias"', '"Saqué 80 mil del fondo"'],
    formas: [_HABLAR], suyos: ['fondo', 'fondo-sacar'], no: 'dinero para mi fondo',
  },
  apartados: {
    titulo: '¿Para qué es la reserva?', ejemplos: TIPOS.apartados.ejemplos, formas: [_HABLAR], suyos: ['apartados'], no: 'una reserva',
  },
  metas: { titulo: '¿Qué quieres lograr?', ejemplos: TIPOS.metas.ejemplos, formas: [_HABLAR], suyos: ['metas'], no: 'una meta' },
  inversion: { titulo: '¿Qué inversión es?', ejemplos: TIPOS.inversion.ejemplos, formas: [_HABLAR], suyos: ['inversion'], no: 'una inversión' },
  personales: { titulo: '¿A quién le prestaste?', ejemplos: TIPOS.presto.ejemplos, formas: [_HABLAR], suyos: ['presto'], no: 'un préstamo' },
});

// ── LO QUE SE DICE, LEÍDO DESDE AQUÍ ─────────────────────────────

/** La parte de una categoría que nombra la frase: "domicilios" es de Restaurantes. @returns {{ id: string, categorias: string[] }|null} */
function _parteDicha(texto) {
  const palabras = ` ${normal(texto)} `;
  return SUBCATEGORIAS_GASTO.find(({ nombre }) => { const n = normal(nombre); return n.length > 3 && (palabras.includes(` ${n} `) || palabras.includes(` ${n}s `)); }) ?? null;
}

/** "No más de 80 mil en domicilios": el límite es solo de esa parte. */
function _limiteDeUnaParte(a, texto) {
  const suya = a.tipo === 'presupuesto' && !a.categoria ? _parteDicha(texto) : null;
  return suya ? { ...a, nombre: suya.nombre, categoria: suya.categorias.at(-1), subcategoriaId: suya.id, soloParte: true } : a;
}

/** "El recibo de la luz" no dice que se pagó. */
const _YA_PAGO = /\b(?:pague|pagamos|pagado|pagada)\b/;
/** "Un crédito de 5 millones a 24 cuotas", "Tarjeta Falabella, 300 mil": es la deuda, no una compra con tarjeta. */
const _UN_CREDITO = /^(?:tengo )?(?:una? |mi |el |la )?(?:credito|prestamo|tarjeta)\b/;

/**
 * La frase, leída pensando en dónde se dijo. "Internet 95 mil" en Fijos es un
 * pago fijo nuevo y, si ya existe, lo que llegó: nadie dijo que lo pagó.
 * "Colpatria 2 millones" en Deudas, una deuda; "Restaurantes 300 mil" en
 * Límites, un límite.
 * @param {object} a Lo que entendió `entender()`.
 * @param {{ texto: string, lugar: string, releer: (texto: string, tipo?: string) => object }} d
 *   `releer`: la entiende otra vez; con `tipo`, como eso.
 */
export function desdeElLugar(a, { texto, lugar, releer }) {
  if (lugar === 'fijos' && a.tipo === 'pago-fijo') return { ...a, soloValor: !_YA_PAGO.test(normal(texto)) };
  if (a.tipo !== 'gasto') return _limiteDeUnaParte(a, texto);
  if (lugar === 'fijos' && (!a.nombre || sueleSerFijo(a.nombre, a.monto))) {
    const suyo = releer(`Pagué ${texto}`);
    return suyo.fijoId || suyo.cuales?.length ? { ...suyo, soloValor: true } : releer(texto, 'fijos');
  }
  if (lugar === 'deudas') {
    // Si ya le debe, el formulario ofrece sumarlo a esa.
    const ya = releer(`Aboné ${texto}`);
    if (a.nombre && !_UN_CREDITO.test(normal(texto)) && !(ya.deudaId && normal(ya.nombre).includes(normal(a.nombre)))) return a;
    const nueva = releer(texto, 'deudas');
    // "Mi mamá 50 mil" sí es a la que ya le debe; "Tarjeta Nu", no es la otra tarjeta que tiene.
    const laNombro = ya.deudaId && normal(texto).includes(normal(ya.nombre));
    return { ...nueva, nombre: nueva.nombre || (laNombro ? ya.nombre : '') };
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
  presupuesto: 'un límite', fondo: 'dinero para tu fondo', 'fondo-sacar': 'dinero que sacas de tu fondo', transferir: 'una transferencia', metas: 'una meta', apartados: 'una reserva', inversion: 'una inversión',
};

/**
 * "Esto parece un gasto": lo dicho no es de aquí. Se guarda donde va y la
 * persona sigue en su sección.
 */
export function htmlEsOtraCosa(a, lugar) {
  const s = SECCIONES[lugar];
  if (!s || s.suyos.includes(a.tipo) || (a.personaId && lugar === 'personales')) return '';
  const donde = parte(a.personaId ? 'personales' : TIPOS[a.tipo].parte);
  const queda = a.tipo === 'ingreso' && !a.personaId ? parte('movimientos').nombre : donde.nombre;
  return `
  <section class="ano-parece" data-parte="${donde.id}">
    <span class="parte-icono" aria-hidden="true">${icon(TIPOS[a.tipo].icono ?? donde.icono)}</span>
    <div><h3>Esto parece ${UNO[a.personaId ? 'me-pagaron' : a.tipo]}</h3><p>${a.tipo === 'fondo-sacar' ? 'Tus cuentas no cambian' : `Se guarda en ${queda}`}. Tú sigues en ${parte(lugar).nombre}.</p>
      <button type="button" class="ano-enlace ano-enlace--izquierda" data-action="anotar-no-es">No, es ${s.no}</button></div>
  </section>`;
}

const _otraCosa = '<button type="button" class="ano-enlace" data-action="anotar-otra-cosa">Anotar otra cosa</button>';
const _titulo = texto => `<h3 class="ano-titulo">${texto}</h3>`;

/** El formulario de aquí, vacío. */
const _llenarAMano = (tipo, parteDe) => `<button type="button" class="ano-cuenta" data-action="mano-abrir" data-tipo="${tipo}" data-parte="${parteDe}"><span class="parte-icono" aria-hidden="true">${icon('edit')}</span><span class="mano-textos"><b>Llenar a mano</b></span></button>`;

/** "¿Con qué pagaste?": tocar una cuenta abre el gasto con ella puesta. */
const _htmlConQue = ({ cuentas, tarjetas, ocultos }) => {
  const teja = (id, dibujo, nombre, sub) => `<button type="button" class="ano-cuenta" data-action="mano-abrir" data-tipo="gasto" data-cuenta="${esc(id)}">${dibujo}<span class="mano-textos"><b>${esc(nombre)}</b>${sub ? `<span>${esc(sub)}</span>` : ''}</span></button>`;
  const _LETRAS = 11; // "Bancolombia" cabe en media ficha; una palabra más larga, no.
  const largas = [...cuentas.flatMap(c => [c.nombre, ocultos ? '' : f(c.saldo ?? 0)]), ...tarjetas.map(t => t.descripcion)].some(t => pideTodoElRenglon(t, _LETRAS));
  const todas = [
    ...cuentas.map(c => teja(c.id, bancoAvatar(c.banco, c.icono), c.nombre, ocultos ? '' : f(c.saldo ?? 0))),
    ...tarjetas.map(t => teja(TARJETA_PREFIJO + t.id, `<span class="ano-logo" data-parte="deudas">${icon('deudas')}</span>`, t.descripcion || 'Tu tarjeta', 'Se suma a tu deuda')),
  ];
  return `<section data-parte="gast">${_titulo(todas.length ? '¿Con qué pagaste?' : 'O llénalo a mano')}<div class="mano-tejas ${largas ? 'juntas' : 'mano-tejas--cuentas juntas-en-dos'}">${todas.join('')
    || _llenarAMano('gasto', 'gast')}</div></section>`;
};

const _INCLUYE = [['todo', 'c-etiqueta', 'Toda la categoría', 'Todo lo que gastas en ella'], ['parte', 'i-analisis', 'Solo una parte', 'Por ejemplo, los domicilios']];
const _htmlQueIncluye = () => `
  <section>${_titulo('¿Qué incluye el límite?')}<div class="mano-tejas juntas-en-dos">${_INCLUYE.map(([solo, dibujo, titulo, texto]) => `
    <button type="button" class="mano-teja mano-teja--alta" data-action="mano-abrir" data-tipo="presupuesto" data-solo="${solo}" data-parte="presupuesto"><span class="parte-icono" aria-hidden="true">${iconoCategoria(dibujo)}</span><b>${titulo}</b><span>${texto}</span></button>`).join('')}</div></section>`;

/**
 * Lo que va debajo de la caja, sin nada escrito.
 * @param {string} lugar
 * @param {{ cuentas: object[], tarjetas: object[], ocultos: boolean, seguido: string }} d
 *   `seguido`: "Lo que más anotas", ya en HTML.
 */
export function htmlDeLaSeccion(lugar, d) {
  const cuerpo = lugar === 'gast' ? _htmlConQue(d) + d.seguido
    : lugar === 'presupuesto' ? _htmlQueIncluye()
      : SECCIONES[lugar].nuevo ? `<section>${_titulo(SECCIONES[lugar].nuevo)}${htmlClases(lugar)}</section>`
        : `<section>${_titulo('O escríbelo tú')}<div class="mano-tejas juntas">${_llenarAMano(SECCIONES[lugar].suyos[0], lugar)}</div></section>`;
  return cuerpo + _otraCosa;
}
