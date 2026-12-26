/**
 * inicio-mes.test.js - Inicio en el teléfono (INI.9, ADR 270).
 *
 * Cubre:
 * - dineroDeInicio(): total, guardado, libre, pagos y lo que queda.
 * - portadaDeInicio() y cifraDeInicio(): qué va en grande (ADR 314).
 * - pagosDeInicio(): lo de ahora, lo del mes y lo del otro mes, y que la
 *   lista suma lo mismo que se descontó (D3).
 * - Lo que falta, con los ingresos que llegan antes (ADR 302).
 * - Las piezas de ui/inicio-mes.js: lo que va debajo de la cifra, el plan, el fondo usado,
 *   el Calendario y el límite que se acerca, también con el ojo puesto.
 */

import { describe, it, expect } from 'vitest';
import {
  DIAS_A_LA_VISTA, cifraDeInicio, conQueAlcanza, cualesPagos, dineroDeInicio, ingresosPorLlegar, loMasBajo, pagosDeInicio, pagosSinDia, portadaDeInicio, yaCuentaIngresos,
} from '../../modules/infra/inicio.js';
import { cosaDelFondoUsado, htmlCalendario, htmlPlan, htmlPortada } from '../../modules/ui/inicio-mes.js';
import { f } from '../../modules/infra/utils.js';

const HOY_ISO = '2026-12-22';
const dom = (html) => { const d = document.createElement('div'); d.innerHTML = html; return d; };

const fijo = (id, diaPago, monto, o = {}) => ({
  id, descripcion: id, tipo: 'fijo', categoria: 'Servicios', monto, frecuencia: 'Mensual',
  diaPago, activo: true, fechaCreacion: '2026-12-01T15:00:00.000Z', ...o,
});
const fondo = (montoActual, aportes = []) => ({ fondoEmergencia: { activo: true, metaMeses: 3, montoActual }, aportes });
const dinero = (o = {}) => dineroDeInicio({ disponible: 1_000_000, compromisos: [], gastos: [], hoyISO: HOY_ISO, ...o });

describe('dineroDeInicio()', () => {
  it('libre = disponible - fondo; queda = libre - pagos hasta fin de mes', () => {
    const d = dinero({ ahorro: fondo(300_000), compromisos: [fijo('Arriendo', 28, 450_000)] });
    expect(d).toMatchObject({ total: 1_000_000, guardado: 300_000, libre: 700_000, pagos: 450_000, queda: 250_000, ultimoDia: 31, conPagos: true });
  });

  it('el fondo cuenta con sus aportes, y nunca más que el dinero que hay', () => {
    expect(dinero({ ahorro: fondo(300_000, [{ id: 'a', monto: 50_000 }]) }).guardado).toBe(350_000);
    expect(dinero({ ahorro: fondo(4_000_000) })).toMatchObject({ guardado: 1_000_000, libre: 0 });
    expect(dinero({ disponible: -20_000, ahorro: fondo(300_000) })).toMatchObject({ guardado: 0, libre: -20_000 });
  });

  it('sin fondo activo no hay nada guardado', () => {
    expect(dinero({ ahorro: { fondoEmergencia: { activo: false, montoActual: 300_000 }, aportes: [] } }).guardado).toBe(0);
    expect(dinero().guardado).toBe(0);
  });

  it('si no alcanza, queda en negativo: es lo que falta', () => {
    expect(dinero({ compromisos: [fijo('Arriendo', 28, 1_300_000)] }).queda).toBe(-300_000);
  });
});

const ingreso = (id, diaPago, monto, o = {}) => ({ id, descripcion: id, monto, frecuencia: 'Mensual', diaPago, activo: true, ...o });

describe('ingresosPorLlegar() (ADR 302 D3)', () => {
  const llegan = (ingresos, ingresosPuntuales = [], o = {}) => ingresosPorLlegar({ ingresos, ingresosPuntuales, hoyISO: HOY_ISO, dias: 9, ...o }).map(i => [i.dias, i.monto]);
  const sueldo = ingreso('Sueldo', 30, 2_000_000);

  it('los fijos con día, de hoy a fin de mes y por fecha', () => {
    expect(llegan([sueldo, ingreso('Arriendo', 22, 500_000), ingreso('Enero', 5, 900_000)])).toEqual([[0, 500_000], [8, 2_000_000]]);
    expect(llegan([ingreso('Quincena', 15, 1_000_000, { frecuencia: 'Quincenal' })], [], { hoyISO: '2026-12-10', dias: 21 })).toEqual([[5, 1_000_000], [20, 1_000_000]]);
  });

  it('no cuenta lo que no tiene día, lo inactivo ni lo que ya debió llegar', () => {
    expect(llegan([
      ingreso('Semana', 5, 300_000, { frecuencia: 'Semanal' }), ingreso('Variable', null, 300_000, { frecuencia: 'Variable' }),
      ingreso('Viejo', 30, 300_000, { activo: false }), ingreso('Atrasado', 15, 300_000), ingreso('Sin valor', 30, 0),
    ])).toEqual([]);
    expect(ingresosPorLlegar({ hoyISO: HOY_ISO, dias: 9 })).toEqual([]);
  });

  it('el que ya se anotó no se espera otra vez', () => {
    const anotado = (fecha, o = {}) => ({ id: 'p', fecha, monto: 2_000_000, ingresoId: 'Sueldo', ...o });
    expect(llegan([sueldo], [anotado('2026-12-22')])).toEqual([]);
    expect(llegan([sueldo], [anotado('2026-11-30')])).toHaveLength(1);
    expect(llegan([sueldo], [anotado('2026-12-22', { ingresoId: 'Otro' })])).toHaveLength(1);
  });

  it('años de sueldos anotados, o uno de más hace meses, no tapan el que viene', () => {
    const meses = Array.from({ length: 30 }, (_, k) => { const d = new Date(Date.UTC(2026, 10 - k, 28)); return { id: `p${k}`, fecha: d.toISOString().slice(0, 10), monto: 2_000_000, ingresoId: 'Sueldo' }; });
    expect(llegan([sueldo], meses)).toEqual([[8, 2_000_000]]);
    expect(llegan([sueldo], [...meses, { id: 'x', fecha: '2026-06-29', monto: 900_000, ingresoId: 'Sueldo' }, { id: 'y', fecha: '2026-03-31', monto: 900_000, ingresoId: 'Sueldo' }])).toEqual([[8, 2_000_000]]);
    // La prima de cada año, anotada un día después.
    const prima = ingreso('Prima', 28, 1_000_000, { frecuencia: 'Anual', fechaCreacion: '2024-12-01T10:00:00.000Z' });
    const cadaAnio = ['2024-12-29', '2025-12-29'].map((fecha, k) => ({ id: `a${k}`, fecha, monto: 1_000_000, ingresoId: 'Prima' }));
    expect(llegan([prima], cadaAnio)).toEqual([[6, 1_000_000]]);
  });

  it('la quincena del 30 que pagan el 22 cuenta como la del 30', () => {
    const quincena = ingreso('Quincena', 15, 1_000_000, { frecuencia: 'Quincenal' });
    const anotado = fecha => ({ id: fecha, fecha, monto: 1_000_000, ingresoId: 'Quincena' });
    expect(llegan([quincena], [anotado('2026-12-15')])).toEqual([[8, 1_000_000]]);
    expect(llegan([quincena], [anotado('2026-12-15'), anotado('2026-12-22')])).toEqual([]);
    expect(llegan([quincena], [anotado('2026-12-14'), anotado('2026-12-15')])).toHaveLength(1);
  });

  it('anotado sin decir de cuál es: cuenta si se parece y cae cerca', () => {
    const suelto = (fecha, monto) => ({ id: 'p', fecha, monto, ingresoId: null });
    expect(llegan([ingreso('Sueldo', 25, 2_000_000)], [suelto('2026-12-21', 1_950_000)])).toEqual([]);
    expect(llegan([ingreso('Sueldo', 25, 2_000_000)], [suelto('2026-12-21', 400_000)])).toHaveLength(1);
    expect(llegan([sueldo], [suelto('2026-12-14', 2_000_000)])).toHaveLength(1);
  });
});

describe('lo que falta, con lo que llega antes (ADR 302)', () => {
  const ARRIENDO = fijo('Arriendo', 28, 1_300_000);
  const con = (ingresos, o = {}) => dinero({ compromisos: [ARRIENDO], ingresos, ...o });

  it('sin ingresos anotados, lo que falta es lo mismo de siempre', () => {
    const d = con([]);
    expect(d).toMatchObject({ queda: -300_000, minimo: -300_000, minimoEl: 31, llegan: [] });
    expect(cualesPagos(d)).toBe('hasta el 31');
    expect(yaCuentaIngresos(d)).toBe(false);
  });

  it('un ingreso que llega antes o el mismo día cubre el pago; lo que puedes gastar no cambia', () => {
    for (const dia of [25, 28]) {
      const d = con([ingreso('Sueldo', dia, 2_000_000)]);
      expect(d, dia).toMatchObject({ queda: -300_000, minimo: 1_000_000, minimoEl: dia - 1, llegan: [dia] });
      expect(conQueAlcanza(d)).toBe(`tu ingreso del ${dia}`);
    }
  });

  it('si llega después del pago, falta hasta ese día', () => {
    const d = con([ingreso('Sueldo', 30, 2_000_000)]);
    expect(d).toMatchObject({ minimo: -300_000, minimoEl: 29 });
    expect(cualesPagos(d)).toBe('hasta el 29');
    expect(yaCuentaIngresos(d)).toBe(false);
  });

  it('si llega antes y no alcanza, falta menos', () => {
    const d = con([ingreso('Sueldo', 25, 100_000)]);
    expect(d).toMatchObject({ minimo: -200_000, minimoEl: 31 });
    expect(yaCuentaIngresos(d)).toBe(true);
  });

  it('lo vencido no espera al ingreso', () => {
    const d = con([ingreso('Sueldo', 25, 2_000_000)], { compromisos: [fijo('Vencido', 20, 1_200_000)] });
    expect(d).toMatchObject({ minimo: -200_000, minimoEl: 24 });
  });

  it('lo de hoy se dice como hoy, y varios ingresos como "lo que te llega antes"', () => {
    const d = con([ingreso('Sueldo', 23, 2_000_000)], { compromisos: [fijo('Hoy', 22, 1_200_000)] });
    expect(cualesPagos(d)).toBe('de hoy');
    expect(conQueAlcanza(con([ingreso('Sueldo', 22, 2_000_000)]))).toBe('tu ingreso de hoy');
    expect(conQueAlcanza(con([ingreso('Uno', 24, 200_000), ingreso('Dos', 26, 200_000)]))).toBe('lo que te llega antes');
  });

  it('loMasBajo() mira justo antes de cada ingreso y al final', () => {
    const pagosHasta = d => (d >= 5 ? 900 : d >= 1 ? 400 : 0);
    expect(loMasBajo({ libre: 300, llegan: [{ monto: 1_000, dias: 3 }], hasta: 9, pagosHasta })).toEqual({ minimo: -100, dias: 2 });
    expect(loMasBajo({ libre: 300, llegan: [], hasta: 9, pagosHasta })).toEqual({ minimo: -600, dias: 9 });
  });
});

/** Una deuda con cuota y sin día: Finko no sabe cuándo toca. */
const deuda = (id, o = {}) => ({ id, tipo: 'deuda-entidad', descripcion: id, saldoTotal: 5_000_000, cuotaMensual: 300_000, activo: true, fechaCreacion: '2026-12-01T15:00:00.000Z', ...o });
const PAGADO = { compromisos: [fijo('Arriendo', 5, 100_000)], gastos: [{ id: 'g', monto: 100_000, fecha: '2026-12-05', compromisoId: 'Arriendo' }] };

describe('portadaDeInicio() y cifraDeInicio() (ADR 314)', () => {
  const con = (monto, o = {}) => dinero({ compromisos: [fijo('Arriendo', 28, monto)], ...o });
  const ver = d => [portadaDeInicio(d), cifraDeInicio(d).rotulo, cifraDeInicio(d).monto];

  it('en grande va lo que se puede gastar, solo si queda algo: nunca "Puedes gastar $0"', () => {
    expect(ver(con(100_000))).toEqual(['gastar', 'Puedes gastar', 900_000]);
    expect(ver(con(1_000_000))).toEqual(['todo', 'En total tienes', 1_000_000]);
    expect(ver(con(1_000_001))).toEqual(['falta', 'Te faltan', 1]);
  });

  it('lo guardado en el fondo no se promete como dinero para gastar', () => {
    expect(ver(con(100_000, { ahorro: fondo(950_000) }))).toEqual(['falta', 'Te faltan', 50_000]);
    expect(ver(dinero({ ...PAGADO, ahorro: fondo(200_000) }))).toEqual(['gastar', 'Puedes gastar', 800_000]);
    expect(ver(dinero({ ...PAGADO, ahorro: fondo(1_000_000) }))).toEqual(['fondo', 'En total tienes', 1_000_000]);
  });

  it('con un ingreso que llega antes, alcanza, pero no se promete para gastar (ADR 302)', () => {
    expect(ver(con(1_300_000, { ingresos: [ingreso('Sueldo', 25, 2_000_000)] }))).toEqual(['todo', 'En total tienes', 1_000_000]);
  });

  it('sin pagos anotados, o sin su fecha, no se sabe cuánto queda: va el total', () => {
    expect(ver(dinero())).toEqual(['anota', 'En total tienes', 1_000_000]);
    expect(ver(dinero({ disponible: 0 }))).toEqual(['anota', 'En total tienes', 0]);
    expect(ver(dinero({ compromisos: [deuda('Carro')] }))).toEqual(['fecha', 'En total tienes', 1_000_000]);
    // Con uno que sí se puede contar, la frase dice cuánto se descontó.
    expect(ver(con(100_000, { compromisos: [fijo('Arriendo', 28, 100_000), deuda('Carro')] }))).toEqual(['gastar', 'Puedes gastar', 900_000]);
  });

  it('con los pagos hechos, lo que hay es lo que se puede gastar; en contra, va el total', () => {
    expect(ver(dinero(PAGADO))).toEqual(['gastar', 'Puedes gastar', 1_000_000]);
    expect(ver(dinero({ ...PAGADO, disponible: -50_000 }))).toEqual(['total', 'En total tienes', -50_000]);
    expect(ver(null)).toEqual(['total', 'En total tienes', 0]);
  });
});

describe('pagosSinDia() (ADR 314)', () => {
  it('los fijos sin fecha y las deudas con cuota y sin día; un acuerdo sin cuota no tiene nada que contar', () => {
    const { fijos, deudas } = pagosSinDia({ compromisos: [fijo('Luz', 0, 80_000), fijo('Arriendo', 28, 1), deuda('Carro'), deuda('Tía', { tipo: 'deuda-personal', cuotaMensual: 0 }), deuda('Nu', { diaPago: 5 })], hoyISO: HOY_ISO });
    expect(fijos.map(c => c.id)).toEqual(['Luz']);
    expect(deudas.map(c => c.id)).toEqual(['Carro']);
  });
});

describe('pagosDeInicio() (ADR 270 D3)', () => {
  const compromisos = [
    fijo('Vencido', 18, 50_000), fijo('De hoy', 22, 60_000), fijo('Fin de mes', 30, 70_000),
    fijo('Enero', 3, 80_000, { fechaCreacion: '2026-12-10T15:00:00.000Z' }), fijo('Lejos', 15, 90_000, { fechaCreacion: '2026-12-20T15:00:00.000Z' }),
  ];

  it('separa lo de ahora, lo que falta del mes y lo del otro mes', () => {
    const p = pagosDeInicio({ compromisos, hoyISO: '2026-12-28' });
    expect(p.ahora.map(x => x.id)).toEqual(expect.arrayContaining(['Vencido', 'De hoy']));
    expect(p.delMes.map(x => [x.id, x.dias])).toEqual([['Fin de mes', 2]]);
    expect(p.despues.map(x => [x.id, x.dias])).toEqual([['Enero', 6]]);
  });

  it('la lista suma lo mismo que se descontó arriba', () => {
    for (const hoyISO of ['2026-12-05', '2026-12-18', HOY_ISO, '2026-12-31']) {
      const { ahora, delMes } = pagosDeInicio({ compromisos, hoyISO });
      const suma = [...ahora, ...delMes].reduce((s, p) => s + p.monto, 0);
      expect(suma, hoyISO).toBe(dinero({ compromisos, hoyISO }).pagos);
    }
  });

  it('lo más atrasado primero y, el mismo día, lo de más valor, como en la hoja del pago', () => {
    const lista = [fijo('Netflix', 22, 38_900), fijo('Claro', 22, 65_000), fijo('Arriendo', 20, 10_000)];
    expect(pagosDeInicio({ compromisos: lista, hoyISO: HOY_ISO }).ahora.map(x => x.id)).toEqual(['Arriendo', 'Claro', 'Netflix']);
  });

  it('un pago ya hecho no sale', () => {
    const gastos = [{ id: 'g', compromisoId: 'De hoy', monto: 60_000, fecha: HOY_ISO, categoria: 'Servicios' }];
    const { ahora } = pagosDeInicio({ compromisos, gastos, hoyISO: HOY_ISO });
    expect(ahora.map(x => x.id)).not.toContain('De hoy');
  });

  it(`el otro mes solo se mira a ${DIAS_A_LA_VISTA} días`, () => {
    expect(pagosDeInicio({ compromisos, hoyISO: HOY_ISO }).despues).toEqual([]);
  });

  it('sin nada anotado, tres listas vacías', () => {
    expect(pagosDeInicio({ hoyISO: HOY_ISO })).toEqual({ ahora: [], delMes: [], despues: [] });
  });
});

describe('htmlCalendario() (ADR 301 D4)', () => {
  const plata = (pagos = 100_000) => ({ pagos, ultimoDia: 31 });
  const texto = html => dom(html).textContent.replace(/\s+/g, ' ').trim();
  const cal = (dinero, cuantos, o = {}) => htmlCalendario(dinero, cuantos, { oculto: false, ...o });

  it('cuántos pagos faltan y cuánto suman; con uno solo, su valor ya está arriba', () => {
    const d = dom(cal(plata(), 2));
    expect(d.querySelector('a').getAttribute('href')).toBe('#agenda');
    expect(texto(d.querySelector('.ini-fila__dato').outerHTML)).toBe('2 pagos hasta el 31');
    expect(d.querySelector('.ini-cifra').textContent).toBe(f(100_000));
    expect(texto(cal(plata(), 1))).toBe('Calendario1 pago hasta el 31');
  });

  it('sin pagos lo dice, y si a uno le falta el día no dice que no queda ninguno', () => {
    expect(texto(cal(plata(0), 0))).toBe('CalendarioNo quedan pagos hasta el 31');
    expect(texto(cal(plata(0), 0, { sinFechas: true }))).toBe('CalendarioTus fechas de pago');
  });

  it('con el ojo puesto no hay cifras', () => {
    expect(cal(plata(), 2, { oculto: true })).not.toMatch(/\$\s?\d/);
  });
});

describe('lo que va debajo de la cifra en la portada (ADR 314)', () => {
  const conArriendo = (o = {}) => dinero({ disponible: 500_000, compromisos: [fijo('Arriendo', 31, 900_000)], ...o });
  const sueldo = (diaPago, monto) => ({ ingresos: [{ id: 'i', descripcion: 'Sueldo', monto, frecuencia: 'Mensual', diaPago, activo: true }] });
  const portada = (d, o = {}) => dom(htmlPortada(d, { oculto: false, ...o }));
  const lineas = (d) => {
    const p = d.querySelector('.ini-dice');
    if (!p) return [];
    const sueltas = [...p.querySelectorAll('.linea')];
    return (sueltas.length ? sueltas : [p]).map(l => l.textContent.replace(/\s+/g, ' ').trim());
  };
  const boton = d => d.querySelector('button')?.textContent.trim() ?? '';
  const pagos = (o = {}) => dinero({ compromisos: [fijo('Arriendo', 28, 300_000)], ...o });

  it('dice de dónde sale la cifra y cuánto hay que pagar todavía', () => {
    expect(lineas(portada(pagos()))).toEqual([`Es lo que te queda al descontar los ${f(300_000)} que debes pagar hasta el 31.`]);
    expect(lineas(portada(pagos({ ahorro: fondo(200_000) })))).toEqual([`Es lo que te queda al descontar los ${f(300_000)} que debes pagar hasta el 31, sin tocar tu fondo.`]);
    expect(boton(portada(pagos()))).toBe('');
  });

  it('Principiante: cuánto es por día y que ese dinero no se gasta', () => {
    const ver = d => lineas(portada(d, { principiante: true }));
    expect(ver(pagos())).toEqual([`Son ${f(70_000)} para cada día.`, `Recuerda: debes pagar ${f(300_000)} hasta el 31. No te gastes ese dinero.`]);
    expect(ver(pagos({ ahorro: fondo(200_000) }))[0]).toBe(`Son ${f(50_000)} para cada día, sin tocar tu fondo.`);
    // El último día del mes no hay "cada día".
    expect(ver(dinero({ compromisos: [fijo('Arriendo', 31, 300_000)], hoyISO: '2026-12-31' }))).toEqual([`Recuerda: debes pagar ${f(300_000)} hoy. No te gastes ese dinero.`]);
  });

  it('nunca dice que Finko pagó, descontó o movió algo', () => {
    const casos = [
      pagos(), pagos({ ahorro: fondo(200_000) }), dinero({ compromisos: [fijo('Arriendo', 28, 1_000_000)] }), conArriendo(), conArriendo({ ahorro: fondo(200_000) }),
      conArriendo(sueldo(30, 2_000_000)), conArriendo(sueldo(30, 100_000)), dinero(), dinero(PAGADO), dinero({ compromisos: [deuda('Carro')] }),
    ];
    for (const d of casos) for (const oculto of [false, true]) for (const principiante of [false, true]) expect(portada(d, { oculto, principiante }).textContent).not.toMatch(/descontamos|descontad|pagamos|movimos|después de tus pagos/i);
  });

  it('si no alcanza y el fondo lo cubre, aconseja usarlo y volver a ahorrarlo', () => {
    const d = portada(conArriendo({ disponible: 700_000, ahorro: fondo(500_000) }));
    expect(lineas(d)).toEqual(['Para tus pagos hasta el 31.', `Tu fondo cubre ${f(500_000)} y faltarían ${f(200_000)}. Puedes usarlo para no atrasarte y después volver a ahorrarlo.`]);
    expect(boton(d)).toBe('Ver opciones');
    expect(d.querySelector('button').dataset.action).toBe('inicio-opciones');
    const cubre = conArriendo({ disponible: 1_000_000, ahorro: fondo(500_000) });
    expect(lineas(portada(cubre))[1]).toBe('Tu fondo alcanza para cubrirlo. Puedes usarlo para no atrasarte y después volver a ahorrarlo.');
    // Con un pago vencido ya está atrasado.
    expect(lineas(portada(cubre, { vencido: true }))[1]).toContain('para no atrasarte más y');
  });

  it('sin fondo, o con uno que todavía no se puede usar, no lo aconseja', () => {
    const cdt = { fondoEmergencia: { activo: true, metaMeses: 3, montoActual: 500_000, acceso: 'fecha', accesoHasta: '2099-01-01' }, aportes: [] };
    for (const d of [conArriendo(), conArriendo({ disponible: 1_000_000, ahorro: cdt })]) {
      expect(lineas(portada(d))).toEqual(['Para tus pagos hasta el 31.']);
      expect(boton(portada(d))).toBe('Ver opciones');
    }
  });

  it('cuenta el ingreso que llega antes: si alcanza lo dice, y si no, falta menos (ADR 302)', () => {
    expect(lineas(portada(conArriendo(sueldo(30, 2_000_000))))).toEqual(['Lo necesitas todo para tus pagos hasta el 31.', 'Te alcanza cuando llegue tu ingreso del 30.']);
    expect(lineas(portada(dinero({ compromisos: [fijo('Arriendo', 28, 1_000_000)] })))).toEqual(['Lo necesitas todo para tus pagos hasta el 31.']);
    expect(lineas(portada(dinero({ compromisos: [fijo('Arriendo', 28, 800_000)], ahorro: fondo(200_000) })))).toEqual(['Sin tu fondo, lo necesitas todo para tus pagos hasta el 31.']);
    expect(lineas(portada(conArriendo(sueldo(30, 100_000))))).toEqual(['Para tus pagos hasta el 31, contando lo que te llega antes.']);
    expect(htmlPortada(null, { oculto: false })).toBe('');
  });

  it('con los pagos hechos lo dice, y si nadie marcó nada dice que no hay', () => {
    expect(lineas(portada(dinero(PAGADO)))).toEqual(['Ya marcaste todos tus pagos de este mes.']);
    expect(lineas(portada(dinero({ ...PAGADO, ahorro: fondo(200_000) })))).toEqual(['Es lo que te queda sin tocar tu fondo.']);
    expect(lineas(portada(dinero({ ...PAGADO, ahorro: fondo(1_000_000) })))).toEqual(['Todo es de tu fondo: déjalo para una emergencia.']);
    expect(lineas(portada(dinero({ compromisos: [deuda('Tía', { tipo: 'deuda-personal', cuotaMensual: 0 })] })))).toEqual(['No tienes pagos hasta el 31.']);
  });

  it('si falta anotar algo, la frase entera lleva a hacerlo', () => {
    const tocar = d => [boton(portada(d)), { ...portada(d).querySelector('button').dataset }];
    expect(tocar(dinero())).toEqual(['Anota tus pagos y te decimos cuánto de esto puedes gastar.', { action: 'comp-elegir-tipo-nuevo-ir', tipo: 'fijo' }]);
    expect(tocar(dinero({ compromisos: [deuda('Carro'), deuda('Moto')] }))).toEqual(['Pon la fecha de tus cuotas y te decimos cuánto de esto puedes gastar.', { action: 'deuda-dato', id: 'Carro', hoja: 'dia' }]);
    expect(tocar(dinero({ compromisos: [fijo('Luz', 0, 80_000)] }))).toEqual(['Pon la fecha de tu pago y te decimos cuánto de esto puedes gastar.', { action: 'fijo-dato', id: 'Luz', hoja: 'cuando' }]);
  });

  it('el plan guardado va debajo de lo que falta, y lo que escribió la persona se escapa', () => {
    const d = dom(htmlPlan(conArriendo(), { titulo: 'Tu plan: usar tu fondo', texto: '<img src=x>' }));
    expect(d.querySelector('img')).toBeNull();
    expect(lineas(d)).toEqual(['Para tus pagos hasta el 31.']);
    expect(boton(d)).toBe('Cambiar');
    expect(d.querySelector('button').getAttribute('aria-label')).toBe('Cambiar tu plan');
  });

  it('"Usaste $X de tu fondo" sale mientras en las cuentas hay menos de lo marcado', () => {
    const usado = dinero({ disponible: 100_000, ahorro: fondo(300_000) });
    expect(usado).toMatchObject({ guardado: 100_000, usado: 200_000 });
    expect(cosaDelFondoUsado(usado)).toMatchObject({ parte: 'fondo', que: `Usaste ${f(200_000)} de tu fondo` });
    expect(cosaDelFondoUsado(dinero({ ahorro: fondo(300_000) }))).toBeNull();
    expect(cosaDelFondoUsado(null)).toBeNull();
  });

  it('con el ojo puesto dice lo mismo, sin ninguna cifra, y el lector oye "Oculto"', () => {
    for (const d of [conArriendo({ disponible: 700_000, ahorro: fondo(500_000) }), pagos()]) expect(htmlPortada(d, { oculto: true, principiante: true })).not.toMatch(/\$\s?\d/);
    const d = portada(pagos(), { oculto: true, principiante: true });
    expect(d.textContent).not.toContain('para cada');
    expect(d.querySelector('[aria-hidden="true"]').textContent).toMatch(/^\$\s•+$/);
    expect(d.querySelector('.sr-only').textContent).toBe('Oculto');
  });
});
