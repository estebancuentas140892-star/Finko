/**
 * compartir-finko.test.js - "Comparte Finko" (Etapa 1, ADR 226 D4).
 *
 * Cubre:
 * - enlaceFinko(): la raíz del origen, con una sola barra.
 * - enlacesCompartir(): WhatsApp, Telegram y correo con el texto codificado.
 * - htmlCompartirFinko(): "Compartir" solo con la hoja del sistema; los
 *   destinos y "Copiar enlace" siempre; nada de datos de la persona.
 * - compartirFinko(): usa la hoja del sistema; si la persona la cierra no
 *   pasa nada; si falla o no existe, copia el enlace.
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import {
  TEXTO_COMPARTIR,
  enlaceFinko,
  enlacesCompartir,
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

describe('enlacesCompartir()', () => {
  const e = enlacesCompartir('Hola & chao', 'https://finko.co/');

  it('WhatsApp lleva el texto y el enlace juntos', () => {
    expect(e.whatsapp).toBe('https://wa.me/?text=Hola%20%26%20chao%20https%3A%2F%2Ffinko.co%2F');
  });

  it('Telegram lleva el enlace y el texto por separado', () => {
    expect(e.telegram).toBe('https://t.me/share/url?url=https%3A%2F%2Ffinko.co%2F&text=Hola%20%26%20chao');
  });

  it('el correo lleva asunto y cuerpo', () => {
    expect(e.correo).toBe('mailto:?subject=Te%20recomiendo%20Finko&body=Hola%20%26%20chao%20https%3A%2F%2Ffinko.co%2F');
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
  const url = 'https://finko.co/';

  it('es un bloque de Ajustes con su título, para que en móvil sea una fila', () => {
    const d = div(htmlCompartirFinko({ puede: true, url }));
    expect(d.querySelector('section.config-section h2#config-compartir-title').textContent).toBe('Comparte Finko');
  });

  it('con la hoja del sistema, "Compartir" va primero', () => {
    const d = div(htmlCompartirFinko({ puede: true, url }));
    expect(d.querySelector('[data-action="compartir-finko"]').textContent.trim()).toBe('Compartir');
    expect(d.querySelector('.compartir-finko__destinos').getAttribute('aria-label')).toBe('Otras formas de compartir');
  });

  it('sin ella no hay "Compartir", y los destinos quedan a la vista', () => {
    const d = div(htmlCompartirFinko({ puede: false, url }));
    expect(d.querySelector('[data-action="compartir-finko"]')).toBeNull();
    const destinos = [...d.querySelectorAll('.compartir-finko__destino')].map(el => el.textContent.trim());
    expect(destinos).toEqual(['WhatsApp', 'Telegram', 'Correo', 'Copiar enlace']);
    expect(d.querySelector('[data-action="copiar-enlace-finko"]')).not.toBeNull();
  });

  it('los enlaces abren aparte y sin pasar quién los abrió', () => {
    const d = div(htmlCompartirFinko({ puede: false, url }));
    for (const a of d.querySelectorAll('a.compartir-finko__destino')) {
      expect(a.getAttribute('target')).toBe('_blank');
      expect(a.getAttribute('rel')).toBe('noopener noreferrer');
    }
  });

  it('Tino acompaña el bloque y la frase dice que no se comparten tus datos', () => {
    const d = div(htmlCompartirFinko({ puede: true, url }));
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
