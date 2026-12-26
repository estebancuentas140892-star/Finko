/** El + según la sección (ADR 292): lo puro. */
import { describe, expect, it } from 'vitest';
import { leerDatoPago } from '../../modules/infra/llaves.js';
import { normalizarPresupuesto, validarPresupuesto } from '../../modules/dominio/presupuesto/logic.js';
import { ingresosPorLlegar } from '../../modules/ui/ingresos-por-llegar.js';
import { cuandoSeEspera, limiteDeParte, preguntasDe, proximoQueLlega, sueleCambiar } from '../../modules/ui/mano-datos.js';
import { esDeOtroLugar, htmlOpciones, loQueYaDijo, LUGARES } from '../../modules/ui/mano-opciones.js';

const HOY = '2026-12-22';
const D = { cuentas: [], tarjetas: [], fijos: [], deudas: [], plata: n => `$${n}` };

describe('lo que pregunta cada sección', () => {
  it('sin nada anotado, lo marcado es crear; con algo, pagar o abonar', () => {
    const marcada = (tipo, d) => htmlOpciones(tipo, d).match(/data-cual="(\w+)" aria-pressed="true"/)[1];
    expect(marcada('fijos', D)).toBe('crear');
    expect(marcada('fijos', { ...D, fijos: [{ id: 'f', nombre: 'Arriendo', sub: '' }] })).toBe('pagar');
    expect(marcada('deudas', D)).toBe('agregar');
    expect(marcada('deudas', { ...D, deudas: [{ id: 'd', nombre: 'Davivienda', debe: 5, cuota: 2, clase: '' }] })).toBe('abonar');
  });

  it('una tarjeta de crédito no se agrega como deuda', () => {
    const html = htmlOpciones('deudas', D, 'agregar');
    expect(html).not.toContain('data-a-quien="tarjeta"');
    expect(html).toContain('data-a="tc-agregar"');
  });

  it('Límites no recibe fotos ni mensajes', () => expect(LUGARES.presupuesto.formas).toEqual(['voz']));

  it('un abono no es de otro lugar en Deudas; un gasto sí', () => {
    expect(esDeOtroLugar('abono', 'deudas')).toBe(false);
    expect(esDeOtroLugar('pago-fijo', 'fijos')).toBe(false);
    expect(esDeOtroLugar('gasto', 'deudas')).toBe(true);
    expect(esDeOtroLugar('gasto', 'dash')).toBe(false);
  });

  it('lo elegido pasa puesto al formulario', () => {
    expect(loQueYaDijo({ cuentaId: 'b' })).toMatchObject({ cuentaId: 'b' });
    expect(loQueYaDijo({ soloParte: '1' })).toMatchObject({ soloParte: true });
  });
});

describe('las preguntas del formulario', () => {
  it('siguen a lo que se eligió', () => {
    expect(preguntasDe({ tipo: 'fijos', clase: 'servicio' }).que).toBe('¿Qué servicio es?');
    expect(preguntasDe({ tipo: 'deudas', aQuien: 'persona' }).cuanto).toBe('¿Cuánto le debes?');
    expect(preguntasDe({ tipo: 'ingreso', porLlegar: true }).cuanto).toBe('¿Cuánto te va a llegar?');
  });

  it('la luz cambia cada vez; una suscripción no', () => {
    expect(sueleCambiar({ clase: 'servicio', nombre: 'Luz' })).toBe(true);
    expect(sueleCambiar({ clase: 'suscripcion', nombre: 'Netflix' })).toBe(false);
  });
});

describe('leerDatoPago', () => {
  it('reconoce una llave de celular y rechaza el número de una tarjeta', () => {
    expect(leerDatoPago('3001234567').pago).toBeTruthy();
    expect(leerDatoPago('4111 1111 1111 1111').error).toBeTruthy();
  });
});

describe('un límite de una parte', () => {
  const entero = { id: 'p', categoria: 'Restaurantes', montoMensual: 300000, activo: true };
  const datos = { categoria: 'Restaurantes', modoLimite: 'subcategorias', soloParte: '1', 'limiteSub.rest-domicilio': '80000' };
  it('vive junto al de toda la categoría, pero no con otro igual', () => {
    expect(validarPresupuesto(datos, [entero])).toEqual([]);
    const parte = { id: 'q', activo: true, ...normalizarPresupuesto(datos) };
    expect(validarPresupuesto(datos, [entero, parte])).toHaveLength(1);
    expect(limiteDeParte('Restaurantes', { presupuestos: [entero, parte] })?.id).toBe('q');
  });
});

describe('un ingreso que no ha llegado', () => {
  const espera = llega => ({ id: 'i', descripcion: 'Sueldo', monto: 900000, activo: true, porConfirmar: true, fechaCreacion: '2026-12-10', ...cuandoSeEspera(llega, '2026-12-10') });

  it.each([
    [{ frecuencia: 'Mensual', dia: 24 }, '2026-12-24'],
    [{ frecuencia: 'Única vez', fecha: '2027-01-08' }, '2027-01-08'],
  ])('%o: el próximo es el %s', (llega, fecha) => expect(proximoQueLlega({ llega }, HOY)).toBe(fecha));

  it('pregunta desde su día, no antes', () => {
    const s = { ingresos: [espera({ frecuencia: 'Mensual', dia: 22 })] };
    expect(ingresosPorLlegar(s, '2026-12-21')).toEqual([]);
    expect(ingresosPorLlegar(s, HOY)[0].pasa).toBe('llega hoy. ¿Ya te llegó?');
    expect(ingresosPorLlegar(s, '2026-12-24')[0].pasa).toContain('llegaba el');
  });

  it('calla si ya se anotó, si hoy dijo que todavía no, o si el ingreso no se espera', () => {
    const i = espera({ frecuencia: 'Mensual', dia: 22 });
    expect(ingresosPorLlegar({ ingresos: [i], ingresosPuntuales: [{ ingresoId: 'i', fecha: '2026-12-21' }] }, HOY)).toEqual([]);
    expect(ingresosPorLlegar({ ingresos: [i], ingresosPuntuales: [{ ingresoId: 'i', fecha: '2026-11-22' }] }, HOY)).toHaveLength(1);
    expect(ingresosPorLlegar({ ingresos: [i], config: { ingresoTodavia: { i: HOY } } }, HOY)).toEqual([]);
    expect(ingresosPorLlegar({ ingresos: [i], config: { ingresoTodavia: { i: HOY } } }, '2026-12-23')).toHaveLength(1);
    expect(ingresosPorLlegar({ ingresos: [{ ...i, porConfirmar: false }] }, HOY)).toEqual([]);
  });
});
