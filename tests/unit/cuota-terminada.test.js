/**
 * cuota-terminada.test.js - la compra a cuotas que terminas de pagar
 * (CUO.2, ADR 247).
 *
 * Cubre:
 * - compraTerminada(): desde el mes que sigue a la última cuota.
 * - cuotasPorBajar(): solo las pagadas, sin marca y desde el mes anterior a
 *   `cuotasAlDiaDesde`.
 * - efectoEnCuotaMensual() y deltasPorEdicionEnCuotaMensual(): una compra ya
 *   marcada no vuelve a restar al borrarla ni al editarla.
 * - El aviso `cuota-terminada`: una semana, severidad baja, en Novedades.
 */

import { describe, it, expect } from 'vitest';
import {
  compraTerminada, cuotasPorBajar, efectoEnCuotaMensual, deltasPorEdicionEnCuotaMensual,
} from '../../modules/dominio/gastos/logic.js';
import {
  recolectarAvisos, avisosQueInterrumpen, DIAS_CUOTA_TERMINADA, TIPOS_AVISO,
} from '../../modules/infra/avisos.js';
import { esNovedad, gruposNovedades, contenidoGrupo } from '../../modules/ui/atencion-hoy.js';

const visa = { id: 'tc1', descripcion: 'Visa', tipo: 'deuda', cuotaMensual: 200_000 };

// Comprada en junio a 6 cuotas: la primera en julio, la última en diciembre.
const nevera = (o = {}) => ({
  id: 'g1', fecha: '2026-06-10', monto: 1_200_000, cuotas: 6, consumoTC: true,
  compromisoId: 'tc1', nota: 'Nevera', categoria: 'Hogar', ...o,
});

describe('compraTerminada()', () => {
  it('la compra está pagada desde el mes que sigue a la última cuota', () => {
    expect(compraTerminada(nevera(), '2026-12-31')).toBe(false);
    expect(compraTerminada(nevera(), '2027-01-01')).toBe(true);
  });

  it('un pago único, un gasto sin tarjeta o una fecha rota no cuentan', () => {
    expect(compraTerminada(nevera({ cuotas: 1 }), '2027-05-01')).toBe(false);
    expect(compraTerminada(nevera({ consumoTC: false }), '2027-05-01')).toBe(false);
    expect(compraTerminada(nevera({ fecha: 'ayer' }), '2027-05-01')).toBe(false);
    expect(compraTerminada(null, '2027-05-01')).toBe(false);
  });
});

describe('cuotasPorBajar()', () => {
  it('devuelve la compra pagada con lo que suma a la cuota', () => {
    const r = cuotasPorBajar([nevera()], '2027-01-03', '2027-01');
    expect(r).toHaveLength(1);
    expect(r[0]).toMatchObject({ compromisoId: 'tc1', valorCuota: 200_000 });
  });

  it('no repite una compra ya marcada', () => {
    expect(cuotasPorBajar([nevera({ cuotaTerminada: '2027-01-03' })], '2027-02-01', '2027-01')).toEqual([]);
  });

  it('la primera vez no toca lo que terminó antes del mes anterior', () => {
    // Última cuota en diciembre: entra si Finko empezó en enero, no en febrero.
    expect(cuotasPorBajar([nevera()], '2027-02-05', '2027-01')).toHaveLength(1);
    expect(cuotasPorBajar([nevera()], '2027-02-05', '2027-02')).toEqual([]);
  });

  it('sin mes de inicio no baja nada', () => {
    expect(cuotasPorBajar([nevera()], '2027-01-03', null)).toEqual([]);
  });
});

describe('la marca deja la compra fuera de la cuota', () => {
  it('efectoEnCuotaMensual es 0 con la marca', () => {
    expect(efectoEnCuotaMensual(nevera())).toBe(200_000);
    expect(efectoEnCuotaMensual(nevera({ cuotaTerminada: '2027-01-03' }))).toBe(0);
  });

  it('borrar una compra ya pagada no vuelve a bajar la cuota', () => {
    expect(deltasPorEdicionEnCuotaMensual(nevera({ cuotaTerminada: '2027-01-03' }), null)).toEqual({});
  });

  it('si la edición la deja sin pagar (sin marca), vuelve a sumar', () => {
    expect(deltasPorEdicionEnCuotaMensual(nevera({ cuotaTerminada: '2027-01-03' }), nevera({ cuotas: 12, cuotaTerminada: null })))
      .toEqual({ tc1: 100_000 });
  });
});

describe('el aviso cuota-terminada', () => {
  const avisos = (hoyISO, g = nevera({ cuotaTerminada: '2027-01-03' })) =>
    recolectarAvisos({ compromisos: [{ ...visa, cuotaMensual: 0 }], gastos: [g], hoyISO })
      .filter(a => a.tipo === 'cuota-terminada');

  it('es un tipo del motor', () => {
    expect(TIPOS_AVISO).toContain('cuota-terminada');
  });

  it('dura una semana desde que bajó la cuota', () => {
    expect(avisos('2027-01-03')).toHaveLength(1);
    expect(avisos(`2027-01-${String(3 + DIAS_CUOTA_TERMINADA).padStart(2, '0')}`)).toHaveLength(1);
    expect(avisos(`2027-01-${String(4 + DIAS_CUOTA_TERMINADA).padStart(2, '0')}`)).toHaveLength(0);
  });

  it('dice la compra, lo que bajó y la tarjeta, y nunca interrumpe', () => {
    const [a] = avisos('2027-01-04');
    expect(a).toMatchObject({ nombre: 'Nevera', monto: 200_000, severidad: 'baja', seccion: 'compromisos' });
    expect(a.extra).toMatchObject({ tarjeta: 'Visa', cuotas: 6, cuotaNueva: 0 });
    expect(avisosQueInterrumpen([a])).toEqual([]);
  });

  it('la marca con la fecha de la compra (registrada ya pagada) no avisa', () => {
    expect(avisos('2027-01-04', nevera({ cuotaTerminada: '2026-06-10' }))).toEqual([]);
  });

  it('va a Novedades con su copy', () => {
    const lista = avisos('2027-01-04');
    expect(esNovedad(lista[0])).toBe(true);
    const [grupo] = gruposNovedades(lista);
    const c = contenidoGrupo(grupo);
    expect(c.titulo).toBe('Terminaste de pagar Nevera');
    expect(c.detalle).toContain('La cuota de Visa bajó');
    expect(c.cta.href).toBe('#deudas');
  });
});
