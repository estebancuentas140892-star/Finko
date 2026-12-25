/**
 * inversion-movimientos.test.js - lo que sale de una cuenta hacia una
 * inversión tiene su fila en Movimientos (BUG-046, R-HF2 del ADR 091).
 *
 * - Puras: qué filas salen de una inversión y qué vuelve al eliminarla.
 * - R-HF2 por ruta, con los manejadores reales: lo que pone Distribuir y
 *   eliminar. Registrarla con el + va en `tests/e2e/inversion-movimientos.test.js`.
 *
 * Todos los datos son inventados.
 */
import { describe, it, expect, beforeAll, beforeEach } from 'vitest';
import { S, EventBus, createInitialState } from '../../modules/core/state.js';
import { guardar, editar } from '../../modules/infra/crud.js';
import { dispatch } from '../../modules/ui/actions.js';
import { hoy } from '../../modules/infra/utils.js';
import { claseMovimiento, efectoEnCuenta, filaParaExcel, movimientosCompletos, movimientosDesdeInversiones } from '../../modules/dominio/movimientos/logic.js';
import { aplicarFiltros, filtrosVacios, prepararMovimientos, sumas } from '../../modules/dominio/movimientos/filtros.js';
import { datosDelExtracto } from '../../modules/dominio/informes/extracto.js';
import { loQueVuelve } from '../../modules/dominio/inversiones/logic.js';
import { initInversiones } from '../../modules/dominio/inversiones/index.js';

const CDT = { id: 'i1', tipo: 'CDT', nombre: 'CDT Bancolombia', monto: 1_000_000, tasaEA: 9, plazoMeses: 6, fechaInicio: '2026-12-10', cuentaId: 'c1' };
const APORTE = { id: 'a1', fecha: '2026-12-15', monto: 200_000, cuentaId: 'c2', origen: 'distribucion' };

describe('movimientosDesdeInversiones()', () => {
  it('la que salió de una cuenta deja una fila neutra, con su fecha y su cuenta', () => {
    expect(movimientosDesdeInversiones([CDT])).toEqual([expect.objectContaining({
      id: 'i1', tipo: 'inversion', fecha: '2026-12-10', monto: 1_000_000, direccion: 'neutro', cuentaId: 'c1', descripcion: 'CDT Bancolombia',
    })]);
  });

  it('lo que puso Distribuir va en su propia fila, y las dos suman lo invertido', () => {
    const filas = movimientosDesdeInversiones([{ ...CDT, monto: 1_200_000, aportes: [APORTE] }]);
    expect(filas.map(m => [m.id, m.fecha, m.monto, m.cuentaId])).toEqual([['i1', '2026-12-10', 1_000_000, 'c1'], ['a1', '2026-12-15', 200_000, 'c2']]);
  });

  it('la que ya se tenía no movió ninguna cuenta: solo sale lo que puso Distribuir', () => {
    const { cuentaId: _, ...yaEstaba } = CDT;
    expect(movimientosDesdeInversiones([yaEstaba])).toEqual([]);
    expect(movimientosDesdeInversiones([{ ...yaEstaba, monto: 1_200_000, aportes: [APORTE] }]).map(m => m.id)).toEqual(['a1']);
    expect(movimientosDesdeInversiones(null)).toEqual([]);
  });

  it('sale de su cuenta, pero no es un gasto: ni en las sumas ni en el Excel', () => {
    const movs = movimientosCompletos({ inversiones: [CDT] });
    expect(efectoEnCuenta(movs, 'c1')).toBe(-1_000_000);
    expect(sumas(movs)).toEqual({ entra: 0, sale: 0, conTarjeta: 0 });
    expect(claseMovimiento(movs[0])).toBe('ahorro');
    expect(filaParaExcel(movs[0], [{ id: 'c1', nombre: 'Nequi' }])).toMatchObject({ 'Categoría': 'Inversión', Cuenta: 'Nequi', Entrada: '', Salida: '' });
  });

  it('el informe la cuenta como lo que salió, en Inversión y no en metas', () => {
    const e = datosDelExtracto({ movimientos: movimientosCompletos({ inversiones: [CDT] }), cuentas: [{ id: 'c1', nombre: 'Nequi', saldo: 500_000, activa: true }], desde: '2026-12-01', hasta: '2026-12-31', hoyISO: '2026-12-31' });
    expect(e).toMatchObject({ inicial: 1_500_000, salio: 1_000_000, aMetas: 0, categorias: [{ nombre: 'Inversión', monto: 1_000_000 }] });
  });

  it('se encuentra al filtrar por lo que salió de esa cuenta', () => {
    const cuentas = [{ id: 'c1', nombre: 'Nequi' }, { id: 'c2', nombre: 'Banco' }];
    const movs = prepararMovimientos(movimientosCompletos({ inversiones: [CDT] }), { cuentas });
    const de = (ids, sentido) => aplicarFiltros(movs, { ...filtrosVacios(), cuentas: ids, sentido }).length;
    expect([de(['c1'], 'salio'), de(['c1'], 'llego'), de(['c2'], 'salio')]).toEqual([1, 0, 0]);
  });
});

describe('loQueVuelve() (ADR 053 I3)', () => {
  it('cada parte vuelve a la cuenta de donde salió', () => {
    expect(loQueVuelve({ ...CDT, monto: 1_200_000, aportes: [APORTE] })).toEqual([{ cuentaId: 'c2', monto: 200_000 }, { cuentaId: 'c1', monto: 1_000_000 }]);
    expect(loQueVuelve({ ...CDT, monto: 1_200_000, aportes: [{ ...APORTE, cuentaId: 'c1' }] })).toEqual([{ cuentaId: 'c1', monto: 1_200_000 }]);
  });

  it('de una que ya se tenía no vuelve nada', () => {
    expect(loQueVuelve({ ...CDT, cuentaId: undefined })).toEqual([]);
    expect(loQueVuelve(null)).toEqual([]);
  });
});

describe('R-HF2: la inversión y sus filas', () => {
  const APERTURA = { c1: 3_000_000, c2: 500_000 };
  const saldo = id => S.cuentas.find(c => c.id === id).saldo;
  const filas = () => movimientosCompletos({ inversiones: S.inversiones });
  const cuadra = () => { for (const id of ['c1', 'c2']) expect(saldo(id) - APERTURA[id]).toBe(efectoEnCuenta(filas(), id)); };
  const mover = (id, monto) => editar('cuentas', id, { saldo: saldo(id) + monto });

  beforeAll(() => initInversiones());
  beforeEach(() => {
    document.body.innerHTML = '<div class="app-shell"></div>';
    Object.assign(S, createInitialState());
    guardar('cuentas', { id: 'c1', nombre: 'Nequi', banco: 'Nequi', tipo: 'Nequi', saldo: APERTURA.c1, activa: true });
    guardar('cuentas', { id: 'c2', nombre: 'Banco', banco: 'Bancolombia', tipo: 'Ahorros', saldo: APERTURA.c2, activa: true });
    guardar('inversiones', { ...CDT });
    mover('c1', -CDT.monto);
  });

  const distribuir = () => {
    mover('c2', -200_000);
    EventBus.emit('distribucion:aplicar', { items: [{ tipo: 'inversion', id: 'i1', monto: 200_000 }], cuentaOrigenId: 'c2' });
  };

  it('lo que pone Distribuir sube el capital y deja su fila', () => {
    distribuir();
    expect(S.inversiones[0]).toMatchObject({ monto: 1_200_000, aportes: [{ fecha: hoy(), monto: 200_000, cuentaId: 'c2', origen: 'distribucion' }] });
    cuadra();
  });

  it('eliminarla devuelve cada parte a su cuenta, y lo dice antes', async () => {
    distribuir();
    const b = document.createElement('button');
    Object.assign(b.dataset, { action: 'inversion-eliminar', id: 'i1' });
    dispatch(b, new Event('click', { cancelable: true }));
    const d = document.querySelector('body > .modal-overlay[data-open]:not([id])');
    expect(d.textContent).toContain('Se devolverán $200.000 a Banco y $1.000.000 a Nequi.');
    d.querySelector('[data-role="confirmar"]').click();
    for (let i = 0; i < 20; i++) await Promise.resolve();
    expect(S.inversiones).toEqual([]);
    expect([saldo('c1'), saldo('c2')]).toEqual([APERTURA.c1, APERTURA.c2]);
    cuadra();
  });
});
