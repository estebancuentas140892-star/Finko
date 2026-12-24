/**
 * regreso.test.js - cuándo se saluda a quien vuelve y qué se anota (REG.1, ADR 268).
 *
 * Cubre:
 * - ultimoDiaAnotado(): lo creado manda sobre la fecha del gasto; nunca después de hoy.
 * - regresoPendiente(): 5 y 30 días, "Ahora no", y quién no la ve.
 * - planDelRegreso(): de qué cuenta sale cada pago y el ajuste que queda.
 * - fraseDelRegreso(): cada forma de decir la diferencia.
 * - htmlTarjetaRegreso(), htmlPonteAlDia() y htmlRegresoListo(): copy y escape.
 */

import { describe, it, expect } from 'vitest';
import { ultimoDiaAnotado, regresoPendiente, planDelRegreso, fraseDelRegreso } from '../../modules/infra/regreso.js';
import { htmlTarjetaRegreso, htmlPonteAlDia, htmlRegresoListo } from '../../modules/ui/regreso.js';

const HOY = '2026-12-22';
const st = (fecha, o = {}) => ({
  cuentas: [{ id: 'c1', activa: true }], gastos: [{ id: 'g', fecha }], config: {}, ...o,
});
const dom = (html) => { const d = document.createElement('div'); d.innerHTML = html; return d; };

describe('ultimoDiaAnotado()', () => {
  it('un gasto viejo anotado hoy cuenta como hoy', () => {
    const s = st(null, { gastos: [{ fecha: '2026-11-01', fechaCreacion: '2026-12-22T15:00:00.000Z' }] });
    expect(ultimoDiaAnotado(s, HOY)).toBe(HOY);
  });

  it('una fecha futura no cuenta como anotada, y sin nada es null', () => {
    expect(ultimoDiaAnotado(st('2027-01-05'), HOY)).toBeNull();
    expect(ultimoDiaAnotado({}, HOY)).toBeNull();
  });

  it('mira también los aportes de metas y del fondo', () => {
    expect(ultimoDiaAnotado(st('2026-12-01', { metas: [{ aportes: [{ fecha: '2026-12-20' }] }] }), HOY)).toBe('2026-12-20');
    expect(ultimoDiaAnotado(st('2026-12-01', { ahorro: { aportes: [{ fecha: '2026-12-19' }] } }), HOY)).toBe('2026-12-19');
  });
});

describe('regresoPendiente()', () => {
  it('sale a los 5 días y cambia a los 30', () => {
    expect(regresoPendiente(st('2026-12-18'), HOY)).toBeNull();
    expect(regresoPendiente(st('2026-12-17'), HOY)).toBe('corto');
    expect(regresoPendiente(st('2026-11-23'), HOY)).toBe('corto');
    expect(regresoPendiente(st('2026-11-22'), HOY)).toBe('largo');
  });

  it('"Ahora no" la guarda hasta otros 5 días sin anotar', () => {
    expect(regresoPendiente(st('2026-12-01', { config: { regresoVisto: '2026-12-18' } }), HOY)).toBeNull();
    expect(regresoPendiente(st('2026-12-01', { config: { regresoVisto: '2026-12-17' } }), HOY)).toBe('corto');
    expect(regresoPendiente(st('2026-12-01', { config: { regresoVisto: 7 } }), HOY)).toBe('corto');
  });

  it('no sale sin una cuenta activa ni a quien no ha anotado gastos o ingresos', () => {
    expect(regresoPendiente(st('2026-12-01', { cuentas: [{ id: 'c1', activa: false }] }), HOY)).toBeNull();
    expect(regresoPendiente({ cuentas: [{ id: 'c1', fechaCreacion: '2026-12-01T15:00:00.000Z' }] }, HOY)).toBeNull();
  });
});

describe('planDelRegreso()', () => {
  const NEQUI = { id: 'n', saldo: 842_000, real: 610_000 };

  it('el pago sale de la cuenta que bajó y el resto queda como ajuste', () => {
    expect(planDelRegreso([NEQUI, { id: 'e', saldo: 120_000, real: 120_000 }], [{ id: 'k', monto: 180_000 }])).toEqual({
      pagos: [{ id: 'k', monto: 180_000, cuentaId: 'n' }],
      ajustes: [{ cuentaId: 'n', monto: -52_000 }],
      menos: 232_000, mas: 0, explicado: 180_000,
    });
  });

  it('si ninguna cuenta bajó tanto, el pago queda sin cuenta y no toca saldos', () => {
    const plan = planDelRegreso([{ id: 'n', saldo: 100, real: 100 }], [{ id: 'k', monto: 50 }]);
    expect(plan.pagos).toEqual([{ id: 'k', monto: 50, cuentaId: null }]);
    expect(plan.ajustes).toEqual([]);
  });

  it('dos pagos no se cubren con la misma baja', () => {
    const plan = planDelRegreso([NEQUI], [{ id: 'a', monto: 60_000 }, { id: 'b', monto: 200_000 }]);
    expect(plan.pagos).toEqual([{ id: 'b', monto: 200_000, cuentaId: 'n' }, { id: 'a', monto: 60_000, cuentaId: null }]);
    expect(plan.ajustes).toEqual([{ cuentaId: 'n', monto: -32_000 }]);
  });

  it('pagos y ajustes dejan cada cuenta en lo que la persona dijo', () => {
    const cuentas = [NEQUI, { id: 'e', saldo: 50_000.5, real: 90_000 }];
    const plan = planDelRegreso(cuentas, [{ id: 'k', monto: 180_000 }]);
    for (const c of cuentas) {
      const pagos = plan.pagos.filter(p => p.cuentaId === c.id).reduce((a, p) => a + p.monto, 0);
      const ajuste = plan.ajustes.find(a => a.cuentaId === c.id)?.monto ?? 0;
      expect(c.saldo - pagos + ajuste).toBe(c.real);
    }
  });
});

describe('fraseDelRegreso()', () => {
  const frase = (real, pagos = []) => fraseDelRegreso(
    planDelRegreso([{ id: 'n', saldo: 500_000, real }], pagos), pagos.map(p => ({ id: p.id, nombre: p.id })));
  const EPM = { id: 'EPM', monto: 100_000 };

  it('dice lo que falta según lo que lo explica', () => {
    expect(frase(500_000)).toBe('');
    expect(frase(400_000)).toBe('Hay $100.000 menos, sin detalle. No pasa nada si no te acuerdas.');
    expect(frase(400_000, [EPM])).toBe('Hay $100.000 menos: son de EPM.');
    expect(frase(350_000, [EPM])).toBe('Hay $150.000 menos: $100.000 son de EPM y $50.000 quedan sin detalle. No pasa nada si no te acuerdas.');
    expect(frase(300_000, [EPM, { id: 'Claro', monto: 100_000 }])).toBe('Hay $200.000 menos: son de lo que ya pagaste.');
    expect(frase(600_000)).toBe('Hay $100.000 más. Queda anotado como un ajuste.');
  });
});

describe('lo que se ve', () => {
  it('la tarjeta escapa el nombre y cambia si algo quedó a medias', () => {
    const d = dom(htmlTarjetaRegreso('corto', { nombre: '<b>Ana</b>' }));
    expect(d.querySelector('h2').textContent).toBe('Qué bueno verte, <b>Ana</b>');
    expect(dom(htmlTarjetaRegreso('corto', { sigue: true })).querySelector('.btn-primary').textContent).toBe('Seguir');
    expect(dom(htmlTarjetaRegreso('largo')).querySelector('.btn-primary').textContent).toBe('Empezar desde hoy');
  });

  it('la hoja sin pagos no pregunta por ellos; un fijo atrasado dice cuántos', () => {
    const cuentas = [{ id: 'n', nombre: 'Nequi', saldo: 1000 }];
    expect(dom(htmlPonteAlDia({ tipo: 'corto', cuentas, pagos: [] })).querySelector('fieldset')).toBeNull();
    const d = dom(htmlPonteAlDia({ tipo: 'corto', cuentas, pagos: [{ id: 'k', descripcion: 'EPM', monto: 360_000, periodos: 2 }] }));
    expect(d.querySelector('fieldset').textContent).toContain('2 pagos, $360.000');
    expect(d.querySelectorAll('input[type="radio"]:checked')).toHaveLength(0);
  });

  it('el cierre no dice "al día" si queda algo por pagar', () => {
    expect(dom(htmlRegresoListo({ total: '$1', faltan: ['EPM'], proximo: null })).textContent).toContain('Queda por pagar EPM.');
    expect(dom(htmlRegresoListo({ total: '$1', faltan: ['EPM'], proximo: null })).textContent).not.toContain('Ya estás al día');
    expect(dom(htmlRegresoListo({ total: '$1', faltan: [], proximo: null })).textContent).toContain('Ya estás al día');
  });
});
