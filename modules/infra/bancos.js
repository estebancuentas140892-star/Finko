/**
 * bancos.js - helpers presentacionales para entidades bancarias.
 *
 * Centraliza la teja de marca del banco (glifo oficial o iniciales sobre su
 * color corporativo, ADR 025) y el emoji por clase de entidad, para que
 * Tesorería, Gastos, Agenda y el picker de cuentas muestren la misma
 * identidad visual sin duplicar la lógica.
 *
 * Capa infra: solo importa de core (BANCOS_CO). Sin DOM, sin estado.
 */

import { BANCOS_CO } from '../core/constants.js';
import { marcaPorId, tejaMarca } from './marcas.js';

/** Emoji por clase de entidad, para usar en contextos donde no cabe el avatar
 *  con color (ej. un <option> nativo de un <select>). */
const CLASE_EMOJI = {
  efectivo:  '💵',
  banco:     '🏦',
  billetera: '📱',
  otro:      '🔹',
};

/**
 * Devuelve el HTML de la teja de marca del banco (ADR 025): el glifo oficial
 * del sprite si la entrada tiene `simbolo`, o sus iniciales como fallback,
 * siempre sobre el color corporativo. Si el banco no está en BANCOS_CO,
 * devuelve una teja genérica con "?" y color gris.
 *
 * La clase se mantiene como `.bank-avatar` (la teja de marca ES el avatar
 * evolucionado): todos los consumidores y el CSS existentes siguen válidos.
 *
 * @param {string} bancoId - valor guardado en cuenta.banco.
 * @param {string|null} [icono] - CAT.2e: `cuenta.icono` elegido con el picker
 *   compartido para el banco "Otro" (que no tiene `simbolo` propio en
 *   `BANCOS_CO`). Solo se aplica cuando `bancoId === 'Otro'` Y el valor tiene
 *   forma de id de sprite (`c-avion`, nunca un emoji): datos viejos de antes
 *   de CAT.2e guardaban aquí un emoji que nadie leía (`_iconoPorBanco()`,
 *   retirado), y un `<use href="#💚">` roto no debe colarse por ese dato huérfano.
 * @returns {string} HTML del span `.bank-avatar`.
 */
export function bancoAvatar(bancoId, icono = null) {
  const banco = BANCOS_CO.find(b => b.id === bancoId) ?? null;
  const esSpriteId = typeof icono === 'string' && /^[a-z]-[a-z0-9-]+$/.test(icono);
  const marca = (banco?.id === 'Otro' && esSpriteId) ? { ...banco, simbolo: icono } : banco;
  // MK.2: el render de la teja vive en infra/marcas.js (una sola fuente);
  // con banco desconocido, tejaMarca(null) devuelve la teja gris con "?".
  return tejaMarca(marca);
}

/** El logo del banco o la plataforma donde está algo; '' si no dice dónde o no se conoce. */
export function logoDeEntidad(id) {
  if (!id) return '';
  return BANCOS_CO.some(b => b.id === id) ? bancoAvatar(id) : (m => (m ? tejaMarca(m) : ''))(marcaPorId(id));
}

/**
 * Devuelve el emoji que representa la clase de la entidad (efectivo, banco,
 * billetera u otro). Útil para prefijar opciones de un <select> nativo.
 *
 * @param {string} bancoId - valor guardado en cuenta.banco.
 * @returns {string} Un emoji.
 */
export function bancoClaseEmoji(bancoId) {
  const banco = BANCOS_CO.find(b => b.id === bancoId);
  return CLASE_EMOJI[banco?.clase] ?? CLASE_EMOJI.otro;
}

/**
 * Clase de la entidad según el catálogo ('efectivo' | 'banco' | 'billetera'
 * | 'otro'). Espejo en infra de `claseEntidad()` (tesoreria/logic/cuentas.js),
 * para consumidores de infra que no pueden importar dominios (ADN 10), como
 * el conteo "efectivo + N cuentas bancarias" del hero (IN.8c).
 *
 * @param {string} bancoId - valor guardado en cuenta.banco.
 * @returns {string}
 */
export function bancoClase(bancoId) {
  return BANCOS_CO.find(b => b.id === bancoId)?.clase ?? 'otro';
}

/**
 * Los bancos, las billeteras, el efectivo y "Otro" para escoger, los más
 * usados primero. El que ya no atiende sale solo si es el que está puesto.
 *
 * @param {string|null} [puesto] - el que ya se había escogido.
 * @returns {typeof BANCOS_CO}
 */
export function bancosParaEscoger(puesto = null) {
  return BANCOS_CO.filter(b => !b.retirado || b.id === puesto);
}

/**
 * Los que prestan o guardan dinero: sin el efectivo ni "Otro". Primero, donde
 * la persona ya tiene una cuenta; PayPal no sube, que acá no presta.
 *
 * @param {string|null} [puesto]
 * @param {Array<{ banco?: string, activa?: boolean }>} [cuentas]
 * @returns {typeof BANCOS_CO}
 */
export function entidadesParaEscoger(puesto = null, cuentas = []) {
  const todas = bancosParaEscoger(puesto).filter(b => b.clase === 'banco' || b.clase === 'billetera');
  const suya = b => !b.noPresta && cuentas.some(c => c.activa !== false && c.banco === b.id);
  return [...todas.filter(suya), ...todas.filter(b => !suya(b))];
}

/** "Bogotá", "Nu": el nombre que cabe bajo el logo. */
export const nombreCortoBanco = (id) => BANCOS_CO.find(b => b.id === id)?.corto ?? id;
