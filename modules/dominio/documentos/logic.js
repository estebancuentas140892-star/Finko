/**
 * documentos/logic.js - entiende el texto que leyó el escáner (ADR 228 D9):
 * qué documento es y qué dice (total, fecha, lugar, NIT, impuestos, medio de
 * pago; en una transferencia, para quién, desde y hacia qué cuenta).
 *
 * Funciones puras, sin DOM. Cada campo trae su `confianza`:
 * - `alta`: el rótulo es claro y otro dato lo confirma (subtotal más impuestos
 *   da el total, el dígito del NIT cuadra, el texto vino de un PDF).
 * - `media`: el rótulo es claro, pero nada más lo confirma.
 * - `baja`: Finko lo deduce sin rótulo claro; la hoja dice "Revisa".
 * Lo que el texto no trae queda en null: nunca se completa con un supuesto.
 *
 * Los contratos y pagarés no se interpretan: solo se reconoce que lo son.
 *
 * `propuestaDeGasto()` arma lo que el formulario de gasto recibe (LEC.4): la
 * persona lo revisa y lo guarda; desde acá nada se registra.
 */

import {
  limpiarTexto, buscarMontos, buscarFechas, buscarHoras, leerNit, leerMonto, leerFecha, pareceTelefono,
} from '../../infra/lector-pesos.js';
import { resolverMarca, marcaPorId } from '../../infra/marcas.js';
import { TAGS_CATEGORIA_AGENDA } from '../../core/constants.js';

/**
 * @typedef {'alta'|'media'|'baja'} Confianza
 * @typedef {{ valor: any, confianza: Confianza, linea: string }} Campo
 * @typedef {{
 *   tipo: 'recibo'|'cuenta'|'comprobante'|'contrato'|'desconocido',
 *   total: (Campo & { alternativas: number[] })|null,
 *   subtotal: Campo|null,
 *   impuestos: Array<{ nombre: string, valor: number }>,
 *   propina: Campo|null,
 *   entregado: Campo|null, cambio: Campo|null,
 *   productos: Array<{ descripcion: string, valor: number }>,
 *   fecha: Campo|null, hora: Campo|null, vencimiento: Campo|null,
 *   establecimiento: Campo|null, marcaId: string|null,
 *   nit: { numero: string, dv: string|null, valido: boolean|null }|null,
 *   numero: Campo|null, referencia: Campo|null, medioPago: Campo|null,
 *   destinatario: Campo|null, cuentaOrigen: Campo|null, cuentaDestino: Campo|null,
 *   banco: Campo|null, concepto: Campo|null,
 *   moneda: string|null, cufe: string|null,
 * }} Interpretacion
 */

// ── LÍNEAS Y RÓTULOS ─────────────────────────────────────────────

/**
 * Mayúsculas sin tildes y del mismo largo que el original, para que una
 * posición hallada en el rótulo sirva para cortar el texto tal como se leyó.
 */
function _rotulo(t) {
  return t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase().replace(/[¿?¡!]/g, ' ')
    // El lector a veces pone un cero entre letras: "T0TAL", "SUBT0TAL".
    .replace(/(?<=[A-Z])0(?=[A-Z])/g, 'O');
}

function _lineas(texto) {
  return limpiarTexto(texto).split('\n').filter(Boolean).map((t0) => {
    // El lector a veces separa los miles con un espacio de más: "10, 800".
    const t = t0.replace(/\b(\d{1,3})([.,]) (\d{3})(?!\d)/g, '$1$2$3');
    const n = _rotulo(t);
    return { t, n: n.length === t.length ? n : _rotulo(t).slice(0, t.length) };
  });
}

/** Lo que sigue al rótulo en la misma línea, sin signos sueltos al empezar. */
function _resto(l, m) {
  return l.t.slice(m.index + m[0].length).replace(/^[\s:.#*=-]+/, '').trim();
}

/**
 * El valor de un rótulo: lo que lo sigue en su línea o, si la línea es solo el
 * rótulo (como en las apps del banco), la línea siguiente.
 *
 * @returns {{ texto: string, linea: string, k: number }|null}
 */
function _valorDeRotulo(lineas, rx, { desde = 0 } = {}) {
  for (let k = desde; k < lineas.length; k++) {
    const m = rx.exec(lineas[k].n);
    if (!m) continue;
    const resto = _resto(lineas[k], m);
    if (resto) return { texto: resto, linea: lineas[k].t, k };
    const sig = lineas[k + 1];
    if (sig && !_ES_ROTULO.test(sig.n)) return { texto: sig.t, linea: `${lineas[k].t} ${sig.t}`, k: k + 1 };
    return null;
  }
  return null;
}

/** El último monto de una línea, o de la siguiente si la línea es solo el rótulo. */
function _montoDeLinea(lineas, k, { siguiente = true, desde = 0, fuerte = false } = {}) {
  const util = m => m.fuerte || m.valor >= 100;
  const linea = lineas[k].t;
  // LEC.6a: el monto del rótulo va después de él; lo de antes es de otra
  // columna que el PDF pegó en la misma línea.
  const despues = buscarMontos(linea.slice(desde)).filter(util);
  if (despues.length) return { monto: despues.at(-1), linea };
  const sig = lineas[k + 1];
  if (siguiente && sig) {
    const ajenos = buscarMontos(sig.t).filter(util);
    const conLetras = /[A-Z]{3,}/.test(sig.n.replace(/\b(?:COP|USD)\b/g, ''));
    // Con letras, la línea de abajo suele ser de otro rótulo. Un rótulo
    // fuerte ("Total a pagar") que quedó solo al final de su línea sí toma
    // el monto con signo de pesos de abajo, si no es de otra cosa.
    const deAbajo = !conLetras ? ajenos
      : fuerte && !_NO_TOTAL.test(sig.n) ? ajenos.filter(m => m.texto.startsWith('$')) : [];
    if (deAbajo.length) return { monto: deAbajo.at(-1), linea: `${linea} ${sig.t}` };
  }
  const antes = desde ? buscarMontos(linea.slice(0, desde)).filter(util) : [];
  return antes.length ? { monto: antes.at(-1), linea } : null;
}

const _campo = (valor, confianza, linea) => ({ valor, confianza, linea });

// ── TIPO DE DOCUMENTO ────────────────────────────────────────────

const _SENALES = {
  contrato: /\b(?:PAGARE|CONTRATO DE|CLAUSULA|ARRENDADOR|ARRENDATARIO|EL DEUDOR|LOS DEUDORES|ACREEDOR|CODEUDOR|OTROSI|EL SUSCRITO|FIADOR)\b/g,
  comprobante: /\b(?:TRANSFERENCIA|TRANSFERISTE|ENVIO EXITOSO|ENVIASTE|PAGO EXITOSO|TRANSACCION EXITOSA|PRODUCTO ORIGEN|PRODUCTO DESTINO|CUENTA ORIGEN|CUENTA DESTINO|VALOR ENVIADO|COMPROBANTE)\b/g,
  cuenta: /\b(?:PAGUE HASTA|PAGAR ANTES DE|FECHA LIMITE|PAGO OPORTUNO|REFERENCIA DE PAGO|PERIODO FACTURADO|PERIODO DE FACTURACION|E\.?S\.?P\.?|SUSPENSION|CUENTA DE COBRO|LECTURA ACTUAL)\b/g,
  recibo: /\b(?:SUBTOTAL|SUB TOTAL|IVA|INC|FACTURA|POS|CAMBIO|EFECTIVO|PROPINA|TIQUETE|TICKET|RECIBO|FORMA DE PAGO|MEDIO DE PAGO|CANT)\b/g,
};

/**
 * LEC.6a: lo que solo trae una cuenta por pagar, por clases: hasta cuándo
 * pagar, con qué referencia, qué periodo cobra y de qué servicio. Con dos
 * clases distintas es cuenta, aunque diga FACTURA e IVA muchas veces, como
 * toda factura electrónica. Ninguna empresa en particular: son los rótulos
 * de cualquier cuenta del país.
 */
const _CLASES_CUENTA = [
  /\b(?:PAGUE?\s+HASTA|PAGAR\s+(?:ANTES|HASTA)|FECHA\s+LIMITE|PAGO\s+OPORTUNO)\b/,
  /\bREFERENCIA\s+(?:DE\s+)?PAGO\b/,
  /\b(?:PERIODO\s+(?:FACTURADO|DE\s+FACTURACION|DE\s+CONSUMO)|LECTURA\s+ACTUAL|DIAS\s+FACTURADOS)\b/,
  /\b(?:E\.?S\.?P\b|ESTRATO\b|SUSPENSION\b|RECONEXION\b)/,
];

function _tipo(n) {
  const cuenta = (rx) => (n.match(rx) ?? []).length;
  const c = Object.fromEntries(Object.entries(_SENALES).map(([k, rx]) => [k, cuenta(rx)]));
  // LEC.6a: una factura de servicios cita su "Contrato de Condiciones
  // Uniformes" y alguna cláusula; es contrato solo si eso pesa más que todo
  // lo de cuenta y de recibo junto.
  if (c.contrato >= 2 && c.contrato > c.cuenta + c.recibo) return 'contrato';
  if (c.comprobante >= 1 && c.comprobante > c.recibo) return 'comprobante';
  if (_CLASES_CUENTA.filter(rx => rx.test(n)).length >= 2) return 'cuenta';
  if (c.cuenta >= 2 && c.cuenta >= c.recibo) return 'cuenta';
  if (c.recibo >= 1 || c.cuenta >= 1) return c.cuenta > c.recibo ? 'cuenta' : 'recibo';
  return 'desconocido';
}

// ── TOTAL, SUBTOTAL, IMPUESTOS, PROPINA, PRODUCTOS ───────────────

const _ROTULOS_TOTAL = [
  [/\b(?:TOTAL|VALOR|NETO)\s+A\s+(?:PAGAR|CANCELAR)\b/, 10],
  [/\bTOTAL\s+(?:PAGADO|FACTURA|COMPRA|VENTA|GENERAL|COP)\b/, 10],
  [/\bVALOR\s+(?:PAGADO|TOTAL|ENVIADO|TRANSFERIDO|DE\s+LA\s+TRANSFERENCIA|DEL\s+PAGO|DE\s+LA\s+COMPRA)\b/, 10],
  [/\bIMPORTE\s+TOTAL\b/, 10],
  [/\bCUANTO\b/, 9],
  [/\bMONTO\b/, 8],
  [/\bTOTAL\b/, 8],
  [/\bIMPORTE\b/, 6],
  [/\bVALOR\b/, 5],
];
const _NO_TOTAL = /\b(?:SUB\s?-?TOTAL|IVA|INC|IMP|IMPO\s?CONSUMO|IMPUESTOS?|BASE|DESCUENTOS?|DCTO|AHORRO|AHORRASTE|CAMBIO|EFECTIVO|RECIBIDO|VUELTO|VUELTAS|DEVUELTA|PROPINA|DISPONIBLE|SALDO|COSTO|COMISION|PRECIO|GALON(?:ES)?|ITEMS?|ARTICULOS|UNIDADES|CANTIDAD|CANT|PUNTOS|ANTERIOR|ABONO|INTERESES|MORA|CUOTA)\b/;
const _ROTULO_SUBTOTAL = /\b(?:SUB\s?-?TOTAL|BASE(?:\s+GRAVABLE)?|VALOR\s+ANTES\s+DE\s+IVA)\b/;
const _ROTULO_IMPUESTO = /\b(IVA|INC|IMPO\s?CONSUMO|IMPUESTO\s+AL\s+CONSUMO)\b(?:\s*\(?\s*(\d{1,2}(?:[.,]\d{1,2})?)\s?%)?/;
const _ROTULO_PROPINA = /\bPROPINA\b/;
const _RESUMEN = /\b(?:SUB\s?-?TOTAL|TOTAL|IVA|INC|BASE|PROPINA|VALOR\s+A\s+PAGAR)\b/;
const _NO_PRODUCTO = /\b(?:NIT|TEL|TELEFONO|CEL|CELULAR|FECHA|HORA|FACTURA|RESOLUCION|NO|NRO|MESA|MESERO|CAJA|CAJERO|CLIENTE|C\.?C|DIRECCION|CALLE|CL|CRA|CARRERA|AV|AVENIDA|KM|PLACA|PRODUCTO|GALONES|PRECIO|CONTRATO|REFERENCIA|PERIODO|TIQUETE|APROB|EFECTIVO|CAMBIO|TARJETA|LINEA)\b/;

const _cuadra = (a, b) => Math.abs(a - b) <= Math.max(2, Math.abs(b) * 0.002);

function _subtotal(lineas) {
  for (let k = 0; k < lineas.length; k++) {
    if (!_ROTULO_SUBTOTAL.test(lineas[k].n)) continue;
    const h = _montoDeLinea(lineas, k);
    if (h) return _campo(h.monto.valor, 'media', h.linea);
  }
  return null;
}

function _impuestos(lineas) {
  const vistos = new Set();
  const impuestos = [];
  for (let k = 0; k < lineas.length; k++) {
    const l = lineas[k];
    const m = _ROTULO_IMPUESTO.exec(l.n);
    if (!m || _ROTULO_SUBTOTAL.test(l.n) || /\b(?:EXCLUIDO|NO\s+RESPONSABLE|REGIMEN|RESPONSABLE)\b|XENT[O0]\b|EXENT|ONSABLE|\bA?CT\.?\s?EC\b/.test(l.n)) continue;
    const h = _montoDeLinea(lineas, k, { siguiente: false });
    if (!h) continue;
    const base = m[1].replace(/\s+/g, '');
    const nombre = m[2] ? `${base === 'IMPOCONSUMO' ? 'Impoconsumo' : base} ${m[2].replace('.', ',')} %` : (base === 'IMPOCONSUMO' ? 'Impoconsumo' : base);
    const clave = `${nombre}|${h.monto.valor}`;
    if (vistos.has(clave)) continue;
    vistos.add(clave);
    impuestos.push({ nombre, valor: h.monto.valor });
  }
  return impuestos;
}

function _propina(lineas) {
  for (let k = 0; k < lineas.length; k++) {
    if (!_ROTULO_PROPINA.test(lineas[k].n) || /\bTOTAL\b/.test(lineas[k].n)) continue;
    const h = _montoDeLinea(lineas, k, { siguiente: false });
    if (h) return _campo(h.monto.valor, 'media', h.linea);
  }
  return null;
}

// ── LO ENTREGADO Y EL CAMBIO (LEC.7) ─────────────────────────────
// Los rótulos son `_ROTULO_ENTREGADO` y `_ROTULO_CAMBIO`, los mismos con que
// el efectivo confirma el total (`_pagadoEnEfectivo()`, más abajo).

/** El monto que sigue a un rótulo (en su línea o, si va solo, en la siguiente). */
function _montoRotulado(lineas, rx) {
  return _montosRotulados(lineas, rx)[0] ?? null;
}

/** Todos los montos con ese rótulo, en orden ("Efectivo: 12,000" y "ENTREGADO: 12,000"). */
function _montosRotulados(lineas, rx) {
  const hallados = [];
  for (let k = 0; k < lineas.length; k++) {
    const l = lineas[k];
    // "TOTAL EFECTIVO" es el total pagado en efectivo, no lo entregado.
    if (/\bTOTAL\b/.test(l.n)) continue;
    const m = rx.exec(l.n);
    if (!m) continue;
    const desde = l.n.length === l.t.length ? m.index + m[0].length : 0;
    const h = _montoDeLinea(lineas, k, { desde });
    if (h) hallados.push({ valor: h.monto.valor, linea: h.linea });
  }
  return hallados;
}

/**
 * Lo que la persona entregó en efectivo y el cambio que le devolvieron
 * (LEC.7). Con los dos impresos y el total, se confirman entre sí: lo
 * entregado menos el cambio da el total. Con uno solo, el otro se calcula
 * con el total. Sin cambio (pagó justo, o con tarjeta) no hay nada que decir.
 *
 * @param {Array<{ t: string, n: string }>} lineas
 * @param {(Campo & { alternativas: number[] })|null} total
 * @returns {{ entregado: Campo|null, cambio: Campo|null }}
 */
function _entregadoYCambio(lineas, total) {
  const nada = { entregado: null, cambio: null };
  if (!total) return nada;
  const c = _montoRotulado(lineas, _ROTULO_CAMBIO);
  const t = total.valor;
  // Si el recibo dice lo entregado dos veces y el lector dañó una
  // ("Efectivo: 2,000" y "ENTREGADO: 12,000"), vale la que cuadra.
  const entregados = _montosRotulados(lineas, _ROTULO_ENTREGADO);
  // Sin una que cuadre, "ENTREGADO" o "RECIBIDO" dicen más que "Efectivo", que a veces es el medio de pago.
  const rotulada = entregados.find(x => /\b(?:ENTREGADO|RECIBIDO)\b/.test(_rotulo(x.linea)));
  const e = (c && entregados.find(x => _cuadra(x.valor - c.valor, t))) ?? rotulada ?? entregados[0] ?? null;
  if (e && c) {
    if (!(c.valor > 0)) return nada;
    // Lo entregado con un dígito de más o cambiado ("172,000" por "12,000"):
    // el total más el cambio a un dígito de lo leído es lo entregado.
    if (!_cuadra(e.valor - c.valor, t) && _aUnaLetra(String(e.valor), String(t + c.valor))) {
      return { entregado: _campo(t + c.valor, 'media', e.linea), cambio: _campo(c.valor, 'media', c.linea) };
    }
    if (c.valor >= e.valor) return nada;
    const confianza = _cuadra(e.valor - c.valor, t) ? (total.confianza === 'baja' ? 'media' : 'alta') : 'baja';
    return { entregado: _campo(e.valor, confianza, e.linea), cambio: _campo(c.valor, confianza, c.linea) };
  }
  // Sin cambio impreso y dos entregados que no coinciden ("Efectivo: 12,000"
  // y "ENTREGADO: 17,000"): el menor que alcanza para el total, para revisar.
  const alcanzan = [...new Set(entregados.map(x => x.valor))].filter(v => v > t && !_cuadra(v, t));
  if (!c && alcanzan.length > 1) {
    const menor = Math.min(...alcanzan);
    const linea = entregados.find(x => x.valor === menor).linea;
    return { entregado: _campo(menor, 'baja', linea), cambio: _campo(menor - t, 'baja', 'Lo entregado menos el total') };
  }
  if (e && e.valor > t && !_cuadra(e.valor, t)) {
    return { entregado: _campo(e.valor, 'media', e.linea), cambio: _campo(e.valor - t, 'media', 'Lo entregado menos el total') };
  }
  if (c && c.valor > 0) {
    return { entregado: _campo(t + c.valor, 'media', 'El total más el cambio'), cambio: _campo(c.valor, 'media', c.linea) };
  }
  return nada;
}

function _productos(lineas) {
  const fin = lineas.findIndex(l => _RESUMEN.test(l.n) || _ROTULOS_TOTAL.some(([rx]) => rx.test(l.n)));
  const hasta = fin === -1 ? lineas.length : fin;
  const productos = [];
  for (let k = 0; k < hasta; k++) {
    const l = lineas[k];
    if (_NO_PRODUCTO.test(l.n) || pareceTelefono(l.t)) continue;
    const montos = buscarMontos(l.t);
    const ultimo = montos.at(-1);
    if (!ultimo?.fuerte) continue;
    const descripcion = l.t.replace(/\s*(?:\$|COP|S)?\s*[\dOolI|.,]+(?:\s\d{3})*\s*$/, '').trim();
    if ((descripcion.match(/[A-Za-zÁÉÍÓÚÑáéíóúñ]/g) ?? []).length < 3) continue;
    productos.push({ descripcion, valor: ultimo.valor });
  }
  return productos;
}

function _candidatosTotal(lineas) {
  const candidatos = [];
  lineas.forEach((l, k) => {
    if (_NO_TOTAL.test(l.n)) return;
    const regla = _ROTULOS_TOTAL.find(([rx]) => rx.test(l.n));
    if (!regla) return;
    const m = regla[0].exec(l.n);
    // `n` y `t` miden lo mismo salvo con letras ya descompuestas: ahí, toda la línea.
    const desde = l.n.length === l.t.length ? m.index + m[0].length : 0;
    const h = _montoDeLinea(lineas, k, { desde, fuerte: regla[1] >= 10 });
    if (h) candidatos.push({ valor: h.monto.valor, puntos: regla[1], k, linea: h.linea, simbolo: h.monto.texto.startsWith('$') });
  });
  return candidatos;
}

function _total(lineas, { subtotal, impuestos, propina, productos, qr, fuente, tipo }) {
  const candidatos = _candidatosTotal(lineas);
  if (!candidatos.length) return _totalSinRotulo(lineas);
  // LEC.6a: una cuenta trae un "total a pagar" por servicio y uno de todo;
  // el de todo es el mayor. En un recibo manda el último.
  const desempate = tipo === 'cuenta' ? (a, b) => b.valor > a.valor : (a, b) => b.k > a.k;
  const mejor = candidatos.reduce((a, b) => (b.puntos > a.puntos || (b.puntos === a.puntos && desempate(a, b)) ? b : a));
  const valor = mejor.valor;
  const sumaImpuestos = impuestos.reduce((s, i) => s + i.valor, 0);
  const sumaProductos = productos.reduce((s, p) => s + p.valor, 0);
  const otros = candidatos.filter(c => c !== mejor).map(c => c.valor);
  const cuadra =
    (subtotal && (_cuadra(subtotal.valor + sumaImpuestos, valor) || (propina && _cuadra(subtotal.valor + sumaImpuestos + propina.valor, valor))))
    || (propina && otros.some(o => _cuadra(o + propina.valor, valor)))
    || (productos.length > 1 && _cuadra(sumaProductos, valor))
    || (qr?.total != null && _cuadra(qr.total, valor));

  let confianza = mejor.puntos >= 8 ? 'media' : 'baja';
  if (confianza === 'baja' && candidatos.length === 1 && mejor.simbolo) confianza = 'media';
  if (cuadra || (fuente === 'pdf-texto' && confianza === 'media')) confianza = 'alta';

  const alternativas = [...new Set([...otros, subtotal?.valor].filter(v => v != null && v !== valor))].slice(0, 3);
  return { ..._campo(valor, confianza, mejor.linea), alternativas };
}

const _ROTULO_ENTREGADO = /\b(?:ENTREGADO|RECIBIDO|EFECTIVO|PAGA\s+CON|PAGO\s+CON|SU\s+PAGO)\b/;
const _ROTULO_CAMBIO = /\b(?:CAMBI[OD]|VUELTO|VUELTAS|DEVUELTA)\b/;

/**
 * Lo que costó según el efectivo: cada entregado leído menos cada cambio.
 * Vacío si falta uno.
 */
function _pagadoEnEfectivo(lineas) {
  const entregados = [];
  const cambios = [];
  lineas.forEach((l, k) => {
    const lista = _ROTULO_CAMBIO.test(l.n) ? cambios : _ROTULO_ENTREGADO.test(l.n) ? entregados : null;
    const h = lista && _montoDeLinea(lineas, k, { siguiente: false });
    if (h) lista.push(h.monto.valor);
  });
  // Todas las restas: si el lector dañó uno de los dos "entregado", la otra cuadra.
  return [...new Set(entregados.flatMap(e => cambios.filter(c => c < e).map(c => e - c)))];
}

/**
 * Un recibo pagado en efectivo trae la cuenta hecha: lo entregado menos el
 * cambio es el total. Si coincide con el total leído, lo confirma. Si no, y
 * otra línea del recibo (un producto, la base) trae ese mismo valor, el
 * lector se equivocó en el total ("10,800" leído como "109,800" o "10, 800"):
 * manda la cuenta del efectivo y lo leído queda de alternativa. Un total que
 * otra cosa ya confirmó no se toca.
 */
function _totalConEfectivo(total, lineas) {
  if (total?.confianza === 'alta') return total;
  const pagos = _pagadoEnEfectivo(lineas);
  if (!pagos.length) return total;
  if (total && pagos.some(p => _cuadra(p, total.valor))) return { ...total, confianza: 'alta' };
  const testigos = [];
  for (const l of lineas) {
    if (_ROTULO_ENTREGADO.test(l.n) || _ROTULO_CAMBIO.test(l.n) || leerNit(l.t)) continue;
    for (const m of buscarMontos(l.t)) if (m.valor >= 100) testigos.push(m.valor);
  }
  const pago = pagos.find(p => testigos.some(t => _cuadra(t, p)));
  if (pago == null) return total;
  const alternativas = total ? [total.valor, ...total.alternativas].filter(v => v !== pago).slice(0, 3) : [];
  return { ..._campo(pago, 'media', 'Lo entregado menos el cambio'), alternativas };
}

// "exento iva: 10,800" o "EXCLUIDO 10,800": lo que no paga IVA.
const _ROTULO_EXENTO = /\b(?:EXENTO|EXCLUIDO|EXCLUIDOS|EXENTOS)\b|XENT[O0]\b/;

/**
 * Un recibo sin IVA trae la base exenta, que es el mismo total. Si el total
 * leído está a un dígito de ella ("13,800" con "exento iva: 10,800"), el
 * lector dañó el total: manda la base, para revisar, y lo leído queda de
 * alternativa. Un total ya confirmado no se toca.
 */
function _totalConLaBaseExenta(total, lineas, impuestos) {
  if (!total || total.confianza === 'alta' || impuestos.some(i => i.valor > 0)) return total;
  for (let k = 0; k < lineas.length; k++) {
    if (!_ROTULO_EXENTO.test(lineas[k].n)) continue;
    const h = _montoDeLinea(lineas, k, { siguiente: false });
    const base = h?.monto.valor;
    if (base == null || base < 100 || _cuadra(base, total.valor)) continue;
    if (!_aUnaLetra(String(base), String(total.valor))) continue;
    const alternativas = [total.valor, ...total.alternativas].filter(v => v !== base).slice(0, 3);
    return { ..._campo(base, 'media', h.linea), alternativas };
  }
  return total;
}

/** Sin la palabra TOTAL ni otra parecida: el monto mayor, con confianza baja. */
function _totalSinRotulo(lineas) {
  const montos = [];
  lineas.forEach((l) => {
    if (_NO_TOTAL.test(l.n) || pareceTelefono(l.t) || leerNit(l.t)) return;
    for (const m of buscarMontos(l.t)) if (m.fuerte && m.valor >= 100) montos.push({ valor: m.valor, linea: l.t });
  });
  if (!montos.length) return null;
  const ordenados = [...montos].sort((a, b) => b.valor - a.valor);
  const alternativas = [...new Set(ordenados.slice(1).map(m => m.valor))].filter(v => v !== ordenados[0].valor).slice(0, 3);
  return { ..._campo(ordenados[0].valor, 'baja', ordenados[0].linea), alternativas };
}

// ── FECHAS ───────────────────────────────────────────────────────

const _ROTULO_FECHA = /\b(?:FECHA|EMITIDA|EXPEDIDA|EMISION|EXPEDICION)\b/;
const _ROTULO_VENCE = /\b(?:PAGUE?\s+HASTA|PAGAR\s+(?:ANTES|HASTA)|FECHA\s+(?:LIMITE|DE\s+VENCIMIENTO|MAXIMA|DE\s+PAGO(?:\s+OPORTUNO)?)|PAGO\s+OPORTUNO|VENCE|VENCIMIENTO|LIMITE\s+DE\s+PAGO|SUSPENSION)\b/;
const _ROTULO_PERIODO = /\b(?:PERIODO|DESDE|CORTE|LECTURA|NACIMIENTO|EXPEDICION\s+DEL\s+DOCUMENTO)\b/;
/** LEC.6a: "Fecha inicial", "Fecha final", "Fecha de corte": bordes de un periodo, no la fecha del documento. */
const _FECHA_DE_PERIODO = /\bFECHA\s+(?:INICIAL|FINAL|DE\s+INICIO|DE\s+CORTE|DE\s+LECTURA|DE\s+SUSPENSION)\b/;
/**
 * LEC.6a: la resolución de facturación de la DIAN ("Res. 1876... de
 * 2025/07/30", "Vigencia: 2025/07/30-2027/07/30", "Rango: ...") trae fechas
 * que no son la de la compra.
 */
const _ROTULO_RESOLUCION = /\b(?:RES|RESOL|RESOLUCION|VIGENCIA|VIGENTE|RANGO|AUTORIZACION|AUTORIZADA|HABILITACION|HABILITA)\b/;

/**
 * LEC.6a: el rótulo cierra su línea ("Pagar antes de:", "Fecha"), así que la
 * fecha viene abajo. En medio de una frase ("...la fecha de vencimiento. Si
 * no realizas el pago...") no espera ninguna.
 */
function _alFinal(n, rx) {
  let fin = -1;
  for (const m of n.matchAll(new RegExp(rx.source, 'g'))) fin = m.index + m[0].length;
  return fin >= 0 && n.slice(fin).trim().length <= 12;
}

function _sumarDias(iso, dias) {
  const d = new Date(`${iso}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + dias);
  return d.toISOString().slice(0, 10);
}

/**
 * La fecha de un tiquete junto a su hora, cuando el lector la dañó: la letra
 * grande y el esfero encima dan "ZOZ26/ 12/71. 11:55" o "2026/12/71". El año
 * se lee si sale limpio; si no, es el de hoy (o el anterior, si la fecha
 * quedaría en el futuro): un tiquete se escanea poco después de la compra.
 * Un día imposible con un 7 se prueba con 1 (el esfero sobre el 1). Siempre
 * queda para revisar.
 */
function _fechaDeTiquete(t, hoyISO) {
  if (!buscarHoras(t).length) return [];
  const m = /(?:^|[^\dA-Z])([Z2][Z2O0\d ]{1,6}?) ?\/ ?(\d{1,2}) ?\/ ?(\d{1,2})(?!\d)/.exec(t.toUpperCase());
  if (!m) return [];
  const mes = Number(m[2]);
  let dia = Number(m[3]);
  if (dia > 31 && m[3].includes('7')) dia = Number(m[3].replace(/7/g, '1'));
  if (!(mes >= 1 && mes <= 12 && dia >= 1 && dia <= 31)) return [];
  const leido = Number(m[1].replace(/ /g, '').replace(/Z/g, '2').replace(/O/g, '0'));
  const hoy = hoyISO || new Date().toISOString().slice(0, 10);
  const anioHoy = Number(hoy.slice(0, 4));
  const iso = a => `${a}-${String(mes).padStart(2, '0')}-${String(dia).padStart(2, '0')}`;
  let anio = leido >= anioHoy - 1 && leido <= anioHoy ? leido : anioHoy;
  if (iso(anio) > hoy) anio -= 1;
  const d = new Date(`${iso(anio)}T12:00:00Z`);
  return d.getUTCDate() === dia ? [{ iso: iso(anio) }] : [];
}

// Talonario: "DIA MES AÑO" impreso y la fecha a mano en sus casillas,
// en la misma línea o en la de abajo ("02 08 23"). Si el rótulo va debajo
// de las casillas (recibo de caja menor), la fecha es lo último de la línea
// de arriba que tenga esa forma ("Ciudad Cartago 15 10 2011 No. 001").
const _CASILLAS_FECHA = /\b(?:DIA\s+MES\s+A[NÑ]O|A[NÑ]O\s+MES\s+DIA)\b/;

function _fechaEnCasillas(lineas, k) {
  const m = _CASILLAS_FECHA.exec(lineas[k].n);
  if (!m) return null;
  const alReves = m[0].startsWith('A');
  const arriba = k > 0 && !lineas[k].t.slice(0, m.index).trim()
    ? [...lineas[k - 1].t.matchAll(/(?:^|\s)(\d{1,4}[\s/.-]+\d{1,2}[\s/.-]+\d{1,4})(?![\d.,])/g)].map(x => x[1]) : [];
  for (const t of [lineas[k].t.slice(m.index + m[0].length), lineas[k + 1]?.t ?? '', ...arriba.reverse()]) {
    const p = /^\D{0,3}(\d{1,4})[\s/.-]+(\d{1,2})[\s/.-]+(\d{1,4})\b/.exec(t.trim());
    if (!p) continue;
    const [d, mes, a] = alReves ? [p[3], p[2], p[1]] : [p[1], p[2], p[3]];
    const anio = a.length === 2 ? 2000 + Number(a) : a.length === 4 ? Number(a) : NaN;
    const dia = Number(d);
    const nm = Number(mes);
    if (!(anio > 1999) || nm < 1 || nm > 12 || dia < 1 || dia > new Date(Date.UTC(anio, nm, 0)).getUTCDate()) continue;
    return { iso: `${anio}-${String(nm).padStart(2, '0')}-${String(dia).padStart(2, '0')}`, linea: `${lineas[k].t} ${t.trim()}`.trim() };
  }
  return null;
}

function _fechas(lineas, hoyISO) {
  const fechas = [];
  const vencimientos = [];
  lineas.forEach((l, k) => {
    if (_FECHA_DE_PERIODO.test(l.n)) return;
    const casillas = _fechaEnCasillas(lineas, k);
    if (casillas) { fechas.push({ iso: casillas.iso, linea: casillas.linea, k, rotulo: true, conHora: false, corregida: false }); return; }
    let halladas = buscarFechas(l.t);
    let linea = l.t;
    if (!halladas.length && (_alFinal(l.n, _ROTULO_FECHA) || _alFinal(l.n, _ROTULO_VENCE)) && lineas[k + 1]) {
      halladas = buscarFechas(lineas[k + 1].t);
      linea = `${l.t} ${lineas[k + 1].t}`;
    }
    let corregida = false;
    // "7/12/71" en un tiquete es el final de "2026/12/71", no el 7 de diciembre de 2071.
    if (hoyISO && halladas.length && halladas.every(f => f.iso > _sumarDias(hoyISO, 366)) && buscarHoras(l.t).length) halladas = [];
    if (!halladas.length) {
      halladas = _fechaDeTiquete(l.t, hoyISO);
      corregida = halladas.length > 0;
    }
    if (!halladas.length) return;
    if (_ROTULO_VENCE.test(l.n)) { vencimientos.push({ iso: halladas[0].iso, linea, k }); return; }
    if (_ROTULO_PERIODO.test(l.n) && !/\bFECHA\b/.test(l.n)) return;
    if (_ROTULO_RESOLUCION.test(l.n)) return;
    // La de la compra se imprime con su hora ("2026/12/11 11:53").
    const conHora = buscarHoras(linea).length > 0;
    // "Resolución Dian No. ..." y debajo "Fecha: 2017/11/04": la de la resolución.
    const deResolucion = k > 0 && _ROTULO_RESOLUCION.test(lineas[k - 1].n) && !conHora;
    for (const f of halladas) fechas.push({ iso: f.iso, linea, k, rotulo: _ROTULO_FECHA.test(l.n), conHora, corregida, deResolucion });
  });

  const manana = hoyISO ? _sumarDias(hoyISO, 1) : null;
  // Sin rótulo y a más de un año no es la fecha de una compra: es un año mal leído ("26/12/71").
  if (hoyISO) {
    const lejos = _sumarDias(hoyISO, 366);
    for (let i = fechas.length - 1; i >= 0; i--) if (!fechas[i].rotulo && fechas[i].iso > lejos) fechas.splice(i, 1);
  }
  const haceDosAnios = hoyISO ? _sumarDias(hoyISO, -730) : null;
  const puntos = (f) => (f.rotulo ? 3 : 1) + (f.conHora && !f.rotulo ? 1 : 0) - (manana && f.iso > manana ? 2 : 0) - (haceDosAnios && f.iso < haceDosAnios ? 1 : 0)
    - (f.deResolucion ? 1 : 0);
  let fecha = null;
  if (fechas.length) {
    const mejor = fechas.reduce((a, b) => (puntos(b) > puntos(a) ? b : a));
    const unica = new Set(fechas.map(f => f.iso)).size === 1;
    const futura = manana && mejor.iso > manana;
    const confianza = futura || mejor.corregida ? 'baja' : (puntos(mejor) >= 3 ? 'alta' : ((unica || mejor.conHora) && puntos(mejor) >= 1 ? 'media' : 'baja'));
    fecha = { ..._campo(mejor.iso, confianza, mejor.linea), k: mejor.k };
  }
  const vencimiento = vencimientos.length ? _campo(vencimientos[0].iso, 'media', vencimientos[0].linea) : null;
  return { fecha, vencimiento };
}

function _hora(lineas, fecha) {
  if (fecha) {
    for (const k of [fecha.k, fecha.k + 1]) {
      const h = lineas[k] && buscarHoras(lineas[k].t)[0];
      if (h) return _campo(h, 'media', lineas[k].t);
    }
  }
  for (const l of lineas) {
    if (!/\bHORA\b/.test(l.n)) continue;
    const h = buscarHoras(l.t)[0];
    if (h) return _campo(h, 'media', l.t);
  }
  return null;
}

// ── QUIÉN Y CÓMO ─────────────────────────────────────────────────

const _SUFIJO_EMPRESA = /(?:\bS\.?\s?A\.?\s?S\b\.?|\bS\.\s?A\b\.?|\bSA\b|\bLTDA\b\.?|\bE\.?\s?U\b\.?|\bE\.?\s?S\.?\s?P\b\.?|&\s*CIA\b|\bY\s+CIA\b)/;
const _NO_NOMBRE = /\b(?:NIT|TEL|TELEFONO|CEL|CELULAR|WHATSAPP|DIRECCION|DIR|CALLE|CL|CRA|CARRERA|KR|AV|AVENIDA|DIAGONAL|TRANSVERSAL|KM|LOCAL|BARRIO|FACTURA|FECHA|HORA|NRO|RESOLUCION|REGIMEN|RESPONSABLE|CAJA|CAJERO|CLIENTE|SUCURSAL|PBX|WWW|HTTP|EMAIL|CORREO|GRACIAS|BIENVENIDO|BIENVENIDOS|TIQUETE|TICKET|DOCUMENTO|EQUIVALENTE|ELECTRONICA|ORIGINAL|COPIA)\b|@|\d{3,}/;

/**
 * El pie del programa que imprimió la factura ("Facturación por computador,
 * SISTEMA X, Fulano, NIT ..."): su NIT es el de quien hizo el programa, no
 * el del lugar.
 */
const _PIE_DEL_PROGRAMA = /\b(?:POR\s+COMPUTAD\w*|SOFTWARE|PROVEEDOR\s+TECNOLOGICO|ELABORADO\s+POR|IMPRESO\s+POR|DESARROLLADO\s+POR|GENERADO\s+POR)\b|\bSISTEMA\s+\w+\s+V[.,]?\s?\d/;

/** El NIT aunque el lector cambie una letra del rótulo ("N1T.", "MIT."). */
function _nitFlojo(t) {
  return leerNit(t) ?? leerNit(t.replace(/\b[NM][I1lL|!]\s?T\b/, 'NIT'));
}

/**
 * La línea con el NIT del lugar: el del encabezado. El pie (el programa que
 * imprimió la factura, o la resolución de la DIAN después del total) trae
 * el NIT de otro. -1 si no hay.
 */
/**
 * El NIT del lugar, dudoso si repite el número del NIT del pie: el lector
 * (sobre todo la IA) a veces copia arriba los dígitos del programa
 * ("NIT: 19376915-2" arriba y "Fulano, NIT 19376915-7" abajo).
 */
function _nitDelLugar(lineas, kNit) {
  const nit = kNit >= 0 ? _nitFlojo(lineas[kNit].t) : null;
  if (!nit) return null;
  const delPie = lineas.slice(kNit + 1).map(l => leerNit(l.t)).filter(Boolean);
  return delPie.some(x => x.numero === nit.numero) ? { ...nit, valido: false } : nit;
}

function _lineaDelNit(lineas) {
  const kTotal = lineas.findIndex(l => _ROTULOS_TOTAL.some(([rx]) => rx.test(l.n)));
  const pie = lineas.findIndex((l, k) => _PIE_DEL_PROGRAMA.test(l.n) || (kTotal >= 0 && k > kTotal && _ROTULO_RESOLUCION.test(l.n)));
  const hasta = pie >= 0 ? pie : lineas.length;
  for (let k = 0; k < hasta; k++) if (leerNit(lineas[k].t)) return k;
  // El rótulo dañado en el encabezado, antes del total.
  const encabezado = Math.min(hasta, kTotal >= 0 ? kTotal : 8);
  for (let k = 0; k < encabezado; k++) if (_nitFlojo(lineas[k].t)) return k;
  return -1;
}

/** Más letras sueltas que palabras: lo que el lector sacó de una mancha ("* Factur L E"). */
function _pareceRuido(n) {
  const palabras = n.replace(new RegExp(_SUFIJO_EMPRESA.source, 'g'), ' ').match(/[A-Z]+/g) ?? [];
  const sueltas = palabras.filter(p => p.length === 1).length;
  return sueltas > palabras.filter(p => p.length >= 3).length;
}

/**
 * Las palabras con que empieza el nombre de muchos lugares. Si el lector
 * perdió o cambió una letra ("OTARÍA DÉCIMA"), se devuelve la palabra.
 */
const _PALABRAS_DE_LUGAR = [
  'NOTARÍA', 'DROGUERÍA', 'FARMACIA', 'SUPERMERCADO', 'MINIMERCADO', 'AUTOSERVICIO', 'PANADERÍA', 'FERRETERÍA',
  'PAPELERÍA', 'CARNICERÍA', 'RESTAURANTE', 'CAFETERÍA', 'PELUQUERÍA', 'MISCELÁNEA', 'DISTRIBUIDORA', 'COMERCIALIZADORA',
  'ALMACÉN', 'LAVANDERÍA', 'ÓPTICA', 'LIBRERÍA', 'PIZZERÍA', 'HELADERÍA', 'FRUTERÍA', 'LICORERA', 'ESTACIÓN', 'PARQUEADERO',
];
const _sinTilde = t => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase();

/** ¿Se pasa de `a` a `b` con un cambio, una letra de más o una de menos? */
function _aUnaLetra(a, b) {
  if (a === b || Math.abs(a.length - b.length) > 1) return a === b;
  let i = 0;
  while (i < a.length && i < b.length && a[i] === b[i]) i++;
  if (a.length === b.length) return a.slice(i + 1) === b.slice(i + 1);
  return a.length > b.length ? a.slice(i + 1) === b.slice(i) : a.slice(i) === b.slice(i + 1);
}

// Palabras que acompañan al tipo sin nombrar el lugar ("Pizzería y Comidas Rápidas").
const _TIPO_GENERICO = new Set(['PESCADERIA', 'ASADERO', 'COMIDAS', 'COMIDA', 'RAPIDAS', 'RAPIDA', 'BAR', 'Y', 'DE', 'LA', 'EL']);

/** ¿La línea solo dice qué tipo de lugar es ("Restaurante - Pescadería"), sin un nombre? */
function _soloTipoDeLugar(t) {
  const palabras = _sinTilde(_repararNombre(t)).match(/[A-Z]+/g) ?? [];
  return palabras.length > 0 && palabras.every(p => _TIPO_GENERICO.has(p) || _PALABRAS_DE_LUGAR.some(w => _sinTilde(w) === p));
}

function _repararNombre(t) {
  // "QUIRUEQUIPOS_BD": el guion bajo del logo es un espacio.
  return t.replace(/_+/g, ' ').replace(/[\s,;:"'-]+$/, '').replace(/[A-Za-zÁÉÍÓÚÑáéíóúñ]{5,}/g, (p) => {
    const sin = _sinTilde(p);
    const buena = _PALABRAS_DE_LUGAR.find(w => _aUnaLetra(sin, _sinTilde(w)));
    return buena && _sinTilde(buena) !== sin ? buena : p;
  });
}

// Lo impreso en un talonario de papelería ("FORMA MULTIUSOS", "CUENTA DE
// COBRO", "REMISIÓN", "PEDIDO"): no dice de qué lugar es.
const _PALABRAS_DE_TALONARIO = new Set(['FORMA', 'FORMATO', 'MULTIUSOS', 'MULTIUSO', 'CUENTA', 'DE', 'COBRO', 'REMISION', 'PEDIDO',
  'COTIZACION', 'ORDEN', 'COMPRA', 'RECIBO', 'CAJA', 'COMPROBANTE', 'EGRESO', 'INGRESO', 'VALE', 'NOTA', 'CONTADO', 'CREDITO', 'Y']);

function _deTalonarioGenerico(n) {
  const palabras = _sinTilde(n).match(/[A-Z]+/g) ?? [];
  return palabras.length > 0 && palabras.every(p => _PALABRAS_DE_TALONARIO.has(p));
}

function _establecimiento(lineas, kNit = lineas.findIndex(l => leerNit(l.t))) {
  const limite = Math.min(lineas.length, kNit >= 0 ? kNit + 1 : 6, 8);
  const candidatos = [];
  for (let k = 0; k < limite; k++) {
    const l = lineas[k];
    const letras = (l.t.match(/[A-Za-zÁÉÍÓÚÑáéíóúñ]/g) ?? []).length;
    const visibles = l.t.replace(/\s/g, '').length;
    if (letras < 4 || letras / visibles < 0.7 || _NO_NOMBRE.test(l.n) || /\bFACTUR/.test(l.n) || _pareceRuido(l.n) || _deTalonarioGenerico(l.n)) continue;
    candidatos.push({ l, k });
  }
  if (!candidatos.length) return { establecimiento: null, marcaId: null };
  for (const { l } of candidatos) {
    const marca = resolverMarca(l.t);
    if (marca) return { establecimiento: _campo(marca.nombre ?? marca.id, 'alta', l.t), marcaId: marca.id ?? null };
  }
  const conSufijo = candidatos.find(({ l }) => _SUFIJO_EMPRESA.test(l.n));
  if (conSufijo) return { establecimiento: _campo(_repararNombre(conSufijo.l.t), 'alta', conSufijo.l.t), marcaId: null };
  // "NOTARÍA DÉCIMA" arriba y el nombre del dueño antes del NIT: manda el
  // nombre que dice qué es el lugar.
  // Si varias líneas dicen qué es el lugar, la que empieza con esa palabra:
  // las otras suelen traer pegado un pedazo del logo ("AÑA ; Pizzería").
  const tipoEn = (t) => { const s = _sinTilde(_repararNombre(t)); return Math.min(..._PALABRAS_DE_LUGAR.map(w => s.indexOf(_sinTilde(w))).filter(i => i >= 0)); };
  const conTipo = candidatos.filter(({ l }) => tipoEn(l.t) < Infinity).sort((a, b) => (tipoEn(a.l.t) > 0) - (tipoEn(b.l.t) > 0))[0];
  if (conTipo) {
    // "Cañaflecha" y abajo "Restaurante - Pescadería": la línea del tipo
    // solo dice qué es; el nombre propio va justo encima.
    const nombre = _soloTipoDeLugar(conTipo.l.t) && candidatos.find(({ l, k }) => k === conTipo.k - 1
      && !_PALABRAS_DE_LUGAR.some(w => _sinTilde(l.t).includes(_sinTilde(w))) && l.t.trim().split(/\s+/).length <= 3);
    const elegido = nombre || conTipo;
    return { establecimiento: _campo(_repararNombre(elegido.l.t), 'media', elegido.l.t), marcaId: null };
  }
  // Una sola palabra en la primera línea es la marca del logo ("QUIRUEQUIPOS_BD"):
  // manda sobre el nombre del dueño que va junto al NIT.
  const marca = candidatos.find(({ k, l }) => k === 0 && l.t.trim().split(/\s+/).length === 1);
  if (marca && kNit > 1) return { establecimiento: _campo(_repararNombre(marca.l.t), 'media', marca.l.t), marcaId: null };
  const antesDelNit = candidatos.find(({ k }) => k === kNit - 1);
  if (antesDelNit) return { establecimiento: _campo(_repararNombre(antesDelNit.l.t), 'media', antesDelNit.l.t), marcaId: null };
  return { establecimiento: _campo(_repararNombre(candidatos[0].l.t), 'baja', candidatos[0].l.t), marcaId: null };
}

/** Las clases de empresa que mandan una cuenta cada mes: las de los gastos fijos de Agenda. */
const _CLASES_QUE_COBRAN = new Set(Object.values(TAGS_CATEGORIA_AGENDA).flat());

/**
 * LEC.6a: en una cuenta el nombre de la empresa no siempre va arriba (el
 * texto de un PDF sale en el orden de sus columnas) y la razón social no es
 * el nombre que la gente conoce ("COMCEL S.A." es Claro). Se busca en todo
 * el documento la empresa conocida que manda cuentas y que más se nombra.
 */
function _empresaQueCobra(lineas) {
  const cuenta = new Map();
  for (const l of lineas) {
    const marca = resolverMarca(l.t);
    if (!marca?.categorias?.some(c => _CLASES_QUE_COBRAN.has(c))) continue;
    const previo = cuenta.get(marca.id);
    cuenta.set(marca.id, { marca, n: (previo?.n ?? 0) + 1, l0: previo?.l0 ?? l });
  }
  // Su nombre sale varias veces (encabezado, canales, pie); una mención
  // suelta puede ser otra cosa ("claro" también es una palabra).
  const mejor = [...cuenta.values()].filter(c => c.n >= 2).sort((a, b) => b.n - a.n)[0];
  return mejor ? { establecimiento: _campo(mejor.marca.nombre ?? mejor.marca.id, 'alta', mejor.l0.t), marcaId: mejor.marca.id } : null;
}

const _RX_NUMERO = /\b(?:FACTURA|FACT|TIQUETE|TICKET|RECIBO|DOCUMENTO|REMISION|ORDEN|PEDIDO|TRANSACCION)\b[^:\n]*?(?:\bNO\b|\bNRO\b|\bNUMERO\b|N°|Nº|#|:)\.?\s*:?\s*([A-Z]{0,6}-?\d[\d-]{2,})/;
const _RX_NUMERO_SOLO = /^(?:NO|NRO|N°|Nº|NUMERO)\.?\s*:?\s*([A-Z]{0,6}-?\d[\d-]{2,})\b/;

// Talonario impreso: "FACTURA DE VENTA" en una línea y "No. 0309" en la
// de abajo, al lado de los teléfonos.
const _RX_FACTURA_SOLA = /\bFACTURA\s+DE\s+VENTA\b/;
const _RX_NUMERO_SUELTO = /(?:^|\s)(?:NO|NRO|N°|Nº)\.?\s*:?\s*(\d{3,8})\b/;

function _numero(lineas) {
  for (const l of lineas) {
    const m = _RX_NUMERO.exec(l.n) ?? _RX_NUMERO_SOLO.exec(l.n);
    if (m) return _campo(m[1], 'media', l.t);
  }
  const k = lineas.findIndex(l => _RX_FACTURA_SOLA.test(l.n));
  for (const l of k >= 0 ? lineas.slice(k + 1, k + 3) : []) {
    // "No. 0309" al lado de otros datos, o el número solo en su línea ("3777").
    const m = _RX_NUMERO_SUELTO.exec(l.n) ?? /^\s*(\d{3,8})\s*$/.exec(l.n);
    if (m) return _campo(m[1], 'baja', l.t);
  }
  return null;
}

const _MEDIOS = [
  ['tarjeta-debito', /\b(?:TARJETA\s+(?:DE\s+)?DEBITO|T\.?\s?DEBITO|DEBITO|VISA\s+ELECTRON|MAESTRO)\b/],
  ['tarjeta-credito', /\b(?:TARJETA\s+(?:DE\s+)?CREDITO|T\.?\s?CREDITO)\b/],
  ['nequi', /\bNEQUI\b/],
  ['daviplata', /\bDAVIPLATA\b/],
  ['pse', /\bPSE\b/],
  ['bre-b', /\bBRE\s?-?\s?B\b/],
  ['transferencia', /\bTRANSFERENCIA\b/],
  ['tarjeta', /\b(?:TARJETA|DATAFONO|REDEBAN|CREDIBANCO|VISA|MASTERCARD|MASTER\s+CARD|AMEX|DINERS)\b/],
  ['efectivo', /\bEFECTIVO\b/],
];
const _ROTULO_MEDIO = /\b(?:FORMA|MEDIO|METODO|TIPO)\s+DE\s+PAGO\b|\bPAGO\s+CON\b|\bPAGADO\s+CON\b/;

function _medioPago(lineas) {
  for (let k = 0; k < lineas.length; k++) {
    if (!_ROTULO_MEDIO.test(lineas[k].n)) continue;
    const zona = `${lineas[k].n} ${lineas[k + 1]?.n ?? ''}`;
    const medio = _MEDIOS.find(([, rx]) => rx.test(zona));
    if (medio) return _campo(medio[0], 'alta', lineas[k].t);
  }
  for (const [clave, rx] of _MEDIOS) {
    const l = lineas.find(x => rx.test(x.n));
    if (l) return _campo(clave, 'media', l.t);
  }
  return null;
}

function _moneda(n) {
  if (/\b(?:USD|US\$|U\$S|DOLARES)\b|US\$/.test(n)) return 'USD';
  // Un "€" suelto suele ser una C o una E mal leída ("1,200 C"): hacen falta dos.
  if (/\bEUR\b|\bEUROS\b/.test(n) || (n.match(/€/g) ?? []).length >= 2) return 'EUR';
  if (/\$|\bCOP\b|\bPESOS\b/.test(n)) return 'COP';
  return null;
}

// ── COMPROBANTES DE TRANSFERENCIA ────────────────────────────────

const _ROTULOS_COMPROBANTE = {
  destinatario: /^(?:PARA|DESTINATARIO|BENEFICIARIO|A NOMBRE DE|ENVIASTE A|NOMBRE DEL DESTINATARIO)\b/,
  cuentaOrigen: /\b(?:PRODUCTO|CUENTA)\s+(?:DE\s+)?ORIGEN\b|^DESDE\b/,
  cuentaDestino: /\b(?:PRODUCTO|CUENTA)\s+(?:DE\s+)?DESTINO\b|\bNUMERO\s+(?:CELULAR|NEQUI|DE\s+CELULAR)\b|^LLAVE\b|^HACIA\b/,
  banco: /\bBANCO\s+(?:DE\s+)?(?:DESTINO|RECEPTOR)\b|^ENTIDAD(?:\s+DESTINO)?\b/,
  concepto: /^(?:DESCRIPCION|CONCEPTO|MOTIVO|MENSAJE|DETALLE|NOTA)\b/,
  referencia: /\b(?:REFERENCIA(?:\s+DE\s+PAGO)?|REF|CUS|NUMERO\s+DE\s+APROBACION|CODIGO\s+DE\s+APROBACION)\b/,
  contrato: /\b(?:CUENTA\s+)?CONTRATO\b|\bNIC\b/,
  numero: /\bCOMPROBANTE(?:\s+(?:NO|NRO|NUMERO|N°))?\b\.?/,
};
const _ES_ROTULO = new RegExp(
  `^(?:${[..._ROTULOS_TOTAL.map(([rx]) => rx.source), ...Object.values(_ROTULOS_COMPROBANTE).map(rx => rx.source.replace(/^\^/, '')), 'FECHA', 'HORA', 'DISPONIBLE', 'COSTO', 'SALDO'].join('|')})\\s*\\.?\\s*$`,
);

function _textoDe(lineas, rx, confianza = 'media') {
  const v = _valorDeRotulo(lineas, rx);
  return v ? _campo(v.texto, confianza, v.linea) : null;
}

/** En una cuenta de servicios manda la referencia de pago; el contrato, solo si no hay otra. */
function _referencia(lineas) {
  // LEC.6a: una referencia trae números; "de Condiciones Uniformes" no es una.
  const conNumero = c => (c && /\d{4,}/.test(c.valor.replace(/[\s.-]/g, '')) ? c : null);
  return conNumero(_textoDe(lineas, /\bREFERENCIA\s+DE\s+PAGO\b/))
    ?? conNumero(_textoDe(lineas, _ROTULOS_COMPROBANTE.referencia))
    ?? conNumero(_textoDe(lineas, _ROTULOS_COMPROBANTE.contrato));
}

/**
 * LEC.6a: con código de barras, la referencia impresa si el código la
 * confirma (es la corta que pide el banco); si no, la del código.
 */
function _referenciaConCodigo(lineas, recaudo) {
  const impresa = _referencia(lineas);
  const digitos = impresa?.valor.replace(/\D/g, '') ?? '';
  if (digitos.length >= 4 && recaudo.referencia.includes(digitos)) return _campo(impresa.valor, 'alta', impresa.linea);
  return _campo(recaudo.referencia, 'alta', 'Código de barras de pago');
}

function _banco(lineas) {
  const rotulado = _textoDe(lineas, _ROTULOS_COMPROBANTE.banco);
  if (rotulado) return rotulado;
  for (const l of lineas.slice(0, 3)) {
    const marca = resolverMarca(l.t);
    if (marca && !marca.nombre) return _campo(marca.id, 'media', l.t);
  }
  return null;
}

// ── QR DE LA FACTURA ELECTRÓNICA ─────────────────────────────────

/**
 * Lee el QR de una factura electrónica. La Resolución DIAN 165 de 2023 solo
 * asegura la dirección de consulta con el CUFE; los campos NumFac, FecFac,
 * HorFac, NitFac, ValIva y ValTolFac se toman si vienen (ADR 228 D4).
 *
 * @param {string|null} texto
 * @returns {{ cufe: string|null, numero: string|null, fecha: string|null, hora: string|null,
 *             nit: string|null, total: number|null, iva: number|null }|null}
 */
export function leerQrDian(texto) {
  const s = String(texto ?? '');
  if (!s.trim()) return null;
  const dato = (clave) => new RegExp(`(?:^|[\\s;,])${clave}\\s*[:=]\\s*([^\\s;,]+)`, 'i').exec(s)?.[1] ?? null;
  const cufe = dato('CUFE') ?? dato('CUDE') ?? /documentkey=([0-9a-f]{40,})/i.exec(s)?.[1] ?? null;
  const total = dato('ValTolFac') ?? dato('ValTotFac');
  const iva = dato('ValIva');
  const qr = {
    cufe: cufe ? cufe.toLowerCase() : null,
    numero: dato('NumFac'),
    fecha: dato('FecFac') ? leerFecha(dato('FecFac')) : null,
    hora: dato('HorFac')?.slice(0, 5) ?? null,
    nit: dato('NitFac'),
    total: total ? leerMonto(total) : null,
    iva: iva ? leerMonto(iva) : null,
  };
  return Object.values(qr).some(v => v != null) ? qr : null;
}

// ── CÓDIGO DE BARRAS DE RECAUDO (LEC.6a) ─────────────────────────

/**
 * La línea legible del código de barras con que se paga una cuenta de
 * servicios en Colombia (GS1-128 de recaudo): "(415)" la empresa, "(8020)"
 * la referencia de pago, "(3900)" el valor en pesos sin decimales y "(96)"
 * la fecha límite (AAAAMMDD). Es lo que lee el cajero: si está, manda sobre
 * el texto. null si no está entero.
 * @param {string} texto
 * @returns {{ empresa: string, referencia: string, total: number, vencimiento: string|null }|null}
 */
export function leerCodigoDeRecaudo(texto) {
  const s = String(texto ?? '').replace(/\s+/g, '');
  const m = /\(415\)(\d{13})\(8020\)(\d{1,24})\(3900\)(\d{1,14})(?:\(96\)(\d{8}))?/.exec(s);
  if (!m) return null;
  const total = Number(m[3]);
  if (!(total > 0)) return null;
  let vencimiento = null;
  if (m[4]) {
    const iso = `${m[4].slice(0, 4)}-${m[4].slice(4, 6)}-${m[4].slice(6, 8)}`;
    const d = new Date(`${iso}T12:00:00Z`);
    if (!Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === iso) vencimiento = iso;
  }
  return { empresa: m[1], referencia: m[2], total, vencimiento };
}

// ── TODO JUNTO ───────────────────────────────────────────────────

const _VACIO = Object.freeze({
  total: null, subtotal: null, impuestos: [], propina: null, entregado: null, cambio: null, productos: [],
  fecha: null, hora: null, vencimiento: null, establecimiento: null, marcaId: null,
  nit: null, numero: null, referencia: null, medioPago: null,
  destinatario: null, cuentaOrigen: null, cuentaDestino: null, banco: null, concepto: null,
  moneda: null, cufe: null,
});

/**
 * Lo que dice un documento leído.
 *
 * @param {{ texto: string, qr?: string|null, fuente?: string, hoy?: string }} d
 *   `fuente` es la de la lectura (`pdf-texto` sube la confianza: no hay errores
 *   de lectura); `hoy` (`YYYY-MM-DD`) sirve para dudar de una fecha futura.
 * @returns {Interpretacion}
 */
export function interpretarDocumento({ texto, qr = null, fuente = '', hoy = '' }) {
  const lineas = _lineas(texto);
  const todo = lineas.map(l => l.n).join('\n');
  let tipo = lineas.length ? _tipo(todo) : 'desconocido';
  const datosQr = leerQrDian(qr);
  // Un código de recaudo es una cuenta por pagar, diga lo que diga el resto.
  const recaudo = leerCodigoDeRecaudo(texto);
  if (recaudo) tipo = 'cuenta';
  if (tipo === 'contrato' || !lineas.length) return { tipo, ..._VACIO, impuestos: [], productos: [] };

  const subtotal = _subtotal(lineas);
  const impuestos = _impuestos(lineas);
  const propina = _propina(lineas);
  // Las líneas de una cuenta de servicios (consumos, cargos fijos, subsidios,
  // intereses) ayudan a confirmar el total, pero no se muestran como
  // productos: la cuenta se paga entera (LEC.6a).
  const lineasConValor = tipo === 'comprobante' ? [] : _productos(lineas);
  const productos = tipo === 'cuenta' ? [] : lineasConValor;
  let total = _total(lineas, { subtotal, impuestos, propina, productos: lineasConValor, qr: datosQr, fuente, tipo });
  if (tipo === 'recibo' || tipo === 'desconocido') total = _totalConLaBaseExenta(_totalConEfectivo(total, lineas), lineas, impuestos);
  if (recaudo && (!total || total.valor !== recaudo.total)) {
    const alternativas = total ? [total.valor, ...total.alternativas].slice(0, 3) : [];
    total = { ..._campo(recaudo.total, 'alta', 'Código de barras de pago'), alternativas };
  }
  if (datosQr?.total != null && (!total || !_cuadra(datosQr.total, total.valor))) {
    const alternativas = total ? [total.valor, ...total.alternativas].slice(0, 3) : [];
    total = { ..._campo(datosQr.total, 'alta', 'Código QR de la factura'), alternativas };
  }
  // Un total sin más señales: lo más probable es una compra.
  if (tipo === 'desconocido' && total) tipo = 'recibo';
  // LEC.7: el efectivo entregado y el cambio, solo en una compra.
  const { entregado, cambio } = tipo === 'recibo' ? _entregadoYCambio(lineas, total) : { entregado: null, cambio: null };

  const { fecha: fechaHallada, vencimiento } = _fechas(lineas, hoy);
  let fecha = fechaHallada ? _campo(fechaHallada.valor, fechaHallada.confianza, fechaHallada.linea) : null;
  if (datosQr?.fecha && (!fecha || fecha.valor !== datosQr.fecha)) fecha = _campo(datosQr.fecha, 'alta', 'Código QR de la factura');
  const hora = _hora(lineas, fechaHallada) ?? (datosQr?.hora ? _campo(datosQr.hora, 'alta', 'Código QR de la factura') : null);

  const kNit = _lineaDelNit(lineas);
  const nit = _nitDelLugar(lineas, kNit);
  const comprobante = tipo === 'comprobante';
  let { establecimiento, marcaId } = comprobante ? { establecimiento: null, marcaId: null } : _establecimiento(lineas, kNit);
  if (tipo === 'cuenta' && !marcaId) ({ establecimiento, marcaId } = _empresaQueCobra(lineas) ?? { establecimiento, marcaId });
  const numero = comprobante ? _textoDe(lineas, _ROTULOS_COMPROBANTE.numero) : (_numero(lineas) ?? (datosQr?.numero ? _campo(datosQr.numero, 'alta', 'Código QR de la factura') : null));

  return {
    tipo,
    total,
    subtotal,
    // Un impuesto no llega al total: si lo iguala, era otra línea mal leída.
    impuestos: total ? impuestos.filter(i => i.valor < total.valor) : impuestos,
    propina,
    entregado,
    cambio,
    productos,
    fecha,
    hora,
    vencimiento: tipo !== 'cuenta' ? null
      : (recaudo?.vencimiento ? _campo(recaudo.vencimiento, 'alta', 'Código de barras de pago') : vencimiento),
    establecimiento,
    marcaId,
    nit,
    numero,
    referencia: tipo === 'recibo' ? null
      : (recaudo ? _referenciaConCodigo(lineas, recaudo) : _referencia(lineas)),
    medioPago: comprobante || tipo === 'cuenta' ? null : _medioPago(lineas),
    destinatario: comprobante ? _textoDe(lineas, _ROTULOS_COMPROBANTE.destinatario) : null,
    cuentaOrigen: comprobante ? _textoDe(lineas, _ROTULOS_COMPROBANTE.cuentaOrigen) : null,
    cuentaDestino: comprobante ? _textoDe(lineas, _ROTULOS_COMPROBANTE.cuentaDestino) : null,
    banco: comprobante ? _banco(lineas) : null,
    concepto: comprobante ? _textoDe(lineas, _ROTULOS_COMPROBANTE.concepto) : null,
    moneda: _moneda(todo),
    cufe: datosQr?.cufe ?? null,
  };
}

// ── DEL DOCUMENTO AL GASTO (LEC.4) ───────────────────────────────

/**
 * La categoría de gasto que el propio documento dice, por el nombre del
 * lugar ("DROGUERIA...", "ESTACION DE SERVICIO...") o por la empresa de
 * servicios. Sin una de estas palabras, null: la persona la elige.
 */
const _CATEGORIA_POR_LUGAR = [
  [/\b(?:DROGUERIAS?|FARMACIAS?)\b/, 'Salud'],
  [/\b(?:SUPERMERCADOS?|HIPERMERCADO|MINIMERCADO|MERCADO|AUTOSERVICIO)\b/, 'Mercado'],
  [/\b(?:EDS|ESTACION DE SERVICIO|GASOLINERA|COMBUSTIBLES?)\b/, 'Carro o moto'],
  [/\b(?:RESTAURANTE|ASADERO|PIZZERIA)\b/, 'Restaurantes'],
  [/\b(?:E\.?\s?S\.?\s?P|ENERGIA|ACUEDUCTO|ALCANTARILLADO|GAS NATURAL)\b/, 'Servicios públicos'],
];

function _categoriaDelLugar(interp) {
  if (marcaPorId(interp.marcaId)?.categorias?.includes('servicios')) return 'Servicios públicos';
  const lugar = interp.establecimiento;
  if (!lugar || lugar.confianza === 'baja') return null;
  const n = _rotulo(lugar.valor);
  return _CATEGORIA_POR_LUGAR.find(([re]) => re.test(n))?.[1] ?? null;
}

const _DATOS_MONTO = new Set(['total', 'subtotal', 'propina', 'entregado', 'cambio']);
const _DATOS_FECHA = new Set(['fecha', 'vencimiento']);
const _DATOS_TEXTO = new Set(['establecimiento', 'numero', 'referencia', 'destinatario', 'cuentaOrigen', 'cuentaDestino', 'banco', 'concepto']);

/**
 * La persona cambió un dato en la colilla: lo que escribió manda, con
 * confianza alta. Vacío borra el dato. Un monto o una fecha que no se
 * entienden dejan el dato como estaba (devuelve null).
 *
 * @param {Interpretacion} interp
 * @param {string} campo
 * @param {string} texto Lo escrito en la casilla.
 * @returns {Interpretacion|null} Una copia con el dato cambiado, o null si no se entendió.
 */
export function cambiarDato(interp, campo, texto) {
  if (!interp) return null;
  const t = String(texto ?? '').trim();
  const tuyo = v => ({ valor: v, confianza: 'alta', linea: 'Lo escribiste tú' });
  if (campo === 'nit') {
    if (!t) return { ...interp, nit: null };
    const nit = leerNit(`NIT ${t}`);
    return nit ? { ...interp, nit } : null;
  }
  if (_DATOS_MONTO.has(campo)) {
    if (!t) return { ...interp, [campo]: null };
    const v = leerMonto(t);
    if (!(v > 0)) return null;
    return { ...interp, [campo]: campo === 'total' ? { ...tuyo(v), alternativas: [] } : tuyo(v) };
  }
  if (_DATOS_FECHA.has(campo)) {
    if (!t) return { ...interp, [campo]: null, ...(campo === 'fecha' ? { hora: null } : {}) };
    return /^\d{4}-\d{2}-\d{2}$/.test(t) ? { ...interp, [campo]: tuyo(t) } : null;
  }
  if (_DATOS_TEXTO.has(campo)) {
    const cambio = { ...interp, [campo]: t ? tuyo(t.slice(0, 120)) : null };
    // El lugar escrito ya no es la marca que Finko reconoció.
    return campo === 'establecimiento' ? { ...cambio, marcaId: null } : cambio;
  }
  return null;
}

/**
 * Lo que el formulario de gasto recibe de un documento (LEC.4, ADR 228 D9).
 * Solo lo que el documento dice: el total, la fecha (no una futura ni una
 * dudosa), una nota con el lugar (o, en una transferencia, el concepto o para
 * quién) y la categoría si el lugar la nombra. `revisarMonto` pide que el
 * formulario empiece por el monto cuando el total no está confirmado.
 *
 * @param {Interpretacion|null} interp
 * @param {string} [hoy] ISO.
 * @returns {{ monto: number, fecha: string|null, nota: string, categoria: string|null, revisarMonto: boolean, cambio: number|null }|null}
 *   null sin total, en un contrato o con otra moneda (Finko lleva pesos).
 */
export function propuestaDeGasto(interp, hoy = '') {
  if (!interp?.total || interp.tipo === 'contrato') return null;
  if (interp.moneda && interp.moneda !== 'COP') return null;
  const f = interp.fecha;
  // LEC.6a: la fecha de una cuenta de servicios es la de su expedición; el
  // pago es el día que se paga (hoy, en el formulario).
  const fecha = interp.tipo !== 'cuenta' && f && f.confianza !== 'baja' && (!hoy || f.valor <= hoy) ? f.valor : null;
  const segura = c => (c && c.confianza !== 'baja' ? c.valor : '');
  const nota = interp.tipo === 'comprobante'
    ? (segura(interp.concepto) || (segura(interp.destinatario) && `Para ${segura(interp.destinatario)}`))
    : segura(interp.establecimiento);
  return {
    monto: interp.total.valor,
    fecha,
    nota: String(nota ?? '').slice(0, 60).trim(),
    categoria: interp.tipo === 'comprobante' ? null : _categoriaDelLugar(interp),
    revisarMonto: interp.total.confianza !== 'alta',
    // LEC.7: el cambio que se puede pasar a otra cuenta después del gasto.
    cambio: interp.cambio?.valor > 0 ? interp.cambio.valor : null,
    compra: _compraDelRecibo(interp, segura),
  };
}

/**
 * ADR 258 D3: lo que la factura del gasto muestra del recibo: la hora, con
 * cuánto se pagó en efectivo, el número de la factura y el NIT del lugar.
 * Solo lo seguro; lo demás queda en el documento guardado.
 * @param {Interpretacion} interp
 * @param {(c: Campo|null) => any} segura
 * @returns {{ negocio?: string, hora?: string, pagaste?: number, factura?: string, nit?: string }}
 */
function _compraDelRecibo(interp, segura) {
  const compra = {};
  const hora = segura(interp.hora);
  if (/^\d{2}:\d{2}$/.test(hora)) compra.hora = hora;
  const total = interp.total.valor;
  const pagaste = Number(segura(interp.entregado)) || (Number(segura(interp.cambio)) > 0 ? total + Number(interp.cambio.valor) : 0);
  if (pagaste >= total && pagaste > 0) compra.pagaste = pagaste;
  if (interp.tipo !== 'comprobante') {
    // ADR 262: el negocio, la entidad o la empresa, arriba en la factura.
    const negocio = String(segura(interp.establecimiento) ?? '').replace(/\s+/g, ' ').trim().slice(0, 60);
    if (negocio) compra.negocio = negocio;
    const factura = String(segura(interp.numero) ?? '').trim().slice(0, 40);
    if (factura) compra.factura = factura;
  }
  const nit = interp.nit;
  if (nit?.numero && nit.valido !== false) compra.nit = nit.dv ? `${nit.numero}-${nit.dv}` : nit.numero;
  return compra;
}
