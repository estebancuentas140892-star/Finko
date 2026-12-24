/**
 * Las portadas del teléfono (ADR 285): el degradado lo pinta un
 * pseudo-elemento, que axe no ve. Aquí se mide el contraste de verdad, contra
 * los dos extremos del degradado y con las hojas del logo encima.
 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, it, expect } from 'vitest';

const css = (archivo) => readFileSync(resolve(process.cwd(), 'styles', archivo), 'utf8');
const tokens = (archivo) => Object.fromEntries([...css(archivo).matchAll(/--fk-(portada-[a-z0-9-]+):\s*([^;]+);/g)].map(([, id, valor]) => [id, valor]));

const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const BLANCO = [255, 255, 255];
/** `arriba` con esa opacidad, puesto sobre `abajo`. */
const sobre = (arriba, opacidad, abajo) => arriba.map((c, i) => c * opacidad + abajo[i] * (1 - opacidad));
const luz = (color) => {
  const [r, g, b] = color.map((c) => c / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contraste = (a, b) => {
  const [clara, oscura] = [luz(a), luz(b)].sort((x, y) => y - x);
  return (clara + 0.05) / (oscura + 0.05);
};

const oscuro = tokens('tokens.css');
const claro = { ...oscuro, ...tokens('themes.css') };
const HOJAS = Number(css('aspecto.css').match(/fill-opacity='([.\d]+)'/)[1]);
const TINTA_2 = Number(oscuro['portada-tinta-2'].match(/([\d.]+)\)$/)[1]);
const PARTES = ['inicio', 'gast', 'fijos', 'deudas', 'presupuesto', 'mas', 'tesoreria', 'fondo', 'apartados', 'metas', 'inversion', 'personales'];

describe.each([['oscuro', oscuro], ['claro', claro]])('portadas, tema %s', (_, t) => {
  it.each(PARTES)('%s: el texto se lee en todo el degradado', (parte) => {
    for (const n of [1, 2]) {
      const fondo = sobre(BLANCO, HOJAS, rgb(t[`portada-${parte}-${n}`]));
      expect(contraste(rgb(t['portada-tinta']), fondo)).toBeGreaterThanOrEqual(4.5);
      expect(contraste(sobre(BLANCO, TINTA_2, fondo), fondo)).toBeGreaterThanOrEqual(4.5);
    }
  });

  it('Registrar: el título se lee en todo el degradado', () => {
    for (const n of [1, 2]) expect(contraste(rgb(t['portada-registrar-tinta']), rgb(t[`portada-registrar-${n}`]))).toBeGreaterThanOrEqual(4.5);
  });
});
