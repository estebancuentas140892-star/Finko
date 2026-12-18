/**
 * infra/pdf.js - escribe un PDF sencillo sin librerías (ADR 233 D4).
 *
 * Páginas tamaño carta con texto en Helvetica y Helvetica negrita (dos de las
 * catorce fuentes que todo lector de PDF trae, así que no se incrusta
 * ninguna), rectángulos, líneas y una imagen JPEG opcional. Las coordenadas
 * se dan desde la esquina de arriba a la izquierda, en puntos (72 por
 * pulgada). Puro: arma bytes, sin DOM.
 *
 * El texto va en WinAnsi (las letras del español, sus tildes, la ñ, ¿ y ¡).
 * Lo que esa codificación no tiene (una flecha, un emoji) se cambia por algo
 * que sí, o se quita.
 */

/** Tamaño carta, en puntos. */
export const ANCHO_PAGINA = 612;
export const ALTO_PAGINA = 792;

/** Anchos de Helvetica (regular y negrita) para los códigos 32 a 126, en milésimas. */
const _ANCHOS = {
  F1: [278, 278, 355, 556, 556, 889, 667, 191, 333, 333, 389, 584, 278, 333, 278, 278, 556, 556, 556, 556, 556, 556, 556, 556, 556, 556, 278, 278, 584, 584, 584, 556, 1015, 667, 667, 722, 722, 667, 611, 778, 722, 278, 500, 667, 556, 833, 722, 778, 667, 778, 722, 667, 611, 722, 667, 944, 667, 667, 611, 278, 278, 278, 469, 556, 333, 556, 556, 500, 556, 556, 278, 556, 556, 222, 222, 500, 222, 833, 556, 556, 556, 556, 333, 500, 278, 556, 500, 722, 500, 500, 500, 334, 260, 334, 584],
  F2: [278, 333, 474, 556, 556, 889, 722, 238, 333, 333, 389, 584, 278, 333, 278, 278, 556, 556, 556, 556, 556, 556, 556, 556, 556, 556, 333, 333, 584, 584, 584, 611, 975, 722, 722, 722, 722, 667, 611, 778, 722, 278, 556, 722, 611, 833, 722, 778, 667, 778, 722, 667, 611, 722, 667, 944, 667, 667, 611, 333, 278, 333, 584, 556, 333, 556, 611, 556, 611, 556, 333, 611, 611, 278, 278, 556, 278, 889, 611, 611, 611, 611, 389, 556, 333, 611, 556, 778, 556, 556, 500, 389, 280, 389, 584],
};

/** Signos de fuera de ASCII con su ancho propio: [regular, negrita]. */
const _ANCHOS_ESPECIALES = {
  '¿': [611, 611], '¡': [333, 333], 'º': [365, 365], 'ª': [370, 370], '°': [400, 400],
  '·': [278, 278], '«': [556, 556], '»': [556, 556], '×': [584, 584], '€': [556, 556],
  '“': [333, 500], '”': [333, 500], '‘': [222, 278], '’': [222, 278], '•': [350, 350],
  '…': [1000, 1000], 'í': [278, 278], 'ì': [278, 278], 'î': [278, 278], 'ï': [278, 278],
};

/** Los signos de WinAnsi (cp1252) entre 128 y 159 que el español puede usar. */
const _CP1252 = {
  '€': 0x80, '‚': 0x82, '„': 0x84, '…': 0x85, '‘': 0x91, '’': 0x92, '“': 0x93, '”': 0x94, '•': 0x95,
};

/** Lo que WinAnsi no tiene, cambiado por algo que sí. */
const _CAMBIOS = [
  [/→/g, '>'], [/←/g, '<'], [/[\u2013\u2014\u2212]/g, '-'], [/\u00A0/g, ' '], [/[\u200B-\u200D\uFEFF]/g, ''],
];

/**
 * El texto como lo escribe el PDF: cada carácter, un byte de WinAnsi. Lo que
 * no tiene byte se quita. Pura.
 *
 * @param {unknown} texto
 * @returns {string} Una cadena de códigos 0 a 255.
 */
export function aWinAnsi(texto) {
  let s = String(texto ?? '');
  for (const [rx, por] of _CAMBIOS) s = s.replace(rx, por);
  let salida = '';
  for (const c of s.normalize('NFC')) {
    const code = c.codePointAt(0);
    if (code === 9 || code === 10 || code === 13) salida += ' ';
    else if (code >= 32 && code <= 126) salida += c;
    else if (code >= 160 && code <= 255) salida += c;
    else if (_CP1252[c]) salida += String.fromCharCode(_CP1252[c]);
  }
  return salida;
}

/** El ancho de un carácter ya en WinAnsi, en milésimas del tamaño. */
function _anchoCaracter(c, negrita) {
  const code = c.charCodeAt(0);
  const tabla = negrita ? _ANCHOS.F2 : _ANCHOS.F1;
  if (code >= 32 && code <= 126) return tabla[code - 32];
  const original = Object.entries(_CP1252).find(([, v]) => v === code)?.[0] ?? c;
  const especial = _ANCHOS_ESPECIALES[original];
  if (especial) return especial[negrita ? 1 : 0];
  // Una letra con tilde mide lo que su letra sin tilde.
  const base = original.normalize('NFD').charAt(0);
  const b = base.charCodeAt(0);
  if (b >= 32 && b <= 126) return tabla[b - 32];
  return 556;
}

/**
 * Cuánto mide un texto, en puntos. Pura.
 *
 * @param {string} texto
 * @param {number} tam Tamaño de la letra, en puntos.
 * @param {boolean} [negrita]
 * @returns {number}
 */
export function anchoDeTexto(texto, tam, negrita = false) {
  let total = 0;
  for (const c of aWinAnsi(texto)) total += _anchoCaracter(c, negrita);
  return (total * tam) / 1000;
}

/**
 * Recorta un texto para que quepa en un ancho, con "..." al final si hizo
 * falta. Pura.
 *
 * @param {string} texto
 * @param {number} ancho En puntos.
 * @param {number} tam
 * @param {boolean} [negrita]
 * @returns {string}
 */
export function recortarTexto(texto, ancho, tam, negrita = false) {
  const limpio = aWinAnsi(texto);
  if (anchoDeTexto(limpio, tam, negrita) <= ancho) return limpio;
  const puntos = anchoDeTexto('...', tam, negrita);
  let corte = limpio;
  while (corte && anchoDeTexto(corte, tam, negrita) + puntos > ancho) corte = corte.slice(0, -1);
  return `${corte.trimEnd()}...`;
}

/**
 * Parte un texto en renglones que quepan en un ancho. Pura.
 *
 * @param {string} texto
 * @param {number} ancho
 * @param {number} tam
 * @param {boolean} [negrita]
 * @returns {string[]}
 */
export function partirEnRenglones(texto, ancho, tam, negrita = false) {
  const palabras = aWinAnsi(texto).split(/\s+/).filter(Boolean);
  const renglones = [];
  let actual = '';
  for (const p of palabras) {
    const prueba = actual ? `${actual} ${p}` : p;
    if (anchoDeTexto(prueba, tam, negrita) <= ancho || !actual) actual = prueba;
    else {
      renglones.push(actual);
      actual = p;
    }
  }
  if (actual) renglones.push(actual);
  return renglones.map(r => recortarTexto(r, ancho, tam, negrita));
}

/** La constante de Bézier que aproxima un cuarto de círculo. */
const _K = 0.5523;

/** Un número corto para el PDF: sin ceros de más. */
function _n(v) {
  return String(Math.round(v * 100) / 100);
}

/** Un color '#rrggbb' como los tres números del PDF. */
function _color(hex) {
  const m = /^#?([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(hex ?? '');
  if (!m) return '0 0 0';
  return [m[1], m[2], m[3]].map(h => _n(parseInt(h, 16) / 255)).join(' ');
}

/** Una cadena literal del PDF, con lo que el formato reserva escapado. */
function _cadena(winAnsi) {
  return `(${winAnsi.replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)')})`;
}

/**
 * Un documento en construcción.
 *
 * @param {{ titulo?: string, autor?: string }} [meta]
 */
export function crearPdf({ titulo = 'Informe de Finko', autor = 'Finko' } = {}) {
  /** @type {string[][]} Las órdenes de dibujo de cada página. */
  const paginas = [];
  /** @type {{ bytes: Uint8Array, ancho: number, alto: number } | null} */
  let imagen = null;
  /** La página en la que se dibuja ahora (índice desde 0). */
  let indice = -1;
  const actual = () => paginas[indice];
  const y = (arriba) => ALTO_PAGINA - arriba;

  return {
    /** Empieza una página nueva y la deja como la actual. */
    pagina() {
      paginas.push([]);
      indice = paginas.length - 1;
      return paginas.length;
    },
    /** Cuántas páginas lleva. */
    get paginas() {
      return paginas.length;
    },
    /** Dibuja en una página ya hecha (desde 1), por ejemplo el pie con el total de páginas. */
    enPagina(numero, fn) {
      if (!paginas[numero - 1]) return;
      const antes = indice;
      indice = numero - 1;
      fn();
      indice = antes;
    },
    /**
     * Un texto en una línea. `x` es el borde izquierdo, o el derecho con
     * `alinear: 'der'`; `arriba` es la línea base, medida desde arriba.
     */
    texto(x, arriba, texto, { tam = 10, negrita = false, color = '#1c2421', alinear = 'izq' } = {}) {
      const t = aWinAnsi(texto);
      if (!t) return;
      const ancho = anchoDeTexto(t, tam, negrita);
      const x0 = alinear === 'der' ? x - ancho : alinear === 'centro' ? x - ancho / 2 : x;
      actual().push(`BT /${negrita ? 'F2' : 'F1'} ${_n(tam)} Tf ${_color(color)} rg ${_n(x0)} ${_n(y(arriba))} Td ${_cadena(t)} Tj ET`);
    },
    /**
     * Un rectángulo relleno y, si se pide, con borde. `radio` redondea las
     * cuatro esquinas (ADR 240 D3).
     */
    rect(x, arriba, ancho, alto, { relleno = null, borde = null, grosor = 0.5, radio = 0 } = {}) {
      if (!relleno && !borde) return;
      const ops = [];
      if (relleno) ops.push(`${_color(relleno)} rg`);
      if (borde) ops.push(`${_color(borde)} RG ${_n(grosor)} w`);
      const r = Math.max(0, Math.min(radio, ancho / 2, alto / 2));
      const X = x; const Y = y(arriba + alto);
      if (r === 0) {
        ops.push(`${_n(X)} ${_n(Y)} ${_n(ancho)} ${_n(alto)} re`);
      } else {
        const k = r * _K;
        const W = ancho; const H = alto;
        ops.push(
          `${_n(X + r)} ${_n(Y)} m ${_n(X + W - r)} ${_n(Y)} l`,
          `${_n(X + W - r + k)} ${_n(Y)} ${_n(X + W)} ${_n(Y + r - k)} ${_n(X + W)} ${_n(Y + r)} c`,
          `${_n(X + W)} ${_n(Y + H - r)} l`,
          `${_n(X + W)} ${_n(Y + H - r + k)} ${_n(X + W - r + k)} ${_n(Y + H)} ${_n(X + W - r)} ${_n(Y + H)} c`,
          `${_n(X + r)} ${_n(Y + H)} l`,
          `${_n(X + r - k)} ${_n(Y + H)} ${_n(X)} ${_n(Y + H - r + k)} ${_n(X)} ${_n(Y + H - r)} c`,
          `${_n(X)} ${_n(Y + r)} l`,
          `${_n(X)} ${_n(Y + r - k)} ${_n(X + r - k)} ${_n(Y)} ${_n(X + r)} ${_n(Y)} c h`,
        );
      }
      ops.push(relleno && borde ? 'B' : relleno ? 'f' : 'S');
      actual().push(ops.join(' '));
    },
    /** Una línea recta; `punteada` la dibuja en trazos cortos. */
    linea(x1, arriba1, x2, arriba2, { color = '#d9dedb', grosor = 0.5, punteada = false } = {}) {
      actual().push(`${_color(color)} RG ${_n(grosor)} w ${punteada ? '[2 2] 0 d ' : ''}${_n(x1)} ${_n(y(arriba1))} m ${_n(x2)} ${_n(y(arriba2))} l S${punteada ? ' [] 0 d' : ''}`);
    },
    /**
     * Una línea de varios tramos (la curva del saldo, ADR 240 D2). Con
     * `relleno`, el área hasta `base` se pinta antes.
     *
     * @param {Array<[number, number]>} puntos [x, arriba]
     */
    polilinea(puntos, { color = '#184e40', grosor = 1, relleno = null, base = null } = {}) {
      if (!Array.isArray(puntos) || puntos.length < 2) return;
      const tramo = puntos.map(([px, py], i) => `${_n(px)} ${_n(y(py))} ${i === 0 ? 'm' : 'l'}`).join(' ');
      if (relleno && base !== null) {
        const ult = puntos[puntos.length - 1];
        actual().push(`${_color(relleno)} rg ${tramo} ${_n(ult[0])} ${_n(y(base))} l ${_n(puntos[0][0])} ${_n(y(base))} l h f`);
      }
      actual().push(`${_color(color)} RG ${_n(grosor)} w 1 j ${tramo} S`);
    },
    /** Un círculo relleno: el centro y el radio. */
    circulo(cx, arriba, r, { relleno = '#1c2421' } = {}) {
      const k = r * _K; const X = cx; const Y = y(arriba);
      actual().push(`${_color(relleno)} rg ${_n(X + r)} ${_n(Y)} m ${_n(X + r)} ${_n(Y + k)} ${_n(X + k)} ${_n(Y + r)} ${_n(X)} ${_n(Y + r)} c ${_n(X - k)} ${_n(Y + r)} ${_n(X - r)} ${_n(Y + k)} ${_n(X - r)} ${_n(Y)} c ${_n(X - r)} ${_n(Y - k)} ${_n(X - k)} ${_n(Y - r)} ${_n(X)} ${_n(Y - r)} c ${_n(X + k)} ${_n(Y - r)} ${_n(X + r)} ${_n(Y - k)} ${_n(X + r)} ${_n(Y)} c f`);
    },
    /**
     * Una imagen JPEG (una sola por documento, por ejemplo el logo), en el
     * rectángulo pedido. `pixeles` es su tamaño real.
     */
    jpeg(bytes, x, arriba, ancho, alto, pixeles) {
      if (!bytes?.length || !pixeles?.ancho || !pixeles?.alto) return;
      imagen = { bytes, ancho: pixeles.ancho, alto: pixeles.alto };
      actual().push(`q ${_n(ancho)} 0 0 ${_n(alto)} ${_n(x)} ${_n(y(arriba + alto))} cm /Im1 Do Q`);
    },
    /**
     * Los bytes del PDF.
     *
     * @param {{ fecha?: Date }} [opciones]
     * @returns {Uint8Array}
     */
    bytes({ fecha = new Date() } = {}) {
      if (!paginas.length) this.pagina();
      const latin1 = (s) => Uint8Array.from(s, c => c.charCodeAt(0) & 0xFF);
      const partes = [];
      const offsets = [];
      let largo = 0;
      const poner = (bytes) => { partes.push(bytes); largo += bytes.length; };
      const objeto = (n, cuerpo) => {
        offsets[n] = largo;
        if (typeof cuerpo === 'string') poner(latin1(`${n} 0 obj\n${cuerpo}\nendobj\n`));
        else cuerpo.forEach(poner);
      };

      // 1 catálogo, 2 páginas, 3 y 4 fuentes, 5 información, 6 imagen (si hay); luego cada página y su contenido.
      const primeraPagina = 7;
      const kids = paginas.map((_, i) => `${primeraPagina + i * 2} 0 R`).join(' ');
      poner(latin1('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n'));
      objeto(1, '<< /Type /Catalog /Pages 2 0 R >>');
      objeto(2, `<< /Type /Pages /Kids [${kids}] /Count ${paginas.length} >>`);
      objeto(3, '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>');
      objeto(4, '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>');
      const p = (v) => String(v).padStart(2, '0');
      const cuando = `D:${fecha.getFullYear()}${p(fecha.getMonth() + 1)}${p(fecha.getDate())}${p(fecha.getHours())}${p(fecha.getMinutes())}${p(fecha.getSeconds())}`;
      objeto(5, `<< /Title ${_cadena(aWinAnsi(titulo))} /Author ${_cadena(aWinAnsi(autor))} /Creator (Finko) /Producer (Finko) /CreationDate (${cuando}) >>`);
      if (imagen) {
        objeto(6, [
          latin1(`6 0 obj\n<< /Type /XObject /Subtype /Image /Width ${imagen.ancho} /Height ${imagen.alto} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${imagen.bytes.length} >>\nstream\n`),
          imagen.bytes,
          latin1('\nendstream\nendobj\n'),
        ]);
      } else {
        objeto(6, '<< >>');
      }
      const recursos = `<< /Font << /F1 3 0 R /F2 4 0 R >>${imagen ? ' /XObject << /Im1 6 0 R >>' : ''} >>`;
      paginas.forEach((ops, i) => {
        const nPagina = primeraPagina + i * 2;
        const contenido = latin1(ops.join('\n'));
        objeto(nPagina, `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${ANCHO_PAGINA} ${ALTO_PAGINA}] /Resources ${recursos} /Contents ${nPagina + 1} 0 R >>`);
        objeto(nPagina + 1, [
          latin1(`${nPagina + 1} 0 obj\n<< /Length ${contenido.length} >>\nstream\n`),
          contenido,
          latin1('\nendstream\nendobj\n'),
        ]);
      });

      const total = primeraPagina + paginas.length * 2;
      const inicioXref = largo;
      let xref = `xref\n0 ${total}\n0000000000 65535 f \n`;
      for (let n = 1; n < total; n++) xref += `${String(offsets[n]).padStart(10, '0')} 00000 n \n`;
      poner(latin1(`${xref}trailer\n<< /Size ${total} /Root 1 0 R /Info 5 0 R >>\nstartxref\n${inicioXref}\n%%EOF\n`));

      const salida = new Uint8Array(largo);
      let i = 0;
      for (const parte of partes) {
        salida.set(parte, i);
        i += parte.length;
      }
      return salida;
    },
  };
}
