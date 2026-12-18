/**
 * movimientos/extracto-pdf.js - dibuja el extracto de un mes en un PDF A4
 * (MEJ.5, ADR 235 D2 y D4). La forma sigue la propuesta aprobada "Extracto
 * de Finko": la primera hoja resume el mes y las siguientes listan los
 * movimientos con el saldo total corrido.
 *
 * Puro: recibe los datos de `datosDelExtracto()` y devuelve los bytes. Un PDF
 * no lee las variables de CSS, así que los colores de la marca y de las
 * categorías se copian acá una vez, con su token al lado (ADR 235 D4).
 */

import { nuevoPDF, anchoTexto, recortar } from '../../infra/pdf-escritor.js';
import { f } from '../../infra/utils.js';

const C = Object.freeze({
  bosque:  '#184e40', // --fk-brand-bosque
  crema:   '#fbf6ec', // --fk-brand-crema
  blanco2: '#d1ddd8', // --fk-brand-on-2 sobre bosque
  tinta:   '#17201d', // --fk-papel-tinta
  tinta2:  '#46514c', // --fk-papel-tinta-2
  tinta3:  '#5b6661', // --fk-papel-tinta-3
  verde:   '#0f6b4c', // --fk-papel-acento
  rojo:    '#b5361f', // --fk-papel-coral
  zona:    '#f5efe2',
  linea:   '#dde3de',
  curva:   '#e7eeea',
});

/** Un color por puesto en "En qué se fue tu dinero" (colores de la marca y de --fk-cat-*). */
const PALETA = ['#184e40', '#f8765e', '#6cc77f', '#f3c13c', '#6aa3f5', '#a888f0', '#3fcdbb', '#d9a06c'];
const GRIS_OTRAS = '#b7bfba';

const _MES_CORTO = ['ene.', 'feb.', 'mar.', 'abr.', 'may.', 'jun.', 'jul.', 'ago.', 'sep.', 'oct.', 'nov.', 'dic.'];

/** Márgenes y medidas de la hoja, en puntos. */
const M = 36;
const PIE = 806;
const LIMITE = 770;

const _pesos = (n) => f(Math.abs(Math.round(Number(n) || 0)));
const _signo = (n) => (n < 0 ? '-' : '+') + _pesos(n);
const _cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);

/** '2026-11-05' a "5 nov.". */
function _diaCorto(iso) {
  return `${Number(iso.slice(8, 10))} ${_MES_CORTO[Number(iso.slice(5, 7)) - 1]}`;
}

/** '2026-11-05' a "05/11". */
function _ddmm(iso) {
  return `${iso.slice(8, 10)}/${iso.slice(5, 7)}`;
}

/** Texto que se parte en líneas de `ancho`. Devuelve la y siguiente. */
function _parrafo(pdf, x, y, texto, ancho, { tam = 8, negrita = false, color = C.tinta2, interlinea = 11 } = {}) {
  const palabras = String(texto).split(/\s+/);
  let linea = '';
  for (const p of palabras) {
    const prueba = linea ? `${linea} ${p}` : p;
    if (anchoTexto(prueba, tam, negrita) > ancho && linea) {
      pdf.texto(x, y, linea, { tam, negrita, color });
      y += interlinea; linea = p;
    } else {
      linea = prueba;
    }
  }
  if (linea) { pdf.texto(x, y, linea, { tam, negrita, color }); y += interlinea; }
  return y;
}

/** La teja crema con el isotipo. */
function _teja(pdf, x, y, lado, isotipo) {
  pdf.rect(x, y, lado, lado, { relleno: C.crema, radio: lado * 0.24 });
  if (!Array.isArray(isotipo) || isotipo.length === 0) return;
  const alto = lado * 0.6;
  const escala = alto / 940.9;
  pdf.svg(isotipo, { x: x + (lado - 799.26 * escala) / 2, y: y + (lado - alto) / 2, escala });
}

/** La banda de arriba de la primera hoja. */
function _cabecera(pdf, d, o) {
  pdf.rect(0, 0, pdf.ancho, 80, { relleno: C.bosque });
  _teja(pdf, M, 18, 44, o.isotipo);
  pdf.texto(M + 56, 43, 'finko', { tam: 22, negrita: true, color: '#ffffff' });
  pdf.texto(M + 56, 57, 'Tus finanzas, claras', { tam: 8.5, color: C.blanco2 });
  pdf.texto(pdf.ancho - M, 40, 'Extracto de tus finanzas', { tam: 14, negrita: true, color: '#ffffff', alinear: 'der' });
  pdf.texto(pdf.ancho - M, 56, _cap(d.nombreMes), { tam: 9, color: C.blanco2, alinear: 'der' });
}

/** La banda corta de las hojas de movimientos. */
function _cabeceraCorta(pdf, d, o) {
  pdf.rect(0, 0, pdf.ancho, 52, { relleno: C.bosque });
  _teja(pdf, M, 11, 30, o.isotipo);
  pdf.texto(M + 40, 32, 'finko', { tam: 16, negrita: true, color: '#ffffff' });
  pdf.texto(pdf.ancho - M, 25, `Movimientos de ${d.nombreMes}`, { tam: 11, negrita: true, color: '#ffffff', alinear: 'der' });
  if (o.nombre) pdf.texto(pdf.ancho - M, 39, o.nombre, { tam: 8, color: C.blanco2, alinear: 'der' });
}

/** Una caja de la ecuación del mes. */
function _cifra(pdf, x, y, w, etiqueta, valor, { color = C.tinta, fondo = C.zona, claro = false } = {}) {
  pdf.rect(x, y, w, 46, { relleno: fondo, radio: 8 });
  pdf.texto(x + 10, y + 16, etiqueta, { tam: 8, color: claro ? C.blanco2 : C.tinta2 });
  pdf.texto(x + 10, y + 35, valor, { tam: 13, negrita: true, color });
}

/** La primera hoja: el resumen del mes. */
function _resumen(pdf, d, o) {
  const W = pdf.ancho;
  const ancho = W - 2 * M;
  _cabecera(pdf, d, o);

  // El titular.
  const cols = [
    ['A nombre de', o.nombre || 'Tú'],
    ['Periodo', `1 al ${d.corte} de ${_MES_CORTO[Number(d.mes.slice(5)) - 1]} ${d.mes.slice(0, 4)}`],
    ['Cuentas incluidas', `${d.cuentas.length} ${d.cuentas.length === 1 ? 'cuenta' : 'cuentas'}`],
    ['Generado', o.generado || ''],
  ];
  const anchoCol = ancho / 4;
  cols.forEach(([et, val], i) => {
    pdf.texto(M + i * anchoCol, 104, et, { tam: 7.5, color: C.tinta3 });
    pdf.texto(M + i * anchoCol, 117, recortar(val, anchoCol - 10, 9, true), { tam: 9, negrita: true });
  });
  pdf.linea(M, 132, W - M, 132, { color: C.linea });

  // La ecuación.
  pdf.texto(M, 156, `Tu dinero en ${d.nombreMes.split(' de ')[0]}`, { tam: 12, negrita: true, color: C.bosque });
  const op = 14;
  const caja = (ancho - 3 * op) / 4;
  const y0 = 166;
  _cifra(pdf, M, y0, caja, 'Empezaste con', _pesos(d.inicial));
  pdf.texto(M + caja + op / 2, y0 + 28, '+', { tam: 13, negrita: true, color: C.tinta3, alinear: 'centro' });
  _cifra(pdf, M + caja + op, y0, caja, 'Te entró', _pesos(d.entro), { color: C.verde });
  pdf.texto(M + 2 * caja + 1.5 * op, y0 + 28, '-', { tam: 13, negrita: true, color: C.tinta3, alinear: 'centro' });
  _cifra(pdf, M + 2 * (caja + op), y0, caja, 'Te salió', _pesos(d.salio), { color: C.rojo });
  pdf.texto(M + 3 * caja + 2.5 * op, y0 + 28, '=', { tam: 13, negrita: true, color: C.tinta3, alinear: 'centro' });
  _cifra(pdf, M + 3 * (caja + op), y0, caja, d.enCurso ? 'Hoy tienes' : 'Terminaste con', `${d.final < 0 ? '-' : ''}${_pesos(d.final)}`, { color: '#ffffff', fondo: C.bosque, claro: true });

  const dif = d.final - d.inicial;
  const sujeto = d.enCurso ? 'En lo que va del mes tienes' : 'Terminaste el mes con';
  const frase = dif >= 0
    ? `${sujeto} ${_pesos(dif)} más que al empezarlo${d.aMetas > 0 ? `, y además separaste ${_pesos(d.aMetas)} para tus metas` : ''}.`
    : `${sujeto} ${_pesos(dif)} menos que al empezarlo${d.aMetas > 0 ? ` (de eso, ${_pesos(d.aMetas)} los separaste para tus metas)` : ''}.`;
  pdf.texto(M, 230, frase, { tam: 9, color: C.tinta2 });

  // La curva del saldo total, día por día.
  const cy = 242; const ch = 68;
  const valores = [d.inicial, ...d.serie];
  const max = Math.max(...valores); const min = Math.min(...valores);
  const rango = max - min || 1;
  const px = (i) => M + (i / d.dias) * ancho;
  const py = (v) => cy + ch - ((v - min) / rango) * (ch - 6) - 3;
  const puntos = valores.map((v, i) => [px(i), py(v)]);
  pdf.polilinea(puntos, { color: C.bosque, grosor: 1.4, relleno: C.curva, base: cy + ch });
  pdf.linea(M, py(d.inicial), W - M, py(d.inicial), { color: C.tinta3, grosor: 0.4, punteada: true });
  pdf.circulo(px(d.bajo.dia), py(d.bajo.saldo), 3, { relleno: C.rojo });
  pdf.texto(M, cy + ch + 12, `1 ${_MES_CORTO[Number(d.mes.slice(5)) - 1]}`, { tam: 7.5, color: C.tinta3 });
  pdf.texto(W - M, cy + ch + 12, `${d.dias} ${_MES_CORTO[Number(d.mes.slice(5)) - 1]}`, { tam: 7.5, color: C.tinta3, alinear: 'der' });
  pdf.texto(W / 2, cy + ch + 12, `Punto más bajo: ${d.bajo.saldo < 0 ? '-' : ''}${_pesos(d.bajo.saldo)} el ${d.bajo.dia} de ${d.nombreMes.split(' de ')[0]}`, { tam: 7.5, negrita: true, color: C.rojo, alinear: 'centro' });

  // Los indicadores.
  const yi = 336; const ci = (ancho - 3 * 8) / 4;
  const base = d.entro || 0;
  const pct = (v) => (base > 0 ? `${Math.round(v / base * 100)} % de lo que te entró` : 'Este mes no te entró dinero');
  [
    ['Separaste para tus metas', _pesos(d.aMetas), pct(d.aMetas)],
    ['Pagaste a tus deudas', _pesos(d.aDeudas), pct(d.aDeudas)],
    ['4x1000 que pagaste', _pesos(d.gmf), 'Impuesto a los movimientos'],
    ['Movimientos del mes', String(d.filas.length), `${d.entreCuentas} entre tus cuentas`],
  ].forEach(([et, val, sub], i) => {
    const x = M + i * (ci + 8);
    pdf.rect(x, yi, ci, 46, { trazo: C.linea, radio: 8 });
    pdf.texto(x + 9, yi + 13, et, { tam: 7.5, color: C.tinta3 });
    pdf.texto(x + 9, yi + 28, val, { tam: 11.5, negrita: true });
    pdf.texto(x + 9, yi + 39, recortar(sub, ci - 14, 7, false), { tam: 7, color: C.tinta2 });
  });

  // En qué se fue tu dinero.
  const yc = 404; const colIzq = 262; const xDer = M + colIzq + 20; const anchoDer = W - M - xDer;
  pdf.texto(M, yc, 'En qué se fue tu dinero', { tam: 11, negrita: true, color: C.bosque });
  let y = yc + 16;
  const tope = d.categorias[0]?.monto || 1;
  if (d.categorias.length === 0) {
    pdf.texto(M, y + 8, 'Este mes no salió dinero de tus cuentas.', { tam: 8.5, color: C.tinta2 });
    y += 16;
  }
  d.categorias.forEach((c, i) => {
    const color = c.nombre === 'Otras' ? GRIS_OTRAS : PALETA[i % PALETA.length];
    pdf.circulo(M + 3.5, y + 5, 3, { relleno: color });
    pdf.texto(M + 11, y + 8, recortar(c.nombre, 82, 8.5), { tam: 8.5 });
    pdf.rect(M + 96, y + 2, 80, 6.5, { relleno: C.zona, radio: 3.2 });
    pdf.rect(M + 96, y + 2, Math.max(3, 80 * c.monto / tope), 6.5, { relleno: color, radio: 3.2 });
    pdf.texto(M + 232, y + 8, _pesos(c.monto), { tam: 8.5, negrita: true, alinear: 'der' });
    pdf.texto(M + colIzq, y + 8, `${d.salio > 0 ? Math.round(c.monto / d.salio * 100) : 0} %`, { tam: 7.5, color: C.tinta3, alinear: 'der' });
    y += 17;
  });
  const finIzq = y;

  // Tus cuentas.
  pdf.texto(xDer, yc, 'Tus cuentas', { tam: 11, negrita: true, color: C.bosque });
  let yr = yc + 18;
  const xs = [xDer, xDer + anchoDer - 108, xDer + anchoDer - 54, xDer + anchoDer];
  pdf.texto(xs[0], yr, 'Cuenta', { tam: 7.5, negrita: true, color: C.tinta3 });
  pdf.texto(xs[1], yr, 'Inicio', { tam: 7.5, negrita: true, color: C.tinta3, alinear: 'der' });
  pdf.texto(xs[2], yr, 'Final', { tam: 7.5, negrita: true, color: C.tinta3, alinear: 'der' });
  pdf.texto(xs[3], yr, 'Cambio', { tam: 7.5, negrita: true, color: C.tinta3, alinear: 'der' });
  pdf.linea(xDer, yr + 4, W - M, yr + 4, { color: C.bosque, grosor: 1 });
  yr += 16;
  const fila = (nombre, ini, fin, negrita) => {
    const cambio = fin - ini;
    pdf.texto(xs[0], yr, recortar(nombre, anchoDer - 158, 8, negrita), { tam: 8, negrita });
    pdf.texto(xs[1], yr, `${ini < 0 ? '-' : ''}${_pesos(ini)}`, { tam: 8, negrita, alinear: 'der' });
    pdf.texto(xs[2], yr, `${fin < 0 ? '-' : ''}${_pesos(fin)}`, { tam: 8, negrita, alinear: 'der' });
    pdf.texto(xs[3], yr, cambio === 0 ? '$0' : _signo(cambio), { tam: 8, negrita, color: cambio < 0 ? C.rojo : cambio > 0 ? C.verde : C.tinta2, alinear: 'der' });
  };
  for (const c of d.cuentas.slice(0, 10)) {
    fila(c.nombre, c.inicial, c.final, false);
    pdf.linea(xDer, yr + 5, W - M, yr + 5, { color: C.linea });
    yr += 16;
  }
  if (d.cuentas.length > 10) {
    const resto = d.cuentas.slice(10);
    fila(`${resto.length} cuentas más`, resto.reduce((a, c) => a + c.inicial, 0), resto.reduce((a, c) => a + c.final, 0), false);
    yr += 16;
  }
  pdf.linea(xDer, yr - 10, W - M, yr - 10, { color: C.bosque, grosor: 1 });
  fila('Total', d.inicial, d.final, true);
  yr += 8;

  // Lo que viene el mes siguiente.
  y = Math.max(finIzq, yr) + 18;
  const siguiente = d.vienen[0]?.fecha ?? null;
  pdf.texto(M, y, `Lo que viene${siguiente ? ` en ${['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'][Number(siguiente.slice(5, 7)) - 1]}` : ' el mes siguiente'}`, { tam: 11, negrita: true, color: C.bosque });
  y += 16;
  if (d.vienen.length === 0) {
    pdf.texto(M, y + 4, 'No tienes gastos fijos ni cuotas de deudas por pagar.', { tam: 8.5, color: C.tinta2 });
    return;
  }
  pdf.texto(M, y, 'Fecha', { tam: 7.5, negrita: true, color: C.tinta3 });
  pdf.texto(M + 60, y, 'Pago', { tam: 7.5, negrita: true, color: C.tinta3 });
  pdf.texto(M + 330, y, 'Tipo', { tam: 7.5, negrita: true, color: C.tinta3 });
  pdf.texto(W - M, y, 'Valor', { tam: 7.5, negrita: true, color: C.tinta3, alinear: 'der' });
  pdf.linea(M, y + 4, W - M, y + 4, { color: C.bosque, grosor: 1 });
  y += 15;
  const caben = Math.max(1, Math.floor((LIMITE + 10 - y - 16) / 14));
  const vis = d.vienen.length > caben ? d.vienen.slice(0, caben - 1) : d.vienen;
  for (const v of vis) {
    pdf.texto(M, y, _diaCorto(v.fecha), { tam: 8 });
    pdf.texto(M + 60, y, recortar(v.descripcion, 260, 8), { tam: 8 });
    pdf.texto(M + 330, y, v.tipo, { tam: 8, color: C.tinta2 });
    pdf.texto(W - M, y, _pesos(v.monto), { tam: 8, alinear: 'der' });
    pdf.linea(M, y + 4.5, W - M, y + 4.5, { color: C.linea });
    y += 14;
  }
  if (vis.length < d.vienen.length) {
    const resto = d.vienen.length - vis.length;
    pdf.texto(M, y, `Y ${resto} ${resto === 1 ? 'pago más' : 'pagos más'}: míralos en el Calendario de Finko.`, { tam: 8, color: C.tinta2 });
    y += 14;
  }
  pdf.texto(M, y + 2, 'Total por pagar', { tam: 8.5, negrita: true });
  pdf.texto(W - M, y + 2, _pesos(d.vienen.reduce((a, v) => a + v.monto, 0)), { tam: 8.5, negrita: true, alinear: 'der' });
}

/** Columnas de la tabla de movimientos (x de cada una; las cifras alinean a la derecha). */
const X = { fecha: M, desc: M + 36, cuenta: M + 236, entro: M + 405, salio: M + 465, saldo: 595.28 - M };

function _encabezadoTabla(pdf, y) {
  const t = { tam: 7.5, negrita: true, color: C.tinta3 };
  pdf.texto(X.fecha, y, 'Fecha', t);
  pdf.texto(X.desc, y, 'Descripción', t);
  pdf.texto(X.cuenta, y, 'Cuenta', t);
  pdf.texto(X.entro, y, 'Entró', { ...t, alinear: 'der' });
  pdf.texto(X.salio, y, 'Salió', { ...t, alinear: 'der' });
  pdf.texto(X.saldo, y, 'Saldo total', { ...t, alinear: 'der' });
  pdf.linea(M, y + 5, pdf.ancho - M, y + 5, { color: C.bosque, grosor: 1 });
  return y + 9;
}

function _caja(pdf, y, izq, der) {
  pdf.rect(M, y, pdf.ancho - 2 * M, 20, { relleno: C.zona, radio: 5 });
  pdf.texto(M + 9, y + 13.5, izq, { tam: 8.5, negrita: true });
  pdf.texto(pdf.ancho - M - 9, y + 13.5, der, { tam: 8.5, negrita: true, alinear: 'der' });
  return y + 30;
}

/** Las hojas de movimientos, el cierre y el aviso. */
function _movimientos(pdf, d, o) {
  pdf.pagina();
  _cabeceraCorta(pdf, d, o);
  let y = _caja(pdf, 68, `Saldo total al empezar el 1 de ${d.nombreMes.split(' de ')[0]}`, `${d.inicial < 0 ? '-' : ''}${_pesos(d.inicial)}`);
  y = _encabezadoTabla(pdf, y + 6);
  if (d.filas.length === 0) {
    pdf.texto(M, y + 14, 'No registraste movimientos que cambiaran tus cuentas este mes.', { tam: 8.5, color: C.tinta2 });
    y += 26;
  }
  const alto = 25;
  for (const fl of d.filas) {
    if (y + alto > LIMITE) {
      _caja(pdf, y + 4, `Pasa a la página ${pdf.paginas + 1}`, _pesos(fl.saldo - fl.entro + fl.salio));
      const pagAnterior = pdf.paginas;
      pdf.pagina();
      _cabeceraCorta(pdf, d, o);
      y = _caja(pdf, 68, `Viene de la página ${pagAnterior}`, _pesos(fl.saldo - fl.entro + fl.salio));
      y = _encabezadoTabla(pdf, y + 6);
    }
    if (fl.entreCuentas) pdf.rect(M, y, pdf.ancho - 2 * M, alto, { relleno: C.zona });
    pdf.texto(X.fecha, y + 11, _ddmm(fl.fecha), { tam: 8, color: C.tinta2 });
    pdf.texto(X.desc, y + 11, recortar(fl.descripcion, X.cuenta - X.desc - 10, 8.5), { tam: 8.5, color: fl.entreCuentas ? C.tinta2 : C.tinta });
    const sub = fl.entreCuentas
      ? `Entre tus cuentas${fl.salio > 0 ? ': el costo es el 4x1000 o la comisión' : ', no cambia tu total'}`
      : `${fl.categoria}${fl.gmf > 0 ? `, incluye ${_pesos(fl.gmf)} de 4x1000` : ''}`;
    pdf.texto(X.desc, y + 20.5, recortar(sub, X.cuenta - X.desc - 10, 7), { tam: 7, color: C.tinta3 });
    pdf.texto(X.cuenta, y + 11, recortar(fl.cuenta, X.entro - X.cuenta - 60, 8), { tam: 8, color: C.tinta2 });
    if (fl.entro > 0) pdf.texto(X.entro, y + 11, _pesos(fl.entro), { tam: 8.5, color: C.verde, alinear: 'der' });
    if (fl.salio > 0) pdf.texto(X.salio, y + 11, _pesos(fl.salio), { tam: 8.5, alinear: 'der' });
    pdf.texto(X.saldo, y + 11, `${fl.saldo < 0 ? '-' : ''}${_pesos(fl.saldo)}`, { tam: 8.5, alinear: 'der' });
    pdf.linea(M, y + alto, pdf.ancho - M, y + alto, { color: C.linea, grosor: 0.4 });
    y += alto;
  }
  // Los totales.
  pdf.linea(M, y + 1, pdf.ancho - M, y + 1, { color: C.bosque, grosor: 1 });
  pdf.texto(X.fecha, y + 14, 'Totales del mes', { tam: 8.5, negrita: true });
  pdf.texto(X.entro, y + 14, _pesos(d.entro), { tam: 8.5, negrita: true, color: C.verde, alinear: 'der' });
  pdf.texto(X.salio, y + 14, _pesos(d.salio), { tam: 8.5, negrita: true, alinear: 'der' });
  pdf.texto(X.saldo, y + 14, `${d.final < 0 ? '-' : ''}${_pesos(d.final)}`, { tam: 8.5, negrita: true, alinear: 'der' });
  y += 24;
  if (d.sinCuenta > 0) {
    pdf.texto(M, y + 4, `${d.sinCuenta} ${d.sinCuenta === 1 ? 'movimiento no aparece porque no tiene cuenta' : 'movimientos no aparecen porque no tienen cuenta'} o no cambió tus saldos.`, { tam: 7.5, color: C.tinta3 });
    y += 14;
  }

  // Cómo leer el extracto y el aviso: juntos, en la hoja que les dé espacio.
  if (y + 170 > LIMITE + 20) {
    pdf.pagina();
    _cabeceraCorta(pdf, d, o);
    y = 72;
  }
  y += 14;
  pdf.texto(M, y, 'Cómo leer este extracto', { tam: 11, negrita: true, color: C.bosque });
  y += 15;
  const mitad = (pdf.ancho - 2 * M - 24) / 2;
  const glosa = [
    ['Saldo total:', 'la suma de todas tus cuentas después de cada movimiento.'],
    ['Entre tus cuentas:', 'dinero que pasaste de una cuenta tuya a otra. No suma como entrada ni como salida.'],
    ['4x1000:', 'el impuesto a los movimientos financieros (GMF) que cobra el banco cuando la cuenta no es la exenta.'],
    ['Separaste para tus metas:', 'lo que enviaste a tus metas y reservas. Sale de tus cuentas, pero sigue siendo tuyo.'],
  ];
  let yIzq = y; let yDer = y;
  glosa.forEach(([t, txt], i) => {
    const x = i % 2 === 0 ? M : M + mitad + 24;
    const y0 = i % 2 === 0 ? yIzq : yDer;
    const y1 = _parrafo(pdf, x, y0, `${t} ${txt}`, mitad, { tam: 8 }) + 3;
    if (i % 2 === 0) yIzq = y1; else yDer = y1;
  });
  y = Math.max(yIzq, yDer) + 6;
  pdf.rect(M, y, pdf.ancho - 2 * M, 50, { trazo: C.linea, radio: 8 });
  pdf.texto(M + 12, y + 15, 'Este extracto lo hizo Finko, no tu banco.', { tam: 8.5, negrita: true });
  _parrafo(pdf, M + 12, y + 27, 'Resume los movimientos que tú registraste en la app, en tu teléfono. No reemplaza el extracto de tu entidad financiera ni sirve como certificación ante terceros. Si una cifra no coincide con tu banco, revisa el movimiento de esa fecha en Finko.', pdf.ancho - 2 * M - 24, { tam: 7.5, interlinea: 10 });
}

/**
 * El PDF del extracto.
 *
 * @param {NonNullable<ReturnType<typeof import('./extracto.js').datosDelExtracto>>} d
 * @param {{ nombre?: string, generado?: string, isotipo?: Array<{ d: string, relleno: string }> }} [o]
 *   `generado`: la fecha y hora ya escritas ("18 dic. 2026, 3:20 p. m.").
 *   `isotipo`: las rutas del isotipo (las lee del sprite quien llama).
 * @returns {Uint8Array}
 */
export function pdfDelExtracto(d, o = {}) {
  const pdf = nuevoPDF({ titulo: `Extracto de Finko, ${d.nombreMes}` });
  pdf.pagina();
  _resumen(pdf, d, o);
  _movimientos(pdf, d, o);
  const total = pdf.paginas;
  for (let i = 0; i < total; i++) {
    pdf.irAPagina(i);
    pdf.linea(M, PIE, pdf.ancho - M, PIE, { color: C.linea });
    pdf.texto(M, PIE + 14, 'Finko', { tam: 7.5, negrita: true, color: C.bosque });
    pdf.texto(M + anchoTexto('Finko ', 7.5, true), PIE + 14, '· Hecho con lo que registraste en la app. No es un documento bancario.', { tam: 7.5, color: C.tinta3 });
    pdf.texto(pdf.ancho - M, PIE + 14, `Página ${i + 1} de ${total}`, { tam: 7.5, color: C.tinta3, alinear: 'der' });
  }
  return pdf.bytes();
}
