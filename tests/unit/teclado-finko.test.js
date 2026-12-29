/**
 * teclado-finko.test.js - el teclado de Finko (ADR 142 D3, FORM.2b).
 *
 * - `montarTecladoFinko`: escribe en el mismo campo `data-miles`, despacha
 *   `input`, pinta la operación y deja elegir el teclado del teléfono. Las
 *   cuentas se prueban en `calculadora.test.js`.
 * - ENT.1 (ADR 218): la cabecera de la bandeja, la barra recogida y mantener
 *   "borrar".
 * - ENT.2 (ADR 218 D5): el teclado de porcentaje, y sus teclas apagadas.
 * - ENT.3 (ADR 218 D7): el teclado de cantidad.
 * - GUI.2 (ADR 219 D3): la acción como una tecla más, que se mueve entre el
 *   teclado y el pie, y se ve gris sin escribir.
 */

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import {
  htmlTecladoFinko, montarTecladoFinko, escritoEnBarra, recogerBandeja, BORRAR_TODO_MS, decimalesDe,
  ubicarAccion,
} from '../../modules/ui/teclado-finko.js';
import { S } from '../../modules/core/state.js';

describe('montarTecladoFinko()', () => {
  const matchMediaReal = window.matchMedia;
  let raiz;
  let campo;
  let lectura;

  beforeEach(() => {
    window.matchMedia = () => ({ matches: true, addEventListener() {} }); // teléfono
    S.config.tecladoTelefono = undefined;
    document.body.innerHTML = `<form>
      <input name="monto" data-miles />
      <p id="lee" aria-live="polite"></p>
      <div id="raiz">${htmlTecladoFinko()}</div>
    </form>`;
    raiz = document.getElementById('raiz');
    campo = document.querySelector('[name="monto"]');
    lectura = document.getElementById('lee');
  });
  afterEach(() => {
    window.matchMedia = matchMediaReal;
    delete S.config.tecladoTelefono;
  });

  const tocar = (t) => raiz.querySelector(`[data-tecla="${t}"]`).click();

  it('tiene 18 teclas, los mismos signos para todos, y cada una tiene nombre', () => {
    const teclas = [...raiz.querySelectorAll('.kp .kp__k')];
    expect(teclas.map(t => t.dataset.tecla)).toEqual(['1', '2', '3', '÷', '4', '5', '6', '×', '7', '8', '9', '−', ',', '0', '000', '+', 'borrar', '%']);
    expect(raiz.querySelector('[data-tecla="borrar"]').textContent).toBe('Borrar');
    for (const t of teclas) expect(t.textContent.trim() || t.getAttribute('aria-label')).toBeTruthy();
  });

  it('en el teléfono el campo no abre el teclado del sistema', () => {
    montarTecladoFinko(raiz, campo, lectura);
    expect(campo.inputMode).toBe('none');
  });

  it('las teclas escriben en el mismo campo con separador de miles y despachan input', () => {
    montarTecladoFinko(raiz, campo, lectura);
    let eventos = 0;
    campo.addEventListener('input', () => { eventos++; });
    tocar('4'); tocar('5'); tocar('000');
    expect(campo.value).toBe('45.000');
    expect(eventos).toBe(3);
    expect(lectura.textContent).toBe('');
    tocar('borrar');
    expect(campo.value).toBe('4.500');
    tocar('borrar'); tocar('borrar'); tocar('borrar'); tocar('borrar');
    expect(campo.value).toBe('');
    expect(lectura.textContent).toBe('');
  });

  it('una cuenta: el resultado va en el campo y la operación, debajo', () => {
    montarTecladoFinko(raiz, campo, lectura);
    for (const t of ['1', '2', '0', '000', '÷', '3']) tocar(t);
    expect(campo.value).toBe('40.000');
    expect(lectura.textContent).toBe('120.000 ÷ 3');
    expect(raiz.querySelector('[data-kp-dice]').textContent).toBe('$40.000. 120.000 ÷ 3');
  });

  it('lo que llega por otro lado (pegar, un teclado físico) empieza una cuenta nueva', () => {
    montarTecladoFinko(raiz, campo, lectura);
    for (const t of ['5', '×', '2']) tocar(t);
    campo.value = '1.500.000';
    campo.dispatchEvent(new Event('input', { bubbles: true }));
    expect(lectura.textContent).toBe('');
    tocar('÷'); tocar('2');
    expect(campo.value).toBe('750.000');
  });

  it('una cuenta que no da deja el campo vacío y dice por qué', () => {
    montarTecladoFinko(raiz, campo, lectura);
    for (const t of ['8', '÷', '0']) tocar(t);
    expect(campo.value).toBe('');
    expect(lectura.textContent).toBe('No se puede dividir entre cero');
    expect(raiz.querySelector('.kp').classList.contains('kp--mal')).toBe(true);
  });

  it('el % sin operación abre cuatro preguntas en el lugar de las teclas, y se puede volver', () => {
    montarTecladoFinko(raiz, campo, lectura);
    for (const t of ['5', '0', '0', '000', '%']) tocar(t);
    const menu = raiz.querySelector('.kp-menu');
    expect(menu.hidden).toBe(false);
    expect([...menu.querySelectorAll('button')].map(b => b.dataset.kpPorcentaje)).toHaveLength(5);
    menu.querySelector('button:last-child').click();
    expect(menu.hidden).toBe(true);
    expect(campo.value).toBe('500.000');
    tocar('%');
    menu.querySelector('[data-kp-porcentaje="×"]').click();
    tocar('3');
    expect(campo.value).toBe('15.000');
    expect(lectura.textContent).toContain('3 % de 500.000');
  });

  it('escribir centavos los muestra en Intermedio, salvo que haya escogido que no', () => {
    const antes = { ...S.config };
    montarTecladoFinko(raiz, campo, lectura);
    const escribe = () => { for (const t of ['borrar', 'borrar', 'borrar', 'borrar', '5', ',', '5']) tocar(t); };
    Object.assign(S.config, { nivel: 'principiante', centavos: false });
    escribe();
    expect(S.config.centavos).toBe(false);
    Object.assign(S.config, { nivel: 'intermedio', centavosElegido: true });
    escribe();
    expect(S.config.centavos).toBe(false);
    S.config.centavosElegido = false;
    escribe();
    expect(S.config.centavos).toBe(true);
    S.config = antes;
  });

  it('"Usar el teclado del teléfono" lo recuerda y deja el campo numérico', () => {
    montarTecladoFinko(raiz, campo, lectura);
    raiz.querySelector('[data-kp-sistema]').click();
    expect(S.config.tecladoTelefono).toBe(true);
    expect(campo.inputMode).toBe('decimal');
    expect(raiz.classList.contains('kp-oculto')).toBe(true);
  });

  it('en escritorio el campo es el de siempre', () => {
    window.matchMedia = () => ({ matches: false, addEventListener() {} });
    montarTecladoFinko(raiz, campo, lectura);
    expect(campo.inputMode).toBe('decimal');
    expect(raiz.classList.contains('kp-oculto')).toBe(true);
  });
});

describe('AHO.4h - los teclados de número (tasa y meses)', () => {
  const matchMediaReal = window.matchMedia;
  afterEach(() => { window.matchMedia = matchMediaReal; });

  const montar = (modo, max) => {
    window.matchMedia = () => ({ matches: true, addEventListener() {} });
    document.body.innerHTML = `<input id="c" type="text" /><div id="raiz">${htmlTecladoFinko({ modo })}</div>`;
    const raiz = document.getElementById('raiz');
    const campo = document.getElementById('c');
    montarTecladoFinko(raiz, campo, null, { modo, max });
    return { raiz, campo, tocar: (t) => raiz.querySelector(`[data-tecla="${t}"]`).click() };
  };

  it('el decimal cambia "000" por la coma y escribe hasta dos decimales, sin miles', () => {
    const { raiz, campo, tocar } = montar('decimal', 3);
    expect(raiz.querySelector('[data-tecla="000"]')).toBeNull();
    expect(raiz.querySelector('[data-tecla=","]').getAttribute('aria-label')).toBe('Coma');
    expect(raiz.querySelector('.kp').getAttribute('aria-label')).toBe('Teclado para escribir el número');
    expect(campo.inputMode).toBe('none');
    for (const t of ['1', '0', ',', '2', '5', '9']) tocar(t);
    expect(campo.value).toBe('10,25');
  });

  it('el entero no tiene coma ni "000" y respeta el máximo de dígitos', () => {
    const { raiz, campo, tocar } = montar('entero', 3);
    expect(raiz.querySelector('[data-tecla="000"]')).toBeNull();
    expect(raiz.querySelector('[data-tecla=","]')).toBeNull();
    for (const t of ['1', '2', '0', '5']) tocar(t);
    expect(campo.value).toBe('120');
  });

  it('sin modo es el de pesos, con "000" y su nombre', () => {
    document.body.innerHTML = htmlTecladoFinko();
    expect(document.querySelector('[data-tecla="000"]')).not.toBeNull();
    expect(document.querySelector('.kp').getAttribute('aria-label')).toBe('Teclado para escribir el valor');
  });
});

describe('ENT.1 (ADR 218) - una sola bandeja', () => {
  const matchMediaReal = window.matchMedia;
  let bandeja;
  let raiz;
  let campo;

  beforeEach(() => {
    vi.useFakeTimers();
    window.matchMedia = () => ({ matches: true, addEventListener() {} }); // teléfono
    S.config.tecladoTelefono = undefined;
    document.body.innerHTML = `<form>
      <div class="papel-teclado">
        <h3 data-preguntas-t>¿Cuánto pagas cada mes?</h3>
        <input name="monto" data-miles />
        <div id="raiz" class="kp-zona">${htmlTecladoFinko()}</div>
      </div>
    </form>`;
    bandeja = document.querySelector('.papel-teclado');
    raiz = document.getElementById('raiz');
    campo = document.querySelector('[name="monto"]');
    montarTecladoFinko(raiz, campo, null);
  });
  afterEach(() => {
    vi.useRealTimers();
    window.matchMedia = matchMediaReal;
    delete S.config.tecladoTelefono;
  });
  const tocar = (t) => raiz.querySelector(`[data-tecla="${t}"]`).click();

  it('ADR 387 D3: nada encima de las teclas; el del teléfono y "Ocultar" siguen para quien usa Tab o un lector', () => {
    expect(raiz.querySelector('.kp__cab')).toBeNull();
    const aparte = raiz.querySelector('.kp__aparte');
    expect(aparte.querySelector('[data-kp-sistema]').textContent).toBe('Usar el teclado del teléfono');
    expect(aparte.querySelector('[data-kp-ocultar]').textContent.trim()).toBe('Ocultar el teclado');
  });

  it('D2: sin salida al teléfono (Nuevo gasto) no hay "Ocultar"', () => {
    document.body.innerHTML = htmlTecladoFinko({ sistema: false });
    expect(document.querySelector('[data-kp-ocultar]')).toBeNull();
    expect(document.querySelector('[data-kp-sistema]')).toBeNull();
  });

  it('escritoEnBarra dice lo escrito como en el papel', () => {
    expect(escritoEnBarra('320.000')).toBe('$320.000');
    expect(escritoEnBarra('')).toBe('Sin escribir');
    expect(escritoEnBarra('28,5', 'decimal')).toBe('28,5');
    expect(escritoEnBarra('28.5', 'decimal')).toBe('28,5');
    expect(escritoEnBarra('24', 'entero')).toBe('24');
  });

  it('D3: "Ocultar" recoge la bandeja en una barra con la pregunta y lo escrito, sin tocar el campo', () => {
    let cambios = 0;
    bandeja.addEventListener('bandeja:cambio', () => { cambios += 1; });
    for (const t of ['3', '2', '0', '000']) tocar(t);
    raiz.querySelector('[data-kp-ocultar]').click();
    expect('recogida' in bandeja.dataset).toBe(true);
    const barra = bandeja.querySelector('.bandeja-barra');
    expect(barra.querySelector('.bandeja-barra__q').textContent).toBe('¿Cuánto pagas cada mes?');
    expect(barra.querySelector('.bandeja-barra__v').textContent).toBe('$320.000');
    expect(barra.textContent).toContain('Seguir');
    expect(barra.getAttribute('aria-label')).toBe('¿Cuánto pagas cada mes? $320.000. Seguir escribiendo');
    expect(document.activeElement).toBe(barra);
    expect(campo.value).toBe('320.000');
    expect(cambios).toBe(1);
  });

  it('D3: tocar la barra abre la bandeja con lo escrito intacto', () => {
    tocar('5');
    raiz.querySelector('[data-kp-ocultar]').click();
    bandeja.querySelector('.bandeja-barra__v').click();
    expect('recogida' in bandeja.dataset).toBe(false);
    expect(campo.value).toBe('5');
    expect(document.activeElement).toBe(raiz.querySelector('[data-kp-ocultar]'));
    tocar('0');
    expect(campo.value).toBe('50');
  });

  it('D3: recogerBandeja sin cambio de estado no avisa', () => {
    let cambios = 0;
    bandeja.addEventListener('bandeja:cambio', () => { cambios += 1; });
    recogerBandeja(bandeja, false);
    recogerBandeja(null, true);
    expect(cambios).toBe(0);
  });

  it('D4: mantener "borrar" vacía la cifra y el toque que sigue no borra de nuevo', () => {
    for (const t of ['1', '5', '000', '000']) tocar(t);
    const borrar = raiz.querySelector('[data-tecla="borrar"]');
    borrar.dispatchEvent(new Event('pointerdown', { bubbles: true }));
    vi.advanceTimersByTime(BORRAR_TODO_MS - 1);
    expect(campo.value).toBe('15.000.000');
    vi.advanceTimersByTime(1);
    expect(campo.value).toBe('');
    borrar.dispatchEvent(new Event('pointerup', { bubbles: true }));
    borrar.click();
    expect(campo.value).toBe('');
    tocar('7');
    tocar('borrar');
    expect(campo.value).toBe('');
  });

  it('D4: un toque corto de "borrar" quita solo el último dígito', () => {
    for (const t of ['1', '2', '3']) tocar(t);
    const borrar = raiz.querySelector('[data-tecla="borrar"]');
    borrar.dispatchEvent(new Event('pointerdown', { bubbles: true }));
    vi.advanceTimersByTime(120);
    borrar.dispatchEvent(new Event('pointerup', { bubbles: true }));
    borrar.click();
    vi.advanceTimersByTime(BORRAR_TODO_MS);
    expect(campo.value).toBe('12');
  });
});

describe('ENT.2 (ADR 218 D5) - el teclado de porcentaje', () => {
  const matchMediaReal = window.matchMedia;
  afterEach(() => { window.matchMedia = matchMediaReal; });

  const montar = (atributos = 'data-teclado-unidad="EA" step="0.01"') => {
    window.matchMedia = () => ({ matches: true, addEventListener() {} });
    document.body.innerHTML = `<input id="c" type="text" ${atributos} /><p id="lee"></p><div id="raiz">${htmlTecladoFinko({ modo: 'porcentaje' })}</div>`;
    const raiz = document.getElementById('raiz');
    const campo = document.getElementById('c');
    const lectura = document.getElementById('lee');
    montarTecladoFinko(raiz, campo, lectura, { modo: 'porcentaje', max: 3 });
    return { raiz, campo, lectura, tocar: (t) => raiz.querySelector(`[data-tecla="${t}"]`).click() };
  };

  it('decimalesDe lee data-teclado-decimales o el step del campo', () => {
    const campo = document.createElement('input');
    expect(decimalesDe(campo)).toBe(2);
    campo.setAttribute('step', '0.1');
    expect(decimalesDe(campo)).toBe(1);
    campo.dataset.tecladoDecimales = '2';
    expect(decimalesDe(campo)).toBe(2);
  });

  it('escribe con coma, sin decirlo en palabras', () => {
    const { raiz, campo, lectura, tocar } = montar();
    expect(raiz.querySelector('[data-tecla=","]')).not.toBeNull();
    expect(raiz.querySelector('.kp').getAttribute('aria-label')).toBe('Teclado para escribir la tasa');
    for (const t of ['2', '8', ',', '5']) tocar(t);
    expect(campo.value).toBe('28,5');
    expect(lectura.textContent).toBe('');
    expect(campo.inputMode).toBe('none');
  });

  it('la coma se apaga después de escribirla y los números con los decimales llenos', () => {
    const { raiz, campo, tocar } = montar();
    const coma = raiz.querySelector('[data-tecla=","]');
    const cinco = raiz.querySelector('[data-tecla="5"]');
    expect(coma.classList.contains('kp__k--off')).toBe(false);
    tocar('2'); tocar(',');
    expect(coma.getAttribute('aria-disabled')).toBe('true');
    tocar('5'); tocar('5');
    expect(campo.value).toBe('2,55');
    expect(cinco.classList.contains('kp__k--off')).toBe(true);
    tocar('7');
    expect(campo.value).toBe('2,55');
    tocar('borrar');
    expect(cinco.classList.contains('kp__k--off')).toBe(false);
  });

  it('con un decimal en el step (Me deben) solo cabe uno; la coma sobre vacío empieza en cero', () => {
    const { campo, tocar } = montar('data-teclado-unidad="mensual" step="0.1"');
    tocar(','); tocar('5'); tocar('5');
    expect(campo.value).toBe('0,5');
  });

  it('el formulario entrega la tasa con punto, aunque se vea con coma', () => {
    window.matchMedia = () => ({ matches: true, addEventListener() {} });
    document.body.innerHTML = `<form id="f"><input id="c" name="tasa" type="text" value="25.5" data-teclado-unidad="EA" /><input name="otro" value="1,5" /></form><div id="raiz">${htmlTecladoFinko({ modo: 'porcentaje' })}</div>`;
    const campo = document.getElementById('c');
    montarTecladoFinko(document.getElementById('raiz'), campo, null, { modo: 'porcentaje' });
    expect(campo.value).toBe('25,5');
    const datos = new FormData(document.getElementById('f'));
    expect(datos.get('tasa')).toBe('25.5');
    expect(datos.get('otro')).toBe('1,5');
  });

  it('lee lo que ya traía el campo con punto y la barra recogida dice la unidad', () => {
    window.matchMedia = () => ({ matches: true, addEventListener() {} });
    document.body.innerHTML = `<input id="c" type="text" value="12.4" data-teclado-unidad="EA" /><p id="lee"></p><div id="raiz">${htmlTecladoFinko({ modo: 'porcentaje' })}</div>`;
    const campo = document.getElementById('c');
    montarTecladoFinko(document.getElementById('raiz'), campo, document.getElementById('lee'), { modo: 'porcentaje' });
    expect(document.getElementById('lee').textContent).toBe('');
    expect(campo.value).toBe('12,4');
    document.querySelector('[data-tecla="5"]').click();
    expect(campo.value).toBe('12,45');
    expect(escritoEnBarra('28.5', 'porcentaje', 'EA')).toBe('28,5 % E.A.');
    expect(escritoEnBarra('10', 'porcentaje', 'mensual')).toBe('10 % al mes');
  });
});

describe('ENT.3 (ADR 218 D7) - el teclado de cantidad', () => {
  const matchMediaReal = window.matchMedia;
  afterEach(() => { window.matchMedia = matchMediaReal; });

  it('la barra recogida dice la cantidad con su unidad, en singular o plural', () => {
    expect(escritoEnBarra('24', 'entero', 'cuotas')).toBe('24 cuotas');
    expect(escritoEnBarra('1', 'entero', 'cuotas')).toBe('1 cuota');
    expect(escritoEnBarra('12', 'entero', 'meses')).toBe('12 meses');
    expect(escritoEnBarra('3', 'entero')).toBe('3');
    expect(escritoEnBarra('', 'entero', 'cuotas')).toBe('Sin escribir');
  });

  it('el teclado de una cantidad va sin coma ni "000"', () => {
    window.matchMedia = () => ({ matches: true, addEventListener() {} });
    document.body.innerHTML = `<input id="c" type="text" data-teclado-unidad="cuotas" /><p id="lee"></p><div id="raiz">${htmlTecladoFinko({ modo: 'entero' })}</div>`;
    const raiz = document.getElementById('raiz');
    const campo = document.getElementById('c');
    montarTecladoFinko(raiz, campo, document.getElementById('lee'), { modo: 'entero', max: 3 });
    expect(raiz.querySelector('[data-tecla=","]')).toBeNull();
    for (const t of ['2', '4']) raiz.querySelector(`[data-tecla="${t}"]`).click();
    expect(campo.value).toBe('24');
    expect(document.getElementById('lee').textContent).toBe('');
  });
});

describe('GUI.2 (ADR 219 D3) - "Siguiente" dentro del teclado', () => {
  const matchMediaReal = window.matchMedia;
  const ACCION = '<button type="button" class="btn btn-primary kp__accion" data-accion>Siguiente</button>';

  beforeEach(() => {
    window.matchMedia = () => ({ matches: true, addEventListener() {} }); // teléfono
    S.config.tecladoTelefono = undefined;
  });
  afterEach(() => {
    window.matchMedia = matchMediaReal;
    delete S.config.tecladoTelefono;
  });

  it('`accion` va como última pieza de la rejilla', () => {
    document.body.innerHTML = `<div id="raiz">${htmlTecladoFinko({ accion: ACCION })}</div>`;
    const kp = document.querySelector('.kp');
    expect(kp.classList.contains('kp--accion')).toBe(true);
    expect(kp.lastElementChild.matches('[data-accion]')).toBe(true);
    expect(kp.querySelectorAll('.kp__k')).toHaveLength(18);
    // Sin acción, la rejilla de siempre.
    document.body.innerHTML = `<div id="raiz">${htmlTecladoFinko()}</div>`;
    expect(document.querySelector('.kp').classList.contains('kp--accion')).toBe(false);
  });

  it('ubicarAccion() mueve el mismo botón al teclado y de vuelta al final del pie', () => {
    document.body.innerHTML = `
      <div id="a">${htmlTecladoFinko()}</div>
      <div id="b">${htmlTecladoFinko()}</div>
      <div id="pie"><button id="saltar">Omitir</button><button id="seguir" class="btn">Siguiente</button></div>`;
    const [kpA, kpB] = document.querySelectorAll('.kp');
    const pie = document.getElementById('pie');
    const boton = document.getElementById('seguir');
    ubicarAccion(boton, kpA, pie);
    expect(boton.parentElement).toBe(kpA);
    expect(boton.classList.contains('kp__accion')).toBe(true);
    expect(kpA.classList.contains('kp--accion')).toBe(true);
    // De un teclado a otro: el primero queda sin acción.
    ubicarAccion(boton, kpB, pie);
    expect(boton.parentElement).toBe(kpB);
    expect(kpA.classList.contains('kp--accion')).toBe(false);
    expect(kpB.classList.contains('kp--accion')).toBe(true);
    // Sin teclado, al final del pie.
    ubicarAccion(boton, null, pie);
    expect(pie.lastElementChild).toBe(boton);
    expect(boton.classList.contains('kp__accion')).toBe(false);
    expect(kpB.classList.contains('kp--accion')).toBe(false);
    expect(() => ubicarAccion(null, kpA, pie)).not.toThrow();
  });

  it('sin escribir, el teclado se marca vacío; con una cifra, no', () => {
    document.body.innerHTML = `<form>
      <input name="monto" data-miles />
      <div id="raiz">${htmlTecladoFinko({ accion: ACCION })}</div>
    </form>`;
    const raiz = document.getElementById('raiz');
    const campo = document.querySelector('[name="monto"]');
    montarTecladoFinko(raiz, campo, null);
    const kp = raiz.querySelector('.kp');
    expect(kp.classList.contains('kp--vacio')).toBe(true);
    raiz.querySelector('[data-tecla="5"]').click();
    expect(kp.classList.contains('kp--vacio')).toBe(false);
    raiz.querySelector('[data-tecla="borrar"]').click();
    expect(kp.classList.contains('kp--vacio')).toBe(true);
    // La acción no es una tecla: tocarla no escribe.
    raiz.querySelector('[data-accion]').click();
    expect(campo.value).toBe('');
  });

  it('en una cantidad, el 0 ya es una respuesta ("Sin plazo fijo · 0")', () => {
    document.body.innerHTML = `<form>
      <input name="plazo" data-teclado="entero" data-teclado-unidad="meses" />
      <div id="raiz">${htmlTecladoFinko({ modo: 'entero', accion: ACCION })}</div>
    </form>`;
    const raiz = document.getElementById('raiz');
    const campo = document.querySelector('[name="plazo"]');
    montarTecladoFinko(raiz, campo, null, { modo: 'entero', max: 3 });
    const kp = raiz.querySelector('.kp');
    expect(kp.classList.contains('kp--vacio')).toBe(true);
    // La ficha "Sin plazo fijo" escribe el 0 y despacha input.
    campo.value = '0';
    campo.dispatchEvent(new Event('input', { bubbles: true }));
    expect(kp.classList.contains('kp--vacio')).toBe(false);
  });
});
