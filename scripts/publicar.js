#!/usr/bin/env node
/**
 * publicar.js - Arma `dist/`, lo que Vercel publica (PERF.19, ADR 294).
 *
 * El código se escribe y se corre igual que siempre: módulos sueltos, sin build.
 * Solo al publicar, este script junta los ~330 módulos y las 36 hojas de estilo
 * en un archivo de cada uno, porque el teléfono tardaba más en abrirlos uno por
 * uno que en correrlos.
 *
 * Uso: node scripts/publicar.js [carpeta]   (por defecto, `dist/`)
 *
 * Si algo no cuadra lanza un error: la publicación falla y en producción sigue
 * la versión anterior.
 */

import { build } from 'esbuild';
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { basename, dirname, join, relative, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { textoHuellas } from './huellas.js';
import { apartarDibujos, sinRelleno } from './html-ligero.js';
import { repartirSelectores } from './repartir-selectores.js';

/**
 * Lo que se publica tal cual. `modules/` y `styles/` van aunque la app ya no los
 * pida: una página abierta desde antes de PERF.19 todavía los busca, y las
 * herramientas del navegador muestran con ellos el código como se escribió.
 */
const PUBLICO = ['index.html', 'manifest.json', 'service-worker.js', 'assets', 'docs/legal', 'modules', 'styles', 'vendor'];

/** Los tres archivos de `modules/` que la app pide sueltos: no son módulos. */
const SUELTOS = ['./modules/infra/sw-register.js', './modules/infra/llegada.js', './modules/dominio/documentos/qr-worker.js'];

/** Primera línea de lo publicado: quien copia el archivo se lleva el aviso (LICENSE). */
const DERECHOS_CSS = '/* © Finko. Todos los derechos reservados. */';
const DERECHOS_JS = '/* © Finko. Todos los derechos reservados. Sin permiso escrito no se puede copiar, modificar ni usar este código ni su diseño. */';

const ENTRADA_JS  = 'modules/ui/bootstrap.js';
const ENTRADA_CSS = 'styles/main.css';

/** Cambia `patron` por `texto`; si no aparece justo una vez, no se publica. */
function reemplazarUna(contenido, patron, texto, donde) {
  const veces = contenido.match(new RegExp(patron, `${patron.flags}g`))?.length ?? 0;
  if (veces !== 1) throw new Error(`publicar: se esperaba ${patron} una vez en ${donde} y aparece ${veces}`);
  return contenido.replace(patron, () => texto);
}

/**
 * Un módulo que pregunta dónde está (`import.meta.url`) recibe su ruta de
 * siempre, no la del archivo junto: `motor.js` ubica así `vendor/` y su worker.
 */
const rutaPropia = (raiz) => ({
  name: 'ruta-propia',
  setup({ onLoad }) {
    onLoad({ filter: /\.js$/ }, ({ path }) => {
      const texto = readFileSync(path, 'utf-8');
      if (!texto.includes('import.meta.url')) return null;
      const ruta = relative(raiz, path).replaceAll('\\', '/');
      return { contents: texto.replaceAll('import.meta.url', `new URL('${ruta}', document.baseURI).href`), loader: 'js' };
    });
  },
});

/**
 * Las reglas que terminan en `:is(...)` se reparten antes de poner la huella al
 * nombre: así un arreglo de `repartir-selectores.js` también cambia de archivo.
 */
const selectoresRapidos = {
  name: 'selectores-rapidos',
  setup({ onLoad }) {
    onLoad({ filter: /\.css$/ }, ({ path }) => ({
      contents: repartirSelectores(readFileSync(path, 'utf-8')), loader: 'css', resolveDir: dirname(path),
    }));
  },
};

/** Junta una entrada y todo lo que importa en `app/`; devuelve su ruta en el sitio. */
async function juntar(raiz, dist, entrada) {
  const { metafile } = await build({
    absWorkingDir: raiz,
    entryPoints: { finko: entrada },
    outdir: join(dist, 'app'),
    // El nombre lleva la huella: una página nunca recibe el archivo de otra versión.
    entryNames: '[name]-[hash]',
    bundle: true,
    format: 'esm',
    target: 'esnext',
    charset: 'utf8',
    // Sin comentarios ni espacios, con los nombres de siempre: un error en
    // producción se lee igual que en el código.
    minifyWhitespace: true,
    legalComments: 'none',
    banner: { js: DERECHOS_JS, css: DERECHOS_CSS },
    sourcemap: true,
    sourcesContent: false,
    external: ['*.woff2', '*.webp', '*.svg'],
    plugins: [rutaPropia(raiz), selectoresRapidos],
    metafile: true,
    logLevel: 'error',
  });
  const salida = Object.keys(metafile.outputs).find((f) => !f.endsWith('.map'));
  return `app/${basename(salida)}`;
}

/** El HTML pide los dos archivos juntos en vez de los sueltos. */
function htmlPublicado(html, js, css) {
  let r = reemplazarUna(html, /<link rel="stylesheet" href="styles\/main\.css" \/>/, `<link rel="stylesheet" href="${css}" />`, 'index.html');
  r = reemplazarUna(r, /(?:[ \t]*<link rel="modulepreload" href="modules\/[^"]+" \/>\r?\n)+/, `  <link rel="modulepreload" href="${js}" />\n`, 'index.html');
  r = reemplazarUna(r, /<script type="module" src="modules\/ui\/bootstrap\.js"><\/script>/, `<script type="module" src="${js}"></script>`, 'index.html');
  return apartarDibujos(sinRelleno(r));
}

/** El Service Worker guarda los dos archivos juntos en vez de los sueltos. */
function swPublicado(sw, js, css) {
  const sinSueltos = sw.replace(/^[ \t]*'(\.\/(?:modules|styles)\/[^']+)',\r?\n/gm, (linea, ruta) => (SUELTOS.includes(ruta) ? linea : ''));
  return reemplazarUna(sinSueltos, /^const CORE_ASSETS = \[$/m, `const CORE_ASSETS = [\n  './${js}',\n  './${css}',`, 'service-worker.js');
}

/**
 * Arma la carpeta que se publica.
 * @param {string} raiz
 * @param {string} dist
 * @returns {Promise<{ js: string, css: string }>}
 */
export async function publicar(raiz, dist) {
  rmSync(dist, { recursive: true, force: true });
  mkdirSync(dist, { recursive: true });
  for (const ruta of PUBLICO) cpSync(join(raiz, ruta), join(dist, ruta), { recursive: true });

  const [js, css] = await Promise.all([juntar(raiz, dist, ENTRADA_JS), juntar(raiz, dist, ENTRADA_CSS)]);

  const editar = (archivo, fn) => writeFileSync(join(dist, archivo), fn(readFileSync(join(dist, archivo), 'utf-8'), js, css));
  editar('index.html', htmlPublicado);
  editar('service-worker.js', swPublicado);
  writeFileSync(join(dist, 'huellas.js'), textoHuellas(dist));
  return { js, css };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { js, css } = await publicar(process.cwd(), resolve(process.argv[2] ?? 'dist'));
  console.warn(`Publicación lista: ${js}, ${css}`);
}
