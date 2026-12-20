/**
 * niveles-piezas.test.js - Principiante no ve Inversión en la navegación
 * (NIV.2a, ADR 230 D12), salvo que ya tenga una inversión anotada; cada
 * nivel con lo suyo (NIV.2b, D13 y D14).
 */

import { describe, it, expect, beforeEach } from 'vitest';
import { S } from '../../modules/core/state.js';
import { ve, seMuestra, seOfreceLugar } from '../../modules/infra/nivel.js';
import { sincronizarPiezas } from '../../modules/ui/piezas.js';
import { htmlBarraBloqueAhorro } from '../../modules/ui/bloque-ahorro.js';
import { htmlHojaParaQue } from '../../modules/ui/orientacion.js';
import { renderEstrategiaPago } from '../../modules/dominio/compromisos/views/estrategia.js';
import { avisosDeHoy } from '../../modules/infra/avisos.js';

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

describe('cada nivel con lo suyo (D13 y D14)', () => {
  it('la tabla: Principiante sin estrategia ni porcentajes; Avanzado sin consejos', () => {
    expect(ve('deudas-estrategia', 'principiante')).toBe(false);
    expect(ve('porcentajes', 'principiante')).toBe(false);
    expect(ve('consejos', 'principiante')).toBe(true);
    for (const p of ['deudas-estrategia', 'porcentajes', 'consejos']) expect(ve(p, 'intermedio')).toBe(true);
    expect(ve('deudas-estrategia', 'avanzado')).toBe(true);
    expect(ve('porcentajes', 'avanzado')).toBe(true);
    expect(ve('consejos', 'avanzado')).toBe(false);
  });

  it('Principiante no ve el simulador de estrategias de Deudas', () => {
    document.body.innerHTML = '<div id="estrategia-pago">viejo</div>';
    S.ingresos = [];
    S.compromisos = [
      { id: 'd1', tipo: 'deuda-entidad', descripcion: 'A', saldoTotal: 5_000_000, cuotaMensual: 200_000, tasa: 0.28, tasaUnidad: 'EA', frecuencia: 'Mensual', diaPago: 5, activo: true },
      { id: 'd2', tipo: 'deuda-entidad', descripcion: 'B', saldoTotal: 1_000_000, cuotaMensual: 100_000, tasa: 0.12, tasaUnidad: 'EA', frecuencia: 'Mensual', diaPago: 5, activo: true },
    ];
    S.config = { nivel: 'principiante' };
    renderEstrategiaPago();
    expect(document.getElementById('estrategia-pago').innerHTML).toBe('');
    S.config = { nivel: 'intermedio' };
    renderEstrategiaPago();
    expect(document.getElementById('estrategia-pago').innerHTML).not.toBe('');
  });

  it('Avanzado no recibe el aviso de avances seguidos; Intermedio sí', () => {
    const hace = (dias) => {
      const d = new Date();
      d.setDate(d.getDate() - dias);
      return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    };
    const hoyISO = hace(0);
    const avance = (id, fecha) => ({ id, fecha, monto: 500_000, cuentaId: 'c1', cuotas: 12, cuota: 50_000, comision: 0 });
    const state = {
      compromisos: [{ id: 'tc', tipo: 'deuda-entidad', descripcion: 'Visa', categoria: 'Tarjeta de crédito', saldoTotal: 1_000_000, cuotaMensual: 100_000, frecuencia: 'Mensual', diaPago: 5, activo: true, avances: [avance('a1', hace(20)), avance('a2', hace(10))] }],
      gastos: [], presupuestos: [], apartados: [], personales: [], ingresos: [], cuentas: [], metas: [], inversiones: [],
      config: { nivel: 'intermedio' },
    };
    const deTipo = (lista) => lista.filter(a => a.tipo === 'avances-seguidos');
    expect(deTipo(avisosDeHoy(state, hoyISO))).toHaveLength(1);
    state.config = { nivel: 'avanzado' };
    expect(deTipo(avisosDeHoy(state, hoyISO))).toHaveLength(0);
  });
});
