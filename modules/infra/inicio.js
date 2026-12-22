/**
 * infra/inicio.js - las cifras de Inicio y sus pagos del mes (INI.9, [ADR 270](../../docs/DECISIONS/270-inicio-por-niveles-en-el-telefono.md)).
 *
 * Una sola cuenta para toda la pantalla, sin DOM:
 *
 *   total        todo lo que suman tus cuentas activas
 *   guardado     lo que de ese dinero es tu fondo (vive dentro del saldo, ADR 020)
 *   disponible   el total; sin el fondo si no se puede usar hoy (D9)
 *   libre        total - guardado
 *   pagos        lo vencido y lo que vence hasta el último día del mes
 *   queda        libre - pagos; negativo quiere decir que falta
 *
 * Metas y reservas no se restan: ese dinero ya salió del saldo (ADR 145).
 */

import { cuantoPuedesGastar, pagosPendientesDelMes } from './estado-obligacion.js';
import { calcularMontoTotalFondo } from '../dominio/ahorro/logic.js';
import { compromisosProximos } from '../dominio/compromisos/logic.js';
import { accesoAlFondo, fondoALaMano } from './plan-pagos.js';

/** Días que Inicio mira aunque el mes se acabe antes. */
export const DIAS_A_LA_VISTA = 7;

/**
 * @param {{ disponible: number, ahorro?: import('../core/state.js').Ahorro,
 *   compromisos?: import('../core/state.js').Compromiso[],
 *   gastos?: import('../core/state.js').Gasto[], hoyISO: string }} datos
 * @returns {{ total: number, disponible: number, guardado: number, aLaMano: boolean,
 *   acceso: 'mano'|'banco'|'fecha'|'', accesoHasta: string|null, libre: number, pagos: number,
 *   queda: number, dias: number, porDia: number, ultimoDia: number, conPagos: boolean } | null}
 *   `disponible` llega como la suma de las cuentas; `aLaMano`: el fondo se puede usar hoy.
 *   `conPagos`: hay un fijo o una deuda anotados.
 */
export function dineroDeInicio({ disponible, ahorro, compromisos, gastos, hoyISO }) {
  const total = Number(disponible) || 0;
  const fondo = ahorro?.fondoEmergencia;
  const marcado = fondo?.activo ? calcularMontoTotalFondo(fondo.montoActual, ahorro.aportes) : 0;
  // El fondo no puede ser más que el dinero que hay.
  const guardado = Math.min(marcado, Math.max(0, total));
  const libre = total - guardado;
  const r = cuantoPuedesGastar({ disponible: libre, compromisos, gastos, hoyISO });
  if (!r) return null;
  const aLaMano = guardado === 0 || fondoALaMano(fondo, hoyISO);
  return {
    total, disponible: aLaMano ? total : libre, guardado, aLaMano,
    acceso: accesoAlFondo(fondo, hoyISO), accesoHasta: fondo?.accesoHasta ?? null, libre, pagos: r.pagos, queda: r.libre, dias: r.dias, porDia: r.porDia,
    ultimoDia: Number(hoyISO.slice(8)) + r.dias - 1,
    conPagos: (compromisos ?? []).some(c => c.activo !== false),
  };
}

/**
 * La cifra que va primero (ADR 270 D2): Principiante ve lo que puede gastar
 * si le queda algo; si no, y en los otros niveles, su dinero disponible. Así
 * nunca se lee "Puedes gastar $0". Sin ningún fijo ni deuda anotados tampoco
 * se promete: Finko todavía no sabe qué hay que pagar.
 *
 * @param {ReturnType<typeof dineroDeInicio>} dinero
 * @param {string} nivel
 * @returns {'gastar'|'disponible'}
 */
export function primeraCifra(dinero, nivel) {
  return nivel === 'principiante' && dinero?.conPagos && dinero.queda > 0 ? 'gastar' : 'disponible';
}

/**
 * Los pagos que Inicio muestra. `ahora` es lo vencido y lo de hoy; `delMes`,
 * lo que vence de mañana al último día; `despues`, lo del otro mes que cae en
 * los próximos días. `ahora` y `delMes` suman los `pagos` de
 * `dineroDeInicio()`: lo que se lee en la lista es lo que se descontó.
 *
 * @param {{ compromisos?: import('../core/state.js').Compromiso[],
 *   gastos?: import('../core/state.js').Gasto[], hoyISO: string }} datos
 * @returns {{ ahora: object[], delMes: object[], despues: object[] }}
 *   Cada pago: `{ id, descripcion, monto, dias }` (`dias` negativo si venció).
 */
export function pagosDeInicio({ compromisos = [], gastos = [], hoyISO }) {
  const [anio, mes, dia] = hoyISO.split('-').map(Number);
  const prefijo = hoyISO.slice(0, 7);
  const ultimo = new Date(anio, mes, 0).getDate();
  const faltan = ultimo - dia;
  const ahora = pagosPendientesDelMes(compromisos, gastos, prefijo, hoyISO)
    .map(p => ({ id: p.id, descripcion: p.descripcion, monto: Number(p.monto) || 0, dias: p.diasRestantes }))
    // Como en la hoja del pago: lo más atrasado primero y, el mismo día, lo de más valor.
    .sort((a, b) => a.dias - b.dias || b.monto - a.monto);
  const yaVa = new Map(ahora.map(p => [p.id, p.monto]));
  const proximos = compromisosProximos(compromisos, Math.max(faltan, DIAS_A_LA_VISTA), new Date(anio, mes - 1, dia), gastos);
  const fecha = new Map(proximos.map(c => [c.id, c.diasRestantes]));

  // Un fijo con lo de hoy y otro cobro este mes (quincenal, semanal) sale dos
  // veces: lo de ahora y lo que falta.
  const delMes = pagosPendientesDelMes(compromisos, gastos, prefijo, `${prefijo}-${String(ultimo).padStart(2, '0')}`)
    .map(p => ({
      id: p.id, descripcion: p.descripcion,
      monto: (Number(p.monto) || 0) - (yaVa.get(p.id) ?? 0),
      dias: Math.min(faltan, Math.max(1, fecha.get(p.id) ?? p.dia - dia)),
    }))
    .filter(p => p.monto > 0)
    .sort((a, b) => a.dias - b.dias);

  const despues = proximos
    .filter(c => c.diasRestantes > faltan)
    .map(c => ({ id: c.id, descripcion: c.descripcion, monto: Number(c.monto ?? c.cuotaMensual) || 0, dias: c.diasRestantes }));
  return { ahora, delMes, despues };
}
