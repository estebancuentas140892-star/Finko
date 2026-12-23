/**
 * anotar-seccion.test.js - el + según la sección (ADR 293): lo que entiende
 * de una frase dicha ahí, y lo que ofrece con un toque.
 */
import { describe, it, expect } from 'vitest';
import { cuentaDicha } from '../../modules/dominio/documentos/entender.js';
import { entender } from '../../modules/dominio/documentos/entender.js';
import { deLaSeccion, desdeElLugar, htmlDeLaSeccion, htmlEsOtraCosa, SECCIONES } from '../../modules/ui/anotar-seccion.js';

const CUENTAS = [{ id: 'n', nombre: 'Nequi', banco: 'Nequi', saldo: 342500 }, { id: 'b', nombre: 'Bancolombia', banco: 'Bancolombia', saldo: 3e6 }];
const DEUDAS = [{ id: 'd', label: 'Davivienda', monto: 900000 }, { id: 'v', label: 'Visa Bancolombia', monto: 200000 }];
const FIJOS = [{ id: 'l', label: 'Luz', monto: 90000, categoria: 'Servicios públicos', pendiente: true, marca: null }];
const ABONO = { tipo: 'abono', id: 'd', nombre: 'Davivienda', valor: 410000 };
const PAGO = { tipo: 'pago-fijo', id: 'l', nombre: 'Luz', valor: 90000 };

const _leer = lugar => texto => entender({ texto, enFijos: lugar === 'fijos', hoy: '2026-12-22', cuentas: CUENTAS, tarjetas: [], personales: [], deudas: DEUDAS, fijos: FIJOS, cuentaDeSiempre: () => 'n' }).lista[0];
const dicho = (texto, lugar, elegido = null) => desdeElLugar(_leer(lugar)(texto), { texto, lugar, elegido, conCuenta: cuentaDicha(texto, CUENTAS), releer: _leer(lugar) });

describe('la misma frase, según dónde se diga', () => {
  it.each([
    ['fijos', 'Luz 95 mil', { tipo: 'pago-fijo', fijoId: 'l', monto: 95000 }],
    ['gast', 'Internet 95 mil', { tipo: 'gasto', monto: 95000 }],
    ['fijos', 'Internet 95 mil', { tipo: 'pago-fijo', fijoId: null, monto: 95000 }],
    ['deudas', 'Davivienda 410 mil', { tipo: 'abono', deudaId: 'd', monto: 410000 }],
    ['presupuesto', 'Restaurantes 300 mil', { tipo: 'presupuesto', categoria: 'Restaurantes', monto: 300000 }],
    ['presupuesto', '80 mil en domicilios', { tipo: 'presupuesto', categoria: 'Restaurantes', subcategoriaId: 'rest-domicilio', soloParte: true, monto: 80000 }],
    ['presupuesto', 'No más de 80 mil en domicilios', { tipo: 'presupuesto', subcategoriaId: 'rest-domicilio', soloParte: true }],
  ])('en #%s, "%s"', (lugar, frase, espera) => { expect(dicho(frase, lugar)).toMatchObject(espera); });

  it.each(['fijos', 'deudas', 'presupuesto'])('un almuerzo sigue siendo un gasto en #%s', (lugar) => {
    expect(dicho('Almuerzo 18 mil', lugar)).toMatchObject({ tipo: 'gasto', nombre: 'Almuerzo', monto: 18000 });
  });
});

describe('con una deuda o un pago fijo ya elegido', () => {
  it('un valor solo va a esa deuda, con la cuenta que se diga', () => {
    expect(dicho('500 mil', 'deudas', ABONO)).toMatchObject({ tipo: 'abono', deudaId: 'd', nombre: 'Davivienda', monto: 500000, cuentaId: null });
    expect(dicho('Aboné 500 mil con Bancolombia', 'deudas', ABONO)).toMatchObject({ tipo: 'abono', deudaId: 'd', monto: 500000, cuentaId: 'b' });
  });
  it('sin valor, el abono es la cuota', () => {
    expect(dicho('Ya pagué la cuota', 'deudas', ABONO)).toMatchObject({ tipo: 'abono', deudaId: 'd', monto: 410000 });
  });
  it('"95 mil con Nequi" paga ese fijo', () => {
    expect(dicho('95 mil con Nequi', 'fijos', PAGO)).toMatchObject({ tipo: 'pago-fijo', fijoId: 'l', monto: 95000, cuentaId: 'n' });
  });
  it('si se nombra otra cosa, no se le pega a la elegida', () => {
    expect(dicho('Almuerzo 18 mil', 'deudas', ABONO)).toMatchObject({ tipo: 'gasto', nombre: 'Almuerzo' });
  });
});

describe('lo que se ve', () => {
  const caja = html => { const el = document.createElement('div'); el.innerHTML = html; return el; };
  const d = { opcion: '', elegido: null, hay: [], pendientes: false, cuentas: CUENTAS, tarjetas: [], ocultos: false, seguido: '' };
  const que = [{ id: 'd', nombre: 'Davivienda <b>', valor: 410000, sub: 'Debes $900.000', son: '' }];

  it('solo cuatro secciones preguntan lo suyo', () => {
    expect(Object.keys(SECCIONES)).toEqual(['gast', 'fijos', 'deudas', 'presupuesto']);
    expect(deLaSeccion('metas')).toBeNull();
    expect(deLaSeccion('deudas', ABONO).titulo).toBe('¿Cuánto abonaste?');
  });

  it('en Día a día, las cuentas con su saldo; con los valores ocultos, sin él', () => {
    expect(caja(htmlDeLaSeccion('gast', d)).textContent).toContain('$342.500');
    expect(caja(htmlDeLaSeccion('gast', { ...d, ocultos: true })).textContent).not.toContain('$342.500');
    expect(caja(htmlDeLaSeccion('gast', { ...d, cuentas: [] })).textContent).toContain('Llenar a mano');
  });

  it('en Deudas, sin ninguna solo se crea; con una, se abona o se crea', () => {
    expect(caja(htmlDeLaSeccion('deudas', d)).querySelectorAll('.ano-camino')).toHaveLength(0);
    const con = caja(htmlDeLaSeccion('deudas', { ...d, hay: que, pendientes: true }));
    expect(con.querySelector('.ano-camino[aria-pressed="true"]').dataset.valor).toBe('abono');
    expect(con.querySelector('[data-tipo="abono"]').dataset.id).toBe('d');
    expect(con.querySelector('.mano-opcion b').textContent).toBe('Davivienda <b>');
  });

  it('con una elegida, su cuota a un toque u otro valor', () => {
    const html = caja(htmlDeLaSeccion('deudas', { ...d, elegido: { ...ABONO, sub: '' } }));
    expect([...html.querySelectorAll('[data-valor][data-id="d"]')].map(b => b.dataset.valor)).toEqual(['410000', '']);
  });

  it('"Esto parece un gasto" solo sale si no es de ahí', () => {
    expect(htmlEsOtraCosa({ tipo: 'abono' }, 'deudas')).toBe('');
    expect(htmlEsOtraCosa({ tipo: 'gasto' }, 'dash')).toBe('');
    const otra = caja(htmlEsOtraCosa({ tipo: 'gasto' }, 'deudas')).textContent;
    expect(otra).toContain('Se guarda en Día a día. Tú sigues en Deudas.');
    expect(otra).toContain('No, es una deuda');
  });
});
