/**
 * niveles-piezas.test.js - Principiante no ve Inversión en la navegación
 * (NIV.2a, ADR 230 D12), salvo que ya tenga una inversión anotada.
 */

import { describe, it, expect, beforeEach } from 'vitest';
import { S } from '../../modules/core/state.js';
import { ve, seMuestra, seOfreceLugar } from '../../modules/infra/nivel.js';
import { sincronizarPiezas } from '../../modules/ui/piezas.js';
import { htmlBarraBloqueAhorro } from '../../modules/ui/bloque-ahorro.js';
import { htmlHojaParaQue } from '../../modules/ui/orientacion.js';

const _dom = (html) => {
  const d = document.createElement('div');
  d.innerHTML = html;
  return d;
};

describe('la pieza ahorro-inversion (D12)', () => {
  beforeEach(() => {
    S.config = {};
    S.inversiones = [];
  });

  it('la ven Intermedio y Avanzado, no Principiante', () => {
    expect(ve('ahorro-inversion', 'principiante')).toBe(false);
    expect(ve('ahorro-inversion', 'intermedio')).toBe(true);
    expect(ve('ahorro-inversion', 'avanzado')).toBe(true);
  });

  it('quien ya usaba Finko (sin nivel) la sigue viendo (D5)', () => {
    expect(seMuestra('ahorro-inversion')).toBe(true);
    expect(seOfreceLugar('inversion')).toBe(true);
  });

  it('Principiante sin inversiones no la ve; con una anotada, sí', () => {
    S.config = { nivel: 'principiante' };
    expect(seOfreceLugar('inversion')).toBe(false);
    S.inversiones = [{ id: 'i1', nombre: 'CDT', monto: 1000000 }];
    expect(seOfreceLugar('inversion')).toBe(true);
  });

  it('un lugar sin pieza se ofrece siempre', () => {
    S.config = { nivel: 'principiante' };
    expect(seOfreceLugar('metas')).toBe(true);
  });
});

describe('la navegación según el nivel (D12)', () => {
  beforeEach(() => {
    S.inversiones = [];
  });

  it('la pestaña Inversión de Ahorro se oculta en Principiante y vuelve en Intermedio', () => {
    const d = _dom(htmlBarraBloqueAhorro());
    const tab = () => d.querySelector('[data-section="inversion"]');
    S.config = { nivel: 'principiante' };
    sincronizarPiezas(d);
    expect(tab().hidden).toBe(true);
    expect(d.querySelector('[data-section="metas"]').hidden).toBe(false);
    S.config = { nivel: 'intermedio' };
    sincronizarPiezas(d);
    expect(tab().hidden).toBe(false);
  });

  it('la hoja de ayuda de Ahorro lista tres lugares en Principiante', () => {
    S.config = { nivel: 'principiante' };
    const d = _dom(htmlHojaParaQue('metas'));
    expect(d.querySelectorAll('.para-que__fila')).toHaveLength(3);
    expect(d.textContent).toContain('En Ahorro hay tres lugares');
    expect(d.textContent).not.toContain('Inversión');
  });

  it('en la propia Inversión la hoja la sigue listando', () => {
    S.config = { nivel: 'principiante' };
    const d = _dom(htmlHojaParaQue('inversion'));
    expect(d.querySelectorAll('.para-que__fila')).toHaveLength(4);
    expect(d.textContent).toContain('En Ahorro hay cuatro lugares');
  });
});
