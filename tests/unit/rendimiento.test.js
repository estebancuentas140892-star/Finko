/**
 * rendimiento.test.js - el tope que no deja que Finko se vuelva lenta (PERF.22, ADR 379).
 *
 * Mide lo que se publica (`dist/`), no la velocidad: un reloj da distinto en cada
 * computador, y estas cuentas no. Cada una es algo que ya la frenó en un Redmi Note 11.
 *
 * Si una falla: primero se quita lo que sobra o se escribe de otra forma. Un tope solo
 * se sube midiendo antes con `pnpm perf:fluidez`, y se dice en el PR (METODO, sección 3).
 */

import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { sinArchivar } from '../../scripts/repartir-selectores.js';
import { apartarDibujos, sinRelleno } from '../../scripts/html-ligero.js';
import { apartarDegradados } from '../../modules/ui/shell.js';

/** En paréntesis, lo que pesaba el 2026-12-28. */
const TOPES = {
  codigo:   3_800_000, // (3.616.000) bytes del JS: el teléfono lo lee entero al abrir
  estilos:  1_380_000, // (1.317.000) bytes del CSS
  html:       690_000, // (659.000) bytes de index.html
  piezas:       2_750, // (2.626) etiquetas que se preparan al abrir, sin contar los dibujos apartados
  reglas:         150, // (142) reglas que se le prueban a todos los elementos en cada toque
};
const AYUDA = 'Finko se está poniendo pesada: quitar lo que sobra o escribirlo de otra forma antes de subir este tope (OPERACION, sección 4)';

let dist;
let html;
let js;
let css;
beforeAll(() => {
  dist = mkdtempSync(join(tmpdir(), 'finko-tope-'));
  execFileSync(process.execPath, ['scripts/publicar.js', dist], { cwd: process.cwd(), stdio: 'pipe' });
  const junto = (fin) => readFileSync(join(dist, 'app', readdirSync(join(dist, 'app')).find((f) => f.endsWith(fin))), 'utf-8');
  html = readFileSync(join(dist, 'index.html'), 'utf-8');
  js = junto('.js');
  css = junto('.css');
});
afterAll(() => rmSync(dist, { recursive: true, force: true }));

const APARTADOS = /<svg aria-hidden="true" focusable="false" style="display:none">[\s\S]*?<\/svg>/;
const dibujos = (texto) => texto.match(/<symbol\b/g)?.length ?? 0;

describe('lo que se publica no pasa de su tope', () => {
  it('el código', () => expect(Buffer.byteLength(js), AYUDA).toBeLessThan(TOPES.codigo));
  it('los estilos', () => expect(Buffer.byteLength(css), AYUDA).toBeLessThan(TOPES.estilos));
  it('la página', () => expect(Buffer.byteLength(html), AYUDA).toBeLessThan(TOPES.html));

  it('las piezas que se preparan al abrir', () => {
    expect(html.replace(APARTADOS, '').match(/<[a-z]/gi).length, AYUDA).toBeLessThan(TOPES.piezas);
  });

  it('las reglas que se prueban a todos los elementos', () => {
    expect(sinArchivar(css).length, `${AYUDA}. Terminar la regla en una clase: ".algo__parte", no ".algo > *"`).toBeLessThan(TOPES.reglas);
  });
});

describe('lo que ya se arregló no se devuelve', () => {
  it('los dibujos van apartados: solo quedan los que traen su propio degradado', () => {
    const antes = readFileSync('index.html', 'utf-8');
    const apartados = APARTADOS.exec(html)[0];
    expect(dibujos(html)).toBe(dibujos(antes));
    expect(dibujos(html) - dibujos(apartados)).toBeLessThan(10);
    expect(apartados).not.toMatch(/<(?:linearGradient|radialGradient|pattern|clipPath|mask|filter)\b/);
  });

  it('una ventana que no se ha abierto no se prepara', () => {
    expect(css).toContain('.modal-overlay:not([data-vivo]):not([data-open]){display:none!important}');
  });

  it('la barra de abajo solo anima lo que se mueve sin volver a pintar', () => {
    const fuente = readFileSync('styles/aspecto.css', 'utf-8');
    const regla = /body:not\(\.kid\) \.sidebar \.nav-item \{[^}]*\}/.exec(fuente)[0];
    expect(/transition:([^;]+);/.exec(regla)[1].trim()).toBe('transform var(--fk-transition-fast)');
  });
});

describe('cambiar de claro a oscuro calcula la página una sola vez (PERF.23)', () => {
  it('ningún ::selection alcanza a <html>', () => {
    const reglas = css.match(/[^{}]*::selection[^{}]*(?=\{)/g) ?? [];
    expect(reglas.length).toBeGreaterThan(0);
    reglas.flatMap((r) => r.split(',')).filter((s) => s.includes('::selection')).forEach((s) => expect(s.trim()).toMatch(/^body(?: \*?)?::selection$/));
  });

  it('los degradados que no dependen del tema salen del body, y los demás se quedan', () => {
    const antes = readFileSync('index.html', 'utf-8');
    document.body.innerHTML = /<svg width="0" height="0"[^>]*>[\s\S]*?<\/svg>/.exec(antes)[0];
    const ids = () => [...document.querySelectorAll('[id]')].map((e) => e.id).sort();
    const todos = ids();
    apartarDegradados();
    const aparte = document.querySelector('html > svg');
    expect(aparte.querySelectorAll('stop').length).toBeGreaterThan(500);
    expect(aparte.innerHTML).not.toContain('var(');
    expect(document.querySelector('body > svg > #barra-oro')).not.toBeNull();
    expect(ids()).toEqual(todos);
    apartarDegradados();
    expect(document.querySelectorAll('html > svg').length).toBe(1);
    aparte.remove();
  });
});

describe('sinArchivar()', () => {
  it('cuenta las que terminan sin clase, id, atributo ni etiqueta', () => {
    expect(sinArchivar('.a > *{x:1}.b:is(.c,.d){x:1}:is(.e, .f):hover{x:1}.g > :first-child{x:1}')).toEqual(['.a > *', ':is(.e, .f):hover', '.g > :first-child']);
  });

  it('una sola opción sí se archiva, y un @keyframes no cuenta', () => {
    expect(sinArchivar('.a :where(.b):not(._){x:1}@media (x){.c [d]{x:1}}@keyframes y{from{x:1}50%{x:2}}')).toEqual([]);
  });
});

describe('html-ligero.js', () => {
  const SPRITE = '<svg width="0" height="0" aria-hidden="true"><defs><linearGradient id="g"/></defs><symbol id="uno"><path/></symbol><symbol id="dos"><pattern id="p"/></symbol></svg>';

  it('mueve los dibujos sueltos y deja los degradados y los que traen los suyos', () => {
    const r = apartarDibujos(`<body>${SPRITE}<main></main></body>`);
    expect(r).toBe('<body><svg aria-hidden="true" focusable="false" style="display:none"><symbol id="uno"><path/></symbol></svg>\n'
      + '<svg width="0" height="0" aria-hidden="true"><defs><linearGradient id="g"/></defs><symbol id="dos"><pattern id="p"/></symbol></svg><main></main></body>');
  });

  it('si no encuentra los dibujos, no se publica', () => {
    expect(() => apartarDibujos('<body></body>')).toThrow(/no aparece/);
    expect(() => apartarDibujos('<svg width="0" height="0"></svg>')).toThrow(/no hay dibujos/);
  });

  it('quita comentarios y sangría, y conserva el salto entre palabras', () => {
    expect(sinRelleno('<p>\n    uno\n    <b>dos</b> tres <!-- nota --></p>')).toBe('<p>\nuno\n<b>dos</b> tres </p>');
  });
});
