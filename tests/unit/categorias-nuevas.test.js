/**
 * categorias-nuevas.test.js - las categorías que Finko reconoce solo (CAT.5,
 * ADR 259).
 *
 * Cubre:
 * - Día a día: Tecnología y las subcategorías nuevas, con su carácter
 *   (necesidad o deseo) y lo que se dice para que Finko las elija.
 * - Gastos fijos: Transporte escolar, Parqueadero, Ayuda a la familia y
 *   Donaciones (esta, no esencial), dichas y en su familia.
 * - Deudas: Negocio y "Jefe o empresa"; la natillera sale de deudas y va a
 *   Metas como ahorro.
 * - Migración v61: una categoría propia con el nombre de una nueva se une a
 *   la de Finko.
 */

import { describe, it, expect, beforeEach } from 'vitest';
import { S, createInitialState } from '../../modules/core/state.js';
import { loadData, STORAGE_KEY, SCHEMA_VERSION } from '../../modules/core/storage.js';
import {
  CATEGORIAS_GASTO_USUARIO, CATEGORIAS_AGENDA, CATEGORIAS_AGENDA_NO_ESENCIALES, GRUPOS_CATEGORIA_AGENDA,
  CATEGORIAS_DEUDA, CATEGORIAS_DEUDA_PERSONAL, CATEGORIAS_DEUDA_PERSONAL_USUARIO, CATEGORIAS_META_USUARIO,
  CATEGORIA_AGENDA_ICONO, CATEGORIA_DEUDA_ICONO, CATEGORIA_DEUDA_PERSONAL_ICONO, CATEGORIA_META_ICONO, DATO_PAGO_FIJO,
} from '../../modules/core/constants.js';
import { caracterDeGasto } from '../../modules/infra/hormiga.js';
import { interpretarDictado, detalleDelDictado } from '../../modules/dominio/documentos/dictado.js';
import { apartadoDelDictado, fijoDicho } from '../../modules/dominio/documentos/apartado.js';
import { renderFormDeuda } from '../../modules/dominio/compromisos/view.js';

const HOY = '2026-12-21';
const dicho = (texto) => {
  const i = interpretarDictado({ texto, hoy: HOY });
  const frase = texto.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  return { categoria: i.categoria, ...detalleDelDictado(frase, i.categoria) };
};
const analizar = (texto) => apartadoDelDictado({ texto, interp: interpretarDictado({ texto, hoy: HOY }), hoy: HOY });

describe('Día a día (ADR 259 D1, D2 y D6)', () => {
  it('Tecnología se ofrece y lo del celular deja de caer en Otros', () => {
    expect(CATEGORIAS_GASTO_USUARIO).toContain('Tecnología');
    expect(dicho('hice una recarga de 20 mil')).toEqual({ categoria: 'Tecnología', subcategoriaId: 'tec-recargas', caracter: 'necesidad' });
    expect(dicho('compré un cargador de 35 mil')).toMatchObject({ categoria: 'Tecnología', subcategoriaId: 'tec-accesorios' });
    expect(caracterDeGasto({ categoria: 'Tecnología', subcategoriaId: 'tec-apps' })).toBe('gusto');
    expect(caracterDeGasto({ categoria: 'Tecnología', subcategoriaId: 'tec-equipos' })).toBe('depende');
  });

  it('el cigarrillo es un antojo: deseo, y hormiga si se repite', () => {
    expect(dicho('compré cigarrillos por 8 mil')).toEqual({ categoria: 'Antojos', subcategoriaId: 'mecato-cigarrillo', caracter: 'gusto' });
  });

  it('lo del bebé, el uniforme, el SOAT y la pipeta son necesidad', () => {
    expect(dicho('pañales 60 mil')).toEqual({ categoria: 'Familia', subcategoriaId: 'familia-bebe', caracter: 'necesidad' });
    expect(dicho('pagué el uniforme del colegio 90 mil')).toMatchObject({ categoria: 'Educación', subcategoriaId: 'edu-uniformes', caracter: 'necesidad' });
    expect(dicho('pagué el soat 400 mil')).toMatchObject({ categoria: 'Carro o moto', subcategoriaId: 'carro-soat', caracter: 'necesidad' });
    expect(dicho('compré la pipeta 95 mil')).toMatchObject({ categoria: 'Hogar', subcategoriaId: 'hogar-gas', caracter: 'necesidad' });
  });
});

describe('Gastos fijos (ADR 259 D3)', () => {
  it('las cuatro nuevas se ofrecen en su familia, con ícono y dato para pagar', () => {
    const nuevas = ['Transporte escolar', 'Parqueadero', 'Ayuda a la familia', 'Donaciones'];
    for (const c of nuevas) {
      expect(CATEGORIAS_AGENDA).toContain(c);
      expect(GRUPOS_CATEGORIA_AGENDA.filter(g => g.categorias.includes(c))).toHaveLength(1);
      expect(CATEGORIA_AGENDA_ICONO[c]).toBeTruthy();
      expect(DATO_PAGO_FIJO[c].rotulo).toBe('A quién le pagas');
    }
  });

  it('Donaciones no es esencial; la ruta, el parqueadero y la ayuda a la familia sí', () => {
    expect(CATEGORIAS_AGENDA_NO_ESENCIALES).toContain('Donaciones');
    for (const c of ['Transporte escolar', 'Parqueadero', 'Ayuda a la familia']) expect(CATEGORIAS_AGENDA_NO_ESENCIALES).not.toContain(c);
  });

  it('Finko las reconoce por lo dicho', () => {
    expect(fijoDicho('pago la ruta del colegio')).toEqual({ categoria: 'Transporte escolar', nombre: 'Transporte escolar' });
    expect(fijoDicho('el parqueadero del edificio')).toMatchObject({ categoria: 'Parqueadero' });
    expect(fijoDicho('le mando a mi mama cada mes')).toMatchObject({ categoria: 'Ayuda a la familia' });
    expect(fijoDicho('el diezmo')).toEqual({ categoria: 'Donaciones', nombre: 'Diezmo' });
    expect(fijoDicho('el plan exequial')).toMatchObject({ categoria: 'Seguros' });
    expect(analizar('pago 180 mil de la ruta escolar cada mes').fijo).toMatchObject({ categoria: 'Transporte escolar', monto: 180_000 });
  });
});

describe('Deudas y natillera (ADR 259 D4 y D5)', () => {
  it('Negocio y Jefe o empresa se ofrecen, con su ícono', () => {
    expect(CATEGORIAS_DEUDA).toContain('Negocio');
    expect(CATEGORIA_DEUDA_ICONO.Negocio).toBeTruthy();
    expect(CATEGORIAS_DEUDA_PERSONAL_USUARIO).toContain('Jefe o empresa');
    expect(CATEGORIA_DEUDA_PERSONAL_ICONO['Jefe o empresa']).toBeTruthy();
    expect(analizar('me prestó mi jefe 300 mil, un adelanto de sueldo').deuda).toMatchObject({ tipo: 'deuda-personal', categoria: 'Jefe o empresa' });
    expect(analizar('saqué un microcrédito para el negocio de 2 millones a 12 cuotas').deuda).toMatchObject({ tipo: 'deuda-entidad', categoria: 'Negocio' });
  });

  it('la natillera ya no se ofrece en deudas, pero la deuda que ya la tiene la conserva', () => {
    expect(CATEGORIAS_DEUDA_PERSONAL_USUARIO).not.toContain('Natillera');
    expect(CATEGORIAS_DEUDA_PERSONAL).toContain('Natillera');
    expect(renderFormDeuda('deuda-personal')).not.toContain('natillera');
    const vieja = { id: 'd1', tipo: 'deuda-personal', descripcion: 'Natillera', categoria: 'Natillera', saldoTotal: 100_000, activo: true };
    expect(renderFormDeuda('deuda-personal', vieja)).toMatch(/value="Natillera"[^>]*checked/);
  });

  it('la natillera es una meta de ahorro', () => {
    expect(CATEGORIAS_META_USUARIO).toContain('Natillera');
    expect(CATEGORIA_META_ICONO.Natillera).toBeTruthy();
  });
});

describe('Migración v60 → v61 (ADR 259 D7)', () => {
  beforeEach(() => localStorage.clear());
  const cargar = (extra) => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...createInitialState(), _version: 60, ...extra }));
    loadData();
  };

  it('la propia que se llama como una nueva de su sección se une a la de Finko', () => {
    cargar({
      categoriasPersonalizadas: [
        { id: 'p1', nombre: 'tecnologia', icono: 'c-computador', seccion: 'gasto' },
        { id: 'p2', nombre: 'Parqueadero', icono: 'c-carro', seccion: 'fijo' },
        { id: 'p3', nombre: 'Lavadero', icono: 'c-carro', seccion: 'fijo' },
      ],
      gastos: [{ id: 'g1', monto: 20_000, categoria: 'tecnologia', fecha: '2026-12-01' }],
      presupuestos: [{ id: 'l1', categoria: 'tecnologia', montoMensual: 50_000, activo: true }],
      compromisos: [{ id: 'f1', tipo: 'fijo', descripcion: 'Parqueadero', categoria: 'Parqueadero', monto: 120_000, activo: true }],
    });
    expect(S.categoriasPersonalizadas.map(c => c.nombre)).toEqual(['Lavadero']);
    expect(S.gastos[0].categoria).toBe('Tecnología');
    expect(S.presupuestos[0].categoria).toBe('Tecnología');
    expect(S.compromisos[0]).toMatchObject({ categoria: 'Parqueadero', descripcion: 'Parqueadero' });
    expect(S._version).toBe(SCHEMA_VERSION);
  });
});
