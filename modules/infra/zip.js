/**
 * infra/zip.js - arma un archivo ZIP sin comprimir (ADR 233 D3).
 *
 * Un Excel (.xlsx) es un ZIP con archivos XML adentro; el respaldo con
 * adjuntos de MEJ.7 también será un ZIP. Este módulo escribe el formato
 * mínimo que todo lector acepta: cada archivo "guardado" (método 0, sin
 * comprimir), con su CRC-32, y el directorio central al final. Sin librerías
 * (ADN 1) y puro: recibe bytes o texto y devuelve bytes, sin DOM.
 *
 * Límite aceptado: sin compresión ni ZIP64, así que cada archivo y el total
 * deben quedar por debajo de 4 GB (un informe pesa unos pocos MB).
 */

/** La tabla del CRC-32 (polinomio 0xEDB88320), calculada una vez. */
const _TABLA_CRC = (() => {
  const tabla = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1;
    tabla[n] = c >>> 0;
  }
  return tabla;
})();

/**
 * El CRC-32 de unos bytes, como lo pide el ZIP. Pura.
 *
 * @param {Uint8Array} bytes
 * @returns {number} Entero sin signo de 32 bits.
 */
export function crc32(bytes) {
  let crc = 0xFFFFFFFF;
  for (let i = 0; i < bytes.length; i++) crc = _TABLA_CRC[(crc ^ bytes[i]) & 0xFF] ^ (crc >>> 8);
  return (crc ^ 0xFFFFFFFF) >>> 0;
}

/**
 * La fecha y la hora en el formato de MS-DOS que guarda el ZIP (hora local,
 * de dos en dos segundos). Pura.
 *
 * @param {Date} fecha
 * @returns {{ hora: number, dia: number }}
 */
function _fechaDos(fecha) {
  const anio = Math.max(1980, fecha.getFullYear());
  return {
    hora: (fecha.getHours() << 11) | (fecha.getMinutes() << 5) | Math.floor(fecha.getSeconds() / 2),
    dia:  ((anio - 1980) << 9) | ((fecha.getMonth() + 1) << 5) | fecha.getDate(),
  };
}

/**
 * Arma el ZIP. Cada archivo lleva su ruta (con `/`, sin barra inicial) y su
 * contenido: el texto se guarda en UTF-8. El orden se respeta: el Excel pide
 * `[Content_Types].xml` primero.
 *
 * @param {Array<{ ruta: string, datos: string|Uint8Array }>} archivos
 * @param {{ fecha?: Date }} [opciones] La fecha de los archivos (hoy, si no viene).
 * @returns {Uint8Array}
 */
export function armarZip(archivos, { fecha = new Date() } = {}) {
  const utf8 = new TextEncoder();
  const { hora, dia } = _fechaDos(fecha);
  const locales = [];
  const centrales = [];
  let desplazamiento = 0;

  for (const { ruta, datos } of archivos) {
    const nombre = utf8.encode(ruta);
    const bytes = typeof datos === 'string' ? utf8.encode(datos) : datos;
    const crc = crc32(bytes);

    // Encabezado local (30 bytes + nombre). Bit 11: el nombre va en UTF-8.
    const local = new DataView(new ArrayBuffer(30));
    local.setUint32(0, 0x04034B50, true);
    local.setUint16(4, 20, true);
    local.setUint16(6, 0x0800, true);
    local.setUint16(8, 0, true);
    local.setUint16(10, hora, true);
    local.setUint16(12, dia, true);
    local.setUint32(14, crc, true);
    local.setUint32(18, bytes.length, true);
    local.setUint32(22, bytes.length, true);
    local.setUint16(26, nombre.length, true);
    local.setUint16(28, 0, true);
    locales.push(new Uint8Array(local.buffer), nombre, bytes);

    // Su entrada en el directorio central (46 bytes + nombre).
    const central = new DataView(new ArrayBuffer(46));
    central.setUint32(0, 0x02014B50, true);
    central.setUint16(4, 20, true);
    central.setUint16(6, 20, true);
    central.setUint16(8, 0x0800, true);
    central.setUint16(10, 0, true);
    central.setUint16(12, hora, true);
    central.setUint16(14, dia, true);
    central.setUint32(16, crc, true);
    central.setUint32(20, bytes.length, true);
    central.setUint32(24, bytes.length, true);
    central.setUint16(28, nombre.length, true);
    central.setUint32(42, desplazamiento, true);
    centrales.push(new Uint8Array(central.buffer), nombre);

    desplazamiento += 30 + nombre.length + bytes.length;
  }

  const tamanoCentral = centrales.reduce((s, b) => s + b.length, 0);
  const fin = new DataView(new ArrayBuffer(22));
  fin.setUint32(0, 0x06054B50, true);
  fin.setUint16(8, archivos.length, true);
  fin.setUint16(10, archivos.length, true);
  fin.setUint32(12, tamanoCentral, true);
  fin.setUint32(16, desplazamiento, true);

  const partes = [...locales, ...centrales, new Uint8Array(fin.buffer)];
  const salida = new Uint8Array(partes.reduce((s, b) => s + b.length, 0));
  let i = 0;
  for (const parte of partes) {
    salida.set(parte, i);
    i += parte.length;
  }
  return salida;
}
