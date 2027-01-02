/**
 * primer-uso.test.js - la primera vez en Finko (ADR 271).
 *
 * Cubre:
 * - htmlPasoNombre(): la pregunta, la casilla sin marcar, lo que falta y la
 *   variante para un niño.
 * - El borrador de los lugares: abrir, nombrar, quitar, el valor dudoso y lo
 *   guardado a medias.
 * - Las tarjetas (ADR 411): su orden, lo que dice arriba, la tecla grande, el
 *   otro lado, todos los logos y lo anotado.
 * - cuentaDelLugar() y guardarLugares(): las cuentas que se crean, y qué pasa
 *   si el celular no puede guardar.
 */

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { S, createInitialState } from '../../modules/core/state.js';
import { htmlPasoNombre, htmlLeer } from '../../modules/ui/onboarding.js';
import {
  LUGARES, OTRO_NUEVO, abrirLugar, billeteDe, cuentaDelLugar, dudaEnLugar, elQuePaga, encabezado, enOrden, guardarLugares, htmlAnotado, htmlHace, htmlLugaresDeInicio, htmlPasoLugares, htmlPie, htmlReverso, htmlTodos, lugarConEseNombre, nombrarLugar, preguntaDelLugar, leerBorrador, quitarLugar, responderDuda, teclaGrande,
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

  it('ponerle nombre a "Otro lugar" crea uno, y cambiarlo no crea otro (ADR 411)', () => {
    const uno = nombrarLugar(VACIO, OTRO_NUEVO, 'Confiar');
    expect(uno).toEqual({ lugares: [lugar('otro', null, 'Confiar')], abierto: 'otro' });
    expect(nombrarLugar({ ...uno, lugares: [lugar('otro', 5, 'Confiar')] }, 'otro', 'Mi alcancía').lugares).toEqual([lugar('otro', 5, 'Mi alcancía')]);
    expect(nombrarLugar({ lugares: [lugar('otro', 5, 'Confiar')], abierto: null }, OTRO_NUEVO, 'Tía').lugares.map(l => l.id)).toEqual(['otro', 'otro-2']);
    expect(nombrarLugar(VACIO, OTRO_NUEVO, 'x'.repeat(90)).lugares[0].nombre).toHaveLength(40);
  });

  it('un nombre que ya está lleva a ese lugar, aunque se escriba distinto (ADR 411)', () => {
    const b = { lugares: [lugar('otro', 5, 'Alcancía')], abierto: null };
    expect(['alcancia', 'BANCO DE BOGOTÁ', 'bogota', 'nubank', 'Cooperativa'].map(n => lugarConEseNombre(b, n))).toEqual(['otro', 'bogota', 'bogota', 'nu', null]);
    expect(lugarConEseNombre(b, 'Alcancía', 'otro')).toBeNull();
  });

  it('un valor de menos de mil o de mil millones se revisa una sola vez (ADR 382 D4)', () => {
    expect([null, 0, 999, 1_000, 999_999_999, 1_000_000_000].map(monto => dudaEnLugar({ monto }))).toEqual([null, null, 'poco', null, null, 'mucho']);
    const b = { lugares: [lugar('nequi', 50)], abierto: 'nequi' };
    expect(responderDuda(b, true).lugares[0].monto).toBe(50_000);
    expect(dudaEnLugar(responderDuda(b).lugares[0])).toBeNull();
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
  it('al empezar hay una tarjeta por banco, "Otro lugar" al final y la salida, sin botón principal', () => {
    const d = div(htmlPasoLugares(VACIO, { nombre: 'Ana' }));
    expect([...d.querySelectorAll('.tl-tarjeta')].map(t => t.dataset.tarjeta)).toEqual([...LUGARES.slice(0, -1).map(l => l.id), OTRO_NUEVO]);
    expect(d.querySelector('.pu-globo').textContent).toBe('¡Mucho gusto, Ana!');
    expect(d.querySelector('#lugares-titulo').textContent).toBe('Anota dónde está tu dinero');
    expect(d.querySelector('[type="submit"], .tl-total')).toBeNull();
    expect(d.querySelector('[data-action="onboarding-despues"]').textContent.trim()).toBe('Lo hago después');
    expect(d.querySelector('[data-action="lugar-todos"]').textContent.trim()).toBe('Ver todos');
  });

  it('en Inicio sin cuentas, la pregunta y los seis lugares; un nombre que no cabe no va en el saludo (ADR 410)', () => {
    const d = div(htmlLugaresDeInicio('<i>Ana</i> Ruiz'));
    expect(d.querySelector('.pu-globo').textContent).toBe('¡Hola, <i>Ana</i>!');
    expect(d.querySelector('#hero-lugares-titulo').textContent).toBe('¿Dónde tienes tu dinero?');
    expect(d.querySelectorAll('.pu-sitio > .logo-suelto')).toHaveLength(6);
    for (const nombre of ['W'.repeat(40), '', undefined]) expect(div(htmlLugaresDeInicio(nombre)).querySelector('.pu-globo').textContent).toBe('¡Hola!');
  });

  it('al registrar sin cuentas dice para qué, sin "Lo hago después" (ADR 364)', () => {
    const d = div(htmlPasoLugares(VACIO, { nombre: 'Ana', pedido: { titulo: 'Ya casi', dice: 'Dime de dónde salió', boton: 'Guardar', volver: 'Volver' } }));
    expect(d.querySelector('.pu-globo').textContent).toBe('Ya casi, Ana');
    expect(d.querySelector('#lugares-titulo').textContent).toBe('Dime de dónde salió');
    expect(d.querySelector('.pu-despues')).toBeNull();
  });

  it('con algo anotado: su valor y su chulo en la tarjeta, el total y el botón', () => {
    const d = div(htmlPasoLugares({ lugares: [lugar('nequi', 420_000), lugar('efectivo', 60_000)], abierto: null }));
    const nequi = d.querySelector('[data-tarjeta="nequi"]');
    expect(nequi.hasAttribute('data-anotado')).toBe(true);
    expect(nequi.querySelector('.tl-cuanto').textContent).toBe('$420.000');
    expect(nequi.querySelector('.tl-cuanto .tl-visto')).not.toBeNull();
    expect(nequi.querySelector('.tl-cara').getAttribute('aria-label')).toBe('Nequi, $420.000. Cambiar');
    expect(d.querySelector('[data-tarjeta="daviplata"] .tl-cuanto').textContent).toBe('¿Cuánto tienes?');
    expect(d.querySelector('#lugares-suma').textContent).toBe('$480.000');
    expect(d.querySelector('[type="submit"]').textContent).toBe('Continuar');
  });

  it('0 también es una respuesta', () => {
    const d = div(htmlPasoLugares({ lugares: [lugar('efectivo', 0)], abierto: null }));
    expect(d.querySelector('[data-tarjeta="efectivo"] .tl-cuanto').textContent).toBe('$0');
    expect(d.querySelector('[type="submit"]')).not.toBeNull();
  });

  it('un lugar propio va después de los bancos, con su inicial, y su nombre se escapa', () => {
    const b = { lugares: [lugar('otro', 5_000, '<b>x</b>'), lugar('otro-2', 6_000, 'élite')], abierto: null };
    expect(enOrden(b).slice(-3)).toEqual(['otro', 'otro-2', OTRO_NUEVO]);
    const d = div(htmlPasoLugares(b));
    expect(d.querySelector('[data-tarjeta="otro"] .tl-nombre').textContent).toBe('<b>x</b>');
    expect(d.querySelector('[data-tarjeta="otro-2"] .tl-inicial').textContent).toBe('É');
    expect(div(htmlAnotado(b)).querySelector('.tl-fila__nombre').textContent).toBe('<b>x</b>');
  });

  it('el billete de adelante dice cuánto hay', () => {
    expect([null, 0, 9_999, 10_000, 20_000, 50_000, 99_999, 100_000].map(billeteDe)).toEqual([5, 1, 1, 2, 3, 4, 4, 5]);
  });

  it('la pregunta nombra el lugar', () => {
    const con = (l) => preguntaDelLugar({ lugares: [l], abierto: l.id }, l.id);
    expect(con(lugar('nequi'))).toBe('¿Cuánto tienes en Nequi?');
    expect(con(lugar('efectivo'))).toBe('¿Cuánto tienes en efectivo?');
    expect(con(lugar('otro', null, 'Cooperativa de mi pueblo'))).toBe('¿Cuánto tienes en Cooperativa de mi pueblo?');
  });

  it('por el otro lado se escribe el valor o el nombre', () => {
    const valor = div(htmlReverso({ lugares: [lugar('nequi', 420_000)], abierto: 'nequi' }));
    expect(valor.querySelector('#lugar-monto').value).toBe('420.000');
    expect(valor.querySelector('label[for="lugar-monto"]').textContent).toBe('¿Cuánto tienes en Nequi?');
    expect(valor.querySelector('[data-action="lugar-nombrar"]')).toBeNull();
    const propio = div(htmlReverso({ lugares: [lugar('otro', 5, 'Tía')], abierto: 'otro' }));
    expect(propio.querySelector('[data-action="lugar-nombrar"]').textContent).toBe('Cambiar el nombre');
    expect(div(htmlReverso(VACIO, { nombra: OTRO_NUEVO })).querySelector('#lugar-nombre').value).toBe('');
  });

  it('arriba se lee qué toca hacer', () => {
    const b = { lugares: [lugar('nequi', 50)], abierto: 'nequi' };
    const titulo = (...a) => encabezado(...a).titulo;
    expect(titulo(b)).toBe('Nequi?');
    expect(titulo(b, { duda: 'poco' })).toBe('¿Son $50 o $50.000?');
    expect(titulo(b, { duda: 'mucho' })).toBe('Es un valor muy alto');
    expect(titulo(b, { nombra: OTRO_NUEVO })).toBe('¿Cómo se llama?');
    expect(titulo({ ...b, abierto: null })).toBe('¿Dónde más tienes?');
    expect(titulo({ ...b, abierto: null }, { fallo: true })).toBe('No se guardó tu dinero');
    expect(div(htmlPie({ ...b, abierto: null }, { fallo: true })).textContent).toBe('Intentar otra vez');
  });

  it('la tecla grande dice lo que hace', () => {
    const tono = (l, d) => teclaGrande(l, d).tono;
    expect(tono(lugar('nequi'))).toBe('vuelve');
    expect(tono(lugar('nequi'), { tenia: true })).toBe('quita');
    expect(tono(lugar('nequi', 0))).toBe('listo');
    expect(tono(lugar('nequi'), { mal: true })).toBe('listo');
  });

  it('un valor dudoso se contesta con dos teclas', () => {
    const b = { lugares: [lugar('nequi', 50)], abierto: 'nequi' };
    const teclas = (duda) => [...div(htmlHace(b, { duda })).querySelectorAll('button')].map(x => x.textContent);
    expect(teclas('poco')).toEqual(['Son $50.000', 'Son $50']);
    expect(teclas('mucho')).toEqual(['Corregir', 'Sí, es ese']);
  });

  it('"Ver todos": los nombres cortos en un renglón y, en los anotados, su valor; la cuenta conserva el nombre completo', () => {
    const d = div(htmlTodos({ lugares: [lugar('nu', 5_000), lugar('bbva', 18_400_000)], abierto: null }));
    const de = (id) => d.querySelector(`[data-lugar="${id}"]`);
    expect(d.querySelectorAll('.tl-todo')).toHaveLength(14);
    expect([de('bogota'), de('nu'), de('bbva')].map(x => x.querySelector('span').textContent)).toEqual(['Bogotá', '$5.000', '$18 mill.']);
    expect(d.querySelectorAll('.tl-visto')).toHaveLength(2);
    expect(de('bogota').getAttribute('aria-label')).toBe('Banco de Bogotá. Anotar cuánto tienes');
    expect(cuentaDelLugar({ id: 'scotiabank', monto: 0, nombre: '' }).nombre).toBe('Scotiabank Colpatria');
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
    const pregunta = abierto => div(htmlReverso({ ...b, abierto }, { pedido: PEDIDO })).querySelector('label[for="lugar-monto"]').textContent;
    expect(pregunta('nequi')).toBe('¿Cuánto tienes en Nequi?');
    expect(pregunta('bancolombia')).toBe('¿Cuánto te queda en Bancolombia?');
  });

  it('suma lo que salió a su cuenta y no toca las demás', () => {
    expect(guardarLugares({ lugares: [lugar('nequi', 1000), lugar('bancolombia', 300_000)], abierto: null }, PEDIDO)).toBe(true);
    expect(S.cuentas.map(c => c.saldo)).toEqual([1000, 318_500]);
  });

  it('un lugar con nombre y sin valor no crea una cuenta', () => {
    expect(guardarLugares({ lugares: [lugar('nequi', 1000), lugar('otro', null, 'Tía')], abierto: null })).toBe(true);
    expect(S.cuentas.map(c => c.nombre)).toEqual(['Nequi']);
  });
});
