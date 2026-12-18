/**
 * documentos-registrar-gasto.test.js - del recibo escaneado al gasto (LEC.4,
 * ADR 228 D9).
 *
 * Cubre el camino entero sin navegador: el resultado del escáner trae
 * "Registrar como gasto"; tocarlo cierra el escáner y abre el gasto nuevo con
 * el total, la fecha, la nota y la categoría del documento. Nada se guarda
 * hasta que la persona confirma. En escritorio la fecha marca "Otra fecha".
 * LEC.4b: "¿A qué deuda abonas?" abre el abono con lo que dice el recibo.
 * LEC.4c: "Pago de X" paga el gasto fijo con el valor del recibo, corregido
 * si hace falta; el fijo sigue con su valor.
 * LEC.5b: el id del documento (`data-adjunto-id`) viaja con el gasto, el
 * abono y el pago del fijo, y el gasto lo ofrece en su hoja y su ficha.
 * LEC.7: con cambio, después de registrar el gasto un aviso ofrece pasarlo a
 * otra cuenta: abre "Transferir" con el monto y la cuenta del gasto.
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
import { abrirModal } from '../../modules/ui/modales.js';
import { initGastos } from '../../modules/dominio/gastos/index.js';
import { initCompromisos } from '../../modules/dominio/compromisos/index.js';
import { initAgenda } from '../../modules/dominio/agenda/index.js';
import { initDocumentos } from '../../modules/dominio/documentos/index.js';
import { initAccionesTransferencias } from '../../modules/dominio/tesoreria/acciones/transferencias.js';
import { htmlResultado, htmlElegirDeuda, htmlRevisarFijo } from '../../modules/dominio/documentos/view.js';
import { htmlDetalleGasto, htmlExtrasDetalleGasto } from '../../modules/dominio/gastos/detalle.js';
import { interpretarDocumento, propuestaDeGasto } from '../../modules/dominio/documentos/logic.js';

const HTML = readFileSync(resolve(process.cwd(), 'index.html'), 'utf8');
const HOY = '2026-12-17';

const RECIBO = [
  'SUPERMERCADO DE PRUEBA S.A.S', 'NIT 800.197.268-4', 'Fecha: 15/12/2026 Hora: 18:42',
  'ARROZ 1KG 4.500', 'PAN TAJADO 6.800', 'SUBTOTAL 9.580', 'IVA 19% 1.720', 'TOTAL A PAGAR $11.300',
].join('\n');

function montarModales(ids) {
  const cuerpo = HTML.match(/<body[^>]*>([\s\S]*)<\/body>/i)[1].replace(/<script[\s\S]*?<\/script>/gi, '');
  const tmp = document.createElement('div');
  tmp.innerHTML = cuerpo;
  document.body.innerHTML = `<div class="app-shell"></div>${ids.map(id => tmp.querySelector(`#${id}`).outerHTML).join('')}`;
}

/** Pinta el resultado del escáner con la hoja abierta y devuelve su botón de registrar. */
function escanear(texto) {
  const interpretacion = interpretarDocumento({ texto, hoy: HOY, fuente: 'pdf-texto' });
  const lectura = { fuente: 'pdf-texto', texto, confianza: null, vista: '', calidad: null };
  const hoja = document.getElementById('modal-escaner');
  hoja.querySelector('#modal-escaner-body').innerHTML = htmlResultado({ lectura, interpretacion, propuesta: propuestaDeGasto(interpretacion, HOY) });
  abrirModal(hoja);
  return hoja.querySelector('[data-target-action="nuevo-gasto"]');
}

const tocar = el => dispatch(el, new Event('click', { cancelable: true }));

/**
 * Los avisos van en fila: cierra los que se ven hasta el que diga `texto`
 * (lo devuelve) o hasta que no quede ninguno (null).
 */
async function avisoQueDiga(texto) {
  let quietos = 0;
  for (let i = 0; i < 80 && quietos < 6; i++) {
    const visibles = [...document.querySelectorAll('.fk-toast:not(.fade)')];
    const buscado = visibles.find(t => t.textContent.includes(texto));
    if (buscado) return buscado;
    quietos = visibles.length ? 0 : quietos + 1;
    visibles.forEach(t => t.querySelector('.fk-toast__cerrar')?.click());
    await new Promise(r => setTimeout(r, 100));
  }
  return null;
}

describe('LEC.4: "Registrar como gasto" desde el escáner', () => {
  const matchMediaReal = window.matchMedia;
  let zonaOriginal;

  beforeAll(() => {
    zonaOriginal = process.env.TZ;
    process.env.TZ = 'America/Bogota';
    vi.useFakeTimers({ toFake: ['Date'] });
    montarModales(['modal-escaner', 'modal-gasto', 'modal-abono', 'modal-transferencia']);
    location.hash = '#lec-4';
    initAcciones();
    initMiles();
    initGastos();
    initCompromisos();
    initAgenda();
    initDocumentos();
    initAccionesTransferencias();
  });

  afterAll(() => {
    window.matchMedia = matchMediaReal;
    vi.useRealTimers();
    if (zonaOriginal === undefined) delete process.env.TZ;
    else process.env.TZ = zonaOriginal;
  });

  beforeEach(() => {
    window.matchMedia = matchMediaReal;
    Object.assign(S, createInitialState());
    S.onboarded = true;
    vi.setSystemTime(new Date(2026, 11, 17, 10, 0, 0));
    guardar('cuentas', { id: 'neq', nombre: 'Nequi', banco: 'Nequi', tipo: 'Nequi', saldo: 1_240_000, activa: true });
  });

  it('el botón lleva lo que el documento dice y nada más', () => {
    const boton = escanear(RECIBO);
    expect(boton.dataset).toMatchObject({
      action: 'registrar-abrir', monto: '11300', fecha: '2026-12-15', nota: 'SUPERMERCADO DE PRUEBA S.A.S', categoria: 'Mercado',
    });
    expect('revisarMonto' in boton.dataset).toBe(false);
    expect(document.querySelector('#modal-escaner .escaner__nota').textContent).toContain('nada se guarda hasta que confirmes');
  });

  it('sin total no hay botón; un total dudoso pide revisar el monto', () => {
    expect(escanear('Transferencia exitosa\nPara\nANA PRUEBA')).toBeNull();
    const dudoso = escanear('ALMACEN DE PRUEBA S.A.S\nCAMISA $45.000\n$125.000');
    expect('revisarMonto' in dudoso.dataset).toBe(true);
  });

  it('en escritorio: cierra el escáner y abre el gasto con monto, nota, categoría y "Otra fecha"; no guarda nada', () => {
    tocar(escanear(RECIBO));
    expect(document.getElementById('modal-escaner').hasAttribute('data-open')).toBe(false);
    expect(document.getElementById('modal-gasto').hasAttribute('data-open')).toBe(true);
    const form = document.getElementById('form-gasto');
    expect(form.querySelector('[name="monto"]').value).toBe('11.300');
    expect(form.querySelector('[name="nota"]').value).toBe('SUPERMERCADO DE PRUEBA S.A.S');
    expect(form.querySelector('input[name="categoria"]:checked').value).toBe('Mercado');
    expect(form.querySelector('#gasto-fecha').value).toBe('2026-12-15');
    expect(form.querySelector('input[name="fechaOpcion"]:checked').value).toBe('otra');
    expect(form.querySelector('#gasto-fecha-otra').hidden).toBe(false);
    expect(S.gastos).toHaveLength(0);
  });

  it('en el teléfono: el papel con todo puesto, listo para revisar y guardar', () => {
    window.matchMedia = q => ({ matches: q.includes('max-width'), media: q, addEventListener() {}, removeEventListener() {} });
    tocar(escanear(RECIBO));
    const form = document.getElementById('form-gasto');
    expect('etapas' in form.dataset).toBe(true);
    expect(form.dataset.etapaActual).toBe('revisar');
    expect(form.querySelector('#gasto-papel-monto .papel__monto').textContent).toBe('$11.300');
    expect(S.gastos).toHaveLength(0);
  });

  it('LEC.4b: "¿A qué deuda abonas?" abre el abono de esa deuda con monto, fecha y nota; no guarda nada', () => {
    guardar('compromisos', { id: 'd1', descripcion: 'Tarjeta de prueba', tipo: 'deuda-entidad', saldoTotal: 900_000, cuotaMensual: 100_000, activo: true });
    const interpretacion = interpretarDocumento({ texto: RECIBO, hoy: HOY, fuente: 'pdf-texto' });
    const hoja = document.getElementById('modal-escaner');
    hoja.querySelector('#modal-escaner-body').innerHTML = htmlElegirDeuda({
      propuesta: propuestaDeGasto(interpretacion, HOY), deudas: [{ id: 'd1', label: 'Tarjeta de prueba', monto: 900_000 }],
    });
    abrirModal(hoja);
    tocar(hoja.querySelector('[data-target-action="abrir-abono"]'));
    expect(hoja.hasAttribute('data-open')).toBe(false);
    const abono = document.getElementById('modal-abono');
    expect(abono.hasAttribute('data-open')).toBe(true);
    expect(abono.querySelector('#abono-monto').value).toBe('11.300');
    expect(abono.querySelector('#abono-fecha').value).toBe('2026-12-15');
    expect(abono.querySelector('#abono-nota').value).toBe('SUPERMERCADO DE PRUEBA S.A.S');
    expect(S.gastos).toHaveLength(0);
    expect(S.compromisos.find(c => c.id === 'd1').saldoTotal).toBe(900_000);
  });

  it('LEC.4c: "Pago de X" paga el fijo con el valor corregido y la fecha del recibo; el fijo sigue igual', async () => {
    guardar('compromisos', { id: 'f1', descripcion: 'Energía', tipo: 'fijo', monto: 120_000, frecuencia: 'Mensual', diaPago: 20, fechaCreacion: '2026-12-01', activo: true });
    const interpretacion = interpretarDocumento({ texto: RECIBO, hoy: HOY, fuente: 'pdf-texto' });
    const hoja = document.getElementById('modal-escaner');
    hoja.querySelector('#modal-escaner-body').innerHTML = htmlRevisarFijo({
      propuesta: propuestaDeGasto(interpretacion, HOY), fijo: { id: 'f1', label: 'Energía', monto: 120_000 }, mes: '2026-12', fecha: '2026-12-15',
    });
    abrirModal(hoja);
    expect(S.gastos).toHaveLength(0);

    const campo = hoja.querySelector('#escaner-fijo-monto');
    const pagar = hoja.querySelector('[data-escaner-pagar]');
    campo.value = '';
    campo.dispatchEvent(new Event('input', { bubbles: true }));
    expect(pagar.disabled).toBe(true);
    expect(pagar.textContent.trim()).toBe('Escribe cuánto pagaste');
    campo.value = '11.500';
    campo.dispatchEvent(new Event('input', { bubbles: true }));
    expect(pagar.disabled).toBe(false);
    expect(pagar.dataset.monto).toBe('11500');
    expect(pagar.textContent.trim()).toBe('Pagar $11.500');

    tocar(pagar);
    await vi.waitFor(() => expect(S.gastos).toHaveLength(1));
    expect(hoja.hasAttribute('data-open')).toBe(false);
    expect(S.gastos[0]).toMatchObject({ compromisoId: 'f1', monto: 11_500, fecha: '2026-12-15', categoria: 'Gastos fijos', cuentaId: 'neq' });
    expect(S.compromisos.find(c => c.id === 'f1').monto).toBe(120_000);
  });

  it('LEC.4c: una fecha que no es de ese mes, o futura, no se usa: el pago va con hoy', async () => {
    guardar('compromisos', { id: 'f2', descripcion: 'Internet', tipo: 'fijo', monto: 95_000, frecuencia: 'Mensual', diaPago: 20, fechaCreacion: '2026-12-01', activo: true });
    for (const fecha of ['2026-11-28', '2026-12-24']) {
      S.gastos = [];
      const boton = document.createElement('button');
      Object.assign(boton.dataset, { action: 'agenda-marcar-pagado-fijo', id: 'f2', mes: '2026-12', fecha, monto: '90000' });
      tocar(boton);
      await vi.waitFor(() => expect(S.gastos).toHaveLength(1));
      expect(S.gastos[0]).toMatchObject({ compromisoId: 'f2', monto: 90_000, fecha: HOY });
    }
  });

  it('LEC.5b: el gasto registrado desde el recibo guarda el id de su documento', async () => {
    const boton = escanear(RECIBO);
    boton.dataset.adjuntoId = 'doc-gasto';
    tocar(boton);
    const form = document.getElementById('form-gasto');
    expect(form.dataset.adjuntoId).toBe('doc-gasto');
    form.querySelector('input[name="cuentaId"][value="neq"]')?.click();
    form.dispatchEvent(new Event('submit', { cancelable: true }));
    await vi.waitFor(() => expect(S.gastos).toHaveLength(1));
    expect(S.gastos[0]).toMatchObject({ monto: 11_300, adjuntoId: 'doc-gasto' });
  });

  it('LEC.7: con una sola cuenta no hay a dónde pasar el cambio: no hay aviso', async () => {
    escanear('SUPERMERCADO DE PRUEBA S.A.S\nTOTAL $10.800\nEFECTIVO $12.000\nCAMBIO $1.200').click();
    const form = document.getElementById('form-gasto');
    form.querySelector('input[name="cuentaId"][value="neq"]')?.click();
    form.dispatchEvent(new Event('submit', { cancelable: true }));
    await vi.waitFor(() => expect(S.gastos).toHaveLength(1));
    expect(await avisoQueDiga('de cambio')).toBeNull();
  });

  it('LEC.7: con cambio, registrado el gasto, "Pasar el cambio" abre Transferir con el monto y su cuenta; nada se mueve solo', async () => {
    guardar('cuentas', { id: 'efe', nombre: 'Efectivo', banco: 'Efectivo', tipo: 'Efectivo', saldo: 80_000, activa: true });
    const boton = escanear('SUPERMERCADO DE PRUEBA S.A.S\nTOTAL $10.800\nEFECTIVO $12.000\nCAMBIO $1.200');
    expect(boton.dataset.cambio).toBe('1200');
    boton.click();
    const form = document.getElementById('form-gasto');
    form.querySelector('input[name="cuentaId"][value="neq"]').click();
    form.dispatchEvent(new Event('submit', { cancelable: true }));
    await vi.waitFor(() => expect(S.gastos).toHaveLength(1));
    expect(S.gastos[0]).toMatchObject({ monto: 10_800, cuentaId: 'neq' });
    const aviso = await avisoQueDiga('Te devolvieron $1.200 de cambio');
    expect(aviso).not.toBeNull();
    aviso.querySelector('.fk-toast__accion').click();
    expect(document.getElementById('modal-transferencia').hasAttribute('data-open')).toBe(true);
    expect(document.getElementById('transferencia-monto').value).toBe('1.200');
    expect(document.querySelector('#transferencia-par-wrap input[name="cuentaOrigenId"]').value).toBe('neq');
    expect(document.querySelector('#transferencia-par-wrap input[name="cuentaDestinoId"]').value).toBe('efe');
    expect(S.transferencias ?? []).toHaveLength(0);
  });

  it('LEC.5b: sin documento, el gasto no lleva id', async () => {
    tocar(escanear(RECIBO));
    const form = document.getElementById('form-gasto');
    form.querySelector('input[name="cuentaId"][value="neq"]')?.click();
    form.dispatchEvent(new Event('submit', { cancelable: true }));
    await vi.waitFor(() => expect(S.gastos).toHaveLength(1));
    expect('adjuntoId' in S.gastos[0]).toBe(false);
  });

  it('LEC.5b: el abono y el pago del fijo también lo llevan', async () => {
    guardar('compromisos', { id: 'd3', descripcion: 'Tarjeta', tipo: 'deuda-entidad', saldoTotal: 900_000, cuotaMensual: 100_000, activo: true });
    guardar('compromisos', { id: 'f3', descripcion: 'Agua', tipo: 'fijo', monto: 60_000, frecuencia: 'Mensual', diaPago: 20, fechaCreacion: '2026-12-01', activo: true });
    const interpretacion = interpretarDocumento({ texto: RECIBO, hoy: HOY, fuente: 'pdf-texto' });
    const propuesta = propuestaDeGasto(interpretacion, HOY);
    const hoja = document.getElementById('modal-escaner');

    hoja.querySelector('#modal-escaner-body').innerHTML = htmlElegirDeuda({ propuesta, deudas: [{ id: 'd3', label: 'Tarjeta', monto: 900_000 }] });
    abrirModal(hoja);
    const deuda = hoja.querySelector('[data-target-action="abrir-abono"]');
    deuda.dataset.adjuntoId = 'doc-abono';
    tocar(deuda);
    const abono = document.getElementById('form-abono');
    abono.querySelector('input[name="cuentaId"][value="neq"]')?.click();
    abono.dispatchEvent(new Event('submit', { cancelable: true }));
    await vi.waitFor(() => expect(S.gastos).toHaveLength(1));
    expect(S.gastos[0]).toMatchObject({ compromisoId: 'd3', monto: 11_300, adjuntoId: 'doc-abono' });

    hoja.querySelector('#modal-escaner-body').innerHTML = htmlRevisarFijo({ propuesta, fijo: { id: 'f3', label: 'Agua', monto: 60_000 }, mes: '2026-12', fecha: '2026-12-15' });
    abrirModal(hoja);
    const pagar = hoja.querySelector('[data-escaner-pagar]');
    pagar.dataset.adjuntoId = 'doc-fijo';
    tocar(pagar);
    await vi.waitFor(() => expect(S.gastos).toHaveLength(2));
    expect(S.gastos[1]).toMatchObject({ compromisoId: 'f3', monto: 11_300, adjuntoId: 'doc-fijo' });
  });

  it('LEC.5b: la hoja y la ficha del gasto ofrecen "Ver el documento" solo si lo tiene', () => {
    const conDoc = { id: 'g1', monto: 11_300, categoria: 'Mercado', fecha: '2026-12-15', cuentaId: 'neq', adjuntoId: 'doc-1' };
    for (const html of [htmlDetalleGasto(conDoc), htmlExtrasDetalleGasto(conDoc)]) {
      const d = document.createElement('div');
      d.innerHTML = html;
      const ver = d.querySelector('[data-target-action="escanear-ver-documento"]');
      expect(ver.dataset).toMatchObject({ action: 'registrar-abrir', id: 'doc-1' });
      expect(ver.textContent).toContain('Ver el documento');
    }
    const sinDoc = { ...conDoc, adjuntoId: undefined };
    expect(htmlDetalleGasto(sinDoc)).not.toContain('escanear-ver-documento');
    expect(htmlExtrasDetalleGasto(sinDoc)).not.toContain('escanear-ver-documento');
  });
});
