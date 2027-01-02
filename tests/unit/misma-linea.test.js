/**
 * misma-linea.test.js - las cuatro cuentas escriben y pintan igual.
 *
 * Las palabras que no se usan (`docs/DISENO.md`, secciones 3 y 6) y los colores
 * que solo viven en `tokens.css` y `themes.css` (`CLAUDE.md`, sección 5) eran
 * reglas escritas: dependían de que quien llegara las recordara. Acá fallan.
 *
 * Lo de `DE_ANTES` ya estaba el 2026-12-28. Se puede quitar, nunca sumar.
 */

import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { sinComentarios } from '../../scripts/sin-uso.js';

const RAIZ = process.cwd();
const listar = (dir, fin) => readdirSync(join(RAIZ, dir), { recursive: true })
  .map(f => `${dir}/${f.replaceAll('\\', '/')}`).filter(f => f.endsWith(fin)).sort();
const leer = ruta => readFileSync(join(RAIZ, ruta), 'utf-8');

/** Palabra entera, también junto a una tilde (`\b` corta "elegías" en "eleg"). */
const palabra = p => new RegExp(`(?<![\\p{L}\\p{N}_$.-])(?:${p})(?![\\p{L}\\p{N}_-])`, 'giu');

/** "plata" también es el nombre de una función: ahí no cuenta. */
const PROHIBIDAS = {
  'se dice "dinero"': new RegExp(`(?<!const |let |as |\\{ )${palabra('plata').source}(?! ?[=(:},)|])`, 'giu'),
  'se habla de tú, no de usted': palabra('usted|ustedes'),
  'se habla de tú, no de vos': palabra('vos|sos|tenés|podés|querés|debés|sabés|pagás|gastás|tocá|elegí|poné|agregá|revisá|mirá|guardá'),
  'Finko no avisa: "Lo verás en Inicio"': palabra('te avisamos|te avisaremos|te vamos a avisar'),
};

const DE_ANTES = {
  'modules/core/constants.js: se dice "dinero"': 6,
  'modules/infra/guardado-en.js: se dice "dinero"': 1,
  'modules/ui/orientacion.js: Finko no avisa: "Lo verás en Inicio"': 1,
  'modules/ui/recibo-fijo.js: Finko no avisa: "Lo verás en Inicio"': 2,
  'modules/dominio/ahorro/index.js: Finko no avisa: "Lo verás en Inicio"': 1,
};

/** Las palabras prohibidas de un texto: `{ regla: cuántas }`. */
function malDichas(texto) {
  return Object.fromEntries(Object.entries(PROHIBIDAS)
    .map(([regla, patron]) => [regla, (texto.match(patron) ?? []).length]).filter(([, n]) => n));
}

describe('el mismo lenguaje', () => {
  it('reconoce lo que no se dice, y no lo confunde', () => {
    expect(Object.keys(malDichas('Separa tu plata. ¿Usted ya pagó? Tenés 3 pagos. Te avisamos mañana.'))).toHaveLength(4);
    expect(malDichas('const plata = f(n); d.plata(3); mientras elegías la cuenta; var(--barra-plata-1); Daviplata')).toEqual({});
  });

  it('la app no usa palabras prohibidas', () => {
    const sobran = [];
    const revisar = (ruta, texto) => {
      for (const [regla, n] of Object.entries(malDichas(texto))) {
        const clave = `${ruta}: ${regla}`;
        if (n > (DE_ANTES[clave] ?? 0)) sobran.push(`${clave} (${n})`);
      }
    };
    revisar('index.html', leer('index.html').replace(/<!--[\s\S]*?-->/g, ''));
    for (const ruta of listar('modules', '.js')) {
      revisar(ruta, sinComentarios(leer(ruta)));
    }
    expect(sobran).toEqual([]);
  });
});

describe('el mismo diseño', () => {
  /** Cuántos colores escritos a mano tenía cada hoja: solo puede bajar. */
  const A_MANO = {
    'styles/anotar.css': 1,
    'styles/apunte.css': 4,
    'styles/aspecto.css': 3,
    'styles/botones-y-ventanas.css': 3,
    'styles/claro.css': 38, // es la hoja del tema: el fondo de día entero (ADR 406)
    'styles/components/captura.css': 87,
    'styles/factura-viva.css': 2,
    'styles/identidad.css': 36,
    'styles/inicio.css': 1,
    'styles/oscuro.css': 26,
    'styles/primer-uso.css': 4,
    'styles/tarjetas-de-banco.css': 6,
    'styles/valor.css': 1, // es el selector de los trazos blancos de un logo, que vino de aspecto.css
  };

  it('un color nuevo se define en tokens.css o themes.css, no en la hoja de una sección', () => {
    const sobran = [];
    for (const ruta of listar('styles', '.css')) {
      if (/\/(tokens|themes|iconos)\.css$/.test(ruta)) continue; // iconos.css lo escribe scripts/metal-iconos.js
      const css = leer(ruta).replace(/\/\*[\s\S]*?\*\//g, '').replace(/url\([^)]*\)/g, '');
      const n = (css.match(/:[^;{}]*?(?:#[0-9a-f]{3,8}\b|\b(?:rgb|hsl)a?\()/gi) ?? []).length;
      if (n > (A_MANO[ruta] ?? 0)) sobran.push(`${ruta}: ${n}, tenía ${A_MANO[ruta] ?? 0}`);
    }
    expect(sobran, 'Usar un var(--fk-*) que ya exista').toEqual([]);
  });
});
