/**
 * mis-cuentas-papel.test.js - MCD.1 (ADR 210): Mis cuentas y Me deben en papel.
 *
 * MCD.1a (D1, D2, D13): la vista de Mis cuentas en el teléfono. El total con
 * cuánto es de bancos y cuánto efectivo, la lista que cierra con "+ Agregar
 * cuenta", "Transferir o retirar" en una fila, las tarjetas con lo usado, la
 * línea corta del ingreso, "Reparte tus $X" en una fila, el 4x1000 con el
 * nombre de la cuenta y el vacío con los tipos de "Agregar".
 *
 * MCD.1b (D6): la ficha de la cuenta es su papel; eliminar dice qué cambia.
 */

import { conAuxilioDe } from '../../modules/dominio/tesoreria/views/ingresos.js';
import { montoSalarioMinimoPorPeriodo } from '../../modules/dominio/tesoreria/logic/ingresos.js';
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { S } from '../../modules/core/state.js';
import {
  renderHeroTesoreria,
  renderListaCuentas,
  renderTarjetasTC,
  renderBotonTransferir,
  renderGMFIndicador,
  renderListaIngresos,
  renderDistribucionIngreso,
  htmlDetalleCuenta,
  htmlEfectosEliminarCuenta,
  renderFormCuenta,
  marcarCuentaNueva,
  renderFormIngreso,
  pintarPapelIngreso,
} from '../../modules/dominio/tesoreria/view.js';
import { cuentasConGastoGMF } from '../../modules/dominio/tesoreria/logic.js';
import { lineaLlegaIngreso, cadaIngreso } from '../../modules/dominio/tesoreria/logic/ingresos.js';

const cuenta = (o = {}) => ({
  id: 'c1', nombre: 'Bancolombia Ahorros', banco: 'Bancolombia', tipo: 'Ahorros',
  saldo: 2_400_000, activa: true, fechaCreacion: '2026-01-01T00:00:00.000Z', ...o,
});
const efectivo = (o = {}) => cuenta({ id: 'ce', nombre: 'Efectivo', banco: 'Efectivo', tipo: 'Efectivo', saldo: 95_000, ...o });

beforeEach(() => {
  S.config = { ...(S.config ?? {}), ocultarSaldo: false, ocultarPorSeccion: {} };
  S.cuentas = [];
  S.compromisos = [];
  S.gastos = [];
  S.ingresos = [];
  S.ingresosPuntuales = [];
  S.metas = []; S.apartados = []; S.inversiones = [];
  S.ahorro = { fondoEmergencia: { activo: false } };
});
afterEach(() => { vi.useRealTimers(); });

describe('MCD.1a: el total dice cuánto es de bancos y cuánto efectivo (ADR 210 D1)', () => {
  beforeEach(() => { document.body.innerHTML = '<div id="tesoreria-hero"></div>'; });

  it('con las dos clases, dos pastillas con su cifra', () => {
    S.cuentas = [cuenta(), cuenta({ id: 'c2', nombre: 'Nequi', banco: 'Nequi', tipo: 'Nequi', saldo: 132_500 }), efectivo()];
    renderHeroTesoreria();
    const partes = [...document.querySelectorAll('.hero-tesoreria__parte')];
    expect(partes.map(p => p.querySelector('.hero-tesoreria__parte-k').textContent)).toEqual(['Bancos y billeteras', 'Efectivo']);
    expect(partes.map(p => p.querySelector('.hero-tesoreria__parte-v').textContent)).toEqual(['$2.532.500', '$95.000']);
  });

  it('sin efectivo, una sola pastilla', () => {
    S.cuentas = [cuenta()];
    renderHeroTesoreria();
    expect(document.querySelectorAll('.hero-tesoreria__parte')).toHaveLength(1);
  });

  it('con el ojo puesto, las pastillas no dicen la cifra', () => {
    S.cuentas = [cuenta(), efectivo()];
    S.config.ocultarSaldo = true;
    renderHeroTesoreria();
    for (const v of document.querySelectorAll('.hero-tesoreria__parte-v')) expect(v.textContent).not.toMatch(/\d/);
  });

  it('sin cuentas, no hay pastillas', () => {
    renderHeroTesoreria();
    expect(document.querySelector('.hero-tesoreria__partes')).toBeNull();
  });
});

describe('MCD.1a: la lista de cuentas (ADR 210 D1, D2, D13)', () => {
  beforeEach(() => { document.body.innerHTML = '<div id="lista-tesoreria"></div>'; });

  it('cierra con "+ Agregar cuenta", que abre agregar', () => {
    S.cuentas = [cuenta()];
    renderListaCuentas();
    const mas = document.querySelector('#lista-tesoreria > :last-child');
    expect(mas.classList.contains('cuentas-mas')).toBe(true);
    expect(mas.dataset.action).toBe('nueva-cuenta');
    expect(mas.textContent.trim()).toBe('Agregar cuenta');
  });

  it('un nombre igual al banco no se repite en la línea', () => {
    S.cuentas = [cuenta({ nombre: 'Bancolombia', exenta4x1000: true })];
    renderListaCuentas();
    expect(document.querySelector('.cuenta-card__nombre').textContent).toBe('Bancolombia');
    expect(document.querySelector('.cuenta-card__tipo').textContent).toBe('Ahorros · exenta del 4x1000');
  });

  it('sin cuentas, en escritorio: el vacío de siempre y nada del teléfono (ORI.1c)', () => {
    renderListaCuentas();
    expect(document.querySelector('.cuentas-vacio')).toBeNull();
    expect(document.querySelector('#lista-tesoreria > .empty-state')).not.toBeNull();
  });

  it('sin cuentas, en el teléfono: "Empieza por dónde tienes tu dinero" y los cuatro tipos en tejas con su etiqueta (ORI.1c, ADR 215 D1)', () => {
    const real = window.matchMedia;
    window.matchMedia = () => ({ matches: true, addEventListener() {} });
    try {
      renderListaCuentas();
    } finally {
      window.matchMedia = real;
    }
    const vacio = document.querySelector('.cuentas-vacio > .vacio-corto');
    expect(vacio.classList.contains('vacio-corto--suelto')).toBe(true);
    expect(vacio.querySelector('.vacio-corto__titulo').textContent).toBe('Empieza por dónde tienes tu dinero');
    // Sin botón: las tejas son la acción.
    expect(vacio.querySelector('.vacio-corto__acciones')).toBeNull();
    const tipos = [...vacio.querySelectorAll('.vacio-cuentas [data-action="cuenta-agregar-tipo"]')];
    expect(tipos.map(b => b.dataset.tipo)).toEqual(['efectivo', 'ahorros', 'corriente', 'tarjeta']);
    expect(tipos.map(b => b.querySelector('.vacio-cuentas__grupo').textContent)).toEqual(['Tuyo', 'Tuyo', 'Tuyo', 'Prestado']);
    expect(vacio.querySelector('[data-tipo="efectivo"] .vacio-cuentas__sub').textContent).toBe('Lo que llevas encima');
    expect(vacio.querySelector('[data-tipo="tarjeta"] .vacio-cuentas__sub').textContent).toBe('Dinero prestado: también aparece en Deudas');
    // El nombre corto, para cuando la letra grande no deja ancho.
    expect(vacio.querySelector('[data-tipo="ahorros"] .vacio-cuentas__largo').textContent).toBe('Cuenta de ahorros');
    expect(vacio.querySelector('[data-tipo="ahorros"] .vacio-cuentas__corto').textContent).toBe('Ahorros');
    expect(vacio.querySelector('[data-tipo="efectivo"] .vacio-cuentas__corto')).toBeNull();
    expect(document.querySelector('#lista-tesoreria > .empty-state')).toBeNull();
  });
});

describe('MCD.1a: "Transferir o retirar" es una fila (ADR 210 D1)', () => {
  beforeEach(() => { document.body.innerHTML = '<div id="tesoreria-transferir"></div>'; });

  it('abre el elegir de la hoja de registrar; los dos botones quedan para escritorio', () => {
    S.cuentas = [cuenta(), efectivo()];
    renderBotonTransferir();
    const fila = document.querySelector('.transferir-accion');
    expect(fila.dataset.action).toBe('registrar-transferir');
    expect(fila.textContent.replace(/\s+/g, ' ').trim()).toBe('Transferir o retirarEntre tus cuentas o a efectivo');
    expect(document.querySelectorAll('.transferir-entradas .transferir-entrada')).toHaveLength(2);
  });

  it('sin nada que transferir ni retirar, no hay fila', () => {
    S.cuentas = [efectivo()];
    renderBotonTransferir();
    expect(document.querySelector('.transferir-accion')).toBeNull();
  });
});

describe('MCD.1a: "Tus tarjetas" (ADR 210 D1)', () => {
  beforeEach(() => { document.body.innerHTML = '<div id="tesoreria-tarjetas"></div>'; });

  it('el rótulo con "Dinero prestado: no suma" y la tarjeta dibujada con su logo', () => {
    S.compromisos = [{
      id: 'd1', tipo: 'deuda-entidad', descripcion: 'Tarjeta Bancolombia', categoria: 'Tarjeta de crédito',
      saldoTotal: 1_250_000, cupoTotal: 4_000_000, cuotaMensual: 350_000, activo: true,
    }];
    renderTarjetasTC();
    expect(document.querySelector('.tesoreria-sec__s').textContent).toBe('Dinero prestado: no suma');
    expect(document.querySelector('.tarjeta-mini .tarjeta-mini__logo').children).toHaveLength(1);
    expect(document.querySelector('.cuenta-card__usaste').textContent).toBe('Usaste $1.250.000 de $4.000.000');
    expect(document.querySelector('.cuenta-card__barra-uso').style.width).toBe('31%');
  });
});

describe('MCD.1a: el 4x1000 nombra la cuenta (ADR 210 D1)', () => {
  const hoyIso = () => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  };

  it('cuentasConGastoGMF: solo las que pagan 4x1000 y tuvieron gastos del mes, en su orden', () => {
    const cuentas = [
      cuenta({ id: 'a', aplica4x1000: true }),
      cuenta({ id: 'b', aplica4x1000: true }),
      cuenta({ id: 'c', aplica4x1000: false }),
    ];
    const gastos = [
      { id: 'g1', cuentaId: 'b', monto: 10_000, fecha: '2026-12-01' },
      { id: 'g2', cuentaId: 'c', monto: 10_000, fecha: '2026-12-01' },
      { id: 'g3', cuentaId: 'a', monto: 10_000, fecha: '2026-11-30' },
    ];
    expect(cuentasConGastoGMF(gastos, cuentas, 2026, 12)).toEqual(['b']);
    expect(cuentasConGastoGMF(null, null, 2026, 12)).toEqual([]);
  });

  it('con dos cuentas, las dos por su nombre', () => {
    document.body.innerHTML = '<div id="tesoreria-gmf"></div>';
    S.cuentas = [
      cuenta({ id: 'a', nombre: 'Davivienda Corriente', banco: 'Davivienda', tipo: 'Corriente', aplica4x1000: true }),
      cuenta({ id: 'b', nombre: 'Nequi', banco: 'Nequi', tipo: 'Nequi', aplica4x1000: true }),
    ];
    S.gastos = [
      { id: 'g1', cuentaId: 'a', monto: 500_000, fecha: hoyIso() },
      { id: 'g2', cuentaId: 'b', monto: 180_000, fecha: hoyIso() },
    ];
    renderGMFIndicador();
    expect(document.querySelector('.gmf-insight__desc').textContent).toBe('Por $680.000 en gastos desde Davivienda y Nequi.');
  });
});

describe('GUI.6a: el ingreso fijo con su papel (ADR 219 D8)', () => {
  const montar = (ingreso = null) => {
    document.body.innerHTML = renderFormIngreso(ingreso, { papel: true });
    return document.querySelector('#form-ingreso');
  };

  it('cadaIngreso: la frecuencia en minúscula para la cifra; "una sola vez"; vacía sin frecuencia', () => {
    expect(cadaIngreso('Mensual')).toBe('cada mes');
    expect(cadaIngreso('Quincenal')).toBe('cada quincena');
    expect(cadaIngreso('Única vez')).toBe('una sola vez');
    expect(cadaIngreso('')).toBe('');
    expect(cadaIngreso(undefined)).toBe('');
  });

  it('el papel pide una pregunta a la vez con los mismos nombres de campo', () => {
    const form = montar();
    expect(form.hasAttribute('data-papel')).toBe(true);
    const ids = [...form.querySelectorAll('[data-pregunta-id]')].map(e => e.dataset.preguntaId);
    expect(ids).toEqual(['tipo', 'nombre', 'auxilio', 'monto', 'frecuencia']);
    // Lo del auxilio solo se pregunta con "Salario mínimo".
    expect(form.querySelector('[data-pregunta-id="auxilio"]').hidden).toBe(true);
    expect(form.querySelector('[data-pregunta-id="nombre"]').hasAttribute('data-letras')).toBe(true);
    expect(form.querySelectorAll('input[type="radio"][name="categoria"]').length).toBeGreaterThan(1);
    expect(form.querySelectorAll('input[type="radio"][name="frecuencia"]').length).toBeGreaterThan(1);
    for (const n of ['descripcion', 'monto', 'diaPago']) expect(form.querySelector(`[name="${n}"]`)).not.toBeNull();
    expect(form.querySelector('[data-opcional="Día de pago"]')).not.toBeNull();
    expect(form.querySelector('button[type="submit"]').textContent).toContain('Guardar ingreso fijo');
  });

  it('pintarPapelIngreso escribe el nombre, el tipo, "Recibes $X cada quincena" y cuándo llega', () => {
    const form = montar();
    form.querySelector('input[name="categoria"][value="Salario"]').checked = true;
    form.querySelector('input[name="frecuencia"][value="Quincenal"]').checked = true;
    form.querySelector('[name="descripcion"]').value = 'Salario empresa';
    form.querySelector('[name="monto"]').value = '2.500.000';
    form.querySelector('[name="diaPago"]').value = '15';
    pintarPapelIngreso(form);
    expect(form.querySelector('#ingreso-papel-nombre').textContent).toContain('Salario empresa');
    expect(form.querySelector('#ingreso-papel-tipo').textContent).toContain('Salario');
    const cifra = form.querySelector('#ingreso-papel-monto');
    expect(cifra.textContent).toContain('Recibes');
    expect(cifra.textContent).toContain('2.500.000');
    expect(cifra.textContent).toContain('cada quincena');
    expect(form.querySelector('#ingreso-papel-llega').textContent).toContain('Cada quincena, los días 15 y 30');
  });

  it('editar: arranca en el resumen con lo guardado marcado; el FormData es el de siempre', () => {
    const form = montar({ id: 'i1', descripcion: 'Arriendo', monto: 1_200_000, frecuencia: 'Mensual', categoria: 'Arriendo', diaPago: 5 });
    expect(form.dataset.preguntasInicio).toBe('resumen');
    const datos = Object.fromEntries(new FormData(form));
    expect(datos).toMatchObject({ categoria: 'Arriendo', frecuencia: 'Mensual', descripcion: 'Arriendo', monto: '1.200.000', diaPago: '5' });
    expect(form.querySelector('button[type="submit"]').textContent).toContain('Actualizar ingreso fijo');
  });

  // 2026-12-16: el salario mínimo pregunta si incluye el auxilio de transporte.
  it('salario mínimo: "¿Tu salario incluye el auxilio de transporte?" con dos respuestas; al editar, marcada', () => {
    const smConAux = montoSalarioMinimoPorPeriodo(true, 'Mensual');
    const form = montar({ id: 'i1', descripcion: 'Salario mínimo', monto: smConAux, frecuencia: 'Mensual', categoria: 'Salario mínimo' });
    const bloque = form.querySelector('[data-pregunta-id="auxilio"]');
    expect(bloque.hidden).toBe(false);
    expect(bloque.dataset.pregunta).toBe('¿Tu salario incluye el auxilio de transporte?');
    expect([...bloque.querySelectorAll('label')].map(l => l.textContent.trim())).toEqual(['Sí, con auxilio', 'No, solo el salario']);
    expect(bloque.querySelector('input:checked').value).toBe('si');
  });

  it('conAuxilioDe: con, sin, a mano o no es salario mínimo', () => {
    const sm = (monto, frecuencia = 'Mensual') => ({ categoria: 'Salario mínimo', monto, frecuencia });
    expect(conAuxilioDe(sm(montoSalarioMinimoPorPeriodo(true, 'Mensual')))).toBe(true);
    expect(conAuxilioDe(sm(montoSalarioMinimoPorPeriodo(false, 'Quincenal'), 'Quincenal'))).toBe(false);
    expect(conAuxilioDe(sm(1_234_567))).toBeNull();
    expect(conAuxilioDe({ categoria: 'Salario', monto: 2_000_000 })).toBeNull();
    expect(conAuxilioDe(null)).toBeNull();
  });

  it('sin papel, pintar no hace nada (el formulario de escritorio)', () => {
    document.body.innerHTML = renderFormIngreso(null);
    const form = document.querySelector('#form-ingreso');
    expect(form.hasAttribute('data-papel')).toBe(false);
    expect(() => pintarPapelIngreso(form)).not.toThrow();
    expect(form.querySelector('select[name="frecuencia"]')).not.toBeNull();
  });
});

describe('MCD.1a: la línea corta del ingreso (ADR 210 D1)', () => {
  it('lineaLlegaIngreso: el día, los dos de la quincena, la frecuencia y la cuenta', () => {
    expect(lineaLlegaIngreso({ frecuencia: 'Mensual', diaPago: 30 }, 'Bancolombia')).toBe('Llega el 30 · a Bancolombia');
    expect(lineaLlegaIngreso({ frecuencia: 'Quincenal', diaPago: 15 })).toBe('Llega el 15 y el 30');
    expect(lineaLlegaIngreso({ frecuencia: 'Semanal' }, 'Nequi')).toBe('Cada semana · a Nequi');
    expect(lineaLlegaIngreso({})).toBe('');
  });

  it('la fila la dice solo en la fila (no viaja a la hoja) y la cuenta sale de `cuentaId`', () => {
    document.body.innerHTML = '<div id="lista-ingresos"></div>';
    S.cuentas = [cuenta()];
    S.ingresos = [{ id: 'i1', descripcion: 'Salario', monto: 3_200_000, frecuencia: 'Mensual', diaPago: 30, cuentaId: 'c1', activo: true }];
    renderListaIngresos();
    const corto = document.querySelector('.ingreso-fijo__corto');
    expect(corto.textContent).toBe('Llega el 30 · a Bancolombia');
    expect(corto.hasAttribute('data-solo-fila')).toBe(true);
  });
});

describe('MCD.1a: "Reparte tus $X" en una fila (ADR 210 D1)', () => {
  beforeEach(() => { document.body.innerHTML = '<div id="ingresos-distribucion"></div>'; });

  it('la tarjeta se compacta en el teléfono con un solo botón que la cubre', () => {
    // Con dos cuentas hay a dónde repartir (el estilo de vida entre ellas).
    S.cuentas = [cuenta(), efectivo()];
    S.ingresos = [{ id: 'i1', descripcion: 'Salario', monto: 3_000_000, frecuencia: 'Mensual', activo: true }];
    renderDistribucionIngreso();
    const card = document.querySelector('#ingresos-distribucion .distribuir-card');
    expect(card.classList.contains('distribuir-card--compacta')).toBe(true);
    expect(card.classList.contains('distribuir-card--con-boton')).toBe(true);
    expect(card.querySelector('.distribuir-card__que').textContent).toBe('Lo que toca pagar y apartar con él');
    // Un solo control con la acción: los E2E de escritorio lo tocan por ella.
    expect(document.querySelectorAll('[data-action="toggle-distribuir-ingreso"]')).toHaveLength(1);
  });

  it('sin a dónde repartir, la fila no lleva botón ni flecha', () => {
    S.ingresos = [{ id: 'i1', descripcion: 'Salario', monto: 3_000_000, frecuencia: 'Mensual', activo: true }];
    renderDistribucionIngreso();
    const card = document.querySelector('#ingresos-distribucion .distribuir-card');
    expect(card.classList.contains('distribuir-card--con-boton')).toBe(false);
    expect(card.querySelector('.distribuir-card__chev')).toBeNull();
  });
});

describe('El ojo de Mis cuentas tapa el ingreso y el 4x1000 (ADR 166)', () => {
  const hoyIso = () => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  };

  it('"Reparte tus $X" y los montos por grupo no muestran la cifra real', () => {
    document.body.innerHTML = '<div id="ingresos-distribucion"></div>';
    S.config.ocultarPorSeccion = { tesoreria: true };
    S.cuentas = [cuenta(), efectivo()];
    S.ingresos = [{ id: 'i1', descripcion: 'Salario', monto: 3_000_000, frecuencia: 'Mensual', activo: true }];
    renderDistribucionIngreso();
    const card = document.querySelector('#ingresos-distribucion .distribuir-card');
    expect(card.querySelector('.distribuir-card__title').textContent).toBe('Reparte tus $••••••');
    card.querySelectorAll('.distribuir-card__monto').forEach(m => expect(m.textContent).toBe('••••'));
    expect(card.textContent).not.toMatch(/\$\s?\d/);
  });

  it('el 4x1000 estimado y los gastos que lo causan van tapados', () => {
    document.body.innerHTML = '<div id="tesoreria-gmf"></div>';
    S.config.ocultarPorSeccion = { tesoreria: true };
    S.cuentas = [cuenta({ id: 'a', nombre: 'Davivienda Corriente', banco: 'Davivienda', tipo: 'Corriente', aplica4x1000: true })];
    S.gastos = [{ id: 'g1', cuentaId: 'a', monto: 500_000, fecha: hoyIso() }];
    renderGMFIndicador();
    expect(document.querySelector('.gmf-insight__title').textContent).toBe('4x1000 estimado este mes: ••••');
    expect(document.querySelector('.gmf-insight__desc').textContent).toBe('Por •••• en gastos desde Davivienda.');
  });
});

describe('MCD.1b: la ficha de la cuenta es su papel (ADR 210 D6)', () => {
  it('"Guardado aquí": el fondo está dentro del saldo; la meta ya salió, con su espacio (GUA.1)', () => {
    S.metas = [{ id: 'm1', nombre: 'Viaje a la playa', montoActual: 300_000, guardadoEn: { cuentaId: 'c1', lugar: 'separado', espacio: 'bancolombia-bolsillo', bolsillo: 'Viaje' } }];
    S.ahorro = { fondoEmergencia: { activo: true, montoActual: 1_200_000, guardadoEn: { cuentaId: 'c1' } }, aportes: [] };
    document.body.innerHTML = htmlDetalleCuenta(cuenta());
    const filas = [...document.querySelectorAll('.papel__fila--guardado')].map(f => [
      f.querySelector('.papel__v-fila').textContent, f.querySelector('.papel__sub').textContent,
    ]);
    expect(filas).toEqual([
      ['Fondo de emergencia · $1.200.000', 'Está dentro de este saldo'],
      ['Viaje a la playa · $300.000', 'Meta · Bolsillo «Viaje»: ya salió de este saldo'],
    ]);
  });

  it('eliminar dice qué cambia: el saldo sale de tu dinero en cuentas y, con cuota, de tus fijos', () => {
    document.body.innerHTML = htmlEfectosEliminarCuenta(cuenta(), { cuota: 18_000 });
    const efectos = [...document.querySelectorAll('.confirm__efecto')].map(e => e.textContent.replace(/\s+/g, ' ').trim());
    expect(efectos).toEqual([
      'Tu dinero en cuentas −$2.400.000',
      'Su cuota de manejo de $18.000 deja de estar en tus gastos fijos',
    ]);
    document.body.innerHTML = htmlEfectosEliminarCuenta(cuenta({ saldo: 0 }));
    expect(document.querySelectorAll('.confirm__efecto')).toHaveLength(1);
    expect(document.querySelector('.confirm__efecto-v').textContent).toBe('$0');
  });
});

describe('MCD.1c: agregar en papel y la cuenta recién guardada (ADR 210 D3 a D5)', () => {
  it('el formulario pide papel en azul y trae su papel con quién, la cifra y el 4x1000', () => {
    document.body.innerHTML = renderFormCuenta();
    const form = document.getElementById('form-cuenta');
    expect('papel' in form.dataset).toBe(true);
    expect(form.dataset.papelColor).toBe('azul');
    const hoja = form.querySelector('[data-papel-hoja]');
    expect([...hoja.querySelectorAll('[data-papel-de]')].map(r => r.id)).toEqual([
      'cuenta-papel-banco', 'cuenta-papel-tipo', 'cuenta-papel-saldo', 'cuenta-papel-gmf',
      'cuenta-papel-cuota', 'cuenta-papel-llaves',
    ]);
    expect(form.querySelector('[data-pregunta-id="gmf"]').dataset.pregunta).toBe('¿Esta cuenta está exenta del 4x1000 (GMF)?');
  });

  it('Etapa 1 (ADR 226 D3): la pregunta del 4x1000 dice exenta, no marcada, y sus opciones también', () => {
    document.body.innerHTML = renderFormCuenta();
    const grupo = document.getElementById('form-group-4x1000');
    expect(document.getElementById('cuenta-4x1000-label').textContent).toBe('¿Esta cuenta está exenta del 4x1000 (GMF)?');
    const opciones = [...grupo.querySelectorAll('.chip-cat__label')].map(el => el.firstChild.textContent);
    expect(opciones).toEqual(['Sí, está exenta', 'No está exenta']);
    expect(grupo.dataset.falta).toBe('Dinos si esta cuenta está exenta del 4x1000.');
    expect(grupo.textContent).not.toMatch(/marcada/i);
  });

  it('la cuenta marcada como nueva va primero, con "Nueva", hasta que se desmarca', () => {
    document.body.innerHTML = '<div id="lista-tesoreria"></div>';
    S.cuentas = [cuenta(), efectivo()];
    marcarCuentaNueva('ce');
    renderListaCuentas();
    const primera = document.querySelector('#lista-tesoreria .cuenta-card');
    expect(primera.dataset.id).toBe('ce');
    expect(primera.classList.contains('cuenta-card--nueva')).toBe(true);
    // "Nueva" no entra en el texto del saldo (la pinta el CSS); el lector la oye en la fila.
    expect(primera.querySelector('.cuenta-card__saldo').textContent).not.toContain('Nueva');
    expect(primera.querySelector('.list-item__detalle').getAttribute('aria-label')).toMatch(/, nueva$/);
    marcarCuentaNueva(null);
    renderListaCuentas();
    expect(document.querySelector('#lista-tesoreria .cuenta-card').dataset.id).toBe('c1');
    expect(document.querySelector('.cuenta-card--nueva')).toBeNull();
  });
});

describe('MCD.1d: lo opcional de la cuenta en el papel (ADR 210 D3)', () => {
  it('la cuota y los datos para recibir son preguntas ocultas que abre su opcional', () => {
    document.body.innerHTML = renderFormCuenta();
    expect(document.getElementById('cuenta-cuota-opcional').dataset.opcionalAbre).toBe('cuota cuotaDia');
    expect(document.getElementById('cuenta-transferencia-opcional').dataset.opcionalAbre).toBe('llaves');
    for (const id of ['cuota', 'cuotaDia', 'llaves']) expect(document.querySelector(`[data-pregunta-id="${id}"]`).hidden).toBe(true);
    expect(document.querySelector('[data-pregunta-id="cuota"]').dataset.saltarQuita).toBe('#cuenta-cuota-toggle');
    expect(document.querySelector('[data-pregunta-id="llaves"]').dataset.saltarQuita).toBe('#cuenta-transferencia-toggle');
    // El papel tiene sus renglones.
    expect(document.querySelector('#cuenta-papel-cuota').dataset.papelDe).toBe('cuota cuotaDia');
    expect(document.querySelector('#cuenta-papel-llaves').dataset.papelDe).toBe('llaves');
  });
});
