/**
 * primera-cuenta-e-ingresos.test.js - Etapa 2 de la nueva etapa de mejoras
 * (MEJ.2, ADR 227).
 *
 * MEJ.2a (D1): la hoja "Agregar" de Mis cuentas suma "Dinero que entra",
 * con el ingreso de hoy y el que se repite. Sin cuentas no aparece: un
 * ingreso necesita una cuenta donde entrar.
 * MEJ.2b (D3): el paso opcional de la primera cuenta en el onboarding y la
 * cuenta de nómina en "Agregar".
 * MEJ.2c (D4, D5): los tipos de ingreso en tres grupos y el ingreso de una
 * vez que parece un fijo que aún no llegó.
 */

import { describe, it, expect, beforeEach } from 'vitest';
import { S } from '../../modules/core/state.js';
import { htmlAgregarCuenta } from '../../modules/dominio/tesoreria/view.js';
import { htmlPasoPrimeraCuenta } from '../../modules/ui/onboarding.js';
import { renderFormIngreso, renderFormIngresoPuntual } from '../../modules/dominio/tesoreria/view.js';
import { ingresoFijoParecido } from '../../modules/dominio/tesoreria/logic/ingresos.js';
import { GRUPOS_INGRESO, CATEGORIAS_INGRESO, CATEGORIA_INGRESO_ICONO } from '../../modules/core/constants.js';

const cuenta = (o = {}) => ({
  id: 'c1', nombre: 'Bancolombia Ahorros', banco: 'Bancolombia', tipo: 'Ahorros',
  saldo: 2_400_000, activa: true, fechaCreacion: '2026-01-01T00:00:00.000Z', ...o,
});

beforeEach(() => {
  S.cuentas = [];
  S.ingresos = [];
  S.ingresosPuntuales = [];
});

describe('MEJ.2a: el "+" de Mis cuentas también agrega ingresos (ADR 227 D1)', () => {
  it('con cuentas, la hoja trae "Dinero que entra" con sus dos filas al final', () => {
    S.cuentas = [cuenta()];
    document.body.innerHTML = htmlAgregarCuenta();
    const grupos = [...document.querySelectorAll('.agregar-cuenta__grupo-t')].map(p => p.textContent);
    expect(grupos).toEqual(['Dinero tuyo', 'Dinero prestado', 'Dinero que entra']);

    const filas = [...document.querySelectorAll('[aria-labelledby="agregar-entra"] .agregar-cuenta__tipo')];
    expect(filas.map(b => b.querySelector('.agregar-cuenta__titulo').textContent))
      .toEqual(['Un ingreso', 'Un ingreso que se repite']);
    expect(filas.map(b => b.dataset.action)).toEqual(['registrar-abrir', 'registrar-abrir']);
    expect(filas.map(b => b.dataset.targetAction)).toEqual(['nuevo-ingreso-puntual', 'nuevo-ingreso']);
    expect(filas.every(b => b.querySelector('.agregar-cuenta__teja--ingreso'))).toBe(true);
  });

  it('sin cuentas, la hoja no ofrece ingresos y Tino sugiere la primera cuenta', () => {
    document.body.innerHTML = htmlAgregarCuenta();
    expect(document.querySelector('[aria-labelledby="agregar-entra"]')).toBeNull();
    expect(document.querySelector('[data-target-action^="nuevo-ingreso"]')).toBeNull();
    expect(document.querySelector('.agregar-cuenta__primera')).not.toBeNull();
  });

  it('una cuenta archivada no cuenta como cuenta para ofrecer ingresos', () => {
    S.cuentas = [cuenta({ activa: false })];
    document.body.innerHTML = htmlAgregarCuenta();
    expect(document.querySelector('[aria-labelledby="agregar-entra"]')).toBeNull();
  });

  it('el segundo paso (la entidad) no repite los ingresos', () => {
    S.cuentas = [cuenta()];
    document.body.innerHTML = htmlAgregarCuenta({ tipo: 'ahorros' });
    expect(document.querySelector('[aria-labelledby="agregar-entra"]')).toBeNull();
  });
});

describe('MEJ.2b: la primera cuenta al empezar (ADR 227 D3)', () => {
  it('Tino pregunta dónde manejas tu dinero, con cinco opciones y la salida', () => {
    document.body.innerHTML = htmlPasoPrimeraCuenta('Camilo');
    expect(document.querySelector('.onboarding__tino')).not.toBeNull();
    expect(document.getElementById('onboarding-cuenta-titulo').textContent).toBe('¡Listo, Camilo!');
    const opciones = [...document.querySelectorAll('[data-action="onboarding-primera-cuenta"]')];
    expect(opciones.map(b => b.querySelector('.onboarding-quien__t').textContent))
      .toEqual(['Cuenta de nómina', 'Cuenta de ahorros', 'Cuenta corriente', 'Efectivo', 'Otra']);
    expect(opciones.map(b => b.dataset.tipo)).toEqual(['ahorros', 'ahorros', 'corriente', 'efectivo', '']);
    expect(opciones.map(b => b.dataset.nomina ?? '')).toEqual(['1', '', '', '', '']);
    expect(document.querySelector('[data-action="onboarding-despues"]').textContent).toBe('Lo hago después');
  });

  it('el nombre se escapa', () => {
    document.body.innerHTML = htmlPasoPrimeraCuenta('<b>Ana</b>');
    expect(document.querySelector('#onboarding-cuenta-titulo b')).toBeNull();
    expect(document.getElementById('onboarding-cuenta-titulo').textContent).toBe('¡Listo, <b>Ana</b>!');
  });

  it('"Agregar" nombra la cuenta de nómina en su segundo paso', () => {
    document.body.innerHTML = htmlAgregarCuenta({ tipo: 'ahorros', nomina: true });
    expect(document.querySelector('.agregar-cuenta__nombre').textContent).toBe('Cuenta de nómina');
    document.body.innerHTML = htmlAgregarCuenta({ tipo: 'ahorros' });
    expect(document.querySelector('.agregar-cuenta__nombre').textContent).toBe('Cuenta de ahorros');
  });
});

describe('MEJ.2c: los tipos de ingreso en tres grupos (ADR 227 D4)', () => {
  const ANTES = ['Salario', 'Salario mínimo', 'Honorarios', 'Comisión', 'Arriendo', 'Pensión',
    'Subsidio', 'Bonificación', 'Cuota', 'Venta', 'Rendimientos', 'Otro'];
  const NUEVOS = ['Trabajo independiente', 'Servicios prestados', 'Prima de servicios', 'Horas extras', 'Cesantías'];

  it('fijos, variables y adicionales, sin repetir y sin perder los de antes', () => {
    expect(GRUPOS_INGRESO.map(g => g.titulo)).toEqual(['Fijos', 'Variables', 'Adicionales']);
    expect(new Set(CATEGORIAS_INGRESO).size).toBe(CATEGORIAS_INGRESO.length);
    for (const c of [...ANTES, ...NUEVOS]) expect(CATEGORIAS_INGRESO).toContain(c);
    expect(CATEGORIAS_INGRESO).toEqual(GRUPOS_INGRESO.flatMap(g => g.categorias));
  });

  it('los nuevos tienen su ícono y el grupo de adicionales habla de las cesantías', () => {
    for (const c of NUEVOS) expect(CATEGORIA_INGRESO_ICONO[c]).toBeTruthy();
    expect(GRUPOS_INGRESO.find(g => g.id === 'adicionales').sub).toMatch(/cesantías, anótalas cuando las retires/);
  });

  it('el selector del ingreso fijo y el del ingreso de una vez van en grupos', () => {
    S.cuentas = [cuenta()];
    for (const html of [renderFormIngreso(null), renderFormIngresoPuntual()]) {
      document.body.innerHTML = html;
      const grupos = [...document.querySelectorAll('select[name="categoria"] optgroup')];
      expect(grupos.map(g => g.label)).toEqual(['Fijos', 'Variables', 'Adicionales']);
      expect(grupos[2].querySelector('option[value="Cesantías"]')).not.toBeNull();
    }
  });

  it('en el teléfono, las tejas llevan el rótulo de cada grupo antes de las suyas', () => {
    document.body.innerHTML = renderFormIngreso(null, { papel: true });
    const tejas = document.querySelector('.ingreso-tejas');
    const rotulos = [...tejas.querySelectorAll('.ingreso-tejas__grupo')];
    expect(rotulos.map(p => p.firstChild.textContent)).toEqual(['Fijos', 'Variables', 'Adicionales']);
    expect(rotulos[1].nextElementSibling.querySelector('input').value).toBe('Trabajo independiente');
    expect(tejas.querySelectorAll('input[name="categoria"]')).toHaveLength(CATEGORIAS_INGRESO.length);
  });

  it('un ingreso guardado con un tipo de antes se sigue viendo elegido', () => {
    document.body.innerHTML = renderFormIngreso({ id: 'i1', descripcion: 'Arriendo local', monto: 900_000, frecuencia: 'Mensual', categoria: 'Arriendo' });
    // happy-dom no lee `select.value` dentro de <optgroup> (el navegador sí,
    // lo cubre el E2E): se mira el atributo de la opción.
    const elegidas = [...document.querySelectorAll('select[name="categoria"] option[selected]')];
    expect(elegidas.map(o => o.value)).toEqual(['Arriendo']);
  });
});

describe('MEJ.2c: el ingreso de una vez que parece un fijo (ADR 227 D5)', () => {
  const salario = { id: 'i1', descripcion: 'Salario', monto: 3_000_000, categoria: 'Salario', frecuencia: 'Mensual', activo: true };
  const puntual = (o = {}) => ({ monto: 3_000_000, fecha: '2026-12-20', categoria: 'Salario', ...o });

  it('encuentra el fijo del mismo tipo con un valor parecido', () => {
    expect(ingresoFijoParecido(puntual(), [salario], [])).toBe(salario);
    expect(ingresoFijoParecido(puntual({ monto: 2_600_000 }), [salario], [])).toBe(salario);
    expect(ingresoFijoParecido(puntual({ categoria: null }), [salario], [])).toBe(salario);
  });

  it('no lo propone si el valor se aleja más del 15 %', () => {
    expect(ingresoFijoParecido(puntual({ monto: 2_500_000 }), [salario], [])).toBeNull();
  });

  it('no lo propone si el tipo es otro, si está inactivo o si ya llegó este mes', () => {
    expect(ingresoFijoParecido(puntual({ categoria: 'Venta' }), [salario], [])).toBeNull();
    expect(ingresoFijoParecido(puntual(), [{ ...salario, activo: false }], [])).toBeNull();
    expect(ingresoFijoParecido(puntual(), [salario], [{ ingresoId: 'i1', fecha: '2026-12-01' }])).toBeNull();
    // El de noviembre no cuenta para diciembre.
    expect(ingresoFijoParecido(puntual(), [salario], [{ ingresoId: 'i1', fecha: '2026-11-30' }])).toBe(salario);
  });

  it('no lo propone para lo que llega cada día o cada semana, ni si ya viene unido', () => {
    expect(ingresoFijoParecido(puntual(), [{ ...salario, frecuencia: 'Semanal' }], [])).toBeNull();
    expect(ingresoFijoParecido(puntual({ ingresoId: 'i9' }), [salario], [])).toBeNull();
  });

  it('de varios parecidos, el de valor más cercano', () => {
    const otro = { ...salario, id: 'i2', descripcion: 'Salario empresa 2', monto: 3_200_000 };
    expect(ingresoFijoParecido(puntual({ monto: 3_150_000 }), [salario, otro], [])).toBe(otro);
  });

  it('sin datos útiles no propone nada', () => {
    expect(ingresoFijoParecido(puntual({ monto: 0 }), [salario], [])).toBeNull();
    expect(ingresoFijoParecido(puntual({ fecha: '' }), [salario], [])).toBeNull();
    expect(ingresoFijoParecido(puntual(), undefined, undefined)).toBeNull();
  });
});
