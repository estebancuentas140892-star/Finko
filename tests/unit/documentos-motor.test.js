/**
 * documentos-motor.test.js - las piezas puras del motor del lector y sus
 * rechazos tempranos (ADR 228).
 *
 * Cubre:
 * - claseDeArchivo(): imagen, PDF o nada, por tipo o por nombre.
 * - lineasDeTextoPdf(): arma líneas con los trozos de pdf.js (el rótulo y su
 *   valor quedan juntos aunque estén en columnas).
 * - caracteresUtiles() y progresoDeTesseract().
 * - leerDocumento(): rechaza el formato y el tamaño antes de cargar nada.
 * - RUTAS_LECTOR: cada ruta apunta a un archivo que existe en `vendor/`.
 * - nombreParaGuardar() y archivoParaGuardar() (LEC.5a): el nombre con la
 *   extensión de lo guardado; un PDF va tal cual y otro archivo, no.
 *
 * La lectura de verdad (Tesseract, pdf.js, jsQR) corre en el navegador:
 * tests/e2e/escaner.test.js.
 */

import { describe, it, expect } from 'vitest';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  claseDeArchivo, lineasDeTextoPdf, caracteresUtiles, progresoDeTesseract,
  leerDocumento, ErrorLector, RUTAS_LECTOR, MAX_BYTES, nombreParaGuardar, archivoParaGuardar,
  motivoSinIa,
} from '../../modules/dominio/documentos/motor.js';

/** La ruta en disco de una URL del lector: `file:` en Node, o un origen http de mentira. */
const enDisco = (url) => {
  const u = new URL(url);
  return u.protocol === 'file:' ? fileURLToPath(u) : join(process.cwd(), u.pathname);
};

const trozo = (str, x, y, height = 10) => ({ str, transform: [1, 0, 0, height, x, y], height });

describe('claseDeArchivo()', () => {
  it('reconoce imagen y PDF por su tipo', () => {
    expect(claseDeArchivo({ type: 'image/jpeg' })).toBe('imagen');
    expect(claseDeArchivo({ type: 'image/png', name: 'x.png' })).toBe('imagen');
    expect(claseDeArchivo({ type: 'application/pdf' })).toBe('pdf');
  });

  it('sin tipo, decide por el nombre', () => {
    expect(claseDeArchivo({ type: '', name: 'Factura.PDF' })).toBe('pdf');
    expect(claseDeArchivo({ name: 'foto.heic' })).toBe('imagen');
  });

  it('cualquier otro archivo no se lee', () => {
    expect(claseDeArchivo({ type: 'text/plain', name: 'notas.txt' })).toBeNull();
    expect(claseDeArchivo({ type: '', name: 'hoja.xlsx' })).toBeNull();
    expect(claseDeArchivo(null)).toBeNull();
  });
});

describe('lineasDeTextoPdf()', () => {
  it('ordena de arriba abajo y une lo que comparte altura', () => {
    const items = [
      trozo('$33.100', 200, 100),
      trozo('TOTAL A PAGAR', 10, 100.5),
      trozo('SUPERMERCADO', 10, 300),
      trozo('NIT 900.123.456-7', 10, 285),
    ];
    expect(lineasDeTextoPdf(items)).toEqual([
      'SUPERMERCADO',
      'NIT 900.123.456-7',
      'TOTAL A PAGAR $33.100',
    ]);
  });

  it('ignora trozos vacíos o sin posición', () => {
    expect(lineasDeTextoPdf([{ str: '   ', transform: [1, 0, 0, 1, 0, 0] }, { str: 'x' }, null])).toEqual([]);
    expect(lineasDeTextoPdf(undefined)).toEqual([]);
  });
});

describe('caracteresUtiles() y progresoDeTesseract()', () => {
  it('cuenta letras y dígitos, sin espacios ni signos', () => {
    expect(caracteresUtiles('Total: $25.000,50 ñ')).toBe(13);
    expect(caracteresUtiles('  - . ')).toBe(0);
  });

  it('solo "recognizing text" es leer; lo demás es preparar', () => {
    expect(progresoDeTesseract({ status: 'recognizing text', progress: 0.42 })).toEqual({ etapa: 'leyendo', avance: 0.42 });
    expect(progresoDeTesseract({ status: 'loading language traineddata', progress: 1 })).toEqual({ etapa: 'preparando', avance: 1 });
    expect(progresoDeTesseract({ status: 'recognizing text', progress: 7 }).avance).toBe(1);
    expect(progresoDeTesseract(null)).toEqual({ etapa: 'preparando', avance: 0 });
  });
});

describe('leerDocumento(): rechazos antes de cargar el lector', () => {
  it('un archivo que no es imagen ni PDF', async () => {
    const e = await leerDocumento({ type: 'text/plain', name: 'a.txt', size: 10 }).catch(err => err);
    expect(e).toBeInstanceOf(ErrorLector);
    expect(e.codigo).toBe('formato');
  });

  it('un archivo de más de 15 MB', async () => {
    const e = await leerDocumento({ type: 'image/jpeg', name: 'a.jpg', size: MAX_BYTES + 1 }).catch(err => err);
    expect(e.codigo).toBe('grande');
  });
});

describe('RUTAS_LECTOR', () => {
  it('cada archivo del lector existe en vendor/ o en el dominio', () => {
    for (const clave of ['tesseract', 'worker', 'idioma', 'pdf', 'pdfWorker', 'qrWorker']) {
      expect(existsSync(enDisco(RUTAS_LECTOR[clave])), clave).toBe(true);
    }
    for (const variante of ['lstm', 'simd-lstm', 'relaxedsimd-lstm']) {
      expect(existsSync(enDisco(`${RUTAS_LECTOR.core}/tesseract-core-${variante}.wasm.js`)), variante).toBe(true);
    }
  });

  it('core y lang van sin barra final: Tesseract.js la agrega', () => {
    expect(RUTAS_LECTOR.core.endsWith('/')).toBe(false);
    expect(RUTAS_LECTOR.lang.endsWith('/')).toBe(false);
  });
});

describe('guardar en el teléfono (LEC.5a)', () => {
  it('nombreParaGuardar(): el nombre del archivo con la extensión de lo guardado', () => {
    expect(nombreParaGuardar('IMG_2041.HEIC', 'jpg')).toBe('IMG_2041.jpg');
    expect(nombreParaGuardar('factura luz.pdf', 'pdf')).toBe('factura luz.pdf');
    expect(nombreParaGuardar('C:\\fotos\\recibo.png', 'jpg')).toBe('recibo.jpg');
    expect(nombreParaGuardar('', 'jpg')).toBe('documento.jpg');
    expect(nombreParaGuardar(undefined, 'pdf')).toBe('documento.pdf');
  });

  it('archivoParaGuardar(): un PDF va tal cual, con su nombre', async () => {
    const pdf = Object.assign(new Blob(['%PDF-1.4'], { type: 'application/pdf' }), { name: 'contrato.PDF' });
    const listo = await archivoParaGuardar(pdf);
    expect(listo).toEqual({ archivo: pdf, mime: 'application/pdf', nombre: 'contrato.pdf' });
  });

  it('archivoParaGuardar(): lo que no es foto ni PDF se rechaza', async () => {
    const error = await archivoParaGuardar(Object.assign(new Blob(['hola'], { type: 'text/plain' }), { name: 'notas.txt' })).catch(e => e);
    expect(error).toBeInstanceOf(ErrorLector);
    expect(error.codigo).toBe('formato');
  });

  it('motivoSinIa(): la foto va a la IA solo con internet y con sesión (LEC.8)', () => {
    expect(motivoSinIa({ enLinea: true, haySesion: true })).toBeNull();
    expect(motivoSinIa({ enLinea: false, haySesion: true })).toBe('sin-red');
    expect(motivoSinIa({ enLinea: true, haySesion: false })).toBe('sin-sesion');
    expect(motivoSinIa({})).toBe('sin-red');
  });
});
