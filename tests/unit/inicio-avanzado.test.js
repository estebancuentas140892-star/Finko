/**
 * inicio-avanzado.test.js - patrimonio, indicadores y cuentas de Avanzado en
 * Inicio (INI.9c, ADR 270 D10).
 */
import { describe, expect, it } from 'vitest';
import { balanceDeInicio, htmlCuentasAvanzado, htmlIndicadores, htmlPatrimonio, indicadoresDeInicio } from '../../modules/ui/inicio-avanzado.js';
import { calcularActivos, calcularPasivos } from '../../modules/dominio/analisis/logic.js';

const cuenta = (id, saldo, banco = 'Bancolombia') => ({ id, nombre: id, banco, saldo, activa: true });
const deuda = (id, saldoTotal, x = {}) => ({ id, tipo: 'deuda-entidad', categoria: 'Libre inversión', descripcion: id, saldoTotal, cuotaMensual: 1, activo: true, ...x });
const DANIEL = {
  cuentas: [cuenta('a', 5000000), cuenta('b', 2150000, 'Davivienda')],
  inversiones: [{ id: 'v', tipo: 'CDT', nombre: 'CDT', monto: 5000000 }],
  personales: [{ id: 'x', persona: 'Camilo', monto: 700000, pagado: 0, cuentaId: 'a', liquidado: false }],
  compromisos: [deuda('Crédito', 8000000), deuda('Visa', 1450000, { categoria: 'Tarjeta de crédito' })],
};

describe('el balance', () => {
  it('suma lo mismo que Análisis y cada columna cuadra con su total', () => {
    const b = balanceDeInicio(DANIEL);
    expect(b).toMatchObject({ tienes: 12850000, debes: 9450000, patrimonio: 3400000, falta: null });
    expect(b.tienes).toBe(calcularActivos(DANIEL.cuentas, [], [], DANIEL.inversiones, DANIEL.personales).total);
    expect(b.debes).toBe(calcularPasivos(DANIEL.compromisos).total);
    const suma = l => l.reduce((s, x) => s + x.monto, 0);
    expect(suma(b.activos)).toBe(b.tienes);
    expect(suma(b.deudas)).toBe(b.debes);
    expect(b.activos.map(x => x.nombre)).toEqual(['Disponible en cuentas', 'CDT', 'Te deben']);
    expect(b.deudas.map(x => x.nombre)).toEqual(['Crédito', 'Tarjeta']);
  });
  it('sin el total de una deuda no dice el patrimonio: dice qué falta', () => {
    const b = balanceDeInicio({ ...DANIEL, compromisos: [deuda('Davivienda', 0)] });
    const html = htmlPatrimonio(b, { oculto: false });
    expect(html).toContain('Cuánto debes en total en Davivienda');
    expect(html).toContain('data-id="Davivienda"');
    expect(html).not.toContain('$');
    expect(indicadoresDeInicio({ balance: b, dinero: { total: 1, guardado: 0 }, gastoMes: 0, dia: 1 }).map(i => i.nombre)).toEqual(['En inversión']);
  });
  it('quien debe más de lo que tiene ve cuánto le falta', () => {
    const html = htmlPatrimonio(balanceDeInicio({ cuentas: [cuenta('a', 1000000)], compromisos: [deuda('d', 3000000)] }), { oculto: false });
    expect(html).toContain('-$2.000.000');
    expect(html).toContain('Te falta');
  });
  it('solo con cuentas no repite el disponible en columnas; oculto no dice montos', () => {
    expect(htmlPatrimonio(balanceDeInicio({ cuentas: [cuenta('a', 1)] }), { oculto: false })).not.toContain('ini-balance');
    const html = htmlPatrimonio(balanceDeInicio(DANIEL), { oculto: true });
    expect(html).not.toMatch(/\d\.\d/);
    expect(html).not.toContain('ini-balance');
  });
});

describe('los indicadores', () => {
  const de = (x) => indicadoresDeInicio({ balance: balanceDeInicio(DANIEL), dinero: { total: 7150000, guardado: 0 }, gastoMes: 0, dia: 22, ...x });
  it('los del diseño', () => {
    expect(de().map(i => [i.nombre, i.valor])).toEqual([
      ['Nivel de deuda', '74 %'], ['Cobertura', '76 %'], ['En inversión', '39 %'], ['Peso de los créditos', '85 %'],
    ]);
  });
  it('el gasto, el límite y lo guardado, si los hay; seis como mucho', () => {
    const limite = { nombre: 'Restaurantes', monto: 186000, extra: { asignado: 150000 } };
    const l = de({ gastoMes: 1286700, limite, dinero: { total: 3307500, guardado: 2400000 } });
    expect(l).toHaveLength(6);
    expect(l[0]).toMatchObject({ valor: '$1.286.700', nota: 'Promedio diario: $58.486' });
    expect(l[1]).toMatchObject({ valor: '124 %', nota: 'De su límite: $36.000 de más' });
    expect(l[4]).toMatchObject({ nombre: 'Parte guardada', valor: '73 %' });
  });
  it('una deuda muy grande se dice en veces', () => {
    const balance = balanceDeInicio({ cuentas: [cuenta('a', 1000000)], compromisos: [deuda('d', 36000000)] });
    expect(de({ balance })[0].valor).toBe('36 veces');
  });
  it('sin nada que decir no hay bloque, y el nombre va escapado', () => {
    expect(htmlIndicadores([])).toBe('');
    expect(htmlIndicadores([{ nombre: '<b>', valor: '1', nota: '', href: '#x' }])).toContain('&lt;b&gt;');
  });
});

describe('las cuentas', () => {
  it('de mayor a menor, con su parte y la que guarda el fondo', () => {
    const html = htmlCuentasAvanzado([cuenta('b', 25), cuenta('a', 75)], { oculto: false, conFondo: 'b' });
    expect(html.indexOf('75 %')).toBeLessThan(html.indexOf('25 %'));
    expect(html).toContain('Con tu fondo');
  });
  it('oculto no dice ni montos ni partes; de más de seis lleva a Mis cuentas', () => {
    const muchas = Array.from({ length: 8 }, (_, i) => cuenta(`c${i}`, 1000 * (i + 1)));
    expect(htmlCuentasAvanzado(muchas, { oculto: true })).not.toContain('%');
    expect(htmlCuentasAvanzado(muchas, { oculto: false })).toContain('Ver 2 más');
  });
});
