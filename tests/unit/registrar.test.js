/**
 * registrar.test.js - NAV.A2b: lógica de destinos de la hoja "Registrar".
 *
 * Cubre las funciones puras que deciden qué destinos ofrece la hoja para
 * Abono a deuda y Aporte a ahorro (el patrón 0/1/varias se resuelve en la
 * capa de render a partir de estos arrays).
 */

import { describe, it, expect } from 'vitest';
import { destinosAbono, destinosPagoFijo, destinosAporte, cuentasActivasParaTransferir, opcionesTransferirORetirar } from '../../modules/ui/registrar.js';
import { ordenarMetasPorPlazo } from '../../modules/dominio/metas/logic.js';

describe('destinosAbono', () => {
  it('incluye solo deudas activas con saldo pendiente', () => {
    const compromisos = [
      { id: 'd1', tipo: 'deuda-entidad',  descripcion: 'Tarjeta',  saldoTotal: 500_000 },
      { id: 'd2', tipo: 'deuda-personal', descripcion: 'Préstamo', saldoTotal: 200_000 },
      { id: 'f1', tipo: 'fijo',           descripcion: 'Arriendo', monto: 1_000_000 },      // no es deuda
      { id: 'd3', tipo: 'deuda-entidad',  descripcion: 'Saldada',  saldoTotal: 0 },          // saldo 0
      { id: 'd4', tipo: 'deuda-entidad',  descripcion: 'Archivada', saldoTotal: 300_000, activo: false }, // archivada
    ];
    const r = destinosAbono(compromisos);
    expect(r.map(d => d.id)).toEqual(['d1', 'd2']);
    expect(r[0]).toEqual({ id: 'd1', label: 'Tarjeta', monto: 500_000 });
  });

  it('dice cuál es una tarjeta de crédito, para "pagué la tarjeta" (BUG-042)', () => {
    const r = destinosAbono([
      { id: 'd1', tipo: 'deuda-entidad', categoria: 'Tarjeta de crédito', descripcion: 'Nubank', saldoTotal: 500_000 },
      { id: 'd2', tipo: 'deuda-entidad', categoria: 'Libre inversión', descripcion: 'Davivienda', saldoTotal: 200_000 },
    ]);
    expect(r.map(d => Boolean(d.tarjeta))).toEqual([true, false]);
  });

  it('devuelve [] con entrada vacía o no-array', () => {
    expect(destinosAbono([])).toEqual([]);
    expect(destinosAbono(undefined)).toEqual([]);
    expect(destinosAbono(null)).toEqual([]);
  });
});

describe('destinosPagoFijo (LEC.4c)', () => {
  const fijo = (id, descripcion, extra) => ({
    id, tipo: 'fijo', descripcion, monto: 100_000, frecuencia: 'Mensual', fechaCreacion: '2026-12-01', ...extra,
  });
  const compromisos = [
    fijo('f2', 'Internet', { monto: 95_000, diaPago: 20 }),
    fijo('f1', 'Arriendo', { monto: 1_200_000, diaPago: 5 }),
    fijo('f3', 'Energía', { diaPago: 10 }),                                          // ya pagado este mes
    fijo('f4', 'SOAT', { frecuencia: 'Anual', diaPago: 15, fechaCreacion: '2026-03-15' }), // no vence en diciembre
    fijo('f5', 'Streaming', { moneda: 'USD', montoOriginal: 10, diaPago: 8 }),        // otra moneda
    fijo('f6', 'Gimnasio', { diaPago: 3, activo: false }),                            // archivado
    fijo('f7', 'Mercado del mes', { frecuencia: 'Variable' }),                        // sin día de pago
    { id: 'd1', tipo: 'deuda-entidad', descripcion: 'Tarjeta', saldoTotal: 900_000, cuotaMensual: 100_000, diaPago: 12 },
  ];
  const gastos = [{ id: 'g1', compromisoId: 'f3', fecha: '2026-12-09', monto: 118_000, categoria: 'Gastos fijos' }];

  it('trae los fijos en pesos con algo por pagar este mes, el que vence antes primero', () => {
    const r = destinosPagoFijo(compromisos, gastos, '2026-12');
    expect(r.map(d => d.id)).toEqual(['f1', 'f2', 'f7']);
    expect(r[0]).toEqual({ id: 'f1', label: 'Arriendo', monto: 1_200_000, vence: '2026-12-05' });
    expect(r[2].vence).toBeNull();
  });

  it('sin el pago de Energía, Energía vuelve a estar por pagar', () => {
    expect(destinosPagoFijo(compromisos, [], '2026-12').map(d => d.id)).toEqual(['f1', 'f3', 'f2', 'f7']);
  });

  it('devuelve [] con entrada vacía o no-array', () => {
    expect(destinosPagoFijo([], [], '2026-12')).toEqual([]);
    expect(destinosPagoFijo(undefined, undefined, '2026-12')).toEqual([]);
  });
});

describe('destinosAporte', () => {
  it('incluye fondo activo, metas no completadas y apartados, en ese orden', () => {
    const ahorro = {
      fondoEmergencia: { activo: true, montoActual: 1_000_000 },
      aportes: [{ monto: 200_000 }, { monto: 50_000 }],
    };
    const metas = [
      { id: 'm1', nombre: 'Viaje', montoActual: 300_000 },
      { id: 'm2', nombre: 'Lograda', montoActual: 999, completada: true },  // excluida
    ];
    const apartados = [{ id: 'a1', nombre: 'SOAT', montoActual: 120_000 }];

    const r = destinosAporte(ahorro, metas, apartados);
    expect(r).toEqual([
      { targetAction: 'ahorro-nuevo-aporte', id: null, label: 'Fondo de emergencia', monto: 1_250_000 },
      { targetAction: 'abonar-meta',         id: 'm1', label: 'Viaje',               monto: 300_000 },
      { targetAction: 'aportar-apartado',    id: 'a1', label: 'SOAT',                monto: 120_000 },
    ]);
  });

  it('omite el fondo si no está activo', () => {
    const r = destinosAporte({ fondoEmergencia: { activo: false, montoActual: 500_000 } }, [], []);
    expect(r).toEqual([]);
  });

  it('el fondo sin aportes usa solo su montoActual', () => {
    const r = destinosAporte({ fondoEmergencia: { activo: true, montoActual: 800_000 } }, [], []);
    expect(r).toEqual([
      { targetAction: 'ahorro-nuevo-aporte', id: null, label: 'Fondo de emergencia', monto: 800_000 },
    ]);
  });

  it('tolera slices ausentes', () => {
    expect(destinosAporte(undefined, undefined, undefined)).toEqual([]);
    expect(destinosAporte(null, null, null)).toEqual([]);
  });

  // Ficha 09, hallazgo G4: tres puertas abren el mismo aporte y el picker era
  // la única que salía en orden de creación. Una meta que se ve primera en la
  // sección no puede verse tercera acá.
  it('las metas salen en el mismo orden que la lista de Metas', () => {
    const metas = [
      { id: 'viaje',  nombre: 'Viaje',  montoActual: 1_200_000, fechaLimite: '2026-12-15' },
      { id: 'curso',  nombre: 'Curso',  montoActual:         0, fechaLimite: null },
      { id: 'laptop', nombre: 'Laptop', montoActual: 3_780_000, fechaLimite: '2026-09-30' },
    ];

    const enPicker = destinosAporte(null, metas, []).map(d => d.id);
    const { conPlazo, sinPlazo } = ordenarMetasPorPlazo(metas);

    expect(enPicker).toEqual(['laptop', 'viaje', 'curso']);
    expect(enPicker).toEqual([...conPlazo, ...sinPlazo].map(m => m.id));
  });
});

describe('cuentasActivasParaTransferir', () => {
  it('cuenta solo las cuentas activas (MC.17e)', () => {
    const cuentas = [
      { id: 'c1', activa: true },
      { id: 'c2' },                    // sin campo activa = activa
      { id: 'c3', activa: false },     // archivada, no cuenta
    ];
    expect(cuentasActivasParaTransferir(cuentas)).toBe(2);
  });

  it('devuelve 0 con entrada vacía o no-array', () => {
    expect(cuentasActivasParaTransferir([])).toBe(0);
    expect(cuentasActivasParaTransferir(undefined)).toBe(0);
    expect(cuentasActivasParaTransferir(null)).toBe(0);
  });
});

describe('opcionesTransferirORetirar (MC.20b, ADR 171 D2)', () => {
  const banco = { id: 'c1', nombre: 'Bancolombia', banco: 'Bancolombia', tipo: 'Ahorros', activa: true };
  const nequi = { id: 'c2', nombre: 'Nequi', banco: 'Nequi', tipo: 'Ahorros', activa: true };
  const efectivo = { id: 'ef', nombre: 'Efectivo', banco: 'Efectivo', tipo: 'Efectivo', activa: true };
  const acciones = (datos) => opcionesTransferirORetirar({ hoyISO: '2026-11-19', gastos: [], compromisos: [], ...datos }).map(o => o.targetAction);

  it('con una sola cuenta: retirar, gasto y préstamo; sin "A otra cuenta tuya"', () => {
    expect(acciones({ cuentas: [banco] })).toEqual(['abrir-retiro', 'nuevo-gasto', 'nuevo-personal']);
  });

  it('con dos cuentas, transferir va primero', () => {
    expect(acciones({ cuentas: [banco, nequi] })).toEqual(['abrir-transferencia', 'abrir-retiro', 'nuevo-gasto', 'nuevo-personal']);
  });

  it('solo con efectivo no hay de dónde retirar', () => {
    expect(acciones({ cuentas: [efectivo] })).toEqual(['nuevo-gasto', 'nuevo-personal']);
  });

  it('con algo pendiente este mes, "Pagué un fijo o una cuota" va antes que el gasto', () => {
    const fijo = { id: 'k1', tipo: 'fijo', descripcion: 'Arriendo', monto: 900_000, frecuencia: 'Mensual', diaPago: 5, activo: true, fechaCreacion: '2025-01-01T00:00:00.000Z' };
    expect(acciones({ cuentas: [banco], compromisos: [fijo] })).toEqual(['abrir-retiro', 'inicio-pagar-lote', 'nuevo-gasto', 'nuevo-personal']);
  });
});
