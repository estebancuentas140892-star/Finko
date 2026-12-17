/**
 * documentos/view.js - la hoja "Escanear un recibo" (ADR 228 D6).
 *
 * Cuatro estados, uno a la vez dentro de `#modal-escaner .modal__body`:
 *
 * 1. **inicio**: Tino con la factura, "Tomar foto" y "Elegir imagen o PDF".
 *    La primera vez avisa que Finko descarga su lector (unos 4 MB).
 * 2. **leyendo**: la vista previa, la barra de avance y qué está haciendo.
 * 3. **resultado**: lo que leyó (en la Etapa 3, los campos reconocidos) y el
 *    texto completo plegado.
 * 4. **error**: qué pasó en palabras simples y cómo seguir.
 *
 * HTML puro: lo pinta y lo conecta `index.js`.
 */

import { esc } from '../../infra/utils.js';
import { icon } from '../../infra/icons.js';
import { htmlTinoSol } from '../../infra/ilustraciones.js';

/** Lo que pesa el lector la primera vez, redondeado para decirlo. */
export const PESO_LECTOR_MB = 4;

// ── PURAS ────────────────────────────────────────────────────────

/** Qué decir para cada falla del lector. */
export const MENSAJES_ERROR = Object.freeze({
  formato: {
    titulo: 'No pude abrir ese archivo',
    texto: 'Prueba con una foto (JPG o PNG) o con un PDF.',
  },
  grande: {
    titulo: 'El archivo es muy pesado',
    texto: 'Elige uno de menos de 15 MB. Una foto del recibo suele pesar menos de 5 MB.',
  },
  'pdf-clave': {
    titulo: 'Ese PDF tiene clave',
    texto: 'Finko no puede abrir un PDF protegido. Ábrelo en tu teléfono y toma una captura de pantalla.',
  },
  'sin-red': {
    titulo: 'Necesito internet una vez',
    texto: `Para leer tu primer documento Finko descarga su lector (unos ${PESO_LECTOR_MB} MB). Conéctate e inténtalo otra vez; después funciona sin internet.`,
  },
  tiempo: {
    titulo: 'La lectura tardó demasiado',
    texto: 'Prueba con una foto más cercana del recibo, o cierra otras apps y vuelve a intentarlo.',
  },
  motor: {
    titulo: 'Algo falló al leer',
    texto: 'Vuelve a intentarlo. Si sigue fallando, registra el gasto a mano.',
  },
});

/** Consejo para cada problema de calidad de la foto (`imagen.js`). */
export const CONSEJOS_CALIDAD = Object.freeze({
  pequena: 'La imagen es muy pequeña: acércate para que el recibo llene la foto.',
  oscura: 'La foto quedó oscura: busca más luz o enciende el flash.',
  'sin-contraste': 'Casi no se distingue el texto del fondo: pon el recibo sobre una superficie oscura y con buena luz.',
  borrosa: 'La foto quedó movida: apoya los codos y vuelve a tomarla.',
});

/** Bajo esta confianza del OCR la lectura se marca como dudosa. */
export const CONFIANZA_DUDOSA = 60;

/**
 * Los avisos de una lectura: por qué pudo salir mal y qué hacer. Vacío si
 * todo se ve bien. Los problemas de la foto solo se dicen cuando la lectura
 * de verdad salió floja, para no regañar por una foto que sí se leyó.
 *
 * @param {{ texto?: string, confianza?: number|null, calidad?: { problemas?: string[] }|null }} lectura
 * @returns {string[]}
 */
export function avisosDeLectura(lectura) {
  const texto = String(lectura?.texto ?? '').trim();
  const confianza = lectura?.confianza;
  const sinTexto = (texto.match(/[\p{L}\p{N}]/gu) ?? []).length < 8;
  const dudosa = typeof confianza === 'number' && confianza < CONFIANZA_DUDOSA;
  if (!sinTexto && !dudosa) return [];
  const avisos = [sinTexto
    ? 'No encontré texto en la imagen. Revisa que el recibo se vea completo y derecho.'
    : 'Leí con dudas. Revisa bien cada dato antes de usarlo.'];
  for (const p of lectura?.calidad?.problemas ?? []) {
    if (CONSEJOS_CALIDAD[p]) avisos.push(CONSEJOS_CALIDAD[p]);
  }
  return avisos;
}

/**
 * La frase de avance: qué hace el lector. El porcentaje va aparte
 * (`porcentajeDeProgreso`), fuera de la región viva, para que un lector de
 * pantalla diga la etapa una vez y no cada punto.
 *
 * @param {{ etapa?: string, pagina?: number, paginas?: number }} p
 * @returns {string}
 */
export function textoDeProgreso(p) {
  const pagina = p?.paginas > 1 ? ` (página ${p.pagina} de ${p.paginas})` : '';
  switch (p?.etapa) {
    case 'abriendo': return 'Abriendo el archivo';
    case 'preparando': return 'Preparando el lector';
    case 'leyendo': return `Leyendo el documento${pagina}`;
    default: return 'Un momento';
  }
}

/**
 * Cuánto lleva la lectura, de 0 a 100. Solo avanza mientras lee: preparar
 * el lector no tiene un avance que valga la pena mostrar.
 *
 * @param {{ etapa?: string, avance?: number }} p
 * @returns {number}
 */
export function porcentajeDeProgreso(p) {
  if (p?.etapa !== 'leyendo') return 0;
  return Math.round(Math.max(0, Math.min(1, Number(p.avance) || 0)) * 100);
}

// ── HTML ─────────────────────────────────────────────────────────

/**
 * Estado inicio.
 * @param {{ descargado: boolean }} d
 * @returns {string}
 */
export function htmlInicioEscaner({ descargado }) {
  const primeraVez = descargado ? '' : `
      <p class="escaner__nota" data-escaner-primera-vez>La primera vez Finko descarga su lector (unos ${PESO_LECTOR_MB} MB). Después funciona sin internet.</p>`;
  return `
    <div class="escaner escaner--inicio" data-escaner-estado="inicio">
      <div class="escaner__tino">${htmlTinoSol('factura', { tamano: 88 })}</div>
      <p class="escaner__lead">Toma una foto del recibo o elige un archivo. Finko lo lee aquí, en tu teléfono: no sale a ninguna parte.</p>
      <div class="escaner__acciones">
        <button class="btn btn-primary escaner__boton" type="button" data-action="escanear-elegir" data-fuente="camara">
          ${icon('camara')}<span>Tomar foto</span>
        </button>
        <button class="btn btn-secondary escaner__boton" type="button" data-action="escanear-elegir" data-fuente="archivo">
          ${icon('doc')}<span>Elegir imagen o PDF</span>
        </button>
      </div>${primeraVez}
    </div>`;
}

/**
 * Estado leyendo. La barra y su frase se actualizan con `pintarProgreso()`.
 * @param {{ vista?: string|null }} d
 * @returns {string}
 */
export function htmlLeyendo({ vista = null } = {}) {
  const img = vista
    ? `<img class="escaner__vista" src="${esc(vista)}" alt="Vista previa del documento">`
    : `<div class="escaner__tino">${htmlTinoSol('con-lupa', { tamano: 88 })}</div>`;
  return `
    <div class="escaner escaner--leyendo" data-escaner-estado="leyendo">
      ${img}
      <div class="progress escaner__barra" role="progressbar" aria-label="Avance de la lectura" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0">
        <div class="progress-bar" data-escaner-barra style="width:0%"></div>
      </div>
      <p class="escaner__estado"><span data-escaner-frase aria-live="polite">${esc(textoDeProgreso({ etapa: 'abriendo' }))}</span> <span class="escaner__pct" data-escaner-pct></span></p>
      <button class="btn btn-ghost escaner__cancelar" type="button" data-action="escanear-cancelar">Cancelar</button>
    </div>`;
}

/**
 * Estado resultado (Etapa 2: el texto leído y los avisos).
 * @param {{ lectura: import('./motor.js').Lectura }} d
 * @returns {string}
 */
export function htmlResultado({ lectura }) {
  const avisos = avisosDeLectura(lectura);
  const htmlAvisos = avisos.length
    ? `<ul class="escaner__avisos" role="list">${avisos.map(a => `<li>${esc(a)}</li>`).join('')}</ul>`
    : '';
  const origen = lectura.fuente === 'pdf-texto' ? 'Texto del PDF' : 'Texto leído';
  const texto = String(lectura.texto ?? '').trim();
  return `
    <div class="escaner escaner--resultado" data-escaner-estado="resultado">
      <img class="escaner__vista escaner__vista--mini" src="${esc(lectura.vista)}" alt="Vista previa del documento">
      ${htmlAvisos}
      <details class="escaner__texto" ${avisos.length ? '' : 'open'}>
        <summary>${esc(origen)}</summary>
        <pre class="escaner__pre" tabindex="0">${esc(texto || 'Sin texto')}</pre>
      </details>
      <div class="escaner__acciones">
        <button class="btn btn-secondary escaner__boton" type="button" data-action="escanear-otra-vez">
          ${icon('camara')}<span>Escanear otra vez</span>
        </button>
      </div>
    </div>`;
}

/**
 * Estado error.
 * @param {string} codigo - de `ErrorLector`.
 * @returns {string}
 */
export function htmlErrorEscaner(codigo) {
  const m = MENSAJES_ERROR[codigo] ?? MENSAJES_ERROR.motor;
  return `
    <div class="escaner escaner--error" data-escaner-estado="error" data-codigo="${esc(codigo)}">
      <div class="escaner__tino">${htmlTinoSol('pensando', { tamano: 80 })}</div>
      <p class="escaner__lead"><strong>${esc(m.titulo)}</strong></p>
      <p class="escaner__nota">${esc(m.texto)}</p>
      <div class="escaner__acciones">
        <button class="btn btn-primary escaner__boton" type="button" data-action="escanear-otra-vez">Intentar otra vez</button>
      </div>
    </div>`;
}
