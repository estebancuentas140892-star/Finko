/**
 * informes.test.js - el informe en Excel y en PDF (MEJ.5, ADR 233).
 *
 * - `infra/zip.js`: el CRC-32 y un ZIP que se vuelve a leer igual.
 * - `infra/xlsx.js`: letras de columna, fechas de Excel y un libro con sus
 *   hojas, filtros, filas fijas, fórmulas con su valor y texto escapado.
 * - `informes/logic.js`: el periodo, su nombre, los totales, los saldos al
 *   inicio y al final, lo aproximado y las deudas.
 * - `informes/excel.js`: las hojas y las fórmulas del resumen.
 * - `infra/pdf.js`: el texto en WinAnsi, los anchos de Helvetica, los
 *   renglones y un PDF con su tabla de referencias bien hecha.
 * - `informes/pdf.js`: la cabecera, el aviso y el número en cada página, las
 *   tablas que siguen en otra página y el logo.
 * - La hoja "Tu informe": se abre, cuenta los movimientos del periodo y
 *   descarga un .pdf o un .xlsx; en el perfil de un niño no se abre.
 *
 * Todos los datos son inventados.
 */
import { describe, it, expect, beforeAll, beforeEach, afterEach, vi } from 'vitest';
import { S, createInitialState } from '../../modules/core/state.js';
import { crc32, armarZip } from '../../modules/infra/zip.js';
import { armarXlsx, letraColumna, serieDeFecha } from '../../modules/infra/xlsx.js';
import {
  datosDelInforme, rangoDelInforme, etiquetaDePeriodo, numeroDeInforme, fechaLarga,
  AVISO_INFORME, DIA_AJUSTES_CON_FILA, PERIODOS_INFORME,
} from '../../modules/dominio/informes/logic.js';
import { excelDelInforme } from '../../modules/dominio/informes/excel.js';
import { aWinAnsi, anchoDeTexto, recortarTexto, partirEnRenglones, crearPdf } from '../../modules/infra/pdf.js';
import { pdfDelInforme } from '../../modules/dominio/informes/pdf.js';
import { htmlHojaInforme, textoDelPeriodo, textoDelBoton } from '../../modules/dominio/informes/view.js';
import { initInformes } from '../../modules/dominio/informes/index.js';
import { dispatch } from '../../modules/ui/actions.js';
import { entrarComo, esPerfilNino } from '../../modules/infra/perfiles.js';

/** Lee un ZIP sin comprimir: { ruta: texto }. Basta para lo que arma `armarZip`. */
function leerZip(bytes) {
  const vista = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const texto = new globalThis.TextDecoder();
  const archivos = {};
  let i = 0;
  while (vista.getUint32(i, true) === 0x04034B50) {
    const tam = vista.getUint32(i + 18, true);
    const largoNombre = vista.getUint16(i + 26, true);
    const nombre = texto.decode(bytes.subarray(i + 30, i + 30 + largoNombre));
    const inicio = i + 30 + largoNombre;
    archivos[nombre] = { texto: texto.decode(bytes.subarray(inicio, inicio + tam)), crc: vista.getUint32(i + 14, true), bytes: bytes.subarray(inicio, inicio + tam) };
    i = inicio + tam;
  }
  return archivos;
}

/** Los bytes de un PDF como texto, un byte por carácter. */
const latin1 = (bytes) => Array.from(bytes, b => String.fromCharCode(b)).join('');

/** Los textos de cada página de un PDF sin comprimir, en el orden en que se dibujan. */
function textosPorPagina(bytes) {
  const pdf = latin1(bytes);
  const flujos = [...pdf.matchAll(/\d+ 0 obj\n<< \/Length \d+ >>\nstream\n([\s\S]*?)\nendstream/g)].map(m => m[1]);
  return flujos.map(f => [...f.matchAll(/\(((?:\\.|[^\\)])*)\) Tj/g)].map(m => m[1].replace(/\\(.)/g, '$1')));
}

const CUENTAS = [
  { id: 'c1', nombre: 'Nequi', tipo: 'Ahorros', saldo: 500_000, activa: true, fechaCreacion: '2026-10-01' },
  { id: 'c2', nombre: 'Bancolombia', tipo: 'Ahorros', saldo: 2_000_000, activa: true, fechaCreacion: '2026-12-01' },
  { id: 'c3', nombre: 'Nueva', tipo: 'Ahorros', saldo: 50_000, activa: true, fechaCreacion: '2026-12-20' },
  { id: 'c4', nombre: 'Archivada', tipo: 'Ahorros', saldo: 0, activa: false, fechaCreacion: '2026-01-01' },
];

const FUENTES = {
  cuentas: CUENTAS,
  gastos: [
    { id: 'g1', descripcion: 'Almuerzo', monto: 25_000, categoria: 'Restaurantes', fecha: '2026-12-03', cuentaId: 'c1' },
    { id: 'g2', descripcion: 'Mercado <grande> & más', monto: 180_000, categoria: 'Mercado', fecha: '2026-12-10', cuentaId: 'c2' },
    { id: 'g3', descripcion: 'Taxi', monto: 15_000, categoria: 'Transporte', fecha: '2026-11-30', cuentaId: 'c1' },
    { id: 'g4', monto: 300_000, categoria: 'Deudas', fecha: '2026-12-05', cuentaId: 'c2', compromisoId: 'd1' },
    { id: 'g5', descripcion: 'Zapatos', monto: 90_000, categoria: 'Ropa', fecha: '2026-12-07', compromisoId: 'd1', consumoTC: true },
    { id: 'g6', descripcion: 'Después', monto: 10_000, categoria: 'Mercado', fecha: '2026-12-21', cuentaId: 'c1' },
  ],
  ingresosPuntuales: [{ id: 'ip1', descripcion: 'Venta bici', monto: 400_000, categoria: null, cuentaId: 'c1', fecha: '2026-12-05' }],
  transferencias: [{ id: 't1', cuentaOrigenId: 'c1', cuentaDestinoId: 'c2', monto: 100_000, fecha: '2026-12-06' }],
  compromisos: [
    { id: 'd1', descripcion: 'Tarjeta Visa', tipo: 'deuda-entidad', activo: true, saldoTotal: 1_200_000, cuotaMensual: 300_000 },
    { id: 'f1', descripcion: 'Arriendo', tipo: 'fijo', activo: true, monto: 900_000 },
  ],
};

const SOFIA = { id: 'n-sofi', nombre: 'Sofía', edad: 8, dibujo: 'cometa', teNombra: 'Papá', creado: '2026-10-25' };
const AHORA = new Date(2026, 11, 22, 9, 5);
const DIC = () => datosDelInforme(FUENTES, { desde: '2026-12-01', hasta: '2026-12-18', ahora: AHORA });

describe('infra/zip.js', () => {
  it('el CRC-32 es el de la norma ("123456789" da cbf43926)', () => {
    expect(crc32(new TextEncoder().encode('123456789')).toString(16)).toBe('cbf43926');
  });

  it('cada archivo vuelve a leerse igual, en su orden y con su CRC', () => {
    const zip = armarZip([{ ruta: 'a.txt', datos: 'hola ñandú' }, { ruta: 'x/b.bin', datos: new Uint8Array([0, 255, 7]) }]);
    expect([...zip.subarray(0, 2)]).toEqual([0x50, 0x4B]);
    const archivos = leerZip(zip);
    expect(Object.keys(archivos)).toEqual(['a.txt', 'x/b.bin']);
    expect(archivos['a.txt'].texto).toBe('hola ñandú');
    expect([...archivos['x/b.bin'].bytes]).toEqual([0, 255, 7]);
    expect(archivos['a.txt'].crc).toBe(crc32(new TextEncoder().encode('hola ñandú')));
    // El cierre dice cuántos archivos hay.
    const fin = new DataView(zip.buffer, zip.byteLength - 22);
    expect(fin.getUint32(0, true)).toBe(0x06054B50);
    expect(fin.getUint16(10, true)).toBe(2);
  });
});

describe('infra/xlsx.js', () => {
  it('letras de columna y fechas de Excel', () => {
    expect([0, 25, 26, 51, 701, 702].map(letraColumna)).toEqual(['A', 'Z', 'AA', 'AZ', 'ZZ', 'AAA']);
    expect(serieDeFecha('2000-01-01')).toBe(36526);
    expect(serieDeFecha('1900-03-01')).toBe(61);
    expect(serieDeFecha('no')).toBeNull();
  });

  it('un libro con sus hojas, filas fijas, filtro, fórmulas con su valor y texto escapado', () => {
    const bytes = armarXlsx({
      titulo: 'Prueba',
      fecha: AHORA,
      hojas: [
        {
          nombre: 'Gastos: dic/2026',
          anchos: [12, 30, 14],
          fijarFilas: 1,
          filtro: 'A1:C3',
          combinar: ['A4:C4'],
          pie: 'Aviso & más',
          filas: [
            [{ v: 'Fecha', estilo: 'encabezado' }, 'Descripción', { v: 'Valor', estilo: 'encabezadoNum' }],
            [{ v: '2026-12-03', estilo: 'fecha' }, 'Pan <integral> & café', { v: 4500, estilo: 'pesos' }],
            [{ v: '2026-12-04', estilo: 'fecha' }, ' con espacios ', { v: 1500.5, estilo: 'pesos' }],
            [{ v: 'Total', estilo: 'total' }, null, { f: 'SUM(C2:C3)', v: 6000.5, estilo: 'totalPesos' }],
          ],
        },
        { nombre: 'Gastos: dic/2026', filas: [['otra']] },
      ],
    });
    const zip = leerZip(bytes);
    expect(Object.keys(zip)[0]).toBe('[Content_Types].xml');
    expect(Object.keys(zip)).toEqual(expect.arrayContaining(['xl/workbook.xml', 'xl/styles.xml', 'xl/worksheets/sheet1.xml', 'xl/worksheets/sheet2.xml']));
    const libro = zip['xl/workbook.xml'].texto;
    expect(libro).toContain('<sheet name="Gastos  dic 2026" sheetId="1"');
    expect(libro).toContain('<sheet name="Gastos  dic 2026 2" sheetId="2"');
    expect(libro).toContain(`'Gastos  dic 2026'!$A$1:$C$3`);
    expect(libro).toContain('fullCalcOnLoad="1"');
    const hoja = zip['xl/worksheets/sheet1.xml'].texto;
    expect(hoja).toContain('<pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/>');
    expect(hoja).toContain('<autoFilter ref="A1:C3"/>');
    expect(hoja).toContain('<mergeCell ref="A4:C4"/>');
    expect(hoja).toContain(`<c r="A2" s="5"><v>${serieDeFecha('2026-12-03')}</v></c>`);
    expect(hoja).toContain('Pan &lt;integral&gt; &amp; café');
    expect(hoja).toContain('<t xml:space="preserve"> con espacios </t>');
    expect(hoja).toContain('<c r="C4" s="8"><f>SUM(C2:C3)</f><v>6000.5</v></c>');
    expect(hoja).toContain('&amp;LAviso &amp;&amp; más');
    expect(zip['docProps/core.xml'].texto).toContain('<dc:creator>Finko</dc:creator>');
  });
});

describe('informes/logic.js: el periodo', () => {
  it('los cinco periodos y las fechas a mano: en orden y sin pasar de hoy', () => {
    expect(PERIODOS_INFORME.map(([id]) => id)).toEqual(['mes', 'mes-pasado', 'tres-meses', 'anio', 'fechas']);
    expect(rangoDelInforme('mes', '2026-12-18')).toEqual({ desde: '2026-12-01', hasta: '2026-12-18' });
    expect(rangoDelInforme('mes-pasado', '2026-12-18')).toEqual({ desde: '2026-11-01', hasta: '2026-11-30' });
    expect(rangoDelInforme('fechas', '2026-12-18', { desde: '2026-10-05', hasta: '2026-12-31' })).toEqual({ desde: '2026-10-05', hasta: '2026-12-18' });
    expect(rangoDelInforme('fechas', '2026-12-18', { desde: '2026-12-10', hasta: '2026-12-01' })).toBeNull();
    expect(rangoDelInforme('fechas', '2026-12-18', { desde: '2026-12-19', hasta: '2026-12-20' })).toBeNull();
    expect(rangoDelInforme('fechas', '2026-12-18', { desde: '', hasta: '2026-12-01' })).toBeNull();
  });

  it('el nombre del periodo se lee como lo diría una persona', () => {
    expect(etiquetaDePeriodo('2026-11-01', '2026-11-30')).toBe('noviembre de 2026');
    expect(etiquetaDePeriodo('2026-12-01', '2026-12-18')).toBe('1 al 18 de diciembre de 2026');
    expect(etiquetaDePeriodo('2026-12-18', '2026-12-18')).toBe('18 de diciembre de 2026');
    expect(etiquetaDePeriodo('2026-10-01', '2026-12-18')).toBe('1 de octubre al 18 de diciembre de 2026');
    expect(etiquetaDePeriodo('2025-12-15', '2026-01-10')).toBe('15 de diciembre de 2025 al 10 de enero de 2026');
    expect(fechaLarga('2026-02-01')).toBe('1 de febrero de 2026');
    expect(numeroDeInforme(AHORA)).toBe('FK-20261222-0905');
  });
});

describe('informes/logic.js: lo que dice el informe', () => {
  it('movimientos del periodo en orden, con la transferencia sin sumar', () => {
    const d = DIC();
    expect(d.movimientos.map(m => m.fecha)).toEqual(['2026-12-03', '2026-12-05', '2026-12-05', '2026-12-06', '2026-12-07', '2026-12-10']);
    const t = d.movimientos.find(m => m.categoria === 'Transferencia');
    expect(t).toMatchObject({ entrada: null, salida: null, cuenta: '' });
    expect(t.descripcion).toContain('Nequi → Bancolombia');
  });

  it('gastos, ingresos, la diferencia y los gastos por categoría con su parte', () => {
    const d = DIC();
    expect(d.resumen).toMatchObject({ ingresos: 400_000, gastos: 595_000, diferencia: -195_000 });
    expect(d.porCategoria.map(c => c.categoria)).toEqual(['Deudas', 'Mercado', 'Ropa', 'Restaurantes']);
    expect(d.porCategoria.reduce((s, c) => s + c.parte, 0)).toBeCloseTo(1, 10);
    expect(d.ingresos).toEqual([{ fecha: '2026-12-05', descripcion: 'Venta bici', categoria: 'Ingreso', cuenta: 'Nequi', monto: 400_000 }]);
  });

  it('el saldo de cada cuenta al inicio y al final sale del de hoy menos lo que pasó después', () => {
    const d = DIC();
    // Nequi: hoy 500.000; después del 18 salió 10.000 (g6); en el periodo +400.000 -25.000 -100.000.
    expect(d.cuentas.find(c => c.nombre === 'Nequi')).toEqual({ nombre: 'Nequi', tipo: 'Ahorros', inicio: 235_000, movimiento: 275_000, fin: 510_000 });
    expect(d.cuentas.find(c => c.nombre === 'Bancolombia')).toMatchObject({ inicio: 2_380_000, movimiento: -380_000, fin: 2_000_000 });
    // La creada después del periodo no estaba; la archivada sin movimientos no se lista.
    expect(d.cuentas.map(c => c.nombre)).toEqual(['Nequi', 'Bancolombia']);
    expect(d.resumen.saldoInicio).toBe(2_615_000);
    expect(d.resumen.saldoFin).toBe(2_510_000);
    expect(d.resumen.aproximado).toBe(false);
  });

  it('antes del día en que los ajustes dejan fila, los saldos se marcan aproximados', () => {
    const d = datosDelInforme(FUENTES, { desde: '2026-10-01', hasta: '2026-12-18', ahora: AHORA });
    expect(DIA_AJUSTES_CON_FILA).toBe('2026-11-15');
    expect(d.resumen.aproximado).toBe(true);
    const nuevo = datosDelInforme({ ...FUENTES, cuentas: [CUENTAS[1]] }, { desde: '2026-01-01', hasta: '2026-12-18', ahora: AHORA });
    expect(nuevo.resumen.aproximado).toBe(false);
  });

  it('las deudas: lo que debes hoy, la cuota y lo que pagaste en el periodo (una compra con la tarjeta no es un pago)', () => {
    expect(DIC().deudas).toEqual([{ nombre: 'Tarjeta Visa', tipo: 'Deuda con entidad', debeHoy: 1_200_000, cuota: 300_000, pagado: 300_000 }]);
  });

  it('sin nada registrado, el informe sigue armándose en ceros', () => {
    const d = datosDelInforme({}, { desde: '2026-12-01', hasta: '2026-12-18', ahora: AHORA });
    expect(d.resumen).toEqual({ ingresos: 0, gastos: 0, diferencia: 0, saldoInicio: 0, saldoFin: 0, aproximado: false });
    expect(d.movimientos).toEqual([]);
    expect(d.deudas).toEqual([]);
  });
});

describe('informes/excel.js', () => {
  it('Resumen, Movimientos, Gastos, Ingresos, Cuentas y Deudas, cada una con el aviso', () => {
    const zip = leerZip(excelDelInforme(DIC(), { fecha: AHORA }));
    const libro = zip['xl/workbook.xml'].texto;
    expect([...libro.matchAll(/<sheet name="([^"]+)"/g)].map(m => m[1])).toEqual(['Resumen', 'Movimientos', 'Gastos', 'Ingresos', 'Cuentas', 'Deudas']);
    for (let i = 1; i <= 6; i++) expect(zip[`xl/worksheets/sheet${i}.xml`].texto).toContain(AVISO_INFORME);
  });

  it('el resumen suma desde las otras hojas, con su valor ya calculado', () => {
    const d = DIC();
    const zip = leerZip(excelDelInforme(d, { fecha: AHORA }));
    const resumen = zip['xl/worksheets/sheet1.xml'].texto;
    // Gastos: 4 filas desde la 6, total en la 10. Ingresos: 1 fila, total en la 7. Cuentas: 2 filas, total en la 8.
    expect(resumen).toContain(`<f>'Gastos'!E10</f><v>595000</v>`);
    expect(resumen).toContain(`<f>'Ingresos'!E7</f><v>400000</v>`);
    expect(resumen).toContain(`<f>'Cuentas'!C8</f><v>2615000</v>`);
    expect(resumen).toContain('<f>B9-B10</f><v>-195000</v>');
    const gastos = zip['xl/worksheets/sheet3.xml'].texto;
    expect(gastos).toContain('<c r="E10" s="8"><f>SUM(E6:E9)</f><v>595000</v></c>');
    expect(gastos).toContain('<autoFilter ref="A5:E9"/>');
    expect(gastos).toContain('Mercado &lt;grande&gt; &amp; más');
  });

  it('sin deudas no hay hoja de deudas; sin movimientos los totales son cero y no hay filtro', () => {
    const d = datosDelInforme({ cuentas: [CUENTAS[0]] }, { desde: '2026-12-01', hasta: '2026-12-18', ahora: AHORA });
    const zip = leerZip(excelDelInforme(d, { fecha: AHORA }));
    expect(zip['xl/worksheets/sheet6.xml']).toBeUndefined();
    const movs = zip['xl/worksheets/sheet2.xml'].texto;
    expect(movs).toContain('<f>0</f><v>0</v>');
    expect(movs).not.toContain('<autoFilter');
  });
});

describe('infra/pdf.js', () => {
  it('el texto va en WinAnsi: tildes, ñ y signos del español; lo que no existe se cambia o se quita', () => {
    expect(aWinAnsi('¿Cuánto? ¡Año!')).toBe('¿Cuánto? ¡Año!');
    expect(aWinAnsi('Nequi \u2192 Daviplata \u2013 ok \u{1F600}')).toBe('Nequi > Daviplata - ok ');
    expect(aWinAnsi('\u201Chola\u201D \u2026')).toBe('\x93hola\x94 \x85');
    expect(aWinAnsi(null)).toBe('');
  });

  it('los anchos son los de Helvetica: una tilde no cambia el ancho de la letra', () => {
    expect(anchoDeTexto('Hola', 10)).toBeCloseTo(20.56);
    expect(anchoDeTexto('Hola', 10, true)).toBeGreaterThan(anchoDeTexto('Hola', 10));
    expect(anchoDeTexto('á', 10)).toBe(anchoDeTexto('a', 10));
    expect(recortarTexto('Una descripción muy larga para la columna', 60, 8.5)).toMatch(/\.\.\.$/);
    expect(anchoDeTexto(recortarTexto('Una descripción muy larga para la columna', 60, 8.5), 8.5)).toBeLessThanOrEqual(60);
    expect(recortarTexto('Corta', 60, 8.5)).toBe('Corta');
    const renglones = partirEnRenglones(AVISO_INFORME, 200, 8);
    expect(renglones.length).toBeGreaterThan(1);
    renglones.forEach(r => expect(anchoDeTexto(r, 8)).toBeLessThanOrEqual(200));
    expect(renglones.join(' ')).toBe(AVISO_INFORME);
  });

  it('un PDF de dos páginas, con cada objeto donde dice la tabla de referencias', () => {
    const pdf = crearPdf({ titulo: 'Prueba (uno)' });
    pdf.pagina();
    pdf.texto(40, 60, 'Página (1) \\ barra');
    pdf.pagina();
    pdf.texto(40, 60, 'Página 2');
    pdf.enPagina(1, () => pdf.texto(40, 700, 'Pie de la uno'));
    const bytes = pdf.bytes({ fecha: new Date(2026, 11, 18, 10, 0, 0) });
    const texto = latin1(bytes);
    expect(texto.startsWith('%PDF-1.4\n')).toBe(true);
    expect(texto.trimEnd().endsWith('%%EOF')).toBe(true);
    expect(texto).toContain('/Count 2');
    expect(texto).toContain('/Title (Prueba \\(uno\\))');
    expect(texto).toContain('/CreationDate (D:20261218100000)');
    const inicioXref = Number(/startxref\n(\d+)/.exec(texto)[1]);
    expect(texto.slice(inicioXref, inicioXref + 4)).toBe('xref');
    const filas = texto.slice(inicioXref).split('\n').slice(3).filter(l => / 00000 n $/.test(l));
    expect(filas).toHaveLength(10);
    filas.forEach((fila, i) => {
      const offset = Number(fila.slice(0, 10));
      expect(texto.slice(offset, offset + `${i + 1} 0 obj`.length)).toBe(`${i + 1} 0 obj`);
    });
    expect(textosPorPagina(bytes)).toEqual([['P\xE1gina (1) \\ barra', 'Pie de la uno'], ['P\xE1gina 2']]);
  });
});

describe('informes/pdf.js', () => {
  it('la cabecera, el resumen, las tablas y, en cada página, el aviso y su número', () => {
    const datos = DIC();
    const paginas = textosPorPagina(pdfDelInforme(datos, { fecha: AHORA }));
    paginas.forEach((p, i) => expect(p).toContain(`P\xE1gina ${i + 1} de ${paginas.length}`));
    const p1 = paginas.flat();
    expect(p1).toEqual(expect.arrayContaining([
      'finko', 'Informe financiero personal', 'Extracto de tus finanzas', 'Informe N.\xBA FK-20261222-0905', '22 de diciembre de 2026, 9:05 a. m.',
      '1 al 18 de diciembre de 2026', 'Tu dinero en el periodo', 'Te entr\xF3', 'Te sali\xF3', 'Saldo total',
      'Tus cuentas', 'En qu\xE9 se fue tu dinero', 'Tus deudas', 'Tarjeta Visa', '$1.200.000', 'Este informe lo hizo Finko, no tu banco.',
    ]));
    expect(p1.join(' ')).toContain('No es un extracto bancario');
    expect(p1).toContain('05/12/26');
    expect(p1).toContain('Mercado <grande> & m\xE1s');
  });

  it('una tabla larga sigue en otra página con sus encabezados; sin deudas no hay tabla de deudas', () => {
    const gastos = Array.from({ length: 90 }, (_, i) => ({ id: `x${i}`, descripcion: `Gasto ${i}`, monto: 1000 + i, categoria: 'Mercado', fecha: '2026-12-04', cuentaId: 'c1' }));
    const datos = datosDelInforme({ cuentas: CUENTAS.slice(0, 1), gastos }, { desde: '2026-12-01', hasta: '2026-12-18', ahora: AHORA });
    const paginas = textosPorPagina(pdfDelInforme(datos, { fecha: AHORA }));
    expect(paginas.length).toBeGreaterThanOrEqual(3);
    paginas.forEach((p, i) => {
      expect(p).toContain(`P\xE1gina ${i + 1} de ${paginas.length}`);
      expect(p.join(' ')).toContain('No es un extracto bancario');
    });
    paginas.slice(1).forEach(p => expect(p).toContain('Informe de 1 al 18 de diciembre de 2026'));
    // Cada hoja con movimientos repite los encabezados de la tabla.
    paginas.slice(1).filter(p => p.some(t => t.startsWith('Gasto '))).forEach(p => expect(p).toContain('Descripci\xF3n'));
    const todos = paginas.flat();
    gastos.forEach(g => expect(todos).toContain(g.descripcion));
    expect(todos).not.toContain('Tus deudas');
  });

  it('sin nada registrado dice que no hay movimientos; con el saldo aproximado lo explica', () => {
    const vacio = textosPorPagina(pdfDelInforme(datosDelInforme({}, { desde: '2026-12-01', hasta: '2026-12-18', ahora: AHORA })))[0];
    expect(vacio).toContain('En el periodo no sali\xF3 dinero de tus cuentas.');
    expect(textosPorPagina(pdfDelInforme(datosDelInforme({}, { desde: '2026-12-01', hasta: '2026-12-18', ahora: AHORA })))[1])
      .toContain('No registraste movimientos que cambiaran tus cuentas en el periodo.');
    const aprox = datosDelInforme(FUENTES, { desde: '2026-11-01', hasta: '2026-11-30', ahora: AHORA });
    expect(aprox.resumen.aproximado).toBe(true);
    const textos = textosPorPagina(pdfDelInforme(aprox)).flat();
    expect(textos.join(' ')).toContain('Los saldos son aproximados');
  });

  it('con el logo, la imagen va una vez como JPEG', () => {
    const jpeg = Uint8Array.from([0xFF, 0xD8, 0xFF, 0xE0, 1, 2, 3, 0xFF, 0xD9]);
    const texto = latin1(pdfDelInforme(DIC(), { logo: { bytes: jpeg, ancho: 192, alto: 192 } }));
    expect(texto).toContain('/Subtype /Image /Width 192 /Height 192');
    expect(texto).toContain('/Filter /DCTDecode /Length 9');
    expect(texto).toContain('/Im1 Do');
    expect(latin1(pdfDelInforme(DIC()))).not.toContain('/Im1');
  });
});

describe('la hoja "Tu informe"', () => {
  it('dice cuánto trae el periodo, o qué corregir', () => {
    expect(textoDelPeriodo({ etiqueta: 'noviembre de 2026', movimientos: 1 })).toBe('noviembre de 2026: 1 movimiento.');
    expect(textoDelPeriodo({ etiqueta: 'noviembre de 2026', movimientos: 0 })).toContain('sin movimientos');
    expect(textoDelPeriodo(null)).toContain('la primera fecha no puede ser después de la segunda');
  });

  it('el formulario trae los cinco periodos; las fechas a mano solo con "Elegir las fechas"', () => {
    const div = document.createElement('div');
    div.innerHTML = htmlHojaInforme({ hoyISO: '2026-12-18', resumen: { etiqueta: 'x', movimientos: 2 } });
    expect(div.querySelectorAll('#informe-periodo option')).toHaveLength(5);
    expect(div.querySelector('[data-informe-fechas]').hidden).toBe(true);
    expect(div.querySelector('#informe-hasta').getAttribute('max')).toBe('2026-12-18');
    div.innerHTML = htmlHojaInforme({ periodo: 'fechas', hoyISO: '2026-12-18', resumen: null });
    expect(div.querySelector('[data-informe-fechas]').hidden).toBe(false);
  });

  it('el formato: PDF elegido de entrada, o Excel; el botón dice cuál descarga', () => {
    const div = document.createElement('div');
    div.innerHTML = htmlHojaInforme({ hoyISO: '2026-12-18', resumen: null });
    const formatos = [...div.querySelectorAll('[data-informe-formato]')];
    expect(formatos.map(f => f.value)).toEqual(['pdf', 'xlsx']);
    expect(div.querySelector('[data-informe-formato]:checked').value).toBe('pdf');
    expect(div.querySelector('[data-informe-descargar]').textContent).toBe('Descargar en PDF');
    expect(textoDelBoton('xlsx')).toBe('Descargar en Excel');
    div.innerHTML = htmlHojaInforme({ formato: 'xlsx', hoyISO: '2026-12-18', resumen: null });
    expect(div.querySelector('[data-informe-formato]:checked').value).toBe('xlsx');
  });

  describe('abrir y descargar', () => {
    // Los oyentes viven en `document`: se ponen una sola vez, como en la app.
    beforeAll(() => initInformes());
    let blobs;
    let espias;
    beforeEach(() => {
      vi.useFakeTimers({ toFake: ['Date'] });
      vi.setSystemTime(new Date(2026, 11, 18, 10, 0));
      Object.assign(S, createInitialState(), { onboarded: true, cuentas: CUENTAS.slice(0, 2), gastos: FUENTES.gastos, ingresosPuntuales: FUENTES.ingresosPuntuales, transferencias: FUENTES.transferencias, compromisos: FUENTES.compromisos });
      document.body.innerHTML = `
        <div class="modal-overlay" id="modal-informe" aria-hidden="true"><div class="modal"><div class="modal__body" id="modal-informe-body"></div></div></div>
        <div id="toast-region"></div>`;
      blobs = [];
      espias = [
        vi.spyOn(URL, 'createObjectURL').mockImplementation((b) => { blobs.push(b); return 'blob:x'; }),
        vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {}),
        vi.spyOn(window.HTMLAnchorElement.prototype, 'click').mockImplementation(function () { blobs.nombre = this.download; }),
      ];
    });
    afterEach(() => {
      espias.forEach(e => e.mockRestore());
      vi.useRealTimers();
    });

    const abrir = () => {
      const boton = document.createElement('button');
      boton.dataset.action = 'informe-abrir';
      document.body.appendChild(boton);
      dispatch(boton, new Event('click', { cancelable: true }));
    };

    it('abre con el mes que va y cuenta sus movimientos; "Elegir las fechas" muestra desde y hasta', () => {
      abrir();
      const overlay = document.getElementById('modal-informe');
      expect(overlay.hasAttribute('data-open')).toBe(true);
      expect(overlay.querySelector('[data-informe-cuenta]').textContent).toBe('1 al 18 de diciembre de 2026: 6 movimientos.');
      const periodo = overlay.querySelector('#informe-periodo');
      periodo.value = 'mes-pasado';
      periodo.dispatchEvent(new Event('change', { bubbles: true }));
      expect(overlay.querySelector('[data-informe-cuenta]').textContent).toBe('noviembre de 2026: 1 movimiento.');
      periodo.value = 'fechas';
      periodo.dispatchEvent(new Event('change', { bubbles: true }));
      expect(overlay.querySelector('[data-informe-fechas]').hidden).toBe(false);
      overlay.querySelector('#informe-desde').value = '2026-12-15';
      const hasta = overlay.querySelector('#informe-hasta');
      hasta.value = '2026-12-10';
      hasta.dispatchEvent(new Event('change', { bubbles: true }));
      expect(overlay.querySelector('[data-informe-cuenta]').textContent).toContain('la primera fecha no puede ser después');
    });

    it('descargar arma el .pdf del periodo, aunque no haya cómo pintar el logo, y cierra la hoja', async () => {
      abrir();
      const form = document.querySelector('[data-informe-form]');
      form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
      await vi.waitFor(() => expect(blobs).toHaveLength(1));
      expect(blobs.nombre).toBe('finko-informe-2026-12-01-al-2026-12-18.pdf');
      expect(blobs[0].type).toBe('application/pdf');
      const paginas = textosPorPagina(new Uint8Array(await blobs[0].arrayBuffer()));
      expect(paginas[0]).toContain('1 al 18 de diciembre de 2026');
      expect(document.getElementById('modal-informe').hasAttribute('data-open')).toBe(false);
    });

    it('con Excel elegido arma el .xlsx del periodo y el botón lo dice', async () => {
      abrir();
      const form = document.querySelector('[data-informe-form]');
      const excel = form.querySelector('[data-informe-formato][value="xlsx"]');
      excel.checked = true;
      excel.dispatchEvent(new Event('change', { bubbles: true }));
      expect(form.querySelector('[data-informe-descargar]').textContent).toBe('Descargar en Excel');
      form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
      await vi.waitFor(() => expect(blobs).toHaveLength(1));
      expect(blobs.nombre).toBe('finko-informe-2026-12-01-al-2026-12-18.xlsx');
      expect(blobs[0].type).toBe('application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
      const zip = leerZip(new Uint8Array(await blobs[0].arrayBuffer()));
      expect(zip['xl/worksheets/sheet1.xml'].texto).toContain('1 al 18 de diciembre de 2026');
      expect(document.getElementById('modal-informe').hasAttribute('data-open')).toBe(false);
    });

    it('con fechas que no sirven no descarga nada', async () => {
      abrir();
      const form = document.querySelector('[data-informe-form]');
      form.querySelector('#informe-periodo').value = 'fechas';
      form.querySelector('#informe-desde').value = '2026-12-15';
      form.querySelector('#informe-hasta').value = '2026-12-01';
      form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
      await Promise.resolve();
      expect(blobs).toHaveLength(0);
    });

    it('en el perfil de un niño no se abre', () => {
      S.perfiles = [SOFIA];
      entrarComo('n-sofi');
      expect(esPerfilNino()).toBe(true);
      abrir();
      expect(document.getElementById('modal-informe').hasAttribute('data-open')).toBe(false);
      entrarComo(null);
    });
  });
});
