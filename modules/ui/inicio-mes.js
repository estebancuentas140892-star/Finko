/**
 * ui/inicio-mes.js - las piezas del mes en Inicio, en el teléfono (INI.9, [ADR 270](../../docs/DECISIONS/270-inicio-por-niveles-en-el-telefono.md); desde el ADR 284, sin la lista de pagos).
 *
 * En la portada, la casilla dorada: lo que se puede gastar, lo que falta o el
 * plan guardado (ADR 308); en la hoja, lo que queda por pagar. Lo que hay que
 * hacer vive en `ui/por-resolver.js`. Las cifras salen de `infra/inicio.js`, la
 * misma cuenta del encabezado.
 *
 * Funciones puras: reciben los datos y devuelven HTML. Las pinta
 * `ui/atencion-hoy.js`.
 */

import { f, esc, htmlEnLineas } from '../infra/utils.js';
import { icon, iconoCategoria, sello } from '../infra/icons.js';
import { casillaDeInicio, conQueAlcanza, cualesPagos, yaCuentaIngresos } from '../infra/inicio.js';

export const MASCARA = '$ ••••••';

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
export function cosaDelFondoUsado(dinero) {
  if (!(dinero?.usado > 0)) return null;
  return {
    clave: 'fondo-usado', parte: 'fondo', que: `Usaste ${f(dinero.usado)} de tu fondo`, lineas: ['Cuando te llegue dinero, te ayudamos a reponerlo'],
    botones: [{ texto: 'Cerrar', accion: 'cosa-dejar', datos: { clave: 'fondo-usado' }, salta: true }, { texto: 'Ver mi fondo', href: '#fondo' }],
  };
}

/**
 * Los pagos que faltan este mes, cuando ya no queda nada por ver (ADR 309 D7).
 * Con uno solo no se suma.
 *
 * @param {ReturnType<typeof import('../infra/inicio.js').dineroDeInicio>} dinero
 * @param {number} cuantos pagos que faltan este mes.
 * @param {{ oculto: boolean, sinFechas?: boolean }} opciones `sinFechas`: hay pagos que no dicen qué día son.
 */
export function htmlCalendario({ pagos, ultimoDia }, cuantos, { oculto, sinFechas = false }) {
  const dato = cuantos ? `${cuantos === 1 ? '1 pago' : `${cuantos} pagos`} hasta el&nbsp;${ultimoDia}`
    : sinFechas ? 'Tus fechas de pago' : `No quedan pagos hasta el&nbsp;${ultimoDia}`;
  const cifra = cuantos > 1 ? `<span class="ini-cifra">${oculto ? MASCARA : f(pagos)}</span>` : '';
  return `<a class="ini-fila" href="#agenda">${sello('agenda')}
      <span class="ini-fila__textos"><span class="ini-nombre">Calendario</span>${dato ? `<span class="ini-fila__dato">${dato}</span>` : ''}</span>
      <span class="ini-fila__fin">${cifra}${icon('chevron-right', 'icon ini-chev')}</span></a>`;
}

