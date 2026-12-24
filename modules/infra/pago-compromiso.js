/**
 * infra/pago-compromiso.js - registrar el pago o abono de un compromiso (ARQ.2 punto 2).
 *
 * Antes escrito por separado en compromisos/index.js (_guardarAbono y el
 * listener de 'distribucion:aplicar'), tesoreria/acciones/distribucion.js
 * (_aplicarNecesidad) y agenda/index.js (_registrarPagosFijos): mismo gasto
 * vinculado + mismo descuento de saldoTotal para una deuda, escrito cuatro
 * veces con el mismo shape. El descuento de la cuenta de origen NO vive acá:
 * cada caller lo aplica en un momento distinto (inmediato por split, acumulado
 * por cuenta, o fusionado con otro movimiento de la misma cuenta), y esa
 * estrategia de batching es deliberada en cada uno (ver sus propios comentarios).
 */

import { S } from '../core/state.js';
import { interesDelPago, loQueBaja } from './interes-deuda.js';
import { costoGMF, retirosGMFDelMes } from './gmf.js';
import { guardar, editar, genId } from './crud.js';
import { ocurrenciasEnMes, situacionDelFijo, NOTA_PAGO_REPARTIDO } from './vencimientos.js';
import { esFijoEnOtraMoneda, pesosDe, redondearEnMoneda } from './monedas.js';
import { cotizacionEnFecha } from './cotizaciones.js';
import { hoy } from './utils.js';

/** true si el compromiso es una deuda (cualquiera de sus dos tipos). */
export function esCompromisoDeuda(compromiso) {
  return compromiso?.tipo === 'deuda-entidad' || compromiso?.tipo === 'deuda-personal';
}

/**
 * Escribe el gasto vinculado a un pago o abono de compromiso: "Pago: X" en
 * categoría "Gastos fijos" para un fijo, "Abono: X" en "Deudas" para una deuda
 * (mismo criterio que el resto de la app, BUG-006: sin este registro el pago
 * queda invisible para Agenda, Análisis y el ejecutado de Límites).
 *
 * MOV.3 (ADR 154 D3): las partes de un pago repartido entre varias cuentas
 * llevan el mismo `operacionId`, para deshacerlas juntas.
 *
 * GAS.12b (ADR 187 D2): `periodos` dice cuántos vencimientos de un fijo cubre
 * el pago (el lote paga todos los pendientes de una vez); con uno no se guarda.
 *
 * LEC.5b (ADR 232 D6): `adjuntoId`, el documento con que se registró el
 * pago (un recibo escaneado); el archivo vive en `infra/adjuntos.js`.
 *
 * @param {import('../core/state.js').Compromiso} compromiso
 * ADR 283: el pago de una deuda dice cuánto fue interés del mes; `cargo`, la
 * mora o los seguros. Ninguno baja la deuda (`loQueBaja`).
 *
 * @param {{monto:number, fecha:string, cuentaId:string|null, nota?:string, operacionId?:string|null, periodos?:number, adjuntoId?:string|null, cargo?:{tipo:string, monto:number}|null}} datos
 * @returns {import('../core/state.js').Gasto} Lo guardado.
 */
export function gastoDePagoCompromiso(compromiso, { monto, fecha, cuentaId, nota = '', operacionId = null, costoGMF: gmf = 0, periodos = 1, cambio = null, adjuntoId = null, cargo = null }) {
  const deuda = esCompromisoDeuda(compromiso);
  const interes = deuda ? interesDelPago(compromiso, S.gastos, monto - (Number(cargo?.monto) || 0), fecha) : 0;
  return guardar('gastos', {
    descripcion:  `${deuda ? 'Abono' : 'Pago'}: ${compromiso.descripcion}`,
    monto,
    categoria:    deuda ? 'Deudas' : 'Gastos fijos',
    fecha,
    cuentaId:     cuentaId || null,
    nota,
    compromisoId: compromiso.id,
    ...(operacionId ? { operacionId } : {}),
    ...(!deuda && Number.isInteger(periodos) && periodos > 1 ? { periodos } : {}),
    // GMF.1b (ADR 165 D4): el 4x1000 que el pago le costó a la cuenta.
    ...(gmf > 0 ? { costoGMF: gmf } : {}),
    // MON.1 (ADR 222): el cobro en otra moneda de ese período, con su tasa,
    // su fecha y lo estimado; `monto` es lo que de verdad te cobraron. Nunca
    // se recalcula aunque la tasa del fijo cambie después.
    ...(cambio ?? {}),
    ...(adjuntoId ? { adjuntoId } : {}),
    ...(interes > 0 ? { interes } : {}),
    ...(cargo?.monto > 0 ? { cargo } : {}),
  });
}

/** La nota del pago que se anotó como hecho por fuera de Finko (GAS.12c). */
export const NOTA_PAGADO_POR_FUERA = 'Pagado por fuera de Finko';

/**
 * GAS.12c (ADR 187 D3): anota como pagado el vencimiento más viejo de un
 * gasto fijo que se pagó por fuera de Finko (un débito automático que nunca
 * se registró). Es un gasto con su fecha (la del vencimiento: ahí se pagó),
 * sin cuenta y con `sinEfectoSaldo`, el mecanismo de lo importado (HF.0c):
 * no toca ningún saldo. Fijos y Análisis lo cuentan en su mes.
 *
 * @param {import('../core/state.js').Compromiso} compromiso Un gasto fijo.
 * @param {string} fechaISO 'YYYY-MM-DD' del vencimiento que cubre.
 * @param {{ monto?: number, adjuntoId?: string|null, periodos?: number }} [opciones] Lo que se pagó, si no
 *   es el valor de siempre, su factura y cuántos vencimientos cubre (ADR 277).
 * @returns {string} El id del gasto, para deshacerlo.
 */
export function anotarPagadoPorFuera(compromiso, fechaISO, { monto, adjuntoId = null, periodos = 1 } = {}) {
  // MON.1: en otra moneda, con la tasa de ese día si el historial la tiene
  // (INT.2, sin red); si no, con la última del fijo (no se preguntó otra).
  const delDia = esFijoEnOtraMoneda(compromiso) ? cotizacionEnFecha(compromiso.moneda, fechaISO) : null;
  // ADR 280 D4: si se sabe cuánto cobraron, vale eso.
  const pesos = delDia && !(monto > 0) ? pesosDe(compromiso.montoOriginal, delDia.tasa) : Number(monto ?? compromiso.monto) || 0;
  const cambio = cambioDelPago(compromiso, { pesos, total: pesos, periodo: fechaISO, cotizacion: delDia });
  return guardar('gastos', {
    descripcion:    `Pago: ${compromiso.descripcion}`,
    monto:          pesos,
    categoria:      'Gastos fijos',
    fecha:          fechaISO,
    cuentaId:       null,
    nota:           NOTA_PAGADO_POR_FUERA,
    compromisoId:   compromiso.id,
    sinEfectoSaldo: true,
    ...(periodos > 1 ? { periodos } : {}),
    ...(adjuntoId ? { adjuntoId } : {}),
    ...(cambio ?? {}),
  }).id;
}

/**
 * El 4x1000 de sacar `monto` de una cuenta en la fecha dada (GMF.1b, ADR 165
 * D4), con lo que ya retiró en ese mes. Nunca deja la cuenta bajo $0 (ADR
 * 163): si su saldo no alcanza para el 4x1000 entero después del monto,
 * cuenta lo que alcance. `excluirId`: un gasto que se está editando;
 * `disponible`: el saldo con lo que ese gasto ya había descontado.
 *
 * @param {string|null} cuentaId
 * @param {number} monto
 * @param {string} fecha - YYYY-MM-DD.
 * @param {{ excluirId?: string|null, disponible?: number|null }} [opciones]
 * @returns {number}
 */
export function gmfDeRetiro(cuentaId, monto, fecha, { excluirId = null, disponible = null } = {}) {
  const cuenta = (S.cuentas ?? []).find(c => c.id === cuentaId);
  if (!cuenta || !(Number(monto) > 0)) return 0;
  const acumulado = retirosGMFDelMes(cuentaId, { gastos: S.gastos, transferencias: S.transferencias, cuentas: S.cuentas }, fecha, { excluirId });
  const costo = costoGMF(cuenta, monto, acumulado);
  const saldo = disponible ?? (Number(cuenta.saldo) || 0);
  return Math.min(costo, Math.max(0, saldo - Number(monto)));
}

/**
 * Baja el saldoTotal de una deuda por el total abonado (topado en 0), sin lo
 * que fue interés o mora (`loQueBaja`, ADR 283). Se llama una sola vez con el
 * TOTAL que baja la deuda, aunque este se haya
 * repartido en varios gastos vinculados (varias cuentas): el saldo de la
 * deuda no se descuenta por split.
 *
 * @param {import('../core/state.js').Compromiso} compromiso
 * @param {number} montoTotalAbonado
 */
export function bajarSaldoDeuda(compromiso, montoTotalAbonado) {
  const nuevoSaldo = Math.max(0, (Number(compromiso.saldoTotal) || 0) - (Number(montoTotalAbonado) || 0));
  editar('compromisos', compromiso.id, { saldoTotal: nuevoSaldo });
}

/**
 * Fecha con la que se registra el pago de un compromiso del mes `prefijoMes`
 * ('YYYY-MM'), que puede no ser el mes actual (BUG-015, ej. el calendario
 * muestra un mes pasado). Compartida por el pago individual de un gasto fijo
 * (agenda/index.js) y el pago en lote (compromisos/index.js).
 *
 * - Mes en curso: se fecha con hoy (el pago acaba de ocurrir).
 * - Mes pasado: se fecha con el vencimiento del compromiso en ESE mes (la
 *   última ocurrencia si el fijo cae varias veces); el pago ocurrió entonces,
 *   no hoy. Sin ocurrencia resoluble cae al último día del mes.
 * - Mes futuro: `null`. No se paga lo que aún no vence.
 *
 * @param {import('../core/state.js').Compromiso} comp
 * @param {string} prefijoMes 'YYYY-MM'
 * @returns {string|null} 'YYYY-MM-DD' o null si el mes es futuro/inválido.
 */
export function fechaPagoDelMes(comp, prefijoMes) {
  const m = /^(\d{4})-(\d{2})$/.exec(prefijoMes ?? '');
  if (!m) return null;

  const anio = Number(m[1]);
  const mes  = Number(m[2]) - 1; // 0-indexed
  if (mes < 0 || mes > 11) return null;

  const d       = new Date();
  const anioHoy = d.getFullYear();
  const mesHoy  = d.getMonth();

  if (anio === anioHoy && mes === mesHoy) return hoy();
  if (anio > anioHoy || (anio === anioHoy && mes > mesHoy)) return null;

  const dias = ocurrenciasEnMes(comp, anio, mes);
  const dia  = dias.length > 0
    ? dias[dias.length - 1]
    : new Date(anio, mes + 1, 0).getDate();
  return `${prefijoMes}-${String(dia).padStart(2, '0')}`;
}

/**
 * MON.1 (ADR 222): lo que guarda cada parte del pago de un fijo en otra
 * moneda: la moneda, su valor (la parte que le toca a esta cuenta), la tasa
 * con su fecha, los pesos estimados con esa tasa y el período (el
 * vencimiento que salda). `monto` (lo que se guarda aparte) es lo que de
 * verdad te cobraron. `null` si el fijo es en pesos o no hay tasa.
 *
 * @param {import('../core/state.js').Compromiso} comp
 * @param {{ pesos: number, total: number, periodos?: number, periodo?: string|null,
 *   cotizacion?: { tasa: number, fecha?: string|null, fuente?: string|null, indirecta?: boolean }|null }} datos
 *   `pesos`: los de esta parte; `total`: los de todo el cobro (reparte el
 *   valor original y lo estimado); sin `cotizacion`, la última del fijo.
 * @returns {object|null}
 */
export function cambioDelPago(comp, { pesos, total, periodos = 1, periodo = null, cotizacion = null }) {
  if (!esFijoEnOtraMoneda(comp)) return null;
  const c = cotizacion ?? { tasa: comp.tasaCambio, fecha: comp.tasaFecha, fuente: comp.tasaFuente, indirecta: comp.tasaIndirecta };
  const tasa = Number(c?.tasa);
  if (!(tasa > 0)) return null;
  const parte = total > 0 ? Number(pesos) / total : 1;
  const original = Number(comp.montoOriginal) * (Number(periodos) || 1);
  return {
    moneda:        comp.moneda,
    montoOriginal: redondearEnMoneda(original * parte, comp.moneda),
    tasaCambio:    tasa,
    tasaFecha:     c.fecha ?? null,
    tasaIndirecta: c.indirecta === true,
    montoEstimado: Math.round(pesosDe(original, tasa) * parte * 100) / 100,
    periodo:       periodo ?? null,
  };
}

/**
 * Escribe uno o varios pagos de compromiso: un gasto vinculado por cada cuenta
 * usada + el descuento del saldo de esas cuentas + la baja de `saldoTotal` si
 * el compromiso es una deuda. Compartida por el pago individual ("Marcar
 * pagado", solo fijos, en agenda/index.js) y el pago en lote (compromisos/index.js).
 *
 * El descuento se acumula por cuenta y se aplica **una sola vez** al final: en
 * un lote la misma cuenta paga varios items, y hacer un `editar` por item
 * leería el saldo ya mutado en cada vuelta (funciona, pero emite N eventos
 * `state:change` por cuenta y re-renderiza toda la app en cada uno).
 *
 * `bajarSaldoDeuda` sí va una vez **por compromiso** y con el total abonado,
 * aunque ese total se haya repartido en varios gastos: el saldo de la deuda no
 * se descuenta por split.
 *
 * @param {Array<{
 *   comp: import('../core/state.js').Compromiso,
 *   fecha: string,
 *   partes: Array<{cuentaId:string, monto:number}>,
 *   periodos?: number,
 *   cotizacion?: { tasa: number, fecha?: string, fuente?: string, indirecta?: boolean },
 *   adjuntoId?: string|null,
 *   cargo?: { tipo: string, monto: number }|null,
 * }>} pagos MON.1: `cotizacion`, la tasa con que se pagó un fijo en otra moneda.
 *   LEC.5b: `adjuntoId`, el documento del pago, en cada gasto que deja.
 */
export function aplicarPagosCompromisos(pagos) {
  /** @type {Map<string, number>} Total a descontar por cuenta. */
  const porCuenta = new Map();

  for (const { comp, fecha, partes, periodos = 1, cotizacion = null, adjuntoId = null, cargo = null } of pagos) {
    const repartido = partes.length > 1;
    const operacionId = repartido ? genId() : null;
    let totalCompromiso = 0;
    // MON.1: el vencimiento que salda y lo que vale el cobro entero (para
    // repartir el valor original entre las cuentas), antes de guardarlo.
    const enOtra = esFijoEnOtraMoneda(comp);
    const periodo = enOtra ? situacionDelFijo(comp, S.gastos ?? [], fecha).fecha : null;
    const total = partes.reduce((a, p) => a + (Number(p.monto) || 0), 0);

    // MON.1: la última parte se lleva lo que falte del valor original y de
    // lo estimado, para que las partes sumen exacto (sin descuadre por redondeo).
    const llevado = { montoOriginal: 0, montoEstimado: 0 };
    for (const [i, p] of partes.entries()) {
      let cambio = cambioDelPago(comp, { pesos: p.monto, total, periodos, periodo, cotizacion });
      if (cambio && partes.length > 1) {
        if (i === partes.length - 1) {
          const entero = cambioDelPago(comp, { pesos: total, total, periodos, periodo, cotizacion });
          cambio = {
            ...cambio,
            montoOriginal: redondearEnMoneda(entero.montoOriginal - llevado.montoOriginal, comp.moneda),
            montoEstimado: Math.round((entero.montoEstimado - llevado.montoEstimado) * 100) / 100,
          };
        }
        llevado.montoOriginal += cambio.montoOriginal;
        llevado.montoEstimado += cambio.montoEstimado;
      }
      // GMF.1b: el 4x1000 de cada parte, con lo que ya salió de esa cuenta en
      // el lote (todavía no está en su saldo).
      const yaSale = porCuenta.get(p.cuentaId) ?? 0;
      const cuenta = (S.cuentas ?? []).find(c => c.id === p.cuentaId);
      const gmf = p.cuentaId ? gmfDeRetiro(p.cuentaId, p.monto, fecha, { disponible: (Number(cuenta?.saldo) || 0) - yaSale }) : 0;
      const g = gastoDePagoCompromiso(comp, {
        monto:    p.monto,
        fecha,
        cuentaId: p.cuentaId,
        nota:     repartido ? NOTA_PAGO_REPARTIDO : '',
        operacionId,
        costoGMF: gmf,
        periodos,
        cambio,
        adjuntoId,
        cargo,
      });
      totalCompromiso += loQueBaja(g);
      if (p.cuentaId) {
        porCuenta.set(p.cuentaId, yaSale + p.monto + gmf);
      }
    }

    if (totalCompromiso > 0 && esCompromisoDeuda(comp)) {
      bajarSaldoDeuda(comp, totalCompromiso);
    }
    // MON.1: la tasa de este cobro queda como la del fijo, y sus pesos
    // estimados, con ella. Los pagos de antes no cambian.
    const tasa = Number(cotizacion?.tasa);
    if (enOtra && tasa > 0 && tasa !== Number(comp.tasaCambio)) {
      editar('compromisos', comp.id, {
        tasaCambio: tasa, tasaFecha: cotizacion.fecha ?? null, tasaFuente: cotizacion.fuente ?? null,
        tasaIndirecta: cotizacion.indirecta === true, monto: pesosDe(comp.montoOriginal, tasa),
      });
    }
  }

  for (const [cuentaId, total] of porCuenta) {
    const cuenta = S.cuentas.find(x => x.id === cuentaId);
    if (cuenta) editar('cuentas', cuentaId, { saldo: (cuenta.saldo ?? 0) - total });
  }
}
