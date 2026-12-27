/**
 * anotar-seccion.test.js - el + según la sección (ADR 293): lo que entiende
 * de una frase dicha ahí, y que solo ofrezca registrar (ADR 298).
 */
import { describe, it, expect } from 'vitest';
import { entender } from '../../modules/dominio/documentos/entender.js';
import { desdeElLugar, htmlDeLaSeccion, htmlEsOtraCosa, SECCIONES } from '../../modules/ui/anotar-seccion.js';

const CUENTAS = [{ id: 'n', nombre: 'Nequi', banco: 'Nequi', saldo: 342500 }, { id: 'b', nombre: 'Bancolombia', banco: 'Bancolombia', saldo: 3e6 }];
const DEUDAS = [{ id: 'd', label: 'Davivienda', monto: 900000 }, { id: 'v', label: 'Visa Bancolombia', monto: 200000 }];
const FIJOS = [{ id: 'l', label: 'Luz', monto: 90000, categoria: 'Servicios públicos', pendiente: true, marca: null }];

const _leer = lugar => (texto, tipo = '') => entender({ texto, tipo, enFijos: lugar === 'fijos', hoy: '2026-12-22', cuentas: CUENTAS, tarjetas: [], personales: [], deudas: DEUDAS, fijos: FIJOS, cuentaDeSiempre: () => 'n' }).lista[0];
const dicho = (texto, lugar) => desdeElLugar(_leer(lugar)(texto), { texto, lugar, releer: _leer(lugar) });

describe('la misma frase, según dónde se diga', () => {
  it.each([
    ['gast', 'Internet 95 mil', { tipo: 'gasto', monto: 95000 }],
    ['fijos', 'Internet 95 mil', { tipo: 'fijos', nombre: 'Internet', monto: 95000 }],
    ['fijos', 'Internet, 120 mil cada 6', { tipo: 'fijos', nombre: 'Internet', monto: 120000, diaPago: 6 }],
    ['deudas', 'Le debo 300 mil a mi hermana', { tipo: 'deudas', monto: 300000 }],
    ['deudas', 'Un crédito de 5 millones a 24 cuotas', { tipo: 'deudas', monto: 5000000 }],
    ['deudas', '2 millones', { tipo: 'deudas', nombre: '', monto: 2000000 }],
    ['deudas', 'Davivienda 410 mil', { tipo: 'deudas', nombre: 'Davivienda', monto: 410000 }],
    ['deudas', 'Tarjeta Nu, 800 mil', { tipo: 'deudas', nombre: 'Nubank', monto: 800000 }],
    ['deudas', 'Tarjeta Falabella, 300 mil', { tipo: 'deudas', nombre: 'Falabella', monto: 300000 }],
    ['presupuesto', 'Restaurantes 300 mil', { tipo: 'presupuesto', categoria: 'Restaurantes', monto: 300000 }],
    ['presupuesto', '80 mil en domicilios', { tipo: 'presupuesto', categoria: 'Restaurantes', subcategoriaId: 'rest-domicilio', soloParte: true, monto: 80000 }],
    ['presupuesto', 'No más de 80 mil en domicilios', { tipo: 'presupuesto', subcategoriaId: 'rest-domicilio', soloParte: true }],
  ])('en #%s, "%s"', (lugar, frase, espera) => { expect(dicho(frase, lugar)).toMatchObject(espera); });

  it.each(['fijos', 'deudas', 'presupuesto'])('un almuerzo sigue siendo un gasto en #%s', (lugar) => {
    expect(dicho('Almuerzo 18 mil', lugar)).toMatchObject({ tipo: 'gasto', nombre: 'Almuerzo', monto: 18000 });
  });
});

describe('lo que ya existe no se paga desde aquí (ADR 298)', () => {
  it.each(['Luz 95 mil', 'El recibo de la luz, 95 mil', 'Ya llegó el recibo de la luz, 95 mil'])('"%s" deja cuánto llegó: nadie dijo que lo pagó', (frase) => {
    expect(dicho(frase, 'fijos')).toMatchObject({ tipo: 'pago-fijo', fijoId: 'l', monto: 95000, soloValor: true });
  });
  it('si dice que lo pagó, se le cree', () => {
    expect(dicho('Pagué la luz, 95 mil con Nequi', 'fijos')).toMatchObject({ tipo: 'pago-fijo', fijoId: 'l', monto: 95000, cuentaId: 'n', soloValor: false });
    expect(dicho('Aboné 500 mil a Davivienda', 'deudas')).toMatchObject({ tipo: 'abono', deudaId: 'd', monto: 500000 });
  });
  it('fuera de Fijos, la frase queda como la entendió', () => {
    expect(dicho('Pagué la luz, 95 mil', 'gast')).not.toHaveProperty('soloValor');
  });
});

describe('lo que se ve', () => {
  const caja = html => { const el = document.createElement('div'); el.innerHTML = html; return el; };
  const d = { cuentas: CUENTAS, tarjetas: [], ocultos: false, seguido: '' };

  it('cada sección donde se anota pregunta lo suyo (ADR 324)', () => {
    expect(Object.keys(SECCIONES)).toEqual(['gast', 'fijos', 'deudas', 'presupuesto', 'fondo', 'apartados', 'metas', 'inversion', 'personales']);
  });

  it('en Día a día, las cuentas con su saldo; con los valores ocultos, sin él', () => {
    expect(caja(htmlDeLaSeccion('gast', d)).textContent).toContain('$342.500');
    expect(caja(htmlDeLaSeccion('gast', { ...d, ocultos: true })).textContent).not.toContain('$342.500');
    expect(caja(htmlDeLaSeccion('gast', { ...d, cuentas: [] })).textContent).toContain('Llenar a mano');
  });

  it.each([['fijos', '¿Qué quieres crear?'], ['deudas', '¿A quién le debes?']])('en #%s se elige qué se crea, y nada paga ni abona', (lugar, pregunta) => {
    const html = caja(htmlDeLaSeccion(lugar, d));
    expect(html.querySelector('h3').textContent).toBe(pregunta);
    const tejas = [...html.querySelectorAll('[data-tipo]')];
    expect(tejas.length).toBeGreaterThan(1);
    expect(new Set(tejas.map(b => b.dataset.tipo))).toEqual(new Set([lugar]));
    expect(html.textContent).not.toMatch(/pagar|pagaste|abon/i);
  });

  it('sus formas y sus ejemplos tampoco hablan de pagar', () => {
    for (const lugar of ['fijos', 'deudas']) {
      const { titulo, ejemplos, formas } = SECCIONES[lugar];
      expect([titulo, ...ejemplos, ...formas.map(x => x.texto)].join(' ')).not.toMatch(/pagué|pagaste|abon|comprobante/i);
      for (const e of ejemplos) expect(dicho(e.replaceAll('"', ''), lugar).tipo, e).toBe(lugar);
    }
  });

  it('"Esto parece un gasto" solo sale si no es de ahí', () => {
    expect(htmlEsOtraCosa({ tipo: 'abono' }, 'deudas')).toBe('');
    expect(htmlEsOtraCosa({ tipo: 'gasto' }, 'dash')).toBe('');
    const otra = caja(htmlEsOtraCosa({ tipo: 'gasto' }, 'deudas')).textContent;
    expect(otra).toContain('Se guarda en Día a día. Tú sigues en Deudas.');
    expect(otra).toContain('No, es una deuda');
  });
});
