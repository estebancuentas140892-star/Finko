/**
 * Los cuadros sobre el borde de la portada (ADR 327) y los de empezar (ADR 329).
 */

import { describe, it, expect } from 'vitest';
import { htmlCuadros, htmlCuadrosParaEmpezar } from '../../modules/infra/cuadros.js';

const pintar = (cuadros, abierto = 'uno') => {
  document.body.innerHTML = htmlCuadros({ accion: 'abrir-cuadro', rotulo: 'Qué ver', abierto, cuadros });
  return [...document.querySelectorAll('.cuadro')];
};
const CUADROS = [
  { id: 'uno', nombre: 'Por pagar', dato: '3 pagos', icono: 'clock' },
  { id: 'dos', nombre: 'Pagados', dato: '<b>5</b>', icono: 'check' },
  { id: 'tres', nombre: 'Aportes', dato: '1 pago', icono: 'target' },
];

describe('htmlCuadros', () => {
  it('cada cuadro es un botón con su nombre y su dato, y solo uno está abierto', () => {
    const botones = pintar(CUADROS, 'dos');
    expect(botones.map(b => b.getAttribute('aria-pressed'))).toEqual(['false', 'true', 'false']);
    expect(botones[0].textContent.replace(/\s+/g, ' ').trim()).toBe('Por pagar 3 pagos');
    expect(botones[2].dataset).toMatchObject({ action: 'abrir-cuadro', cuadro: 'tres' });
    expect(document.querySelector('[role="group"]').getAttribute('aria-label')).toBe('Qué ver');
  });

  it('lo que escribe la persona sale como texto', () => {
    expect(pintar(CUADROS)[1].querySelector('.cuadro__dato').textContent).toBe('<b>5</b>');
  });
});

describe('htmlCuadrosParaEmpezar', () => {
  it('cada uno lleva su valor y su metal; "otro" cierra en plata y no lleva ninguno', () => {
    document.body.innerHTML = htmlCuadrosParaEmpezar({ accion: 'fijo-agregar', dato: 'nombre', otro: 'Otro pago', cuadros: [{ valor: 'Luz', nombre: 'Luz', dibujo: 'i-lightbulb', color: '#f2c230' }] });
    const [luz, otro] = document.querySelectorAll('button[data-action="fijo-agregar"]');
    expect([luz.dataset.nombre, luz.textContent.trim()]).toEqual(['Luz', 'Luz']);
    expect(luz.querySelector('.bank-avatar use').getAttribute('href')).toBe('#i-lightbulb');
    expect([otro.dataset.nombre, otro.textContent.trim()]).toEqual([undefined, 'Otro pago']);
  });
});
