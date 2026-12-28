/**
 * infra/vencimientos.js - motor compartido de vencimientos (MC.13a, ADR 041).
 *
 * Mitad A del motor: ocurrencias de una obligación o ingreso según su
 * frecuencia, y la ventana de un cobro. Puro: sin DOM, sin S, sin importar
 * dominios (es infra, la consumen todos; ADN #10 intacto, mismo hogar que
 * `estimarSalarioMensual` en infra/financiero.js).
 *
 * Un "item" es cualquier objeto con la forma relevante de frecuencia:
 * `{ frecuencia, diaPago, fechaCreacion? }`. Compromisos e ingresos la
 * comparten, por eso el motor no distingue dominio.
 *
 * Mitad B (MC.13b): frecuencia real de cobro del usuario y cuánto toca aportar
 * por período. Es la copia única de lo que vivía duplicado en `metas/logic.js`
 * y `apartados/logic.js` (cada uno lo comentaba como "duplicado intencional":
 * ADN #10 les impedía importarse entre sí, pero ambos pueden importar infra).
 *
 * Consumidores: Agenda (`eventosDelMes`/`eventosIngresosDelMes` delegan aquí
 * la regla de frecuencias, ya no la duplican), Metas (`calcularAhorroPorPeriodo`)
 * y Apartados (`calcularAporteSugerido`), que ahora son envoltorios delgados
 * sobre la mitad B. Más adelante: la Distribución v2
 * (`obligacionesYAportesDelCobro`, MC.13c), el fondo de emergencia (AH.5) y los
 * pagos automáticos (PA.1, catch-up de vencidas).
 */

import { fechaLocalISO } from './utils.js';

const _RX_FECHA = /^(\d{4})-(\d{2})-(\d{2})/;

/** Número de días del mes (1-31). month es 0-indexed (0-11). */
function _diasDelMes(year, month) {
  return new Date(year, month + 1, 0).getDate();
}

/** Parsea 'YYYY-MM-DD' a {year, month (0-idx), day}. null si no matchea. */
function _parseFechaISO(s) {
  if (typeof s !== 'string') return null;
  const m = _RX_FECHA.exec(s);
  if (!m) return null;
  return { year: +m[1], month: +m[2] - 1, day: +m[3] };
}

/** Formatea un Date (medianoche local) a 'YYYY-MM-DD'. */
function _iso(d) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/** Suma n días a un Date (n puede ser negativo). JS normaliza el desbordamiento. */
function _addDias(d, n) {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
}

/**
 * Suma n meses a un Date, clampeando el día al último del mes destino
 * (31 ene + 1 mes = 28/29 feb), mismo criterio que `diasParaProximoPago`.
 */
function _addMeses(d, n) {
  const day    = d.getDate();
  const base   = new Date(d.getFullYear(), d.getMonth() + n, 1);
  const ultimo = _diasDelMes(base.getFullYear(), base.getMonth());
  return new Date(base.getFullYear(), base.getMonth(), Math.min(day, ultimo));
}

/**
 * Día local de creación de un item, ya parseado (HF.0e, BUG-025). El sello de
 * `crud.guardar()` es un instante UTC: sus diez primeros caracteres no son el
 * día del usuario (el 31 de julio a las 8:00 p. m. en Colombia es 1 de agosto
 * en UTC). Una fecha de calendario se respeta tal cual; ausente o inválida, null.
 *
 * GAS.12d (ADR 187 D4): la fecha del primer pago (`fechaInicio`), si el
 * gasto fijo la tiene, manda sobre el alta: desde ella hay vencimientos y
 * ella marca el ciclo (el mes de un anual, el día de un semanal).
 */
function _creacionLocal(item) {
  return _parseFechaISO(fechaLocalISO(item.fechaInicio) ?? fechaLocalISO(item.fechaCreacion));
}

/**
 * Para frecuencias periódicas largas (Bimestral, Trimestral, Semestral, Anual)
 * el item aparece sólo en los meses que caen dentro del ciclo desde
 * `fechaCreacion`, leída en hora local. Sin una fecha legible, cae siempre (no
 * perdemos al usuario).
 */
function _caeEnCiclo(item, year, month, periodoMeses) {
  const fc = _creacionLocal(item);
  if (!fc) return true;
  const mesesDesde = (year - fc.year) * 12 + (month - fc.month);
  if (mesesDesde < 0) return false;
  return mesesDesde % periodoMeses === 0;
}

/**
 * Días del mes (1-31) en que un item cae, según su frecuencia. Devuelve
 * siempre días dentro del rango del mes. `[]` si el item no tiene un
 * `diaPago` válido (1-31) o el mes/año son inválidos: el caller no necesita
 * un guard propio.
 *
 * Es la primitiva que centraliza la regla de frecuencias (antes duplicada en
 * `_diasParaCompromiso` de agenda/logic.js). Agenda la consume; su
 * `eventosDelMes` sólo agrega el filtro de dominio (activo) y el mapeo a días.
 *
 * @param {{frecuencia?:string, diaPago?:number, fechaCreacion?:string}} item
 * @param {number} year   Año completo (ej. 2026).
 * @param {number} month  Mes 0-indexed (0=Enero, 11=Diciembre). Match con Date.
 * @returns {number[]} Días del mes, en orden ascendente.
 */
export function ocurrenciasEnMes(item, year, month) {
  const dias = _diasDelCiclo(item, year, month);
  // GAS.12d (ADR 187 D4): con fecha del primer pago, nada cae antes de ella
  // (el Calendario no pinta un pago que todavía no empieza). Sin ella, como
  // siempre: el ciclo no mira el alta.
  const fi = dias.length > 0 ? _parseFechaISO(fechaLocalISO(item.fechaInicio)) : null;
  let out = dias;
  if (fi) {
    const meses = (year - fi.year) * 12 + (month - fi.month);
    if (meses < 0) return [];
    if (meses === 0) out = dias.filter(d => d >= fi.day);
  }
  // ETP.1 (ADR 236 D1): nada cae después del último pago ni dentro de una
  // pausa. Como el primer pago, se filtra acá y todo el motor lo hereda
  // (Calendario, Por pagar, lo vencido, los avisos, la distribución).
  if (out.length === 0) return out;
  const fin = fechaLocalISO(item.fechaFin);
  const pausas = pausasDelFijo(item);
  if (!fin && pausas.length === 0) return out;
  return out.filter(d => !_fueraDeEtapa(_iso(new Date(year, month, d)), fin, pausas));
}

// ── ETAPAS: PAUSAS Y ÚLTIMO PAGO (ETP.1, ADR 236) ────────────────

/** true si la fecha cae después del último pago o dentro de una pausa. */
function _fueraDeEtapa(iso, fin, pausas) {
  if (fin && iso > fin) return true;
  return pausas.some(p => pausaQueCubre(p, iso) !== null);
}

/** La misma fecha `k` años después; el 29 de febrero cae el 28 si no hay. */
function _correrAnios(iso, k) {
  const y = Number(iso.slice(0, 4)) + k;
  const resto = iso.slice(4);
  const bisiesto = (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
  return `${String(y).padStart(4, '0')}${resto === '-02-29' && !bisiesto ? '-02-28' : resto}`;
}

/**
 * La vez `k` de una pausa (ETP.2, ADR 236 D8): la de cada año corre sus dos
 * fechas `k` años; la de una sola vez solo tiene la vez 0.
 * @param {{ desde: string, hasta: string|null, cadaAnio?: boolean }} p
 * @param {number} k
 * @returns {{ desde: string, hasta: string|null }}
 */
export function vezDePausa(p, k) {
  if (!p.cadaAnio || k === 0) return { desde: p.desde, hasta: p.hasta };
  return { desde: _correrAnios(p.desde, k), hasta: _correrAnios(p.hasta, k) };
}

/**
 * La vez de la pausa que cubre `iso`, con su número `k` (ETP.2, ADR 236 D8).
 * Una pausa de cada año dura menos de un año: la cubren la vez de ese año o
 * la del anterior (del 15 de dic al 15 de ene). null si ninguna lo cubre.
 * @param {{ desde: string, hasta: string|null, cadaAnio?: boolean }} p
 * @param {string} iso 'YYYY-MM-DD'
 * @returns {{ desde: string, hasta: string|null, k: number }|null}
 */
export function pausaQueCubre(p, iso) {
  const cubre = v => iso >= v.desde && (!v.hasta || iso <= v.hasta);
  if (!p.cadaAnio) return cubre(p) ? { desde: p.desde, hasta: p.hasta, k: 0 } : null;
  const k0 = Number(iso.slice(0, 4)) - Number(p.desde.slice(0, 4));
  for (const k of [k0, k0 - 1]) {
    if (k < 0) continue;
    const v = vezDePausa(p, k);
    if (cubre(v)) return { ...v, k };
  }
  return null;
}

/**
 * La próxima vez de la pausa que empieza después de `iso` (ETP.2): la de una
 * sola vez, si todavía no empieza; la de cada año, la de este año o la del
 * siguiente.
 * @param {{ desde: string, hasta: string|null, cadaAnio?: boolean }} p
 * @param {string} iso
 * @returns {{ desde: string, hasta: string|null }|null}
 */
export function proximaVezDePausa(p, iso) {
  if (!p.cadaAnio) return p.desde > iso ? { desde: p.desde, hasta: p.hasta } : null;
  const k0 = Math.max(0, Number(iso.slice(0, 4)) - Number(p.desde.slice(0, 4)));
  for (const k of [k0, k0 + 1]) {
    const v = vezDePausa(p, k);
    if (v.desde > iso) return v;
  }
  return null;
}

/** true si una pausa de cada año dura menos de un año (si no, no se repite). */
function _cabeEnUnAnio(desde, hasta) {
  return Boolean(hasta) && hasta < _correrAnios(desde, 1);
}

/**
 * Las pausas de un fijo, legibles y en orden (ETP.1, ADR 236 D1): cada una
 * `{ desde, hasta }` en 'YYYY-MM-DD'; `hasta` null es "hasta que lo
 * reactives". Con `cadaAnio: true` (ETP.2, D8) se repite cada año en las
 * mismas fechas, desde la primera. Lo que no se puede leer se ignora: nunca rompe el calendario.
 *
 * @param {{ pausas?: unknown }} item
 * @returns {Array<{ desde: string, hasta: string|null }>}
 */
export function pausasDelFijo(item) {
  if (!item || !Array.isArray(item.pausas)) return [];
  return item.pausas
    .map((p) => {
      const out = { desde: fechaLocalISO(p?.desde), hasta: p?.hasta ? fechaLocalISO(p.hasta) : null };
      // ETP.2 (ADR 236 D8): se repite cada año solo si tiene fin y dura
      // menos de un año; si no, cuenta como una pausa de una sola vez.
      if (p?.cadaAnio === true && out.desde && _cabeEnUnAnio(out.desde, out.hasta)) out.cadaAnio = true;
      return out;
    })
    .filter(p => p.desde && (p.hasta === null || p.hasta >= p.desde))
    .sort((a, b) => a.desde.localeCompare(b.desde));
}

/**
 * En qué etapa está un fijo hoy (ETP.1, ADR 236 D2): `'terminado'` después
 * de su último pago, `'pausado'` dentro de una pausa (con `hasta`, el último
 * día de la pausa, o null si es hasta reactivarlo) y `'activo'` el resto.
 * `proxima` es la pausa programada más cercana que todavía no empieza.
 *
 * @param {{ fechaFin?: string|null, pausas?: unknown }} item
 * @param {string} hoyISO 'YYYY-MM-DD'
 * @returns {{ estado: 'activo'|'pausado'|'terminado', hasta: string|null, fin: string|null, proxima: { desde: string, hasta: string|null }|null }}
 */
export function etapaDelFijo(item, hoyISO) {
  const fin = item && typeof item === 'object' ? fechaLocalISO(item.fechaFin) : null;
  const pausas = pausasDelFijo(item);
  const hoyCorto = String(hoyISO ?? '').slice(0, 10);
  // ETP.2 (ADR 236 D8): de una pausa de cada año cuenta la vez de hoy o la próxima.
  const proxima = pausas.map(p => proximaVezDePausa(p, hoyCorto))
    .filter(v => v && (!fin || v.desde <= fin))
    .sort((a, b) => a.desde.localeCompare(b.desde))[0] ?? null;
  if (fin && hoyCorto > fin) return { estado: 'terminado', hasta: null, fin, proxima: null };
  const actual = pausas.map(p => pausaQueCubre(p, hoyCorto)).find(Boolean);
  if (actual) return { estado: 'pausado', hasta: actual.hasta, fin, proxima };
  return { estado: 'activo', hasta: null, fin, proxima };
}

/** Los días del ciclo de un item en un mes, sin mirar su primer pago. */
function _diasDelCiclo(item, year, month) {
  if (!item || typeof item !== 'object') return [];
  if (!Number.isInteger(year)) return [];
  if (!Number.isInteger(month) || month < 0 || month > 11) return [];

  const diaPagoRaw = Number(item.diaPago);
  if (!Number.isInteger(diaPagoRaw) || diaPagoRaw < 1 || diaPagoRaw > 31) return [];

  const diasEnMes = _diasDelMes(year, month);
  const diaPago   = Math.min(diaPagoRaw, diasEnMes);

  switch (item.frecuencia) {
    case 'Mensual':
      return [diaPago];

    case 'Quincenal': {
      // Dos cobros al mes. El segundo se clampea al último día cuando no cabe
      // (día 20 + 15 = 35 vale 31): antes se descartaba y el mes entero se
      // quedaba con un solo cobro, que era BUG-017. El clamp es el criterio
      // que `diasParaProximoPago` y `ultimoPagoHasta` ya usaban desde MC.4d.
      // Si el clamp lo hace coincidir con el primero, hay un solo cobro: día
      // 31 no se cobra dos veces el 31.
      // GAS.14b (ADR 189 D2): siempre dos, separados 15 días: el día de pago
      // y el otro (+15 si el día es hasta el 15; -15 si pasa del 15), cada uno
      // ajustado al último día del mes. Antes el 30 daba el 30 y el 31 de
      // enero, el 28 una sola fecha en febrero y el 31 una al mes.
      const a = diaPagoRaw <= 15 ? diaPagoRaw : diaPagoRaw - 15;
      const b = a + 15;
      return [Math.min(a, diasEnMes), Math.min(b, diasEnMes)].filter((d, i, l) => l.indexOf(d) === i);
    }

    case 'Semanal': {
      // GAS.11c (ADR 186 D6): cada 7 días desde el primer pago, cruzando
      // meses. El primer pago es `diaPago` en el mes de creación (el 31 en un
      // mes de 30 es el 30). Antes se repetía `diaPago` dentro de cada mes:
      // con el 15, el 15, 22 y 29, y del 29 al 15 siguiente pasaban 16 días.
      // Sin fecha de creación (los de antes) queda el cálculo de antes.
      const fc = _creacionLocal(item);
      const out = [];
      if (!fc) {
        for (let d = diaPago; d <= diasEnMes; d += 7) out.push(d);
        return out;
      }
      const ancla = Date.UTC(fc.year, fc.month, Math.min(diaPagoRaw, _diasDelMes(fc.year, fc.month))) / 86_400_000;
      const primero = Date.UTC(year, month, 1) / 86_400_000;
      const desfase = (((ancla - primero) % 7) + 7) % 7;
      for (let d = 1 + desfase; d <= diasEnMes; d += 7) out.push(d);
      return out;
    }

    case 'Diario': {
      const out = [];
      for (let d = 1; d <= diasEnMes; d++) out.push(d);
      return out;
    }

    case 'Bimestral':
      return _caeEnCiclo(item, year, month, 2) ? [diaPago] : [];

    case 'Trimestral':
      return _caeEnCiclo(item, year, month, 3) ? [diaPago] : [];

    case 'Semestral':
      return _caeEnCiclo(item, year, month, 6) ? [diaPago] : [];

    case 'Anual':
      return _caeEnCiclo(item, year, month, 12) ? [diaPago] : [];

    case 'Única vez': {
      const fc = _creacionLocal(item);
      if (!fc) return [];
      return (fc.year === year && fc.month === month) ? [diaPago] : [];
    }

    default:
      // Frecuencia desconocida: comportamiento conservador (cae mensual).
      return [diaPago];
  }
}

/**
 * Fechas ISO ('YYYY-MM-DD') en que un item cae dentro del rango
 * `[inicioISO, finISO]` (ambos inclusive), según su frecuencia. Generaliza
 * `ocurrenciasEnMes` de un mes a un rango arbitrario que puede cruzar meses
 * (una quincena del 25 de julio al 9 de agosto). Es la base de la ventana de
 * cobro de la Distribución v2 (MC.13c): "qué obligaciones caen en la ventana
 * de este cobro".
 *
 * @param {{frecuencia?:string, diaPago?:number, fechaCreacion?:string}} item
 * @param {string} inicioISO 'YYYY-MM-DD' (inclusive).
 * @param {string} finISO    'YYYY-MM-DD' (inclusive).
 * @returns {string[]} Fechas ISO en orden ascendente. `[]` si el rango es
 *   inválido (fin antes de inicio, o fechas no parseables).
 */
export function ocurrenciasEnRango(item, inicioISO, finISO) {
  const ini = _parseFechaISO(inicioISO);
  const fin = _parseFechaISO(finISO);
  if (!item || typeof item !== 'object' || !ini || !fin) return [];

  const inicioDate = new Date(ini.year, ini.month, ini.day);
  const finDate    = new Date(fin.year, fin.month, fin.day);
  if (finDate < inicioDate) return [];

  const out = [];
  let y = ini.year;
  let m = ini.month;
  // Recorre mes a mes desde el inicio hasta el mes del fin (inclusive).
  while (y < fin.year || (y === fin.year && m <= fin.month)) {
    for (const d of ocurrenciasEnMes(item, y, m)) {
      const fecha = new Date(y, m, d);
      if (fecha >= inicioDate && fecha <= finDate) out.push(_iso(fecha));
    }
    m += 1;
    if (m > 11) { m = 0; y += 1; }
  }
  return out;
}

/**
 * Desde qué día tiene vencimientos un item (GAS.12a, ADR 187 D1): el día
 * local de su alta, 'YYYY-MM-DD', o null si no hay una fecha legible (no se
 * sabe desde cuándo existe).
 *
 * @param {{fechaCreacion?:string}} item
 * @returns {string|null}
 */
export function inicioDeVencimientos(item) {
  const fc = item && typeof item === 'object' ? _creacionLocal(item) : null;
  if (!fc) return null;
  let inicio = _iso(new Date(fc.year, fc.month, fc.day));
  // GAS.14b (ADR 189 D2): un semanal sin fecha de inicio empieza en su primer
  // pago (el día de pago en el mes del alta), no en días inventados antes.
  if (item.frecuencia === 'Semanal' && !fechaLocalISO(item.fechaInicio)) {
    const dia = Number(item.diaPago);
    if (Number.isInteger(dia) && dia >= 1 && dia <= 31) {
      const ancla = _iso(new Date(fc.year, fc.month, Math.min(dia, _diasDelMes(fc.year, fc.month))));
      if (ancla > inicio) inicio = ancla;
    }
  }
  // GAS.14b: después de cambiar la frecuencia, el calendario nuevo empieza
  // en el reinicio y lo pagado antes queda como historia.
  const reinicio = fechaLocalISO(item.reinicio);
  return reinicio && reinicio > inicio ? reinicio : inicio;
}

/**
 * Los vencimientos de un item en un mes, en fechas ISO, sin los anteriores a
 * su inicio (GAS.12a, ADR 187 D1): lo que de verdad le toca pagar ese mes.
 * Un quincenal trae dos; un anual fuera de su mes, ninguno; lo creado
 * después del mes, ninguno.
 *
 * @param {{frecuencia?:string, diaPago?:number, fechaCreacion?:string}} item
 * @param {string} prefijoMes 'YYYY-MM'
 * @returns {string[]}
 */
export function vencimientosDelMes(item, prefijoMes) {
  const m = /^(\d{4})-(\d{2})$/.exec(prefijoMes ?? '');
  if (!m || !item || typeof item !== 'object') return [];
  const year = +m[1];
  const month = +m[2] - 1;
  if (month < 0 || month > 11) return [];
  const inicio = inicioDeVencimientos(item);
  return ocurrenciasEnMes(item, year, month)
    .map(d => _iso(new Date(year, month, d)))
    .filter(f => !inicio || f >= inicio);
}

// ── COBERTURA: CADA PAGO SALDA UN VENCIMIENTO (GAS.12b, ADR 187 D2) ──

/**
 * La nota de las partes de un pago repartido entre varias cuentas
 * (`aplicarPagosCompromisos`). Antes de MOV.3 esas partes no compartían
 * `operacionId`; la nota y el día las juntan en un solo pago.
 */
export const NOTA_PAGO_REPARTIDO = 'Pago repartido entre varias cuentas';

/** Primer día del mes de una fecha ISO. */
function _inicioDelMes(iso) {
  return `${iso.slice(0, 7)}-01`;
}

/** El día anterior a una fecha ISO (sin validar: la fecha ya viene del motor). */
function _diaAnterior(iso) {
  const p = _parseFechaISO(iso);
  return _iso(new Date(p.year, p.month, p.day - 1));
}

/**
 * Los pagos de un gasto fijo, del más viejo al más nuevo: cada uno con su
 * fecha y cuántos vencimientos cubre (`periodos`, 1 si falta). Las partes de
 * un pago repartido entre cuentas son un pago: comparten `operacionId` o,
 * antes de MOV.3, la nota y el día. Una compra con la tarjeta (`consumoTC`)
 * no es un pago.
 *
 * @param {{id?:string}} item
 * @param {Array<{compromisoId?:string, consumoTC?:boolean, fecha?:string, operacionId?:string, nota?:string, periodos?:number}>} gastos
 * @returns {Array<{ fecha: string, unidades: number }>}
 */
function _pagosDelFijo(item, gastos) {
  const grupos = new Map();
  const reinicio = fechaLocalISO(item?.reinicio);
  (Array.isArray(gastos) ? gastos : []).forEach((g, i) => {
    if (!item?.id || g?.compromisoId !== item.id || g.consumoTC || typeof g.fecha !== 'string') return;
    // GAS.14b (ADR 189 D2): lo pagado antes de un cambio de frecuencia ya
    // saldó el calendario de antes.
    if (reinicio && g.fecha.slice(0, 10) < reinicio) return;
    const fecha = g.fecha.slice(0, 10);
    const clave = g.operacionId ? `op:${g.operacionId}`
      : g.nota === NOTA_PAGO_REPARTIDO ? `rep:${fecha}` : `g:${i}`;
    const unidades = Number.isInteger(g.periodos) && g.periodos > 1 ? g.periodos : 1;
    // MOV.4 (ADR 200 D6): los ids y el monto, para saber qué saldó cada pago.
    const monto = Number(g.monto) || 0;
    const previo = grupos.get(clave);
    if (!previo) grupos.set(clave, { fecha, unidades, ids: g.id ? [g.id] : [], monto });
    else {
      if (fecha < previo.fecha) previo.fecha = fecha;
      previo.unidades = Math.max(previo.unidades, unidades);
      if (g.id) previo.ids.push(g.id);
      previo.monto += monto;
    }
  });
  return [...grupos.values()].sort((a, b) => a.fecha.localeCompare(b.fecha));
}

/**
 * Los vencimientos de un gasto fijo hasta `hastaISO` y cuántos tienen pago
 * (GAS.12b, ADR 187 D2). **Cada pago cubre un vencimiento, del más viejo al
 * más nuevo**: lo cubierto es siempre el principio de la lista, y lo que
 * sobra (`adelantados`) cubre los que vienen después de `hastaISO`.
 *
 * Los vencimientos empiezan en el inicio del fijo (`inicioDeVencimientos`).
 * Un pago hecho ese día o antes cubre primero un vencimiento de su mismo mes
 * anterior al inicio: quien crea el fijo el 18 y anota que ya pagó el del 15
 * no queda debiendo el 15 del mes siguiente. Esos vencimientos de antes del
 * inicio nunca quedan pendientes. Sin fecha de inicio legible, cuenta desde
 * el mes de hoy (`hoyISO`, o el de `hastaISO`): no se sabe desde cuándo existe.
 *
 * @param {{id?:string, frecuencia?:string, diaPago?:number, fechaCreacion?:string}} item
 * @param {Array<object>} gastos
 * @param {string} hastaISO 'YYYY-MM-DD' (inclusive).
 * @param {{ hoyISO?: string }} [opciones]
 * @returns {{ inicio: string, fechas: string[], cubiertas: number, adelantados: number, ultimoPago: string|null }}
 */
export function coberturaDeVencimientos(item, gastos, hastaISO, { hoyISO } = {}) {
  const hasta = String(hastaISO ?? '').slice(0, 10);
  const ref = _parseFechaISO(hoyISO) ? hoyISO : hasta;
  const inicio = inicioDeVencimientos(item) ?? (_parseFechaISO(ref) ? _inicioDelMes(ref) : null);
  const vacio = { inicio, fechas: [], cubiertas: 0, adelantados: 0, ultimoPago: null };
  if (!item || typeof item !== 'object' || !inicio || !_parseFechaISO(hasta)) return vacio;

  const pagos = _pagosDelFijo(item, gastos);
  const ultimoPago = pagos.at(-1)?.fecha ?? null;
  let unidades = pagos.reduce((acc, p) => acc + p.unidades, 0);

  const fechas = ocurrenciasEnRango(item, inicio, hasta);

  // Lo pagado hasta el día del inicio cubre primero el vencimiento de su mes
  // de antes. GAS.14b (ADR 189 D2): uno, el inmediatamente anterior, y solo
  // si el inicio no es él mismo un vencimiento (un semanal creado y pagado el
  // día 28 salda el 28, no un 21 de antes).
  const antes = pagos.filter(p => p.fecha <= inicio);
  if (antes.length > 0 && fechas[0] !== inicio) {
    const previos = Math.min(1, ocurrenciasEnRango(item, _inicioDelMes(antes[0].fecha), _diaAnterior(inicio)).length);
    unidades -= Math.min(previos, antes.reduce((acc, p) => acc + p.unidades, 0));
  }
  const cubiertas = Math.min(unidades, fechas.length);
  return { inicio, fechas, cubiertas, adelantados: unidades - cubiertas, ultimoPago };
}

/**
 * Qué vencimiento saldó cada pago de un fijo o de una deuda (MOV.4, ADR 200
 * D6), con la cuenta de `coberturaDeVencimientos`: cada pago cubre el
 * vencimiento más viejo que sigue sin pago. Es lo que Movimientos necesita
 * para decir si un pago llegó a tiempo, con atraso o fue un abono parcial,
 * sin guardar nada nuevo en el pago.
 *
 * `cuota` es lo que se paga por vencimiento (el monto del fijo, la cuota de
 * la deuda). Un pago por menos es parcial. En un fijo un pago parcial igual
 * salda su vencimiento (así lo cuenta la app, ADR 187 D2); en una deuda
 * (`parcialCubre: false`) es un abono que no salda ninguno.
 *
 * @param {{id?:string, frecuencia?:string, diaPago?:number, fechaCreacion?:string}} item
 * @param {Array<object>} gastos
 * @param {{ cuota?: number, parcialCubre?: boolean }} [opciones]
 * @returns {Map<string, { fecha: string, vence: string|null, parcial: boolean }>}
 *   Por id de gasto: la fecha del pago, el vencimiento que salda (null si
 *   ninguno: un abono parcial o uno adelantado más allá del calendario) y si
 *   fue por menos de la cuota.
 */
export function vencimientoDeCadaPago(item, gastos, { cuota = 0, parcialCubre = true } = {}) {
  const out = new Map();
  const inicio = inicioDeVencimientos(item);
  const pagos = _pagosDelFijo(item, gastos);
  if (!inicio || pagos.length === 0) return out;
  const p = _parseFechaISO(pagos.at(-1).fecha);
  if (!p) return out;
  const tope = _iso(new Date(p.year + 2, p.month, p.day));
  const fechas = ocurrenciasEnRango(item, inicio, tope);
  // Lo pagado hasta el inicio salda primero el vencimiento de su mes de
  // antes, como en `coberturaDeVencimientos` (GAS.14b, ADR 189 D2).
  const cola = [];
  const primero = pagos.find(x => x.fecha <= inicio);
  if (primero && fechas[0] !== inicio) {
    const previo = ocurrenciasEnRango(item, _inicioDelMes(primero.fecha), _diaAnterior(inicio)).at(-1);
    if (previo) cola.push(previo);
  }
  cola.push(...fechas);
  let i = 0;
  for (const pago of pagos) {
    const parcial = cuota > 0 && pago.monto < cuota * pago.unidades;
    let vence = null;
    if (!parcial || parcialCubre) {
      vence = cola[i] ?? null;
      i += pago.unidades;
    }
    for (const id of pago.ids) out.set(id, { fecha: pago.fecha, vence, parcial });
  }
  return out;
}

/**
 * Los vencimientos de un gasto fijo que ya pasaron (hoy incluido) y siguen
 * sin pago, del más viejo al más nuevo (GAS.12b, ADR 187 D2).
 *
 * @param {object} item
 * @param {Array<object>} gastos
 * @param {string} hoyISO
 * @returns {{ pendientes: string[], ultimoPago: string|null }}
 */
export function vencimientosSinPagar(item, gastos, hoyISO) {
  const c = coberturaDeVencimientos(item, gastos, hoyISO);
  return { pendientes: c.fechas.slice(c.cubiertas), ultimoPago: c.ultimoPago };
}

/**
 * El vencimiento que toca de un gasto fijo (GAS.14b, ADR 189 D2): el más
 * antiguo sin pago si hay alguno vencido; si no, el próximo después de lo
 * ya pagado (lo adelantado cuenta). Con la fecha de inicio y el último pago,
 * lo que dice su hoja. null sin fechas legibles.
 *
 * @param {object} item
 * @param {Array<object>} gastos
 * @param {string} hoyISO 'YYYY-MM-DD'
 * @returns {{ fecha: string|null, vencido: boolean, pendientes: number, inicio: string|null, ultimoPago: string|null }}
 */
export function situacionDelFijo(item, gastos, hoyISO) {
  const p = _parseFechaISO(hoyISO);
  if (!p || !item || typeof item !== 'object') return { fecha: null, vencido: false, pendientes: 0, inicio: null, ultimoPago: null };
  const tope = _iso(new Date(p.year + 2, p.month, p.day));
  const c = coberturaDeVencimientos(item, gastos, tope, { hoyISO });
  const hoyCorto = hoyISO.slice(0, 10);
  const fecha = c.fechas[c.cubiertas] ?? null;
  const pendientes = c.fechas.slice(c.cubiertas).filter(f => f <= hoyCorto).length;
  return { fecha, vencido: Boolean(fecha && fecha < hoyCorto), pendientes, inicio: c.inicio, ultimoPago: c.ultimoPago };
}

/**
 * Si un vencimiento de un gasto fijo tiene pago (GAS.12b): el Calendario lo
 * pregunta por día, así una quincena puede estar pagada y la otra no.
 *
 * @param {object} item
 * @param {Array<object>} gastos
 * @param {string} fechaISO 'YYYY-MM-DD' del vencimiento.
 * @returns {boolean}
 */
export function vencimientoCubierto(item, gastos, fechaISO) {
  const c = coberturaDeVencimientos(item, gastos, fechaISO);
  const i = c.fechas.indexOf(String(fechaISO).slice(0, 10));
  return i >= 0 && i < c.cubiertas;
}

/**
 * Los vencimientos de un gasto fijo en un mes que siguen sin pago, sin los
 * posteriores a `hastaISO` (GAS.12b). Lo que el lote y los débitos
 * automáticos ofrecen pagar de ese mes.
 *
 * @param {object} item
 * @param {Array<object>} gastos
 * @param {string} prefijoMes 'YYYY-MM'
 * @param {string} [hastaISO] Por defecto, el último día del mes.
 * @returns {string[]}
 */
export function vencimientosSinPagarDelMes(item, gastos, prefijoMes, hastaISO) {
  const delMes = vencimientosDelMes(item, prefijoMes);
  if (delMes.length === 0) return [];
  const fin = delMes.at(-1);
  const tope = hastaISO && hastaISO < fin ? hastaISO.slice(0, 10) : fin;
  const c = coberturaDeVencimientos(item, gastos, fin);
  const sinPagar = new Set(c.fechas.slice(c.cubiertas));
  return delMes.filter(f => sinPagar.has(f) && f <= tope);
}

/**
 * El estado de un mes de un gasto fijo (GAS.12b, ADR 187 D2): 'completo' si
 * todos sus vencimientos tienen pago. GAS.14b (ADR 189 D2): un mes sin
 * vencimientos no tiene nada que pagar y no queda "pagado" por un pago que
 * cayó en él: un anual con marzo pendiente no se ve pagado en noviembre.
 *
 * @param {object} item
 * @param {Array<object>} gastos
 * @param {string} prefijoMes 'YYYY-MM'
 * @returns {'completo'|'ninguno'}
 */
export function estadoDelFijoEnMes(item, gastos, prefijoMes) {
  const delMes = vencimientosDelMes(item, prefijoMes);
  if (delMes.length === 0) {
    // Sí cuenta como pagado el mes del alta con un vencimiento anterior al
    // inicio (quien registra el 18 lo que pagó el 15, ADR 187 D2) y un fijo
    // sin calendario (sin día de pago): cualquier pago del mes, como antes.
    const [y, m] = String(prefijoMes).split('-').map(Number);
    const tieneCalendario = Number(item?.diaPago) >= 1;
    const crudo = tieneCalendario ? _diasDelCiclo(item, y, m - 1) : [];
    const pagoEnMes = _pagosDelFijo(item, gastos).some(p => p.fecha.startsWith(prefijoMes));
    return pagoEnMes && (!tieneCalendario || crudo.length > 0) ? 'completo' : 'ninguno';
  }
  return vencimientosSinPagarDelMes(item, gastos, prefijoMes).length === 0 ? 'completo' : 'ninguno';
}

/**
 * La cuota que una deuda pide en un mes (ADR 295 D2, BUG-043). Es su
 * `cuotaMensual`, salvo en la tarjeta que ya se pagó ese mes: lo que se compra
 * o se avanza después de cubrir la cuota la sube desde el mes siguiente, no
 * reabre el que ya estaba pagado. Sin un abono que la cubriera, vale la de hoy.
 *
 * @param {object} deuda
 * @param {Array<object>} gastos
 * @param {string} prefijoMes 'YYYY-MM'
 * @returns {number} COP.
 */
export function cuotaDelMes(deuda, gastos, prefijoMes) {
  const cuota = Number(deuda?.cuotaMensual) || 0;
  const subidas = (Array.isArray(deuda?.avances) ? deuda.avances : [])
    .map(a => ({ fecha: String(a?.fecha ?? ''), orden: Infinity, parte: Number(a?.cuota) || 0 }));
  const abonos = [];
  (Array.isArray(gastos) ? gastos : []).forEach((g, orden) => {
    if (!deuda?.id || g?.compromisoId !== deuda.id || typeof g.fecha !== 'string') return;
    const monto = Number(g.monto) || 0;
    // La compra que terminó de pagarse ya salió de la cuota (ADR 247 D1).
    if (g.consumoTC) { if (!g.cuotaTerminada) subidas.push({ fecha: g.fecha, orden, parte: Math.round(monto / (Number(g.cuotas) || 1)) }); }
    else if (prefijoMes && g.fecha.startsWith(prefijoMes)) abonos.push({ fecha: g.fecha, orden, monto });
  });
  if (subidas.length === 0 || !prefijoMes) return cuota;

  // Los dos del mismo día van en el orden en que se anotaron.
  const despues = (x, y) => x.fecha.localeCompare(y.fecha) || x.orden - y.orden;
  let abonado = 0;
  for (const a of abonos.sort(despues)) {
    abonado += a.monto;
    const deEntonces = Math.max(0, cuota - subidas.filter(s => despues(s, a) > 0).reduce((n, s) => n + s.parte, 0));
    if (abonado >= deEntonces) return deEntonces;
  }
  return cuota;
}

/**
 * Ventana de un cobro: desde el día del cobro hasta el día anterior al
 * siguiente cobro de la misma frecuencia. Responde "hasta cuándo tiene que
 * durar este dinero" para la Distribución v2. Cubre todas las frecuencias, y
 * su espejo hacia atrás ("cuál fue ese cobro") es `ultimoVencimientoHasta`.
 *
 * Longitud de la ventana: Diario un día; Semanal siete; Quincenal quince;
 * Mensual el mes calendario (día equivalente del mes siguiente menos uno, así
 * respeta meses de distinta duración). Bimestral/Trimestral/Semestral/Anual
 * usan su número de meses. Cualquier otra (Variable, Única vez, desconocida)
 * cae a un mes, criterio conservador.
 *
 * @param {string} frecuencia
 * @param {string} fechaCobroISO 'YYYY-MM-DD' del cobro.
 * @returns {{ inicioISO:string, finISO:string } | null} null si la fecha no
 *   es parseable.
 */
export function ventanaDelCobro(frecuencia, fechaCobroISO) {
  const p = _parseFechaISO(fechaCobroISO);
  if (!p) return null;

  const inicio = new Date(p.year, p.month, p.day);
  let fin;
  switch (frecuencia) {
    case 'Diario':     fin = inicio;                              break;
    case 'Semanal':    fin = _addDias(inicio, 6);                 break;
    case 'Quincenal':  fin = _addDias(inicio, 14);                break;
    case 'Mensual':    fin = _addDias(_addMeses(inicio, 1), -1);  break;
    case 'Bimestral':  fin = _addDias(_addMeses(inicio, 2), -1);  break;
    case 'Trimestral': fin = _addDias(_addMeses(inicio, 3), -1);  break;
    case 'Semestral':  fin = _addDias(_addMeses(inicio, 6), -1);  break;
    case 'Anual':      fin = _addDias(_addMeses(inicio, 12), -1); break;
    default:           fin = _addDias(_addMeses(inicio, 1), -1);  break;
  }
  return { inicioISO: _iso(inicio), finISO: _iso(fin) };
}

// ── DATAR EL ÚLTIMO VENCIMIENTO (MC.13c-3) ───────────────────────

/**
 * Meses que dura un período de cada frecuencia que se puede **datar por día
 * del mes**, y a la vez la lista de esas frecuencias: si una no está acá, no
 * hay con qué situar su cobro en el calendario (Diario y Semanal caen por día
 * de semana y por eso el formulario no les pide `diaPago`; Variable y Única
 * vez no se repiten).
 */
const _MESES_POR_PERIODO_DATABLE = {
  Quincenal:  1,
  Mensual:    1,
  Bimestral:  2,
  Trimestral: 3,
  Semestral:  6,
  Anual:      12,
};

/**
 * Frecuencias con día del mes. Fuente única: el formulario de ingresos la
 * re-exporta como `FRECUENCIAS_CON_DIA` (tesoreria/logic/ingresos.js) para
 * decidir cuándo pedir el día, que es la misma pregunta desde el otro lado.
 * Si algún día capturar el día y poder datarlo dejan de coincidir, separarlas.
 */
export const FRECUENCIAS_DATABLES = Object.freeze(Object.keys(_MESES_POR_PERIODO_DATABLE));

/**
 * Fecha ISO del último vencimiento de un item que ya ocurrió (<= `hoyISO`), o
 * `null` si su frecuencia no se puede datar. Espejo hacia atrás de
 * `ventanaDelCobro`: esa dice hasta cuándo dura el cobro, esta dice cuál fue.
 *
 * Cubre **todas** las frecuencias con día del mes, no sólo Mensual y Quincenal
 * (MC.13c-3): las largas se apoyan en el ciclo desde `fechaCreacion` que ya
 * aplica `ocurrenciasEnMes`, por eso recibe el item entero y no sólo su
 * frecuencia y su día. Sin `fechaCreacion` el ciclo cae todos los meses, mismo
 * criterio conservador del resto del motor.
 *
 * Su consumidor es el guard de de-duplicación del asistente de distribución
 * (`estadoDistribucion` vía `ultimoPagoHasta`): la fecha que devuelve es la
 * clave con la que se sella `ultimaDistribucionPeriodo`.
 *
 * @param {{frecuencia?:string, diaPago?:number, fechaCreacion?:string}} item
 * @param {string} hoyISO 'YYYY-MM-DD' de referencia (inyectable).
 * @returns {string | null}
 */
export function ultimoVencimientoHasta(item, hoyISO) {
  const hoy = _fechaDesdeISO(hoyISO);
  if (!item || typeof item !== 'object' || !hoy) return null;

  const meses = _MESES_POR_PERIODO_DATABLE[item.frecuencia];
  if (!meses) return null;

  const diaPago = Number(item.diaPago);
  if (!Number.isInteger(diaPago) || diaPago < 1 || diaPago > 31) return null;

  // Un período hacia atrás alcanza para encontrar el cobro anterior: más lejos
  // sería un cobro que el usuario ya dejó pasar, no el último.
  const desde = new Date(hoy.getFullYear(), hoy.getMonth() - meses, 1);

  let ultimo = null;
  let y = desde.getFullYear();
  let m = desde.getMonth();
  while (y < hoy.getFullYear() || (y === hoy.getFullYear() && m <= hoy.getMonth())) {
    for (const d of ocurrenciasEnMes(item, y, m)) {
      const fecha = new Date(y, m, d);
      if (fecha <= hoy && (!ultimo || fecha > ultimo)) ultimo = fecha;
    }
    m += 1;
    if (m > 11) { m = 0; y += 1; }
  }
  return ultimo ? _iso(ultimo) : null;
}

// ── MITAD B: APORTES POR PERÍODO (MC.13b) ────────────────────────

/**
 * Frecuencias con sentido como "cada cuánto aporto", alineadas a la frecuencia
 * con la que el usuario cobra. Subconjunto de FRECUENCIAS (core/constants.js):
 * las más largas (Bimestral en adelante) no son ritmos de aporte, se planifican
 * al mes. Copia única: Metas la re-exporta como FRECUENCIAS_AHORRO y Apartados
 * como FRECUENCIAS_APORTE, que era el mismo array escrito dos veces.
 */
export const FRECUENCIAS_APORTE = ['Diario', 'Semanal', 'Quincenal', 'Mensual'];

/** Mapeo de FRECUENCIAS (core) → FRECUENCIAS_APORTE; las más largas caen a 'Mensual'. */
const _MAPA_FRECUENCIA_A_APORTE = {
  Diario:     'Diario',
  Semanal:    'Semanal',
  Quincenal:  'Quincenal',
  Mensual:    'Mensual',
  Bimestral:  'Mensual',
  Trimestral: 'Mensual',
  Semestral:  'Mensual',
  Anual:      'Mensual',
};

/** Días calendario que dura cada período de aporte (promedio). */
const _DIAS_POR_PERIODO = {
  Diario:    1,
  Semanal:   7,
  Quincenal: 15,
  Mensual:   30,
};

/**
 * Date a medianoche local desde 'YYYY-MM-DD', o null si la fecha no existe.
 * Más estricto que `_parseFechaISO`: rechaza el desbordamiento silencioso de
 * Date ('2026-13-45' no se convierte en una fecha de 2027).
 */
function _fechaDesdeISO(s) {
  const p = _parseFechaISO(s);
  if (!p) return null;
  const d = new Date(p.year, p.month, p.day);
  if (d.getFullYear() !== p.year || d.getMonth() !== p.month || d.getDate() !== p.day) return null;
  return d;
}

/**
 * Días calendario entre dos fechas ISO (negativo si `hastaISO` ya pasó).
 * null si alguna no es una fecha real. Ambas se leen a medianoche local, así
 * que la diferencia es un número entero de días en cualquier zona horaria.
 */
function _diasEntre(desdeISO, hastaISO) {
  const desde = _fechaDesdeISO(desdeISO);
  const hasta = _fechaDesdeISO(hastaISO);
  if (!desde || !hasta) return null;
  return Math.round((hasta - desde) / 86_400_000);
}

/**
 * Normaliza una frecuencia cualquiera a una de FRECUENCIAS_APORTE.
 * Lectura defensiva: lo desconocido cae a 'Mensual'.
 * @param {string} frecuencia
 * @returns {string} Una de FRECUENCIAS_APORTE.
 */
export function normalizarFrecuenciaAporte(frecuencia) {
  return _MAPA_FRECUENCIA_A_APORTE[frecuencia] ?? 'Mensual';
}

/**
 * Días que dura un período de la frecuencia dada (promedio).
 * @param {string} frecuencia - una de FRECUENCIAS_APORTE; otra cae a 'Mensual'.
 * @returns {number}
 */
export function diasPorPeriodo(frecuencia) {
  return _DIAS_POR_PERIODO[frecuencia] ?? _DIAS_POR_PERIODO.Mensual;
}

/**
 * Etiqueta legible del período, para el copy de la UI.
 * @param {string} frecuencia - una de FRECUENCIAS_APORTE.
 * @returns {string} ej. "por quincena", "al mes".
 */
export function etiquetaPeriodo(frecuencia) {
  switch (frecuencia) {
    case 'Diario':    return 'por día';
    case 'Semanal':   return 'por semana';
    case 'Quincenal': return 'por quincena';
    case 'Mensual':   return 'al mes';
    default:          return 'al mes';
  }
}

/** Uno de una sola vez que se espera (ADR 376) no dice cada cuánto cobra. */
const _losQueSeRepiten = ingresos => (ingresos ?? []).filter(i => i.activo !== false && i.frecuencia !== 'Única vez');

/**
 * Frecuencia real con la que cobra el usuario: la más común entre sus ingresos
 * activos, mapeada a una de FRECUENCIAS_APORTE. Sin ingresos activos devuelve
 * 'Mensual' (el supuesto más seguro y el más común en Colombia).
 *
 * `ingresos` se inyecta (no se lee S ni se importa tesorería): infra no conoce
 * dominios. Es la respuesta a "cada cuánto entra dinero", de la que cuelgan la
 * cuota por período de Metas/Apartados/fondo y la ventana de cobro de la
 * Distribución v2.
 *
 * @param {{frecuencia?:string, activo?:boolean}[]} ingresos
 * @returns {string} Una de FRECUENCIAS_APORTE.
 */
export function frecuenciaPrincipalIngresos(ingresos) {
  const activos = _losQueSeRepiten(ingresos);
  if (activos.length === 0) return 'Mensual';

  const conteo = {};
  for (const i of activos) {
    const f = normalizarFrecuenciaAporte(i.frecuencia);
    conteo[f] = (conteo[f] ?? 0) + 1;
  }

  // Más frecuente primero; en empate, la de mayor granularidad (índice menor).
  return Object.entries(conteo)
    .sort((a, b) => b[1] - a[1] || FRECUENCIAS_APORTE.indexOf(a[0]) - FRECUENCIAS_APORTE.indexOf(b[0]))
    .at(0)?.[0] ?? 'Mensual';
}

/**
 * Cuánto recibe el usuario en UN cobro de su frecuencia principal: lo que el
 * asistente de Distribución reparte HOY, no el mensual-equivalente.
 *
 * `Ingreso.monto` ya es el valor por período (una quincena guarda la quincena,
 * no el mes; ver `montoSalarioMinimoPorPeriodo` en tesoreria/logic/ingresos.js),
 * así que basta con sumar el `monto` de los ingresos activos cuya frecuencia
 * coincide con la principal. No usa factor: `estimarSalarioMensual` es quien
 * proyecta a mes (y alimenta el split de porcentajes, que sí razona en cifras
 * mensuales); esto es la otra cara: el dinero real de este cobro.
 *
 * Para un asalariado mensual coincide con `estimarSalarioMensual`; para uno
 * quincenal es una quincena (la mitad); para uno semanal, una semana. Sin
 * ingresos activos devuelve 0.
 *
 * @param {{monto?:number, frecuencia?:string, activo?:boolean}[]} ingresos
 * @returns {number} COP recibidos en el cobro de la frecuencia principal.
 */
export function montoCobroPrincipal(ingresos) {
  const activos = _losQueSeRepiten(ingresos);
  if (activos.length === 0) return 0;

  const principal = frecuenciaPrincipalIngresos(activos);
  return activos
    .filter(i => normalizarFrecuenciaAporte(i.frecuencia) === principal)
    .reduce((acc, i) => acc + (Number(i.monto) || 0), 0);
}

/**
 * Cuánto aportar por período para reunir `faltante` antes de `fechaObjetivoISO`,
 * repartido entre los períodos de la frecuencia con la que el usuario cobra (no
 * entre días sueltos ni entre meses): "aparta $30.000 por quincena".
 *
 * Copia única de lo que calculaban `calcularAhorroPorPeriodo` (Metas) y
 * `calcularAporteSugerido` (Apartados), hoy envoltorios de esta función.
 * En MC.13c la consumen también la cuota del período del asistente de
 * distribución (punto 21 del brief) y el fondo de emergencia (AH.5).
 *
 * Devuelve `null` cuando no hay ritmo que sugerir: ya está cubierto
 * (`faltante` <= 0), no hay plazo, la fecha no es real, o el plazo ya venció.
 *
 * @param {number} faltante         Lo que falta por reunir (COP).
 * @param {string} fechaObjetivoISO 'YYYY-MM-DD' en que se necesita el dinero.
 * @param {string} frecuencia       Frecuencia de cobro; se normaliza a FRECUENCIAS_APORTE.
 * @param {string} hoyISO           'YYYY-MM-DD' de referencia (inyectable: tests deterministas).
 * @returns {{
 *   montoPorPeriodo: number,
 *   numPeriodos: number,
 *   frecuencia: string,
 *   etiqueta: string,
 *   dias: number,
 * } | null}
 */
export function aportePorPeriodo(faltante, fechaObjetivoISO, frecuencia, hoyISO) {
  const monto = Number(faltante);
  if (!Number.isFinite(monto) || monto <= 0) return null;

  const dias = _diasEntre(hoyISO, fechaObjetivoISO);
  if (dias === null || dias <= 0) return null;

  const frec = FRECUENCIAS_APORTE.includes(frecuencia) ? frecuencia : 'Mensual';

  const numPeriodos     = Math.max(1, Math.ceil(dias / diasPorPeriodo(frec)));
  const montoPorPeriodo = Math.ceil(monto / numPeriodos);

  return {
    montoPorPeriodo,
    numPeriodos,
    frecuencia: frec,
    etiqueta: etiquetaPeriodo(frec),
    dias,
  };
}

/**
 * Fechas y monto del plan de aportes hasta la fecha objetivo (MT.6c, ADR 048
 * D3): un registro por cada fecha de ingreso hasta la fecha objetivo, no una
 * cuota teórica suelta. Reutiliza `aportePorPeriodo` para el número de
 * períodos y el criterio de "sin ritmo que sugerir" (mismos `null`).
 *
 * Con un día de pago datable (`diaPago` 1-31), las fechas son las ocurrencias
 * reales del ingreso (`ocurrenciasEnRango`): el plan cae los mismos días en
 * que el usuario efectivamente cobra. Sin día datable (ingreso Diario/Semanal
 * sin día registrado, o ninguno), cae a fechas espaciadas uniformemente desde
 * hoy cada `diasPorPeriodo(frecuencia)` días, mismo número de períodos que ya
 * calculaba `aportePorPeriodo`: sigue habiendo un plan, solo sin fecha exacta
 * de cobro con qué anclarlo.
 *
 * El monto por aporte es `faltante` dividido en partes iguales entre las
 * fechas encontradas (redondeado hacia arriba, mismo criterio de
 * `aportePorPeriodo`): la suma puede exceder el faltante en unos pesos, nunca
 * quedarse corta.
 *
 * @param {object} params
 * @param {number} params.faltante          COP que faltan por reunir.
 * @param {string} params.fechaObjetivoISO  'YYYY-MM-DD' en que se necesita el dinero.
 * @param {string} params.frecuencia        Frecuencia de cobro; se normaliza a FRECUENCIAS_APORTE.
 * @param {number|null} [params.diaPago]    Día del mes (1-31) del ingreso que marca el plan.
 * @param {string} [params.fechaCreacion]   Del ingreso, para frecuencias largas con ciclo.
 * @param {string} params.hoyISO            'YYYY-MM-DD' de referencia (inyectable).
 * @returns {{fecha: string, monto: number}[]} `[]` si no hay ritmo que sugerir.
 */
export function fechasAportePlan({ faltante, fechaObjetivoISO, frecuencia, diaPago = null, fechaCreacion, hoyISO }) {
  const r = aportePorPeriodo(faltante, fechaObjetivoISO, frecuencia, hoyISO);
  if (!r) return [];

  const diaPagoValido = Number.isInteger(diaPago) && diaPago >= 1 && diaPago <= 31;
  let fechas = diaPagoValido
    ? ocurrenciasEnRango({ frecuencia: r.frecuencia, diaPago, fechaCreacion }, hoyISO, fechaObjetivoISO)
    : [];

  if (fechas.length === 0) {
    const hoy = _fechaDesdeISO(hoyISO);
    const paso = diasPorPeriodo(r.frecuencia);
    fechas = Array.from({ length: r.numPeriodos }, (_, i) => _iso(_addDias(hoy, paso * (i + 1))));
  }

  const monto = Math.ceil(Number(faltante) / fechas.length);
  return fechas.map(fecha => ({ fecha, monto }));
}

// ── COMPOSICIÓN: QUÉ TOCA CON ESTE COBRO (MC.13c, ADR 041 D2) ────

/** Día anterior a una fecha ISO. null si no es una fecha real. */
function _ayer(fechaISO) {
  const d = _fechaDesdeISO(fechaISO);
  return d ? _iso(_addDias(d, -1)) : null;
}

/**
 * Retrocede un período completo de la frecuencia dada. Es el espejo de la
 * longitud de ventana de `ventanaDelCobro`: sirve para situar el cobro
 * anterior y, con él, el tramo en que algo pudo vencer sin pagarse.
 */
function _retrocederUnPeriodo(frecuencia, fechaISO) {
  const d = _fechaDesdeISO(fechaISO);
  if (!d) return null;
  switch (frecuencia) {
    case 'Diario':     return _iso(_addDias(d, -1));
    case 'Semanal':    return _iso(_addDias(d, -7));
    case 'Quincenal':  return _iso(_addDias(d, -15));
    case 'Bimestral':  return _iso(_addMeses(d, -2));
    case 'Trimestral': return _iso(_addMeses(d, -3));
    case 'Semestral':  return _iso(_addMeses(d, -6));
    case 'Anual':      return _iso(_addMeses(d, -12));
    default:           return _iso(_addMeses(d, -1)); // Mensual y desconocidas
  }
}

/** true si el compromiso es una deuda (cualquiera de sus dos tipos). */
function _esDeuda(c) {
  return c?.tipo === 'deuda-entidad' || c?.tipo === 'deuda-personal';
}

/**
 * Total pagado de un compromiso dentro de un rango de fechas. Las fechas ISO
 * se comparan como texto: 'YYYY-MM-DD' ordena igual lexicográfica que
 * cronológicamente, así que no hace falta parsear cada gasto. Una compra con
 * la tarjeta (`consumoTC`) lleva su `compromisoId` pero sube la deuda: no es
 * un pago (BUG-037).
 */
function _pagadoEnRango(gastos, compromisoId, inicioISO, finISO) {
  if (!Array.isArray(gastos) || !compromisoId) return 0;
  return gastos
    .filter(g => g?.compromisoId === compromisoId
      && !g.consumoTC
      && typeof g.fecha === 'string'
      && g.fecha >= inicioISO && g.fecha <= finISO)
    .reduce((acc, g) => acc + (Number(g.monto) || 0), 0);
}

/**
 * Obligaciones activas que caen en un rango, con lo que toca pagar de cada una
 * y cuánto lleva pagado.
 *
 * **Una fila por compromiso, no por ocurrencia**: si un fijo Semanal cae tres
 * veces en la ventana, es UNA fila de monto × 3, no tres filas. Un gasto
 * registrado no dice a qué ocurrencia corresponde (`Gasto` sólo tiene
 * `compromisoId`, `fecha` y `monto`), así que atribuir pagos a ocurrencias
 * concretas sería inventar el dato; comparar el total del rango contra lo
 * esperado del rango es la lectura honesta, y es la misma regla que ya usan
 * las deudas ("los abonos del período cubren la cuota").
 */
function _obligacionesEnRango(compromisos, gastos, inicioISO, finISO) {
  if (!Array.isArray(compromisos) || inicioISO > finISO) return [];

  const out = [];
  for (const c of compromisos) {
    if (!c || c.activo === false) continue;

    const esDeuda = _esDeuda(c);
    if (!esDeuda && c.tipo !== 'fijo') continue;

    const saldo = Number(c.saldoTotal) || 0;
    // Deuda saldada: fuera, mismo criterio que rechaza el abono individual.
    if (esDeuda && saldo <= 0) continue;

    const ocurrencias = ocurrenciasEnRango(c, inicioISO, finISO);
    if (ocurrencias.length === 0) continue;

    const unitario = esDeuda ? cuotaDelMes(c, gastos, ocurrencias[0].slice(0, 7)) : (Number(c.monto) || 0);
    if (unitario <= 0) continue;

    // La deuda nunca pide más de lo que se debe (BUG-004): el tope se aplica
    // sobre el total del rango, no sobre cada cuota suelta.
    const bruto = unitario * ocurrencias.length;
    const monto = esDeuda ? Math.min(bruto, saldo) : bruto;

    const montoPagado = _pagadoEnRango(gastos, c.id, inicioISO, finISO);

    out.push({
      id:          c.id,
      nombre:      c.descripcion ?? '',
      categoria:   c.categoria ?? null,
      icono:       c.icono ?? null,
      tipo:        esDeuda ? 'deuda' : 'fijo',
      montoUnitario: unitario,
      ocurrencias,
      monto,
      montoPagado,
      pagado:      montoPagado >= monto,
    });
  }

  // No pagadas primero, de mayor a menor monto: el mismo orden que ya usa la
  // checklist de Necesidades.
  return out.sort((a, b) => (a.pagado !== b.pagado ? (a.pagado ? 1 : -1) : b.monto - a.monto));
}

/** Una fila de aporte sugerido, con la cuota del período ya calculada. */
function _aporteItem(tipo, id, nombre, faltante, fechaObjetivoISO, frecuencia, hoyISO) {
  const r = fechaObjetivoISO
    ? aportePorPeriodo(faltante, fechaObjetivoISO, frecuencia, hoyISO)
    : null;

  return {
    tipo,
    id,
    nombre: nombre ?? '',
    faltante,
    fechaObjetivoISO: fechaObjetivoISO ?? null,
    // Sin plazo no hay ritmo que calcular: el asistente decide qué ofrecer
    // (por eso `sinFecha` viaja aparte de `montoPeriodo === null`, que también
    // ocurre si el plazo ya venció).
    sinFecha:     !fechaObjetivoISO,
    montoPeriodo: r ? r.montoPorPeriodo : null,
    numPeriodos:  r ? r.numPeriodos : null,
  };
}

/**
 * Qué toca hacer con ESTE cobro: la pregunta que el asistente "Distribuir mi
 * ingreso" debe responder, en vez de "cómo reparto todo lo del mes" (ADR 041
 * D2; el asistente actual satura porque muestra el mes completo).
 *
 * Compone las dos mitades del motor sobre los datos que le inyecta el caller
 * (es infra: no lee `S`, no importa dominios, ADN #10 intacto):
 *
 *   - `ventana`:   hasta cuándo tiene que durar este dinero (mitad A).
 *   - `vencidas`:  lo que venció desde el cobro anterior y sigue sin pagarse.
 *   - `enVentana`: lo que vence entre hoy y el próximo cobro.
 *   - `aportes`:   lo que toca apartar, con la cuota del período según la
 *                  frecuencia real del cobro (mitad B, punto 21 del brief).
 *
 * `vencidas` mira un período hacia atrás (desde el cobro anterior hasta ayer):
 * es el tramo que este dinero puede cubrir y que el cobro pasado no cubrió.
 * Separarlas de `enVentana` es lo que permite el copy "esto ya venció" frente
 * a "esto vence antes de tu próximo cobro" (puntos 9-10 del brief).
 *
 * Los dos tramos son disjuntos ([...ayer] y [hoy...]), así que ninguna
 * ocurrencia se cuenta dos veces. Un mismo compromiso sí puede aparecer en
 * ambas listas con ocurrencias distintas, y es lo correcto: el arriendo del
 * día 5 que quedó sin pagar en julio está vencido, y el del 5 de agosto vuelve
 * a caer antes del próximo cobro. Son dos deudas reales, no una repetida.
 *
 * **Todas las frecuencias**, no sólo Mensual: al apoyarse en
 * `ocurrenciasEnRango`, un fijo Quincenal/Semanal/Diario aparece con las veces
 * que realmente cae dentro de la ventana (cierra el hueco de MC.7g).
 *
 * @param {object}   params
 * @param {{frecuencia?:string, fechaISO?:string}} params.cobro El cobro que se está distribuyendo.
 * @param {Array}    [params.compromisos] `S.compromisos` (fijos y deudas).
 * @param {Array}    [params.gastos]      `S.gastos` (para saber qué ya se pagó).
 * @param {Array}    [params.metas]       `S.metas`.
 * @param {Array}    [params.apartados]   `S.apartados`.
 * @param {{activo?:boolean, nombre?:string, faltante:number, fechaObjetivoISO?:string|null}|null} [params.fondo]
 *   El fondo de emergencia **ya normalizado**: su objetivo no es un campo
 *   guardado (se deriva de los gastos mensuales, AH.2), así que el caller
 *   aporta el `faltante` y aquí sólo se le calcula el ritmo.
 * @param {string}   params.hoyISO        'YYYY-MM-DD' de referencia (inyectable).
 * @returns {{
 *   ventana: {inicioISO:string, finISO:string},
 *   vencidas: Array<object>,
 *   enVentana: Array<object>,
 *   aportes: Array<object>,
 * } | null} null si el cobro o `hoyISO` no son datables.
 */
export function obligacionesYAportesDelCobro({
  cobro,
  compromisos = [],
  gastos = [],
  metas = [],
  apartados = [],
  fondo = null,
  hoyISO,
} = {}) {
  const ventana = ventanaDelCobro(cobro?.frecuencia, cobro?.fechaISO);
  if (!ventana || !_fechaDesdeISO(hoyISO)) return null;

  // Lo que vence a partir de hoy: si el asistente se abre días después del
  // cobro, lo que venció entre medias pertenece a `vencidas`, no aquí.
  const inicioEnVentana = hoyISO > ventana.inicioISO ? hoyISO : ventana.inicioISO;

  // Un período hacia atrás desde el cobro, hasta ayer.
  const inicioVencidas = _retrocederUnPeriodo(cobro?.frecuencia, ventana.inicioISO);
  const finVencidas    = _ayer(hoyISO);

  const vencidas = _obligacionesEnRango(compromisos, gastos, inicioVencidas, finVencidas)
    .filter(o => !o.pagado); // lo ya pagado no venció: no se le pide dos veces

  const enVentana = _obligacionesEnRango(compromisos, gastos, inicioEnVentana, ventana.finISO);

  const frecAporte = normalizarFrecuenciaAporte(cobro?.frecuencia);
  const aportes = [];

  if (fondo && fondo.activo !== false) {
    const faltante = Number(fondo.faltante) || 0;
    if (faltante > 0) {
      aportes.push(_aporteItem(
        'fondo', fondo.id ?? 'fondo-emergencia', fondo.nombre ?? 'Fondo de emergencia',
        faltante, fondo.fechaObjetivoISO ?? null, frecAporte, hoyISO,
      ));
    }
  }

  for (const m of Array.isArray(metas) ? metas : []) {
    if (!m || m.completada === true) continue;
    const faltante = Math.max(0, (Number(m.montoObjetivo) || 0) - (Number(m.montoActual) || 0));
    if (faltante <= 0) continue;
    aportes.push(_aporteItem('meta', m.id, m.nombre, faltante, m.fechaLimite ?? null, frecAporte, hoyISO));
  }

  for (const a of Array.isArray(apartados) ? apartados : []) {
    if (!a || a.completado === true) continue;
    const faltante = Math.max(0, (Number(a.montoObjetivo) || 0) - (Number(a.montoActual) || 0));
    if (faltante <= 0) continue;
    // La cuota se calcula con la frecuencia del COBRO, no con la
    // `frecuenciaAporte` propia del apartado: el asistente responde "de ESTE
    // dinero, cuánto va acá" (punto 21). La preferencia del apartado sigue
    // mandando en su propia sección.
    aportes.push(_aporteItem('apartado', a.id, a.nombre, faltante, a.fechaObjetivo ?? null, frecAporte, hoyISO));
  }

  return { ventana, vencidas, enVentana, aportes };
}
