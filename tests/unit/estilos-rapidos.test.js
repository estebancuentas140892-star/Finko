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

describe('estilos que no recalculan la página entera', () => {
  it('ningún :has() cuelga de html, body o el armazón de la app', () => {
    const GRANDES = /(?:^|[\s,>+~}(])((?:html|body|:root|\.app-shell|\.main-content|#main-content|#app)(?:[.#[:][^\s,>+~{]*)?:has\()/gm;
    const malas = hojas.flatMap((hoja) => {
      const css = readFileSync(hoja, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
      return [...css.matchAll(GRANDES)].map((m) => `${hoja}: ${m[1]}`);
    });
    expect(malas).toEqual([]);
  });
});
