/**
 * documentos-imagen.test.js - preparar una imagen para el OCR (ADR 228 D3).
 *
 * Cubre:
 * - factorDeEscala() y tamanoParaLeer(): reduce la foto grande, agranda la
 *   pequeña (hasta tres veces) y deja igual la mediana.
 * - aGrises(), rangoDeLuz() y estirarContraste(): la foto oscura queda con
 *   blancos y negros de verdad.
 * - evaluarCalidad(): oscura, sin contraste, movida y pequeña; una imagen
 *   nítida y clara no tiene problemas.
 */

import { describe, it, expect } from 'vitest';
import {
  factorDeEscala, tamanoParaLeer, aGrises, rangoDeLuz, estirarContraste, evaluarCalidad,
  LADO_OBJETIVO, LADO_AGRANDADO, AGRANDAR_MAXIMO,
} from '../../modules/dominio/documentos/imagen.js';

/** Una imagen RGBA de `ancho` x `alto` pintada por `color(x, y)` (un gris). */
function rgba(ancho, alto, color) {
  const d = new Uint8ClampedArray(ancho * alto * 4);
  for (let y = 0; y < alto; y++) {
    for (let x = 0; x < ancho; x++) {
      const v = color(x, y);
      const i = (y * ancho + x) * 4;
      d[i] = v; d[i + 1] = v; d[i + 2] = v; d[i + 3] = 255;
    }
  }
  return d;
}

/** Rayas de "texto": negro sobre `fondo`, un trazo cada 4 px. */
const rayas = (fondo, tinta) => (x, y) => ((x % 4 < 2) && (y % 6 < 4) ? tinta : fondo);

describe('factorDeEscala() y tamanoParaLeer()', () => {
  it('reduce una foto de 12 MP al lado objetivo', () => {
    expect(factorDeEscala(4000, 3000)).toBeCloseTo(LADO_OBJETIVO / 4000);
    expect(tamanoParaLeer(4000, 3000)).toEqual({ ancho: 2000, alto: 1500, factor: 0.5 });
  });

  it('agranda una imagen pequeña, sin pasar de tres veces', () => {
    expect(factorDeEscala(800, 400)).toBeCloseTo(LADO_AGRANDADO / 800);
    expect(factorDeEscala(200, 300)).toBe(AGRANDAR_MAXIMO);
  });

  it('deja igual una imagen mediana y no se rompe con medidas vacías', () => {
    expect(factorDeEscala(1500, 2000)).toBe(1);
    expect(factorDeEscala(0, 0)).toBe(1);
    expect(tamanoParaLeer(0, 0)).toEqual({ ancho: 1, alto: 1, factor: 1 });
  });
});

describe('aGrises(), rangoDeLuz() y estirarContraste()', () => {
  it('pasa RGBA a un byte de luz por píxel', () => {
    const g = aGrises([255, 255, 255, 255, 0, 0, 0, 255, 255, 0, 0, 255]);
    expect([...g]).toEqual([255, 0, 76]);
  });

  it('el rango ignora el 1 % de cada punta', () => {
    const gris = new Uint8Array(1000).fill(100);
    gris[0] = 0;     // una sombra suelta
    gris[1] = 255;   // un brillo suelto
    for (let i = 2; i < 500; i++) gris[i] = 180;
    expect(rangoDeLuz(gris)).toEqual({ bajo: 100, alto: 180 });
  });

  it('una imagen plana devuelve el rango completo (no divide por cero)', () => {
    expect(rangoDeLuz(new Uint8Array(50).fill(90))).toEqual({ bajo: 0, alto: 255 });
    expect(rangoDeLuz(new Uint8Array(0))).toEqual({ bajo: 0, alto: 255 });
  });

  it('la foto oscura queda con negro y blanco de verdad', () => {
    const datos = rgba(20, 20, rayas(70, 20));
    const gris = aGrises(datos);
    estirarContraste(datos, gris, rangoDeLuz(gris));
    const valores = new Set(aGrises(datos));
    expect(Math.min(...valores)).toBe(0);
    expect(Math.max(...valores)).toBe(255);
  });
});

describe('evaluarCalidad()', () => {
  const calidad = (ancho, alto, color, ladoOriginal) => {
    const gris = aGrises(rgba(ancho, alto, color));
    return evaluarCalidad({ gris, ancho, alto, ladoOriginal });
  };

  it('una imagen clara y nítida no tiene problemas', () => {
    const c = calidad(120, 120, rayas(235, 20), 1600);
    expect(c.problemas).toEqual([]);
    expect(c.brillo).toBeGreaterThan(100);
  });

  it('marca la foto oscura', () => {
    expect(calidad(120, 120, rayas(55, 0), 1600).problemas).toContain('oscura');
  });

  it('marca la imagen sin contraste (y no la llama oscura ni movida)', () => {
    const p = calidad(120, 120, rayas(130, 115), 1600).problemas;
    expect(p).toContain('sin-contraste');
    expect(p).not.toContain('oscura');
    expect(p).not.toContain('borrosa');
  });

  it('marca la foto movida: bordes suaves, sin cambios bruscos', () => {
    const suave = (x) => Math.round(30 + (200 * x) / 119);
    expect(calidad(120, 120, suave, 1600).problemas).toContain('borrosa');
  });

  it('marca la imagen pequeña por su tamaño original', () => {
    expect(calidad(120, 120, rayas(235, 20), 300).problemas).toContain('pequena');
  });

  it('sin píxeles, la imagen es pequeña', () => {
    expect(evaluarCalidad({ gris: new Uint8Array(0), ancho: 0, alto: 0 }).problemas).toEqual(['pequena']);
  });
});
