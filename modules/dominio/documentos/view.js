/**
 * documentos/view.js - la hoja "Escanear un recibo" (ADR 228 D6).
 *
 * Cuatro estados, uno a la vez dentro de `#modal-escaner .modal__body`:
 *
 * 1. **inicio**: Tino con la factura, "Tomar foto" y "Elegir imagen o PDF".
 *    La primera vez avisa que Finko descarga su lector (unos 4 MB).
 * 2. **leyendo**: la vista previa, la barra de avance y qué está haciendo.
 * 3. **resultado**: lo que Finko encontró (total, lugar, fecha y lo demás
 *    que el documento trae, con "Revisa" donde duda), "Registrar como
 *    gasto", "Es el pago de un gasto fijo", "Es un abono a una deuda" y el
 *    texto completo plegado. De ahí, "¿A qué deuda abonas?"
 *    (`htmlElegirDeuda`) y "¿Qué gasto fijo pagaste?" (`htmlElegirFijo`),
 *    que lleva a revisar el valor del pago (`htmlRevisarFijo`).
 * 4. **error**: qué pasó en palabras simples y cómo seguir.
 *
 * Guardar en el teléfono (LEC.5a, ADR 232): "Guardar el documento" en el
 * resultado lleva a **guardado**; "Tus documentos" en el inicio, a la lista
 * (`htmlDocumentos`) y de ahí a uno (`htmlDocumento`), con descargar y borrar.
 * LEC.5b: la casilla "Guardar también el documento" (`htmlCasillaGuardar`)
 * sobre los botones que registran (`data-escaner-registra`), y
 * `htmlDocumentoAusente` cuando un gasto pide un documento que no está.
 *
 * Un mensaje del banco (ADR 231) entra por **pegar** (`htmlPegarMensaje`) y
 * llega a su propio resultado (`htmlResultadoMensaje`), con los mismos
 * destinos y "Anotar como ingreso" cuando el dinero entró.
 *
 * HTML puro: lo pinta y lo conecta `index.js`.
 */

import { CON_CUAL_TARJETA } from '../../core/constants.js';
import { esc, f, fechaLegible, fechaLocalISO } from '../../infra/utils.js';
import { miles } from '../../infra/miles.js';
import { icon } from '../../infra/icons.js';
import { htmlTinoSol } from '../../infra/ilustraciones.js';
import { pesoLegible } from '../../infra/adjuntos.js';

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
/** Antes de tomar la foto: de qué depende que Finko lea bien. */
/** Copia el texto leído: para pegarlo en un mensaje cuando algo salió mal. */
export const BOTON_COPIAR_TEXTO = '<button class="btn btn-ghost btn-sm escaner__copiar" type="button" data-action="escanear-copiar-texto">Copiar el texto</button>';

/**
 * El consejo de cada forma de leer, al tocarla y antes de abrir la cámara o
 * los archivos: uno distinto para cada una, corto, para leerlo de un vistazo.
 */
export const CONSEJOS_ANTES = Object.freeze({
  camara: {
    titulo: 'Toma la foto lo más legible posible',
    texto: 'El recibo derecho y estirado, con buena luz, sin sombras y llenando la pantalla. Así Finko evita errores.',
    boton: 'Abrir la cámara',
    icono: 'camara',
  },
  archivo: {
    titulo: 'Elige el archivo original',
    texto: 'Si la factura llegó en PDF, elige el PDF: se lee exacto. También lee el extracto que descargas de tu banco y anota todos sus movimientos.',
    boton: 'Elegir imagen o PDF',
    icono: 'doc',
  },
});

export const CONSEJOS_CALIDAD = Object.freeze({
  pequena: 'La imagen es muy pequeña: acércate para que el recibo llene la foto.',
  oscura: 'La foto quedó oscura: busca más luz o enciende el flash.',
  'sin-contraste': 'Casi no se distingue el texto del fondo: pon el recibo sobre una superficie oscura y con buena luz.',
  borrosa: 'La foto quedó movida: apoya los codos y vuelve a tomarla.',
});

/** Bajo esta confianza del OCR la lectura se marca como dudosa. */
export const CONFIANZA_DUDOSA = 60;

/**
 * LEC.8: lo que leyó el lector propio (Tesseract) lo dice siempre, aunque
 * la lectura salga bien: aún está en prueba y se equivoca más que la IA.
 */
export const AVISO_LECTOR_PROPIO = 'Esta factura o recibo lo leyó el lector propio de Finko, que aún está en prueba. Revisa bien los datos.';

/** LEC.8: por qué no leyó la IA, cuando vale la pena decirlo. */
export const MOTIVOS_SIN_IA = Object.freeze({
  'sin-red': 'No hay internet.',
  fallo: 'La lectura con IA no respondió.',
});

/**
 * Los avisos de una lectura: por qué pudo salir mal y qué hacer. Vacío si
 * todo se ve bien. Los problemas de la foto solo se dicen cuando la lectura
 * de verdad salió floja, para no regañar por una foto que sí se leyó.
 *
 * @param {{ texto?: string, confianza?: number|null, lector?: string, sinIa?: string|null, calidad?: { problemas?: string[] }|null }} lectura
 * @returns {string[]}
 */
export function avisosDeLectura(lectura) {
  const resto = _avisosDelTexto(lectura);
  if (lectura?.lector !== 'telefono') return resto;
  const propio = [MOTIVOS_SIN_IA[lectura.sinIa], AVISO_LECTOR_PROPIO].filter(Boolean).join(' ');
  return [propio, ...resto];
}

function _avisosDelTexto(lectura) {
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
    case 'leyendo-ia': return 'Leyendo con IA';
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

/** Cómo se dice cada medio de pago que reconoce `logic.js`. */
export const MEDIOS_PAGO = Object.freeze({
  efectivo: 'Efectivo',
  'tarjeta-debito': 'Tarjeta débito',
  'tarjeta-credito': 'Tarjeta crédito',
  tarjeta: 'Tarjeta',
  nequi: 'Nequi',
  daviplata: 'Daviplata',
  pse: 'PSE',
  'bre-b': 'Bre-B',
  transferencia: 'Transferencia',
});

const _MONEDAS = Object.freeze({ USD: 'Dólares (USD)', EUR: 'Euros (EUR)' });

/**
 * Una hora de 24 horas como se dice en Colombia: "18:42" → "6:42 p. m.".
 *
 * @param {string} hhmm
 * @returns {string} '' si no es una hora.
 */
export function horaLegible(hhmm) {
  const m = /^(\d{2}):(\d{2})$/.exec(String(hhmm ?? ''));
  if (!m) return '';
  const h = Number(m[1]);
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${m[2]} ${h < 12 ? 'a. m.' : 'p. m.'}`;
}

/**
 * Un NIT con sus puntos y el dígito de verificación: "900.123.456-7".
 *
 * @param {{ numero: string, dv: string|null }} nit
 * @returns {string}
 */
export function nitLegible(nit) {
  const numero = String(nit?.numero ?? '').replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return nit?.dv != null ? `${numero}-${nit.dv}` : numero;
}

/** El rótulo del monto principal según el tipo de documento. */
const _ROTULO_TOTAL = Object.freeze({ recibo: 'Total', cuenta: 'Total a pagar', comprobante: 'Valor', desconocido: 'Total' });

const _fila = (rotulo, valor, { revisar = false, campo = null } = {}) => ({ rotulo, valor, revisar, vacio: false, campo });
const _vacia = (rotulo, texto, campo = null) => ({ rotulo, valor: texto, revisar: false, vacio: true, campo });
const _duda = c => c?.confianza === 'baja';

function _fecha(interp) {
  if (!interp.fecha) return null;
  const hora = interp.hora ? horaLegible(interp.hora.valor) : '';
  return _fila('Fecha', [fechaLegible(interp.fecha.valor), hora].filter(Boolean).join(', '), { revisar: _duda(interp.fecha), campo: 'fecha' });
}

/**
 * Las filas que la hoja muestra bajo el total, en orden. El lugar y la fecha
 * salen siempre, y si no se encontraron lo dicen: ningún dato se completa.
 *
 * @param {import('./logic.js').Interpretacion} interp
 * @returns {Array<{ rotulo: string, valor: string, revisar: boolean, vacio: boolean }>}
 */
export function filasDelDocumento(interp) {
  if (!interp || interp.tipo === 'contrato') return [];
  const filas = [];
  const agregar = (fila) => { if (fila) filas.push(fila); };
  const texto = (rotulo, campo) => (interp[campo] ? _fila(rotulo, interp[campo].valor, { revisar: _duda(interp[campo]), campo }) : null);
  const monto = (rotulo, campo) => (interp[campo] ? _fila(rotulo, f(interp[campo].valor), { revisar: _duda(interp[campo]), campo }) : null);
  const nit = interp.nit ? _fila('NIT', nitLegible(interp.nit), { revisar: interp.nit.valido === false, campo: 'nit' }) : null;

  if (interp.tipo === 'comprobante') {
    agregar(texto('Para', 'destinatario'));
    agregar(_fecha(interp) ?? _vacia('Fecha', 'No la encontré', 'fecha'));
    agregar(texto('Desde', 'cuentaOrigen'));
    agregar(texto('Hacia', 'cuentaDestino'));
    agregar(texto('Banco', 'banco'));
    agregar(texto('Concepto', 'concepto'));
    agregar(texto('Comprobante', 'numero'));
    agregar(texto('Referencia', 'referencia'));
  } else if (interp.tipo === 'cuenta') {
    agregar(texto('Empresa', 'establecimiento') ?? _vacia('Empresa', 'No la encontré', 'establecimiento'));
    agregar(interp.vencimiento ? _fila('Pague hasta', fechaLegible(interp.vencimiento.valor), { campo: 'vencimiento' }) : _vacia('Pague hasta', 'No lo encontré', 'vencimiento'));
    agregar(_fecha(interp));
    agregar(texto('Referencia de pago', 'referencia'));
    // LEC.6a: el NIT de una cuenta suele ser el de quien hizo el programa de
    // facturación, no el de la empresa: no ayuda a pagar y confunde.
  } else {
    agregar(texto('Lugar', 'establecimiento') ?? _vacia('Lugar', 'No lo encontré', 'establecimiento'));
    agregar(_fecha(interp) ?? _vacia('Fecha', 'No la encontré', 'fecha'));
    agregar(nit);
    agregar(texto('Factura', 'numero'));
    agregar(monto('Subtotal', 'subtotal'));
    for (const imp of interp.impuestos ?? []) agregar(_fila(imp.nombre, f(imp.valor)));
    agregar(monto('Propina', 'propina'));
    // LEC.7: lo que la persona entregó en efectivo y lo que le devolvieron.
    agregar(monto('Entregaste', 'entregado'));
    agregar(monto('Cambio', 'cambio'));
    if (interp.medioPago) agregar(_fila('Medio de pago', MEDIOS_PAGO[interp.medioPago.valor] ?? interp.medioPago.valor));
  }
  if (_MONEDAS[interp.moneda]) agregar(_fila('Moneda', _MONEDAS[interp.moneda], { revisar: true }));
  return filas;
}

/** Cómo se escribe cada dato que la colilla deja cambiar. */
const _CAMPOS_MONTO = new Set(['total', 'subtotal', 'propina', 'entregado', 'cambio']);
const _CAMPOS_FECHA = new Set(['fecha', 'vencimiento']);

/** El valor con que empieza la casilla al cambiar un dato: tal como se escribe. */
export function valorParaEditar(interp, campo) {
  if (campo === 'nit') return interp?.nit ? nitLegible(interp.nit) : '';
  const v = interp?.[campo]?.valor;
  if (v == null) return '';
  return _CAMPOS_MONTO.has(campo) ? miles(v) : String(v);
}

/** La casilla abierta para cambiar un dato de la colilla. */
function _htmlEditar(rotulo, campo, interp) {
  const tipo = _CAMPOS_FECHA.has(campo) ? 'date' : 'text';
  const teclado = _CAMPOS_MONTO.has(campo) ? ' inputmode="decimal"' : campo === 'nit' ? ' inputmode="numeric"' : '';
  return `
          <form class="escaner__editar-form" data-escaner-editar="${esc(campo)}">
            <label class="escaner__editar-rotulo" for="fk-escaner-editar">${esc(rotulo)}</label>
            <input class="form-input escaner__editar-input" id="fk-escaner-editar" name="valor" type="${tipo}"${teclado} value="${esc(valorParaEditar(interp, campo))}" enterkeyhint="done" autocomplete="off">
            <div class="escaner__editar-botones">
              <button class="btn btn-ghost btn-sm" type="button" data-action="escanear-editar-cancelar">Cancelar</button>
              <button class="btn btn-primary btn-sm" type="submit">Listo</button>
            </div>
          </form>`;
}

/** El lápiz que abre un dato para cambiarlo: cubre toda la fila (ver `.escaner__editar`). */
const _botonEditar = (rotulo, campo) =>
  `<button class="escaner__editar" type="button" data-action="escanear-editar" data-campo="${esc(campo)}" aria-label="Cambiar ${esc(rotulo.toLowerCase())}">${icon('edit')}</button>`;

/** Cómo se dice cada tipo de documento guardado. */
export const TIPOS_DOCUMENTO = Object.freeze({
  recibo: 'Recibo o factura',
  cuenta: 'Cuenta por pagar',
  comprobante: 'Comprobante de pago',
  contrato: 'Contrato o pagaré',
  desconocido: 'Documento',
});

/** Qué decir cuando un documento no se pudo guardar (`ErrorAdjunto`). */
export const MENSAJES_GUARDAR = Object.freeze({
  'pdf-grande': 'Este PDF pesa más de 5 MB y Finko no lo puede guardar. Guarda una captura de la página que necesitas.',
  lleno: 'Tu teléfono no tiene espacio para guardarlo. Libera espacio o borra documentos que ya no uses.',
  'sin-almacen': 'Este navegador no deja guardar archivos (pasa en la navegación privada). Abre Finko en una ventana normal.',
  formato: 'No pude guardar ese archivo. Prueba con una foto (JPG o PNG) o con un PDF.',
  falla: 'No se pudo guardar. Inténtalo otra vez.',
});

const _segura = c => (c && c.confianza !== 'baja' ? String(c.valor ?? '').trim() : '');

/**
 * Lo que se guarda de un documento además del archivo: su tipo, cómo se
 * lista, su fecha y su total. Solo lo que se leyó sin dudas: lo dudoso queda
 * vacío, no se completa.
 *
 * @param {{ interpretacion?: import('./logic.js').Interpretacion|null, lectura?: { texto?: string }|null }} d
 * @returns {{ tipo: string, titulo: string, fecha: string|null, total: number|null, texto: string }}
 */
export function datosParaGuardar({ interpretacion = null, lectura = null } = {}) {
  const interp = interpretacion ?? null;
  const tipo = Object.hasOwn(TIPOS_DOCUMENTO, interp?.tipo) ? interp.tipo : 'desconocido';
  const contrato = tipo === 'contrato';
  const destino = _segura(interp?.destinatario);
  const titulo = contrato ? '' : (tipo === 'comprobante'
    ? (destino ? `Pago a ${destino}` : _segura(interp?.banco))
    : _segura(interp?.establecimiento));
  const fecha = contrato ? '' : _segura(interp?.fecha);
  const total = !contrato && (!interp?.moneda || interp.moneda === 'COP') && interp?.total?.confianza !== 'baja'
    ? Number(interp?.total?.valor) || null : null;
  return {
    tipo,
    titulo: titulo.slice(0, 60).trim(),
    fecha: /^\d{4}-\d{2}-\d{2}$/.test(fecha) ? fecha : null,
    total,
    texto: String(lectura?.texto ?? '').trim(),
  };
}

/**
 * Cómo se nombra un documento guardado en la lista: su título o su tipo.
 * @param {{ titulo?: string, tipo?: string }} ficha
 * @returns {string}
 */
export function nombreDelDocumento(ficha) {
  return String(ficha?.titulo ?? '').trim() || TIPOS_DOCUMENTO[ficha?.tipo] || TIPOS_DOCUMENTO.desconocido;
}

/**
 * La línea de abajo en la lista: la fecha del documento (o cuándo se guardó)
 * y su total, si lo tiene.
 * @param {{ fecha?: string|null, creado?: string, total?: number|null }} ficha
 * @returns {string}
 */
export function detalleDelDocumento(ficha) {
  const guardado = fechaLocalISO(String(ficha?.creado ?? ''));
  const fecha = ficha?.fecha ? fechaLegible(ficha.fecha) : (guardado ? `Guardado el ${fechaLegible(guardado)}` : '');
  return [fecha, ficha?.total ? f(ficha.total) : ''].filter(Boolean).join(' · ');
}

// ── HTML ─────────────────────────────────────────────────────────

/**
 * Estado inicio.
 * @param {{ descargado: boolean, guardados?: number }} d `guardados`: cuántos
 *   documentos hay en el teléfono; con alguno, "Tus documentos (N)".
 * @returns {string}
 */
export function htmlInicioEscaner({ descargado, guardados = 0 }) {
  const primeraVez = descargado ? '' : `
      <p class="escaner__nota" data-escaner-primera-vez>La primera vez Finko descarga su lector (unos ${PESO_LECTOR_MB} MB). Después funciona sin internet.</p>`;
  return `
    <div class="escaner escaner--inicio escaner--con-cuadro" data-escaner-estado="inicio">
      <div class="escaner__tino">${htmlTinoSol('foto')}</div>
      <div class="escaner__cuadro">
      <p class="escaner__lead">¿Qué quieres que Finko lea?</p>
      <div class="escaner__acciones">
        <button class="btn btn-primary escaner__boton" type="button" data-action="escanear-elegir" data-fuente="camara">
          ${icon('camara')}<span>Tomar foto</span>
        </button>
        <button class="btn btn-secondary escaner__boton" type="button" data-action="escanear-elegir" data-fuente="archivo">
          ${icon('doc')}<span>Elegir imagen o PDF</span>
        </button>
      </div>
      <div class="escaner__acciones" data-escaner-guardados${guardados > 0 ? `>${htmlBotonDocumentos(guardados)}` : ' hidden>'}</div>${primeraVez}
      </div>
    </div>`;
}

/**
 * El consejo de la forma elegida, con el botón que abre la cámara o los
 * archivos (el toque de la persona, que el iPhone exige para abrirlos).
 *
 * @param {'camara'|'archivo'} fuente
 * @returns {string}
 */
export function htmlAntesDeElegir(fuente) {
  const c = CONSEJOS_ANTES[fuente] ?? CONSEJOS_ANTES.archivo;
  const f = fuente === 'camara' ? 'camara' : 'archivo';
  return `
    <div class="escaner escaner--antes escaner--con-cuadro" data-escaner-estado="antes" data-fuente="${f}">
      <div class="escaner__tino">${htmlTinoSol('foto')}</div>
      <div class="escaner__cuadro">
      <p class="escaner__lead"><strong>${esc(c.titulo)}</strong></p>
      <p class="escaner__nota" data-escaner-consejo>${esc(c.texto)}</p>
      <div class="escaner__acciones">
        <button class="btn btn-primary escaner__boton" type="button" data-action="escanear-abrir-entrada" data-fuente="${f}">
          ${icon(c.icono)}<span>${esc(c.boton)}</span>
        </button>
        <button class="btn btn-ghost escaner__boton" type="button" data-action="escanear-otra-vez">Volver</button>
      </div>
      </div>
    </div>`;
}

/**
 * "Tus documentos (N)" en el inicio (LEC.5a). Se pinta cuando la base
 * responde, para no frenar la apertura de la hoja.
 * @param {number} n
 * @returns {string}
 */
export function htmlBotonDocumentos(n) {
  return `
        <button class="btn btn-ghost escaner__boton" type="button" data-action="escanear-documentos">
          ${icon('archive')}<span>Tus documentos (${Number(n) || 0})</span>
        </button>`;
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

function _htmlHallado(interp, editando = null) {
  if (interp.tipo === 'contrato') {
    return `<p class="escaner__nota">Parece un contrato o un pagaré. Finko muestra su texto, pero no interpreta sus cláusulas.</p>`;
  }
  const total = interp.total;
  const rotulo = _ROTULO_TOTAL[interp.tipo] ?? 'Total';
  const revisa = '<span class="escaner__revisa">Revisa</span>';
  const htmlTotal = editando === 'total'
    ? `<div class="escaner__total escaner__total--editando">${_htmlEditar(rotulo, 'total', interp)}</div>`
    : total
      ? `<p class="escaner__total"><span class="escaner__total-rotulo">${esc(rotulo)}${_duda(total) ? ` ${revisa}` : ''}</span><span class="escaner__total-valor">${esc(f(total.valor))}</span>${_botonEditar(rotulo, 'total')}</p>`
      : `<p class="escaner__total escaner__total--vacio"><span class="escaner__total-rotulo">${esc(rotulo)}</span><span class="escaner__total-nada">No lo encontré</span>${_botonEditar(rotulo, 'total')}</p>`;
  const otros = total?.alternativas?.length
    ? `<p class="escaner__alternativas">Otros valores en el documento: ${total.alternativas.map(v => esc(f(v))).join(', ')}</p>`
    : '';
  const filas = filasDelDocumento(interp).map((fila) => {
    if (fila.campo && fila.campo === editando) {
      return `
        <div class="escaner__campo escaner__campo--editando">${_htmlEditar(fila.rotulo, fila.campo, interp)}
        </div>`;
    }
    const clases = `escaner__campo${fila.vacio ? ' escaner__campo--vacio' : ''}${fila.campo ? ' escaner__campo--cambia' : ''}`;
    return `
        <div class="${clases}"><dt>${esc(fila.rotulo)}</dt><dd>${esc(fila.valor)}${fila.revisar ? ` ${revisa}` : ''}${fila.campo ? _botonEditar(fila.rotulo, fila.campo) : ''}</dd></div>`;
  }).join('');
  const productos = interp.productos?.length
    ? `
      <details class="escaner__texto">
        <summary>${interp.tipo === 'cuenta' ? 'Conceptos' : 'Productos'} (${interp.productos.length})</summary>
        <ul class="escaner__productos" role="list">${interp.productos.map(p => `<li><span>${esc(p.descripcion)}</span><span>${esc(f(p.valor))}</span></li>`).join('')}</ul>
      </details>`
    : '';
  return `
      <section class="escaner__hallado escaner__colilla" aria-label="Lo que Finko encontró">
        ${htmlTotal}${otros}
        <dl class="escaner__campos">${filas}
        </dl>
        <p class="escaner__colilla-ayuda">Toca un dato para cambiarlo.</p>${productos}
      </section>`;
}

/**
 * "Registrar como gasto" (LEC.4, ADR 228 D9): pasa por `registrar-abrir`,
 * que cierra el escáner y abre el gasto nuevo con lo que el documento dice.
 * El gasto se guarda solo cuando la persona lo confirma allá.
 * LEC.7: con cambio y más de una cuenta, la casilla "El cambio quedó en otra
 * cuenta" va encima y el botón lleva `data-cambio`.
 * @param {ReturnType<typeof import('./logic.js').propuestaDeGasto>} p
 * @param {{ cuentas?: number, cambioAOtraCuenta?: boolean }} [opciones]
 * @returns {string}
 */
function _htmlRegistrarGasto(p, { cuentas = 0, cambioAOtraCuenta = false, primario = true } = {}) {
  if (!p) return '';
  // LEC.7: el cambio solo se puede pasar si hay otra cuenta adonde llevarlo.
  const cambio = p.cambio > 0 && cuentas > 1;
  const datos = [
    _datosDelRecibo(p),
    p.categoria ? `data-categoria="${esc(p.categoria)}"` : '',
    // ADR 248 D3: lo dicho llega con en qué fue y si fue necesidad o deseo,
    // y el gasto abre en su factura completa aunque el valor diga "Revisa".
    p.subcategoriaId ? `data-subcategoria-id="${esc(p.subcategoriaId)}"` : '',
    p.caracter ? `data-caracter="${esc(p.caracter)}"` : '',
    p.aLaFactura ? 'data-a-la-factura' : (p.revisarMonto ? 'data-revisar-monto' : ''),
    cambio ? `data-cambio="${esc(String(p.cambio))}"` : '',
    // ADR 258 D3: lo de la factura que la persona usa (hora, pagaste, número, NIT).
    ...Object.entries(p.compra ?? {}).map(([k, v]) => `data-compra-${k}="${esc(String(v))}"`),
  ].filter(Boolean).join(' ');
  return `${cambio ? htmlCasillaCambio(p.cambio, cambioAOtraCuenta) : ''}
        <button class="btn ${primario ? 'btn-primary' : 'btn-secondary'} escaner__boton" type="button" data-action="registrar-abrir" data-target-action="nuevo-gasto" data-escaner-registra ${datos}>
          ${icon('plus')}<span>Registrar como gasto</span>
        </button>${primario ? `
        <p class="escaner__nota">Revisas los datos y nada se guarda hasta que confirmes.</p>` : ''}`;
}

/** Los datos del recibo que viajan al formulario de destino; la cuenta, solo si un mensaje del banco la dijo. */
function _datosDelRecibo(p) {
  return [
    `data-monto="${esc(String(p.monto))}"`,
    p.fecha ? `data-fecha="${esc(p.fecha)}"` : '',
    p.nota ? `data-nota="${esc(p.nota)}"` : '',
    p.cuentaId ? `data-cuenta-id="${esc(p.cuentaId)}"` : '',
    p.conCual ? 'data-con-cual' : '',
    p.cuotas > 1 ? `data-cuotas="${esc(String(p.cuotas))}"` : '',
  ].filter(Boolean).join(' ');
}

/**
 * Estado "¿A qué deuda abonas?" (LEC.4b, ADR 228 D9): las deudas con saldo.
 * Cada una pasa por `registrar-abrir` a `abrir-abono` con lo que el recibo
 * dice; el abono se guarda solo cuando la persona lo confirma allá.
 * @param {{ propuesta: NonNullable<ReturnType<typeof import('./logic.js').propuestaDeGasto>>, deudas: { id: string, label: string, monto: number }[] }} d
 * @returns {string}
 */
export function htmlElegirDeuda({ propuesta, deudas }) {
  const filas = deudas.map(d => `
        <li>
          <button class="registrar__destino-item registrar__destino-item--opcion" type="button" data-action="registrar-abrir" data-target-action="abrir-abono"
                  data-id="${esc(d.id)}" data-escaner-registra ${_datosDelRecibo(propuesta)}>
            <span class="registrar__destino-textos">
              <span class="registrar__destino-nombre">${esc(d.label)}</span>
              <span class="registrar__destino-desc">Debes ${esc(f(d.monto))}</span>
            </span>
            ${icon('chevron-right', 'icon registrar__fila-flecha')}
          </button>
        </li>`).join('');
  return `
    <div class="escaner escaner--elegir" data-escaner-estado="elegir-deuda">
      <p class="escaner__lead"><strong>¿A qué deuda abonas ${esc(f(propuesta.monto))}?</strong></p>
      <ul class="registrar__destino-lista escaner__destinos" role="list">${filas}
      </ul>
      <div class="escaner__acciones">
        <button class="btn btn-secondary escaner__boton" type="button" data-action="escanear-volver">Volver</button>
      </div>
    </div>`;
}

/**
 * La fecha del pago de un gasto fijo desde un recibo (LEC.4c): la del
 * recibo si es de este mes y no es futura; si no, hoy, como "Marcar pagado".
 * @param {{ fecha?: string }|null} propuesta
 * @param {string} hoyISO 'YYYY-MM-DD'
 * @returns {string}
 */
export function fechaDelPagoFijo(propuesta, hoyISO) {
  const fecha = String(propuesta?.fecha ?? '');
  return /^\d{4}-\d{2}-\d{2}$/.test(fecha) && fecha.slice(0, 7) === hoyISO.slice(0, 7) && fecha <= hoyISO ? fecha : hoyISO;
}

/**
 * Estado "¿Qué gasto fijo pagaste?" (LEC.4c, ADR 228 D9): los fijos con
 * algo por pagar este mes. Tocar uno lleva a revisar el valor del pago.
 * @param {{ propuesta: NonNullable<ReturnType<typeof import('./logic.js').propuestaDeGasto>>, fijos: { id: string, label: string, monto: number }[] }} d
 * @returns {string}
 */
export function htmlElegirFijo({ propuesta, fijos }) {
  const filas = fijos.map(x => `
        <li>
          <button class="registrar__destino-item registrar__destino-item--opcion" type="button" data-action="escanear-revisar-fijo" data-id="${esc(x.id)}">
            <span class="registrar__destino-textos">
              <span class="registrar__destino-nombre">${esc(x.label)}</span>
              <span class="registrar__destino-desc">Valor de siempre: ${esc(f(x.monto))}</span>
            </span>
            ${icon('chevron-right', 'icon registrar__fila-flecha')}
          </button>
        </li>`).join('');
  return `
    <div class="escaner escaner--elegir" data-escaner-estado="elegir-fijo">
      <p class="escaner__lead"><strong>¿Qué gasto fijo pagaste con ${esc(f(propuesta.monto))}?</strong></p>
      <ul class="registrar__destino-lista escaner__destinos" role="list">${filas}
      </ul>
      <div class="escaner__acciones">
        <button class="btn btn-secondary escaner__boton" type="button" data-action="escanear-volver">Volver</button>
      </div>
    </div>`;
}

/**
 * ADR 257: las cuentas cuyo valor cambia cada mes (la luz, el agua, el
 * internet, el celular). Al pagarlas desde su factura, el gasto fijo queda
 * con el valor nuevo. El arriendo o Netflix no: un pago distinto ahí suele
 * ser un abono o un descuento, no el precio nuevo.
 */
const _CAMBIAN_CADA_MES = new Set(['Servicios públicos', 'Internet y TV', 'Celular']);

/**
 * ¿El fijo es una cuenta que cambia cada mes? Por su categoría o, si no
 * tiene una de esas, porque lo leído es una cuenta de servicios.
 * @param {{ categoria?: string|null }|null} comp
 * @param {{ tipo?: string }|null} [interp]
 * @returns {boolean}
 */
export function cambiaCadaMes(comp, interp = null) {
  return _CAMBIAN_CADA_MES.has(comp?.categoria ?? '') || interp?.tipo === 'cuenta';
}

/**
 * Lo que pasa con el valor del fijo al pagar `valor` (ADR 257).
 * @param {{ monto: number, cambia?: boolean }} fijo
 * @param {number} valor
 * @returns {string}
 */
export function textoDelValorFijo(fijo, valor) {
  const antes = Number(fijo?.monto) || 0;
  if (!fijo?.cambia || !(valor > 0) || valor === antes) return `Tu gasto fijo sigue en ${f(antes)}.`;
  return `Antes ${f(antes)}, ahora ${f(valor)}: tu gasto fijo queda en ${f(valor)}.`;
}

/**
 * Estado "Pago de X" (LEC.4c, ADR 228 D9): el valor del recibo en un campo
 * que se corrige, la fecha del pago y "Pagar", que pasa por
 * `registrar-abrir` a "Marcar pagado" del fijo con ese valor. Con varias
 * cuentas, allá se elige de cuál sale.
 *
 * ADR 257: una cuenta que cambia cada mes (`cambiaCadaMes`) deja su valor
 * nuevo en el fijo al pagar: la pista dice "Antes $X, ahora $Y" y el botón
 * lleva `data-actualizar-valor`. Los demás fijos siguen con su valor.
 * @param {{
 *   propuesta: NonNullable<ReturnType<typeof import('./logic.js').propuestaDeGasto>>,
 *   fijo: { id: string, label: string, monto: number, cambia?: boolean },
 *   mes: string,
 *   fecha: string,
 * }} d `mes` 'YYYY-MM' del pago; `fecha`, la de `fechaDelPagoFijo`.
 * @returns {string}
 */
export function htmlRevisarFijo({ propuesta, fijo, mes, fecha }) {
  const valor = Number(propuesta.monto) || 0;
  const pista = propuesta.revisarMonto ? 'Revisa este valor: el recibo no lo dice claro.' : 'Es el valor del recibo.';
  const actualiza = Boolean(fijo.cambia);
  return `
    <div class="escaner escaner--revisar" data-escaner-estado="revisar-fijo">
      <p class="escaner__lead"><strong>Pago de ${esc(fijo.label)}</strong></p>
      <div class="monto-hero escaner__monto">
        <label class="monto-hero__label" for="escaner-fijo-monto">¿Cuánto pagaste?</label>
        <div class="monto-hero__box">
          <span class="monto-hero__prefijo" aria-hidden="true">$</span>
          <input id="escaner-fijo-monto" class="input input--big-amount" type="text" inputmode="numeric" autocomplete="off"
                 data-miles data-escaner-monto-fijo value="${esc(miles(valor))}" aria-describedby="escaner-fijo-pista" />
        </div>
        <span class="monto-hero__hint" id="escaner-fijo-pista">${esc(pista)} <span data-escaner-valor-fijo>${esc(textoDelValorFijo(fijo, valor))}</span></span>
      </div>
      <dl class="escaner__campos escaner__campos--pago">
        <div class="escaner__campo"><dt>Fecha del pago</dt><dd>${esc(fechaLegible(fecha))}</dd></div>
      </dl>
      <div class="escaner__acciones">
        <button class="btn btn-primary escaner__boton" type="button" data-action="registrar-abrir" data-target-action="agenda-marcar-pagado-fijo"
                data-id="${esc(fijo.id)}" data-mes="${esc(mes)}" data-fecha="${esc(fecha)}" data-monto="${valor}"${actualiza ? ' data-actualizar-valor' : ''} data-escaner-pagar data-escaner-registra>
          ${icon('check-circle')}<span data-escaner-pagar-texto>Pagar ${esc(f(valor))}</span>
        </button>
        <p class="escaner__nota">Nada se registra hasta que toques Pagar.</p>
        <button class="btn btn-secondary escaner__boton" type="button" data-action="escanear-elegir-fijo">Volver</button>
      </div>
    </div>`;
}

/**
 * Si lo leído es una cuenta que se paga cada mes (ADR 245 D3): una cuenta
 * de servicios ("pague hasta", "referencia de pago") o una empresa del
 * catálogo con categoría de gasto fijo (EPM, Claro, Netflix).
 * @param {import('./logic.js').Interpretacion|null} interp
 * @param {{ marca?: string|null }|null} nuevoFijo
 * @returns {boolean}
 */
export function pareceFijo(interp, nuevoFijo) {
  return interp?.tipo === 'cuenta' || Boolean(nuevoFijo?.marca);
}

/**
 * Los botones de un recibo leído, en el orden de la sección (ADR 245 D3).
 * Cada sección pone primero lo suyo:
 * - Fijos (o una cuenta que se paga cada mes, desde cualquier sección que no
 *   sea Deudas): el pago del fijo de esa empresa o "Crear el gasto fijo";
 *   "Registrar como gasto" queda de segundo.
 * - Deudas: "Es un abono a una deuda", si hay a cuál.
 * - Lo demás (Gastos): "Registrar como gasto".
 * El primero es el único `btn-primary`.
 */
function _accionesDelRecibo({ propuesta, contexto = '', interpretacion, nuevoFijo, fijoDeLaCuenta, fijos = 0, deudas = 0, cuentas = 0, cambioAOtraCuenta = false }) {
  if (!propuesta) return '';
  const enDeudas = String(contexto).startsWith('deuda');
  const boton = (primero, html) => html.replace('class="btn btn-secondary', `class="btn ${primero ? 'btn-primary' : 'btn-secondary'}`);
  const pagoFijo = fijoDeLaCuenta ? `
        <button class="btn btn-secondary escaner__boton" type="button" data-action="escanear-revisar-fijo" data-id="${esc(fijoDeLaCuenta.id)}">
          ${icon('recurring')}<span>Es el pago de ${esc(fijoDeLaCuenta.label)}${fijoDeLaCuenta.empresa && !_mismoNombre(fijoDeLaCuenta.empresa, fijoDeLaCuenta.label) ? ` (${esc(fijoDeLaCuenta.empresa)})` : ''}</span>
        </button>` : fijos > 0 ? `
        <button class="btn btn-secondary escaner__boton" type="button" data-action="escanear-elegir-fijo">
          ${icon('recurring')}<span>Es el pago de un gasto fijo</span>
        </button>` : '';
  const crearFijo = nuevoFijo && !fijoDeLaCuenta ? `
        <button class="btn btn-secondary escaner__boton" type="button" data-action="registrar-abrir" data-target-action="comp-nuevo-fijo-con-datos" ${_datos(nuevoFijo)}>
          ${icon('recurring')}<span>${nuevoFijo.marca ? `Crear el gasto fijo de ${esc(nuevoFijo.nombre)}` : 'Crear un gasto fijo con esto'}</span>
        </button>` : '';
  const abono = deudas > 0 ? `
        <button class="btn btn-secondary escaner__boton" type="button" data-action="escanear-elegir-deuda">
          ${icon('deudas')}<span>Es un abono a una deuda</span>
        </button>` : '';
  const fijoPrimero = !enDeudas && (contexto === 'fijo' || pareceFijo(interpretacion, nuevoFijo)) && Boolean(pagoFijo || crearFijo);
  if (fijoPrimero) {
    // El pago del fijo de la empresa manda; si no, crear el fijo va antes que elegir uno.
    const [primero, segundo] = fijoDeLaCuenta ? [pagoFijo, ''] : crearFijo ? [crearFijo, pagoFijo] : [pagoFijo, ''];
    return `${boton(true, primero)}
        <p class="escaner__nota">Revisas los datos y nada se guarda hasta que confirmes.</p>${segundo}${_htmlRegistrarGasto(propuesta, { cuentas, cambioAOtraCuenta, primario: false })}${abono}`;
  }
  if (enDeudas && abono) {
    return `${boton(true, abono)}
        <p class="escaner__nota">Revisas los datos y nada se guarda hasta que confirmes.</p>${_htmlRegistrarGasto(propuesta, { cuentas, cambioAOtraCuenta, primario: false })}${pagoFijo}${crearFijo}`;
  }
  return `${_htmlRegistrarGasto(propuesta, { cuentas, cambioAOtraCuenta })}${pagoFijo}${abono}${crearFijo}`;
}

/**
 * Estado resultado: lo que Finko encontró y el texto leído, plegado. Sin
 * interpretación (o si no encontró nada), el texto queda abierto. El orden
 * de los botones depende de dónde se abrió y de lo leído (ADR 245 D3, ver
 * `_accionesDelRecibo`).
 * @param {{
 *   lectura: import('./motor.js').Lectura,
 *   interpretacion?: import('./logic.js').Interpretacion|null,
 *   propuesta?: ReturnType<typeof import('./logic.js').propuestaDeGasto>,
 *   deudas?: number,
 *   fijos?: number,
 *   guardarAlRegistrar?: boolean,
 *   nuevoFijo?: ReturnType<typeof import('./apartado.js').fijoDelDocumento>,
 *   fijoDeLaCuenta?: { id: string, label: string, empresa?: string }|null,
 * }} d `deudas`: cuántas tienen saldo; con alguna, "Es un abono a una
 *   deuda". `fijos`: cuántos tienen algo por pagar este mes; con alguno,
 *   "Es el pago de un gasto fijo". `guardarAlRegistrar` (LEC.5b, ADR 232
 *   D6): la casilla "Guardar también el documento", marcada por defecto.
 *   `nuevoFijo` (DIC.3): "Crear un gasto fijo con esto". `fijoDeLaCuenta`:
 *   el fijo de la empresa que cobra (la cuenta de Claro y su fijo); su pago
 *   va directo y no se ofrece crear otro. `contexto`: la sección que abrió
 *   la hoja ('', 'fijo', 'deuda-entidad', ...).
 * @returns {string}
 */
export function htmlResultado({ lectura, interpretacion = null, propuesta = null, deudas = 0, fijos = 0, cuentas = 0, guardarAlRegistrar = true, cambioAOtraCuenta = false, editando = null, nuevoFijo = null, fijoDeLaCuenta = null, contexto = '' }) {
  const avisos = avisosDeLectura(lectura);
  const htmlAvisos = avisos.length
    ? `<ul class="escaner__avisos" role="list">${avisos.map(a => `<li>${esc(a)}</li>`).join('')}</ul>`
    : '';
  const origen = lectura.fuente === 'pdf-texto' ? 'Texto del PDF'
    : lectura.lector === 'ia' ? 'Texto leído con IA' : 'Texto leído';
  const texto = String(lectura.texto ?? '').trim();
  const hallado = interpretacion && (interpretacion.total || interpretacion.tipo !== 'desconocido');
  return `
    <div class="escaner escaner--resultado" data-escaner-estado="resultado" data-tipo="${esc(interpretacion?.tipo ?? '')}">
      <img class="escaner__vista escaner__vista--mini" src="${esc(lectura.vista)}" alt="Vista previa del documento">
      ${htmlAvisos}${hallado ? _htmlHallado(interpretacion, editando) : ''}
      <details class="escaner__texto" ${hallado || avisos.length ? '' : 'open'}>
        <summary>${esc(origen)}</summary>
        <pre class="escaner__pre" tabindex="0">${esc(texto || 'Sin texto')}</pre>${texto ? `
        ${BOTON_COPIAR_TEXTO}` : ''}
      </details>
      <div class="escaner__acciones">${propuesta ? htmlCasillaGuardar(guardarAlRegistrar) : ''}${_accionesDelRecibo({ propuesta, contexto, interpretacion, nuevoFijo, fijoDeLaCuenta, fijos, deudas, cuentas, cambioAOtraCuenta })}
        <button class="btn ${propuesta ? 'btn-secondary' : 'btn-primary'} escaner__boton" type="button" data-action="escanear-guardar">
          ${icon('archive')}<span data-escaner-guardar-texto>${propuesta ? 'Solo guardar el documento' : 'Guardar el documento'}</span>
        </button>
        <button class="btn btn-secondary escaner__boton" type="button" data-action="escanear-otra-vez">
          ${icon('camara')}<span>Escanear otra vez</span>
        </button>
      </div>
    </div>`;
}

/**
 * La casilla de LEC.5b (ADR 232 D6): al registrar desde el recibo (gasto,
 * abono o pago de un fijo), el documento se guarda en el teléfono y queda
 * unido al movimiento. Viene marcada; la persona la desmarca si no lo quiere.
 * @param {boolean} marcada
 * @returns {string}
 */
export function htmlCasillaGuardar(marcada) {
  return `
        <div class="form-group form-group--checkbox escaner__casilla">
          <label class="checkbox-row">
            <input type="checkbox" data-escaner-guardar-al-registrar${marcada ? ' checked' : ''} />
            <span>Guardar también el documento en tu teléfono</span>
          </label>
        </div>`;
}

/**
 * La casilla de LEC.7: el recibo trae cambio y la persona dice si quedó en
 * otra cuenta (una alcancía, el efectivo de la casa). Viene desmarcada: lo
 * común es que el cambio vuelva a la misma billetera. Marcada, al guardar el
 * gasto Finko abre "Transferir entre cuentas" con el cambio y la cuenta del
 * gasto como origen; la persona elige adónde y confirma.
 * @param {number} cambio
 * @param {boolean} marcada
 * @returns {string}
 */
export function htmlCasillaCambio(cambio, marcada) {
  return `
        <div class="form-group form-group--checkbox escaner__casilla">
          <label class="checkbox-row">
            <input type="checkbox" data-escaner-cambio-otra-cuenta${marcada ? ' checked' : ''} />
            <span>El cambio (${esc(f(cambio))}) quedó en otra cuenta</span>
          </label>
        </div>`;
}

/**
 * Por qué no se pudo guardar, bajo el botón "Guardar el documento".
 * @param {string} codigo - de `ErrorAdjunto` o `ErrorLector`.
 * @returns {string}
 */
export function htmlAvisoGuardar(codigo) {
  return `<p class="escaner__nota escaner__nota--error" role="alert" data-escaner-guardar-aviso>${esc(MENSAJES_GUARDAR[codigo] ?? MENSAJES_GUARDAR.falla)}</p>`;
}

/**
 * Estado guardado (LEC.5a): el documento quedó en el teléfono.
 * @param {{ ficha: import('../../infra/adjuntos.js').FichaAdjunto }} d
 * @returns {string}
 */
export function htmlGuardado({ ficha }) {
  return `
    <div class="escaner escaner--guardado" data-escaner-estado="guardado">
      <div class="escaner__tino">${htmlTinoSol('reserva', { tamano: 80 })}</div>
      <p class="escaner__lead"><strong>Guardado en tu teléfono</strong></p>
      <p class="escaner__nota">${esc(nombreDelDocumento(ficha))} queda en Tus documentos. Solo está en este teléfono: no se envía a ninguna parte.</p>
      <div class="escaner__acciones">
        <button class="btn btn-primary escaner__boton" type="button" data-action="escanear-documentos">
          ${icon('archive')}<span>Ver tus documentos</span>
        </button>
        <button class="btn btn-secondary escaner__boton" type="button" data-action="escanear-otra-vez">
          ${icon('camara')}<span>Escanear otro</span>
        </button>
      </div>
    </div>`;
}

/**
 * Estado "Tus documentos" (LEC.5a): los guardados, del más nuevo al más viejo.
 * @param {{ fichas: import('../../infra/adjuntos.js').FichaAdjunto[] }} d
 * @returns {string}
 */
export function htmlDocumentos({ fichas }) {
  const lista = fichas?.length
    ? `
      <ul class="registrar__destino-lista escaner__destinos" role="list">${fichas.map(x => `
        <li>
          <button class="registrar__destino-item registrar__destino-item--opcion" type="button" data-action="escanear-ver-documento" data-id="${esc(x.id)}">
            <span class="registrar__destino-textos">
              <span class="registrar__destino-nombre">${esc(nombreDelDocumento(x))}</span>
              <span class="registrar__destino-desc">${esc(detalleDelDocumento(x))}</span>
            </span>
            ${icon('chevron-right', 'icon registrar__fila-flecha')}
          </button>
        </li>`).join('')}
      </ul>`
    : `
      <div class="escaner__tino">${htmlTinoSol('factura', { tamano: 72 })}</div>
      <p class="escaner__nota">Aún no tienes documentos guardados. Escanea un recibo y toca "Guardar el documento".</p>`;
  return `
    <div class="escaner escaner--documentos" data-escaner-estado="documentos">
      <p class="escaner__lead"><strong>Tus documentos</strong></p>
      <p class="escaner__nota">Guardados solo en este teléfono.</p>${lista}
      <div class="escaner__acciones">
        <button class="btn btn-secondary escaner__boton" type="button" data-action="escanear-otra-vez">Volver</button>
      </div>
    </div>`;
}

/**
 * Estado "documento ausente" (LEC.5b): un gasto dice que tiene documento y
 * este teléfono no lo tiene (se borró, o el gasto se registró en otro
 * teléfono: el archivo no viaja con la nube).
 * @returns {string}
 */
export function htmlDocumentoAusente() {
  return `
    <div class="escaner escaner--ausente" data-escaner-estado="documento-ausente">
      <div class="escaner__tino">${htmlTinoSol('pensando', { tamano: 80 })}</div>
      <p class="escaner__lead"><strong>Este documento no está en este teléfono</strong></p>
      <p class="escaner__nota">Pudo borrarse, o el movimiento se registró en otro teléfono: los documentos se guardan solo donde se escanean.</p>
      <div class="escaner__acciones">
        <button class="btn btn-secondary escaner__boton" type="button" data-action="escanear-documentos">
          ${icon('archive')}<span>Ver tus documentos</span>
        </button>
      </div>
    </div>`;
}

/**
 * Estado de un documento guardado (LEC.5a): cómo se ve, sus datos, el texto
 * leído plegado, descargarlo y borrarlo. `imagen` es un data: (la CSP no
 * deja mostrar un blob:); `descarga`, un blob: para el enlace de descarga.
 * `registrado` (LEC.5b): cómo se dice el gasto al que está unido.
 * @param {{ ficha: import('../../infra/adjuntos.js').FichaAdjunto, imagen: string|null, descarga: string, registrado?: string }} d
 * @returns {string}
 */
export function htmlDocumento({ ficha, imagen, descarga, registrado = '' }) {
  const pdf = ficha.mime === 'application/pdf';
  const guardado = fechaLocalISO(String(ficha.creado ?? ''));
  const filas = [
    ['Tipo', TIPOS_DOCUMENTO[ficha.tipo] ?? TIPOS_DOCUMENTO.desconocido],
    ficha.fecha ? ['Fecha', fechaLegible(ficha.fecha)] : null,
    ficha.total ? ['Total', f(ficha.total)] : null,
    registrado ? ['Registrado', registrado] : null,
    guardado ? ['Guardado', fechaLegible(guardado)] : null,
    ['Archivo', `${pdf ? 'PDF' : 'Foto'}, ${pesoLegible(ficha.bytes)}`],
  ].filter(Boolean).map(([dt, dd]) => `
        <div class="escaner__campo"><dt>${esc(dt)}</dt><dd>${esc(dd)}</dd></div>`).join('');
  const texto = String(ficha.texto ?? '').trim();
  return `
    <div class="escaner escaner--documento" data-escaner-estado="documento" data-id="${esc(ficha.id)}">
      <p class="escaner__lead"><strong>${esc(nombreDelDocumento(ficha))}</strong></p>${imagen ? `
      <img class="escaner__vista" src="${esc(imagen)}" alt="${pdf ? 'Primera página del documento' : 'El documento guardado'}">` : ''}
      <dl class="escaner__campos escaner__campos--ficha">${filas}
      </dl>${texto ? `
      <details class="escaner__texto">
        <summary>Texto leído</summary>
        <pre class="escaner__pre" tabindex="0">${esc(texto)}</pre>
        ${BOTON_COPIAR_TEXTO}
      </details>` : ''}
      <div class="escaner__acciones">
        <a class="btn btn-primary escaner__boton" href="${esc(descarga)}" download="${esc(ficha.nombre)}">
          ${icon('download')}<span>Descargar</span>
        </a>
        <button class="btn btn-danger escaner__boton" type="button" data-action="escanear-borrar-documento" data-id="${esc(ficha.id)}">
          ${icon('trash')}<span>Borrar el documento</span>
        </button>
        <button class="btn btn-secondary escaner__boton" type="button" data-action="escanear-documentos">Volver</button>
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
    <div class="escaner escaner--error escaner--con-cuadro" data-escaner-estado="error" data-codigo="${esc(codigo)}">
      <div class="escaner__tino">${htmlTinoSol('enredado')}</div>
      <div class="escaner__cuadro">
      <p class="escaner__lead"><strong>${esc(m.titulo)}</strong></p>
      <p class="escaner__nota">${esc(m.texto)}</p>
      <div class="escaner__acciones">
        <button class="btn btn-primary escaner__boton" type="button" data-action="escanear-otra-vez">Intentar otra vez</button>
      </div>
      </div>
    </div>`;
}

// ── MENSAJES DEL BANCO (ADR 231) ─────────────────────────────────

/**
 * Estado "pegar": el recuadro para el mensaje del banco (ADR 231 D3). En el
 * iPhone y el computador es la forma de traerlo; "Pegar lo que copiaste"
 * solo aparece si el navegador deja leer el portapapeles.
 * @param {{ texto?: string, aviso?: string, portapapeles?: boolean }} d
 * @returns {string}
 */
export function htmlPegarMensaje({ texto = '', aviso = '', portapapeles = false } = {}) {
  return `
    <div class="escaner escaner--pegar" data-escaner-estado="pegar">
      <p class="escaner__lead">Pega el SMS o el correo de tu banco, Claro, EPM u otra empresa.</p>
      <form class="escaner__mensaje" data-escaner-form-mensaje novalidate>
        <label class="sr-only" for="escaner-mensaje">Mensaje que te llegó</label>
        <textarea id="escaner-mensaje" name="mensaje" class="input escaner__recuadro" rows="5" maxlength="2000"
                  placeholder="Ej. Compraste $45.900 en Éxito con tu tarjeta *1234">${esc(texto)}</textarea>
        ${aviso ? `<p class="escaner__nota" data-escaner-aviso-pegar role="status">${esc(aviso)}</p>` : ''}
        <div class="escaner__acciones">
          <button class="btn btn-primary escaner__boton" type="submit">Leer el mensaje</button>${portapapeles ? `
          <button class="btn btn-secondary escaner__boton" type="button" data-action="escanear-pegar-copiado">
            ${icon('nota')}<span>Pegar lo que copiaste</span>
          </button>` : ''}
        </div>
      </form>
    </div>`;
}

/**
 * "Anotar como ingreso": abre el ingreso nuevo con lo que dice el mensaje.
 * Se guarda solo cuando la persona lo confirma allá.
 * @param {ReturnType<typeof import('./mensajes.js').propuestaDeIngreso>} p
 * @returns {string}
 */
function _htmlAnotarIngreso(p) {
  if (!p) return '';
  return `
        <button class="btn btn-primary escaner__boton" type="button" data-action="registrar-abrir" data-target-action="nuevo-ingreso-puntual" ${_datosDelRecibo(p)}>
          ${icon('entra')}<span>Anotar como ingreso</span>
        </button>
        <p class="escaner__nota">Revisas los datos y nada se guarda hasta que confirmes.</p>`;
}

/** El retiro que dice el mensaje: abre "Retirar efectivo" con lo que se sabe (ADR 171 D3). No es un gasto. */
function _htmlAnotarRetiro(p) {
  if (!p) return '';
  return `
        <button class="btn btn-primary escaner__boton" type="button" data-action="registrar-abrir" data-target-action="abrir-retiro" ${_datosDelRecibo({ ...p, nota: '' })}${p.cuentaId ? ` data-origen-id="${esc(p.cuentaId)}"` : ''}>
          ${icon('saldo')}<span>Anotar como retiro</span>
        </button>
        <p class="escaner__nota">Revisas los datos y nada se guarda hasta que confirmes.</p>`;
}

/**
 * Estado resultado de un mensaje del banco (ADR 231 D2). Lo que se encontró
 * se pinta como en un recibo; si el dinero entró, el destino es el ingreso;
 * si salió, los del recibo (gasto, pago de un fijo, abono a una deuda).
 * `repetido` avisa de un gasto igual ya anotado (D5) y deja seguir.
 *
 * @param {{
 *   texto: string,
 *   interpretacion: ReturnType<typeof import('./mensajes.js').interpretarMensaje>,
 *   propuesta?: ReturnType<typeof import('./logic.js').propuestaDeGasto>,
 *   ingreso?: ReturnType<typeof import('./mensajes.js').propuestaDeIngreso>,
 *   repetido?: { monto: number, fecha: string }|null,
 *   deudas?: number, fijos?: number,
 * }} d
 * @returns {string}
 */
export function htmlResultadoMensaje({ texto, interpretacion, propuesta = null, ingreso = null, repetido = null, deudas = 0, fijos = 0, editando = null }) {
  const interp = interpretacion;
  const rechazado = interp?.aviso === 'rechazado';
  const hallado = !rechazado && interp?.total;
  let cabeza;
  if (rechazado) {
    cabeza = `
      <div class="escaner__tino">${htmlTinoSol('pensando', { tamano: 80 })}</div>
      <p class="escaner__lead"><strong>Este mensaje dice que el pago no se hizo</strong></p>
      <p class="escaner__nota">No hay nada que anotar.</p>`;
  } else if (!hallado) {
    cabeza = `
      <div class="escaner__tino">${htmlTinoSol('pensando', { tamano: 80 })}</div>
      <p class="escaner__lead"><strong>No encontré un pago en este mensaje</strong></p>
      <p class="escaner__nota">Revisa que sea el mensaje que trae el valor, o anótalo a mano.</p>`;
  } else {
    const otraMoneda = interp.moneda && interp.moneda !== 'COP';
    cabeza = `${interp.sentido === 'entra' ? `
      <p class="escaner__lead"><strong>Te llegó dinero</strong></p>` : ''}${_htmlHallado(interp, editando)}${otraMoneda ? `
      <p class="escaner__nota">Finko lleva tus cuentas en pesos: anótalo a mano con lo que te cobraron en pesos.</p>` : ''}`;
  }
  const aviso = hallado && repetido
    ? `<ul class="escaner__avisos" role="list"><li>Ya anotaste un gasto de ${esc(f(repetido.monto))} el ${esc(fechaLegible(repetido.fecha))}. Si es el mismo pago, no lo anotes otra vez.</li></ul>`
    : '';
  const destinos = !hallado ? '' : interp.sentido === 'entra'
    ? _htmlAnotarIngreso(ingreso)
    : interp.retiro ? _htmlAnotarRetiro(propuesta) : `${_htmlRegistrarGasto(propuesta)}${propuesta && fijos > 0 ? `
        <button class="btn btn-secondary escaner__boton" type="button" data-action="escanear-elegir-fijo">
          ${icon('recurring')}<span>Es el pago de un gasto fijo</span>
        </button>` : ''}${propuesta && deudas > 0 ? `
        <button class="btn btn-secondary escaner__boton" type="button" data-action="escanear-elegir-deuda">
          ${icon('deudas')}<span>Es un abono a una deuda</span>
        </button>` : ''}`;
  return `
    <div class="escaner escaner--resultado escaner--mensaje" data-escaner-estado="resultado" data-fuente="mensaje" data-tipo="${esc(interp?.tipo ?? '')}" data-sentido="${esc(interp?.sentido ?? '')}">
      ${cabeza}${aviso}
      <details class="escaner__texto"${hallado ? '' : ' open'}>
        <summary>El mensaje que pegaste</summary>
        <pre class="escaner__pre" tabindex="0">${esc(String(texto ?? '').trim() || 'Sin texto')}</pre>
      </details>
      <div class="escaner__acciones">${destinos}
        <button class="btn btn-secondary escaner__boton" type="button" data-action="escanear-pegar">
          ${icon('nota')}<span>Pegar otro mensaje</span>
        </button>
      </div>
    </div>`;
}

// ── CUÉNTALE A FINKO (ADR 242) ───────────────────────────────────

/**
 * Lo que la hoja de dictar dice según la sección que la abrió (DIC.3, ADR
 * 243 D3): el título, la invitación y el ejemplo. Sin sección, es la puerta
 * del gasto nuevo (ADR 242 D4), que también entiende lo demás.
 */
export const DICTAR_SEGUN = Object.freeze({
  '': {
    titulo: 'Registrar un gasto',
    lead: 'Cuéntale cuánto gastaste, en qué y cuándo.',
    ejemplo: 'Toca "Hablar" y di, por ejemplo:\n"Ayer gasté 120.000 pesos en el supermercado"',
    rotulo: 'Lo que gastaste',
  },
  fijo: {
    titulo: 'Nuevo gasto fijo',
    lead: 'Cuéntale qué pagas, cuánto y cada cuánto.',
    ejemplo: 'Toca "Hablar" y di, por ejemplo:\n"Pago Netflix 45.000 pesos cada mes, el 15"',
    rotulo: 'Tu gasto fijo',
  },
  porpagar: {
    titulo: 'Agregar a Por pagar',
    lead: 'Cuéntale qué pagas o debes, cuánto y cuándo.',
    ejemplo: 'Toca "Hablar" y di, por ejemplo:\n"Pago 1.200.000 de arriendo el 5 de cada mes"',
    rotulo: 'Lo que pagas o debes',
  },
  deuda: {
    titulo: 'Nueva deuda',
    lead: 'Cuéntale con quién es, cuánto debes y cuánto pagas.',
    ejemplo: 'Toca "Hablar" y di, por ejemplo:\n"Le debo 2 millones a Bancolombia y pago 200.000 el 5 de cada mes"',
    rotulo: 'Tu deuda',
  },
  'deuda-entidad': {
    titulo: 'Deuda con una entidad',
    lead: 'Cuéntale la entidad, cuánto debes y cuánto pagas.',
    ejemplo: 'Toca "Hablar" y di, por ejemplo:\n"Le debo 2 millones a Bancolombia y pago 200.000 el 5 de cada mes"',
    rotulo: 'Tu deuda',
  },
  'deuda-personal': {
    titulo: 'Deuda con una persona',
    lead: 'Cuéntale a quién le debes, cuánto y cómo le pagas.',
    ejemplo: 'Toca "Hablar" y di, por ejemplo:\n"Le debo 500.000 a mi mamá y le pago 100.000 cada mes"',
    rotulo: 'Tu deuda',
  },
  ingreso: {
    titulo: 'Nuevo ingreso',
    lead: 'Cuéntale qué te pagan, cuánto y cuándo.',
    ejemplo: 'Toca "Hablar" y di, por ejemplo:\n"Me pagan el sueldo de 3 millones cada 30"',
    rotulo: 'Tu ingreso',
  },
});

/**
 * Lo que se pregunta antes de hablar en las secciones que reúnen cosas
 * distintas (ADR 245 D2): en Deudas, si es con una entidad o con una
 * persona; en Por pagar, también si es un gasto fijo. La respuesta da la
 * pista de la hoja, su ejemplo y el formulario de "Escribir a mano".
 */
export const PREGUNTA_ANTES = Object.freeze({
  deuda: {
    pregunta: '¿Con quién es la deuda?',
    opciones: ['deuda-entidad', 'deuda-personal'],
  },
  porpagar: {
    pregunta: '¿Qué vas a agregar?',
    opciones: ['fijo', 'deuda-entidad', 'deuda-personal'],
  },
});

const _OPCION_ANTES = Object.freeze({
  'fijo': { nombre: 'Un gasto fijo', desc: 'Lo pagas cada mes o cada cierto tiempo', icono: 'recurring' },
  'deuda-entidad': { nombre: 'Con una entidad', desc: 'Un banco, una tarjeta, Sistecrédito, una cooperativa', icono: 'deudas' },
  'deuda-personal': { nombre: 'Con una persona', desc: 'Un familiar, un amigo, la tienda del barrio', icono: 'personales' },
});

/**
 * Estado "antes de dictar" (ADR 245 D2): la pregunta de la sección, con una
 * fila por respuesta. Tocar una lleva a "dictar" con esa pista.
 * @param {{ contexto: string }} d
 * @returns {string}
 */
export function htmlAntesDeDictar({ contexto }) {
  const p = PREGUNTA_ANTES[contexto] ?? PREGUNTA_ANTES.deuda;
  return `
    <div class="escaner escaner--elegir" data-escaner-estado="antes-de-dictar" data-contexto="${esc(contexto)}">
      <p class="escaner__lead"><strong>${esc(p.pregunta)}</strong></p>
      <ul class="registrar__destino-lista escaner__destinos" role="list">${p.opciones.map(o => `
        <li>
          <button class="registrar__destino-item registrar__destino-item--opcion" type="button" data-action="dictar-elegir-tipo" data-tipo="${esc(o)}">
            ${icon(_OPCION_ANTES[o].icono)}
            <span class="registrar__destino-textos">
              <span class="registrar__destino-nombre">${esc(_OPCION_ANTES[o].nombre)}</span>
              <span class="registrar__destino-desc">${esc(_OPCION_ANTES[o].desc)}</span>
            </span>
            ${icon('chevron-right', 'icon registrar__fila-flecha')}
          </button>
        </li>`).join('')}
      </ul>
    </div>`;
}

/**
 * Estado "dictar": el recuadro donde queda lo que la persona dice. Es la
 * puerta del gasto nuevo (ADR 242 D4) y, desde DIC.3 (ADR 243), la de
 * Fijos, Deudas e Ingresos. ADR 245 D1: las tres formas de contarlo son los
 * botones grandes, "Hablar", "Escanear un recibo" y "Pegar un mensaje";
 * "Escribir a mano" (`aMano`, con `aManoTipo` si la sección ya dijo cuál) es
 * el enlace de abajo. Al terminar de hablar Finko lee solo; "Listo" aparece
 * únicamente cuando hay texto escrito con el teclado (o con su micrófono,
 * donde el del navegador no está). `escuchando` cambia "Hablar" a "Terminar".
 * @param {{ texto?: string, aviso?: string, microfono?: boolean, escuchando?: boolean, contexto?: string, aMano?: string, aManoTipo?: string }} d
 * @returns {string}
 */
export function htmlDictar({ texto = '', aviso = '', microfono = false, escuchando = false, contexto = '', aMano = 'nuevo-gasto', aManoTipo = '' } = {}) {
  const dice = DICTAR_SEGUN[contexto] ?? DICTAR_SEGUN[''];
  const ejemplo = microfono ? dice.ejemplo : dice.ejemplo.replace('Toca "Hablar" y di', 'Escribe o dicta con el teclado');
  const hablar = microfono ? `
          <button class="btn ${escuchando ? 'btn-secondary escaner__boton--escuchando' : 'btn-primary'} escaner__boton" type="button" data-action="dictar-escuchar" aria-pressed="${escuchando}">
            ${icon('micro')}<span>${escuchando ? 'Terminar' : 'Hablar'}</span>
          </button>` : '';
  return `
    <div class="escaner escaner--dictar" data-escaner-estado="dictar" data-contexto="${esc(contexto)}">
      <p class="escaner__lead">${esc(dice.lead)}</p>
      <form class="escaner__mensaje" data-escaner-form-dictado novalidate>
        <label class="sr-only" for="escaner-dictado">${esc(dice.rotulo)}</label>
        <textarea id="escaner-dictado" name="dictado" class="input escaner__recuadro" rows="4" maxlength="500"
                  placeholder="${esc(ejemplo)}">${esc(texto)}</textarea>
        <p class="escaner__nota" data-escaner-estado-voz role="status">${esc(aviso || (escuchando ? 'Te escucho…' : ''))}</p>
        <button class="btn btn-primary escaner__boton" type="submit" data-escaner-listo${texto.trim() ? '' : ' hidden'}>${icon('check')}<span>Listo</span></button>${microfono ? '' : `
        <p class="escaner__nota">O dicta con el micrófono de tu teclado.</p>`}
      </form>
      <div class="escaner__acciones">${hablar}
        <button class="btn ${microfono ? 'btn-secondary' : 'btn-primary'} escaner__boton" type="button" data-action="dictar-escanear">
          ${icon('camara')}<span>Escanear un recibo</span>
        </button>
        <button class="btn btn-secondary escaner__boton" type="button" data-action="escanear-pegar">
          ${icon('nota')}<span>Pegar un mensaje</span>
        </button>
      </div>
      <div class="escaner__acciones escaner__otras">
        ${_aMano(aMano, aManoTipo)}
      </div>
    </div>`;
}

/** "Escribir a mano": el formulario de siempre de la sección (y su tipo, si ya se eligió). */
function _aMano(aMano, aManoTipo = '') {
  return `<button class="btn btn-ghost escaner__enlace" type="button" data-action="registrar-abrir" data-target-action="${esc(aMano)}"${aManoTipo ? ` data-tipo="${esc(aManoTipo)}"` : ''} data-escaner-a-mano>Escribir a mano</button>`;
}

/** Cómo se llama cada apartado (DIC.3, ADR 243; los decide `apartado.js`). */
export const NOMBRE_APARTADO = Object.freeze({
  'gasto': 'Gasto',
  'pago-fijo': 'Pago de un gasto fijo',
  'abono': 'Abono a una deuda',
  'nuevo-fijo': 'Gasto fijo nuevo',
  'nueva-deuda': 'Deuda nueva',
  'ingreso': 'Ingreso',
  'ingreso-fijo': 'Ingreso fijo nuevo',
});
const _NOMBRE_APARTADO = NOMBRE_APARTADO;

/** El ícono de cada apartado en la lista de "¿Va en otro lado?". */
const _ICONO_APARTADO = Object.freeze({
  'gasto': 'gastos', 'pago-fijo': 'recurring', 'abono': 'deudas', 'nuevo-fijo': 'recurring',
  'nueva-deuda': 'deudas', 'ingreso': 'entra', 'ingreso-fijo': 'entra',
});

/** Lo que dice cada apartado bajo su nombre en esa lista. */
const _DESC_APARTADO = Object.freeze({
  'gasto': 'Lo gastaste una vez',
  'pago-fijo': 'Pagaste uno que ya tienes',
  'abono': 'A una deuda que ya tienes',
  'nuevo-fijo': 'Lo pagas cada mes o cada cierto tiempo',
  'nueva-deuda': 'Te prestaron, te fiaron o compraste a cuotas',
  'ingreso': 'Te llegó una vez',
  'ingreso-fijo': 'Te llega cada mes o cada quincena',
});

/** "Cada mes", "Cada quincena": cómo se lee una frecuencia en la colilla. */
const _CADA = Object.freeze({
  Diario: 'Cada día', Semanal: 'Cada semana', Quincenal: 'Cada quincena', Mensual: 'Cada mes',
  Bimestral: 'Cada dos meses', Trimestral: 'Cada tres meses', Semestral: 'Cada seis meses', Anual: 'Cada año',
});

const _PREGUNTA = 'Finko te lo pregunta';

/** Los `data-*` de un botón, sin los vacíos. */
const _datos = obj => Object.entries(obj)
  .filter(([, v]) => v !== null && v !== undefined && v !== '')
  .map(([k, v]) => `data-${k}="${esc(String(v))}"`).join(' ');

/**
 * La colilla y el botón de un apartado (DIC.3, ADR 243 D2). Cada uno lleva a
 * su formulario con lo entendido puesto; el formulario abre en lo que falta
 * o, con todo, en su factura para revisar casilla por casilla.
 * @returns {{ total: { rotulo: string, valor: number|null }, filas: [string, string][], boton: string }}
 */
/** "Claro" y "claro" son el mismo nombre. */
const _mismoNombre = (a, b) => String(a ?? '').trim().toLowerCase() === String(b ?? '').trim().toLowerCase();

function _colillaDelApartado({ apartado, analisis, propuesta, ingreso, fijo, deuda }) {
  const fecha = d => (d?.fecha ? fechaLegible(d.fecha) : 'Hoy');
  const dia = (n, frecuencia) => (!n ? _PREGUNTA
    : frecuencia === 'Quincenal' ? `El ${n <= 15 ? n : n - 15} y el ${n <= 15 ? n + 15 : n} de cada mes`
      : !frecuencia || frecuencia === 'Mensual' ? `El ${n} de cada mes` : `El día ${n}`);
  const nota = '<p class="escaner__nota">Revisas los datos y nada se guarda hasta que confirmes.</p>';
  const boton = (accion, datos, icono, texto) => `
        <button class="btn btn-primary escaner__boton" type="button" data-action="registrar-abrir" data-target-action="${accion}" data-escaner-registra ${datos}>
          ${icon(icono)}<span>${esc(texto)}</span>
        </button>
        ${nota}`;
  if (apartado === 'pago-fijo') {
    return {
      total: { rotulo: 'Pagaste', valor: propuesta?.monto ?? null },
      filas: [
        ['Gasto fijo', fijo?.label ?? 'Lo eliges tú'],
        // La empresa que cobra ("la de Claro"), si no es ya su nombre.
        ...(fijo?.empresa && !_mismoNombre(fijo.empresa, fijo.label) ? [['Empresa', fijo.empresa]] : []),
        ['Fecha', fecha(propuesta)],
      ],
      boton: fijo
        ? `
        <button class="btn btn-primary escaner__boton" type="button" data-action="escanear-revisar-fijo" data-id="${esc(fijo.id)}">
          ${icon('check-circle')}<span>Pagar ${esc(fijo.label)}</span>
        </button>`
        : `
        <button class="btn btn-primary escaner__boton" type="button" data-action="escanear-elegir-fijo">
          ${icon('recurring')}<span>Elegir el gasto fijo</span>
        </button>`,
    };
  }
  if (apartado === 'abono') {
    return {
      total: { rotulo: 'Abonas', valor: propuesta?.monto ?? null },
      filas: [['Deuda', deuda?.label ?? 'La eliges tú'], ['Fecha', fecha(propuesta)]],
      boton: deuda && propuesta
        ? boton('abrir-abono', `data-id="${esc(deuda.id)}" ${_datosDelRecibo(propuesta)}`, 'deudas', `Abonar a ${deuda.label}`)
        : `
        <button class="btn btn-primary escaner__boton" type="button" data-action="escanear-elegir-deuda">
          ${icon('deudas')}<span>Elegir la deuda</span>
        </button>`,
    };
  }
  if (apartado === 'nuevo-fijo') {
    const x = analisis.fijo;
    return {
      total: { rotulo: 'Pagas', valor: x.monto },
      filas: [
        ['Qué es', x.categoria ?? _PREGUNTA],
        // Con empresa del catálogo, ella va en "¿Cuál plataforma?" del formulario.
        [x.marca ? 'Empresa' : 'Nombre', x.nombre || _PREGUNTA],
        ['Cada cuánto', _CADA[x.frecuencia ?? 'Mensual']],
        ['Día de pago', dia(x.diaPago, x.frecuencia)],
      ],
      boton: boton('comp-nuevo-fijo-con-datos', _datos({
        nombre: x.nombre, categoria: x.categoria, marca: x.marca, monto: x.monto, frecuencia: x.frecuencia, 'dia-pago': x.diaPago,
      }), 'recurring', 'Crear el gasto fijo'),
    };
  }
  if (apartado === 'nueva-deuda') {
    const x = analisis.deuda;
    const entidad = x.entidad === 'otra' ? x.entidadOtra : x.entidad;
    return {
      total: { rotulo: 'Debes', valor: x.saldo },
      filas: [
        ['Con', (x.tipo === 'deuda-entidad' ? entidad : x.nombre) || _PREGUNTA],
        [x.tipo === 'deuda-entidad' ? 'Qué crédito es' : 'Quién es para ti', x.categoria ?? _PREGUNTA],
        // ADR 253 D2: a una persona, sin cuota ni día, se le paga cuando se pueda.
        ...(x.forma === 'cuando' ? [['Cómo le pagas', 'Cuando pueda']] : [
          ['Cuota', x.cuota ? f(x.cuota) : _PREGUNTA],
          ['Día de pago', x.diaPago ? `El ${x.diaPago} de cada mes` : _PREGUNTA],
        ]),
        ...(x.cuotas ? [['Cuotas que faltan', String(x.cuotas)]] : []),
      ],
      boton: boton('comp-nueva-deuda-con-datos', _datos({
        tipo: x.tipo, nombre: x.nombre, entidad: x.entidad, 'entidad-otra': x.entidadOtra, categoria: x.categoria,
        saldo: x.saldo, cuota: x.cuota, cuotas: x.cuotas, 'dia-pago': x.diaPago, forma: x.forma,
      }), 'deudas', 'Crear la deuda'),
    };
  }
  if (apartado === 'ingreso-fijo') {
    const x = analisis.ingresoFijo;
    return {
      total: { rotulo: 'Te pagan', valor: x.monto },
      filas: [['Qué es', x.categoria ?? _PREGUNTA], ['Cada cuánto', _CADA[x.frecuencia ?? 'Mensual']], ['Día de pago', dia(x.diaPago, x.frecuencia)]],
      boton: boton('nuevo-ingreso', _datos({
        categoria: x.categoria, nombre: x.nombre, monto: x.monto, frecuencia: x.frecuencia, 'dia-pago': x.diaPago,
      }), 'entra', 'Crear el ingreso fijo'),
    };
  }
  if (apartado === 'ingreso') {
    return {
      total: { rotulo: 'Valor', valor: ingreso?.monto ?? null },
      filas: [['Fecha', fecha(ingreso)], ['De', ingreso?.nota || 'Sin nota']],
      boton: _htmlAnotarIngreso(ingreso),
    };
  }
  return {
    total: { rotulo: 'Gasto', valor: propuesta?.monto ?? null },
    filas: [
      ['Fecha', fecha(propuesta)], ['Categoría', propuesta?.categoria ?? 'La eliges tú'], ['Nota', propuesta?.nota || 'Sin nota'],
      ...(analisis?.fijo?.marca && !_mismoNombre(analisis.fijo.nombre, propuesta?.nota) ? [['Empresa', analisis.fijo.nombre]] : []),
      // ADR 244: con qué tarjeta y a cuántas cuotas, si se dijo.
      ...(propuesta?.tarjeta ? [['Con', propuesta.tarjeta]] : []),
      ...(propuesta?.cuotas > 1 && propuesta.monto ? [['Cuotas', `${propuesta.cuotas} de ${f(Math.round(propuesta.monto / propuesta.cuotas))}`]] : []),
    ],
    boton: _htmlRegistrarGasto(propuesta && { ...propuesta, aLaFactura: true }),
  };
}

/**
 * Estado resultado de lo dicho (ADR 242 D3, ADR 243): en qué apartado lo
 * pone Finko, su colilla (valor, fecha, categoría, nota; o lo que pide un
 * gasto fijo, una deuda o un ingreso fijo) y el botón que abre ese
 * formulario. Debajo, "¿Va en otro lado?" con los demás apartados.
 *
 * @param {{
 *   texto: string,
 *   interpretacion: ReturnType<typeof import('./dictado.js').interpretarDictado>,
 *   propuesta?: ReturnType<typeof import('./dictado.js').propuestaDelDictado>,
 *   ingreso?: ReturnType<typeof import('./mensajes.js').propuestaDeIngreso>,
 *   repetido?: { monto: number, fecha: string }|null,
 *   deudas?: number, fijos?: number,
 *   analisis?: ReturnType<typeof import('./apartado.js').apartadoDelDictado>|null,
 *   apartado?: string,
 *   fijo?: { id: string, label: string }|null,
 *   deuda?: { id: string, label: string }|null,
 *   otros?: string[],
 *   aMano?: string,
 *   aManoTipo?: string,
 * }} d `apartado`: el que está a la vista (el que eligió Finko o la persona).
 *   `fijo` y `deuda`: los nombrados en la frase. `otros`: los demás apartados.
 * @returns {string}
 */
export function htmlResultadoDictado({ texto, interpretacion, propuesta = null, ingreso = null, repetido = null, deudas = 0, fijos = 0, analisis = null, apartado = '', fijo = null, deuda = null, otros = [], aMano = 'nuevo-gasto', aManoTipo = '' }) {
  const interp = interpretacion;
  const elegido = apartado || (interp?.sentido === 'entra' ? 'ingreso' : 'gasto');
  const entra = elegido === 'ingreso' || elegido === 'ingreso-fijo';
  const otraMoneda = interp?.moneda && interp.moneda !== 'COP';
  const hallado = Boolean(interp?.total) && !otraMoneda;
  let cabeza;
  let destinos = '';
  if (!interp?.total) {
    cabeza = `
      <div class="escaner__tino">${htmlTinoSol('pensando', { tamano: 80 })}</div>
      <p class="escaner__lead"><strong>No entendí cuánto fue</strong></p>
      <p class="escaner__nota">Dilo con el valor, por ejemplo "gasté 25.000 pesos en el almuerzo".</p>`;
  } else if (otraMoneda) {
    cabeza = `
      <p class="escaner__lead"><strong>Finko lleva tus cuentas en pesos</strong></p>
      <p class="escaner__nota">Dilo con lo que te cobraron en pesos.</p>`;
  } else {
    const revisa = '<span class="escaner__revisa">Revisa</span>';
    const total = interp.total;
    const otrosValores = total.alternativas?.length
      ? `<p class="escaner__alternativas">Otros valores que dijiste: ${total.alternativas.map(v => esc(f(v))).join(', ')}</p>`
      : '';
    const colilla = analisis || elegido === 'gasto' || elegido === 'ingreso'
      ? _colillaDelApartado({ apartado: elegido, analisis, propuesta, ingreso, fijo, deuda })
      : null;
    const filas = (colilla?.filas ?? []).map(([rotulo, valor]) => valor === _PREGUNTA || valor === 'Sin nota' || valor === 'La eliges tú' || valor === 'Lo eliges tú'
      ? `<div class="escaner__campo escaner__campo--vacio"><dt>${esc(rotulo)}</dt><dd>${esc(valor)}</dd></div>`
      : `<div class="escaner__campo"><dt>${esc(rotulo)}</dt><dd>${esc(valor)}</dd></div>`).join('');
    const valor = colilla?.total.valor ?? total.valor;
    cabeza = `${elegido === 'ingreso' ? `
      <p class="escaner__lead"><strong>Te llegó dinero</strong></p>` : ''}
      <p class="escaner__apartado" data-apartado="${esc(elegido)}">${icon(_ICONO_APARTADO[elegido] ?? 'gastos')}<span>Finko lo anota como <strong>${esc(_NOMBRE_APARTADO[elegido] ?? 'Gasto')}</strong></span></p>
      <section class="escaner__hallado" aria-label="Lo que Finko entendió">
        <p class="escaner__total"><span class="escaner__total-rotulo">${esc(colilla?.total.rotulo ?? (entra ? 'Valor' : 'Gasto'))}${total.confianza !== 'alta' ? ` ${revisa}` : ''}</span><span class="escaner__total-valor">${esc(valor ? f(valor) : _PREGUNTA)}</span></p>${otrosValores}
        <dl class="escaner__campos">${filas}
        </dl>
      </section>`;
    destinos = colilla?.boton ?? '';
  }
  const avisos = !hallado || elegido !== 'gasto' ? [] : [
    repetido ? `Ya anotaste un gasto de ${esc(f(repetido.monto))} el ${esc(fechaLegible(repetido.fecha))}. Si es el mismo, no lo anotes otra vez.` : '',
    // ADR 244: cuotas dichas sin una tarjeta que las lleve.
    propuesta?.cuotas > 1 && !propuesta.tarjeta
      ? (propuesta.tarjetas > 0
        ? 'Elige con qué tarjeta pagaste y Finko pone las cuotas.'
        : 'Para llevar las cuotas, registra tu tarjeta de crédito en Deudas con su cupo.')
      : propuesta?.conCual ? CON_CUAL_TARJETA : '',
  ].filter(Boolean);
  const aviso = avisos.length ? `<ul class="escaner__avisos" role="list">${avisos.map(a => `<li>${a}</li>`).join('')}</ul>` : '';
  const lista = hallado ? (otros.length ? otros : _otrosSinAnalisis(elegido, { fijos, deudas })) : [];
  const otrasOpciones = lista.length ? `
      <section class="escaner__otro-lado" aria-labelledby="escaner-otro-lado-t">
        <h3 class="escaner__otro-lado-t" id="escaner-otro-lado-t">¿Va en otro lado?</h3>
        <ul class="registrar__destino-lista escaner__destinos" role="list">${lista.map(a => `
          <li>
            <button class="registrar__destino-item registrar__destino-item--opcion" type="button" data-action="dictar-apartado" data-apartado="${esc(a)}">
              <span class="registrar__destino-textos">
                <span class="registrar__destino-nombre">${esc(_NOMBRE_APARTADO[a])}</span>
                <span class="registrar__destino-desc">${esc(_DESC_APARTADO[a])}</span>
              </span>
              ${icon('chevron-right', 'icon registrar__fila-flecha')}
            </button>
          </li>`).join('')}
        </ul>
      </section>` : '';
  return `
    <div class="escaner escaner--resultado escaner--dictado" data-escaner-estado="resultado" data-fuente="dictado" data-sentido="${esc(entra ? 'entra' : (interp?.sentido ?? ''))}" data-apartado="${esc(elegido)}">
      ${cabeza}${aviso}
      <details class="escaner__texto"${hallado ? '' : ' open'}>
        <summary>Lo que dijiste</summary>
        <pre class="escaner__pre" tabindex="0">${esc(String(texto ?? '').trim() || 'Sin texto')}</pre>
      </details>
      <div class="escaner__acciones">${destinos}
        <button class="btn btn-secondary escaner__boton" type="button" data-action="escanear-dictar">
          ${icon('micro')}<span>Decirlo otra vez</span>
        </button>
        ${_aMano(aMano, aManoTipo)}
      </div>${otrasOpciones}
    </div>`;
}

/**
 * ADR 256 D2: la franja bajo el título de la factura de lo dicho. Lleva lo
 * que antes solo tenía la colilla: lo que dijiste, el aviso si lo hay y,
 * plegados, "¿Va en otro lado?" (los mismos botones de la colilla) y
 * "Decirlo otra vez". Así hay un solo formulario: la factura.
 * @param {{ texto: string, avisos?: string, destinos?: string }} d `avisos`
 *   y `destinos`: el HTML ya armado de la colilla (`.escaner__avisos`,
 *   `.escaner__destinos`).
 * @returns {string}
 */
export function htmlFranjaDicho({ texto, avisos = '', destinos = '' }) {
  const dicho = String(texto ?? '').trim();
  return `
      <div class="dicho-franja" data-dicho-franja>
        <details class="dicho-franja__mas">
          <summary class="dicho-franja__fila">
            ${icon('micro', 'icon dicho-franja__ico')}<q class="dicho-franja__q">${esc(dicho || 'Lo que dijiste')}</q>
            <span class="dicho-franja__cambiar">Cambiar</span>
          </summary>
          <div class="dicho-franja__cuerpo">
            <p class="dicho-franja__t">¿Va en otro lado?</p>${destinos}
            <button class="btn btn-secondary dicho-franja__otra" type="button" data-action="escanear-dictar">
              ${icon('micro')}<span>Decirlo otra vez</span>
            </button>
          </div>
        </details>${avisos}
      </div>`;
}

/** Sin el análisis (una prueba vieja), los apartados de siempre: gasto, fijo y deuda, o el ingreso. */
function _otrosSinAnalisis(elegido, { fijos = 0, deudas = 0 }) {
  return ['gasto', 'pago-fijo', 'abono', 'ingreso'].filter(a => a !== elegido
    && (a !== 'pago-fijo' || fijos > 0) && (a !== 'abono' || deudas > 0));
}

// ── EL EXTRACTO DEL BANCO (ADR 264) ──────────────────────────────

/** Los grupos de la lista del extracto, en orden. */
const _GRUPOS_EXTRACTO = Object.freeze([
  { id: 'gastos', titulo: 'Lo que gastaste', clases: ['compra', 'costo'] },
  { id: 'entradas', titulo: 'Lo que entró', clases: ['ingreso'] },
  { id: 'otros', titulo: 'Pagos de deudas, transferencias y ahorro', clases: ['deuda', 'transferencia', 'ahorro'],
    nota: 'Vienen sin marcar: suelen estar ya en Finko o ir a otra cuenta tuya. Marca los que quieras anotar como gasto.' },
]);

/**
 * El texto del botón que agrega lo marcado.
 * @param {number} n
 * @returns {string}
 */
export function textoAgregarExtracto(n) {
  if (!n) return 'Marca lo que quieres agregar';
  return n === 1 ? 'Agregar 1 movimiento' : `Agregar ${n} movimientos`;
}

/**
 * La hoja del extracto: de qué banco y de qué fechas es, si cuadra con los
 * saldos, la cuenta de Finko y la lista para marcar. Nada se agrega sin que
 * la persona toque el botón.
 *
 * @param {{
 *   extracto: import('./extracto.js').Extracto,
 *   ya: Set<number>,
 *   marcados: Set<number>,
 *   cuentas: Array<{ id: string, nombre: string }>,
 *   cuentaId: string|null,
 * }} d
 * @returns {string}
 */
export function htmlExtracto({ extracto, ya, marcados, cuentas = [], cuentaId = null }) {
  const movs = extracto.movimientos;
  const banco = extracto.banco ? `Extracto de ${extracto.banco}` : 'Extracto de tu banco';
  const cuenta = extracto.cuenta ? ` (cuenta terminada en ${extracto.cuenta})` : '';
  const periodo = `${movs.length} movimiento${movs.length === 1 ? '' : 's'} del ${fechaLegible(extracto.desde)} al ${fechaLegible(extracto.hasta)}.`;
  const cuadra = extracto.cuadra
    ? '<p class="escaner__nota extracto__cuadra" data-extracto-cuadra="si">Todos cuadran con los saldos del banco.</p>'
    : '<p class="escaner__nota escaner__nota--error" data-extracto-cuadra="no">Algunos saldos no cuadran: revisa los valores antes de agregar.</p>';
  const opciones = cuentas.map(c => `<option value="${esc(c.id)}"${c.id === cuentaId ? ' selected' : ''}>${esc(c.nombre)}</option>`).join('');
  const selectorCuenta = cuentas.length ? `
      <div class="form-group extracto__cuenta">
        <label for="extracto-cuenta">¿De cuál de tus cuentas es?</label>
        <select id="extracto-cuenta" class="input" data-extracto-cuenta>
          <option value=""${cuentaId ? '' : ' selected'}>Elige la cuenta</option>${opciones}
        </select>
        <p class="escaner__nota">No cambia su saldo: el banco ya lo descontó o lo sumó.</p>
      </div>` : `
      <p class="escaner__nota" data-extracto-sin-cuentas>Lo que entró se anota en una cuenta: crea la de tu banco en Mis cuentas para agregarlo. Los gastos sí se pueden agregar.</p>`;
  const grupos = _GRUPOS_EXTRACTO.map((g) => {
    const lista = movs.filter(m => g.clases.includes(m.clase));
    if (!lista.length) return '';
    return `
      <section class="extracto__grupo" data-extracto-grupo="${g.id}">
        <h3 class="extracto__titulo">${esc(g.titulo)} <span class="extracto__cuantos">(${lista.length})</span></h3>${g.nota ? `
        <p class="escaner__nota">${esc(g.nota)}</p>` : ''}
        <ul class="extracto__lista" role="list">${lista.map(m => _htmlFilaExtracto(m, { ya: ya.has(m.n), marcado: marcados.has(m.n), sinCuenta: !cuentas.length })).join('')}
        </ul>
      </section>`;
  }).join('');
  return `
    <div class="escaner escaner--extracto" data-escaner-estado="extracto">
      <p class="escaner__lead"><strong>${esc(banco)}</strong>${esc(cuenta)}</p>
      <p class="escaner__nota">${esc(periodo)}</p>${cuadra}${selectorCuenta}${grupos}
      <div class="escaner__acciones extracto__acciones">
        <button class="btn btn-primary escaner__boton" type="button" data-action="extracto-agregar"${marcados.size ? '' : ' disabled'}>
          ${icon('check')}<span data-extracto-agregar-texto>${esc(textoAgregarExtracto(marcados.size))}</span>
        </button>
        <button class="btn btn-secondary escaner__boton" type="button" data-action="escanear-otra-vez">
          ${icon('doc')}<span>Leer otro documento</span>
        </button>
      </div>
    </div>`;
}

/** Una fila de la lista: la casilla, el nombre, la fecha y la categoría, y el valor con su signo. */
function _htmlFilaExtracto(m, { ya, marcado, sinCuenta }) {
  const entra = m.sentido === 'entra';
  const bloqueada = entra && sinCuenta;
  const detalle = [fechaLegible(m.fecha), m.categoria].filter(Boolean).join(' · ');
  return `
          <li class="extracto__fila${ya ? ' extracto__fila--ya' : ''}">
            <label class="checkbox-row extracto__casilla">
              <input type="checkbox" data-extracto-mov="${m.n}"${marcado && !bloqueada ? ' checked' : ''}${bloqueada ? ' disabled' : ''} />
              <span class="extracto__texto">
                <span class="extracto__nombre">${esc(m.nombre)}</span>
                <span class="extracto__detalle">${esc(detalle)}${ya ? ' · <strong>Ya está en Finko</strong>' : ''}</span>
              </span>
              <span class="extracto__monto${entra ? ' extracto__monto--entra' : ''}">${entra ? '+' : '-'}${esc(f(m.monto))}</span>
            </label>
          </li>`;
}
