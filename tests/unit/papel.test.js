/**
 * papel.test.js - las piezas del papel que comparten los formularios de
 * Gastos (GAS.20, ADR 209): la fila con su ícono, rótulo, valor y lo que se
 * sigue, y la fecha del papel.
 */
import { describe, it, expect } from 'vitest';
import { htmlFilaPapel, fechaPapel } from '../../modules/ui/papel.js';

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
