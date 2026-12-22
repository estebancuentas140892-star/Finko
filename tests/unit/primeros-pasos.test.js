/**
 * primeros-pasos.test.js - lo que Inicio muestra en el teléfono mientras no
 * hay casi nada anotado (ADR 271 D4 y D5).
 *
 * Cubre:
 * - llegada(): en qué momento está la persona, solo con los datos.
 * - htmlPrimerosPasos(): lo primero por anotar, el primer gasto y la
 *   propuesta de ver más detalle.
 * - htmlEnDonde(): dónde está el dinero, al pie de la cifra.
 * - htmlAtencionHoy() sin fijos ni deudas: la línea que explica, sin Tino.
 */

import { describe, it, expect, beforeEach } from 'vitest';
import { S } from '../../modules/core/state.js';
import { llegada, htmlEnDonde, htmlPrimerosPasos, tocaMasDetalle } from '../../modules/ui/primeros-pasos.js';
import { htmlAtencionHoy } from '../../modules/ui/atencion-hoy.js';

const _dom = (html) => {
  const div = document.createElement('div');
  div.innerHTML = html;
  return div;
};

const HOY = '2026-12-22';
const CUENTA = { id: 'c1', nombre: 'Nequi', banco: 'Nequi', saldo: 180_000, activa: true };
const GASTO = { id: 'g1', categoria: 'Restaurantes', nota: 'Almuerzo', monto: 20_000, fecha: HOY, cuentaId: 'c1' };
const estado = (o = {}) => ({ cuentas: [], gastos: [], compromisos: [], config: {}, ...o });

describe('llegada() (ADR 271)', () => {
  it('sin cuentas, los lugares; con cuentas, empezar; con un gasto, el primer gasto', () => {
    expect(llegada(estado())).toBe('lugares');
    expect(llegada(estado({ cuentas: [CUENTA] }))).toBe('empezar');
    expect(llegada(estado({ cuentas: [CUENTA], gastos: [GASTO] }))).toBe('primer-gasto');
  });

  it('una cuenta archivada o un fijo inactivo no cuentan', () => {
    expect(llegada(estado({ cuentas: [{ ...CUENTA, activa: false }] }))).toBe('lugares');
    expect(llegada(estado({ cuentas: [CUENTA], compromisos: [{ id: 'k', activo: false }] }))).toBe('empezar');
  });

  it('con algo más anotado, Inicio es el de siempre', () => {
    expect(llegada(estado({ cuentas: [CUENTA], gastos: [GASTO, GASTO] }))).toBeNull();
    expect(llegada(estado({ cuentas: [CUENTA], compromisos: [{ id: 'k' }] }))).toBeNull();
    expect(llegada(estado({ cuentas: [CUENTA], ingresosPuntuales: [{ id: 'i' }] }))).toBeNull();
    expect(llegada(estado({ compromisos: [{ id: 'k' }] }))).toBeNull();
    expect(llegada(estado({ cuentas: [CUENTA], ahorro: { fondoEmergencia: { montoActual: 50_000 } } }))).toBeNull();
  });
});

describe('htmlPrimerosPasos()', () => {
  it('con dinero, propone anotar el primer gasto', () => {
    const d = _dom(htmlPrimerosPasos(estado({ cuentas: [CUENTA] })));
    expect(d.querySelector('#primeros-pasos-t').textContent).toBe('Anota tu primer gasto');
    expect(d.querySelector('button').dataset.action).toBe('nuevo-gasto');
    expect(d.querySelectorAll('.tino-sol')).toHaveLength(1);
  });

  it('con todo en cero, propone anotar lo que llegue', () => {
    const d = _dom(htmlPrimerosPasos(estado({ cuentas: [{ ...CUENTA, saldo: 0 }] })));
    expect(d.querySelector('#primeros-pasos-t').textContent).toBe('Anota el dinero que te llegue');
    expect(d.querySelector('button').dataset.action).toBe('nuevo-ingreso-puntual');
  });

  it('el primer gasto se toca para corregirlo y dice de dónde salió', () => {
    const st = estado({ cuentas: [CUENTA], gastos: [GASTO] });
    const d = _dom(htmlPrimerosPasos(st, { hoyISO: HOY }));
    const fila = d.querySelector('button');
    expect(fila.dataset).toMatchObject({ action: 'editar-gasto', id: 'g1' });
    expect(fila.querySelector('.ini-nombre').textContent).toBe('Almuerzo');
    expect(fila.querySelector('.ini-fila__dato').textContent).toBe('Hoy, desde Nequi');
    expect(fila.querySelector('.ini-cifra').textContent).toBe('$20.000');
    expect(htmlPrimerosPasos(st, { hoyISO: HOY, oculto: true })).not.toContain('20.000');
  });

  it('sin nombre dice la categoría, y el texto se escapa', () => {
    const con = (g) => _dom(htmlPrimerosPasos(estado({ cuentas: [CUENTA], gastos: [{ ...GASTO, ...g }] }))).querySelector('.ini-nombre').textContent;
    expect(con({ nota: '' })).toBe('Restaurantes');
    expect(con({ nota: '<b>x</b>' })).toBe('<b>x</b>');
  });

  it('sin cuentas no hay celda: los lugares van en la cifra', () => {
    expect(htmlPrimerosPasos(estado())).toBe('');
  });
});

describe('htmlEnDonde()', () => {
  it('nombra el único lugar o dice cuántos son', () => {
    expect(_dom(htmlEnDonde([CUENTA])).textContent).toBe('En Nequi');
    const cuatro = _dom(htmlEnDonde([CUENTA, CUENTA, CUENTA, CUENTA]));
    expect(cuatro.textContent.trim()).toMatch(/En 4 lugares$/);
    expect(cuatro.querySelectorAll('.bank-avatar')).toHaveLength(3);
    expect(htmlEnDonde([])).toBe('');
  });
});

describe('la propuesta de ver más detalle (ADR 271 D7)', () => {
  const doce = Array.from({ length: 12 }, (_, i) => ({ ...GASTO, id: `g${i}` }));
  const con = (config = {}, gastos = doce) => estado({ cuentas: [CUENTA], gastos, config: { primerUsoISO: '2026-12-01', ...config } });

  beforeEach(() => { S.config = { nivel: 'principiante' }; });

  it('sale con doce gastos y dos semanas de uso', () => {
    expect(tocaMasDetalle(con(), HOY)).toBe(true);
    expect(htmlPrimerosPasos(con(), { hoyISO: HOY })).toContain('Ya anotaste 12 gastos.');
  });

  it('no sale antes, ni después de responder, ni en otro nivel', () => {
    expect(tocaMasDetalle(con({}, doce.slice(1)), HOY)).toBe(false);
    expect(tocaMasDetalle(con({ primerUsoISO: '2026-12-15' }), HOY)).toBe(false);
    expect(tocaMasDetalle(con({ masDetalleVisto: true }), HOY)).toBe(false);
    S.config.nivel = 'intermedio';
    expect(tocaMasDetalle(con(), HOY)).toBe(false);
  });
});

describe('htmlAtencionHoy() sin fijos ni deudas (ORI.1f)', () => {
  it('dice en una línea qué va a mostrar, sin decir que todo está al día', () => {
    const d = _dom(htmlAtencionHoy([], { titulo: 'Tus pagos', alDia: '<p class="al-dia"></p>', conPagos: false }));
    expect(d.querySelector('.atencion-hoy__explica-t').textContent)
      .toBe('Aquí te avisaremos qué pagar hoy y esta semana, cuando anotes tus fijos y deudas.');
    expect(d.querySelector('.al-dia')).toBeNull();
  });

  it('con fijos o deudas, "Todo al día"', () => {
    const d = _dom(htmlAtencionHoy([], { titulo: 'Tus pagos', alDia: '<p class="al-dia"></p>', conPagos: true }));
    expect(d.querySelector('.al-dia')).not.toBeNull();
    expect(d.querySelector('.atencion-hoy__explica')).toBeNull();
  });
});
