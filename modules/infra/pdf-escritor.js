/**
 * infra/pdf-escritor.js - un generador de PDF propio, sin librerías (MEJ.5, ADR 235 D3).
 *
 * Escribe un PDF 1.4 de páginas A4 con lo justo para un extracto: texto en
 * Helvetica y Helvetica-Bold (dos de las 14 fuentes que todo lector de PDF ya
 * trae, así el archivo no carga fuentes y pesa pocos KB), rectángulos con o
 * sin esquinas redondas, líneas y rutas de SVG (el isotipo). Las
 * coordenadas entran en puntos con el origen arriba a la izquierda, como en
 * una página web; adentro se voltean al origen de PDF (abajo a la izquierda).
 *
 * Puro: no toca el DOM. `bytes()` devuelve un Uint8Array; quien lo descarga
 * es `descargarPDF()`, la única función de este archivo que usa el navegador.
 */

import { ANCHOS_HELVETICA, ANCHOS_HELVETICA_NEGRITA, WINANSI_ESPECIALES } from './pdf-metricas.js';

/** A4 en puntos. */
export const A4 = Object.freeze({ ancho: 595.28, alto: 841.89 });

/** Constante de la curva de Bézier que aproxima un cuarto de círculo. */
const _K = 0.5523;

/** Un número corto para el PDF: hasta dos decimales, sin ceros de más. */
function _n(x) {
  const r = Math.round((Number(x) || 0) * 100) / 100;
  return Object.is(r, -0) ? '0' : String(r);
}

/** '#184e40' a '0.094 0.306 0.251'. Un color inválido es negro. */
function _rgb(hex) {
  const m = /^#?([0-9a-f]{6})$/i.exec(String(hex ?? ''));
  if (!m) return '0 0 0';
  const v = parseInt(m[1], 16);
  return [(v >> 16) & 255, (v >> 8) & 255, v & 255].map(c => String(Math.round(c / 255 * 1000) / 1000)).join(' ');
}

/** El código WinAnsi de un carácter, o null si la fuente no lo tiene. */
function _codigo(ch) {
  const u = ch.codePointAt(0);
  if (u >= 32 && u <= 126) return u;
  if (u >= 0xA0 && u <= 0xFF) return u;
  return WINANSI_ESPECIALES.get(u) ?? null;
}

/**
 * El texto en WinAnsi, listo para ir entre paréntesis en el PDF. Lo que la
 * fuente no tiene (un emoji, un ideograma) sale como "?".
 */
export function textoWinAnsi(texto) {
  let out = '';
  for (const ch of String(texto ?? '')) {
    const c = _codigo(ch) ?? 63;
    if (c === 40 || c === 41 || c === 92) out += `\\${String.fromCharCode(c)}`;
    else out += String.fromCharCode(c);
  }
  return out;
}

/**
 * Ancho en puntos de un texto en Helvetica.
 * @param {string} texto
 * @param {number} tam  Tamaño de la letra en puntos.
 * @param {boolean} [negrita]
 */
export function anchoTexto(texto, tam, negrita = false) {
  const tabla = negrita ? ANCHOS_HELVETICA_NEGRITA : ANCHOS_HELVETICA;
  let total = 0;
  for (const ch of String(texto ?? '')) {
    const c = _codigo(ch) ?? 63;
    total += tabla[c - 32] ?? 556;
  }
  return total * tam / 1000;
}

/**
 * Corta un texto para que quepa en `ancho`, con "..." al final si sobra.
 * @returns {string}
 */
export function recortar(texto, ancho, tam, negrita = false) {
  const t = String(texto ?? '');
  if (anchoTexto(t, tam, negrita) <= ancho) return t;
  const letras = [...t];
  while (letras.length > 0 && anchoTexto(`${letras.join('')}...`, tam, negrita) > ancho) letras.pop();
  return `${letras.join('').trimEnd()}...`;
}

/**
 * Pasa el atributo `d` de una ruta SVG a operadores de PDF, con escala y
 * desplazamiento, volteando la Y al alto de la página. Entiende M, L, H, V,
 * C, S y Z, en mayúscula (absoluto) y minúscula (relativo): las del isotipo.
 *
 * @param {string} d
 * @param {{ x: number, y: number, escala: number, alto: number }} t
 * @returns {string}
 */
export function rutaSVGaPDF(d, { x, y, escala, alto }) {
  const tokens = String(d ?? '').match(/[MLHVCSZmlhvcsz]|-?(?:\d+\.?\d*|\.\d+)(?:e-?\d+)?/g) ?? [];
  const px = (vx) => _n(x + vx * escala);
  const py = (vy) => _n(alto - (y + vy * escala));
  let i = 0;
  let cx = 0; let cy = 0; let sx = 0; let sy = 0;
  let c2x = null; let c2y = null;
  let cmd = '';
  const ops = [];
  const num = () => Number(tokens[i++]);
  const esNum = () => i < tokens.length && !/^[A-Za-z]$/.test(tokens[i]);
  while (i < tokens.length) {
    if (/^[A-Za-z]$/.test(tokens[i])) cmd = tokens[i++];
    const rel = cmd === cmd.toLowerCase();
    const C = cmd.toUpperCase();
    if (C === 'Z') {
      ops.push('h'); cx = sx; cy = sy; c2x = null;
      continue;
    }
    if (!esNum()) { i++; continue; }
    if (C === 'M' || C === 'L') {
      const nx = num() + (rel ? cx : 0); const ny = num() + (rel ? cy : 0);
      ops.push(`${px(nx)} ${py(ny)} ${C === 'M' ? 'm' : 'l'}`);
      if (C === 'M') { sx = nx; sy = ny; cmd = rel ? 'l' : 'L'; }
      cx = nx; cy = ny; c2x = null;
    } else if (C === 'H') {
      cx = num() + (rel ? cx : 0); ops.push(`${px(cx)} ${py(cy)} l`); c2x = null;
    } else if (C === 'V') {
      cy = num() + (rel ? cy : 0); ops.push(`${px(cx)} ${py(cy)} l`); c2x = null;
    } else if (C === 'C' || C === 'S') {
      let x1; let y1;
      if (C === 'C') { x1 = num() + (rel ? cx : 0); y1 = num() + (rel ? cy : 0); }
      else { x1 = c2x === null ? cx : 2 * cx - c2x; y1 = c2y === null ? cy : 2 * cy - c2y; }
      const x2 = num() + (rel ? cx : 0); const y2 = num() + (rel ? cy : 0);
      const nx = num() + (rel ? cx : 0); const ny = num() + (rel ? cy : 0);
      ops.push(`${px(x1)} ${py(y1)} ${px(x2)} ${py(y2)} ${px(nx)} ${py(ny)} c`);
      c2x = x2; c2y = y2; cx = nx; cy = ny;
    } else {
      i++;
    }
  }
  return ops.join('\n');
}

/**
 * Un documento nuevo. Cada método dibuja en la página actual.
 *
 * @param {{ titulo?: string, autor?: string }} [info]
 */
export function nuevoPDF({ titulo = '', autor = 'Finko' } = {}) {
  const { ancho: W, alto: H } = A4;
  /** @type {string[][]} */
  const paginas = [];
  let p = null;

  const api = {
    ancho: W,
    alto: H,
    /** Empieza una página en blanco. */
    pagina() { p = []; paginas.push(p); return api; },
    /** Vuelve a una página ya empezada (0 es la primera): para el pie "Página X de N". */
    irAPagina(i) { p = paginas[i] ?? p; return api; },
    /** Cuántas páginas lleva. */
    get paginas() { return paginas.length; },

    /**
     * Texto en una línea. `y` es la línea de base.
     * @param {number} x
     * @param {number} y
     * @param {string} texto
     * @param {{ tam?: number, negrita?: boolean, color?: string, alinear?: 'izq'|'der'|'centro' }} [o]
     */
    texto(x, y, texto, { tam = 9, negrita = false, color = '#17201d', alinear = 'izq' } = {}) {
      const w = anchoTexto(texto, tam, negrita);
      const x0 = alinear === 'der' ? x - w : alinear === 'centro' ? x - w / 2 : x;
      p.push(`BT /${negrita ? 'F2' : 'F1'} ${_n(tam)} Tf ${_rgb(color)} rg ${_n(x0)} ${_n(H - y)} Td (${textoWinAnsi(texto)}) Tj ET`);
      return api;
    },

    /**
     * Un rectángulo. `radio` redondea las cuatro esquinas.
     * @param {{ relleno?: string|null, trazo?: string|null, grosor?: number, radio?: number }} [o]
     */
    rect(x, y, w, h, { relleno = null, trazo = null, grosor = 0.75, radio = 0 } = {}) {
      const ops = [];
      if (relleno) ops.push(`${_rgb(relleno)} rg`);
      if (trazo) ops.push(`${_rgb(trazo)} RG ${_n(grosor)} w`);
      const r = Math.min(radio, w / 2, h / 2);
      const X = x; const Y = H - y - h;
      if (r <= 0) {
        ops.push(`${_n(X)} ${_n(Y)} ${_n(w)} ${_n(h)} re`);
      } else {
        const k = r * _K;
        ops.push(
          `${_n(X + r)} ${_n(Y)} m`,
          `${_n(X + w - r)} ${_n(Y)} l`,
          `${_n(X + w - r + k)} ${_n(Y)} ${_n(X + w)} ${_n(Y + r - k)} ${_n(X + w)} ${_n(Y + r)} c`,
          `${_n(X + w)} ${_n(Y + h - r)} l`,
          `${_n(X + w)} ${_n(Y + h - r + k)} ${_n(X + w - r + k)} ${_n(Y + h)} ${_n(X + w - r)} ${_n(Y + h)} c`,
          `${_n(X + r)} ${_n(Y + h)} l`,
          `${_n(X + r - k)} ${_n(Y + h)} ${_n(X)} ${_n(Y + h - r + k)} ${_n(X)} ${_n(Y + h - r)} c`,
          `${_n(X)} ${_n(Y + r)} l`,
          `${_n(X)} ${_n(Y + r - k)} ${_n(X + r - k)} ${_n(Y)} ${_n(X + r)} ${_n(Y)} c`,
          'h',
        );
      }
      ops.push(relleno && trazo ? 'B' : relleno ? 'f' : 'S');
      p.push(ops.join('\n'));
      return api;
    },

    /** Una línea recta. */
    linea(x1, y1, x2, y2, { color = '#17201d', grosor = 0.5, punteada = false } = {}) {
      p.push(`${_rgb(color)} RG ${_n(grosor)} w ${punteada ? '[2 2] 0 d' : '[] 0 d'} ${_n(x1)} ${_n(H - y1)} m ${_n(x2)} ${_n(H - y2)} l S [] 0 d`);
      return api;
    },

    /**
     * Una polilínea (la curva del saldo), con relleno opcional hasta `base`.
     * @param {Array<[number, number]>} puntos
     */
    polilinea(puntos, { color = '#184e40', grosor = 1.2, relleno = null, base = null } = {}) {
      if (!Array.isArray(puntos) || puntos.length < 2) return api;
      const tramo = puntos.map(([x, y], j) => `${_n(x)} ${_n(H - y)} ${j === 0 ? 'm' : 'l'}`).join(' ');
      if (relleno && base !== null) {
        const ult = puntos[puntos.length - 1]; const pri = puntos[0];
        p.push(`${_rgb(relleno)} rg ${tramo} ${_n(ult[0])} ${_n(H - base)} l ${_n(pri[0])} ${_n(H - base)} l h f`);
      }
      p.push(`${_rgb(color)} RG ${_n(grosor)} w 1 j ${tramo} S`);
      return api;
    },

    /** Un círculo relleno. */
    circulo(cx, cy, r, { relleno = '#17201d' } = {}) {
      const k = r * _K; const X = cx; const Y = H - cy;
      p.push(`${_rgb(relleno)} rg ${_n(X + r)} ${_n(Y)} m ${_n(X + r)} ${_n(Y + k)} ${_n(X + k)} ${_n(Y + r)} ${_n(X)} ${_n(Y + r)} c ${_n(X - k)} ${_n(Y + r)} ${_n(X - r)} ${_n(Y + k)} ${_n(X - r)} ${_n(Y)} c ${_n(X - r)} ${_n(Y - k)} ${_n(X - k)} ${_n(Y - r)} ${_n(X)} ${_n(Y - r)} c ${_n(X + k)} ${_n(Y - r)} ${_n(X + r)} ${_n(Y - k)} ${_n(X + r)} ${_n(Y)} c f`);
      return api;
    },

    /**
     * Rutas de un SVG (el isotipo), cada una con su relleno.
     * @param {Array<{ d: string, relleno: string }>} rutas
     * @param {{ x: number, y: number, escala: number }} t
     */
    svg(rutas, { x, y, escala }) {
      for (const r of rutas ?? []) {
        const ops = rutaSVGaPDF(r.d, { x, y, escala, alto: H });
        if (ops) p.push(`${_rgb(r.relleno)} rg\n${ops}\nf`);
      }
      return api;
    },

    /** El archivo, byte a byte. */
    bytes() {
      const objs = [];
      const add = (s) => { objs.push(s); return objs.length; };
      const catalogo = add('');
      const arbol = add('');
      const f1 = add('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>');
      const f2 = add('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>');
      const hijos = [];
      for (const ops of paginas) {
        const cuerpo = ops.join('\n');
        const cont = add(`<< /Length ${cuerpo.length} >>\nstream\n${cuerpo}\nendstream`);
        hijos.push(add(`<< /Type /Page /Parent ${arbol} 0 R /MediaBox [0 0 ${_n(W)} ${_n(H)}] /Resources << /Font << /F1 ${f1} 0 R /F2 ${f2} 0 R >> >> /Contents ${cont} 0 R >>`));
      }
      objs[catalogo - 1] = `<< /Type /Catalog /Pages ${arbol} 0 R >>`;
      objs[arbol - 1] = `<< /Type /Pages /Kids [${hijos.map(h => `${h} 0 R`).join(' ')}] /Count ${hijos.length} >>`;
      const info = add(`<< /Title (${textoWinAnsi(titulo)}) /Author (${textoWinAnsi(autor)}) /Producer (Finko) >>`);

      let out = '%PDF-1.4\n%\xE2\xE3\xCF\xD3\n';
      const offsets = [];
      objs.forEach((o, j) => {
        offsets.push(out.length);
        out += `${j + 1} 0 obj\n${o}\nendobj\n`;
      });
      const xref = out.length;
      out += `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n`;
      out += offsets.map(o => `${String(o).padStart(10, '0')} 00000 n \n`).join('');
      out += `trailer\n<< /Size ${objs.length + 1} /Root ${catalogo} 0 R /Info ${info} 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
      const bytes = new Uint8Array(out.length);
      for (let j = 0; j < out.length; j++) bytes[j] = out.charCodeAt(j) & 255;
      return bytes;
    },
  };
  return api;
}

/**
 * Entrega el PDF como archivo descargado, igual que `descargarCSV`. El enlace
 * se suelta un rato después: Safari en iPhone lo lee tarde y, soltado en el
 * acto, la descarga sale vacía. Lanza si el navegador no deja crear el archivo.
 *
 * @param {string} nombre Con su `.pdf`.
 * @param {Uint8Array} bytes
 */
export function descargarPDF(nombre, bytes) {
  const blob = new Blob([bytes], { type: 'application/pdf' });
  const url  = URL.createObjectURL(blob);
  const a    = document.createElement('a');
  a.href     = url;
  a.download = nombre;
  a.rel      = 'noopener';
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}
