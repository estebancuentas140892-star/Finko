/**
 * factura-viva.js - la factura que se va llenando (ADR 326 y 347). Es el
 * formulario y el resultado a la vez: cada dato es un renglón, y el que falta
 * se llena tocándolo ahí mismo.
 *
 * Funciones puras. La usan el + (`mano.js`, con `apunte.js`) y lo que llega
 * por voz, texto o foto (`anotar-vista.js`).
 */

import { CARRO_O_MOTO, TARJETA_PREFIJO, iconoDeCategoriaGasto } from '../core/constants.js';
import { bancoAvatar } from '../infra/bancos.js';
import { icon, iconoCategoria, isotipo } from '../infra/icons.js';
import { diaCorto, esc } from '../infra/utils.js';
import { cadaCuanto } from './anotar-tipos.js';
import { htmlFacturaBarras } from './factura.js';

/**
 * Un dato de la factura. Sin `valor` ni `falta`, no sale.
 * @typedef {object} Dato
 * @property {string} hoja     La hoja que lo cambia.
 * @property {string} rotulo   Cómo se llama en la factura: "Pagaste con".
 * @property {string} [valor]  HTML ya escapado, o '' si falta.
 * @property {string} [falta]  Lo que se pide mientras falta. Con rótulo, su botón dice `poner`.
 * @property {string} [poner]  "¿Cuál?", si no se dice otra cosa.
 * @property {boolean} [opcional] Se puede dejar así: sin resaltador, y su botón dice "Opcional" (ADR 366).
 * @property {string} [icono]  El de lo opcional y el de un botón sin rótulo.
 * @property {boolean} [necesario] Conviene llenarlo: su botón va lleno.
 * @property {string} [accion] Si no abre una hoja con la acción de siempre.
 */

/** Lo que ya está se escribe encima: su señal de que se puede corregir. */
export const LAPIZ = `<span class="fac__lapiz" aria-hidden="true">${icon('edit')}</span>`;

const _logo = html => `<span class="ano-logo" aria-hidden="true">${html}</span>`;

// ── LOS DATOS ────────────────────────────────────────────────────

/** Con qué se pagó o a dónde llegó; con tarjeta, también las cuotas. @returns {Dato[]} */
export function datoDeLaCuenta(a, { cuentas, tarjetas, rotulo, falta }) {
  const id = String(a.cuentaId ?? '');
  const tarjeta = tarjetas.find(t => TARJETA_PREFIJO + t.id === id);
  if (tarjeta) {
    return [
      { hoja: 'cuenta', rotulo, valor: _logo(icon('deudas')) + esc(tarjeta.descripcion || 'Tarjeta') },
      { hoja: 'cuotas', rotulo: 'A cuántas cuotas', valor: a.cuotas > 1 ? `${a.cuotas} cuotas` : 'Una cuota' },
    ];
  }
  const c = cuentas.find(x => x.id === id);
  const valor = c ? bancoAvatar(c.banco, c.icono) + esc(c.nombre)
    : a.bancoNuevo && a.tipo === 'ingreso' ? bancoAvatar(a.bancoNuevo) + esc(a.bancoNuevo)
      : a.cuentaId === '' ? 'Otra cuenta' : '';
  return [{ hoja: 'cuenta', rotulo, valor, falta, icono: 'cuentas', necesario: true }];
}

/** @returns {Dato} */
export const datoDeLaFecha = (a, hoyISO, hora = '') => ({ hoja: 'fecha', rotulo: 'Fecha', valor: esc(diaCorto(a.fecha, hoyISO)) + (hora ? `, ${hora}` : '') });

/** @returns {Dato} */
export const datoDeLaCategoria = (a, personalizadas) => ({
  hoja: 'categoria', rotulo: 'Categoría', falta: 'Categoría', icono: 'filtro',
  valor: a.categoria ? _logo(iconoCategoria(iconoDeCategoriaGasto(a.categoria, personalizadas))) + (a.categoria === CARRO_O_MOTO ? '¿Moto o carro?' : esc(a.categoria)) : '',
});

/** @returns {Dato} */
export const datoDeLoQueSeRepite = frecuencia => ({ hoja: 'repite', rotulo: 'Se repite', valor: frecuencia ? esc(cadaCuanto(frecuencia)) : '', falta: '¿Se repite?', opcional: true, icono: 'recurring' });

// ── LO QUE SE VE ─────────────────────────────────────────────────

const _abre = (d, accion) => `data-action="${d.accion ?? accion}" data-hoja="${d.hoja}" aria-haspopup="dialog"`;

const _lleno = (d, accion, nuevo) => `
  <button type="button" class="fac__fila${nuevo ? ' fac__fila--nueva' : ''}" ${_abre(d, accion)}><span>${d.rotulo}</span> <b>${d.valor}${icon('chevron-down')}</b></button>`;

/**
 * El espacio por llenar: resaltado, con su pregunta. Lo opcional, en línea de
 * puntos. Sin rótulo, el botón va solo y lo dice todo.
 */
const _falta = (d, accion) => `
  <button type="button" class="fac__fila fac__fila--falta"${d.necesario ? ' data-necesario' : ''}${d.opcional ? ' data-opcional' : ''} ${_abre(d, accion)}>${d.rotulo ? `<span>${d.rotulo}</span> <b>${d.opcional ? 'Opcional' : d.poner ?? '¿Cuál?'}${icon(d.opcional ? d.icono : 'chevron-down')}` : `<b>${icon(d.icono)}${d.falta}`}</b></button>`;

/**
 * Los renglones, cada uno en su lugar: el que falta espera ahí mismo a que lo
 * llenen (ADR 347 D2).
 * @param {Dato[]} lista
 * @param {{ accion: string, nuevos?: Set<string> }} d `nuevos`: los que acaban de entrar, que se resaltan un momento.
 */
export const htmlRenglones = (lista, { accion, nuevos = new Set() }) => lista.map(d => (d.valor ? _lleno(d, accion, nuevos.has(d.hoja)) : d.falta ? _falta(d, accion) : '')).join('');

/** Lo que Finko solo leyó: no se toca. @param {[string, string][]} filas Rótulo y valor. */
export const htmlLeido = (titulo, filas) => (filas.length ? `
  <p class="fac__sub">${titulo}</p>
  ${filas.map(([rotulo, valor]) => `<p class="fac__fila fac__fila--leida"><span>${esc(rotulo)}</span> <b>${esc(valor)}</b></p>`).join('')}` : '');

/** El renglón del valor. @param {string} valor El HTML del campo o del botón. */
export const htmlTotal = valor => `<span class="fac__total" aria-hidden="true">Total${LAPIZ}</span>${valor}`;

/**
 * El papel, como el que imprimen en la caja. El código de barras sale cuando
 * no falta nada necesario: lo decide el CSS.
 * @param {{ tipo: string, cambiar?: string, cuerpo: string, pie?: string }} d
 *   `cambiar`: el botón de cambiar qué es, si se puede. `pie`: cómo queda la cuenta.
 */
export const htmlPapel = ({ tipo, cambiar = '', cuerpo, pie = '' }) => `
  <div class="fac__hoja">
    <div class="fac__cab"><span aria-hidden="true">${isotipo()}Finko</span>${cambiar || `<b>${esc(tipo)}</b>`}</div>
    ${cuerpo}
    ${pie}
    <div class="fac__barras" aria-hidden="true">${htmlFacturaBarras(tipo)}</div>
  </div>`;

/** Qué renglones cambiaron desde la última vez que se pintó. `de`: de qué factura son; si es otra, ninguno es nuevo. */
export function recordarRenglones() {
  let antes = new Map();
  let deAntes = null;
  return (lista, de) => {
    const ahora = new Map(lista.filter(d => d.valor).map(d => [d.hoja, d.valor]));
    const nuevos = new Set(de === deAntes ? [...ahora.keys()].filter(k => ahora.get(k) !== antes.get(k)) : []);
    antes = ahora;
    deAntes = de;
    return nuevos;
  };
}
