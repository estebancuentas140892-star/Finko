/**
 * documentos/entender.js - de una frase a lo que se anota (Registrar en el
 * teléfono, ADR 275).
 *
 * `interpretarDictado()` y `apartadoDelDictado()` ya leen un gasto y deciden
 * a qué parte va. Aquí se junta todo lo que la caja de "¿Qué anotamos?"
 * necesita: varios gastos en una frase, el nombre de cada uno, la cuenta que
 * se nombró, lo que va a otras partes (un préstamo, un límite, una meta) y
 * lo que no se anota (una pregunta).
 *
 * Funciones puras, sin DOM ni estado. Lo que falta sale con lo de siempre
 * (hoy, la cuenta habitual) para corregir, no para llenar; el monto es lo
 * único que se pregunta.
 */

import { BANCOS_CO, TARJETA_PREFIJO } from '../../core/constants.js';
import { bancoClase } from '../../infra/bancos.js';
import { nombreDelServicio } from '../../infra/marcas.js';
import { seMiraOSeOye } from '../../infra/suele-ser-fijo.js';
import { apartadoDelDictado, cuotasDichasEn, diaDicho, fijoPorSuNombre, frecuenciaDicha, personaDicha } from './apartado.js';
import { detalleDelDictado, interpretarDictado, montoDicho, sinValores, tarjetasDelDictado } from './dictado.js';
import { hablaDeUnPago, pagoDicho } from './pago-dicho.js';

/** @typedef {{ id: string, nombre?: string, banco?: string, activa?: boolean, saldo?: number }} Cuenta */

/** Minúsculas, sin tildes y sin signos: para comparar. */
export const normal = t => String(t ?? '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
  .replace(/[^a-z0-9]+/g, ' ').trim();

const _mayuscula = t => (t ? t[0].toUpperCase() + t.slice(1) : '');

// ── LA CUENTA ────────────────────────────────────────────────────

const _GENERICAS = new Set(['cuenta', 'ahorros', 'corriente', 'banco', 'de', 'del', 'la', 'el', 'mi', 'otro', 'para']);

const _dichoEntero = (frase, alias) => Boolean(alias) && ` ${frase} `.includes(` ${alias} `);

const _aliasDelBanco = (id) => {
  const banco = BANCOS_CO.find(b => b.id === id);
  return !banco || id === 'Otro' ? [] : [normal(id), ...(banco.aliases ?? [])];
};

/**
 * La cuenta que la frase nombra: por su entidad ("con Nequi", "en efectivo")
 * o por una palabra de su nombre. Entre dos de la misma entidad gana la que
 * más palabras comparte; si empatan, la primera de `cuentas`.
 * @param {string} texto
 * @param {Cuenta[]} cuentas
 * @returns {string|null}
 */
export function cuentaDicha(texto, cuentas = []) {
  const frase = normal(texto);
  let mejor = null;
  for (const c of cuentas) {
    if (c.activa === false) continue;
    const propias = normal(c.nombre).split(' ').filter(p => p.length >= 3 && !_GENERICAS.has(p));
    const puntos = (_aliasDelBanco(c.banco).some(a => _dichoEntero(frase, a)) ? 2 : 0)
      + propias.filter(p => new RegExp(`\\b(?:con|en|de|desde|a|por)(?: la| el| mi)? (?:cuenta (?:de )?)?${p}\\b`).test(frase)).length;
    if (puntos > 0 && (!mejor || puntos > mejor.puntos)) mejor = { id: c.id, puntos };
  }
  return mejor?.id ?? null;
}

/**
 * La entidad que la frase nombra y que no tiene ninguna cuenta anotada.
 * @param {string} texto
 * @param {Cuenta[]} cuentas
 * @returns {string|null} El id de BANCOS_CO.
 */
export function bancoSinCuenta(texto, cuentas = []) {
  const frase = normal(texto);
  // "En el mercado pagó 50 mil" no habla de Mercado Pago.
  const antes = b => (b.tambienCobra ? '(?:a|con|en|por|desde) (?:mi )?' : '(?:a|con|en|por|al) (?:mi |el |la )?');
  const banco = BANCOS_CO.find(b => _aliasDelBanco(b.id).some(a => new RegExp(`\\b${antes(b)}${a}\\b`).test(frase)));
  return banco && !cuentas.some(c => c.activa !== false && c.banco === banco.id) ? banco.id : null;
}

// ── EL NOMBRE ────────────────────────────────────────────────────

/** Lo que se dice al contar un gasto y no es su nombre. */
const _SOBRA = new Set(['ya', 'gaste', 'gastamos', 'pague', 'pagamos', 'compre', 'compramos', 'costo', 'costaron', 'valio', 'cobraron',
  'fueron', 'fue', 'era', 'hice', 'hicimos', 'me', 'se', 'nos', 'hoy', 'ayer', 'antier', 'anteayer', 'anoche', 'ahorita', 'ahora', 'un', 'una', 'unos', 'unas',
  'el', 'la', 'los', 'las', 'por', 'de', 'del', 'en', 'con', 'y', 'a', 'al', 'que', 'mil', 'cuotas', 'cuota', 'tuve', 'tome', 'comi', 'fui']);

/** Palabras con que no empieza ni termina un nombre. */
const _ENLACE = new Set(['el', 'la', 'los', 'las', 'un', 'una', 'unos', 'unas', 'por', 'de', 'del', 'en', 'con', 'y', 'a', 'al', 'para', 'que', 'lo', 'me', 'se', 'mi']);

const _FECHAS = /\b(?:hoy|ayer|antier|anteayer|anoche|ahorita|esta (?:mañana|manana|tarde|noche)|hace \S+ (?:d[ií]as?|semanas?)|la semana pasada|(?:el|este|el pasado) (?:lunes|martes|mi[eé]rcoles|jueves|viernes|s[aá]bado|domingo)(?: pasado)?|el (?:d[ií]a )?\d{1,2}(?: de (?:enero|febrero|marzo|abril|mayo|junio|julio|agosto|septiembre|octubre|noviembre|diciembre)(?: (?:de|del) \d{4})?)?)\b/gi;

/** "con Nequi", "en efectivo", "a 12 cuotas", "con la tarjeta": cómo se pagó. */
function _sinCuenta(texto, cuentas) {
  const enOrden = lista => lista.filter(Boolean).sort((a, b) => b.length - a.length).map(a => a.replace(/ /g, '\\s+')).join('|');
  const nombres = enOrden([...BANCOS_CO.filter(b => !b.tambienCobra).flatMap(b => _aliasDelBanco(b.id)), ...cuentas.map(c => normal(c.nombre))]);
  // "PayPal 40 mil" y "el mercado pagó 50 mil" no son cómo se pagó; "con PayPal", sí.
  const cobran = enOrden(BANCOS_CO.filter(b => b.tambienCobra).flatMap(b => _aliasDelBanco(b.id)));
  // Se compara sin tildes, letra por letra: los índices valen para el original.
  const plano = texto.normalize('NFC').split('').map(c => c.normalize('NFD')[0].toLowerCase()).join('');
  const rx = new RegExp(`\\s*\\b(?:(?:con|en|por|desde|a)\\s+(?:mi\\s+)?(?:${cobran})|(?:(?:con|en|por|de|desde|a|al)\\s+)?(?:mi\\s+|la\\s+|el\\s+)?(?:cuenta\\s+(?:de\\s+)?)?(?:${nombres}|tarjeta(?:\\s+de\\s+(?:credito|debito))?(?:\\s+(?:visa|mastercard|amex))?|(?:a|en)\\s+\\S*\\s*cuotas?))\\b`, 'g');
  let salida = '';
  let desde = 0;
  for (const m of plano.matchAll(rx)) {
    salida += texto.normalize('NFC').slice(desde, m.index);
    desde = m.index + m[0].length;
  }
  return salida + texto.normalize('NFC').slice(desde);
}

/** Cada cuánto se paga no es parte del nombre: "Hosting, 40 mil cada mes". */
const _CADA_CUANTO = /\b(?:de\s+)?(?:cada\s+(?:mes|quincena|semana|semestre|a[ñn]o|d[ií]a|(?:\d{1,2}|dos|tres|seis|ocho|quince)(?:\s+(?:d[ií]as|meses))?)|(?:al|por)\s+(?:mes|quincena|semana|a[ñn]o)|todos\s+los\s+(?:meses|d[ií]as))\b/gi;

/** Lo más largo que se deja como nombre dicho; de ahí en adelante se resume. */
const PALABRAS_DEL_NOMBRE = 6;

/**
 * El nombre de lo que se cuenta, con las palabras de la persona: "Almuerzo,
 * 22 mil con Nequi" es "Almuerzo". Vacío si solo se dijo el monto; `null` si
 * lo dicho es una historia larga y conviene resumirla.
 * @param {string} texto
 * @param {Cuenta[]} [cuentas]
 * @returns {string|null}
 */
export function nombreDicho(texto, cuentas = []) {
  const limpio = _sinCuenta(String(texto ?? '').replace(_FECHAS, ' '), cuentas);
  const palabras = sinValores(limpio).split(/\s+/).filter(Boolean);
  const esSobra = p => _SOBRA.has(normal(p));
  while (palabras.length && esSobra(palabras[0])) palabras.shift();
  while (palabras.length && _ENLACE.has(normal(palabras.at(-1)))) palabras.pop();
  // Un verbo suelto en la mitad ("mercado gasté") tampoco es del nombre.
  const nombre = palabras.filter(p => !/^(?:gaste|pague|costo|valio|cobraron)$/.test(normal(p)));
  while (nombre.length && _ENLACE.has(normal(nombre.at(-1)))) nombre.pop();
  if (!nombre.length) return '';
  return nombre.length > PALABRAS_DEL_NOMBRE ? null : _mayuscula(nombre.join(' ').slice(0, 60));
}

// ── OTRA MONEDA ──────────────────────────────────────────────────

const _MONEDAS = [
  ['USD', String.raw`US\$|U\$S|USD`, String.raw`d[oó]lar(?:es)?|usd|us\$`],
  ['EUR', 'EUR|€', 'euros?|eur|€'],
];

/** "15,99" o "15.99" son quince con noventa y nueve; "1.200", mil doscientos. */
function _decimal(cifra) {
  const [, entero, decimales = ''] = /^(.*?)(?:[.,](\d{1,2}))?$/.exec(cifra);
  return Number(`${entero.replace(/\D/g, '')}.${decimales || 0}`);
}

/**
 * El valor en dólares o euros que trae la frase: "Hosting, 10 dólares",
 * "ChatGPT US$20", "veinte dólares". "Compré dólares, 500 mil" no lo es: ahí
 * lo que se dice está en pesos.
 * @param {string} texto
 * @returns {{ moneda: 'USD'|'EUR', valor: number, resto: string }|null} `resto`: la frase sin ese valor.
 */
export function monedaDicha(texto) {
  const t = String(texto ?? '');
  for (const [moneda, antes, despues] of _MONEDAS) {
    const cifra = String.raw`\d(?:[\d.,]*\d)?`;
    const m = new RegExp(String.raw`(?:${antes})\s?(${cifra})(\s?mil\b)?`, 'i').exec(t)
      ?? new RegExp(String.raw`\$?\s?(?<![\d.,])(${cifra})(\s?mil)?\s?(?:de\s)?(?:${despues})(?![\p{L}\d])`, 'iu').exec(t);
    if (m) return { moneda, valor: _decimal(m[1]) * (m[2] ? 1000 : 1), resto: _sinTrozo(t, m.index, m[0].length) };
    const palabra = new RegExp(String.raw`((?:[\p{L}]+\s+){1,4})(?:${despues})(?![\p{L}\d])`, 'iu').exec(t);
    if (!palabra) continue;
    // De las palabras de antes, las que juntas son un número.
    const palabras = palabra[1].trim().split(/\s+/);
    for (let i = 0; i < palabras.length; i++) {
      const numero = palabras.slice(i).join(' ');
      const valor = montoDicho(`${numero} pesos`);
      if (valor && !nombreDicho(numero)) {
        const desde = palabra.index + palabra[0].lastIndexOf(palabras.slice(i)[0]);
        return { moneda, valor, resto: _sinTrozo(t, desde, palabra.index + palabra[0].length - desde) };
      }
    }
  }
  return null;
}

/** Lo que va antes de un valor que no es el cobro. */
const _NO_ES_EL_COBRO = /(?:saldo|cupo|disponible|l[ií]mite|comisi[oó]n|manejo)[^$\d]{0,25}$/i;

/**
 * Cuántos pesos cobraron, en un mensaje que también trae el valor en otra
 * moneda: "Compraste USD 10,00 en NETFLIX. Te cobramos $36.400".
 * @param {string} texto
 * @param {{ rotulados?: boolean }} [d] Solo los que dicen COP: en una factura del exterior, "$" son dólares.
 * @returns {number|null}
 */
export function pesosDelCobro(texto, { rotulados = false } = {}) {
  const t = String(texto ?? '');
  const cifra = String.raw`(\d{1,3}(?:[.,]\d{3})+(?:[.,]\d{1,2})?|\d{4,}(?:[.,]\d{1,2})?)`;
  const rx = new RegExp(rotulados ? String.raw`\bCOP\s?\$?\s?${cifra}|\$?\s?${cifra}\s?COP\b` : String.raw`(?:(?<![US])\$|\bCOP\s?\$?)\s?${cifra}`, 'gi');
  for (const m of t.matchAll(rx)) if (!_NO_ES_EL_COBRO.test(t.slice(0, m.index))) return Math.round(_decimal(m[1] ?? m[2]));
  return null;
}

const _sinTrozo = (t, desde, largo) => `${t.slice(0, desde)} ${t.slice(desde + largo)}`.replace(/\s+([,.;])/g, '$1').replace(/\s+/g, ' ').replace(/[\s,;]+$/, '').trim();

// ── VARIOS EN UNA FRASE ──────────────────────────────────────────

/**
 * Los trozos de una frase que cuentan cada uno un gasto: "almuerzo 22 mil,
 * taxi 16.800 y mercado 186 mil" son tres. Un trozo sin monto se une al que
 * sigue ("treinta | y cinco mil"). Con uno solo, la frase entera.
 * @param {string} texto
 * @returns {string[]}
 */
export function partirEnGastos(texto) {
  const limpio = String(texto ?? '').trim();
  const trozos = limpio.split(/(\s*[;\n]+\s*|\s*,\s+|\s+y\s+|\s+más\s+)/i);
  const partes = [];
  let previo = '';
  for (let i = 0; i < trozos.length; i += 2) {
    const actual = previo + trozos[i];
    if (montoDicho(actual) !== null || monedaDicha(actual)) { partes.push(actual); previo = ''; } else previo = actual + (trozos[i + 1] ?? '');
  }
  if (previo.trim()) {
    if (!partes.length) return [limpio];
    partes[partes.length - 1] += ` ${previo.trim()}`;
  }
  return partes.length > 1 ? partes.map(p => p.trim()) : [limpio];
}

// ── LO QUE VA A OTRA PARTE ───────────────────────────────────────

const _MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];

function _sumarDias(iso, dias) {
  const d = new Date(`${iso}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + dias);
  return d.toISOString().slice(0, 10);
}

/**
 * La fecha que viene: "para junio" (el último día), "en 20 días", "en 3
 * meses". `null` si no se dijo.
 * @param {string} texto
 * @param {string} hoyISO
 * @returns {string|null}
 */
export function fechaQueViene(texto, hoyISO) {
  const frase = normal(texto);
  let m = new RegExp(`\\b(?:para|en|antes de) (?:el \\S+ de )?(${_MESES.join('|')})(?: (?:de|del) (\\d{4}))?\\b`).exec(frase);
  if (m) {
    const mes = _MESES.indexOf(m[1]) + 1;
    const [anioHoy, mesHoy] = hoyISO.split('-').map(Number);
    const anio = m[2] ? Number(m[2]) : anioHoy + (mes < mesHoy ? 1 : 0);
    return new Date(Date.UTC(anio, mes, 0, 12)).toISOString().slice(0, 10);
  }
  m = /\ben (\d{1,3}|un|una|dos|tres|cuatro|cinco|seis|ocho|diez|quince|veinte|treinta) (dia|semana|mes|ano)(?:e?s)?\b/.exec(frase);
  if (!m) return null;
  const n = Number(m[1]) || { un: 1, una: 1, dos: 2, tres: 3, cuatro: 4, cinco: 5, seis: 6, ocho: 8, diez: 10, quince: 15, veinte: 20, treinta: 30 }[m[1]];
  if (m[2] === 'dia' || m[2] === 'semana') return _sumarDias(hoyISO, n * (m[2] === 'semana' ? 7 : 1));
  const d = new Date(`${hoyISO}T12:00:00Z`);
  const dia = d.getUTCDate();
  d.setUTCDate(1);
  d.setUTCMonth(d.getUTCMonth() + n * (m[2] === 'ano' ? 12 : 1));
  d.setUTCDate(Math.min(dia, new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate()));
  return d.toISOString().slice(0, 10);
}

/**
 * Sacó dinero de un cajero o de un banco: lo dice ella ("saqué 100 mil") o el
 * banco ("retiraste"). "Retiro" solo no basta, porque hay retiros espirituales
 * y un pueblo que se llama así: va con el cajero, con "efectivo" o con el
 * valor. "Saqué la cédula" o "unas copias" y lo que cobró el cajero sí son
 * gastos.
 */
const _RETIRO = /\b(?:retire|saque|retiramos|sacamos)\b(?! (?:(?:foto)?copias?|cita)\b| (?:un[ao]?s?|el|la|los|las|mis?|otr[ao])\b(?! (?:\d|dinero|plata|efectivo|billetes?|pesos|millon|sueldo|salario|quincena|mesada|prima|ahorros)))|\b(?:retiraste|sacaste)\b|^(?!.*\b(?:comision|cobro|costo)\b)(?:(?=.*\bretiro\b).*\b(?:cajero|atm|corresponsal)\b|.*(?<!\bel )\bretiro (?:de |en |por )?(?:efectivo|\d+ (?:mil|millon\w*|\d{3}))\b)/;

/**
 * "Saqué 100 mil del fondo": el fondo es dinero que sigue en sus cuentas, así
 * que baja el fondo y nada sale de un banco. No es el de pensiones ni el de
 * empleados. "Lo usé para el médico" dice en qué se fue: es un gasto.
 */
const _DEL_FONDO = /^(?!.*\b(?:cajero|atm|corresponsal|pase|transferi|movi|mande|envie)\b)(?!.*\b(?:use|usamos|uso|usar)\b.*\bfondo\b.*\b(?:para|en)\b).*\b(?:saque|sacamos|saco|saca|sacar|retire|retiramos|retiro|retirar|tome|tomamos|tomar|cogi|cogimos|coger|quite|quitamos|quitar|use|usamos|uso|usar)\b.*\bdel? (?:mi |el )?fondo\b(?! (?:del?\b(?! (?:mis? |las? )?emergencias?\b)|nacional|mutuo|voluntario|comun))/;

/** Lo que dice que va a una parte que no es un gasto, un ingreso, un fijo ni una deuda. El primero que calce. */
const _OTRAS = [
  ['fondo-sacar', _DEL_FONDO],
  ['presto', /\b(?:le|les) (?:preste|prestamos)\b|\bpreste\b|\bme debe\b|\bme deben\b/],
  ['transferir', new RegExp(`\\b(?:pase|transferi|movi) .*\\b(?:de|desde)\\b .*\\ba\\b|${_RETIRO.source}`)],
  ['fondo', /\b(?:guard\w+|ahorr\w+|mete|meti|aport\w+|pon|puse|para|al|en)\b.*\b(?:fondo|emergencias?)\b/],
  ['presupuesto', /\b(?:maximo|tope|limite|no (?:mas|gastar mas) de|hasta)\b/],
  ['inversion', /\b(?:inverti|invertir|cdt|acciones|fiducuenta|fiducia|cripto\w*|bitcoin)\b/],
  ['apartados', /\b(?:reserva\w*|aparta\w*|aparte)\b/],
  ['metas', new RegExp(`\\bmeta\\b|\\bquiero\\b|\\bahorrar para\\b|\\bpara (?:${_MESES.join('|')})\\b`)],
];

/** Lo que dice que el dinero ya salió: entonces "para junio" es de qué fue, no una meta. */
const _YA_PAGO = /\b(?:gaste|gastamos|pague|pagamos|compre|compramos|me costo|me cobraron)\b/;

/**
 * La parte que la frase pide cuando no es de las de siempre, o ''.
 * @param {string} texto
 * @returns {string}
 */
export function otraParteDicha(texto) {
  const frase = normal(texto);
  if (_YA_PAGO.test(frase)) return '';
  return _OTRAS.find(([, rx]) => rx.test(frase))?.[0] ?? '';
}

/** "Pasé 100 mil a Nequi": si Nequi es una cuenta suya, el dinero solo cambió de lugar. */
const _pasoASuCuenta = (texto, cuentas) => {
  const m = /^(?!les? ).*?\b(?:pase|transferi|movi|mande|envie)\b.*? (a .+)$/.exec(normal(texto));
  return Boolean(m && cuentaDicha(m[1], cuentas));
};

/** El nombre de una meta, una reserva o una inversión: sin el plazo ni lo que se pide. */
function _nombreDelPlan(texto) {
  const sinPlazo = String(texto ?? '')
    .replace(new RegExp(`\\b(?:para|en|antes de) (?:${_MESES.join('|')})(?: de \\d{4})?\\b`, 'gi'), ' ')
    .replace(/\ben \S+ (?:d[ií]as?|semanas?|mes(?:es)?|años?)\b/gi, ' ')
    .replace(/\b(?:una |la )?(?:meta|reserva)(?: de| para)?\b|\bquiero(?: ahorrar| comprar)?(?: para)?\b|\bahorrar para\b|\bapart\w+(?: para)?\b|\binvert\w+(?: en)?\b|\binvertí(?: en)?\b/gi, ' ');
  return nombreDicho(sinPlazo) ?? '';
}

/**
 * Lo que recibe el formulario de esa parte.
 * @param {string} parte
 * @param {{ texto: string, hoy: string, cuentas: Cuenta[], interp: object }} d
 */
function _datosDeOtra(parte, { texto, hoy, cuentas, interp }) {
  const monto = interp.total?.valor ?? null;
  if (parte === 'presto') return { nombre: _deQuien(texto), monto, fecha: fechaQueViene(texto, hoy) };
  if (parte === 'presupuesto') return { nombre: interp.categoria ?? '', monto, categoria: interp.categoria };
  if (parte === 'fondo' || parte === 'fondo-sacar') return { nombre: 'Fondo de emergencia', monto, fecha: interp.fecha?.valor ?? null };
  if (parte === 'transferir') {
    const [de, a = ''] = String(texto).split(/\s+a\s+(?!\S*\s*cuotas)/i);
    // "Saqué 100 mil y los pasé a Nequi": dice a dónde llegó.
    const retiro = _RETIRO.test(normal(texto)) && !/\b(?:pase|transferi|movi|consigne)\b/.test(normal(texto));
    // "En efectivo" es como lo recibió, no de dónde salió.
    const origen = cuentaDicha(de, retiro ? cuentas.filter(c => bancoClase(c.banco) !== 'efectivo') : cuentas);
    const destino = retiro ? null : cuentaDicha(`a ${a}`, cuentas);
    const como = id => cuentas.find(c => c.id === id)?.nombre;
    const nombre = retiro ? 'Retiro en efectivo' : (origen && destino ? `De ${como(origen)} a ${como(destino)}` : 'Entre tus cuentas');
    return { nombre, monto, fecha: interp.fecha?.valor ?? null, cuentaId: origen, destinoId: destino, retiro };
  }
  return { nombre: _nombreDelPlan(texto), monto, fecha: fechaQueViene(texto, hoy) };
}

/** A quién se le prestó: "a Camila", "a mi mamá"; o quién debe: "Andrés me debe". */
function _deQuien(texto) {
  const dicha = personaDicha(texto);
  if (dicha) return dicha;
  const m = /\ba (?:mi )?([\p{L}]{3,})/u.exec(texto) ?? /^\s*(?:mi )?([\p{L}]{3,}) me deben?\b/iu.exec(texto);
  return m && !/^(?:un|una|los|las|cuotas)$/i.test(m[1]) ? _mayuscula(m[1]) : '';
}

// ── LO QUE NO SE ANOTA ───────────────────────────────────────────

const _DONDE_SE_VE = [
  [/\b(?:pagar|vence|vencido|vencen|toca|proximo pago)\b/, 'agenda'],
  [/\b(?:debo|deuda|deudas)\b/, 'deudas'],
  [/\bme deben?\b/, 'personales'],
  [/\b(?:gaste|gasto|gastado|gastando|se me fue|se va)\b/, 'analisis'],
  [/\b(?:tengo|queda|quedan|saldo|disponible|cuenta)\b/, 'tesoreria'],
];

/**
 * ¿Es una pregunta y no algo que pasó? Da la parte donde se ve la respuesta.
 * @param {string} texto
 * @returns {string|null} El id de la parte (infra/partes.js).
 */
export function preguntaDicha(texto) {
  const frase = normal(texto);
  const pregunta = /[¿?]/.test(texto) || /^(?:que|cuanto|cuanta|cuantos|cuando|como|cual|donde|puedo|me alcanza)\b/.test(frase);
  if (!pregunta || montoDicho(texto) !== null) return null;
  return _DONDE_SE_VE.find(([rx]) => rx.test(frase))?.[1] ?? 'movimientos';
}

/** ¿Lo escrito es el mensaje de un banco o una empresa, pegado en la caja? */
export function pareceMensaje(texto) {
  const t = String(texto ?? '');
  return t.length > 60 && /\$\s?\d|\bcodigo\b|\bcódigo\b/i.test(t)
    && /\b(?:compraste|pagaste|recibiste|recibimos|hemos recibido|transferiste|retiraste|sacaste|enviaste|te informa|informa|código|codigo|transacci[oó]n|\*\d{3,4})\b/i.test(t);
}

/** ¿El mensaje trae un código de seguridad? Nunca se guarda. */
export const traeCodigo = texto => /\b(?:codigo|clave|otp|token|pin)\b/.test(normal(texto)) && /\b\d{4,8}\b/.test(texto);

// ── QUIÉN PAGÓ ───────────────────────────────────────────────────

/**
 * La persona de "Me deben" que la frase nombra: "Andrés me pagó 100 mil".
 * @param {string} texto
 * @param {{ id: string, persona?: string, liquidado?: boolean }[]} personales
 * @returns {string|null}
 */
export function quienPago(texto, personales = []) {
  const frase = normal(texto);
  const activos = personales.filter(p => !p.liquidado
    && normal(p.persona).split(' ').some(n => n.length >= 3 && !_GENERICAS.has(n) && _dichoEntero(frase, n)));
  return activos.length === 1 ? activos[0].id : null;
}

// ── TODO JUNTO ───────────────────────────────────────────────────

/** Con qué se pagó: "con Nequi", "desde la cuenta de Bancolombia", "por la app de Nu". */
const _DE_DONDE = /\b(?:con|desde|por) (?:(?:la|el|mi) )?(?:(?:cuenta|app|tarjeta(?: de)? debito)(?: de ahorros)? )?(?:de )?\S+/g;

/** Lo dicho en `apartado.js` y cómo se llama aquí. */
const _TIPO_DE = { 'gasto': 'gasto', 'ingreso': 'ingreso', 'ingreso-fijo': 'ingreso-fijo', 'nuevo-fijo': 'fijos', 'nueva-deuda': 'deudas', 'pago-fijo': 'pago-fijo', 'abono': 'abono' };

/**
 * @typedef {object} Anotacion
 * @property {string} tipo  'gasto', 'ingreso', 'ingreso-fijo', 'fijos',
 *   'deudas', 'pago-fijo', 'abono', 'presto', 'fondo', 'fondo-sacar', 'presupuesto',
 *   'metas', 'apartados', 'inversion' o 'transferir'.
 * @property {number|null} monto
 * @property {string} nombre
 * @property {string|null} fecha
 * @property {string} [moneda]         Se dijo en dólares o euros: `monto` son los pesos que cobraron, si se dijeron.
 * @property {number} [montoOriginal]  Cuánto, en esa moneda.
 * @property {boolean} [conCual]       Se pagó con una de varias tarjetas y no se sabe cuál: hay que preguntarlo.
 */

/**
 * @param {{ texto: string, hoy: string, cuentas?: Cuenta[], tarjetas?: object[], fijos?: object[],
 *   deudas?: object[], personales?: object[], tipo?: string, firme?: boolean, enFijos?: boolean,
 *   cuentaDeSiempre?: (categoria: string|null) => string|null,
 *   categoriaDelLugar?: (lugar: string) => string|null,
 *   categoriaDeSiempre?: (nombre: string|null) => string|null }} d
 *   `tipo`: lo que la persona eligió; manda sobre lo que Finko deduzca.
 *   `cuentaDeSiempre`: la cuenta con que se paga casi siempre esa categoría.
 *   `firme`: lo eligió después de ver lo que Finko entendió. Si no, "Pagué el
 *   arriendo" es su pago fijo aunque se haya empezado por un gasto.
 *   `enFijos`: se está contando desde Fijos: un pago que no tiene fijo es uno por crear.
 *   `fijos`: todos los que se pueden pagar; `pendiente: false`, los que no
 *   tienen nada por pagar este mes.
 * @returns {{ pregunta: string|null, lista: Anotacion[] }}
 */
export function entender(d) {
  const texto = String(d.texto ?? '').trim();
  if (!texto) return { pregunta: null, lista: [] };
  const pregunta = d.tipo ? null : preguntaDicha(texto);
  if (pregunta) return { pregunta, lista: [] };
  if (!d.tipo || d.tipo === 'gasto') {
    const partes = partirEnGastos(texto);
    if (partes.length > 1) {
      const lista = partes.map(p => _una(p, { ...d, tipo: d.tipo ?? '', firme: true }));
      if (lista.every(a => a.tipo === 'gasto' && a.nombre)) {
        // "Ayer, almuerzo 22 mil y taxi 16 mil": los dos fueron ayer.
        const dichas = [...new Set(lista.filter(a => a.fechaDicha).map(a => a.fecha))];
        return { pregunta: null, lista: dichas.length === 1 ? lista.map(a => ({ ...a, fecha: dichas[0] })) : lista };
      }
    }
  }
  return { pregunta: null, lista: [_una(texto, d)] };
}

/**
 * Finko lleva las cuentas en pesos: lo dicho en otra moneda queda sin valor
 * y con lo que se dijo, para calcularlo. Si la frase trae también los pesos
 * ("10 dólares, 42 mil pesos"), son los que cobraron.
 */
function _una(texto, d) {
  const otra = monedaDicha(texto);
  if (!otra) return _enPesos(texto, d);
  const a = _enPesos(otra.resto, d);
  return { ...a, texto, monto: a.monto > 0 ? a.monto : null, moneda: otra.moneda, montoOriginal: otra.valor };
}

function _enPesos(texto, d) {
  const { hoy, cuentas = [], tarjetas = [], fijos = [], deudas = [], personales = [], tipo = '' } = d;
  const interp = interpretarDictado({ texto, hoy, categoriaDelLugar: d.categoriaDelLugar });
  const monto = interp.total?.valor ?? null;
  const otra = tipo in _OTRA_ELEGIDA ? (tipo === 'fondo' && _DEL_FONDO.test(normal(texto)) ? 'fondo-sacar' : tipo) : (tipo ? '' : otraParteDicha(texto) || (_pasoASuCuenta(texto, cuentas) ? 'transferir' : ''));
  if (otra) return { tipo: otra, texto, fecha: null, ..._datosDeOtra(otra, { texto, hoy, cuentas, interp }) };

  const deDonde = cuentaDicha((normal(texto).match(_DE_DONDE) ?? []).join(' '), cuentas);
  const posiblesTarjetas = tarjetasDelDictado(interp, texto, tarjetas, Boolean(deDonde));
  const tarjeta = posiblesTarjetas.length === 1 ? posiblesTarjetas[0] : null;
  // Uno ya pagado este mes solo cuenta si se habla de pagarlo: "agua, 2 mil" es una botella.
  const dicePago = hablaDeUnPago(texto);
  const posibles = tipo === 'pago-fijo' || dicePago ? fijos : fijos.filter(x => x.pendiente !== false);
  const contexto = { fijos: 'fijo', deudas: 'deuda', ingreso: '', gasto: '' }[tipo] ?? '';
  const analisis = apartadoDelDictado({
    texto, interp: tarjeta ? { ...interp, conTarjeta: true } : interp, fijos: posibles, deudas, contexto, tarjetas: tarjetas.length, hoy,
  });
  const quien = quienPago(texto, personales);
  // "Andrés me pagó 100 mil": es dinero que entra, aunque "pagó" suene a gasto.
  let destino = tipo || _TIPO_DE[analisis.apartado] || 'gasto';
  // "Pagué la tarjeta" baja la deuda aunque se haya empezado por un gasto (BUG-042).
  if (tipo === 'gasto' && !d.firme && interp.pagaTarjeta && analisis.apartado === 'abono') destino = 'abono';
  // Eligió "Un ingreso" y contó uno que se repite ("me pagan 3 millones cada
  // mes el 30"): es el ingreso fijo, no dinero que ya llegó.
  if (tipo === 'ingreso' && analisis.apartado === 'ingreso-fijo') destino = 'ingreso-fijo';
  // "Sueldo, 4 millones" no dice "me llegó", pero nadie paga su sueldo.
  if (!tipo && /\b(?:sueldo|salario|nomina|cesantias|(?<!mi )prima)\b/.test(normal(texto)) && !_YA_PAGO.test(normal(texto)) && ['gasto', 'fijos'].includes(destino)) {
    destino = destino === 'fijos' ? 'ingreso-fijo' : 'ingreso';
  }
  if (!tipo && quien && /\bme (?:pago|abono|devolvio|dio|consigno|transfirio)\b/.test(normal(texto))) destino = 'ingreso';
  const pago = _pagoOFijoNuevo(texto, { tipo: tipo === 'gasto' && !d.firme ? '' : tipo, destino, dicePago, analisis, monto, fijos: posibles, enFijos: d.enFijos });
  destino = pago?.tipo ?? destino;
  const base = { tipo: destino, texto, monto, fecha: interp.fecha?.valor ?? hoy, fechaDicha: Boolean(interp.fecha) };
  // "El seguro de Bancolombia con Nequi" salió de Nequi; lo que entra "a Nequi" llega ahí.
  const cuentaId = (destino !== 'ingreso' && deDonde) || cuentaDicha(texto, cuentas);

  if (destino === 'fijos') {
    const dicho = analisis.fijo.marca ? '' : nombreDicho(texto.replace(_CADA_CUANTO, ' '), cuentas) || '';
    const fijo = { ...analisis.fijo, ...fijoPorSuNombre(dicho) };
    const dia = diaDicho(texto) || fijo.frecuencia === 'Quincenal' ? fijo.diaPago : Number(base.fecha.slice(8)) || fijo.diaPago;
    const cuotas = /\bcuotas?\b/.test(normal(texto)) ? cuotasDichasEn(texto) : null;
    return {
      ...base, ...fijo, diaPago: dia, nombre: fijo.nombre || dicho, cuentaId,
      cuotas: cuotas > 1 ? cuotas : null, yaPago: _YA_PAGO.test(normal(texto)) || null,
    };
  }
  if (destino === 'deudas') return { ...base, ...analisis.deuda, tipo: 'deudas', deTipo: analisis.deuda.tipo, nombre: analisis.deuda.nombre || analisis.deuda.entidadOtra || (analisis.deuda.entidad ?? ''), monto: analisis.deuda.saldo };
  if (destino === 'ingreso-fijo') return { ...base, ...analisis.ingresoFijo };
  if (destino === 'pago-fijo') {
    return {
      ...base, fijoId: pago.fijoId, cuales: pago.cuales, marca: analisis.fijo.marca ?? null, nombre: fijos.find(x => x.id === pago.fijoId)?.label ?? (analisis.fijo.nombre || nombreDicho(texto, cuentas) || ''),
      cuentaId, bancoNuevo: cuentaId ? null : bancoSinCuenta(texto, cuentas),
    };
  }
  if (destino === 'abono') {
    // "A Davivienda" es a quién se le pagó; "con Davivienda", de dónde salió.
    return { ...base, deudaId: analisis.deudaId, nombre: deudas.find(x => x.id === analisis.deudaId)?.label ?? '', cuentaId: deDonde };
  }

  if (destino === 'ingreso') {
    const frecuencia = frecuenciaDicha(texto);
    return {
      ...base,
      nombre: quien ? personales.find(p => p.id === quien).persona : _nombreDelIngreso(texto, cuentas, interp),
      cuentaId: cuentaId ?? d.cuentaDeSiempre?.(null) ?? null,
      bancoNuevo: cuentaId ? null : bancoSinCuenta(texto, cuentas),
      categoria: _categoriaDelIngreso(texto),
      frecuencia, diaPago: frecuencia ? diaDicho(texto) : null,
      personaId: quien,
    };
  }

  // La tarjeta que pagó no está en Finko o no debe nada: es un gasto con su nombre.
  const suNombre = nombreDicho(texto, cuentas);
  const dicho = interp.pagaTarjeta && (interp.pagaTarjeta.sola || !suNombre) ? interp.pagaTarjeta.nombre : suNombre;
  // "Prime" es Prime Video (ADR 291).
  const nombre = dicho && nombreDelServicio(dicho);
  // Con dos tarjetas no se elige por ella ni se pone la cuenta de siempre: se pregunta (BUG-057).
  // "Con la tarjeta Nequi" es la de su cuenta, si ninguna de crédito es de ahí.
  const conCual = posiblesTarjetas.length > 1 && !deDonde
    && (!cuentaId || interp.cuotas > 1 || /\bcredito\b/.test(normal(texto)) || posiblesTarjetas.some(t => cuentaDicha(t.descripcion ?? '', cuentas) === cuentaId));
  // La que la persona le puso la última vez gana sobre la de la palabra.
  const categoria = d.categoriaDeSiempre?.(nombre) ?? d.categoriaDeSiempre?.(dicho) ?? interp.categoria ?? (seMiraOSeOye(nombre) ? 'Entretenimiento' : null);
  return {
    ...base,
    tipo: 'gasto',
    nombre: nombre ?? interp.nota ?? '',
    categoria,
    subcategoriaId: categoria === interp.categoria ? interp.subcategoriaId ?? null : null,
    caracter: (categoria === interp.categoria ? interp.caracter : null) ?? detalleDelDictado('', categoria ?? 'Otros').caracter,
    cuentaId: tarjeta ? TARJETA_PREFIJO + tarjeta.id : conCual ? null : cuentaId ?? d.cuentaDeSiempre?.(categoria) ?? null,
    cuentaDicha: Boolean(tarjeta || (cuentaId && !conCual)),
    ...(conCual ? { conCual } : {}),
    bancoNuevo: tarjeta || cuentaId ? null : bancoSinCuenta(texto, cuentas),
    cuotas: tarjeta ? interp.cuotas ?? 1 : conCual ? interp.cuotas ?? null : null,
  };
}

/**
 * Si lo dicho es el pago de un fijo que ya existe o uno nuevo. `null` si no
 * es ninguno de los dos.
 * @returns {{ tipo: 'pago-fijo'|'fijos', fijoId?: string|null, cuales?: string[] }|null}
 */
function _pagoOFijoNuevo(texto, { tipo, destino, dicePago, analisis, monto, fijos, enFijos = false }) {
  const pago = pagoDicho({ texto, monto, marca: analisis.fijo.marca, categoria: analisis.fijo.categoria, fijoId: analisis.fijoId }, fijos);
  if (tipo === 'fijos') return pago.fijoId && dicePago ? { tipo: 'pago-fijo', ...pago } : null;
  // "Internet, 120 mil cada 6", dicho donde se paga: es uno nuevo.
  if (tipo === 'pago-fijo') return !pago.fijoId && !dicePago && (frecuenciaDicha(texto) || diaDicho(texto)) ? { tipo: 'fijos' } : { tipo, ...pago };
  if (destino === 'pago-fijo') return { tipo: destino, ...pago };
  return !tipo && dicePago && ['gasto', 'fijos'].includes(destino) && (enFijos || pago.fijoId || pago.cuales.length) ? { tipo: 'pago-fijo', ...pago } : null;
}

/** Las partes que se eligen a mano y tienen su propio formulario. */
const _OTRA_ELEGIDA = { presto: 1, fondo: 1, presupuesto: 1, metas: 1, apartados: 1, inversion: 1, transferir: 1 };

const _INGRESOS = [
  [/\b(?<!\bmi )prima\b/, 'Prima de servicios', 'Prima'], [/\b(?:sueldo|salario|nomina|quincena)\b/, 'Salario', 'Sueldo'],
  [/\bpension\b/, 'Pensión', 'Pensión'], [/\bcesantias\b/, 'Cesantías', 'Cesantías'], [/\bsubsidio\b/, 'Subsidio', 'Subsidio'],
  [/\b(?:venta|vendi|ventas)\b/, 'Venta', 'Venta'], [/\bhonorarios\b/, 'Honorarios', 'Honorarios'],
  [/\bregal\w+\b/, null, 'Regalo'], [/\bpremio\b/, null, 'Premio'],
];

const _ingresoDicho = texto => _INGRESOS.find(([rx]) => rx.test(normal(texto)));

const _categoriaDelIngreso = texto => _ingresoDicho(texto)?.[1] ?? null;

function _nombreDelIngreso(texto, cuentas, interp) {
  const dicho = _ingresoDicho(texto)?.[2] ?? interp.concepto?.valor;
  if (dicho) return dicho;
  const sinVerbo = String(texto).replace(/\b(?:me )?(?:lleg[oó]|llegaron|pag[oó]|pagaron|consignaron|consign[oó]|transfirieron|transfiri[oó]|giraron|gir[oó]|abonaron|devolvieron|devolvi[oó]|entr[oó]|entraron|recib[ií]|cobr[eé]|gan[eé])\b/gi, ' ');
  return nombreDicho(sinVerbo, cuentas) ?? '';
}
