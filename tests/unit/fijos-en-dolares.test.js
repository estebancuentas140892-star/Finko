/**
 * USD.1: un gasto fijo que se cobra en dólares guarda su valor y la tasa;
 * `monto` son sus pesos. Cada cobro pregunta la tasa de ese día y guarda en
 * el pago su valor en dólares, la tasa, los pesos y el período; los pagos de
 * antes nunca se recalculan.
 */
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { S, createInitialState } from '../../modules/core/state.js';
import { leerDolares, pesosDeDolares, textoDolares, normalizarCompromiso, validarCompromiso } from '../../modules/dominio/compromisos/logic.js';
import { aplicarPagosCompromisos, anotarPagadoPorFuera, dolaresDelPago } from '../../modules/infra/pago-compromiso.js';
import { textoTasaDolar, esFijoEnDolares } from '../../modules/infra/dolares.js';
import { pedirTasaDolar } from '../../modules/ui/tasa-dolar.js';
import { htmlDetalleFijo } from '../../modules/dominio/compromisos/views/detalle.js';
import { renderFormGastoFijo } from '../../modules/dominio/compromisos/views/formularios.js';

const datos = (extra = {}) => ({
  tipo: 'fijo', descripcion: 'Netflix', categoria: 'Streaming', monto: '60000', frecuencia: 'Mensual', diaPago: '5', ...extra,
});

describe('leer y escribir dólares', () => {
  it('leerDolares: coma decimal, punto decimal y miles', () => {
    expect(leerDolares('15,99')).toBe(15.99);
    expect(leerDolares('15.99')).toBe(15.99);
    expect(leerDolares('1.234,50')).toBe(1234.5);
    expect(leerDolares('4.000')).toBe(4000);
    expect(leerDolares('')).toBeNull();
    expect(leerDolares('0')).toBeNull();
  });

  it('la tasa admite decimales', () => {
    expect(leerDolares('4.123,45')).toBe(4123.45);
    expect(leerDolares('4123.5')).toBe(4123.5);
    expect(textoTasaDolar(4123.45)).toBe('$4.123,45');
    expect(textoTasaDolar(4000)).toBe('$4.000');
  });

  it('pesosDeDolares y textoDolares: USD 50 a $4.000 son $200.000', () => {
    expect(pesosDeDolares(50, 4_000)).toBe(200_000);
    expect(pesosDeDolares(15.99, 4_000)).toBe(63_960);
    expect(pesosDeDolares(15.99, 0)).toBe(0);
    expect(textoDolares(15.99)).toBe('USD 15,99');
    expect(textoDolares(50)).toBe('USD 50');
  });
});

describe('el fijo en dólares (normalizar y validar)', () => {
  it('en dólares: guarda valor y tasa, y los pesos en monto', () => {
    expect(normalizarCompromiso(datos({ moneda: 'USD', monto: '', montoUSD: '15,99', tasaUSD: '4.000' })))
      .toMatchObject({ montoUSD: 15.99, tasaUSD: 4_000, monto: 63_960 });
  });

  it('la tasa con centavos', () => {
    expect(normalizarCompromiso(datos({ moneda: 'USD', montoUSD: '50', tasaUSD: '4.123,45' })))
      .toMatchObject({ montoUSD: 50, tasaUSD: 4123.45, monto: 206_173 });
  });

  it('en pesos: los dos en null y el monto escrito, aunque quedara algo en dólares', () => {
    expect(normalizarCompromiso(datos())).toMatchObject({ montoUSD: null, tasaUSD: null, monto: 60_000 });
    expect(normalizarCompromiso(datos({ moneda: 'COP', montoUSD: '15,99', tasaUSD: '4000' })))
      .toMatchObject({ montoUSD: null, tasaUSD: null, monto: 60_000 });
  });

  it('en dólares no pide los pesos; sí el valor y la tasa', () => {
    expect(validarCompromiso(datos({ moneda: 'USD', monto: '', montoUSD: '15,99', tasaUSD: '4000' }))).toEqual([]);
    expect(validarCompromiso(datos({ moneda: 'USD', monto: '', montoUSD: '15,99', tasaUSD: '' })))
      .toEqual(['Escribe a cuánto está el dólar hoy. Por ejemplo: 4.000']);
    expect(validarCompromiso(datos({ moneda: 'USD', monto: '', montoUSD: '', tasaUSD: '4000' })))
      .toEqual(['Escribe el valor en dólares. Por ejemplo: 15,99']);
  });

  it('en pesos, como siempre', () => {
    expect(validarCompromiso(datos({ moneda: 'COP', monto: '' }))).toContain('Escribe cuánto pagas. Por ejemplo: 85.000');
    expect(validarCompromiso(datos({ moneda: 'COP', montoUSD: '15,99', tasaUSD: '' }))).toEqual([]);
  });
});

describe('cada cobro con la tasa de ese día', () => {
  const NETFLIX = { id: 'k1', descripcion: 'Netflix', tipo: 'fijo', categoria: 'Streaming', monto: 63_960, montoUSD: 15.99, tasaUSD: 4_000, frecuencia: 'Mensual', diaPago: 16, activo: true, fechaCreacion: '2026-11-01T12:00:00.000Z' };
  const AGUA = { id: 'k2', descripcion: 'Agua', tipo: 'fijo', categoria: 'Servicios', monto: 80_000, montoUSD: null, tasaUSD: null, frecuencia: 'Mensual', diaPago: 10, activo: true, fechaCreacion: '2026-11-01T12:00:00.000Z' };
  const pagos = (id) => S.gastos.filter(g => g.compromisoId === id);

  beforeEach(() => {
    Object.assign(S, createInitialState());
    S.cuentas = [{ id: 'c1', nombre: 'Bancolombia', banco: 'Otro', tipo: 'Ahorros', saldo: 1_000_000, activa: true, fechaCreacion: '2025-01-01T00:00:00.000Z' }];
    S.compromisos = [{ ...NETFLIX }, { ...AGUA }];
    S.gastos = [];
  });

  it('esFijoEnDolares', () => {
    expect(esFijoEnDolares(NETFLIX)).toBe(true);
    expect(esFijoEnDolares(AGUA)).toBe(false);
    expect(esFijoEnDolares({ ...NETFLIX, tipo: 'deuda-entidad' })).toBe(false);
  });

  it('dolaresDelPago: dólares de esos pesos, la tasa y el período', () => {
    expect(dolaresDelPago(NETFLIX, 66_359, 4_150, '2026-11-16')).toEqual({ montoUSD: 15.99, tasaUSD: 4_150, periodo: '2026-11-16' });
    expect(dolaresDelPago(AGUA, 80_000, 4_150, '2026-11-10')).toBeNull();
    expect(dolaresDelPago(NETFLIX, 66_359, 0, '2026-11-16')).toBeNull();
  });

  it('el pago guarda dólares, tasa, pesos y período; el fijo propone esa tasa la próxima vez', () => {
    const pesos = pesosDeDolares(15.99, 4_150);
    aplicarPagosCompromisos([{ comp: S.compromisos[0], fecha: '2026-11-16', partes: [{ cuentaId: 'c1', monto: pesos }], tasaUSD: 4_150 }]);
    expect(pagos('k1')[0]).toMatchObject({ monto: 66_359, montoUSD: 15.99, tasaUSD: 4_150, periodo: '2026-11-16' });
    expect(S.compromisos[0]).toMatchObject({ tasaUSD: 4_150, monto: 66_359, montoUSD: 15.99 });
  });

  it('un cobro nuevo con otra tasa no cambia los pagos de antes', () => {
    aplicarPagosCompromisos([{ comp: S.compromisos[0], fecha: '2026-11-16', partes: [{ cuentaId: 'c1', monto: 63_960 }], tasaUSD: 4_000 }]);
    aplicarPagosCompromisos([{ comp: S.compromisos[0], fecha: '2026-12-16', partes: [{ cuentaId: 'c1', monto: 67_158 }], tasaUSD: 4_200 }]);
    const [nov, dic] = pagos('k1').sort((a, b) => a.fecha.localeCompare(b.fecha));
    expect(nov).toMatchObject({ monto: 63_960, montoUSD: 15.99, tasaUSD: 4_000, periodo: '2026-11-16' });
    expect(dic).toMatchObject({ monto: 67_158, montoUSD: 15.99, tasaUSD: 4_200, periodo: '2026-12-16' });
    expect(S.compromisos[0]).toMatchObject({ tasaUSD: 4_200, montoUSD: 15.99 });
  });

  it('sin tasa escrita, usa la última del fijo', () => {
    aplicarPagosCompromisos([{ comp: S.compromisos[0], fecha: '2026-11-16', partes: [{ cuentaId: 'c1', monto: 63_960 }] }]);
    expect(pagos('k1')[0]).toMatchObject({ montoUSD: 15.99, tasaUSD: 4_000 });
    expect(S.compromisos[0].tasaUSD).toBe(4_000);
  });

  it('un fijo en pesos se paga igual que siempre', () => {
    aplicarPagosCompromisos([{ comp: S.compromisos[1], fecha: '2026-11-10', partes: [{ cuentaId: 'c1', monto: 80_000 }], tasaUSD: 4_150 }]);
    const pago = pagos('k2')[0];
    expect(pago.monto).toBe(80_000);
    expect(pago).not.toHaveProperty('montoUSD');
    expect(pago).not.toHaveProperty('tasaUSD');
    expect(pago).not.toHaveProperty('periodo');
    expect(S.compromisos[1]).toMatchObject({ monto: 80_000, tasaUSD: null });
  });

  it('pagado por fuera: con la última tasa del fijo', () => {
    const id = anotarPagadoPorFuera(S.compromisos[0], '2026-11-16');
    expect(S.gastos.find(g => g.id === id)).toMatchObject({ monto: 63_960, montoUSD: 15.99, tasaUSD: 4_000, periodo: '2026-11-16' });
  });

  it('la ficha dice "En dólares: USD 15,99 a $4.000 el dólar" y lleva a su pregunta', () => {
    document.body.innerHTML = htmlDetalleFijo(S.compromisos[0], { prefijoMes: '2026-11' });
    const fila = document.querySelector('[data-paso="usd"]');
    expect(fila.querySelector('.ficha-fijo__v').textContent).toBe('USD 15,99 a $4.000 el dólar');
  });

  it('un fijo en pesos no trae la fila', () => {
    document.body.innerHTML = htmlDetalleFijo(S.compromisos[1], { prefijoMes: '2026-11' });
    expect(document.querySelector('[data-paso="usd"]')).toBeNull();
  });
});

describe('el formulario: pesos o dólares', () => {
  it('arranca en pesos, con el botón "¿Te lo cobran en dólares?"', () => {
    document.body.innerHTML = renderFormGastoFijo();
    const form = document.querySelector('#form-gasto-fijo');
    expect(form.querySelector('[name="moneda"]').value).toBe('COP');
    expect(form.querySelector('[data-pregunta-id="monto"] [data-moneda="USD"]').textContent).toBe('¿Te lo cobran en dólares?');
    const usd = form.querySelector('#gfijo-usd');
    expect(usd.hidden).toBe(true);
    expect(usd.dataset.pregunta).toBe('¿Cuánto te cobran en dólares?');
    expect(usd.querySelector('label[for="gfijo-usd-tasa"]').textContent).toBe('¿A cómo está el dólar hoy?');
    expect(usd.querySelector('[name="tasaUSD"]').hasAttribute('data-miles')).toBe(false);
    expect(usd.querySelector('[name="tasaUSD"]').getAttribute('inputmode')).toBe('decimal');
    expect(usd.querySelector('[data-moneda="COP"]').textContent).toBe('Es en pesos');
    expect(form.querySelector('[data-opcional="En dólares"]')).toBeNull();
  });
});

describe('"¿A cómo está el dólar hoy?"', () => {
  afterEach(() => { document.body.innerHTML = ''; });

  it('trae la última tasa, dice los pesos de cada fijo y devuelve la tasa escrita', async () => {
    const promesa = pedirTasaDolar({ fijos: [{ descripcion: 'Netflix', montoUSD: 15.99 }, { descripcion: 'iCloud', montoUSD: 2.99 }], tasa: 4_000 });
    const campo = document.querySelector('#tasa-dolar-valor');
    expect(campo.value).toBe('4.000');
    expect([...document.querySelectorAll('.tasa-dolar__pesos')].map(e => e.textContent)).toEqual(['$63.960', '$11.960']);
    campo.value = '4.150,50';
    campo.dispatchEvent(new Event('input'));
    expect(document.querySelector('[data-pesos="0"]').textContent).toBe('$66.366');
    document.querySelector('[data-role="confirmar"]').click();
    await expect(promesa).resolves.toBe(4150.5);
    expect(document.querySelector('.tasa-dolar')).toBeNull();
  });

  it('sin tasa no sigue; cancelar devuelve null', async () => {
    const promesa = pedirTasaDolar({ fijos: [{ descripcion: 'Netflix', montoUSD: 15.99 }] });
    document.querySelector('[data-role="confirmar"]').click();
    expect(document.querySelector('#tasa-dolar-error').hidden).toBe(false);
    document.querySelector('[data-role="cancelar"]').click();
    await expect(promesa).resolves.toBeNull();
  });
});
