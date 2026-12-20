/**
 * niveles.test.js - niveles de experiencia (NIV.1, ADR 230).
 *
 * D1 a D3: tres niveles, una sola tabla de qué ve cada uno y nada se borra
 * al cambiar. D4: se elige al empezar. D5: quien ya usaba Finko sigue en
 * Intermedio. D6: `nivel:cambio`. D7: Análisis en Principiante, "tu mes en
 * tres respuestas", con la salida al análisis completo.
 */

import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { S, EventBus, createInitialState } from '../../modules/core/state.js';
import {
  NIVELES, NIVEL_POR_DEFECTO, NIVEL_AL_EMPEZAR,
  esNivel, nivelActual, datosNivel, ve, elegirNivel,
} from '../../modules/infra/nivel.js';
import { tuMesEnTresRespuestas } from '../../modules/dominio/analisis/logic.js';
import {
  htmlTuMesEsencial, fraseBalanceEsencial, htmlVolverAEsencial,
  verAnalisisCompleto, analisisCompletoAbierto, CATEGORIAS_ESENCIAL,
} from '../../modules/dominio/analisis/esencial.js';
import { renderAnalisis } from '../../modules/dominio/analisis/view.js';
import { htmlPasoNivel } from '../../modules/ui/onboarding.js';
import { renderPanelConfig, alternarFila } from '../../modules/dominio/config/view.js';
import { f } from '../../modules/infra/utils.js';

const HOY = '2026-12-17';
const g = (id, fecha, monto, categoria = 'Mercado', extra = {}) => ({ id, fecha, monto, categoria, ...extra });
const ing = (id, fecha, monto) => ({ id, fecha, monto, descripcion: 'Pago', categoria: 'Salario' });

/** Hoy en la zona del equipo, como `hoy()` de utils. */
const hoyLocal = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

describe('infra/nivel.js: el dato y la tabla (ADR 230 D1 a D3, D5)', () => {
  beforeEach(() => {
    S.config = {};
  });

  it('tres niveles, de menos a más, con nombre y frase', () => {
    expect(NIVELES.map(n => n.id)).toEqual(['principiante', 'intermedio', 'avanzado']);
    expect(NIVELES.map(n => n.nombre)).toEqual(['Principiante', 'Intermedio', 'Avanzado']);
    expect(NIVELES.every(n => n.frase && n.queCambia && n.icono.startsWith('i-'))).toBe(true);
    expect(NIVEL_POR_DEFECTO).toBe('intermedio');
    expect(NIVEL_AL_EMPEZAR).toBe('principiante');
  });

  it('quien no eligió ve Intermedio; un valor raro también (D5)', () => {
    expect(nivelActual()).toBe('intermedio');
    expect(nivelActual(undefined)).toBe('intermedio');
    expect(nivelActual(null)).toBe('intermedio');
    expect(nivelActual({ nivel: 'experto' })).toBe('intermedio');
    expect(nivelActual({ nivel: 3 })).toBe('intermedio');
    expect(nivelActual({ nivel: 'avanzado' })).toBe('avanzado');
    expect(esNivel('principiante')).toBe(true);
    expect(esNivel('')).toBe(false);
  });

  it('el estado inicial trae Intermedio, sin bump de schema', () => {
    expect(createInitialState().config.nivel).toBe('intermedio');
  });

  it('datosNivel cae en Intermedio con un id que no existe', () => {
    expect(datosNivel('principiante').nombre).toBe('Principiante');
    expect(datosNivel('otro').id).toBe('intermedio');
    S.config.nivel = 'avanzado';
    expect(datosNivel().nombre).toBe('Avanzado');
  });

  it('una sola tabla dice qué ve cada nivel; lo que no está, lo ven todos (D3)', () => {
    expect(ve('analisis-esencial', 'principiante')).toBe(true);
    expect(ve('analisis-esencial', 'intermedio')).toBe(false);
    expect(ve('analisis-esencial', 'avanzado')).toBe(false);
    expect(ve('analisis-completo', 'principiante')).toBe(false);
    expect(ve('analisis-completo', 'avanzado')).toBe(true);
    expect(ve('pieza-que-no-existe', 'principiante')).toBe(true);
    // Un nivel raro se lee como Intermedio.
    expect(ve('analisis-esencial', 'experto')).toBe(false);
    // Sin nivel explícito, el de la persona.
    S.config.nivel = 'principiante';
    expect(ve('analisis-esencial')).toBe(true);
  });
});

describe('elegirNivel: guarda y avisa, sin tocar los datos (D2, D6)', () => {
  let avisos;
  const oir = (e) => avisos.push(e);

  beforeEach(() => {
    Object.assign(S, createInitialState());
    S.gastos = [g('a', HOY, 50_000)];
    avisos = [];
    EventBus.on('nivel:cambio', oir);
  });
  afterEach(() => {
    EventBus.off('nivel:cambio', oir);
  });

  it('cambiar guarda el nivel y emite nivel:cambio', () => {
    expect(elegirNivel('principiante')).toBe(true);
    expect(S.config.nivel).toBe('principiante');
    expect(avisos).toEqual([{ nivel: 'principiante' }]);
  });

  it('elegir el mismo no guarda ni avisa', () => {
    expect(elegirNivel('intermedio')).toBe(false);
    expect(avisos).toEqual([]);
  });

  it('un valor que no es nivel no se guarda', () => {
    expect(elegirNivel('experto')).toBe(false);
    expect(elegirNivel('')).toBe(false);
    expect(S.config.nivel).toBe('intermedio');
    expect(avisos).toEqual([]);
  });

  it('los movimientos siguen iguales en los tres niveles', () => {
    const antes = JSON.stringify(S.gastos);
    elegirNivel('principiante');
    elegirNivel('avanzado');
    elegirNivel('intermedio');
    expect(JSON.stringify(S.gastos)).toBe(antes);
  });
});

describe('tuMesEnTresRespuestas (D7)', () => {
  const gastos = [
    g('n1', '2026-12-02', 300_000, 'Mercado'),
    g('n2', '2026-12-10', 120_000, 'Restaurantes'),
    g('n3', '2026-12-15', 80_000, 'Mercado'),
    g('viejo', '2026-11-28', 999_000, 'Mercado'),
    g('futuro', '2026-12-20', 50_000, 'Mercado'),
  ];
  const ingresos = [
    ing('i1', '2026-12-01', 2_000_000),
    ing('i2', '2026-12-15', 300_000),
    ing('viejo', '2026-11-30', 2_000_000),
    ing('futuro', '2026-12-30', 2_000_000),
    ing('cero', '2026-12-05', 0),
  ];

  it('del 1 del mes a hoy: lo que entró, lo que salió y en qué', () => {
    const d = tuMesEnTresRespuestas(gastos, ingresos, HOY);
    expect(d.desde).toBe('2026-12-01');
    expect(d.hasta).toBe(HOY);
    expect(d.entro).toBe(2_300_000);
    expect(d.cuantosIngresos).toBe(2);
    expect(d.gastaste).toBe(500_000);
    expect(d.cuantosGastos).toBe(3);
    expect(d.categorias.map(c => [c.categoria, c.total])).toEqual([['Mercado', 380_000], ['Restaurantes', 120_000]]);
    expect(d.quedan).toBe(1_800_000);
  });

  it('sin ingresos anotados, lo que entró es cero', () => {
    const d = tuMesEnTresRespuestas(gastos, undefined, HOY);
    expect(d.entro).toBe(0);
    expect(d.cuantosIngresos).toBe(0);
    expect(d.quedan).toBe(-500_000);
  });
});

describe('fraseBalanceEsencial (D7)', () => {
  const m = (n) => `$${n}`;
  it('solo con ingresos; tres casos', () => {
    expect(fraseBalanceEsencial({ entro: 0, quedan: -10 }, m)).toBe('');
    expect(fraseBalanceEsencial({ entro: 100, quedan: 40 }, m)).toContain('Te quedan <strong>$40</strong>');
    expect(fraseBalanceEsencial({ entro: 100, quedan: 0 }, m)).toBe('Gastaste justo lo que te entró este mes.');
    expect(fraseBalanceEsencial({ entro: 100, quedan: -25 }, m)).toContain('Gastaste <strong>$25</strong> más');
  });
});

describe('htmlTuMesEsencial: tu mes en tres respuestas (D7)', () => {
  const datos = (gastos, ingresos = []) => tuMesEnTresRespuestas(gastos, ingresos, HOY);

  it('tres preguntas en orden, en pesos y sin porcentajes', () => {
    document.body.innerHTML = htmlTuMesEsencial({
      datos: datos([g('a', '2026-12-03', 200_000, 'Mercado'), g('b', '2026-12-04', 50_000, 'Café')], [ing('i', '2026-12-01', 1_000_000)]),
      hoyISO: HOY,
    });
    expect([...document.querySelectorAll('.ana-esencial__pregunta')].map(h => h.textContent))
      .toEqual(['¿Cuánto te entró?', '¿Cuánto gastaste?', '¿En qué se fue?']);
    expect([...document.querySelectorAll('.ana-esencial__cifra')].map(p => p.textContent)).toEqual([f(1_000_000), f(250_000)]);
    expect(document.querySelector('.ana-esencial__intro').textContent).toBe('Del 1 de diciembre a hoy, en tres respuestas.');
    expect(document.querySelector('.ana-esencial__balance').textContent).toContain(`Te quedan ${f(750_000)}`);
    expect(document.querySelectorAll('.ana-esencial__cat')).toHaveLength(2);
    expect(document.body.textContent).not.toMatch(/%/);
    // Tino acompaña y nada se bloquea: la salida al análisis completo.
    expect(document.querySelector('.ana-esencial__tino')).not.toBeNull();
    expect(document.querySelector('[data-action="analisis-ver-completo"]').textContent).toContain('Ver el análisis completo');
  });

  it(`muestra ${CATEGORIAS_ESENCIAL} categorías y dice cuántas más hay`, () => {
    const cats = ['Mercado', 'Café', 'Salud', 'Ropa', 'Hogar', 'Educación', 'Mascotas'];
    const gastos = cats.map((c, i) => g(`g${i}`, '2026-12-05', 100_000 - i * 1_000, c));
    document.body.innerHTML = htmlTuMesEsencial({ datos: datos(gastos), hoyISO: HOY });
    expect(document.querySelectorAll('.ana-esencial__cat')).toHaveLength(CATEGORIAS_ESENCIAL);
    expect(document.body.textContent).toContain('Y 2 categorías más en el análisis completo.');
  });

  it('sin ingresos invita a anotar uno y no inventa lo que queda', () => {
    document.body.innerHTML = htmlTuMesEsencial({ datos: datos([g('a', '2026-12-03', 200_000)]), hoyISO: HOY });
    expect(document.body.textContent).toContain('Aún no anotas lo que te entró este mes.');
    expect(document.querySelector('.ana-esencial__respuesta [data-action="nuevo-ingreso-puntual"]')).not.toBeNull();
    expect(document.querySelector('.ana-esencial__balance')).toBeNull();
  });

  it('con los montos ocultos, ninguna cifra se ve', () => {
    document.body.innerHTML = htmlTuMesEsencial({
      datos: datos([g('a', '2026-12-03', 200_000)], [ing('i', '2026-12-01', 1_000_000)]),
      hoyISO: HOY, oculto: true,
    });
    expect(document.body.textContent).not.toContain(f(200_000));
    expect(document.body.textContent).not.toContain(f(1_000_000));
    expect(document.body.textContent).not.toContain(f(800_000));
  });

  it('sin nada en el mes, Tino explica y ofrece anotar', () => {
    document.body.innerHTML = htmlTuMesEsencial({ datos: datos([]), hoyISO: HOY });
    expect(document.querySelector('.ana-esencial--vacio')).not.toBeNull();
    expect(document.querySelector('.ana-esencial__titulo').textContent).toBe('Aquí verás cómo va tu mes');
    expect(document.querySelector('[data-action="nuevo-gasto"]').dataset.fecha).toBe(HOY);
    expect(document.querySelector('[data-action="nuevo-ingreso-puntual"]')).not.toBeNull();
  });

  it('la franja de volver dice dónde estás', () => {
    document.body.innerHTML = htmlVolverAEsencial();
    expect(document.body.textContent).toContain('Estás viendo el análisis completo.');
    expect(document.querySelector('[data-action="analisis-ver-esencial"]')).not.toBeNull();
  });
});

describe('renderAnalisis según el nivel (D7)', () => {
  const matchMediaReal = window.matchMedia;

  beforeEach(() => {
    window.matchMedia = q => ({ matches: false, media: q, addEventListener() {} });
    document.body.innerHTML = '<div id="panel-analisis"></div>';
    Object.assign(S, createInitialState());
    S.cuentas = [{ id: 'c1', nombre: 'Nequi', saldo: 1_000_000, activa: true }];
    S.gastos = [g('a', hoyLocal(), 120_000, 'Mercado', { cuentaId: 'c1' })];
    verAnalisisCompleto(false);
  });
  afterEach(() => {
    window.matchMedia = matchMediaReal;
    verAnalisisCompleto(false);
  });

  it('Intermedio ve el análisis de siempre, sin franja', () => {
    renderAnalisis();
    expect(document.querySelector('.ana-esencial')).toBeNull();
    expect(document.querySelector('.ana-esencial__volver')).toBeNull();
    expect(document.querySelector('.score-hero')).not.toBeNull();
  });

  it('Principiante ve tu mes en tres respuestas', () => {
    S.config.nivel = 'principiante';
    renderAnalisis();
    expect(document.querySelector('.ana-esencial')).not.toBeNull();
    expect(document.querySelector('.score-hero')).toBeNull();
  });

  it('"Ver el análisis completo" muestra lo de siempre con la franja para volver', () => {
    S.config.nivel = 'principiante';
    verAnalisisCompleto(true);
    expect(analisisCompletoAbierto()).toBe(true);
    renderAnalisis();
    expect(document.querySelector('.ana-esencial')).toBeNull();
    expect(document.querySelector('#panel-analisis > .ana-esencial__volver')).not.toBeNull();
    expect(document.querySelector('.score-hero')).not.toBeNull();
  });

  it('en el teléfono, Principiante ve la misma pantalla', () => {
    window.matchMedia = q => ({ matches: /max-width/.test(q), media: q, addEventListener() {} });
    S.config.nivel = 'principiante';
    renderAnalisis();
    expect(document.querySelector('.ana-esencial')).not.toBeNull();
    expect(document.querySelector('.ana-lentes')).toBeNull();
  });
});

describe('elegir el nivel al empezar (D4)', () => {
  it('tres opciones con las frases del pedido y "Lo elijo después"', () => {
    document.body.innerHTML = htmlPasoNivel();
    expect(document.getElementById('onboarding-nivel-titulo').textContent).toBe('¿Cómo quieres usar Finko?');
    const opciones = [...document.querySelectorAll('[data-action="onboarding-nivel"][data-nivel]')];
    expect(opciones.map(b => b.dataset.nivel)).toEqual(['principiante', 'intermedio', 'avanzado']);
    expect(opciones[0].textContent).toContain('Quiero aprender a organizar mi dinero desde cero.');
    const despues = [...document.querySelectorAll('[data-action="onboarding-nivel"]')].find(b => !b.dataset.nivel);
    expect(despues.textContent.trim()).toBe('Lo elijo después');
    expect(document.body.textContent).toContain('Puedes cambiarlo cuando quieras en Ajustes.');
    expect(document.querySelector('.onboarding__tino')).not.toBeNull();
  });
});

describe('"Cómo ves Finko" en Ajustes (D4)', () => {
  const matchMediaReal = window.matchMedia;
  const anchoTelefono = (telefono) => {
    window.matchMedia = (q) => ({ matches: q.includes('max-width') ? telefono : !telefono, media: q, addEventListener() {}, removeEventListener() {} });
  };

  beforeEach(() => {
    Object.assign(S, createInitialState());
    document.body.innerHTML = '<div id="panel-config"></div>';
  });
  afterEach(() => {
    document.querySelectorAll('.config-fila__boton[aria-expanded="true"]').forEach(b => alternarFila(b));
    window.matchMedia = matchMediaReal;
  });

  it('en el escritorio, tres opciones con la actual marcada', () => {
    anchoTelefono(false);
    S.config.nivel = 'avanzado';
    renderPanelConfig();
    expect(document.getElementById('config-nivel-title').textContent).toBe('Cómo ves Finko');
    const radios = [...document.querySelectorAll('input[name="nivel"]')];
    expect(radios.map(r => r.value)).toEqual(['principiante', 'intermedio', 'avanzado']);
    expect(radios.filter(r => r.checked).map(r => r.value)).toEqual(['avanzado']);
    expect(radios.every(r => r.dataset.action === 'config-nivel')).toBe(true);
  });

  it('en el teléfono, dentro de la fila "Tu perfil", que dice el nivel actual (ADR 250)', () => {
    anchoTelefono(true);
    renderPanelConfig();
    const fila = document.querySelector('.config-fila__boton[data-fila="perfil"]');
    expect(fila.querySelector('.config-fila__estado').textContent).toContain('nivel intermedio');
    expect(document.querySelector('#config-fila-perfil #config-nivel-title')).not.toBeNull();
    expect(fila.closest('.config-grupo').querySelector('.config-grupo__label').textContent.trim()).toBe('Tú y tu familia');
  });
});
