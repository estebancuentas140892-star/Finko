/**
 * vehiculo.test.js - Moto y Carro, cada una por su lado (ADR 319 D4 y D5).
 *
 * Cubre a cuál va lo que solo dice "gasolina", la pregunta de Inicio por lo ya
 * anotado, pasarlo a una de las dos (con su límite y lo aprendido) y deshacerlo,
 * el límite que cuenta las dos sin sumar dos veces y la migración v62.
 */

import { describe, it, expect, beforeEach } from 'vitest';
import { S, createInitialState } from '../../modules/core/state.js';
import { loadData, STORAGE_KEY, SCHEMA_VERSION } from '../../modules/core/storage.js';
import { CARRO_O_MOTO } from '../../modules/core/constants.js';
import { elVehiculo, pasarElVehiculo, primeroLosVehiculos, vehiculoPorDecir, vehiculoQueUsa } from '../../modules/infra/vehiculo.js';
import { calcularProgreso, cubreLaCategoria, separarLimiteDeVehiculo } from '../../modules/dominio/presupuesto/logic.js';
import { interpretarDictado } from '../../modules/dominio/documentos/dictado.js';

const gasto = (id, categoria, monto = 10_000, mas = {}) => ({ id, categoria, monto, fecha: '2026-12-10', ...mas });
const limite = (categoria, montoMensual = 100_000, mas = {}) => ({ id: `l-${categoria}`, categoria, montoMensual, activo: true, ...mas });
const dicha = texto => interpretarDictado({ texto, hoy: '2026-12-26' }).categoria;

describe('a cuál va', () => {
  it('la que la persona usa; con las dos o ninguna, no adivina', () => {
    expect(vehiculoQueUsa([gasto('1', 'Moto'), gasto('2', 'Mercado')])).toBe('Moto');
    expect(vehiculoQueUsa([gasto('1', 'Moto'), gasto('2', 'Carro')])).toBeNull();
    expect(vehiculoQueUsa(undefined)).toBeNull();
    expect(elVehiculo(CARRO_O_MOTO, [gasto('1', 'Carro')])).toBe('Carro');
    expect(elVehiculo(CARRO_O_MOTO, [])).toBe(CARRO_O_MOTO);
    expect(elVehiculo('Salud', [gasto('1', 'Carro')])).toBe('Salud');
  });

  it('al escoger lo que quedó por decir, Moto y Carro van primero', () => {
    const todas = ['Mercado', 'Moto', 'Carro'].map(nombre => ({ nombre }));
    expect(primeroLosVehiculos(todas, CARRO_O_MOTO).map(c => c.nombre)).toEqual(['Moto', 'Carro', 'Mercado']);
    expect(primeroLosVehiculos(todas, 'Mercado')).toBe(todas);
  });

  it('por voz: la moto, el carro, un mototaxi y la gasolina a secas', () => {
    expect(dicha('le eché gasolina a la moto 20 mil')).toBe('Moto');
    expect(dicha('compré un casco de 180 mil')).toBe('Moto');
    expect(dicha('lavé el carro 25 mil')).toBe('Carro');
    expect(dicha('pagué un peaje de 14 mil')).toBe('Carro');
    expect(dicha('mototaxi 5 mil')).toBe('Bus, taxi y apps');
    expect(dicha('gasolina 50 mil')).toBe(CARRO_O_MOTO);
  });
});

describe('lo ya anotado', () => {
  it('se pregunta una vez, con cuántos son y cuánto suman', () => {
    const gastos = [gasto('1', CARRO_O_MOTO, 30_000), gasto('2', CARRO_O_MOTO, 20_000), gasto('3', 'Moto')];
    expect(vehiculoPorDecir({ gastos })).toEqual({ cuantos: 2, total: 50_000 });
    expect(vehiculoPorDecir({ gastos, config: { vehiculoDeLosDos: true } })).toBeNull();
    expect(vehiculoPorDecir({ gastos: [gasto('3', 'Moto')] })).toBeNull();
    expect(vehiculoPorDecir({ presupuestos: [limite(CARRO_O_MOTO)] })).toEqual({ cuantos: 0, total: 0 });
  });

  it('pasa a Moto con su límite y lo aprendido; el peaje conserva su nombre, y todo se deshace', () => {
    const estado = {
      gastos: [
        gasto('1', CARRO_O_MOTO, 30_000, { subcategoriaId: 'transp-gasolina' }),
        gasto('2', CARRO_O_MOTO, 14_000, { subcategoriaId: 'transp-peajes' }),
        gasto('3', 'Mercado'),
      ],
      presupuestos: [limite(CARRO_O_MOTO, 200_000, { tambien: ['Moto', 'Carro'] })],
      config: { hormiga: { conceptos: { [`c:${CARRO_O_MOTO}|lavada`]: 'si' } } },
    };
    const antes = JSON.parse(JSON.stringify(estado));
    const { registros, deshacer } = pasarElVehiculo(estado, 'Moto');
    expect(registros).toBeGreaterThanOrEqual(2);
    expect(estado.gastos.map(g => g.categoria)).toEqual(['Moto', 'Moto', 'Mercado']);
    expect(estado.gastos[0].subcategoriaId).toBe('transp-gasolina');
    expect(estado.gastos[1]).toMatchObject({ subcategoriaId: null, descripcion: 'Peajes', monto: 14_000 });
    expect(estado.presupuestos).toHaveLength(1);
    expect(estado.presupuestos[0]).toMatchObject({ categoria: 'Moto', montoMensual: 200_000 });
    expect(estado.presupuestos[0].tambien).toBeUndefined();
    expect(estado.config.hormiga.conceptos).toEqual({ 'c:Moto|lavada': 'si' });
    deshacer();
    expect(JSON.parse(JSON.stringify(estado))).toEqual(antes);
  });

  it('si Moto ya tenía su límite, se queda con el suyo', () => {
    const estado = { gastos: [gasto('1', CARRO_O_MOTO)], presupuestos: [limite('Moto', 50_000), limite(CARRO_O_MOTO, 200_000)] };
    pasarElVehiculo(estado, 'Moto');
    expect(estado.presupuestos.filter(p => p.categoria === 'Moto')).toHaveLength(1);
    expect(estado.presupuestos.find(p => p.categoria === 'Moto').montoMensual).toBe(50_000);
  });

  it('a cualquier otra categoría no pasa nada', () => {
    const estado = { gastos: [gasto('1', CARRO_O_MOTO)] };
    expect(pasarElVehiculo(estado, 'Mercado').registros).toBe(0);
    expect(estado.gastos[0].categoria).toBe(CARRO_O_MOTO);
  });
});

describe('el límite de "Carro o moto"', () => {
  it('cuenta las dos hasta que una estrena el suyo, y vuelve a contarla si se quita', () => {
    const viejo = limite(CARRO_O_MOTO, 100_000, { tambien: ['Moto', 'Carro'] });
    const gastos = [gasto('1', CARRO_O_MOTO, 10_000), gasto('2', 'Moto', 20_000), gasto('3', 'Carro', 40_000)];
    expect(calcularProgreso(viejo, gastos, 2026, 12).gastado).toBe(70_000);

    const deMoto = limite('Moto');
    expect(separarLimiteDeVehiculo([viejo, deMoto])).toBe(true);
    expect(cubreLaCategoria(viejo, 'Moto')).toBe(false);
    expect(calcularProgreso(viejo, gastos, 2026, 12).gastado).toBe(50_000);
    expect(separarLimiteDeVehiculo([viejo, deMoto])).toBe(false);

    deMoto.activo = false;
    separarLimiteDeVehiculo([viejo, deMoto]);
    expect(calcularProgreso(viejo, gastos, 2026, 12).gastado).toBe(70_000);
  });
});

describe('migración v62', () => {
  beforeEach(() => { localStorage.clear(); Object.assign(S, createInitialState()); });
  const cargar = datos => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...createInitialState(), _version: 61, ...datos }));
    loadData();
  };

  it('no mueve los gastos, y el límite viejo cuenta también Moto y Carro', () => {
    cargar({ gastos: [gasto('1', CARRO_O_MOTO)], presupuestos: [limite(CARRO_O_MOTO), limite('Mercado')] });
    expect(S._version).toBe(SCHEMA_VERSION);
    expect(S.gastos[0].categoria).toBe(CARRO_O_MOTO);
    expect(S.presupuestos[0].tambien).toEqual(['Moto', 'Carro']);
    expect(S.presupuestos[1].tambien).toBeUndefined();
  });

  it('una categoría propia "Moto" se une a la de Finko', () => {
    cargar({
      categoriasPersonalizadas: [{ id: 'c1', nombre: 'moto', icono: 'c-moto', seccion: 'gasto', fechaCreacion: '2026-01-01' }],
      gastos: [gasto('1', 'moto')],
    });
    expect(S.categoriasPersonalizadas).toEqual([]);
    expect(S.gastos[0].categoria).toBe('Moto');
  });
});
