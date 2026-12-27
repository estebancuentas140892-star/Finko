/**
 * inicio-cuidado.js - lo que se está saliendo, en Inicio y en el teléfono ([ADR 287](../../docs/DECISIONS/287-inicio-es-un-cartel.md)).
 *
 * Lo que todavía no se pasó, pero va para allá: gasta más de lo que recibe,
 * los avances con tarjeta seguidos, una inversión que se cumple esta semana,
 * una reserva atrasada y los límites que se acercan. Lo que pide decidir algo
 * va en Pendientes; lo que solo conviene saber, en Consejos
 * ([ADR 309](../../docs/DECISIONS/309-inicio-por-grupos.md)).
 */

import { iconoDeCategoriaGasto } from '../core/constants.js';
import { logoDeEntidad } from '../infra/bancos.js';
import { diasHastaFecha, planDeReferencia } from '../infra/bolsas.js';
import { estimarSalarioMensual } from '../infra/financiero.js';
import { iconoCategoria } from '../infra/icons.js';
import { proyectarInversion } from '../infra/portafolio.js';
import { f } from '../infra/utils.js';
import { gastoDelMesQueSaleDelIngreso } from '../dominio/ahorro/logic.js';
import { fechaLarga } from '../dominio/compromisos/fijos-textos.js';
import { fechaVencimientoInversion, nombreDeInversion } from '../dominio/inversiones/logic.js';
import { VER_GASTOS } from './consejos-cuales.js';
import { franjaDe } from './por-resolver.js';

/** Una inversión entra cuando le faltan estos días o menos para vencer. */
export const DIAS_INVERSION_POR_VENCER = 15;

/** Lo que recibe al mes más lo que entró una sola vez este mes, frente a lo que ha gastado. */
function _masDeLoQueRecibe(state, hoyISO) {
  const mes = hoyISO.slice(0, 7);
  const fijo = estimarSalarioMensual(state.ingresos ?? []) ?? 0;
  if (!(fijo > 0)) return null;
  const extra = (state.ingresosPuntuales ?? []).filter(i => i?.fecha?.startsWith(mes)).reduce((s, i) => s + (Number(i.monto) || 0), 0);
  const gastado = gastoDelMesQueSaleDelIngreso(state.gastos ?? [], mes);
  return gastado > fijo + extra ? { gastado, recibe: fijo + extra } : null;
}

/** Cuánto recibe y qué pasa si no hace nada. Sin tasa no hay ganancia que calcular: es lo que puso. */
function _loQueRecibe(inv, vence, hoyISO) {
  const recibe = proyectarInversion(inv)?.valorFuturo;
  const dia = vence === hoyISO ? 'hoy' : `el ${fechaLarga(vence, hoyISO)}`;
  return {
    monto: Math.round(recibe ?? Number(inv.monto)), cerca: recibe !== undefined,
    lineas: [`${recibe === undefined ? `Es lo que pusiste. Se cumple ${dia}` : `Lo recibes ${dia}`}. ${inv.tipo === 'CDT' ? 'Si no le avisas al banco, puede renovarse solo.' : 'Algunas inversiones se renuevan solas.'}`],
  };
}

/**
 * Lo que se está saliendo, de lo que más pesa a lo que puede esperar.
 *
 * @param {object} state
 * @param {{ hoyISO: string, avisos?: import('../infra/avisos.js').Aviso[] }} datos `avisos`: los del motor, ya sin los que la persona apagó.
 * @returns {{ pendientes: import('./inicio-grupos.js').Cosa[], consejos: import('./inicio-grupos.js').Cosa[] }}
 *   En `lineas`, las cifras van con signo de pesos: el ojo las tapa al pintar.
 */
export function cuidadosDeHoy(state, { hoyISO, avisos = [] }) {
  const pendientes = [];
  const consejos = [];
  const deCerrar = (clave, boton) => [{ texto: 'Cerrar', accion: 'cosa-dejar', datos: { clave }, salta: true }, boton];
  const mas = _masDeLoQueRecibe(state, hoyISO);
  if (mas) {
    const clave = 'gastas-mas';
    consejos.push({ clave, parte: 'gast', que: 'Este mes has gastado más de lo que recibes', lineas: [`Has gastado ${f(mas.gastado)}`, `Recibes ${f(mas.recibe)}`], botones: deCerrar(clave, VER_GASTOS) });
  }
  const avances = avisos.find(a => a.tipo === 'avances-seguidos');
  if (avances) {
    const clave = 'avances';
    consejos.push({
      clave, parte: 'deudas', que: `Llevas ${Number(avances.extra?.cuantos) || 0} avances con tarjeta en tres meses`,
      lineas: [`Suman ${f(Number(avances.monto) || 0)}`, 'Es señal de que el mes no alcanza'], botones: deCerrar(clave, { texto: 'Ver mi plan', accion: 'compromisos-ver-plan' }),
    });
  }
  for (const inv of state.inversiones ?? []) {
    const vence = Number(inv?.monto) > 0 ? fechaVencimientoInversion(inv) : null;
    const dias = vence ? diasHastaFecha(vence, hoyISO) : null;
    if (dias === null || dias < 0 || dias > DIAS_INVERSION_POR_VENCER) continue;
    pendientes.push({
      clave: `inversion-por-vencer:${inv.id}`, parte: 'inversion', dibujo: logoDeEntidad(inv.entidad), titulo: nombreDeInversion(inv), cuando: franjaDe(dias), que: nombreDeInversion(inv), pasa: dias === 0 ? 'vence hoy' : dias === 1 ? 'vence mañana' : `vence el ${fechaLarga(vence, hoyISO)}`,
      ..._loQueRecibe(inv, vence, hoyISO), botones: [{ texto: 'Revisar', accion: 'inversion-detalle', datos: { id: inv.id }, ventana: true }],
    });
  }
  for (const a of state.apartados ?? []) {
    const plan = Number(a?.montoActual) < Number(a?.montoObjetivo) ? planDeReferencia(a, hoyISO) : null;
    if (!plan || plan.delta > -1) continue;
    pendientes.push({ clave: `reserva:${a.id}`, parte: 'apartados', que: `Tu reserva para ${a.nombre} va atrás`, lineas: [`Con ${f(plan.cuotaPrevista * -plan.delta)} quedas al día`], botones: [{ texto: 'Ver reserva', href: '#apartados' }] });
  }
  for (const a of avisos.filter(x => x.tipo === 'limite-alerta')) {
    const gastado = Number(a.monto) || 0;
    const tope = Number(a.extra?.asignado) || 0;
    consejos.push({
      clave: a.id, parte: 'presupuesto', dibujo: iconoCategoria(iconoDeCategoriaGasto(a.nombre, state.categoriasPersonalizadas ?? [])), que: `${a.nombre} está cerca de su límite`,
      llevas: [gastado, tope], barra: tope > 0 ? (gastado / tope) * 100 : 0, botones: deCerrar(a.id, { texto: 'Ver límite', href: '#presupuesto' }),
    });
  }
  return { pendientes, consejos };
}
