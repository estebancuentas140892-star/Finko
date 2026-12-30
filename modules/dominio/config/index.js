/**
 * config/index.js - API pública del panel de configuración.
 *
 * Responsabilidades:
 * - Renderizar el panel en #panel-config.
 * - Gestionar: edición de perfil, exportar datos, importar datos, reset.
 * - No usa EventBus (las mutaciones se manejan directamente aquí).
 */

import { descargarCSV, entregarArchivo } from '../../infra/csv.js';
import { vencimientosParaCalendario, generarICS, nombreArchivoICS, HORA_AVISO } from '../../infra/calendario-ics.js';
import { montosOcultos } from '../../infra/privacidad.js';
import { esIOS } from '../../ui/install-prompt.js';
import { S, EventBus } from '../../core/state.js';
import { save, restaurarBlob, borrarTodo } from '../../core/storage.js';
import { borrarBaseAdjuntos } from '../../infra/adjuntos.js';
import { registrarAccion } from '../../ui/actions.js';
import { renderSmart, renderAll } from '../../infra/render.js';
import { announce } from '../../infra/a11y.js';
import { hoy } from '../../infra/utils.js';
import { APP_VERSION } from '../../core/constants.js';
import { confirmar } from '../../ui/confirm.js';
import { pedirPermiso } from '../../infra/notificaciones.js';
import { LABEL_SECCION_AVISO } from '../../infra/avisos.js';
import { PERSISTENCIA, estadoPersistencia, solicitarPersistencia } from '../../infra/persistencia.js';
import { ACTUALIZACION, versionInstalada, buscarActualizacion, repararArchivos } from '../../infra/actualizacion.js';
import { versionNuevaLista } from '../../ui/sw-aviso.js';
import {
  cifradoDisponible, cifrarRespaldo, descifrarRespaldo, esRespaldoCifrado,
} from '../../infra/cripto-respaldo.js';
import { pedirContrasenaRespaldo } from '../../ui/contrasena-respaldo.js';
import { abrirModal } from '../../ui/modales.js';
import { renderPanelConfig, renderModalFiscal, desdeMiles, textoUltimoRespaldo, lineaCopia, alternarFila, htmlResumenBorrado, htmlValoresAlDia } from './view.js';
import { documentoLegalPorId, cargarDocumentoLegal, htmlPorPreguntas } from './legal.js';
import { validarPin, crearBloqueo, verificarPin, limpiarFallos, candadoActivo } from './bloqueo.js';
import { confirmarPin } from '../../ui/bloqueo-acceso.js';
import { mostrarErroresForm } from '../../infra/form-errors.js';
import { mostrarToast } from '../../ui/toast.js';
import { hayNinos } from '../../infra/perfiles.js';
import { elegirNivel, datosNivel } from '../../infra/nivel.js';
import { gastosACSV } from '../export/logic.js';
import { initFamilia } from './familia.js';
import { initCategorias } from './categorias.js';
import { initNube } from './nube.js';
import { leerSesion } from '../../infra/nube.js';
import { resumenParaBorrar, PALABRA_BORRAR_TODO } from './borrado.js';

// ── CONFIRMACIÓN VISIBLE DE GUARDADO (R14/R15) ───────────────────
//
// Los tres formularios guardaban, re-renderizaban el panel entero y
// terminaban en `announce()`, que escribe en una live region `sr-only`: el
// usuario vidente no veía nada y encima perdía el foco y la posición de
// scroll. Ahora el chip verde del propio bloque se enciende unos segundos y
// el panel no se vuelve a pintar: los campos ya muestran lo que se guardó.

/** Milisegundos que el chip "Guardado" queda visible. */
const _MS_CONFIRMACION = 3000;

/** @type {Map<string, number>} id del chip → temporizador que lo apaga. */
const _confirmaciones = new Map();

/**
 * Enciende el chip "Guardado" del bloque recién persistido.
 * @param {string} id - id del `<span class="chip chip-success">` del bloque.
 */
function _confirmarGuardado(id) {
  const chip = document.getElementById(id);
  if (!chip) return;
  chip.hidden = false;
  clearTimeout(_confirmaciones.get(id));
  _confirmaciones.set(id, setTimeout(() => { chip.hidden = true; }, _MS_CONFIRMACION));
}

// ── HANDLERS DE ACCIÓN ───────────────────────────────────────────

async function _exportarDatos() {
  await _descargarRespaldo();
}

/**
 * Descarga el respaldo completo (`finko-backup-<fecha>.json`, o el cifrado si
 * la persona lo activó, CFG.4c) y sella `ultimoRespaldoISO`.
 *
 * Etapa 1 ([ADR 226](../../../docs/DECISIONS/226-proteger-y-arrancar-bien.md) D1):
 * "Borrar todos mis datos" lo llama antes de borrar, con el PIN ya pedido.
 *
 * @param {{ pedirPin?: boolean }} [opciones] `pedirPin: false` cuando quien
 *   llama ya confirmó el PIN.
 * @returns {Promise<boolean>} true si el archivo salió.
 */
async function _descargarRespaldo(opciones) {
  return (await _crearRespaldo(opciones)).como === 'lista';
}

/**
 * "Guardar una copia" del teléfono (ADR 274): la contraseña ya viene de su
 * hoja. En iPhone el archivo sale por "Compartir", que es donde se elige el
 * lugar; en los demás se descarga.
 *
 * @param {string|null} contrasena
 */
export const guardarCopia = (contrasena) => _crearRespaldo({ compartir: esIOS(), contrasena });

/**
 * Crea el archivo y lo entrega.
 *
 * @param {{ pedirPin?: boolean, compartir?: boolean, contrasena?: string|null }} [opciones]
 *   Sin `contrasena`, se pide si la persona activó el cifrado (CFG.4c).
 * @returns {Promise<{ como: 'lista'|'cancelada'|'fallo', json?: string, nombre?: string }>}
 */
async function _crearRespaldo({ pedirPin = true, compartir = false, contrasena } = {}) {
  if (pedirPin && !(await confirmarPin())) return { como: 'cancelada' };

  // Cifrado opcional (CFG.4c, ADR 043 D2.3). El PIN de arriba autoriza la
  // acción dentro de la app; esta contraseña abre el archivo. Son secretos
  // distintos y se piden por separado, en ese orden.
  let clave = contrasena ?? null;
  if (contrasena === undefined && S.config?.respaldoCifrado === true && cifradoDisponible()) {
    clave = await pedirContrasenaRespaldo({ modo: 'crear' });
    if (clave === null) return { como: 'cancelada' }; // no se exporta nada.
  }

  try {
    const fecha = hoy();
    // El archivo lleva su propia fecha: al recuperarlo se dice de cuándo es.
    const plano = JSON.stringify({ ...S, config: { ...S.config, ultimoRespaldoISO: fecha } }, null, 2);
    const json  = clave === null ? plano : await cifrarRespaldo(plano, clave);
    // El nombre distingue los dos archivos: restaurar el que no era pide la
    // contraseña equivocada y confunde justo cuando el usuario tiene prisa.
    const nombre = clave === null
      ? `finko-backup-${fecha}.json`
      : `finko-backup-cifrado-${fecha}.json`;
    const envio = compartir ? await enviarCopia({ json, nombre }) : 'no';
    if (envio === 'cancelada') return { como: 'cancelada' };
    if (envio === 'no') _bajarRespaldo(json, nombre);
    _sellarRespaldo(fecha);
    announce('Datos exportados correctamente.');
    return { como: 'lista', json, nombre };
  } catch (err) {
    console.error('[config] exportarDatos falló:', err);
    // La hoja del teléfono dice su error en la pantalla.
    if (contrasena === undefined) announce('No se pudo exportar. Intenta de nuevo.', 'assertive');
    return { como: 'fallo' };
  }
}

/**
 * Sello del último respaldo (CFG.4b, ADR 043 D2.2). Solo el respaldo completo
 * lo actualiza: exportar gastos a CSV no cuenta, es parcial.
 */
function _sellarRespaldo(fecha) {
  if (!S.config || typeof S.config !== 'object') S.config = {};
  S.config.ultimoRespaldoISO = fecha;
  save();
  const sello = document.getElementById('config-ultimo-respaldo');
  if (!sello) return;
  const fila = sello.closest('.config-accion');
  sello.textContent = fila ? lineaCopia(fecha).texto : textoUltimoRespaldo(fecha).replace(/\.$/, '');
  // ADR 267: en el teléfono la línea de "Guardar una copia" deja de avisar.
  const linea = sello.closest('.config-fila__estado--aviso');
  if (linea) {
    linea.classList.remove('config-fila__estado--aviso');
    linea.querySelector(':scope > .icon')?.remove();
  }
}

function _bajarRespaldo(json, nombre) {
  const url = URL.createObjectURL(new Blob([json], { type: 'application/json' }));
  const a   = document.createElement('a');
  a.href     = url;
  a.download = nombre;
  a.click();
  URL.revokeObjectURL(url);
}

/**
 * El archivo como lo acepta el menú de compartir de este teléfono. Chrome en
 * Android no comparte `.json` y sí `.txt`: el contenido es el mismo, y
 * "Recuperar tus datos" lee los dos.
 *
 * @returns {File|null} null: este teléfono no comparte archivos.
 */
function _archivoParaEnviar({ json, nombre }) {
  if (typeof globalThis.File !== 'function' || typeof navigator.share !== 'function') return null;
  return [[nombre, 'application/json'], [nombre.replace(/json$/, 'txt'), 'text/plain']]
    .map(([n, type]) => new globalThis.File([json], n, { type }))
    .find(archivo => navigator.canShare?.({ files: [archivo] })) ?? null;
}

export const puedeEnviarCopia = (copia) => _archivoParaEnviar(copia) !== null;

/**
 * Abre el menú de compartir con la copia: correo, nube o la app que se use.
 * @returns {Promise<'enviada'|'cancelada'|'no'>} "no": este teléfono no pudo.
 */
export async function enviarCopia(copia) {
  const archivo = _archivoParaEnviar(copia);
  if (!archivo) return 'no';
  try {
    await navigator.share({ files: [archivo], title: 'Copia de Finko' });
    return 'enviada';
  } catch (err) {
    // Cerró el menú. Cualquier otra cosa (el PIN gastó el toque) no se pudo.
    return err?.name === 'AbortError' ? 'cancelada' : 'no';
  }
}

/**
 * Lee el archivo que la persona escogió, sin tocar sus datos (ADR 274 D4).
 * @param {File} archivo
 * @returns {Promise<{ texto: string, cifrada: boolean, fecha: string }|null>} null: no es una copia de Finko.
 */
export async function leerCopia(archivo) {
  const texto = await archivo.text();
  const cifrada = esRespaldoCifrado(texto);
  const datos = cifrada ? null : _datosDeCopia(texto);
  if (!cifrada && !datos) return null;
  const fecha = datos?.config?.ultimoRespaldoISO ?? /\d{4}-\d{2}-\d{2}/.exec(archivo.name)?.[0] ?? '';
  return { texto, cifrada, fecha };
}

/** El contenido de una copia, o null si el archivo es otra cosa. */
function _datosDeCopia(texto) {
  try {
    const datos = JSON.parse(texto);
    return Array.isArray(datos?.cuentas) && Array.isArray(datos?.gastos) ? datos : null;
  } catch {
    return null;
  }
}

/**
 * Reemplaza los datos de este teléfono por los de la copia. Quien llama recarga.
 * @param {{ texto: string, cifrada: boolean }} copia
 * @param {string} contrasena
 * @returns {Promise<'ok'|'clave'|'danada'|'cancelada'|'espacio'>}
 */
export async function recuperarCopia({ texto, cifrada }, contrasena) {
  let contenido = texto;
  if (cifrada) {
    const r = await descifrarRespaldo(texto, contrasena);
    if (!r.ok) return r.motivo === 'contrasena-incorrecta' ? 'clave' : 'danada';
    contenido = r.json;
  }
  if (!_datosDeCopia(contenido)) return 'danada';
  if (!(await confirmarPin())) return 'cancelada';
  return restaurarBlob(contenido) === 'ok' ? 'ok' : 'espacio';
}

/**
 * Abre el selector de archivo del importador de respaldo (B5/R17). El input
 * vive con `hidden`, que sí lo saca del orden de foco y del árbol de
 * accesibilidad; antes era un `<input class="sr-only" aria-hidden="true">`
 * dentro de un `<label class="btn">`: recibía foco estando marcado
 * aria-hidden, justo lo que señala la regla axe `aria-hidden-focus`.
 */
function _abrirImportadorDatos() {
  document.getElementById('config-importar-json')?.click();
}

/** @param {HTMLElement} el - el <input type="file"> */
async function _importarDatos(el) {
  const file = el.files?.[0];
  if (!file) return;

  const ok = await confirmar({
    titulo:         'Importar datos',
    mensaje:        `¿Importar datos desde "${file.name}"? Esto reemplazará TODA tu información actual.`,
    confirmarTexto: 'Importar',
    peligroso:      true,
  });
  if (!ok) {
    el.value = '';
    return;
  }

  const okPin = await confirmarPin();
  if (!okPin) {
    el.value = '';
    return;
  }

  const reader = new FileReader();
  reader.onload = async (e) => {
    const texto = e.target.result;

    // Detección transparente (CFG.4c, ADR 043 D2.3): el usuario no elige
    // "importar cifrado" en ningún lado; lo dice el archivo. Un respaldo en
    // claro sigue el camino de siempre sin pedir nada.
    let contenido = texto;
    if (esRespaldoCifrado(texto)) {
      const plano = await _descifrarConContrasena(texto);
      if (plano === null) { el.value = ''; return; } // canceló o no acertó.
      contenido = plano;
    }

    const resultado = restaurarBlob(contenido);

    if (resultado === 'ok') {
      announce('Datos importados. Recargando…');
      setTimeout(() => location.reload(), 800);
      return;
    }

    // 'error-escritura' (cupo lleno) no se anuncia acá: `restaurarBlob()` ya
    // emitió `storage:error` y el listener de abajo lo anuncia y repinta el
    // panel con el aviso persistente. Dos mensajes en la misma live region se
    // pisarían entre ellos.
    if (resultado === 'json-invalido') {
      announce('El archivo no es un JSON válido de Finko.', 'assertive');
    }
    el.value = '';
  };
  reader.readAsText(file);
}

/**
 * Pide la contraseña y descifra, dejando reintentar sin cerrar el modal.
 *
 * El error de contraseña se resuelve **dentro** del modal (`verificar`) en vez
 * de cerrarlo y volver a abrirlo: escribir mal una contraseña larga es lo
 * normal, y reabrir el diálogo perdería el foco y el contexto en cada intento.
 *
 * @param {string} texto Contenido crudo del archivo cifrado.
 * @returns {Promise<string|null>} El JSON en claro, o null si canceló.
 */
async function _descifrarConContrasena(texto) {
  let plano = null;

  await pedirContrasenaRespaldo({
    modo: 'abrir',
    verificar: async (contrasena) => {
      const r = await descifrarRespaldo(texto, contrasena);
      if (r.ok) { plano = r.json; return null; }
      return r.motivo === 'contrasena-incorrecta'
        ? 'Esa contraseña no abre este archivo.'
        : 'El archivo está dañado o no es un respaldo de Finko.';
    },
  });

  return plano;
}

// ── BORRADO AUTOMÁTICO DEL NAVEGADOR (CFG.4a, ADR 043 D2.1) ──────
//
// El bloque nace `hidden` en `view.js` porque el estado llega por promesa.
// Estos dos handlers son toda su vida: uno lo pinta al abrir el panel, el otro
// pide la protección y vuelve a pintarlo con lo que el navegador respondió.

/** Copy de cada estado. Sin promesas que la API no cumple (ADR 043, "lo que NO resuelve"). */
const _COPY_PERSISTENCIA = Object.freeze({
  [PERSISTENCIA.CONCEDIDA]:
    'Este navegador ya no borra los datos de Finko por su cuenta para liberar espacio. Aun así guarda un respaldo: esto no te cubre si pierdes el dispositivo.',
  [PERSISTENCIA.NO_CONCEDIDA]:
    'Si este dispositivo se queda sin espacio, el navegador puede borrar los datos de Finko sin avisarte. Puedes pedirle que no lo haga.',
  [PERSISTENCIA.NO_SOPORTADO]:
    'Este navegador no permite pedir esa protección. El respaldo es tu única red: guárdalo de vez en cuando.',
});

/**
 * Pinta el bloque con el estado real. Se llama al inyectar el panel y otra vez
 * después de pedir la protección.
 *
 * Toca solo el texto y los dos `hidden`: no re-renderiza el panel, mismo
 * criterio que el chip de guardado. Un re-render acá cerraría el `<details>` de
 * Impuestos y perdería el scroll por un párrafo que cambia.
 */
async function _pintarPersistencia() {
  const bloque = document.getElementById('config-persistencia');
  if (!bloque) return;

  const estado = await estadoPersistencia();
  const texto  = document.getElementById('config-persistencia-estado');
  const boton  = document.getElementById('config-persistencia-btn');

  if (texto) texto.textContent = _COPY_PERSISTENCIA[estado] ?? '';
  // El botón solo existe cuando hay algo que pedir: concedida no se re-pide y
  // no-soportado no tiene a quién pedirle.
  if (boton) boton.hidden = estado !== PERSISTENCIA.NO_CONCEDIDA;
  bloque.hidden = false;
}

/**
 * Repinta el panel entero **y lo vuelve a cablear**. Es lo que tienen que usar
 * los interruptores, no `renderPanelConfig()` a secas.
 *
 * `renderPanelConfig()` reemplaza el `innerHTML` de `#panel-config`, así que se
 * lleva con él los listeners que `_inyectarPanel()` había puesto sobre nodos
 * concretos: el `change` del `<input type="file">` que importa el respaldo y
 * los `submit` del perfil y de los tres formularios del candado. Las acciones
 * con `data-action` sobreviven porque están delegadas en `actions.js`; estas
 * cuatro no. Desde CFG.4a se sumó un tercer efecto: el bloque de persistencia
 * volvía a quedar `hidden` y vacío, porque su estado no vive en `S`.
 *
 * Los cuatro interruptores llamaban a `renderPanelConfig()` directo, así que
 * tocar cualquiera de ellos dejaba "Restaurar desde un respaldo" sin efecto
 * hasta salir de Ajustes y volver a entrar (CFG.4c).
 */
function _repintarPanel() {
  _inyectarPanel();
}

/**
 * Pide la protección. Quien decide es el navegador (Chromium la concede sin
 * preguntar, Firefox abre un permiso), así que nunca se anuncia éxito por haber
 * llamado: se anuncia lo que devolvió.
 */
async function _protegerDatos() {
  const estado = await solicitarPersistencia();
  await _pintarPersistencia();

  if (estado === PERSISTENCIA.CONCEDIDA) {
    mostrarToast({
      titulo:  'Datos protegidos',
      detalle: 'El navegador ya no los borra para liberar espacio.',
    });
    announce('Tus datos quedaron protegidos del borrado automático.');
    return;
  }

  // Un "no" del navegador no es un error de la app y no se puede forzar: el
  // botón queda visible para reintentar y el mensaje dice qué sí sirve.
  announce('El navegador no concedió la protección. Guarda un respaldo para no depender de eso.', 'assertive');
}

async function _activarNotificaciones() {
  const resultado = await pedirPermiso();
  if (resultado === 'granted') {
    if (!S.config) S.config = {};
    S.config.notificaciones = true;
    save();
    _repintarPanel();
    announce('Recordatorios activados. Recibirás una alerta al abrir Finko si tienes compromisos próximos.');
  } else if (resultado === 'denied') {
    announce('El navegador bloqueó las notificaciones. Habilita el permiso desde la configuración del navegador.', 'assertive');
  } else {
    announce('No se pudo activar los recordatorios en este momento.', 'assertive');
  }
}

/** @param {HTMLElement} el - el <input type="checkbox"> */
function _toggleNotificaciones(el) {
  if (!S.config) S.config = {};
  S.config.notificaciones = el.checked;
  save();
  _repintarPanel();
  announce(el.checked ? 'Recordatorios activados.' : 'Recordatorios desactivados.');
}

/**
 * Interruptor por sección de aviso (CFG.3c, ADR 066 nota 2026-08-13).
 * @param {HTMLElement} el - el <input type="checkbox"> con data-seccion.
 */
function _toggleAvisoSeccion(el) {
  const seccion = el.dataset.seccion;
  if (!seccion) return;
  if (!S.config) S.config = {};
  if (!S.config.avisosPorSeccion) S.config.avisosPorSeccion = {};
  S.config.avisosPorSeccion[seccion] = el.checked;
  save();
  _repintarPanel();
  const label = LABEL_SECCION_AVISO[seccion] ?? seccion;
  announce(`Avisos de ${label} ${el.checked ? 'activados' : 'desactivados'}.`);
}

/**
 * Interruptor de respaldo cifrado (CFG.4c, ADR 043 D2.3). Solo guarda la
 * preferencia: la contraseña se pide al exportar y **nunca** se persiste.
 * @param {HTMLElement} el - el <input type="checkbox">
 */
function _toggleRespaldoCifrado(el) {
  if (!S.config) S.config = {};
  S.config.respaldoCifrado = el.checked;
  save();
  _repintarPanel();
  announce(el.checked
    ? 'El respaldo se va a cifrar con la contraseña que elijas al guardarlo.'
    : 'El respaldo se va a guardar sin contraseña.');
}

/**
 * CEN.1 (ADR 221): "Mostrar centavos". Todo el dinero de la app se repinta
 * con o sin ellos.
 * @param {HTMLElement} el - el <input type="checkbox">
 */
function _toggleCentavos(el) {
  if (!S.config) S.config = {};
  S.config.centavos = el.checked;
  // Lo escogió: el teclado ya no lo enciende solo (ADR 387 D5).
  S.config.centavosElegido = true;
  save();
  renderAll();
  _repintarPanel();
  announce(el.checked ? 'Ahora ves y escribes centavos.' : 'Ahora los valores van redondeados.');
}

/**
 * ADR 387 D3: escribir los valores y los nombres con el teclado del teléfono.
 * @param {HTMLElement} el - el <input type="checkbox">
 */
function _toggleTeclado(el) {
  S.config.tecladoTelefono = el.checked;
  save();
  _repintarPanel();
  announce(el.checked ? 'Ahora escribes con el teclado de tu celular.' : 'Ahora escribes con el teclado de Finko.');
}

/**
 * ADR 267: el lápiz de la tarjeta de arriba abre la mini-hoja del nombre, la
 * que `ui/captura-telefono.js` arma con el formulario del perfil. Si todavía
 * no está armada, el foco va al campo.
 */
function _editarNombre() {
  const fila = document.querySelector('#form-perfil .ajustes-lista .recibo__fila');
  if (fila) fila.click();
  else document.getElementById('config-nombre')?.focus();
}

/**
 * NIV.1 (ADR 230 D4): "Cómo ves Finko". Toda la app se repinta con el nivel
 * nuevo; el foco vuelve al radio elegido, que el repintado recrea.
 * @param {HTMLInputElement} el - el radio del nivel
 */
function _elegirNivel(el) {
  const nivel = el?.value ?? '';
  if (!elegirNivel(nivel)) return;
  renderAll();
  _repintarPanel();
  document.querySelector(`#panel-config [data-action="config-nivel"][value="${nivel}"]`)?.focus();
  announce(`Ahora ves Finko en nivel ${datosNivel(nivel).nombre}.`);
}

/**
 * INT.1 (ADR 223): consultar o no servicios externos. Apagado, ninguna
 * fuente sale a la red (`infra/fuentes.js`) y lo guardado sigue sirviendo.
 * @param {HTMLElement} el - el <input type="checkbox">
 */
function _toggleServiciosExternos(el) {
  if (!S.config) S.config = {};
  S.config.serviciosExternos = el.checked;
  save();
  _repintarPanel();
  announce(el.checked
    ? 'Finko consultará la tasa del día cuando la necesite.'
    : 'Finko ya no consulta tasas en internet. Usará la última guardada o la que escribas.');
}

/**
 * MEJ.6 (ADR 237): lleva los pagos al calendario del teléfono. Con el ojo o el
 * candado puestos, los eventos no llevan el valor (D4). En iPhone el archivo
 * sale por "Compartir", que ofrece Calendario y Guardar en Archivos; en el
 * resto, se descarga como el respaldo (D5).
 */
async function _llevarAlCalendario() {
  const vencimientos = vencimientosParaCalendario(S.compromisos ?? []);
  if (vencimientos.length === 0) {
    mostrarToast({ titulo: 'No hay pagos por recordar', detalle: 'Agrega un gasto fijo o una deuda y vuelve aquí.' });
    announce('No tienes gastos fijos ni deudas con fecha de pago.', 'assertive');
    return;
  }
  const avisoDias = Number(document.getElementById('config-calendario-aviso')?.value ?? 1);
  const hora      = document.getElementById('config-calendario-hora')?.value || HORA_AVISO;
  const conMonto  = !candadoActivo(S.config?.bloqueo) && !montosOcultos('dash');
  const texto     = generarICS(vencimientos, { hora, avisoDias, conMonto });
  const nombre    = nombreArchivoICS(hoy());

  try {
    const como = await entregarArchivo(nombre, texto, 'text/calendar;charset=utf-8', { titulo: 'Pagos de Finko', compartir: esIOS() });
    if (como === 'cancelado') return; // cerró la hoja: no pasó nada.
    mostrarToast(como === 'compartido'
      ? { titulo: 'Archivo listo', detalle: 'Si lo guardaste en Archivos, tócalo allí y elige Agregar todo.' }
      : { titulo: 'Archivo descargado', detalle: 'Ábrelo y elige agregar los eventos a tu calendario.' });
    announce(`${vencimientos.length} pagos listos para tu calendario.`);
  } catch (err) {
    console.error('[config] llevarAlCalendario falló:', err);
    announce('No se pudo crear el archivo del calendario. Intenta de nuevo.', 'assertive');
  }
}

/**
 * Abre el modal genérico "Centro Legal" con el documento pedido (LEG.1).
 * Muestra un estado de carga mientras `fetch` trae el `.md` (mismo origen;
 * el service worker lo sirve desde cache si el dispositivo está offline),
 * lo convierte con `htmlPorPreguntas` y lo pinta. Si falla, un mensaje corto invita
 * a reintentar en vez de dejar el modal en blanco.
 * @param {string} id - id del catálogo `DOCUMENTOS_LEGALES`.
 */
async function _mostrarDocumentoLegal(id) {
  const doc = documentoLegalPorId(id);
  const overlay = document.getElementById('modal-legal');
  const body    = document.getElementById('modal-legal-body');
  const titulo  = document.getElementById('modal-legal-title');
  if (!doc || !overlay || !body) return;

  titulo.textContent = doc.titulo;
  body.innerHTML = '<p class="form-hint form-hint--muted">Cargando…</p>';
  abrirModal(overlay);

  try {
    const md = await cargarDocumentoLegal(doc);
    body.innerHTML = htmlPorPreguntas(md);
    body.parentElement.scrollTop = 0;
  } catch (err) {
    console.error('[config] cargarDocumentoLegal falló:', err);
    body.innerHTML = '<p class="form-hint form-hint--muted">No se pudo cargar este documento. Intenta de nuevo.</p>';
  }
}

// ── ASISTENTE FISCAL (CFG.2c, ADR 050 D1) ────────────────────────

/**
 * Cablea los dos formularios del asistente fiscal dentro del nodo que los
 * contiene. Mismo contrato de guardado que tenían montados en Ajustes: cada
 * uno persiste, enciende su propio chip y no cierra el modal (el usuario
 * puede llenar los dos sin que el primero le tape el segundo).
 * @param {HTMLElement} root - `#modal-fiscal-body`, ya con el HTML inyectado.
 */
function _wireFormularioFiscal(root) {
  // Guardar perfil fiscal (K.2).
  root.querySelector('#form-perfil-fiscal')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const datos = Object.fromEntries(new FormData(e.target));
    if (!S.config) S.config = {};
    if (typeof S.config.perfilFiscal !== 'object' || S.config.perfilFiscal === null) {
      S.config.perfilFiscal = {};
    }
    S.config.perfilFiscal.ivaResponsable       = datos.ivaResponsable      === 'on';
    S.config.perfilFiscal.obligadoContabilidad = datos.obligadoContabilidad === 'on';
    S.config.perfilFiscal.declaranteObligado   = datos.declaranteObligado   === 'on';
    save();
    _confirmarGuardado('config-fiscal-ok');
    announce('Perfil fiscal guardado.');
  });

  // Guardar datos de renta manuales del año (K.4).
  root.querySelector('#form-datos-fiscales')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const anio  = Number(hoy().slice(0, 4));
    const datos = Object.fromEntries(new FormData(e.target));
    if (!S.config) S.config = {};
    if (typeof S.config.datosFiscales !== 'object' || S.config.datosFiscales === null
        || Array.isArray(S.config.datosFiscales)) {
      S.config.datosFiscales = {};
    }
    // Solo guardamos los campos efectivamente registrados (vacío = no provisto).
    // Los campos son `type="text"` con separador de miles (B4): `desdeMiles`
    // devuelve null cuando no quedó ningún dígito escrito.
    const entrada = {};
    for (const campo of ['ingresosBrutos', 'consumosTC', 'consignaciones']) {
      const n = desdeMiles(datos[campo]);
      if (n !== null && Number.isFinite(n) && n >= 0) entrada[campo] = n;
    }
    if (Object.keys(entrada).length > 0) {
      S.config.datosFiscales[anio] = entrada;
    } else {
      delete S.config.datosFiscales[anio];
    }
    save();
    _confirmarGuardado('config-renta-ok');
    announce('Datos de renta guardados.');
  });

  // El separador de miles mientras se escribe lo pone `ui/miles.js` (ADR 120).
}

/**
 * Abre el asistente fiscal (botón "Completar perfil fiscal"). El HTML de los
 * dos formularios se inyecta recién acá, no en `renderPanelConfig()`: es la
 * ejecución de D1 del ADR 050, lo fiscal deja de ocupar Ajustes en reposo.
 */
function _abrirPerfilFiscal() {
  const overlay = document.getElementById('modal-fiscal');
  const body    = document.getElementById('modal-fiscal-body');
  if (!overlay || !body) return;
  body.innerHTML = renderModalFiscal();
  _wireFormularioFiscal(body);
  abrirModal(overlay);
}

/** Delegación de clicks dentro del visor: enlaces `[texto](otro.md)` cambian de documento sin cerrar el modal. */
function _wireLegalLinks() {
  const body = document.getElementById('modal-legal-body');
  // Al abrir una se cierra la de arriba, y la nueva podía quedar fuera de la vista.
  body?.addEventListener('toggle', (e) => {
    if (e.target.open && e.target.getBoundingClientRect().top < body.parentElement.getBoundingClientRect().top) e.target.scrollIntoView({ block: 'start' });
  }, true);
  body?.addEventListener('click', (e) => {
    const link = e.target.closest('[data-doc-link]');
    if (!link) return;
    e.preventDefault();
    _mostrarDocumentoLegal(link.dataset.docLink);
  });
}

async function _resetearApp() {
  // ADR 226 D1 (amplía el ADR 136 D3): lo que se va, contado; un respaldo
  // que se descarga solo antes de borrar (la casilla viene marcada); la
  // palabra ELIMINAR; y el PIN si hay candado. Con la nube activa, la hoja
  // dice que la copia de allá no se borra.
  const aqui = window.matchMedia?.('(max-width: 1023.98px)').matches === true ? 'este teléfono' : 'este dispositivo';
  const conNube = leerSesion() !== null;
  const respaldo = { texto: 'Descargar un respaldo antes de borrar', marcada: true };
  const ok = await confirmar({
    titulo:         '¿Borrar todos tus datos?',
    mensaje:        `Se borra todo lo tuyo de ${aqui} y no se puede deshacer.${conNube
      ? ' Tu copia en la nube no se borra: para eso usa «Borrar de la nube» en Copia en la nube.' : ''}`,
    tarjeta:        htmlResumenBorrado(resumenParaBorrar(S)),
    confirmarTexto: 'Borrar todo',
    peligroso:      true,
    icono:          'trash',
    apilado:        true,
    palabra:        PALABRA_BORRAR_TODO,
    casilla:        respaldo,
  });
  if (ok !== true) return;
  const okPin = await confirmarPin({ mensaje: 'Escribe tu PIN para borrar todos tus datos.' });
  if (!okPin) return;
  if (respaldo.marcada && !(await _descargarRespaldo({ pedirPin: false }))) {
    announce('No se borró nada: el respaldo no se pudo descargar.', 'assertive');
    return;
  }
  borrarTodo();
  announce('App reseteada. Recargando…');
  // Los documentos guardados viven en su propia base (ADR 228 D10): se van también.
  borrarBaseAdjuntos().finally(() => setTimeout(() => location.reload(), 800));
}

// ── INIT ─────────────────────────────────────────────────────────

function _inyectarPanel() {
  renderPanelConfig();

  const panel = document.getElementById('panel-config');
  if (!panel) return;

  // Guardar perfil.
  panel.querySelector('#form-perfil')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const datos  = Object.fromEntries(new FormData(e.target));
    const nombre = datos.nombre?.trim();

    // ADR 263: el formulario ya no trae la situación laboral; la guardada
    // no se toca.
    if (nombre) S.perfil.nombre = nombre;

    save();
    // ADR 267: en el teléfono, la tarjeta de arriba dice el nombre y su inicial.
    if (nombre) {
      const titulo = panel.querySelector('.config-yo__nombre');
      const inicial = panel.querySelector('.config-yo__inicial');
      if (titulo) titulo.textContent = nombre;
      if (inicial) inicial.textContent = ([...nombre][0] ?? '').toUpperCase();
    }
    _confirmarGuardado('config-perfil-ok');
    announce('Perfil actualizado.');
  });

  // Importar: el input file no dispara data-action click - usamos change.
  panel.querySelector('#config-importar-json')
    ?.addEventListener('change', (e) => _importarDatos(e.target));

  // Candado de acceso (CFG.5a). Los tres formularios re-renderizan el panel a
  // propósito: la tarjeta cambia de forma (sin candado ↔ con candado), no es
  // el caso de "los campos ya muestran lo guardado" de los tres de arriba.
  panel.querySelector('#form-bloqueo-crear')?.addEventListener('submit', _crearCandado);
  panel.querySelector('#form-bloqueo-cambiar')?.addEventListener('submit', _crearCandado);
  panel.querySelector('#form-bloqueo-quitar')?.addEventListener('submit', _quitarCandado);

  // El bloque de borrado automático se llena aparte: su estado es asíncrono
  // (CFG.4a). Sin `await`: el resto del panel ya está pintado y usable.
  _pintarPersistencia();
  _pintarVersion();
}

/**
 * Exportar los gastos a CSV. ADR 265: ya no tiene botón en Ajustes (el
 * respaldo lleva todo); la acción y sus pruebas quedan hasta decidir si el
 * CSV se borra del todo.
 */
function _exportarGastosCSV() {
  const csv = gastosACSV(S.gastos ?? [], S.cuentas ?? []);
  if (!csv) {
    announce('No hay gastos para exportar.', 'assertive');
    return;
  }
  try {
    descargarCSV(`finko-gastos-${hoy()}.csv`, csv);
    const n = S.gastos?.length ?? 0;
    announce(`${n} gasto${n === 1 ? '' : 's'} exportado${n === 1 ? '' : 's'} a CSV.`);
  } catch (err) {
    console.error('[config] exportarGastosCSV falló:', err);
    announce('No se pudo exportar. Intenta de nuevo.', 'assertive');
  }
}

// ── ACTUALIZAR APP (UPD.3) ───────────────────────────────────────

/** Copy de cada resultado de `buscarActualizacion()` que deja al usuario en Ajustes. */
const _COPY_ACTUALIZACION = Object.freeze({
  [ACTUALIZACION.AL_DIA]:       'Ya tienes la versión más reciente.',
  [ACTUALIZACION.SIN_RED]:      'No hay conexión. Intenta de nuevo cuando tengas internet.',
  [ACTUALIZACION.FALLO]:        'No se pudo descargar la versión nueva. Intenta de nuevo en un rato o usa "Reparar la app".',
  [ACTUALIZACION.NO_SOPORTADO]: 'Este navegador no permite buscar actualizaciones desde la app. Recarga la página para ver la versión más reciente.',
});

/**
 * Agrega el número de versión instalada al lado de "Versión" en "Acerca de":
 * `1.0.0 (617)`. Es el número del cache del SW, el que sube en cada publicación,
 * así que sirve para confirmar que una actualización entró.
 */
async function _pintarVersion() {
  const numero = await versionInstalada();
  const el = document.getElementById('config-version-instalada');
  if (el && numero) el.textContent = ` (${numero})`;
  // ADR 265: la fila cerrada de "Acerca de Finko" dice también cuál es.
  const fila = document.querySelector('[data-fila="acerca"] .config-fila__estado');
  if (fila && numero) fila.textContent = `Versión ${APP_VERSION} (${numero})`;
}

/** @param {string} texto */
function _estadoActualizacion(texto) {
  const el = document.getElementById('config-actualizar-estado');
  if (el) el.textContent = texto;
}

/**
 * "Buscar actualización". Si encuentra una versión nueva espera a que quede
 * instalada y recarga: la persona ya dijo que la quiere, el aviso con botón
 * sería pedirle lo mismo dos veces.
 */
async function _buscarActualizacion() {
  // Ya hay una versión nueva activa y esta pantalla sigue en la anterior (el
  // aviso salió y tocó "Ahora no"): no hay nada que buscar, solo recargar.
  if (versionNuevaLista()) {
    location.reload();
    return;
  }

  const boton = document.getElementById('config-actualizar-btn');
  if (boton) boton.disabled = true;
  _estadoActualizacion('Buscando…');

  const resultado = await buscarActualizacion({
    alDescargar: () => _estadoActualizacion('Descargando la versión nueva…'),
  });

  if (resultado === ACTUALIZACION.NUEVA) {
    _estadoActualizacion('Versión nueva lista. Actualizando…');
    location.reload();
    return;
  }

  if (boton) boton.disabled = false;
  _estadoActualizacion(_COPY_ACTUALIZACION[resultado]);
  // ADR 267: en el teléfono "Reparar la app" sale solo cuando hace falta.
  const reparar = document.getElementById('config-reparar-btn');
  if (reparar) reparar.hidden = false;
}

/**
 * "Reparar la app": la salida a una instalación trabada en una versión vieja,
 * sin desinstalar ni borrar los datos del navegador. Pide confirmación porque
 * recarga la app y necesita red; no la pide como acción peligrosa porque no
 * borra nada del usuario.
 */
async function _repararApp() {
  const ok = await confirmar({
    titulo:         'Reparar la app',
    mensaje:        'Finko va a descargar de nuevo sus archivos y se va a recargar. Tus datos no se tocan.',
    confirmarTexto: 'Reparar',
  });
  if (!ok) return;

  _estadoActualizacion('Reparando…');
  const listo = await repararArchivos();
  if (!listo) {
    _estadoActualizacion('Necesitas conexión a internet para reparar la app. No se borró nada.');
    return;
  }
  location.reload();
}

// ── CANDADO DE ACCESO (CFG.5a, ADR 063) ──────────────────────────

/**
 * Encabezado del bloque de errores de los tres formularios del candado. El
 * default de `mostrarErroresForm()` habla de campos que faltan y acá el error
 * casi nunca es eso: es un PIN que no coincide.
 */
const _TITULO_ERROR_PIN = 'Revisa lo que escribiste:';

/**
 * Activa o cambia el PIN. Un solo handler para los dos formularios: cambiar es
 * crear con un paso previo de verificación, y el campo `pinActual` es lo único
 * que los distingue.
 * @param {SubmitEvent} e
 */
async function _crearCandado(e) {
  e.preventDefault();
  const form  = /** @type {HTMLFormElement} */ (e.target);
  const datos = Object.fromEntries(new FormData(form));
  const pin   = String(datos.pin ?? '');
  const pin2  = String(datos.pin2 ?? '');

  // Cambio de PIN: sin el actual correcto no se sigue.
  const cambio = 'pinActual' in datos;
  if (cambio) {
    const ok = await verificarPin(String(datos.pinActual ?? ''), S.config?.bloqueo);
    if (!ok) {
      mostrarErroresForm(form, ['Ese no es tu PIN actual: escríbelo de nuevo.'], _TITULO_ERROR_PIN);
      return;
    }
  }

  const error = validarPin(pin);
  if (error) {
    mostrarErroresForm(form, [error], _TITULO_ERROR_PIN);
    return;
  }
  if (pin !== pin2) {
    mostrarErroresForm(form, ['Escribe el mismo PIN las dos veces.'], _TITULO_ERROR_PIN);
    return;
  }

  if (!S.config || typeof S.config !== 'object') S.config = {};
  S.config.bloqueo = await crearBloqueo(pin);
  save();
  limpiarFallos();
  // El panel se repinta (la tarjeta cambia de forma) y con eso el chip de
  // guardado se iría con el DOM viejo: la confirmación va por toast.
  renderSmart(_inyectarPanel, 'config');
  mostrarToast({
    titulo:  cambio ? 'PIN actualizado' : 'Candado activado',
    detalle: 'Finko va a pedir tu PIN al abrir.',
  });
}

/**
 * Quita el candado. Pide el PIN actual: sin eso, cualquiera que llegue al panel
 * con la app ya abierta lo desactiva.
 * @param {SubmitEvent} e
 */
async function _quitarCandado(e) {
  e.preventDefault();
  const form  = /** @type {HTMLFormElement} */ (e.target);
  const datos = Object.fromEntries(new FormData(form));

  // Con niños el candado es obligatorio (ADR 093 D1). La vista ya no ofrece
  // quitarlo; esto cubre un formulario que quedó pintado de antes.
  if (hayNinos()) {
    mostrarErroresForm(form, ['Con niños en este teléfono el candado es obligatorio. Primero elimina sus perfiles en Familia.'], _TITULO_ERROR_PIN);
    return;
  }

  const ok = await verificarPin(String(datos.pinActual ?? ''), S.config?.bloqueo);
  if (!ok) {
    mostrarErroresForm(form, ['Ese no es tu PIN actual: escríbelo de nuevo.'], _TITULO_ERROR_PIN);
    return;
  }

  S.config.bloqueo = null;
  save();
  limpiarFallos();
  renderSmart(_inyectarPanel, 'config');
  mostrarToast({
    titulo:  'Candado quitado',
    detalle: 'Finko ya no va a pedir PIN al abrir.',
  });
}

export function initConfig() {
  initFamilia({ repintar: () => renderSmart(_inyectarPanel, 'config') });
  initNube({ repintar: () => renderSmart(_inyectarPanel, 'config') });
  initCategorias({ repintar: () => renderSmart(_inyectarPanel, 'config') });
  registrarAccion('exportar-datos',         _exportarDatos);
  registrarAccion('importar-datos',         _abrirImportadorDatos);
  registrarAccion('exportar-gastos-csv',    _exportarGastosCSV);
  registrarAccion('calendario-pagos',       _llevarAlCalendario);
  registrarAccion('resetear-app',           _resetearApp);
  registrarAccion('proteger-datos',         _protegerDatos);
  registrarAccion('activar-notificaciones', _activarNotificaciones);
  registrarAccion('toggle-notificaciones',  _toggleNotificaciones);
  registrarAccion('toggle-centavos',        _toggleCentavos);
  registrarAccion('toggle-teclado',         _toggleTeclado);
  registrarAccion('config-nivel',           _elegirNivel);
  registrarAccion('toggle-servicios-externos', _toggleServiciosExternos);
  registrarAccion('toggle-aviso-seccion',   _toggleAvisoSeccion);
  registrarAccion('toggle-respaldo-cifrado', _toggleRespaldoCifrado);
  registrarAccion('abrir-legal', (el) => _mostrarDocumentoLegal(el.dataset.doc));
  registrarAccion('abrir-perfil-fiscal', _abrirPerfilFiscal);
  registrarAccion('buscar-actualizacion', _buscarActualizacion);
  registrarAccion('reparar-app',          _repararApp);
  registrarAccion('config-fila',          alternarFila);
  registrarAccion('config-nombre',        _editarNombre);
  _wireLegalLinks();

  // El panel se inyecta la primera vez que la sección está activa.
  renderSmart(_inyectarPanel, 'config');

  window.addEventListener('hashchange', () => {
    renderSmart(_inyectarPanel, 'config');
  });

  // ADR 112 D6: bajo 1024px el panel es un índice de filas y desde 1024px es
  // el de siempre. La vista lee el ancho al pintar; acá se repinta al cruzar.
  window.matchMedia?.('(min-width: 1024px)').addEventListener?.('change', () => {
    renderSmart(_inyectarPanel, 'config');
  });

  // Cuando la app se instala como PWA, re-renderizar config para
  // cambiar el botón "Instalar" por el mensaje "Ya instalada".
  window.addEventListener('appinstalled', () => {
    renderSmart(_inyectarPanel, 'config');
  });

  // Monitor de almacenamiento (ADR 030). Un guardado que falla (cupo lleno) o
  // el espacio local acercándose al tope avisan al usuario para que exporte un
  // respaldo. `storage:error` es urgente (assertive) y se anuncia siempre; el
  // aviso persistente lo pinta el propio panel de Config al re-renderizar.
  EventBus.on('storage:error', () => {
    announce('No se pudo guardar: el almacenamiento del dispositivo está lleno. Exporta un respaldo desde Ajustes.', 'assertive');
    renderSmart(_inyectarPanel, 'config');
  });
  // TRM.1: Ajustes abierto mientras llega el dólar del día lo muestra sin
  // recargar (antes seguía con el de ayer hasta volver a entrar).
  // Solo esas filas: rehacer Ajustes borraría lo que se esté escribiendo.
  EventBus.on('indicadores:actualizados', () => {
    const valores = document.querySelector('.config-section--tasas .config-info--valores, .config-valores__lista');
    if (valores) valores.innerHTML = htmlValoresAlDia();
  });
  EventBus.on('storage:cuota', ({ nivel }) => {
    if (nivel === 'critico') {
      announce('Tu almacenamiento local está casi lleno. Exporta un respaldo desde Ajustes.', 'assertive');
    }
    renderSmart(_inyectarPanel, 'config');
  });
}
