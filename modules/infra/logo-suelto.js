/**
 * infra/logo-suelto.js - el logo de un lugar sin su cuadro (ADR 381 D35 y 394 D9): una
 * pieza de metal en el color de su marca, sobre una casilla clara. De noche la casilla
 * es oscura, y los que no se ven suben de tono. Los trazos propios salen de `assets/svg`
 * (`suelto-*`); los demás bancos usan el suyo. Las franjas de Bancolombia van más separadas,
 * para que en pequeño no se junten (ADR 394 D16). Solo en la primera vez.
 */

import { BANCOS_CO } from '../core/constants.js';
import { colorDeNoche } from './tonos.js';

/** Cada metal, de día y de noche. */
const _DE = {
  Nequi: { caja: '2.7 2.9 18.2 18.2', capas: [['b-nequi', '#4a1457', '#f1e9f7']] },
  Bancolombia: { caja: '3.85 3.75 16.4 16.4', capas: [['i-suelto-bancolombia', '#2a261d', '#ffcc00']] },
  Davivienda: { caja: '2.9 2.9 18.2 18.2', capas: [['i-suelto-davivienda', '#d30f1a', '#ee2230']] },
  Daviplata: { caja: '2.1 2.4 19.3 19.3', capas: [['i-suelto-daviplata-fondo'], ['i-suelto-daviplata', '#f5001a', '#ff2b3d']] },
  Efectivo: { caja: '0 0 24 24', capas: [['i-suelto-billetera', '#8a4a22', '#cf8d5c']] },
  Otro: { caja: '0 0 24 24', capas: [['i-suelto-tarjetas', '#343a40', '#d5dee2']] },
};

/**
 * De los demás bancos se toma su dibujo, en su color. Dentro de su cuadro cada uno trae un aire
 * distinto: el lado de la caja los deja a todos del mismo peso que los de arriba (ADR 394 D17).
 * De noche, el tono más vivo de su marca.
 */
const _BANCO = {
  Nubank: [17, '#c380ff'],
  'Lulo Bank': [16.6, '#e6ff00'],
  'BBVA Colombia': [17, '#79b0ff'],
  'Banco de Bogotá': [18.2],
  'Banco de Occidente': [18.2],
  'Banco Popular': [18.2, '#45c3dc'],
  'Banco AV Villas': [17.4, '#ff3247'],
  'Scotiabank Colpatria': [17.6, '#ff2f38'],
};
const _delBanco = (id) => {
  const { simbolo, color } = BANCOS_CO.find(b => b.id === id);
  const [lado = 20.8, noche = colorDeNoche(color)] = _BANCO[id] ?? [];
  const desde = 12 - lado / 2;
  return { caja: `${desde} ${desde} ${lado} ${lado}`, capas: [[simbolo, color, noche]] };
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
  return `<svg class="logo-suelto${bancoId === 'Bancolombia' ? ' logo-franjas' : ''}" viewBox="${caja}" aria-hidden="true" focusable="false" style="--dia:${dia};--noche:${noche}"><defs>${capas.map((c, i) => (c.length > 1 ? metal(i) : '')).join('')}</defs>${
    capas.map(([id, metalDia], i) => `<use href="#${id}" width="24" height="24"${metalDia ? ` style="--fk-logo-plata:url(#${de(i)});--fk-logo-tinta:url(#${de(i)})"` : ' class="logo-suelto__blanco"'}/>`).join('')}</svg>`;
}
