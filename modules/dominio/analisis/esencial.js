/**
 * analisis/esencial.js - Análisis en el nivel Principiante (NIV.1, ADR 230 D7;
 * ADR 266).
 *
 * "Así va tu mes": te entró, salió y te queda, en qué se fue y "Fíjate en
 * esto", hasta tres consejos sobre cómo va su dinero. En pesos y sin
 * porcentajes. Una sola gráfica (las barras de en qué se fue) y Tino que
 * acompaña. Es la misma pantalla en el teléfono y en el escritorio.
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
            <span class="ana-esencial__barra" aria-hidden="true"><span style="width:${ancho}%;--tramo:var(--fk-cat-${tonoDeCategoria(c.categoria)})"></span></span>
          </span>
        </li>`;
}

/** El icono de cada tono de consejo. */
const _ICONO_TONO = Object.freeze({ atencion: 'i-alert', ojo: 'i-lightbulb', bien: 'i-check-circle' });

/**
 * Lo que dice cada consejo (ADR 266 D2): un título corto y una frase con el
 * hecho y qué hacer. Sin porcentajes ni palabras de finanzas.
 * @param {ReturnType<typeof import('./logic.js').consejosDelMes>[number]} c
 * @param {(n: number) => string} m
 * @returns {{ titulo: string, texto: string, accion?: string }}
 */
export function textoConsejo(c, m) {
  const cat = c.categoria ? _esc(c.categoria) : '';
  switch (c.tipo) {
    case 'gasta-mas':
      return {
        titulo: 'Salió más de lo que entró',
        texto: `Este mes salieron <strong>${m(c.monto)}</strong> más de lo que te entró.${cat ? ` De lo que puedes bajar, lo que más pesó fue ${cat}: empieza por ahí.` : ''}`,
      };
    case 'no-alcanza':
      return {
        titulo: 'Lo que falta pagar no cabe',
        texto: `Aún te faltan <strong>${m(c.monto)}</strong> en cuentas y cuotas de este mes, y te quedan ${m(c.monto2)}. Separa primero lo de esas cuentas.`,
      };
    case 'ritmo':
      return {
        titulo: 'Vas rápido este mes',
        texto: `Si sigues así, al final del mes habrán salido unos <strong>${m(c.monto)}</strong>, y te entró ${m(c.monto2)}. Frena un poco en lo que no es necesario.`,
      };
    case 'mas-que-antes':
      return {
        titulo: 'Vas por encima del mes pasado',
        texto: `A esta misma fecha del mes pasado habías gastado <strong>${m(c.monto)}</strong> menos.`,
      };
    case 'hormiga':
      return {
        titulo: 'Las compras pequeñas suman',
        texto: `${_cuantos(c.monto2, 'compra pequeña', 'compras pequeñas')} de gusto ya suman <strong>${m(c.monto)}</strong>. Una a una no se notan; juntas, sí.`,
      };
    case 'una-cosa':
      return {
        titulo: `${cat} es lo que más pesa`,
        texto: `Ahí se fueron <strong>${m(c.monto)}</strong> de los ${m(c.monto2)} que salieron. Si bajas un poco solo en eso, se nota en todo el mes.`,
      };
    case 'tarjeta':
      return {
        titulo: 'Compraste con tarjeta de crédito',
        texto: `Esas compras suman <strong>${m(c.monto)}</strong>. No salen hoy, pero las pagas después. Si las difieres a cuotas, te cobran intereses.`,
      };
    case 'ahorros':
      return {
        titulo: 'Usaste lo que habías guardado',
        texto: `Fueron <strong>${m(c.monto)}</strong>. No cuentan en lo que salió este mes, porque ya los tenías apartados. Para eso ahorraste.`,
      };
    case 'sin-ingresos':
      return {
        titulo: 'Anota lo que te entra',
        texto: 'Sin tu sueldo o tus pagos, Finko no puede decirte si te alcanza el dinero.',
        accion: '<button type="button" class="ana-esencial__enlace" data-action="nuevo-ingreso-puntual">Anotar un ingreso</button>',
      };
    case 'ahorra':
      return {
        titulo: 'Vas bien',
        texto: `Te quedan <strong>${m(c.monto)}</strong>. Si guardas una parte hoy, no se te va en el resto del mes.`,
      };
    default:
      return {
        titulo: 'Sigue anotando',
        texto: 'Entre más gastos anotes, mejor te ayuda Finko a ver en qué se te va el dinero.',
      };
  }
}

function _htmlConsejos(consejos, m) {
  if (!consejos.length) return '';
  const filas = consejos.map((c) => {
    const t = textoConsejo(c, m);
    return `
        <li class="ana-esencial__consejo ana-esencial__consejo--${c.tono}" data-consejo="${c.tipo}">
          <span class="ana-esencial__consejo-icono" aria-hidden="true"><svg class="icon"><use href="#${_ICONO_TONO[c.tono] ?? 'i-lightbulb'}"/></svg></span>
          <span class="ana-esencial__consejo-textos">
            <strong class="ana-esencial__consejo-titulo">${t.titulo}</strong>
            <span class="ana-esencial__nota">${t.texto}</span>
            ${t.accion ?? ''}
          </span>
        </li>`;
  }).join('');
  return `
      <section class="ana-esencial__bloque" aria-labelledby="ana-esencial-consejos">
        <h3 class="ana-esencial__pregunta" id="ana-esencial-consejos">Fíjate en esto</h3>
        <ul class="ana-esencial__consejos" role="list">${filas}
        </ul>
      </section>`;
}

/**
 * La pantalla. Sin gastos ni ingresos en el mes, Tino explica qué va a
 * aparecer y ofrece anotar el primero.
 *
 * @param {{
 *   datos: ReturnType<typeof import('./logic.js').tuMesEnTresRespuestas>,
 *   consejos?: ReturnType<typeof import('./logic.js').consejosDelMes>,
 *   hoyISO: string,
 *   oculto?: boolean,
 *   personalizadas?: Array<{ nombre: string, icono: string }>,
 * }} opciones
 * @returns {string}
 */
export function htmlTuMesEsencial({ datos: d, consejos = [], hoyISO, oculto = false, personalizadas = [] }) {
  const m = (n) => (oculto ? SALDO_MASCARA_CUENTA : f(n));
  const grande = (n) => (oculto ? SALDO_MASCARA : f(n));
  const mesNombre = _MESES[Number(hoyISO.slice(5, 7)) - 1] ?? '';

  if (d.cuantos === 0 && d.cuantosIngresos === 0) {
    return `
    <section class="ana-esencial ana-esencial--vacio" aria-labelledby="ana-esencial-titulo">
      ${htmlTinoSol('grafica', { clase: 'ana-esencial__tino tino-detras' })}
      <div class="ana-esencial__cuadro">
      <h2 class="ana-esencial__titulo" id="ana-esencial-titulo">Aquí verás cómo va tu mes</h2>
      <p class="ana-esencial__intro">Cuánto te entró, cuánto salió, cuánto te queda y en qué se fue. Se arma solo con lo que anotes.</p>
      <div class="ana-esencial__acciones">
        <button type="button" class="btn btn-primary" data-action="nuevo-gasto" data-fecha="${hoyISO}"><svg class="icon" aria-hidden="true"><use href="#i-plus"/></svg>Anotar un gasto</button>
        <button type="button" class="btn btn-ghost" data-action="nuevo-ingreso-puntual">Anotar un ingreso</button>
      </div>
      </div>
      ${_htmlVerCompleto()}
    </section>`;
  }

  const mayor = d.categorias[0];
  const vistas = d.categorias.slice(0, CATEGORIAS_ESENCIAL);
  const resto = d.categorias.length - vistas.length;
  const conIngresos = d.entro > 0;
  const falta = conIngresos && d.quedan < 0;

  const queda = conIngresos
    ? `<p class="ana-esencial__cifra">${grande(Math.abs(d.quedan))}</p>
          <p class="ana-esencial__nota">${falta ? 'Salió más de lo que entró.' : 'Lo que entró menos lo que salió.'}</p>`
    : `<p class="ana-esencial__nota">Anota lo que te entró para saberlo.</p>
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
        ${htmlTinoSol('grafica', { tamano: 104, clase: 'ana-esencial__tino' })}
        <div class="ana-esencial__cabeza-textos">
          <h2 class="ana-esencial__titulo" id="ana-esencial-titulo">Así va tu mes</h2>
          <p class="ana-esencial__intro">Del 1 de ${mesNombre} a hoy.</p>
        </div>
      </div>
      <ol class="ana-esencial__respuestas" role="list">
        <li class="ana-esencial__respuesta ana-esencial__respuesta--entro">
          <h3 class="ana-esencial__pregunta">Te entró</h3>
          <p class="ana-esencial__cifra">${grande(d.entro)}</p>
          <p class="ana-esencial__nota">${d.cuantosIngresos > 0 ? `${_cuantos(d.cuantosIngresos, 'ingreso', 'ingresos')}.` : 'Aún no anotas ingresos.'}</p>
        </li>
        <li class="ana-esencial__respuesta ana-esencial__respuesta--salio">
          <h3 class="ana-esencial__pregunta">Salió</h3>
          <p class="ana-esencial__cifra">${grande(d.salio)}</p>
          <p class="ana-esencial__nota">${d.cuantos > 0 ? `${_cuantos(d.cuantos, 'gasto o pago', 'gastos y pagos')}.` : 'Aún no anotas gastos.'}</p>
        </li>
        <li class="ana-esencial__respuesta ana-esencial__respuesta--queda${falta ? ' ana-esencial__respuesta--falta' : ''}">
          <h3 class="ana-esencial__pregunta">${falta ? 'Te faltó' : 'Te queda'}</h3>
          ${queda}
        </li>
      </ol>
      <section class="ana-esencial__bloque" aria-labelledby="ana-esencial-enque">
        <h3 class="ana-esencial__pregunta" id="ana-esencial-enque">¿En qué se fue?</h3>
        ${enQue}
      </section>
      ${_htmlConsejos(consejos, m)}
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
      <button type="button" class="ana-esencial__enlace" data-action="analisis-ver-esencial">Volver a lo sencillo</button>
    </div>`;
}
