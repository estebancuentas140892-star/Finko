import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { BANCOS_CO } from '../../modules/core/constants.js';
import { logoSuelto } from '../../modules/infra/logo-suelto.js';
import { colorDeNoche } from '../../modules/infra/tonos.js';

const HTML = readFileSync('index.html', 'utf8');
const LUGARES = [...BANCOS_CO.filter(b => b.simbolo).map(b => b.id), 'Otro'];

describe('el logo sin cuadro de la primera vez (ADR 394 D9)', () => {
  it.each(LUGARES)('%s usa dibujos que existen, con un color de día y otro de noche', (id) => {
    const svg = logoSuelto(id);
    const usados = [...svg.matchAll(/href="#([^"]+)"/g)].map(m => m[1]);
    expect(usados.length).toBeGreaterThan(0);
    for (const u of usados) expect(HTML).toContain(`id="${u}"`);
    expect(svg).toMatch(/--dia:#[0-9a-f]{6};--noche:#[0-9a-f]{6}/i);
    expect(svg).toContain('aria-hidden="true"');
  });

  it('cada lugar tiene sus propios metales: ninguno pinta el de otro', () => {
    const ids = LUGARES.flatMap(id => [...logoSuelto(id).matchAll(/<linearGradient id="([^"]+)"/g)].map(m => m[1]));
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('de noche, un color oscuro sube de tono, un negro pasa a plata y uno claro no cambia', () => {
    expect(colorDeNoche('#111111')).toBe('#e6eaf0');
    expect(colorDeNoche('#ffcc00')).toBe('#ffcc00');
    expect(colorDeNoche('#004481')).not.toBe('#004481');
  });
});
