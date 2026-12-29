/**
 * misma-vuelta.test.js - una cuenta se hace una vez por pintada y nunca queda vieja (ADR 379).
 */

import { describe, it, expect, vi } from 'vitest';
import { EventBus } from '../../modules/core/state.js';
import { abrirVueltaDeArranque, enLaMismaVuelta, unaPorVuelta } from '../../modules/infra/misma-vuelta.js';

const copiar = (v) => [...v];

describe('unaPorVuelta()', () => {
  it('dentro de una pintada calcula una vez; afuera, siempre', () => {
    const cuenta = vi.fn((n) => [n]);
    const una = unaPorVuelta(cuenta, copiar);
    enLaMismaVuelta(() => { una(1); una(1); una(2); });
    expect(cuenta).toHaveBeenCalledTimes(2);
    una(1); una(1);
    expect(cuenta).toHaveBeenCalledTimes(4);
  });

  it('la pintada siguiente vuelve a calcular', () => {
    let dato = 1;
    const una = unaPorVuelta(() => [dato], copiar);
    expect(enLaMismaVuelta(() => una())).toEqual([1]);
    dato = 2;
    expect(enLaMismaVuelta(() => una())).toEqual([2]);
  });

  it('si algo cambia a mitad de la pintada, no devuelve lo viejo', () => {
    let dato = 1;
    const una = unaPorVuelta(() => [dato], copiar);
    enLaMismaVuelta(() => {
      expect(una()).toEqual([1]);
      dato = 2;
      EventBus.emit('state:change', { section: 'gastos' });
      expect(una()).toEqual([2]);
    });
  });

  it('cada quien recibe su copia', () => {
    const una = unaPorVuelta(() => [3, 1, 2], copiar);
    enLaMismaVuelta(() => {
      una().sort();
      expect(una()).toEqual([3, 1, 2]);
    });
  });

  it('un error no deja la vuelta abierta, y una vuelta dentro de otra comparte', () => {
    const cuenta = vi.fn(() => []);
    const una = unaPorVuelta(cuenta, copiar);
    expect(() => enLaMismaVuelta(() => { throw new Error('x'); })).toThrow('x');
    una(); una();
    expect(cuenta).toHaveBeenCalledTimes(2);
    enLaMismaVuelta(() => { una(); enLaMismaVuelta(una); una(); });
    expect(cuenta).toHaveBeenCalledTimes(3);
  });

  it('la del arranque se cierra sola al terminar el código que corre', async () => {
    const cuenta = vi.fn(() => []);
    const una = unaPorVuelta(cuenta, copiar);
    abrirVueltaDeArranque();
    una(); una();
    expect(cuenta).toHaveBeenCalledTimes(1);
    await Promise.resolve();
    una(); una();
    expect(cuenta).toHaveBeenCalledTimes(3);
  });
});
