/**
 * publicado.test.js - lo que recibe el teléfono: `dist/` con su Service Worker
 * de verdad (PERF.19, ADR 294).
 *
 * Las demás suites corren el código suelto en `localhost`, donde la app no
 * registra el Service Worker. Esta arma la publicación, la sirve en un host
 * `*.localhost` (la app lo trata como producción) con las cabeceras de
 * `vercel.json`, y mira lo que ninguna otra ve: que abre con sus archivos
 * juntos, que abre sin red y que una versión nueva entra sin tocar los datos.
 */

import { test, expect } from '@playwright/test';
import { createServer } from 'node:http';
import { mkdtempSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { extname, join } from 'node:path';
import { publicar } from '../../scripts/publicar.js';
import { textoHuellas } from '../../scripts/huellas.js';
import { STORAGE_KEY } from '../../modules/core/storage.js';
import { estadoBase, sembrarSiVacio, leerEstado } from './helpers/estado.js';

const RAIZ = process.cwd();
const TIPOS = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2', '.md': 'text/markdown; charset=utf-8',
};
const REGLAS = JSON.parse(readFileSync(join(RAIZ, 'vercel.json'), 'utf-8')).headers;

let carpeta;
let v1;
let v2;
let servidor;
let origen;
let sirviendo; // la carpeta publicada; `null` es sin red
let pedidos = [];

/** Cambia un archivo de una publicación. */
const editar = (ruta, fn) => writeFileSync(ruta, fn(readFileSync(ruta, 'utf-8')));

test.beforeAll(async () => {
  carpeta = mkdtempSync(join(tmpdir(), 'finko-publicado-'));
  v1 = join(carpeta, 'v1');
  v2 = join(carpeta, 'v2');
  await publicar(RAIZ, v1);

  // La versión siguiente: otro código, con otro nombre, y el número que sube.
  const { js } = await publicar(RAIZ, v2);
  const nuevo = 'app/finko-NUEVA.js';
  renameSync(join(v2, js), join(v2, nuevo));
  editar(join(v2, nuevo), (t) => `document.documentElement.dataset.prueba = 'v2';\n${t}`);
  editar(join(v2, 'index.html'), (t) => t.replaceAll(js, nuevo));
  editar(join(v2, 'service-worker.js'), (t) => t.replaceAll(js, nuevo).replace(/finko-v(\d+)/, (_, n) => `finko-v${Number(n) + 1}`));
  writeFileSync(join(v2, 'huellas.js'), textoHuellas(v2));

  servidor = createServer((req, res) => {
    const { pathname } = new URL(req.url, 'http://x');
    if (!sirviendo) { req.socket.destroy(); return; }
    pedidos.push(pathname);
    for (const { source, headers } of REGLAS) {
      if (new RegExp(`^${source}$`).test(pathname)) headers.forEach((h) => res.setHeader(h.key, h.value));
    }
    try {
      const ruta = pathname.endsWith('/') ? `${pathname}index.html` : pathname;
      const cuerpo = readFileSync(join(sirviendo, ruta));
      res.setHeader('Content-Type', TIPOS[extname(ruta)] ?? 'application/octet-stream');
      res.end(cuerpo);
    } catch {
      res.statusCode = 404;
      res.end();
    }
  });
  await new Promise((listo) => { servidor.listen(0, '127.0.0.1', listo); });
  origen = `http://finko.localhost:${servidor.address().port}`;
});

test.afterAll(async () => {
  servidor?.closeAllConnections();
  await new Promise((listo) => { servidor ? servidor.close(listo) : listo(); });
  rmSync(carpeta, { recursive: true, force: true });
});

const GASTO = { id: 'g1', descripcion: 'Almuerzo', monto: 18000, categoria: 'Alimentación', fecha: '2026-12-20', tipo: 'normal' };

/** Abre la app sirviendo `raiz` y espera a que su Service Worker la controle. */
async function abrir(page, raiz) {
  sirviendo = raiz;
  pedidos = [];
  const errores = [];
  page.on('pageerror', (e) => errores.push(e.message));
  await sembrarSiVacio(page, estadoBase({ gastos: [GASTO] }));
  await page.goto(`${origen}/`);
  await expect.poll(() => page.evaluate(() => Boolean(navigator.serviceWorker.controller)), { timeout: 20_000 }).toBe(true);
  return errores;
}

/** Los archivos de código y estilo que pidió la página que está abierta. */
const codigoPedido = (page) => page.evaluate(() => performance.getEntriesByType('resource')
  .map((r) => new URL(r.name).pathname)
  .filter((p) => /\.(js|css)$/.test(p) && p !== '/service-worker.js'));

/** Publica `raiz`, la busca y espera a que tome el control. */
async function publicarEnVivo(page, raiz) {
  sirviendo = raiz;
  pedidos = [];
  await page.evaluate(async () => { await (await navigator.serviceWorker.getRegistration()).update(); });
  await expect(page.locator('html')).toHaveAttribute('data-sw-actualizacion', 'lista', { timeout: 20_000 });
}

test('abre con un archivo de código y uno de estilos, y vuelve a abrir sin red', async ({ page }) => {
  const errores = await abrir(page, v1);
  expect(await codigoPedido(page)).toEqual([
    expect.stringMatching(/^\/app\/finko-\w+\.css$/),
    '/modules/infra/llegada.js',
    expect.stringMatching(/^\/app\/finko-\w+\.js$/),
    '/modules/infra/sw-register.js',
  ]);

  sirviendo = null;
  await page.reload();
  await expect(page.locator('#sec-dash')).toBeVisible();
  expect((await leerEstado(page)).gastos).toHaveLength(1);
  expect(errores).toEqual([]);
});

test('una versión nueva baja solo lo que cambió, avisa y conserva los datos', async ({ page }) => {
  const errores = await abrir(page, v1);
  const antes = await page.evaluate((k) => localStorage.getItem(k), STORAGE_KEY);

  await publicarEnVivo(page, v2);
  expect(pedidos.filter((p) => !['/service-worker.js', '/huellas.js'].includes(p)).sort())
    .toEqual(['/', '/app/finko-NUEVA.js', '/index.html']);
  // La pantalla no salta sola: sigue la versión que estaba abierta.
  await expect(page.locator('html')).not.toHaveAttribute('data-prueba', 'v2');

  sirviendo = null;
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-prueba', 'v2');
  await expect(page.locator('#sec-dash')).toBeVisible();
  const sinHora = (t) => JSON.parse(t).gastos;
  expect(sinHora(await page.evaluate((k) => localStorage.getItem(k), STORAGE_KEY))).toEqual(sinHora(antes));
  expect(errores).toEqual([]);
});

test('quien tenía la app de archivos sueltos abierta la sigue usando mientras actualiza', async ({ page }) => {
  const errores = await abrir(page, RAIZ);
  await publicarEnVivo(page, v2);

  // Lo que esa página todavía no había pedido le llega de su propia versión, sin red.
  sirviendo = null;
  const leccion = await page.evaluate(async () => {
    const uno = await import('/modules/core/state.js');
    await import('/modules/dominio/aprende/lecciones/u1.js');
    return uno.S.gastos.length;
  });
  expect(leccion).toBe(1);

  await page.reload();
  await expect(page.locator('#sec-dash')).toBeVisible();
  expect((await codigoPedido(page)).filter((p) => p.startsWith('/modules/'))).toEqual(['/modules/infra/llegada.js', '/modules/infra/sw-register.js']);
  expect((await leerEstado(page)).gastos).toHaveLength(1);
  expect(errores).toEqual([]);
});
