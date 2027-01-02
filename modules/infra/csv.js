/**
 * infra/csv.js - serializador CSV puro (RFC 4180 simplificado) y entrega de archivos.
 *
 * Las de entrega son las únicas con DOM.
 */

const QUOTE = '"';

/**
 * Serializa un array de objetos a CSV. Headers se infieren de las keys del primer
 * objeto (o `headers` explícito). Aplica quoting solo cuando es necesario.
 *
 * @param {Array<Record<string, unknown>>} filas
 * @param {{ headers?: string[], separador?: string }} [opts]
 * @returns {string}
 */
export function serializarCSV(filas, opts = {}) {
  if (!Array.isArray(filas) || filas.length === 0) return '';

  const sep     = opts.separador ?? ',';
  const headers = opts.headers ?? Object.keys(filas[0] ?? {});

  const lineas = [
    headers.map(h => _escaparCelda(h, sep)).join(sep),
    ...filas.map(f =>
      headers.map(h => _escaparCelda(f[h] ?? '', sep)).join(sep)
    ),
  ];
  return lineas.join('\n');
}

/**
 * Entrega un CSV como archivo descargado (REV.3a): un `Blob` con su enlace
 * temporal. Lo usa "Descargar el mes" de
 * Movimientos. Lanza si el navegador no deja crear el archivo: el caller avisa.
 *
 * @param {string} nombre Nombre del archivo, con su `.csv`.
 * @param {string} texto  Contenido ya serializado.
 */
export function descargarCSV(nombre, texto) {
  descargarArchivo(nombre, texto, 'text/csv;charset=utf-8');
}

/**
 * Entrega cualquier archivo como descarga, igual que `descargarCSV()`: el
 * informe en Excel o PDF (ADR 233) lo usa con sus bytes y el `.ics` de los
 * pagos (MEJ.6, ADR 237) con su texto. Lanza si el
 * navegador no deja crear el archivo: el caller avisa.
 *
 * @param {string} nombre Nombre del archivo, con su extensión.
 * @param {string|Uint8Array} contenido
 * @param {string} tipo   Tipo MIME.
 */
export function descargarArchivo(nombre, contenido, tipo) {
  const blob = new Blob([contenido], { type: tipo });
  const url  = URL.createObjectURL(blob);
  const a    = document.createElement('a');
  a.href     = url;
  a.download = nombre;
  a.click();
  URL.revokeObjectURL(url);
}

/**
 * Entrega un archivo que la persona lleva a otra app. En iPhone (`compartir`)
 * sale por la hoja de Compartir, que ofrece Calendario o Guardar en Archivos:
 * un enlace de descarga en la app instalada abre una vista previa en vez de
 * descargar (ADR 237 D5). En el resto, o si no se puede compartir, se descarga.
 *
 * @param {string} nombre Nombre del archivo, con su extensión.
 * @param {string} texto  Contenido ya serializado.
 * @param {string} tipo   Tipo MIME.
 * @param {{ titulo?: string, compartir?: boolean }} [opciones]
 * @returns {Promise<'compartido'|'descargado'|'cancelado'>} 'cancelado' si cerró la hoja.
 */
export async function entregarArchivo(nombre, texto, tipo, { titulo = 'Finko', compartir = false } = {}) {
  const archivo = compartir && typeof globalThis.File === 'function'
    ? new globalThis.File([texto], nombre, { type: tipo.split(';')[0] })
    : null;
  if (archivo && navigator.canShare?.({ files: [archivo] })) {
    try {
      await navigator.share({ files: [archivo], title: titulo });
      return 'compartido';
    } catch (err) {
      if (err?.name === 'AbortError') return 'cancelado';
      throw err;
    }
  }
  descargarArchivo(nombre, texto, tipo);
  return 'descargado';
}

// ── INTERNAS ─────────────────────────────────────────────────────

function _escaparCelda(valor, sep) {
  const str = String(valor ?? '');
  const necesita = str.includes(sep) || str.includes(QUOTE) || str.includes('\n') || str.includes('\r');
  if (!necesita) return str;
  return `"${str.replace(/"/g, '""')}"`;
}
