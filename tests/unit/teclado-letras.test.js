/**
 * teclado-letras.test.js - el teclado de letras de Finko (GUI.3, ADR 219 D4
 * y D5).
 *
 * - `aplicarTecla`: escribir en la selección, borrar, la tilde, la mayúscula
 *   de un toque y la fija, la mayúscula sugerida tras escribir.
 * - `mayusculaSugerida`: por propósito (nombre, nota, referencia).
 * - `siguienteMayus`: un toque, dos toques y apagar.
 * - `htmlTecladoLetras`: cuatro filas en 20 medias columnas, la ñ en su
 *   lugar, nombres para el lector.
 * - `montarTecladoLetras`: escribe en el campo con `inputmode="none"`,
 *   despacha `input`, cambia de capa, la tilde, mantener una vocal, el
 *   teclado del teléfono y "Ocultar".
 * - GUI.4 (ADR 219 D6): la fila de sugerencias con sus chips, completar y
 *   elegir un radio.
 */

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import {
  aplicarTecla, mayusculaSugerida, siguienteMayus, htmlTecladoLetras, montarTecladoLetras,
  CAPAS, MANTENER_MS,
} from '../../modules/ui/teclado-letras.js';
import { atributoSugerencias, NOTA_LISTA, NOTA_FINKO } from '../../modules/infra/sugerencias-nombres.js';
import { S } from '../../modules/core/state.js';

describe('mayusculaSugerida()', () => {
  it('un nombre la lleva al empezar cada palabra', () => {
    expect(mayusculaSugerida('', 'persona')).toBe(true);
    expect(mayusculaSugerida('Juan', 'persona')).toBe(false);
    expect(mayusculaSugerida('Juan ', 'persona')).toBe(true);
    expect(mayusculaSugerida('Banco ', 'entidad')).toBe(true);
  });

  it('una nota, al empezar una frase; una referencia, nunca', () => {
    expect(mayusculaSugerida('', 'nota')).toBe(true);
    expect(mayusculaSugerida('Pagué ', 'nota')).toBe(false);
    expect(mayusculaSugerida('Pagué. ', 'nota')).toBe(true);
    expect(mayusculaSugerida('', 'referencia')).toBe(false);
    expect(mayusculaSugerida('', 'llave')).toBe(false);
  });
});

describe('siguienteMayus()', () => {
  it('no → una; una → no o, con dos toques, fija; fija → no', () => {
    expect(siguienteMayus('no', false)).toBe('una');
    expect(siguienteMayus('una', false)).toBe('no');
    expect(siguienteMayus('una', true)).toBe('fija');
    expect(siguienteMayus('fija', true)).toBe('no');
  });
});

describe('aplicarTecla()', () => {
  const base = { valor: '', mayus: 'una', proposito: 'persona' };

  it('escribe al final con mayúscula al empezar la palabra y la apaga tras la letra', () => {
    let r = aplicarTecla(base, 'j');
    expect(r).toEqual({ valor: 'J', cursor: 1, mayus: 'no', tilde: false });
    r = aplicarTecla({ ...base, ...r, inicio: r.cursor }, 'u');
    expect(r.valor).toBe('Ju');
    r = aplicarTecla({ ...base, ...r, inicio: r.cursor }, 'espacio');
    expect(r.valor).toBe('Ju ');
    // Tras el espacio, la palabra que sigue va en mayúscula.
    expect(r.mayus).toBe('una');
    r = aplicarTecla({ ...base, ...r, inicio: r.cursor }, 'd');
    expect(r.valor).toBe('Ju D');
  });

  it('escribe en la selección y en medio de lo escrito', () => {
    expect(aplicarTecla({ valor: 'Juan', inicio: 1, fin: 3, mayus: 'no' }, 'o')).toMatchObject({ valor: 'Jon', cursor: 2 });
    expect(aplicarTecla({ valor: 'Jan', inicio: 1, fin: 1, mayus: 'no' }, 'u')).toMatchObject({ valor: 'Juan', cursor: 2 });
  });

  it('borrar quita la selección o el carácter de antes, entero', () => {
    expect(aplicarTecla({ valor: 'Juan', mayus: 'no' }, 'borrar')).toMatchObject({ valor: 'Jua', cursor: 3 });
    expect(aplicarTecla({ valor: 'Juan', inicio: 0, fin: 2, mayus: 'no' }, 'borrar')).toMatchObject({ valor: 'an', cursor: 0 });
    expect(aplicarTecla({ valor: '', mayus: 'una' }, 'borrar')).toMatchObject({ valor: '', cursor: 0 });
    expect(aplicarTecla({ valor: 'Hola 😀', mayus: 'no' }, 'borrar')).toMatchObject({ valor: 'Hola ', cursor: 5 });
    // Al borrar hasta el principio, la mayúscula vuelve.
    expect(aplicarTecla({ valor: 'J', mayus: 'no', proposito: 'persona' }, 'borrar').mayus).toBe('una');
  });

  it('la tilde queda pendiente y se pone en la próxima vocal, también en mayúscula', () => {
    let r = aplicarTecla({ valor: 'Mar', mayus: 'no' }, 'tilde');
    expect(r.tilde).toBe(true);
    expect(r.valor).toBe('Mar');
    r = aplicarTecla({ valor: 'Mar', mayus: 'no', tilde: true }, 'i');
    expect(r).toMatchObject({ valor: 'Marí', tilde: false });
    expect(aplicarTecla({ valor: '', mayus: 'una', tilde: true }, 'a').valor).toBe('Á');
    // Sobre una consonante, la tilde se pierde y la letra sale tal cual.
    expect(aplicarTecla({ valor: '', mayus: 'no', tilde: true }, 'n')).toMatchObject({ valor: 'n', tilde: false });
    // Tocar la tilde dos veces la quita.
    expect(aplicarTecla({ valor: '', mayus: 'no', tilde: true }, 'tilde').tilde).toBe(false);
  });

  it('la mayúscula fija se queda; los signos no cambian con ella', () => {
    let r = aplicarTecla({ valor: '', mayus: 'fija' }, 'b');
    expect(r).toMatchObject({ valor: 'B', mayus: 'fija' });
    r = aplicarTecla({ valor: 'B', mayus: 'fija' }, 'ñ');
    expect(r.valor).toBe('BÑ');
    expect(aplicarTecla({ valor: '', mayus: 'una' }, '¿').valor).toBe('¿');
  });

  it('en una referencia no hay mayúscula sugerida', () => {
    expect(aplicarTecla({ valor: 'ab', mayus: 'no', proposito: 'referencia' }, 'espacio').mayus).toBe('no');
  });
});

describe('htmlTecladoLetras()', () => {
  beforeEach(() => { document.body.innerHTML = htmlTecladoLetras(); });

  it('tres capas de 20 medias columnas por fila y la cuarta fila común', () => {
    const ancho = (t) => (t === 'mayus' || t === 'borrar' || t === 'numeros' || t === 'signos' || t === 'letras' ? 3 : 2);
    for (const teclas of Object.values(CAPAS)) {
      expect(teclas.reduce((s, t) => s + ancho(t), 0)).toBe(60);
    }
    expect(document.querySelectorAll('.kl__capa')).toHaveLength(3);
    expect(document.querySelectorAll('.kl__capa:not([hidden])')).toHaveLength(1);
    // La ñ, junto a la l.
    const letras = [...document.querySelectorAll('[data-capa="letras"] [data-l]')].map(k => k.dataset.l);
    expect(letras.indexOf('ñ')).toBe(letras.indexOf('l') + 1);
    // La cuarta fila: "123", tilde, espacio y punto (la acción la pone el motor).
    const cuarta = [...document.querySelectorAll('.kl > .kl__k')].map(k => k.dataset.l ?? k.dataset.capaA);
    expect(cuarta).toEqual(['numeros', 'tilde', 'espacio', '.']);
  });

  it('cada tecla es un botón con nombre; el teclado es un grupo con el suyo', () => {
    expect(document.querySelector('.kl').getAttribute('aria-label')).toBe('Teclado de letras de Finko');
    for (const k of document.querySelectorAll('.kl button')) expect(k.getAttribute('aria-label')).toBeTruthy();
    expect(document.querySelector('[data-l="mayus"]').getAttribute('aria-label')).toBe('Mayúscula');
    expect(document.querySelector('[data-l="espacio"]').getAttribute('aria-label')).toBe('Espacio');
    expect(document.querySelector('.kp__cab [data-kp-sistema]')).not.toBeNull();
  });
});

describe('montarTecladoLetras()', () => {
  const matchMediaReal = window.matchMedia;
  let campo;
  let raiz;
  let teclado;
  const tocar = (sel) => raiz.querySelector(sel).click();
  const letra = (l) => tocar(`.kl__capa:not([hidden]) [data-l="${l}"], .kl > [data-l="${l}"]`);

  beforeEach(() => {
    vi.useFakeTimers();
    window.matchMedia = () => ({ matches: true, addEventListener() {} }); // teléfono
    S.config.tecladoTelefono = undefined;
    document.body.innerHTML = `<form><div class="papel-teclado">
      <h3 data-preguntas-t>¿A quién le debes?</h3>
      <textarea id="n" data-texto="persona" rows="1"></textarea>
      ${htmlTecladoLetras()}
    </div></form>`;
    campo = document.getElementById('n');
    raiz = document.querySelector('[data-kl-zona]');
    teclado = montarTecladoLetras(raiz);
    teclado.conectar(campo);
  });
  afterEach(() => {
    vi.useRealTimers();
    window.matchMedia = matchMediaReal;
    delete S.config.tecladoTelefono;
  });

  it('en el teléfono el campo no abre el teclado del sistema; las teclas escriben y despachan input', () => {
    expect(campo.inputMode).toBe('none');
    let eventos = 0;
    campo.addEventListener('input', () => { eventos++; });
    for (const l of ['j', 'u', 'a', 'n']) letra(l);
    letra('espacio');
    letra('d');
    expect(campo.value).toBe('Juan D');
    expect(eventos).toBe(6);
    tocar('[data-l="borrar"]');
    expect(campo.value).toBe('Juan ');
    // Tras el espacio, la letra que sigue se ve en mayúscula.
    expect(raiz.querySelector('.kl').dataset.mayus).toBe('una');
    expect(raiz.querySelector('[data-l="q"]').dataset.ver).toBe('Q');
  });

  it('dos toques en mayúscula la dejan fija; "123" y "#+=" cambian de capa y "ABC" vuelve', () => {
    letra('a');
    tocar('[data-l="mayus"]');
    tocar('[data-l="mayus"]');
    expect(raiz.querySelector('.kl').dataset.mayus).toBe('fija');
    letra('b');
    letra('c');
    expect(campo.value).toBe('ABC');
    tocar('[data-kl-cambia]');
    expect(raiz.querySelector('[data-capa="numeros"]').hidden).toBe(false);
    expect(raiz.querySelector('[data-kl-cambia]').textContent).toBe('ABC');
    letra('1');
    tocar('[data-capa="numeros"] [data-capa-a="signos"]');
    expect(raiz.querySelector('[data-capa="signos"]').hidden).toBe(false);
    letra('#');
    tocar('[data-kl-cambia]');
    expect(raiz.querySelector('[data-capa="letras"]').hidden).toBe(false);
    expect(campo.value).toBe('ABC1#');
  });

  it('la tilde y mantener una vocal; la variante elegida se escribe', () => {
    letra('m');
    tocar('[data-l="tilde"]');
    expect(raiz.querySelector('[data-l="tilde"]').getAttribute('aria-pressed')).toBe('true');
    letra('a');
    expect(campo.value).toBe('Má');
    // Mantener la u: sus variantes; el toque que suelta no escribe la u.
    const u = raiz.querySelector('[data-l="u"]');
    u.dispatchEvent(new window.PointerEvent('pointerdown', { bubbles: true, button: 0 }));
    vi.advanceTimersByTime(MANTENER_MS + 10);
    expect([...raiz.querySelectorAll('.kl__var [data-variante]')].map(b => b.dataset.variante)).toEqual(['ú', 'ü']);
    u.click();
    expect(campo.value).toBe('Má');
    raiz.querySelector('[data-variante="ü"]').click();
    expect(campo.value).toBe('Máü');
    expect(raiz.querySelector('.kl__var')).toBeNull();
  });

  it('el ícono pasa al teclado del teléfono y lo recuerda; "Ocultar" recoge con lo escrito', () => {
    letra('a');
    tocar('[data-kp-sistema]');
    expect(S.config.tecladoTelefono).toBe(true);
    expect(campo.inputMode).toBe('text');
    expect(raiz.classList.contains('kl-oculto')).toBe(true);
    expect(raiz.querySelector('[data-kp-sistema]').getAttribute('aria-label')).toBe('Usar el teclado de Finko');
    tocar('[data-kp-sistema]');
    expect(campo.inputMode).toBe('none');
    tocar('[data-kp-ocultar]');
    const bandeja = document.querySelector('.papel-teclado');
    expect('recogida' in bandeja.dataset).toBe(true);
    expect(bandeja.querySelector('.bandeja-barra__q').textContent).toBe('¿A quién le debes?');
    expect(bandeja.querySelector('.bandeja-barra__v').textContent).toBe('A');
  });

  it('conectar otro campo empieza en letras, sin tilde, con la mayúscula de su propósito', () => {
    tocar('[data-kl-cambia]');
    tocar('[data-l="tilde"]');
    const ref = document.createElement('input');
    ref.dataset.texto = 'referencia';
    document.querySelector('.papel-teclado').appendChild(ref);
    teclado.conectar(ref);
    expect(raiz.querySelector('[data-capa="letras"]').hidden).toBe(false);
    expect(raiz.querySelector('[data-l="tilde"]').getAttribute('aria-pressed')).toBe('false');
    expect(raiz.querySelector('.kl').dataset.mayus).toBe('no');
    letra('a');
    expect(ref.value).toBe('a');
    expect(campo.value).toBe('');
  });

  it('en escritorio no se usa: el campo conserva su teclado', () => {
    window.matchMedia = () => ({ matches: false, addEventListener() {} });
    teclado.refrescar();
    expect(raiz.classList.contains('kl-oculto')).toBe(true);
    expect(campo.inputMode).toBe('text');
  });
});


describe('GUI.4 (ADR 219 D6): las sugerencias de Finko sobre el teclado', () => {
  const matchMediaReal = window.matchMedia;
  let campo;
  let raiz;
  let teclado;
  let form;
  let elegidos;
  const chips = () => [...raiz.querySelectorAll('[data-sugerencia]')];
  const fila = () => raiz.querySelector('[data-kl-sugiere]');
  const escribir = (texto) => {
    campo.value = texto;
    campo.dispatchEvent(new Event('input', { bubbles: true }));
  };

  beforeEach(() => {
    window.matchMedia = () => ({ matches: true, addEventListener() {} }); // teléfono
    S.config.tecladoTelefono = undefined;
    const fuentes = [
      { n: 'Juan Diego', nota: NOTA_FINKO, clase: 'persona' },
      { n: 'Davivienda', nota: NOTA_LISTA, clase: 'entidad', elige: 'entidad=Davivienda' },
      { n: 'Daviplata', nota: NOTA_LISTA, clase: 'entidad' },
    ];
    document.body.innerHTML = `<form>
      <label><input type="radio" name="entidad" value="Davivienda" /> Davivienda</label>
      <label><input type="radio" name="entidad" value="otra" checked /> Otra</label>
      <div class="papel-teclado">
        <div data-pregunta-on${atributoSugerencias(fuentes)}><input id="n" type="text" data-texto="entidad" /></div>
        <div><input id="sin" type="text" data-texto="persona" /></div>
        ${htmlTecladoLetras()}
      </div></form>`;
    form = document.querySelector('form');
    campo = document.getElementById('n');
    raiz = document.querySelector('[data-kl-zona]');
    teclado = montarTecladoLetras(raiz);
    teclado.conectar(campo);
    elegidos = 0;
    form.addEventListener('preguntas:elegido', () => { elegidos++; });
  });
  afterEach(() => {
    window.matchMedia = matchMediaReal;
    delete S.config.tecladoTelefono;
  });

  it('la fila está reservada y callada sin texto; con texto, hasta tres chips con su teja y su nota', () => {
    expect(fila().hidden).toBe(false);
    expect(fila().getAttribute('aria-hidden')).toBe('true');
    expect(chips()).toHaveLength(0);
    escribir('Davi');
    expect(chips().map(c => c.getAttribute('aria-label'))).toEqual(['Davivienda, en la lista', 'Daviplata, en la lista']);
    expect(fila().getAttribute('aria-hidden')).toBe('false');
    expect(chips()[0].querySelector('.kl__chip-teja .bank-avatar')).not.toBeNull();
    expect(chips()[0].querySelector('.kl__chip-n').textContent).toBe('Davivienda');
    expect(chips()[0].querySelector('.kl__chip-nota').textContent).toBe('en la lista');
  });

  it('las teclas también sugieren; una persona lleva sus iniciales', () => {
    raiz.querySelector('[data-capa="letras"] [data-l="j"]').click();
    raiz.querySelector('[data-capa="letras"] [data-l="u"]').click();
    expect(campo.value).toBe('Ju');
    expect(chips().map(c => c.getAttribute('aria-label'))).toEqual(['Juan Diego, ya está en Finko']);
    expect(chips()[0].querySelector('.kl__chip-ini').textContent).toBe('JD');
  });

  it('tocar una persona completa el texto y espera "Siguiente"', () => {
    escribir('ju');
    chips()[0].click();
    expect(campo.value).toBe('Juan Diego');
    expect(elegidos).toBe(0);
    expect(chips()).toHaveLength(0);
  });

  it('tocar una opción de la lista la elige: marca su radio, borra lo escrito y avisa al motor', () => {
    let cambios = 0;
    form.addEventListener('change', (e) => { if (e.target.name === 'entidad') cambios++; });
    escribir('davi');
    chips()[0].click();
    expect(form.querySelector('[value="Davivienda"]').checked).toBe(true);
    expect(campo.value).toBe('');
    expect(cambios).toBe(1);
    expect(elegidos).toBe(1);
  });

  it('un campo sin fuentes no sugiere nada', () => {
    escribir('davi');
    teclado.conectar(document.getElementById('sin'));
    expect(chips()).toHaveLength(0);
    campo = document.getElementById('sin');
    escribir('davi');
    expect(chips()).toHaveLength(0);
  });
});
