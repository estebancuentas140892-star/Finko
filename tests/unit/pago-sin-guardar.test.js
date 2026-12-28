/**
 * pago-sin-guardar.test.js - el pago que no cupo en el celular (ADR 377 D1).
 */

import { describe, test, expect, vi, beforeEach, afterEach } from 'vitest';
import { S } from '../../modules/core/state.js';
import { save } from '../../modules/core/storage.js';
import { aplicarPagosCompromisos } from '../../modules/infra/pago-compromiso.js';
import { comprobarGuardado, recordarDinero } from '../../modules/infra/guardado.js';
import { conPagoSinGuardar, htmlPagoSinGuardar } from '../../modules/ui/pago-sin-guardar.js';
import { htmlGrupos } from '../../modules/ui/inicio-grupos.js';

const pago = (id, mas = {}) => ({
  clave: `pago:${id}`, parte: 'fijos', que: id, monto: 90_000,
  botones: [{ texto: 'Ver', accion: 'fijo-ver' }, { texto: 'Ya lo pagué', accion: 'inicio-pagar-uno', hace: 'listo' }], ...mas,
});
const grupos = () => [
  { id: 'urgente', nombre: 'Urgente', icono: 'sello-urgente', para: '', cosas: [pago('arriendo'), pago('luz')], quedan: 2 },
  { id: 'consejos', nombre: 'Consejos', icono: 'sello-consejos', para: '', cosas: [{ ...pago('x'), clave: 'consejo:x' }], quedan: 1 },
];

describe('comprobarGuardado()', () => {
  let cabe;
  beforeEach(() => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.stubGlobal('localStorage', { getItem: () => null, setItem: (_, v) => { if (v.length > cabe) throw new DOMException('quota', 'QuotaExceededError'); }, removeItem: () => {}, clear: () => {} });
    S.gastos = [];
  });
  afterEach(() => { cabe = Infinity; vi.unstubAllGlobals(); vi.restoreAllMocks(); S.gastos = []; });

  const pagar = () => { S.gastos = [{ id: 'g1', nota: 'x'.repeat(5_000) }]; save(); };
  const deshacer = vi.fn(() => { S.gastos = []; save(); });

  test('si cupo, no deshace nada', () => {
    cabe = Infinity;
    deshacer.mockClear();
    pagar();
    expect(comprobarGuardado(deshacer)).toEqual({ ok: true });
    expect(deshacer).not.toHaveBeenCalled();
    expect(S.gastos).toHaveLength(1);
  });

  test('si no cupo, deshace y dice que lo demás sigue guardado', () => {
    cabe = Infinity;
    comprobarGuardado(() => {});
    cabe = JSON.stringify(S).length + 1_000;
    pagar();
    expect(comprobarGuardado(deshacer)).toEqual({ ok: false, lodemas: true });
    expect(S.gastos).toEqual([]);
  });

  test('si ni lo de antes cabe, no promete que está guardado', () => {
    cabe = 0;
    pagar();
    expect(comprobarGuardado(deshacer)).toEqual({ ok: false, lodemas: false });
    expect(htmlPagoSinGuardar({ lodemas: false })).not.toContain('sigue guardado');
    expect(htmlPagoSinGuardar({ lodemas: true })).toContain('Todo lo demás sigue guardado.');
  });
});

describe('recordarDinero()', () => {
  test('devuelve los saldos, la deuda y los registros, aunque se pague de más', () => {
    S.gastos = [{ id: 'g0', monto: 1 }];
    S.ingresosPuntuales = [{ id: 'i0', monto: 1 }];
    S.cuentas = [{ id: 'c1', saldo: 100_000 }];
    S.compromisos = [{ id: 'd1', descripcion: 'Prueba', tipo: 'deuda-personal', saldoTotal: 9_000, cuotaMensual: 9_000, monto: 9_000 }];
    const antes = JSON.stringify([S.gastos, S.ingresosPuntuales, S.cuentas, S.compromisos]);
    const deshacer = recordarDinero();
    aplicarPagosCompromisos([{ comp: S.compromisos[0], fecha: '2026-08-13', partes: [{ cuentaId: 'c1', monto: 20_000 }] }]);
    S.ingresosPuntuales.push({ id: 'i1', monto: 5 });
    expect(S.compromisos[0].saldoTotal).toBe(0);
    expect(S.cuentas[0].saldo).toBe(80_000);
    deshacer();
    expect(JSON.stringify([S.gastos, S.ingresosPuntuales, S.cuentas, S.compromisos])).toBe(antes);
    S.gastos = []; S.ingresosPuntuales = []; S.cuentas = []; S.compromisos = [];
  });
});

describe('conPagoSinGuardar()', () => {
  test('pasa de primero en su grupo y su botón lo intenta otra vez', () => {
    const [urgente, consejos] = conPagoSinGuardar(grupos(), 'luz');
    expect(urgente.cosas.map(c => c.clave)).toEqual(['pago:luz', 'pago:arriendo']);
    expect(urgente.cosas[0].botones.map(b => b.texto)).toEqual(['Ver', 'Intentar otra vez']);
    expect(urgente.cosas[1].botones.at(-1).texto).toBe('Ya lo pagué');
    expect(consejos.cosas).toHaveLength(1);
  });

  test('sin ninguno, todo queda igual', () => {
    expect(conPagoSinGuardar(grupos(), undefined)).toEqual(grupos());
  });

  test('el cuadro va encima de los grupos', () => {
    const html = htmlGrupos(conPagoSinGuardar(grupos(), 'luz'), { oculto: false, aviso: htmlPagoSinGuardar({ lodemas: true }) });
    expect(html.indexOf('No se guardó el pago')).toBeLessThan(html.indexOf('gru-marco'));
    expect(html).toContain('data-action="pago-reintentar"');
    expect(html).toContain('#i-boton-repite');
  });
});
