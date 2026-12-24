/**
 * reparto.test.js - una factura o un pago con varios servicios (ADR 278):
 * leer cuánto es cada uno, repartirlo o guardarlo como un solo pago, lo que
 * se mueve en la cuenta y que deshacer lo deje igual.
 */

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { S } from '../../modules/core/state.js';
import { serviciosEn } from '../../modules/infra/servicios-publicos.js';
import { serviciosDeLaFactura } from '../../modules/dominio/documentos/servicios.js';
import { borrarFijo, corregirPago, fijoPorId, pagarFijo } from '../../modules/dominio/compromisos/acciones-fijo.js';
import { fijoDelServicio, fijoQueReune } from '../../modules/dominio/compromisos/logic/reparto.js';
import * as reparto from '../../modules/ui/reparto.js';

const publico = (id, descripcion, monto, x = {}) => ({ id, tipo: 'fijo', descripcion, categoria: 'Servicios públicos', monto, diaPago: 5, frecuencia: 'Mensual', activo: true, fechaCreacion: '2026-11-01', ...x });
const SERVICIOS = [{ nombre: 'Luz', monto: 92_400 }, { nombre: 'Agua', monto: 61_000 }, { nombre: 'Gas', monto: 38_000 }];
const factura = (x = {}) => reparto.repartoDeFactura({ empresa: 'EPM', marca: 'epm', total: 191_400, fecha: '2026-12-18', servicios: SERVICIOS, ...x });
const HOY = { fecha: '2026-12-22' };
const cuentas = (r, a = HOY) => reparto.cuentasDelReparto(r, a, S.cuentas);
const guardar = (r, a = HOY) => reparto.guardarReparto(r, { ...a, cuentas: S.cuentas }, () => 'foto');
const saldo = () => S.cuentas[0].saldo;
const deFijo = id => S.gastos.filter(g => g.compromisoId === id);
const como = () => JSON.stringify([S.cuentas, S.gastos.map(g => [g.compromisoId, g.monto, g.cuentaId, g.fecha]), S.compromisos.map(c => [c.id, c.monto, c.activo, c.dentroDe ?? null, c.reinicio ?? null]), S.config.facturas ?? {}]);

beforeEach(() => {
  vi.useFakeTimers({ now: new Date('2026-12-22T10:00:00') });
  S.config = {};
  S.ahorro = { fondoEmergencia: { activo: false } };
  S.categoriasPersonalizadas = [];
  S.cuentas = [{ id: 'n', nombre: 'Nequi', banco: 'Nequi', activa: true, saldo: 342_500 }];
  S.gastos = [];
  S.compromisos = [publico('luz', 'Luz', 89_000), publico('agu', 'Agua', 61_000)];
});
afterEach(() => vi.useRealTimers());

describe('serviciosDeLaFactura', () => {
  it('suma acueducto y alcantarillado como agua, y todo da el total', () => {
    const texto = 'EPM\nTotal Energía $92.400,00\nTotal Acueducto $41.000,00\nTotal Alcantarillado $20.000,00\nTotal Gas $38.000,00\nValor total a pagar $191.400';
    expect(serviciosDeLaFactura(texto, 191_400)).toEqual(SERVICIOS);
  });

  it('lo que no es un servicio queda como otros cobros', () => {
    const texto = 'Total Energía $92.400\nTotal Acueducto $61.000\nCuentas otras entidades $14.600\nValor total a pagar $168.000';
    expect(serviciosDeLaFactura(texto, 168_000).at(-1)).toEqual({ nombre: 'Otros cobros', monto: 14_600 });
  });

  it('si trae uno solo, o no cuadra, no adivina', () => {
    expect(serviciosDeLaFactura('Total Energía $92.400\nValor total a pagar $92.400', 92_400)).toEqual([]);
    expect(serviciosDeLaFactura('Total Energía $9.000\nTotal Gas $8.000', 191_400)).toEqual([]);
    expect(serviciosDeLaFactura('Total Energía $9.000\nTotal Gas $8.000', null)).toEqual([]);
  });
});

describe('a cuál pago fijo va', () => {
  it('reconoce cada servicio por su nombre', () => {
    expect(serviciosEn('Energía de la casa')).toEqual(['luz']);
    expect(serviciosEn('Agua y luz')).toHaveLength(2);
    expect(serviciosEn('Netflix')).toEqual([]);
  });

  it('con dos de luz, el del valor más parecido; el que reúne todo no es de uno solo', () => {
    const dos = [publico('a', 'Luz de la finca', 20_000), publico('b', 'Luz', 90_000), publico('c', 'EPM', 190_000, { marcaId: 'epm' })];
    expect(fijoDelServicio(SERVICIOS[0], dos).id).toBe('b');
    expect(fijoQueReune(dos, { marca: 'epm' }).id).toBe('c');
    expect(fijoQueReune(dos.slice(0, 2), { marca: 'epm' })).toBeNull();
  });
});

describe('repartir la factura', () => {
  it('la primera vez pregunta; paga cada fijo, crea el que falta y descuenta una sola vez', () => {
    const antes = como();
    const r = factura();
    expect(r.modo).toBe('');
    expect(r.partes.map(p => p.destino)).toEqual(['fijo', 'fijo', 'nuevo']);
    const { deshacer, titulo, queda } = guardar({ ...r, modo: 'repartir' });
    expect(saldo()).toBe(151_100);
    expect(titulo).toBe('Pagaste la luz, el agua y el gas');
    expect(queda).toContain('$151.100');
    expect(S.gastos.map(g => g.monto)).toEqual([92_400, 61_000, 38_000]);
    expect(new Set(S.gastos.map(g => g.cobro.id)).size).toBe(1);
    expect(S.gastos.every(g => g.adjuntoId === 'foto')).toBe(true);
    expect(S.compromisos.at(-1)).toMatchObject({ descripcion: 'Gas', categoria: 'Servicios públicos', monto: 38_000 });
    deshacer();
    expect(como()).toBe(antes);
  });

  it('la siguiente vez ya sabe cómo, y recuerda lo que era solo de una vez', () => {
    const r = factura();
    guardar(reparto.ponerDestino({ ...r, modo: 'repartir' }, r.partes[2].k, 'gasto'));
    expect(S.gastos.at(-1).compromisoId ?? null).toBeNull();
    const otra = factura({ fecha: '2027-01-18' });
    expect(otra).toMatchObject({ modo: 'repartir', recordado: true });
    expect(otra.partes[2].destino).toBe('gasto');
  });

  it('la misma factura no se suma dos veces', () => {
    guardar({ ...factura(), modo: 'repartir' });
    const { repetida } = cuentas(factura());
    expect(reparto.loQueTrajo(repetida)).toBe('la luz, el agua y el gas');
    expect(cuentas(factura({ fecha: '2027-01-18' })).repetida).toBeNull();
  });

  it('si ya había anotado la luz, cambia su valor y descuenta lo que falta', () => {
    pagarFijo({ id: 'luz', monto: 92_000, cuentaId: 'n', fecha: '2026-12-20' });
    const antes = como();
    const r = { ...factura(), modo: 'repartir' };
    expect(cuentas(r)).toMatchObject({ sale: 99_400, queda: 151_100, corto: 0 });
    expect(cuentas(r).reemplaza.get('luz')).toBe(92_000);
    const { deshacer } = guardar(r);
    expect(deFijo('luz').map(g => g.monto)).toEqual([92_400]);
    expect(saldo()).toBe(151_100);
    deshacer();
    expect(como()).toBe(antes);
  });

  it('dice cuánto falta en la cuenta', () => {
    S.cuentas[0].saldo = 100_000;
    expect(cuentas({ ...factura(), modo: 'repartir' }).corto).toBe(91_400);
  });
});

describe('guardarla como un solo pago', () => {
  const uno = () => guardar({ ...factura(), modo: 'uno' });

  it('la luz y el agua quedan dentro de EPM y no se suman dos veces', () => {
    const antes = como();
    const { deshacer, detalle } = uno();
    const epm = S.compromisos.at(-1);
    expect(deFijo(epm.id)).toMatchObject([{ monto: 191_400, servicios: SERVICIOS }]);
    expect(fijoPorId('luz')).toMatchObject({ activo: false, dentroDe: epm.id });
    expect(detalle).toBe('La luz y el agua están dentro de EPM.');
    expect(saldo()).toBe(151_100);
    deshacer();
    expect(como()).toBe(antes);
  });

  it('al borrar EPM vuelven a estar aparte, y lo de este mes no se debe', () => {
    uno();
    const antes = como();
    const volver = borrarFijo(S.compromisos.at(-1).id);
    expect(fijoPorId('luz')).toMatchObject({ activo: true, dentroDe: null, reinicio: '2027-01-01' });
    volver();
    expect(como()).toBe(antes);
  });

  it('si después la reparte, la luz y el agua vuelven y EPM se guarda', () => {
    uno();
    const epm = S.compromisos.at(-1).id;
    const r = factura({ fecha: '2027-01-18' });
    expect(r).toMatchObject({ modo: 'uno', unoId: epm });
    expect(r.partes[0].fijoId).toBe('luz');
    S.cuentas[0].saldo = 500_000;
    guardar({ ...r, modo: 'repartir' }, { fecha: '2027-01-20' });
    expect(fijoPorId('luz')).toMatchObject({ activo: true, dentroDe: null });
    expect(fijoPorId(epm).activo).toBe(false);
  });

  it('corregir la cuenta conserva lo que trae; corregir el valor, no', () => {
    S.cuentas.push({ id: 'b', nombre: 'Bancolombia', banco: 'Bancolombia', activa: true, saldo: 900_000 });
    guardar({ ...factura(), modo: 'uno' }, { ...HOY, cuentaId: 'n' });
    const r = corregirPago(S.gastos.at(-1).id, { cuentaId: 'b' });
    expect(S.gastos.at(-1)).toMatchObject({ cuentaId: 'b', servicios: SERVICIOS, cobro: { de: 'EPM' } });
    corregirPago(r.gastoId, { monto: 190_000 });
    expect(S.gastos.at(-1).servicios).toBeUndefined();
    expect(S.gastos.at(-1).cobro.de).toBe('EPM');
  });
});

describe('en el + de Fijos solo deja los valores (ADR 298)', () => {
  const valores = (r, a = HOY) => reparto.guardarReparto(r, { ...a, cuentas: S.cuentas }, () => 'foto', { soloValor: true });

  it('cada fijo queda con lo que llegó, el que falta se crea, y nada se paga', () => {
    const antes = como();
    const { deshacer, titulo, detalle } = valores({ ...factura(), modo: 'repartir' }, { ...HOY, diaPago: 28 });
    expect([S.gastos.length, saldo()]).toEqual([0, 342_500]);
    expect(fijoPorId('luz')).toMatchObject({ monto: 92_400, activo: true });
    expect(S.compromisos.at(-1)).toMatchObject({ descripcion: 'Gas', monto: 38_000, diaPago: 28 });
    expect([titulo, detalle]).toEqual(['Guardaste el valor de la luz, el agua y el gas', 'Cuando los pagues, márcalos con un toque.']);
    deshacer();
    expect(como()).toBe(antes);
  });

  it('como uno solo, la luz y el agua quedan dentro de EPM sin pagar', () => {
    const antes = como();
    const { deshacer } = valores({ ...factura(), modo: 'uno' });
    const epm = S.compromisos.at(-1);
    expect(epm).toMatchObject({ descripcion: 'EPM', monto: 191_400 });
    expect(fijoPorId('luz')).toMatchObject({ activo: false, dentroDe: epm.id });
    expect([S.gastos.length, saldo()]).toEqual([0, 342_500]);
    deshacer();
    expect(como()).toBe(antes);
  });

  it('lo que es solo de esta vez no queda en Fijos: se anota al pagar', () => {
    const r = factura();
    valores(reparto.ponerDestino({ ...r, modo: 'repartir' }, r.partes[2].k, 'gasto'));
    expect([S.gastos.length, S.compromisos.length]).toEqual([0, 2]);
  });

  it('guardar los valores no la da por guardada: después se puede pagar', () => {
    valores({ ...factura(), modo: 'repartir' });
    expect(cuentas(factura()).repetida).toBeNull();
  });
});

describe('cuando solo se sabe el total', () => {
  const total = () => reparto.repartoDelTotal({ empresa: 'EPM', marca: 'epm', total: 191_400, fecha: '2026-12-21', cuales: ['luz', 'agu'] });

  it('son varios si es bastante más de lo que llega en cualquiera', () => {
    expect(reparto.sonVarios(191_400, ['luz', 'agu'])).toBe(true);
    expect(reparto.sonVarios(92_000, ['luz', 'agu'])).toBe(false);
    expect(reparto.sonVarios(191_400, ['luz'])).toBe(false);
  });

  it('marcar pone lo de siempre, y no se guarda hasta repartir todo', () => {
    let r = total();
    for (const { k } of r.partes) r = reparto.marcar(r, k);
    expect(cuentas(r)).toMatchObject({ falta: 41_400, listo: false });
    r = reparto.ponerNuevo(r, '', { nombre: 'Gas', monto: 41_400, destino: 'nuevo' });
    expect(cuentas(r)).toMatchObject({ falta: 0, listo: true });
    guardar(r);
    expect(S.gastos).toHaveLength(3);
    expect(saldo()).toBe(151_100);
    expect(S.config.facturas).toBeUndefined();
  });

  it('nadie recibe más de lo que falta, y lo desmarcado vuelve a faltar', () => {
    let r = reparto.repartoDelTotal({ empresa: '', marca: null, total: 100_000, fecha: '2026-12-21', cuales: ['luz', 'agu'] });
    r = reparto.marcar(r, r.partes[0].k);
    r = reparto.marcar(r, r.partes[1].k);
    expect(r.partes.map(p => p.monto)).toEqual([89_000, 11_000]);
    r = reparto.marcar(r, r.partes[0].k);
    expect(reparto.faltaRepartir(r)).toBe(89_000);
    expect(reparto.maximoDe(r, r.partes[1].k)).toBe(100_000);
  });

  it('sugiere los servicios que todavía no están', () => {
    expect(reparto.nombresSugeridos(total())).toEqual(['Gas', 'Aseo', 'Teléfono']);
  });
});

describe('la foto', () => {
  it('es una sola: al quitarla se quita en todos, y se puede deshacer', () => {
    guardar({ ...factura(), modo: 'repartir' });
    const volver = reparto.ponerFoto(S.gastos[1], null);
    expect(S.gastos.map(g => g.adjuntoId)).toEqual([null, null, null]);
    volver();
    expect(S.gastos.map(g => g.adjuntoId)).toEqual(['foto', 'foto', 'foto']);
  });
});
