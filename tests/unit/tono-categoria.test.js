/**
 * tono-categoria.test.js - un tono por categoría de gasto (GAS.8a, ADR 182 D1 y 319 D2).
 *
 * Cada categoría pinta su teja con un token `--fk-cat-*` que tiene que
 * existir en los dos temas; la teja lo recibe como `data-cat`.
 */

import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { CATEGORIAS_GASTO, CATEGORIAS_GASTO_USUARIO, TONO_CATEGORIA, tonoDeCategoria } from '../../modules/core/constants.js';
import { tejaCategoria } from '../../modules/infra/icons.js';

const leer = (p) => readFileSync(resolve(process.cwd(), p), 'utf8');
const TOKENS = leer('styles/tokens.css');
const TEMAS = leer('styles/themes.css');
const ATOMOS = leer('styles/components/atoms.css');

describe('tonoDeCategoria (ADR 182 D1)', () => {
  it('cada categoría que se ofrece tiene su propio tono (ADR 319 D2)', () => {
    const tonos = CATEGORIAS_GASTO_USUARIO.map(tonoDeCategoria);
    expect(new Set(tonos).size).toBe(tonos.length);
    for (const t of [TOKENS, TEMAS]) {
      const valores = tonos.map(x => t.match(new RegExp(`--fk-cat-${x}:\\s+(#\\w+)`))[1]);
      expect(new Set(valores).size).toBe(tonos.length);
    }
  });

  it('las parientes toman el tono de su familia y lo que no está, el neutro', () => {
    expect(tonoDeCategoria('Carro o moto')).toBe('carro');
    expect(tonoDeCategoria('Alimentación')).toBe('mercado');
    expect(tonoDeCategoria('Vivienda')).toBe('hogar');
    expect(tonoDeCategoria('Mi categoría propia')).toBe('otros');
  });

  it('cada tono tiene su token en los dos temas y su regla de teja', () => {
    const tonos = new Set([...CATEGORIAS_GASTO.map(tonoDeCategoria), ...Object.values(TONO_CATEGORIA)]);
    for (const t of tonos) {
      expect(TOKENS, t).toMatch(new RegExp(`--fk-cat-${t}:\\s+#`));
      expect(TEMAS, t).toMatch(new RegExp(`--fk-cat-${t}:\\s+#`));
      expect(ATOMOS, t).toContain(`.cat-teja[data-cat="${t}"]`);
    }
  });
});

describe('lo que se pagó en otra parte lleva el color de esa parte (ADR 365)', () => {
  it('un gasto fijo y una deuda, aunque los muestre Análisis', () => {
    expect(tejaCategoria('i-recurring', 'gastos', tonoDeCategoria('Gastos fijos'))).toContain('data-dom="fijos"');
    expect(tejaCategoria('i-deudas', 'gastos', tonoDeCategoria('Deudas'))).toContain('data-dom="compromisos"');
    expect(tejaCategoria('p-mercado', 'gastos', tonoDeCategoria('Mercado'))).toContain('data-dom="gastos"');
  });

  it('en el teléfono, cada una va en su sello', () => {
    const aspecto = leer('styles/aspecto.css');
    for (const [dom, parte] of [['fijos', 'fijos'], ['compromisos', 'deudas'], ['personales', 'personales']]) {
      expect(aspecto).toContain(`.cat-teja[data-dom="${dom}"] { background: var(--fk-sello-${parte});`);
    }
  });
});

describe('tejaCategoria con tono', () => {
  it('lleva data-cat solo si recibe tono', () => {
    expect(tejaCategoria('c-mercado', 'gastos', 'mercado')).toContain('data-cat="mercado"');
    expect(tejaCategoria('c-mercado', 'gastos')).not.toContain('data-cat');
  });
});
