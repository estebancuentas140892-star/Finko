/**
 * gastos-pestanas.test.js - Gastos en cuatro pestañas (GAS.7, ADR 179).
 *
 * Cubre:
 * - D1 (GAS.7a): `#fijos` y `#deudas` son lentes de `sec-compromisos`
 *   (`seccionDelHash`, `renderSmart`, el ojo de la sección), la pestaña manda
 *   sobre el chip (`filtroDeLente`), sin chips en la lista, el hero suma solo
 *   su tipo, el lote paga lo vencido de su tipo y `lentePorPagar` decide a qué
 *   pestaña cae `#compromisos` en el teléfono.
 */

import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { S } from '../../modules/core/state.js';
import { seccionDelHash } from '../../modules/infra/router.js';
import { renderSmart } from '../../modules/infra/render.js';
import { seccionVisible, montosOcultos } from '../../modules/infra/privacidad.js';
import {
  renderListaCompromisos, setFiltroPorPagar, filtroDeLente, lentePorPagar, faltaPorPagarDelMes,
  setGrupoDeudas, grupoDeudasVisible,
} from '../../modules/dominio/compromisos/views/lista.js';
import { irAMesActualBloque } from '../../modules/infra/mes-bloque.js';
import {
  renderFiltrosGastos, renderListaGastos, setFiltroCategoria, textosFilaGasto,
} from '../../modules/dominio/gastos/view.js';
import { abrirCuadro, abrirDia, entrarADia, pedirCuadro } from '../../modules/dominio/gastos/dia.js';

const hoyIso = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

const fijo = (o = {}) => ({
  id: 'f1', descripcion: 'Arriendo', tipo: 'fijo', monto: 900_000,
  frecuencia: 'Mensual', diaPago: 28, categoria: 'Vivienda', activo: true, ...o,
});
const deuda = (o = {}) => ({
  id: 'd1', descripcion: 'Tarjeta Visa', tipo: 'deuda-entidad', saldoTotal: 2_000_000,
  cuotaMensual: 200_000, frecuencia: 'Mensual', diaPago: 28, categoria: 'Tarjeta de crédito',
  activo: true, ...o,
});


/**
 * El día 1 del mes en curso (o `meses` antes), a mediodía local. GAS.9c (ADR
 * 183 D3): sin pagos, lo que vence desde la creación está vencido, así que
 * un compromiso de prueba nace en el mes que el escenario mira.
 */
function _inicioDelMes(meses = 0) {
  const ahora = new Date();
  return new Date(ahora.getFullYear(), ahora.getMonth() + meses, 1, 12).toISOString();
}

describe('las pestañas Fijos y Deudas son lentes de Por pagar (ADR 179 D1)', () => {
  afterEach(() => { location.hash = ''; });

  it('seccionDelHash: fijos y deudas son de compromisos; el resto, de sí mismo', () => {
    expect(seccionDelHash('fijos')).toBe('compromisos');
    expect(seccionDelHash('deudas')).toBe('compromisos');
    expect(seccionDelHash('compromisos')).toBe('compromisos');
    expect(seccionDelHash('gast')).toBe('gast');
    expect(seccionDelHash('no-existe')).toBe('no-existe');
  });

  it('renderSmart pinta Por pagar en las dos pestañas y no en otra sección', () => {
    let veces = 0;
    for (const h of ['#fijos', '#deudas', '#compromisos', '#gast']) {
      location.hash = h;
      renderSmart(() => { veces += 1; }, 'compromisos');
    }
    expect(veces).toBe(3);
  });

  it('GAS.13d (ADR 188 D4): cada pestaña tiene su ojo; sin el suyo sigue el de Por pagar', () => {
    location.hash = '#deudas';
    expect(seccionVisible()).toBe('deudas');
    expect(montosOcultos('deudas', { ocultarPorSeccion: { compromisos: true } })).toBe(true);
    expect(montosOcultos('fijos', { ocultarPorSeccion: { compromisos: true, fijos: false } })).toBe(false);
  });

  it('filtroDeLente: la pestaña da su tipo; Por pagar no da ninguno', () => {
    expect(filtroDeLente('fijos')).toBe('fijo');
    expect(filtroDeLente('deudas')).toBe('deuda');
    expect(filtroDeLente('compromisos')).toBeNull();
  });
});

describe('la lista y el hero dentro de una pestaña (ADR 179 D1)', () => {
  beforeEach(() => {
    document.body.innerHTML = '<div id="lista-compromisos"></div>';
    S.compromisos = [fijo(), deuda()];
    S.gastos = [];
    setFiltroPorPagar('todo');
    irAMesActualBloque();
  });
  afterEach(() => {
    setFiltroPorPagar('todo');
    location.hash = '';
  });

  it('en Fijos no hay chips y solo van los fijos, aunque el chip diga Deudas', () => {
    setFiltroPorPagar('deuda');
    location.hash = '#fijos';
    renderListaCompromisos();
    expect(document.querySelector('.filtros-bar')).toBeNull();
    expect([...document.querySelectorAll('.deuda-card')].map(c => c.dataset.id)).toEqual(['f1']);
  });

  it('en Deudas solo van las deudas', () => {
    location.hash = '#deudas';
    renderListaCompromisos();
    expect([...document.querySelectorAll('.deuda-card')].map(c => c.dataset.id)).toEqual(['d1']);
  });

  it('en Por pagar (escritorio) siguen los cuatro chips', () => {
    location.hash = '#compromisos';
    renderListaCompromisos();
    expect(document.querySelectorAll('.filtros-bar .chip')).toHaveLength(4);
  });

  it('el hero suma solo el tipo de la pestaña', () => {
    location.hash = '#fijos';
    expect(faltaPorPagarDelMes().total).toBe(900_000);
    location.hash = '#deudas';
    expect(faltaPorPagarDelMes().total).toBe(200_000);
    location.hash = '#compromisos';
    expect(faltaPorPagarDelMes().total).toBe(1_100_000);
  });
});

describe('lentePorPagar(): a qué pestaña cae #compromisos en el teléfono', () => {
  beforeEach(() => {
    S.gastos = [];
    setFiltroPorPagar('todo');
  });
  afterEach(() => setFiltroPorPagar('todo'));

  it('el chip que trae quien llega manda', () => {
    S.compromisos = [fijo(), deuda()];
    setFiltroPorPagar('deuda');
    expect(lentePorPagar()).toBe('deudas');
    setFiltroPorPagar('fijo');
    expect(lentePorPagar()).toBe('fijos');
  });

  it('sin chip, la que tiene algo vencido', () => {
    const dia = new Date().getDate();
    if (dia < 2) return; // el día 1 no hay nada vencido todavía
    S.compromisos = [
      fijo({ diaPago: 28, fechaCreacion: _inicioDelMes() }),
      deuda({ diaPago: 1, fechaCreacion: _inicioDelMes() }),
    ];
    // Solo la deuda venció (el día 1); el fijo vence el 28.
    if (dia >= 28) return;
    expect(lentePorPagar()).toBe('deudas');
  });

  it('sin vencidos: Fijos si hay fijos, Deudas si solo hay deudas', () => {
    S.compromisos = [fijo({ diaPago: 28 }), deuda({ diaPago: 28 })];
    if (new Date().getDate() >= 28) return;
    expect(lentePorPagar()).toBe('fijos');
    S.compromisos = [deuda({ diaPago: 28 })];
    expect(lentePorPagar()).toBe('deudas');
    S.compromisos = [];
    expect(lentePorPagar()).toBe('fijos');
  });

  it('un fijo vencido y pagado no cuenta como vencido', () => {
    // La deuda del 28 tiene que estar por venir: del 28 en adelante ya venció.
    if (new Date().getDate() < 2 || new Date().getDate() >= 28) return;
    S.compromisos = [fijo({ id: 'f9', diaPago: 1, fechaCreacion: _inicioDelMes() }), deuda({ diaPago: 28 })];
    S.gastos = [{ id: 'g1', compromisoId: 'f9', monto: 900_000, categoria: 'Gastos fijos', fecha: hoyIso() }];
    expect(lentePorPagar()).toBe('fijos');
  });
});

describe('Día a día en el teléfono (ADR 276)', () => {
  const original = window.matchMedia;
  const g = (id, categoria, monto, fecha = hoyIso(), extra = {}) => ({ id, categoria, monto, fecha, cuentaId: 'c1', ...extra });
  const texto = sel => document.querySelector(sel)?.textContent.replace(/\s+/g, ' ').trim();
  const pintar = () => { renderFiltrosGastos(); renderListaGastos(); };

  beforeEach(() => {
    window.matchMedia = (q) => ({ matches: true, media: q, addEventListener() {}, removeEventListener() {} });
    document.body.innerHTML = '<div id="panel-filtros-gastos"></div><div id="lista-gastos"></div>';
    S.cuentas = [{ id: 'c1', nombre: 'Nequi', banco: 'Nequi', activa: true, saldo: 0 }];
    S.compromisos = [];
    S.presupuestos = [];
    S.config = { nivel: 'intermedio' };
    irAMesActualBloque();
    setFiltroCategoria(null);
    abrirCuadro();
  });
  afterEach(() => {
    window.matchMedia = original;
    setFiltroCategoria(null);
    document.body.innerHTML = '';
  });

  it('la cifra cuenta el día a día y aclara lo que no cuenta; sin chips ni ojo en la tarjeta', () => {
    S.gastos = [g('a', 'Mercado', 1_000), g('b', 'Café', 2_000), g('c', 'Gastos fijos', 9_000)];
    pintar();
    expect(texto('.dia-total')).toBe('$3.000');
    expect(texto('.dia-cabeza__cuantos')).toBe('Sin contar fijos ni deudas');
    expect(document.querySelector('.filtros-bar, [data-action="gastos-filtrar-cat"], .hero-gastos__ojo')).toBeNull();
  });

  it('un filtro que venía de escritorio no sobrevive', () => {
    S.gastos = [g('a', 'Restaurantes', 200_000), g('b', 'Mercado', 5_000)];
    setFiltroCategoria('Restaurantes');
    pintar();
    expect(texto('.dia-total')).toBe('$205.000');
    expect(document.querySelectorAll('.dia-gasto')).toHaveLength(2);
  });

  it('dos cuadros, uno abierto: cuántos gastos van y en qué se va más (ADR 317 y 327)', () => {
    S.gastos = ['Mercado', 'Café', 'Ropa', 'Salud', 'Antojos', 'Mascotas', 'Mercado'].map((c, i) => g(`x${i}`, c, 1_000 * (i + 1)));
    pintar();
    const cuadros = () => [...document.querySelectorAll('.cuadro')].map(c => [c.textContent.replace(/\s+/g, ' ').trim(), c.getAttribute('aria-pressed')]);
    expect(cuadros()).toEqual([['Historial 7 gastos', 'true'], ['En qué se va Mercado', 'false']]);
    expect(document.querySelector('.dia-pieza, [href="#analisis"]')).toBeNull();
    abrirCuadro('en-que');
    pintar();
    expect(cuadros().map(c => c[1])).toEqual(['false', 'true']);
    expect(document.querySelector('.dia-gasto')).toBeNull();
    expect(texto('[href="#analisis"]')).toBe('Ver más en Análisis');
    S.gastos = [g('a', 'Mercado', 1_000)];
    pintar();
    expect(cuadros().map(c => c[0])).toEqual(['Historial 1 gasto', 'En qué se va Mercado']);
  });

  it('para qué sirve el cuadro: solo la primera vez, en cualquier nivel', () => {
    S.gastos = [g('a', 'Mercado', 1_000)];
    S.config = { nivel: 'principiante', cuadrosVistos: ['historial'] };
    pintar();
    expect(document.querySelector('.dia-para')).toBeNull();
    abrirCuadro('en-que');
    pintar();
    expect(texto('.dia-para')).toBe('Dónde se te va más dinero.');
  });

  it('al entrar abre Historial, salvo que un consejo pida el otro, y solo esa vez', () => {
    S.gastos = [g('a', 'Mercado', 1_000)];
    const abierto = () => { pintar(); return document.querySelector('.cuadro[aria-pressed="true"]').dataset.cuadro; };
    pedirCuadro('en-que');
    entrarADia();
    expect(abierto()).toBe('en-que');
    entrarADia();
    expect(abierto()).toBe('historial');
  });

  it('las piezas: la más grande dice lo que queda del límite; la que se pasó, avisa', () => {
    S.gastos = [g('a', 'Mercado', 500), g('b', 'Restaurantes', 300), g('c', 'Ropa', 200)];
    S.presupuestos = [{ id: 'p1', categoria: 'Mercado', montoMensual: 900, activo: true }, { id: 'p2', categoria: 'Restaurantes', montoMensual: 100, activo: true }];
    abrirCuadro('en-que');
    pintar();
    const [mercado, restaurantes] = document.querySelectorAll('.dia-pieza');
    expect(mercado.textContent).toContain('Quedan $400 de tu límite');
    expect(mercado.querySelector('.dia-barra')).not.toBeNull();
    expect(restaurantes.querySelector('.dia-pieza__paso').textContent).toBe('Te pasaste $200');
    expect(restaurantes.getAttribute('aria-label')).toBe('Restaurantes, $300, te pasaste $200. Ver sus gastos');
  });

  it('cada nivel ve lo suyo: Principiante sin porcentajes; Avanzado con ellos y con el ritmo', () => {
    S.gastos = [g('a', 'Mercado', 600), g('b', 'Ropa', 400)];
    S.config = { nivel: 'principiante' };
    pintar();
    expect(document.querySelector('.dia-gasto__textos > span')).toBeNull();
    abrirCuadro('en-que');
    pintar();
    expect(texto('.dia-pieza')).toContain('Es donde más se te va');
    expect(document.querySelector('.dia-pieza__pct, .dia-media')).toBeNull();
    S.config = { nivel: 'avanzado' };
    pintar();
    expect(texto('.dia-pieza__pct')).toBe('60 %');
    expect(texto('.dia-media')).toContain('Promedio diario');
  });

  it('con el ojo cerrado no se ve ni el monto ni el tamaño', () => {
    S.gastos = [g('a', 'Mercado', 540), g('b', 'Ropa', 10)];
    S.config = { nivel: 'avanzado', ocultarPorSeccion: { gast: true } };
    pintar();
    expect(texto('[data-cuadro="historial"]')).toBe('Historial 2 gastos');
    expect(document.body.textContent).not.toMatch(/540/);
    abrirCuadro('en-que');
    pintar();
    expect(document.querySelectorAll('.dia-pieza')).toHaveLength(2);
    expect([...document.querySelectorAll('.dia-pieza')].every(p => p.classList.contains('dia-pieza--linea'))).toBe(true);
    expect(document.querySelector('.dia-pieza--fuerte, .dia-pieza__pct, .dia-barra')).toBeNull();
    expect(document.body.textContent).not.toMatch(/540/);
  });

  it('un día largo muestra seis; "Ver N más" los abre todos', () => {
    S.gastos = Array.from({ length: 9 }, (_, i) => g(`d${i}`, 'Café', 1_000 * (i + 1)));
    pintar();
    expect(document.querySelectorAll('.dia-gasto')).toHaveLength(6);
    expect(texto('[data-action="gastos-dia-mas"]')).toBe('Ver 3 más');
    abrirDia(hoyIso());
    pintar();
    expect(document.querySelectorAll('.dia-gasto')).toHaveLength(9);
  });

  it.each(['principiante', 'intermedio', 'avanzado'])('la categoría queda escrita si el dibujo no la dice, en %s', (nivel) => {
    S.config = { nivel };
    S.categoriasPersonalizadas = [{ nombre: 'Peluches', icono: 'i-gift' }];
    S.gastos = [g('a', 'Peluches', 3_000, hoyIso(), { nota: 'Un oso' }), g('b', 'Otros', 2_000, hoyIso(), { nota: 'Una rifa' }), g('c', 'Entretenimiento', 1_000, hoyIso(), { nota: 'Netflix' })];
    pintar();
    const debajo = id => document.querySelector(`.dia-gasto[data-id="${id}"] .dia-gasto__textos > span:not(.sr-only)`)?.textContent;
    expect(['a', 'b', 'c'].map(debajo)).toEqual(['Peluches', 'Otros', undefined]);
  });

  it('la fila: su logo, cómo se llama y su monto; la categoría la dice el dibujo (ADR 327 D7)', () => {
    S.gastos = [g('a', 'Mercado', 385_500, hoyIso(), { nota: 'Compra <b>grande</b>' }), g('b', 'Café', 2_500)];
    pintar();
    const [compra, cafe] = ['a', 'b'].map(id => document.querySelector(`.dia-gasto[data-id="${id}"]`));
    expect(compra.querySelector('.dia-gasto__textos b').textContent).toBe('Compra <b>grande</b>');
    // Para un lector de pantalla sigue escrita.
    expect([...compra.querySelectorAll('.dia-gasto__textos > span')].map(e => [e.className, e.textContent])).toEqual([['sr-only', ', Mercado']]);
    // Con qué se pagó va junto al valor, sin tapar el dibujo (ADR 353 D6).
    expect(compra.querySelector('.dia-logo .bank-avatar')).toBeNull();
    expect(compra.querySelector('.dia-gasto__fin > .dia-gasto__banco .bank-avatar')).not.toBeNull();
    // Si se llama igual que su categoría, no se repite.
    expect(cafe.querySelector('.dia-gasto__textos > span')).toBeNull();
  });

  it('sin gastos: qué se verá aquí y el botón para anotar', () => {
    S.gastos = [];
    pintar();
    expect(texto('.dia-vacio')).toContain('aquí verás en qué se te va');
    expect(document.querySelector('.dia-vacio__boton').dataset.action).toBe('registrar-segun-seccion');
    expect(document.getElementById('lista-gastos').innerHTML).toBe('');
    expect(document.querySelector('.cuadro')).toBeNull();
  });

  it('lo pequeño que se repite no va en el teléfono: ese consejo sale en Inicio; en el computador sigue', () => {
    // GAS.11b: Antojos es deseo sin preguntar; Café ya pregunta (ADR 186 D5).
    S.gastos = [g('x', 'Mercado', 300_000), ...Array.from({ length: 12 }, (_, i) => g(`c${i}`, 'Antojos', 9_000))];
    pintar();
    expect(document.querySelector('.sugerencia, .gastos-insight')).toBeNull();
    expect(document.querySelectorAll('.dia-gasto').length).toBeGreaterThan(0);
    window.matchMedia = q => ({ matches: false, media: q, addEventListener() {}, removeEventListener() {} });
    pintar();
    expect(document.querySelector('#lista-gastos .gastos-insight').textContent).toContain('$108.000');
  });


  it('no repinta si nada cambió: quien iba leyendo no pierde el foco', () => {
    S.gastos = [g('a', 'Mercado', 1_000)];
    abrirCuadro('en-que');
    pintar();
    const antes = document.querySelector('.dia-pieza');
    pintar();
    expect(document.querySelector('.dia-pieza')).toBe(antes);
  });

  it('en escritorio, con un chip, la fila no repite la categoría', () => {
    expect(textosFilaGasto({ categoria: 'Restaurantes', descripcion: 'Cena', cuentaId: 'c1' }, S.cuentas, { conCategoria: false }).subtitulo).toBe('Nequi');
    expect(textosFilaGasto({ categoria: 'Restaurantes', descripcion: 'Cena', cuentaId: 'c1' }, S.cuentas).subtitulo).toBe('Restaurantes · Nequi');
  });
});

describe('Deudas como inventario (GAS.8e, ADR 182 D5)', () => {
  afterEach(() => setGrupoDeudas(null));

  it('la tarjeta suma lo que se debe, las cuotas y la parte de cada grupo', async () => {
    const { htmlHeroDeudas } = await import('../../modules/dominio/compromisos/views/hero.js');
    const div = document.createElement('div');
    div.innerHTML = htmlHeroDeudas([
      deuda({ saldoTotal: 2_000_000, cuotaMensual: 200_000 }),
      deuda({ id: 'p1', tipo: 'deuda-personal', saldoTotal: 500_000, cuotaMensual: 0 }),
      deuda({ id: 'z', saldoTotal: 0 }),
    ], false);
    // SIT.1b (ADR 202 D2): "Debes en total" y el mes, sin punto.
    expect(div.querySelector('.hero-compromisos__label').textContent).toMatch(/^Debes en total [a-z]+$/);
    expect(div.querySelector('.hero-compromisos__valor').textContent).toBe('$2.500.000');
    // GAS.10g (ADR 185 D8): "Cuotas de noviembre: $200.000", la cifra en negrita.
    expect(div.querySelector('.hero-compromisos__linea').textContent).toMatch(/^Cuotas de [a-z]+: \$200\.000$/);
    expect(div.querySelector('.hero-compromisos__linea strong').textContent).toBe('$200.000');
    // GAS.15c: sin la leyenda de entidades y personas (la dicen las pestañas).
    // SIT.2b (ADR 203 D6): sin pagos en el mes no se dibuja la barra vacía.
    expect(div.querySelectorAll('.hero-gastos__ley')).toHaveLength(0);
    expect(div.querySelector('.hero-deudas__barra')).toBeNull();
  });

  it('con el ojo puesto no va la barra, y saldado todo lo dice', async () => {
    const { htmlHeroDeudas } = await import('../../modules/dominio/compromisos/views/hero.js');
    const div = document.createElement('div');
    div.innerHTML = htmlHeroDeudas([deuda()], true);
    expect(div.querySelector('.hero-gastos__reparto')).toBeNull();
    div.innerHTML = htmlHeroDeudas([deuda({ saldoTotal: 0 })], false);
    expect(div.querySelector('.hero-compromisos__linea').textContent).toBe('Ya no le debes nada a nadie');
  });

  it('GAS.13h (ADR 188 D7): en un mes pasado dice lo que se debía al cierre de ese mes', async () => {
    const { htmlHeroDeudas, saldoDeudaAlCierre } = await import('../../modules/dominio/compromisos/views/hero.js');
    const visa = deuda({ id: 'v', saldoTotal: 800_000, fechaCreacion: '2026-08-01' });
    const gastos = [
      { id: 'a1', compromisoId: 'v', categoria: 'Deudas', monto: 200_000, fecha: '2026-11-05' },
      { id: 'c1', compromisoId: 'v', consumoTC: true, categoria: 'Mercado', monto: 50_000, fecha: '2026-11-06' },
      { id: 'a0', compromisoId: 'v', categoria: 'Deudas', monto: 100_000, fecha: '2026-10-05' },
    ];
    expect(saldoDeudaAlCierre(visa, gastos, '2026-10')).toBe(950_000);
    expect(saldoDeudaAlCierre({ ...visa, fechaCreacion: '2026-11-02' }, gastos, '2026-10')).toBe(0);
    const div = document.createElement('div');
    div.innerHTML = htmlHeroDeudas([visa], false, { gastos, prefijoMes: '2026-10', hoyDate: new Date(2026, 10, 21) });
    expect(div.querySelector('.hero-compromisos__label').textContent).toMatch(/^Debías al cierre de/);
    expect(div.querySelector('.hero-compromisos__valor').textContent.replace(/\s/g, '')).toBe('$950.000');
  });

  it('la puerta sola cae en entidades, salvo que solo haya deudas con personas', () => {
    expect(grupoDeudasVisible(2, 1)).toBe('entidad');
    expect(grupoDeudasVisible(0, 1)).toBe('persona');
    expect(grupoDeudasVisible(0, 0)).toBe('entidad');
    setGrupoDeudas('persona');
    expect(grupoDeudasVisible(2, 0)).toBe('persona');
    setGrupoDeudas('otra');
    expect(grupoDeudasVisible(2, 0)).toBe('entidad');
  });
});

describe('Cada pestaña con su resumen (GAS.9b, ADR 183 D2)', () => {
  it('esDelDiaADia: fuera las internas y todo pago de un fijo o una deuda; la compra con tarjeta sí cuenta', async () => {
    const { esDelDiaADia } = await import('../../modules/dominio/gastos/logic.js');
    expect(esDelDiaADia({ categoria: 'Mercado' })).toBe(true);
    expect(esDelDiaADia({ categoria: 'Gastos fijos', compromisoId: 'f1' })).toBe(false);
    expect(esDelDiaADia({ categoria: 'Streaming', compromisoId: 'f1' })).toBe(false);
    expect(esDelDiaADia({ categoria: 'Restaurantes', compromisoId: 't1', consumoTC: true })).toBe(true);
    expect(esDelDiaADia({ categoria: 'Deudas' })).toBe(false);
  });

  it('la tarjeta de Deudas habla del mes del encabezado: lo pagado en cuotas', async () => {
    const { htmlHeroDeudas } = await import('../../modules/dominio/compromisos/views/hero.js');
    const div = document.createElement('div');
    const deudas = [deuda({ saldoTotal: 2_000_000, cuotaMensual: 200_000 })];
    const gastos = [
      { id: 'a', compromisoId: 'd1', categoria: 'Deudas', monto: 150_000, fecha: '2026-10-05' },
      { id: 'b', compromisoId: 'd1', categoria: 'Restaurantes', monto: 90_000, fecha: '2026-10-07', consumoTC: true },
    ];
    const hoyDate = new Date(2026, 10, 19);
    div.innerHTML = htmlHeroDeudas(deudas, false, { gastos, prefijoMes: '2026-10', hoyDate });
    expect(div.querySelector('.hero-compromisos__linea').textContent).toBe('En octubre pagaste $150.000 en cuotas');
    div.innerHTML = htmlHeroDeudas(deudas, false, { gastos, prefijoMes: '2026-11', hoyDate });
    expect(div.querySelector('.hero-compromisos__linea').textContent).toBe('Cuotas de noviembre: $200.000');
    gastos.push({ id: 'c', compromisoId: 'd1', categoria: 'Deudas', monto: 200_000, fecha: '2026-11-03' });
    div.innerHTML = htmlHeroDeudas(deudas, false, { gastos, prefijoMes: '2026-11', hoyDate });
    expect(div.querySelector('.hero-compromisos__linea').textContent).toBe('Pagaste $200.000 de $200.000 en cuotas de noviembre');
    expect(div.querySelector('.hero-deudas__barra-fill').style.width).toBe('100%');
  });
});
