/**
 * limites-subcategoria.test.js - LIM.2 (ADR 164): el límite de una categoría
 * puede ser uno solo o uno por cada subcategoría. Por subcategoría, el máximo
 * de la categoría es la suma y lo que se gasta sin una de esas subcategorías
 * cuenta solo en el total. Todos los datos son inventados.
 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, it, expect, beforeAll, beforeEach } from 'vitest';
import { S, createInitialState } from '../../modules/core/state.js';
import { guardar } from '../../modules/infra/crud.js';
import { dispatch } from '../../modules/ui/actions.js';
import { initPresupuesto } from '../../modules/dominio/presupuesto/index.js';
import { renderFormPresupuesto, htmlSubcategoriasLimite } from '../../modules/dominio/presupuesto/view.js';
import {
  subcategoriasDeFormulario, normalizarPresupuesto, validarPresupuesto,
  calcularProgresoSubcategorias, esLimitePorSubcategoria, calcularProgreso,
} from '../../modules/dominio/presupuesto/logic.js';

const HTML = readFileSync(resolve(process.cwd(), 'index.html'), 'utf8');

const gasto = (subcategoriaId, monto, fecha = '2026-11-10') => ({ categoria: 'Restaurantes', subcategoriaId, monto, fecha });

describe('LIM.2 - la lógica', () => {
  it('lee del formulario solo los máximos de la categoría elegida y mayores que cero', () => {
    expect(subcategoriasDeFormulario({
      categoria: 'Restaurantes',
      'limiteSub.rest-almuerzo': '300000',
      'limiteSub.rest-domicilio': '',
      'limiteSub.rest-rapida': '0',
      'limiteSub.transp-taxi': '50000',
    })).toEqual({ 'rest-almuerzo': 300_000 });
  });

  it('por subcategoría, el monto del tope es la suma; toda la categoría deja subcategorias en null', () => {
    expect(normalizarPresupuesto({
      categoria: 'Restaurantes', modoLimite: 'subcategorias',
      'limiteSub.rest-almuerzo': '300000', 'limiteSub.rest-domicilio': '80000', montoMensual: '999',
    })).toEqual({ categoria: 'Restaurantes', montoMensual: 380_000, subcategorias: { 'rest-almuerzo': 300_000, 'rest-domicilio': 80_000 }, activo: true });
    expect(normalizarPresupuesto({ categoria: 'Restaurantes', modoLimite: 'categoria', montoMensual: '400000' }))
      .toEqual({ categoria: 'Restaurantes', montoMensual: 400_000, subcategorias: null, activo: true });
  });

  it('por subcategoría pide al menos un máximo, y no el monto único', () => {
    expect(validarPresupuesto({ categoria: 'Restaurantes', modoLimite: 'subcategorias' }))
      .toEqual(['Escribe el máximo de al menos una subcategoría. Por ejemplo: 200.000']);
    expect(validarPresupuesto({ categoria: 'Restaurantes', modoLimite: 'subcategorias', 'limiteSub.rest-almuerzo': '300000' })).toEqual([]);
    expect(validarPresupuesto({ categoria: 'Restaurantes', modoLimite: 'categoria', montoMensual: '' }))
      .toEqual(['Escribe cuánto quieres gastar al mes. Por ejemplo: 600.000']);
  });

  it('cada subcategoría con máximo lleva su progreso; lo demás cuenta solo en el total', () => {
    const p = { categoria: 'Restaurantes', montoMensual: 380_000, subcategorias: { 'rest-almuerzo': 300_000, 'rest-domicilio': 80_000 } };
    const gastos = [
      gasto('rest-almuerzo', 240_000), gasto('rest-domicilio', 90_000), gasto('rest-rapida', 20_000), gasto(null, 10_000),
      gasto('rest-almuerzo', 50_000, '2026-10-30'),
    ];
    expect(esLimitePorSubcategoria(p)).toBe(true);
    const { subs, sinLimite } = calcularProgresoSubcategorias(p, gastos, 2026, 11);
    expect(subs.map(s => [s.id, s.nombre, s.gastado, s.asignado, s.porcentaje, s.estado])).toEqual([
      ['rest-almuerzo', 'Almuerzo de trabajo', 240_000, 300_000, 80, 'alerta'],
      ['rest-domicilio', 'Domicilio', 90_000, 80_000, 113, 'excedido'],
    ]);
    expect(sinLimite).toBe(30_000);
    // El total de la categoría no cambia: 360.000 de 380.000.
    expect(calcularProgreso(p, gastos, 2026, 11)).toMatchObject({ gastado: 360_000, asignado: 380_000 });
  });

  it('un tope de toda la categoría no tiene subcategorías', () => {
    expect(esLimitePorSubcategoria({ categoria: 'Mercado', montoMensual: 500_000 })).toBe(false);
    expect(calcularProgresoSubcategorias({ categoria: 'Mercado', montoMensual: 500_000 }, [], 2026, 11)).toEqual({ subs: [], sinLimite: 0 });
    expect(htmlSubcategoriasLimite({ categoria: 'Mercado', montoMensual: 500_000 }, [], 2026, 11)).toBe('');
  });
});

describe('LIM.2 - el formulario y la lista', () => {
  beforeAll(() => {
    const cuerpo = HTML.match(/<body[^>]*>([\s\S]*)<\/body>/i)[1].replace(/<script[\s\S]*?<\/script>/gi, '');
    const tmp = document.createElement('div');
    tmp.innerHTML = cuerpo;
    document.body.innerHTML = `<div class="app-shell"></div><div id="panel-presupuesto"></div>${tmp.querySelector('#modal-presupuesto').outerHTML}`;
    initPresupuesto();
  });

  beforeEach(() => {
    Object.assign(S, createInitialState());
  });

  const accion = (nombre, data = {}) => {
    const el = document.createElement('button');
    el.dataset.action = nombre;
    Object.assign(el.dataset, data);
    dispatch(el, new Event('click', { cancelable: true }));
  };
  const elegir = (form, name, valor) => {
    const radio = form.querySelector(`input[name="${name}"][value="${valor}"]`);
    radio.checked = true;
    radio.dispatchEvent(new Event('change', { bubbles: true }));
  };

  it('sin categoría, ni el modo ni los montos por subcategoría se ven', () => {
    const div = document.createElement('div');
    div.innerHTML = renderFormPresupuesto();
    expect(div.querySelector('[data-limite-modo]').hidden).toBe(true);
    expect(div.querySelector('[data-limite-subs-bloque]').hidden).toBe(true);
    for (const g of div.querySelectorAll('[data-limite-subs]')) expect(g.disabled).toBe(true);
  });

  it('crear por subcategoría: el modo aparece con la categoría, suma el total y guarda cada máximo', () => {
    accion('nuevo-presupuesto');
    const form = document.getElementById('form-presupuesto');
    elegir(form, 'categoria', 'Restaurantes');
    expect(form.querySelector('[data-limite-modo]').hidden).toBe(false);
    expect(form.querySelector('[data-limite-subs-bloque]').hidden).toBe(true);
    elegir(form, 'modoLimite', 'subcategorias');
    expect(form.querySelector('[data-limite-monto]').hidden).toBe(true);
    expect(form.querySelector('[data-limite-subs="Restaurantes"]').disabled).toBe(false);
    expect(form.querySelector('[data-limite-subs="Bus, taxi y apps"]').disabled).toBe(true);
    const campo = (id) => form.querySelector(`[name="limiteSub.${id}"]`);
    campo('rest-almuerzo').value = '300000';
    campo('rest-almuerzo').dispatchEvent(new Event('input', { bubbles: true }));
    campo('rest-domicilio').value = '80000';
    campo('rest-domicilio').dispatchEvent(new Event('input', { bubbles: true }));
    expect(form.querySelector('[data-limite-total]').textContent).toBe('$380.000');
    form.dispatchEvent(new Event('submit', { cancelable: true }));
    expect(S.presupuestos).toHaveLength(1);
    expect(S.presupuestos[0]).toMatchObject({ categoria: 'Restaurantes', montoMensual: 380_000, subcategorias: { 'rest-almuerzo': 300_000, 'rest-domicilio': 80_000 } });
  });

  it('una categoría sin subcategorías no ofrece el modo', () => {
    guardar('categoriasPersonalizadas', { nombre: 'Gimnasio', icono: 'c-pesa', seccion: 'gasto' });
    accion('nuevo-presupuesto');
    const form = document.getElementById('form-presupuesto');
    elegir(form, 'categoria', 'Gimnasio');
    expect(form.querySelector('[data-limite-modo]').hidden).toBe(true);
    expect(form.querySelector('[data-limite-monto]').hidden).toBe(false);
  });

  it('editar trae los máximos y volver a toda la categoría los limpia', () => {
    guardar('presupuestos', { id: 'p1', categoria: 'Restaurantes', montoMensual: 380_000, subcategorias: { 'rest-almuerzo': 300_000, 'rest-domicilio': 80_000 }, activo: true });
    accion('editar-presupuesto', { id: 'p1' });
    const form = document.getElementById('form-presupuesto');
    expect(form.querySelector('input[name="modoLimite"][value="subcategorias"]').checked).toBe(true);
    expect(form.querySelector('[name="limiteSub.rest-almuerzo"]').value).toBe('300.000');
    expect(form.querySelector('[data-limite-total]').textContent).toBe('$380.000');
    elegir(form, 'modoLimite', 'categoria');
    form.querySelector('[name="montoMensual"]').value = '400000';
    form.dispatchEvent(new Event('submit', { cancelable: true }));
    expect(S.presupuestos[0]).toMatchObject({ montoMensual: 400_000, subcategorias: null });
  });

  it('la lista pinta cada subcategoría bajo su tope y lo que va sin límite propio', () => {
    const p = { id: 'p1', categoria: 'Restaurantes', montoMensual: 380_000, subcategorias: { 'rest-almuerzo': 300_000, 'rest-domicilio': 80_000 } };
    const div = document.createElement('div');
    div.innerHTML = htmlSubcategoriasLimite(p, [gasto('rest-almuerzo', 240_000), gasto(null, 10_000)], 2026, 11);
    const filas = [...div.querySelectorAll('.limite-sub-fila')];
    expect(filas.map(f => f.querySelector('.limite-sub-fila__nombre').textContent)).toEqual(['Almuerzo de trabajo', 'Domicilio']);
    expect(filas[0].querySelector('.limite-sub-fila__cifra').textContent).toBe('$240.000 de $300.000');
    expect(div.querySelector('.limite-subs-lista__resto').textContent).toBe('Sin límite propio: $10.000, cuenta en el total.');
  });
});

describe('Solo una parte (GAS.8g, ADR 182 D7)', () => {
  const gasto = (id, subcategoriaId, monto) => ({ id, categoria: 'Restaurantes', subcategoriaId, monto, fecha: '2026-03-04' });
  const gastos = [gasto('1', 'rest-domicilio', 45_000), gasto('2', 'rest-almuerzo', 62_000), gasto('3', null, 9_000)];

  it('normalizarPresupuesto marca soloParte solo con subcategorías y el campo del formulario', async () => {
    const { normalizarPresupuesto } = await import('../../modules/dominio/presupuesto/logic.js');
    expect(normalizarPresupuesto({ categoria: 'Restaurantes', modoLimite: 'subcategorias', soloParte: '1', 'limiteSub.rest-domicilio': '60000' }))
      .toMatchObject({ montoMensual: 60_000, subcategorias: { 'rest-domicilio': 60_000 }, soloParte: true });
    expect(normalizarPresupuesto({ categoria: 'Restaurantes', modoLimite: 'categoria', soloParte: '1', montoMensual: '1' }))
      .not.toHaveProperty('soloParte');
  });

  it('el límite de una parte solo cuenta lo de esa parte; el del ADR 164 cuenta todo', async () => {
    const { calcularProgreso, calcularProgresoSubcategorias, esLimiteDeUnaParte } = await import('../../modules/dominio/presupuesto/logic.js');
    const parte = { categoria: 'Restaurantes', montoMensual: 60_000, subcategorias: { 'rest-domicilio': 60_000 }, soloParte: true, activo: true };
    expect(esLimiteDeUnaParte(parte)).toBe(true);
    expect(calcularProgreso(parte, gastos, 2026, 3)).toMatchObject({ gastado: 45_000, estado: 'alerta' });
    expect(calcularProgresoSubcategorias(parte, gastos, 2026, 3).sinLimite).toBe(0);
    const todo = { ...parte, soloParte: undefined };
    expect(esLimiteDeUnaParte(todo)).toBe(false);
    expect(calcularProgreso(todo, gastos, 2026, 3).gastado).toBe(116_000);
  });

  it('gastoPorSubcategoria suma y cuenta lo del mes por parte', async () => {
    const { gastoPorSubcategoria } = await import('../../modules/dominio/presupuesto/logic.js');
    expect(gastoPorSubcategoria(gastos, 'Restaurantes', 2026, 3)).toEqual({
      'rest-domicilio': { gastado: 45_000, cantidad: 1 },
      'rest-almuerzo': { gastado: 62_000, cantidad: 1 },
    });
  });

  it('GAS.20d (ADR 209 D10): paso 1, la tira y las categorías con lo que llevas; las que ya tienen límite, apagadas', async () => {
    const { S } = await import('../../modules/core/state.js');
    const { renderFormLimiteTelefono } = await import('../../modules/dominio/presupuesto/view.js');
    const antes = S.presupuestos;
    S.presupuestos = [{ id: 'p1', categoria: 'Mercado', montoMensual: 400_000, activo: true }];
    try {
      const div = document.createElement('div');
      div.innerHTML = renderFormLimiteTelefono({ categoria: '' });
      const form = div.querySelector('form');
      expect(form.classList.contains('form-papel')).toBe(true);
      expect(form.classList.contains('form-papel--tira')).toBe(true);
      expect(form.dataset.papelColor).toBe('girasol');
      expect(div.querySelector('.papel-tira__s').textContent).toBe('Falta la categoría y el máximo');
      expect(div.querySelector('#limite-pregunta').textContent).toBe('¿A qué le pones límite?');
      // Sin áreas: todas en una rejilla, la teja que no cabe toma la fila.
      expect(div.querySelectorAll('.limite-cats__t')).toHaveLength(0);
      expect(div.querySelector('.limite-cats__rejilla').dataset.tejasAncha).toBe('.limite-cat');
      const mercado = div.querySelector('[data-categoria="Mercado"]');
      expect(mercado.disabled).toBe(true);
      expect(mercado.querySelector('.limite-cat__s').textContent).toBe('Ya tiene límite');
      expect(div.querySelector('[data-categoria="Familia"] .limite-cat__s').textContent).toMatch(/^(Sin gastos|Llevas \$)/);
    } finally {
      S.presupuestos = antes;
    }
  });

  it('GAS.20d (ADR 209 D10): el máximo, lo que abarca y el papel completo', async () => {
    const { renderFormLimiteTelefono, htmlMedidorLimite, montosSugeridosLimite } = await import('../../modules/dominio/presupuesto/view.js');
    const div = document.createElement('div');
    div.innerHTML = renderFormLimiteTelefono({ categoria: 'Restaurantes', paso: 2, monto: 150_000 });
    const papel = div.querySelector('[data-papel-hoja]');
    expect(papel.querySelector('.factura__tipo').textContent).toBe('Límite');
    expect(papel.querySelector('.papel__l--n').textContent).toBe('Restaurantes');
    expect(papel.querySelector('[data-paso="alcance"]').textContent).toBe('Toda la categoría');
    expect(papel.querySelector('#limite-papel-monto').classList.contains('papel__l--on')).toBe(true);
    expect(papel.querySelector('#limite-papel-monto .papel__monto').textContent).toBe('$150.000');
    expect(div.querySelector('#limite-pregunta').textContent).toBe('¿Cuánto es lo máximo al mes?');
    expect(div.querySelector('#presupuesto-monto').name).toBe('montoMensual');
    expect(div.querySelector('.limite-monto__teclado .kp [data-tecla="000"]')).not.toBeNull();
    expect(div.querySelector('[data-action="limite-paso"][data-paso="listo"]').textContent.trim()).toBe('Listo');
    expect(div.querySelector('button[type="submit"]')).toBeNull();

    // Tocar lo que abarca pregunta "¿Todo o solo una parte?".
    div.innerHTML = renderFormLimiteTelefono({ categoria: 'Restaurantes', modo: 'parte', sub: 'rest-domicilio', paso: 'alcance', monto: 50_000 });
    expect(div.querySelector('#limite-pregunta').textContent).toBe('¿Todo Restaurantes o solo una parte?');
    expect([...div.querySelectorAll('.limite-pasos__modo')].map(b => [b.textContent.trim(), b.getAttribute('aria-checked')]))
      .toEqual([['Toda la categoría', 'false'], ['Solo una parte', 'true']]);
    expect([...div.querySelectorAll('.limite-pasos__parte')].map(b => b.getAttribute('aria-checked')))
      .toEqual(['false', 'false', 'false', 'true']);
    expect(div.querySelector('.limite-pasos__nota').textContent).toContain('Los domicilios suelen crecer');
    expect(div.querySelector('.papel [data-paso="alcance"]').classList.contains('papel__l--on')).toBe(true);
    expect(div.querySelector('input[name="limiteSub.rest-domicilio"]').value).toBe('50000');
    expect(div.querySelector('input[name="soloParte"]').value).toBe('1');
    expect(div.querySelector('input[name="modoLimite"]').value).toBe('subcategorias');

    // El papel completo y "Guardar límite".
    div.innerHTML = renderFormLimiteTelefono({ categoria: 'Restaurantes', modo: 'parte', sub: 'rest-domicilio', paso: 'listo', monto: 50_000 });
    expect(div.querySelector('.papel [data-paso="alcance"]').textContent).toBe('Domicilio');
    expect(div.querySelector('button[type="submit"]').textContent.trim()).toBe('Guardar límite');
    expect(div.querySelectorAll('.papel__l--on')).toHaveLength(0);

    // El medidor: lo que llevas y lo que queda, o cuánto te pasas.
    const txt = (h) => h.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
    expect(txt(htmlMedidorLimite(22_000, 150_000))).toBe('Llevas $22.000 Quedan $128.000');
    expect(txt(htmlMedidorLimite(180_000, 150_000))).toBe('Llevas $180.000 Te pasas por $30.000');
    expect(htmlMedidorLimite(22_000, 0)).not.toContain('Quedan');

    expect(montosSugeridosLimite(30_000)).toEqual([20_000, 30_000, 40_000]);
    expect(montosSugeridosLimite(450_000)).toEqual([350_000, 450_000, 550_000]);
    expect(montosSugeridosLimite(0)).toEqual([]);
  });
});
