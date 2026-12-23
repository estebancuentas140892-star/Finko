/**
 * boton-central.test.js - el + es el mismo en toda la app (ADR 288, que
 * supera al 148): siempre abre "¿Qué anotamos?" y sugiere lo del lugar. Lo
 * que abre se prueba en tests/e2e/boton-central.test.js.
 */

import { readFileSync } from 'node:fs';
import { beforeEach, describe, expect, it } from 'vitest';
import { markActiveNav } from '../../modules/ui/shell.js';
import { DE_SIEMPRE, FORMULARIOS, GRUPOS, grandeDe, loQueSeElige, sugeridoEn } from '../../modules/ui/mano-tipos.js';
import { TIPOS } from '../../modules/ui/anotar-tipos.js';
import { PARTES } from '../../modules/infra/partes.js';
import { htmlLlenarAMano, htmlTodas } from '../../modules/ui/mano-vista.js';

const NOMBRE = 'Registrar: gasto, ingreso, pago o ahorro';

describe('el botón central', () => {
  beforeEach(() => {
    document.body.innerHTML = `
      <button class="nav-item--registrar" aria-label="${NOMBRE}"></button>
      <section class="section active" id="sec-metas"><header class="section__header"><button class="btn btn-primary" data-action="nueva-meta">Nueva meta</button></header></section>`;
  });

  it('se llama igual en todas las secciones', () => {
    markActiveNav('metas');
    expect(document.querySelector('.nav-item--registrar').getAttribute('aria-label')).toBe(NOMBRE);
  });

  it('en el HTML abre lo mismo en todas partes', () => {
    const html = readFileSync('index.html', 'utf8');
    expect(html).toMatch(/nav-item--registrar[^>]*data-action="registrar-segun-seccion"/s);
  });

  it.each([
    ['gast', 'gasto'], ['fijos', 'fijos'], ['deudas', 'deudas'], ['presupuesto', 'presupuesto'], ['fondo', 'fondo'], ['apartados', 'apartados'],
    ['metas', 'metas'], ['inversion', 'inversion'], ['personales', 'presto'], ['tesoreria', 'cuenta'],
    ['dash', 'gasto'], ['movimientos', 'gasto'], ['agenda', 'gasto'], ['analisis', 'gasto'], ['config', 'gasto'], ['mas', 'gasto'], ['', 'gasto'],
  ])('en %s sugiere %s', (lugar, tipo) => expect(sugeridoEn(lugar)).toBe(tipo));
});

describe('los formularios de "Llenar a mano"', () => {
  it('cada uno tiene su parte, sus palabras y a dónde ir', () => {
    const partes = PARTES.map(p => p.id);
    for (const [tipo, t] of Object.entries(FORMULARIOS)) {
      expect(partes, tipo).toContain(t.parte);
      expect(t.cuanto, tipo).toMatch(/^¿.+\?$/);
      expect(t.faltaValor, tipo).toBeTruthy();
      for (const c of t.caminos ?? []) expect(FORMULARIOS, tipo).toHaveProperty([c.tipo]);
    }
  });

  it('"¿Qué es?" los muestra todos, sin repetir', () => {
    const todos = GRUPOS.flatMap(([, tipos]) => tipos);
    expect(new Set(todos).size).toBe(todos.length);
    expect(new Set(Object.keys(FORMULARIOS).map(grandeDe))).toEqual(new Set(todos));
  });

  it('lo que Finko entiende de una frase tiene su formulario con el mismo nombre', () => {
    for (const tipo of Object.keys(TIPOS).filter(t => !['ingreso-fijo', 'pago-fijo'].includes(t))) expect(FORMULARIOS).toHaveProperty([tipo]);
  });

  it('un abono se elige desde Deuda', () => {
    expect(grandeDe('abono')).toBe('deudas');
    expect(loQueSeElige('deudas')).toBe('abono');
    expect(loQueSeElige('gasto')).toBeNull();
  });

  it('la hoja del + pone primero lo sugerido y no lo repite', () => {
    document.body.innerHTML = htmlLlenarAMano({ sugerido: 'fijos', donde: 'Estás en Fijos' });
    const tipos = [...document.querySelectorAll('[data-action="mano-abrir"]')].map(b => b.dataset.tipo);
    expect(tipos).toEqual(['fijos', ...DE_SIEMPRE.filter(t => t !== 'fijos'), '']);
    expect(document.querySelector('.mano-sugerido').textContent).toContain('Estás en Fijos');
  });

  it('no ofrece lo que no va con el nivel', () => {
    document.body.innerHTML = htmlTodas({ elegido: 'gasto', ofrece: t => t !== 'inversion' });
    expect(document.querySelector('[data-tipo="inversion"]')).toBeNull();
    expect(document.querySelector('[aria-pressed="true"]').dataset.tipo).toBe('gasto');
  });
});
