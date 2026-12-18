/**
 * informes/excel.js - el informe como libro de Excel (ADR 233 D3).
 *
 * Una hoja por bloque: Resumen, Movimientos, Gastos, Ingresos, Cuentas y
 * Deudas (si hay). Cada una abre con su título, el periodo y el aviso de que
 * no es un extracto (D5); los encabezados quedan fijos y con filtro, y los
 * totales son fórmulas con su valor ya calculado. Puro: recibe lo que arma
 * `datosDelInforme()` y devuelve bytes (`infra/xlsx.js`).
 */

import { armarXlsx, letraColumna } from '../../infra/xlsx.js';
import { AVISO_INFORME } from './logic.js';

/** La fila de los encabezados en las hojas de tabla (título, periodo, aviso, vacía). */
const _FILA_ENCABEZADO = 5;

/** El texto del periodo bajo el título de cada hoja. */
function _lineaPeriodo(datos) {
  return `Periodo: ${datos.periodo.etiqueta} · Informe ${datos.numero}`;
}

/**
 * Una hoja de tabla: título, periodo, aviso, encabezados en la fila 5, las
 * filas y una fila de total con SUMA en las columnas de pesos.
 *
 * @param {object} datos Lo de `datosDelInforme()`.
 * @param {{ nombre: string, titulo: string, columnas: Array<{ nombre: string, ancho: number, tipo?: 'fecha'|'pesos' }>, filas: Array<Array<string|number|null|object>>, sinTotal?: boolean }} tabla
 */
function _hojaDeTabla(datos, { nombre, titulo, columnas, filas, sinTotal = false }) {
  const ultima = letraColumna(columnas.length - 1);
  const primeraDato = _FILA_ENCABEZADO + 1;
  const ultimaDato = _FILA_ENCABEZADO + filas.length;
  const celdas = [
    [{ v: titulo, estilo: 'titulo' }],
    [_lineaPeriodo(datos)],
    [{ v: AVISO_INFORME, estilo: 'aviso' }],
    [],
    columnas.map(c => ({ v: c.nombre, estilo: c.tipo === 'pesos' ? 'encabezadoNum' : 'encabezado' })),
    ...filas.map(fila => fila.map((v, i) => {
      if (v == null || v === '') return null;
      if (typeof v === 'object') return v;
      const tipo = columnas[i].tipo;
      return tipo ? { v, estilo: tipo } : v;
    })),
  ];
  if (!sinTotal) {
    celdas.push(columnas.map((c, i) => {
      if (i === 0) return { v: 'Total', estilo: 'total' };
      if (c.tipo !== 'pesos') return { v: '', estilo: 'total' };
      const col = letraColumna(i);
      const suma = filas.reduce((s, fila) => s + (typeof fila[i] === 'number' ? fila[i] : (typeof fila[i]?.v === 'number' ? fila[i].v : 0)), 0);
      return {
        f: filas.length ? `SUM(${col}${primeraDato}:${col}${ultimaDato})` : '0',
        v: Math.round(suma * 100) / 100,
        estilo: 'totalPesos',
      };
    }));
  }
  return {
    nombre,
    filas: celdas,
    anchos: columnas.map(c => c.ancho),
    fijarFilas: _FILA_ENCABEZADO,
    filtro: filas.length ? `A${_FILA_ENCABEZADO}:${ultima}${ultimaDato}` : undefined,
    combinar: [`A3:${ultima}3`],
    alturas: { 3: 26 },
    pie: AVISO_INFORME,
  };
}

/** La fila del total en una hoja de tabla con `n` filas. */
function _filaTotal(n) {
  return _FILA_ENCABEZADO + n + 1;
}

/**
 * El libro de Excel del informe.
 *
 * @param {ReturnType<typeof import('./logic.js').datosDelInforme>} datos
 * @param {{ fecha?: Date }} [opciones]
 * @returns {Uint8Array}
 */
export function excelDelInforme(datos, { fecha = new Date() } = {}) {
  const r = datos.resumen;

  const movimientos = _hojaDeTabla(datos, {
    nombre: 'Movimientos',
    titulo: 'Movimientos',
    columnas: [
      { nombre: 'Fecha', ancho: 12, tipo: 'fecha' },
      { nombre: 'Descripción', ancho: 38 },
      { nombre: 'Categoría', ancho: 20 },
      { nombre: 'Cuenta', ancho: 20 },
      { nombre: 'Entrada', ancho: 15, tipo: 'pesos' },
      { nombre: 'Salida', ancho: 15, tipo: 'pesos' },
    ],
    filas: datos.movimientos.map(m => [m.fecha, m.descripcion, m.categoria, m.cuenta, m.entrada, m.salida]),
  });

  const columnasRegistro = [
    { nombre: 'Fecha', ancho: 12, tipo: 'fecha' },
    { nombre: 'Descripción', ancho: 38 },
    { nombre: 'Categoría', ancho: 20 },
    { nombre: 'Cuenta', ancho: 20 },
    { nombre: 'Valor', ancho: 15, tipo: 'pesos' },
  ];
  const aFila = (g) => [g.fecha, g.descripcion, g.categoria, g.cuenta, g.monto];
  const gastos = _hojaDeTabla(datos, { nombre: 'Gastos', titulo: 'Gastos', columnas: columnasRegistro, filas: datos.gastos.map(aFila) });
  const ingresos = _hojaDeTabla(datos, { nombre: 'Ingresos', titulo: 'Ingresos', columnas: columnasRegistro, filas: datos.ingresos.map(aFila) });

  const primeraCuenta = _FILA_ENCABEZADO + 1;
  const cuentas = _hojaDeTabla(datos, {
    nombre: 'Cuentas',
    titulo: r.aproximado ? 'Tus cuentas (saldos aproximados)' : 'Tus cuentas',
    columnas: [
      { nombre: 'Cuenta', ancho: 26 },
      { nombre: 'Tipo', ancho: 14 },
      { nombre: 'Saldo al inicio', ancho: 17, tipo: 'pesos' },
      { nombre: 'Lo que se movió', ancho: 17, tipo: 'pesos' },
      { nombre: 'Saldo al final', ancho: 17, tipo: 'pesos' },
    ],
    filas: datos.cuentas.map((c, i) => [
      c.nombre, c.tipo, c.inicio, c.movimiento,
      { f: `C${primeraCuenta + i}+D${primeraCuenta + i}`, v: c.fin, estilo: 'pesos' },
    ]),
  });

  const hojas = [movimientos, gastos, ingresos, cuentas];
  if (datos.deudas.length) {
    hojas.push(_hojaDeTabla(datos, {
      nombre: 'Deudas',
      titulo: 'Tus deudas',
      columnas: [
        { nombre: 'Deuda', ancho: 26 },
        { nombre: 'Tipo', ancho: 18 },
        { nombre: 'Lo que debes hoy', ancho: 18, tipo: 'pesos' },
        { nombre: 'Cuota al mes', ancho: 15, tipo: 'pesos' },
        { nombre: 'Pagaste en el periodo', ancho: 20, tipo: 'pesos' },
      ],
      filas: datos.deudas.map(d => [d.nombre, d.tipo, d.debeHoy, d.cuota, d.pagado]),
    }));
  }

  // El resumen lee los totales de las otras hojas: si editas una, cambia.
  const totalGastos = `'Gastos'!E${_filaTotal(datos.gastos.length)}`;
  const totalIngresos = `'Ingresos'!E${_filaTotal(datos.ingresos.length)}`;
  const filaTotalCuentas = _filaTotal(datos.cuentas.length);
  const aprox = r.aproximado ? ' (aproximado)' : '';
  const inicioCategorias = 17;
  const finCategorias = inicioCategorias + datos.porCategoria.length - 1;
  const totalCategorias = inicioCategorias + datos.porCategoria.length;
  const resumen = {
    nombre: 'Resumen',
    anchos: [36, 18, 12],
    filas: [
      [{ v: 'Informe de Finko', estilo: 'titulo' }],
      [`Informe financiero personal · N.º ${datos.numero}`],
      [{ v: AVISO_INFORME, estilo: 'aviso' }],
      [],
      ['Periodo', datos.periodo.etiqueta],
      ['Generado el', datos.generado],
      [],
      [{ v: 'Tu periodo en cifras', estilo: 'subtitulo' }],
      ['Ingresos', { f: totalIngresos, v: r.ingresos, estilo: 'pesos' }],
      ['Gastos', { f: totalGastos, v: r.gastos, estilo: 'pesos' }],
      ['Diferencia', { f: 'B9-B10', v: r.diferencia, estilo: 'pesos' }],
      [`Saldo de tus cuentas al inicio${aprox}`, { f: `'Cuentas'!C${filaTotalCuentas}`, v: r.saldoInicio, estilo: 'pesos' }],
      [`Saldo de tus cuentas al final${aprox}`, { f: `'Cuentas'!E${filaTotalCuentas}`, v: r.saldoFin, estilo: 'pesos' }],
      [],
      [{ v: 'Gastos por categoría', estilo: 'subtitulo' }],
      [{ v: 'Categoría', estilo: 'encabezado' }, { v: 'Total', estilo: 'encabezadoNum' }, { v: 'Parte', estilo: 'encabezadoNum' }],
      ...datos.porCategoria.map((c, i) => [
        c.categoria,
        { v: c.total, estilo: 'pesos' },
        { f: `IF($B$${totalCategorias}=0,0,B${inicioCategorias + i}/$B$${totalCategorias})`, v: c.parte, estilo: 'porcentaje' },
      ]),
      [
        { v: 'Total', estilo: 'total' },
        { f: datos.porCategoria.length ? `SUM(B${inicioCategorias}:B${finCategorias})` : '0', v: r.gastos, estilo: 'totalPesos' },
        { v: datos.porCategoria.length ? 1 : 0, estilo: 'totalPorcentaje' },
      ],
    ],
    combinar: ['A3:C3'],
    alturas: { 3: 26 },
    pie: AVISO_INFORME,
  };

  return armarXlsx({ hojas: [resumen, ...hojas], titulo: `Informe de Finko, ${datos.periodo.etiqueta}`, fecha });
}
