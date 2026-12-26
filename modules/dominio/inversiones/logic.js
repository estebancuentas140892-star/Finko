/**
 * inversiones/logic.js - funciones puras del dominio Inversión (J.2).
 * Sin DOM. Sin S directo. Testeable en Node/Vitest sin mocks de navegador.
 *
 * Registra inversiones reales del usuario (CDT, fondos, acciones, cripto) con
 * monto, tasa EA estimada, plazo y fecha de inicio. En J.2a solo se usa el
 * `monto` para el total invertido; la tasa y el plazo se capturan para que
 * J.2b proyecte el valor al vencimiento sin pedir datos de nuevo.
 *
 * Respeta la regla ADN #10: recibe primitivos/arrays, no importa de otro dominio.
 * Sí importa de `infra/financiero.js` (capa infra, no dominio): ahí viven las
 * fórmulas financieras CO reutilizables (CDT, interés compuesto, Fisher).
 */

import { calcularRentabilidadReal } from '../../infra/financiero.js';
import { MARCAS } from '../../core/constants.js';
import { entidadesParaEscoger } from '../../infra/bancos.js';
import {
  calcularTotalInvertido,
  calcularPorTipo,
  esProyectable,
  proyectarInversion,
  proyectarPortafolio,
  columnasPortafolio,
  etapaDePortafolio,
} from '../../infra/portafolio.js';

// Lo invertido, su proyección al vencimiento y la geometría de las dos columnas
// viven en `infra/portafolio.js` desde DIS.19: la casa de Ahorro dibuja el mismo
// gráfico en su carril "Dinero que pusiste a crecer" y `columnasPortafolio()` no
// se puede mover sola (arrastra la proyección de la que se deriva). Se
// re-exportan con el nombre que este dominio ya usaba, así que ni las vistas ni
// los tests cambian de importación.
export {
  calcularTotalInvertido,
  calcularPorTipo,
  esProyectable,
  proyectarInversion,
  proyectarPortafolio,
  columnasPortafolio,
};

// ── TIPOS DE INVERSIÓN ───────────────────────────────────────────

/**
 * Tipos soportados. El orden define el del selector en el formulario.
 * 'Otro' cubre cualquier vehículo no listado (bonos, finca raíz, etc.).
 */
export const TIPOS_INVERSION = ['CDT', 'Fondo', 'Acciones', 'Cripto', 'Otro'];

/** Tasa EA máxima razonable para un campo de entrada (%). Evita valores absurdos. */
export const TASA_EA_MAX = 100;

/** Plazo máximo razonable en meses (50 años). Evita valores absurdos. */
export const PLAZO_MESES_MAX = 600;

// ── ORIGEN DEL DINERO (INV.1, ADR 053) ───────────────────────────

/**
 * Las dos ramas del origen del dinero.
 *
 * `cuenta`: salió de una cuenta que Finko ya conoce, así que registrar la
 * inversión tiene que descontar ese saldo. `preexistente`: la inversión ya
 * existía cuando el usuario empezó a usar la app, o el dinero nunca estuvo en
 * una cuenta registrada (nómina, rendimiento reinvertido, efectivo, regalo).
 *
 * Se pregunta con dos ramas explícitas y no con una casilla silenciosa: la
 * corrección del patrimonio depende de la respuesta y no hay un default seguro
 * para ambos casos ([ADR 053](../../../docs/DECISIONS/053-invariante-de-patrimonio.md)).
 */
export const ORIGENES_INVERSION = ['cuenta', 'preexistente'];

/**
 * Días hacia atrás dentro de los que una fecha de inicio se considera reciente.
 *
 * No es un umbral financiero, es una apuesta sobre el dato: si la inversión
 * arrancó este último mes, lo más probable es que el usuario ya estuviera usando
 * Finko y que el saldo que la app tiene registrado todavía incluya ese dinero,
 * así que hay que descontarlo. Con una fecha más vieja lo más probable es lo
 * contrario: el saldo que el usuario tecleó al registrar sus cuentas ya excluía
 * la inversión, y descontarla otra vez le borraría dinero que no tiene.
 */
export const DIAS_ORIGEN_RECIENTE = 30;

/**
 * Rama de origen que se sugiere para una fecha de inicio (INV.1).
 *
 * Convierte la pregunta nueva en una confirmación: el formulario ya pide la
 * fecha de inicio, así que la respuesta probable se deduce de un dato que el
 * usuario está escribiendo de todos modos. Es una **sugerencia**, no una
 * decisión: las dos ramas quedan visibles y el usuario puede cambiarla.
 *
 * Una fecha futura cuenta como reciente: es una inversión que se está haciendo
 * ahora y el dinero sale de una cuenta viva.
 *
 * @param {string} fechaInicio YYYY-MM-DD.
 * @param {string} hoyISO      YYYY-MM-DD (inyectable, para tests deterministas).
 * @returns {'cuenta'|'preexistente'} `preexistente` ante cualquier dato inválido:
 *   es la rama que no mueve dinero, así que un dato roto no descuenta un saldo.
 */
export function origenSugerido(fechaInicio, hoyISO) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(fechaInicio ?? ''))) return 'preexistente';
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(hoyISO ?? '')))      return 'preexistente';

  const inicio = new Date(`${fechaInicio}T12:00:00Z`);
  const hoy    = new Date(`${hoyISO}T12:00:00Z`);
  if (isNaN(inicio) || isNaN(hoy)) return 'preexistente';

  const dias = Math.round((hoy - inicio) / 86_400_000);
  return dias <= DIAS_ORIGEN_RECIENTE ? 'cuenta' : 'preexistente';
}

// ── CONSULTAS ────────────────────────────────────────────────────

/**
 * Ordena las inversiones de mayor a menor monto (posición más grande primero).
 * No muta el array original.
 *
 * @param {Array<{monto:number}>} inversiones
 * @returns {Array} copia ordenada.
 */
export function ordenarInversionesPorMonto(inversiones) {
  if (!Array.isArray(inversiones)) return [];
  return [...inversiones].sort((a, b) => (Number(b?.monto) || 0) - (Number(a?.monto) || 0));
}

// ── VALIDACIÓN ───────────────────────────────────────────────────

/**
 * Valida el tipo de inversión contra TIPOS_INVERSION.
 * @param {string} raw
 * @returns {string[]} mensajes de error (vacío = válido).
 */
export function validarTipoInversion(raw) {
  if (typeof raw !== 'string' || !TIPOS_INVERSION.includes(raw)) {
    return ['Elige qué tipo de inversión es.'];
  }
  return [];
}

/**
 * Valida el nombre de la inversión (no vacío, hasta 60 caracteres).
 * @param {string} raw
 * @returns {string[]}
 */
export function validarNombreInversion(raw) {
  if (typeof raw !== 'string' || raw.trim() === '') {
    return ['Ponle un nombre para reconocerla.'];
  }
  if (raw.trim().length > 60) {
    return ['Usa un nombre de hasta 60 letras.'];
  }
  return [];
}

/**
 * Valida el monto invertido (número > 0).
 * @param {string|number} raw
 * @returns {string[]}
 */
export function validarMontoInversion(raw) {
  const n = Number(raw);
  if (!Number.isFinite(n)) return ['Escribe cuánto invertiste. Por ejemplo: 1.000.000'];
  if (n <= 0)              return ['Escribe cuánto invertiste. Por ejemplo: 1.000.000'];
  return [];
}

/**
 * Una tasa escrita con coma o con punto ("10,2" o "10.2"). AHO.4h (ADR 216
 * D15): el teclado de Finko escribe la coma, como se lee en Colombia.
 * @param {string|number} raw
 * @returns {number}
 */
function _numTasa(raw) {
  return Number(String(raw).trim().replace(',', '.'));
}

/**
 * Valida la tasa EA estimada (%). Es opcional: 0 es válido (rentabilidad
 * variable, como acciones o cripto). Rango 0 a TASA_EA_MAX. Acepta la coma
 * decimal (AHO.4h).
 * @param {string|number} raw
 * @returns {string[]}
 */
export function validarTasaEAInversion(raw) {
  if (raw === '' || raw == null) return []; // opcional: vacío = 0
  const n = _numTasa(raw);
  if (!Number.isFinite(n))       return ['Escribe la tasa con números. Por ejemplo: 9,5'];
  if (n < 0)                     return ['Escribe una tasa de 0 o más.'];
  if (n > TASA_EA_MAX)           return [`Escribe una tasa de 0 a ${TASA_EA_MAX} %.`];
  return [];
}

/**
 * Valida el plazo en meses. Opcional: 0 = sin plazo fijo (acciones, cripto).
 * Debe ser entero entre 0 y PLAZO_MESES_MAX.
 * @param {string|number} raw
 * @returns {string[]}
 */
export function validarPlazoMeses(raw) {
  if (raw === '' || raw == null) return []; // opcional: vacío = 0
  const n = Number(raw);
  if (!Number.isFinite(n))         return ['Escribe el plazo en meses. Por ejemplo: 12'];
  if (!Number.isInteger(n))        return ['Escribe el plazo en meses enteros. Por ejemplo: 12'];
  if (n < 0)                       return ['Escribe un plazo de 0 meses o más.'];
  if (n > PLAZO_MESES_MAX)         return [`Escribe un plazo de hasta ${PLAZO_MESES_MAX} meses.`];
  return [];
}

/**
 * Valida la fecha de inicio (formato YYYY-MM-DD requerido).
 * @param {string} raw
 * @returns {string[]}
 */
export function validarFechaInicio(raw) {
  if (!raw || typeof raw !== 'string' || raw.trim() === '') {
    return ['Elige la fecha en que empezó.'];
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(raw.trim())) {
    return ['Elige la fecha en que empezó con el calendario.'];
  }
  return [];
}

/**
 * Valida el origen del dinero y su cuenta (INV.1).
 *
 * `origen` puede faltar: el formulario no dibuja la pregunta cuando el usuario no
 * tiene ninguna cuenta activa, porque la rama "salió de una de mis cuentas" no
 * existiría. Ausente equivale a `preexistente`, que es la rama que no mueve
 * dinero.
 *
 * Con la rama de cuenta elegida, la cuenta es obligatoria: sin ella el descuento
 * no tiene destino y la inversión entraría al patrimonio sin haber salido de
 * ninguna parte, que es justo lo que el ADR 053 vino a cerrar.
 *
 * @param {string|undefined} origen
 * @param {string|undefined} cuentaId
 * @returns {string[]}
 */
export function validarOrigenInversion(origen, cuentaId) {
  if (origen === undefined || origen === null || origen === '') return [];
  if (!ORIGENES_INVERSION.includes(origen)) {
    return ['Elige de dónde sale el dinero de esta inversión.'];
  }
  if (origen === 'cuenta' && String(cuentaId ?? '').trim() === '') {
    return ['Elige la cuenta de la que sale el dinero.'];
  }
  return [];
}

/**
 * Valida todos los campos del formulario de inversión de una sola pasada.
 * @param {{tipo:string, nombre:string, monto:string|number,
 *          tasaEA:string|number, plazoMeses:string|number, fechaInicio:string,
 *          origen?:string, cuentaId?:string}} datos
 * @returns {string[]} todos los errores acumulados (vacío = válido).
 */
export function validarInversion(datos) {
  const d = datos ?? {};
  return [
    ...validarTipoInversion(d.tipo),
    ...validarNombreInversion(d.nombre),
    ...validarMontoInversion(d.monto),
    ...validarTasaEAInversion(d.tasaEA),
    ...validarPlazoMeses(d.plazoMeses),
    ...validarFechaInicio(d.fechaInicio),
    ...validarOrigenInversion(d.origen, d.cuentaId),
    ...validarEntidadInversion(d.entidad),
  ];
}

// ── DÓNDE LA TIENES (MK.3b, ADR 172 D5) ──────────────────────────

/**
 * Dónde puede estar una inversión: los bancos y billeteras de `BANCOS_CO`
 * (sin Efectivo ni Otro: el CDT, la inversión más común, está en un banco) y
 * las plataformas del tag `inversion` de `MARCAS` (trii, Wenia). Los ids no
 * chocan: los bancos van con su nombre y las marcas en minúsculas. Finko no
 * recomienda ni califica plataformas.
 * @param {string|null} [puesta] - la que ya está guardada.
 * @returns {Array<{ id: string, nombre: string, grupo: 'banco'|'plataforma' }>}
 */
export function entidadesInversion(puesta = null) {
  const bancos = entidadesParaEscoger(puesta).map(b => ({ id: b.id, nombre: b.id, grupo: 'banco' }));
  const plataformas = MARCAS
    .filter(m => (m.categorias ?? []).includes('inversion'))
    .map(m => ({ id: m.id, nombre: m.nombre, grupo: 'plataforma' }));
  return [...bancos, ...plataformas];
}

/**
 * Vacío no es error (es opcional); un id que no está en la lista, sí.
 * @param {string|undefined} entidad
 * @returns {string[]}
 */
export function validarEntidadInversion(entidad) {
  const id = String(entidad ?? '').trim();
  if (!id) return [];
  return entidadesInversion(id).some(e => e.id === id) ? [] : ['Elige dónde la tienes de la lista, o déjalo sin elegir.'];
}

/**
 * El tipo que sugiere una plataforma: Wenia es de cripto (D5). El usuario lo
 * puede cambiar. `null` si no sugiere nada.
 * @param {string|undefined} entidad
 * @returns {string|null}
 */
export function tipoSugeridoPorEntidad(entidad) {
  return entidad === 'wenia' ? 'Cripto' : null;
}

// ── NORMALIZACIÓN ────────────────────────────────────────────────

/** Redondea el monto a entero COP; 0 si no es válido. */
export function normalizarMontoInversion(raw) {
  const n = Number(raw);
  if (!Number.isFinite(n) || n <= 0) return 0;
  return Math.round(n);
}

/** Tasa EA con 2 decimales, acotada a [0, TASA_EA_MAX]; 0 si vacío o inválido. Acepta la coma (AHO.4h). */
export function normalizarTasaEAInversion(raw) {
  if (raw === '' || raw == null) return 0;
  const n = _numTasa(raw);
  if (!Number.isFinite(n) || n < 0) return 0;
  return Math.round(Math.min(n, TASA_EA_MAX) * 100) / 100;
}

/** Plazo entero >= 0; 0 si vacío o inválido. */
export function normalizarPlazoMeses(raw) {
  if (raw === '' || raw == null) return 0;
  const n = Number(raw);
  if (!Number.isFinite(n) || n < 0) return 0;
  return Math.min(Math.floor(n), PLAZO_MESES_MAX);
}

/**
 * Construye un objeto inversión normalizado a partir de los datos crudos del
 * formulario. No asigna `id` ni `fechaCreacion`: eso lo hace crud.guardar().
 *
 * `cuentaId` solo se escribe cuando el usuario eligió la rama de cuenta (INV.1).
 * En la otra rama la propiedad **no se agrega**, ni siquiera vacía: su presencia
 * es lo que dice "esta inversión descontó un saldo", y guardar `cuentaId: ''`
 * dejaría un dato que parece origen y no lo es. Mismo criterio que
 * `normalizarPersonal()` con el `cuentaId` de PE.7.
 *
 * EDIT.1: `inversionExistente` (opcional) distingue crear de editar. El form de
 * edición no vuelve a preguntar el origen del dinero (no lo dibuja, ver
 * `_renderOrigenEditable` en `view.js`): `cuentaId` se preserva tal cual del
 * registro existente, nunca de `datos`. El ajuste del saldo de esa cuenta ante
 * un monto editado lo calcula `_guardarInversion()` en `index.js` (ADR 053 I3),
 * no esta función.
 *
 * @param {{tipo:string, nombre:string, monto:string|number,
 *          tasaEA:string|number, plazoMeses:string|number, fechaInicio:string,
 *          origen?:string, cuentaId?:string}} datos
 * @param {import('../../core/state.js').Inversion|null} [inversionExistente] modo edición si se pasa.
 * @returns {{tipo:string, nombre:string, monto:number, tasaEA:number,
 *           plazoMeses:number, fechaInicio:string, cuentaId?:string}}
 */
export function normalizarInversion(datos, inversionExistente = null) {
  const d = datos ?? {};
  const inv = {
    tipo:        TIPOS_INVERSION.includes(d.tipo) ? d.tipo : 'Otro',
    nombre:      String(d.nombre ?? '').trim(),
    monto:       normalizarMontoInversion(d.monto),
    tasaEA:      normalizarTasaEAInversion(d.tasaEA),
    plazoMeses:  normalizarPlazoMeses(d.plazoMeses),
    fechaInicio: String(d.fechaInicio ?? '').trim(),
  };
  // MK.3b (ADR 172 D5): dónde la tienes, si se eligió y es de la lista.
  const entidad = String(d.entidad ?? '').trim();
  if (entidad && validarEntidadInversion(entidad).length === 0) inv.entidad = entidad;

  if (inversionExistente) {
    if (inversionExistente.cuentaId) inv.cuentaId = inversionExistente.cuentaId;
    return inv;
  }

  const cuentaId = String(d.cuentaId ?? '').trim();
  if (d.origen === 'cuenta' && cuentaId !== '') inv.cuentaId = cuentaId;

  return inv;
}

/**
 * Lo que vuelve a cada cuenta al eliminar una inversión (ADR 053 I3): lo que
 * puso Distribuir, a la suya, y el resto a la cuenta con la que se registró.
 * Una que ya se tenía no descontó nada, así que de ella no vuelve nada.
 *
 * @param {import('../../core/state.js').Inversion} inv
 * @returns {{cuentaId: string, monto: number}[]}
 */
export function loQueVuelve(inv) {
  const porCuenta = new Map();
  const sumar = (id, monto) => porCuenta.set(id, (porCuenta.get(id) ?? 0) + monto);
  let resto = Number(inv?.monto) || 0;
  for (const a of inv?.aportes ?? []) {
    if (!a?.cuentaId || !(Number(a.monto) > 0)) continue;
    sumar(a.cuentaId, Number(a.monto));
    resto -= Number(a.monto);
  }
  if (inv?.cuentaId) sumar(inv.cuentaId, resto);
  return [...porCuenta].map(([cuentaId, monto]) => ({ cuentaId, monto })).filter(p => p.monto > 0);
}

// ── PROYECCIÓN AL VENCIMIENTO (J.2b) ─────────────────────────────

/**
 * Tasa EA nominal promedio del portafolio, ponderada por monto, considerando
 * solo los holdings proyectables.
 *
 * @param {Array} inversiones
 * @returns {number|null} % EA (2 decimales), o null si no hay proyectables.
 */
export function tasaPromedioPonderada(inversiones) {
  if (!Array.isArray(inversiones)) return null;
  let sumaPonderada = 0;
  let sumaMontos    = 0;
  for (const inv of inversiones) {
    if (!esProyectable(inv)) continue;
    const monto = Number(inv.monto);
    sumaPonderada += monto * Number(inv.tasaEA);
    sumaMontos    += monto;
  }
  if (sumaMontos <= 0) return null;
  return Math.round((sumaPonderada / sumaMontos) * 100) / 100;
}

/**
 * Rentabilidad real del portafolio ajustada por inflación (fórmula de Fisher).
 * Usa la tasa nominal promedio ponderada y el capital de los holdings
 * proyectables.
 *
 * @param {Array} inversiones
 * @param {number} inflacionPct  inflación anual esperada en porcentaje (ej. 3).
 * @returns {{
 *   tasaNominalPct: number,
 *   tasaRealPct: number,
 *   capital: number,
 *   gananciaReal: number,
 *   perdidaInflacion: number,
 * } | null} null si no hay holdings proyectables.
 */
export function calcularRentabilidadRealPortafolio(inversiones, inflacionPct) {
  const tasaNominal = tasaPromedioPonderada(inversiones);
  if (tasaNominal === null) return null;

  let capital = 0;
  for (const inv of inversiones) {
    if (esProyectable(inv)) capital += Number(inv.monto) || 0;
  }

  const infl = Number.isFinite(Number(inflacionPct)) ? Number(inflacionPct) : 0;
  const r = calcularRentabilidadReal(capital, tasaNominal, infl);
  return {
    tasaNominalPct:   tasaNominal,
    tasaRealPct:      r.tasaRealPct,
    capital,
    gananciaReal:     r.gananciaReal,
    perdidaInflacion: r.perdidaInflacion,
  };
}

// ── EDUCACIÓN / NUDGES (J.2c) ────────────────────────────────────

/** Un solo tipo concentra demasiado el portafolio a partir de este %. */
export const UMBRAL_CONCENTRACION_PCT = 70;

/** El portafolio tiene demasiado peso en retorno variable a partir de este %. */
export const UMBRAL_VARIABLE_PCT = 50;

/**
 * Detecta nudges educativos sobre el portafolio. No tiene DOM ni efectos: el
 * caller (index/view) lee el estado del fondo de emergencia (`contexto`) sin
 * que este dominio importe a otro (regla ADN #10), y la vista pinta el HTML.
 *
 * Orden de prioridad (mayor severidad primero):
 *   1. Fondo de emergencia primero (high si no hay fondo, medium si incompleto).
 *   2. Concentración: un tipo supera UMBRAL_CONCENTRACION_PCT (con 2+ holdings).
 *   3. Retorno variable: el peso variable supera UMBRAL_VARIABLE_PCT.
 *   4. Refuerzo positivo: base sana (fondo completo + diversificado).
 *
 * @param {Array} inversiones
 * @param {{ fondoActivo?: boolean, fondoCompletado?: boolean }} [contexto]
 * @returns {Array<{id:string, nivel:string, icono:string, titulo:string, desc:string}>}
 */
export function detectarNudgesInversion(inversiones, contexto = {}) {
  const lista = Array.isArray(inversiones)
    ? inversiones.filter(i => Number(i?.monto) > 0)
    : [];
  if (lista.length === 0) return [];

  const { fondoActivo = false, fondoCompletado = false } = contexto;
  const total   = calcularTotalInvertido(lista);
  const porTipo = calcularPorTipo(lista);
  const nudges  = [];

  // 1. Fondo de emergencia primero.
  if (!fondoActivo) {
    nudges.push({
      id:     'fondo-primero',
      nivel:  'nudge-high',
      icono:  '🛡️',
      titulo: 'Asegura tu fondo de emergencia antes de invertir',
      // R85 (ficha 04): la copia nombra la sección, no una posición de
      // pantalla. "La pestaña Fondo (arriba)" describía la subnav de
      // escritorio, que en móvil no existe. Este texto se pinta escapado, así
      // que el enlace real lo pone la acción principal de la tarjeta
      // (`_renderAcciones`, "Ir al Fondo de emergencia").
      desc:   'Si surge un imprevisto sin un colchón, podrías tener que vender una inversión en mal momento o endeudarte. Actívalo en Fondo de emergencia.',
    });
  } else if (!fondoCompletado) {
    nudges.push({
      id:     'fondo-incompleto',
      nivel:  'nudge-medium',
      icono:  '🛡️',
      titulo: 'Tu fondo de emergencia aún no está completo',
      desc:   'Vas bien invirtiendo, pero prioriza terminar tu colchón: es tu red de seguridad antes que la rentabilidad.',
    });
  }

  // 2. Concentración por tipo (solo tiene sentido con 2 o más holdings).
  if (lista.length >= 2 && porTipo.length > 0 && porTipo[0].pct >= UMBRAL_CONCENTRACION_PCT) {
    nudges.push({
      id:     'concentracion',
      nivel:  'nudge-medium',
      icono:  '⚖️',
      titulo: `El ${porTipo[0].pct}% de tu portafolio está en ${porTipo[0].tipo}`,
      desc:   'Concentrar todo en un solo tipo aumenta el riesgo. Repartir entre varios (renta fija, fondos, acciones) suaviza los altibajos.',
    });
  }

  // 3. Peso en retorno variable (acciones/cripto sin tasa o plazo fijo).
  const montoVariable = lista
    .filter(i => !esProyectable(i))
    .reduce((s, i) => s + (Number(i.monto) || 0), 0);
  const pctVariable = total > 0 ? Math.round((montoVariable / total) * 100) : 0;
  if (pctVariable >= UMBRAL_VARIABLE_PCT) {
    nudges.push({
      id:     'riesgo-variable',
      nivel:  'nudge-info',
      icono:  '🎢',
      titulo: `El ${pctVariable}% de tu portafolio es de retorno variable`,
      desc:   'Acciones y cripto pueden subir mucho, pero también caer. Invierte aquí solo lo que no necesitarás a corto plazo y te haga sentir cómodo.',
    });
  }

  // 4. Refuerzo positivo: fondo completo y portafolio diversificado.
  const diversificado = porTipo.length >= 2 && (porTipo[0]?.pct ?? 100) < UMBRAL_CONCENTRACION_PCT;
  if (fondoCompletado && diversificado) {
    nudges.push({
      id:     'base-sana',
      nivel:  'nudge-success',
      icono:  '🌟',
      titulo: 'Vas por buen camino',
      desc:   'Tu fondo de emergencia está completo y tu portafolio está diversificado. Esa es una base financiera sólida.',
    });
  }

  return nudges;
}

// ── LOS TRES MOMENTOS (DIS.17) ───────────────────────────────────


/**
 * Qué es cada tipo de inversión, en una frase. Solo se muestra en el momento 1,
 * cuando hay una sola inversión registrada, y desaparece después: una
 * explicación que se repite para siempre deja de educar y pasa a ser ruido.
 */
export const EXPLICACION_TIPO = {
  CDT:      'Un CDT es dinero que le prestas al banco por un plazo fijo. Sabes desde el primer día cuánto te va a devolver, y no puedes sacarlo antes sin perder la ganancia.',
  Fondo:    'Un fondo reúne el dinero de muchas personas y lo invierte por ti. No te promete una cifra exacta, pero suele moverse menos que las acciones.',
  Acciones: 'Al comprar acciones te vuelves dueño de un pedazo de una empresa. Puede subir o bajar, y nadie te garantiza cuánto.',
  Cripto:   'Las criptomonedas suben y bajan mucho en poco tiempo. Nadie responde por su precio, así que aquí solo va dinero que puedas dejar quieto. Las atadas al peso o al dólar no buscan subir, y tampoco tienen el seguro de depósito de una cuenta de ahorros.',
  Otro:     'Registraste una inversión por fuera de los tipos que Finko conoce. Los cálculos usan la tasa y el plazo que escribiste.',
};

/**
 * El rasgo de cada tipo en dos o tres palabras: qué esperar de ese dinero.
 * Es la leyenda del gráfico, donde la lista de porcentajes tenía sentido
 * pedagógico solo si cada parte decía qué es.
 */
export const RASGO_TIPO = {
  CDT:      'plazo fijo',
  Fondo:    'riesgo bajo',
  Acciones: 'sube o baja',
  Cripto:   'sube o baja',
  Otro:     '',
};

/** @param {string} tipo @returns {string} '' si el tipo no tiene rasgo propio. */
export function rasgoTipo(tipo) {
  return RASGO_TIPO[tipo] ?? '';
}

/** @param {string} tipo @returns {string} explicación del instrumento. */
export function explicacionTipo(tipo) {
  return EXPLICACION_TIPO[tipo] ?? EXPLICACION_TIPO.Otro;
}

/**
 * Fecha en la que vence una inversión: `fechaInicio` más `plazoMeses`, con el
 * día acotado al último del mes destino (31 ene + 1 mes = 28/29 feb), mismo
 * criterio que `_addMeses` de `infra/vencimientos.js`.
 *
 * @param {{fechaInicio:string, plazoMeses:number}} inv
 * @returns {string|null} 'YYYY-MM-DD', o null si no hay plazo o fecha válida.
 */
export function fechaVencimientoInversion(inv) {
  const plazo  = Number(inv?.plazoMeses);
  const inicio = String(inv?.fechaInicio ?? '').trim();
  if (!Number.isFinite(plazo) || plazo <= 0) return null;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(inicio)) return null;

  const [anio, mes, dia] = inicio.split('-').map(Number);
  const base   = new Date(anio, mes - 1 + plazo, 1);
  const ultimo = new Date(base.getFullYear(), base.getMonth() + 1, 0).getDate();
  const fin    = new Date(base.getFullYear(), base.getMonth(), Math.min(dia, ultimo));
  return `${fin.getFullYear()}-${String(fin.getMonth() + 1).padStart(2, '0')}-${String(fin.getDate()).padStart(2, '0')}`;
}

/**
 * Si su plazo ya pasó (BUG-047). El día en que vence todavía no.
 *
 * @param {object} inv
 * @param {string} hoyISO 'YYYY-MM-DD'
 * @returns {boolean}
 */
export function yaVencio(inv, hoyISO) {
  const vence = fechaVencimientoInversion(inv);
  return vence !== null && vence < hoyISO;
}

/** Cómo se nombra en una frase: sin un nombre propio se lee "Tu CDT". */
export function nombreDeInversion({ nombre, tipo } = {}) {
  return /^cdt$/i.test(nombre || tipo || '') ? 'Tu CDT' : nombre || tipo || 'Tu inversión';
}

/**
 * El momento en el que está el usuario (DIS.17, arquitectura O).
 *
 * La cabecera de la sección deja de ser un total y pasa a ser la etapa: lo que
 * se enseña cambia cuando el usuario cambia. Con una inversión la sección
 * explica qué compró; con dos o más muestra el conjunto y de qué está hecho.
 *
 * Los nudges no se apilan: se absorben aquí. La concentración y el refuerzo
 * positivo entran en la frase del momento, y el del fondo de emergencia sale
 * como `aviso` porque además cambia la acción principal.
 *
 * @param {Array} inversiones
 * @param {{ fondoActivo?: boolean, fondoCompletado?: boolean }} [contexto]
 * @returns {{
 *   numero: number, chip: string, titulo: string, frase: string,
 *   anticipoKicker: string, anticipo: string, accion: string,
 *   aviso: {id:string, nivel:string, titulo:string, desc:string} | null,
 * } | null} null si no hay ninguna inversión con monto.
 */
export function momentoInversion(inversiones, contexto = {}) {
  // El corte entre "la primera" y "el conjunto" vive en `infra/portafolio.js`
  // desde ARQ.1c: la casa de Ahorro lo necesita para su carril y ADN #10 le
  // impide importar este dominio. Acá queda lo que sí es de la sección: las
  // frases, el anticipo y la acción de cada momento.
  const etapa = etapaDePortafolio(inversiones);
  if (etapa === null) return null;
  const lista = etapa.activas;

  const nudges = detectarNudgesInversion(lista, contexto);
  const aviso  = nudges.find(n => n.id === 'fondo-primero' || n.id === 'fondo-incompleto') ?? null;

  if (etapa.numero === 1) {
    return {
      numero:         etapa.numero,
      // Ficha 13 (N1): la cabecera nombra la etapa en vez de contarla. El
      // contador decia "Momento N de 3" y ese 3 era inalcanzable: el numero
      // sale de `etapaDePortafolio()`, que devuelve 1 o 2 y nunca mas. El chip
      // pasa a decir de que esta hecha la etapa, que es un dato verdadero.
      etapa:          'Aprendiendo',
      chip:           '1 inversión',
      titulo:         'Diste tu primer paso',
      frase:          explicacionTipo(lista[0].tipo),
      anticipoKicker: 'Siguiente momento',
      anticipo:       'Cuando tengas dos o más inversiones distintas, vas a ver cómo se reparte el riesgo entre ellas.',
      accion:         'Registrar otra inversión',
      aviso,
    };
  }

  const porTipo     = calcularPorTipo(lista);
  const concentrado = nudges.find(n => n.id === 'concentracion') ?? null;
  const baseSana    = nudges.some(n => n.id === 'base-sana');

  let frase;
  if (concentrado && porTipo.length > 0) {
    frase = `El ${porTipo[0].pct}% de lo que tienes invertido está en ${porTipo[0].tipo}. Repartirlo entre varios tipos suaviza los altibajos: si a uno le va mal, no te afecta todo.`;
  } else {
    frase = `Tienes ${lista.length} inversiones repartidas en ${porTipo.length} tipos distintos. Eso reparte el riesgo: si a uno le va mal, no te afecta todo.`;
    if (baseSana) frase += ' Con tu fondo de emergencia completo, esa es una base sólida.';
  }

  const plural = n => (n === 1 ? '' : 'es');
  return {
    numero:         etapa.numero,
    etapa:          'Construyendo',
    chip:           `${lista.length} inversion${plural(lista.length)} · ${porTipo.length} tipo${porTipo.length === 1 ? '' : 's'}`,
    titulo:         'Estás construyendo patrimonio',
    frase,
    // El momento 3 no se puede prometer: necesita un dato que Finko no guarda.
    // El anticipo dice lo que sí es verdad hoy y no compromete una pantalla que
    // no existe.
    anticipoKicker: 'Lo que sigue',
    anticipo:       'Cada año que dejas quieta una inversión, el pedazo que pone el tiempo se hace más grande. Ese es el interés compuesto, y solo se ve con paciencia.',
    accion:         'Registrar una inversión',
    aviso,
  };
}
