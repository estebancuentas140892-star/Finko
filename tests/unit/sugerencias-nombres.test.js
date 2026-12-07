import { describe, it, expect } from 'vitest';
import {
  sugerirNombres, sugerirAlEscribir, personasEnFinko, entidadesEnFinko, fuentesPersonas, fuentesEntidades,
  atributoSugerencias, leerSugerencias, MAX_SUGERENCIAS, NOTA_LISTA, NOTA_FINKO,
} from '../../modules/infra/sugerencias-nombres.js';

/**
 * GUI.4 (ADR 219 D6): las sugerencias de Finko sobre el teclado de letras.
 * Puras: sin S ni DOM (salvo leer el atributo).
 */

const F = (n, extra = {}) => ({ n, nota: NOTA_FINKO, ...extra });

describe('sugerirNombres', () => {
  const fuentes = [F('Juan Diego'), F('Juana'), F('María José'), F('Andrés Juárez'), F('Julián')];

  it('compara sin tildes ni mayúsculas, como normalizarAlias', () => {
    expect(sugerirNombres('MARIA', fuentes).map(f => f.n)).toEqual(['María José']);
    expect(sugerirNombres('maría j', fuentes).map(f => f.n)).toEqual(['María José']);
  });

  it('tres como máximo: primero las que empiezan así, después una palabra que empieza así', () => {
    expect(MAX_SUGERENCIAS).toBe(3);
    expect(sugerirNombres('ju', fuentes).map(f => f.n)).toEqual(['Juan Diego', 'Juana', 'Julián']);
    expect(sugerirNombres('jua', fuentes).map(f => f.n)).toEqual(['Juan Diego', 'Juana', 'Andrés Juárez']);
    expect(sugerirNombres('juar', fuentes).map(f => f.n)).toEqual(['Andrés Juárez']);
  });

  it('nada sin texto, ni con lo que no está en ningún lado de la palabra', () => {
    expect(sugerirNombres('', fuentes)).toEqual([]);
    expect(sugerirNombres('   ', fuentes)).toEqual([]);
    expect(sugerirNombres('iego', fuentes)).toEqual([]);
    expect(sugerirNombres('ju', null)).toEqual([]);
  });

  it('lo ya escrito entero no se sugiere, salvo que elija una opción de la lista', () => {
    expect(sugerirNombres('juana', fuentes).map(f => f.n)).toEqual([]);
    const lista = [{ n: 'Davivienda', nota: NOTA_LISTA, elige: 'entidad=Davivienda' }];
    expect(sugerirNombres('davivienda', lista)).toEqual(lista);
  });

  it('un nombre repetido cuenta una vez: el primero que llega', () => {
    const dobles = [F('Juan Diego'), F('juan  diego', { nota: 'otra' }), F('Juana')];
    expect(sugerirNombres('ju', dobles).map(f => f.nota)).toEqual([NOTA_FINKO, NOTA_FINKO]);
  });

  it('otro nombre también lo encuentra ("BBVA")', () => {
    const lista = [{ n: 'BBVA Colombia', a: ['BBVA'], nota: NOTA_LISTA }, { n: 'Banco de Bogotá', a: ['Bogotá'], nota: NOTA_LISTA }];
    expect(sugerirNombres('bog', lista).map(f => f.n)).toEqual(['Banco de Bogotá']);
    expect(sugerirNombres('bbva', lista).map(f => f.n)).toEqual(['BBVA Colombia']);
  });
});

describe('sugerirAlEscribir', () => {
  const lista = [
    { n: 'Bancolombia', nota: NOTA_LISTA, clase: 'entidad', elige: 'entidad=Bancolombia' },
    { n: 'Banco de Bogotá', nota: NOTA_LISTA, clase: 'entidad' },
  ];

  it('lo escrito entero primero, desde el comienzo', () => {
    expect(sugerirAlEscribir('banc', lista)).toEqual({ sugeridas: lista, desde: 0 });
  });

  it('si nada empieza así, la última palabra: solo completa, no elige', () => {
    const r = sugerirAlEscribir('CDT Bancol', lista);
    expect(r.desde).toBe(4);
    expect(r.sugeridas).toEqual([{ n: 'Bancolombia', nota: NOTA_LISTA, clase: 'entidad' }]);
    expect(sugerirAlEscribir('CDT ', lista)).toEqual({ sugeridas: [], desde: 0 });
    expect(sugerirAlEscribir('CDT Bancolombia', lista).sugeridas).toEqual([]);
    expect(sugerirAlEscribir('xyz', lista)).toEqual({ sugeridas: [], desde: 0 });
  });

  it('no vuelve a ofrecer el nombre con el que el texto ya termina', () => {
    const personas = [{ n: 'Juan Diego', nota: NOTA_FINKO }, { n: 'Diego Ríos', nota: NOTA_FINKO }];
    expect(sugerirAlEscribir('Juan Diego', personas).sugeridas.map(s => s.n)).toEqual(['Diego Ríos']);
    expect(sugerirAlEscribir('Tío Juan Diego', personas).sugeridas.map(s => s.n)).toEqual(['Diego Ríos']);
    expect(sugerirAlEscribir('Tío Die', personas).sugeridas.map(s => s.n)).toEqual(['Diego Ríos', 'Juan Diego']);
  });
});

describe('las fuentes', () => {
  it('personasEnFinko: a quién le debes y a quién le prestaste, sin repetir', () => {
    const compromisos = [
      { tipo: 'deuda-personal', descripcion: ' Mamá ' },
      { tipo: 'deuda-entidad', descripcion: 'Crédito con Davivienda' },
      { tipo: 'deuda-personal', descripcion: 'Juan  Diego' },
    ];
    const personales = [{ persona: 'juan diego' }, { persona: 'Ana' }, { persona: '' }, {}];
    expect(personasEnFinko(compromisos, personales)).toEqual(['Mamá', 'Juan Diego', 'Ana']);
    expect(personasEnFinko(undefined, undefined)).toEqual([]);
    expect(fuentesPersonas(compromisos, [])[0]).toEqual({ n: 'Mamá', nota: NOTA_FINKO, clase: 'persona' });
  });

  it('entidadesEnFinko: los bancos de Mis cuentas, sin el efectivo ni "Otro"', () => {
    expect(entidadesEnFinko([{ banco: 'Nequi' }, { banco: 'Efectivo' }, { banco: 'Otro' }, { banco: 'Nequi' }, { banco: 'Davivienda' }]))
      .toEqual(['Nequi', 'Davivienda']);
  });

  it('fuentesEntidades: las de Mis cuentas primero; la que tiene teja se elige', () => {
    const lista = [{ id: 'Efectivo' }, { id: 'Bancolombia' }, { id: 'Davivienda' }, { id: 'Nequi' }, { id: 'BBVA Colombia' }, { id: 'Otro' }];
    const fuentes = fuentesEntidades(lista, {
      cuentas: [{ banco: 'Nequi' }, { banco: 'Cooperativa X' }],
      alias: { 'BBVA Colombia': 'BBVA', Davivienda: 'Davivienda' },
      elige: (id) => (id === 'Davivienda' ? `entidad=${id}` : undefined),
    });
    expect(fuentes.map(f => f.n)).toEqual(['Nequi', 'Bancolombia', 'Davivienda', 'BBVA Colombia']);
    expect(fuentes.find(f => f.n === 'Davivienda')).toEqual({ n: 'Davivienda', nota: NOTA_LISTA, clase: 'entidad', elige: 'entidad=Davivienda' });
    expect(fuentes.find(f => f.n === 'BBVA Colombia').a).toEqual(['BBVA']);
  });

  it('el atributo va y vuelve; uno roto o ausente es []', () => {
    expect(atributoSugerencias([])).toBe('');
    const html = atributoSugerencias([F('Ana "la" de Juan & Cía')]);
    const div = document.createElement('div');
    div.innerHTML = `<p${html}></p>`;
    expect(leerSugerencias(div.firstElementChild)).toEqual([F('Ana "la" de Juan & Cía')]);
    div.firstElementChild.dataset.sugiere = '{roto';
    expect(leerSugerencias(div.firstElementChild)).toEqual([]);
    expect(leerSugerencias(null)).toEqual([]);
  });
});
