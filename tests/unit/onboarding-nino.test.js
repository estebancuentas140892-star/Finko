/**
 * onboarding-nino.test.js - el camino del niño en la primera visita (APR.6a,
 * ADR 100; ADR 271 D6).
 *
 * Cubre:
 * - validarNino(): edad (7 a 12) y dibujo, con la voz del niño.
 * - perfilNinoSolo(): el perfil que queda, con "Tu familia" donde no hay tutor.
 * - htmlNino(): su edad y su dibujo en una pantalla; el nombre se escapa.
 */

import { describe, it, expect } from 'vitest';
import { validarNino, perfilNinoSolo, htmlNino, TE_NOMBRA_SIN_TUTOR } from '../../modules/ui/onboarding-nino.js';
import { DIBUJOS } from '../../modules/infra/ilustraciones.js';

const div = (html) => { const d = document.createElement('div'); d.innerHTML = html; return d; };

describe('validarNino()', () => {
  const dibujo = DIBUJOS[0].id;

  it('pide la edad y el dibujo con la voz del niño', () => {
    expect(validarNino({ edad: null, dibujo: '' })).toEqual(['Elige cuántos años tienes.', 'Elige tu dibujo.']);
  });

  it('solo acepta edades de 7 a 12 (ADR 093 D1)', () => {
    expect(validarNino({ edad: 6, dibujo })).toEqual(['Elige cuántos años tienes.']);
    expect(validarNino({ edad: 13, dibujo })).toEqual(['Elige cuántos años tienes.']);
    expect(validarNino({ edad: 7, dibujo })).toEqual([]);
    expect(validarNino({ edad: 12, dibujo })).toEqual([]);
  });

  it('el dibujo tiene que ser del catálogo', () => {
    expect(validarNino({ edad: 8, dibujo: 'foto' })).toEqual(['Elige tu dibujo.']);
  });
});

describe('perfilNinoSolo()', () => {
  it('crea el perfil con lo que eligió y "Tu familia" como tutor (D4)', () => {
    const p = perfilNinoSolo({ nombre: ' Sofía ', edad: 8, dibujo: DIBUJOS[1].id }, '2026-10-29', 'n-1');
    expect(p).toMatchObject({ id: 'n-1', nombre: 'Sofía', edad: 8, dibujo: DIBUJOS[1].id, creado: '2026-10-29' });
    expect(p.teNombra).toBe(TE_NOMBRA_SIN_TUTOR);
    expect(p.mesada).toBeNull();
    expect(p.movimientos).toEqual([]);
  });
});

describe('htmlNino() (ADR 271 D6)', () => {
  it('Tino lo saluda por su nombre, con seis edades y todo el catálogo de dibujos', () => {
    const d = div(htmlNino({ nombre: 'Sofía', edad: null, dibujo: '' }));
    expect(d.querySelector('#onboarding-nino-titulo').textContent).toBe('¡Hola, Sofía! Soy Tino.');
    expect([...d.querySelectorAll('input[name="edad"]')].map(i => i.value)).toEqual(['7', '8', '9', '10', '11', '12']);
    expect(d.querySelectorAll('input[name="dibujo"]')).toHaveLength(DIBUJOS.length);
    expect(d.querySelector('[data-action="onboarding-adulto"]').textContent).toBe('Tengo 13 años o más');
    expect(d.querySelector('[data-action="onboarding-volver"]')).not.toBeNull();
  });

  it('recuerda lo elegido al volver', () => {
    const d = div(htmlNino({ nombre: 'Sofía', edad: 9, dibujo: DIBUJOS[2].id }));
    expect(d.querySelector('input[name="edad"]:checked').value).toBe('9');
    expect(d.querySelector('input[name="dibujo"]:checked').value).toBe(DIBUJOS[2].id);
  });

  it('el nombre se escapa', () => {
    const d = div(htmlNino({ nombre: '<b>x</b>', edad: 8, dibujo: '' }));
    expect(d.querySelector('#onboarding-nino-titulo').textContent).toBe('¡Hola, <b>x</b>! Soy Tino.');
  });
});
