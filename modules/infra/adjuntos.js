/**
 * infra/adjuntos.js - los documentos guardados en el teléfono (ADR 228 D10,
 * ADR 232).
 *
 * Una base IndexedDB propia, `fk_adjuntos`, aparte de `fk_v1`: una foto o un
 * PDF no caben en `localStorage` y no tienen por qué viajar con cada guardado
 * del estado. Dos almacenes con la misma llave:
 *
 * - `fichas`: lo que se lista (nombre, tipo, fecha, total, texto leído y el
 *   movimiento al que pertenece). Liviano: listar no abre ningún archivo.
 * - `archivos`: el archivo y su vista previa, que solo se leen al abrir uno.
 *
 * Es el único almacén de archivos de Finko: el lector de recibos lo estrena
 * y MEJ.7 (adjuntos en cualquier movimiento) lo reusa. Nada de aquí sale del
 * teléfono: no entra al respaldo ni a la nube.
 */

import { genId } from './crud.js';

/** El nombre de la base. "Borrar todos mis datos" la borra entera. */
export const BASE_ADJUNTOS = 'fk_adjuntos';
const _VERSION = 1;
const _FICHAS = 'fichas';
const _ARCHIVOS = 'archivos';

/** Lo que puede pesar un PDF guardado (ADR 228 D10). Una foto se comprime antes. */
export const MAX_BYTES_PDF = 5 * 1024 * 1024;

/** Toda falla del almacén, con un código que la vista traduce. */
export class ErrorAdjunto extends Error {
  /**
   * @param {'sin-almacen'|'lleno'|'pdf-grande'|'formato'|'falla'} codigo
   * @param {string} [mensaje]
   */
  constructor(codigo, mensaje = codigo) {
    super(mensaje);
    this.name = 'ErrorAdjunto';
    this.codigo = codigo;
  }
}

/**
 * @typedef {Object} FichaAdjunto
 * @property {string} id
 * @property {string} creado    ISO con hora: cuándo se guardó.
 * @property {string} nombre    Con qué nombre se descarga.
 * @property {string} mime
 * @property {number} bytes     Lo que pesa el archivo guardado.
 * @property {string} tipo      'recibo', 'cuenta', 'comprobante', 'contrato' o 'desconocido'.
 * @property {string} titulo    Cómo se lista: el lugar, la empresa o el tipo.
 * @property {string|null} fecha   'YYYY-MM-DD' del documento, si se leyó.
 * @property {number|null} total
 * @property {string} texto     Lo que el lector leyó.
 * @property {{ coleccion: string, id: string }|null} movimiento
 */

// ── PURAS ────────────────────────────────────────────────────────

/**
 * Si un archivo ya listo para guardar se puede guardar.
 * @param {{ mime?: string, bytes?: number }} a
 * @returns {null|'pdf-grande'|'formato'} null si se puede.
 */
export function motivoParaNoGuardar({ mime, bytes } = {}) {
  const tipo = String(mime ?? '').toLowerCase();
  if (tipo === 'application/pdf') return (Number(bytes) || 0) > MAX_BYTES_PDF ? 'pdf-grande' : null;
  return tipo.startsWith('image/') ? null : 'formato';
}

/**
 * Lo que pesa un archivo dicho como se lee: "820 KB", "1,4 MB".
 * @param {number} bytes
 * @returns {string}
 */
export function pesoLegible(bytes) {
  const b = Math.max(0, Number(bytes) || 0);
  if (b < 1024 * 1024) return `${Math.max(1, Math.round(b / 1024))} KB`;
  return `${(b / (1024 * 1024)).toFixed(1).replace('.', ',')} MB`;
}

/**
 * La ficha que se guarda, con cada campo en su forma. Lo que no se sabe
 * queda vacío: nada se completa.
 * @param {Partial<FichaAdjunto>} datos
 * @param {{ id?: string, ahora?: Date }} [o]
 * @returns {FichaAdjunto}
 */
export function fichaNueva(datos = {}, { id = genId(), ahora = new Date() } = {}) {
  const fecha = /^\d{4}-\d{2}-\d{2}$/.test(String(datos.fecha ?? '')) ? datos.fecha : null;
  const total = Number(datos.total);
  const mov = datos.movimiento;
  return {
    id,
    creado: ahora.toISOString(),
    nombre: String(datos.nombre ?? '').trim() || 'documento',
    mime: String(datos.mime ?? ''),
    bytes: Math.max(0, Number(datos.bytes) || 0),
    tipo: String(datos.tipo ?? '') || 'desconocido',
    titulo: String(datos.titulo ?? '').trim(),
    fecha,
    total: Number.isFinite(total) && total > 0 ? total : null,
    texto: String(datos.texto ?? ''),
    movimiento: mov?.coleccion && mov?.id ? { coleccion: String(mov.coleccion), id: String(mov.id) } : null,
  };
}

/**
 * Las colecciones de `fk_v1` cuyos elementos pueden tener documentos (MEJ.7,
 * ADR 296): un gasto, una deuda (o un fijo) y una cuenta. La ficha guarda a
 * cuál pertenece en `movimiento`.
 */
export const COLECCIONES_CON_DOCUMENTOS = ['gastos', 'compromisos', 'cuentas'];

/**
 * Los documentos que quedaron sueltos (ADR 228 D10, ADR 232 D6): los unidos
 * a un gasto, una deuda o una cuenta que ya no existe (se borró o se deshizo,
 * aquí o en otro teléfono). Un documento guardado solo, o cuyo gasto todavía
 * no se confirmó, no está unido a nada y no cuenta. Una colección que no se
 * pasa no se revisa: lo que no se puede comprobar no se borra.
 *
 * Un gasto sostiene su documento de dos formas: por su id (MEJ.7, varios por
 * gasto) y por `adjuntoId` (LEC.5b), que lo sigue sosteniendo en las partes
 * de un gasto repartido.
 * @param {FichaAdjunto[]} fichas
 * @param {Array<{ id?: string, adjuntoId?: string }>|Record<string, Array<{ id?: string, adjuntoId?: string }>>} colecciones
 *   Las colecciones por nombre, o solo la lista de gastos (como en LEC.5b).
 * @returns {string[]} sus ids.
 */
export function fichasSueltas(fichas, colecciones) {
  const porNombre = Array.isArray(colecciones) || colecciones == null ? { gastos: colecciones } : colecciones;
  const existen = {};
  for (const nombre of COLECCIONES_CON_DOCUMENTOS) {
    if (Array.isArray(porNombre[nombre])) existen[nombre] = new Set(porNombre[nombre].map(x => x?.id).filter(Boolean));
  }
  const conDocumento = new Set((porNombre.gastos ?? []).map(g => g?.adjuntoId).filter(Boolean));
  return (fichas ?? [])
    .filter((x) => {
      const mov = x?.movimiento;
      if (!mov || !existen[mov.coleccion]) return false;
      if (mov.coleccion === 'gastos' && conDocumento.has(x.id)) return false;
      return !existen[mov.coleccion].has(mov.id);
    })
    .map(x => x.id);
}

/**
 * Los documentos de un gasto, una deuda o una cuenta (MEJ.7, ADR 296), del
 * más nuevo al más viejo: los unidos a él por su id y, en un gasto, también
 * el de `adjuntoId` (el recibo con que se registró, LEC.5b).
 * @param {FichaAdjunto[]} fichas
 * @param {string} coleccion Una de `COLECCIONES_CON_DOCUMENTOS`.
 * @param {{ id?: string, adjuntoId?: string }} elemento
 * @returns {FichaAdjunto[]}
 */
export function fichasDe(fichas, coleccion, elemento) {
  if (!elemento?.id || !COLECCIONES_CON_DOCUMENTOS.includes(coleccion)) return [];
  const delRecibo = coleccion === 'gastos' ? elemento.adjuntoId : null;
  return ordenarFichas((fichas ?? []).filter(x =>
    (x?.movimiento?.coleccion === coleccion && x.movimiento.id === elemento.id)
    || (delRecibo && x?.id === delRecibo)));
}

/**
 * Las fichas de la más nueva a la más vieja.
 * @param {FichaAdjunto[]} fichas
 * @returns {FichaAdjunto[]}
 */
export function ordenarFichas(fichas) {
  return [...(fichas ?? [])].sort((a, b) => String(b.creado).localeCompare(String(a.creado)));
}

// ── LA BASE ──────────────────────────────────────────────────────

/** @type {Promise<IDBDatabase>|null} */
let _abierta = null;

/** Si el navegador tiene dónde guardar archivos. */
export function hayAlmacen() {
  return typeof indexedDB !== 'undefined' && indexedDB !== null;
}

const _pedido = req => new Promise((resolver, rechazar) => {
  req.onsuccess = () => resolver(req.result);
  req.onerror = () => rechazar(req.error);
});

function _abrir() {
  if (!hayAlmacen()) return Promise.reject(new ErrorAdjunto('sin-almacen'));
  _abierta ??= new Promise((resolver, rechazar) => {
    let req;
    try {
      req = indexedDB.open(BASE_ADJUNTOS, _VERSION);
    } catch {
      rechazar(new ErrorAdjunto('sin-almacen'));
      return;
    }
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(_FICHAS)) db.createObjectStore(_FICHAS, { keyPath: 'id' });
      if (!db.objectStoreNames.contains(_ARCHIVOS)) db.createObjectStore(_ARCHIVOS, { keyPath: 'id' });
    };
    req.onsuccess = () => {
      const db = req.result;
      // Otra pestaña (o "Borrar todos mis datos") necesita la base: se suelta.
      db.onversionchange = () => { db.close(); _abierta = null; };
      db.onclose = () => { _abierta = null; };
      resolver(db);
    };
    req.onerror = () => rechazar(new ErrorAdjunto('sin-almacen', String(req.error?.message ?? '')));
  });
  _abierta.catch(() => { _abierta = null; });
  return _abierta;
}

/** Una transacción: resuelve cuando quedó escrita, no antes. */
async function _transaccion(almacenes, modo, trabajo) {
  const db = await _abrir();
  return new Promise((resolver, rechazar) => {
    let tx;
    try {
      tx = db.transaction(almacenes, modo);
    } catch (e) {
      rechazar(new ErrorAdjunto('falla', String(e?.message ?? '')));
      return;
    }
    let resultado;
    Promise.resolve(trabajo(tx)).then((r) => { resultado = r; }, () => {});
    tx.oncomplete = () => resolver(resultado);
    const fallo = () => {
      const nombre = tx.error?.name ?? '';
      rechazar(new ErrorAdjunto(nombre === 'QuotaExceededError' ? 'lleno' : 'falla', String(tx.error?.message ?? '')));
    };
    tx.onerror = fallo;
    tx.onabort = fallo;
  });
}

/**
 * Guarda un documento. La ficha y el archivo van en la misma transacción:
 * o quedan los dos o ninguno. `ficha.id` se respeta si viene: el gasto que
 * se registra desde un recibo ya lleva ese id antes de que el archivo
 * termine de guardarse (ADR 232 D6).
 * @param {{ ficha: Partial<FichaAdjunto>, archivo: Blob, vista?: string|null }} d
 * @returns {Promise<FichaAdjunto>} la ficha guardada, con su id.
 */
export async function guardarAdjunto({ ficha, archivo, vista = null }) {
  const lista = fichaNueva(
    { ...ficha, mime: ficha?.mime || archivo?.type, bytes: archivo?.size },
    ficha?.id ? { id: ficha.id } : {},
  );
  const motivo = motivoParaNoGuardar(lista);
  if (motivo) throw new ErrorAdjunto(motivo);
  await _transaccion([_FICHAS, _ARCHIVOS], 'readwrite', (tx) => {
    tx.objectStore(_FICHAS).put(lista);
    tx.objectStore(_ARCHIVOS).put({ id: lista.id, archivo, vista: vista || null });
  });
  return lista;
}

/**
 * Las fichas guardadas, de la más nueva a la más vieja. Sin almacén, ninguna.
 * @returns {Promise<FichaAdjunto[]>}
 */
export async function listarAdjuntos() {
  if (!hayAlmacen()) return [];
  const fichas = await _transaccion([_FICHAS], 'readonly', tx => _pedido(tx.objectStore(_FICHAS).getAll()));
  return ordenarFichas(fichas);
}

/**
 * Un documento con su archivo, o null si ya no está.
 * @param {string} id
 * @returns {Promise<{ ficha: FichaAdjunto, archivo: Blob, vista: string|null }|null>}
 */
export async function leerAdjunto(id) {
  if (!id) return null;
  const [ficha, guardado] = await _transaccion([_FICHAS, _ARCHIVOS], 'readonly', tx => Promise.all([
    _pedido(tx.objectStore(_FICHAS).get(id)),
    _pedido(tx.objectStore(_ARCHIVOS).get(id)),
  ]));
  if (!ficha || !guardado?.archivo) return null;
  return { ficha, archivo: guardado.archivo, vista: guardado.vista ?? null };
}

/**
 * Une un documento al movimiento que se registró con él (ADR 232 D6).
 * @param {string} id
 * @param {{ coleccion: string, id: string }} movimiento
 * @returns {Promise<boolean>} false si el documento ya no está.
 */
export async function vincularAdjunto(id, movimiento) {
  if (!id || !movimiento?.coleccion || !movimiento?.id) return false;
  // El put va dentro del mismo evento del get: la transacción sigue viva.
  return _transaccion([_FICHAS], 'readwrite', tx => new Promise((resolver) => {
    const almacen = tx.objectStore(_FICHAS);
    const req = almacen.get(id);
    req.onsuccess = () => {
      if (!req.result) { resolver(false); return; }
      almacen.put({ ...req.result, movimiento: { coleccion: String(movimiento.coleccion), id: String(movimiento.id) } });
      resolver(true);
    };
  }));
}

/**
 * Borra un documento: su ficha y su archivo.
 * @param {string} id
 * @returns {Promise<void>}
 */
export async function borrarAdjunto(id) {
  if (!id) return;
  await _transaccion([_FICHAS, _ARCHIVOS], 'readwrite', (tx) => {
    tx.objectStore(_FICHAS).delete(id);
    tx.objectStore(_ARCHIVOS).delete(id);
  });
}

/**
 * Borra la base entera ("Borrar todos mis datos"). Nunca falla ni se queda
 * esperando: si otra pestaña la tiene abierta, el navegador la borra cuando
 * esa pestaña la suelta, y esto responde al cumplirse `espera`.
 * @param {{ espera?: number }} [o]
 * @returns {Promise<boolean>} true si quedó borrada.
 */
export function borrarBaseAdjuntos({ espera = 2000 } = {}) {
  if (!hayAlmacen()) return Promise.resolve(false);
  const abierta = _abierta;
  _abierta = null;
  abierta?.then(db => db.close(), () => {});
  return new Promise((resolver) => {
    let listo = false;
    const fin = (v) => {
      if (listo) return;
      listo = true;
      clearTimeout(reloj);
      resolver(v);
    };
    const reloj = setTimeout(() => fin(false), espera);
    try {
      const req = indexedDB.deleteDatabase(BASE_ADJUNTOS);
      req.onsuccess = () => fin(true);
      req.onerror = () => fin(false);
    } catch {
      fin(false);
    }
  });
}
