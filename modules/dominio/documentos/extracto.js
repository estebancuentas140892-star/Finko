/**
 * documentos/extracto.js - lee el extracto que se descarga del banco (ADR 264).
 *
 * La persona elige el PDF del extracto en el lector (el mismo botón "Elegir
 * imagen o PDF") y Finko reconoce que no es un recibo: es una tabla de
 * movimientos. `leerExtracto()` saca cada movimiento con su fecha, lo que dice
 * el banco, el valor y el saldo que quedó. Funciona con reglas, sin IA y sin
 * internet: nada sale del teléfono.
 *
 * Cómo sabe que leyó bien: cada fila trae el saldo después del movimiento, así
 * que el saldo de una fila menos el de la anterior tiene que dar el valor. Si
 * todas las filas cuadran (y el saldo final es el que dice el resumen), el
 * extracto `cuadra`. Esa misma resta dice si el dinero entró o salió, aunque
 * el banco no le ponga signo al valor.
 *
 * Funciones puras, sin DOM ni estado. Reciben las filas de `filasDeTextoPdf()`
 * (motor.js): cada fila es una lista de trozos de texto con su `x`.
 */

import { normalizarRotulo } from '../../infra/lector-pesos.js';
import { BANCOS_CO } from '../../core/constants.js';
import { categoriaDelComercio, comercioSinCiudad } from './mensajes.js';

/** @typedef {{ texto: string, x: number }} Trozo */

/**
 * @typedef {Object} MovimientoExtracto
 * @property {number} n           Posición en el extracto (desde 0).
 * @property {string} fecha       ISO.
 * @property {string} detalle     Lo que dice el banco, completo.
 * @property {string} nombre      Lo que se muestra y se anota ("Adobe", "Nómina de Acme").
 * @property {number} monto       Pesos, sin signo y sin centavos.
 * @property {'sale'|'entra'} sentido
 * @property {'compra'|'costo'|'deuda'|'transferencia'|'ahorro'|'ingreso'} clase
 * @property {string|null} categoria  De gasto o de ingreso, según el sentido.
 * @property {number|null} saldo  El saldo que quedó, si el extracto lo trae.
 */

/**
 * @typedef {Object} Extracto
 * @property {string|null} banco      Id de `BANCOS_CO` ("Banco de Bogotá").
 * @property {string|null} cuenta     Los últimos 4 dígitos de la cuenta.
 * @property {string} desde           ISO: la fecha del primer movimiento.
 * @property {string} hasta           ISO: la del último.
 * @property {number|null} saldoInicial
 * @property {number|null} saldoFinal
 * @property {boolean} cuadra         Todos los saldos dan con los valores.
 * @property {MovimientoExtracto[]} movimientos  Del más viejo al más nuevo.
 */

/** Por debajo de esto no es un extracto: un recibo puede traer dos o tres fechas con valor. */
const MIN_MOVIMIENTOS = 3;

const _MESES = { ENE: 1, FEB: 2, MAR: 3, ABR: 4, MAY: 5, JUN: 6, JUL: 7, AGO: 8, SEP: 9, SET: 9, OCT: 10, NOV: 11, DIC: 12 };

/** Una fecha al inicio de un trozo: "15/10", "15/10/2024", "2024-10-15", "15 OCT", "15-OCT-2024". */
const _RX_FECHA = /^(?:(\d{4})-(\d{1,2})-(\d{1,2})|(\d{1,2})[/-](\d{1,2})(?:[/-](\d{2,4}))?|(\d{1,2})[\s/-]([A-Z]{3})[A-Z]*\.?(?:[\s/-](\d{2,4}))?)(?:\s+(.*))?$/i;

/** Un valor en pesos: con separador de miles o con centavos, y signo opcional. */
const _RX_VALOR = /^(-)?\s?\$?\s?(-)?\s?(\d{1,3}(?:[.,]\d{3})+(?:[.,]\d{1,2})?|\d+[.,]\d{2})\s?(-|CR|DB)?$/i;

/** El código de la transacción que algunos bancos ponen antes del detalle ("0592", "GT01"). */
const _RX_CODIGO = /^(?=[A-Z]*\d)[A-Z0-9]{2,5}$/i;

/** Rótulos del resumen del extracto. */
const _RX_SALDO_INICIAL = /\bSALDO\s+(?:INICIAL|ANTERIOR)\b/;
const _RX_SALDO_FINAL = /\b(?:SALDO\s+(?:FINAL|ACTUAL|A LA FECHA)|NUEVO\s+SALDO)\b/;

/** El texto que dice que el documento es un extracto o una lista de movimientos. */
const _RX_ES_EXTRACTO = /\b(?:EXTRACTO|MOVIMIENTOS?|ESTADO DE CUENTA|SALDO)\b/;

/**
 * Lee un valor de un trozo del extracto. Acepta "1,269,002.46" (como lo
 * escriben varios bancos), "1.269.002,46", "$ 45.900" y el signo antes o
 * después ("-85,369.00", "85.369,00-", "85.369,00 DB").
 *
 * @param {string} texto
 * @returns {number|null} Con signo; null si no es un valor.
 */
export function valorDelExtracto(texto) {
  const m = String(texto ?? '').trim().match(_RX_VALOR);
  if (!m) return null;
  const [, menos1, menos2, cifra, sufijo] = m;
  const decimales = cifra.match(/[.,](\d{1,2})$/);
  const entero = (decimales ? cifra.slice(0, -decimales[0].length) : cifra).replace(/[.,]/g, '');
  const valor = Number(entero) + (decimales ? Number(`0.${decimales[1]}`) : 0);
  if (!Number.isFinite(valor)) return null;
  const negativo = Boolean(menos1 || menos2 || sufijo === '-' || /^DB$/i.test(sufijo ?? ''));
  return negativo ? -valor : valor;
}

/** La fecha de un trozo: { dia, mes, anio|null, resto }, o null. */
function _fecha(texto) {
  const m = String(texto ?? '').trim().match(_RX_FECHA);
  if (!m) return null;
  let dia, mes, anio = null;
  if (m[1]) { anio = Number(m[1]); mes = Number(m[2]); dia = Number(m[3]); }
  else if (m[4]) { dia = Number(m[4]); mes = Number(m[5]); anio = m[6] ? Number(m[6]) : null; }
  else {
    dia = Number(m[7]);
    mes = _MESES[m[8].toUpperCase().slice(0, 3)];
    anio = m[9] ? Number(m[9]) : null;
  }
  if (anio != null && anio < 100) anio += 2000;
  if (!mes || mes < 1 || mes > 12 || dia < 1 || dia > 31) return null;
  return { dia, mes, anio, resto: (m[10] ?? '').trim() };
}

/** Une los trozos de una fila en una línea. */
const _linea = (fila) => fila.map(t => t.texto).join(' ').replace(/\s+/g, ' ').trim();

/** El primer valor de una línea del resumen ("Saldo Inicial: 85,712.38"). */
function _valorDeRotulo(filas, rx) {
  for (const fila of filas) {
    const n = normalizarRotulo(_linea(fila));
    if (!rx.test(n)) continue;
    for (const t of fila) {
      const v = valorDelExtracto(t.texto.replace(/^.*:\s*/, ''));
      if (v != null) return v;
    }
  }
  return null;
}

/**
 * Una fila de movimiento: la fecha en uno de sus dos primeros trozos (el
 * primero puede ser un sello del margen, como "VIGILADO") y al menos un valor
 * después. El último valor es el saldo cuando hay dos o más.
 */
function _movimiento(fila) {
  for (let i = 0; i < Math.min(2, fila.length); i++) {
    const fecha = _fecha(fila[i].texto);
    if (!fecha) continue;
    const resto = fila.slice(i + 1);
    if (fecha.resto) resto.unshift({ texto: fecha.resto, x: fila[i].x + 1 });
    const valores = [];
    resto.forEach((t, j) => {
      const v = valorDelExtracto(t.texto);
      if (v != null) valores.push({ j, v });
    });
    if (!valores.length) return null;
    const antes = resto.slice(0, valores[0].j);
    // El detalle: el primer trozo con letras que no es el código de la transacción.
    const k = antes.findIndex(t => /\p{L}{2}/u.test(t.texto) && !_RX_CODIGO.test(t.texto));
    if (k < 0) return null;
    const montos = valores.map(x => x.v);
    let valor, saldo = null, columna = null;
    if (montos.length === 1) valor = montos[0];
    else {
      saldo = montos.at(-1);
      // Con columnas de débito y crédito, una de las dos viene en cero.
      const previos = montos.slice(0, -1);
      const conValor = previos.filter(v => v !== 0);
      valor = conValor.length ? conValor.at(-1) : 0;
      if (previos.length >= 2 && conValor.length === 1) columna = previos.indexOf(valor);
    }
    if (!valor) return null;
    return { fecha, detalle: antes[k].texto, xDetalle: antes[k].x, valor, saldo, columna };
  }
  return null;
}

/** El año del extracto: el mayor que aparece junto al periodo o, si no, en todo el texto. */
function _anioDelExtracto(lineas, hoyISO) {
  const anios = (rx) => lineas.filter(l => rx.test(l)).flatMap(l => [...l.matchAll(/\b(20\d{2})\b/g)].map(m => Number(m[1])));
  const delPeriodo = anios(/\b(?:EXTRACTO|PERIODO|DESDE|HASTA|CORTE|FECHA)\b/);
  const todos = delPeriodo.length ? delPeriodo : anios(/./);
  const maximo = hoyISO ? Number(hoyISO.slice(0, 4)) : Infinity;
  const validos = todos.filter(a => a <= maximo);
  return validos.length ? Math.max(...validos) : (hoyISO ? Number(hoyISO.slice(0, 4)) : null);
}

/** El banco que más se nombra en el extracto (también en su página web, "bancodebogota.com.co"). */
function _bancoDelExtracto(texto) {
  const pegado = texto.replace(/[^A-Z0-9]/g, '');
  let mejor = null, veces = 0;
  for (const b of BANCOS_CO) {
    // Mercado Pago y PayPal salen en las compras: no dicen de qué banco es.
    if (b.tambienCobra || (b.clase !== 'banco' && b.clase !== 'billetera')) continue;
    const nombres = [b.id, ...(b.aliases ?? [])].map(a => normalizarRotulo(a).replace(/[^A-Z0-9]/g, '')).filter(a => a.length >= 4);
    const n = nombres.reduce((s, a) => s + (pegado.split(a).length - 1), 0);
    if (n > veces) { mejor = b.id; veces = n; }
  }
  return mejor;
}

/** Los últimos 4 dígitos de la cuenta: "Cuenta Número: 431254390", "Nro Cuenta: ...". */
function _cuentaDelExtracto(lineas) {
  for (const l of lineas) {
    const m = l.match(/\b(?:CUENTA|CTA)\b[^0-9]{0,20}?(\d[\d -]{5,})/);
    if (m) return m[1].replace(/\D/g, '').slice(-4);
  }
  return null;
}

const _ISO = (a, m, d) => `${a}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;

/**
 * Lee el extracto del banco. Devuelve null si el documento no es uno: menos
 * de tres movimientos, o nada que diga extracto, movimientos o saldo.
 *
 * @param {Array<Trozo[]>} filas De `filasDeTextoPdf()`, todas las páginas seguidas.
 * @param {{ hoy?: string, gastos?: Array<{ nota?: string, categoria?: string, fecha?: string }> }} [opciones]
 * @returns {Extracto|null}
 */
export function leerExtracto(filas, { hoy = '', gastos = [] } = {}) {
  const lista = (Array.isArray(filas) ? filas : []).filter(f => Array.isArray(f) && f.length);
  const lineas = lista.map(f => normalizarRotulo(_linea(f)));
  if (!lineas.some(l => _RX_ES_EXTRACTO.test(l))) return null;

  // Cada movimiento con las líneas de abajo que siguen en su columna
  // ("realizada el 15/10/2024", el nombre que no cupo).
  const crudos = [];
  for (const fila of lista) {
    const mov = _movimiento(fila);
    if (mov) { crudos.push(mov); continue; }
    const ultimo = crudos.at(-1);
    if (!ultimo || ultimo.cerrado) continue;
    const sigue = fila.filter(t => Math.abs(t.x - ultimo.xDetalle) <= 4 && valorDelExtracto(t.texto) == null);
    if (sigue.length) ultimo.detalle += ` ${sigue.map(t => t.texto).join(' ')}`;
    // Un párrafo del pie de página: lo que sigue ya no es el detalle.
    else if (fila.some(t => t.texto.length > 60)) ultimo.cerrado = true;
  }
  if (crudos.length < MIN_MOVIMIENTOS) return null;

  // Del más viejo al más nuevo: algunos bancos listan primero lo último.
  const anio = _anioDelExtracto(lineas, hoy);
  // Se cuentan los pasos que suben y los que bajan: un extracto de diciembre
  // a enero baja una sola vez (al cambiar de año) y sigue siendo ascendente.
  const clave = (f) => (f.anio ?? 0) * 400 + f.mes * 32 + f.dia;
  let suben = 0, bajan = 0;
  for (let i = 1; i < crudos.length; i++) {
    const d = clave(crudos[i].fecha) - clave(crudos[i - 1].fecha);
    if (d > 0) suben++; else if (d < 0) bajan++;
  }
  const descendente = bajan > suben;
  if (descendente) crudos.reverse();
  const mesFinal = crudos.at(-1).fecha.mes;
  for (const c of crudos) {
    const f = c.fecha;
    const a = f.anio ?? (anio == null ? null : (f.mes > mesFinal ? anio - 1 : anio));
    c.iso = a == null ? null : _ISO(a, f.mes, f.dia);
  }
  if (crudos.some(c => !c.iso)) return null;

  // El sentido por la resta de saldos; si no hay saldo, por el signo del valor.
  const saldoInicialResumen = _valorDeRotulo(lista, _RX_SALDO_INICIAL);
  const saldoFinalResumen = _valorDeRotulo(lista, _RX_SALDO_FINAL);
  const centavos = (v) => Math.round(v * 100);
  let cuadra = crudos.every(c => c.saldo != null);
  // Con columnas de débito y crédito, cuál es cuál se aprende de las filas
  // que la resta de saldos ya explicó; así se sabe el sentido de la primera.
  const porColumna = new Map();
  crudos.forEach((c, i) => {
    const anterior = i === 0 ? saldoInicialResumen : crudos[i - 1].saldo;
    c.sentido = c.valor < 0 ? 'sale' : 'entra';
    if (anterior != null && c.saldo != null) {
      const resta = centavos(c.saldo) - centavos(anterior);
      if (Math.abs(resta) === Math.abs(centavos(c.valor))) {
        c.sentido = resta < 0 ? 'sale' : 'entra';
        if (c.columna != null) porColumna.set(c.columna, c.sentido);
        c.porSaldo = true;
      } else cuadra = false;
    }
  });
  const primero = crudos[0];
  if (!primero.porSaldo && primero.valor > 0 && porColumna.has(primero.columna)) primero.sentido = porColumna.get(primero.columna);
  const saldoInicial = saldoInicialResumen
    ?? (primero.saldo != null ? primero.saldo + (primero.sentido === 'sale' ? 1 : -1) * Math.abs(primero.valor) : null);
  const saldoFinal = crudos.at(-1).saldo ?? saldoFinalResumen;
  if (cuadra && saldoFinalResumen != null && centavos(saldoFinalResumen) !== centavos(saldoFinal)) cuadra = false;

  const textoTodo = lineas.join('\n');
  const movimientos = crudos.map((c, n) => {
    const detalle = c.detalle.replace(/\s+/g, ' ').trim();
    const { nombre, clase } = nombreYClase(detalle, c.sentido);
    return {
      n,
      fecha: c.iso,
      detalle,
      nombre,
      monto: Math.round(Math.abs(c.valor)),
      sentido: c.sentido,
      clase,
      categoria: categoriaDelMovimiento(nombre, clase, gastos),
      saldo: c.saldo,
    };
  }).filter(m => m.monto > 0);

  return {
    banco: _bancoDelExtracto(textoTodo),
    cuenta: _cuentaDelExtracto(lineas),
    desde: movimientos[0]?.fecha ?? '',
    hasta: movimientos.at(-1)?.fecha ?? '',
    saldoInicial,
    saldoFinal,
    cuadra,
    movimientos,
  };
}

// ── EL NOMBRE Y LA CLASE ─────────────────────────────────────────

/** Lo que sobra al final del detalle: cuándo se hizo, la tarjeta, el canal. */
const _COLA = /\s+(?:(?:REALIZADA|EFECTUADA|EL)\s+(?:EL\s+)?\d{1,2}[/-]\d{1,2}[/-]\d{2,4}.*|TARJ(?:ETA)?\.?\s*#.*|POR BANCA (?:MOVIL|VIRTUAL).*)$/;

const _CLASES = [
  // El costo de tener la cuenta: el banco lo cobra solo.
  ['costo', /\b(?:4X1000|GMF|GRAVAMEN|CUOTA DE MANEJO|COMISION|IVA|RETENCION|SEGURO)\b/],
  ['deuda', /\b(?:CUOTA|CREDITO|CARTERA|PRESTAMO|LIBRANZA|TARJETA DE CREDITO|TC)\b/],
  ['ahorro', /\b(?:AHORRO PROGRAMADO|CDT|INVERSION|FONDO|BOLSILLO|COLCHON)\b/],
  ['transferencia', /\b(?:TRANSFIYA|TRANSFERENCIA|TRANSF|TRASLADO|ACH|ENVIO|NEQUI|DAVIPLATA|RETIRO|CAJERO|BRE-?B)\b/],
];

/** Pone en mayúscula la primera letra de cada palabra ("KISKIRISKI MEDELLIN" es "Kiskiriski Medellin"). */
function _titulo(texto) {
  return String(texto).toLowerCase().replace(/(^|[\s(/-])(\p{L})/gu, (_, a, l) => a + l.toUpperCase()).trim();
}

/**
 * El nombre corto de un movimiento y de qué clase es, por lo que dice el
 * banco. "Compra VIRTUAL en establecimiento ADOBE efectuada el..." es
 * "Adobe", una compra; "Abono dispersion Pago Nomina De Acme Sa" es "Nómina
 * de Acme Sa", un ingreso; "Debito Transfiya 3001234567" es una transferencia.
 *
 * @param {string} detalle
 * @param {'sale'|'entra'} sentido
 * @returns {{ nombre: string, clase: MovimientoExtracto['clase'] }}
 */
export function nombreYClase(detalle, sentido) {
  const original = String(detalle ?? '').replace(/\s+/g, ' ').trim();
  const n = normalizarRotulo(original).replace(_COLA, '').trim();
  const corte = (rx) => {
    const m = n.match(rx);
    return m ? m[1].replace(_COLA, '').trim() : '';
  };
  let nombre = '';
  let clase = sentido === 'entra' ? 'ingreso' : 'compra';

  if (sentido === 'entra') {
    const empresa = corte(/\bNOMINA\s+(?:DE\s+)?(.+)$/);
    const quien = normalizarRotulo(original).match(/\bDESDE\s+\d+\s+(.+)$/)?.[1]
      || corte(/\bPROVEEDORES\b.*?\bDE\s+(.+)$/)
      || corte(/^CR\s+ACH\s+(.+)$/);
    if (empresa) nombre = `Nómina de ${_titulo(comercioSinCiudad(empresa))}`;
    else if (/\bINTERES/.test(n)) nombre = 'Intereses de tu cuenta';
    else if (quien) nombre = `De ${_titulo(quien.replace(/\bNIT\s?\d+/, '').replace(/,\s*/g, ' ').replace(/\s+/g, ' ').trim())}`;
    else if (/\bDEVOLUCION\b/.test(n)) nombre = 'Devolución';
  } else {
    const comercio = corte(/\bCOMPRA\b.*?\bEN\s+(?:ESTABLECIMIENTO\s+|COMERCIO\s+)?(.+)$/) || corte(/\bQR COMERCIOS?\s+(.+)$/) || corte(/\bPSE\s+(.+)$/);
    if (comercio) nombre = _titulo(comercioSinCiudad(comercio));
    const tipo = _CLASES.find(([, rx]) => rx.test(n));
    if (tipo && !comercio) clase = tipo[0];
    if (!nombre && clase === 'transferencia') {
      const numero = n.match(/\bTRANSFIYA\s+(\d{7,})/);
      if (numero) nombre = `Transfiya a ${numero[1]}`;
    }
  }
  if (!nombre) {
    nombre = _titulo(n
      .replace(/\b\d{5,}\b/g, '')
      .replace(/\b(?:POR|EN)\s+(?:INTERNET|CANAL)\b.*$/, '')
      .replace(/\s+/g, ' ')
      .trim()) || _titulo(n);
  }
  return { nombre: nombre.slice(0, 60), clase };
}

/**
 * La categoría con que se anota: la de Ingresos para lo que entró y la de
 * Gastos para una compra o un costo del banco. Lo demás (una cuota, una
 * transferencia, el ahorro) se anota en Otros si la persona lo marca: Finko
 * no sabe a qué deuda o a qué cuenta fue.
 *
 * @param {string} nombre
 * @param {MovimientoExtracto['clase']} clase
 * @param {Array<{ nota?: string, categoria?: string, fecha?: string }>} [gastos]
 * @returns {string}
 */
export function categoriaDelMovimiento(nombre, clase, gastos = []) {
  if (clase === 'ingreso') {
    if (/^Nómina\b/.test(nombre)) return 'Salario';
    if (/^Intereses\b/.test(nombre)) return 'Rendimientos';
    return 'Otro';
  }
  if (clase === 'compra') return categoriaDelComercio(nombre, gastos) ?? 'Otros';
  return 'Otros';
}

// ── LO QUE YA ESTÁ ANOTADO ───────────────────────────────────────

/** Días entre dos fechas ISO. */
function _dias(a, b) {
  return Math.abs(Date.parse(`${a}T12:00:00Z`) - Date.parse(`${b}T12:00:00Z`)) / 86400000;
}

/**
 * Los movimientos que ya están en Finko: un gasto (o un ingreso, si el dinero
 * entró) con el mismo valor, a un día o menos de la fecha del banco. Cada
 * registro de Finko empareja con un solo movimiento: dos compras iguales el
 * mismo día, con una sola anotada, dejan la otra por anotar.
 *
 * @param {MovimientoExtracto[]} movimientos
 * @param {{ gastos?: Array<{ monto?: number, fecha?: string }>, ingresosPuntuales?: Array<{ monto?: number, fecha?: string }> }} registros
 * @returns {Set<number>} Los `n` de los que ya están.
 */
export function yaAnotados(movimientos, { gastos = [], ingresosPuntuales = [] } = {}) {
  const usados = new Set();
  const ya = new Set();
  for (const m of movimientos ?? []) {
    const lista = m.sentido === 'entra' ? ingresosPuntuales : gastos;
    const i = (lista ?? []).findIndex((r, k) => !usados.has(`${m.sentido}${k}`)
      && Math.round(Number(r?.monto) || 0) === m.monto && r?.fecha && _dias(r.fecha, m.fecha) <= 1);
    if (i >= 0) { usados.add(`${m.sentido}${i}`); ya.add(m.n); }
  }
  return ya;
}

/**
 * Si un movimiento viene marcado para anotar: las compras, los costos del
 * banco y lo que entró. Una cuota, una transferencia o el ahorro vienen sin
 * marcar: suelen estar ya en Finko como abono, transferencia o aporte, o ir a
 * otra cuenta de la persona. Lo que ya está anotado tampoco se marca.
 *
 * @param {MovimientoExtracto} m
 * @param {Set<number>} ya
 * @returns {boolean}
 */
export function vieneMarcado(m, ya) {
  return !ya.has(m.n) && (m.clase === 'compra' || m.clase === 'costo' || m.clase === 'ingreso');
}

/**
 * La cuenta de Finko del extracto: la única cuenta activa de ese banco. Con
 * dos o ninguna, null: la persona la elige.
 *
 * @param {Extracto|null} extracto
 * @param {Array<{ id: string, banco?: string, activa?: boolean }>} cuentas
 * @returns {string|null}
 */
export function cuentaDelExtracto(extracto, cuentas = []) {
  const activas = (cuentas ?? []).filter(c => c?.activa !== false);
  if (!extracto?.banco) return null;
  const delBanco = activas.filter(c => c.banco === extracto.banco);
  return delBanco.length === 1 ? delBanco[0].id : null;
}

/**
 * Lo que se guarda por cada movimiento marcado. Nada mueve el saldo de la
 * cuenta (`sinEfectoSaldo`, como el importador CSV, ADR 091 P4): el banco ya
 * lo descontó o lo sumó, y el saldo que la persona ve en Finko ya lo trae.
 *
 * @param {MovimientoExtracto[]} marcados
 * @param {string|null} cuentaId
 * @returns {{ gastos: object[], ingresos: object[] }}
 */
export function registrosDelExtracto(marcados, cuentaId) {
  const gastos = [];
  const ingresos = [];
  for (const m of marcados ?? []) {
    if (m.sentido === 'entra') {
      if (!cuentaId) continue;
      ingresos.push({ descripcion: m.nombre, monto: m.monto, categoria: m.categoria, cuentaId, fecha: m.fecha, sinEfectoSaldo: true });
    } else {
      gastos.push({ fecha: m.fecha, monto: m.monto, categoria: m.categoria ?? 'Otros', cuentaId: cuentaId ?? null, nota: m.nombre, sinEfectoSaldo: true });
    }
  }
  return { gastos, ingresos };
}
