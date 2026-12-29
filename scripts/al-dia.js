#!/usr/bin/env node
/**
 * al-dia.js - Qué quedó hablando de algo que ya cambió.
 *
 *   pnpm run al-dia
 *
 * Tres revisiones:
 *
 * 1. Los documentos que nombran un archivo tocado en esta rama y que no se
 *    tocaron con él. No quiere decir que estén mal: hay que leerlos. Si cambió
 *    qué guarda la app o a dónde se conecta, también los textos legales.
 * 2. Enlaces a un archivo que ya no existe. Los vigila además
 *    `tests/unit/al-dia.test.js`, con todas las demás pruebas.
 * 3. Documentos que pasaron su techo de tamaño (skill `cerrar-tarea`, sección 5).
 *
 * Lo que sobra en el código lo dice `pnpm run sin-uso`, y los PR quietos,
 * `pnpm run relevo`. La regla: `docs/METODO.md`, sección 3.
 */

/* eslint-disable no-console -- su salida es el reporte */

import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, realpathSync } from 'node:fs';
import { dirname, join, posix } from 'node:path';
import { fileURLToPath } from 'node:url';

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..');

/** Lo que cuenta historia: no se corrige cuando la app cambia. */
const _HISTORIA = /^docs\/(DECISIONS|changelog|archive)\/|^docs\/CHANGELOG\.md$/;

/** Si cambia uno de estos, cambia qué guarda la app o a dónde se conecta. */
const _DATOS = /^(supabase\/.*\.(sql|ts)$|vercel\.json$|modules\/core\/st(ate|orage)\.js$|modules\/infra\/(adjuntos|fuentes|indicadores|cotizaciones|nube|nube-sync)\.js$|modules\/ui\/voz\.js$)/;

const leer = ruta => readFileSync(join(RAIZ, ruta), 'utf8');
const git = (...args) => execFileSync('git', args, { cwd: RAIZ, encoding: 'utf8', maxBuffer: 64e6 }).split('\n').filter(Boolean);

/** Los documentos que están en el repositorio. */
export const documentos = () => git('ls-files', '*.md').filter(r => existsSync(join(RAIZ, r)));

/** Los archivos a los que enlaza un documento, sin contar los de internet ni lo que va como código. */
export function enlacesDe(texto) {
  const limpio = texto.replace(/```[\s\S]*?```/g, '').replace(/`[^`\n]*`(?!\])/g, '');
  return [...limpio.matchAll(/\]\(([^)\s]+)\)/g)]
    .map(([, destino]) => destino.split('#')[0])
    .filter(destino => destino && !/^[a-z]+:/i.test(destino));
}

/** Los enlaces de un documento que no llevan a ninguna parte. */
export const enlacesRotos = (ruta, texto, existe = r => existsSync(join(RAIZ, r))) => enlacesDe(texto)
  .filter(destino => !existe(posix.join(posix.dirname(ruta), decodeURIComponent(destino))));

/**
 * Los documentos vivos que nombran un archivo cambiado y no cambiaron con él:
 * `[[documento, [archivos]]]`. Un nombre como `index.js` se repite en muchas
 * carpetas, así que se busca con la suya.
 */
export function porRevisar(cambiados, textos) {
  const salida = [];
  for (const [doc, texto] of textos) {
    if (_HISTORIA.test(doc) || cambiados.includes(doc)) continue;
    const nombra = cambiados.filter(r => r.includes('/') && !r.endsWith('.md') && texto.includes(r.split('/').slice(-2).join('/')));
    if (nombra.length) salida.push([doc, nombra]);
  }
  return salida;
}

/** ¿El cambio toca lo que la app guarda o a dónde se conecta, sin tocar los textos legales? */
export const pideLegales = cambiados => cambiados.some(r => _DATOS.test(r)) && !cambiados.some(r => r.startsWith('docs/legal/'));

/** Los techos de la tabla de la skill `cerrar-tarea`, en KB: `[[archivo, techo]]`. */
export function techos(skill) {
  return skill.split('\n').flatMap(linea => {
    const m = linea.match(/^\| (`[^|]+?) \| (\d+)/);
    return m ? [...m[1].matchAll(/`([^`]+\.md)`/g)].map(([, archivo]) => [archivo, Number(m[2])]) : [];
  });
}

function cambiadosEnLaRama() {
  let base = 'HEAD';
  try { [base] = git('merge-base', 'HEAD', 'origin/main'); } catch { /* sin origin/main: solo lo que falta subir */ }
  return [...new Set([...git('diff', '--name-only', base), ...git('ls-files', '--others', '--exclude-standard')])];
}

if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const textos = documentos().map(r => [r, leer(r)]);
  const cambiados = cambiadosEnLaRama();

  const revisar = porRevisar(cambiados, textos);
  console.log(revisar.length ? 'LEER: nombran algo que cambió en esta rama, y no cambiaron.' : 'Ningún documento nombra lo que cambió en esta rama.');
  for (const [doc, archivos] of revisar) console.log(`  ${doc}: ${archivos.slice(0, 3).join(', ')}${archivos.length > 3 ? ` y ${archivos.length - 3} más` : ''}`);
  if (pideLegales(cambiados)) console.log('\nOJO: cambió qué guarda la app o a dónde se conecta. Leer la privacidad y los términos en docs/legal/.');

  const rotos = textos.flatMap(([doc, texto]) => enlacesRotos(doc, texto).map(destino => `  ${doc}: ${destino}`));
  if (rotos.length) console.log(`\nENLACES ROTOS:\n${rotos.join('\n')}`);

  const pasados = techos(leer('.claude/skills/cerrar-tarea/SKILL.md'))
    .filter(([archivo]) => existsSync(join(RAIZ, archivo)))
    .map(([archivo, techo]) => [archivo, techo, Buffer.byteLength(leer(archivo)) / 1024])
    .filter(([, techo, kb]) => kb > techo);
  if (pasados.length) console.log(`\nPASARON SU TECHO:\n${pasados.map(([a, t, kb]) => `  ${a}: ${kb.toFixed(1)} KB de ${t}`).join('\n')}`);

  process.exitCode = rotos.length ? 1 : 0;
}
