import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

// PERF.20: un `:has()` sobre algo que contiene toda la pantalla obliga al
// navegador a recalcularla completa cada vez que cambia algo por dentro. Uno
// solo (`body:has(.modal-overlay[data-open])`) lo hacía tres veces por toque, y
// en un Android económico eso era medio segundo. En su lugar: un hermano (`~`),
// un atributo que ya existe o una clase puesta desde JS.

const hojas = readdirSync('styles', { recursive: true })
  .filter((f) => String(f).endsWith('.css'))
  .map((f) => join('styles', String(f)));

/** ¿El hijo contado va dentro del paréntesis de `:is()`, y no después? */
const _abre = (texto) => {
  let hondo = 0;
  for (let i = texto.indexOf('('); i < texto.length; i++) {
    if (texto[i] === '(') hondo++;
    if (texto[i] === ')' && --hondo === 0) return false;
    if (hondo === 1 && /^[>+~]\s*:(?:nth-|first-|last-|only-)/.test(texto.slice(i))) return true;
  }
  return false;
};

describe('estilos que no recalculan la página entera', () => {
  it('ningún :has() cuelga de html, body o el armazón de la app', () => {
    const GRANDES = /(?:^|[\s,>+~}(])((?:html|body|:root|\.app-shell|\.main-content|#main-content|#app)(?:[.#[:][^\s,>+~{]*)?:has\()/gm;
    const malas = hojas.flatMap((hoja) => {
      const css = readFileSync(hoja, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
      return [...css.matchAll(GRANDES)].map((m) => `${hoja}: ${m[1]}`);
    });
    expect(malas).toEqual([]);
  });

  // FIJ.4: con `:is(.lista > :nth-child(6), …)` como selector entero, Chrome 159
  // no repintaba una hoja recién abierta: quedaba con `data-open` e invisible.
  // La misma lista de selectores, sin el `:is()`, no lo hace.
  it('ningún :is() lleva por dentro un hijo contado', () => {
    const CONTADO = /:(?:is|where)\([^{}]*?[>+~]\s*:(?:nth-|first-|last-|only-)[^{}]*/g;
    const malas = hojas.flatMap((hoja) => {
      const css = readFileSync(hoja, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
      return [...css.matchAll(CONTADO)].filter((m) => _abre(m[0])).map((m) => `${hoja}: ${m[0].trim()}`);
    });
    expect(malas).toEqual([]);
  });
});
