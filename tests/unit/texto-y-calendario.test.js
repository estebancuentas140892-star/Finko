/**
 * texto-y-calendario.test.js - ENT.5 (ADR 218 D9 y D10).
 *
 * - `atributosTexto` y `vestirTextos`: cada texto con el teclado del teléfono
 *   que le sirve; la llave cambia de teclado con su tipo.
 * - El calendario de Finko: saltar a los doce meses y cambiar de año; con
 *   `futura`, lo que ya pasó se apaga.
 */

import { describe, it, expect, vi, afterEach } from 'vitest';
import { atributosTexto, vestirTextos, PROPOSITOS_TEXTO } from '../../modules/ui/texto-telefono.js';
import { montarCalendario, htmlCalendario, mesPasado } from '../../modules/ui/calendario-finko.js';

describe('ENT.5 (ADR 218 D9) - el texto por propósito', () => {
  it('cada propósito trae sus mayúsculas, su autocorrección, su teclado y su Enter', () => {
    expect(atributosTexto('persona')).toMatchObject({ autocapitalize: 'words', autocorrect: 'off', inputmode: 'text', enterkeyhint: 'next' });
    expect(atributosTexto('entidad')).toMatchObject({ autocapitalize: 'words', autocorrect: 'on', enterkeyhint: 'next' });
    expect(atributosTexto('nota')).toMatchObject({ autocapitalize: 'sentences', autocorrect: 'on', enterkeyhint: 'done' });
    expect(atributosTexto('busqueda')).toMatchObject({ autocapitalize: 'off', inputmode: 'search', enterkeyhint: 'search' });
    expect(atributosTexto('identificador')).toMatchObject({ autocorrect: 'off', inputmode: 'numeric', enterkeyhint: 'done' });
    expect(atributosTexto('referencia')).toMatchObject({ autocorrect: 'off', inputmode: 'text' });
    expect(atributosTexto('otra cosa')).toBeNull();
    expect(Object.isFrozen(PROPOSITOS_TEXTO.persona)).toBe(true);
  });

  it('la llave pide el teclado de su tipo: celular el de marcar, documento el numérico', () => {
    expect(atributosTexto('llave', 'Celular').inputmode).toBe('tel');
    expect(atributosTexto('llave', 'Correo').inputmode).toBe('email');
    expect(atributosTexto('llave', 'Documento').inputmode).toBe('numeric');
    expect(atributosTexto('llave', 'Alfanumérica').inputmode).toBe('text');
    expect(atributosTexto('llave', '').inputmode).toBe('text');
    expect(atributosTexto('llave', 'Celular').autocapitalize).toBe('off');
  });

  it('vestirTextos viste el formulario y la llave cambia de teclado al cambiar el tipo', () => {
    document.body.innerHTML = `
      <form id="f">
        <input id="quien" data-texto="persona" autocapitalize="sentences" />
        <textarea id="meta" data-texto="entidad" autocapitalize="sentences" enterkeyhint="done"></textarea>
        <input type="radio" name="pagoLlaveTipo" value="Celular" checked />
        <input type="radio" name="pagoLlaveTipo" value="Correo" />
        <input id="llave" data-texto="llave" data-texto-tipo="pagoLlaveTipo" />
        <div data-llave-fila><input type="radio" name="llaveTipo-1" value="Documento" checked /><input id="fila" data-texto="llave" /></div>
      </form>`;
    const form = document.getElementById('f');
    vestirTextos(form);
    expect(document.getElementById('quien').getAttribute('autocapitalize')).toBe('words');
    // El nombre en el papel del teléfono es un textarea de un renglón.
    expect(document.getElementById('meta').getAttribute('autocapitalize')).toBe('words');
    expect(document.getElementById('meta').getAttribute('enterkeyhint')).toBe('next');
    expect(document.getElementById('llave').getAttribute('inputmode')).toBe('tel');
    expect(document.getElementById('fila').getAttribute('inputmode')).toBe('numeric');
    // happy-dom no desmarca los otros radios del grupo: se hace a mano.
    const correo = form.querySelector('[value="Correo"]');
    form.querySelector('[value="Celular"]').checked = false;
    correo.checked = true;
    correo.dispatchEvent(new Event('change', { bubbles: true }));
    expect(document.getElementById('llave').getAttribute('inputmode')).toBe('email');
  });
});

describe('ENT.5 (ADR 218 D10) - saltar a mes y año', () => {
  afterEach(() => { vi.useRealTimers(); });

  const montar = (opciones = {}) => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(2026, 11, 6, 12));
    document.body.innerHTML = htmlCalendario({ id: 'cal' });
    const raiz = document.getElementById('cal');
    const elegido = vi.fn();
    const mostrar = montarCalendario(raiz, { alElegir: elegido, ...opciones });
    return { raiz, elegido, mostrar };
  };

  it('mesPasado: el mes de hoy no ha pasado', () => {
    expect(mesPasado(2026, 10, '2026-12-06')).toBe(true);
    expect(mesPasado(2026, 11, '2026-12-06')).toBe(false);
    expect(mesPasado(2027, 0, '2026-12-06')).toBe(false);
    expect(mesPasado(2025, 11, '2026-12-06')).toBe(true);
  });

  it('tocar el mes muestra los doce; las flechas cambian de año y elegir junio vuelve a sus días', () => {
    const { raiz, elegido } = montar();
    const titulo = raiz.querySelector('[data-calf-meses]');
    expect(titulo.textContent.trim()).toBe('Diciembre 2026');
    titulo.click();
    expect(raiz.dataset.calfVista).toBe('meses');
    expect(raiz.querySelectorAll('[data-calf-mes]')).toHaveLength(12);
    expect(raiz.querySelector('[data-calf-dias]').textContent.trim()).toBe('2026');
    raiz.querySelector('[data-calf-anio="1"]').click();
    expect(raiz.querySelector('[data-calf-dias]').textContent.trim()).toBe('2027');
    raiz.querySelector('[data-calf-mes="5"]').click();
    expect(raiz.dataset.calfVista).toBe('dias');
    expect(raiz.querySelector('[data-calf-meses]').textContent.trim()).toBe('Junio 2027');
    raiz.querySelector('[data-calf-dia="2027-06-15"]').click();
    expect(elegido).toHaveBeenCalledWith('2027-06-15');
  });

  it('sin futura nada se apaga; con futura, los días, los meses y las flechas al pasado sí', () => {
    const libre = montar();
    expect(libre.raiz.querySelector('[data-calf-dia="2026-12-01"]').disabled).toBe(false);
    expect(libre.raiz.querySelector('[data-calf-mover="-1"]').disabled).toBe(false);

    const { raiz, elegido } = montar({ futura: true });
    expect(raiz.querySelector('[data-calf-dia="2026-12-05"]').disabled).toBe(true);
    expect(raiz.querySelector('[data-calf-dia="2026-12-06"]').disabled).toBe(false);
    expect(raiz.querySelector('[data-calf-mover="-1"]').disabled).toBe(true);
    raiz.querySelector('[data-calf-dia="2026-12-05"]').click();
    expect(elegido).not.toHaveBeenCalled();
    raiz.querySelector('[data-calf-meses]').click();
    expect(raiz.querySelector('[data-calf-mes="10"]').disabled).toBe(true);
    expect(raiz.querySelector('[data-calf-mes="11"]').disabled).toBe(false);
    expect(raiz.querySelector('[data-calf-anio="-1"]').disabled).toBe(true);
    raiz.querySelector('[data-calf-anio="1"]').click();
    expect(raiz.querySelector('[data-calf-mes="0"]').disabled).toBe(false);
    expect(raiz.querySelector('[data-calf-anio="-1"]').disabled).toBe(false);
  });

  it('mostrar otra fecha desde afuera vuelve a los días de esa fecha', () => {
    const { raiz, mostrar } = montar();
    raiz.querySelector('[data-calf-meses]').click();
    mostrar('2028-03-10');
    expect(raiz.dataset.calfVista).toBe('dias');
    expect(raiz.querySelector('[data-calf-dia="2028-03-10"]').getAttribute('aria-pressed')).toBe('true');
  });
});
