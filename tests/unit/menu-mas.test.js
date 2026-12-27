/**
 * menu-mas.test.js - la pantalla "Más" (ADR 273).
 *
 * Cubre:
 * - lineasMas(): lo que dice cada parte por nivel, sin datos, con uno, con
 *   muchos y con los montos ocultos.
 * - lineaCopia(): cuándo se guardó la última copia.
 * - htmlMas(): los tres grupos, los enlaces y lo que escribe la persona.
 * - ejemploQueToca(): los ejemplos salen en orden.
 */

import { describe, it, expect, beforeEach } from 'vitest';
import { lineaCopia } from '../../modules/dominio/config/view.js';
import { lineasMas, htmlMas, gastosDelMes, precalentarMas } from '../../modules/ui/menu-mas.js';
import { ejemploQueToca } from '../../modules/infra/ejemplos.js';
import { S } from '../../modules/core/state.js';

const HOY = '2026-12-22'; // martes

const estado = (nivel = 'intermedio', x = {}) => ({
  cuentas: [], gastos: [], compromisos: [], personales: [], ...x, config: { nivel, ...(x.config ?? {}) },
});
const cuenta = (id, nombre, saldo, banco = nombre) => ({ id, nombre, banco, tipo: nombre === 'Efectivo' ? 'Efectivo' : 'Ahorros', saldo, activa: true });
const TRES = [cuenta('b', 'Nequi', 342_500), cuenta('a', 'Bancolombia', 2_870_000), cuenta('c', 'Efectivo', 95_000)];
const gasto = (id, categoria, monto, fecha = '2026-12-19') => ({ id, categoria, descripcion: categoria, monto, fecha });
const fijo = (id, descripcion, monto, diaPago) => ({ id, tipo: 'fijo', descripcion, monto, frecuencia: 'Mensual', diaPago, activo: true, fechaCreacion: '2026-12-10' });
const prestamo = (id, persona, monto) => ({ id, persona, monto, pagado: 0, fecha: '2026-12-01', liquidado: false });

describe('lineasMas()', () => {
  it('sin datos, cada parte dice para qué sirve e invita a decir dónde está el dinero', () => {
    const d = lineasMas(estado('principiante'), HOY);
    expect(d.tesoreria.vacia).toBe('Dinos dónde está tu dinero y Finko lo suma.');
    expect([d.movimientos, d.personales, d.agenda, d.analisis]).toEqual([
      'Todo lo que entró y salió', 'Lo que prestaste y quién falta', 'Qué toca pagar y cuándo', 'En qué se va tu dinero',
    ]);
    expect(d.config).toBe('Nivel Principiante, avisos, familia y datos');
  });

  it('con una cuenta la nombra; con varias, cuántos bancos y si hay efectivo', () => {
    expect(lineasMas(estado('principiante', { cuentas: [TRES[0]] }), HOY).tesoreria.cuales).toBe('En Nequi');
    expect(lineasMas(estado('intermedio', { cuentas: TRES }), HOY).tesoreria).toMatchObject({ total: '$3.307.500', cuales: '2 bancos y efectivo' });
    const nueve = Array.from({ length: 9 }, (_, i) => cuenta(`n${i}`, `Banco ${i}`, 1000));
    expect(lineasMas(estado('intermedio', { cuentas: nueve }), HOY).tesoreria.cuales).toBe('9 cuentas');
  });

  it('Intermedio dice qué hay hoy', () => {
    const d = lineasMas(estado('intermedio', {
      gastos: [gasto('1', 'Mercado', 300_000), gasto('2', 'Transporte', 100_000), gasto('3', 'Mercado', 9, '2026-11-30')],
      compromisos: [fijo('f', 'Arriendo', 1_350_000, 26)],
      personales: [prestamo('p', 'Camilo', 150_000)],
    }), HOY);
    expect(d.movimientos).toBe('2 gastos este mes');
    expect(d.analisis).toBe('Mercado es tu mayor gasto');
    expect(d.agenda).toBe('El sábado toca Arriendo');
    expect(d.personales).toBe('Camilo te debe $150.000');
  });

  it('con muchos cuenta: pagos de la semana, vencidos y personas', () => {
    const d = lineasMas(estado('intermedio', {
      compromisos: [fijo('v', 'Cuota', 10, 18), fijo('a', 'Agua', 10, 24), fijo('b', 'Luz', 10, 26)],
      personales: [prestamo('p', 'Camilo', 150_000), prestamo('q', 'Ana', 50_000), prestamo('r', 'Ana', 50_000)],
    }), HOY);
    expect(d.agenda).toBe('2 por pagar esta semana');
    expect(d.vencidos).toBe(1);
    expect(d.personales).toBe('2 personas te deben $250.000');
  });

  it('Avanzado lleva las cifras', () => {
    const d = lineasMas(estado('avanzado', {
      cuentas: TRES,
      gastos: [gasto('1', 'Mercado', 300_000), gasto('2', 'Transporte', 100_000)],
      compromisos: [fijo('v', 'Cuota', 410_000, 18), fijo('f', 'Arriendo', 1_350_000, 26)],
      personales: [prestamo('p', 'Camilo', 700_000)],
    }), HOY);
    expect(d.tesoreria.cuales).toBe('3 cuentas');
    expect(d.tesoreria.reparto.replaceAll('\u00a0', ' ')).toBe('87 % en Bancolombia, 10 % en Nequi y 3 % en efectivo');
    expect(d.movimientos).toBe('2 gastos, $18.182 al día');
    expect(d.agenda).toBe('Salen $1.760.000 hasta el 31');
    expect(d.analisis.replaceAll('\u00a0', ' ')).toBe('Mercado: 75 % de tus gastos');
    expect(d.personales).toBe('Te deben $700.000');
  });

  it('los montos ocultos no salen en ninguna línea', () => {
    const d = lineasMas(estado('avanzado', {
      cuentas: TRES, gastos: [gasto('1', 'Mercado', 300_000)], compromisos: [fijo('f', 'Arriendo', 1_350_000, 26)],
      personales: [prestamo('p', 'Camilo', 700_000)], config: { ocultarPorSeccion: { mas: true } },
    }), HOY);
    expect(JSON.stringify(d)).not.toMatch(/\$\d/);
    expect(d.tesoreria.total).toBe('$ ••••••');
  });

  it('sin tocar el ojo de Más, no destapa lo que otra sección tapó', () => {
    const d = lineasMas(estado('avanzado', { cuentas: TRES, personales: [prestamo('p', 'Camilo', 700_000)], config: { ocultarPorSeccion: { personales: true } } }), HOY);
    expect(d.personales).toBe('Te deben $ ••••••');
    expect(d.tesoreria.total).toBe('$3.307.500');
  });
});

describe('gastosDelMes()', () => {
  it('cuenta y suma solo el mes, y dice en qué más', () => {
    expect(gastosDelMes([gasto('1', 'A', 5), gasto('2', 'B', 7), gasto('3', 'A', 4), gasto('4', 'B', 99, '2026-11-01')], '2026-12'))
      .toEqual({ cuantos: 3, total: 16, consumo: 16, mayor: { nombre: 'A', monto: 9 } });
    expect(gastosDelMes(undefined, '2026-12').mayor).toBeNull();
  });

  it('la compra con tarjeta y su pago no se suman dos veces (ADR 295 D3)', () => {
    const r = gastosDelMes([{ ...gasto('1', 'Ropa', 90), consumoTC: true }, gasto('2', 'Deudas', 100), gasto('3', 'Mercado', 50)], '2026-12');
    expect(r).toEqual({ cuantos: 3, total: 150, consumo: 140, mayor: { nombre: 'Ropa', monto: 90 } });
  });
});

describe('lineaCopia()', () => {
  it.each([
    [null, 'Todavía no tienes ninguna', 'falta'],
    [HOY, 'La última es de hoy', 'bien'],
    ['2026-12-21', 'La última es de ayer', ''],
    ['2026-12-10', 'La última es de hace 12 días', ''],
  ])('%s', (iso, texto, estadoCopia) => {
    expect(lineaCopia(iso, HOY)).toEqual({ texto, estado: estadoCopia });
  });
});

describe('htmlMas()', () => {
  beforeEach(() => { document.body.innerHTML = ''; });

  it('tres grupos con nombre y todas las partes que viven en Más', () => {
    document.body.innerHTML = htmlMas(lineasMas(estado('intermedio', { cuentas: TRES }), HOY));
    expect([...document.querySelectorAll('h2')].map(h => h.textContent)).toEqual(['Tu dinero', 'Tus fechas y tu resumen', 'Tú y Finko']);
    expect([...document.querySelectorAll('a')].map(a => a.getAttribute('href')))
      .toEqual(['#tesoreria', '#movimientos', '#personales', '#agenda', '#analisis', '#config']);
    expect(document.querySelector('[data-action="copia-abrir"]')).not.toBeNull();
    expect(document.querySelector('[data-action="buscar-abrir"]')).not.toBeNull();
    expect(document.querySelectorAll('.mas-cuentas__barra i')).toHaveLength(3);
  });

  it('cada parte lleva su dibujo propio, también Mis cuentas sin cuentas (ADR 320)', () => {
    for (const cuentas of [TRES, []]) {
      document.body.innerHTML = htmlMas(lineasMas(estado('intermedio', { cuentas }), HOY));
      expect([...document.querySelectorAll('a')].map(a => a.querySelector('.mas-dibujo use').getAttribute('href')))
        .toEqual(['tesoreria', 'movimientos', 'personales', 'agenda', 'analisis', 'config'].map(id => `#p-parte-${id}`));
    }
  });

  it('lo que escribe la persona va como texto', () => {
    document.body.innerHTML = htmlMas(lineasMas(estado('intermedio', { personales: [prestamo('p', '<img src=x>', 10)], compromisos: [fijo('f', '<b>x</b>', 10, 26)] }), HOY));
    expect(document.querySelector('img, .mas-parte b')).toBeNull();
  });
});

describe('ejemploQueToca()', () => {
  it('sale en orden y vuelve al primero', () => {
    S.config = { ...S.config, ejemplos: {} };
    const lista = ['uno', 'dos'];
    expect([1, 2, 3].map(() => ejemploQueToca('caja', lista))).toEqual(['Ejemplo: uno', 'Ejemplo: dos', 'Ejemplo: uno']);
  });
});

it('precalentarMas() no falla sin pantalla', () => {
  expect(() => precalentarMas()).not.toThrow();
});
