/**
 * INT.1 (ADR 223): la capa central de fuentes externas. Toda consulta a
 * internet pasa por `pedirFuente`, que aplica el interruptor de la persona,
 * el de la fuente, la conexión, la pausa tras fallos, el tope de la sesión,
 * los pedidos compartidos, el tiempo límite y la validación.
 */
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { S, createInitialState } from '../../modules/core/state.js';
import {
  FUENTES, pedirFuente, puedeConsultar, motivoParaNoConsultar, estadoFuente, reiniciarFuentes, serviciosExternosActivos,
} from '../../modules/infra/fuentes.js';

const AHORA = Date.parse('2026-12-16T15:00:00Z');
const OK = (json) => async () => ({ ok: true, status: 200, json: async () => json });

describe('infra/fuentes.js (INT.1)', () => {
  beforeEach(() => {
    Object.assign(S, createInitialState());
    reiniciarFuentes();
  });
  afterEach(() => { vi.useRealTimers(); });

  it('responde con el JSON validado y cuenta el pedido', async () => {
    const urls = [];
    const fetchFn = async (url) => { urls.push(url); return { ok: true, status: 200, json: async () => [1, 2] }; };
    expect(await pedirFuente('tasas', '/rates?base=EUR', { fetchFn, validar: Array.isArray, ahora: AHORA })).toEqual([1, 2]);
    expect(urls).toEqual([`${FUENTES.tasas.url}/rates?base=EUR`]);
    expect(estadoFuente('tasas')).toMatchObject({ pedidos: 1, fallosSeguidos: 0, ultimoOk: AHORA });
  });

  it('apagado por la persona: nada sale a la red', async () => {
    S.config.serviciosExternos = false;
    const fetchFn = vi.fn(OK([]));
    expect(serviciosExternosActivos()).toBe(false);
    expect(motivoParaNoConsultar('tasas')).toBe('apagado-por-ti');
    expect(await pedirFuente('tasas', '/x', { fetchFn })).toBeNull();
    expect(fetchFn).not.toHaveBeenCalled();
  });

  it('una fuente que no está en el registro no se consulta', async () => {
    const fetchFn = vi.fn(OK([]));
    expect(motivoParaNoConsultar('otra')).toBe('desconocida');
    expect(await pedirFuente('otra', '/x', { fetchFn })).toBeNull();
    expect(fetchFn).not.toHaveBeenCalled();
  });

  it('sin conexión no se intenta', async () => {
    const proto = Object.getPrototypeOf(globalThis.navigator);
    const onLine = Object.getOwnPropertyDescriptor(proto, 'onLine');
    Object.defineProperty(globalThis.navigator, 'onLine', { configurable: true, get: () => false });
    try {
      const fetchFn = vi.fn(OK([]));
      expect(puedeConsultar('tasas')).toBe(false);
      expect(await pedirFuente('tasas', '/x', { fetchFn })).toBeNull();
      expect(fetchFn).not.toHaveBeenCalled();
    } finally {
      delete globalThis.navigator.onLine;
      if (onLine) Object.defineProperty(proto, 'onLine', onLine);
    }
  });

  it('tres fallos seguidos (red, 5xx o respuesta inválida) pausan la fuente 30 minutos', async () => {
    const red = async () => { throw new TypeError('Failed to fetch'); };
    const caida = async () => ({ ok: false, status: 503, json: async () => ({}) });
    expect(await pedirFuente('tasas', '/a', { fetchFn: red, ahora: AHORA })).toBeNull();
    expect(await pedirFuente('tasas', '/b', { fetchFn: caida, ahora: AHORA })).toBeNull();
    expect(estadoFuente('tasas').fallosSeguidos).toBe(2);
    expect(await pedirFuente('tasas', '/c', { fetchFn: OK({ no: 'lista' }), validar: Array.isArray, ahora: AHORA })).toBeNull();
    expect(motivoParaNoConsultar('tasas', AHORA + 60_000)).toBe('en-pausa');
    const fetchFn = vi.fn(OK([]));
    expect(await pedirFuente('tasas', '/d', { fetchFn, ahora: AHORA + 60_000 })).toBeNull();
    expect(fetchFn).not.toHaveBeenCalled();
    expect(await pedirFuente('tasas', '/d', { fetchFn, ahora: AHORA + FUENTES.tasas.pausaMs + 1 })).toEqual([]);
  });

  it('un 4xx es la pregunta, no la fuente: no cuenta como fallo', async () => {
    const noHay = async () => ({ ok: false, status: 422, json: async () => ({ status: 422 }) });
    for (let i = 0; i < 5; i++) await pedirFuente('tasas', `/q${i}`, { fetchFn: noHay, ahora: AHORA });
    expect(estadoFuente('tasas').fallosSeguidos).toBe(0);
    expect(puedeConsultar('tasas', AHORA)).toBe(true);
  });

  it('una respuesta buena reinicia los fallos', async () => {
    const red = async () => { throw new TypeError('red'); };
    await pedirFuente('tasas', '/a', { fetchFn: red, ahora: AHORA });
    await pedirFuente('tasas', '/b', { fetchFn: red, ahora: AHORA });
    await pedirFuente('tasas', '/c', { fetchFn: OK([]), ahora: AHORA });
    await pedirFuente('tasas', '/d', { fetchFn: red, ahora: AHORA });
    expect(estadoFuente('tasas').fallosSeguidos).toBe(1);
    expect(puedeConsultar('tasas', AHORA)).toBe(true);
  });

  it('el tope de la sesión corta un error que repita pedidos', async () => {
    const fetchFn = vi.fn(OK([]));
    for (let i = 0; i < FUENTES.tasas.maxPorSesion + 5; i++) await pedirFuente('tasas', `/r${i}`, { fetchFn, ahora: AHORA });
    expect(fetchFn).toHaveBeenCalledTimes(FUENTES.tasas.maxPorSesion);
    expect(motivoParaNoConsultar('tasas', AHORA)).toBe('tope');
  });

  it('dos pedidos iguales al mismo tiempo comparten una sola consulta', async () => {
    let soltar;
    const fetchFn = vi.fn(() => new Promise(r => { soltar = () => r({ ok: true, status: 200, json: async () => ['x'] }); }));
    const a = pedirFuente('tasas', '/igual', { fetchFn, ahora: AHORA });
    const b = pedirFuente('tasas', '/igual', { fetchFn, ahora: AHORA });
    soltar();
    expect(await a).toEqual(['x']);
    expect(await b).toEqual(['x']);
    expect(fetchFn).toHaveBeenCalledTimes(1);
    // Terminado, el siguiente vuelve a consultar.
    const c = pedirFuente('tasas', '/igual', { fetchFn, ahora: AHORA });
    soltar();
    await c;
    expect(fetchFn).toHaveBeenCalledTimes(2);
  });

  it('el tiempo límite corta una fuente que no responde y cuenta como fallo', async () => {
    vi.useFakeTimers();
    const fetchFn = (_url, { signal }) => new Promise((_r, rechazar) => {
      signal.addEventListener('abort', () => rechazar(new DOMException('abortado', 'AbortError')));
    });
    const p = pedirFuente('tasas', '/lenta', { fetchFn, ahora: AHORA });
    await vi.advanceTimersByTimeAsync(FUENTES.tasas.esperaMs + 1);
    expect(await p).toBeNull();
    expect(estadoFuente('tasas').fallosSeguidos).toBe(1);
  });
});
