/**
 * arriendo.test.js - cuánto puede subir un arriendo de vivienda (ADR 295).
 *
 * Cubre:
 * - topeDelArriendo(): el valor más el IPC, en pesos enteros hacia abajo.
 * - ipcParaSubirEn(): el IPC del año anterior, o null si no ha salido.
 * - esArriendo() y mesDelContrato(): qué cuenta y de dónde sale el mes.
 * - aumentoDelArriendo(): la ventana alrededor de la fecha, el primer año,
 *   lo ya resuelto y la espera del IPC.
 */

import { describe, expect, it } from 'vitest';
import { IPC_ARRIENDO_POR_ANIO } from '../../modules/core/constants.js';
import {
  DIAS_ANTES, DIAS_DESPUES, aumentoDelArriendo, diaQueSeDice, esArriendo, ipcParaSubirEn, mesDelContrato, seCumple, topeDelArriendo,
} from '../../modules/infra/arriendo.js';

const fijo = (o = {}) => ({ id: 'a1', tipo: 'fijo', categoria: 'Arriendo', descripcion: 'Arriendo', monto: 1_350_000, diaPago: 15, frecuencia: 'Mensual', activo: true, ...o });

describe('topeDelArriendo()', () => {
  it('el caso de Laura: $1.350.000 con 5,1 % da $1.418.850', () => {
    expect(topeDelArriendo(1_350_000, 0.051)).toBe(1_418_850);
  });

  it('redondea hacia abajo: nunca pasa de lo que permite la ley', () => {
    expect(topeDelArriendo(999_999, 0.051)).toBe(1_050_998);
    expect(topeDelArriendo(0, 0.051)).toBe(0);
  });
});

describe('ipcParaSubirEn()', () => {
  it('un arriendo que sube en 2026 usa el IPC de 2025', () => {
    expect(ipcParaSubirEn(2026)).toBe(IPC_ARRIENDO_POR_ANIO[2025]);
    expect(IPC_ARRIENDO_POR_ANIO[2025]).toBe(0.051);
  });

  it('sin la cifra del año anterior, null', () => {
    expect(ipcParaSubirEn(1990)).toBeNull();
  });
});

describe('esArriendo() y mesDelContrato()', () => {
  it('solo el arriendo de vivienda, activo y en pesos', () => {
    expect(esArriendo(fijo())).toBe(true);
    expect(esArriendo({ categoria: 'Arriendo', monto: 900_000, activo: true })).toBe(true); // un ingreso
    expect(esArriendo(fijo({ noEsVivienda: true }))).toBe(false);
    expect(esArriendo(fijo({ activo: false }))).toBe(false);
    expect(esArriendo(fijo({ moneda: 'USD' }))).toBe(false);
    expect(esArriendo(fijo({ categoria: 'Internet y TV' }))).toBe(false);
    expect(esArriendo(fijo({ tipo: 'deuda-entidad' }))).toBe(false);
    // Lo que se anota como arriendo y no es vivienda: el nombre lo dice.
    expect(['Administración', 'Arriendo del local', 'Oficina centro', 'Parqueadero'].map(descripcion => esArriendo(fijo({ descripcion })))).toEqual([false, false, false, false]);
    expect(esArriendo(fijo({ descripcion: 'Arriendo apartamento' }))).toBe(true);
  });

  it('el mes que dijo la persona manda sobre el del primer pago', () => {
    expect(mesDelContrato(fijo())).toBeNull();
    expect(mesDelContrato(fijo({ fechaInicio: '2025-02-15' }))).toBe('2025-02');
    expect(mesDelContrato(fijo({ fechaInicio: '2025-02-15', contratoDesde: '2024-08' }))).toBe('2024-08');
    expect(seCumple(fijo({ contratoDesde: '2024-08', diaPago: 5 }))).toEqual({ mes: 8, dia: 5 });
    expect(diaQueSeDice({ mes: 2, dia: 30 })).toBe(28);
    expect(diaQueSeDice({ mes: 4, dia: 31 })).toBe(30);
  });
});

describe('aumentoDelArriendo()', () => {
  const laura = fijo({ fechaInicio: '2025-02-15' });

  it(`sale ${DIAS_ANTES} días antes y sigue ${DIAS_DESPUES} después`, () => {
    expect(aumentoDelArriendo(laura, '2026-01-16')).toMatchObject({ fecha: '2026-02-15', anio: 2026, monto: 1_350_000 });
    expect(aumentoDelArriendo(laura, '2026-01-15')).toBeNull();
    expect(aumentoDelArriendo(laura, '2026-03-17')).toMatchObject({ fecha: '2026-02-15' });
    expect(aumentoDelArriendo(laura, '2026-03-18')).toBeNull();
  });

  it('con el IPC publicado, dice el tope', () => {
    expect(aumentoDelArriendo(laura, '2026-02-01')).toMatchObject({ ipc: 0.051, tope: 1_418_850 });
  });

  it('antes de que salga el IPC, lo espera sin inventar una cifra', () => {
    const enero = fijo({ fechaInicio: '2025-01-20', diaPago: 20 });
    expect(aumentoDelArriendo(enero, '2026-12-24')).toEqual({ fecha: '2027-01-20', anio: 2027, ipc: null, tope: null, base: 1_350_000, monto: 1_350_000, yaCambio: false });
  });

  it('el primer aumento llega al cumplir doce meses', () => {
    expect(aumentoDelArriendo(fijo({ fechaInicio: '2026-02-15' }), '2026-02-10')).toBeNull();
  });

  it('lo resuelto ese año ya no sale; el año siguiente, sí', () => {
    expect(aumentoDelArriendo(fijo({ fechaInicio: '2025-02-15', aumentoRevisado: 2026 }), '2026-02-01')).toBeNull();
    expect(aumentoDelArriendo(fijo({ fechaInicio: '2025-02-15', aumentoRevisado: 2025 }), '2026-02-01')).not.toBeNull();
  });

  it('el tope sale del valor de antes: si ya lo cambiaron, no crece con él', () => {
    const subido = fijo({ fechaInicio: '2025-02-15', monto: 1_418_850 });
    const antes = fecha => (fecha === '2026-02-15' ? 1_350_000 : null);
    expect(aumentoDelArriendo(subido, '2026-02-01', { valorDeAntes: antes })).toMatchObject({ base: 1_350_000, tope: 1_418_850, yaCambio: true });
    expect(aumentoDelArriendo(subido, '2026-02-01')).toMatchObject({ base: 1_418_850, yaCambio: false });
  });

  it('el día 31 en un mes corto cae el último día', () => {
    expect(aumentoDelArriendo(fijo({ contratoDesde: '2024-02', diaPago: 31 }), '2026-02-10')).toMatchObject({ fecha: '2026-02-28' });
  });

  it('cruza el año: diciembre mira el aumento de enero', () => {
    expect(aumentoDelArriendo(fijo({ contratoDesde: '2024-01', diaPago: 5 }), '2026-12-20')).toMatchObject({ fecha: '2027-01-05', anio: 2027 });
  });

  it('sin el mes del contrato, o si no es vivienda, nada', () => {
    expect(aumentoDelArriendo(fijo(), '2026-02-01')).toBeNull();
    expect(aumentoDelArriendo(fijo({ fechaInicio: '2025-02-15', noEsVivienda: true }), '2026-02-01')).toBeNull();
  });
});
