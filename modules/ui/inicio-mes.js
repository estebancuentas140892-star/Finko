/**
 * ui/inicio-mes.js - las piezas del mes en Inicio, en el teléfono (INI.9, [ADR 270](../../docs/DECISIONS/270-inicio-por-niveles-en-el-telefono.md); desde el ADR 284, sin la lista de pagos).
 *
 * Lo que queda por pagar, el plan guardado, el fondo que no está a la mano,
 * el límite que se acerca y los gastos del mes. Lo que hay que hacer vive en
 * `ui/por-resolver.js`. Las cifras salen de `infra/inicio.js`, la misma cuenta
 * del encabezado.
 *
 * Funciones puras: reciben los datos y devuelven HTML. Las pinta
 * `ui/atencion-hoy.js`.
 */

import { f, esc } from '../infra/utils.js';
import { icon } from '../infra/icons.js';
import { fechaDelFondo } from '../infra/plan-pagos.js';

export const MASCARA = '$ ••••••';

/** El plan que la persona guardó: ocupa el lugar de lo que falta. */
export function htmlPlan({ titulo, texto }, h = 'h3') {
  return `
    <section class="ini-pieza ini-plan">
      <${h} class="ini-plan__titulo">${titulo}</${h}>
      <p class="ini-plan__texto">${esc(texto)}</p>
      <button type="button" class="ini-boton ini-boton--linea" data-action="inicio-opciones" aria-haspopup="dialog" aria-label="Cambiar tu plan">Cambiar</button>
    </section>`;
}

/**
 * El fondo que no se puede usar hoy va aparte, y no cuenta en lo disponible
 * (D9). Tocarlo deja cambiar la respuesta.
 */
export function htmlFondoAparte(dinero, { oculto }) {
  if (!dinero || dinero.aLaMano) return '';
  const banco = dinero.acceso === 'banco';
  const detalle = banco ? 'Hay que ir para sacarlo'
    : dinero.accesoHasta ? `Hasta el ${fechaDelFondo(dinero.accesoHasta)}` : 'Todavía no se puede usar';
  return `
    <button type="button" class="ini-pieza ini-fila ini-fila--fondo" data-action="inicio-fondo-acceso" aria-haspopup="dialog">
      ${icon(banco ? 'cuentas' : 'lock')}
      <span class="ini-fila__textos"><span class="ini-nombre">${banco ? 'Fondo en el banco' : 'Fondo en un CDT'}</span><span class="ini-fila__dato">${detalle}</span></span>
      <span class="ini-fila__fin"><span class="ini-cifra">${oculto ? MASCARA : f(dinero.guardado)}</span>${icon('chevron-right', 'icon ini-chev')}</span>
    </button>`;
}

/**
 * Lo que queda por pagar, en una fila que lleva al Calendario (ADR 284 D5).
 * Avanzado lo lee como el saldo que quedaría.
 *
 * @param {ReturnType<typeof import('../infra/inicio.js').dineroDeInicio>} dinero
 * @param {number} cuantos pagos que faltan este mes.
 */
export function htmlCalendario(dinero, cuantos, { nivel, oculto }) {
  const { queda, pagos, ultimoDia } = dinero;
  if (nivel === 'avanzado') {
    if (!cuantos) return '';
    return `
    <div class="ini-cabeza"><h2 class="ini-titulo">Flujo hasta el ${ultimoDia}</h2><a class="ini-enlace" href="#agenda">Calendario${icon('chevron-right')}</a></div>
    <section class="ini-pieza ini-despues ini-despues--denso">
      <div class="ini-despues__fila"><h3 class="ini-despues__titulo"><span>Saldo libre proyectado<small>Lo libre menos tus pagos, al ${ultimoDia}</small></span></h3>
        <p class="ini-despues__cifra" data-cabe="tarjeta">${oculto ? MASCARA : `${queda < 0 ? '-' : ''}${f(Math.abs(queda))}`}</p></div>
    </section>`;
  }
  const cuales = cuantos ? `${cuantos === 1 ? '1 pago' : `${cuantos} pagos`} hasta el ${ultimoDia}.` : `No quedan pagos hasta el ${ultimoDia}`;
  // Principiante lee lo que le queda arriba, en "Puedes gastar".
  const despues = !cuantos || queda < 0 || nivel === 'principiante' || oculto ? '' : queda === 0 ? ' Te alcanza justo.' : ` Te quedan libres ${f(queda)}.`;
  return `
    <a class="ini-pieza ini-fila" href="#agenda">
      ${icon('agenda')}
      <span class="ini-fila__textos"><span class="ini-nombre">Calendario</span><span class="ini-fila__dato">${despues ? cuales + despues : cuales.replace(/\.$/, '')}</span></span>
      <span class="ini-fila__fin">${cuantos ? `<span class="ini-cifra">${oculto ? MASCARA : f(pagos)}</span>` : ''}${icon('chevron-right', 'icon ini-chev')}</span>
    </a>`;
}

/**
 * Un límite que está cerca. Todavía no hay nada que resolver, así que no va
 * en la lista. Principiante lo lee como consejo; los demás, con su barra.
 *
 * @param {import('../infra/avisos.js').Aviso[]} avisos los de límites que se acercan, el más urgente primero.
 */
export function htmlLimite(avisos, { nivel, oculto }) {
  const [a] = avisos;
  if (!a) return '';
  const gastado = Number(a.monto) || 0;
  const tope = Number(a.extra?.asignado) || 0;
  const nombre = esc(a.nombre);
  if (nivel === 'principiante') {
    const frase = oculto
      ? `En ${nombre} estás cerca de lo que querías gastar este mes.`
      : `En ${nombre} llevas ${f(gastado)}, y querías gastar ${f(tope)}.`;
    return `
    <a class="ini-pieza ini-consejo" href="#presupuesto">${icon('lightbulb')}
      <span><b>Un consejo</b>${frase}</span></a>`;
  }
  const mas = avisos.length - 1;
  return `
    <a class="ini-pieza ini-limite" href="#presupuesto">
      <span class="ini-limite__cabeza">
        <span class="ini-limite__teja" aria-hidden="true">${icon('presupuesto')}</span>
        <span class="ini-fila__textos"><span class="ini-nombre">${nombre} está cerca de su límite</span>
          <span class="ini-fila__dato">${oculto ? '' : `${f(gastado)} de ${f(tope)}`}${mas > 0 ? `${oculto ? '' : '. '}Y ${mas} ${mas === 1 ? 'límite' : 'límites'} más` : ''}</span></span>
      </span>
      ${oculto ? '' : `<span class="ini-limite__barra" style="--hasta:${((gastado / tope) * 100).toFixed(1)}%" aria-hidden="true"><i></i><b></b><s></s></span>`}
    </a>`;
}

/** "Gastos del mes": lo del día a día, como lo dice Gastos. '' sin gastos. */
export function htmlGastosDelMes(total, cuantos, { oculto }) {
  if (!cuantos) return '';
  return `
    <a class="ini-pieza ini-fila" href="#gast">
      ${icon('gastos')}
      <span class="ini-fila__textos"><span class="ini-nombre">Gastos del mes</span><span class="ini-fila__dato">${cuantos === 1 ? '1 gasto' : `${cuantos} gastos`}</span></span>
      <span class="ini-fila__fin"><span class="ini-cifra">${oculto ? MASCARA : f(total)}</span>${icon('chevron-right', 'icon ini-chev')}</span>
    </a>`;
}
