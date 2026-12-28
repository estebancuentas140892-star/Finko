/**
 * tesoreria/logic.js - barrel de re-exports de la capa de logica pura.
 *
 * La logica del dominio esta dividida en 3 sub-modulos bajo `logic/`. Este
 * archivo solo re-exporta las funciones publicas, manteniendo la API estable
 * para view.js, acciones/, index.js y los tests.
 *
 * Sub-modulos:
 *   - logic/cuentas.js         -> cuentas, cuota de manejo, GMF (4x1000)
 *   - logic/ingresos.js        -> ingresos recurrentes y puntuales, salario minimo,
 *                                 fechas de cobro, prima de servicios
 *   - logic/distribucion.js    -> asistente "Distribuir mi ingreso" completo
 *   - logic/transferencias.js  -> transferencias entre cuentas propias (MC.17)
 *
 * Regla: los sub-modulos siguen siendo puros (sin DOM, sin S directo),
 * testeables en Node/Vitest sin mocks de navegador.
 */

export {
  cuentasActivas,
  cuentasArchivadas,
  unidosACuenta,
  calcularTotalCuentas,
  repartoBancosEfectivo,
  tarjetasCredito,
  pagoDeTarjeta,
  composicionCuentas,
  resumenCuentas,
  validarCuenta,
  parseCuotaManejo,
  parseDatosTransferencia,
  pareceTarjeta,
  limpiarLlave,
  erroresTransferencia,
  textoLlave,
  normalizarCuenta,
  compromisoDesdeCuotaManejo,
  compromisoCuotaManejoDeCuenta,
  calcularCostoGMF,
  cuentasConGastoGMF,
  detectarNudgeGMF,
} from './logic/cuentas.js';

// estimarSalarioMensual vive en infra/financiero.js (D.15d, hogar único sin
// dueño de dominio). Se re-exporta aquí para no romper a los consumidores que
// la importan del barrel (tests, presupuesto vía este barrel históricamente).
export { estimarSalarioMensual } from '../../infra/financiero.js';

export {
  diasParaPrimaSemestral,
  sugerirDistribucionPrima,
  diasParaProximoPago,
  detectarNudgeProximoIngreso,
  ultimoPagoHasta,
  FRECUENCIAS_CON_DIA,
  validarIngreso,
  normalizarIngreso,
  calcularSalarioMinimo,
  montoSalarioMinimoPorPeriodo,
  salarioMinimoAlDia,
  validarIngresoPuntual,
  normalizarIngresoPuntual,
  puntualesDelMes,
} from './logic/ingresos.js';

export {
  calcularGastosFijosMensuales,
  calcularFijosNoEsencialesMensuales,
  construirDesgloseNecesidades,
  pagosDeNecesidadPorMes,
  estadoDistribucion,
  PRESETS_DISTRIBUCION,
  esDistribucionPersonalizadaValida,
  calcularAporteMensualObjetivos,
  construirDesgloseAhorroPorObjetivo,
  presupuestosSobreRemanente,
  calcularGastoVariablePromedio,
  construirContextoDistribucion,
  sugerirDistribucionIngreso,
  resumirPlanDistribucion,
  cuentaDeCadaNecesidad,
  planComplementoDeficit,
  topeAbonoExtraDeuda,
  construirPlanInversiones,
  construirFilasTransferenciaCuentas,
  cuentaIngresoPrincipal,
  montoYaAcreditadoDelCobro,
  cobrosQueAcreditaLaDistribucion,
  acumularCobrosDistribuidos,
  claveOcurrencia,
  ocurrenciasPorDistribuir,
  resolverCobroDistribuido,
  registrosDelCobroDistribuido,
  transferenciasDeLaDistribucion,
} from './logic/distribucion.js';

export {
  validarTransferencia,
  saldoSuficiente,
  costoGMFRetiro,
  origenSujetoAGMF,
  normalizarTransferencia,
  calcularTransferencia,
  notaTransferencia,
  NOTA_TRANSFERENCIA,
  NOTA_TRANSFERENCIA_DIAN,
} from './logic/transferencias.js';
