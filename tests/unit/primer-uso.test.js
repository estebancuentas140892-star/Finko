/**
 * primer-uso.test.js - la primera vez en Finko (ADR 271).
 *
 * Cubre:
 * - htmlPasoNombre(): la pregunta, la casilla sin marcar, lo que falta y la
 *   variante para un niño.
 * - El borrador de los lugares: abrir, quitar, lo que falta y lo guardado a
 *   medias.
 * - htmlPasoLugares(): lugares libres, abierto y listos, y la suma.
 * - cuentaDelLugar() y guardarLugares(): las cuentas que se crean, y qué pasa
 *   si el celular no puede guardar.
 */

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { S, createInitialState } from '../../modules/core/state.js';
import { htmlPasoNombre, htmlLeer } from '../../modules/ui/onboarding.js';
import {
  LUGARES, OTROS_LUGARES, abrirLugar, cuentaDelLugar, elQuePaga, faltaEnBorrador, guardarLugares, htmlOtrosLugares, htmlLugaresDeInicio, htmlPasoLugares, preguntaDelLugar, leerBorrador, quitarLugar, textoSuma,
} from '../../modules/ui/lugares.js';

const div = (html) => { const d = document.createElement('div'); d.innerHTML = html; return d; };
const lugar = (id, monto = null, nombre = '') => ({ id, monto, nombre });
const VACIO = { lugares: [], abierto: null };

describe('"¿Cómo te llamas?" (D1 y D2)', () => {
  it('pide el nombre y una casilla que empieza sin marcar', () => {
    const d = div(htmlPasoNombre());
    expect(d.querySelector('#onboarding-titulo').textContent).toBe('¿Cómo te llamas?');
    expect(d.querySelector('[name="acepto"]').checked).toBe(false);
    // Los tres documentos salen de "Leer", fuera de lo que se toca para aceptar (ADR 348 D5 y 392 D5).
    expect(d.querySelector('[data-action="onboarding-leer"]').textContent).toBe('Leer');
    expect([...div(htmlLeer()).querySelectorAll('[data-action="abrir-legal"]')].map(b => b.dataset.doc))
      .toEqual(['terminos-y-condiciones', 'tratamiento-de-datos-personales', 'politica-de-privacidad']);
    expect(d.querySelector('.pu-aceptar [data-action]')).toBeNull();
    expect(d.querySelector('[data-action="nube-codigo-nino"]')).not.toBeNull();
    expect(d.querySelector('.pu-falta')).toBeNull();
  });

  it('de cerca saluda solo a la persona adulta: la pantalla del niño no cambia (ADR 388)', () => {
    const [adulto, nino] = [div(htmlPasoNombre()), div(htmlPasoNombre({ nino: true }))];
    expect(adulto.querySelector('.pu--saludo .pu-globo').textContent).toBe('¡Hola! Soy TinoTe ayudo con tu dinero');
    expect(adulto.querySelector('label[for="onboarding-nombre"]').textContent).toBe('¿Cómo te llamas?');
    expect(nino.querySelector('.pu--saludo')).toBeNull();
    expect(nino.querySelector('label[for="onboarding-nombre"]').textContent).toBe('Escribe solo su nombre');
  });

  it('dice qué falta, junto a cada campo', () => {
    const d = div(htmlPasoNombre({ falta: ['nombre', 'casilla'] }));
    expect([...d.querySelectorAll('.pu-falta')].map(p => p.textContent)).toEqual(['Escribe tu nombre para seguir']);
    expect(d.querySelector('#onboarding-falta-casilla').textContent).toBe('Toca aquí para aceptar los términos');
    expect(d.querySelector('[name="nombre"]').getAttribute('aria-describedby')).toBe('onboarding-falta-nombre');
    expect(d.querySelector('[name="acepto"]').getAttribute('aria-describedby')).toBe('onboarding-falta-casilla');
  });

  it('para un niño, quien lo cuida acepta por él', () => {
    const d = div(htmlPasoNombre({ nino: true, nombre: '<b>Sara</b>' }));
    expect(d.querySelector('#onboarding-titulo').textContent).toBe('¿Cómo se llama?');
    expect(d.querySelector('.pu-casilla label').textContent).toContain('Soy su mamá, papá o quien lo cuida');
    expect(d.querySelector('[name="nombre"]').value).toBe('<b>Sara</b>');
    expect(d.querySelector('[data-action="onboarding-adulto"]').textContent).toBe('Es para mí');
  });

  it('quien ya aceptó y vuelve a corregir su nombre no ve las salidas', () => {
    const d = div(htmlPasoNombre({ nombre: 'Camilo', acepto: true, conSalidas: false }));
    expect(d.querySelector('[name="acepto"]').checked).toBe(true);
    expect(d.querySelector('[data-action="onboarding-nino"]')).toBeNull();
  });
});

describe('el borrador de los lugares (D3)', () => {
  it('abrir otro lugar deja listo el anterior, o lo quita si no se escribió nada', () => {
    const uno = abrirLugar(VACIO, 'nequi');
    expect(uno).toEqual({ lugares: [lugar('nequi')], abierto: 'nequi' });
    expect(abrirLugar(uno, 'efectivo').lugares).toEqual([lugar('efectivo')]);
    uno.lugares[0].monto = 0;
    expect(abrirLugar(uno, 'efectivo')).toEqual({ lugares: [lugar('nequi', 0), lugar('efectivo')], abierto: 'efectivo' });
  });

  it('"Otro lugar" se puede usar más de una vez', () => {
    const b = abrirLugar({ lugares: [lugar('otro', 5, 'Confiar')], abierto: 'otro' }, 'otro-2');
    expect(b.lugares.map(l => l.id)).toEqual(['otro', 'otro-2']);
  });

  it('dice qué falta: el nombre de otro lugar y el monto; 0 es un monto', () => {
    const con = (l) => faltaEnBorrador({ lugares: [l], abierto: l.id });
    expect(con(lugar('nequi'))).toBe('monto');
    expect(con(lugar('nequi', 0))).toBeNull();
    expect(con(lugar('otro', 100))).toBe('nombre');
    expect(faltaEnBorrador(VACIO)).toBeNull();
  });

  it('quitar el abierto lo cierra', () => {
    expect(quitarLugar({ lugares: [lugar('nequi', 1), lugar('efectivo')], abierto: 'efectivo' }, 'efectivo'))
      .toEqual({ lugares: [lugar('nequi', 1)], abierto: null });
  });

  it('lee lo guardado a medias y descarta lo que no reconoce', () => {
    expect(leerBorrador(undefined)).toEqual(VACIO);
    expect(leerBorrador({ lugares: [{ id: 'nequi', monto: 5 }, { id: 'banco-x' }, { id: 'efectivo', monto: 'x' }], abierto: 'banco-x' }))
      .toEqual({ lugares: [lugar('nequi', 5), lugar('efectivo')], abierto: null });
  });
});

describe('htmlPasoLugares()', () => {
  it('al empezar ofrece los seis lugares y la salida, sin botón principal', () => {
    const d = div(htmlPasoLugares(VACIO));
    expect([...d.querySelectorAll('.pu-sitio')].map(b => b.textContent.trim())).toEqual(LUGARES.map(l => l.nombre));
    expect(d.querySelectorAll('.pu-sitio > .logo-suelto')).toHaveLength(6);
    expect(d.querySelector('#lugares-titulo').textContent).toBe('Anota dónde está tu dinero');
    expect(d.querySelector('[type="submit"]')).toBeNull();
    expect(d.querySelector('[data-action="onboarding-despues"]').textContent.trim()).toBe('Lo hago después');
  });

  it('en Inicio sin cuentas, la pregunta y los seis lugares; un nombre que no cabe no va en el saludo (ADR 410)', () => {
    const d = div(htmlLugaresDeInicio('<i>Ana</i> Ruiz'));
    expect(d.querySelector('.pu-globo').textContent).toBe('¡Hola, <i>Ana</i>!');
    expect(d.querySelector('#hero-lugares-titulo').textContent).toBe('¿Dónde tienes tu dinero?');
    expect(d.querySelectorAll('.pu-sitio > .logo-suelto')).toHaveLength(6);
    for (const nombre of ['W'.repeat(40), '', undefined]) expect(div(htmlLugaresDeInicio(nombre)).querySelector('.pu-globo').textContent).toBe('¡Hola!');
  });

  it('al registrar sin cuentas sigue la pregunta que dice para qué, sin "Lo hago después" (ADR 364 y 409)', () => {
    const d = div(htmlPasoLugares(VACIO, { nombre: 'Ana', pedido: { titulo: 'Ya casi', dice: 'Dime de dónde salió', boton: 'Listo', volver: 'Volver' } }));
    expect(d.querySelector('.pu-globo span').textContent).toBe('Dime de dónde salió');
    expect(d.querySelectorAll('.pu--pide .pu-lugar')).toHaveLength(6);
    expect(d.querySelector('.pu-despues')).toBeNull();
  });

  it('el abierto va solo y suma con el listo, que se cambia al volver a la lista (ADR 363)', () => {
    const b = { lugares: [lugar('nequi', 420_000), lugar('efectivo', 60_000)], abierto: 'efectivo' };
    const d = div(htmlPasoLugares(b));
    expect(d.querySelector('#lugar-monto').value).toBe('60.000');
    expect(d.querySelector('#lugar-nombre')).toBeNull();
    expect(d.querySelectorAll('.pu-lugar, .pu-listo')).toHaveLength(0);
    expect(d.querySelector('[data-action="lugar-agregar"]')).not.toBeNull();
    expect(d.querySelector('#lugar-nota').textContent).toBe('En total tienes $480.000');
    const lista = div(htmlPasoLugares({ ...b, abierto: null }));
    expect(lista.querySelector('.pu-listo').textContent.replace(/\s+/g, ' ').trim()).toBe('Cambiar Nequi $420.000');
    expect(lista.querySelectorAll('.pu-lugar')).toHaveLength(3);
  });

  it('el total va arriba y "Otro lugar" en el pie, también sin lugares por ofrecer (ADR 383)', () => {
    const todos = LUGARES.filter(l => l.id !== 'otro').map(l => lugar(l.id, 10_000));
    const d = div(htmlPasoLugares({ lugares: todos, abierto: null }));
    expect(d.querySelector('.pu-cuadro .pu-total').textContent.replace(/\s+/g, ' ')).toBe('En total tienes $50.000');
    expect([...d.querySelectorAll('.pu__pie button')].map(b => b.textContent.trim())).toEqual(['Otro lugar', 'Ver mi dinero']);
    expect(d.querySelector('.pu-lugares')).toBeNull();
    expect(div(htmlPasoLugares({ lugares: [lugar('nequi', 5)], abierto: null })).querySelector('.pu-total').hidden).toBe(true);
  });

  it('el total ya está cuando se abre el segundo lugar, antes de escribir', () => {
    expect(textoSuma({ lugares: [lugar('nequi', 5_000), lugar('efectivo')], abierto: 'efectivo' })).toBe('$5.000');
  });

  it('un total larguísimo baja de tamaño', () => {
    const largo = (monto) => div(htmlPasoLugares({ lugares: [lugar('nequi', monto), lugar('efectivo', 0)], abierto: null })).querySelector('#lugares-suma').dataset.largo;
    expect([1_500_000, 75_000_000, 750_000_000_000].map(largo)).toEqual(['corto', 'medio', 'largo']);
  });

  it('la pregunta nombra el lugar, y uno largo no la parte (ADR 408)', () => {
    const con = (l) => preguntaDelLugar({ lugares: [l], abierto: l.id }, l.id);
    expect(con(lugar('nequi'))).toBe('¿Cuánto tienes en Nequi?');
    expect(con(lugar('efectivo'))).toBe('¿Cuánto tienes en efectivo?');
    expect(con({ ...lugar('otro'), nombre: 'Alcancía' })).toBe('¿Cuánto tienes en Alcancía?');
    expect(con({ ...lugar('otro'), nombre: '' })).toBe('¿Cuánto tienes en otro lugar?');
    expect(con({ ...lugar('otro'), nombre: 'Cooperativa de mi pueblo' })).toBe('¿Cuánto tienes ahí?');
  });

  it('el valor lleva su logo, y debajo una sola línea', () => {
    const d = div(htmlPasoLugares({ lugares: [lugar('nequi', 420_000)], abierto: 'nequi' }));
    expect(d.querySelector('.pu-valor > .logo-suelto')).not.toBeNull();
    expect(d.querySelector('#lugar-nota').hidden).toBe(true);
    expect([...d.querySelectorAll('.pu__pie button')].map(b => b.textContent.trim())).toEqual(['Continuar', 'Otro lugar']);
  });

  it('con un solo monto no hay suma; en cero lo dice con calma', () => {
    const b = { lugares: [lugar('daviplata', 0)], abierto: 'daviplata' };
    expect(textoSuma(b)).toBe('');
    expect(div(htmlPasoLugares(b)).querySelector('#lugar-nota').hidden).toBe(false);
  });

  it('dice qué falta y qué pasó si no se guardó', () => {
    const b = { lugares: [lugar('otro')], abierto: 'otro' };
    expect(div(htmlPasoLugares(b, { falta: 'nombre' })).querySelector('.pu-falta').textContent).toBe('Escribe cómo lo llamas');
    const d = div(htmlPasoLugares({ ...b, abierto: null, lugares: [lugar('nequi', 5)] }, { fallo: true }));
    expect(d.querySelector('.pu-fallo b').textContent).toBe('No se guardó tu dinero');
    expect(d.querySelector('[type="submit"]').textContent).toBe('Intentar otra vez');
  });

  it('cada banco se lee en un renglón, y la cuenta y el lector de pantalla conservan el nombre completo (ADR 355 D7)', () => {
    const cuadros = [...div(htmlOtrosLugares()).querySelectorAll('.pu-lugar')];
    for (const c of cuadros) expect(c.textContent.trim()).not.toContain(' ');
    expect(cuadros.find(c => c.dataset.lugar === 'bogota').getAttribute('aria-label')).toBe('Banco de Bogotá');
    expect(cuadros.find(c => c.dataset.lugar === 'nu').hasAttribute('aria-label')).toBe(false);
    expect(cuentaDelLugar({ id: 'scotiabank', monto: 0, nombre: '' }).nombre).toBe('Scotiabank Colpatria');
  });

  it('"Otro lugar" abre más bancos: el que ya se usó no sale y el que falta se escribe', () => {
    expect(div(htmlPasoLugares(VACIO)).querySelector('[data-action="lugar-otros"]').textContent.trim()).toBe('Otro lugar');
    const d = div(htmlOtrosLugares([lugar('nu', 5)]));
    expect([...d.querySelectorAll('.pu-lugar')].map(b => b.dataset.lugar)).toEqual([...OTROS_LUGARES.map(l => l.id).filter(id => id !== 'nu'), 'otro-nuevo']);
    expect(d.querySelector('[data-lugar="otro-nuevo"]').textContent.trim()).toBe('Otro');
    expect(d.querySelector('h2').textContent).toBe('¿Dónde más?');
    expect(div(htmlOtrosLugares(OTROS_LUGARES)).querySelectorAll('.pu-lugar')).toHaveLength(1);
  });

  it('el nombre de otro lugar se escapa', () => {
    const d = div(htmlPasoLugares({ lugares: [lugar('otro', 5, '<b>x</b>')], abierto: null }));
    expect(d.querySelector('.pu-listo__nombre').textContent).toBe('<b>x</b>');
  });
});

describe('guardar los lugares (D3)', () => {
  beforeEach(() => { Object.assign(S, createInitialState()); localStorage.clear(); });
  afterEach(() => { vi.restoreAllMocks(); vi.unstubAllGlobals(); });

  it('cada lugar es una cuenta con lo que la persona dijo', () => {
    expect(cuentaDelLugar(lugar('nequi', 200_000))).toMatchObject({ nombre: 'Nequi', banco: 'Nequi', saldo: 200_000, activa: true });
    expect(cuentaDelLugar(lugar('bancolombia', 1))).toMatchObject({ nombre: 'Bancolombia', tipo: 'Ahorros' });
    expect(cuentaDelLugar(lugar('nu', 1))).toMatchObject({ nombre: 'Nu', banco: 'Nubank', tipo: 'Nubank' });
    expect(cuentaDelLugar(lugar('avvillas', 1))).toMatchObject({ nombre: 'AV Villas', banco: 'Banco AV Villas', tipo: 'Ahorros' });
    expect(cuentaDelLugar(lugar('efectivo', 1))).toMatchObject({ nombre: 'Efectivo', tipo: 'Efectivo' });
    expect(cuentaDelLugar(lugar('otro', 1, 'Cooperativa'))).toMatchObject({ nombre: 'Cooperativa', banco: 'Otro', icono: 'c-edificio' });
  });

  it('crea las cuentas y olvida el borrador', () => {
    S.config.primerUso = { lugares: [], abierto: null };
    expect(guardarLugares({ lugares: [lugar('nequi', 5), lugar('efectivo', 0)], abierto: null })).toBe(true);
    expect(S.cuentas.map(c => [c.nombre, c.saldo])).toEqual([['Nequi', 5], ['Efectivo', 0]]);
    expect(S.config.primerUso).toBeUndefined();
    expect(JSON.parse(localStorage.getItem('fk_v1')).cuentas).toHaveLength(2);
  });

  it('si el celular no puede guardar, no deja cuentas y conserva lo escrito', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.stubGlobal('localStorage', { getItem: () => null, setItem: () => { throw new DOMException('quota', 'QuotaExceededError'); }, removeItem: () => {}, clear: () => {} });
    const b = { lugares: [lugar('nequi', 5)], abierto: null };
    expect(guardarLugares(b)).toBe(false);
    expect(S.cuentas).toEqual([]);
    expect(S.config.primerUso).toEqual(b);
    vi.unstubAllGlobals();
    expect(guardarLugares(b)).toBe(true);
  });
});

describe('El lugar que se pide al registrar (ADR 364)', () => {
  const PEDIDO = { titulo: 'Falta un dato', dice: 'Dime cuánto te queda.', boton: 'Guardar el gasto', volver: 'Tu gasto', sale: 18_500, banco: 'Bancolombia' };
  beforeEach(() => { Object.assign(S, createInitialState()); });

  it('paga el banco que se nombró o, si no está, el primero', () => {
    const b = { lugares: [lugar('nequi', 1), lugar('bancolombia', 2)], abierto: null };
    expect(elQuePaga(b, PEDIDO)).toBe('bancolombia');
    expect(elQuePaga(b, { ...PEDIDO, banco: null })).toBe('nequi');
  });

  it('pregunta cuánto queda solo en el que paga', () => {
    const b = { lugares: [lugar('nequi'), lugar('bancolombia', 2)], abierto: 'nequi' };
    const pregunta = abierto => div(htmlPasoLugares({ ...b, abierto }, { pedido: PEDIDO })).querySelector('label[for="lugar-monto"]').textContent;
    expect(pregunta('nequi')).toBe('¿Cuánto tienes en Nequi?');
    expect(pregunta('bancolombia')).toBe('¿Cuánto te queda en Bancolombia?');
  });

  it('suma lo que salió a su cuenta y no toca las demás', () => {
    expect(guardarLugares({ lugares: [lugar('nequi', 1000), lugar('bancolombia', 300_000)], abierto: null }, PEDIDO)).toBe(true);
    expect(S.cuentas.map(c => c.saldo)).toEqual([1000, 318_500]);
  });

  it('no deja para después, y un nombre largo no va en el título', () => {
    const d = div(htmlPasoLugares(VACIO, { nombre: 'Maximiliano', pedido: { ...PEDIDO, titulo: 'Antes de anotar' } }));
    expect(d.querySelector('.pu-despues')).toBeNull();
    expect(d.querySelector('.pu-globo b').textContent).toBe('Antes de anotar');
  });
});
