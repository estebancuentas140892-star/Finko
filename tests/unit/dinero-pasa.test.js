import { afterEach, describe, expect, it } from 'vitest';
import { S } from '../../modules/core/state.js';
import { loQuePaso } from '../../modules/ui/dinero-pasa.js';

const cuentas = [
  { id: 'a', nombre: 'Bancolombia', banco: 'Bancolombia', saldo: 799200 },
  { id: 'b', nombre: '<b>Mi Nequi</b>', banco: 'Nequi', saldo: 500000 },
  { id: 'e', nombre: 'Efectivo', banco: 'Efectivo', saldo: 230000 },
  { id: 'g', nombre: 'Guardado', banco: 'Efectivo', saldo: 0 },
];
const t = (cuentaOrigenId, cuentaDestinoId, mas = {}) => ({ id: 't', cuentaOrigenId, cuentaDestinoId, monto: 200000, ...mas });

describe('loQuePaso (ADR 368)', () => {
  const antes = S.config.ocultarSaldo;
  afterEach(() => { S.config.ocultarSaldo = antes; });

  it('entre dos bancos: el dinero cruza y dice cómo quedó cada uno', () => {
    const r = loQuePaso(t('a', 'b', { costoGMF: 800, comision: 1500 }), cuentas);
    expect(r.titulo).toBe('Pasaste $200.000 a <b>Mi Nequi</b>');
    expect(r.detalle).toEqual(['El banco te cobró $1.500', 'Pagaste $800 de 4x1000']);
    expect(r.cifras.map(c => c.valor)).toEqual(['$799.200', '$500.000']);
    expect(r.escena).toContain('escena--cruza');
    expect(r.escena).not.toContain('<b>Mi');
  });

  it('del banco al efectivo es un retiro; llevar efectivo al banco, no', () => {
    const r = loQuePaso(t('a', 'e', { comision: 7200 }), cuentas);
    expect(r.titulo).toBe('Retiraste $200.000');
    expect(r.detalle).toEqual(['El cajero te cobró $7.200']);
    expect(r.cifras[1].texto).toBe('Tienes en efectivo');
    expect(r.escena).toContain('escena--cajero');
    expect(loQuePaso(t('e', 'a'), cuentas).escena).toContain('escena--cruza');
    expect(loQuePaso(t('e', 'g'), cuentas).escena).toContain('escena--cruza');
  });

  it('con el ojo cerrado no dice cuánto queda, y la escena sigue', () => {
    S.config.ocultarSaldo = true;
    const r = loQuePaso(t('a', 'e'), cuentas);
    expect(r.cifras).toEqual([]);
    expect(r.escena).toContain('escena--cajero');
  });

  it('sin una de las cuentas no dice nada', () => {
    expect(loQuePaso(t('a', 'x'), cuentas)).toBeNull();
  });
});
