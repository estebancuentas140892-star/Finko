/**
 * por-resolver.test.js - "Por resolver" de Inicio en el teléfono (ADR 284).
 *
 * Cubre:
 * - pendientesDeInicio(): qué entra, en qué orden y con qué botón; lo que se
 *   dejó para otro mes; un dato que falta por clase.
 * - htmlPorResolver() y htmlTodos(): tres en Inicio, el resto en la hoja, el
 *   primero con el botón fuerte y nada de dinero con el ojo puesto.
 * - La hoja del límite: subirlo, dejarlo así y deshacer.
 */

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { S } from '../../modules/core/state.js';
import { f } from '../../modules/infra/utils.js';
import { dineroDeInicio, pagosDeInicio } from '../../modules/infra/inicio.js';
import { dispatch } from '../../modules/ui/actions.js';
import {
  MAX_POR_RESOLVER, cuandoVence, htmlLimitePasado, htmlPorResolver, htmlTodos, initPorResolver, limiteQueAlcanza, pendientesDeInicio,
} from '../../modules/ui/por-resolver.js';

const HOY = '2026-12-22'; // martes
const dom = (html) => { const d = document.createElement('div'); d.innerHTML = html; return d; };
const limpio = el => el.textContent.replace(/\s+/g, ' ').trim();

const fijo = (id, diaPago, monto = 50_000, o = {}) => ({ id, descripcion: id, tipo: 'fijo', categoria: 'Arriendo', monto, frecuencia: 'Mensual', diaPago, activo: true, fechaCreacion: '2026-12-01', ...o });
const deuda = (id, o = {}) => ({ id, descripcion: id, tipo: 'deuda-entidad', categoria: 'Libre inversión', saldoTotal: 2_000_000, cuotaMensual: 200_000, tasa: 0.2, tasaUnidad: 'EA', diaPago: 30, frecuencia: 'Mensual', activo: true, fechaCreacion: '2026-12-01', ...o });
const limite = (o = {}) => ({ id: 'p1', categoria: 'Restaurantes', montoMensual: 100_000, ...o });
const gasto = (monto, o = {}) => ({ id: 'g1', categoria: 'Restaurantes', monto, fecha: '2026-12-10', ...o });

function lista(estado = {}, { nivel = 'intermedio', disponible = 9_000_000, ...o } = {}) {
  const datos = { compromisos: [], gastos: [], ...estado, hoyISO: HOY };
  return pendientesDeInicio(estado, { hoyISO: HOY, nivel, pagos: pagosDeInicio(datos), dinero: dineroDeInicio({ disponible, ...datos }), ...o });
}
const claves = (...x) => lista(...x).map(p => p.clave);

describe('cuandoVence()', () => {
  it('cerca, con el día de la semana; lejos, con el mes', () => {
    expect([0, 1, -1].map(d => cuandoVence(d, HOY))).toEqual(['vence hoy', 'vence mañana', 'venció ayer']);
    expect(cuandoVence(-4, HOY)).toBe('venció el viernes 18');
    expect(cuandoVence(4, HOY)).toBe('vence el sábado 26');
    expect(cuandoVence(-32, HOY)).toBe('venció el 20 de noviembre');
  });
});

describe('pendientesDeInicio()', () => {
  it('lo vencido, lo de hoy y lo de los próximos siete días; lo demás espera', () => {
    const compromisos = [fijo('Lejos', 31), fijo('Pronto', 26), fijo('De hoy', 22), fijo('Vencido', 18)];
    expect(claves({ compromisos })).toEqual(['pago:Vencido', 'pago:De hoy', 'pago:Pronto']);
    const [vencido, deHoy] = lista({ compromisos });
    expect(vencido).toMatchObject({ tono: 'rojo', pasa: 'venció el viernes 18', monto: 50_000, botones: [{ texto: 'Ya lo pagué', accion: 'inicio-pagar-uno', datos: { id: 'Vencido' } }] });
    expect(deHoy.tono).toBe('');
  });

  it('lo automático no pide nada antes de su fecha, y si la cuenta no alcanza avisa una sola vez', () => {
    const compromisos = [fijo('Netflix', 24, 45_000, { debitoAutomatico: true }), fijo('Claro', 21, 45_000, { debitoAutomatico: true })];
    expect(claves({ compromisos })).toEqual(['pago:Claro']);
    const otras = [{ clave: 'aviso:x', urgente: true, botones: [] }];
    expect(claves({ compromisos }, { sinSaldo: ['Claro'], otras })).toEqual(['aviso:x']);
  });

  it('una cuota se dice en femenino', () => {
    const [cuota] = lista({ compromisos: [deuda('Davivienda', { diaPago: 23 })] });
    expect(cuota).toMatchObject({ que: expect.stringMatching(/^La cuota /), pasa: 'vence mañana', botones: [{ texto: 'Ya la pagué' }] });
  });

  it('si no alcanza dice cuánto falta; con un plan guardado ya no', () => {
    const estado = { compromisos: [fijo('Arriendo', 31, 900_000)] };
    const [falta] = lista(estado, { disponible: 500_000 });
    expect(falta).toMatchObject({ clave: 'falta', tono: 'ambar', pasa: 'Te faltan', cifra: 400_000, luego: 'para tus pagos hasta el 31', botones: [{ accion: 'inicio-opciones' }] });
    expect(lista(estado, { disponible: 500_000, conPlan: true })).toEqual([]);
    expect(lista(estado, { disponible: 500_000, nivel: 'avanzado' })[0].cifra).toBe(400_000);
  });

  it('un límite pasado, hasta que se sube o se deja para otro mes', () => {
    const estado = { presupuestos: [limite()], gastos: [gasto(136_000)] };
    expect(lista(estado)[0]).toMatchObject({ clave: 'limite:p1', tono: 'ambar', que: 'Restaurantes', cifra: 36_000, llevas: [136_000, 100_000] });
    expect(lista({ ...estado, config: { dejadoEsteMes: { 'limite:p1': '2026-12' } } })).toEqual([]);
    expect(lista({ ...estado, config: { dejadoEsteMes: { 'limite:p1': '2026-11' } } })).toHaveLength(1);
    expect(lista({ ...estado, gastos: [gasto(90_000)] })).toEqual([]);
  });

  it('el interés sobre el máximo legal, solo si hoy se sabe ese máximo', () => {
    const compromisos = [deuda('Rápido', { tasa: 0.6 })];
    expect(claves({ compromisos })).toEqual([]);
    expect(claves({ compromisos }, { usura: { valor: 0.25 } })).toEqual(['interes:Rápido']);
    expect(claves({ compromisos: [{ ...compromisos[0], interesRevisado: 0.6 }] }, { usura: { valor: 0.25 } })).toEqual([]);
  });

  it('de los datos que faltan sale uno por clase; "Ahora no" pasa al siguiente', () => {
    const compromisos = [deuda('A', { tasa: null }), deuda('B', { tasa: null }), fijo('Seguro', null)];
    const l = lista({ compromisos });
    expect(l.map(p => p.clave)).toEqual(['dato:cuando:Seguro', 'dato:interes:A']);
    expect(l[1].sub).toContain('Y otro así.');
    expect(l[1].botones.map(b => [b.texto, b.accion])).toEqual([['Ahora no', 'resolver-dejar'], ['Agregar', 'deuda-dato']]);
    expect(claves({ compromisos, config: { dejadoEsteMes: { 'dato:interes:A': '2026-12' } } })).toContain('dato:interes:B');
  });

  it('cuál deuda pagar primero, solo si hay más de una; "iCloud" no cambia de nombre (ADR 295 D7)', () => {
    const una = lista({ compromisos: [deuda('A', { tasa: null, diaPago: 31 })] });
    expect(una.find(p => p.clave === 'dato:interes:A').sub).toBe('');
    const dos = lista({ compromisos: [deuda('A', { tasa: null, diaPago: 31 }), deuda('B', { diaPago: 31 })] });
    expect(dos.find(p => p.clave === 'dato:interes:A').sub).toContain('cuál deuda pagar primero');
    expect(lista({ compromisos: [fijo('iCloud', 24, 5_000)] })[0].que).toBe('iCloud');
  });

  it('va de lo más urgente a lo que puede esperar', () => {
    const estado = { compromisos: [fijo('Vencido', 18, 900_000), deuda('A', { tasa: null, diaPago: 31 })], presupuestos: [limite()], gastos: [gasto(136_000)] };
    expect(claves(estado, {
      disponible: 100_000,
      otras: [{ clave: 'aviso:Ana', botones: [] }, { clave: 'aviso:debito', urgente: true, botones: [] }],
      repetido: { clave: 'gym', nombre: 'Gimnasio', veces: 3, frecuencia: 'Mensual', monto: 80_000 },
      completar: [{ tipo: 'gastos-sin-nombre', gastos: [gasto(5_000)], total: 5_000 }],
    })).toEqual(['pago:Vencido', 'aviso:debito', 'falta', 'limite:p1', 'aviso:Ana', 'dato:interes:A', 'repetido:gym', 'sin-nombre']);
  });

  it('la pregunta de un gasto que se repite trae sus dos respuestas', () => {
    const [p] = lista({}, { completar: [{ tipo: 'pregunta', concepto: 'cafe', etiqueta: 'Café', veces: 4, total: 30_000 }] });
    expect(p.botones.map(b => [b.texto, b.datos.respuesta])).toEqual([['Necesidad', 'necesidad'], ['Deseo', 'gusto']]);
  });

  it('sin nada, nada', () => {
    expect(lista()).toEqual([]);
  });
});

describe('la lista', () => {
  const cinco = () => lista({ compromisos: [18, 19, 20, 21, 22].map(d => fijo(`f${d}`, d)) });

  it('en Inicio van tres y el botón dice cuántos son; el primero lleva el botón fuerte', () => {
    const d = dom(htmlPorResolver(cinco(), { oculto: false }));
    expect(d.querySelectorAll('.res-fila')).toHaveLength(MAX_POR_RESOLVER);
    expect(limpio(d.querySelector('[data-action="resolver-todos"]'))).toBe('Ver todos (5)');
    expect(d.querySelectorAll('.res-boton--principal')).toHaveLength(1);
    expect(d.querySelector('.res-fila .res-boton--principal')).not.toBeNull();
    expect(dom(htmlPorResolver(cinco().slice(0, 3), { oculto: false })).querySelector('[data-action="resolver-todos"]')).toBeNull();
  });

  it('el nombre del botón empieza por lo que se ve y dice de qué es', () => {
    const b = dom(htmlPorResolver(cinco(), { oculto: false })).querySelector('.res-boton');
    expect(b.getAttribute('aria-label')).toBe('Ya lo pagué. F18 venció el viernes 18');
  });

  it('sin pendientes, "Estás al día"', () => {
    expect(limpio(dom(htmlPorResolver([], { oculto: false })))).toBe('Estás al día');
    expect(limpio(dom(htmlTodos([], { oculto: false })))).toContain('No queda nada por resolver.');
  });

  it('la hoja los trae todos y ofrece marcar varios pagos juntos', () => {
    const d = dom(htmlTodos(cinco(), { oculto: false, juntos: 5 }));
    expect(d.querySelectorAll('.res-fila')).toHaveLength(5);
    expect(d.querySelector('[data-action="inicio-pagar-lote"]')).not.toBeNull();
    expect(dom(htmlTodos(cinco(), { oculto: false, juntos: 1 })).querySelector('[data-action="inicio-pagar-lote"]')).toBeNull();
  });

  it('con el ojo puesto no hay ninguna cifra, tampoco en lo que oye el lector', () => {
    const todo = lista({ compromisos: [fijo('Arriendo', 18, 900_000)], presupuestos: [limite()], gastos: [gasto(136_000)] }, { disponible: 1_000 });
    expect(todo).toHaveLength(3);
    expect(htmlPorResolver(todo, { oculto: true })).not.toMatch(/\$\s?\d/);
    expect(htmlLimitePasado(limite(), { gastado: 136_000, asignado: 100_000 }, { oculto: true })).not.toMatch(/\d{3}/);
  });

  it('los nombres de la persona se escapan', () => {
    const d = dom(htmlPorResolver(lista({ compromisos: [fijo('<img src=x>', 22)] }), { oculto: false }));
    expect(d.querySelector('img')).toBeNull();
    expect(d.textContent).toContain('<img src=x>');
  });
});

describe('revisar un límite', () => {
  const antes = {};
  const tocar = (action, datos = {}) => { const b = document.createElement('button'); Object.assign(b.dataset, { action, ...datos }); dispatch(b, new Event('click')); };

  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(2026, 11, 22, 10));
    for (const k of ['presupuestos', 'gastos', 'config']) antes[k] = S[k];
    S.presupuestos = [limite()]; S.gastos = [gasto(136_000)]; S.config = {};
    document.body.innerHTML = '<div class="modal-overlay" id="modal-resolver"><div class="modal"><div id="resolver-cuerpo"></div></div></div>';
    initPorResolver(() => ({ lista: [], oculto: false, juntos: 0 }));
  });
  afterEach(() => { vi.useRealTimers(); Object.assign(S, antes); document.body.innerHTML = ''; });

  it('propone el que alcanza y lo guarda', () => {
    expect(limiteQueAlcanza(136_000)).toBe(140_000);
    tocar('resolver-limite', { id: 'p1' });
    expect(document.getElementById('resolver-monto').value).toBe('140.000');
    tocar('resolver-subir', { id: 'p1' });
    expect(S.presupuestos[0].montoMensual).toBe(140_000);
  });

  it('sin un valor no cambia nada', () => {
    tocar('resolver-limite', { id: 'p1' });
    document.getElementById('resolver-monto').value = '';
    tocar('resolver-subir', { id: 'p1' });
    expect(S.presupuestos[0].montoMensual).toBe(100_000);
  });

  it('"Dejarlo así este mes" lo guarda con el mes y olvida lo de meses pasados', () => {
    S.config.dejadoEsteMes = { 'limite:viejo': '2026-11', 'limite:otro': '2026-12' };
    tocar('resolver-dejar', { clave: 'limite:p1' });
    expect(S.config.dejadoEsteMes).toEqual({ 'limite:otro': '2026-12', 'limite:p1': '2026-12' });
    expect(S.presupuestos[0].montoMensual).toBe(100_000);
  });

  it('dice cuánto va de cuánto', () => {
    expect(limpio(dom(htmlLimitePasado(limite(), { gastado: 136_000, asignado: 100_000 }, { oculto: false })))).toContain(`Llevas ${f(136_000)} de ${f(100_000)} este mes.`);
  });
});
