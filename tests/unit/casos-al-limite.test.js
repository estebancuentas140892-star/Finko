/**
 * casos-al-limite.test.js - BUG-066: qué decide una ficha cuando el nombre es
 * larguísimo o el valor tiene 12 cifras. Cómo se ve: `tests/e2e/telefonos.test.js`.
 */

import { describe, it, expect } from 'vitest';
import { juntasSegun, parteEnPorciento, pideTodoElRenglon } from '../../modules/infra/utils.js';
import { inicialesDe } from '../../modules/infra/render.js';
import { inicialesPersona } from '../../modules/dominio/personales/telefono.js';

describe('pideTodoElRenglon: la ficha que no cabe en media pantalla', () => {
  it('lo común cabe en medio renglón', () => {
    for (const t of ['Mercado', 'Tarjeta de crédito', 'Servicios públicos', '$1.750.905', '$999.999.999', '', null, undefined]) {
      expect(pideTodoElRenglon(t), String(t)).toBe(false);
    }
  });

  it('un nombre pegado, uno de más de 40 letras o miles de millones piden todo el renglón', () => {
    expect(pideTodoElRenglon('supermercadolaeconomia')).toBe(true);
    expect(pideTodoElRenglon('Mantenimiento general de la motocicleta de mi hermana mayor')).toBe(true);
    expect(pideTodoElRenglon('$999.999.999.999')).toBe(true);
    expect(pideTodoElRenglon('+$999.999.999.999')).toBe(true);
  });

  it('una ficha angosta puede pedir palabras más cortas', () => {
    expect(pideTodoElRenglon('Entretenimiento')).toBe(false);
    expect(pideTodoElRenglon('Entretenimiento', 12)).toBe(true);
  });
});

describe('juntasSegun: dos por renglón, o una debajo de otra', () => {
  it('con que una no quepa, todas van a lo ancho', () => {
    expect(juntasSegun('$120.000', '$95.000')).toBe('juntas-en-dos');
    expect(juntasSegun('$120.000', '$999.999.999.999')).toBe('juntas');
  });
});

describe('parteEnPorciento: nunca dice 0 % de algo que sí hay', () => {
  it('menos de uno se dice con palabras', () => {
    expect(parteEnPorciento(0, 5_000)).toBe('menos del 1%');
    expect(parteEnPorciento(0, 5_000, ' ')).toBe('menos del 1\u00a0%');
  });

  it('lo demás queda como estaba', () => {
    expect(parteEnPorciento(0, 0)).toBe('0%');
    expect(parteEnPorciento(12, 5_000)).toBe('12%');
    expect(parteEnPorciento(100, 5_000, ' ')).toBe('100 %');
  });
});

describe('las iniciales no parten un emoji', () => {
  it('un emoji cuenta como una letra', () => {
    expect(inicialesDe('🏍️🔧')).toBe('🏍');
    expect(inicialesDe('Casa 🏠 de la 80')).toBe('C🏠');
    expect(inicialesPersona('🏠 Ana')).toBe('🏠A');
  });

  it('sin nombre no falla', () => {
    expect(() => inicialesPersona('')).not.toThrow();
  });
});
