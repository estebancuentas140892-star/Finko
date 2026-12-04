/**
 * ahorro-todo.test.js - la lente Todo del bloque Ahorro (AHO.1a, ADR 212 D2).
 *
 * Cubre:
 * - modeloAhorroTodo(): lo guardado en las cuatro formas y su suma (Metas
 *   cuenta solo las metas en curso), el estante con la más cercana primero,
 *   lo que pide atención y los tres últimos aportes de las tres bolsas.
 * - diaDelAporte(): "Hoy", "Ayer" o el día de la semana con la fecha.
 * - htmlAhorroTodo(): el ojo tapa las cifras y no los porcentajes; sin
 *   metas, sin pendientes y sin aportes, cada bloque se calla.
 */

import { describe, it, expect } from 'vitest';
import { modeloAhorroTodo, diaDelAporte, htmlAhorroTodo } from '../../modules/ui/ahorro-todo.js';

const HOY = '2026-12-03';

function estado(extra = {}) {
  return {
    cuentas: [{ id: 'c1', nombre: 'Bancolombia' }, { id: 'c2', nombre: 'Nequi' }],
    ingresos: [{ id: 'i1', monto: 4_200_000, frecuencia: 'Quincenal', diaPago: 15, activo: true }],
    metas: [
      { id: 'm1', nombre: 'Viaje', montoObjetivo: 2_500_000, montoActual: 2_010_000, fechaLimite: '2026-12-30', categoria: 'Viajes',
        aportes: [{ id: 'a1', fecha: '2026-12-01', monto: 245_000, cuentaId: 'c2' }] },
      { id: 'm2', nombre: 'Portátil', montoObjetivo: 3_800_000, montoActual: 1_140_000, fechaLimite: '2027-04-30', categoria: 'Computador', aportes: [] },
      { id: 'm3', nombre: 'Casa', montoObjetivo: 25_000_000, montoActual: 4_750_000, categoria: 'Vivienda', aportes: [] },
      { id: 'm4', nombre: 'Celular', montoObjetivo: 1_200_000, montoActual: 1_200_000, completada: true, categoria: 'Celular',
        aportes: [{ id: 'a2', fecha: '2026-11-20', monto: 400_000, cuentaId: 'c1' }] },
    ],
    apartados: [
      { id: 'r1', nombre: 'Regalos', icono: '🎁', montoObjetivo: 600_000, montoActual: 600_000, fechaObjetivo: '2026-12-24', recurrente: true, periodoMeses: 12, completado: true, aportes: [] },
      { id: 'r2', nombre: 'SOAT', icono: '🚗', montoObjetivo: 520_000, montoActual: 260_000, fechaObjetivo: '2026-12-15', frecuenciaAporte: 'Quincenal', recurrente: true, periodoMeses: 12,
        aportes: [{ id: 'a3', fecha: '2026-11-30', monto: 130_000, cuentaId: 'c1' }] },
      { id: 'r3', nombre: 'Matrícula', icono: '🎓', montoObjetivo: 2_400_000, montoActual: 900_000, fechaObjetivo: '2027-01-20', aportes: [] },
    ],
    inversiones: [{ id: 'v1', monto: 5_000_000 }, { id: 'v2', monto: 1_500_000 }],
    ahorro: {
      fondoEmergencia: { activo: true, metaMeses: 3, montoActual: 1_800_000 },
      aportes: [{ id: 'f1', monto: 300_000, fecha: '2026-11-15', nota: 'Quincena' }, { id: 'f2', monto: 300_000, fecha: '2026-10-31' }],
      compromisoMensual: 150_000,
    },
    ...extra,
  };
}

describe('modeloAhorroTodo()', () => {
  it('suma lo guardado en las cuatro formas; Metas, solo las metas en curso', () => {
    const m = modeloAhorroTodo(estado(), HOY);
    expect(m.porForma).toEqual({ fondo: 2_400_000, apartados: 1_760_000, metas: 7_900_000, inversion: 6_500_000 });
    expect(m.total).toBe(18_560_000);
  });

  it('un fondo sin activar no suma', () => {
    const s = estado();
    s.ahorro.fondoEmergencia.activo = false;
    expect(modeloAhorroTodo(s, HOY).porForma.fondo).toBe(0);
  });

  it('el estante pone primero las metas con plazo, la más cercana antes', () => {
    const { metas } = modeloAhorroTodo(estado(), HOY);
    expect(metas.enCurso).toBe(3);
    expect(metas.porcentaje).toBe(25);
    expect(metas.estante.map(e => [e.meta.id, e.pct])).toEqual([['m1', 80], ['m2', 30], ['m3', 19]]);
  });

  it('pide atención por la reserva que vence, la que ya está lista y el compromiso que falta', () => {
    const { atencion } = modeloAhorroTodo(estado(), HOY);
    expect(atencion.map(a => a.tipo)).toEqual(['reserva', 'lista', 'compromiso']);
    expect(atencion[0].apartado.id).toBe('r2');
    expect(atencion[0].dias).toBe(12);
    expect(atencion[1].apartado.id).toBe('r1');
    expect(atencion[2].titulo).toBe('Tu compromiso de esta quincena');
    expect(atencion[2].faltante).toBe(150_000);
  });

  it('el compromiso cumplido ya no pide nada', () => {
    const s = estado();
    s.ahorro.aportes.push({ id: 'f3', monto: 150_000, fecha: HOY });
    expect(modeloAhorroTodo(s, HOY).atencion.map(a => a.tipo)).not.toContain('compromiso');
  });

  it('los tres últimos aportes de metas, reservas y fondo, del más nuevo al más viejo', () => {
    const { aportes } = modeloAhorroTodo(estado(), HOY);
    expect(aportes.map(a => [a.tipo, a.monto, a.desde])).toEqual([
      ['meta', 245_000, 'Nequi'],
      ['reserva', 130_000, 'Bancolombia'],
      ['meta', 400_000, 'Bancolombia'],
    ]);
  });

  it('con todo vacío no revienta', () => {
    const m = modeloAhorroTodo({}, HOY);
    expect(m.total).toBe(0);
    expect(m.metas.estante).toEqual([]);
    expect(m.atencion).toEqual([]);
    expect(m.aportes).toEqual([]);
  });
});

describe('diaDelAporte()', () => {
  it('dice hoy, ayer o el día con su fecha', () => {
    expect(diaDelAporte(HOY, HOY)).toBe('Hoy');
    expect(diaDelAporte('2026-12-02', HOY)).toBe('Ayer');
    expect(diaDelAporte('2026-12-01', HOY)).toBe('Martes 1 de dic');
    expect(diaDelAporte('', HOY)).toBe('');
  });
});

describe('htmlAhorroTodo()', () => {
  it('pinta la banda con las cuatro píldoras que llevan a su lente', () => {
    document.body.innerHTML = htmlAhorroTodo(modeloAhorroTodo(estado(), HOY), false, HOY);
    expect(document.querySelector('.ahorro-banda__total').textContent).toContain('18.560.000');
    expect([...document.querySelectorAll('.ahorro-pildora')].map(a => a.getAttribute('href')))
      .toEqual(['#fondo', '#apartados', '#metas', '#inversion']);
    expect(document.querySelectorAll('.ahorro-frasco')).toHaveLength(3);
    expect(document.querySelector('.ahorro-frasco .ahorro-etiqueta').textContent).toBe('Casi');
    expect(document.querySelector('[data-action="ahorro-ver-aportes"]')).not.toBeNull();
  });

  it('con el ojo cerrado no se ve ninguna cifra, y los porcentajes sí', () => {
    document.body.innerHTML = htmlAhorroTodo(modeloAhorroTodo(estado(), HOY), true, HOY);
    expect(document.body.textContent).not.toMatch(/\$\d/);
    expect(document.querySelector('.ahorro-frasco__pct').textContent).toContain('80%');
  });

  it('sin metas, pendientes ni aportes solo queda la banda', () => {
    document.body.innerHTML = htmlAhorroTodo(modeloAhorroTodo({}, HOY), false, HOY);
    expect(document.querySelectorAll('.ahorro-todo__sec')).toHaveLength(0);
    expect(document.querySelector('.ahorro-banda')).not.toBeNull();
  });
});
