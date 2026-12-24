/** Lo que se hace con una deuda en el teléfono, y cómo se deshace (ADR 283). */
import { afterEach, beforeEach, describe, it, expect, vi } from 'vitest';
import { S, createInitialState } from '../../modules/core/state.js';
import { anotarCargo, borrarDeuda, cambiarDeuda, cuentaDeLaDeuda, deshacerPagoDeuda, elegirPlan, loMaximo, pagarDeuda, pasarDeudaAFijos, pasarDeudaAMeDeben, pasarFijoADeudas, puedeSerDeuda } from '../../modules/dominio/compromisos/acciones-deuda.js';

const deuda = () => S.compromisos.find(c => c.id === 'd');
const cuenta = () => S.cuentas.find(c => c.id === 'a');

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date(2026, 11, 22, 10));
  Object.assign(S, createInitialState(), {
    cuentas: [{ id: 'a', nombre: 'Bancolombia', tipo: 'Ahorros', saldo: 2_000_000, activa: true }],
    compromisos: [{ id: 'd', tipo: 'deuda-entidad', categoria: 'Libre inversión', descripcion: 'Davivienda', saldoTotal: 1_000_000, cuotaMensual: 100_000, diaPago: 18, tasa: 0.24, tasaUnidad: 'EA', frecuencia: 'Mensual', activo: true, fechaCreacion: '2026-12-01' }],
    gastos: [],
  });
});
afterEach(() => vi.useRealTimers());

describe('pagar una deuda', () => {
  it('la cuota sale entera de la cuenta; la deuda baja sin el interés; deshacer lo devuelve todo', () => {
    const r = pagarDeuda({ id: 'd', monto: 100_000, cuentaId: 'a' });
    const [g] = S.gastos;
    expect(g).toMatchObject({ compromisoId: 'd', monto: 100_000, interes: 18_088 });
    expect(cuenta().saldo).toBe(1_900_000);
    expect(deuda().saldoTotal).toBe(918_088);
    expect(r.saldo).toBe(918_088);
    r.deshacer();
    expect(S.gastos).toEqual([]);
    expect(cuenta().saldo).toBe(2_000_000);
    expect(deuda().saldoTotal).toBe(1_000_000);
  });

  it('un segundo pago del mes no vuelve a cobrar interés', () => {
    pagarDeuda({ id: 'd', monto: 100_000, cuentaId: 'a' });
    pagarDeuda({ id: 'd', monto: 50_000, cuentaId: 'a' });
    expect(deuda().saldoTotal).toBe(868_088);
  });

  it('pagar lo máximo la termina', () => {
    expect(loMaximo(deuda())).toBe(1_018_088);
    expect(pagarDeuda({ id: 'd', monto: loMaximo(deuda()), cuentaId: 'a' }).saldo).toBe(0);
  });

  it('si no alcanza no cambia nada', () => {
    cuenta().saldo = 40_000;
    expect(pagarDeuda({ id: 'd', monto: 100_000, cuentaId: 'a' })).toEqual({ ok: false, falta: 60_000 });
    expect(S.gastos).toEqual([]);
    expect(deuda().saldoTotal).toBe(1_000_000);
  });

  it('con dinero que no está en Finko, las cuentas no cambian', () => {
    pagarDeuda({ id: 'd', monto: 100_000, cuentaId: null });
    expect(cuenta().saldo).toBe(2_000_000);
    expect(deuda().saldoTotal).toBe(918_088);
  });

  it('la mora sale de la misma cuenta y no baja la deuda', () => {
    const r = anotarCargo(pagarDeuda({ id: 'd', monto: 100_000, cuentaId: 'a' }).gastoId, { tipo: 'mora', monto: 15_000 });
    expect(r.ok).toBe(true);
    expect(S.gastos).toHaveLength(1);
    expect(S.gastos[0]).toMatchObject({ monto: 115_000, cargo: { tipo: 'mora', monto: 15_000 } });
    expect(cuenta().saldo).toBe(1_885_000);
    expect(deuda().saldoTotal).toBe(918_088);
    deshacerPagoDeuda(r.gastoId);
    expect(cuenta().saldo).toBe(2_000_000);
    expect(deuda().saldoTotal).toBe(1_000_000);
  });

  it('si la mora no alcanza, el pago queda como estaba', () => {
    cuenta().saldo = 105_000;
    const r = anotarCargo(pagarDeuda({ id: 'd', monto: 100_000, cuentaId: 'a' }).gastoId, { tipo: 'mora', monto: 15_000 });
    expect(r.ok).toBe(false);
    expect(S.gastos).toHaveLength(1);
    expect(S.gastos[0].id).toBe(r.gastoId);
    expect(cuenta().saldo).toBe(5_000);
    expect(deuda().saldoTotal).toBe(918_088);
  });
});

describe('cambiar, pasar y borrar', () => {
  it('con una sola cuenta, se paga de esa; con varias, de la última usada', () => {
    expect(cuentaDeLaDeuda(deuda()).id).toBe('a');
    S.cuentas.push({ id: 'n', nombre: 'Nequi', tipo: 'Nequi', saldo: 500_000, activa: true });
    expect(cuentaDeLaDeuda(deuda())).toBeNull();
    pagarDeuda({ id: 'd', monto: 100_000, cuentaId: 'n' });
    expect(cuentaDeLaDeuda(deuda()).id).toBe('n');
  });

  it('cambiar un dato y volver atrás', () => {
    const volver = cambiarDeuda('d', { tasa: 0.02, tasaUnidad: 'mensual' });
    expect(deuda()).toMatchObject({ tasa: 0.02, tasaUnidad: 'mensual' });
    volver();
    expect(deuda()).toMatchObject({ tasa: 0.24, tasaUnidad: 'EA' });
  });

  it('la forma de pagar se guarda sin perder lo demás', () => {
    elegirPlan({ extra: 200_000 });
    const volver = elegirPlan({ forma: 'bolaNieve' });
    expect(S.config.planDeudas).toEqual({ extra: 200_000, forma: 'bolaNieve' });
    volver();
    expect(S.config.planDeudas).toEqual({ extra: 200_000 });
  });

  it('a Fijos y de vuelta: lo que se pagó en el camino baja la deuda', () => {
    pasarDeudaAFijos('d');
    const c = S.compromisos[0];
    expect(c).toMatchObject({ id: 'd', tipo: 'fijo', monto: 100_000, saldoTotal: null });
    expect(puedeSerDeuda(c)).toBe(true);
    S.gastos.push({ id: 'g', compromisoId: 'd', monto: 100_000, fecha: '2026-12-22' });
    pasarFijoADeudas('d');
    expect(deuda()).toMatchObject({ tipo: 'deuda-entidad', saldoTotal: 900_000, cuotaMensual: 100_000, tasa: 0.24, eraDeuda: null });
  });

  it('a Me deben y de vuelta', () => {
    const volver = pasarDeudaAMeDeben('d');
    expect(S.compromisos).toEqual([]);
    expect(S.personales).toHaveLength(1);
    expect(S.personales[0]).toMatchObject({ persona: 'Davivienda', monto: 1_000_000 });
    expect(cuenta().saldo).toBe(2_000_000);
    volver();
    expect(S.personales).toEqual([]);
    expect(deuda().saldoTotal).toBe(1_000_000);
  });

  it('borrarla deja sus pagos; el dinero que entró con ella sale, y vuelve al deshacer', () => {
    pagarDeuda({ id: 'd', monto: 100_000, cuentaId: 'a' });
    Object.assign(deuda(), { cuentaOrigenId: 'a', montoAcreditado: 500_000 });
    const volver = borrarDeuda('d');
    expect(deuda()).toBeUndefined();
    expect(S.gastos).toHaveLength(1);
    expect(cuenta().saldo).toBe(1_400_000);
    volver();
    expect(deuda().saldoTotal).toBe(918_088);
    expect(cuenta().saldo).toBe(1_900_000);
  });
});
