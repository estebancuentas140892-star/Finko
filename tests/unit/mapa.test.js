/**
 * mapa.test.js - el mapa de la app dice la verdad.
 *
 * `docs/MAPA.md` evita recorrer el código en cada pedido, pero solo si se le
 * puede creer. Un mapa viejo es peor que ninguno: manda al archivo equivocado.
 */

import { describe, it, expect } from 'vitest';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const RAIZ = process.cwd();
const leer = ruta => readFileSync(join(RAIZ, ruta), 'utf-8');
const MAPA = leer('docs/MAPA.md');
const rutasDe = texto => [...texto.matchAll(/`((?:ui|infra|core|dominio)\/[\w/.-]+\.js)`/g)].map(m => m[1]);

describe('docs/MAPA.md - lo que nombra existe', () => {
  it('cada archivo', () => {
    const perdidos = [...new Set(rutasDe(MAPA))].filter(r => !existsSync(join(RAIZ, 'modules', r)));
    expect(perdidos, 'El mapa manda a archivos que ya no están: corregir su renglón').toEqual([]);
  });

  it('cada función, en alguno de los archivos de su renglón', () => {
    const perdidas = [];
    for (const renglon of MAPA.split('\n')) {
      const codigo = rutasDe(renglon).filter(r => existsSync(join(RAIZ, 'modules', r))).map(r => leer(`modules/${r}`)).join('\n');
      if (!codigo) continue;
      for (const [, fn] of renglon.matchAll(/`([\w$]+)\(\)`/g)) {
        if (!new RegExp(`(?:function\\*? |const )${fn.replaceAll('$', '\\$')}\\b`).test(codigo)) perdidas.push(`${fn}()  en: ${renglon.slice(0, 90)}`);
      }
    }
    expect(perdidas, 'El mapa nombra funciones que ya no están ahí').toEqual([]);
  });

  it('cada hoja de estilos', () => {
    const hojas = [...MAPA.matchAll(/`([\w/-]+\.css)`/g)].map(m => m[1]);
    expect(hojas.filter(h => !existsSync(join(RAIZ, 'styles', h)))).toEqual([]);
  });

  it('cada dato de S', () => {
    const estado = leer('modules/core/state.js');
    const tabla = MAPA.slice(MAPA.indexOf('| Dato en `S`'));
    const datos = [...tabla.matchAll(/^\| (`[^|]+) \|/gm)].flatMap(([, celda]) => [...celda.matchAll(/`(\w+)`/g)].map(m => m[1]));
    expect(datos.length).toBeGreaterThan(10);
    expect(datos.filter(d => !new RegExp(`^ {4}${d}:`, 'm').test(estado))).toEqual([]);
  });
});

describe('docs/MAPA.md - lo que existe está', () => {
  it('cada archivo de modules/ui', () => {
    const nombrados = new Set(rutasDe(MAPA));
    const faltan = readdirSync(join(RAIZ, 'modules/ui')).filter(n => n.endsWith('.js')).map(n => `ui/${n}`).filter(r => !nombrados.has(r));
    expect(faltan, 'Archivo nuevo sin anotar: ponerlo en la pantalla a la que pertenece').toEqual([]);
  });

  it('cada carpeta de modules/dominio', () => {
    const carpetas = readdirSync(join(RAIZ, 'modules/dominio'));
    expect(carpetas.filter(c => !MAPA.includes(`\`${c}/\``)), 'Carpeta nueva sin anotar en la sección 2').toEqual([]);
  });

  it('cada dirección de la app', () => {
    const direcciones = [...leer('modules/infra/router.js').matchAll(/^ {2}\['([\w-]+)',\s+'sec-/gm)].map(m => m[1]);
    expect(direcciones.length).toBeGreaterThan(10);
    // `compromisos` es la sección que comparten Fijos y Deudas; `mas`, el menú.
    expect(direcciones.filter(d => !['compromisos', 'mas'].includes(d) && !MAPA.includes(`\`#${d}\``))).toEqual([]);
  });
});
