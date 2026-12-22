/**
 * semana.js - "Tu semana con Tino" (SEM.1,
 * [ADR 269](../../docs/DECISIONS/269-tu-semana-con-tino.md)).
 *
 * Qué pasó la semana pasada (de lunes a domingo), qué salió bien y qué se
 * puede cuidar en esta. Puro: la pantalla vive en `ui/semana.js`.
 */

import { fechaLocalISO } from './utils.js';
import { caracterDeGasto } from './hormiga.js';
import { vencimientoDeCadaPago } from './vencimientos.js';
import { pagosPendientesDelMes } from './estado-obligacion.js';
import { esDelDiaADia } from '../dominio/gastos/logic.js';
import { compromisosProximos } from '../dominio/compromisos/logic.js';

/** Con menos gastos anotados, una semana no se resume ni se compara. */
export const MINIMO_GASTOS_SEMANA = 3;

/** La tarjeta sale de lunes a miércoles. */
const _DIAS_A_LA_VISTA = 3;

/** Lo más que se ofrece cuidar. */
const _MAX_OPCIONES = 2;

const _DIA_MS = 86_400_000;
const _utc = (iso) => Date.parse(`${iso}T00:00:00Z`);
const _mas = (iso, dias) => new Date(_utc(iso) + dias * _DIA_MS).toISOString().slice(0, 10);

/** Días desde el lunes: 0 el lunes, 6 el domingo. */
const _desdeElLunes = (iso) => (new Date(_utc(iso)).getUTCDay() + 6) % 7;

/** El lunes de la semana de `iso`. */
export const lunesDe = (iso) => _mas(iso, -_desdeElLunes(iso));

const _monto = (x) => Number(x?.monto) || 0;
const _suma = (lista) => lista.reduce((a, x) => a + _monto(x), 0);
const _entre = (lista, desde, hasta) => (lista ?? []).filter((x) => {
  const dia = String(x?.fecha ?? '').slice(0, 10);
  return dia >= desde && dia <= hasta;
});

/** Totales por categoría, de mayor a menor. */
function _porCategoria(gastos) {
  const totales = new Map();
  for (const g of gastos) {
    const categoria = g.categoria || 'Otros';
    totales.set(categoria, (totales.get(categoria) ?? 0) + _monto(g));
  }
  return [...totales].map(([categoria, total]) => ({ categoria, total })).sort((a, b) => b.total - a.total);
}

const _totalDe = (categorias, nombre) => categorias.find(c => c.categoria === nombre)?.total ?? 0;

/**
 * El día a día de la semana pasada: sin pagos de fijos ni de deudas, como la
 * tarjeta de Día a día.
 *
 * @param {object[]} gastos
 * @param {string} hoyISO
 * @returns {null | { total: number, anterior: number|null, dias: number[], diasAnotados: number,
 *   mayor: { dia: number, total: number, categoria: string, parte: number },
 *   subio: { categoria: string, delta: number }|null,
 *   categorias: Array<{ categoria: string, total: number }> }}
 *   `null` con muy pocos gastos. `anterior` es `null` si la semana de antes
 *   tampoco alcanza para comparar. `mayor.dia`: 0 el lunes.
 */
export function resumenSemana(gastos, hoyISO) {
  const desde = _mas(lunesDe(hoyISO), -7);
  const diarios = (gastos ?? []).filter(g => esDelDiaADia(g) && _monto(g) > 0);
  const semana = _entre(diarios, desde, _mas(desde, 6));
  if (semana.length < MINIMO_GASTOS_SEMANA) return null;

  const porDia = Array.from({ length: 7 }, (_, i) => _entre(semana, _mas(desde, i), _mas(desde, i)));
  const dias = porDia.map(_suma);
  const dia = dias.indexOf(Math.max(...dias));
  const [masFuerte] = _porCategoria(porDia[dia]);

  const categorias = _porCategoria(semana);
  const previa = _entre(diarios, _mas(desde, -7), _mas(desde, -1));
  const comparable = previa.length >= MINIMO_GASTOS_SEMANA;
  const antes = _porCategoria(previa);
  const [subida] = categorias
    .map(c => ({ categoria: c.categoria, delta: c.total - _totalDe(antes, c.categoria) }))
    .sort((a, b) => b.delta - a.delta);

  return {
    total: _suma(semana),
    anterior: comparable ? _suma(previa) : null,
    dias,
    diasAnotados: dias.filter(Boolean).length,
    mayor: { dia, total: dias[dia], categoria: masFuerte.categoria, parte: masFuerte.total / dias[dia] },
    subio: comparable && subida.delta > 0 ? subida : null,
    categorias,
  };
}

/** Los pagos de la semana pasada que salieron en su fecha o antes. */
function _pagosATiempo(state, desde, hasta) {
  const gastos = state.gastos ?? [];
  return (state.compromisos ?? []).flatMap((c) => {
    const vence = vencimientoDeCadaPago(c, gastos);
    const pagos = _entre(gastos, desde, hasta).filter((g) => {
      const v = vence.get(g.id)?.vence;
      return g.compromisoId === c.id && !g.consumoTC && v && String(g.fecha).slice(0, 10) <= v;
    });
    return pagos.length ? [{ nombre: c.descripcion, monto: _suma(pagos) }] : [];
  });
}

/** Lo guardado la semana pasada, por meta, reserva o fondo. */
function _guardado(state, desde, hasta) {
  const bolsas = [...(state.metas ?? []), ...(state.apartados ?? [])]
    .map(b => ({ nombre: b.nombre, monto: _suma(_entre(b.aportes, desde, hasta)) }));
  const fondo = { nombre: 'tu fondo de emergencia', monto: _suma(_entre(state.ahorro?.aportes, desde, hasta)) };
  return [...bolsas, fondo].filter(b => b.monto > 0);
}

/**
 * Cómo le fue con lo que eligió cuidar el lunes pasado; `null` si no eligió.
 * @param {object} state
 * @param {ReturnType<typeof resumenSemana>} resumen
 * @param {string} hoyISO
 * @returns {null | { categoria: string, antes: number, ahora: number|null, logrado: boolean }}
 *   `ahora` es `null` si la semana tuvo muy pocos gastos para saberlo.
 */
export function comoTeFue(state, resumen, hoyISO) {
  const c = state.config?.semanaCuidar;
  if (!c?.categoria || c.desde !== _mas(lunesDe(hoyISO), -7)) return null;
  const antes = Number(c.base) || 0;
  const ahora = resumen ? _totalDe(resumen.categorias, c.categoria) : null;
  return { categoria: c.categoria, antes, ahora, logrado: ahora !== null && ahora < antes };
}

/**
 * Lo que salió bien, con hechos: pagos a tiempo, dinero guardado y días
 * anotados (desde tres).
 * @param {object} state
 * @param {ReturnType<typeof resumenSemana>} resumen
 * @param {string} hoyISO
 */
export function loBueno(state, resumen, hoyISO) {
  const desde = _mas(lunesDe(hoyISO), -7);
  const hasta = _mas(desde, 6);
  const fue = comoTeFue(state, resumen, hoyISO);
  return {
    cuidado: fue?.logrado ? fue : null,
    pagos: _pagosATiempo(state, desde, hasta),
    guardado: _guardado(state, desde, hasta),
    diasAnotados: (resumen?.diasAnotados ?? 0) >= 3 ? resumen.diasAnotados : 0,
  };
}

/**
 * Las categorías que se pueden cuidar: las que más pesaron y no son una
 * necesidad. "Otros" no dice qué cuidar.
 * @param {ReturnType<typeof resumenSemana>} resumen
 * @param {ReadonlyArray<object>} [personalizadas]
 */
export function opcionesParaCuidar(resumen, personalizadas = []) {
  return (resumen?.categorias ?? [])
    .filter(c => c.categoria !== 'Otros' && caracterDeGasto(c, personalizadas) !== 'necesidad')
    .slice(0, _MAX_OPCIONES);
}

/**
 * Lo que falta pagar hasta el domingo, con lo ya vencido primero.
 * @param {object} state
 * @param {string} hoyISO
 * @returns {Array<{ id: string, nombre: string, monto: number, dias: number }>}
 */
export function pagosDeLaSemana(state, hoyISO) {
  const { compromisos = [], gastos = [] } = state;
  const vencidos = pagosPendientesDelMes(compromisos, gastos, hoyISO.slice(0, 7), hoyISO)
    .map(p => ({ id: p.id, nombre: p.descripcion, monto: _monto(p), dias: Math.min(0, p.diasRestantes) }));
  const yaEstan = new Set(vencidos.map(p => p.id));
  const proximos = compromisosProximos(compromisos, 6 - _desdeElLunes(hoyISO), new Date(`${hoyISO}T12:00:00`), gastos)
    .filter(c => !yaEstan.has(c.id))
    .map(c => ({ id: c.id, nombre: c.descripcion, monto: Number(c.monto ?? c.cuotaMensual) || 0, dias: c.diasRestantes }));
  return [...vencidos, ...proximos];
}

/**
 * ¿Toca mostrar la semana? De lunes a miércoles, una vez, si hay algo que
 * contar. `config.semanaVista` guarda el lunes en que se atendió.
 * @param {object} state
 * @param {string} hoyISO
 * @returns {boolean}
 */
export function semanaPendiente(state, hoyISO) {
  if (_desdeElLunes(hoyISO) >= _DIAS_A_LA_VISTA) return false;
  const lunes = lunesDe(hoyISO);
  if (fechaLocalISO(state?.config?.semanaVista) === lunes) return false;
  if (!(state?.cuentas ?? []).some(c => c.activa !== false)) return false;
  if (!(state.gastos ?? []).some(g => String(g?.fecha ?? '') < lunes)) return false;
  return resumenSemana(state.gastos, hoyISO) !== null || pagosDeLaSemana(state, hoyISO).length > 0;
}
