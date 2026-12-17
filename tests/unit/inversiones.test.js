/**
 * tests/unit/inversiones.test.js - cobertura de inversiones/logic.js (J.2a + J.2b).
 *
 * Casi todo es lógica pura (logic.js). La excepción es el formulario: INV.1 le
 * agregó la pregunta del origen del dinero, y qué rama se dibuja y cuál viene
 * sugerida depende de `S.cuentas`, así que se prueba el HTML que genera
 * `renderFormInversion()`. El movimiento de saldo en sí (descuento al registrar,
 * devolución al eliminar) vive en index.js y se verifica en
 * `tests/e2e/ahorro-inversion.test.js`, que es donde se puede recorrer el modal
 * y el diálogo de confirmación de verdad.
 */

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { S } from '../../modules/core/state.js';
import { renderFormInversion, renderInversion } from '../../modules/dominio/inversiones/view.js';
import {
  datoInversion, htmlDetalleInversion,
  TEJAS_INVERSION, nombreCuentaInversion, htmlOrigenesInversion, vivaNuevaInversion, avisoInversion,
} from '../../modules/dominio/inversiones/detalle.js';
import {
  TIPOS_INVERSION, TASA_EA_MAX, PLAZO_MESES_MAX,
  calcularTotalInvertido, calcularPorTipo, ordenarInversionesPorMonto,
  validarTipoInversion, validarNombreInversion, validarMontoInversion,
  validarTasaEAInversion, validarPlazoMeses, validarFechaInicio, validarInversion,
  normalizarMontoInversion, normalizarTasaEAInversion, normalizarPlazoMeses,
  normalizarInversion,
  esProyectable, proyectarInversion, proyectarPortafolio,
  tasaPromedioPonderada, calcularRentabilidadRealPortafolio,
  detectarNudgesInversion, UMBRAL_CONCENTRACION_PCT, UMBRAL_VARIABLE_PCT,
  rasgoTipo, explicacionTipo, fechaVencimientoInversion,
  columnasPortafolio, momentoInversion,
  ORIGENES_INVERSION, DIAS_ORIGEN_RECIENTE, origenSugerido, validarOrigenInversion,
} from '../../modules/dominio/inversiones/logic.js';

// ── Constantes ─────────────────────────────────────────────────────

describe('TIPOS_INVERSION', () => {
  it('incluye los tipos esperados', () => {
    expect(TIPOS_INVERSION).toEqual(['CDT', 'Fondo', 'Acciones', 'Cripto', 'Otro']);
  });
});

// ── calcularTotalInvertido ─────────────────────────────────────────

describe('calcularTotalInvertido()', () => {
  it('devuelve 0 con input no válido', () => {
    expect(calcularTotalInvertido(null)).toBe(0);
    expect(calcularTotalInvertido(undefined)).toBe(0);
    expect(calcularTotalInvertido('x')).toBe(0);
  });

  it('devuelve 0 con array vacío', () => {
    expect(calcularTotalInvertido([])).toBe(0);
  });

  it('suma los montos válidos', () => {
    expect(calcularTotalInvertido([
      { monto: 1_000_000 }, { monto: 2_500_000 }, { monto: 500_000 },
    ])).toBe(4_000_000);
  });

  it('ignora montos no positivos o no numéricos', () => {
    expect(calcularTotalInvertido([
      { monto: 1_000_000 }, { monto: -5000 }, { monto: 0 }, { monto: 'abc' }, {},
    ])).toBe(1_000_000);
  });
});

// ── calcularPorTipo ────────────────────────────────────────────────

describe('calcularPorTipo()', () => {
  it('devuelve [] con input no válido o vacío', () => {
    expect(calcularPorTipo(null)).toEqual([]);
    expect(calcularPorTipo([])).toEqual([]);
  });

  it('agrupa por tipo, suma y calcula porcentajes', () => {
    const r = calcularPorTipo([
      { tipo: 'CDT', monto: 6_000_000 },
      { tipo: 'Acciones', monto: 2_000_000 },
      { tipo: 'CDT', monto: 2_000_000 },
    ]);
    expect(r).toEqual([
      { tipo: 'CDT', total: 8_000_000, pct: 80 },
      { tipo: 'Acciones', total: 2_000_000, pct: 20 },
    ]);
  });

  it('ordena de mayor a menor monto', () => {
    const r = calcularPorTipo([
      { tipo: 'Cripto', monto: 1_000_000 },
      { tipo: 'Fondo', monto: 9_000_000 },
    ]);
    expect(r[0].tipo).toBe('Fondo');
  });

  it('trata items sin tipo como "Otro"', () => {
    const r = calcularPorTipo([{ monto: 1_000_000 }]);
    expect(r[0].tipo).toBe('Otro');
  });

  it('ignora montos no positivos', () => {
    const r = calcularPorTipo([{ tipo: 'CDT', monto: 0 }, { tipo: 'CDT', monto: -1 }]);
    expect(r).toEqual([]);
  });
});

// ── ordenarInversionesPorMonto ─────────────────────────────────────

describe('ordenarInversionesPorMonto()', () => {
  it('devuelve [] con input no válido', () => {
    expect(ordenarInversionesPorMonto(null)).toEqual([]);
  });

  it('ordena descendente por monto sin mutar el original', () => {
    const orig = [{ monto: 1 }, { monto: 100 }, { monto: 50 }];
    const r = ordenarInversionesPorMonto(orig);
    expect(r.map(x => x.monto)).toEqual([100, 50, 1]);
    expect(orig.map(x => x.monto)).toEqual([1, 100, 50]); // sin mutar
  });
});

// ── Validaciones ───────────────────────────────────────────────────

describe('validarTipoInversion()', () => {
  it('acepta tipos válidos', () => {
    for (const t of TIPOS_INVERSION) expect(validarTipoInversion(t)).toEqual([]);
  });
  it('rechaza tipo no listado o no string', () => {
    expect(validarTipoInversion('Bono')).toHaveLength(1);
    expect(validarTipoInversion('')).toHaveLength(1);
    expect(validarTipoInversion(null)).toHaveLength(1);
  });
});

describe('validarNombreInversion()', () => {
  it('acepta un nombre normal', () => {
    expect(validarNombreInversion('CDT Bancolombia')).toEqual([]);
  });
  it('rechaza vacío o solo espacios', () => {
    expect(validarNombreInversion('')).toHaveLength(1);
    expect(validarNombreInversion('   ')).toHaveLength(1);
    expect(validarNombreInversion(null)).toHaveLength(1);
  });
  it('rechaza nombre de más de 60 caracteres', () => {
    expect(validarNombreInversion('a'.repeat(61))).toHaveLength(1);
    expect(validarNombreInversion('a'.repeat(60))).toEqual([]);
  });
});

describe('validarMontoInversion()', () => {
  it('acepta monto positivo', () => {
    expect(validarMontoInversion(1_000_000)).toEqual([]);
    expect(validarMontoInversion('500000')).toEqual([]);
  });
  it('rechaza cero, negativo o no numérico', () => {
    expect(validarMontoInversion(0)).toHaveLength(1);
    expect(validarMontoInversion(-100)).toHaveLength(1);
    expect(validarMontoInversion('abc')).toHaveLength(1);
  });
});

describe('validarTasaEAInversion()', () => {
  it('acepta vacío (opcional)', () => {
    expect(validarTasaEAInversion('')).toEqual([]);
    expect(validarTasaEAInversion(null)).toEqual([]);
  });
  it('acepta 0 y valores dentro de rango', () => {
    expect(validarTasaEAInversion(0)).toEqual([]);
    expect(validarTasaEAInversion(12.5)).toEqual([]);
    expect(validarTasaEAInversion(TASA_EA_MAX)).toEqual([]);
  });
  it('rechaza negativo, fuera de rango o no numérico', () => {
    expect(validarTasaEAInversion(-1)).toHaveLength(1);
    expect(validarTasaEAInversion(TASA_EA_MAX + 1)).toHaveLength(1);
    expect(validarTasaEAInversion('abc')).toHaveLength(1);
  });
});

describe('validarPlazoMeses()', () => {
  it('acepta vacío (opcional) y 0', () => {
    expect(validarPlazoMeses('')).toEqual([]);
    expect(validarPlazoMeses(0)).toEqual([]);
  });
  it('acepta entero positivo dentro de rango', () => {
    expect(validarPlazoMeses(12)).toEqual([]);
    expect(validarPlazoMeses(PLAZO_MESES_MAX)).toEqual([]);
  });
  it('rechaza no entero, negativo o fuera de rango', () => {
    expect(validarPlazoMeses(1.5)).toHaveLength(1);
    expect(validarPlazoMeses(-3)).toHaveLength(1);
    expect(validarPlazoMeses(PLAZO_MESES_MAX + 1)).toHaveLength(1);
  });
});

describe('validarFechaInicio()', () => {
  it('acepta formato YYYY-MM-DD', () => {
    expect(validarFechaInicio('2026-06-01')).toEqual([]);
  });
  it('rechaza vacío o formato inválido', () => {
    expect(validarFechaInicio('')).toHaveLength(1);
    expect(validarFechaInicio('01/06/2026')).toHaveLength(1);
    expect(validarFechaInicio(null)).toHaveLength(1);
  });
});

describe('validarInversion()', () => {
  const valido = {
    tipo: 'CDT', nombre: 'CDT XYZ', monto: 1_000_000,
    tasaEA: 11, plazoMeses: 12, fechaInicio: '2026-06-01',
  };

  it('no devuelve errores con datos válidos', () => {
    expect(validarInversion(valido)).toEqual([]);
  });

  it('acumula múltiples errores', () => {
    const errores = validarInversion({
      tipo: 'Bono', nombre: '', monto: 0,
      tasaEA: -5, plazoMeses: 1.5, fechaInicio: 'mal',
    });
    expect(errores.length).toBeGreaterThanOrEqual(6);
  });

  it('campos opcionales vacíos no generan error', () => {
    expect(validarInversion({ ...valido, tasaEA: '', plazoMeses: '' })).toEqual([]);
  });

  it('tolera datos null', () => {
    expect(Array.isArray(validarInversion(null))).toBe(true);
    expect(validarInversion(null).length).toBeGreaterThan(0);
  });
});

// ── Normalización ──────────────────────────────────────────────────

describe('normalizarMontoInversion()', () => {
  it('redondea a entero', () => {
    expect(normalizarMontoInversion('1000000.7')).toBe(1_000_001);
  });
  it('devuelve 0 para inválido o no positivo', () => {
    expect(normalizarMontoInversion('abc')).toBe(0);
    expect(normalizarMontoInversion(-5)).toBe(0);
  });
});

describe('normalizarTasaEAInversion()', () => {
  it('redondea a 2 decimales', () => {
    expect(normalizarTasaEAInversion('11.456')).toBe(11.46);
  });
  it('acota al máximo', () => {
    expect(normalizarTasaEAInversion(TASA_EA_MAX + 50)).toBe(TASA_EA_MAX);
  });
  it('devuelve 0 para vacío o inválido', () => {
    expect(normalizarTasaEAInversion('')).toBe(0);
    expect(normalizarTasaEAInversion('abc')).toBe(0);
    expect(normalizarTasaEAInversion(-1)).toBe(0);
  });
});

describe('normalizarPlazoMeses()', () => {
  it('trunca a entero', () => {
    expect(normalizarPlazoMeses('12.9')).toBe(12);
  });
  it('acota al máximo', () => {
    expect(normalizarPlazoMeses(PLAZO_MESES_MAX + 10)).toBe(PLAZO_MESES_MAX);
  });
  it('devuelve 0 para vacío o inválido', () => {
    expect(normalizarPlazoMeses('')).toBe(0);
    expect(normalizarPlazoMeses(-3)).toBe(0);
  });
});

describe('normalizarInversion()', () => {
  it('construye un objeto normalizado completo', () => {
    const r = normalizarInversion({
      tipo: 'CDT', nombre: '  CDT XYZ  ', monto: '1000000.4',
      tasaEA: '11.5', plazoMeses: '12', fechaInicio: '2026-06-01',
    });
    expect(r).toEqual({
      tipo: 'CDT', nombre: 'CDT XYZ', monto: 1_000_000,
      tasaEA: 11.5, plazoMeses: 12, fechaInicio: '2026-06-01',
    });
  });

  it('tipo no válido cae a "Otro"', () => {
    expect(normalizarInversion({ tipo: 'Bono', nombre: 'x', monto: 1, fechaInicio: '2026-01-01' }).tipo).toBe('Otro');
  });

  it('opcionales ausentes quedan en 0', () => {
    const r = normalizarInversion({ tipo: 'Cripto', nombre: 'BTC', monto: 500_000, fechaInicio: '2026-06-01' });
    expect(r.tasaEA).toBe(0);
    expect(r.plazoMeses).toBe(0);
  });

  it('tolera datos null sin lanzar', () => {
    const r = normalizarInversion(null);
    expect(r.tipo).toBe('Otro');
    expect(r.monto).toBe(0);
  });
});

// ── normalizarInversion(datos, inversionExistente) - EDIT.1 ────────

describe('normalizarInversion() - modo edición (EDIT.1)', () => {
  const datosEditados = {
    tipo: 'Fondo', nombre: 'Fondo renombrado', monto: '2000000',
    tasaEA: '9', plazoMeses: '6', fechaInicio: '2026-08-01',
  };

  it('sin inversionExistente, se comporta igual que antes: sin cuentaId', () => {
    const r = normalizarInversion(datosEditados);
    expect('cuentaId' in r).toBe(false);
  });

  it('con existente sin cuentaId, el resultado tampoco lo agrega', () => {
    const existente = { id: 'i1', tipo: 'CDT', nombre: 'X', monto: 1_000_000, fechaInicio: '2026-01-01' };
    const r = normalizarInversion(datosEditados, existente);
    expect('cuentaId' in r).toBe(false);
  });

  it('con existente con cuentaId, lo preserva aunque el form no lo envíe', () => {
    const existente = { id: 'i1', tipo: 'CDT', nombre: 'X', monto: 1_000_000, fechaInicio: '2026-01-01', cuentaId: 'cta1' };
    const r = normalizarInversion(datosEditados, existente);
    expect(r.cuentaId).toBe('cta1');
  });

  it('ignora un origen/cuentaId que llegara en datos: el existente manda', () => {
    const existente = { id: 'i1', tipo: 'CDT', nombre: 'X', monto: 1_000_000, fechaInicio: '2026-01-01', cuentaId: 'cta1' };
    const r = normalizarInversion({ ...datosEditados, origen: 'cuenta', cuentaId: 'cta9' }, existente);
    expect(r.cuentaId).toBe('cta1');
  });

  it('actualiza tipo, nombre, monto, tasa, plazo y fecha normalmente', () => {
    const existente = { id: 'i1', tipo: 'CDT', nombre: 'CDT viejo', monto: 1_000_000, tasaEA: 10, plazoMeses: 12, fechaInicio: '2026-01-01' };
    const r = normalizarInversion(datosEditados, existente);
    expect(r).toEqual({
      tipo: 'Fondo', nombre: 'Fondo renombrado', monto: 2_000_000,
      tasaEA: 9, plazoMeses: 6, fechaInicio: '2026-08-01',
    });
  });
});

// ── J.2b: proyección al vencimiento ────────────────────────────────

describe('esProyectable()', () => {
  it('true con tasa, plazo y monto positivos', () => {
    expect(esProyectable({ monto: 1_000_000, tasaEA: 10, plazoMeses: 12 })).toBe(true);
  });
  it('false sin tasa (retorno variable)', () => {
    expect(esProyectable({ monto: 1_000_000, tasaEA: 0, plazoMeses: 12 })).toBe(false);
  });
  it('false sin plazo (posición abierta)', () => {
    expect(esProyectable({ monto: 1_000_000, tasaEA: 10, plazoMeses: 0 })).toBe(false);
  });
  it('false sin monto válido', () => {
    expect(esProyectable({ monto: 0, tasaEA: 10, plazoMeses: 12 })).toBe(false);
    expect(esProyectable(null)).toBe(false);
  });
});

describe('proyectarInversion()', () => {
  it('CDT a 12 meses aplica retención 7 % sobre el rendimiento', () => {
    // 5.000.000 al 11,5 % EA por 12 meses (≈365 días).
    const r = proyectarInversion({ tipo: 'CDT', monto: 5_000_000, tasaEA: 11.5, plazoMeses: 12 });
    expect(r.aplicaRetencion).toBe(true);
    expect(r.valorFuturoBruto).toBe(5_575_000);
    expect(r.retencion).toBe(40_250);          // 575.000 × 7 %
    expect(r.valorFuturo).toBe(5_534_750);      // neto tras retención
    expect(r.rendimiento).toBe(534_750);
  });

  it('Fondo crece compuesto al EA sin retención', () => {
    // 2.000.000 al 8 % EA por 24 meses → ×(1,08)^2 = 2.332.800.
    const r = proyectarInversion({ tipo: 'Fondo', monto: 2_000_000, tasaEA: 8, plazoMeses: 24 });
    expect(r.aplicaRetencion).toBe(false);
    expect(r.retencion).toBe(0);
    expect(r.valorFuturo).toBe(2_332_800);
    expect(r.rendimiento).toBe(332_800);
  });

  it('Acciones con tasa y plazo se proyectan como crecimiento compuesto', () => {
    const r = proyectarInversion({ tipo: 'Acciones', monto: 1_000_000, tasaEA: 10, plazoMeses: 12 });
    expect(r.aplicaRetencion).toBe(false);
    expect(r.valorFuturo).toBe(1_100_000);
  });

  it('devuelve null si no es proyectable', () => {
    expect(proyectarInversion({ tipo: 'Cripto', monto: 1_000_000, tasaEA: 0, plazoMeses: 0 })).toBeNull();
    expect(proyectarInversion(null)).toBeNull();
  });
});

describe('proyectarPortafolio()', () => {
  it('devuelve base en cero con input no válido', () => {
    const r = proyectarPortafolio(null);
    expect(r.totalInvertido).toBe(0);
    expect(r.proyectables).toBe(0);
  });

  it('agrega proyectables y cuenta los no proyectables a su valor invertido', () => {
    const r = proyectarPortafolio([
      { tipo: 'CDT', monto: 5_000_000, tasaEA: 11.5, plazoMeses: 12 }, // → 5.534.750
      { tipo: 'Cripto', monto: 1_000_000, tasaEA: 0, plazoMeses: 0 },  // no proyectable
    ]);
    expect(r.totalInvertido).toBe(6_000_000);
    expect(r.totalProyectado).toBe(6_534_750); // 5.534.750 + 1.000.000
    expect(r.rendimientoEsperado).toBe(534_750);
    expect(r.proyectables).toBe(1);
    expect(r.noProyectables).toBe(1);
  });

  it('ignora montos no positivos', () => {
    const r = proyectarPortafolio([{ tipo: 'CDT', monto: 0, tasaEA: 10, plazoMeses: 12 }]);
    expect(r.totalInvertido).toBe(0);
  });
});

describe('tasaPromedioPonderada()', () => {
  it('pondera por monto solo los proyectables', () => {
    // (5M×11,5 + 2M×8) / 7M = 10,5.
    const r = tasaPromedioPonderada([
      { tipo: 'CDT', monto: 5_000_000, tasaEA: 11.5, plazoMeses: 12 },
      { tipo: 'Fondo', monto: 2_000_000, tasaEA: 8, plazoMeses: 24 },
      { tipo: 'Cripto', monto: 9_000_000, tasaEA: 0, plazoMeses: 0 }, // excluido
    ]);
    expect(r).toBe(10.5);
  });

  it('null si no hay proyectables', () => {
    expect(tasaPromedioPonderada([{ tipo: 'Cripto', monto: 1_000_000, tasaEA: 0, plazoMeses: 0 }])).toBeNull();
    expect(tasaPromedioPonderada(null)).toBeNull();
  });
});

describe('calcularRentabilidadRealPortafolio()', () => {
  it('ajusta la tasa nominal ponderada por inflación (Fisher)', () => {
    const r = calcularRentabilidadRealPortafolio([
      { tipo: 'CDT', monto: 5_000_000, tasaEA: 11.5, plazoMeses: 12 },
      { tipo: 'Fondo', monto: 2_000_000, tasaEA: 8, plazoMeses: 24 },
    ], 3);
    expect(r.tasaNominalPct).toBe(10.5);
    expect(r.capital).toBe(7_000_000);
    // real = (1,105/1,03 - 1) ≈ 7,28 %.
    expect(r.tasaRealPct).toBeGreaterThan(7);
    expect(r.tasaRealPct).toBeLessThan(7.5);
    expect(r.tasaRealPct).toBeLessThan(r.tasaNominalPct);
  });

  it('null si no hay holdings proyectables', () => {
    expect(calcularRentabilidadRealPortafolio([], 3)).toBeNull();
    expect(calcularRentabilidadRealPortafolio([{ tipo: 'Cripto', monto: 1_000_000, tasaEA: 0, plazoMeses: 0 }], 3)).toBeNull();
  });
});

// ── J.2c: nudges educativos ────────────────────────────────────────

describe('detectarNudgesInversion()', () => {
  const cdt  = { tipo: 'CDT', monto: 5_000_000, tasaEA: 11.5, plazoMeses: 12 };
  const fic  = { tipo: 'Fondo', monto: 5_000_000, tasaEA: 8, plazoMeses: 24 };
  const btc  = { tipo: 'Cripto', monto: 5_000_000, tasaEA: 0, plazoMeses: 0 };

  const ids = (nudges) => nudges.map(n => n.id);

  it('devuelve [] sin inversiones', () => {
    expect(detectarNudgesInversion([], { fondoActivo: true, fondoCompletado: true })).toEqual([]);
    expect(detectarNudgesInversion(null)).toEqual([]);
  });

  it('ignora montos no positivos al evaluar', () => {
    expect(detectarNudgesInversion([{ tipo: 'CDT', monto: 0 }], { fondoActivo: true, fondoCompletado: true })).toEqual([]);
  });

  it('fondo no activo: nudge high "fondo-primero"', () => {
    const n = detectarNudgesInversion([cdt], { fondoActivo: false });
    const fondo = n.find(x => x.id === 'fondo-primero');
    expect(fondo).toBeDefined();
    expect(fondo.nivel).toBe('nudge-high');
  });

  it('fondo activo pero incompleto: nudge medium "fondo-incompleto"', () => {
    const n = detectarNudgesInversion([cdt], { fondoActivo: true, fondoCompletado: false });
    const fondo = n.find(x => x.id === 'fondo-incompleto');
    expect(fondo).toBeDefined();
    expect(fondo.nivel).toBe('nudge-medium');
  });

  it('fondo completo: no aparece ningún nudge de fondo', () => {
    const n = detectarNudgesInversion([cdt, fic], { fondoActivo: true, fondoCompletado: true });
    expect(ids(n)).not.toContain('fondo-primero');
    expect(ids(n)).not.toContain('fondo-incompleto');
  });

  it('concentración: un tipo >= umbral con 2+ holdings dispara el nudge', () => {
    // 9M CDT + 1M Fondo → CDT 90% (>= 70).
    const n = detectarNudgesInversion(
      [{ ...cdt, monto: 9_000_000 }, { ...fic, monto: 1_000_000 }],
      { fondoActivo: true, fondoCompletado: true },
    );
    const conc = n.find(x => x.id === 'concentracion');
    expect(conc).toBeDefined();
    expect(conc.titulo).toContain('90%');
    expect(conc.titulo).toContain('CDT');
  });

  it('no marca concentración con un solo holding (trivialmente 100%)', () => {
    const n = detectarNudgesInversion([cdt], { fondoActivo: true, fondoCompletado: true });
    expect(ids(n)).not.toContain('concentracion');
  });

  it('no marca concentración si está repartido bajo el umbral', () => {
    // 5M + 5M → 50% cada uno (< 70).
    const n = detectarNudgesInversion([cdt, fic], { fondoActivo: true, fondoCompletado: true });
    expect(ids(n)).not.toContain('concentracion');
  });

  it('retorno variable >= umbral dispara el nudge info', () => {
    // 5M CDT (fijo) + 6M cripto (variable) → variable 54% (>= 50).
    const n = detectarNudgesInversion(
      [cdt, { ...btc, monto: 6_000_000 }],
      { fondoActivo: true, fondoCompletado: true },
    );
    const riesgo = n.find(x => x.id === 'riesgo-variable');
    expect(riesgo).toBeDefined();
    expect(riesgo.nivel).toBe('nudge-info');
  });

  it('no marca riesgo variable si el peso variable es bajo', () => {
    // 9M CDT (fijo) + 1M cripto → variable 10%.
    const n = detectarNudgesInversion(
      [{ ...cdt, monto: 9_000_000 }, { ...btc, monto: 1_000_000 }],
      { fondoActivo: true, fondoCompletado: true },
    );
    expect(ids(n)).not.toContain('riesgo-variable');
  });

  it('refuerzo positivo: fondo completo + diversificado', () => {
    const n = detectarNudgesInversion([cdt, fic], { fondoActivo: true, fondoCompletado: true });
    expect(ids(n)).toContain('base-sana');
  });

  it('sin refuerzo positivo si el fondo no está completo', () => {
    const n = detectarNudgesInversion([cdt, fic], { fondoActivo: true, fondoCompletado: false });
    expect(ids(n)).not.toContain('base-sana');
  });

  it('prioriza el nudge de fondo de primero en el orden', () => {
    const n = detectarNudgesInversion(
      [{ ...cdt, monto: 9_000_000 }, { ...fic, monto: 1_000_000 }],
      { fondoActivo: false },
    );
    expect(n[0].id).toBe('fondo-primero');
  });

  it('los umbrales se exportan como números', () => {
    expect(typeof UMBRAL_CONCENTRACION_PCT).toBe('number');
    expect(typeof UMBRAL_VARIABLE_PCT).toBe('number');
  });
});

// ── DIS.17: los tres momentos ──────────────────────────────────────

describe('rasgoTipo() y explicacionTipo()', () => {
  it('cada tipo con rasgo devuelve dos o tres palabras', () => {
    expect(rasgoTipo('CDT')).toBe('plazo fijo');
    expect(rasgoTipo('Fondo')).toBe('riesgo bajo');
    expect(rasgoTipo('Acciones')).toBe('sube o baja');
    expect(rasgoTipo('Cripto')).toBe('sube o baja');
  });

  it('"Otro" y los tipos desconocidos no tienen rasgo', () => {
    expect(rasgoTipo('Otro')).toBe('');
    expect(rasgoTipo('Finca raiz')).toBe('');
    expect(rasgoTipo(undefined)).toBe('');
  });

  it('cada tipo conocido tiene su explicación', () => {
    for (const tipo of TIPOS_INVERSION) {
      expect(explicacionTipo(tipo).length).toBeGreaterThan(40);
    }
  });

  it('un tipo desconocido cae a la explicación de "Otro"', () => {
    expect(explicacionTipo('Finca raiz')).toBe(explicacionTipo('Otro'));
  });
});

// ── fechaVencimientoInversion ──────────────────────────────────────

describe('fechaVencimientoInversion()', () => {
  it('suma el plazo en meses a la fecha de inicio', () => {
    expect(fechaVencimientoInversion({ fechaInicio: '2026-03-15', plazoMeses: 12 }))
      .toBe('2027-03-15');
    expect(fechaVencimientoInversion({ fechaInicio: '2026-03-15', plazoMeses: 6 }))
      .toBe('2026-09-15');
  });

  it('acota el día al último del mes destino', () => {
    expect(fechaVencimientoInversion({ fechaInicio: '2026-01-31', plazoMeses: 1 }))
      .toBe('2026-02-28');
    expect(fechaVencimientoInversion({ fechaInicio: '2028-01-31', plazoMeses: 1 }))
      .toBe('2028-02-29');
  });

  it('devuelve null sin plazo, sin fecha o con formato inválido', () => {
    expect(fechaVencimientoInversion({ fechaInicio: '2026-03-15', plazoMeses: 0 })).toBeNull();
    expect(fechaVencimientoInversion({ fechaInicio: '', plazoMeses: 12 })).toBeNull();
    expect(fechaVencimientoInversion({ fechaInicio: '15/03/2026', plazoMeses: 12 })).toBeNull();
    expect(fechaVencimientoInversion(null)).toBeNull();
  });
});

// ── columnasPortafolio ─────────────────────────────────────────────

describe('columnasPortafolio()', () => {
  const cdt = { tipo: 'CDT', monto: 6_000_000, tasaEA: 10, plazoMeses: 12 };
  const btc = { tipo: 'Cripto', monto: 4_000_000, tasaEA: 0, plazoMeses: 0 };

  it('devuelve null sin capital registrado', () => {
    expect(columnasPortafolio([])).toBeNull();
    expect(columnasPortafolio(null)).toBeNull();
    expect(columnasPortafolio([{ tipo: 'CDT', monto: 0 }])).toBeNull();
  });

  it('las dos columnas comparten escala: cuerpo + tiempo suman 100', () => {
    const c = columnasPortafolio([cdt, btc]);
    expect(c.altoCuerpo + c.altoTiempo).toBeCloseTo(100, 2);
  });

  it('los segmentos del cuerpo suman la altura del cuerpo', () => {
    const c = columnasPortafolio([cdt, btc]);
    const suma = c.segmentos.reduce((s, seg) => s + seg.alto, 0);
    expect(suma).toBeCloseTo(c.altoCuerpo, 1);
  });

  it('un segmento por tipo, de mayor a menor monto', () => {
    const c = columnasPortafolio([btc, cdt]);
    expect(c.segmentos.map(s => s.tipo)).toEqual(['CDT', 'Cripto']);
    expect(c.segmentos[0].pct).toBe(60);
  });

  it('sin nada proyectable el tiempo no aporta altura', () => {
    const c = columnasPortafolio([btc]);
    expect(c.altoTiempo).toBe(0);
    expect(c.altoCuerpo).toBe(100);
    expect(c.proyectables).toBe(0);
    expect(c.noProyectables).toBe(1);
  });

  it('el rendimiento proyectado se refleja en el segmento del tiempo', () => {
    const c = columnasPortafolio([cdt]);
    expect(c.rendimiento).toBeGreaterThan(0);
    expect(c.altoTiempo).toBeGreaterThan(0);
    expect(c.altoTiempo).toBeLessThan(20); // un portafolio joven aporta poco
  });
});

// ── momentoInversion ───────────────────────────────────────────────

describe('momentoInversion()', () => {
  const cdt = { tipo: 'CDT', monto: 5_000_000, tasaEA: 11.5, plazoMeses: 12 };
  const fic = { tipo: 'Fondo', monto: 5_000_000, tasaEA: 8, plazoMeses: 24 };
  const listo = { fondoActivo: true, fondoCompletado: true };

  // Ficha 13 (N1): TOTAL_MOMENTOS valia 3 y `etapaDePortafolio()` devuelve 1 o
  // 2 y nunca mas, asi que la cabecera prometia una etapa inalcanzable. La
  // constante se retira y la etapa pasa a nombrarse.
  it('la etapa se nombra, y su nombre no es un contador', () => {
    expect(momentoInversion([cdt], listo).etapa).toBe('Aprendiendo');
    expect(momentoInversion([cdt, fic], listo).etapa).toBe('Construyendo');
    expect(momentoInversion([cdt, fic], listo).etapa).not.toMatch(/\d/);
  });

  it('el chip cuenta las inversiones y sus tipos, en singular y en plural', () => {
    expect(momentoInversion([cdt], listo).chip).toBe('1 inversión');
    expect(momentoInversion([cdt, fic], listo).chip).toBe('2 inversiones · 2 tipos');
    // Dos del mismo tipo: dos inversiones, un tipo.
    const otroCdt = { tipo: 'CDT', monto: 1_000_000, tasaEA: 10, plazoMeses: 6 };
    expect(momentoInversion([cdt, otroCdt], listo).chip).toBe('2 inversiones · 1 tipo');
  });

  it('devuelve null sin inversiones con monto', () => {
    expect(momentoInversion([], listo)).toBeNull();
    expect(momentoInversion(null)).toBeNull();
    expect(momentoInversion([{ tipo: 'CDT', monto: 0 }], listo)).toBeNull();
  });

  it('con una inversión es el momento 1 y explica el instrumento', () => {
    const m = momentoInversion([cdt], listo);
    expect(m.numero).toBe(1);
    // Ficha 13: el chip deja de repetir la etapa y dice su composicion.
    expect(m.chip).toBe('1 inversión');
    expect(m.frase).toBe(explicacionTipo('CDT'));
    expect(m.accion).toBe('Registrar otra inversión');
  });

  it('el momento 1 anticipa el momento 2, que sí se puede construir', () => {
    const m = momentoInversion([cdt], listo);
    expect(m.anticipoKicker).toBe('Siguiente momento');
    expect(m.anticipo).toContain('dos o más inversiones');
  });

  it('con dos o más inversiones es el momento 2', () => {
    const m = momentoInversion([cdt, fic], listo);
    expect(m.numero).toBe(2);
    expect(m.chip).toBe('2 inversiones · 2 tipos');
    expect(m.frase).toContain('2 inversiones');
    expect(m.frase).toContain('2 tipos distintos');
  });

  it('el momento 2 no promete el momento 3, que no se puede construir', () => {
    const m = momentoInversion([cdt, fic], listo);
    expect(m.anticipo).not.toMatch(/rindieron|de verdad/);
    expect(m.anticipo).toContain('interés compuesto');
  });

  it('el refuerzo positivo se absorbe en la frase del momento 2', () => {
    const m = momentoInversion([cdt, fic], listo);
    expect(m.frase).toContain('fondo de emergencia completo');
  });

  it('la concentración se absorbe en la frase, no se apila como nudge', () => {
    const m = momentoInversion(
      [{ ...cdt, monto: 9_000_000 }, { ...fic, monto: 1_000_000 }],
      listo,
    );
    expect(m.frase).toContain('90% de lo que tienes invertido está en CDT');
  });

  it('el nudge del fondo de emergencia sale como aviso', () => {
    const m = momentoInversion([cdt], { fondoActivo: false });
    expect(m.aviso.id).toBe('fondo-primero');
  });

  it('sin aviso cuando el fondo ya está completo', () => {
    expect(momentoInversion([cdt], listo).aviso).toBeNull();
  });

  it('el fondo incompleto también sale como aviso', () => {
    const m = momentoInversion([cdt, fic], { fondoActivo: true, fondoCompletado: false });
    expect(m.aviso.id).toBe('fondo-incompleto');
  });
});

// ── ORIGEN DEL DINERO (INV.1, ADR 053) ─────────────────────────────

describe('ORIGENES_INVERSION', () => {
  it('son exactamente dos ramas: la que mueve dinero y la que no', () => {
    expect(ORIGENES_INVERSION).toEqual(['cuenta', 'preexistente']);
  });
});

describe('origenSugerido()', () => {
  const HOY = '2026-07-29';

  it('la misma fecha de hoy sugiere la cuenta: la inversión se está haciendo ahora', () => {
    expect(origenSugerido(HOY, HOY)).toBe('cuenta');
  });

  it('una fecha dentro del último mes sugiere la cuenta', () => {
    expect(origenSugerido('2026-07-15', HOY)).toBe('cuenta');
    expect(origenSugerido('2026-06-29', HOY)).toBe('cuenta'); // 30 dias exactos
  });

  it('pasado el umbral sugiere preexistente: ese saldo ya lo excluía', () => {
    expect(origenSugerido('2026-06-28', HOY)).toBe('preexistente'); // 31 dias
    expect(origenSugerido('2024-01-10', HOY)).toBe('preexistente');
  });

  it('una fecha futura cuenta como reciente: el dinero sale de una cuenta viva', () => {
    expect(origenSugerido('2026-08-15', HOY)).toBe('cuenta');
  });

  it('el umbral es el que declara la constante, no un número suelto', () => {
    expect(DIAS_ORIGEN_RECIENTE).toBe(30);
  });

  it('ante un dato inválido sugiere la rama que no mueve dinero', () => {
    expect(origenSugerido('', HOY)).toBe('preexistente');
    expect(origenSugerido('julio', HOY)).toBe('preexistente');
    expect(origenSugerido(null, HOY)).toBe('preexistente');
    expect(origenSugerido(HOY, '')).toBe('preexistente');
    expect(origenSugerido(HOY, 'hoy')).toBe('preexistente');
  });
});

describe('validarOrigenInversion()', () => {
  it('sin origen no exige nada: el formulario no dibuja la pregunta sin cuentas activas', () => {
    expect(validarOrigenInversion(undefined, undefined)).toEqual([]);
    expect(validarOrigenInversion(null, null)).toEqual([]);
    expect(validarOrigenInversion('', '')).toEqual([]);
  });

  it('preexistente no necesita cuenta', () => {
    expect(validarOrigenInversion('preexistente', '')).toEqual([]);
    expect(validarOrigenInversion('preexistente', undefined)).toEqual([]);
  });

  it('la rama de cuenta sin cuenta elegida es un error: el descuento no tendría destino', () => {
    expect(validarOrigenInversion('cuenta', '')).toHaveLength(1);
    expect(validarOrigenInversion('cuenta', '   ')).toHaveLength(1);
    expect(validarOrigenInversion('cuenta', undefined)[0]).toContain('cuenta de la que sale');
  });

  it('la rama de cuenta con cuenta elegida es válida', () => {
    expect(validarOrigenInversion('cuenta', 'cta1')).toEqual([]);
  });

  it('una rama que no existe se rechaza en vez de tratarse como preexistente', () => {
    expect(validarOrigenInversion('otra-cosa', 'cta1')).toHaveLength(1);
  });
});

describe('normalizarInversion() - cuentaId (INV.1)', () => {
  const base = {
    tipo: 'CDT', nombre: 'CDT Bancolombia', monto: '5000000',
    tasaEA: '10', plazoMeses: '12', fechaInicio: '2026-07-29',
  };

  it('la rama de cuenta persiste el cuentaId', () => {
    const inv = normalizarInversion({ ...base, origen: 'cuenta', cuentaId: 'cta1' });
    expect(inv.cuentaId).toBe('cta1');
  });

  it('la rama preexistente no agrega la propiedad, ni vacía', () => {
    const inv = normalizarInversion({ ...base, origen: 'preexistente', cuentaId: 'cta1' });
    expect('cuentaId' in inv).toBe(false);
  });

  it('sin origen tampoco la agrega: su presencia es lo que dice que descontó un saldo', () => {
    const inv = normalizarInversion(base);
    expect('cuentaId' in inv).toBe(false);
  });

  it('la rama de cuenta con cuentaId en blanco no guarda un origen falso', () => {
    const inv = normalizarInversion({ ...base, origen: 'cuenta', cuentaId: '  ' });
    expect('cuentaId' in inv).toBe(false);
  });

  it('recorta los espacios del cuentaId', () => {
    const inv = normalizarInversion({ ...base, origen: 'cuenta', cuentaId: ' cta9 ' });
    expect(inv.cuentaId).toBe('cta9');
  });
});

describe('validarInversion() - incluye el origen', () => {
  const base = {
    tipo: 'CDT', nombre: 'CDT', monto: 1_000_000,
    tasaEA: 10, plazoMeses: 12, fechaInicio: '2026-07-29',
  };

  it('un formulario válido sin origen sigue siendo válido', () => {
    expect(validarInversion(base)).toEqual([]);
  });

  it('la rama de cuenta sin cuenta acumula su error con los demás', () => {
    const errores = validarInversion({ ...base, origen: 'cuenta' });
    expect(errores).toHaveLength(1);
    expect(errores[0]).toContain('cuenta');
  });
});

// ── renderFormInversion() - la pregunta del origen (INV.1) ─────────

describe('renderFormInversion() - origen del dinero', () => {
  // La rama sugerida depende de cuántos días hay entre `fechaInicio` y hoy
  // (`DIAS_ORIGEN_RECIENTE`): sin reloj fijo, '2026-07-29' dejó de ser reciente
  // el 2026-08-28 y el test se puso rojo solo (patrón de BUGS.md, HF.0a).
  afterEach(() => { vi.useRealTimers(); });

  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 7, 10, 12)); // 10 de agosto: 12 días después de '2026-07-29'
    S.cuentas = [
      { id: 'cta1', nombre: 'Ahorros Bancolombia', banco: 'Bancolombia', tipo: 'Ahorros', saldo: 3_000_000, activa: true },
      { id: 'cta2', nombre: 'Nequi',               banco: 'Nequi',       tipo: 'Ahorros', saldo:   500_000, activa: true },
    ];
  });

  it('con cuentas activas dibuja las dos ramas, no una casilla', () => {
    const html = renderFormInversion({ fechaInicio: '2026-07-29' });
    expect(html).toContain('name="origen"');
    expect(html).toContain('value="cuenta"');
    expect(html).toContain('value="preexistente"');
    expect(html).toContain('¿De dónde sale este dinero?');
  });

  it('sin ninguna cuenta activa no pregunta: la rama de cuenta no existiría', () => {
    S.cuentas = [{ id: 'cta1', nombre: 'Cerrada', saldo: 0, activa: false }];
    const html = renderFormInversion({ fechaInicio: '2026-07-29' });
    expect(html).not.toContain('name="origen"');
  });

  it('sin cuentas del todo tampoco pregunta', () => {
    S.cuentas = [];
    expect(renderFormInversion({ fechaInicio: '2026-07-29' })).not.toContain('name="origen"');
  });

  it('el selector de cuenta viene visible cuando la rama sugerida es la cuenta', () => {
    document.body.innerHTML = renderFormInversion({ fechaInicio: '2026-07-29' });
    const bloque = document.getElementById('inv-origen-cuenta');
    expect(bloque).not.toBeNull();
    expect(bloque.hidden).toBe(false);
    expect(document.querySelector('input[name="origen"][value="cuenta"]').checked).toBe(true);
    expect(document.querySelector('input[name="cuentaId"]')).not.toBeNull();
  });

  it('con una fecha vieja la rama sugerida es preexistente y el selector arranca oculto', () => {
    document.body.innerHTML = renderFormInversion({ fechaInicio: '2020-01-15' });
    expect(document.getElementById('inv-origen-cuenta').hidden).toBe(true);
    expect(document.querySelector('input[name="origen"][value="preexistente"]').checked).toBe(true);
  });

  it('el selector ofrece las cuentas activas con su saldo, para elegir con el dato a la vista', () => {
    document.body.innerHTML = renderFormInversion({ fechaInicio: '2026-07-29' });
    const radios = [...document.querySelectorAll('#inv-origen-cuenta input[name="cuentaId"]')];
    expect(radios.map(r => r.value)).toEqual(['cta1', 'cta2']);
    expect(document.getElementById('inv-origen-cuenta').textContent).toContain('$3.000.000');
  });

  it('dice qué pasa con cada rama, en pesos y no en jerga', () => {
    const html = renderFormInversion({ fechaInicio: '2026-07-29' });
    expect(html).toContain('le descuenta ese dinero');
    expect(html).toContain('los saldos no se tocan');
  });
});

// ── renderFormInversion(inversion) - modo edición (EDIT.1) ─────────

describe('renderFormInversion() - modo edición (EDIT.1)', () => {
  beforeEach(() => {
    S.cuentas = [
      { id: 'cta1', nombre: 'Ahorros Bancolombia', banco: 'Bancolombia', tipo: 'Ahorros', saldo: 3_000_000, activa: true },
    ];
  });

  const inversionBase = (overrides = {}) => ({
    id: 'i1', tipo: 'CDT', nombre: 'CDT Bancolombia', monto: 5_000_000,
    tasaEA: 10, plazoMeses: 12, fechaInicio: '2026-06-01',
    ...overrides,
  });

  it('sin inversion, arranca en modo creación: botón "Guardar inversión"', () => {
    const html = renderFormInversion({ fechaInicio: '2026-08-02' });
    expect(html).toContain('>Guardar inversión<');
    expect(html).not.toContain('Actualizar inversión');
  });

  it('con una inversión, prellena nombre, monto, tasa, plazo y fecha', () => {
    const inv = inversionBase();
    const html = renderFormInversion({ fechaInicio: inv.fechaInicio, inversion: inv });
    expect(html).toMatch(/id="inv-nombre"[^>]*value="CDT Bancolombia"/);
    expect(html).toMatch(/id="inv-monto"[^>]*value="5.000.000"/);
    expect(html).toMatch(/id="inv-tasa"[^>]*value="10"/);
    expect(html).toMatch(/id="inv-plazo"[^>]*value="12"/);
    expect(html).toMatch(/id="inv-fecha"[^>]*value="2026-06-01"/);
  });

  it('con una inversión, el botón dice "Actualizar inversión"', () => {
    const html = renderFormInversion({ fechaInicio: '2026-06-01', inversion: inversionBase() });
    expect(html).toContain('>Actualizar inversión<');
    expect(html).not.toContain('>Guardar inversión<');
  });

  it('marca el tipo de la inversión como seleccionado', () => {
    const html = renderFormInversion({ fechaInicio: '2026-06-01', inversion: inversionBase({ tipo: 'Fondo' }) });
    expect(html).toContain('<option value="Fondo" selected>Fondo</option>');
  });

  it('sin cuentaId, no pregunta ni muestra nota de origen', () => {
    const html = renderFormInversion({ fechaInicio: '2026-06-01', inversion: inversionBase() });
    expect(html).not.toContain('name="origen"');
    expect(html).not.toContain('salió de');
  });

  it('con cuentaId, muestra la cuenta de origen en solo lectura, sin volver a preguntar', () => {
    const inv = inversionBase({ cuentaId: 'cta1' });
    const html = renderFormInversion({ fechaInicio: inv.fechaInicio, inversion: inv });
    expect(html).not.toContain('name="origen"');
    expect(html).toContain('Ahorros Bancolombia');
    expect(html).toContain('Finko ajusta el saldo de esa cuenta');
  });

  it('tasa y plazo en 0 quedan vacíos, no "0", en el campo (mismo criterio que placeholder)', () => {
    const inv = inversionBase({ tasaEA: 0, plazoMeses: 0 });
    const html = renderFormInversion({ fechaInicio: inv.fechaInicio, inversion: inv });
    expect(html).toMatch(/id="inv-tasa"[^>]*value=""/);
    expect(html).toMatch(/id="inv-plazo"[^>]*value=""/);
  });
});

// ── renderInversion() - el estado vacio y su jerarquia (ficha 13, N2) ────────
//
// El defecto: la app era mas prudente DESPUES de que el usuario invirtio que
// antes. Sin fondo y sin inversiones el primario decia "+ Registrar inversion"
// con un tip debajo pidiendo el fondo, y con una inversion hecha ese mismo
// consejo pasaba a ser el primario. En la misma tarjeta el boton y el tip
// decian cosas opuestas.

// IND.2 (ADR 225 D3): la inflación solo con la cifra que llegó de la fuente.
describe('renderInversion() - la inflación de la nota (IND.2)', () => {
  beforeEach(() => {
    document.body.innerHTML = '<div id="panel-inversion"></div>';
    S.cuentas = [];
    S.ahorro = { fondoEmergencia: { activo: true, metaMeses: 3, montoActual: 0 }, aportes: [] };
    S.inversiones = [{ id: 'i1', nombre: 'CDT', tipo: 'CDT', monto: 2_000_000, tasaEA: 10, plazoMeses: 12, fechaInicio: '2026-01-15' }];
  });
  afterEach(() => { delete S.config.indicadores; vi.useRealTimers(); });

  const nota = () => document.querySelector('.inversion-momento__nota')?.textContent ?? '';

  it('sin inflación de la fuente: dice cuánto crece, sin una inflación escrita a mano', () => {
    delete S.config.indicadores;
    renderInversion();
    expect(nota()).toContain('Tu dinero crece 10% al año.');
    expect(nota()).not.toContain('precios suben');
  });

  it('con la inflación de la fuente: lo que de verdad ganas', () => {
    vi.useFakeTimers({ now: new Date(2026, 11, 17, 10, 0), toFake: ['Date'] });
    S.config.indicadores = { inflacion: { valor: 0.0662, periodo: '2026-11', fuente: 'DANE', consultada: '2026-12-17T12:00:00Z' } };
    renderInversion();
    expect(nota()).toContain('Como los precios suben 6,62%');
  });
});

describe('renderInversion() - el ojo enmascara los montos (ADR 106 D3)', () => {
  beforeEach(() => {
    document.body.innerHTML = '<div id="panel-inversion"></div>';
    S.cuentas = [];
    S.ahorro = { fondoEmergencia: { activo: true, metaMeses: 3, montoActual: 0 }, aportes: [] };
    S.inversiones = [{ id: 'i1', nombre: 'CDT', tipo: 'CDT', monto: 2_000_000, tasaEA: 10, plazoMeses: 12, fechaInicio: '2026-01-15' }];
  });
  afterEach(() => { S.config.ocultarSaldo = false; });

  it('con el ojo abierto se leen los montos', () => {
    S.config.ocultarSaldo = false;
    renderInversion();
    expect(document.getElementById('panel-inversion').textContent).toContain('$2.000.000');
  });

  it('con el ojo cerrado ningún monto queda a la vista', () => {
    S.config.ocultarSaldo = true;
    renderInversion();
    const panel = document.getElementById('panel-inversion');
    expect(panel.textContent).not.toMatch(/\$\s?\d/);
    expect(panel.querySelector('.list-item__value').textContent).toBe('••••');
  });
});

describe('renderInversion() - estado vacio', () => {
  beforeEach(() => {
    document.body.innerHTML = '<div id="panel-inversion"></div>';
    S.cuentas = [];
    S.inversiones = [];
    S.ahorro = { fondoEmergencia: { activo: false, metaMeses: 3, montoActual: 0 }, aportes: [] };
  });

  it('sin fondo de emergencia, el primario lleva al Fondo y registrar baja a secundario', () => {
    renderInversion();
    const primario = document.querySelector('.empty-state .btn-primary');
    expect(primario.getAttribute('href')).toBe('#fondo');
    expect(primario.textContent).toBe('Ir al Fondo de emergencia');
    const secundario = document.querySelector('.empty-state [data-action="inversion-nueva"]');
    expect(secundario.className).toContain('btn-ghost');
  });

  it('con el fondo activo, el primario vuelve a ser registrar', () => {
    S.ahorro.fondoEmergencia.activo = true;
    renderInversion();
    const primario = document.querySelector('.empty-state .btn-primary');
    expect(primario.dataset.action).toBe('inversion-nueva');
    expect(document.querySelector('.empty-state [href="#fondo"]')).toBeNull();
  });

  // El consejo se convirtio en el boton, y con el tip se va la frase que
  // nombraba una posicion de pantalla (regla R85).
  it('el tip desaparece en los dos casos', () => {
    renderInversion();
    expect(document.querySelector('.empty-state__tip')).toBeNull();
    S.ahorro.fondoEmergencia.activo = true;
    renderInversion();
    expect(document.querySelector('.empty-state__tip')).toBeNull();
  });

  it('la descripcion se adapta: el consejo del fondo o el catalogo de instrumentos', () => {
    renderInversion();
    expect(document.querySelector('.empty-state__desc').textContent)
      .toContain('Primero asegura tu fondo de emergencia');
    S.ahorro.fondoEmergencia.activo = true;
    renderInversion();
    expect(document.querySelector('.empty-state__desc').textContent)
      .toContain('CDT, fondos, acciones o cripto');
  });
});

// ── _renderItem() (vía renderInversion) - botón Editar (EDIT.1) ────

describe('renderInversion() - botón Editar en la tarjeta (EDIT.1)', () => {
  beforeEach(() => {
    document.body.innerHTML = '<div id="panel-inversion"></div>';
    S.cuentas = [];
  });

  it('cada inversión trae un botón "inversion-editar" con su id', () => {
    S.inversiones = [{ id: 'i1', tipo: 'CDT', nombre: 'CDT Bancolombia', monto: 5_000_000, tasaEA: 10, plazoMeses: 12, fechaInicio: '2026-06-01' }];
    renderInversion();
    const btn = document.querySelector('[data-action="inversion-editar"]');
    expect(btn).not.toBeNull();
    expect(btn.dataset.id).toBe('i1');
    expect(btn.getAttribute('aria-label')).toBe('Editar inversión CDT Bancolombia');
  });
});

// ════════════════════════════════════════════════════════════════
// ADR 133 D6 - Inversión en el teléfono: la etapa, las filas y la hoja
// ════════════════════════════════════════════════════════════════

describe('renderInversion() en el teléfono (ADR 133 D6)', () => {
  const matchMediaReal = window.matchMedia;
  const cdt = { id: 'v1', tipo: 'CDT', nombre: 'CDT Bancolombia 360 días', monto: 5_000_000, tasaEA: 10.2, plazoMeses: 12, fechaInicio: '2026-06-10' };

  beforeEach(() => {
    window.matchMedia = () => ({ matches: true, addEventListener() {} });
    document.body.innerHTML = '<div id="panel-inversion"></div>';
    S.config = {};
    S.cuentas = [];
    S.inversiones = [cdt];
    S.ahorro = { fondoEmergencia: { activo: true, metaMeses: 3, montoActual: 1_000_000, completado: false }, aportes: [] };
  });
  afterEach(() => { window.matchMedia = matchMediaReal; });

  it('arriba lo que pusiste a crecer, con lo que suma el tiempo en una etiqueta (AHO.1g)', () => {
    renderInversion();
    expect(document.querySelector('.reservas-resumen__rotulo').textContent).toBe('Pusiste a crecer');
    expect(document.querySelector('.reservas-resumen__total').textContent).toBe('$5.000.000');
    expect(document.querySelector('.inv-resumen__tag').textContent).toMatch(/^\+\$[\d.]+ al vencer$/);
    expect(document.querySelector('.inversion-momento')).toBeNull();
  });

  it('AHO.1g (ADR 212 D10): la etapa con lo que pusiste y lo que pone el tiempo', () => {
    renderInversion();
    const etapa = document.querySelector('.inv-etapa');
    expect(etapa.querySelector('.inv-etapa__kicker').textContent).toBe('Tu etapa');
    expect(etapa.querySelector('.inv-etapa__tag').textContent).toBe('Aprendiendo');
    expect(etapa.querySelector('.inv-etapa__frase').textContent).toBe('Lo que pusiste y lo que pone el tiempo');
    const barra = etapa.querySelector('.inv-etapa__barra');
    expect(barra.children).toHaveLength(2);
    expect(barra.getAttribute('aria-label')).toMatch(/^\$5\.000\.000 tuyos y \$[\d.]+ del tiempo$/);
    const lg = [...etapa.querySelectorAll('.inv-etapa__lg > span')].map(e => e.textContent);
    expect(lg[0]).toBe('Tú $5.000.000');
    expect(lg[1]).toMatch(/^El tiempo \$[\d.]+$/);
    expect(etapa.querySelector('.inv-leyenda, .inv-etapa__sigue, .inv-etapa__nota')).toBeNull();
  });

  it('con varias, lo tuyo suma todas; sin nada que proyectar, solo lo tuyo', () => {
    S.inversiones = [cdt, { id: 'v2', tipo: 'Acciones', nombre: 'Ecopetrol', monto: 1_000_000, tasaEA: 0, plazoMeses: 0, fechaInicio: '2024-04-01' }];
    renderInversion();
    expect(document.querySelector('.inv-etapa__lg > span').textContent).toBe('Tú $6.000.000');
    S.inversiones = [S.inversiones[1]];
    renderInversion();
    expect(document.querySelector('.inv-etapa__frase').textContent).toBe('Lo que pusiste a crecer');
    expect(document.querySelector('.inv-etapa__barra').children).toHaveLength(1);
    expect(document.querySelector('.inv-resumen__tag')).toBeNull();
  });

  it('el aviso del fondo es una tarjeta con "Ir al fondo"', () => {
    renderInversion();
    const aviso = document.querySelector('#panel-inversion > .metas-fondo');
    expect(aviso.textContent).toContain('fondo de emergencia');
    expect(aviso.querySelector('a').getAttribute('href')).toBe('#fondo');
  });

  it('cada inversión es una fila que abre su hoja; sin botones de editar ni borrar a la vista', () => {
    renderInversion();
    const fila = document.querySelector('.inv-fila[data-id="v1"]');
    expect(fila.querySelector('.list-item__detalle').dataset.action).toBe('inversion-detalle');
    expect(fila.querySelector('.inv-fila__monto').textContent).toBe('$5.000.000');
    expect(fila.querySelector('.inv-fila__dato').textContent).toMatch(/^10,2% EA · vence el \d{1,2} de [a-z]{3} de 2027$/);
    expect(fila.querySelector('[data-action="inversion-editar"], [data-action="inversion-eliminar"]')).toBeNull();
    expect(document.querySelector('.inv-pie').textContent).toContain('no una promesa');
  });

  it('con el saldo oculto ninguna cifra en pesos queda a la vista (R20)', () => {
    S.config = { ocultarSaldo: true };
    renderInversion();
    expect(document.getElementById('panel-inversion').textContent).not.toMatch(/\$\s?\d/);
  });
});

describe('datoInversion() y htmlDetalleInversion() (ADR 133 D6)', () => {
  beforeEach(() => { S.config = {}; S.cuentas = [{ id: 'c1', nombre: 'Nequi' }]; });

  it('una de las que suben o bajan dice su rasgo y desde cuándo', () => {
    expect(datoInversion({ tipo: 'Cripto', monto: 2_480_000, tasaEA: 0, plazoMeses: 0, fechaInicio: '2025-01-15' }))
      .toMatch(/^<strong>\$2\.480\.000<\/strong> · Cripto · sube o baja · desde ene de 2025$/);
  });

  it('la hoja dice lo que tendrías al vencer, la tasa, el plazo y el origen', () => {
    const div = document.createElement('div');
    div.innerHTML = htmlDetalleInversion({ id: 'v1', tipo: 'CDT', nombre: 'CDT', monto: 5_000_000, tasaEA: 10.2, plazoMeses: 12, fechaInicio: '2026-06-10' });
    expect(div.querySelector('.detalle-fila__titulo').id).toBe('detalle-fila-titulo');
    expect(div.querySelector('.detalle-inv__rotulo').textContent).toMatch(/^Al vencer, en [a-z]{3} de 2027, tendrías$/);
    const datos = [...div.querySelectorAll('.detalle-gasto__dato')].map(e => [...e.children].map(c => c.textContent).join(' '));
    expect(datos[0]).toBe('Tasa 10,2% efectivo anual');
    expect(datos[1]).toMatch(/^Plazo 12 meses · vence el /);
    expect(datos[2]).toBe('Origen del dinero Ya existía, no salió de tus cuentas');
    const destinos = [...div.querySelectorAll('button[data-action="registrar-abrir"]')].map(b => b.dataset.targetAction);
    expect(destinos).toEqual(['inversion-editar', 'inversion-eliminar']);
  });

  it('con cuenta de origen la nombra; sin ganancia fija no inventa una', () => {
    const div = document.createElement('div');
    div.innerHTML = htmlDetalleInversion({ id: 'v2', tipo: 'Acciones', nombre: 'Ecopetrol', monto: 3_120_000, tasaEA: 0, plazoMeses: 0, cuentaId: 'c1' });
    expect(div.querySelector('.detalle-inv__rotulo').textContent).toBe('Lo que pusiste');
    expect(div.textContent).toContain('Salió de Nequi');
    expect(div.textContent).toContain('no tiene una ganancia fija');
  });
});

// ── AHO.4h (ADR 216 D15): la inversión con la tarjeta viva ─────────

describe('AHO.4h - las tejas y el nombre de la cuenta', () => {
  it('cinco clases, cada una con su línea, su ícono de Finko y su ejemplo', () => {
    expect(TEJAS_INVERSION.map(t => t.tipo)).toEqual(['CDT', 'Fondo', 'Acciones', 'Cripto', 'Otro']);
    for (const t of TEJAS_INVERSION) {
      expect(t.sub).toBeTruthy();
      expect(t.icono).toMatch(/^(i|c)-/);
      expect(t.ej).toMatch(/^Ej\. /);
    }
  });

  it('el nombre de la cuenta sin el tipo, que ya va debajo', () => {
    expect(nombreCuentaInversion({ nombre: 'Bancolombia Ahorros', tipo: 'Ahorros' })).toBe('Bancolombia');
    expect(nombreCuentaInversion({ nombre: 'Nequi', tipo: 'Nequi' })).toBe('Nequi');
    expect(nombreCuentaInversion(null)).toBe('una cuenta');
  });
});

describe('AHO.4h - htmlOrigenesInversion()', () => {
  const CUENTAS = [
    { id: 'c1', nombre: 'Bancolombia', banco: 'Bancolombia', tipo: 'Ahorros', saldo: 7_460_000, activa: true },
    { id: 'c3', nombre: 'Nequi', banco: 'Nequi', tipo: 'Nequi', saldo: 1_230_000, activa: true },
  ];
  const filas = (html) => {
    document.body.innerHTML = `<fieldset>${html}</fieldset>`;
    return [...document.querySelectorAll('.inv-origen-op')];
  };

  it('dice lo que le quedaría a la que alcanza; la que no, en ámbar y sin elegirse', () => {
    const [banco, nequi, ya] = filas(htmlOrigenesInversion(CUENTAS, 5_000_000));
    expect(banco.querySelector('.inv-origen-op__der').textContent).toBe('Te quedan $2.460.000');
    expect(banco.querySelector('input').disabled).toBe(false);
    expect(nequi.classList.contains('inv-origen-op--no')).toBe(true);
    expect(nequi.querySelector('.inv-origen-op__der').textContent).toBe('No alcanza · tiene $1.230.000');
    expect(nequi.querySelector('input').disabled).toBe(true);
    expect(ya.classList.contains('inv-origen-op--ya')).toBe(true);
    expect(ya.querySelector('input').value).toBe('');
    expect(ya.textContent).toContain('No mueve tus cuentas');
  });

  it('la elegida viene marcada, salvo si ya no alcanza; "Ya la tenía" también se marca', () => {
    expect(filas(htmlOrigenesInversion(CUENTAS, 5_000_000, 'c1'))[0].querySelector('input').checked).toBe(true);
    expect(filas(htmlOrigenesInversion(CUENTAS, 5_000_000, 'c3')).some(f => f.querySelector('input').checked)).toBe(false);
    expect(filas(htmlOrigenesInversion(CUENTAS, 5_000_000, '')).at(-1).querySelector('input').checked).toBe(true);
  });

  it('lo que sugiere la fecha va primero', () => {
    expect(filas(htmlOrigenesInversion(CUENTAS, 0, null, { yaPrimero: true }))[0].classList.contains('inv-origen-op--ya')).toBe(true);
  });

  it('con el ojo cerrado no dice los saldos', () => {
    const html = htmlOrigenesInversion(CUENTAS, 5_000_000, null, { oculto: true });
    expect(html).toContain('Te quedan ••••');
    expect(html).toContain('No alcanza · tiene ••••');
    expect(html).not.toMatch(/\$\d/);
  });
});

describe('AHO.4h - vivaNuevaInversion()', () => {
  const HOY = '2026-12-06';
  const BASE = { tipo: 'CDT', nombre: 'CDT Bancolombia', monto: 5_000_000, fechaInicio: HOY };

  it('mientras eliges en qué y la nombras: "Tu inversión", sin barra', () => {
    const v = vivaNuevaInversion({ monto: 0 }, 'que', HOY);
    expect(v.k).toBe('Tu inversión');
    expect(v.teja).toBe('');
    expect(v.barra).toBe('');
    expect(vivaNuevaInversion(BASE, 'escribe', HOY).teja).toContain('#i-lock');
  });

  it('con la cifra, "Invertiste"; en el origen dice que con tasa y plazo se proyecta', () => {
    const v = vivaNuevaInversion(BASE, 'origen', HOY);
    expect(v.k).toBe('Invertiste');
    expect(v.cifra).toContain('$5.000.000');
    expect(v.barra).toBe('');
    expect(v.linea).toContain('Con la tasa y el plazo, Finko te dice cuánto pone el tiempo.');
  });

  it('la tasa con coma, sin plazo: la tarjeta dice que no se proyecta en vez de mostrar ceros', () => {
    const v = vivaNuevaInversion({ ...BASE, tasa: '10,2' }, 'tasa', HOY);
    expect(v.k).toBe('Te dan');
    expect(v.cifra).toContain('10,2 % EA');
    expect(v.cifra).toContain('data-papel-caret-de="tasa"');
    expect(v.barra).toContain('Tú $5.000.000');
    expect(v.barra).toContain('Sin plazo, no se proyecta');
    expect(v.barra).toContain('tviva-barra--tiempo');
    expect(v.consec).toBe('');
    expect(v.linea).toContain('Con el plazo, Finko te dice');
    expect(v.proyecta).toBe(false);
  });

  it('el plazo sin tasa, "1 mes" en singular', () => {
    const v = vivaNuevaInversion({ ...BASE, plazo: '1' }, 'plazo', HOY);
    expect(v.k).toBe('La dejas');
    expect(v.cifra).toContain('1 mes<');
    expect(v.barra).toContain('Sin tasa, no se proyecta');
    expect(v.linea).toContain('Con la tasa, Finko te dice');
  });

  it('con tasa y plazo la barra suma lo del tiempo y la consecuencia dice lo que tendrás', () => {
    const v = vivaNuevaInversion({ ...BASE, tasa: '10,2', plazo: '12' }, 'plazo', HOY);
    expect(v.extra).toBe('10,2 % EA');
    expect(v.barra).toContain('El tiempo +$474.300');
    expect(v.consec).toContain('+$474.300');
    expect(v.consec).toContain('Al vencer tendrás $5.474.300');
    expect(v.consec).toContain('tviva__pill--tiempo');
    expect(v.proyecta).toBe(true);
  });

  it('lista: "Al vencer" con la fecha, lo que tendrás en grande y los datos en fichas', () => {
    const v = vivaNuevaInversion({ ...BASE, tasa: '10,2', plazo: '12', origen: { cuenta: { nombre: 'Bancolombia', tipo: 'Ahorros' } } }, 'lista', HOY);
    expect(v.k).toMatch(/^Al vencer, el 6 de dic/);
    expect(v.cifra).toContain('$5.474.300');
    expect(v.linea).toContain('Es un cálculo con tu tasa, no una promesa.');
    expect(v.chips).toContain('data-preguntas-ir="tasa"');
    expect(v.chips).toContain('data-preguntas-ir="plazo"');
    expect(v.chips).toContain('data-preguntas-ir="origen"');
    expect(v.chips).toContain('Salió de Bancolombia');
  });

  it('lista sin proyección: "Invertiste" y la cifra que pusiste', () => {
    const v = vivaNuevaInversion({ ...BASE, origen: { ya: true } }, 'lista', HOY);
    expect(v.k).toBe('Invertiste');
    expect(v.cifra).toContain('$5.000.000');
    expect(v.linea).toBe('');
    expect(v.chips).toContain('Ya la tenías');
  });

  it('al editar, el origen se lee pero no abre su pregunta', () => {
    const v = vivaNuevaInversion({ ...BASE, origen: { cuenta: { nombre: 'Nequi', tipo: 'Nequi' }, fijo: true } }, 'lista', HOY);
    expect(v.chips).toContain('tviva__chip--fijo');
    expect(v.chips).toContain('Salió de Nequi');
    expect(v.chips).not.toContain('data-preguntas-ir="origen"');
  });
});

describe('AHO.4h - avisoInversion()', () => {
  afterEach(() => { S.config.ocultarSaldo = false; });

  it('con cuenta, cómo queda la cuenta', () => {
    expect(avisoInversion({ nombre: 'CDT Bancolombia' }, { cuenta: { nombre: 'Bancolombia Ahorros', tipo: 'Ahorros', saldo: 2_460_000 } }))
      .toEqual({ titulo: 'Guardaste CDT Bancolombia', detalle: 'Bancolombia queda con $2.460.000' });
  });

  it('sin cuenta que cambie, lo que tendrás al vencer o que no movió tus cuentas', () => {
    expect(avisoInversion({ nombre: 'CDT', tipo: 'CDT', monto: 5_000_000, tasaEA: 10.2, plazoMeses: 12 }).detalle).toBe('Al vencer tendrás $5.474.300');
    expect(avisoInversion({ nombre: 'Bitcoin', tipo: 'Cripto', monto: 500_000 }).detalle).toBe('No movió tus cuentas');
    expect(avisoInversion({ nombre: 'Bitcoin', tipo: 'Cripto', monto: 500_000 }, { editada: true }).detalle).toBe('Tus cambios quedaron guardados');
    expect(avisoInversion({ nombre: ' ' }).titulo).toBe('Guardaste tu inversión');
  });

  it('con el ojo cerrado no dice el saldo', () => {
    S.config.ocultarSaldo = true;
    expect(avisoInversion({ nombre: 'CDT' }, { cuenta: { nombre: 'Nequi', saldo: 100 } }).detalle).not.toContain('$100');
  });
});

describe('AHO.4h - la tasa con coma (teclado de Finko)', () => {
  it('se valida y se normaliza igual que con punto', () => {
    expect(validarTasaEAInversion('10,2')).toEqual([]);
    expect(normalizarTasaEAInversion('10,2')).toBe(10.2);
    expect(validarTasaEAInversion('abc')).toHaveLength(1);
  });
});

describe('AHO.4h - renderFormInversion({ papel: true })', () => {
  beforeEach(() => {
    S.cuentas = [{ id: 'c1', nombre: 'Bancolombia', banco: 'Bancolombia', tipo: 'Ahorros', saldo: 3_000_000, activa: true }];
  });

  it('la tarjeta viva con las tejas, el origen, y la tasa y el plazo en la tarjeta', () => {
    document.body.innerHTML = renderFormInversion({ fechaInicio: '2026-12-06', papel: true });
    const form = document.getElementById('form-inversion');
    expect(form.dataset.papelViva).toBe('inversion');
    expect(form.dataset.vivaFase).toBe('que');
    // "tipo" como pregunta escondería la tarjeta (regla de Deudas): es "clase".
    expect(form.querySelector('[data-pregunta-id="tipo"]')).toBeNull();
    expect(form.querySelectorAll('.inv-teja input[name="tipo"]')).toHaveLength(5);
    expect(form.querySelectorAll('#inv-origenes input[name="cuentaId"]')).toHaveLength(2);
    // ENT.2 (ADR 218 D5): la tasa con el teclado de porcentaje, en E.A.
    expect(form.querySelector('#inv-tasa').dataset.teclado).toBe('porcentaje');
    expect(form.querySelector('#inv-tasa').dataset.tecladoUnidad).toBe('EA');
    expect(form.querySelector('#inv-plazo').dataset.teclado).toBe('entero');
    expect(form.querySelector('#inv-viva-chips').dataset.papelDe).toBe('origen');
  });

  it('al editar no pregunta el origen y viene lista', () => {
    document.body.innerHTML = renderFormInversion({
      fechaInicio: '2026-12-06', papel: true,
      inversion: { id: 'v1', tipo: 'CDT', nombre: 'CDT', monto: 1_000_000, tasaEA: 10.2, plazoMeses: 12, fechaInicio: '2026-12-01', cuentaId: 'c1' },
    });
    const form = document.getElementById('form-inversion');
    expect(form.dataset.vivaFase).toBe('lista');
    expect(form.querySelector('#inv-origenes')).toBeNull();
    expect(form.querySelector('#inv-viva-chips').dataset.papelDe).toBeUndefined();
    expect(form.querySelector('#inv-tasa').value).toBe('10,2');
  });
});
