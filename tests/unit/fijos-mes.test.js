/**
 * fijos-mes.test.js - las cuentas de Fijos en el teléfono (ADR 277): qué falta
 * y qué se pagó en un mes, las cuotas, lo que cambia y otra fecha de pago.
 */

import { describe, it, expect } from 'vitest';
import { cambiaElValor, cambiosDeCuando, cuotaDe, esEstimado, fijosDelMes, fondoQueUsa, mesesQueToca, pagosHechos, promedioDePagos, situacionDelPago } from '../../modules/dominio/compromisos/logic/fijos-mes.js';
import { cadaCuanto, conArticulo, cuandoSePaga, cuandoToca, fechaLarga, puedenCambiar } from '../../modules/dominio/compromisos/fijos-textos.js';

const HOY = '2026-12-22';
const fijo = (id, descripcion, monto, diaPago, x = {}) => ({ id, tipo: 'fijo', descripcion, monto, diaPago, frecuencia: 'Mensual', activo: true, fechaCreacion: '2026-12-01', ...x });
const pago = (id, compromisoId, monto, fecha, x = {}) => ({ id, compromisoId, monto, fecha, cuentaId: 'a', ...x });

const ARRIENDO = fijo('arr', 'Arriendo', 1_350_000, 26);
const GYM = fijo('gym', 'Gimnasio', 99_000, 15);
const LUZ = fijo('luz', 'Luz', 89_000, 5, { categoria: 'Servicios públicos', fechaCreacion: '2026-10-01' });
const SOAT = fijo('soa', 'SOAT', 380_000, 14, { frecuencia: 'Anual', fechaInicio: '2026-08-14', fechaCreacion: '2026-08-01' });
const NEVERA = fijo('nev', 'Nevera', 96_500, 18, { fechaInicio: '2026-06-18', fechaFin: '2027-05-18', cuotasTotal: 12, fechaCreacion: '2026-06-01' });
const PAGOS_LUZ = [pago('l1', 'luz', 88_500, '2026-10-05'), pago('l2', 'luz', 91_200, '2026-11-05'), pago('l3', 'luz', 87_300, '2026-12-05')];
const PAGOS_NEVERA = ['06', '07', '08', '09', '10', '11', '12'].map(m => pago(`n${m}`, 'nev', 96_500, `2026-${m}-18`));

const mes = (compromisos, gastos = [], prefijoMes = '2026-12') => fijosDelMes({ compromisos, gastos, prefijoMes, hoyISO: HOY });
const ids = lista => lista.map(x => x.id);

describe('fijosDelMes', () => {
  it('separa lo vencido, lo de esta semana, lo pagado y lo que no toca, y suma lo que falta', () => {
    const m = mes([ARRIENDO, GYM, LUZ, SOAT], [...PAGOS_LUZ, pago('s', 'soa', 380_000, '2026-08-14')]);
    expect(ids(m.vencidos)).toEqual(['gym']);
    expect(ids(m.semana)).toEqual(['arr']);
    expect(ids(m.pagados)).toEqual(['luz']);
    expect(m.noTocan).toMatchObject([{ id: 'soa', fecha: '2027-08-14' }]);
    expect(m).toMatchObject({ falta: 1_449_000, pagado: 87_300, cuantos: 3, hechos: 1 });
  });

  it('de lo que cambia dice la diferencia con el pago anterior', () => {
    expect(mes([LUZ], PAGOS_LUZ).pagados[0].diferencia).toEqual({ monto: -3_900, mes: '2026-11' });
  });

  it('en otro mes solo cuenta lo de ese mes', () => {
    const m = mes([ARRIENDO, GYM], [], '2027-01');
    expect(m.momento).toBe('despues');
    expect(m.cuantos).toBe(2);
    expect(m.vencidos).toEqual([]);
  });

  it('uno en pausa no suma y uno borrado de la lista activa conserva su pago', () => {
    const m = mes([{ ...GYM, pausas: [{ desde: '2026-12-01', hasta: null }] }, { ...LUZ, activo: false }], PAGOS_LUZ);
    expect(ids(m.pausados)).toEqual(['gym']);
    expect(m.falta).toBe(0);
    expect(ids(m.pagados)).toEqual(['luz']);
  });
});

describe('un pago', () => {
  const s = (c, gastos = []) => situacionDelPago(c, gastos, { hoyISO: HOY });

  it('dice si falta, si está vencido, si se pagó y cuándo vuelve', () => {
    expect(s(ARRIENDO)).toMatchObject({ estado: 'falta', fecha: '2026-12-26', monto: 1_350_000 });
    expect(s(GYM)).toMatchObject({ estado: 'vencido', fecha: '2026-12-15' });
    expect(s(LUZ, PAGOS_LUZ)).toMatchObject({ estado: 'pagado', monto: 87_300, vuelve: '2027-01-05' });
    expect(s(SOAT, [pago('s', 'soa', 380_000, '2026-08-14')])).toMatchObject({ estado: 'no-toca', vuelve: '2027-08-14' });
  });

  it('una compra a cuotas sabe en cuál va', () => {
    expect(s(NEVERA, PAGOS_NEVERA).cuota).toEqual({ n: 7, total: 12 });
    expect(cuotaDe(NEVERA, '2027-05-18')).toEqual({ n: 12, total: 12 });
    expect(cuotaDe(ARRIENDO, '2026-12-26')).toBeNull();
  });

  it('un pago repartido entre dos cuentas es uno solo', () => {
    const partes = [pago('a', 'arr', 1_000_000, '2026-12-20', { operacionId: 'op' }), pago('b', 'arr', 350_000, '2026-12-20', { operacionId: 'op', cuentaId: 'b' })];
    expect(pagosHechos(ARRIENDO, partes)).toMatchObject([{ monto: 1_350_000, partes: 2 }]);
  });

  it('lo que suele llegar es el promedio de los últimos tres pagos', () => {
    expect(promedioDePagos(pagosHechos(LUZ, [pago('l0', 'luz', 500_000, '2026-09-05'), ...PAGOS_LUZ]))).toBe(89_000);
    expect(promedioDePagos([])).toBeNull();
  });
});

describe('cómo es el pago', () => {
  it('los servicios cambian; lo que la persona diga gana', () => {
    expect(cambiaElValor(LUZ)).toBe(true);
    expect(cambiaElValor(ARRIENDO)).toBe(false);
    expect(cambiaElValor({ ...LUZ, montoVariable: false })).toBe(false);
  });

  it('deja de ser un estimado cuando ya se sabe cuánto llegó', () => {
    expect(esEstimado(LUZ, '2027-01-05')).toBe(true);
    expect(esEstimado({ ...LUZ, valorDe: '2027-01-05' }, '2027-01-05')).toBe(false);
  });

  it('los meses en que toca uno de cada dos meses', () => {
    expect(mesesQueToca(fijo('agu', 'Agua', 61_000, 20, { frecuencia: 'Bimestral', fechaInicio: '2026-11-20' }), HOY)).toEqual([0, 2, 4, 6, 8, 10]);
  });

  it('lo que usa del fondo es lo que lo libre no alcanza', () => {
    expect(fondoQueUsa(1_350_000, { libre: 907_500, guardado: 2_400_000 })).toEqual({ usa: 442_500, libre: 907_500, queda: 1_957_500 });
    expect(fondoQueUsa(100_000, { libre: 907_500, guardado: 2_400_000 })).toBeNull();
  });
});

describe('cambiosDeCuando', () => {
  const con = { gastos: [], hoyISO: HOY };
  it('otro día del mes no toca cada cuánto', () => {
    expect(cambiosDeCuando(ARRIENDO, { frecuencia: 'Mensual', dia: 28 }, con)).toEqual({ cambios: { diaPago: 28 } });
  });
  it('cada año guarda el mes en que vuelve', () => {
    expect(cambiosDeCuando(ARRIENDO, { frecuencia: 'Anual', dia: 14, mes: '2027-08' }, con).cambios).toMatchObject({ frecuencia: 'Anual', diaPago: 14, fechaInicio: '2027-08-14' });
  });
  it('con un pago vencido no cambia cada cuánto', () => {
    expect(cambiosDeCuando(GYM, { frecuencia: 'Bimestral', dia: 15, mes: '2027-01' }, con).error).toContain('pago vencido');
  });
});

describe('cómo se dice', () => {
  it.each([['Arriendo', 'el arriendo'], ['Luz', 'la luz'], ['Netflix', 'Netflix'], ['SOAT', 'el SOAT']])('%s: %s', (nombre, dicho) => { expect(conArticulo(nombre)).toBe(dicho); });

  it('cuándo toca y cada cuánto', () => {
    expect(['2026-12-22', '2026-12-23', '2026-12-26', '2026-12-21', '2026-12-15', '2026-11-30'].map(x => cuandoToca(x, HOY)))
      .toEqual(['Hoy', 'Mañana', 'En 4 días', 'Venció ayer', 'Venció el martes 15', 'Venció el 30 de noviembre']);
    expect(cuandoSePaga(SOAT, '2027-08-14')).toBe('Cada año, el 14 de agosto');
    expect(cadaCuanto({ frecuencia: 'Bimestral' })).toBe('Cada 2 meses');
    expect(fechaLarga('2028-01-05', HOY)).toBe('5 de enero de 2028');
  });

  it('nombra los que pueden cambiar', () => {
    expect(puedenCambiar([LUZ, fijo('a', 'Agua', 1, 1)])).toBe('La luz y el agua pueden cambiar.');
    expect(puedenCambiar([LUZ])).toBe('La luz puede cambiar.');
  });
});
