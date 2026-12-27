import { describe, it, expect, beforeEach } from 'vitest';
import {
  LUGARES, HOJAS_PARA_QUE, lugarDeHash, tituloParaQue, htmlHojaParaQue, htmlPuente,
  ponerComoFunciona, lugaresVistos, esPrimeraVisita, alCambiarDeLugar, _reiniciarPrimeraVisita,
  htmlVacioCorto,
} from '../../modules/ui/orientacion.js';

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
      expect(h.texto.length).toBeGreaterThan(40);
      expect(h.boton).toMatch(/^El botón \+ de abajo /);
    }
  });

  it('las rutas se escriben como en la barra: sección › apartado', () => {
    for (const l of Object.values(LUGARES)) expect(l.ruta).toMatch(/^(Gastos|Ahorro|Más) › /);
  });

  it('la hoja es corta (ADR 260): texto de a lo sumo 140 letras, dos "Bueno saber" y sin chips', () => {
    for (const [lugar, h] of Object.entries(HOJAS_PARA_QUE)) {
      expect(h.texto.length, lugar).toBeLessThanOrEqual(140);
      expect(h.bueno?.length ?? 0, lugar).toBeLessThanOrEqual(2);
      expect(h.tambien, lugar).toBeUndefined();
      for (const fila of h.grupo?.filas ?? []) expect(fila, lugar).toHaveLength(2);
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

  it('el título nombra el lugar como la barra; el Fondo, con su artículo', () => {
    expect(tituloParaQue('gast')).toBe('¿Cómo funciona Día a día?');
    expect(tituloParaQue('presupuesto')).toBe('¿Cómo funciona Límites?');
    expect(tituloParaQue('fondo')).toBe('¿Cómo funciona el Fondo?');
  });
});

describe('htmlHojaParaQue', () => {
  it('sin hoja para el lugar, nada', () => {
    expect(htmlHojaParaQue('dash')).toBe('');
  });

  it('Día a día: el texto, "No va aquí" y la línea del botón', () => {
    const d = _dom(htmlHojaParaQue('gast'));
    expect(d.querySelector('#para-que-titulo').textContent).toBe('¿Cómo funciona Día a día?');
    expect(d.querySelector('.para-que__texto').textContent).toContain('lo que gastas cada día');
    expect(d.textContent).toContain('Si es más grande, te llevó más dinero.');
    expect([...d.querySelectorAll('.para-que__k')].map(k => k.textContent)).toEqual(['Bueno saber', 'No va aquí']);
    const rutas = [...d.querySelectorAll('.para-que__fila .para-que__t')].map(t => t.textContent);
    expect(rutas).toEqual(['Gastos › Fijos', 'Gastos › Deudas', 'Más › Me deben']);
    expect(d.querySelector('.para-que__boton').textContent).toBe('El botón + de abajo registra un gasto aquí.');
    // ADR 332: Tino se asoma por encima de la hoja, fuera del cuerpo que se desplaza.
    expect(d.querySelector('[data-pose]')).toBeNull();
  });

  it('Ahorro: la misma lista de cuatro lugares, la propia sin enlace y "estás aquí"', () => {
    const d = _dom(htmlHojaParaQue('metas'));
    const filas = [...d.querySelectorAll('.para-que__fila')];
    expect(filas).toHaveLength(4);
    const aqui = d.querySelector('.para-que__fila--aqui');
    expect(aqui.tagName).toBe('DIV');
    expect(aqui.textContent).toContain('Metas · estás aquí');
    expect(d.querySelectorAll('a.para-que__fila')).toHaveLength(3);
    expect(d.querySelector('.para-que__fila[href="#fondo"]').textContent).toContain('Para lo que no esperas');
    // La diferencia que más confunde, en la hoja del Fondo: no descuenta saldo.
    expect(htmlHojaParaQue('fondo')).toContain('aportar no descuenta saldo');
  });

  it('las filas cierran la hoja al ir (para-que-ir)', () => {
    const d = _dom(htmlHojaParaQue('deudas'));
    for (const a of d.querySelectorAll('a')) expect(a.dataset.action).toBe('para-que-ir');
  });

  it('el texto del lugar se escapa', () => {
    expect(htmlHojaParaQue('fijos')).not.toContain('<script');
  });
});

describe('htmlPuente y ponerComoFunciona', () => {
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

  it('"¿Cómo funciona?" va una sola vez al final de la sección y dice la pestaña a la vista (ADR 335)', () => {
    document.body.innerHTML = '<section id="sec-compromisos"><div>lista</div></section>';
    const seccion = document.getElementById('sec-compromisos');
    try {
      for (const [hash, texto] of [['#fijos', '¿Cómo funciona Fijos?'], ['#deudas', '¿Cómo funciona Deudas?']]) {
        location.hash = hash;
        ponerComoFunciona();
        expect(seccion.querySelectorAll('.como-funciona')).toHaveLength(1);
        const b = seccion.lastElementChild;
        expect(b.textContent).toBe(texto);
        expect(b.dataset.action).toBe('para-que-sirve');
        expect(b.dataset.lugar).toBe(hash.slice(1));
      }
    } finally { location.hash = ''; document.body.innerHTML = ''; }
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

describe('htmlVacioCorto (ORI.1b, D1 y D4)', () => {
  const BASE = {
    lugar: 'apartados', pose: 'frasco', titulo: 'Separa hoy lo que pagarás después',
    linea: 'Como el SOAT o la matrícula.', primaria: { texto: 'Crear mi primera reserva', accion: 'nuevo-apartado' },
  };

  beforeEach(() => {
    _reiniciarPrimeraVisita();
    location.hash = '#apartados';
  });

  it('la primera vez: Tino detrás de la tarjeta (ADR 328), el título, la línea y la acción; queda anotada', () => {
    const st = { config: {} };
    const v = _dom(htmlVacioCorto({ ...BASE, state: st })).firstElementChild;
    expect(v.dataset.visita).toBe('primera');
    expect(v.dataset.dom).toBe('ahorro');
    expect(v.getAttribute('aria-labelledby')).toBe(v.querySelector('h2').id);
    expect(v.querySelector('.vacio-corto__titulo').textContent).toBe(BASE.titulo);
    expect(v.querySelector('.vacio-corto__linea').textContent).toBe(BASE.linea);
    expect(v.querySelector('.vacio-corto__primaria').dataset.action).toBe('nuevo-apartado');
    expect(v.querySelector('.vacio-corto__primaria').textContent).toBe('Crear mi primera reserva');
    expect(v.querySelector('.tino-detras').nextElementSibling.className).toBe('vacio-corto__tarjeta');
    // ORI.2: la pose del lugar, el dibujo de Esteban.
    expect(v.querySelector('.tino-sol').dataset.pose).toBe('frasco');
    expect(st.config.seccionesVistas).toEqual(['apartados']);
  });

  it('al volver: el mismo título, sin la línea, Tino igual', () => {
    const v = _dom(htmlVacioCorto({ ...BASE, state: { config: { seccionesVistas: ['apartados'] } } })).firstElementChild;
    expect(v.dataset.visita).toBe('vuelta');
    expect(v.querySelector('.vacio-corto__titulo').textContent).toBe(BASE.titulo);
    expect(v.querySelector('.vacio-corto__linea')).toBeNull();
    expect(v.querySelector('.tino-detras').nextElementSibling.className).toBe('vacio-corto__tarjeta');
    const suelto = _dom(htmlVacioCorto({ ...BASE, suelto: true, state: { config: {} } })).firstElementChild;
    expect(suelto.querySelector('.tino-detras')).toBeNull();
    expect(suelto.querySelector('.vacio-corto__cab .tino-sol')).not.toBeNull();
  });

  it('la línea fija se queda al volver; un href navega; el secundario viste su lugar; los puentes van al pie', () => {
    const v = _dom(htmlVacioCorto({
      ...BASE, lugar: 'inversion', lineaFija: true,
      primaria: { texto: 'Ir a mi fondo', href: '#fondo', icono: 'ahorro' },
      secundaria: { texto: 'Registrar una inversión', accion: 'inversion-nueva', dom: 'inversion' },
      puentes: [htmlPuente({ lugar: 'fondo', pregunta: '¿Y el fondo?' })],
      state: { config: { seccionesVistas: ['inversion'] } },
    })).firstElementChild;
    expect(v.querySelector('.vacio-corto__linea')).not.toBeNull();
    expect(v.querySelector('a.vacio-corto__primaria').getAttribute('href')).toBe('#fondo');
    const sec = v.querySelector('.vacio-corto__secundaria');
    expect(sec.dataset.action).toBe('inversion-nueva');
    expect(sec.dataset.dom).toBe('inversion');
    expect(v.lastElementChild.classList.contains('puente')).toBe(true);
  });

  it('sin primaria no hay botón y la acción va en el pie; suelto quita la tarjeta (ORI.1c)', () => {
    const v = _dom(htmlVacioCorto({
      ...BASE, primaria: null, suelto: true, pie: '<ul class="tejas"></ul>', state: { config: {} },
    })).firstElementChild;
    expect(v.classList.contains('vacio-corto--suelto')).toBe(true);
    expect(v.querySelector('.vacio-corto__acciones')).toBeNull();
    expect(v.querySelector('.vacio-corto__tarjeta + .tejas')).not.toBeNull();
  });

  it('el texto se escapa', () => {
    const html = htmlVacioCorto({ ...BASE, titulo: '<b>x</b>', state: { config: {} } });
    expect(html).not.toContain('<b>x</b>');
  });
});
