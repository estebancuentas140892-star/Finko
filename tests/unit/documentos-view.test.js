/**
 * documentos-view.test.js - la hoja "Escanear un recibo" (ADR 228 D6).
 *
 * Cubre:
 * - avisosDeLectura(): nada si la lectura salió bien; sin texto o con dudas,
 *   el aviso y los consejos de la foto (y solo entonces).
 * - textoDeProgreso() y porcentajeDeProgreso().
 * - htmlInicioEscaner(): los dos botones; el aviso de la primera descarga
 *   solo cuando falta el lector.
 * - htmlLeyendo(), htmlResultado() y htmlErrorEscaner(): estados, texto
 *   escapado y una frase para cada falla.
 */

import { describe, it, expect } from 'vitest';
import {
  avisosDeLectura, textoDeProgreso, porcentajeDeProgreso, htmlInicioEscaner, htmlLeyendo,
  htmlResultado, htmlErrorEscaner, MENSAJES_ERROR, CONSEJOS_CALIDAD, CONFIANZA_DUDOSA,
} from '../../modules/dominio/documentos/view.js';

const div = (html) => { const d = document.createElement('div'); d.innerHTML = html; return d; };

const BUENA = { texto: 'SUPERMERCADO\nTOTAL A PAGAR $33.100', confianza: 91, calidad: { problemas: ['oscura'] } };

describe('avisosDeLectura()', () => {
  it('una lectura buena no regaña, aunque la foto tenga algún problema', () => {
    expect(avisosDeLectura(BUENA)).toEqual([]);
  });

  it('sin texto: lo dice y agrega el consejo de cada problema de la foto', () => {
    const avisos = avisosDeLectura({ texto: ' ', confianza: 10, calidad: { problemas: ['oscura', 'borrosa'] } });
    expect(avisos[0]).toMatch(/No encontré texto/);
    expect(avisos).toContain(CONSEJOS_CALIDAD.oscura);
    expect(avisos).toContain(CONSEJOS_CALIDAD.borrosa);
  });

  it('con dudas (confianza baja): pide revisar', () => {
    const avisos = avisosDeLectura({ ...BUENA, confianza: CONFIANZA_DUDOSA - 1, calidad: null });
    expect(avisos).toEqual(['Leí con dudas. Revisa bien cada dato antes de usarlo.']);
  });

  it('el texto de un PDF (confianza null) no se marca dudoso', () => {
    expect(avisosDeLectura({ texto: 'TOTAL A PAGAR $33.100', confianza: null, calidad: null })).toEqual([]);
  });
});

describe('textoDeProgreso() y porcentajeDeProgreso()', () => {
  it('una frase por etapa, con la página si hay varias', () => {
    expect(textoDeProgreso({ etapa: 'abriendo' })).toBe('Abriendo el archivo');
    expect(textoDeProgreso({ etapa: 'preparando' })).toBe('Preparando el lector');
    expect(textoDeProgreso({ etapa: 'leyendo' })).toBe('Leyendo el documento');
    expect(textoDeProgreso({ etapa: 'leyendo', pagina: 2, paginas: 3 })).toBe('Leyendo el documento (página 2 de 3)');
    expect(textoDeProgreso({})).toBe('Un momento');
  });

  it('el porcentaje solo avanza mientras lee', () => {
    expect(porcentajeDeProgreso({ etapa: 'leyendo', avance: 0.426 })).toBe(43);
    expect(porcentajeDeProgreso({ etapa: 'preparando', avance: 0.9 })).toBe(0);
    expect(porcentajeDeProgreso({ etapa: 'leyendo', avance: 3 })).toBe(100);
  });
});

describe('htmlInicioEscaner()', () => {
  it('trae "Tomar foto" y "Elegir imagen o PDF"', () => {
    const d = div(htmlInicioEscaner({ descargado: true }));
    const fuentes = [...d.querySelectorAll('[data-action="escanear-elegir"]')].map(b => b.dataset.fuente);
    expect(fuentes).toEqual(['camara', 'archivo']);
    expect(d.textContent).toMatch(/no sale a ninguna parte/);
  });

  it('avisa de la primera descarga solo si falta el lector', () => {
    expect(div(htmlInicioEscaner({ descargado: true })).querySelector('[data-escaner-primera-vez]')).toBeNull();
    expect(div(htmlInicioEscaner({ descargado: false })).querySelector('[data-escaner-primera-vez]').textContent)
      .toMatch(/unos 4 MB/);
  });
});

describe('htmlLeyendo(), htmlResultado() y htmlErrorEscaner()', () => {
  it('leyendo: barra accesible en 0 y botón para cancelar', () => {
    const d = div(htmlLeyendo({}));
    const barra = d.querySelector('[role="progressbar"]');
    expect(barra.getAttribute('aria-valuenow')).toBe('0');
    expect(d.querySelector('[data-action="escanear-cancelar"]')).not.toBeNull();
    expect(d.querySelector('[data-escaner-frase]').getAttribute('aria-live')).toBe('polite');
  });

  it('resultado: muestra el texto leído escapado y deja escanear otra vez', () => {
    const d = div(htmlResultado({ lectura: { fuente: 'imagen', texto: 'TOTAL <b>$1</b>', confianza: 90, vista: 'data:image/jpeg;base64,AAAA', calidad: null } }));
    expect(d.querySelector('pre').textContent).toBe('TOTAL <b>$1</b>');
    expect(d.querySelector('pre b')).toBeNull();
    expect(d.querySelector('summary').textContent).toBe('Texto leído');
    expect(d.querySelector('[data-action="escanear-otra-vez"]')).not.toBeNull();
  });

  it('resultado de un PDF con texto: lo dice', () => {
    const d = div(htmlResultado({ lectura: { fuente: 'pdf-texto', texto: 'x', confianza: null, vista: 'data:,', calidad: null } }));
    expect(d.querySelector('summary').textContent).toBe('Texto del PDF');
  });

  it('error: una frase para cada código; uno desconocido cae en el genérico', () => {
    for (const codigo of Object.keys(MENSAJES_ERROR)) {
      const d = div(htmlErrorEscaner(codigo));
      expect(d.textContent).toContain(MENSAJES_ERROR[codigo].titulo);
    }
    expect(div(htmlErrorEscaner('raro')).textContent).toContain(MENSAJES_ERROR.motor.titulo);
  });
});
