/**
 * compartir-finko.test.js - "Comparte Finko" (Etapa 1, ADR 226 D4).
 *
 * Cubre:
 * - enlaceFinko(): la raíz del origen, con una sola barra.
 * - htmlCompartirFinko(): solo el botón "Compartir" (ADR 265); dónde
 *   compartir lo elige la persona; nada de datos de la persona.
 * - compartirFinko(): usa la hoja del sistema; si la persona la cierra no
 *   pasa nada; si falla o no existe, copia el enlace.
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import {
  TEXTO_COMPARTIR,
  enlaceFinko,
  puedeCompartir,
  htmlCompartirFinko,
  compartirFinko,
} from '../../modules/ui/compartir-finko.js';

const div = (html) => { const d = document.createElement('div'); d.innerHTML = html; return d; };

describe('enlaceFinko()', () => {
  it('la raíz del origen, con una sola barra', () => {
    expect(enlaceFinko('https://finko-brown.vercel.app')).toBe('https://finko-brown.vercel.app/');
    expect(enlaceFinko('https://finko.co/')).toBe('https://finko.co/');
  });
});

describe('puedeCompartir()', () => {
  it('solo si el navegador tiene navigator.share', () => {
    expect(puedeCompartir({ share: () => {} })).toBe(true);
    expect(puedeCompartir({})).toBe(false);
    expect(puedeCompartir(undefined)).toBe(false);
  });
});

describe('htmlCompartirFinko()', () => {
  it('es un bloque de Ajustes con su título, para que en móvil sea una fila', () => {
    const d = div(htmlCompartirFinko());
    expect(d.querySelector('section.config-section h2#config-compartir-title').textContent).toBe('Comparte Finko');
  });

  it('solo el botón "Compartir": sin lista de destinos ni "Copiar enlace" (ADR 265)', () => {
    const d = div(htmlCompartirFinko());
    expect(d.querySelector('[data-action="compartir-finko"]').textContent.trim()).toBe('Compartir');
    expect(d.querySelectorAll('button, a')).toHaveLength(1);
    expect(d.querySelector('[data-action="copiar-enlace-finko"]')).toBeNull();
  });

  it('Tino acompaña el bloque y la frase dice que no se comparten tus datos', () => {
    const d = div(htmlCompartirFinko());
    expect(d.querySelector('.tino-sol[data-pose="compartir"]')).not.toBeNull();
    expect(d.textContent).toContain('nada de tus datos');
  });

  it('el texto que se comparte no lleva datos de la persona', () => {
    expect(TEXTO_COMPARTIR).not.toMatch(/\$|\d/);
  });
});

describe('compartirFinko()', () => {
  let original;
  beforeEach(() => { original = navigator.share; });
  afterEach(() => {
    if (original === undefined) delete navigator.share;
    else navigator.share = original;
    vi.restoreAllMocks();
  });

  it('abre la hoja del sistema con el título, la frase y el enlace', async () => {
    const share = vi.fn().mockResolvedValue(undefined);
    navigator.share = share;
    await compartirFinko();
    expect(share).toHaveBeenCalledWith({ title: 'Finko', text: TEXTO_COMPARTIR, url: enlaceFinko(location.origin) });
  });

  it('si la persona cierra la hoja, no copia nada', async () => {
    navigator.share = vi.fn().mockRejectedValue(Object.assign(new Error('x'), { name: 'AbortError' }));
    const copiar = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: copiar } });
    await compartirFinko();
    expect(copiar).not.toHaveBeenCalled();
  });

  it('si la hoja falla, copia el enlace', async () => {
    navigator.share = vi.fn().mockRejectedValue(new Error('no'));
    const copiar = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: copiar } });
    await compartirFinko();
    expect(copiar).toHaveBeenCalledWith(enlaceFinko(location.origin));
  });

  it('sin hoja del sistema, copia el enlace', async () => {
    delete navigator.share;
    navigator.share = undefined;
    const copiar = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: copiar } });
    await compartirFinko();
    expect(copiar).toHaveBeenCalledWith(enlaceFinko(location.origin));
  });
});
