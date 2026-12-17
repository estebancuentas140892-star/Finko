/**
 * volver.test.js - el volver de móvil (ADR 098 D1 y D2).
 *
 * Cubre:
 * - clasificarLlegada(): una entrada sellada es un regreso; una nueva toma el
 *   origen solo si el toque es reciente, de otra sección y con nombre.
 * - htmlVolverContexto(): el nombre de la sección de origen, como lo dice la
 *   barra o el menú Más.
 * - initVolver() en el DOM: un toque en el contenido deja "‹ {origen}" en la
 *   sección de llegada y aparta el volver fijo; un toque en la navegación
 *   principal no deja nada; un volver fijo al mismo origen se reusa.
 * - debeVolverAInicio() y el regreso del segundo plano (ADR 226 D2): tras 30
 *   minutos fuera abre Inicio; antes, o con una hoja abierta o un campo en
 *   edición, sigue donde estaba.
 */

import { describe, it, expect, beforeAll, beforeEach, vi } from 'vitest';
import {
  NOMBRE_SECCION,
  RAIZ_NAVEGACION,
  UMBRAL_INICIO_MS,
  clasificarLlegada,
  debeVolverAInicio,
  htmlVolverContexto,
  initVolver,
} from '../../modules/ui/volver.js';

describe('clasificarLlegada()', () => {
  it('una entrada ya sellada es un regreso, venga de donde venga', () => {
    expect(clasificarLlegada({ fkEntrada: 'e1' }, { desde: 'gast', t: 0 }, 'movimientos', 10))
      .toEqual({ tipo: 'regreso' });
  });

  it('una entrada nueva tras un toque reciente en otra sección guarda el origen', () => {
    expect(clasificarLlegada(null, { desde: 'gast', t: 1000 }, 'movimientos', 1400))
      .toEqual({ tipo: 'nueva', origen: 'gast' });
  });

  it('un toque viejo no es la causa de la navegación', () => {
    expect(clasificarLlegada(null, { desde: 'gast', t: 0 }, 'movimientos', 5000))
      .toEqual({ tipo: 'nueva', origen: null });
  });

  it('sin toque, o con un toque en la misma sección, no hay origen', () => {
    expect(clasificarLlegada(null, null, 'gast', 10)).toEqual({ tipo: 'nueva', origen: null });
    expect(clasificarLlegada(null, { desde: 'gast', t: 0 }, 'gast', 10))
      .toEqual({ tipo: 'nueva', origen: null });
  });

  it('un origen sin nombre conocido no se ofrece', () => {
    expect(clasificarLlegada(null, { desde: 'inventado', t: 0 }, 'gast', 10))
      .toEqual({ tipo: 'nueva', origen: null });
  });
});

describe('htmlVolverContexto()', () => {
  it('nombra el origen y vuelve por acción, no por hash', () => {
    document.body.innerHTML = htmlVolverContexto('tesoreria');
    const a = document.querySelector('.section__volver--contexto');
    expect(a.textContent.trim()).toBe('Mis cuentas');
    expect(a.getAttribute('aria-label')).toBe('Volver a Mis cuentas');
    expect(a.dataset.action).toBe('volver-contexto');
    expect(a.getAttribute('href')).toBe('#tesoreria');
  });

  it('cada sección del router tiene nombre', () => {
    for (const hash of ['dash', 'gast', 'compromisos', 'presupuesto', 'movimientos', 'tesoreria',
      'ahorro', 'fondo', 'metas', 'apartados', 'inversion', 'agenda', 'analisis', 'personales',
      'config', 'aprende', 'progreso']) {
      expect(NOMBRE_SECCION[hash], hash).toBeTruthy();
    }
  });

  it('la navegación principal incluye la barra, el menú Más y las franjas de los bloques', () => {
    for (const sel of ['#sidebar', '#modal-mas', '.bloque-tabs']) {
      expect(RAIZ_NAVEGACION).toContain(sel);
    }
  });
});

describe('initVolver() en el DOM', () => {
  const llegarA = (hash) => {
    location.hash = `#${hash}`;
    window.dispatchEvent(new Event('hashchange'));
  };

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

  beforeEach(() => {
    document.body.innerHTML = `
      <nav id="sidebar"><a class="nav-item" href="#tesoreria">Mis cuentas</a></nav>
      <section class="section" id="sec-gast"><a class="ver" href="#movimientos">Ver todo</a></section>
      <section class="section" id="sec-movimientos">
        <a class="section__volver" href="#dash">Inicio</a>
      </section>
      <section class="section" id="sec-dash"><a class="ver-mov" href="#movimientos">Ver todo</a></section>
      <section class="section" id="sec-tesoreria"></section>`;
    history.replaceState(null, '', '#gast');
  });

  it('desde el contenido, la llegada dice de dónde vino y aparta el volver fijo', () => {
    document.querySelector('#sec-gast .ver').dispatchEvent(new Event('click', { bubbles: true, cancelable: true }));
    llegarA('movimientos');

    const ctx = document.querySelector('#sec-movimientos .section__volver--contexto');
    expect(ctx).not.toBeNull();
    expect(ctx.textContent.trim()).toBe('Gastos');
    expect(document.getElementById('sec-movimientos').classList.contains('tiene-volver-contexto')).toBe(true);
    expect(history.state.fkOrigen).toBe('gast');
  });

  it('desde la navegación principal no hay volver contextual', () => {
    document.querySelector('#sidebar a').dispatchEvent(new Event('click', { bubbles: true, cancelable: true }));
    llegarA('tesoreria');
    expect(document.querySelector('.section__volver--contexto')).toBeNull();
    expect(history.state.fkOrigen).toBeNull();
  });

  it('si la sección ya trae un volver al mismo origen, se reusa y vuelve atrás', () => {
    history.replaceState(null, '', '#dash');
    document.querySelector('#sec-dash .ver-mov').dispatchEvent(new Event('click', { bubbles: true, cancelable: true }));
    llegarA('movimientos');

    expect(document.querySelector('#sec-movimientos .section__volver--contexto')).toBeNull();
    const propio = document.querySelector('#sec-movimientos .section__volver');
    expect(propio.hasAttribute('data-volver-atras')).toBe(true);

    const atras = vi.spyOn(history, 'back').mockImplementation(() => {});
    const ev = new Event('click', { bubbles: true, cancelable: true });
    propio.dispatchEvent(ev);
    expect(atras).toHaveBeenCalledTimes(1);
    expect(ev.defaultPrevented).toBe(true);
    atras.mockRestore();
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
