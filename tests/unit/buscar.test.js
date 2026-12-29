/**
 * buscar.test.js - "Buscar en Finko" entiende las palabras de la gente (ADR 273).
 */

import { describe, it, expect } from 'vitest';
import { partesDe, movimientosDe, personasDe, pagosDe, partesCercanas, pedidoDe, valorDicho } from '../../modules/infra/buscar.js';
import { PARTES } from '../../modules/infra/partes.js';
import { SECTIONS } from '../../modules/infra/router.js';

const ids = (texto, o) => partesDe(texto, o).map(p => p.id);

describe('partesDe()', () => {
  it.each([
    ['tope', 'presupuesto'], ['máximo', 'presupuesto'], ['presupuesto', 'presupuesto'],
    ['le debo', 'deudas'], ['crédito', 'deudas'], ['cuota', 'deudas'], ['TARJETA', 'deudas'],
    ['presté', 'personales'], ['me tienen que pagar', 'personales'],
    ['recibo', 'fijos'], ['suscripcion', 'fijos'], ['arriendo', 'fijos'],
    ['historial', 'movimientos'], ['todo', 'movimientos'], ['extracto', 'movimientos'],
    ['cuándo pago', 'agenda'], ['vence', 'agenda'], ['fecha', 'agenda'],
    ['en qué gasto', 'analisis'], ['resumen', 'analisis'], ['grafica', 'analisis'],
    ['saldo', 'tesoreria'], ['banco', 'tesoreria'], ['efectivo', 'tesoreria'],
    ['emergencia', 'fondo'], ['imprevisto', 'fondo'], ['SOAT', 'apartados'], ['matricula', 'apartados'], ['regalos', 'apartados'],
    ['viaje', 'metas'], ['moto', 'metas'], ['computador', 'metas'], ['respaldo', 'copia'], ['cambié de celular', 'copia'],
    ['reser', 'apartados'],
  ])('"%s" abre %s', (texto, id) => {
    expect(ids(texto)).toContain(id);
  });

  it('el nombre de una cuenta abre Mis cuentas', () => {
    expect(ids('pagué con Nequi', { cuentas: ['Nequi'] })).toEqual(['tesoreria']);
    expect(ids('nequi')).toEqual([]);
  });

  it('el tema se encuentra con las palabras de la gente (ADR 370)', () => {
    for (const q of ['tema', 'tema oscuro', 'modo oscuro', 'apariencia']) expect(ids(q), q).toEqual(['tema']);
  });

  it('el nivel lleva a Tu perfil, no a Ajustes (ADR 384)', () => {
    for (const q of ['nivel', 'cambiar mi nivel', 'principiante', 'avanzado']) expect(ids(q), q).toEqual(['nivel']);
  });

  it('no ofrece lo que el nivel no muestra', () => {
    expect(ids('inversión', { ofrece: id => id !== 'inversion' })).toEqual([]);
  });

  it('toda parte lleva a un lugar que existe', () => {
    for (const p of PARTES) if (p.id !== 'copia') expect(SECTIONS.has(p.id), p.id).toBe(true);
  });
});

describe('movimientosDe()', () => {
  const movs = [
    { id: '1', fecha: '2026-12-20', monto: 186_000, texto: 'mercado de la semana bancolombia' },
    { id: '2', fecha: '2026-11-10', monto: 100_000, texto: 'mercado nequi' },
    { id: '3', fecha: '2026-12-11', monto: 44_900, texto: 'netflix bancolombia' },
  ];
  const de = (t) => movimientosDe(movs, t).map(m => m.id);

  it.each([
    ['Netflix', ['3']], ['mercado de diciembre', ['1']], ['pagué con Nequi', ['2']],
    ['más de 100 mil', ['1']], ['menos de $50.000', ['3']], ['mercado más de 100 mil', ['1']],
    ['44.900', ['3']], ['diciembre 2025', []], ['zapote', []], ['de la', []],
  ])('"%s"', (texto, esperados) => {
    expect(de(texto)).toEqual(esperados);
  });
});

it('valorDicho() y pedidoDe()', () => {
  expect(['100 mil', '1,5 millones', '$45.000', '45', 'nada'].map(valorDicho)).toEqual([100_000, 1_500_000, 45_000, 45, null]);
  expect(pedidoDe('más de cosas').palabras).toEqual(['mas', 'cosas']);
});

it('personasDe() y pagosDe() ignoran tildes y mayúsculas', () => {
  expect(personasDe([{ persona: 'María José' }, { persona: 'Camilo' }], 'maria')).toHaveLength(1);
  expect(pagosDe([{ descripcion: 'Arriendo' }, { descripcion: 'Arriendo viejo', activo: false }], 'ya pagué el ARRIENDO')).toHaveLength(1);
});

it('partesCercanas(): siempre tres, primero la que se escribe casi igual', () => {
  expect(partesCercanas('zapote').map(p => p.id)).toEqual(['movimientos', 'gast', 'apartados']);
  expect(partesCercanas('metaz')[0].id).toBe('metas');
  expect(partesCercanas('metaz')).toHaveLength(3);
});
