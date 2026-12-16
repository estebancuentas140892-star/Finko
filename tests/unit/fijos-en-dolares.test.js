/**
 * USD.1: un gasto fijo que se cobra en dólares guarda su valor y la tasa;
 * `monto` son sus pesos y cada pago le enseña la tasa del mes siguiente.
 */
import { describe, it, expect, beforeEach } from 'vitest';
import { S, createInitialState } from '../../modules/core/state.js';
import { leerDolares, pesosDeDolares, textoDolares, normalizarCompromiso, validarCompromiso } from '../../modules/dominio/compromisos/logic.js';
import { aplicarPagosCompromisos, tasaDeCobroEnDolares } from '../../modules/infra/pago-compromiso.js';
import { htmlDetalleFijo } from '../../modules/dominio/compromisos/views/detalle.js';
import { renderFormGastoFijo } from '../../modules/dominio/compromisos/views/formularios.js';

const datos = (extra = {}) => ({
  tipo: 'fijo', descripcion: 'Netflix', categoria: 'Streaming', monto: '60000', frecuencia: 'Mensual', diaPago: '5', ...extra,
});

describe('leer y escribir dólares', () => {
  it('leerDolares: coma decimal, punto decimal y miles', () => {
    expect(leerDolares('15,99')).toBe(15.99);
    expect(leerDolares('15.99')).toBe(15.99);
    expect(leerDolares('1.234,50')).toBe(1234.5);
    expect(leerDolares('4.000')).toBe(4000);
    expect(leerDolares('')).toBeNull();
    expect(leerDolares('0')).toBeNull();
  });

  it('pesosDeDolares y textoDolares', () => {
    expect(pesosDeDolares(15.99, 4_000)).toBe(63_960);
    expect(pesosDeDolares(15.99, 0)).toBe(0);
    expect(textoDolares(15.99)).toBe('USD 15,99');
    expect(textoDolares(50)).toBe('USD 50');
  });
});

describe('el fijo en dólares (normalizar y validar)', () => {
  it('con valor y tasa: guarda los dos y los pesos en monto', () => {
    expect(normalizarCompromiso(datos({ montoUSD: '15,99', tasaUSD: '4000' }))).toMatchObject({ montoUSD: 15.99, tasaUSD: 4_000, monto: 63_960 });
  });

  it('sin dólares: los dos en null y el monto escrito', () => {
    expect(normalizarCompromiso(datos())).toMatchObject({ montoUSD: null, tasaUSD: null, monto: 60_000 });
  });

  it('con dólares y sin tasa, el error lo dice', () => {
    expect(validarCompromiso(datos({ montoUSD: '15,99', tasaUSD: '' }))).toContain('Escribe a cuánto está el dólar. Por ejemplo: 4.000');
    expect(validarCompromiso(datos({ montoUSD: '15,99', tasaUSD: '4000' }))).toEqual([]);
  });
});

describe('cada pago ajusta la tasa', () => {
  const NETFLIX = { id: 'k1', descripcion: 'Netflix', tipo: 'fijo', categoria: 'Streaming', monto: 63_960, montoUSD: 15.99, tasaUSD: 4_000, frecuencia: 'Mensual', diaPago: 16, activo: true, fechaCreacion: '2026-11-01T12:00:00.000Z' };

  beforeEach(() => {
    Object.assign(S, createInitialState());
    S.cuentas = [{ id: 'c1', nombre: 'Bancolombia', banco: 'Otro', tipo: 'Ahorros', saldo: 1_000_000, activa: true, fechaCreacion: '2025-01-01T00:00:00.000Z' }];
    S.compromisos = [{ ...NETFLIX }];
    S.gastos = [];
  });

  it('tasaDeCobroEnDolares: lo pagado entre el valor en dólares; solo un período y si cambia', () => {
    expect(tasaDeCobroEnDolares(NETFLIX, 66_358)).toBe(4_150);
    expect(tasaDeCobroEnDolares(NETFLIX, 63_960)).toBeNull();
    expect(tasaDeCobroEnDolares(NETFLIX, 132_000, 2)).toBeNull();
    expect(tasaDeCobroEnDolares({ ...NETFLIX, montoUSD: null }, 66_358)).toBeNull();
  });

  it('pagar lo que cobraron deja la tasa y los pesos del próximo mes', () => {
    aplicarPagosCompromisos([{ comp: S.compromisos[0], fecha: '2026-11-16', partes: [{ cuentaId: 'c1', monto: 66_358 }] }]);
    expect(S.compromisos[0]).toMatchObject({ tasaUSD: 4_150, monto: 66_358, montoUSD: 15.99 });
  });

  it('la ficha dice "En dólares: USD 15,99 a $4.000 el dólar"', () => {
    document.body.innerHTML = htmlDetalleFijo(S.compromisos[0], { prefijoMes: '2026-11' });
    const fila = document.querySelector('[data-paso="En dólares"]');
    expect(fila.querySelector('.ficha-fijo__v').textContent).toBe('USD 15,99 a $4.000 el dólar');
  });

  it('el formulario trae "En dólares" como opcional, con sus dos campos', () => {
    document.body.innerHTML = renderFormGastoFijo();
    const bloque = document.querySelector('[data-opcional="En dólares"]');
    expect(bloque.dataset.tituloOpcional).toBe('¿Te lo cobran en dólares?');
    expect(bloque.querySelector('[name="montoUSD"]')).not.toBeNull();
    expect(bloque.querySelector('[name="tasaUSD"]').hasAttribute('data-miles')).toBe(true);
  });
});
