/**
 * documentos-corpus.test.js - el conjunto de pruebas del lector con
 * facturas reales: tiquetes POS, talonarios a mano, recibos de caja,
 * cuentas de cobro y facturas electrónicas impresas, también en versiones
 * de baja calidad (comprimidas como por WhatsApp o giradas).
 *
 * Cada caso es el texto que leyó uno de los dos lectores de Finko:
 * `ia` (la función leer-recibo, Qwen en Groq) o `telefono` (Tesseract en el
 * navegador, sin internet). Los datos de personas (nombres, cédulas,
 * teléfonos, correos) se cambiaron por datos de prueba.
 *
 * Para crecer el conjunto: leer la foto con los dos lectores, anotar el
 * total y la fecha que dice el papel y agregar el texto a
 * `datos/lector-corpus.json`. Un caso del teléfono entra solo si hoy acierta:
 * el conjunto es un piso, no la medida de precisión.
 */

import { describe, it, expect } from 'vitest';
import { interpretarDocumento } from '../../modules/dominio/documentos/logic.js';
import { leerMonto, buscarMontos } from '../../modules/infra/lector-pesos.js';
import CASOS from './datos/lector-corpus.json';

const HOY = '2026-12-19';

describe('corpus de facturas reales', () => {
  for (const c of CASOS) {
    it(`${c.lector}: ${c.id} (${c.clase})`, () => {
      const r = interpretarDocumento({ texto: c.texto, qr: c.qr ?? null, hoy: HOY });
      expect(r.total?.valor ?? null).toBe(c.total);
      if (c.fecha) expect(r.fecha?.valor ?? null).toBe(c.fecha);
    });
  }

  it('cubre los dos lectores y los papeles a mano', () => {
    expect(CASOS.filter(c => c.lector === 'ia').length).toBeGreaterThanOrEqual(20);
    expect(CASOS.filter(c => c.lector === 'telefono').length).toBeGreaterThanOrEqual(5);
    expect(CASOS.filter(c => /mano/.test(c.clase)).length).toBeGreaterThanOrEqual(5);
  });
});

describe('montos escritos a mano', () => {
  it("el apóstrofo de los millones: 1'000.000", () => {
    expect(leerMonto("1'000.000")).toBe(1000000);
    expect(leerMonto("2'350,000")).toBe(2350000);
    expect(leerMonto("12'000.000,50")).toBe(12000000.5);
    expect(leerMonto("1'0")).toBeNull();
  });

  it('las rayas o signos que cierran la casilla no tapan el monto', () => {
    expect(buscarMontos('$500.000-------').map(m => m.valor)).toEqual([500000]);
    expect(buscarMontos("$ 1'000.000#").map(m => m.valor)).toEqual([1000000]);
    expect(buscarMontos('(NUMEROS) $ 80.060=').map(m => m.valor)).toEqual([80060]);
    expect(buscarMontos('AJUSTE -30')).toEqual([]);
  });
});

describe('reglas que salieron del corpus', () => {
  it('la fecha en casillas con el rótulo "Día Mes Año" debajo', () => {
    const r = interpretarDocumento({ texto: 'Recibo de Caja Menor\nCiudad Cartago 15 10 2011 No. 001\nDía Mes Año\nPagado a Almacén IBG $500.000', hoy: HOY });
    expect(r.fecha?.valor).toBe('2011-10-15');
    expect(r.total?.valor).toBe(500000);
  });

  it('la fecha debajo de la resolución de la DIAN no es la de la compra', () => {
    const r = interpretarDocumento({
      texto: 'Resolución Dian No. 320000940510\nFecha: 2017/11/04\nFACTURA DE VENTA\nFECHA: 28 Septiembre 2012\nTOTAL $ 56400',
      hoy: HOY,
    });
    expect(r.fecha?.valor).toBe('2012-09-28');
  });

  it('"Total imp." es el total de impuestos, no el de la compra', () => {
    const r = interpretarDocumento({ texto: 'Subtotal: $ 107.500\nIVA 5% $ 1.762\nTotal imp. $ 6.984\nTOTAL\n$ 117.551', hoy: HOY });
    expect(r.total?.valor).toBe(117551);
  });
});
