/**
 * infra/nivel.js - el nivel de experiencia del adulto (NIV.1, [ADR 230](../../docs/DECISIONS/230-niveles-de-experiencia.md)).
 *
 * Tres niveles, una sola app y una sola base de datos: el nivel decide qué
 * se muestra, nunca qué se guarda. Cambiar de nivel no borra, no mueve y no
 * convierte nada; lo que se anotó en un nivel sigue ahí en los otros.
 *
 * - Un dato: `S.config.nivel`. Ausente se lee como `intermedio`, que es Finko
 *   tal como era antes de los niveles: quien ya usaba la app no ve cambios
 *   hasta que elija otro (D5). Sin bump de schema, como `tecladoTelefono`.
 * - Una tabla: `_PIEZAS` dice qué pieza ve cada nivel. Es la única fuente
 *   (D3): una sección pregunta con `ve()` y no decide por su cuenta.
 * - Un evento: `nivel:cambio` (`{ nivel }`) al elegir otro, para repintar.
 *
 * El perfil del niño no tiene nivel: su app es otra (ADR 093) y no lee esto.
 */

import { S, EventBus } from '../core/state.js';
import { save } from '../core/storage.js';
import { MONEDA_BASE } from './monedas.js';

/**
 * Los tres niveles, de menos a más. `frase` es la de la pantalla de elegir
 * (las palabras de Esteban en su pedido); `queCambia`, la línea de Ajustes en el computador; `corta`, la de la
 * tarjeta de Ajustes en el teléfono (ADR 267).
 * Avanzado ve por ahora lo mismo que Intermedio: sus análisis llegan con NIV.3
 * y NIV.4, y la línea lo dice en vez de prometer lo que no hay.
 */
export const NIVELES = Object.freeze([
  Object.freeze({
    id: 'principiante',
    nombre: 'Principiante',
    frase: 'Quiero aprender a organizar mi dinero desde cero.',
    queCambia: 'Ves lo esencial, en pesos: cuánto puedes gastar, qué pagar y qué deuda atender primero. Tino te avisa y te aconseja.',
    corta: 'Lo esencial, y Finko te avisa y te aconseja más.',
    icono: 'i-ahorro',
  }),
  Object.freeze({
    id: 'intermedio',
    nombre: 'Intermedio',
    frase: 'Ya organizo mi dinero y quiero mejorar mi control.',
    queCambia: 'Finko completo: límites, metas, pagos en otra moneda, comparaciones y la salud de tu dinero.',
    corta: 'Finko completo: límites, comparaciones y pagos en otra moneda.',
    icono: 'i-presupuesto',
  }),
  Object.freeze({
    id: 'avanzado',
    nombre: 'Avanzado',
    frase: 'Quiero herramientas detalladas para analizar mis finanzas.',
    queCambia: 'Finko completo y con menos avisos: sin los consejos que ya conoces. Los análisis detallados llegan en las próximas versiones.',
    corta: 'Finko completo, con menos avisos.',
    icono: 'i-bar-chart',
  }),
]);

/** Lo que ve quien no eligió: Finko tal como era (D5). */
export const NIVEL_POR_DEFECTO = 'intermedio';

/** Lo que queda si alguien nuevo no elige al empezar: el más sencillo (D4). */
export const NIVEL_AL_EMPEZAR = 'principiante';

const _IDS = new Set(NIVELES.map(n => n.id));

/**
 * Qué pieza ve cada nivel (D3). Una pieza que no está en la tabla se ve en
 * todos: así una sección que todavía no distingue niveles no cambia.
 *
 * - `analisis-esencial`: "Tu mes en tres respuestas" (NIV.1).
 * - `analisis-completo`: el Análisis de siempre, con su salud, lo que tienes
 *   y lo que debes, y la renta.
 * - `ahorro-inversion`: el lugar Inversión de Ahorro (NIV.2a, D12). Es para
 *   quien ya tiene su fondo y sus metas en orden: Principiante no lo ve en la
 *   navegación, salvo que ya tenga una inversión anotada (`seMuestra`).
 * - `deudas-estrategia`: el simulador Avalancha o Bola de nieve de Deudas
 *   (NIV.2b, D13). Principiante ve sus deudas, su cuota y cuándo terminan.
 * - `porcentajes`: las cifras en porcentaje de Gastos y Deudas (D13).
 *   Principiante las ve en pesos.
 * - `consejos`: los consejos de cómo manejar el dinero (D14): felicitaciones
 *   y sugerencias de Límites, la recomendación del 20 % en Ahorro, el costo
 *   de un avance y el aviso de avances seguidos. Avanzado ya los conoce y no
 *   los ve; los hechos (cuánto, cuándo, qué venció) se ven en todos. Desde
 *   NIV.2c (D16) también: Gastos fantasma, "Finko revisó tus deudas" y el
 *   aviso de revisar las suscripciones.
 * - `puedes-gastar`: "Puedes gastar $X hasta fin de mes" en Inicio (NIV.2c,
 *   D15): el dinero de hoy menos lo que falta pagar del mes.
 * - `deuda-primero`: en Deudas, qué deuda atender primero dicho en una frase
 *   (NIV.2c, D15). Es lo que Principiante ve en lugar del simulador.
 * - `impuestos`: el bloque Impuestos de Ajustes, el perfil fiscal y los
 *   datos de renta (ADR 265). Su lectura, la renta de Análisis, ya era de
 *   `analisis-completo`. Lo guardado se conserva.
 * - `centavos`: ver y escribir centavos (ADR 265). Principiante ve todo
 *   redondeado aunque el interruptor esté encendido: `centavosActivos()`.
 * - `otra-moneda`: que Finko ofrezca pagar en otra moneda (NIV.2e, D17). En
 *   Principiante, solo a quien ya tiene un gasto o un pago así (`seMuestra`).
 *   Lo que se escribe o se dicta en dólares se entiende en todos.
 * - `nombre-registrar`: la palabra "Registrar" debajo del + (ADR 305 D3). A
 *   quien empieza le dice qué hace; los demás ven solo el +.
 * - `tarjeta-detalle`: el interés y el cupo total en la tarjeta de crédito de
 *   Mis cuentas (ADR 372). Los demás los ven al abrir su ficha.
 *
 * @type {Readonly<Record<string, readonly string[]>>}
 */
const _PIEZAS = Object.freeze({
  'analisis-esencial': Object.freeze(['principiante']),
  'analisis-completo': Object.freeze(['intermedio', 'avanzado']),
  'ahorro-inversion': Object.freeze(['intermedio', 'avanzado']),
  'deudas-estrategia': Object.freeze(['intermedio', 'avanzado']),
  'porcentajes': Object.freeze(['intermedio', 'avanzado']),
  'consejos': Object.freeze(['principiante', 'intermedio']),
  'puedes-gastar': Object.freeze(['principiante']),
  'deuda-primero': Object.freeze(['principiante']),
  'impuestos': Object.freeze(['intermedio', 'avanzado']),
  'centavos': Object.freeze(['intermedio', 'avanzado']),
  'otra-moneda': Object.freeze(['intermedio', 'avanzado']),
  'nombre-registrar': Object.freeze(['principiante']),
  'tarjeta-detalle': Object.freeze(['avanzado']),
});

/**
 * Piezas que siguen a la vista, en cualquier nivel, cuando la persona ya tiene
 * datos ahí (D2 y D12): el nivel ordena lo que se ofrece, nunca esconde lo que
 * la persona ya anotó.
 * @type {Readonly<Record<string, (state: typeof S) => boolean>>}
 */
const _CON_DATOS = Object.freeze({
  'ahorro-inversion': state => (state?.inversiones ?? []).length > 0,
  'otra-moneda': state => [...(state?.compromisos ?? []), ...(state?.gastos ?? [])].some(x => x.moneda && x.moneda !== MONEDA_BASE),
});

/** La pieza que gobierna un lugar de la navegación (su hash), si la hay. */
const _PIEZA_DE_LUGAR = Object.freeze({
  inversion: 'ahorro-inversion',
});

/**
 * ¿Es un nivel que Finko conoce?
 * @param {unknown} nivel
 * @returns {nivel is 'principiante'|'intermedio'|'avanzado'}
 */
export function esNivel(nivel) {
  return typeof nivel === 'string' && _IDS.has(nivel);
}

/**
 * El nivel de la persona. Un valor ausente o raro (un respaldo viejo, una
 * edición a mano) se lee como el de siempre, nunca como un error.
 * @param {{ nivel?: unknown } | undefined | null} [config]
 * @returns {'principiante'|'intermedio'|'avanzado'}
 */
export function nivelActual(config = S.config) {
  const n = config?.nivel;
  return esNivel(n) ? n : NIVEL_POR_DEFECTO;
}

/**
 * El nivel con su nombre y sus frases.
 * @param {string} [id]
 * @returns {(typeof NIVELES)[number]}
 */
export function datosNivel(id = nivelActual()) {
  return NIVELES.find(n => n.id === id) ?? NIVELES.find(n => n.id === NIVEL_POR_DEFECTO);
}

/**
 * ¿Este nivel ve esta pieza? (D3)
 * @param {string} pieza
 * @param {string} [nivel]
 * @returns {boolean}
 */
export function ve(pieza, nivel = nivelActual()) {
  const niveles = _PIEZAS[pieza];
  return niveles ? niveles.includes(esNivel(nivel) ? nivel : NIVEL_POR_DEFECTO) : true;
}

/**
 * ¿Se muestra esta pieza a esta persona? Lo que diga la tabla para su nivel,
 * o que ya tenga datos ahí (D12). Es la pregunta de la navegación y de los
 * accesos que ofrecen ir a un lugar.
 * @param {string} pieza
 * @param {typeof S} [state]
 * @returns {boolean}
 */
export function seMuestra(pieza, state = S) {
  return ve(pieza, nivelActual(state?.config)) || _CON_DATOS[pieza]?.(state) === true;
}

/**
 * ¿Se ofrece ir a este lugar (un hash de la navegación)? Un lugar sin pieza
 * se ofrece siempre.
 * @param {string} lugar
 * @param {typeof S} [state]
 * @returns {boolean}
 */
export function seOfreceLugar(lugar, state = S) {
  const pieza = _PIEZA_DE_LUGAR[lugar];
  return pieza ? seMuestra(pieza, state) : true;
}

/**
 * ¿Se ven y se escriben centavos? (CEN.1, ADR 221 y ADR 265). El interruptor
 * de Ajustes encendido y un nivel que los ve. El dato guardado no cambia al
 * pasar a Principiante: vuelve a valer al subir de nivel.
 * @param {{ centavos?: unknown, nivel?: unknown } | undefined | null} [config]
 * @returns {boolean}
 */
export function centavosActivos(config = S.config) {
  return config?.centavos === true && ve('centavos', nivelActual(config));
}

/**
 * Guarda el nivel elegido y avisa (D6). Elegir el que ya está no guarda ni
 * avisa. Un valor que no es nivel no se guarda.
 *
 * @param {string} nivel
 * @returns {boolean} `true` si cambió.
 */
export function elegirNivel(nivel) {
  if (!esNivel(nivel)) return false;
  if (!S.config || typeof S.config !== 'object') S.config = {};
  if (S.config.nivel === nivel) return false;
  S.config.nivel = nivel;
  save();
  EventBus.emit('nivel:cambio', { nivel });
  return true;
}
