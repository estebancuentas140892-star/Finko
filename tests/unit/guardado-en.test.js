/**
 * guardado-en.test.js - "¿Dónde lo guardas?" (AH.9, ADR 174 D2 a D4; GUA.1,
 * ADR 217): leer, validar y decir dónde está una meta, una reserva o el
 * fondo; qué dice estar en una cuenta; el catálogo de espacios por entidad y
 * el campo en pasos (cuenta, saldo o separado, espacio, nombre). Solo
 * referencia: ningún cálculo lo lee.
 */

import { describe, it, expect, beforeEach } from 'vitest';
import {
  leerGuardadoEn, normalizarGuardadoEn, validarGuardadoEn, cuentaDeGuardado, lugarGuardado, textoGuardado,
  espacioEnPalabras, guardadoEnCuenta, espaciosDeEntidad, espacioDeEntidad, nombreApp, htmlCampoGuardadoEn,
  BOLSILLO_MAX, LUGARES_GUARDADO,
} from '../../modules/infra/guardado-en.js';
import { ESPACIOS_AHORRO, BANCOS_CO } from '../../modules/core/constants.js';
import { normalizarMeta } from '../../modules/dominio/metas/logic.js';
import { normalizarApartado } from '../../modules/dominio/apartados/logic.js';

const nequi = { id: 'c2', nombre: 'Nequi', banco: 'Nequi', tipo: 'Ahorros', activa: true };
const nu = { id: 'c3', nombre: 'Mi Nu', banco: 'Nubank', tipo: 'Ahorros', activa: true };
const davi = { id: 'c4', nombre: 'Davivienda', banco: 'Davivienda', tipo: 'Ahorros', activa: true };
const efectivo = { id: 'c5', nombre: 'Efectivo', banco: 'Efectivo', tipo: 'Efectivo', activa: true };
const otra = { id: 'c6', nombre: 'Cooperativa', banco: 'Otro', tipo: 'Ahorros', activa: true };
const vieja = { id: 'c9', nombre: 'Vieja', banco: 'Bancolombia', tipo: 'Ahorros', activa: false };
const cuentas = [nequi, nu, davi, efectivo, otra, vieja];

describe('el catálogo de espacios (ADR 217 D3)', () => {
  it('cada entidad es una del catálogo de bancos; ids únicos y cada espacio dice cómo se nombra', () => {
    const bancos = new Set(BANCOS_CO.map(b => b.id));
    for (const entidad of Object.keys(ESPACIOS_AHORRO)) expect(bancos.has(entidad)).toBe(true);
    const todos = Object.values(ESPACIOS_AHORRO).flat();
    expect(new Set(todos.map(e => e.id)).size).toBe(todos.length);
    for (const e of todos) {
      expect(['un', 'una']).toContain(e.art);
      expect(['bolsillo', 'interesante', 'meta', 'colchon', 'cajita']).toContain(e.icono);
      expect(e.desc.length).toBeGreaterThan(10);
    }
    expect(ESPACIOS_AHORRO.Efectivo).toBeUndefined();
  });

  it('Nequi tiene cuatro, Nu uno; sin catálogo confirmado, ninguno; nunca los de otra entidad', () => {
    expect(espaciosDeEntidad('Nequi').map(e => e.nombre)).toEqual(['Bolsillo', 'Bolsillo Interesante', 'Meta', 'Colchón']);
    expect(espaciosDeEntidad('Nequi')[1].chip).toBe('A plazo');
    expect(espaciosDeEntidad('Nubank').map(e => e.nombre)).toEqual(['Cajita']);
    expect(espaciosDeEntidad('Davivienda')).toEqual([]);
    expect(espaciosDeEntidad(undefined)).toEqual([]);
    expect(espacioDeEntidad('Nequi', 'nequi-colchon').nombre).toBe('Colchón');
    expect(espacioDeEntidad('Nubank', 'nequi-colchon')).toBeNull();
    expect(espacioDeEntidad('Nequi', null)).toBeNull();
  });

  it('la app se nombra como la conoce la persona: Nu, Nequi; con "Otro", el nombre de su cuenta', () => {
    expect(nombreApp(nu)).toBe('Nu');
    expect(nombreApp(nequi)).toBe('Nequi');
    expect(nombreApp(otra)).toBe('Cooperativa');
    expect(nombreApp({ nombre: 'Caja' })).toBe('Caja');
  });
});

describe('leerGuardadoEn y normalizarGuardadoEn (ADR 217 D1)', () => {
  it('la cuenta, saldo o separado, el espacio y el nombre; sin cuenta no hay dato', () => {
    expect(LUGARES_GUARDADO).toEqual(['disponible', 'separado']);
    expect(leerGuardadoEn({ guardadoCuentaId: 'c2', guardadoLugar: 'separado', guardadoEspacio: 'nequi-bolsillo', guardadoBolsillo: '  Viaje a Cartagena ' }))
      .toEqual({ cuentaId: 'c2', lugar: 'separado', espacio: 'nequi-bolsillo', bolsillo: 'Viaje a Cartagena' });
    expect(leerGuardadoEn({ guardadoCuentaId: 'c2', guardadoLugar: 'disponible', guardadoEspacio: 'nequi-bolsillo', guardadoBolsillo: 'Viaje' }))
      .toEqual({ cuentaId: 'c2', lugar: 'disponible', espacio: null, bolsillo: null });
    expect(leerGuardadoEn({ guardadoCuentaId: 'c2' })).toEqual({ cuentaId: 'c2', lugar: null, espacio: null, bolsillo: null });
    // "No lo veo aquí" no es un espacio; el nombre sí queda.
    expect(leerGuardadoEn({ guardadoCuentaId: 'c4', guardadoLugar: 'separado', guardadoEspacio: 'otro', guardadoBolsillo: 'Viaje' }))
      .toEqual({ cuentaId: 'c4', lugar: 'separado', espacio: null, bolsillo: 'Viaje' });
    expect(leerGuardadoEn({ guardadoCuentaId: 'c2', guardadoLugar: 'cualquiera' }).lugar).toBeNull();
    expect(leerGuardadoEn({ guardadoBolsillo: 'Viaje' })).toBeNull();
    expect(leerGuardadoEn({})).toBeNull();
  });

  it('un dato de AH.9 se lee sin migrar: con bolsillo estaba separado; sin él no se sabe', () => {
    expect(normalizarGuardadoEn({ cuentaId: 'c2', bolsillo: 'Viaje' })).toEqual({ cuentaId: 'c2', lugar: 'separado', espacio: null, bolsillo: 'Viaje' });
    expect(normalizarGuardadoEn({ cuentaId: 'c2', bolsillo: null })).toEqual({ cuentaId: 'c2', lugar: null, espacio: null, bolsillo: null });
    expect(normalizarGuardadoEn({ cuentaId: 'c2', lugar: 'disponible', espacio: 'nequi-meta', bolsillo: 'X' })).toEqual({ cuentaId: 'c2', lugar: 'disponible', espacio: null, bolsillo: null });
    expect(normalizarGuardadoEn({ cuentaId: 'c2', lugar: 'separado', espacio: 'inventado', bolsillo: '' })).toEqual({ cuentaId: 'c2', lugar: 'separado', espacio: null, bolsillo: null });
    expect(normalizarGuardadoEn(null)).toBeNull();
    expect(normalizarGuardadoEn({ bolsillo: 'X' })).toBeNull();
  });
});

describe('validarGuardadoEn', () => {
  it('vacío no es error; una cuenta inactiva o un nombre largo sí', () => {
    expect(validarGuardadoEn({}, [nequi])).toEqual([]);
    expect(validarGuardadoEn({ guardadoCuentaId: 'c2', guardadoBolsillo: 'Viaje' }, [nequi])).toEqual([]);
    expect(validarGuardadoEn({ guardadoCuentaId: 'c9' }, [nequi, vieja])).toHaveLength(1);
    expect(validarGuardadoEn({ guardadoCuentaId: 'c2', guardadoBolsillo: 'x'.repeat(BOLSILLO_MAX + 1) }, [nequi])).toEqual(['El nombre puede tener hasta 40 letras.']);
  });
});

describe('"Guardado en" dice el tipo (ADR 217 D5)', () => {
  it('Nequi · Bolsillo «Viaje a Cartagena», con cómo encontrarlo en la app', () => {
    const g = { cuentaId: 'c2', lugar: 'separado', espacio: 'nequi-bolsillo', bolsillo: 'Viaje a Cartagena' };
    expect(textoGuardado(g, cuentas)).toMatchObject({
      valor: 'Nequi · Bolsillo', sub: '«Viaje a Cartagena»', nota: 'En tu app lo verás aparte, en tu Bolsillo.',
      linea: 'Nequi · Bolsillo «Viaje a Cartagena»',
    });
    expect(lugarGuardado(g, cuentas)).toBe('Nequi · Bolsillo «Viaje a Cartagena»');
    expect(cuentaDeGuardado(g, cuentas)).toBe(nequi);
  });

  it('en el saldo disponible; separado sin espacio; sin nombre; efectivo sin pasos', () => {
    expect(textoGuardado({ cuentaId: 'c2', lugar: 'disponible' }, cuentas)).toMatchObject({
      valor: 'Nequi', sub: 'En el saldo disponible', nota: 'En tu app lo verás dentro del saldo de Nequi.', linea: 'Nequi · en el saldo disponible',
    });
    expect(textoGuardado({ cuentaId: 'c4', lugar: 'separado', bolsillo: 'Viaje' }, cuentas)).toMatchObject({
      valor: 'Davivienda · Separado', sub: '«Viaje»', nota: 'En tu app lo verás aparte del saldo.',
    });
    expect(lugarGuardado({ cuentaId: 'c2', lugar: 'separado', espacio: 'nequi-colchon' }, cuentas)).toBe('Nequi · Colchón');
    expect(lugarGuardado({ cuentaId: 'c5', lugar: 'separado', bolsillo: 'X' }, cuentas)).toBe('Efectivo');
    expect(lugarGuardado({ cuentaId: 'c2' }, cuentas)).toBe('Nequi');
  });

  it('Nu tiene un solo espacio: separado es su Cajita, aunque el dato no lo diga', () => {
    expect(lugarGuardado({ cuentaId: 'c3', lugar: 'separado', bolsillo: 'Moto' }, cuentas)).toBe('Mi Nu · Cajita «Moto»');
    expect(textoGuardado({ cuentaId: 'c3', lugar: 'separado', espacio: 'nu-cajita' }, cuentas).nota).toBe('En tu app lo verás aparte, en tu Cajita.');
    expect(textoGuardado({ cuentaId: 'c3', lugar: 'disponible' }, cuentas).nota).toBe('En tu app lo verás dentro del saldo de Nu.');
  });

  it('un espacio de otra entidad no se dice; nada si la cuenta ya no está', () => {
    expect(lugarGuardado({ cuentaId: 'c4', lugar: 'separado', espacio: 'nequi-bolsillo' }, cuentas)).toBe('Davivienda · Separado');
    expect(lugarGuardado({ cuentaId: 'c9', bolsillo: 'X' }, cuentas)).toBe('');
    expect(lugarGuardado(null, cuentas)).toBe('');
    expect(textoGuardado(null, cuentas)).toBeNull();
  });

  it('un dato de AH.9 con bolsillo: "Nequi · Separado «Viaje»" (no adivina el tipo)', () => {
    expect(lugarGuardado({ cuentaId: 'c2', bolsillo: 'Viaje' }, cuentas)).toBe('Nequi · Separado «Viaje»');
  });
});

describe('"Guardado aquí" en la hoja de la cuenta (ADR 174 D3, ADR 217 D5)', () => {
  it('el espacio en palabras, sin la cuenta', () => {
    expect(espacioEnPalabras({ cuentaId: 'c2', lugar: 'separado', espacio: 'nequi-bolsillo', bolsillo: 'Viaje' }, nequi)).toBe('Bolsillo «Viaje»');
    expect(espacioEnPalabras({ cuentaId: 'c2', lugar: 'separado', espacio: 'nequi-meta' }, nequi)).toBe('Meta');
    expect(espacioEnPalabras({ cuentaId: 'c2', bolsillo: 'Viaje' }, nequi)).toBe('separado «Viaje»');
    expect(espacioEnPalabras({ cuentaId: 'c4', lugar: 'separado' }, davi)).toBe('separado');
    expect(espacioEnPalabras({ cuentaId: 'c2', lugar: 'disponible' }, nequi)).toBe('en el saldo disponible');
    expect(espacioEnPalabras({ cuentaId: 'c2' }, nequi)).toBe('');
    expect(espacioEnPalabras({ cuentaId: 'c5', lugar: 'separado' }, efectivo)).toBe('');
    expect(espacioEnPalabras(null, nequi)).toBe('');
  });

  it('lo que dice estar en una cuenta: metas y reservas aparte del fondo', () => {
    const estado = {
      metas: [{ id: 'm1', nombre: 'Viaje', montoActual: 300_000, guardadoEn: { cuentaId: 'c2', bolsillo: 'Viaje' } }, { id: 'm2', nombre: 'Otra', montoActual: 1 }],
      apartados: [{ id: 'a1', nombre: 'SOAT', montoActual: 120_000, guardadoEn: { cuentaId: 'c2', lugar: 'disponible', espacio: null, bolsillo: null } }],
      ahorro: { fondoEmergencia: { activo: true, montoActual: 500_000, guardadoEn: { cuentaId: 'c2', lugar: 'separado', espacio: 'nequi-colchon', bolsillo: null } }, aportes: [{ monto: 100_000 }] },
    };
    const r = guardadoEnCuenta('c2', estado);
    expect(r.bolsas).toEqual([
      { tipo: 'meta', nombre: 'Viaje', guardadoEn: { cuentaId: 'c2', lugar: 'separado', espacio: null, bolsillo: 'Viaje' }, monto: 300_000 },
      { tipo: 'reserva', nombre: 'SOAT', guardadoEn: { cuentaId: 'c2', lugar: 'disponible', espacio: null, bolsillo: null }, monto: 120_000 },
    ]);
    expect(r.fondo).toEqual({ guardadoEn: { cuentaId: 'c2', lugar: 'separado', espacio: 'nequi-colchon', bolsillo: null }, monto: 600_000 });
    expect(guardadoEnCuenta('c1', estado)).toEqual({ bolsas: [], fondo: null });
    // ADR 295 D1: la que ya se usó no guarda nada.
    const usadas = { ...estado, metas: [{ ...estado.metas[0], usadaEl: '2026-12-20' }] };
    expect(guardadoEnCuenta('c2', usadas).bolsas.map(b => b.nombre)).toEqual(['SOAT']);
  });
});

describe('la meta y la reserva lo guardan al normalizar', () => {
  it('normalizarMeta y normalizarApartado llevan guardadoEn (o null)', () => {
    expect(normalizarMeta({ nombre: 'Viaje', montoObjetivo: '1000000', guardadoCuentaId: 'c2', guardadoLugar: 'separado', guardadoEspacio: 'nequi-bolsillo', guardadoBolsillo: 'Viaje' }).guardadoEn)
      .toEqual({ cuentaId: 'c2', lugar: 'separado', espacio: 'nequi-bolsillo', bolsillo: 'Viaje' });
    expect(normalizarMeta({ nombre: 'Viaje', montoObjetivo: '1000000' }).guardadoEn).toBeNull();
    expect(normalizarApartado({ nombre: 'SOAT', montoObjetivo: '520000', guardadoCuentaId: 'c2', guardadoLugar: 'disponible' }).guardadoEn)
      .toEqual({ cuentaId: 'c2', lugar: 'disponible', espacio: null, bolsillo: null });
  });
});

describe('el campo en pasos (ADR 217 D2, D4 y D6)', () => {
  beforeEach(() => { document.body.innerHTML = ''; });

  const montar = (guardadoEn = null, opciones = {}) => {
    document.body.innerHTML = `<form>${htmlCampoGuardadoEn({ guardadoEn, cuentas, prefijo: 'meta', ...opciones })}</form>`;
    return document.querySelector('[data-guardado-grupo]');
  };
  const paso = (g, k) => g.querySelector(`[data-guardado-paso="${k}"]`);
  const elegir = (g, name, value) => {
    const r = [...g.querySelectorAll(`input[name="${name}"]`)].find(x => x.value === value);
    r.checked = true;
    r.dispatchEvent(new Event('change', { bubbles: true }));
  };
  const escribir = (g, texto) => {
    const campo = g.querySelector('input[name="guardadoBolsillo"]');
    campo.value = texto;
    campo.dispatchEvent(new Event('input', { bubbles: true }));
  };
  const dice = (g) => [
    g.querySelector('[data-resumen-valor]').textContent,
    g.querySelector('[data-guardado-sub]').textContent,
    g.querySelector('[data-guardado-nota]').textContent,
  ];

  it('sin cuentas activas no hay campo; de entrada, la cuenta sin elegir y los pasos ocultos', () => {
    expect(htmlCampoGuardadoEn({ cuentas: [vieja], prefijo: 'x' })).toBe('');
    const g = montar();
    const cuenta = g.querySelector('[data-guardado-en]');
    expect(cuenta.dataset).toMatchObject({ opcional: 'Dónde lo guardas', preguntaId: 'guardado', resumen: 'Guardado en', tituloOpcional: '¿En qué cuenta lo guardas?' });
    expect('opcionalElige' in cuenta.dataset).toBe(true);
    expect(cuenta.dataset.papelMas).toBeUndefined();
    expect(g.querySelector('input[name="guardadoCuentaId"]:checked')).toBeNull();
    expect(g.querySelectorAll('input[name="guardadoCuentaId"]')).toHaveLength(5);
    expect(['lugar', 'espacio', 'nombre'].map(k => paso(g, k).hidden)).toEqual([true, true, true]);
    expect(['lugar', 'espacio', 'nombre'].map(k => paso(g, k).dataset.resumen)).toEqual(['', '', '']);
    expect(paso(g, 'nombre').dataset.saltar).toBe('Omitir');
    expect(g.querySelector('[data-guardado-quitar]').hidden).toBe(true);
    expect(g.querySelector('[data-guardado-ahora-no]').hidden).toBe(false);
  });

  it('en el papel, la ficha de "Agrega si quieres" dice la cuenta y si está separado', () => {
    const g = montar(null, { papel: true });
    const cuenta = g.querySelector('[data-guardado-en]');
    expect(cuenta.dataset.papelMas).toBe('Dónde lo guardas');
    expect(cuenta.dataset.papelMasSub).toBe('La cuenta y si está separado');
  });

  it('Nequi: saldo o separado, sus cuatro espacios, el nombre y lo que dice', () => {
    const g = montar();
    elegir(g, 'guardadoCuentaId', 'c2');
    expect(g.querySelector('[data-guardado-en]').dataset.sigueA).toBe('guardadoLugar');
    expect(paso(g, 'lugar').hidden).toBe(false);
    expect(paso(g, 'lugar').dataset.ayuda).toBe('Piensa en cómo lo ves en tu app de Nequi.');
    expect(g.querySelector('[data-guardado-desc-separado]').textContent).toBe('En un espacio aparte dentro de Nequi.');
    expect(dice(g)).toEqual(['Nequi', '', '']);
    expect(g.querySelector('[data-guardado-quitar]').hidden).toBe(false);
    expect(g.querySelector('[data-guardado-ahora-no]').hidden).toBe(true);

    elegir(g, 'guardadoLugar', 'disponible');
    expect(paso(g, 'espacio').hidden).toBe(true);
    expect(paso(g, 'nombre').hidden).toBe(true);
    expect(paso(g, 'lugar').dataset.sigueA).toBeUndefined();
    expect(dice(g)).toEqual(['Nequi', 'En el saldo disponible', 'En tu app lo verás dentro del saldo de Nequi.']);

    elegir(g, 'guardadoLugar', 'separado');
    expect(paso(g, 'lugar').dataset.sigueA).toBe('guardadoEspacio');
    expect(paso(g, 'espacio').hidden).toBe(false);
    expect(paso(g, 'espacio').dataset.tituloOpcional).toBe('¿En qué espacio de Nequi?');
    expect([...g.querySelectorAll('.guardado-esp__n')].map(n => n.textContent)).toEqual(['Bolsillo', 'Bolsillo Interesante', 'Meta', 'Colchón']);
    expect(g.querySelectorAll('.guardado-esp__svg')).toHaveLength(4);
    expect(g.querySelector('.guardado-esp__no').textContent.trim()).toBe('No lo veo aquí');
    expect(dice(g)).toEqual(['Nequi · Separado', '', 'En tu app lo verás aparte del saldo.']);

    elegir(g, 'guardadoEspacio', 'nequi-bolsillo');
    expect(paso(g, 'nombre').hidden).toBe(false);
    expect(paso(g, 'nombre').dataset.tituloOpcional).toBe('¿Qué nombre le pusiste a tu Bolsillo?');
    expect(g.querySelector('[data-guardado-nombre-k]').textContent).toBe('¿Qué nombre le pusiste a tu Bolsillo?');
    escribir(g, 'Viaje a Cartagena');
    expect(dice(g)).toEqual(['Nequi · Bolsillo', '«Viaje a Cartagena»', 'En tu app lo verás aparte, en tu Bolsillo.']);
    expect(g.querySelector('[data-resumen-icono]').innerHTML).not.toBe('');
  });

  it('Nu: un solo espacio, sin lista: separado es su Cajita y sigue al nombre', () => {
    const g = montar();
    elegir(g, 'guardadoCuentaId', 'c3');
    expect(g.querySelector('[data-guardado-desc-separado]').textContent).toBe('En una Cajita de Nu.');
    elegir(g, 'guardadoLugar', 'separado');
    expect(paso(g, 'lugar').dataset.sigueA).toBe('guardadoNombre');
    expect(paso(g, 'espacio').hidden).toBe(true);
    expect(g.querySelector('input[name="guardadoEspacio"]:checked').value).toBe('nu-cajita');
    expect(paso(g, 'nombre').dataset.tituloOpcional).toBe('¿Qué nombre le pusiste a tu Cajita?');
    expect(dice(g)[0]).toBe('Mi Nu · Cajita');
  });

  it('sin catálogo confirmado: pide escribir cómo se llama, sin opciones de otra entidad', () => {
    const g = montar();
    elegir(g, 'guardadoCuentaId', 'c4');
    elegir(g, 'guardadoLugar', 'separado');
    expect(paso(g, 'espacio').hidden).toBe(true);
    expect(g.querySelectorAll('.guardado-esp__op')).toHaveLength(0);
    expect(paso(g, 'nombre').dataset.tituloOpcional).toBe('¿Cómo se llama ese espacio en Davivienda?');
    expect(paso(g, 'nombre').dataset.ayuda).toBe('Escríbelo como aparece en tu app. Aún no tenemos los espacios de Davivienda.');
  });

  it('Efectivo: sin pasos, "Guardado en Efectivo"', () => {
    const g = montar();
    elegir(g, 'guardadoCuentaId', 'c5');
    expect(g.querySelector('[data-guardado-en]').dataset.sigueA).toBeUndefined();
    expect(['lugar', 'espacio', 'nombre'].map(k => paso(g, k).hidden)).toEqual([true, true, true]);
    expect(dice(g)).toEqual(['Efectivo', '', '']);
  });

  it('"No lo veo aquí": el nombre se escribe y se dice separado', () => {
    const g = montar();
    elegir(g, 'guardadoCuentaId', 'c2');
    elegir(g, 'guardadoLugar', 'separado');
    elegir(g, 'guardadoEspacio', 'otro');
    expect(paso(g, 'nombre').dataset.tituloOpcional).toBe('¿Cómo se llama ese espacio en Nequi?');
    escribir(g, 'Moto');
    expect(dice(g).slice(0, 2)).toEqual(['Nequi · Separado', '«Moto»']);
  });

  it('cambiar a otra entidad quita solo su espacio y lo avisa; el nombre se queda', () => {
    const g = montar();
    elegir(g, 'guardadoCuentaId', 'c2');
    elegir(g, 'guardadoLugar', 'separado');
    elegir(g, 'guardadoEspacio', 'nequi-colchon');
    escribir(g, 'Viaje');
    elegir(g, 'guardadoCuentaId', 'c4');
    const aviso = g.querySelector('[data-guardado-aviso]');
    expect(aviso.hidden).toBe(false);
    expect(aviso.textContent).toBe('Cambiaste de Nequi a Davivienda. Quitamos «Colchón», que era de Nequi. Tu nombre «Viaje» sigue aquí.');
    expect(g.querySelector('input[name="guardadoLugar"]:checked').value).toBe('separado');
    expect(g.querySelector('input[name="guardadoEspacio"]:checked')).toBeNull();
    expect(g.querySelector('input[name="guardadoBolsillo"]').value).toBe('Viaje');
    expect(dice(g).slice(0, 2)).toEqual(['Davivienda · Separado', '«Viaje»']);
    // De Nequi a Nu: separado ya es su Cajita.
    elegir(g, 'guardadoCuentaId', 'c2');
    elegir(g, 'guardadoEspacio', 'nequi-bolsillo');
    elegir(g, 'guardadoCuentaId', 'c3');
    expect(g.querySelector('input[name="guardadoEspacio"]:checked').value).toBe('nu-cajita');
    expect(dice(g)[0]).toBe('Mi Nu · Cajita');
    // Elegir otra cosa quita el aviso.
    elegir(g, 'guardadoLugar', 'disponible');
    expect(aviso.hidden).toBe(true);
    // A efectivo: sin saldo ni espacios.
    elegir(g, 'guardadoCuentaId', 'c5');
    expect(g.querySelector('input[name="guardadoLugar"]:checked')).toBeNull();
    expect(dice(g)).toEqual(['Efectivo', '', '']);
  });

  it('"Quitar dónde lo guardas" lo borra todo y lo avisa como un cambio', () => {
    const g = montar({ cuentaId: 'c2', lugar: 'separado', espacio: 'nequi-bolsillo', bolsillo: 'Viaje' });
    expect(g.querySelector('input[name="guardadoCuentaId"]:checked').value).toBe('c2');
    expect(paso(g, 'espacio').hidden).toBe(false);
    expect(g.querySelector('input[name="guardadoEspacio"]:checked').value).toBe('nequi-bolsillo');
    expect(dice(g)[0]).toBe('Nequi · Bolsillo');
    let cambios = 0;
    document.addEventListener('change', () => { cambios++; }, { once: true });
    g.querySelector('[data-guardado-quitar]').click();
    expect(cambios).toBe(1);
    expect(g.querySelector('input:checked')).toBeNull();
    expect(g.querySelector('input[name="guardadoBolsillo"]').value).toBe('');
    expect(['lugar', 'espacio', 'nombre'].map(k => paso(g, k).hidden)).toEqual([true, true, true]);
    expect(dice(g)).toEqual(['', '', '']);
    expect(g.querySelector('[data-guardado-ahora-no]').hidden).toBe(false);
  });

  it('la línea "Guardado en" de cada paso: lo de antes se toca, lo de ahora se marca', () => {
    const g = montar();
    const camino = (k) => paso(g, k).querySelector('[data-guardado-camino]');
    const piezas = (k) => [...camino(k).querySelectorAll('.guardado-camino__pieza')].map(p => p.textContent);
    expect(camino('lugar').innerHTML).toBe('');
    elegir(g, 'guardadoCuentaId', 'c2');
    expect(camino('lugar').querySelector('[data-preguntas-ir="guardado"]').getAttribute('aria-label')).toBe('Cambiar la cuenta: Nequi');
    expect(piezas('lugar')).toEqual(['¿Saldo o separado?']);
    expect(camino('lugar').querySelector('[aria-current="step"]')).not.toBeNull();
    elegir(g, 'guardadoLugar', 'separado');
    expect(piezas('espacio')).toEqual(['Separado para ahorrar', 'Espacio']);
    expect(camino('espacio').querySelector('[data-preguntas-ir="guardadoLugar"]').getAttribute('aria-label')).toBe('Cambiar dónde tienes ese dinero: Separado para ahorrar');
    elegir(g, 'guardadoEspacio', 'nequi-bolsillo');
    escribir(g, 'Viaje');
    expect(piezas('nombre')).toEqual(['Separado para ahorrar', 'Bolsillo', '«Viaje»']);
    expect(camino('nombre').querySelector('[data-preguntas-ir="guardadoEspacio"]')).not.toBeNull();
    // Nu: su Cajita se dice, pero no hay pantalla a la que volver.
    elegir(g, 'guardadoCuentaId', 'c3');
    expect(piezas('nombre')).toEqual(['Separado para ahorrar', 'Cajita', '«Viaje»']);
    expect(camino('nombre').querySelector('[data-preguntas-ir="guardadoEspacio"]')).toBeNull();
  });

  it('al editar un dato de AH.9 en Nu, separado trae su Cajita marcada', () => {
    const g = montar({ cuentaId: 'c3', bolsillo: 'Moto' });
    expect(g.querySelector('input[name="guardadoLugar"]:checked').value).toBe('separado');
    expect(g.querySelector('input[name="guardadoEspacio"]:checked').value).toBe('nu-cajita');
    expect(g.querySelector('input[name="guardadoBolsillo"]').value).toBe('Moto');
  });
});
