/**
 * infra/plan-pagos.js - qué hacer cuando el dinero libre no alcanza (INI.9b, [ADR 270](../../docs/DECISIONS/270-inicio-por-niveles-en-el-telefono.md) D8 y D9).
 *
 * Dos datos nuevos, los dos opcionales y sin migración:
 *
 *   ahorro.fondoEmergencia.acceso   'mano' | 'banco' | 'fecha' (con `accesoHasta`)
 *   config.planPagos                { tipo, mes, hasta }: lo que la persona eligió
 *
 * El plan no mueve dinero ni guarda cifras: solo recuerda la decisión. Vale
 * por el mes en que se tomó y mientras siga faltando dinero. Sin DOM.
 */

import { f, formateadorFecha, hoy as _hoyISO } from './utils.js';
import { abreElBanco, esFestivo } from './festivos.js';

export const ACCESOS = Object.freeze(['mano', 'banco', 'fecha']);

const _fecha = (iso) => { const [a, m, d] = iso.split('-').map(Number); return new Date(a, m - 1, d); };
const _mas = (fecha, dias) => new Date(fecha.getFullYear(), fecha.getMonth(), fecha.getDate() + dias);
const _iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const _semana = (d) => formateadorFecha('es-CO', { weekday: 'long' }).format(d);
const _dia = (d) => `${_semana(d)} ${d.getDate()}`;

/** "15 de marzo"; con el año si falta un año o más. */
export function fechaDelFondo(iso, hoyISO = _hoyISO()) {
  const d = _fecha(iso);
  const texto = `${d.getDate()} de ${formateadorFecha('es-CO', { month: 'long' }).format(d)}`;
  return d < _mas(_fecha(hoyISO), 365) ? texto : `${texto} de ${d.getFullYear()}`;
}

/**
 * Cómo se saca el fondo. '' si la persona no lo ha dicho, o si la fecha que
 * dio ya llegó: se le pregunta otra vez.
 *
 * @param {import('../core/state.js').FondoEmergencia|undefined} fondo
 * @param {string} hoyISO
 * @returns {'mano'|'banco'|'fecha'|''}
 */
export function accesoAlFondo(fondo, hoyISO = _hoyISO()) {
  if (!fondo?.activo || !ACCESOS.includes(fondo.acceso)) return '';
  if (fondo.acceso === 'fecha' && fondo.accesoHasta && fondo.accesoHasta <= hoyISO) return '';
  return fondo.acceso;
}

/** ¿Se puede contar con el fondo para lo que falta? El que está en un CDT, no. */
export const elFondoAyuda = ({ guardado, acceso }) => guardado > 0 && acceso !== 'fecha';

/** El porqué del consejo, igual en la portada y en "Ver opciones" (ADR 314). */
export const paraNoAtrasarse = vencido => `para no atrasarte${vencido ? ' más' : ''}`;

/** ¿El fondo cuenta como dinero que se puede usar hoy? Mientras no se diga otra cosa, sí. */
export const fondoALaMano = (fondo, hoyISO) => !['banco', 'fecha'].includes(accesoAlFondo(fondo, hoyISO));

/**
 * El primer pago que el dinero no cubre, pagando en orden de fecha y con cada
 * ingreso desde que llega (ADR 302): el que le pone plazo a cualquier plan.
 *
 * @param {ReturnType<typeof import('./inicio.js').pagosDeInicio>} pagos
 * @param {number} libre
 * @param {ReturnType<typeof import('./inicio.js').ingresosPorLlegar>} [llegan]
 * @returns {{ id: string, descripcion: string, monto: number, dias: number } | null}
 */
export function pagoQueNoAlcanza({ ahora, delMes }, libre, llegan = []) {
  let queda = libre;
  for (const p of [...ahora, ...delMes]) {
    queda -= p.monto;
    if (queda + llegan.filter(i => i.dias <= Math.max(0, p.dias)).reduce((a, i) => a + i.monto, 0) < 0) return p;
  }
  return null;
}

/**
 * El último día en que el banco abre antes del pago, y si el día siguiente es
 * festivo. `tarde`: ya no hay ninguno, y es el primero que abre.
 *
 * @param {number} dias los que faltan para el pago.
 * @param {string} hoyISO
 * @returns {{ fecha: Date, tarde: boolean, festivo: Date|null }}
 */
export function diaDeBanco(dias, hoyISO) {
  const hoy = _fecha(hoyISO);
  for (let n = Math.max(0, dias - 1); n >= 0; n--) {
    const fecha = _mas(hoy, n);
    if (!abreElBanco(fecha)) continue;
    const sigue = _mas(fecha, 1);
    return { fecha, tarde: false, festivo: n < dias - 1 && esFestivo(sigue) ? sigue : null };
  }
  let fecha = _mas(hoy, Math.max(1, dias));
  while (!abreElBanco(fecha)) fecha = _mas(fecha, 1);
  return { fecha, tarde: true, festivo: null };
}

/** "Ve al banco a más tardar el jueves 24. El viernes es festivo." */
function _iralBanco(dias, hoyISO) {
  const { fecha, tarde, festivo } = diaDeBanco(dias, hoyISO);
  if (tarde) return `El banco abre el ${_dia(fecha)}, después del pago.`;
  if (_iso(fecha) === hoyISO) return `Ve al banco hoy mismo.${festivo ? ' Mañana es festivo.' : ''}`;
  return `Ve al banco a más tardar el ${_dia(fecha)}.${festivo ? ` El ${_semana(festivo)} es festivo.` : ''}`;
}

/** El día en que Finko vuelve a preguntar si la persona decide esperar: la víspera del pago, y nunca hoy. */
export const recordarEl = (dias, hoyISO) => _iso(_mas(_fecha(hoyISO), Math.max(1, dias - 1)));

/** "mañana", "el viernes 25". */
function _elDia(iso, hoyISO) {
  return iso === _iso(_mas(_fecha(hoyISO), 1)) ? 'mañana' : `el ${_dia(_fecha(iso))}`;
}

/**
 * Lo que la persona puede hacer con lo que le falta. La primera que se puede
 * elegir es la que viene marcada.
 *
 * @param {{ dinero: ReturnType<typeof import('./inicio.js').dineroDeInicio>,
 *   pago: { descripcion: string, dias: number } | null, vencido?: boolean, hoyISO: string }} datos
 *   `vencido`: ya hay un pago atrasado.
 * @returns {{ id: 'fondo'|'esperar'|'fecha'|'no', icono: string, titulo: string, texto: string }[]}
 *   `no`: se explica, no se elige.
 */
export function opcionesParaPagar({ dinero, pago, vencido = false, hoyISO }) {
  const { guardado, acceso, accesoHasta } = dinero;
  const falta = -dinero.minimo;
  const dias = pago?.dias ?? 0;
  const alcanza = guardado >= falta;
  const bloqueado = guardado > 0 && acceso === 'fecha';
  const opciones = [];

  if (guardado > 0 && !bloqueado) {
    const banco = acceso === 'banco';
    const queda = alcanza ? `Te quedarían ${f(guardado - falta)} y después vuelves a ahorrarlo.` : `Cubre ${f(guardado)} y faltarían ${f(falta - guardado)}. Después vuelves a ahorrarlo.`;
    opciones.push({
      id: 'fondo',
      icono: banco ? 'cuentas' : 'ahorro',
      titulo: `${banco ? 'Sacar' : 'Usar'} ${alcanza && guardado > falta ? 'una parte de tu fondo' : 'todo tu fondo'}`,
      texto: `${banco ? _iralBanco(dias, hoyISO) : `Lo tienes a la mano ${paraNoAtrasarse(vencido)}.`} ${queda}`,
    });
  }

  // El que Finko ya espera antes de ese pago está contado (ADR 302).
  const llega = guardado > 0 && !bloqueado ? 'Si llega antes del pago, no tocas el fondo.' : 'Si llega antes del pago, alcanzas a pagar.';
  opciones.push({
    id: 'esperar', icono: 'arrow-left', titulo: dinero.llegan.length ? 'Esperar otro ingreso' : 'Esperar un ingreso',
    texto: `${llega} Lo verás aquí ${_elDia(recordarEl(dias, hoyISO), hoyISO)}.`,
  });

  if (bloqueado || !alcanza) {
    opciones.push({
      id: 'fecha', icono: 'agenda', titulo: 'Acordar otra fecha',
      texto: `Habla con quien te cobra${pago?.descripcion ? ` ${pago.descripcion}` : ''} y cambia la fecha del pago aquí.`,
    });
  }
  if (bloqueado) {
    opciones.push({
      id: 'no', icono: 'lock', titulo: 'El fondo no se puede usar',
      texto: accesoHasta ? `Está en un CDT hasta el ${fechaDelFondo(accesoHasta, hoyISO)}.` : 'Está en un CDT o en algo parecido.',
    });
  }
  return opciones;
}

/**
 * El plan que sigue en pie, o null: es de este mes, todavía falta dinero y lo
 * que se eligió se puede hacer. Esperar vale hasta la víspera del pago.
 *
 * @param {{ tipo?: string, mes?: string, hasta?: string|null }|null|undefined} plan
 * @param {ReturnType<typeof import('./inicio.js').dineroDeInicio>} dinero
 * @param {string} hoyISO
 */
export function planVigente(plan, dinero, hoyISO) {
  if (!plan || plan.mes !== hoyISO.slice(0, 7) || !(dinero?.minimo < 0)) return null;
  if (plan.tipo === 'fondo') return dinero.guardado > 0 && dinero.acceso !== 'fecha' ? plan : null;
  if (plan.tipo === 'esperar') return hoyISO < String(plan.hasta ?? '') ? plan : null;
  return plan.tipo === 'fecha' ? plan : null;
}

/**
 * Lo que dice el plan guardado.
 * @returns {{ titulo: string, texto: string }}
 */
export function textoDelPlan(plan, { dinero, pago, hoyISO }) {
  const usa = Math.min(-dinero.minimo, dinero.guardado);
  const resto = -dinero.minimo - usa;
  const aun = resto > 0 ? ` Aún faltarían ${f(resto)}.` : '';
  if (plan.tipo === 'fondo') {
    return dinero.acceso === 'banco'
      ? { titulo: `Tu plan: sacar ${f(usa)} de tu fondo`, texto: _iralBanco(pago?.dias ?? 0, hoyISO) + aun }
      : { titulo: 'Tu plan: usar tu fondo', texto: aun ? `Cubre ${f(usa)}.${aun}` : 'Después vuelves a ahorrarlo' };
  }
  if (plan.tipo === 'esperar') {
    return { titulo: 'Tu plan: esperar un ingreso', texto: `Lo verás aquí ${_elDia(plan.hasta, hoyISO)}` };
  }
  return { titulo: 'Tu plan: acordar otra fecha', texto: `Habla con quien te cobra${pago?.descripcion ? ` ${pago.descripcion}` : ''}. Después, toca el pago y cámbiale la fecha.` };
}
