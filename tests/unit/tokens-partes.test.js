/**
 * Un color para cada parte (ADR 272): los catorce existen en los dos temas,
 * ninguno se repite y todo se lee encima.
 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, it, expect } from 'vitest';
import { PARTES } from '../../modules/infra/partes.js';

const css = (archivo) => readFileSync(resolve(process.cwd(), 'styles', archivo), 'utf8');

/**
 * Los `--fk-parte-*` de un archivo, cada uno con sus colores: dos si es un
 * degradado ({ 'gast': ['#...', '#...'], 'gast-fuerte': ['#...'] }).
 */
function colores(archivo) {
  const filas = css(archivo).matchAll(/--fk-parte-([a-z-]+):\s*([^;]+);/g);
  return Object.fromEntries([...filas].map(([, id, valor]) => [id, valor.match(/#[0-9a-f]{6}/g)]));
}

function luz(color) {
  const [r, g, b] = [1, 3, 5]
    .map((i) => parseInt(color.slice(i, i + 2), 16) / 255)
    .map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contraste(a, b) {
  const [clara, oscura] = [luz(a), luz(b)].sort((x, y) => y - x);
  return (clara + 0.05) / (oscura + 0.05);
}

// "Guardar una copia" usa el color de Ajustes: no es una sección aparte.
const ids = PARTES.map((p) => p.id).filter((id) => id !== 'copia');

describe.each([
  ['oscuro', 'tokens.css', '#ffffff'],
  ['claro', 'themes.css', '#1a1a1a'],
])('colores de las partes, tema %s', (_tema, archivo, texto) => {
  const c = colores(archivo);

  it('cada parte tiene su fondo y su fuerte, y ninguno se repite', () => {
    expect(ids).toHaveLength(14);
    for (const id of ids) {
      expect(c[id], id).toHaveLength(2);
      expect(c[`${id}-fuerte`], id).toHaveLength(1);
    }
    expect(new Set(ids.flatMap((id) => [...c[id], ...c[`${id}-fuerte`]])).size).toBe(42);
  });

  it.each(ids)('%s: se lee el texto y se distingue el ícono', (id) => {
    const [fuerte] = c[`${id}-fuerte`];
    expect(contraste(fuerte, c.sobre[0])).toBeGreaterThanOrEqual(3);
    for (const fondo of c[id]) {
      expect(contraste(fondo, texto)).toBeGreaterThanOrEqual(4.5);
      expect(contraste(fuerte, fondo)).toBeGreaterThanOrEqual(3);
    }
  });
});
