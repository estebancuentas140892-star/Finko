/**
 * Los cuadros sobre el borde de la portada (ADR 327).
 */

import { describe, it, expect } from 'vitest';
import { htmlCuadros } from '../../modules/infra/cuadros.js';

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
