/**
 * teclado-flotante.test.js - el teclado de Finko en cada monto suelto (ADR 251).
 *
 * - `pideFlotante`: qué campos abren la bandeja flotante y cuáles no.
 * - La bandeja: abre al enfocar un monto sin teclado propio, escribe en el
 *   mismo campo, deja la marca de teclado para que la hoja se pegue encima,
 *   "Listo" la cierra y avisa `change`, y no toma un campo que ya tiene su
 *   teclado de Finko.
 */

import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest';
import { pideFlotante, initTecladoFlotante, cerrarTecladoFlotante } from '../../modules/ui/teclado-flotante.js';
import { montarTecladoFinko, htmlTecladoFinko } from '../../modules/ui/teclado-finko.js';
import { S } from '../../modules/core/state.js';

/** Un campo de mentira con lo que mira `pideFlotante`. */
const campo = ({ selector = true, ...resto } = {}) => ({ matches: () => selector, dataset: {}, ...resto });
const TELEFONO = { movil: true, telefono: false };

describe('pideFlotante()', () => {
  it('un monto suelto en el teléfono abre la bandeja', () => {
    expect(pideFlotante(campo(), TELEFONO)).toBe(true);
  });

  it('en el computador, o con el teclado del teléfono elegido, no', () => {
    expect(pideFlotante(campo(), { movil: false, telefono: false })).toBe(false);
    expect(pideFlotante(campo(), { movil: true, telefono: true })).toBe(false);
  });

  it('lo que no es monto, lo bloqueado y lo de solo lectura, no', () => {
    expect(pideFlotante(campo({ selector: false }), TELEFONO)).toBe(false);
    expect(pideFlotante(campo({ disabled: true }), TELEFONO)).toBe(false);
    expect(pideFlotante(campo({ readOnly: true }), TELEFONO)).toBe(false);
    expect(pideFlotante(null, TELEFONO)).toBe(false);
  });

  it('un campo con su propio teclado de Finko, no; el que ya es de la bandeja, sí', () => {
    const montado = campo({ dataset: { kpMontado: '' } });
    expect(pideFlotante(montado, TELEFONO)).toBe(false);
    expect(pideFlotante(montado, { ...TELEFONO, propia: true })).toBe(true);
  });
});

describe('la bandeja flotante', () => {
  const matchMediaReal = window.matchMedia;
  beforeAll(() => {
    window.matchMedia = () => ({ matches: true, addEventListener() {} }); // teléfono
    initTecladoFlotante();
  });
  afterAll(() => { window.matchMedia = matchMediaReal; });
  beforeEach(() => {
    cerrarTecladoFlotante();
    document.body.innerHTML = '';
    S.config = {};
  });

  const monto = () => {
    document.body.innerHTML = '<form><input id="m" name="m" type="text" inputmode="numeric" data-miles></form>';
    return document.getElementById('m');
  };

  it('enfocar un monto la abre y la tecla escribe en el campo', () => {
    const m = monto();
    m.focus();
    const bandeja = document.querySelector('.bandeja--flotante');
    expect(bandeja).not.toBeNull();
    expect(m.inputMode).toBe('none');
    expect(document.documentElement.dataset.teclado).toBe('finko');
    bandeja.querySelector('[data-tecla="4"]').click();
    bandeja.querySelector('[data-tecla="000"]').click();
    expect(m.value).toBe('4.000');
  });

  it('"Listo" la cierra, suelta el campo, quita la marca y avisa el cambio', () => {
    const m = monto();
    let cambios = 0;
    m.addEventListener('change', () => { cambios += 1; });
    m.focus();
    const bandeja = document.querySelector('.bandeja--flotante');
    bandeja.querySelector('[data-tecla="7"]').click();
    bandeja.querySelector('[data-kp-listo]').click();
    expect(document.querySelector('.bandeja--flotante')).toBeNull();
    expect(document.documentElement.dataset.teclado).toBeUndefined();
    expect(document.activeElement).not.toBe(m);
    expect(cambios).toBe(1);
  });

  it('con el teclado del teléfono elegido no sale', () => {
    S.config = { tecladoTelefono: true };
    monto().focus();
    expect(document.querySelector('.bandeja--flotante')).toBeNull();
  });

  it('un decimal ("decimal") escribe la coma con los decimales del campo', () => {
    document.body.innerHTML = '<input id="d" type="text" data-teclado-flotante="decimal" data-teclado-decimales="4">';
    const d = document.getElementById('d');
    d.focus();
    const bandeja = document.querySelector('.bandeja--flotante');
    for (const t of ['4', '0', '1', '2', ',', '3', '4', '5', '6', '7']) bandeja.querySelector(`[data-tecla="${t}"]`).click();
    expect(d.value).toBe('4012,3456');
  });

  it('un monto que ya tiene su teclado de Finko no la abre', () => {
    document.body.innerHTML = `<form><input id="p" type="text" data-miles><div class="kp-zona" data-kp-zona>${htmlTecladoFinko()}</div></form>`;
    const p = document.getElementById('p');
    montarTecladoFinko(document.querySelector('[data-kp-zona]'), p);
    p.focus();
    expect(document.querySelector('.bandeja--flotante')).toBeNull();
  });
});
