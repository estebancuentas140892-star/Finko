/**
 * relevo.test.js - otra cuenta puede seguir lo que una sesión dejó a medias,
 * aunque se haya quedado sin uso sin avisar (pedido del usuario, 2026-12-28).
 */

import { describe, it, expect } from 'vitest';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { adrRepetidos, bloqueDe, campo, haceCuanto, reglasSinUnir, sigueDe, siguientePaso, situacion, vamosEn } from '../../scripts/relevo.js';

const RELEVO = `## 2. Frentes abiertos

### Fijos (cuenta de Esteban)
- **Rama:** \`claude/fijos\`, ADR 312.
- **Ya funciona:** la lista. **Siguiente paso:** las pruebas de
  \`fijos.js\`
- **Se espera:** el visto del usuario

### Otro (cuenta de Linay)
- **Rama:** \`claude/fijos-2\`. **Siguiente paso:** nada.

---

## 3. Claude Design
`;

describe('relevo.js - leer en qué iba', () => {
  it('encuentra el bloque de una rama, sin confundirla con otra parecida', () => {
    expect(bloqueDe(RELEVO, 'claude/fijos').titulo).toBe('Fijos (cuenta de Esteban)');
    expect(bloqueDe(RELEVO, 'claude/fijos-2').texto).not.toContain('---');
    expect(bloqueDe(RELEVO, 'claude/nadie')).toBeNull();
  });

  it('saca el siguiente paso y lo que espera', () => {
    const { texto } = bloqueDe(RELEVO, 'claude/fijos');
    expect(campo(texto, 'Siguiente paso')).toBe('las pruebas de `fijos.js`');
    expect(campo(texto, '(?:Se|Lo que se) espera')).toBe('el visto del usuario');
    expect(campo(texto, 'Sin probar')).toBeNull();
    expect(campo(undefined, 'Siguiente paso')).toBeNull();
  });

  it('manda el "Sigue:" más reciente, y no se lleva la firma del commit', () => {
    expect(sigueDe(['docs: nada', 'wip(a): dos\n\nSigue: b.js,\nfalta guardar\n\nCo-Authored-By: X <x@y>', 'wip(a): uno\n\nSigue: viejo'])).toBe('b.js, falta guardar');
    expect(sigueDe(['wip(a): uno'])).toBeNull();
  });

  it('un avance viejo no le gana al bloque que se escribió después', () => {
    const bloque = { texto: '- **Siguiente paso:** unirlo.' };
    expect(siguientePaso(['wip(a): x\n\nSigue: c.js', 'docs: y'], bloque)).toBe('c.js');
    expect(siguientePaso(['docs: cierre', 'wip(a): x\n\nSigue: c.js'], bloque)).toBe('unirlo.');
    expect(siguientePaso(['docs: cierre', 'wip(a): x\n\nSigue: c.js'], null)).toBe('c.js');
  });

  it('dice qué reglas escribió una rama que main no tiene', () => {
    const base = '# Diseño\n- Una\n- Dos';
    expect(reglasSinUnir('# Diseño nuevo\n- Una\n- Dos, mejor\n1. Tres', base, base)).toEqual(['- Dos, mejor', '1. Tres']);
    expect(reglasSinUnir('- Una\n1. Tres', base, `${base}\n1. Tres`)).toEqual([]);
  });

  it('es libre al pasar un día, salvo que espere algo', () => {
    expect(situacion(2, null)).toMatch(/^EN CURSO/);
    expect(situacion(25, null)).toMatch(/^LIBRE/);
    expect(situacion(25, 'un dibujo')).toBe('ESPERA: un dibujo');
    expect([0.2, 5, 72].map(haceCuanto)).toEqual(['hace 12 min', 'hace 5 h', 'hace 3 días']);
  });

  it('avisa si dos tomaron el mismo ADR', () => {
    expect(adrRepetidos([{ number: 1, title: 'Uno (ADR 312 y 315)' }, { number: 2, title: 'Dos (MANO.2, ADR 315)' }, { number: 3, title: 'Tres' }])).toEqual([['315', [1, 2]]]);
  });

  it('dice en qué sección vamos, también con el relevo de verdad', () => {
    expect(vamosEn('## 2\n\n**Vamos en:** Primera impresión. Sigue Inicio.')).toBe('Primera impresión');
    expect(vamosEn('nada')).toBeNull();
    expect(vamosEn(readFileSync('docs/RELEVO.md', 'utf8'))).not.toBeNull();
  });
});

describe('.githooks/commit-msg - ningún avance se sube sin decir qué sigue', () => {
  const probar = (mensaje, FK_AVANCE = '1') => {
    const dir = mkdtempSync(join(tmpdir(), 'finko-msg-'));
    const archivo = join(dir, 'MSG');
    writeFileSync(archivo, mensaje);
    const { status } = spawnSync('sh', ['.githooks/commit-msg', archivo], { env: { ...process.env, FK_AVANCE } });
    rmSync(dir, { recursive: true });
    return status;
  };

  it('pide el nombre y el "Sigue:"', () => {
    expect(probar('wip(fijos): la lista\n\nSigue: fijos.js, falta el mes')).toBe(0);
    expect(probar('wip(fijos): la lista')).toBe(1);
    expect(probar('wip(fijos): la lista\n\nSigue:  ')).toBe(1);
    expect(probar('feat(fijos): la lista\n\nSigue: algo')).toBe(1);
  });

  it('un commit normal no lo pide', () => {
    expect(probar('feat(fijos): la lista', '')).toBe(0);
  });
});
