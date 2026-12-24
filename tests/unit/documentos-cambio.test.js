/**
 * documentos-cambio.test.js - lo entregado y el cambio de un recibo (LEC.7,
 * ADR 228 D11).
 *
 * El lector reconoce el efectivo entregado y el cambio, y los confirma con el
 * total. Si el recibo trae cambio y hay otra cuenta, la hoja ofrece la casilla
 * "El cambio quedó en otra cuenta"; marcada, al guardar el gasto se abre
 * "Transferir entre cuentas" con el cambio y la cuenta del gasto como origen.
 * Nada se mueve hasta que la persona confirma la transferencia.
 *
 * Los recibos son sintéticos: los escribe la prueba.
 */

import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, it, expect, vi, beforeAll, beforeEach, afterAll } from 'vitest';
import { S, createInitialState } from '../../modules/core/state.js';
import { guardar } from '../../modules/infra/crud.js';
import { initAcciones, dispatch } from '../../modules/ui/actions.js';
import { initMiles } from '../../modules/ui/miles.js';
import { abrirModal, cerrarModal } from '../../modules/ui/modales.js';
import { initGastos } from '../../modules/dominio/gastos/index.js';
import { initTesoreria } from '../../modules/dominio/tesoreria/index.js';
import { initDocumentos } from '../../modules/dominio/documentos/index.js';
import { htmlResultado, filasDelDocumento } from '../../modules/dominio/documentos/view.js';
import { interpretarDocumento, propuestaDeGasto } from '../../modules/dominio/documentos/logic.js';

const HTML = readFileSync(resolve(process.cwd(), 'index.html'), 'utf8');
const HOY = '2026-12-17';

const recibo = (...pago) => ['SUPERMERCADO DE PRUEBA S.A.S', 'NIT 800.197.268-4', 'Fecha: 15/12/2026', 'ARROZ 4.500', 'PAN 27.500', 'TOTAL $32.000', ...pago].join('\n');
const leer = (texto, fuente = 'pdf-texto') => interpretarDocumento({ texto, hoy: HOY, fuente });

describe('LEC.7: lo entregado y el cambio en el texto', () => {
  it('con los dos impresos y el total, se confirman entre sí', () => {
    const i = leer(recibo('EFECTIVO $50.000', 'CAMBIO $18.000'));
    expect(i.entregado).toMatchObject({ valor: 50_000, confianza: 'alta' });
    expect(i.cambio).toMatchObject({ valor: 18_000, confianza: 'alta' });
    expect(propuestaDeGasto(i, HOY)).toMatchObject({ monto: 32_000, cambio: 18_000 });
  });

  it('el rótulo solo en su línea toma el monto de abajo', () => {
    const i = leer(['TIENDA DE PRUEBA S.A.S', 'TOTAL', '$32.000', 'EFECTIVO', '$50.000', 'CAMBIO', '$18.000'].join('\n'));
    expect(i.total.valor).toBe(32_000);
    expect(i.entregado.valor).toBe(50_000);
    expect(i.cambio.valor).toBe(18_000);
  });

  it('con uno solo, el otro sale del total', () => {
    const conEfectivo = leer(recibo('EFECTIVO RECIBIDO 50.000'));
    expect(conEfectivo.cambio).toMatchObject({ valor: 18_000, confianza: 'media', linea: 'Lo entregado menos el total' });
    const conVueltas = leer(recibo('SU CAMBIO: $18.000'));
    expect(conVueltas.entregado).toMatchObject({ valor: 50_000, confianza: 'media', linea: 'El total más el cambio' });
    expect(leer(recibo('VUELTAS $8.000')).entregado.valor).toBe(40_000);
  });

  it('si no cuadran con el total, los dos piden revisar', () => {
    const i = leer(recibo('EFECTIVO $50.000', 'CAMBIO $15.000'));
    expect(i.entregado.confianza).toBe('baja');
    expect(i.cambio.confianza).toBe('baja');
    expect(filasDelDocumento(i).filter(f => f.revisar).map(f => f.rotulo)).toEqual(['Entregaste', 'Cambio']);
  });

  it('pagar justo, con tarjeta o con cambio en cero no deja nada', () => {
    for (const texto of [
      recibo('FORMA DE PAGO: EFECTIVO $32.000', 'CAMBIO $0'),
      recibo('TARJETA DEBITO $32.000'),
      recibo('EFECTIVO $32.000'),
      recibo('PAGO CON TARJETA'),
    ]) {
      const i = leer(texto);
      expect(i.cambio).toBeNull();
      expect(propuestaDeGasto(i, HOY).cambio).toBeNull();
    }
  });

  it('el efectivo y el cambio no cambian el total ni se leen fuera de una compra', () => {
    expect(leer(recibo('EFECTIVO $50.000', 'CAMBIO $18.000')).total.valor).toBe(32_000);
    const cuenta = leer('EMPRESAS PUBLICAS DE PRUEBA E.S.P.\nCuenta de servicios\nReferencia de pago 12345678\nPague hasta 20/12/2026\nTotal a pagar $90.000\nRecibido $100.000');
    expect(cuenta.tipo).toBe('cuenta');
    expect(cuenta.entregado).toBeNull();
    expect(cuenta.cambio).toBeNull();
  });

  it('la hoja muestra "Entregaste" y "Cambio" bajo el total', () => {
    const filas = filasDelDocumento(leer(recibo('EFECTIVO $50.000', 'CAMBIO $18.000')));
    expect(filas.map(f => [f.rotulo, f.valor])).toEqual(expect.arrayContaining([['Entregaste', '$50.000'], ['Cambio', '$18.000']]));
  });
});

function montarModales(ids) {
  const cuerpo = HTML.match(/<body[^>]*>([\s\S]*)<\/body>/i)[1].replace(/<script[\s\S]*?<\/script>/gi, '');
  const tmp = document.createElement('div');
  tmp.innerHTML = cuerpo;
  document.body.innerHTML = `<div class="app-shell"></div>${ids.map(id => tmp.querySelector(`#${id}`).outerHTML).join('')}`;
}

const tocar = el => dispatch(el, new Event('click', { cancelable: true }));

/** Pinta el resultado del escáner y devuelve su botón "Registrar como gasto". */
function escanear(texto, { cuentas = 2 } = {}) {
  const interpretacion = leer(texto);
  const lectura = { fuente: 'pdf-texto', texto, confianza: null, vista: '', calidad: null };
  const hoja = document.getElementById('modal-escaner');
  hoja.querySelector('#modal-escaner-body').innerHTML = htmlResultado({ lectura, interpretacion, propuesta: propuestaDeGasto(interpretacion, HOY), cuentas });
  abrirModal(hoja);
  return hoja.querySelector('[data-target-action="nuevo-gasto"]');
}

/** Confirma el gasto abierto desde la cuenta dada. */
function guardarGasto(cuentaId) {
  const form = document.getElementById('form-gasto');
  form.querySelector(`input[name="cuentaId"][value="${cuentaId}"]`)?.click();
  form.dispatchEvent(new Event('submit', { cancelable: true }));
}

const transferenciaAbierta = () => document.getElementById('modal-transferencia').hasAttribute('data-open');

describe('LEC.7: el cambio que quedó en otra cuenta', () => {
  const RECIBO = recibo('EFECTIVO $50.000', 'CAMBIO $18.000');
  let zonaOriginal;

  beforeAll(() => {
    zonaOriginal = process.env.TZ;
    process.env.TZ = 'America/Bogota';
    vi.useFakeTimers({ toFake: ['Date'] });
    montarModales(['modal-escaner', 'modal-gasto', 'modal-transferencia']);
    location.hash = '#lec-7';
    initAcciones();
    initMiles();
    initGastos();
    initTesoreria();
    initDocumentos();
  });

  afterAll(() => {
    vi.useRealTimers();
    if (zonaOriginal === undefined) delete process.env.TZ;
    else process.env.TZ = zonaOriginal;
  });

  beforeEach(() => {
    Object.assign(S, createInitialState());
    S.onboarded = true;
    vi.setSystemTime(new Date(2026, 11, 17, 10, 0, 0));
    for (const id of ['modal-escaner', 'modal-gasto', 'modal-transferencia']) {
      const o = document.getElementById(id);
      if (o.hasAttribute('data-open')) cerrarModal(o);
    }
    guardar('cuentas', { id: 'efe', nombre: 'Efectivo', banco: 'efectivo', tipo: 'Efectivo', saldo: 200_000, activa: true });
    guardar('cuentas', { id: 'alc', nombre: 'Alcancía', banco: 'efectivo', tipo: 'Efectivo', saldo: 10_000, activa: true });
  });

  it('la casilla sale solo con cambio y otra cuenta, y viene desmarcada', () => {
    const boton = escanear(RECIBO);
    const casilla = document.querySelector('[data-escaner-cambio-otra-cuenta]');
    expect(casilla.checked).toBe(false);
    expect(casilla.closest('label').textContent).toContain('El cambio ($18.000) quedó en otra cuenta');
    expect(boton.dataset.cambio).toBe('18000');
    escanear(RECIBO, { cuentas: 1 });
    expect(document.querySelector('[data-escaner-cambio-otra-cuenta]')).toBeNull();
    escanear(recibo('TARJETA DEBITO $32.000'));
    expect(document.querySelector('[data-escaner-cambio-otra-cuenta]')).toBeNull();
  });

  it('marcada: el gasto va por el total y después se abre la transferencia del cambio desde su cuenta', async () => {
    const boton = escanear(RECIBO);
    document.querySelector('[data-escaner-cambio-otra-cuenta]').checked = true;
    boton.click();
    guardarGasto('efe');
    await vi.waitFor(() => expect(transferenciaAbierta()).toBe(true));
    expect(S.gastos).toHaveLength(1);
    expect(S.gastos[0]).toMatchObject({ monto: 32_000, cuentaId: 'efe' });
    expect(S.transferencias ?? []).toHaveLength(0);

    const form = document.getElementById('form-transferencia');
    expect(form.querySelector('.modal__intro').textContent).toBe('Pasa el cambio a la cuenta donde quedó.');
    expect(form.querySelector('[name="monto"]').value).toBe('18.000');
    expect(form.querySelector('[name="cuentaOrigenId"]').value).toBe('efe');
    expect(form.querySelector('[name="cuentaDestinoId"]').value).toBe('alc');
    expect(form.querySelector('[name="nota"]').value).toBe('Cambio de SUPERMERCADO DE PRUEBA S.A.S');

    form.dispatchEvent(new Event('submit', { cancelable: true }));
    await vi.waitFor(() => expect(S.transferencias).toHaveLength(1));
    expect(S.cuentas.find(c => c.id === 'efe').saldo).toBe(200_000 - 32_000 - 18_000);
    expect(S.cuentas.find(c => c.id === 'alc').saldo).toBe(10_000 + 18_000);
  });

  it('con tres cuentas, el destino lo elige la persona', async () => {
    guardar('cuentas', { id: 'neq', nombre: 'Nequi', banco: 'Nequi', tipo: 'Nequi', saldo: 900_000, activa: true });
    const boton = escanear(RECIBO, { cuentas: 3 });
    document.querySelector('[data-escaner-cambio-otra-cuenta]').checked = true;
    boton.click();
    guardarGasto('efe');
    await vi.waitFor(() => expect(transferenciaAbierta()).toBe(true));
    const form = document.getElementById('form-transferencia');
    expect(form.querySelector('[name="cuentaOrigenId"]:checked').value).toBe('efe');
    expect(form.querySelector('[name="cuentaDestinoId"]:checked')).toBeNull();
  });

  it('sin marcar, o si la persona cancela el gasto, no se ofrece nada', async () => {
    escanear(RECIBO).click();
    guardarGasto('efe');
    await vi.waitFor(() => expect(S.gastos).toHaveLength(1));
    await new Promise(r => setTimeout(r, 5));
    expect(transferenciaAbierta()).toBe(false);

    const boton = escanear(RECIBO);
    document.querySelector('[data-escaner-cambio-otra-cuenta]').checked = true;
    boton.click();
    cerrarModal(document.getElementById('modal-gasto'));
    await new Promise(r => setTimeout(r, 5));
    expect(transferenciaAbierta()).toBe(false);

    // Un gasto que se registra después, a mano, tampoco trae el cambio.
    const nuevo = document.createElement('button');
    nuevo.dataset.action = 'nuevo-gasto';
    nuevo.dataset.monto = '5000';
    nuevo.dataset.categoria = 'Mercado';
    tocar(nuevo);
    guardarGasto('efe');
    await vi.waitFor(() => expect(S.gastos).toHaveLength(2));
    await new Promise(r => setTimeout(r, 5));
    expect(transferenciaAbierta()).toBe(false);
  });
});
