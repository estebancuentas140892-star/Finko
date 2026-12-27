/**
 * dictado.test.js - Cuéntale a Finko (DIC.1, ADR 242).
 *
 * Cubre:
 * - interpretarDictado(): el monto dicho con cifras, con palabras, con "mil",
 *   "millones", "lucas" y "y medio"; cuál gana entre varios; lo que no es un
 *   monto (un día, un año, una cantidad).
 * - La fecha: hoy, ayer, anoche, antier, hace N días, el lunes, el 15 de
 *   diciembre, el 15; nunca una futura.
 * - El lugar, la categoría (la que la persona ya usó gana a las palabras) y
 *   la nota con la compañía ("Supermercado con mi mamá").
 * - El dinero que entra y otra moneda.
 * - propuestaDelDictado(), htmlDictar() y htmlResultadoDictado().
 * - El camino entero sin navegador: dictar, leer y abrir el gasto o el
 *   ingreso con todo puesto, sin guardar nada; y "Hablar" con un
 *   reconocimiento de voz simulado.
 */

import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, it, expect, vi, beforeAll, beforeEach, afterAll, afterEach } from 'vitest';
import { interpretarDictado, propuestaDelDictado, detalleDelDictado } from '../../modules/dominio/documentos/dictado.js';
import { categoriaDelComercio } from '../../modules/dominio/documentos/mensajes.js';
import { htmlDictar, htmlResultadoDictado, DICTAR_SEGUN } from '../../modules/dominio/documentos/view.js';
import { S, createInitialState } from '../../modules/core/state.js';
import { guardar } from '../../modules/infra/crud.js';
import { initAcciones, dispatch } from '../../modules/ui/actions.js';
import { initGastos } from '../../modules/dominio/gastos/index.js';
import { initAccionesIngresos } from '../../modules/dominio/tesoreria/acciones/ingresos.js';
import { initDocumentos } from '../../modules/dominio/documentos/index.js';

/** Sábado 19 de diciembre de 2026. */
const HOY = '2026-12-19';
const leer = (texto, gastos = []) => interpretarDictado({ texto, hoy: HOY, categoriaDelLugar: l => categoriaDelComercio(l, gastos) });
const div = (html) => { const d = document.createElement('div'); d.innerHTML = html; return d; };

describe('interpretarDictado(): el ejemplo de la tarjeta', () => {
  it('"ayer salí con mi mamá a comprar en el supermercado y gasté un total de 120000 pesos"', () => {
    const i = leer('ayer salí con mi mamá a comprar en el supermercado y gasté un total de 120000 pesos');
    expect(i.total.valor).toBe(120_000);
    expect(i.total.confianza).toBe('alta');
    expect(i.fecha.valor).toBe('2026-12-18');
    expect(i.sentido).toBe('sale');
    expect(i.categoria).toBe('Mercado');
    expect(i.nota).toBe('Supermercado con mi mamá');
  });

  it('igual con lo que escribe el dictado del iPhone: "$120.000." y mayúscula', () => {
    const i = leer('Ayer salí con mi mamá a comprar en el supermercado y gasté un total de $120.000.');
    expect(i.total.valor).toBe(120_000);
    expect(i.nota).toBe('Supermercado con mi mamá');
  });
});

describe('interpretarDictado(): el monto', () => {
  it.each([
    ['gasté ciento veinte mil pesos en el almuerzo', 120_000],
    ['pagué 35 mil de taxi', 35_000],
    ['compré gasolina por 80 lucas', 80_000],
    ['el arriendo fue de 1.200.000', 1_200_000],
    ['pagué un millón y medio de la matrícula', 1_500_000],
    ['me salió en 2 millones 300 mil', 2_300_000],
    ['treinta y cinco mil en la droguería', 35_000],
    ['gasté 2000 en un tinto', 2_000],
    ['unos 45k en el cine', 45_000],
    ['1,5 millones en el colegio', 1_500_000],
    ['dos mil quinientos pesos de un pan', 2_500],
  ])('%s', (texto, valor) => {
    expect(leer(texto).total.valor).toBe(valor);
  });

  it('el que sigue a "total" gana; sin él, el que sigue a "pagué"', () => {
    expect(leer('compré 3 cosas de 20 mil y 15 mil, en total 55 mil').total.valor).toBe(55_000);
    expect(leer('llevaba 200 mil y pagué 85 mil').total.valor).toBe(85_000);
  });

  it('"50 mil y 20 mil" son dos valores: gana el mayor y el otro queda para revisar', () => {
    const i = leer('gasté 50 mil en mercado y 20 mil en taxi');
    expect(i.total.valor).toBe(50_000);
    expect(i.total.alternativas).toEqual([20_000]);
    expect(i.total.confianza).toBe('media');
  });

  it('un día, un año o una cantidad no son el monto', () => {
    expect(leer('el 15 de diciembre de 2025 pagué 30 mil').total.valor).toBe(30_000);
    expect(leer('compré 2 panes por 6 mil').total.valor).toBe(6_000);
    expect(leer('hace 3 días fui al cine').total).toBeNull();
    expect(leer('hace 3 días fui al cine').tipo).toBe('desconocido');
  });
});

describe('interpretarDictado(): la fecha', () => {
  it.each([
    ['hoy gasté 10 mil', '2026-12-19'],
    ['esta mañana gasté 10 mil', '2026-12-19'],
    ['ayer gasté 10 mil', '2026-12-18'],
    ['anoche gasté 10 mil', '2026-12-18'],
    ['antier gasté 10 mil', '2026-12-17'],
    ['anteayer gasté 10 mil', '2026-12-17'],
    ['hace 3 días gasté 10 mil', '2026-12-16'],
    ['hace una semana gasté 10 mil', '2026-12-12'],
    ['el lunes gasté 10 mil', '2026-12-14'],
    ['el sábado gasté 10 mil', '2026-12-12'],
    ['el 15 de diciembre gasté 10 mil', '2026-12-15'],
    ['el 20 de diciembre gasté 10 mil', '2025-12-20'],
    ['el 3 de enero de 2026 gasté 10 mil', '2026-01-03'],
    ['el 10 gasté 10 mil', '2026-12-10'],
    ['el 25 gasté 10 mil', '2026-11-25'],
  ])('%s', (texto, fecha) => {
    expect(leer(texto).fecha?.valor).toBe(fecha);
  });

  it('sin fecha queda en null: el formulario pone hoy', () => {
    expect(leer('gasté 10 mil en el almuerzo').fecha).toBeNull();
    expect(interpretarDictado({ texto: 'ayer gasté 10 mil' }).fecha).toBeNull();
  });
});

describe('interpretarDictado(): lugar, categoría y nota', () => {
  it.each([
    ['pagué 35 mil de taxi anoche', 'Bus, taxi y apps', 'Transporte'],
    ['el lunes almorcé con mis compañeros y pagué 28.500', 'Restaurantes', 'Comida con mis compañeros'],
    ['compré gasolina por 80 lucas', 'Carro o moto', 'Carro o moto'],
    ['treinta y cinco mil en la droguería', 'Salud', 'Droguería'],
    ['gasté 60 mil en el veterinario del perro', 'Mascotas', 'Veterinario'],
    ['gasté 2000 en un tinto', 'Café', 'Tinto'],
    ['pagué 40 mil en la peluquería', 'Cuidado personal', 'Peluquería'],
  ])('%s', (texto, categoria, nota) => {
    const i = leer(texto);
    expect(i.categoria).toBe(categoria);
    expect(i.nota).toBe(nota);
  });

  it('un comercio conocido toma su categoría y su nombre', () => {
    const i = leer('gasté ciento veinte mil pesos en el Éxito');
    expect(i.categoria).toBe('Mercado');
    expect(i.nota).toBe('Éxito');
  });

  it('la categoría que la persona ya le dio a ese lugar gana a las palabras', () => {
    const gastos = [{ nota: 'Doña Rosa', categoria: 'Restaurantes', fecha: '2026-12-01' }];
    expect(leer('gasté 20 mil en Doña Rosa', gastos).categoria).toBe('Restaurantes');
  });

  it('"en total" o "en efectivo" no son un lugar', () => {
    const i = leer('gasté en total 30 mil en efectivo');
    expect(i.establecimiento).toBeNull();
    expect(i.nota).toBe('');
    expect(i.categoria).toBeNull();
  });

  it('"con mi tarjeta" no es compañía', () => {
    expect(leer('pagué 30 mil del almuerzo con mi tarjeta').nota).toBe('Comida');
  });

  it('la nota no pasa de 60 caracteres', () => {
    expect(leer('gasté 10 mil en el supermercado con mi abuelitaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa').nota.length).toBeLessThanOrEqual(60);
  });
});

describe('interpretarDictado(): lo que entra y otra moneda', () => {
  it('"me pagaron el sueldo" es dinero que entra', () => {
    const i = leer('me pagaron el sueldo de 2 millones 300 mil');
    expect(i.sentido).toBe('entra');
    expect(i.total.valor).toBe(2_300_000);
    expect(i.concepto.valor).toBe('Sueldo');
    expect(i.categoria).toBeNull();
    expect(propuestaDelDictado(i, HOY)).toBeNull();
  });

  it('"pagué" manda sobre "recibí": "recibí el domicilio y pagué 30 mil" sale', () => {
    expect(leer('recibí el domicilio y pagué 30 mil').sentido).toBe('sale');
  });

  it('en dólares no se anota', () => {
    const i = leer('gasté 20 dólares en Amazon');
    expect(i.moneda).toBe('USD');
    expect(propuestaDelDictado(i, HOY)).toBeNull();
  });

  it('vacío no encuentra nada', () => {
    expect(interpretarDictado({ texto: '   ' }).tipo).toBe('desconocido');
    expect(interpretarDictado({ texto: null }).total).toBeNull();
  });
});

describe('propuestaDelDictado()', () => {
  it('monto, fecha, nota y categoría; revisar el monto si dudó', () => {
    expect(propuestaDelDictado(leer('ayer gasté 120 mil en el supermercado con mi mamá'), HOY)).toEqual({
      monto: 120_000, fecha: '2026-12-18', nota: 'Supermercado con mi mamá', categoria: 'Mercado',
      subcategoriaId: 'mercado-super', caracter: 'necesidad', revisarMonto: false, cambio: null, cuotas: null,
    });
    expect(propuestaDelDictado(leer('gasté 50 mil en mercado y 20 mil en taxi'), HOY).revisarMonto).toBe(true);
    expect(propuestaDelDictado(leer('fui al cine'), HOY)).toBeNull();
    expect(propuestaDelDictado(null)).toBeNull();
  });
});

describe('detalleDelDictado(): en qué fue y si fue necesidad o deseo (ADR 248 D3)', () => {
  const propuesta = texto => propuestaDelDictado(leer(texto), HOY);

  it('la subcategoría sale de lo dicho, dentro de su categoría', () => {
    expect(propuesta('gasté 25.000 pesos en el almuerzo')).toMatchObject({ categoria: 'Restaurantes', subcategoriaId: 'rest-almuerzo', caracter: 'necesidad' });
    expect(propuesta('gasté 30 mil en una pizza')).toMatchObject({ subcategoriaId: 'rest-rapida', caracter: 'gusto' });
    expect(propuesta('pagué 15 mil de taxi')).toMatchObject({ categoria: 'Bus, taxi y apps', subcategoriaId: 'transp-taxi' });
    expect(propuesta('me compré unos zapatos de 200 mil')).toMatchObject({ categoria: 'Ropa', subcategoriaId: 'ropa-calzado' });
  });

  it('lo que "depende" lo decide lo dicho; sin decirlo, lo que ese gasto suele ser', () => {
    expect(propuesta('me di un gusto, gasté 40 mil en una cena').caracter).toBe('gusto');
    expect(propuesta('pagué 15 mil de taxi porque me tocaba llegar temprano').caracter).toBe('necesidad');
    expect(propuesta('pagué 15 mil de taxi').caracter).toBe('necesidad');
    expect(propuesta('gasté 60 mil en una cena').caracter).toBe('gusto');
  });

  it('sin categoría dicha, Otros con necesidad: la factura abre completa', () => {
    expect(propuesta('gasté 50 mil')).toMatchObject({ categoria: 'Otros', subcategoriaId: null, caracter: 'necesidad' });
    expect(detalleDelDictado('', 'Mercado')).toEqual({ subcategoriaId: null, caracter: 'necesidad' });
  });
});

describe('el permiso del micrófono en producción', () => {
  it('vercel.json deja usar el micrófono a Finko (sin él, "Hablar" da not-allowed)', () => {
    const config = JSON.parse(readFileSync(resolve(process.cwd(), 'vercel.json'), 'utf8'));
    const politica = config.headers.flatMap(h => h.headers).find(h => h.key === 'Permissions-Policy').value;
    expect(politica).toMatch(/(^|,\s*)microphone=\(self\)/);
  });
});

describe('htmlDictar() y htmlResultadoDictado()', () => {
  it('la invitación de cada apartado es una sola frase corta', () => {
    for (const dice of Object.values(DICTAR_SEGUN)) {
      expect(dice.lead.length).toBeLessThanOrEqual(55);
      expect(dice.lead).not.toContain('para que la revises');
    }
  });

  it('con micrófono ofrece "Hablar"; sin él, el micrófono del teclado', () => {
    const con = div(htmlDictar({ microfono: true }));
    expect(con.querySelector('[data-action="dictar-escuchar"]').textContent).toContain('Hablar');
    expect(con.querySelector('[data-escaner-form-dictado]')).not.toBeNull();
    const sin = div(htmlDictar({ microfono: false }));
    expect(sin.querySelector('[data-action="dictar-escuchar"]')).toBeNull();
    expect(sin.textContent).toContain('micrófono de tu teclado');
    const oyendo = div(htmlDictar({ microfono: true, escuchando: true }));
    expect(oyendo.querySelector('[data-action="dictar-escuchar"]').getAttribute('aria-pressed')).toBe('true');
    expect(oyendo.querySelector('[data-escaner-estado-voz]').textContent).toBe('Te escucho…');
    // D4: la puerta del gasto nuevo: el escáner y "Escribir a mano" debajo.
    expect(con.querySelector('[data-action="dictar-escanear"]')).not.toBeNull();
    const aMano = con.querySelector('[data-escaner-a-mano]');
    expect(aMano.dataset.targetAction).toBe('nuevo-gasto');
    expect(aMano.textContent).toBe('Escribir a mano');
  });

  it('ADR 245 D1: hablar, escanear y pegar un mensaje son los botones; "Listo" solo con texto', () => {
    const con = div(htmlDictar({ microfono: true }));
    const botones = [...con.querySelectorAll('.escaner__acciones:not(.escaner__otras) .escaner__boton')].map(b => b.dataset.action);
    expect(botones).toEqual(['dictar-escuchar', 'dictar-escanear', 'escanear-pegar']);
    expect(con.textContent).not.toContain('Revisar');
    expect(con.querySelector('[data-escaner-listo]').hidden).toBe(true);
    expect(con.querySelector('#escaner-dictado').placeholder).toContain('Toca "Hablar" y di, por ejemplo:');
    expect(div(htmlDictar({ microfono: true, texto: 'gasté 5 mil' })).querySelector('[data-escaner-listo]').hidden).toBe(false);
    // Sin el micrófono del navegador, el ejemplo invita a escribir o dictar con el teclado.
    expect(div(htmlDictar({ microfono: false })).querySelector('#escaner-dictado').placeholder).toContain('Escribe o dicta con el teclado');
  });

  it('el texto y el aviso se escapan', () => {
    const d = div(htmlDictar({ texto: '<b>x</b>', aviso: '<i>y</i>' }));
    expect(d.querySelector('textarea').value).toBe('<b>x</b>');
    expect(d.querySelector('b, i')).toBeNull();
  });

  it('el gasto: la colilla con valor, fecha, categoría y nota, y sus destinos', () => {
    const texto = 'ayer gasté 120 mil en el supermercado con mi mamá';
    const interpretacion = leer(texto);
    const propuesta = propuestaDelDictado(interpretacion, HOY);
    const d = div(htmlResultadoDictado({ texto, interpretacion, propuesta, fijos: 1, deudas: 1 }));
    expect(d.querySelector('.escaner__total-valor').textContent).toContain('120.000');
    expect(d.querySelector('.escaner__campos').textContent).toContain('Mercado');
    expect(d.querySelector('.escaner__campos').textContent).toContain('Supermercado con mi mamá');
    const registrar = d.querySelector('[data-escaner-registra][data-target-action="nuevo-gasto"]');
    expect(registrar.dataset.categoria).toBe('Mercado');
    expect(registrar.dataset.fecha).toBe('2026-12-18');
    // DIC.3 (ADR 243): el pago de un fijo y el abono van en "¿Va en otro lado?".
    expect(d.querySelector('[data-action="dictar-apartado"][data-apartado="pago-fijo"]')).not.toBeNull();
    expect(d.querySelector('[data-action="dictar-apartado"][data-apartado="abono"]')).not.toBeNull();
    expect(d.querySelector('[data-action="escanear-dictar"]')).not.toBeNull();
  });

  it('sin monto lo dice y deja corregir; con dinero que entra, el ingreso', () => {
    const nada = div(htmlResultadoDictado({ texto: 'fui al cine', interpretacion: leer('fui al cine') }));
    expect(nada.textContent).toContain('No entendí cuánto fue');
    expect(nada.querySelector('[data-target-action]:not([data-escaner-a-mano])')).toBeNull();
    expect(nada.querySelector('[data-action="dictar-apartado"]')).toBeNull();
    expect(nada.querySelector('details').hasAttribute('open')).toBe(true);
    const interp = leer('me pagaron el sueldo de 2 millones');
    const ingreso = { monto: 2_000_000, fecha: null, nota: 'Sueldo' };
    const entra = div(htmlResultadoDictado({ texto: 'x', interpretacion: interp, ingreso }));
    expect(entra.textContent).toContain('Te llegó dinero');
    expect(entra.querySelector('[data-target-action="nuevo-ingreso-puntual"]')).not.toBeNull();
    expect(entra.querySelector('[data-escaner-registra][data-target-action="nuevo-gasto"]')).toBeNull();
  });
});

describe('el camino entero: de lo dicho al formulario, sin guardar nada', () => {
  const HTML = readFileSync(resolve(process.cwd(), 'index.html'), 'utf8');
  const tocar = el => dispatch(el, new Event('click', { cancelable: true }));
  const enviar = form => form.dispatchEvent(new Event('submit', { cancelable: true, bubbles: true }));
  let zonaOriginal;

  function montarModales(ids) {
    const cuerpo = HTML.match(/<body[^>]*>([\s\S]*)<\/body>/i)[1].replace(/<script[\s\S]*?<\/script>/gi, '');
    const tmp = document.createElement('div');
    tmp.innerHTML = cuerpo;
    document.body.innerHTML = `<div class="app-shell"></div>${ids.map(id => tmp.querySelector(`#${id}`).outerHTML).join('')}`;
  }

  function abrirDictado() {
    const boton = document.createElement('button');
    boton.dataset.action = 'gasto-elegir-forma';
    tocar(boton);
    return document.getElementById('modal-escaner');
  }

  beforeAll(() => {
    zonaOriginal = process.env.TZ;
    process.env.TZ = 'America/Bogota';
    vi.useFakeTimers({ toFake: ['Date'] });
    montarModales(['modal-escaner', 'modal-gasto', 'modal-ingreso-puntual']);
    location.hash = '#dic-1';
    initAcciones();
    initGastos();
    initAccionesIngresos();
    initDocumentos();
  });

  afterAll(() => {
    vi.useRealTimers();
    delete globalThis.webkitSpeechRecognition;
    if (zonaOriginal === undefined) delete process.env.TZ;
    else process.env.TZ = zonaOriginal;
  });

  beforeEach(() => {
    Object.assign(S, createInitialState());
    S.onboarded = true;
    vi.setSystemTime(new Date(2026, 11, 19, 10, 0, 0));
    guardar('cuentas', { id: 'bc', nombre: 'Ahorros', banco: 'Bancolombia', tipo: 'Ahorros', saldo: 1_000_000, activa: true });
    delete globalThis.webkitSpeechRecognition;
  });

  it('"Registrar gasto" en Gastos y la teja "Gasto" de Registrar abren "dictar" (D4)', () => {
    const html = div(HTML);
    expect(html.querySelector('.registrar__tile[data-kind="gasto"]').dataset.targetAction).toBe('gasto-elegir-forma');
    expect(html.querySelector('#sec-gast .section__header > .btn-primary').dataset.action).toBe('gasto-elegir-forma');
    expect(html.querySelector('.registrar__tile[data-kind="dictar"]')).toBeNull();
  });

  it('"Escribir a mano" abre el formulario de siempre, vacío; "Escanear un recibo" abre el escáner', () => {
    const hoja = abrirDictado();
    expect(hoja.querySelector('[data-action="dictar-escanear"]')).not.toBeNull();
    tocar(hoja.querySelector('[data-escaner-a-mano]'));
    expect(hoja.hasAttribute('data-open')).toBe(false);
    const form = document.getElementById('form-gasto');
    expect(document.getElementById('modal-gasto').hasAttribute('data-open')).toBe(true);
    expect(form.querySelector('[name="monto"]').value).toBe('');
    const otra = abrirDictado();
    tocar(otra.querySelector('[data-action="dictar-escanear"]'));
    expect(document.getElementById('modal-escaner-title').textContent).toBe('Escanear un recibo');
    expect(otra.querySelector('[data-escaner-estado="inicio"]')).not.toBeNull();
  });

  it('dictar abre el gasto con monto, fecha, categoría y nota, sin guardarlo', async () => {
    const hoja = abrirDictado();
    expect(hoja.hasAttribute('data-open')).toBe(true);
    expect(document.getElementById('modal-escaner-title').textContent).toBe('Registrar un gasto');
    hoja.querySelector('#escaner-dictado').value = 'ayer salí con mi mamá a comprar en el supermercado y gasté un total de 120000 pesos';
    enviar(hoja.querySelector('[data-escaner-form-dictado]'));
    await vi.waitFor(() => expect(hoja.querySelector('[data-escaner-registra][data-target-action="nuevo-gasto"]')).not.toBeNull());
    tocar(hoja.querySelector('[data-escaner-registra][data-target-action="nuevo-gasto"]'));
    const form = document.getElementById('form-gasto');
    expect(form.querySelector('[name="monto"]').value).toBe('120.000');
    expect(form.querySelector('[name="nota"]').value).toBe('Supermercado con mi mamá');
    expect(form.querySelector('input[name="categoria"]:checked').value).toBe('Mercado');
    expect(form.querySelector('#gasto-fecha').value).toBe('2026-12-18');
    expect(S.gastos).toHaveLength(0);
  });

  it('dinero que entra abre el ingreso', async () => {
    const hoja = abrirDictado();
    hoja.querySelector('#escaner-dictado').value = 'hoy me pagaron el sueldo de 2 millones';
    enviar(hoja.querySelector('[data-escaner-form-dictado]'));
    await vi.waitFor(() => expect(hoja.querySelector('[data-target-action="nuevo-ingreso-puntual"]')).not.toBeNull());
    tocar(hoja.querySelector('[data-target-action="nuevo-ingreso-puntual"]'));
    const form = document.getElementById('form-ingreso-puntual');
    expect(form.querySelector('[name="monto"]').value).toBe('2.000.000');
    expect(form.querySelector('[name="descripcion"]').value).toBe('Sueldo');
    expect(S.ingresosPuntuales ?? []).toHaveLength(0);
  });

  it('vacío lo pide; "Decirlo otra vez" vuelve con lo dicho', async () => {
    const hoja = abrirDictado();
    enviar(hoja.querySelector('[data-escaner-form-dictado]'));
    await vi.waitFor(() => expect(hoja.querySelector('[data-escaner-estado-voz]')?.textContent).toContain('Cuéntale en el recuadro'));
    hoja.querySelector('#escaner-dictado').value = 'fui al cine';
    enviar(hoja.querySelector('[data-escaner-form-dictado]'));
    await vi.waitFor(() => expect(hoja.textContent).toContain('No entendí cuánto fue'));
    tocar(hoja.querySelector('[data-action="escanear-dictar"]'));
    expect(hoja.querySelector('#escaner-dictado').value).toBe('fui al cine');
  });

  it('"Hablar" escucha, escribe lo oído y lo lee al terminar', async () => {
    let instancia;
    globalThis.webkitSpeechRecognition = class {
      constructor() { instancia = this; }
      start() { this.iniciado = true; }
      stop() { this.onend?.(); }
      abort() { this.onend?.(); }
    };
    const hoja = abrirDictado();
    tocar(hoja.querySelector('[data-action="dictar-escuchar"]'));
    expect(instancia.lang).toBe('es-CO');
    expect(instancia.iniciado).toBe(true);
    expect(hoja.querySelector('[data-action="dictar-escuchar"]').getAttribute('aria-pressed')).toBe('true');
    instancia.onresult({ results: [[{ transcript: 'gasté 25 mil en el almuerzo' }]] });
    expect(hoja.querySelector('#escaner-dictado').value).toBe('gasté 25 mil en el almuerzo');
    tocar(hoja.querySelector('[data-action="dictar-escuchar"]'));
    await vi.waitFor(() => expect(hoja.querySelector('[data-escaner-registra][data-target-action="nuevo-gasto"]')?.dataset.monto).toBe('25000'));
    expect(hoja.querySelector('[data-escaner-registra][data-target-action="nuevo-gasto"]').dataset.categoria).toBe('Restaurantes');
  });

  it('"Terminar" suelta el micrófono y lee lo oído aunque el teléfono no avise que paró', async () => {
    let instancia;
    // Como en algunos teléfonos: stop() no corta ni avisa onend.
    globalThis.webkitSpeechRecognition = class {
      constructor() { instancia = this; }
      start() {}
      stop() {}
      abort() { this.abortado = true; }
    };
    const hoja = abrirDictado();
    tocar(hoja.querySelector('[data-action="dictar-escuchar"]'));
    instancia.onresult({ results: [[{ transcript: 'gasté 18 mil en un taxi' }]] });
    tocar(hoja.querySelector('[data-action="dictar-escuchar"]'));
    expect(instancia.abortado).toBe(true);
    await vi.waitFor(() => expect(hoja.querySelector('[data-escaner-registra][data-target-action="nuevo-gasto"]')?.dataset.monto).toBe('18000'));
    // Un onend tardío del navegador ya no pinta nada encima.
    expect(instancia.onend).toBeNull();
  });

  it('"Terminar" sin haber dicho nada vuelve al recuadro con "Hablar"', async () => {
    let instancia;
    globalThis.webkitSpeechRecognition = class {
      constructor() { instancia = this; }
      start() {}
      stop() {}
      abort() { this.abortado = true; }
    };
    const hoja = abrirDictado();
    tocar(hoja.querySelector('[data-action="dictar-escuchar"]'));
    // Un doble toque no lo apaga; pasado ese instante, sí (ADR 338).
    tocar(hoja.querySelector('[data-action="dictar-escuchar"]'));
    expect(instancia.abortado).toBeUndefined();
    await new Promise((sigue) => { setTimeout(sigue, 550); });
    tocar(hoja.querySelector('[data-action="dictar-escuchar"]'));
    expect(instancia.abortado).toBe(true);
    const boton = hoja.querySelector('[data-action="dictar-escuchar"]');
    expect(boton.getAttribute('aria-pressed')).toBe('false');
    expect(boton.textContent).toContain('Hablar');
  });

  it('si el teléfono no deja usar el micrófono, lo dice y deja el teclado', () => {
    let instancia;
    globalThis.webkitSpeechRecognition = class {
      constructor() { instancia = this; }
      start() {}
      stop() {}
      abort() {}
    };
    const hoja = abrirDictado();
    tocar(hoja.querySelector('[data-action="dictar-escuchar"]'));
    instancia.onerror({ error: 'service-not-allowed' });
    instancia.onend();
    expect(hoja.querySelector('[data-escaner-estado-voz]').textContent).toContain('micrófono del teclado');
    expect(hoja.querySelector('[data-action="dictar-escuchar"]').getAttribute('aria-pressed')).toBe('false');
  });
  describe('not-allowed: Finko pide el permiso con getUserMedia (Android)', () => {
    let instancias;
    const original = globalThis.navigator.mediaDevices;
    const conMicrofono = (getUserMedia) => {
      Object.defineProperty(globalThis.navigator, 'mediaDevices', { value: { getUserMedia }, configurable: true });
    };
    beforeEach(() => {
      instancias = [];
      globalThis.webkitSpeechRecognition = class {
        constructor() { instancias.push(this); }
        start() {}
        stop() {}
        abort() {}
      };
    });
    afterEach(() => {
      Object.defineProperty(globalThis.navigator, 'mediaDevices', { value: original, configurable: true });
    });
    const negar = (i) => { instancias[i].onerror({ error: 'not-allowed' }); instancias[i].onend(); };
    const espera = () => new Promise(r => setTimeout(r, 0));

    it('si el permiso queda concedido, vuelve a escuchar solo y suelta el micrófono', async () => {
      const parar = vi.fn();
      conMicrofono(vi.fn(async () => ({ getTracks: () => [{ stop: parar }] })));
      const hoja = abrirDictado();
      tocar(hoja.querySelector('[data-action="dictar-escuchar"]'));
      negar(0);
      await espera();
      expect(parar).toHaveBeenCalled();
      expect(instancias).toHaveLength(2);
      expect(hoja.querySelector('[data-action="dictar-escuchar"]').getAttribute('aria-pressed')).toBe('true');
    });

    it('si lo niegan, dice dónde activarlo y deja el teclado', async () => {
      conMicrofono(vi.fn(async () => { throw Object.assign(new Error('no'), { name: 'NotAllowedError' }); }));
      const hoja = abrirDictado();
      tocar(hoja.querySelector('[data-action="dictar-escuchar"]'));
      negar(0);
      await espera();
      const aviso = hoja.querySelector('[data-escaner-estado-voz]').textContent;
      expect(aviso).toContain('permisos');
      expect(aviso).toContain('micrófono del teclado');
      expect(instancias).toHaveLength(1);
    });

    it('con permiso y la voz negada otra vez, no pregunta de nuevo y lo dice', async () => {
      conMicrofono(vi.fn(async () => ({ getTracks: () => [] })));
      const hoja = abrirDictado();
      tocar(hoja.querySelector('[data-action="dictar-escuchar"]'));
      negar(0);
      await espera();
      negar(1);
      await espera();
      expect(instancias).toHaveLength(2);
      expect(hoja.querySelector('[data-escaner-estado-voz]').textContent).toContain('El teléfono no dejó escuchar');
    });
  });
});
