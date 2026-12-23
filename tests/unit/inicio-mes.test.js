/**
 * inicio-mes.test.js - Inicio en el teléfono (INI.9, ADR 270).
 *
 * Cubre:
 * - dineroDeInicio(): disponible, guardado, libre, pagos y lo que queda.
 * - primeraCifra(): cuándo Principiante lee "Puedes gastar" (D2).
 * - pagosDeInicio(): lo de ahora, lo del mes y lo del otro mes, y que la
 *   lista suma lo mismo que se descontó (D3).
 * - Las piezas de ui/inicio-mes.js: el Calendario, el límite que se acerca y
 *   los gastos del mes, con el ojo puesto y por nivel.
 */

import { describe, it, expect } from 'vitest';
import { DIAS_A_LA_VISTA, dineroDeInicio, pagosDeInicio, primeraCifra } from '../../modules/infra/inicio.js';
import { MASCARA, htmlCalendario, htmlGastosDelMes, htmlLimite } from '../../modules/ui/inicio-mes.js';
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
    expect(d).toMatchObject({ disponible: 1_000_000, guardado: 300_000, libre: 700_000, pagos: 450_000, queda: 250_000, ultimoDia: 31, conPagos: true });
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

describe('primeraCifra() (ADR 270 D2)', () => {
  const conPago = dinero({ compromisos: [fijo('Luz', 28, 100_000)] });
  it('Principiante lee lo que puede gastar solo si le queda algo', () => {
    expect(primeraCifra(conPago, 'principiante')).toBe('gastar');
    expect(primeraCifra(dinero({ compromisos: [fijo('Arriendo', 28, 1_000_000)] }), 'principiante')).toBe('disponible');
  });

  it('lo guardado en el fondo no se promete como dinero para gastar', () => {
    expect(primeraCifra(dinero({ ahorro: fondo(950_000), compromisos: [fijo('Luz', 28, 100_000)] }), 'principiante')).toBe('disponible');
  });

  it('sin fijos ni deudas anotados no promete nada', () => {
    expect(primeraCifra(dinero(), 'principiante')).toBe('disponible');
  });

  it('en los otros niveles va el dinero disponible', () => {
    expect(primeraCifra(conPago, 'intermedio')).toBe('disponible');
    expect(primeraCifra(conPago, 'avanzado')).toBe('disponible');
    expect(primeraCifra(null, 'principiante')).toBe('disponible');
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

describe('htmlCalendario() (ADR 284 D5)', () => {
  const plata = (queda, pagos = 100_000) => ({ pagos, queda, ultimoDia: 31 });
  const texto = html => dom(html).textContent.replace(/\s+/g, ' ').trim();

  it('cuántos pagos faltan, cuánto suman y lo que queda', () => {
    const d = dom(htmlCalendario(plata(50_000), 2, { nivel: 'intermedio', oculto: false }));
    expect(d.querySelector('a').getAttribute('href')).toBe('#agenda');
    expect(d.querySelector('.ini-fila__dato').textContent).toBe(`2 pagos hasta el 31. Te quedan libres ${f(50_000)}.`);
    expect(d.querySelector('.ini-cifra').textContent).toBe(f(100_000));
    expect(texto(htmlCalendario(plata(0), 1, { nivel: 'intermedio', oculto: false }))).toContain('1 pago hasta el 31. Te alcanza justo.');
  });

  it('si falta, o si ya se lee arriba, solo cuenta los pagos', () => {
    expect(dom(htmlCalendario(plata(-50_000), 2, { nivel: 'intermedio', oculto: false })).querySelector('.ini-fila__dato').textContent).toBe('2 pagos hasta el 31');
    expect(dom(htmlCalendario(plata(50_000), 2, { nivel: 'principiante', oculto: false })).querySelector('.ini-fila__dato').textContent).toBe('2 pagos hasta el 31');
  });

  it('sin pagos lo dice, y Avanzado no ve la pieza', () => {
    expect(texto(htmlCalendario(plata(50_000, 0), 0, { nivel: 'intermedio', oculto: false }))).toBe('CalendarioNo quedan pagos hasta el 31');
    expect(htmlCalendario(plata(50_000, 0), 0, { nivel: 'avanzado', oculto: false })).toBe('');
  });

  it('Avanzado lee el saldo que quedaría, con signo', () => {
    const d = dom(htmlCalendario(plata(-50_000), 2, { nivel: 'avanzado', oculto: false }));
    expect(d.querySelector('.ini-titulo').textContent).toBe('Flujo hasta el 31');
    expect(d.querySelector('.ini-despues__cifra').textContent).toBe(`-${f(50_000)}`);
  });

  it('con el ojo puesto no hay cifras', () => {
    for (const nivel of ['principiante', 'intermedio', 'avanzado']) expect(htmlCalendario(plata(50_000), 2, { nivel, oculto: true }), nivel).not.toMatch(/\$\s?\d/);
  });
});

describe('las otras piezas', () => {
  const aviso = (o = {}) => ({ tipo: 'limite-alerta', nombre: 'Mercado', monto: 300_000, extra: { asignado: 400_000 }, ...o });

  it('htmlLimite(): Principiante lee un consejo; los demás, la barra', () => {
    const consejo = dom(htmlLimite([aviso()], { nivel: 'principiante', oculto: false }));
    expect(consejo.querySelector('.ini-consejo').textContent).toContain(`En Mercado llevas ${f(300_000)}, y querías gastar ${f(400_000)}.`);
    const d = dom(htmlLimite([aviso(), aviso({ nombre: 'Ropa' })], { nivel: 'intermedio', oculto: false }));
    expect(d.querySelector('.ini-fila__dato').textContent).toBe(`${f(300_000)} de ${f(400_000)}. Y 1 límite más`);
  });

  it('htmlLimite(): cerca del límite, y sin cifras con el ojo puesto', () => {
    const cerca = aviso();
    const d = dom(htmlLimite([cerca], { nivel: 'avanzado', oculto: false }));
    expect(d.querySelector('.ini-nombre').textContent).toBe('Mercado está cerca de su límite');
    expect(d.querySelector('.ini-limite__barra').getAttribute('style')).toBe('--hasta:75.0%');
    for (const nivel of ['principiante', 'intermedio', 'avanzado']) {
      expect(htmlLimite([cerca], { nivel, oculto: true }), nivel).not.toMatch(/\$|--hasta/);
    }
    expect(htmlLimite([], { nivel: 'intermedio', oculto: false })).toBe('');
  });

  it('htmlGastosDelMes(): cuántos y cuánto; sin gastos, nada', () => {
    const d = dom(htmlGastosDelMes(80_000, 2, { oculto: false }));
    expect(d.querySelector('a').getAttribute('href')).toBe('#gast');
    expect(d.querySelector('.ini-fila__dato').textContent).toBe('2 gastos');
    expect(d.querySelector('.ini-cifra').textContent).toBe(f(80_000));
    expect(dom(htmlGastosDelMes(80_000, 1, { oculto: true })).textContent.replace(/\s+/g, ' ')).toContain(`1 gasto ${MASCARA}`);
    expect(htmlGastosDelMes(0, 0, { oculto: false })).toBe('');
  });
});
