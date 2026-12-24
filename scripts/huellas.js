#!/usr/bin/env node
/**
 * huellas.js - Escribe `huellas.js` en la raíz: la huella de cada archivo que
 * el Service Worker precachea (PERF.18).
 *
 * Con ella, una versión nueva copia del caché anterior lo que no cambió y baja
 * solo lo demás. Sin ella, cada publicación preguntaba por los ~415 archivos.
 *
 * Uso: node scripts/huellas.js   (la última edición antes de commitear, junto
 * al bump de `CACHE_NAME`). `tests/unit/sw-precache.test.js` falla si quedó
 * vieja: una huella vieja dejaría a la persona con el archivo anterior.
 */

import { createHash } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

const BINARIO = /\.(png|jpe?g|webp|gif|ico|woff2?)$/;

/** Las rutas de CORE_ASSETS y OPTIONAL_ASSETS, tal como las escribe el SW. */
export function rutasDelSW(raiz) {
  const sw = readFileSync(join(raiz, 'service-worker.js'), 'utf-8');
  return [...sw.matchAll(/^\s*'(\.\/[^']*)',/gm)].map((m) => m[1]);
}

/** El texto se huella con fin de línea LF: igual en Windows que publicado. */
export function huella(raiz, ruta) {
  const archivo = join(raiz, ruta === './' ? 'index.html' : ruta);
  const datos = BINARIO.test(archivo)
    ? readFileSync(archivo)
    : readFileSync(archivo, 'utf-8').replace(/\r\n/g, '\n');
  return createHash('sha256').update(datos).digest('hex').slice(0, 12);
}

/** El contenido completo de `huellas.js`, una línea por archivo. */
export function textoHuellas(raiz) {
  const filas = rutasDelSW(raiz)
    .filter((ruta) => existsSync(join(raiz, ruta)))
    .map((ruta) => `  '${ruta}': '${huella(raiz, ruta)}',`);
  return [
    '// Generado por scripts/huellas.js. No editar a mano.',
    'self.HUELLAS = {',
    ...filas,
    '};',
    '',
  ].join('\n');
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  writeFileSync(join(process.cwd(), 'huellas.js'), textoHuellas(process.cwd()));
}
