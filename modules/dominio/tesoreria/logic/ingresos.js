/**
 * tesoreria/logic/ingresos.js - funciones puras de ingresos (recurrentes y puntuales):
 * validacion, salario minimo, fechas de cobro y prima de servicios.
 *
 * Sub-modulo de tesoreria/logic.js (barrel). Reglas de la capa:
 * - Sin DOM. Sin S directo. Reciben datos, devuelven datos.
 * - Testeable en Node/Vitest sin ningun mock de navegador.
 */

import { FRECUENCIAS, CATEGORIAS_INGRESO, SMMLV, AUXILIO_TRANSPORTE, legalVigente, legalDelAnio, aniosPublicados } from '../../../core/constants.js';
import { FACTOR_MENSUAL_INGRESO } from '../../../infra/financiero.js';
import { fechaLegible } from '../../../infra/utils.js';
import { FRECUENCIAS_DATABLES, ultimoVencimientoHasta } from '../../../infra/vencimientos.js';

// Reexporta la tabla única de infra (ARQ.2 punto 1): antes una copia idéntica
// vivía acá. Importar infra no viola ADN #10 (solo prohíbe dominio → dominio).
// Compartida con logic/distribucion.js.
export const FACTOR_MENSUAL = FACTOR_MENSUAL_INGRESO;

/**
 * PA.1b (ADR 052 D2/D3): lee la marca de crédito automático tal como puede
 * llegar, del `FormData` de un formulario ('on'/ausente) o de un ingreso ya
 * guardado (true/ausente). Mismo contrato que `esDebitoAutomatico` de
 * Compromisos (no se importa de ahí, ADN #10: cada dominio guarda su propia
 * copia de una función de una línea).
 *
 * @param {{ creditoAutomatico?: string|boolean }} datos
 * @returns {boolean}
 */
export function esCreditoAutomatico(datos) {
  return datos?.creditoAutomatico === true || datos?.creditoAutomatico === 'on';
}

// ── PRIMA DE SERVICIOS - recordatorio (G.3.F9) ──────────────────

/**
 * Calcula los días que faltan para la próxima prima de servicios.
 *
 * Fechas de pago en Colombia:
 *   Primer semestre:  30 de junio.
 *   Segundo semestre: 20 de diciembre.
 *
 * @param {Date} [hoy] - Fecha de referencia (default: ahora).
 * @returns {{ dias: number, fecha: string, semestre: 1 | 2 }}
 */
export function diasParaPrimaSemestral(hoy = new Date()) {
  // Normalizar a medianoche local para comparación limpia de fechas.
  const hoyNorm = new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate());
  const anio    = hoyNorm.getFullYear();

  const candidatos = [
    { fecha: new Date(anio,      5, 30), semestre: 1 },  // 30 jun este año
    { fecha: new Date(anio,     11, 20), semestre: 2 },  // 20 dic este año
    { fecha: new Date(anio + 1,  5, 30), semestre: 1 },  // 30 jun próximo año
  ];

  // Tomar el candidato más próximo que no haya pasado aún (>= hoy).
  const proximo = candidatos
    .filter(c => c.fecha >= hoyNorm)
    .sort((a, b) => a.fecha - b.fecha)[0];

  const msPerDay = 1000 * 60 * 60 * 24;
  const dias     = Math.round((proximo.fecha.getTime() - hoyNorm.getTime()) / msPerDay);
  const d        = proximo.fecha;
  const fecha    = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

  return { dias, fecha, semestre: proximo.semestre };
}

// ── PRIMA DE SERVICIOS - distribución (G.3.F8) ──────────────────

// `estimarSalarioMensual` se movió a infra/financiero.js (D.15d): con
// presupuesto y compromisos como consumidores además de tesorería, su hogar
// único sin dueño de dominio es infra. El barrel tesoreria/logic.js la
// re-exporta desde ahí para no romper a los consumidores existentes.

/**
 * Calcula la prima semestral estimada y sugiere su distribución.
 *
 * Fórmula simplificada (semestre completo = 180 dias trabajados):
 *   prima = salario * 180 / 360
 *
 * Distribución sugerida:
 *   50% → fondo de emergencia
 *   30% → pago de deudas activas (solo si tieneDeudas = true)
 *   20% → metas de ahorro (sube a 50% cuando no hay deudas)
 *
 * @param {number} salario       - Ingreso mensual en COP.
 * @param {boolean} tieneDeudas  - true si hay compromisos tipo 'deuda' activos.
 * @returns {{
 *   prima:     number,
 *   fondo:     number,
 *   deudas:    number,
 *   ahorro:    number,
 *   fondoPct:  number,
 *   deudasPct: number,
 *   ahorroPct: number,
 * }}
 */
export function sugerirDistribucionPrima(salario, tieneDeudas) {
  const prima     = Math.round(salario * 180 / 360);
  const fondoPct  = 50;
  const deudasPct = tieneDeudas ? 30 : 0;
  const ahorroPct = 100 - fondoPct - deudasPct;      // 20 con deudas, 50 sin

  return {
    prima,
    fondo:     Math.round(prima * fondoPct  / 100),
    deudas:    Math.round(prima * deudasPct / 100),
    ahorro:    Math.round(prima * ahorroPct / 100),
    fondoPct,
    deudasPct,
    ahorroPct,
  };
}

// ── PRÓXIMO PAGO ─────────────────────────────────────────────────

/**
 * Calcula cuántos días faltan para el próximo cobro de un ingreso recurrente.
 * Solo soporta Mensual y Quincenal: son los únicos con diaPago basado en día del mes.
 * Para Quincenal, los dos días de cobro son `diaPago` y `diaPago + 15`.
 *
 * @param {string}      frecuencia
 * @param {number|null} diaPago    Día del mes (1-31). Para Quincenal: primer día (1-15).
 * @param {Date}        [hoy]      Fecha de referencia (default: hoy).
 * @returns {{ dias: number, fechaISO: string } | null}
 */
export function diasParaProximoPago(frecuencia, diaPago, hoy = new Date()) {
  if (!diaPago || (frecuencia !== 'Mensual' && frecuencia !== 'Quincenal')) return null;

  const hoyNorm = new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate());
  const msDay   = 1000 * 60 * 60 * 24;

  function _fechaEnMes(anio, mes, dia) {
    const ultimo = new Date(anio, mes + 1, 0).getDate();
    return new Date(anio, mes, Math.min(dia, ultimo));
  }

  function _candidatosMes(anio, mes) {
    if (frecuencia === 'Mensual') return [_fechaEnMes(anio, mes, diaPago)];
    return [_fechaEnMes(anio, mes, diaPago), _fechaEnMes(anio, mes, diaPago + 15)];
  }

  const anio    = hoyNorm.getFullYear();
  const mes     = hoyNorm.getMonth();
  const nextMes  = mes === 11 ? 0 : mes + 1;
  const nextAnio = mes === 11 ? anio + 1 : anio;

  const proxima = [
    ..._candidatosMes(anio, mes),
    ..._candidatosMes(nextAnio, nextMes),
  ]
    .filter(f => f >= hoyNorm)
    .sort((a, b) => a - b)[0];

  if (!proxima) return null;

  const dias     = Math.round((proxima.getTime() - hoyNorm.getTime()) / msDay);
  const fechaISO = `${proxima.getFullYear()}-${String(proxima.getMonth() + 1).padStart(2, '0')}-${String(proxima.getDate()).padStart(2, '0')}`;
  return { dias, fechaISO };
}

/** Cada frecuencia dicha como la diría una persona (copia local, ADN 10). */
const _CADA_INGRESO = {
  Diario: 'Cada día', Semanal: 'Cada semana', Quincenal: 'Cada quincena', Mensual: 'Cada mes',
  Bimestral: 'Cada dos meses', Trimestral: 'Cada tres meses', Semestral: 'Cada seis meses', Anual: 'Cada año',
};

/** Uno que no se repite y todavía no llega (ADR 376 D5): tiene fecha, no frecuencia. */
const _deUnaVez = ingreso => ingreso?.frecuencia === 'Única vez' && Boolean(ingreso.fechaInicio);

/**
 * Cuándo llega un ingreso fijo, en una línea (ADR 135 D2): "Cada mes, el día 1
 * · el próximo llega en 18 días". Sin día de pago, solo la frecuencia; sin
 * fecha calculable (frecuencias largas), sin la segunda parte.
 *
 * @param {{frecuencia?: string, diaPago?: number}} ingreso
 * @param {Date} [hoy]
 * @returns {string}
 */
export function cuandoLlegaIngreso(ingreso, hoy = new Date()) {
  const frecuencia = ingreso?.frecuencia ?? '';
  if (_deUnaVez(ingreso)) return `Lo esperas el ${fechaLegible(ingreso.fechaInicio)}`;
  const dia = Number(ingreso?.diaPago) || 0;
  const cada = _CADA_INGRESO[frecuencia] ?? frecuencia;
  const cuando = dia && frecuencia === 'Mensual' ? `${cada}, el día ${dia}`
    : dia && frecuencia === 'Quincenal' ? `${cada}, los días ${dia} y ${dia + 15}`
    : cada;
  const prox = diasParaProximoPago(frecuencia, dia, hoy);
  if (!prox) return cuando;
  const llega = prox.dias === 0 ? 'llega hoy' : prox.dias === 1 ? 'llega mañana' : `llega en ${prox.dias} días`;
  return `${cuando} · el próximo ${llega}`;
}

/**
 * GUI.6 (ADR 219 D8): la frecuencia como la dice la cifra del papel del
 * ingreso fijo ("Recibes $2.500.000 cada mes"): "cada mes", "cada quincena",
 * "una sola vez"; '' sin frecuencia. Pura.
 * @param {string} [frecuencia]
 * @returns {string}
 */
export function cadaIngreso(frecuencia) {
  if (frecuencia === 'Única vez') return 'una sola vez';
  const cada = _CADA_INGRESO[frecuencia];
  return cada ? cada.charAt(0).toLowerCase() + cada.slice(1) : '';
}

/**
 * MCD.1a (ADR 210 D1): la línea corta de la fila de un ingreso en el teléfono:
 * cuándo llega y a qué cuenta ("Llega el 30 · a Bancolombia", "Llega el 15 y
 * el 30"); sin día, la frecuencia ("Cada semana"). La hoja de la fila sigue
 * con `cuandoLlegaIngreso` (cuántos días faltan). Pura.
 *
 * @param {{frecuencia?: string, diaPago?: number}} ingreso
 * @param {string} [cuenta] nombre corto de la cuenta donde llega.
 * @returns {string}
 */
export function lineaLlegaIngreso(ingreso, cuenta = '') {
  const frecuencia = ingreso?.frecuencia ?? '';
  const dia = Number(ingreso?.diaPago) || 0;
  const cuando = _deUnaVez(ingreso) ? `Lo esperas el ${fechaLegible(ingreso.fechaInicio)}`
    : dia && frecuencia === 'Mensual' ? `Llega el ${dia}`
    : dia && frecuencia === 'Quincenal' ? `Llega el ${dia} y el ${dia + 15}`
    : (_CADA_INGRESO[frecuencia] ?? frecuencia);
  const a = String(cuenta ?? '').trim();
  return [cuando, a && `a ${a}`].filter(Boolean).join(' · ');
}

/**
 * Detecta el nudge de próximo ingreso a cobrar.
 * Devuelve el ingreso más próximo con su urgencia y cuántos más llegan esa semana.
 * Devuelve null si no hay ingresos con próximo pago calculable.
 *
 * @param {import('../../../core/state.js').Ingreso[]} ingresos
 * @param {Date} [hoy]
 * @returns {{ principal: {descripcion: string, dias: number, fechaISO: string},
 *             otrosProximos: number } | null}
 */
export function detectarNudgeProximoIngreso(ingresos, hoy = new Date()) {
  if (!Array.isArray(ingresos)) return null;

  const proximos = ingresos
    .filter(i => i.activo !== false && i.diaPago)
    .map(i => {
      const prox = diasParaProximoPago(i.frecuencia, i.diaPago, hoy);
      if (!prox) return null;
      return { descripcion: i.descripcion, ...prox };
    })
    .filter(Boolean)
    .sort((a, b) => a.dias - b.dias);

  if (proximos.length === 0) return null;

  const otrosProximos = proximos.slice(1).filter(p => p.dias <= 7).length;
  return { principal: proximos[0], otrosProximos };
}

// ── DISTRIBUIR AL LLEGAR EL COBRO (ADR 012, MC.4d) ───────────────

/** Formatea un Date a 'YYYY-MM-DD' en hora local. */
export function isoFecha(d) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/**
 * Devuelve la fecha (ISO 'YYYY-MM-DD') del cobro más reciente que ya ocurrió
 * (<= hoy) de un ingreso recurrente, o null si su frecuencia no se puede datar.
 * Es el espejo hacia atrás de `diasParaProximoPago`.
 *
 * Envoltorio delgado de `ultimoVencimientoHasta` (infra/vencimientos.js), donde
 * vive la regla de frecuencias desde MC.13c-3: acá sólo se traduce el `Date`
 * del dominio a la fecha ISO que habla el motor. Mismo patrón que
 * `calcularAhorroPorPeriodo` en Metas y `calcularAporteSugerido` en Apartados.
 *
 * **Recibe el ingreso entero**, no su frecuencia y su día sueltos (cambio de
 * MC.13c-3): las frecuencias largas (Bimestral a Anual) sitúan su ciclo desde
 * `fechaCreacion`, así que sin el objeto no se pueden datar.
 *
 * @param {{frecuencia?:string, diaPago?:number, fechaCreacion?:string}} ingreso
 * @param {Date} [hoy]
 * @returns {string | null}
 */
export function ultimoPagoHasta(ingreso, hoy = new Date()) {
  return ultimoVencimientoHasta(ingreso, isoFecha(hoy));
}

// ── VALIDACIÓN INGRESOS ──────────────────────────────────────────

/**
 * Frecuencias en las que aplica capturar el día del mes en que llega el pago.
 * Excluye Diario, Semanal (día de semana), Variable y Única vez.
 *
 * Reexporta la lista única de infra (MC.13c-3): antes una copia idéntica vivía
 * acá. Pedir el día y poder datar el cobro son la misma pregunta desde los dos
 * lados, y desde MC.13c-3 el motor necesita la lista para decidir qué data.
 */
export const FRECUENCIAS_CON_DIA = FRECUENCIAS_DATABLES;

/**
 * Valida los datos del formulario de ingreso recurrente.
 * Devuelve un array de mensajes de error (vacío = válido).
 *
 * @param {Record<string, string>} datos
 * @returns {string[]}
 */
export function validarIngreso(datos) {
  const errores = [];
  if (!datos.descripcion?.trim()) {
    errores.push('Ponle un nombre para reconocerlo.');
  }
  const monto = Number(datos.monto);
  if (!Number.isFinite(monto) || monto <= 0) {
    errores.push('Escribe cuánto recibes. Por ejemplo: 2.500.000');
  }
  if (!datos.frecuencia || !FRECUENCIAS.includes(datos.frecuencia)) {
    errores.push('Elige cada cuánto lo recibes.');
  }
  if (datos.categoria && !CATEGORIAS_INGRESO.includes(datos.categoria)) {
    errores.push('Elige una categoría de la lista.');
  }
  // diaPago es opcional; si se proporcionó y la frecuencia lo soporta, validar rango.
  if (datos.diaPago !== undefined && datos.diaPago !== '' && FRECUENCIAS_CON_DIA.includes(datos.frecuencia)) {
    const dia    = Number(datos.diaPago);
    const maxDia = datos.frecuencia === 'Quincenal' ? 15 : 31;
    if (!Number.isInteger(dia) || dia < 1 || dia > maxDia) {
      errores.push(datos.frecuencia === 'Quincenal'
        ? 'Elige un día del 1 al 15 para la primera quincena.'
        : 'Elige un día del 1 al 31.');
    }
  }
  // PA.1b (ADR 052 D2): sin cuenta no hay a dónde abonar el crédito automático,
  // y elegirla por el usuario sería inventar dónde le cae su dinero.
  if (esCreditoAutomatico(datos) && !datos.cuentaId?.trim()) {
    errores.push('Elige la cuenta a la que llega el abono automático.');
  }
  return errores;
}

/**
 * Convierte los datos crudos del formulario al shape de S.ingresos[].
 * Asume que los datos ya pasaron `validarIngreso()`.
 *
 * `cuentaId` (v27, MC.13d) solo se incluye si viene con valor: omitirlo cuando
 * está vacío es lo que permite que `editar()` (Object.assign) conserve la
 * cuenta ya guardada, y que un ingreso sin cuenta elegida quede sin el campo en
 * vez de con un `undefined` explícito. Mismo patrón que `costoGMF` en MC.17d.
 *
 * @param {Record<string, string>} datos
 * @returns {Omit<import('../../../core/state.js').Ingreso, 'id' | 'fechaCreacion'>}
 */
export function normalizarIngreso(datos) {
  const diaRaw  = datos.diaPago;
  const diaPago = (diaRaw !== undefined && diaRaw !== '' && FRECUENCIAS_CON_DIA.includes(datos.frecuencia))
    ? Number(diaRaw)
    : null;
  const categoria = datos.categoria && CATEGORIAS_INGRESO.includes(datos.categoria)
    ? datos.categoria
    : null;
  const cuentaId = typeof datos.cuentaId === 'string' ? datos.cuentaId.trim() : '';
  // PA.1b (ADR 052 D2): a diferencia de `cuentaId`, `creditoAutomatico` va
  // siempre explícito (true/false, nunca ausente), mismo criterio que
  // `debitoAutomatico` en Compromisos: `editar()` (Object.assign shallow) debe
  // poder escribir el `false` cuando el usuario apaga el toggle, no dejarlo
  // huérfano con el valor anterior.
  return {
    descripcion: datos.descripcion.trim(),
    monto:       Number(datos.monto),
    frecuencia:  datos.frecuencia,
    categoria,
    activo:      true,
    diaPago,
    creditoAutomatico: esCreditoAutomatico(datos),
    ...(cuentaId ? { cuentaId } : {}),
  };
}

/**
 * IND.1 (ADR 224 D3): el salario mínimo sube cada enero por decreto y nadie
 * debería tener que corregirlo a mano. Si un ingreso "Salario mínimo" todavía
 * tiene el monto que Finko le puso con los valores de un año anterior (con o
 * sin auxilio, para su frecuencia), devuelve el de los valores vigentes en
 * `fecha`. Un monto escrito a mano, uno inactivo o uno ya al día: null.
 *
 * @param {import('../../../core/state.js').Ingreso|null} ingreso
 * @param {Date} [fecha]
 * @returns {{ monto: number, anio: number, conAuxilio: boolean }|null}
 */
export function salarioMinimoAlDia(ingreso, fecha = new Date()) {
  if (ingreso?.categoria !== 'Salario mínimo' || ingreso.activo === false) return null;
  const vigente = legalVigente(fecha);
  const factor = FACTOR_MENSUAL[ingreso.frecuencia || 'Mensual'] ?? 1;
  const monto = Number(ingreso.monto) || 0;
  const porPeriodo = (v, con) => Math.round((v.smmlv + (con ? v.auxilioTransporte : 0)) / factor);
  for (const anio of aniosPublicados()) {
    if (anio >= vigente.anio) continue;
    const valores = legalDelAnio(anio);
    for (const conAuxilio of [true, false]) {
      if (monto !== porPeriodo(valores, conAuxilio)) continue;
      return { monto: porPeriodo(vigente, conAuxilio), anio: vigente.anio, conAuxilio };
    }
  }
  return null;
}

/**
 * Calcula el monto del salario mínimo legal vigente con o sin subsidio de
 * transporte. Pura: lee las constantes legales exportadas.
 *
 * @param {boolean} conSubsidio - true si el usuario recibe auxilio de transporte.
 * @returns {{ smmlv: number, auxilio: number, total: number }}
 */
export function calcularSalarioMinimo(conSubsidio) {
  const auxilio = conSubsidio ? AUXILIO_TRANSPORTE : 0;
  return { smmlv: SMMLV, auxilio, total: SMMLV + auxilio };
}

/**
 * Convierte el salario mínimo (un ancla mensual: SMMLV + auxilio) al monto por
 * período de pago. El campo `monto` de un ingreso guarda el valor por período,
 * no el mensual: por eso Quincenal devuelve la mitad y Semanal una cuarta parte
 * aprox. Divide por FACTOR_MENSUAL para que `monto × factor ≈ ancla mensual`,
 * consistente con estimarSalarioMensual. Frecuencias sin factor reconocido
 * (Bimestral, Anual, etc.) caen al valor mensual completo (factor 1).
 *
 * @param {boolean} conSubsidio - true si recibe auxilio de transporte.
 * @param {string}  frecuencia  - Frecuencia de pago ('Mensual', 'Quincenal', ...).
 * @returns {number} Monto por período en COP (redondeado a peso).
 */
export function montoSalarioMinimoPorPeriodo(conSubsidio, frecuencia) {
  const { total } = calcularSalarioMinimo(conSubsidio);
  const factor = FACTOR_MENSUAL[frecuencia] ?? 1;
  return Math.round(total / factor);
}

// ── VALIDACIÓN INGRESOS PUNTUALES (NAV.A1) ───────────────────────

/**
 * Valida los datos del formulario de ingreso puntual (dinero que entra una
 * sola vez). A diferencia del ingreso recurrente, no tiene frecuencia ni día de
 * pago: es un evento con monto, cuenta destino y fecha. La descripción y la
 * categoría son opcionales.
 *
 * @param {Record<string, string>} datos
 * @returns {string[]} Mensajes de error (vacío = válido).
 */
export function validarIngresoPuntual(datos) {
  const errores = [];
  const monto = Number(datos.monto);
  if (!Number.isFinite(monto) || monto <= 0) {
    errores.push('Escribe cuánto recibiste. Por ejemplo: 150.000');
  }
  if (!datos.cuentaId?.trim()) {
    errores.push('Elige la cuenta donde recibiste el dinero.');
  }
  if (!datos.fecha?.trim() || !/^\d{4}-\d{2}-\d{2}$/.test(datos.fecha)) {
    errores.push('Elige la fecha en que lo recibiste.');
  }
  if (datos.categoria && !CATEGORIAS_INGRESO.includes(datos.categoria)) {
    errores.push('Elige una categoría de la lista.');
  }
  return errores;
}

/** MEJ.2c (ADR 227 D5): cuánto puede variar un ingreso fijo y seguir siendo él. */
export const TOLERANCIA_INGRESO_PARECIDO = 0.15;

/** Frecuencias que se cobran como mucho una vez al mes en la cuenta del mes. */
const _FRECUENCIAS_DE_MES = ['Quincenal', 'Mensual', 'Bimestral', 'Trimestral', 'Semestral', 'Anual'];

/**
 * MEJ.2c (ADR 227 D5): el ingreso fijo que un ingreso de una vez parece
 * repetir. Un fijo es "el mismo" si está activo, aún no se cobró en el mes
 * del puntual (ningún puntual de ese mes lo lleva en `ingresoId`), su tipo
 * no choca con el del puntual y su valor está a un 15 % o menos. De varios,
 * el de valor más cercano. Puro.
 *
 * @param {{ monto?: number, fecha?: string, categoria?: string|null, ingresoId?: string }} puntual
 * @param {Array<{ id?: string, monto?: number, categoria?: string|null, frecuencia?: string, activo?: boolean }>} [ingresos]
 * @param {Array<{ ingresoId?: string, fecha?: string }>} [puntuales]
 * @returns {object|null} el ingreso fijo, o null.
 */
export function ingresoFijoParecido(puntual, ingresos = [], puntuales = []) {
  const monto = Number(puntual?.monto);
  const mes = String(puntual?.fecha ?? '').slice(0, 7);
  if (!(monto > 0) || !/^\d{4}-\d{2}$/.test(mes) || puntual?.ingresoId) return null;
  const cobrados = new Set((puntuales ?? [])
    .filter(p => p?.ingresoId && String(p.fecha ?? '').startsWith(mes))
    .map(p => p.ingresoId));
  let mejor = null;
  let distancia = Infinity;
  for (const ing of ingresos ?? []) {
    if (!ing?.id || ing.activo === false || cobrados.has(ing.id)) continue;
    if (!_FRECUENCIAS_DE_MES.includes(ing.frecuencia)) continue;
    if (puntual.categoria && ing.categoria && puntual.categoria !== ing.categoria) continue;
    const base = Number(ing.monto);
    if (!(base > 0)) continue;
    const d = Math.abs(monto - base) / base;
    if (d <= TOLERANCIA_INGRESO_PARECIDO && d < distancia) { mejor = ing; distancia = d; }
  }
  return mejor;
}

/**
 * Convierte los datos crudos del formulario al shape de S.ingresosPuntuales[].
 * Asume que los datos ya pasaron `validarIngresoPuntual()`. Si la descripción
 * viene vacía, se autogenera desde la categoría (o "Ingreso" como fallback):
 * un ingreso puntual debe poder registrarse en segundos, sin obligar a escribir.
 *
 * @param {Record<string, string>} datos
 * @returns {Omit<import('../../../core/state.js').IngresoPuntual, 'id' | 'fechaCreacion'>}
 */
export function normalizarIngresoPuntual(datos) {
  const categoria = datos.categoria && CATEGORIAS_INGRESO.includes(datos.categoria)
    ? datos.categoria
    : null;
  const descripcion = datos.descripcion?.trim() || categoria || 'Ingreso';
  return {
    descripcion,
    monto:     Number(datos.monto),
    categoria,
    cuentaId:  datos.cuentaId.trim(),
    fecha:     datos.fecha,
  };
}

/**
 * Parte los ingresos puntuales en los del mes en curso y los de meses
 * anteriores (MES.1, ADR 235 D1). "Tu ingreso" en Mis cuentas muestra solo
 * los del mes; los anteriores se consultan en Movimientos. Lo fechado en un
 * mes futuro cuenta como del mes: no es historia y no debe esconderse.
 *
 * Pura: no lee `S` ni el DOM. No reordena.
 *
 * @param {Array<{fecha?: string}>} puntuales
 * @param {Date} [hoy=new Date()]
 * @returns {{ delMes: Array, anteriores: number }}
 */
export function puntualesDelMes(puntuales = [], hoy = new Date()) {
  const mes = `${hoy.getFullYear()}-${String(hoy.getMonth() + 1).padStart(2, '0')}`;
  const delMes = [];
  let anteriores = 0;
  for (const p of Array.isArray(puntuales) ? puntuales : []) {
    if (String(p?.fecha ?? '').slice(0, 7) < mes) anteriores += 1;
    else delMes.push(p);
  }
  return { delMes, anteriores };
}
