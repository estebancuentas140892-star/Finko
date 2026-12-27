/** factura-viva.test.js - la factura que se va llenando (ADR 326). */

import { describe, expect, it } from 'vitest';
import { datosDeLaFactura as datosDelMas } from '../../modules/ui/apunte.js';
import { datosDeLaFactura, htmlColilla, htmlFactura, htmlLoQueFalta, htmlTarjeta } from '../../modules/ui/anotar-vista.js';
import { htmlPorLlenar, htmlRenglones, recordarRenglones } from '../../modules/ui/factura-viva.js';

const HOY = '2026-12-22';
const NEQUI = { id: 'n', nombre: 'Nequi', banco: 'Nequi', saldo: 200000 };
const VISA = { id: 'v', descripcion: 'Visa <b>' };
const D = { cuentas: [NEQUI], tarjetas: [VISA], hoyISO: HOY, personalizadas: [], nivel: 'intermedio' };
const gasto = (con = {}) => ({ tipo: 'gasto', monto: 18000, nombre: 'Almuerzo', fecha: HOY, categoria: null, cuentaId: 'n', ...con });
const ingreso = (con = {}) => ({ tipo: 'ingreso', monto: 900000, nombre: 'Sueldo', fecha: HOY, cuentaId: 'n', ...con });
const dom = (html) => { const x = document.createElement('div'); x.innerHTML = html; return x; };
const textos = (raiz, sel) => [...raiz.querySelectorAll(sel)].map(e => e.textContent.replace(/\s+/g, ' ').trim());
const hojas = lista => ({ llenos: lista.filter(d => d.valor).map(d => d.hoja), faltan: lista.filter(d => !d.valor && d.falta).map(d => d.hoja) });

describe('cada dato está una sola vez: en la factura o entre lo que falta', () => {
  it('un gasto: al escoger la categoría, entra', () => {
    expect(hojas(datosDeLaFactura(gasto(), D))).toEqual({ llenos: ['cuenta', 'fecha'], faltan: ['categoria', 'archivo'] });
    expect(hojas(datosDeLaFactura(gasto({ categoria: 'Restaurantes' }), { ...D, conFactura: true }))).toEqual({ llenos: ['categoria', 'cuenta', 'fecha', 'foto'], faltan: [] });
  });
  it('con tarjeta, también a cuántas cuotas', () => {
    const conTarjeta = datosDeLaFactura(gasto({ cuentaId: 'tc:v', cuotas: 6 }), D);
    expect(conTarjeta.find(d => d.hoja === 'cuotas').valor).toBe('6 cuotas');
    expect(conTarjeta.find(d => d.hoja === 'cuenta').valor).toContain('Visa &lt;b&gt;');
  });
  it('un ingreso: a dónde llegó y si se repite', () => {
    expect(hojas(datosDeLaFactura(ingreso({ cuentaId: null }), D))).toEqual({ llenos: ['fecha'], faltan: ['cuenta', 'repite'] });
    expect(hojas(datosDeLaFactura(ingreso(), { ...D, repite: { frecuencia: 'Mensual' } }))).toEqual({ llenos: ['cuenta', 'fecha', 'repite'], faltan: [] });
  });
  it('lo que alguien paga de lo que debe no se repite', () => expect(hojas(datosDeLaFactura(ingreso({ personaId: 'p' }), D)).faltan).toEqual([]));
  it('sin cuentas ni tarjetas, un gasto no pregunta con qué se pagó', () => expect(hojas(datosDeLaFactura(gasto({ cuentaId: null }), { ...D, cuentas: [], tarjetas: [] })).faltan).toEqual(['categoria', 'archivo']));
  it('en el + lleva lo mismo', () => {
    expect(hojas(datosDelMas(gasto(), { ...D, retiro: false, parece: false }))).toEqual({ llenos: ['cuenta', 'fecha'], faltan: ['categoria', 'factura'] });
    expect(hojas(datosDelMas(gasto(), { ...D, retiro: false, parece: true })).faltan).toEqual(['categoria']);
    expect(hojas(datosDelMas({ tipo: 'transferir', fecha: HOY, cuentaId: 'n', destinoId: null }, { ...D, retiro: false, parece: false })).faltan).toEqual(['otraCuenta', 'paraQuien']);
  });
});

describe('lo que falta', () => {
  it('lo necesario va primero y se nombra', () => {
    const x = dom(htmlLoQueFalta(ingreso({ cuentaId: null }), D));
    expect(textos(x, 'button')).toEqual(['¿A dónde llegó?', '¿Se repite?']);
    expect(textos(x, '[data-necesario]')).toEqual(['¿A dónde llegó?']);
    expect(x.querySelector('[role="group"]').getAttribute('aria-label')).toBe('Falta');
  });
  it('si nada hace falta, se puede agregar; si no hay nada, no queda la caja', () => {
    expect(dom(htmlLoQueFalta(gasto(), D)).querySelector('p').textContent).toBe('Puedes agregar');
    expect(htmlPorLlenar([{ hoja: 'fecha', rotulo: 'Fecha', valor: 'Hoy' }], { accion: 'x' })).toBe('');
  });
});

describe('lo que se resalta', () => {
  const renglon = (hoja, valor) => ({ hoja, rotulo: hoja, valor });
  it('solo lo que cambió en la misma factura', () => {
    const recuerda = recordarRenglones();
    const a = {};
    expect([...recuerda([renglon('fecha', 'Hoy')], a)]).toEqual([]);
    expect([...recuerda([renglon('fecha', 'Hoy'), renglon('cuenta', 'Nequi')], a)]).toEqual(['cuenta']);
    expect([...recuerda([renglon('fecha', 'Ayer'), renglon('cuenta', 'Nequi')], a)]).toEqual(['fecha']);
    expect([...recuerda([renglon('fecha', 'Hoy')], {})]).toEqual([]);
  });
  it('el renglón nuevo lleva su marca', () => expect(textos(dom(htmlRenglones([renglon('a', '1'), renglon('b', '2')], { accion: 'x', nuevos: new Set(['b']) })), '.fac__fila--nueva')).toEqual(['b 2']));
});

describe('lo que llega leído', () => {
  const compra = { hora: '18:42', factura: 'SETT 48213', nit: '900123456-1' };
  const leida = nivel => dom(htmlFactura(gasto(), { ...D, nivel, compra, impuestos: [{ nombre: 'IVA', valor: 14200 }], rotulo: 'Factura leída' }));
  it('la hora va con la fecha y la foto es un renglón', () => {
    const filas = textos(leida('principiante'), 'button.fac__fila');
    expect(filas).toContain('Fecha Hoy, 6:42 p. m.');
    expect(filas).toContain('Factura Ver la foto');
  });
  it('lo que solo se leyó va aparte y no se toca; a quien empieza no se le muestra', () => {
    expect(textos(leida('intermedio'), '.fac__fila--leida span')).toEqual(['Número', 'NIT', 'IVA']);
    expect(leida('intermedio').querySelectorAll('button.fac__fila--leida')).toHaveLength(0);
    expect(textos(leida('principiante'), '.fac__fila--leida')).toEqual([]);
  });
  it('la colilla dice de quién es y qué se descontó', () => {
    const x = dom(htmlColilla(ingreso(), { ...D, repite: {}, colilla: { empresa: 'La Cosecha', ganaste: 1000000, descuentos: 100000 } }));
    expect(textos(x, '.fac__fila--leida span')).toEqual(['Empresa', 'Ganaste', 'Te descontaron']);
    expect(textos(x, 'button.fac__fila')).toContain('Colilla Ver el archivo');
  });
});

it('lo que escribe la persona sale escapado', () => {
  const x = dom(htmlTarjeta(gasto({ nombre: '<img src=x>', categoria: '<i>rara</i>' }), D));
  expect(x.querySelectorAll('img, i')).toHaveLength(0);
});
