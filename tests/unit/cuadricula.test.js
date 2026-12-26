/**
 * cuadricula.test.js - los logos para escoger de un toque (ADR 312).
 *
 * Cubre:
 * - renglones() y formaEnLaCuadricula(): ninguno queda solo y cada punta mira al centro.
 * - Un grupo lleno: los más usados, "5 más" y "Menos", sin esconder el que ya está puesto.
 * - Con más de tres grupos, los dos primeros abiertos y los demás recogidos.
 * - abrirEnLaCuadricula(): qué se ve y dónde queda el foco.
 */

import { afterEach, describe, it, expect } from 'vitest';
import { abrirEnLaCuadricula, formaEnLaCuadricula, htmlCuadricula, renglones } from '../../modules/ui/cuadricula.js';

const opcion = (nombre, o = {}) => ({ nombre, dibujo: '<svg></svg>', datos: `data-valor="${nombre}"`, ...o });
const varias = (n, prefijo = 'Uno') => Array.from({ length: n }, (_, i) => opcion(`${prefijo} ${i + 1}`));
const pintar = (grupos, otra = null) => { document.body.innerHTML = htmlCuadricula(grupos, otra, { cuatro: true }); return document.body; };
/** Los nombres que se ven, sin los de una parte escondida. */
const seVen = donde => [...donde.querySelectorAll('.cuadricula__uno')].filter(b => !b.closest('[hidden]')).map(b => b.textContent.trim());

afterEach(() => { document.body.innerHTML = ''; });

describe('renglones()', () => {
  it('reparte sin dejar a ninguno solo, con cuatro nombres por renglón o con tres', () => {
    for (let n = 2; n <= 24; n++) for (const cuatro of [true, false]) {
      const filas = renglones(n, cuatro);
      expect(filas.reduce((a, b) => a + b, 0), `${n}`).toBe(n);
      expect(Math.min(...filas), `${n}`).toBeGreaterThan(1);
      expect(Math.max(...filas), `${n}`).toBeLessThanOrEqual(cuatro ? 4 : 3);
    }
  });

  it('las cantidades que ya se escogieron', () => {
    expect(renglones(0)).toEqual([]);
    expect(renglones(1)).toEqual([1]);
    expect(renglones(5)).toEqual([3, 2]);
    expect(renglones(7)).toEqual([2, 3, 2]);
    expect(renglones(10)).toEqual([3, 4, 3]);
    expect(renglones(10, false)).toEqual([2, 3, 3, 2]);
    expect(renglones(4, false)).toEqual([2, 2]);
  });
});

describe('formaEnLaCuadricula()', () => {
  it('las esquinas llevan su punta, los lados del renglón que sobresale van redondos y el centro, suave', () => {
    const formas = filas => filas.map((n, fila) => Array.from({ length: n }, (_, i) => formaEnLaCuadricula(filas, fila, i)));
    expect(formas([3])).toEqual([['izq', '', 'der']]);
    expect(formas([3, 3])).toEqual([['arriba-izq', '', 'arriba-der'], ['abajo-izq', '', 'abajo-der']]);
    expect(formas([2, 3, 2])).toEqual([['arriba-izq', 'arriba-der'], ['izq', '', 'der'], ['abajo-izq', 'abajo-der']]);
    expect(formas([1])).toEqual([['']]);
  });
});

describe('un grupo lleno', () => {
  it('hasta siete van completos; desde ocho, cinco y "3 más"', () => {
    expect(seVen(pintar([{ titulo: 'Bancos', opciones: varias(7) }]))).toHaveLength(7);
    expect(document.querySelector('[data-action="cuadricula-abrir"]')).toBeNull();
    expect(seVen(pintar([{ titulo: 'Bancos', opciones: varias(8) }]))).toEqual(['Uno 1', 'Uno 2', 'Uno 3', 'Uno 4', 'Uno 5', '3 más']);
    const boton = document.querySelector('.cuadricula:not([hidden]) [data-action="cuadricula-abrir"]');
    expect(boton.getAttribute('aria-expanded')).toBe('false');
    expect(boton.getAttribute('aria-label')).toBe('3 más de Bancos');
  });

  it('se abre y se recoge ahí mismo, sin mover los primeros, y el foco sigue la lista', () => {
    const cuerpo = pintar([{ titulo: 'Video', opciones: varias(10) }]);
    abrirEnLaCuadricula(cuerpo.querySelector('.cuadricula:not([hidden]) [data-action="cuadricula-abrir"]'));
    expect(seVen(cuerpo)).toEqual([...varias(10).map(o => o.nombre), 'Menos']);
    expect(document.activeElement.textContent.trim()).toBe('Uno 6');
    abrirEnLaCuadricula(cuerpo.querySelector('.cuadricula:not([hidden]) [data-action="cuadricula-abrir"]'));
    expect(seVen(cuerpo).at(-1)).toBe('5 más');
    expect(document.activeElement.textContent.trim()).toBe('5 más');
  });

  it('la que ya está puesta no se esconde: ocupa el quinto lugar', () => {
    const opciones = varias(10).map((o, i) => ({ ...o, elegido: i === 8 }));
    const cuerpo = pintar([{ titulo: 'Video', opciones }]);
    expect(seVen(cuerpo)).toEqual(['Uno 1', 'Uno 2', 'Uno 3', 'Uno 4', 'Uno 9', '5 más']);
    expect(cuerpo.querySelector('.cuadricula:not([hidden]) [aria-pressed="true"]').textContent.trim()).toBe('Uno 9');
    // Al abrir están todas, una sola vez.
    const todas = [...cuerpo.querySelectorAll('.cuadricula[hidden] .cuadricula__uno')].map(b => b.textContent.trim());
    expect(todas).toHaveLength(11);
    expect(new Set(todas).size).toBe(11);
  });
});

describe('varios grupos', () => {
  const grupos = n => Array.from({ length: n }, (_, i) => ({ titulo: `Grupo ${i + 1}`, opciones: varias(3, `G${i + 1}`) }));

  it('hasta tres salen abiertos; con más, solo los dos primeros', () => {
    expect(seVen(pintar(grupos(3)))).toHaveLength(9);
    expect(seVen(pintar(grupos(5)))).toHaveLength(6);
    const recogidos = [...document.querySelectorAll('.cuadro--recogido')];
    expect(recogidos).toHaveLength(3);
    // El recogido dice qué trae.
    expect(recogidos[0].querySelector('button').textContent.replace(/\s+/g, ' ')).toContain('Grupo 3');
    expect(recogidos[0].querySelector('button').textContent).toMatch(/G3 1, G3 2 y G3 3/);
  });

  it('un grupo recogido se abre desde su nombre, y sale abierto si trae lo que ya está puesto', () => {
    const cuerpo = pintar(grupos(4));
    const nombre = cuerpo.querySelector('.cuadro--recogido .cuadro__titulo button');
    abrirEnLaCuadricula(nombre);
    expect(nombre.getAttribute('aria-expanded')).toBe('true');
    expect(seVen(cuerpo)).toContain('G3 1');
    abrirEnLaCuadricula(nombre);
    expect(seVen(cuerpo)).not.toContain('G3 1');
    const con = grupos(4);
    con[3].opciones[1].elegido = true;
    expect(seVen(pintar(con))).toContain('G4 2');
  });

  it('"No está aquí" va de último y dice qué pasa al tocarlo; un nombre con código se escapa', () => {
    const cuerpo = pintar([{ titulo: '<b>x</b>', opciones: [opcion('<img src=x>')] }], { datos: 'data-clase="otra"', dicho: 'Escribe el nombre' });
    const otra = cuerpo.querySelector('.cuadros').lastElementChild;
    expect(otra.getAttribute('aria-label')).toBe('No está aquí. Escribe el nombre');
    expect(cuerpo.querySelector('img')).toBeNull();
    expect(cuerpo.querySelector('.cuadro__titulo').textContent).toBe('<b>x</b>');
  });
});
