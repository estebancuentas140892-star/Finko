/**
 * informes/pdf.js - el informe como PDF tamaño carta, con forma de extracto
 * (ADR 233 D4, rediseñado por el ADR 240).
 *
 * La primera hoja resume el periodo: el titular, la cuenta "empezaste + te
 * entró - te salió = terminaste", la curva del saldo total con su punto más
 * bajo, cuatro indicadores, en qué se fue el dinero, tus cuentas y lo que
 * viene. Las siguientes listan los movimientos con el saldo total corrido;
 * después van tus deudas, cómo leer el informe y el aviso. Cada página cierra
 * con el aviso de D5 y "Página X de Y".
 *
 * Puro: recibe lo que arma `datosDelInforme()` y devuelve bytes (`infra/pdf.js`).
 */

import { crearPdf, ANCHO_PAGINA, ALTO_PAGINA, recortarTexto, partirEnRenglones, anchoDeTexto } from '../../infra/pdf.js';
import { f } from '../../infra/utils.js';
import { AVISO_INFORME, DIA_AJUSTES_CON_FILA, fechaLarga } from './logic.js';

/**
 * Los colores, de `styles/tokens.css`. Un PDF no lee variables de CSS, así
 * que van escritos, cada uno con su token (ADR 240 D4).
 */
const C = Object.freeze({
  bosque:  '#184e40', // --fk-brand-bosque
  crema:   '#fbf6ec', // --fk-brand-crema
  blanco:  '#ffffff', // --fk-brand-on
  blanco2: '#d1ddd8', // --fk-brand-on-2 sobre bosque
  tinta:   '#17201d', // --fk-papel-tinta
  tinta2:  '#46514c', // --fk-papel-tinta-2
  tinta3:  '#5b6661', // --fk-papel-tinta-3
  verde:   '#0f6b4c', // --fk-papel-acento
  rojo:    '#b5361f', // --fk-papel-coral
  zona:    '#f5efe2', // el crema del papel, un poco más hondo
  linea:   '#dde3de',
  curva:   '#e7eeea',
});

/** Un color por puesto en "En qué se fue tu dinero": la marca y las --fk-cat-*. */
const PALETA = ['#184e40', '#f8765e', '#6cc77f', '#f3c13c', '#6aa3f5', '#a888f0', '#3fcdbb', '#d9a06c'];
const GRIS_OTRAS = '#b7bfba';

const _MES_CORTO = ['ene.', 'feb.', 'mar.', 'abr.', 'may.', 'jun.', 'jul.', 'ago.', 'sep.', 'oct.', 'nov.', 'dic.'];

const W = ANCHO_PAGINA;
const M = 36;
const ANCHO = W - 2 * M;
const PIE = ALTO_PAGINA - 46;
const LIMITE = PIE - 22;

const _pesos = (n) => f(Math.abs(Math.round((Number(n) || 0) * 100) / 100));
const _conSigno = (n) => `${n < 0 ? '-' : ''}${_pesos(n)}`;
const _cambio = (n) => (n === 0 ? '$0' : `${n < 0 ? '-' : '+'}${_pesos(n)}`);

/** '2026-11-05' a "5 nov.". */
function _diaCorto(iso) {
  return `${Number(iso.slice(8, 10))} ${_MES_CORTO[Number(iso.slice(5, 7)) - 1]}`;
}

/** '2026-11-05' a "05/11/26". */
function _fechaFila(iso) {
  return `${iso.slice(8, 10)}/${iso.slice(5, 7)}/${iso.slice(2, 4)}`;
}

/**
 * El PDF del informe.
 *
 * @param {ReturnType<typeof import('./logic.js').datosDelInforme>} datos
 * @param {{ fecha?: Date, logo?: { bytes: Uint8Array, ancho: number, alto: number } | null, nombre?: string }} [opciones]
 *   `logo`: el isotipo de Finko ya en JPEG; sin él, la teja va sin imagen.
 *   `nombre`: el de la persona, para el titular (vacío: "Tú").
 * @returns {Uint8Array}
 */
export function pdfDelInforme(datos, { fecha = new Date(), logo = null, nombre = '' } = {}) {
  const pdf = crearPdf({ titulo: `Informe de Finko, ${datos.periodo.etiqueta}`, autor: 'Finko' });
  const e = datos.extracto;
  const etiqueta = datos.periodo.etiqueta;
  let y = 0;

  // ── Cabeceras ────────────────────────────────────────────────

  function teja(x, arriba, lado) {
    pdf.rect(x, arriba, lado, lado, { relleno: C.crema, radio: lado * 0.24 });
    if (logo?.bytes?.length) pdf.jpeg(logo.bytes, x + lado * 0.18, arriba + lado * 0.18, lado * 0.64, lado * 0.64, logo);
  }

  function cabeceraPrincipal() {
    pdf.pagina();
    pdf.rect(0, 0, W, 80, { relleno: C.bosque });
    teja(M, 18, 44);
    pdf.texto(M + 56, 43, 'finko', { tam: 22, negrita: true, color: C.blanco });
    pdf.texto(M + 56, 57, 'Informe financiero personal', { tam: 8.5, color: C.blanco2 });
    pdf.texto(W - M, 38, 'Extracto de tus finanzas', { tam: 14, negrita: true, color: C.blanco, alinear: 'der' });
    pdf.texto(W - M, 54, `Informe N.º ${datos.numero}`, { tam: 8.5, color: C.blanco2, alinear: 'der' });
  }

  function cabeceraSiguiente() {
    pdf.pagina();
    pdf.rect(0, 0, W, 50, { relleno: C.bosque });
    teja(M, 10, 30);
    pdf.texto(M + 40, 31, 'finko', { tam: 16, negrita: true, color: C.blanco });
    pdf.texto(W - M, 24, recortarTexto(`Informe de ${etiqueta}`, ANCHO / 2, 11, true), { tam: 11, negrita: true, color: C.blanco, alinear: 'der' });
    pdf.texto(W - M, 38, `N.º ${datos.numero}${nombre ? ` · ${nombre}` : ''}`, { tam: 8, color: C.blanco2, alinear: 'der' });
    y = 66;
  }

  function titulo(texto, arriba = y, x = M) {
    pdf.texto(x, arriba, texto, { tam: 11.5, negrita: true, color: C.bosque });
  }

  function caja(arriba, izq, der) {
    pdf.rect(M, arriba, ANCHO, 20, { relleno: C.zona, radio: 5 });
    pdf.texto(M + 9, arriba + 13.5, izq, { tam: 8.5, negrita: true });
    pdf.texto(W - M - 9, arriba + 13.5, der, { tam: 8.5, negrita: true, alinear: 'der' });
    return arriba + 28;
  }

  // ── Hoja 1: el resumen ───────────────────────────────────────

  cabeceraPrincipal();
  // "Generado" lleva fecha y hora: su columna es la más ancha.
  const anchos = [0.22, 0.27, 0.15, 0.36].map(f => f * ANCHO);
  const xCol = anchos.map((_, i) => M + anchos.slice(0, i).reduce((a, b) => a + b, 0));
  [
    ['A nombre de', nombre || 'Tú'],
    ['Periodo', etiqueta],
    ['Cuentas incluidas', `${e.cuentas.length} ${e.cuentas.length === 1 ? 'cuenta' : 'cuentas'}`],
    ['Generado', datos.generado],
  ].forEach(([et, val], i) => {
    pdf.texto(xCol[i], 102, et, { tam: 7.5, color: C.tinta3 });
    pdf.texto(xCol[i], 115, recortarTexto(val, anchos[i] - 10, 9, true), { tam: 9, negrita: true, color: C.tinta });
  });
  pdf.linea(M, 128, W - M, 128, { color: C.linea });

  // La cuenta del periodo.
  titulo('Tu dinero en el periodo', 150);
  const op = 14;
  const anchoCaja = (ANCHO - 3 * op) / 4;
  const y0 = 160;
  const cifra = (x, et, val, { color = C.tinta, fondo = C.zona, claro = false } = {}) => {
    pdf.rect(x, y0, anchoCaja, 46, { relleno: fondo, radio: 8 });
    pdf.texto(x + 10, y0 + 16, et, { tam: 8, color: claro ? C.blanco2 : C.tinta2 });
    pdf.texto(x + 10, y0 + 35, recortarTexto(val, anchoCaja - 16, 13, true), { tam: 13, negrita: true, color });
  };
  const signo = (i, s) => pdf.texto(M + (i + 1) * anchoCaja + (i + 0.5) * op, y0 + 28, s, { tam: 13, negrita: true, color: C.tinta3, alinear: 'centro' });
  cifra(M, 'Empezaste con', _conSigno(e.inicial));
  signo(0, '+');
  cifra(M + (anchoCaja + op), 'Te entró', _pesos(e.entro), { color: C.verde });
  signo(1, '-');
  cifra(M + 2 * (anchoCaja + op), 'Te salió', _pesos(e.salio), { color: C.rojo });
  signo(2, '=');
  cifra(M + 3 * (anchoCaja + op), e.enCurso ? 'Hoy tienes' : 'Terminaste con', _conSigno(e.final), { color: C.blanco, fondo: C.bosque, claro: true });

  const dif = e.final - e.inicial;
  const sujeto = e.enCurso ? 'Hasta hoy tienes' : 'Terminaste el periodo con';
  const metas = e.aMetas > 0 ? `, y separaste ${_pesos(e.aMetas)} para tus metas` : '';
  const frase = dif === 0
    ? `${sujeto} lo mismo que al empezarlo${metas}.`
    : `${sujeto} ${_pesos(dif)} ${dif > 0 ? 'más' : 'menos'} que al empezarlo${metas}.`;
  pdf.texto(M, 224, frase, { tam: 9, color: C.tinta2 });
  let yNota = 224;
  if (datos.resumen.aproximado) {
    yNota += 12;
    pdf.texto(M, yNota, recortarTexto(`Los saldos son aproximados: antes del ${fechaLarga(DIA_AJUSTES_CON_FILA)} los cambios a mano del saldo no quedaban registrados.`, ANCHO, 7.5), { tam: 7.5, color: C.tinta3 });
  }

  // La curva del saldo total, día por día.
  const cy = yNota + 12; const ch = 64;
  const valores = [e.inicial, ...e.serie];
  const max = Math.max(...valores); const min = Math.min(...valores);
  const rango = max - min || 1;
  const px = (i) => M + (i / Math.max(1, e.dias)) * ANCHO;
  // Sin cambios en el periodo, la línea va por la mitad y no hay punto más bajo que marcar.
  const py = (v) => (max === min ? cy + ch / 2 : cy + ch - ((v - min) / rango) * (ch - 6) - 3);
  pdf.polilinea(valores.map((v, i) => [px(i), py(v)]), { color: C.bosque, grosor: 1.4, relleno: C.curva, base: cy + ch });
  pdf.linea(M, py(e.inicial), W - M, py(e.inicial), { color: C.tinta3, grosor: 0.4, punteada: true });
  const iBajo = Math.round((Date.parse(`${e.bajo.fecha}T00:00:00Z`) - Date.parse(`${e.desde}T00:00:00Z`)) / 86_400_000) + 1;
  if (max > min) pdf.circulo(px(iBajo), py(e.bajo.saldo), 3, { relleno: C.rojo });
  pdf.texto(M, cy + ch + 12, _diaCorto(e.desde), { tam: 7.5, color: C.tinta3 });
  pdf.texto(W - M, cy + ch + 12, _diaCorto(e.corte), { tam: 7.5, color: C.tinta3, alinear: 'der' });
  if (max > min) pdf.texto(W / 2, cy + ch + 12, `Punto más bajo: ${_conSigno(e.bajo.saldo)} el ${_diaCorto(e.bajo.fecha)}`, { tam: 7.5, negrita: true, color: C.rojo, alinear: 'centro' });

  // Los indicadores.
  const yi = cy + ch + 24; const ci = (ANCHO - 3 * 8) / 4;
  const pct = (v) => (e.entro > 0 ? `${Math.round(v / e.entro * 100)} % de lo que te entró` : 'En el periodo no te entró dinero');
  [
    ['Separaste para tus metas', _pesos(e.aMetas), pct(e.aMetas)],
    ['Pagaste a tus deudas', _pesos(e.aDeudas), pct(e.aDeudas)],
    ['4x1000 que pagaste', _pesos(e.gmf), 'Impuesto a los movimientos'],
    ['Movimientos', String(e.filas.length), `${e.entreCuentas} entre tus cuentas`],
  ].forEach(([et, val, sub], i) => {
    const x = M + i * (ci + 8);
    pdf.rect(x, yi, ci, 46, { borde: C.linea, grosor: 0.75, radio: 8 });
    pdf.texto(x + 9, yi + 13, recortarTexto(et, ci - 14, 7.5), { tam: 7.5, color: C.tinta3 });
    pdf.texto(x + 9, yi + 28, recortarTexto(val, ci - 14, 11.5, true), { tam: 11.5, negrita: true, color: C.tinta });
    pdf.texto(x + 9, yi + 39, recortarTexto(sub, ci - 14, 7), { tam: 7, color: C.tinta2 });
  });

  // En qué se fue tu dinero.
  const yc = yi + 68; const colIzq = 272; const xDer = M + colIzq + 20; const anchoDer = W - M - xDer;
  titulo('En qué se fue tu dinero', yc);
  let yy = yc + 14;
  const tope = Math.max(1, ...e.categorias.map(c => c.monto));
  if (e.categorias.length === 0) {
    pdf.texto(M, yy + 8, 'En el periodo no salió dinero de tus cuentas.', { tam: 8.5, color: C.tinta2 });
    yy += 16;
  }
  e.categorias.forEach((c, i) => {
    const color = c.nombre === 'Otras' ? GRIS_OTRAS : PALETA[i % PALETA.length];
    pdf.circulo(M + 3.5, yy + 5, 3, { relleno: color });
    pdf.texto(M + 11, yy + 8, recortarTexto(c.nombre, 86, 8.5), { tam: 8.5, color: C.tinta });
    pdf.rect(M + 100, yy + 2, 80, 6.5, { relleno: C.zona, radio: 3.2 });
    pdf.rect(M + 100, yy + 2, Math.max(3, 80 * c.monto / tope), 6.5, { relleno: color, radio: 3.2 });
    pdf.texto(M + 242, yy + 8, _pesos(c.monto), { tam: 8.5, negrita: true, color: C.tinta, alinear: 'der' });
    pdf.texto(M + colIzq, yy + 8, `${e.salio > 0 ? Math.round(c.monto / e.salio * 100) : 0} %`, { tam: 7.5, color: C.tinta3, alinear: 'der' });
    yy += 16;
  });
  const finIzq = yy;

  // Tus cuentas.
  titulo('Tus cuentas', yc, xDer);
  let yr = yc + 16;
  const xs = [xDer, xDer + anchoDer - 108, xDer + anchoDer - 54, xDer + anchoDer];
  const enc = { tam: 7.5, negrita: true, color: C.tinta3 };
  pdf.texto(xs[0], yr, 'Cuenta', enc);
  pdf.texto(xs[1], yr, 'Inicio', { ...enc, alinear: 'der' });
  pdf.texto(xs[2], yr, 'Final', { ...enc, alinear: 'der' });
  pdf.texto(xs[3], yr, 'Cambio', { ...enc, alinear: 'der' });
  pdf.linea(xDer, yr + 4, W - M, yr + 4, { color: C.bosque, grosor: 1 });
  yr += 15;
  const filaCuenta = (nom, ini, fin, negrita) => {
    const cambio = fin - ini;
    pdf.texto(xs[0], yr, recortarTexto(nom, anchoDer - 160, 8, negrita), { tam: 8, negrita, color: C.tinta });
    pdf.texto(xs[1], yr, _conSigno(ini), { tam: 8, negrita, color: C.tinta, alinear: 'der' });
    pdf.texto(xs[2], yr, _conSigno(fin), { tam: 8, negrita, color: C.tinta, alinear: 'der' });
    pdf.texto(xs[3], yr, _cambio(cambio), { tam: 8, negrita, color: cambio < 0 ? C.rojo : cambio > 0 ? C.verde : C.tinta2, alinear: 'der' });
  };
  const visibles = e.cuentas.length > 10 ? e.cuentas.slice(0, 9) : e.cuentas;
  for (const c of visibles) {
    filaCuenta(c.nombre, c.inicial, c.final, false);
    pdf.linea(xDer, yr + 5, W - M, yr + 5, { color: C.linea });
    yr += 15;
  }
  if (visibles.length < e.cuentas.length) {
    const resto = e.cuentas.slice(visibles.length);
    filaCuenta(`${resto.length} cuentas más`, resto.reduce((a, c) => a + c.inicial, 0), resto.reduce((a, c) => a + c.final, 0), false);
    yr += 15;
  }
  pdf.linea(xDer, yr - 10, W - M, yr - 10, { color: C.bosque, grosor: 1 });
  filaCuenta('Total', e.inicial, e.final, true);
  yr += 8;

  // Lo que viene.
  y = Math.max(finIzq, yr) + 18;
  const mesQueViene = e.vienen[0]?.fecha;
  titulo(`Lo que viene${mesQueViene ? ` en ${fechaLarga(mesQueViene).split(' de ').slice(1).join(' de ')}` : ''}`);
  y += 15;
  if (e.vienen.length === 0) {
    pdf.texto(M, y + 2, 'No tienes gastos fijos ni cuotas de deudas por pagar el mes que viene.', { tam: 8.5, color: C.tinta2 });
  } else {
    pdf.texto(M, y, 'Fecha', enc);
    pdf.texto(M + 60, y, 'Pago', enc);
    pdf.texto(M + 340, y, 'Tipo', enc);
    pdf.texto(W - M, y, 'Valor', { ...enc, alinear: 'der' });
    pdf.linea(M, y + 4, W - M, y + 4, { color: C.bosque, grosor: 1 });
    y += 15;
    const caben = Math.max(1, Math.floor((LIMITE - y - 14) / 14));
    const vis = e.vienen.length > caben ? e.vienen.slice(0, caben - 1) : e.vienen;
    for (const v of vis) {
      pdf.texto(M, y, _diaCorto(v.fecha), { tam: 8, color: C.tinta });
      pdf.texto(M + 60, y, recortarTexto(v.descripcion, 270, 8), { tam: 8, color: C.tinta });
      pdf.texto(M + 340, y, v.tipo, { tam: 8, color: C.tinta2 });
      pdf.texto(W - M, y, _pesos(v.monto), { tam: 8, color: C.tinta, alinear: 'der' });
      pdf.linea(M, y + 4.5, W - M, y + 4.5, { color: C.linea });
      y += 14;
    }
    if (vis.length < e.vienen.length) {
      const resto = e.vienen.length - vis.length;
      pdf.texto(M, y, `Y ${resto} ${resto === 1 ? 'pago más' : 'pagos más'}: míralos en el Calendario de Finko.`, { tam: 8, color: C.tinta2 });
      y += 14;
    }
    pdf.texto(M, y + 2, 'Total por pagar', { tam: 8.5, negrita: true, color: C.tinta });
    pdf.texto(W - M, y + 2, _pesos(e.vienen.reduce((a, v) => a + v.monto, 0)), { tam: 8.5, negrita: true, color: C.tinta, alinear: 'der' });
  }

  // ── Los movimientos, con el saldo total corrido ──────────────

  const X = { fecha: M, desc: M + 44, cuenta: M + 250, entro: M + 418, salio: M + 480, saldo: W - M };
  function encabezadoTabla() {
    pdf.texto(X.fecha, y, 'Fecha', enc);
    pdf.texto(X.desc, y, 'Descripción', enc);
    pdf.texto(X.cuenta, y, 'Cuenta', enc);
    pdf.texto(X.entro, y, 'Entró', { ...enc, alinear: 'der' });
    pdf.texto(X.salio, y, 'Salió', { ...enc, alinear: 'der' });
    pdf.texto(X.saldo, y, 'Saldo total', { ...enc, alinear: 'der' });
    pdf.linea(M, y + 5, W - M, y + 5, { color: C.bosque, grosor: 1 });
    y += 9;
  }

  cabeceraSiguiente();
  y = caja(y, `Saldo total al empezar, el ${_diaCorto(e.desde)}`, _conSigno(e.inicial)) + 6;
  encabezadoTabla();
  if (e.filas.length === 0) {
    pdf.texto(M, y + 14, 'No registraste movimientos que cambiaran tus cuentas en el periodo.', { tam: 8.5, color: C.tinta2 });
    y += 24;
  }
  const alto = 25;
  for (const fl of e.filas) {
    if (y + alto > LIMITE) {
      const antes = _conSigno(fl.saldo - fl.entro + fl.salio);
      caja(y + 4, `Pasa a la página ${pdf.paginas + 1}`, antes);
      const pag = pdf.paginas;
      cabeceraSiguiente();
      y = caja(y, `Viene de la página ${pag}`, antes) + 6;
      encabezadoTabla();
    }
    if (fl.entreCuentas) pdf.rect(M, y, ANCHO, alto, { relleno: C.zona });
    pdf.texto(X.fecha, y + 11, _fechaFila(fl.fecha), { tam: 8, color: C.tinta2 });
    pdf.texto(X.desc, y + 11, recortarTexto(fl.descripcion, X.cuenta - X.desc - 10, 8.5), { tam: 8.5, color: fl.entreCuentas ? C.tinta2 : C.tinta });
    const sub = fl.entreCuentas
      ? `Entre tus cuentas${fl.salio > 0 ? ': lo que sale es el 4x1000 o la comisión' : ', no cambia tu total'}`
      : `${fl.categoria}${fl.gmf > 0 ? `, incluye ${_pesos(fl.gmf)} de 4x1000` : ''}`;
    pdf.texto(X.desc, y + 20.5, recortarTexto(sub, X.cuenta - X.desc - 10, 7), { tam: 7, color: C.tinta3 });
    pdf.texto(X.cuenta, y + 11, recortarTexto(fl.cuenta, X.entro - X.cuenta - 58, 8), { tam: 8, color: C.tinta2 });
    if (fl.entro > 0) pdf.texto(X.entro, y + 11, _pesos(fl.entro), { tam: 8.5, color: C.verde, alinear: 'der' });
    if (fl.salio > 0) pdf.texto(X.salio, y + 11, _pesos(fl.salio), { tam: 8.5, color: C.tinta, alinear: 'der' });
    pdf.texto(X.saldo, y + 11, _conSigno(fl.saldo), { tam: 8.5, color: C.tinta, alinear: 'der' });
    pdf.linea(M, y + alto, W - M, y + alto, { color: C.linea, grosor: 0.4 });
    y += alto;
  }
  pdf.linea(M, y + 1, W - M, y + 1, { color: C.bosque, grosor: 1 });
  pdf.texto(X.fecha, y + 14, 'Totales del periodo', { tam: 8.5, negrita: true, color: C.tinta });
  pdf.texto(X.entro, y + 14, _pesos(e.entro), { tam: 8.5, negrita: true, color: C.verde, alinear: 'der' });
  pdf.texto(X.salio, y + 14, _pesos(e.salio), { tam: 8.5, negrita: true, color: C.tinta, alinear: 'der' });
  pdf.texto(X.saldo, y + 14, _conSigno(e.final), { tam: 8.5, negrita: true, color: C.tinta, alinear: 'der' });
  y += 24;
  if (e.sinCuenta > 0) {
    pdf.texto(M, y + 4, `${e.sinCuenta} ${e.sinCuenta === 1 ? 'movimiento no aparece porque no tiene cuenta' : 'movimientos no aparecen porque no tienen cuenta'} o no cambió tus saldos.`, { tam: 7.5, color: C.tinta3 });
    y += 14;
  }

  // ── Tus deudas (del informe, ADR 233 D2) ─────────────────────

  if (datos.deudas.length) {
    const filasDeuda = Math.min(datos.deudas.length, 12);
    if (y + 40 + filasDeuda * 15 > LIMITE) cabeceraSiguiente();
    y += 16;
    titulo('Tus deudas');
    y += 15;
    // Debes hoy, Cuota al mes y Pagaste en el periodo: tres columnas de 90 al borde derecho.
    const xd = [M, M + 220, W - M - 180, W - M - 90, W - M];
    pdf.texto(xd[0], y, 'Deuda', enc);
    pdf.texto(xd[1], y, 'Tipo', enc);
    pdf.texto(xd[2], y, 'Debes hoy', { ...enc, alinear: 'der' });
    pdf.texto(xd[3], y, 'Cuota al mes', { ...enc, alinear: 'der' });
    pdf.texto(xd[4], y, 'Pagaste en el periodo', { ...enc, alinear: 'der' });
    pdf.linea(M, y + 4, W - M, y + 4, { color: C.bosque, grosor: 1 });
    y += 15;
    for (const d of datos.deudas) {
      if (y + 15 > LIMITE) { cabeceraSiguiente(); y += 4; }
      pdf.texto(xd[0], y, recortarTexto(d.nombre, 210, 8), { tam: 8, color: C.tinta });
      pdf.texto(xd[1], y, recortarTexto(d.tipo, xd[2] - xd[1] - 70, 8), { tam: 8, color: C.tinta2 });
      pdf.texto(xd[2], y, _pesos(d.debeHoy), { tam: 8, color: C.tinta, alinear: 'der' });
      pdf.texto(xd[3], y, _pesos(d.cuota), { tam: 8, color: C.tinta, alinear: 'der' });
      pdf.texto(xd[4], y, _pesos(d.pagado), { tam: 8, color: C.tinta, alinear: 'der' });
      pdf.linea(M, y + 5, W - M, y + 5, { color: C.linea });
      y += 15;
    }
    y += 4;
  }

  // ── Cómo leer el informe y el aviso ──────────────────────────

  if (y + 160 > LIMITE) cabeceraSiguiente();
  y += 16;
  titulo('Cómo leer este informe');
  y += 14;
  const mitad = (ANCHO - 24) / 2;
  const glosa = [
    ['Saldo total:', 'la suma de todas tus cuentas después de cada movimiento.'],
    ['Entre tus cuentas:', 'dinero que pasaste de una cuenta tuya a otra. No suma como entrada ni como salida.'],
    ['4x1000:', 'el impuesto a los movimientos financieros (GMF) que cobra el banco cuando la cuenta no es la exenta.'],
    ['Separaste para tus metas:', 'lo que enviaste a tus metas y reservas. Sale de tus cuentas, pero sigue siendo tuyo.'],
  ];
  const alturas = [y, y];
  glosa.forEach(([t, txt], i) => {
    const col = i % 2;
    const x = col === 0 ? M : M + mitad + 24;
    let yg = alturas[col];
    const renglones = partirEnRenglones(`${t} ${txt}`, mitad, 8);
    renglones.forEach((r, j) => {
      if (j === 0) {
        pdf.texto(x, yg, t, { tam: 8, negrita: true, color: C.tinta });
        pdf.texto(x + anchoDeTexto(`${t} `, 8, true), yg, r.slice(t.length + 1), { tam: 8, color: C.tinta2 });
      } else {
        pdf.texto(x, yg, r, { tam: 8, color: C.tinta2 });
      }
      yg += 11;
    });
    alturas[col] = yg + 3;
  });
  y = Math.max(...alturas) + 4;
  const aviso = partirEnRenglones('Resume los movimientos que tú registraste en la app, en tu teléfono. No reemplaza el extracto de tu entidad financiera ni sirve como certificación ante terceros. Si una cifra no coincide con tu banco, revisa el movimiento de esa fecha en Finko.', ANCHO - 24, 7.5);
  const altoAviso = 26 + aviso.length * 10;
  pdf.rect(M, y, ANCHO, altoAviso, { borde: C.linea, grosor: 0.75, radio: 8 });
  pdf.texto(M + 12, y + 15, 'Este informe lo hizo Finko, no tu banco.', { tam: 8.5, negrita: true, color: C.tinta });
  aviso.forEach((r, i) => pdf.texto(M + 12, y + 27 + i * 10, r, { tam: 7.5, color: C.tinta2 }));

  // El pie de cada página, ya con el total de páginas (ADR 233 D5).
  const total = pdf.paginas;
  const avisoPie = partirEnRenglones(AVISO_INFORME, ANCHO - 80, 7);
  for (let n = 1; n <= total; n++) {
    pdf.enPagina(n, () => {
      pdf.linea(M, PIE, W - M, PIE, { color: C.linea });
      avisoPie.forEach((t, i) => pdf.texto(M, PIE + 13 + i * 9, t, { tam: 7, color: C.tinta3 }));
      pdf.texto(W - M, PIE + 13, `Página ${n} de ${total}`, { tam: 7.5, color: C.tinta3, alinear: 'der' });
    });
  }

  return pdf.bytes({ fecha });
}
