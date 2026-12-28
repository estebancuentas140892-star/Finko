/**
 * repartir-selectores.test.js - el CSS que se publica pinta lo mismo (PERF.21, ADR 373).
 *
 * Una regla que termina en `:is(.a, .b)` se le prueba a todos los elementos en
 * cada toque. Al publicar se reparte; acá se cuida que gane la misma regla que
 * antes y que no se escape ninguna.
 */

import { describe, it, expect } from 'vitest';
import { readdirSync, readFileSync } from 'node:fs';
import { peso, porComas, repartir, repartirSelectores } from '../../scripts/repartir-selectores.js';

describe('peso()', () => {
  it.each([
    ['.a', [0, 1, 0]],
    ['#a .b > li::before', [1, 1, 2]],
    ['body:not(.kid) :is(.a, #b)', [1, 1, 1]],
    [':where(#a, .b) [x="1, 2"]:hover', [0, 2, 0]],
    ['*', [0, 0, 0]],
    ['.a:has(> .b .c)', [0, 3, 0]],
  ])('%s', (s, p) => expect(peso(s)).toEqual(p));
});

describe('repartir()', () => {
  it('una regla por opción', () => {
    expect(repartir('body :is(.a, .b)::before')).toEqual(['body .a::before', 'body .b::before']);
  });

  it('completa el peso de la opción más débil', () => {
    const r = repartir(':is(.a, #b .c)');
    expect(r).toHaveLength(2);
    r.forEach((s) => expect(peso(s)).toEqual([1, 1, 0]));
  });

  it('baja con :where la que pesa más en otra columna', () => {
    repartir(':is(.a.b.c, #d)').forEach((s) => expect(peso(s)).toEqual([1, 0, 0]));
  });

  it('lo de :where sigue sin pesar', () => {
    expect(repartir(':where(.a, .b)')).toEqual([':where(.a)', ':where(.b)']);
  });

  it.each(['.x:is(.a, .b)', 'button:is(.a, .b)', '.a > *', ':is(.a > *, .b > *):nth-child(2)', ':not(.a, .b)', 'div :is(.a .b, .c .d)'])(
    'no toca %s', (s) => expect(repartir(s)).toEqual([s]),
  );
});

describe('repartirSelectores()', () => {
  it('entra a los @media y deja quietos los @keyframes', () => {
    const css = "@media (min-width: 1px) { :is(.a, .b) { color: red; } }\n@keyframes x { from { top: 0; } }";
    const r = repartirSelectores(css);
    expect(r).toContain('.a,.b{ color: red; }');
    expect(r).toContain('@keyframes x { from { top: 0; } }');
  });

  it('una comilla o una llave en un comentario o un texto no lo confunden', () => {
    const r = repartirSelectores("/* it's { */ :is(.a, .b)::after { content: '}{/* no */'; }");
    expect(r).toContain('.a::after,.b::after');
    expect(r).toContain("content: '}{/* no */'");
  });

  it('en styles/ todo se reparte con su mismo peso', () => {
    for (const archivo of readdirSync('styles').filter((f) => f.endsWith('.css'))) {
      const css = repartirSelectores(readFileSync(`styles/${archivo}`, 'utf-8'));
      // Repartir lo ya repartido no cambia nada: no quedó ninguna pendiente.
      expect(repartirSelectores(css)).toBe(css);
    }
    for (const s of porComas(':is(.a, .b), .c')) for (const x of repartir(s)) expect(peso(x)).toEqual(peso(s));
  });
});
