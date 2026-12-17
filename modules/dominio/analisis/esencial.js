/**
 * analisis/esencial.js - Análisis en el nivel Principiante (NIV.1, ADR 230 D7).
 *
 * "Tu mes en tres respuestas": cuánto te entró, cuánto gastaste y en qué se
 * fue, en pesos y sin porcentajes. Una sola gráfica (las barras de en qué se
 * fue) y Tino que acompaña. Es la misma pantalla en el teléfono y en el
 * escritorio.
 *
 * Nada se bloquea: "Ver el análisis completo" muestra el de Intermedio mientras
 * la persona siga en Análisis; al salir, vuelve a lo esencial.
 *
 * Puede leer S. No puede mutarlo.
 */

import { f, esc as _esc } from '../../infra/utils.js';
import { tejaCategoria } from '../../infra/icons.js';
import { iconoDeCategoriaGasto, tonoDeCategoria } from '../../core/constants.js';
import { htmlTinoSol } from '../../infra/ilustraciones.js';
import { SALDO_MASCARA, SALDO_MASCARA_CUENTA } from '../../infra/render.js';

const _MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio',
  'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];

/** Cuántas categorías se ven; las demás se dicen en una línea. */
export const CATEGORIAS_ESENCIAL = 5;

/** "Ver el análisis completo" vale mientras la persona siga en Análisis. */
let _verCompleto = false;

/**
 * @param {boolean} si
 */
export function verAnalisisCompleto(si) {
  _verCompleto = si === true;
}

/** @returns {boolean} */
export function analisisCompletoAbierto() {
  return _verCompleto;
}

/** "1 gasto", "3 gastos". */
function _cuantos(n, uno, varios) {
  return `${n} ${n === 1 ? uno : varios}`;
}

/**
 * La línea de lo que quedó. Solo con ingresos: sin ellos, "te quedan" sería
 * un número que nadie anotó.
 * @param {ReturnType<typeof import('./logic.js').tuMesEnTresRespuestas>} d
 * @param {(n: number) => string} m
 * @returns {string}
 */
export function fraseBalanceEsencial(d, m) {
  if (!(d.entro > 0)) return '';
  if (d.quedan > 0) return `Te quedan <strong>${m(d.quedan)}</strong> de lo que te entró este mes.`;
  if (d.quedan === 0) return 'Gastaste justo lo que te entró este mes.';
  return `Gastaste <strong>${m(-d.quedan)}</strong> más de lo que te entró este mes.`;
}

/** Una categoría en pesos, con su barra contra la mayor (decorativa). */
function _filaCategoria(c, mayor, m, personalizadas) {
  const ancho = mayor > 0 ? Math.max(4, Math.round((c.total / mayor) * 100)) : 0;
  const icono = iconoDeCategoriaGasto(c.categoria, personalizadas) || 'c-otros';
  return `
        <li class="ana-esencial__cat">
          <span class="ana-esencial__teja" aria-hidden="true">${tejaCategoria(icono, 'gastos', tonoDeCategoria(c.categoria))}</span>
          <span class="ana-esencial__cat-info">
            <span class="ana-esencial__cat-linea">
              <span class="ana-esencial__cat-nombre">${_esc(c.categoria)}</span>
              <span class="ana-esencial__cat-monto">${m(c.total)}</span>
            </span>
            <span class="ana-esencial__barra" aria-hidden="true"><span style="width:${ancho}%;--tramo:var(--fk-cat-${tonoDeCategoria(c.categoria)}-barra)"></span></span>
          </span>
        </li>`;
}

/**
 * La pantalla. Sin gastos ni ingresos en el mes, Tino explica qué va a
 * aparecer y ofrece anotar el primero.
 *
 * @param {{
 *   datos: ReturnType<typeof import('./logic.js').tuMesEnTresRespuestas>,
 *   hoyISO: string,
 *   oculto?: boolean,
 *   personalizadas?: Array<{ nombre: string, icono: string }>,
 * }} opciones
 * @returns {string}
 */
export function htmlTuMesEsencial({ datos: d, hoyISO, oculto = false, personalizadas = [] }) {
  const m = (n) => (oculto ? SALDO_MASCARA_CUENTA : f(n));
  const mesNombre = _MESES[Number(hoyISO.slice(5, 7)) - 1] ?? '';

  if (d.cuantosGastos === 0 && d.cuantosIngresos === 0) {
    return `
    <section class="ana-esencial ana-esencial--vacio" aria-labelledby="ana-esencial-titulo">
      ${htmlTinoSol('explica', { tamano: 112, clase: 'ana-esencial__tino' })}
      <h2 class="ana-esencial__titulo" id="ana-esencial-titulo">Aquí verás cómo va tu mes</h2>
      <p class="ana-esencial__intro">Cuánto te entró, cuánto gastaste y en qué se fue. Se arma solo con lo que anotes.</p>
      <div class="ana-esencial__acciones">
        <button type="button" class="btn btn-primary" data-action="nuevo-gasto" data-fecha="${hoyISO}"><svg class="icon" aria-hidden="true"><use href="#i-plus"/></svg>Anotar un gasto</button>
        <button type="button" class="btn btn-ghost" data-action="nuevo-ingreso-puntual">Anotar un ingreso</button>
      </div>
      ${_htmlVerCompleto()}
    </section>`;
  }

  const mayor = d.categorias[0];
  const vistas = d.categorias.slice(0, CATEGORIAS_ESENCIAL);
  const resto = d.categorias.length - vistas.length;
  const balance = fraseBalanceEsencial(d, m);

  const entro = d.cuantosIngresos > 0
    ? `<p class="ana-esencial__nota">${_cuantos(d.cuantosIngresos, 'ingreso anotado', 'ingresos anotados')}.</p>`
    : `<p class="ana-esencial__nota">Aún no anotas lo que te entró este mes.</p>
          <button type="button" class="ana-esencial__enlace" data-action="nuevo-ingreso-puntual">Anotar un ingreso</button>`;
  const enQue = mayor
    ? `<p class="ana-esencial__nota">Lo que más se llevó tu dinero: <strong>${_esc(mayor.categoria)}, ${m(mayor.total)}</strong>.</p>
          <ul class="ana-esencial__cats" role="list">${vistas.map(c => _filaCategoria(c, mayor.total, m, personalizadas)).join('')}
          </ul>
          ${resto > 0 ? `<p class="ana-esencial__nota">Y ${_cuantos(resto, 'categoría más', 'categorías más')} en el análisis completo.</p>` : ''}`
    : '<p class="ana-esencial__nota">Aún no anotas gastos este mes.</p>';

  return `
    <section class="ana-esencial" aria-labelledby="ana-esencial-titulo">
      <div class="ana-esencial__cabeza">
        ${htmlTinoSol('explica', { tamano: 72, clase: 'ana-esencial__tino' })}
        <div class="ana-esencial__cabeza-textos">
          <h2 class="ana-esencial__titulo" id="ana-esencial-titulo">Así va tu mes</h2>
          <p class="ana-esencial__intro">Del 1 de ${mesNombre} a hoy, en tres respuestas.</p>
        </div>
      </div>
      <ol class="ana-esencial__respuestas" role="list">
        <li class="ana-esencial__respuesta">
          <h3 class="ana-esencial__pregunta">¿Cuánto te entró?</h3>
          <p class="ana-esencial__cifra">${oculto ? SALDO_MASCARA : f(d.entro)}</p>
          ${entro}
        </li>
        <li class="ana-esencial__respuesta">
          <h3 class="ana-esencial__pregunta">¿Cuánto gastaste?</h3>
          <p class="ana-esencial__cifra">${oculto ? SALDO_MASCARA : f(d.gastaste)}</p>
          <p class="ana-esencial__nota">${d.cuantosGastos > 0 ? `En ${_cuantos(d.cuantosGastos, 'gasto', 'gastos')}.` : 'Aún no anotas gastos este mes.'}</p>
        </li>
        <li class="ana-esencial__respuesta">
          <h3 class="ana-esencial__pregunta">¿En qué se fue?</h3>
          ${enQue}
        </li>
      </ol>
      ${balance ? `<p class="ana-esencial__balance">${balance}</p>` : ''}
      ${_htmlVerCompleto()}
    </section>`;
}

/** La salida a lo demás: nada se bloquea (ADR 230 D2). */
function _htmlVerCompleto() {
  return `<button type="button" class="ana-esencial__mas" data-action="analisis-ver-completo">Ver el análisis completo<svg class="icon" aria-hidden="true"><use href="#i-chevron-right"/></svg></button>`;
}

/**
 * La franja sobre el análisis completo cuando la persona está en Principiante:
 * dice dónde está y cómo volver.
 * @returns {string}
 */
export function htmlVolverAEsencial() {
  return `
    <div class="ana-esencial__volver" role="note">
      <span>Estás viendo el análisis completo.</span>
      <button type="button" class="ana-esencial__enlace" data-action="analisis-ver-esencial">Volver a tu mes en tres respuestas</button>
    </div>`;
}
