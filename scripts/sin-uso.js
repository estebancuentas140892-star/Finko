#!/usr/bin/env node
/**
 * sin-uso.js - Lo que quedó en el código y la app ya no usa.
 *
 * Cuando un cambio quita algo de una pantalla, detrás suelen quedar su función,
 * su acción, su estilo o su dibujo. Esto los encuentra, para borrarlos en ese
 * mismo cambio. Lo corre `tests/unit/sin-uso.test.js` con todas las demás
 * pruebas: lo que quede suelto y no esté anotado pone la suite en rojo.
 *
 *   pnpm run sin-uso            lo nuevo que quedó sin uso (sale con 1 si hay)
 *   pnpm run sin-uso --todo     también lo que ya estaba anotado
 *   pnpm run sin-uso --anotar   rehace la lista de lo pendiente
 *
 * Mira archivos, funciones y datos exportados, acciones (`data-action`), clases
 * de los estilos, símbolos del sprite y dibujos de Tino.
 *
 * ## Qué cuenta como uso
 *
 * Que su nombre aparezca en el código de la app. Las pruebas y los comentarios
 * no cuentan: algo que solo usan las pruebas también sobra. Un nombre armado por
 * partes (`cat-${id}`) cuenta como uso de todo lo que empiece así.
 *
 * Ante la duda calla, así que no encuentra todo. Lo que sí señala se confirma
 * con una búsqueda antes de borrar.
 *
 * `sin-uso.json` es lo que ya sobraba el día que nació la revisión. Solo puede
 * achicarse: `--anotar` no es la salida para lo que dejó el cambio de hoy.
 */

import { readFileSync, readdirSync, writeFileSync, realpathSync } from 'node:fs';
import { dirname, join, posix } from 'node:path';
import { fileURLToPath } from 'node:url';

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..');
const LISTA = 'scripts/sin-uso.json';

/** Entradas que carga `index.html` sin que nadie las importe. */
const ENTRADAS = ['modules/ui/bootstrap.js', 'modules/infra/sw-register.js', 'modules/infra/llegada.js'];

const PALABRA = /[\p{L}\p{N}_$]+/gu;
const CON_GUION = /[\p{L}\p{N}_-]+/gu;

function archivos(dir, extension) {
  return readdirSync(join(RAIZ, dir), { recursive: true, withFileTypes: true })
    .filter(e => e.isFile() && e.name.endsWith(extension))
    .map(e => posix.join(dir, join(e.parentPath, e.name).slice(join(RAIZ, dir).length + 1).replaceAll('\\', '/')))
    .sort();
}

const leer = ruta => readFileSync(join(RAIZ, ruta), 'utf8');

/**
 * El código sin comentarios: uno que nombra algo borrado no es un uso. Pide un
 * espacio antes, así no confunde `https://` ni `image/*` con un comentario.
 */
export const sinComentarios = codigo => codigo
  .replace(/(^|\s)\/\*[\s\S]*?\*\//g, '$1')
  .replace(/(^|\s)\/\/.*$/gm, '$1');

/** Los archivos a los que se llega desde las entradas: cada import y cada worker. */
export function alcanzables(codigos, entradas = ENTRADAS) {
  const vistos = new Set();
  const porVer = entradas.filter(e => codigos.has(e));
  while (porVer.length) {
    const ruta = porVer.pop();
    if (vistos.has(ruta)) continue;
    vistos.add(ruta);
    for (const [, destino] of codigos.get(ruta).matchAll(/["'](\.{1,2}\/[^"']+\.js)["']/g)) {
      const hijo = posix.join(posix.dirname(ruta), destino);
      if (codigos.has(hijo)) porVer.push(hijo);
    }
  }
  return vistos;
}

/** Lo que cada archivo exporta con nombre, declarado ahí mismo. */
export function exportados(codigo) {
  const nombres = new Set();
  for (const m of codigo.matchAll(/^export (?:async )?(?:function\*?|const|let|class) ([\w$]+)/gm)) nombres.add(m[1]);
  return nombres;
}

/** El código sin las listas de import y export: pasar un nombre no es usarlo. */
const sinListas = codigo => codigo
  .replace(/^import [^;]*?;$/gms, '')
  .replace(/^export \{[^}]*\}[^;]*;$/gms, '');

/** Cuántas veces aparece cada palabra. */
function contar(textos, patron) {
  const veces = new Map();
  for (const t of textos) for (const [p] of t.matchAll(patron)) veces.set(p, (veces.get(p) ?? 0) + 1);
  return veces;
}

/**
 * Los comienzos y finales de nombres que se arman por partes: `cat-${id}` da el
 * comienzo `cat-`, y `${base}--largo` da el final `--largo`.
 */
export function porPartes(textos) {
  const comienzos = new Set();
  const finales = new Set();
  for (const t of textos) {
    for (const [, c] of t.matchAll(/([\p{L}\p{N}_-]*[_-])(?:\$\{|["'`]\s*\+)/gu)) if (/[\p{L}\p{N}]/u.test(c)) comienzos.add(c);
    for (const [, f] of t.matchAll(/(?:\}|\+\s*["'`])([_-][\p{L}\p{N}_-]*)/gu)) if (/[\p{L}\p{N}]/u.test(f)) finales.add(f);
  }
  return nombre => [...comienzos].some(c => nombre.startsWith(c)) || [...finales].some(f => nombre.endsWith(f));
}

/** Las clases que nombra una hoja de estilos en sus selectores. */
export function clasesDe(css) {
  const limpio = css.replace(/\/\*[\s\S]*?\*\//g, '').replace(/url\([^)]*\)|"[^"]*"|'[^']*'/g, '');
  const clases = new Set();
  for (const [, selector] of limpio.matchAll(/([^{};]+)\{/g)) {
    if (/^\s*@/.test(selector) && !/^\s*@scope/.test(selector)) continue;
    for (const [, c] of selector.matchAll(/\.(-?[\p{L}_][\p{L}\p{N}_-]*)/gu)) clases.add(c);
  }
  return clases;
}

/** Todo lo que la app no usa: `{ clave: archivo donde vive }`, por grupo. */
export function sinUso() {
  const html = leer('index.html').replace(/<!--[\s\S]*?-->/g, '');
  const codigos = new Map(archivos('modules', '.js').map(r => [r, sinComentarios(leer(r))]));
  const vivos = alcanzables(codigos);
  const grupos = { archivos: {}, funciones: {}, acciones: {}, clases: {}, simbolos: {}, dibujos: {} };

  for (const ruta of codigos.keys()) if (!vivos.has(ruta)) grupos.archivos[ruta] = ruta;

  // De acá en adelante, un archivo muerto no le da uso a nadie.
  const cuerpos = [...vivos].map(r => sinListas(codigos.get(r)));
  const palabras = contar(cuerpos, PALABRA);
  for (const ruta of vivos) {
    for (const nombre of exportados(codigos.get(ruta))) {
      if ((palabras.get(nombre) ?? 0) <= 1) grupos.funciones[nombre] = ruta;
    }
  }

  // Registrar una acción no es usarla: alguien la tiene que ofrecer.
  const registro = /registrarAccion\(\s*["'`]([^"'`$]+)["'`]/g;
  const textos = [html, ...cuerpos];
  const nombres = contar(textos.map(t => t.replace(registro, 'registrarAccion(')), CON_GUION);
  const armado = porPartes(textos);
  const usado = n => nombres.has(n) || armado(n);

  for (const ruta of vivos) {
    for (const [, accion] of codigos.get(ruta).matchAll(registro)) if (!usado(accion)) grupos.acciones[accion] = ruta;
  }
  for (const ruta of archivos('styles', '.css')) {
    for (const clase of clasesDe(leer(ruta))) {
      if (!usado(clase)) grupos.clases[clase] = grupos.clases[clase] ? `${grupos.clases[clase]}, ${ruta}` : ruta;
    }
  }

  // El `id` del propio símbolo está en el HTML: se busca fuera de él.
  const idSimbolo = /(<symbol[^>]*\sid=")([^"]+)(")/g;
  const css = archivos('styles', '.css').map(leer);
  const sinIds = contar([html.replace(idSimbolo, '$1$3'), ...cuerpos, ...css], CON_GUION);
  for (const [, , id] of html.matchAll(idSimbolo)) {
    if (!sinIds.has(id) && !armado(id)) grupos.simbolos[id] = 'index.html';
  }
  for (const ruta of archivos('assets/tino', '')) {
    const nombre = posix.basename(ruta).replace(/\.[^.]+$/, '');
    if (!sinIds.has(nombre) && !armado(nombre)) grupos.dibujos[nombre] = ruta;
  }
  return grupos;
}

/** Lo pendiente de antes, tal como quedó anotado. */
export const anotado = () => JSON.parse(leer(LISTA));

/** Lo que sobra y no estaba anotado: lo dejó el cambio de hoy. */
export function nuevos(hoy, antes) {
  return Object.entries(hoy).flatMap(([grupo, cosas]) => Object.entries(cosas)
    .filter(([nombre]) => !(antes[grupo] ?? []).includes(nombre))
    .map(([nombre, donde]) => ({ grupo, nombre, donde })));
}

const esPrincipal = process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url);

if (esPrincipal) {
  const hoy = sinUso();
  if (process.argv.includes('--anotar')) {
    const lista = Object.fromEntries(Object.entries(hoy).map(([g, c]) => [g, Object.keys(c).sort()]));
    writeFileSync(join(RAIZ, LISTA), `${JSON.stringify(lista, null, 2)}\n`);
  }
  const antes = process.argv.includes('--todo') ? {} : anotado();
  const hallados = nuevos(hoy, antes);
  for (const { grupo, nombre, donde } of hallados) console.log(`${grupo.padEnd(10)} ${nombre}  (${donde})`);
  const total = Object.values(hoy).reduce((n, c) => n + Object.keys(c).length, 0);
  console.log(hallados.length
    ? `\n${hallados.length} sin uso. Confirmar cada uno con una búsqueda y borrarlo en este mismo cambio.`
    : `Nada nuevo sin uso. Pendiente de antes: ${total}.`);
  process.exitCode = hallados.length && !process.argv.includes('--todo') ? 1 : 0;
}
