/**
 * semana.test.js - "Tu semana con Tino" (SEM.1, ADR 269).
 *
 * Cubre:
 * - lunesDe() y semanaPendiente(): de lunes a miércoles, una vez, con algo que contar.
 * - resumenSemana(): lunes a domingo, solo día a día, y cuándo no compara.
 * - loBueno(), comoTeFue(), opcionesParaCuidar() y pagosDeLaSemana().
 * - El HTML de los pasos: copy, singular y plural, y escape.
 */

import { describe, it, expect } from 'vitest';
import {
  lunesDe, semanaPendiente, resumenSemana, loBueno, comoTeFue, opcionesParaCuidar, pagosDeLaSemana,
} from '../../modules/infra/semana.js';
import { htmlComoTeFue, htmlLoBueno, htmlLoQueSigue, htmlPaso } from '../../modules/ui/semana.js';

const HOY = '2026-12-21'; // lunes
const g = (fecha, monto, categoria = 'Mercado', o = {}) => ({ id: `${fecha}-${monto}`, fecha, monto, categoria, ...o });
const SEMANA = [g('2026-12-14', 18_000, 'Antojos'), g('2026-12-17', 32_000, 'Restaurantes'), g('2026-12-19', 98_000), g('2026-12-19', 14_000, 'Antojos'), g('2026-12-20', 10_000)];
const PREVIA = [g('2026-12-07', 100_000), g('2026-12-10', 50_000, 'Restaurantes'), g('2026-12-13', 50_000)];
const st = (o = {}) => ({ cuentas: [{ id: 'c1', activa: true, saldo: 500_000 }], gastos: [...SEMANA, ...PREVIA], compromisos: [], config: {}, ...o });
const EPM = { id: 'k1', descripcion: 'EPM', tipo: 'fijo', monto: 180_000, frecuencia: 'Mensual', diaPago: 18, activo: true, fechaCreacion: '2026-12-01T15:00:00.000Z' };
const CLARO = { ...EPM, id: 'k2', descripcion: 'Claro', monto: 95_000, diaPago: 24 };
const pago = (fecha, c) => g(fecha, c.monto, 'Gastos fijos', { compromisoId: c.id });
const texto = (html) => { const d = document.createElement('div'); d.innerHTML = html; return d.textContent.replace(/\s+/g, ' ').trim(); };

describe('lunesDe()', () => {
  it('la semana va de lunes a domingo, también al cambiar de año', () => {
    expect(lunesDe(HOY)).toBe(HOY);
    expect(lunesDe('2026-12-27')).toBe(HOY);
    expect(lunesDe('2027-01-01')).toBe('2026-12-28');
  });
});

describe('semanaPendiente()', () => {
  it('sale de lunes a miércoles', () => {
    for (const d of ['2026-12-21', '2026-12-22', '2026-12-23']) expect(semanaPendiente(st(), d)).toBe(true);
    for (const d of ['2026-12-24', '2026-12-27']) expect(semanaPendiente(st(), d)).toBe(false);
  });

  it('atendida no vuelve hasta el otro lunes', () => {
    const s = st({ config: { semanaVista: HOY } });
    expect(semanaPendiente(s, '2026-12-22')).toBe(false);
    s.gastos.push(g('2026-12-22', 1000), g('2026-12-23', 1000), g('2026-12-24', 1000));
    expect(semanaPendiente(s, '2026-12-28')).toBe(true);
  });

  it('sin cuenta, recién llegado o sin nada que contar no sale', () => {
    expect(semanaPendiente(st({ cuentas: [] }), HOY)).toBe(false);
    expect(semanaPendiente(st({ gastos: [g(HOY, 5000)], compromisos: [CLARO] }), HOY)).toBe(false);
    expect(semanaPendiente(st({ gastos: [g('2026-12-19', 5000)] }), HOY)).toBe(false);
    expect(semanaPendiente(st({ gastos: [g('2026-12-19', 5000)], compromisos: [CLARO] }), HOY)).toBe(true);
    expect(semanaPendiente({}, HOY)).toBe(false);
  });
});

describe('resumenSemana()', () => {
  it('suma de lunes a domingo, encuentra el día y compara', () => {
    const r = resumenSemana(st().gastos, HOY);
    expect(r).toMatchObject({ total: 172_000, anterior: 200_000, dias: [18_000, 0, 0, 32_000, 0, 112_000, 10_000], diasAnotados: 4 });
    expect(r.mayor).toMatchObject({ dia: 5, total: 112_000, categoria: 'Mercado' });
    expect(r.mayor.parte).toBeCloseTo(0.875);
  });

  it('no cuenta pagos de fijos ni lo de esta semana', () => {
    const gastos = [...SEMANA, pago('2026-12-18', EPM), g(HOY, 9000)];
    expect(resumenSemana(gastos, HOY).total).toBe(172_000);
  });

  it('con menos de tres gastos no resume; con pocos antes, no compara', () => {
    expect(resumenSemana(SEMANA.slice(0, 2), HOY)).toBeNull();
    expect(resumenSemana([...SEMANA, PREVIA[0]], HOY)).toMatchObject({ anterior: null, subio: null });
  });

  it('dice qué categoría subió más', () => {
    const gastos = [...SEMANA, g('2026-12-07', 1000), g('2026-12-08', 1000), g('2026-12-09', 1000, 'Restaurantes')];
    expect(resumenSemana(gastos, HOY).subio).toEqual({ categoria: 'Mercado', delta: 106_000 });
  });
});

describe('loBueno() y comoTeFue()', () => {
  const cuidar = (base) => ({ semanaCuidar: { categoria: 'Restaurantes', base, desde: '2026-12-14' } });

  it('un pago cuenta solo si salió en su fecha o antes', () => {
    const con = (fecha) => { const s = st({ compromisos: [EPM] }); s.gastos.push(pago(fecha, EPM)); return loBueno(s, resumenSemana(s.gastos, HOY), HOY).pagos; };
    expect(con('2026-12-18')).toEqual([{ nombre: 'EPM', monto: 180_000 }]);
    expect(con('2026-12-19')).toEqual([]);
  });

  it('junta lo guardado en metas, reservas y fondo de esa semana', () => {
    const s = st({
      metas: [{ nombre: 'Viaje', aportes: [{ fecha: '2026-12-15', monto: 50_000 }, { fecha: '2026-12-01', monto: 9000 }] }],
      apartados: [{ nombre: 'SOAT', aportes: [] }], ahorro: { aportes: [{ fecha: '2026-12-20', monto: 20_000 }] },
    });
    expect(loBueno(s, resumenSemana(s.gastos, HOY), HOY).guardado)
      .toEqual([{ nombre: 'Viaje', monto: 50_000 }, { nombre: 'tu fondo de emergencia', monto: 20_000 }]);
  });

  it('lo que eligió cuidar: logrado, no logrado, sin datos y de otra semana', () => {
    const fue = (config, gastos = st().gastos) => comoTeFue(st({ config }), resumenSemana(gastos, HOY), HOY);
    expect(fue(cuidar(62_000))).toEqual({ categoria: 'Restaurantes', antes: 62_000, ahora: 32_000, logrado: true });
    expect(fue(cuidar(20_000)).logrado).toBe(false);
    expect(fue(cuidar(62_000), [])).toMatchObject({ ahora: null, logrado: false });
    expect(fue({ semanaCuidar: { categoria: 'Restaurantes', base: 1, desde: '2026-12-07' } })).toBeNull();
    expect(fue({})).toBeNull();
  });
});

describe('opcionesParaCuidar()', () => {
  it('ofrece hasta dos que no sean necesidad ni "Otros"', () => {
    const gastos = [...SEMANA, g('2026-12-15', 200_000, 'Otros'), g('2026-12-15', 10_000, 'Ropa')];
    expect(opcionesParaCuidar(resumenSemana(gastos, HOY)).map(o => o.categoria)).toEqual(['Antojos', 'Restaurantes']);
    expect(opcionesParaCuidar(null)).toEqual([]);
  });
});

describe('pagosDeLaSemana()', () => {
  it('lo vencido primero y luego hasta el domingo, sin repetir', () => {
    const s = st({ compromisos: [CLARO, EPM, { ...EPM, id: 'k3', descripcion: 'Arriendo', diaPago: 28 }] });
    expect(pagosDeLaSemana(s, HOY)).toEqual([
      { id: 'k1', nombre: 'EPM', monto: 180_000, dias: -3 },
      { id: 'k2', nombre: 'Claro', monto: 95_000, dias: 3 },
    ]);
  });
});

describe('los pasos', () => {
  const base = { total: 245_000, anterior: 286_000, dias: [1, 0, 0, 0, 0, 2, 0], subio: null, mayor: { dia: 5, total: 2, categoria: 'Mercado', parte: 0.9 } };

  it('cómo te fue: menos, más, igual y sin comparar', () => {
    expect(texto(htmlComoTeFue(base))).toContain('$41.000 menos que la semana anterior');
    expect(texto(htmlComoTeFue(base))).toContain('El sábado fue el día de más gasto: $2, casi todo en Mercado.');
    const mas = texto(htmlComoTeFue({ ...base, anterior: 200_000, subio: { categoria: 'Ropa', delta: 40_000 } }));
    expect(mas).toContain('$45.000 más que la semana anterior');
    expect(mas).toContain('Lo que más subió fue Ropa: $40.000 más.');
    expect(texto(htmlComoTeFue({ ...base, anterior: 245_000 }))).toContain('Igual que la semana anterior');
    expect(texto(htmlComoTeFue({ ...base, anterior: null }))).not.toContain('semana anterior');
  });

  it('lo bueno: sin hechos no hay paso; varios se juntan', () => {
    const nada = { cuidado: null, pagos: [], guardado: [], diasAnotados: 0 };
    expect(htmlLoBueno(nada)).toBe('');
    const t = texto(htmlLoBueno({
      cuidado: { categoria: 'Ropa', antes: 60_000, ahora: 0 }, diasAnotados: 6,
      pagos: [{ nombre: 'EPM', monto: 1000 }, { nombre: 'Claro', monto: 2000 }], guardado: [{ nombre: '<b>Viaje</b>', monto: 500 }],
    }));
    expect(t).toContain('No gastaste nada en eso');
    expect(t).toContain('Hiciste 2 pagos a tiempo');
    expect(t).toContain('$3.000');
    expect(t).toContain('Para <b>Viaje</b>');
  });

  it('lo que sigue: alcanza, falta, sin pagos y más de tres', () => {
    const p = (n) => Array.from({ length: n }, (_, i) => ({ id: `${i}`, nombre: `P${i}`, monto: 100, dias: i - 1 }));
    const ver = (o) => texto(htmlLoQueSigue({ pagos: p(1), disponible: 1000, opciones: [], fue: null, conResumen: true, ...o }));
    expect(ver({})).toContain('Ya venció');
    expect(ver({})).toContain('Después de pagarlo te quedan $900.');
    expect(ver({ disponible: 40 })).toContain('Te faltan $60 para pagarlo.');
    // Lo que llega antes del pago lo cubre; lo que llega después, no (ADR 302).
    const dosDias = [{ id: 'x', nombre: 'Luz', monto: 100, dias: 2 }];
    expect(ver({ pagos: dosDias, disponible: 40, llegan: [{ monto: 500, dias: 2 }] })).toContain('Te alcanza con lo que te llega antes.');
    expect(ver({ pagos: dosDias, disponible: 40, llegan: [{ monto: 500, dias: 3 }] })).toContain('Te faltan $60 para pagarlo.');
    expect(ver({ pagos: dosDias, disponible: 40, llegan: [{ monto: 20, dias: 1 }] })).toContain('Te faltan $40 para pagarlo.');
    expect(ver({ pagos: [] })).toContain('No tienes pagos esta semana.');
    expect(ver({ pagos: p(5) })).toContain('Y 2 más. En total son $500. Después de pagarlos te quedan $500.');
    expect(ver({})).not.toContain('cuidar');
    expect(ver({ fue: { categoria: 'Ropa', antes: 10, ahora: 20, logrado: false } })).toContain('Ropa pasó de $10 a $20. Puedes intentarlo otra vez.');
    expect(ver({ fue: { categoria: 'Ropa', antes: 10, ahora: null, logrado: false } })).toContain('no alcanzan los datos');
  });

  it('los botones cambian con el paso; uno solo no lleva avance', () => {
    expect(texto(htmlPaso('', 1, 3))).toBe('Paso 1 de 3 Siguiente');
    expect(texto(htmlPaso('', 3, 3))).toBe('Paso 3 de 3 Atrás Listo');
    expect(texto(htmlPaso('', 1, 1))).toBe('Listo');
  });
});
