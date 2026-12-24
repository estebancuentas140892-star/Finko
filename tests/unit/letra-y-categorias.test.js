/**
 * letra-y-categorias.test.js - Etapa 3 de la nueva etapa de mejoras (MEJ.3,
 * ADR 229).
 *
 * MEJ.3a (D1): el tamaño de la letra salió de Ajustes (ADR 265). Queda
 * probar que nadie se queda con el tamaño que había guardado.
 */

import { describe, it, expect, beforeEach } from 'vitest';
import { LETRA_KEY, initLetra } from '../../modules/ui/letra.js';
import { renderPanelConfig } from '../../modules/dominio/config/view.js';

describe('MEJ.3a retirado (ADR 265) - la letra es la del teléfono', () => {
  beforeEach(() => {
    document.documentElement.style.removeProperty('font-size');
    document.body.innerHTML = '<div id="panel-config"></div>';
  });

  it('al arrancar borra el tamaño guardado y no toca la raíz', () => {
    localStorage.setItem(LETRA_KEY, 'muy-grande');
    initLetra();
    expect(localStorage.getItem(LETRA_KEY)).toBeNull();
    expect(document.documentElement.style.fontSize).toBe('');
  });

  it('Ajustes ya no ofrece tamaños ni la muestra con "Tu dinero disponible hoy"', () => {
    renderPanelConfig();
    expect(document.querySelector('#panel-config input[name="letra"]')).toBeNull();
    expect(document.querySelector('#config-letra-title')).toBeNull();
    expect(document.getElementById('panel-config').textContent).not.toContain('Tu dinero disponible hoy');
  });
});

// ── MEJ.3b y 3c: tus categorías (ADR 229 D3 a D5) ──────────────────

import { S } from '../../modules/core/state.js';
import {
  validarCategoriaPersonalizada, usosDeCategoria, textoUsos, destinosDeCategoria, pasarRegistros, propiasParaElegir,
} from '../../modules/infra/categorias-propias.js';
import { validarCategoriaPersonalizada as desdeGastos } from '../../modules/dominio/gastos/logic.js';
import { htmlCategorias, htmlFichaCategoria, htmlBorrarCategoria, htmlNuevaCategoria, estadoCategorias } from '../../modules/dominio/config/categorias-view.js';
import { renderFormGastoFijo } from '../../modules/dominio/compromisos/views/formularios.js';
import { renderFormGasto } from '../../modules/dominio/gastos/view.js';
import { CATEGORIAS_AGENDA, CATEGORIAS_GASTO_USUARIO } from '../../modules/core/constants.js';

const gim = { id: 'cp1', nombre: 'Pilates', icono: 'c-pesa', seccion: 'gasto', fechaCreacion: '2026-01-01T00:00:00.000Z' };
const finca = { id: 'cp2', nombre: 'Finca', icono: 'c-edificio', seccion: 'fijo', fechaCreacion: '2026-01-01T00:00:00.000Z' };

const estadoCats = () => ({
  gastos: [
    { id: 'g1', categoria: 'Pilates', monto: 90_000 },
    { id: 'g2', categoria: 'Pilates', monto: 90_000 },
    { id: 'g3', categoria: 'Mercado', monto: 50_000 },
  ],
  compromisos: [
    { id: 'f1', tipo: 'fijo', categoria: 'Pilates' },
    { id: 'd1', tipo: 'deuda-entidad', categoria: 'Pilates' },
  ],
  presupuestos: [{ id: 'p1', categoria: 'Pilates', montoMensual: 100_000 }],
});

describe('MEJ.3b - las reglas de una categoría propia', () => {
  it('el validador vive en infra y Gastos lo sigue exportando', () => {
    expect(desdeGastos).toBe(validarCategoriaPersonalizada);
  });

  it('al renombrar no choca consigo misma, pero sí con otra o con una de Finko', () => {
    const propias = [gim, finca];
    expect(validarCategoriaPersonalizada({ nombre: 'pilates', icono: 'c-pesa' }, propias, { exceptoId: 'cp1' })).toEqual([]);
    expect(validarCategoriaPersonalizada({ nombre: 'Finca', icono: 'c-pesa' }, propias, { exceptoId: 'cp1' })).toContain('Ya tienes una categoría con ese nombre: usa otro.');
    expect(validarCategoriaPersonalizada({ nombre: 'Mercado', icono: 'c-pesa' }, propias, { exceptoId: 'cp1' })).toHaveLength(1);
  });

  it('cuenta gastos y gastos fijos, no deudas, y lo dice en palabras', () => {
    const usos = usosDeCategoria('Pilates', estadoCats());
    expect(usos).toEqual({ gastos: 2, fijos: 1, limites: 1, total: 3 });
    expect(textoUsos(usos)).toBe('2 gastos y 1 gasto fijo');
    expect(textoUsos({ gastos: 1, fijos: 0 })).toBe('1 gasto');
    expect(textoUsos({ gastos: 0, fijos: 0 })).toBe('Sin registros');
  });

  it('cambiar el nombre pasa cada gasto, fijo y límite, y no toca las deudas', () => {
    const e = estadoCats();
    expect(pasarRegistros(e, 'Pilates', 'Deporte')).toEqual({ registros: 3, limiteQuitado: false });
    expect(e.gastos.map(g => g.categoria)).toEqual(['Deporte', 'Deporte', 'Mercado']);
    expect(e.compromisos.map(c => c.categoria)).toEqual(['Deporte', 'Pilates']);
    expect(e.presupuestos[0].categoria).toBe('Deporte');
  });

  it('si la categoría elegida ya tiene límite, se queda el suyo (D5)', () => {
    const e = estadoCats();
    e.presupuestos.push({ id: 'p2', categoria: 'Mercado', montoMensual: 400_000 });
    expect(pasarRegistros(e, 'Pilates', 'Mercado').limiteQuitado).toBe(true);
    expect(e.presupuestos).toEqual([{ id: 'p2', categoria: 'Mercado', montoMensual: 400_000 }]);
  });

  it('los destinos son de su misma sección y sin archivadas', () => {
    const otra = { id: 'cp3', nombre: 'Yoga', icono: 'c-pesa', seccion: 'gasto' };
    const vieja = { id: 'cp4', nombre: 'Piscina', icono: 'c-pesa', seccion: 'gasto', archivada: true };
    const destinos = destinosDeCategoria(gim, [gim, finca, otra, vieja]);
    expect(destinos).toEqual([...CATEGORIAS_GASTO_USUARIO, 'Yoga']);
    expect(destinosDeCategoria(finca, [gim, finca])).toEqual([...CATEGORIAS_AGENDA]);
  });

  it('los formularios no ofrecen la archivada, salvo la que el registro ya tiene (D4)', () => {
    const vieja = { ...gim, archivada: true };
    expect(propiasParaElegir([vieja, finca]).map(c => c.nombre)).toEqual(['Finca']);
    expect(propiasParaElegir([vieja, finca], 'Pilates').map(c => c.nombre)).toEqual(['Pilates', 'Finca']);
  });
});

describe('MEJ.3b y 3c - las pantallas de Ajustes', () => {
  beforeEach(() => {
    Object.assign(S, estadoCats());
    S.categoriasPersonalizadas = [{ ...finca }, { ...gim }];
  });

  it('la lista: cada propia con su sección y sus registros, las de Finko protegidas', () => {
    document.body.innerHTML = htmlCategorias();
    const filas = [...document.querySelectorAll('.cats-propias__fila')];
    expect(filas.map(b => b.querySelector('.cats-propias__nombre').textContent)).toEqual(['Finca', 'Pilates']);
    expect(filas[1].querySelector('.cats-propias__sub').textContent).toBe('Gastos · 2 gastos y 1 gasto fijo');
    expect(filas[0].querySelector('.cats-propias__sub').textContent).toBe('Gastos fijos · Sin registros');
    expect(filas[1].dataset.action).toBe('categoria-propia-abrir');
    expect(document.querySelector('.form-hint').textContent).toContain('están protegidas');
    expect(estadoCategorias()).toBe('2 tuyas');
  });

  it('sin propias, la invitación a crear una', () => {
    S.categoriasPersonalizadas = [];
    document.body.innerHTML = htmlCategorias();
    expect(document.querySelector('.cats-propias__vacio')?.textContent).toContain('Todavía no has creado categorías');
    expect(estadoCategorias()).toBe('Solo las de Finko');
  });

  it('una archivada va al final y lo dice', () => {
    S.categoriasPersonalizadas = [{ ...gim, archivada: true }, { ...finca }];
    document.body.innerHTML = htmlCategorias();
    const filas = [...document.querySelectorAll('.cats-propias__fila')];
    expect(filas[1].classList.contains('cats-propias__fila--archivada')).toBe(true);
    expect(filas[1].querySelector('.cats-propias__sub').textContent).toMatch(/^Archivada · /);
  });

  it('la ficha: nombre, ícono elegido, aviso del renombre, archivar y borrar', () => {
    document.body.innerHTML = htmlFichaCategoria(gim);
    expect(document.querySelector('#cat-propia-nombre').value).toBe('Pilates');
    expect(document.querySelector('.icono-picker__btn[data-icon="c-pesa"]').getAttribute('aria-pressed')).toBe('true');
    expect(document.querySelector('.cats-ficha .form-hint').textContent).toContain('2 gastos y 1 gasto fijo pasan al nombre nuevo');
    expect(document.querySelector('[data-action="categoria-propia-archivar"]')).not.toBeNull();
    expect(document.querySelector('[data-action="categoria-propia-borrar"]')).not.toBeNull();
    document.body.innerHTML = htmlFichaCategoria({ ...gim, archivada: true });
    expect(document.querySelector('[data-action="categoria-propia-reactivar"]')).not.toBeNull();
  });

  it('la nueva pregunta dónde se usa, con Gastos elegido', () => {
    document.body.innerHTML = htmlNuevaCategoria();
    expect([...document.querySelectorAll('input[name="seccion"]')].map(r => r.value)).toEqual(['gasto', 'fijo']);
    expect(document.querySelector('input[name="seccion"][checked]').value).toBe('gasto');
  });

  it('borrar con registros: elegir a dónde pasarlos, el límite y archivar como salida', () => {
    document.body.innerHTML = htmlBorrarCategoria(gim);
    expect(document.querySelector('.cats-ficha__sub').textContent).toContain('2 gastos y 1 gasto fijo');
    const destinos = [...document.querySelectorAll('#cat-borrar-destino option')].map(o => o.value);
    expect(destinos).not.toContain('Pilates');
    expect(destinos).toContain('Mercado');
    expect(document.querySelector('[data-cat-limite]').textContent).toContain('$100.000');
    expect(document.querySelector('.cats-ficha__pie [data-action="categoria-propia-archivar"]')).not.toBeNull();
  });

  it('el fijo no ofrece la archivada, salvo al editar uno que la tiene (D4)', () => {
    S.categoriasPersonalizadas = [{ ...finca, archivada: true }];
    const valores = (html) => { document.body.innerHTML = html; return [...document.querySelectorAll('input[name="categoria"]')].map(r => r.value); };
    expect(valores(renderFormGastoFijo())).not.toContain('Finca');
    expect(valores(renderFormGastoFijo({ categoriaActual: 'Finca' }))).toContain('Finca');
  });

  it('el gasto marca la archivada para que el CSS la esconda si no está elegida (D4)', () => {
    S.categoriasPersonalizadas = [{ ...gim, archivada: true }];
    S.cuentas = [{ id: 'c1', nombre: 'Nequi', banco: 'Nequi', tipo: 'Nequi', saldo: 500_000, activa: true }];
    document.body.innerHTML = renderFormGasto();
    const chip = document.querySelector('input[name="categoria"][value="Pilates"]')?.closest('label');
    expect(chip?.hasAttribute('data-archivada')).toBe(true);
  });
});
