/**
 * hoja-perfil.test.js - la hoja "Tu perfil" que abre el avatar de Inicio en
 * móvil (MV2.15c, ADR 099 D6 y D7).
 *
 * Cubre:
 * - textoFamilia(): quién está en Familia, o la invitación a agregar.
 * - datosHojaPerfil(): nombre, niños y el correo de la nube si hay sesión.
 * - htmlHojaPerfil(): "Pasarle el teléfono" va primero, uno por niño, con
 *   el cambio de perfil de siempre; cada fila lleva a su bloque de Ajustes;
 *   "Comparte Finko" tiene su acción (ADR 226 D4); los nombres se escapan.
 */

import { describe, it, expect } from 'vitest';
import { textoFamilia, datosHojaPerfil, htmlHojaPerfil, textoNube } from '../../modules/ui/hoja-perfil.js';
import { datosNivel } from '../../modules/infra/nivel.js';

const SOFIA = { id: 'n-sofi', nombre: 'Sofía', edad: 8, dibujo: 'cometa', teNombra: 'Mamá', creado: '2026-10-25' };
const TOMAS = { id: 'n-tomi', nombre: 'Tomás', edad: 6, dibujo: 'balon', teNombra: 'Mamá', creado: '2026-10-25' };

/** Un token con la forma de Supabase: solo importa la carga útil. */
const token = (carga) => `x.${btoa(JSON.stringify(carga)).replace(/=+$/, '')}.y`;

const div = (html) => { const d = document.createElement('div'); d.innerHTML = html; return d; };

describe('textoFamilia()', () => {
  it('sin niños invita a agregarlos', () => {
    expect(textoFamilia([])).toBe('Agrega a tus hijos');
  });

  it('con uno dice su nombre y su edad; con dos, los dos nombres', () => {
    expect(textoFamilia([SOFIA])).toBe('Sofía, 8 años');
    expect(textoFamilia([SOFIA, TOMAS])).toBe('Sofía y Tomás');
  });

  it('con tres o más, cuántos', () => {
    expect(textoFamilia([SOFIA, TOMAS, { ...TOMAS, id: 'n-3', nombre: 'Ana' }])).toBe('3 niños');
  });
});

describe('datosHojaPerfil()', () => {
  it('lee el nombre, los niños y el correo de la sesión de la nube', () => {
    const d = datosHojaPerfil(
      { perfil: { nombre: '  Laura Gómez ' }, perfiles: [SOFIA] },
      { access_token: token({ email: 'laura@correo.co' }) },
    );
    expect(d.nombre).toBe('Laura Gómez');
    expect(d.hijos).toEqual([{ id: 'n-sofi', nombre: 'Sofía', edad: 8 }]);
    expect(d.correo).toBe('laura@correo.co');
  });

  it('sin sesión no hay correo', () => {
    expect(datosHojaPerfil({ perfil: { nombre: 'Laura' }, perfiles: [] }, null).correo).toBe('');
  });
});

describe('htmlHojaPerfil()', () => {
  const base = { nombre: 'Laura Gómez', hijos: [], correo: '' };

  it('la cabeza dice tu nombre con tus iniciales', () => {
    const d = div(htmlHojaPerfil(base));
    expect(d.querySelector('#perfil-hoja-titulo').textContent).toBe('Laura Gómez');
    expect(d.querySelector('.hoja-perfil__avatar').textContent).toBe('LG');
  });

  it('el tema va arriba, con sus tres teclas y la escogida apretada (ADR 370)', () => {
    const d = div(htmlHojaPerfil({ ...base, hijos: [SOFIA], tema: 'auto' }));
    const teclas = [...d.querySelectorAll('[data-action="tema-elegir"]')];
    expect(teclas.map(b => b.textContent.trim())).toEqual(['Claro', 'Oscuro', 'Como el celular']);
    expect(teclas.map(b => b.getAttribute('aria-pressed'))).toEqual(['false', 'false', 'true']);
    expect(d.innerHTML.indexOf('tema-elegir')).toBeLessThan(d.innerHTML.indexOf('perfil-pasar'));
  });

  it('el nivel va antes del tema, con el suyo apretado y lo que trae (ADR 384)', () => {
    const d = div(htmlHojaPerfil({ ...base, nivel: 'avanzado', tema: 'auto' }));
    const teclas = [...d.querySelectorAll('[data-action="nivel-elegir"]')];
    expect(teclas.map(b => b.textContent.trim())).toEqual(['Principiante', 'Intermedio', 'Avanzado']);
    expect(teclas.map(b => b.getAttribute('aria-pressed'))).toEqual(['false', 'false', 'true']);
    expect(d.querySelector('#perfil-nivel-frase').textContent).toBe(datosNivel('avanzado').corta);
    expect(d.innerHTML.indexOf('nivel-elegir')).toBeLessThan(d.innerHTML.indexOf('tema-elegir'));
  });

  it('sin nivel guardado se lee como Intermedio', () => {
    expect(datosHojaPerfil({ perfil: {}, perfiles: [], config: {} }, null).nivel).toBe('intermedio');
  });

  it('pasarle el teléfono a un niño va primero, uno por niño, con el cambio de perfil de siempre', () => {
    const d = div(htmlHojaPerfil({ ...base, hijos: [SOFIA, TOMAS] }));
    const pasar = [...d.querySelectorAll('[data-action="perfil-pasar"]')];
    expect(pasar.map(b => b.dataset.id)).toEqual(['n-sofi', 'n-tomi']);
    expect(pasar[0].textContent).toContain('Pasarle el teléfono a Sofía');
    expect(pasar[0].textContent).toContain('se pide tu PIN');
    // Antes que la lista del adulto.
    const orden = [...d.querySelectorAll('button')].map(b => b.dataset.action);
    expect(orden.indexOf('perfil-pasar')).toBeLessThan(orden.indexOf('perfil-ir'));
  });

  it('sin niños no hay fila para pasar el teléfono', () => {
    expect(div(htmlHojaPerfil(base)).querySelector('[data-action="perfil-pasar"]')).toBeNull();
  });

  it('cada fila lleva a su bloque de Ajustes; "Ajustes" va a la sección sin bloque', () => {
    const d = div(htmlHojaPerfil(base));
    const bloques = [...d.querySelectorAll('[data-action="perfil-ir"]')].map(b => b.dataset.bloque);
    expect(bloques).toEqual(['perfil', 'familia', 'nube', '']);
  });

  it('"Comparte Finko" va antes de Ajustes, con su propia acción (ADR 226 D4)', () => {
    const d = div(htmlHojaPerfil(base));
    const fila = d.querySelector('[data-action="perfil-compartir"]');
    expect(fila.textContent).toContain('Comparte Finko');
    expect(fila.textContent).toContain('Recomiéndala a alguien');
    const orden = [...d.querySelectorAll('.hoja-perfil__fila')]
      .map(b => [b.dataset.action, b.dataset.bloque].filter(v => v !== undefined).join(':'));
    expect(orden).toEqual(['perfil-ir:perfil', 'perfil-ir:familia', 'perfil-ir:nube', 'perfil-compartir', 'perfil-ir:']);
  });

  it('la copia en la nube dice el correo si hay sesión', () => {
    const conSesion = div(htmlHojaPerfil({ ...base, correo: 'laura@correo.co' }));
    expect(conSesion.querySelector('[data-bloque="nube"]').textContent).toContain('laura@correo.co');
    const sin = div(htmlHojaPerfil(base));
    expect(sin.querySelector('[data-bloque="nube"]').textContent).toContain('Úsala también en otro teléfono');
  });

  it('los nombres se escapan', () => {
    const d = div(htmlHojaPerfil({ ...base, nombre: '<b>x</b>', hijos: [{ id: 'n"1', nombre: '<i>y</i>', edad: 7 }] }));
    expect(d.querySelector('#perfil-hoja-titulo').textContent).toBe('<b>x</b>');
    expect(d.querySelector('[data-action="perfil-pasar"]').dataset.id).toBe('n"1');
    expect(d.querySelector('[data-action="perfil-pasar"]').textContent).toContain('<i>y</i>');
  });
});

// ── ADR 121 D2: la fila de la nube dice el estado ────────────────

describe('textoNube()', () => {
  const ahora = new Date('2026-11-04T12:00:00Z');
  const con = (nube) => ({ correo: 'laura@correo.co', nube });

  it('sin cuenta, la invitación de siempre', () => {
    expect(textoNube({ correo: '', nube: null }, ahora)).toBe('Úsala también en otro teléfono');
  });

  it('sin conexión, que los cambios quedan en el teléfono', () => {
    expect(textoNube(con({ enLinea: false, pendiente: true, ultimaSubida: '' }), ahora))
      .toBe('Sin conexión · tus cambios quedan en este teléfono y se envían al volver');
  });

  it('con cambios por subir, que se suben solos', () => {
    expect(textoNube(con({ enLinea: true, pendiente: true, ultimaSubida: '' }), ahora))
      .toBe('Hay cambios por subir: se suben solos en un momento');
  });

  it('al día, hace cuánto está en la nube', () => {
    expect(textoNube(con({ enLinea: true, pendiente: false, ultimaSubida: '2026-11-04T11:58:00Z' }), ahora))
      .toBe('En la nube hace 2 min');
  });

  it('sin un estado que decir, el correo', () => {
    expect(textoNube(con({ enLinea: true, pendiente: false, ultimaSubida: '' }), ahora)).toBe('laura@correo.co');
    expect(textoNube({ correo: 'laura@correo.co' }, ahora)).toBe('laura@correo.co');
  });
});
