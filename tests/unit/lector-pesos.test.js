/**
 * lector-pesos.test.js - montos, fechas, horas, NIT y teléfonos colombianos en
 * texto de afuera (ADR 228; lo reusa MEJ.4 para los mensajes del banco).
 *
 * Las líneas de ejemplo salen de lo que el lector de Finko leyó en recibos de
 * prueba dibujados por las pruebas, más los errores típicos del lector (una O
 * por un 0). Los NIT con dígito correcto son los públicos de la DIAN y de dos
 * bancos.
 */

import { describe, it, expect } from 'vitest';
import {
  limpiarTexto, normalizarRotulo, leerMonto, buscarMontos, buscarFechas, leerFecha, buscarHoras,
  digitoDeVerificacion, leerNit, pareceTelefono,
} from '../../modules/infra/lector-pesos.js';

describe('limpiarTexto() y normalizarRotulo()', () => {
  it('cambia guiones tipográficos y espacios raros por los normales', () => {
    expect(limpiarTexto('NIT 900.123.456\u20137')).toBe('NIT 900.123.456-7');
    expect(limpiarTexto('A\u2014B\u00A0 C\r\nD   E ')).toBe('A-B C\nD E');
  });

  it('un rótulo sale en mayúsculas, sin tildes ni signos de pregunta', () => {
    expect(normalizarRotulo('¿Cuánto?')).toBe('CUANTO');
    expect(normalizarRotulo('Fecha de expedición')).toBe('FECHA DE EXPEDICION');
  });
});

describe('leerMonto()', () => {
  it('formato colombiano: punto de miles y coma decimal', () => {
    expect(leerMonto('$33.100')).toBe(33100);
    expect(leerMonto('$25.000,50')).toBe(25000.5);
    expect(leerMonto('$ 120.000,00')).toBe(120000);
    expect(leerMonto('1.234.567')).toBe(1234567);
  });

  it('sin separadores y con el formato de algunas cajas (coma de miles)', () => {
    expect(leerMonto('$25000')).toBe(25000);
    expect(leerMonto('45,900.00')).toBe(45900);
    expect(leerMonto('0,00')).toBe(0);
  });

  it('corrige lo que el lector confunde dentro de un número', () => {
    expect(leerMonto('$33.1OO')).toBe(33100);
    expect(leerMonto('$ 33 100')).toBe(33100);
    expect(leerMonto('S33.100')).toBe(33100);
  });

  it('lo que no es un monto devuelve null', () => {
    for (const t of ['abc', '19%', 'FE-12345', '', null, '1.2.3']) expect(leerMonto(t)).toBeNull();
  });
});

describe('buscarMontos()', () => {
  it('encuentra el monto de una línea de total, con o sin signo', () => {
    expect(buscarMontos('TOTAL A PAGAR $33.100')).toEqual([{ valor: 33100, texto: '$33.100', fuerte: true }]);
    expect(buscarMontos('Total a pagar $ 187.350').map(m => m.valor)).toEqual([187350]);
  });

  it('deja afuera porcentajes, códigos con letras y cuentas enmascaradas', () => {
    expect(buscarMontos('IVA 19% 5.253').map(m => m.valor)).toEqual([5253]);
    expect(buscarMontos('ACETAMINOFEN 500MG X10 3,200.00').map(m => m.valor)).toEqual([3200]);
    expect(buscarMontos('Ahorros *1234')).toEqual([]);
    expect(buscarMontos('No. FE-12345')).toEqual([]);
  });

  it('un número pelado sale como débil: puede ser un código', () => {
    const [m] = buscarMontos('Aprob: 123456 ****4321');
    expect(m).toEqual({ valor: 123456, texto: '123456', fuerte: false });
  });

  it('une los miles separados por espacio al final de la línea', () => {
    expect(buscarMontos('TOTAL 33 100').map(m => m.valor)).toEqual([33100]);
  });
});

describe('buscarFechas() y leerFecha()', () => {
  it('día primero, con barra, guion o punto, y años de dos dígitos', () => {
    expect(leerFecha('Fecha: 15/12/2026 Hora: 18:42')).toBe('2026-12-15');
    expect(leerFecha('Fecha 12/12/26 08:15')).toBe('2026-12-12');
    expect(leerFecha('Fecha: 2026/12/14')).toBe('2026-12-14');
  });

  it('con el mes en letras', () => {
    expect(leerFecha('16-dic-2026 1:35 p. m.')).toBe('2026-12-16');
    expect(leerFecha('15 de diciembre de 2026 a las 07:42 p.')).toBe('2026-12-15');
    expect(leerFecha('15 Dic 2026, 10:22 a. m.')).toBe('2026-12-15');
    expect(leerFecha('Diciembre 15 de 2026')).toBe('2026-12-15');
  });

  it('un "mes" mayor que 12 se lee al revés; una fecha imposible no sale', () => {
    expect(leerFecha('12/25/2026')).toBe('2026-12-25');
    expect(leerFecha('31/02/2026')).toBeNull();
    expect(leerFecha('Cra 43A # 1-50')).toBeNull();
  });

  it('todas las fechas de un periodo, en orden', () => {
    expect(buscarFechas('Periodo facturado: 01/11/2026 al 30/11/2026').map(f => f.iso)).toEqual(['2026-11-01', '2026-11-30']);
  });

  it('el mes en letras y luego día/año, como en las cuentas de servicios (LEC.6a)', () => {
    expect(leerFecha('FECHA DE FACTURA: Dic 01/26')).toBe('2026-12-01');
    expect(leerFecha('FORMA DE PAGO Efectivo Dic 15/2026')).toBe('2026-12-15');
    expect(buscarFechas('PERIODO DE FACTURACIÓN: Dic 01/26 - Dic 31/26').map(f => f.iso)).toEqual(['2026-12-01', '2026-12-31']);
  });

  it('los meses de un histórico (mes/año) no son fechas (LEC.6a)', () => {
    expect(buscarFechas('NOV/25 MAY/26 JUN/26 JUL/26 AGO/26')).toEqual([]);
  });
});

describe('buscarHoras()', () => {
  it('pasa a 24 horas con a. m. y p. m.', () => {
    expect(buscarHoras('16-dic-2026 1:35 p. m.')).toEqual(['13:35']);
    expect(buscarHoras('15 Dic 2026, 10:22 a. m.')).toEqual(['10:22']);
    expect(buscarHoras('Hora: 09:05:33')).toEqual(['09:05']);
  });

  it('no confunde un monto con punto con una hora', () => {
    expect(buscarHoras('ARROZ 1KG 4.500')).toEqual([]);
  });
});

describe('NIT', () => {
  it('calcula el dígito de verificación de la DIAN', () => {
    expect(digitoDeVerificacion('800197268')).toBe(4);
    expect(digitoDeVerificacion('890903938')).toBe(8);
    expect(digitoDeVerificacion('860034313')).toBe(7);
    expect(digitoDeVerificacion('12a')).toBeNull();
  });

  it('lee el NIT y dice si el dígito cuadra', () => {
    expect(leerNit('NIT 800.197.268-4')).toEqual({ numero: '800197268', dv: '4', valido: true });
    expect(leerNit('N.I.T. 860 034 313 7')).toEqual({ numero: '860034313', dv: '7', valido: true });
    expect(leerNit('NIT, 13894355-2')).toMatchObject({ numero: '13894355', dv: '2' });
    expect(leerNit('NIT: 901.234.567-1')).toEqual({ numero: '901234567', dv: '1', valido: false });
    expect(leerNit('NIT 900123456')).toEqual({ numero: '900123456', dv: null, valido: null });
    expect(leerNit('Tel: 604 444 5566')).toBeNull();
  });
});

describe('pareceTelefono()', () => {
  it('celular, fijo con indicativo y línea gratuita', () => {
    for (const t of ['310 555 1234', '604 444 5566', '(601) 555 4433', '01 8000 123 456', '+57 300 123 4567']) {
      expect(pareceTelefono(t)).toBe(true);
    }
  });

  it('un monto no es un teléfono', () => {
    expect(pareceTelefono('33.100')).toBe(false);
    expect(pareceTelefono('1234567')).toBe(false);
  });
});
