/**
 * fondo-compromiso-inicio.test.js - el compromiso del fondo avisa en Inicio
 * (AHO.3, ADR 214).
 *
 * Cubre:
 * - avisoCompromisoFondo() y el tipo `fondo-compromiso` del motor: solo con
 *   el fondo activo, un compromiso y el período sin cumplir; desde
 *   DIAS_FONDO_COMPROMISO días antes del cierre; lo aportado en el período
 *   de la frecuencia de cobro descuenta (D1).
 * - "Atención hoy": el día del cierre, una fila con "Aportar" (D2).
 * - "Esta semana" en el teléfono y la tarjeta de escritorio (D2 y D3).
 */

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import {
  recolectarAvisos, avisosDeHoy, avisosQueInterrumpen, avisoCompromisoFondo,
  DIAS_FONDO_COMPROMISO, TIPOS_AVISO,
} from '../../modules/infra/avisos.js';
import {
  esDeHoy, gruposAtencionHoy, contenidoGrupo, filasDeGrupo, htmlAtencionHoy,
} from '../../modules/ui/atencion-hoy.js';
import { renderPanelPrioridades, renderPanelVencidos, cuandoSemana } from '../../modules/dominio/compromisos/views/dashboard.js';
import { S } from '../../modules/core/state.js';

const quincenal = [{ id: 'i1', descripcion: 'Sueldo', monto: 1_600_000, frecuencia: 'Quincenal', diaPago: 15, activo: true }];
const mensual = [{ id: 'i1', descripcion: 'Sueldo', monto: 3_200_000, frecuencia: 'Mensual', diaPago: 30, activo: true }];

const ahorro = (o = {}) => ({
  fondoEmergencia: { activo: true, metaMeses: 3, montoActual: 900_000 },
  compromisoMensual: 150_000,
  aportes: [],
  ...o,
});

describe('aviso fondo-compromiso (motor, ADR 214 D1)', () => {
  const aviso = (hoyISO, a = ahorro(), ingresos = quincenal) => avisoCompromisoFondo({ ahorro: a, ingresos, hoyISO });

  it('es un tipo del motor', () => {
    expect(TIPOS_AVISO).toContain('fondo-compromiso');
  });

  it('cinco días antes del cierre de la quincena avisa lo que falta', () => {
    expect(aviso('2026-12-10')).toMatchObject({
      id: 'fondo-compromiso:fondo', tipo: 'fondo-compromiso', severidad: 'media',
      monto: 150_000, dias: 5, sentido: 'restante', seccion: 'fondo',
      extra: { frecuencia: 'Quincenal', objetivo: 150_000, aportado: 0 },
    });
  });

  it(`avisa desde ${DIAS_FONDO_COMPROMISO} días antes del cierre; el último día es 0`, () => {
    // Mensual: diciembre cierra el 31.
    expect(aviso('2026-12-23', ahorro(), mensual)).toBeNull();
    expect(aviso('2026-12-24', ahorro(), mensual)?.dias).toBe(DIAS_FONDO_COMPROMISO);
    expect(aviso('2026-12-31', ahorro(), mensual)?.dias).toBe(0);
    // Quincenal: la primera quincena cierra el 15.
    expect(aviso('2026-12-07')).toBeNull();
    expect(aviso('2026-12-15')?.dias).toBe(0);
  });

  it('lo aportado en el período descuenta; lo de antes no cuenta', () => {
    const a = ahorro({ aportes: [
      { id: 'a1', monto: 100_000, fecha: '2026-11-28' },
      { id: 'a2', monto: 60_000, fecha: '2026-12-02' },
    ] });
    expect(aviso('2026-12-10', a)).toMatchObject({ monto: 90_000, extra: { aportado: 60_000 } });
  });

  it('con el compromiso cumplido, sin compromiso o sin fondo, no avisa', () => {
    expect(aviso('2026-12-10', ahorro({ aportes: [{ id: 'a', monto: 150_000, fecha: '2026-12-03' }] }))).toBeNull();
    expect(aviso('2026-12-10', ahorro({ compromisoMensual: 0 }))).toBeNull();
    expect(aviso('2026-12-10', ahorro({ fondoEmergencia: { activo: false } }))).toBeNull();
    expect(avisoCompromisoFondo({ ingresos: quincenal, hoyISO: '2026-12-10' })).toBeNull();
    expect(aviso('hoy')).toBeNull();
  });

  it('nunca despierta el teléfono', () => {
    const avisos = recolectarAvisos({ ahorro: ahorro(), ingresos: quincenal, hoyISO: '2026-12-15' });
    expect(avisos.map(a => a.tipo)).toContain('fondo-compromiso');
    expect(avisosQueInterrumpen(avisos)).toHaveLength(0);
  });

  it('avisosDeHoy lo recoge desde S.ahorro', () => {
    const state = { ahorro: ahorro(), ingresos: quincenal, config: {} };
    expect(avisosDeHoy(state, '2026-12-10').map(a => a.tipo)).toContain('fondo-compromiso');
  });
});

describe('Atención hoy: el compromiso del fondo (ADR 214 D2)', () => {
  const delMotor = (hoyISO) => recolectarAvisos({ ahorro: ahorro(), ingresos: quincenal, hoyISO });

  it('solo el día del cierre es de hoy', () => {
    const [antes] = delMotor('2026-12-12').filter(a => a.tipo === 'fondo-compromiso');
    const [cierre] = delMotor('2026-12-15').filter(a => a.tipo === 'fondo-compromiso');
    expect(esDeHoy(antes)).toBe(false);
    expect(esDeHoy(cierre)).toBe(true);
    expect(gruposAtencionHoy(delMotor('2026-12-12')).map(g => g.seccion)).not.toContain('fondo');
    expect(gruposAtencionHoy(delMotor('2026-12-15')).map(g => g.seccion)).toContain('fondo');
  });

  it('dice el compromiso, lo que falta y "Aportar" abre el aporte al fondo', () => {
    const g = gruposAtencionHoy(delMotor('2026-12-15')).find(x => x.seccion === 'fondo');
    const c = contenidoGrupo(g);
    expect(c.titulo).toBe('Tu compromiso de esta quincena cierra hoy');
    expect(c.detalle).toBe('Te faltan $150.000');
    expect(c.cta).toMatchObject({ texto: 'Aportar', accion: 'ahorro-nuevo-aporte', mueve: true });

    const [fila] = filasDeGrupo(g);
    expect(fila).toMatchObject({ nombre: 'Tu compromiso de esta quincena', estado: { clave: 'info', texto: 'Cierra hoy' }, valor: '$150.000' });
  });

  it('la fila de Inicio lleva la teja de Ahorro y el botón de la acción', () => {
    document.body.innerHTML = `<div>${htmlAtencionHoy(gruposAtencionHoy(delMotor('2026-12-15')))}</div>`;
    const fila = document.querySelector('.atencion-hoy__fila[data-seccion="fondo"]');
    expect(fila).not.toBeNull();
    expect(fila.querySelector('[data-action="ahorro-nuevo-aporte"]')).not.toBeNull();
    expect(fila.querySelector('.cat-teja').getAttribute('data-dom')).toBe('ahorro');
  });
});

describe('Esta semana y la tarjeta de escritorio (ADR 214 D2 y D3)', () => {
  const _matchMediaReal = window.matchMedia;
  const guardado = {};

  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    // Lunes 28 de diciembre: el compromiso mensual cierra el 31, en 3 días.
    vi.setSystemTime(new Date(2026, 11, 28, 10));
    for (const k of ['compromisos', 'personales', 'apartados', 'ingresos', 'ahorro', 'gastos']) guardado[k] = S[k];
    S.compromisos = [];
    S.personales = [];
    S.apartados = [];
    S.gastos = [];
    S.ingresos = [];
    S.ahorro = ahorro();
  });

  afterEach(() => {
    vi.useRealTimers();
    window.matchMedia = _matchMediaReal;
    for (const k of Object.keys(guardado)) S[k] = guardado[k];
  });

  it('en el teléfono, el día del cierre, sin signo: no le mueve dinero a nadie', () => {
    window.matchMedia = () => ({ matches: false });
    document.body.innerHTML = '<div id="panel-prioridades"></div>';
    renderPanelPrioridades();
    const fila = document.querySelector('.esta-semana__fila');
    expect(fila.querySelector('.esta-semana__nombre').textContent).toBe('Compromiso del fondo');
    expect(fila.querySelector('.esta-semana__cuando b').textContent).toBe('31');
    expect(fila.querySelector('.esta-semana__monto').textContent.trim()).toBe('$150.000');
    expect(fila.querySelector('.esta-semana__lector').textContent).toContain('Fondo de emergencia');
    // No suma a "Sale": es dinero tuyo que va a tu fondo.
    expect(document.querySelector('.esta-semana__par--sin')).not.toBeNull();
  });

  it('el día del cierre no sale en Esta semana: vive en Atención hoy', () => {
    vi.setSystemTime(new Date(2026, 11, 31, 10));
    window.matchMedia = () => ({ matches: false });
    document.body.innerHTML = '<div id="panel-prioridades"></div>';
    renderPanelPrioridades();
    expect(document.body.textContent).not.toContain('Compromiso del fondo');
  });

  it('en escritorio va entre lo próximo, con la teja de Ahorro, y el día del cierre dice "hoy"', () => {
    window.matchMedia = () => ({ matches: true });
    document.body.innerHTML = '<div id="panel-vencidos"></div>';
    renderPanelVencidos();
    expect(document.body.textContent).toContain('Compromiso del fondo');
    expect(document.querySelector('.prioridades-card__logo .cat-teja').getAttribute('data-dom')).toBe('ahorro');

    vi.setSystemTime(new Date(2026, 11, 31, 10));
    renderPanelVencidos();
    expect(document.body.textContent).toContain('· hoy');
  });

  it('cuandoSemana(0) dice "hoy"', () => {
    expect(cuandoSemana(0, new Date(2026, 11, 31))).toBe('Jue 31 · hoy');
  });
});
