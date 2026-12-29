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
  esNivel, nivelActual, datosNivel, ve, seMuestra, elegirNivel,
} from '../../modules/infra/nivel.js';
import { tuMesEnTresRespuestas, consejosDelMes } from '../../modules/dominio/analisis/logic.js';
import {
  htmlTuMesEsencial, textoConsejo, htmlVolverAEsencial,
  verAnalisisCompleto, analisisCompletoAbierto, CATEGORIAS_ESENCIAL,
} from '../../modules/dominio/analisis/esencial.js';
import { renderAnalisis } from '../../modules/dominio/analisis/view.js';
import { renderPanelConfig, alternarFila } from '../../modules/dominio/config/view.js';
import { renderFormGastoFijo } from '../../modules/dominio/compromisos/view.js';
import { htmlTodas } from '../../modules/ui/mano-vista.js';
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

describe('pagar en otra moneda se ofrece desde Intermedio (D17)', () => {
  const con = (nivel, x = {}) => ({ ...createInitialState(), config: { nivel }, ...x });

  it('Intermedio y Avanzado siempre; Principiante, solo si ya la usa', () => {
    expect(['principiante', 'intermedio', 'avanzado'].map(n => seMuestra('otra-moneda', con(n)))).toEqual([false, true, true]);
    expect(seMuestra('otra-moneda', con('principiante', { gastos: [{ ...g('a', HOY, 35_000), moneda: 'USD', montoOriginal: 10 }] }))).toBe(true);
    expect(seMuestra('otra-moneda', con('principiante', { compromisos: [{ id: 'n', tipo: 'fijo', monto: 35_000, moneda: 'EUR', montoOriginal: 8 }] }))).toBe(true);
  });

  it('lo que está en pesos no cuenta como otra moneda', () => {
    expect(seMuestra('otra-moneda', con('principiante', {
      gastos: [g('a', HOY, 35_000), { ...g('b', HOY, 1_000), moneda: 'COP' }], compromisos: [{ id: 'n', tipo: 'fijo', monto: 35_000, moneda: null }],
    }))).toBe(false);
  });

  it('el formulario de un pago fijo la ofrece o no según el nivel', () => {
    Object.assign(S, con('principiante'));
    expect(renderFormGastoFijo()).not.toContain('data-moneda="otra"');
    S.config = { nivel: 'intermedio' };
    expect(renderFormGastoFijo()).toContain('data-moneda="otra"');
  });

  it('"¿Qué es?" no promete otra moneda a quien no la ve', () => {
    const todas = otraMoneda => htmlTodas({ elegido: '', ofrece: () => true, delApunte: true, otraMoneda });
    expect(todas(false)).toContain('Con factura o cuotas');
    expect(todas(false)).not.toContain('moneda');
    expect(todas(true)).toContain('Con factura, cuotas u otra moneda');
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
    expect(d.salio).toBe(500_000);
    expect(d.cuantos).toBe(3);
    expect(d.categorias.map(c => [c.categoria, c.total])).toEqual([['Mercado', 380_000], ['Restaurantes', 120_000]]);
    expect(d.quedan).toBe(1_800_000);
  });

  it('sin ingresos anotados, lo que entró es cero', () => {
    const d = tuMesEnTresRespuestas(gastos, undefined, HOY);
    expect(d.entro).toBe(0);
    expect(d.cuantosIngresos).toBe(0);
    expect(d.quedan).toBe(-500_000);
  });

  it('salió es lo que dejó el bolsillo: la cuota y el fijo sí, la compra con tarjeta no (ADR 266 D1)', () => {
    const d = tuMesEnTresRespuestas([
      g('m', '2026-12-02', 100_000, 'Mercado'),
      g('cuota', '2026-12-05', 200_000, 'Deudas'),
      g('luz', '2026-12-06', 80_000, 'Gastos fijos'),
      g('tc', '2026-12-07', 150_000, 'Ropa', { consumoTC: true }),
    ], [ing('i', '2026-12-01', 1_000_000)], HOY);
    expect(d.salio).toBe(380_000);
    expect(d.conTarjeta).toBe(150_000);
    expect(d.quedan).toBe(620_000);
    expect(d.categorias.reduce((s, c) => s + c.total, 0)).toBe(d.salio);
  });

  it('usar una meta o una reserva no es gastar de más este mes: se dice aparte (ADR 295 D1)', () => {
    const d = tuMesEnTresRespuestas([
      g('m', '2026-12-02', 100_000, 'Mercado'),
      g('viaje', '2026-12-05', 900_000, 'Otros', { metaId: 'm1', sinEfectoSaldo: true }),
      g('soat', '2026-12-06', 500_000, 'Otros', { apartadoId: 'r1', sinEfectoSaldo: true }),
    ], [ing('i', '2026-12-01', 1_000_000)], HOY);
    expect(d).toMatchObject({ salio: 100_000, quedan: 900_000, conTarjeta: 0, conAhorros: 1_400_000 });
    const consejos = consejosDelMes(d).map(c => c.tipo);
    expect(consejos).toContain('ahorros');
    expect(consejos).not.toContain('gasta-mas');
  });

  it('compara con el mes pasado a la misma fecha', () => {
    const d = tuMesEnTresRespuestas([
      g('ahora', '2026-12-10', 300_000),
      g('antes', '2026-11-10', 100_000),
      g('despues', '2026-11-25', 900_000),
    ], [], HOY);
    expect(d.anterior).toBe(100_000);
    expect(d.diaDelMes).toBe(17);
    expect(d.ultimoDia).toBe(31);
  });
});

describe('consejosDelMes (ADR 266 D2)', () => {
  const base = {
    entro: 1_000_000, cuantosIngresos: 1, salio: 200_000, cuantos: 4, quedan: 800_000,
    categorias: [{ categoria: 'Mercado', total: 70_000 }, { categoria: 'Café', total: 70_000 }, { categoria: 'Bus', total: 60_000 }],
    conTarjeta: 0, anterior: 0, diaDelMes: 17, ultimoDia: 31, faltaPagar: 0, hormiga: { total: 0, cuantos: 0 },
  };
  const tipos = (extra) => consejosDelMes({ ...base, ...extra }).map(c => c.tipo);

  it('sin nada en el mes no aconseja', () => {
    expect(consejosDelMes({ ...base, cuantos: 0, cuantosIngresos: 0 })).toEqual([]);
  });
  it('va bien: un solo consejo, guardar una parte', () => {
    expect(tipos({})).toEqual(['ahorra']);
  });
  it('no aconseja bajar un fijo ni una deuda: nombra lo que sí se puede bajar', () => {
    const c = consejosDelMes({
      ...base, salio: 1_200_000, quedan: -200_000,
      categorias: [{ categoria: 'Deudas', total: 600_000 }, { categoria: 'Gastos fijos', total: 400_000 }, { categoria: 'Ropa', total: 200_000 }],
    });
    expect(c[0].categoria).toBe('Ropa');
    expect(c.some(x => x.tipo === 'una-cosa')).toBe(false);
  });

  it('salió más de lo que entró va primero y nombra lo que más pesó', () => {
    const c = consejosDelMes({ ...base, salio: 1_200_000, quedan: -200_000 });
    expect(c[0]).toMatchObject({ tipo: 'gasta-mas', tono: 'atencion', monto: 200_000, categoria: 'Mercado' });
    expect(c.some(x => x.tipo === 'ahorra')).toBe(false);
  });
  it('lo que falta pagar no cabe en lo que queda', () => {
    expect(tipos({ faltaPagar: 900_000 })).toContain('no-alcanza');
  });
  it('el ritmo proyecta el cierre del mes, desde el día 7', () => {
    expect(tipos({ salio: 600_000, quedan: 400_000 })).toContain('ritmo');
    expect(tipos({ salio: 600_000, quedan: 400_000, diaDelMes: 5 })).not.toContain('ritmo');
  });
  it('hábitos: más que el mes pasado, compras pequeñas, una cosa que pesa, tarjeta', () => {
    expect(tipos({ anterior: 100_000 })).toContain('mas-que-antes');
    expect(tipos({ anterior: 190_000 })).not.toContain('mas-que-antes');
    expect(tipos({ hormiga: { total: 45_000, cuantos: 5 } })).toContain('hormiga');
    expect(tipos({ categorias: [{ categoria: 'Mercado', total: 150_000 }, { categoria: 'Café', total: 50_000 }] })).toContain('una-cosa');
    expect(tipos({ conTarjeta: 300_000 })).toContain('tarjeta');
  });
  it('sin ingresos pide anotarlos', () => {
    expect(tipos({ entro: 0, cuantosIngresos: 0, quedan: -200_000 })[0]).toBe('sin-ingresos');
  });
  it('nunca más de tres', () => {
    const c = consejosDelMes({
      ...base, salio: 1_200_000, quedan: -200_000, anterior: 100_000, conTarjeta: 1,
      hormiga: { total: 45_000, cuantos: 5 },
    });
    expect(c).toHaveLength(3);
  });
  it('cada consejo tiene título y texto, sin porcentajes', () => {
    const m = n => `$${n}`;
    for (const tipo of ['gasta-mas', 'no-alcanza', 'ritmo', 'mas-que-antes', 'hormiga', 'una-cosa', 'tarjeta', 'ahorros', 'sin-ingresos', 'ahorra', 'sigue']) {
      const t = textoConsejo({ tipo, monto: 10, monto2: 3, categoria: 'Mercado' }, m);
      expect(t.titulo.length).toBeGreaterThan(0);
      expect(t.texto).not.toMatch(/%/);
    }
  });
});

describe('htmlTuMesEsencial: así va tu mes (D7, ADR 266)', () => {
  const datos = (gastos, ingresos = []) => tuMesEnTresRespuestas(gastos, ingresos, HOY);

  it('te entró, salió y te queda; en qué se fue y los consejos, en pesos y sin porcentajes', () => {
    const d = datos([g('a', '2026-12-03', 200_000, 'Mercado'), g('b', '2026-12-04', 50_000, 'Café')], [ing('i', '2026-12-01', 1_000_000)]);
    document.body.innerHTML = htmlTuMesEsencial({ datos: d, consejos: consejosDelMes(d), hoyISO: HOY });
    expect([...document.querySelectorAll('.ana-esencial__pregunta')].map(h => h.textContent))
      .toEqual(['Te entró', 'Salió', 'Te queda', '¿En qué se fue?', 'Fíjate en esto']);
    expect([...document.querySelectorAll('.ana-esencial__cifra')].map(p => p.textContent)).toEqual([f(1_000_000), f(250_000), f(750_000)]);
    expect(document.querySelector('.ana-esencial__intro').textContent).toBe('Del 1 de diciembre a hoy.');
    expect(document.querySelectorAll('.ana-esencial__consejo').length).toBeGreaterThan(0);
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
    expect(document.body.textContent).toContain('Anota lo que te entró para saberlo.');
    expect(document.querySelector('.ana-esencial__respuesta--queda [data-action="nuevo-ingreso-puntual"]')).not.toBeNull();
    expect(document.querySelectorAll('.ana-esencial__cifra')).toHaveLength(2);
  });

  it('si salió más de lo que entró, dice "Te faltó"', () => {
    document.body.innerHTML = htmlTuMesEsencial({ datos: datos([g('a', '2026-12-03', 300_000)], [ing('i', '2026-12-01', 100_000)]), hoyISO: HOY });
    expect(document.querySelector('.ana-esencial__respuesta--falta .ana-esencial__pregunta').textContent).toBe('Te faltó');
    expect(document.querySelector('.ana-esencial__respuesta--falta .ana-esencial__cifra').textContent).toBe(f(200_000));
  });

  it('con los montos ocultos, ninguna cifra se ve', () => {
    const d = datos([g('a', '2026-12-03', 200_000)], [ing('i', '2026-12-01', 1_000_000)]);
    document.body.innerHTML = htmlTuMesEsencial({ datos: d, consejos: consejosDelMes(d), hoyISO: HOY, oculto: true });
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

  it('Principiante ve así va tu mes', () => {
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

  it('en el teléfono no se repite: vive en "Tu perfil" (ADR 384)', () => {
    anchoTelefono(true);
    renderPanelConfig();
    expect(document.querySelector('.config-yo')).not.toBeNull();
    expect(document.querySelector('[data-action="config-nivel"]')).toBeNull();
    expect(document.getElementById('config-nivel-title')).toBeNull();
  });

  it('solo Avanzado dice que lo trae todo (ADR 384)', () => {
    for (const id of ['principiante', 'intermedio']) expect(datosNivel(id).corta + datosNivel(id).queCambia).not.toMatch(/complet|todo/i);
    expect(datosNivel('avanzado').corta).toContain('Todo lo de Intermedio');
  });
});
