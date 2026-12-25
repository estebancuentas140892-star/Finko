/**
 * recibo-gasto.test.js - corregir y borrar un gasto desde su recibo (ADR 276
 * D4 y D5): lo que se mueve en las cuentas, y que deshacer lo deja igual.
 */

import { describe, it, expect, beforeEach } from 'vitest';
import { S } from '../../modules/core/state.js';
import { borrarGasto, corregirGasto } from '../../modules/dominio/gastos/index.js';

const saldo = id => S.cuentas.find(c => c.id === id).saldo;
const gasto = () => S.gastos.find(g => g.id === 'g1');

beforeEach(() => {
  S.config = {};
  S.presupuestos = [];
  S.compromisos = [{ id: 'v', tipo: 'deuda-entidad', categoria: 'Tarjeta de crédito', descripcion: 'Visa', saldoTotal: 0, cuotaMensual: 0, activo: true }];
  S.cuentas = [
    { id: 'a', nombre: 'Nequi', activa: true, saldo: 100_000 },
    { id: 'b', nombre: 'Efectivo', activa: true, saldo: 5_000 },
  ];
  S.gastos = [{ id: 'g1', categoria: 'Restaurantes', nota: 'Almuerzo', monto: 20_000, fecha: '2026-12-20', cuentaId: 'a', compra: { hora: '12:30' }, fechaCreacion: '2026-12-20T12:00:00' }];
});

describe('corregirGasto', () => {
  it('cambiar el valor mueve solo la diferencia y conserva lo demás', () => {
    expect(corregirGasto('g1', { monto: 30_000 }).ok).toBe(true);
    expect(saldo('a')).toBe(90_000);
    expect(gasto()).toMatchObject({ monto: 30_000, nota: 'Almuerzo', categoria: 'Restaurantes', fecha: '2026-12-20', compra: { hora: '12:30' } });
  });

  it('cambiar la cuenta devuelve a una y saca de la otra; si no alcanza, no cambia nada y lo dice', () => {
    const r = corregirGasto('g1', { cuentaId: 'b' });
    expect(r.ok).toBe(false);
    expect(r.falta).toContain('Efectivo');
    expect([saldo('a'), saldo('b'), gasto().cuentaId]).toEqual([100_000, 5_000, 'a']);

    corregirGasto('g1', { monto: 4_000 });
    expect(corregirGasto('g1', { cuentaId: 'b' }).ok).toBe(true);
    expect([saldo('a'), saldo('b'), gasto().cuentaId]).toEqual([120_000, 1_000, 'b']);
  });

  it('pasarlo a la tarjeta devuelve el dinero y sube la deuda; de vuelta, al revés', () => {
    expect(corregirGasto('g1', { cuentaId: 'tc:v', cuotas: 2 }).ok).toBe(true);
    expect(saldo('a')).toBe(120_000);
    expect(S.compromisos[0].saldoTotal).toBe(20_000);
    expect(corregirGasto('g1', { cuentaId: 'a', cuotas: undefined }).ok).toBe(true);
    expect(saldo('a')).toBe(100_000);
    expect(S.compromisos[0].saldoTotal).toBe(0);
  });

  it('el nombre, el día y la categoría no mueven dinero', () => {
    corregirGasto('g1', { nota: 'Cena', fecha: '2026-12-19', categoria: 'Mercado', subcategoriaId: null, caracter: null });
    expect(gasto()).toMatchObject({ nota: 'Cena', fecha: '2026-12-19', categoria: 'Mercado', monto: 20_000 });
    expect(saldo('a')).toBe(100_000);
  });

  it('poner y quitar la factura', () => {
    corregirGasto('g1', { adjuntoId: 'doc1' });
    expect(gasto().adjuntoId).toBe('doc1');
    corregirGasto('g1', { monto: 21_000 });
    expect(gasto().adjuntoId).toBe('doc1');
    corregirGasto('g1', { adjuntoId: null });
    expect(gasto().adjuntoId).toBeNull();
  });

  it('un gasto que ya no está', () => {
    expect(corregirGasto('no', { monto: 1 }).ok).toBe(false);
  });

  it('deshacer deja el mismo gasto y los mismos saldos, también si cambió de cuenta o pasó a la tarjeta', () => {
    const antes = JSON.parse(JSON.stringify(gasto()));
    const saldos = () => [saldo('a'), saldo('b'), S.compromisos[0].saldoTotal];
    const eran = saldos();
    corregirGasto('g1', { monto: 30_000, nota: 'Cena' }).deshacer();
    expect([gasto(), saldos()]).toEqual([antes, eran]);
    corregirGasto('g1', { monto: 4_000, cuentaId: 'b' }).deshacer();
    expect([gasto(), saldos()]).toEqual([antes, eran]);
    corregirGasto('g1', { cuentaId: 'tc:v', cuotas: 3 }).deshacer();
    expect([gasto(), saldos()]).toEqual([antes, eran]);
  });

  it('deshacer un gasto que ya se borró no lo revive ni mueve dinero', () => {
    const { deshacer } = corregirGasto('g1', { monto: 30_000 });
    borrarGasto('g1');
    const era = saldo('a');
    deshacer();
    expect(gasto()).toBeUndefined();
    expect(saldo('a')).toBe(era);
  });
});

describe('borrarGasto', () => {
  it('devuelve el dinero, y deshacer deja el mismo gasto y los mismos saldos', () => {
    const antes = { ...gasto() };
    const r = borrarGasto('g1');
    expect(r.cuentaId).toBe('a');
    expect(S.gastos).toHaveLength(0);
    expect(saldo('a')).toBe(120_000);
    r.deshacer();
    r.deshacer();
    expect(S.gastos).toHaveLength(1);
    expect(gasto()).toMatchObject(antes);
    expect(saldo('a')).toBe(100_000);
  });

  it('una compra con tarjeta baja la deuda y deshacer la vuelve a subir', () => {
    corregirGasto('g1', { cuentaId: 'tc:v', cuotas: 1 });
    const r = borrarGasto('g1');
    expect(S.compromisos[0].saldoTotal).toBe(0);
    r.deshacer();
    expect(S.compromisos[0].saldoTotal).toBe(20_000);
  });

  it('un pago repartido no se borra sin preguntar', () => {
    S.gastos.push({ ...gasto(), id: 'g2', monto: 1_000, cuentaId: 'b' });
    for (const g of S.gastos) g.operacionId = 'x';
    expect(borrarGasto('g1')).toBeNull();
    expect(S.gastos).toHaveLength(2);
  });
});
