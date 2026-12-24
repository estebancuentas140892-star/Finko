import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { S } from '../../modules/core/state.js';
import { initAhorro } from '../../modules/dominio/ahorro/index.js';
import { dispatch } from '../../modules/ui/actions.js';
import {
  calcularObjetivoFondo,
  calcularProgresoFondo,
  mesesDeColchon,
  calcularTasaAhorro,
  validarMetaMeses,
  validarMontoActual,
  normalizarMetaMeses,
  normalizarMontoActual,
  META_MESES_MIN,
  META_MESES_MAX,
  META_MESES_DEFAULT,
  // J.1b
  calcularTotalAportes,
  calcularMontoTotalFondo,
  ordenarAportesPorFecha,
  validarMontoAporte,
  validarFechaAporte,
  normalizarMontoAporte,
  validarCompromisoMensual,
  normalizarCompromisoMensual,
  // F6 + DIS.18
  MODALIDADES_AHORRO,
  // AH.2
  calcularAporteSugerido,
  HORIZONTE_FONDO_MESES,
  // DIS.16
  nivelesFondo,
  mesesEnPalabras,
  fechaCobertura,
  bloquesCobertura,
  franjaCobertura,
  aportadoEnMes,
  aportadoEnPeriodo,
  progresoCompromiso,
  MESES_FRANJA_MIN,
  MAX_ROTULOS_MES,
  NIVELES_FONDO,
  // AH.5 (ADR 049 D4)
  montoPorPeriodo,
  etiquetaCadaPeriodo,
  // ADR 133 D2
  cifraCobertura,
  tramosCobertura,
  inicioPeriodoSiguiente,
} from '../../modules/dominio/ahorro/logic.js';
import {
  renderFormAporte,
  renderFormFondo,
  renderAhorro,
  renderFormCompromisoMensual,
  vivaAporteFondo,
  fechaAporteFondo,
  vivaCompromiso,
  atajosCompromiso,
  vivaFondo,
  faseVivaFondo,
  textoCoberturaFondo,
} from '../../modules/dominio/ahorro/view.js';

// ── calcularObjetivoFondo ────────────────────────────────────────

describe('calcularObjetivoFondo', () => {
  it('multiplica gastos fijos por meta de meses', () => {
    expect(calcularObjetivoFondo(2_000_000, 3)).toBe(6_000_000);
    expect(calcularObjetivoFondo(1_500_000, 6)).toBe(9_000_000);
  });

  it('redondea el resultado a entero', () => {
    expect(calcularObjetivoFondo(1_234_567, 3)).toBe(3_703_701);
  });

  it('devuelve 0 si los gastos fijos no son válidos o no positivos', () => {
    expect(calcularObjetivoFondo(0, 3)).toBe(0);
    expect(calcularObjetivoFondo(-100, 3)).toBe(0);
    expect(calcularObjetivoFondo(NaN, 3)).toBe(0);
    expect(calcularObjetivoFondo(undefined, 3)).toBe(0);
  });

  it('devuelve 0 si la meta de meses no es válida o no positiva', () => {
    expect(calcularObjetivoFondo(1_000_000, 0)).toBe(0);
    expect(calcularObjetivoFondo(1_000_000, -3)).toBe(0);
    expect(calcularObjetivoFondo(1_000_000, NaN)).toBe(0);
  });
});

// ── calcularProgresoFondo ────────────────────────────────────────

describe('calcularProgresoFondo', () => {
  it('calcula porcentaje y faltante con valores intermedios', () => {
    expect(calcularProgresoFondo(1_500_000, 6_000_000))
      .toEqual({ porcentaje: 25, faltante: 4_500_000, completado: false });
  });

  it('redondea el porcentaje al entero más cercano', () => {
    expect(calcularProgresoFondo(1_000_000, 3_000_000).porcentaje).toBe(33);
    expect(calcularProgresoFondo(2_000_000, 3_000_000).porcentaje).toBe(67);
  });

  it('marca completado cuando montoActual alcanza el objetivo', () => {
    const r = calcularProgresoFondo(6_000_000, 6_000_000);
    expect(r.porcentaje).toBe(100);
    expect(r.faltante).toBe(0);
    expect(r.completado).toBe(true);
  });

  it('limita porcentaje a 100 cuando hay exceso de ahorro', () => {
    const r = calcularProgresoFondo(10_000_000, 6_000_000);
    expect(r.porcentaje).toBe(100);
    expect(r.faltante).toBe(0);
    expect(r.completado).toBe(true);
  });

  it('devuelve estructura vacía si el objetivo no es positivo', () => {
    expect(calcularProgresoFondo(500_000, 0))
      .toEqual({ porcentaje: 0, faltante: 0, completado: false });
    expect(calcularProgresoFondo(500_000, -100))
      .toEqual({ porcentaje: 0, faltante: 0, completado: false });
  });

  it('trata monto negativo o no válido como 0', () => {
    expect(calcularProgresoFondo(-500_000, 1_000_000).porcentaje).toBe(0);
    expect(calcularProgresoFondo(NaN, 1_000_000).porcentaje).toBe(0);
  });
});

// ── mesesDeColchon ───────────────────────────────────────────────

describe('mesesDeColchon', () => {
  it('cuenta los meses que cubre el monto actual con 1 decimal', () => {
    expect(mesesDeColchon(3_000_000, 1_500_000)).toBe(2);
    expect(mesesDeColchon(2_250_000, 1_500_000)).toBe(1.5);
  });

  it('redondea a 1 decimal', () => {
    expect(mesesDeColchon(1_000_000, 750_000)).toBe(1.3);
  });

  it('devuelve null si no hay gastos fijos > 0 (ratio indefinido)', () => {
    expect(mesesDeColchon(1_000_000, 0)).toBeNull();
    expect(mesesDeColchon(1_000_000, -50_000)).toBeNull();
    expect(mesesDeColchon(1_000_000, NaN)).toBeNull();
  });

  it('devuelve 0 si el usuario aún no ha apartado nada', () => {
    expect(mesesDeColchon(0, 1_500_000)).toBe(0);
  });

  it('trata monto negativo o no válido como 0', () => {
    expect(mesesDeColchon(-500_000, 1_000_000)).toBe(0);
    expect(mesesDeColchon(NaN, 1_000_000)).toBe(0);
  });
});

// ── calcularTasaAhorro ───────────────────────────────────────────

describe('calcularTasaAhorro', () => {
  it('devuelve el porcentaje de ingresos no gastados', () => {
    expect(calcularTasaAhorro(4_000_000, 3_000_000)).toBe(25);
    expect(calcularTasaAhorro(2_000_000, 1_500_000)).toBe(25);
  });

  it('devuelve 0 cuando gastos = ingresos', () => {
    expect(calcularTasaAhorro(2_000_000, 2_000_000)).toBe(0);
  });

  it('permite resultado negativo si los gastos superan ingresos', () => {
    expect(calcularTasaAhorro(2_000_000, 2_500_000)).toBe(-25);
  });

  it('devuelve null si los ingresos no son > 0', () => {
    expect(calcularTasaAhorro(0, 100_000)).toBeNull();
    expect(calcularTasaAhorro(-100, 50_000)).toBeNull();
    expect(calcularTasaAhorro(NaN, 50_000)).toBeNull();
  });

  it('devuelve null si los gastos no son numéricos', () => {
    expect(calcularTasaAhorro(2_000_000, NaN)).toBeNull();
  });
});

// ── validarMetaMeses ─────────────────────────────────────────────

describe('validarMetaMeses', () => {
  it('acepta enteros dentro del rango permitido', () => {
    expect(validarMetaMeses(3)).toEqual([]);
    expect(validarMetaMeses('6')).toEqual([]);
    expect(validarMetaMeses(META_MESES_MIN)).toEqual([]);
    expect(validarMetaMeses(META_MESES_MAX)).toEqual([]);
  });

  it('rechaza valores fuera del rango', () => {
    expect(validarMetaMeses(0).length).toBe(1);
    expect(validarMetaMeses(META_MESES_MAX + 1).length).toBe(1);
    expect(validarMetaMeses(-3).length).toBe(1);
  });

  it('rechaza decimales y NaN', () => {
    expect(validarMetaMeses(2.5).length).toBe(1);
    expect(validarMetaMeses('abc').length).toBe(1);
    expect(validarMetaMeses(NaN).length).toBe(1);
  });
});

// ── validarMontoActual ───────────────────────────────────────────

describe('validarMontoActual', () => {
  it('acepta 0 y positivos', () => {
    expect(validarMontoActual(0)).toEqual([]);
    expect(validarMontoActual('1500000')).toEqual([]);
  });

  it('rechaza negativos y no-numéricos', () => {
    expect(validarMontoActual(-100).length).toBe(1);
    expect(validarMontoActual('abc').length).toBe(1);
    expect(validarMontoActual(NaN).length).toBe(1);
  });
});

// ── normalizarMetaMeses ──────────────────────────────────────────

describe('normalizarMetaMeses', () => {
  it('clampa al rango permitido', () => {
    expect(normalizarMetaMeses(0)).toBe(META_MESES_MIN);
    expect(normalizarMetaMeses(99)).toBe(META_MESES_MAX);
  });

  it('redondea decimales', () => {
    expect(normalizarMetaMeses(3.7)).toBe(4);
  });

  it('cae al default ante valores no numéricos', () => {
    expect(normalizarMetaMeses('abc')).toBe(META_MESES_DEFAULT);
    expect(normalizarMetaMeses(NaN)).toBe(META_MESES_DEFAULT);
  });
});

// ── normalizarMontoActual ────────────────────────────────────────

describe('normalizarMontoActual', () => {
  it('redondea a entero', () => {
    expect(normalizarMontoActual(1_500_000.7)).toBe(1_500_001);
    expect(normalizarMontoActual('2000000')).toBe(2_000_000);
  });

  it('convierte negativos y no-numéricos a 0', () => {
    expect(normalizarMontoActual(-500)).toBe(0);
    expect(normalizarMontoActual('abc')).toBe(0);
    expect(normalizarMontoActual(NaN)).toBe(0);
  });
});

// ═══════════════════════════════════════════════════════════════
// J.1b - Aportes + Compromiso mensual
// ═══════════════════════════════════════════════════════════════

// ── calcularTotalAportes ─────────────────────────────────────────

describe('calcularTotalAportes', () => {
  it('suma los montos de todos los aportes', () => {
    const aportes = [
      { id: '1', monto: 200_000, fecha: '2026-05-01' },
      { id: '2', monto: 300_000, fecha: '2026-05-15' },
    ];
    expect(calcularTotalAportes(aportes)).toBe(500_000);
  });

  it('devuelve 0 para array vacío', () => {
    expect(calcularTotalAportes([])).toBe(0);
  });

  it('devuelve 0 si el argumento no es un array', () => {
    expect(calcularTotalAportes(null)).toBe(0);
    expect(calcularTotalAportes(undefined)).toBe(0);
    expect(calcularTotalAportes(500_000)).toBe(0);
  });

  it('ignora montos no-numéricos en los aportes', () => {
    const aportes = [
      { id: '1', monto: 100_000, fecha: '2026-05-01' },
      { id: '2', monto: 'abc',   fecha: '2026-05-10' },
      { id: '3', monto: NaN,     fecha: '2026-05-20' },
    ];
    expect(calcularTotalAportes(aportes)).toBe(100_000);
  });
});

// ── calcularMontoTotalFondo ──────────────────────────────────────

describe('calcularMontoTotalFondo', () => {
  it('suma el monto base con el total de aportes', () => {
    const aportes = [
      { id: '1', monto: 200_000, fecha: '2026-05-01' },
    ];
    expect(calcularMontoTotalFondo(500_000, aportes)).toBe(700_000);
  });

  it('funciona con array de aportes vacío', () => {
    expect(calcularMontoTotalFondo(1_000_000, [])).toBe(1_000_000);
  });

  it('trata monto base no-numérico como 0', () => {
    const aportes = [{ id: '1', monto: 300_000, fecha: '2026-05-01' }];
    expect(calcularMontoTotalFondo(NaN, aportes)).toBe(300_000);
    expect(calcularMontoTotalFondo(undefined, aportes)).toBe(300_000);
  });

  it('nunca devuelve negativo', () => {
    expect(calcularMontoTotalFondo(-500_000, [])).toBe(0);
  });
});

// ── ordenarAportesPorFecha ───────────────────────────────────────

describe('ordenarAportesPorFecha', () => {
  it('ordena de más reciente a más antiguo', () => {
    const aportes = [
      { id: '1', monto: 100_000, fecha: '2026-01-10' },
      { id: '2', monto: 200_000, fecha: '2026-03-15' },
      { id: '3', monto: 150_000, fecha: '2026-02-01' },
    ];
    const resultado = ordenarAportesPorFecha(aportes);
    expect(resultado[0].fecha).toBe('2026-03-15');
    expect(resultado[1].fecha).toBe('2026-02-01');
    expect(resultado[2].fecha).toBe('2026-01-10');
  });

  it('no muta el array original', () => {
    const aportes = [
      { id: '1', monto: 100_000, fecha: '2026-01-10' },
      { id: '2', monto: 200_000, fecha: '2026-03-15' },
    ];
    const copia = [...aportes];
    ordenarAportesPorFecha(aportes);
    expect(aportes[0].fecha).toBe(copia[0].fecha);
  });

  it('devuelve array vacío para entradas inválidas', () => {
    expect(ordenarAportesPorFecha(null)).toEqual([]);
    expect(ordenarAportesPorFecha(undefined)).toEqual([]);
  });
});

// ── validarMontoAporte ───────────────────────────────────────────

describe('validarMontoAporte', () => {
  it('acepta montos positivos', () => {
    expect(validarMontoAporte(100_000)).toEqual([]);
    expect(validarMontoAporte('250000')).toEqual([]);
  });

  it('rechaza 0 (a diferencia de validarMontoActual)', () => {
    expect(validarMontoAporte(0).length).toBe(1);
  });

  it('rechaza negativos y no-numéricos', () => {
    expect(validarMontoAporte(-1_000).length).toBe(1);
    expect(validarMontoAporte('abc').length).toBe(1);
    expect(validarMontoAporte(NaN).length).toBe(1);
  });
});

// ── validarFechaAporte ───────────────────────────────────────────

describe('validarFechaAporte', () => {
  it('acepta fechas en formato YYYY-MM-DD', () => {
    expect(validarFechaAporte('2026-05-01')).toEqual([]);
    expect(validarFechaAporte('2025-12-31')).toEqual([]);
  });

  it('rechaza cadena vacía y null/undefined', () => {
    expect(validarFechaAporte('').length).toBe(1);
    expect(validarFechaAporte(null).length).toBe(1);
    expect(validarFechaAporte(undefined).length).toBe(1);
  });

  it('rechaza formatos incorrectos', () => {
    expect(validarFechaAporte('01-05-2026').length).toBe(1);
    expect(validarFechaAporte('2026/05/01').length).toBe(1);
    expect(validarFechaAporte('abc').length).toBe(1);
  });
});

// ── normalizarMontoAporte ────────────────────────────────────────

describe('normalizarMontoAporte', () => {
  it('redondea a entero positivo', () => {
    expect(normalizarMontoAporte('150000')).toBe(150_000);
    expect(normalizarMontoAporte(99_999.6)).toBe(100_000);
  });

  it('convierte 0 y negativos a 0', () => {
    expect(normalizarMontoAporte(0)).toBe(0);
    expect(normalizarMontoAporte(-500)).toBe(0);
  });

  it('convierte no-numéricos a 0', () => {
    expect(normalizarMontoAporte('abc')).toBe(0);
    expect(normalizarMontoAporte(NaN)).toBe(0);
  });
});

// ── validarCompromisoMensual ─────────────────────────────────────

describe('validarCompromisoMensual', () => {
  it('acepta 0 (sin compromiso) y positivos', () => {
    expect(validarCompromisoMensual(0)).toEqual([]);
    expect(validarCompromisoMensual('500000')).toEqual([]);
  });

  it('rechaza negativos', () => {
    expect(validarCompromisoMensual(-1_000).length).toBe(1);
  });

  it('rechaza no-numéricos', () => {
    expect(validarCompromisoMensual('abc').length).toBe(1);
    expect(validarCompromisoMensual(NaN).length).toBe(1);
  });
});

// ── normalizarCompromisoMensual ──────────────────────────────────

describe('normalizarCompromisoMensual', () => {
  it('redondea a entero no-negativo', () => {
    expect(normalizarCompromisoMensual('200000')).toBe(200_000);
    expect(normalizarCompromisoMensual(0)).toBe(0);
    expect(normalizarCompromisoMensual(149_999.9)).toBe(150_000);
  });

  it('convierte negativos y no-numéricos a 0', () => {
    expect(normalizarCompromisoMensual(-100)).toBe(0);
    expect(normalizarCompromisoMensual('abc')).toBe(0);
    expect(normalizarCompromisoMensual(NaN)).toBe(0);
  });
});

// ── MODALIDADES_AHORRO (DIS.18, DIS.19; la casa se retiró con el ADR 125) ──

describe('MODALIDADES_AHORRO', () => {
  // DIS.19 (item 2): el orden lo fija una sola pregunta, cuando vas a usar este
  // dinero. Es el orden de la barra de lentes y la primera es la que abre Ahorro.
  it('van en el orden del momento de uso y la primera es el fondo', () => {
    expect(MODALIDADES_AHORRO.map(m => m.clave)).toEqual(['fondo', 'apartados', 'metas', 'inversiones']);
  });

  // ADR 133 D1: sin casa, cada lente dice sola para qué sirve su dinero.
  it('cada modalidad dice para qué sirve su dinero, y las cuatro respuestas difieren', () => {
    const paras = MODALIDADES_AHORRO.map(m => m.para);
    expect(paras).toEqual([
      'Para cuando algo se dañe o te quedes sin ingresos',
      'Para lo que no tienes presente y suma mucho',
      'Para algo que quieres comprar o hacer',
      'Dinero que pusiste a crecer',
    ]);
    expect(new Set(paras).size).toBe(4);
  });

  it('el fondo vive en #fondo', () => {
    expect(MODALIDADES_AHORRO.find(m => m.clave === 'fondo').seccion).toBe('fondo');
  });
});

// ── calcularAporteSugerido (AH.2) ────────────────────────────────

describe('calcularAporteSugerido (AH.2)', () => {
  it('fondo completo: monto 0, base completo', () => {
    const r = calcularAporteSugerido({ faltanteFondo: 0, ingresosMensuales: 2_000_000 });
    expect(r.monto).toBe(0);
    expect(r.base).toBe('completo');
    expect(r.meses).toBe(0);
    expect(r.razones[0]).toMatch(/completo/i);
  });

  it('sin ingresos: sugiere faltante/12 y pide el promedio mensual', () => {
    // 2.400.000 / 12 = 200.000
    const r = calcularAporteSugerido({ faltanteFondo: 2_400_000, ingresosMensuales: 0 });
    expect(r.monto).toBe(200_000);
    expect(r.base).toBe('sin-ingreso');
    expect(r.meses).toBe(HORIZONTE_FONDO_MESES);
    expect(r.razones.join(' ')).toMatch(/cuánto recibes al mes/i);
  });

  it('redondea el ritmo hacia arriba a miles', () => {
    // 1.000.000 / 12 = 83.333,3 → 84.000
    const r = calcularAporteSugerido({ faltanteFondo: 1_000_000, ingresosMensuales: 0 });
    expect(r.monto).toBe(84_000);
  });

  it('con margen holgado sugiere el ritmo de 12 meses y explica por qué alcanza', () => {
    // Ingreso 3M, fijos 1M, cuotas 200k → margen 1.8M; piso EV 300k;
    // capacidad 1.5M ≥ ritmo 200k → base meta.
    const r = calcularAporteSugerido({
      faltanteFondo: 2_400_000,
      ingresosMensuales: 3_000_000,
      gastosFijosMensuales: 1_000_000,
      cuotasDeudaMensuales: 200_000,
    });
    expect(r.monto).toBe(200_000);
    expect(r.base).toBe('meta');
    expect(r.meses).toBe(12);
    expect(r.razones.join(' ')).toMatch(/te alcanza/i);
    expect(r.razones.join(' ')).toContain('$3.000.000');
  });

  it('las otras metas con fecha reducen la capacidad disponible', () => {
    // Ingreso 2M, fijos 1M → margen 1M; piso EV 200k; objetivos 700k
    // → capacidad 100k < ritmo 200k, y 100k ≥ piso ahorro (100k) → base capacidad.
    const r = calcularAporteSugerido({
      faltanteFondo: 2_400_000,
      ingresosMensuales: 2_000_000,
      gastosFijosMensuales: 1_000_000,
      aporteMensualObjetivos: 700_000,
    });
    expect(r.base).toBe('capacidad');
    expect(r.monto).toBe(100_000);
    expect(r.meses).toBe(24);
    expect(r.razones.join(' ')).toMatch(/otras metas con fecha/i);
  });

  it('margen corto: parte proporcional del piso de ahorro (margen/3)', () => {
    // Ingreso 2M, fijos 1.7M, cuotas 150k → margen 150k; piso EV 200k
    // → capacidad negativa → piso: 150k × 5/15 = 50.000.
    const r = calcularAporteSugerido({
      faltanteFondo: 2_400_000,
      ingresosMensuales: 2_000_000,
      gastosFijosMensuales: 1_700_000,
      cuotasDeudaMensuales: 150_000,
    });
    expect(r.base).toBe('piso');
    expect(r.monto).toBe(50_000);
    expect(r.razones.join(' ')).toMatch(/apretado/i);
  });

  it('sin margen: monto 0 y la verdad, sin inventar porcentaje', () => {
    const r = calcularAporteSugerido({
      faltanteFondo: 2_400_000,
      ingresosMensuales: 1_500_000,
      gastosFijosMensuales: 1_200_000,
      cuotasDeudaMensuales: 400_000,
    });
    expect(r.monto).toBe(0);
    expect(r.base).toBe('deficit');
    expect(r.meses).toBeNull();
    expect(r.razones.join(' ')).toMatch(/igualan o superan/i);
  });

  it('con más de 36 meses de plazo no promete fechas: invita a recortar', () => {
    // Ingreso 2M, fijos 1M → margen 1M; piso EV 200k; objetivos 700k
    // → capacidad 100k; faltante 6M → 60 meses.
    const r = calcularAporteSugerido({
      faltanteFondo: 6_000_000,
      ingresosMensuales: 2_000_000,
      gastosFijosMensuales: 1_000_000,
      aporteMensualObjetivos: 700_000,
    });
    expect(r.base).toBe('capacidad');
    expect(r.razones.join(' ')).toMatch(/más de 3 años/i);
  });

  it('inputs vacíos o inválidos degradan con gracia', () => {
    const r = calcularAporteSugerido();
    expect(r.base).toBe('completo');
    const r2 = calcularAporteSugerido({ faltanteFondo: NaN, ingresosMensuales: 'abc' });
    expect(r2.base).toBe('completo');
  });
});

// ── BUG-012: aviso de desactivar el fondo, sin jerga técnica ─────

describe('BUG-012: desactivar el fondo no muestra jerga técnica', () => {
  beforeEach(() => {
    document.body.innerHTML = '';
    S.ahorro = { fondoEmergencia: { activo: true, metaMeses: 3, montoActual: 0 }, aportes: [] };
    initAhorro();
  });

  it('el mensaje de confirmación no contiene el literal "empty state"', () => {
    dispatch({ dataset: { action: 'ahorro-desactivar' } }, { preventDefault: () => {} });
    const mensaje = document.querySelector('.confirm__mensaje')?.textContent ?? '';
    expect(mensaje.toLowerCase()).not.toContain('empty state');
    expect(mensaje).toContain('pantalla inicial');
  });
});

// ── renderFormAporte() - monto prellenado (AH.5a) ────────────────

describe('renderFormAporte() - monto prellenado con el aporte sugerido', () => {
  it('sin sugerencia el campo queda vacío, como antes', () => {
    const html = renderFormAporte({ fecha: '2026-07-21', sugerencia: null });
    expect(html).not.toMatch(/id="aporte-monto"[^>]*value=/);
    expect(html).not.toContain('Prellenado con lo que te conviene apartar');
  });

  it('con sugerencia > 0 prellena el value del campo, editable', () => {
    const html = renderFormAporte({ fecha: '2026-07-21', sugerencia: { monto: 150_000, base: 'meta' } });
    expect(html).toMatch(/id="aporte-monto"[^>]*value="150000"/);
    expect(html).not.toContain('readonly');
    expect(html).not.toContain('disabled');
    expect(html).toContain('Prellenado con lo que te conviene apartar este mes');
    expect(html).toContain('Puedes cambiarlo');
  });

  it('sigue explicando que el aporte no descuenta cuentas, prellenado o no', () => {
    const conSugerencia = renderFormAporte({ fecha: '2026-07-21', sugerencia: { monto: 150_000, base: 'meta' } });
    const sinSugerencia = renderFormAporte({ fecha: '2026-07-21', sugerencia: null });
    expect(conSugerencia).toContain('no descuenta tus cuentas');
    expect(sinSugerencia).toContain('no descuenta tus cuentas');
  });

  it('sugerencia con monto 0 (fondo completo o déficit) no prellena ni muestra el hint', () => {
    const html = renderFormAporte({ fecha: '2026-07-21', sugerencia: { monto: 0, base: 'completo' } });
    expect(html).not.toMatch(/id="aporte-monto"[^>]*value=/);
    expect(html).not.toContain('Prellenado con lo que te conviene apartar');
  });
});

// ── AH.5a: el handler real llega prellenado (fondo activo con gastos fijos) ─

describe('AH.5a: "Registrar aporte" abre el form ya prellenado', () => {
  beforeEach(() => {
    document.body.innerHTML = `
      <div class="modal-overlay" id="modal-ahorro">
        <h2 class="modal__title"></h2>
        <div class="modal__body" id="modal-ahorro-body"></div>
      </div>`;
    S.compromisos = [{ id: 'f1', tipo: 'fijo', activo: true, monto: 500_000, frecuencia: 'Mensual' }];
    S.ingresos = [];
    S.gastos = [];
    S.ahorro = { fondoEmergencia: { activo: true, metaMeses: 3, montoActual: 0 }, aportes: [] };
    initAhorro();
  });

  it('con el fondo activo y gastos fijos registrados, el campo de monto no llega vacío', () => {
    dispatch({ dataset: { action: 'ahorro-nuevo-aporte' } }, { preventDefault: () => {} });
    const input = document.getElementById('aporte-monto');
    expect(input).not.toBeNull();
    expect(Number(input.value)).toBeGreaterThan(0);
  });

  it('el monto prellenado sigue siendo editable', () => {
    dispatch({ dataset: { action: 'ahorro-nuevo-aporte' } }, { preventDefault: () => {} });
    const input = document.getElementById('aporte-monto');
    expect(input.readOnly).toBe(false);
    expect(input.disabled).toBe(false);
  });
});

// ── DIS.12: auditoría de diseño de Fondo de emergencia ───────────
// Hallazgos A1 a A9 del informe "Auditoría Fondo de emergencia". Todo es
// markup y CSS: ni logic.js ni el schema cambian.

// DIS.16: el anillo de progreso se retiró de esta sección. El hallazgo A4 de
// DIS.12 (el contenedor que ocultaba su propio subárbol) deja de aplicar porque
// deja de haber contenedor: el porcentaje es ahora un rótulo de texto al pie de
// los bloques, que ningún `aria-hidden` envuelve.
describe('DIS.16 - la tarjeta del fondo ya no usa anillo', () => {
  beforeEach(() => {
    document.body.innerHTML = '<div id="panel-ahorro"></div>';
    S.config = {};
    S.ahorro = { fondoEmergencia: { activo: true, metaMeses: 3, montoActual: 1_800_000 }, aportes: [] };
    renderAhorro(1_000_000, null, null);
  });

  it('no queda ningún anillo de progreso en la sección', () => {
    expect(document.querySelector('.progress-ring')).toBeNull();
    expect(document.querySelector('.progress-ring-wrap')).toBeNull();
  });

  // DIS.19 (item 6): el pie deja el porcentaje y pasa a decir el tiempo cubierto
  // y lo guardado. El porcentaje era el ultimo resto de la medida vieja, y la
  // seccion se mide en tiempo desde DIS.16.
  it('el pie de la franja dice el tiempo cubierto, sin aria-hidden encima', () => {
    const pie = document.querySelector('.cov__pie');
    expect(pie.textContent).toContain('1 mes y 3 semanas de 3 meses');
    expect(pie.textContent).not.toContain('60%');
    expect(pie.closest('[aria-hidden="true"]')).toBeNull();
  });
});

describe('DIS.12 - lista de aportes y compromiso (A5, A6)', () => {
  // El medidor del compromiso mide los aportes del MES EN CURSO, así que las
  // fechas se derivan del reloj: fijas, quedaban en un mes pasado y la gota
  // marcaba 0%. Se usa el día 1 porque siempre existe y nunca es futuro.
  const _hoy = new Date();
  const _diaUno = new Date(_hoy.getFullYear(), _hoy.getMonth(), 1);
  const _isoDiaUno = `${_diaUno.getFullYear()}-${String(_diaUno.getMonth() + 1).padStart(2, '0')}-01`;
  // ADR 102: mes en tres letras y sin año, porque el aporte es de este año.
  const _etiquetaDiaUno = `1 de ${['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'][_diaUno.getMonth()]}`;

  beforeEach(() => {
    document.body.innerHTML = '<div id="panel-ahorro"></div>';
    S.ahorro = {
      fondoEmergencia:   { activo: true, metaMeses: 3, montoActual: 1_000_000 },
      compromisoMensual: 250_000,
      aportes: [
        { id: 'ap1', monto: 250_000, fecha: _isoDiaUno },
        { id: 'ap2', monto: 184_000, fecha: _isoDiaUno, nota: 'Distribución de ingreso' },
      ],
    };
    renderAhorro(1_000_000, null, null);
  });

  // ADR 133 D2: la nota arriba y la fecha debajo, como la fila de un gasto.
  it('A5: el título de la fila es la nota, la fecha baja a subtítulo y el monto no es título', () => {
    const primera = document.querySelector('.ahorro-habito__lista .list-item');
    expect(primera.querySelector('.list-item__title').textContent).toBe('Aporte al fondo');
    expect(primera.querySelector('.list-item__subtitle').textContent.toLowerCase())
      .toContain(_etiquetaDiaUno.toLowerCase());
    expect(primera.querySelector('.list-item__title').textContent).not.toContain('$');
  });

  it('A5: el monto vive en su columna derecha, como en el resto de las listas', () => {
    const montos = [...document.querySelectorAll('.ahorro-habito__lista .list-item__meta .list-item__amount')]
      .map(p => p.textContent);
    expect(montos).toEqual(['+$250.000', '+$184.000']);
  });

  it('A5: la fila tiene teja de identidad y abre su hoja con "Eliminar este aporte"', () => {
    const filas = [...document.querySelectorAll('.ahorro-habito__lista .list-item')];
    expect(filas[0].querySelector('.list-item__icon .cat-teja')).not.toBeNull();
    expect(filas[1].querySelector('.list-item__title').textContent).toBe('Distribución de ingreso');
    expect(filas[0].classList.contains('list-item--detalle')).toBe(true);
    expect(filas[0].querySelector('.list-item__detalle').dataset.action).toBe('fila-detalle');
    expect(filas[0].querySelector('[data-action="ahorro-eliminar-aporte"]').getAttribute('aria-label'))
      .toBe('Eliminar este aporte: $250.000');
  });

  // DIS.19 (item 7): la fila de texto pasa a medidor, asi que el simbolo de
  // recurrencia sale con ella. Lo que A6 vino a evitar sigue en pie: el
  // compromiso no toma prestado el simbolo de Deudas en ninguna parte.
  it('A6: el compromiso mensual no toma prestado el símbolo de Deudas', () => {
    const bloque = document.querySelector('.ahorro-habito__compromiso');
    expect(bloque.innerHTML).not.toContain('#i-deudas');
  });

  it('el compromiso se mide con la gota, no se informa con una fila de texto', () => {
    const bloque = document.querySelector('.ahorro-habito__compromiso');
    expect(bloque.querySelector('.liq .silueta')).not.toBeNull();
    expect(bloque.querySelector('.liq__pct').textContent).toBe('100%');
    expect(bloque.querySelector('.ahorro-habito__compromiso-nota').textContent)
      .toContain('El 1 vuelve a empezar');
  });
});

describe('DIS.12 - rol ARIA del aviso de tasa (A7)', () => {
  beforeEach(() => {
    document.body.innerHTML = '<div id="panel-ahorro"></div>';
    S.ahorro = { fondoEmergencia: { activo: true, metaMeses: 3, montoActual: 1_000_000 }, aportes: [] };
  });

  it('el nivel alto (gastos por encima de ingresos) interrumpe: role="alert"', () => {
    renderAhorro(1_000_000, -12, null);
    expect(document.querySelector('.nudge-high').getAttribute('role')).toBe('alert');
  });

  it('los demás niveles siguen siendo avisos corteses: role="status"', () => {
    renderAhorro(1_000_000, 25, null);
    expect(document.querySelector('.nudge-success').getAttribute('role')).toBe('status');
  });
});

describe('DIS.12 - formulario del fondo (A3)', () => {
  const opts = { metaMeses: 3, montoActual: 1_800_000, gastosFijosMensuales: 1_000_000 };

  it('al editar, Cancelar vuelve a su sitio en el pie del formulario', () => {
    const html = renderFormFondo({ editando: true, ...opts });
    expect(html).toMatch(/<div class="modal__footer[^"]*">[\s\S]*data-action="modal-close"[\s\S]*Cancelar/);
  });

  it('al editar, desactivar baja a su propia fila y viste btn-danger', () => {
    const html = renderFormFondo({ editando: true, ...opts });
    expect(html).toContain('modal__footer-secundario');
    expect(html).toMatch(/class="btn btn-danger btn-sm" data-action="ahorro-desactivar"/);
    expect(html).not.toMatch(/btn-ghost" data-action="ahorro-desactivar"/);
  });

  it('al activar no hay acción destructiva: solo Cancelar y el primario', () => {
    const html = renderFormFondo({ editando: false, ...opts });
    expect(html).not.toContain('modal__footer-secundario');
    expect(html).not.toContain('ahorro-desactivar');
    expect(html).toContain('Activar fondo');
  });
});

// ════════════════════════════════════════════════════════════════
// DIS.16 - arquitectura I con la prueba de H
// ════════════════════════════════════════════════════════════════

describe('nivelesFondo()', () => {
  it('los tres niveles son fijos: 1, 3 y 6 meses', () => {
    expect(NIVELES_FONDO.map(n => n.meses)).toEqual([1, 3, 6]);
  });

  it('sin nada cubierto, el primero es el actual y los otros dos quedan lejos', () => {
    const n = nivelesFondo(0);
    expect(n.map(x => x.estado)).toEqual(['actual', 'lejano', 'lejano']);
    expect(n[0].pct).toBe(0);
  });

  it('el porcentaje del nivel en curso es relativo a su tramo, no al objetivo', () => {
    // 1,8 meses: el primer nivel está logrado y del tramo 1 a 3 lleva el 40%.
    const n = nivelesFondo(1.8);
    expect(n[0].estado).toBe('logrado');
    expect(n[1].estado).toBe('actual');
    expect(n[1].pct).toBe(40);
    expect(n[2].estado).toBe('lejano');
  });

  it('un nivel logrado no se retira aunque falte mucho para el siguiente', () => {
    expect(nivelesFondo(1).map(x => x.estado)).toEqual(['logrado', 'actual', 'lejano']);
  });

  it('con seis meses cubiertos los tres quedan logrados y no hay actual', () => {
    const n = nivelesFondo(6);
    expect(n.every(x => x.estado === 'logrado')).toBe(true);
  });

  it('lectura defensiva: null o negativo se tratan como cero', () => {
    expect(nivelesFondo(null)[0].estado).toBe('actual');
    expect(nivelesFondo(-3)[0].pct).toBe(0);
  });
});

describe('mesesEnPalabras()', () => {
  it('1,8 se dice "1 mes y 3 semanas", no en decimales', () => {
    expect(mesesEnPalabras(1.8)).toBe('1 mes y 3 semanas');
  });

  it('un entero no arrastra semanas', () => {
    expect(mesesEnPalabras(3)).toBe('3 meses');
    expect(mesesEnPalabras(1)).toBe('1 mes');
  });

  it('menos de un mes se dice solo en semanas', () => {
    expect(mesesEnPalabras(0.5)).toBe('2 semanas');
    expect(mesesEnPalabras(0.25)).toBe('1 semana');
  });

  it('una fracción que redondea a cuatro semanas sube el mes', () => {
    expect(mesesEnPalabras(1.95)).toBe('2 meses');
  });

  it('una cobertura mínima no dice "0"', () => {
    expect(mesesEnPalabras(0.05)).toBe('menos de una semana');
  });

  it('cero y lo no calculable dicen "0 meses"', () => {
    expect(mesesEnPalabras(0)).toBe('0 meses');
    expect(mesesEnPalabras(null)).toBe('0 meses');
  });
});

describe('fechaCobertura()', () => {
  it('traduce los meses cubiertos a un día concreto del calendario', () => {
    expect(fechaCobertura(1, '2026-07-28')).toBe('2026-08-27');
  });

  it('más cobertura, fecha más lejana: cada aporte mueve la fecha', () => {
    const antes   = fechaCobertura(1, '2026-07-28');
    const despues = fechaCobertura(1.8, '2026-07-28');
    expect(despues > antes).toBe(true);
  });

  it('sin cobertura no hay fecha que datar', () => {
    expect(fechaCobertura(0, '2026-07-28')).toBeNull();
    expect(fechaCobertura(null, '2026-07-28')).toBeNull();
    expect(fechaCobertura(2, 'no-es-fecha')).toBeNull();
  });
});

describe('bloquesCobertura()', () => {
  it('dibuja tantos bloques como meses de meta, desde el mes actual', () => {
    const b = bloquesCobertura(1.8, 3, '2026-07-28');
    expect(b).toHaveLength(3);
    expect(b.map(x => x.mesISO)).toEqual(['2026-07-01', '2026-08-01', '2026-09-01']);
  });

  it('el relleno se reparte mes a mes: entero, parcial y vacío', () => {
    expect(bloquesCobertura(1.8, 3, '2026-07-28').map(x => x.pct)).toEqual([100, 80, 0]);
  });

  it('en cero todos los bloques van vacíos', () => {
    expect(bloquesCobertura(0, 3, '2026-07-28').map(x => x.pct)).toEqual([0, 0, 0]);
  });

  it('cubierto de sobra, ningún bloque pasa de lleno', () => {
    expect(bloquesCobertura(9, 3, '2026-07-28').map(x => x.pct)).toEqual([100, 100, 100]);
  });

  it('cruza el fin de año sin saltarse meses', () => {
    const b = bloquesCobertura(1, 3, '2026-11-15');
    expect(b.map(x => x.mesISO)).toEqual(['2026-11-01', '2026-12-01', '2027-01-01']);
  });

  it('sin meta válida no hay bloques', () => {
    expect(bloquesCobertura(2, 0, '2026-07-28')).toEqual([]);
  });
});

describe('renderAhorro() - tarjeta del fondo (DIS.16)', () => {
  const textoDatos = () =>
    [...document.querySelectorAll('.fondo-card__dato')].map(p => p.textContent).join(' | ');

  beforeEach(() => {
    document.body.innerHTML = '<div id="panel-ahorro"></div>';
    S.config = {};
    S.ahorro = { fondoEmergencia: { activo: true, metaMeses: 3, montoActual: 1_800_000 }, aportes: [], compromisoMensual: 0 };
  });

  // ADR 101 D2: el Fondo ya no ofrece lección; la capa de aprendizaje salió
  // de la app del adulto. Antes dejaba dos huecos (APR.2a, ADR 092 D6).
  it('no deja huecos de lección', () => {
    renderAhorro(1_000_000, null, null);
    expect(document.getElementById('fondo-leccion')).toBeNull();
    expect(document.getElementById('fondo-leccion-pie')).toBeNull();
  });

  it('el dato protagonista es el nivel alcanzado, no el monto', () => {
    renderAhorro(1_000_000, null, null);
    expect(document.querySelector('.fondo-card__kicker').textContent).toContain('Ya tienes');
    expect(document.querySelector('.fondo-card__nivel-nombre').textContent).toBe('Un mes cubierto');
  });

  // DIS.19 (item 6): la franja llega hasta el ultimo nivel (6 meses) aunque la
  // meta sea de 3, porque el eje rotula los niveles y "seis meses" sobre una
  // franja de tres caeria fuera del dibujo.
  it('la cobertura se prueba con la franja de meses y una fecha hipotética', () => {
    renderAhorro(1_000_000, null, null);
    expect(document.querySelectorAll('.cov__mes')).toHaveLength(6);
    expect(document.querySelector('.fondo-card__frase').textContent).toContain('Si hoy dejaras de recibir ingresos');
  });

  it('los meses sin nada cubierto se dibujan igual, con contorno: la franja es la promesa', () => {
    renderAhorro(1_000_000, null, null);
    const futuros = [...document.querySelectorAll('.cov__mes')].filter(b => b.className.includes('--futuro'));
    // 1,8 meses cubiertos: los dos primeros bloques llevan relleno y los cuatro
    // restantes son promesa.
    expect(futuros).toHaveLength(4);
  });

  it('los meses cubiertos se dicen en palabras, sin decimales', () => {
    renderAhorro(1_000_000, null, null);
    const pie = document.querySelector('.cov__pie').textContent;
    expect(pie).toContain('1 mes y 3 semanas de 3 meses');
    expect(pie).not.toContain('1,8');
  });

  it('los tres niveles rotulan el eje, y el logrado se distingue del que falta', () => {
    renderAhorro(1_000_000, null, null);
    const niveles = [...document.querySelectorAll('.cov__nivel')];
    expect(niveles.map(n => n.textContent)).toEqual(['un mes', 'tres meses', 'seis meses']);
    expect(niveles[0].className).toContain('--logrado');
    expect(niveles[1].className).toContain('--actual');
    expect(niveles[2].className).toContain('--lejano');
  });

  it('la lista de niveles ya no vive aparte en la tarjeta activa', () => {
    renderAhorro(1_000_000, null, null);
    expect(document.querySelector('.fondo-card__nivel-fila')).toBeNull();
  });

  it('con la meta cubierta el pie no repite la cifra: dice completos', () => {
    S.ahorro.fondoEmergencia.montoActual = 3_000_000;
    renderAhorro(1_000_000, null, null);
    const pie = document.querySelector('.cov__pie').textContent;
    expect(pie).toContain('3 meses completos');
    expect(pie).not.toContain('3 meses de 3 meses');
  });

  it('con la meta cumplida el siguiente nivel sigue a la vista: la tarjeta no se apaga', () => {
    S.ahorro.fondoEmergencia.montoActual = 3_000_000;
    renderAhorro(1_000_000, null, null);
    expect(document.querySelector('.fondo-card__kicker').textContent).toContain('Lo lograste');
    const niveles = [...document.querySelectorAll('.cov__nivel')];
    expect(niveles[1].className).toContain('--logrado');
    expect(niveles[2].className).toContain('--actual');
    expect(document.querySelector('.fondo-card__veredicto').textContent).toContain('Cumpliste tu meta');
  });

  it('con la meta cumplida la acción secundaria ofrece subirla y nombra el destino', () => {
    S.ahorro.fondoEmergencia.montoActual = 3_000_000;
    renderAhorro(1_000_000, null, null);
    expect(document.querySelector('[data-action="ahorro-editar"]').textContent).toContain('Subir mi meta a 6 meses');
  });

  it('con la meta ya en el último nivel la secundaria vuelve a ser Editar', () => {
    S.ahorro.fondoEmergencia.metaMeses   = 6;
    S.ahorro.fondoEmergencia.montoActual = 6_000_000;
    renderAhorro(1_000_000, null, null);
    expect(document.querySelector('[data-action="ahorro-editar"]').textContent.trim()).toBe('Editar');
  });

  it('en cero se nombra el nivel al que va, no "0 meses"', () => {
    S.ahorro.fondoEmergencia.montoActual = 0;
    renderAhorro(1_000_000, null, null);
    expect(document.querySelector('.fondo-card__kicker').textContent).toContain('Vas a empezar');
    expect(document.querySelector('.fondo-card__nivel-nombre').textContent).toBe('Tu primer mes');
    expect(document.querySelector('.fondo-card__frase').textContent).toContain('Todavía no tienes días cubiertos');
    expect(document.querySelector('[data-action="ahorro-nuevo-aporte"]').textContent).toContain('Hacer mi primer aporte');
  });

  it('en cero el primer nivel es el que sigue, y ninguno aparece logrado', () => {
    S.ahorro.fondoEmergencia.montoActual = 0;
    renderAhorro(1_000_000, null, null);
    const niveles = [...document.querySelectorAll('.cov__nivel')];
    expect(niveles[0].className).toContain('--actual');
    expect(document.querySelector('.cov__nivel--logrado')).toBeNull();
    // Ningun bloque con relleno: la franja completa es promesa.
    expect([...document.querySelectorAll('.cov__mes')].every(b => b.className.includes('--futuro'))).toBe(true);
  });

  it('en cero el veredicto apunta al primer nivel, no a la meta completa', () => {
    S.ahorro.fondoEmergencia.montoActual = 0;
    renderAhorro(1_000_000, null, { monto: 200_000, meses: 15 });
    const veredicto = document.querySelector('.fondo-card__veredicto').textContent;
    expect(veredicto).toContain('llegas a tu primer nivel');
    expect(veredicto).toContain('$200.000');
    // 1 mes de colchón son $1.000.000: a $200.000 al mes, 5 meses.
    expect(veredicto).toContain('en 5 meses');
    expect(veredicto).not.toContain('Te faltan');
  });

  it('en cero y sin sugerencia, el veredicto igual dice cuánto cuesta el primer nivel', () => {
    S.ahorro.fondoEmergencia.montoActual = 0;
    renderAhorro(1_000_000, null, null);
    expect(document.querySelector('.fondo-card__veredicto').textContent)
      .toContain('Tu primer nivel son $1.000.000');
  });

  it('en cero el objetivo se dice como meta, no como "tienes $0 de"', () => {
    S.ahorro.fondoEmergencia.montoActual = 0;
    renderAhorro(1_000_000, null, null);
    const datos = textoDatos();
    expect(datos).toContain('Tu meta es cubrir 3 meses: hoy son $3.000.000');
    expect(datos).not.toContain('Tienes $0');
  });

  // Ficha 11 (E3): sin gastos fijos no hay meses que contar, ni meta, ni fecha,
  // ni franja. O sea que no es una nota al pie: es el interruptor de la
  // seccion, y se dice como bloqueo con su salida enlazada.
  it('sin gastos fijos registrados dice el bloqueo y enlaza la salida', () => {
    renderAhorro(0, null, null);
    expect(document.querySelector('.fondo-card__bloque')).toBeNull();
    const bloqueo = document.querySelector('.fondo-card__bloqueo');
    expect(bloqueo).not.toBeNull();
    expect(bloqueo.querySelector('.fondo-card__bloqueo-titulo').textContent)
      .toBe('Falta un dato para calcular tu colchón');
    expect(bloqueo.querySelector('.fondo-card__frase').textContent)
      .toContain('Sin tus gastos fijos registrados');
    const salida = bloqueo.querySelector('.fondo-card__bloqueo-salida');
    expect(salida.getAttribute('href')).toBe('#compromisos');
    // El bloqueo no apaga la seccion: el aporte sigue ofreciendose.
    expect(document.querySelector('[data-action="ahorro-nuevo-aporte"]')).not.toBeNull();
  });

  // Ficha 11 (E1): la tarjeta contesta "cuanto aguanto", que se pregunta cada
  // varios meses, y el medidor contesta "voy al dia con lo que me propuse", que
  // se pregunta cada periodo. La frecuente vivia debajo de la ocasional, a una
  // pantalla de distancia, y el propio codigo lo nombraba: el comentario del
  // carril lo declara "lo unico de esta pagina que hoy exige bajar un pliegue"
  // y lo resuelve solo desde 1680px.
  it('el medidor del compromiso vive en la tarjeta, no bajo el pliegue', () => {
    S.ahorro.compromisoMensual = 250_000;
    renderAhorro(1_000_000, null, null);
    expect(document.querySelector('.fondo-card .ahorro-habito__compromiso')).not.toBeNull();
    expect(document.querySelector('.ahorro-habito:not(.ahorro-habito--carril) .ahorro-habito__compromiso')).toBeNull();
  });

  it('el medidor va encima de las acciones de la tarjeta', () => {
    S.ahorro.compromisoMensual = 250_000;
    renderAhorro(1_000_000, null, null);
    const hijos = [...document.querySelector('.fondo-card').children];
    const iMedidor = hijos.findIndex(h => h.classList.contains('ahorro-habito__compromiso'));
    const iAcciones = hijos.findIndex(h => h.classList.contains('fondo-card__secundarias'));
    expect(iMedidor).toBeGreaterThan(-1);
    expect(iMedidor).toBeLessThan(iAcciones);
  });

  // Sin compromiso definido lo que sube es la pregunta, que ocupa el mismo
  // hueco: es la ausencia del medidor, no otra cosa.
  it('sin compromiso definido, la pregunta sube con el medidor', () => {
    S.ahorro.compromisoMensual = 0;
    renderAhorro(1_000_000, null, null);
    expect(document.querySelector('.fondo-card .ahorro-habito__sin-compromiso')).not.toBeNull();
    expect(document.querySelector('.ahorro-habito .ahorro-habito__sin-compromiso')).toBeNull();
  });

  it('la seccion de habito queda como consulta: titulo, historial y aviso', () => {
    S.ahorro.compromisoMensual = 250_000;
    renderAhorro(1_000_000, null, null);
    const habito = document.querySelector('.ahorro-habito:not(.ahorro-habito--carril)');
    expect(habito.querySelector('.ahorro-habito__title').textContent).toBe('Aportes al fondo');
    expect(habito.querySelector('[data-action="ahorro-editar-compromiso"]')).toBeNull();
  });

  it('el hábito se dice sin porcentajes que obliguen a una cuenta mental', () => {
    S.ahorro.compromisoMensual = 250_000;
    renderAhorro(1_000_000, 23, null);
    expect(textoDatos()).toContain('Te propusiste guardar $250.000 cada mes');
    expect(textoDatos()).toContain('de cada $100 que recibes, guardas $23');
  });

  // AH.5 (ADR 049 D4): el compromiso se dice en la frecuencia real de cobro,
  // no en mensual asumido. Sin frecuencia (llamada de arriba) el default
  // 'Mensual' conserva el texto de siempre; con 'Quincenal' cambia el rótulo.
  it('con frecuencia de cobro quincenal, el hábito se dice por quincena', () => {
    S.ahorro.compromisoMensual = 140_000;
    renderAhorro(1_000_000, null, null, 'Quincenal');
    expect(textoDatos()).toContain('Te propusiste guardar $140.000 cada quincena');
  });

  it('la nota del ADR 009 se conserva: el dinero no se mueve', () => {
    renderAhorro(1_000_000, null, null);
    expect(document.querySelector('.fondo-card__nota').textContent).toContain('sigue en tus cuentas');
  });

  // Regla R20: el ojo esconde pesos, no progreso.
  it('con el saldo oculto enmascara los pesos y conserva nivel, bloques y fecha', () => {
    S.config = { ocultarSaldo: true };
    S.ahorro.compromisoMensual = 250_000;
    renderAhorro(1_000_000, 23, null);
    expect(textoDatos()).not.toContain('1.800.000');
    expect(textoDatos()).not.toContain('3.000.000');
    expect(document.querySelector('.fondo-card__nivel-nombre').textContent).toBe('Un mes cubierto');
    expect(document.querySelectorAll('.cov__mes')).toHaveLength(6);
    // El tiempo cubierto no es una magnitud de dinero, asi que no se enmascara;
    // el monto del pie si.
    expect(document.querySelector('.cov__pie').textContent).toContain('1 mes y 3 semanas de 3 meses');
    // Una proporción no revela cuánto dinero hay.
    expect(textoDatos()).toContain('guardas $23');
  });

  it('sin el flag activo los montos se ven completos', () => {
    renderAhorro(1_000_000, null, null);
    expect(textoDatos()).toContain('1.800.000');
  });

  it('el botón de registrar vive solo en la tarjeta, no también en el encabezado de aportes', () => {
    renderAhorro(1_000_000, null, null);
    expect(document.querySelectorAll('[data-action="ahorro-nuevo-aporte"]')).toHaveLength(1);
    expect(document.querySelector('[data-action="ahorro-nuevo-aporte"]').className).toContain('fondo-card__secundaria');
  });

  // AH.5 (ADR 049 D2): el aporte principal ya vive en el asistente de
  // distribución; el registro directo desde la sección baja al mismo peso
  // visual que "Editar", nunca vuelve a ser el botón ancho y de color.
  it('el aporte directo ya no es la acción principal de la tarjeta: mismo peso que Editar', () => {
    renderAhorro(1_000_000, null, null);
    expect(document.querySelector('.fondo-card .fondo-card__principal')).toBeNull();
    expect(document.querySelector('[data-action="ahorro-nuevo-aporte"]').className).toContain('fondo-card__secundaria');
  });

  // ADR 107 D1-D2: sigue siendo secundario (ADR 049 D2), pero aportar mueve
  // dinero y viste Ahorro; sin "+", que es de crear.
  it('el aporte directo viste Ahorro y se llama "Aportar al fondo"', () => {
    renderAhorro(1_000_000, null, null);
    const btn = document.querySelector('.fondo-card [data-action="ahorro-nuevo-aporte"]');
    expect(btn.classList.contains('btn-dominio')).toBe(true);
    expect(btn.dataset.dom).toBe('ahorro');
    expect(btn.textContent.trim()).toBe('Aportar al fondo');
  });

  // AH.5 (ADR 049 D3): la sección comunica protección antes que la primera
  // cifra, no solo en el estado vacío.
  // ADR 133 D1: lo que protege lo dice el subtítulo de la sección, encima de
  // la tarjeta; adentro se repetía.
  it('la tarjeta activa no repite el propósito que ya dice el subtítulo', () => {
    renderAhorro(1_000_000, null, null);
    expect(document.querySelector('.fondo-card .fondo-card__explica')).toBeNull();
    expect(document.querySelector('.fondo-card').firstElementChild.classList.contains('fondo-card__nivel')).toBe(true);
  });
});

describe('renderAhorro() - sin fondo activo (DIS.16, estado 1)', () => {
  beforeEach(() => {
    document.body.innerHTML = '<div id="panel-ahorro"></div>';
    S.config = {};
    S.ahorro = { fondoEmergencia: { activo: false, metaMeses: 3, montoActual: 0 }, aportes: [] };
  });

  it('los tres niveles se ven desde el primer momento, apagados', () => {
    renderAhorro(1_000_000, null, null);
    const filas = [...document.querySelectorAll('.fondo-card__nivel-fila')];
    expect(filas).toHaveLength(3);
    expect(filas.every(f => f.className.includes('--lejano'))).toBe(true);
  });

  it('traduce el primer nivel a pesos para que la decisión no se tome a ciegas', () => {
    renderAhorro(1_000_000, null, null);
    expect(document.querySelector('.fondo-card__veredicto').textContent).toContain('$1.000.000');
  });

  // ADR 133 D3: la pista va al pie, fuera de la tarjeta, con su salida.
  it('sin gastos fijos dice cómo conseguir el dato en vez de un monto inventado', () => {
    renderAhorro(0, null, null);
    expect(document.querySelector('.fondo-card__veredicto')).toBeNull();
    const pie = document.querySelector('.fondo-card + .fondo-vacio__pie');
    expect(pie.textContent).toContain('Los meses se miden con tus gastos fijos');
    expect(pie.querySelector('a').getAttribute('href')).toBe('#compromisos');
  });

  it('con gastos fijos no hay pie: la pista dice cuánto sería el primer nivel', () => {
    renderAhorro(1_000_000, null, null);
    expect(document.querySelector('.fondo-vacio__pie')).toBeNull();
    expect(document.querySelector('.fondo-card__veredicto').textContent).toContain('$1.000.000');
  });

  it('la acción de arranque conserva su data-action', () => {
    renderAhorro(1_000_000, null, null);
    expect(document.querySelector('[data-action="ahorro-activar-fondo"]').textContent).toContain('Empezar mi fondo');
  });
});

// ── franjaCobertura() (DIS.19, item 6) ───────────────────────────

describe('franjaCobertura()', () => {
  it('llega hasta el último nivel aunque la meta sea menor: el eje lo rotula', () => {
    const { bloques } = franjaCobertura(1, 3, '2026-07-29');
    expect(bloques).toHaveLength(MESES_FRANJA_MIN);
    expect(MESES_FRANJA_MIN).toBe(6);
  });

  it('con una meta mayor que el último nivel manda la meta: es su situación real', () => {
    const { bloques } = franjaCobertura(9, 12, '2026-07-29');
    expect(bloques).toHaveLength(12);
  });

  it('los bloques sin nada cubierto se marcan futuro, no se omiten', () => {
    const { bloques } = franjaCobertura(1.8, 3, '2026-07-29');
    expect(bloques.map(b => b.futuro)).toEqual([false, false, true, true, true, true]);
    expect(bloques[0].pct).toBe(100);
    expect(bloques[1].pct).toBe(80);
  });

  it('el rótulo del nivel cae en el bloque que lo completa', () => {
    const { eje } = franjaCobertura(1, 3, '2026-07-29');
    expect(eje.map(e => e.rotulo)).toEqual(['un mes', '', 'tres meses', '', '', 'seis meses']);
  });

  it('el eje dice qué nivel ya está logrado: es lo único que la lista decía y el dibujo no', () => {
    const { eje } = franjaCobertura(3.5, 3, '2026-07-29');
    expect(eje[0].estado).toBe('logrado');
    expect(eje[2].estado).toBe('logrado');
    expect(eje[5].estado).toBe('actual');
    // Los bloques sin nivel no llevan estado: no hay nada que decir de ellos.
    expect(eje[1].estado).toBe('');
  });

  it('pasados los ocho bloques se dejan de rotular los meses, no los niveles', () => {
    expect(franjaCobertura(1, 8, '2026-07-29').conRotulos).toBe(true);
    expect(franjaCobertura(1, 9, '2026-07-29').conRotulos).toBe(false);
    expect(MAX_ROTULOS_MES).toBe(8);
    // El eje sobrevive: es el que hace legible la franja.
    expect(franjaCobertura(1, 12, '2026-07-29').eje.filter(e => e.rotulo)).toHaveLength(3);
  });

  it('sin meta válida dibuja la franja mínima en vez de nada', () => {
    expect(franjaCobertura(0, 0, '2026-07-29').bloques).toHaveLength(MESES_FRANJA_MIN);
    expect(franjaCobertura(0, null, '2026-07-29').bloques).toHaveLength(MESES_FRANJA_MIN);
  });

  it('sin fecha válida no hay franja', () => {
    expect(franjaCobertura(2, 3, '').bloques).toEqual([]);
    expect(franjaCobertura(2, 3, 'julio').bloques).toEqual([]);
  });
});

// ── aportadoEnMes() + progresoCompromiso() (DIS.19, item 7) ──────

describe('aportadoEnMes()', () => {
  const aportes = [
    { id: '1', monto: 120_000, fecha: '2026-07-03' },
    { id: '2', monto: 140_000, fecha: '2026-07-28' },
    { id: '3', monto: 500_000, fecha: '2026-06-30' },
    { id: '4', monto: 900_000, fecha: '2026-08-01' },
  ];

  it('suma solo los aportes del mes calendario de hoy', () => {
    expect(aportadoEnMes(aportes, '2026-07-29')).toBe(260_000);
  });

  it('el 1 vuelve a cero: la promesa se renueva, no arrastra los últimos 30 días', () => {
    expect(aportadoEnMes(aportes, '2026-08-01')).toBe(900_000);
  });

  it('ignora montos que no son números positivos y fechas que no son texto', () => {
    expect(aportadoEnMes([
      { monto: -100, fecha: '2026-07-05' },
      { monto: 'x', fecha: '2026-07-05' },
      { monto: 50_000, fecha: null },
      { monto: 50_000, fecha: '2026-07-05' },
    ], '2026-07-29')).toBe(50_000);
  });

  it('sin aportes o con input inválido devuelve 0', () => {
    expect(aportadoEnMes([], '2026-07-29')).toBe(0);
    expect(aportadoEnMes(null, '2026-07-29')).toBe(0);
    expect(aportadoEnMes(aportes, 'hoy')).toBe(0);
  });
});

describe('progresoCompromiso()', () => {
  it('sin compromiso definido no hay promesa que medir', () => {
    expect(progresoCompromiso(0, 100_000, '2026-07-29')).toBeNull();
    expect(progresoCompromiso(null, 100_000, '2026-07-29')).toBeNull();
  });

  it('mide lo aportado contra lo prometido y dice lo que falta', () => {
    const p = progresoCompromiso(400_000, 260_000, '2026-07-29');
    expect(p.pct).toBe(65);
    expect(p.faltante).toBe(140_000);
    expect(p.completo).toBe(false);
  });

  it('pasarse de la promesa no pasa del 100% ni deja faltante negativo', () => {
    const p = progresoCompromiso(400_000, 900_000, '2026-07-29');
    expect(p.pct).toBe(100);
    expect(p.faltante).toBe(0);
    expect(p.completo).toBe(true);
  });

  it('los días restantes cuentan hoy: el último día del mes todavía sirve', () => {
    expect(progresoCompromiso(400_000, 0, '2026-07-31').diasRestantes).toBe(1);
    expect(progresoCompromiso(400_000, 0, '2026-07-29').diasRestantes).toBe(3);
    expect(progresoCompromiso(400_000, 0, '2026-07-01').diasRestantes).toBe(31);
  });

  it('cuenta bien un mes de 30 días y febrero de año bisiesto', () => {
    expect(progresoCompromiso(400_000, 0, '2026-06-01').diasRestantes).toBe(30);
    expect(progresoCompromiso(400_000, 0, '2028-02-01').diasRestantes).toBe(29);
  });

  it('sin frecuencia (o Mensual explícito) los días restantes son los del mes calendario', () => {
    expect(progresoCompromiso(400_000, 0, '2026-07-29', 'Mensual').diasRestantes).toBe(3);
  });

  it('Diario siempre cierra hoy: 1 día restante', () => {
    expect(progresoCompromiso(400_000, 0, '2026-07-15', 'Diario').diasRestantes).toBe(1);
  });

  it('Semanal cierra el domingo de la semana de hoy', () => {
    // 2026-07-29 es miércoles, la semana corre lunes 27 a domingo 2 de
    // agosto: quedan 5 días contando hoy.
    expect(progresoCompromiso(400_000, 0, '2026-07-29', 'Semanal').diasRestantes).toBe(5);
    // Domingo mismo: cierra hoy.
    expect(progresoCompromiso(400_000, 0, '2026-08-02', 'Semanal').diasRestantes).toBe(1);
  });

  it('Quincenal cierra el 15 o el último día del mes', () => {
    expect(progresoCompromiso(400_000, 0, '2026-07-10', 'Quincenal').diasRestantes).toBe(6);
    expect(progresoCompromiso(400_000, 0, '2026-07-20', 'Quincenal').diasRestantes).toBe(12);
  });
});

// ── aportadoEnPeriodo() (AH.5, ADR 049 D4) ────────────────────────

describe('aportadoEnPeriodo()', () => {
  const aportes = [
    { id: '1', monto: 120_000, fecha: '2026-07-03' },
    { id: '2', monto: 140_000, fecha: '2026-07-28' },
    { id: '3', monto: 500_000, fecha: '2026-06-30' },
    { id: '4', monto: 900_000, fecha: '2026-08-01' },
  ];

  it('sin frecuencia (o Mensual) delega en aportadoEnMes(), mismo resultado', () => {
    expect(aportadoEnPeriodo(aportes, '2026-07-29')).toBe(aportadoEnMes(aportes, '2026-07-29'));
    expect(aportadoEnPeriodo(aportes, '2026-07-29', 'Mensual')).toBe(260_000);
  });

  it('Diario solo suma los aportes de hoy', () => {
    expect(aportadoEnPeriodo(aportes, '2026-07-28', 'Diario')).toBe(140_000);
    expect(aportadoEnPeriodo(aportes, '2026-07-27', 'Diario')).toBe(0);
  });

  it('Semanal suma de lunes a domingo de la semana de hoy', () => {
    // Semana del 2026-07-27 (lunes) al 2026-08-02 (domingo): cae el aporte
    // del 28 de julio y el del 1 de agosto, no el del 3.
    expect(aportadoEnPeriodo(aportes, '2026-07-29', 'Semanal')).toBe(140_000 + 900_000);
  });

  it('Quincenal corta el mes en dos: 1-15 y 16-fin de mes', () => {
    expect(aportadoEnPeriodo(aportes, '2026-07-03', 'Quincenal')).toBe(120_000);
    expect(aportadoEnPeriodo(aportes, '2026-07-28', 'Quincenal')).toBe(140_000);
  });

  it('una frecuencia desconocida cae a Mensual, igual que aportadoEnMes()', () => {
    expect(aportadoEnPeriodo(aportes, '2026-07-29', 'Bimestral')).toBe(260_000);
  });
});

// ── montoPorPeriodo() + etiquetaCadaPeriodo() (AH.5, ADR 049 D4) ──

describe('montoPorPeriodo()', () => {
  it('Mensual devuelve el mismo monto', () => {
    expect(montoPorPeriodo(280_000, 'Mensual')).toBe(280_000);
  });

  it('convierte proporcionalmente a los días del período', () => {
    expect(montoPorPeriodo(300_000, 'Quincenal')).toBe(150_000);
    expect(montoPorPeriodo(300_000, 'Semanal')).toBe(70_000);
    expect(montoPorPeriodo(300_000, 'Diario')).toBe(10_000);
  });

  it('nunca es negativo ni NaN con entradas inválidas', () => {
    expect(montoPorPeriodo(-100, 'Quincenal')).toBe(0);
    expect(montoPorPeriodo(NaN, 'Semanal')).toBe(0);
  });
});

describe('etiquetaCadaPeriodo()', () => {
  it('devuelve la frase "cada X" de cada frecuencia', () => {
    expect(etiquetaCadaPeriodo('Mensual')).toBe('cada mes');
    expect(etiquetaCadaPeriodo('Quincenal')).toBe('cada quincena');
    expect(etiquetaCadaPeriodo('Semanal')).toBe('cada semana');
    expect(etiquetaCadaPeriodo('Diario')).toBe('cada día');
  });

  it('una frecuencia desconocida cae a "cada mes"', () => {
    expect(etiquetaCadaPeriodo('Bimestral')).toBe('cada mes');
    expect(etiquetaCadaPeriodo(undefined)).toBe('cada mes');
  });
});

// ── El Fondo en el teléfono (ADR 133 D2) ─────────────────────────

describe('cifraCobertura()', () => {
  it('desde el primer mes dice meses enteros: la fracción la dice la barra', () => {
    expect(cifraCobertura(1.06)).toBe('1 mes');
    expect(cifraCobertura(4.9)).toBe('4 meses');
  });

  it('antes del primer mes dice semanas o días, nunca "0 meses"', () => {
    expect(cifraCobertura(0.5)).toBe('2 semanas');
    expect(cifraCobertura(0.26)).toBe('1 semana');
    expect(cifraCobertura(0.1)).toBe('3 días');
    expect(cifraCobertura(0)).toBe('0 días');
  });
});

describe('tramosCobertura()', () => {
  it('un tramo por mes de la meta, cada uno con lo que cubre de su mes', () => {
    expect(tramosCobertura(1.06, 3)).toEqual([100, 6, 0]);
    expect(tramosCobertura(3.5, 3)).toEqual([100, 100, 100]);
    expect(tramosCobertura(0, 6)).toEqual([0, 0, 0, 0, 0, 0]);
  });

  it('pasados 12 meses de meta es una sola barra', () => {
    expect(tramosCobertura(6, 24)).toEqual([25]);
  });
});

describe('inicioPeriodoSiguiente()', () => {
  it('dice cuándo vuelve a empezar el compromiso en cada frecuencia', () => {
    expect(inicioPeriodoSiguiente('Mensual', '2026-11-13')).toBe('2026-12-01');
    expect(inicioPeriodoSiguiente('Mensual', '2026-12-31')).toBe('2027-01-01');
    expect(inicioPeriodoSiguiente('Quincenal', '2026-11-13')).toBe('2026-11-16');
    expect(inicioPeriodoSiguiente('Quincenal', '2026-11-20')).toBe('2026-12-01');
    expect(inicioPeriodoSiguiente('Semanal', '2026-11-13')).toBe('2026-11-16');
    expect(inicioPeriodoSiguiente('Diario', '2026-11-13')).toBe('2026-11-14');
  });

  it('con una fecha inválida no inventa nada', () => {
    expect(inicioPeriodoSiguiente('Mensual', 'ayer')).toBeNull();
  });
});

describe('renderAhorro() en el teléfono (ADR 133 D2)', () => {
  const matchMediaReal = window.matchMedia;
  const mesActual = () => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
  };

  beforeEach(() => {
    window.matchMedia = () => ({ matches: true, addEventListener() {} });
    document.body.innerHTML = '<div id="panel-ahorro"></div>';
    S.config = {};
    S.ahorro = {
      fondoEmergencia: { activo: true, metaMeses: 3, montoActual: 1_000_000 },
      compromisoMensual: 300_000,
      aportes: [{ id: 'a1', monto: 300_000, fecha: `${mesActual()}-01`, nota: 'Aporte al fondo' }],
    };
  });
  afterEach(() => { window.matchMedia = matchMediaReal; });

  it('dice cuánto tiempo cubre en grande, con la meta al lado y un tramo por mes', () => {
    renderAhorro(1_000_000, null, null);
    expect(document.querySelector('.fondo-card')).toBeNull();
    expect(document.querySelector('.fondo-movil__rotulo').textContent).toBe('Tu fondo te cubre');
    expect(document.querySelector('.fondo-movil__tiempo').textContent).toBe('1 mes');
    expect(document.querySelector('.fondo-movil__de').textContent).toBe('de 3 meses');
    expect(document.querySelectorAll('.fondo-movil__tramo')).toHaveLength(3);
    expect(document.querySelector('.fondo-movil__frase').textContent).toContain('Si hoy dejaras de recibir ingresos');
    // AHO.1g (ADR 212 D10): "Tienes" y "Te faltan" en dos tarjetas.
    expect([...document.querySelectorAll('.fondo-movil__par-c')].map(c => [...c.children].map(e => e.textContent))).toEqual([
      ['Tienes', '$1.300.000'], ['Te faltan', '$1.700.000'],
    ]);
    expect(document.querySelector('.fondo-movil__colchon')).toBeNull();
  });

  it('AHO.1g: los aportes sin teja y con el día; tres a la vista y "Ver los N aportes"', () => {
    S.ahorro.aportes = [
      { id: 'a1', monto: 300_000, fecha: '2026-11-15', nota: 'Aporte de la quincena' },
      { id: 'a2', monto: 300_000, fecha: '2026-10-30', nota: 'Aporte de la quincena' },
      { id: 'a3', monto: 900_000, fecha: '2026-06-30', nota: 'Prima de junio' },
      { id: 'a4', monto: 100_000, fecha: '2026-03-02' },
    ];
    renderAhorro(1_000_000, null, null);
    const tarjeta = document.querySelector('.fondo-aportes__tarjeta');
    const visibles = tarjeta.querySelector('.fondo-aportes__lista').querySelectorAll('.fondo-aporte');
    expect(visibles).toHaveLength(3);
    expect(visibles[0].querySelector('.list-item__icon')).toBeNull();
    expect(visibles[0].querySelector('.list-item__subtitle').textContent).toMatch(/^Domingo 15 de nov/);
    expect(tarjeta.querySelector('.fondo-aportes__ver').textContent).toBe('Ver los 4 aportes');
    expect(tarjeta.querySelectorAll('.fondo-aportes__mas .fondo-aporte')).toHaveLength(1);
  });

  it('aportar no es un primario sólido (ADR 049 D2) y "Ajustar" abre el fondo', () => {
    renderAhorro(1_000_000, null, null);
    const aportar = document.querySelector('.fondo-movil [data-action="ahorro-nuevo-aporte"]');
    expect(aportar.classList.contains('btn-dominio')).toBe(true);
    expect(aportar.classList.contains('btn-primary')).toBe(false);
    expect(document.querySelector('.fondo-movil [data-action="ahorro-editar"]').textContent.trim()).toBe('Ajustar');
  });

  it('con la meta cumplida "Ajustar" ofrece el nivel siguiente (R67)', () => {
    S.ahorro.fondoEmergencia.montoActual = 3_000_000;
    renderAhorro(1_000_000, null, null);
    expect(document.querySelector('.fondo-movil [data-action="ahorro-editar"]').textContent.trim()).toBe('Subir a 6 meses');
    expect(document.querySelector('.fondo-movil__par').textContent).toContain('Cumpliste tu meta de');
  });

  it('en cero la cifra grande es la meta, no "0 meses"', () => {
    S.ahorro.fondoEmergencia.montoActual = 0;
    S.ahorro.aportes = [];
    renderAhorro(1_000_000, null, null);
    expect(document.querySelector('.fondo-movil__rotulo').textContent).toBe('Tu meta es cubrir');
    expect(document.querySelector('.fondo-movil__tiempo').textContent).toBe('3 meses');
    expect(document.querySelector('[data-action="ahorro-nuevo-aporte"]').textContent).toContain('Hacer mi primer aporte');
  });

  it('sin gastos fijos va el bloqueo, con lo que ya tienes', () => {
    renderAhorro(0, null, null);
    expect(document.querySelector('.fondo-movil .fondo-card__bloqueo')).not.toBeNull();
    expect(document.querySelector('.fondo-movil__dato').textContent).toBe('Tienes $1.300.000');
  });

  it('la nota del dinero que no se mueve va aparte, fuera del bloque de arriba', () => {
    renderAhorro(1_000_000, null, null);
    const nota = document.querySelector('.fondo-movil + .fondo-movil__nota');
    expect(nota.textContent).toContain('Aportar al fondo no descuenta saldo');
  });

  it('el compromiso cumplido dice cuándo vuelve a empezar y ofrece "Cambiar"', () => {
    renderAhorro(1_000_000, null, null);
    const tarjeta = document.querySelector('.fondo-compromiso');
    expect(tarjeta.querySelector('h2').textContent).toMatch(/^Tu compromiso de [a-z]+$/);
    expect(tarjeta.querySelector('.fondo-compromiso__monto').textContent).toBe('$300.000 de $300.000');
    expect(tarjeta.querySelector('.fondo-compromiso__estado').textContent).toMatch(/^Cumplido · el 1 de [a-z]+( de \d{4})? vuelve a empezar$/);
    // En diciembre, el mes que sigue es de otro año y lo dice ("ene de 2027").
    expect(tarjeta.querySelector('[data-action="ahorro-editar-compromiso"]').textContent).toBe('Cambiar');
  });

  it('sin compromiso la tarjeta pregunta cuánto y ofrece "Definir"', () => {
    S.ahorro.compromisoMensual = 0;
    renderAhorro(1_000_000, null, { monto: 200_000 });
    const tarjeta = document.querySelector('.fondo-compromiso');
    expect(tarjeta.querySelector('.fondo-compromiso__monto').textContent).toBe('¿Cuánto quieres apartar cada mes?');
    expect(tarjeta.querySelector('.fondo-compromiso__estado').textContent).toContain('$200.000');
    expect(tarjeta.querySelector('[data-action="ahorro-editar-compromiso"]').textContent).toBe('Definir');
  });

  it('los aportes dicen cuántos van este año y cada fila abre su hoja', () => {
    renderAhorro(1_000_000, null, null);
    expect(document.querySelector('.fondo-aportes__cuenta').textContent).toBe('1 este año');
    expect(document.querySelectorAll('.fondo-aportes__lista .list-item--detalle')).toHaveLength(1);
  });

  it('la tasa del mes se dice como lo que queda de lo que recibes', () => {
    renderAhorro(1_000_000, 79, null);
    const nudge = document.querySelector('#panel-ahorro > .nudge');
    expect(nudge.querySelector('.nudge__title').textContent).toBe('Este mes te queda el 79% de lo que recibes');
    expect(nudge.querySelector('.nudge__desc').textContent).toContain('Lo recomendado es guardar al menos el 20%');
  });

  it('con el saldo oculto ninguna cifra en pesos queda a la vista (R20)', () => {
    S.config = { ocultarSaldo: true };
    renderAhorro(1_000_000, null, null);
    const texto = ['.fondo-movil', '.fondo-compromiso'].map(sel => document.querySelector(sel).textContent).join(' ');
    expect(texto).not.toMatch(/\$\d/);
  });
});

// ── AHO.1f (ADR 212 D9): aportar al fondo en papel ───────────────

describe('vivaAporteFondo() y renderFormAporte({ papel }) (AHO.4e, ADR 216 D8)', () => {
  const HOY = '2026-12-03';
  const div = (html) => { const d = document.createElement('div'); d.innerHTML = html; return d; };
  const texto = (el) => el.textContent.replace(/\s+/g, ' ').trim();
  const lineas = (html) => [...div(html).querySelectorAll('.tviva__linea')].map(texto);
  let antes;
  beforeEach(() => {
    antes = { ahorro: S.ahorro, compromisos: S.compromisos, ingresos: S.ingresos, config: S.config, cuentas: S.cuentas };
    S.config = {};
    S.cuentas = [];
    S.ingresos = [{ id: 'i1', descripcion: 'Salario', monto: 4_000_000, frecuencia: 'Quincenal', activo: true }];
    S.compromisos = [{ id: 'f1', tipo: 'fijo', descripcion: 'Fijos', monto: 1_850_200, frecuencia: 'Mensual', activo: true }];
    S.ahorro = { fondoEmergencia: { activo: true, metaMeses: 3, montoActual: 2_400_000 }, aportes: [], compromisoMensual: 150_000 };
  });
  afterEach(() => { Object.assign(S, antes); });

  it('la fecha: "Hoy, jueves 3 de diciembre" y, angosta, "Hoy, 3 de diciembre"; otro día, sin "Hoy"', () => {
    expect(fechaAporteFondo(HOY, HOY)).toEqual({ larga: 'Hoy, jueves 3 de diciembre', corta: 'Hoy, 3 de diciembre' });
    expect(fechaAporteFondo('2026-11-30', HOY)).toEqual({ larga: 'Lunes 30 de noviembre', corta: '30 de noviembre' });
    expect(fechaAporteFondo('2025-12-31', HOY)).toEqual({ larga: 'Miércoles 31 de diciembre de 2025', corta: '31 de diciembre de 2025' });
  });

  it('sin cifra: los meses con lo que tienes y ninguna línea', () => {
    const v = vivaAporteFondo(0, {}, HOY);
    expect(div(v.cifra).querySelector('.tviva__sub').textContent).toBe('Escribe la cifra o toca una ficha');
    expect(v.lineas).toBe('');
    expect(div(v.bloques).querySelector('.tviva-bloques').getAttribute('aria-label')).toBe('Te cubre 1 mes y 9 días de 3 meses');
    expect(v.hasta).toBe('');
  });

  it('con cifra: lleno lo que tenías, rayado lo que entra; hasta cuándo cubres y los días que ganas', () => {
    const v = vivaAporteFondo(300_000, {}, HOY);
    expect(div(v.cifra).querySelector('.tviva__big').textContent).toBe('$300.000');
    const b = div(v.bloques).querySelector('.tviva-bloques');
    expect(b.getAttribute('aria-label')).toBe('Pasas de 1 mes y 9 días a 1 mes y 14 días de 3 meses');
    expect(b.querySelectorAll('.tviva-bloques__b')[1].querySelector('.tviva-bloques__a').getAttribute('style')).toBe('width:29.72%');
    expect(lineas(v.lineas)).toEqual(['Cubres hasta el 16 de enero · 5 días más', 'Cumples tu compromiso de la quincena']);
    expect(div(v.lineas).querySelector('b').textContent).toBe('Cubres hasta el 16 de enero');
    expect(v.hasta).toBe('16 de enero');
  });

  it('el compromiso del período: lo cumples, le falta o ya lo habías cumplido', () => {
    expect(lineas(vivaAporteFondo(100_000, {}, HOY).lineas)[1]).toBe('A tu compromiso le faltan $50.000');
    S.ahorro.aportes = [{ id: 'a1', monto: 200_000, fecha: HOY }];
    expect(lineas(vivaAporteFondo(100_000, {}, HOY).lineas)[1]).toBe('Ya habías cumplido tu compromiso de la quincena');
    S.ahorro.compromisoMensual = 0;
    expect(lineas(vivaAporteFondo(100_000, {}, HOY).lineas)).toHaveLength(1);
  });

  it('sin gastos fijos no hay meses que llenar: lo dice', () => {
    S.compromisos = [];
    const v = vivaAporteFondo(300_000, {}, HOY);
    expect(v.bloques).toBe('');
    expect(lineas(v.lineas)).toEqual(['Cuando anotes tus gastos fijos, Finko calcula cuánto te cubre.', 'Cumples tu compromiso de la quincena']);
  });

  it('con el ojo cerrado, lo que le falta al compromiso no dice cifras; la que escribes, sí', () => {
    S.config = { ocultarSaldo: true };
    const v = vivaAporteFondo(100_000, {}, HOY);
    expect(v.lineas).not.toContain('50.000');
    expect(v.cifra).toContain('$100.000');
  });

  it('la fecha y la nota son renglones de la tarjeta', () => {
    const v = vivaAporteFondo(100_000, { fecha: '2026-11-30', nota: 'Prima' }, HOY);
    expect([...div(v.fecha.fila).querySelectorAll('.papel__k-chico, .papel__v-fila')].map(e => e.textContent)).toEqual(['Fecha', 'Lunes 30 de noviembre']);
    expect([...div(v.nota).querySelectorAll('.papel__k-chico, .papel__v-fila')].map(e => e.textContent)).toEqual(['Nota', 'Prima']);
  });

  it('el formulario: la tarjeta del fondo con "Sigue en tus cuentas", tu compromiso puesto y un toque que aporta', () => {
    const d = div(renderFormAporte({ fecha: HOY, sugerencia: { monto: 300_000 }, papel: true }));
    const form = d.querySelector('#form-aporte');
    expect(form.dataset.preguntas).toBe('Aportar al fondo');
    expect(form.dataset.papelViva).toBe('fondo');
    expect(form.dataset.papelColor).toBeUndefined();
    const hoja = form.querySelector('[data-papel-hoja]');
    expect(hoja.querySelector('[data-papel-tira-k]').textContent).toBe('Apartas');
    expect(texto(hoja.querySelector('.tviva__pill--cuentas'))).toBe('Sigue en tus cuentas');
    const monto = form.querySelector('[data-pregunta-id="monto"]');
    expect(JSON.parse(monto.dataset.atajos)).toEqual([
      { t: 'Tu compromiso', v: 150_000 },
      { t: 'Lo que falta', v: 3_150_600 },
    ]);
    expect(monto.dataset.seguirGuarda).toBe('Aportar $150.000');
    expect(monto.hasAttribute('data-seguir-apagado')).toBe(false);
    expect(form.querySelector('#aporte-monto').value).toBe('150.000');
    expect(form.querySelector('.fondo-aporta__larga').textContent).toBe(fechaAporteFondo(HOY).larga);
    expect(form.querySelector('#aporte-fondo-fecha-b').dataset.preguntasIr).toBe('fecha');
    expect(form.querySelector('#aporte-fondo-nota-b').dataset.preguntasIr).toBe('nota');
    const dia = form.querySelector('[data-pregunta-id="fecha"]');
    expect('elige' in dia.dataset).toBe(true);
    expect(dia.querySelector('#aporte-fecha').value).toBe(HOY);
    expect(dia.querySelector('[data-calendario-finko]')).not.toBeNull();
    expect(form.querySelector('[data-opcional="Nota"]').dataset.preguntaId).toBe('nota');
    expect(hoja.querySelector('#aporte-fondo-papel-fecha').hasAttribute('data-papel-resumen')).toBe(true);
    expect(hoja.querySelector('#aporte-fondo-papel-nota').dataset.papelDe).toBe('nota');
    expect(form.querySelector('[data-aporte-remate]').textContent).toBe('Aportar $150.000');
  });

  it('sin compromiso viene con el aporte sugerido; sin nada, el botón queda apagado; el escritorio no cambia', () => {
    S.ahorro.compromisoMensual = 0;
    const d = div(renderFormAporte({ fecha: HOY, sugerencia: { monto: 300_000 }, papel: true }));
    expect(d.querySelector('#aporte-monto').value).toBe('300.000');
    expect(JSON.parse(d.querySelector('[data-pregunta-id="monto"]').dataset.atajos)).toEqual([{ t: 'Lo que falta', v: 3_150_600 }]);
    const vacio = div(renderFormAporte({ fecha: HOY, sugerencia: null, papel: true }));
    expect(vacio.querySelector('[data-pregunta-id="monto"]').hasAttribute('data-seguir-apagado')).toBe(true);
    expect(vacio.querySelector('[data-aporte-remate]').textContent).toBe('Aportar');
    const escritorio = div(renderFormAporte({ fecha: HOY, sugerencia: null }));
    expect(escritorio.querySelector('[data-papel-hoja]')).toBeNull();
    expect(escritorio.querySelector('button[type="submit"]').textContent).toBe('Guardar aporte');
  });
});

describe('vivaCompromiso() y renderFormCompromisoMensual({ papel }) (AHO.4e, ADR 216 D8)', () => {
  const HOY = '2026-12-03';
  const div = (html) => { const d = document.createElement('div'); d.innerHTML = html; return d; };
  const texto = (el) => el.textContent.replace(/\s+/g, ' ').trim();
  let antes;
  beforeEach(() => {
    antes = { ahorro: S.ahorro, compromisos: S.compromisos, ingresos: S.ingresos, config: S.config };
    S.config = {};
    S.ingresos = [{ id: 'i1', descripcion: 'Salario', monto: 4_000_000, frecuencia: 'Quincenal', activo: true }];
    S.compromisos = [{ id: 'f1', tipo: 'fijo', descripcion: 'Fijos', monto: 1_850_200, frecuencia: 'Mensual', activo: true }];
    S.ahorro = { fondoEmergencia: { activo: true, metaMeses: 3, montoActual: 2_400_000 }, aportes: [], compromisoMensual: 150_000 };
  });
  afterEach(() => { Object.assign(S, antes); });

  it('"Cada quincena apartas", lo que llevas y el camino a tus 3 meses', () => {
    const v = vivaCompromiso(300_000, 'Quincenal', HOY);
    expect(v.k).toBe('Cada quincena apartas');
    expect(div(v.cifra).querySelector('.tviva__big').textContent).toBe('$300.000');
    expect(div(v.cifra).querySelector('.tviva__sub').textContent).toBe('Esta quincena llevas $0');
    const c = div(v.camino);
    expect(c.querySelectorAll('.tviva-camino__p')).toHaveLength(11);
    expect(texto(c.querySelector('.tviva-camino__fin'))).toBe('3 meses');
    expect(texto(c.querySelector('.tviva-camino__plan'))).toBe('Llegas a tus 3 meses hacia finales de mayo de 2027 · en 11 quincenas');
    expect(c.querySelector('.tviva-camino__ruta').getAttribute('aria-label')).toBe('11 aportes de $300.000: llegas a tus 3 meses hacia finales de mayo de 2027');
  });

  it('cada mes: "Este mes llevas" y el camino en meses', () => {
    S.ahorro.aportes = [{ id: 'a1', monto: 80_000, fecha: HOY }];
    const v = vivaCompromiso(500_000, 'Mensual', HOY);
    expect(v.k).toBe('Cada mes apartas');
    expect(div(v.cifra).querySelector('.tviva__sub').textContent).toBe('Este mes llevas $80.000');
    expect(texto(div(v.camino).querySelector('.tviva-camino__plan'))).toBe('Llegas a tus 3 meses hacia mediados de julio de 2027 · en 7 meses');
  });

  it('en $0, sin gastos fijos o con el fondo completo, una línea lo dice', () => {
    expect(texto(div(vivaCompromiso(0, 'Quincenal', HOY).camino))).toBe('Sin compromiso: Finko no te recuerda apartar.');
    S.ahorro.fondoEmergencia.montoActual = 6_000_000;
    expect(texto(div(vivaCompromiso(100_000, 'Quincenal', HOY).camino))).toBe('Ya tienes tus 3 meses: con tu compromiso los mantienes.');
    S.compromisos = [];
    expect(texto(div(vivaCompromiso(100_000, 'Quincenal', HOY).camino))).toBe('Cuando anotes tus gastos fijos, Finko calcula cuándo llegas a tu meta.');
  });

  it('con el ojo cerrado, lo que llevas no dice cifras', () => {
    S.config = { ocultarSaldo: true };
    S.ahorro.aportes = [{ id: 'a1', monto: 80_000, fecha: HOY }];
    expect(vivaCompromiso(300_000, 'Quincenal', HOY).cifra).not.toContain('80.000');
  });

  it('las fichas: "Sugerido" en tu frecuencia y "Sin compromiso" si hay uno que quitar', () => {
    expect(atajosCompromiso({ monto: 263_000 }, 'Quincenal', 0)).toEqual([{ t: 'Sugerido', v: 131_500 }]);
    expect(atajosCompromiso({ monto: 263_000 }, 'Quincenal', 150_000)).toEqual([
      { t: 'Sugerido', v: 131_500 },
      { t: 'Sin compromiso', v: 0, cero: true },
    ]);
    expect(atajosCompromiso(null, 'Mensual', 0)).toEqual([]);
  });

  it('el formulario: una pregunta en tu frecuencia, con el compromiso de hoy y su ayuda', () => {
    const d = div(renderFormCompromisoMensual(150_000, { monto: 263_000, base: 'ingreso' }, 'Quincenal', { papel: true }));
    const form = d.querySelector('#form-compromiso');
    expect(form.dataset.preguntas).toBe('Tu compromiso');
    expect(form.dataset.papelViva).toBe('fondo');
    const monto = form.querySelector('[data-pregunta-id="monto"]');
    expect(monto.dataset.pregunta).toBe('¿Cuánto quieres apartar cada quincena?');
    expect(monto.dataset.ayuda).toBe('Finko te lo recuerda; el aporte lo anotas tú.');
    expect(monto.dataset.seguirGuarda).toBe('Guardar compromiso');
    expect(monto.hasAttribute('data-seguir-apagado')).toBe(false);
    expect(form.querySelector('#compromiso-monto').value).toBe('150.000');
    expect(form.querySelector('#compromiso-monto').required).toBe(false);
    expect(form.querySelector('.compromiso-afinar')).toBeNull();
    expect(form.querySelector('[data-compromiso-remate]').textContent).toBe('Guardar compromiso');
  });

  it('sin compromiso viene vacío y apagado; sin ingresos, "Afinar con tu ingreso" (no se guarda); el escritorio no cambia', () => {
    const d = div(renderFormCompromisoMensual(0, { monto: 300_000, base: 'sin-ingreso' }, 'Mensual', { papel: true }));
    const monto = d.querySelector('[data-pregunta-id="monto"]');
    expect(monto.dataset.pregunta).toBe('¿Cuánto quieres apartar cada mes?');
    expect(monto.hasAttribute('data-seguir-apagado')).toBe(true);
    expect(d.querySelector('#compromiso-monto').value).toBe('');
    expect(d.querySelector('#compromiso-monto').required).toBe(true);
    expect(d.querySelector('.compromiso-afinar').dataset.preguntasIr).toBe('ingreso');
    const ingreso = d.querySelector('[data-pregunta-id="ingreso"]');
    expect(ingreso.dataset.opcional).toBe('Tu ingreso');
    expect(ingreso.querySelector('#sugerencia-ingreso').hasAttribute('name')).toBe(false);
    const escritorio = div(renderFormCompromisoMensual(0, null, 'Quincenal'));
    expect(escritorio.querySelector('[data-papel-hoja]')).toBeNull();
    expect(escritorio.querySelector('.form-hint').textContent).toContain('Pon 0 para quitar el compromiso');
  });
});

describe('vivaFondo() y renderFormFondo({ papel }) (AHO.4d, ADR 216 D6)', () => {
  const HOY = '2026-12-03';
  const FIJOS = 1_850_200;
  const div = (html) => { const d = document.createElement('div'); d.innerHTML = html; return d; };
  const texto = (html) => div(html).textContent.replace(/\s+/g, ' ').trim();
  let antes;
  beforeEach(() => {
    antes = { ahorro: S.ahorro, compromisos: S.compromisos, config: S.config, cuentas: S.cuentas };
    S.config = {};
    S.cuentas = [];
    S.compromisos = [{ id: 'f1', tipo: 'fijo', descripcion: 'Fijos', monto: FIJOS, frecuencia: 'Mensual', activo: true }];
    S.ahorro = { fondoEmergencia: { activo: false, metaMeses: 3, montoActual: 0 }, aportes: [], compromisoMensual: 0 };
  });
  afterEach(() => { Object.assign(S, antes); });

  it('la fase sale de la pregunta; lo demás es la tarjeta completa', () => {
    expect(faseVivaFondo('meses')).toBe('meses');
    expect(faseVivaFondo('monto')).toBe('cifra');
    expect(faseVivaFondo('resumen')).toBe('lista');
    expect(faseVivaFondo(undefined)).toBe('lista');
    expect(textoCoberturaFondo(2_400_000 / FIJOS, 3)).toBe('Te cubre 1 mes y 9 días de 3 meses');
    expect(textoCoberturaFondo(0, 1)).toBe('Te cubre 0 días de 1 mes');
  });

  it('los meses: "3 meses" con su objetivo, los bloques vacíos y lo que suman tus gastos fijos', () => {
    const v = vivaFondo({ fase: 'meses', metaMeses: 3, monto: 0, fijos: FIJOS }, HOY);
    expect(v.k).toBe('Tu fondo de emergencia');
    expect(texto(v.meses)).toBe('3 meses');
    expect(v.mesesSub).toBe('de gastos fijos · $5.550.600');
    expect(texto(v.lineas)).toBe('Tus gastos fijos suman $1.850.200 al mes.');
    const b = div(v.bloques).querySelector('.tviva-bloques');
    expect(b.querySelectorAll('.tviva-bloques__b')).toHaveLength(3);
    expect(b.getAttribute('aria-label')).toBe('Te cubre 0 días de 3 meses');
  });

  it('lo que tienes: "Ya tienes", te cubre y hasta qué día; en cero, la meta', () => {
    const v = vivaFondo({ fase: 'cifra', metaMeses: 3, monto: 2_400_000, fijos: FIJOS }, HOY);
    expect(v.k).toBe('Ya tienes');
    expect(div(v.cifra).querySelector('.tviva__big').textContent).toBe('$2.400.000');
    const l = div(v.lineas).querySelectorAll('.tviva__linea');
    expect(l[0].querySelector('b').textContent).toBe('Te cubre 1 mes y 9 días de 3 meses');
    expect(l[1].textContent).toBe('Cubres tus gastos fijos hasta el 11 de enero.');
    expect(div(v.bloques).querySelector('.tviva-bloques__a').getAttribute('style')).toBe('width:100%');
    const cero = vivaFondo({ fase: 'cifra', metaMeses: 6, monto: 0, fijos: FIJOS }, HOY);
    expect(texto(cero.lineas)).toBe('Empiezas en cero: tu meta es cubrir 6 meses.');
    expect(div(cero.cifra).querySelector('.tviva__sub').textContent).toBe('Si aún no tienes nada, deja $0');
  });

  it('completa: "Te cubre" con sus dos datos, que se tocan', () => {
    const v = vivaFondo({ fase: 'lista', metaMeses: 3, monto: 2_400_000, fijos: FIJOS }, HOY);
    expect(v.k).toBe('Te cubre');
    expect(div(v.cubre).querySelector('.tviva__big').textContent).toBe('1 mes y 9 días');
    expect(div(v.cubre).querySelector('.tviva__sub').textContent).toBe('de 3 meses · tienes $2.400.000 de $5.550.600');
    const chips = [...div(v.chips).querySelectorAll('.tviva__chip')];
    expect(chips.map(c => c.textContent)).toEqual(['3 meses', 'Tienes $2.400.000']);
    expect(chips.map(c => c.dataset.preguntasIr)).toEqual(['meses', 'monto']);
    expect(v.lineas).toBe('');
  });

  it('al ajustar: "Al empezar" y los aportes aparte, que no cambian aquí', () => {
    const v = vivaFondo({ fase: 'lista', metaMeses: 3, monto: 1_800_000, aportes: 900_000, fijos: FIJOS, editando: true }, HOY);
    expect(div(v.cubre).querySelector('.tviva__big').textContent).toBe('1 mes y 14 días');
    expect([...div(v.chips).querySelectorAll('.tviva__chip')].map(c => c.textContent)).toEqual(['3 meses', 'Al empezar $1.800.000']);
    expect(texto(v.lineas)).toBe('Más tus aportes: $900.000. Se cuentan aparte y no cambian aquí.');
    expect(vivaFondo({ fase: 'cifra', metaMeses: 3, monto: 1_800_000, aportes: 900_000, fijos: FIJOS, editando: true }, HOY).k).toBe('Al empezar tenías');
  });

  it('sin gastos fijos no hay objetivo en pesos: lo dice', () => {
    const meses = vivaFondo({ fase: 'meses', metaMeses: 3, monto: 0, fijos: 0 }, HOY);
    expect(meses.mesesSub).toBe('de gastos fijos');
    expect(texto(meses.lineas)).toBe('Cuando anotes tus gastos fijos, Finko calcula cuánto es.');
    const lista = vivaFondo({ fase: 'lista', metaMeses: 3, monto: 500_000, fijos: 0 }, HOY);
    expect(lista.k).toBe('Tu fondo de emergencia');
    expect(div(lista.cubre).querySelector('.tviva__big').textContent).toBe('3 meses');
    expect(div(lista.cubre).querySelector('.tviva__sub').textContent).toBe('de gastos fijos · tienes $500.000');
    expect(texto(lista.lineas)).toBe('Cuando anotes tus gastos fijos, Finko calcula cuánto te cubre.');
    expect(div(lista.bloques).querySelector('.tviva-bloques').getAttribute('aria-label')).toBe('Tu meta: 3 meses de gastos fijos');
  });

  it('con el ojo cerrado no dice lo que ya existe; la cifra que se escribe, sí', () => {
    S.config = { ocultarSaldo: true };
    const lista = vivaFondo({ fase: 'lista', metaMeses: 3, monto: 1_800_000, aportes: 900_000, fijos: FIJOS, editando: true }, HOY);
    for (const parte of [lista.cubre, lista.chips, lista.lineas]) {
      expect(parte).not.toContain('1.800.000');
      expect(parte).not.toContain('900.000');
      expect(parte).not.toContain('5.550.600');
    }
    expect(vivaFondo({ fase: 'meses', metaMeses: 3, monto: 0, fijos: FIJOS }, HOY).mesesSub).not.toContain('5.550.600');
    expect(vivaFondo({ fase: 'cifra', metaMeses: 3, monto: 1_800_000, fijos: FIJOS }, HOY).cifra).toContain('$1.800.000');
  });

  it('el formulario de activar: doce meses con el 3 puesto, los puntos en el 3 y el 6, y "Nada todavía"', () => {
    S.cuentas = [{ id: 'c1', nombre: 'Nequi', banco: 'Nequi', tipo: 'Ahorros', saldo: 0, activa: true }];
    const d = div(renderFormFondo({ editando: false, metaMeses: 3, montoActual: 0, gastosFijosMensuales: FIJOS, papel: true }));
    const form = d.querySelector('#form-fondo');
    expect(form.dataset.papelViva).toBe('fondo');
    expect(form.dataset.preguntas).toBe('Activar tu fondo');
    expect(form.dataset.preguntasInicio).toBe('');
    const b = [...form.querySelectorAll('[data-fondo-meses]')];
    expect(b.map(x => x.textContent)).toEqual(['1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12']);
    expect(b.filter(x => x.getAttribute('aria-pressed') === 'true').map(x => x.dataset.fondoMeses)).toEqual(['3']);
    expect(b.filter(x => x.querySelector('.fondo-meses__punto')).map(x => x.dataset.fondoMeses)).toEqual(['3', '6']);
    expect(form.querySelector('.fondo-meses__por').textContent).toBe('3 si tus ingresos son estables · 6 si varían');
    const monto = form.querySelector('[data-pregunta-id="monto"]');
    expect(JSON.parse(monto.dataset.atajos)).toEqual([{ t: 'Nada todavía', v: 0, cero: true }]);
    expect(form.querySelector('#fondo-monto-actual').value).toBe('');
    expect(form.querySelector('#fondo-monto-resumen').textContent).toBe('');
    expect(form.querySelector('button[type="submit"]').textContent).toBe('Activar fondo');
    expect(form.querySelector('[data-papel-mas="Dónde lo guardas"]')).not.toBeNull();
    expect(form.querySelector('.fondo-viva__quitar')).toBeNull();
  });

  it('el de ajustar abre completo, con lo que tenías y "Desactivar fondo" debajo del botón', () => {
    const d = div(renderFormFondo({ editando: true, metaMeses: 6, montoActual: 1_800_000, gastosFijosMensuales: FIJOS, papel: true }));
    const form = d.querySelector('#form-fondo');
    expect(form.dataset.preguntas).toBe('Ajustar tu fondo');
    expect(form.dataset.preguntasInicio).toBe('resumen');
    expect(form.querySelector('[aria-pressed="true"][data-fondo-meses]').dataset.fondoMeses).toBe('6');
    expect(form.querySelector('#fondo-meses-resumen').textContent).toBe('6 meses');
    expect(form.querySelector('#fondo-monto-actual').value).toBe('1.800.000');
    expect(form.querySelector('#fondo-monto-resumen').textContent).toBe('$1.800.000');
    expect(form.querySelector('button[type="submit"]').textContent).toBe('Guardar cambios');
    const quitar = form.querySelector('.fondo-viva__quitar');
    expect(quitar.hasAttribute('data-tras-pie')).toBe(true);
    expect(quitar.querySelector('[data-action="ahorro-desactivar"]').textContent).toBe('Desactivar fondo');
    expect(quitar.querySelector('.fondo-viva__quitar-s').textContent).toBe('Tus datos se guardan por si lo activas otra vez.');
  });
});
