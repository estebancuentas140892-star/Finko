/**
 * equipo.js - cuánto detalle aguanta el equipo (PERF.20,
 * [ADR 312](../../docs/DECISIONS/312-completo-y-sencillo.md)).
 *
 * El diseño completo es el de todos. Un equipo limitado lleva
 * `data-detalle="sencillo"` en `<html>`: el mismo diseño, sin movimiento y con
 * lo que el CSS simplifique ahí. Decide lo que el equipo puede, no su marca.
 */

/**
 * ¿Es un equipo limitado? 3 GB de memoria o menos (el navegador redondea 3 a
 * 2), o 4 GB con un procesador de cuatro núcleos.
 *
 * Safari y Firefox no dicen la memoria: ahí va el diseño completo. El iPhone
 * más viejo que abre Finko es más rápido que un Android económico.
 *
 * @param {{ deviceMemory?: number, hardwareConcurrency?: number }} [equipo]
 * @returns {boolean}
 */
export function esEquipoLimitado(equipo = navigator) {
  const memoria = equipo.deviceMemory;
  if (!memoria) return false;
  return memoria <= 2 || (memoria <= 4 && equipo.hardwareConcurrency <= 4);
}

/** Marca `<html>` antes de pintar. No se guarda: es del equipo, no de la persona. */
export function aplicarDetalle(equipo = navigator) {
  if (esEquipoLimitado(equipo)) document.documentElement.dataset.detalle = 'sencillo';
}
