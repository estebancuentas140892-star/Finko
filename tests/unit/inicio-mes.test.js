/**
 * inicio-mes.test.js - Inicio en el teléfono (INI.9, ADR 270).
 *
 * Cubre:
 * - dineroDeInicio(): disponible, guardado, libre, pagos y lo que queda.
 * - primeraCifra(): cuándo Principiante lee "Puedes gastar" (D2).
 * - pagosDeInicio(): lo de ahora, lo del mes y lo del otro mes, y que la
 *   lista suma lo mismo que se descontó (D3).
 * - Las piezas de ui/inicio-mes.js: los pagos, lo que viene, el cierre, el
 *   límite y los gastos del mes, con el ojo puesto y por nivel.
 */

import { describe, it, expect } from 'vitest';
import { DIAS_A_LA_VISTA, dineroDeInicio, pagosDeInicio, primeraCifra } from '../../modules/infra/inicio.js';
import {
  MASCARA, MAX_AHORA, MAX_PROXIMOS, cuandoVencio, htmlDespuesDePagar, htmlGastosDelMes,
  htmlLimite, htmlMes, htmlTodoAlDia, tituloDelMes,
} from '../../modules/ui/inicio-mes.js';
import { f } from '../../modules/infra/utils.js';

const HOY_ISO = '2026-12-22';
const HOY = new Date(2026, 11, 22);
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

describe('las palabras de la lista', () => {
  it('cuandoVencio(): hoy, ayer, el día de la semana y, lejos, el mes', () => {
    expect(cuandoVencio(0, HOY)).toBe('Vence hoy');
    expect(cuandoVencio(-1, HOY)).toBe('Venció ayer');
    expect(cuandoVencio(-4, HOY)).toBe('Venció el viernes 18');
    expect(cuandoVencio(-30, HOY)).toBe('Venció el 22 de noviembre');
  });

  it('tituloDelMes(): dice lo mismo que la cifra de arriba', () => {
    expect(tituloDelMes('principiante', 'gastar', 31)).toBe('Ya está descontado');
    expect(tituloDelMes('principiante', 'disponible', 31)).toBe('Tus pagos hasta el 31');
    expect(tituloDelMes('intermedio', 'disponible', 31)).toBe('De aquí a fin de mes');
    expect(tituloDelMes('avanzado', 'disponible', 31)).toBe('Flujo hasta el 31');
  });
});

describe('htmlMes()', () => {
  const p = (id, dias, monto = 10_000, o = {}) => ({ id, descripcion: id, monto, dias, ...o });
  const plata = (o = {}) => ({ disponible: 500_000, guardado: 0, libre: 500_000, pagos: 100_000, queda: 400_000, dias: 10, ultimoDia: 31, conPagos: true, ...o });
  const pinta = (listas, o = {}, d = plata()) => dom(htmlMes({ ahora: [], delMes: [], despues: [], otros: [], ...listas }, d, { nivel: 'intermedio', oculto: false, hoy: HOY, ...o }));

  it('cada pago de ahora dice desde cuándo y su botón dice cuánto', () => {
    const d = pinta({ ahora: [p('Arriendo', -4, 1_350_000), p('Netflix', 0, 38_900)] });
    const [arriendo, netflix] = d.querySelectorAll('.ini-ahora');
    expect(arriendo.classList.contains('ini-ahora--vencido')).toBe(true);
    expect(arriendo.querySelector('.ini-ahora__estado').textContent.trim()).toBe('Venció el viernes 18');
    expect(arriendo.querySelector('use').getAttribute('href')).toBe('#i-alert');
    const boton = arriendo.querySelector('button');
    expect(boton.dataset).toMatchObject({ action: 'inicio-pagar-uno', id: 'Arriendo' });
    expect(boton.textContent).toBe(`Pagar ${f(1_350_000)}`);
    // El nombre accesible empieza por lo que se ve.
    expect(boton.getAttribute('aria-label')).toBe(`Pagar ${f(1_350_000)}, Arriendo`);
    expect(netflix.classList.contains('ini-ahora--hoy')).toBe(true);
    expect(netflix.querySelector('.ini-ahora__estado').textContent.trim()).toBe('Vence hoy');
  });

  it('con dos o más, "Pagar los N"; con uno solo, no', () => {
    expect(pinta({ ahora: [p('a', 0)] }).querySelector('[data-action="inicio-pagar-lote"]')).toBeNull();
    expect(pinta({ ahora: [p('a', 0), p('b', 0)] }).querySelector('[data-action="inicio-pagar-lote"]').textContent).toBe('Pagar los 2');
  });

  it(`con más de ${MAX_AHORA}, los demás van en la hoja: "Ver y pagar los N"`, () => {
    const d = pinta({ ahora: ['a', 'b', 'c', 'd', 'e'].map(x => p(x, 0)) });
    expect(d.querySelectorAll('.ini-ahora')).toHaveLength(MAX_AHORA);
    expect(d.querySelector('[data-action="inicio-pagar-lote"]').textContent).toBe('Ver y pagar los 5');
  });

  it('lo que viene va por día; un pago abre su ficha y lo demás, su sección', () => {
    const d = pinta({
      delMes: [p('Luz', 5)],
      otros: [
        { tipo: 'ingreso', descripcion: 'Salario', monto: 900_000, dias: 2 },
        { tipo: 'personal', descripcion: 'Ana te debe', monto: 50_000, dias: 3 },
        { tipo: 'fondo', descripcion: 'Compromiso del fondo', monto: 20_000, dias: 4 },
      ],
    });
    // Uno solo de más se muestra: "Ver 1 más" ocuparía lo mismo.
    const filas = [...d.querySelectorAll('.ini-proximo')];
    expect(filas.map(x => x.querySelector('.ini-nombre').textContent)).toEqual(['Salario', 'Ana te debe', 'Compromiso del fondo', 'Luz']);
    expect(filas.map(x => x.getAttribute('href'))).toEqual(['#tesoreria', '#personales', '#fondo', null]);
    expect(filas.map(x => x.querySelector('.ini-cifra').textContent)).toEqual([`+${f(900_000)}`, `+${f(50_000)}`, f(20_000), f(10_000)]);
    expect(filas[3].dataset).toMatchObject({ action: 'compromiso-detalle', id: 'Luz' });
    expect(filas[0].querySelector('.ini-dia').textContent).toBe('jueves24');
    expect(filas[0].querySelector('.ini-proximo__cuando').textContent).toBe('En 2 días');
  });

  it(`con dos o más por encima de ${MAX_PROXIMOS}, una fila al Calendario con cuántos, cuándo y cuánto`, () => {
    const d = pinta({ delMes: [1, 2, 3, 4, 6].map(n => p(`p${n}`, n)) });
    expect(d.querySelectorAll('.ini-proximo')).toHaveLength(MAX_PROXIMOS);
    const mas = d.querySelector('.ini-fila--fecha');
    expect(mas.getAttribute('href')).toBe('#agenda');
    expect(mas.querySelector('.ini-nombre').textContent).toBe('Ver 2 pagos más');
    expect(mas.querySelector('.ini-fila__dato').textContent).toBe('Del 26 al 28');
    expect(mas.querySelector('.ini-cifra').textContent).toBe(f(20_000));
  });

  it('el otro mes va aparte, con su nombre', () => {
    const d = pinta({ despues: [p('Internet', 12)] }, {}, plata({ pagos: 0, queda: 500_000 }));
    expect(d.querySelector('.ini-nota').textContent).toBe('No tienes más pagos en diciembre.');
    expect(d.querySelector('.ini-subtitulo').textContent).toBe('En enero');
  });

  it('Avanzado: el día escrito, el pago con signo y "Vencido hace N días"', () => {
    const d = pinta({ ahora: [p('Arriendo', -4)], delMes: [p('Luz', 5)] }, { nivel: 'avanzado' });
    expect(d.querySelector('.ini-ahora__estado').textContent.trim()).toBe('Vencido hace 4 días');
    expect(d.querySelector('.ini-dia')).toBeNull();
    expect(d.querySelector('.ini-proximo__cuando').textContent).toBe('Domingo 27');
    expect(d.querySelector('.ini-proximo .ini-cifra').textContent).toBe(`-${f(10_000)}`);
  });

  it('con el ojo puesto no hay ninguna cifra de dinero', () => {
    const d = pinta({ ahora: [p('Arriendo', -4, 1_350_000)], delMes: [1, 2, 3, 4, 5].map(n => p(`p${n}`, n)) }, { oculto: true });
    expect(d.innerHTML).not.toMatch(/\$\s?\d/);
    expect(d.querySelector('.ini-ahora button').textContent).toBe('Pagar');
    expect(d.querySelector('.ini-proximo .ini-cifra').textContent).toBe(MASCARA);
  });

  it('los nombres de la persona se escapan', () => {
    const d = pinta({ ahora: [p('<img src=x>', 0)], delMes: [p('"><b>x', 2)] });
    expect(d.querySelector('img')).toBeNull();
    expect(d.querySelector('.ini-ahora .ini-nombre').textContent).toBe('<img src=x>');
    expect(d.querySelector('.ini-proximo .ini-nombre').getAttribute('title')).toBe('"><b>x');
  });

  it('sin nada que mostrar, nada', () => {
    expect(htmlMes({ ahora: [], delMes: [], despues: [], otros: [] }, plata(), { nivel: 'intermedio', oculto: false, hoy: HOY })).toBe('');
  });
});

describe('htmlDespuesDePagar()', () => {
  const plata = (queda, guardado = 0) => ({ pagos: 100_000, queda, guardado, ultimoDia: 31 });
  const pinta = (d, o = {}) => dom(htmlDespuesDePagar(d, { nivel: 'intermedio', oculto: false, ...o }));

  it('dice lo que queda, lo que falta o que alcanza justo', () => {
    expect(pinta(plata(50_000)).textContent.replace(/\s+/g, ' ').trim()).toBe(`Te quedan libres después de pagar ${f(50_000)}`);
    const falta = pinta(plata(-50_000));
    expect(falta.querySelector('.ini-despues--falta .ini-despues__cifra').textContent).toBe(f(50_000));
    expect(falta.querySelector('.ini-despues__titulo').textContent.trim()).toBe('Te faltan para pagar todo');
    const justo = pinta(plata(0));
    expect(justo.querySelector('.ini-despues__titulo').textContent.trim()).toBe('Te alcanza justo para pagar todo');
    expect(justo.querySelector('.ini-despues__cifra')).toBeNull();
  });

  it('si falta y hay fondo, dice si alcanza', () => {
    expect(pinta(plata(-50_000, 80_000)).querySelector('.ini-despues__nota').textContent).toBe(`Tu fondo alcanza y quedaría en ${f(30_000)}`);
    expect(pinta(plata(-50_000, 20_000)).querySelector('.ini-despues__nota').textContent).toBe(`Con todo tu fondo aún faltarían ${f(30_000)}`);
    expect(pinta(plata(50_000, 80_000)).querySelector('.ini-despues__nota')).toBeNull();
  });

  it('Principiante lo lee arriba; Avanzado, con signo', () => {
    expect(htmlDespuesDePagar(plata(50_000), { nivel: 'principiante', oculto: false })).toBe('');
    const d = pinta(plata(-50_000), { nivel: 'avanzado' });
    expect(d.querySelector('.ini-despues__titulo').textContent).toContain('Saldo libre proyectado');
    expect(d.querySelector('.ini-despues__cifra').textContent).toBe(`-${f(50_000)}`);
  });

  it('con el ojo puesto, la máscara', () => {
    const d = pinta(plata(-50_000, 80_000), { oculto: true });
    expect(d.querySelector('.ini-despues__cifra').textContent).toBe(MASCARA);
    expect(d.innerHTML).not.toMatch(/\$\s?\d/);
  });
});

describe('las otras piezas', () => {
  const aviso = (o = {}) => ({ tipo: 'limite-excedido', nombre: 'Mercado', monto: 500_000, extra: { asignado: 400_000 }, ...o });

  it('htmlTodoAlDia(): el mes, lo próximo y Tino solo si le toca', () => {
    const d = dom(htmlTodoAlDia({ proximo: 'martes 5', hoy: HOY }));
    expect(d.querySelector('.ini-al-dia__texto').textContent).toBe('No tienes más pagos en diciembre. El próximo es el martes 5.');
    expect(d.querySelector('img').getAttribute('alt')).toBe('');
    expect(dom(htmlTodoAlDia({ conTino: false, hoy: HOY })).querySelector('img')).toBeNull();
  });

  it('htmlLimite(): Principiante lee un consejo; los demás, la barra', () => {
    const consejo = dom(htmlLimite([aviso()], { nivel: 'principiante', oculto: false }));
    expect(consejo.querySelector('.ini-consejo').textContent).toContain(`En Mercado llevas ${f(500_000)}, y querías gastar ${f(400_000)}.`);
    const d = dom(htmlLimite([aviso(), aviso({ nombre: 'Ropa' })], { nivel: 'intermedio', oculto: false }));
    expect(d.querySelector('.ini-nombre').textContent).toBe('Mercado pasó su límite');
    expect(d.querySelector('.ini-fila__dato').textContent).toBe(`${f(500_000)} de ${f(400_000)}. Y 1 límite más`);
    // La marca del límite: 400 de 500.
    expect(d.querySelector('.ini-limite__barra--paso').getAttribute('style')).toBe('--hasta:80.0%');
  });

  it('htmlLimite(): cerca del límite, y sin cifras con el ojo puesto', () => {
    const cerca = aviso({ tipo: 'limite-alerta', monto: 300_000 });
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
