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
 *
 * LEC.6a, con los documentos reales de Esteban (un tiquete térmico en tinta
 * morada, sobre un fondo oscuro y cruzado por un trazo de esfero): el
 * contraste de toda la foto no sirve cuando hay fondo, tinta desteñida y
 * trazos. Antes del OCR, `limpiarParaLeer()` encadena:
 *
 * 5. `zonaDelPapel()`: el rectángulo claro donde está el papel; el motor
 *    lee solo eso.
 * 6. `tintaLocal()`: qué píxel es tinta comparado con su vecindario
 *    (umbral de Bradley con imagen integral).
 * 7. `trazosQueEstorban()`: lo que no es letra (un trazo que cruza varias
 *    líneas, un QR, un logo) y confunde el orden de las líneas.
 * 8. `aplanarLuz()`: divide por el brillo del papel alrededor; quita sombras.
 * 9. `estirarPorFranjas()`: el contraste por franjas de pocas líneas; la
 *    tinta de un tiquete se destiñe de arriba a abajo.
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

// ── LIMPIAR ANTES DE LEER (LEC.6a) ───────────────────────────────

/**
 * El umbral de Otsu: el gris que mejor separa lo oscuro de lo claro.
 * @param {Uint8Array} gris
 * @returns {number}
 */
export function umbralDeOtsu(gris) {
  const n = gris?.length ?? 0;
  if (!n) return 127;
  const hist = new Float64Array(256);
  for (let i = 0; i < n; i++) hist[gris[i]]++;
  let sumaTotal = 0;
  for (let v = 0; v < 256; v++) sumaTotal += v * hist[v];
  let sumaFondo = 0;
  let pesoFondo = 0;
  let mejor = -1;
  let umbral = 127;
  for (let v = 0; v < 256; v++) {
    pesoFondo += hist[v];
    if (!pesoFondo) continue;
    const pesoFrente = n - pesoFondo;
    if (!pesoFrente) break;
    sumaFondo += v * hist[v];
    const diferencia = sumaFondo / pesoFondo - (sumaTotal - sumaFondo) / pesoFrente;
    const entre = pesoFondo * pesoFrente * diferencia * diferencia;
    if (entre > mejor) {
      mejor = entre;
      umbral = v;
    }
  }
  return umbral;
}

/** Proporciones de la zona del papel que valen la pena recortar. */
export const ZONA_PAPEL = Object.freeze({
  /** Una celda es papel si más de esta parte de ella es clara. */
  claro: 0.6,
  /** Celdas en el lado largo de la foto: la rejilla con que se busca el papel. */
  celdas: 100,
  /** Bajo esta parte de la foto no es papel sino un brillo: no se recorta. */
  minima: 0.15,
  /** Sobre esta parte de la foto el papel ya la llena: no se recorta. */
  maxima: 0.92,
});

/**
 * Dónde está el papel: la mancha clara más grande (Otsu separa papel de
 * fondo), buscada en una rejilla de celdas para que la letra no la parta.
 * null si el papel ya llena la foto o si no se distingue uno.
 * @param {Uint8Array} gris
 * @param {number} ancho
 * @param {number} alto
 * @returns {{x:number, y:number, ancho:number, alto:number}|null}
 */
export function zonaDelPapel(gris, ancho, alto) {
  if (!(ancho > 2 && alto > 2) || (gris?.length ?? 0) < ancho * alto) return null;
  const u = umbralDeOtsu(gris);
  const lado = Math.max(2, Math.round(Math.max(ancho, alto) / ZONA_PAPEL.celdas));
  const cx = Math.ceil(ancho / lado);
  const cy = Math.ceil(alto / lado);
  const claras = new Uint32Array(cx * cy);
  const total = new Uint32Array(cx * cy);
  for (let y = 0; y < alto; y++) {
    const fila = ((y / lado) | 0) * cx;
    for (let x = 0; x < ancho; x++) {
      const k = fila + ((x / lado) | 0);
      total[k]++;
      if (gris[y * ancho + x] > u) claras[k]++;
    }
  }
  const papel = Uint8Array.from(claras, (c, k) => (c > total[k] * ZONA_PAPEL.claro ? 1 : 0));
  // La mancha de celdas claras más grande (4 vecinos).
  const visto = new Uint8Array(cx * cy);
  let mejor = null;
  for (let k0 = 0; k0 < papel.length; k0++) {
    if (!papel[k0] || visto[k0]) continue;
    const pila = [k0];
    visto[k0] = 1;
    const caja = { x0: cx, y0: cy, x1: -1, y1: -1, n: 0 };
    while (pila.length) {
      const k = pila.pop();
      const x = k % cx;
      const y = (k - x) / cx;
      caja.n++;
      if (x < caja.x0) caja.x0 = x;
      if (x > caja.x1) caja.x1 = x;
      if (y < caja.y0) caja.y0 = y;
      if (y > caja.y1) caja.y1 = y;
      for (const v of [x > 0 ? k - 1 : -1, x < cx - 1 ? k + 1 : -1, y > 0 ? k - cx : -1, y < cy - 1 ? k + cx : -1]) {
        if (v >= 0 && papel[v] && !visto[v]) {
          visto[v] = 1;
          pila.push(v);
        }
      }
    }
    if (!mejor || caja.n > mejor.n) mejor = caja;
  }
  if (!mejor) return null;
  const x = mejor.x0 * lado;
  const y = mejor.y0 * lado;
  const zona = { x, y, ancho: Math.min(ancho, (mejor.x1 + 1) * lado) - x, alto: Math.min(alto, (mejor.y1 + 1) * lado) - y };
  const parte = (zona.ancho * zona.alto) / (ancho * alto);
  return parte < ZONA_PAPEL.minima || parte > ZONA_PAPEL.maxima ? null : zona;
}

/**
 * Qué píxel es tinta: el que es claramente más oscuro que su vecindario
 * (Bradley, con imagen integral). 1 = tinta.
 * @param {Uint8Array} gris
 * @param {number} ancho
 * @param {number} alto
 * @param {{ ventana?: number, sensibilidad?: number }} [o]
 * @returns {Uint8Array}
 */
export function tintaLocal(gris, ancho, alto, { ventana = Math.max(15, Math.round(Math.min(ancho, alto) / 16)), sensibilidad = 0.1 } = {}) {
  const W = ancho + 1;
  const integral = new Float64Array(W * (alto + 1));
  for (let y = 0; y < alto; y++) {
    let fila = 0;
    for (let x = 0; x < ancho; x++) {
      fila += gris[y * ancho + x];
      integral[(y + 1) * W + x + 1] = integral[y * W + x + 1] + fila;
    }
  }
  const r = ventana >> 1;
  const tinta = new Uint8Array(ancho * alto);
  for (let y = 0; y < alto; y++) {
    const ya = Math.max(0, y - r);
    const yb = Math.min(alto - 1, y + r);
    for (let x = 0; x < ancho; x++) {
      const xa = Math.max(0, x - r);
      const xb = Math.min(ancho - 1, x + r);
      const cuenta = (xb - xa + 1) * (yb - ya + 1);
      const suma = integral[(yb + 1) * W + xb + 1] - integral[ya * W + xb + 1] - integral[(yb + 1) * W + xa] + integral[ya * W + xa];
      if (gris[y * ancho + x] * cuenta < suma * (1 - sensibilidad)) tinta[y * ancho + x] = 1;
    }
  }
  return tinta;
}

/**
 * Lo que no es letra y estorba: un trazo que cruza varias líneas (un
 * esfero, un borde), una mancha grande y llena (un QR, un logo) o el fondo
 * que asoma en el borde del recorte. El QR ya se buscó antes con su propio
 * lector. 1 = borrar; `letra` es la altura
 * típica de una letra, en píxeles.
 * @param {Uint8Array} tinta
 * @param {number} ancho
 * @param {number} alto
 * @returns {{ mascara: Uint8Array, letra: number, borradas: number }}
 */
export function trazosQueEstorban(tinta, ancho, alto) {
  const n = ancho * alto;
  const padre = new Int32Array(n).fill(-1);
  const raiz = (i) => {
    while (padre[i] !== i) {
      padre[i] = padre[padre[i]];
      i = padre[i];
    }
    return i;
  };
  const unir = (a, b) => {
    const ra = raiz(a);
    const rb = raiz(b);
    if (ra !== rb) padre[rb] = ra;
  };
  for (let y = 0; y < alto; y++) {
    for (let x = 0; x < ancho; x++) {
      const i = y * ancho + x;
      if (!tinta[i]) continue;
      padre[i] = i;
      if (x > 0 && tinta[i - 1]) unir(i - 1, i);
      if (y > 0) {
        const a = i - ancho;
        if (tinta[a]) unir(a, i);
        if (x > 0 && tinta[a - 1]) unir(a - 1, i);
        if (x < ancho - 1 && tinta[a + 1]) unir(a + 1, i);
      }
    }
  }
  const cajas = new Map();
  for (let i = 0; i < n; i++) {
    if (padre[i] < 0) continue;
    const r = raiz(i);
    const x = i % ancho;
    const y = (i - x) / ancho;
    const c = cajas.get(r);
    if (!c) {
      cajas.set(r, { x0: x, y0: y, x1: x, y1: y, n: 1 });
      continue;
    }
    if (x < c.x0) c.x0 = x;
    if (x > c.x1) c.x1 = x;
    if (y > c.y1) c.y1 = y;
    c.n++;
  }
  const alturas = [];
  for (const c of cajas.values()) {
    const h = c.y1 - c.y0 + 1;
    if (h >= 6 && h <= alto / 10) alturas.push(h);
  }
  alturas.sort((a, b) => a - b);
  const letra = alturas.length ? alturas[Math.floor(alturas.length / 2)] : 20;
  const borrar = new Set();
  for (const [r, c] of cajas) {
    const w = c.x1 - c.x0 + 1;
    const h = c.y1 - c.y0 + 1;
    const relleno = c.n / (w * h);
    const trazo = relleno < 0.2 && (h > letra * 4 || (w > ancho * 0.8 && h > letra * 1.5));
    const mancha = relleno >= 0.2 && w > letra * 4 && h > letra * 4;
    const fondo = (c.x0 === 0 || c.y0 === 0 || c.x1 === ancho - 1 || c.y1 === alto - 1) && (w > letra * 4 || h > letra * 4);
    if (trazo || mancha || fondo) borrar.add(r);
  }
  const mascara = new Uint8Array(n);
  if (borrar.size) {
    for (let i = 0; i < n; i++) if (padre[i] >= 0 && borrar.has(raiz(i))) mascara[i] = 1;
    // Un píxel más alrededor: el borde suave del trazo no queda como letra.
    for (let paso = 0; paso < 2; paso++) {
      const antes = Uint8Array.from(mascara);
      for (let y = 1; y < alto - 1; y++) {
        for (let x = 1; x < ancho - 1; x++) {
          const i = y * ancho + x;
          if (!antes[i] && (antes[i - 1] || antes[i + 1] || antes[i - ancho] || antes[i + ancho])) mascara[i] = 1;
        }
      }
    }
  }
  return { mascara, letra, borradas: borrar.size };
}

/**
 * Quita sombras: cada píxel dividido por el brillo del papel a su alrededor
 * (la media de lo que no es tinta). El papel queda en 255 en toda la foto.
 * @param {Uint8Array} gris
 * @param {number} ancho
 * @param {number} alto
 * @param {Uint8Array} tinta
 * @param {{ ventana?: number }} [o]
 * @returns {Uint8Array}
 */
export function aplanarLuz(gris, ancho, alto, tinta, { ventana = Math.max(31, Math.round(Math.min(ancho, alto) / 8)) } = {}) {
  const W = ancho + 1;
  const suma = new Float64Array(W * (alto + 1));
  const cuenta = new Float64Array(W * (alto + 1));
  for (let y = 0; y < alto; y++) {
    let fs = 0;
    let fc = 0;
    for (let x = 0; x < ancho; x++) {
      const i = y * ancho + x;
      if (!tinta[i]) {
        fs += gris[i];
        fc++;
      }
      suma[(y + 1) * W + x + 1] = suma[y * W + x + 1] + fs;
      cuenta[(y + 1) * W + x + 1] = cuenta[y * W + x + 1] + fc;
    }
  }
  const caja = (t, xa, ya, xb, yb) => t[(yb + 1) * W + xb + 1] - t[ya * W + xb + 1] - t[(yb + 1) * W + xa] + t[ya * W + xa];
  const r = ventana >> 1;
  const plano = new Uint8Array(ancho * alto);
  for (let y = 0; y < alto; y++) {
    const ya = Math.max(0, y - r);
    const yb = Math.min(alto - 1, y + r);
    for (let x = 0; x < ancho; x++) {
      const xa = Math.max(0, x - r);
      const xb = Math.min(ancho - 1, x + r);
      const c = caja(cuenta, xa, ya, xb, yb);
      const fondo = c > 0 ? caja(suma, xa, ya, xb, yb) / c : 255;
      const v = (gris[y * ancho + x] * 255) / Math.max(1, fondo);
      plano[y * ancho + x] = v > 255 ? 255 : v;
    }
  }
  return plano;
}

/**
 * El contraste por franjas horizontales de `franja` píxeles, con paso suave
 * entre una y otra: una zona desteñida queda tan oscura como una nítida. Una
 * franja sin tinta no se estira más de seis veces (no inventa ruido).
 * @param {Uint8Array} gris
 * @param {number} ancho
 * @param {number} alto
 * @param {{ franja?: number }} [o]
 * @returns {Uint8Array}
 */
export function estirarPorFranjas(gris, ancho, alto, { franja = 120 } = {}) {
  const n = Math.max(1, Math.round(alto / Math.max(1, franja)));
  const centros = [];
  const bajos = [];
  const altos = [];
  for (let k = 0; k < n; k++) {
    const y0 = Math.floor((k * alto) / n);
    const y1 = Math.floor(((k + 1) * alto) / n);
    const { bajo, alto: claro } = rangoDeLuz(gris.subarray(y0 * ancho, y1 * ancho));
    centros.push((y0 + y1) / 2);
    bajos.push(claro - bajo < 40 ? Math.max(0, claro - 40) : bajo);
    altos.push(claro);
  }
  const salida = new Uint8Array(gris.length);
  let k = 0;
  for (let y = 0; y < alto; y++) {
    while (k < n - 1 && centros[k + 1] < y) k++;
    let bajo = bajos[k];
    let claro = altos[k];
    if (y > centros[k] && k < n - 1) {
      const f = (y - centros[k]) / (centros[k + 1] - centros[k]);
      bajo += f * (bajos[k + 1] - bajos[k]);
      claro += f * (altos[k + 1] - altos[k]);
    }
    const rango = Math.max(1, claro - bajo);
    for (let x = 0; x < ancho; x++) {
      const i = y * ancho + x;
      const v = ((gris[i] - bajo) * 255) / rango;
      salida[i] = v < 0 ? 0 : v > 255 ? 255 : v;
    }
  }
  return salida;
}

/** Parte de cada lado donde se busca el fondo que asoma junto al papel. */
const ORILLA_MAXIMA = 0.2;
/** Una orilla es fondo si al menos esta parte de ella es oscura. */
const ORILLA_OSCURA = 0.35;

/**
 * El fondo que asoma a los lados del papel: la mesa o la tela que el recorte
 * dejó, oscura y moteada. Moteada, sus manchas son chicas y
 * `trazosQueEstorban()` no la ve; pero confunde al lector, que toma la
 * orilla por letras y pierde las líneas que la tocan. Por franjas de dos
 * letras de alto, desde cada borde: el tramo más ancho cuya parte oscura
 * pasa de `ORILLA_OSCURA`, hasta la primera columna limpia. Una letra cerca
 * del borde no llega a esa parte (la franja es más alta que ella) y una
 * más angosta que una letra tampoco se toca.
 * 1 = fondo.
 * @param {Uint8Array} gris - ya estirado (la tinta, bajo 128).
 * @param {number} ancho
 * @param {number} alto
 * @param {number} letra
 * @returns {{ mascara: Uint8Array, columnas: number }}
 */
export function fondoEnLaOrilla(gris, ancho, alto, letra) {
  const mascara = new Uint8Array(ancho * alto);
  const franja = Math.max(8, Math.round(letra * 2));
  const tope = Math.floor(ancho * ORILLA_MAXIMA);
  let columnas = 0;
  for (let y0 = 0; y0 < alto; y0 += franja) {
    const y1 = Math.min(alto, y0 + franja);
    for (const lado of [0, 1]) {
      const xDe = j => (lado === 0 ? j : ancho - 1 - j);
      const oscuras = [];
      for (let j = 0; j < tope; j++) {
        let c = 0;
        for (let y = y0; y < y1; y++) if (gris[y * ancho + xDe(j)] < 128) c++;
        oscuras.push(c / (y1 - y0));
      }
      let suma = 0;
      let hasta = -1;
      oscuras.forEach((v, j) => {
        suma += v;
        if (v > 0 && suma / (j + 1) >= ORILLA_OSCURA) hasta = j;
      });
      if (hasta < 0) continue;
      while (hasta < tope && oscuras[hasta] > 0) hasta++;
      // Más angosto que una letra: es la primera letra de la línea, no fondo.
      if (hasta < letra) continue;
      columnas += hasta;
      for (let y = y0; y < y1; y++) for (let j = 0; j < hasta; j++) mascara[y * ancho + xDe(j)] = 1;
    }
  }
  return { mascara, columnas };
}

/**
 * Los pasos 6 a 9 en orden, sobre el gris del papel ya recortado.
 * @param {Uint8Array} gris
 * @param {number} ancho
 * @param {number} alto
 * @returns {{ gris: Uint8Array, letra: number, borradas: number }}
 */
export function limpiarParaLeer(gris, ancho, alto) {
  const tinta = tintaLocal(gris, ancho, alto);
  const { mascara, letra, borradas } = trazosQueEstorban(tinta, ancho, alto);
  const plano = aplanarLuz(gris, ancho, alto, tinta);
  if (borradas) for (let i = 0; i < plano.length; i++) if (mascara[i]) plano[i] = 255;
  const franja = Math.max(60, letra * 6);
  const salida = estirarPorFranjas(plano, ancho, alto, { franja });
  // El fondo de la orilla también fija el negro de su franja: sin él, la
  // tinta desteñida de esa franja sale más oscura.
  const orilla = fondoEnLaOrilla(salida, ancho, alto, letra);
  if (!orilla.columnas) return { gris: salida, letra, borradas };
  for (let i = 0; i < plano.length; i++) if (orilla.mascara[i]) plano[i] = 255;
  return { gris: estirarPorFranjas(plano, ancho, alto, { franja }), letra, borradas: borradas + 1 };
}

/** Alto de un trozo, en letras: unas diez líneas de un tiquete. */
export const TROZO_EN_LETRAS = 28;

/**
 * Dónde cortar una página larga en trozos para leerlos uno por uno. Leído
 * entero, un tiquete largo confunde al lector: el QR, el CUFE y un trazo
 * de esfero le desordenan las líneas y pierde el encabezado desteñido, que
 * leído solo sale limpio. Se corta en la fila más limpia (menos tinta, sin
 * contar las orillas) cerca de cada `TROZO_EN_LETRAS` letras de alto, para
 * no partir una línea. Una página corta queda en un solo trozo.
 * @param {Uint8Array} gris - ya limpio (la tinta, bajo 128).
 * @param {number} ancho
 * @param {number} alto
 * @param {number} letra
 * @returns {Array<[number, number]>} pares [desde, hasta) de filas.
 */
export function trozosParaLeer(gris, ancho, alto, letra) {
  const largo = Math.max(1, Math.round(letra * TROZO_EN_LETRAS));
  if (alto < largo * 1.5) return [[0, alto]];
  const x0 = Math.floor(ancho * 0.08);
  const x1 = Math.ceil(ancho * 0.92);
  const tinta = new Uint32Array(alto);
  for (let y = 0; y < alto; y++) {
    let c = 0;
    for (let x = x0; x < x1; x++) if (gris[y * ancho + x] < 128) c++;
    tinta[y] = c;
  }
  const trozos = [];
  let desde = 0;
  while (alto - desde > largo * 1.5) {
    const centro = desde + largo;
    const margen = Math.round(largo / 3);
    let corte = centro;
    for (let d = 0; d <= margen; d++) {
      for (const y of [centro - d, centro + d]) if (y > desde && y < alto && tinta[y] < tinta[corte]) corte = y;
      if (tinta[corte] === 0) break;
    }
    trozos.push([desde, corte]);
    desde = corte;
  }
  trozos.push([desde, alto]);
  return trozos;
}

/** Hasta cuántos grados se endereza un trozo, y desde cuántos vale la pena. */
export const INCLINACION_MAXIMA = 8;
export const INCLINACION_MINIMA = 0.75;

/**
 * Cuántos grados está inclinado el texto de un trozo: el ángulo en que sus
 * líneas, proyectadas de lado, quedan más apretadas (suma de cuadrados de
 * la tinta por fila). Solo cuenta el centro (60 % del ancho): las orillas
 * traen fondo. Positivo: las líneas bajan hacia la derecha. Se mide por
 * trozo porque un papel doblado no tiene una sola inclinación.
 * @param {Uint8Array} gris - ya limpio (la tinta, bajo 128).
 * @param {number} ancho
 * @param {number} alto
 * @returns {number} grados, en pasos de 0,25.
 */
export function inclinacion(gris, ancho, alto) {
  const x0 = Math.floor(ancho * 0.2);
  const x1 = Math.ceil(ancho * 0.8);
  const xs = [];
  const ys = [];
  for (let y = 0; y < alto; y++) {
    for (let x = x0; x < x1; x += 2) if (gris[y * ancho + x] < 128) { xs.push(x - x0); ys.push(y); }
  }
  if (xs.length < 50) return 0;
  const largo = alto + (x1 - x0) + 2;
  const filas = new Float64Array(largo * 2);
  const medir = (grados) => {
    const r = (grados * Math.PI) / 180;
    const co = Math.cos(r);
    const si = Math.sin(r);
    filas.fill(0);
    for (let i = 0; i < xs.length; i++) filas[Math.round(ys[i] * co - xs[i] * si) + largo]++;
    let v = 0;
    for (let i = 0; i < filas.length; i++) v += filas[i] * filas[i];
    return v;
  };
  let mejor = 0;
  let mejorV = medir(0);
  for (let g = -INCLINACION_MAXIMA; g <= INCLINACION_MAXIMA; g += 0.25) {
    const v = medir(g);
    if (v > mejorV * 1.0001) { mejorV = v; mejor = g; }
  }
  return mejor;
}

/**
 * Cómo le pide el motor a Tesseract que ordene la página: un tiquete
 * (angosto y largo) es una sola columna (modo 4); lo demás, automático (3).
 * @param {number} ancho
 * @param {number} alto
 * @returns {'3'|'4'}
 */
export function modoDePagina(ancho, alto) {
  return alto >= ancho * 1.8 ? '4' : '3';
}

/** Altura de letra (en píxeles de tinta conexa) con la que Tesseract lee mejor un tiquete. */
export const LETRA_IDEAL = 21;
/** Nunca se agranda el papel más que esto para llegar a la letra ideal. */
export const AGRANDAR_LETRA_MAXIMO = 2;

/**
 * Cuánto agrandar el papel para que la letra llegue a `LETRA_IDEAL`, sin
 * pasar de `AGRANDAR_LETRA_MAXIMO` ni de `LADO_MAXIMO`. 1 si ya alcanza.
 * Con el tiquete de la notaría (letra de 14 px) leyó bien a 1,5 y mal a 1 y a 2.
 * @param {number} letra
 * @param {number} ladoLargo
 * @returns {number}
 */
export function escalaPorLetra(letra, ladoLargo) {
  if (!(letra > 0) || !(ladoLargo > 0) || letra >= LETRA_IDEAL) return 1;
  const f = Math.min(AGRANDAR_LETRA_MAXIMO, LETRA_IDEAL / letra, LADO_MAXIMO / ladoLargo);
  return f > 1.05 ? Math.round(f * 100) / 100 : 1;
}
