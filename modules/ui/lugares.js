/**
 * lugares.js - "¿Dónde tienes tu dinero?" (INI.10,
 * [ADR 271](../../docs/DECISIONS/271-primer-uso-nombre-y-donde-esta-tu-dinero.md)).
 *
 * La segunda pantalla del primer uso: se toca un lugar, se escribe cuánto hay
 * y Finko crea la cuenta. No pregunta número ni tipo de cuenta. onboarding.js
 * la muestra; Inicio la vuelve a abrir desde sus lugares mientras no haya
 * cuentas (ui/primeros-pasos.js).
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
import { bancoAvatar } from '../infra/bancos.js';
import { ACERO, htmlCuadroOtro } from '../infra/cuadros.js';
import { tejaMarca } from '../infra/marcas.js';
import { icon } from '../infra/icons.js';
import { htmlTinoSol } from '../infra/ilustraciones.js';
import { logoSuelto } from '../infra/logo-suelto.js';
import { miles } from '../infra/miles.js';
import { esc, f } from '../infra/utils.js';
import { ejemploQueToca } from '../infra/ejemplos.js';
import { normalizarCuenta } from '../dominio/tesoreria/logic/cuentas.js';

/**
 * Los seis lugares de la primera vez. `banco` es el id de BANCOS_CO.
 */
export const LUGARES = Object.freeze([
  { id: 'nequi',       nombre: 'Nequi',       banco: 'Nequi' },
  { id: 'daviplata',   nombre: 'Daviplata',   banco: 'Daviplata' },
  { id: 'bancolombia', nombre: 'Bancolombia', banco: 'Bancolombia' },
  { id: 'davivienda',  nombre: 'Davivienda',  banco: 'Davivienda' },
  { id: 'efectivo',    nombre: 'Efectivo',    banco: 'Efectivo' },
  { id: 'otro',        nombre: 'Otro lugar',  banco: 'Otro' },
]);

/**
 * Los que salen al tocar "Otro lugar". `cuadro` es cómo se lee ahí, siempre en un
 * renglón (ADR 355 D7); la cuenta y el lector de pantalla llevan el nombre completo.
 */
export const OTROS_LUGARES = Object.freeze([
  { id: 'nu',         nombre: 'Nu',                   banco: 'Nubank' },
  { id: 'lulo',       nombre: 'Lulo Bank',            banco: 'Lulo Bank',            cuadro: 'Lulo\u00a0Bank' },
  { id: 'bbva',       nombre: 'BBVA',                 banco: 'BBVA Colombia' },
  { id: 'bogota',     nombre: 'Banco de Bogotá',      banco: 'Banco de Bogotá',      cuadro: 'Bogotá' },
  { id: 'occidente',  nombre: 'Banco de Occidente',   banco: 'Banco de Occidente',   cuadro: 'Occidente' },
  { id: 'popular',    nombre: 'Banco Popular',        banco: 'Banco Popular',        cuadro: 'Popular' },
  { id: 'avvillas',   nombre: 'AV Villas',            banco: 'Banco AV Villas',      cuadro: 'AV\u00a0Villas' },
  { id: 'scotiabank', nombre: 'Scotiabank Colpatria', banco: 'Scotiabank Colpatria', cuadro: 'Colpatria' },
]);

/** Largo máximo del nombre de "Otro lugar". */
const NOMBRE_LUGAR_MAX = 40;

// "Otro lugar" se puede usar varias veces: otro, otro-2, otro-3. El cuadro pide "otro-nuevo",
// para no abrir el que ya está escrito.
const _base = (id) => [...LUGARES, ...OTROS_LUGARES].find(l => l.id === String(id).split('-')[0]) ?? null;
/** El banco de un lugar del borrador (BANCOS_CO). */
export const bancoDelLugar = (lugar) => _base(lugar.id).banco;
const _esOtro = (id) => _base(id)?.id === 'otro';

// ── EL BORRADOR (puro) ───────────────────────────────────────────

/**
 * Lee el borrador guardado. Lo que no se reconoce se descarta.
 * @param {unknown} crudo - `S.config.primerUso`
 */
export function leerBorrador(crudo) {
  const lugares = (Array.isArray(crudo?.lugares) ? crudo.lugares : [])
    .filter(l => _base(l?.id))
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

/**
 * Qué le falta a un lugar para poder guardarse.
 * @returns {'nombre' | 'monto' | null}
 */
export function faltaEnLugar(lugar) {
  if (_esOtro(lugar.id) && !lugar.nombre.trim()) return 'nombre';
  return lugar.monto === null ? 'monto' : null;
}

/** Lo que falta en el lugar abierto, o null. */
export function faltaEnBorrador(b) {
  const abierto = b.lugares.find(l => l.id === b.abierto);
  return abierto ? faltaEnLugar(abierto) : null;
}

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

/** Lo que hay que preguntar del lugar abierto, o null. */
export function dudaEnBorrador(b) {
  const abierto = b.lugares.find(l => l.id === b.abierto);
  return abierto ? dudaEnLugar(abierto) : null;
}

/** La respuesta: ese valor (`mil`: el mismo, en miles) queda como seguro. */
export function responderDuda(b, mil = false) {
  return { ...b, lugares: b.lugares.map(l => {
    if (l.id !== b.abierto) return l;
    const monto = mil ? l.monto * 1_000 : l.monto;
    return { ...l, monto, seguro: monto };
  }) };
}

/**
 * Abre un lugar, nuevo o ya escrito. El que estaba abierto se guarda en su
 * fila; si no se escribió nada en él, se quita.
 */
export function abrirLugar(b, id) {
  const lugares = b.lugares.filter(l => l.id === id || l.id !== b.abierto || l.monto !== null || l.nombre.trim());
  if (_esOtro(id) && !lugares.some(l => l.id === id)) id = _otroLibre(lugares);
  if (!lugares.some(l => l.id === id)) lugares.push({ id, monto: null, nombre: '' });
  return { lugares, abierto: id };
}

function _otroLibre(lugares) {
  let id = 'otro';
  for (let n = 2; lugares.some(l => l.id === id); n++) id = `otro-${n}`;
  return id;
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
    nombre: _esOtro(lugar.id) ? lugar.nombre : nombre,
    icono: _esOtro(lugar.id) ? 'c-edificio' : null,
  });
}

// ── EL HTML (puro) ───────────────────────────────────────────────

/** El color y la letra de un lugar; el que se escribe a mano, en acero. */
const _marca = (id) => (_esOtro(id) ? { color: ACERO, texto: '#ffffff' } : BANCOS_CO.find(b => b.id === _base(id).banco));
const _logo = (id) => (_esOtro(id) ? tejaMarca({ color: ACERO, texto: '#ffffff', simbolo: 'i-plus' }) : bancoAvatar(_base(id).banco));
const _teja = (id) => `<span class="pu-teja" aria-hidden="true">${_logo(id)}</span>`;

export const nombreDelLugar = (l) => l.nombre.trim() || _base(l.id).nombre;

/** Un aviso de lo que falta: ícono y texto, sin rojo. El triángulo lleva sombrero (ADR 394 D8). */
export const htmlFalta = (id, texto) =>
  `<p class="pu-falta" id="${id}" role="alert">${icon('aviso-sombrero')}<span>${texto}</span></p>`;

/** La pregunta de un valor raro, con sus dos respuestas. */
function _htmlDuda(duda, monto) {
  const boton = (accion, texto) => `<button type="button" data-action="${accion}">${texto}</button>`;
  return `<div class="pu-duda" id="lugar-duda" role="group" aria-labelledby="lugar-falta" tabindex="-1">
              ${duda === 'poco'
    ? boton('lugar-son-mil', `Son ${f(monto * 1_000)}`) + boton('lugar-seguro', `Son ${f(monto)}`)
    : boton('lugar-corregir', 'Corregir') + boton('lugar-seguro', 'Sí, es ese')}
            </div>`;
}

const _FALTA = {
  mucho: 'Es un valor muy alto. Revísalo',
  nombre: 'Escribe cómo lo llamas',
};

/** El ejemplo del nombre, uno por lugar: repintar no lo cambia (ADR 273 D6). */
const _ejemplos = new Map();
function _ejemplo(id) {
  if (!_ejemplos.has(id)) _ejemplos.set(id, ejemploQueToca('lugar', ['alcancía', 'cooperativa', 'fondo de empleados']));
  return _ejemplos.get(id);
}

/** Un lugar para tocar: en el teléfono, el metal de su logo llena la casilla (ADR 324). */
const _htmlLugar = ({ id, nombre, banco, cuadro = nombre }) => {
  const { color, texto } = BANCOS_CO.find(b => b.id === banco);
  return `<button type="button" class="pu-lugar" data-action="lugar-abrir" data-lugar="${id}"${cuadro === nombre ? '' : ` aria-label="${nombre}"`} style="--marca-fondo:${color};--marca-tinta:${texto}">${bancoAvatar(banco)}<span>${cuadro}</span></button>`;
};

const _sinUsar = (lugares, usados) => lugares.filter(l => !usados.some(u => u.id === l.id));

const _DE_SIEMPRE = LUGARES.filter(l => l.id !== 'otro');

/** Los lugares que se pueden tocar, y al final "Otro lugar". */
export const htmlTejasLugares = () =>
  `<div class="pu-lugares juntas-en-dos">${_DE_SIEMPRE.map(_htmlLugar).join('')}
      ${htmlCuadroOtro({ texto: 'Otro lugar', datos: 'data-action="lugar-otros"' })}</div>`;

/** Los que faltan por usar, debajo de la lista: ahí "Otro lugar" va en el pie (ADR 383). */
function _htmlLosQueFaltan(usados) {
  const faltan = _sinUsar(_DE_SIEMPRE, usados);
  return faltan.length ? `<div class="pu-lugares juntas-en-dos">${faltan.map(_htmlLugar).join('')}</div>` : '';
}

/** Cómo saluda Tino: con el primer nombre. */
export const saludo = (nombre, palabra = 'Hola') => {
  const primero = (nombre ?? '').trim().split(/\s+/)[0];
  return primero ? `¡${palabra}, ${esc(primero)}!` : `¡${palabra}!`;
};

/**
 * Lo que se dice cuando el lugar se pide al registrar (ADR 364). Al guardar algo
 * que ya pasó, `sale` es lo que salió: se pregunta cuánto queda y Finko lo suma,
 * para no descontarlo dos veces. `conCero`: lo que se dice si escribe 0.
 * @typedef {{ titulo: string, dice: string, boton: string, volver: string, banco?: string|null, sale?: number, conCero?: string }} Pedido
 */

/** El lugar de donde salió lo que se anota: el que se dijo o, si no, el primero. */
export const elQuePaga = (b, pedido) => (b.lugares.find(l => _base(l.id).banco === pedido?.banco) ?? b.lugares[0])?.id ?? null;

/** El lugar de ese banco, o null si no está entre los que se ofrecen. */
export const lugarDelBanco = banco => [...LUGARES, ...OTROS_LUGARES].find(l => l.banco === banco && l.id !== 'otro')?.id ?? null;

/** ¿Aquí se pregunta cuánto queda, en vez de cuánto hay? */
const _preguntaLoQueQueda = (b, id, pedido) => pedido?.sale > 0 && elQuePaga(b, pedido) === id;

/** La única línea debajo del monto (ADR 408 D4), en HTML, o ''. */
export function notaDelMonto(b, id, pedido = null) {
  const { monto } = b.lugares.find(l => l.id === id);
  if (pedido && _preguntaLoQueQueda(b, id, pedido)) return BANCOS_CO.find(x => x.id === _base(id).banco)?.clase === 'efectivo' || _esOtro(id) ? 'Sin contar lo que ya gastaste' : 'Lo que ves hoy en tu banco';
  if (monto === 0) return pedido?.conCero ?? 'Está bien empezar en cero';
  const suma = textoSuma(b);
  if (suma) return `En total tienes <b>${suma}</b>`;
  return pedido ? 'Un valor aproximado sirve' : '';
}

/** Un nombre más largo que esto no cabe en la pregunta. */
const _NOMBRE_EN_LA_PREGUNTA = 18;

/** La pregunta, con el nombre del lugar: "¿Cuánto tienes en Nequi?". */
export function preguntaDelLugar(b, id, pedido = null) {
  const l = b.lugares.find(x => x.id === id);
  const propio = _esOtro(id) ? l.nombre.trim() : '';
  const donde = propio.length > _NOMBRE_EN_LA_PREGUNTA ? 'ahí' : `en ${propio || (id === 'efectivo' || _esOtro(id) ? nombreDelLugar(l).toLowerCase() : nombreDelLugar(l))}`;
  return `¿Cuánto ${_preguntaLoQueQueda(b, id, pedido) ? 'te queda' : 'tienes'} ${donde}?`;
}

/** Cuántas letras lleva su renglón más largo, para que la pregunta quepa en uno o en dos. */
export const letrasDeLaPregunta = (texto) => (texto.length > 36 ? 26 : Math.max(texto.length, 25));

/** Con el nombre solo si cabe en un renglón. */
const _tituloCon = (titulo, nombre) => {
  const primero = (nombre ?? '').trim().split(/\s+/)[0];
  const conNombre = `${titulo}, ${primero}`;
  return primero && conNombre.length <= 24 ? conNombre : titulo;
};
const _htmlTitulo = (titulo, nombre) => {
  const t = _tituloCon(titulo, nombre);
  return `<b data-largo="${t.length > 21 ? 'largo' : 'medio'}">${esc(t)}</b>`;
};

/** Cuánto ocupa el saludo, para que con el nombre siga en un renglón (ADR 348). */
export const largoDelSaludo = (nombre) => {
  const primero = (nombre ?? '').trim().split(/\s+/)[0];
  const n = 4 + (primero ? primero.length + 4 : 2);
  return n > 21 ? 'largo' : n > 9 ? 'medio' : 'corto';
};

/**
 * La pregunta al registrar sin cuentas: Tino, con la libreta, y debajo un
 * cuadro con los lugares.
 * @param {{ nombre: string, pedido: Pedido, arriba: string }} d
 */
function _htmlPide({ nombre, pedido, arriba }) {
  return `
      <div class="pu-llegada">
        ${arriba}
        <p class="pu-globo">${_htmlTitulo(pedido.titulo, nombre)}<span>${pedido.dice}</span></p>
        ${htmlTinoSol('anota', { tamano: 240, clase: 'pu__tino' })}
      </div>
      <div class="pu-cuadro">
        <h2 class="pu__titulo" id="lugares-titulo" tabindex="-1">¿Dónde tienes tu dinero?</h2>
        ${htmlTejasLugares()}
      </div>`;
}

/** Un lugar sin casilla: su logo y, debajo, su nombre (ADR 409). */
const _htmlSitio = ({ id, nombre, banco }) =>
  `<button type="button" class="pu-sitio" ${id === 'otro' ? 'data-action="lugar-otros"' : `data-action="lugar-abrir" data-lugar="${id}"`}>${logoSuelto(banco)}<span>${nombre}</span></button>`;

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
      <div class="pu-cuadro"><div class="pu-sitios">${LUGARES.map(_htmlSitio).join('')}</div></div>`;
}

/** La primera vez, sin nada anotado (ADR 409): la frase en dos renglones, Tino y los seis lugares. */
const _htmlAnota = (nombre, atras) => `<form class="pu pu--nombre pu--lugares pu--anota pu--paisaje" id="form-lugares" novalidate>
      <div class="pu-llegada">
        ${atras}
        <p class="pu-globo"><b>${saludo(nombre, 'Mucho gusto')}</b></p>
        <h2 class="pu__titulo" id="lugares-titulo" tabindex="-1"><span>Anota dónde</span> <span>está tu dinero</span></h2>
        <span class="pu__tino" data-pose="libreta" aria-hidden="true"><i></i><i></i></span>
      </div>
      <div class="pu-cuadro">
        <div class="pu-sitios">${LUGARES.map(_htmlSitio).join('')}</div>
        <div class="pu__salidas">
          <button type="button" class="pu-enlace pu-despues" data-action="onboarding-despues">${icon('suelto-tinto')}<span>Lo hago después</span></button>
        </div>
      </div>
    </form>`;

/** La hoja de "Otro lugar": más bancos y, al final, el que se escribe. */
export function htmlOtrosLugares(usados = []) {
  const bancos = _sinUsar(OTROS_LUGARES, usados);
  return `
    <div class="pu-velo" data-action="lugar-otros-cerrar"></div>
    <section class="pu-hoja pu-otros" role="dialog" aria-modal="true" aria-labelledby="otros-titulo">
      <h2 id="otros-titulo" tabindex="-1">¿Dónde más?</h2>
      <div class="pu-lugares juntas-en-dos">${bancos.map(_htmlLugar).join('')}
        ${htmlCuadroOtro({ texto: 'Otro', datos: 'data-action="lugar-abrir" data-lugar="otro-nuevo"' })}
        <button type="button" class="pu-despues" data-action="lugar-otros-cerrar">${icon('x')}<span>Cerrar</span></button></div>
    </section>`;
}

/** Un lugar ya lleno. Solo, lleva el color de su banco, como los cuadros de abajo (ADR 383 D7). */
function _htmlListo(l, i, { length }) {
  const { texto } = _marca(l.id);
  const solo = length === 1 ? ` pu-listo--solo" style="--marca-tinta:${texto};--velo:${texto.toLowerCase() === '#ffffff' ? 20 : 0}%` : '';
  return `
      <button type="button" class="pu-listo${solo}" data-action="lugar-abrir" data-lugar="${l.id}">
        ${_teja(l.id)}<span class="sr-only">Cambiar </span><span class="pu-listo__nombre">${esc(nombreDelLugar(l))}</span>
        <span class="pu-listo__monto">${f(l.monto)}</span>
      </button>`;
}

/** Cuántas letras tiene el monto, para que la cifra larga baje de tamaño. */
export const largoDelMonto = (monto) => {
  const n = miles(monto ?? '').length;
  return n > 15 ? 'enorme' : n > 10 ? 'largo' : n > 7 ? 'medio' : 'corto';
};

/**
 * Lo que se llena del lugar abierto (ADR 408): el valor, con el logo al lado. En "Otro", antes
 * va su nombre, y el logo con él. Lo que hay que corregir se dice encima de su casilla.
 */
function _htmlAbierto(l, falta, b, pedido) {
  const nota = notaDelMonto(b, l.id, pedido);
  const logo = logoSuelto(bancoDelLugar(l));
  const duda = falta === 'poco' || falta === 'mucho' ? falta : null;
  const invalido = (si) => (si ? ' aria-invalid="true" aria-describedby="lugar-falta"' : '');
  return `
        ${_esOtro(l.id) ? `
        ${falta === 'nombre' ? htmlFalta('lugar-falta', _FALTA.nombre) : ''}
        <div class="pu-dato pu-dato--nombre">
          ${logo}<label class="sr-only" for="lugar-nombre">¿Cómo lo llamas?</label>
          <input class="pu-dato__texto" id="lugar-nombre" name="lugar-nombre" type="text" maxlength="${NOMBRE_LUGAR_MAX}" value="${esc(l.nombre)}" placeholder="${_ejemplo(l.id)}" autocomplete="off"${invalido(falta === 'nombre')} />
        </div>` : ''}
        ${duda ? htmlFalta('lugar-falta', duda === 'poco' ? `¿Son ${f(l.monto)} o ${f(l.monto * 1_000)}?` : _FALTA.mucho) : ''}
        <div class="pu-dato pu-valor">
          ${_esOtro(l.id) ? '' : logo}<label class="pu-valor__pregunta" for="lugar-monto">${esc(preguntaDelLugar(b, l.id, pedido))}</label>
          <span class="pu-monto" data-largo="${largoDelMonto(l.monto)}"><span aria-hidden="true">$</span><input id="lugar-monto" name="lugar-monto" type="text" inputmode="numeric" data-miles data-con-cero value="${miles(l.monto ?? '')}" placeholder="0" autocomplete="off"${invalido(duda)} /></span>
          <p class="pu-valor__nota" id="lugar-nota"${nota ? '' : ' hidden'}>${nota}</p>
        </div>
        ${duda ? _htmlDuda(duda, l.monto) : ''}`;
}

/** Cuánto suman, desde dos lugares. Cuenta el que se está llenando, para que el total no aparezca a mitad de lo escrito. */
export function textoSuma(b) {
  const conMonto = b.lugares.filter(l => l.monto !== null);
  return b.lugares.length < 2 || !conMonto.length ? '' : f(conMonto.reduce((s, l) => s + l.monto, 0));
}

/** El total, el primer renglón del cuadro (ADR 383). */
const _htmlTotal = (suma) => `<p class="pu-total"${suma ? '' : ' hidden'}><span>En total tienes</span> <b id="lugares-suma" data-largo="${largoDelTotal(suma)}">${suma}</b></p>`;

/** Cuánto ocupa el total, para que quepa junto a su rótulo. */
const largoDelTotal = (suma) => (suma.length > 13 ? 'largo' : suma.length > 10 ? 'medio' : 'corto');

/**
 * La pantalla completa.
 * @param {ReturnType<typeof leerBorrador>} b
 * @param {{ volver?: string, falta?: 'nombre' | 'monto' | 'poco' | 'mucho' | null, fallo?: boolean, pedido?: Pedido|null }} [opciones]
 *   `volver`: a dónde lleva la flecha. `fallo`: el celular no pudo guardar.
 */
export function htmlPasoLugares(b, { nombre = '', volver = 'Tu nombre', falta = null, fallo = false, pedido = null } = {}) {
  const suma = textoSuma(b);
  const aria = volver === 'Volver' ? volver : `Volver a ${volver === 'Inicio' ? volver : volver[0].toLowerCase() + volver.slice(1)}`;
  const atras = `<button type="button" class="pu__volver" data-action="onboarding-volver" aria-label="${aria}">${icon('arrow-left')}<span>${volver}</span></button>`;
  if (!b.lugares.length) {
    // Al registrar, sin un lugar no se sigue: solo se vuelve, y la frase dice para qué se pide (ADR 364).
    return `
    ${pedido ? `<form class="pu pu--nombre pu--lugares pu--pide" id="form-lugares" novalidate>${_htmlPide({ nombre, pedido, arriba: atras })}
    </form>` : _htmlAnota(nombre, atras)}
    <div id="onboarding-hoja"></div>`;
  }
  const seguir = (texto) => `<button type="submit" class="pu-boton">${fallo ? 'Intentar otra vez' : pedido?.boton ?? texto}</button>`;
  const abierto = b.lugares.find(l => l.id === b.abierto);
  // Con un lugar abierto solo se ve ese lugar: los demás vuelven con "Otro lugar".
  if (abierto) {
    const pregunta = preguntaDelLugar(b, abierto.id, pedido);
    return `
    <form class="pu pu--nombre pu--lugares pu--abierto pu--paisaje" id="form-lugares" novalidate>
      <div class="pu-llegada">
        ${atras}
        <p class="pu-globo"><b>${pedido?.sale > 0 ? esc(_tituloCon(pedido.titulo, nombre)) : saludo(nombre, 'Muy bien')}</b></p>
        <h2 class="pu__titulo" id="lugares-titulo" tabindex="-1" style="--letras:${letrasDeLaPregunta(pregunta)}">${esc(pregunta)}</h2>
        <span class="pu__tino" data-pose="escribe" aria-hidden="true"><i></i><i></i></span>
      </div>
      <div class="pu-cuadro">
        ${_htmlAbierto(abierto, falta, b, pedido)}
        <div class="pu__pie">
          ${seguir('Continuar')}
          <button type="button" class="pu-boton pu-boton--otro" data-action="lugar-agregar">${icon('plus')}<span>Otro lugar</span></button>
        </div>
      </div>
    </form>
    <div id="onboarding-hoja"></div>`;
  }
  // La lista queda abajo, junto al pulgar, y Tino espera en lo que sobra. Si no
  // cabe grande, el estilo lo esconde (ADR 385 D11).
  return `
    <form class="pu pu--nombre pu--lugares pu--lista" id="form-lugares" novalidate>
      <div class="pu-llegada">
        ${atras}
        ${htmlTinoSol('anota', { tamano: 240, clase: 'pu__tino' })}
      </div>
      <div class="pu-cuadro">
        <h2 class="pu__titulo" id="lugares-titulo" tabindex="-1">¿Dónde más tienes?</h2>
        ${fallo ? `
        <div class="pu-fallo" role="alert">${icon('alert')}<p><b>No se guardó tu dinero</b> A tu celular le falta espacio. Libera un poco e intenta otra vez</p></div>` : ''}
        ${_htmlTotal(suma)}
        ${b.lugares.map(_htmlListo).join('')}
        ${_htmlLosQueFaltan(b.lugares)}
        <div class="pu__pie">
          <button type="button" class="pu-boton pu-boton--otro" data-action="lugar-otros">${icon('plus')}<span>Otro lugar</span></button>
          ${seguir('Ver mi dinero')}
        </div>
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
  const nuevas = b.lugares.map(l => guardar('cuentas', cuentaDelLugar(l.id === paga ? { ...l, monto: l.monto + (pedido?.sale ?? 0) } : l)).id);
  delete S.config.primerUso;
  _flushNow();
  if (!estadoCuota().falloUltimoGuardado) return true;
  S.cuentas = S.cuentas.filter(c => !nuevas.includes(c.id));
  S.config.primerUso = b;
  EventBus.emit('state:change', { section: 'cuentas' });
  return false;
}
