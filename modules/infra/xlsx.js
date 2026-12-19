/**
 * infra/xlsx.js - escribe un libro de Excel (.xlsx) sin librerías (ADR 233 D3).
 *
 * Un .xlsx es un ZIP (`infra/zip.js`) con unos XML de SpreadsheetML: el libro,
 * sus hojas, los estilos y las propiedades. Este módulo arma solo lo que un
 * informe necesita: texto, números, fechas reales de Excel, pesos con formato,
 * fórmulas con su valor ya calculado (Excel las recalcula al abrir), anchos de
 * columna, filas fijas, filtros, celdas combinadas y un pie de página al
 * imprimir. Puro: recibe datos y devuelve bytes, sin DOM.
 */

import { armarZip } from './zip.js';

/**
 * Los colores del libro, en ARGB. Son los de la marca (`styles/tokens.css`):
 * bosque `--fk-brand-bosque` y crema `--fk-brand-crema`. Un archivo no lee
 * variables de CSS, así que van escritos.
 */
const _BOSQUE = 'FF184E40';
const _CREMA = 'FFFBF6EC';
const _GRIS = 'FF5F6B66';

/** Los estilos que una celda puede pedir, con su índice en `cellXfs`. */
const _ESTILOS = Object.freeze({
  texto:         0,
  titulo:        1,
  aviso:         2,
  encabezado:    3,
  encabezadoNum: 4,
  fecha:         5,
  pesos:         6,
  total:         7,
  totalPesos:    8,
  subtitulo:     9,
  porcentaje:    10,
  totalPorcentaje: 11,
});

/** Los nombres de estilo que acepta una celda. */
export const ESTILOS_XLSX = Object.freeze(Object.keys(_ESTILOS));

const _NS = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main';
const _NS_R = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
const _XML = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';

/**
 * Texto seguro dentro de un XML: escapa lo que el XML reserva y quita los
 * caracteres de control que no admite (un texto pegado puede traerlos).
 *
 * @param {unknown} texto
 * @returns {string}
 */
function _xml(texto) {
  return String(texto ?? '')
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/**
 * La letra de una columna: 0 es "A", 25 es "Z", 26 es "AA". Pura.
 *
 * @param {number} indice Desde 0.
 * @returns {string}
 */
export function letraColumna(indice) {
  let n = indice + 1;
  let letras = '';
  while (n > 0) {
    const resto = (n - 1) % 26;
    letras = String.fromCharCode(65 + resto) + letras;
    n = Math.floor((n - 1) / 26);
  }
  return letras;
}

/**
 * Una fecha 'YYYY-MM-DD' como número de serie de Excel (días desde el
 * 30 de diciembre de 1899). null si no es una fecha válida. Pura.
 *
 * @param {string} iso
 * @returns {number|null}
 */
export function serieDeFecha(iso) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso ?? ''));
  if (!m) return null;
  const ms = Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  if (Number.isNaN(ms)) return null;
  return Math.round((ms - Date.UTC(1899, 11, 30)) / 86_400_000);
}

/**
 * Un nombre de hoja que Excel acepta: sin `[]:*?/\`, sin comillas al borde y
 * de 31 caracteres como mucho.
 *
 * @param {string} nombre
 * @returns {string}
 */
function _nombreHoja(nombre) {
  const limpio = String(nombre ?? '').replace(/[[\]:*?/\\]/g, ' ').replace(/^'+|'+$/g, '').trim();
  return (limpio || 'Hoja').slice(0, 31);
}

/**
 * @typedef {null|string|number|{
 *   v?: string|number|null,
 *   f?: string,
 *   estilo?: string,
 * }} CeldaXlsx
 *   Un texto o un número a secas, o un objeto con su valor (`v`), su fórmula
 *   (`f`, sin el `=`; `v` es su resultado ya calculado) y su estilo. Con
 *   estilo `fecha`, `v` es 'YYYY-MM-DD'.
 */

/**
 * @typedef {Object} HojaXlsx
 * @property {string} nombre
 * @property {CeldaXlsx[][]} filas  Desde la fila 1; null deja la celda vacía.
 * @property {number[]} [anchos]     Ancho de cada columna, en caracteres.
 * @property {number} [fijarFilas]   Cuántas filas de arriba quedan fijas al bajar.
 * @property {string} [filtro]       Rango con filtro, como "A4:F20".
 * @property {string[]} [combinar]   Rangos de celdas combinadas, como "A2:F2".
 * @property {string} [pie]          Texto del pie de página al imprimir.
 * @property {Record<number, number>} [alturas] Alto de algunas filas (desde 1), en puntos.
 */

/** Una celda en XML, o '' si está vacía. */
function _celda(celda, ref) {
  if (celda == null || celda === '') return '';
  const obj = typeof celda === 'object' ? celda : { v: celda };
  const s = _ESTILOS[obj.estilo] ?? 0;
  const estilo = s ? ` s="${s}"` : '';
  if (obj.f) {
    const valor = typeof obj.v === 'number' && Number.isFinite(obj.v) ? `<v>${obj.v}</v>` : '';
    return `<c r="${ref}"${estilo}><f>${_xml(obj.f)}</f>${valor}</c>`;
  }
  if (obj.estilo === 'fecha') {
    const serie = serieDeFecha(obj.v);
    if (serie != null) return `<c r="${ref}"${estilo}><v>${serie}</v></c>`;
  }
  if (typeof obj.v === 'number') {
    return Number.isFinite(obj.v) ? `<c r="${ref}"${estilo}><v>${obj.v}</v></c>` : '';
  }
  if (obj.v == null || obj.v === '') return s ? `<c r="${ref}"${estilo}/>` : '';
  const texto = String(obj.v);
  const espacio = /^\s|\s$/.test(texto) ? ' xml:space="preserve"' : '';
  return `<c r="${ref}"${estilo} t="inlineStr"><is><t${espacio}>${_xml(texto)}</t></is></c>`;
}

/** El XML de una hoja. */
function _hojaXml(hoja, primera) {
  const fijar = hoja.fijarFilas > 0
    ? `<pane ySplit="${hoja.fijarFilas}" topLeftCell="A${hoja.fijarFilas + 1}" activePane="bottomLeft" state="frozen"/><selection pane="bottomLeft" activeCell="A${hoja.fijarFilas + 1}" sqref="A${hoja.fijarFilas + 1}"/>`
    : '';
  const vista = `<sheetViews><sheetView workbookViewId="0"${primera ? ' tabSelected="1"' : ''}>${fijar}</sheetView></sheetViews>`;
  const cols = (hoja.anchos ?? []).length
    ? `<cols>${hoja.anchos.map((ancho, i) => `<col min="${i + 1}" max="${i + 1}" width="${ancho}" customWidth="1"/>`).join('')}</cols>`
    : '';
  const filas = (hoja.filas ?? []).map((fila, r) => {
    const celdas = (fila ?? []).map((c, i) => _celda(c, `${letraColumna(i)}${r + 1}`)).join('');
    const alto = hoja.alturas?.[r + 1];
    const attrs = alto ? ` ht="${alto}" customHeight="1"` : '';
    return celdas ? `<row r="${r + 1}"${attrs}>${celdas}</row>` : '';
  }).join('');
  const filtro = hoja.filtro ? `<autoFilter ref="${hoja.filtro}"/>` : '';
  const combinar = (hoja.combinar ?? []).length
    ? `<mergeCells count="${hoja.combinar.length}">${hoja.combinar.map(r => `<mergeCell ref="${r}"/>`).join('')}</mergeCells>`
    : '';
  const pie = hoja.pie
    ? `<headerFooter><oddFooter>&amp;L${_xml(hoja.pie.replace(/&/g, '&&'))}&amp;RPágina &amp;P de &amp;N</oddFooter></headerFooter>`
    : '';
  return `${_XML}<worksheet xmlns="${_NS}" xmlns:r="${_NS_R}"><sheetPr><pageSetUpPr fitToPage="1"/></sheetPr>${vista}<sheetFormatPr defaultRowHeight="15"/>${cols}<sheetData>${filas}</sheetData>${filtro}${combinar}<pageMargins left="0.5" right="0.5" top="0.6" bottom="0.6" header="0.3" footer="0.3"/><pageSetup orientation="portrait" fitToWidth="1" fitToHeight="0"/>${pie}</worksheet>`;
}

/** Los estilos del libro: fuentes, rellenos, bordes y formatos de número. */
function _estilosXml() {
  const fuente = (extra = '') => `<font>${extra}<sz val="11"/><name val="Calibri"/><family val="2"/></font>`;
  const xf = (attrs, hijo = '') => `<xf numFmtId="${attrs.num ?? 0}" fontId="${attrs.font ?? 0}" fillId="${attrs.fill ?? 0}" borderId="${attrs.border ?? 0}" xfId="0"${attrs.num ? ' applyNumberFormat="1"' : ''}${attrs.font ? ' applyFont="1"' : ''}${attrs.fill ? ' applyFill="1"' : ''}${attrs.border ? ' applyBorder="1"' : ''}${hijo ? ' applyAlignment="1"' : ''}>${hijo}</xf>`;
  const xfs = [
    xf({}),                                                         // texto
    xf({ font: 1 }),                                                // titulo
    xf({ font: 2 }, '<alignment wrapText="1" vertical="top"/>'),   // aviso
    xf({ font: 3, fill: 2 }),                                       // encabezado
    xf({ font: 3, fill: 2 }, '<alignment horizontal="right"/>'),   // encabezadoNum
    xf({ num: 164 }),                                               // fecha
    xf({ num: 165 }),                                               // pesos
    xf({ font: 4, fill: 3, border: 1 }),                            // total
    xf({ num: 165, font: 4, fill: 3, border: 1 }),                  // totalPesos
    xf({ font: 4 }),                                                // subtitulo
    xf({ num: 9 }),                                                 // porcentaje
    xf({ num: 9, font: 4, fill: 3, border: 1 }),                    // totalPorcentaje
  ];
  return `${_XML}<styleSheet xmlns="${_NS}">`
    + '<numFmts count="2"><numFmt numFmtId="164" formatCode="dd/mm/yyyy"/><numFmt numFmtId="165" formatCode="&quot;$&quot;#,##0;-&quot;$&quot;#,##0"/></numFmts>'
    + `<fonts count="5">${fuente()}<font><b/><sz val="14"/><color rgb="${_BOSQUE}"/><name val="Calibri"/><family val="2"/></font><font><i/><sz val="9"/><color rgb="${_GRIS}"/><name val="Calibri"/><family val="2"/></font><font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/><family val="2"/></font>${fuente('<b/>')}</fonts>`
    + `<fills count="4"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="${_BOSQUE}"/><bgColor indexed="64"/></patternFill></fill><fill><patternFill patternType="solid"><fgColor rgb="${_CREMA}"/><bgColor indexed="64"/></patternFill></fill></fills>`
    + `<borders count="2"><border><left/><right/><top/><bottom/><diagonal/></border><border><left/><right/><top style="thin"><color rgb="${_BOSQUE}"/></top><bottom/><diagonal/></border></borders>`
    + '<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>'
    + `<cellXfs count="${xfs.length}">${xfs.join('')}</cellXfs>`
    + '<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles>'
    + '</styleSheet>';
}

/**
 * Arma el libro de Excel.
 *
 * @param {{ hojas: HojaXlsx[], titulo?: string, fecha?: Date }} libro
 * @returns {Uint8Array} Los bytes del .xlsx.
 */
export function armarXlsx({ hojas, titulo = 'Informe de Finko', fecha = new Date() }) {
  const lista = (hojas ?? []).length ? hojas : [{ nombre: 'Hoja', filas: [] }];
  const nombres = [];
  for (const h of lista) {
    let nombre = _nombreHoja(h.nombre);
    for (let n = 2; nombres.includes(nombre); n++) nombre = `${_nombreHoja(h.nombre).slice(0, 28)} ${n}`;
    nombres.push(nombre);
  }
  const creado = fecha.toISOString().replace(/\.\d{3}Z$/, 'Z');

  const contentTypes = `${_XML}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">`
    + '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>'
    + '<Default Extension="xml" ContentType="application/xml"/>'
    + '<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>'
    + lista.map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('')
    + '<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>'
    + '<Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/>'
    + '<Override PartName="/docProps/app.xml" ContentType="application/vnd.openxmlformats-officedocument.extended-properties+xml"/>'
    + '</Types>';

  const rels = `${_XML}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">`
    + '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>'
    + '<Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/>'
    + '<Relationship Id="rId3" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/extended-properties" Target="docProps/app.xml"/>'
    + '</Relationships>';

  const filtros = lista
    .map((h, i) => h.filtro ? `<definedName name="_xlnm._FilterDatabase" localSheetId="${i}" hidden="1">'${nombres[i].replace(/'/g, "''")}'!${h.filtro.replace(/([A-Z]+)(\d+)/g, '$$$1$$$2')}</definedName>` : '')
    .join('');
  const libro = `${_XML}<workbook xmlns="${_NS}" xmlns:r="${_NS_R}"><bookViews><workbookView activeTab="0"/></bookViews><sheets>`
    + nombres.map((n, i) => `<sheet name="${_xml(n)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('')
    + `</sheets>${filtros ? `<definedNames>${filtros}</definedNames>` : ''}<calcPr calcId="191029" fullCalcOnLoad="1"/></workbook>`;

  const libroRels = `${_XML}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">`
    + lista.map((_, i) => `<Relationship Id="rId${i + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join('')
    + `<Relationship Id="rId${lista.length + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>`
    + '</Relationships>';

  const core = `${_XML}<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance">`
    + `<dc:title>${_xml(titulo)}</dc:title><dc:creator>Finko</dc:creator>`
    + `<dcterms:created xsi:type="dcterms:W3CDTF">${creado}</dcterms:created><dcterms:modified xsi:type="dcterms:W3CDTF">${creado}</dcterms:modified>`
    + '</cp:coreProperties>';
  const app = `${_XML}<Properties xmlns="http://schemas.openxmlformats.org/officeDocument/2006/extended-properties"><Application>Finko</Application></Properties>`;

  return armarZip([
    { ruta: '[Content_Types].xml', datos: contentTypes },
    { ruta: '_rels/.rels', datos: rels },
    { ruta: 'docProps/core.xml', datos: core },
    { ruta: 'docProps/app.xml', datos: app },
    { ruta: 'xl/workbook.xml', datos: libro },
    { ruta: 'xl/_rels/workbook.xml.rels', datos: libroRels },
    { ruta: 'xl/styles.xml', datos: _estilosXml() },
    ...lista.map((h, i) => ({ ruta: `xl/worksheets/sheet${i + 1}.xml`, datos: _hojaXml(h, i === 0) })),
  ], { fecha });
}
