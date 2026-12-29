/**
 * Las cuentas del teclado de los valores (ADR 387).
 */
import { describe, it, expect } from 'vitest';
import { aplicarTecla, DIGITOS_MAX, nuevaCuenta, teclear, escogerPorcentaje, valorDe, leerCuenta, total, enCuenta, problema, MENU_PORCENTAJE } from '../../modules/ui/calculadora.js';

/** Toca las teclas en orden. "menu:×" escoge en el menú del %. */
const tocar = (teclas, desde = '', op) => teclas.split(' ').filter(Boolean)
  .reduce((c, k) => (k.startsWith('menu:') ? escogerPorcentaje(c, k.slice(5)) : teclear(c, k, op)), nuevaCuenta(desde));
const vale = (teclas, desde, op) => valorDe(tocar(teclas, desde, op), op);
const lee = (teclas, desde) => leerCuenta(tocar(teclas, desde));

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

describe('calculadora: los cuatro signos', () => {
  it.each([
    ['1 2 0 000 ÷ 3', '40000'],
    ['8 000 × 4', '32000'],
    ['5 000 − 1 000', '4000'],
    ['5 000 + 1 000', '6000'],
    ['1 000 + 2 × 3', '1006'],
    ['1 000 − 1 0 0 ÷ 2', '950'],
    ['1 0 0 000 ÷ 3', '33333'],
    ['1 0 , 5 × 2', '21'],
    ['1 0 0 , 0 ÷ 3', '33,33'],
  ])('%s = %s', (teclas, espera) => expect(vale(teclas)).toBe(espera));

  it('sin una cuenta, lo escrito queda tal cual', () => {
    expect(vale('1 2 , 5 0')).toBe('12,50');
    expect(enCuenta(tocar('1 2'))).toBe(false);
    expect(lee('1 2').cuenta).toBe('');
  });
  it('un signo a medias no cambia el valor, y el siguiente lo reemplaza', () => {
    expect(vale('5 000 +')).toBe('5000');
    expect(vale('5 000 + × 2')).toBe('10000');
  });
  it('con un signo sin valor antes, dice qué hacer', () => {
    expect(lee('÷').pide).toBe('Escribe primero el valor');
    expect(lee('%').pide).toBe('Escribe primero el valor');
    expect(vale('÷ 5')).toBe('5');
  });
  it('sigue desde lo que ya había en el campo', () => expect(vale('÷ 2', '90000')).toBe('45000'));
  it('no pasa de cinco valores', () => expect(tocar('1 + 1 + 1 + 1 + 1 + 1 + 1').t.length).toBeLessThanOrEqual(9));
});

describe('calculadora: lo que no se puede', () => {
  it.each([
    ['8 000 ÷ 0', 'No se puede dividir entre cero'],
    ['5 − 9', 'Da menos que cero'],
    ['9 000 000 000 × 9 000 000', 'Es un valor muy grande'],
  ])('%s: %s, y no deja un valor', (teclas, dice) => {
    expect(problema(tocar(teclas))).toBe(dice);
    expect(lee(teclas).mal).toBe(dice);
    expect(vale(teclas)).toBe('');
  });
  it('después del cero, el dígito lo reemplaza', () => expect(vale('8 000 ÷ 0 4')).toBe('2000'));
  it('lo que da cero deja el campo vacío, salvo donde $0 vale', () => {
    expect(vale('5 − 5')).toBe('');
    expect(vale('5 − 5', '', { cero: true })).toBe('0');
  });
});

describe('calculadora: el porcentaje', () => {
  it('con una operación a medias se aplica de una vez', () => {
    expect(vale('8 0 000 − 1 0 %')).toBe('72000');
    expect(vale('8 0 000 + 1 9 %')).toBe('95200');
    expect(vale('5 0 0 000 × 3 %')).toBe('15000');
    expect(lee('8 0 000 − 1 0 %').cuenta).toBe('80.000 − 10 %');
  });
  it('otra vez % lo quita', () => expect(vale('8 0 000 − 1 0 % %')).toBe('79990'));
  it('sin operación, abre el menú con las cuatro cuentas', () => {
    const c = tocar('8 0 000 %');
    expect(c.menu).toBe(true);
    expect(MENU_PORCENTAJE).toHaveLength(4);
    expect(valorDe(c)).toBe('80000');
    expect(valorDe(escogerPorcentaje(c, 'volver'))).toBe('80000');
  });
  it('sacar un porcentaje lo lee como se dice, y da el valor sumado y restado', () => {
    const l = lee('5 0 0 000 % menu:× 3 , 5');
    expect(vale('5 0 0 000 % menu:× 3 , 5')).toBe('17500');
    expect(l.cuenta).toBe('3,5 % de 500.000');
    expect(l.notas).toEqual(['Sumado, $517.500', 'Restado, $482.500']);
  });
  it('pregunta el porcentaje antes de escribirlo', () => {
    expect(lee('8 0 % menu:×').pide).toBe('¿Qué porcentaje?');
    expect(lee('8 0 % menu:+').pide).toBe('¿Cuánto por ciento sumas?');
    expect(lee('8 0 % menu:−').pide).toBe('¿Cuánto por ciento quitas?');
  });
  it('qué porcentaje es: compara el valor de antes con el de ahora', () => {
    const antes = '1 0 0 000 % menu:cual';
    expect(lee(antes).pide).toBe('¿Y en cuánto quedó?');
    expect(vale(antes)).toBe('100000');
    expect(lee(`${antes} 1 2 5 000`)).toMatchObject({ cuenta: 'De 100.000 a 125.000', dato: '25 % más' });
    expect(vale(`${antes} 1 2 5 000`)).toBe('25000');
    expect(lee(`${antes} 7 5 000`).dato).toBe('25 % menos');
    expect(lee(`${antes} 1 0 0 000`).dato).toBe('Quedó igual');
    expect(vale(`${antes} borrar`)).toBe('100000');
  });
});

describe('calculadora: borrar', () => {
  it('va de atrás hacia adelante, también los signos', () => {
    expect(vale('1 2 + 3 borrar borrar borrar')).toBe('1');
    expect(vale('8 0 000 − 1 0 % borrar')).toBe('79200');
    expect(vale('borrar')).toBe('');
  });
});

describe('calculadora: tocar sin mirar', () => {
  it('con miles de teclas al azar nunca deja un valor imposible', () => {
    const teclas = [...'0123456789', '000', ',', 'borrar', '%', '÷', '×', '−', '+', 'menu:×', 'menu:cual', 'menu:+', 'menu:−', 'menu:x'];
    let azar = 7;
    const saca = () => { azar = (azar * 48271) % 2147483647; return teclas[azar % teclas.length]; };
    for (let i = 0; i < 400; i += 1) {
      let c = nuevaCuenta(i % 3 ? '' : '45000');
      const van = [];
      for (let j = 0; j < 40; j += 1) {
        const k = saca();
        van.push(k);
        c = k.startsWith('menu:') ? (c.menu ? escogerPorcentaje(c, k.slice(5)) : c) : teclear(c, k);
        const v = valorDe(c);
        expect(v, van.join(' ')).toMatch(/^(|\d{1,12}(,\d{0,2})?)$/);
        const l = leerCuenta(c);
        expect(JSON.stringify(l), van.join(' ')).not.toMatch(/NaN|undefined|Infinity|--/);
        if (!problema(c)) expect(Number.isFinite(total(c)), van.join(' ')).toBe(true);
      }
    }
  });
});
