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
 * ¿Toca el saludo? `corto` tras `DIAS_REGRESO` días sin anotar, `largo` tras
 * `DIAS_REGRESO_LARGO`. Hace falta una cuenta activa y algún gasto o ingreso:
 * quien apenas empieza tiene su guía. "Ahora no" y terminar guardan el día
 * en `config.regresoVisto`, y la cuenta vuelve a empezar desde ahí.
 *
 * @param {object} state
 * @param {string} hoyISO
 * @returns {'corto'|'largo'|null}
 */
export function regresoPendiente(state, hoyISO) {
  if (!(state?.cuentas ?? []).some(c => c.activa !== false)) return null;
  if (!(state.gastos ?? []).length && !(state.ingresosPuntuales ?? []).length) return null;
  const ultimo = ultimoDiaAnotado(state, hoyISO);
  if (!ultimo) return null;
  const visto = fechaLocalISO(state.config?.regresoVisto);
  if (visto && _diasEntre(visto, hoyISO) < DIAS_REGRESO) return null;
  const dias = _diasEntre(ultimo, hoyISO);
  if (dias >= DIAS_REGRESO_LARGO) return 'largo';
  return dias >= DIAS_REGRESO ? 'corto' : null;
}

/**
 * De qué cuenta salió cada pago marcado y qué ajuste deja cada cuenta para
 * quedar en lo que la persona tiene hoy.
 *
 * Un pago sale de la cuenta que bajó lo suficiente para cubrirlo (los más
 * grandes primero). Si ninguna bajó tanto, queda sin cuenta: el saldo que la
 * persona confirmó ya lo tiene descontado.
 *
 * @param {Array<{ id: string, saldo: number, real: number }>} cuentas
 * @param {Array<{ id: string, monto: number }>} pagos Solo los marcados "Sí".
 * @returns {{ pagos: Array<{ id: string, monto: number, cuentaId: string|null }>,
 *   ajustes: Array<{ cuentaId: string, monto: number }>, menos: number, mas: number, explicado: number }}
 *   `menos` y `mas`: lo que bajaron y subieron las cuentas; `explicado`: la
 *   parte de `menos` que son pagos.
 */
export function planDelRegreso(cuentas, pagos) {
  const difs = cuentas.map(c => ({ id: c.id, dif: Math.round((c.real - c.saldo) * 100) / 100 }));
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
    ajustes: difs.filter(d => d.dif !== 0).map(d => ({ cuentaId: d.id, monto: d.dif })),
    menos, mas, explicado,
  };
}

/**
 * La diferencia, dicha en una o dos frases. '' si nada cambió.
 * @param {ReturnType<typeof planDelRegreso>} plan
 * @param {Array<{ id: string, nombre: string }>} pagos
 * @returns {string} Texto plano.
 */
export function fraseDelRegreso(plan, pagos) {
  const frases = [];
  if (plan.menos > 0) {
    const resto = plan.menos - plan.explicado;
    const cubiertos = plan.pagos.filter(p => p.cuentaId);
    const de = cubiertos.length === 1
      ? `de ${pagos.find(p => p.id === cubiertos[0].id)?.nombre ?? 'tu pago'}`
      : 'de lo que ya pagaste';
    const calma = 'No pasa nada si no te acuerdas.';
    if (!cubiertos.length) frases.push(`Hay ${f(plan.menos)} menos, sin detalle. ${calma}`);
    else if (resto <= 0) frases.push(`Hay ${f(plan.menos)} menos: son ${de}.`);
    else frases.push(`Hay ${f(plan.menos)} menos: ${f(plan.explicado)} son ${de} y ${f(resto)} quedan sin detalle. ${calma}`);
  }
  if (plan.mas > 0) frases.push(`Hay ${f(plan.mas)} más. Queda anotado como un ajuste.`);
  return frases.join(' ');
}
