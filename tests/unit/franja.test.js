/** La franja del celular lleva el color de lo que Finko tiene debajo (ADR 342). El resto, en portadas.test.js (E2E). */
import { describe, it, expect } from 'vitest';
import { colorConVelos, leerColor } from '../../modules/ui/franja.js';

describe('franja del celular', () => {
  it('lee los colores como los da el navegador', () => {
    expect(leerColor('rgb(22, 66, 58)')).toEqual([22, 66, 58, 1]);
    expect(leerColor('rgba(2, 6, 5, 0.66)')).toEqual([2, 6, 5, 0.66]);
    expect(leerColor('color(srgb 0.2 0.4 1 / 0.5)')).toEqual([51, 102, 255, 0.5]);
    expect(leerColor('color(srgb 1e-5 0 0)')[0]).toBeCloseTo(0.00255);
    expect(leerColor('#16423a')).toBeNull();
    expect(leerColor(undefined)).toBeNull();
  });

  it('sin nada encima es el color de abajo; con una ventana, oscurecido', () => {
    expect(colorConVelos('color(srgb 0.2 0.4 1)', [])).toBe('rgb(51, 102, 255)');
    expect(colorConVelos('rgb(100, 100, 100)', ['rgba(0, 0, 0, 0.5)'])).toBe('rgb(50, 50, 50)');
    expect(colorConVelos('rgb(100, 100, 100)', ['rgba(0, 0, 0, 0.5)', 'rgba(0, 0, 0, 0.5)'])).toBe('rgb(25, 25, 25)');
    expect(colorConVelos('rgb(100, 100, 100)', ['rgb(1, 2, 3)'])).toBe('rgb(1, 2, 3)');
  });

  it('lo que no sabe leer lo deja igual', () => expect(colorConVelos('#16423a', ['rgba(0, 0, 0, 0.5)'])).toBe('#16423a'));
});
