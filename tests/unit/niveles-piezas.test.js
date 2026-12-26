/**
 * niveles-piezas.test.js - Principiante no ve Inversión en la navegación
 * (NIV.2a, ADR 230 D12), salvo que ya tenga una inversión anotada; cada
 * nivel con lo suyo (NIV.2b, D13 y D14). Principiante con más ayuda y
 * Avanzado con menos avisos (NIV.2c, D15 y D16).
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { S } from '../../modules/core/state.js';
import { ve, seMuestra, seOfreceLugar } from '../../modules/infra/nivel.js';
import { sincronizarPiezas } from '../../modules/ui/piezas.js';
import { htmlBarraBloqueAhorro } from '../../modules/ui/bloque-ahorro.js';
import { htmlHojaParaQue } from '../../modules/ui/orientacion.js';
import { renderEstrategiaPago, htmlEntradaPlanSalida, htmlDeudaPrimero } from '../../modules/dominio/compromisos/views/estrategia.js';
import { deudaPrimero } from '../../modules/dominio/compromisos/logic.js';
import { cuantoPuedesGastar } from '../../modules/infra/estado-obligacion.js';
import { updSaldo } from '../../modules/infra/render.js';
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

describe('Principiante con más ayuda, Avanzado con menos avisos (D15 y D16)', () => {
  const DEUDAS = [
    { id: 'd1', tipo: 'deuda-entidad', descripcion: 'Crédito', saldoTotal: 6_000_000, cuotaMensual: 400_000, tasa: 0.28, tasaUnidad: 'EA', frecuencia: 'Mensual', diaPago: 5, activo: true },
    { id: 'd2', tipo: 'deuda-entidad', descripcion: 'Tarjeta', saldoTotal: 1_450_000, cuotaMensual: 180_000, tasa: 0.32, tasaUnidad: 'EA', frecuencia: 'Mensual', diaPago: 5, activo: true },
  ];

  beforeEach(() => {
    S.config = {};
    S.ingresos = [];
    S.gastos = [];
    S.compromisos = [];
  });

  it('la tabla: "puedes gastar" y "qué deuda primero" son solo de Principiante', () => {
    for (const p of ['puedes-gastar', 'deuda-primero']) {
      expect(ve(p, 'principiante')).toBe(true);
      expect(ve(p, 'intermedio')).toBe(false);
      expect(ve(p, 'avanzado')).toBe(false);
    }
  });

  it('cuantoPuedesGastar: el dinero de hoy menos lo que falta pagar del mes', () => {
    const compromisos = [
      { id: 'f1', tipo: 'fijo', descripcion: 'Arriendo', monto: 900_000, frecuencia: 'Mensual', diaPago: 1, activo: true, fechaCreacion: '2026-12-01' },
      { id: 'f2', tipo: 'fijo', descripcion: 'Internet', monto: 100_000, frecuencia: 'Mensual', diaPago: 25, activo: true, fechaCreacion: '2026-12-01' },
    ];
    const gastos = [{ id: 'p1', compromisoId: 'f1', categoria: 'Gastos fijos', monto: 900_000, fecha: '2026-12-01', cuentaId: 'c1' }];
    // El arriendo ya se pagó; falta Internet (vence el 25). Del 21 al 31 son 11 días.
    expect(cuantoPuedesGastar({ disponible: 1_200_000, compromisos, gastos, hoyISO: '2026-12-21' }))
      .toEqual({ pagos: 100_000, libre: 1_100_000, dias: 11, porDia: 100_000 });
    // Sin pagar el arriendo, los pagos pasan el dinero: libre negativo y sin reparto.
    const r = cuantoPuedesGastar({ disponible: 500_000, compromisos, gastos: [], hoyISO: '2026-12-21' });
    expect(r.libre).toBe(-500_000);
    expect(r.porDia).toBe(0);
    expect(cuantoPuedesGastar({ disponible: 1, hoyISO: 'ayer' })).toBeNull();
  });

  it('Inicio dice cuánto puedes gastar solo en Principiante y sin el ojo', () => {
    document.body.innerHTML = '<p id="saldo-total"></p><p id="saldo-libre" hidden></p>';
    S.cuentas = [{ id: 'c1', nombre: 'Nequi', tipo: 'Nequi', saldo: 1_000_000, activa: true }];
    S.config = { nivel: 'principiante' };
    updSaldo();
    const libre = document.getElementById('saldo-libre');
    expect(libre.hidden).toBe(false);
    expect(libre.textContent).toContain('Puedes gastar $1.000.000 hasta fin de mes');
    S.config = { nivel: 'principiante', ocultarSaldo: true };
    updSaldo();
    expect(libre.hidden).toBe(true);
    S.config = { nivel: 'intermedio' };
    updSaldo();
    expect(libre.hidden).toBe(true);
    S.cuentas = [];
  });

  it('el computador dice si alcanza con lo que llega antes o cuánto falta (ADR 302)', () => {
    vi.useFakeTimers({ now: new Date('2026-12-22T10:00:00') });
    document.body.innerHTML = '<p id="saldo-total"></p><p id="saldo-libre" hidden></p>';
    const libre = document.getElementById('saldo-libre');
    const texto = () => libre.textContent.replace(/\s+/g, ' ').trim();
    S.cuentas = [{ id: 'c1', nombre: 'Nequi', tipo: 'Nequi', saldo: 1_000_000, activa: true }];
    S.compromisos = [{ id: 'f1', tipo: 'fijo', descripcion: 'Arriendo', monto: 1_300_000, frecuencia: 'Mensual', diaPago: 28, activo: true, fechaCreacion: '2026-12-01' }];
    S.config = { nivel: 'principiante' };
    updSaldo();
    expect(texto()).toBe('Tus pagos suman más que tu dinero libre Te faltan $300.000 para tus pagos hasta el 31');
    S.ingresos = [{ id: 'i', descripcion: 'Sueldo', monto: 2_000_000, frecuencia: 'Mensual', diaPago: 27, activo: true }];
    updSaldo();
    expect(texto()).toBe('Te alcanza para tus pagos con tu ingreso del 27 Suman $1.300.000 hasta fin de mes');
    Object.assign(S, { cuentas: [], compromisos: [], ingresos: [] });
    vi.useRealTimers();
  });

  it('en el teléfono, bancos y efectivo suman siempre la cifra, y debajo va el fondo', () => {
    const pantalla = vi.spyOn(window, 'matchMedia').mockReturnValue({ matches: true });
    document.body.innerHTML = '<p id="saldo-total"></p><div id="saldo-partes" hidden></div>';
    const cuenta = (id, nombre, saldo) => ({ id, nombre, banco: nombre, tipo: nombre === 'Efectivo' ? 'Efectivo' : 'Ahorros', saldo, activa: true });
    const ver = (cuentas, o = {}) => {
      Object.assign(S, { cuentas, compromisos: [], ahorro: {}, config: { nivel: 'intermedio' }, ...o });
      updSaldo();
      return [...document.querySelectorAll('.ini-parte:not(.ini-parte--total)')].map(e => [(e.querySelector('.ini-parte__cab > span') ?? [...e.children].find(h => h.tagName === 'SPAN' && !h.className)).textContent.replace(/\s+/g, ' '), e.querySelector('b')?.textContent].filter(Boolean).join('|'));
    };
    const fondo = (montoActual, o = {}) => ({ ahorro: { fondoEmergencia: { activo: true, metaMeses: 3, montoActual, ...o }, aportes: [] } });
    const [banco, nequi, efectivo] = [cuenta('c1', 'Bancolombia', 900_000), cuenta('c2', 'Nequi', 100_000), cuenta('c3', 'Efectivo', 50_000)];
    expect(ver([banco, nequi, efectivo])).toEqual(['Bancos|$1.000.000', 'Efectivo|$50.000']);
    expect(ver([banco, nequi, efectivo], fondo(200_000))).toEqual(['Bancos|$1.000.000', 'Efectivo|$50.000', 'De ese dinero, en tu fondo|$200.000']);
    // Dos bancos, uno en cada ficha; dos cuentas del mismo banco son un solo lugar (ADR 308 D3).
    expect(ver([banco, nequi])).toEqual(['Bancolombia|$900.000', 'Nequi|$100.000']);
    expect(ver([banco, cuenta('c4', 'Bancolombia', 1), nequi], fondo(200_000))).toEqual(['Bancolombia|$900.001', 'Nequi|$100.000', 'De ese dinero, en tu fondo|$200.000']);
    // Todo en un lugar, o en tres bancos o más: un renglón, sin repetir el total.
    expect(ver([nequi])).toEqual(['Todo está en Nequi']);
    expect(ver([banco, cuenta('c4', 'Bancolombia', 1)])).toEqual(['Todo está en Bancolombia']);
    expect(ver([efectivo])).toEqual(['Todo está en efectivo']);
    expect(ver([banco, nequi, cuenta('c4', 'Davivienda', 1)])).toEqual(['Todo está en tus 3 bancos']);
    expect(ver([{ ...nequi, nombre: 'Cooperativa del Oriente', banco: 'Otro' }])).toEqual(['Todo está en Cooperativa del Oriente']);
    expect(ver([cuenta('c1', 'Bancolombia', -300_000), efectivo])).toEqual(['Bancolombia|-$300.000', 'Efectivo|$50.000']);
    // Un nombre que no cabe en la ficha no la estira.
    expect(ver([cuenta('c1', 'Cooperativa de Ahorro y Crédito del Oriente', 10_000), efectivo])).toEqual(['Bancos|$10.000', 'Efectivo|$50.000']);
    // El fondo que no está a la mano también es parte del total: dice por qué y deja cambiarlo.
    expect(ver([banco, nequi, efectivo], fondo(200_000, { acceso: 'fecha', accesoHasta: '2099-01-01' }))).toEqual(['Bancos|$1.000.000', 'Efectivo|$50.000', 'De ese dinero, en tu fondoEn un CDT hasta el 1 de enero de 2099|$200.000']);
    expect(document.querySelector('.ini-parte--fondo:not(.ini-parte--total)').dataset.action).toBe('inicio-fondo-acceso');
    expect(ver([nequi], fondo(20_000, { acceso: 'banco' }))[1]).toBe('De ese dinero, en tu fondoHay que ir al banco para sacarlo|$20.000');
    // El ojo tapa todos los montos.
    expect(ver([banco, efectivo], { ...fondo(200_000), config: { nivel: 'intermedio', ocultarSaldo: true } }).join()).not.toMatch(/\d/);
    Object.assign(S, { cuentas: [], ahorro: {}, config: {} });
    pantalla.mockRestore();
  });

  it('en el teléfono va en grande lo que puedes gastar, en los tres niveles, y debajo el total (ADR 314)', () => {
    vi.useFakeTimers({ now: new Date('2026-12-22T10:00:00') });
    const pantalla = vi.spyOn(window, 'matchMedia').mockReturnValue({ matches: true });
    document.body.innerHTML = '<p id="hero-saldo-label"></p><p id="saldo-total"></p><p id="saldo-libre" hidden></p><div id="saldo-partes" hidden></div>';
    const ver = (monto, o = {}) => {
      Object.assign(S, {
        cuentas: [{ id: 'c1', nombre: 'Nequi', tipo: 'Nequi', saldo: 1_000_000, activa: true }], ahorro: {},
        compromisos: [{ id: 'f1', tipo: 'fijo', descripcion: 'Arriendo', monto, frecuencia: 'Mensual', diaPago: 28, activo: true, fechaCreacion: '2026-12-01T15:00:00.000Z' }], ...o,
      });
      updSaldo();
      const total = document.querySelector('.ini-parte--total');
      return [document.getElementById('hero-saldo-label').textContent, document.getElementById('saldo-total').textContent, total?.querySelector('small')?.textContent ?? '', total?.querySelector('b')?.textContent ?? ''];
    };
    for (const nivel of ['principiante', 'intermedio', 'avanzado']) {
      S.config = { nivel };
      expect(ver(300_000)).toEqual(['Puedes gastar', '$700.000', 'Sin descontar tus pagos', '$1.000.000']);
      // La línea del computador no sale en el teléfono.
      expect(document.getElementById('saldo-libre').hidden).toBe(true);
    }
    const fondo = { ahorro: { fondoEmergencia: { activo: true, metaMeses: 3, montoActual: 200_000 }, aportes: [] } };
    expect(ver(300_000, fondo)).toEqual(['Puedes gastar', '$500.000', 'Incluye lo de tu fondo', '$1.000.000']);
    expect(ver(1_300_000, fondo)).toEqual(['Te faltan', '$500.000', 'Incluye lo de tu fondo', '$1.000.000']);
    expect(ver(1_300_000)).toEqual(['Te faltan', '$300.000', '', '$1.000.000']);
    // Si en grande va el total, la casilla no lo repite.
    expect(ver(1_000_000)).toEqual(['En total tienes', '$1.000.000', '', '']);
    expect(ver(300_000, { compromisos: [] })).toEqual(['En total tienes', '$1.000.000', '', '']);
    // Con el ojo puesto no queda ninguna cifra.
    S.config = { nivel: 'principiante', ocultarSaldo: true };
    expect(ver(300_000, fondo).join()).not.toMatch(/\d/);
    pantalla.mockRestore();
    vi.useRealTimers();
    Object.assign(S, { cuentas: [], compromisos: [], ahorro: {}, config: {} });
  });

  it('deudaPrimero dice lo mismo que la recomendación del motor', () => {
    const simulables = [
      { descripcion: 'Crédito', saldo: 6_000_000, tasaEA: 0.28, crece: false },
      { descripcion: 'Tarjeta', saldo: 1_450_000, tasaEA: 0.32, crece: false },
      { descripcion: 'Moto', saldo: 900_000, tasaEA: 0.2, crece: true },
    ];
    expect(deudaPrimero({ principal: { id: 'detener-crecimiento' }, simulables })).toEqual({ tipo: 'crece', nombres: ['Moto'] });
    expect(deudaPrimero({ principal: { id: 'avalancha' }, simulables })).toEqual({ tipo: 'cara', nombre: 'Tarjeta' });
    expect(deudaPrimero({ principal: { id: 'bolaNieve' }, simulables })).toEqual({ tipo: 'pequena', nombre: 'Moto' });
    expect(deudaPrimero({ principal: { id: 'completar-datos' }, simulables })).toBeNull();
    expect(deudaPrimero({ principal: { id: 'avalancha' }, simulables: simulables.slice(0, 1) })).toBeNull();
    expect(deudaPrimero(null)).toBeNull();
  });

  it('Deudas: Principiante ve qué deuda atender primero; los otros, no', () => {
    S.compromisos = DEUDAS;
    S.config = { nivel: 'principiante' };
    const html = htmlDeudaPrimero();
    expect(html).toContain('Abona primero a');
    expect(html).not.toContain('%');
    S.config = { nivel: 'intermedio' };
    expect(htmlDeudaPrimero()).toBe('');
  });

  it('Avanzado no ve "Finko revisó tus deudas": le queda la entrada al simulador', () => {
    S.compromisos = DEUDAS;
    S.config = { nivel: 'intermedio' };
    expect(htmlEntradaPlanSalida({ sugerencia: true })).toContain('Finko revisó tus deudas');
    S.config = { nivel: 'avanzado' };
    const html = htmlEntradaPlanSalida({ sugerencia: true });
    expect(html).not.toContain('Finko revisó tus deudas');
    expect(html).toContain('data-action="compromisos-ver-plan"');
  });

  it('Avanzado no recibe el aviso de revisar sus suscripciones; Intermedio sí', () => {
    const fijo = (id, descripcion) => ({ id, tipo: 'fijo', descripcion, monto: 30_000, frecuencia: 'Mensual', diaPago: 28, categoria: 'Streaming', activo: true, fechaCreacion: '2026-12-01' });
    const state = {
      compromisos: [fijo('s1', 'Netflix'), fijo('s2', 'Spotify'), fijo('s3', 'Disney')],
      gastos: [], presupuestos: [], apartados: [], personales: [], ingresos: [], cuentas: [], metas: [], inversiones: [],
      config: { nivel: 'intermedio' },
    };
    const deTipo = (lista) => lista.filter(a => a.tipo === 'suscripciones-varias');
    expect(deTipo(avisosDeHoy(state, '2026-12-21'))).toHaveLength(1);
    state.config = { nivel: 'avanzado' };
    expect(deTipo(avisosDeHoy(state, '2026-12-21'))).toHaveLength(0);
  });
});

// ── ADR 265: Impuestos y centavos no son de Principiante ──────────

import { centavosActivos } from '../../modules/infra/nivel.js';
import { f } from '../../modules/infra/utils.js';
import { miles } from '../../modules/infra/miles.js';

describe('ADR 265 - impuestos y centavos por nivel', () => {
  it('Impuestos se ve desde Intermedio', () => {
    expect(ve('impuestos', 'principiante')).toBe(false);
    expect(ve('impuestos', 'intermedio')).toBe(true);
    expect(ve('impuestos', 'avanzado')).toBe(true);
  });

  it('centavos: el interruptor encendido y un nivel que los ve', () => {
    expect(centavosActivos({ centavos: true, nivel: 'principiante' })).toBe(false);
    expect(centavosActivos({ centavos: true, nivel: 'intermedio' })).toBe(true);
    expect(centavosActivos({ centavos: true })).toBe(true);
    expect(centavosActivos({ centavos: false, nivel: 'avanzado' })).toBe(false);
  });

  it('en Principiante el dinero va redondeado aunque el interruptor esté encendido, y vuelve al subir', () => {
    const antes = { ...S.config };
    S.config = { ...antes, centavos: true, nivel: 'principiante' };
    expect(f(5000.6)).not.toContain(',60');
    expect(miles(5000.6)).toBe('5.001');
    S.config.nivel = 'avanzado';
    expect(f(5000.6)).toContain(',60');
    S.config = antes;
  });
});
