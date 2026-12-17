/**
 * indicadores.js - IND.1 e IND.2 (ADR 224 y 225): los valores de Colombia que
 * cambian con el tiempo, al día sin que la persona los escriba.
 *
 * Un solo lugar decide qué se consulta y cuándo; las secciones solo leen lo
 * guardado. Cada consulta pasa por `fuentes.js` (espera máxima, tope por
 * sesión, pausa tras fallos e interruptor de Ajustes) y cada valor tiene un
 * respaldo: la última cifra guardada o la constante con fecha de
 * `core/constants.js`. Sin red, Finko sigue igual con lo último que tenía.
 *
 * - Dólar: la TRM del Banco de la República, una vez al día, por
 *   `cotizaciones.js` (la misma tasa que usan los gastos fijos en dólares).
 * - Salario mínimo y UVT: anuales, por decreto; viven en `constants.js` y los
 *   ingresos de salario mínimo se ponen al día solos (tesorería).
 * - Inflación (IND.2): la variación anual del IPC, mensual. Respaldo: el
 *   cierre de diciembre de `IPC_OBSERVADO_POR_ANIO`. Gana la más reciente.
 * - Tasa de usura (IND.2): la certificación de la Superfinanciera para el
 *   crédito de consumo y ordinario. **Sin respaldo a propósito** (decisión del
 *   usuario al reabrir el ADR 004, ADR 225): solo se usa la cifra oficial que llegó de
 *   la fuente y mientras esté vigente; si no hay, no hay aviso.
 *
 * Qué se guarda: `S.config.indicadores` (viaja con `config`):
 *   inflacion: { valor, periodo: 'YYYY-MM', fuente, consultada }
 *   usura:     { valor, desde: 'YYYY-MM-DD', hasta: 'YYYY-MM-DD', fuente, consultada }
 * `valor` es un decimal (0.053 = 5,3 %; la usura, efectiva anual).
 */

import { S } from '../core/state.js';
import { save } from '../core/storage.js';
import { ipcObservadoVigente } from '../core/constants.js';
import { actualizarCotizaciones, cotizacionDe, cotizacionValida } from './cotizaciones.js';
import { pedirFuente } from './fuentes.js';
import { fechaLegible, formateadorFecha } from './utils.js';
import { decimalCO } from './monedas.js';

/** La inflación y la usura no se vuelven a pedir antes de esto. */
export const HORAS_ENTRE_CONSULTAS = 12;

/**
 * Cómo se pide y se lee cada indicador:
 * `{ fuente, ruta: string | (ahora: number) => string, leer: (json) => objeto | null }`.
 * `fuente` es un id de `FUENTES` (`fuentes.js`); `leer` devuelve
 * `{ valor, periodo, fuente }` (inflación) o `{ valor, desde, hasta, fuente }`
 * (usura), o `null` si la respuesta no sirve.
 *
 * Sin adaptador no sale ningún pedido y queda el respaldo. Los dos están en
 * `null` hasta verificar el formato y el CORS de la fuente oficial desde un
 * entorno con acceso a ella (IND.2b, ADR 225 D6).
 */
export const ADAPTADORES = Object.freeze({
  inflacion: null,
  usura: null,
});

const _RX_PERIODO = /^\d{4}-(0[1-9]|1[0-2])$/;
const _RX_FECHA = /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/;

// ── PURAS ────────────────────────────────────────────────────────

/** 'YYYY-MM-DD' del día local de un instante en ms. */
function _diaLocal(ms) {
  const d = new Date(ms);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/** 'YYYY-MM' del mes anterior al de un instante: el último IPC que puede estar publicado. */
function _mesAnterior(ms) {
  const d = new Date(ms);
  const m = new Date(d.getFullYear(), d.getMonth() - 1, 1);
  return `${m.getFullYear()}-${String(m.getMonth() + 1).padStart(2, '0')}`;
}

/** ¿Se consultó hace menos de `HORAS_ENTRE_CONSULTAS`? */
function _consultadaHacePoco(g, ahora) {
  const antes = Date.parse(g?.consultada ?? '');
  return Number.isFinite(antes) && ahora - antes < HORAS_ENTRE_CONSULTAS * 3_600_000;
}

/**
 * ¿Sirve esta inflación? Un decimal entre -20 % y 100 % y un mes legible.
 * @param {object|null|undefined} i
 * @returns {boolean}
 */
export function inflacionValida(i) {
  const v = Number(i?.valor);
  return Boolean(i) && Number.isFinite(v) && v > -0.2 && v < 1 && _RX_PERIODO.test(String(i.periodo ?? ''));
}

/**
 * ¿Sirve esta tasa de usura? Efectiva anual entre 5 % y 100 % y una
 * vigencia de a lo sumo un trimestre, con `desde` antes de `hasta`.
 * @param {object|null|undefined} u
 * @returns {boolean}
 */
export function usuraValida(u) {
  const v = Number(u?.valor);
  if (!u || !Number.isFinite(v) || v < 0.05 || v > 1) return false;
  const desde = String(u.desde ?? '');
  const hasta = String(u.hasta ?? '');
  if (!_RX_FECHA.test(desde) || !_RX_FECHA.test(hasta) || desde > hasta) return false;
  const dias = (Date.parse(`${hasta}T12:00:00Z`) - Date.parse(`${desde}T12:00:00Z`)) / 86_400_000;
  return dias <= 92;
}

/**
 * ¿Toca pedir la inflación? Sin dato, o el guardado no es el del mes pasado
 * (el último que el DANE pudo publicar) y no se pidió hace poco.
 * @param {object|null} g lo guardado
 * @param {number} [ahora] ms
 * @returns {boolean}
 */
export function debeConsultarInflacion(g, ahora = Date.now()) {
  if (!inflacionValida(g)) return true;
  if (g.periodo >= _mesAnterior(ahora)) return false;
  return !_consultadaHacePoco(g, ahora);
}

/**
 * ¿Toca pedir la usura? Sin dato o con la certificación vencida, y no se
 * pidió hace poco. Una vigente no se vuelve a pedir.
 * @param {object|null} g lo guardado
 * @param {number} [ahora] ms
 * @returns {boolean}
 */
export function debeConsultarUsura(g, ahora = Date.now()) {
  if (usuraValida(g) && g.hasta >= _diaLocal(ahora)) return false;
  return !_consultadaHacePoco(g, ahora);
}

const MES_ANIO = formateadorFecha('es-CO', { month: 'long', year: 'numeric', timeZone: 'UTC' });

/** 'YYYY-MM' → 'noviembre de 2026'. */
function _mesAnio(periodo) {
  return MES_ANIO.format(new Date(`${periodo}-15T12:00:00Z`));
}

/** 0.0531 → '5,31 %'. */
export function textoPorcentaje(valor) {
  return `${decimalCO(Math.round(Number(valor) * 10_000) / 100, 2)} %`;
}

/**
 * De dónde viene la inflación, en palabras: "IPC a noviembre de 2026, DANE".
 * @param {object|null} i
 * @returns {string}
 */
export function textoInflacion(i) {
  return inflacionValida(i) ? `IPC a ${_mesAnio(i.periodo)}, DANE` : '';
}

/**
 * Cuándo rige la usura, en palabras: "Vigente en diciembre de 2026" si cubre
 * un mes entero, o "Vigente del 1 de oct al 31 de dic" si no.
 * @param {object|null} u
 * @returns {string}
 */
export function textoVigenciaUsura(u) {
  if (!usuraValida(u)) return '';
  const mismoMes = u.desde.slice(0, 7) === u.hasta.slice(0, 7);
  const finDeMes = _diaLocal(new Date(Number(u.hasta.slice(0, 4)), Number(u.hasta.slice(5, 7)), 0).getTime());
  if (mismoMes && u.desde.endsWith('-01') && u.hasta === finDeMes) return `Vigente en ${_mesAnio(u.desde.slice(0, 7))}`;
  return `Vigente del ${fechaLegible(u.desde)} al ${fechaLegible(u.hasta)}`;
}

// ── LO GUARDADO ──────────────────────────────────────────────────

function _registro() {
  if (!S.config) S.config = {};
  if (!S.config.indicadores || typeof S.config.indicadores !== 'object') S.config.indicadores = {};
  return S.config.indicadores;
}

/**
 * Guarda lo que llegó de la fuente. Lo que no es válido no reemplaza nada.
 * Una cifra más vieja que la guardada (otra fuente, una respuesta atrasada)
 * solo renueva `consultada`: la de la fuente sigue siendo la última vista.
 *
 * @param {'inflacion'|'usura'} id
 * @param {object} dato
 * @param {number} [ahora] ms
 * @returns {boolean} si quedó guardado un dato nuevo.
 */
export function guardarIndicador(id, dato, ahora = Date.now()) {
  const valida = id === 'inflacion' ? inflacionValida : id === 'usura' ? usuraValida : null;
  if (!valida || !valida(dato)) return false;
  const reg = _registro();
  const previo = reg[id];
  const consultada = new Date(ahora).toISOString();
  const clave = id === 'inflacion' ? 'periodo' : 'desde';
  if (valida(previo) && previo[clave] > dato[clave]) {
    reg[id] = { ...previo, consultada };
    save();
    return false;
  }
  reg[id] = id === 'inflacion'
    ? { valor: Number(dato.valor), periodo: dato.periodo, fuente: String(dato.fuente ?? ''), consultada }
    : { valor: Number(dato.valor), desde: dato.desde, hasta: dato.hasta, fuente: String(dato.fuente ?? ''), consultada };
  save();
  return true;
}

/**
 * La inflación anual para los cálculos (rentabilidad real de Inversiones):
 * la última que llegó de la fuente o, si es más vieja o no hay, el cierre de
 * diciembre de `constants.js` (`respaldo: true`).
 * @returns {{ valor: number, periodo: string, fuente: string, respaldo?: boolean }}
 */
export function inflacionHoy() {
  const g = S.config?.indicadores?.inflacion;
  const c = ipcObservadoVigente();
  const respaldo = { valor: c.valor, periodo: `${c.anio}-12`, fuente: 'DANE', respaldo: true };
  return inflacionValida(g) && g.periodo >= respaldo.periodo ? g : respaldo;
}

/**
 * La tasa de usura vigente hoy, o `null`. Sin respaldo: si la fuente no la
 * dio o la certificación guardada ya venció, no hay usura que mostrar.
 * @param {number} [ahora] ms
 * @returns {{ valor: number, desde: string, hasta: string, fuente: string }|null}
 */
export function usuraHoy(ahora = Date.now()) {
  const g = S.config?.indicadores?.usura;
  const dia = _diaLocal(ahora);
  return usuraValida(g) && g.desde <= dia && dia <= g.hasta ? g : null;
}

// ── CON RED ──────────────────────────────────────────────────────

/** Un indicador por su adaptador. `null` si no salió o no sirve. */
async function _consultar(adaptador, fetchFn, ahora) {
  const ruta = typeof adaptador.ruta === 'function' ? adaptador.ruta(ahora) : adaptador.ruta;
  const json = await pedirFuente(adaptador.fuente, ruta, { fetchFn, ahora, validar: (j) => adaptador.leer(j) !== null });
  return json === null ? null : adaptador.leer(json);
}

/** Pone al día un indicador si le toca y tiene adaptador. Nunca lanza. */
async function _actualizar(id, adaptador, debeConsultar, fetchFn, ahora) {
  if (!adaptador || !debeConsultar(S.config?.indicadores?.[id] ?? null, ahora)) return;
  try {
    const dato = await _consultar(adaptador, fetchFn, ahora);
    if (dato) guardarIndicador(id, dato, ahora);
  } catch { /* respuesta rara: queda lo guardado */ }
}

/**
 * Pone al día los indicadores que lo necesiten, todos a la vez. Nunca lanza:
 * lo que no se pudo consultar queda con su último valor.
 *
 * @param {{ fetchFn?: typeof fetch, ahora?: number, adaptadores?: typeof ADAPTADORES }} [opciones]
 * @returns {Promise<void>}
 */
export async function actualizarIndicadores({ fetchFn = globalThis.fetch, ahora = Date.now(), adaptadores = ADAPTADORES } = {}) {
  await Promise.all([
    actualizarCotizaciones(['USD'], { fetchFn, ahora }).catch(() => { /* sin red o fuente caída: queda lo guardado */ }),
    _actualizar('inflacion', adaptadores.inflacion, debeConsultarInflacion, fetchFn, ahora),
    _actualizar('usura', adaptadores.usura, debeConsultarUsura, fetchFn, ahora),
  ]);
}

/**
 * El dólar de hoy: la última TRM guardada (o la tasa de referencia si la TRM
 * no salió), con su fecha y fuente. `null` si nunca se consultó.
 * @returns {{ tasa: number, fecha: string, fuente?: string }|null}
 */
export function dolarHoy() {
  const c = cotizacionDe('USD');
  return cotizacionValida(c) && c.fuente !== 'usuario' ? c : null;
}
