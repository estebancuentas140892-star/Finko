/**
 * publicar.test.js - lo que se publica (`dist/`) está completo y cuadra entre
 * sí (PERF.19, ADR 294). Corre `scripts/publicar.js` de verdad en una carpeta
 * temporal, como lo corre Vercel: tarda menos de un segundo.
 */

import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { huella, rutasDelSW } from '../../scripts/huellas.js';

const RAIZ = process.cwd();
let dist;
let js;
let css;
const leer = (ruta, base = dist) => readFileSync(join(base, ruta), 'utf-8');

beforeAll(() => {
  dist = mkdtempSync(join(tmpdir(), 'finko-dist-'));
  execFileSync(process.execPath, ['scripts/publicar.js', dist], { cwd: RAIZ, stdio: 'pipe' });
  const junto = (fin) => `app/${readdirSync(join(dist, 'app')).find((f) => f.endsWith(fin))}`;
  js  = junto('.js');
  css = junto('.css');
});
afterAll(() => rmSync(dist, { recursive: true, force: true }));

describe('publicar.js - la app sale en un archivo de código y uno de estilos', () => {
  it('el HTML pide los dos archivos juntos y ninguno suelto', () => {
    const html = leer('index.html');
    expect(html).toContain(`<link rel="stylesheet" href="${css}" />`);
    expect(html).toContain(`<script type="module" src="${js}"></script>`);
    expect(html.match(/(?:href|src)="(?:modules|styles)\/[^"]+"/g)).toEqual(['src="modules/infra/llegada.js"', 'src="modules/infra/sw-register.js"']);
  });

  it('el código junto no importa ningún otro archivo de la app', () => {
    const codigo = leer(js);
    expect(codigo).not.toMatch(/\bfrom\s*["']\.{0,2}\//);
    expect(codigo).not.toMatch(/\bimport\(\s*["']/);
    expect(codigo).not.toContain('import.meta');
  });

  it('los dos archivos empiezan con el aviso de derechos', () => {
    for (const archivo of [js, css]) expect(leer(archivo)).toMatch(/^\/\* © Finko\. Todos los derechos reservados\./);
  });

  it('todo lo que estaba en modules/ y styles/ y la app usa quedó adentro', () => {
    const fuentes = (ruta) => JSON.parse(leer(`${ruta}.map`)).sources.map((s) => s.replace(/^.*?((?:modules|styles)\/)/, '$1'));
    expect(fuentes(js)).toContain('modules/ui/bootstrap.js');
    expect(fuentes(js)).toContain('modules/dominio/documentos/motor.js'); // llegaba con import()
    expect(fuentes(js).length).toBeGreaterThan(300);
    expect(leer(css)).not.toMatch(/@import/);
  });

  it('las capas de estilo conservan su orden', () => {
    const orden = (texto, patron) => [...new Set([...texto.matchAll(patron)].map((m) => m[1]))];
    const fuente = orden(leer('styles/main.css', RAIZ), /^@import '[^']+'\s+layer\((\w+)\)/gm);
    expect(fuente.length).toBeGreaterThan(10);
    const junto = orden(leer(css), /@layer (\w+)[{;,]/g).filter((c) => fuente.includes(c));
    expect(junto).toEqual(fuente);
  });

  it('el lector encuentra vendor/ y su worker donde siempre', () => {
    expect(leer(js)).toContain('new URL("modules/dominio/documentos/motor.js",document.baseURI).href');
    expect(existsSync(join(dist, 'modules/dominio/documentos/qr-worker.js'))).toBe(true);
    expect(existsSync(join(dist, 'vendor/qr/jsQR.js'))).toBe(true);
  });
});

describe('publicar.js - el Service Worker guarda justo lo publicado', () => {
  it('precachea los dos archivos juntos y ningún módulo suelto de más', () => {
    const rutas = rutasDelSW(dist);
    expect(rutas).toContain(`./${js}`);
    expect(rutas).toContain(`./${css}`);
    expect(rutas.filter((r) => /^\.\/(modules|styles)\//.test(r)).sort())
      .toEqual(['./modules/dominio/documentos/qr-worker.js', './modules/infra/llegada.js', './modules/infra/sw-register.js']);
  });

  it('todo lo demás que precachea el SW del repo sigue en la lista', () => {
    const otras = (raiz) => rutasDelSW(raiz).filter((r) => !/^\.\/(modules|styles|app)\//.test(r));
    expect(otras(dist)).toEqual(otras(RAIZ));
  });

  it('cada archivo de la lista existe y su huella es la de lo publicado', () => {
    const self = {};
    new Function('self', leer('huellas.js'))(self);
    const rutas = rutasDelSW(dist);
    expect(Object.keys(self.HUELLAS)).toEqual(rutas);
    for (const r of rutas) expect(self.HUELLAS[r], r).toBe(huella(dist, r));
  });

  it('no cambia la versión: la sigue mandando CACHE_NAME', () => {
    const version = (raiz) => leer('service-worker.js', raiz).match(/const CACHE_NAME = '([^']+)'/)[1];
    expect(version(dist)).toBe(version(RAIZ));
  });
});

describe('vercel.json - publica dist/', () => {
  it('corre publicar.js y sirve su carpeta', () => {
    const { buildCommand, outputDirectory } = JSON.parse(leer('vercel.json', RAIZ));
    expect(buildCommand).toBe('node scripts/publicar.js');
    expect(outputDirectory).toBe('dist');
  });

  it('publica main, y una rama solo crea copia de prueba si se pide (METODO, sección 8)', () => {
    const { deploymentEnabled } = JSON.parse(leer('vercel.json', RAIZ)).git;
    expect(deploymentEnabled.main).toBe(true);
    // Dos asteriscos: con uno, Vercel (minimatch) no cubre los nombres con "/".
    expect(deploymentEnabled['**']).toBe(false);
  });
});
