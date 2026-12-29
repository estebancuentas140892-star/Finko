/**
 * volver.test.js - la altura al volver y el regreso del segundo plano.
 *
 * Cubre:
 * - initVolver() en el DOM: una sección nueva arranca arriba y queda sellada,
 *   y ninguna pinta una flecha de volver (ADR 385 D13).
 * - debeVolverAInicio() y el regreso del segundo plano (ADR 226 D2): tras 30
 *   minutos fuera abre Inicio; antes, o con una hoja abierta o un campo en
 *   edición, sigue donde estaba.
 */

import { describe, it, expect, beforeAll, beforeEach, vi } from 'vitest';
import { UMBRAL_INICIO_MS, debeVolverAInicio, initVolver } from '../../modules/ui/volver.js';

describe('initVolver() en el DOM', () => {
  beforeAll(() => {
    // Móvil: matchMedia de happy-dom no evalúa anchos; se fuerza el caso.
    vi.stubGlobal('matchMedia', (q) => ({
      matches: q.includes('max-width'), media: q,
      addEventListener() {}, removeEventListener() {},
    }));
    window.scrollTo = () => {};
    document.body.innerHTML = '';
    initVolver();
  });

  it('una sección nueva arranca arriba, queda sellada y no trae flecha', () => {
    document.body.innerHTML = `
      <section class="section" id="sec-gast"><a class="ver" href="#movimientos">Ver todo</a></section>
      <section class="section" id="sec-movimientos"></section>`;
    history.replaceState(null, '', '#gast');
    const salto = vi.spyOn(window, 'scrollTo');
    document.querySelector('.ver').dispatchEvent(new Event('click', { bubbles: true, cancelable: true }));
    history.replaceState(null, '', '#movimientos');
    window.dispatchEvent(new Event('hashchange'));
    expect(salto).toHaveBeenCalledWith({ top: 0, left: 0, behavior: 'instant' });
    expect(history.state.fkEntrada).toBeTruthy();
    expect(document.getElementById('sec-movimientos').innerHTML).toBe('');
    salto.mockRestore();
  });
});

describe('debeVolverAInicio() (ADR 226 D2)', () => {
  it('el umbral es de 30 minutos', () => {
    expect(UMBRAL_INICIO_MS).toBe(30 * 60 * 1000);
  });

  it('desde 30 minutos fuera vuelve a Inicio; antes no', () => {
    expect(debeVolverAInicio(UMBRAL_INICIO_MS, false, false)).toBe(true);
    expect(debeVolverAInicio(UMBRAL_INICIO_MS - 1, false, false)).toBe(false);
    expect(debeVolverAInicio(5 * 60 * 60 * 1000, false, false)).toBe(true);
  });

  it('con una hoja abierta o un campo en edición no se mueve', () => {
    expect(debeVolverAInicio(UMBRAL_INICIO_MS * 2, true, false)).toBe(false);
    expect(debeVolverAInicio(UMBRAL_INICIO_MS * 2, false, true)).toBe(false);
  });
});

describe('regreso del segundo plano en el DOM (ADR 226 D2)', () => {
  let visibilidad = 'visible';
  let ahora = 1_000_000;

  const pasarA = (estado, ms = 0) => {
    ahora += ms;
    visibilidad = estado;
    document.dispatchEvent(new Event('visibilitychange'));
  };

  beforeAll(() => {
    Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => visibilidad });
    vi.spyOn(Date, 'now').mockImplementation(() => ahora);
  });

  beforeEach(() => {
    document.body.innerHTML = `
      <section class="section" id="sec-gast"><input id="campo" /></section>
      <section class="section" id="sec-dash"></section>
      <div class="modal-overlay" id="hoja"></div>`;
    history.replaceState(null, '', '#gast');
    visibilidad = 'visible';
  });

  it('tras 30 minutos fuera abre Inicio', () => {
    pasarA('hidden');
    pasarA('visible', UMBRAL_INICIO_MS + 1000);
    expect(location.hash).toBe('#dash');
  });

  it('tras unos minutos sigue en la sección donde estaba', () => {
    pasarA('hidden');
    pasarA('visible', 5 * 60 * 1000);
    expect(location.hash).toBe('#gast');
  });

  it('con una hoja abierta no se mueve aunque pase el umbral', () => {
    document.getElementById('hoja').dataset.open = '';
    pasarA('hidden');
    pasarA('visible', UMBRAL_INICIO_MS * 2);
    expect(location.hash).toBe('#gast');
  });

  it('con un campo en edición no se mueve aunque pase el umbral', () => {
    document.getElementById('campo').focus();
    pasarA('hidden');
    pasarA('visible', UMBRAL_INICIO_MS * 2);
    expect(location.hash).toBe('#gast');
    document.getElementById('campo').blur();
  });

  it('ya en Inicio, lo lleva arriba', () => {
    history.replaceState(null, '', '#dash');
    const salto = vi.spyOn(window, 'scrollTo');
    pasarA('hidden');
    pasarA('visible', UMBRAL_INICIO_MS);
    expect(salto).toHaveBeenCalledWith({ top: 0, left: 0, behavior: 'instant' });
    salto.mockRestore();
  });

  it('en el perfil niño no hace nada', () => {
    document.body.classList.add('kid');
    pasarA('hidden');
    pasarA('visible', UMBRAL_INICIO_MS * 2);
    expect(location.hash).toBe('#gast');
    document.body.classList.remove('kid');
  });
});
