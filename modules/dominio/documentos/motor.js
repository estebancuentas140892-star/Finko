/**
 * documentos/motor.js - el motor del lector de documentos (ADR 228).
 *
 * Convierte una foto o un PDF en texto, dentro del teléfono:
 *
 * - **Foto**: se abre respetando la orientación de la cámara, se lleva al
 *   tamaño que dice `imagen.js`, se pasa a gris con el contraste estirado y
 *   ahí se busca el QR. Para el OCR (LEC.6a) se recorta el papel y se limpia
 *   (`limpiarParaLeer`: sombras, tinta desteñida, trazos); Tesseract.js la
 *   lee en su propio Web Worker (la pantalla no se congela).
 * - **PDF**: pdf.js saca el texto que el PDF trae adentro (una factura
 *   electrónica lo trae: no hace falta OCR y no hay errores de lectura). Si no
 *   trae texto (un PDF escaneado), sus primeras páginas se dibujan y van al OCR.
 * - **QR**: se busca en la imagen con jsQR, en otro worker. Lo que diga se
 *   devuelve tal cual; interpretarlo es de `logic.js`.
 *
 * Nada se carga al abrir Finko: las librerías de `vendor/` llegan con
 * `import()` o como worker la primera vez que alguien escanea, y el service
 * worker las guarda en su caché propio (`fk-lector-*`). Después funciona sin
 * internet.
 *
 * **Con IA (LEC.8, ADR 241)**: si hay internet, con cuenta o sin ella, la
 * foto se manda a la función `leer-recibo` de
 * Supabase, que la lee con un modelo de visión abierto. Si eso falla por
 * cualquier motivo, se lee aquí con Tesseract. Un PDF nunca sale del teléfono.
 *
 * Errores: toda falla sale como `ErrorLector` con un `codigo` que la vista
 * traduce a una frase (`formato`, `grande`, `pdf-clave`, `sin-red`, `tiempo`,
 * `cancelado`, `motor`).
 */

import {
  tamanoParaLeer, aGrises, rangoDeLuz, estirarContraste, evaluarCalidad, zonaDelPapel, limpiarParaLeer, modoDePagina,
  escalaPorLetra, trozosParaLeer, inclinacion, INCLINACION_MINIMA,
} from './imagen.js';
import { leerReciboEnLaNube } from '../../infra/nube.js';

// ── RUTAS ────────────────────────────────────────────────────────

// La base pasa por una variable a propósito: Vite (el de las pruebas) reescribe el
// patrón literal `new URL('...', import.meta.url)` y perdía la carpeta vendor/.
const _AQUI = import.meta.url;
const _VENDOR = new URL('../../../vendor/', _AQUI).href;

/** Dónde vive cada pieza. `core` y `lang` sin barra final: Tesseract.js la agrega. */
export const RUTAS_LECTOR = Object.freeze({
  tesseract: new URL('ocr/tesseract.esm.min.js', _VENDOR).href,
  worker: new URL('ocr/worker.min.js', _VENDOR).href,
  core: new URL('ocr/core', _VENDOR).href,
  lang: new URL('ocr/lang', _VENDOR).href,
  idioma: new URL('ocr/lang/spa.traineddata.gz', _VENDOR).href,
  pdf: new URL('pdf/pdf.min.mjs', _VENDOR).href,
  pdfWorker: new URL('pdf/pdf.worker.min.mjs', _VENDOR).href,
  qrWorker: new URL('./qr-worker.js', _AQUI).href,
});

// ── LÍMITES ──────────────────────────────────────────────────────

/** Tamaño máximo de un archivo para leer. Una foto de 12 MP pesa 3 a 6 MB. */
export const MAX_BYTES = 15 * 1024 * 1024;
/** Páginas de un PDF que se leen: un recibo o una factura caben en pocas. */
export const MAX_PAGINAS_PDF = 3;

/**
 * Hasta cuántas páginas se leen las filas de un PDF con texto: un extracto
 * del banco (ADR 264) trae los movimientos de varios meses. Sacar el texto
 * de una página es rápido; solo se dibuja la primera.
 */
export const MAX_PAGINAS_EXTRACTO = 40;
/** Tiempo máximo de lectura de una página antes de rendirse. */
export const TIEMPO_MAXIMO_MS = 90_000;
/** LEC.8: si la IA no contesta en este tiempo, lee Tesseract. */
export const TIEMPO_IA_MS = 25_000;
/** El worker del OCR se cierra tras este tiempo sin uso, para liberar memoria. */
export const CIERRE_POR_INACTIVIDAD_MS = 120_000;
/** Lado largo de la vista previa. */
const LADO_VISTA = 720;
/** Lado largo de una foto guardada en el teléfono (ADR 228 D10). */
export const LADO_GUARDADO = 1600;
/** Calidad JPEG de una foto guardada: el texto se sigue leyendo bien. */
const CALIDAD_GUARDADO = 0.8;
/** Mínimo de letras y dígitos para dar por bueno el texto de un PDF. */
const MIN_CARACTERES_PDF = 20;

/** Una falla del lector, con un código que la vista traduce. */
export class ErrorLector extends Error {
  /**
   * @param {'formato'|'grande'|'pdf-clave'|'sin-red'|'tiempo'|'cancelado'|'motor'} codigo
   * @param {string} [mensaje]
   */
  constructor(codigo, mensaje = codigo) {
    super(mensaje);
    this.name = 'ErrorLector';
    this.codigo = codigo;
  }
}

// ── PURAS ────────────────────────────────────────────────────────

/**
 * Qué clase de archivo es, por su tipo MIME o, si no lo trae, por su nombre.
 *
 * @param {{ type?: string, name?: string }} archivo
 * @returns {'imagen'|'pdf'|null}
 */
export function claseDeArchivo(archivo) {
  const tipo = String(archivo?.type ?? '').toLowerCase();
  const nombre = String(archivo?.name ?? '').toLowerCase();
  if (tipo === 'application/pdf' || (!tipo && nombre.endsWith('.pdf'))) return 'pdf';
  if (tipo.startsWith('image/') || (!tipo && /\.(jpe?g|png|webp|gif|bmp|heic|heif)$/.test(nombre))) return 'imagen';
  return null;
}

/**
 * El nombre con que se descarga un documento guardado: el del archivo, con la
 * extensión de lo que de verdad se guardó.
 *
 * @param {string} nombre
 * @param {'jpg'|'pdf'|string} extension
 * @returns {string}
 */
export function nombreParaGuardar(nombre, extension) {
  const base = String(nombre ?? '').split(/[\\/]/).pop().replace(/\.[^.]*$/, '').trim();
  return `${base || 'documento'}.${extension}`;
}

/**
 * Arma las filas de una página de PDF a partir de los trozos de texto de
 * pdf.js. Un PDF no guarda líneas: guarda trozos con su posición. Los que
 * comparten altura son una fila (el rótulo "TOTAL" y su valor, aunque estén
 * en columnas distintas); se ordenan de arriba abajo y cada fila de izquierda
 * a derecha. Cada trozo conserva su `x`: el extracto del banco (ADR 264) la
 * usa para saber qué texto sigue en la misma columna en la fila de abajo.
 *
 * @param {Array<{ str?: string, transform?: number[], height?: number }>} items
 * @returns {Array<Array<{ texto: string, x: number }>>}
 */
export function filasDeTextoPdf(items) {
  const trozos = (Array.isArray(items) ? items : [])
    .filter(it => it && typeof it.str === 'string' && it.str.trim() !== '' && Array.isArray(it.transform))
    .map(it => ({ texto: it.str.trim().replace(/\s+/g, ' '), x: Number(it.transform[4]) || 0, y: Number(it.transform[5]) || 0, alto: Math.abs(Number(it.height) || Number(it.transform[3]) || 8) }))
    .sort((a, b) => b.y - a.y || a.x - b.x);
  const filas = [];
  for (const t of trozos) {
    const ultima = filas.at(-1);
    if (ultima && Math.abs(ultima.y - t.y) <= Math.max(2, Math.min(ultima.alto, t.alto) * 0.5)) {
      ultima.trozos.push(t);
    } else {
      filas.push({ y: t.y, alto: t.alto, trozos: [t] });
    }
  }
  return filas.map(l => l.trozos.sort((a, b) => a.x - b.x).map(t => ({ texto: t.texto, x: Math.round(t.x) })));
}

/**
 * Las líneas de texto de una página de PDF: cada fila de `filasDeTextoPdf()`
 * con sus trozos unidos por un espacio.
 *
 * @param {Array<{ str?: string, transform?: number[], height?: number }>} items
 * @returns {string[]}
 */
export function lineasDeTextoPdf(items) {
  return filasDeTextoPdf(items).map(f => f.map(t => t.texto).join(' ').replace(/\s+/g, ' ').trim());
}

/**
 * Cuántas letras y dígitos hay en un texto (lo que no es espacio ni signo).
 * @param {string} texto
 * @returns {number}
 */
export function caracteresUtiles(texto) {
  return (String(texto ?? '').match(/[\p{L}\p{N}]/gu) ?? []).length;
}

/**
 * La etapa visible de un mensaje de progreso de Tesseract.js.
 * @param {{ status?: string, progress?: number }} m
 * @returns {{ etapa: 'preparando'|'leyendo', avance: number }}
 */
export function progresoDeTesseract(m) {
  const avance = Math.max(0, Math.min(1, Number(m?.progress) || 0));
  return { etapa: m?.status === 'recognizing text' ? 'leyendo' : 'preparando', avance };
}

// ── EL WORKER DEL OCR ────────────────────────────────────────────

/** @type {Promise<any>|null} */
let _ocr = null;
let _alProgreso = null;
let _cierre = null;

function _programarCierre() {
  clearTimeout(_cierre);
  _cierre = setTimeout(() => { cerrarLector(); }, CIERRE_POR_INACTIVIDAD_MS);
}

function _obtenerOcr() {
  if (_ocr) return _ocr;
  _ocr = (async () => {
    let modulo;
    try {
      modulo = await import(RUTAS_LECTOR.tesseract);
    } catch (e) {
      throw new ErrorLector(navigator.onLine === false ? 'sin-red' : 'motor', String(e?.message ?? e));
    }
    const { createWorker } = modulo.default ?? modulo;
    try {
      const w = await createWorker('spa', 1, {
        workerPath: RUTAS_LECTOR.worker,
        corePath: RUTAS_LECTOR.core,
        langPath: RUTAS_LECTOR.lang,
        // La CSP solo deja workers del mismo origen (`worker-src 'self'`).
        workerBlobURL: false,
        // El idioma lo guarda el service worker; Tesseract no hace otra copia.
        cacheMethod: 'none',
        logger: m => _alProgreso?.(progresoDeTesseract(m)),
        errorHandler: () => {},
      });
      // Conserva los espacios entre columnas: "TOTAL      $33.100".
      await w.setParameters({ preserve_interword_spaces: '1' });
      return w;
    } catch (e) {
      throw new ErrorLector(navigator.onLine === false ? 'sin-red' : 'motor', String(e?.message ?? e));
    }
  })();
  _ocr.catch(() => { _ocr = null; });
  return _ocr;
}

/** Cierra el worker del OCR y libera su memoria. Se vuelve a abrir solo. */
export async function cerrarLector() {
  clearTimeout(_cierre);
  const p = _ocr;
  _ocr = null;
  if (!p) return;
  try {
    const w = await p;
    await w.terminate();
  } catch {
    // ya estaba caído: nada que cerrar
  }
}

/**
 * true si los archivos del lector ya están guardados en el teléfono (no hará
 * falta internet para leer). Mira el archivo más pesado: el idioma.
 * @returns {Promise<boolean>}
 */
export async function lectorDescargado() {
  try {
    if (typeof caches === 'undefined') return false;
    return Boolean(await caches.match(RUTAS_LECTOR.idioma));
  } catch {
    return false;
  }
}

function _conTiempo(promesa, ms, alVencer) {
  let t;
  const vence = new Promise((_, rechazar) => {
    t = setTimeout(() => { alVencer?.(); rechazar(new ErrorLector('tiempo')); }, ms);
  });
  return Promise.race([promesa, vence]).finally(() => clearTimeout(t));
}

async function _ocrDeCanvas(canvas, alProgreso, senal, { modo = '3' } = {}) {
  if (senal?.aborted) throw new ErrorLector('cancelado');
  const w = await _obtenerOcr();
  _alProgreso = alProgreso;
  try {
    // LEC.6a: un tiquete se lee como una sola columna (`modoDePagina`).
    await w.setParameters({ tessedit_pageseg_mode: modo });
    const lectura = _conTiempo(w.recognize(canvas, { rotateAuto: true }), TIEMPO_MAXIMO_MS, () => { cerrarLector(); });
    const cancelar = new Promise((_, rechazar) => {
      senal?.addEventListener('abort', () => { cerrarLector(); rechazar(new ErrorLector('cancelado')); }, { once: true });
    });
    const { data } = await Promise.race([lectura, cancelar]);
    return { texto: String(data?.text ?? ''), confianza: Math.round(Number(data?.confidence) || 0) };
  } catch (e) {
    if (e instanceof ErrorLector) throw e;
    cerrarLector();
    throw new ErrorLector('motor', String(e?.message ?? e));
  } finally {
    _alProgreso = null;
    _programarCierre();
  }
}

// ── QR ───────────────────────────────────────────────────────────

/**
 * Busca un QR en los píxeles del canvas, en un worker aparte. null si no hay
 * o si el worker no responde a tiempo.
 * @param {HTMLCanvasElement} canvas
 * @returns {Promise<string|null>}
 */
async function _buscarQr(canvas) {
  if (typeof Worker === 'undefined') return null;
  let w;
  try {
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    const img = ctx.getImageData(0, 0, canvas.width, canvas.height);
    w = new Worker(RUTAS_LECTOR.qrWorker);
    const respuesta = new Promise((resolver) => {
      w.onmessage = e => resolver(e.data?.texto ?? null);
      w.onerror = () => resolver(null);
    });
    w.postMessage({ id: 1, datos: img.data.buffer, ancho: img.width, alto: img.height }, [img.data.buffer]);
    return await _conTiempo(respuesta, 8000).catch(() => null);
  } catch {
    return null;
  } finally {
    w?.terminate();
  }
}

// ── IMAGEN ───────────────────────────────────────────────────────

function _leerComoDataUrl(archivo) {
  return new Promise((resolver, rechazar) => {
    const r = new FileReader();
    r.onload = () => resolver(String(r.result));
    r.onerror = () => rechazar(r.error);
    r.readAsDataURL(archivo);
  });
}

/** Abre la foto con la orientación que guardó la cámara. */
async function _abrirImagen(archivo) {
  if (typeof createImageBitmap === 'function') {
    try {
      return await createImageBitmap(archivo, { imageOrientation: 'from-image' });
    } catch {
      // Safari viejo o un formato que solo entiende <img>: sigue abajo.
    }
  }
  try {
    const img = new Image();
    img.src = await _leerComoDataUrl(archivo);
    await img.decode();
    return img;
  } catch {
    throw new ErrorLector('formato');
  }
}

function _dimensiones(fuente) {
  return {
    ancho: fuente.naturalWidth || fuente.width || 0,
    alto: fuente.naturalHeight || fuente.height || 0,
  };
}

function _canvas(ancho, alto) {
  const c = document.createElement('canvas');
  c.width = ancho;
  c.height = alto;
  return c;
}

/** Vista previa liviana (JPEG en data:, que la CSP ya permite). */
function _vistaPrevia(fuente) {
  const { ancho, alto } = _dimensiones(fuente);
  const f = Math.min(1, LADO_VISTA / Math.max(ancho, alto, 1));
  const c = _canvas(Math.max(1, Math.round(ancho * f)), Math.max(1, Math.round(alto * f)));
  c.getContext('2d').drawImage(fuente, 0, 0, c.width, c.height);
  const url = c.toDataURL('image/jpeg', 0.8);
  c.width = 0;
  c.height = 0;
  return url;
}

/**
 * Lleva la imagen al tamaño de lectura, en gris y con el contraste estirado,
 * y mide su calidad.
 */
function _prepararParaLeer(fuente) {
  const original = _dimensiones(fuente);
  const { ancho, alto } = tamanoParaLeer(original.ancho, original.alto);
  const c = _canvas(ancho, alto);
  const ctx = c.getContext('2d', { willReadFrequently: true });
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(fuente, 0, 0, ancho, alto);
  const img = ctx.getImageData(0, 0, ancho, alto);
  const gris = aGrises(img.data);
  const calidad = evaluarCalidad({ gris, ancho, alto, ladoOriginal: Math.max(original.ancho, original.alto) });
  estirarContraste(img.data, gris, rangoDeLuz(gris));
  ctx.putImageData(img, 0, 0);
  return { canvas: c, calidad, gris, ancho, alto };
}

/**
 * LEC.6a: el papel recortado (si la foto trae fondo) y limpio, en un canvas
 * propio para el OCR. Se dibuja otra vez desde la foto original: recortar
 * el canvas ya achicado perdería detalle.
 * @returns {{ canvas: HTMLCanvasElement, modo: '3'|'4', trozos: Array<[number, number]> }}
 */
function _limpiarParaOcr(fuente, { gris, ancho, alto }) {
  const original = _dimensiones(fuente);
  const zona = zonaDelPapel(gris, ancho, alto);
  const f = original.ancho / ancho;
  const sx = zona ? Math.round(zona.x * f) : 0;
  const sy = zona ? Math.round(zona.y * f) : 0;
  const sw = zona ? Math.min(original.ancho - sx, Math.round(zona.ancho * f)) : original.ancho;
  const sh = zona ? Math.min(original.alto - sy, Math.round(zona.alto * f)) : original.alto;
  const dibujar = (ancho2, alto2) => {
    const c = _canvas(ancho2, alto2);
    const ctx = c.getContext('2d', { willReadFrequently: true });
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(fuente, sx, sy, sw, sh, 0, 0, ancho2, alto2);
    const img = ctx.getImageData(0, 0, ancho2, alto2);
    return { c, ctx, img, limpio: limpiarParaLeer(aGrises(img.data), ancho2, alto2) };
  };
  let medida = tamanoParaLeer(sw, sh);
  let hecho = dibujar(medida.ancho, medida.alto);
  // Letra chica (un tiquete angosto): se agranda y se limpia otra vez.
  const e = escalaPorLetra(hecho.limpio.letra, Math.max(medida.ancho, medida.alto));
  if (e > 1) {
    _soltar(hecho.c);
    medida = { ancho: Math.round(medida.ancho * e), alto: Math.round(medida.alto * e) };
    hecho = dibujar(medida.ancho, medida.alto);
  }
  const { c, ctx, img } = hecho;
  const limpio = hecho.limpio.gris;
  for (let i = 0, j = 0; j < limpio.length; i += 4, j++) {
    img.data[i] = limpio[j];
    img.data[i + 1] = limpio[j];
    img.data[i + 2] = limpio[j];
    img.data[i + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  return {
    canvas: c,
    modo: modoDePagina(medida.ancho, medida.alto),
    trozos: trozosParaLeer(limpio, medida.ancho, medida.alto, hecho.limpio.letra),
  };
}

/**
 * Un trozo de la página en su propio canvas, enderezado si su texto viene
 * inclinado (`inclinacion`): el lector pierde letras en líneas torcidas.
 */
function _enderezado(canvas, y0, y1) {
  const ancho = canvas.width;
  const alto = y1 - y0;
  const trozo = _canvas(ancho, alto);
  const ctx = trozo.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(canvas, 0, y0, ancho, alto, 0, 0, ancho, alto);
  const grados = inclinacion(aGrises(ctx.getImageData(0, 0, ancho, alto).data), ancho, alto);
  if (Math.abs(grados) < INCLINACION_MINIMA) return trozo;
  const derecho = _canvas(ancho, alto);
  const c2 = derecho.getContext('2d');
  c2.fillStyle = '#fff';
  c2.fillRect(0, 0, ancho, alto);
  c2.translate(ancho / 2, alto / 2);
  c2.rotate((-grados * Math.PI) / 180);
  c2.drawImage(trozo, -ancho / 2, -alto / 2);
  _soltar(trozo);
  return derecho;
}

/**
 * Lee la página trozo por trozo (`trozosParaLeer`) y une el texto. La
 * confianza es la de cada trozo, pesada por su alto; el avance sigue de
 * corrido de un trozo al siguiente.
 */
async function _ocrPorTrozos({ canvas, modo, trozos }, alProgreso, senal) {
  if (trozos.length <= 1) return _ocrDeCanvas(canvas, alProgreso, senal, { modo });
  const textos = [];
  let peso = 0;
  for (let n = 0; n < trozos.length; n++) {
    const [y0, y1] = trozos[n];
    const trozo = _enderezado(canvas, y0, y1);
    try {
      const avance = p => alProgreso?.({ ...p, avance: p.etapa === 'leyendo' ? (n + p.avance) / trozos.length : p.avance });
      const r = await _ocrDeCanvas(trozo, avance, senal, { modo });
      textos.push(r.texto.replace(/\n+$/, ''));
      peso += r.confianza * (y1 - y0);
    } finally {
      _soltar(trozo);
    }
  }
  return { texto: `${textos.join('\n')}\n`, confianza: Math.round(peso / Math.max(1, canvas.height)) };
}

function _soltar(canvas) {
  if (!canvas) return;
  canvas.width = 0;
  canvas.height = 0;
}

/** La foto en color, al tamaño en que se guarda: basta para leerla y pesa poco. */
function _fotoParaLaNube(fuente) {
  const { ancho, alto } = _dimensiones(fuente);
  const f = Math.min(1, LADO_GUARDADO / Math.max(ancho, alto, 1));
  const c = _canvas(Math.max(1, Math.round(ancho * f)), Math.max(1, Math.round(alto * f)));
  c.getContext('2d').drawImage(fuente, 0, 0, c.width, c.height);
  const url = c.toDataURL('image/jpeg', 0.85);
  _soltar(c);
  return url;
}

/**
 * LEC.8: por qué la IA no leyó, para avisarlo en la hoja. Desde el
 * 2026-12-19 no hace falta cuenta: Finko pide su propia sesión anónima
 * (`sesionParaLeer()`), así que solo falta internet.
 * @param {{ enLinea: boolean }} estado
 * @returns {'sin-red'|null}
 */
export function motivoSinIa({ enLinea }) {
  return enLinea === true ? null : 'sin-red';
}

/**
 * El texto que leyó la IA, o el motivo por el que no se pudo (y entonces
 * lee Tesseract): 'sin-red' o 'fallo'.
 * @returns {Promise<{ texto: string|null, sinIa: string|null }>}
 */
async function _textoDeLaNube(fuente, alProgreso, senal) {
  const motivo = motivoSinIa({ enLinea: navigator.onLine });
  if (motivo) return { texto: null, sinIa: motivo };
  alProgreso?.({ etapa: 'leyendo-ia', avance: 0 });
  try {
    const texto = await _conTiempo(leerReciboEnLaNube(_fotoParaLaNube(fuente), { senal }), TIEMPO_IA_MS);
    return { texto, sinIa: null };
  } catch {
    if (senal?.aborted) throw new ErrorLector('cancelado');
    return { texto: null, sinIa: navigator.onLine ? 'fallo' : 'sin-red' };
  }
}

async function _leerImagen(archivo, alProgreso, senal) {
  alProgreso?.({ etapa: 'abriendo', avance: 0 });
  const fuente = await _abrirImagen(archivo);
  const { ancho, alto } = _dimensiones(fuente);
  if (!(ancho > 0 && alto > 0)) throw new ErrorLector('formato');
  const vista = _vistaPrevia(fuente);
  alProgreso?.({ etapa: 'preparando', avance: 0, vista });
  // Un respiro para que "Preparando" se pinte antes del trabajo pesado.
  await new Promise(r => setTimeout(r, 0));
  const preparado = _prepararParaLeer(fuente);
  let limpio = null;
  try {
    const qr = await _buscarQr(preparado.canvas);
    const { texto: deLaNube, sinIa } = await _textoDeLaNube(fuente, alProgreso, senal);
    if (deLaNube) {
      return { fuente: 'imagen', lector: 'ia', texto: deLaNube, confianza: null, qr, vista, calidad: preparado.calidad, paginas: 1 };
    }
    limpio = _limpiarParaOcr(fuente, preparado);
    fuente.close?.();
    _soltar(preparado.canvas);
    const { texto, confianza } = await _ocrPorTrozos(limpio, alProgreso, senal);
    return { fuente: 'imagen', lector: 'telefono', sinIa, texto, confianza, qr, vista, calidad: preparado.calidad, paginas: 1 };
  } finally {
    fuente.close?.();
    _soltar(preparado.canvas);
    _soltar(limpio?.canvas);
  }
}

// ── PDF ──────────────────────────────────────────────────────────

let _pdfjs = null;

async function _cargarPdfjs() {
  if (!_pdfjs) {
    _pdfjs = import(RUTAS_LECTOR.pdf).then((m) => {
      m.GlobalWorkerOptions.workerSrc = RUTAS_LECTOR.pdfWorker;
      return m;
    });
    _pdfjs.catch(() => { _pdfjs = null; });
  }
  try {
    return await _pdfjs;
  } catch (e) {
    throw new ErrorLector(navigator.onLine === false ? 'sin-red' : 'motor', String(e?.message ?? e));
  }
}

/** Dibuja una página del PDF a la escala que deja su lado largo cerca del de lectura. */
async function _dibujarPagina(pagina) {
  const base = pagina.getViewport({ scale: 1 });
  const escala = Math.min(4, 2000 / Math.max(base.width, base.height, 1));
  const viewport = pagina.getViewport({ scale: escala });
  const c = _canvas(Math.round(viewport.width), Math.round(viewport.height));
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, c.width, c.height);
  await pagina.render({ canvas: c, viewport }).promise;
  return c;
}

async function _leerPdf(archivo, alProgreso, senal) {
  alProgreso?.({ etapa: 'abriendo', avance: 0 });
  const pdfjs = await _cargarPdfjs();
  let doc;
  try {
    doc = await pdfjs.getDocument({ data: new Uint8Array(await archivo.arrayBuffer()), useSystemFonts: false, enableXfa: false }).promise;
  } catch (e) {
    if (e?.name === 'PasswordException') throw new ErrorLector('pdf-clave');
    throw new ErrorLector('formato', String(e?.message ?? e));
  }
  try {
    const paginas = Math.min(doc.numPages, MAX_PAGINAS_PDF);
    const textos = [];
    const filas = [];
    for (let n = 1; n <= Math.min(doc.numPages, MAX_PAGINAS_EXTRACTO); n++) {
      if (senal?.aborted) throw new ErrorLector('cancelado');
      const pagina = await doc.getPage(n);
      const contenido = await pagina.getTextContent();
      const deLaPagina = filasDeTextoPdf(contenido.items);
      filas.push(...deLaPagina);
      if (n <= paginas) textos.push(deLaPagina.map(f => f.map(t => t.texto).join(' ')).join('\n'));
    }
    const texto = textos.join('\n\n').trim();
    const primera = await _dibujarPagina(await doc.getPage(1));
    const vista = _vistaPrevia(primera);
    alProgreso?.({ etapa: 'preparando', avance: 0, vista });
    try {
      const qr = await _buscarQr(primera);
      if (caracteresUtiles(texto) >= MIN_CARACTERES_PDF) {
        return { fuente: 'pdf-texto', texto, confianza: null, qr, vista, calidad: null, paginas, filas };
      }
      // PDF escaneado: sus páginas van al OCR, la primera ya dibujada.
      const lecturas = [];
      let calidad = null;
      for (let n = 1; n <= paginas; n++) {
        const lienzo = n === 1 ? primera : await _dibujarPagina(await doc.getPage(n));
        const preparado = _prepararParaLeer(lienzo);
        if (n !== 1) _soltar(lienzo);
        calidad ??= preparado.calidad;
        try {
          lecturas.push(await _ocrDeCanvas(preparado.canvas, p => alProgreso?.({ ...p, pagina: n, paginas }), senal));
        } finally {
          _soltar(preparado.canvas);
        }
      }
      const confianza = Math.round(lecturas.reduce((s, l) => s + l.confianza, 0) / Math.max(1, lecturas.length));
      return { fuente: 'pdf-imagen', lector: 'telefono', texto: lecturas.map(l => l.texto).join('\n\n'), confianza, qr, vista, calidad, paginas };
    } finally {
      _soltar(primera);
    }
  } finally {
    doc.destroy?.();
  }
}

// ── API ──────────────────────────────────────────────────────────

/**
 * El archivo como se guarda en el teléfono (ADR 228 D10): un PDF tal cual;
 * una foto, en JPEG de 1600 px de lado largo como mucho. Si comprimirla no la
 * aligera (una captura pequeña), queda la original.
 *
 * @param {File|Blob & { name?: string }} archivo
 * @returns {Promise<{ archivo: Blob, mime: string, nombre: string }>}
 */
export async function archivoParaGuardar(archivo) {
  const clase = claseDeArchivo(archivo);
  if (!clase) throw new ErrorLector('formato');
  if (clase === 'pdf') return { archivo, mime: 'application/pdf', nombre: nombreParaGuardar(archivo.name, 'pdf') };
  const fuente = await _abrirImagen(archivo);
  const { ancho, alto } = _dimensiones(fuente);
  if (!(ancho > 0 && alto > 0)) throw new ErrorLector('formato');
  const f = Math.min(1, LADO_GUARDADO / Math.max(ancho, alto));
  const c = _canvas(Math.max(1, Math.round(ancho * f)), Math.max(1, Math.round(alto * f)));
  try {
    const ctx = c.getContext('2d');
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(fuente, 0, 0, c.width, c.height);
    fuente.close?.();
    const jpeg = await new Promise(resolver => c.toBlob(resolver, 'image/jpeg', CALIDAD_GUARDADO));
    if (!jpeg) throw new ErrorLector('formato');
    const tipo = String(archivo.type ?? '').toLowerCase();
    const quedaOriginal = f === 1 && /^image\/(jpeg|png|webp)$/.test(tipo) && (archivo.size ?? Infinity) <= jpeg.size;
    return quedaOriginal
      ? { archivo, mime: tipo, nombre: nombreParaGuardar(archivo.name, tipo === 'image/jpeg' ? 'jpg' : tipo.slice(6)) }
      : { archivo: jpeg, mime: 'image/jpeg', nombre: nombreParaGuardar(archivo.name, 'jpg') };
  } finally {
    _soltar(c);
  }
}

/**
 * @typedef {Object} Lectura
 * @property {'imagen'|'pdf-texto'|'pdf-imagen'} fuente
 * @property {string} texto           Todo lo leído, línea por línea.
 * @property {number|null} confianza  0 a 100 según Tesseract; null si el texto vino del PDF.
 * @property {string|null} qr         Lo que dice el QR, si se encontró uno.
 * @property {string} vista           Vista previa (data: JPEG).
 * @property {ReturnType<typeof evaluarCalidad>|null} calidad
 * @property {number} paginas
 * @property {number} ms              Lo que tardó.
 */

/**
 * Lee una foto o un PDF. Nunca guarda nada. Solo una foto, con internet,
 * sale a la función `leer-recibo` (LEC.8); un PDF no sale nunca.
 *
 * @param {File|Blob} archivo
 * @param {{ alProgreso?: (p: { etapa: string, avance: number, pagina?: number, paginas?: number }) => void, senal?: AbortSignal }} [opciones]
 * @returns {Promise<Lectura>}
 */
export async function leerDocumento(archivo, { alProgreso, senal } = {}) {
  const clase = claseDeArchivo(archivo);
  if (!clase) throw new ErrorLector('formato');
  if ((archivo.size ?? 0) > MAX_BYTES) throw new ErrorLector('grande');
  const inicio = performance.now();
  const lectura = clase === 'pdf'
    ? await _leerPdf(archivo, alProgreso, senal)
    : await _leerImagen(archivo, alProgreso, senal);
  return { ...lectura, ms: Math.round(performance.now() - inicio) };
}
