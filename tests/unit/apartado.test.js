/**
 * apartado.test.js - en qué apartado va lo que se le cuenta a Finko (DIC.3,
 * ADR 243).
 *
 * Cubre:
 * - Las reglas: gasto, pago de un fijo que existe, abono a una deuda que
 *   existe, gasto fijo nuevo, deuda nueva (con una entidad o una persona),
 *   ingreso e ingreso fijo; cada cuánto, el día, la cuota y las cuotas.
 * - La pista de la sección que abrió la hoja (Fijos, Deudas, Ingresos).
 * - La colilla de cada apartado y "¿Va en otro lado?".
 * - La empresa que cobra (Claro, EPM, Tigo): dicha o leída en su cuenta, da
 *   el fijo que la tiene o el nuevo con ella elegida.
 * - Lo comprado a cuotas con tarjeta sigue siendo un gasto (ADR 244).
 * - El camino entero sin navegador: lo dicho abre el gasto fijo, la deuda y
 *   el ingreso fijo con lo entendido puesto, sin guardar nada.
 *
 * Cada frase que Finko no entienda bien es una prueba más aquí.
 */

import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, it, expect, vi, beforeAll, beforeEach, afterAll } from 'vitest';
import { S, createInitialState, EventBus } from '../../modules/core/state.js';
import { guardar } from '../../modules/infra/crud.js';
import { initAcciones, dispatch } from '../../modules/ui/actions.js';
import { cerrarModal } from '../../modules/ui/modales.js';
import { initMiles } from '../../modules/ui/miles.js';
import { initGastos } from '../../modules/dominio/gastos/index.js';
import { initCompromisos } from '../../modules/dominio/compromisos/index.js';
import { initAccionesIngresos } from '../../modules/dominio/tesoreria/acciones/ingresos.js';
import { initDocumentos } from '../../modules/dominio/documentos/index.js';
import { interpretarDictado, propuestaDelDictado } from '../../modules/dominio/documentos/dictado.js';
import { apartadoDelDictado, otrosApartados, frecuenciaDicha, diaDicho, diaSinDecir, fijoDicho, nombradoEnLaFrase, fijoDelDocumento, empresaDicha } from '../../modules/dominio/documentos/apartado.js';
import { htmlResultadoDictado, htmlDictar, htmlResultado } from '../../modules/dominio/documentos/view.js';

const HOY = '2026-12-19';
const FIJOS = [{ id: 'f1', label: 'Arriendo', monto: 1_200_000 }, { id: 'f2', label: 'Internet Claro', monto: 95_000 }];
const DEUDAS = [{ id: 'd1', label: 'Libre inversión Davivienda', monto: 8_000_000 }, { id: 'd2', label: 'Tarjeta Bancolombia', monto: 900_000 }];

const analizar = (texto, opciones = {}) => {
  const interp = interpretarDictado({ texto, hoy: HOY });
  return apartadoDelDictado({ texto, interp, fijos: FIJOS, deudas: DEUDAS, ...opciones });
};

const div = (html) => {
  const d = document.createElement('div');
  d.innerHTML = html;
  return d;
};

describe('cada cuánto, qué día', () => {
  it.each([
    ['pago 45 mil cada mes', 'Mensual'], ['90 mil mensuales', 'Mensual'], ['al mes', 'Mensual'],
    ['me pagan cada quincena', 'Quincenal'], ['cada 15 días', 'Quincenal'], ['cada semana', 'Semanal'],
    ['una vez al año', 'Anual'], ['cada dos meses', 'Bimestral'], ['semestral', 'Semestral'], ['ayer gasté 20 mil', null],
  ])('"%s" es %s', (frase, esperado) => {
    expect(frecuenciaDicha(frase)).toBe(esperado);
  });

  it.each([
    ['el 15 de cada mes', 15], ['los 5', 5], ['cada 30', 30], ['el dia diez', 10], ['a fin de mes', 31],
    ['el 15 de diciembre', null], ['cada 15 dias', null], ['el 20 mil', null], ['cada mes', null],
  ])('"%s" es el día %s', (frase, esperado) => {
    expect(diaDicho(frase)).toBe(esperado);
  });

  it('PAU.1 (ADR 252 D5): sin día dicho, la quincena es el 15 y lo demás, hoy; no se vuelve a preguntar', () => {
    expect(diaSinDecir('Quincenal', HOY)).toBe(15);
    expect(diaSinDecir('Mensual', HOY)).toBe(19);
    expect(diaSinDecir(null, HOY)).toBe(19);
    expect(diaSinDecir('Mensual')).toBeNull();
    expect(analizar('pago netflix cada quincena 22 mil', { hoy: HOY }).fijo).toMatchObject({ frecuencia: 'Quincenal', diaPago: 15 });
    expect(analizar('pago netflix 44.900 cada mes', { hoy: HOY }).fijo).toMatchObject({ frecuencia: 'Mensual', diaPago: 19 });
    // Lo dicho manda.
    expect(analizar('pago netflix 44.900 el 28 de cada mes', { hoy: HOY }).fijo.diaPago).toBe(28);
  });

  it('la categoría y el nombre del gasto fijo', () => {
    expect(fijoDicho('pago netflix cada mes')).toEqual({ categoria: 'Streaming', nombre: 'Netflix', marca: 'netflix' });
    expect(fijoDicho('el arriendo')).toEqual({ categoria: 'Arriendo', nombre: 'Arriendo' });
    expect(fijoDicho('la cuenta de epm')).toEqual({ categoria: 'Servicios públicos', nombre: 'EPM', marca: 'epm' });
    expect(fijoDicho('fui al cine')).toBeNull();
  });

  it('el fijo o la deuda que la frase nombra; con empate, ninguno', () => {
    expect(nombradoEnLaFrase('pague el arriendo', FIJOS)).toBe('f1');
    expect(nombradoEnLaFrase('le abone a davivienda', DEUDAS)).toBe('d1');
    expect(nombradoEnLaFrase('pague la tarjeta', DEUDAS)).toBe('d2');
    expect(nombradoEnLaFrase('gaste en el cine', FIJOS)).toBeNull();
    expect(nombradoEnLaFrase('pague el credito', [{ id: 'a', label: 'Crédito Uno' }, { id: 'b', label: 'Crédito Dos' }])).toBeNull();
  });
});

describe('apartadoDelDictado(): adónde va lo dicho', () => {
  it('un gasto de una vez sigue siendo un gasto', () => {
    expect(analizar('ayer gasté 120000 pesos en el supermercado con mi mamá').apartado).toBe('gasto');
    expect(analizar('compré un televisor de 2 millones a 12 cuotas con la tarjeta').apartado).toBe('gasto');
  });

  it('nombrar un fijo que se paga este mes es su pago', () => {
    const a = analizar('pagué el arriendo 1.200.000');
    expect(a).toMatchObject({ apartado: 'pago-fijo', fijoId: 'f1' });
  });

  it('abonar a una deuda que existe es su abono', () => {
    expect(analizar('le aboné 200 mil a Davivienda')).toMatchObject({ apartado: 'abono', deudaId: 'd1' });
    expect(analizar('pagué la cuota de la tarjeta Bancolombia, 150 mil')).toMatchObject({ apartado: 'abono', deudaId: 'd2' });
    expect(analizar('aboné 50 mil a la deuda')).toMatchObject({ apartado: 'abono', deudaId: null });
  });

  it('pagar la tarjeta es un abono a ella; pagar con ella, una compra (BUG-042)', () => {
    expect(analizar('pagué la tarjeta de crédito 250 mil', { tarjetas: 1 })).toMatchObject({ apartado: 'abono', deudaId: 'd2' });
    expect(analizar('pagué el almuerzo con la tarjeta de Bancolombia 30 mil', { tarjetas: 1 })).toMatchObject({ apartado: 'gasto', deudaId: null });
    // Sin "pagué" y contándolo en Deudas, es una deuda nueva; y cada mes, un gasto fijo.
    expect(analizar('tarjeta de crédito 2 millones', { contexto: 'deuda' }).apartado).toBe('nueva-deuda');
    expect(analizar('pago la tarjeta de crédito 200 mil cada mes').apartado).toBe('nuevo-fijo');
  });

  it('lo que se repite es un gasto fijo nuevo, con nombre, categoría, cada cuánto y día', () => {
    const a = analizar('pago Netflix 45 mil cada mes el 15');
    expect(a.apartado).toBe('nuevo-fijo');
    expect(a.fijo).toEqual({ nombre: 'Netflix', categoria: 'Streaming', marca: 'netflix', monto: 45_000, frecuencia: 'Mensual', diaPago: 15 });
    expect(analizar('el gimnasio me cobran 90 mil mensuales').fijo).toMatchObject({ categoria: 'Gimnasio', monto: 90_000 });
    expect(analizar('pago 85 mil de luz').apartado).toBe('nuevo-fijo');
  });

  it('lo que se debe es una deuda nueva: con una persona', () => {
    const a = analizar('le debo a mi mamá 500 mil');
    expect(a.apartado).toBe('nueva-deuda');
    expect(a.deuda).toMatchObject({ tipo: 'deuda-personal', nombre: 'Mamá', categoria: 'Familiar', saldo: 500_000 });
    expect(analizar('me prestó Juan Pérez 300 mil').deuda).toMatchObject({ tipo: 'deuda-personal', nombre: 'Juan Pérez', saldo: 300_000 });
    expect(analizar('le debo 200 mil a la tienda, me fiaron').deuda).toMatchObject({ tipo: 'deuda-personal', categoria: 'Fiado' });
  });

  it('lo que se debe es una deuda nueva: con una entidad, con su cuota, su día y sus cuotas', () => {
    const a = analizar('saqué un crédito con Bancolombia de 10 millones, cuotas de 450 mil el 5 de cada mes a 36 meses');
    expect(a.apartado).toBe('nueva-deuda');
    expect(a.deuda).toMatchObject({
      tipo: 'deuda-entidad', entidad: 'Bancolombia', categoria: 'Libre inversión',
      saldo: 10_000_000, cuota: 450_000, cuotas: 36, diaPago: 5,
    });
    const nevera = analizar('compré una nevera de 2 millones a 12 cuotas en Sistecrédito');
    expect(nevera.deuda).toMatchObject({ entidad: 'otra', entidadOtra: 'Sistecrédito', categoria: 'Compra a cuotas', saldo: 2_000_000, cuotas: 12 });
  });

  it('el dinero que entra una vez es un ingreso; el que se repite, un ingreso fijo', () => {
    expect(analizar('me pagaron 200 mil por un trabajo').apartado).toBe('ingreso');
    const a = analizar('me pagan el sueldo de 3 millones cada 30');
    expect(a.apartado).toBe('ingreso-fijo');
    expect(a.ingresoFijo).toMatchObject({ nombre: 'Sueldo', categoria: 'Salario', monto: 3_000_000, diaPago: 30 });
    expect(analizar('gano 1.800.000 quincenal').ingresoFijo).toMatchObject({ frecuencia: 'Quincenal', monto: 1_800_000 });
  });

  it('la sección que abrió la hoja decide cuando la frase no lo dice', () => {
    expect(analizar('la luz 85 mil').apartado).toBe('gasto');
    expect(analizar('la luz 85 mil', { contexto: 'fijo' }).apartado).toBe('nuevo-fijo');
    expect(analizar('la luz 85 mil', { contexto: 'porpagar' }).apartado).toBe('nuevo-fijo');
    expect(analizar('Banco Popular 3 millones', { contexto: 'deuda' }).apartado).toBe('nueva-deuda');
    expect(analizar('Davivienda 200 mil', { contexto: 'deuda' })).toMatchObject({ apartado: 'abono', deudaId: 'd1' });
    expect(analizar('el sueldo 2 millones', { contexto: 'ingreso' }).apartado).toBe('ingreso-fijo');
    // Lo dicho manda sobre la sección.
    expect(analizar('le debo a mi hermano 100 mil', { contexto: 'fijo' }).apartado).toBe('nueva-deuda');
  });

  it('los demás apartados: el pago y el abono, solo si hay a cuál', () => {
    expect(otrosApartados('gasto', { fijos: 0, deudas: 0 })).toEqual(['nuevo-fijo', 'nueva-deuda', 'ingreso', 'ingreso-fijo']);
    expect(otrosApartados('nuevo-fijo', { fijos: 2, deudas: 1 })).toEqual(['gasto', 'pago-fijo', 'abono', 'nueva-deuda', 'ingreso', 'ingreso-fijo']);
  });

  it('un recibo o una cuenta escaneada también puede ser un gasto fijo nuevo', () => {
    const interp = { establecimiento: { valor: 'EPM' }, vencimiento: { valor: '2026-12-22' }, fecha: { valor: '2026-12-02' } };
    expect(fijoDelDocumento(interp, { monto: 182_000 })).toEqual({ nombre: 'EPM', categoria: 'Servicios públicos', marca: 'epm', monto: 182_000, 'dia-pago': 22 });
    expect(fijoDelDocumento(interp, null)).toBeNull();
  });
});

describe('lo que no se dijo sale lleno para corregir (ADR 253)', () => {
  const conHoy = texto => analizar(texto, { hoy: HOY });

  it('diaSinDecir(): la quincena el 15, el sueldo el 30, lo demás hoy', () => {
    expect(diaSinDecir('Quincenal', HOY)).toBe(15);
    expect(diaSinDecir('Mensual', HOY, { finDeMes: true })).toBe(30);
    expect(diaSinDecir('Mensual', HOY)).toBe(19);
    expect(diaSinDecir('Mensual', '')).toBeNull();
  });

  it('el ingreso fijo: cada quincena es el 15 y el 30; sin tipo es el sueldo, cada mes, el 30', () => {
    expect(conHoy('me pagan el sueldo cada quincena 1.500.000').ingresoFijo).toMatchObject({ categoria: 'Salario', frecuencia: 'Quincenal', diaPago: 15 });
    expect(conHoy('me pagan 2 millones al mes').ingresoFijo).toMatchObject({ categoria: 'Salario', nombre: 'Sueldo', frecuencia: 'Mensual', diaPago: 30 });
    expect(conHoy('me llega la pensión 1.300.000').ingresoFijo).toMatchObject({ categoria: 'Pensión', frecuencia: 'Mensual', diaPago: 30 });
    expect(conHoy('me pagan el arriendo del local 800 mil').ingresoFijo).toMatchObject({ categoria: 'Arriendo', diaPago: 19 });
    // Lo dicho manda.
    expect(conHoy('me pagan el sueldo de 3 millones el 5 de cada mes').ingresoFijo.diaPago).toBe(5);
  });

  it('la deuda con una entidad: crédito de libre inversión, cuota = lo que debes entre las cuotas, hoy', () => {
    expect(conHoy('saqué un préstamo en Bancolombia de 5 millones a 24 cuotas').deuda)
      .toMatchObject({ categoria: 'Libre inversión', cuota: 209_000, cuotas: 24, diaPago: 19, forma: null });
    expect(conHoy('me prestaron 2 millones en la cooperativa').deuda)
      .toMatchObject({ entidad: 'otra', categoria: 'Libre inversión', cuota: 167_000, cuotas: 12, diaPago: 19 });
    // La cuota dicha no se toca ni inventa cuotas.
    expect(conHoy('saqué un crédito con Davivienda de 10 millones, cuotas de 450 mil').deuda).toMatchObject({ cuota: 450_000, cuotas: null });
  });

  it('la deuda con una persona: sin cuota ni día, "Cuando pueda"; con cuota, el día de hoy', () => {
    expect(conHoy('le debo 300 mil a Juan').deuda).toMatchObject({ categoria: 'Otro', forma: 'cuando', diaPago: null });
    expect(conHoy('le debo a mi mamá 600 mil, le pago 100 mil al mes').deuda).toMatchObject({ forma: 'cuota', cuota: 100_000, diaPago: 19 });
  });
});

describe('la empresa que cobra: Claro, EPM, Tigo', () => {
  const CON_EMPRESA = [
    { id: 'f1', label: 'Arriendo', marca: null },
    { id: 'f2', label: 'Internet', marca: 'claro', empresa: 'Claro' },
    { id: 'f3', label: 'Servicios de la casa', marca: 'epm', empresa: 'EPM' },
  ];
  const conEmpresa = texto => analizar(texto, { fijos: CON_EMPRESA, deudas: [] });

  it('reconoce la empresa y su categoría de gasto fijo', () => {
    expect(empresaDicha('pagué la factura de Claro')).toEqual({ id: 'claro', nombre: 'Claro', categoria: 'Internet y TV' });
    expect(empresaDicha('el plan del celular con Claro')).toMatchObject({ id: 'claro', categoria: 'Celular' });
    expect(empresaDicha('la de EPM')).toEqual({ id: 'epm', nombre: 'EPM', categoria: 'Servicios públicos' });
    expect(empresaDicha('pagué Tigo')).toMatchObject({ id: 'tigo', categoria: 'Internet y TV' });
  });

  it('"claro que sí" no es Claro, y "Amazon" a secas no es una empresa de fijos', () => {
    expect(empresaDicha('claro que sí, pagué el arriendo')).toBeNull();
    expect(empresaDicha('gasté 20 mil, claro')).toBeNull();
    expect(empresaDicha('compré en Amazon unos audífonos')).toBeNull();
  });

  it('en una cuenta leída, la razón social dice la empresa', () => {
    expect(empresaDicha('COMCEL S.A.', { documento: true })).toMatchObject({ id: 'claro' });
    expect(empresaDicha('UNE EPM TELECOMUNICACIONES S.A.', { documento: true })).toMatchObject({ id: 'tigo' });
    expect(empresaDicha('Colombia Telecomunicaciones S.A. E.S.P.', { documento: true })).toMatchObject({ id: 'movistar' });
    expect(empresaDicha('CLARO', { documento: true })).toMatchObject({ id: 'claro' });
  });

  it('la empresa dicha da el fijo que la tiene, aunque su nombre sea otro', () => {
    expect(conEmpresa('pagué la de Claro 95 mil')).toMatchObject({ apartado: 'pago-fijo', fijoId: 'f2' });
    expect(conEmpresa('pagué EPM 182 mil')).toMatchObject({ apartado: 'pago-fijo', fijoId: 'f3' });
    expect(conEmpresa('claro que sí, pagué el arriendo 1.200.000')).toMatchObject({ apartado: 'pago-fijo', fijoId: 'f1' });
  });

  it('la factura de EPM dicha en Gastos, sin su fijo, es un gasto fijo nuevo (ADR 245 D3)', () => {
    const sinFijo = analizar('pagué la factura de EPM 182.000', { fijos: [], deudas: [] });
    expect(sinFijo).toMatchObject({ apartado: 'nuevo-fijo' });
    expect(sinFijo.fijo).toMatchObject({ nombre: 'EPM', categoria: 'Servicios públicos', marca: 'epm', monto: 182_000 });
    expect(conEmpresa('pagué la factura de EPM 182.000')).toMatchObject({ apartado: 'pago-fijo', fijoId: 'f3' });
    expect(analizar('pagué la factura del mercado 80.000', { fijos: [], deudas: [] }).apartado).toBe('gasto');
    expect(analizar('pagué la factura de EPM 182.000', { fijos: [], deudas: [], contexto: 'deuda' }).apartado).not.toBe('nuevo-fijo');
  });

  it('el internet con Tigo no es el internet de Claro: es un fijo nuevo con Tigo', () => {
    const a = conEmpresa('pago 120 mil de internet con Tigo cada mes el 5');
    expect(a).toMatchObject({ apartado: 'nuevo-fijo', fijoId: null });
    expect(a.fijo).toMatchObject({ nombre: 'Tigo', categoria: 'Internet y TV', marca: 'tigo', monto: 120_000, diaPago: 5 });
  });

  it('el plan del celular con Claro es de Celular, con Claro', () => {
    expect(analizar('el plan del celular con Claro me cuesta 55 mil', { fijos: [], deudas: [] }).fijo)
      .toMatchObject({ nombre: 'Claro', categoria: 'Celular', marca: 'claro' });
  });

  it('la cuenta escaneada de Claro: su nombre es Claro, no la razón social', () => {
    const interp = { establecimiento: { valor: 'COMCEL S.A.' }, vencimiento: { valor: '2026-12-28' } };
    expect(fijoDelDocumento(interp, { monto: 95_000 })).toEqual({ nombre: 'Claro', categoria: 'Internet y TV', marca: 'claro', monto: 95_000, 'dia-pago': 28 });
  });
});

describe('lo comprado a cuotas (ADR 244)', () => {
  it('con tarjeta es un gasto: nombrada, o sin nombrar si hay tarjeta', () => {
    expect(analizar('compré un televisor de 2 millones a 12 cuotas con la Visa').apartado).toBe('gasto');
    expect(analizar('compré un televisor de 2 millones a 12 cuotas', { tarjetas: 1 }).apartado).toBe('gasto');
  });

  it('sin tarjeta, o con crédito de almacén, es una deuda nueva', () => {
    expect(analizar('compré un televisor de 2 millones a 12 cuotas').apartado).toBe('nueva-deuda');
    expect(analizar('compré una nevera a 12 cuotas con Sistecrédito, 1.800.000', { tarjetas: 2 }).apartado).toBe('nueva-deuda');
  });
});

describe('la hoja: dictar desde cada sección y la colilla de cada apartado', () => {
  it('desde Fijos, Deudas e Ingresos dice lo suyo y "Escribir a mano" abre su formulario', () => {
    const fijo = div(htmlDictar({ contexto: 'fijo', aMano: 'comp-elegir-tipo-nuevo-mano' }));
    expect(fijo.querySelector('textarea').placeholder).toContain('Netflix');
    expect(fijo.querySelector('[data-escaner-a-mano]').dataset.targetAction).toBe('comp-elegir-tipo-nuevo-mano');
    expect(fijo.querySelector('[data-action="dictar-escanear"]')).not.toBeNull();
    expect(div(htmlDictar({ contexto: 'ingreso', aMano: 'nuevo-ingreso' })).textContent).toContain('qué te pagan');
  });

  const pintar = (texto, opciones = {}) => {
    const interpretacion = interpretarDictado({ texto, hoy: HOY });
    const analisis = apartadoDelDictado({ texto, interp: interpretacion, fijos: FIJOS, deudas: DEUDAS, ...opciones });
    const propuesta = propuestaDelDictado({ ...interpretacion, sentido: 'sale' }, HOY);
    const cuantos = { fijos: FIJOS.length, deudas: DEUDAS.length };
    return div(htmlResultadoDictado({
      texto, interpretacion, propuesta, analisis, apartado: analisis.apartado, ...cuantos,
      fijo: FIJOS.find(x => x.id === analisis.fijoId) ?? null,
      deuda: DEUDAS.find(x => x.id === analisis.deudaId) ?? null,
      otros: otrosApartados(analisis.apartado, cuantos),
    }));
  };

  it('el gasto fijo nuevo: su colilla y "Crear el gasto fijo" con lo entendido', () => {
    const d = pintar('pago Netflix 45 mil cada mes el 15');
    expect(d.querySelector('.escaner__apartado').textContent).toContain('Gasto fijo nuevo');
    expect(d.querySelector('.escaner__total-valor').textContent).toContain('45.000');
    expect(d.querySelector('.escaner__campos').textContent).toContain('Streaming');
    expect(d.querySelector('.escaner__campos').textContent).toContain('Cada mes');
    const boton = d.querySelector('[data-target-action="comp-nuevo-fijo-con-datos"]');
    expect({ ...boton.dataset }).toMatchObject({ nombre: 'Netflix', categoria: 'Streaming', monto: '45000', frecuencia: 'Mensual', diaPago: '15' });
    expect([...d.querySelectorAll('[data-action="dictar-apartado"]')].map(b => b.dataset.apartado)).toEqual(['gasto', 'pago-fijo', 'abono', 'nueva-deuda', 'ingreso', 'ingreso-fijo']);
  });

  it('la deuda nueva con una persona, sin cuota ni día: "Cuando pueda" (ADR 253 D2)', () => {
    const d = pintar('le debo a mi mamá 500 mil');
    expect(d.querySelector('.escaner__campos').textContent).toContain('Mamá');
    expect(d.querySelector('.escaner__campos').textContent).toContain('Cuando pueda');
    expect(d.querySelector('.escaner__campos').textContent).not.toContain('Finko te lo pregunta');
    const boton = d.querySelector('[data-target-action="comp-nueva-deuda-con-datos"]');
    expect({ ...boton.dataset }).toMatchObject({ tipo: 'deuda-personal', nombre: 'Mamá', categoria: 'Familiar', saldo: '500000', forma: 'cuando' });
    expect(boton.dataset.cuota).toBeUndefined();
  });

  it('el pago de un fijo y el abono nombrados van directo a ellos', () => {
    expect(pintar('pagué el arriendo 1.200.000').querySelector('[data-action="escanear-revisar-fijo"]').dataset.id).toBe('f1');
    const abono = pintar('le aboné 200 mil a Davivienda').querySelector('[data-target-action="abrir-abono"]');
    expect(abono.dataset).toMatchObject({ id: 'd1', monto: '200000' });
  });

  it('la colilla dice la empresa: el fijo que la tiene y el nuevo con ella elegida', () => {
    const fijos = [{ id: 'f2', label: 'Internet', marca: 'claro', empresa: 'Claro' }];
    const texto = 'pagué la de Claro 95 mil';
    const interpretacion = interpretarDictado({ texto, hoy: HOY });
    const analisis = apartadoDelDictado({ texto, interp: interpretacion, fijos, deudas: [] });
    const pago = div(htmlResultadoDictado({
      texto, interpretacion, propuesta: propuestaDelDictado({ ...interpretacion, sentido: 'sale' }, HOY), analisis,
      apartado: analisis.apartado, fijos: 1, fijo: fijos[0],
    }));
    expect(pago.textContent).toContain('Empresa');
    expect(pago.textContent).toContain('Claro');
    expect(pago.querySelector('[data-action="escanear-revisar-fijo"]').dataset.id).toBe('f2');
    const nuevo = pintar('pago 120 mil de internet con Tigo cada mes el 5', { fijos: [] });
    expect(nuevo.querySelector('.escaner__campos').textContent).toContain('EmpresaTigo');
    expect(nuevo.querySelector('[data-target-action="comp-nuevo-fijo-con-datos"]').dataset).toMatchObject({ marca: 'tigo', categoria: 'Internet y TV' });
  });

  it('el ingreso fijo va a "nuevo-ingreso" con su nombre, cuánto y el día', () => {
    const boton = pintar('me pagan el sueldo de 3 millones cada 30').querySelector('[data-target-action="nuevo-ingreso"]');
    expect({ ...boton.dataset }).toMatchObject({ categoria: 'Salario', nombre: 'Sueldo', monto: '3000000', diaPago: '30' });
  });

  it('el escáner ofrece "Crear un gasto fijo con esto"', () => {
    const lectura = { fuente: 'pdf-texto', texto: 'EPM', confianza: null, vista: '', calidad: null };
    const d = div(htmlResultado({
      lectura, interpretacion: { tipo: 'cuenta', total: { valor: 182_000, confianza: 'alta' } },
      propuesta: { monto: 182_000, fecha: null, nota: 'EPM', categoria: null },
      nuevoFijo: { nombre: 'EPM', categoria: 'Servicios públicos', monto: 182_000, 'dia-pago': 22 },
    }));
    const boton = d.querySelector('[data-target-action="comp-nuevo-fijo-con-datos"]');
    expect({ ...boton.dataset }).toMatchObject({ nombre: 'EPM', categoria: 'Servicios públicos', monto: '182000', diaPago: '22' });
  });
});

describe('el escáner y la cuenta de una empresa con su gasto fijo', () => {
  const lectura = { fuente: 'pdf-texto', texto: 'COMCEL S.A.', confianza: null, vista: '', calidad: null };
  const base = {
    lectura, interpretacion: { tipo: 'cuenta', total: { valor: 95_000, confianza: 'alta' } },
    propuesta: { monto: 95_000, fecha: null, nota: 'COMCEL S.A.', categoria: null },
    fijos: 2,
    nuevoFijo: { nombre: 'Claro', categoria: 'Internet y TV', marca: 'claro', monto: 95_000, 'dia-pago': 28 },
  };

  it('con su fijo, ofrece pagarlo directo y no crear otro', () => {
    const d = div(htmlResultado({ ...base, fijoDeLaCuenta: { id: 'f2', label: 'Internet', empresa: 'Claro' } }));
    const pago = d.querySelector('[data-action="escanear-revisar-fijo"]');
    expect(pago.dataset.id).toBe('f2');
    expect(pago.textContent).toContain('Es el pago de Internet (Claro)');
    expect(d.querySelector('[data-action="escanear-elegir-fijo"]')).toBeNull();
    expect(d.querySelector('[data-target-action="comp-nuevo-fijo-con-datos"]')).toBeNull();
  });

  it('sin su fijo, ofrece crearlo con la empresa', () => {
    const d = div(htmlResultado(base));
    const crear = d.querySelector('[data-target-action="comp-nuevo-fijo-con-datos"]');
    expect(crear.textContent).toContain('Crear el gasto fijo de Claro');
    expect(crear.dataset.marca).toBe('claro');
    expect(d.querySelector('[data-action="escanear-elegir-fijo"]')).not.toBeNull();
  });

  // ADR 245 D3: cada sección pone primero lo suyo.
  const primero = d => d.querySelector('.escaner__acciones .btn-primary');

  it('una cuenta de servicios leída desde Gastos pone primero el gasto fijo', () => {
    const d = div(htmlResultado(base));
    expect(primero(d).dataset.targetAction).toBe('comp-nuevo-fijo-con-datos');
    expect(d.querySelector('[data-target-action="nuevo-gasto"]').classList.contains('btn-secondary')).toBe(true);
    expect(d.querySelectorAll('.escaner__acciones .btn-primary')).toHaveLength(1);
  });

  it('con su fijo guardado, su pago va primero', () => {
    const d = div(htmlResultado({ ...base, fijoDeLaCuenta: { id: 'f2', label: 'Internet', empresa: 'Claro' } }));
    expect(primero(d).dataset.action).toBe('escanear-revisar-fijo');
  });

  it('un recibo del supermercado desde Gastos sigue con "Registrar como gasto" primero', () => {
    const d = div(htmlResultado({ ...base, interpretacion: { tipo: 'factura', total: { valor: 95_000, confianza: 'alta' } }, nuevoFijo: { ...base.nuevoFijo, marca: null, categoria: null, nombre: 'Éxito' } }));
    expect(primero(d).dataset.targetAction).toBe('nuevo-gasto');
  });

  it('desde Fijos, "Crear un gasto fijo con esto" va primero aunque no sea una cuenta', () => {
    const d = div(htmlResultado({ ...base, contexto: 'fijo', interpretacion: { tipo: 'factura', total: { valor: 95_000, confianza: 'alta' } }, nuevoFijo: { ...base.nuevoFijo, marca: null } }));
    expect(primero(d).dataset.targetAction).toBe('comp-nuevo-fijo-con-datos');
  });

  it('desde Deudas, el abono va primero', () => {
    const d = div(htmlResultado({ ...base, contexto: 'deuda-entidad', deudas: 1 }));
    expect(primero(d).dataset.action).toBe('escanear-elegir-deuda');
  });
});

describe('el camino entero: de lo dicho a cada formulario, sin guardar nada', () => {
  const HTML = readFileSync(resolve(process.cwd(), 'index.html'), 'utf8');
  const tocar = el => dispatch(el, new Event('click', { cancelable: true }));
  const enviar = form => form.dispatchEvent(new Event('submit', { cancelable: true, bubbles: true }));
  let zonaOriginal;

  function montarModales(ids) {
    const cuerpo = HTML.match(/<body[^>]*>([\s\S]*)<\/body>/i)[1].replace(/<script[\s\S]*?<\/script>/gi, '');
    const tmp = document.createElement('div');
    tmp.innerHTML = cuerpo;
    document.body.innerHTML = `<div class="app-shell"></div>${ids.map(id => tmp.querySelector(`#${id}`).outerHTML).join('')}`;
  }

  async function decir(texto, { contexto = '', aMano = '' } = {}) {
    EventBus.emit('dictado:abrir', { contexto, aMano });
    const hoja = document.getElementById('modal-escaner');
    hoja.querySelector('#escaner-dictado').value = texto;
    enviar(hoja.querySelector('[data-escaner-form-dictado]'));
    // ADR 248 D1: la colilla queda pintada debajo aunque su botón ya se tocó solo.
    await vi.waitFor(() => expect(hoja.querySelector('[data-escaner-estado]:not([data-escaner-estado="dictar"])')).not.toBeNull());
    return hoja;
  }

  beforeAll(() => {
    zonaOriginal = process.env.TZ;
    process.env.TZ = 'America/Bogota';
    vi.useFakeTimers({ toFake: ['Date'] });
    montarModales(['modal-escaner', 'modal-gasto', 'modal-gasto-fijo', 'modal-compromiso', 'modal-compromiso-tipo', 'modal-ingreso', 'modal-abono']);
    location.hash = '#dic-3';
    initAcciones();
    initMiles();
    initGastos();
    initCompromisos();
    initAccionesIngresos();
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
    vi.setSystemTime(new Date(2026, 11, 19, 10, 0, 0));
    guardar('cuentas', { id: 'bc', nombre: 'Ahorros', banco: 'Bancolombia', tipo: 'Ahorros', saldo: 1_000_000, activa: true });
    // Cada prueba empieza sin hojas abiertas de la anterior.
    document.querySelectorAll('.modal-overlay[data-open]').forEach(cerrarModal);
  });

  it('desde Fijos: la hoja dice lo suyo y lo dicho abre el gasto fijo lleno', async () => {
    const hoja = await decir('Netflix 45 mil el 15', { contexto: 'fijo', aMano: 'comp-elegir-tipo-nuevo-mano' });
    expect(document.getElementById('modal-escaner-title').textContent).toBe('Nuevo gasto fijo');
    expect(hoja.querySelector('[data-escaner-a-mano]').dataset.targetAction).toBe('comp-elegir-tipo-nuevo-mano');
    tocar(hoja.querySelector('[data-target-action="comp-nuevo-fijo-con-datos"]'));
    expect(hoja.hasAttribute('data-open')).toBe(false);
    const form = document.getElementById('form-gasto-fijo');
    expect(document.getElementById('modal-gasto-fijo').hasAttribute('data-open')).toBe(true);
    expect(form.querySelector('[name="monto"]').value).toBe('45.000');
    expect(form.querySelector('[name="categoria"]:checked')?.value).toBe('Streaming');
    expect(form.querySelector('[name="diaPago"]').value).toBe('15');
    expect(form.dataset.preguntasInicio).toBe('pendiente');
    expect(S.compromisos).toHaveLength(0);
  });

  it('el fijo de una empresa abre con ella elegida en "¿Cuál plataforma?"', async () => {
    const hoja = await decir('pago 120 mil de internet con Tigo cada mes el 5', { contexto: 'fijo' });
    tocar(hoja.querySelector('[data-target-action="comp-nuevo-fijo-con-datos"]'));
    const form = document.getElementById('form-gasto-fijo');
    expect(form.querySelector('[name="categoria"]:checked')?.value).toBe('Internet y TV');
    expect(form.querySelector('fieldset:not([disabled]) [name="marcaId"]:checked')?.value).toBe('tigo');
    expect(form.querySelector('[name="monto"]').value).toBe('120.000');
    expect(S.compromisos).toHaveLength(0);
  });

  it('"pagué la de Claro" con su fijo guardado va a su pago', async () => {
    guardar('compromisos', { id: 'fc', tipo: 'fijo', descripcion: 'Internet', categoria: 'Internet y TV', marcaId: 'claro', monto: 95_000, diaPago: 28, frecuencia: 'Mensual', activo: true });
    const hoja = await decir('pagué la de Claro 95 mil');
    // ADR 248 D1: sin la colilla en medio, "Pago de Internet" para confirmar.
    expect(hoja.querySelector('[data-escaner-estado="revisar-fijo"]')).not.toBeNull();
    expect(hoja.querySelector('[data-escaner-pagar]').dataset.id).toBe('fc');
    expect(hoja.querySelector('[data-escaner-pagar]').dataset.monto).toBe('95000');
    tocar(hoja.querySelector('[data-action="escanear-volver"], [data-action="escanear-elegir-fijo"]'));
    expect(S.gastos ?? []).toHaveLength(0);
  });

  it('una deuda con una entidad abre su formulario con la entidad, cuánto, la cuota y el día', async () => {
    const hoja = await decir('le debo 3 millones a Davivienda, pago cuotas de 250 mil el 10 de cada mes');
    expect(hoja.querySelector('[data-escaner-estado="resultado"]').dataset.apartado).toBe('nueva-deuda');
    tocar(hoja.querySelector('[data-target-action="comp-nueva-deuda-con-datos"]'));
    const form = document.getElementById('form-compromiso');
    expect(form.querySelector('[name="tipo"]').value).toBe('deuda-entidad');
    expect(form.querySelector('[name="entidad"]:checked')?.value).toBe('Davivienda');
    expect(form.querySelector('[name="saldoTotal"]').value).toBe('3.000.000');
    expect(form.querySelector('[name="cuotaMensual"]').value).toBe('250.000');
    expect(form.querySelector('[name="diaPago"]').value).toBe('10');
    expect(S.compromisos).toHaveLength(0);
  });

  it('una deuda con una persona abre con su nombre y quién es', async () => {
    const hoja = await decir('le debo a mi mamá 500 mil');
    tocar(hoja.querySelector('[data-target-action="comp-nueva-deuda-con-datos"]'));
    const form = document.getElementById('form-compromiso');
    expect(form.querySelector('[name="tipo"]').value).toBe('deuda-personal');
    expect(form.querySelector('[name="descripcion"]').value).toBe('Mamá');
    expect(form.querySelector('[name="categoria"]:checked')?.value).toBe('Familiar');
    expect(form.querySelector('[name="saldoTotal"]').value).toBe('500.000');
  });

  it('el ingreso fijo abre con el tipo, el nombre, cuánto y el día', async () => {
    const hoja = await decir('me pagan el sueldo de 3 millones cada 30', { contexto: 'ingreso', aMano: 'nuevo-ingreso' });
    expect(document.getElementById('modal-escaner-title').textContent).toBe('Nuevo ingreso');
    tocar(hoja.querySelector('[data-target-action="nuevo-ingreso"]'));
    const form = document.getElementById('form-ingreso');
    expect((form.querySelector('[name="categoria"]:checked') ?? form.querySelector('select[name="categoria"]'))?.value).toBe('Salario');
    expect(form.querySelector('[name="descripcion"]').value).toBe('Sueldo');
    expect(form.querySelector('[name="monto"]').value).toBe('3.000.000');
    expect(form.querySelector('[name="diaPago"]').value).toBe('30');
    expect(S.ingresos).toHaveLength(0);
  });

  it('"¿Va en otro lado?" desde la franja de la factura cambia el apartado: siempre un solo formulario (ADR 256)', async () => {
    const hoja = await decir('ayer gasté 85 mil en la luz');
    expect(hoja.querySelector('[data-escaner-estado="resultado"]').dataset.apartado).toBe('gasto');
    const gasto = document.getElementById('modal-gasto');
    expect(gasto.hasAttribute('data-open')).toBe(true);
    // ADR 256 D2: lo que tenía la colilla va en la franja bajo el título de la factura.
    await vi.waitFor(() => expect(gasto.querySelector('[data-dicho-franja]')).not.toBeNull());
    const franja = gasto.querySelector('[data-dicho-franja]');
    expect(franja.textContent).toContain('ayer gasté 85 mil en la luz');
    expect(franja.querySelector('[data-action="escanear-dictar"]')).not.toBeNull();
    tocar(franja.querySelector('[data-action="dictar-apartado"][data-apartado="nuevo-fijo"]'));
    // La factura del gasto se cierra y abre la del gasto fijo; la colilla no sale.
    expect(gasto.hasAttribute('data-open')).toBe(false);
    expect(hoja.hasAttribute('data-open')).toBe(false);
    const fijo = document.getElementById('modal-gasto-fijo');
    expect(fijo.hasAttribute('data-open')).toBe(true);
    expect(document.getElementById('form-gasto-fijo').querySelector('[name="monto"]').value).toBe('85.000');
    await vi.waitFor(() => expect(fijo.querySelector('[data-dicho-franja]')).not.toBeNull());
    // Cerrarla sin guardar no deja nada abierto ni la franja puesta.
    cerrarModal(fijo);
    await vi.waitFor(() => expect(fijo.querySelector('[data-dicho-franja]')).toBeNull());
    expect(hoja.hasAttribute('data-open')).toBe(false);
    expect(S.compromisos).toHaveLength(0);
  });

  it('"Agregar" de Por pagar pregunta qué es; "Escribir a mano" abre el formulario de esa respuesta', () => {
    const boton = document.createElement('button');
    boton.dataset.action = 'comp-elegir-tipo-nuevo';
    tocar(boton);
    const hoja = document.getElementById('modal-escaner');
    expect(hoja.hasAttribute('data-open')).toBe(true);
    const antes = hoja.querySelector('[data-escaner-estado="antes-de-dictar"]');
    expect(antes.dataset.contexto).toBe('porpagar');
    expect([...antes.querySelectorAll('[data-action="dictar-elegir-tipo"]')].map(b => b.dataset.tipo))
      .toEqual(['fijo', 'deuda-entidad', 'deuda-personal']);
    tocar(antes.querySelector('[data-tipo="deuda-personal"]'));
    expect(hoja.querySelector('[data-escaner-estado="dictar"]').dataset.contexto).toBe('deuda-personal');
    expect(document.getElementById('modal-escaner-title').textContent).toBe('Deuda con una persona');
    tocar(hoja.querySelector('[data-escaner-a-mano]'));
    expect(hoja.hasAttribute('data-open')).toBe(false);
    const deuda = document.getElementById('modal-compromiso');
    expect(deuda.hasAttribute('data-open')).toBe(true);
    expect(deuda.querySelector('#form-compromiso [name="tipo"]').value).toBe('deuda-personal');
    expect(S.compromisos).toHaveLength(0);
  });

  it('Deudas pregunta primero con quién es; lo dicho después ya es de ese tipo (ADR 245 D2)', async () => {
    EventBus.emit('dictado:abrir', { contexto: 'deuda', aMano: 'comp-elegir-tipo-nuevo-mano' });
    const hoja = document.getElementById('modal-escaner');
    const antes = hoja.querySelector('[data-escaner-estado="antes-de-dictar"]');
    expect(antes.textContent).toContain('¿Con quién es la deuda?');
    expect([...antes.querySelectorAll('[data-action="dictar-elegir-tipo"]')].map(b => b.dataset.tipo))
      .toEqual(['deuda-entidad', 'deuda-personal']);
    // Sin la respuesta todavía no hay voz ni escáner.
    expect(hoja.querySelector('[data-action="dictar-escanear"]')).toBeNull();
    tocar(antes.querySelector('[data-tipo="deuda-entidad"]'));
    expect(hoja.querySelector('[data-action="dictar-escanear"]')).not.toBeNull();
    expect(hoja.querySelector('#escaner-dictado').placeholder).toContain('Bancolombia');
    expect(hoja.querySelector('[data-escaner-listo]').hidden).toBe(true);
    hoja.querySelector('#escaner-dictado').value = 'debo 2 millones y pago 200 mil el 5';
    hoja.querySelector('#escaner-dictado').dispatchEvent(new Event('input', { bubbles: true }));
    expect(hoja.querySelector('[data-escaner-listo]').hidden).toBe(false);
    enviar(hoja.querySelector('[data-escaner-form-dictado]'));
    await vi.waitFor(() => expect(hoja.querySelector('[data-escaner-estado="resultado"]')).not.toBeNull());
    expect(hoja.querySelector('[data-escaner-estado="resultado"]').dataset.apartado).toBe('nueva-deuda');
    expect(hoja.querySelector('[data-target-action="comp-nueva-deuda-con-datos"]').dataset.tipo).toBe('deuda-entidad');
    expect(hoja.querySelector('[data-escaner-a-mano]').dataset.tipo).toBe('deuda-entidad');
  });
});
