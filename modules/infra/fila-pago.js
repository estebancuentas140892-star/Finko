/**
 * fila-pago.js - las dos piezas que comparten las filas de un pago en Inicio
 * (AH.1, [ADR 150](../../docs/DECISIONS/150-estados-de-pago-y-logos-en-inicio.md)):
 * la teja que dice qué se paga y la pastilla que dice en qué estado está.
 *
 * - La teja (D2): el logo de la marca si el pago la tiene (Netflix, la
 *   "Tarjeta Bancolombia" hereda el logo del banco); sin marca, la teja de su
 *   categoría en el color de Por pagar. El tamaño lo pone quien la contiene.
 * - El estado (D1): ícono y palabra, nunca solo color. Vencido es el único
 *   con fondo fuerte; "para hoy" va en ámbar; "próximo" solo informa, en gris
 *   y sin fondo.
 *
 * Capa infra: importa de core y de sus hermanas. Sin DOM, sin estado: quien
 * llama le pasa el compromiso.
 */

import { CATEGORIA_DEUDA_ICONO, iconoDeCategoriaGasto, seConocePorSuIcono } from '../core/constants.js';
import { esc } from './utils.js';
import { icon, tejaCategoria } from './icons.js';
import { marcaPorId, normalizarAlias, resolverMarca, servicioPorNombre, tejaMarca } from './marcas.js';

/** Los tres estados de un pago y el ícono que los acompaña (D1). */
export const ICONO_ESTADO_PAGO = Object.freeze({
  vencido: 'alert',
  hoy:     'clock',
  proximo: 'agenda',
});

/**
 * La marca (el servicio) de un pago: la que menciona su nombre, la guardada
 * (`marcaId`) o la de su nota. El nombre va primero porque se puede corregir:
 * uno que pasó de Netflix a ViX es ViX. Si no menciona ninguna ("Plan
 * familiar"), sigue la guardada. Un fijo que se llama "Max" es HBO Max (ADR 291). Es la regla de la teja (D2); OB.1b la expone
 * para que el servicio de un gasto (`marcaDeGasto`) se lea igual.
 *
 * @param {{ descripcion?: string, nota?: string, marcaId?: string|null } | null | undefined} compromiso
 * @param {string} [nombre] el nombre que dice la fila, si no hay compromiso.
 * @returns {ReturnType<typeof resolverMarca>}
 */
export function marcaDePago(compromiso, nombre = '') {
  const c = compromiso ?? {};
  const corto = c.tipo === 'fijo' ? servicioPorNombre(c.descripcion, { fijo: true }) : null;
  return resolverMarca(c.descripcion ?? nombre) ?? corto ?? marcaPorId(c.marcaId) ?? resolverMarca(c.nota);
}

/**
 * El servicio de un gasto, para pintar su logo: Netflix, Disney+, HBO Max,
 * Prime Video o el banco de la deuda que abonó (OB.1,
 * [ADR 151](../../docs/DECISIONS/151-el-estado-de-una-obligacion-se-decide-una-vez.md) D6).
 *
 * **Un gasto no guarda su servicio: lo hereda.** Una suscripción vive en un
 * gasto fijo con su `marcaId` (ADR 146 D4) y cada pago de ese fijo es un
 * gasto con `compromisoId` (ADR 002). La marca se lee por ese vínculo con la
 * regla de la teja (`marcaDePago`), sin copiarla al gasto: un solo dato,
 * ningún registro existente cambia, y si el fijo cambia de plataforma sus
 * pagos la siguen. El ADR 146 rechazó un selector de plataforma en Gastos
 * (alternativa 3).
 *
 * - Con `compromisoId` y su compromiso: la marca del compromiso.
 * - Con `compromisoId` y el compromiso borrado: la que nombra la descripción
 *   del pago ("Pago: Netflix", la escribe `gastoDePagoCompromiso`).
 * - Sin `compromisoId`: null. Un gasto suelto no tiene servicio.
 *
 * @param {{ compromisoId?: string, descripcion?: string }|null|undefined} gasto
 * @param {Array<{ id: string, marcaId?: string|null, descripcion?: string, nota?: string }>} compromisos
 * @returns {ReturnType<typeof resolverMarca>}
 */
export function marcaDeGasto(gasto, compromisos) {
  if (!gasto?.compromisoId) return null;
  const c = (Array.isArray(compromisos) ? compromisos : []).find(x => x?.id === gasto.compromisoId);
  return c ? marcaDePago(c) : resolverMarca(gasto.descripcion);
}

/** "Claro" también es un color: solo es la empresa si se nombra como tal. */
const _ES_CLARO = /^claro\b|\b(?:de|con|en|a|plan|internet|celular|recarga|factura|pago|datos) claro\b/;

/**
 * La empresa que nombra un gasto suelto ("Netflix", "Domicilio de Rappi"):
 * solo para pintar su logo, no se guarda. Los bancos no cuentan: ahí dicen con
 * qué se pagó (ADR 281).
 * @param {string} nombre
 * @returns {ReturnType<typeof marcaPorId>}
 */
export function marcaPorNombre(nombre) {
  const marca = marcaPorId(resolverMarca(nombre)?.id);
  return marca?.id === 'claro' && !_ES_CLARO.test(normalizarAlias(nombre)) ? null : marca;
}

/**
 * La categoría que la fila de un gasto escribe bajo su nombre (ADR 327 D7): solo
 * si el dibujo no la dice. Con el logo de una empresa no va: ya dice en qué fue.
 * @param {string|null|undefined} categoria
 * @param {string} nombre
 */
export const categoriaALaVista = (categoria, nombre) => (!categoria || categoria === nombre || seConocePorSuIcono(categoria) || marcaPorNombre(nombre) ? '' : categoria);

/** El logo que va delante de un nombre, del alto de su letra; '' sin empresa conocida. */
export const logoEnElNombre = marca => (marca ? `<span class="logo-marca" aria-hidden="true">${tejaMarca(marca)}</span>` : '');

/**
 * La teja de un pago: su marca (`marcaDePago`) o, sin marca, el ícono de su categoría sobre el tinte de Por pagar.
 *
 * @param {{ descripcion?: string, nota?: string, tipo?: string, categoria?: string,
 *           icono?: string, marcaId?: string|null } | null | undefined} compromiso
 * @param {string} [nombre] el nombre que dice la fila, si no hay compromiso.
 * @param {Array} [personalizadas] `S.categoriasPersonalizadas`.
 * @param {{ neutra?: boolean }} [opciones] `neutra`: sin marca, la teja de su
 *   categoría va en gris, sin el frambuesa de Por pagar ("Atención hoy",
 *   INI.7b, ADR 184 D2: se confundía con el rojo de lo vencido).
 * @returns {string} HTML de `.bank-avatar` o `.cat-teja`.
 */
export function tejaDePago(compromiso, nombre = '', personalizadas = [], opciones = {}) {
  const c = compromiso ?? {};
  const marca = marcaDePago(c, nombre);
  if (marca) return tejaMarca(marca);
  const esFijo = (c.tipo ?? 'fijo') === 'fijo';
  const simbolo = c.icono
    || (esFijo
      ? (c.categoria ? iconoDeCategoriaGasto(c.categoria, personalizadas) : null)
      : CATEGORIA_DEUDA_ICONO[c.categoria]);
  return tejaCategoria(simbolo || 'i-deudas', opciones.neutra ? 'neutro' : 'compromisos');
}

/**
 * La pastilla del estado de un pago: "Venció hace 2 días", "Vence hoy",
 * "Jue 19 · en 3 días". Estado desconocido: solo el texto, sin pastilla.
 *
 * @param {'vencido'|'hoy'|'proximo'|string|null|undefined} estado
 * @param {string} texto
 * @returns {string}
 */
export function chipEstadoPago(estado, texto) {
  const glifo = ICONO_ESTADO_PAGO[estado];
  if (!glifo) return texto ? `<span class="chip-estado">${esc(texto)}</span>` : '';
  return `<span class="chip-estado chip-estado--${estado}">${icon(glifo, 'icon chip-estado__icono')}${esc(texto)}</span>`;
}

/**
 * "sábado 28" dentro de una semana; "jueves 3 de diciembre" después (ADR 202
 * D9). La usan "Atención hoy" y "Esta semana" sin pagos.
 *
 * @param {number} dias
 * @param {Date} [hoyDate]
 * @returns {string}
 */
export function diaDelProximo(dias, hoyDate = new Date()) {
  const d = new Date(hoyDate.getFullYear(), hoyDate.getMonth(), hoyDate.getDate() + dias);
  const semana = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
  const meses = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
  return dias <= 7 ? `${semana[d.getDay()]} ${d.getDate()}` : `${semana[d.getDay()]} ${d.getDate()} de ${meses[d.getMonth()]}`;
}
