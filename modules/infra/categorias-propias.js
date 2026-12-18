/**
 * categorias-propias.js - las reglas de las categorías que crea la persona
 * (TX.9b, ADR 058; administrarlas en Ajustes, MEJ.3, ADR 229 D3 a D5).
 *
 * Vive en infra porque la usan Gastos, Gastos fijos y Ajustes, y ningún
 * dominio importa a otro (ADN 10). Sin DOM ni `S`: recibe lo que mira.
 *
 * Los registros guardan el NOMBRE de su categoría (`Gasto.categoria`,
 * `Compromiso.categoria` de un fijo, `Presupuesto.categoria`), así que
 * cambiar el nombre o pasar los registros a otra es reescribir ese campo en
 * cada uno (`pasarRegistros`).
 */

import { CATEGORIAS_AGENDA, CATEGORIAS_AGENDA_RETIRADAS, CATEGORIAS_GASTO, CATEGORIAS_GASTO_USUARIO, ICONOS_CATEGORIA_PERSONALIZADA } from '../core/constants.js';

const _normalizar = (s) => String(s ?? '').trim().toLocaleLowerCase('es').normalize('NFD').replace(/\p{Diacritic}/gu, '');

/**
 * Valida una categoría propia, nueva o renombrada (TX.9b, CAT.3a; ADR 229
 * D3): nombre no vacío, sin repetir (sin distinguir mayúsculas ni tildes)
 * ninguna nativa de los dos catálogos ni otra propia, e ícono del catálogo
 * curado. El nombre es único en toda la app (ADR 058 D4).
 *
 * @param {{ nombre: string, icono: string }} datos
 * @param {{ id?: string, nombre: string }[]} existentes las propias ya guardadas
 * @param {{ exceptoId?: string }} [opciones] al renombrar, la propia que se
 *   está cambiando no choca consigo misma.
 * @returns {string[]}
 */
export function validarCategoriaPersonalizada(datos, existentes = [], { exceptoId = null } = {}) {
  const errores = [];
  const nombre = datos.nombre?.trim() ?? '';

  if (!nombre) {
    errores.push('Escribe un nombre para tu categoría.');
  } else {
    const normalizado = _normalizar(nombre);
    const nativas = [...CATEGORIAS_GASTO, ...CATEGORIAS_AGENDA, ...CATEGORIAS_AGENDA_RETIRADAS].map(_normalizar);
    const propias = existentes.filter(c => !exceptoId || c.id !== exceptoId).map(c => _normalizar(c.nombre));
    if (nativas.includes(normalizado) || propias.includes(normalizado)) {
      errores.push('Ya tienes una categoría con ese nombre: usa otro.');
    }
  }

  // La lista entera: los fijos validan acá también (GAS.10b solo filtra el selector).
  const iconosValidos = new Set(ICONOS_CATEGORIA_PERSONALIZADA.map(i => i.icono));
  if (!datos.icono || !iconosValidos.has(datos.icono)) {
    errores.push('Elige un ícono para tu categoría.');
  }

  return errores;
}

/**
 * Cuántos registros usan una categoría.
 * @param {string} nombre
 * @param {{ gastos?: {categoria?: string}[], compromisos?: {tipo?: string, categoria?: string}[], presupuestos?: {categoria?: string}[] }} estado
 * @returns {{ gastos: number, fijos: number, limites: number, total: number }}
 */
export function usosDeCategoria(nombre, estado) {
  const gastos = (estado.gastos ?? []).filter(g => g.categoria === nombre).length;
  const fijos = (estado.compromisos ?? []).filter(c => c.tipo === 'fijo' && c.categoria === nombre).length;
  const limites = (estado.presupuestos ?? []).filter(p => p.categoria === nombre).length;
  return { gastos, fijos, limites, total: gastos + fijos };
}

/**
 * "12 gastos y 1 gasto fijo", "Sin registros".
 * @param {{ gastos: number, fijos: number }} usos
 */
export function textoUsos({ gastos, fijos }) {
  const partes = [];
  if (gastos) partes.push(`${gastos} ${gastos === 1 ? 'gasto' : 'gastos'}`);
  if (fijos) partes.push(`${fijos} ${fijos === 1 ? 'gasto fijo' : 'gastos fijos'}`);
  return partes.length ? partes.join(' y ') : 'Sin registros';
}

/**
 * Las categorías a las que se pueden pasar los registros de una propia
 * (ADR 229 D5): las de Finko de su misma sección y las otras propias de esa
 * sección que no estén archivadas.
 * @param {{ id: string, seccion?: string }} propia
 * @param {{ id: string, nombre: string, seccion?: string, archivada?: boolean }[]} propias
 * @returns {string[]}
 */
export function destinosDeCategoria(propia, propias = []) {
  const seccion = propia.seccion === 'fijo' ? 'fijo' : 'gasto';
  const nativas = seccion === 'fijo' ? CATEGORIAS_AGENDA : CATEGORIAS_GASTO_USUARIO;
  const otras = propias
    .filter(c => c.id !== propia.id && !c.archivada && (c.seccion === 'fijo' ? 'fijo' : 'gasto') === seccion)
    .map(c => c.nombre);
  return [...nativas, ...otras];
}

/**
 * Pasa a la categoría `a` todo lo que usa `de`: gastos, gastos fijos y su
 * límite (ADR 229 D3 y D5). El límite pasa si `a` no tenía uno; si ya tenía,
 * se queda el de `a` y el de `de` se quita. Cambia el estado que recibe: quien
 * llama guarda una sola vez.
 *
 * @param {{ gastos?: object[], compromisos?: object[], presupuestos?: object[] }} estado
 * @param {string} de
 * @param {string} a
 * @returns {{ registros: number, limiteQuitado: boolean }}
 */
export function pasarRegistros(estado, de, a) {
  let registros = 0;
  for (const g of estado.gastos ?? []) {
    if (g.categoria === de) { g.categoria = a; registros++; }
  }
  for (const c of estado.compromisos ?? []) {
    if (c.tipo === 'fijo' && c.categoria === de) { c.categoria = a; registros++; }
  }
  let limiteQuitado = false;
  const limites = estado.presupuestos ?? [];
  const yaTenia = limites.some(p => p.categoria === a);
  for (let i = limites.length - 1; i >= 0; i--) {
    if (limites[i].categoria !== de) continue;
    if (yaTenia) { limites.splice(i, 1); limiteQuitado = true; } else limites[i].categoria = a;
  }
  return { registros, limiteQuitado };
}

/**
 * Las propias que se ofrecen en un formulario (ADR 229 D4): sin las
 * archivadas, salvo la que el registro ya tiene elegida (regla de CAT.1c).
 * @template {{ nombre: string, archivada?: boolean }} T
 * @param {T[]} propias
 * @param {string|null} [elegida]
 * @returns {T[]}
 */
export function propiasParaElegir(propias = [], elegida = null) {
  return propias.filter(c => !c.archivada || c.nombre === elegida);
}
