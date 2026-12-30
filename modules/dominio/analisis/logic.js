/**
 * analisis/logic.js - funciones puras de agregación financiera.
 *
 * Decisión arquitectónica:
 *   Este módulo es la ÚNICA capa que importa de múltiples dominios.
 *   Es de sólo lectura: no muta S, no usa EventBus, no toca el DOM.
 *   Razón: el análisis es inherentemente cross-domain; centralizar aquí
 *   evita que los dominios se importen entre sí.
 */

import { totalGastosMes, gastosMes, gastosPorCategoria, detectarHormigas }
  from '../gastos/logic.js';
import { calcularTotalCompromisos, compromisosActivos, esDeuda } from '../compromisos/logic.js';
import { calcularTotalCuentas }                         from '../tesoreria/logic.js';
import { metasSinUsar }                                 from '../metas/logic.js';
import { apartadosActivos }                             from '../apartados/logic.js';
import { calcularTotalInvertido }                       from '../inversiones/logic.js';
import { calcularTotalPorCobrar, calcularPrestamosSinCuenta } from '../personales/logic.js';
import { UVT, topesRentaUVT, UMBRAL_ALERTA_RENTA }    from '../../core/constants.js';
import { estimarIngresoAnual, FACTOR_ANUAL_INGRESO }    from '../../infra/financiero.js';
import { gastosDeConsumo, esConsumo, saleDelIngreso, saleDeLoAhorrado } from '../../infra/naturaleza.js';
import { pagosPendientesDelMes }                        from '../../infra/estado-obligacion.js';
import { tarjetaEnCero }                                from '../../infra/interes-deuda.js';
import { gastosHormiga }                                from '../../infra/hormiga.js';

// Regex reutilizada en funciones de deteccion.
const _RX_FECHA_ANA = /^(\d{4})-(\d{2})-(\d{2})/;

/**
 * Reparte 100 puntos porcentuales entre un conjunto de valores por el método
 * del resto mayor.
 *
 * DIS.10 (C5, regla R28): redondear cada porcentaje por separado hacía que la
 * columna sumara 99 o 101 (medido: 31+18+16+13+8+7+6 = 99 en la card de
 * categorías). El reparto por resto mayor entrega la parte entera a cada uno y
 * asigna el sobrante a los que tienen la fracción más alta, así que la suma
 * siempre da 100 y el orden por tamaño se conserva.
 *
 * @param {number[]} valores  Valores no negativos.
 * @returns {number[]} Porcentajes enteros en el mismo orden; suman 100 (o
 *                     todos 0 si el total no es positivo).
 */
export function repartirPorcentajes(valores) {
  if (!Array.isArray(valores) || valores.length === 0) return [];

  const total = valores.reduce((acc, v) => acc + (Number(v) || 0), 0);
  if (total <= 0) return valores.map(() => 0);

  const exactos = valores.map(v => ((Number(v) || 0) / total) * 100);
  const pcts    = exactos.map(Math.floor);
  let sobrante  = 100 - pcts.reduce((acc, v) => acc + v, 0);

  const porFraccion = exactos
    .map((v, i) => ({ i, frac: v - Math.floor(v) }))
    .sort((a, b) => b.frac - a.frac);

  for (let k = 0; sobrante > 0 && k < porFraccion.length; k++, sobrante--) {
    pcts[porFraccion[k].i] += 1;
  }

  return pcts;
}

// ── PATRIMONIO NETO Y PROYECCIÓN ─────────────────────────────────

/**
 * Suma los activos del usuario: saldo de cuentas activas + dinero ya apartado
 * fuera de las cuentas (metas, apartados) + monto invertido.
 *
 * Por qué estos buckets, y no el fondo de emergencia:
 *   - Metas y Apartados descuentan el saldo de la cuenta al aportar, así que su
 *     `montoActual` es dinero que ya NO está en `cuentas`: sumarlo no duplica.
 *   - Inversiones es dinero que salió de las cuentas hacia un instrumento real
 *     (mismo criterio que `patrimonioBruto` del monitor de renta).
 *   - El fondo de emergencia se excluye a propósito: su aporte NO descuenta la
 *     cuenta (es un tracker paralelo), por lo que ese dinero ya está contado
 *     dentro de `cuentas`. Sumarlo lo contaría dos veces.
 *   - "Por cobrar" (PE.7) suma el capital pendiente de los préstamos que SÍ
 *     descontaron una cuenta al registrarse (los que tienen `cuentaId`). Misma
 *     regla: prestar sacó el dinero de `cuentas`, así que sumarlo no duplica y
 *     es necesario, porque prestar convierte efectivo en un derecho de cobro,
 *     no destruye riqueza. Los préstamos sin `cuentaId` quedan fuera por la
 *     razón inversa: nunca movieron un saldo, su dinero sigue dentro de
 *     `cuentas`. El filtro vive en `calcularTotalPorCobrar`.
 *
 * Las metas/apartados se cuentan como activo porque, contablemente, ese dinero
 * pertenece al usuario aunque esté "comprometido" para un objetivo específico.
 * Cumplirlos no lo gasta: salen del total con "Ya la usé" (ADR 295 D1).
 *
 * @param {import('../../core/state.js').Cuenta[]}    cuentas
 * @param {import('../../core/state.js').Meta[]}      metas
 * @param {import('../../core/state.js').Apartado[]}  [apartados=[]]
 * @param {import('../../core/state.js').Inversion[]} [inversiones=[]]
 * @param {import('../personales/logic.js').Personal[]} [personales=[]]
 * @returns {{ totalCuentas: number, totalMetas: number, totalApartados: number, totalInversiones: number, totalPorCobrar: number, prestamosSinCuenta: number, total: number }}
 */
export function calcularActivos(cuentas, metas, apartados = [], inversiones = [], personales = []) {
  const totalCuentas = calcularTotalCuentas(cuentas);
  const totalMetas   = metasSinUsar(metas)
    .reduce((acc, m) => acc + (m.montoActual ?? 0), 0);
  const totalApartados = apartadosActivos(apartados)
    .reduce((acc, a) => acc + (Number(a.montoActual) || 0), 0);
  const totalInversiones = calcularTotalInvertido(inversiones);
  const totalPorCobrar   = calcularTotalPorCobrar(personales);
  // ANL.3: préstamos con saldo pendiente que no cuentan como activo (sin
  // cuentaId), para que el patrimonio pueda explicar por qué no los incluye.
  const prestamosSinCuenta = calcularPrestamosSinCuenta(personales);
  return {
    totalCuentas,
    totalMetas,
    totalApartados,
    totalInversiones,
    totalPorCobrar,
    prestamosSinCuenta,
    total: totalCuentas + totalMetas + totalApartados + totalInversiones + totalPorCobrar,
  };
}

/**
 * Suma los pasivos del usuario: saldoTotal de compromisos de tipo deuda
 * (entidad o personal) que estén activos.
 *
 * `saldoTotal` es obligatorio al crear una deuda en v6, pero por seguridad
 * tratamos como "deuda sin saldo" cualquier item que llegue sin él.
 *
 * @param {import('../../core/state.js').Compromiso[]} compromisos
 * @returns {{
 *   total: number,
 *   cantidadDeudas: number,
 *   deudasSinSaldo: number,
 * }}
 */
export function calcularPasivos(compromisos) {
  const deudasActivas = compromisosActivos(compromisos).filter(c => esDeuda(c.tipo) && !tarjetaEnCero(c));
  let total = 0;
  let deudasSinSaldo = 0;
  // Ficha 16 (Z3): el aviso de deudas sin saldo sale prefiltrado a "Por pagar",
  // y esa llegada nombra un compromiso concreto porque el chip lo decide la
  // lente destino, no el emisor (ADR 081). Con varias sin saldo se manda la
  // primera: el chip abre el grupo entero y la tarjeta a la que se desplaza es
  // una de las que hay que completar.
  let deudaSinSaldoId = null;
  for (const d of deudasActivas) {
    const saldo = Number(d.saldoTotal);
    if (Number.isFinite(saldo) && saldo > 0) {
      total += saldo;
    } else {
      deudasSinSaldo += 1;
      if (deudaSinSaldoId === null) deudaSinSaldoId = d.id ?? null;
    }
  }
  return {
    total,
    cantidadDeudas: deudasActivas.length,
    deudasSinSaldo,
    deudaSinSaldoId,
  };
}

/**
 * Patrimonio neto = activos − pasivos. Puede ser negativo si el usuario
 * debe más de lo que tiene.
 *
 * @param {number} activos
 * @param {number} pasivos
 * @returns {number} Patrimonio neto en COP.
 */
export function calcularPatrimonioNeto(activos, pasivos) {
  return activos - pasivos;
}

/**
 * Proyección lineal del patrimonio neto a N meses.
 *
 * Asume que cada mes el ahorro disponible se suma al patrimonio. No incluye
 * rendimientos de inversión (sería opaco sin tasa explícita) ni amortización
 * automática de deudas (la cuota ya está incluida en el cálculo de gastos
 * mensuales que produce `ahorroMensual`).
 *
 * Fórmula: `patrimonio_futuro = patrimonio_actual + ahorro_mensual × meses`
 *
 * @param {number} patrimonioActual - Patrimonio neto hoy (puede ser negativo).
 * @param {number} ahorroMensual    - Ahorro promedio por mes (puede ser negativo).
 * @param {number} meses            - Horizonte de proyección (≥ 0).
 * @returns {number} Patrimonio proyectado.
 */
export function proyectarPatrimonio(patrimonioActual, ahorroMensual, meses) {
  if (!Number.isFinite(meses) || meses < 0) return patrimonioActual;
  return patrimonioActual + ahorroMensual * meses;
}

/**
 * Proyección multi-horizonte: 6, 12 y 24 meses.
 * Atajo conveniente para la UI; usa `proyectarPatrimonio()` internamente.
 *
 * @param {number} patrimonioActual
 * @param {number} ahorroMensual
 * @returns {{ seisMeses: number, doceMeses: number, veinticuatroMeses: number }}
 */
export function proyeccionMultiHorizonte(patrimonioActual, ahorroMensual) {
  return {
    seisMeses:         proyectarPatrimonio(patrimonioActual, ahorroMensual, 6),
    doceMeses:         proyectarPatrimonio(patrimonioActual, ahorroMensual, 12),
    veinticuatroMeses: proyectarPatrimonio(patrimonioActual, ahorroMensual, 24),
  };
}

// ── RESUMEN CONSOLIDADO ──────────────────────────────────────────

/**
 * Genera el resumen financiero completo del mes/año indicados.
 * Agrega datos de todos los dominios.
 *
 * Desde v8.8 la app no rastrea ingresos: el resumen se centra en gastos,
 * compromisos y patrimonio (saldos − deudas). No expone ingreso, balance,
 * tasa de ahorro ni proyección de flujo de caja.
 *
 * @param {import('../../core/state.js').Gasto[]}       gastos
 * @param {import('../../core/state.js').Compromiso[]}  compromisos
 * @param {import('../../core/state.js').Cuenta[]}      cuentas
 * @param {number} anio
 * @param {number} mes  1-12
 * @param {import('../../core/state.js').Meta[]} [metas=[]]  - opcional.
 * @param {import('../../core/state.js').Apartado[]} [apartados=[]]  - opcional.
 * @param {import('../../core/state.js').Inversion[]} [inversiones=[]]  - opcional.
 * @param {import('../../core/state.js').Personal[]} [personales=[]]  - opcional.
 * @param {number} [topeHormiga] - tope de gasto pequeño configurado (APR.1b);
 *   sin él, `detectarHormigas()` usa el de `infra/hormiga.js`.
 * @param {ReadonlyArray<{ nombre: string, caracter?: string|null }>} [personalizadas] - las
 *   categorías del usuario, por el carácter que dijeron (SUS.2b, ADR 147 D6).
 * @param {Readonly<Record<string, string>>} [aprendidos] - lo contestado por concepto (SUS.2c).
 * @returns {{
 *   gastoMes: number,
 *   compromisoMensual: number,
 *   saldoCuentas: number,
 *   egresos: number,
 *   porCategoria: Record<string, number>,
 *   hormigas: Array<{categoria:string, total:number, cantidad:number, promedio:number}>,
 *   activos: { totalCuentas: number, totalMetas: number, totalApartados: number, totalInversiones: number, totalPorCobrar: number, prestamosSinCuenta: number, total: number },
 *   pasivos: { total: number, cantidadDeudas: number, deudasSinSaldo: number },
 *   patrimonioNeto: number,
 *   mesesCompletos: number,
 *   gastoPromedio: number|null,
 *   volatilidad: number|null,
 * }} `gastoPromedio` es `null` sin un mes completo, y `volatilidad`, sin dos.
 */
export function generarResumen(gastos, compromisos, cuentas, anio, mes, metas = [], apartados = [], inversiones = [], personales = [], topeHormiga = undefined, personalizadas = [], aprendidos = undefined) {
  // ADR 139 D2: Análisis mira el consumo. El abono a una deuda sigue en
  // `S.gastos` (mueve la cuenta y baja la deuda), pero no es en qué se fue el
  // dinero: con la tarjeta, la compra ya se contó.
  const consumo           = gastosDeConsumo(gastos);
  const gastoMes          = totalGastosMes(consumo, anio, mes);
  const compromisoMensual = calcularTotalCompromisos(compromisos);
  const saldoCuentas      = calcularTotalCuentas(cuentas);
  const egresos           = gastoMes + compromisoMensual;
  const gastosMesActual   = gastosMes(consumo, anio, mes);
  const porCategoria      = gastosPorCategoria(gastosMesActual);
  // SUS.2b: la repetición se mira sobre todo el consumo, no solo el mes.
  const hormigas          = detectarHormigas(gastosMesActual, topeHormiga, undefined, { historial: consumo, personalizadas, aprendidos });

  const activos        = calcularActivos(cuentas, metas, apartados, inversiones, personales);
  const pasivos        = calcularPasivos(compromisos);
  const patrimonioNeto = calcularPatrimonioNeto(activos.total, pasivos.total);

  // Lo que mide la salud del dinero sale de meses completos (ADR 303): el que
  // va empezando no dice cuánto se gasta en un mes.
  const totales       = mesesCompletos(consumo, anio, mes).map(m => m.total);
  const gastoPromedio = totales.length > 0 ? totales.reduce((acc, v) => acc + v, 0) / totales.length : null;
  const volatilidad   = totales.length > 1 ? calcularVolatilidad(totales) : null;

  return {
    gastoMes,
    compromisoMensual,
    saldoCuentas,
    egresos,
    porCategoria,
    hormigas,
    activos,
    pasivos,
    patrimonioNeto,
    mesesCompletos: totales.length,
    gastoPromedio,
    volatilidad,
  };
}

// ── SCORE DE SALUD FINANCIERA (F.3) ──────────────────────────────

/**
 * Calcula la desviación estándar (volatilidad) de una serie de números.
 * Devuelve 0 si hay 0 o 1 elementos.
 *
 * @param {number[]} valores
 * @returns {number}
 */
export function calcularVolatilidad(valores) {
  if (!Array.isArray(valores) || valores.length < 2) return 0;
  const n = valores.length;
  const promedio = valores.reduce((acc, v) => acc + v, 0) / n;
  const sumSquares = valores.reduce((acc, v) => acc + Math.pow(v - promedio, 2), 0);
  return Math.sqrt(sumSquares / n);
}

/**
 * Días que hay, por lo menos, entre el primer y el último gasto de un mes que
 * se anotó completo: tres semanas.
 */
const _DIAS_MES_COMPLETO = 20;

/**
 * Los meses terminados que se anotaron completos, del más antiguo al más
 * reciente (ADR 303). El mes en curso no cuenta, porque va a medias. Tampoco
 * uno en que la persona empezó, volvió o dejó de anotar a mitad de camino: con
 * pocos días anotados parecería que gasta poco.
 *
 * @param {import('../../core/state.js').Gasto[]} gastos
 * @param {number} anio - del mes en curso.
 * @param {number} mes  - el mes en curso, 1-12.
 * @param {number} [mesesAtras=12]
 * @returns {Array<{anio:number, mes:number, total:number, label:string}>}
 */
export function mesesCompletos(gastos, anio, mes, mesesAtras = 12) {
  const consumo = gastosDeConsumo(gastos);
  return serieGastosMensual(consumo, anio, mes, mesesAtras + 1)
    .slice(0, -1)
    .filter((s) => {
      if (s.total <= 0) return false;
      const dias = gastosMes(consumo, s.anio, s.mes).map(g => Number(g.fecha.slice(8, 10)));
      return Math.max(...dias) - Math.min(...dias) >= _DIAS_MES_COMPLETO;
    });
}

/** Los factores de la salud: cómo se llaman y cuánto pesan, con y sin el ahorro. */
const _FACTORES_SALUD = [
  { key: 'deuda',    label: 'Deuda',    peso: 30, pesoSinAhorro: 40 },
  { key: 'liquidez', label: 'Liquidez', peso: 25, pesoSinAhorro: 35 },
  { key: 'control',  label: 'Control',  peso: 20, pesoSinAhorro: 25 },
  { key: 'ahorro',   label: 'Ahorro',   peso: 25, pesoSinAhorro: 0 },
];

/**
 * Calcula el score de salud financiera (0-100) como promedio ponderado de factores.
 *
 * - Deuda: lo que debe frente a lo que tiene. Sin deudas, 100.
 * - Liquidez: cuántos meses como los suyos cubre lo que hay en las cuentas.
 *   Seis o más, 100.
 * - Control: qué tan parejo es lo que gasta de un mes a otro.
 * - Ahorro (solo con `ahorroData`): fondo completado 100, activo 50, sin fondo 0.
 *
 * Liquidez y Control salen de meses completos (ADR 303). Mientras no los haya
 * valen `null`, y el score se reparte entre los factores que sí se conocen: no
 * se inventa una nota.
 *
 * @param {{
 *   activos: {total: number},
 *   pasivos: {total: number},
 *   saldoCuentas: number,
 *   gastoPromedio: number|null,
 *   volatilidad: number|null,
 * }} resumen - Objeto generado por generarResumen().
 * @param {{ activo: boolean, completado: boolean } | null} [ahorroData=null]
 *   Estado del fondo de emergencia. null = sin el factor Ahorro.
 * @returns {{
 *   score: number,
 *   factors: {deuda: number, liquidez: number|null, control: number|null, ahorro?: number},
 *   explicacion: string,
 * }}
 */
export function calcularScoreSalud(resumen, ahorroData = null) {
  const lista = _FACTORES_SALUD.filter(x => ahorroData !== null || x.pesoSinAhorro > 0);

  if (!resumen) {
    return {
      score: 0,
      factors: Object.fromEntries(lista.map(x => [x.key, 0])),
      explicacion: 'Sin datos para calcular.',
    };
  }

  const activos = resumen.activos?.total ?? 0;
  const pasivos = resumen.pasivos?.total ?? 0;
  const gasto = resumen.gastoPromedio > 0 ? resumen.gastoPromedio : null;
  const variacion = resumen.volatilidad ?? null;
  const de0a100 = (n) => Math.max(0, Math.min(100, n));

  const puntos = {
    deuda:    pasivos <= 0 ? 100 : activos > 0 ? de0a100(100 - (pasivos / activos) * 100) : 0,
    liquidez: gasto === null ? null : de0a100(((resumen.saldoCuentas ?? 0) / gasto / 6) * 100),
    control:  gasto === null || variacion === null ? null : de0a100(100 - (variacion / gasto) * 100),
    ahorro:   ahorroData?.completado ? 100 : ahorroData?.activo ? 50 : 0,
  };

  const peso = (x) => (ahorroData === null ? x.pesoSinAhorro : x.peso);
  const medidos = lista.filter(x => puntos[x.key] !== null);
  const total = medidos.reduce((acc, x) => acc + peso(x), 0);
  const suma = medidos.reduce((acc, x) => acc + puntos[x.key] * peso(x), 0);

  return {
    score: Math.round(suma / total),
    factors: Object.fromEntries(lista.map(x => [x.key, puntos[x.key] === null ? null : Math.round(puntos[x.key])])),
    explicacion: lista
      .map(x => `${x.label} ${puntos[x.key] === null ? 'sin medir' : `${Math.round(puntos[x.key])}/100`}`)
      .join(' • '),
  };
}

/**
 * Qué falta para poder medir un factor: Liquidez pide un mes completo de
 * gastos y Control, dos, porque compara uno con otro (ADR 303).
 *
 * @param {string} factor
 * @param {number} completos - cuántos meses completos hay.
 * @returns {string}
 */
export function loQueFaltaMedir(factor, completos) {
  if (factor !== 'control') return 'Falta un mes completo de gastos anotados';
  return completos > 0 ? 'Falta otro mes completo de gastos anotados' : 'Faltan dos meses completos de gastos anotados';
}

/**
 * Clasifica un score (0-100) en una banda visual (excelente/buena/ajustada/crítica).
 *
 * @param {number} score
 * @returns {string}
 */
export function clasificarScore(score) {
  if (score >= 80) return 'excelente';
  if (score >= 60) return 'buena';
  if (score >= 40) return 'ajustada';
  return 'critica';
}

// ── SERIES TEMPORALES (D.3 - gráficos) ───────────────────────────

const _MESES_CORTO = ['ene','feb','mar','abr','may','jun','jul','ago','sep','oct','nov','dic'];

/**
 * Construye una serie temporal de gastos para los últimos N meses, terminando
 * en (anio, mes) inclusive. Devuelve los meses ordenados del más antiguo al
 * más reciente - listo para alimentar una sparkline.
 *
 * Un mes sin gastos aparece como `total: 0` (no se omite). Esto es lo correcto
 * para una serie temporal: el "cero" tiene significado.
 *
 * @param {import('../../core/state.js').Gasto[]} gastos
 * @param {number} anio       - Año del último mes de la serie.
 * @param {number} mes        - Mes (1-12) del último mes de la serie.
 * @param {number} [mesesAtras=12] - Cantidad de meses a incluir (≥ 1).
 * @returns {Array<{anio:number, mes:number, total:number, label:string}>}
 */
export function serieGastosMensual(gastos, anio, mes, mesesAtras = 12) {
  const n = Math.max(1, Math.floor(mesesAtras));
  const consumo = gastosDeConsumo(gastos); // ADR 139 D2
  const serie = [];
  for (let i = n - 1; i >= 0; i--) {
    let y = anio;
    let m = mes - i;
    while (m <= 0) { m += 12; y -= 1; }
    serie.push({
      anio:  y,
      mes:   m,
      total: totalGastosMes(consumo, y, m),
      label: _MESES_CORTO[m - 1] ?? '',
    });
  }
  return serie;
}

/**
 * Distribución de gastos por categoría, ordenada de mayor a menor y con
 * porcentaje sobre el total. Agrupa la cola larga en "Otros" cuando el
 * número de categorías supera `maxSegmentos`.
 *
 * Devuelve [] si no hay gastos. Pensado para alimentar un donut chart.
 *
 * @param {import('../../core/state.js').Gasto[]} gastosDelMes - ya filtrados.
 * @param {number} [maxSegmentos=6] - Máximo de segmentos antes de agrupar.
 * @returns {Array<{categoria:string, total:number, pct:number}>}
 */
export function seriePorCategoria(gastosDelMes, maxSegmentos = 6) {
  const porCat = gastosPorCategoria(gastosDelMes);
  const total  = Object.values(porCat).reduce((acc, v) => acc + v, 0);
  if (total <= 0) return [];

  const ordenadas = Object.entries(porCat)
    .map(([categoria, t]) => ({ categoria, total: t }))
    .sort((a, b) => b.total - a.total);

  let segmentos = ordenadas;
  if (ordenadas.length > maxSegmentos) {
    const resto = ordenadas.slice(maxSegmentos - 1);
    segmentos = [
      ...ordenadas.slice(0, maxSegmentos - 1),
      {
        categoria: 'Otros',
        total:     resto.reduce((acc, s) => acc + s.total, 0),
      },
    ];
  }

  // DIS.10 (C5): el porcentaje se reparte al final sobre los segmentos ya
  // formados, por resto mayor, para que la columna sume 100.
  const pcts = repartirPorcentajes(segmentos.map(s => s.total));
  return segmentos.map((s, i) => ({ ...s, pct: pcts[i] }));
}

// ── LECTURA INTERPRETATIVA DE LAS CARDS (ANL.1a, ADR 046 D3) ─────

/*
 * Las tres funciones de abajo escriben la línea que explica qué significa el
 * número que la card ya muestra. Extienden el patrón que `_fraseScore()`
 * (view.js) fundó en el hero del score, con las reglas del ADR 046 D3:
 *
 *   - Una sola línea, derivada del dato real: nunca una frase fija (el ADR 038
 *     ya descartó las del mockup por ser falsas para un usuario concreto).
 *   - Describe, no ordena. Convertir el hallazgo en acción es del ADR 044.
 *   - Cadena vacía cuando el dato no alcanza para decir algo cierto. La card
 *     ya tiene su propio vacío; inventar una lectura sería peor que callar.
 *
 * Son puras y sin DOM: la vista solo las imprime.
 */

/**
 * Lectura de la card de patrimonio: qué parte de lo que tienes está
 * comprometida con deudas. Es el significado de "activos menos pasivos", que
 * hoy la card muestra como cifra sin explicar.
 *
 * @param {{total:number}} activos
 * @param {{total:number}} pasivos
 * @param {number} patrimonioNeto
 * @returns {string} Línea lista para imprimir, o '' si no hay nada que leer.
 */
export function lecturaPatrimonio(activos, pasivos, patrimonioNeto) {
  const totalActivos = Number(activos?.total) || 0;
  const totalPasivos = Number(pasivos?.total) || 0;

  // Sin ninguna de las dos mitades no hay patrimonio del que hablar.
  if (totalActivos <= 0 && totalPasivos <= 0) return '';

  if (patrimonioNeto < 0) {
    return 'Hoy debes más de lo que tienes: por eso tu patrimonio es negativo.';
  }
  if (totalPasivos <= 0) {
    return 'Nada de lo que tienes está comprometido: hoy no registras deudas.';
  }

  const pct = Math.round((totalPasivos / totalActivos) * 100);
  if (pct >= 50) return 'Tus deudas pesan más de la mitad de lo que tienes.';
  return `Tus deudas equivalen al ${pct}% de lo que tienes.`;
}

/**
 * Lectura de la card de tendencia: el mes en curso contra el promedio de los
 * meses anteriores con gasto. El chip de la card ya compara contra el mes
 * pasado; el promedio dice si ese mes pasado era representativo.
 *
 * Los meses en cero no entran al promedio: son meses sin registro, y contarlos
 * como "gasté cero" hundiría la base y haría ver cualquier mes normal como un
 * desborde.
 *
 * @param {ReturnType<serieGastosMensual>} serie
 * @returns {string} Línea lista para imprimir, o '' si no hay base de comparación.
 */
export function lecturaTendencia(serie) {
  if (!Array.isArray(serie) || serie.length < 2) return '';

  const actual    = Number(serie[serie.length - 1]?.total) || 0;
  const previos   = serie.slice(0, -1).map(p => Number(p?.total) || 0).filter(t => t > 0);
  if (previos.length === 0) return '';

  if (actual <= 0) return 'Este mes todavía no registras gastos.';

  const promedio = previos.reduce((acc, t) => acc + t, 0) / previos.length;
  const pct      = Math.round(((actual - promedio) / promedio) * 100);

  // Margen de ruido: un 10 % arriba o abajo no es un cambio de hábito, y
  // anunciarlo como tal entrenaría al usuario a ignorar la línea.
  if (Math.abs(pct) <= 10) {
    return 'Este mes vas en línea con tu promedio de los últimos meses.';
  }
  return pct > 0
    ? `Este mes vas ${pct}% por encima de tu promedio de los últimos meses.`
    : `Este mes vas ${Math.abs(pct)}% por debajo de tu promedio de los últimos meses.`;
}

/**
 * Lectura de la card de categorías: qué tan concentrado está el gasto del mes.
 * La dona ya nombra la categoría más grande; lo que falta es si esa categoría
 * manda sobre el resto o si el gasto está repartido.
 *
 * @param {ReturnType<seriePorCategoria>} segmentos  Ordenados de mayor a menor.
 * @returns {string} Línea lista para imprimir, o '' si no hay gasto este mes.
 */
export function lecturaCategorias(segmentos) {
  if (!Array.isArray(segmentos) || segmentos.length === 0) return '';

  const top = segmentos[0];
  const cat = String(top?.categoria ?? '');
  const pct = Number(top?.pct) || 0;
  if (cat === '') return '';

  if (segmentos.length === 1) return `Todo tu gasto de este mes está en ${cat}.`;

  // 'Otros' es la cola larga que agrupa `seriePorCategoria`: que encabece
  // significa lo contrario a una categoría dominante.
  if (cat === 'Otros') {
    return 'Tu gasto de este mes está repartido en muchas categorías pequeñas.';
  }

  if (pct >= 50) return `Más de la mitad de tu gasto de este mes se va en ${cat}.`;
  return `${cat} concentra el ${pct}% de tu gasto de este mes.`;
}

/**
 * Lectura de la card "Vs mes anterior" (ANL.1c, ADR 046 D3): la comparación
 * ya entrega deltas por categoría y highlights, pero ninguno dice si el total
 * del mes, en conjunto, subió o bajó. Mismo margen de ruido del 10% que
 * `lecturaTendencia`: un vaivén chico no es un cambio de hábito.
 *
 * @param {ReturnType<calcularComparacionCategorias>} comparacion
 * @returns {string} Línea lista para imprimir, o '' si no hay base de comparación.
 */
export function lecturaComparacion(comparacion) {
  if (!comparacion || !Array.isArray(comparacion.categorias) || comparacion.categorias.length === 0) return '';

  const { totalActual, totalAnterior } = comparacion;
  if (totalAnterior <= 0) return 'Todavía no tienes un mes anterior con qué comparar.';

  const delta = totalActual - totalAnterior;
  const pct   = Math.round((delta / totalAnterior) * 100);

  if (Math.abs(pct) <= 10) return 'Tu gasto total se mantuvo estable frente al mes anterior.';
  return pct > 0
    ? `Gastaste ${pct}% más que el mes anterior.`
    : `Gastaste ${Math.abs(pct)}% menos que el mes anterior.`;
}

// ── COMPARACIÓN DE CATEGORÍAS MES ACTUAL vs MES ANTERIOR (G.2) ───

/**
 * Compara los gastos por categoría del mes indicado contra el mes anterior.
 * Util para mostrar al usuario qué categorias subieron o bajaron.
 *
 * La comparación es interna: calcula ambos catMaps desde el array de gastos,
 * sin depender de un historial externo.
 *
 * @param {import('../../core/state.js').Gasto[]} gastos
 * @param {number} anio   Año del mes actual.
 * @param {number} mes    Mes del mes actual (1-12).
 * @param {object} [config]
 * @param {number} [config.topN=5] Máximo de categorías en el resultado.
 * @returns {{
 *   categorias: Array<{cat:string, actual:number, anterior:number, delta:number, deltaPct:number, direccion:string}>,
 *   highlights: Array<{tipo:'mejora'|'alerta', cat:string, mensaje:string}>,
 *   totalActual: number,
 *   totalAnterior: number,
 * } | null}
 */
export function calcularComparacionCategorias(gastos, anio, mes, config = {}) {
  if (!Array.isArray(gastos)) return null;

  const cfg  = typeof config === 'object' && config ? config : {};
  const topN = Number.isFinite(+cfg.topN) && +cfg.topN > 0 ? Math.floor(+cfg.topN) : 5;

  // Mes anterior: si estamos en enero, el anterior es diciembre del año pasado.
  const anioAnt = mes === 1 ? anio - 1 : anio;
  const mesAnt  = mes === 1 ? 12 : mes - 1;

  const consumo    = gastosDeConsumo(gastos); // ADR 139 D2
  const cmActual   = gastosPorCategoria(gastosMes(consumo, anio,    mes));
  const cmAnterior = gastosPorCategoria(gastosMes(consumo, anioAnt, mesAnt));

  // Union de todas las categorias presentes en cualquiera de los dos períodos.
  const cats = new Set([...Object.keys(cmActual), ...Object.keys(cmAnterior)]);
  if (cats.size === 0) return null;

  const out = [];
  let totalActual = 0;
  let totalAnterior = 0;

  for (const cat of cats) {
    const actual   = Number(cmActual[cat])   || 0;
    const anterior = Number(cmAnterior[cat]) || 0;
    if (actual <= 0 && anterior <= 0) continue;

    totalActual   += actual;
    totalAnterior += anterior;

    const delta = actual - anterior;
    let deltaPct;
    if (anterior <= 0)  deltaPct = actual > 0 ? 100 : 0;
    else                deltaPct = +(delta / anterior * 100).toFixed(1);

    let direccion;
    if      (anterior <= 0 && actual > 0)  direccion = 'nueva';
    else if (anterior > 0  && actual <= 0) direccion = 'desaparecio';
    else if (Math.abs(deltaPct) < 5)       direccion = 'igual';
    else if (delta > 0)                    direccion = 'subio';
    else                                   direccion = 'bajo';

    out.push({ cat, actual, anterior, delta, deltaPct, direccion });
  }

  // Mayor delta absoluto (en pesos) primero. Empate: orden alfabetico.
  out.sort((a, b) => {
    const d = Math.abs(b.delta) - Math.abs(a.delta);
    return d !== 0 ? d : a.cat.localeCompare(b.cat);
  });

  // Highlights: top 3 cambios significativos con etiqueta 'mejora' o 'alerta'.
  const cambios    = out.filter(c => c.direccion !== 'igual');
  const highlights = cambios.slice(0, 3).map(c => {
    const esMejora = c.direccion === 'bajo' || c.direccion === 'desaparecio';
    let mensaje;
    if      (c.direccion === 'nueva')       mensaje = `Empezaste a gastar en ${c.cat}`;
    else if (c.direccion === 'desaparecio') mensaje = `Dejaste de gastar en ${c.cat}`;
    else if (c.direccion === 'subio')       mensaje = `Subió ${c.deltaPct}% en ${c.cat}`;
    else                                    mensaje = `Bajó ${Math.abs(c.deltaPct)}% en ${c.cat}`;
    return { tipo: esMejora ? 'mejora' : 'alerta', cat: c.cat, mensaje };
  });

  return {
    categorias:    out.slice(0, topN),
    highlights,
    totalActual,
    totalAnterior,
  };
}

// ── PATRÓN DE GASTO SEMANAL (G.2) ────────────────────────────────

const _DIAS_ES = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];

/**
 * Detecta si hay un día de la semana donde consistentemente se gasta más.
 * Analiza los gastos de los últimos `ventanaDias` días y señala los días
 * cuyo total es >= `factorUmbral` veces el promedio global.
 *
 * @param {import('../../core/state.js').Gasto[]} gastos
 * @param {string} hoyISO   YYYY-MM-DD.
 * @param {object} [config]
 * @param {number} [config.ventanaDias=90]      Ventana de análisis en días.
 * @param {number} [config.factorUmbral=2.0]    Factor sobre promedio para marcar día.
 * @param {number} [config.minGastos=7]         Mínimo de transacciones para activar.
 * @param {number} [config.minOcurrencias=2]    Mínimo de veces que el día debe aparecer.
 * @returns {{
 *   porDia: Array<{dia:number, nombre:string, total:number, ocurrencias:number, promedioPorOcurrencia:number}>,
 *   diasDestacados: Array<{dia:number, nombre:string, factor:number, severidad:'alta'|'media', etiqueta:string}>,
 *   promedioGlobalDia: number,
 *   totalAnalizado: number,
 *   gastosAnalizados: number,
 * } | null}
 */
export function detectarPatronGastoSemanal(gastos, hoyISO, config = {}) {
  if (!Array.isArray(gastos))     return null;
  if (typeof hoyISO !== 'string') return null;

  const mHoy = _RX_FECHA_ANA.exec(hoyISO);
  if (!mHoy) return null;

  const cfg           = typeof config === 'object' && config ? config : {};
  const ventana       = Number.isFinite(+cfg.ventanaDias)    && +cfg.ventanaDias    > 0 ? Math.floor(+cfg.ventanaDias)    : 90;
  const factorUmbral  = Number.isFinite(+cfg.factorUmbral)   && +cfg.factorUmbral   > 0 ? +cfg.factorUmbral               : 2.0;
  const minGastos     = Number.isFinite(+cfg.minGastos)      && +cfg.minGastos      > 0 ? Math.floor(+cfg.minGastos)      : 7;
  const minOcurr      = Number.isFinite(+cfg.minOcurrencias) && +cfg.minOcurrencias > 0 ? Math.floor(+cfg.minOcurrencias) : 2;

  const tHoy   = Date.UTC(+mHoy[1], +mHoy[2] - 1, +mHoy[3]);
  const tLimite = tHoy - ventana * 86_400_000;

  const totales     = new Array(7).fill(0);
  const ocurrencias = new Array(7).fill(0);
  let gastosContados = 0;
  let totalAnalizado = 0;

  for (const g of gastos) {
    if (!g || typeof g !== 'object')     continue;
    if (typeof g.fecha !== 'string')     continue;
    if (!esConsumo(g))                   continue; // ADR 139 D2
    const mg = _RX_FECHA_ANA.exec(g.fecha);
    if (!mg) continue;
    const tG = Date.UTC(+mg[1], +mg[2] - 1, +mg[3]);
    if (tG < tLimite || tG > tHoy) continue;

    const monto = Number(g.monto) || 0;
    if (monto <= 0) continue;

    const diaSemana = new Date(tG).getUTCDay(); // 0=Dom … 6=Sáb
    totales[diaSemana]     += monto;
    ocurrencias[diaSemana] += 1;
    gastosContados++;
    totalAnalizado += monto;
  }

  if (gastosContados < minGastos) return null;

  const diasConDatos = totales.filter((t, i) => ocurrencias[i] > 0).length;
  if (diasConDatos === 0) return null;

  const promedioGlobalDia = totalAnalizado / diasConDatos;

  const porDia = _DIAS_ES.map((nombre, dia) => ({
    dia,
    nombre,
    total:                  totales[dia],
    ocurrencias:            ocurrencias[dia],
    promedioPorOcurrencia:  ocurrencias[dia] > 0 ? Math.round(totales[dia] / ocurrencias[dia]) : 0,
  }));

  const diasDestacados = porDia
    .filter(d => d.ocurrencias >= minOcurr && d.total >= promedioGlobalDia * factorUmbral)
    .map(d => {
      const factor    = +(d.total / promedioGlobalDia).toFixed(1);
      const severidad = factor >= 3.0 ? 'alta' : 'media';
      return {
        dia:      d.dia,
        nombre:   d.nombre,
        factor,
        severidad,
        etiqueta: `Los ${d.nombre.toLowerCase()} gastas ${factor}× el promedio`,
      };
    })
    .sort((a, b) => b.factor - a.factor);

  return {
    porDia,
    diasDestacados,
    promedioGlobalDia: Math.round(promedioGlobalDia),
    totalAnalizado,
    gastosAnalizados:  gastosContados,
  };
}

// ── K.3 · MONITOR DE TOPES DE RENTA ──────────────────────────────
//
// 5 criterios de obligación de declarar renta para persona natural en Colombia.
// Cada tope se calcula como `N × UVT_VIGENTE`, así que actualizar la UVT del año
// recalcula los topes solos. Solo se "miden" los criterios para los que Finko
// tiene datos suficientes; el resto se reporta como `estado: 'sin-datos'` con
// una sugerencia de dónde consultar el valor real.
//
// Honestidad explícita: en vez de inventar datos cuando no hay (ingresos sin
// dominio, tarjeta de crédito sin tipo en TIPOS_CUENTA, consignaciones sin
// stream propio), el monitor muestra el tope para referencia y deja claro que
// la verificación debe hacerse fuera de Finko.

/**
 * Patrimonio bruto = saldos de cuentas activas + monto invertido.
 * No descuenta deudas (eso sería patrimonio neto, no bruto, que es lo que
 * mide la DIAN para el criterio del 31 de diciembre).
 *
 * @param {import('../../core/state.js').Cuenta[]}    cuentas
 * @param {import('../../core/state.js').Inversion[]} inversiones
 * @returns {number} COP.
 */
export function patrimonioBruto(cuentas, inversiones) {
  const c = Array.isArray(cuentas)     ? calcularTotalCuentas(cuentas)     : 0;
  const i = Array.isArray(inversiones) ? calcularTotalInvertido(inversiones) : 0;
  return c + i;
}

/**
 * Suma de gastos del año indicado. Equivalente anualizado de `totalGastosMes`.
 * Aproxima el criterio de "compras y consumos totales" de la DIAN.
 *
 * @param {import('../../core/state.js').Gasto[]} gastos
 * @param {number} anio
 * @returns {number} COP.
 */
export function totalGastosAnio(gastos, anio) {
  if (!Array.isArray(gastos))         return 0;
  if (!Number.isFinite(anio))         return 0;
  const pref = `${anio}-`;
  let total = 0;
  for (const g of gastos) {
    if (!g || typeof g.fecha !== 'string') continue;
    if (!g.fecha.startsWith(pref))         continue;
    if (!esConsumo(g))                     continue; // ADR 139 D2: abonar no es consumir
    const m = Number(g.monto);
    if (Number.isFinite(m) && m > 0) total += m;
  }
  return total;
}

/**
 * Estima los ingresos brutos del año (criterio 1 del monitor de renta) con lo
 * que la app ya conoce: los ingresos recurrentes proyectados al año completo
 * más los ingresos puntuales con fecha dentro del año.
 *
 * Por qué proyecta el año completo y no lo transcurrido: el tope de la DIAN es
 * anual y la card existe para anticipar. Prorratear por el mes en curso diría
 * "vas bien" en marzo y "superas el tope" en diciembre, que es justo el aviso
 * tarde que se quiere evitar. Por eso el resultado se rotula como estimación y
 * el valor manual de Ajustes (K.4) lo reemplaza cuando existe.
 *
 * No se prorratea tampoco desde `fechaCreacion` del ingreso: esa fecha dice
 * cuándo se registró en Finko, no desde cuándo se recibe. Quien instala la app
 * en noviembre con un salario de años vería su año subestimado a una sexta
 * parte, que es el error más caro de los dos.
 *
 * @param {import('../../core/state.js').Ingreso[]} ingresos
 * @param {import('../../core/state.js').IngresoPuntual[]} ingresosPuntuales
 * @param {number} anio
 * @returns {number} COP estimados para el año (0 si no hay nada que proyectar).
 */
export function estimarIngresosBrutosAnio(ingresos, ingresosPuntuales, anio) {
  if (!Number.isFinite(anio)) return 0;

  const lista = Array.isArray(ingresos) ? ingresos : [];
  const recurrente = estimarIngresoAnual(lista);

  // BUG-039: un puntual con `ingresoId` es una ocurrencia de ese ingreso fijo
  // (crédito automático, `infra/credito-ingreso.js`). Si el fijo ya entra en
  // la proyección, sumarlo otra vez cuenta el salario dos veces. Si el fijo se
  // borró o se desactivó, la proyección ya no lo cubre y su crédito sí cuenta.
  const proyectados = new Set(lista
    .filter(i => i && i.activo !== false && (FACTOR_ANUAL_INGRESO[i.frecuencia] ?? 0) > 0)
    .map(i => i.id));

  const pref = `${anio}-`;
  let puntual = 0;
  for (const p of (Array.isArray(ingresosPuntuales) ? ingresosPuntuales : [])) {
    if (!p || typeof p.fecha !== 'string') continue;
    if (!p.fecha.startsWith(pref))         continue;
    if (p.ingresoId && proyectados.has(p.ingresoId)) continue;
    const m = Number(p.monto);
    if (Number.isFinite(m) && m > 0) puntual += m;
  }

  const total = recurrente + puntual;
  return Number.isFinite(total) && total > 0 ? total : 0;
}

/**
 * Construye el estado de renta del año indicado a partir de los datos del
 * usuario y la UVT del año vigente. Devuelve los 5 criterios con su tope
 * en pesos, el valor actual (si es medible), el porcentaje sobre el tope y
 * el estado clasificatorio.
 *
 * Estados de cada criterio:
 *   - `'sin-datos'`: Finko no puede medirlo (criterio informativo).
 *   - `'ok'`:     porcentaje < UMBRAL_ALERTA_RENTA (80 % por defecto).
 *   - `'cerca'`:  80 % ≤ porcentaje < 100 %.
 *   - `'supera'`: porcentaje ≥ 100 %.
 *
 * Dos criterios no se pueden derivar de los datos de Finko (consumos con
 * tarjeta de crédito, consignaciones). Para ellos se leen los valores que el
 * usuario haya registrado manualmente en `config.datosFiscales[anio]` (K.4).
 * Si no hay valor registrado, el criterio queda en `sin-datos`; si lo hay
 * (incluido un 0 explícito), pasa a medible.
 *
 * "Ingresos brutos" era el tercero de esa lista hasta CFG.2a: ahora sale de
 * `estimarIngresosBrutosAnio()` cuando el usuario tiene ingresos registrados,
 * y el valor manual pasa a ser un override que manda sobre la estimación.
 *
 * @param {{
 *   cuentas:            import('../../core/state.js').Cuenta[],
 *   inversiones:        import('../../core/state.js').Inversion[],
 *   gastos:             import('../../core/state.js').Gasto[],
 *   ingresos?:          import('../../core/state.js').Ingreso[],
 *   ingresosPuntuales?: import('../../core/state.js').IngresoPuntual[],
 *   config?:     { datosFiscales?: Record<string, { ingresosBrutos?: number, consumosTC?: number, consignaciones?: number }> },
 * }} state - usualmente `S` completo, o un subset para tests.
 * @param {number} anio
 * @returns {{
 *   anio: number,
 *   uvt: number,
 *   umbralAlerta: number,
 *   criterios: Array<{
 *     id: string,
 *     etiqueta: string,
 *     topeUVT: number,
 *     tope: number,
 *     valor: number,
 *     porcentaje: number,
 *     estado: 'sin-datos'|'ok'|'cerca'|'supera',
 *     medible: boolean,
 *     tip: string,
 *   }>,
 * }}
 */
export function calcularEstadoRenta(state, anio) {
  const s   = (state && typeof state === 'object') ? state : {};
  const uvt = Number.isFinite(UVT) && UVT > 0 ? UVT : 0;
  const t   = topesRentaUVT(anio);

  const valorPB = patrimonioBruto(s.cuentas, s.inversiones);
  const valorCG = totalGastosAnio(s.gastos, anio);
  const valorIB = estimarIngresosBrutosAnio(s.ingresos, s.ingresosPuntuales, anio);
  const valorTC = (Array.isArray(s.gastos) ? s.gastos : [])
    .filter(g => g?.consumoTC && String(g.fecha).startsWith(`${anio}-`))
    .reduce((a, g) => a + (Number(g.monto) || 0), 0);

  // Valores manuales del año (K.4). Solo cuentan los campos efectivamente
  // registrados como número finito; un 0 explícito es "medido en cero".
  const df = (s.config && typeof s.config.datosFiscales === 'object' && s.config.datosFiscales !== null)
    ? s.config.datosFiscales[anio] : null;
  const man = (df && typeof df === 'object') ? df : {};
  const provisto = (k) =>
    Object.prototype.hasOwnProperty.call(man, k) && Number.isFinite(Number(man[k])) && Number(man[k]) >= 0;
  const valorManual = (k) => (provisto(k) ? Number(man[k]) : 0);
  const tipManual = (k, base) =>
    provisto(k) ? 'Valor que registraste manualmente en Ajustes.' : base;

  const construir = (id, etiqueta, topeUVT, valor, medible, tip) => {
    const tope = topeUVT * uvt;
    let porcentaje = 0;
    let estado;
    if (!medible) {
      estado = 'sin-datos';
    } else if (tope <= 0) {
      estado = 'sin-datos';
    } else {
      porcentaje = Math.min(999, (valor / tope) * 100);
      if      (porcentaje >= 100)                       estado = 'supera';
      else if (porcentaje >= UMBRAL_ALERTA_RENTA * 100) estado = 'cerca';
      else                                              estado = 'ok';
    }
    return {
      id, etiqueta, topeUVT, tope,
      valor:      medible ? valor : 0,
      porcentaje: medible ? +porcentaje.toFixed(1) : 0,
      estado, medible, tip,
    };
  };

  return {
    anio,
    uvt,
    umbralAlerta: UMBRAL_ALERTA_RENTA,
    criterios: [
      // CFG.2a: el manual manda; si no lo hay, la estimación entra sola. El tip
      // dice cuál de los dos se está viendo: un número estimado que se lee como
      // medido sería justo lo que el ADR 003 prohíbe (Finko orienta, no dictamina).
      construir('ingresosBrutos',  'Ingresos brutos',                t.ingresosBrutos,
        provisto('ingresosBrutos') ? valorManual('ingresosBrutos') : valorIB,
        provisto('ingresosBrutos') || valorIB > 0,
        tipManual('ingresosBrutos', valorIB > 0
          ? `Estimación: tus ingresos registrados proyectados al año completo, más los ingresos puntuales de ${anio}. Regístralo en Ajustes si tu año real fue otro.`
          : 'Finko no ve ingresos registrados. Agrégalos en Ingresos, o escribe el total del año en Ajustes.')),
      construir('patrimonioBruto', 'Patrimonio bruto a 31 dic',      t.patrimonioBruto, valorPB, true,
        'Saldos de cuentas activas más monto invertido.'),
      construir('consumosTotales', 'Compras y consumos totales',     t.consumosTotales, valorCG, true,
        'Suma de tus gastos registrados durante el año.'),
      construir('consumosTC',      'Consumos con tarjeta de crédito', t.consumosTC,
        provisto('consumosTC') ? valorManual('consumosTC') : valorTC,
        provisto('consumosTC') || valorTC > 0,
        tipManual('consumosTC', valorTC > 0
          ? `Suma de las compras con tarjeta que anotaste en ${anio}. Si faltan, escribe el total en Ajustes.`
          : 'No tienes compras con tarjeta anotadas este año. Si las hubo, escribe el total en Ajustes.')),
      construir('consignaciones',  'Consignaciones y depósitos',     t.consignaciones,
        valorManual('consignaciones'), provisto('consignaciones'),
        tipManual('consignaciones', 'Finko no separa consignaciones de otros ingresos. Regístralas en Ajustes para incluirlas.')),
    ],
  };
}

// ── CFG.2b · INFERENCIA DEL ESTADO DE DECLARANTE ─────────────────
//
// Framing: decisión D2 del ADR 050, alternativa C acotada. Finko afirma la
// REGLA general ("superar cualquiera de los 5 topes normalmente obliga a
// declarar") y describe dónde está el usuario respecto de ella, pero nunca
// afirma la obligación como hecho personal ni sustituye al contador (ADR 003).
// Por eso el vocabulario es "es probable", nunca "debes".

/** Encuadre por situación laboral (CFG.1a). Aplica a cualquier conclusión. */
const ENCUADRE_LABORAL = {
  empleado:      'Como empleado, tu empleador ya reporta a la DIAN lo que te paga y lo que te retiene. Que te retengan en la nómina no reemplaza la declaración.',
  independiente: 'Como independiente, el reporte de tus ingresos corre por tu cuenta: reúne facturas y cuentas de cobro del año antes de declarar.',
  pensionado:    'Como pensionado, tu pensión tiene un tratamiento propio en la declaración, pero tu patrimonio y tus otros ingresos sí cuentan para estos topes.',
  mixto:         'Con ingresos de empleo e independientes, los topes se miden sobre el total del año, no sobre cada fuente por separado.',
  otro:          'Antes de declarar, reúne los soportes de todo lo que recibiste durante el año.',
};

/**
 * Encuadre cuando no hay situación laboral guardada. ADR 263: ya no se pide en
 * Ajustes, así que no invita a registrarla; da el consejo que sirve a todos.
 */
const ENCUADRE_SIN_SITUACION = ENCUADRE_LABORAL.otro;

/** Une etiquetas en una enumeración legible: "A", "A y B", "A, B y C". */
function _enumerar(etiquetas) {
  if (etiquetas.length === 0) return '';
  if (etiquetas.length === 1) return etiquetas[0];
  return `${etiquetas.slice(0, -1).join(', ')} y ${etiquetas[etiquetas.length - 1]}`;
}

/**
 * Infiere el estado de declarante de renta a partir de los 5 criterios del
 * monitor, el perfil fiscal y la situación laboral. Reemplaza la lectura del
 * checkbox manual como única fuente: ese checkbox sobrevive solo como override
 * positivo (la DIAN notifica con datos que Finko no ve), nunca como negación.
 *
 * Estados devueltos:
 *   - `'probable'`:      hay al menos un tope superado, o la DIAN ya notificó.
 *   - `'posible'`:       ningún tope superado pero al menos uno ≥ 80 %.
 *   - `'sin-conclusion'`: nada disparado y aún faltan criterios por registrar.
 *   - `'improbable'`:    los 5 criterios medidos y ninguno llega a su tope.
 *
 * @param {ReturnType<calcularEstadoRenta>} estadoRenta
 * @param {{ declaranteObligado?: boolean } | null} [perfilFiscal=null]
 * @param {string} [situacionLaboral=''] - id de `SITUACIONES_LABORALES`.
 * @returns {{
 *   estado: 'probable'|'posible'|'sin-conclusion'|'improbable',
 *   nivel: 'nudge-high'|'nudge-medium'|'nudge-info',
 *   icono: string,
 *   origen: 'notificacion'|'criterios'|'datos-incompletos',
 *   superados: string[],
 *   cerca: string[],
 *   sinDato: number,
 *   titulo: string,
 *   mensaje: string,
 *   encuadre: string,
 * } | null} `null` si el estado de renta no es válido.
 */
export function inferirEstadoDeclarante(estadoRenta, perfilFiscal = null, situacionLaboral = '') {
  if (!estadoRenta || !Array.isArray(estadoRenta.criterios)) return null;

  const anio      = estadoRenta.anio;
  const superados = estadoRenta.criterios.filter(c => c.estado === 'supera').map(c => c.etiqueta);
  const cerca     = estadoRenta.criterios.filter(c => c.estado === 'cerca').map(c => c.etiqueta);
  const sinDato   = estadoRenta.criterios.filter(c => c.estado === 'sin-datos').length;
  const notificado = perfilFiscal?.declaranteObligado === true;

  const encuadre = typeof situacionLaboral === 'string' && situacionLaboral !== ''
    ? (ENCUADRE_LABORAL[situacionLaboral] ?? ENCUADRE_LABORAL.otro)
    : ENCUADRE_SIN_SITUACION;

  let estado, nivel, icono, origen, titulo, mensaje;

  if (notificado) {
    estado = 'probable';
    nivel  = 'nudge-high';
    icono  = 'alert';
    origen = 'notificacion';
    titulo = `La DIAN te tiene registrado como declarante`;
    mensaje = `Marcaste que la DIAN te notificó: ese registro obliga a declarar aunque no superes ningún tope. Prepara tu declaración de ${anio}.`;
    if (superados.length > 0) {
      mensaje += ` Además, superas el tope de ${_enumerar(superados)}.`;
    }
  } else if (superados.length > 0) {
    estado = 'probable';
    nivel  = 'nudge-high';
    icono  = 'alert';
    origen = 'criterios';
    titulo = `Es probable que debas declarar renta por ${anio}`;
    mensaje = `Superas el tope de ${_enumerar(superados)}. Superar cualquiera de los 5 criterios de la DIAN normalmente obliga a declarar. Finko no puede confirmarlo por ti: verifícalo con un contador.`;
  } else if (cerca.length > 0) {
    estado = 'posible';
    nivel  = 'nudge-medium';
    icono  = 'alert';
    origen = 'criterios';
    titulo = `Estás cerca de quedar obligado a declarar`;
    mensaje = `Todavía no superas ningún tope, pero ${_enumerar(cerca)} ya pasa del 80 %. Si ${anio} cierra así, es probable que tengas que declarar.`;
  } else if (sinDato > 0) {
    estado = 'sin-conclusion';
    nivel  = 'nudge-info';
    icono  = 'info';
    origen = 'datos-incompletos';
    titulo = `Faltan datos para estimar si debes declarar`;
    mensaje = `Con lo que Finko ve hoy no superas ningún tope, pero ${sinDato} de los 5 criterios siguen sin dato. Regístralos en Ajustes para que la estimación signifique algo.`;
  } else {
    estado = 'improbable';
    nivel  = 'nudge-info';
    icono  = 'info';
    origen = 'criterios';
    titulo = `Con tus datos de ${anio} no estarías obligado a declarar`;
    mensaje = `Ninguno de los 5 criterios de la DIAN llega a su tope. Esto puede cambiar si tus ingresos o tu patrimonio suben antes de que termine el año.`;
  }

  return { estado, nivel, icono, origen, superados, cerca, sinDato, titulo, mensaje, encuadre };
}

/**
 * Genera nudges preventivos a partir del estado de renta.
 *
 * Reglas:
 *   - Por cada criterio en `'supera'`: nudge nivel `high`.
 *   - Por cada criterio en `'cerca'` (≥ 80 %): nudge nivel `medium`.
 *   - Criterios en `'ok'` o `'sin-datos'`: no generan nudge propio.
 *
 * CFG.2b: la conclusión sobre si el usuario debe declarar salió de acá y vive
 * en `inferirEstadoDeclarante()`. Esta función solo describe criterio a
 * criterio; quién concluye es una sola pieza y no dos.
 *
 * DIS.10 (C8): `icono` devuelve el NOMBRE de un símbolo del sprite ('alert',
 * 'info'), no un emoji. El glifo del sistema operativo no hereda el color del
 * texto ni la métrica del ícono, y ADR 037/038 fijaron "cero íconos nuevos"
 * justamente porque el sprite ya tiene los que hacen falta. La vista lo
 * resuelve con `icon(n.icono)`.
 *
 * @param {ReturnType<calcularEstadoRenta>} estadoRenta
 * @returns {Array<{
 *   id: string,
 *   nivel: 'nudge-high'|'nudge-medium'|'nudge-info',
 *   icono: string,
 *   criterio: string,
 *   etiqueta: string,
 *   mensaje: string,
 * }>}
 */
export function detectarNudgesRenta(estadoRenta) {
  const nudges = [];
  if (!estadoRenta || !Array.isArray(estadoRenta.criterios)) return nudges;

  for (const c of estadoRenta.criterios) {
    if (c.estado === 'supera') {
      nudges.push({
        id:       `renta-supera-${c.id}`,
        nivel:    'nudge-high',
        icono:    'alert',
        criterio: c.id,
        etiqueta: c.etiqueta,
        mensaje:  `Superas el tope de "${c.etiqueta}" (${Math.round(c.porcentaje)} % del límite).`,
      });
    } else if (c.estado === 'cerca') {
      nudges.push({
        id:       `renta-cerca-${c.id}`,
        nivel:    'nudge-medium',
        icono:    'alert',
        criterio: c.id,
        etiqueta: c.etiqueta,
        mensaje:  `Estás cerca del tope de "${c.etiqueta}" (${Math.round(c.porcentaje)} % del límite).`,
      });
    }
  }

  return nudges;
}

// ── PERIODOS DE TUS GASTOS (ADR 176 D2 a D5) ─────────────────────

/** Los cuatro periodos de Tus gastos, en el orden de las pastillas. */
export const PERIODOS_ANALISIS = Object.freeze(['dia', 'semana', 'mes', 'anio']);

/** `YYYY-MM-DD` de una fecha local, sin pasar por UTC. */
function _isoLocal(d) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/** Fecha local de un `YYYY-MM-DD`, o `null` si no lo es. */
function _fechaLocal(iso) {
  const m = _RX_FECHA_ANA.exec(String(iso ?? ''));
  return m ? new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])) : null;
}

/** Días entre dos `YYYY-MM-DD` (b - a), por calendario. */
function _diasEntre(a, b) {
  const da = _fechaLocal(a);
  const db = _fechaLocal(b);
  if (!da || !db) return 0;
  return Math.round((Date.UTC(db.getFullYear(), db.getMonth(), db.getDate()) - Date.UTC(da.getFullYear(), da.getMonth(), da.getDate())) / 86_400_000);
}

/** `iso` más `n` días. */
function _sumarDias(iso, n) {
  const d = _fechaLocal(iso);
  if (!d) return iso;
  d.setDate(d.getDate() + n);
  return _isoLocal(d);
}

/**
 * El periodo de tipo `tipo` que contiene `anclaISO` (D2). La semana va de
 * lunes a domingo. `desde` y `hasta` son inclusivos.
 *
 * @param {'dia'|'semana'|'mes'|'anio'} tipo
 * @param {string} anclaISO - `YYYY-MM-DD`.
 * @returns {{ tipo: string, desde: string, hasta: string }}
 */
export function rangoPeriodo(tipo, anclaISO) {
  const d = _fechaLocal(anclaISO) ?? new Date();
  const a = d.getFullYear();
  const m = d.getMonth();
  if (tipo === 'dia') {
    const iso = _isoLocal(d);
    return { tipo, desde: iso, hasta: iso };
  }
  if (tipo === 'semana') {
    const lunes = new Date(a, m, d.getDate() - ((d.getDay() + 6) % 7));
    const domingo = new Date(lunes.getFullYear(), lunes.getMonth(), lunes.getDate() + 6);
    return { tipo, desde: _isoLocal(lunes), hasta: _isoLocal(domingo) };
  }
  if (tipo === 'anio') return { tipo: 'anio', desde: `${a}-01-01`, hasta: `${a}-12-31` };
  return { tipo: 'mes', desde: _isoLocal(new Date(a, m, 1)), hasta: _isoLocal(new Date(a, m + 1, 0)) };
}

/**
 * El inicio del periodo `delta` pasos antes o después del que contiene
 * `anclaISO` (positivo = adelante).
 *
 * @param {'dia'|'semana'|'mes'|'anio'} tipo
 * @param {string} anclaISO
 * @param {number} delta
 * @returns {string} `YYYY-MM-DD`.
 */
export function moverPeriodo(tipo, anclaISO, delta) {
  const { desde } = rangoPeriodo(tipo, anclaISO);
  const d = _fechaLocal(desde);
  const n = Math.trunc(Number(delta) || 0);
  if (tipo === 'dia') return _sumarDias(desde, n);
  if (tipo === 'semana') return _sumarDias(desde, 7 * n);
  if (tipo === 'anio') return `${d.getFullYear() + n}-01-01`;
  return _isoLocal(new Date(d.getFullYear(), d.getMonth() + n, 1));
}

/**
 * El periodo anterior cortado a la misma altura (D4): con el periodo en
 * curso, tantos días desde su inicio como lleva este (el 18 de noviembre
 * contra el 18 de octubre; un 31 contra el último día de un mes de 30). Un
 * periodo cerrado se compara completo contra el anterior completo.
 *
 * @param {{ tipo: string, desde: string, hasta: string }} rango
 * @param {string} hoyISO
 * @returns {{ desde: string, hasta: string, alaAltura: boolean }}
 */
export function periodoAnteriorALaAltura(rango, hoyISO) {
  const previo = rangoPeriodo(rango.tipo, moverPeriodo(rango.tipo, rango.desde, -1));
  const enCurso = hoyISO >= rango.desde && hoyISO <= rango.hasta;
  if (!enCurso || rango.tipo === 'dia') return { desde: previo.desde, hasta: previo.hasta, alaAltura: false };
  const corte = _sumarDias(previo.desde, _diasEntre(rango.desde, hoyISO));
  return { desde: previo.desde, hasta: corte < previo.hasta ? corte : previo.hasta, alaAltura: true };
}

/**
 * La variación de `actual` contra `base`, en porcentaje redondeado. Sin base
 * no hay con qué comparar.
 *
 * @param {number} actual
 * @param {number} base
 * @returns {{ pct: number, delta: number, direccion: 'sube'|'baja'|'igual' } | null}
 */
export function variacionContra(actual, base) {
  if (!(base > 0)) return null;
  const delta = actual - base;
  const pct = Math.round((delta / base) * 100);
  return { pct: Math.abs(pct), delta, direccion: pct > 0 ? 'sube' : pct < 0 ? 'baja' : 'igual' };
}

/**
 * Las categorías de un conjunto de gastos, de mayor a menor, con su parte del
 * total (suma 100, `repartirPorcentajes`).
 *
 * @param {Array<{ categoria?: string, monto: number }>} gastos
 * @returns {Array<{ categoria: string, total: number, cuantos: number, pct: number }>}
 */
export function categoriasDelPeriodo(gastos) {
  /** @type {Map<string, { categoria: string, total: number, cuantos: number }>} */
  const grupos = new Map();
  for (const g of gastos) {
    const monto = Number(g.monto) || 0;
    if (monto <= 0) continue;
    const categoria = g.categoria || 'Otros';
    const grupo = grupos.get(categoria) ?? { categoria, total: 0, cuantos: 0 };
    grupo.total += monto;
    grupo.cuantos += 1;
    grupos.set(categoria, grupo);
  }
  const lista = [...grupos.values()].sort((a, b) => b.total - a.total);
  const pcts = repartirPorcentajes(lista.map(c => c.total));
  return lista.map((c, i) => ({ ...c, pct: pcts[i] }));
}

/**
 * La fecha del primer gasto de consumo: antes de ella no hay periodo que
 * mirar (D2).
 * @param {Array<object>} gastos
 * @returns {string|null} `YYYY-MM-DD`.
 */
export function primerGastoDe(gastos) {
  let min = null;
  for (const g of gastosDeConsumo(gastos ?? [])) {
    const f = String(g.fecha ?? '').slice(0, 10);
    if (_RX_FECHA_ANA.test(f) && (min === null || f < min)) min = f;
  }
  return min;
}

/** Suma de los gastos con fecha entre `desde` y `hasta` (inclusivos). */
function _sumaEntre(gastos, desde, hasta) {
  let total = 0;
  for (const g of gastos) {
    const f = String(g.fecha ?? '').slice(0, 10);
    if (f >= desde && f <= hasta) total += Number(g.monto) || 0;
  }
  return total;
}

/**
 * Todo lo que Tus gastos dice de un periodo (D3 y D4), de una pasada por los
 * gastos de consumo. La gráfica depende del periodo:
 *
 * - `dia`: el promedio diario del mes del día (lo del mes hasta hoy, o el mes
 *   entero si ya cerró, entre los días que cuenta).
 * - `semana`: los siete días, de lunes a domingo, con los que aún no llegan.
 * - `mes`: el acumulado día a día del mes y del anterior.
 * - `anio`: los doce meses y el promedio de los meses cerrados con gasto (el
 *   mes en curso no lo arrastra y un mes sin registro no cuenta como cero).
 *
 * @param {Array<object>} gastos - todos; aquí se dejan los de consumo (ADR 139 D2).
 * @param {'dia'|'semana'|'mes'|'anio'} tipo
 * @param {string} anclaISO
 * @param {string} hoyISO
 */
export function datosPeriodo(gastos, tipo, anclaISO, hoyISO) {
  const consumo = gastosDeConsumo(gastos ?? []);
  const rango = rangoPeriodo(PERIODOS_ANALISIS.includes(tipo) ? tipo : 'mes', anclaISO);
  const enCurso = hoyISO >= rango.desde && hoyISO <= rango.hasta;
  const corte = enCurso ? hoyISO : rango.hasta;
  const delPeriodo = consumo.filter(g => {
    const f = String(g.fecha ?? '').slice(0, 10);
    return f >= rango.desde && f <= corte;
  });
  const total = delPeriodo.reduce((s, g) => s + (Number(g.monto) || 0), 0);
  const previo = periodoAnteriorALaAltura(rango, hoyISO);
  const totalPrevio = _sumaEntre(consumo, previo.desde, previo.hasta);
  const base = {
    ...rango, enCurso, corte, total, cuantos: delPeriodo.length,
    gastos: delPeriodo, categorias: categoriasDelPeriodo(delPeriodo),
    categoriasAnterior: categoriasDelPeriodo(consumo.filter(g => {
      const f = String(g.fecha ?? '').slice(0, 10);
      return f >= previo.desde && f <= previo.hasta;
    })),
    anterior: { ...previo, total: totalPrevio },
    variacion: variacionContra(total, totalPrevio),
    primerGasto: primerGastoDe(consumo),
  };

  if (rango.tipo === 'dia') {
    const mes = rangoPeriodo('mes', rango.desde);
    const hastaMes = hoyISO >= mes.desde && hoyISO <= mes.hasta ? hoyISO : mes.hasta;
    const dias = _diasEntre(mes.desde, hastaMes) + 1;
    const totalMes = _sumaEntre(consumo, mes.desde, hastaMes);
    const promedio = dias > 0 ? Math.round(totalMes / dias) : 0;
    return { ...base, promedioDiario: promedio, diasPromedio: dias, variacion: variacionContra(total, promedio) };
  }
  if (rango.tipo === 'semana') {
    const dias = [];
    for (let i = 0; i < 7; i++) {
      const fecha = _sumarDias(rango.desde, i);
      dias.push({ fecha, total: _sumaEntre(delPeriodo, fecha, fecha), futuro: fecha > hoyISO });
    }
    return { ...base, dias };
  }
  if (rango.tipo === 'mes') {
    const acumulado = (desde, hasta, limite) => {
      const n = _diasEntre(desde, hasta) + 1;
      const porDia = new Array(n).fill(0);
      for (const g of consumo) {
        const f = String(g.fecha ?? '').slice(0, 10);
        if (f >= desde && f <= hasta && f <= limite) porDia[_diasEntre(desde, f)] += Number(g.monto) || 0;
      }
      let s = 0;
      return porDia.map((v, i) => (_sumarDias(desde, i) > limite ? null : (s += v)));
    };
    const mesPrevio = rangoPeriodo('mes', previo.desde);
    return {
      ...base,
      ritmo: acumulado(rango.desde, rango.hasta, corte),
      ritmoAnterior: acumulado(mesPrevio.desde, mesPrevio.hasta, mesPrevio.hasta),
    };
  }
  // Año: los doce meses.
  const anio = Number(rango.desde.slice(0, 4));
  const meses = [];
  for (let m = 1; m <= 12; m++) {
    const r = rangoPeriodo('mes', `${anio}-${String(m).padStart(2, '0')}-01`);
    const futuro = r.desde > hoyISO;
    const actual = hoyISO >= r.desde && hoyISO <= r.hasta;
    meses.push({ mes: m, total: futuro ? 0 : _sumaEntre(delPeriodo, r.desde, r.hasta), futuro, enCurso: actual });
  }
  const cerrados = meses.filter(x => !x.futuro && !x.enCurso && x.total > 0);
  const promedioMes = cerrados.length > 0 ? Math.round(cerrados.reduce((s, x) => s + x.total, 0) / cerrados.length) : 0;
  return { ...base, meses, promedioMes, mesesPromedio: cerrados.length };
}

// ── LO QUE FINKO ENCONTRÓ (ADR 176 D6) ───────────────────────────

/**
 * Las compras pequeñas de gusto entre dos fechas (ADR 147): total, cuántas y
 * por categoría, de mayor a menor. La repetición se mira sobre todo el
 * historial (`gastosHormiga`); la suma, solo en el rango.
 *
 * @param {Array<object>} gastos - el historial.
 * @param {string} desde - `YYYY-MM-DD`, inclusivo.
 * @param {string} hasta - `YYYY-MM-DD`, inclusivo.
 * @param {{ tope?: number, personalizadas?: ReadonlyArray<object>, aprendidos?: Readonly<Record<string, string>> }} [opciones]
 * @returns {{ total: number, cuantos: number, porCategoria: Array<{ categoria: string, total: number, cuantos: number }> }}
 */
export function hormigaEnRango(gastos, desde, hasta, opciones = {}) {
  const enRango = [...gastosHormiga(gastos ?? [], opciones)].filter(g => {
    const f = String(g?.fecha ?? '').slice(0, 10);
    return f >= desde && f <= hasta;
  });
  const porCategoria = categoriasDelPeriodo(enRango).map(({ categoria, total, cuantos }) => ({ categoria, total, cuantos }));
  return {
    total: porCategoria.reduce((s, c) => s + c.total, 0),
    cuantos: porCategoria.reduce((s, c) => s + c.cuantos, 0),
    porCategoria,
  };
}

/** Margen de ruido antes de anunciar un cambio, el de las lecturas (ANL.1a). */
const _RUIDO_HALLAZGO_PCT = 10;

/**
 * Lo que Finko encontró en un periodo (ADR 176 D6): hasta tres hallazgos,
 * ordenados por el dinero que nombran; el del día de la semana, que no es
 * una suma, va al final. A mitad de periodo solo se anuncia lo que ya subió:
 * una bajada se confirma al cerrar. Describe, no ordena: la vista pone el
 * enlace que la persona elige.
 *
 * - Semana: el día que se llevó al menos el 40 % (con dos días o más con gasto).
 * - Mes: la hormiga, el mayor cambio de una categoría contra el mes anterior
 *   a la misma altura y, en el mes en curso, el día de la semana destacado de
 *   los últimos 90 días.
 * - Año: el mes cerrado más alto contra el promedio (con tres meses o más) y
 *   la hormiga del año.
 *
 * @param {ReturnType<typeof datosPeriodo>} p
 * @param {Array<object>} gastos - el historial.
 * @param {string} hoyISO
 * @param {{ tope?: number, personalizadas?: ReadonlyArray<object>, aprendidos?: Readonly<Record<string, string>> }} [opciones]
 * @returns {Array<object>}
 */
export function hallazgosDelPeriodo(p, gastos, hoyISO, opciones = {}) {
  const lista = [];
  if (!p || p.tipo === 'dia' || !(p.total > 0)) return lista;

  if (p.tipo === 'semana') {
    const conGasto = p.dias.filter(d => d.total > 0);
    if (conGasto.length >= 2) {
      const mayor = conGasto.reduce((a, b) => (b.total > a.total ? b : a));
      const pct = Math.round((mayor.total / p.total) * 100);
      if (pct >= 40) {
        const cat = categoriasDelPeriodo(p.gastos.filter(g => String(g.fecha ?? '').slice(0, 10) === mayor.fecha))[0];
        lista.push({ tipo: 'dia-pesado', fecha: mayor.fecha, pct, categoria: cat?.categoria ?? '', montoCategoria: cat?.total ?? 0, dinero: mayor.total });
      }
    }
  }

  if (p.tipo === 'mes' || p.tipo === 'anio') {
    const h = hormigaEnRango(gastos, p.desde, p.corte, opciones);
    if (h.cuantos >= 3) lista.push({ tipo: 'hormiga', cuantos: h.cuantos, total: h.total, dinero: h.total });
  }

  if (p.tipo === 'mes') {
    const previas = new Map((p.categoriasAnterior ?? []).map(c => [c.categoria, c.total]));
    let mayor = null;
    for (const c of p.categorias) {
      const base = previas.get(c.categoria) ?? 0;
      if (base <= 0) continue;
      const delta = c.total - base;
      if (p.enCurso && delta <= 0) continue;
      const pct = Math.round((Math.abs(delta) / base) * 100);
      if (pct < _RUIDO_HALLAZGO_PCT) continue;
      if (!mayor || Math.abs(delta) > Math.abs(mayor.delta)) {
        mayor = { tipo: 'cambio', categoria: c.categoria, pct, delta, alaAltura: p.anterior.alaAltura, dinero: Math.abs(delta) };
      }
    }
    if (mayor) lista.push(mayor);
    if (p.enCurso) {
      const destacado = detectarPatronGastoSemanal(gastos, hoyISO)?.diasDestacados?.[0];
      if (destacado) lista.push({ tipo: 'patron', dia: destacado.nombre, factor: destacado.factor, dinero: 0 });
    }
  }

  if (p.tipo === 'anio') {
    const cerrados = p.meses.filter(x => !x.futuro && !x.enCurso && x.total > 0);
    if (cerrados.length >= 3 && p.promedioMes > 0) {
      const alto = cerrados.reduce((a, b) => (b.total > a.total ? b : a));
      const pct = Math.round(((alto.total - p.promedioMes) / p.promedioMes) * 100);
      if (pct >= _RUIDO_HALLAZGO_PCT) {
        lista.push({ tipo: 'mes-alto', mes: alto.mes, anio: Number(p.desde.slice(0, 4)), total: alto.total, pct, dinero: alto.total });
      }
    }
  }

  return lista.sort((a, b) => b.dinero - a.dinero).slice(0, 3);
}

// ── EL DETALLE DE UNA CATEGORÍA (ADR 176 D8) ─────────────────────

/** Lo que se llama "Sin detalle": los gastos sin subcategoría (los de antes de la v52). */
export const SIN_DETALLE = 'Sin detalle';

/** La regla de Tesorería para decir "en efectivo" (ADR 211 D15). */
export { esCuentaEfectivo } from '../tesoreria/logic/transferencias.js';

/**
 * Todo lo que dice el detalle de una categoría en un periodo: su total y su
 * parte del periodo, la comparación a la misma altura, sus subcategorías, sus
 * últimos seis meses contra el promedio de los cinco anteriores (desde el
 * primer gasto: antes no hay registro, no un cero) y sus cinco gastos más
 * grandes. El límite del mes lo lee la vista.
 *
 * @param {Array<object>} gastos - el historial.
 * @param {string} categoria
 * @param {'dia'|'semana'|'mes'|'anio'} tipo
 * @param {string} anclaISO
 * @param {string} hoyISO
 * @param {(id: string) => string} [nombreSub] - el nombre de una subcategoría.
 */
export function datosCategoria(gastos, categoria, tipo, anclaISO, hoyISO, nombreSub = () => '') {
  const p = datosPeriodo(gastos, tipo, anclaISO, hoyISO);
  const deCat = (g) => (g.categoria || 'Otros') === categoria;
  const propios = p.gastos.filter(deCat);
  const total = propios.reduce((s, g) => s + (Number(g.monto) || 0), 0);
  const consumo = gastosDeConsumo(gastos ?? []).filter(deCat);
  const totalPrevio = _sumaEntre(consumo, p.anterior.desde, p.anterior.hasta);

  /** @type {Map<string, { nombre: string, total: number, cuantos: number }>} */
  const subs = new Map();
  for (const g of propios) {
    const nombre = (g.subcategoriaId && nombreSub(g.subcategoriaId)) || SIN_DETALLE;
    const s = subs.get(nombre) ?? { nombre, total: 0, cuantos: 0 };
    s.total += Number(g.monto) || 0;
    s.cuantos += 1;
    subs.set(nombre, s);
  }
  const listaSubs = [...subs.values()].sort((a, b) => b.total - a.total);
  const pctSubs = repartirPorcentajes(listaSubs.map(s => s.total));

  // Seis meses que terminan en el mes del corte.
  const fin = _fechaLocal(p.corte);
  const meses = [];
  for (let i = 5; i >= 0; i--) {
    const r = rangoPeriodo('mes', _isoLocal(new Date(fin.getFullYear(), fin.getMonth() - i, 1)));
    const hasta = r.hasta > hoyISO ? hoyISO : r.hasta;
    meses.push({ anio: Number(r.desde.slice(0, 4)), mes: Number(r.desde.slice(5, 7)), desde: r.desde, total: _sumaEntre(consumo, r.desde, hasta), enCurso: hoyISO >= r.desde && hoyISO <= r.hasta });
  }
  const inicio = p.primerGasto ? p.primerGasto.slice(0, 7) : null;
  const base = meses.slice(0, 5).filter(x => inicio && x.desde.slice(0, 7) >= inicio);
  const promedioMeses = base.length > 0 ? Math.round(base.reduce((s, x) => s + x.total, 0) / base.length) : 0;

  return {
    ...p,
    categoria,
    total,
    cuantos: propios.length,
    pctDelPeriodo: p.total > 0 ? Math.round((total / p.total) * 100) : 0,
    anterior: { ...p.anterior, total: totalPrevio },
    variacion: variacionContra(total, totalPrevio),
    subcategorias: listaSubs.map((s, i) => ({ ...s, pct: pctSubs[i] })),
    meses,
    promedioMeses,
    mesesPromedio: base.length,
    mayores: [...propios].sort((a, b) => (Number(b.monto) || 0) - (Number(a.monto) || 0)).slice(0, 5),
  };
}

// ── TU MES, EN SENCILLO (NIV.1, ADR 230 D7; ADR 266) ─────────────

/**
 * Lo que el nivel Principiante ve en Análisis, del primer día del mes hasta
 * hoy: cuánto te entró, cuánto salió, cuánto te queda y en qué se fue.
 *
 * - **Te entró** suma los ingresos anotados del mes (`S.ingresosPuntuales`,
 *   que también guarda el crédito de un ingreso fijo). Un ingreso con fecha
 *   futura no cuenta todavía.
 * - **Salió** es la lente del ingreso (ADR 139, `saleDelIngreso`), no la de
 *   consumo (ADR 266 D1): para quien empieza, lo que salió es todo lo que
 *   dejó su bolsillo, también la cuota de una deuda y el pago de un fijo. La
 *   compra con tarjeta de crédito no sale todavía: sale cuando se paga la
 *   tarjeta, y se dice aparte (`conTarjeta`). Lo que pagó una meta o una
 *   reserva tampoco, y también se dice (`conAhorros`, ADR 295 D1). Así
 *   entró - salió = te queda.
 * - **En qué se fue** reparte lo mismo que suma Salió: las barras cuadran
 *   con la cifra de arriba.
 * - `anterior` es lo que salió el mes pasado a la misma altura, para decir
 *   si este mes va más rápido.
 * - `faltaPagar` es lo que aún falta pagar del mes (cuentas fijas y cuotas),
 *   con el mismo motor de "Puedes gastar" en Inicio (ADR 230 D15).
 *
 * @param {Array<object>} gastos
 * @param {Array<{ monto?: unknown, fecha?: unknown }>} ingresosPuntuales
 * @param {string} hoyISO
 * @param {{ compromisos?: Array<object>, tope?: number,
 *   personalizadas?: ReadonlyArray<object>, aprendidos?: Readonly<Record<string, string>> }} [opciones]
 */
export function tuMesEnTresRespuestas(gastos, ingresosPuntuales, hoyISO, opciones = {}) {
  const todos = Array.isArray(gastos) ? gastos : [];
  const rango = rangoPeriodo('mes', hoyISO);
  const corte = hoyISO >= rango.desde && hoyISO <= rango.hasta ? hoyISO : rango.hasta;
  const enMes = (x, desde = rango.desde, hasta = corte) => {
    const f = String(x?.fecha ?? '').slice(0, 10);
    return f >= desde && f <= hasta;
  };

  let entro = 0;
  let cuantosIngresos = 0;
  for (const i of ingresosPuntuales ?? []) {
    const monto = Number(i?.monto) || 0;
    if (!enMes(i) || monto <= 0) continue;
    entro += monto;
    cuantosIngresos += 1;
  }

  const salen = todos.filter(x => saleDelIngreso(x) && (Number(x?.monto) || 0) > 0);
  const delMes = salen.filter(x => enMes(x));
  const salio = delMes.reduce((s, x) => s + (Number(x.monto) || 0), 0);
  const sumaDelMes = (cual) => todos
    .filter(x => cual(x) && enMes(x))
    .reduce((s, x) => s + (Number(x.monto) || 0), 0);
  const conTarjeta = sumaDelMes(x => x?.consumoTC === true);
  const conAhorros = sumaDelMes(saleDeLoAhorrado);
  const previo = periodoAnteriorALaAltura(rango, hoyISO);
  const anterior = _sumaEntre(salen, previo.desde, previo.hasta);

  const ultimoDia = Number(rango.hasta.slice(8, 10));
  const diaDelMes = Number(corte.slice(8, 10));
  const faltaPagar = opciones.compromisos
    ? pagosPendientesDelMes(opciones.compromisos, todos, rango.desde.slice(0, 7), rango.hasta)
      .reduce((s, p) => s + (Number(p.monto) || 0), 0)
    : 0;
  const hormiga = hormigaEnRango(todos, rango.desde, corte, opciones);

  return {
    desde: rango.desde,
    hasta: corte,
    entro,
    cuantosIngresos,
    salio,
    cuantos: delMes.length,
    categorias: categoriasDelPeriodo(delMes),
    quedan: entro - salio,
    conTarjeta,
    conAhorros,
    anterior,
    diaDelMes,
    ultimoDia,
    faltaPagar,
    hormiga: { total: hormiga.total, cuantos: hormiga.cuantos },
    primerGasto: primerGastoDe(todos),
  };
}

/** Desde qué día del mes el ritmo dice algo: antes, un mercado grande lo dispara. */
export const DIA_MINIMO_RITMO = 7;

/** Lo que salió y no se baja de un día para otro: pagos de fijos y de deudas. */
const _NO_RECORTABLES = new Set(['Gastos fijos', 'Deudas']);

/** Cuántos consejos ve la persona: más que eso ya no se lee. */
export const MAXIMO_CONSEJOS = 3;

/**
 * Lo que Finko le dice a quien empieza sobre su mes (ADR 266 D2): hasta tres
 * consejos, primero lo que pide atención y después lo que va bien. Cada uno
 * nombra un hecho de su dinero, en pesos, y qué puede hacer con él; ninguno
 * usa porcentajes ni palabras de finanzas.
 *
 * Tonos: `atencion` (algo que conviene mirar ya), `ojo` (un hábito que se
 * nota) y `bien` (va bien, o un paso siguiente sencillo).
 *
 * @param {ReturnType<typeof tuMesEnTresRespuestas>} d
 * @returns {Array<{ tipo: string, tono: 'atencion'|'ojo'|'bien', monto: number, categoria?: string, monto2?: number }>}
 */
export function consejosDelMes(d) {
  if (!d || (d.cuantos === 0 && d.cuantosIngresos === 0)) return [];
  const lista = [];
  // Lo que se puede bajar: el pago de un fijo o de una deuda no se recorta
  // de un día para otro, así que el consejo nombra lo que sí.
  const mayor = (d.categorias ?? []).find(c => !_NO_RECORTABLES.has(c.categoria)) ?? null;
  const conIngresos = d.entro > 0;

  // 1. Sin ingresos anotados no hay cómo saber si alcanza: eso va primero.
  if (!conIngresos) lista.push({ tipo: 'sin-ingresos', tono: 'ojo', monto: 0 });
  // 2. Salió más de lo que entró.
  if (conIngresos && d.quedan < 0) {
    lista.push({ tipo: 'gasta-mas', tono: 'atencion', monto: -d.quedan, categoria: mayor?.categoria ?? '' });
  }
  // 3. Lo que falta pagar del mes no cabe en lo que queda.
  if (conIngresos && d.quedan >= 0 && d.faltaPagar > d.quedan) {
    lista.push({ tipo: 'no-alcanza', tono: 'atencion', monto: d.faltaPagar, monto2: d.quedan });
  }
  // 4. A este ritmo, el mes cierra con más salida que entrada.
  if (conIngresos && d.quedan >= 0 && d.diaDelMes >= DIA_MINIMO_RITMO && d.diaDelMes < d.ultimoDia) {
    const alCierre = Math.round((d.salio / d.diaDelMes) * d.ultimoDia);
    if (alCierre > d.entro) lista.push({ tipo: 'ritmo', tono: 'atencion', monto: alCierre, monto2: d.entro });
  }
  // Lo que pagó con lo guardado: no está en Salió, y se dice por qué.
  if (d.conAhorros > 0) lista.push({ tipo: 'ahorros', tono: 'bien', monto: d.conAhorros });
  // 5. Va más rápido que el mes pasado a esta misma fecha (10 % de margen).
  if (d.anterior > 0 && d.salio > d.anterior * 1.1) {
    lista.push({ tipo: 'mas-que-antes', tono: 'ojo', monto: d.salio - d.anterior });
  }
  // 6. Las compras pequeñas de gusto que se repiten.
  if (d.hormiga?.cuantos >= 3) {
    lista.push({ tipo: 'hormiga', tono: 'ojo', monto: d.hormiga.total, monto2: d.hormiga.cuantos });
  }
  // 7. Una sola cosa se lleva casi la mitad (con dos categorías o más).
  if (mayor && (d.categorias?.length ?? 0) >= 2 && d.salio > 0 && mayor.total >= d.salio * 0.4) {
    lista.push({ tipo: 'una-cosa', tono: 'ojo', monto: mayor.total, monto2: d.salio, categoria: mayor.categoria });
  }
  // 8. Compras con tarjeta que se pagan después.
  if (d.conTarjeta > 0) lista.push({ tipo: 'tarjeta', tono: 'ojo', monto: d.conTarjeta });

  const atencion = lista.some(c => c.tono === 'atencion');
  // 9. Va bien: le queda algo y nada pide atención.
  if (conIngresos && !atencion && d.quedan > 0) {
    lista.push({ tipo: 'ahorra', tono: 'bien', monto: d.quedan });
  }
  if (lista.length === 0) lista.push({ tipo: 'sigue', tono: 'bien', monto: 0 });
  return lista.slice(0, MAXIMO_CONSEJOS);
}
