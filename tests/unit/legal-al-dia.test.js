/**
 * legal-al-dia.test.js - los textos legales dicen lo que la app hace (ADR 398).
 *
 * Cada sitio al que la app se puede conectar está en el CSP de `vercel.json`.
 * Si aparece uno que "Tus datos" no nombra, hay que corregirlo en el mismo
 * cambio y decidir si se acepta de nuevo (`docs/legal/historial-de-cambios.md`).
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { DOCUMENTOS_LEGALES, htmlPorPreguntas } from '../../modules/dominio/config/legal.js';

const leer = (ruta) => readFileSync(ruta, 'utf8');
const TEXTOS = DOCUMENTOS_LEGALES.map(d => [d.archivo, leer(`docs/legal/${d.archivo}`)]);
const TUS_DATOS = leer('docs/legal/tus-datos.md');

/** Cómo nombra "Tus datos" a cada sitio, en palabras de la gente. */
const NOMBRES = { 'dqfpryvnerbluxmboick.supabase.co': 'Supabase', 'api.frankfurter.dev': 'el dólar', 'www.datos.gov.co': 'la usura' };

describe('los textos legales al día', () => {
  it('nombran cada sitio al que se conecta la app', () => {
    const csp = leer('vercel.json').match(/connect-src ([^;]+);/)[1];
    const sitios = [...csp.matchAll(/https:\/\/([^\s;]+)/g)].map(m => m[1]);
    expect(sitios.length).toBeGreaterThan(0);
    for (const sitio of sitios) expect(TUS_DATOS, sitio).toContain(NOMBRES[sitio] ?? sitio);
    for (const quien of ['Groq', 'Vercel', 'Google', 'Apple']) expect(TUS_DATOS).toContain(quien);
  });

  it('traen lo que pide el Decreto 1377 de 2013, artículo 13', () => {
    for (const pide of ['¿Quién responde', 'el correo', 'el teléfono', '¿Para qué se usan?', '¿Qué derechos tengo?', '10 días hábiles', 'Superintendencia de Industria y Comercio', 'rige desde']) expect(TUS_DATOS).toContain(pide);
  });

  it.each(TEXTOS)('%s no deja espacios por llenar', (_, texto) => {
    expect(texto).not.toMatch(/\[[^\]]+\](?!\()|PENDIENTE/);
  });

  it.each(TEXTOS)('%s no trae cosas del equipo', (_, texto) => {
    expect(texto).not.toMatch(/localStorage|service worker|SDK|JSON|GitHub|local-only|borrador|v0\.\d|ADR|LEG\./i);
  });

  it.each(TEXTOS)('%s se lee por preguntas, todas cerradas', (_, texto) => {
    const d = document.createElement('div');
    d.innerHTML = htmlPorPreguntas(texto);
    const preguntas = [...d.querySelectorAll('details')];
    expect(preguntas.length).toBe(texto.match(/^## /gm).length);
    for (const p of preguntas) {
      expect(p.open).toBe(false);
      expect(p.querySelector('summary').textContent).toMatch(/^¿.+\?$/);
      expect(p.querySelector('div').textContent.trim()).not.toBe('');
    }
    expect(d.querySelectorAll('.legal-doc__resumen li').length).toBeGreaterThan(2);
    expect(d.textContent).not.toContain('**');
  });
});
