/**
 * sw-precache.test.js - la lista de precache del Service Worker cubre todo lo
 * que la app importa (UPD.2).
 *
 * ## Por qué existe este test
 *
 * La estrategia del SW es Cache First con relleno en `fetch`: un asset que no
 * está en `CORE_ASSETS` igual acaba cacheado la primera vez que el navegador lo
 * pide. Eso hace que una omisión en la lista **no se note** mientras la
 * instalación no se actualice, y por eso siete módulos estuvieron fuera durante
 * meses, entre ellos `infra/cuenta-helper.js`, que importan 18 módulos.
 *
 * Al actualizar sí se notaba: `activate` borraba el cache anterior con esos
 * módulos dentro y el nuevo no los traía. Sin red, cada uno devolvía 503, y
 * como el grafo de imports es estático (cero `import()` dinámico en el
 * proyecto) un solo 503 impide que `bootstrap.js` corra: la app queda en el
 * HTML estático, que se lee como "volví a una versión vieja".
 *
 * El SW tiene una red de abajo (guarda el cache de la versión anterior y busca
 * ahí lo que el suyo no trae), pero la red de arriba es esta: que la lista no
 * pueda quedarse corta sin que alguien se entere.
 */

/* global Response */
import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { join, posix } from 'node:path';
import { huella, rutasDelSW, textoHuellas } from '../../scripts/huellas.js';

const RAIZ = process.cwd();
const SW   = readFileSync(join(RAIZ, 'service-worker.js'), 'utf-8');

/** Rutas relativas que el SW declara, sin el `./` inicial. */
const declaradas = new Set(
  [...SW.matchAll(/['"]\.\/([^'"]+)['"]/g)].map(m => m[1]),
);

/**
 * Todos los archivos de un directorio, recursivo, con separador POSIX (el que
 * usa el SW). Windows devuelve `\`, así que se normaliza.
 */
function archivos(dir, base = dir, out = []) {
  for (const entrada of readdirSync(join(RAIZ, dir), { withFileTypes: true })) {
    const rel = posix.join(dir, entrada.name);
    if (entrada.isDirectory()) archivos(rel, base, out);
    else out.push(rel);
  }
  return out;
}

const modulos = archivos('modules').filter(f => f.endsWith('.js'));
const hojas   = archivos('styles').filter(f => f.endsWith('.css'));

describe('service-worker.js - cobertura del precache', () => {
  it('precachea todos los módulos de la app', () => {
    const faltan = modulos.filter(f => !declaradas.has(f));
    expect(faltan, `módulos sin precachear:\n  ${faltan.join('\n  ')}`).toEqual([]);
  });

  it('precachea todas las hojas de estilo', () => {
    const faltan = hojas.filter(f => !declaradas.has(f));
    expect(faltan, `hojas sin precachear:\n  ${faltan.join('\n  ')}`).toEqual([]);
  });

  // Un asset listado que ya no existe hace fallar `cache.addAll()` entero, y
  // con él el install: el SW nuevo no se activa y el usuario se queda en la
  // versión anterior para siempre. Es el fallo simétrico del de arriba y
  // rompe la actualización de forma más ruidosa.
  it('no declara ningún asset que ya no exista', () => {
    const rutas = [...declaradas].filter(f => /\.(js|css)$/.test(f));
    const fantasmas = rutas.filter((f) => {
      try {
        readFileSync(join(RAIZ, f));
        return false;
      } catch {
        return true;
      }
    });
    expect(fantasmas, `assets declarados que no existen:\n  ${fantasmas.join('\n  ')}`).toEqual([]);
  });

  it('precachea el shell por sus dos claves: la raíz y el nombre de archivo', () => {
    // `'./'` e `'./index.html'` son dos entradas distintas del cache aunque el
    // servidor devuelva el mismo cuerpo. La raíz se busca literal: el patrón de
    // `declaradas` exige al menos un carácter después de `./`.
    expect(SW).toMatch(/^\s*'\.\/',$/m);
    expect(declaradas.has('index.html')).toBe(true);
  });

  it('el nombre del cache sube en cada versión, que es lo que dispara la actualización', () => {
    const m = SW.match(/const CACHE_NAME = 'finko-v(\d+)';/);
    expect(m, 'CACHE_NAME no tiene la forma finko-vNNN').not.toBeNull();
    expect(Number(m[1])).toBeGreaterThan(0);
  });
});

// ADR 114: el ícono `any` flota (diálogo de instalar, computador, arranque de
// Android) y el `maskable` lleva fondo, porque el lanzador lo recorta. Un solo
// archivo con "any maskable" haría que uno de los dos se vea mal.
describe('manifest.json - íconos (ADR 114)', () => {
  const MANIFEST = JSON.parse(readFileSync(join(RAIZ, 'manifest.json'), 'utf-8'));
  const iconos = MANIFEST.icons ?? [];

  it('declara íconos any y maskable por separado, nunca los dos en el mismo archivo', () => {
    const propositos = iconos.map(i => i.purpose);
    expect(propositos).toContain('any');
    expect(propositos).toContain('maskable');
    expect(propositos.filter(p => p.split(' ').length > 1)).toEqual([]);
  });

  it('cada ícono existe y el SW lo precachea', () => {
    for (const { src } of iconos) {
      expect(() => readFileSync(join(RAIZ, src)), `${src} no existe`).not.toThrow();
      expect(declaradas.has(src), `${src} no está en el precache`).toBe(true);
    }
  });
});

describe('service-worker.js - ciclo de actualización', () => {
  it('el SW nuevo no espera a que se cierren las pestañas', () => {
    expect(SW).toContain('self.skipWaiting()');
  });

  it('solo purga caches de Finko, no los de otros orígenes de la misma máquina', () => {
    expect(SW).toContain("n.startsWith('finko-')");
  });

  // PERF.17: el precache revalida contra el origen (nunca sirve una copia
  // vieja) pero deja que lo que no cambió vuelva como 304, sin cuerpo. Con
  // `reload` cada versión nueva bajaba los ~330 archivos enteros.
  it('el precache revalida en vez de bajar todo de nuevo', () => {
    expect(SW).not.toContain("cache: 'reload'");
    expect(SW.match(/new Request\(url, \{ cache: 'no-cache' \}\)/g)).toHaveLength(1);
  });
});

// ── PERF.18: solo se baja lo que cambió ─────────────────────────────

/** Un CacheStorage en memoria: guarda el cuerpo de cada URL. */
function cachesDeMentira() {
  const todos = new Map();
  const url = (r) => new URL(typeof r === 'string' ? r : r.url, 'https://finko.test/').href;
  const hacer = (red) => {
    const m = new Map();
    return {
      m,
      match: async (r, { ignoreSearch } = {}) => {
        const u = ignoreSearch ? url(r).replace(/\?.*$/, '') : url(r);
        return m.has(u) ? new Response(m.get(u)) : undefined;
      },
      put:   async (r, res) => { m.set(url(r), await res.text()); },
      add:   async (r) => { m.set(url(r), await red(url(r))); },
      keys:  async () => [...m.keys()].map((u) => ({ url: u })),
    };
  };
  return {
    todos,
    conRed: (red) => ({
      keys:   async () => [...todos.keys()],
      open:   async (n) => { if (!todos.has(n)) todos.set(n, hacer(red)); return todos.get(n); },
      delete: async (n) => todos.delete(n),
      // Como el de verdad: empieza por el caché más viejo.
      match:  async (r, op) => {
        for (const c of todos.values()) { const res = await c.match(r, op); if (res) return res; }
        return undefined;
      },
    }),
  };
}

/**
 * Instala y activa el SW real como versión `n`. Devuelve lo que pidió a la red
 * y `abrir(ruta)`, que contesta como él a una página sin conexión.
 */
async function instalar(almacen, n, huellas, red = async (u) => `v${n} ${u}`) {
  const pedidos = [];
  const oyentes = {};
  const self = {
    location: { origin: 'https://finko.test' },
    registration: { scope: 'https://finko.test/' },
    addEventListener: (tipo, fn) => { oyentes[tipo] = fn; },
    skipWaiting: () => {},
    clients: { claim: async () => {} },
  };
  class Pedido { constructor(u) { this.url = new URL(u, 'https://finko.test/').href; } }
  const caches = almacen.conRed(async (u) => { pedidos.push(new URL(u).pathname); return red(u); });
  const codigo = SW.replace(/finko-v\d+/, `finko-v${n}`);
  const sinRed = async () => { throw new Error('sin red'); };
  new Function('self', 'caches', 'importScripts', 'Request', 'fetch', codigo)(
    self, caches, () => { self.HUELLAS = huellas; }, Pedido, sinRed);
  for (const fase of ['install', 'activate']) {
    let espera;
    oyentes[fase]({ waitUntil: (p) => { espera = p; } });
    await espera;
  }
  const abrir = async (ruta, mode = 'no-cors') => {
    let respuesta;
    oyentes.fetch({
      request: { method: 'GET', mode, url: `https://finko.test${ruta}` },
      respondWith: (p) => { respuesta = p; },
    });
    return (await respuesta).text();
  };
  return { pedidos, abrir };
}

/** Publica la versión `n`; devuelve lo que pidió a la red. */
const publicar = async (...args) => (await instalar(...args)).pedidos;

describe('service-worker.js - una versión nueva baja solo lo que cambió (PERF.18)', () => {
  const HUELLAS = Object.fromEntries(rutasDelSW(RAIZ).map((r) => [r, huella(RAIZ, r)]));
  const TOTAL = Object.keys(HUELLAS).length;

  it('huellas.js está al día (si falla: node scripts/huellas.js)', () => {
    expect(readFileSync(join(RAIZ, 'huellas.js'), 'utf-8').replace(/\r\n/g, '\n')).toBe(textoHuellas(RAIZ));
  });

  it('la primera instalación baja todo; la siguiente, solo el archivo que cambió', async () => {
    const almacen = cachesDeMentira();
    expect(await publicar(almacen, 1, HUELLAS)).toHaveLength(TOTAL);

    const nuevas = { ...HUELLAS, './styles/main.css': 'otra' };
    expect(await publicar(almacen, 2, nuevas)).toEqual(['/styles/main.css']);

    const { m } = almacen.todos.get('finko-v2');
    expect(m.get('https://finko.test/styles/main.css')).toMatch(/^v2 /);
    expect(m.get('https://finko.test/index.html')).toMatch(/^v1 /);
    expect(m.size).toBe(TOTAL + 1); // los archivos y sus huellas
  });

  it('una instalación que falla no toca la versión que funciona', async () => {
    const almacen = cachesDeMentira();
    await publicar(almacen, 1, HUELLAS);
    const sinRed = async () => { throw new Error('sin red'); };
    await expect(publicar(almacen, 2, { ...HUELLAS, './styles/main.css': 'otra' }, sinRed)).rejects.toThrow();
    expect(almacen.todos.get('finko-v1').m.size).toBe(TOTAL + 1);

    // La siguiente no se fía de la que quedó a medias: copia de la que terminó.
    expect(await publicar(almacen, 3, { ...HUELLAS, './styles/main.css': 'otra' })).toEqual(['/styles/main.css']);
  });

  it('si el caché anterior no trae huellas (versión vieja), baja todo', async () => {
    const almacen = cachesDeMentira();
    await publicar(almacen, 1, HUELLAS);
    almacen.todos.get('finko-v1').m.delete('https://finko.test/__huellas');
    expect(await publicar(almacen, 2, HUELLAS)).toHaveLength(TOTAL);
  });
});

// ── ADR 294 D3: cada página recibe los archivos de su propia versión ─────────

describe('service-worker.js - la versión anterior se queda hasta la siguiente (PERF.19)', () => {
  const de = (n, ...rutas) => Object.fromEntries(['./', './index.html', ...rutas].map((r) => [r, `v${n}`]));

  /** El SW real, con una lista corta en vez de la suya. */
  async function conLista(almacen, n, ...rutas) {
    const huellas = de(n, ...rutas);
    const version = await instalar(almacen, n, huellas);
    // La lista del SW es la del repo: acá solo interesa lo que cambia entre versiones.
    const { m } = almacen.todos.get(`finko-v${n}`);
    for (const u of [...m.keys()]) {
      const ruta = `.${new URL(u).pathname}`;
      if (ruta !== './__huellas' && !(ruta in huellas)) m.delete(u);
    }
    for (const r of rutas) m.set(new URL(r, 'https://finko.test/').href, `v${n} ${r}`);
    return version;
  }

  it('activarse no copia archivos: deja el caché anterior y borra los demás', async () => {
    const almacen = cachesDeMentira();
    await conLista(almacen, 1, './app/finko-UNO.js');
    await conLista(almacen, 2, './app/finko-DOS.js');
    expect([...almacen.todos.keys()]).toEqual(['finko-v1', 'finko-v2']);
    await conLista(almacen, 3, './app/finko-TRES.js');
    expect([...almacen.todos.keys()]).toEqual(['finko-v2', 'finko-v3']);
  });

  it('una página que abrió antes de actualizarse sigue recibiendo lo suyo, sin red', async () => {
    const almacen = cachesDeMentira();
    await conLista(almacen, 1, './app/finko-UNO.js');
    const { abrir } = await conLista(almacen, 2, './app/finko-DOS.js');
    expect(await abrir('/app/finko-UNO.js')).toMatch(/^v1 /);
    expect(await abrir('/app/finko-DOS.js')).toMatch(/^v2 /);
  });

  it('abrir la app da siempre la versión nueva, aunque la anterior siga guardada', async () => {
    const almacen = cachesDeMentira();
    await conLista(almacen, 1);
    const { abrir } = await conLista(almacen, 2);
    expect(await abrir('/', 'navigate')).toMatch(/^v2 /);
    expect(await abrir('/?accion=gasto', 'navigate')).toMatch(/^v2 /);
    expect(await abrir('/una-ruta-que-no-existe', 'navigate')).toMatch(/^v2 /);
  });

  it('si ninguna versión anterior trae huellas, no borra ninguna', async () => {
    const almacen = cachesDeMentira();
    await conLista(almacen, 1, './modules/viejo.js');
    almacen.todos.get('finko-v1').m.delete('https://finko.test/__huellas');
    const { abrir } = await conLista(almacen, 2);
    expect(await abrir('/modules/viejo.js')).toMatch(/^v1 /);
  });
});

// `sw-register.js` es un <script> clásico que no se puede importar y su rama
// de producción no corre en localhost: se guarda leyendo el texto, igual que
// el SW arriba.
describe('sw-register.js - aviso de versión nueva (UPD.3)', () => {
  const REGISTRO = readFileSync(join(RAIZ, 'modules/infra/sw-register.js'), 'utf-8');

  it('una versión nueva nunca recarga la página sola: la persona decide con el botón', () => {
    expect(REGISTRO).not.toMatch(/location\.reload\(/);
  });

  it('deja las dos señales que lee sw-aviso.js: la marca en <html> y el evento', () => {
    expect(REGISTRO).toContain("document.documentElement.dataset.swActualizacion = 'lista'");
    expect(REGISTRO).toContain("new CustomEvent('sw:actualizacion-lista')");
  });

  it('busca la versión nueva cuando la app ya abrió, no mientras abre (PERF.18)', () => {
    expect(REGISTRO).toContain("window.addEventListener('load', _registrar, { once: true })");
  });

  it('la primera instalación no avisa: sin controlador anterior no hay versión vieja', () => {
    expect(REGISTRO).toMatch(/if \(!anterior\) return;/);
  });
});
