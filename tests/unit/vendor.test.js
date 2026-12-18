/**
 * vendor.test.js - las librerías de terceros del lector son las que se
 * revisaron (ADR 228 D2).
 *
 * `vendor/` guarda copias fijas de paquetes de npm. Este test compara cada
 * archivo con su huella de `vendor/SHA256SUMS`: un archivo cambiado a mano,
 * reemplazado por otra versión o corrompido por una conversión de fin de
 * línea rompe la prueba. También exige la licencia de cada carpeta y que no
 * haya archivos servidos sin huella.
 */

import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join, posix } from 'node:path';

const VENDOR = join(process.cwd(), 'vendor');
const PROPIOS = new Set(['README.md', 'SHA256SUMS', 'LICENSE']);

const sumas = new Map(
  readFileSync(join(VENDOR, 'SHA256SUMS'), 'utf-8')
    .split('\n')
    .filter(Boolean)
    .map((l) => {
      const [hash, ruta] = l.trim().split(/\s+/);
      return [ruta, hash];
    }),
);

function archivos(dir = '', out = []) {
  for (const e of readdirSync(join(VENDOR, dir), { withFileTypes: true })) {
    const rel = dir ? posix.join(dir, e.name) : e.name;
    if (e.isDirectory()) archivos(rel, out);
    else if (!PROPIOS.has(e.name)) out.push(rel);
  }
  return out;
}

describe('vendor/', () => {
  it('cada archivo coincide con su huella', () => {
    for (const [ruta, hash] of sumas) {
      const real = createHash('sha256').update(readFileSync(join(VENDOR, ruta))).digest('hex');
      expect(real, ruta).toBe(hash);
    }
  });

  it('no hay archivos servidos sin huella', () => {
    const sinHuella = archivos().filter((f) => !sumas.has(f));
    expect(sinHuella).toEqual([]);
  });

  it('cada carpeta trae su licencia', () => {
    for (const carpeta of ['ocr', 'ocr/core', 'pdf', 'qr']) {
      expect(existsSync(join(VENDOR, carpeta, 'LICENSE')), carpeta).toBe(true);
    }
  });
});
