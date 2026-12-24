/**
 * Límites en el teléfono (ADR 290): las cuentas (`limites-mes.js`) y la
 * pantalla (`telefono.js`). Lo que se abre al tocar va en
 * `tests/e2e/limites-telefono.test.js`.
 */

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { S } from '../../modules/core/state.js';
import * as lim from '../../modules/dominio/presupuesto/limites-mes.js';
import { totalAsignadoMensual, resumenLimitesDelMes } from '../../modules/dominio/presupuesto/logic.js';
import { alternarSinLimite, htmlLimitesTelefono } from '../../modules/dominio/presupuesto/telefono.js';

let n = 0;
const gasto = (categoria, monto, fecha = '2026-12-03', mas = {}) => ({ id: `g${n += 1}`, descripcion: categoria, categoria, monto, fecha, ...mas });
const limite = (categoria, montoMensual, mas = {}) => ({ id: categoria, categoria, montoMensual, activo: true, fechaCreacion: '2026-09-02T15:00:00.000Z', ...mas });
const datos = (mas = {}) => ({ presupuestos: [], gastos: [], personalizadas: [], anio: 2026, mes: 11, hoyISO: '2026-12-22', ...mas });

describe('Cuánto era el límite en cada mes', () => {
  it('los meses que ya pasaron conservan el suyo al cambiarlo', () => {
    const p = limite('Café', 100_000);
    const nuevo = { ...p, ...lim.conMontoNuevo(p, 150_000, '2026-12-22') };
    expect(nuevo.montosAntes).toEqual([{ hasta: '2026-11', monto: 100_000 }]);
    expect([lim.montoDelMes(nuevo, '2026-08'), lim.montoDelMes(nuevo, '2026-10'), lim.montoDelMes(nuevo, '2026-12')]).toEqual([null, 100_000, 150_000]);
  });
  it('dos cambios en el mismo mes guardan uno solo', () => {
    const p = limite('Café', 100_000);
    const uno = { ...p, ...lim.conMontoNuevo(p, 150_000, '2026-12-05') };
    expect(lim.conMontoNuevo(uno, 90_000, '2026-12-22').montosAntes).toEqual(uno.montosAntes);
  });
  it('en enero, lo anterior va hasta diciembre', () => {
    expect(lim.conMontoNuevo(limite('Café', 1000), 2000, '2027-01-03').montosAntes[0].hasta).toBe('2026-12');
  });
  it('si se puso este mes o el valor es el mismo, no hay nada que guardar', () => {
    expect(lim.conMontoNuevo(limite('Café', 1000, { fechaCreacion: '2026-12-02T15:00:00.000Z' }), 2000, '2026-12-22').montosAntes).toEqual([]);
    expect(lim.conMontoNuevo(limite('Café', 1000), 1000, '2026-12-22').montosAntes).toEqual([]);
  });
  it('sin fecha de creación vale para todos los meses', () => {
    expect(lim.montoDelMes({ categoria: 'Café', montoMensual: 5000 }, '2020-01')).toBe(5000);
  });
});

describe('Cómo va el mes', () => {
  it('el más lleno primero, con lo que queda, lo que se pasó y lo que puede gastar por día', () => {
    const m = lim.limitesDelMes(datos({
      presupuestos: [limite('Mercado', 900_000), limite('Restaurantes', 150_000), limite('Ropa', 100_000)],
      gastos: [gasto('Mercado', 598_900), gasto('Restaurantes', 186_000), gasto('Ropa', 80_000)],
    }));
    expect(m.filas.map(x => [x.nombre, x.queda, x.paso, x.cerca, x.porDia])).toEqual([
      ['Restaurantes', -36_000, true, false, 0], ['Ropa', 20_000, false, true, 2000], ['Mercado', 301_100, false, false, 30_100],
    ]);
    expect(m).toMatchObject({ total: 1_150_000, usado: 864_900, queda: 285_100, dias: 10, pasado: false });
  });
  it('justo en el límite está cerca, no pasado', () => {
    expect(lim.limitesDelMes(datos({ presupuestos: [limite('Ropa', 50_000)], gastos: [gasto('Ropa', 50_000)] })).filas[0]).toMatchObject({ queda: 0, paso: false, cerca: true, porDia: 0 });
  });
  it('en un mes que ya pasó no hay días ni por día, y un límite de después no sale', () => {
    const m = lim.limitesDelMes(datos({ mes: 9, presupuestos: [limite('Ropa', 50_000), limite('Café', 9000, { fechaCreacion: '2026-12-02T15:00:00.000Z' })], gastos: [gasto('Ropa', 10_000, '2026-10-04')] }));
    expect(m.filas.map(x => x.nombre)).toEqual(['Ropa']);
    expect(m).toMatchObject({ dias: 0, pasado: true });
    expect(m.filas[0].porDia).toBe(0);
  });
  it('el último día queda uno, contando hoy', () => {
    expect(lim.diasQueFaltan({ anio: 2026, mes: 11, hoyISO: '2026-12-31' })).toBe(1);
  });
  it('una parte cuya categoría también tiene límite no se suma dos veces, ni aquí ni en el computador', () => {
    const presupuestos = [limite('Restaurantes', 200_000), { ...limite('Restaurantes', 60_000), id: 'parte', soloParte: true, subcategorias: { 'rest-domicilio': 60_000 } }];
    const gastos = [gasto('Restaurantes', 40_000, '2026-12-03', { subcategoriaId: 'rest-domicilio' })];
    const m = lim.limitesDelMes(datos({ presupuestos, gastos }));
    expect(m).toMatchObject({ total: 200_000, usado: 40_000 });
    expect(m.filas.find(x => x.p.id === 'parte')).toMatchObject({ nombre: 'Domicilio', parteDe: 'Restaurantes', yaSumada: true });
    expect(totalAsignadoMensual(presupuestos)).toBe(200_000);
    expect(resumenLimitesDelMes(presupuestos, gastos, 2026, 12)).toMatchObject({ asignado: 200_000, gastado: 40_000 });
  });
  it('sin límite: solo las que pueden llevar uno, con las que creó la persona', () => {
    const lista = lim.sinLimite(datos({ presupuestos: [limite('Café', 1000)], personalizadas: [{ nombre: 'Cerámica' }], gastos: [gasto('Café', 500), gasto('Ropa', 900), gasto('Cerámica', 700), gasto('Gastos fijos', 9000)] }));
    expect(lista.map(x => x.categoria)).toEqual(['Ropa', 'Cerámica']);
  });
});

describe('Un límite por dentro', () => {
  const gastos = [
    gasto('Restaurantes', 46_000, '2026-12-02', { subcategoriaId: 'rest-domicilio' }), gasto('Restaurantes', 22_000, '2026-12-09', { subcategoriaId: 'rest-almuerzo' }), gasto('Restaurantes', 10_000, '2026-12-05'),
    gasto('Restaurantes', 168_500, '2026-10-05'), gasto('Restaurantes', 141_000, '2026-11-05'),
  ];
  const p = limite('Restaurantes', 150_000);
  it('sus gastos, el más reciente primero, y en qué se van', () => {
    const d = datos({ presupuestos: [p], gastos });
    expect(lim.gastosDelLimite(p, d).map(g => g.monto)).toEqual([22_000, 10_000, 46_000]);
    expect(lim.partesDelLimite(p, d).map(x => x.gastado)).toEqual([46_000, 22_000, 10_000]);
    expect(lim.partesDelLimite(p, d).at(-1).nombre).toBe('Lo demás');
  });
  it('los meses anteriores empiezan en el primero con gastos', () => {
    const meses = lim.mesesAnteriores(p, datos({ gastos }));
    expect(meses).toEqual([{ anio: 2026, mes: 9, gastado: 168_500, limite: 150_000 }, { anio: 2026, mes: 10, gastado: 141_000, limite: 150_000 }]);
    expect(lim.promedioDe(meses)).toBe(155_000);
    expect(lim.promedioDe(meses.slice(1))).toBe(0);
    expect(lim.mesesAnteriores(p, datos())).toEqual([]);
  });
});

describe('Lo que se sugiere', () => {
  it('deja aire: lo gastado este mes no lo pone ya cerca', () => {
    const v = lim.valorSugerido([gasto('Ropa', 189_900)], 'Ropa', '2026-12-22');
    expect(v).toBe(240_000);
    expect(lim.valorSugerido([], 'Ropa', '2026-12-22')).toBe(0);
  });
  it('el primero es en lo que más ha gastado; sin gastos, uno para empezar', () => {
    expect(lim.primerLimite(datos({ gastos: [gasto('Café', 9000), gasto('Ropa', 189_900)] }))).toEqual({ categoria: 'Ropa', monto: 240_000, gastado: 189_900 });
    expect(lim.primerLimite(datos())).toEqual({ ...lim.PARA_EMPEZAR, gastado: 0 });
  });
  it('los gastos pequeños se juntan por nombre y proponen la categoría que no tiene límite', () => {
    const d = datos({ presupuestos: [limite('Café', 1000)], gastos: [gasto('Café', 5000), gasto('Café', 4000), gasto('Snacks', 3000), gasto('Ropa', 90_000)], personalizadas: [{ nombre: 'Snacks' }] });
    expect(lim.gastosPequenos(d, 10_000, g => g.descripcion)).toMatchObject({ cuantos: 3, total: 12_000, grupos: [{ nombre: 'Café', veces: 2, total: 9000 }, { nombre: 'Snacks', veces: 1 }], paraLimite: 'Snacks' });
  });
});

describe('La pantalla', () => {
  const dibujar = () => { document.body.innerHTML = htmlLimitesTelefono(); return document.body; };
  const texto = el => el.textContent.replace(/\s+/g, ' ').trim();
  beforeEach(() => {
    vi.useFakeTimers({ now: new Date(2026, 11, 22, 12) });
    Object.assign(S, { categoriasPersonalizadas: [], config: { nivel: 'principiante' }, presupuestos: [], gastos: [] });
  });
  afterEach(() => { vi.useRealTimers(); document.body.innerHTML = ''; });

  it('sin nada dice qué es un límite y ofrece uno', () => {
    const b = dibujar();
    expect(texto(b.querySelector('.dia-cabeza'))).toBe('Estás en diciembre Todavía no tienes límitesPon uno y aquí verás cuánto te queda.');
    expect(b.querySelector('.lim-primero').textContent).toContain('empezar por Restaurantes. Lo puedes cambiar.');
    expect(b.querySelector('[data-action="limite-primero"]')).not.toBeNull();
    expect(b.querySelector('.lim-pequenos')).toBeNull();
  });
  it('con límites: cuánto queda, cada uno con su estado y sin botones sueltos', () => {
    S.presupuestos = [limite('Restaurantes', 150_000), limite('Mercado', 900_000)];
    S.gastos = [gasto('Restaurantes', 186_000), gasto('Mercado', 598_900)];
    const b = dibujar();
    expect(texto(b.querySelector('.dia-cabeza'))).toBe('Te quedan en diciembre $265.100 Usaste $784.900 de $1.050.000Faltan 10 días, contando hoy');
    const filas = [...b.querySelectorAll('.lim-fila')];
    expect(filas.map(x => x.getAttribute('aria-label').replace(/\u00a0/g, ' '))).toEqual([
      'Restaurantes. Te pasaste $36.000. Llevas $186.000 de $150.000. Ver detalle', 'Mercado. Te quedan $301.100. Llevas $598.900 de $900.000. Ver detalle',
    ]);
    expect(filas[0].querySelector('.lim-barra__mas')).not.toBeNull();
    expect(b.querySelector('.lim-dia, .lim-meses, .nudge, .franja-alerta')).toBeNull();
  });
  it('Intermedio suma el por día; Avanzado, además, las partes y los meses', () => {
    S.presupuestos = [limite('Mercado', 900_000)];
    S.gastos = [gasto('Mercado', 598_900), gasto('Mercado', 791_600, '2026-11-03')];
    S.config = { nivel: 'intermedio' };
    expect(texto(dibujar().querySelector('.lim-dia'))).toBe('Puedes gastar $30.100 por día');
    expect(document.querySelector('.lim-meses')).toBeNull();
    S.config = { nivel: 'avanzado' };
    expect(texto(dibujar().querySelector('.lim-meses'))).toBe('Nov$791.600');
  });
  it('sin límite: tres a la vista y "Ver todas" con cuántas son', () => {
    S.gastos = ['Ropa', 'Café', 'Mascotas', 'Mercado'].map(c => gasto(c, 50_000));
    expect(dibujar().querySelectorAll('.lim-sin')).toHaveLength(3);
    expect(document.querySelector('.lim-ver').textContent).toBe('Ver todas (4)');
    alternarSinLimite();
    expect(dibujar().querySelectorAll('.lim-sin')).toHaveLength(4);
    alternarSinLimite();
  });
  it('con los montos ocultos no sale ninguna cifra ni barra', () => {
    S.presupuestos = [limite('Mercado', 900_000)];
    S.gastos = [gasto('Mercado', 598_900), gasto('Ropa', 90_000)];
    S.config = { nivel: 'avanzado', ocultarSaldo: true };
    const b = dibujar();
    expect(b.querySelector('.lim-barra')).toBeNull();
    expect(b.innerHTML).not.toMatch(/598\.900|90\.000|900\.000/);
  });
  it('un límite de gastos pequeños va de último y no se repite la tarjeta', () => {
    S.config = { nivel: 'principiante', hormiga: { tope: 20_000, limite: 150_000 } };
    S.presupuestos = [limite('Mercado', 900_000)];
    S.gastos = [gasto('Café', 9500), gasto('Café', 5000)];
    const b = dibujar();
    expect([...b.querySelectorAll('.lim-fila')].at(-1).dataset.action).toBe('hormiga-detalle');
    expect(b.querySelector('.lim-pequenos')).toBeNull();
  });
});
