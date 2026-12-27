/**
 * hojas.test.js - toda hoja se cierra de tres formas (ADR 118).
 *
 * - `arrastreCierra`: cuánto hay que bajar la hoja (o qué tan rápido) para
 *   que se cierre.
 * - El atrás del sistema: un `CloseWatcher` por hoja abierta en el teléfono,
 *   que al dispararse cierra como Escape y se suelta cuando la hoja se cierra
 *   por otro camino. happy-dom no trae `CloseWatcher`: se falsea.
 * - Escape cierra la hoja de arriba y el fondo sigue inerte si queda otra.
 */

import { describe, it, expect, beforeAll, beforeEach, afterEach } from 'vitest';
import { arrastreCierra, cerrarComoEscape, initHojas, UMBRAL_CIERRE_PX } from '../../modules/ui/hojas.js';
import { initAcciones } from '../../modules/ui/actions.js';
import { abrirModal, cerrarModal } from '../../modules/ui/modales.js';

describe('arrastreCierra()', () => {
  it('cierra al bajar el umbral, o un cuarto de la hoja si es más baja', () => {
    expect(arrastreCierra(UMBRAL_CIERRE_PX, 1000, 800)).toBe(true);
    expect(arrastreCierra(UMBRAL_CIERRE_PX - 1, 1000, 800)).toBe(false);
    // Hoja de 300px: con 75 basta.
    expect(arrastreCierra(75, 1000, 300)).toBe(true);
    expect(arrastreCierra(74, 1000, 300)).toBe(false);
  });

  it('un arrastre corto pero rápido también cierra; uno lento no', () => {
    expect(arrastreCierra(60, 80, 800)).toBe(true);
    expect(arrastreCierra(60, 400, 800)).toBe(false);
    // Muy corto no cuenta aunque sea rápido: es un toque que tembló.
    expect(arrastreCierra(30, 10, 800)).toBe(false);
  });

  it('hacia arriba o sin moverse no cierra', () => {
    expect(arrastreCierra(0, 100, 800)).toBe(false);
    expect(arrastreCierra(-200, 100, 800)).toBe(false);
  });
});

describe('el atrás del sistema y Escape (ADR 118)', () => {
  const matchMediaReal = window.matchMedia;
  /** Vigías creados, para dispararlos como lo haría el atrás de Android. */
  let vigias = [];
  class VigiaFalso {
    constructor() { this.destruido = false; this.onclose = null; vigias.push(this); }
    destroy() { this.destruido = true; }
    disparar() { if (!this.destruido) this.onclose?.(); }
  }

  beforeAll(() => {
    initAcciones();
    initHojas();
  });

  beforeEach(() => {
    vigias = [];
    window.CloseWatcher = VigiaFalso;
    window.matchMedia = () => ({ matches: true, addEventListener() {} }); // teléfono
    document.body.innerHTML = `
      <div class="app-shell"><button id="abridor">Abrir</button></div>
      <div class="modal-overlay" id="hoja-a" aria-hidden="true">
        <div class="modal"><button class="modal__close" data-action="modal-close">x</button></div>
      </div>
      <div class="modal-overlay" id="hoja-b" aria-hidden="true">
        <div class="modal"><button class="modal__close" data-action="modal-close">x</button></div>
      </div>
      <div class="modal-overlay" id="gate" data-bloqueante aria-hidden="true">
        <div class="modal"><button>Aceptar</button></div>
      </div>`;
  });

  afterEach(() => {
    for (const o of document.querySelectorAll('.modal-overlay[data-open]')) cerrarModal(o);
    delete window.CloseWatcher;
    window.matchMedia = matchMediaReal;
  });

  const hoja = (id) => document.getElementById(id);
  const tick = () => Promise.resolve();

  it('abrir una hoja en el teléfono crea su vigía; el atrás la cierra y el foco vuelve', async () => {
    document.getElementById('abridor').focus();
    abrirModal(hoja('hoja-a'));
    expect(vigias).toHaveLength(1);
    vigias[0].disparar();
    expect('open' in hoja('hoja-a').dataset).toBe(false);
    expect(document.activeElement.id).toBe('abridor');
    await tick();
    expect(vigias[0].destruido).toBe(true);
  });

  it('cerrada por la ✕, su vigía se suelta: el atrás siguiente ya no la toca', async () => {
    abrirModal(hoja('hoja-a'));
    cerrarModal(hoja('hoja-a'));
    await tick();
    expect(vigias[0].destruido).toBe(true);
  });

  it('con una hoja sobre otra, el atrás cierra la de arriba y deja la de abajo', async () => {
    abrirModal(hoja('hoja-a'));
    abrirModal(hoja('hoja-b'));
    expect(vigias).toHaveLength(2);
    vigias[1].disparar();
    expect('open' in hoja('hoja-b').dataset).toBe(false);
    expect('open' in hoja('hoja-a').dataset).toBe(true);
    await tick();
    expect(vigias[0].destruido).toBe(false);
  });

  it('deslizar hacia abajo la cierra, con los dos nombres que da el navegador a "pegada abajo"; centrada, no', () => {
    const dedo = (tipo, y) => hoja('hoja-a').querySelector('.modal').dispatchEvent(
      Object.assign(new Event(tipo, { bubbles: true, cancelable: true }), { touches: tipo === 'touchend' ? [] : [{ clientX: 100, clientY: y }] }));
    const estiloReal = window.getComputedStyle;
    const deslizada = (alineada) => {
      window.getComputedStyle = () => ({ alignItems: alineada });
      abrirModal(hoja('hoja-a'));
      dedo('touchstart', 100);
      dedo('touchmove', 200);
      dedo('touchmove', 320);
      dedo('touchend');
      const cerrada = !('open' in hoja('hoja-a').dataset);
      cerrarModal(hoja('hoja-a'));
      return cerrada;
    };
    try {
      expect(deslizada('flex-end')).toBe(true);
      expect(deslizada('flow-end')).toBe(true); // Chrome 159
      expect(deslizada('center')).toBe(false);
    } finally {
      window.getComputedStyle = estiloReal;
    }
  });

  it('Escape cierra la de arriba, y el fondo sigue inerte mientras quede otra', async () => {
    abrirModal(hoja('hoja-a'));
    abrirModal(hoja('hoja-b'));
    await new Promise((ok) => requestAnimationFrame(() => setTimeout(ok, 0)));
    cerrarComoEscape(hoja('hoja-b').querySelector('.modal'));
    expect('open' in hoja('hoja-b').dataset).toBe(false);
    expect('open' in hoja('hoja-a').dataset).toBe(true);
    expect(document.querySelector('.app-shell').hasAttribute('inert')).toBe(true);
  });

  it('una hoja bloqueante no tiene vigía: el atrás no la salta', () => {
    abrirModal(hoja('gate'));
    expect(vigias).toHaveLength(0);
  });

  it('una bloqueante con `data-atras` sí lo tiene, sin cerrarse: su módulo devuelve un paso (ADR 346 D5)', () => {
    hoja('gate').dataset.atras = '';
    const teclas = [];
    const anotar = (e) => teclas.push(e.key);
    document.addEventListener('keydown', anotar);
    abrirModal(hoja('gate'));
    expect(vigias).toHaveLength(1);
    vigias[0].disparar();
    document.removeEventListener('keydown', anotar);
    expect(teclas).toEqual(['Escape']);
    expect('open' in hoja('gate').dataset).toBe(true);
  });

  it('en escritorio no hay vigías', () => {
    window.matchMedia = () => ({ matches: false, addEventListener() {} });
    abrirModal(hoja('hoja-a'));
    expect(vigias).toHaveLength(0);
  });

  it('sin la API (iOS) no pasa nada', () => {
    delete window.CloseWatcher;
    expect(() => abrirModal(hoja('hoja-a'))).not.toThrow();
  });

  // FORM.2a (ADR 142 D8): cerrar con cambios pregunta.

  /** La hoja de confirmar que abre `confirmar()`: la última del documento. */
  const preguntaAbierta = () => [...document.querySelectorAll('.modal-overlay[data-open]')]
    .find(o => o.querySelector('.modal--confirm'));
  const elegir = (rol) => preguntaAbierta().querySelector(`[data-role="${rol}"]`).click();

  it('con cambios, la ✕ pregunta; "Seguir editando" la deja abierta con lo escrito', async () => {
    abrirModal(hoja('hoja-a'));
    hoja('hoja-a').dataset.cambios = '';
    hoja('hoja-a').querySelector('[data-action="modal-close"]').click();
    expect(preguntaAbierta()?.textContent).toContain('¿Salir sin guardar?');
    elegir('cancelar');
    await tick();
    expect('open' in hoja('hoja-a').dataset).toBe(true);
    expect('cambios' in hoja('hoja-a').dataset).toBe(true);
  });

  it('"Salir sin guardar" la cierra; al volver a abrirla ya no tiene cambios', async () => {
    abrirModal(hoja('hoja-a'));
    hoja('hoja-a').dataset.cambios = '';
    cerrarComoEscape(hoja('hoja-a').querySelector('.modal'));
    elegir('confirmar');
    await tick();
    expect('open' in hoja('hoja-a').dataset).toBe(false);
    abrirModal(hoja('hoja-a'));
    expect('cambios' in hoja('hoja-a').dataset).toBe(false);
  });

  it('el atrás con cambios pregunta y, si sigue editando, el atrás siguiente vuelve a servir', async () => {
    abrirModal(hoja('hoja-a'));
    hoja('hoja-a').dataset.cambios = '';
    vigias[0].disparar();
    expect('open' in hoja('hoja-a').dataset).toBe(true);
    elegir('cancelar');
    await tick();
    const vivos = vigias.filter(v => !v.destruido);
    expect(vivos).toHaveLength(1);
    vivos[0].disparar();
    expect(preguntaAbierta()).toBeTruthy();
    elegir('confirmar');
    await tick();
    expect('open' in hoja('hoja-a').dataset).toBe(false);
  });

  it('sin cambios, o en escritorio, cierra sin preguntar', () => {
    abrirModal(hoja('hoja-a'));
    hoja('hoja-a').querySelector('[data-action="modal-close"]').click();
    expect('open' in hoja('hoja-a').dataset).toBe(false);
    window.matchMedia = () => ({ matches: false, addEventListener() {} });
    abrirModal(hoja('hoja-b'));
    hoja('hoja-b').dataset.cambios = '';
    hoja('hoja-b').querySelector('[data-action="modal-close"]').click();
    expect('open' in hoja('hoja-b').dataset).toBe(false);
    expect(preguntaAbierta()).toBeUndefined();
  });

  it('lo que el dominio llena al abrir no cuenta como cambio: solo lo que hace la persona', () => {
    hoja('hoja-a').querySelector('.modal').insertAdjacentHTML('beforeend', '<form><input name="monto" /></form>');
    abrirModal(hoja('hoja-a'));
    hoja('hoja-a').querySelector('[name="monto"]').dispatchEvent(new Event('input', { bubbles: true }));
    expect('cambios' in hoja('hoja-a').dataset).toBe(false);
  });
});
