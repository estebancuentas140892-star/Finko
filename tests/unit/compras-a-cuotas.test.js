/**
 * compras-a-cuotas.test.js - compras a cuotas con la tarjeta (ADR 244).
 *
 * Cubre:
 * - interpretarDictado(): "a 12 cuotas", "a doce cuotas", "diferido a 36
 *   meses"; lo que no es una cuota que se pueda elegir; "con la Visa".
 * - tarjetasDelDictado(): la nombrada, la única si se dijo tarjeta o cuotas,
 *   ninguna por descarte ni por el nombre del lugar.
 * - htmlResultadoDictado(): las filas "Con" y "Cuotas" y el aviso sin tarjeta.
 * - comprasACuotas(): en qué cuota va, cuánto falta y cuándo termina.
 * - El camino entero: lo dicho abre el gasto pagado con la tarjeta y a 12
 *   cuotas, sin guardar; y la hoja de la tarjeta lista la compra.
 */

import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, it, expect, vi, beforeAll, beforeEach, afterAll } from 'vitest';
import { interpretarDictado, propuestaDelDictado, tarjetasDelDictado } from '../../modules/dominio/documentos/dictado.js';
import { htmlResultadoDictado } from '../../modules/dominio/documentos/view.js';
import { comprasACuotas } from '../../modules/dominio/compromisos/logic.js';
import { htmlFichaDeuda } from '../../modules/dominio/compromisos/views/detalle.js';
import { S, createInitialState } from '../../modules/core/state.js';
import { guardar } from '../../modules/infra/crud.js';
import { initAcciones, dispatch } from '../../modules/ui/actions.js';
import { initGastos } from '../../modules/dominio/gastos/index.js';
import { initDocumentos } from '../../modules/dominio/documentos/index.js';

const HOY = '2026-12-20';
const leer = texto => interpretarDictado({ texto, hoy: HOY });
const div = (html) => { const d = document.createElement('div'); d.innerHTML = html; return d; };
const VISA = { id: 'v', descripcion: 'Bancolombia Visa' };
const MASTER = { id: 'm', descripcion: 'Davivienda Mastercard' };

describe('interpretarDictado(): las cuotas y la tarjeta', () => {
  it('"compré un televisor de 2 millones a 12 cuotas con la Visa"', () => {
    const i = leer('compré un televisor de 2 millones a 12 cuotas con la Visa');
    expect(i.total.valor).toBe(2_000_000);
    expect(i.total.confianza).toBe('alta');
    expect(i.cuotas).toBe(12);
    expect(i.conTarjeta).toBe(true);
    expect(i.nota).not.toMatch(/visa/i);
    expect(propuestaDelDictado(i, HOY).cuotas).toBe(12);
  });

  it.each([
    ['pagué 300 mil a doce cuotas', 12],
    ['la nevera de 3 millones diferida a 36 meses', 36],
    ['400 mil a una cuota', 1],
    ['compré unos tenis de 400 mil a 6 cuotas', 6],
  ])('%s', (texto, n) => {
    expect(leer(texto).cuotas).toBe(n);
  });

  it('una cuota que no se puede elegir, o meses sin "diferido", no se entienden', () => {
    expect(leer('500 mil a 10 cuotas').cuotas).toBeNull();
    expect(leer('pagué 500 mil del arriendo de 6 meses').cuotas).toBeNull();
    expect(leer('gasté 50 mil en el almuerzo').cuotas).toBeNull();
    expect(leer('gasté 50 mil en el almuerzo').conTarjeta).toBe(false);
  });
});

describe('tarjetasDelDictado()', () => {
  const posibles = (texto, tarjetas) => tarjetasDelDictado(leer(texto), texto, tarjetas).map(x => x.id);
  const t = (texto, tarjetas) => { const [una, otra] = posibles(texto, tarjetas); return otra ? null : una ?? null; };

  it('la nombrada, por su red o por su banco', () => {
    expect(t('2 millones a 12 cuotas con la Visa', [VISA, MASTER])).toBe('v');
    expect(t('400 mil con la de Davivienda', [VISA, MASTER])).toBe('m');
  });

  it('con una sola tarjeta, la toma si se dijo tarjeta o cuotas', () => {
    expect(t('300 mil a 6 cuotas', [VISA])).toBe('v');
    expect(t('pagué 80 mil con la tarjeta de crédito', [VISA])).toBe('v');
    expect(t('gasté 80 mil en el almuerzo', [VISA])).toBeNull();
  });

  it('nunca por descarte: varias sin nombrarla, o "la de" otro banco', () => {
    expect(t('300 mil a 6 cuotas', [VISA, MASTER])).toBeNull();
    expect(t('400 mil con la de Davivienda', [VISA])).toBeNull();
    expect(t('300 mil a 6 cuotas', [])).toBeNull();
  });

  it('varias sin nombrarla: dice cuáles, para preguntar (BUG-057)', () => {
    expect(posibles('300 mil a 6 cuotas', [VISA, MASTER])).toEqual(['v', 'm']);
    expect(posibles('almuerzo 30 mil con tarjeta de crédito', [VISA, MASTER])).toEqual(['v', 'm']);
    expect(posibles('almuerzo 30 mil', [VISA, MASTER])).toEqual([]);
    expect(posibles('almuerzo 30 mil con tarjeta débito', [VISA, MASTER])).toEqual([]);
  });

  it('el lugar no elige la tarjeta que se llama igual', () => {
    expect(t('gasté 80 mil en el Éxito', [{ id: 'e', descripcion: 'Tarjeta Éxito' }])).toBeNull();
    expect(t('gasté 80 mil en el Éxito con la tarjeta Éxito', [VISA, { id: 'e', descripcion: 'Tarjeta Éxito' }])).toBe('e');
  });
});

describe('htmlResultadoDictado(): la colilla de una compra a cuotas', () => {
  const colilla = (propuesta) => div(htmlResultadoDictado({
    texto: 'x', interpretacion: leer('compré un televisor de 2 millones a 12 cuotas con la Visa'), propuesta,
  }));

  it('dice con qué tarjeta y a cuántas cuotas, y las lleva al gasto', () => {
    const base = propuestaDelDictado(leer('compré un televisor de 2 millones a 12 cuotas con la Visa'), HOY);
    const d = colilla({ ...base, cuentaId: 'tc:v', tarjeta: 'Bancolombia Visa', tarjetas: 1 });
    const filas = [...d.querySelectorAll('.escaner__campo')].map(x => `${x.querySelector('dt').textContent} ${x.querySelector('dd').textContent}`);
    expect(filas).toContain('Con Bancolombia Visa');
    expect(filas.some(x => x.startsWith('Cuotas 12 de $') && x.includes('166.667'))).toBe(true);
    const boton = d.querySelector('[data-escaner-registra]');
    expect(boton.dataset.cuentaId).toBe('tc:v');
    expect(boton.dataset.cuotas).toBe('12');
    expect(d.querySelector('.escaner__avisos')).toBeNull();
  });

  it('cuotas sin tarjeta: pide elegirla, o registrarla si no hay', () => {
    const base = propuestaDelDictado(leer('300 mil a 6 cuotas'), HOY);
    expect(colilla({ ...base, tarjetas: 2 }).querySelector('.escaner__avisos').textContent).toContain('Elige con qué tarjeta');
    expect(colilla({ ...base, tarjetas: 0 }).querySelector('.escaner__avisos').textContent).toContain('registra tu tarjeta de crédito en Deudas');
  });
});

describe('comprasACuotas()', () => {
  const g = (id, fecha, monto, cuotas, extra = {}) => ({ id, compromisoId: 't', consumoTC: true, fecha, monto, cuotas, ...extra });

  it('en qué cuota va, cuánto falta y cuándo termina', () => {
    const [tv] = comprasACuotas({ id: 't' }, [g('1', '2026-09-15', 1_200_000, 12, { nota: 'Televisor' })], HOY);
    expect(tv).toMatchObject({ nombre: 'Televisor', vas: 3, valorCuota: 100_000, falta: 1_000_000, empieza: '2026-10', termina: '2027-09' });
  });

  it('el mes de la compra aún no empieza; sale de la lista tras su última cuota', () => {
    const lista = comprasACuotas({ id: 't' }, [
      g('nueva', '2026-12-05', 600_000, 6),
      g('ultima', '2026-09-01', 300_000, 3),
      g('vieja', '2026-08-01', 300_000, 3),
    ], HOY);
    expect(lista.map(c => c.id)).toEqual(['ultima', 'nueva']);
    expect(lista[0]).toMatchObject({ vas: 3, falta: 100_000 });
    expect(lista[1]).toMatchObject({ vas: 0, falta: 600_000, empieza: '2027-01' });
  });

  it('solo los consumos de esa tarjeta a más de una cuota', () => {
    expect(comprasACuotas({ id: 't' }, [
      g('1', '2026-12-01', 100_000, 1),
      { ...g('2', '2026-12-01', 100_000, 6), compromisoId: 'otra' },
      { ...g('3', '2026-12-01', 100_000, 6), consumoTC: false },
    ], HOY)).toEqual([]);
  });
});

describe('el camino entero: de lo dicho al gasto con la tarjeta', () => {
  const HTML = readFileSync(resolve(process.cwd(), 'index.html'), 'utf8');
  const tocar = el => dispatch(el, new Event('click', { cancelable: true }));
  const enviar = form => form.dispatchEvent(new Event('submit', { cancelable: true, bubbles: true }));
  let zonaOriginal;

  beforeAll(() => {
    zonaOriginal = process.env.TZ;
    process.env.TZ = 'America/Bogota';
    vi.useFakeTimers({ toFake: ['Date'] });
    const cuerpo = HTML.match(/<body[^>]*>([\s\S]*)<\/body>/i)[1].replace(/<script[\s\S]*?<\/script>/gi, '');
    const tmp = document.createElement('div');
    tmp.innerHTML = cuerpo;
    document.body.innerHTML = `<div class="app-shell"></div>${['modal-escaner', 'modal-gasto'].map(id => tmp.querySelector(`#${id}`).outerHTML).join('')}`;
    location.hash = '#cuotas';
    initAcciones();
    initGastos();
    initDocumentos();
  });

  afterAll(() => {
    vi.useRealTimers();
    if (zonaOriginal === undefined) delete process.env.TZ;
    else process.env.TZ = zonaOriginal;
  });

  beforeEach(() => {
    Object.assign(S, createInitialState());
    S.onboarded = true;
    vi.setSystemTime(new Date(2026, 11, 20, 10, 0, 0));
    guardar('cuentas', { id: 'bc', nombre: 'Ahorros', banco: 'Bancolombia', tipo: 'Ahorros', saldo: 1_000_000, activa: true });
    guardar('compromisos', {
      id: 'v', tipo: 'deuda-entidad', categoria: 'Tarjeta de crédito', descripcion: 'Bancolombia Visa',
      cupoTotal: 5_000_000, saldoTotal: 0, cuotaMensual: 0, diaPago: 15, frecuencia: 'Mensual', activo: true,
    });
  });

  it('"a 12 cuotas con la Visa" abre el gasto pagado con la tarjeta y a 12 cuotas, sin guardar', async () => {
    const boton = document.createElement('button');
    boton.dataset.action = 'gasto-elegir-forma';
    tocar(boton);
    const hoja = document.getElementById('modal-escaner');
    hoja.querySelector('#escaner-dictado').value = 'compré un televisor de 2 millones a 12 cuotas con la Visa';
    enviar(hoja.querySelector('[data-escaner-form-dictado]'));
    await vi.waitFor(() => expect(hoja.querySelector('[data-escaner-registra][data-target-action="nuevo-gasto"]')).not.toBeNull());
    expect(hoja.textContent).toContain('Bancolombia Visa');
    tocar(hoja.querySelector('[data-escaner-registra][data-target-action="nuevo-gasto"]'));
    const form = document.getElementById('form-gasto');
    expect(form.querySelector('[name="monto"]').value).toBe('2.000.000');
    expect(form.querySelector('input[name="cuentaId"]:checked').value).toBe('tc:v');
    expect(form.querySelector('input[name="cuotas"]:checked').value).toBe('12');
    expect(form.querySelector('#grupo-gasto-cuotas').hidden).toBe(false);
    expect(S.gastos).toHaveLength(0);
  });

  it('la hoja de la tarjeta lista la compra a cuotas', () => {
    guardar('gastos', { id: 'g1', fecha: '2026-10-10', monto: 1_200_000, categoria: 'Hogar', nota: 'Televisor', compromisoId: 'v', consumoTC: true, cuotas: 12 });
    const tarjeta = S.compromisos.find(c => c.id === 'v');
    const d = div(htmlFichaDeuda(tarjeta, { prefijoMes: '2026-12', monto: 100_000 }));
    const fila = d.querySelector('.detalle-compromiso__compra');
    expect(fila.textContent).toContain('Televisor · Cuota 2 de 12');
    expect(fila.textContent).toContain('Terminas en octubre de 2027');
    expect(fila.querySelector('dd').textContent).toContain('1.100.000');
  });
});
