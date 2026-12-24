/**
 * ui/inicio-mes.js - las piezas del mes en Inicio, en el teléfono (INI.9, [ADR 270](../../docs/DECISIONS/270-inicio-por-niveles-en-el-telefono.md); desde el ADR 284, sin la lista de pagos).
 *
 * Lo que queda por pagar, el plan guardado, el fondo que no está a la mano,
 * y el límite que se acerca. Lo que hay que hacer vive en
 * `ui/por-resolver.js`. Las cifras salen de `infra/inicio.js`, la misma cuenta
 * del encabezado.
 *
 * Funciones puras: reciben los datos y devuelven HTML. Las pinta
 * `ui/atencion-hoy.js`.
 */

import { f, esc } from '../infra/utils.js';
import { icon } from '../infra/icons.js';
import { conQueAlcanza } from '../infra/inicio.js';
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
 *
 * @param {ReturnType<typeof import('../infra/inicio.js').dineroDeInicio>} dinero
 * @param {number} cuantos pagos que faltan este mes.
 */
export function htmlCalendario(dinero, cuantos, { nivel, oculto }) {
  const { queda, pagos, ultimoDia } = dinero;
  const cuales = cuantos ? `${cuantos === 1 ? '1 pago' : `${cuantos} pagos`} hasta el ${ultimoDia}.` : `No quedan pagos hasta el ${ultimoDia}`;
  // Principiante lee lo que le queda arriba, en "Puedes gastar".
  let despues = '';
  if (cuantos && !oculto && queda < 0) despues = dinero.minimo < 0 ? '' : ` Te alcanza con ${conQueAlcanza(dinero)}.`;
  else if (cuantos && !oculto && nivel !== 'principiante') despues = queda === 0 ? ' Te alcanza justo.' : ` Te quedan libres ${f(queda)}.`;
  return `
    <a class="ini-pieza ini-fila" href="#agenda">
      ${icon('agenda')}
      <span class="ini-fila__textos"><span class="ini-nombre">Calendario</span><span class="ini-fila__dato">${despues ? cuales + despues : cuales.replace(/\.$/, '')}</span></span>
      <span class="ini-fila__fin">${cuantos ? `<span class="ini-cifra">${oculto ? MASCARA : f(pagos)}</span>` : ''}${icon('chevron-right', 'icon ini-chev')}</span>
    </a>`;
}

/**
 * Un límite que está cerca, con su barra: va en "Ten cuidado" (ADR 287).
 *
 * @param {import('../infra/avisos.js').Aviso[]} avisos los de límites que se acercan, el más urgente primero.
 */
export function htmlLimite(avisos, { oculto }) {
  const [a] = avisos;
  if (!a) return '';
  const gastado = Number(a.monto) || 0;
  const tope = Number(a.extra?.asignado) || 0;
  const nombre = esc(a.nombre);
  const mas = avisos.length - 1;
  const cifras = oculto ? '' : `${f(gastado)} de ${f(tope)}.`;
  const otros = mas > 0 ? `Y ${mas} ${mas === 1 ? 'límite' : 'límites'} más.` : '';
  return `
    <a class="ini-pieza ini-fila" href="#presupuesto">${icon('presupuesto')}
      <span class="ini-fila__textos"><span class="ini-nombre">${nombre} está cerca de su límite</span>
        ${oculto ? '' : `<span class="ini-limite__barra" style="--hasta:${((gastado / tope) * 100).toFixed(1)}%" aria-hidden="true"></span>`}
        <span class="ini-fila__dato">${[cifras, otros].filter(Boolean).join(' ')}</span></span>
      <span class="ini-fila__fin">${icon('chevron-right', 'icon ini-chev')}</span>
    </a>`;
}
