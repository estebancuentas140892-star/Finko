/**
 * ETP.1 (ADR 236): la ficha del fijo ("Pausar o terminar") y el grupo
 * "En pausa" de Por pagar.
 */
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { S, createInitialState } from '../../modules/core/state.js';
import { htmlDetalleCompromiso } from '../../modules/dominio/compromisos/views/detalle.js';
import { faltaPorPagarDelMes, renderListaCompromisos, textoEtapaFijo } from '../../modules/dominio/compromisos/views/lista.js';
import { irAMesActualBloque } from '../../modules/infra/mes-bloque.js';

const transporte = (extra = {}) => ({ id: 'bus', descripcion: 'Transporte escolar', tipo: 'fijo', monto: 300_000, frecuencia: 'Mensual', diaPago: 25, activo: true, fechaCreacion: '2026-07-01T12:00:00', ...extra });

describe('la ficha y la lista con etapas', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(2026, 6, 15, 12));
    Object.assign(S, createInitialState());
    S.cuentas = [];
    S.gastos = [];
    irAMesActualBloque();
  });
  afterEach(() => { vi.useRealTimers(); });

  it('activo: Pausar y Ya no lo pago a la vista, sin fechas, y saltar el próximo pago (PAU.1)', () => {
    S.compromisos = [transporte()];
    document.body.innerHTML = htmlDetalleCompromiso(S.compromisos[0], { prefijoMes: '2026-07', monto: 300_000 });
    expect(document.querySelector('.ficha-fijo__etapas-t').textContent).toBe('¿Lo dejas de pagar un tiempo?');
    expect(document.querySelector('.ficha-fijo__etapas-estado').textContent).toBe('Al pausarlo no vence, no sale en Inicio y no suma en tus gastos del mes.');
    expect([...document.querySelectorAll('.ficha-fijo__etapas-dos [data-action]')].map(b => [b.dataset.action, b.textContent])).toEqual([['fijo-pausar-ya', 'Pausar'], ['fijo-terminar', 'Ya no lo pago']]);
    // Las fechas quedan plegadas.
    expect(document.querySelector('[data-action="fijo-etapas-mas"]').textContent).toBe('Programar con fechas');
    expect(document.querySelector('#ficha-fijo-etapas-mas').hidden).toBe(true);
    const saltar = document.querySelector('[data-action="fijo-saltar"]');
    expect(saltar.dataset.fecha).toBe('2026-07-25');
    expect(saltar.textContent).toContain('25 de jul');
    expect(document.querySelector('[data-action="fijo-pausar"]')).not.toBeNull();
    expect(document.querySelector('[data-action="fijo-fin"]')).not.toBeNull();
  });

  it('en pausa: dice hasta cuándo, ofrece Reanudar con el próximo pago y no pide registrar el pago', () => {
    S.compromisos = [transporte({ pausas: [{ desde: '2026-07-01', hasta: '2026-07-31' }] })];
    document.body.innerHTML = htmlDetalleCompromiso(S.compromisos[0], { prefijoMes: '2026-07', monto: 0 });
    expect(document.querySelector('.ficha-fijo__etapas-estado').textContent).toBe('En pausa hasta el 31 de jul. No vence, no sale en Inicio y no suma en tus gastos del mes.');
    expect(document.querySelector('[data-action="fijo-reactivar"]').textContent).toBe('Reanudar');
    expect(document.querySelector('.ficha-fijo__etapas').textContent).toContain('Si lo reanudas hoy, el próximo pago es el 25 de jul.');
    expect(document.querySelector('.ficha-fijo__registrar')).toBeNull();
  });

  it('una pausa programada se lista con Quitar', () => {
    S.compromisos = [transporte({ pausas: [{ desde: '2026-12-01', hasta: '2027-01-31' }] })];
    document.body.innerHTML = htmlDetalleCompromiso(S.compromisos[0], { prefijoMes: '2026-07', monto: 0 });
    const quitar = document.querySelector('[data-action="fijo-quitar-pausa"]');
    expect(quitar.dataset.desde).toBe('2026-12-01');
    expect(document.querySelector('.ficha-fijo__pausa').textContent).toContain('Del 1 de dic al 31 de ene de 2027');
  });

  it('terminado: lo dice y ofrece volver a pagarlo', () => {
    S.compromisos = [transporte({ fechaFin: '2026-06-30' })];
    expect(textoEtapaFijo(S.compromisos[0])).toBe('Terminó el 30 de jun');
    document.body.innerHTML = htmlDetalleCompromiso(S.compromisos[0], { prefijoMes: '2026-07', monto: 0 });
    expect(document.querySelector('[data-action="fijo-quitar-fin"]').textContent).toBe('Volver a pagarlo');
  });

  it('Por pagar: el fijo en pausa va en "En pausa" y no suma a lo que falta', () => {
    S.compromisos = [transporte({ pausas: [{ desde: '2026-07-01', hasta: null }] }), transporte({ id: 'luz', descripcion: 'Luz', monto: 100_000 })];
    expect(faltaPorPagarDelMes().total).toBe(100_000);
    document.body.innerHTML = '<div id="lista-compromisos"></div>';
    const original = window.matchMedia;
    window.matchMedia = (q) => ({ matches: q.includes('max-width'), media: q, addEventListener() {}, removeEventListener() {} });
    try {
      renderListaCompromisos();
    } finally {
      window.matchMedia = original;
    }
    const grupo = document.querySelector('[aria-labelledby="porpagar-pausa"]');
    expect(grupo?.textContent).toContain('Transporte escolar');
    expect(grupo.textContent).toContain('En pausa hasta que lo reanudes');
    expect(grupo.querySelector('[data-action="agenda-marcar-pagado-fijo"]')).toBeNull();
    // PAU.1 (ADR 252 D4): se reanuda desde la fila.
    expect(grupo.querySelector('[data-action="fijo-reactivar"][data-id="bus"]').textContent).toBe('Reanudar');
  });

  it('escritorio: la tarjeta del fijo en pausa lo dice y no ofrece marcarlo', () => {
    S.compromisos = [transporte({ fechaFin: '2026-06-30' })];
    document.body.innerHTML = '<div id="lista-compromisos"></div>';
    renderListaCompromisos();
    const card = document.querySelector('.deuda-card[data-id="bus"]');
    expect(card.textContent).toContain('Terminó el 30 de jun');
    expect(card.querySelector('[data-action="agenda-marcar-pagado-fijo"]')).toBeNull();
  });
});
