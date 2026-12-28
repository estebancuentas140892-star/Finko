/**
 * regreso.test.js - cuándo se saluda a quien vuelve y qué se anota (REG.1, ADR 268).
 *
 * Cubre:
 * - ultimoDiaAnotado(): lo creado manda sobre la fecha del gasto; nunca después de hoy.
 * - regresoPendiente(): 5 y 30 días, "Ahora no", y quién no la ve.
 * - cobrosSinAnotar(): el sueldo que debió llegar y no está (ADR 295 D4).
 * - planDelRegreso(): de qué cuenta sale cada pago y el ajuste que queda.
 * - fraseDelRegreso(): cada forma de decir la diferencia.
 * - htmlVerte(), htmlTarjetaRegreso(), htmlPonteAlDia() y htmlRegresoListo(): copy y escape.
 */

import { describe, it, expect } from 'vitest';
import { ultimoDiaAnotado, regresoPendiente, tipoDeRegreso, cobrosSinAnotar, planDelRegreso, fraseDelRegreso } from '../../modules/infra/regreso.js';
import { htmlTarjetaRegreso, htmlVerte, htmlPonteAlDia, htmlRegresoListo } from '../../modules/ui/regreso.js';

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

  it('"Ahora no" la guarda por hoy: vuelve al día siguiente (ADR 341)', () => {
    expect(regresoPendiente(st('2026-12-10', { config: { regresoVisto: HOY, regresoDesde: '2026-12-10' } }), HOY)).toBeNull();
    expect(regresoPendiente(st('2026-12-10', { config: { regresoVisto: '2026-12-21', regresoDesde: '2026-12-10' } }), HOY)).toBe('corto');
    expect(regresoPendiente(st('2026-12-10', { config: { regresoVisto: 7 } }), HOY)).toBe('corto');
  });

  it('anotar un gasto suelto no la da por terminada', () => {
    const s = st(HOY, { config: { regresoVisto: '2026-12-21', regresoDesde: '2026-12-10' } });
    expect(regresoPendiente(s, HOY)).toBe('corto');
  });

  it('terminada, no vuelve hasta otros 5 días sin anotar, aunque no se haya cambiado nada', () => {
    const fin = regresoVisto => st('2026-12-01', { config: { regresoVisto, regresoDesde: null } });
    expect(regresoPendiente(fin('2026-12-18'), HOY)).toBeNull();
    expect(regresoPendiente(fin('2026-12-17'), HOY)).toBe('corto');
  });

  it('quien la vio antes de este cambio la vuelve a ver al día siguiente', () => {
    expect(regresoPendiente(st('2026-12-10', { config: { regresoVisto: '2026-12-21' } }), HOY)).toBe('corto');
  });

  it('no sale sin una cuenta activa ni a quien no ha anotado gastos o ingresos', () => {
    expect(regresoPendiente(st('2026-12-01', { cuentas: [{ id: 'c1', activa: false }] }), HOY)).toBeNull();
    expect(regresoPendiente({ cuentas: [{ id: 'c1', fechaCreacion: '2026-12-01T15:00:00.000Z' }] }, HOY)).toBeNull();
  });
});

describe('cobrosSinAnotar() (ADR 295 D4)', () => {
  const SUELDO = { id: 'i', descripcion: 'Sueldo', monto: 2_000_000, frecuencia: 'Mensual', diaPago: 15, activo: true, fechaCreacion: '2026-10-01T15:00:00.000Z' };
  const cobros = (o = {}, ingreso = {}) => cobrosSinAnotar(st('2026-12-10', { ingresos: [{ ...SUELDO, ...ingreso }], ...o }), HOY);

  it('pregunta por el día de cobro que pasó mientras no anotaba', () => {
    expect(cobros()).toEqual([{ id: 'i|2026-12-15', ingresoId: 'i', descripcion: 'Sueldo', monto: 2_000_000, fecha: '2026-12-15' }]);
  });

  it('una quincena trae sus dos fechas, de la más vieja a la más nueva', () => {
    const r = cobrosSinAnotar(st('2026-11-28', { ingresos: [{ ...SUELDO, frecuencia: 'Quincenal' }] }), HOY);
    expect(r.map(c => c.fecha)).toEqual(['2026-11-30', '2026-12-15']);
  });

  it('no pregunta por lo que ya está anotado, aunque llegara unos días antes', () => {
    expect(cobros({ ingresosPuntuales: [{ ingresoId: 'i', fecha: '2026-12-14', fechaCreacion: '2026-12-10T15:00:00.000Z' }] })).toEqual([]);
    expect(cobros({ config: { cobrosDistribuidos: [{ ingresoId: 'i', fecha: '2026-12-15' }] } })).toEqual([]);
    expect(cobros({ ingresosPuntuales: [{ ingresoId: 'i', fecha: '2026-11-15' }] })).toHaveLength(1);
  });

  it('sigue preguntando si se anotó algo después sin terminar (ADR 341)', () => {
    const config = { regresoVisto: '2026-12-21', regresoDesde: '2026-12-10' };
    expect(cobros({ config, gastos: [{ id: 'g', fecha: HOY }] })).toHaveLength(1);
  });

  it('ni por un ingreso pausado, sin día, creado después, o tras un mes sin anotar', () => {
    expect(cobros({}, { activo: false })).toEqual([]);
    expect(cobros({}, { frecuencia: 'Variable' })).toEqual([]);
    expect(cobros({}, { fechaCreacion: '2026-12-18T15:00:00.000Z' })).toEqual([]);
    expect(cobrosSinAnotar(st('2026-11-22', { ingresos: [SUELDO] }), HOY)).toEqual([]);
    expect(cobrosSinAnotar({}, HOY)).toEqual([]);
  });
});

describe('planDelRegreso()', () => {
  const NEQUI = { id: 'n', saldo: 842_000, real: 610_000 };

  it('el pago sale de la cuenta que bajó y el resto queda como ajuste', () => {
    expect(planDelRegreso([NEQUI, { id: 'e', saldo: 120_000, real: 120_000 }], [{ id: 'k', monto: 180_000 }])).toEqual({
      pagos: [{ id: 'k', monto: 180_000, cuentaId: 'n' }],
      ingresos: [],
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

  it('el sueldo que llegó explica el resto: el arriendo salió de ahí (ADR 295 D4)', () => {
    const plan = planDelRegreso([{ id: 'n', saldo: 200_000, real: 750_000 }], [{ id: 'k', monto: 1_200_000 }], [{ id: 'i', monto: 2_000_000, cuentaId: 'n' }]);
    expect(plan).toEqual({
      pagos: [{ id: 'k', monto: 1_200_000, cuentaId: 'n' }],
      ingresos: [{ id: 'i', monto: 2_000_000, cuentaId: 'n', enSaldo: false }],
      ajustes: [{ cuentaId: 'n', monto: -250_000 }],
      menos: 1_450_000, mas: 0, explicado: 1_200_000,
    });
    expect(200_000 + 2_000_000 - 1_200_000 - 250_000).toBe(750_000);
  });

  it('si la cuenta del sueldo quedó igual, el saldo ya lo tiene y no se mueve', () => {
    const plan = planDelRegreso([{ id: 'n', saldo: 200_000, real: 200_000 }], [], [{ id: 'i', monto: 2_000_000, cuentaId: 'n' }]);
    expect(plan.ingresos).toEqual([{ id: 'i', monto: 2_000_000, cuentaId: 'n', enSaldo: true }]);
    expect(plan.ajustes).toEqual([]);
  });

  it('sin cuenta conocida, el sueldo entra a la que más subió', () => {
    const cuentas = [{ id: 'a', saldo: 100, real: 50 }, { id: 'b', saldo: 0, real: 900 }];
    expect(planDelRegreso(cuentas, [], [{ id: 'i', monto: 900, cuentaId: 'cerrada' }]).ingresos[0]).toMatchObject({ cuentaId: 'b', enSaldo: false });
    expect(planDelRegreso([], [], [{ id: 'i', monto: 900 }]).ingresos).toEqual([]);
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

  it('cuenta lo que llegó antes de decir lo que falta (ADR 295 D4)', () => {
    const conSueldo = (real, pagos = []) => {
      const cobros = [{ id: 'i', nombre: 'Sueldo', monto: 300_000, cuentaId: 'n' }];
      return fraseDelRegreso(planDelRegreso([{ id: 'n', saldo: 500_000, real }], pagos, cobros), pagos.map(p => ({ id: p.id, nombre: p.id })), cobros);
    };
    expect(conSueldo(500_000)).toBe('');
    expect(conSueldo(800_000)).toBe('Hay $300.000 más: son de Sueldo.');
    expect(conSueldo(700_000, [EPM])).toBe('Contando $300.000 de Sueldo, hay $100.000 menos: son de EPM.');
    expect(conSueldo(850_000)).toBe('Contando $300.000 de Sueldo, hay $50.000 más. Queda anotado como un ajuste.');
  });
});

describe('lo que se ve', () => {
  it('la tarjeta escapa el nombre y cambia si algo quedó a medias', () => {
    const d = dom(htmlVerte('corto', { nombre: '<b>Ana</b>' }));
    expect(d.querySelector('h2').textContent).toBe('Qué bueno verte, <b>Ana</b>');
    expect(dom(htmlVerte('largo')).querySelector('[data-action="regreso-abrir"]').textContent).toBe('Empezar desde hoy');
    expect(dom(htmlTarjetaRegreso()).textContent).toContain('Falta confirmar cuánto tienes hoy.');
    expect(dom(htmlTarjetaRegreso({ cambios: true })).textContent).toContain('Lo que cambiaste sigue ahí.');
  });

  it('la ventana dice qué se va a revisar, sin contar los días (ADR 337)', () => {
    const frase = (tipo, pagos) => dom(htmlVerte(tipo, { pagos })).querySelector('p').textContent;
    expect(frase('corto', 0)).toBe('Revisemos cuánto tienes hoy. Es un minuto.');
    expect(frase('corto', 1)).toBe('Revisemos cuánto tienes hoy y un pago. Es un minuto.');
    expect(frase('corto', 3)).toBe('Revisemos cuánto tienes hoy y 3 pagos. Es un minuto.');
    expect(frase('largo', 3)).not.toContain('pagos');
  });

  it('la hoja sin pagos no pregunta por ellos; un fijo atrasado dice cuántos', () => {
    const cuentas = [{ id: 'n', nombre: 'Nequi', saldo: 1000 }];
    expect(dom(htmlPonteAlDia({ tipo: 'corto', cuentas, pagos: [] })).querySelector('fieldset')).toBeNull();
    const d = dom(htmlPonteAlDia({ tipo: 'corto', cuentas, pagos: [{ id: 'k', descripcion: 'EPM', monto: 360_000, periodos: 2 }] }));
    expect(d.querySelector('fieldset').textContent).toContain('2 pagos, $360.000');
    expect(d.querySelectorAll('input[type="radio"]:checked')).toHaveLength(0);
  });

  it('un pago con una sola fecha deja cambiar el día; el sueldo dice cuál es', () => {
    const cuentas = [{ id: 'n', nombre: 'Nequi', saldo: 1000 }];
    const pagos = [{ id: 'k', descripcion: 'Arriendo', monto: 900_000, fechas: ['2026-12-18'] }, { id: 'l', descripcion: 'EPM', monto: 200_000, periodos: 2, fechas: ['2026-11-18', '2026-12-18'] }];
    const cobros = [{ id: 'i|2026-12-15', descripcion: 'Sueldo', monto: 2_000_000, fecha: '2026-12-15' }];
    const d = dom(htmlPonteAlDia({ tipo: 'corto', cuentas, pagos, cobros }));
    expect(d.querySelectorAll('[data-regreso-fecha]')).toHaveLength(1);
    expect(d.querySelector('[data-regreso-pago="k"] [data-regreso-fecha]').value).toBe('2026-12-18');
    expect(d.querySelector('[data-regreso-cobro]').textContent).toContain('$2.000.000, el 15 de dic');
    const seguir = dom(htmlPonteAlDia({ tipo: 'corto', cuentas, pagos, cobros, borrador: { saldos: {}, pagados: ['k'], llegaron: ['i|2026-12-15'], fechas: { k: '2026-12-20' } } }));
    expect(seguir.querySelector('[data-regreso-fecha]').value).toBe('2026-12-20');
    expect(seguir.querySelector('[data-regreso-cobro] input:checked').value).toBe('si');
  });

  it('el cierre no dice "al día" si queda algo por pagar', () => {
    expect(dom(htmlRegresoListo({ total: '$1', faltan: ['EPM'], proximo: null })).textContent).toContain('Queda por pagar EPM.');
    expect(dom(htmlRegresoListo({ total: '$1', faltan: ['EPM'], proximo: null })).textContent).not.toContain('Ya estás al día');
    expect(dom(htmlRegresoListo({ total: '$1', faltan: [], proximo: null })).textContent).toContain('Ya estás al día');
  });
});

describe('tipoDeRegreso() (ADR 376 D2)', () => {
  const base = { cuentas: [{ id: 'c1' }], gastos: [{ id: 'g1', fecha: '2026-12-10' }] };
  it('sigue pendiente aunque el saludo ya haya salido hoy', () => {
    const s = { ...base, config: { regresoVisto: '2026-12-22', regresoDesde: '2026-12-10' } };
    expect(tipoDeRegreso(s, '2026-12-22')).toBe('corto');
    expect(regresoPendiente(s, '2026-12-22')).toBeNull();
  });
  it('se acaba al ponerse al día y no sale a quien anotó hace poco', () => {
    expect(tipoDeRegreso({ ...base, config: { regresoVisto: '2026-12-22', regresoDesde: null } }, '2026-12-22')).toBeNull();
    expect(tipoDeRegreso(base, '2026-12-14')).toBeNull();
    expect(tipoDeRegreso(base, '2026-12-15')).toBe('corto');
  });
});
