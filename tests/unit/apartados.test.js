import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import {
  apartadosActivos,
  estaListoParaReiniciar,
  usarApartado,
  calcularProgreso,
  diasHastaFecha,
  calcularAporteSugerido,
  planDeReferencia,
  etiquetaPeriodo,
  etiquetaPeriodoMeses,
  avanzarMeses,
  reiniciarCiclo,
  alternarRecurrencia,
  frecuenciaPrincipalIngresos,
  apartadosProximos,
  agruparApartadosPorUrgencia,
  validarApartado,
  validarAbonoApartado,
  normalizarApartado,
  DIAS_PROXIMO,
  FRECUENCIAS_APORTE,
  PLANTILLAS_APARTADO,
  PLANTILLAS_APARTADO_FRECUENTES,
  PERIODOS_RECURRENCIA,
  PERIODO_RECURRENCIA_DEFAULT,
  ICONO_APARTADO_DEFAULT,
} from '../../modules/dominio/apartados/logic.js';
import {
  renderFormAporteApartado, renderFormApartado, renderListaApartados,
  renderNudgeApartadosProximos, miles, desdeMiles, SUGERENCIA_INICIAL, renderUsarReserva,
} from '../../modules/dominio/apartados/view.js';
import { S } from '../../modules/core/state.js';
import {
  htmlDetalleApartado, cuandoReserva, ritmoReserva, vivaNuevaReserva, cadaFrecuencia, fechaCortaReserva,
  tituloAporteReserva, vivaAporteReserva, avisoAporteReserva, vivaUsarReserva,
} from '../../modules/dominio/apartados/detalle.js';
import { fechaLegible } from '../../modules/infra/utils.js';

// ── FIXTURES ─────────────────────────────────────────────────────

const apartadoBase = (overrides = {}) => ({
  id:               'a1',
  nombre:           'SOAT',
  icono:            '🚗',
  montoObjetivo:    360_000,
  montoActual:      0,
  fechaObjetivo:    null,
  frecuenciaAporte: 'Quincenal',
  completado:       false,
  ...overrides,
});

const datosFormValidos = {
  nombre:           'Productos personales',
  montoObjetivo:    '360000',
  fechaObjetivo:    '',
  frecuenciaAporte: 'Quincenal',
  icono:            '🧴',
};

// ── apartadosActivos() ───────────────────────────────────────────

describe('apartadosActivos()', () => {
  it('devuelve todos cuando ninguno está completado', () => {
    const lista = [apartadoBase(), apartadoBase({ id: 'a2' })];
    expect(apartadosActivos(lista)).toHaveLength(2);
  });

  it('uno completo sigue hasta que se usa, se repita o no (ADR 295 D1)', () => {
    const lista = [apartadoBase(), apartadoBase({ id: 'a2', completado: true }), apartadoBase({ id: 'a3', completado: true, usadaEl: '2026-12-20' })];
    expect(apartadosActivos(lista).map(a => a.id)).toEqual(['a1', 'a2']);
  });

  it('mantiene visibles los completados recurrentes (esperan reinicio)', () => {
    const lista = [
      apartadoBase({ id: 'a2', completado: true, recurrente: true, periodoMeses: 12 }),
    ];
    expect(apartadosActivos(lista)).toHaveLength(1);
    expect(apartadosActivos(lista)[0].id).toBe('a2');
  });

  it('es defensivo ante null/undefined', () => {
    expect(apartadosActivos(null)).toEqual([]);
    expect(apartadosActivos(undefined)).toEqual([]);
  });
});

// ── estaListoParaReiniciar() ─────────────────────────────────────

describe('estaListoParaReiniciar()', () => {
  it('true cuando es recurrente y alcanzó el objetivo', () => {
    const a = apartadoBase({ recurrente: true, periodoMeses: 12, montoActual: 360_000, montoObjetivo: 360_000 });
    expect(estaListoParaReiniciar(a)).toBe(true);
  });

  it('false si es recurrente pero aún no llega al objetivo', () => {
    const a = apartadoBase({ recurrente: true, periodoMeses: 12, montoActual: 100_000, montoObjetivo: 360_000 });
    expect(estaListoParaReiniciar(a)).toBe(false);
  });

  it('el que no se repite también espera que lo uses; ya usado, no (ADR 295 D1)', () => {
    const a = apartadoBase({ recurrente: false, montoActual: 360_000, montoObjetivo: 360_000 });
    expect(estaListoParaReiniciar(a)).toBe(true);
    expect(estaListoParaReiniciar({ ...a, usadaEl: '2026-12-20' })).toBe(false);
  });
});

// ── usarApartado() ───────────────────────────────────────────────

describe('usarApartado() (ADR 295 D1)', () => {
  const lleno = { montoActual: 400_000, montoObjetivo: 360_000, completado: true };

  it('el que no se repite se cierra ese día, con todo lo que tenía', () => {
    const a = apartadoBase(lleno);
    const { despues, liberado } = usarApartado(a, '2026-12-22');
    expect(liberado).toBe(400_000);
    expect(despues).toEqual({ ...a, usadaEl: '2026-12-22' });
    expect(apartadosActivos([despues])).toEqual([]);
  });

  it('el que se repite empieza otro ciclo y conserva lo que sobró', () => {
    const { despues, liberado } = usarApartado(apartadoBase({ ...lleno, recurrente: true, periodoMeses: 12, fechaObjetivo: '2026-12-20' }), '2026-12-22');
    expect(despues.usadaEl).toBeUndefined();
    expect(liberado + despues.montoActual).toBe(400_000);
    expect(despues.completado).toBe(false);
  });
});

// ── calcularProgreso() ───────────────────────────────────────────

describe('calcularProgreso()', () => {
  it('calcula porcentaje y faltante', () => {
    const r = calcularProgreso(apartadoBase({ montoActual: 90_000, montoObjetivo: 360_000 }));
    expect(r.porcentaje).toBe(25);
    expect(r.faltante).toBe(270_000);
    expect(r.completado).toBe(false);
  });

  it('marca completado al 100% o más', () => {
    const r = calcularProgreso(apartadoBase({ montoActual: 360_000, montoObjetivo: 360_000 }));
    expect(r.porcentaje).toBe(100);
    expect(r.faltante).toBe(0);
    expect(r.completado).toBe(true);
  });

  it('topa el porcentaje en 100 aunque sobre dinero', () => {
    const r = calcularProgreso(apartadoBase({ montoActual: 500_000, montoObjetivo: 360_000 }));
    expect(r.porcentaje).toBe(100);
    expect(r.faltante).toBe(0);
  });

  it('objetivo 0 o inválido devuelve progreso neutro', () => {
    expect(calcularProgreso(apartadoBase({ montoObjetivo: 0 }))).toEqual({
      porcentaje: 0, faltante: 0, completado: false,
    });
  });
});

// ── diasHastaFecha() ─────────────────────────────────────────────

describe('diasHastaFecha()', () => {
  it('cuenta los días entre hoy y la fecha objetivo', () => {
    expect(diasHastaFecha('2026-06-20', '2026-06-10')).toBe(10);
  });

  it('devuelve 0 el mismo día', () => {
    expect(diasHastaFecha('2026-06-10', '2026-06-10')).toBe(0);
  });

  it('devuelve negativo si la fecha ya pasó', () => {
    expect(diasHastaFecha('2026-06-05', '2026-06-10')).toBe(-5);
  });

  it('cruza meses correctamente', () => {
    expect(diasHastaFecha('2026-12-10', '2026-06-10')).toBe(183);
  });

  it('devuelve null sin fecha objetivo o con formato inválido', () => {
    expect(diasHastaFecha(null, '2026-06-10')).toBeNull();
    expect(diasHastaFecha('20/06/2026', '2026-06-10')).toBeNull();
    expect(diasHastaFecha('2026-06-20', 'no-fecha')).toBeNull();
  });
});

// ── calcularAporteSugerido() ─────────────────────────────────────

describe('calcularAporteSugerido()', () => {
  it('escenario del usuario: $360.000 en 6 meses, quincenal -> $30.000 por quincena', () => {
    // 2026-06-10 a 2026-12-10 = 183 días. /15 = 12.2 -> 13 quincenas.
    // ceil(360000/13) = 27693... el usuario da 12 quincenas exactas como ejemplo;
    // verificamos coherencia: aporte * numPeriodos >= faltante y numPeriodos correcto.
    const r = calcularAporteSugerido(
      apartadoBase({ montoObjetivo: 360_000, montoActual: 0, fechaObjetivo: '2026-12-10', frecuenciaAporte: 'Quincenal' }),
      '2026-06-10',
    );
    expect(r).not.toBeNull();
    expect(r.frecuencia).toBe('Quincenal');
    expect(r.etiquetaPeriodo).toBe('por quincena');
    expect(r.numPeriodos).toBe(13); // ceil(183/15)
    expect(r.aportePorPeriodo).toBe(Math.ceil(360_000 / 13));
    // El aporte acumulado cubre el faltante.
    expect(r.aportePorPeriodo * r.numPeriodos).toBeGreaterThanOrEqual(360_000);
  });

  it('descuenta lo ya aportado del faltante', () => {
    const r = calcularAporteSugerido(
      apartadoBase({ montoObjetivo: 360_000, montoActual: 180_000, fechaObjetivo: '2026-12-10', frecuenciaAporte: 'Mensual' }),
      '2026-06-10',
    );
    // faltante 180.000, 183 días / 30 = 6.1 -> 7 meses. ceil(180000/7).
    expect(r.numPeriodos).toBe(7);
    expect(r.aportePorPeriodo).toBe(Math.ceil(180_000 / 7));
  });

  it('frecuencia mensual produce la etiqueta "al mes"', () => {
    const r = calcularAporteSugerido(
      apartadoBase({ fechaObjetivo: '2026-12-10', frecuenciaAporte: 'Mensual' }),
      '2026-06-10',
    );
    expect(r.etiquetaPeriodo).toBe('al mes');
  });

  it('devuelve null si ya está completo', () => {
    const r = calcularAporteSugerido(
      apartadoBase({ montoActual: 360_000, fechaObjetivo: '2026-12-10' }),
      '2026-06-10',
    );
    expect(r).toBeNull();
  });

  it('devuelve null sin fecha objetivo (no hay plazo)', () => {
    expect(calcularAporteSugerido(apartadoBase({ fechaObjetivo: null }), '2026-06-10')).toBeNull();
  });

  it('devuelve null si la fecha ya pasó', () => {
    const r = calcularAporteSugerido(
      apartadoBase({ fechaObjetivo: '2026-06-01' }),
      '2026-06-10',
    );
    expect(r).toBeNull();
  });

  it('garantiza al menos 1 periodo cuando la fecha es muy cercana', () => {
    const r = calcularAporteSugerido(
      apartadoBase({ montoObjetivo: 100_000, fechaObjetivo: '2026-06-11', frecuenciaAporte: 'Mensual' }),
      '2026-06-10',
    );
    expect(r.numPeriodos).toBe(1);
    expect(r.aportePorPeriodo).toBe(100_000);
  });

  it('frecuencia desconocida cae a mensual', () => {
    const r = calcularAporteSugerido(
      apartadoBase({ fechaObjetivo: '2026-12-10', frecuenciaAporte: 'Bimestral' }),
      '2026-06-10',
    );
    expect(r.frecuencia).toBe('Mensual');
  });
});

// ── etiquetaPeriodo() ────────────────────────────────────────────

describe('etiquetaPeriodo()', () => {
  it('mapea cada frecuencia a su etiqueta', () => {
    expect(etiquetaPeriodo('Diario')).toBe('por día');
    expect(etiquetaPeriodo('Semanal')).toBe('por semana');
    expect(etiquetaPeriodo('Quincenal')).toBe('por quincena');
    expect(etiquetaPeriodo('Mensual')).toBe('al mes');
  });

  it('valor desconocido cae a "al mes"', () => {
    expect(etiquetaPeriodo('Anual')).toBe('al mes');
  });
});

// ── validarApartado() ────────────────────────────────────────────

describe('validarApartado()', () => {
  it('datos válidos no producen errores', () => {
    expect(validarApartado(datosFormValidos)).toEqual([]);
  });

  it('válido sin fecha ni frecuencia (ambas opcionales)', () => {
    expect(validarApartado({ nombre: 'Regalos', montoObjetivo: '200000' })).toEqual([]);
  });

  it('reporta nombre vacío', () => {
    const errs = validarApartado({ ...datosFormValidos, nombre: '  ' });
    expect(errs.some(e => /nombre/i.test(e))).toBe(true);
  });

  it('reporta monto objetivo <= 0', () => {
    expect(validarApartado({ ...datosFormValidos, montoObjetivo: '0' }).length).toBeGreaterThan(0);
    expect(validarApartado({ ...datosFormValidos, montoObjetivo: 'abc' }).length).toBeGreaterThan(0);
  });

  it('reporta fecha con formato inválido', () => {
    const errs = validarApartado({ ...datosFormValidos, fechaObjetivo: '10-12-2026' });
    expect(errs.some(e => /para cuándo/i.test(e))).toBe(true);
  });

  it('reporta frecuencia inválida', () => {
    const errs = validarApartado({ ...datosFormValidos, frecuenciaAporte: 'Trimestral' });
    expect(errs.some(e => /cada cuánto/i.test(e))).toBe(true);
  });

  it('recurrente sin periodo válido reporta error', () => {
    const errs = validarApartado({ ...datosFormValidos, recurrente: 'on', periodoMeses: '0' });
    expect(errs.some(e => /repite/i.test(e))).toBe(true);
  });

  it('recurrente con periodo válido no produce error', () => {
    expect(validarApartado({ ...datosFormValidos, recurrente: 'on', periodoMeses: '12' })).toEqual([]);
  });

  it('no exige periodo si no es recurrente', () => {
    expect(validarApartado({ ...datosFormValidos, recurrente: '', periodoMeses: '' })).toEqual([]);
  });
});

// ── avanzarMeses() ───────────────────────────────────────────────

describe('avanzarMeses()', () => {
  it('suma meses dentro del mismo año', () => {
    expect(avanzarMeses('2026-06-10', 3)).toBe('2026-09-10');
  });

  it('cruza el cambio de año', () => {
    expect(avanzarMeses('2026-12-10', 12)).toBe('2027-12-10');
  });

  it('recorta al último día del mes cuando el día no existe', () => {
    // 31 de enero + 1 mes → 28 de febrero (2026 no es bisiesto).
    expect(avanzarMeses('2026-01-31', 1)).toBe('2026-02-28');
    // En año bisiesto, 29 de febrero.
    expect(avanzarMeses('2028-01-31', 1)).toBe('2028-02-29');
  });

  it('devuelve null ante entradas inválidas', () => {
    expect(avanzarMeses('no-fecha', 3)).toBeNull();
    expect(avanzarMeses('2026-06-10', 0)).toBeNull();
    expect(avanzarMeses('2026-06-10', -1)).toBeNull();
    expect(avanzarMeses('2026-06-10', 1.5)).toBeNull();
  });
});

// ── reiniciarCiclo() ─────────────────────────────────────────────

describe('reiniciarCiclo()', () => {
  it('avanza la fecha un periodo y vacía el monto (recurrente)', () => {
    const a = apartadoBase({
      recurrente: true, periodoMeses: 12,
      montoActual: 360_000, montoObjetivo: 360_000,
      fechaObjetivo: '2026-12-10', completado: true,
    });
    const r = reiniciarCiclo(a, '2026-12-10');
    expect(r.fechaObjetivo).toBe('2027-12-10');
    expect(r.montoActual).toBe(0);
    expect(r.completado).toBe(false);
  });

  it('conserva el excedente sobre el objetivo', () => {
    const a = apartadoBase({
      recurrente: true, periodoMeses: 12,
      montoActual: 400_000, montoObjetivo: 360_000,
      fechaObjetivo: '2026-12-10', completado: true,
    });
    const r = reiniciarCiclo(a, '2026-12-10');
    expect(r.montoActual).toBe(40_000); // 400.000 - 360.000
  });

  it('avanza más de un periodo si la fecha sigue en el pasado', () => {
    const a = apartadoBase({
      recurrente: true, periodoMeses: 12,
      montoActual: 360_000, montoObjetivo: 360_000,
      fechaObjetivo: '2024-03-01', completado: true,
    });
    // Hoy 2026-06: 2024 + 12 = 2025 (pasado), +12 = 2026-03 (pasado), +12 = 2027-03 (futuro).
    const r = reiniciarCiclo(a, '2026-06-10');
    expect(diasHastaFecha(r.fechaObjetivo, '2026-06-10')).toBeGreaterThan(0);
    expect(r.fechaObjetivo).toBe('2027-03-01');
  });

  it('usa hoy como base si no tiene fecha objetivo', () => {
    const a = apartadoBase({
      recurrente: true, periodoMeses: 6,
      montoActual: 360_000, montoObjetivo: 360_000,
      fechaObjetivo: null, completado: true,
    });
    const r = reiniciarCiclo(a, '2026-06-10');
    expect(r.fechaObjetivo).toBe('2026-12-10');
  });

  it('no es recurrente: devuelve el apartado intacto', () => {
    const a = apartadoBase({ recurrente: false, montoActual: 360_000, completado: true });
    expect(reiniciarCiclo(a, '2026-06-10')).toBe(a);
  });
});

// ── alternarRecurrencia() (AP.5) ──────────────────────────────────

describe('alternarRecurrencia()', () => {
  it('activa un apartado nunca recurrente con el periodo default (anual)', () => {
    const a = apartadoBase({ recurrente: false, periodoMeses: null });
    expect(alternarRecurrencia(a)).toEqual({ recurrente: true, periodoMeses: PERIODO_RECURRENCIA_DEFAULT });
  });

  it('activa conservando un periodo que ya tenía guardado', () => {
    const a = apartadoBase({ recurrente: false, periodoMeses: 3 });
    expect(alternarRecurrencia(a)).toEqual({ recurrente: true, periodoMeses: 3 });
  });

  it('desactiva conservando el periodo guardado, por si se reactiva después', () => {
    const a = apartadoBase({ recurrente: true, periodoMeses: 6 });
    expect(alternarRecurrencia(a)).toEqual({ recurrente: false, periodoMeses: 6 });
  });

  it('es simétrica: aplicarla dos veces vuelve al estado original', () => {
    const a = apartadoBase({ recurrente: false, periodoMeses: null });
    const activado = alternarRecurrencia(a);
    const desactivado = alternarRecurrencia({ ...a, ...activado });
    expect(desactivado).toEqual({ recurrente: false, periodoMeses: PERIODO_RECURRENCIA_DEFAULT });
  });
});

// ── etiquetaPeriodoMeses() ───────────────────────────────────────

describe('etiquetaPeriodoMeses()', () => {
  it('mapea los periodos comunes', () => {
    expect(etiquetaPeriodoMeses(1)).toBe('cada mes');
    expect(etiquetaPeriodoMeses(12)).toBe('cada año');
    expect(etiquetaPeriodoMeses(3)).toBe('cada 3 meses');
    expect(etiquetaPeriodoMeses(6)).toBe('cada 6 meses');
  });
});

// ── validarAbonoApartado() ───────────────────────────────────────

describe('validarAbonoApartado()', () => {
  it('acepta monto positivo', () => {
    expect(validarAbonoApartado(50_000)).toEqual([]);
  });

  it('rechaza 0, negativos y no numéricos', () => {
    expect(validarAbonoApartado(0).length).toBeGreaterThan(0);
    expect(validarAbonoApartado(-1).length).toBeGreaterThan(0);
    expect(validarAbonoApartado('x').length).toBeGreaterThan(0);
  });
});

// ── normalizarApartado() ─────────────────────────────────────────

describe('normalizarApartado()', () => {
  it('produce el shape esperado con valores limpios', () => {
    const r = normalizarApartado(datosFormValidos);
    expect(r).toEqual({
      nombre:           'Productos personales',
      icono:            '🧴',
      montoObjetivo:    360_000,
      montoActual:      0,
      fechaObjetivo:    null,
      frecuenciaAporte: 'Quincenal',
      recurrente:       false,
      periodoMeses:     null,
      nota:             '',
      guardadoEn:       null,
      completado:       false,
    });
  });

  it('sin recurrencia: recurrente false y periodoMeses null', () => {
    const r = normalizarApartado(datosFormValidos);
    expect(r.recurrente).toBe(false);
    expect(r.periodoMeses).toBeNull();
  });

  it('checkbox marcado ("on") activa recurrencia con su periodo', () => {
    const r = normalizarApartado({ ...datosFormValidos, recurrente: 'on', periodoMeses: '12' });
    expect(r.recurrente).toBe(true);
    expect(r.periodoMeses).toBe(12);
  });

  it('recurrente sin periodo válido cae al default (anual)', () => {
    const r = normalizarApartado({ ...datosFormValidos, recurrente: 'on', periodoMeses: '' });
    expect(r.periodoMeses).toBe(PERIODO_RECURRENCIA_DEFAULT);
  });

  it('icono vacío cae al default', () => {
    const r = normalizarApartado({ ...datosFormValidos, icono: '' });
    expect(r.icono).toBe(ICONO_APARTADO_DEFAULT);
  });

  it('fecha vacía queda null; fecha presente se preserva', () => {
    expect(normalizarApartado({ ...datosFormValidos, fechaObjetivo: '' }).fechaObjetivo).toBeNull();
    expect(normalizarApartado({ ...datosFormValidos, fechaObjetivo: '2026-12-10' }).fechaObjetivo).toBe('2026-12-10');
  });

  it('frecuencia inválida o ausente cae a Mensual', () => {
    expect(normalizarApartado({ ...datosFormValidos, frecuenciaAporte: 'Anual' }).frecuenciaAporte).toBe('Mensual');
    expect(normalizarApartado({ nombre: 'X', montoObjetivo: '100000' }).frecuenciaAporte).toBe('Mensual');
  });

  it('montoActual siempre arranca en 0 y completado en false', () => {
    const r = normalizarApartado(datosFormValidos);
    expect(r.montoActual).toBe(0);
    expect(r.completado).toBe(false);
  });
});

// ── normalizarApartado(datos, apartadoExistente) - EDIT.1 ─────────

describe('normalizarApartado() - modo edición (EDIT.1)', () => {
  it('sin apartadoExistente, se comporta igual que antes: montoActual 0, completado false', () => {
    const r = normalizarApartado(datosFormValidos);
    expect(r.montoActual).toBe(0);
    expect(r.completado).toBe(false);
  });

  it('con apartadoExistente, conserva montoActual tal cual (no lo resetea a 0)', () => {
    const existente = apartadoBase({ montoActual: 200_000 });
    const r = normalizarApartado(datosFormValidos, existente);
    expect(r.montoActual).toBe(200_000);
  });

  it('recalcula completado al bajar el objetivo por debajo de lo ya aportado', () => {
    const existente = apartadoBase({ montoActual: 400_000, montoObjetivo: 500_000, completado: false });
    const r = normalizarApartado({ ...datosFormValidos, montoObjetivo: '300000' }, existente);
    expect(r.montoActual).toBe(400_000);
    expect(r.completado).toBe(true);
  });

  it('recalcula completado al subir el objetivo por encima de lo ya aportado', () => {
    const existente = apartadoBase({ montoActual: 360_000, montoObjetivo: 360_000, completado: true });
    const r = normalizarApartado({ ...datosFormValidos, montoObjetivo: '1000000' }, existente);
    expect(r.montoActual).toBe(360_000);
    expect(r.completado).toBe(false);
  });

  it('conserva recurrente/periodoMeses del existente, ignorando el form (no trae esos campos)', () => {
    const existente = apartadoBase({ recurrente: true, periodoMeses: 12 });
    const r = normalizarApartado(datosFormValidos, existente);
    expect(r.recurrente).toBe(true);
    expect(r.periodoMeses).toBe(12);
  });

  it('un existente no recurrente conserva recurrente false aunque el form no lo envíe', () => {
    const existente = apartadoBase({ recurrente: false, periodoMeses: null });
    const r = normalizarApartado(datosFormValidos, existente);
    expect(r.recurrente).toBe(false);
    expect(r.periodoMeses).toBeNull();
  });

  it('actualiza nombre, objetivo, fecha, frecuencia y nota normalmente', () => {
    const existente = apartadoBase({ montoActual: 100_000 });
    const r = normalizarApartado(
      { ...datosFormValidos, nombre: 'SOAT renombrado', fechaObjetivo: '2027-03-01', nota: 'Sura' },
      existente,
    );
    expect(r.nombre).toBe('SOAT renombrado');
    expect(r.fechaObjetivo).toBe('2027-03-01');
    expect(r.nota).toBe('Sura');
    expect(r.montoActual).toBe(100_000);
  });

  it('apartadoExistente sin montoActual (defensivo) trata el histórico como 0', () => {
    const existente = { id: 'a9', nombre: 'X', montoObjetivo: 100 };
    const r = normalizarApartado(datosFormValidos, existente);
    expect(r.montoActual).toBe(0);
  });
});

// ── frecuenciaPrincipalIngresos() ────────────────────────────────

describe('frecuenciaPrincipalIngresos()', () => {
  const ingreso = (frecuencia, activo = true) => ({ id: 'i1', descripcion: 'Nómina', monto: 1_000_000, frecuencia, activo, fechaCreacion: '2026-01-01' });

  it('sin ingresos devuelve Mensual', () => {
    expect(frecuenciaPrincipalIngresos([])).toBe('Mensual');
    expect(frecuenciaPrincipalIngresos(null)).toBe('Mensual');
  });

  it('un ingreso Quincenal → devuelve Quincenal', () => {
    expect(frecuenciaPrincipalIngresos([ingreso('Quincenal')])).toBe('Quincenal');
  });

  it('la frecuencia más común gana', () => {
    const lista = [ingreso('Quincenal'), ingreso('Quincenal'), ingreso('Mensual')];
    expect(frecuenciaPrincipalIngresos(lista)).toBe('Quincenal');
  });

  it('frecuencias no soportadas (Trimestral, Anual) se mapean a Mensual', () => {
    expect(frecuenciaPrincipalIngresos([ingreso('Trimestral')])).toBe('Mensual');
    expect(frecuenciaPrincipalIngresos([ingreso('Anual')])).toBe('Mensual');
  });

  it('los ingresos inactivos no cuentan', () => {
    const lista = [ingreso('Quincenal', false), ingreso('Mensual', true)];
    expect(frecuenciaPrincipalIngresos(lista)).toBe('Mensual');
  });

  it('en empate numérico prefiere la frecuencia más granular', () => {
    // Quincenal (índice 2) vs Mensual (índice 3): gana Quincenal.
    const lista = [ingreso('Quincenal'), ingreso('Mensual')];
    expect(frecuenciaPrincipalIngresos(lista)).toBe('Quincenal');
  });
});

// ── apartadosProximos() ──────────────────────────────────────────

describe('apartadosProximos()', () => {
  const hoy = '2026-06-10';
  const apt = (overrides) => apartadoBase({ fechaObjetivo: '2026-07-10', completado: false, ...overrides });

  it('devuelve apartados dentro del umbral por defecto (DIAS_PROXIMO)', () => {
    const lista = [apt({ id: 'a1', fechaObjetivo: '2026-07-01' })];
    expect(apartadosProximos(lista, hoy)).toHaveLength(1);
  });

  // T7 (A3, regla R25): un solo umbral para toda la sección. Antes el aviso
  // entraba a 60 días y el badge de la fila solo a 30, así que un apartado a
  // 45 días se contaba en el resumen y su fila no mostraba ninguna señal.
  it('el umbral por defecto es DIAS_PROXIMO, el mismo que usa el badge de la fila', () => {
    expect(DIAS_PROXIMO).toBe(30);
    const dentro = [apt({ id: 'a1', fechaObjetivo: '2026-07-10' })];  // 30 días
    const fuera  = [apt({ id: 'a1', fechaObjetivo: '2026-07-25' })];  // 45 días
    expect(apartadosProximos(dentro, hoy)).toHaveLength(1);
    expect(apartadosProximos(fuera, hoy)).toHaveLength(0);
  });

  it('excluye apartados más allá del umbral', () => {
    const lista = [apt({ id: 'a1', fechaObjetivo: '2026-12-31' })];
    expect(apartadosProximos(lista, hoy)).toHaveLength(0);
  });

  it('excluye apartados completados', () => {
    const lista = [apt({ id: 'a1', completado: true, fechaObjetivo: '2026-06-15' })];
    expect(apartadosProximos(lista, hoy)).toHaveLength(0);
  });

  it('excluye apartados sin fecha objetivo', () => {
    const lista = [apt({ id: 'a1', fechaObjetivo: null })];
    expect(apartadosProximos(lista, hoy)).toHaveLength(0);
  });

  it('ordena de más urgente a menos urgente', () => {
    const lista = [
      apt({ id: 'a2', fechaObjetivo: '2026-07-05' }),
      apt({ id: 'a1', fechaObjetivo: '2026-06-15' }),
    ];
    const r = apartadosProximos(lista, hoy);
    expect(r[0].id).toBe('a1');
    expect(r[1].id).toBe('a2');
  });

  it('respeta umbral personalizado', () => {
    const lista = [
      apt({ id: 'a1', fechaObjetivo: '2026-06-20' }),
      apt({ id: 'a2', fechaObjetivo: '2026-07-01' }),
    ];
    // Con umbral 15 días solo entra el que vence en 10.
    const r = apartadosProximos(lista, hoy, 15);
    expect(r).toHaveLength(1);
    expect(r[0].id).toBe('a1');
  });

  it('devuelve array vacío si no hay apartados próximos', () => {
    expect(apartadosProximos([], hoy)).toEqual([]);
    expect(apartadosProximos(null, hoy)).toEqual([]);
  });
});


// ── agruparApartadosPorUrgencia() (ficha 10, hallazgos V1 y V3) ───
//
// La lista salia en orden de creacion mientras la doc del aviso de proximidad
// declaraba lo contrario: "con la lista ordenada por urgencia, el primero es
// el que apura". El ordenador ya existia en este mismo archivo.

describe('agruparApartadosPorUrgencia()', () => {
  const hoy = '2026-06-10';
  const apt = (overrides) => apartadoBase({ montoObjetivo: 100_000, ...overrides });

  it('reparte en los cuatro grupos que la lista pinta', () => {
    const lista = [
      apt({ id: 'sin',      fechaObjetivo: null }),
      apt({ id: 'adelante', fechaObjetivo: '2026-09-22' }),
      apt({ id: 'lista',    fechaObjetivo: '2026-08-15', montoActual: 100_000, completado: true, recurrente: true }),
      apt({ id: 'proxima',  fechaObjetivo: '2026-06-30' }),
    ];
    const g = agruparApartadosPorUrgencia(lista, hoy);
    expect(g.listas.map(a => a.id)).toEqual(['lista']);
    expect(g.proximas.map(a => a.id)).toEqual(['proxima']);
    expect(g.adelante.map(a => a.id)).toEqual(['adelante']);
    expect(g.sinFecha.map(a => a.id)).toEqual(['sin']);
  });

  it('las que vencen pronto salen de mas urgente a menos', () => {
    const lista = [
      apt({ id: 'b', fechaObjetivo: '2026-06-30' }),
      apt({ id: 'a', fechaObjetivo: '2026-06-12' }),
      apt({ id: 'c', fechaObjetivo: '2026-08-05' }),
    ];
    const g = agruparApartadosPorUrgencia(lista, hoy);
    expect(g.proximas.map(a => a.id)).toEqual(['a', 'b']);
    expect(g.adelante.map(a => a.id)).toEqual(['c']);
  });

  // Lo que ya se cobro es al menos tan urgente como lo que se cobra manana:
  // no se le da un grupo propio y el orden ascendente lo deja arriba.
  it('una reserva ya vencida entra en las proximas, y de primera', () => {
    const lista = [
      apt({ id: 'pronto',  fechaObjetivo: '2026-06-20' }),
      apt({ id: 'vencida', fechaObjetivo: '2026-05-30' }),
    ];
    expect(agruparApartadosPorUrgencia(lista, hoy).proximas.map(a => a.id))
      .toEqual(['vencida', 'pronto']);
  });

  it('el umbral es DIAS_PROXIMO, el mismo que cuenta el aviso', () => {
    const lista = [
      apt({ id: 'dentro', fechaObjetivo: '2026-07-10' }),  // 30 dias
      apt({ id: 'fuera',  fechaObjetivo: '2026-07-11' }),  // 31 dias
    ];
    const g = agruparApartadosPorUrgencia(lista, hoy);
    expect(g.proximas.map(a => a.id)).toEqual(['dentro']);
    expect(g.adelante.map(a => a.id)).toEqual(['fuera']);
  });

  it('respeta un umbral personalizado', () => {
    const lista = [apt({ id: 'a', fechaObjetivo: '2026-06-20' })];
    expect(agruparApartadosPorUrgencia(lista, hoy, 5).proximas).toEqual([]);
    expect(agruparApartadosPorUrgencia(lista, hoy, 15).proximas.map(a => a.id)).toEqual(['a']);
  });

  it('deja fuera lo que apartadosActivos() no lista', () => {
    const lista = [
      apt({ id: 'usada', fechaObjetivo: '2026-06-20', montoActual: 100_000, completado: true, usadaEl: '2026-06-01' }),
      apt({ id: 'viva',          fechaObjetivo: '2026-06-25' }),
    ];
    const g = agruparApartadosPorUrgencia(lista, hoy);
    const todos = [...g.listas, ...g.proximas, ...g.adelante, ...g.sinFecha].map(a => a.id);
    expect(todos).toEqual(['viva']);
  });

  it('una fecha ilegible cuenta como sin fecha', () => {
    const lista = [apt({ id: 'a', fechaObjetivo: '20/06/2026' })];
    const g = agruparApartadosPorUrgencia(lista, hoy);
    expect(g.sinFecha.map(a => a.id)).toEqual(['a']);
    expect(g.proximas).toEqual([]);
  });

  it('sin lista devuelve los cuatro grupos vacios', () => {
    expect(agruparApartadosPorUrgencia(undefined, hoy))
      .toEqual({ listas: [], proximas: [], adelante: [], sinFecha: [] });
  });
});

// ── catálogos exportados ─────────────────────────────────────────

describe('catálogos', () => {
  it('FRECUENCIAS_APORTE tiene las 4 frecuencias de aporte', () => {
    expect(FRECUENCIAS_APORTE).toEqual(['Diario', 'Semanal', 'Quincenal', 'Mensual']);
  });

  it('PLANTILLAS_APARTADO trae nombre e icono y no incluye fondo de emergencia', () => {
    expect(PLANTILLAS_APARTADO.length).toBeGreaterThan(0);
    for (const p of PLANTILLAS_APARTADO) {
      expect(typeof p.nombre).toBe('string');
      expect(typeof p.icono).toBe('string');
    }
    expect(PLANTILLAS_APARTADO.some(p => /emergencia/i.test(p.nombre))).toBe(false);
  });

  it('PLANTILLAS_APARTADO trae 20 plantillas sin nombres duplicados (AP.2 + TX.2 + CAT.1b)', () => {
    expect(PLANTILLAS_APARTADO).toHaveLength(22);
    const nombres = PLANTILLAS_APARTADO.map(p => p.nombre);
    expect(new Set(nombres).size).toBe(nombres.length);
  });

  it('incluye las plantillas nuevas de AP.2 (gastos previsibles que faltaban)', () => {
    const nombres = PLANTILLAS_APARTADO.map(p => p.nombre);
    expect(nombres).toEqual(expect.arrayContaining([
      'Revisión técnico-mecánica',
      'Impuesto predial',
      'Renovación de documentos',
      'Alimento para mascotas',
      'Arena para gatos',
    ]));
  });

  it('CAT.1b (taxonomía Apartados↔Metas, 2026-07-13): Vacaciones sale, ya vive en Metas', () => {
    const nombres = PLANTILLAS_APARTADO.map(p => p.nombre);
    expect(nombres).not.toContain('Vacaciones');
  });

  it('CAT.1b: "Matrícula o semestre" se divide, el semestre universitario es Meta', () => {
    const nombres = PLANTILLAS_APARTADO.map(p => p.nombre);
    expect(nombres).not.toContain('Matrícula o semestre');
    expect(nombres).toContain('Matrícula escolar');
  });

  it('CAT.1b: "Útiles escolares" se amplía a "Útiles y uniformes"', () => {
    const nombres = PLANTILLAS_APARTADO.map(p => p.nombre);
    expect(nombres).not.toContain('Útiles escolares');
    expect(nombres).toContain('Útiles y uniformes');
  });

  it('CAT.1b: entran Veterinario, Mantenimiento del hogar, Seguro del hogar y Reparaciones inesperadas', () => {
    const nombres = PLANTILLAS_APARTADO.map(p => p.nombre);
    expect(nombres).toEqual(expect.arrayContaining([
      'Veterinario',
      'Mantenimiento del hogar',
      'Seguro del hogar',
      'Reparaciones inesperadas',
    ]));
  });

  it('PERIODOS_RECURRENCIA incluye el anual (SOAT) con meses y etiqueta', () => {
    expect(PERIODOS_RECURRENCIA.some(p => p.meses === 12)).toBe(true);
    for (const p of PERIODOS_RECURRENCIA) {
      expect(Number.isInteger(p.meses)).toBe(true);
      expect(typeof p.etiqueta).toBe('string');
    }
  });
});

// ── renderFormAporteApartado() - selector de cuenta compartido ────

describe('renderFormAporteApartado() - selector de cuenta', () => {
  const cuenta = (id, nombre, saldo = 500_000) => ({
    id, nombre, saldo, banco: 'Nequi', tipo: 'Ahorros', activa: true,
  });

  it('sin cuentas activas no muestra selector (el aporte vale como seguimiento)', () => {
    S.cuentas = [];
    const html = renderFormAporteApartado(apartadoBase());
    expect(html).toContain('form-aporte-apartado');
    expect(html).not.toContain('name="cuentaId"');
  });

  it('con una cuenta: una sola tarjeta del selector compartido, pre-seleccionada', () => {
    S.cuentas = [cuenta('c1', 'Nequi principal', 1_000_000)];
    const html = renderFormAporteApartado(apartadoBase());
    expect(html).toContain('cuenta-sel__lista');
    expect(html).toContain('type="radio"');
    expect(html).toContain('name="cuentaId"');
    expect(html).toContain('value="c1"');
    expect(html).toContain('checked');
  });

  it('con varias cuentas: el selector de tarjetas lista todas y preselecciona la de mayor saldo', () => {
    S.cuentas = [cuenta('c1', 'Bancolombia', 600_000), cuenta('c2', 'Nequi', 400_000)];
    const html = renderFormAporteApartado(apartadoBase());
    expect(html).toContain('cuenta-sel__lista');
    expect(html).toContain('value="c1"');
    expect(html).toContain('value="c2"');
    // c1 (mayor saldo) viene checked.
    expect(html).toMatch(/value="c1"[^>]*checked|checked[^>]*value="c1"/);
  });

  it('ya no usa el <select> de texto plano anterior', () => {
    S.cuentas = [cuenta('c1', 'Bancolombia', 600_000), cuenta('c2', 'Nequi', 400_000)];
    const html = renderFormAporteApartado(apartadoBase());
    expect(html).not.toContain('id="aporte-apartado-cuenta"');
  });
});

// ── renderFormAporteApartado() - monto prellenado (AP.5a) ─────────

describe('renderFormAporteApartado() - monto prellenado con el aporte sugerido', () => {
  it('sin sugerencia (apartado sin fecha objetivo, el default de apartadoBase) el campo queda vacío, como antes', () => {
    const html = renderFormAporteApartado(apartadoBase());
    expect(html).not.toMatch(/id="aporte-apartado-monto"[^>]*value=/);
    expect(html).not.toContain('Es lo que te toca aportar');
  });

  it('con sugerencia > 0 prellena el value del campo, editable (no readonly/disabled)', () => {
    const sugerencia = { aportePorPeriodo: 60_000, numPeriodos: 6, frecuencia: 'Quincenal', etiquetaPeriodo: 'por quincena', dias: 90 };
    const html = renderFormAporteApartado(apartadoBase(), sugerencia);
    // T9 (A6/R16): el prellenado viaja ya formateado, igual que lo verá el usuario.
    expect(html).toMatch(/id="aporte-apartado-monto"[^>]*value="60\.000"/);
    expect(html).not.toContain('readonly');
    expect(html).not.toContain('disabled');
  });

  it('muestra el hint de prellenado con la etiqueta del período, no un texto genérico', () => {
    const sugerencia = { aportePorPeriodo: 60_000, numPeriodos: 6, frecuencia: 'Quincenal', etiquetaPeriodo: 'por quincena', dias: 90 };
    const html = renderFormAporteApartado(apartadoBase(), sugerencia);
    expect(html).toContain('Es lo que te toca aportar por quincena para llegar a tiempo');
    expect(html).toContain('Puedes cambiarlo');
  });

  it('sugerencia con monto 0 (ya cubierto) no prellena ni muestra el hint', () => {
    const sugerencia = { aportePorPeriodo: 0, numPeriodos: 0, frecuencia: 'Quincenal', etiquetaPeriodo: 'por quincena', dias: 0 };
    const html = renderFormAporteApartado(apartadoBase(), sugerencia);
    expect(html).not.toMatch(/id="aporte-apartado-monto"[^>]*value=/);
    expect(html).not.toContain('Es lo que te toca aportar');
  });

  it('sugerencia null (mismo default que sin argumento) no rompe', () => {
    const html = renderFormAporteApartado(apartadoBase(), null);
    expect(html).toContain('form-aporte-apartado');
    expect(html).not.toMatch(/id="aporte-apartado-monto"[^>]*value=/);
  });
});

// ── renderFormApartado() - selector de ícono (CAT.2c) ─────────────

describe('renderFormApartado() - selector de ícono compacto (CAT.2c)', () => {
  it('usa el selector compartido en vez del input de texto libre anterior', () => {
    const html = renderFormApartado();
    expect(html).toContain('data-icono-picker="apartado-icono"');
    expect(html).toContain('icono-picker__recuadro');
    expect(html).not.toContain('placeholder="📦"');
    expect(html).not.toContain('maxlength="4"');
  });

  it('el picker nace sin etiqueta propia (uso compacto junto al nombre)', () => {
    const html = renderFormApartado();
    const inicio = html.indexOf('data-icono-picker="apartado-icono"');
    const bloque = html.slice(inicio, inicio + 400);
    expect(bloque).not.toContain('class="label"');
  });

  it('el input oculto conserva el name="icono" para el FormData', () => {
    const html = renderFormApartado();
    expect(html).toContain('name="icono"');
  });
});

// ── renderListaApartados() - ícono con dos formatos (CAT.2c) ──────

describe('renderListaApartados() - ícono con dos formatos (CAT.2c)', () => {
  beforeEach(() => {
    document.body.innerHTML = '<div id="lista-apartados"></div>';
  });

  // DIS.15: el anillo se retiró con la fila, así que la identidad pasó al
  // glifo de la cabecera, junto al nombre.
  it('un apartado con emoji crudo (plantilla o dato viejo) lo muestra tal cual', () => {
    S.apartados = [apartadoBase({ icono: '🚗' })];
    renderListaApartados();
    expect(document.querySelector('.apartado-card__glifo').textContent).toContain('🚗');
  });

  it('un apartado con id de sprite (elegido con el picker) renderiza el glifo, no texto crudo', () => {
    S.apartados = [apartadoBase({ icono: 'c-carro' })];
    renderListaApartados();
    const slot = document.querySelector('.apartado-card__glifo');
    expect(slot.innerHTML).toContain('#c-carro');
    expect(slot.textContent).not.toContain('c-carro');
  });

  it('sin icono, cae al default (emoji de caja) sin romper', () => {
    S.apartados = [{ ...apartadoBase(), icono: undefined }];
    renderListaApartados();
    expect(document.querySelector('.apartado-card__glifo').textContent).toContain(ICONO_APARTADO_DEFAULT);
  });
});

// ════════════════════════════════════════════════════════════════
// DIS.5 - auditoría de diseño de Apartados (hallazgos A1 a A13)
// ════════════════════════════════════════════════════════════════

// ── T9 (A6, regla R16): montos con separador de miles ─────────────

describe('miles() y desdeMiles() - captura de montos (T9)', () => {
  it('agrupa de a tres desde la derecha', () => {
    expect(miles('980000')).toBe('980.000');
    expect(miles(220_000)).toBe('220.000');
    expect(miles('1750905')).toBe('1.750.905');
  });

  it('ignora lo que no sea dígito y los ceros a la izquierda', () => {
    expect(miles('98o.0x00')).toBe('98.000');
    expect(miles('000980000')).toBe('980.000');
  });

  it('sin dígitos devuelve cadena vacía', () => {
    expect(miles('')).toBe('');
    expect(miles(null)).toBe('');
    expect(miles(undefined)).toBe('');
  });

  it('desdeMiles es la inversa y distingue vacío de cero', () => {
    expect(desdeMiles('980.000')).toBe(980_000);
    expect(desdeMiles('0')).toBe(0);
    expect(desdeMiles('')).toBeNull();
    expect(desdeMiles(null)).toBeNull();
  });
});

// ── T4 (A8): plantillas frecuentes a la vista, el resto plegado ───

describe('renderFormApartado() - plantillas plegadas (T4)', () => {
  it('PLANTILLAS_APARTADO_FRECUENTES son 6 y todas existen en el catálogo', () => {
    expect(PLANTILLAS_APARTADO_FRECUENTES).toHaveLength(6);
    const nombres = PLANTILLAS_APARTADO.map(p => p.nombre);
    for (const n of PLANTILLAS_APARTADO_FRECUENTES) expect(nombres).toContain(n);
  });

  it('el catálogo completo sigue disponible: 6 arriba y las otras 16 dentro del details', () => {
    const html = renderFormApartado();
    const chips = html.match(/data-action="apartado-plantilla"/g) ?? [];
    expect(chips).toHaveLength(PLANTILLAS_APARTADO.length);
    expect(html).toContain('Ver las otras ' + (PLANTILLAS_APARTADO.length - 6) + ' plantillas');
  });

  it('el bloque visible usa el lenguaje de chips compartido y va antes del details', () => {
    const html = renderFormApartado();
    expect(html).toContain('aria-label="Plantillas de reserva"');
    expect(html.indexOf('aria-label="Plantillas de reserva"')).toBeLessThan(html.indexOf('Ver las otras'));
  });
});

// ── T9 (A6): los dos campos de monto dejan type="number" ──────────

describe('formularios de Apartados - monto con separador (T9)', () => {
  it('el objetivo es text + inputmode numeric + data-miles, sin "(COP)" en el label', () => {
    const html = renderFormApartado();
    expect(html).toMatch(/id="apartado-objetivo"[^>]*type="text"/);
    expect(html).toMatch(/id="apartado-objetivo"[\s\S]{0,200}?data-miles/);
    expect(html).toContain('¿Cuánto necesitas reunir?</label>');
    expect(html).not.toMatch(/id="apartado-objetivo"[^>]*type="number"/);
  });

  it('el aporte es text + inputmode numeric + data-miles', () => {
    const html = renderFormAporteApartado(apartadoBase());
    expect(html).toMatch(/id="aporte-apartado-monto"[^>]*type="text"/);
    expect(html).toMatch(/id="aporte-apartado-monto"[\s\S]{0,200}?data-miles/);
    expect(html).not.toMatch(/id="aporte-apartado-monto"[^>]*type="number"/);
  });
});

// ── AP.5: lenguaje v2 en el form de creación + toggle fuera del registro ──

describe('renderFormApartado() - lenguaje v2 (AP.5)', () => {
  it('el monto objetivo vive dentro de .monto-hero', () => {
    const html = renderFormApartado();
    // FORM.2g: el bloque lleva además los atributos de su pregunta (ADR 142 D5).
    expect(html).toContain('<div class="monto-hero"');
    const i = html.indexOf('<div class="monto-hero"');
    const j = html.indexOf('</div>', html.indexOf('id="apartado-objetivo"'));
    expect(html.slice(i, j)).toContain('id="apartado-objetivo"');
  });

  // ADR 133 D7: el visto del tablero (i-check) en vez del círculo.
  it('el footer es modal__footer--principal con su visto', () => {
    const html = renderFormApartado();
    expect(html).toContain('modal__footer modal__footer--principal');
    expect(html).toMatch(/#i-check"[\s\S]{0,40}Crear reserva/);
  });

  it('ya no trae el checkbox ni el select de recurrencia (AP.5): sale del registro inicial', () => {
    const html = renderFormApartado();
    expect(html).not.toContain('apartado-recurrente');
    expect(html).not.toContain('apartado-periodo-group');
    expect(html).not.toContain('Este gasto se repite');
  });
});

// ── renderFormApartado(apartado) - modo edición (EDIT.1) ──────────

describe('renderFormApartado() - modo edición (EDIT.1)', () => {
  it('sin apartado, arranca en modo creación: botón "Crear reserva", campos vacíos', () => {
    const html = renderFormApartado();
    expect(html).toMatch(/#i-check"[\s\S]{0,40}Crear reserva/);
    expect(html).not.toContain('Actualizar reserva');
    expect(html).toMatch(/id="apartado-nombre"[^>]*value=""/);
  });

  it('con un apartado, prellena nombre, objetivo (con separador de miles), fecha y nota', () => {
    const apartado = apartadoBase({
      nombre: 'SOAT', montoObjetivo: 980_000, fechaObjetivo: '2026-12-01', nota: 'Poliza Sura',
    });
    const html = renderFormApartado(apartado);
    expect(html).toMatch(/id="apartado-nombre"[^>]*value="SOAT"/);
    expect(html).toMatch(/id="apartado-objetivo"[^>]*value="980\.000"/);
    expect(html).toMatch(/id="apartado-fecha"[^>]*value="2026-12-01"/);
    expect(html).toMatch(/id="apartado-nota"[^>]*value="Poliza Sura"/);
  });

  it('con un apartado, el botón dice "Actualizar reserva"', () => {
    const html = renderFormApartado(apartadoBase());
    expect(html).toMatch(/#i-check"[\s\S]{0,40}Actualizar reserva/);
    expect(html).not.toContain('>Crear reserva<');
  });

  it('marca la frecuencia del apartado como seleccionada, ignorando frecuenciaPreferida', () => {
    const html = renderFormApartado(apartadoBase({ frecuenciaAporte: 'Semanal' }), 'Mensual');
    // ADR 133 D7: la frecuencia son cuatro botones (radios), no una lista.
    expect(html).toMatch(/name="frecuenciaAporte" value="Semanal" checked/);
  });

  it('oculta las plantillas rápidas al editar (ya no hace falta elegir de cero)', () => {
    const html = renderFormApartado(apartadoBase());
    expect(html).not.toContain('data-action="apartado-plantilla"');
  });

  it('sin apartado, sigue ofreciendo las plantillas rápidas', () => {
    const html = renderFormApartado();
    expect(html).toContain('data-action="apartado-plantilla"');
  });

  it('con un ícono de sprite válido (del catálogo), lo prellena en el picker', () => {
    const html = renderFormApartado(apartadoBase({ icono: 'c-auto' }));
    expect(html).toContain('value="c-auto"');
  });

  it('con un emoji (plantilla curada, no id de sprite), el picker NO intenta usarlo como valor', () => {
    const html = renderFormApartado(apartadoBase({ icono: '🚗' }));
    expect(html).toContain('id="apartado-icono" value=""');
  });
});

describe('_renderApartadoCard() (vía renderListaApartados) - botón Editar (EDIT.1)', () => {
  beforeEach(() => {
    document.body.innerHTML = '<div id="lista-apartados"></div>';
  });

  it('cada apartado trae un botón "editar-apartado" con su id', () => {
    S.apartados = [apartadoBase({ id: 'a1', nombre: 'SOAT' })];
    renderListaApartados();
    const btn = document.querySelector('.apartado-card__secundaria[data-action="editar-apartado"]');
    expect(btn).not.toBeNull();
    expect(btn.dataset.id).toBe('a1');
    expect(btn.getAttribute('aria-label')).toBe('Editar reserva SOAT');
  });
});

describe('_renderApartadoCard() (vía renderListaApartados) - toggle de recurrencia (AP.5)', () => {
  beforeEach(() => {
    document.body.innerHTML = '<div id="lista-apartados"></div>';
  });

  it('ofrece "Hacer recurrente" en un apartado no recurrente', () => {
    S.apartados = [apartadoBase({ recurrente: false })];
    renderListaApartados();
    const btn = document.querySelector('[data-action="toggle-recurrente-apartado"]');
    expect(btn.getAttribute('aria-pressed')).toBe('false');
    expect(btn.textContent).toBe('Hacer recurrente');
  });

  it('ofrece "Recurrente" (activo) en un apartado ya recurrente', () => {
    S.apartados = [apartadoBase({ recurrente: true, periodoMeses: 12 })];
    renderListaApartados();
    const btn = document.querySelector('[data-action="toggle-recurrente-apartado"]');
    expect(btn.getAttribute('aria-pressed')).toBe('true');
    expect(btn.textContent).toBe('Recurrente');
  });
});

// ── T10 (A12): el contexto del aporte se dice una vez ─────────────

describe('renderFormAporteApartado() - contexto del progreso (T10)', () => {
  it('una sola línea con lo reunido, lo que falta y la fecha', () => {
    const html = renderFormAporteApartado(apartadoBase({
      montoActual: 320_000, montoObjetivo: 980_000, fechaObjetivo: '2026-09-08',
    }));
    // ADR 133 D4: lo reunido con su barra, y debajo lo que falta y la fecha.
    expect(html).toContain('Llevas <strong>$320.000</strong> de $980.000');
    expect(html).toContain('Te faltan $660.000 para el');
    expect(html).toContain('detalle-reserva__barra');
  });

  it('deja de atenuar el contexto y no repite el porcentaje entre paréntesis', () => {
    const html = renderFormAporteApartado(apartadoBase({ montoActual: 320_000, montoObjetivo: 980_000 }));
    expect(html).not.toContain('form-hint form-hint--muted');
    expect(html).not.toContain('Progreso de');
    expect(html).not.toContain('(33%)');
  });

  it('sin fecha objetivo dice el faltante sin inventar plazo', () => {
    const html = renderFormAporteApartado(apartadoBase({ montoActual: 320_000, montoObjetivo: 980_000, fechaObjetivo: null }));
    expect(html).toContain('Te faltan $660.000</p>');
    expect(html).not.toContain('para el ');
  });

  it('cubierto por completo no muestra faltante', () => {
    const html = renderFormAporteApartado(apartadoBase({ montoActual: 980_000, montoObjetivo: 980_000 }));
    expect(html).not.toContain('Te faltan');
  });
});

// ── T2, T5, T6: anatomía de la tarjeta (DIS.5, revisada en DIS.15) ─

// ── renderListaApartados() - el comparador encima de la lista (DIS.19) ──

describe('renderListaApartados() - comparador de conjunto', () => {
  beforeEach(() => {
    document.body.innerHTML = '<div id="lista-apartados"></div>';
    S.apartados = [];
  });

  const conFecha = (over = {}) => apartadoBase({
    fechaObjetivo:    '2026-12-31',
    fechaCreacion:    '2026-01-01T00:00:00.000Z',
    frecuenciaAporte: 'Mensual',
    ...over,
  });

  it('con un solo apartado no se dibuja: su tarjeta ya dice todo', () => {
    S.apartados = [conFecha()];
    renderListaApartados();
    expect(document.querySelector('.apartados-comparador')).toBeNull();
    expect(document.querySelectorAll('.apartado-card')).toHaveLength(1);
  });

  it('desde dos apartados aparece, y va antes de las tarjetas', () => {
    S.apartados = [conFecha({ id: 'a1' }), conFecha({ id: 'a2', nombre: 'Impuestos' })];
    renderListaApartados();
    const cmp = document.querySelector('.apartados-comparador');
    expect(cmp).not.toBeNull();
    // 4 = DOCUMENT_POSITION_FOLLOWING: la tarjeta viene despues del comparador.
    expect(cmp.compareDocumentPosition(document.querySelector('.apartado-card'))).toBe(4);
  });

  it('una columna por apartado, en el orden de la lista', () => {
    S.apartados = [
      conFecha({ id: 'a1', nombre: 'SOAT' }),
      conFecha({ id: 'a2', nombre: 'Impuestos' }),
      conFecha({ id: 'a3', nombre: 'Matrícula' }),
    ];
    renderListaApartados();
    const nombres = [...document.querySelectorAll('.apartados-comparador .cmp__lb')].map(n => n.textContent);
    expect(nombres).toEqual(['SOAT', 'Impuestos', 'Matrícula']);
  });

  it('la altura de la columna es el porcentaje reunido de su propio objetivo', () => {
    S.apartados = [
      conFecha({ id: 'a1', montoObjetivo: 400_000, montoActual: 100_000 }),
      conFecha({ id: 'a2', montoObjetivo: 4_000_000, montoActual: 3_000_000 }),
    ];
    renderListaApartados();
    const alturas = [...document.querySelectorAll('.apartados-comparador .cmp__fill')]
      .map(f => f.style.height);
    // Se comparan por que tan cerca estan de lo suyo, no por su tamano.
    expect(alturas).toEqual(['25%', '75%']);
  });

  it('el apartado ya reunido se pinta terminado y lleva su marca al 100%', () => {
    S.apartados = [
      conFecha({ id: 'a1', montoObjetivo: 400_000, montoActual: 400_000 }),
      conFecha({ id: 'a2', montoObjetivo: 400_000, montoActual: 10_000 }),
    ];
    renderListaApartados();
    const primera = document.querySelector('.apartados-comparador .cmp__col');
    expect(primera.querySelector('.cmp__fill').classList.contains('cmp__fill--listo')).toBe(true);
    expect(primera.querySelector('.cmp__plan').style.bottom).toBe('100%');
    expect(primera.querySelector('.cmp__dias').textContent).toBe('listo');
  });

  it('un apartado sin fecha no recibe marca de plan ni finge un plazo', () => {
    S.apartados = [conFecha({ id: 'a1' }), apartadoBase({ id: 'a2', fechaObjetivo: null })];
    renderListaApartados();
    const cols = [...document.querySelectorAll('.apartados-comparador .cmp__col')];
    expect(cols[1].querySelector('.cmp__plan')).toBeNull();
    expect(cols[1].querySelector('.cmp__dias').textContent).toBe('sin fecha');
  });

  it('el gráfico no es la fuente: va aria-hidden y el pie lo dice en palabras', () => {
    S.apartados = [conFecha({ id: 'a1' }), conFecha({ id: 'a2' })];
    renderListaApartados();
    expect(document.querySelector('.apartados-comparador .cmp__cols').getAttribute('aria-hidden')).toBe('true');
    const hints = document.querySelectorAll('.apartados-comparador .cmp__hint');
    expect(hints[hints.length - 1].textContent).toContain('línea punteada');
  });

  it('las columnas no son botones: tocar una no tendría a dónde llevar', () => {
    S.apartados = [conFecha({ id: 'a1' }), conFecha({ id: 'a2' })];
    renderListaApartados();
    expect(document.querySelectorAll('.apartados-comparador button')).toHaveLength(0);
  });

  it('el estado vacío no dibuja comparador', () => {
    S.apartados = [];
    renderListaApartados();
    expect(document.querySelector('.apartados-comparador')).toBeNull();
  });
});

describe('renderListaApartados() - anatomía de la tarjeta', () => {
  beforeEach(() => {
    document.body.innerHTML = '<div id="lista-apartados"></div>';
    S.apartados = [];
  });

  it('el porcentaje rotula la carrera del dinero, no el centro de un anillo', () => {
    S.apartados = [apartadoBase({ montoActual: 90_000, montoObjetivo: 360_000 })];
    renderListaApartados();
    const head = document.querySelector('.apartado-card__carrera-head');
    expect(head.textContent).toContain('Dinero reunido');
    expect(head.textContent).toContain('25%');
    expect(document.querySelector('.progress-ring')).toBeNull();
  });

  it('la tarjeta no repite el progreso: sin renglón "Falta" suelto (T5)', () => {
    S.apartados = [apartadoBase({ montoActual: 90_000, montoObjetivo: 360_000 })];
    renderListaApartados();
    expect(document.body.textContent).not.toContain('Falta:');
  });

  it('el plan de aportes vive entre los datos del pie, no en un aviso propio', () => {
    S.apartados = [apartadoBase({ montoActual: 90_000, montoObjetivo: 360_000, fechaObjetivo: '2099-12-10' })];
    renderListaApartados();
    const datos = [...document.querySelectorAll('.apartado-card__dato')].map(p => p.textContent).join(' | ');
    expect(datos).toMatch(/\d+ aportes? de /);
    expect(document.querySelector('.apartado__sugerencia')).toBeNull();
  });

  it('ninguna región viva en el contenido de la lista (T6, regla R24)', () => {
    S.apartados = [
      apartadoBase({ id: 'a1', montoObjetivo: 360_000, fechaObjetivo: '2099-12-10' }),
      apartadoBase({ id: 'a2', montoActual: 360_000, montoObjetivo: 360_000, recurrente: true, periodoMeses: 12 }),
    ];
    renderListaApartados();
    expect(document.querySelectorAll('[role="status"]')).toHaveLength(0);
    // Ficha 10 (V2): la reserva reunida baja de tarjeta a fila, y la fila
    // tampoco declara region viva.
    expect(document.querySelector('.apartado-fila')).not.toBeNull();
  });
});

// ── T7 (A3, regla R25): un umbral y un aviso que suma ─────────────

describe('renderNudgeApartadosProximos() - resumen en vez de eco (T7)', () => {
  beforeEach(() => {
    document.body.innerHTML = '<div id="apartados-nudge-proximos"></div>';
    S.apartados = [];
  });

  /** Fecha ISO a N días de hoy, para no depender del día en que corra el test. */
  const enDias = (n) => {
    const d = new Date();
    d.setDate(d.getDate() + n);
    return d.toISOString().slice(0, 10);
  };

  it('suma cuántos vencen y cuánto falta reunir entre todos', () => {
    S.apartados = [
      apartadoBase({ id: 'a1', montoActual: 120_000, montoObjetivo: 300_000, fechaObjetivo: enDias(6) }),
      apartadoBase({ id: 'a2', montoActual: 180_000, montoObjetivo: 420_000, fechaObjetivo: enDias(19) }),
      apartadoBase({ id: 'a3', montoActual: 320_000, montoObjetivo: 980_000, fechaObjetivo: enDias(29) }),
    ];
    renderNudgeApartadosProximos();
    const txt = document.getElementById('apartados-nudge-proximos').textContent;
    expect(txt).toContain('3 reservas vencen en los próximos ' + DIAS_PROXIMO + ' días');
    expect(txt).toContain('$1.080.000');
    expect(txt).toContain('entre los 3');
  });

  it('con uno solo lo dice en singular y sin "entre los"', () => {
    S.apartados = [apartadoBase({ montoActual: 120_000, montoObjetivo: 300_000, fechaObjetivo: enDias(6) })];
    renderNudgeApartadosProximos();
    const txt = document.getElementById('apartados-nudge-proximos').textContent;
    expect(txt).toContain('1 reserva vence en los próximos ' + DIAS_PROXIMO + ' días');
    expect(txt).toContain('$180.000');
    expect(txt).not.toContain('entre los');
  });

  it('deja de repetir el nombre, la fecha y el aporte de la primera fila (regla R27)', () => {
    S.apartados = [apartadoBase({ nombre: 'Regalos', montoActual: 120_000, montoObjetivo: 300_000, fechaObjetivo: enDias(6) })];
    renderNudgeApartadosProximos();
    const txt = document.getElementById('apartados-nudge-proximos').textContent;
    expect(txt).not.toContain('Regalos');
    expect(txt).not.toContain('Aparta');
  });

  it('no es región viva: se repinta en cada render (T6)', () => {
    S.apartados = [apartadoBase({ montoObjetivo: 300_000, fechaObjetivo: enDias(6) })];
    renderNudgeApartadosProximos();
    expect(document.querySelector('#apartados-nudge-proximos [role="status"]')).toBeNull();
  });

  it('sin apartados dentro del umbral no pinta nada', () => {
    S.apartados = [apartadoBase({ montoObjetivo: 300_000, fechaObjetivo: enDias(45) })];
    renderNudgeApartadosProximos();
    expect(document.getElementById('apartados-nudge-proximos').innerHTML).toBe('');
  });
});

// ── T11 y T12 (A9, A10): el estado vacío ──────────────────────────

describe('renderListaApartados() - estado vacío (T11, T12)', () => {
  beforeEach(() => {
    document.body.innerHTML = '<div id="lista-apartados"></div>';
    S.apartados = [];
  });

  it('dice que el dinero se aparta con el primer aporte (A9)', () => {
    renderListaApartados();
    expect(document.body.textContent).toContain('El dinero se aparta cuando registras el primer aporte.');
  });

  it('el CTA del vacío baja a secundario: el primario ya está en el encabezado (regla R1)', () => {
    renderListaApartados();
    const cta = document.querySelector('[data-action="nuevo-apartado"]');
    expect(cta.classList.contains('btn-secondary')).toBe(true);
    expect(cta.classList.contains('btn-primary')).toBe(false);
  });

  // ADR 133 D4: la desambiguación sale de la tarjeta y va al pie.
  it('de cinco bloques de texto a tres, con la desambiguación conservada al pie', () => {
    renderListaApartados();
    expect(document.querySelectorAll('.reservas-vacio__pie')).toHaveLength(1);
    expect(document.body.textContent).toContain('ponerle tope a lo que gastas');
  });

  // Ficha 10 (V4, cuarta aparición de R86): la ficha 07 convirtió "Límites de
  // gasto" en una lente del bloque Gastos, y este texto seguía nombrándola sin
  // enlace. El usuario nuevo es el único que ve este vacío y el que menos sabe
  // dónde buscarla.
  it('la desambiguación señala Límites con un enlace, no con un nombre suelto', () => {
    renderListaApartados();
    const enlace = document.querySelector('.reservas-vacio__pie a');
    expect(enlace).not.toBeNull();
    expect(enlace.getAttribute('href')).toBe('#presupuesto');
    expect(enlace.textContent).toBe('Ir a Límites');
  });
});

// ════════════════════════════════════════════════════════════════
// DIS.15 - arquitectura E, "las dos carreras"
// ════════════════════════════════════════════════════════════════

// ── planDeReferencia(): la segunda carrera ────────────────────────

describe('planDeReferencia()', () => {
  const conPlan = (overrides = {}) => apartadoBase({
    fechaCreacion:    '2026-01-01T10:00:00.000Z',
    fechaObjetivo:    '2026-05-01',   // 120 días: 8 quincenas
    frecuenciaAporte: 'Quincenal',
    montoObjetivo:    480_000,
    ...overrides,
  });

  it('parte el objetivo en aportes del período, desde la creación hasta la fecha', () => {
    const p = planDeReferencia(conPlan(), '2026-01-01');
    expect(p.totalAportes).toBe(8);
    expect(p.cuotaPrevista).toBe(60_000);
    expect(p.aportesEsperados).toBe(0);
  });

  it('cuenta un aporte esperado por período completo corrido, no por día', () => {
    expect(planDeReferencia(conPlan(), '2026-01-14').aportesEsperados).toBe(0);
    expect(planDeReferencia(conPlan(), '2026-01-16').aportesEsperados).toBe(1);
    expect(planDeReferencia(conPlan(), '2026-04-16').aportesEsperados).toBe(7);
  });

  it('el dinero se traduce a aportes completos: ahí sale el atraso', () => {
    const p = planDeReferencia(conPlan({ montoActual: 360_000 }), '2026-04-16');
    expect(p.aportesEquivalentes).toBe(6);
    expect(p.aportesEsperados).toBe(7);
    expect(p.delta).toBe(-1);
  });

  it('quien aporta de más va adelante, que es lo que ninguna tarjeta sabía decir', () => {
    // 90 días corridos: tocaban 6 aportes y el dinero ya vale 7.
    const p = planDeReferencia(conPlan({ montoActual: 420_000 }), '2026-04-01');
    expect(p.aportesEsperados).toBe(6);
    expect(p.aportesEquivalentes).toBe(7);
    expect(p.delta).toBe(1);
  });

  it('quien aporta puntualmente no aparece atrasado (el error que corrigió la propuesta)', () => {
    // Una quincena corrida, un aporte hecho: al día, no atrasado.
    const p = planDeReferencia(conPlan({ montoActual: 60_000 }), '2026-01-16');
    expect(p.delta).toBe(0);
  });

  it('ni los esperados ni los equivalentes se salen del plan', () => {
    const p = planDeReferencia(conPlan({ montoActual: 999_000_000 }), '2027-01-01');
    expect(p.aportesEsperados).toBe(p.totalAportes);
    expect(p.aportesEquivalentes).toBe(p.totalAportes);
  });

  it('sin fecha objetivo no hay plan que dibujar', () => {
    expect(planDeReferencia(conPlan({ fechaObjetivo: null }), '2026-02-01')).toBeNull();
  });

  it('sin objetivo válido tampoco', () => {
    expect(planDeReferencia(conPlan({ montoObjetivo: 0 }), '2026-02-01')).toBeNull();
  });

  it('una fecha objetivo anterior al arranque del plan no produce plan', () => {
    expect(planDeReferencia(conPlan({ fechaObjetivo: '2025-06-01' }), '2026-02-01')).toBeNull();
  });

  it('un apartado sin fechaCreacion (lectura defensiva) devuelve null', () => {
    const sinCreacion = conPlan();
    delete sinCreacion.fechaCreacion;
    expect(planDeReferencia(sinCreacion, '2026-02-01')).toBeNull();
  });

  it('fechaInicioPlan manda sobre fechaCreacion: el ciclo nuevo arranca donde se reinició', () => {
    const reiniciado = conPlan({
      fechaInicioPlan: '2026-03-01',
      fechaObjetivo:   '2026-05-01',   // 61 días: 5 quincenas
    });
    const p = planDeReferencia(reiniciado, '2026-03-16');
    expect(p.inicio).toBe('2026-03-01');
    expect(p.totalAportes).toBe(5);
    expect(p.aportesEsperados).toBe(1);
  });
});

// ── reiniciarCiclo() anota el arranque del ciclo nuevo ────────────

describe('reiniciarCiclo() - arranque del plan (DIS.15)', () => {
  it('sella fechaInicioPlan con el día del reinicio', () => {
    const r = reiniciarCiclo(
      apartadoBase({ recurrente: true, periodoMeses: 12, fechaObjetivo: '2026-08-20', montoActual: 360_000 }),
      '2026-08-21',
    );
    expect(r.fechaInicioPlan).toBe('2026-08-21');
  });

  it('sin ese sello, el apartado reiniciado mediría su plan desde que se creó', () => {
    // Contra-prueba de por qué existe el campo: con el arranque viejo, el ciclo
    // que acaba de empezar heredaría 39 aportes de atraso el mismo día uno.
    const viejo = apartadoBase({
      recurrente: true, periodoMeses: 12,
      fechaCreacion: '2025-01-01T00:00:00.000Z',
      fechaObjetivo: '2027-08-20',
      montoObjetivo: 480_000,
    });
    const sinSello = planDeReferencia(viejo, '2026-08-21');
    expect(sinSello.aportesEsperados).toBeGreaterThan(0);

    const conSello = planDeReferencia({ ...viejo, fechaInicioPlan: '2026-08-21' }, '2026-08-21');
    expect(conSello.aportesEsperados).toBe(0);
  });
});

// ── La tarjeta y sus estados ─────────────────────────────────────

/**
 * YYYY-MM-DD a N días de hoy (negativo hacia atrás), en hora local. `hoy()`
 * de infra también es local: con `toISOString()` el día se corre en Colombia
 * (UTC-5) a partir de las 7 p. m. y los tests salen flakey por eso.
 */
const enDias = (d) => {
  const x = new Date();
  x.setDate(x.getDate() + d);
  const mm = String(x.getMonth() + 1).padStart(2, '0');
  const dd = String(x.getDate()).padStart(2, '0');
  return `${x.getFullYear()}-${mm}-${dd}`;
};

describe('renderListaApartados() - tarjeta E (DIS.15)', () => {
  /** Apartado con plan vivo: creado hoy mismo, objetivo a 120 días. */
  const conFecha = (overrides = {}) => apartadoBase({
    fechaCreacion:    enDias(0),
    fechaObjetivo:    enDias(120),
    frecuenciaAporte: 'Quincenal',
    montoObjetivo:    480_000,
    ...overrides,
  });

  const textoDatos = () =>
    [...document.querySelectorAll('.apartado-card__dato')].map(p => p.textContent).join(' | ');

  beforeEach(() => {
    document.body.innerHTML = '<div id="lista-apartados"></div>';
    S.config    = {};
    S.apartados = [];
  });

  it('el apartado se pinta como .apartado-card, no como fila de lista', () => {
    S.apartados = [conFecha()];
    renderListaApartados();
    expect(document.querySelector('.apartado-card')).not.toBeNull();
    expect(document.querySelector('.list-item')).toBeNull();
  });

  it('el protagonista es el plazo: los días al centro, no el porcentaje', () => {
    S.apartados = [conFecha()];
    renderListaApartados();
    expect(document.querySelector('.apartado-card__foco-dato').textContent).toBe('120');
    expect(document.querySelector('.apartado-card__foco-nota').textContent).toContain('días para el');
  });

  it('dibuja las dos carreras: dinero reunido y plan en casillas', () => {
    S.apartados = [conFecha({ montoActual: 240_000 })];
    renderListaApartados();
    const heads = [...document.querySelectorAll('.apartado-card__carrera-head')].map(p => p.textContent);
    expect(heads[0]).toContain('Dinero reunido');
    expect(heads[1]).toContain('Deberías llevar');
    expect(heads[1]).toContain('de 8 aportes');
    expect(document.querySelectorAll('.apartado-card__casilla')).toHaveLength(8);
  });

  it('sin fecha objetivo se cae la segunda carrera y la tarjeta ofrece lo que falta', () => {
    S.apartados = [apartadoBase({ montoActual: 90_000, fechaObjetivo: null })];
    renderListaApartados();
    expect(document.querySelectorAll('.apartado-card__carrera')).toHaveLength(1);
    expect(document.querySelector('.apartado-card__casilla')).toBeNull();
    expect(textoDatos()).toContain('Sin fecha objetivo');
    expect(document.querySelector('.apartado-card__nota').textContent).toContain('Con una fecha objetivo');
  });

  it('sin fecha, el monto reunido sube al lugar protagonista', () => {
    S.apartados = [apartadoBase({ montoActual: 90_000, montoObjetivo: 360_000, fechaObjetivo: null })];
    renderListaApartados();
    expect(document.querySelector('.apartado-card__foco-dato').textContent).toContain('90.000');
    expect(document.querySelector('.apartado-card__foco-nota').textContent).toContain('de $360.000 reunidos');
  });

  it('el veredicto habla cuando hay un aporte completo de atraso', () => {
    S.apartados = [apartadoBase({
      fechaCreacion: enDias(-105), fechaObjetivo: enDias(15),
      montoObjetivo: 480_000, montoActual: 360_000, frecuenciaAporte: 'Quincenal',
    })];
    renderListaApartados();
    const v = document.querySelector('.apartado-card__veredicto').textContent;
    expect(v).toContain('atrás del plan');
    expect(v).toContain('60.000');
  });

  it('y reconoce a quien va adelante, con el paso siguiente incluido', () => {
    S.apartados = [apartadoBase({
      fechaCreacion: enDias(-90), fechaObjetivo: enDias(30),
      montoObjetivo: 480_000, montoActual: 420_000, frecuenciaAporte: 'Quincenal',
    })];
    renderListaApartados();
    expect(document.querySelector('.apartado-card__veredicto').textContent).toContain('adelante');
  });

  it('quien va al día no recibe ningún juicio: las barras hablan solas', () => {
    S.apartados = [apartadoBase({
      fechaCreacion: enDias(-30), fechaObjetivo: enDias(90),
      montoObjetivo: 480_000, montoActual: 120_000, frecuenciaAporte: 'Quincenal',
    })];
    renderListaApartados();
    expect(document.querySelector('.apartado-card__veredicto')).toBeNull();
  });

  it('recién creado: el plan se rotula como camino y el botón nombra el primer paso', () => {
    S.apartados = [conFecha({ montoActual: 0 })];
    renderListaApartados();
    const heads = [...document.querySelectorAll('.apartado-card__carrera-head')];
    expect(heads[1].textContent).toContain('Tu plan');
    expect(document.querySelector('.apartado-card__principal').textContent).toContain('Hacer el primer aporte');
    expect(textoDatos()).toContain('Objetivo ');
  });

  it('con plan vivo, el botón trae el monto del aporte ya decidido', () => {
    S.apartados = [conFecha({ montoActual: 120_000 })];
    renderListaApartados();
    expect(document.querySelector('.apartado-card__principal').textContent).toMatch(/^\s*Aportar \$/);
  });

  // Ficha 10 (V2): la reserva reunida deja de gastar una tarjeta de 307px en
  // dos carreras que con el dinero reunido se igualan por definición
  // (`aportesEsperados = listo ? totalAportes : ...`). Baja a una fila que
  // conserva su acción, porque no es historia: espera un toque.
  it('listo para usar: baja a fila compacta y conserva su acción', () => {
    S.apartados = [conFecha({ montoActual: 480_000, recurrente: true, periodoMeses: 12 })];
    renderListaApartados();
    const fila = document.querySelector('.apartado-fila');
    expect(fila).not.toBeNull();
    expect(document.querySelector('.apartado-card')).toBeNull();
    expect(fila.querySelector('[data-action="reiniciar-apartado"]').textContent).toBe('Ya lo usé');
    expect(fila.querySelector('[data-action="aportar-apartado"]')).toBeNull();
  });

  it('la fila de la reserva reunida dice lo reunido y cuándo se cobra', () => {
    S.apartados = [conFecha({ montoActual: 480_000, recurrente: true, periodoMeses: 12 })];
    renderListaApartados();
    const dato = document.querySelector('.apartado-fila__dato').textContent;
    expect(dato).toContain('480.000 listos');
    expect(dato).toContain('vence el');
    // Las dos carreras y el veredicto se van con la tarjeta.
    expect(document.querySelector('.apartado-card__carrera-head')).toBeNull();
  });

  it('la fila de la reserva reunida va antes de las que aún piden dinero', () => {
    S.apartados = [
      conFecha({ id: 'pide', montoActual: 100_000 }),
      conFecha({ id: 'lista', montoActual: 480_000, recurrente: true, periodoMeses: 12 }),
    ];
    renderListaApartados();
    const nodos = [...document.querySelectorAll('#lista-apartados [data-id]')].map(e => e.dataset.id);
    expect(nodos.indexOf('lista')).toBeLessThan(nodos.indexOf('pide'));
  });

  it('el ojo de privacidad enmascara el monto de la fila', () => {
    S.config = { ocultarSaldo: true };
    S.apartados = [conFecha({ montoActual: 480_000, recurrente: true, periodoMeses: 12 })];
    renderListaApartados();
    expect(document.querySelector('.apartado-fila__dato').textContent).not.toContain('480.000');
  });

  // Ficha 10 (V1): los divisores dicen el criterio del orden, y su rótulo de
  // proximidad usa el mismo umbral que cuenta el aviso.
  it('la lista sale en cuatro grupos con su divisor', () => {
    S.apartados = [
      conFecha({ id: 'sin',      fechaObjetivo: null }),
      conFecha({ id: 'adelante', fechaObjetivo: '2099-12-10' }),
      conFecha({ id: 'lista',    montoActual: 480_000, recurrente: true, periodoMeses: 12 }),
    ];
    renderListaApartados();
    const rotulos = [...document.querySelectorAll('.grupo-eyebrow')].map(p => p.textContent);
    expect(rotulos).toEqual(['Listas para usar', 'Más adelante', 'Sin fecha']);
  });

  it('el rótulo de proximidad nombra el umbral del dominio, no un 30 escrito a mano', () => {
    // `conFecha` vence a 120 días, o sea "Más adelante": para caer en el grupo
    // de proximidad hay que entrar al umbral.
    S.apartados = [
      conFecha({ id: 'proxima', fechaObjetivo: enDias(10) }),
      conFecha({ id: 'sin', fechaObjetivo: null }),
    ];
    renderListaApartados();
    expect(document.body.textContent).toContain(`Vencen en ${DIAS_PROXIMO} días`);
  });

  it('con un solo grupo no se pinta un divisor que no separa nada', () => {
    S.apartados = [conFecha({ id: 'a' }), conFecha({ id: 'b' })];
    renderListaApartados();
    expect(document.querySelector('.grupo-eyebrow')).toBeNull();
  });

  it('la recurrencia deja de ser cola del subtítulo y se marca en la cabecera', () => {
    S.apartados = [conFecha({ recurrente: true, periodoMeses: 12 })];
    renderListaApartados();
    expect(document.querySelector('.apartado-card__head .apartado-card__chip').textContent).toContain('cada año');
  });

  it('un apartado sin recurrencia no lleva chip', () => {
    S.apartados = [conFecha()];
    renderListaApartados();
    expect(document.querySelector('.apartado-card__chip')).toBeNull();
  });

  it('un plan largo no dibuja cien casillas: cae a barra continua', () => {
    S.apartados = [apartadoBase({
      fechaCreacion: enDias(0), fechaObjetivo: enDias(720),
      frecuenciaAporte: 'Semanal', montoObjetivo: 5_000_000,
    })];
    renderListaApartados();
    expect(document.querySelector('.apartado-card__casilla')).toBeNull();
    expect(document.querySelectorAll('.apartado-card__barra')).toHaveLength(2);
  });

  // Regla R20: el ojo esconde pesos, no progreso.
  it('con el saldo oculto enmascara los pesos y conserva barras, días y aportes', () => {
    S.config    = { ocultarSaldo: true };
    S.apartados = [conFecha({ montoActual: 240_000 })];
    renderListaApartados();
    expect(textoDatos()).not.toContain('240.000');
    expect(textoDatos()).not.toContain('480.000');
    expect(document.querySelector('.apartado-card__principal').textContent.trim()).toBe('Aportar');
    expect(document.querySelector('.apartado-card__foco-dato').textContent).toBe('120');
    expect(document.querySelectorAll('.apartado-card__casilla')).toHaveLength(8);
    expect(document.querySelector('.apartado-card__carrera-head').textContent).toContain('50%');
  });

  it('sin el flag activo los montos se ven completos', () => {
    S.apartados = [conFecha({ montoActual: 240_000 })];
    renderListaApartados();
    expect(textoDatos()).toContain('240.000');
  });

  it('el aviso de apartados próximos también respeta el ojo (regla R20)', () => {
    document.body.innerHTML = '<div id="apartados-nudge-proximos"></div>';
    S.config    = { ocultarSaldo: true };
    S.apartados = [apartadoBase({ fechaObjetivo: enDias(10), montoObjetivo: 360_000, montoActual: 60_000 })];
    renderNudgeApartadosProximos();
    expect(document.body.textContent).not.toContain('300.000');
  });
});

// ════════════════════════════════════════════════════════════════
// ADR 133 D4 - Reservas en el teléfono: filas, hoja y "Aportar"
// ════════════════════════════════════════════════════════════════

/** Fecha ISO local a N días de hoy. */
const enDiasLocal = (n) => {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

describe('cuandoReserva() y ritmoReserva() (ADR 133 D4)', () => {
  it('cerca dice la fecha y en cuántos días; lejos, solo la fecha', () => {
    expect(cuandoReserva('2026-12-10', 27)).toBe(`${fechaLegible('2026-12-10')}, en 27 días`);
    expect(cuandoReserva('2027-06-15', 214)).toBe(fechaLegible('2027-06-15'));
  });

  it('hoy, vencida y sin fecha se dicen con palabras', () => {
    expect(cuandoReserva('2026-12-10', 0)).toBe(`${fechaLegible('2026-12-10')}, vence hoy`);
    expect(cuandoReserva('2026-12-10', -3)).toBe(`${fechaLegible('2026-12-10')}, venció hace 3 días`);
    expect(cuandoReserva(null, null)).toBe('sin fecha');
  });

  it('el ritmo calla por debajo de un aporte de diferencia', () => {
    expect(ritmoReserva({ delta: -1 })).toEqual({ texto: 'Vas un aporte atrás', tono: 'warning' });
    expect(ritmoReserva({ delta: -6 })).toEqual({ texto: 'Vas 6 aportes atrás', tono: 'warning' });
    expect(ritmoReserva({ delta: 2 })).toEqual({ texto: 'Vas 2 aportes adelante', tono: 'ok' });
    expect(ritmoReserva({ delta: 0 })).toBeNull();
    expect(ritmoReserva(null)).toBeNull();
  });
});

describe('renderListaApartados() en el teléfono (ADR 133 D4)', () => {
  const matchMediaReal = window.matchMedia;
  beforeEach(() => {
    window.matchMedia = () => ({ matches: true, addEventListener() {} });
    document.body.innerHTML = '<div id="lista-apartados"></div>';
    S.config = {};
    S.apartados = [
      apartadoBase({ id: 'lista', nombre: 'Predial', montoActual: 900_000, montoObjetivo: 900_000, recurrente: true, periodoMeses: 12, completado: true, fechaObjetivo: enDiasLocal(120) }),
      apartadoBase({ id: 'soat', nombre: 'SOAT', montoActual: 390_000, montoObjetivo: 520_000, recurrente: true, periodoMeses: 12, fechaObjetivo: enDiasLocal(20) }),
      apartadoBase({ id: 'regalos', nombre: 'Regalos', montoActual: 150_000, montoObjetivo: 600_000, fechaObjetivo: enDiasLocal(90) }),
      apartadoBase({ id: 'carro', nombre: 'Carro', montoActual: 200_000, montoObjetivo: 900_000, fechaObjetivo: null }),
    ];
  });
  afterEach(() => { window.matchMedia = matchMediaReal; });

  it('arriba lo reservado y la pastilla de lo que vence en 30 días; sin comparador', () => {
    renderListaApartados();
    expect(document.querySelector('.reservas-resumen__total').textContent).toBe('$1.640.000');
    expect(document.querySelector('.reservas-resumen__pastilla').textContent).toContain(`1 vence en ${DIAS_PROXIMO} días · faltan $130.000`);
    expect(document.querySelector('.apartados-comparador')).toBeNull();
    expect(document.querySelector('.apartado-card')).toBeNull();
  });

  it('los grupos se titulan en frase y "Vencen" suma lo que falta', () => {
    renderListaApartados();
    const titulos = [...document.querySelectorAll('.bolsa-grupo__titulo')].map(e => e.textContent);
    expect(titulos).toEqual(['Listas para usar', `Vencen en ${DIAS_PROXIMO} días`, 'Más adelante', 'Sin fecha']);
    expect(document.querySelector('.bolsa-grupo__suma').textContent).toBe('Faltan $130.000');
    expect(document.querySelector('.bolsa-grupo__sub').textContent).toBe('Ponles fecha y Finko calcula cuánto separar');
  });

  it('AHO.1g (ADR 212 D10): la pista de la rayita va al pie; una nueva es del + (ADR 288)', () => {
    renderListaApartados();
    const lista = document.getElementById('lista-apartados');
    const pista = lista.querySelector('.bolsa-pista--pie');
    expect(pista.textContent).toBe('La rayita marca dónde deberías ir hoy.');
    const grupos = [...lista.querySelectorAll('.bolsa-grupo')];
    const hijos = [...lista.children];
    expect(hijos.indexOf(pista)).toBeGreaterThan(hijos.indexOf(grupos.at(-1).closest('#lista-apartados > *')));
    expect(lista.querySelector('[data-action="nuevo-apartado"]')).toBeNull();
  });

  it('cada fila abre su hoja; el círculo aporta o, si está lista, la marca como usada', () => {
    renderListaApartados();
    const soat = document.querySelector('.reserva-fila[data-id="soat"]');
    expect(soat.querySelector('.list-item__detalle').dataset.action).toBe('reserva-detalle');
    expect(soat.querySelector('.reserva-fila__dato').textContent).toContain('$390.000 de $520.000');
    expect(soat.querySelector('.reserva-fila__dato').textContent).toContain('en 20 días · cada año');
    expect(soat.querySelector('.bolsa-circulo').dataset.action).toBe('aportar-apartado');
    expect(soat.querySelector('.reserva-fila__barra')).not.toBeNull();
    const lista = document.querySelector('.reserva-fila[data-id="lista"]');
    expect(lista.querySelector('.reserva-fila__lista').textContent).toBe('Lista');
    expect(lista.querySelector('.bolsa-circulo').dataset.action).toBe('reiniciar-apartado');
    expect(lista.querySelector('.bolsa-circulo').getAttribute('aria-label')).toBe('Ya usé Predial');
  });

  it('con un solo grupo no hay títulos que nombren lo único que hay', () => {
    S.apartados = [S.apartados[3]];
    renderListaApartados();
    expect(document.querySelector('.bolsa-grupo__titulo')).toBeNull();
    expect(document.querySelectorAll('.reserva-fila')).toHaveLength(1);
  });

  it('con el saldo oculto ninguna cifra en pesos queda a la vista (R20)', () => {
    S.config = { ocultarSaldo: true };
    renderListaApartados();
    expect(document.getElementById('lista-apartados').textContent).not.toMatch(/\$\d/);
  });
});

describe('htmlDetalleApartado() (ADR 133 D4)', () => {
  beforeEach(() => { S.config = {}; });

  it('dice lo reunido de lo que necesita, vence, el plan y lo que falta', () => {
    const div = document.createElement('div');
    div.innerHTML = htmlDetalleApartado(apartadoBase({ montoActual: 390_000, montoObjetivo: 520_000, fechaObjetivo: enDiasLocal(27), frecuenciaAporte: 'Mensual' }));
    expect(div.querySelector('.detalle-fila__titulo').id).toBe('detalle-fila-titulo');
    expect(div.querySelector('.detalle-fila__monto').textContent).toBe('$390.000');
    expect(div.querySelector('.detalle-limite__tope').textContent).toBe('de $520.000');
    const datos = [...div.querySelectorAll('.detalle-gasto__dato dt')].map(e => e.textContent);
    expect(datos).toEqual(['Vence', 'Tu plan', 'Te faltan']);
    expect(div.textContent).toContain('en 27 días');
  });

  it('la recurrencia es un interruptor que actúa sin cerrar la hoja', () => {
    const div = document.createElement('div');
    div.innerHTML = htmlDetalleApartado(apartadoBase({ recurrente: true, periodoMeses: 12 }));
    const input = div.querySelector('.detalle-reserva__repite input[role="switch"]');
    expect(input.checked).toBe(true);
    expect(input.dataset.action).toBe('toggle-recurrente-apartado');
    expect(div.querySelector('.detalle-reserva__repite-titulo').textContent).toBe('Se repite cada año');
  });

  it('las acciones cierran la hoja antes de abrir la suya; eliminar va aparte', () => {
    const div = document.createElement('div');
    div.innerHTML = htmlDetalleApartado(apartadoBase({ montoActual: 100_000, montoObjetivo: 360_000 }));
    const destinos = [...div.querySelectorAll('button[data-action="registrar-abrir"]')].map(b => b.dataset.targetAction);
    expect(destinos).toEqual(['aportar-apartado', 'editar-apartado', 'eliminar-apartado']);
    expect(div.querySelector('.detalle-fila__peligro').textContent).toContain('Eliminar esta reserva');
  });

  it('lista para usar ofrece "Ya la usé" en vez de aportar', () => {
    const div = document.createElement('div');
    div.innerHTML = htmlDetalleApartado(apartadoBase({ montoActual: 360_000, montoObjetivo: 360_000, recurrente: true, completado: true }));
    const destinos = [...div.querySelectorAll('button[data-action="registrar-abrir"]')].map(b => b.dataset.targetAction);
    expect(destinos[0]).toBe('reiniciar-apartado');
    expect(destinos).not.toContain('aportar-apartado');
  });
});

describe('renderFormAporteApartado() - la hoja "Aportar" (ADR 133 D4)', () => {
  it('pregunta en frase, con el monto grande y el botón que dice cuánto', () => {
    const html = renderFormAporteApartado(apartadoBase({ montoActual: 100_000, montoObjetivo: 360_000 }), { aportePorPeriodo: 130_000, etiquetaPeriodo: 'al mes' });
    expect(html).toContain('¿Cuánto vas a aportar?');
    expect(html).toContain('¿De qué cuenta sale?');
    expect(html).toMatch(/class="monto-hero__box"[\s\S]*id="aporte-apartado-monto"/);
    expect(html).toMatch(/id="aporte-apartado-enviar"[\s\S]*Aportar \$130\.000/);
  });
});

// ════════════════════════════════════════════════════════════════
// ADR 133 D7 - la hoja "Nueva reserva"
// ════════════════════════════════════════════════════════════════

describe('renderFormApartado() - la hoja "Nueva reserva" (ADR 133 D7)', () => {
  const armar = (html) => { const d = document.createElement('div'); d.innerHTML = html; return d; };

  it('pregunta en frase arriba de las plantillas', () => {
    const d = armar(renderFormApartado());
    expect(d.querySelector('.reserva-form__pregunta').textContent).toBe('¿Para qué pago te quieres preparar?');
    expect(d.querySelector('.reserva-form__sub').textContent).toBe('Toca uno para llenar el nombre, o escribe el tuyo.');
  });

  it('las otras plantillas se abren desde un chip "N más" al final de la fila', () => {
    const d = armar(renderFormApartado());
    const grupo = d.querySelector('[aria-label="Plantillas de reserva"]');
    const mas = grupo.lastElementChild;
    expect(mas.matches('details.chips-mas')).toBe(true);
    expect(mas.querySelector('summary').textContent).toBe(`${PLANTILLAS_APARTADO.length - 6} más`);
    expect(mas.querySelectorAll('[data-action="apartado-plantilla"]')).toHaveLength(PLANTILLAS_APARTADO.length - 6);
  });

  it('la frecuencia son cuatro botones a la vista, con la preferida marcada', () => {
    const d = armar(renderFormApartado(null, 'Quincenal'));
    expect(d.querySelector('select')).toBeNull();
    const radios = [...d.querySelectorAll('input[type="radio"][name="frecuenciaAporte"]')];
    expect(radios.map(r => r.value)).toEqual(['Diario', 'Semanal', 'Quincenal', 'Mensual']);
    expect(radios.find(r => r.checked).value).toBe('Quincenal');
    expect(d.querySelector('.reserva-form__frecuencia legend').textContent).toBe('¿Cada cuánto puedes aportar?');
  });

  it('la pista del aporte va bajo la fecha y la nota sugiere un ejemplo', () => {
    const d = armar(renderFormApartado());
    const fecha = d.querySelector('#apartado-fecha').closest('.form-group');
    expect(fecha.querySelector('#apartado-sugerencia-live').textContent).toBe(SUGERENCIA_INICIAL);
    expect(d.querySelector('#apartado-nota').getAttribute('placeholder')).toBe('Ej.: la moto de Andrés');
    expect(d.querySelector('label[for="apartado-nombre"]').textContent).toBe('Nombre');
  });

  it('al editar se conserva la frecuencia guardada y no hay plantillas', () => {
    const d = armar(renderFormApartado(apartadoBase({ frecuenciaAporte: 'Semanal' })));
    expect(d.querySelector('input[name="frecuenciaAporte"]:checked').value).toBe('Semanal');
    expect(d.querySelector('.reserva-form__pregunta')).toBeNull();
  });
});

// ── AHO.4f (ADR 216 D10): la reserva nueva con la tarjeta viva ─────

describe('PLANTILLAS_APARTADO con íconos de Finko (AHO.4f)', () => {
  it('cada plantilla guarda el nombre de un ícono de Finko, no un emoji', () => {
    for (const p of PLANTILLAS_APARTADO) expect(p.icono).toMatch(/^[ci]-[a-z-]+$/);
  });

  it('las seis frecuentes llevan los íconos del lienzo', () => {
    const icono = (n) => PLANTILLAS_APARTADO.find(p => p.nombre === n).icono;
    expect(PLANTILLAS_APARTADO_FRECUENTES.map(icono)).toEqual(['c-cuidado', 'c-hogar', 'c-ropa', 'c-regalo', 'c-carro', 'c-birrete']);
  });
});

describe('vivaNuevaReserva() (AHO.4f, ADR 216 D10)', () => {
  const HOY = '2026-12-05';
  const armar = (html) => { const d = document.createElement('div'); d.innerHTML = html; return d; };

  it('con cifra y fecha: el camino de aportes que caben, uno al mes, y el primer aporte del aviso', () => {
    const v = vivaNuevaReserva({ icono: 'c-carro', objetivo: 520_000, fecha: '2027-03-15', frecuencia: 'Mensual' }, HOY);
    expect(v.teja).toContain('href="#c-carro"');
    const c = armar(v.cuando);
    expect(c.querySelectorAll('.tviva-camino__p')).toHaveLength(4);
    expect(c.querySelector('.tviva-camino__fin').textContent).toBe('15 mar');
    expect(c.querySelector('.tviva-camino__plan').textContent).toBe('4 aportes de $130.000 · uno al mes · en 100 días');
    expect(v.aviso).toBe('Tu primer aporte: $130.000 el 4 de enero');
  });

  it('al editar, lo ya apartado descuenta del camino, como en el detalle (GUI.6b)', () => {
    const v = vivaNuevaReserva({ objetivo: 520_000, actual: 100_000, fecha: '2027-03-15', frecuencia: 'Mensual' }, HOY);
    expect(armar(v.cuando).querySelector('.tviva-camino__plan b').textContent).toBe('4 aportes de $105.000');
    expect(v.aviso).toBe('Tu primer aporte: $105.000 el 4 de enero');
  });

  it('cada quincena: más aportes, más chicos', () => {
    const v = vivaNuevaReserva({ objetivo: 520_000, fecha: '2027-03-15', frecuencia: 'Quincenal' }, HOY);
    expect(armar(v.cuando).querySelector('.tviva-camino__plan b').textContent).toBe('7 aportes de $74.286');
    expect(armar(v.chips).querySelector('.reserva-viva__frec').textContent).toBe('Cada quincena');
  });

  it('las fichas de la tarjeta completa: la cifra, la fecha y "Cada mes" con su flecha', () => {
    const d = armar(vivaNuevaReserva({ objetivo: 520_000, fecha: '2027-03-15', frecuencia: 'Mensual' }, HOY).chips);
    const chips = [...d.querySelectorAll('.tviva__chip')];
    expect(chips.map(c => c.textContent)).toEqual(['$520.000', '15 de marzo', 'Cada mes']);
    expect(chips.map(c => c.dataset.preguntasIr)).toEqual(['objetivo', 'fecha', 'frecuencia']);
    expect(chips[2].querySelector('use').getAttribute('href')).toBe('#i-chevron-down');
    expect(chips[0].querySelector('use').getAttribute('href')).toBe('#i-edit');
  });

  it('sin fecha: una línea en vez del camino, y el aviso invita a aportar', () => {
    const v = vivaNuevaReserva({ objetivo: 520_000, fecha: '', sinFecha: true, frecuencia: 'Mensual' }, HOY);
    expect(armar(v.cuando).textContent).toBe('Sin fecha: aportas cuando quieras, sin plan de aportes.');
    expect(armar(v.chips).querySelectorAll('.tviva__chip')[1].textContent).toBe('Sin fecha');
    expect(v.aviso).toBe('Aporta cuando quieras');
  });

  it('una fecha de hoy o pasada lo dice en ámbar: no caben aportes', () => {
    for (const fecha of [HOY, '2026-11-30']) {
      const c = armar(vivaNuevaReserva({ objetivo: 520_000, fecha, frecuencia: 'Mensual' }, HOY).cuando);
      expect(c.querySelector('.tviva__linea--alerta').textContent).toBe('Elige un día después de hoy: así caben tus aportes.');
    }
  });

  it('sin ícono la teja va vacía (punteada); sin cifra, la lectura dice qué hacer', () => {
    const v = vivaNuevaReserva({ objetivo: 0, fecha: '', frecuencia: 'Mensual' }, HOY);
    expect(v.teja).toBe('');
    expect(armar(v.cifra).querySelector('.tviva__sub').textContent).toBe('Escribe la cifra');
    expect(armar(v.chips).querySelectorAll('.tviva__chip')).toHaveLength(1);
  });

  it('cadaFrecuencia() y fechaCortaReserva()', () => {
    expect(['Diario', 'Semanal', 'Quincenal', 'Mensual', 'Anual'].map(cadaFrecuencia))
      .toEqual(['Cada día', 'Cada semana', 'Cada quincena', 'Cada mes', 'Cada mes']);
    expect(fechaCortaReserva('2027-03-15', HOY)).toBe('15 de marzo');
    expect(fechaCortaReserva('2027-11-20', HOY)).toBe('20 de noviembre de 2027');
  });
});

describe('renderFormApartado({ papel }) - la reserva nueva con la tarjeta viva (AHO.4f)', () => {
  const armar = (html) => { const d = document.createElement('div'); d.innerHTML = html; return d; };

  it('la tarjeta viva de reservas, las seis plantillas a la vista y las demás detrás de "16 más"', () => {
    const d = armar(renderFormApartado(null, 'Quincenal', { papel: true }));
    const form = d.querySelector('#form-apartado');
    expect(form.dataset.papelViva).toBe('reservas');
    expect(d.querySelector('#reserva-viva-lema').textContent).toBe('Lo que no tienes presente y suma mucho');
    const tejas = [...d.querySelectorAll('.reserva-que .reserva-teja:not([hidden])')];
    expect(tejas.map(t => t.querySelector('.teja-op__t').textContent)).toEqual([
      'Aseo personal', 'Aseo del hogar', 'Ropa y zapatos', 'Regalos', 'SOAT', 'Útiles y uniformes', '16 más', 'Escribir otro',
    ]);
    expect(tejas.slice(-2).map(t => t.querySelector('.reserva-teja__s').textContent)).toEqual(['Impuestos, mascotas…', 'Con tu nombre']);
    expect(d.querySelectorAll('.reserva-teja--extra[hidden]')).toHaveLength(16);
    expect(d.querySelector('.reserva-teja input[value="SOAT"]').dataset.icono).toBe('c-carro');
    expect(d.querySelector('.reserva-teja--otro input').value).toBe('');
  });

  it('la frecuencia de tu cobro viene marcada, en frase; las preguntas son las del lienzo', () => {
    const d = armar(renderFormApartado(null, 'Quincenal', { papel: true }));
    const frecs = [...d.querySelectorAll('input[name="frecuenciaAporte"]')];
    expect(frecs.map(r => r.closest('label').textContent.trim())).toEqual(['Cada mes', 'Cada quincena', 'Cada semana', 'Cada día']);
    expect(frecs.find(r => r.checked).value).toBe('Quincenal');
    expect([...d.querySelectorAll('[data-pregunta]')].map(b => b.dataset.pregunta)).toEqual([
      '¿Para qué pago te quieres preparar?', '¿Cómo se llama ese pago?', '¿Cuánto necesitas reunir?',
      '¿Para cuándo lo necesitas?', '¿Cada cuánto puedes aportar?',
    ]);
    expect(d.querySelector('.reserva-monto [data-atajos]')).toBeNull();
    expect(d.querySelector('button[type="submit"]').textContent.trim()).toBe('Crear reserva');
  });

  it('"Agrega si quieres": dónde lo guardas y la nota, con su línea de debajo', () => {
    const d = armar(renderFormApartado(null, 'Mensual', { papel: true }));
    expect(d.querySelector('#form-apartado').dataset.resumenOpcionales).toBe('Dónde lo guardas|Nota');
    expect(d.querySelector('[data-opcional="Dónde lo guardas"]').dataset.papelMasSub).toBe('La cuenta y si está separado');
    expect(d.querySelector('[data-opcional="Nota"]').dataset.papelMasSub).toBe('Por ejemplo: la moto de Andrés');
  });

  // GUI.6b (ADR 219 D8): editar también va en la tarjeta viva, con todo puesto.
  it('editar va en la tarjeta viva con la reserva puesta y empieza en la tarjeta completa (GUI.6b)', () => {
    const d = armar(renderFormApartado(apartadoBase({ nota: 'la moto' }), 'Mensual', { papel: true }));
    const form = d.querySelector('#form-apartado');
    expect(form.hasAttribute('data-papel-viva')).toBe(true);
    expect(form.dataset.preguntas).toBe('Tu reserva');
    expect(form.dataset.preguntasInicio).toBe('resumen');
    expect(d.querySelector('#apartado-nombre').value).toBe('SOAT');
    expect(d.querySelector('input[name="plantilla"]:checked')?.value).toBe('SOAT');
    expect(d.querySelector('#apartado-objetivo').value).toBe('360.000');
    expect(d.querySelector('input[name="frecuenciaAporte"]:checked')?.value).toBe('Quincenal');
    expect(d.querySelector('[data-reserva-sin-fecha]').getAttribute('aria-pressed')).toBe('true');
    expect(d.querySelector('#apartado-nota').value).toBe('la moto');
    expect(d.querySelector('button[type="submit"]').textContent).toContain('Actualizar reserva');
  });

  it('un nombre que no es plantilla queda en "Escribir otro", sin teja marcada (GUI.6b)', () => {
    const d = armar(renderFormApartado(apartadoBase({ nombre: 'Revisión de la moto' }), 'Mensual', { papel: true }));
    expect(d.querySelector('input[name="plantilla"]:checked')?.value ?? '').toBe('');
    expect(d.querySelector('#apartado-nombre').value).toBe('Revisión de la moto');
  });
});

// ── AHO.4g (ADR 216 D11): aportar a una reserva y "Ya la usé" ──────

describe('vivaAporteReserva() (AHO.4g, ADR 216 D11)', () => {
  const HOY = '2026-12-05';
  // Seis aportes de $86.667 en 180 días; a 91 días van tres: deberías llevar
  // $260.001 (la rayita en el 50 %).
  const SOAT = (extra = {}) => ({
    id: 'r1', nombre: 'SOAT', montoObjetivo: 520_000, montoActual: 200_000, frecuenciaAporte: 'Mensual',
    fechaCreacion: '2026-09-05', fechaObjetivo: '2027-03-04', ...extra,
  });
  const armar = (html) => { const d = document.createElement('div'); d.innerHTML = html; return d; };
  afterEach(() => { S.config = {}; });

  it('un aporte atrás, el que te pone al día lo dice; la barra lleva la rayita de hoy', () => {
    const v = vivaAporteReserva(SOAT(), 86_700, HOY);
    const c = armar(v.consec);
    expect(c.querySelector('.tviva__pill').textContent).toBe('Al día');
    expect(c.querySelector('.tviva__pill').classList.contains('tviva__pill--bien')).toBe(true);
    expect(c.querySelector('.tviva__consec-t').textContent).toBe('Te pones al día · después te faltan $233.300');
    const b = armar(v.barra);
    expect(b.querySelector('.tviva-barra__pista').getAttribute('aria-label')).toBe('SOAT: llevas el 38 % y con este aporte llegas al 55 %; hoy deberías ir en el 50 %');
    expect(b.querySelector('.tviva-barra__hoy').getAttribute('style')).toBe('left:50%');
    expect([...b.querySelectorAll('.tviva-barra__ley span')].map(e => e.textContent)).toEqual(['Llevas $200.000', 'de $520.000']);
    expect(v.reune).toBe(false);
  });

  it('sin cifra dice que vas atrás; un aporte corto sigue atrás, en ámbar', () => {
    expect(armar(vivaAporteReserva(SOAT(), 0, HOY).consec).textContent).toBe('Falta cuánto aportas · vas un aporte atrás');
    const c = armar(vivaAporteReserva(SOAT(), 20_000, HOY).consec);
    expect(c.querySelector('.tviva__pill').textContent).toBe('Un aporte atrás');
    expect(c.querySelector('.tviva__pill').className).toBe('tviva__pill tviva__pill--avance');
    expect(c.querySelector('.tviva__consec-t').textContent).toBe('Sigues un aporte atrás · te faltan $300.000');
    const dos = SOAT({ montoActual: 100_000 });
    expect(armar(vivaAporteReserva(dos, 0, HOY).consec).textContent).toBe('Falta cuánto aportas · vas 2 aportes atrás');
    expect(armar(vivaAporteReserva(dos, 10_000, HOY).consec).querySelector('.tviva__pill').textContent).toBe('2 aportes atrás');
  });

  it('al día, sigue al día; lo que falta la reúne completa', () => {
    const c = armar(vivaAporteReserva(SOAT({ montoActual: 300_000 }), 50_000, HOY).consec);
    expect(c.querySelector('.tviva__consec-t').textContent).toBe('Sigues al día · después te faltan $170.000');
    expect(armar(vivaAporteReserva(SOAT({ montoActual: 300_000 }), 0, HOY).consec).textContent).toBe('Falta cuánto aportas');
    const v = vivaAporteReserva(SOAT(), 320_000, HOY);
    expect(v.reune).toBe(true);
    expect(armar(v.consec).querySelector('.tviva__pill').textContent).toBe('Reunida');
    expect(armar(v.consec).querySelector('.tviva__consec-t').textContent).toBe('Con esto la reúnes completa');
  });

  it('sin fecha no hay plan: el avance en porcentaje y sin rayita', () => {
    const v = vivaAporteReserva(SOAT({ fechaObjetivo: null }), 86_700, HOY);
    expect(armar(v.consec).querySelector('.tviva__pill').textContent).toBe('38 % → 55 %');
    expect(armar(v.consec).querySelector('.tviva__consec-t').textContent).toBe('Después te faltan $233.300');
    expect(armar(v.barra).querySelector('.tviva-barra__hoy')).toBeNull();
  });

  it('con el ojo cerrado no dice los pesos que ya existen; la cifra que escribes sí', () => {
    S.config = { ocultarSaldo: true };
    const v = vivaAporteReserva(SOAT(), 86_700, HOY);
    expect(armar(v.consec).querySelector('.tviva__consec-t').textContent).toBe('Te pones al día · después te faltan ••••');
    expect(armar(v.barra).querySelector('.tviva-barra__ley').textContent).toBe('Llevas ••••de ••••');
    expect(armar(v.cifra).querySelector('.tviva__big').textContent).toBe('$86.700');
  });

  it('tituloAporteReserva(): el nombre con la fecha; sin fecha o vencida, el nombre', () => {
    expect(tituloAporteReserva(SOAT(), HOY)).toBe('SOAT · para el 4 de marzo');
    expect(tituloAporteReserva(SOAT({ fechaObjetivo: null }), HOY)).toBe('SOAT');
    expect(tituloAporteReserva(SOAT({ fechaObjetivo: '2026-11-30' }), HOY)).toBe('SOAT');
  });

  it('avisoAporteReserva(): cuánto llevas; reunida, que está completa', () => {
    expect(avisoAporteReserva(SOAT(), 86_700, 286_700)).toEqual({ titulo: 'Aportaste $86.700 a SOAT', detalle: 'Llevas $286.700 de $520.000' });
    for (const recurrente of [true, false]) {
      expect(avisoAporteReserva(SOAT({ recurrente }), 320_000, 520_000).detalle).toBe('La reuniste completa: márcala cuando la uses');
    }
    S.config = { ocultarSaldo: true };
    expect(avisoAporteReserva(SOAT(), 86_700, 286_700)).toEqual({ titulo: 'Aportaste $86.700 a SOAT', detalle: 'Llevas •••• de ••••' });
  });
});

describe('vivaUsarReserva() (AHO.4g, ADR 216 D11)', () => {
  const HOY = '2026-12-05';
  const LISTA = (extra = {}) => ({
    id: 'r1', nombre: 'SOAT', montoObjetivo: 520_000, montoActual: 520_000, recurrente: true, periodoMeses: 12,
    fechaObjetivo: '2027-03-15', frecuenciaAporte: 'Mensual', completado: true, ...extra,
  });
  const armar = (html) => { const d = document.createElement('div'); d.innerHTML = html; return d; };
  afterEach(() => { S.config = {}; });

  it('lo que sale, la barra vacía y punteada, y que empieza otra vez', () => {
    const v = vivaUsarReserva(LISTA(), HOY);
    expect(v.titulo).toBe('SOAT · la reuniste completa');
    expect(armar(v.cifra).textContent).toBe('−$520.000');
    const b = armar(v.barra);
    expect(b.querySelector('.tviva-barra').classList.contains('tviva-barra--salida')).toBe(true);
    expect(b.querySelector('.tviva-barra__a').getAttribute('style')).toBe('width:0%');
    expect([...b.querySelectorAll('.tviva-barra__ley span')].map(e => e.textContent)).toEqual(['Tenías $520.000', 'Queda en $0']);
    const l = [...armar(v.lineas).querySelectorAll('.tviva__linea')].map(e => e.textContent);
    expect(l).toEqual(['Empieza otra vez para el 15 de marzo de 2028: se repite cada año.', 'Queda como gasto en Otros y no toca tus cuentas.']);
    expect(v.aviso).toEqual({ titulo: 'Usaste $520.000 de SOAT', detalle: 'Quedó como gasto en Otros · vuelve a empezar' });
  });

  it('lo reunido de más se queda para el ciclo que empieza', () => {
    const v = vivaUsarReserva(LISTA({ montoActual: 540_000 }), HOY);
    expect(armar(v.cifra).textContent).toBe('−$520.000');
    expect(armar(v.barra).querySelector('.tviva-barra__ley').textContent).toBe('Tenías $540.000Queda en $20.000');
  });

  it('cada mes, la fecha que sigue sin año; la que no se repite se cierra', () => {
    const mes = vivaUsarReserva(LISTA({ periodoMeses: 1, fechaObjetivo: '2026-12-10' }), HOY);
    expect(armar(mes.lineas).querySelector('.tviva__linea').textContent).toBe('Empieza otra vez para el 10 de enero: se repite cada mes.');
    const una = vivaUsarReserva(LISTA({ recurrente: false }), HOY);
    expect(armar(una.lineas).querySelector('.tviva__linea').textContent).toBe('Se cierra: no se repite.');
    expect(una.aviso.detalle).toBe('Quedó como gasto en Otros');
  });

  it('con el ojo cerrado no dice los pesos', () => {
    S.config = { ocultarSaldo: true };
    const v = vivaUsarReserva(LISTA(), HOY);
    expect(armar(v.cifra).textContent).toBe('−••••');
    expect(v.aviso.titulo).toBe('Usaste •••• de SOAT');
  });
});

describe('renderFormAporteApartado({ papel }) y renderUsarReserva() (AHO.4g)', () => {
  const armar = (html) => { const d = document.createElement('div'); d.innerHTML = html; return d; };
  beforeEach(() => {
    S.cuentas = [
      { id: 'c1', nombre: 'Bancolombia', saldo: 3_000_000, activa: true },
      { id: 'c2', nombre: 'Nequi', saldo: 342_500, activa: true },
    ];
  });
  afterEach(() => { S.cuentas = []; });

  it('la tarjeta viva de reservas: "Te toca" puesto, "Lo que falta" y "Sale de" donde la guardas', () => {
    const ap = apartadoBase({ montoActual: 100_000, guardadoEn: { cuentaId: 'c2' } });
    const d = armar(renderFormAporteApartado(ap, { aportePorPeriodo: 86_700 }, { papel: true }));
    const form = d.querySelector('#form-aporte-apartado');
    expect(form.dataset.papelViva).toBe('reservas');
    expect(form.dataset.preguntas).toBe('Aportar a una reserva');
    expect(d.querySelector('.tviva__eyebrow').textContent).toBe('Aportas');
    expect(d.querySelector('.tviva__titulo').textContent).toBe('SOAT');
    const bloque = d.querySelector('[data-pregunta-id="monto"]');
    expect(bloque.dataset.pregunta).toBe('¿Cuánto aportas?');
    expect(JSON.parse(bloque.dataset.atajos)).toEqual([{ t: 'Te toca', v: 86_700 }, { t: 'Lo que falta', v: 260_000 }]);
    expect(bloque.dataset.seguirGuarda).toBe('Aportar $86.700');
    expect(d.querySelector('#aporte-apartado-monto').value).toBe('86.700');
    expect(d.querySelector('input[name="cuentaId"]:checked').value).toBe('c2');
    expect(d.querySelector('[data-aporte-remate]').textContent).toBe('Aportar $86.700');
  });

  it('sin plan, solo "Lo que falta" y el botón apagado', () => {
    const d = armar(renderFormAporteApartado(apartadoBase({ montoActual: 100_000 }), null, { papel: true }));
    const bloque = d.querySelector('[data-pregunta-id="monto"]');
    expect(JSON.parse(bloque.dataset.atajos)).toEqual([{ t: 'Lo que falta', v: 260_000 }]);
    expect(bloque.hasAttribute('data-seguir-apagado')).toBe(true);
    expect(d.querySelector('#aporte-apartado-monto').value).toBe('');
  });

  it('en el escritorio sigue el formulario de siempre', () => {
    const d = armar(renderFormAporteApartado(apartadoBase(), null));
    expect(d.querySelector('[data-papel-viva]')).toBeNull();
    expect(d.querySelector('.monto-hero')).not.toBeNull();
  });

  it('"Ya la usé": la hoja corta, "Sale de la reserva", "Sí, ya la usé" y "Cancelar"', () => {
    const d = armar(renderUsarReserva(apartadoBase({ montoActual: 360_000, recurrente: true, periodoMeses: 12, fechaObjetivo: '2099-03-15' })));
    expect(d.querySelector('.tviva-usar').dataset.usarReserva).toBe('a1');
    expect(d.querySelector('.tviva__eyebrow').textContent).toBe('Sale de la reserva');
    expect(d.querySelector('.tviva__titulo').textContent).toBe('SOAT · la reuniste completa');
    expect(d.querySelector('.tviva__big--salida').textContent).toBe('−$360.000');
    expect(d.querySelector('[data-usar-si]').textContent.trim()).toBe('Sí, ya la usé');
    expect(d.querySelector('[data-action="modal-close"]').textContent.trim()).toBe('Cancelar');
  });
});
