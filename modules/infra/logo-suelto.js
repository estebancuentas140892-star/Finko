/**
 * infra/logo-suelto.js - el logo de un lugar sin su cuadro (ADR 381 D35 y 394 D9): una
 * pieza de metal en el color de su marca, sobre una casilla clara. De noche la casilla
 * es oscura, y los que no se ven suben de tono. Los trazos propios salen de `assets/svg`
 * (`suelto-*`); los demás bancos usan el suyo. Solo en la primera vez.
 */

import { BANCOS_CO } from '../core/constants.js';
import { colorDeNoche } from './tonos.js';

/** Cada metal, de día y de noche. */
const _ORO = ['#f5b700', '#c08a1e'];
const _DE = {
  Nequi: { caja: '2.7 2.9 18.2 18.2', capas: [['b-nequi', '#4a1457', '#f1e9f7']] },
  Bancolombia: { caja: '4 3.9 16 16', capas: [['b-bancolombia', '#2a261d', '#ffcc00']] },
  Davivienda: { caja: '2.9 2.9 18.2 18.2', capas: [['i-suelto-davivienda', '#d30f1a', '#ee2230']] },
  Daviplata: { caja: '2.1 2.4 19.3 19.3', capas: [['i-suelto-daviplata-fondo'], ['i-suelto-daviplata', '#f5001a', '#ff2b3d']] },
  Efectivo: { caja: '0 0 24 24', capas: [['i-suelto-billete', '#159447', '#159447'], ['i-suelto-cuero', '#8f4e24', '#b9703f'], ['i-suelto-broche', '#c08a1e', '#c08a1e']] },
  Otro: { caja: '-.2 -.2 24.4 24.4', capas: [['i-suelto-tarjeta-atras', ..._ORO], ['i-suelto-tarjeta', '#30353b', '#dfe5ea'], ['i-suelto-chip', ..._ORO], ['i-suelto-mas', '#f5b700', '#2a231c']] },
};

/** De los demás bancos se toma su dibujo, en su color. */
const _delBanco = (id) => {
  const { simbolo, color } = BANCOS_CO.find(b => b.id === id);
  return { caja: '1.6 1.6 20.8 20.8', capas: [[simbolo, color, colorDeNoche(color)]] };
};

/**
 * @param {string} bancoId El `id` en BANCOS_CO; 'Otro' es el que se escribe a mano.
 * @returns {string} HTML del `<svg>`, sin nombre para el lector de pantalla.
 */
export function logoSuelto(bancoId) {
  const { caja, capas } = _DE[bancoId] ?? _delBanco(bancoId);
  const de = (i) => `suelto-${bancoId.toLowerCase().replace(/\W+/g, '-')}-${i}`;
  const [, dia, noche] = capas.at(-1).length > 1 && capas[0].length === 1 ? capas[1] : capas[0];
  const metal = (i) => `<linearGradient id="${de(i)}" gradientUnits="userSpaceOnUse" x1="4" y1="1" x2="19" y2="23" style="--dia:${capas[i][1]};--noche:${capas[i][2]}">${[0, 0.3, 0.55, 0.75, 1].map(o => `<stop offset="${o}"/>`).join('')}</linearGradient>`;
  return `<svg class="logo-suelto" viewBox="${caja}" aria-hidden="true" focusable="false" style="--dia:${dia};--noche:${noche}"><defs>${capas.map((c, i) => (c.length > 1 ? metal(i) : '')).join('')}</defs>${
    capas.map(([id, metalDia], i) => `<use href="#${id}" width="24" height="24"${metalDia ? ` style="--fk-logo-plata:url(#${de(i)});--fk-logo-tinta:url(#${de(i)})"` : ' class="logo-suelto__blanco"'}/>`).join('')}</svg>`;
}
