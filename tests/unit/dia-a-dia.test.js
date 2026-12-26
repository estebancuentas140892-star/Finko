/**
 * dia-a-dia.test.js - Día a día en el teléfono (ADR 276): el reparto por
 * categoría, las piezas y cómo se acomodan, las semanas, el ritmo y el límite.
 */

import { describe, it, expect } from 'vitest';
import { acomodo, limiteDeLaCategoria, piezasDelMes, rangoDeLaSemana, ritmoDelMes, semanasDelDia } from '../../modules/dominio/gastos/dia-datos.js';
import { repartoPorCategoria, semanasDelMes, agruparPorDia } from '../../modules/dominio/gastos/logic.js';

const g = (fecha, monto, categoria = 'Mercado') => ({ fecha, monto, categoria });

describe('repartoPorCategoria', () => {
  it('de más a menos, con su porcentaje redondeado', () => {
    const r = repartoPorCategoria([g('', 54, 'Mercado'), g('', 22, 'Restaurantes'), g('', 22, 'Ropa'), g('', 2, 'Transporte')]);
    expect(r.map(x => [x.categoria, x.pct])).toEqual([['Mercado', 54], ['Restaurantes', 22], ['Ropa', 22], ['Transporte', 2]]);
  });

  it('sin categoría cuenta como Otros y lo que suma cero no entra', () => {
    expect(repartoPorCategoria([{ monto: 10 }, g('', 0, 'Café')])).toEqual([{ categoria: 'Otros', total: 10, pct: 100 }]);
  });
});

describe('semanasDelMes', () => {
  it('de lunes a domingo, la más reciente primero, recortadas al mes', () => {
    const dias = agruparPorDia([
      g('2026-11-19', 12_000), g('2026-11-17', 38_000),
      g('2026-11-13', 300_000), g('2026-11-11', 8_000),
      g('2026-11-01', 5_000),
    ]);
    const s = semanasDelMes(dias, 2026, 10);
    expect(s.map(x => [x.desde, x.hasta, x.cantidad, x.total])).toEqual([
      [16, 22, 2, 50_000],
      [9, 15, 2, 308_000],
      [1, 1, 1, 5_000],
    ]);
    expect(s[0].dias.map(d => d.fecha)).toEqual(['2026-11-19', '2026-11-17']);
  });

  it('la última semana del mes termina el último día', () => {
    const s = semanasDelMes(agruparPorDia([g('2026-09-30', 1)]), 2026, 8);
    expect([s[0].desde, s[0].hasta]).toEqual([28, 30]);
  });
});

describe('piezasDelMes', () => {
  const nombres = lista => piezasDelMes(lista).map(p => p.categoria ?? `Otras ${p.otras.length}`);

  it('cuatro con nombre como mucho; las demás, juntas y con su total', () => {
    const lista = [g('', 60, 'Mercado'), g('', 19, 'Ropa'), g('', 18, 'Restaurantes'), g('', 12, 'Carro o moto'), g('', 11, 'Mascotas'), g('', 5, 'Café')];
    expect(nombres(lista)).toEqual(['Mercado', 'Ropa', 'Restaurantes', 'Carro o moto', 'Otras 2']);
    const otras = piezasDelMes(lista).at(-1);
    expect(otras.total).toBe(16);
    expect(otras.otras.map(o => [o.categoria, o.total])).toEqual([['Mascotas', 11], ['Café', 5]]);
  });

  it('desde la tercera, solo si pesa; una suelta va con su nombre', () => {
    expect(nombres([g('', 90, 'Mercado'), g('', 5, 'Ropa'), g('', 3, 'Café'), g('', 2, 'Salud')])).toEqual(['Mercado', 'Ropa', 'Otras 2']);
    expect(nombres([g('', 90, 'Mercado'), g('', 8, 'Ropa'), g('', 2, 'Café')])).toEqual(['Mercado', 'Ropa', 'Café']);
  });

  it('las partes suman el mes entero, y sin gastos no hay piezas', () => {
    const p = piezasDelMes([g('', 7, 'Mercado'), g('', 2, 'Ropa'), g('', 1, 'Café')]);
    expect(p.reduce((t, x) => t + x.parte, 0)).toBeCloseTo(1);
    expect(piezasDelMes([])).toEqual([]);
  });
});

describe('acomodo', () => {
  const totales = (...t) => t.map(total => ({ total }));

  it('la primera a lo ancho y las demás de a dos; si dos casi empatan, van a la par', () => {
    expect(acomodo(totales(9))).toEqual({ grandes: 1, filas: [[0]] });
    expect(acomodo(totales(47, 15, 14, 9, 15))).toEqual({ grandes: 1, filas: [[0], [1, 2], [3, 4]] });
    expect(acomodo(totales(26, 25, 16, 16, 17))).toEqual({ grandes: 2, filas: [[0, 1], [2, 3], [4]] });
  });

  it('ningún renglón lleva más de dos, y todas salen una sola vez', () => {
    for (const t of [totales(8, 1), totales(8, 3, 2), totales(8, 8, 8), totales(8, 4, 3, 2), totales(9, 9, 4, 3)]) {
      const { filas } = acomodo(t);
      expect(Math.max(...filas.map(x => x.length))).toBeLessThanOrEqual(2);
      expect(filas.flat()).toEqual(t.map((_, i) => i));
    }
  });
});

describe('semanasDelDia', () => {
  const datos = { anio: 2026, mes: 11, hoyISO: '2026-12-22' };

  it('esta semana abierta, las demás plegadas de la más nueva a la más vieja', () => {
    const s = semanasDelDia([g('2026-12-21', 10), g('2026-12-19', 20), g('2026-12-08', 30)], datos);
    expect(s.titulo).toBe('Esta semana');
    expect(s.abierta.total).toBe(10);
    expect(s.plegadas.map(x => [rangoDeLaSemana(x), x.total])).toEqual([['Del 14 al 20', 20], ['Del 7 al 13', 30]]);
  });

  it('en un mes que ya pasó no hay "Esta semana"', () => {
    const s = semanasDelDia([g('2026-11-20', 10)], { ...datos, mes: 10 });
    expect(s.titulo).not.toBe('Esta semana');
  });
});

describe('ritmoDelMes y limiteDeLaCategoria', () => {
  it('promedio por día y estimado; la primera semana no se estima', () => {
    expect(ritmoDelMes([g('2026-12-02', 220)], { anio: 2026, mes: 11, hoyISO: '2026-12-22' })).toEqual({ promedio: 10, dias: 22, estimado: 310 });
    expect(ritmoDelMes([g('2026-12-02', 30)], { anio: 2026, mes: 11, hoyISO: '2026-12-03' }).estimado).toBeNull();
  });

  it('lo que queda del límite; pasado, en negativo; sin límite, null', () => {
    const con = monto => ({ presupuestos: [{ id: 'p', categoria: 'Mercado', montoMensual: monto, activo: true }], gastos: [g('2026-12-02', 150)], anio: 2026, mes: 11 });
    expect(limiteDeLaCategoria('Mercado', con(200))).toEqual({ gastado: 150, limite: 200, queda: 50 });
    expect(limiteDeLaCategoria('Mercado', con(100)).queda).toBe(-50);
    expect(limiteDeLaCategoria('Ropa', con(100))).toBeNull();
  });
});
