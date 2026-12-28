/**
 * ui/inicio-mes.js - las piezas del mes en Inicio, en el teléfono (INI.9, [ADR 270](../../docs/DECISIONS/270-inicio-por-niveles-en-el-telefono.md); desde el ADR 284, sin la lista de pagos).
 *
 * En la portada, lo que va debajo de la cifra: de dónde sale y qué hacer con ella,
 * o el plan guardado (ADR 314); en la hoja, lo que queda por pagar. Lo que hay que
 * hacer vive en `ui/por-resolver.js`. Las cifras salen de `infra/inicio.js`, la
 * misma cuenta del encabezado.
 *
 * Funciones puras: reciben los datos y devuelven HTML. Las pinta
 * `ui/atencion-hoy.js`.
 */

import { f, esc, htmlEnLineas } from '../infra/utils.js';
import { icon, sello } from '../infra/icons.js';
import { conQueAlcanza, cualesPagos, hastaFinDeMes, portadaDeInicio, yaCuentaIngresos } from '../infra/inicio.js';
import { elFondoAyuda, paraNoAtrasarse } from '../infra/plan-pagos.js';

export const MASCARA = '$ ••••••';

const _dice = (...lineas) => { const texto = htmlEnLineas(lineas.filter(Boolean)); return texto && `<p class="ini-dice">${texto}</p>`; };
const _elDia = texto => texto.replace(/ (\d)/, '&nbsp;$1');
const _para = dinero => `Para tus pagos ${_elDia(cualesPagos(dinero))}${yaCuentaIngresos(dinero) ? ', contando lo que te llega antes' : ''}.`;

/** Una frase que se toca entera, con su flecha: lo que falta anotar para saber cuánto se puede gastar. */
const _anota = (que, datos) => `<button type="button" class="ini-dice ini-dice--toca" ${Object.entries(datos).map(([k, v]) => `data-${k}="${esc(v)}"`).join(' ')}><span>${que} y te decimos cuánto de esto puedes gastar.</span>${icon('chevron-right')}</button>`;

/** El plan que la persona guardó, debajo de lo que falta. */
export const htmlPlan = (dinero, { titulo, texto }) => `${_dice(_para(dinero))}<div class="ini-plan${`${titulo}${texto}`.length > 60 ? ' ini-plan--largo' : ''}">${icon('check-circle')}<p><b>${titulo}</b>${texto && `<span>${esc(texto)}</span>`}</p><button type="button" class="ini-plan__cambiar" data-action="inicio-opciones" aria-haspopup="dialog" aria-label="Cambiar tu plan">Cambiar</button></div>`;

/**
 * Debajo de la cifra grande, de dónde sale y qué hacer con ella (ADR 314): cuánto
 * hay que pagar todavía, si el fondo cubre lo que falta o qué falta anotar. Nunca
 * que Finko pagó o descontó algo: nadie lo ha pagado.
 *
 * @param {ReturnType<typeof import('../infra/inicio.js').dineroDeInicio>} dinero
 * @param {{ oculto: boolean, principiante?: boolean, vencido?: boolean }} opciones
 *   `principiante` lee además cuánto es por día; `vencido`: ya hay un pago atrasado.
 */
export function htmlPortada(dinero, { oculto, principiante = false, vencido = false }) {
  if (!dinero) return '';
  const { pagos, guardado } = dinero;
  const m = monto => (oculto ? `<b><span aria-hidden="true">${MASCARA}</span><span class="sr-only">Oculto</span></b>` : `<b>${f(monto)}</b>`);
  const hasta = _elDia(hastaFinDeMes(dinero));
  const debes = `debes pagar ${hasta.replace('de hoy', 'hoy')}`;
  const sinTocar = guardado > 0 ? ', sin tocar tu fondo' : '';
  switch (portadaDeInicio(dinero)) {
    case 'gastar':
      if (!(pagos > 0)) return _dice(sinTocar ? 'Es lo que te queda sin tocar tu fondo.' : dinero.yaPago ? 'Ya marcaste todos tus pagos de este mes.' : `No tienes pagos ${hasta}.`);
      if (!principiante) return _dice(`Es lo que te queda al descontar los ${m(pagos)} que ${debes}${sinTocar}.`);
      return _dice(!oculto && dinero.dias > 1 && `Son ${m(dinero.porDia)} para cada&nbsp;día${sinTocar}.`, `Recuerda: ${debes.replace('pagar', `pagar ${m(pagos)}`)}. No te gastes ese dinero.`);
    case 'falta': {
      const falta = -dinero.minimo;
      const cubre = guardado >= falta ? 'Tu fondo alcanza para cubrirlo.' : oculto ? 'Tu fondo cubre una parte.' : `Tu fondo cubre ${f(guardado)} y faltarían ${f(falta - guardado)}.`;
      return `${_dice(_para(dinero), elFondoAyuda(dinero) && `<b>${cubre}</b> Puedes usarlo ${paraNoAtrasarse(vencido)} y después volver a ahorrarlo.`)}<button type="button" class="ini-dice__boton" data-action="inicio-opciones" aria-haspopup="dialog">Ver opciones</button>`;
    }
    case 'todo': {
      const con = conQueAlcanza(dinero);
      return _dice(`${sinTocar ? 'Sin tu fondo, lo' : 'Lo'} necesitas todo para tus pagos ${hasta}.`, dinero.queda < 0 && `Te alcanza ${con.startsWith('tu ingreso') ? `cuando llegue ${_elDia(con)}` : `con ${con}`}.`);
    }
    case 'anota': return _anota('Anota tus pagos', { action: 'comp-elegir-tipo-nuevo-ir', tipo: 'fijo' });
    case 'fecha': {
      const [{ id, deuda }] = dinero.sinDia;
      const cuales = dinero.sinDia.every(p => p.deuda) ? 'cuota' : 'pago';
      return _anota(`Pon la fecha de ${dinero.sinDia.length > 1 ? `tus ${cuales}s` : `tu ${cuales}`}`, { action: deuda ? 'deuda-dato' : 'fijo-dato', id, hoja: deuda ? 'dia' : 'cuando' });
    }
    case 'fondo': return _dice('Todo es de tu fondo: déjalo para una emergencia.');
    default: return dinero.yaPago ? _dice('Ya marcaste todos tus pagos de este mes.') : '';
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

/** Al día y sin fijos ni deudas: lo que sigue es lo que se gastó hoy (ADR 376 D3). `yaAnoto`: hoy ya anotó algo. */
export function htmlAnotaHoy(yaAnoto) {
  return `<div class="ini-fila ini-fila--anota">${sello('gast')}
      <span class="ini-fila__textos"><span class="ini-nombre" id="anota-hoy">¿Gastaste algo ${yaAnoto ? 'más ' : ''}hoy?</span></span>
      <button type="button" class="ini-boton res-boton res-boton--principal" data-action="gasto-elegir-forma" aria-haspopup="dialog" aria-describedby="anota-hoy">Anotar</button></div>`;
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

