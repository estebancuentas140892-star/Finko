/**
 * papel.test.js - las piezas del papel que comparten los formularios de
 * Gastos (GAS.20, ADR 209): la fila con su ícono, rótulo, valor y lo que se
 * sigue, y la fecha del papel.
 */
import { describe, it, expect } from 'vitest';
import { htmlFilaPapel, fechaPapel, saleDePapel, htmlPapelPago, apilarParPapel } from '../../modules/ui/papel.js';

const texto = (html) => html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();

describe('htmlFilaPapel()', () => {
  it('el ícono, el rótulo, el valor y lo que se sigue', () => {
    const html = htmlFilaPapel({ icono: 'i-cuentas', rotulo: 'Sale de', valor: 'Bancolombia', sub: 'Te quedan $2.460.000' });
    expect(texto(html)).toBe('Sale de Bancolombia Te quedan $2.460.000');
    expect(html).toContain('<use href="#i-cuentas"/>');
    expect(html).not.toContain('papel__sub--alerta');
    expect(html).not.toContain('papel__chev');
  });

  it('lo que no alcanza, en ámbar; el chevrón si se toca', () => {
    const html = htmlFilaPapel({ icono: 'i-cuentas', rotulo: 'Sale de', valor: 'Nequi', sub: 'Tiene $342.500, faltan $7.500', alerta: true, chev: true });
    expect(html).toContain('papel__sub papel__sub--alerta');
    expect(html).toContain('papel__chev');
  });

  it('escapa lo que escribe la persona', () => {
    expect(htmlFilaPapel({ icono: 'i-nota', rotulo: 'Nota', valor: '<b>x</b>' })).toContain('&lt;b&gt;x&lt;/b&gt;');
  });
});

describe('fechaPapel()', () => {
  it('"Hoy", o el día con su nombre; el año solo si es otro', () => {
    expect(fechaPapel('2026-12-01', '2026-12-01')).toBe('Hoy');
    expect(fechaPapel('2026-11-28', '2026-12-01')).toBe('Sábado 28 de noviembre');
    expect(fechaPapel('2025-12-31', '2026-01-02')).toBe('Miércoles 31 de diciembre de 2025');
    expect(fechaPapel('', '2026-12-01')).toBe('');
  });
});

describe('GAS.20f (ADR 209 D12): el papel de un pago', () => {
  it('"Sale de" dice lo que le queda a la cuenta, o lo que falta en ámbar', () => {
    const alcanza = saleDePapel({ nombre: 'Bancolombia', saldo: 2_870_000 }, 1_350_000);
    expect(alcanza.alcanza).toBe(true);
    expect(alcanza.sub).toBe('Te quedan $1.520.000');
    expect(texto(alcanza.html)).toBe('Sale de Bancolombia Te quedan $1.520.000');
    expect(alcanza.html).not.toContain('papel__chev');
    const falta = saleDePapel({ nombre: 'Nequi', saldo: 342_500 }, 350_000, { chev: true });
    expect(falta.alcanza).toBe(false);
    expect(falta.sub).toBe('Tiene $342.500, faltan $7.500');
    expect(falta.html).toContain('papel__sub--alerta');
    expect(falta.html).toContain('papel__chev');
  });

  it('el sello, lo que se paga con su mes, "Pagas" y "Sale de"', () => {
    const d = document.createElement('div');
    d.innerHTML = htmlPapelPago({ teja: '<span class="cat-teja">A</span>', nombre: 'Arriendo', sub: 'Gasto fijo de diciembre', monto: 1_350_000, cuenta: { nombre: 'Bancolombia', saldo: 2_870_000 } });
    expect(d.querySelector('.factura__tipo').textContent).toBe('Pago');
    expect([...d.querySelectorAll('.papel__quien .papel__v')].map(v => v.textContent)).toEqual(['Arriendo', 'Gasto fijo de diciembre']);
    expect(d.querySelector('.papel__cifra .papel__k-cifra').textContent).toBe('Pagas');
    expect(d.querySelector('.papel__cifra .papel__monto').textContent).toBe('$1.350.000');
    const sale = d.querySelector('[data-role="papel-sale"]');
    expect(texto(sale.innerHTML)).toBe('Sale de Bancolombia Te quedan $1.520.000');
    expect(sale.classList.contains('papel__fila--alerta')).toBe(false);
    expect(d.querySelector('.papel').getAttribute('aria-label')).toBe('Pagas $1.350.000: Arriendo');

    d.innerHTML = htmlPapelPago({ nombre: 'Arriendo', monto: 1_350_000, cuenta: { nombre: 'Nequi', saldo: 342_500 } });
    expect(d.querySelector('[data-role="papel-sale"]').classList.contains('papel__fila--alerta')).toBe(true);
    expect(d.querySelector('.papel__teja')).toBeNull();
    // Sin cuenta (no hay ninguna), sin "Sale de".
    d.innerHTML = htmlPapelPago({ nombre: 'Arriendo', monto: 1_350_000 });
    expect(d.querySelector('[data-role="papel-sale"]')).toBeNull();
  });
});

describe('GAS.20e (ADR 209 D4): apilarParPapel()', () => {
  it('con un dato que no cabe, o forzado, uno debajo del otro; si caben, en par', () => {
    const par = document.createElement('div');
    par.className = 'papel__par';
    par.innerHTML = '<button class="papel__fila"></button><button class="papel__fila"></button>';
    const [a] = par.children;
    let ancho = 120;
    Object.defineProperty(a, 'clientWidth', { get: () => 120 });
    Object.defineProperty(a, 'scrollWidth', { get: () => ancho });
    apilarParPapel(par);
    expect(par.classList.contains('papel__par--apilado')).toBe(false);
    ancho = 150;
    apilarParPapel(par);
    expect(par.classList.contains('papel__par--apilado')).toBe(true);
    ancho = 120;
    apilarParPapel(par, true);
    expect(par.classList.contains('papel__par--apilado')).toBe(true);
    apilarParPapel(par);
    expect(par.classList.contains('papel__par--apilado')).toBe(false);
    expect(() => apilarParPapel(null)).not.toThrow();
  });
});
