import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { initSinZoom, GESTOS_ZOOM } from '../../modules/ui/sin-zoom.js';

// ADR 249: la pantalla no se agranda con los dedos.

describe('initSinZoom()', () => {
  it.each(GESTOS_ZOOM)('cancela el gesto %s de Safari', (tipo) => {
    const raiz = new globalThis.EventTarget();
    initSinZoom(raiz);
    const e = new Event(tipo, { cancelable: true });
    raiz.dispatchEvent(e);
    expect(e.defaultPrevented).toBe(true);
  });

  it('no toca otros toques: desplazar y tocar siguen igual', () => {
    const raiz = new globalThis.EventTarget();
    initSinZoom(raiz);
    const e = new Event('touchmove', { cancelable: true });
    raiz.dispatchEvent(e);
    expect(e.defaultPrevented).toBe(false);
  });
});

describe('reset.css', () => {
  it('la página deja desplazar pero no pellizcar ni tocar dos veces para ampliar', () => {
    const css = readFileSync('styles/reset.css', 'utf8');
    const html = css.slice(css.indexOf('html {'), css.indexOf('}', css.indexOf('html {')));
    expect(html).toContain('touch-action: pan-x pan-y;');
  });
});
