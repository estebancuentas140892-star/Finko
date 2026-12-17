/**
 * IND.1 (ADR 224 D3): el salario mínimo se pone al día solo cada año.
 * Los valores de 2025 y 2026 son los de LEGAL_POR_ANIO (core/constants.js).
 */
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { S } from '../../modules/core/state.js';
import { salarioMinimoAlDia } from '../../modules/dominio/tesoreria/logic/ingresos.js';
import { ponerSalarioMinimoAlDia } from '../../modules/dominio/tesoreria/acciones/ingresos.js';

const EN_2026 = new Date(2026, 2, 1);
const ing = (monto, extra = {}) => ({ id: 'i1', descripcion: 'Salario', categoria: 'Salario mínimo', frecuencia: 'Mensual', activo: true, monto, ...extra });

describe('salarioMinimoAlDia', () => {
  it('con auxilio: el monto de 2025 pasa al de 2026', () => {
    expect(salarioMinimoAlDia(ing(1_462_000), EN_2026)).toEqual({ monto: 2_000_000, anio: 2026, conAuxilio: true });
  });

  it('sin auxilio: conserva la elección', () => {
    expect(salarioMinimoAlDia(ing(1_300_000), EN_2026)).toEqual({ monto: 1_750_905, anio: 2026, conAuxilio: false });
  });

  it('quincenal: compara y devuelve el valor por quincena', () => {
    expect(salarioMinimoAlDia(ing(731_000, { frecuencia: 'Quincenal' }), EN_2026)).toEqual({ monto: 1_000_000, anio: 2026, conAuxilio: true });
  });

  it('ya al día, escrito a mano, inactivo u otra categoría: no lo toca', () => {
    expect(salarioMinimoAlDia(ing(2_000_000), EN_2026)).toBeNull();
    expect(salarioMinimoAlDia(ing(1_500_000), EN_2026)).toBeNull();
    expect(salarioMinimoAlDia(ing(1_462_000, { activo: false }), EN_2026)).toBeNull();
    expect(salarioMinimoAlDia(ing(1_462_000, { categoria: 'Salario' }), EN_2026)).toBeNull();
    expect(salarioMinimoAlDia(null, EN_2026)).toBeNull();
  });

  it('en 2025 el monto de 2025 es el vigente', () => {
    expect(salarioMinimoAlDia(ing(1_462_000), new Date(2025, 5, 1))).toBeNull();
  });
});

describe('ponerSalarioMinimoAlDia', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    S.ingresos = [ing(1_462_000), ing(1_500_000, { id: 'i2' })];
  });
  afterEach(() => { vi.useRealTimers(); });

  it('actualiza solo el que tiene el valor de un año anterior, una vez', () => {
    ponerSalarioMinimoAlDia(EN_2026);
    expect(S.ingresos.map(i => i.monto)).toEqual([2_000_000, 1_500_000]);
    ponerSalarioMinimoAlDia(EN_2026);
    expect(S.ingresos.map(i => i.monto)).toEqual([2_000_000, 1_500_000]);
  });
});
