/**
 * sin-uso.test.js - al quitar algo de la app, se va también lo que tenía detrás
 * (pedido del usuario, 2026-12-28). Corre `scripts/sin-uso.js` con las demás
 * pruebas: así no depende de que quien cierre la tarea se acuerde.
 */

import { describe, it, expect } from 'vitest';
import { execFileSync } from 'node:child_process';
import { alcanzables, clasesDe, exportados, nuevos, porPartes, sinComentarios } from '../../scripts/sin-uso.js';

describe('sin-uso.js - qué cuenta como uso', () => {
  it('llega a un archivo por import, por import() y por worker; no a uno suelto', () => {
    const codigos = new Map([
      ['modules/ui/a.js', "import { b } from './b.js';\nconst c = () => import('../infra/c.js');"],
      ['modules/ui/b.js', "new Worker(new URL('./w.js', aqui));"],
      ['modules/infra/c.js', ''], ['modules/ui/w.js', ''], ['modules/ui/suelto.js', "import './b.js';"],
    ]);
    expect([...alcanzables(codigos, ['modules/ui/a.js'])].sort()).toEqual(['modules/infra/c.js', 'modules/ui/a.js', 'modules/ui/b.js', 'modules/ui/w.js']);
  });

  it('un comentario no es uso, y una dirección no es un comentario', () => {
    expect(sinComentarios("// usa viejo()\nconst u = 'https://x.co'; // viejo\n/** viejo */\nconst t = 'image/*';")).not.toContain('viejo');
    expect(sinComentarios("const u = 'https://x.co';")).toContain('https://x.co');
  });

  it('un nombre armado por partes cuenta para todo lo que empieza o termina así', () => {
    const armado = porPartes(['class="cat-${id}"', 'class="${base}--largo"', '"tono-" + n']);
    expect(['cat-mercado', 'fila--largo', 'tono-3'].map(armado)).toEqual([true, true, true]);
    expect(armado('hero-limites')).toBe(false);
  });

  it('lee lo exportado y las clases, sin confundir decimales ni archivos', () => {
    expect([...exportados('export function a() {}\nexport const b = 1;\nfunction c() {}\nexport async function d() {}')]).toEqual(['a', 'b', 'd']);
    expect([...clasesDe('.uno > .dos--x:not(.tres) { margin: .5em; background: url(foto.png); }\n@media (min-width: 10.5px) { .cuatro { top: 0 } }')].sort()).toEqual(['cuatro', 'dos--x', 'tres', 'uno']);
  });

  it('solo reclama lo que no estaba anotado', () => {
    expect(nuevos({ clases: { vieja: 'a.css', nueva: 'b.css' } }, { clases: ['vieja'] })).toEqual([{ grupo: 'clases', nombre: 'nueva', donde: 'b.css' }]);
  });
});

describe('la app', () => {
  it('no deja nada nuevo sin uso', () => {
    let salida = '';
    try {
      execFileSync(process.execPath, ['scripts/sin-uso.js'], { encoding: 'utf8' });
    } catch (e) {
      salida = e.stdout || e.message;
    }
    expect(salida, 'Borrar lo que este cambio dejó sin uso').toBe('');
  });
});
