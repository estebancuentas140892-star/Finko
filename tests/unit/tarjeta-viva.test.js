/**
 * tarjeta-viva.test.js - las piezas de la tarjeta viva de Ahorro (AHO.4,
 * ADR 216): la figura llena y rayada, la consecuencia, el camino, los meses
 * del fondo, la barra, la cifra y "Sale de".
 */
import { describe, it, expect } from 'vitest';
import {
  figuraViva, htmlConsecuenciaViva, htmlLineaViva, htmlCaminoViva, htmlBloquesViva,
  htmlBarraViva, htmlFichaViva, htmlCifraViva, saleViva,
} from '../../modules/ui/tarjeta-viva.js';

const div = (html) => { const d = document.createElement('div'); d.innerHTML = html; return d; };

describe('figuraViva()', () => {
  it('lo que tienes lleno y lo que suma rayado, recortados por la silueta', () => {
    const svg = div(figuraViva({ forma: 'avion', antes: 80, suma: 10, clave: 'a-m1', etiqueta: 'Viaje' })).querySelector('svg');
    expect(svg.getAttribute('role')).toBe('img');
    expect(svg.getAttribute('aria-label')).toBe('Viaje');
    expect(svg.querySelector('clipPath').id).toBe('tv-a-m1-c');
    expect(svg.querySelector('pattern').id).toBe('tv-a-m1-p');
    const llena = svg.querySelector('.tviva-fig__llena');
    // 80 % de la silueta (de 2.4 a 21.6): desde y = 6.24.
    expect(llena.getAttribute('y')).toBe('6.24');
    const raya = svg.querySelector('rect[fill="url(#tv-a-m1-p)"]');
    expect(raya.getAttribute('y')).toBe('4.32');
    expect(raya.getAttribute('height')).toBe('1.92');
  });

  it('sin forma, la caja; sin etiqueta, decorativa; sin nada, sin rellenos', () => {
    const svg = div(figuraViva({ clave: 'x' })).querySelector('svg');
    expect(svg.getAttribute('aria-hidden')).toBe('true');
    expect(svg.querySelector('.tviva-fig__llena')).toBeNull();
    expect(svg.querySelector('rect[fill^="url"]')).toBeNull();
  });

  it('lo que suma no pasa del 100 %', () => {
    const svg = div(figuraViva({ forma: 'avion', antes: 90, suma: 50, clave: 'x' })).querySelector('svg');
    expect(svg.querySelector('rect[fill^="url"]').getAttribute('y')).toBe('2.4');
  });
});

describe('las líneas de la tarjeta', () => {
  it('la consecuencia: la pastilla con su tono y la frase', () => {
    const d = div(htmlConsecuenciaViva({ pill: '80 % → 84 %', texto: 'Después te faltan $400.000' }));
    expect(d.querySelector('.tviva__pill--avance').textContent).toBe('80 % → 84 %');
    expect(d.querySelector('.tviva__consec-t').textContent).toBe('Después te faltan $400.000');
    expect(div(htmlConsecuenciaViva({ pill: '100 %', texto: 'x', tono: 'logro' })).querySelector('.tviva__pill--logro')).not.toBeNull();
  });

  it('una línea con su ícono y lo primero en negrita', () => {
    const d = div(htmlLineaViva({ negrita: 'Sin fecha: ', texto: 'la meta queda abierta.', icono: 'i-info' }));
    expect(d.textContent).toBe('Sin fecha: la meta queda abierta.');
    expect(d.querySelector('b').textContent).toBe('Sin fecha: ');
    expect(d.querySelector('use').getAttribute('href')).toBe('#i-info');
  });

  it('el camino: un punto por aporte (hasta 14) y el plan', () => {
    const d = div(htmlCaminoViva({ n: 5, hasta: '15 de febrero', plan: '5 aportes de $100.000', resto: ' · uno por quincena' }));
    expect(d.querySelectorAll('.tviva-camino__p')).toHaveLength(5);
    expect(d.querySelector('[role="img"]').getAttribute('aria-label')).toBe('5 aportes desde hoy hasta el 15 de febrero');
    expect(d.querySelector('.tviva-camino__plan').textContent).toBe('5 aportes de $100.000 · uno por quincena');
    expect(div(htmlCaminoViva({ n: 30, hasta: 'x', plan: 'y' })).querySelectorAll('.tviva-camino__p')).toHaveLength(14);
    expect(div(htmlCaminoViva({ n: 1, hasta: 'x', plan: 'y' })).querySelector('[role="img"]').getAttribute('aria-label')).toBe('1 aporte desde hoy hasta el x');
  });

  it('los meses del fondo: lleno lo que cubres y rayado lo que suma', () => {
    const d = div(htmlBloquesViva({ meses: 3, antes: 1.3, despues: 1.5, etiqueta: 'De 1,3 a 1,5 meses' }));
    const b = d.querySelectorAll('.tviva-bloques__b');
    expect(b).toHaveLength(3);
    expect(b[0].querySelector('.tviva-bloques__a').getAttribute('style')).toBe('width:100%');
    expect(b[1].querySelector('.tviva-bloques__a').getAttribute('style')).toBe('width:30%');
    expect(b[1].querySelector('.tviva-bloques__s').getAttribute('style')).toBe('left:30%;width:20%');
    expect(b[2].querySelector('.tviva-bloques__s').getAttribute('style')).toBe('left:0%;width:0%');
    expect(d.querySelector('.tviva-bloques__ley').textContent).toBe('1 mes3 meses');
  });

  it('la barra, con la rayita de hoy y su leyenda; la salida va punteada', () => {
    const d = div(htmlBarraViva({ antes: 40, suma: 20, hoy: 55, izq: 'Llevas $200.000', der: 'de $500.000', etiqueta: 'x' }));
    expect(d.querySelector('.tviva-barra__hoy').getAttribute('style')).toBe('left:55%');
    expect(d.querySelector('.tviva-barra__s').getAttribute('style')).toBe('left:40%;width:20%');
    expect(d.querySelector('.tviva-barra__ley').textContent).toBe('Llevas $200.000de $500.000');
    expect(div(htmlBarraViva({ antes: 0, salida: true, etiqueta: 'x' })).querySelector('.tviva-barra--salida')).not.toBeNull();
  });

  it('un dato que se toca abre su pregunta', () => {
    const b = div(htmlFichaViva({ texto: '$2.500.000', pregunta: 'objetivo' })).querySelector('button');
    expect(b.dataset.preguntasIr).toBe('objetivo');
    expect(b.getAttribute('aria-label')).toBe('$2.500.000. Cambiar');
  });
});

describe('htmlCifraViva()', () => {
  it('la cifra con su largo y su lectura; sin cifra, "$0" y lo que se puede hacer', () => {
    const d = div(htmlCifraViva(1_000_000_000, { caret: 'monto' }));
    expect(d.querySelector('.tviva__big').textContent).toBe('$1.000.000.000');
    expect(d.querySelector('.tviva__big').getAttribute('style')).toBe('--tv-largo:14');
    expect(d.querySelector('.tviva__big').dataset.papelCaretDe).toBe('monto');
    expect(d.querySelector('.tviva__sub').textContent).toBe('mil millones de pesos');
    const cero = div(htmlCifraViva(0, { caret: 'monto', vacio: '¿Cuánto?' }));
    expect(cero.querySelector('.tviva__big--cero').textContent).toBe('$0');
    expect(cero.querySelector('.tviva__sub').textContent).toBe('¿Cuánto?');
  });

  it('la salida lleva su signo', () => {
    expect(div(htmlCifraViva(520_000, { caret: 'x', signo: '−' })).querySelector('.tviva__big').textContent).toBe('−$520.000');
  });
});

describe('saleViva()', () => {
  const cuenta = { nombre: 'Nequi', banco: 'Nequi', saldo: 342_500 };

  it('alcanza: lo que le queda y la nota', () => {
    const s = saleViva({ cuenta, monto: 100_000, nota: 'es donde la guardas' });
    expect(s.alcanza).toBe(true);
    expect(s.sub).toBe('Te quedan $242.500 · es donde la guardas');
    const b = div(s.html).querySelector('button');
    expect(b.dataset.preguntasIr).toBe('cuenta');
    expect(b.querySelector('.tviva-sale__t').textContent).toBe('Sale de Nequi');
    expect(b.classList.contains('tviva-sale--aviso')).toBe(false);
  });

  it('no alcanza: en ámbar, lo que tiene y lo que falta', () => {
    const s = saleViva({ cuenta, monto: 400_000 });
    expect(s.alcanza).toBe(false);
    expect(s.sub).toBe('Tiene $342.500, faltan $57.500');
    expect(div(s.html).querySelector('.tviva-sale--aviso')).not.toBeNull();
  });

  it('con el ojo cerrado, el saldo que ya existe va con la máscara', () => {
    expect(saleViva({ cuenta, monto: 100_000, oculto: true, mascara: '••••' }).sub).toBe('Te quedan ••••');
  });
});
