/**
 * tino-bienvenida.test.js - Tino en la bienvenida del adulto y en las
 * novedades tras actualizar (ADR 130).
 *
 * Cubre:
 * - htmlPasoNombre(): Tino saluda al empezar (D1, ADR 271 D1).
 * - mostrarNovedadesSiHay(): Tino explica arriba del título (D2) y la
 *   primera entrada del catálogo, la identidad v3 (D3).
 */

import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { S, createInitialState } from '../../modules/core/state.js';
import { NOVEDADES_POR_VERSION, ultimaVersionNovedadesConocida } from '../../modules/core/constants.js';
import { htmlPasoNombre } from '../../modules/ui/onboarding.js';
import { mostrarNovedadesSiHay } from '../../modules/ui/novedades.js';

const div = (html) => { const d = document.createElement('div'); d.innerHTML = html; return d; };

describe('la primera pantalla (ADR 130 D1, ADR 271 D1)', () => {
  it('Tino saluda junto a la pregunta', () => {
    const d = div(htmlPasoNombre());
    const tino = d.querySelector('.pu__tino');
    expect(tino?.dataset.pose).toBe('balcon');
    expect(tino.getAttribute('aria-hidden')).toBe('true');
    // El cuerpo y la mano los pone el estilo, de día o de noche: sin internet no sale una imagen rota (ADR 407).
    expect(tino.querySelectorAll('i')).toHaveLength(2);
    expect(tino.querySelector('img')).toBeNull();
    expect(d.querySelector('#onboarding-titulo').textContent).toBe('¿Cómo te llamas?');
  });
});

describe('las novedades tras actualizar (ADR 130 D2 y D3)', () => {
  beforeEach(() => {
    Object.assign(S, createInitialState());
    document.body.innerHTML = '';
  });
  afterEach(() => {
    document.body.innerHTML = '';
  });

  it('la primera entrada del catálogo anuncia la identidad v3', () => {
    expect(Object.keys(NOVEDADES_POR_VERSION)).toEqual(['672', '764', '768', '777', '790', '953']);
    expect(NOVEDADES_POR_VERSION[672].titulo).toBe('Finko estrena imagen');
    expect(NOVEDADES_POR_VERSION[672].items.some((i) => i.includes('Tino'))).toBe(true);
  });

  it('quien venía de antes la ve una vez, con Tino asomado por encima', () => {
    S.config.ultimaVersionVista = 0;
    mostrarNovedadesSiHay();
    const modal = document.querySelector('.modal--novedades');
    expect(modal).not.toBeNull();
    const tino = modal.querySelector('.tino-asomado');
    expect(tino?.dataset.pose).toBe('asomado');
    // Tino va antes del título: el lector de pantalla salta la imagen decorativa.
    expect(tino.nextElementSibling.querySelector('#novedades-title')).not.toBeNull();
    expect(modal.textContent).toContain('Finko estrena imagen');
  });

  it('al cerrarla queda al día y no vuelve a salir', () => {
    S.config.ultimaVersionVista = 0;
    mostrarNovedadesSiHay();
    document.querySelector('.modal--novedades [data-role="cerrar"]').click();
    expect(document.querySelector('.modal--novedades')).toBeNull();
    expect(S.config.ultimaVersionVista).toBe(ultimaVersionNovedadesConocida());
    mostrarNovedadesSiHay();
    expect(document.querySelector('.modal--novedades')).toBeNull();
  });

  // GAS.5 (ADR 164): quien ya vio la de la identidad ve solo la nueva al actualizar.
  it('quien estaba al día en 672 ve solo las novedades de 764', () => {
    S.config.ultimaVersionVista = 672;
    mostrarNovedadesSiHay();
    const modal = document.querySelector('.modal--novedades');
    expect(modal.textContent).toContain('Tus gastos, más claros');
    expect(modal.textContent).toContain('necesidad o un deseo');
    expect(modal.textContent).not.toContain('Finko estrena imagen');
  });

  it('un usuario nuevo arranca al día: no la ve', () => {
    expect(S.config.ultimaVersionVista).toBe(ultimaVersionNovedadesConocida());
    mostrarNovedadesSiHay();
    expect(document.querySelector('.modal--novedades')).toBeNull();
  });
});

// Una sombra que crece hacia adentro deja la luz en un cuadro de esquinas rectas (ADR 407 D6).
describe('la mano que hunde la casilla', () => {
  it('sus dos sombras tienen los mismos bordes: solo cambia cuánto oscurecen', () => {
    const tokens = readFileSync(resolve(__dirname, '../../styles/tokens.css'), 'utf8');
    const crece = (n) => tokens.match(new RegExp(`--fk-nom-falta-${n}: ([^;]+);`))[1].split(/,\s*(?=inset)/).map((s) => s.split(/\s+/)[4]);
    expect(crece('apretada')).toEqual(crece('honda'));
  });
});
