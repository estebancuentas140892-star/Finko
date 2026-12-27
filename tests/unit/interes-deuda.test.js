/** El interés de un pago y lo que baja la deuda (ADR 283). */
import { describe, it, expect } from 'vitest';
import { interesDelMes, interesDelPago, loQueBaja, tasaDelMes, tasaSabida, empiezaADeber, tarjetaEnCero } from '../../modules/infra/interes-deuda.js';

const credito = (x = {}) => ({ id: 'd', tipo: 'deuda-entidad', categoria: 'Libre inversión', saldoTotal: 1_000_000, cuotaMensual: 100_000, tasa: 0.24, tasaUnidad: 'EA', diaPago: 10, activo: true, ...x });
const HOY = '2026-12-22';

describe('interes-deuda', () => {
  it('la tasa del mes es la equivalente de la anual', () => {
    expect(tasaDelMes(0.24)).toBeCloseTo(0.01809, 5);
    expect(tasaDelMes(0)).toBe(0);
    expect(tasaDelMes(null)).toBe(0);
  });

  it('a un banco no se le supone 0 %; a una persona, sí', () => {
    expect(tasaSabida(credito({ tasa: null }))).toBeNull();
    expect(tasaSabida(credito({ tasa: 0 }))).toBe(0);
    expect(tasaSabida({ tipo: 'deuda-personal' })).toBe(0);
    expect(tasaSabida(credito({ tasa: 0.02, tasaUnidad: 'mensual' }))).toBeCloseTo(0.26824, 5);
  });

  it('lo que baja un pago: sin el interés ni los otros cobros; los de antes bajan enteros', () => {
    expect(loQueBaja({ monto: 100_000 })).toBe(100_000);
    expect(loQueBaja({ monto: 100_000, interes: 18_000, cargo: { tipo: 'mora', monto: 5_000 } })).toBe(77_000);
    expect(loQueBaja({ monto: 10_000, interes: 18_000 })).toBe(0);
  });

  it('el interés se cobra una vez al mes y no pasa de lo pagado', () => {
    const c = credito();
    const delMes = interesDelMes(c, [], HOY);
    expect(delMes).toBe(Math.round(1_000_000 * tasaDelMes(0.24)));
    expect(interesDelPago(c, [], 100_000, HOY)).toBe(delMes);
    expect(interesDelPago(c, [], 5_000, HOY)).toBeLessThanOrEqual(5_000);
    const ya = [{ compromisoId: 'd', monto: 100_000, interes: delMes, fecha: '2026-12-10' }];
    expect(interesDelPago(c, ya, 50_000, HOY)).toBe(0);
  });

  it('pagar justo lo que se debe la termina', () => {
    expect(loQueBaja({ monto: 1_000_000, interes: interesDelPago(credito(), [], 1_000_000, HOY) })).toBe(1_000_000);
  });

  it('una compra reciente a una cuota con la tarjeta no cobra interés', () => {
    const tc = credito({ categoria: 'Tarjeta de crédito', saldoTotal: 200_000 });
    const compra = [{ compromisoId: 'd', consumoTC: true, cuotas: 1, monto: 200_000, fecha: '2026-12-15' }];
    expect(interesDelMes(tc, compra, HOY)).toBe(0);
    expect(interesDelMes(tc, [], HOY)).toBeGreaterThan(0);
  });

  it('sin saber la tasa no se inventa un interés', () => {
    expect(interesDelPago(credito({ tasa: null }), [], 100_000, HOY)).toBe(0);
  });
});

describe('la tarjeta como medio de pago (ADR 340)', () => {
  const tc = (x = {}) => ({ tipo: 'deuda-entidad', categoria: 'Tarjeta de crédito', cupoTotal: 3_000_000, saldoTotal: 0, ...x });

  it('en cero es la que tiene cupo y no debe; sin cupo sigue siendo una deuda', () => {
    expect(tarjetaEnCero(tc())).toBe(true);
    expect(tarjetaEnCero(tc({ saldoTotal: 1 }))).toBe(false);
    expect(tarjetaEnCero(tc({ cupoTotal: null }))).toBe(false);
    expect(tarjetaEnCero(tc({ saldoTotal: null }))).toBe(false);
    expect(tarjetaEnCero(tc({ categoria: 'Vivienda' }))).toBe(false);
  });

  it('al usarla se empieza a pagar el mes siguiente, también al cambiar de año', () => {
    expect(empiezaADeber(tc(), '2026-11-30')).toEqual({ fechaInicio: '2026-12-01' });
    expect(empiezaADeber(tc(), '2026-12-22')).toEqual({ fechaInicio: '2027-01-01' });
  });

  it('si ya debía, la fecha no se mueve; editar su única compra, sí', () => {
    expect(empiezaADeber(tc({ saldoTotal: 80_000 }), '2026-12-22')).toEqual({});
    expect(empiezaADeber(tc({ saldoTotal: 80_000 }), '2026-12-22', 80_000)).toEqual({ fechaInicio: '2027-01-01' });
    expect(empiezaADeber(tc(), undefined)).toEqual({});
  });
});
