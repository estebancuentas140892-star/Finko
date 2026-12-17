/**
 * documentos-registrar-gasto.test.js - del recibo escaneado al gasto (LEC.4,
 * ADR 228 D9).
 *
 * Cubre el camino entero sin navegador: el resultado del escáner trae
 * "Registrar como gasto"; tocarlo cierra el escáner y abre el gasto nuevo con
 * el total, la fecha, la nota y la categoría del documento. Nada se guarda
 * hasta que la persona confirma. En escritorio la fecha marca "Otra fecha".
 * LEC.4b: "¿A qué deuda abonas?" abre el abono con lo que dice el recibo.
 *
 * Los recibos son sintéticos: los escribe la prueba.
 */

import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, it, expect, vi, beforeAll, beforeEach, afterAll } from 'vitest';
import { S, createInitialState } from '../../modules/core/state.js';
import { guardar } from '../../modules/infra/crud.js';
import { initAcciones, dispatch } from '../../modules/ui/actions.js';
import { abrirModal } from '../../modules/ui/modales.js';
import { initGastos } from '../../modules/dominio/gastos/index.js';
import { initCompromisos } from '../../modules/dominio/compromisos/index.js';
import { htmlResultado, htmlElegirDeuda } from '../../modules/dominio/documentos/view.js';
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

describe('LEC.4: "Registrar como gasto" desde el escáner', () => {
  const matchMediaReal = window.matchMedia;
  let zonaOriginal;

  beforeAll(() => {
    zonaOriginal = process.env.TZ;
    process.env.TZ = 'America/Bogota';
    vi.useFakeTimers({ toFake: ['Date'] });
    montarModales(['modal-escaner', 'modal-gasto', 'modal-abono']);
    location.hash = '#lec-4';
    initAcciones();
    initGastos();
    initCompromisos();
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
});
