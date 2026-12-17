/**
 * letra-y-categorias.test.js - Etapa 3 de la nueva etapa de mejoras (MEJ.3,
 * ADR 229).
 *
 * MEJ.3a (D1): el tamaño de la letra en este teléfono, con el tope que
 * evita combinaciones con la letra del sistema que nadie midió.
 */

import { describe, it, expect, beforeEach } from 'vitest';
import { TAMANOS_LETRA, LETRA_KEY, tamanoLetra, porcentajeLetra, letraGuardada, aplicarLetra, elegirLetra, initLetra } from '../../modules/ui/letra.js';
import { renderPanelConfig } from '../../modules/dominio/config/view.js';

describe('MEJ.3a - porcentajeLetra (ADR 229 D1)', () => {
  it('con la letra normal del sistema, cada tamaño es su porcentaje', () => {
    expect(TAMANOS_LETRA.map(t => porcentajeLetra(t.factor, 16))).toEqual([90, 100, 115, 130]);
  });

  it('con el sistema al 115 %, Muy grande se detiene en 20,8 px', () => {
    const pct = porcentajeLetra(1.3, 18.4);
    expect(18.4 * pct / 100).toBeCloseTo(20.8, 1);
    expect(porcentajeLetra(1.15, 18.4)).toBe(113.04);
  });

  it('con el sistema al 130 % o más, Grande y Muy grande no agregan nada y nunca achican', () => {
    expect(porcentajeLetra(1.15, 20.8)).toBe(100);
    expect(porcentajeLetra(1.3, 24)).toBe(100);
  });

  it('Pequeño aplica siempre, aunque el sistema esté grande', () => {
    expect(porcentajeLetra(0.9, 24)).toBe(90);
  });

  it('un tamaño desconocido es Normal', () => {
    expect(tamanoLetra('enorme').id).toBe('normal');
    expect(tamanoLetra(null).nombre).toBe('Normal');
  });
});

describe('MEJ.3a - guardar y aplicar en este teléfono', () => {
  beforeEach(() => {
    localStorage.removeItem(LETRA_KEY);
    document.documentElement.style.removeProperty('font-size');
  });

  it('elegir Grande lo guarda en fk_letra y pone la raíz al 115 %', () => {
    const t = elegirLetra('grande');
    expect(t.nombre).toBe('Grande');
    expect(localStorage.getItem(LETRA_KEY)).toBe('grande');
    expect(document.documentElement.style.fontSize).toBe('115%');
  });

  it('volver a Normal borra la clave y deja la raíz del sistema', () => {
    elegirLetra('muy-grande');
    elegirLetra('normal');
    expect(localStorage.getItem(LETRA_KEY)).toBeNull();
    expect(document.documentElement.style.fontSize).toBe('');
  });

  it('al arrancar sin nada guardado no toca la raíz', () => {
    document.documentElement.style.fontSize = '20.8px';
    initLetra();
    expect(letraGuardada()).toBe('normal');
    expect(document.documentElement.style.fontSize).toBe('20.8px');
  });

  it('al arrancar con Pequeño guardado lo aplica', () => {
    localStorage.setItem(LETRA_KEY, 'pequeno');
    initLetra();
    expect(document.documentElement.style.fontSize).toBe('90%');
    aplicarLetra('normal');
    expect(document.documentElement.style.fontSize).toBe('');
  });
});

describe('MEJ.3a - el bloque de Ajustes', () => {
  beforeEach(() => {
    localStorage.setItem(LETRA_KEY, 'grande');
    document.body.innerHTML = '<div id="panel-config"></div>';
  });

  it('muestra los cuatro tamaños con el guardado elegido y la muestra', () => {
    renderPanelConfig();
    const radios = [...document.querySelectorAll('#panel-config input[name="letra"]')];
    expect(radios.map(r => r.value)).toEqual(['pequeno', 'normal', 'grande', 'muy-grande']);
    expect(radios.find(r => r.hasAttribute('checked'))?.value).toBe('grande');
    expect(document.querySelector('#config-letra-title')?.textContent).toBe('Tamaño de la letra');
    expect(document.querySelector('.config-letra__muestra-cifra')?.textContent).toContain('1.250.000');
    expect(document.querySelector('.config-section--letra .form-hint')?.textContent).toContain('solo en este teléfono');
  });
});
