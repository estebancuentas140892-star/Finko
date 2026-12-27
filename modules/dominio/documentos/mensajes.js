/**
 * documentos/mensajes.js - entiende el mensaje que avisa el banco (ADR 231).
 *
 * La persona comparte (Android) o pega (iPhone) el SMS, el correo o la
 * notificación del banco, y `interpretarMensaje()` lo lee con reglas: los
 * mensajes de los bancos son plantillas fijas (verbo, monto con `$`, comercio
 * o destinatario, fecha). Devuelve una `Interpretacion` con la misma forma que
 * `interpretarDocumento()` (logic.js), así la hoja del lector la muestra y la
 * registra igual que un recibo. Suma tres campos propios:
 * - `sentido`: `'sale'` (una compra, un pago, una transferencia), `'entra'`
 *   (te llegó dinero) o null si el mensaje no lo dice.
 * - `aviso`: `'rechazado'` cuando el mensaje dice que el pago no se hizo.
 * - `pagaTarjeta`: la tarjeta de crédito que se pagó, si el mensaje es de ese
 *   pago y no de una compra con ella (BUG-055). `null` si no lo es.
 *
 * Funciones puras, sin DOM ni estado. Lo que no se reconoce queda en null:
 * nunca se completa con un supuesto. El texto del mensaje no se guarda.
 */

import { limpiarTexto, normalizarRotulo, leerMonto, buscarFechas, buscarHoras } from '../../infra/lector-pesos.js';
import { resolverMarca } from '../../infra/marcas.js';
import { elVehiculo } from '../../infra/vehiculo.js';
import { empresaDicha } from './apartado.js';

/** Dinero que te llegó. Va antes que `_SALE`: "pago de nómina" y "transferencia recibida" entran. */
const _ENTRA = /\b(?:RECIBISTE|RECIBIO|HAS RECIBIDO|HA RECIBIDO|TE (?:ENVIARON|CONSIGNARON|TRANSFIRIERON|PAGARON|LLEGO|LLEGARON|ABONARON)|CONSIGNACION|CONSIGNARON|ABONO (?:A|EN) TU CUENTA|ABONAMOS|PAGO DE NOMINA|TRANSFERENCIA RECIBIDA|DEPOSITO RECIBIDO)\b/;

/** Dinero que salió. */
const _SALE = /\b(?:COMPRASTE|COMPRA|PAGASTE|PAGO|RETIRASTE|SACASTE|RETIRO|TRANSFERISTE|TRANSFERENCIA|ENVIASTE|ENVIO|DEBITO|DEBITAMOS|CARGO|AVANCE|RECARGASTE|RECARGA)\b/;

/** El pago no se hizo: no hay nada que anotar. */
const _RECHAZADO = /\b(?:RECHAZAD[AO]|DECLINAD[AO]|NO (?:FUE )?(?:EXITOS[AO]|APROBAD[AO]|PROCESAD[AO])|FALLID[AO]|FONDOS INSUFICIENTES|NO SE PUDO)\b/;

/** Un monto con su signo o rótulo. El grupo 1 es la cifra. */
const _RX_MONTO = /(?:\$|\bCOP\b|\bUSD\b|\bUS\$|\bEUR\b|€)\s?(\d{1,3}(?:[.,]\d{3})+(?:[.,]\d{1,2})?|\d+(?:[.,]\d{1,2})?)/gi;

/** Un monto sin signo, tras "por" o "valor": "Compra por 45.900". */
const _RX_MONTO_ROTULADO = /\b(?:POR|VALOR(?: DE)?)\s+(\d{1,3}(?:[.,]\d{3})+(?:[.,]\d{1,2})?)/gi;

/** Lo que no es el pago: el saldo que queda o el cupo. */
const _ANTES_SALDO = /(?:SALDO|DISPONIBLE|CUPO)[^$\d]{0,25}$/;

/**
 * Dónde termina un nombre de comercio o de persona: la palabra que sigue en
 * la frase ("con", "el", "por"), la puntuación, la hora, la fecha, la tarjeta
 * enmascarada ("*1234") o el cierre que los bancos ponen al final ("¿Dudas?
 * Llama", "Inquietudes al", "Info en"): `normalizarRotulo` quita los signos
 * de pregunta, así que el cierre se reconoce por sus palabras.
 */
const _FIN_NOMBRE = String.raw`(?=\s+(?:CON|EL|DESDE|POR|DE TU|DE SU|A LAS|TARJETA|T\.?\s?CRED|T\.?\s?DEB|CTA|CUENTA|REF|REFERENCIA|HORA|FECHA|SI|EN TU|EN SU|A TU|A SU|FUE|HA SIDO|APROBAD[AO]|EXITOS[AO]|DUDAS|INQUIETUDES|PREGUNTAS|INFO|INFORMACION|MAS INFO|LLAMA|LLAMANOS|COMUNICATE|CONSULTA|CONSULTAS|SERVILINEA|LINEA DE ATENCION|RECUERDA|GRACIAS|NO RECONOCES)\b|\s*[,;]|\.\s|\.?$|\s\d{1,2}[:/]|\s\*+\d|\s\d{2}[/.-]\d{2})`;

/**
 * Comercio tras "en": "Compraste $45.900 en EXITO COLOMBIA con...". Admite
 * "en el comercio X" y el asterisco de las pasarelas ("PAYU*NETFLIX").
 */
const _RX_EN = new RegExp(String.raw`\bEN\s+(?:(?:EL\s+)?(?:COMERCIO|ESTABLECIMIENTO)\s+)?(?!(?:TU|SU|LA CUENTA|EFECTIVO|CAJERO)\b)([A-Z0-9&'.*\- ]{2,40}?)${_FIN_NOMBRE}`);

/** Destinatario tras "a": "Transferiste $50.000 a JUAN PEREZ desde...". */
const _RX_A = new RegExp(String.raw`\bA\s+(?!(?:TU|SU|LAS?|LOS|EL|LA CUENTA|CUENTA|LLAVE)\b)([A-Z][A-Z0-9&'.\- ]{1,40}?)${_FIN_NOMBRE}`);

/** Quién te mandó dinero: "Recibiste $50.000 de JUAN PEREZ". */
const _RX_DE = new RegExp(String.raw`\bDE\s+(?!(?:TU|SU|LA CUENTA|CUENTA|NOMINA)\b)([A-Z][A-Z0-9&'.\- ]{1,40}?)${_FIN_NOMBRE}`);

/** La cuenta de destino enmascarada: "a la cuenta *5678". */
const _RX_CUENTA_DESTINO = /\bA LA CUENTA(?: DE AHORROS| CORRIENTE)?\s*(?:NO\.?\s*)?(\*+\d{3,4}|\d{3,4})\b/;

/** Medio de pago, con las claves de `MEDIOS_PAGO` (view.js). */
const _MEDIOS = [
  ['tarjeta-credito', /\b(?:T\.?\s?CRED|TC|TARJETA DE CREDITO|TARJETA CREDITO)\b/],
  ['tarjeta-debito', /\b(?:T\.?\s?DEB|TD|TARJETA DEBITO|TARJETA DE DEBITO)\b/],
  ['pse', /\bPSE\b/],
  ['bre-b', /\b(?:BRE-?B|LLAVE)\b/],
];

/**
 * Categoría de gasto por el comercio (las de `CATEGORIAS_GASTO_USUARIO`). Solo
 * nombres que no se prestan a duda; el resto, la persona lo elige.
 */
const _CATEGORIA_POR_COMERCIO = [
  [/\b(?:EXITO|CARULLA|OLIMPICA|JUMBO|D1|TIENDAS? ARA|ARA|MAKRO|ISIMO|SURTIMAX|SUPER INTER|COLSUBSIDIO MERCADO)\b/, 'Mercado'],
  [/\b(?:FARMATODO|CRUZ VERDE|LA REBAJA|DROGUERIA|DROGUERIAS|FARMACIA|PASTEUR|COPIDROGAS)\b/, 'Salud'],
  [/\b(?:TERPEL|PRIMAX|BIOMAX|ESSO|MOBIL|TEXACO|PETROBRAS|ZEUSS|EDS)\b/, 'Carro o moto'],
  [/\b(?:UBER|DIDI|CABIFY|INDRIVE|BEAT|PICAP|TRANSMILENIO|METRO DE MEDELLIN|CIVICA|MIO)\b/, 'Bus, taxi y apps'],
  [/\b(?:JUAN VALDEZ|STARBUCKS|TOSTAO|OMA|DOLCE CAFE)\b/, 'Café'],
  [/\b(?:EL CORRAL|MC ?DONALDS|FRISBY|KFC|CREPES|PRESTO|BURGER KING|SUBWAY|DOMINOS|PIZZA|RESTAURANTE|ASADERO)\b/, 'Restaurantes'],
  [/\b(?:CINE COLOMBIA|CINEMARK|PROCINAL|ROYAL FILMS|NETFLIX|SPOTIFY|DISNEY|STEAM)\b/, 'Entretenimiento'],
  [/\b(?:ZARA|KOAJ|ARTURO CALLE|STUDIO F|H ?& ?M|PAT PRIMO|GEF|TENNIS|VELEZ)\b/, 'Ropa'],
  [/\b(?:HOMECENTER|EASY|PANAMERICANA)\b/, 'Hogar'],
  [/\b(?:KTRONIX|MAC ?CENTER|ISHOP|SAMSUNG STORE)\b/, 'Tecnología'],
];

const _campo = (valor, confianza, linea) => ({ valor, confianza, linea });

/**
 * Las ciudades que el datáfono le pega al nombre del comercio ("AMAZON COM
 * BOGOTA", "RAPPI MEDELLIN"). Solo se quitan al final y si queda un nombre.
 */
const _CIUDAD_AL_FINAL = /\s+(?:BOGOTA(?:\s+D\.?\s?C\.?)?|BOG|MEDELLIN|MED|CALI|BARRANQUILLA|BQUILLA|CARTAGENA|BUCARAMANGA|PEREIRA|MANIZALES|CUCUTA|IBAGUE|SANTA MARTA|VILLAVICENCIO|PASTO|MONTERIA|NEIVA|ARMENIA|POPAYAN|TUNJA|VALLEDUPAR|SINCELEJO|ENVIGADO|ITAGUI|BELLO|SOACHA|CHIA|RIONEGRO|FLORIDABLANCA|PALMIRA)$/;

/** Las pasarelas que van antes del asterisco: "PAYU*NETFLIX" es Netflix. */
const _PASARELA = /^(?:PAYU|DLO|DLOCAL|EBANX|MERCADOPAGO|MERCADO PAGO|MP|PAYPAL|EPAYCO|WOMPI|PLACETOPAY|PTP|SQ|GOOGLE|APPLE\.COM\/BILL)\s*\*\s*/;

/**
 * El comercio como lo escribió el datáfono, sin lo que no es el nombre: la
 * pasarela antes del asterisco, la ciudad al final y el ".COM" sin punto
 * ("AMAZON COM" es "AMAZON.COM").
 *
 * @param {string} texto Ya normalizado (`normalizarRotulo`).
 * @returns {string}
 */
function _comercio(texto) {
  let t = String(texto ?? '').trim().replace(_PASARELA, '');
  const sinCiudad = t.replace(_CIUDAD_AL_FINAL, '');
  if (sinCiudad.replace(/[^A-Z0-9]/g, '').length >= 2) t = sinCiudad;
  return t.replace(/\s*\*\s*/g, ' ').replace(/\s(COM|CO)$/, '.$1').trim();
}

/** El mismo limpiador para el extracto del banco (ADR 264). */
export { _comercio as comercioSinCiudad };

/** "EXITO COLOMBIA" → "Exito Colombia"; un nombre con minúsculas queda igual. */
function _nombreLegible(texto) {
  const t = String(texto ?? '').replace(/[.\-\s]+$/, '').trim();
  if (!t || /[a-zà-ÿ]/.test(t)) return t;
  return t.toLowerCase().replace(/(^|[\s&'-])(\p{L})/gu, (_, sep, letra) => sep + letra.toUpperCase());
}

/**
 * El monto del pago: el primero con `$` (o rotulado con "por") que no sea el
 * saldo ni el cupo. Los otros quedan como alternativas. Recibe el texto
 * normalizado (`normalizarRotulo`).
 */
function _monto(n) {
  const hallados = [];
  for (const rx of [_RX_MONTO, _RX_MONTO_ROTULADO]) {
    rx.lastIndex = 0;
    let m;
    while ((m = rx.exec(n))) {
      if (_ANTES_SALDO.test(n.slice(0, m.index))) continue;
      const valor = leerMonto(m[1]);
      if (valor === null || valor <= 0) continue;
      hallados.push({ valor, inicio: m.index, fin: m.index + m[0].length, fuerte: rx === _RX_MONTO, texto: m[0] });
    }
  }
  hallados.sort((a, b) => a.inicio - b.inicio);
  const primero = hallados.find(h => h.fuerte) ?? hallados[0] ?? null;
  if (!primero) return null;
  const alternativas = [...new Set(hallados.filter(h => h !== primero).map(h => h.valor))].slice(0, 3);
  return { ...primero, alternativas };
}

function _moneda(texto) {
  if (/(?:\bUSD\b|US\$|DOLARES)/.test(texto)) return 'USD';
  if (/\b(?:EUR|EUROS)\b|€/.test(texto)) return 'EUR';
  return null;
}

/** El banco que manda el mensaje: su nombre al inicio, antes del verbo. */
function _banco(linea) {
  const inicio = linea.split(/:|\bLE INFORMA\b|\bTE INFORMA\b|\bINFORMA\b/i)[0].slice(0, 40);
  const marca = resolverMarca(inicio) ?? resolverMarca(linea.slice(0, 60));
  return marca && !marca.nombre ? _campo(marca.id, 'alta', inicio.trim()) : null;
}

function _medio(n, banco) {
  const medio = _MEDIOS.find(([, rx]) => rx.test(n));
  if (medio) return _campo(medio[0], 'alta', '');
  if (banco?.valor === 'Nequi') return _campo('nequi', 'alta', '');
  if (banco?.valor === 'Daviplata') return _campo('daviplata', 'alta', '');
  return /\bTARJETA\b/.test(n) ? _campo('tarjeta', 'media', '') : null;
}

function _vacio(tipo) {
  return {
    tipo, total: null, subtotal: null, impuestos: [], propina: null, productos: [],
    fecha: null, hora: null, vencimiento: null, establecimiento: null, marcaId: null,
    nit: null, numero: null, referencia: null, medioPago: null,
    destinatario: null, cuentaOrigen: null, cuentaDestino: null, banco: null, concepto: null,
    moneda: null, cufe: null, sentido: null, aviso: null, pagaTarjeta: null,
  };
}

/** El pago de la tarjeta misma: "pago de tu Tarjeta de Credito", "Pagaste $250.000 a NU TARJETA DE CREDITO". Lo comprado va "con" ella. */
const _PAGO_DE_TARJETA = /\b(?:A|AL|DE|DEL)\s+((?:(?!(?:CON|EN|DESDE|POR)\b)[A-Z0-9&]+\s+){0,4})(?:TARJETAS?\s+(?:DE\s+)?CREDITO|T\.?\s?CRED(?:ITO)?|TC)\b((?:\s+(?!(?:CON|EN|DESDE|POR)\b)[A-Z]+){0,3})/;

/** Lo que va antes de la tarjeta y no dice cuál es: "del mínimo de tu tarjeta". */
const _NO_DICE_CUAL = /\b(?:A|DE|DEL|LA|LAS|EL|TU|TUS|SU|SUS|PAGO|MINIMO|MINIMA|TOTAL|CUOTA|SALDO|EXTRACTO|FACTURA|DEUDA)\b/g;

/** El banco que nombra un trozo del mensaje: el de la lista o "Banco X". '' si no nombra ninguno. */
function _bancoNombrado(trozo) {
  const marca = resolverMarca(trozo);
  if (marca && !marca.nombre) return marca.id;
  return _nombreLegible(/\bBANCO (?:DE )?[A-Z]+/.exec(trozo)?.[0]);
}

/**
 * La tarjeta de crédito que se pagó. "Pago de NETFLIX TARJETA DE CREDITO" es
 * una compra: lo que va antes no es un banco. La que "vence" no se ha pagado.
 * @param {string} n El mensaje, normalizado.
 * @param {string|undefined} remitente El banco que escribe.
 * @returns {{ banco: string, recibido: boolean }|null} `banco`: el de la
 *   tarjeta, o '' si no se dice. `recibido`: escribe quien recibió el pago,
 *   así que no se sabe de qué cuenta salió.
 */
function _tarjetaPagada(n, remitente = '') {
  if (!/\b(?:PAGO|PAGASTE|PAGADO|ABONO|ABONASTE|TRANSFERISTE|TRANSFERENCIA)\b/.test(n) || /\b(?:COMPRA|COMPRASTE|AVANCE|VENCE)\b/.test(n)) return null;
  const m = _PAGO_DE_TARJETA.exec(n);
  if (!m) return null;
  const antes = m[1].replace(_NO_DICE_CUAL, ' ').trim();
  const banco = _bancoNombrado(antes || m[2]);
  if (antes && !banco) return null;
  const recibido = /\b(?:RECIBIMOS|HEMOS RECIBIDO)\b/.test(n);
  return { banco: banco || (recibido ? remitente : ''), recibido };
}

/**
 * Lo que dice un mensaje del banco.
 *
 * @param {{ texto: string, hoy?: string }} d `hoy` (`YYYY-MM-DD`) sirve para
 *   dudar de una fecha futura.
 * @returns {ReturnType<typeof _vacio>} Una `Interpretacion` (logic.js) más
 *   `sentido`, `aviso` y `pagaTarjeta`.
 */
export function interpretarMensaje({ texto, hoy = '' }) {
  const linea = limpiarTexto(texto).replace(/\n+/g, ' ').trim();
  if (!linea) return _vacio('desconocido');
  const n = normalizarRotulo(linea);

  const banco = _banco(linea);
  const sentido = _ENTRA.test(n) ? 'entra' : (_SALE.test(n) ? 'sale' : null);
  if (_RECHAZADO.test(n)) return { ..._vacio('desconocido'), banco, sentido, aviso: 'rechazado' };

  const monto = _monto(n);
  const total = monto ? { ..._campo(monto.valor, monto.fuerte ? 'alta' : 'media', monto.texto), alternativas: monto.alternativas } : null;

  // Después del monto viene el comercio o la persona; si no, se busca en todo.
  const despues = monto ? n.slice(monto.fin) : n;
  // Un candidato sin letras ("en 1234", la tarjeta) no es un nombre: se sigue buscando.
  const buscar = (rx) => [rx.exec(despues)?.[1], rx.exec(n)?.[1]].find(v => v && /[A-Z]/.test(v)) ?? null;
  // "Compraste en CC El Retiro" es una compra.
  const retiro = /\b(?:RETIRASTE|SACASTE)\b/.test(n) || (/\bRETIRO\b/.test(n) && !/\b(?:COMPRASTE|COMPRA|PAGASTE|PAGO|TRANSFERISTE|ENVIASTE)\b/.test(n));
  const transferencia = /\b(?:TRANSFERISTE|TRANSFERENCIA|ENVIASTE|ENVIO)\b/.test(n);

  const interp = _vacio('recibo');
  interp.pagaTarjeta = total ? _tarjetaPagada(n, banco?.valor) : null;
  interp.total = total;
  interp.banco = banco;
  interp.sentido = sentido;
  interp.moneda = _moneda(n);
  interp.medioPago = _medio(n, banco);

  const fechas = buscarFechas(linea);
  if (fechas.length) {
    const iso = fechas[0].iso;
    interp.fecha = _campo(iso, hoy && iso > hoy ? 'baja' : 'alta', fechas[0].texto);
  }
  // "15:32." cierra la frase: sin el punto, el lector de horas la reconoce.
  const hora = buscarHoras(linea.replace(/(\d{1,2}:\d{2})\.(?=\s|$)/g, '$1 '))[0];
  if (hora) interp.hora = _campo(hora, 'alta', hora);

  if (!total) interp.tipo = 'desconocido';
  if (interp.pagaTarjeta) {
    // No se pagó con ella: el dinero salió de una cuenta.
    const suNombre = interp.pagaTarjeta.banco ? `Tarjeta ${interp.pagaTarjeta.banco}` : 'Tarjeta de crédito';
    interp.establecimiento = _campo(suNombre, 'media', suNombre);
    interp.medioPago = null;
    return interp;
  }
  if (sentido === 'entra') {
    interp.tipo = total ? 'comprobante' : 'desconocido';
    const de = buscar(_RX_DE);
    if (de) interp.cuentaOrigen = _campo(_nombreLegible(de), 'media', de);
    if (/\bNOMINA\b/.test(n)) interp.concepto = _campo('Pago de nómina', 'alta', '');
    interp.medioPago = null;
    return interp;
  }
  if (retiro) {
    interp.tipo = total ? 'comprobante' : 'desconocido';
    interp.concepto = _campo('Retiro de efectivo', 'alta', '');
    interp.retiro = true;
    interp.medioPago = null;
    return interp;
  }
  const para = buscar(_RX_A);
  if (transferencia) {
    interp.tipo = total ? 'comprobante' : 'desconocido';
    interp.medioPago = null;
    if (para) interp.destinatario = _campo(_nombreLegible(para), 'media', para);
    const destino = _RX_CUENTA_DESTINO.exec(n)?.[1];
    if (destino) interp.cuentaDestino = _campo(`Cuenta ${destino.startsWith('*') ? destino : `*${destino}`}`, 'alta', destino);
    return interp;
  }
  // Un pago "a EPM" es como una compra "en EPM": el nombre es el comercio.
  const en = buscar(_RX_EN);
  const lugar = (en && _comercio(en)) || para || buscar(_RX_DE);
  if (lugar) {
    interp.establecimiento = _campo(_nombreLegible(lugar), 'media', lugar);
    const marca = resolverMarca(lugar);
    if (marca?.nombre) interp.marcaId = marca.id;
  }
  // ADR 254 D3: el mensaje de una empresa (Claro, EPM, Tigo) la nombra al
  // empezar ("EPM te informa"), no después del valor: ella es quien cobra.
  const empresa = empresaDicha(linea, { documento: true });
  if (empresa && (!interp.marcaId || interp.marcaId === empresa.id)) {
    interp.establecimiento = _campo(empresa.nombre, 'media', empresa.nombre);
    interp.marcaId = empresa.id;
  }
  return interp;
}

/**
 * La categoría de gasto por el comercio: la última que la persona le dio a un
 * gasto con esa misma nota y, si nunca lo anotó, la de la lista de comercios
 * conocidos. Sin ninguna de las dos, null: la persona la elige.
 *
 * @param {string} nota El comercio, como quedó en la propuesta.
 * @param {Array<{ nota?: string, categoria?: string, fecha?: string }>} gastos
 * @returns {string|null}
 */
export function categoriaDelComercio(nota, gastos = []) {
  const clave = normalizarRotulo(nota);
  if (!clave) return null;
  const previos = (Array.isArray(gastos) ? gastos : [])
    .filter(g => g?.categoria && (normalizarRotulo(g.nota) === clave || normalizarRotulo(g.compra?.negocio) === clave))
    .sort((a, b) => String(b.fecha ?? '').localeCompare(String(a.fecha ?? '')));
  if (previos.length) return previos[0].categoria;
  return elVehiculo(_CATEGORIA_POR_COMERCIO.find(([rx]) => rx.test(clave))?.[1] ?? null, gastos);
}

/**
 * La cuenta de la que salió (o a la que entró) el dinero, si el mensaje la
 * deja clara: la única cuenta activa del banco que escribe ("Banco de Bogota:
 * Tu compra..." con una sola cuenta del Banco de Bogotá). Con dos cuentas del
 * mismo banco, con tarjeta de crédito (sale del cupo, no de una cuenta) o si
 * escribe el banco de la tarjeta que se pagó, null: la persona la elige en el formulario.
 *
 * @param {ReturnType<typeof interpretarMensaje>|null} interp
 * @param {Array<{ id: string, banco?: string, activa?: boolean }>} cuentas
 * @returns {string|null} El id de la cuenta.
 */
export function cuentaDelMensaje(interp, cuentas = []) {
  const banco = interp?.banco?.valor;
  if (!banco || interp.medioPago?.valor === 'tarjeta-credito' || interp.pagaTarjeta?.recibido) return null;
  const delBanco = (Array.isArray(cuentas) ? cuentas : []).filter(c => c?.activa !== false && c.banco === banco);
  return delBanco.length === 1 ? delBanco[0].id : null;
}

/**
 * Lo que el formulario de ingreso recibe de un mensaje que dice que te llegó
 * dinero: el monto, la fecha (no una futura) y de quién, si lo dice.
 *
 * @param {ReturnType<typeof interpretarMensaje>|null} interp
 * @param {string} [hoy] ISO.
 * @returns {{ monto: number, fecha: string|null, nota: string }|null}
 */
export function propuestaDeIngreso(interp, hoy = '') {
  if (interp?.sentido !== 'entra' || !interp.total) return null;
  if (interp.moneda && interp.moneda !== 'COP') return null;
  const f = interp.fecha;
  const fecha = f && f.confianza !== 'baja' && (!hoy || f.valor <= hoy) ? f.valor : null;
  const de = interp.cuentaOrigen?.valor;
  const nota = de ? `De ${de}` : (interp.concepto?.valor ?? '');
  return { monto: interp.total.valor, fecha, nota: nota.slice(0, 60) };
}

/** Un día antes de una fecha ISO. */
function _diaAntes(iso) {
  const d = new Date(`${iso}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() - 1);
  return d.toISOString().slice(0, 10);
}

/**
 * Un gasto ya anotado con el mismo monto ese día o el anterior (ADR 231 D5):
 * puede ser el mismo pago. La hoja lo dice y deja seguir.
 *
 * @param {{ monto: number, fecha?: string|null }|null} propuesta
 * @param {Array<{ monto?: number, fecha?: string }>} gastos
 * @param {string} hoy ISO: la fecha cuando el mensaje no trae una.
 * @returns {{ monto: number, fecha: string }|null}
 */
export function gastoYaAnotado(propuesta, gastos, hoy) {
  if (!propuesta?.monto) return null;
  const fecha = propuesta.fecha ?? hoy;
  if (!fecha) return null;
  const antes = _diaAntes(fecha);
  const igual = (Array.isArray(gastos) ? gastos : [])
    .find(g => Number(g?.monto) === propuesta.monto && (g.fecha === fecha || g.fecha === antes));
  return igual ? { monto: Number(igual.monto), fecha: igual.fecha } : null;
}
