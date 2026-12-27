/** El orden, las fechas y el plan de Deudas en el teléfono, y cómo se dicen (ADR 283). */
import { describe, it, expect } from 'vitest';
import { comoVa, cuotaQueLaBaja, mesesMenos, planDeDeudas, proximaFecha, queConviene } from '../../modules/dominio/compromisos/logic/deudas-plan.js';
import { aQuien, cuotasQueFaltan, cuandoVence, deQuien, enFrase, enUnaFrase, fechaConAnio, nombreDeuda, porciento, queCambio, queHacer, recomendacion, vaPrimero } from '../../modules/dominio/compromisos/deudas-textos.js';

const HOY = '2026-12-22';
const banco = (id, descripcion, saldoTotal, cuotaMensual, diaPago, tasa, x = {}) => ({ id, tipo: 'deuda-entidad', categoria: 'Libre inversión', descripcion, saldoTotal, cuotaMensual, diaPago, tasa, tasaUnidad: 'EA', frecuencia: 'Mensual', activo: true, fechaCreacion: '2026-12-01', ...x });
const persona = (id, descripcion, saldoTotal, cuotaMensual = 0, diaPago = null) => ({ id, tipo: 'deuda-personal', descripcion, saldoTotal, cuotaMensual, diaPago, tasa: 0, tasaUnidad: 'mensual', frecuencia: 'Mensual', activo: true, fechaCreacion: '2026-12-01' });
const DAVI = banco('dv', 'Davivienda', 5_856_000, 410_000, 18, 0.182);
const TARJETA = banco('tc', 'Bancolombia', 710_000, 162_000, 28, 0.253, { categoria: 'Tarjeta de crédito' });
const MAMA = persona('ma', 'Mi mamá', 300_000);
const plan = (compromisos, x = {}) => planDeDeudas({ compromisos, gastos: [], hoyISO: HOY, ...x });
const plata = n => `$${n}`;

describe('planDeDeudas()', () => {
  it('lo vencido va primero; después, la forma elegida', () => {
    const m = plan([MAMA, TARJETA, DAVI]);
    expect(m.plan.vencidas).toEqual(['dv']);
    expect(m.plan.elegida).toBe('avalancha');
    expect(m.orden.map(d => d.id)).toEqual(['dv', 'tc', 'ma']);
    expect(plan([MAMA, TARJETA, DAVI], { forma: 'bolaNieve' }).orden.map(d => d.id)).toEqual(['dv', 'ma', 'tc']);
    expect(m.debes).toBe(6_866_000);
  });

  it('con una sola deuda no hay que elegir', () => {
    const m = plan([TARJETA]);
    expect(m.plan).toBeNull();
    expect(m.orden).toHaveLength(1);
  });

  it('sin deudas, y con todas terminadas', () => {
    expect(plan([])).toMatchObject({ hay: false, deudas: [], debes: 0, termina: null });
    expect(plan([{ ...MAMA, saldoTotal: 0 }])).toMatchObject({ hay: true, deudas: [], debes: 0 });
  });

  it('una tarjeta en $0 no cuenta como deuda, ni terminada', () => {
    const enCero = { ...TARJETA, saldoTotal: 0, cupoTotal: 3_000_000 };
    expect(plan([enCero])).toMatchObject({ hay: false, deudas: [], debes: 0 });
    expect(plan([enCero, MAMA]).orden.map(d => d.id)).toEqual(['ma']);
  });

  it('una deuda de banco sin su interés se dice y va después de las que sí lo tienen', () => {
    const m = plan([banco('x', 'Popular', 100_000, 50_000, 26, null), TARJETA, MAMA]);
    expect(m.faltaInteres.map(d => d.id)).toEqual(['x']);
    expect(m.plan.formas.avalancha.orden).toEqual(['tc', 'x', 'ma']);
  });

  it('lo de más solo se propone si hay con qué', () => {
    const [primera] = plan([TARJETA, MAMA], { libre: 0 }).orden;
    expect(primera).toMatchObject({ id: 'tc', que: 'cuota', noAlcanza: true });
    expect(plan([TARJETA, MAMA], { libre: 500_000 }).orden[0]).toMatchObject({ que: 'mas', monto: 262_000 });
  });

  it('una deuda que no baja con su cuota lo dice y no inventa una fecha', () => {
    const d = comoVa(banco('k', 'Bogotá', 9_000_000, 150_000, 29, 0.29), { gastos: [], hoyISO: HOY, faltaEsteMes: true });
    expect(d).toMatchObject({ noBaja: true, meses: null, termina: null });
    const sale = cuotaQueLaBaja(d);
    expect(sale.cuota).toBeGreaterThan(150_000);
    expect(sale.meses).toBeLessThanOrEqual(24);
  });

  it('termina contando este mes si la cuota falta', () => {
    const c = persona('p', 'Pedro', 300_000, 100_000, 24);
    expect(comoVa(c, { gastos: [], hoyISO: HOY, faltaEsteMes: true })).toMatchObject({ cuotas: 3, termina: '2027-02' });
    expect(comoVa(c, { gastos: [], hoyISO: HOY, faltaEsteMes: false }).termina).toBe('2027-03');
    expect(proximaFecha(c, false, HOY)).toBe('2027-01-24');
  });

  it('el ahorro compara el plan con pagar solo las cuotas', () => {
    const { plan: p } = plan([DAVI, TARJETA, MAMA]);
    expect(p.antes).toBe(p.solo.meses - p.con.meses);
    expect(p.antes).toBeGreaterThan(0);
    expect(p.ahorra).toBeGreaterThan(0);
  });

  it('abonar de más hoy quita meses; sin cuota, no se dice', () => {
    expect(mesesMenos({ saldo: 1_000_000, tasaEA: 0, cuota: 100_000 }, 300_000)).toBe(2);
    expect(mesesMenos({ saldo: 1_000_000, tasaEA: 0, cuota: 0 }, 300_000)).toBe(0);
  });
});

describe('queConviene()', () => {
  const camino = (orden, intereses, meses, completo = true) => ({ orden, intereses, completo, primera: { meses } });
  it('el mismo orden, la que ahorra o la que anima sin costar casi nada', () => {
    expect(queConviene({ avalancha: camino(['a', 'b'], 10, 3), bolaNieve: camino(['a', 'b'], 10, 3) })).toBe('igual');
    expect(queConviene({ avalancha: camino(['a', 'b'], 100_000, 6), bolaNieve: camino(['b', 'a'], 140_000, 2) })).toBe('avalancha');
    expect(queConviene({ avalancha: camino(['a', 'b'], 100_000, 6), bolaNieve: camino(['b', 'a'], 102_000, 2) })).toBe('bolaNieve');
    expect(queConviene({ avalancha: camino(['a', 'b'], 100_000, 3), bolaNieve: camino(['b', 'a'], 102_000, 2) })).toBe('avalancha');
    expect(queConviene({ avalancha: camino(['a', 'b'], 0, 3, false), bolaNieve: camino(['b', 'a'], 0, 2, false) })).toBe('');
  });
});

describe('enUnaFrase(): el consejo de Principiante', () => {
  const formas = (avalancha, bolaNieve, recomendada) => ({ deudas: [], plan: { recomendada, elegida: recomendada, vencidas: [], formas: { avalancha, bolaNieve } } });
  const forma = (intereses, meses, completo = true) => ({ completo, intereses, orden: [], primera: { meses } });

  it('dice la forma y lo que se gana con ella, sin más', () => {
    expect(enUnaFrase(formas(forma(300_000, 9), forma(345_000, 5), 'avalancha')).replace(/\u00a0/g, ' ')).toBe('Te conviene la avalancha: pagas $45.000 menos en intereses.');
    expect(enUnaFrase(formas(forma(300_000, 9), forma(301_000, 5), 'bolaNieve'))).toBe('Te conviene la bola de nieve: acabas la primera deuda 4 meses antes.');
  });

  it('si ninguna forma termina las deudas, no promete nada', () => {
    expect(enUnaFrase(formas(forma(0, 0, false), forma(0, 0, false), null))).toBe('Con estas cuotas las deudas no terminan. Si abonas un poco más, sí.');
  });

  it('si las dos dan el mismo orden, nombra la primera deuda y no una forma', () => {
    const m = plan([TARJETA, banco('x', 'Popular', 9_000_000, 900_000, 26, 0.1)]);
    expect(m.plan.recomendada).toBe('igual');
    expect(enUnaFrase(m)).toMatch(/^Primero .*: es la deuda que más interés cobra\.$/);
  });
});

describe('deudas-textos', () => {
  it('el nombre dentro de una frase', () => {
    expect(nombreDeuda(TARJETA)).toBe('Tarjeta Bancolombia');
    expect(enFrase(TARJETA, [TARJETA])).toBe('la tarjeta');
    expect(enFrase(TARJETA, [TARJETA, { ...TARJETA, id: 't2', descripcion: 'Visa' }])).toBe('la tarjeta Bancolombia');
    expect(aQuien(MAMA)).toBe('a tu mamá');
    expect(deQuien(persona('h', 'Hermano', 1))).toBe('de tu hermano');
    expect(aQuien(banco('p', 'Préstamo rápido', 1, 1, 1, 0))).toBe('al préstamo rápido');
    expect(deQuien(persona('t', 'Tienda de la esquina', 1))).toBe('de la tienda de la esquina');
    expect(enFrase(DAVI)).toBe('Davivienda');
  });

  it('las fechas de otro año llevan el año', () => {
    expect(fechaConAnio('2026-12-28', HOY)).toBe('28 de diciembre');
    expect(fechaConAnio('2027-01-10', HOY)).toBe('10 de enero de 2027');
    expect(cuandoVence({ fecha: '2026-12-18', dias: -4 }, HOY)).toBe('Venció el 18');
    expect(cuandoVence({ fecha: '2026-11-18', dias: -34 }, HOY)).toBe('Venció el 18 de noviembre');
    expect(cuandoVence({ fecha: HOY, dias: 0 }, HOY)).toBe('Hoy');
    expect(porciento(0.253)).toBe('25,3\u00a0%');
    expect(cuotasQueFaltan({ cuotas: 1, estimadas: false })).toBe('Te queda 1 cuota');
    expect(cuotasQueFaltan({ cuotas: 16, estimadas: true })).toBe('Te quedan cerca de 16 cuotas');
  });

  it('la recomendación no contradice lo vencido', () => {
    const m = plan([DAVI, TARJETA, MAMA]);
    expect(recomendacion(m).titulo).toBe('Te conviene la avalancha');
    expect(vaPrimero(m)).toBe('Davivienda va primero hasta que te pongas al día. Después sigue la tarjeta.');
    // Las dos formas empiezan por Bancolombia, pero la vencida es la otra.
    const igual = plan([persona('h', 'Mi hermano', 500_000, 50_000, 15), banco('b', 'Bancolombia', 300_000, 50_000, 28, 0.24)]);
    expect(igual.orden[0].id).toBe('h');
    expect(recomendacion(igual).titulo).toBe('Primero ponte al día');
    expect(vaPrimero(igual)).toContain('Tu hermano va primero');
  });

  it('qué hacer con cada una', () => {
    const m = plan([DAVI, TARJETA, MAMA]);
    const [uno, dos, tres] = m.orden.map((d, i) => queHacer(d, { n: i + 1, hoyISO: HOY, extra: m.extra, plata }));
    expect(uno).toEqual({ orden: 'Págala primero', cuanto: 'Este mes: $410000, para ponerte al día' });
    expect(dos.orden).toBe('Paga solo la cuota');
    expect(tres.orden).toBe('Puede esperar');
  });

  it('dice qué cambió en el orden', () => {
    const antes = plan([DAVI, TARJETA, MAMA]);
    const foto = { ids: antes.orden.map(d => d.id), plan: antes.plan };
    const pagada = planDeDeudas({ compromisos: [DAVI, TARJETA, MAMA], gastos: [{ id: 'g', compromisoId: 'dv', monto: 410_000, fecha: HOY }], hoyISO: HOY });
    expect(queCambio(foto, pagada, { tipo: 'pago', id: 'dv' })).toBe('Ya estás al día con Davivienda. Ahora sigue la tarjeta.');
    expect(queCambio(foto, plan([TARJETA, MAMA]), { tipo: 'pago', id: 'dv' })).toBe('Terminaste la 1. Ahora sigue la tarjeta.');
    expect(queCambio(foto, plan([DAVI, TARJETA]), { tipo: 'quita', id: 'ma' })).toBe('Sacaste la 3. La 1 sigue siendo Davivienda.');
    expect(queCambio({ ids: ['dv', 'tc'], plan: null }, antes, { tipo: 'nueva', id: 'ma' })).toBe('La nueva es la 3. La 1 sigue siendo Davivienda.');
  });
});
