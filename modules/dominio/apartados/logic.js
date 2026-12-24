/**
 * apartados/logic.js - funciones puras del dominio de apartados.
 *
 * Un "apartado" es un sobre donde el usuario reúne dinero, poco a poco, para un
 * gasto previsible (SOAT, impuestos, productos personales, vacaciones). A
 * diferencia de una Meta (un objetivo único como un viaje), el apartado existe
 * para prepararse ante gastos que de otro modo llegarían como una emergencia.
 *
 * El valor central es `calcularAporteSugerido`: dado el faltante, la fecha en
 * que se necesita y cada cuánto cobra el usuario, dice cuánto separar por
 * periodo ("aparta $30.000 por quincena").
 *
 * Sin DOM. Sin S directo. Testeable en Node/Vitest sin mocks de navegador.
 *
 * El ritmo de aporte (cada cuánto cobra el usuario y cuánto le toca por
 * período) ya no vive aquí: es del motor compartido `infra/vencimientos.js`
 * (MC.13b, ADR 041). Antes estaba duplicado carácter por carácter en
 * `metas/logic.js`, porque ADN #10 impide que un dominio importe a otro; la
 * copia única vive en infra, que sí pueden importar los dos.
 */

import {
  FRECUENCIAS_APORTE,
  aportePorPeriodo,
  etiquetaPeriodo,
  frecuenciaPrincipalIngresos,
} from '../../infra/vencimientos.js';
import { diasHastaFecha, gastoDeBolsaUsada, planDeReferencia, progresoDeBolsa, ordenarBolsasPorFecha } from '../../infra/bolsas.js';
import { leerGuardadoEn } from '../../infra/guardado-en.js';

// ── CONSTANTES ───────────────────────────────────────────────────

export { FRECUENCIAS_APORTE, etiquetaPeriodo, frecuenciaPrincipalIngresos };

// El plan de aportes y su medida de días viven en `infra/bolsas.js` desde
// DIS.19: la casa de Ahorro dibuja la línea del plan en su carril de Apartados
// y necesita el mismo cálculo. Se re-exportan con el nombre que este dominio ya
// usaba, así que ni las vistas ni los tests cambian de importación.
export { diasHastaFecha, planDeReferencia };

/**
 * Plantillas de gastos previsibles frecuentes en Colombia, para que el usuario
 * cree un apartado de un toque sin escribir el nombre. El fondo de emergencia
 * se omite a propósito: ya vive en el dominio Ahorro. Curado por la taxonomía
 * CAT.1 (validada 2026-07-13, ver ADR 014): "Vacaciones" sale (objetivo grande
 * de largo plazo, vive en `CATEGORIAS_META`); "Matrícula o semestre" se divide
 * en "Matrícula escolar" (colegio, esporádico) y el semestre universitario,
 * que se planea como Meta; entran Veterinario, Mantenimiento del hogar, Seguro
 * del hogar y Reparaciones inesperadas; "Útiles escolares" se amplía a
 * "Útiles y uniformes".
 *
 * AHO.4f (ADR 216 D10, ADR 023): cada plantilla lleva un ícono de Finko, no
 * un emoji; se guarda su nombre (`c-carro`). Los emoji ya guardados se
 * siguen leyendo (`_iconoApartado()`, `detalle.js`).
 */
export const PLANTILLAS_APARTADO = [
  { nombre: 'SOAT',                        icono: 'c-carro' },
  { nombre: 'Revisión técnico-mecánica',   icono: 'i-check-circle' },
  { nombre: 'Mantenimiento del vehículo',  icono: 'i-key' },
  { nombre: 'Impuestos',                   icono: 'c-recibo' },
  { nombre: 'Impuesto predial',            icono: 'c-edificio' },
  { nombre: 'Arriendo',                    icono: 'c-hogar' },
  { nombre: 'Mercado',                     icono: 'c-mercado' },
  { nombre: 'Alimento para mascotas',      icono: 'c-mascotas' },
  { nombre: 'Arena para gatos',            icono: 'c-mascotas' },
  { nombre: 'Veterinario',                 icono: 'c-salud' },
  { nombre: 'Aseo personal',               icono: 'c-cuidado' },
  { nombre: 'Aseo del hogar',              icono: 'c-hogar' },
  { nombre: 'Ropa y zapatos',              icono: 'c-ropa' },
  { nombre: 'Útiles y uniformes',          icono: 'c-birrete' },
  { nombre: 'Matrícula escolar',           icono: 'c-libro' },
  { nombre: 'Mantenimiento del hogar',     icono: 'i-ajustes' },
  { nombre: 'Seguro del hogar',            icono: 'c-escudo' },
  { nombre: 'Reparaciones inesperadas',    icono: 'c-paraguas' },
  { nombre: 'Renovación de documentos',    icono: 'i-doc' },
  { nombre: 'Regalos',                     icono: 'c-regalo' },
  { nombre: 'Cumpleaños',                  icono: 'c-torta' },
  { nombre: 'Navidad',                     icono: 'i-star' },
];

/**
 * Las 6 plantillas que quedan a la vista al abrir el formulario (T4, hallazgo
 * A8, decisión V3). Las demás siguen disponibles, plegadas en el
 * `.form-details` que el mismo formulario ya usa para la recurrencia: veinte
 * chips medían 420px, el 34% de un formulario de 1.235px dentro de una hoja de
 * 776px, y empujaban "¿Cuánto necesitas reunir?" al borde del pliegue.
 * El catálogo completo no cambia: esto es composición, no curaduría.
 */
export const PLANTILLAS_APARTADO_FRECUENTES = [
  'Aseo personal',
  'Aseo del hogar',
  'Ropa y zapatos',
  'Regalos',
  'SOAT',
  'Útiles y uniformes',
];

/** Icono por defecto cuando el usuario no elige uno. */
export const ICONO_APARTADO_DEFAULT = '📦';

/**
 * Presets de periodo de recurrencia (cada cuántos meses se repite el gasto).
 * El SOAT y los impuestos suelen ser anuales; el mercado, mensual.
 */
export const PERIODOS_RECURRENCIA = [
  { meses: 1,  etiqueta: 'Cada mes' },
  { meses: 3,  etiqueta: 'Cada 3 meses' },
  { meses: 6,  etiqueta: 'Cada 6 meses' },
  { meses: 12, etiqueta: 'Cada año' },
];

/** Periodo por defecto para un apartado recurrente (anual: SOAT, impuestos). */
export const PERIODO_RECURRENCIA_DEFAULT = 12;

/**
 * Días que definen "próximo" en toda la sección (T7, hallazgo A3, regla R25).
 *
 * Antes había dos umbrales para el mismo concepto: el aviso de proximidad
 * entraba a 60 días y el badge de la fila solo a 30. Un apartado a 45 días se
 * contaba en "y 2 apartados más con fecha próxima" y su fila no mostraba
 * ninguna señal: el usuario que bajaba a buscarlo no lo encontraba. Un umbral,
 * un concepto: lo consumen `apartadosProximos()` y el badge de la fila.
 */
export const DIAS_PROXIMO = 30;

// ── CONSULTAS ────────────────────────────────────────────────────

/**
 * Filtra los apartados que siguen teniendo dinero o esperándolo: los que
 * muestra la lista y los que suman en "Lo que tienes".
 *
 * Uno completo sigue activo, se repita o no: ya reunió el dinero y espera que
 * la persona lo use (ADR 295 D1). El que no se repite sale con "Ya la usé"
 * (`usadaEl`); el que se repite nunca sale, empieza otro ciclo.
 *
 * @param {import('../../core/state.js').Apartado[]} apartados
 */
export function apartadosActivos(apartados) {
  return (apartados ?? []).filter(a => !a.usadaEl);
}

/**
 * True si el apartado ya reunió el dinero y está listo para usarse: después
 * se reinicia o, si no se repite, se cierra (`usarApartado`).
 * @param {import('../../core/state.js').Apartado} apartado
 */
export function estaListoParaReiniciar(apartado) {
  return !apartado?.usadaEl && calcularProgreso(apartado).completado === true;
}

/**
 * Devuelve los apartados activos cuya fecha objetivo vence dentro de
 * `diasUmbral` días (inclusive). Excluye los ya completados o listos para
 * reiniciar (que ya tienen el dinero). Ordena de más urgente a menos.
 *
 * @param {import('../../core/state.js').Apartado[]} apartados
 * @param {string}  hoyISO    YYYY-MM-DD.
 * @param {number}  [diasUmbral=DIAS_PROXIMO]
 * @returns {import('../../core/state.js').Apartado[]}
 */
export function apartadosProximos(apartados, hoyISO, diasUmbral = DIAS_PROXIMO) {
  return (apartados ?? [])
    .filter(a => {
      if (a.completado === true) return false;
      const dias = diasHastaFecha(a.fechaObjetivo, hoyISO);
      return dias !== null && dias >= 0 && dias <= diasUmbral;
    })
    .sort((a, b) => {
      const da = diasHastaFecha(a.fechaObjetivo, hoyISO) ?? Infinity;
      const db = diasHastaFecha(b.fechaObjetivo, hoyISO) ?? Infinity;
      return da - db;
    });
}

/**
 * Reparte las reservas activas en los cuatro grupos que la lista pinta, cada
 * uno por lo que pide (ficha 10 de la auditoría móvil, hallazgo V1):
 *
 * 1. **`listas`**: ya reunieron el dinero y esperan un toque. Van **primero**,
 *    al revés que las metas cumplidas de la ficha 09: aquella era historia y
 *    esta es lo único que se puede cerrar hoy. `apartadosActivos()` las
 *    mantiene vivas justamente para eso, y enterrarlas es como se acaba
 *    pagando el SOAT dos veces.
 * 2. **`proximas`**: vencen dentro de `diasUmbral`. Es **el mismo conjunto que
 *    cuenta el aviso** de proximidad, con el mismo umbral, así que el divisor
 *    y el aviso no pueden discrepar.
 * 3. **`adelante`**: tienen fecha y están fuera del umbral.
 * 4. **`sinFecha`**: no piden dinero, piden una fecha (regla R57).
 *
 * El defecto que corrige: `renderListaApartados()` pintaba `activos.map(...)`
 * y `apartadosActivos()` es un `filter` sin `sort`, así que la lista salía en
 * orden de creación. Peor que en Metas, porque **el ordenador ya existía en
 * este archivo** (`apartadosProximos()` ordena por urgencia) y la doc del
 * aviso da por hecho que la lista lo aplica: "con la lista ordenada por
 * urgencia, el primero es el que apura". No lo estaba, así que el aviso
 * contaba reservas que no nombraba y no tenía dónde aterrizar.
 *
 * Una reserva **ya vencida** (días negativos) entra en `proximas`, no en un
 * grupo propio: lo que ya se cobró es al menos tan urgente como lo que se
 * cobra mañana, y el orden ascendente la deja arriba.
 *
 * El comparador de la sección no se toca: comparte el mismo array que la
 * lista, así que sus columnas siguen a este orden sin cambiarle una línea
 * (hallazgo V3).
 *
 * @param {import('../../core/state.js').Apartado[]} apartados
 * @param {string} hoyISO YYYY-MM-DD.
 * @param {number} [diasUmbral=DIAS_PROXIMO]
 * @returns {{ listas: object[], proximas: object[], adelante: object[], sinFecha: object[] }}
 */
export function agruparApartadosPorUrgencia(apartados, hoyISO, diasUmbral = DIAS_PROXIMO) {
  const activos = apartadosActivos(apartados);

  const listas = activos.filter(a => estaListoParaReiniciar(a));
  const resto  = activos.filter(a => !estaListoParaReiniciar(a));

  // Misma pieza de infra que ordena la lista de Metas (ficha 09): el orden por
  // fecha de una bolsa es uno solo, y cada dominio le pasa el nombre de su
  // campo.
  const { conFecha, sinFecha } = ordenarBolsasPorFecha(resto, 'fechaObjetivo');

  const proximas = [];
  const adelante = [];
  for (const a of conFecha) {
    const dias = diasHastaFecha(a.fechaObjetivo, hoyISO);
    if (dias !== null && dias <= diasUmbral) proximas.push(a);
    else adelante.push(a);
  }

  return { listas, proximas, adelante, sinFecha };
}

/**
 * Calcula el progreso de un apartado.
 *
 * Envoltorio de `progresoDeBolsa` (ARQ.1a) con los campos de este dominio: el
 * cálculo es el mismo de las cuatro bolsas y su copia única vive en infra.
 *
 * @param {import('../../core/state.js').Apartado} apartado
 * @returns {{ porcentaje: number, faltante: number, completado: boolean }}
 */
export function calcularProgreso(apartado) {
  return progresoDeBolsa(apartado?.montoObjetivo, apartado?.montoActual);
}

/**
 * Calcula cuánto debería apartar el usuario por periodo para reunir el faltante
 * antes de la fecha objetivo, según su frecuencia de aporte.
 *
 * Envoltorio del motor (`aportePorPeriodo`, MC.13b) con el vocabulario de este
 * dominio: aporta el faltante del apartado y su fecha objetivo, y devuelve el
 * resultado con los nombres que ya usan la vista y los mensajes.
 *
 * Devuelve `null` cuando no hay nada que sugerir:
 *   - el apartado ya está completo (faltante <= 0), o
 *   - no hay fecha objetivo (sin plazo no hay ritmo), o
 *   - la fecha ya pasó (dias <= 0).
 *
 * @param {import('../../core/state.js').Apartado} apartado
 * @param {string} hoyISO - YYYY-MM-DD (día de referencia, inyectable).
 * @returns {{
 *   aportePorPeriodo: number,
 *   numPeriodos: number,
 *   frecuencia: string,
 *   etiquetaPeriodo: string,
 *   dias: number,
 * } | null}
 */
export function calcularAporteSugerido(apartado, hoyISO) {
  const { faltante } = calcularProgreso(apartado);
  const r = aportePorPeriodo(faltante, apartado?.fechaObjetivo, apartado?.frecuenciaAporte, hoyISO);
  if (!r) return null;

  return {
    aportePorPeriodo: r.montoPorPeriodo,
    numPeriodos:      r.numPeriodos,
    frecuencia:       r.frecuencia,
    etiquetaPeriodo:  r.etiqueta,
    dias:             r.dias,
  };
}

/**
 * Etiqueta legible de cada cuánto se repite un apartado recurrente.
 * @param {number} meses
 * @returns {string} ej. "cada año", "cada 3 meses".
 */
export function etiquetaPeriodoMeses(meses) {
  if (meses === 1)  return 'cada mes';
  if (meses === 12) return 'cada año';
  return `cada ${meses} meses`;
}

// ── RECURRENCIA ──────────────────────────────────────────────────

/**
 * Suma `meses` a una fecha YYYY-MM-DD, recortando al último día del mes cuando
 * el día original no existe en el mes destino (ej. 31 de enero + 1 mes → 28/29
 * de febrero, no el 3 de marzo que daría el overflow de Date).
 *
 * @param {string} fechaISO - YYYY-MM-DD.
 * @param {number} meses - número de meses a sumar (entero positivo).
 * @returns {string|null} nueva fecha YYYY-MM-DD, o null si la entrada es inválida.
 */
export function avanzarMeses(fechaISO, meses) {
  if (!fechaISO || !/^\d{4}-\d{2}-\d{2}$/.test(fechaISO)) return null;
  if (!Number.isInteger(meses) || meses <= 0) return null;

  const [anio, mes, dia] = fechaISO.split('-').map(Number);
  const indiceMesDestino = (mes - 1) + meses;
  const anioDestino = anio + Math.floor(indiceMesDestino / 12);
  const mesDestino  = ((indiceMesDestino % 12) + 12) % 12; // 0-11

  // Día 0 del mes siguiente = último día del mes destino.
  const ultimoDia = new Date(anioDestino, mesDestino + 1, 0).getDate();
  const diaDestino = Math.min(dia, ultimoDia);

  const mm = String(mesDestino + 1).padStart(2, '0');
  const dd = String(diaDestino).padStart(2, '0');
  return `${anioDestino}-${mm}-${dd}`;
}

/**
 * Reinicia el ciclo de un apartado recurrente: el usuario ya usó el dinero (pagó
 * el SOAT, los impuestos) y el apartado vuelve a empezar para el próximo periodo.
 *
 * - Conserva el excedente sobre el objetivo (si reunió de más, no se pierde).
 * - Vuelve a `completado: false`.
 * - Avanza `fechaObjetivo` por `periodoMeses` hasta que quede en el futuro (cubre
 *   el caso de reiniciar mucho después del vencimiento).
 * - Anota `fechaInicioPlan` (DIS.15): el ciclo nuevo arranca hoy, así que el
 *   plan de referencia se mide desde aquí y no desde que se creó el apartado.
 *   Sin esta anotación, `planDeReferencia()` diría "8 de 8 aportes" para
 *   siempre en cuanto el apartado cumpliera un ciclo.
 *
 * No-op (devuelve el apartado intacto) si no es recurrente.
 *
 * @param {import('../../core/state.js').Apartado} apartado
 * @param {string} hoyISO - YYYY-MM-DD (día de referencia, inyectable).
 * @returns {import('../../core/state.js').Apartado}
 */
export function reiniciarCiclo(apartado, hoyISO) {
  if (!apartado || apartado.recurrente !== true) return apartado;

  const periodoMeses = Number(apartado.periodoMeses) > 0
    ? Number(apartado.periodoMeses)
    : PERIODO_RECURRENCIA_DEFAULT;

  // Base del avance: la fecha objetivo actual, o hoy si no tiene.
  let nuevaFecha = apartado.fechaObjetivo && /^\d{4}-\d{2}-\d{2}$/.test(apartado.fechaObjetivo)
    ? apartado.fechaObjetivo
    : hoyISO;

  // Avanzar al menos un periodo, y seguir avanzando hasta superar hoy.
  do {
    nuevaFecha = avanzarMeses(nuevaFecha, periodoMeses);
  } while (nuevaFecha && diasHastaFecha(nuevaFecha, hoyISO) <= 0);

  const excedente = Math.max(0, (Number(apartado.montoActual) || 0) - (Number(apartado.montoObjetivo) || 0));

  return {
    ...apartado,
    montoActual:    excedente,
    completado:     false,
    fechaObjetivo:  nuevaFecha,
    fechaInicioPlan: hoyISO,
  };
}

/**
 * Cómo queda un apartado al usarlo (ADR 295 D1): el que se repite empieza otro
 * ciclo (`reiniciarCiclo`) y el que no, se cierra ese día con todo lo que
 * tenía. `liberado` es lo que se usó.
 *
 * @param {import('../../core/state.js').Apartado} apartado
 * @param {string} hoyISO - YYYY-MM-DD.
 * @returns {{ despues: import('../../core/state.js').Apartado, liberado: number }}
 */
export function usarApartado(apartado, hoyISO) {
  const tenia = Number(apartado.montoActual) || 0;
  if (apartado.recurrente !== true) {
    return { despues: { ...apartado, usadaEl: hoyISO }, liberado: tenia };
  }
  const despues = reiniciarCiclo(apartado, hoyISO);
  return { despues, liberado: tenia - (Number(despues.montoActual) || 0) };
}

/**
 * El gasto que deja "Ya lo usé" en una reserva (`gastoDeBolsaUsada`).
 * @param {import('../../core/state.js').Apartado} apartado
 * @param {number} liberado COP que la reserva deja de tener.
 * @param {string} hoyISO YYYY-MM-DD.
 * @returns {Omit<import('../../core/state.js').Gasto, 'id'>|null}
 */
export function gastoDeReservaUsada(apartado, liberado, hoyISO) {
  return gastoDeBolsaUsada(apartado, liberado, hoyISO, 'apartadoId');
}

/**
 * AP.5: la recurrencia se activa/desactiva desde la tarjeta del apartado ya
 * creado, no desde el registro inicial. Activar fija `periodoMeses` en el
 * default anual si el apartado nunca tuvo uno (primera vez); desactivar
 * conserva el valor guardado, por si se reactiva después.
 * @param {import('../../core/state.js').Apartado} apartado
 * @returns {{ recurrente: boolean, periodoMeses: number|null }}
 */
export function alternarRecurrencia(apartado) {
  const activar = apartado?.recurrente !== true;
  return {
    recurrente:   activar,
    periodoMeses: activar ? (apartado?.periodoMeses ?? PERIODO_RECURRENCIA_DEFAULT) : (apartado?.periodoMeses ?? null),
  };
}

// ── VALIDACIÓN ───────────────────────────────────────────────────

/**
 * Valida los datos del formulario de apartado.
 * @param {Record<string, string>} datos
 * @returns {string[]} Mensajes de error (vacío = válido).
 */
export function validarApartado(datos) {
  const errores = [];

  if (!datos?.nombre?.trim()) {
    errores.push('Ponle un nombre para reconocerla.');
  }

  const objetivo = Number(datos?.montoObjetivo);
  if (!Number.isFinite(objetivo) || objetivo <= 0) {
    errores.push('Escribe cuánto necesitas reunir. Por ejemplo: 1.200.000');
  }

  // Fecha objetivo es opcional. Si viene, debe tener formato válido.
  if (datos?.fechaObjetivo?.trim() && !/^\d{4}-\d{2}-\d{2}$/.test(datos.fechaObjetivo.trim())) {
    errores.push('Elige para cuándo lo necesitas con el calendario.');
  }

  // Frecuencia es opcional (default Mensual); si viene, debe ser válida.
  if (datos?.frecuenciaAporte && !FRECUENCIAS_APORTE.includes(datos.frecuenciaAporte)) {
    errores.push('Elige cada cuánto vas a aportar.');
  }

  // Recurrencia: si el apartado se repite, el periodo debe ser un entero > 0.
  if (_esRecurrente(datos?.recurrente)) {
    const periodo = Number(datos?.periodoMeses);
    if (!Number.isInteger(periodo) || periodo <= 0) {
      errores.push('Indica cada cuántos meses se repite la reserva.');
    }
  }

  return errores;
}

/**
 * Interpreta el valor de "recurrente" del formulario. Un checkbox HTML envía
 * 'on' cuando está marcado y no envía la clave cuando no lo está; también
 * aceptamos booleanos por si llega desde código.
 * @param {unknown} valor
 * @returns {boolean}
 */
function _esRecurrente(valor) {
  return valor === true || valor === 'on' || valor === 'true' || valor === '1';
}

/**
 * Valida el monto de un aporte a un apartado existente.
 * @param {string|number} monto
 * @returns {string[]}
 */
export function validarAbonoApartado(monto) {
  const n = Number(monto);
  if (!Number.isFinite(n) || n <= 0) {
    return ['Escribe cuánto aportas. Por ejemplo: 100.000'];
  }
  return [];
}

// ── TRANSFORMACIÓN ───────────────────────────────────────────────

/**
 * Convierte datos crudos del formulario al shape de S.apartados.
 * Asume que los datos ya pasaron `validarApartado()`.
 *
 * EDIT.1: `apartadoExistente` (opcional) distingue crear de editar. El form de
 * edición no toca `montoActual` (el histórico de aportes se conserva tal
 * cual, patrón P3) ni `recurrente`/`periodoMeses` (viven en un toggle propio,
 * `alternarRecurrencia`, fuera de este formulario): los dos se preservan del
 * registro existente. `completado` sí se recalcula, porque cambiar el
 * objetivo puede cruzar el umbral de cumplimiento con el mismo acumulado.
 *
 * @param {Record<string, string>} datos
 * @param {import('../../core/state.js').Apartado|null} [apartadoExistente] modo edición si se pasa.
 */
export function normalizarApartado(datos, apartadoExistente = null) {
  const frecuencia = FRECUENCIAS_APORTE.includes(datos.frecuenciaAporte)
    ? datos.frecuenciaAporte
    : 'Mensual';

  const montoActual = apartadoExistente ? (apartadoExistente.montoActual ?? 0) : 0;
  const recurrente   = apartadoExistente ? apartadoExistente.recurrente === true : _esRecurrente(datos.recurrente);
  const periodoMeses = apartadoExistente
    ? (apartadoExistente.periodoMeses ?? null)
    : (recurrente ? (Number(datos.periodoMeses) > 0 ? Number(datos.periodoMeses) : PERIODO_RECURRENCIA_DEFAULT) : null);

  const montoObjetivo = Number(datos.montoObjetivo);
  const { completado } = calcularProgreso({ montoObjetivo, montoActual });

  return {
    nombre:           datos.nombre.trim(),
    icono:            datos.icono?.trim() || ICONO_APARTADO_DEFAULT,
    montoObjetivo,
    montoActual,
    fechaObjetivo:    datos.fechaObjetivo?.trim() || null,
    frecuenciaAporte: frecuencia,
    recurrente,
    periodoMeses,
    nota:             datos.nota?.trim() || '',
    // AH.9 (ADR 174 D2): dónde está, solo referencia.
    guardadoEn:       leerGuardadoEn(datos),
    completado,
  };
}
