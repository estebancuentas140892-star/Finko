/**
 * ui/inicio-mes.js - las piezas del mes en Inicio, en el teléfono (INI.9, [ADR 270](../../docs/DECISIONS/270-inicio-por-niveles-en-el-telefono.md); desde el ADR 284, sin la lista de pagos).
 *
 * En la portada, la casilla dorada: lo que se puede gastar, lo que falta o el
 * plan guardado (ADR 308); en la hoja, lo que queda por pagar y el límite que
 * se acerca. Lo que hay que hacer vive en `ui/por-resolver.js`. Las cifras salen de `infra/inicio.js`, la misma cuenta
 * del encabezado.
 *
 * Funciones puras: reciben los datos y devuelven HTML. Las pinta
 * `ui/atencion-hoy.js`.
 */

import { iconoDeCategoriaGasto } from '../core/constants.js';
import { f, esc, htmlEnLineas } from '../infra/utils.js';
import { icon, iconoCategoria } from '../infra/icons.js';
import { casillaDeInicio, conQueAlcanza, cualesPagos, yaCuentaIngresos } from '../infra/inicio.js';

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

/**
 * La casilla dorada de la portada (ADR 308 D2): una sola, encima de los bancos.
 * Dice cuánto queda, cuánto falta, que alcanza o el plan guardado.
 */
const _casilla = ({ tono, icono = '', titulo, texto, valor = '', pie = '', boton = '', nombre = '' }) => `
    <section class="ini-caja ini-caja--${tono}">
      <div class="ini-caja__textos"><h2 class="ini-caja__titulo">${icono}<span>${titulo}</span></h2>${texto ? `<p>${texto}</p>` : ''}</div>${valor}
      ${pie && `<p class="ini-caja__pie">${pie}</p>`}${boton && `<button type="button" class="ini-caja__boton" data-action="inicio-opciones" aria-haspopup="dialog"${nombre && ` aria-label="${nombre}"`}>${boton}</button>`}
    </section>`;

/** Los puntos no se leen: el lector oye "Oculto". */
const _valor = (monto, oculto) => (oculto ? `<b class="ini-caja__valor" aria-hidden="true">${MASCARA}</b><span class="sr-only">Oculto</span>`
  : `<b class="ini-caja__valor">${f(monto)}</b>`);

const _hastaElDia = texto => texto.replace(/ (\d)/, '&nbsp;$1');

/** El plan que la persona guardó: ocupa el lugar de lo que falta. */
export const htmlPlan = ({ titulo, texto }) => _casilla({ tono: 'plan', icono: icon('check-circle'), titulo, texto: esc(texto), boton: 'Cambiar', nombre: 'Cambiar tu plan' });

/**
 * Lo que se puede gastar o lo que falta, contra los pagos de aquí a fin de mes.
 * Es igual en los tres niveles; Principiante lee además cuánto es por día.
 *
 * @param {ReturnType<typeof import('../infra/inicio.js').dineroDeInicio>} dinero
 * @param {{ oculto: boolean, porDia?: boolean }} opciones
 */
export function htmlCasilla(dinero, { oculto, porDia = false }) {
  const que = casillaDeInicio(dinero);
  if (!que) return '';
  if (que === 'falta') {
    // Con un ingreso que llega antes, dice que ya lo cuenta (ADR 302).
    const con = [yaCuentaIngresos(dinero) && 'con lo que te llega antes', dinero.guardado > 0 && 'sin tocar tu fondo'].filter(Boolean).join(' y ');
    const cuales = `Para tus pagos ${_hastaElDia(cualesPagos(dinero))}`;
    return _casilla({
      tono: 'falta', icono: iconoCategoria('c-billete'), titulo: 'Te faltan', valor: _valor(-dinero.minimo, oculto),
      texto: con ? htmlEnLineas([`${cuales},`, con]) : cuales, boton: 'Ver opciones',
    });
  }
  if (que === 'alcanza') {
    return dinero.queda === 0
      ? _casilla({ tono: 'alcanza', titulo: 'Te alcanza justo', texto: `Para tus pagos hasta el&nbsp;${dinero.ultimoDia}` })
      : _casilla({ tono: 'alcanza', titulo: 'Te alcanza para tus pagos', texto: `Con ${_hastaElDia(conQueAlcanza(dinero))}` });
  }
  return _casilla({
    tono: 'gastar', titulo: 'Puedes gastar', valor: _valor(dinero.queda, oculto),
    texto: dinero.guardado > 0 ? htmlEnLineas(['Después de tus pagos,', 'sin tu fondo']) : 'Después de tus pagos',
    pie: porDia && !oculto && dinero.dias > 1 ? `Son <b>${f(dinero.porDia)}</b> para cada día, hasta el&nbsp;${dinero.ultimoDia}` : '',
  });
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
