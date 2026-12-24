/**
 * dia-datos.js - las cuentas de Día a día en el teléfono (ADR 276). Funciones
 * puras: qué piezas salen en "En qué se va", cómo se acomodan, qué va en
 * "Esta semana" y cuánto se gasta por día.
 */

import { calcularProgreso, presupuestosActivos } from '../presupuesto/logic.js';
import { agruparPorDia, ordenarRecientesPrimero, repartoPorCategoria, semanasDelMes, totalGastos } from './logic.js';

/** Cuántas categorías llevan su nombre; las demás van juntas. */
const CON_NOMBRE = 4;
/** Desde la tercera, una pieza con nombre lleva al menos esta parte del total. */
const PARTE_MINIMA = 0.08;
/** Con más que esto, la primera pieza ocupa todo el ancho. */
const PARTE_QUE_MANDA = 0.65;
/** Con menos que esto, la primera comparte su columna con la segunda. */
const PARTE_QUE_COMPARTE = 0.35;
/** Los días del mes antes de atreverse a un estimado. */
const DIAS_PARA_ESTIMAR = 7;

/**
 * El límite de una categoría en el mes: cuánto queda o por cuánto se pasó.
 * @returns {{ gastado: number, limite: number, queda: number }|null}
 */
export function limiteDeLaCategoria(categoria, { presupuestos = [], gastos = [], anio, mes }) {
  const p = presupuestosActivos(presupuestos).find(x => x.categoria === categoria && x.soloParte !== true);
  if (!p) return null;
  const { gastado, asignado, restante } = calcularProgreso(p, gastos, anio, mes + 1);
  return asignado > 0 ? { gastado, limite: asignado, queda: restante } : null;
}

/**
 * Las piezas de "En qué se va": hasta cuatro categorías y una con las demás.
 * Una sola categoría suelta va con su nombre, no como "Otras 1".
 *
 * @param {object[]} delMes Los gastos del día a día del mes.
 * @returns {{ categoria: string|null, total: number, parte: number, pct: number, cuantos: number, otras: { categoria: string, total: number }[] }[]}
 */
export function piezasDelMes(delMes) {
  const reparto = repartoPorCategoria(delMes);
  const total = reparto.reduce((s, r) => s + r.total, 0);
  if (!(total > 0)) return [];
  const cuantos = categoria => delMes.filter(g => (g.categoria ?? 'Otros') === categoria).length;
  const conNombre = reparto.filter((r, i) => i < 2 || (i < CON_NOMBRE && r.total / total >= PARTE_MINIMA));
  const resto = reparto.slice(conNombre.length);
  if (resto.length === 1) conNombre.push(resto.pop());
  const piezas = conNombre.map(r => ({ ...r, parte: r.total / total, cuantos: cuantos(r.categoria), otras: [] }));
  if (resto.length) {
    const suma = resto.reduce((s, r) => s + r.total, 0);
    piezas.push({
      categoria: null, total: suma, parte: suma / total, pct: Math.round((suma / total) * 100),
      cuantos: resto.reduce((s, r) => s + cuantos(r.categoria), 0), otras: resto,
    });
  }
  return piezas;
}

/**
 * Cómo se acomodan: `una` (una sola categoría), `arriba` (la primera manda y
 * las demás van en una fila debajo) o `lado` (dos columnas; `izquierda` dice
 * cuántas piezas van en la primera y `ancho` qué parte ocupa).
 *
 * @param {{ parte: number }[]} piezas
 * @returns {{ forma: 'una'|'arriba'|'lado', izquierda: number, ancho: number }}
 */
export function acomodo(piezas) {
  if (piezas.length < 2) return { forma: 'una', izquierda: 1, ancho: 1 };
  if (piezas[0].parte > PARTE_QUE_MANDA) return { forma: 'arriba', izquierda: 1, ancho: 1 };
  const izquierda = piezas[0].parte < PARTE_QUE_COMPARTE && piezas.length > 3 ? 2 : 1;
  const parte = piezas.slice(0, izquierda).reduce((s, p) => s + p.parte, 0);
  return { forma: 'lado', izquierda, ancho: Math.min(0.56, Math.max(0.44, parte)) };
}

/**
 * Las semanas del mes: la que se ve día por día y las demás, plegadas. En el
 * mes en curso la abierta es la de hoy, aunque no tenga gastos; si solo hay
 * otra, también se ve abierta. En un mes pasado, la última con gastos.
 *
 * @param {object[]} delMes
 * @param {{ anio: number, mes: number, hoyISO: string }} d `mes` 0-indexado.
 * @returns {{ titulo: string, abierta: object, solas: object[], plegadas: object[], hayDespues: boolean }}
 */
export function semanasDelDia(delMes, { anio, mes, hoyISO }) {
  const dias = agruparPorDia(ordenarRecientesPrimero(delMes));
  const enCurso = hoyISO.startsWith(`${anio}-${String(mes + 1).padStart(2, '0')}`);
  if (enCurso && !dias.some(d => d.fecha === hoyISO)) {
    const i = dias.findIndex(d => d.fecha < hoyISO);
    dias.splice(i < 0 ? dias.length : i, 0, { fecha: hoyISO, items: [], total: 0 });
  }
  const semanas = semanasDelMes(dias, anio, mes);
  const abierta = enCurso ? semanas.find(s => s.dias.some(d => d.fecha === hoyISO)) : semanas[0];
  const demas = semanas.filter(s => s !== abierta);
  const sola = enCurso && demas.length === 1 && abierta.cantidad === 0;
  return {
    titulo: enCurso ? 'Esta semana' : rangoDeLaSemana(abierta),
    abierta,
    solas: sola ? demas : [],
    plegadas: sola ? [] : demas,
    hayDespues: enCurso && demas.some(s => s.clave > abierta.clave),
  };
}

/** "Del 14 al 20" o "El 31". */
export const rangoDeLaSemana = s => (s.desde === s.hasta ? `El ${s.desde}` : `Del ${s.desde} al ${s.hasta}`);

/**
 * Cuánto se gasta por día y, pasada la primera semana, a cuánto se llegaría.
 * @param {object[]} delMes
 * @param {{ anio: number, mes: number, hoyISO: string }} d
 * @returns {{ promedio: number, dias: number, estimado: number|null }}
 */
export function ritmoDelMes(delMes, { anio, mes, hoyISO }) {
  const delMesEntero = new Date(anio, mes + 1, 0).getDate();
  const enCurso = hoyISO.startsWith(`${anio}-${String(mes + 1).padStart(2, '0')}`);
  const dias = enCurso ? Number(hoyISO.slice(8)) : delMesEntero;
  const total = totalGastos(enCurso ? delMes.filter(g => g.fecha <= hoyISO) : delMes);
  const promedio = total / dias;
  return {
    promedio: Math.round(promedio),
    dias,
    estimado: enCurso && dias > DIAS_PARA_ESTIMAR && dias < delMesEntero ? Math.round(promedio * delMesEntero) : null,
  };
}
