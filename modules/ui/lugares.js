/**
 * lugares.js - "Anota dónde está tu dinero", con tarjetas
 * ([ADR 411](../../docs/DECISIONS/411-anotar-el-dinero-con-tarjetas.md)).
 *
 * La segunda pantalla del primer uso: cada banco es una tarjeta con sus colores. La del
 * frente se toca, se voltea y ahí se escribe cuánto hay. onboarding.js la muestra y decide
 * qué pasa; ui/tarjetas-lugares.js la mueve. También sale al registrar sin cuentas
 * (ADR 364) y desde los lugares de Inicio (ADR 410).
 *
 * Lo escrito vive en `S.config.primerUso` hasta guardarlo, así que cerrar la
 * app a la mitad no pierde nada:
 *   { lugares: [{ id, monto: number|null, nombre }], abierto: id|null, despues?: true }
 *
 * Arriba lo puro (borrador y HTML); al final, lo que crea las cuentas.
 */

import { S, EventBus } from '../core/state.js';
import { _flushNow, estadoCuota } from '../core/storage.js';
import { guardar } from '../infra/crud.js';
import { BANCOS_CO } from '../core/constants.js';
import { coloresDeTarjeta } from '../infra/marcas.js';
import { icon } from '../infra/icons.js';
import { logoDeTarjeta, logoSuelto } from '../infra/logo-suelto.js';
import { miles } from '../infra/miles.js';
import { esc, f } from '../infra/utils.js';
import { normalizarCuenta } from '../dominio/tesoreria/logic/cuentas.js';

/**
 * Los lugares, en el orden de las tarjetas. `banco` es el id de BANCOS_CO. `tarjeta` es
 * cómo se lee en la suya y `corto`, en "Ver todos"; la cuenta lleva el nombre completo.
 */
export const LUGARES = Object.freeze([
  { id: 'nequi',       nombre: 'Nequi',                banco: 'Nequi' },
  { id: 'bancolombia', nombre: 'Bancolombia',          banco: 'Bancolombia' },
  { id: 'daviplata',   nombre: 'Daviplata',            banco: 'Daviplata' },
  { id: 'efectivo',    nombre: 'Efectivo',             banco: 'Efectivo' },
  { id: 'davivienda',  nombre: 'Davivienda',           banco: 'Davivienda' },
  { id: 'nu',          nombre: 'Nu',                   banco: 'Nubank' },
  { id: 'bogota',      nombre: 'Banco de Bogotá',      banco: 'Banco de Bogotá',      corto: 'Bogotá' },
  { id: 'scotiabank',  nombre: 'Scotiabank Colpatria', banco: 'Scotiabank Colpatria', tarjeta: 'Colpatria', corto: 'Colpatria' },
  { id: 'lulo',        nombre: 'Lulo Bank',            banco: 'Lulo Bank' },
  { id: 'avvillas',    nombre: 'AV Villas',            banco: 'Banco AV Villas' },
  { id: 'bbva',        nombre: 'BBVA',                 banco: 'BBVA Colombia' },
  { id: 'popular',     nombre: 'Banco Popular',        banco: 'Banco Popular',        corto: 'Popular' },
  { id: 'occidente',   nombre: 'Banco de Occidente',   banco: 'Banco de Occidente',   corto: 'Occidente' },
  { id: 'otro',        nombre: 'Otro lugar',           banco: 'Otro' },
]);

/** Los seis de Inicio, en su orden (ADR 410). */
const _EN_INICIO = ['nequi', 'daviplata', 'bancolombia', 'davivienda', 'efectivo', 'otro'];

/** Largo máximo del nombre de "Otro lugar". */
const NOMBRE_LUGAR_MAX = 40;

/** La tarjeta vacía de "Otro lugar": al ponerle nombre pasa a ser otro, otro-2, otro-3. */
export const OTRO_NUEVO = 'otro-nuevo';
const _base = (id) => LUGARES.find(l => l.id === String(id).split('-')[0]) ?? null;
/** El banco de un lugar del borrador (BANCOS_CO). */
export const bancoDelLugar = (lugar) => _base(lugar.id).banco;
export const esOtro = (id) => _base(id)?.id === 'otro';

// ── EL BORRADOR (puro) ───────────────────────────────────────────

/**
 * Lee el borrador guardado. Lo que no se reconoce se descarta.
 * @param {unknown} crudo - `S.config.primerUso`
 */
export function leerBorrador(crudo) {
  const lugares = (Array.isArray(crudo?.lugares) ? crudo.lugares : [])
    .filter(l => _base(l?.id) && (!esOtro(l.id) || l.nombre || Number.isFinite(l.monto)))
    .map(l => ({
      id: String(l.id),
      monto: Number.isFinite(l.monto) && l.monto >= 0 ? l.monto : null,
      nombre: typeof l.nombre === 'string' ? l.nombre.slice(0, NOMBRE_LUGAR_MAX) : '',
      // El valor raro que la persona ya dijo que sí es.
      ...(Number.isFinite(l.seguro) && { seguro: l.seguro }),
    }));
  const abierto = lugares.some(l => l.id === crudo?.abierto) ? crudo.abierto : null;
  return { lugares, abierto };
}

/** El lugar abierto, o null. */
export const lugarAbierto = (b) => b.lugares.find(l => l.id === b.abierto) ?? null;

/** Los que ya tienen cuánto hay: son los que se guardan. */
export const anotados = (b) => b.lugares.filter(l => l.monto !== null);

/** Desde aquí un valor se revisa; y por debajo de mil pesos, también (ADR 382 D4). */
const _MUY_ALTO = 1_000_000_000;

/**
 * Un valor que casi siempre es un error al escribir: "50" por 50 mil, o un dedo pegado.
 * @returns {'poco' | 'mucho' | null}
 */
export function dudaEnLugar({ monto, seguro }) {
  if (!monto || monto === seguro) return null;
  if (monto < 1_000) return 'poco';
  return monto >= _MUY_ALTO ? 'mucho' : null;
}

/** La respuesta: ese valor (`mil`: el mismo, en miles) queda como seguro. */
export function responderDuda(b, mil = false) {
  return { ...b, lugares: b.lugares.map(l => {
    if (l.id !== b.abierto) return l;
    const monto = mil ? l.monto * 1_000 : l.monto;
    return { ...l, monto, seguro: monto };
  }) };
}

/** Abre un lugar, nuevo o ya escrito. El que estaba abierto sin nada escrito se quita. */
export function abrirLugar(b, id) {
  const lugares = b.lugares.filter(l => l.id === id || l.id !== b.abierto || l.monto !== null || l.nombre.trim());
  if (!lugares.some(l => l.id === id)) lugares.push({ id, monto: null, nombre: '' });
  return { lugares, abierto: id };
}

/** Le pone nombre a un lugar propio, nuevo o de antes, y lo deja abierto. */
export function nombrarLugar(b, id, nombre) {
  let n = b;
  if (id === OTRO_NUEVO) {
    id = 'otro';
    for (let i = 2; b.lugares.some(l => l.id === id); i++) id = `otro-${i}`;
    n = abrirLugar(b, id);
  }
  return { ...n, lugares: n.lugares.map(l => (l.id === id ? { ...l, nombre: nombre.slice(0, NOMBRE_LUGAR_MAX) } : l)) };
}

const _llano = (t) => t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/^banco (de )?/, '').replace(/\s+/g, ' ').trim();

/** El lugar que ya lleva ese nombre, para no crear otro igual, o null. */
export function lugarConEseNombre(b, nombre, menos = null) {
  const buscado = _llano(nombre);
  const propio = b.lugares.find(l => esOtro(l.id) && l.id !== menos && _llano(l.nombre) === buscado);
  if (propio) return propio.id;
  return LUGARES.find(l => l.id !== 'otro' && [l.nombre, l.tarjeta ?? '', l.banco, ...(BANCOS_CO.find(x => x.id === l.banco).aliases ?? [])].some(x => x && _llano(x) === buscado))?.id ?? null;
}

export function quitarLugar(b, id) {
  return { lugares: b.lugares.filter(l => l.id !== id), abierto: b.abierto === id ? null : b.abierto };
}

/** La cuenta que se crea con un lugar: solo lo que la persona dijo. */
export function cuentaDelLugar(lugar) {
  const { nombre, banco } = _base(lugar.id);
  // Un banco pide tipo; de ahorros es la que casi todos tienen y se cambia en Mis cuentas.
  const tipo = banco === 'Otro' ? 'Otro' : BANCOS_CO.find(b => b.id === banco).clase === 'banco' ? 'Ahorros' : '';
  return normalizarCuenta({
    banco, tipo, saldo: lugar.monto,
    nombre: esOtro(lugar.id) ? lugar.nombre : nombre,
    icono: esOtro(lugar.id) ? 'c-edificio' : null,
  });
}

// ── LO QUE SE DICE (puro) ────────────────────────────────────────

/**
 * Lo que se dice cuando el lugar se pide al registrar (ADR 364). Al guardar algo
 * que ya pasó, `sale` es lo que salió: se pregunta cuánto queda y Finko lo suma,
 * para no descontarlo dos veces. `conCero`: lo que se dice si escribe 0.
 * @typedef {{ titulo: string, dice: string, boton: string, volver: string, banco?: string|null, sale?: number, conCero?: string }} Pedido
 */

/** El lugar de donde salió lo que se anota: el que se dijo o, si no, el primero. */
export function elQuePaga(b, pedido) {
  const van = b.lugares.filter(l => l.monto !== null || l.id === b.abierto);
  return (van.find(l => _base(l.id).banco === pedido?.banco) ?? van[0])?.id ?? null;
}

/** El lugar de ese banco, o null si no está entre los que se ofrecen. */
export const lugarDelBanco = banco => LUGARES.find(l => l.banco === banco && l.id !== 'otro')?.id ?? null;

export const nombreDelLugar = (l) => l.nombre.trim() || _base(l.id).nombre;

/** ¿Aquí se pregunta cuánto queda, en vez de cuánto hay? */
const _preguntaLoQueQueda = (b, id, pedido) => pedido?.sale > 0 && elQuePaga(b, pedido) === id;

/** Lo que se aclara debajo del monto cuando se pide al registrar, o ''. */
export function notaDelMonto(b, id, pedido = null) {
  if (!pedido) return '';
  if (_preguntaLoQueQueda(b, id, pedido)) return id === 'efectivo' || esOtro(id) ? 'Sin contar lo que ya gastaste' : 'Lo que ves hoy en tu banco';
  return b.lugares.find(l => l.id === id)?.monto === 0 ? pedido.conCero ?? '' : 'Un valor aproximado sirve';
}

/** La pregunta en dos partes, para el título: "¿Cuánto tienes en" y "Nequi?". */
function _partesDeLaPregunta(b, id, pedido) {
  const l = b.lugares.find(x => x.id === id);
  return [`¿Cuánto ${_preguntaLoQueQueda(b, id, pedido) ? 'te queda' : 'tienes'} en`, `${id === 'efectivo' ? 'efectivo' : nombreDelLugar(l)}?`];
}
export const preguntaDelLugar = (b, id, pedido = null) => _partesDeLaPregunta(b, id, pedido).join(' ');

/** Saluda con el primer nombre. */
export const saludo = (nombre, palabra = 'Hola') => {
  const primero = (nombre ?? '').trim().split(/\s+/)[0];
  return primero ? `¡${palabra}, ${esc(primero)}!` : `¡${palabra}!`;
};

/** Cuánto ocupa el saludo, para que con el nombre siga en un renglón (ADR 348). */
export const largoDelSaludo = (nombre) => {
  const primero = (nombre ?? '').trim().split(/\s+/)[0];
  const n = 4 + (primero ? primero.length + 4 : 2);
  return n > 21 ? 'largo' : n > 9 ? 'medio' : 'corto';
};

/** Cuánto suma lo anotado. */
export const totalDe = (b) => anotados(b).reduce((s, l) => s + l.monto, 0);

/**
 * En qué va la pantalla. `vista`: las tarjetas, todos los logos o lo anotado. `nombra`: el
 * lugar al que se le pone nombre. `duda`: el valor abierto hay que revisarlo. `fallo`: el
 * celular no pudo guardar.
 * @typedef {{ nombre?: string, volver?: string, pedido?: Pedido|null, vista?: 'tarjetas'|'todos'|'lista', nombra?: string|null, duda?: 'poco'|'mucho'|null, fallo?: boolean }} Momento
 */

/**
 * Lo que va arriba: un renglón pequeño y el título, en HTML.
 * @param {ReturnType<typeof leerBorrador>} b
 * @param {Momento} momento
 * @returns {{ chico: string, titulo: string }}
 */
export function encabezado(b, { nombre = '', pedido = null, nombra = null, duda = null, fallo = false } = {}) {
  const l = lugarAbierto(b);
  if (nombra) return { chico: nombra === OTRO_NUEVO ? 'Primero, el nombre' : 'Cambia el nombre', titulo: '¿Cómo se llama?' };
  if (duda) return { chico: 'Revisa el valor', titulo: duda === 'poco' ? `¿Son ${f(l.monto)} o ${f(l.monto * 1_000)}?` : 'Es un valor muy alto' };
  if (l) { const [chico, titulo] = _partesDeLaPregunta(b, l.id, pedido); return { chico, titulo: esc(titulo) }; }
  if (fallo) return { chico: 'A tu celular le falta espacio', titulo: 'No se guardó tu dinero' };
  if (anotados(b).length) return { chico: saludo(nombre, 'Muy bien'), titulo: '¿Dónde más tienes?' };
  if (pedido) {
    const primero = (nombre ?? '').trim().split(/\s+/)[0];
    return { chico: primero ? `${pedido.titulo}, ${esc(primero)}` : pedido.titulo, titulo: pedido.dice };
  }
  return { chico: saludo(nombre, 'Mucho gusto'), titulo: '<span>Anota dónde</span> <span>está tu dinero</span>' };
}

/**
 * Lo que hace la tecla grande mientras se escribe.
 * @param {{ monto: number|null }|null} l El lugar abierto.
 * @param {{ tenia?: boolean, mal?: boolean }} [d] `tenia`: ya tenía un valor. `mal`: la cuenta no da.
 * @returns {{ texto: string, tono: 'vuelve'|'quita'|'listo', icono: string }}
 */
export function teclaGrande(l, { tenia = false, mal = false } = {}) {
  if (l?.monto != null || mal) return { texto: 'Listo', tono: 'listo', icono: 'check' };
  return tenia ? { texto: 'Quitar', tono: 'quita', icono: 'trash' } : { texto: 'Volver', tono: 'vuelve', icono: 'chevron-right' };
}

// ── EL HTML (puro) ───────────────────────────────────────────────

/** Un aviso de lo que falta: ícono y texto, sin rojo. El triángulo lleva sombrero (ADR 394 D8). */
export const htmlFalta = (id, texto) =>
  `<p class="pu-falta" id="${id}" role="alert">${icon('aviso-sombrero')}<span>${texto}</span></p>`;

/** Un lugar sin casilla: su logo y, debajo, su nombre (ADR 409). */
const _htmlSitio = (id) => {
  const { nombre, banco } = _base(id);
  return `<button type="button" class="pu-sitio" ${id === 'otro' ? 'data-action="lugar-otros"' : `data-action="lugar-abrir" data-lugar="${id}"`}>${logoSuelto(banco)}<span>${nombre}</span></button>`;
};

/**
 * La misma pregunta en Inicio, para quien la dejó para después (ADR 410): Tino
 * sacude el carriel vacío y la billetera la tiene en la cabeza.
 * Un nombre muy largo no cabe en el saludo: va sin él.
 */
export function htmlLugaresDeInicio(nombre = '') {
  const primero = (nombre ?? '').trim().split(/\s+/)[0];
  const saluda = primero.length > 20 ? saludo('') : saludo(primero);
  return `
      <div class="pu-llegada">
        <p class="pu-globo"><b style="--letras:${primero.length > 20 ? 6 : primero.length + 8}">${saluda}</b></p>
        <h2 class="pu__titulo" id="hero-lugares-titulo" tabindex="-1"><span>¿Dónde tienes</span> <span>tu dinero?</span></h2>
        <span class="pu__tino" data-pose="donde" aria-hidden="true"><i></i><i></i></span>
      </div>
      <div class="pu-cuadro"><div class="pu-sitios">${_EN_INICIO.map(_htmlSitio).join('')}</div></div>`;
}

/** El chulo de esmeralda: dice que ese lugar ya está anotado. */
const _VISTO = '<i class="tl-visto" aria-hidden="true"></i>';
const _dibujo = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">${d}</svg>`;
const _CUADROS = _dibujo('<rect x="3" y="3" width="8" height="8" rx="2.5"/><rect x="13" y="3" width="8" height="8" rx="2.5"/><rect x="3" y="13" width="8" height="8" rx="2.5"/><rect x="13" y="13" width="8" height="8" rx="2.5"/>');
const _UNA = _dibujo('<rect x="6" y="4" width="12" height="16" rx="3"/><rect x="1" y="7" width="3" height="10" rx="1.5"/><rect x="20" y="7" width="3" height="10" rx="1.5"/>');

/** El color del cuero de un lugar propio: se turnan verde, azul y vino. */
const _cuero = (id) => (Number(String(id).split('-')[1] ?? 1) - 1) % 3;
const _inicial = (l) => esc([...nombreDelLugar(l)][0].toUpperCase());

/** El color y la tarjeta vacía de "Otro lugar", en pizarra. */
const _PIZARRA = { color: '#3c4a57', texto: '#ffffff' };
/** La tarjeta de Davivienda va en vino, con su casa en rojo. */
const _VINO = '--tj-letra:#ffffff;--tj-alto:#6d0710;--tj-bajo:#2e0106;--tj-luz:#8d101b;--tj-franja:#e22829';
const _coloresDe = (id) => (id === 'davivienda' ? _VINO : coloresDeTarjeta(esOtro(id) ? _PIZARRA : BANCOS_CO.find(x => x.id === _base(id).banco)));

/** El billete de adelante según cuánto hay (ADR 411): de menos de $10.000 a $100.000 o más. */
export const billeteDe = (monto) => (monto === null || monto >= 100_000 ? 5 : monto >= 50_000 ? 4 : monto >= 20_000 ? 3 : monto >= 10_000 ? 2 : 1);

/** Los lugares en el orden de las tarjetas: los de siempre, los propios y, al final, uno vacío. */
export const enOrden = (b) => [...LUGARES.filter(l => l.id !== 'otro').map(l => l.id), ...b.lugares.filter(l => esOtro(l.id)).map(l => l.id), OTRO_NUEVO];

const _delBorrador = (b, id) => b.lugares.find(l => l.id === id) ?? { id, monto: null, nombre: '' };

/** El valor en la tarjeta. Un número largo baja de tamaño: `--letras`. */
export const htmlCuanto = (l) => (l.monto === null ? '¿Cuánto tienes?' : `${_VISTO}<span>${f(l.monto)}</span>`);
export const dicho = (l) => (l.monto !== null ? `${nombreDelLugar(l)}, ${f(l.monto)}. Cambiar` : `${nombreDelLugar(l)}. ${l.id === OTRO_NUEVO ? 'Agregar' : 'Anotar cuánto tienes'}`);

/** El logo grande y apenas visible de atrás. El de Nequi no lo lleva, ni los que son de cuero. */
const _fondo = (id) => (['nequi', 'efectivo'].includes(id) || (esOtro(id) && id !== OTRO_NUEVO) ? '' : `<span class="tl-fondo" aria-hidden="true">${logoDeTarjeta(_base(id).banco, { fondo: true })}</span>`);

/** El frente de una tarjeta. El de Efectivo es una billetera y el de un lugar propio, un bolsillo con su inicial. */
function _htmlFrente(l) {
  const { banco, tarjeta } = _base(l.id);
  const propio = esOtro(l.id) && l.id !== OTRO_NUEVO;
  const dibujo = l.id === 'efectivo' || propio
    ? `<span class="tl-atras"></span><span class="tl-billetes">${propio ? `<span class="tl-inicial">${_inicial(l)}</span>` : ''}</span><span class="tl-adelante"></span>`
    : `${_fondo(l.id)}${l.id === OTRO_NUEVO ? '' : '<i class="tl-chip"></i>'}<span class="tl-logo">${logoDeTarjeta(banco)}</span>`;
  return `<button type="button" class="tl-cara" data-action="lugar-tarjeta" data-lugar="${l.id}" aria-label="${esc(dicho(l))}">${dibujo}<b class="tl-nombre">${esc(l.nombre.trim() || (tarjeta ?? _base(l.id).nombre))}</b><span class="tl-cuanto" style="--letras:${f(l.monto ?? 0).length}">${htmlCuanto(l)}</span><span class="tl-hecho">${_VISTO}</span></button>`;
}

const _htmlTarjeta = (b, id) => {
  const l = _delBorrador(b, id);
  const clase = id === 'efectivo' ? ' data-cuero="cafe"' : esOtro(id) && id !== OTRO_NUEVO ? ` data-cuero="${_cuero(id)}"` : '';
  return `<div class="tl-tarjeta" data-tarjeta="${id}"${clase} data-billetes="${billeteDe(id === 'efectivo' ? l.monto : 1)}"${l.monto === null ? '' : ' data-anotado'} style="${_coloresDe(id)}"><div class="tl-giro">${_htmlFrente(l)}<div class="tl-reverso" data-action="lugar-tarjeta" data-lugar="${id}"></div></div></div>`;
};
export const htmlTarjetas = (b) => enOrden(b).map(id => _htmlTarjeta(b, id)).join('');

/** Cuántas letras lleva la cifra, para que siempre quepa completa. */
export const letrasDelMonto = (monto) => Math.max(1, miles(monto ?? '').length);

/** El otro lado de la tarjeta: ahí se escribe el nombre o cuánto hay. */
export function htmlReverso(b, { nombra = null, pedido = null } = {}) {
  const l = _delBorrador(b, nombra ?? b.abierto);
  if (nombra) {
    return `${_fondo(nombra)}<label class="tl-pide" for="lugar-nombre">Escribe el nombre</label>
      <input class="tl-escribe" id="lugar-nombre" name="lugar-nombre" type="text" maxlength="${NOMBRE_LUGAR_MAX}" value="${esc(l.nombre)}" placeholder="Ej. Cooperativa" autocomplete="off" autocapitalize="sentences" enterkeyhint="next" />`;
  }
  const propio = esOtro(l.id);
  const { banco } = _base(l.id);
  const logo = propio ? `<span class="tl-letra">${_inicial(l)}</span>` : l.id === 'efectivo' ? '' : logoDeTarjeta(banco);
  const nota = notaDelMonto(b, l.id, pedido);
  return `${_fondo(l.id)}<span class="tl-logo2" aria-hidden="true">${logo}</span><span class="tl-logo3" aria-hidden="true">${propio ? logo : l.id === 'efectivo' ? '<i class="tl-billete"></i>' : logoSuelto(banco)}</span>
      <label class="tl-pregunta" for="lugar-monto">${esc(preguntaDelLugar(b, l.id, pedido))}</label>
      <span class="pu-monto" style="--letras:${letrasDelMonto(l.monto)}"><span aria-hidden="true">$</span><input id="lugar-monto" name="lugar-monto" type="text" inputmode="numeric" data-miles data-con-cero data-al-listo value="${miles(l.monto ?? '')}" placeholder="0" autocomplete="off" aria-describedby="lugar-nota" /></span>
      <p class="tl-nota" id="lugar-nota">${nota}</p>
      ${propio ? `<button type="button" class="tl-renombra" data-action="lugar-nombrar"><span>Cambiar el nombre</span>${icon('edit')}</button>` : ''}`;
}

/** "$18 mill." cuando el valor completo no cabe debajo de un logo. */
const _corto = (monto) => (monto >= 10_000_000 ? `${f(Math.round(monto / 1_000_000))} mill.` : f(monto));

/** Todos los lugares a la vez, en tres columnas. */
export function htmlTodos(b) {
  return enOrden(b).map((id) => {
    const l = _delBorrador(b, id);
    const { nombre, corto = nombre, banco } = _base(id);
    const propio = esOtro(id) && id !== OTRO_NUEVO;
    const logo = id === 'efectivo' ? '<i class="tl-billete"></i>' : propio ? `<i class="tl-letra tl-letra--suelta" data-cuero="${_cuero(id)}">${_inicial(l)}</i>` : logoSuelto(banco);
    return `<button type="button" class="tl-todo" data-action="lugar-abrir" data-lugar="${id}" aria-label="${esc(dicho(l))}"${l.monto === null ? '' : ' data-anotado'}>${logo}<span>${l.monto === null ? esc(propio ? nombreDelLugar(l) : corto) : _corto(l.monto)}</span>${l.monto === null ? '' : _VISTO}</button>`;
  }).join('');
}

/** Lo que llevas anotado: cada uno con su valor. Se toca para corregirlo. */
export function htmlAnotado(b) {
  return `<h3 class="tl-lista__titulo">Lo que llevas anotado</h3><ul class="tl-lista" role="list">${anotados(b).map((l) => {
    const propio = esOtro(l.id);
    const logo = l.id === 'efectivo' ? '<i class="tl-billete"></i>' : propio ? _inicial(l) : logoDeTarjeta(_base(l.id).banco);
    return `<li><button type="button" class="tl-fila" data-action="lugar-abrir" data-lugar="${l.id}"><span class="tl-fila__logo"${l.id === 'efectivo' ? ' data-cuero="cafe"' : propio ? ` data-cuero="${_cuero(l.id)}"` : ''} style="${_coloresDe(l.id)}" aria-hidden="true">${logo}</span><span class="sr-only">Cambiar </span><span class="tl-fila__nombre">${esc(nombreDelLugar(l))}</span><span class="tl-fila__monto">${f(l.monto)}</span></button></li>`;
  }).join('')}</ul>`;
}

/** El total y el botón que cambia entre tarjetas y logos. */
export function htmlCuenta(b, vista) {
  const t = f(totalDe(b));
  return `${anotados(b).length ? `<button type="button" class="tl-total" data-action="lugar-lista" aria-expanded="${vista === 'lista'}"><span>En total tienes${icon('chevron-right')}</span><b id="lugares-suma" style="--letras:${t.length}">${t}</b></button>` : ''}
        <button type="button" class="tl-cambia" data-action="lugar-todos">${vista === 'tarjetas' ? `${_CUADROS}<span>Ver todos</span>` : `${_UNA}<span>Ver tarjetas</span>`}</button>`;
}

/** Lo de abajo: entrar con lo anotado o dejarlo para después. Al registrar, sin un lugar no se sigue. */
export function htmlPie(b, { pedido = null, fallo = false } = {}) {
  if (anotados(b).length) return `<button type="submit" class="pu-boton">${fallo ? 'Intentar otra vez' : pedido?.boton ?? 'Continuar'}</button>`;
  return pedido ? '' : '<button type="button" class="pu-despues" data-action="onboarding-despues">Lo hago después</button>';
}

/** Lo que se toca mientras se escribe, sin contar las teclas de Finko. */
export function htmlHace(b, { nombra = null, duda = null } = {}) {
  const boton = (accion, texto) => `<button type="button" data-action="${accion}">${texto}</button>`;
  if (nombra) return `<p class="tl-hace__dice">${nombra === OTRO_NUEVO ? 'Después anotas cuánto tienes' : ''}</p><button type="button" class="tl-hace__boton" data-action="lugar-listo" disabled>${nombra === OTRO_NUEVO ? 'Seguir' : 'Listo'}</button>`;
  if (duda) {
    const { monto } = lugarAbierto(b);
    return `<div class="tl-duda" id="lugar-duda" role="group" aria-labelledby="lugares-titulo" tabindex="-1">${duda === 'poco'
      ? boton('lugar-son-mil', `Son ${f(monto * 1_000)}`) + boton('lugar-seguro', `Son ${f(monto)}`)
      : boton('lugar-corregir', 'Corregir') + boton('lugar-seguro', 'Sí, es ese')}</div>`;
  }
  return '<button type="button" class="tl-hace__boton" data-action="lugar-listo"></button>';
}

/** Lo que dice la flecha a quien escucha la pantalla. */
export const vuelveA = (volver) => (volver === 'Volver' ? volver : `Volver a ${volver === 'Inicio' ? volver : volver[0].toLowerCase() + volver.slice(1)}`);

/**
 * La pantalla completa.
 * @param {ReturnType<typeof leerBorrador>} b
 * @param {Momento} [momento] `volver`: a dónde lleva la flecha.
 */
export function htmlPasoLugares(b, momento = {}) {
  const { volver = 'Tu nombre' } = momento;
  const { chico, titulo } = encabezado(b, momento);
  return `
    <form class="pu pu--paisaje pu--tarjetas" id="form-lugares" data-vista="tarjetas" novalidate>
      <div class="pu-llegada" data-action="lugar-fuera">
        <button type="button" class="pu__volver" data-action="onboarding-volver" aria-label="${vuelveA(volver)}">${icon('arrow-left')}</button>
        <p class="pu-globo"><b>${chico}</b></p>
        <h2 class="pu__titulo" id="lugares-titulo" tabindex="-1">${titulo}</h2>
      </div>
      <div class="pu-cuadro">
        <div class="tl-pista" data-action="lugar-fuera" role="group" aria-label="Desliza para ver más lugares">${htmlTarjetas(b)}</div>
        <div class="tl-todos" hidden></div>
        <div class="tl-hace" hidden></div>
        <div class="tl-cuenta">${htmlCuenta(b, 'tarjetas')}</div>
        <div class="pu__pie">${htmlPie(b, momento)}</div>
      </div>
    </form>
    <div id="onboarding-hoja"></div>`;
}

// ── GUARDAR ──────────────────────────────────────────────────────

/**
 * Crea una cuenta por lugar y comprueba que el celular las guardó. Si no
 * pudo, las quita y deja el borrador como estaba.
 * @param {Pedido|null} [pedido] Lo que ya salió vuelve a sumarse a su lugar: al anotarlo se descuenta.
 * @returns {boolean} si quedó guardado
 */
export function guardarLugares(b, pedido = null) {
  const paga = elQuePaga(b, pedido);
  const nuevas = anotados(b).map(l => guardar('cuentas', cuentaDelLugar(l.id === paga ? { ...l, monto: l.monto + (pedido?.sale ?? 0) } : l)).id);
  delete S.config.primerUso;
  _flushNow();
  if (!estadoCuota().falloUltimoGuardado) return true;
  S.cuentas = S.cuentas.filter(c => !nuevas.includes(c.id));
  S.config.primerUso = b;
  EventBus.emit('state:change', { section: 'cuentas' });
  return false;
}
