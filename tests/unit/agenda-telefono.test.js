/**
 * El Calendario en el teléfono (ADR 211, lienzo "Calendario y Análisis"):
 * la banda en el bosque, el mes con cuatro marcas, la agenda partida por tu
 * próximo ingreso, lo ya pagado doblado y el día como hoja de taco.
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { renderAgenda, abrirDia, soltarDia, navegarMes, resetearVistaAlMesActual } from '../../modules/dominio/agenda/view.js';
import { htmlCalendarioTelefono, alternarPagados, cerrarPagados, cuantos, enLista, marcasDelDia, tiempoDelMes } from '../../modules/dominio/agenda/telefono.js';
import { S } from '../../modules/core/state.js';

const comp = (c) => ({ frecuencia: 'Mensual', activo: true, fechaCreacion: '2026-11-20', ...c });

function sembrar() {
  S.cuentas = [
    { id: 'c1', nombre: 'Bancolombia', tipo: 'Ahorros', saldo: 2_000_000, activa: true },
    { id: 'c2', nombre: 'Nequi', tipo: 'Nequi', saldo: 300_000, activa: true },
  ];
  S.compromisos = [
    comp({ id: 'f-arr', tipo: 'fijo', descripcion: 'Arriendo', monto: 1_450_000, diaPago: 1 }),
    comp({ id: 'd-tc', tipo: 'deuda-entidad', descripcion: 'Tarjeta Bancolombia', saldoTotal: 2_400_000, cuotaMensual: 350_000, diaPago: 2 }),
    comp({ id: 'd-dv', tipo: 'deuda-entidad', descripcion: 'Crédito Davivienda', saldoTotal: 5_200_000, cuotaMensual: 620_000, diaPago: 2 }),
    comp({ id: 'f-nf', tipo: 'fijo', descripcion: 'Netflix', monto: 44_900, diaPago: 3, debitoAutomatico: true, cuentaDebitoId: 'c2' }),
    comp({ id: 'd-jo', tipo: 'deuda-personal', descripcion: 'Jorge Ospina', saldoTotal: 800_000, cuotaMensual: 200_000, diaPago: 10 }),
    comp({ id: 'f-su', tipo: 'fijo', descripcion: 'Seguro Sura', monto: 98_000, diaPago: 15 }),
  ];
  S.ingresos = [{ id: 'i1', descripcion: 'Salario', monto: 2_100_000, frecuencia: 'Quincenal', diaPago: 15, activo: true, cuentaId: 'c1', fechaCreacion: '2026-01-01' }];
  S.metas = [{ id: 'm1', nombre: 'Viaje a Cartagena', montoObjetivo: 4_000_000, montoActual: 0, fechaCreacion: '2026-01-01', planAportes: [{ fecha: '2026-12-15', monto: 200_000 }] }];
  S.gastos = [
    { id: 'p-arr', descripcion: 'Arriendo', monto: 1_450_000, fecha: '2026-12-01', cuentaId: 'c1', compromisoId: 'f-arr' },
    { id: 'p-dv', descripcion: 'Abono Davivienda', monto: 300_000, fecha: '2026-12-02', cuentaId: 'c1', compromisoId: 'd-dv' },
  ];
  S.config = { ocultarSaldo: false };
}

describe('Calendario en el teléfono (ADR 211)', () => {
  const matchMediaReal = window.matchMedia;
  const panel = () => document.getElementById('panel-agenda');
  const hoja = () => document.getElementById('dia-calendario-body');

  beforeEach(() => {
    document.body.innerHTML = '<div id="panel-agenda"></div><div id="dia-calendario-body"></div>';
    sembrar();
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 11, 3, 10)); // jueves 3 de diciembre
    window.matchMedia = () => ({ matches: true });
    resetearVistaAlMesActual();
    cerrarPagados();
  });

  afterEach(() => {
    vi.useRealTimers();
    window.matchMedia = matchMediaReal;
    soltarDia();
    S.config = {};
  });

  it('D2: la banda dice lo que te queda, Entra y Sale, y lo próximo con el mes entero', () => {
    renderAgenda();
    const banda = panel().querySelector('.cal-banda');
    expect(banda.querySelector('.hero-agenda__label').textContent).toBe('Te queda en diciembre');
    expect(banda.querySelectorAll('.cal-banda__pill')).toHaveLength(2);
    expect(banda.querySelector('[data-action="agenda-saldo-visibilidad"]')).not.toBeNull();
    const linea = banda.querySelector('.hero-agenda__linea').innerHTML;
    expect(linea).toContain('<strong>Netflix, hoy</strong>');
    expect(linea).toContain('el 15 de diciembre');
  });

  it('D1: cada día dice qué pasa con sus marcas y su nombre accesible', () => {
    renderAgenda();
    const d = (n) => panel().querySelector(`.cal-d[data-day="${n}"]`);
    expect(d(1).getAttribute('aria-label')).toBe('Martes 1: un pago, ya pagado');
    expect(d(1).querySelector('.cal-m--pagado')).not.toBeNull();
    expect(d(2).getAttribute('aria-label')).toBe('Miércoles 2: dos pagos, dos vencidos');
    expect(d(2).className).toContain('cal-d--venc');
    expect(d(3).getAttribute('aria-label')).toBe('Hoy, jueves 3: un pago');
    expect(d(3).className).toContain('cal-d--hoy');
    expect(d(15).className).toContain('cal-d--ingreso');
    expect([...d(15).querySelectorAll('.cal-m')].map(x => x.className)).toEqual(['cal-m cal-m--entra', 'cal-m cal-m--sale', 'cal-m cal-m--meta']);
    expect(panel().querySelector('.cal-mes__s').textContent).toBe('6 pagos, 2 ingresos y 1 aporte');
    // En el mes en curso no se ofrece volver a hoy.
    expect(panel().querySelector('[data-action="agenda-volver-hoy"]')).toBeNull();
  });

  it('D3: lo vencido va primero, con lo que falta y el lote de Por pagar', () => {
    renderAgenda();
    const texto = panel().querySelector('.cal-agenda').textContent;
    expect(texto.indexOf('Vencido')).toBeLessThan(texto.indexOf('Antes de tu ingreso'));
    const pagar = panel().querySelector('[data-action="compromisos-pagar-lote"]');
    expect(pagar.textContent).toBe('Pagar los 2');
    expect(pagar.dataset.mes).toBe('2026-12');
    const grupo = panel().querySelector('.cal-grupo').textContent;
    expect(grupo).toContain('Venció ayer, miércoles 2');
    expect(grupo).toContain('Abonaste $300.000 de $620.000');
    expect(panel().querySelector('.cal-sec__suma--peligro').textContent).toContain('$670.000');
  });

  it('D4: la agenda se parte por tu próximo ingreso, con hoy y la cuenta de días', () => {
    renderAgenda();
    const titulos = [...panel().querySelectorAll('.cal-sec__t')].map(t => t.textContent);
    expect(titulos).toEqual(['Vencido', 'Antes de tu ingreso', 'Desde tu ingreso del 15']);
    expect(panel().textContent).toContain('Hasta el lunes 14');
    const hoy = panel().querySelector('.cal-ag__f--hoy');
    expect(hoy.textContent).toBe('Hoy, jueves 3');
    expect(hoy.closest('.cal-ag__dia').textContent).toContain('Vence hoy');
    const sumas = [...panel().querySelectorAll('.cal-ag__suma')].map(s => s.textContent);
    expect(sumas).toEqual(['en 12 días']);
    expect(panel().textContent).toContain('Aporte sugerido: no cuenta en lo que sale');
  });

  it('D5: lo ya pagado se dobla al final y se abre al tocarlo', () => {
    renderAgenda();
    const fila = panel().querySelector('[data-action="agenda-ver-pagados"]');
    expect(fila.textContent.replace(/\s+/g, ' ').trim()).toBe('Ya pagaste 1 en diciembre: Arriendo');
    expect(fila.getAttribute('aria-expanded')).toBe('false');
    expect(panel().querySelector('#cal-pagados')).toBeNull();
    alternarPagados();
    renderAgenda();
    expect(panel().querySelector('[data-action="agenda-ver-pagados"]').getAttribute('aria-expanded')).toBe('true');
    expect(panel().querySelector('#cal-pagados').textContent).toContain('Ya lo pagaste');
  });

  it('D8: un mes por venir es todo programado y ofrece volver a hoy', () => {
    navegarMes(+1);
    renderAgenda();
    expect(panel().querySelector('.hero-agenda__label').textContent).toBe('Te quedaría en enero');
    expect(panel().querySelector('.hero-agenda__linea').textContent).toContain('Todo está programado');
    expect(panel().querySelector('[data-action="agenda-volver-hoy"]')).not.toBeNull();
    expect(panel().querySelector('.cal-d--venc, .cal-d--hoy')).toBeNull();
    expect(panel().textContent).not.toContain('Vencido');
    expect(panel().textContent).toContain('Antes de tu ingreso del 15');
  });

  it('D8: en un mes pasado no se ofrece el lote', () => {
    navegarMes(-1);
    renderAgenda();
    expect(panel().querySelector('.hero-agenda__label').textContent).toMatch(/^Te (quedó|faltó) en noviembre$/);
    expect(panel().querySelector('.hero-agenda__linea')).toBeNull();
    expect(panel().querySelector('[data-action="compromisos-pagar-lote"]')).toBeNull();
  });

  it('D6 y D7: el día abierto es un taco con pares, estados y la salida de cada tipo', () => {
    abrirDia(2);
    renderAgenda();
    const t = hoja();
    expect(t.querySelector('.taco__num').textContent).toBe('2');
    expect(t.querySelector('#cal-detail-titulo').textContent).toBe('Miércoles 2 de diciembre');
    expect(t.querySelector('.p-tag').textContent).toBe('Ayer');
    expect(t.querySelector('.p-tag').className).toContain('p-tag--rojo');
    expect(t.querySelector('.par--falta').textContent).toContain('$670.000');
    expect(t.textContent).toContain('Venció ayer');
    expect(t.textContent).toContain('Te faltan $320.000');
    expect(t.querySelectorAll('[data-action="agenda-ver-en-por-pagar"]')).toHaveLength(2);
    expect(t.querySelector('.taco__nota').textContent).toContain('Lo vencido se paga en Gastos');
    // La celda queda marcada como abierta.
    expect(panel().querySelector('.cal-d[data-day="2"]').className).toContain('cal-d--abierto');

    abrirDia(15);
    renderAgenda();
    expect(hoja().querySelector('.p-tag').textContent).toBe('En 12 días');
    expect(hoja().querySelector('[data-action="agenda-distribuir-ingreso"]').textContent).toBe('Distribuir');
    expect(hoja().querySelector('[data-action="abonar-meta"]').dataset.id).toBe('m1');
    expect(hoja().textContent).toContain('No cuenta en lo que sale');
    const saltos = [...hoja().querySelectorAll('[data-action="agenda-saltar-dia"]')];
    expect(saltos.map(s => [s.dataset.day, s.textContent.trim()])).toEqual([['10', 'Jue 10'], ['30', 'Mié 30']]);
  });

  it('D6: el débito automático se dice con su cuenta, antes y después de salir', () => {
    abrirDia(3);
    renderAgenda();
    expect(hoja().textContent).toContain('Vence hoy');
    expect(hoja().querySelector('.p-tag').textContent).toBe('Hoy');
    S.gastos.push({ id: 'p-nf', descripcion: 'Netflix', monto: 44_900, fecha: '2026-12-03', cuentaId: 'c2', compromisoId: 'f-nf' });
    renderAgenda();
    expect(hoja().textContent).toContain('Ya lo pagaste');
    expect(hoja().textContent).toContain('Se debitó solo de Nequi');
  });

  it('D9: un día sin nada dice lo siguiente con fecha y lleva a él', () => {
    abrirDia(8);
    renderAgenda();
    expect(hoja().querySelector('.taco__vacio').textContent).toBe('No hay pagos ni ingresos este día.');
    const ir = hoja().querySelector('.taco-ir');
    expect(ir.dataset.action).toBe('agenda-saltar-dia');
    expect(ir.dataset.day).toBe('10');
    expect(ir.textContent).toContain('Jueves 10: Jorge Ospina, $200.000');
  });

  it('D9: sin nada con fecha, Tino con su calendario y la semana de hoy sin marcas (ORI.1e)', () => {
    S.compromisos = [];
    S.ingresos = [];
    S.metas = [];
    renderAgenda();
    const vacio = panel().querySelector('.cal-vacio');
    expect(vacio.querySelector('.tino-sol').dataset.pose).toBe('con-calendario');
    expect(vacio.querySelector('[data-action="comp-elegir-tipo-nuevo-ir"]').dataset.tipo).toBe('fijo');
    expect(vacio.querySelector('a[href="#tesoreria"]').textContent).toContain('Agregar tu ingreso fijo en Mis cuentas');
    expect(panel().querySelector('.cal-banda')).toBeNull();
    // ORI.1e (ADR 215 D1 y D6): dice de dónde se llena y la rejilla se pliega a una semana.
    expect(vacio.querySelector('.cal-vacio__s').textContent).toBe('Se llena solo con tus fijos, cuotas, ingresos y el plan de tus metas.');
    const semana = panel().querySelector('.cal-mes--semana');
    expect(semana.querySelectorAll('.cal-rejilla > .cal-d')).toHaveLength(7);
    expect(semana.querySelector('.cal-mes__nota').textContent).toBe('El mes completo aparece cuando haya algo con fecha.');
    expect(semana.querySelector('[data-action]')).toBeNull();
    expect(panel().querySelector('.cal-mes__s')).toBeNull();
    expect(panel().querySelector('.cal-m')).toBeNull();
  });

  it('D9: un mes despejado conserva la rejilla y lo dice', () => {
    const html = htmlCalendarioTelefono({ eventos: {}, year: 2027, month: 1, hoyISO: '2026-12-03', diaSel: null, vencidosPorDia: {}, lote: [], pendientes: [] });
    const d = document.createElement('div');
    d.innerHTML = html;
    expect(d.querySelectorAll('.cal-d:not(.cal-d--vacio)')).toHaveLength(28);
    expect(d.querySelector('.cal-despejado').textContent).toContain('Febrero está despejado.');
  });

  it('el ojo enmascara los montos de la banda, la agenda y el taco', () => {
    S.config = { ocultarSaldo: true };
    abrirDia(2);
    renderAgenda();
    expect(panel().textContent).not.toMatch(/\$\d/);
    expect(hoja().textContent).not.toMatch(/\$\d/);
  });

  it('desde 1024 px sigue el calendario de escritorio', () => {
    window.matchMedia = () => ({ matches: false });
    renderAgenda();
    expect(panel().querySelector('.cal-banda')).toBeNull();
    expect(panel().querySelector('.cal-card')).not.toBeNull();
  });
});

describe('la cifra de arriba cuenta lo atrasado de otros meses (ADR 402)', () => {
  const matchMediaReal = window.matchMedia;
  const texto = (q) => document.querySelector(`#panel-agenda ${q}`)?.textContent.replace(/\s+/g, ' ').trim();

  beforeEach(() => {
    document.body.innerHTML = '<div id="panel-agenda"></div>';
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 11, 30, 10));
    S.cuentas = []; S.ingresos = []; S.metas = []; S.gastos = []; S.config = {};
    S.compromisos = [comp({ id: 'a', tipo: 'fijo', descripcion: 'Arriendo', monto: 1_200_000, diaPago: 1, fechaCreacion: '2026-10-01' })];
    resetearVistaAlMesActual();
  });
  afterEach(() => { vi.useRealTimers(); window.matchMedia = matchMediaReal; S.config = {}; });

  for (const [donde, telefono] of [['teléfono', true], ['computador', false]]) {
    it(`${donde}: tres meses sin pagar son tres pagos; otro mes solo dice lo suyo`, () => {
      window.matchMedia = () => ({ matches: telefono });
      renderAgenda();
      expect(texto('.hero-agenda__label')).toBe('Te falta en diciembre');
      expect(texto('.hero-agenda__valor')).toBe('$3.600.000');
      navegarMes(1);
      renderAgenda();
      expect(texto('.hero-agenda__valor')).toBe('$1.200.000');
    });

    it(`${donde}: un mes sin fechas pero con algo atrasado no está despejado`, () => {
      window.matchMedia = () => ({ matches: telefono });
      S.compromisos = [comp({ id: 'b', tipo: 'fijo', descripcion: 'Agua', monto: 90_000, frecuencia: 'Bimestral', diaPago: 5, fechaCreacion: '2026-11-01' })];
      renderAgenda();
      expect(texto('.hero-agenda__valor')).toBe('$90.000');
      expect(texto('.cal-despejado, .cal-empty')).toBeUndefined();
    });
  }
});

describe('piezas del Calendario del teléfono (ADR 211)', () => {
  it('cuantos() dice hasta diez en palabras', () => {
    expect(cuantos(1, 'pago', 'pagos')).toBe('un pago');
    expect(cuantos(3, 'pago', 'pagos')).toBe('tres pagos');
    expect(cuantos(12, 'pago', 'pagos')).toBe('12 pagos');
  });

  it('enLista() une con comas y una "y"', () => {
    expect(enLista(['a'])).toBe('a');
    expect(enLista(['a', 'b', 'c'])).toBe('a, b y c');
  });

  it('marcasDelDia() muestra tres y cuenta el resto', () => {
    const evs = [{ tipo: 'ingreso' }, { tipo: 'fijo', id: 'a' }, { tipo: 'fijo', id: 'b' }, { tipo: 'meta' }];
    const { visibles, mas } = marcasDelDia(evs, (e) => e.id === 'b');
    expect(visibles).toEqual(['entra', 'sale', 'pagado']);
    expect(mas).toBe(1);
  });

  it('tiempoDelMes() distingue el mes en curso, uno pasado y uno por venir', () => {
    expect(tiempoDelMes(2026, 11, '2026-12-03')).toEqual({ cuando: 'curso', diaHoy: 3 });
    expect(tiempoDelMes(2026, 10, '2026-12-03').cuando).toBe('pasado');
    expect(tiempoDelMes(2027, 0, '2026-12-03').cuando).toBe('futuro');
  });
});
