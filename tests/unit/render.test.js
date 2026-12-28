/**
 * render.test.js - updSaldo(): hero del dashboard con el ojo de ocultar
 * el dinero disponible (IN.2).
 *
 * Cubre:
 * - Monto visible formateado cuando no hay preferencia guardada.
 * - Máscara SALDO_MASCARA cuando S.config.ocultarSaldo === true, sin que el
 *   monto real toque el DOM.
 * - Lectura defensiva: solo `true` literal oculta (strings/números no).
 * - Sync del botón #saldo-ojo: aria-pressed + swap de icono ojo/ojo tachado.
 * - Empty state sin cuentas: guía visible, ojo/valor/desc ocultos.
 * - Acción `saldo-visibilidad` (actions.js): flip + re-render.
 * - `programarRender()`: coalescer de renders reactivos (PERF.6), dedup por
 *   identidad, vaciado en microtask y aislamiento de un render que lanza.
 *
 * Nota: los tests corren con location.hash = '#gast' (fuera del dashboard)
 * para que updSaldo escriba el texto directo sin countUp: las aserciones
 * son síncronas y no dependen de requestAnimationFrame.
 */

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { S } from '../../modules/core/state.js';
import {
  updSaldo, updSaludo, renderAll,
  programarRender, programarRenderDeInicio, vaciarRendersProgramados,
  SALDO_MASCARA, SALDO_MASCARA_CUENTA, fichasCuentas, tipoDeCuenta,
} from '../../modules/infra/render.js';
import { initAcciones, dispatch } from '../../modules/ui/actions.js';
import { calcularTotalCuentas, nombreCortoCuenta } from '../../modules/dominio/tesoreria/logic/cuentas.js';

// ── SETUP ────────────────────────────────────────────────────────────────────

/** Réplica mínima del hero de index.html (ids reales que updSaldo consume).
 *  Marcado IN.8b (ADR 034 D2/D3): centrado, sin ícono decorativo, ojo
 *  absoluto en la esquina del hero. */
function montarHero() {
  document.body.innerHTML = `
    <article class="bento__cell bento__cell--full bento__cell--hero hero-inicio">
      <button class="hero-inicio__ojo" type="button" id="saldo-ojo"
              data-action="saldo-visibilidad" aria-pressed="false"
              aria-label="Ocultar tu dinero disponible">
        <svg class="icon"><use href="#i-eye"/></svg>
      </button>
      <p class="hero-inicio__label" id="hero-saldo-label">Tu dinero disponible hoy</p>
      <p class="hero-inicio__valor" id="saldo-total">$0</p>
      <p class="sr-only" id="saldo-oculto-sr" hidden>Oculto</p>
      <div id="saldo-partes" hidden></div>
      <p class="hero-inicio__desc" id="saldo-desc">efectivo + cuentas bancarias</p>
      <div id="hero-guia-saldo" hidden></div>
    </article>
    <div class="bento__cell bento__cell--half" id="panel-cuentas-detalle"
         role="region" aria-labelledby="cuentas-detalle-titulo" hidden>
      <div class="card__header">
        <h2 class="card__title" id="cuentas-detalle-titulo">Dónde está tu dinero</h2>
      </div>
      <ul class="cuentas-inicio__lista" id="cuentas-detalle-lista" role="list"></ul>
    </div>`;
}

/**
 * IN.9c (ADR 057 D3): dónde está el dinero va en la portada bajo 1024px y en su
 * columna desde ahí, así que cada test tiene que declarar su ancho.
 * happy-dom no tiene viewport real: `matchMedia` se falsea y `restaurarAncho`
 * lo devuelve a su sitio.
 */
const matchMediaReal = globalThis.window?.matchMedia;
const anchoDe = (esMovil) => { window.matchMedia = () => ({ matches: esMovil }); };
const restaurarAncho = () => { window.matchMedia = matchMediaReal; };

const cuenta = (saldo, overrides = {}) => ({
  id: 'c1', nombre: 'Efectivo', tipo: 'efectivo', saldo, activa: true, ...overrides,
});

beforeEach(() => {
  montarHero();
  // Fuera del dashboard: updSaldo escribe el texto directo, sin animación.
  location.hash = '#gast';
  S.cuentas = [cuenta(500_000)];
  S.config  = { notificaciones: false };
});

const elSaldo = () => document.getElementById('saldo-total');
const elOjo   = () => document.getElementById('saldo-ojo');
const hrefOjo = () => elOjo().querySelector('use').getAttribute('href');

// ── SALDO VISIBLE (default) ──────────────────────────────────────────────────

describe('updSaldo() - saldo visible (sin preferencia)', () => {
  it('muestra el monto formateado y el ojo sin presionar', () => {
    updSaldo();
    expect(elSaldo().textContent).toBe('$500.000');
    expect(elOjo().hidden).toBe(false);
    expect(elOjo().getAttribute('aria-pressed')).toBe('false');
    expect(hrefOjo()).toBe('#i-eye');
  });

  it('lectura defensiva: valores no booleanos en ocultarSaldo no ocultan', () => {
    for (const raro of ['true', 1, {}, null]) {
      S.config.ocultarSaldo = raro;
      updSaldo();
      expect(elSaldo().textContent).toBe('$500.000');
      expect(elOjo().getAttribute('aria-pressed')).toBe('false');
    }
  });

  it('S.config ausente no revienta y muestra el monto', () => {
    S.config = undefined;
    expect(() => updSaldo()).not.toThrow();
    expect(elSaldo().textContent).toBe('$500.000');
  });
});

// ── EL "$" VOLADO (INI.2a, ADR 152 D1) ──────────────────────────────────────

describe('updSaldo() - el "$" y la cifra en dos spans (INI.2a)', () => {
  it('el párrafo dice el monto entero; el "$" y la cifra van aparte', () => {
    updSaldo();
    expect(elSaldo().textContent).toBe('$500.000');
    expect(elSaldo().querySelector('.hero-inicio__signo').textContent).toBe('$');
    expect(elSaldo().querySelector('.hero-inicio__cifra').textContent).toBe('500.000');
    expect(elSaldo().classList.contains('hero-inicio__valor--largo')).toBe(false);
  });

  it('un saldo negativo lleva el signo antes del "$"', () => {
    S.cuentas = [cuenta(-25_000)];
    updSaldo();
    expect(elSaldo().textContent).toBe('-$25.000');
  });

  it('de mil millones para arriba la cifra se marca larga', () => {
    S.cuentas = [cuenta(1_234_567_890)];
    updSaldo();
    expect(elSaldo().classList.contains('hero-inicio__valor--largo')).toBe(true);
  });

  it('con el ojo puesto, la máscara: "$" y seis puntos', () => {
    S.config.ocultarSaldo = true;
    updSaldo();
    expect(elSaldo().textContent).toBe(SALDO_MASCARA);
    expect(elSaldo().classList.contains('hero-inicio__valor--largo')).toBe(false);
  });
});

describe('tipoDeCuenta() - el tipo bajo el nombre (INI.2a, ADR 152 D2)', () => {
  it('el banco dice su tipo, corto o largo', () => {
    expect(tipoDeCuenta({ banco: 'Bancolombia', tipo: 'Ahorros' })).toBe('Ahorros');
    expect(tipoDeCuenta({ banco: 'Bancolombia', tipo: 'Ahorros' }, true)).toBe('Cuenta de ahorros');
    expect(tipoDeCuenta({ banco: 'Bancolombia', tipo: 'Corriente' })).toBe('Corriente');
    expect(tipoDeCuenta({ banco: 'Bancolombia', tipo: 'Corriente' }, true)).toBe('Cuenta corriente');
  });

  it('la billetera es un depósito de bajo monto; el efectivo no lleva línea', () => {
    expect(tipoDeCuenta({ banco: 'Nequi', tipo: 'Nequi' })).toBe('Depósito de bajo monto');
    expect(tipoDeCuenta({ banco: 'Efectivo', tipo: 'Efectivo' })).toBe('');
    expect(tipoDeCuenta({ tipo: 'Efectivo' })).toBe('');
    expect(tipoDeCuenta({ banco: 'Otro', tipo: 'Otro' })).toBe('');
  });
});

describe('nombreCortoCuenta() - la entidad, sin repetir el tipo (INI.3, ADR 153 D3)', () => {
  it('el nombre autogenerado se reduce a la entidad, con cualquier tipo', () => {
    expect(nombreCortoCuenta({ nombre: 'Banco de Bogotá Ahorros', banco: 'Banco de Bogotá', tipo: 'Ahorros' })).toBe('Banco de Bogotá');
    expect(nombreCortoCuenta({ nombre: 'Davivienda Corriente', banco: 'Davivienda', tipo: 'Corriente' })).toBe('Davivienda');
    expect(nombreCortoCuenta({ nombre: 'nequi', banco: 'Nequi', tipo: 'Nequi' })).toBe('Nequi');
    expect(nombreCortoCuenta({ nombre: 'Efectivo', banco: 'Efectivo', tipo: 'Efectivo' })).toBe('Efectivo');
  });

  it('un nombre propio o sin banco se respeta tal cual', () => {
    expect(nombreCortoCuenta({ nombre: 'Nómina', banco: 'Bancolombia', tipo: 'Ahorros' })).toBe('Nómina');
    expect(nombreCortoCuenta({ nombre: 'Bancolombia Corriente', banco: 'Bancolombia', tipo: 'Ahorros' })).toBe('Bancolombia Corriente');
    expect(nombreCortoCuenta({ nombre: 'Alcancía', tipo: 'Efectivo' })).toBe('Alcancía');
  });
});

// ── SALDO OCULTO (IN.2) ──────────────────────────────────────────────────────

describe('updSaldo() - saldo oculto (ocultarSaldo === true)', () => {
  beforeEach(() => {
    S.config.ocultarSaldo = true;
  });

  it('enmascara el monto con SALDO_MASCARA', () => {
    updSaldo();
    expect(elSaldo().textContent).toBe(SALDO_MASCARA);
  });

  it('el monto real no aparece en ninguna parte del DOM', () => {
    updSaldo();
    expect(document.body.innerHTML).not.toContain('500.000');
  });

  it('el botón queda presionado y con el ojo tachado', () => {
    updSaldo();
    expect(elOjo().getAttribute('aria-pressed')).toBe('true');
    expect(hrefOjo()).toBe('#i-eye-off');
  });

  it('volver a visible restaura monto, icono y aria-pressed', () => {
    updSaldo();
    S.config.ocultarSaldo = false;
    updSaldo();
    expect(elSaldo().textContent).toBe('$500.000');
    expect(elOjo().getAttribute('aria-pressed')).toBe('false');
    expect(hrefOjo()).toBe('#i-eye');
  });
});

// ── EMPTY STATE (sin cuentas) ────────────────────────────────────────────────

describe('updSaldo() - sin cuentas registradas', () => {
  beforeEach(() => {
    S.cuentas = [];
  });

  it('muestra la guía y oculta valor, descripción y ojo', () => {
    updSaldo();
    expect(document.getElementById('hero-guia-saldo').hidden).toBe(false);
    expect(document.getElementById('saldo-desc').hidden).toBe(true);
    expect(elSaldo().hidden).toBe(true);
    expect(elOjo().hidden).toBe(true);
  });

  it('con ocultarSaldo true el texto sigue siendo $0 (el empty state manda)', () => {
    S.config.ocultarSaldo = true;
    updSaldo();
    expect(elSaldo().textContent).toBe('$0');
  });

  it('cuentas inactivas cuentan como sin cuentas', () => {
    S.cuentas = [cuenta(900_000, { activa: false })];
    updSaldo();
    expect(document.getElementById('hero-guia-saldo').hidden).toBe(false);
    expect(elOjo().hidden).toBe(true);
  });
});

// ── ACCIÓN saldo-visibilidad (actions.js) ────────────────────────────────────

describe('acción saldo-visibilidad', () => {
  beforeEach(() => {
    initAcciones();
    updSaldo();
  });

  it('un click oculta: persiste la preferencia y enmascara', () => {
    dispatch(elOjo(), new Event('click'));
    // OJO.1 (ADR 166): el ojo de Inicio es el de Inicio.
    expect(S.config.ocultarPorSeccion.dash).toBe(true);
    expect(elSaldo().textContent).toBe(SALDO_MASCARA);
    expect(elOjo().getAttribute('aria-pressed')).toBe('true');
  });

  it('el segundo click vuelve a mostrar el monto', () => {
    dispatch(elOjo(), new Event('click'));
    dispatch(elOjo(), new Event('click'));
    expect(S.config.ocultarPorSeccion.dash).toBe(false);
    expect(elSaldo().textContent).toBe('$500.000');
    expect(elOjo().getAttribute('aria-pressed')).toBe('false');
  });

  it('con un valor heredado raro en ocultarSaldo, el primer click cae en ocultar', () => {
    S.config.ocultarSaldo = 'si';
    dispatch(elOjo(), new Event('click'));
    // OJO.1 (ADR 166): el ojo de Inicio es el de Inicio.
    expect(S.config.ocultarPorSeccion.dash).toBe(true);
    expect(elSaldo().textContent).toBe(SALDO_MASCARA);
  });
});

// ── DÓNDE ESTÁ EL DINERO, EN LA PORTADA (ADR 304) ─────────────────────────────

describe('updSaldo() - Bancos y Efectivo en la portada (móvil)', () => {
  const elPartes = () => document.getElementById('saldo-partes');
  const elDesc   = () => document.getElementById('saldo-desc');
  const fichas = () => [...elPartes().querySelectorAll('.ini-parte')].map(a =>
    [(a.querySelector('.ini-parte__cab > span') ?? [...a.children].find(h => h.tagName === 'SPAN' && !h.className)).textContent, a.querySelector('b')?.textContent].filter(Boolean));

  afterEach(restaurarAncho);

  beforeEach(() => {
    anchoDe(true);
    S.cuentas = [
      cuenta(1_450_000, { id: 'c1', nombre: 'Bancolombia', banco: 'Bancolombia', tipo: 'Ahorros' }),
      cuenta(685_000,   { id: 'c2', nombre: 'Nequi',       banco: 'Nequi',       tipo: 'Ahorros' }),
      cuenta(350_000,   { id: 'c3', nombre: 'Efectivo',    banco: 'Efectivo',    tipo: 'Efectivo' }),
    ];
    updSaldo();
  });

  it('dos fichas, Bancos y Efectivo, que suman el saldo, cada una con sus logos', () => {
    expect(elPartes().hidden).toBe(false);
    expect(fichas()).toEqual([['Bancos', '$2.135.000'], ['Efectivo', '$350.000']]);
    expect(elSaldo().textContent).toBe('$2.485.000');
    const [bancos, efectivo] = elPartes().querySelectorAll('.ini-parte');
    expect(bancos.querySelectorAll('.bank-avatar').length).toBe(2);
    expect(efectivo.querySelectorAll('.bank-avatar').length).toBe(1);
    expect(bancos.querySelector('.ini-parte__logos').getAttribute('aria-hidden')).toBe('true');
    expect(elDesc().hidden).toBe(false);
  });

  it('cada ficha lleva a Mis cuentas: no guarda estado ni abre nada en Inicio', () => {
    const enlaces = [...elPartes().querySelectorAll('.ini-parte')];
    expect(enlaces.map(a => a.getAttribute('href'))).toEqual(['#tesoreria', '#tesoreria']);
    expect(elPartes().querySelector('[data-action], [aria-expanded], button')).toBeNull();
  });

  it('el conteo describe la composición real: efectivo + N cuentas bancarias', () => {
    expect(elDesc().textContent).toBe('efectivo + 2 cuentas bancarias');
  });

  it('conteo sin efectivo: solo cuentas bancarias (singular con 1)', () => {
    S.cuentas = [cuenta(100, { id: 'c1', nombre: 'Nequi', banco: 'Nequi', tipo: 'Ahorros' })];
    updSaldo();
    expect(elDesc().textContent).toBe('1 cuenta bancaria');
  });

  it('conteo solo con efectivo', () => {
    S.cuentas = [cuenta(100, { id: 'c1', nombre: 'Efectivo', banco: 'Efectivo', tipo: 'Efectivo' })];
    updSaldo();
    expect(elDesc().textContent).toBe('solo efectivo');
  });

  it('la máscara del ojo cubre total y fichas: ningún saldo real toca el DOM', () => {
    S.config.ocultarSaldo = true;
    updSaldo();
    expect(elSaldo().textContent).toBe(SALDO_MASCARA);
    expect(fichas()).toEqual([['Bancos', SALDO_MASCARA_CUENTA], ['Efectivo', SALDO_MASCARA_CUENTA]]);
    expect(document.body.innerHTML).not.toContain('1.450.000');
    expect(document.body.innerHTML).not.toContain('685.000');
    expect(document.body.innerHTML).not.toContain('350.000');
    expect(document.body.innerHTML).not.toContain('2.135.000');
  });

  it('el mismo ojo tapa y destapa el total y las fichas', () => {
    dispatch(elOjo(), new Event('click'));
    expect(fichas()[0]).toEqual(['Bancos', SALDO_MASCARA_CUENTA]);
    dispatch(elOjo(), new Event('click'));
    expect(fichas()[0]).toEqual(['Bancos', '$2.135.000']);
    expect(elSaldo().textContent).toBe('$2.485.000');
  });

  it('todo en un lugar: se dice cuál, con su logo, sin repetir el total (ADR 308 D3)', () => {
    S.cuentas = [cuenta(100_000, { id: 'c1', nombre: 'Nequi', banco: 'Nequi', tipo: 'Ahorros' })];
    updSaldo();
    expect(fichas()).toEqual([['Todo está en Nequi']]);
    expect(elPartes().querySelectorAll('.bank-avatar')).toHaveLength(1);

    S.cuentas = [cuenta(40_000, { id: 'c3', nombre: 'Efectivo', banco: 'Efectivo', tipo: 'Efectivo' })];
    updSaldo();
    expect(fichas()).toEqual([['Todo está en efectivo']]);
    expect(elPartes().querySelector('.bank-avatar use').getAttribute('href')).toBe('#i-saldo');
  });

  // Con el tipo fuera de la ficha, el nombre autogenerado se reduce a la
  // entidad (INI.3, ADR 153 D3); un nombre propio se respeta.
  it('el único banco se dice por su entidad, o por el nombre que le puso la persona', () => {
    const efectivo = cuenta(1, { id: 'e', nombre: 'Efectivo', banco: 'Efectivo', tipo: 'Efectivo' });
    S.cuentas = [cuenta(1, { id: 'b', nombre: 'Banco de Bogotá Ahorros', banco: 'Banco de Bogotá', tipo: 'Ahorros' }), efectivo];
    updSaldo();
    expect(fichas()[0][0]).toBe('Banco de Bogotá');
    S.cuentas = [cuenta(1, { id: 'd', nombre: 'Nómina', banco: 'Davivienda', tipo: 'Corriente' }), efectivo];
    updSaldo();
    expect(fichas()[0][0]).toBe('Nómina');
  });

  it('las cifras largas ponen cada ficha en su renglón; las cortas no', () => {
    const largas = () => elPartes().querySelector('.ini-partes').classList.contains('ini-partes--largas');
    expect(largas()).toBe(false);
    S.cuentas = [
      cuenta(128_450_900, { id: 'c1', nombre: 'Bancolombia', banco: 'Bancolombia', tipo: 'Ahorros' }),
      cuenta(2_380_000,   { id: 'c3', nombre: 'Efectivo',    banco: 'Efectivo',    tipo: 'Efectivo' }),
    ];
    updSaldo();
    expect(fichas()[0]).toEqual(['Bancolombia', '$128.450.900']);
    expect(largas()).toBe(true);
    // Tampoco cabe al lado una palabra larguísima.
    S.cuentas = ['Electroencefalografistas', 'Nequi'].map((nombre, i) => cuenta(1, { id: `c${i}`, nombre, banco: i ? nombre : 'Otro', tipo: 'Ahorros' }));
    updSaldo();
    expect(largas()).toBe(true);
  });

  it('una cuenta inactiva no suma y una de efectivo sin `banco` cae en Efectivo', () => {
    S.cuentas = [
      cuenta(500_000, { id: 'c1', nombre: 'Davivienda', banco: 'Davivienda', tipo: 'Ahorros' }),
      cuenta(900_000, { id: 'c2', nombre: 'Vieja', banco: 'Bancolombia', tipo: 'Ahorros', activa: false }),
      cuenta(25_000,  { id: 'c3', nombre: 'Billetera', tipo: 'Efectivo' }),
    ];
    updSaldo();
    expect(fichas()).toEqual([['Davivienda', '$500.000'], ['Efectivo', '$25.000']]);
    expect(elSaldo().textContent).toBe('$525.000');
  });

  it('un movimiento que cambia un saldo se ve en su lado al repintar', () => {
    // Un retiro de cajero: sale del banco y entra al efectivo; el total no cambia.
    S.cuentas[0].saldo -= 200_000;
    S.cuentas[2].saldo += 200_000;
    updSaldo();
    expect(fichas()).toEqual([['Bancos', '$1.935.000'], ['Efectivo', '$550.000']]);
    expect(elSaldo().textContent).toBe('$2.485.000');
  });

  it('sin cuentas: las fichas se ocultan y se vacían con el resto del hero', () => {
    S.cuentas = [];
    updSaldo();
    expect(elPartes().hidden).toBe(true);
    expect(elPartes().innerHTML).toBe('');
  });

  it('el nombre de la cuenta se escapa (sin inyección de HTML)', () => {
    S.cuentas = [cuenta(100, { id: 'c1', nombre: '<img src=x>', banco: 'Otro', tipo: 'Ahorros' })];
    updSaldo();
    expect(elPartes().querySelector('img')).toBeNull();
    expect(elPartes().innerHTML).toContain('&lt;img');
  });

  it('con más de tres cuentas, tres tejas y un "+N"; en la portada, dos y "+N"', () => {
    const cinco = ['Nequi', 'Nu', 'Bancolombia', 'Daviplata', 'Efectivo']
      .map((b, i) => cuenta(1, { id: `c${i}`, nombre: b, banco: b }));
    const html = fichasCuentas(cinco);
    const caja = document.createElement('div');
    caja.innerHTML = html;
    expect(caja.querySelectorAll('.bank-avatar').length).toBe(3);
    expect(caja.querySelector('.hero-inicio__fichas-mas').textContent).toBe('+2');

    S.cuentas = cinco;
    updSaldo();
    expect(elPartes().querySelector('.ini-parte').querySelectorAll('.bank-avatar').length).toBe(2);
    expect(elPartes().querySelector('.hero-inicio__fichas-mas').textContent).toBe('+2');
  });

  it('con el ojo puesto, el monto se calla para el lector y la línea "Oculto" aparece', () => {
    S.config.ocultarSaldo = true;
    updSaldo();
    expect(elSaldo().getAttribute('aria-hidden')).toBe('true');
    expect(document.getElementById('saldo-oculto-sr').hidden).toBe(false);
    S.config.ocultarSaldo = false;
    updSaldo();
    expect(elSaldo().getAttribute('aria-hidden')).toBe('false');
    expect(document.getElementById('saldo-oculto-sr').hidden).toBe(true);
  });
});

// ── INI.3 (ADR 153 D1): el saldo es la suma de Mis cuentas ────────────────────

describe('INI.3 - el saldo de Inicio sale de calcularTotalCuentas()', () => {
  it('cuentas activas, con la que está en negativo; las inactivas no cuentan', () => {
    S.cuentas = [
      cuenta(1_000_000, { id: 'a' }),
      cuenta(-200_000,  { id: 'b' }),
      cuenta(5_000_000, { id: 'c', activa: false }),
    ];
    updSaldo();
    expect(calcularTotalCuentas(S.cuentas)).toBe(800_000);
    expect(elSaldo().textContent).toBe('$800.000');
  });
});

// ── DETALLE POR CUENTA EN ESCRITORIO (IN.9c, ADR 057 D3) ─────────────────────

describe('updSaldo() - detalle por cuenta en columna propia (escritorio)', () => {
  const elPartes = () => document.getElementById('saldo-partes');
  const elPanel  = () => document.getElementById('panel-cuentas-detalle');
  const elLista  = () => document.getElementById('cuentas-detalle-lista');
  const elDesc   = () => document.getElementById('saldo-desc');

  afterEach(restaurarAncho);

  beforeEach(() => {
    anchoDe(false);
    S.cuentas = [
      cuenta(1_450_000, { id: 'c1', nombre: 'Bancolombia', banco: 'Bancolombia', tipo: 'Ahorros' }),
      cuenta(685_000,   { id: 'c2', nombre: 'Nequi',       banco: 'Nequi',       tipo: 'Ahorros' }),
      cuenta(350_000,   { id: 'c3', nombre: 'Efectivo',    banco: 'Efectivo',    tipo: 'Efectivo' }),
    ];
    updSaldo();
  });

  it('la columna se muestra siempre, con una fila por cuenta', () => {
    expect(elPanel().hidden).toBe(false);
    expect(elLista().querySelectorAll('.hero-inicio__cuenta').length).toBe(3);
    expect(elLista().innerHTML).toContain('Bancolombia');
    expect(elLista().innerHTML).toContain('$1.450.000');
    expect(elLista().querySelectorAll('.bank-avatar').length).toBe(3);
  });

  it('las fichas de la portada no salen: el detalle vive al lado', () => {
    expect(elPartes().hidden).toBe(true);
    expect(elPartes().innerHTML).toBe('');
  });

  it('el conteo del hero convive con la columna: el detalle ya no ocupa su sitio', () => {
    expect(elDesc().hidden).toBe(false);
    expect(elDesc().textContent).toBe('efectivo + 2 cuentas bancarias');
  });

  it('un solo ojo cubre el total y la columna: ningún saldo real toca el DOM', () => {
    S.config.ocultarSaldo = true;
    updSaldo();
    expect(elSaldo().textContent).toBe(SALDO_MASCARA);
    const saldos = [...elLista().querySelectorAll('.hero-inicio__cuenta-saldo')];
    expect(saldos.length).toBe(3);
    for (const s of saldos) expect(s.textContent).toBe(SALDO_MASCARA_CUENTA);
    expect(document.body.innerHTML).not.toContain('1.450.000');
    expect(document.body.innerHTML).not.toContain('685.000');
    expect(document.body.innerHTML).not.toContain('350.000');
  });

  it('sin cuentas: la columna se oculta y se vacía', () => {
    S.cuentas = [];
    updSaldo();
    expect(elPanel().hidden).toBe(true);
    expect(elLista().innerHTML).toBe('');
  });

  it('al pasar a móvil la columna se vacía: nada de saldos en un DOM que no se ve', () => {
    expect(elLista().innerHTML).not.toBe('');
    anchoDe(true);
    updSaldo();
    expect(elPanel().hidden).toBe(true);
    expect(elLista().innerHTML).toBe('');
    expect(elPartes().hidden).toBe(false);
  });

  it('el nombre de la cuenta se escapa también en la columna', () => {
    S.cuentas = [cuenta(100, { id: 'c1', nombre: '<img src=x onerror=alert(1)>', banco: 'Nequi', tipo: 'Ahorros' })];
    updSaldo();
    expect(elLista().querySelector('img')).toBeNull();
    expect(elLista().innerHTML).toContain('&lt;img');
  });
});

// ── CIERRE DE INICIO SEGÚN EL ANCHO (DSK.1a, ADR 070 D2) ────────────────────
// En escritorio Inicio avisa, no resume: Accesos rápidos y Actividad reciente
// salieron del DOM (escritorio era su único hogar) y el Resumen semanal se
// fuerza oculto por ancho, porque bajo 1024px sigue vivo.

describe('renderAll() - cierre de Inicio según el ancho', () => {
  // De los tres modulos que el ADR 070 D2 retiro de Inicio en escritorio, dos
  // salieron tambien de movil con el ADR 087 y ya no estan en el DOM. Lo que
  // queda por decidir aca es solo Accesos rapidos, cuyo motivo si era de ancho:
  // en movil no hay barra lateral.
  beforeEach(() => {
    document.body.innerHTML = `
      <div id="accesos-actividad-movil" hidden></div>
      <div id="panel-cuentas-detalle"></div>`;
    S.cuentas = [];
    S.config  = {};
  });

  afterEach(restaurarAncho);

  it('en escritorio oculta Accesos rapidos: la barra lateral ya los tiene', () => {
    anchoDe(false);
    renderAll();
    expect(document.getElementById('accesos-actividad-movil').hidden).toBe(true);
  });

  it('en movil los revela: no hay barra lateral que los duplique', () => {
    anchoDe(true);
    renderAll();
    expect(document.getElementById('accesos-actividad-movil').hidden).toBe(false);
  });

  it('no deja rastro de los dos paneles retirados', () => {
    anchoDe(true);
    renderAll();
    expect(document.getElementById('panel-resumen')).toBeNull();
    expect(document.getElementById('panel-actividad-reciente')).toBeNull();
  });
});

// ── updSaludo() - saludo dinámico (IN.6a, ADR 028 D3) ────────────────────────

describe('updSaludo()', () => {
  /** Réplica del header de perfil de index.html (IN.8d, ADR 034 D8). */
  beforeEach(() => {
    document.body.innerHTML = `
      <header class="section__header perfil-inicio">
        <h1 class="sr-only" id="title-dash">Tu resumen</h1>
        <span class="perfil-inicio__avatar" id="perfil-avatar" aria-hidden="true" hidden></span>
        <button class="perfil-inicio__avatar-btn" id="perfil-boton" type="button"
                data-action="perfil-abrir" aria-haspopup="dialog"
                aria-label="Tu perfil, Familia y Ajustes"></button>
        <div class="perfil-inicio__saludo">
          <p class="perfil-inicio__franja" id="saludo-franja"></p>
          <p class="perfil-inicio__nombre" id="saludo-inicio" hidden></p>
        </div>
      </header>`;
    S.perfil = { nombre: 'Esteban', smmlv: 0 };
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  const elFranja = () => document.getElementById('saludo-franja');
  const elNombre = () => document.getElementById('saludo-inicio');
  const elAvatar = () => document.getElementById('perfil-avatar');

  it('saluda "Buenos días," entre las 5 y las 11, con el nombre en la línea 2', () => {
    vi.setSystemTime(new Date(2026, 6, 5, 8, 0));
    updSaludo();
    expect(elFranja().textContent).toBe('Buenos días,');
    expect(elNombre().textContent).toBe('Esteban');
    expect(elNombre().hidden).toBe(false);
  });

  it('saluda "Buenas tardes," entre las 12 y las 18', () => {
    vi.setSystemTime(new Date(2026, 6, 5, 15, 0));
    updSaludo();
    expect(elFranja().textContent).toBe('Buenas tardes,');
    expect(elNombre().textContent).toBe('Esteban');
  });

  it('saluda "Buenas noches," de 19 a 23 y de 0 a 4', () => {
    vi.setSystemTime(new Date(2026, 6, 5, 21, 0));
    updSaludo();
    expect(elFranja().textContent).toBe('Buenas noches,');

    vi.setSystemTime(new Date(2026, 6, 5, 3, 0));
    updSaludo();
    expect(elFranja().textContent).toBe('Buenas noches,');
  });

  it('el avatar muestra las iniciales del nombre (1 palabra → 1 letra)', () => {
    vi.setSystemTime(new Date(2026, 6, 5, 8, 0));
    updSaludo();
    expect(elAvatar().hidden).toBe(false);
    expect(elAvatar().textContent).toBe('E');
  });

  it('con dos o más palabras toma las iniciales de las dos primeras', () => {
    S.perfil = { nombre: 'juan pérez gómez', smmlv: 0 };
    vi.setSystemTime(new Date(2026, 6, 5, 8, 0));
    updSaludo();
    expect(elAvatar().textContent).toBe('JP');
  });

  it('sin nombre: la franja saluda sola (sin coma) y nombre y avatar se ocultan', () => {
    S.perfil = { nombre: '', smmlv: 0 };
    vi.setSystemTime(new Date(2026, 6, 5, 8, 0));
    updSaludo();
    expect(elFranja().textContent).toBe('Buenos días');
    expect(elNombre().hidden).toBe(true);
    expect(elAvatar().hidden).toBe(true);
    expect(elAvatar().textContent).toBe('');
  });

  // MV2.15c (ADR 099 D6): el avatar de móvil es un botón y dice a dónde lleva.
  it('el botón de móvil lleva las iniciales y nombra la hoja que abre', () => {
    S.perfil = { nombre: 'Laura Gómez', smmlv: 0 };
    vi.setSystemTime(new Date(2026, 6, 5, 8, 0));
    updSaludo();
    const boton = document.getElementById('perfil-boton');
    expect(boton.textContent).toBe('LG');
    expect(boton.getAttribute('aria-label')).toBe('Laura Gómez: tu perfil, Familia y Ajustes');
  });

  it('sin nombre el botón no desaparece: es la puerta a Ajustes en móvil', () => {
    S.perfil = { nombre: '', smmlv: 0 };
    vi.setSystemTime(new Date(2026, 6, 5, 8, 0));
    updSaludo();
    const boton = document.getElementById('perfil-boton');
    expect(boton.hidden).toBe(false);
    expect(boton.querySelector('use').getAttribute('href')).toBe('#i-personales');
    expect(boton.getAttribute('aria-label')).toBe('Tu perfil, Familia y Ajustes');
  });

  it('S.perfil ausente no revienta y saluda sin nombre', () => {
    S.perfil = undefined;
    vi.setSystemTime(new Date(2026, 6, 5, 8, 0));
    expect(() => updSaludo()).not.toThrow();
    expect(elFranja().textContent).toBe('Buenos días');
  });

  it('no-op si los contenedores no existen', () => {
    document.body.innerHTML = '';
    expect(() => updSaludo()).not.toThrow();
  });
});

// ── COALESCER DE RENDERS (PERF.6) ────────────────────────────────────────────

describe('programarRender() - coalescer de renders reactivos (PERF.6)', () => {
  it('no pinta en el mismo tick: el render corre en el microtask', async () => {
    const fn = vi.fn();
    programarRender(fn);
    expect(fn).not.toHaveBeenCalled();
    await Promise.resolve();
    expect(fn).toHaveBeenCalledTimes(1);
  });

  it('colapsa N agendas del mismo render en un solo pintado', async () => {
    const fn = vi.fn();
    for (let i = 0; i < 12; i++) programarRender(fn);
    await Promise.resolve();
    expect(fn).toHaveBeenCalledTimes(1);
  });

  it('renders distintos corren todos, una vez cada uno', async () => {
    const a = vi.fn();
    const b = vi.fn();
    programarRender(a);
    programarRender(b);
    programarRender(a);
    await Promise.resolve();
    expect(a).toHaveBeenCalledTimes(1);
    expect(b).toHaveBeenCalledTimes(1);
  });

  it('agendar en un tick posterior vuelve a pintar', async () => {
    const fn = vi.fn();
    programarRender(fn);
    await Promise.resolve();
    programarRender(fn);
    await Promise.resolve();
    expect(fn).toHaveBeenCalledTimes(2);
  });

  it('un render que lanza no deja sin pintar a los demás', async () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const revienta = vi.fn(() => { throw new Error('render roto'); });
    const sano = vi.fn();
    programarRender(revienta);
    programarRender(sano);
    await Promise.resolve();
    expect(revienta).toHaveBeenCalledTimes(1);
    expect(sano).toHaveBeenCalledTimes(1);
    expect(spy).toHaveBeenCalled();
    spy.mockRestore();
  });

  it('un render que agenda otro render no entra en bucle en el mismo vaciado', () => {
    const interno = vi.fn();
    const externo = vi.fn(() => programarRender(interno));
    programarRender(externo);
    vaciarRendersProgramados();
    expect(externo).toHaveBeenCalledTimes(1);
    expect(interno).not.toHaveBeenCalled();
    vaciarRendersProgramados();
    expect(interno).toHaveBeenCalledTimes(1);
  });

  it('ignora lo que no es función', async () => {
    expect(() => programarRender(null)).not.toThrow();
    expect(() => programarRender('renderizame')).not.toThrow();
    await Promise.resolve();
  });

  it('vaciarRendersProgramados() deja la cola vacía', () => {
    const fn = vi.fn();
    programarRender(fn);
    vaciarRendersProgramados();
    vaciarRendersProgramados();
    expect(fn).toHaveBeenCalledTimes(1);
  });
});

// ── LOS PANELES DE INICIO (PERF.21) ─────────────────────────────

describe('programarRenderDeInicio()', () => {
  const _idle = globalThis.requestIdleCallback;
  let reposar;

  beforeEach(() => {
    reposar = null;
    globalThis.requestIdleCallback = (fn) => { reposar = fn; };
  });
  afterEach(() => {
    globalThis.requestIdleCallback = _idle;
    location.hash = '#gast';
  });

  it('en Inicio se pinta al final del tick, como siempre', () => {
    location.hash = '#dash';
    const fn = vi.fn();
    programarRenderDeInicio(fn);
    vaciarRendersProgramados();
    expect(fn).toHaveBeenCalledTimes(1);
    expect(reposar).toBeNull();
  });

  it('en otra sección espera a que el teléfono quede libre, y una sola vez', () => {
    location.hash = '#gast';
    const fn = vi.fn();
    programarRenderDeInicio(fn);
    programarRenderDeInicio(fn);
    vaciarRendersProgramados();
    expect(fn).not.toHaveBeenCalled();
    reposar();
    vaciarRendersProgramados();
    expect(fn).toHaveBeenCalledTimes(1);
  });

  it('si la persona vuelve a Inicio antes, se pinta al llegar', () => {
    location.hash = '#gast';
    const fn = vi.fn();
    programarRenderDeInicio(fn);
    location.hash = '#dash';
    window.dispatchEvent(new Event('hashchange'));
    vaciarRendersProgramados();
    expect(fn).toHaveBeenCalledTimes(1);
    reposar();
    vaciarRendersProgramados();
    expect(fn).toHaveBeenCalledTimes(1);
  });
});
