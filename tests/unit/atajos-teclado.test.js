import { describe, it, expect, beforeEach, vi } from 'vitest';
import { S } from '../../modules/core/state.js';
import { initAcciones, registrarAccion } from '../../modules/ui/actions.js';

describe('atajos de teclado de escritorio (INT.1h)', () => {
  beforeEach(() => {
    document.body.innerHTML = `
      <div class="modal-overlay" id="modal-atajos" aria-hidden="true"></div>
    `;
    S.config = { atajosTeclado: true };
    initAcciones();
  });

  function disparar(key, target = document.body) {
    const e = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true });
    Object.defineProperty(e, 'target', { value: target, enumerable: true });
    document.dispatchEvent(e);
  }

  it('N dispara la accion registrar-abrir-hoja', () => {
    const abrir = vi.fn();
    registrarAccion('registrar-abrir-hoja', abrir);
    disparar('n');
    expect(abrir).toHaveBeenCalledOnce();
  });

  it('? abre el modal de atajos', () => {
    disparar('?');
    const overlay = document.getElementById('modal-atajos');
    expect(overlay.hasAttribute('data-open')).toBe(true);
  });

  it('G solo no navega: arma el prefijo y espera la letra', () => {
    const navegar = vi.fn();
    registrarAccion('registrar-abrir-hoja', navegar);
    disparar('g');
    disparar('x');
    expect(navegar).not.toHaveBeenCalled();
  });

  it('con S.config.atajosTeclado en false, N no dispara nada', () => {
    S.config.atajosTeclado = false;
    const abrir = vi.fn();
    registrarAccion('registrar-abrir-hoja', abrir);
    disparar('n');
    expect(abrir).not.toHaveBeenCalled();
  });

  it('con S.config.atajosTeclado en false, ? sigue abriendo la lista con el interruptor apagado (ADR 265)', () => {
    document.getElementById('modal-atajos').innerHTML = '<input id="toggle-atajos" type="checkbox" data-action="toggle-atajos" checked />';
    S.config.atajosTeclado = false;
    disparar('?');
    const overlay = document.getElementById('modal-atajos');
    expect(overlay.hasAttribute('data-open')).toBe(true);
    expect(document.getElementById('toggle-atajos').checked).toBe(false);
  });

  it('el interruptor de la lista enciende y apaga los atajos (ADR 265)', async () => {
    document.body.insertAdjacentHTML('beforeend', '<input id="toggle-atajos" type="checkbox" data-action="toggle-atajos" />');
    const interruptor = document.getElementById('toggle-atajos');
    interruptor.click();
    expect(S.config.atajosTeclado).toBe(true);
    await new Promise(r => setTimeout(r, 0));
    expect(interruptor.checked).toBe(true);
    interruptor.click();
    expect(S.config.atajosTeclado).toBe(false);
  });

  it('escribiendo en un input, N no dispara la accion (no choca con escritura)', () => {
    const input = document.createElement('input');
    document.body.appendChild(input);
    const abrir = vi.fn();
    registrarAccion('registrar-abrir-hoja', abrir);
    disparar('n', input);
    expect(abrir).not.toHaveBeenCalled();
  });

  it('con un modal abierto, N no dispara la accion (foco atrapado)', () => {
    const otro = document.createElement('div');
    otro.className = 'modal-overlay';
    otro.setAttribute('data-open', '');
    document.body.appendChild(otro);
    const abrir = vi.fn();
    registrarAccion('registrar-abrir-hoja', abrir);
    disparar('n');
    expect(abrir).not.toHaveBeenCalled();
  });

  // ADR 112 D4: sin mouse ni trackpad no hay atajos (y su interruptor de
  // Ajustes se esconde con la misma condición).
  it('sin un puntero fino, N no dispara nada', () => {
    const original = window.matchMedia;
    window.matchMedia = (q) => ({ matches: false, media: q, addEventListener() {}, removeEventListener() {} });
    const abrir = vi.fn();
    registrarAccion('registrar-abrir-hoja', abrir);
    disparar('n');
    window.matchMedia = original;
    expect(abrir).not.toHaveBeenCalled();
  });

  it('Escape sigue cerrando el modal abierto sin data-bloqueante', () => {
    const overlay = document.createElement('div');
    overlay.className = 'modal-overlay';
    overlay.setAttribute('data-open', '');
    document.body.appendChild(overlay);
    disparar('Escape');
    expect(overlay.hasAttribute('data-open')).toBe(false);
  });
});
