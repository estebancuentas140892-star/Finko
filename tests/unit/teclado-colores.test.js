/**
 * El teclado de los valores (ADR 401): lo escrito se lee en cada tecla, de día
 * y de noche, también en la parte menos contrastada de su degradado.
 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, it, expect } from 'vitest';

const css = (archivo) => readFileSync(resolve(process.cwd(), 'styles', archivo), 'utf8');
const colores = (archivo, nombre) => css(archivo).match(new RegExp(`--fk-kp-${nombre}:\\s*([^;]+);`))?.[1].match(/#[0-9a-f]{6}/g) ?? [];

function luz(color) {
  const [r, g, b] = [1, 3, 5]
    .map((i) => parseInt(color.slice(i, i + 2), 16) / 255)
    .map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
const contraste = (a, b) => {
  const [clara, oscura] = [luz(a), luz(b)].sort((x, y) => y - x);
  return (clara + 0.05) / (oscura + 0.05);
};

describe.each([['de noche', 'tokens.css'], ['de día', 'themes.css']])('el teclado %s', (_tema, archivo) => {
  it.each([['tecla', 'tinta'], ['signo', 'signo-tinta'], ['apagada', 'tinta'], ['tecla', 'apoyo']])('%s con %s pasa de 4,5', (fondo, tinta) => {
    const [letra] = colores(archivo, tinta);
    const fondos = colores(archivo, fondo);
    expect(fondos.length).toBeGreaterThan(0);
    for (const f of fondos) expect(contraste(letra, f)).toBeGreaterThanOrEqual(4.5);
  });
});
