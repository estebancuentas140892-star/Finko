/** mano-datos.test.js - lo que "Llenar a mano" pide, avisa y dice que va a quedar (ADR 288). */

import { describe, expect, it } from 'vitest';
import * as md from '../../modules/ui/mano-datos.js';
import { f } from '../../modules/infra/utils.js';

const HOY = '2026-12-22';
const como = (nivel = 'intermedio', ocultos = false) => ({ hoyISO: HOY, nivel, ocultos, plata: n => (ocultos ? '$ ••••••' : f(n)) });
const cta = (id, nombre, banco, saldo) => ({ id, nombre, banco, tipo: 'Ahorros', saldo, activa: true });
const datos = (con = {}) => ({
  cuentas: [cta('a', 'Bancolombia', 'Bancolombia', 1000000), cta('b', 'Nequi', 'Nequi', 200000)],
  gastos: [], compromisos: [], presupuestos: [], metas: [], apartados: [], personales: [], ingresos: [], ingresosPuntuales: [], inversiones: [],
  ahorro: { fondoEmergencia: { activo: true, metaMeses: 3, montoActual: 300000 }, aportes: [] }, config: {}, perfil: {}, ...con,
});
const DEUDA = { id: 'd', tipo: 'deuda-personal', descripcion: 'Ana', saldoTotal: 300000, cuotaMensual: 0, tasa: 0, activo: true };
const m = (tipo, con = {}) => ({ tipo, monto: 100000, nombre: 'Algo', fecha: HOY, desde: HOY, cuentaId: 'a', ...con });
const texto = html => html.replace(/<[^>]+>/g, '');

describe('falta()', () => {
  it('primero el valor', () => expect(md.falta(m('gasto', { monto: null }), datos())).toEqual({ campo: 'monto', texto: 'Escribe cuánto fue.' }));
  it('un gasto se guarda sin nombre; un pago fijo no', () => {
    expect(md.falta(m('gasto', { nombre: '' }), datos())).toBeNull();
    expect(md.falta(m('fijos', { nombre: ' ' }), datos()).campo).toBe('nombre');
  });
  it('un abono necesita a cuál; un límite, en qué', () => {
    expect(md.falta(m('abono'), datos({ compromisos: [DEUDA] })).campo).toBe('cual');
    expect(md.falta(m('abono', { id: 'd' }), datos({ compromisos: [DEUDA] }))).toBeNull();
    expect(md.falta(m('presupuesto'), datos()).campo).toBe('cual');
  });
  it('el fijo que ya se pagó este mes se guarda como el que sigue (BUG-062)', () => {
    expect(md.falta(m('pago-fijo', { id: 'f' }), datos()).campo).toBe('cual');
    expect(md.falta(m('pago-fijo', { id: 'f', siguiente: true }), datos())).toBeNull();
  });
  it('entre cuentas, las dos y distintas', () => {
    expect(md.falta(m('transferir', { cuentaId: null }), datos()).campo).toBe('cuenta');
    expect(md.falta(m('transferir', { destinoId: 'a' }), datos()).campo).toBe('destino');
    expect(md.falta(m('transferir', { destinoId: md.EFECTIVO_NUEVO }), datos())).toBeNull();
  });
  it('una cuenta puede estar en cero, y su banco le da el nombre', () => {
    expect(md.falta(m('cuenta', { monto: 0, nombre: '', banco: 'Nequi' }), datos())).toBeNull();
    expect(md.falta(m('cuenta', { monto: 0 }), datos()).campo).toBe('banco');
  });
});

describe('aviso()', () => {
  it('ninguna cuenta queda debajo de cero: ofrece otra o corregir', () => {
    const a = md.aviso(m('gasto', { monto: 500000, cuentaId: 'b' }), datos(), como());
    expect(a).toMatchObject({ clave: 'alcanza', frena: true });
    expect(a.botones.map(b => b.texto)).toEqual(['Usar Bancolombia', 'Corregir lo que tengo']);
  });
  it('no más de lo que se debe, lo que deben o lo que hay en el fondo', () => {
    const s = datos({ compromisos: [DEUDA], personales: [{ id: 'p', persona: 'Luis', monto: 50000, pagado: 0 }] });
    for (const x of [m('abono', { id: 'd', monto: 300001 }), m('me-pagaron', { id: 'p', monto: 50001 }), m('fondo-sacar', { monto: 300001 })]) expect(md.aviso(x, s, como()), x.tipo).toMatchObject({ clave: 'pasa', frena: true });
    expect(md.aviso(m('abono', { id: 'd', monto: 300000 }), s, como())).toBeNull();
  });
  it('de un fondo vacío no hay qué sacar, y no ofrece "Usar todo" (BUG-064)', () => {
    const vacio = datos({ ahorro: { fondoEmergencia: { activo: false, montoActual: 0 }, aportes: [] } });
    expect(md.aviso(m('fondo-sacar', { monto: 100000 }), vacio, como())).toMatchObject({ clave: 'pasa', frena: true, titulo: 'Tu fondo está vacío', botones: [] });
  });
  it('lo repetido avisa sin frenar', () => {
    const s = datos({ compromisos: [DEUDA, { id: 'i', tipo: 'fijo', descripcion: 'Internet', monto: 90000, activo: true }], presupuestos: [{ id: 'l', categoria: 'Café', montoMensual: 40000 }] });
    expect(md.aviso(m('fijos', { nombre: 'internet' }), s, como())).toMatchObject({ guardar: 'Crear otro' });
    expect(md.aviso(m('deudas', { nombre: 'ana' }), s, como())).toMatchObject({ guardar: 'Guardar otra deuda' });
    const limite = md.aviso(m('presupuesto', { categoria: 'Café' }), s, como());
    expect(limite).toMatchObject({ suave: true, guardar: 'Cambiar límite' });
    expect(limite.frena).toBeUndefined();
  });
  it('con los valores ocultos no dice cuánto hay', () => {
    expect(md.aviso(m('gasto', { monto: 500000, cuentaId: 'b' }), datos(), como('intermedio', true)).titulo).toBe('En Nequi no alcanza');
  });
});

describe('comoQueda() y detalle()', () => {
  const casos = [
    ['gasto', {}, 'En Bancolombia te quedan $900.000.'],
    ['ingreso', {}, 'Bancolombia sube a $1.100.000.'],
    ['transferir', { destinoId: md.EFECTIVO_NUEVO }, '. Efectivo queda en $100.000.'],
    ['fijos', { primera: '2026-12-28' }, 'pagas $100.000 desde Bancolombia. Lo verás en Inicio unos días antes.'],
    ['fijos', { yaPago: true }, 'En Bancolombia te quedan $900.000.'],
    ['deudas', {}, 'En total debes $400.000.'],
    ['abono', { id: 'd' }, 'Quedas debiendo $200.000.'],
    ['abono', { id: 'd', monto: 300000 }, 'terminas de pagarla'],
    ['presupuesto', { categoria: 'Café' }, 'Lo verás en Inicio cuando te acerques.'],
    ['fondo', {}, 'Tu fondo queda en $400.000. El dinero sigue en Bancolombia.'],
    ['fondo-sacar', {}, 'En tu fondo quedan $200.000.'],
    ['metas', { monto: 600000, hasta: '2027-06-30' }, 'Guarda $100.000 al mes y en junio de 2027 la tienes.'],
    ['apartados', {}, '¿Para cuándo es?'],
    ['inversion', {}, 'En Bancolombia te quedan $900.000.'],
    ['presto', { nombre: 'Luis' }, 'Luis te debe $100.000.'],
    ['me-pagaron', { id: 'p' }, 'Luis queda a paz y salvo.'],
    ['cuenta', {}, 'Tu dinero disponible sube a $1.300.000.'],
  ];
  const s = datos({ compromisos: [DEUDA], metas: [{ id: 'v', nombre: 'Viaje', montoObjetivo: 1000000, montoActual: 200000 }], personales: [{ id: 'p', persona: 'Luis', monto: 100000, pagado: 0 }] });
  it.each(casos)('%s %o', (tipo, con, frase) => expect(texto(md.comoQueda(m(tipo, con), s, como()))).toContain(frase));

  it('el aviso de lo guardado lleva cada dato en su línea y sin punto', () => {
    const lineas = (tipo, con = {}) => md.lineasDeComoQueda(m(tipo, con), s, como()).map(texto);
    expect(lineas('gasto')).toEqual(['En Bancolombia te quedan $900.000']);
    expect(lineas('transferir', { destinoId: md.EFECTIVO_NUEVO })).toEqual(['Bancolombia queda en $900.000', 'Efectivo queda en $100.000']);
    expect(lineas('fondo')).toEqual(['Tu fondo queda en $400.000', 'El dinero sigue en Bancolombia']);
    expect(lineas('ingreso', { cuentaId: '' })).toEqual([]);
  });

  it('sin valor dice cómo va hoy, solo donde ayuda', () => {
    const hoy = { fijos: 'Lo verás en Inicio unos días antes.', deudas: 'Hoy debes $300.000 en total.' };
    for (const [tipo] of casos) {
      expect(texto(md.comoQueda(m(tipo, { monto: null }), s, como()))).toBe(hoy[tipo] ?? '');
      expect(md.detalle(m(tipo, { monto: null }), s, como())).toBe('');
      expect(md.aviso(m(tipo, { monto: null }), s, como())).toBeNull();
    }
  });
  it('escapa lo que la persona escribió', () => {
    expect(md.comoQueda(m('presto', { nombre: '<img src=x>' }), s, como())).not.toContain('<img');
  });
  it('el fondo dice si después faltaría para los pagos', () => {
    const con = datos({ compromisos: [{ id: 'arr', tipo: 'fijo', descripcion: 'Arriendo', monto: 1150000, frecuencia: 'Mensual', diaPago: 28, activo: true, fechaCreacion: '2026-12-01' }], ahorro: { fondoEmergencia: { activo: true, metaMeses: 3, montoActual: 0 }, aportes: [] } });
    expect(texto(md.detalle(m('fondo'), con, como()))).toBe('Si lo guardas, te faltarían $50.000 para tus pagos.');
  });
  it('un ingreso dice qué falta con los que llegan antes, sin contar dos veces el que se anota (ADR 302)', () => {
    const fijo = (monto, diaPago) => ({ id: 'arr', tipo: 'fijo', descripcion: 'Arriendo', monto, frecuencia: 'Mensual', diaPago, activo: true, fechaCreacion: '2026-12-01' });
    const con = (monto, diaPago, ingresos = []) => datos({ compromisos: [fijo(monto, diaPago)], ingresos, ahorro: { fondoEmergencia: { activo: false, montoActual: 0 }, aportes: [] } });
    const sueldo = [{ id: 'i', descripcion: 'Sueldo', monto: 500000, frecuencia: 'Mensual', diaPago: 26, activo: true }];
    const dice = (x, s) => texto(md.detalle(m('ingreso', x), s, como()));
    expect(dice({}, con(1500000, 28))).toBe('Va para tus pagos. Todavía te faltarían $200.000.');
    expect(dice({ monto: 300000 }, con(1500000, 28))).toBe('Cubres los $300.000 que te faltaban para tus pagos.');
    // El sueldo del 26 ya cubre el arriendo del 28: no falta nada.
    expect(dice({}, con(1500000, 28, sueldo))).toBe('');
    // El mismo sueldo, anotado hoy: de 1.900.000 siguen faltando los mismos 200.000 y no 700.000 menos.
    expect(dice({ monto: 500000, frecuencia: 'Mensual', fijoId: 'i' }, con(1900000, 28, sueldo))).toBe('Va para tus pagos. Todavía te faltarían $200.000.');
  });
});

describe('cambiar de tipo y seguir desde una frase', () => {
  it('conserva el valor, el nombre y la fecha', () => {
    expect(md.loQueQueda(m('gasto', { nombre: 'Plan del celular' }), 'fijos')).toMatchObject({ monto: 100000, nombre: 'Plan del celular', fecha: HOY, cuentaId: 'a' });
  });
  it('una cosa no pasa a ser el nombre de una persona', () => {
    expect(md.loQueQueda(m('gasto', { nombre: 'Droguería' }), 'deudas').nombre).toBe('');
    expect(md.loQueQueda(m('deudas', { nombre: 'Ana' }), 'presto').nombre).toBe('Ana');
  });
  it('de una frase: la fecha de una meta es para cuándo', () => {
    expect(md.deLaAnotacion({ tipo: 'metas', monto: 4000000, nombre: 'Viaje', fecha: '2027-06-30' })).toMatchObject({ tipo: 'metas', hasta: '2027-06-30', nombre: 'Viaje' });
    expect(md.deLaAnotacion({ tipo: 'gasto', monto: 1, nombre: 'Taxi', fecha: HOY })).toMatchObject({ fecha: HOY });
    // BUG-051: sin esto, el formulario no sabía que el dinero quedó en Efectivo.
    expect(md.deLaAnotacion({ tipo: 'transferir', monto: 1, retiro: true })).toMatchObject({ retiro: true });
    expect(md.deLaAnotacion({ tipo: 'transferir', monto: 1, retiro: false })).not.toHaveProperty('retiro');
  });
  it('lo que alguien devuelve es un pago de lo que debe', () => {
    expect(md.deLaAnotacion({ tipo: 'ingreso', monto: 1, nombre: 'Luis', personaId: 'p' })).toMatchObject({ tipo: 'me-pagaron', id: 'p' });
  });
  it('con qué se pagó un fijo manda sobre la cuenta de siempre (BUG-061)', () => {
    expect(md.deLaAnotacion({ tipo: 'pago-fijo', monto: 1, fijoId: 'f', cuentaId: 'n' })).toMatchObject({ id: 'f', cuentaId: 'n', cuentaDicha: true });
    expect(md.deLaAnotacion({ tipo: 'pago-fijo', monto: 1, fijoId: 'f', cuentaId: null })).not.toHaveProperty('cuentaDicha');
  });
  it('el borrador solo existe si se llenó algo', () => {
    expect(md.llevaAlgo(m('gasto', { monto: null, nombre: ' ' }))).toBe(false);
    expect(md.resumen(m('gasto', { nombre: 'Droguería' }))).toBe('Gasto: Droguería, $100.000');
  });
});

describe('piezas', () => {
  it('cuenta los meses y nunca menos de uno', () => {
    expect(md.mesesHasta('2027-06-30', HOY)).toBe(6);
    expect(md.mesesHasta('2026-12-31', HOY)).toBe(1);
  });
  it('reconoce el banco en el nombre', () => {
    expect(md.bancoDelNombre('la de Bancolombia')).toBe('Bancolombia');
    expect(md.bancoDelNombre('Alcancía')).toBeNull();
  });
  it('lee la tasa como se escribe', () => expect(md.tasaDe({ interes: '1,5 %' })).toBe(1.5));
});
