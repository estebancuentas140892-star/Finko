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
 * - LEC.6a, limpiar antes de leer: zonaDelPapel() encuentra el papel sobre un
 *   fondo oscuro y no recorta si el papel llena la foto; tintaLocal() ve la
 *   tinta desteñida; trazosQueEstorban() borra el trazo que cruza las líneas
 *   y deja las letras; aplanarLuz() quita la sombra; estirarPorFranjas()
 *   oscurece la zona desteñida; escalaPorLetra() y modoDePagina().
 */

import { describe, it, expect } from 'vitest';
import {
  factorDeEscala, tamanoParaLeer, aGrises, rangoDeLuz, estirarContraste, evaluarCalidad,
  LADO_OBJETIVO, LADO_AGRANDADO, AGRANDAR_MAXIMO,
  umbralDeOtsu, zonaDelPapel, tintaLocal, trazosQueEstorban, aplanarLuz, estirarPorFranjas, limpiarParaLeer, fondoEnLaOrilla, trozosParaLeer, TROZO_EN_LETRAS,
  escalaPorLetra, modoDePagina, LETRA_IDEAL, AGRANDAR_LETRA_MAXIMO,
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

// ── LEC.6a: limpiar antes de leer ───────────────────────────────

/** Un gris de `ancho` x `alto` pintado por `color(x, y)`. */
function gris(ancho, alto, color) {
  const g = new Uint8Array(ancho * alto);
  for (let y = 0; y < alto; y++) for (let x = 0; x < ancho; x++) g[y * ancho + x] = color(x, y);
  return g;
}

/** "Letras": bloques de 8x12 px cada 14 px, en filas cada 24 px, dentro de una caja. */
const letra = (x, y, x0 = 0, y0 = 0) => ((x - x0) % 14 < 8) && ((y - y0) % 24 < 12);

describe('zonaDelPapel()', () => {
  it('encuentra el papel claro sobre un fondo oscuro, aunque traiga letras', () => {
    const papel = (x, y) => x >= 60 && x < 160 && y >= 20 && y < 280;
    const g = gris(240, 300, (x, y) => (!papel(x, y) ? 40 : letra(x, y, 70, 30) && x < 150 ? 90 : 235));
    const z = zonaDelPapel(g, 240, 300);
    expect(z).not.toBeNull();
    expect(z.x).toBeGreaterThanOrEqual(57);
    expect(z.x).toBeLessThanOrEqual(63);
    expect(z.x + z.ancho).toBeGreaterThanOrEqual(157);
    expect(z.x + z.ancho).toBeLessThanOrEqual(163);
    expect(z.y).toBeLessThanOrEqual(23);
    expect(z.y + z.alto).toBeGreaterThanOrEqual(277);
  });

  it('no recorta cuando el papel llena la foto', () => {
    const g = gris(200, 300, (x, y) => (letra(x, y, 10, 10) ? 30 : 240));
    expect(zonaDelPapel(g, 200, 300)).toBeNull();
  });

  it('no recorta un brillo pequeño en una foto oscura', () => {
    const g = gris(200, 200, (x, y) => (x > 90 && x < 110 && y > 90 && y < 110 ? 240 : 30));
    expect(zonaDelPapel(g, 200, 200)).toBeNull();
  });

  it('Otsu separa dos grises', () => {
    const g = gris(100, 10, x => (x < 30 ? 40 : 220));
    const u = umbralDeOtsu(g);
    expect(u).toBeGreaterThanOrEqual(40);
    expect(u).toBeLessThan(220);
  });
});

describe('tintaLocal()', () => {
  it('ve la tinta desteñida (apenas más oscura que su papel) y no el papel', () => {
    const g = gris(400, 400, (x, y) => (letra(x, y, 4, 4) ? 180 : 230));
    const t = tintaLocal(g, 400, 400);
    expect(t[202 * 400 + 148]).toBe(1);
    expect(t[214 * 400 + 148]).toBe(0);
  });
});

describe('trazosQueEstorban()', () => {
  it('borra el trazo que cruza varias líneas y deja las letras', () => {
    const ancho = 200;
    const alto = 240;
    const t = new Uint8Array(ancho * alto);
    for (let y = 0; y < alto; y++) {
      for (let x = 0; x < ancho; x++) {
        if (x >= 10 && x < 90 && letra(x, y, 10, 10) && y >= 10 && y < 230) t[y * ancho + x] = 1;
        // Un rayón de esfero en diagonal, de arriba abajo.
        const eje = 130 + ((y - 5) * 60) / 230;
        if (y >= 5 && y < 235 && x >= eje && x < eje + 3) t[y * ancho + x] = 1;
      }
    }
    const { mascara, letra: alto_, borradas } = trazosQueEstorban(t, ancho, alto);
    expect(alto_).toBe(12);
    expect(borradas).toBe(1);
    expect(mascara[100 * ancho + 156]).toBe(1);
    expect(mascara[(10 + 2) * ancho + 12]).toBe(0);
  });

  it('borra una mancha grande y llena (un QR) y el fondo que asoma en el borde', () => {
    const ancho = 200;
    const alto = 200;
    const t = new Uint8Array(ancho * alto);
    for (let y = 0; y < alto; y++) {
      for (let x = 0; x < ancho; x++) {
        if (letra(x, y, 20, 20) && x >= 20 && x < 80 && y >= 20 && y < 80) t[y * ancho + x] = 1;
        if (x >= 100 && x < 180 && y >= 100 && y < 180 && (x + y) % 3) t[y * ancho + x] = 1;
        if (x < 4) t[y * ancho + x] = 1;
      }
    }
    const { mascara, borradas } = trazosQueEstorban(t, ancho, alto);
    expect(borradas).toBe(2);
    expect(mascara[140 * ancho + 141]).toBe(1);
    expect(mascara[100 * ancho + 1]).toBe(1);
    expect(mascara[22 * ancho + 22]).toBe(0);
  });
});

describe('aplanarLuz() y estirarPorFranjas()', () => {
  it('quita la sombra: el papel queda parejo y la letra sigue oscura', () => {
    const g = gris(160, 160, (x, y) => {
      const papel = 240 - x;
      return letra(x, y, 4, 4) ? Math.round(papel * 0.4) : papel;
    });
    const plano = aplanarLuz(g, 160, 160, tintaLocal(g, 160, 160));
    expect(plano[(4 + 18) * 160 + 10]).toBeGreaterThan(240);
    expect(plano[(4 + 18) * 160 + 150]).toBeGreaterThan(240);
    expect(plano[(4 + 5) * 160 + 145]).toBeLessThan(140);
  });

  it('la zona desteñida queda tan oscura como la nítida', () => {
    const g = gris(100, 400, (x, y) => (letra(x, y, 2, 2) ? (y < 200 ? 30 : 170) : 240));
    const e = estirarPorFranjas(g, 100, 400, { franja: 100 });
    expect(e[(2 + 4) * 100 + 4]).toBeLessThan(20);
    expect(e[(338 + 4) * 100 + 4]).toBeLessThan(40);
    expect(e[(338 + 16) * 100 + 4]).toBeGreaterThan(230);
  });

  it('una franja sin tinta no se estira más de la cuenta', () => {
    const g = gris(50, 100, (x, y) => (y % 2 ? 236 : 232));
    const e = estirarPorFranjas(g, 50, 100, { franja: 100 });
    expect(Math.max(...e) - Math.min(...e)).toBeLessThan(40);
  });

  it('limpiarParaLeer() encadena todo y dice la altura de la letra', () => {
    const g = gris(200, 240, (x, y) => (letra(x, y, 10, 10) && x < 190 && y < 230 ? 120 : 220));
    const r = limpiarParaLeer(g, 200, 240);
    expect(r.gris).toHaveLength(200 * 240);
    expect(r.letra).toBe(12);
  });
});

describe('fondoEnLaOrilla()', () => {
  // La mesa moteada que asomó a la izquierda del tiquete de la notaría.
  const moteado = (x, y) => ((x * 7 + y * 13) % 5 < 3 ? 20 : 240);

  it('borra la mesa moteada de la orilla y deja las letras', () => {
    const g = gris(200, 240, (x, y) => (x < 30 ? moteado(x, y) : letra(x, y, 50, 6) && x < 180 ? 30 : 250));
    const { mascara, columnas } = fondoEnLaOrilla(g, 200, 240, 12);
    expect(columnas).toBeGreaterThan(0);
    expect(mascara[100 * 200 + 5]).toBe(1);
    expect(mascara[100 * 200 + 29]).toBe(1);
    expect(mascara[(6 + 2) * 200 + 52]).toBe(0);
  });

  it('la primera letra de una línea pegada al borde no es fondo', () => {
    // Letras de trazo (no bloques llenos), como las de un tiquete.
    const hueca = (x, y) => letra(x, y) && ((x % 14) < 2 || (x % 14) > 5 || (y % 24) < 2 || (y % 24) > 9);
    const g = gris(200, 240, (x, y) => (hueca(x, y) ? 30 : 250));
    expect(fondoEnLaOrilla(g, 200, 240, 12).columnas).toBe(0);
  });

  it('limpiarParaLeer() saca la mesa de la orilla', () => {
    const g = gris(200, 240, (x, y) => (x < 30 ? moteado(x, y) : letra(x, y, 50, 6) && x < 180 ? 90 : 230));
    const r = limpiarParaLeer(g, 200, 240);
    const oscurasEnLaOrilla = Array.from({ length: 240 }, (_, y) => r.gris[y * 200 + 10]).filter(v => v < 128).length;
    expect(oscurasEnLaOrilla).toBe(0);
  });
});

describe('trozosParaLeer()', () => {
  it('una página corta se lee entera', () => {
    const g = gris(200, 300, (x, y) => (letra(x, y, 20, 0) ? 30 : 250));
    expect(trozosParaLeer(g, 200, 300, 12)).toEqual([[0, 300]]);
  });

  it('un tiquete largo se corta en filas sin tinta, sin partir una línea', () => {
    const alto = 12 * TROZO_EN_LETRAS * 4;
    // Líneas de 12 px cada 24 px: las filas 12 a 23 de cada 24 están limpias.
    const g = gris(200, alto, (x, y) => (letra(x, y, 20, 0) && x < 180 ? 30 : 250));
    const trozos = trozosParaLeer(g, 200, alto, 12);
    expect(trozos.length).toBeGreaterThan(2);
    expect(trozos[0][0]).toBe(0);
    expect(trozos.at(-1)[1]).toBe(alto);
    for (let i = 1; i < trozos.length; i++) {
      expect(trozos[i][0]).toBe(trozos[i - 1][1]);
      expect(trozos[i][0] % 24).toBeGreaterThanOrEqual(12);
    }
  });
});

describe('escalaPorLetra() y modoDePagina()', () => {
  it('agranda la letra chica hasta la ideal, con tope', () => {
    expect(escalaPorLetra(14, 1579)).toBe(1.5);
    expect(escalaPorLetra(6, 1000)).toBe(AGRANDAR_LETRA_MAXIMO);
    expect(escalaPorLetra(LETRA_IDEAL, 1000)).toBe(1);
    expect(escalaPorLetra(10, 1500)).toBe(1.6);
    // Si casi no cabe más grande, no vale la pena volver a dibujarla.
    expect(escalaPorLetra(10, 2300)).toBe(1);
    expect(escalaPorLetra(0, 1000)).toBe(1);
  });

  it('un tiquete angosto se lee como una columna; lo demás, automático', () => {
    expect(modoDePagina(656, 1579)).toBe('4');
    expect(modoDePagina(1200, 1600)).toBe('3');
  });
});
