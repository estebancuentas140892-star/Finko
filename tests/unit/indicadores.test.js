/**
 * IND.1 e IND.2 (ADR 224 y 225): el dólar de hoy, la inflación y la tasa de usura
 * se consultan sin repetir, pasan por la puerta única (fuentes.js) y
 * respetan el interruptor de Ajustes.
 */
import { describe, it, expect, beforeEach } from 'vitest';
import { S } from '../../modules/core/state.js';
import {
  actualizarIndicadores, dolarHoy, inflacionHoy, usuraHoy, guardarIndicador, debeConsultarInflacion,
  debeConsultarUsura, textoInflacion, textoVigenciaUsura, textoPorcentaje, inflacionValida, usuraValida,
} from '../../modules/infra/indicadores.js';
import { ipcObservadoVigente } from '../../modules/core/constants.js';
import { reiniciarFuentes } from '../../modules/infra/fuentes.js';

const AHORA = Date.UTC(2026, 11, 17, 15, 0);
const trm = () => ({ ok: true, status: 200, json: async () => ([{ date: '2026-12-17', base: 'USD', quote: 'COP', rate: 3501.43 }]) });

describe('indicadores', () => {
  beforeEach(() => {
    reiniciarFuentes();
    S.config = {};
  });

  it('sin consultar todavía: no hay dólar de hoy', () => {
    expect(dolarHoy()).toBeNull();
  });

  it('pide la TRM del Banco de la República una sola vez al día', async () => {
    const urls = [];
    const fetchFn = async (url) => { urls.push(String(url)); return trm(); };
    await actualizarIndicadores({ fetchFn, ahora: AHORA });
    await actualizarIndicadores({ fetchFn, ahora: AHORA + 3_600_000 });
    expect(urls).toHaveLength(1);
    expect(urls[0]).toContain('providers=BANREP');
    expect(dolarHoy()).toMatchObject({ tasa: 3501.43, fecha: '2026-12-17', fuente: 'BANREP' });
  });

  it('con el interruptor apagado no sale nada', async () => {
    S.config.serviciosExternos = false;
    let llamadas = 0;
    await actualizarIndicadores({ fetchFn: async () => { llamadas++; return trm(); }, ahora: AHORA });
    expect(llamadas).toBe(0);
    expect(dolarHoy()).toBeNull();
  });

  it('si la fuente falla, no lanza y queda lo guardado', async () => {
    S.config.cotizaciones = { tasas: { USD: { tasa: 3490, fecha: '2026-12-15', consultada: '2026-12-15T12:00:00Z', fuente: 'BANREP' } } };
    await expect(actualizarIndicadores({ fetchFn: async () => { throw new Error('sin red'); }, ahora: AHORA })).resolves.toBeUndefined();
    expect(dolarHoy()).toMatchObject({ tasa: 3490, fecha: '2026-12-15' });
  });
});

// ── IND.2 (ADR 225): inflación y tasa de usura ────────────────

// Adaptadores de prueba: la forma de la respuesta es inventada a propósito.
// Los reales llegan con IND.2b, cuando se verifique la fuente oficial.
const adaptadores = {
  inflacion: { fuente: 'tasas', ruta: '/prueba-ipc', leer: (j) => (j?.ipc ? { valor: j.ipc, periodo: j.mes, fuente: 'DANE' } : null) },
  usura: { fuente: 'tasas', ruta: '/prueba-usura', leer: (j) => (j?.usura ? { valor: j.usura, desde: j.desde, hasta: j.hasta, fuente: 'SFC' } : null) },
};
const responder = (cuerpo) => ({ ok: true, status: 200, json: async () => cuerpo });
const fetchPrueba = (urls) => async (url) => {
  const u = String(url);
  urls.push(u);
  if (u.includes('/prueba-ipc')) return responder({ ipc: 0.0531, mes: '2026-11' });
  if (u.includes('/prueba-usura')) return responder({ usura: 0.2502, desde: '2026-12-01', hasta: '2026-12-31' });
  return trm();
};

describe('indicadores: inflación (IND.2)', () => {
  beforeEach(() => {
    reiniciarFuentes();
    S.config = {};
  });

  it('sin dato de la fuente usa el cierre de diciembre de constants.js', () => {
    const c = ipcObservadoVigente();
    expect(inflacionHoy()).toEqual({ valor: c.valor, periodo: `${c.anio}-12`, fuente: 'DANE', respaldo: true });
  });

  it('la de la fuente gana si es más reciente que el respaldo', () => {
    S.config.indicadores = { inflacion: { valor: 0.0531, periodo: '2026-11', fuente: 'DANE', consultada: '2026-12-17T12:00:00Z' } };
    expect(inflacionHoy()).toMatchObject({ valor: 0.0531, periodo: '2026-11' });
    expect(inflacionHoy().respaldo).toBeUndefined();
  });

  it('una guardada más vieja que el respaldo no gana', () => {
    S.config.indicadores = { inflacion: { valor: 0.09, periodo: '2023-06', fuente: 'DANE' } };
    expect(inflacionHoy().respaldo).toBe(true);
  });

  it('valida el valor y el mes', () => {
    expect(inflacionValida({ valor: 0.05, periodo: '2026-11' })).toBe(true);
    expect(inflacionValida({ valor: 5.3, periodo: '2026-11' })).toBe(false);
    expect(inflacionValida({ valor: 0.05, periodo: '2026-13' })).toBe(false);
    expect(inflacionValida({ valor: Number.NaN, periodo: '2026-11' })).toBe(false);
  });

  it('se pide si falta el mes pasado y no se pidió hace poco', () => {
    expect(debeConsultarInflacion(null, AHORA)).toBe(true);
    expect(debeConsultarInflacion({ valor: 0.05, periodo: '2026-11', consultada: '2026-12-01T00:00:00Z' }, AHORA)).toBe(false);
    expect(debeConsultarInflacion({ valor: 0.05, periodo: '2026-10', consultada: '2026-12-16T00:00:00Z' }, AHORA)).toBe(true);
    expect(debeConsultarInflacion({ valor: 0.05, periodo: '2026-10', consultada: '2026-12-17T10:00:00Z' }, AHORA)).toBe(false);
  });

  it('en palabras: el mes y el DANE', () => {
    expect(textoInflacion({ valor: 0.0531, periodo: '2026-11' })).toBe('IPC a noviembre de 2026, DANE');
    expect(textoPorcentaje(0.0531)).toBe('5,31 %');
    expect(textoPorcentaje(0.051)).toBe('5,10 %');
  });
});

describe('indicadores: tasa de usura (IND.2)', () => {
  beforeEach(() => {
    reiniciarFuentes();
    S.config = {};
  });

  const diciembre = { valor: 0.2502, desde: '2026-12-01', hasta: '2026-12-31', fuente: 'SFC', consultada: '2026-12-01T12:00:00Z' };

  it('sin cifra oficial no hay usura: sin respaldo a propósito', () => {
    expect(usuraHoy(AHORA)).toBeNull();
  });

  it('vigente hoy: se usa', () => {
    S.config.indicadores = { usura: diciembre };
    expect(usuraHoy(AHORA)).toMatchObject({ valor: 0.2502 });
  });

  it('vencida o todavía no vigente: no se usa', () => {
    S.config.indicadores = { usura: { ...diciembre, desde: '2026-11-01', hasta: '2026-11-30' } };
    expect(usuraHoy(AHORA)).toBeNull();
    S.config.indicadores = { usura: { ...diciembre, desde: '2027-01-01', hasta: '2027-01-31' } };
    expect(usuraHoy(AHORA)).toBeNull();
  });

  it('valida el valor y la vigencia', () => {
    expect(usuraValida(diciembre)).toBe(true);
    expect(usuraValida({ ...diciembre, valor: 25.02 })).toBe(false);
    expect(usuraValida({ ...diciembre, desde: '2027-01-01' })).toBe(false);
    expect(usuraValida({ ...diciembre, desde: '2026-01-01' })).toBe(false);
  });

  it('una vigente no se vuelve a pedir; una vencida sí, sin repetir en 12 horas', () => {
    expect(debeConsultarUsura(null, AHORA)).toBe(true);
    expect(debeConsultarUsura(diciembre, AHORA)).toBe(false);
    const noviembre = { ...diciembre, desde: '2026-11-01', hasta: '2026-11-30' };
    expect(debeConsultarUsura({ ...noviembre, consultada: '2026-12-16T00:00:00Z' }, AHORA)).toBe(true);
    expect(debeConsultarUsura({ ...noviembre, consultada: '2026-12-17T10:00:00Z' }, AHORA)).toBe(false);
  });

  it('la vigencia en palabras: el mes entero o el rango', () => {
    expect(textoVigenciaUsura(diciembre)).toBe('Vigente en diciembre de 2026');
    expect(textoVigenciaUsura({ ...diciembre, desde: '2026-10-01' })).toMatch(/^Vigente del 1 de oct/);
  });
});

describe('indicadores: guardar lo que llega (IND.2)', () => {
  beforeEach(() => {
    reiniciarFuentes();
    S.config = {};
  });

  it('lo inválido no reemplaza nada', () => {
    expect(guardarIndicador('inflacion', { valor: 'cinco', periodo: '2026-11' }, AHORA)).toBe(false);
    expect(guardarIndicador('usura', { valor: 0.25, desde: '2026-12-31', hasta: '2026-12-01' }, AHORA)).toBe(false);
    expect(guardarIndicador('otro', { valor: 0.25 }, AHORA)).toBe(false);
    expect(S.config.indicadores ?? {}).toEqual({});
  });

  it('una cifra más vieja que la guardada solo renueva la consulta', () => {
    S.config.indicadores = { inflacion: { valor: 0.0531, periodo: '2026-11', fuente: 'DANE', consultada: '2026-12-01T00:00:00Z' } };
    expect(guardarIndicador('inflacion', { valor: 0.06, periodo: '2026-10', fuente: 'DANE' }, AHORA)).toBe(false);
    expect(S.config.indicadores.inflacion).toMatchObject({ valor: 0.0531, periodo: '2026-11', consultada: new Date(AHORA).toISOString() });
  });
});

describe('indicadores: consultar inflación y usura (IND.2)', () => {
  beforeEach(() => {
    reiniciarFuentes();
    S.config = {};
  });

  it('sin adaptador verificado no sale ningún pedido de inflación ni de usura', async () => {
    const urls = [];
    await actualizarIndicadores({ fetchFn: fetchPrueba(urls), ahora: AHORA });
    expect(urls.filter(u => u.includes('/prueba-'))).toEqual([]);
    expect(usuraHoy(AHORA)).toBeNull();
    expect(inflacionHoy().respaldo).toBe(true);
  });

  it('con adaptador: pide, guarda y no repite en el mismo día', async () => {
    const urls = [];
    await actualizarIndicadores({ fetchFn: fetchPrueba(urls), ahora: AHORA, adaptadores });
    await actualizarIndicadores({ fetchFn: fetchPrueba(urls), ahora: AHORA + 3_600_000, adaptadores });
    expect(urls.filter(u => u.includes('/prueba-ipc'))).toHaveLength(1);
    expect(urls.filter(u => u.includes('/prueba-usura'))).toHaveLength(1);
    expect(inflacionHoy()).toMatchObject({ valor: 0.0531, periodo: '2026-11', fuente: 'DANE' });
    expect(usuraHoy(AHORA)).toMatchObject({ valor: 0.2502, desde: '2026-12-01', hasta: '2026-12-31', fuente: 'SFC' });
  });

  it('con el interruptor apagado no sale nada', async () => {
    S.config.serviciosExternos = false;
    const urls = [];
    await actualizarIndicadores({ fetchFn: fetchPrueba(urls), ahora: AHORA, adaptadores });
    expect(urls).toEqual([]);
  });

  it('una respuesta que no se entiende no guarda nada y no lanza', async () => {
    const fetchFn = async () => responder({ otra: 'forma' });
    await expect(actualizarIndicadores({ fetchFn, ahora: AHORA, adaptadores })).resolves.toBeUndefined();
    expect(S.config.indicadores).toBeUndefined();
    expect(usuraHoy(AHORA)).toBeNull();
  });

  it('si la fuente falla, la usura vencida no vuelve: no hay aviso', async () => {
    S.config.indicadores = { usura: { valor: 0.25, desde: '2026-11-01', hasta: '2026-11-30', fuente: 'SFC', consultada: '2026-11-01T00:00:00Z' } };
    await actualizarIndicadores({ fetchFn: async () => { throw new Error('sin red'); }, ahora: AHORA, adaptadores });
    expect(usuraHoy(AHORA)).toBeNull();
  });
});
