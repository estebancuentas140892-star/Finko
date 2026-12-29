/**
 * aprobado.test.js - lo que se aprobó en un chat lo puede seguir otra cuenta.
 *
 * Nadie ve los chats de las demás, así que `docs/APROBADO.md` tiene que bastar:
 * cada ventana con su estado y su paso siguiente, y nada que solo abra quien
 * hizo la muestra.
 */

import { describe, it, expect } from 'vitest';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { aprobadas, aprobadoSinUnir, vamosEn, ventanaDe } from '../../scripts/relevo.js';

const leer = ruta => readFileSync(join(process.cwd(), ruta), 'utf-8');
const TEXTO = leer('docs/APROBADO.md');
const VENTANAS = TEXTO.split(/^(?=## )/m).slice(1);
const ESTADOS = ['sin dibujo', 'en diseño', 'aprobado', 'en la app', 'lista'];

describe('docs/APROBADO.md', () => {
  it('trae las 18 ventanas del orden de trabajo', () => {
    const numeros = VENTANAS.flatMap(v => {
      const m = v.match(/^## (\d+)(?: a (\d+))?\./);
      return m ? Array.from({ length: (m[2] ?? m[1]) - m[1] + 1 }, (_, i) => Number(m[1]) + i) : [];
    });
    expect(numeros).toEqual(Array.from({ length: 18 }, (_, i) => i + 1));
  });

  it('cada una dice en qué va y qué sigue', () => {
    const cojas = VENTANAS.filter(v => !ESTADOS.includes(v.match(/^- \*\*Estado:\*\* (.+)$/m)?.[1]) || !/^- \*\*Sigue:\*\* \S/m.test(v));
    expect(cojas.map(v => v.split('\n')[0])).toEqual([]);
  });

  it('la ventana en la que vamos se encuentra por su nombre', () => {
    expect(ventanaDe(TEXTO, vamosEn(leer('docs/RELEVO.md')))).toContain('**Sigue:**');
  });

  it('lo que enlaza existe, y toda imagen guardada se usa', () => {
    const enlaces = [...TEXTO.matchAll(/\]\((?!https?:)([^)#]+)/g)].map(m => m[1]);
    expect(enlaces.filter(e => !existsSync(join(process.cwd(), 'docs', e)))).toEqual([]);
    expect(readdirSync(join(process.cwd(), 'docs/aprobado')).filter(f => !TEXTO.includes(`aprobado/${f}`))).toEqual([]);
  });

  it('nada que solo abra una cuenta', () => {
    expect(TEXTO).not.toMatch(/sk=|\/mnt\/|claude\.ai\/(?:code|artifact|chat)/);
  });
});

describe('relevo.js - lo aprobado que sigue en una rama', () => {
  const antes = '# X\n- fuera\n## 1. Uno\n- **Estado:** en diseño\n  - a\n## 2. Dos\n- b';

  it('lee cada viñeta con su ventana', () => {
    expect(aprobadas(antes)).toEqual([
      { ventana: '1. Uno', texto: '**Estado:** en diseño' }, { ventana: '1. Uno', texto: 'a' }, { ventana: '2. Dos', texto: 'b' },
    ]);
  });

  it('dice solo lo que la rama agregó: ni lo viejo ni lo que ya se unió', () => {
    const rama = `${antes}\n- c\n- d`;
    expect(aprobadoSinUnir(rama, antes, `${antes}\n- d`)).toEqual([{ ventana: '2. Dos', texto: 'c' }]);
    expect(aprobadoSinUnir(antes, antes, '## 2. Dos\n- otra')).toEqual([]);
    expect(aprobadoSinUnir('', '', antes)).toEqual([]);
  });
});
