/**
 * primera-cuenta-e-ingresos.test.js - Etapa 2 de la nueva etapa de mejoras
 * (MEJ.2, ADR 227).
 *
 * MEJ.2a (D1): la hoja "Agregar" de Mis cuentas suma "Dinero que entra",
 * con el ingreso de hoy y el que se repite. Sin cuentas no aparece: un
 * ingreso necesita una cuenta donde entrar.
 * MEJ.2b (D3): el paso opcional de la primera cuenta en el onboarding y la
 * cuenta de nómina en "Agregar".
 */

import { describe, it, expect, beforeEach } from 'vitest';
import { S } from '../../modules/core/state.js';
import { htmlAgregarCuenta } from '../../modules/dominio/tesoreria/view.js';
import { htmlPasoPrimeraCuenta } from '../../modules/ui/onboarding.js';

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
