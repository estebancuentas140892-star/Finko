/**
 * teclado-finko.test.js - el teclado de Finko (ADR 142 D3, FORM.2b).
 *
 * - `aplicarTecla`: qué produce cada tecla, con y sin coma.
 * - `montoEnPalabras`: la lectura del monto como se dice en Colombia.
 * - `montarTecladoFinko`: escribe en el mismo campo `data-miles`, despacha
 *   `input`, rehace la lectura y deja elegir el teclado del teléfono.
 * - ENT.1 (ADR 218): la cabecera de la bandeja, la barra recogida y mantener
 *   "borrar".
 * - ENT.2 (ADR 218 D5): el teclado de porcentaje, su lectura y sus teclas
 *   apagadas.
 * - ENT.3 (ADR 218 D7): el teclado de cantidad y su lectura con la unidad.
 * - GUI.2 (ADR 219 D3): la acción como cuarta columna, que se mueve entre el
 *   teclado y el pie, y se ve gris sin escribir.
 */

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import {
  aplicarTecla, montoEnPalabras, htmlTecladoFinko, montarTecladoFinko, DIGITOS_MAX,
  escritoEnBarra, recogerBandeja, BORRAR_TODO_MS, porcentajeEnPalabras, decimalesDe, cantidadEnPalabras,
  ubicarAccion,
} from '../../modules/ui/teclado-finko.js';
import { S } from '../../modules/core/state.js';

describe('aplicarTecla()', () => {
  it('un dígito se agrega al final y "000" agrega tres ceros', () => {
    expect(aplicarTecla('', '4')).toBe('4');
    expect(aplicarTecla('4', '5')).toBe('45');
    expect(aplicarTecla('45', '000')).toBe('45000');
  });

  it('cuánto hay en una cuenta sí puede ser cero (ADR 382 D6)', () => {
    expect(aplicarTecla('', '0', { cero: true })).toBe('0');
    expect(aplicarTecla('', '000', { cero: true })).toBe('0');
  });

  it('un monto no empieza en cero', () => {
    expect(aplicarTecla('', '0')).toBe('');
    expect(aplicarTecla('', '000')).toBe('');
    expect(aplicarTecla('1', '0')).toBe('10');
  });

  it('borrar quita el último carácter; sobre vacío no pasa nada', () => {
    expect(aplicarTecla('45000', 'borrar')).toBe('4500');
    expect(aplicarTecla('', 'borrar')).toBe('');
  });

  it('no pasa del máximo de dígitos, tampoco con "000"', () => {
    const lleno = '9'.repeat(DIGITOS_MAX);
    expect(aplicarTecla(lleno, '1')).toBe(lleno);
    expect(aplicarTecla('9'.repeat(DIGITOS_MAX - 2), '000')).toBe('9'.repeat(DIGITOS_MAX - 2));
  });

  it('sin decimales la coma no escribe; una tecla desconocida tampoco', () => {
    expect(aplicarTecla('28', ',')).toBe('28');
    expect(aplicarTecla('28', 'x')).toBe('28');
  });

  it('con decimales (tasas): una sola coma, "0," al empezar y hasta los decimales pedidos', () => {
    const op = { decimales: 2 };
    expect(aplicarTecla('28', ',', op)).toBe('28,');
    expect(aplicarTecla('28,', ',', op)).toBe('28,');
    expect(aplicarTecla('', ',', op)).toBe('0,');
    expect(aplicarTecla('28,', '5', op)).toBe('28,5');
    expect(aplicarTecla('28,5', '0', op)).toBe('28,50');
    expect(aplicarTecla('28,50', '1', op)).toBe('28,50');
    expect(aplicarTecla('28,5', '000', op)).toBe('28,50');
  });
});

describe('montoEnPalabras()', () => {
  it.each([
    [1, 'Un peso'],
    [21, 'Veintiún pesos'],
    [100, 'Cien pesos'],
    [45_000, 'Cuarenta y cinco mil pesos'],
    [21_000, 'Veintiún mil pesos'],
    [101_000, 'Ciento un mil pesos'],
    [350_000, 'Trescientos cincuenta mil pesos'],
    [1_000_000, 'Un millón de pesos'],
    [1_500_000, 'Un millón quinientos mil pesos'],
    [2_000_000, 'Dos millones de pesos'],
    [3_200_000, 'Tres millones doscientos mil pesos'],
    [21_000_000, 'Veintiún millones de pesos'],
    [1_000_000_000, 'Mil millones de pesos'],
    [999_999, 'Novecientos noventa y nueve mil novecientos noventa y nueve pesos'],
  ])('%i: %s', (n, texto) => {
    expect(montoEnPalabras(n)).toBe(texto);
  });

  it('cero, negativo o algo que no es número: nada', () => {
    expect(montoEnPalabras(0)).toBe('');
    expect(montoEnPalabras(-5)).toBe('');
    expect(montoEnPalabras('abc')).toBe('');
  });
});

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

  it('tiene 12 teclas y cada una tiene nombre', () => {
    const teclas = [...raiz.querySelectorAll('.kp__k')];
    expect(teclas).toHaveLength(12);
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
    expect(lectura.textContent).toBe('Cuarenta y cinco mil pesos');
    tocar('borrar');
    expect(campo.value).toBe('4.500');
    tocar('borrar'); tocar('borrar'); tocar('borrar'); tocar('borrar');
    expect(campo.value).toBe('');
    expect(lectura.textContent).toBe('');
  });

  it('lo que llega por otro lado (pegar, un teclado físico) también se lee', () => {
    montarTecladoFinko(raiz, campo, lectura);
    campo.value = '1.500.000';
    campo.dispatchEvent(new Event('input', { bubbles: true }));
    expect(lectura.textContent).toBe('Un millón quinientos mil pesos');
  });

  it('"Usar el teclado del teléfono" lo recuerda y deja el campo numérico', () => {
    montarTecladoFinko(raiz, campo, lectura);
    raiz.querySelector('[data-kp-sistema]').click();
    expect(S.config.tecladoTelefono).toBe(true);
    expect(campo.inputMode).toBe('numeric');
    expect(raiz.classList.contains('kp-oculto')).toBe(true);
  });

  it('en escritorio el campo es el de siempre', () => {
    window.matchMedia = () => ({ matches: false, addEventListener() {} });
    montarTecladoFinko(raiz, campo, lectura);
    expect(campo.inputMode).toBe('numeric');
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
    expect(raiz.querySelector('.kp__k--nada').getAttribute('aria-hidden')).toBe('true');
    for (const t of ['1', '2', '0', '5']) tocar(t);
    expect(campo.value).toBe('120');
  });

  it('sin modo sigue siendo el de pesos, con "000" y el nombre del monto', () => {
    document.body.innerHTML = htmlTecladoFinko();
    expect(document.querySelector('[data-tecla="000"]')).not.toBeNull();
    expect(document.querySelector('.kp').getAttribute('aria-label')).toBe('Teclado para escribir el monto');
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
        <div id="raiz" class="kp-zona">${htmlTecladoFinko({ icono: true })}</div>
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

  it('D2: con el ícono, la cabecera trae el teclado del teléfono y "Ocultar", de 44 px', () => {
    const cab = raiz.querySelector('.kp__cab');
    expect(cab.querySelector('.kp__sistema--icono').getAttribute('aria-label')).toBe('Usar el teclado del teléfono');
    expect(cab.querySelector('[data-kp-ocultar]').getAttribute('aria-label')).toBe('Ocultar el teclado');
    expect(cab.querySelector('[data-kp-ocultar] use').getAttribute('href')).toBe('#i-chevron-down');
  });

  it('D2: sin salida al teléfono (Nuevo gasto) no hay cabecera ni "Ocultar"', () => {
    document.body.innerHTML = htmlTecladoFinko({ sistema: false });
    expect(document.querySelector('.kp__cab')).toBeNull();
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

  it('porcentajeEnPalabras dice la unidad completa y acepta coma o punto', () => {
    expect(porcentajeEnPalabras('28,5', 'EA')).toBe('Veintiocho coma cinco por ciento efectivo anual');
    expect(porcentajeEnPalabras('10', 'mensual')).toBe('Diez por ciento al mes');
    expect(porcentajeEnPalabras('12.4', 'anual')).toBe('Doce coma cuatro por ciento al año');
    expect(porcentajeEnPalabras('0,05', 'EA')).toBe('Cero coma cero cinco por ciento efectivo anual');
    expect(porcentajeEnPalabras('21', 'EA')).toBe('Veintiuno por ciento efectivo anual');
    expect(porcentajeEnPalabras('1', 'mensual')).toBe('Uno por ciento al mes');
    expect(porcentajeEnPalabras('101,25', 'EA')).toBe('Ciento uno coma veinticinco por ciento efectivo anual');
    expect(porcentajeEnPalabras('28,', 'EA')).toBe('Veintiocho por ciento efectivo anual');
    expect(porcentajeEnPalabras('', 'EA')).toBe('');
    expect(porcentajeEnPalabras('1234', 'EA')).toBe('');
  });

  it('decimalesDe lee data-teclado-decimales o el step del campo', () => {
    const campo = document.createElement('input');
    expect(decimalesDe(campo)).toBe(2);
    campo.setAttribute('step', '0.1');
    expect(decimalesDe(campo)).toBe(1);
    campo.dataset.tecladoDecimales = '2';
    expect(decimalesDe(campo)).toBe(2);
  });

  it('escribe con coma, el formulario entrega punto y lee la tasa en palabras', () => {
    const { raiz, campo, lectura, tocar } = montar();
    expect(raiz.querySelector('[data-tecla=","]')).not.toBeNull();
    expect(raiz.querySelector('.kp').getAttribute('aria-label')).toBe('Teclado para escribir la tasa');
    for (const t of ['2', '8', ',', '5']) tocar(t);
    expect(campo.value).toBe('28,5');
    expect(lectura.textContent).toBe('Veintiocho coma cinco por ciento efectivo anual');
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
    expect(document.getElementById('lee').textContent).toBe('Doce coma cuatro por ciento efectivo anual');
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

  it('cantidadEnPalabras dice la unidad y concuerda con ella', () => {
    expect(cantidadEnPalabras('24', 'cuotas')).toBe('Veinticuatro cuotas');
    expect(cantidadEnPalabras('1', 'cuotas')).toBe('Una cuota');
    expect(cantidadEnPalabras('21', 'cuotas')).toBe('Veintiuna cuotas');
    expect(cantidadEnPalabras('31', 'cuotas')).toBe('Treinta y una cuotas');
    expect(cantidadEnPalabras('101', 'cuotas')).toBe('Ciento una cuotas');
    expect(cantidadEnPalabras('100', 'cuotas')).toBe('Cien cuotas');
    expect(cantidadEnPalabras('200', 'cuotas')).toBe('Doscientas cuotas');
    expect(cantidadEnPalabras('600', 'cuotas')).toBe('Seiscientas cuotas');
    expect(cantidadEnPalabras('1', 'meses')).toBe('Un mes');
    expect(cantidadEnPalabras('21', 'meses')).toBe('Veintiún meses');
    expect(cantidadEnPalabras('12', 'meses')).toBe('Doce meses');
    expect(cantidadEnPalabras('', 'cuotas')).toBe('');
    expect(cantidadEnPalabras('0', 'cuotas')).toBe('');
    expect(cantidadEnPalabras('1000', 'cuotas')).toBe('');
  });

  it('la barra recogida dice la cantidad con su unidad, en singular o plural', () => {
    expect(escritoEnBarra('24', 'entero', 'cuotas')).toBe('24 cuotas');
    expect(escritoEnBarra('1', 'entero', 'cuotas')).toBe('1 cuota');
    expect(escritoEnBarra('12', 'entero', 'meses')).toBe('12 meses');
    expect(escritoEnBarra('3', 'entero')).toBe('3');
    expect(escritoEnBarra('', 'entero', 'cuotas')).toBe('Sin escribir');
  });

  it('el teclado de una cantidad lee las cuotas en palabras, sin coma ni "000"', () => {
    window.matchMedia = () => ({ matches: true, addEventListener() {} });
    document.body.innerHTML = `<input id="c" type="text" data-teclado-unidad="cuotas" /><p id="lee"></p><div id="raiz">${htmlTecladoFinko({ modo: 'entero' })}</div>`;
    const raiz = document.getElementById('raiz');
    const campo = document.getElementById('c');
    montarTecladoFinko(raiz, campo, document.getElementById('lee'), { modo: 'entero', max: 3 });
    expect(raiz.querySelector('[data-tecla=","]')).toBeNull();
    for (const t of ['2', '4']) raiz.querySelector(`[data-tecla="${t}"]`).click();
    expect(campo.value).toBe('24');
    expect(document.getElementById('lee').textContent).toBe('Veinticuatro cuotas');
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

  it('`accion` va como última pieza de la rejilla, que pasa a cuatro columnas', () => {
    document.body.innerHTML = `<div id="raiz">${htmlTecladoFinko({ icono: true, accion: ACCION })}</div>`;
    const kp = document.querySelector('.kp');
    expect(kp.classList.contains('kp--accion')).toBe(true);
    expect(kp.lastElementChild.matches('[data-accion]')).toBe(true);
    expect(kp.querySelectorAll('.kp__k')).toHaveLength(12);
    // Sin acción, la rejilla de siempre.
    document.body.innerHTML = `<div id="raiz">${htmlTecladoFinko({ icono: true })}</div>`;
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
    // De un teclado a otro: el primero vuelve a tres columnas.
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
