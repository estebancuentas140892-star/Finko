/**
 * ui/inicio-mes.js - las piezas del mes en Inicio, en el teléfono (INI.9, [ADR 270](../../docs/DECISIONS/270-inicio-por-niveles-en-el-telefono.md); desde el ADR 284, sin la lista de pagos).
 *
 * En la portada, lo que va debajo de la cifra: cuánto dejar para los pagos, las
 * opciones o el plan guardado (ADR 314); en la hoja, lo que queda por pagar. Lo que hay que
 * hacer vive en `ui/por-resolver.js`. Las cifras salen de `infra/inicio.js`, la
 * misma cuenta del encabezado.
 *
 * Funciones puras: reciben los datos y devuelven HTML. Las pinta
 * `ui/atencion-hoy.js`.
 */

import { f, esc, htmlEnLineas } from '../infra/utils.js';
import { icon, sello } from '../infra/icons.js';
import { conQueAlcanza, cualesPagos, hastaFinDeMes, portadaDeInicio, yaCuentaIngresos } from '../infra/inicio.js';

export const MASCARA = '$ ••••••';

const _boton = (texto, nombre = '') => `<button type="button" class="ini-dice__boton" data-action="inicio-opciones" aria-haspopup="dialog"${nombre && ` aria-label="${nombre}"`}>${texto}</button>`;
const _dice = (lineas, final = '') => `<p class="ini-dice">${htmlEnLineas(lineas.filter(Boolean))}</p>${final}`;
const _elDia = texto => texto.replace(/ (\d)/, '&nbsp;$1');

/** El plan que la persona guardó, debajo de lo que falta. */
export const htmlPlan = ({ titulo, texto }) => `<div class="ini-dice ini-dice--plan">${icon('check-circle')}<p><b>${titulo}</b>${texto && `<span>${esc(texto)}</span>`}</p></div>${_boton('Cambiar mi plan')}`;

/**
 * Debajo de la cifra grande, qué hacer con ella (ADR 314): cuánto dejar para los
 * pagos, para qué falta, o que anote sus pagos. Nunca que Finko ya los descontó:
 * nadie los ha pagado. Principiante lee además cuánto es por día.
 *
 * @param {ReturnType<typeof import('../infra/inicio.js').dineroDeInicio>} dinero
 * @param {{ oculto: boolean, porDia?: boolean }} opciones
 */
export function htmlPortada(dinero, { oculto, porDia = false }) {
  if (!dinero) return '';
  const hasta = _elDia(hastaFinDeMes(dinero));
  switch (portadaDeInicio(dinero)) {
    case 'falta': {
      // Con un ingreso que llega antes, dice que ya lo cuenta (ADR 302).
      const con = [yaCuentaIngresos(dinero) && 'con lo que te llega antes', dinero.guardado > 0 && 'sin tocar tu fondo'].filter(Boolean).join(' y ');
      return _dice([`Para tus pagos ${_elDia(cualesPagos(dinero))}${con && ','}`, con], _boton('Ver opciones'));
    }
    case 'alcanza': return dinero.queda === 0 ? '' : _dice([`Con ${_elDia(conQueAlcanza(dinero))}`]);
    case 'gastar': return _dice([
      porDia && !oculto && dinero.conPagos && dinero.dias > 1 && `Son <b>${f(dinero.porDia)}</b> para cada día`,
      dinero.pagos > 0 ? `Deja ${oculto ? 'lo de' : `<b>${f(dinero.pagos)}</b> para`} tus pagos ${hasta}` : dinero.conPagos && dinero.dias > 1 && `No tienes más pagos ${hasta}`,
    ], dinero.conPagos ? '' : `<button type="button" class="ini-dice__anota" data-action="mano-abrir" data-tipo="fijos">Anota tus pagos para saberlo bien${icon('chevron-right')}</button>`);
    default: return dinero.guardado > 0 ? _dice(['Es lo de tu fondo']) : '';
  }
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

