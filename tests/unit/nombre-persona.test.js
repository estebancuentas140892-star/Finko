/** nombre-persona.test.js - el nombre de la primera vez (ADR 382 D1 y D2). */

import { describe, it, expect } from 'vitest';
import { conMayuscula, noEsNombre } from '../../modules/infra/nombre-persona.js';

describe('noEsNombre()', () => {
  it('nota un número, un correo y lo que no tiene letras', () => {
    expect(noEsNombre('3001234567')).toBe('numero');
    expect(noEsNombre('+57 300 123')).toBe('numero');
    expect(noEsNombre('alguien@ejemplo.com')).toBe('correo');
    expect(noEsNombre('...')).toBe('letras');
    expect(noEsNombre('😀')).toBe('letras');
  });
  it('deja pasar los nombres raros y lo vacío', () => {
    for (const n of ['', '  ', 'Li', 'X', 'María 2', 'Ñusta', 'O’Connor', '李']) expect(noEsNombre(n), n).toBeNull();
  });
  it('reconoce un mensaje del banco pegado, sin confundirlo con un nombre', () => {
    for (const m of ['Bancolombia: Transferiste $50.000', 'Compra por $ 35.000 en EXITO', 'Mira https://ejemplo.com', 'Nequi te informa 123456 es tu código']) expect(noEsNombre(m), m).toBe('mensaje');
    for (const n of ['Laura :D', 'Juan 1990', 'Ana: la mamá'.slice(0, 3), 'A$AP', '<b>Ana</b>', 'José A. 2']) expect(noEsNombre(n), n).toBeNull();
  });
});

describe('conMayuscula()', () => {
  it('arregla lo que se escribió todo igual', () => {
    for (const [a, b] of [['maria', 'Maria'], ['LAURA', 'Laura'], ['maría de los ángeles', 'María de los Ángeles'], ['ana-maría', 'Ana-María'],
      ['DE LA ROSA', 'De la Rosa'], ['ángel', 'Ángel'], ['ñusta', 'Ñusta'], ['ANDY', 'Andy']]) expect(conMayuscula(a)).toBe(b);
  });
  it('no toca lo mezclado ni las iniciales', () => {
    for (const n of ['McAllister', 'Laura vélez', 'JP', 'MJ', 'L', '李', '']) expect(conMayuscula(n)).toBe(n);
  });
});
