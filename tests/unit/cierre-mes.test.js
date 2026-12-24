/**
 * cierre-mes.test.js - el total de cada fin de mes (NIV.3a, ADR 299).
 *
 * - Puras: las partes son las de Análisis, y la fila del mes en curso sigue a
 *   los datos sin tocar las de antes.
 * - Con la app: al abrir, con cada cambio, al deshacer y al volver a la vista
 *   en otro mes, en los tres niveles.
 * - Nada se pierde: una copia de antes abre igual, y dos teléfonos juntan sus
 *   meses.
 *
 * El reloj va fijo: lo que se prueba es qué pasa al cambiar de mes. Todos los
 * datos son inventados.
 */
import { describe, it, expect, beforeAll, beforeEach, afterEach, vi } from 'vitest';
import { S, createInitialState } from '../../modules/core/state.js';
import { loadData, _flushNow, STORAGE_KEY, SCHEMA_VERSION } from '../../modules/core/storage.js';
import { guardar, editar } from '../../modules/infra/crud.js';
import { planDeshacer, aplicarDeshacer } from '../../modules/infra/deshacer.js';
import { calcularActivos, calcularPasivos } from '../../modules/dominio/analisis/logic.js';
import { cierreDelMes, cierresAlDia } from '../../modules/dominio/analisis/cierre-mes.js';
import { initAnalisis } from '../../modules/dominio/analisis/index.js';
import {
  COLECCIONES, libroVacio, marcarCambios, filasPendientes, aplicarRemotas,
} from '../../modules/infra/nube-sync.js';

const cuenta = (extra = {}) => ({ id: 'c1', nombre: 'Nequi', banco: 'Nequi', tipo: 'Nequi', saldo: 1_000_000, activa: true, fechaCreacion: '2026-07-01T00:00:00.000Z', ...extra });
const conTodo = () => ({
  cuentas: [cuenta(), cuenta({ id: 'c2', saldo: 500_000 }), cuenta({ id: 'c3', saldo: 9_000_000, activa: false })],
  metas: [{ id: 'm1', nombre: 'Viaje', montoObjetivo: 900_000, montoActual: 200_000 }],
  apartados: [{ id: 'a1', nombre: 'SOAT', montoObjetivo: 600_000, montoActual: 100_000, activo: true }],
  inversiones: [{ id: 'i1', nombre: 'CDT', tipo: 'CDT', monto: 300_000, activo: true }],
  personales: [{ id: 'p1', persona: 'Mamá', monto: 50_000, fecha: '2026-11-10', cuentaId: 'c1', abonos: [] }],
  compromisos: [
    { id: 'd1', descripcion: 'Crédito', tipo: 'deuda-entidad', activo: true, saldoTotal: 400_000, cuotaMensual: 50_000 },
    { id: 'f1', descripcion: 'Netflix', tipo: 'fijo', activo: true, monto: 30_000, frecuencia: 'Mensual', diaPago: 5 },
  ],
});

// ── PURAS ────────────────────────────────────────────────────────

describe('cierreDelMes()', () => {
  it('guarda las partes de "Lo que realmente tienes" y lo que debe, con las mismas cifras de Análisis', () => {
    const e = conTodo();
    const c = cierreDelMes(e, '2026-12');
    const a = calcularActivos(e.cuentas, e.metas, e.apartados, e.inversiones, e.personales);
    expect(c.id).toBe('2026-12');
    expect(c.cuentas).toBe(1_500_000);
    expect(c.cuentas + c.metas + c.apartados + c.inversiones + c.porCobrar).toBe(a.total);
    expect(a.totalInversiones).toBeGreaterThan(0);
    expect(a.totalPorCobrar).toBeGreaterThan(0);
    expect(c.deudas).toBe(400_000);
    expect(c.deudas).toBe(calcularPasivos(e.compromisos).total);
  });

  it('un estado al que le faltan colecciones da cero, no un error', () => {
    expect(cierreDelMes({}, '2026-12')).toEqual({ id: '2026-12', cuentas: 0, metas: 0, apartados: 0, inversiones: 0, porCobrar: 0, deudas: 0 });
  });
});

describe('cierresAlDia()', () => {
  it('sin nada anotado y sin historia no empieza', () => {
    const vacio = createInitialState();
    expect(cierresAlDia(vacio, '2026-12')).toBe(vacio.cierresMes);
  });

  it('el mes en curso sigue a los datos; sin cambios devuelve la misma lista', () => {
    const e = { ...conTodo(), cierresMes: [] };
    e.cierresMes = cierresAlDia(e, '2026-12');
    expect(e.cierresMes).toHaveLength(1);
    expect(cierresAlDia(e, '2026-12')).toBe(e.cierresMes);
    e.cuentas[0].saldo = 700_000;
    e.cierresMes = cierresAlDia(e, '2026-12');
    expect(e.cierresMes).toEqual([expect.objectContaining({ id: '2026-12', cuentas: 1_200_000 })]);
  });

  it('al cambiar de mes, el anterior queda como estaba', () => {
    const e = { ...conTodo(), cierresMes: [] };
    e.cierresMes = cierresAlDia(e, '2026-12');
    e.cuentas[0].saldo = 100_000;
    e.cierresMes = cierresAlDia(e, '2027-01');
    expect(e.cierresMes.map(c => [c.id, c.cuentas])).toEqual([['2026-12', 1_500_000], ['2027-01', 600_000]]);
  });

  it('los meses sin abrir Finko no se inventan', () => {
    const e = { ...conTodo(), cierresMes: [] };
    e.cierresMes = cierresAlDia(e, '2026-12');
    e.cierresMes = cierresAlDia(e, '2027-04');
    expect(e.cierresMes.map(c => c.id)).toEqual(['2026-12', '2027-04']);
  });

  it('con historia, quedar en cero sí se guarda', () => {
    const e = { ...conTodo(), cierresMes: [] };
    e.cierresMes = cierresAlDia(e, '2026-12');
    const vacio = { cierresMes: e.cierresMes };
    expect(cierresAlDia(vacio, '2027-01').at(-1)).toMatchObject({ id: '2027-01', cuentas: 0, deudas: 0 });
  });
});

// ── CON LA APP ───────────────────────────────────────────────────

const abrirApp = (estado) => {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(estado));
  loadData();
};
const guardado = () => { _flushNow(); return JSON.parse(localStorage.getItem(STORAGE_KEY)); };
const volverALaVista = () => document.dispatchEvent(new Event('visibilitychange'));

describe('con la app abierta', () => {
  beforeAll(() => {
    vi.useFakeTimers({ now: new Date(2026, 11, 20, 10) });
    initAnalisis();
  });
  beforeEach(() => {
    vi.setSystemTime(new Date(2026, 11, 20, 10));
    volverALaVista();
    abrirApp({ ...createInitialState(), onboarded: true });
  });
  afterEach(() => { vi.clearAllTimers(); });

  for (const nivel of ['principiante', 'intermedio', 'avanzado']) {
    it(`${nivel}: un gasto baja el mes en curso, deshacerlo lo devuelve, y queda guardado`, () => {
      S.config.nivel = nivel;
      guardar('cuentas', cuenta());
      expect(S.cierresMes).toEqual([expect.objectContaining({ id: '2026-12', cuentas: 1_000_000 })]);

      const g = guardar('gastos', { descripcion: '', monto: 80_000, categoria: 'Mercado', fecha: '2026-12-20', cuentaId: 'c1' });
      editar('cuentas', 'c1', { saldo: 920_000 });
      expect(guardado().cierresMes).toEqual([expect.objectContaining({ id: '2026-12', cuentas: 920_000 })]);

      aplicarDeshacer(planDeshacer(S, g.id));
      expect(guardado().cierresMes).toEqual([expect.objectContaining({ id: '2026-12', cuentas: 1_000_000 })]);
    });
  }

  it('cambiar de nivel no toca lo guardado', () => {
    guardar('cuentas', cuenta());
    const antes = JSON.stringify(S.cierresMes);
    for (const nivel of ['principiante', 'avanzado', 'intermedio']) {
      S.config.nivel = nivel;
      volverALaVista();
      expect(JSON.stringify(guardado().cierresMes)).toBe(antes);
    }
  });

  it('volver a la app en otro mes abre el nuevo y deja quieto el anterior', () => {
    guardar('cuentas', cuenta());
    vi.setSystemTime(new Date(2027, 0, 3, 9));
    volverALaVista();
    expect(S.cierresMes.map(c => c.id)).toEqual(['2026-12', '2027-01']);
    editar('cuentas', 'c1', { saldo: 300_000 });
    expect(guardado().cierresMes.map(c => [c.id, c.cuentas])).toEqual([['2026-12', 1_000_000], ['2027-01', 300_000]]);
  });

  it('pasar la medianoche con la app abierta: el primer cambio de enero no toca diciembre', () => {
    vi.setSystemTime(new Date(2026, 11, 31, 23, 58));
    guardar('cuentas', cuenta());
    vi.setSystemTime(new Date(2027, 0, 1, 0, 1));
    editar('cuentas', 'c1', { saldo: 10_000 });
    expect(S.cierresMes.map(c => [c.id, c.cuentas])).toEqual([['2026-12', 1_000_000], ['2027-01', 10_000]]);
  });
});

// ── NADA SE PIERDE ───────────────────────────────────────────────

describe('lo que ya estaba guardado', () => {
  it('unos datos de antes abren igual: solo se suma la lista vacía', () => {
    const antes = { ...createInitialState(), ...conTodo(), _version: SCHEMA_VERSION };
    delete antes.cierresMes;
    abrirApp(antes);
    expect(S.cierresMes).toEqual([]);
    const { cierresMes: _, ...resto } = JSON.parse(JSON.stringify(S));
    expect(resto).toEqual(JSON.parse(JSON.stringify(antes)));
  });

  it('una copia con sus meses los trae de vuelta', () => {
    const cierresMes = [cierreDelMes(conTodo(), '2026-11'), cierreDelMes(conTodo(), '2026-12')];
    abrirApp({ ...createInitialState(), ...conTodo(), cierresMes });
    expect(S.cierresMes).toEqual(cierresMes);
  });
});

describe('dos teléfonos con la misma cuenta', () => {
  const meta = { version: SCHEMA_VERSION, dispositivo: 'uno' };
  const subidas = (estado, t) => filasPendientes(estado, marcarCambios(estado, libroVacio(), t), meta)
    .map((f, i) => ({ ...f, actualizado: `2027-01-05T10:00:0${i % 10}.000000+00:00` }));

  it('cada mes viaja solo: se juntan los de los dos y en uno repetido gana el último cambio', () => {
    expect(COLECCIONES).toContain('cierresMes');
    const c = (id, cuentas) => ({ ...cierreDelMes({}, id), cuentas });
    const uno = { cierresMes: [c('2026-11', 100), c('2026-12', 200)] };
    const otro = { cierresMes: [c('2026-12', 250), c('2027-01', 300)] };
    const res = aplicarRemotas(otro, marcarCambios(otro, libroVacio(), 2000), subidas(uno, 1000), { version: SCHEMA_VERSION });
    const juntos = { ...otro, ...res.parcial }.cierresMes;
    expect(Object.fromEntries(juntos.map(x => [x.id, x.cuentas]))).toEqual({ '2026-11': 100, '2026-12': 250, '2027-01': 300 });
  });
});
