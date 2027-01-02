/**
 * El dólar de hoy es la TRM que rige hoy (datos.gov.co, Superfinanciera),
 * con su vigencia: la que se certifica el viernes rige sábado, domingo y
 * lunes. Frankfurter queda de respaldo porque no trae la de fin de semana.
 */
import { describe, it, expect, beforeEach, vi, onTestFinished } from 'vitest';
import { S } from '../../modules/core/state.js';
import {
  leerTrmDeDatos, consultarTasa, debeConsultarse, textoCotizacion, guardarCotizacion, cotizacionDe,
} from '../../modules/infra/cotizaciones.js';
import { reiniciarFuentes } from '../../modules/infra/fuentes.js';

// Las pruebas con fechas de 2026 dejan el reloj en ese año.
const en2026 = () => { vi.setSystemTime(new Date(2026, 11, 20, 12)); onTestFinished(() => { vi.useRealTimers(); }); };

// Domingo 20 de diciembre de 2026, 9:40 a. m. en Colombia.
const DOMINGO = new Date(2026, 11, 20, 9, 40).getTime();

// Forma real de datos.gov.co, conjunto 32sa-8pi3, consultada el 2026-12-20.
const TRM_FIN_DE_SEMANA = [{
  valor: '3445.69', unidad: 'COP',
  vigenciadesde: '2026-12-19T00:00:00.000', vigenciahasta: '2026-12-21T00:00:00.000',
}];

const responder = (cuerpo) => ({ ok: true, status: 200, json: async () => cuerpo });

describe('TRM vigente desde datos.gov.co', () => {
  beforeEach(() => { reiniciarFuentes(); S.config = {}; });

  it('lee el valor y la vigencia', () => {
    expect(leerTrmDeDatos(TRM_FIN_DE_SEMANA)).toEqual({ tasa: 3445.69, fecha: '2026-12-19', hasta: '2026-12-21' });
  });

  it('descarta respuestas vacías, en cero o en otra unidad', () => {
    expect(leerTrmDeDatos([])).toBeNull();
    expect(leerTrmDeDatos(null)).toBeNull();
    expect(leerTrmDeDatos([{ ...TRM_FIN_DE_SEMANA[0], valor: '0' }])).toBeNull();
    expect(leerTrmDeDatos([{ ...TRM_FIN_DE_SEMANA[0], unidad: 'USD' }])).toBeNull();
  });

  it('sin vigencia hasta: rige solo su día', () => {
    expect(leerTrmDeDatos([{ valor: '3459.43', vigenciadesde: '2026-12-18T00:00:00.000' }]))
      .toEqual({ tasa: 3459.43, fecha: '2026-12-18', hasta: '2026-12-18' });
  });

  it('el domingo toma la TRM del fin de semana, no la del viernes', async () => {
    const urls = [];
    const fetchFn = async (url) => {
      urls.push(String(url));
      return String(url).startsWith('https://www.datos.gov.co') ? responder(TRM_FIN_DE_SEMANA)
        : responder([{ date: '2026-12-18', base: 'USD', quote: 'COP', rate: 3459.43 }]);
    };
    const c = await consultarTasa('USD', { fetchFn, ahora: DOMINGO });
    expect(c).toMatchObject({ tasa: 3445.69, fecha: '2026-12-19', hasta: '2026-12-21', fuente: 'BANREP' });
    expect(urls).toHaveLength(1);
    // Pide la que rige hasta hoy: la de mañana, si ya salió, no.
    expect(decodeURIComponent(urls[0])).toContain("vigenciadesde <= '2026-12-20T00:00:00'");
  });

  it('si datos.gov.co falla, sigue con Frankfurter', async () => {
    const fetchFn = async (url) => (String(url).startsWith('https://www.datos.gov.co')
      ? { ok: false, status: 503, json: async () => ({}) }
      : responder([{ date: '2026-12-18', base: 'USD', quote: 'COP', rate: 3459.43 }]));
    expect(await consultarTasa('USD', { fetchFn, ahora: DOMINGO }))
      .toMatchObject({ tasa: 3459.43, fecha: '2026-12-18', fuente: 'BANREP' });
  });

  it('una TRM que rige hoy no se vuelve a pedir', () => {
    const antes = new Date(2026, 11, 19, 8, 0).toISOString();
    expect(debeConsultarse({ tasa: 3445.69, fecha: '2026-12-19', hasta: '2026-12-21', consultada: antes, fuente: 'BANREP' }, DOMINGO)).toBe(false);
    // La del viernes guardada sin vigencia: se pide otra vez.
    expect(debeConsultarse({ tasa: 3459.43, fecha: '2026-12-18', consultada: antes, fuente: 'BANREP' }, DOMINGO)).toBe(true);
  });

  it('guarda la vigencia y la dice en palabras', () => {
    en2026();
    guardarCotizacion('USD', { tasa: 3445.69, fecha: '2026-12-19', hasta: '2026-12-21', fuente: 'BANREP' });
    const c = cotizacionDe('USD');
    expect(c.hasta).toBe('2026-12-21');
    expect(textoCotizacion(c)).toBe('TRM del 19 de dic al 21 de dic');
  });
});
