/**
 * informes/pdf.js - el informe como PDF tamaño carta (ADR 233 D4).
 *
 * Arriba, Finko, "Informe financiero personal", el número, el periodo y la
 * fecha de generación; después el resumen, las cuentas, los gastos por
 * categoría con barras, los movimientos con totales y las deudas (si hay).
 * Una tabla que no cabe sigue en la página siguiente con sus encabezados.
 * Cada página cierra con el aviso de D5 y "Página X de Y". Puro: recibe lo
 * que arma `datosDelInforme()` y devuelve bytes (`infra/pdf.js`).
 */

import { crearPdf, ANCHO_PAGINA, ALTO_PAGINA, recortarTexto, partirEnRenglones } from '../../infra/pdf.js';
import { f } from '../../infra/utils.js';
import { AVISO_INFORME, DIA_AJUSTES_CON_FILA, fechaLarga } from './logic.js';

/**
 * Los colores, de `styles/tokens.css` y del tema claro de `styles/themes.css`.
 * Un PDF no lee variables de CSS, así que van escritos.
 */
const _BOSQUE = '#184e40'; // --fk-brand-bosque
const _CREMA = '#fbf6ec';  // --fk-brand-crema
const _BLANCO = '#ffffff'; // --fk-brand-on
const _TINTA = '#17201d';  // --fk-text-primary (tema claro)
const _GRIS = '#46514c';   // --fk-text-secondary (tema claro)
const _LINEA = '#dcdfdd';  // --fk-border-default (tema claro) sobre blanco

/** Márgenes y zonas de la página, en puntos. */
const _MARGEN = 40;
const _ANCHO = ANCHO_PAGINA - _MARGEN * 2;
const _DERECHA = ANCHO_PAGINA - _MARGEN;
/** Hasta dónde baja el contenido: debajo va el pie. */
const _LIMITE = ALTO_PAGINA - 64;
/** Dónde arranca el contenido en las páginas después de la primera. */
const _ARRIBA_SIGUIENTES = 64;

const _TAM_CELDA = 8.5;
const _ALTO_FILA = 16;
const _ALTO_ENCABEZADO = 18;

/** "18/12/2026". */
function _fecha(iso) {
  const [a, m, d] = String(iso ?? '').split('-');
  return a && m && d ? `${d}/${m}/${a}` : '';
}

/** Un monto en pesos, o vacío si no hay. */
function _pesos(v) {
  return typeof v === 'number' ? f(v) : '';
}

/** "42 %". */
function _parte(p) {
  return `${Math.round((Number(p) || 0) * 100)} %`;
}

/** Suma una columna de números (lo que no es número no cuenta). */
function _suma(filas, clave) {
  return Math.round(filas.reduce((s, x) => s + (typeof x[clave] === 'number' ? x[clave] : 0), 0) * 100) / 100;
}

/**
 * El PDF del informe.
 *
 * @param {ReturnType<typeof import('./logic.js').datosDelInforme>} datos
 * @param {{ fecha?: Date, logo?: { bytes: Uint8Array, ancho: number, alto: number } | null }} [opciones]
 *   `logo`: el isotipo de Finko ya en JPEG; sin él, la cabecera va sin imagen.
 * @returns {Uint8Array}
 */
export function pdfDelInforme(datos, { fecha = new Date(), logo = null } = {}) {
  const pdf = crearPdf({ titulo: `Informe de Finko, ${datos.periodo.etiqueta}`, autor: 'Finko' });
  const r = datos.resumen;
  let y = 0;

  // ── Cabeceras ────────────────────────────────────────────────

  function cabeceraPrincipal() {
    pdf.pagina();
    let x = _MARGEN;
    if (logo?.bytes?.length) {
      pdf.jpeg(logo.bytes, _MARGEN, 34, 40, 40, logo);
      x = _MARGEN + 52;
    }
    pdf.texto(x, 56, 'Finko', { tam: 22, negrita: true, color: _BOSQUE });
    pdf.texto(x, 72, 'Informe financiero personal', { tam: 11, color: _GRIS });
    pdf.texto(_DERECHA, 52, `Informe N.º ${datos.numero}`, { tam: 9, negrita: true, color: _TINTA, alinear: 'der' });
    pdf.texto(_DERECHA, 66, `Generado el ${datos.generado}`, { tam: 8.5, color: _GRIS, alinear: 'der' });
    pdf.linea(_MARGEN, 86, _DERECHA, 86, { color: _BOSQUE, grosor: 1.5 });
    pdf.texto(_MARGEN, 106, 'Periodo', { tam: 9, color: _GRIS });
    pdf.texto(_MARGEN, 124, recortarTexto(datos.periodo.etiqueta, _ANCHO, 15, true), { tam: 15, negrita: true, color: _TINTA });

    const renglones = partirEnRenglones(AVISO_INFORME, _ANCHO - 24, 8.5);
    const alto = 14 + renglones.length * 11;
    pdf.rect(_MARGEN, 136, _ANCHO, alto, { relleno: _CREMA });
    renglones.forEach((t, i) => pdf.texto(_MARGEN + 12, 136 + 18 + i * 11, t, { tam: 8.5, color: _GRIS }));
    y = 136 + alto + 8;
  }

  function cabeceraSiguiente() {
    pdf.pagina();
    pdf.texto(_MARGEN, 34, 'Finko · Informe financiero personal', { tam: 9, negrita: true, color: _BOSQUE });
    pdf.texto(_DERECHA, 34, recortarTexto(`N.º ${datos.numero} · ${datos.periodo.etiqueta}`, _ANCHO / 2, 8), { tam: 8, color: _GRIS, alinear: 'der' });
    pdf.linea(_MARGEN, 42, _DERECHA, 42);
    y = _ARRIBA_SIGUIENTES;
  }

  /** Pasa de página si lo que sigue no cabe. Devuelve si pasó. */
  function asegurar(alto) {
    if (y + alto <= _LIMITE) return false;
    cabeceraSiguiente();
    return true;
  }

  function tituloDeSeccion(texto, altoQueSigue) {
    asegurar(36 + altoQueSigue);
    y += 22;
    pdf.texto(_MARGEN, y, texto, { tam: 12, negrita: true, color: _BOSQUE });
    y += 10;
  }

  function nota(texto) {
    for (const renglon of partirEnRenglones(texto, _ANCHO, 8.5)) {
      asegurar(12);
      y += 12;
      pdf.texto(_MARGEN, y, renglon, { tam: 8.5, color: _GRIS });
    }
  }

  // ── Tablas ───────────────────────────────────────────────────

  /**
   * Una fila de celdas. Una celda es un texto o `{ barra: 0..1 }`.
   *
   * @param {Array<{ ancho: number, alinear?: 'izq'|'der' }>} columnas
   * @param {Array<string|{ barra: number }>} valores
   * @param {{ negrita?: boolean, color?: string }} [estilo]
   */
  function celdas(columnas, valores, { negrita = false, color = _TINTA } = {}) {
    let x = _MARGEN;
    const base = y + 11;
    columnas.forEach((c, i) => {
      const v = valores[i];
      if (v && typeof v === 'object' && 'barra' in v) {
        const largo = Math.max(0, Math.min(1, v.barra)) * (c.ancho - 12);
        if (largo > 0) pdf.rect(x + 6, y + 4, Math.max(largo, 1.5), _ALTO_FILA - 8, { relleno: _BOSQUE });
      } else {
        const texto = recortarTexto(v ?? '', c.ancho - 12, _TAM_CELDA, negrita);
        if (c.alinear === 'der') pdf.texto(x + c.ancho - 6, base, texto, { tam: _TAM_CELDA, negrita, color, alinear: 'der' });
        else pdf.texto(x + 6, base, texto, { tam: _TAM_CELDA, negrita, color });
      }
      x += c.ancho;
    });
  }

  function encabezados(columnas) {
    pdf.rect(_MARGEN, y, _ANCHO, _ALTO_ENCABEZADO, { relleno: _BOSQUE });
    let x = _MARGEN;
    for (const c of columnas) {
      const texto = recortarTexto(c.nombre, c.ancho - 12, _TAM_CELDA, true);
      if (c.alinear === 'der') pdf.texto(x + c.ancho - 6, y + 12, texto, { tam: _TAM_CELDA, negrita: true, color: _BLANCO, alinear: 'der' });
      else pdf.texto(x + 6, y + 12, texto, { tam: _TAM_CELDA, negrita: true, color: _BLANCO });
      x += c.ancho;
    }
    y += _ALTO_ENCABEZADO;
  }

  /**
   * Una tabla con su título. Si no cabe, sigue en la página siguiente y
   * repite los encabezados. Sin filas, dice `vacio`.
   */
  function tabla({ titulo, columnas, filas, total = null, vacio }) {
    tituloDeSeccion(titulo, _ALTO_ENCABEZADO + _ALTO_FILA * Math.min(2, Math.max(1, filas.length)));
    if (!filas.length) {
      nota(vacio);
      return;
    }
    y += 4;
    encabezados(columnas);
    filas.forEach((fila, i) => {
      if (asegurar(_ALTO_FILA)) encabezados(columnas);
      if (i % 2 === 1) pdf.rect(_MARGEN, y, _ANCHO, _ALTO_FILA, { relleno: _CREMA });
      celdas(columnas, fila);
      y += _ALTO_FILA;
      pdf.linea(_MARGEN, y, _DERECHA, y);
    });
    if (total) {
      if (asegurar(_ALTO_FILA + 2)) encabezados(columnas);
      pdf.linea(_MARGEN, y, _DERECHA, y, { color: _BOSQUE, grosor: 1 });
      celdas(columnas, total, { negrita: true });
      y += _ALTO_FILA;
    }
  }

  // ── El contenido ─────────────────────────────────────────────

  cabeceraPrincipal();

  // Resumen: tres cajas y dos con los saldos.
  const aprox = r.aproximado ? ' (aproximado)' : '';
  tituloDeSeccion('Tu periodo en cifras', 52 * 2 + 10);
  y += 6;
  const caja = (x, ancho, etiqueta, valor) => {
    pdf.rect(x, y, ancho, 52, { borde: _LINEA, grosor: 0.75 });
    pdf.texto(x + 10, y + 18, recortarTexto(etiqueta, ancho - 20, 9), { tam: 9, color: _GRIS });
    pdf.texto(x + 10, y + 40, recortarTexto(valor, ancho - 20, 16, true), { tam: 16, negrita: true, color: _TINTA });
  };
  const tercio = (_ANCHO - 20) / 3;
  caja(_MARGEN, tercio, 'Lo que entró', f(r.ingresos));
  caja(_MARGEN + tercio + 10, tercio, 'Lo que salió', f(r.gastos));
  caja(_MARGEN + (tercio + 10) * 2, tercio, 'Diferencia', f(r.diferencia));
  y += 62;
  const mitad = (_ANCHO - 10) / 2;
  caja(_MARGEN, mitad, `Saldo de tus cuentas al inicio${aprox}`, f(r.saldoInicio));
  caja(_MARGEN + mitad + 10, mitad, `Saldo de tus cuentas al final${aprox}`, f(r.saldoFin));
  y += 52;
  if (r.aproximado) {
    y += 4;
    nota(`Los saldos son aproximados: antes del ${fechaLarga(DIA_AJUSTES_CON_FILA)} los cambios a mano del saldo no quedaban registrados.`);
  }

  tabla({
    titulo: r.aproximado ? 'Tus cuentas (saldos aproximados)' : 'Tus cuentas',
    columnas: [
      { nombre: 'Cuenta', ancho: 160 },
      { nombre: 'Tipo', ancho: 82 },
      { nombre: 'Saldo al inicio', ancho: 96, alinear: 'der' },
      { nombre: 'Lo que se movió', ancho: 98, alinear: 'der' },
      { nombre: 'Saldo al final', ancho: 96, alinear: 'der' },
    ],
    filas: datos.cuentas.map(c => [c.nombre, c.tipo, f(c.inicio), f(c.movimiento), f(c.fin)]),
    total: ['Total', '', f(_suma(datos.cuentas, 'inicio')), f(_suma(datos.cuentas, 'movimiento')), f(_suma(datos.cuentas, 'fin'))],
    vacio: 'No tenías cuentas en este periodo.',
  });

  // La barra más larga es la categoría que más pesa; las demás, en proporción.
  const mayor = Math.max(0, ...datos.porCategoria.map(c => c.parte));
  tabla({
    titulo: 'Gastos por categoría',
    columnas: [
      { nombre: 'Categoría', ancho: 170 },
      { nombre: '', ancho: 222 },
      { nombre: 'Total', ancho: 90, alinear: 'der' },
      { nombre: 'Parte', ancho: 50, alinear: 'der' },
    ],
    filas: datos.porCategoria.map(c => [c.categoria, { barra: mayor > 0 ? c.parte / mayor : 0 }, f(c.total), _parte(c.parte)]),
    total: ['Total', '', f(r.gastos), datos.porCategoria.length ? '100 %' : '0 %'],
    vacio: 'No registraste gastos en este periodo.',
  });

  tabla({
    titulo: 'Movimientos',
    columnas: [
      { nombre: 'Fecha', ancho: 58 },
      { nombre: 'Descripción', ancho: 168 },
      { nombre: 'Categoría', ancho: 90 },
      { nombre: 'Cuenta', ancho: 76 },
      { nombre: 'Entrada', ancho: 70, alinear: 'der' },
      { nombre: 'Salida', ancho: 70, alinear: 'der' },
    ],
    filas: datos.movimientos.map(m => [_fecha(m.fecha), m.descripcion, m.categoria, m.cuenta, _pesos(m.entrada), _pesos(m.salida)]),
    total: ['Total', '', '', '', f(_suma(datos.movimientos, 'entrada')), f(_suma(datos.movimientos, 'salida'))],
    vacio: 'No registraste movimientos en este periodo.',
  });

  if (datos.deudas.length) {
    tabla({
      titulo: 'Tus deudas',
      columnas: [
        { nombre: 'Deuda', ancho: 160 },
        { nombre: 'Tipo', ancho: 92 },
        { nombre: 'Lo que debes hoy', ancho: 96, alinear: 'der' },
        { nombre: 'Cuota al mes', ancho: 84, alinear: 'der' },
        { nombre: 'Pagaste en el periodo', ancho: 100, alinear: 'der' },
      ],
      filas: datos.deudas.map(d => [d.nombre, d.tipo, f(d.debeHoy), f(d.cuota), f(d.pagado)]),
      total: ['Total', '', f(_suma(datos.deudas, 'debeHoy')), f(_suma(datos.deudas, 'cuota')), f(_suma(datos.deudas, 'pagado'))],
    });
  }

  // El pie de cada página, ya con el total de páginas.
  const total = pdf.paginas;
  const avisoPie = partirEnRenglones(AVISO_INFORME, _ANCHO - 90, 7.5);
  for (let n = 1; n <= total; n++) {
    pdf.enPagina(n, () => {
      pdf.linea(_MARGEN, _LIMITE + 14, _DERECHA, _LIMITE + 14);
      avisoPie.forEach((t, i) => pdf.texto(_MARGEN, _LIMITE + 28 + i * 10, t, { tam: 7.5, color: _GRIS }));
      pdf.texto(_DERECHA, _LIMITE + 28, `Página ${n} de ${total}`, { tam: 8, color: _GRIS, alinear: 'der' });
    });
  }

  return pdf.bytes({ fecha });
}
