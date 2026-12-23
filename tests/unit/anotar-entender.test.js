/**
 * anotar-entender.test.js - lo que "¿Qué anotamos?" entiende de una frase y
 * de una colilla de pago (ADR 275 D2 y D7).
 */
import { describe, it, expect } from 'vitest';
import { entender } from '../../modules/dominio/documentos/entender.js';
import { leerColilla } from '../../modules/dominio/documentos/colilla.js';

const CUENTAS = [
  { id: 'n', nombre: 'Nequi', banco: 'Nequi', saldo: 342500 },
  { id: 'b', nombre: 'Bancolombia', banco: 'Bancolombia', saldo: 3e6 },
  { id: 'e', nombre: 'Efectivo', banco: 'Efectivo', saldo: 50000 },
];
const leer = (texto, extra = {}) => entender({ texto, hoy: '2026-12-22', cuentas: CUENTAS, tarjetas: [], personales: [], cuentaDeSiempre: () => 'n', ...extra });
const uno = (texto, extra) => leer(texto, extra).lista[0];

describe('entender: a dónde va cada frase', () => {
  it.each([
    ['Almuerzo, 22 mil con Nequi', { tipo: 'gasto', monto: 22000, nombre: 'Almuerzo', cuentaId: 'n', categoria: 'Restaurantes', fecha: '2026-12-22' }],
    ['Ayer hice mercado por 186 mil', { tipo: 'gasto', monto: 186000, categoria: 'Mercado', fecha: '2026-12-21' }],
    ['22 mil', { tipo: 'gasto', monto: 22000 }],
    ['El viernes me llegó la prima, 2 millones 100', { tipo: 'ingreso', monto: 2100000, nombre: 'Prima', fecha: '2026-12-18' }],
    ['Le presté 150 mil a Camila', { tipo: 'presto', monto: 150000, nombre: 'Camila' }],
    ['Un viaje a San Andrés, 4 millones para junio', { tipo: 'metas', monto: 4000000, fecha: '2027-06-30' }],
    ['En restaurantes, máximo 150 mil al mes', { tipo: 'presupuesto', monto: 150000, categoria: 'Restaurantes' }],
    ['Guarda 100 mil en el fondo', { tipo: 'fondo', monto: 100000 }],
    ['Pasé 100 mil de Bancolombia a Nequi', { tipo: 'transferir', monto: 100000, cuentaId: 'b', destinoId: 'n', nombre: 'De Bancolombia a Nequi' }],
    ['Netflix, 44.900 el 11 de cada mes', { tipo: 'fijos', monto: 44900 }],
  ])('%s', (frase, espera) => { expect(uno(frase)).toMatchObject(espera); });

  it('pasar dinero a una cuenta suya no es un gasto; a otra persona, sí (ADR 293)', () => {
    expect(uno('Pasé 100 mil a Nequi')).toMatchObject({ tipo: 'transferir', monto: 100000, destinoId: 'n' });
    expect(uno('Le pasé 100 mil a Camila').tipo).not.toBe('transferir');
    expect(uno('Le pasé 100 mil a mi mamá por Nequi').tipo).not.toBe('transferir');
  });

  it('"Ana me prestó" dice quién, y un día no es una persona (ADR 293)', () => {
    expect(uno('Ana me prestó 200 mil')).toMatchObject({ tipo: 'deudas', monto: 200000, nombre: 'Ana' });
    expect(uno('Ayer me prestaron 200 mil').nombre).toBe('');
  });

  it('"8 millones, pago 400 mil" es una deuda con su cuota', () => {
    expect(uno('Le debo a Bancolombia 8 millones, pago 400 mil')).toMatchObject({ tipo: 'deudas', monto: 8000000, cuota: 400000 });
  });

  it('varios gastos en una frase salen por separado, cada uno con su cuenta', () => {
    const { lista } = leer('Almuerzo 22 mil y taxi 16.800 y mercado 186 mil con Bancolombia');
    expect(lista.map(a => a.monto)).toEqual([22000, 16800, 186000]);
    expect(lista.at(-1).cuentaId).toBe('b');
  });

  it('una pregunta no se anota: dice en qué parte se ve', () => {
    expect(leer('¿Qué tengo que pagar esta semana?').pregunta).toBe('agenda');
    expect(leer('cuánto he gastado en comida?').pregunta).toBe('analisis');
  });

  it('"Un ingreso" que se repite es el ingreso fijo; el que ya llegó, no', () => {
    expect(uno('me pagan el sueldo de 3 millones cada mes el 30', { tipo: 'ingreso' }).tipo).toBe('ingreso-fijo');
    expect(uno('me llegó el sueldo, 3 millones', { tipo: 'ingreso' }).tipo).toBe('ingreso');
    expect(uno('Sueldo 3 millones', { tipo: 'ingreso' }).tipo).toBe('ingreso');
  });

  it('la categoría que la persona puso la última vez gana a la de la palabra', () => {
    expect(uno('Almuerzo 22 mil', { categoriaDeSiempre: () => 'Familia' }).categoria).toBe('Familia');
  });
});

describe('leerColilla', () => {
  const COLILLA = `TEXTILES DEL VALLE S.A.S. NIT 900.123.456-7
DESPRENDIBLE DE NOMINA
Periodo 01/12/2026 al 30/12/2026
Fecha de pago 21/12/2026
SUELDO BASICO 30 4.400.000
TOTAL DEVENGADO $4.565.217
TOTAL DEDUCCIONES 365.217
NETO A PAGAR $ 4.200.000`;

  it('anota lo que llegó a la mano, no lo ganado', () => {
    expect(leerColilla({ texto: COLILLA, hoy: '2026-12-22' })).toMatchObject({ nombre: 'Sueldo', monto: 4200000, ganaste: 4565217, descuentos: 365217, fecha: '2026-12-21' });
  });
  it('una factura no es una colilla', () => {
    expect(leerColilla({ texto: 'MERCADO LA ESQUINA\nTOTAL $92.400', hoy: '2026-12-22' })).toBeNull();
  });
});

describe('entender: el servicio por su nombre corto (ADR 291)', () => {
  it.each([
    ['Win+ 40 mil', { tipo: 'gasto', nombre: 'Win+ Fútbol', categoria: 'Entretenimiento', monto: 40000 }],
    ['pagué prime 25 mil', { tipo: 'gasto', nombre: 'Prime Video', categoria: 'Entretenimiento' }],
    ['Prime, 25 mil cada mes', { tipo: 'fijos', nombre: 'Prime Video', marca: 'primevideo', categoria: 'Streaming' }],
    ['Max, 40 mil cada mes', { tipo: 'fijos', nombre: 'HBO Max', marca: 'hbomax', categoria: 'Streaming' }],
    ['Smart, 90 mil cada mes', { tipo: 'fijos', nombre: 'Smart Fit', marca: 'smartfit', categoria: 'Gimnasio' }],
  ])('%s', (frase, espera) => { expect(uno(frase)).toMatchObject(espera); });

  it('lo que puede ser otra cosa no cambia', () => {
    expect(uno('Max 40 mil')).toMatchObject({ tipo: 'gasto', nombre: 'Max', categoria: null });
    expect(uno('Compré en Amazon 100 mil')).toMatchObject({ tipo: 'gasto', nombre: 'Amazon', categoria: null });
    expect(uno('La prima, 2 millones')).toMatchObject({ tipo: 'ingreso', nombre: 'Prima' });
  });

  it('la categoría que la persona le puso vale con el nombre corto y con el completo', () => {
    for (const guardado of ['prime', 'Prime Video']) {
      expect(uno('prime 25 mil', { categoriaDeSiempre: n => (String(n).toLowerCase() === guardado.toLowerCase() ? 'Familia' : null) }).categoria).toBe('Familia');
    }
  });
});
