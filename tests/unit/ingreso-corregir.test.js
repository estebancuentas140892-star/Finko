/** Corregir y borrar un ingreso ya anotado (ADR 381): el saldo siempre cuadra, y todo se deshace. */

import { beforeEach, describe, expect, it } from 'vitest';
import { S } from '../../modules/core/state.js';
import { anotarIngreso, borrarIngreso, corregirIngreso } from '../../modules/dominio/tesoreria/acciones/ingresos.js';
import { fuenteDe } from '../../modules/ui/anotar-datos.js';

const datos = (extra = {}) => ({ monto: 80_000, descripcion: 'Torta', categoria: 'Venta', fecha: '2026-12-20', cuentaId: 'a', ...extra });
const saldos = () => S.cuentas.map(c => c.saldo);

beforeEach(() => {
  document.body.innerHTML = '';
  S.cuentas = [{ id: 'a', nombre: 'Nequi', saldo: 100_000, activa: true }, { id: 'b', nombre: 'Efectivo', saldo: 0, activa: true }];
  S.ingresosPuntuales = [];
});

describe('un ingreso ya anotado', () => {
  it('se corrige de valor y de cuenta, y vuelve a como estaba', () => {
    const { id } = anotarIngreso(datos());
    const deshacer = corregirIngreso(id, datos({ monto: 50_000, cuentaId: 'b', descripcion: 'Pan' }));
    expect(saldos()).toEqual([100_000, 50_000]);
    expect(S.ingresosPuntuales).toHaveLength(1);
    expect(S.ingresosPuntuales[0]).toMatchObject({ id, descripcion: 'Pan', monto: 50_000, cuentaId: 'b' });
    deshacer();
    expect(saldos()).toEqual([180_000, 0]);
    expect(S.ingresosPuntuales[0]).toMatchObject({ descripcion: 'Torta', monto: 80_000, cuentaId: 'a' });
  });

  it('el que no movió el saldo tampoco lo mueve al corregirse', () => {
    const { id } = anotarIngreso(datos());
    S.ingresosPuntuales[0].sinEfectoSaldo = true;
    const antes = saldos();
    corregirIngreso(id, datos({ monto: 10_000 }));
    expect(saldos()).toEqual(antes);
  });

  it('se borra, y deshacer dos veces lo devuelve una sola', () => {
    const { id } = anotarIngreso(datos());
    const r = borrarIngreso(id);
    expect([saldos(), S.ingresosPuntuales.length, r.cuentaId]).toEqual([[100_000, 0], 0, 'a']);
    r.deshacer();
    r.deshacer();
    expect([saldos(), S.ingresosPuntuales.length]).toEqual([[180_000, 0], 1]);
  });

  it('uno que ya se repartió no se borra', () => {
    const { id } = anotarIngreso(datos());
    S.ingresosPuntuales[0].repartido = true;
    expect(borrarIngreso(id)).toBeNull();
    expect(saldos()).toEqual([180_000, 0]);
  });
});

it('de qué fue sale del nombre y del tipo, sin inventar', () => {
  expect(fuenteDe({ nombre: 'Un regalo', categoria: 'Otro' })).toBe('Un regalo');
  expect(fuenteDe({ nombre: 'Torta', categoria: 'Venta' })).toBe('Una venta');
  expect(fuenteDe({ nombre: 'Mesada', categoria: 'Pensión' })).toBe('Pensión');
  expect(fuenteDe({ nombre: 'Algo', categoria: null })).toBe('');
});
