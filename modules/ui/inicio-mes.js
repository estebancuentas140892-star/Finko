/**
 * ui/inicio-mes.js - las piezas del mes en Inicio, en el teléfono (INI.9, [ADR 270](../../docs/DECISIONS/270-inicio-por-niveles-en-el-telefono.md); desde el ADR 284, sin la lista de pagos).
 *
 * En la portada, lo que falta, el plan guardado y el fondo que no está a la
 * mano; en la hoja, lo que queda por pagar y el límite que se acerca. Lo que
 * hay que hacer vive en `ui/por-resolver.js`. Las cifras salen de `infra/inicio.js`, la misma cuenta
 * del encabezado.
 *
 * Funciones puras: reciben los datos y devuelven HTML. Las pinta
 * `ui/atencion-hoy.js`.
 */

import { iconoDeCategoriaGasto } from '../core/constants.js';
import { f, esc, htmlEnLineas } from '../infra/utils.js';
import { icon, iconoCategoria } from '../infra/icons.js';
import { cualesPagos, yaCuentaIngresos } from '../infra/inicio.js';
import { fechaDelFondo } from '../infra/plan-pagos.js';

export const MASCARA = '$ ••••••';


/** Un renglón que lleva a otra parte: ícono con el color de su sección, qué es, un dato y, si hay, la cifra. */
export function htmlRenglon({ parte = '', icono, titulo, dato = '', extra = '', cifra = '', accion = '', href = '', ventana = false }) {
  const dentro = `<span class="ini-icono" aria-hidden="true">${icono}</span>
      <span class="ini-fila__textos"><span class="ini-nombre">${titulo}</span>${extra}${dato ? `<span class="ini-fila__dato">${dato}</span>` : ''}</span>
      <span class="ini-fila__fin">${cifra ? `<span class="ini-cifra">${cifra}</span>` : ''}${icon('chevron-right', 'icon ini-chev')}</span>`;
  const color = parte ? ` data-parte="${parte}"` : '';
  return accion ? `<button type="button" class="ini-fila"${color} data-action="${accion}"${ventana ? ' aria-haspopup="dialog"' : ''}>${dentro}</button>`
    : `<a class="ini-fila"${color} href="${href}">${dentro}</a>`;
}

/** Una caja de la portada: qué pasa, en una frase, y qué se puede hacer. */
const _caja = ({ tono, icono, titulo, texto, boton, nombre }) => `
    <section class="ini-caja ini-caja--${tono}">
      <div class="ini-caja__textos"><h2 class="ini-caja__titulo">${icono}<span>${titulo}</span></h2>${texto ? `<p>${texto}</p>` : ''}</div>
      <button type="button" class="ini-caja__boton" data-action="inicio-opciones" aria-haspopup="dialog"${nombre ? ` aria-label="${nombre}"` : ''}>${boton}</button>
    </section>`;

/** El plan que la persona guardó: ocupa el lugar de lo que falta. */
export const htmlPlan = ({ titulo, texto }) => _caja({ tono: 'plan', icono: icon('check-circle'), titulo, texto: esc(texto), boton: 'Cambiar', nombre: 'Cambiar tu plan' });

/**
 * "Te faltan $852.500 para tus pagos hasta el 31, sin tocar tu fondo": va en
 * la portada, junto al dinero (ADR 301 D3). Con un ingreso que llega antes,
 * dice que ya lo cuenta (ADR 302). Es igual en los tres niveles.
 */
export function htmlFalta(dinero, { oculto }) {
  if (!(dinero?.minimo < 0)) return '';
  const con = [yaCuentaIngresos(dinero) && 'con lo que te llega antes', dinero.guardado > 0 && dinero.aLaMano && 'sin tocar tu fondo'].filter(Boolean).join(' y ');
  const cuales = `para tus pagos ${cualesPagos(dinero).replace(/ (\d)/, '&nbsp;$1')}`;
  return _caja({
    tono: 'falta', icono: iconoCategoria('c-billete'), titulo: `Te faltan <span class="res-cifra">${oculto ? MASCARA : f(-dinero.minimo)}</span>`,
    texto: con ? htmlEnLineas([`${cuales},`, con]) : cuales, boton: 'Ver opciones',
  });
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
    <button type="button" class="ini-fondo" data-action="inicio-fondo-acceso" aria-haspopup="dialog">
      ${icon(banco ? 'cuentas' : 'lock')}
      <span class="ini-fondo__textos"><b>${banco ? 'Fondo en el banco' : 'Fondo en un CDT'}</b><span>${detalle}</span></span>
      <span class="ini-cifra">${oculto ? MASCARA : f(dinero.guardado)}</span>
    </button>`;
}

/**
 * "Usaste $852.500 de tu fondo", mientras en las cuentas hay menos de lo que
 * la persona marcó como suyo. Se va sola al llegar dinero o al corregir el fondo.
 */
export function htmlUsado(dinero, { oculto }) {
  if (!(dinero?.usado > 0)) return '';
  const barra = oculto ? '' : `<span class="ini-usado__barra" aria-hidden="true">${dinero.guardado > 0 ? `<i style="flex-grow:${Math.round(dinero.guardado)}"></i>` : ''}<i class="ini-usado__falta" style="flex-grow:${Math.round(dinero.usado)}"></i></span>`;
  return `
    <a class="ini-usado" href="#fondo" data-parte="fondo">
      <span class="ini-usado__que"><span class="ini-icono" aria-hidden="true">${icon('ahorro')}</span><b>Usaste ${oculto ? 'una parte' : f(dinero.usado)} de tu&nbsp;fondo</b></span>${barra}
      <span>Cuando te llegue dinero, te ayudamos a reponerlo.</span>
    </a>`;
}

/**
 * Los pagos que faltan, en el último renglón de "Por resolver" (ADR 301 D4).
 * Con uno solo no se suma: su valor ya está arriba.
 *
 * @param {ReturnType<typeof import('../infra/inicio.js').dineroDeInicio>} dinero
 * @param {number} cuantos pagos que faltan este mes.
 * @param {{ oculto: boolean, sinFechas?: boolean }} opciones `sinFechas`: hay pagos que no dicen qué día son.
 */
export function htmlCalendario({ pagos, ultimoDia }, cuantos, { oculto, sinFechas = false }) {
  const dato = cuantos ? `${cuantos === 1 ? '1 pago' : `${cuantos} pagos`} hasta el&nbsp;${ultimoDia}`
    : sinFechas ? 'Tus fechas de pago' : `No quedan pagos hasta el&nbsp;${ultimoDia}`;
  return htmlRenglon({ parte: 'agenda', icono: icon('agenda'), titulo: 'Calendario', dato, cifra: cuantos > 1 ? (oculto ? MASCARA : f(pagos)) : '', href: '#agenda' });
}

/**
 * Un límite que está cerca, con su barra: va en "Ten cuidado" (ADR 287).
 *
 * @param {import('../infra/avisos.js').Aviso[]} avisos los de límites que se acercan, el más urgente primero.
 * @param {{ oculto: boolean, propias?: object[] }} opciones `propias`: las categorías que creó la persona.
 */
export function htmlLimite(avisos, { oculto, propias = [] }) {
  const [a] = avisos;
  if (!a) return '';
  const gastado = Number(a.monto) || 0;
  const tope = Number(a.extra?.asignado) || 0;
  const mas = avisos.length - 1;
  const cifras = oculto ? '' : `${f(gastado)} de ${f(tope)}`;
  const otros = mas > 0 ? `Y ${mas} ${mas === 1 ? 'límite' : 'límites'} más` : '';
  return htmlRenglon({
    parte: 'gast', icono: iconoCategoria(iconoDeCategoriaGasto(a.nombre, propias)), titulo: `${esc(a.nombre)} está cerca de su límite`, href: '#presupuesto',
    extra: oculto ? '' : `<span class="ini-limite__barra" style="--hasta:${((gastado / tope) * 100).toFixed(1)}%" aria-hidden="true"></span>`,
    dato: htmlEnLineas([cifras, otros].filter(Boolean)),
  });
}
