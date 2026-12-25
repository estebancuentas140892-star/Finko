/**
 * inicio-grupos.test.js - Inicio en grupos y una cosa a la vez (ADR 309).
 *
 * Cubre:
 * - enGrupos(): qué va en cada uno, los vacíos no salen, lo que se dejó hoy va
 *   al final y sigue contando, y un consejo calla una semana.
 * - grupoAbierto(): el que tocó la persona o el primero con algo por ver.
 * - El HTML: una sola cosa con la etiqueta de su sección, la lista de
 *   Avanzado, "Por hoy es todo", "Estás al día" y nada de dinero con el ojo puesto.
 * - "Ahora no" y deshacer.
 */

import { readFileSync } from 'node:fs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { S } from '../../modules/core/state.js';
import { PARTES } from '../../modules/infra/partes.js';
import { f } from '../../modules/infra/utils.js';
import { dispatch } from '../../modules/ui/actions.js';
import { MAX_EN_LISTA, dejadasVigentes, enGrupos, grupoAbierto, htmlCosa, htmlEtiqueta, htmlGrupos, htmlTodos } from '../../modules/ui/inicio-grupos.js';
import { grupoElegido, initPorResolver } from '../../modules/ui/por-resolver.js';
import { mostrarToast } from '../../modules/ui/toast.js';

const INDEX = readFileSync('index.html', 'utf8');

vi.mock('../../modules/ui/toast.js', () => ({ mostrarToast: vi.fn() }));

const HOY = '2026-12-22';
const dom = (html) => { const d = document.createElement('div'); d.innerHTML = html; return d; };
const limpio = el => el.textContent.replace(/\s+/g, ' ').trim();
const cosa = (clave, o = {}) => ({ clave, tono: '', parte: 'fijos', que: clave, monto: 80_000, botones: [{ texto: 'Ya lo pagué', accion: 'inicio-pagar-uno', datos: { id: clave } }], ...o });
const vencido = clave => cosa(clave, { tono: 'rojo', pasa: 'venció el viernes 18' });
const consejo = clave => cosa(clave, { monto: 0, botones: [{ texto: 'Cerrar', accion: 'cosa-dejar', datos: { clave }, salta: true }, { texto: 'Ver', href: '#gast' }] });
const grupos = (o = {}) => enGrupos({ lista: [vencido('Luz'), cosa('Agua'), cosa('Gas')], consejos: [consejo('idea')], hoyISO: HOY, ...o });
const claves = gs => Object.fromEntries(gs.map(g => [g.id, g.cosas.map(c => c.clave)]));
const pintar = (gs, o = {}) => dom(htmlGrupos(gs, { oculto: false, ...o }));

describe('enGrupos()', () => {
  it('lo vencido es Urgente, lo demás de la lista es Pendientes, y los vacíos no salen', () => {
    expect(claves(grupos())).toEqual({ urgente: ['Luz'], pendientes: ['Agua', 'Gas'], consejos: ['idea'] });
    expect(claves(grupos({ lista: [cosa('Agua')], consejos: [] }))).toEqual({ pendientes: ['Agua'] });
    expect(grupos({ lista: [], consejos: [] })).toEqual([]);
  });

  it('un límite pasado, en ámbar, no es urgente', () => {
    expect(claves(grupos({ lista: [cosa('Débito', { tono: 'ambar' })], consejos: [] }))).toEqual({ pendientes: ['Débito'] });
  });

  it('lo que se dejó hoy va al final, en el orden en que se dejó, y sigue contando', () => {
    const [, pendientes] = grupos({ lista: [vencido('Luz'), cosa('A'), cosa('B'), cosa('C')], dejadas: { B: HOY, A: HOY } });
    expect(pendientes.cosas.map(c => c.clave)).toEqual(['C', 'B', 'A']);
    expect(pendientes.quedan).toBe(1);
  });

  it('al otro día vuelve; un consejo, a la semana', () => {
    expect(grupos({ dejadas: { Agua: '2026-12-21' } })[1]).toMatchObject({ quedan: 2 });
    expect(claves(grupos({ dejadas: { idea: '2026-12-16' } })).consejos).toBeUndefined();
    expect(claves(grupos({ dejadas: { idea: '2026-12-15' } })).consejos).toEqual(['idea']);
    expect(dejadasVigentes({ a: '2026-12-15', b: '2026-12-16', c: '2026-12-23' }, HOY)).toEqual({ b: '2026-12-16' });
    expect(dejadasVigentes(undefined, HOY)).toEqual({});
  });
});

describe('grupoAbierto()', () => {
  it('abre lo más importante que falte por ver, o el que tocó la persona', () => {
    expect(grupoAbierto(grupos(), null).id).toBe('urgente');
    expect(grupoAbierto(grupos(), 'consejos').id).toBe('consejos');
    expect(grupoAbierto(grupos({ dejadas: { Luz: HOY } }), null).id).toBe('pendientes');
    expect(grupoAbierto(grupos({ dejadas: { Luz: HOY } }), 'urgente').id).toBe('urgente');
    // El elegido que ya no existe no deja la pantalla vacía.
    expect(grupoAbierto(grupos({ lista: [cosa('Agua')] }), 'urgente').id).toBe('pendientes');
    expect(grupoAbierto(grupos({ consejos: [], dejadas: { Luz: HOY, Agua: HOY, Gas: HOY } }), null)).toBeNull();
  });
});

describe('el HTML', () => {
  it('tres cuadros con su cuenta y una sola cosa, la primera del que está abierto', () => {
    const d = pintar(grupos());
    expect([...d.querySelectorAll('.gru-ficha')].map(b => [limpio(b), b.getAttribute('aria-pressed')])).toEqual([['Urgente 1', 'true'], ['Pendientes 2', 'false'], ['Consejos 1', 'false']]);
    expect(d.querySelectorAll('.gru-cosa')).toHaveLength(1);
    expect(limpio(d.querySelector('.gru-cosa__que'))).toBe('Luz venció el viernes 18');
    expect(limpio(d.querySelector('.gru-cosa__monto'))).toBe(f(80_000));
    expect(d.querySelector('.gru-todos')).toBeNull();
    expect(limpio(pintar(grupos(), { elegido: 'pendientes' }).querySelector('.gru-todos'))).toBe('Después sigue 1 más');
    expect(limpio(pintar(grupos({ lista: ['a', 'b', 'c'].map(x => cosa(x)) })).querySelector('.gru-todos'))).toBe('Después siguen 2 más');
  });

  it('la etiqueta dice de qué sección es, con su sello, en todas', () => {
    for (const p of PARTES) {
      const e = dom(htmlEtiqueta(p.id)).firstElementChild;
      // Guardar una copia está en Ajustes: lleva el suyo.
      const suyo = p.id === 'copia' ? 'config' : p.id;
      expect([limpio(e), e.querySelector('.sello').dataset.parte], p.id).toEqual([p.nombre, suyo]);
      expect(INDEX).toContain(`<symbol id="${e.querySelector('use').getAttribute('href').slice(1)}"`);
    }
    expect(htmlEtiqueta('otra')).toBe('');
  });

  it('primero el botón que resuelve y de último "Ahora no"; si ya trae cómo dejarla, no se repite', () => {
    const botones = c => [...dom(htmlCosa(c, { oculto: false })).querySelectorAll('.gru-cosa__botones > *')].map(b => [b.textContent, b.className.match(/res-boton--(\w+)/)?.[1] ?? '']);
    expect(botones(cosa('Luz'))).toEqual([['Ya lo pagué', 'principal'], ['Ahora no', 'texto']]);
    expect(botones(consejo('idea'))).toEqual([['Ver', 'principal'], ['Cerrar', 'texto']]);
    expect(botones(cosa('x', { botones: [{ texto: 'Otro valor', accion: 'a' }, { texto: 'Actualizar', accion: 'b' }] }))).toEqual([['Actualizar', 'principal'], ['Otro valor', 'texto'], ['Ahora no', 'texto']]);
    expect(botones(cosa('x', { iguales: true, botones: [{ texto: 'Necesidad', accion: 'a' }, { texto: 'Deseo', accion: 'b' }] }))).toEqual([['Necesidad', ''], ['Deseo', ''], ['Ahora no', 'texto']]);
    // Solo se puede dejar: ese es su botón.
    expect(botones(cosa('x', { botones: [{ texto: 'Ahora no', accion: 'resolver-dejar', salta: true }] }))).toEqual([['Ahora no', 'principal']]);
  });

  it('el nombre del botón empieza por lo que se ve y dice de qué es', () => {
    expect(dom(htmlCosa(vencido('Luz'), { oculto: false })).querySelector('.res-boton').getAttribute('aria-label')).toBe('Ya lo pagué. Luz venció el viernes 18');
  });

  it('un dato suelto va sin punto; una explicación de dos frases lo conserva', () => {
    const dato = sub => limpio(dom(htmlCosa(cosa('x', { sub }), { oculto: false })).querySelector('.gru-cosa__dato'));
    expect(dato('Con ese día te decimos cuándo toca pagar.')).toBe('Con ese día te decimos cuándo toca pagar');
    expect(dato('Decide si retiras el dinero. Algunas se renuevan solas.')).toMatch(/solas\.$/);
  });

  it('en Avanzado, la lista del grupo abierto; lo que no cabe, en la hoja', () => {
    const muchos = grupos({ lista: Array.from({ length: MAX_EN_LISTA + 2 }, (_, i) => cosa(`p${i}`)) });
    const d = pintar(muchos, { enLista: true, calendario: '<a href="#agenda">Calendario</a>' });
    expect(d.querySelectorAll('.res-fila')).toHaveLength(MAX_EN_LISTA);
    expect(limpio(d.querySelector('.gru-todos'))).toBe('Después siguen 2 más');
    expect(d.querySelectorAll('.res-boton--principal')).toHaveLength(1);
    expect(limpio(d.querySelector('.etiqueta-parte'))).toBe('Fijos');
    expect(d.querySelector('.res-final')).toBeNull();
    expect(pintar(grupos(), { enLista: true, elegido: 'pendientes', calendario: '<a href="#agenda">Calendario</a>' }).querySelector('.res-final a')).not.toBeNull();
  });

  it('la hoja trae todo el grupo, marcar varios pagos juntos y Calendario al final de Pendientes', () => {
    const [urgente, pendientes] = grupos({ lista: [vencido('pago:1'), vencido('pago:2'), cosa('Agua')] });
    const d = dom(htmlTodos(urgente, { oculto: false, juntos: 2, calendario: '<a href="#agenda">Calendario</a>' }));
    expect(limpio(d.querySelector('h2'))).toBe('Urgente');
    expect(d.querySelectorAll('.res-fila')).toHaveLength(2);
    expect(d.querySelector('[data-action="inicio-pagar-lote"]')).not.toBeNull();
    expect(d.querySelector('.res-final')).toBeNull();
    expect(dom(htmlTodos(urgente, { oculto: false, juntos: 1 })).querySelector('[data-action="inicio-pagar-lote"]')).toBeNull();
    expect(dom(htmlTodos(pendientes, { oculto: false, juntos: 2, calendario: '<a href="#agenda">Calendario</a>' })).querySelector('.res-final a')).not.toBeNull();
    expect(limpio(dom(htmlTodos(undefined, { oculto: false })))).toBe('ListoNo queda nada por ver aquí.');
  });

  it('sin urgente ni pendientes, "Estás al día" y Calendario; con todo dejado, "Por hoy es todo"', () => {
    const calendario = '<a href="#agenda">Calendario</a>';
    expect(limpio(pintar([], { calendario }))).toBe('Estás al díaCalendario');
    const conIdea = pintar(grupos({ lista: [] }), { calendario });
    expect(limpio(conIdea)).toMatch(/^Estás al díaConsejos 1/);
    expect(conIdea.querySelectorAll('.gru-cosa')).toHaveLength(1);
    const visto = pintar(grupos({ consejos: [], dejadas: { Luz: HOY, Agua: HOY, Gas: HOY } }), { calendario });
    expect(limpio(visto.querySelector('.gru-visto h3'))).toBe('Por hoy es todo');
    expect([...visto.querySelectorAll('.gru-ficha')].map(b => b.getAttribute('aria-pressed'))).toEqual(['false', 'false']);
    expect(visto.querySelector('a[href="#agenda"]')).not.toBeNull();
  });

  it('qué es cada grupo se dice la primera vez', () => {
    expect(limpio(pintar(grupos(), { primeraVez: true }).querySelector('.gru-para'))).toBe('Lo que ya venció.');
    expect(pintar(grupos()).querySelector('.gru-para')).toBeNull();
  });

  it('con el ojo puesto no hay ninguna cifra, tampoco en lo que oye el lector', () => {
    const lista = [vencido('Luz'), cosa('a', { que: `Usaste ${f(5_000)} de tu fondo`, cifra: 9_000, llevas: [186_000, 150_000], barra: 80, monto: 0 }), cosa('b', { lineas: [`Has gastado ${f(1_200_000)}`] })];
    const gs = grupos({ lista });
    for (const html of [htmlGrupos(gs, { oculto: true }), htmlGrupos(gs, { oculto: true, enLista: true, elegido: 'pendientes' }), htmlTodos(gs[1], { oculto: true })]) expect(html).not.toMatch(/\$\s?\d|--hasta/);
  });

  it('los nombres de la persona se escapan', () => {
    const d = pintar(grupos({ lista: [cosa('<img src=x>')] }));
    expect(d.querySelector('img')).toBeNull();
    expect(d.textContent).toContain('<img src=x>');
  });
});

describe('"Ahora no"', () => {
  let antes;
  const lista = [vencido('Luz'), cosa('Agua'), cosa('Gas')];
  const deHoy = () => enGrupos({ lista, consejos: [consejo('idea')], dejadas: S.config.cosasDejadas, hoyISO: HOY });
  const repintar = () => { document.getElementById('panel-atencion-hoy').innerHTML = htmlGrupos(deHoy(), { elegido: grupoElegido(), oculto: false }); };
  const tocar = sel => dispatch(document.querySelector(sel), new Event('click'));
  const aLaVista = () => document.querySelector('.gru-cosa')?.dataset.clave ?? null;
  const deshacer = () => mostrarToast.mock.lastCall[0].accion.alTocar();

  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(2026, 11, 22, 10));
    antes = S.config; S.config = {};
    document.body.innerHTML = '<div id="panel-atencion-hoy"></div><div class="modal-overlay" id="modal-resolver"><div class="modal"><div id="resolver-cuerpo"></div></div></div>';
    initPorResolver(() => ({ grupos: deHoy(), oculto: false, juntos: 0 }), repintar);
    window.dispatchEvent(new Event('hashchange'));
    repintar();
  });
  afterEach(() => { vi.useRealTimers(); S.config = antes; document.body.innerHTML = ''; });

  it('pasa a la siguiente, y al terminar un grupo abre el que sigue', () => {
    const vistas = [aLaVista()];
    for (let i = 0; i < 4; i++) { tocar('.gru-cosa [data-action="cosa-dejar"]'); vistas.push(aLaVista()); }
    expect(vistas).toEqual(['Luz', 'Agua', 'Gas', 'idea', null]);
    expect(limpio(document.querySelector('.gru-visto h3'))).toBe('Por hoy es todo');
    expect(document.activeElement).toBe(document.querySelector('.gru-visto h3'));
    // Lo urgente sigue contando, y al tocarlo vuelve a salir.
    expect(limpio(document.querySelector('[data-grupo="urgente"]'))).toBe('Urgente 1');
    tocar('[data-grupo="urgente"]');
    expect(aLaVista()).toBe('Luz');
  });

  it('dice dónde queda y se puede deshacer', () => {
    tocar('.gru-cosa [data-action="cosa-dejar"]');
    expect(mostrarToast.mock.lastCall[0]).toMatchObject({ titulo: 'Queda para después', detalle: 'Sigue en Urgente' });
    expect(S.config).toMatchObject({ cosasDejadas: { Luz: HOY }, gruposVistos: true });
    deshacer();
    expect([aLaVista(), S.config.cosasDejadas]).toEqual(['Luz', {}]);
  });

  it('un consejo no vuelve en una semana, y lo viejo se olvida', () => {
    S.config.cosasDejadas = { viejo: '2026-11-01' };
    tocar('[data-grupo="consejos"]');
    tocar('.gru-cosa [data-action="cosa-dejar"]');
    expect(mostrarToast.mock.lastCall[0].titulo).toBe('Listo, no vuelve en una semana');
    expect(S.config.cosasDejadas).toEqual({ idea: HOY });
    expect(document.querySelector('[data-grupo="consejos"]')).toBeNull();
  });
});
