import { describe, it, expect, afterEach } from 'vitest';
import { esEquipoLimitado, aplicarDetalle } from '../../modules/infra/equipo.js';

// PERF.20, ADR 313: el diseño completo es el de todos; el sencillo, solo donde
// hace falta.

describe('esEquipoLimitado()', () => {
  it.each([
    ['un Android de 2 GB, ocho núcleos', { deviceMemory: 2, hardwareConcurrency: 8 }, true],
    ['un Android de 1 GB', { deviceMemory: 1, hardwareConcurrency: 4 }, true],
    ['uno de 4 GB con cuatro núcleos', { deviceMemory: 4, hardwareConcurrency: 4 }, true],
    ['uno de 4 GB con ocho núcleos (Redmi Note 11)', { deviceMemory: 4, hardwareConcurrency: 8 }, false],
    ['uno de 8 GB', { deviceMemory: 8, hardwareConcurrency: 8 }, false],
    ['un computador de cuatro núcleos y 8 GB', { deviceMemory: 8, hardwareConcurrency: 4 }, false],
    ['un iPhone, que no dice su memoria', { hardwareConcurrency: 4 }, false],
    ['un navegador que no dice nada', {}, false],
  ])('%s', (_, equipo, limitado) => {
    expect(esEquipoLimitado(equipo)).toBe(limitado);
  });
});

describe('aplicarDetalle()', () => {
  afterEach(() => { delete document.documentElement.dataset.detalle; });

  it('marca la página solo en un equipo limitado', () => {
    aplicarDetalle({ deviceMemory: 8, hardwareConcurrency: 8 });
    expect(document.documentElement.dataset.detalle).toBeUndefined();
    aplicarDetalle({ deviceMemory: 2, hardwareConcurrency: 8 });
    expect(document.documentElement.dataset.detalle).toBe('sencillo');
  });
});
