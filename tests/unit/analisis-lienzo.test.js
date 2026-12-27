/**
 * analisis-lienzo.test.js - Análisis del lienzo "Calendario y Análisis" en
 * el teléfono: Tus gastos (CYA.2a, ADR 211 D10 a D14), el detalle de una
 * categoría (CYA.2b, D15) y Tu situación (CYA.2c, D16).
 *
 * El periodo en una fila con su hoja, el total en el bosque con gráficas que
 * se consultan, "Otras N" en su sitio, el día con lo anotado, el primer mes
 * sin comparación inventada y los vacíos. Fecha fija: jueves 3 de diciembre
 * de 2026; los datos son de ejemplo.
 */

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import {
  cambiarPeriodoAnalisis, cambiarLenteAnalisis, alternarOtrasCategorias, abrirCategoriaAnalisis,
  htmlHojaPeriodo, consultarGrafica, aLaSiguienteBanda,
} from '../../modules/dominio/analisis/telefono.js';
import { renderAnalisis } from '../../modules/dominio/analisis/view.js';
import { S } from '../../modules/core/state.js';

const g = (id, fecha, monto, categoria, extra = {}) => ({ id, fecha, monto, categoria, descripcion: '', cuentaId: 'c1', ...extra });
const panel = () => document.getElementById('panel-analisis');
// El texto como se lee: cada etiqueta separa (la caja va en renglones).
const txt = (sel) => panel().querySelector(sel)?.innerHTML.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();

const GASTOS = [
  g('o1', '2026-10-05', 1_200_000, 'Vivienda'),
  g('o2', '2026-10-10', 300_000, 'Mercado'),
  g('n1', '2026-11-05', 1_000_000, 'Vivienda'),
  g('n2', '2026-11-15', 400_000, 'Mercado'),
  g('n3', '2026-11-20', 300_000, 'Restaurantes'),
  g('n4', '2026-11-25', 200_000, 'Servicios'),
  g('n5', '2026-11-28', 150_000, 'Transporte'),
  g('n6', '2026-11-10', 100_000, 'Salud'),
  g('n7', '2026-11-12', 50_000, 'Café'),
  g('d1', '2026-12-03', 112_300, 'Mercado', { descripcion: 'Mercado de la semana' }),
  g('d2', '2026-12-03', 58_000, 'Restaurantes', { descripcion: 'Almuerzo familiar', cuentaId: 'c2' }),
  g('d3', '2026-12-02', 16_200, 'Transporte', { cuentaId: 'c3' }),
];

describe('CYA.2a - Tus gastos del lienzo (ADR 211)', () => {
  const matchMediaReal = window.matchMedia;

  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(2026, 11, 3, 10));
    window.matchMedia = q => ({ matches: /max-width/.test(q), addEventListener() {} });
    document.body.innerHTML = '<div id="panel-analisis"></div>';
    S.config = {};
    S.cuentas = [
      { id: 'c1', nombre: 'Bancolombia', saldo: 1_000_000, activa: true },
      { id: 'c2', nombre: 'Nequi', saldo: 200_000, activa: true },
      { id: 'c3', nombre: 'Efectivo', saldo: 50_000, activa: true },
    ];
    S.compromisos = []; S.metas = []; S.apartados = []; S.inversiones = []; S.personales = [];
    S.ingresos = []; S.ingresosPuntuales = []; S.presupuestos = []; S.categoriasPersonalizadas = [];
    S.ahorro = { fondoEmergencia: { activo: false }, aportes: [] };
    S.gastos = GASTOS.map(x => ({ ...x }));
    cambiarPeriodoAnalisis('mes');
    cambiarLenteAnalisis('gastos');
    abrirCategoriaAnalisis(null);
  });

  afterEach(() => {
    window.matchMedia = matchMediaReal;
    vi.useRealTimers();
    cambiarPeriodoAnalisis('mes');
  });

  it('D1: el periodo en una fila; "Mes" abre su hoja y la pastilla recorre', () => {
    renderAnalisis();
    const tipo = panel().querySelector('.ana-periodo-tipo');
    expect(tipo.textContent.trim()).toBe('Mes');
    expect(tipo.dataset.hoja).toBe('periodo');
    expect(txt('.ana-periodo-fila .ana-pastilla-periodo__label')).toBe('Diciembre');
    expect(panel().querySelector('.ana-periodos')).toBeNull();
  });

  it('D1: la hoja "¿Qué quieres mirar?" con la pregunta de cada periodo', () => {
    document.body.innerHTML = htmlHojaPeriodo('2026-12-03');
    const opciones = [...document.querySelectorAll('.ana-opcion')];
    expect(opciones.map(o => o.dataset.periodo)).toEqual(['dia', 'semana', 'mes', 'anio']);
    expect(opciones.map(o => o.getAttribute('aria-checked'))).toEqual(['false', 'false', 'true', 'false']);
    expect(opciones[0].querySelector('.ana-opcion__d').textContent).toBe('Qué gastaste un día, contra tu promedio diario');
    expect(opciones[3].querySelector('.ana-opcion__d').textContent).toBe('Cómo vas, mes a mes, contra tu promedio');
    expect(document.querySelector('.ana-nota').textContent).toMatch(/^Con las flechas recorres el periodo\./);
  });

  it('D2 y D3: el mes cerrado se consulta en el 15 y la leyenda nombra los dos meses', () => {
    cambiarPeriodoAnalisis('mes', '2026-11-01');
    renderAnalisis();
    expect(txt('.ana-hero__rotulo')).toBe('Gastaste en noviembre');
    expect(txt('.ana-consulta__caja')).toBe('Domingo 15 de noviembre Llevabas $1.550.000 octubre al día 15: $1.500.000');
    const leyenda = txt('.ana-ritmo__leyenda');
    expect(leyenda).toContain('Noviembre $2.200.000');
    expect(leyenda).toContain('Octubre $1.500.000');
    const rango = panel().querySelector('.ana-consulta');
    expect(rango.getAttribute('aria-valuetext')).toBe('Domingo 15 de noviembre: llevabas $1.550.000; octubre al día 15, $1.500.000');

    rango.value = '4';
    consultarGrafica(rango);
    expect(txt('.ana-consulta__caja')).toMatch(/^Jueves 5 de noviembre Llevabas \$1\.000\.000/);
    expect(rango.getAttribute('aria-valuetext')).toMatch(/^Jueves 5 de noviembre: llevabas \$1\.000\.000/);
    expect(panel().querySelector('[data-grafica]').style.getPropertyValue('--sel-x')).not.toBe('');
  });

  it('D3: el mes en curso se consulta en hoy', () => {
    renderAnalisis();
    expect(txt('.ana-consulta__caja')).toMatch(/^Hoy, jueves 3 de diciembre Llevas \$186\.500/);
  });

  it('D3: el año elige su mes más alto, se consulta y lleva a ese mes', () => {
    cambiarPeriodoAnalisis('anio');
    renderAnalisis();
    const cols = [...panel().querySelectorAll('.ana-barras--anio .ana-barras__col')];
    expect(cols).toHaveLength(12);
    expect(cols.findIndex(c => c.classList.contains('ana-barras__col--sel'))).toBe(10);
    expect(cols[11].classList.contains('ana-barras__col--actual')).toBe(true);
    const ver = panel().querySelector('.ana-consulta__ver');
    expect(ver.textContent.trim()).toBe('Ver noviembre');
    expect(ver.dataset.ancla).toBe('2026-11-01');
    expect(txt('.ana-ritmo__leyenda--lista')).toBe('Promedio de los meses cerrados Diciembre, en curso');

    const rango = panel().querySelector('.ana-consulta');
    rango.value = '9';
    consultarGrafica(rango);
    expect(cols.findIndex(c => c.classList.contains('ana-barras__col--sel'))).toBe(9);
    expect(panel().querySelector('.ana-consulta__ver').dataset.ancla).toBe('2026-10-01');
    expect(rango.getAttribute('aria-valuetext')).toBe('Octubre: $1.500.000');
  });

  it('D4: "Otras 2 categorías" con sus nombres, que se despliega en su sitio', () => {
    cambiarPeriodoAnalisis('mes', '2026-11-01');
    renderAnalisis();
    const otras = panel().querySelector('.ana-parte--otras');
    expect(otras.getAttribute('aria-expanded')).toBe('false');
    expect(otras.querySelector('.ana-parte__otras').textContent).toBe('Salud y Café');
    expect(panel().querySelector('#ana-otras').hidden).toBe(true);

    alternarOtrasCategorias();
    renderAnalisis();
    expect(panel().querySelector('.ana-parte--otras').getAttribute('aria-expanded')).toBe('true');
    expect([...panel().querySelectorAll('#ana-otras [data-categoria]')].map(b => b.dataset.categoria)).toEqual(['Salud', 'Café']);
    expect(panel().textContent).not.toContain('Ver menos');
    alternarOtrasCategorias();
  });

  it('D4: el día dice cuántos gastos y cada uno con lo anotado, su categoría y la cuenta', () => {
    cambiarPeriodoAnalisis('dia');
    renderAnalisis();
    expect(txt('.ana-hero__rotulo')).toBe('Llevas hoy, jueves 3, en 2 gastos');
    const filas = [...panel().querySelectorAll('.ana-parte--gasto')];
    expect(filas.map(f => f.querySelector('.ana-parte__nombre').textContent)).toEqual(['Mercado de la semana', 'Almuerzo familiar']);
    expect([...filas[0].querySelectorAll('.ana-parte__sub')].map(s => s.textContent)).toEqual(['Mercado', 'Bancolombia']);
  });

  it('D9: el primer mes con gastos no inventa la comparación', () => {
    S.gastos = GASTOS.filter(x => x.fecha >= '2026-12-01').map(x => ({ ...x }));
    renderAnalisis();
    expect(txt('.ana-hero__linea')).toBe('3 gastos desde el miércoles 2');
    expect(txt('.ana-hero__aviso')).toBe('Aún no hay un mes anterior con qué comparar. Desde enero verás aquí tu ritmo contra diciembre.');
    expect(panel().querySelector('.hero-analisis .ana-pastilla')).toBeNull();
    expect(panel().querySelector('.ana-consulta')).toBeNull();
  });

  it('D9: un día sin gastos va en su tarjeta, con registrar ese día', () => {
    cambiarPeriodoAnalisis('dia', '2026-11-29');
    renderAnalisis();
    expect(panel().querySelector('.ana-periodo-fila')).not.toBeNull();
    expect(txt('.ana-vacio--periodo .ana-vacio__titulo')).toBe('El domingo 29 no registraste gastos');
    const registrar = panel().querySelector('.ana-vacio--periodo [data-action="nuevo-gasto"]');
    expect(registrar.dataset.fecha).toBe('2026-11-29');
    expect(registrar.textContent.trim()).toBe('Registrar un gasto del 29');
    // ORI.1e: Tino pensando y pequeño; dormir queda para "Nada que atender hoy".
    const tino = panel().querySelector('.ana-vacio--periodo .tino-sol');
    expect(tino.dataset.pose).toBe('pensando');
    expect(tino.getAttribute('style')).toContain('--tino-sol:56px');
  });

  it('D9: sin ningún gasto, Tino y "Mientras tanto, mira tu situación de hoy"', () => {
    S.gastos = [];
    renderAnalisis();
    expect(txt('.ana-vacio--nunca .ana-vacio__titulo')).toBe('Aquí vas a entender en qué se va tu dinero');
    // ORI.1e (ADR 215 D7): Tino lee una hoja de barras (grafica, interina pensando).
    expect(panel().querySelector('.ana-vacio--nunca .tino-sol').dataset.pose).toBe('pensando');
    expect(txt('.ana-vacio--nunca .ana-vacio__texto')).toBe('Se arma solo con tus gastos. Registra el primero y vuelve en unos días.');
    expect(panel().querySelector('.ana-vacio--nunca [data-lente="situacion"]')).not.toBeNull();
    expect(panel().querySelector('.ana-periodo-fila')).toBeNull();
  });

  it('D9: sin nada que mostrar, el mismo vacío sin lentes ni Tu situación', () => {
    S.gastos = [];
    S.cuentas = [];
    renderAnalisis();
    expect(panel().querySelector('.ana-vacio--nunca')).not.toBeNull();
    expect(panel().querySelector('[data-lente="situacion"]')).toBeNull();
    expect(panel().querySelector('.ana-lentes')).toBeNull();
  });
});

describe('CYA.2b - el detalle de una categoría del lienzo (ADR 211 D15)', () => {
  const matchMediaReal = window.matchMedia;

  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(2026, 11, 3, 10));
    window.matchMedia = q => ({ matches: /max-width/.test(q), addEventListener() {} });
    document.body.innerHTML = '<div id="panel-analisis"></div>';
    S.config = {};
    S.cuentas = [
      { id: 'c1', nombre: 'Bancolombia', saldo: 1_000_000, activa: true },
      { id: 'c2', nombre: 'Nequi', saldo: 200_000, activa: true },
      { id: 'c3', nombre: 'Billetera', tipo: 'efectivo', saldo: 50_000, activa: true },
    ];
    S.compromisos = []; S.metas = []; S.apartados = []; S.inversiones = []; S.personales = [];
    S.ingresos = []; S.ingresosPuntuales = []; S.presupuestos = []; S.categoriasPersonalizadas = [];
    S.ahorro = { fondoEmergencia: { activo: false }, aportes: [] };
    S.gastos = [
      g('o1', '2026-10-10', 300_000, 'Restaurantes'),
      g('r1', '2026-11-13', 48_500, 'Restaurantes', { subcategoriaId: 'rest-domicilio', cuentaId: 'c2' }),
      g('r2', '2026-11-18', 34_000, 'Restaurantes', { subcategoriaId: 'rest-almuerzo', cuentaId: 'c3' }),
      g('r3', '2026-11-21', 22_000, 'Restaurantes'),
      g('m1', '2026-11-05', 845_500, 'Mercado'),
    ];
    cambiarLenteAnalisis('gastos');
    cambiarPeriodoAnalisis('mes', '2026-11-01');
    abrirCategoriaAnalisis('Restaurantes');
  });

  afterEach(() => {
    window.matchMedia = matchMediaReal;
    vi.useRealTimers();
    abrirCategoriaAnalisis(null);
    cambiarPeriodoAnalisis('mes');
  });

  it('la cabeza dice su parte del mes y en cuántos gastos', () => {
    renderAnalisis();
    expect(txt('.ana-cat__sub')).toBe('11% de tus gastos de noviembre, en 3 gastos');
  });

  it('"En qué se va": teja, cifra y barra; "Sin detalle" dice qué junta', () => {
    renderAnalisis();
    const filas = [...panel().querySelectorAll('.ana-parte--sub')];
    expect(filas.map(f => f.querySelector('.ana-parte__nombre').textContent)).toEqual(['Domicilio', 'Almuerzo de trabajo', 'Sin detalle']);
    expect(filas.every(f => f.querySelector('.cat-teja') && f.querySelector('.ana-barra'))).toBe(true);
    expect(filas[2].classList.contains('ana-parte--sin')).toBe(true);
    expect(filas[2].querySelector('.ana-parte__sub').textContent).toBe('"Otra cosa", o anotados antes de las subcategorías');
    expect(panel().querySelector('.ana-subs__barra')).toBeNull();
  });

  it('"Cómo ha cambiado" con un solo mes antes no dice "los 1 meses"', () => {
    renderAnalisis();
    expect(txt('.ana-cambio .ana-ritmo__leyenda')).toBe('Lo de octubre: $300.000');
    expect(panel().querySelector('#ana-cambio-titulo + .ana-frase').textContent).toBe('Noviembre quedó 65% bajo lo de octubre.');
  });

  it('los gastos más grandes dicen el día y la cuenta, o "en efectivo"', () => {
    renderAnalisis();
    const subs = [...panel().querySelectorAll('[aria-labelledby="ana-mayores-titulo"] .ana-parte__sub')].map(s => s.textContent);
    expect(subs).toEqual(['Viernes 13, con Nequi', 'Miércoles 18, en efectivo', 'Sábado 21, con Bancolombia']);
    expect(panel().querySelector('.ana-fecha__sem').textContent).toBe('vie');
  });

  it('en el año, la línea del gasto lleva el mes; el límite pasado va en ámbar', () => {
    S.presupuestos = [{ id: 'p1', categoria: 'Restaurantes', montoMensual: 100_000, activo: true }];
    renderAnalisis();
    expect(panel().querySelector('.ana-barra--limite').classList.contains('ana-barra--excede')).toBe(true);
    expect(txt('.ana-limite__cifras')).toBe('$104.500 de $100.000');
    cambiarPeriodoAnalisis('anio');
    renderAnalisis();
    expect(panel().querySelector('[aria-labelledby="ana-mayores-titulo"] .ana-parte__sub').textContent).toBe('Sábado 10 de octubre, con Bancolombia');
  });
});

describe('CYA.2c - Tu situación del lienzo (ADR 211 D16)', () => {
  const matchMediaReal = window.matchMedia;

  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(2026, 11, 3, 10));
    window.matchMedia = q => ({ matches: /max-width/.test(q), addEventListener() {} });
    document.body.innerHTML = '<div id="panel-analisis"></div>';
    S.config = {};
    S.cuentas = [
      { id: 'c1', nombre: 'Bancolombia', saldo: 1_000_000, activa: true },
      { id: 'c2', nombre: 'Nequi', saldo: 200_000, activa: true },
      { id: 'c3', nombre: 'Efectivo', saldo: 50_000, activa: true },
    ];
    S.compromisos = [
      { id: 'd1', tipo: 'deuda-entidad', descripcion: 'Crédito libre inversión', saldoTotal: 300_000, cuotaMensual: 50_000, activo: true },
      { id: 'd2', tipo: 'deuda-entidad', descripcion: 'Tarjeta Bancolombia', saldoTotal: 200_000, cuotaMensual: 40_000, activo: true },
      { id: 'd3', tipo: 'deuda-personal', descripcion: 'Jorge Ospina', saldoTotal: 100_000, cuotaMensual: 20_000, activo: true },
    ];
    S.metas = []; S.apartados = []; S.inversiones = []; S.personales = [];
    S.ingresos = []; S.ingresosPuntuales = []; S.presupuestos = []; S.categoriasPersonalizadas = [];
    S.ahorro = { fondoEmergencia: { activo: false }, aportes: [] };
    S.gastos = GASTOS.map(x => ({ ...x }));
    cambiarLenteAnalisis('situacion');
  });

  afterEach(() => {
    window.matchMedia = matchMediaReal;
    vi.useRealTimers();
    cambiarLenteAnalisis('gastos');
  });

  it('"A 1 punto de Buena": cuánto falta para el tramo de arriba', () => {
    expect(aLaSiguienteBanda(59)).toBe('A 1 punto de Buena');
    expect(aLaSiguienteBanda(25)).toBe('A 15 puntos de Ajustada');
    expect(aLaSiguienteBanda(79)).toBe('A 1 punto de Excelente');
    expect(aLaSiguienteBanda(80)).toBe('');
  });

  it('la escala por tramos con su marca y su pie; los factores en la tarjeta, el más bajo en ámbar', () => {
    renderAnalisis();
    const num = Number(txt('.ana-salud__num'));
    expect(panel().querySelector('.ana-escala__marca').style.getPropertyValue('--x')).toBe(`${num}%`);
    expect(panel().querySelector('.ana-escala__pie').textContent).toBe(`De crítica a excelente${aLaSiguienteBanda(num)}`);
    const factores = [...panel().querySelectorAll('.ana-factores .ana-factor')];
    expect(factores.map(f => f.querySelector('.ana-factor__nombre').textContent)).toEqual(['Deuda', 'Liquidez', 'Control', 'Ahorro']);
    expect(factores[0].querySelector('.ana-factor__valor').textContent).toMatch(/^\d+ de 100$/);
    expect(panel().querySelectorAll('.ana-factor--bajo')).toHaveLength(num >= 80 ? 0 : 1);
    expect(txt('#ana-factores-titulo')).toBe(`De dónde sale el ${num}`);
  });

  it('tienes y debes en la misma escala, la frase del peso y las filas con todos los nombres', () => {
    renderAnalisis();
    const anchos = [...panel().querySelectorAll('.ana-balanza__barra > span')].map(s => s.style.width);
    expect(anchos).toEqual(['100%', '48%']);
    expect(txt('.ana-balanza--debes .ana-balanza__linea')).toBe('Debes $600.000');
    expect(panel().querySelector('.ana-tienes .ana-texto').innerHTML).toBe('Tus deudas pesan el <strong>48% de lo que tienes</strong>.');
    const debes = panel().querySelector('.ana-fila[data-hoja="debes"]');
    expect(debes.querySelector('.ana-fila__linea .ana-fila__monto').textContent).toBe('$600.000');
    expect(debes.querySelector('.ana-fila__sub').textContent).toBe('3 deudas: Crédito libre inversión, Tarjeta Bancolombia y Jorge Ospina');
  });
});
