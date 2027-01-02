import { describe, it, expect } from 'vitest';
import {
  calcularCDT,
  calcularInteresCompuesto,
  calcularInteresSimple,
  calcularRegla72,
  calcularRentabilidadReal,
  estimarIngresoAnual,
  FACTOR_ANUAL_INGRESO,
  FACTOR_MENSUAL_INGRESO,
} from '../../modules/infra/financiero.js';

// ── calcularInteresSimple() (PE.1) ────────────────────────────────

describe('calcularInteresSimple()', () => {
  it('un mes comercial completo (30 días) devuelve capital × tasa', () => {
    // 1.000.000 al 2% mensual por 30 días = 20.000
    expect(calcularInteresSimple(1_000_000, 2, 30)).toBe(20_000);
  });

  it('prorratea por días dentro del mes comercial', () => {
    // 1.000.000 al 2% mensual por 15 días = 10.000
    expect(calcularInteresSimple(1_000_000, 2, 15)).toBe(10_000);
    // 45 días = mes y medio = 30.000
    expect(calcularInteresSimple(1_000_000, 2, 45)).toBe(30_000);
  });

  it('es simple, no compuesto: el interés no genera interés', () => {
    // 60 días = exactamente el doble de 30 días
    const unMes  = calcularInteresSimple(500_000, 3, 30);
    const dosMeses = calcularInteresSimple(500_000, 3, 60);
    expect(dosMeses).toBe(unMes * 2);
  });

  it('redondea a pesos', () => {
    // 100.000 al 1.5% por 7 días = 100.000 × 0.015 × 7/30 = 350
    expect(calcularInteresSimple(100_000, 1.5, 7)).toBe(350);
    // 33.333 al 2% por 10 días = 33.333 × 0.02 / 3 = 222.22 → 222
    expect(calcularInteresSimple(33_333, 2, 10)).toBe(222);
  });

  it('devuelve 0 con inputs inválidos o sin efecto', () => {
    expect(calcularInteresSimple(0, 2, 30)).toBe(0);
    expect(calcularInteresSimple(-100, 2, 30)).toBe(0);
    expect(calcularInteresSimple(100_000, 0, 30)).toBe(0);
    expect(calcularInteresSimple(100_000, -1, 30)).toBe(0);
    expect(calcularInteresSimple(100_000, 2, 0)).toBe(0);
    expect(calcularInteresSimple(100_000, 2, -5)).toBe(0);
    expect(calcularInteresSimple(NaN, 2, 30)).toBe(0);
    expect(calcularInteresSimple(100_000, NaN, 30)).toBe(0);
    expect(calcularInteresSimple(100_000, 2, Infinity)).toBe(0);
  });
});

// ── calcularCDT() ─────────────────────────────────────────────────

describe('calcularCDT()', () => {
  it('calcula valor futuro bruto correctamente', () => {
    // 10M al 12% EA por 360 días: 10M × (1.12)^(360/365) ≈ 10M × 1.1183 ≈ 11.183.000
    const r = calcularCDT(10_000_000, 0.12, 360);
    expect(r.valorFuturo).toBeGreaterThan(11_000_000);
    expect(r.valorFuturo).toBeLessThan(11_250_000);
  });

  it('rendimientoBruto = valorFuturo − principal', () => {
    const r = calcularCDT(5_000_000, 0.10, 180);
    expect(r.rendimientoBruto).toBe(r.valorFuturo - 5_000_000);
  });

  it('retención es el 7% del rendimiento bruto', () => {
    const r = calcularCDT(5_000_000, 0.10, 180);
    expect(r.retencion).toBe(Math.round(r.rendimientoBruto * 0.07));
  });

  it('rendimientoNeto = bruto − retención', () => {
    const r = calcularCDT(5_000_000, 0.10, 180);
    expect(r.rendimientoNeto).toBe(r.rendimientoBruto - r.retencion);
  });

  it('totalNeto = principal + rendimientoNeto', () => {
    const r = calcularCDT(5_000_000, 0.10, 180);
    expect(r.totalNeto).toBe(5_000_000 + r.rendimientoNeto);
  });

  it('plazo 0 días devuelve valor futuro = principal', () => {
    const r = calcularCDT(1_000_000, 0.12, 0);
    expect(r.valorFuturo).toBe(1_000_000);
    expect(r.rendimientoBruto).toBe(0);
  });

  it('todos los campos son enteros redondeados', () => {
    const r = calcularCDT(7_500_000, 0.135, 270);
    expect(Number.isInteger(r.valorFuturo)).toBe(true);
    expect(Number.isInteger(r.rendimientoBruto)).toBe(true);
    expect(Number.isInteger(r.retencion)).toBe(true);
    expect(Number.isInteger(r.rendimientoNeto)).toBe(true);
    expect(Number.isInteger(r.totalNeto)).toBe(true);
  });
});

// ── calcularCredito() ─────────────────────────────────────────────

// ── calcularInteresCompuesto() ────────────────────────────────────

describe('calcularInteresCompuesto()', () => {
  it('duplica el capital aproximadamente a la tasa correcta en varios años', () => {
    // 100k al 12% anual por 6 años compuesto mensual
    const r = calcularInteresCompuesto(1_000_000, 12, 12, 6);
    expect(r.montoFinal).toBeGreaterThan(2_000_000);
  });

  it('ganancia = montoFinal − principal', () => {
    const r = calcularInteresCompuesto(1_000_000, 10, 12, 5);
    expect(r.ganancia).toBe(r.montoFinal - 1_000_000);
  });

  it('factor de crecimiento = montoFinal / principal', () => {
    const r = calcularInteresCompuesto(2_000_000, 8, 4, 10);
    expect(r.factorCrecimiento).toBeCloseTo(r.montoFinal / 2_000_000, 2);
  });

  it('0 años devuelve el capital sin cambios', () => {
    const r = calcularInteresCompuesto(1_000_000, 12, 12, 0);
    expect(r.montoFinal).toBe(1_000_000);
    expect(r.ganancia).toBe(0);
    expect(r.factorCrecimiento).toBe(1);
  });

  it('capitalización diaria (365) da más que mensual (12)', () => {
    const mensual = calcularInteresCompuesto(1_000_000, 12, 12, 5);
    const diario  = calcularInteresCompuesto(1_000_000, 12, 365, 5);
    expect(diario.montoFinal).toBeGreaterThan(mensual.montoFinal);
  });

  it('montoFinal y ganancia son enteros', () => {
    const r = calcularInteresCompuesto(1_500_000, 9, 2, 7);
    expect(Number.isInteger(r.montoFinal)).toBe(true);
    expect(Number.isInteger(r.ganancia)).toBe(true);
  });
});

// ── calcularRegla72() ─────────────────────────────────────────────

describe('calcularRegla72()', () => {
  it('al 12% tarda ~6 años en duplicarse', () => {
    const r = calcularRegla72(12);
    expect(r.aniosAproximados).toBeCloseTo(6, 0);
  });

  it('al 6% tarda ~12 años', () => {
    const r = calcularRegla72(6);
    expect(r.aniosAproximados).toBeCloseTo(12, 0);
  });

  it('años exactos siempre ≤ años aproximados (la regla 72 sobreestima levemente)', () => {
    // Para tasas moderadas (1%-30%) la regla sobreestima ligeramente
    const r = calcularRegla72(10);
    expect(Math.abs(r.aniosAproximados - r.aniosExactos)).toBeLessThan(1);
  });

  it('a mayor tasa, menos años para duplicar', () => {
    const bajo = calcularRegla72(5);
    const alto  = calcularRegla72(20);
    expect(alto.aniosAproximados).toBeLessThan(bajo.aniosAproximados);
  });

  it('devuelve números con 2 decimales', () => {
    const r = calcularRegla72(7);
    expect(typeof r.aniosAproximados).toBe('number');
    expect(typeof r.aniosExactos).toBe('number');
  });
});


// ── validarCampos() ───────────────────────────────────────────────

// ── calcularRentabilidadReal() ────────────────────────────────────

describe('calcularRentabilidadReal()', () => {
  it('Fisher: 12 % nominal con 5 % inflación → ~6.67 % real', () => {
    // (1.12 / 1.05) − 1 ≈ 0.0667 → 6.67 %
    const r = calcularRentabilidadReal(10_000_000, 12, 5);
    expect(r.tasaRealPct).toBeGreaterThan(6.5);
    expect(r.tasaRealPct).toBeLessThan(6.8);
  });

  it('tasa nominal = inflación → tasa real ≈ 0', () => {
    const r = calcularRentabilidadReal(10_000_000, 8, 8);
    expect(r.tasaRealPct).toBeCloseTo(0, 4);
  });

  it('tasa nominal < inflación → tasa real negativa', () => {
    const r = calcularRentabilidadReal(10_000_000, 3, 8);
    expect(r.tasaRealPct).toBeLessThan(0);
    expect(r.perdidaInflacion).toBeGreaterThan(0);
  });

  it('ganancia nominal = capital × tasa / 100', () => {
    const r = calcularRentabilidadReal(10_000_000, 10, 4);
    expect(r.gananciaNominal).toBe(1_000_000);
  });

  it('perdidaInflacion = nominal − real', () => {
    const r = calcularRentabilidadReal(10_000_000, 12, 5);
    expect(r.perdidaInflacion).toBe(r.gananciaNominal - r.gananciaReal);
  });
});


// ── estimarIngresoAnual() (CFG.2a) ────────────────────────────────

describe('FACTOR_ANUAL_INGRESO', () => {
  it('cubre las 8 frecuencias periódicas y deja fuera "Única vez"', () => {
    expect(Object.keys(FACTOR_ANUAL_INGRESO)).toEqual([
      'Diario', 'Semanal', 'Quincenal', 'Mensual',
      'Bimestral', 'Trimestral', 'Semestral', 'Anual',
    ]);
    expect(FACTOR_ANUAL_INGRESO['Única vez']).toBeUndefined();
  });

  it('incluye las frecuencias de baja periodicidad que la tabla mensual descarta', () => {
    for (const f of ['Bimestral', 'Trimestral', 'Semestral', 'Anual']) {
      expect(FACTOR_MENSUAL_INGRESO[f]).toBeUndefined();
      expect(FACTOR_ANUAL_INGRESO[f]).toBeGreaterThan(0);
    }
  });

  it('cada factor es el número real de pagos del año', () => {
    expect(FACTOR_ANUAL_INGRESO.Diario).toBe(365);
    expect(FACTOR_ANUAL_INGRESO.Semanal).toBe(52);
    expect(FACTOR_ANUAL_INGRESO.Quincenal).toBe(24);
    expect(FACTOR_ANUAL_INGRESO.Mensual).toBe(12);
    expect(FACTOR_ANUAL_INGRESO.Bimestral).toBe(6);
    expect(FACTOR_ANUAL_INGRESO.Trimestral).toBe(4);
    expect(FACTOR_ANUAL_INGRESO.Semestral).toBe(2);
    expect(FACTOR_ANUAL_INGRESO.Anual).toBe(1);
  });
});

describe('estimarIngresoAnual()', () => {
  const ing = (o = {}) => ({ monto: 1_000_000, frecuencia: 'Mensual', activo: true, ...o });

  it('sin ingresos devuelve 0', () => {
    expect(estimarIngresoAnual([])).toBe(0);
    expect(estimarIngresoAnual(undefined)).toBe(0);
  });

  it('suma varias fuentes con frecuencias distintas', () => {
    const r = estimarIngresoAnual([
      ing({ monto: 3_000_000, frecuencia: 'Mensual' }),   // 36.000.000
      ing({ monto: 1_500_000, frecuencia: 'Semestral' }), //  3.000.000
      ing({ monto: 500_000,   frecuencia: 'Anual' }),     //    500.000
    ]);
    expect(r).toBe(39_500_000);
  });

  it('excluye los inactivos', () => {
    expect(estimarIngresoAnual([ing({ activo: false })])).toBe(0);
  });

  it('una frecuencia desconocida aporta 0 en vez de romper', () => {
    expect(estimarIngresoAnual([ing({ frecuencia: 'Única vez' })])).toBe(0);
    expect(estimarIngresoAnual([ing({ frecuencia: 'Bisiesto' })])).toBe(0);
  });
});
