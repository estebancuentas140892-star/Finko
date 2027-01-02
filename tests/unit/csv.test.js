import { describe, it, expect } from 'vitest';
import { serializarCSV } from '../../modules/infra/csv.js';

// ── serializarCSV() ───────────────────────────────────────────────

describe('serializarCSV()', () => {
  it('serializa array de objetos con headers automáticos', () => {
    const out = serializarCSV([
      { a: '1', b: '2' },
      { a: '3', b: '4' },
    ]);
    expect(out).toBe('a,b\n1,2\n3,4');
  });

  it('escapa celdas con separador (las entrecomilla)', () => {
    const out = serializarCSV([{ a: 'Hola, mundo', b: 'x' }]);
    expect(out).toContain('"Hola, mundo"');
  });

  it('escapa celdas con quotes (dobles "")', () => {
    const out = serializarCSV([{ a: 'Dijo "hola"' }]);
    expect(out).toContain('"Dijo ""hola"""');
  });

  it('escapa celdas con saltos de línea', () => {
    const out = serializarCSV([{ a: 'línea 1\nlínea 2' }]);
    expect(out).toContain('"línea 1\nlínea 2"');
  });

  it('no escapa celdas simples', () => {
    const out = serializarCSV([{ a: 'simple', b: '123' }]);
    expect(out).not.toContain('"');
  });

  it('respeta separador custom', () => {
    const out = serializarCSV([{ a: '1', b: '2' }], { separador: ';' });
    expect(out).toBe('a;b\n1;2');
  });

  it('respeta headers explícitos', () => {
    const out = serializarCSV([{ a: '1', b: '2', c: '3' }], { headers: ['b', 'a'] });
    expect(out).toBe('b,a\n2,1');
  });

  it('array vacío → cadena vacía', () => {
    expect(serializarCSV([])).toBe('');
  });

});
