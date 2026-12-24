/**
 * acciones-fijo.test.js - pagar, corregir, crear, pausar y borrar un pago fijo
 * desde el teléfono (ADR 277): lo que se mueve en las cuentas, y que deshacer
 * lo deja igual.
 */

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { S } from '../../modules/core/state.js';
import { borrarFijo, cambiarFijo, corregirPago, crearFijo, cuentaDelFijo, deshacerPago, fijoPorId, pagarFijo, pausarFijo, reactivarFijo } from '../../modules/dominio/compromisos/acciones-fijo.js';

const saldo = id => S.cuentas.find(c => c.id === id).saldo;
const foto = () => JSON.stringify([S.cuentas, S.gastos, S.compromisos.map(({ id, monto, valorDe }) => ({ id, monto, valorDe: valorDe ?? null }))]);

beforeEach(() => {
  vi.useFakeTimers({ now: new Date('2026-12-22T10:00:00') });
  S.config = {};
  S.ahorro = { fondoEmergencia: { activo: false } };
  S.categoriasPersonalizadas = [];
  S.cuentas = [{ id: 'a', nombre: 'Bancolombia', banco: 'Bancolombia', activa: true, saldo: 500_000 }, { id: 'b', nombre: 'Nequi', banco: 'Nequi', activa: true, saldo: 20_000 }];
  S.gastos = [];
  S.compromisos = [
    { id: 'int', tipo: 'fijo', descripcion: 'Internet', categoria: 'Internet y TV', monto: 120_000, diaPago: 24, frecuencia: 'Mensual', activo: true, fechaCreacion: '2026-12-01' },
    { id: 'luz', tipo: 'fijo', descripcion: 'Luz', categoria: 'Servicios públicos', monto: 89_000, diaPago: 5, frecuencia: 'Mensual', activo: true, fechaCreacion: '2026-12-01' },
  ];
});
afterEach(() => vi.useRealTimers());

describe('pagarFijo', () => {
  it('descuenta de la cuenta, queda ligado al fijo y se deshace entero', () => {
    const antes = foto();
    const r = pagarFijo({ id: 'int', monto: 120_000, cuentaId: 'a' });
    expect(r.ok).toBe(true);
    expect(saldo('a')).toBe(380_000);
    expect(S.gastos).toMatchObject([{ compromisoId: 'int', monto: 120_000, cuentaId: 'a' }]);
    expect(fijoPorId('int').monto).toBe(120_000);
    r.deshacer();
    expect(foto()).toBe(antes);
  });

  it('si no alcanza dice cuánto falta y no toca nada', () => {
    const antes = foto();
    expect(pagarFijo({ id: 'int', monto: 120_000, cuentaId: 'b' })).toEqual({ ok: false, falta: 100_000 });
    expect(foto()).toBe(antes);
  });

  it('con una cuenta que no está en Finko, ninguna cambia', () => {
    pagarFijo({ id: 'int', monto: 120_000, cuentaId: null });
    expect([saldo('a'), saldo('b')]).toEqual([500_000, 20_000]);
    expect(S.gastos).toHaveLength(1);
  });

  it('el valor de uno que cambia queda en lo que suele llegar, y deshacer lo devuelve', () => {
    const r = pagarFijo({ id: 'luz', monto: 95_000, cuentaId: 'a' });
    expect(fijoPorId('luz').monto).toBe(95_000);
    r.deshacer();
    expect(fijoPorId('luz').monto).toBe(89_000);
  });
});

describe('cambiarFijo', () => {
  const suscripcion = () => crearFijo({ nombre: 'Netflix', monto: 30_000, diaPago: 10, categoria: 'Streaming', marca: 'netflix' }).id;

  it('al cambiar el nombre a otra empresa cambia también su marca, y deshacer devuelve las dos', () => {
    const id = suscripcion();
    expect(fijoPorId(id).marcaId).toBe('netflix');
    const deshacer = cambiarFijo(id, { descripcion: 'VIX' });
    expect(fijoPorId(id)).toMatchObject({ descripcion: 'VIX', marcaId: 'vix' });
    deshacer();
    expect(fijoPorId(id)).toMatchObject({ descripcion: 'Netflix', marcaId: 'netflix' });
  });

  it('un nombre sin empresa, u otro dato, conserva la que tenía', () => {
    const id = suscripcion();
    cambiarFijo(id, { descripcion: 'Plan familiar' });
    cambiarFijo(id, { monto: 40_000 });
    expect(fijoPorId(id).marcaId).toBe('netflix');
  });

  it('una empresa de otra categoría no queda guardada: su logo sale del nombre', () => {
    const id = suscripcion();
    cambiarFijo(id, { descripcion: 'Claro' });
    expect(fijoPorId(id).marcaId).toBeNull();
  });
});

describe('corregirPago', () => {
  it('mueve el pago a otra cuenta; si no alcanza, lo deja como estaba', () => {
    const { gastoId } = pagarFijo({ id: 'int', monto: 120_000, cuentaId: 'a' });
    const r = corregirPago(gastoId, { cuentaId: 'b' });
    expect(r.ok).toBe(false);
    expect([saldo('a'), saldo('b')]).toEqual([380_000, 20_000]);
    expect(corregirPago(r.gastoId, { monto: 15_000, cuentaId: 'b' }).ok).toBe(true);
    expect([saldo('a'), saldo('b')]).toEqual([500_000, 5_000]);
  });

  it('"No lo he pagado" quita el pago y devuelve el dinero', () => {
    const { gastoId } = pagarFijo({ id: 'int', monto: 120_000, cuentaId: 'a' });
    expect(deshacerPago(gastoId)).toBe(true);
    expect(saldo('a')).toBe(500_000);
    expect(deshacerPago(gastoId)).toBe(false);
  });
});

describe('crear, pausar y borrar', () => {
  it('crea con el nombre dicho y se deshace', () => {
    const { id, deshacer } = crearFijo({ nombre: 'Gas', monto: 38_000, diaPago: 6, categoria: 'Servicios públicos', cuentaId: 'b' });
    expect(fijoPorId(id)).toMatchObject({ descripcion: 'Gas', monto: 38_000, diaPago: 6, frecuencia: 'Mensual', cuentaPagoId: 'b' });
    expect(cuentaDelFijo(fijoPorId(id)).id).toBe('b');
    deshacer();
    expect(fijoPorId(id)).toBeNull();
  });

  it('una compra a cuotas termina en la última', () => {
    const { id } = crearFijo({ nombre: 'Lavadora', monto: 110_000, diaPago: 28, cuotasTotal: 12 });
    expect(fijoPorId(id)).toMatchObject({ cuotasTotal: 12, fechaFin: '2027-11-28' });
  });

  it('pausar y reactivar; borrar deja lo pagado', () => {
    const despausar = pausarFijo('int');
    expect(fijoPorId('int').pausas).toHaveLength(1);
    despausar();
    pausarFijo('int');
    reactivarFijo('int');
    expect(fijoPorId('int').pausas.every(p => p.hasta)).toBe(true);
    pagarFijo({ id: 'int', monto: 120_000, cuentaId: 'a' });
    const devolver = borrarFijo('int');
    expect(fijoPorId('int')).toBeNull();
    expect(S.gastos).toHaveLength(1);
    devolver();
    expect(fijoPorId('int')).toMatchObject({ descripcion: 'Internet' });
  });
});
