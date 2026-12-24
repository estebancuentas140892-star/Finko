/**
 * avisos.test.js - motor único de avisos (CFG.3a, ADR 066).
 *
 * El motor es puro: recibe las colecciones y `hoyISO`, devuelve datos. Lo que se
 * verifica acá es lo que decide el motor (qué entra, con qué severidad, en qué
 * orden), no las reglas de fecha ni de umbral de cada dominio: esas ya tienen
 * sus propios tests donde viven.
 */

import { describe, it, expect, vi } from 'vitest';
import {
  recolectarAvisos,
  avisosQueInterrumpen,
  filtrarPorPreferencia,
  hayDatosParaRespaldar,
  TIPOS_AVISO,
  SEVERIDADES,
  SEVERIDADES_QUE_INTERRUMPEN,
  SECCIONES_AVISO,
  LABEL_SECCION_AVISO,
  DIAS_APARTADO_PROXIMO,
  DIAS_RESPALDO_ATRASADO,
  DIAS_RESPALDO_CRITICO,
  DIAS_DEBITO_SIN_SALDO,
} from '../../modules/infra/avisos.js';

// ── FIXTURES ─────────────────────────────────────────────────────

const HOY = '2026-08-13'; // jueves
const CREADO = '2026-07-31T15:00:00.000Z';

const fijo = (overrides = {}) => ({
  id:            'c1',
  descripcion:   'Arriendo',
  tipo:          'fijo',
  categoria:     'Vivienda',
  monto:         1_500_000,
  frecuencia:    'Mensual',
  diaPago:       5,
  activo:        true,
  // GAS.9c (ADR 183 D3): creado al cierre del mes anterior, así lo pendiente
  // es solo lo de este mes (sin pagos, todo desde la creación está vencido).
  fechaCreacion: CREADO,
  ...overrides,
});

const deuda = (overrides = {}) => ({
  id:            'd1',
  descripcion:   'Tarjeta',
  tipo:          'deuda-entidad',
  saldoTotal:    2_000_000,
  cuotaMensual:  200_000,
  frecuencia:    'Mensual',
  diaPago:       5,
  activo:        true,
  fechaCreacion: CREADO,
  ...overrides,
});

const presupuesto = (overrides = {}) => ({
  id:            'p1',
  categoria:     'Restaurantes',
  montoMensual:  200_000,
  activo:        true,
  fechaCreacion: '2025-01-01T00:00:00.000Z',
  ...overrides,
});

const gasto = (overrides = {}) => ({
  id:          'g1',
  descripcion: 'Almuerzo',
  monto:       50_000,
  categoria:   'Restaurantes',
  fecha:       '2026-08-05',
  ...overrides,
});

const apartado = (overrides = {}) => ({
  id:               'a1',
  nombre:           'SOAT',
  icono:            '📦',
  montoObjetivo:    500_000,
  montoActual:      100_000,
  fechaObjetivo:    '2026-08-16',
  frecuenciaAporte: 'Mensual',
  recurrente:       false,
  periodoMeses:     null,
  completado:       false,
  fechaCreacion:    '2026-01-01T00:00:00.000Z',
  ...overrides,
});

const prestamo = (overrides = {}) => ({
  id:            'pe1',
  persona:       'Juan',
  monto:         300_000,
  pagado:        0,
  fecha:         '2026-06-01',
  fechaLimite:   '2026-08-01',
  liquidado:     false,
  fechaCreacion: '2026-06-01T00:00:00.000Z',
  ...overrides,
});

const ingreso = (overrides = {}) => ({
  id:            'i1',
  descripcion:   'Salario',
  monto:         2_000_000,
  frecuencia:    'Mensual',
  categoria:     'Salario',
  diaPago:       13,
  activo:        true,
  fechaCreacion: '2025-01-01T00:00:00.000Z',
  ...overrides,
});

/** Busca el primer aviso de un tipo. */
const de = (avisos, tipo) => avisos.find(a => a.tipo === tipo);

// ── CONTRATO GENERAL ─────────────────────────────────────────────

describe('recolectarAvisos() - contrato', () => {
  it('sin datos no hay avisos', () => {
    expect(recolectarAvisos({ hoyISO: HOY })).toEqual([]);
  });

  it('sin argumentos devuelve lista vacía, no lanza', () => {
    expect(recolectarAvisos()).toEqual([]);
  });

  it('con una fecha que no tiene forma de fecha devuelve lista vacía', () => {
    const datos = { compromisos: [fijo()], hoyISO: '13/08/2026' };
    expect(recolectarAvisos(datos)).toEqual([]);
  });

  it('cada aviso trae las claves del contrato y un tipo conocido', () => {
    const avisos = recolectarAvisos({ compromisos: [fijo()], hoyISO: HOY });
    expect(avisos.length).toBeGreaterThan(0);
    for (const a of avisos) {
      expect(TIPOS_AVISO).toContain(a.tipo);
      expect(SEVERIDADES).toContain(a.severidad);
      expect(a.id).toBe(`${a.tipo}:c1`);
      expect(typeof a.nombre).toBe('string');
      expect(typeof a.seccion).toBe('string');
    }
  });

  it('nunca devuelve frases: no hay strings de copy en los campos de dato', () => {
    const avisos = recolectarAvisos({
      compromisos: [fijo()],
      apartados:   [apartado()],
      ingresos:    [ingreso()],
      hoyISO:      HOY,
    });
    for (const a of avisos) {
      expect(a.nombre).not.toMatch(/vence|venció|hoy|mañana|días/i);
    }
  });
});

// ── COMPROMISOS ──────────────────────────────────────────────────

describe('recolectarAvisos() - compromisos', () => {
  it('un fijo con el día de pago pasado y sin pagar entra como vencido', () => {
    const avisos = recolectarAvisos({ compromisos: [fijo({ diaPago: 5 })], hoyISO: HOY });
    const v = de(avisos, 'compromiso-vencido');
    expect(v).toBeTruthy();
    expect(v.dias).toBe(8);
    expect(v.sentido).toBe('atraso');
    expect(v.monto).toBe(1_500_000);
    expect(v.seccion).toBe('compromisos');
  });

  it('un fijo ya pagado este mes no genera aviso de vencido', () => {
    const avisos = recolectarAvisos({
      compromisos: [fijo({ diaPago: 5 })],
      gastos:      [gasto({ compromisoId: 'c1', monto: 1_500_000, fecha: '2026-08-05' })],
      hoyISO:      HOY,
    });
    expect(de(avisos, 'compromiso-vencido')).toBeUndefined();
  });

  it('el atraso escala la severidad: 8 días es alta, 12 es urgente', () => {
    const ochoDias = recolectarAvisos({ compromisos: [fijo({ diaPago: 5 })], hoyISO: HOY });
    const doceDias = recolectarAvisos({ compromisos: [fijo({ diaPago: 1 })], hoyISO: HOY });
    expect(de(ochoDias, 'compromiso-vencido').severidad).toBe('alta');
    expect(de(doceDias, 'compromiso-vencido').severidad).toBe('urgente');
  });

  it('lo que vence hoy es próximo con 0 días, nunca vencido: no se avisa dos veces', () => {
    const avisos = recolectarAvisos({ compromisos: [fijo({ diaPago: 13 })], hoyISO: HOY });
    expect(de(avisos, 'compromiso-vencido')).toBeUndefined();
    const p = de(avisos, 'compromiso-proximo');
    expect(p.dias).toBe(0);
    expect(p.severidad).toBe('alta');
  });

  it('lo que vence en tres días es media, no alta', () => {
    const avisos = recolectarAvisos({ compromisos: [fijo({ diaPago: 16 })], hoyISO: HOY });
    expect(de(avisos, 'compromiso-proximo').severidad).toBe('media');
  });

  it('una deuda próxima reporta la cuota como monto, no el saldo', () => {
    const avisos = recolectarAvisos({ compromisos: [deuda({ diaPago: 14 })], hoyISO: HOY });
    expect(de(avisos, 'compromiso-proximo').monto).toBe(200_000);
  });

  it('un compromiso inactivo no genera ningún aviso', () => {
    const avisos = recolectarAvisos({ compromisos: [fijo({ activo: false })], hoyISO: HOY });
    expect(avisos).toEqual([]);
  });

  // OB.1: Atención hoy dice el monto que cobra el lote que abre su botón.
  it('una deuda vencida con abono parcial avisa lo que falta, no la cuota entera', () => {
    const avisos = recolectarAvisos({
      compromisos: [deuda({ diaPago: 5 })],
      gastos:      [gasto({ compromisoId: 'd1', monto: 50_000, categoria: 'Deudas', fecha: '2026-08-02' })],
      hoyISO:      HOY,
    });
    expect(de(avisos, 'compromiso-vencido').monto).toBe(150_000);
  });

  it('una deuda que vence hoy con abono parcial avisa lo que falta', () => {
    const avisos = recolectarAvisos({
      compromisos: [deuda({ diaPago: 13 })],
      gastos:      [gasto({ compromisoId: 'd1', monto: 50_000, categoria: 'Deudas', fecha: '2026-08-02' })],
      hoyISO:      HOY,
    });
    expect(de(avisos, 'compromiso-proximo').monto).toBe(150_000);
  });

  it('una deuda personal sin cuota no es un pago vencido: no hay nada que pagar en lote', () => {
    const avisos = recolectarAvisos({
      compromisos: [deuda({ tipo: 'deuda-personal', cuotaMensual: 0, diaPago: 5 })],
      hoyISO:      HOY,
    });
    expect(de(avisos, 'compromiso-vencido')).toBeUndefined();
  });

  it('"compromiso próximo" cuenta contra el hoyISO inyectado, no contra el reloj (BUG-028)', () => {
    // El reloj queda cinco meses después de HOY: si la fuente volviera a leer
    // `new Date()`, el aviso desaparecería o cambiaría de días.
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2027, 0, 28, 9));
    try {
      const avisos = recolectarAvisos({
        compromisos: [fijo({ id: 'hoy', diaPago: 13 }), fijo({ id: 'tres', diaPago: 16 })],
        hoyISO:      HOY,
      });
      const proximos = avisos.filter(a => a.tipo === 'compromiso-proximo');
      expect(proximos.map(a => [a.id, a.dias])).toEqual([['compromiso-proximo:hoy', 0], ['compromiso-proximo:tres', 3]]);
    } finally {
      vi.useRealTimers();
    }
  });
});

// ── LÍMITES DE GASTO ─────────────────────────────────────────────

describe('recolectarAvisos() - límites de gasto', () => {
  it('el tope excedido es severidad alta y trae el porcentaje en extra', () => {
    const avisos = recolectarAvisos({
      presupuestos: [presupuesto()],
      gastos:       [gasto({ monto: 250_000, fecha: '2026-08-10' })],
      hoyISO:       HOY,
    });
    const a = de(avisos, 'limite-excedido');
    expect(a.severidad).toBe('alta');
    expect(a.nombre).toBe('Restaurantes');
    expect(a.monto).toBe(250_000);
    expect(a.extra.porcentaje).toBeGreaterThan(100);
    expect(a.extra.asignado).toBe(200_000);
    expect(a.seccion).toBe('presupuesto');
  });

  it('el tope cerca del límite es media, no alta', () => {
    const avisos = recolectarAvisos({
      presupuestos: [presupuesto()],
      gastos:       [gasto({ monto: 160_000, fecha: '2026-08-10' })],
      hoyISO:       HOY,
    });
    expect(de(avisos, 'limite-alerta').severidad).toBe('media');
  });

  it('un tope con gasto bajo no genera aviso', () => {
    const avisos = recolectarAvisos({
      presupuestos: [presupuesto()],
      gastos:       [gasto({ monto: 20_000, fecha: '2026-08-10' })],
      hoyISO:       HOY,
    });
    expect(avisos).toEqual([]);
  });

  it('el gasto de otro mes no cuenta para el tope de este mes', () => {
    const avisos = recolectarAvisos({
      presupuestos: [presupuesto()],
      gastos:       [gasto({ monto: 300_000, fecha: '2026-07-10' })],
      hoyISO:       HOY,
    });
    expect(avisos).toEqual([]);
  });
});

// ── APARTADOS ────────────────────────────────────────────────────

describe('recolectarAvisos() - apartados', () => {
  it('un apartado con fecha dentro de la semana entra con lo que falta por reunir', () => {
    const avisos = recolectarAvisos({ apartados: [apartado()], hoyISO: HOY });
    const a = de(avisos, 'apartado-proximo');
    expect(a.dias).toBe(3);
    expect(a.monto).toBe(400_000);
    expect(a.severidad).toBe('media');
    expect(a.seccion).toBe('apartados');
  });

  it('el umbral del aviso es de una semana, no los 30 días de la sección', () => {
    expect(DIAS_APARTADO_PROXIMO).toBe(7);
    const avisos = recolectarAvisos({
      apartados: [apartado({ fechaObjetivo: '2026-09-05' })], // 23 días
      hoyISO:    HOY,
    });
    expect(de(avisos, 'apartado-proximo')).toBeUndefined();
  });

  it('un apartado recurrente que ya reunió el dinero entra como listo, severidad baja', () => {
    const avisos = recolectarAvisos({
      apartados: [apartado({ montoActual: 500_000, completado: true, recurrente: true, fechaObjetivo: null })],
      hoyISO:    HOY,
    });
    const a = de(avisos, 'apartado-listo');
    expect(a.severidad).toBe('baja');
    expect(a.monto).toBe(500_000);
  });

  it('uno que no se repite avisa que está listo hasta que se usa (ADR 295 D1)', () => {
    const con = (extra = {}) => recolectarAvisos({
      apartados: [apartado({ montoActual: 500_000, completado: true, fechaObjetivo: null, ...extra })],
      hoyISO:    HOY,
    });
    expect(de(con(), 'apartado-listo').monto).toBe(500_000);
    expect(con({ usadaEl: '2026-12-01' })).toEqual([]);
  });
});

// ── PRÉSTAMOS PERSONALES ─────────────────────────────────────────

describe('recolectarAvisos() - préstamos personales', () => {
  it('un préstamo con la fecha pactada pasada entra con los días de atraso', () => {
    const avisos = recolectarAvisos({ personales: [prestamo()], hoyISO: HOY });
    const a = de(avisos, 'prestamo-vencido');
    expect(a.nombre).toBe('Juan');
    expect(a.dias).toBe(12);
    expect(a.sentido).toBe('atraso');
    expect(a.monto).toBe(300_000);
    expect(a.seccion).toBe('personales');
  });

  it('nunca sube de media, ni con un año de atraso: recuerda, no presiona (ADR 047)', () => {
    const avisos = recolectarAvisos({
      personales: [prestamo({ fechaLimite: '2025-08-01' })],
      hoyISO:     HOY,
    });
    expect(de(avisos, 'prestamo-vencido').severidad).toBe('media');
    expect(avisosQueInterrumpen(avisos)).toEqual([]);
  });

  it('la fecha pactada de hoy entra como próxima con 0 días', () => {
    const avisos = recolectarAvisos({ personales: [prestamo({ fechaLimite: HOY })], hoyISO: HOY });
    const a = de(avisos, 'prestamo-proximo');
    expect(a.dias).toBe(0);
    expect(a.severidad).toBe('baja');
  });

  it('una fecha pactada lejana no avisa todavía', () => {
    const avisos = recolectarAvisos({
      personales: [prestamo({ fechaLimite: '2026-09-30' })],
      hoyISO:     HOY,
    });
    expect(avisos).toEqual([]);
  });

  it('un préstamo liquidado no avisa aunque su fecha ya pasara', () => {
    const avisos = recolectarAvisos({
      personales: [prestamo({ pagado: 300_000, liquidado: true })],
      hoyISO:     HOY,
    });
    expect(avisos).toEqual([]);
  });

  it('un préstamo sin fecha pactada no genera aviso: no hay evento que datar', () => {
    const avisos = recolectarAvisos({
      personales: [prestamo({ fechaLimite: undefined })],
      hoyISO:     HOY,
    });
    expect(avisos).toEqual([]);
  });
});

// ── DÍA DE PAGO ──────────────────────────────────────────────────

describe('recolectarAvisos() - día de pago', () => {
  it('un ingreso mensual que cae hoy avisa con su monto', () => {
    const avisos = recolectarAvisos({ ingresos: [ingreso()], hoyISO: HOY });
    const a = de(avisos, 'dia-de-pago');
    expect(a.nombre).toBe('Salario');
    expect(a.monto).toBe(2_000_000);
    expect(a.dias).toBe(0);
    expect(a.seccion).toBe('tesoreria');
  });

  it('un ingreso que cae otro día no avisa', () => {
    const avisos = recolectarAvisos({ ingresos: [ingreso({ diaPago: 20 })], hoyISO: HOY });
    expect(avisos).toEqual([]);
  });

  it('la frecuencia la resuelve el motor de vencimientos: un quincenal cae el día 13 y el 28', () => {
    const quincenal = ingreso({ frecuencia: 'Quincenal', diaPago: 13 });
    expect(de(recolectarAvisos({ ingresos: [quincenal], hoyISO: HOY }), 'dia-de-pago')).toBeTruthy();
    expect(de(recolectarAvisos({ ingresos: [quincenal], hoyISO: '2026-08-28' }), 'dia-de-pago')).toBeTruthy();
    expect(de(recolectarAvisos({ ingresos: [quincenal], hoyISO: '2026-08-20' }), 'dia-de-pago')).toBeUndefined();
  });

  it('un ingreso inactivo no avisa', () => {
    const avisos = recolectarAvisos({ ingresos: [ingreso({ activo: false })], hoyISO: HOY });
    expect(avisos).toEqual([]);
  });
});

// ── INGRESO POR DISTRIBUIR (MV2.15a, ADR 099 D4) ─────────────────

describe('recolectarAvisos() - ingreso por distribuir', () => {
  const sinDistribuir = { ultimaPeriodo: null, cobroConfirmadoPeriodo: null };

  it('el cobro de hoy sin distribuir avisa en media, de tesorería y marcado como de hoy', () => {
    const a = de(recolectarAvisos({ ingresos: [ingreso()], distribucion: sinDistribuir, hoyISO: HOY }), 'ingreso-por-distribuir');
    expect(a.severidad).toBe('media');
    expect(a.seccion).toBe('tesoreria');
    expect(a.dias).toBe(0);
    expect(a.extra).toEqual({ periodoISO: HOY, esHoy: true });
  });

  it('un cobro de hace días sigue avisando, con los días transcurridos', () => {
    const a = de(recolectarAvisos({ ingresos: [ingreso({ diaPago: 5 })], distribucion: sinDistribuir, hoyISO: HOY }), 'ingreso-por-distribuir');
    expect(a.dias).toBe(8);
    expect(a.sentido).toBe('atraso');
    expect(a.extra).toEqual({ periodoISO: '2026-08-05', esHoy: false });
  });

  it('ya distribuido, no avisa', () => {
    const avisos = recolectarAvisos({
      ingresos: [ingreso({ diaPago: 5 })],
      distribucion: { ultimaPeriodo: '2026-08-05', cobroConfirmadoPeriodo: null },
      hoyISO: HOY,
    });
    expect(de(avisos, 'ingreso-por-distribuir')).toBeUndefined();
  });

  it('un cobro por confirmar no avisa; confirmado, sí (MC.13f)', () => {
    const nuevo = ingreso({ diaPago: 5, fechaCreacion: '2026-08-10T12:00:00.000Z' });
    expect(de(recolectarAvisos({ ingresos: [nuevo], distribucion: sinDistribuir, hoyISO: HOY }), 'ingreso-por-distribuir')).toBeUndefined();
    const confirmado = { ultimaPeriodo: null, cobroConfirmadoPeriodo: '2026-08-05' };
    expect(de(recolectarAvisos({ ingresos: [nuevo], distribucion: confirmado, hoyISO: HOY }), 'ingreso-por-distribuir')).toBeTruthy();
  });

  it('es opcional: sin el estado de distribución el motor no lo calcula', () => {
    expect(recolectarAvisos({ ingresos: [ingreso({ diaPago: 5 })], hoyISO: HOY })).toEqual([]);
  });

  it('no interrumpe con una notificación (ADR 066 D5)', () => {
    const avisos = recolectarAvisos({ ingresos: [ingreso({ diaPago: 5 })], distribucion: sinDistribuir, hoyISO: HOY });
    expect(avisos).toHaveLength(1);
    expect(avisosQueInterrumpen(avisos)).toEqual([]);
  });
});

// ── RESPALDO ATRASADO (CFG.4b, ADR 043 D2.2) ─────────────────────

describe('recolectarAvisos() - respaldo atrasado', () => {
  const conDatos = (overrides = {}) => ({
    compromisos: [fijo({ diaPago: 20 })], // no vence, no genera otro aviso
    hoyISO: HOY,
    hayDatosParaRespaldar: true,
    ...overrides,
  });

  it('sin datos que perder, nunca avisa aunque el respaldo sea viejo', () => {
    const avisos = recolectarAvisos({
      hoyISO: HOY,
      ultimoRespaldoISO: '2026-01-01',
      hayDatosParaRespaldar: false,
    });
    expect(de(avisos, 'respaldo-atrasado')).toBeUndefined();
  });

  it('sin último respaldo y sin primerUsoISO, no avisa: no hay referencia desde cuándo contar', () => {
    const avisos = recolectarAvisos(conDatos({ ultimoRespaldoISO: null, primerUsoISO: null }));
    expect(de(avisos, 'respaldo-atrasado')).toBeUndefined();
  });

  it('a 29 días del último respaldo, todavía no avisa', () => {
    const avisos = recolectarAvisos(conDatos({ ultimoRespaldoISO: '2026-07-15' }));
    expect(de(avisos, 'respaldo-atrasado')).toBeUndefined();
  });

  it(`a ${DIAS_RESPALDO_ATRASADO} días exactos, avisa en severidad media`, () => {
    const avisos = recolectarAvisos(conDatos({ ultimoRespaldoISO: '2026-07-14' }));
    const a = de(avisos, 'respaldo-atrasado');
    expect(a.severidad).toBe('media');
    expect(a.dias).toBe(30);
    expect(a.seccion).toBe('respaldo');
    expect(a.sentido).toBe('atraso');
  });

  it(`a ${DIAS_RESPALDO_CRITICO} días, escala a severidad alta`, () => {
    const avisos = recolectarAvisos(conDatos({ ultimoRespaldoISO: '2026-05-15' }));
    const a = de(avisos, 'respaldo-atrasado');
    expect(a.severidad).toBe('alta');
    expect(a.dias).toBe(90);
  });

  it('a 89 días sigue en media, un día antes de escalar', () => {
    const avisos = recolectarAvisos(conDatos({ ultimoRespaldoISO: '2026-05-16' }));
    expect(de(avisos, 'respaldo-atrasado').severidad).toBe('media');
  });

  it('sin respaldo nunca hecho, usa primerUsoISO como referencia', () => {
    const avisos = recolectarAvisos(conDatos({ ultimoRespaldoISO: null, primerUsoISO: '2026-07-14' }));
    const a = de(avisos, 'respaldo-atrasado');
    expect(a.dias).toBe(30);
  });

  it('con un último respaldo presente, primerUsoISO no se usa aunque sea más viejo', () => {
    const avisos = recolectarAvisos(conDatos({ ultimoRespaldoISO: '2026-08-12', primerUsoISO: '2026-01-01' }));
    expect(de(avisos, 'respaldo-atrasado')).toBeUndefined();
  });

  it('un respaldo de hoy mismo no avisa', () => {
    const avisos = recolectarAvisos(conDatos({ ultimoRespaldoISO: HOY }));
    expect(de(avisos, 'respaldo-atrasado')).toBeUndefined();
  });
});

describe('hayDatosParaRespaldar()', () => {
  it('false sin ninguna colección', () => {
    expect(hayDatosParaRespaldar()).toBe(false);
    expect(hayDatosParaRespaldar({})).toBe(false);
  });

  it('true con cualquiera de las nueve colecciones no vacía', () => {
    expect(hayDatosParaRespaldar({ gastos: [{ id: 'g1' }] })).toBe(true);
    expect(hayDatosParaRespaldar({ cuentas: [{ id: 'c1' }] })).toBe(true);
    expect(hayDatosParaRespaldar({ metas: [{ id: 'm1' }] })).toBe(true);
    expect(hayDatosParaRespaldar({ inversiones: [{ id: 'i1' }] })).toBe(true);
  });

  it('ignora colecciones que no son arrays, sin lanzar', () => {
    expect(hayDatosParaRespaldar({ gastos: null, cuentas: undefined })).toBe(false);
  });
});

// ── ORDEN Y FILTRO DE INTERRUPCIÓN ───────────────────────────────

describe('recolectarAvisos() - orden', () => {
  it('ordena por severidad y, dentro de la misma, el atraso más grande primero', () => {
    const avisos = recolectarAvisos({
      compromisos: [
        fijo({ id: 'c1', descripcion: 'Arriendo', diaPago: 1 }),  // urgente, 12 días
        fijo({ id: 'c2', descripcion: 'Internet', diaPago: 5 }),  // alta, 8 días
        fijo({ id: 'c3', descripcion: 'Gimnasio', diaPago: 16 }), // media, en 3 días
      ],
      apartados: [apartado({ montoActual: 500_000, completado: true, recurrente: true, fechaObjetivo: null })],
      hoyISO:    HOY,
    });
    expect(avisos.map(a => a.severidad)).toEqual(['urgente', 'alta', 'media', 'baja']);
    expect(avisos[0].nombre).toBe('Arriendo');
  });

  it('con la misma severidad y el mismo día, gana el monto más alto', () => {
    const avisos = recolectarAvisos({
      compromisos: [
        fijo({ id: 'c1', descripcion: 'Barato', diaPago: 16, monto: 50_000 }),
        fijo({ id: 'c2', descripcion: 'Caro',   diaPago: 16, monto: 900_000 }),
      ],
      hoyISO: HOY,
    });
    expect(avisos.map(a => a.nombre)).toEqual(['Caro', 'Barato']);
  });

  it('el motor no recorta: seis fuentes distintas devuelven sus seis avisos', () => {
    const avisos = recolectarAvisos({
      compromisos:  [fijo({ diaPago: 5 }), fijo({ id: 'c2', descripcion: 'Internet', diaPago: 14 })],
      presupuestos: [presupuesto()],
      gastos:       [gasto({ monto: 250_000, fecha: '2026-08-10' })],
      apartados:    [apartado()],
      personales:   [prestamo()],
      ingresos:     [ingreso()],
      hoyISO:       HOY,
    });
    expect(avisos.length).toBe(6);
    expect(new Set(avisos.map(a => a.tipo)).size).toBe(6);
  });
});

describe('avisosQueInterrumpen()', () => {
  it('deja pasar solo urgente y alta, conservando el orden', () => {
    const avisos = recolectarAvisos({
      compromisos: [fijo({ diaPago: 1 }), fijo({ id: 'c2', descripcion: 'Gimnasio', diaPago: 16 })],
      apartados:   [apartado()],
      personales:  [prestamo()],
      hoyISO:      HOY,
    });
    const interrumpen = avisosQueInterrumpen(avisos);
    expect(interrumpen.length).toBe(1);
    expect(interrumpen[0].severidad).toBe('urgente');
  });

  it('sin avisos graves devuelve lista vacía', () => {
    const avisos = recolectarAvisos({ apartados: [apartado()], hoyISO: HOY });
    expect(avisos.length).toBe(1);
    expect(avisosQueInterrumpen(avisos)).toEqual([]);
  });

  it('con una entrada que no es lista devuelve lista vacía', () => {
    expect(avisosQueInterrumpen(null)).toEqual([]);
    expect(avisosQueInterrumpen(undefined)).toEqual([]);
  });

  it('las severidades que interrumpen son las dos primeras del ranking', () => {
    expect(SEVERIDADES_QUE_INTERRUMPEN).toEqual(['urgente', 'alta']);
    expect(SEVERIDADES.slice(0, 2)).toEqual([...SEVERIDADES_QUE_INTERRUMPEN]);
  });
});

// ── filtrarPorPreferencia() (CFG.3c) ─────────────────────────────

describe('filtrarPorPreferencia()', () => {
  it('sin preferencias, todo pasa: sección ausente del mapa = activada', () => {
    const avisos = recolectarAvisos({ compromisos: [fijo({ diaPago: 5 })], hoyISO: HOY });
    expect(filtrarPorPreferencia(avisos, undefined)).toEqual(avisos);
    expect(filtrarPorPreferencia(avisos, {})).toEqual(avisos);
  });

  it('una sección en false saca solo los avisos de esa sección', () => {
    const avisos = recolectarAvisos({
      compromisos: [fijo({ diaPago: 5 })],
      apartados:   [apartado()],
      hoyISO:      HOY,
    });
    expect(avisos.length).toBe(2);

    const filtrados = filtrarPorPreferencia(avisos, { compromisos: false });
    expect(filtrados.length).toBe(1);
    expect(filtrados[0].seccion).toBe('apartados');
  });

  it('una sección en true explícito no cambia nada', () => {
    const avisos = recolectarAvisos({ compromisos: [fijo({ diaPago: 5 })], hoyISO: HOY });
    expect(filtrarPorPreferencia(avisos, { compromisos: true })).toEqual(avisos);
  });

  it('con todas las secciones apagadas devuelve lista vacía', () => {
    const avisos = recolectarAvisos({
      compromisos: [fijo({ diaPago: 5 })],
      apartados:   [apartado()],
      hoyISO:      HOY,
    });
    const prefs = Object.fromEntries(SECCIONES_AVISO.map(s => [s, false]));
    expect(filtrarPorPreferencia(avisos, prefs)).toEqual([]);
  });

  it('con una entrada que no es lista devuelve lista vacía', () => {
    expect(filtrarPorPreferencia(null, {})).toEqual([]);
    expect(filtrarPorPreferencia(undefined, {})).toEqual([]);
  });

  it('conserva el orden de la lista original', () => {
    const avisos = recolectarAvisos({
      compromisos: [fijo({ id: 'c1', diaPago: 1 }), fijo({ id: 'c2', descripcion: 'Internet', diaPago: 14 })],
      apartados:   [apartado()],
      hoyISO:      HOY,
    });
    const filtrados = filtrarPorPreferencia(avisos, { presupuesto: false });
    expect(filtrados.map(a => a.id)).toEqual(avisos.map(a => a.id));
  });
});

describe('SECCIONES_AVISO / LABEL_SECCION_AVISO', () => {
  it('cada sección tiene una etiqueta legible', () => {
    for (const seccion of SECCIONES_AVISO) {
      expect(typeof LABEL_SECCION_AVISO[seccion]).toBe('string');
      expect(LABEL_SECCION_AVISO[seccion].length).toBeGreaterThan(0);
    }
  });

  it('cada aviso que devuelve el motor cae en una de las seis secciones', () => {
    const avisos = recolectarAvisos({
      compromisos:  [fijo({ diaPago: 5 })],
      presupuestos: [{ id: 'p1', categoria: 'Restaurantes', montoMensual: 100_000, activo: true, fechaCreacion: '2025-01-01T00:00:00.000Z' }],
      gastos:       [{ id: 'g1', descripcion: 'Cena', monto: 150_000, categoria: 'Restaurantes', fecha: HOY }],
      apartados:    [apartado()],
      personales:   [prestamo()],
      ingresos:     [ingreso()],
      hoyISO:       HOY,
    });
    expect(avisos.length).toBeGreaterThan(0);
    for (const a of avisos) {
      expect(SECCIONES_AVISO).toContain(a.seccion);
    }
  });
});

// ── ADR 122 D6: el conflicto de la nube ──────────────────────────

describe('recolectarAvisos() - conflicto de la nube', () => {
  it('con datos por decidir avisa una vez, en severidad media y sin interrumpir', () => {
    const avisos = recolectarAvisos({ nubePorDecidir: true, hoyISO: HOY });
    const nube = avisos.filter(a => a.tipo === 'nube-por-decidir');
    expect(nube).toHaveLength(1);
    expect(nube[0]).toMatchObject({ severidad: 'media', seccion: 'nube', nombre: 'Tu copia en la nube' });
    expect(avisosQueInterrumpen(avisos).some(a => a.tipo === 'nube-por-decidir')).toBe(false);
    expect(TIPOS_AVISO).toContain('nube-por-decidir');
  });

  it('sin conflicto no hay aviso', () => {
    expect(recolectarAvisos({ hoyISO: HOY }).some(a => a.tipo === 'nube-por-decidir')).toBe(false);
  });

  it('no tiene interruptor en Ajustes: un conflicto no se puede dejar de decidir', () => {
    expect(SECCIONES_AVISO).not.toContain('nube');
  });
});

// ── DÉBITO AUTOMÁTICO SIN SALDO (HF.2b) ──────────────────────────

describe('recolectarAvisos() - débito automático sin saldo (HF.2b)', () => {
  // Creado en agosto: julio no queda pendiente y la cuenta solo responde por
  // este débito (lo vencido sin registrar consume primero, ver abajo).
  const netflix = (overrides = {}) => fijo({
    id: 'nf', descripcion: 'Netflix', monto: 45_000, diaPago: 16,
    debitoAutomatico: true, cuentaDebitoId: 'nequi', fechaCreacion: '2026-08-01T12:00:00', ...overrides,
  });
  const nequi = (saldo) => [{ id: 'nequi', nombre: 'Nequi', saldo }];
  const deTipo = (avisos, tipo) => avisos.filter(a => a.tipo === tipo);

  it('un débito a tres días con la cuenta por debajo del monto genera el aviso', () => {
    const avisos = recolectarAvisos({ compromisos: [netflix()], cuentas: nequi(20_000), hoyISO: HOY });
    expect(deTipo(avisos, 'debito-sin-saldo')).toEqual([{
      id: 'debito-sin-saldo:nf', tipo: 'debito-sin-saldo', severidad: 'alta',
      nombre: 'Netflix', monto: 45_000, dias: 3, sentido: 'restante', seccion: 'compromisos',
      extra: { cuentaId: 'nequi', cuentaNombre: 'Nequi', falta: 25_000, fecha: '2026-08-16' },
    }]);
  });

  it('la ventana es la de compromiso-proximo: tres días', () => {
    expect(DIAS_DEBITO_SIN_SALDO).toBe(3);
    const lejos = recolectarAvisos({ compromisos: [netflix({ diaPago: 17 })], cuentas: nequi(0), hoyISO: HOY });
    expect(deTipo(lejos, 'debito-sin-saldo')).toEqual([]);
    const hoy = recolectarAvisos({ compromisos: [netflix({ diaPago: 13 })], cuentas: nequi(0), hoyISO: HOY });
    expect(deTipo(hoy, 'debito-sin-saldo')[0].dias).toBe(0);
  });

  it('con saldo suficiente no hay aviso de débito, y queda el "vence en N días" de siempre', () => {
    const avisos = recolectarAvisos({ compromisos: [netflix()], cuentas: nequi(45_000), hoyISO: HOY });
    expect(deTipo(avisos, 'debito-sin-saldo')).toEqual([]);
    expect(deTipo(avisos, 'compromiso-proximo')).toHaveLength(1);
  });

  it('se avisa una sola vez: reemplaza al compromiso-proximo del mismo pago', () => {
    const avisos = recolectarAvisos({ compromisos: [netflix()], cuentas: nequi(0), hoyISO: HOY });
    expect(deTipo(avisos, 'compromiso-proximo')).toEqual([]);
    expect(deTipo(avisos, 'debito-sin-saldo')).toHaveLength(1);
  });

  it('un pago manual no genera el aviso aunque la cuenta esté vacía', () => {
    const avisos = recolectarAvisos({ compromisos: [netflix({ debitoAutomatico: false })], cuentas: nequi(0), hoyISO: HOY });
    expect(deTipo(avisos, 'debito-sin-saldo')).toEqual([]);
  });

  it('lo ya registrado este mes no avisa', () => {
    const gastos = [{ compromisoId: 'nf', fecha: '2026-08-01', monto: 45_000 }];
    const avisos = recolectarAvisos({ compromisos: [netflix()], gastos, cuentas: nequi(0), hoyISO: HOY });
    expect(deTipo(avisos, 'debito-sin-saldo')).toEqual([]);
  });

  it('el saldo se consume en cascada: el segundo débito de la misma cuenta es el que no alcanza', () => {
    const spotify = netflix({ id: 'sp', descripcion: 'Spotify', monto: 20_000, diaPago: 15 });
    const avisos = recolectarAvisos({ compromisos: [netflix(), spotify], cuentas: nequi(50_000), hoyISO: HOY });
    expect(deTipo(avisos, 'debito-sin-saldo').map(a => [a.nombre, a.extra.falta])).toEqual([['Netflix', 15_000]]);
  });

  it('lo vencido sin registrar consume el saldo antes: el banco ya lo cobró', () => {
    const avisos = recolectarAvisos({ compromisos: [netflix({ fechaCreacion: '2026-01-01T12:00:00' })], cuentas: nequi(60_000), hoyISO: HOY });
    expect(deTipo(avisos, 'debito-sin-saldo').map(a => a.extra.falta)).toEqual([30_000]);
  });

  it('lo vencido sin saldo no avisa acá: lo pide la hoja al abrir', () => {
    const avisos = recolectarAvisos({ compromisos: [netflix({ diaPago: 10 })], cuentas: nequi(0), hoyISO: HOY });
    expect(deTipo(avisos, 'debito-sin-saldo')).toEqual([]);
  });

  it('interrumpe (alta) y se apaga con el interruptor de Deudas y pagos fijos', () => {
    const avisos = recolectarAvisos({ compromisos: [netflix()], cuentas: nequi(0), hoyISO: HOY });
    expect(avisosQueInterrumpen(avisos).map(a => a.tipo)).toContain('debito-sin-saldo');
    expect(filtrarPorPreferencia(avisos, { compromisos: false })).toEqual([]);
  });

  it('es un tipo conocido del motor', () => {
    expect(TIPOS_AVISO).toContain('debito-sin-saldo');
  });
});

// ── SUS.1c (ADR 146 D6): varias suscripciones ───────────────────

describe('suscripciones-varias (SUS.1c)', () => {
  const sus = (id, descripcion, monto, o = {}) => fijo({ id, descripcion, categoria: 'Streaming', monto, diaPago: 20, ...o });
  const tres = [sus('n', 'Netflix', 44_900, { marcaId: 'netflix' }), sus('d', 'Disney+', 38_900), fijo({ id: 'c', descripcion: 'Claude', categoria: 'Suscripciones', monto: 90_000, diaPago: 20 })];
  const deTipo = (avisos) => avisos.filter(a => a.tipo === 'suscripciones-varias');

  it('con tres o más pregunta: cuántas, cuánto al mes y al año', () => {
    const [a] = deTipo(recolectarAvisos({ compromisos: tres, hoyISO: HOY }));
    expect(a).toMatchObject({ severidad: 'baja', seccion: 'compromisos', monto: 173_800, nombre: 'Tus suscripciones' });
    expect(a.extra).toMatchObject({ cuantas: 3, anual: 173_800 * 12, nombres: ['Netflix', 'Disney+', 'Claude'], mesISO: '2026-08' });
  });

  it('con dos no dice nada; el arriendo y lo inactivo no cuentan', () => {
    expect(deTipo(recolectarAvisos({ compromisos: tres.slice(0, 2), hoyISO: HOY }))).toEqual([]);
    const otros = [...tres.slice(0, 2), fijo(), sus('x', 'HBO Max', 30_000, { activo: false })];
    expect(deTipo(recolectarAvisos({ compromisos: otros, hoyISO: HOY }))).toEqual([]);
  });

  it('la misma plataforma dos veces es una sola, aunque sume los dos montos', () => {
    const dos = [...tres.slice(0, 2), sus('n2', 'Netflix extra', 10_000, { marcaId: 'netflix' })];
    expect(deTipo(recolectarAvisos({ compromisos: dos, hoyISO: HOY }))).toEqual([]);
  });

  it('una anual entra con su equivalente al mes', () => {
    const conAnual = [...tres.slice(0, 2), fijo({ id: 'a', descripcion: 'Prime Video', categoria: 'Streaming', monto: 120_000, frecuencia: 'Anual', diaPago: 20 })];
    expect(deTipo(recolectarAvisos({ compromisos: conAnual, hoyISO: HOY }))[0].monto).toBe(44_900 + 38_900 + 10_000);
  });

  it('revisadas este mes calla; el mes siguiente vuelve', () => {
    expect(deTipo(recolectarAvisos({ compromisos: tres, hoyISO: HOY, suscripcionesRevisadas: '2026-08' }))).toEqual([]);
    expect(deTipo(recolectarAvisos({ compromisos: tres, hoyISO: '2026-09-01', suscripcionesRevisadas: '2026-08' }))).toHaveLength(1);
  });

  it('nunca interrumpe, va con el interruptor de Deudas y pagos fijos y es un tipo conocido', () => {
    const avisos = recolectarAvisos({ compromisos: tres, hoyISO: HOY });
    expect(avisosQueInterrumpen(deTipo(avisos))).toEqual([]);
    expect(deTipo(filtrarPorPreferencia(avisos, { compromisos: false }))).toEqual([]);
    expect(TIPOS_AVISO).toContain('suscripciones-varias');
  });
});

// ── AVC.1c (ADR 169 D8): avances seguidos ───────────────────────

describe('avances-seguidos (AVC.1c)', () => {
  const avance = (id, fecha, monto = 500_000) => ({ id, fecha, monto, cuentaId: 'c1', cuotas: 12, cuota: 50_000, comision: 0 });
  const tarjeta = (avances) => deuda({ id: 'tc', descripcion: 'Visa', categoria: 'Tarjeta de crédito', avances });
  const deTipo = (avisos) => avisos.filter(a => a.tipo === 'avances-seguidos');

  it('dos avances en 90 días dan un aviso con cuántos y cuánto suman', () => {
    const [a] = deTipo(recolectarAvisos({ compromisos: [tarjeta([avance('a1', '2026-06-20'), avance('a2', '2026-08-10', 300_000)])], hoyISO: HOY }));
    expect(a).toMatchObject({ severidad: 'media', seccion: 'compromisos', monto: 800_000, nombre: 'Tus avances' });
    expect(a.extra).toEqual({ cuantos: 2, dias: 90 });
  });

  it('uno solo, o dos separados por más de 90 días, no', () => {
    expect(deTipo(recolectarAvisos({ compromisos: [tarjeta([avance('a1', '2026-08-10')])], hoyISO: HOY }))).toEqual([]);
    expect(deTipo(recolectarAvisos({ compromisos: [tarjeta([avance('a1', '2026-05-14'), avance('a2', '2026-08-10')])], hoyISO: HOY }))).toEqual([]);
    // El día 90 todavía cuenta.
    expect(deTipo(recolectarAvisos({ compromisos: [tarjeta([avance('a1', '2026-05-15'), avance('a2', '2026-08-10')])], hoyISO: HOY }))).toHaveLength(1);
  });

  it('suma los gastos pagados con un avance y todas las tarjetas en un solo aviso', () => {
    const gastos = [{ id: 'g1', fecha: '2026-07-01', monto: 200_000, avanceTC: true }, { id: 'g2', fecha: '2026-07-02', monto: 90_000, avanceTC: false }];
    const otra = deuda({ id: 'mc', descripcion: 'Mastercard', categoria: 'Tarjeta de crédito', avances: [avance('b1', '2026-08-01', 100_000)] });
    const avisos = deTipo(recolectarAvisos({ compromisos: [tarjeta([avance('a1', '2026-08-10')]), otra], gastos, hoyISO: HOY }));
    expect(avisos).toHaveLength(1);
    expect(avisos[0].extra.cuantos).toBe(3);
    expect(avisos[0].monto).toBe(800_000);
  });

  it('un avance con fecha futura no cuenta', () => {
    expect(deTipo(recolectarAvisos({ compromisos: [tarjeta([avance('a1', '2026-08-10'), avance('a2', '2026-08-20')])], hoyISO: HOY }))).toEqual([]);
  });

  it('nunca interrumpe, va con el interruptor de Deudas y pagos fijos y es un tipo conocido', () => {
    const avisos = recolectarAvisos({ compromisos: [tarjeta([avance('a1', '2026-07-10'), avance('a2', '2026-08-10')])], hoyISO: HOY });
    expect(avisosQueInterrumpen(deTipo(avisos))).toEqual([]);
    expect(deTipo(filtrarPorPreferencia(avisos, { compromisos: false }))).toEqual([]);
    expect(TIPOS_AVISO).toContain('avances-seguidos');
  });
});
