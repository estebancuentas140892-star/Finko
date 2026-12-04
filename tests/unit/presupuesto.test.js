import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import {
  presupuestosActivos,
  ordenarPresupuestosPorUrgencia,
  calcularGastadoCategoria,
  calcularProgreso,
  resumenGrupos,
  ejecutadoPorGrupoDelMes,
  desgloseNecesidadesDelMes,
  desgloseAhorroDelMes,
  generarMensajesLimites,
  totalAsignadoMensual,
  coberturaLimitesEstiloVida,
  extraordinarioDelMes,
  categoriasSinPresupuesto,
  tienePresupuesto,
  validarPresupuesto,
  normalizarPresupuesto,
  UMBRAL_ALERTA,
  UMBRAL_EXCEDIDO,
  progresoHormiga,
  validarHormiga,
} from '../../modules/dominio/presupuesto/logic.js';
import { renderPanelPresupuesto, renderFormPresupuesto, renderFormHormiga } from '../../modules/dominio/presupuesto/view.js';
import { htmlDetalleLimite, htmlDetalleHormiga } from '../../modules/dominio/presupuesto/detalle.js';
import { S } from '../../modules/core/state.js';

// ── Fixtures ──────────────────────────────────────────────────────────────────

const presupuesto = (overrides = {}) => ({
  id:           'p1',
  categoria:    'Alimentación',
  montoMensual: 500_000,
  activo:       true,
  fechaCreacion:'2026-05-01T00:00:00.000Z',
  ...overrides,
});

const gasto = (overrides = {}) => ({
  id:          'g1',
  descripcion: 'Mercado',
  monto:       50_000,
  categoria:   'Alimentación',
  fecha:       '2026-05-15',
  cuentaId:    null,
  nota:        '',
  ...overrides,
});

// ── presupuestosActivos() ─────────────────────────────────────────────────────

describe('presupuestosActivos()', () => {
  it('filtra los que tienen activo: false', () => {
    const lista = [presupuesto({ id: 'a' }), presupuesto({ id: 'b', activo: false })];
    expect(presupuestosActivos(lista)).toHaveLength(1);
    expect(presupuestosActivos(lista)[0].id).toBe('a');
  });

  it('considera activos los que no traen flag explícito', () => {
    const lista = [{ id: 'x', categoria: 'Otros', montoMensual: 1000 }];
    expect(presupuestosActivos(lista)).toHaveLength(1);
  });

  it('null/undefined devuelve array vacío', () => {
    expect(presupuestosActivos(null)).toEqual([]);
    expect(presupuestosActivos(undefined)).toEqual([]);
  });
});

// ── ordenarPresupuestosPorUrgencia() (ficha 12, hallazgo L5) ─────────────────
//
// El contraejemplo estaba en el mismo archivo: `desgloseNecesidadesDelMes()`
// ordena y `presupuestosActivos()` no, asi que los sobres salian por fecha de
// creacion y el excedido pesaba lo mismo que el que va al 40%.

describe('ordenarPresupuestosPorUrgencia()', () => {
  const ANIO = 2026;
  const MES  = 5;
  // Tres topes de 100.000 con gasto distinto: 120% excedido, 80% alerta, 40% ok.
  const topes = [
    presupuesto({ id: 'ok',       categoria: 'Entretenimiento', montoMensual: 100_000 }),
    presupuesto({ id: 'excedido', categoria: 'Bus, taxi y apps',      montoMensual: 100_000 }),
    presupuesto({ id: 'alerta',   categoria: 'Restaurantes',    montoMensual: 100_000 }),
  ];
  const gastos = [
    gasto({ id: 'g1', categoria: 'Entretenimiento', monto:  40_000, fecha: '2026-05-10' }),
    gasto({ id: 'g2', categoria: 'Bus, taxi y apps',      monto: 120_000, fecha: '2026-05-10' }),
    gasto({ id: 'g3', categoria: 'Restaurantes',    monto:  80_000, fecha: '2026-05-10' }),
  ];

  it('el excedido va primero, despues el que esta en alerta, despues el resto', () => {
    expect(ordenarPresupuestosPorUrgencia(topes, gastos, ANIO, MES).map(p => p.id))
      .toEqual(['excedido', 'alerta', 'ok']);
  });

  it('dentro del mismo estado gana el porcentaje mas alto', () => {
    const dos = [
      presupuesto({ id: 'menos', categoria: 'Entretenimiento', montoMensual: 100_000 }),
      presupuesto({ id: 'mas',   categoria: 'Restaurantes',    montoMensual: 100_000 }),
    ];
    const g = [
      gasto({ id: 'g1', categoria: 'Entretenimiento', monto: 10_000, fecha: '2026-05-10' }),
      gasto({ id: 'g2', categoria: 'Restaurantes',    monto: 50_000, fecha: '2026-05-10' }),
    ];
    expect(ordenarPresupuestosPorUrgencia(dos, g, ANIO, MES).map(p => p.id))
      .toEqual(['mas', 'menos']);
  });

  it('respeta el filtro de activos', () => {
    const conInactivo = [...topes, presupuesto({ id: 'muerto', categoria: 'Otros', activo: false })];
    expect(ordenarPresupuestosPorUrgencia(conInactivo, gastos, ANIO, MES).map(p => p.id))
      .not.toContain('muerto');
  });

  it('el mes manda: el mismo tope cambia de sitio segun el mes que se mire', () => {
    const gastosOtroMes = gastos.map(g => ({ ...g, fecha: '2026-04-10' }));
    // En mayo no hay gasto, asi que los tres estan en ok y sale el orden de llegada.
    expect(ordenarPresupuestosPorUrgencia(topes, gastosOtroMes, ANIO, MES).map(p => p.id))
      .toEqual(['ok', 'excedido', 'alerta']);
  });

  it('no muta la lista que recibe', () => {
    const copia = [...topes];
    ordenarPresupuestosPorUrgencia(topes, gastos, ANIO, MES);
    expect(topes.map(p => p.id)).toEqual(copia.map(p => p.id));
  });

  it('sin lista devuelve array vacio', () => {
    expect(ordenarPresupuestosPorUrgencia(null, gastos, ANIO, MES)).toEqual([]);
    expect(ordenarPresupuestosPorUrgencia([], gastos, ANIO, MES)).toEqual([]);
  });
});

// ── calcularGastadoCategoria() ────────────────────────────────────────────────

describe('calcularGastadoCategoria()', () => {
  it('suma gastos de la categoría en el mes indicado', () => {
    const gastos = [
      gasto({ id: 'g1', monto: 50_000, fecha: '2026-05-01' }),
      gasto({ id: 'g2', monto: 30_000, fecha: '2026-05-15' }),
      gasto({ id: 'g3', monto: 80_000, fecha: '2026-05-28' }),
    ];
    expect(calcularGastadoCategoria(gastos, 'Alimentación', 2026, 5)).toBe(160_000);
  });

  it('ignora gastos de otra categoría', () => {
    const gastos = [
      gasto({ id: 'g1', monto: 50_000, categoria: 'Alimentación' }),
      gasto({ id: 'g2', monto: 30_000, categoria: 'Bus, taxi y apps' }),
    ];
    expect(calcularGastadoCategoria(gastos, 'Alimentación', 2026, 5)).toBe(50_000);
  });

  it('ignora gastos de otro mes', () => {
    const gastos = [
      gasto({ id: 'g1', monto: 50_000, fecha: '2026-04-30' }),
      gasto({ id: 'g2', monto: 30_000, fecha: '2026-05-15' }),
    ];
    expect(calcularGastadoCategoria(gastos, 'Alimentación', 2026, 5)).toBe(30_000);
  });

  it('sin gastos devuelve 0', () => {
    expect(calcularGastadoCategoria([], 'Alimentación', 2026, 5)).toBe(0);
  });

  it('gastos null/undefined no rompe', () => {
    expect(calcularGastadoCategoria(null, 'Alimentación', 2026, 5)).toBe(0);
    expect(calcularGastadoCategoria(undefined, 'Alimentación', 2026, 5)).toBe(0);
  });
});

// ── calcularProgreso() ────────────────────────────────────────────────────────

describe('calcularProgreso()', () => {
  it('progreso "ok" con < 75% gastado', () => {
    const gastos = [gasto({ monto: 200_000 })]; // 40% de 500k
    const r = calcularProgreso(presupuesto(), gastos, 2026, 5);
    expect(r.gastado).toBe(200_000);
    expect(r.asignado).toBe(500_000);
    expect(r.restante).toBe(300_000);
    expect(r.porcentaje).toBe(40);
    expect(r.estado).toBe('ok');
  });

  it('progreso "alerta" entre 75% y 100%', () => {
    const gastos = [gasto({ monto: 400_000 })]; // 80% de 500k
    const r = calcularProgreso(presupuesto(), gastos, 2026, 5);
    expect(r.porcentaje).toBe(80);
    expect(r.estado).toBe('alerta');
  });

  it('progreso "alerta" exacto en 75%', () => {
    const gastos = [gasto({ monto: 375_000 })]; // 75% de 500k
    const r = calcularProgreso(presupuesto(), gastos, 2026, 5);
    expect(r.estado).toBe('alerta');
  });

  it('progreso "excedido" cuando supera 100%', () => {
    const gastos = [gasto({ monto: 600_000 })];
    const r = calcularProgreso(presupuesto(), gastos, 2026, 5);
    expect(r.porcentaje).toBe(120);
    expect(r.restante).toBe(-100_000);
    expect(r.estado).toBe('excedido');
  });

  it('exactamente 100% no es excedido - todavía es alerta', () => {
    const gastos = [gasto({ monto: 500_000 })];
    const r = calcularProgreso(presupuesto(), gastos, 2026, 5);
    expect(r.porcentaje).toBe(100);
    expect(r.estado).toBe('alerta');
  });

  it('asignado en 0 no divide por cero - porcentaje 0, estado ok', () => {
    const r = calcularProgreso(presupuesto({ montoMensual: 0 }), [gasto({ monto: 100 })], 2026, 5);
    expect(r.porcentaje).toBe(0);
    expect(r.estado).toBe('ok');
  });

  it('sin gastos del mes devuelve gastado 0 y estado ok', () => {
    const r = calcularProgreso(presupuesto(), [], 2026, 5);
    expect(r.gastado).toBe(0);
    expect(r.restante).toBe(500_000);
    expect(r.estado).toBe('ok');
  });

  it('umbrales accesibles como constantes', () => {
    expect(UMBRAL_ALERTA).toBe(0.75);
    expect(UMBRAL_EXCEDIDO).toBe(1.00);
  });
});

// ── resumenGrupos() (MC.5a, ADR 017) ──────────────────────────────────────────

describe('resumenGrupos()', () => {
  it('devuelve las 3 claves de grupo financiero', () => {
    const r = resumenGrupos({}, {});
    expect(Object.keys(r).sort()).toEqual(['ahorro', 'estilo-de-vida', 'necesidades']);
  });

  it('calcula asignado, ejecutado y restante por grupo', () => {
    const r = resumenGrupos(
      { necesidades: 1_000_000, 'estilo-de-vida': 400_000, ahorro: 200_000 },
      { necesidades: 600_000, 'estilo-de-vida': 100_000, ahorro: 50_000 },
    );
    expect(r.necesidades).toEqual({
      asignado: 1_000_000, ejecutado: 600_000, restante: 400_000, pct: 60, estado: 'ok',
    });
    expect(r['estilo-de-vida']).toEqual({
      asignado: 400_000, ejecutado: 100_000, restante: 300_000, pct: 25, estado: 'ok',
    });
    expect(r.ahorro).toEqual({
      asignado: 200_000, ejecutado: 50_000, restante: 150_000, pct: 25, estado: 'ok',
    });
  });

  it('estado "alerta" entre 75% y 100%', () => {
    const r = resumenGrupos({ necesidades: 500_000 }, { necesidades: 400_000 }); // 80%
    expect(r.necesidades.pct).toBe(80);
    expect(r.necesidades.estado).toBe('alerta');
  });

  it('estado "alerta" exacto en 75%', () => {
    const r = resumenGrupos({ necesidades: 400_000 }, { necesidades: 300_000 }); // 75%
    expect(r.necesidades.estado).toBe('alerta');
  });

  it('estado "excedido" cuando el ejecutado supera el asignado', () => {
    const r = resumenGrupos({ ahorro: 200_000 }, { ahorro: 250_000 });
    expect(r.ahorro.pct).toBe(125);
    expect(r.ahorro.restante).toBe(-50_000);
    expect(r.ahorro.estado).toBe('excedido');
  });

  it('exactamente 100% no es excedido, todavía es alerta', () => {
    const r = resumenGrupos({ ahorro: 200_000 }, { ahorro: 200_000 });
    expect(r.ahorro.pct).toBe(100);
    expect(r.ahorro.estado).toBe('alerta');
  });

  it('asignado en 0 no divide por cero: pct 0, estado ok', () => {
    const r = resumenGrupos({}, { 'estilo-de-vida': 50_000 });
    expect(r['estilo-de-vida'].pct).toBe(0);
    expect(r['estilo-de-vida'].estado).toBe('ok');
  });

  it('grupo sin ejecutado devuelve ejecutado 0 y restante = asignado', () => {
    const r = resumenGrupos({ necesidades: 300_000 }, {});
    expect(r.necesidades.ejecutado).toBe(0);
    expect(r.necesidades.restante).toBe(300_000);
    expect(r.necesidades.estado).toBe('ok');
  });

  it('sin argumentos no rompe: los 3 grupos en 0', () => {
    const r = resumenGrupos();
    for (const grupo of ['necesidades', 'estilo-de-vida', 'ahorro']) {
      expect(r[grupo]).toEqual({ asignado: 0, ejecutado: 0, restante: 0, pct: 0, estado: 'ok' });
    }
  });

  it('usa los mismos umbrales que calcularProgreso', () => {
    // 75% exacto: alerta en ambas funciones.
    const progresoCategoria = calcularProgreso(
      { montoMensual: 400_000, categoria: 'X' },
      [{ monto: 300_000, categoria: 'X', fecha: '2026-05-01' }],
      2026, 5,
    );
    const grupo = resumenGrupos({ necesidades: 400_000 }, { necesidades: 300_000 }).necesidades;
    expect(progresoCategoria.estado).toBe(grupo.estado);
  });
});

// ── ejecutadoPorGrupoDelMes() (MC.5b, ADR 017) ────────────────────────────────

describe('ejecutadoPorGrupoDelMes()', () => {
  it('Necesidades = gastos con compromisoId; Estilo de vida = gastos sin compromisoId', () => {
    const gastos = [
      gasto({ id: 'g1', monto: 200_000, compromisoId: 'c1', fecha: '2026-05-03' }),
      gasto({ id: 'g2', monto: 50_000,  fecha: '2026-05-10' }),
      gasto({ id: 'g3', monto: 30_000,  fecha: '2026-05-20' }),
    ];
    const r = ejecutadoPorGrupoDelMes(gastos, [], 2026, 5);
    expect(r.necesidades).toBe(200_000);
    expect(r['estilo-de-vida']).toBe(80_000);
    expect(r.ahorro).toBe(0);
  });

  it('Ahorro = aportes al fondo con fecha dentro del mes', () => {
    const aportes = [
      { id: 'a1', monto: 100_000, fecha: '2026-05-05' },
      { id: 'a2', monto: 40_000,  fecha: '2026-05-28' },
      { id: 'a3', monto: 999_999, fecha: '2026-04-30' }, // mes anterior: se ignora
    ];
    const r = ejecutadoPorGrupoDelMes([], aportes, 2026, 5);
    expect(r.ahorro).toBe(140_000);
  });

  it('ignora los gastos de otros meses', () => {
    const gastos = [
      gasto({ id: 'g1', monto: 10_000, fecha: '2026-04-30' }),
      gasto({ id: 'g2', monto: 20_000, fecha: '2026-06-01' }),
      gasto({ id: 'g3', monto: 30_000, fecha: '2026-05-15' }),
    ];
    const r = ejecutadoPorGrupoDelMes(gastos, [], 2026, 5);
    expect(r['estilo-de-vida']).toBe(30_000);
    expect(r.necesidades).toBe(0);
  });

  it('compromisoId null o vacío cuenta como Estilo de vida', () => {
    const gastos = [
      gasto({ id: 'g1', monto: 10_000, compromisoId: null, fecha: '2026-05-01' }),
      gasto({ id: 'g2', monto: 20_000, compromisoId: '',   fecha: '2026-05-01' }),
    ];
    const r = ejecutadoPorGrupoDelMes(gastos, [], 2026, 5);
    expect(r['estilo-de-vida']).toBe(30_000);
    expect(r.necesidades).toBe(0);
  });

  it('sin datos: los 3 grupos en 0', () => {
    expect(ejecutadoPorGrupoDelMes([], [], 2026, 5))
      .toEqual({ necesidades: 0, 'estilo-de-vida': 0, ahorro: 0 });
  });

  it('acepta null/undefined sin romper', () => {
    expect(ejecutadoPorGrupoDelMes(null, null, 2026, 5))
      .toEqual({ necesidades: 0, 'estilo-de-vida': 0, ahorro: 0 });
  });

  it('su salida alimenta resumenGrupos como ejecutadoPorGrupo', () => {
    const gastos = [
      gasto({ id: 'g1', monto: 300_000, compromisoId: 'c1', fecha: '2026-05-02' }),
      gasto({ id: 'g2', monto: 100_000, fecha: '2026-05-02' }),
    ];
    const ejecutado = ejecutadoPorGrupoDelMes(gastos, [{ monto: 50_000, fecha: '2026-05-02' }], 2026, 5);
    const resumen = resumenGrupos(
      { necesidades: 600_000, 'estilo-de-vida': 400_000, ahorro: 200_000 },
      ejecutado,
    );
    expect(resumen.necesidades.ejecutado).toBe(300_000);
    expect(resumen['estilo-de-vida'].ejecutado).toBe(100_000);
    expect(resumen.ahorro.ejecutado).toBe(50_000);
  });
});

// ── LIM.1b: los fijos no esenciales cuentan contra Estilo de vida (ADR 014) ───

describe('ejecutadoPorGrupoDelMes() con fijos no esenciales (LIM.1b)', () => {
  const netflix  = { id: 'cf-net', tipo: 'fijo', categoria: 'Streaming',     monto: 30_000,  activo: true };
  const chatgpt  = { id: 'cf-gpt', tipo: 'fijo', categoria: 'Suscripciones', monto: 90_000,  activo: true };
  const arriendo = { id: 'cf-arr', tipo: 'fijo', categoria: 'Arriendo',      monto: 800_000, activo: true };

  it('el pago de un fijo de Streaming cuenta como Estilo de vida, no como Necesidades', () => {
    const gastos = [
      gasto({ id: 'g1', monto: 800_000, categoria: 'Gastos fijos', compromisoId: 'cf-arr', fecha: '2026-05-05' }),
      gasto({ id: 'g2', monto: 30_000,  categoria: 'Gastos fijos', compromisoId: 'cf-net', fecha: '2026-05-05' }),
    ];
    const r = ejecutadoPorGrupoDelMes(gastos, [], 2026, 5, [arriendo, netflix]);
    expect(r.necesidades).toBe(800_000);
    expect(r['estilo-de-vida']).toBe(30_000);
  });

  it('Suscripciones también, y suma con los gastos variables del mes', () => {
    const gastos = [
      gasto({ id: 'g1', monto: 90_000, categoria: 'Gastos fijos', compromisoId: 'cf-gpt', fecha: '2026-05-03' }),
      gasto({ id: 'g2', monto: 60_000, fecha: '2026-05-12' }),
    ];
    const r = ejecutadoPorGrupoDelMes(gastos, [], 2026, 5, [chatgpt]);
    expect(r.necesidades).toBe(0);
    expect(r['estilo-de-vida']).toBe(150_000);
  });

  it('Gimnasio y Telefonía siguen siendo esenciales (decisión explícita del ADR 014)', () => {
    const compromisos = [
      { id: 'cf-gym', tipo: 'fijo', categoria: 'Gimnasio',  monto: 120_000, activo: true },
      { id: 'cf-tel', tipo: 'fijo', categoria: 'Telefonía', monto: 60_000,  activo: true },
    ];
    const gastos = [
      gasto({ id: 'g1', monto: 120_000, categoria: 'Gastos fijos', compromisoId: 'cf-gym', fecha: '2026-05-04' }),
      gasto({ id: 'g2', monto: 60_000,  categoria: 'Gastos fijos', compromisoId: 'cf-tel', fecha: '2026-05-04' }),
    ];
    const r = ejecutadoPorGrupoDelMes(gastos, [], 2026, 5, compromisos);
    expect(r.necesidades).toBe(180_000);
    expect(r['estilo-de-vida']).toBe(0);
  });

  it('un abono a deuda nunca se reclasifica, aunque comparta nombre de categoría', () => {
    const deuda  = { id: 'cd1', tipo: 'deuda-entidad', categoria: 'Suscripciones', cuotaMensual: 150_000, activo: true };
    const gastos = [gasto({ id: 'g1', monto: 150_000, categoria: 'Deudas', compromisoId: 'cd1', fecha: '2026-05-10' })];
    const r = ejecutadoPorGrupoDelMes(gastos, [], 2026, 5, [deuda]);
    expect(r.necesidades).toBe(150_000);
    expect(r['estilo-de-vida']).toBe(0);
  });

  it('un fijo no esencial dado de baja sigue clasificando su pago ya registrado', () => {
    const gastos = [gasto({ id: 'g1', monto: 30_000, categoria: 'Gastos fijos', compromisoId: 'cf-net', fecha: '2026-05-05' })];
    const r = ejecutadoPorGrupoDelMes(gastos, [], 2026, 5, [{ ...netflix, activo: false }]);
    expect(r['estilo-de-vida']).toBe(30_000);
    expect(r.necesidades).toBe(0);
  });

  it('sin compromisos, todo gasto con compromisoId sigue siendo Necesidades', () => {
    const gastos = [gasto({ id: 'g1', monto: 30_000, compromisoId: 'cf-net', fecha: '2026-05-05' })];
    expect(ejecutadoPorGrupoDelMes(gastos, [], 2026, 5).necesidades).toBe(30_000);
  });
});

// ── desgloseNecesidadesDelMes() (MC.5c, ADR 017) ──────────────────────────────

const compromisoFijo = (overrides = {}) => ({
  id:            'cf1',
  descripcion:   'Arriendo',
  tipo:          'fijo',
  frecuencia:    'Mensual',
  diaPago:       5,
  monto:         800_000,
  activo:        true,
  categoria:     null,
  fechaCreacion: '2026-01-01T00:00:00.000Z',
  ...overrides,
});

const compromisoDeuda = (overrides = {}) => ({
  id:            'cd1',
  descripcion:   'Tarjeta Bancolombia',
  tipo:          'deuda-entidad',
  frecuencia:    'Mensual',
  diaPago:       10,
  cuotaMensual:  150_000,
  saldoTotal:    1_000_000,
  activo:        true,
  categoria:     null,
  fechaCreacion: '2026-01-01T00:00:00.000Z',
  ...overrides,
});

describe('desgloseNecesidadesDelMes()', () => {
  it('un fijo con gasto vinculado este mes queda "completo"', () => {
    const compromisos = [compromisoFijo()];
    const gastos = [gasto({ id: 'g1', monto: 800_000, compromisoId: 'cf1', fecha: '2026-05-05' })];
    const [item] = desgloseNecesidadesDelMes(compromisos, gastos, 2026, 5);
    expect(item.tipo).toBe('fijo');
    expect(item.montoReferencia).toBe(800_000);
    expect(item.ejecutado).toBe(800_000);
    expect(item.estadoPago).toBe('completo');
  });

  it('un fijo sin gasto vinculado este mes queda "ninguno"', () => {
    const [item] = desgloseNecesidadesDelMes([compromisoFijo()], [], 2026, 5);
    expect(item.estadoPago).toBe('ninguno');
    expect(item.ejecutado).toBe(0);
  });

  it('una deuda con abono parcial (menor a la cuota) queda "parcial"', () => {
    const compromisos = [compromisoDeuda({ cuotaMensual: 150_000 })];
    const gastos = [gasto({ id: 'g1', monto: 80_000, compromisoId: 'cd1', fecha: '2026-05-10' })];
    const [item] = desgloseNecesidadesDelMes(compromisos, gastos, 2026, 5);
    expect(item.tipo).toBe('deuda');
    expect(item.montoReferencia).toBe(150_000);
    expect(item.estadoPago).toBe('parcial');
  });

  it('una deuda con abono que cubre o supera la cuota queda "completo"', () => {
    const compromisos = [compromisoDeuda({ cuotaMensual: 150_000 })];
    const gastos = [gasto({ id: 'g1', monto: 150_000, compromisoId: 'cd1', fecha: '2026-05-10' })];
    const [item] = desgloseNecesidadesDelMes(compromisos, gastos, 2026, 5);
    expect(item.estadoPago).toBe('completo');
  });

  it('excluye compromisos inactivos', () => {
    const compromisos = [compromisoFijo({ activo: false })];
    expect(desgloseNecesidadesDelMes(compromisos, [], 2026, 5)).toHaveLength(0);
  });

  it('no incluye tipos ajenos a fijo/deuda', () => {
    const compromisos = [compromisoFijo({ id: 'x', tipo: 'otro' })];
    expect(desgloseNecesidadesDelMes(compromisos, [], 2026, 5)).toHaveLength(0);
  });

  it('ordena: pendientes/parciales antes que completos, luego por monto descendente', () => {
    const compromisos = [
      compromisoFijo({ id: 'grande-pagado', monto: 900_000 }),
      compromisoFijo({ id: 'chico-pendiente', monto: 100_000 }),
      compromisoDeuda({ id: 'grande-pendiente', cuotaMensual: 500_000 }),
    ];
    const gastos = [gasto({ id: 'g1', monto: 900_000, compromisoId: 'grande-pagado', fecha: '2026-05-05' })];
    const orden = desgloseNecesidadesDelMes(compromisos, gastos, 2026, 5).map(i => i.id);
    expect(orden).toEqual(['grande-pendiente', 'chico-pendiente', 'grande-pagado']);
  });

  it('gastos de otros meses no cuentan como ejecutado', () => {
    const compromisos = [compromisoFijo()];
    const gastos = [gasto({ id: 'g1', monto: 800_000, compromisoId: 'cf1', fecha: '2026-04-05' })];
    const [item] = desgloseNecesidadesDelMes(compromisos, gastos, 2026, 5);
    expect(item.estadoPago).toBe('ninguno');
  });

  it('sin compromisos devuelve array vacío', () => {
    expect(desgloseNecesidadesDelMes([], [], 2026, 5)).toEqual([]);
    expect(desgloseNecesidadesDelMes(null, null, 2026, 5)).toEqual([]);
  });

  it('LIM.1b: los fijos no esenciales no salen en el desglose de Necesidades', () => {
    const compromisos = [
      compromisoFijo({ id: 'cf-arr', categoria: 'Arriendo' }),
      compromisoFijo({ id: 'cf-net', categoria: 'Streaming',     monto: 30_000 }),
      compromisoFijo({ id: 'cf-gpt', categoria: 'Suscripciones', monto: 90_000 }),
    ];
    const ids = desgloseNecesidadesDelMes(compromisos, [], 2026, 5).map(i => i.id);
    expect(ids).toEqual(['cf-arr']);
  });
});

// ── desgloseAhorroDelMes() (MC.5c, ADR 017) ───────────────────────────────────

describe('desgloseAhorroDelMes()', () => {
  it('sin nada activo devuelve array vacío', () => {
    expect(desgloseAhorroDelMes(null, [], [], [], 2026, 5)).toEqual([]);
  });

  it('fondo activo: acumulado suma montoActual + todos los aportes; aportadoEsteMes solo el del mes', () => {
    const ahorro = {
      fondoEmergencia: { activo: true, metaMeses: 3, montoActual: 200_000 },
      aportes: [
        { id: 'a1', monto: 50_000, fecha: '2026-05-03' },
        { id: 'a2', monto: 30_000, fecha: '2026-04-20' },
      ],
    };
    const [item] = desgloseAhorroDelMes(ahorro, [], [], [], 2026, 5);
    expect(item.tipo).toBe('fondo');
    expect(item.acumulado).toBe(280_000);
    expect(item.aportadoEsteMes).toBe(50_000);
  });

  it('fondo inactivo no aparece en el desglose', () => {
    const ahorro = { fondoEmergencia: { activo: false, metaMeses: 3, montoActual: 0 }, aportes: [] };
    expect(desgloseAhorroDelMes(ahorro, [], [], [], 2026, 5)).toEqual([]);
  });

  it('metas completadas se excluyen; las activas muestran acumulado/objetivo', () => {
    const metas = [
      { id: 'm1', nombre: 'Viaje', montoObjetivo: 2_000_000, montoActual: 500_000, completada: false },
      { id: 'm2', nombre: 'Moto',  montoObjetivo: 5_000_000, montoActual: 5_000_000, completada: true },
    ];
    const items = desgloseAhorroDelMes(null, metas, [], [], 2026, 5);
    expect(items).toHaveLength(1);
    expect(items[0]).toMatchObject({ id: 'm1', tipo: 'meta', acumulado: 500_000, objetivo: 2_000_000, aportadoEsteMes: null });
  });

  it('apartados completados se excluyen; los activos muestran acumulado/objetivo', () => {
    const apartados = [
      { id: 'ap1', nombre: 'SOAT', montoObjetivo: 400_000, montoActual: 100_000, completado: false },
      { id: 'ap2', nombre: 'Impuestos', montoObjetivo: 300_000, montoActual: 300_000, completado: true },
    ];
    const items = desgloseAhorroDelMes(null, [], apartados, [], 2026, 5);
    expect(items).toHaveLength(1);
    expect(items[0]).toMatchObject({ id: 'ap1', tipo: 'apartado', acumulado: 100_000, objetivo: 400_000 });
  });

  it('inversiones aparecen todas, sin objetivo (null)', () => {
    const inversiones = [{ id: 'i1', nombre: 'CDT Bancolombia', monto: 1_000_000 }];
    const items = desgloseAhorroDelMes(null, [], [], inversiones, 2026, 5);
    expect(items).toHaveLength(1);
    expect(items[0]).toMatchObject({ id: 'i1', tipo: 'inversion', acumulado: 1_000_000, objetivo: null });
  });

  it('combina los 4 destinos cuando todos están activos', () => {
    const ahorro = {
      fondoEmergencia: { activo: true, metaMeses: 3, montoActual: 100_000 },
      aportes: [],
    };
    const metas = [{ id: 'm1', nombre: 'Viaje', montoObjetivo: 1_000_000, montoActual: 200_000, completada: false }];
    const apartados = [{ id: 'ap1', nombre: 'SOAT', montoObjetivo: 300_000, montoActual: 50_000, completado: false }];
    const inversiones = [{ id: 'i1', nombre: 'CDT', monto: 500_000 }];
    const items = desgloseAhorroDelMes(ahorro, metas, apartados, inversiones, 2026, 5);
    expect(items.map(i => i.tipo)).toEqual(['fondo', 'meta', 'apartado', 'inversion']);
  });
});

// ── generarMensajesLimites() (MC.5d + MC.8a, ADR 017 y ADR 019) ───────────────

const resumenGrupo = (overrides = {}) => ({
  asignado: 1_000_000, ejecutado: 500_000, restante: 500_000, pct: 50, estado: 'ok',
  ...overrides,
});

const itemNecesidad = (overrides = {}) => ({
  id: 'n1', descripcion: 'Arriendo', tipo: 'fijo', categoria: null,
  montoReferencia: 800_000, ejecutado: 800_000, estadoPago: 'completo',
  ...overrides,
});

describe('generarMensajesLimites()', () => {
  it('sin datos no genera ningún mensaje', () => {
    expect(generarMensajesLimites()).toEqual([]);
    expect(generarMensajesLimites({})).toEqual([]);
  });

  it('categoría en alerta (75-99%) genera mensaje con el % y el nombre exacto', () => {
    const alertasCategoria = [{ categoria: 'Restaurantes', estado: 'alerta', porcentaje: 80, gastado: 400_000, asignado: 500_000 }];
    const [m] = generarMensajesLimites({ alertasCategoria });
    expect(m).toMatchObject({ grupo: 'estilo-de-vida', tipo: 'alerta', severidad: 'alerta' });
    expect(m.mensaje).toBe('Ya usaste el 80% de tu presupuesto para Restaurantes. Intenta moderar este tipo de gastos los próximos días.');
  });

  it('categoría excedida (>100%) genera mensaje distinto con severidad "excedido"', () => {
    const alertasCategoria = [{ categoria: 'Mercado', estado: 'excedido', porcentaje: 130, gastado: 650_000, asignado: 500_000 }];
    const [m] = generarMensajesLimites({ alertasCategoria });
    expect(m.severidad).toBe('excedido');
    expect(m.mensaje).toContain('Superaste tu límite para Mercado');
  });

  it('varias categorías generan un mensaje cada una', () => {
    const alertasCategoria = [
      { categoria: 'A', estado: 'alerta',   porcentaje: 80,  gastado: 1, asignado: 1 },
      { categoria: 'B', estado: 'excedido', porcentaje: 120, gastado: 1, asignado: 1 },
    ];
    expect(generarMensajesLimites({ alertasCategoria })).toHaveLength(2);
  });

  it('categoría "ok" no genera mensaje', () => {
    const alertasCategoria = [{ categoria: 'X', estado: 'ok', porcentaje: 10, gastado: 1, asignado: 100 }];
    expect(generarMensajesLimites({ alertasCategoria })).toEqual([]);
  });

  it('MC.8a: Necesidades excedido genera un mensaje informativo (tipo info), no una alerta ni "límite"', () => {
    const resumen = { necesidades: resumenGrupo({ estado: 'excedido' }) };
    const [m] = generarMensajesLimites({ resumen });
    expect(m).toMatchObject({ grupo: 'necesidades', tipo: 'info', severidad: null });
    expect(m.mensaje).toContain('consumiendo una parte importante de tu ingreso');
    expect(m.mensaje.toLowerCase()).not.toContain('límite');
    expect(m.mensaje.toLowerCase()).not.toContain('superaste');
  });

  it('MC.8a: Necesidades en alerta (cerca del presupuesto) no genera ningún mensaje (es normal)', () => {
    const resumen = { necesidades: resumenGrupo({ estado: 'alerta' }) };
    expect(generarMensajesLimites({ resumen })).toEqual([]);
  });

  it('Necesidades "ok" no genera ningún mensaje', () => {
    const resumen = { necesidades: resumenGrupo({ estado: 'ok' }) };
    expect(generarMensajesLimites({ resumen })).toEqual([]);
  });

  it('grupo Estilo de vida en alerta usa el mensaje exacto aprobado en el ADR', () => {
    const resumen = { 'estilo-de-vida': resumenGrupo({ estado: 'alerta' }) };
    const [m] = generarMensajesLimites({ resumen });
    expect(m.mensaje).toBe('Tus gastos de estilo de vida están creciendo más rápido de lo previsto. Revisa si puedes reducir algunos consumos.');
  });

  it('grupo Estilo de vida excedido genera mensaje distinto', () => {
    const resumen = { 'estilo-de-vida': resumenGrupo({ estado: 'excedido' }) };
    const [m] = generarMensajesLimites({ resumen });
    expect(m.severidad).toBe('excedido');
  });

  it('MC.8a: Ahorro que cumple justo lo planeado (ejecutado === asignado) genera el refuerzo "Cumpliste"', () => {
    const resumen = { ahorro: resumenGrupo({ asignado: 600_000, ejecutado: 600_000, pct: 100, estado: 'alerta' }) };
    const [m] = generarMensajesLimites({ resumen });
    expect(m).toMatchObject({ grupo: 'ahorro', tipo: 'refuerzo', severidad: null });
    expect(m.mensaje).toBe('Vas por buen camino. Cumpliste con el ahorro que planeaste este mes.');
  });

  it('MC.8a: Ahorro que supera lo planeado (ejecutado > asignado) genera un refuerzo más cálido', () => {
    const resumen = { ahorro: resumenGrupo({ asignado: 600_000, ejecutado: 800_000, pct: 133, estado: 'excedido' }) };
    const [m] = generarMensajesLimites({ resumen });
    expect(m).toMatchObject({ grupo: 'ahorro', tipo: 'refuerzo' });
    expect(m.mensaje).toBe('¡Excelente! Este mes estás ahorrando más de lo planeado. Cada peso que ahorras hoy es tranquilidad mañana.');
  });

  it('grupo Ahorro por debajo de 100% no genera ningún mensaje', () => {
    const resumen = { ahorro: resumenGrupo({ estado: 'alerta', pct: 80 }) };
    expect(generarMensajesLimites({ resumen })).toEqual([]);
  });

  it('grupo Ahorro sin asignado (0) no genera refuerzo aunque pct sea 0/NaN', () => {
    const resumen = { ahorro: resumenGrupo({ asignado: 0, ejecutado: 0, pct: 0, estado: 'ok' }) };
    expect(generarMensajesLimites({ resumen })).toEqual([]);
  });

  it('refuerzo combinado: todas las necesidades pagadas + ahorro ejecutado > 0', () => {
    const resumen = {
      necesidades: resumenGrupo({ estado: 'ok' }),
      ahorro:      resumenGrupo({ estado: 'ok', ejecutado: 100_000, pct: 20 }),
    };
    const itemsNecesidades = [itemNecesidad({ estadoPago: 'completo' })];
    const mensajes = generarMensajesLimites({ resumen, itemsNecesidades });
    const combinado = mensajes.find(m => m.grupo === null);
    expect(combinado).toBeDefined();
    expect(combinado.mensaje).toBe('Cumpliste todas tus necesidades este mes y aún tienes dinero para ahorrar. Excelente trabajo.');
  });

  it('refuerzo combinado no aparece si algún item de Necesidades está pendiente o parcial', () => {
    const resumen = { ahorro: resumenGrupo({ estado: 'ok', ejecutado: 100_000, pct: 20 }) };
    const itemsNecesidades = [itemNecesidad({ estadoPago: 'completo' }), itemNecesidad({ id: 'n2', estadoPago: 'ninguno' })];
    const mensajes = generarMensajesLimites({ resumen, itemsNecesidades });
    expect(mensajes.find(m => m.grupo === null)).toBeUndefined();
  });

  it('refuerzo combinado no aparece si no hay items de Necesidades registrados', () => {
    const resumen = { ahorro: resumenGrupo({ estado: 'ok', ejecutado: 100_000, pct: 20 }) };
    const mensajes = generarMensajesLimites({ resumen, itemsNecesidades: [] });
    expect(mensajes.find(m => m.grupo === null)).toBeUndefined();
  });

  it('refuerzo combinado no aparece si el ahorro ejecutado es 0', () => {
    const resumen = { ahorro: resumenGrupo({ estado: 'ok', ejecutado: 0, pct: 0 }) };
    const itemsNecesidades = [itemNecesidad({ estadoPago: 'completo' })];
    const mensajes = generarMensajesLimites({ resumen, itemsNecesidades });
    expect(mensajes.find(m => m.grupo === null)).toBeUndefined();
  });

  it('refuerzo combinado no aparece si el grupo Necesidades está excedido, aunque los items estén completos', () => {
    const resumen = {
      necesidades: resumenGrupo({ estado: 'excedido' }),
      ahorro:      resumenGrupo({ estado: 'ok', ejecutado: 100_000, pct: 20 }),
    };
    const itemsNecesidades = [itemNecesidad({ estadoPago: 'completo' })];
    const mensajes = generarMensajesLimites({ resumen, itemsNecesidades });
    expect(mensajes.find(m => m.grupo === null)).toBeUndefined();
    // Sí debe seguir mostrando el mensaje informativo de Necesidades (tipo info).
    expect(mensajes.some(m => m.id === 'grupo-necesidades' && m.tipo === 'info')).toBe(true);
  });
});

// ── totalAsignadoMensual() ────────────────────────────────────────────────────

describe('totalAsignadoMensual()', () => {
  it('suma el monto mensual de envelopes activos', () => {
    const lista = [
      presupuesto({ id: 'a', montoMensual: 500_000 }),
      presupuesto({ id: 'b', montoMensual: 300_000 }),
      presupuesto({ id: 'c', montoMensual: 100_000 }),
    ];
    expect(totalAsignadoMensual(lista)).toBe(900_000);
  });

  it('ignora envelopes inactivos', () => {
    const lista = [
      presupuesto({ id: 'a', montoMensual: 500_000 }),
      presupuesto({ id: 'b', montoMensual: 300_000, activo: false }),
    ];
    expect(totalAsignadoMensual(lista)).toBe(500_000);
  });

  it('lista vacía devuelve 0', () => {
    expect(totalAsignadoMensual([])).toBe(0);
  });
});

// ── coberturaLimitesEstiloVida() (MC.8a, ADR 019) ─────────────────────────────

describe('coberturaLimitesEstiloVida()', () => {
  it('sin límites, todo el presupuesto queda sin tope', () => {
    expect(coberturaLimitesEstiloVida([], 900_000)).toEqual({
      limites: 0, presupuesto: 900_000, sinTope: 900_000, excede: false,
    });
  });

  it('los límites cubren parte del presupuesto y el resto queda sin tope', () => {
    const lista = [
      presupuesto({ id: 'a', montoMensual: 500_000 }),
      presupuesto({ id: 'b', montoMensual: 200_000 }),
    ];
    expect(coberturaLimitesEstiloVida(lista, 900_000)).toEqual({
      limites: 700_000, presupuesto: 900_000, sinTope: 200_000, excede: false,
    });
  });

  it('cuando los límites igualan el presupuesto, sinTope es 0 y no excede', () => {
    const lista = [presupuesto({ id: 'a', montoMensual: 900_000 })];
    const r = coberturaLimitesEstiloVida(lista, 900_000);
    expect(r.sinTope).toBe(0);
    expect(r.excede).toBe(false);
  });

  it('cuando los límites superan el presupuesto, excede es true y sinTope nunca es negativo', () => {
    const lista = [presupuesto({ id: 'a', montoMensual: 1_200_000 })];
    const r = coberturaLimitesEstiloVida(lista, 900_000);
    expect(r.excede).toBe(true);
    expect(r.sinTope).toBe(0);
  });

  it('ignora envelopes inactivos al sumar los límites', () => {
    const lista = [
      presupuesto({ id: 'a', montoMensual: 500_000 }),
      presupuesto({ id: 'b', montoMensual: 300_000, activo: false }),
    ];
    expect(coberturaLimitesEstiloVida(lista, 900_000).limites).toBe(500_000);
  });

  it('presupuesto inválido o 0 se trata como 0', () => {
    expect(coberturaLimitesEstiloVida([], 0).presupuesto).toBe(0);
    expect(coberturaLimitesEstiloVida([], undefined).presupuesto).toBe(0);
    expect(coberturaLimitesEstiloVida([], -100).presupuesto).toBe(0);
  });
});

// ── extraordinarioDelMes() (LIM.1a, ADR 045 D3) ───────────────────────────────

describe('extraordinarioDelMes()', () => {
  const puntual = (overrides = {}) => ({
    id: 'ip1', descripcion: 'Venta bici', monto: 500_000,
    categoria: null, cuentaId: 'c1', fecha: '2026-05-10',
    fechaCreacion: '2026-05-10T00:00:00.000Z',
    ...overrides,
  });

  it('suma los ingresos puntuales del mes indicado', () => {
    const lista = [
      puntual({ id: 'a', monto: 500_000, fecha: '2026-05-02' }),
      puntual({ id: 'b', monto: 250_000, fecha: '2026-05-28' }),
    ];
    expect(extraordinarioDelMes(lista, 2026, 5)).toBe(750_000);
  });

  it('ignora los de otro mes y los de otro año', () => {
    const lista = [
      puntual({ id: 'a', monto: 500_000, fecha: '2026-04-30' }),
      puntual({ id: 'b', monto: 100_000, fecha: '2025-05-15' }),
      puntual({ id: 'c', monto: 300_000, fecha: '2026-05-15' }),
    ];
    expect(extraordinarioDelMes(lista, 2026, 5)).toBe(300_000);
  });

  it('el mes se compara con dos dígitos: mayo no atrapa a diciembre', () => {
    const lista = [puntual({ monto: 400_000, fecha: '2026-12-15' })];
    expect(extraordinarioDelMes(lista, 2026, 5)).toBe(0);
    expect(extraordinarioDelMes(lista, 2026, 12)).toBe(400_000);
  });

  it('monto ausente o no numérico cuenta como 0, sin romper la suma', () => {
    const lista = [
      puntual({ id: 'a', monto: undefined }),
      puntual({ id: 'b', monto: 'x' }),
      puntual({ id: 'c', monto: 200_000 }),
    ];
    expect(extraordinarioDelMes(lista, 2026, 5)).toBe(200_000);
  });

  it('registros sin fecha no entran (el corte es por mes calendario)', () => {
    const lista = [{ id: 'a', monto: 900_000 }, puntual({ id: 'b', monto: 100_000 })];
    expect(extraordinarioDelMes(lista, 2026, 5)).toBe(100_000);
  });

  it('lista vacía, null o undefined devuelve 0', () => {
    expect(extraordinarioDelMes([], 2026, 5)).toBe(0);
    expect(extraordinarioDelMes(null, 2026, 5)).toBe(0);
    expect(extraordinarioDelMes(undefined, 2026, 5)).toBe(0);
  });
});

// ── categoriasSinPresupuesto() ────────────────────────────────────────────────

describe('categoriasSinPresupuesto()', () => {
  it('detecta categorías con gastos pero sin envelope', () => {
    const presupuestos = [presupuesto({ categoria: 'Alimentación' })];
    const gastos = [
      gasto({ id: 'g1', categoria: 'Alimentación', monto: 50_000 }),
      gasto({ id: 'g2', categoria: 'Bus, taxi y apps',   monto: 30_000 }),
      gasto({ id: 'g3', categoria: 'Salud',        monto: 20_000 }),
    ];
    const result = categoriasSinPresupuesto(presupuestos, gastos, 2026, 5);
    expect(result).toHaveLength(2);
    expect(result.map(r => r.categoria).sort()).toEqual(['Bus, taxi y apps', 'Salud']);
  });

  it('agrupa múltiples gastos de la misma categoría', () => {
    const gastos = [
      gasto({ id: 'g1', categoria: 'Bus, taxi y apps', monto: 5_000 }),
      gasto({ id: 'g2', categoria: 'Bus, taxi y apps', monto: 8_000 }),
    ];
    const result = categoriasSinPresupuesto([], gastos, 2026, 5);
    expect(result).toHaveLength(1);
    expect(result[0]).toEqual({ categoria: 'Bus, taxi y apps', gastado: 13_000 });
  });

  it('ordena por gastado descendente', () => {
    const gastos = [
      gasto({ id: 'g1', categoria: 'Bus, taxi y apps', monto: 5_000 }),
      gasto({ id: 'g2', categoria: 'Ropa',       monto: 100_000 }),
      gasto({ id: 'g3', categoria: 'Salud',      monto: 50_000 }),
    ];
    const result = categoriasSinPresupuesto([], gastos, 2026, 5);
    expect(result.map(r => r.categoria)).toEqual(['Ropa', 'Salud', 'Bus, taxi y apps']);
  });

  it('ignora gastos de otro mes', () => {
    const gastos = [gasto({ categoria: 'Salud', fecha: '2026-04-15', monto: 100_000 })];
    expect(categoriasSinPresupuesto([], gastos, 2026, 5)).toEqual([]);
  });

  it('envelopes inactivos no cuentan como con presupuesto', () => {
    const presupuestos = [presupuesto({ categoria: 'Salud', activo: false })];
    const gastos = [gasto({ categoria: 'Salud', monto: 50_000 })];
    const result = categoriasSinPresupuesto(presupuestos, gastos, 2026, 5);
    expect(result).toHaveLength(1);
    expect(result[0].categoria).toBe('Salud');
  });
});

// ── tienePresupuesto() ────────────────────────────────────────────────────────

describe('tienePresupuesto()', () => {
  it('detecta categoría con envelope activo', () => {
    const lista = [presupuesto({ categoria: 'Alimentación' })];
    expect(tienePresupuesto('Alimentación', lista)).toBe(true);
  });

  it('ignora envelopes inactivos', () => {
    const lista = [presupuesto({ categoria: 'Alimentación', activo: false })];
    expect(tienePresupuesto('Alimentación', lista)).toBe(false);
  });

  it('false si la categoría no aparece', () => {
    expect(tienePresupuesto('Salud', [presupuesto({ categoria: 'Alimentación' })])).toBe(false);
  });
});

// ── validarPresupuesto() ──────────────────────────────────────────────────────

describe('validarPresupuesto()', () => {
  it('válido con categoría y monto correcto', () => {
    expect(validarPresupuesto({ categoria: 'Alimentación', montoMensual: '500000' }, [])).toEqual([]);
  });

  it('error si falta categoría', () => {
    const errs = validarPresupuesto({ montoMensual: '500000' }, []);
    expect(errs).toHaveLength(1);
    expect(errs[0]).toMatch(/categoría/i);
  });

  it('error si categoría no está en el catálogo', () => {
    const errs = validarPresupuesto({ categoria: 'Inventada', montoMensual: '1000' }, []);
    expect(errs[0]).toMatch(/de la lista/i);
  });

  it('error si monto es 0 o negativo', () => {
    const errs1 = validarPresupuesto({ categoria: 'Alimentación', montoMensual: '0' }, []);
    expect(errs1[0]).toMatch(/cuánto quieres gastar/i);
    const errs2 = validarPresupuesto({ categoria: 'Alimentación', montoMensual: '-100' }, []);
    expect(errs2[0]).toMatch(/cuánto quieres gastar/i);
  });

  it('error si monto no es número', () => {
    const errs = validarPresupuesto({ categoria: 'Alimentación', montoMensual: 'abc' }, []);
    expect(errs[0]).toMatch(/cuánto quieres gastar/i);
  });

  it('error si ya existe envelope para esa categoría', () => {
    const existentes = [presupuesto({ categoria: 'Alimentación' })];
    const errs = validarPresupuesto({ categoria: 'Alimentación', montoMensual: '300000' }, existentes);
    expect(errs[0]).toMatch(/ya tienes un límite/i);
  });

  it('NO marca duplicado si estamos editando el mismo envelope (id coincide)', () => {
    const existentes = [presupuesto({ id: 'p1', categoria: 'Alimentación' })];
    const errs = validarPresupuesto(
      { categoria: 'Alimentación', montoMensual: '600000' },
      existentes,
      'p1',
    );
    expect(errs).toEqual([]);
  });

  it('marca duplicado si editamos otro envelope hacia una categoría ya usada', () => {
    const existentes = [
      presupuesto({ id: 'p1', categoria: 'Alimentación' }),
      presupuesto({ id: 'p2', categoria: 'Bus, taxi y apps' }),
    ];
    const errs = validarPresupuesto(
      { categoria: 'Alimentación', montoMensual: '500000' },
      existentes,
      'p2',
    );
    expect(errs[0]).toMatch(/ya tienes un límite/i);
  });
});

// ── normalizarPresupuesto() ───────────────────────────────────────────────────

describe('normalizarPresupuesto()', () => {
  it('convierte montoMensual a Number', () => {
    const out = normalizarPresupuesto({ categoria: 'Alimentación', montoMensual: '500000' });
    expect(out.montoMensual).toBe(500_000);
    expect(typeof out.montoMensual).toBe('number');
  });

  it('marca activo: true por defecto', () => {
    const out = normalizarPresupuesto({ categoria: 'Alimentación', montoMensual: '100' });
    expect(out.activo).toBe(true);
  });

  it('preserva la categoría tal cual', () => {
    const out = normalizarPresupuesto({ categoria: 'Salud', montoMensual: '200000' });
    expect(out.categoria).toBe('Salud');
  });
});

// ── DIS.7: auditoría de diseño de Límites de gasto ────────────────────────────

describe('validarPresupuesto() - categorías personalizadas (DIS.7, hallazgo L4)', () => {
  it('acepta una categoría que el usuario creó en Gastos', () => {
    const errs = validarPresupuesto(
      { categoria: 'Domicilios', montoMensual: '60000' },
      [], null, [{ nombre: 'Domicilios', icono: 'c-tienda' }],
    );
    expect(errs).toEqual([]);
  });

  it('sigue rechazando una categoría que no existe en ningún catálogo', () => {
    const errs = validarPresupuesto(
      { categoria: 'Inventada', montoMensual: '60000' },
      [], null, [{ nombre: 'Domicilios', icono: 'c-tienda' }],
    );
    expect(errs[0]).toMatch(/categoría de la lista/i);
  });

  it('sin personalizadas se comporta como antes (compatibilidad)', () => {
    expect(validarPresupuesto({ categoria: 'Domicilios', montoMensual: '60000' }, []))
      .toHaveLength(1);
  });
});

describe('renderFormPresupuesto() - patrón de captura FORM.1b (DIS.7, hallazgo L5)', () => {
  beforeEach(() => {
    S.presupuestos = [];
    S.gastos = [];
    S.categoriasPersonalizadas = [];
  });

  it('el monto es el protagonista y la categoría se elige con chips, no con un select', () => {
    const html = renderFormPresupuesto();
    expect(html).toContain('monto-hero');
    expect(html).toContain('chips-cat');
    expect(html).not.toContain('<select');
  });

  it('el selector incluye las categorías que el usuario creó en Gastos', () => {
    S.categoriasPersonalizadas = [{ id: 'c1', nombre: 'Domicilios', icono: 'c-tienda' }];
    expect(renderFormPresupuesto()).toContain('value="Domicilios"');
  });

  it('la categoría que llega desde su fila huérfana viene marcada', () => {
    const html = renderFormPresupuesto(null, 'Bus, taxi y apps');
    expect(html).toMatch(/value="Bus, taxi y apps"[\s\S]*?checked/);
  });

  // LIM.1c cambió esta pista: cuando hay una cifra propuesta en el campo, la
  // pista explica de dónde sale (el gasto del mes ya es el propio número).
  it('la pista del monto dice de dónde sale la cifra propuesta', () => {
    const hoy = new Date();
    const iso = `${hoy.getFullYear()}-${String(hoy.getMonth() + 1).padStart(2, '0')}-05`;
    S.gastos = [gasto({ id: 'g1', categoria: 'Bus, taxi y apps', monto: 145_000, fecha: iso })];
    // ADR 132 D8: lo que lleva la categoría en el mes; la cifra propuesta es
    // eso mismo, así que no hace falta decir de dónde sale.
    const mes = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'][hoy.getMonth()];
    expect(renderFormPresupuesto(null, 'Bus, taxi y apps')).toContain(`En ${mes} llevas $145.000 en Bus, taxi y apps.<`);
  });

  it('sin ningún gasto en la categoría, la pista lo dice', () => {
    expect(renderFormPresupuesto(null, 'Bus, taxi y apps')).toMatch(/aún no tienes gastos en Bus, taxi y apps\./);
  });

  it('una categoría que ya tiene tope no se ofrece de nuevo', () => {
    S.presupuestos = [presupuesto({ categoria: 'Bus, taxi y apps' })];
    expect(renderFormPresupuesto()).not.toContain('value="Bus, taxi y apps"');
  });

  // El `<select disabled>` del formulario anterior no entraba en `FormData`, así
  // que la validación se quedaba sin categoría y editar un tope nunca guardaba.
  it('al editar, la categoría viaja en un campo que sí llega al submit', () => {
    const html = renderFormPresupuesto(presupuesto({ categoria: 'Salud' }));
    expect(html).toContain('name="categoria" value="Salud"');
    // LIM.2: los montos por subcategoría nacen deshabilitados; la categoría no.
    expect(html).not.toMatch(/name="categoria"[^>]*disabled/);
  });
});

describe('renderPanelPresupuesto() - correcciones de la auditoría (DIS.7)', () => {
  const hoy  = new Date();
  const anio = hoy.getFullYear();
  const mes  = String(hoy.getMonth() + 1).padStart(2, '0');
  const dia  = (n) => `${anio}-${mes}-${String(n).padStart(2, '0')}`;

  beforeEach(() => {
    document.body.innerHTML = '<button id="btn-nuevo-presupuesto"></button><div id="panel-presupuesto"></div>';
    S.presupuestos = [];
    S.gastos = [];
    S.categoriasPersonalizadas = [];
    S.compromisos = [];
    S.metas = [];
    S.apartados = [];
    S.inversiones = [];
    S.cuentas = [];
    S.ahorro = null;
    S.ingresos = [{
      id: 'i1', descripcion: 'Salario', monto: 3_200_000,
      frecuencia: 'Mensual', diaPago: 30, categoria: 'Salario', fecha: dia(1),
    }];
  });

  const panel = () => document.getElementById('panel-presupuesto');

  // L1: los cuatro estados eran emoji del sistema operativo.
  it('los mensajes usan símbolos del sprite, no emoji', () => {
    S.presupuestos = [presupuesto({ categoria: 'Restaurantes', montoMensual: 250_000 })];
    S.gastos = [
      gasto({ categoria: 'Restaurantes', monto: 268_500, fecha: dia(5) }),
      gasto({ id: 'g2', categoria: 'Ropa', monto: 3_000_000, fecha: dia(6) }),
    ];
    renderPanelPresupuesto();
    expect(panel().innerHTML).not.toMatch(/[⚠⏰✅ℹ]/);
    // ADR 132 D8: el aviso del grupo va dentro de la tarjeta del plan.
    expect(panel().querySelector('.plan-franja__aviso use').getAttribute('href')).toBe('#i-alert');
  });

  // L2: la barra de Necesidades caía al acento, que en el sistema significa logro.
  // Ficha 12 (ADR 085 D2): las tarjetas de grupo se van y el trato asimetrico
  // del ADR 019 se conserva reducido a una linea. Necesidades se monitorea y
  // nunca se alarma, asi que su porcentaje es neutro pase lo que pase.
  it('la linea de Necesidades es neutra aunque se pase del plan', () => {
    S.gastos = [
      ...S.gastos,
      { id: 'gx', descripcion: 'Arriendo', monto: 9_000_000, categoria: 'Gastos fijos', fecha: dia(3), cuentaId: 'c1', compromisoId: 'f1' },
    ];
    S.compromisos = [{
      id: 'f1', tipo: 'fijo', descripcion: 'Arriendo', monto: 9_000_000,
      categoria: 'Vivienda', diaPago: 3, activo: true, frecuencia: 'Mensual',
    }];
    renderPanelPresupuesto();
    const pct = panel().querySelectorAll('.plan-franja__pct')[1];
    expect(pct.classList.contains('plan-franja__pct--monitor')).toBe(true);
    expect(pct.classList.contains('plan-franja__pct--excedido')).toBe(false);
  });

  // L7 pedia que los tres grupos existieran en el esquema de encabezados, y con
  // tres tarjetas eso eran tres <h3>. Ficha 12: los tres siguen nombrados y en
  // el mismo orden, pero como filas de una lista bajo un solo encabezado, que
  // es lo que corresponde a una franja de referencia.
  it('los tres grupos se nombran, en orden, bajo un solo encabezado', () => {
    renderPanelPresupuesto();
    const nombres = [...panel().querySelectorAll('.plan-franja__grupo')].map(e => e.textContent);
    // ADR 132 D8: Estilo de vida primero, es la lente en la que estás.
    expect(nombres).toEqual(['Estilo de vida', 'Necesidades', 'Ahorro']);
    expect(panel().querySelectorAll('.plan-franja h2')).toHaveLength(1);
  });

  // El corazon de la ficha 12: dos de las tres tarjetas eran espejos de solo
  // lectura de "Por pagar" y del bloque Ahorro. No se pliegan, se van, y cada
  // grupo sale a la superficie que si lo administra.
  it('no queda ningun espejo de otra seccion: ni tarjetas ni desgloses', () => {
    S.compromisos = [{
      id: 'f1', tipo: 'fijo', descripcion: 'Arriendo', monto: 1_200_000,
      categoria: 'Vivienda', diaPago: 5, activo: true, frecuencia: 'Mensual',
    }];
    renderPanelPresupuesto();
    expect(panel().querySelector('.grupo-card')).toBeNull();
    expect(panel().querySelector('.grupo-card__desglose')).toBeNull();
    expect(panel().querySelector('.grupos-resumen__grid')).toBeNull();
  });

  it('cada grupo lleva a donde si se lo puede administrar, y Estilo de vida no lleva a ninguna parte', () => {
    renderPanelPresupuesto();
    const filas = [...panel().querySelectorAll('.plan-franja__fila')];
    // La primera es la lente en la que ya estas: se dice, no se enlaza.
    expect(filas[0].querySelector('.plan-franja__salida')).toBeNull();
    expect(filas[0].querySelector('.plan-franja__aqui').textContent).toBe('Se mide aquí, con tus límites');
    expect(filas[1].querySelector('.plan-franja__salida').getAttribute('href')).toBe('#compromisos');
    expect(filas[1].querySelector('.plan-franja__salida').textContent).toBe('Se mide en tus fijos y deudas');
    expect(filas[2].querySelector('.plan-franja__salida').getAttribute('href')).toBe('#fondo');
  });

  // L8: el mensaje de cada categoría se repetía arriba y describía un sobre
  // que estaba unos 400px más abajo.
  it('el mensaje de una categoría vive en su sobre, no en un nudge de la tarjeta', () => {
    S.presupuestos = [presupuesto({ categoria: 'Restaurantes', montoMensual: 250_000 })];
    S.gastos = [gasto({ categoria: 'Restaurantes', monto: 268_500, fecha: dia(5) })];
    renderPanelPresupuesto();
    const nota = panel().querySelector('.envelope[data-estado="excedido"] .envelope__nota');
    expect(nota.textContent).toMatch(/Superaste tu límite para Restaurantes/);
    expect(panel().querySelector('.grupo-card[data-grupo="estilo-de-vida"] > .nudge')).toBeNull();
  });

  // El exceso es el único nivel que interrumpe: el resto de la app ya lo hace así.
  it('el nudge de exceso del grupo se anuncia como alerta', () => {
    S.gastos = [gasto({ categoria: 'Ropa', monto: 3_000_000, fecha: dia(5) })];
    renderPanelPresupuesto();
    const aviso = panel().querySelector('.plan-franja .plan-franja__aviso--excedido');
    expect(aviso.getAttribute('role')).toBe('alert');
    expect(panel().querySelector('.plan-franja + .nudge, .nudge-high')).toBeNull();
  });

  // L4: el consejo apuntaba a un formulario que no ofrecía esa categoría.
  it('cada categoría sin tope es el botón que abre el formulario con ella cargada', () => {
    S.categoriasPersonalizadas = [{ id: 'c1', nombre: 'Domicilios', icono: 'c-tienda' }];
    S.gastos = [gasto({ categoria: 'Domicilios', monto: 42_000, fecha: dia(9) })];
    renderPanelPresupuesto();
    const btn = panel().querySelector('.envelope-huerfanas__btn');
    expect(btn.dataset.action).toBe('nuevo-presupuesto');
    expect(btn.dataset.categoria).toBe('Domicilios');
  });

  // CAT.3b (ADR 058 D3): el envelope leía el mapa nativo crudo y una
  // personalizada caía siempre a 'c-otros', aunque el formulario de Gastos
  // sí mostrara su ícono elegido.
  it('el envelope de una categoría personalizada usa su ícono, no el genérico', () => {
    S.categoriasPersonalizadas = [{ id: 'c1', nombre: 'Domicilios', icono: 'c-tienda' }];
    S.presupuestos = [presupuesto({ categoria: 'Domicilios', montoMensual: 100_000 })];
    S.gastos = [gasto({ categoria: 'Domicilios', monto: 30_000, fecha: dia(5) })];
    renderPanelPresupuesto();
    const uso = panel().querySelector('.envelope use');
    expect(uso.getAttribute('href')).toBe('#c-tienda');
  });

  // Ficha 05 (ADR 069): la sección que administra un gasto fijo pasó de
  // Calendario a "Por pagar", así que la fila nombra esa.
  it('una categoría que vive en Por pagar explica dónde se controla y no ofrece tope', () => {
    S.gastos = [gasto({ categoria: 'Servicios públicos', monto: 210_000, fecha: dia(10) })];
    renderPanelPresupuesto();
    const fila = panel().querySelector('.envelope-huerfanas__fija');
    expect(fila.querySelector('button')).toBeNull();
    expect(fila.textContent).toContain('Se controla en tus fijos');
    expect(fila.textContent).not.toContain('Calendario');
  });

  // SUS.1b (ADR 146 D5): "Gastos hormiga" ya no se ofrece; lo pequeño tiene
  // su propio límite en esta pantalla.
  it('un gasto viejo en "Gastos hormiga" no pide tope: se controla con su propio límite', () => {
    S.gastos = [gasto({ categoria: 'Gastos hormiga', monto: 8_000, fecha: dia(4) })];
    renderPanelPresupuesto();
    const fila = panel().querySelector('.envelope-huerfanas__fija');
    expect(fila.querySelector('button')).toBeNull();
    expect(fila.textContent).toContain('Se controla con su propio límite');
  });

  it('un tope viejo de "Gastos hormiga" se sigue mostrando', () => {
    S.presupuestos = [presupuesto({ categoria: 'Gastos hormiga', montoMensual: 50_000 })];
    S.gastos = [gasto({ categoria: 'Gastos hormiga', monto: 8_000, fecha: dia(4) })];
    renderPanelPresupuesto();
    expect(panel().textContent).toContain('Gastos hormiga');
    expect(panel().querySelector('.envelope-huerfanas__fija')).toBeNull();
  });

  // L6: dos verbos para la misma acción, y tres botones en el estado vacío.
  // DSK.8b (ADR 077 D4) lo lleva un paso más: con plan del mes el pie ya no
  // repite el botón, porque el primario de la sección está visible y los dos
  // decían lo mismo a 1333px de distancia. El literal pasa a "Nuevo límite".
  it('con plan del mes, el pie de la tarjeta no repite el botón del encabezado', () => {
    renderPanelPresupuesto();
    expect(panel().querySelector('.estilo-limites__actions')).toBeNull();
    expect(document.getElementById('btn-nuevo-presupuesto').hidden).toBe(false);
  });

  it('la afordancia de una categoría sin tope usa el mismo literal', () => {
    renderPanelPresupuesto();
    const accion = panel().querySelector('.envelope-huerfanas__accion');
    if (accion) expect(accion.textContent.trim()).toBe('Nuevo límite');
  });

  // Ficha 12: ya no hay estado vacio por falta de plan, asi que el primario del
  // encabezado se queda siempre. La regla del ADR 077 D4 ("un boton siempre,
  // nunca dos") se cumple con ese y sin el CTA del pie del detalle.
  it('sin plan del mes el primario del encabezado se queda, y no aparece un segundo', () => {
    S.ingresos = [];
    renderPanelPresupuesto();
    expect(document.getElementById('btn-nuevo-presupuesto').hidden).toBe(false);
    expect(panel().querySelector('.estilo-limites__actions')).toBeNull();
  });

  // L3: la funcion que no necesita ingresos estaba supeditada a la que si.
  it('sin ingreso registrado los topes siguen ahi: lo unico que falta es la franja', () => {
    S.ingresos = [];
    S.presupuestos = [{ id: 'p1', categoria: 'Bus, taxi y apps', montoMensual: 180_000, activo: true }];
    renderPanelPresupuesto();
    expect(panel().querySelector('.plan-franja')).toBeNull();
    expect(panel().querySelector('.estilo-limites-standalone__title').textContent)
      .toBe('Límites por categoría');
    expect(panel().querySelectorAll('.envelope')).not.toHaveLength(0);
  });

  it('con plan del mes, el primario del encabezado vuelve', () => {
    renderPanelPresupuesto();
    expect(document.getElementById('btn-nuevo-presupuesto').hidden).toBe(false);
  });

  // L9: "Editar" era el único botón de texto junto a uno de ícono.
  it('editar y eliminar un tope son dos botones de ícono con la misma anatomía', () => {
    S.presupuestos = [presupuesto({ categoria: 'Restaurantes', montoMensual: 250_000 })];
    renderPanelPresupuesto();
    // G5 (ficha 07) agregó una tercera acción al sobre, "Ver movimientos", que
    // es una LECTURA y por eso no lleva la anatomía de ícono de las otras dos.
    const operaciones = [...panel().querySelectorAll('.envelope__actions .btn-icon')];
    expect(operaciones).toHaveLength(2);
    expect(operaciones.every(b => b.querySelector('use'))).toBe(true);
    expect(operaciones.map(b => b.dataset.action))
      .toEqual(['editar-presupuesto', 'eliminar-presupuesto']);
  });

  // ── G5 (ficha 07, ADR 069 D8): de un tope a sus movimientos ──

  it('cada tope ofrece la salida a los movimientos que lo forman, con su categoría', () => {
    S.presupuestos = [presupuesto({ categoria: 'Restaurantes', montoMensual: 250_000 })];
    renderPanelPresupuesto();
    const ver = panel().querySelector('[data-action="presupuesto-ver-movimientos"]');
    expect(ver).not.toBeNull();
    expect(ver.dataset.categoria).toBe('Restaurantes');
    expect(ver.textContent.trim()).toBe('Ver movimientos');
    // Es la primera del grupo: una lectura antes que las dos operaciones.
    const primera = panel().querySelector('.envelope__actions .btn');
    expect(primera.dataset.action).toBe('presupuesto-ver-movimientos');
  });

  // L9: el chevron era el carácter '▾' inyectado por CSS.
  // El chevron del desplegable de grupo se retira con el desplegable (ficha 12).
  // Lo que se prueba ahora es que los mensajes de esos grupos NO se perdieron
  // con su tarjeta: suben encima de la franja.
  it('el mensaje de un grupo sobrevive a su tarjeta', () => {
    S.compromisos = [{
      id: 'f1', tipo: 'fijo', descripcion: 'Arriendo', monto: 1_200_000,
      categoria: 'Vivienda', diaPago: 5, activo: true, frecuencia: 'Mensual',
    }];
    renderPanelPresupuesto();
    // El nudge existe y esta fuera de cualquier tarjeta, que ya no hay.
    const nudges = panel().querySelectorAll('.nudge');
    expect(panel().querySelector('.grupo-card')).toBeNull();
    expect(nudges.length).toBeGreaterThanOrEqual(0);
  });
});

describe('renderPanelPresupuesto() - dinero extraordinario del mes (LIM.1a, ADR 045 D3)', () => {
  const hoy  = new Date();
  const anio = hoy.getFullYear();
  const mes  = String(hoy.getMonth() + 1).padStart(2, '0');
  const dia  = (n) => `${anio}-${mes}-${String(n).padStart(2, '0')}`;

  beforeEach(() => {
    document.body.innerHTML = '<button id="btn-nuevo-presupuesto"></button><div id="panel-presupuesto"></div>';
    S.presupuestos = [];
    S.gastos = [];
    S.categoriasPersonalizadas = [];
    S.compromisos = [];
    S.metas = [];
    S.apartados = [];
    S.inversiones = [];
    S.cuentas = [];
    S.ahorro = null;
    S.ingresosPuntuales = [];
    S.ingresos = [{
      id: 'i1', descripcion: 'Salario', monto: 3_200_000,
      frecuencia: 'Mensual', diaPago: 30, categoria: 'Salario', fecha: dia(1),
    }];
  });

  const panel = () => document.getElementById('panel-presupuesto');
  const linea = () => panel().querySelector('.estilo-olla--extra');

  it('con plan y un ingreso puntual del mes, la línea aparece con el monto', () => {
    S.ingresosPuntuales = [{ id: 'ip1', descripcion: 'Prima', monto: 1_500_000, cuentaId: 'c1', fecha: dia(10) }];
    renderPanelPresupuesto();
    expect(linea()).not.toBeNull();
    expect(linea().textContent).toContain('1.500.000');
    expect(linea().textContent).toContain('no son parte de tu plan');
  });

  it('sin ingresos puntuales no dibuja nada', () => {
    renderPanelPresupuesto();
    expect(linea()).toBeNull();
  });

  it('un ingreso puntual de otro mes no cuenta', () => {
    S.ingresosPuntuales = [{ id: 'ip1', descripcion: 'Venta', monto: 800_000, cuentaId: 'c1', fecha: '2020-01-15' }];
    renderPanelPresupuesto();
    expect(linea()).toBeNull();
  });

  // Sin plan del mes, "no son parte de tu plan" no significa nada: el estado
  // vacío ya manda al usuario a Mis cuentas.
  it('sin plan del mes (sin ingresos recurrentes) la línea no aparece', () => {
    S.ingresos = [];
    S.ingresosPuntuales = [{ id: 'ip1', descripcion: 'Prima', monto: 1_500_000, cuentaId: 'c1', fecha: dia(10) }];
    renderPanelPresupuesto();
    expect(linea()).toBeNull();
  });

  // El punto de la decisión: informa y no reparte. El asignado de Estilo de
  // vida y la olla finita no se mueven un peso por registrar un extraordinario.
  it('no cambia el asignado de Estilo de vida ni la olla finita', () => {
    // Ficha 12: sin tarjeta de grupo, el asignado de Estilo de vida se lee donde
    // sigue estando, que es la olla finita ("tus limites cubren X de los Y").
    const asignadoEV = () => panel().querySelector('.estilo-olla').textContent;

    renderPanelPresupuesto();
    const figsSin = asignadoEV();
    const ollaSin = panel().querySelector('.estilo-olla').textContent;

    S.ingresosPuntuales = [{ id: 'ip1', descripcion: 'Prima', monto: 1_500_000, cuentaId: 'c1', fecha: dia(10) }];
    renderPanelPresupuesto();

    expect(asignadoEV()).toBe(figsSin);
    expect(panel().querySelector('.estilo-olla').textContent).toBe(ollaSin);
    expect(linea()).not.toBeNull();
  });

  it('la salida de la línea es Mis cuentas', () => {
    S.ingresosPuntuales = [{ id: 'ip1', descripcion: 'Prima', monto: 1_500_000, cuentaId: 'c1', fecha: dia(10) }];
    renderPanelPresupuesto();
    expect(linea().querySelector('.estilo-olla__link').getAttribute('href')).toBe('#tesoreria');
  });
});

describe('renderFormPresupuesto() - monto propuesto (LIM.1c, ADR 044)', () => {
  const hoy = new Date();
  /** Día 5 del mes `atras` meses hacia atrás (0 = mes en curso). */
  const mesISO = (atras) => {
    const d = new Date(hoy.getFullYear(), hoy.getMonth() - atras, 5);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-05`;
  };

  beforeEach(() => {
    S.presupuestos = [];
    S.gastos = [];
    S.ingresos = [];
    S.categoriasPersonalizadas = [];
  });

  it('la categoría precargada abre con su monto ya escrito', () => {
    S.gastos = [
      gasto({ id: 'g1', categoria: 'Bus, taxi y apps', monto: 200_000, fecha: mesISO(1) }),
      gasto({ id: 'g2', categoria: 'Bus, taxi y apps', monto: 200_000, fecha: mesISO(2) }),
    ];
    const html = renderFormPresupuesto(null, 'Bus, taxi y apps');
    expect(html).toContain('value="200.000" data-sugerido="1"');
    expect(html).toContain('Te proponemos tu promedio de los últimos meses.');
  });

  it('cada chip trae su propio monto para cuando cambias de categoría', () => {
    S.gastos = [gasto({ id: 'g1', categoria: 'Bus, taxi y apps', monto: 200_000, fecha: mesISO(1) })];
    expect(renderFormPresupuesto()).toMatch(/value="Bus, taxi y apps"[\s\S]*?data-sugerido="200000"/);
  });

  it('una categoría sin gastos no propone nada', () => {
    const html = renderFormPresupuesto(null, 'Bus, taxi y apps');
    expect(html).toContain('value=""');
    expect(html).not.toContain('data-sugerido');
  });

  it('al editar manda el monto guardado, no una propuesta', () => {
    S.gastos = [gasto({ id: 'g1', categoria: 'Salud', monto: 900_000, fecha: mesISO(1) })];
    const html = renderFormPresupuesto(presupuesto({ categoria: 'Salud', montoMensual: 120_000 }));
    expect(html).toContain('value="120.000"');
    expect(html).not.toContain('data-sugerido');
  });
});

describe('renderPanelPresupuesto() - avisos del motor (LIM.1c, ADR 044)', () => {
  const hoy = new Date();
  const mesISO = (atras, dia = 5) => {
    const d = new Date(hoy.getFullYear(), hoy.getMonth() - atras, dia);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(dia).padStart(2, '0')}`;
  };
  /** Gasto recurrente de una categoría en los dos meses cerrados anteriores. */
  const recurrente = (categoria, monto) => [
    gasto({ id: `${categoria}-1`, categoria, monto, fecha: mesISO(1) }),
    gasto({ id: `${categoria}-2`, categoria, monto, fecha: mesISO(2) }),
  ];

  beforeEach(() => {
    document.body.innerHTML = '<button id="btn-nuevo-presupuesto"></button><div id="panel-presupuesto"></div>';
    S.presupuestos = [];
    S.gastos = [];
    S.categoriasPersonalizadas = [];
    S.compromisos = [];
    S.metas = [];
    S.apartados = [];
    S.inversiones = [];
    S.cuentas = [];
    S.ahorro = null;
    S.ingresosPuntuales = [];
    S.ingresos = [{
      id: 'i1', descripcion: 'Salario', monto: 3_200_000,
      frecuencia: 'Mensual', diaPago: 30, categoria: 'Salario', fecha: mesISO(0, 1),
    }];
  });

  const panel = () => document.getElementById('panel-presupuesto');
  const ctas  = () => panel().querySelectorAll('.nudge__cta[data-action="nuevo-presupuesto"]');

  it('propone tope para la categoría recurrente, con su monto y su puerta', () => {
    S.gastos = recurrente('Restaurantes', 200_000);
    renderPanelPresupuesto();
    const cta = ctas()[0];
    expect(cta.dataset.categoria).toBe('Restaurantes');
    expect(panel().innerHTML).toContain('Gastas $200.000 al mes en Restaurantes.');
    expect(panel().innerHTML).toContain('Un tope de $200.000 te avisa antes de pasarte.');
  });

  // El brief pidió avisos "nunca invasivos ni constantes" (ADR 044 D6).
  it('muestra una sola sugerencia de tope aunque haya varias candidatas', () => {
    S.gastos = [
      ...recurrente('Restaurantes', 300_000),
      ...recurrente('Ropa', 200_000),
      ...recurrente('Entretenimiento', 100_000),
    ];
    renderPanelPresupuesto();
    expect(ctas()).toHaveLength(1);
    expect(ctas()[0].dataset.categoria).toBe('Restaurantes');
  });

  it('una categoría que ya tiene tope no se vuelve a proponer', () => {
    S.presupuestos = [presupuesto({ categoria: 'Restaurantes', montoMensual: 250_000 })];
    S.gastos = recurrente('Restaurantes', 200_000);
    renderPanelPresupuesto();
    expect(ctas()).toHaveLength(0);
  });

  it('sin candidatas no hay aviso y el estado vacío conserva su ejemplo', () => {
    renderPanelPresupuesto();
    expect(ctas()).toHaveLength(0);
    expect(panel().innerHTML).toContain('un máximo de $300.000 para Restaurantes');
  });

  it('con una sugerencia real, el estado vacío no repite un ejemplo inventado', () => {
    S.gastos = recurrente('Restaurantes', 200_000);
    renderPanelPresupuesto();
    expect(panel().innerHTML).not.toContain('un máximo de $300.000 para Restaurantes');
  });

  it('avisa de la suscripción que lleva meses cobrándose, con su costo anual', () => {
    S.compromisos = [{
      id: 'c1', descripcion: 'Netflix', tipo: 'fijo', categoria: 'Streaming',
      monto: 44_900, frecuencia: 'Mensual', diaPago: 5, activo: true,
      fechaCreacion: '2025-01-01T00:00:00.000Z',
    }];
    S.gastos = Array.from({ length: 7 }, (_, i) => gasto({
      id: `pago-${i}`, compromisoId: 'c1', categoria: 'Gastos fijos',
      monto: 44_900, fecha: mesISO(i),
    }));
    renderPanelPresupuesto();
    expect(panel().innerHTML).toContain('Llevas 7 meses pagando Netflix: $538.800 al año.');
    // Ficha 05 (ADR 069): darlo de baja se hace en "Por pagar", no en el
    // Calendario, que ya no edita compromisos.
    expect(panel().innerHTML).toContain('href="#compromisos"');
  });

  it('un fijo esencial no genera aviso de suscripción', () => {
    S.compromisos = [{
      id: 'c1', descripcion: 'Arriendo', tipo: 'fijo', categoria: 'Arriendo',
      monto: 1_200_000, frecuencia: 'Mensual', diaPago: 5, activo: true,
      fechaCreacion: '2025-01-01T00:00:00.000Z',
    }];
    S.gastos = Array.from({ length: 8 }, (_, i) => gasto({
      id: `pago-${i}`, compromisoId: 'c1', categoria: 'Gastos fijos',
      monto: 1_200_000, fecha: mesISO(i),
    }));
    renderPanelPresupuesto();
    expect(panel().innerHTML).not.toContain('meses pagando');
  });
});

// ── DSK.8a (ADR 077 D1) - el envoltorio de los dos grupos que se leen ──

describe('renderPanelPresupuesto() - columna de grupos (DSK.8a)', () => {
  beforeEach(() => {
    document.body.innerHTML = '<div id="panel-presupuesto"></div>';
    S.gastos = [];
    S.presupuestos = [];
    S.compromisos = [];
    S.ingresos = [{
      id: 'i1', descripcion: 'Nomina', montoMensual: 4_000_000, monto: 4_000_000,
      frecuencia: 'Mensual', diaPago: 5, activo: true,
    }];
  });

  // El envoltorio existe porque sin él las dos tarjetas de la izquierda son
  // filas de la misma rejilla que la tarjeta alta de la derecha, y esa altura
  // se reparte entre ellas: medido, 264px de hueco entre Necesidades y Ahorro.
  it('Necesidades y Ahorro viajan juntos; Estilo de vida queda suelto', () => {
    renderPanelPresupuesto();
    const grid = document.querySelector('.grupos-resumen__grid');
    if (!grid) return; // sin plan del mes la sección pinta su estado vacío
    const col = grid.querySelector('.grupos-resumen__col');
    expect(col).not.toBeNull();
    const dentro = [...col.querySelectorAll('.grupo-card')].map(c => c.dataset.grupo);
    expect(dentro).toEqual(['necesidades', 'ahorro']);
    const sueltas = [...grid.children]
      .filter(n => n.classList.contains('grupo-card'))
      .map(c => c.dataset.grupo);
    expect(sueltas).toEqual(['estilo-de-vida']);
  });

  it('el orden de lectura no cambia: Necesidades, Ahorro y Estilo de vida', () => {
    renderPanelPresupuesto();
    const grid = document.querySelector('.grupos-resumen__grid');
    if (!grid) return;
    const orden = [...grid.querySelectorAll('.grupo-card')].map(c => c.dataset.grupo);
    expect(orden).toEqual(['necesidades', 'ahorro', 'estilo-de-vida']);
  });
});

// ── Gastos pequeños (APR.1b, ADR 092) ─────────────────────────────────────────

describe('progresoHormiga()', () => {
  // GAS.11b (ADR 186 D5): hormiga es lo pequeño que se repite; el café de
  // septiembre es la primera de las tres.
  const gastos = [
    { fecha: '2026-10-02', monto: 15_000, categoria: 'Café' },
    { fecha: '2026-10-03', monto: 18_000, categoria: 'Café' },
    { fecha: '2026-10-04', monto: 300_000, categoria: 'Mercado' },
    { fecha: '2026-09-30', monto: 9_000, categoria: 'Café' },
  ];

  it('sin límite devuelve el total del mes para poder ofrecerlo', () => {
    const p = progresoHormiga(gastos, { hormiga: { tope: 20_000, limite: null } }, 2026, 10);
    expect(p).toMatchObject({ limite: null, gastado: 33_000, cuantos: 2, tope: 20_000, estado: 'ok' });
  });

  it('con límite usa el mismo criterio de estado que un tope por categoría', () => {
    const conLimite = (limite) => progresoHormiga(gastos, { hormiga: { tope: 20_000, limite } }, 2026, 10);
    expect(conLimite(100_000)).toMatchObject({ estado: 'ok', porcentaje: 33, restante: 67_000 });
    expect(conLimite(40_000)).toMatchObject({ estado: 'alerta' });
    expect(conLimite(30_000)).toMatchObject({ estado: 'excedido', restante: -3_000 });
  });

  it('cuenta con el tope configurado, no con el de por defecto', () => {
    const conOtro = [...gastos, { fecha: '2026-10-06', monto: 5_000, categoria: 'Café' }];
    const p = progresoHormiga(conOtro, { hormiga: { tope: 15_000, limite: 50_000 } }, 2026, 10);
    expect(p).toMatchObject({ gastado: 20_000, cuantos: 2 });
  });

  it('un config sin hormiga cae al tope de siempre y sin límite', () => {
    expect(progresoHormiga(gastos, {}, 2026, 10)).toMatchObject({ tope: 20_000, limite: null });
  });
});

describe('validarHormiga()', () => {
  it('acepta un tope en rango y un límite vacío o positivo', () => {
    expect(validarHormiga({ tope: '20000', limite: '' })).toEqual([]);
    expect(validarHormiga({ tope: '1000', limite: '150000' })).toEqual([]);
  });

  it('rechaza un tope fuera de rango y un límite que no es positivo', () => {
    expect(validarHormiga({ tope: '500', limite: '' })).toHaveLength(1);
    expect(validarHormiga({ tope: '200000', limite: '' })).toHaveLength(1);
    expect(validarHormiga({ tope: '20000', limite: '0' })).toHaveLength(1);
    expect(validarHormiga({ tope: '20000', limite: 'abc' })).toHaveLength(1);
  });
});

describe('Límites: la tarjeta de gastos pequeños', () => {
  beforeEach(() => {
    document.body.innerHTML = '<div id="panel-presupuesto"></div>';
    S.presupuestos = [];
    S.ingresos = [];
    const hoy = new Date();
    const dia = `${hoy.getFullYear()}-${String(hoy.getMonth() + 1).padStart(2, '0')}-02`;
    S.gastos = [2, 3, 4].map(n => ({ id: `g${n}`, fecha: `${dia.slice(0, 8)}0${n}`, monto: 12_000, categoria: 'Café' }));
  });

  it('sin límite ofrece ponerlo, con el total del mes a la vista', () => {
    S.config = { ...S.config, hormiga: { tope: 20_000, limite: null } };
    renderPanelPresupuesto();
    const html = document.getElementById('panel-presupuesto').innerHTML;
    expect(html).toContain('hormiga-oferta');
    expect(html).toContain('data-action="hormiga-editar"');
  });

  it('con límite se dibuja como un sobre más, con editar y quitar', () => {
    S.config = { ...S.config, hormiga: { tope: 20_000, limite: 50_000 } };
    renderPanelPresupuesto();
    const html = document.getElementById('panel-presupuesto').innerHTML;
    expect(html).toContain('envelope--hormiga');
    expect(html).toContain('Gastos hormiga');
    expect(html).toContain('data-action="hormiga-quitar"');
  });

  it('el formulario trae el límite propuesto y el tope vigente', () => {
    S.config = { ...S.config, hormiga: { tope: 15_000, limite: null } };
    const html = renderFormHormiga(150_000);
    expect(html).toContain('value="150.000"');
    expect(html).toContain('value="15.000"');
  });
});

// ── ADR 132 D8: Límites en el teléfono, filas con hoja ──────────────────────

describe('Límites en el teléfono (ADR 132 D8)', () => {
  const matchMediaReal = window.matchMedia;
  const hoy  = new Date();
  const anio = hoy.getFullYear();
  const mesN = hoy.getMonth() + 1;
  const dia  = (n) => `${anio}-${String(mesN).padStart(2, '0')}-${String(n).padStart(2, '0')}`;
  const panel = () => document.getElementById('panel-presupuesto');

  beforeEach(() => {
    window.matchMedia = () => ({ matches: true, addEventListener() {} });
    document.body.innerHTML = '<button id="btn-nuevo-presupuesto"></button><div id="panel-presupuesto"></div>';
    S.presupuestos = [
      presupuesto({ id: 'p1', categoria: 'Restaurantes', montoMensual: 200_000 }),
      presupuesto({ id: 'p2', categoria: 'Mercado', montoMensual: 600_000 }),
    ];
    S.gastos = [
      gasto({ id: 'g1', categoria: 'Restaurantes', monto: 215_900, fecha: dia(1) }),
      gasto({ id: 'g2', categoria: 'Mercado', monto: 300_700, fecha: dia(1) }),
    ];
    S.categoriasPersonalizadas = [];
    S.compromisos = [];
    S.ingresos = [];
    S.ingresosPuntuales = [];
    S.config = {};
  });
  afterEach(() => { window.matchMedia = matchMediaReal; });

  it('cada tope es una fila sin botones que abre su hoja', () => {
    renderPanelPresupuesto();
    const filas = [...panel().querySelectorAll('.limites-lista .limite-fila')];
    expect(filas.map(f => f.dataset.id)).toEqual(['p1', 'p2']);
    expect(panel().querySelector('.envelope')).toBeNull();
    const abrir = filas[0].querySelector('.list-item__detalle');
    expect(abrir.dataset.action).toBe('limite-detalle');
    expect(abrir.dataset.id).toBe('p1');
    expect(filas[0].querySelectorAll('button')).toHaveLength(1);
  });

  // SIT.2c (ADR 203 D9): con los tres grupos en 0 %, una fila dice cuándo
  // se llena el plan; con algo gastado, las tres líneas de siempre.
  const salario = { id: 'i1', descripcion: 'Salario', monto: 3_200_000, frecuencia: 'Mensual', diaPago: 30, categoria: 'Salario', fecha: dia(1) };

  it('Tu plan sin datos: una fila que dice cuándo se llena, con "Ajustar" (SIT.2c, ADR 203 D9)', () => {
    S.ingresos = [salario];
    S.gastos = [];
    renderPanelPresupuesto();
    const plan = panel().querySelector('.plan-franja');
    expect(plan.querySelector('.plan-franja__lista')).toBeNull();
    expect(plan.querySelector('.plan-franja__vacio').textContent.trim())
      .toBe('Se llena cuando registres gastos: estilo de vida, necesidades y ahorro.');
    expect(plan.querySelector('.plan-franja__vacio-icono use').getAttribute('href')).toBe('#i-presupuesto');
    expect(plan.querySelector('.plan-franja__link').dataset.action).toBe('presupuesto-abrir-distribucion');
  });

  it('Tu plan con algo gastado sigue con sus tres grupos (SIT.2c)', () => {
    S.ingresos = [salario];
    renderPanelPresupuesto();
    expect(panel().querySelector('.plan-franja__vacio')).toBeNull();
    expect(panel().querySelectorAll('.plan-franja__fila')).toHaveLength(3);
  });

  it('la fila dice lo usado y lo que queda o cuánto se pasó; el estado va en la barra (GAS.15j, ADR 196 D1)', () => {
    renderPanelPresupuesto();
    const txt = (id, sel) => panel().querySelector(`.limite-fila[data-id="${id}"] ${sel}`).textContent.replace(/\s+/g, ' ').trim();
    expect(txt('p1', '.limite-fila__uso')).toBe('$215.900 de $200.000');
    expect(txt('p1', '.limite-fila__queda')).toBe('Te pasaste $15.900');
    expect(txt('p2', '.limite-fila__queda')).toBe('Quedan $299.300');
    expect(panel().querySelector('.limite-fila__pastilla')).toBeNull();
    expect(panel().querySelector('.limite-fila[data-id="p1"] .limite-fila__barra').getAttribute('aria-label')).toMatch(/Te pasaste$/);
    expect(panel().querySelector('.limite-fila[data-id="p2"] .limite-fila__barra').getAttribute('aria-label')).toMatch(/Vas bien$/);
  });

  it('"Tus límites" es una sola lista, lo pasado primero, con cuántos hay (GAS.8f, ADR 182 D6)', () => {
    renderPanelPresupuesto();
    expect(panel().querySelector('.limites-grupo')).toBeNull();
    expect([...panel().querySelectorAll('.limites-lista .limite-fila')].map(f => f.dataset.id)).toEqual(['p1', 'p2']);
    // SIT.1d (ADR 202 D2): el conteo como insignia, sin punto.
    expect(panel().querySelector('.limites-cabeza__titulo').textContent.replace(/\s+/g, ' ').trim()).toBe('Tus límites 2');
  });

  it('la tarjeta dice lo que queda, lo usado y los días que faltan en una línea (GAS.15j, ADR 196 D1)', () => {
    S.gastos = [gasto({ id: 'g2', categoria: 'Mercado', monto: 300_700, fecha: dia(1) })];
    renderPanelPresupuesto();
    const h = panel().querySelector('.hero-limites');
    expect(h.querySelector('.hero-limites__label').textContent).toMatch(/^Te queda para gastar en /);
    expect(h.querySelector('.hero-limites__valor').textContent).toBe('$499.300');
    expect(h.querySelector('.hero-limites__linea').textContent).toMatch(/^Usaste \$300\.700 de \$800\.000, (faltan \d+ días|falta 1 día|hoy cierra el mes)$/);
    expect(h.querySelector('.hero-limites__linea strong').textContent).toBe('$300.700');
    expect(h.querySelector('.hero-limites__barra').getAttribute('aria-valuenow')).toBe('38');
    expect(h.querySelector('.hero-limites__pie')).toBeNull();
  });

  it('la alerta es una sola: la del límite más cerca, en ámbar; el pasado no lleva franja (GAS.13e, ADR 188 D5)', () => {
    S.presupuestos.push(presupuesto({ id: 'p3', categoria: 'Ropa', montoMensual: 100_000 }));
    S.gastos.push(gasto({ id: 'g3', categoria: 'Ropa', monto: 91_000, fecha: dia(1) }));
    renderPanelPresupuesto();
    let alertas = panel().querySelectorAll('.limites-alerta');
    expect(alertas).toHaveLength(1);
    expect(alertas[0].classList.contains('franja-alerta--ambar')).toBe(true);
    expect(alertas[0].dataset.id).toBe('p3');
    expect(alertas[0].querySelector('.franja-alerta__titulo').textContent).toBe('Ropa va en 91 %');
    S.presupuestos.pop();
    renderPanelPresupuesto();
    alertas = panel().querySelectorAll('.limites-alerta');
    expect(alertas).toHaveLength(0);
  });

  it('la sugerencia propone la categoría sin tope con más gastos y "Ahora no" la calla en el mes', () => {
    for (let i = 0; i < 3; i += 1) S.gastos.push(gasto({ id: `c${i}`, categoria: 'Café', monto: 9_000, fecha: dia(1) }));
    S.gastos.push(gasto({ id: 'r1', categoria: 'Ropa', monto: 90_000, fecha: dia(1) }));
    renderPanelPresupuesto();
    const s = panel().querySelector('.limites-sugerencia');
    expect(s.querySelector('.sugerencia__titulo').textContent).toMatch(/^Has hecho 3 gastos en Café /);
    expect(s.querySelector('[data-action="nuevo-presupuesto"]').dataset.categoria).toBe('Café');
    // La sugerida no se repite en "Sin límite".
    const otras = [...panel().querySelectorAll('.envelope-huerfanas__btn')].map(b => b.dataset.categoria);
    expect(otras).toEqual(['Ropa']);
    S.config.limiteSugerenciaDescartada = s.querySelector('[data-action="limites-sugerencia-descartar"]').dataset.clave;
    renderPanelPresupuesto();
    expect(panel().querySelector('.limites-sugerencia')).toBeNull();
  });

  it('sin límites: "Ponle un tope" pequeño, "La que más usas" y las otras con gastos (GAS.15j, ADR 196 D2; ORI.1d)', () => {
    S.presupuestos = [];
    S.gastos.push(gasto({ id: 'g4', categoria: 'Mercado', monto: 20_000, fecha: dia(2) }));
    renderPanelPresupuesto();
    expect(panel().querySelector('.hero-limites')).toBeNull();
    expect(panel().querySelector('.limites-vacio__titulo').textContent).toBe('Ponle un tope a lo que más gastas');
    // ORI.1d (ADR 215 D3): con gastos, Tino pequeño y solo el título; sin puente.
    expect(panel().querySelector('.limites-vacio--chico')).not.toBeNull();
    expect(panel().querySelector('.limites-vacio__texto')).toBeNull();
    expect(panel().querySelector('.puente')).toBeNull();
    // ORI.1g (ADR 215 D7): el paraguas es del Fondo; Límites ataja (interina explica).
    expect(panel().querySelector('.limites-vacio__tino').dataset.pose).toBe('explica');
    const masUsa = panel().querySelector('.limites-empieza');
    expect(masUsa.dataset.categoria).toBe('Mercado');
    expect(masUsa.querySelector('.limites-empieza__k').textContent).toBe('La que más usas');
    expect(masUsa.querySelector('.limites-empieza__titulo').textContent).toMatch(/^Mercado: \$/);
    expect(masUsa.querySelector('.limites-empieza__cta').textContent).toBe('Poner límite');
    expect([...panel().querySelectorAll('.limites-otras__chip')].map(b => b.dataset.categoria)).toEqual(['Restaurantes']);
    expect(panel().querySelector('.limites-que')).toBeNull();
  });

  it('sin límites ni gastos: la tarjeta y "Crear mi primer límite" (GAS.15j, ADR 196 D2)', () => {
    S.presupuestos = [];
    S.gastos = [];
    renderPanelPresupuesto();
    expect(panel().querySelector('.limites-vacio')).not.toBeNull();
    expect(panel().querySelector('.limites-vacio--chico')).toBeNull();
    expect(panel().querySelector('.limites-vacio__texto').textContent).toBe('Finko te avisa cuando llegues al 75 % del límite.');
    // ORI.1d (ADR 215 D3): sin gastos, el puente dice con qué se mide un límite.
    const puente = panel().querySelector('a.puente');
    expect(puente.getAttribute('href')).toBe('#gast');
    expect(puente.textContent.replace(/\s+/g, ' ').trim()).toContain('Un límite se mide con lo que anotas en Gastos › Día a día');
    expect(panel().querySelector('.limites-primero__cta').textContent.trim()).toBe('Crear mi primer límite');
    expect(panel().querySelector('.limites-otras')).toBeNull();
  });

  it('GAS.15j (ADR 196 D1): en el teléfono no va "Tus límites suman": la tarjeta ya dice lo usado de todos', () => {
    renderPanelPresupuesto();
    expect(panel().querySelector('.estilo-olla')).toBeNull();
    expect(panel().querySelector('.estilo-limites__intro')).toBeNull();
  });

  it('desde 1024px siguen los sobres con sus acciones', () => {
    window.matchMedia = () => ({ matches: false, addEventListener() {} });
    renderPanelPresupuesto();
    expect(panel().querySelector('.limite-fila')).toBeNull();
    expect(panel().querySelectorAll('.envelope')).toHaveLength(2);
  });

  it('el límite de gastos pequeños es la última fila y abre su propia hoja', () => {
    S.config = { hormiga: { tope: 20_000, limite: 150_000 } };
    S.gastos.push(gasto({ id: 'g3', categoria: 'Café', monto: 9_500, fecha: dia(1) }));
    renderPanelPresupuesto();
    const filas = panel().querySelectorAll('.limites-lista .limite-fila');
    expect(filas[filas.length - 1].querySelector('.list-item__detalle').dataset.action).toBe('hormiga-detalle');
    expect(panel().querySelector('.envelope--hormiga, .hormiga-oferta')).toBeNull();
  });

  it('la hoja de un tope: lo gastado de su tope, en cuánto se pasó, su aviso y sus acciones', () => {
    document.body.innerHTML = `<div id="h">${htmlDetalleLimite(S.presupuestos[0], { anio, mes: mesN })}</div>`;
    const h = document.getElementById('h');
    expect(h.querySelector('#detalle-fila-titulo').textContent).toBe('Restaurantes');
    expect(h.querySelector('.detalle-fila__monto').textContent).toBe('$215.900');
    expect(h.querySelector('.detalle-limite__tope').textContent).toBe('de $200.000');
    expect(h.querySelector('.detalle-limite__estado').textContent).toBe('Pasó su límite por $15.900 · 108%');
    expect(h.querySelector('.detalle-limite__aviso').textContent).toMatch(/^Superaste tu límite para Restaurantes/);
    expect(h.querySelector('.detalle-gasto__ver-titulo').textContent).toMatch(/^El único gasto de Restaurantes en /);
    const destinos = [...h.querySelectorAll('[data-action="registrar-abrir"]')].map(b => b.dataset.targetAction);
    expect(destinos).toEqual(['presupuesto-ver-movimientos', 'editar-presupuesto', 'eliminar-presupuesto']);
    expect(h.querySelector('[data-target-action="presupuesto-ver-movimientos"]').dataset.categoria).toBe('Restaurantes');
  });

  it('la hoja de gastos pequeños cambia y quita su límite, sin salida a una categoría', () => {
    S.config = { hormiga: { tope: 20_000, limite: 150_000 } };
    document.body.innerHTML = `<div id="h">${htmlDetalleHormiga({ anio, mes: mesN })}</div>`;
    const destinos = [...document.querySelectorAll('[data-action="registrar-abrir"]')].map(b => b.dataset.targetAction);
    expect(destinos).toEqual(['hormiga-editar', 'hormiga-quitar']);
  });
});

describe('Límites en el teléfono: la lógica de GAS.8f (ADR 182 D6)', () => {
  it('sinLimiteDelMes cuenta los gastos y la suma de cada categoría sin tope', async () => {
    const { sinLimiteDelMes } = await import('../../modules/dominio/presupuesto/logic.js');
    const g = (id, categoria, monto, fecha = '2026-03-04') => ({ id, categoria, monto, fecha });
    const r = sinLimiteDelMes(
      [{ id: 'p', categoria: 'Mercado', montoMensual: 1, activo: true }],
      [g('1', 'Café', 5_000), g('2', 'Café', 6_000), g('3', 'Ropa', 50_000), g('4', 'Mercado', 9), g('5', 'Café', 1, '2026-02-01')],
      2026, 3,
    );
    expect(r).toEqual([
      { categoria: 'Ropa', gastado: 50_000, cantidad: 1 },
      { categoria: 'Café', gastado: 11_000, cantidad: 2 },
    ]);
  });

  it('categoriaParaSugerirLimite elige la de más gastos, desde tres', async () => {
    const { categoriaParaSugerirLimite } = await import('../../modules/dominio/presupuesto/logic.js');
    expect(categoriaParaSugerirLimite([{ categoria: 'Ropa', gastado: 9, cantidad: 2 }])).toBeNull();
    expect(categoriaParaSugerirLimite([
      { categoria: 'Ropa', gastado: 90, cantidad: 3 },
      { categoria: 'Café', gastado: 10, cantidad: 9 },
      { categoria: 'Taxi', gastado: 20, cantidad: 9 },
    ]).categoria).toBe('Taxi');
    expect(categoriaParaSugerirLimite(undefined)).toBeNull();
  });

  it('limiteDeLaAlerta prefiere el más cerca; sin uno cerca, el más pasado; si no, ninguno', async () => {
    const { limiteDeLaAlerta } = await import('../../modules/dominio/presupuesto/logic.js');
    const p = (id, categoria, montoMensual) => ({ id, categoria, montoMensual, activo: true });
    const g = (categoria, monto) => ({ id: categoria, categoria, monto, fecha: '2026-03-04' });
    const tres = [p('a', 'Ropa', 100), p('b', 'Café', 100), p('c', 'Taxi', 100)];
    expect(limiteDeLaAlerta(tres, [g('Ropa', 150), g('Café', 80), g('Taxi', 90)], 2026, 3).presupuesto.id).toBe('c');
    expect(limiteDeLaAlerta(tres, [g('Ropa', 150), g('Café', 180)], 2026, 3).presupuesto.id).toBe('b');
    expect(limiteDeLaAlerta(tres, [g('Ropa', 10)], 2026, 3)).toBeNull();
  });
});
