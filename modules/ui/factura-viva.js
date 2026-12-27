/**
 * factura-viva.js - la factura que se va llenando (ADR 326). Es el formulario
 * y el resultado a la vez: cada dato que se escoge entra como un renglón, y
 * lo que falta espera abajo, en un botón que se va al llenarlo.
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
 * Un dato de la factura. Con `valor` es un renglón; sin él, un botón abajo.
 * @typedef {object} Dato
 * @property {string} hoja     La hoja que lo cambia.
 * @property {string} rotulo   Cómo se llama en la factura: "Pagaste con".
 * @property {string} [valor]  HTML ya escapado, o '' si falta.
 * @property {string} [falta]  Lo que dice su botón mientras falta.
 * @property {string} [icono]  El de ese botón.
 * @property {boolean} [necesario] Conviene llenarlo: su botón va en verde y de primero.
 * @property {string} [accion] Si no abre una hoja con la acción de siempre.
 */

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
export const datoDeLoQueSeRepite = frecuencia => ({ hoja: 'repite', rotulo: 'Se repite', valor: frecuencia ? esc(cadaCuanto(frecuencia)) : '', falta: '¿Se repite?', icono: 'recurring' });

// ── LO QUE SE VE ─────────────────────────────────────────────────

const _abre = (d, accion) => `data-action="${d.accion ?? accion}" data-hoja="${d.hoja}" aria-haspopup="dialog"`;

/**
 * Los renglones ya llenos. Se tocan para cambiarlos.
 * @param {Dato[]} lista
 * @param {{ accion: string, nuevos?: Set<string> }} d `nuevos`: los que acaban de entrar, que se resaltan un momento.
 */
export const htmlRenglones = (lista, { accion, nuevos = new Set() }) => lista.filter(d => d.valor).map(d => `
  <button type="button" class="fac__fila${nuevos.has(d.hoja) ? ' fac__fila--nueva' : ''}" ${_abre(d, accion)}><span>${d.rotulo}</span> <b>${d.valor}${icon('chevron-down')}</b></button>`).join('');

/** Lo que Finko solo leyó: no se toca. @param {[string, string][]} filas Rótulo y valor. */
export const htmlLeido = (titulo, filas) => (filas.length ? `
  <p class="fac__sub">${titulo}</p>
  ${filas.map(([rotulo, valor]) => `<p class="fac__fila fac__fila--leida"><span>${esc(rotulo)}</span> <b>${esc(valor)}</b></p>`).join('')}` : '');

/**
 * Los datos que faltan, cerca del pulgar: lo necesario en verde y lo demás en
 * línea punteada.
 * @param {Dato[]} lista
 * @param {{ accion: string, titulo?: string }} d
 */
export function htmlPorLlenar(lista, { accion, titulo }) {
  const faltan = lista.filter(d => !d.valor && d.falta).sort((a, b) => Number(Boolean(b.necesario)) - Number(Boolean(a.necesario)));
  if (!faltan.length) return '';
  const dicho = titulo ?? (faltan.some(d => d.necesario) ? 'Falta' : 'Puedes agregar');
  return `
  <div class="fac-faltan" role="group" aria-label="${dicho || 'Más datos'}">${dicho ? `<p aria-hidden="true">${dicho}</p>` : ''}
    ${faltan.map(d => `<button type="button"${d.necesario ? ' data-necesario' : ''} ${_abre(d, accion)}>${icon(d.icono)}<span>${d.falta}</span></button>`).join('')}
  </div>`;
}

/**
 * El papel. El código de barras sale cuando ya está completa: lo decide el
 * CSS, mirando si quedó algo vacío.
 * @param {{ tipo: string, cambiar?: string, cuerpo: string }} d `cambiar`: el botón de cambiar qué es, si se puede.
 */
export const htmlPapel = ({ tipo, cambiar = '', cuerpo }) => `
  <div class="fac__hoja">
    <div class="fac__cab"><span aria-hidden="true">${isotipo()}Finko</span>${cambiar || `<b>${esc(tipo)}</b>`}</div>
    ${cuerpo}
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
