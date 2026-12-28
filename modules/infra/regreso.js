/**
 * regreso.js - quien vuelve a Finko después de varios días (REG.1,
 * [ADR 268](../../docs/DECISIONS/268-regreso-sin-regano.md)).
 *
 * Cuándo se ofrece ponerse al día, y qué se anota con lo que la persona dice
 * que tiene hoy y lo que ya pagó. Puro: la pantalla vive en `ui/regreso.js`.
 *
 * Finko no mide cuándo se abre (ADR 008): la ausencia sale de lo anotado, la
 * fecha en que se creó el último registro.
 */

import { fechaLocalISO, f } from './utils.js';
import { ocurrenciasEnRango, FRECUENCIAS_DATABLES } from './vencimientos.js';

/** Días sin anotar nada para saludar a quien vuelve. */
export const DIAS_REGRESO = 5;

/** Desde aquí no se pide recordar lo que pasó: se empieza desde hoy. */
export const DIAS_REGRESO_LARGO = 30;

/** Lo que cuenta como anotar algo. */
const _COLECCIONES = ['gastos', 'ingresosPuntuales', 'transferencias', 'ajustesSaldo', 'personales', 'compromisos', 'metas', 'apartados', 'cuentas'];

/**
 * El último día en que la persona anotó algo, o `null`. Un registro sin
 * `fechaCreacion` (datos viejos) vale por su fecha.
 * @param {object} state
 * @param {string} hoyISO
 * @returns {string|null} 'YYYY-MM-DD', nunca después de hoy.
 */
export function ultimoDiaAnotado(state, hoyISO) {
  let instante = '';
  let dia = '';
  const mirar = (x) => {
    if (typeof x?.fechaCreacion === 'string') {
      if (x.fechaCreacion > instante) instante = x.fechaCreacion;
    } else if (typeof x?.fecha === 'string' && x.fecha <= hoyISO && x.fecha > dia) {
      dia = x.fecha;
    }
  };
  for (const c of _COLECCIONES) (state?.[c] ?? []).forEach(mirar);
  (state?.ahorro?.aportes ?? []).forEach(mirar);
  // Un aporte a una meta o a una reserva solo lleva su fecha.
  for (const b of [...(state?.metas ?? []), ...(state?.apartados ?? [])]) (b?.aportes ?? []).forEach(mirar);
  const creado = fechaLocalISO(instante) ?? '';
  const ultimo = creado > dia ? creado : dia;
  if (!ultimo) return null;
  return ultimo > hoyISO ? hoyISO : ultimo;
}

const _diasEntre = (a, b) => Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / 86_400_000);

/**
 * Desde qué día falta ponerse al día. Un regreso sin terminar conserva el suyo
 * (`config.regresoDesde`) aunque después se anote algo: un gasto suelto no dice
 * cuánto hay en las cuentas. Terminado, cuenta también el día en que se terminó.
 * Quien viene de antes no trae `regresoDesde`: no se sabe si terminó.
 * @param {object} state
 * @param {string} hoyISO
 * @returns {string|null} 'YYYY-MM-DD'.
 */
export function regresoDesde(state, hoyISO) {
  const abierto = fechaLocalISO(state?.config?.regresoDesde);
  if (abierto) return abierto;
  const ultimo = ultimoDiaAnotado(state, hoyISO);
  const alDia = state?.config?.regresoDesde === null ? fechaLocalISO(state.config.regresoVisto) : null;
  return ultimo && alDia && alDia > ultimo ? alDia : ultimo;
}

/**
 * ¿Falta ponerse al día? `corto` tras `DIAS_REGRESO` días sin anotar, `largo`
 * tras `DIAS_REGRESO_LARGO`. Hace falta una cuenta activa y algún gasto o
 * ingreso: quien apenas empieza tiene su guía. Dura hasta que la persona dice
 * cuánto tiene (ADR 377 D2).
 *
 * @param {object} state
 * @param {string} hoyISO
 * @returns {'corto'|'largo'|null}
 */
export function tipoDeRegreso(state, hoyISO) {
  if (!(state?.cuentas ?? []).some(c => c.activa !== false)) return null;
  if (!(state.gastos ?? []).length && !(state.ingresosPuntuales ?? []).length) return null;
  const desde = regresoDesde(state, hoyISO);
  const visto = fechaLocalISO(state.config?.regresoVisto);
  if (!desde || (visto && visto > hoyISO)) return null;
  const dias = _diasEntre(desde, hoyISO);
  if (dias >= DIAS_REGRESO_LARGO) return 'largo';
  return dias >= DIAS_REGRESO ? 'corto' : null;
}

/**
 * ¿Toca el saludo? Sale una vez al día (`config.regresoVisto`) hasta ponerse
 * al día (ADR 341).
 * @param {object} state
 * @param {string} hoyISO
 * @returns {'corto'|'largo'|null}
 */
export const regresoPendiente = (state, hoyISO) => (fechaLocalISO(state?.config?.regresoVisto) === hoyISO ? null : tipoDeRegreso(state, hoyISO));

/** Un ingreso anotado a esta distancia de su día es el de ese día: puede llegar antes o después. */
const _DIAS_CERCA = 7;

/**
 * Los días de cobro que pasaron desde que la persona dejó de estar al día
 * y que no tienen su ingreso (ADR 295 D4). Solo los ingresos fijos con día, y
 * solo tras una ausencia corta: después de un mes se empieza desde hoy.
 * @param {object} state
 * @param {string} hoyISO
 * @returns {Array<{ id: string, ingresoId: string, descripcion: string, monto: number, fecha: string }>}
 *   Del más viejo al más nuevo. `id` junta el ingreso y su fecha.
 */
export function cobrosSinAnotar(state, hoyISO) {
  const desde = regresoDesde(state, hoyISO);
  if (!desde || _diasEntre(desde, hoyISO) >= DIAS_REGRESO_LARGO) return [];
  const out = [];
  for (const i of state.ingresos ?? []) {
    const monto = Number(i?.monto) || 0;
    if (!i?.id || i.activo === false || monto <= 0 || !FRECUENCIAS_DATABLES.includes(i.frecuencia)) continue;
    const alta = fechaLocalISO(i.fechaInicio) ?? fechaLocalISO(i.fechaCreacion) ?? '';
    const anotados = [...(state.ingresosPuntuales ?? []), ...(state.config?.cobrosDistribuidos ?? [])]
      .filter(p => p?.ingresoId === i.id && typeof p.fecha === 'string').map(p => p.fecha.slice(0, 10));
    for (const fecha of ocurrenciasEnRango(i, alta > desde ? alta : desde, hoyISO)) {
      if (anotados.some(a => Math.abs(_diasEntre(a, fecha)) <= _DIAS_CERCA)) continue;
      out.push({ id: `${i.id}|${fecha}`, ingresoId: i.id, descripcion: i.descripcion || 'Ingreso', monto, fecha });
    }
  }
  return out.sort((a, b) => a.fecha.localeCompare(b.fecha));
}

/**
 * De qué cuenta salió cada pago marcado y qué ajuste deja cada cuenta para
 * quedar en lo que la persona tiene hoy.
 *
 * Lo que llegó va primero (ADR 295 D4): entra a su cuenta y lo que falte se
 * busca después en los pagos. Si esa cuenta quedó como estaba, el saldo que la
 * persona confirmó ya lo tiene, y el ingreso se anota sin moverlo (`enSaldo`).
 *
 * Un pago sale de la cuenta que bajó lo suficiente para cubrirlo (los más
 * grandes primero). Si ninguna bajó tanto, queda sin cuenta: el saldo que la
 * persona confirmó ya lo tiene descontado.
 *
 * @param {Array<{ id: string, saldo: number, real: number }>} cuentas
 * @param {Array<{ id: string, monto: number }>} pagos Solo los marcados "Sí".
 * @param {Array<{ id: string, monto: number, cuentaId?: string|null }>} [ingresos] Los que
 *   llegaron, con la cuenta de siempre. Sin ella, la que más subió.
 * @returns {{ pagos: Array<{ id: string, monto: number, cuentaId: string|null }>,
 *   ingresos: Array<{ id: string, monto: number, cuentaId: string, enSaldo: boolean }>,
 *   ajustes: Array<{ cuentaId: string, monto: number }>, menos: number, mas: number, explicado: number }}
 *   `menos` y `mas`: lo que bajaron y subieron las cuentas, contando lo que
 *   llegó; `explicado`: la parte de `menos` que son pagos.
 */
export function planDelRegreso(cuentas, pagos, ingresos = []) {
  const difs = cuentas.map(c => ({ id: c.id, dif: Math.round((c.real - c.saldo) * 100) / 100 }));
  const quietas = new Set(difs.filter(d => d.dif === 0).map(d => d.id));
  const llegaron = difs.length === 0 ? [] : ingresos.map((i) => {
    const c = difs.find(d => d.id === i.cuentaId) ?? [...difs].sort((a, b) => b.dif - a.dif)[0];
    const enSaldo = quietas.has(c.id);
    if (!enSaldo) c.dif = Math.round((c.dif - i.monto) * 100) / 100;
    return { id: i.id, monto: i.monto, cuentaId: c.id, enSaldo };
  });
  const menos = difs.reduce((a, c) => a + Math.max(0, -c.dif), 0);
  const mas = difs.reduce((a, c) => a + Math.max(0, c.dif), 0);
  let explicado = 0;
  const conCuenta = [...pagos].sort((a, b) => b.monto - a.monto).map((p) => {
    const c = difs.filter(d => -d.dif >= p.monto).sort((a, b) => a.dif - b.dif)[0];
    if (c) {
      c.dif = Math.round((c.dif + p.monto) * 100) / 100;
      explicado += p.monto;
    }
    return { id: p.id, monto: p.monto, cuentaId: c?.id ?? null };
  });
  return {
    pagos: conCuenta,
    ingresos: llegaron,
    ajustes: difs.filter(d => d.dif !== 0).map(d => ({ cuentaId: d.id, monto: d.dif })),
    menos, mas, explicado,
  };
}

/**
 * La diferencia, dicha en una o dos frases. '' si nada cambió.
 * @param {ReturnType<typeof planDelRegreso>} plan
 * @param {Array<{ id: string, nombre: string }>} pagos
 * @param {Array<{ id: string, nombre: string }>} [ingresos]
 * @returns {string} Texto plano.
 */
export function fraseDelRegreso(plan, pagos, ingresos = []) {
  const frases = [];
  const contados = plan.ingresos.filter(i => !i.enSaldo);
  const llego = contados.reduce((a, i) => a + i.monto, 0);
  const deQue = contados.length === 1 ? ingresos.find(i => i.id === contados[0].id)?.nombre ?? 'tu ingreso' : 'lo que te llegó';
  if (llego > 0 && plan.menos === 0 && plan.mas === 0) return `Hay ${f(llego)} más: son de ${deQue}.`;
  const hay = llego > 0 ? `Contando ${f(llego)} de ${deQue}, hay` : 'Hay';
  if (plan.menos > 0) {
    const resto = plan.menos - plan.explicado;
    const cubiertos = plan.pagos.filter(p => p.cuentaId);
    const de = cubiertos.length === 1
      ? `de ${pagos.find(p => p.id === cubiertos[0].id)?.nombre ?? 'tu pago'}`
      : 'de lo que ya pagaste';
    const calma = 'No pasa nada si no te acuerdas.';
    if (!cubiertos.length) frases.push(`${hay} ${f(plan.menos)} menos, sin detalle. ${calma}`);
    else if (resto <= 0) frases.push(`${hay} ${f(plan.menos)} menos: son ${de}.`);
    else frases.push(`${hay} ${f(plan.menos)} menos: ${f(plan.explicado)} son ${de} y ${f(resto)} quedan sin detalle. ${calma}`);
  }
  if (plan.mas > 0) frases.push(`${plan.menos > 0 ? 'Hay' : hay} ${f(plan.mas)} más. Queda anotado como un ajuste.`);
  return frases.join(' ');
}
