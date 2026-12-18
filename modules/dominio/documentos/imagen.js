/**
 * documentos/imagen.js - preparar una imagen para el OCR y juzgar su calidad
 * (ADR 228 D3). Funciones puras sobre los píxeles: sin DOM, sin canvas.
 *
 * El motor (`motor.js`) dibuja la foto en un canvas al tamaño que dice
 * `factorDeEscala()`, toma sus píxeles RGBA y los pasa por acá:
 *
 * 1. `aGrises()`: un byte de luz por píxel.
 * 2. `rangoDeLuz()`: lo más oscuro y lo más claro que de verdad hay (sin el
 *    1 % de cada punta, que suele ser una sombra o un brillo).
 * 3. `estirarContraste()`: lleva ese rango a 0-255, en gris. Una foto con
 *    poca luz queda como una con buena luz; Tesseract binariza después.
 * 4. `evaluarCalidad()`: brillo, contraste y nitidez, para explicar por qué
 *    una lectura salió mal en vez de decir solo "no pude".
 *
 * OpenCV.js quedó fuera (ADR 228 D3): pesa 3,7 MB comprimido y esto cubre lo
 * que la prueba del 17 de diciembre pidió (agrandar la foto pequeña).
 */

/** Lado largo máximo que se le pasa al OCR: más no mejora y gasta memoria. */
export const LADO_MAXIMO = 2400;
/** Lado largo al que se lleva una foto grande. */
export const LADO_OBJETIVO = 2000;
/** Bajo este lado largo la letra queda chica: se agranda. */
export const LADO_MINIMO = 1200;
/** Lado largo al que se agranda una foto chica. */
export const LADO_AGRANDADO = 1600;
/** Nunca se agranda más que esto: inventaría bordes. */
export const AGRANDAR_MAXIMO = 3;

/**
 * Cuánto escalar la imagen antes de leerla. Una foto de 12 MP se reduce
 * (memoria y tiempo en el teléfono); una pequeña se agranda, porque con la
 * letra de pocos píxeles el OCR confunde "$" con "6" y "." con "-" (prueba
 * del ADR 228: la misma imagen pasó de 75 a 91 de confianza al doble).
 *
 * @param {number} ancho
 * @param {number} alto
 * @returns {number} factor (1 = igual)
 */
export function factorDeEscala(ancho, alto) {
  const lado = Math.max(Number(ancho) || 0, Number(alto) || 0);
  if (!(lado > 0)) return 1;
  if (lado > LADO_MAXIMO) return LADO_OBJETIVO / lado;
  if (lado < LADO_MINIMO) return Math.min(AGRANDAR_MAXIMO, LADO_AGRANDADO / lado);
  return 1;
}

/**
 * Tamaño final en píxeles enteros, nunca menor que 1.
 * @param {number} ancho
 * @param {number} alto
 * @returns {{ ancho: number, alto: number, factor: number }}
 */
export function tamanoParaLeer(ancho, alto) {
  const factor = factorDeEscala(ancho, alto);
  return {
    ancho: Math.max(1, Math.round((Number(ancho) || 0) * factor)),
    alto: Math.max(1, Math.round((Number(alto) || 0) * factor)),
    factor,
  };
}

/**
 * Luz de cada píxel (luma de la recomendación 601), de RGBA a un byte.
 *
 * @param {Uint8ClampedArray|Uint8Array|number[]} rgba
 * @returns {Uint8Array}
 */
export function aGrises(rgba) {
  const n = Math.floor((rgba?.length ?? 0) / 4);
  const gris = new Uint8Array(n);
  for (let i = 0, j = 0; j < n; i += 4, j++) {
    gris[j] = (rgba[i] * 299 + rgba[i + 1] * 587 + rgba[i + 2] * 114 + 500) / 1000;
  }
  return gris;
}

/**
 * Lo más oscuro y lo más claro que hay en la imagen, sin la fracción
 * `recorte` de cada punta.
 *
 * @param {Uint8Array} gris
 * @param {number} [recorte=0.01]
 * @returns {{ bajo: number, alto: number }}
 */
export function rangoDeLuz(gris, recorte = 0.01) {
  const n = gris?.length ?? 0;
  if (n === 0) return { bajo: 0, alto: 255 };
  const hist = new Uint32Array(256);
  for (let i = 0; i < n; i++) hist[gris[i]]++;
  const tope = Math.floor(n * recorte);
  let bajo = 0;
  for (let acum = 0; bajo < 255; bajo++) {
    acum += hist[bajo];
    if (acum > tope) break;
  }
  let alto = 255;
  for (let acum = 0; alto > 0; alto--) {
    acum += hist[alto];
    if (acum > tope) break;
  }
  return alto > bajo ? { bajo, alto } : { bajo: 0, alto: 255 };
}

/**
 * Escribe en `rgba` la imagen en gris con el rango [bajo, alto] llevado a
 * [0, 255]. Cambia `rgba` en su sitio (es el buffer del canvas) y lo devuelve.
 *
 * @param {Uint8ClampedArray} rgba
 * @param {Uint8Array} gris - `aGrises(rgba)`.
 * @param {{ bajo: number, alto: number }} rango
 * @returns {Uint8ClampedArray}
 */
export function estirarContraste(rgba, gris, { bajo, alto }) {
  const ancho = Math.max(1, alto - bajo);
  const tabla = new Uint8ClampedArray(256);
  for (let v = 0; v < 256; v++) tabla[v] = ((v - bajo) * 255) / ancho;
  for (let i = 0, j = 0; j < gris.length; i += 4, j++) {
    const v = tabla[gris[j]];
    rgba[i] = v;
    rgba[i + 1] = v;
    rgba[i + 2] = v;
    rgba[i + 3] = 255;
  }
  return rgba;
}

/** Umbrales de calidad. Orientativos: se calibran con fotos reales (Etapa 6). */
export const UMBRALES_CALIDAD = Object.freeze({
  /** Brillo medio bajo el que la foto se considera oscura. */
  oscura: 60,
  /** Diferencia entre lo claro y lo oscuro bajo la que no hay texto que leer. */
  sinContraste: 40,
  /** Nitidez (varianza del laplaciano) bajo la que la foto se considera movida. */
  borrosa: 40,
  /** Lado largo original, en píxeles, bajo el que la imagen es muy pequeña. */
  pequena: 500,
});

/**
 * Brillo, contraste y nitidez de la imagen en gris, y los problemas que se
 * le ven. La nitidez es la varianza del laplaciano sobre una muestra (cada
 * `paso` píxeles): una foto movida tiene bordes suaves y varianza baja.
 *
 * @param {{ gris: Uint8Array, ancho: number, alto: number, ladoOriginal?: number }} img
 * @param {{ paso?: number }} [opciones]
 * @returns {{ brillo: number, contraste: number, nitidez: number, problemas: Array<'oscura'|'sin-contraste'|'borrosa'|'pequena'> }}
 */
export function evaluarCalidad({ gris, ancho, alto, ladoOriginal = Math.max(ancho, alto) }, { paso = 2 } = {}) {
  const n = gris?.length ?? 0;
  if (n === 0 || !(ancho > 2) || !(alto > 2)) {
    return { brillo: 0, contraste: 0, nitidez: 0, problemas: ['pequena'] };
  }
  let suma = 0;
  for (let i = 0; i < n; i++) suma += gris[i];
  const brillo = suma / n;
  const { bajo, alto: claro } = rangoDeLuz(gris);
  const contraste = claro - bajo;

  let cuenta = 0;
  let media = 0;
  let m2 = 0;
  const p = Math.max(1, Math.floor(paso));
  for (let y = 1; y < alto - 1; y += p) {
    for (let x = 1; x < ancho - 1; x += p) {
      const i = y * ancho + x;
      const lap = 4 * gris[i] - gris[i - 1] - gris[i + 1] - gris[i - ancho] - gris[i + ancho];
      cuenta++;
      const d = lap - media;
      media += d / cuenta;
      m2 += d * (lap - media);
    }
  }
  const nitidez = cuenta > 1 ? m2 / (cuenta - 1) : 0;

  const problemas = [];
  if (ladoOriginal < UMBRALES_CALIDAD.pequena) problemas.push('pequena');
  if (contraste < UMBRALES_CALIDAD.sinContraste) problemas.push('sin-contraste');
  else if (brillo < UMBRALES_CALIDAD.oscura) problemas.push('oscura');
  if (nitidez < UMBRALES_CALIDAD.borrosa && contraste >= UMBRALES_CALIDAD.sinContraste) problemas.push('borrosa');
  return {
    brillo: Math.round(brillo),
    contraste,
    nitidez: Math.round(nitidez),
    problemas,
  };
}
