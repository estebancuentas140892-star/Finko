/**
 * documentos/dictado.js - entiende un gasto contado con palabras (ADR 242).
 *
 * La persona le dice a Finko (con el micrófono o con el del teclado) algo
 * como "ayer salí con mi mamá a comprar en el supermercado y gasté un total
 * de 120000 pesos", y `interpretarDictado()` saca el monto, la fecha, el
 * lugar y la categoría con reglas, en el teléfono y sin internet. Devuelve
 * una `Interpretacion` con la misma forma que la de un mensaje del banco
 * (mensajes.js), así la hoja del lector la muestra y la registra igual.
 * Suma `categoria` y `nota`, lo que el gasto lleva.
 *
 * Funciones puras, sin DOM ni estado. Lo que no se reconoce queda en null:
 * nunca se completa con un supuesto. Lo dicho no se guarda.
 */

import { resolverMarca } from '../../infra/marcas.js';
import { CARRO_O_MOTO, CUOTAS_COMPRA, CARACTER_CATEGORIA_GASTO, SUBCATEGORIAS_GASTO, VEHICULOS } from '../../core/constants.js';

/** Lo más largo que se lee: una frase o dos, no un dictado entero. */
export const MAX_DICTADO = 500;

// ── TEXTO ───────────────────────────────────────────────────────

/** Minúsculas y sin tildes, para comparar; la ñ también pierde su tilde. */
function _normal(palabra) {
  return String(palabra ?? '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}

/**
 * Las palabras de la frase, cada una con su forma para mostrar (`orig`) y su
 * forma para comparar (`n`). "$120.000" queda en "$" y "120.000"; la coma o
 * el punto que cierran una palabra se van.
 */
function _palabras(texto) {
  return String(texto ?? '')
    .slice(0, MAX_DICTADO)
    .replace(/\$/g, ' $ ')
    .split(/\s+/)
    .map(p => p.replace(/^[¿¡"'(]+|[?!"'),;:]+$/g, '').replace(/[.,]+$/g, ''))
    .filter(Boolean)
    .map(orig => ({ orig, n: _normal(orig) }));
}

// ── NÚMEROS DICHOS ──────────────────────────────────────────────

const _UNIDADES = {
  cero: 0, un: 1, uno: 1, una: 1, dos: 2, tres: 3, cuatro: 4, cinco: 5, seis: 6, siete: 7, ocho: 8, nueve: 9,
  diez: 10, once: 11, doce: 12, trece: 13, catorce: 14, quince: 15, dieciseis: 16, diecisiete: 17,
  dieciocho: 18, diecinueve: 19, veinte: 20, veintiun: 21, veintiuno: 21, veintiuna: 21, veintidos: 22,
  veintitres: 23, veinticuatro: 24, veinticinco: 25, veintiseis: 26, veintisiete: 27, veintiocho: 28,
  veintinueve: 29, treinta: 30, cuarenta: 40, cincuenta: 50, sesenta: 60, setenta: 70, ochenta: 80,
  noventa: 90, cien: 100, ciento: 100, doscientos: 200, doscientas: 200, trescientos: 300, trescientas: 300,
  cuatrocientos: 400, cuatrocientas: 400, quinientos: 500, quinientas: 500, seiscientos: 600,
  seiscientas: 600, setecientos: 700, setecientas: 700, ochocientos: 800, ochocientas: 800,
  novecientos: 900, novecientas: 900,
};

/** Las palabras que multiplican: "mil", "millones" y cómo se dicen en Colombia ("lucas", "palos"). */
const _MULTIPLOS = {
  mil: 1_000, luca: 1_000, lucas: 1_000, barra: 1_000, barras: 1_000,
  millon: 1_000_000, millones: 1_000_000, palo: 1_000_000, palos: 1_000_000,
};

/** "120.000", "1,5", "120k" o "45" como número; null si no es una cifra. */
function _cifra(n) {
  const k = /^(\d+(?:[.,]\d+)?)k$/.exec(n);
  if (k) return Number(k[1].replace(',', '.')) * 1000;
  if (/^\d{1,3}(?:[.,]\d{3})+$/.test(n)) return Number(n.replace(/[.,]/g, ''));
  if (/^\d+[.,]\d{1,2}$/.test(n)) return Number(n.replace(',', '.'));
  if (/^\d+$/.test(n)) return Number(n);
  return null;
}

const _esNumero = n => _cifra(n) !== null || n in _UNIDADES || n in _MULTIPLOS;

const _DECENAS = new Set(['treinta', 'cuarenta', 'cincuenta', 'sesenta', 'setenta', 'ochenta', 'noventa']);

/**
 * La "y" une dos partes de un mismo número solo en "treinta y cinco" o "un
 * millón y medio". "50 mil y 20 mil" son dos valores, no 70.000.
 */
function _sigueElNumero(antes, despues, multiplicado) {
  if (despues === 'medio') return multiplicado;
  return _DECENAS.has(antes) && _UNIDADES[despues] >= 1 && _UNIDADES[despues] <= 9;
}

/**
 * Los números dichos en la frase, con dónde empiezan y terminan. "ciento
 * veinte mil", "120 mil", "2 millones 300 mil", "un millón y medio" y
 * "20 lucas" son un solo número cada uno.
 * @returns {{ valor: number, inicio: number, fin: number, multiplicado: boolean }[]}
 */
function _numeros(palabras) {
  const hallados = [];
  let i = 0;
  while (i < palabras.length) {
    if (!_esNumero(palabras[i].n) || palabras[i].n in _MULTIPLOS && palabras[i].n !== 'mil') { i++; continue; }
    const inicio = i;
    let total = 0;
    let actual = 0;
    let ultimo = 1;
    let multiplicado = false;
    let fin = i;
    while (i < palabras.length) {
      const n = palabras[i].n;
      const cifra = _cifra(n);
      if (cifra !== null) {
        actual += cifra;
      } else if (n in _UNIDADES) {
        actual += _UNIDADES[n];
      } else if (n in _MULTIPLOS) {
        const m = _MULTIPLOS[n];
        if (m >= 1_000_000) {
          total += (actual || 1) * m;
          actual = 0;
        } else {
          actual = (actual || 1) * m;
        }
        ultimo = m;
        multiplicado = true;
      } else if (n === 'y' && _sigueElNumero(palabras[i - 1]?.n, palabras[i + 1]?.n, multiplicado)) {
        i++;
        continue;
      } else if (n === 'medio' && multiplicado) {
        actual += ultimo / 2;
      } else {
        break;
      }
      fin = i;
      i++;
    }
    // "2 millones 100" son $2.100.000: así se dice, sin el "mil".
    if (total > 0 && ultimo >= 1_000_000 && actual >= 10 && actual < 1_000) actual *= 1_000;
    hallados.push({ valor: Math.round(total + actual), inicio, fin, multiplicado });
    i = fin + 1;
  }
  return hallados;
}

/**
 * Los valores dichos en un trozo de texto, en orden ("cuota de 200 mil" da
 * [200000]). Para quien encasilla lo dicho (apartado.js): la cuota de una
 * deuda o el día de un pago salen de un trozo de la frase.
 * @param {string} texto
 * @returns {number[]}
 */
export function valoresDichos(texto) {
  return _numeros(_palabras(texto)).map(c => c.valor);
}

/**
 * El valor que se dice en un trozo ("taxi 16.800" da 16800), o null.
 * @param {string} texto
 * @returns {number|null}
 */
export function montoDicho(texto) {
  return _monto(_palabras(texto))?.valor ?? null;
}

/**
 * Lo dicho sin sus números ni lo que los rodea ("pesos", "$", "total"): de
 * ahí sale el nombre (entender.js).
 * @param {string} texto
 * @returns {string}
 */
export function sinValores(texto) {
  const palabras = _palabras(texto);
  const fuera = new Set();
  for (const c of _numeros(palabras)) for (let i = c.inicio; i <= c.fin; i++) fuera.add(i);
  return palabras.filter((p, i) => !fuera.has(i) && !['$', 'pesos', 'cop', 'total'].includes(p.n)).map(p => p.orig).join(' ');
}

// ── EL MONTO ────────────────────────────────────────────────────

/** Lo que dice que el número que sigue es lo que se pagó. */
const _ANTES_DEL_MONTO = new Set(['gaste', 'gastamos', 'gastaste', 'pague', 'pagamos', 'pagaste', 'costo', 'costaron', 'valio', 'valieron', 'cobraron', 'salio', 'salieron', 'total', 'por', 'de', 'fueron', 'era', 'eran']);

/** Lo que dice que el dinero entró. */
const _ENTRA = /\b(?:me pagaron|me pago|me llego|me llegaron|recibi|me consignaron|me transfirieron|me giraron|me abonaron|me devolvieron|cobre|vendi|me gane|gane)\b/;

/** Lo que dice que el dinero salió: si aparece, manda sobre `_ENTRA`. */
const _SALE = /\b(?:gaste|gastamos|pague|pagamos|compre|compramos|me cobraron|me costo|invite|tanquee|abone)\b/;

/**
 * El valor de lo que se cuenta. Un número es un monto si lleva "pesos", "$",
 * "mil" o "millones", o si pasa de 100. Entre varios, gana el que sigue a
 * "total"; si no, el que sigue a "gasté" o "pagué"; si no, el mayor. Los
 * demás quedan como alternativas.
 * @returns {{ valor: number, confianza: 'alta'|'media', alternativas: number[], fin: number }|null}
 */
function _monto(palabras) {
  const candidatos = _numeros(palabras).filter(c => {
    const antes = palabras[c.inicio - 1]?.n;
    const despues = palabras[c.fin + 1]?.n;
    const conSigno = antes === '$' || despues === 'pesos' || despues === 'cop';
    // "el 15 de diciembre de 2026" y "a las 3" no son montos.
    const previa = palabras[c.inicio - 2]?.n;
    const esAnio = c.valor >= 1990 && c.valor <= 2100 && !c.multiplicado && !conSigno
      && (_MESES.includes(antes) || (['de', 'del'].includes(antes) && _MESES.includes(previa)));
    return !esAnio && (conSigno || c.multiplicado || c.valor >= 100);
  });
  if (!candidatos.length) return null;
  const tras = (set) => candidatos.filter(c => {
    const previas = [palabras[c.inicio - 1]?.n, palabras[c.inicio - 2]?.n, palabras[c.inicio - 3]?.n];
    return previas.some(p => set.has(p));
  });
  const elegido = tras(new Set(['total'])).at(-1)
    ?? (candidatos.length === 1 ? candidatos[0] : null)
    ?? tras(_ANTES_DEL_MONTO).at(-1)
    ?? candidatos.reduce((a, b) => (b.valor > a.valor ? b : a));
  const alternativas = [...new Set(candidatos.filter(c => c !== elegido && c.valor !== elegido.valor).map(c => c.valor))];
  return { valor: elegido.valor, confianza: alternativas.length ? 'media' : 'alta', alternativas, fin: elegido.fin };
}

// ── LA FECHA ────────────────────────────────────────────────────

const _DIAS_SEMANA = ['domingo', 'lunes', 'martes', 'miercoles', 'jueves', 'viernes', 'sabado'];
const _MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];

function _iso(d) {
  return d.toISOString().slice(0, 10);
}

function _sumarDias(hoyISO, dias) {
  const d = new Date(`${hoyISO}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + dias);
  return _iso(d);
}

/** Un día del mes que exista; null si no ("31 de febrero"). */
function _diaDelMes(anio, mes, dia) {
  const d = new Date(Date.UTC(anio, mes - 1, dia, 12));
  return d.getUTCMonth() === mes - 1 && d.getUTCDate() === dia ? _iso(d) : null;
}

/** El número de una palabra suelta ("15", "quince"), o null. */
function _numeroSuelto(n) {
  return _cifra(n) ?? _UNIDADES[n] ?? null;
}

/**
 * La fecha que se dice: "hoy", "ayer", "anoche", "antier", "hace 3 días",
 * "el lunes", "el 15 de diciembre" o "el 15". Nunca una del futuro: "el
 * lunes" es el último que pasó y "el 20 de diciembre", dicho el 19, es del
 * año anterior.
 * @param {string} frase Normalizada.
 * @param {string} hoyISO
 * @returns {{ valor: string, texto: string }|null}
 */
function _fecha(frase, hoyISO) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(hoyISO)) return null;
  const hoyD = new Date(`${hoyISO}T12:00:00Z`);
  let m = /\b(?:antier|anteayer|antes de ayer|antenoche)\b/.exec(frase);
  if (m) return { valor: _sumarDias(hoyISO, -2), texto: m[0] };
  m = /\b(?:ayer|anoche)\b/.exec(frase);
  if (m) return { valor: _sumarDias(hoyISO, -1), texto: m[0] };
  m = /\bhace (\S+) (dias?|semanas?)\b/.exec(frase);
  if (m) {
    const n = _numeroSuelto(m[1]);
    if (n !== null && n > 0 && n < 400) return { valor: _sumarDias(hoyISO, -n * (m[2].startsWith('semana') ? 7 : 1)), texto: m[0] };
  }
  m = /\bla semana pasada\b/.exec(frase);
  if (m) return { valor: _sumarDias(hoyISO, -7), texto: m[0] };
  m = new RegExp(`\\b(\\S+) de (${_MESES.join('|')})(?: (?:de|del) (\\d{4}))?\\b`).exec(frase);
  if (m) {
    const dia = _numeroSuelto(m[1]);
    const mes = _MESES.indexOf(m[2]) + 1;
    if (dia !== null && Number.isInteger(dia)) {
      let anio = m[3] ? Number(m[3]) : hoyD.getUTCFullYear();
      let valor = _diaDelMes(anio, mes, dia);
      if (valor && !m[3] && valor > hoyISO) valor = _diaDelMes(--anio, mes, dia);
      if (valor) return { valor, texto: m[0] };
    }
  }
  m = new RegExp(`\\b(?:el|este|el pasado) (${_DIAS_SEMANA.join('|')})\\b`).exec(frase);
  if (m) {
    const atras = ((hoyD.getUTCDay() - _DIAS_SEMANA.indexOf(m[1])) + 7) % 7 || 7;
    return { valor: _sumarDias(hoyISO, -atras), texto: m[0] };
  }
  m = /\bel (?:dia )?(\d{1,2})\b(?! (?:mil|lucas|pesos|millones))/.exec(frase);
  if (m) {
    const dia = Number(m[1]);
    let anio = hoyD.getUTCFullYear();
    let mes = hoyD.getUTCMonth() + 1;
    let valor = _diaDelMes(anio, mes, dia);
    if (valor && valor > hoyISO) {
      if (--mes === 0) { mes = 12; anio--; }
      valor = _diaDelMes(anio, mes, dia);
    }
    if (valor) return { valor, texto: m[0] };
  }
  m = /\b(?:hoy|esta manana|esta tarde|esta noche|ahorita|ahora)\b/.exec(frase);
  if (m) return { valor: hoyISO, texto: m[0] };
  return null;
}

// ── EL LUGAR Y LA CATEGORÍA ─────────────────────────────────────

/**
 * Lo que se dice y la categoría que le toca, con el nombre que lleva la nota
 * cuando no se dice un lugar ("compré gasolina" deja "Gasolina"). Gana la
 * palabra que aparece primero en la frase.
 */
const _CATEGORIA_POR_PALABRA = [
  [/\b(?:supermercados?|mercado|mercar|mercamos|merque|viveres|plaza de mercado|tienda de barrio|la tienda|minimercado|fruver|carniceria|panaderia|verduras|frutas)\b/, 'Mercado', 'Mercado'],
  [/\b(?:restaurantes?|almuerzos?|almorzar|almorzamos|almorce|cena|cenar|cenamos|cene|comida rapida|corrientazo|hamburguesas?|pizzas?|pollo|asadero|sushi|domicilio|desayuno|desayunar|desayunamos)\b/, 'Restaurantes', 'Comida'],
  [/\b(?:cafe|tinto|cafeteria|capuchino)\b/, 'Café', 'Café'],
  [/\b(?:helados?|dulces?|mecato|paquetes?|galletas?|chocolatinas?|empanadas?|antojos?|onces|postres?|gaseosas?|cigarrillos?|cigarros?|vape|vapeador|pola|polas)\b/, 'Antojos', 'Antojo'],
  [/\b(?:taxis?|uber|didi|indrive|cabify|picap|bus|buses|buseta|metro|metrocable|transmilenio|pasajes?|mototaxi|colectivo)\b/, 'Bus, taxi y apps', 'Transporte'],
  [/\b(?:cascos?|impermeable de (?:la )?moto|(?:la|mi|una|de|para) moto)\b/, 'Moto', 'Moto'],
  [/\b(?:peajes?|(?:el|mi|un|del|de|para) carro)\b/, 'Carro', 'Carro'],
  [/\b(?:gasolina|tanquear|tanquee|parqueadero|taller|soat|tecnomecanica|llantas?)\b/, CARRO_O_MOTO, 'Carro o moto'],
  [/\b(?:drogueria|farmacia|medicamentos?|medicinas?|remedios?|pastillas|medico|cita medica|consulta|odontologo|dentista|examenes|laboratorio|eps|optica|gafas|terapias?|fisioterapia|psicolog[oa])\b/, 'Salud', 'Salud'],
  [/\b(?:colegio|universidad|matricula|pension del colegio|curso|clases?|libros?|cuadernos|utiles|uniformes?|salida pedagogica|excursion del colegio)\b/, 'Educación', 'Educación'],
  [/\b(?:cine|pelicula|concierto|teatro|fiesta|rumba|discoteca|bar|cervezas?|tragos|entradas?|boletas?|partido|paseo|juegos?|netflix|spotify)\b/, 'Entretenimiento', 'Salida'],
  [/\b(?:ropa|zapatos|tenis|camisas?|camisetas?|pantalon(?:es)?|jean|vestido|chaqueta|medias|blusas?)\b/, 'Ropa', 'Ropa'],
  [/\b(?:ferreteria|muebles?|electrodomesticos?|ollas|sabanas|cortinas|bombillos?|productos de aseo|detergente|jabon de loza|implementos de aseo|arreglo de la casa|pipeta|cilindro de gas|lavanderia)\b/, 'Hogar', 'Hogar'],
  [/\b(?:perros?|gatos?|mascotas?|veterinari[oa]|concentrado|cuido|purina)\b/, 'Mascotas', 'Mascota'],
  [/\b(?:peluqueria|barberia|corte de pelo|cortarme el pelo|unas|manicure|pedicure|maquillaje|spa|cremas?|shampoo|perfume)\b/, 'Cuidado personal', 'Cuidado personal'],
  // CAT.5 (ADR 259 D6): lo de la familia y lo del celular, que caían en Otros.
  [/\b(?:panales|panitos|leche de formula|teteros?|mesada|regalos?|le mande a mi \S+|ayuda a mi \S+)\b/, 'Familia', 'Familia'],
  [/\b(?:recargas?|recargue|paquete de datos|minutos|celular nuevo|cargador|audifonos|forro|vidrio templado|pantalla del celular|computador|portatil|tablet|impresora|tinta|app store|play store)\b/, 'Tecnología', 'Tecnología'],
];

/** "Gasolina de la moto": de cuál fue, si la frase nombra una sola (ADR 319 D3). */
function _cualVehiculo(frase) {
  const dichos = VEHICULOS.filter(v => new RegExp(`\\b${v.toLowerCase()}\\b`).test(frase));
  return dichos.length === 1 ? dichos[0] : CARRO_O_MOTO;
}

/** Lo que no es el nombre del lugar: dónde termina "en el supermercado ...". */
const _FIN_DEL_LUGAR = new Set([
  'y', 'con', 'por', 'a', 'al', 'de', 'del', 'para', 'que', 'pero', 'porque', 'como', 'donde', 'cuando',
  'gaste', 'pague', 'compre', 'hoy', 'ayer', 'anoche', 'antier', 'el', 'la', 'los', 'las', 'un', 'una',
  'me', 'mi', 'mis', 'total', 'pesos', '$', 'fue', 'fueron', 'esta', 'este', 'hace', 'eso',
]);

/** Lo que tampoco es un lugar, aunque vaya tras "en": "en total", "en efectivo". */
const _NO_ES_LUGAR = /^(?:total|efectivo|tarjeta|nequi|daviplata|transferencia|la manana|la tarde|la noche|la casa|casa|mi casa|cuotas?|\d.*)$/;

/** "Éxito" o "supermercado" tras "en (el|la)": las palabras dichas, hasta 3. */
function _lugar(palabras) {
  for (let i = 0; i < palabras.length - 1; i++) {
    if (palabras[i].n !== 'en') continue;
    let j = i + 1;
    if (['el', 'la', 'los', 'las', 'un', 'una'].includes(palabras[j]?.n)) j++;
    const tomadas = [];
    while (j < palabras.length && tomadas.length < 3 && !_FIN_DEL_LUGAR.has(palabras[j].n) && !_esNumero(palabras[j].n)) {
      tomadas.push(palabras[j]);
      j++;
    }
    if (!tomadas.length) continue;
    const n = tomadas.map(p => p.n).join(' ');
    if (_NO_ES_LUGAR.test(n)) continue;
    return { orig: tomadas.map(p => p.orig).join(' '), n };
  }
  return null;
}

/** Con quién: "con mi mamá", "con mis hijos". Va al final de la nota. */
function _compania(palabras) {
  for (let i = 0; i < palabras.length - 2; i++) {
    if (palabras[i].n !== 'con' || !['mi', 'mis', 'el', 'la', 'los', 'las'].includes(palabras[i + 1].n)) continue;
    const quien = palabras[i + 2];
    if (_FIN_DEL_LUGAR.has(quien.n) || _esNumero(quien.n) || /^(?:tarjeta|efectivo|plata|dinero|nequi|daviplata)$/.test(quien.n) || _RED.test(quien.n)) continue;
    return `con ${palabras[i + 1].orig.toLowerCase()} ${quien.orig.toLowerCase()}`;
  }
  return null;
}

/** Primera letra en mayúscula; lo demás como se dijo. */
function _mayuscula(texto) {
  const t = String(texto ?? '').trim();
  return t ? t[0].toUpperCase() + t.slice(1) : '';
}

/**
 * La categoría por lo que se dijo: primero lo que la persona ya le puso a un
 * gasto con ese lugar (`categoriaDelLugar`), después la palabra que aparece
 * primero en la frase.
 */
function _categoria(frase, lugar, categoriaDelLugar) {
  const previa = lugar ? categoriaDelLugar?.(lugar) : null;
  if (previa) return { categoria: previa, nombre: null };
  let mejor = null;
  for (const [rx, categoria, nombre] of _CATEGORIA_POR_PALABRA) {
    const m = rx.exec(frase);
    if (m && (!mejor || m.index < mejor.index)) mejor = { index: m.index, categoria, nombre };
  }
  if (mejor?.categoria === CARRO_O_MOTO) return { categoria: _cualVehiculo(frase), nombre: mejor.nombre };
  return mejor ? { categoria: mejor.categoria, nombre: mejor.nombre } : { categoria: null, nombre: null };
}

const _campo = (valor, confianza, linea) => ({ valor, confianza, linea });

function _vacio(tipo) {
  return {
    tipo, total: null, subtotal: null, impuestos: [], propina: null, productos: [],
    fecha: null, hora: null, vencimiento: null, establecimiento: null, marcaId: null,
    nit: null, numero: null, referencia: null, medioPago: null,
    destinatario: null, cuentaOrigen: null, cuentaDestino: null, banco: null, concepto: null,
    moneda: null, cufe: null, sentido: null, aviso: null, categoria: null, nota: '',
    cuotas: null, conTarjeta: false, pagaTarjeta: null, debeTarjeta: null,
  };
}

/**
 * Lo que dice un gasto contado con palabras.
 *
 * @param {{ texto: string, hoy?: string, categoriaDelLugar?: (lugar: string) => string|null }} d
 *   `hoy` (`YYYY-MM-DD`) para "ayer" o "el lunes". `categoriaDelLugar` da la
 *   categoría que la persona ya le puso a ese lugar (o la de un comercio
 *   conocido); sin ella, solo cuentan las palabras.
 * @returns {ReturnType<typeof _vacio>} Una `Interpretacion` (logic.js) más
 *   `sentido`, `categoria` y `nota`.
 */
export function interpretarDictado({ texto, hoy = '', categoriaDelLugar = null }) {
  const palabras = _palabras(texto);
  if (!palabras.length) return _vacio('desconocido');
  const frase = palabras.map(p => p.n).join(' ');
  const interp = _vacio('recibo');

  const monto = _monto(palabras);
  if (monto) interp.total = { ..._campo(monto.valor, monto.confianza, ''), alternativas: monto.alternativas };
  else interp.tipo = 'desconocido';

  interp.sentido = _SALE.test(frase) || !_ENTRA.test(frase) ? 'sale' : 'entra';
  interp.moneda = /\b(?:dolares|usd|euros)\b/.test(frase) ? (/\beuros\b/.test(frase) ? 'EUR' : 'USD') : null;

  const fecha = _fecha(frase, hoy);
  if (fecha) interp.fecha = _campo(fecha.valor, 'alta', fecha.texto);

  const lugar = _lugar(palabras);
  const marca = lugar ? resolverMarca(lugar.orig) : null;
  const nombreLugar = marca?.nombre ?? (lugar ? _mayuscula(lugar.orig) : '');
  if (nombreLugar) interp.establecimiento = _campo(nombreLugar, 'media', lugar.orig);
  if (marca?.nombre) interp.marcaId = marca.id;

  if (interp.sentido === 'entra') {
    if (/\b(?:sueldo|salario|nomina|quincena)\b/.test(frase)) interp.concepto = _campo('Sueldo', 'alta', '');
    else if (nombreLugar) interp.concepto = _campo(nombreLugar, 'media', '');
    interp.establecimiento = null;
    interp.nota = (interp.concepto?.valor ?? '').slice(0, 60);
    return interp;
  }

  // ADR 244: "a 12 cuotas con la Visa".
  interp.cuotas = _cuotas(palabras, frase);
  // Pagar la tarjeta no es comprar con ella (BUG-042).
  interp.pagaTarjeta = pagoDeTarjeta(texto);
  interp.debeTarjeta = interp.pagaTarjeta ? null : deudaDeTarjeta(texto);
  interp.conTarjeta = !interp.pagaTarjeta && !interp.debeTarjeta && (_RED.test(frase) || _CON_TARJETA.test(frase));
  const { categoria, nombre } = _categoria(frase, nombreLugar, categoriaDelLugar);
  interp.categoria = categoria;
  // ADR 248 D3: en qué fue y si fue necesidad o deseo, para la factura sin preguntas.
  Object.assign(interp, detalleDelDictado(frase, categoria));
  const compania = _compania(palabras);
  interp.nota = [nombreLugar || nombre || interp.pagaTarjeta?.nombre || '', compania ?? ''].filter(Boolean).join(' ').slice(0, 60).trim();
  interp.nota = _mayuscula(interp.nota);
  return interp;
}

/**
 * Lo que el formulario de gasto recibe de lo dicho: el monto, la fecha (no
 * una futura), la nota y la categoría. Lo dicho en otra moneda no se anota
 * (Finko lleva todo en pesos).
 *
 * @param {ReturnType<typeof interpretarDictado>|null} interp
 * @param {string} [hoy] ISO.
 * @returns {{ monto: number, fecha: string|null, nota: string, categoria: string, subcategoriaId: string|null, caracter: 'necesidad'|'gusto', revisarMonto: boolean, cambio: null }|null}
 */
export function propuestaDelDictado(interp, hoy = '') {
  if (!interp?.total || interp.sentido === 'entra') return null;
  if (interp.moneda && interp.moneda !== 'COP') return null;
  const f = interp.fecha?.valor ?? null;
  return {
    monto: interp.total.valor,
    fecha: f && (!hoy || f <= hoy) ? f : null,
    nota: interp.nota ?? '',
    // ADR 248 D3: sin categoría dicha, Otros; la factura la deja cambiar.
    categoria: interp.categoria ?? 'Otros',
    subcategoriaId: interp.subcategoriaId ?? null,
    caracter: interp.caracter ?? detalleDelDictado('', interp.categoria ?? 'Otros').caracter,
    revisarMonto: interp.total.confianza !== 'alta',
    cambio: null,
    cuotas: interp.cuotas ?? null,
  };
}

// ── EN QUÉ FUE Y NECESIDAD O DESEO (ADR 248 D3) ────────────────

const _DEL_VEHICULO = Object.freeze([
  [/\b(?:gasolina|tanquear|tanquee|acpm)\b/, 'transp-gasolina'],
  [/\b(?:parqueaderos?)\b/, 'transp-parqueadero'],
  [/\b(?:lavada|lavado|lavadero)\b/, 'carro-lavado'],
  [/\b(?:taller|aceite|llantas?|repuestos?|mecanico)\b/, 'carro-taller'],
  [/\b(?:soat|tecnomecanica|revision tecnico)\b/, 'carro-soat'],
]);

/** "¿Qué fue?" por lo dicho, dentro de cada categoría: el primero que aparezca. */
const _SUB_POR_PALABRA = Object.freeze({
  'Antojos': [
    [/\b(?:dulces?|chocolat\w*|chicles?|bombones?)\b/, 'mecato-dulces'],
    [/\b(?:paquetes?|papas|galletas?|snacks?|mani)\b/, 'mecato-paquetes'],
    [/\b(?:helados?|paletas?)\b/, 'mecato-helado'],
    [/\b(?:gaseosas?|jugos?|refrescos?)\b/, 'mecato-bebidas'],
    [/\b(?:empanadas?|pan|panaderia|bunuelos?|pandebonos?|arepas?|fritos?)\b/, 'mecato-panaderia'],
    [/\b(?:cigarrillos?|cigarros?|vape|vapeador)\b/, 'mecato-cigarrillo'],
  ],
  'Café': [
    [/\b(?:tintos?)\b/, 'cafe-tinto'],
    [/\b(?:frappe\w*|granizados?|malteadas?|bebidas? frias?)\b/, 'cafe-frias'],
    [/\b(?:cafe|cafeteria|capuchinos?|latte)\b/, 'cafe-cafeteria'],
  ],
  'Restaurantes': [
    [/\b(?:domicilios?|rappi|ifood)\b/, 'rest-domicilio'],
    [/\b(?:almuerzos?|almorzar|almorce|almorzamos|corrientazo)\b/, 'rest-almuerzo'],
    [/\b(?:comida rapida|hamburguesas?|pizzas?|perros? calientes?|salchipapas?)\b/, 'rest-rapida'],
    [/\b(?:restaurantes?|cena|cenar|cenamos|cene|desayuno|desayunar|desayunamos|sushi|asadero)\b/, 'rest-salida'],
  ],
  'Mercado': [
    [/\b(?:carne|pollo|carniceria|pescado)\b/, 'mercado-carne'],
    [/\b(?:frutas|verduras|fruver|plaza de mercado|plaza)\b/, 'mercado-plaza'],
    [/\b(?:tienda|tienda de barrio|minimercado)\b/, 'mercado-tienda'],
    [/\b(?:supermercados?|exito|carulla|olimpica|jumbo|d1|ara|mercado)\b/, 'mercado-super'],
  ],
  'Bus, taxi y apps': [
    [/\b(?:taxis?)\b/, 'transp-taxi'],
    [/\b(?:uber|didi|indrive|cabify|picap)\b/, 'transp-app'],
    [/\b(?:bus|buses|buseta|metro|metrocable|transmilenio|pasajes?|colectivo|mio|sitp)\b/, 'transp-bus'],
  ],
  'Moto': [[/\b(?:cascos?|impermeables?|guantes)\b/, 'moto-equipo'], ..._DEL_VEHICULO],
  'Carro': [[/\b(?:peajes?)\b/, 'transp-peajes'], ..._DEL_VEHICULO],
  [CARRO_O_MOTO]: _DEL_VEHICULO,
  'Salud': [
    [/\b(?:odontolog\w*|dentista)\b/, 'salud-odontologia'],
    [/\b(?:optica|gafas|lentes)\b/, 'salud-optica'],
    [/\b(?:examenes|examen|laboratorio)\b/, 'salud-examenes'],
    [/\b(?:terapias?|fisioterapia|psicolog[oa])\b/, 'salud-terapias'],
    [/\b(?:cita|consulta|medico|copago|eps)\b/, 'salud-cita'],
    [/\b(?:drogueria|farmacia|medicamentos?|medicinas?|remedios?|pastillas)\b/, 'salud-medicamentos'],
  ],
  'Educación': [
    [/\b(?:matricula|pension del colegio|semestre)\b/, 'edu-matricula'],
    [/\b(?:libros?)\b/, 'edu-libros'],
    [/\b(?:curso|clases?|taller)\b/, 'edu-curso'],
    [/\b(?:utiles|cuadernos?|fotocopias?|colores|lapices)\b/, 'edu-utiles'],
    [/\b(?:uniformes?)\b/, 'edu-uniformes'],
    [/\b(?:salida pedagogica|excursion|actividad del colegio|izada)\b/, 'edu-actividades'],
  ],
  'Hogar': [
    [/\b(?:muebles?|electrodomesticos?|nevera|lavadora|televisor|estufa)\b/, 'hogar-muebles'],
    [/\b(?:decoracion|cortinas|cuadros?|cojines)\b/, 'hogar-decoracion'],
    [/\b(?:ferreteria|arreglos?|bombillos?|herramientas?)\b/, 'hogar-herramientas'],
    [/\b(?:aseo|detergente|jabon de loza|limpieza|productos de aseo)\b/, 'hogar-aseo'],
    [/\b(?:pipeta|cilindro de gas|gas)\b/, 'hogar-gas'],
    [/\b(?:lavanderia)\b/, 'hogar-lavanderia'],
  ],
  'Mascotas': [
    [/\b(?:veterinari[oa])\b/, 'masc-veterinario'],
    [/\b(?:bano|peluqueria)\b/, 'masc-bano'],
    [/\b(?:juguetes?|collar|cama)\b/, 'masc-juguetes'],
    [/\b(?:concentrado|cuido|purina|comida)\b/, 'masc-comida'],
  ],
  'Cuidado personal': [
    [/\b(?:unas|manicure|pedicure|spa)\b/, 'cuidado-unas'],
    [/\b(?:peluqueria|barberia|corte de pelo|cortarme el pelo)\b/, 'cuidado-peluqueria'],
    [/\b(?:maquillaje|perfume|belleza)\b/, 'cuidado-maquillaje'],
    [/\b(?:shampoo|jabon|cremas?|desodorante|crema dental)\b/, 'cuidado-aseo'],
  ],
  'Ropa': [
    [/\b(?:zapatos|tenis|calzado|sandalias|botas)\b/, 'ropa-calzado'],
    [/\b(?:accesorios|gorras?|reloj|bolsos?|correa)\b/, 'ropa-accesorios'],
    [/\b(?:ropa|camisas?|camisetas?|pantalon(?:es)?|jean|vestido|chaqueta|medias|blusas?)\b/, 'ropa-ropa'],
  ],
  'Entretenimiento': [
    [/\b(?:cine|pelicula)\b/, 'entret-cine'],
    [/\b(?:concierto|teatro|partido|boletas?|entradas?)\b/, 'entret-eventos'],
    [/\b(?:videojuegos?|juegos?|diamantes|robux)\b/, 'entret-videojuegos'],
    [/\b(?:rumba|discoteca|bar|cervezas?|tragos|licor)\b/, 'entret-rumba'],
    [/\b(?:chance|loteria|apuestas?)\b/, 'entret-apuestas'],
    [/\b(?:paseo|viaje)\b/, 'entret-paseos'],
  ],
  // CAT.5 (ADR 259 D6).
  'Familia': [
    [/\b(?:panales|panitos|leche de formula|teteros?|bebe)\b/, 'familia-bebe'],
    [/\b(?:mesada)\b/, 'familia-mesada'],
    [/\b(?:regalos?)\b/, 'familia-regalos'],
    [/\b(?:le mande a mi \S+|ayuda a mi \S+|ayuda)\b/, 'familia-ayuda'],
  ],
  'Tecnología': [
    [/\b(?:recargas?|recargue|paquete de datos|minutos)\b/, 'tec-recargas'],
    [/\b(?:arreglo|arreglar|pantalla del celular|reparacion)\b/, 'tec-arreglos'],
    [/\b(?:cargador|audifonos|forro|vidrio templado|accesorios?)\b/, 'tec-accesorios'],
    [/\b(?:celular nuevo|computador|portatil|tablet|impresora)\b/, 'tec-equipos'],
    [/\b(?:app store|play store|apps?|aplicacion)\b/, 'tec-apps'],
  ],
});

/** Lo que dice que fue una necesidad o un deseo, dicho por la persona. */
const _DICHO_NECESIDAD = /\b(?:necesitaba|necesito|necesitabamos|me toco|toco|tocaba|para el trabajo|del trabajo|urgencia|urgente|obligatorio|para la casa|para los ninos|para el colegio)\b/;
const _DICHO_DESEO = /\b(?:gusto|gustico|antojo|antoje|antojaron|capricho|darme|me di|celebrar|celebramos|por placer|me provoco|de salida|salimos)\b/;

/** Sin decirlo, lo que suele ser un deseo; el resto, necesidad. Se cambia en la factura con un toque. */
const _DESEO_SI_NO_SE_DICE = new Set(['rest-salida', 'rest-domicilio', 'cafe-cafeteria', 'cuidado-maquillaje', 'masc-juguetes', 'familia-regalos', 'Restaurantes', 'Café']);

/**
 * En qué fue (la subcategoría) y si fue una necesidad o un deseo, por lo
 * dicho (ADR 248 D3). El carácter sale, en orden, de la subcategoría o la
 * categoría (ADR 147 D3); si "depende", de lo que la persona dijo
 * ("necesitaba", "me di un gusto") y, si no dijo nada, de lo que ese gasto
 * suele ser. Así la factura abre completa; un toque lo cambia.
 *
 * @param {string} frase Lo dicho, en minúsculas y sin tildes.
 * @param {string|null} categoria
 * @returns {{ subcategoriaId: string|null, caracter: 'necesidad'|'gusto' }}
 */
export function detalleDelDictado(frase, categoria) {
  let subcategoriaId = null;
  let donde = Infinity;
  for (const [rx, id] of _SUB_POR_PALABRA[categoria] ?? []) {
    const m = rx.exec(frase);
    if (m && m.index < donde) { donde = m.index; subcategoriaId = id; }
  }
  const sub = SUBCATEGORIAS_GASTO.find(x => x.id === subcategoriaId);
  const deCatalogo = sub?.caracter ?? CARACTER_CATEGORIA_GASTO[categoria] ?? 'depende';
  if (deCatalogo !== 'depende') return { subcategoriaId, caracter: deCatalogo };
  if (_DICHO_DESEO.test(frase)) return { subcategoriaId, caracter: 'gusto' };
  if (_DICHO_NECESIDAD.test(frase)) return { subcategoriaId, caracter: 'necesidad' };
  const deseo = _DESEO_SI_NO_SE_DICE.has(subcategoriaId) || (!subcategoriaId && _DESEO_SI_NO_SE_DICE.has(categoria));
  return { subcategoriaId, caracter: deseo ? 'gusto' : 'necesidad' };
}

// ── CUOTAS Y TARJETA (ADR 244) ──────────────────────────────────

/** Las redes de las tarjetas: decirlas es decir que se pagó con una. */
const _RED = /\b(?:visa|master ?card|master|amex|american express|diners)\b/;

/** Lo que dice que se pagó con la tarjeta de crédito, sin nombrarla. */
const _CON_TARJETA = /\b(?:tarjeta de credito|con (?:la |mi )?tarjeta(?! (?:de )?debito)|con (?:la |mi )?credito|con la de)\b/;

/** Con qué se pagó ("con Nequi", "con la tarjeta de Bancolombia", "desde mi cuenta de ahorros"), que no es lo que se pagó. */
const _CON_QUE = /\b(?:con|desde) (?:(?:la|el|mi) )?(?:(?:tarjeta|cuenta|app|visa|master ?card)(?: de (?:credito|ahorros)|(?: de)? debito)? )?(?:de )?\S+/g;

/** Lo dicho sin con qué se pagó. `frase` va normalizada. */
export const sinConQue = frase => frase.replace(_CON_QUE, ' ').replace(/\s+/g, ' ').trim();

/** "Pagué la tarjeta", "le aboné a mi Visa", "pagué el mínimo de la tarjeta": ella es lo que se paga. */
const _PAGO_DE_TARJETA = new RegExp(
  '(?:^|\\b(pague|pagamos|pago|cancele|cancelamos|abone|abonamos|abono|cuota(?= de)|minimo(?= de)))'
  + '((?: ?\\b(?:a|de|la|el|mi|las|mis|ya|hoy|ayer|anoche|toda|cuota|pago|minimo|saldo|deuda|extracto|recibo|factura)\\b)*)'
  + ` ?\\b(?:(tarjetas?)|(${_RED.source.slice(5, -3)}))\\b(?: de credito)?(.*)$`,
);

/** Lo que puede seguir sin decir que es otra tarjeta: "la tarjeta de este mes", "la tarjeta ayer". */
const _NO_DICE_CUAL = /^(?:(?:de|del) (?:mes|este|esta|enero|febrero|marzo|abril|mayo|junio|julio|agosto|septiembre|octubre|noviembre|diciembre)|a|al|por|en|y|el|este|esta|hoy|ayer|antier|anteayer|anoche|ya|completa|toda)\b/;

/**
 * Si lo que se pagó es la tarjeta misma: un abono a lo que se debe, no una
 * compra con ella. "Pagué el almuerzo con la tarjeta" no lo es.
 * @param {string} texto Lo dicho.
 * @returns {{ sola: boolean, conVerbo: boolean, nombre: string }|null} `sola`: no
 *   se dijo cuál ni que fuera otra cosa ("la tarjeta de Navidad", "la
 *   tarjeta profesional"). `nombre`: cómo se llama si no hay a qué deuda abonar.
 */
export function pagoDeTarjeta(texto) {
  const frase = sinConQue(_palabras(sinValores(texto)).map(p => p.n).join(' '));
  const m = /\b(?:compre|compramos)\b/.test(frase) ? null : _PAGO_DE_TARJETA.exec(frase);
  if (!m) return null;
  const [, verbo, antes, tarjeta, red, despues] = m;
  const nombre = tarjeta ? 'Tarjeta de crédito' : _mayuscula(red);
  const sola = !despues.trim() || _NO_DICE_CUAL.test(despues.trim());
  // Sin "pagué", solo "Tarjeta de crédito, 250 mil"; "tarjeta de crédito, almuerzo" es una compra.
  if (!verbo) return sola && tarjeta ? { sola, conVerbo: false, nombre } : null;
  return sola || /\b(?:la|mi|las|mis)$/.test(antes) ? { sola, conVerbo: true, nombre } : null;
}

/** "Debo 2 millones de la tarjeta", "tengo una deuda en la Visa": lo que ya se debe de ella, no una compra. */
const _DEBE_LA_TARJETA = new RegExp(
  '\\b(?:debo|debemos|deuda)\\b(?: (?:a|de|del|la|el|mi|las|mis|en|con|por|ya|hoy|todavia|aun|como|unos|saldo|extracto|cupo|pagar|pesos))*'
  + ` (?:tarjetas?|(${_RED.source.slice(5, -3)}))\\b( de credito)?(.*)$`,
);

/** "Me aprobaron una tarjeta de 2 millones": el valor es lo que presta, no lo que se debe. */
const _TARJETA_NUEVA = /\b(?:me aprobaron (?:una|la) (?:nueva )?tarjeta|(?:me dieron|me entregaron|saque|pedi) una (?:nueva )?tarjeta(?= de credito))\b/;

/**
 * Si lo dicho es la deuda de la tarjeta misma o una tarjeta que apenas dan.
 * @param {string} texto Lo dicho.
 * @returns {{ nueva: boolean, sola: boolean, clara: boolean, nombre: string }|null}
 *   `sola`: no se dijo cuál. `clara`: es una de crédito aunque no se diga el
 *   banco ("la tarjeta de Navidad" no lo es). `nombre`: su red, si se dijo.
 */
export function deudaDeTarjeta(texto) {
  const frase = t => _palabras(t).map(p => p.n).join(' ');
  if (/\b(?:compre|compramos)\b/.test(frase(texto))) return null;
  if (_TARJETA_NUEVA.test(frase(texto))) return { nueva: true, sola: true, clara: true, nombre: '' };
  const m = _DEBE_LA_TARJETA.exec(frase(sinValores(texto)));
  if (!m) return null;
  const [, red, credito, despues] = m;
  const sola = !red && (!despues.trim() || _NO_DICE_CUAL.test(despues.trim()));
  return { nueva: false, sola, clara: Boolean(credito) || sola || (Boolean(red) && !/^ (?:de|americana|para)\b/.test(despues)), nombre: red ? _mayuscula(red) : '' };
}

/** Las palabras del nombre de una tarjeta que no la distinguen de otra. */
const _NO_DISTINGUE = new Set(['tarjeta', 'credito', 'banco', 'del', 'las', 'los', 'con', 'mia', 'clasica', 'gold', 'oro', 'platinum']);

/** Nu y Nubank son el mismo banco (BUG-058). `frase` va normalizada. */
export const comoNubank = frase => frase.replace(/\bnu(?: bank)?\b/g, 'nubank');

/** El banco que se nombra, por su id; null si no es un banco conocido. */
const _bancoDe = (texto) => { const marca = resolverMarca(texto ?? ''); return marca && !marca.nombre ? marca.id : null; };

/**
 * A cuántas cuotas: el número que va antes de "cuotas" ("a 12 cuotas", "a
 * doce cuotas", "a una cuota") o antes de "meses" si se dijo "diferido".
 * Solo cuenta si es una de las que se pueden elegir (`CUOTAS_COMPRA`).
 * @returns {number|null}
 */
function _cuotas(palabras, frase) {
  const diferido = /\bdiferi/.test(frase);
  for (const c of _numeros(palabras)) {
    const despues = palabras[c.fin + 1]?.n ?? '';
    const esCuota = despues === 'cuota' || despues === 'cuotas' || (diferido && /^mes(?:es)?$/.test(despues));
    if (esCuota && !c.multiplicado && CUOTAS_COMPRA.includes(c.valor)) return c.valor;
  }
  return null;
}

/**
 * Las tarjetas con las que se pudo pagar lo dicho (ADR 244): las que se
 * nombraron ("con la Visa", "la de Bancolombia") o, si se dijo tarjeta o
 * cuotas sin decir cuál, todas. Sin que se diga tarjeta ni cuotas no es
 * ninguna, aunque el lugar coincida con el nombre de una ("en el Éxito" no es
 * "con la tarjeta Éxito"). Si el mismo nombre es el de una cuenta, "con
 * Bancolombia" es la cuenta y "con la Bancolombia", la tarjeta (BUG-053). Lo
 * que se debe de ella no se pagó con ella. Con más de una, quien llama
 * pregunta: nunca se elige por descarte (ADR 244 D1).
 *
 * @param {ReturnType<typeof interpretarDictado>|null} interp
 * @param {string} texto Lo dicho.
 * @param {{ id: string, descripcion?: string, nota?: string }[]} tarjetas Las operables.
 * @param {boolean} [diceCuenta] Con qué se pagó también nombra una cuenta.
 * @returns {{ id: string, descripcion?: string }[]}
 */
export function tarjetasDelDictado(interp, texto, tarjetas, diceCuenta = false) {
  const lista = Array.isArray(tarjetas) ? tarjetas : [];
  if (!interp || interp.debeTarjeta || !lista.length) return [];
  const frase = ` ${comoNubank(_palabras(texto).map(p => p.n).join(' '))} `;
  if (/\b(?:tarjeta|con)(?: de)? debito\b/.test(frase)) return [];
  const conQue = diceCuenta ? '(?:con|la de) la ' : '(?:con|la de) (?:la |el |mi )?';
  const dichas = lista.map(t => comoNubank(_normal(`${t.descripcion ?? ''} ${t.nota ?? ''}`))
    .split(/[^a-z0-9]+/)
    .filter(p => p.length >= 3 && !_NO_DISTINGUE.has(p))
    .filter(p => frase.includes(` ${p} `) && (interp.conTarjeta || interp.cuotas || new RegExp(`\\b${conQue}${p}\\b`).test(frase))).length);
  // "La Visa Bancolombia" es la que lleva las dos palabras, no la otra Bancolombia.
  const masDichas = Math.max(...dichas);
  if (masDichas) return lista.filter((_, i) => dichas[i] === masDichas);
  // "con la de Davivienda" y la única tarjeta es de otro banco: no es esa.
  const banco = /\bla de ([a-z]{3,})\b/.exec(frase)?.[1];
  if (banco && !_NO_DISTINGUE.has(banco)) return [];
  // "Con la tarjeta Nu" es la de Nubank; si la única es de otro banco, ninguna.
  const suBanco = _bancoDe(/\btarjeta(?: de credito)?(?: de| del)? ((?!(?:en|a|al|y|por|para)\b)\S+(?: \S+){0,2})/.exec(frase)?.[1]);
  if (suBanco) {
    const suyas = lista.filter(t => _bancoDe(t.descripcion) === suBanco);
    if (suyas.length) return suyas;
    if (_bancoDe(lista[0].descripcion)) return [];
  }
  return interp.conTarjeta || interp.cuotas ? lista : [];
}
