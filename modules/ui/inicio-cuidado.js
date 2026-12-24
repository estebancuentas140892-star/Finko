/**
 * inicio-cuidado.js - "Ten cuidado" en Inicio, en el teléfono ([ADR 287](../../docs/DECISIONS/287-inicio-es-un-cartel.md)).
 *
 * Lo que se está saliendo de control y todavía no pide un pago ni una
 * respuesta: gastar más de lo que se recibe, avances seguidos con la tarjeta,
 * un límite que se acerca, una reserva que va atrás y una inversión por vencer.
 * Lo que ya hay que resolver va en `ui/por-resolver.js`.
 *
 * Funciones puras. Las pinta `ui/atencion-hoy.js`.
 */

import { diasHastaFecha, planDeReferencia } from '../infra/bolsas.js';
import { estimarSalarioMensual } from '../infra/financiero.js';
import { icon } from '../infra/icons.js';
import { esc, f } from '../infra/utils.js';
import { gastoDelMesQueSaleDelIngreso } from '../dominio/ahorro/logic.js';
import { fechaLarga } from '../dominio/compromisos/fijos-textos.js';
import { fechaVencimientoInversion } from '../dominio/inversiones/logic.js';
import { htmlLimite, MASCARA } from './inicio-mes.js';

/** Una inversión entra cuando le faltan estos días o menos para vencer. */
export const DIAS_INVERSION_POR_VENCER = 15;

/** Sin un nombre propio se lee como en el diseño: "Tu CDT". */
const _nombreInversion = ({ nombre, tipo }) => (/^cdt$/i.test(nombre || tipo || '') ? 'Tu CDT' : nombre || tipo);

/** Lo que recibe al mes más lo que entró una sola vez este mes, frente a lo que ha gastado. */
function _masDeLoQueRecibe(state, hoyISO) {
  const mes = hoyISO.slice(0, 7);
  const fijo = estimarSalarioMensual(state.ingresos ?? []) ?? 0;
  if (!(fijo > 0)) return null;
  const extra = (state.ingresosPuntuales ?? []).filter(i => i?.fecha?.startsWith(mes)).reduce((s, i) => s + (Number(i.monto) || 0), 0);
  const gastado = gastoDelMesQueSaleDelIngreso(state.gastos ?? [], mes);
  return gastado > fijo + extra ? { gastado, recibe: fijo + extra } : null;
}

/**
 * De lo que más pesa a lo que puede esperar.
 *
 * @param {object} state
 * @param {{ hoyISO: string, avisos?: import('../infra/avisos.js').Aviso[] }} datos `avisos`: los del motor, ya sin los que la persona apagó.
 * @returns {{ filas: { clave: string, icono: string, titulo: string, dato: string, href?: string, accion?: string }[], limites: object[] }}
 *   En `dato`, las cifras van con signo de pesos: el ojo las tapa al pintar.
 */
export function cuidadosDeHoy(state, { hoyISO, avisos = [] }) {
  const filas = [];
  const mas = _masDeLoQueRecibe(state, hoyISO);
  if (mas) {
    filas.push({ clave: 'gastas-mas', icono: 'trending-up', titulo: 'Este mes has gastado más de lo que recibes', dato: `Van ${f(mas.gastado)} y recibes ${f(mas.recibe)}.`, href: '#gast' });
  }
  const avances = avisos.find(a => a.tipo === 'avances-seguidos');
  if (avances) {
    filas.push({ clave: 'avances', icono: 'deudas', titulo: `Llevas ${Number(avances.extra?.cuantos) || 0} avances con tarjeta en tres meses`, dato: `Suman ${f(Number(avances.monto) || 0)}. Es señal de que el mes no alcanza.`, accion: 'compromisos-ver-plan' });
  }
  for (const inv of state.inversiones ?? []) {
    const vence = Number(inv?.monto) > 0 ? fechaVencimientoInversion(inv) : null;
    const dias = vence ? diasHastaFecha(vence, hoyISO) : null;
    if (dias === null || dias < 0 || dias > DIAS_INVERSION_POR_VENCER) continue;
    const cuando = dias === 0 ? 'vence hoy' : dias === 1 ? 'vence mañana' : `vence el ${fechaLarga(vence, hoyISO)}`;
    filas.push({ clave: `inversion:${inv.id}`, icono: 'inversion', titulo: `${_nombreInversion(inv)} ${cuando}`, dato: 'Decide si retiras el dinero. Algunas inversiones se renuevan solas.', href: '#inversion' });
  }
  for (const a of state.apartados ?? []) {
    const plan = Number(a?.montoActual) < Number(a?.montoObjetivo) ? planDeReferencia(a, hoyISO) : null;
    if (!plan || plan.delta > -1) continue;
    const n = -plan.delta;
    filas.push({ clave: `reserva:${a.id}`, icono: 'apartados', titulo: `Tu reserva para ${a.nombre} va atrás`, dato: `Con ${f(plan.cuotaPrevista * n)} quedas al día.`, href: '#apartados' });
  }
  return { filas, limites: avisos.filter(a => a.tipo === 'limite-alerta') };
}

/** El bloque entero, o '' si nada se está saliendo. */
export function htmlCuidado({ filas, limites }, { oculto }) {
  if (!filas.length && !limites.length) return '';
  const dato = t => (oculto ? esc(t).replace(/\$\s?[\d.]*\d/g, MASCARA) : esc(t));
  const fila = (x) => {
    const dentro = `${icon(x.icono)}
      <span class="ini-fila__textos"><span class="ini-nombre">${esc(x.titulo)}</span><span class="ini-fila__dato">${dato(x.dato)}</span></span>
      <span class="ini-fila__fin">${icon('chevron-right', 'icon ini-chev')}</span>`;
    return x.accion ? `<button type="button" class="ini-pieza ini-fila" data-action="${x.accion}">${dentro}</button>`
      : `<a class="ini-pieza ini-fila" href="${x.href}">${dentro}</a>`;
  };
  return `
    <section class="ini-cuidado" aria-labelledby="cuidado-t">
      <div class="ini-cabeza"><h2 class="ini-titulo" id="cuidado-t">Ten cuidado</h2></div>
      ${filas.map(fila).join('')}${htmlLimite(limites, { oculto })}
    </section>`;
}
