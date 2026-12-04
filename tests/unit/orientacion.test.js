import { describe, it, expect, beforeEach } from 'vitest';
import {
  LUGARES, HOJAS_PARA_QUE, lugarDeHash, tituloParaQue, htmlHojaParaQue, htmlPuente,
  htmlVerParaQue, htmlBotonAyuda, lugaresVistos, esPrimeraVisita, alCambiarDeLugar, _reiniciarPrimeraVisita,
} from '../../modules/ui/orientacion.js';
import { PROPOSITOS_SECCION } from '../../modules/ui/proposito.js';

const _dom = (html) => {
  const div = document.createElement('div');
  div.innerHTML = html;
  return div;
};

describe('LUGARES y HOJAS_PARA_QUE (ORI.1a, ADR 215)', () => {
  it('cada hoja es de un lugar conocido y sus filas y chips llevan a lugares conocidos', () => {
    for (const [lugar, h] of Object.entries(HOJAS_PARA_QUE)) {
      expect(LUGARES[lugar], lugar).toBeDefined();
      for (const [l] of h.grupo?.filas ?? []) expect(LUGARES[l], `${lugar} > ${l}`).toBeDefined();
      for (const [l] of h.tambien ?? []) expect(LUGARES[l], `${lugar} > ${l}`).toBeDefined();
      expect(h.texto.length).toBeGreaterThan(40);
      expect(h.boton).toMatch(/^El botón \+ de abajo /);
    }
  });

  it('las rutas se escriben como en la barra: sección › apartado', () => {
    for (const l of Object.values(LUGARES)) expect(l.ruta).toMatch(/^(Gastos|Ahorro|Más) › /);
  });

  it('el texto del ADR 016 no se pierde: pasa entero a la hoja de su lugar', () => {
    const pares = { gast: 'gast', presupuesto: 'presupuesto', fondo: 'ahorro', apartados: 'apartados',
      metas: 'metas', inversion: 'inversion', tesoreria: 'tesoreria', personales: 'personales',
      agenda: 'agenda', analisis: 'analisis' };
    for (const [lugar, seccion] of Object.entries(pares)) {
      expect(HOJAS_PARA_QUE[lugar].texto).toBe(PROPOSITOS_SECCION[seccion].texto);
    }
  });

  it('ningún texto usa guion largo ni "Por pagar" (un nombre por lugar, el de la barra)', () => {
    const todo = JSON.stringify(HOJAS_PARA_QUE) + JSON.stringify(LUGARES);
    expect(todo).not.toMatch(/[\u2013\u2014]/);
    expect(todo).not.toContain('Por pagar');
  });
});

describe('lugarDeHash y tituloParaQue', () => {
  it('acepta el hash con o sin # y descarta lo que no tiene hoja', () => {
    expect(lugarDeHash('#fijos')).toBe('fijos');
    expect(lugarDeHash('apartados')).toBe('apartados');
    expect(lugarDeHash('#movimientos?cat=Mercado')).toBe('movimientos');
    expect(lugarDeHash('#dash')).toBe('');
    expect(lugarDeHash('')).toBe('');
    expect(lugarDeHash(undefined)).toBe('');
  });

  it('el título nombra el lugar como la barra; el Fondo va entero', () => {
    expect(tituloParaQue('gast')).toBe('¿Para qué sirve Día a día?');
    expect(tituloParaQue('presupuesto')).toBe('¿Para qué sirve Límites?');
    expect(tituloParaQue('fondo')).toBe('¿Para qué sirve el Fondo de emergencia?');
  });
});

describe('htmlHojaParaQue', () => {
  it('sin hoja para el lugar, nada', () => {
    expect(htmlHojaParaQue('dash')).toBe('');
  });

  it('Día a día: el texto, "Lo verás también en", "No va aquí" y la línea del botón', () => {
    const d = _dom(htmlHojaParaQue('gast'));
    expect(d.querySelector('#para-que-titulo').textContent).toBe('¿Para qué sirve Día a día?');
    expect(d.querySelector('.para-que__texto').textContent).toContain('Gastos te muestra en qué gastas');
    expect([...d.querySelectorAll('.para-que__k')].map(k => k.textContent)).toEqual(['Lo verás también en', 'No va aquí']);
    expect([...d.querySelectorAll('.para-que__chip')].map(c => c.getAttribute('href')))
      .toEqual(['#movimientos', '#presupuesto', '#analisis', '#tesoreria']);
    const rutas = [...d.querySelectorAll('.para-que__fila .para-que__t')].map(t => t.textContent);
    expect(rutas).toEqual(['Gastos › Fijos', 'Gastos › Deudas', 'Más › Me deben']);
    expect(d.querySelector('.para-que__boton').textContent).toBe('El botón + de abajo registra un gasto aquí.');
    expect(d.querySelector('.para-que__tino [data-pose], [data-pose]').dataset.pose).toBe('explica');
  });

  it('Ahorro: la misma lista de cuatro lugares, la propia sin enlace y "estás aquí"', () => {
    const d = _dom(htmlHojaParaQue('metas'));
    const filas = [...d.querySelectorAll('.para-que__fila')];
    expect(filas).toHaveLength(4);
    const aqui = d.querySelector('.para-que__fila--aqui');
    expect(aqui.tagName).toBe('DIV');
    expect(aqui.textContent).toContain('Metas · estás aquí');
    expect(d.querySelectorAll('a.para-que__fila')).toHaveLength(3);
    // La diferencia que más confunde: el Fondo no descuenta saldo.
    expect(d.textContent).toContain('Aportar no descuenta saldo');
  });

  it('las filas y los chips cierran la hoja al ir (para-que-ir)', () => {
    const d = _dom(htmlHojaParaQue('deudas'));
    for (const a of d.querySelectorAll('a')) expect(a.dataset.action).toBe('para-que-ir');
  });

  it('el texto del lugar se escapa', () => {
    expect(htmlHojaParaQue('fijos')).not.toContain('<script');
  });
});

describe('htmlPuente, htmlVerParaQue y htmlBotonAyuda', () => {
  it('por defecto navega y dice "Eso va en" con la ruta; la teja es la del destino', () => {
    const a = _dom(htmlPuente({ lugar: 'personales', pregunta: '¿Alguien te debe a ti?' })).firstElementChild;
    expect(a.tagName).toBe('A');
    expect(a.getAttribute('href')).toBe('#personales');
    expect(a.textContent.replace(/\s+/g, ' ').trim()).toBe('¿Alguien te debe a ti? Eso va en Más › Me deben');
    expect(a.querySelector('.puente__teja').dataset.dom).toBe('personales');
  });

  it('con acción es un botón que llega con el formulario abierto y sus datos', () => {
    const b = _dom(htmlPuente({
      lugar: 'deudas', pregunta: '¿Es la cuota de un crédito?', destino: 'Anótala como deuda',
      accion: 'puente-fijo-a-deuda', datos: { monto: '85000' },
    })).firstElementChild;
    expect(b.tagName).toBe('BUTTON');
    expect(b.dataset.action).toBe('puente-fijo-a-deuda');
    expect(b.dataset.monto).toBe('85000');
    expect(b.querySelector('strong').textContent).toBe('Anótala como deuda');
  });

  it('"Ver para qué sirve" abre la hoja de su lugar; el (?) la del lugar a la vista', () => {
    const v = _dom(htmlVerParaQue('apartados')).firstElementChild;
    expect(v.dataset.action).toBe('para-que-sirve');
    expect(v.dataset.lugar).toBe('apartados');
    const b = _dom(htmlBotonAyuda('x')).firstElementChild;
    expect(b.dataset.action).toBe('para-que-sirve');
    expect(b.dataset.lugar).toBeUndefined();
    expect(b.getAttribute('aria-label')).toBe('Para qué sirve esta pantalla');
  });
});

describe('primera visita (D4)', () => {
  beforeEach(() => {
    _reiniciarPrimeraVisita();
    location.hash = '';
  });

  it('lugaresVistos lee defensivo: sin campo, o con basura, es una lista limpia', () => {
    expect(lugaresVistos({ config: {} })).toEqual([]);
    expect(lugaresVistos({})).toEqual([]);
    expect(lugaresVistos({ config: { seccionesVistas: 'fijos' } })).toEqual([]);
    expect(lugaresVistos({ config: { seccionesVistas: ['fijos', 3, null] } })).toEqual(['fijos']);
  });

  it('la primera vez a la vista lo anota, y sigue siendo primera mientras no se vaya', () => {
    const st = { config: {} };
    location.hash = '#apartados';
    expect(esPrimeraVisita('apartados', st)).toBe(true);
    expect(st.config.seccionesVistas).toEqual(['apartados']);
    expect(esPrimeraVisita('apartados', st)).toBe(true);
    location.hash = '#metas';
    alCambiarDeLugar();
    expect(esPrimeraVisita('apartados', st)).toBe(false);
    location.hash = '#apartados';
    alCambiarDeLugar();
    expect(esPrimeraVisita('apartados', st)).toBe(false);
  });

  it('un lugar que no está a la vista no se anota', () => {
    const st = { config: {} };
    location.hash = '#metas';
    expect(esPrimeraVisita('apartados', st)).toBe(true);
    expect(st.config.seccionesVistas).toBeUndefined();
  });
});
