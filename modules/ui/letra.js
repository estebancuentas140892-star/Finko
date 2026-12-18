/**
 * letra.js - el tamaño de la letra de Finko en este teléfono (MEJ.3a, ADR 229
 * D1).
 *
 * Cuatro tamaños con nombre. Cambia el tamaño de la raíz, igual que la letra
 * del sistema (`<meta name="text-scale">`), así que todo lo que se mide en
 * `rem` crece junto. Se multiplica con la del sistema con un tope: la letra
 * crece como mucho hasta el 130 % de la normal (20,8 px), lo que las pruebas
 * de teléfonos ya miden en cinco anchos. Nunca achica la del sistema, salvo
 * que se elija Pequeño.
 *
 * Se guarda en este teléfono (`fk_letra`), como el tema: no viaja en `fk_v1`
 * ni a la nube.
 */

/** Clave de este teléfono, junto a `fk_theme`. */
export const LETRA_KEY = 'fk_letra';

/** Los cuatro tamaños, en orden. `factor` multiplica la letra del sistema. */
export const TAMANOS_LETRA = Object.freeze([
  Object.freeze({ id: 'pequeno',    nombre: 'Pequeño',    factor: 0.9 }),
  Object.freeze({ id: 'normal',     nombre: 'Normal',     factor: 1 }),
  Object.freeze({ id: 'grande',     nombre: 'Grande',     factor: 1.15 }),
  Object.freeze({ id: 'muy-grande', nombre: 'Muy grande', factor: 1.3 }),
]);

/** La letra normal del navegador y el tope de crecimiento (130 %). */
const _LETRA_NORMAL_PX = 16;
const _TOPE_PX = _LETRA_NORMAL_PX * 1.3;

/**
 * El tamaño con ese id, o Normal si el id no existe.
 * @param {string|null|undefined} id
 */
export function tamanoLetra(id) {
  return TAMANOS_LETRA.find(t => t.id === id) ?? TAMANOS_LETRA[1];
}

/**
 * El porcentaje que se pone en la raíz para un tamaño, sobre la letra del
 * sistema. Pura: la prueba unitaria la recorre sin DOM.
 *
 * @param {number} factor - el del tamaño elegido.
 * @param {number} basePx - la letra de la raíz que pone el sistema.
 * @returns {number} porcentaje con dos decimales (100 = sin cambio).
 */
export function porcentajeLetra(factor, basePx) {
  if (!(basePx > 0) || !(factor > 0)) return 100;
  if (factor <= 1) return Math.round(factor * 10000) / 100;
  const objetivo = Math.min(basePx * factor, Math.max(basePx, _TOPE_PX));
  return Math.round((objetivo / basePx) * 10000) / 100;
}

/** El id guardado en este teléfono. */
export function letraGuardada() {
  try { return tamanoLetra(localStorage.getItem(LETRA_KEY)).id; } catch { return 'normal'; }
}

/**
 * Pone el tamaño en la raíz. Con Normal quita el que hubiera, así la raíz
 * vuelve a ser la del sistema.
 * @param {string} id
 */
export function aplicarLetra(id) {
  const raiz = document.documentElement;
  const { factor } = tamanoLetra(id);
  raiz.style.removeProperty('font-size');
  if (factor === 1) return;
  const base = parseFloat(getComputedStyle(raiz).fontSize);
  const pct = porcentajeLetra(factor, base);
  if (pct !== 100) raiz.style.fontSize = `${pct}%`;
}

/**
 * Elige y guarda un tamaño. Avisa a lo que mide con la ventana (rieles,
 * cifras que caben) con un `resize`.
 * @param {string} id
 */
export function elegirLetra(id) {
  const t = tamanoLetra(id);
  try {
    if (t.id === 'normal') localStorage.removeItem(LETRA_KEY);
    else localStorage.setItem(LETRA_KEY, t.id);
  } catch { /* sin almacenamiento: vale solo por esta visita */ }
  aplicarLetra(t.id);
  window.dispatchEvent(new Event('resize'));
  return t;
}

/** Al arrancar: solo toca la raíz si hay un tamaño guardado. */
export function initLetra() {
  const id = letraGuardada();
  if (id !== 'normal') aplicarLetra(id);
}
