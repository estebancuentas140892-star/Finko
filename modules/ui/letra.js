/**
 * letra.js - lo que queda del tamaño de la letra de Finko (MEJ.3a, ADR 229
 * D1, retirado por el ADR 265).
 *
 * "Tamaño de la letra" salió de Ajustes: cada pantalla está diseñada y medida
 * para leerse bien con la letra del teléfono, y un tamaño propio de Finko
 * obligaba a rediseñar cada sección para cada tamaño. Finko sigue la letra
 * que el teléfono ya tenga.
 *
 * Quien había elegido un tamaño lo tenía guardado en este teléfono
 * (`fk_letra`, nunca en `fk_v1` ni en la nube). Al arrancar se borra, para
 * que nadie quede con una letra que ya no puede cambiar.
 */

/** Clave que usaba el tamaño elegido, junto a `fk_theme`. */
export const LETRA_KEY = 'fk_letra';

/** Al arrancar: borra el tamaño que hubiera quedado guardado. */
export function initLetra() {
  try { localStorage.removeItem(LETRA_KEY); } catch { /* sin almacenamiento: nada que borrar */ }
}
