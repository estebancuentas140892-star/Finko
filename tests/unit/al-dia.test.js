/**
 * La revisión de lo desactualizado (scripts/al-dia.js, METODO sección 3). La
 * primera prueba es la que cuida: ningún documento enlaza a algo que ya no está.
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { documentos, enlacesDe, enlacesRotos, pideLegales, porRevisar, techos } from '../../scripts/al-dia.js';

describe('los documentos, al día', () => {
  it('ningún enlace lleva a un archivo que ya no existe', () => {
    const rotos = documentos().flatMap(d => enlacesRotos(d, readFileSync(d, 'utf8')).map(e => `${d}: ${e}`));
    expect(rotos).toEqual([]);
  });

  it('no cuenta los de internet, las anclas ni los ejemplos en código', () => {
    const texto = 'Ver [a](a.md#uno), [b](https://x.co), [c](#dos), `[d](d.md)` y\n```\n[e](e.md)\n```\n[`f`](../f.md)';
    expect(enlacesDe(texto)).toEqual(['a.md', '../f.md']);
    expect(enlacesRotos('docs/x.md', texto, r => r === 'docs/a.md')).toEqual(['../f.md']);
  });

  it('dice qué documento nombra lo que cambió y se quedó atrás', () => {
    const textos = [
      ['docs/MAPA.md', 'vive en `ui/voz.js`'],
      ['docs/contexto/voz.md', 'vive en `ui/voz.js`'],
      ['docs/changelog/2026-05.md', 'nació `ui/voz.js`'],
      ['README.md', 'otra cosa'],
    ];
    expect(porRevisar(['modules/ui/voz.js', 'docs/contexto/voz.md'], textos)).toEqual([['docs/MAPA.md', ['modules/ui/voz.js']]]);
  });

  it('pide leer los textos legales si cambia qué se guarda o a dónde se conecta', () => {
    expect(pideLegales(['modules/infra/nube.js'])).toBe(true);
    expect(pideLegales(['vercel.json', 'docs/legal/politica-de-privacidad.md'])).toBe(false);
    expect(pideLegales(['modules/ui/franja.js'])).toBe(false);
  });

  it('lee los techos de la skill', () => {
    const t = Object.fromEntries(techos(readFileSync('.claude/skills/cerrar-tarea/SKILL.md', 'utf8')));
    expect(t['docs/METODO.md']).toBe(12);
    expect(t['docs/DISENO.md']).toBe(10);
  });
});
