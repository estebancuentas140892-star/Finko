import { describe, it, expect } from 'vitest';
import { claveDelGasto, enFrase, sueleSerFijo } from '../../modules/infra/suele-ser-fijo.js';

describe('sueleSerFijo', () => {
  it.each([['Netflix', 44_900], ['Win+', 40_000], ['spoti', 17_000], ['Arriendo', 900_000], ['Clases de natación', 80_000], ['Administración', 200_000], ['Luz', null], ['Recibo del agua', 60_000], ['Plan del celular', 45_000]])('sí: %s', (nombre, monto) => {
    expect(sueleSerFijo(nombre, monto)).toBe(true);
  });
  it.each([['Gasolina', 120_000], ['Mercado', 300_000], ['Pan del colegio', 5_000], ['Agua', 2_500], ['Celular', 1_800_000], ['Recarga del celular', 10_000], ['Forro del celular', 30_000], ['Regalo', 50_000], ['', 10_000]])('no: %s', (nombre, monto) => {
    expect(sueleSerFijo(nombre, monto)).toBe(false);
  });
});

it('claveDelGasto junta el mismo nombre escrito distinto', () => {
  expect(claveDelGasto('Clases de Inglés')).toBe(claveDelGasto(' clases de ingles. '));
});

it('enFrase baja la mayúscula, menos en marcas y siglas', () => {
  expect(['Internet', 'Netflix', 'SOAT', 'Clases de inglés'].map(enFrase)).toEqual(['internet', 'Netflix', 'SOAT', 'clases de inglés']);
});
