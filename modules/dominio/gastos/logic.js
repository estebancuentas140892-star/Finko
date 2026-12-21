/**
 * gastos/logic.js - funciones puras del dominio de gastos.
 * Sin DOM. Sin S directo. Testeable en Node/Vitest sin mocks de navegador.
 */

import { CATEGORIAS_GASTO_USUARIO, SUBCATEGORIAS_GASTO, TARJETA_PREFIJO, iconoDeCategoriaGasto } from '../../core/constants.js';
import { hijoPorId } from '../../infra/taxonomia.js';
import { f } from '../../infra/utils.js';
import { desdeMiles } from '../../infra/miles.js';
import { UMBRAL_GASTO_HORMIGA, gastosHormiga, caracterDeGasto } from '../../infra/hormiga.js';

// ── FILTROS Y AGRUPACIÓN ─────────────────────────────────────────

/**
 * Filtra un array de gastos por categoría exacta.
 * Si `categoria` es null, vacío o indefinido devuelve todos (sin filtrar).
 *
 * @param {import('../../core/state.js').Gasto[]} gastos
 * @param {string|null|undefined} categoria
 * @returns {import('../../core/state.js').Gasto[]}
 */
export function filtrarGastos(gastos, categoria) {
  if (!categoria) return gastos;
  return gastos.filter(g => (g.categoria ?? 'Otros') === categoria);
}

/**
 * Las categorías internas (TX.8b): el pago de un fijo y el abono a una deuda
 * se guardan como gasto, pero no son "día a día". La tarjeta de Día a día y
 * la hoja de meses los dejan fuera.
 */
export const CATEGORIAS_INTERNAS_GASTO = new Set(['Deudas', 'Gastos fijos']);

/**
 * GAS.9b (ADR 183 D2): si un gasto es del día a día. No lo son las
 * categorías internas ni ningún pago de un fijo o de una deuda (lleva
 * `compromisoId`), aunque su categoría se haya cambiado a mano. Una compra
 * con la tarjeta (`consumoTC`) también lleva `compromisoId` y sí lo es: es
 * el gasto; su pago es otro registro.
 *
 * @param {{ categoria?: string, compromisoId?: string|null, consumoTC?: boolean }} g
 * @returns {boolean}
 */
export function esDelDiaADia(g) {
  if (CATEGORIAS_INTERNAS_GASTO.has(g?.categoria)) return false;
  return !(g?.compromisoId && !g.consumoTC);
}

/**
 * GAS.7b (ADR 179 D2): lo gastado en el día a día cada mes de `anio`, sin las
 * categorías internas: la cifra de la tarjeta de Día a día, mes por mes, para
 * la hoja "Elige el mes". Índice 0 = enero.
 *
 * @param {import('../../core/state.js').Gasto[]} gastos
 * @param {number} anio
 * @returns {number[]} 12 totales.
 */
export function totalesDiaADiaDelAnio(gastos, anio) {
  const totales = Array(12).fill(0);
  const prefijo = `${anio}-`;
  for (const g of gastos ?? []) {
    if (typeof g.fecha !== 'string' || !g.fecha.startsWith(prefijo)) continue;
    if (!esDelDiaADia(g)) continue;
    const m = Number(g.fecha.slice(5, 7)) - 1;
    if (m >= 0 && m < 12) totales[m] += Number(g.monto) || 0;
  }
  return totales;
}

/**
 * Filtra gastos que pertenecen al año y mes indicados.
 * @param {import('../../core/state.js').Gasto[]} gastos
 * @param {number} anio - ej. 2026
 * @param {number} mes  - 1-12
 */
export function gastosMes(gastos, anio, mes) {
  const prefijo = `${anio}-${String(mes).padStart(2, '0')}`;
  return gastos.filter(g => g.fecha?.startsWith(prefijo));
}

/**
 * Ordena gastos para mostrar primero los más recientes: por fecha descendente
 * y, a igualdad de fecha, el último registrado primero. El desempate sale del
 * orden de inserción inverso: `guardar` hace `push` (último al final) y `genId`
 * es aleatorio (no ordenable por tiempo), así que la posición en el array es la
 * única señal de "cuál se registró después". No muta el array recibido.
 *
 * @param {import('../../core/state.js').Gasto[]} gastos
 * @returns {import('../../core/state.js').Gasto[]}
 */
export function ordenarRecientesPrimero(gastos) {
  // reverse() deja el último registrado primero; el sort estable (ES2019)
  // conserva ese orden dentro de los gastos con la misma fecha.
  return [...gastos]
    .reverse()
    .sort((a, b) => (b.fecha ?? '').localeCompare(a.fecha ?? ''));
}

/**
 * Agrupa gastos por fecha exacta conservando el orden recibido (GAS.1b,
 * ADR 039 D3). El caller entrega los gastos ya ordenados
 * (`ordenarRecientesPrimero`), así que los grupos salen del más reciente al
 * más antiguo y los ítems conservan su orden dentro de cada día. El total
 * por grupo alimenta el encabezado del día en la lista.
 *
 * @param {import('../../core/state.js').Gasto[]} gastos
 * @returns {Array<{ fecha: string, items: import('../../core/state.js').Gasto[], total: number }>}
 */
export function agruparPorDia(gastos) {
  const grupos = [];
  const porFecha = new Map();
  for (const g of gastos) {
    const fecha = g.fecha ?? '';
    let grupo = porFecha.get(fecha);
    if (!grupo) {
      grupo = { fecha, items: [], total: 0 };
      porFecha.set(fecha, grupo);
      grupos.push(grupo);
    }
    grupo.items.push(g);
    grupo.total += g.monto ?? 0;
  }
  return grupos;
}

/**
 * Suma los montos de un array de gastos.
 * @param {import('../../core/state.js').Gasto[]} gastos
 * @returns {number} Total en COP.
 */
export function totalGastos(gastos) {
  return gastos.reduce((acc, g) => acc + (g.monto ?? 0), 0);
}

/**
 * Total de gastos del mes/año indicados.
 * @param {import('../../core/state.js').Gasto[]} gastos
 * @param {number} anio
 * @param {number} mes
 */
export function totalGastosMes(gastos, anio, mes) {
  return totalGastos(gastosMes(gastos, anio, mes));
}

/**
 * Agrupa gastos por categoría y devuelve un mapa { categoria → totalCOP }.
 * @param {import('../../core/state.js').Gasto[]} gastos
 * @returns {Record<string, number>}
 */
export function gastosPorCategoria(gastos) {
  return gastos.reduce((acc, g) => {
    const cat = g.categoria ?? 'Otros';
    acc[cat] = (acc[cat] ?? 0) + (g.monto ?? 0);
    return acc;
  }, {});
}

/**
 * Variación del gasto de un mes contra el anterior, para el chip del hero
 * (GAS.1a, ADR 039 D2). Aquí solo se calculan dirección y magnitud; el
 * criterio de color es del caller (IV.3/ADR 038 D4: verde solo al bajar,
 * neutro al subir, nunca alarmante).
 *
 * Devuelve null cuando no hay base de comparación (mes anterior sin gasto):
 * un porcentaje contra cero no significa nada (mismo criterio que la
 * tendencia de Análisis). Una diferencia que redondea a 0% se reporta como
 * 'igual' (decir "0% menos" confunde).
 *
 * @param {number} totalActual   total del mes visible.
 * @param {number} totalAnterior total del mes anterior.
 * @returns {{ direccion: 'menos'|'mas'|'igual', pct: number }|null}
 */
export function variacionMensualGasto(totalActual, totalAnterior) {
  const actual   = Number(totalActual)   || 0;
  const anterior = Number(totalAnterior) || 0;
  if (anterior <= 0) return null;

  const pct = Math.round((Math.abs(actual - anterior) / anterior) * 100);
  if (pct === 0) return { direccion: 'igual', pct: 0 };
  return { direccion: actual < anterior ? 'menos' : 'mas', pct };
}

// ── DETECTOR DE HORMIGAS ─────────────────────────────────────────

/**
 * Identifica categorías con muchos gastos hormiga que suman un monto significativo.
 * "Gasto hormiga" es el de `infra/hormiga.js` (ADR 147 D6, SUS.2b): lo
 * pequeño (≤ umbralMonto) que es un gusto, o que "depende" y se repite.
 * Las categorías cuya suma supera umbralTotal en el período son alerta.
 *
 * @param {import('../../core/state.js').Gasto[]} gastos - ya filtrados por período.
 * @param {number} [umbralMonto=UMBRAL_GASTO_HORMIGA] - tope de una compra pequeña (infra/hormiga.js).
 * @param {number} [umbralTotal=100_000] - suma mínima para que la categoría sea alerta.
 * @param {{ historial?: import('../../core/state.js').Gasto[], personalizadas?: ReadonlyArray<{ nombre: string, caracter?: string|null }>, aprendidos?: Readonly<Record<string, string>> }} [opciones]
 *   `historial`: la lista completa de donde salió `gastos` (la repetición se
 *   mira sobre ella); sin él, solo sobre el período.
 * @returns {Array<{categoria:string, total:number, cantidad:number, promedio:number}>}
 */
export function detectarHormigas(gastos, umbralMonto = UMBRAL_GASTO_HORMIGA, umbralTotal = 100_000, { historial, personalizadas = [], aprendidos } = {}) {
  const hormiga = gastosHormiga(historial ?? gastos, { tope: umbralMonto, personalizadas, aprendidos });
  const hormiguitas = gastos.filter(g => hormiga.has(g));

  const porCategoria = gastosPorCategoria(hormiguitas);

  return Object.entries(porCategoria)
    .filter(([, total]) => total >= umbralTotal)
    .map(([categoria, total]) => {
      const transacciones = hormiguitas.filter(g => (g.categoria ?? 'Otros') === categoria);
      return {
        categoria,
        total,
        cantidad: transacciones.length,
        promedio: Math.round(total / transacciones.length),
      };
    })
    .sort((a, b) => b.total - a.total);
}

// ── GASTOS FRECUENTES (TX.12) ────────────────────────────────────

const _RX_FECHA_GASTO = /^(\d{4})-(\d{2})-(\d{2})/;

/** ms UTC de medianoche para una fecha 'YYYY-MM-DD', o null si no parsea. */
function _msFechaGasto(iso) {
  const m = _RX_FECHA_GASTO.exec(iso ?? '');
  if (!m) return null;
  return Date.UTC(+m[1], +m[2] - 1, +m[3]);
}

/** Normaliza texto para comparar sin distinguir mayúsculas ni tildes (mismo criterio que `validarCategoriaPersonalizada`). */
function _normalizarTexto(s) {
  return (s ?? '').trim().toLocaleLowerCase('es').normalize('NFD').replace(/\p{Diacritic}/gu, '');
}

/**
 * Deriva "gastos frecuentes" del propio historial (TX.12, patrón P2 de la
 * auditoría de UX/producto): el gasto cotidiano (almuerzo, café, Uber) es el
 * registro más repetido de la app y hoy se teclea entero cada vez. Esta
 * función agrupa `gastos` por categoría + monto redondeado a la unidad de
 * $1.000 (el mismo `step` del campo monto: absorbe variaciones menores sin
 * fusionar montos genuinamente distintos) + descripción normalizada (sin
 * tildes/mayúsculas), y devuelve los grupos que se repiten al menos
 * `minRepeticiones` veces dentro de los últimos `diasVentana` días.
 *
 * Sin dato nuevo ni schema (mismo patrón que AP.5a/AH.5a: puro reuso de lo ya
 * registrado). El caller decide qué prellenar con el resultado; esta función
 * solo identifica el patrón.
 *
 * **Excluye gastos con `compromisoId`**: son pagos de un fijo del Calendario o
 * abonos a una deuda (categorías internas 'Gastos fijos'/'Deudas', TX.8b),
 * generados y repetidos por su propio dominio dueño (Agenda/Compromisos);
 * ofrecerlos como "gasto frecuente" invitaría a duplicar un pago que ya tiene
 * su mecanismo de repetición.
 *
 * @param {import('../../core/state.js').Gasto[]} gastos
 * @param {string} hoyISO 'YYYY-MM-DD'
 * @param {{diasVentana?:number, minRepeticiones?:number, maxResultados?:number}} [opciones]
 * @returns {Array<{
 *   categoria: string, monto: number, descripcion: string,
 *   cuentaId: string|null, veces: number, ultimaFecha: string,
 * }>} Ordenados por más repetido primero (empate: más reciente primero).
 */
export function gastosFrecuentes(gastos, hoyISO, opciones = {}) {
  if (!Array.isArray(gastos) || typeof hoyISO !== 'string') return [];

  const hoyMs = _msFechaGasto(hoyISO);
  if (hoyMs === null) return [];

  const cfg = typeof opciones === 'object' && opciones ? opciones : {};
  const diasVentana = Number.isFinite(+cfg.diasVentana) && +cfg.diasVentana > 0
    ? Math.floor(+cfg.diasVentana) : 60;
  const minRepeticiones = Number.isFinite(+cfg.minRepeticiones) && +cfg.minRepeticiones >= 2
    ? Math.floor(+cfg.minRepeticiones) : 3;
  const maxResultados = Number.isFinite(+cfg.maxResultados) && +cfg.maxResultados > 0
    ? Math.floor(+cfg.maxResultados) : 4;

  const desdeMs = hoyMs - diasVentana * 86_400_000;

  /** @type {Map<string, {categoria:string, monto:number, descripcion:string, cuentaId:string|null, veces:number, ultimaFecha:string}>} */
  const grupos = new Map();

  for (const g of gastos) {
    if (!g || typeof g !== 'object') continue;
    if (g.compromisoId) continue; // pago de fijo/abono: lo repite su propio dominio

    const monto = Number(g.monto);
    if (!Number.isFinite(monto) || monto <= 0) continue;
    if (!g.categoria) continue;

    const gMs = _msFechaGasto(g.fecha);
    if (gMs === null || gMs < desdeMs || gMs > hoyMs) continue;

    const montoRedondeado = Math.round(monto / 1000) * 1000;
    const descNorm = _normalizarTexto(g.descripcion);
    const key = `${g.categoria}|||${montoRedondeado}|||${descNorm}`;

    let grupo = grupos.get(key);
    if (!grupo) {
      grupo = {
        categoria:   g.categoria,
        monto:       monto,
        descripcion: g.descripcion?.trim() || '',
        cuentaId:    g.cuentaId ?? null,
        veces:       0,
        ultimaFecha: g.fecha,
      };
      grupos.set(key, grupo);
    }
    grupo.veces += 1;
    // Conserva el monto real (TX.12b), la cuenta y la fecha del registro MÁS
    // reciente del grupo: montoRedondeado sigue siendo la clave de
    // agrupación, pero el chip ofrece lo que de verdad se pagó la última vez,
    // no el ancla de $1.000 que solo sirve para reconocer el patrón.
    if (g.fecha >= grupo.ultimaFecha) {
      grupo.ultimaFecha = g.fecha;
      grupo.cuentaId    = g.cuentaId ?? null;
      grupo.monto       = monto;
    }
  }

  return [...grupos.values()]
    .filter(gr => gr.veces >= minRepeticiones)
    .sort((a, b) => b.veces - a.veces || b.ultimaFecha.localeCompare(a.ultimaFecha))
    .slice(0, maxResultados);
}

/**
 * REC.2: el concepto de un gasto para reconocer el mismo pago: la
 * descripción (la del extracto, o la de antes de TX.9a) o la nota, sin
 * mayúsculas, tildes, números ni signos ("COMPRA NETFLIX.COM 4521" y
 * "compra netflix com" son lo mismo). Vacío si no tiene.
 * @param {{ descripcion?: string, nota?: string }} g
 * @returns {{ clave: string, texto: string }}
 */
function _conceptoDe(g) {
  const texto = (g?.descripcion?.trim() || g?.nota?.trim() || g?.compra?.negocio?.trim() || '');
  const clave = _normalizarTexto(texto).replace(/[^\p{L}]+/gu, ' ').trim();
  return { clave, texto: clave ? texto : '' };
}

/** Las palabras de 4 letras o más de un concepto, para cruzarlo con el nombre de un fijo. */
function _palabras(clave) {
  return clave.split(' ').filter(p => p.length >= 4);
}

/**
 * REC.2: ¿ese grupo ya es un gasto fijo activo? Con concepto, un fijo de la
 * misma frecuencia cuyo nombre comparte una palabra con él; sin concepto, un
 * fijo de la misma frecuencia y valor (5 % arriba o abajo).
 */
function _yaEsFijo(fijos, { concepto, monto, frecuencia }) {
  return fijos.some(c => {
    if (c?.tipo !== 'fijo' || c.activo === false || c.frecuencia !== frecuencia) return false;
    if (concepto) {
      const nombre = new Set(_palabras(_conceptoDe({ descripcion: c.descripcion }).clave));
      return _palabras(concepto).some(p => nombre.has(p));
    }
    const m = Number(c.monto);
    return m > 0 && Math.abs(m - monto) <= monto * 0.05;
  });
}

/**
 * REC.1 y REC.2: los gastos del día a día que se repiten cada quincena o
 * cada mes, para sugerir pasarlos a los gastos fijos. Sin API externa: todo
 * se calcula en el teléfono.
 *
 * Un grupo es la misma categoría (y subcategoría) con montos a un 5 % del
 * más reciente. REC.2 agrega el concepto (`_conceptoDe`): dos conceptos
 * distintos nunca se juntan (Netflix y Disney+ del mismo valor son dos
 * grupos), y con el mismo concepto el valor puede variar hasta un 20 % si el
 * pago es mensual (luz, agua, el celular con recargos). Un gasto sin
 * concepto se junta con el grupo por el valor, como en REC.1.
 *
 * Hace falta que se repita 3 veces o más en los últimos `diasVentana` días,
 * que cada espacio entre dos pagos sea de 12 a 18 días (quincenal) o de 26 a
 * 35 (mensual), siempre el mismo, y que el último no se haya atrasado más de
 * medio período (sigue vivo). Un gasto ocasional parecido rompe la cadencia y
 * no dispara la sugerencia.
 *
 * No cuentan los pagos de un fijo o una deuda (`compromisoId`), las compras
 * con la tarjeta ni las categorías internas, y no se sugiere lo que ya es un
 * gasto fijo activo (`fijos`, ver `_yaEsFijo`). `descartados` son las claves
 * que el usuario ya respondió ("No es fijo" o lo agregó): con concepto la
 * clave lleva el concepto y no el valor, para que un valor que varía no
 * vuelva a preguntar.
 *
 * @param {import('../../core/state.js').Gasto[]} gastos
 * @param {string} hoyISO 'YYYY-MM-DD'
 * @param {{ descartados?: string[], diasVentana?: number,
 *   fijos?: import('../../core/state.js').Compromiso[] }} [opciones]
 * @returns {Array<{ clave: string, categoria: string, subcategoriaId: string|null,
 *   concepto: string|null, monto: number, varia: boolean, frecuencia: 'Quincenal'|'Mensual',
 *   veces: number, ultimaFecha: string, diaPago: number }>} el más repetido primero.
 *   `varia`: el valor cambia más del 5 % y `monto` es el promedio.
 */
export function detectarGastosRecurrentes(gastos, hoyISO, { descartados = [], diasVentana = 120, fijos = [] } = {}) {
  const hoyMs = _msFechaGasto(hoyISO);
  if (!Array.isArray(gastos) || hoyMs === null) return [];
  const fuera = new Set(Array.isArray(descartados) ? descartados : []);
  const desdeMs = hoyMs - diasVentana * 86_400_000;
  const DIA = 86_400_000;

  /** @type {Map<string, {g: object, ms: number, monto: number, concepto: {clave: string, texto: string}}[]>} */
  const porCategoria = new Map();
  for (const g of gastos) {
    if (!g?.categoria || g.compromisoId || g.consumoTC || CATEGORIAS_INTERNAS_GASTO.has(g.categoria)) continue;
    const monto = Number(g.monto);
    const ms = _msFechaGasto(g.fecha);
    if (!(monto > 0) || ms === null || ms < desdeMs || ms > hoyMs) continue;
    const k = `${g.categoria}|${g.subcategoriaId ?? ''}`;
    if (!porCategoria.has(k)) porCategoria.set(k, []);
    porCategoria.get(k).push({ g, ms, monto, concepto: _conceptoDe(g) });
  }

  // Dentro de una categoría, un grupo por pago: el más reciente sin grupo
  // abre uno y suma los que tienen su valor y no traen otro concepto.
  const grupos = [];
  for (const [k, lista] of porCategoria) {
    if (lista.length < 3) continue;
    lista.sort((a, b) => b.ms - a.ms);
    const libres = new Set(lista);
    for (const x of lista) {
      if (!libres.has(x)) continue;
      const ref = x.monto;
      let concepto = x.concepto.clave;
      const iguales = [];
      for (const y of lista) {
        if (!libres.has(y)) continue;
        const cy = y.concepto.clave;
        if (concepto && cy && cy !== concepto) continue;
        const margen = concepto && cy === concepto ? 0.20 : 0.05;
        if (Math.abs(y.monto - ref) > ref * margen) continue;
        iguales.push(y);
        if (!concepto && cy) concepto = cy;
      }
      for (const y of iguales) libres.delete(y);
      grupos.push({ k, ref, concepto, iguales });
    }
  }

  const resultado = [];
  for (const { k, ref, concepto, iguales } of grupos) {
    if (iguales.length < 3) continue;
    // Un pago por día: dos el mismo día son otra cosa (o un error).
    const fechas = [...new Set(iguales.map(x => x.ms))].sort((a, b) => a - b);
    if (fechas.length < 3) continue;
    const espacios = fechas.slice(1).map((ms, i) => Math.round((ms - fechas[i]) / DIA));
    const todos = (min, max) => espacios.every(d => d >= min && d <= max);
    const frecuencia = todos(12, 18) ? 'Quincenal' : todos(26, 35) ? 'Mensual' : null;
    if (!frecuencia) continue;
    // El valor que varía más del 5 % solo se acepta en lo que se paga cada mes.
    const varia = iguales.some(y => Math.abs(y.monto - ref) > ref * 0.05);
    if (varia && frecuencia !== 'Mensual') continue;
    const periodo = frecuencia === 'Quincenal' ? 15 : 30;
    const ultimoMs = fechas[fechas.length - 1];
    if ((hoyMs - ultimoMs) / DIA > periodo * 1.5) continue;
    // Si varía, se sugiere el promedio (a los $100); si no, lo último pagado.
    const monto = varia
      ? Math.round(iguales.reduce((acc, y) => acc + y.monto, 0) / iguales.length / 100) * 100
      : ref;
    const clave = concepto
      ? `${k}|c:${concepto}|${frecuencia}`
      : `${k}|${Math.round(ref / 1000) * 1000}|${frecuencia}`;
    if (fuera.has(clave)) continue;
    if (_yaEsFijo(Array.isArray(fijos) ? fijos : [], { concepto, monto, frecuencia })) continue;
    const ultimaFecha = iguales[0].g.fecha;
    resultado.push({
      clave,
      categoria: iguales[0].g.categoria,
      subcategoriaId: iguales[0].g.subcategoriaId ?? null,
      concepto: iguales.find(y => y.concepto.clave)?.concepto.texto || null,
      monto,
      varia,
      frecuencia,
      veces: fechas.length,
      ultimaFecha,
      diaPago: Number(String(ultimaFecha).slice(8, 10)) || 1,
    });
  }
  return resultado.sort((a, b) => b.veces - a.veces || b.ultimaFecha.localeCompare(a.ultimaFecha));
}

// ── VALIDACIÓN ───────────────────────────────────────────────────

/**
 * Valida los datos del formulario de gasto. La descripción ya no es
 * obligatoria (TX.9a): la categoría es el concepto principal del gasto;
 * quien quiera detalle adicional usa el campo Nota, opcional.
 * @param {Record<string, string>} datos
 * @returns {string[]}
 */
export function validarGasto(datos) {
  const errores = [];

  const monto = Number(datos.monto);
  if (isNaN(monto) || monto <= 0) {
    errores.push('Escribe cuánto fue. Por ejemplo: 45.000');
  }
  if (!datos.categoria?.trim()) {
    errores.push('Elige en qué fue el gasto.');
  }
  if (!datos.fecha?.trim()) {
    errores.push('Elige la fecha del gasto.');
  }
  if (!datos.cuentaId?.trim()) {
    errores.push('Elige de qué cuenta sale el dinero.');
  }

  return errores;
}

/**
 * El validador de una categoría propia vive en `infra/categorias-propias.js`
 * desde MEJ.3b (ADR 229 D3): Ajustes también lo usa y no puede importar este
 * dominio. Se reexporta para quien ya lo pedía aquí.
 */
export { validarCategoriaPersonalizada } from '../../infra/categorias-propias.js';

// ── EFECTO SOBRE CUENTAS ─────────────────────────────────────────

/**
 * Calcula el nuevo saldo de una cuenta tras aplicarle un gasto.
 * El saldo puede quedar negativo: la app no impide sobregirar (es
 * decisión del usuario y permite registrar movimientos sin importar
 * el orden de carga).
 *
 * @param {number} saldoActual
 * @param {number} monto
 * @returns {number} nuevo saldo
 */
export function aplicarGastoASaldo(saldoActual, monto) {
  return (saldoActual ?? 0) - (monto ?? 0);
}

/**
 * Calcula el nuevo saldo de una cuenta tras revertir un gasto previamente
 * descontado (al editar o eliminar).
 *
 * @param {number} saldoActual
 * @param {number} monto
 * @returns {number} nuevo saldo
 */
export function revertirGastoDeSaldo(saldoActual, monto) {
  return (saldoActual ?? 0) + (monto ?? 0);
}

/**
 * Calcula el delta que hay que aplicar al saldo de una cuenta cuando un
 * gasto se edita. Maneja tres casos:
 *   1. Cambia solo el monto: delta sobre la misma cuenta.
 *   2. Cambia solo la cuenta: revierte en la vieja, descuenta en la nueva.
 *   3. Cambian ambos.
 * Borrar es editar hacia nada (`despues` null): devuelve el monto a la cuenta,
 * mismo criterio que `deltasPorEdicionEnDeuda(gasto, null)`. Un gasto importado
 * (`sinEfectoSaldo`, HF.0c) no genera deltas en ningún caso.
 *
 * Devuelve un mapa { cuentaId → deltaASumar }.
 * Un delta positivo significa "el saldo debe subir" (revertir un descuento);
 * un delta negativo significa "el saldo debe bajar" (aplicar un descuento).
 *
 * @param {{ cuentaId: string|null, monto: number, sinEfectoSaldo?: boolean }} antes
 * @param {{ cuentaId: string|null, monto: number }|null} despues
 * @returns {Record<string, number>}
 */
export function deltasPorEdicionDeGasto(antes, despues) {
  const deltas = {};
  // HF.0c (ADR 091 P4): el gasto importado registra historia que el saldo ya
  // refleja. Ni editarlo ni borrarlo (`despues` null) mueve una cuenta.
  if (antes?.sinEfectoSaldo === true) return deltas;
  const cuentaAntes  = antes?.cuentaId  ?? null;
  const cuentaDesp   = despues?.cuentaId ?? null;
  // GMF.1b (ADR 165 D4): lo que el gasto movió de la cuenta es su monto más
  // su 4x1000; borrar, deshacer y editar lo devuelven entero.
  const montoAntes   = Number(antes?.monto  ?? 0) + (Number(antes?.costoGMF) || 0);
  const montoDespues = Number(despues?.monto ?? 0) + (Number(despues?.costoGMF) || 0);

  if (cuentaAntes === cuentaDesp) {
    if (cuentaAntes !== null) {
      // Misma cuenta: solo aplico la diferencia de monto.
      // Si el nuevo monto es mayor, el saldo baja más → delta negativo.
      const delta = montoAntes - montoDespues;
      if (delta !== 0) deltas[cuentaAntes] = delta;
    }
    return deltas;
  }

  // Cuentas distintas: revierto en la vieja, descuento en la nueva.
  if (cuentaAntes !== null)   deltas[cuentaAntes] = (deltas[cuentaAntes]  ?? 0) + montoAntes;
  if (cuentaDesp  !== null)   deltas[cuentaDesp]  = (deltas[cuentaDesp]   ?? 0) - montoDespues;

  return deltas;
}

/**
 * Cuánto le suma un gasto al `saldoTotal` de su deuda mientras existe. Un abono
 * lo baja (ADR 002), un consumo con tarjeta lo sube (MC.16b, ADR 051 D3): el
 * signo lo fija `consumoTC`, porque los dos llevan el mismo `compromisoId` y
 * sin él el ajuste sería ambiguo. Devuelve 0 si el gasto no toca deuda.
 *
 * @param {import('../../core/state.js').Gasto|null|undefined} gasto
 * @returns {number}
 */
export function efectoEnDeuda(gasto) {
  if (!gasto?.compromisoId) return 0;
  const monto = Number(gasto.monto) || 0;
  return gasto.consumoTC ? monto : -monto;
}

/**
 * Cuánto le suma un consumo a la `cuotaMensual` de su tarjeta (MC.16d): el
 * consumo se difiere a `cuotas` cuotas (1 = pago único) y cada una vale
 * `monto / cuotas`, redondeado a COP. Solo los consumos suman (`consumoTC`):
 * un abono (ADR 051 D2, D.14/abonos) opera sobre `saldoTotal`, nunca sobre la
 * cuota proyectada, así que devuelve 0. Sin `cuotas` (dato legacy o gasto sin
 * tarjeta) equivale a 1 cuota.
 *
 * @param {import('../../core/state.js').Gasto|null|undefined} gasto
 * @returns {number}
 */
export function efectoEnCuotaMensual(gasto) {
  if (!gasto?.compromisoId || !gasto.consumoTC) return 0;
  // CUO.2 (ADR 247 D1): la compra ya se pagó y su parte ya salió de la cuota.
  if (gasto.cuotaTerminada) return 0;
  const monto  = Number(gasto.monto) || 0;
  const cuotas = Number(gasto.cuotas) || 1;
  return Math.round(monto / cuotas);
}

/** Meses entre dos 'YYYY-MM' (b menos a). */
function _mesesEntre(a, b) {
  const [ya, ma] = a.split('-').map(Number);
  const [yb, mb] = b.split('-').map(Number);
  return (yb - ya) * 12 + (mb - ma);
}

/**
 * CUO.2 (ADR 247 D1): si ya se pagó la última cuota de una compra a cuotas
 * con tarjeta. La primera cuota es el mes siguiente a la compra y la última,
 * `cuotas` meses después (mismo supuesto de `comprasACuotas`, ADR 244 D3):
 * la compra está pagada desde el mes que sigue a la última.
 *
 * @param {import('../../core/state.js').Gasto|null|undefined} gasto
 * @param {string} hoyISO 'YYYY-MM-DD'.
 * @returns {boolean}
 */
export function compraTerminada(gasto, hoyISO) {
  const cuotas = Number(gasto?.cuotas) || 1;
  const fecha = String(gasto?.fecha ?? '');
  const mesHoy = String(hoyISO ?? '').slice(0, 7);
  if (!gasto?.consumoTC || !gasto.compromisoId || cuotas < 2) return false;
  if (!/^\d{4}-\d{2}/.test(fecha) || !/^\d{4}-\d{2}$/.test(mesHoy)) return false;
  return _mesesEntre(fecha.slice(0, 7), mesHoy) > cuotas;
}

/**
 * CUO.2 (ADR 247 D1 y D2): las compras a cuotas que ya se pagaron y siguen
 * sumando a la cuota de su tarjeta. `desdeMes` ('YYYY-MM') es el mes en que
 * Finko empezó a bajarlas: lo que terminó antes del mes anterior a ese no
 * entra, porque la persona pudo haber bajado la cuota a mano (ADR 244, fuera
 * de alcance) y bajarla otra vez la dejaría corta.
 *
 * @param {import('../../core/state.js').Gasto[]} gastos
 * @param {string} hoyISO 'YYYY-MM-DD'.
 * @param {string} desdeMes 'YYYY-MM'.
 * @returns {Array<{ gasto: import('../../core/state.js').Gasto, compromisoId: string, valorCuota: number }>}
 */
export function cuotasPorBajar(gastos, hoyISO, desdeMes) {
  if (!/^\d{4}-\d{2}$/.test(String(desdeMes ?? ''))) return [];
  return (gastos ?? [])
    .filter(g => !g?.cuotaTerminada && compraTerminada(g, hoyISO)
      // La última cuota fue el mes anterior a `desdeMes` o después.
      && _mesesEntre(desdeMes, g.fecha.slice(0, 7)) + Number(g.cuotas) >= -1)
    .map(g => ({ gasto: g, compromisoId: g.compromisoId, valorCuota: efectoEnCuotaMensual(g) }))
    .filter(x => x.valorCuota > 0);
}

/**
 * Delta a aplicar a la `cuotaMensual` de cada tarjeta cuando un consumo se
 * crea, se edita o se elimina. Mismo contrato que `deltasPorEdicionEnDeuda`:
 * revierte el efecto del gasto anterior y aplica el del nuevo, neto por
 * tarjeta (no dos escrituras).
 *
 *   - crear:    `deltasPorEdicionEnCuotaMensual(null, gasto)`
 *   - editar:   `deltasPorEdicionEnCuotaMensual(anterior, gasto)`
 *   - eliminar: `deltasPorEdicionEnCuotaMensual(gasto, null)`
 *
 * @param {import('../../core/state.js').Gasto|null} antes
 * @param {import('../../core/state.js').Gasto|null} despues
 * @returns {Record<string, number>}
 */
export function deltasPorEdicionEnCuotaMensual(antes, despues) {
  const deltas = {};
  const acumular = (id, valor) => {
    if (!id) return;
    deltas[id] = (deltas[id] ?? 0) + valor;
  };

  acumular(antes?.compromisoId,   -efectoEnCuotaMensual(antes));
  acumular(despues?.compromisoId, +efectoEnCuotaMensual(despues));

  for (const [id, delta] of Object.entries(deltas)) {
    if (delta === 0) delete deltas[id];
  }
  return deltas;
}

/**
 * Delta a aplicar al `saldoTotal` de cada deuda cuando un gasto se crea, se
 * edita o se elimina: revierte el efecto del gasto anterior y aplica el del
 * nuevo. Mapa { compromisoId → deltaASumar }, mismo contrato que
 * `deltasPorEdicionDeGasto` para las cuentas.
 *
 *   - crear:    `deltasPorEdicionEnDeuda(null, gasto)`
 *   - editar:   `deltasPorEdicionEnDeuda(anterior, gasto)`
 *   - eliminar: `deltasPorEdicionEnDeuda(gasto, null)`
 *
 * Sobre la misma deuda devuelve el NETO, no dos movimientos: el saldo se acota
 * en cero al escribirlo, y una reversa intermedia que toque el piso perdería el
 * remanente en silencio (el descuadre que MC.16b tiene que evitar).
 *
 * El pago de un gasto fijo también lleva `compromisoId`, pero un fijo no tiene
 * saldo que subir ni bajar (BUG-035): con `compromisos` se descartan los ids
 * que son de un fijo. Sin la lista (o si el compromiso ya no existe) se
 * conserva el comportamiento anterior.
 *
 * @param {import('../../core/state.js').Gasto|null} antes
 * @param {import('../../core/state.js').Gasto|null} despues
 * @param {import('../../core/state.js').Compromiso[]} [compromisos]
 * @returns {Record<string, number>}
 */
export function deltasPorEdicionEnDeuda(antes, despues, compromisos = []) {
  const deltas = {};
  const esFijo = (id) => (compromisos ?? []).some(c => c?.id === id && c.tipo === 'fijo');
  const acumular = (id, valor) => {
    if (!id || esFijo(id)) return;
    deltas[id] = (deltas[id] ?? 0) + valor;
  };

  // GAS.14a (ADR 189 D1): lo importado (`sinEfectoSaldo`) no movió ninguna
  // deuda al entrar; editarlo o borrarlo tampoco.
  if (!antes?.sinEfectoSaldo) acumular(antes?.compromisoId, -efectoEnDeuda(antes));
  if (!despues?.sinEfectoSaldo) acumular(despues?.compromisoId, +efectoEnDeuda(despues));

  for (const [id, delta] of Object.entries(deltas)) {
    if (delta === 0) delete deltas[id];
  }
  return deltas;
}

// ── TRANSFORMACIÓN ───────────────────────────────────────────────

/**
 * Convierte datos crudos del formulario al shape de S.gastos. El formulario
 * ya no pide descripción (TX.9a): la clave `descripcion` solo se incluye si
 * `datos` la trae (compatibilidad hacia atrás con algún caller externo). Al
 * omitirla, `editar()` (merge superficial vía `Object.assign`) no borra la
 * descripción de gastos existentes que ya la tenían.
 * @param {Record<string, string>} datos
 */
export function normalizarGasto(datos) {
  // MC.16b (ADR 051 D3): el selector de origen es uno solo, y una tarjeta llega
  // con el prefijo `tc:`. Un consumo con tarjeta no descuenta ninguna cuenta
  // (el dinero no salió del banco), apunta a la tarjeta y marca `consumoTC`.
  // El campo es necesario porque el abono a esa misma tarjeta lleva el mismo
  // `compromisoId` con el signo contrario. Siempre explícito (false cuando no
  // aplica), mismo patrón que `cupoTotal`, para que `editar()` (Object.assign
  // superficial) lo limpie si el gasto deja de pagarse con tarjeta.
  const origen      = datos.cuentaId || '';
  const esConsumoTC = origen.startsWith(TARJETA_PREFIJO);

  const base = {
    monto: Number(datos.monto),
    categoria: datos.categoria,
    fecha: datos.fecha,
    cuentaId: esConsumoTC ? null : (origen || null),
    nota: datos.nota?.trim() || '',
    compromisoId: esConsumoTC ? origen.slice(TARJETA_PREFIJO.length) : (datos.compromisoId || null),
    consumoTC: esConsumoTC,
    cuotas: esConsumoTC ? (parseInt(datos.cuotas, 10) || 1) : null,
    // MC.16e (ADR 051 D7): la marca del avance en efectivo solo dispara el aviso
    // de costo; ningún cálculo la lee. Explícita como `cuotas`, para que un gasto
    // que deja de pagarse con tarjeta no conserve la marca al editarlo.
    avanceTC: esConsumoTC ? datos.avanceTC === '1' : false,
    // SUS.2a (ADR 147 D3 y D4): explícitos como `cuotas`, para que editar
    // hacia otra categoría limpie lo que ya no le corresponde. La subcategoría
    // solo vale si es de la categoría. GAS.5c (ADR 162 D2): "¿Fue una
    // necesidad o un deseo?" se guarda en el gasto siempre que la categoría
    // nativa y su subcategoría la pregunten (Taxi, Domicilio, Otros...); en
    // una categoría propia va a la categoría (ADR 147 D4).
    subcategoriaId: subcategoriaValida(datos.subcategoriaId, datos.categoria),
    caracter: RESPUESTAS_CARACTER.includes(datos.caracter) && preguntaNecesidadODeseo(datos.categoria, datos.subcategoriaId)
      ? datos.caracter : null,
  };
  if (datos.descripcion?.trim()) base.descripcion = datos.descripcion.trim();
  const compra = compraDelGasto(datos, base.monto);
  if (compra) base.compra = compra;
  return base;
}

/**
 * ADR 258 D1: los datos de la factura que una persona usa de verdad, y nada
 * más (lo demás queda en el documento guardado): la hora, con cuánto pagó en
 * efectivo (el cambio se calcula, no se guarda), el número de la factura y el
 * NIT del lugar. Llegan del formulario como `compraHora`, `compraPagaste`,
 * `compraFactura` y `compraNit`. ADR 262: también el negocio, la entidad o la
 * empresa que cobró (`compraNegocio`), que la factura muestra arriba. Lo que pagó por debajo del gasto no es un
 * pago en efectivo con cambio: se descarta. Pura.
 *
 * @param {Record<string, unknown>} datos lo del formulario.
 * @param {number} monto el valor del gasto.
 * @returns {{ negocio?: string, hora?: string, pagaste?: number, factura?: string, nit?: string }|null}
 */
export function compraDelGasto(datos, monto) {
  const compra = {};
  const negocio = String(datos?.compraNegocio ?? '').replace(/\s+/g, ' ').trim().slice(0, 60);
  if (negocio) compra.negocio = negocio;
  const hora = String(datos?.compraHora ?? '').trim();
  if (/^([01]\d|2[0-3]):[0-5]\d$/.test(hora)) compra.hora = hora;
  const pagaste = desdeMiles(String(datos?.compraPagaste ?? '')) ?? 0;
  if (pagaste > 0 && pagaste >= (Number(monto) || 0)) compra.pagaste = pagaste;
  const factura = String(datos?.compraFactura ?? '').trim().slice(0, 40);
  if (factura) compra.factura = factura;
  const nit = String(datos?.compraNit ?? '').replace(/[^\d-]/g, '').slice(0, 20);
  if (/\d{5,}/.test(nit)) compra.nit = nit;
  return Object.keys(compra).length > 0 ? compra : null;
}

/**
 * ADR 258 D2: la hora como se dice en Colombia ("3:45 p. m."). Pura.
 * @param {string} hora `HH:MM`.
 * @returns {string}
 */
export function horaDicha(hora) {
  const m = /^(\d{2}):(\d{2})$/.exec(hora ?? '');
  if (!m) return '';
  const h = Number(m[1]);
  return `${h % 12 || 12}:${m[2]} ${h < 12 ? 'a. m.' : 'p. m.'}`;
}

/**
 * Respuestas a "¿Fue una necesidad o un deseo?" (ADR 147 D4; palabras de
 * GAS.5c, ADR 162 D4). El dato de "Deseo" sigue siendo `gusto`: lo leen la
 * regla de hormiga, Análisis y los logros, y los gastos ya guardados.
 */
export const RESPUESTAS_CARACTER = Object.freeze(['gusto', 'necesidad']);

/**
 * ¿Este gasto pregunta "¿Fue una necesidad o un deseo?"? (GAS.5c, ADR 162
 * D2). Solo cuando lo elegido no lo dice: la subcategoría y la categoría
 * (nativa, o propia que ya lo contestó) dejan el carácter en "depende".
 * Taxi, Domicilio, Ropa y Otros preguntan; Medicamentos, Mercado o Antojos,
 * no. Un mismo concepto se contesta en cada gasto: Finko no aprende que
 * "Taxi es un deseo" para los que vienen. Los pagos de fijos y deudas
 * nunca preguntan: no son una compra.
 *
 * @param {string} categoria
 * @param {string|null|undefined} subcategoriaId
 * @param {ReadonlyArray<{ nombre: string, caracter?: string|null }>} [personalizadas]
 * @returns {boolean}
 */
export function preguntaNecesidadODeseo(categoria, subcategoriaId, personalizadas = []) {
  if (!categoria) return false;
  const propia = (personalizadas ?? []).some(c => c?.nombre === categoria);
  if (!propia && !CATEGORIAS_GASTO_USUARIO.includes(categoria)) return false;
  const sub = subcategoriaValida(subcategoriaId, categoria);
  return caracterDeGasto({ categoria, subcategoriaId: sub }, personalizadas) === 'depende';
}

/**
 * El id de subcategoría si existe y es de esa categoría, o null (ADR 147 D3).
 * @param {unknown} id
 * @param {string} categoria
 * @returns {string|null}
 */
export function subcategoriaValida(id, categoria) {
  const sub = hijoPorId(SUBCATEGORIAS_GASTO, typeof id === 'string' ? id : null);
  return sub && sub.categorias.includes(categoria) ? sub.id : null;
}

/**
 * Tarjetas de crédito operables entre los compromisos: deuda con entidad,
 * categoría 'Tarjeta de crédito' y `cupoTotal` registrado, que es lo que
 * distingue una tarjeta operable de una deuda vieja capturada a posteriori
 * (MC.16a, ADR 051 D1). Solo las activas: una tarjeta archivada ya no recibe
 * consumos.
 *
 * Gastos la usa para pasarle las tarjetas a `renderSelectorCuenta`. Lee el
 * array que le den: no toca `S` ni importa el dominio de compromisos (ADN 10).
 *
 * @param {import('../../core/state.js').Compromiso[]} compromisos
 * @returns {import('../../core/state.js').Compromiso[]}
 */
export function tarjetasDeCredito(compromisos) {
  return (compromisos ?? []).filter(c =>
    c.tipo === 'deuda-entidad'
    && c.categoria === 'Tarjeta de crédito'
    && (Number(c.cupoTotal) || 0) > 0
    && c.activo !== false,
  );
}

/**
 * Cuánto se pasa del cupo un consumo que se está registrando (MC.16e, ADR 051
 * D7). Hoy el consumo se guarda igual y el disponible queda en "$0" mudo: este
 * es el dato con el que el formulario lo dice antes de guardar.
 *
 * Al editar un consumo de la misma tarjeta, `montoPrevio` devuelve al cupo lo
 * que el gasto anterior ya ocupaba; sin él, subir $1.000 a un consumo viejo
 * parecería ocupar el monto entero otra vez.
 *
 * Devuelve `null` cuando no hay exceso o cuando no hay cupo con el que comparar,
 * mismo contrato que `detectarDeudaCreciente` (compromisos): sin hallazgo, sin
 * objeto. No decide el texto: la vista lo arma con estos números.
 *
 * @param {import('../../core/state.js').Compromiso|null|undefined} tarjeta
 * @param {number} monto
 * @param {number} [montoPrevio] monto del consumo que se está editando, si es la misma tarjeta.
 * @returns {{ disponible:number, exceso:number }|null}
 */
export function excesoDeCupo(tarjeta, monto, montoPrevio = 0) {
  const cupo = Number(tarjeta?.cupoTotal) || 0;
  if (cupo <= 0) return null;

  const saldo      = Number(tarjeta.saldoTotal) || 0;
  const disponible = Math.max(cupo - saldo + (Number(montoPrevio) || 0), 0);
  const valor      = Number(monto) || 0;

  if (!(valor > disponible)) return null;
  return { disponible, exceso: valor - disponible };
}

// ── ÍCONO POR ORIGEN (TX.6 / TX.7, sprite desde ID.3) ────────────

/**
 * Ícono del gasto según su origen, como id completo del sprite. Un gasto
 * con `compromisoId` nació de un fijo de Calendario (pago del checklist o
 * "marcar pagado") o de un abono a deuda; su ícono debe salir del
 * compromiso de origen, no de la categoría genérica del gasto:
 *
 * - Fijo → `comp.icono` si el usuario eligió uno para la categoría "Otro"
 *   (CAT.2f), si no el ícono de su categoría de Agenda (CATEGORIA_AGENDA_ICONO).
 * - Deuda con entidad → i-cuentas (institución financiera).
 *   Deuda personal → i-personales (persona), como en la lista de Deudas.
 *
 * Devuelve null si el gasto no tiene origen resoluble (sin `compromisoId`,
 * compromiso eliminado, o fijo sin categoría): el caller decide el fallback.
 *
 * @param {import('../../core/state.js').Gasto} gasto
 * @param {import('../../core/state.js').Compromiso[]} compromisos
 * @param {{ nombre: string, icono: string }[]} [personalizadas]
 * @returns {string|null}
 */
export function iconoPorOrigen(gasto, compromisos, personalizadas = []) {
  if (!gasto?.compromisoId) return null;
  const comp = (compromisos ?? []).find(c => c.id === gasto.compromisoId);
  if (!comp) return null;
  if (comp.tipo === 'deuda-entidad')  return 'i-cuentas';
  if (comp.tipo === 'deuda-personal') return 'i-personales';
  if (comp.tipo === 'fijo')           return comp.icono || (comp.categoria ? iconoDeCategoriaGasto(comp.categoria, personalizadas) : null);
  return null;
}

// ── CONSECUENCIA TRAS GUARDAR (GAS.2b, ADR 060) ──────────────────

/**
 * Segunda línea del toast de confirmación (GAS.2a la deja en una sola línea;
 * esta decide la segunda, solo cuando hay algo que decir). Prioridad fija de
 * la ficha 22 del handoff: un límite excedido gana a uno cerca del tope, que
 * gana al saldo de la cuenta usada. Con el ojo de privacidad activo no hay
 * ninguna cifra que enseñar (ni de límite ni de saldo), así que corta antes
 * de mirar nada más.
 *
 * `progreso` es el resultado ya calculado de `calcularProgreso()`
 * (`presupuesto/logic.js`) para la categoría del gasto, o `null` si esa
 * categoría no tiene un presupuesto activo (ADR 060: el caller cross-domain
 * hace la lectura, esta función solo decide qué texto sale con el resultado).
 *
 * @param {{
 *   progreso?:    { gastado: number, asignado: number, restante: number, estado: 'ok'|'alerta'|'excedido' } | null,
 *   categoria:    string,
 *   saldoCuenta?: number | null,
 *   nombreCuenta?: string | null,
 *   ocultarSaldo: boolean,
 * }} datos
 * @returns {{ texto: string, tono: 'peligro'|'alerta'|'ok' } | null}
 */
export function consecuenciaDeGasto({ progreso, categoria, saldoCuenta = null, nombreCuenta = null, ocultarSaldo }) {
  if (ocultarSaldo) return null;

  if (progreso?.estado === 'excedido') {
    return {
      texto: `Te pasaste ${f(progreso.gastado - progreso.asignado)} del límite de ${categoria} este mes.`,
      tono:  'peligro',
    };
  }
  if (progreso?.estado === 'alerta') {
    return {
      texto: `Te quedan ${f(progreso.restante)} en ${categoria} este mes.`,
      tono:  'alerta',
    };
  }
  if (saldoCuenta !== null && nombreCuenta) {
    return {
      texto: `Quedan ${f(saldoCuenta)} en ${nombreCuenta}.`,
      tono:  'ok',
    };
  }
  return null;
}

// ── REGISTRAR GASTO EN EL TELÉFONO (FORM.2b, ADR 142 D4) ─────────

/**
 * Las categorías en el orden en que se ofrecen como tejas: las que más usas
 * primero (cuántos gastos tiene cada una), y entre las que empatan, el orden
 * del catálogo. Las que nunca usaste quedan en su orden de siempre.
 *
 * @param {string[]} nombres Categorías a ordenar.
 * @param {{ categoria?: string }[]} gastos
 * @returns {string[]} Un arreglo nuevo.
 */
export function ordenarCategoriasPorUso(nombres, gastos = []) {
  const usos = new Map();
  for (const g of gastos ?? []) {
    if (g?.categoria) usos.set(g.categoria, (usos.get(g.categoria) ?? 0) + 1);
  }
  return nombres
    .map((nombre, i) => ({ nombre, i, n: usos.get(nombre) ?? 0 }))
    .sort((a, b) => (b.n - a.n) || (a.i - b.i))
    .map(x => x.nombre);
}

/**
 * La cuenta habitual de tus gastos: la que más aparece entre los últimos 20
 * gastos pagados desde una cuenta que sigue activa (empate: la del más
 * reciente). Sin historial, la de más saldo, como el selector de siempre.
 *
 * @param {{ id: string, saldo?: number, activa?: boolean }[]} cuentas
 * @param {{ cuentaId?: string|null, fecha?: string, consumoTC?: boolean }[]} gastos
 * @returns {string|null}
 */
export function cuentaHabitual(cuentas = [], gastos = []) {
  const activas = (cuentas ?? []).filter(c => c.activa !== false);
  if (activas.length === 0) return null;
  const ids = new Set(activas.map(c => c.id));
  const recientes = (gastos ?? [])
    .filter(g => g?.cuentaId && ids.has(g.cuentaId) && !g.consumoTC)
    .sort((a, b) => String(b.fecha ?? '').localeCompare(String(a.fecha ?? '')))
    .slice(0, 20);
  if (recientes.length > 0) {
    const usos = new Map();
    recientes.forEach((g, i) => {
      const u = usos.get(g.cuentaId) ?? { n: 0, primera: i };
      u.n += 1;
      usos.set(g.cuentaId, u);
    });
    return [...usos.entries()].sort((a, b) => (b[1].n - a[1].n) || (a[1].primera - b[1].primera))[0][0];
  }
  return [...activas].sort((a, b) => (b.saldo ?? 0) - (a.saldo ?? 0))[0].id;
}

/**
 * ¿La cuenta elegida alcanza para el gasto? (GAS.3, ADR 156 D6; antes ADR 142
 * D9). En el teléfono el recibo lo dice antes de guardar con un solo mensaje y
 * no deja guardar hasta que se elija con qué pagar: otra cuenta que alcance o
 * una tarjeta. Finko no reparte ni deja la cuenta en negativo por su cuenta.
 *
 * GAS.5b (ADR 161 D2): vale en los dos anchos y también al editar. Con
 * `anterior` (el gasto ya guardado), lo que ese gasto había descontado de
 * la misma cuenta vuelve a contar como disponible: subir de $50.000 a
 * $60.000 solo pide los $10.000 de diferencia. Un gasto importado
 * (`sinEfectoSaldo`) nunca descontó nada, así que no devuelve nada.
 *
 * - `null`: la cuenta alcanza (o el monto todavía no es válido, o la cuenta
 *   no existe o está inactiva).
 * - Si no: la cuenta con su saldo y cuánto falta (lo que no cubre su saldo;
 *   un saldo negativo no resta).
 *
 * @param {{ id: string, nombre?: string, saldo?: number, activa?: boolean }[]} cuentas
 * @param {number} monto
 * @param {string} cuentaId La elegida.
 * @param {{ cuentaId?: string|null, monto?: number, sinEfectoSaldo?: boolean } | null} [anterior]
 * @returns {null | { cuenta: { id: string, nombre: string, saldo: number }, falta: number }}
 */
export function planSiNoAlcanza(cuentas = [], monto, cuentaId, anterior = null) {
  const m = Number(monto) || 0;
  const elegida = (cuentas ?? []).find(c => c.id === cuentaId && c.activa !== false);
  if (!elegida || !(m > 0)) return null;
  const saldo = Number(elegida.saldo) || 0;
  const devuelve = anterior && anterior.cuentaId === elegida.id && anterior.sinEfectoSaldo !== true
    ? Math.max(0, (Number(anterior.monto) || 0) + (Number(anterior.costoGMF) || 0)) : 0;
  const disponible = saldo + devuelve;
  if (disponible >= m) return null;
  return {
    cuenta: { id: elegida.id, nombre: elegida.nombre ?? '', saldo: disponible },
    falta: m - Math.max(0, disponible),
  };
}

// ── DÍA A DÍA EN EL TELÉFONO (GAS.8b, ADR 182 D2) ─────────────────

/**
 * La comparación del mes en pesos: el mes visible contra el anterior. En el
 * mes corriente, "a esta altura del mes": el anterior solo hasta el mismo día
 * (comparar 19 días contra un mes entero siempre diría "menos"). En un mes
 * cerrado, contra el mes entero. Sin base (el anterior en cero) no hay
 * comparación.
 *
 * @param {import('../../core/state.js').Gasto[]} gastos ya sin internas.
 * @param {number} anio
 * @param {number} mes 0-indexado, como Date.getMonth().
 * @param {Date} [hoyDate]
 * @returns {null | { diferencia: number, mesPrevio: number, aLaAltura: boolean }}
 */
export function comparacionDelMes(gastos, anio, mes, hoyDate = new Date()) {
  const aLaAltura = anio === hoyDate.getFullYear() && mes === hoyDate.getMonth();
  const prevMes = mes === 0 ? 11 : mes - 1;
  const prevAnio = mes === 0 ? anio - 1 : anio;
  const dia = hoyDate.getDate();
  const previos = gastosMes(gastos, prevAnio, prevMes + 1)
    .filter(g => !aLaAltura || Number(g.fecha.slice(8, 10)) <= dia);
  const base = totalGastos(previos);
  if (base <= 0) return null;
  return { diferencia: totalGastos(gastosMes(gastos, anio, mes + 1)) - base, mesPrevio: prevMes, aLaAltura };
}

/**
 * Cómo se reparte lo gastado entre categorías, de más a menos (a igual monto,
 * por nombre): la barra del resumen y su leyenda. Los porcentajes van
 * redondeados y solo para leer; la barra usa el total.
 *
 * @param {ReadonlyArray<{ categoria?: string, monto?: number }>} gastos
 * @returns {{ categoria: string, total: number, pct: number }[]}
 */
export function repartoPorCategoria(gastos) {
  const totales = new Map();
  for (const g of gastos) {
    const cat = g.categoria ?? 'Otros';
    totales.set(cat, (totales.get(cat) ?? 0) + (Number(g.monto) || 0));
  }
  const suma = [...totales.values()].reduce((a, b) => a + b, 0);
  return [...totales]
    .filter(([, total]) => total > 0)
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'es'))
    .map(([categoria, total]) => ({ categoria, total, pct: suma > 0 ? Math.round((total / suma) * 100) : 0 }));
}

/** Lunes de la semana de una fecha ISO, como día del mes y en la misma zona. */
function _lunesDe(iso) {
  const d = new Date(Number(iso.slice(0, 4)), Number(iso.slice(5, 7)) - 1, Number(iso.slice(8, 10)));
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  return d;
}

/**
 * Los días del mes agrupados por semana, de lunes a domingo, la más reciente
 * primero, como llegan los días (más recientes primero). Cada semana dice su
 * rango recortado al mes (`desde` y `hasta`, días del mes), cuántos gastos y
 * cuánto suma.
 *
 * @param {{ fecha: string, items: unknown[], total: number }[]} dias de `agruparPorDia`.
 * @param {number} anio
 * @param {number} mes 0-indexado.
 * @returns {{ clave: string, desde: number, hasta: number, dias: typeof dias, cantidad: number, total: number }[]}
 */
export function semanasDelMes(dias, anio, mes) {
  const ultimo = new Date(anio, mes + 1, 0).getDate();
  const semanas = [];
  const porClave = new Map();
  for (const dia of dias) {
    if (typeof dia.fecha !== 'string' || dia.fecha.length < 10) continue;
    const lunes = _lunesDe(dia.fecha);
    const clave = `${lunes.getFullYear()}-${String(lunes.getMonth() + 1).padStart(2, '0')}-${String(lunes.getDate()).padStart(2, '0')}`;
    let semana = porClave.get(clave);
    if (!semana) {
      const domingo = new Date(lunes);
      domingo.setDate(lunes.getDate() + 6);
      const enMes = (d) => d.getFullYear() === anio && d.getMonth() === mes;
      semana = {
        clave,
        desde: enMes(lunes) ? lunes.getDate() : 1,
        hasta: enMes(domingo) ? domingo.getDate() : ultimo,
        dias: [],
        cantidad: 0,
        total: 0,
      };
      porClave.set(clave, semana);
      semanas.push(semana);
    }
    semana.dias.push(dia);
    semana.cantidad += dia.items.length;
    semana.total += Number(dia.total) || 0;
  }
  return semanas;
}
