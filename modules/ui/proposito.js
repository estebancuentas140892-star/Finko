/**
 * proposito.js - banner de propósito de sección (ADR 016, revisión 2026-07-03: EP.7).
 *
 * Reglas:
 * - htmlBannerProposito() es pura: sin DOM, sin S. Testeable en happy-dom/Node.
 * - Divulgación progresiva: el banner es la única descripción de la sección y
 *   solo se muestra mientras la sección no tiene datos (`tieneDatos === false`).
 * - renderBannerProposito() inyecta en el DOM; cada dominio decide su propio
 *   `tieneDatos` reusando el predicado de su empty state.
 * - ADR 107 D5 (MV2.13): el banner es el título y el cuerpo del vacío. La
 *   pregunta con que abre cada texto pasa a título y el resto a cuerpo, sin
 *   cambiar una palabra del copy aprobado; el vacío de la misma sección calla
 *   su propio mensaje por CSS y deja solo su botón y su línea hermana.
 */

import { esc as _esc } from '../infra/utils.js';
import { htmlTinoSol } from '../infra/ilustraciones.js';

/**
 * Copy por sección (ADR 016). Agregar aquí en EP.2-EP.4 para sumar secciones.
 * Clave: el hash de la sección (sin '#').
 */
export const PROPOSITOS_SECCION = {
  apartados: {
    titulo: '¿Para qué sirve Reservas?',
    texto: '¿Te ha pasado que se acaban a la vez el champú, el desodorante y el talco, y la compra sale más cara de lo que pensabas? Lo que compras de vez en cuando no lo tienes presente, pero junto suma mucho. Reservas te ayuda a evitarlo: separa poco a poco el dinero de esas compras, y cuando llegue el momento ya lo tendrás listo.',
  },
  gast: {
    titulo: '¿Para qué sirve Gastos?',
    texto: '¿Sabes en qué se te va el dinero cada mes? Muchas veces se escapa en compras pequeñas que ni recordamos. Gastos te muestra en qué gastas de verdad, para que descubras hábitos que puedes mejorar y decidas con información.',
  },
  compromisos: {
    titulo: '¿Para qué sirve Por pagar?',
    texto: '¿Se te ha pasado un pago, o pagas y pagas y la deuda no baja? Acá está todo lo que debes: el arriendo y los servicios de cada mes, y las deudas con su plan de salida para que pagues menos intereses. Un solo lugar para saber qué falta pagar y en qué orden conviene.',
  },
  agenda: {
    titulo: '¿Para qué sirve Calendario?',
    texto: '¿Se te ha pasado un pago y te tocó asumir intereses o recargos? Las fechas se acumulan y es fácil olvidar una. Calendario reúne tus pagos periódicos en un solo lugar para que no se te pase ninguno y evites cobros por mora.',
  },
  presupuesto: {
    titulo: '¿Para qué sirve Límites de gasto?',
    // ADR 137 D6: acota el ADR 017 D7 solo en este banner. Quien lo lee no
    // tiene ingresos ni límites, así que tampoco tiene un plan: el texto habla
    // del problema y de lo que hace un límite, sin pedir el plan primero.
    texto: '¿Gastas más de lo que pensabas y no sabes en qué se fue el dinero? Es común: las compras del día a día se suman sin que lo notes. Límites de gasto te deja decidir cuánto quieres gastar en cada cosa, como restaurantes o transporte, y te muestra cuánto te queda antes de pasarte.',
  },
  metas: {
    titulo: '¿Para qué sirve Metas?',
    texto: '¿Tienes un sueño pero no sabes cómo llegar a él? Sin un plan, ahorrar para algo grande se siente imposible. Metas convierte cada objetivo en un plan de ahorro con pasos claros: cuánto apartar y cuándo lo vas a lograr.',
  },
  ahorro: {
    titulo: '¿Para qué sirve el Fondo de emergencia?',
    texto: '¿Qué pasaría si mañana llega un gasto inesperado? Sin un respaldo, un imprevisto se cubre con deuda o desarma tus planes. Fondo de emergencia es tu colchón para los momentos difíciles: aquí lo construyes poco a poco y ves cuántos meses de tranquilidad ya tienes.',
  },
  inversion: {
    titulo: '¿Para qué sirve Inversión?',
    texto: '¿Tu dinero está creciendo o solo guardado? El dinero quieto pierde valor con el tiempo por la inflación. Inversión te ayuda a llevar el registro de lo que inviertes y ver cómo tu patrimonio crece más allá del ahorro.',
  },
  tesoreria: {
    titulo: '¿Para qué sirve Mis cuentas?',
    texto: '¿Tienes claro cuánto dinero tienes y dónde está? Con varias cuentas y billeteras es fácil perder el rastro. Mis cuentas reúne todo tu dinero en un solo lugar y te ayuda a distribuir cada ingreso de forma inteligente.',
  },
  analisis: {
    titulo: '¿Para qué sirve Análisis?',
    texto: '¿Tus números te dicen algo o son solo cifras sueltas? Registrar movimientos sirve de poco si no entiendes qué significan. Análisis transforma tus datos en información clara para que tomes mejores decisiones con tu dinero.',
  },
  personales: {
    titulo: '¿Para qué sirve Me deben?',
    texto: '¿Le prestaste dinero a alguien y ya no recuerdas cuánto ni a quién? Los préstamos entre conocidos se olvidan fácil y generan incomodidad. Me deben lleva la cuenta de lo que te deben: quién, cuánto y desde cuándo, sin malos ratos.',
  },
};

/**
 * Tino acompaña el vacío de cada sección (ADR 127 D6): es el momento en que
 * alguien llega sin datos y necesita saber para qué sirve el lugar. La pose
 * dice el tono: explica lo que hace la sección, anima donde el objetivo es
 * un sueño, saluda en Mis cuentas, el primer paso de la guía de Inicio. Desde
 * el ADR 129, donde hay una pose que cuenta la sección, va esa: el calendario
 * en Por pagar y Calendario, la hoja bajo la lluvia en el Fondo, la semilla
 * en Inversión, el regalo en Me deben, la mano en el mentón en Análisis. Con
 * datos el banner no se pinta, y Tino se va con él.
 */
export const TINO_POR_SECCION = Object.freeze({
  gast:        'explica',
  presupuesto: 'explica',
  apartados:   'explica',
  compromisos: 'con-calendario', // Por pagar (ADR 129)
  agenda:      'con-calendario', // Calendario (ADR 129)
  analisis:    'pensando',       // ADR 129
  personales:  'compartir',      // Me deben (ADR 129)
  inversion:   'sembrar',        // ADR 129
  ahorro:      'reserva',        // el Fondo de emergencia (ADR 129)
  metas:       'anima',
  tesoreria:   'saluda',
});

// ── RENDER ───────────────────────────────────────────────────────

/**
 * Parte el copy en la pregunta con que abre y el resto. Si el texto no abre
 * con una pregunta, todo va al cuerpo. `pregunta + ' ' + cuerpo` reconstruye
 * el texto original.
 *
 * @param {string} texto
 * @returns {{pregunta: string, cuerpo: string}}
 */
export function partirProposito(texto) {
  const fin = texto.indexOf('?');
  if (!texto.startsWith('¿') || fin < 0) return { pregunta: '', cuerpo: texto };
  return { pregunta: texto.slice(0, fin + 1), cuerpo: texto.slice(fin + 1).trim() };
}

/**
 * Devuelve el HTML del banner de propósito para `seccion`, o '' si la sección
 * no tiene copy o ya tiene datos (divulgación progresiva).
 * Pura: no lee S, no toca el DOM.
 *
 * @param {string} seccion - clave de PROPOSITOS_SECCION (ej. 'apartados').
 * @param {boolean} tieneDatos - true si la sección ya tiene datos del usuario.
 * @returns {string} HTML listo para inyectar, o ''.
 */
export function htmlBannerProposito(seccion, tieneDatos = false) {
  const info = PROPOSITOS_SECCION[seccion];
  if (!info || tieneDatos) return '';
  const { pregunta, cuerpo } = partirProposito(info.texto);
  const tituloHtml = pregunta ? `<h2 class="banner-proposito__titulo">${pregunta}</h2>` : '';
  const tino = htmlTinoSol(TINO_POR_SECCION[seccion] ?? 'explica', { tamano: 120, encuadre: 'medio', clase: 'banner-proposito__tino' });
  return `
    <div class="banner-proposito" data-seccion="${_esc(seccion)}">
      ${tino}
      ${tituloHtml}
      <p class="banner-proposito__texto">${cuerpo}</p>
    </div>`;
}

/**
 * Inyecta el banner de propósito en `#proposito-{seccion}`.
 * No-op si el slot no existe en el DOM.
 *
 * @param {string} seccion
 * @param {boolean} tieneDatos - true si la sección ya tiene datos del usuario.
 */
export function renderBannerProposito(seccion, tieneDatos) {
  const el = document.getElementById(`proposito-${seccion}`);
  if (!el) return;
  el.innerHTML = htmlBannerProposito(seccion, tieneDatos);
}
