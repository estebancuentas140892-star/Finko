/**
 * IND.1 (ADR 224): el dólar de hoy se consulta una vez al día, pasa por la
 * puerta única (fuentes.js) y respeta el interruptor de Ajustes.
 */
import { describe, it, expect, beforeEach } from 'vitest';
import { S } from '../../modules/core/state.js';
import { actualizarIndicadores, dolarHoy } from '../../modules/infra/indicadores.js';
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
