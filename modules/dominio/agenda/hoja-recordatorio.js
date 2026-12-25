/**
 * agenda/hoja-recordatorio.js - la hoja "Recordatorio" y sus filas (MEJ.6c,
 * [ADR 292](../../../docs/DECISIONS/292-tus-recordatorios.md)).
 *
 * Crear, cambiar y borrar un recordatorio, y "Agregar a mi calendario": un
 * archivo .ics con sus fechas del próximo año y sus alarmas, que el
 * calendario del teléfono guarda y hace sonar aunque Finko esté cerrada. Lo
 * que pinta el Calendario (filas del día y "Tus recordatorios") también vive
 * acá, para que el teléfono y el escritorio digan lo mismo.
 *
 * Lee y escribe `S.recordatorios`. No importa el `index.js` de ningún
 * dominio (ADN 10).
 */

import { S, EventBus } from '../../core/state.js';
import { save } from '../../core/storage.js';
import { guardar, editar } from '../../infra/crud.js';
import { esc, hoy, fechaLegible } from '../../infra/utils.js';
import { announce } from '../../infra/a11y.js';
import { tejaCategoria } from '../../infra/icons.js';
import { calendarioICS } from '../../infra/calendario-ics.js';
import { entregarArchivo } from '../../infra/csv.js';
import { estadoPermiso, pedirPermiso } from '../../infra/notificaciones.js';
import { registrarAccion } from '../../ui/actions.js';
import { abrirModal, cerrarModal } from '../../ui/modales.js';
import { mostrarToast } from '../../ui/toast.js';
import { esIOS } from '../../ui/install-prompt.js';
import { esPerfilNino } from '../../infra/perfiles.js';
import {
  REPETICIONES, ANTICIPACIONES, HORA_POR_DEFECTO, MAX_CONCEPTO,
  validarRecordatorio, proximaFecha, eventosDelRecordatorio,
  textoCuando, textoAviso,
} from './recordatorios.js';

const _overlay = () => document.getElementById('modal-recordatorio');
const _cuerpo = () => document.getElementById('modal-recordatorio-body');
const _titulo = () => document.getElementById('modal-recordatorio-title');

const _lista = () => (Array.isArray(S.recordatorios) ? S.recordatorios : []);
const _buscar = (id) => _lista().find(r => r.id === id) ?? null;

// ── HTML ─────────────────────────────────────────────────────────

const _opciones = (lista, valor, clave, texto) => lista
  .map(x => `<option value="${esc(String(x[clave]))}"${String(x[clave]) === String(valor) ? ' selected' : ''}>${esc(x[texto])}</option>`)
  .join('');

/**
 * El formulario de la hoja. `r` trae lo que ya tiene (al cambiar) o lo que
 * arranca (al crear: el día tocado, la hora de la mañana).
 *
 * @param {{ r: object, editando?: boolean }} p
 * @returns {string}
 */
export function htmlHojaRecordatorio({ r, editando = false }) {
  return `
    <form class="recordatorio" data-recordatorio-form novalidate${editando ? ` data-id="${esc(r.id)}"` : ''}>
      <div class="form-group">
        <label for="recordatorio-concepto" class="label">¿Qué quieres recordar?</label>
        <input id="recordatorio-concepto" name="concepto" class="input" type="text" maxlength="${MAX_CONCEPTO}"
               autocomplete="off" placeholder="Ej: renovar el SOAT" value="${esc(r.concepto ?? '')}"
               aria-describedby="recordatorio-concepto-error" />
        <p class="form-error" id="recordatorio-concepto-error" data-error="concepto" hidden></p>
      </div>
      <div class="form-row recordatorio__cuando">
        <div class="form-group">
          <label for="recordatorio-fecha" class="label">Día</label>
          <input id="recordatorio-fecha" name="fecha" class="input" type="date" value="${esc(r.fecha ?? '')}"
                 aria-describedby="recordatorio-fecha-error" />
          <p class="form-error" id="recordatorio-fecha-error" data-error="fecha" hidden></p>
        </div>
        <div class="form-group">
          <label for="recordatorio-hora" class="label">Hora</label>
          <input id="recordatorio-hora" name="hora" class="input" type="time" value="${esc(r.hora || HORA_POR_DEFECTO)}"
                 aria-describedby="recordatorio-hora-error" />
          <p class="form-error" id="recordatorio-hora-error" data-error="hora" hidden></p>
        </div>
      </div>
      <div class="form-row recordatorio__cuando">
        <div class="form-group">
          <label for="recordatorio-repeticion" class="label">Se repite</label>
          <select id="recordatorio-repeticion" name="repeticion" class="input">${_opciones(REPETICIONES, r.repeticion ?? 'una-vez', 'id', 'texto')}</select>
        </div>
        <div class="form-group">
          <label for="recordatorio-anticipacion" class="label">Te avisa</label>
          <select id="recordatorio-anticipacion" name="anticipacion" class="input">${_opciones(ANTICIPACIONES, r.anticipacion ?? 0, 'dias', 'texto')}</select>
        </div>
      </div>
      <p class="form-hint">Finko te lo recuerda al abrirla. Después lo puedes agregar al calendario de tu teléfono, que te avisa aunque Finko esté cerrada.</p>
      <div class="modal__footer modal__footer--principal">
        <button type="button" class="btn btn-ghost" data-action="modal-close">Cancelar</button>
        <button type="submit" class="btn btn-primary">${editando ? 'Guardar cambios' : 'Guardar recordatorio'}</button>
      </div>
      ${editando ? `
      <div class="modal__footer-secundario">
        <button type="button" class="btn btn-danger" data-action="recordatorio-eliminar" data-id="${esc(r.id)}">Eliminar recordatorio</button>
      </div>` : ''}
    </form>`;
}

/**
 * El paso de después de guardar: qué quedó y el botón para el calendario
 * del teléfono. Al cambiar uno, recuerda que el del teléfono no se cambia
 * solo (ADR 292 D4).
 */
export function htmlRecordatorioListo(r, { cambiado = false } = {}) {
  const fecha = proximaFecha(r, hoy()) ?? r.fecha;
  return `
    <div class="recordatorio-listo">
      <p class="recordatorio-listo__t">${esc(r.concepto)}</p>
      <p class="recordatorio-listo__l">${esc(_cap(fechaLegible(fecha)))}, ${esc(_conPunto(textoCuando(r)))} ${esc(textoAviso(r))}.</p>
      <p class="form-hint">${cambiado
        ? 'Si ya lo tenías en el calendario de tu teléfono, ese no cambia solo: agrégalo de nuevo y borra el anterior.'
        : 'Para que tu teléfono te avise aunque Finko esté cerrada, agrégalo a tu calendario. Se descarga un archivo: ábrelo y elige Agregar.'}</p>
      <div class="modal__footer modal__footer--principal">
        <button type="button" class="btn btn-ghost" data-action="modal-close">Ahora no</button>
        <button type="button" class="btn btn-primary" data-action="recordatorio-calendario" data-id="${esc(r.id)}">
          <svg class="icon" aria-hidden="true"><use href="#i-bell"/></svg>Agregar a mi calendario
        </button>
      </div>
    </div>`;
}

const _cap = (s) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : s);
/** Cierra la frase sin doblar el punto de "p. m.". */
const _conPunto = (s) => (s.endsWith('.') ? s : `${s}.`);

/** La teja de un recordatorio: la campana, en el tono del Calendario. */
export const tejaRecordatorio = () => tejaCategoria('i-bell', 'agenda');

/** El día en que vence una inversión (BUG-047): se mira en su ficha, no se cambia acá. */
const _tejaVence = () => tejaCategoria('i-inversion', 'inversion');
const _queHacer = r => (r.vencida ? 'Mira si se renovó o si ya te devolvieron el dinero.' : 'Decide si retiras el dinero. Algunas inversiones se renuevan solas.');

/**
 * Un recordatorio en el día (la hoja del teléfono y el detalle de
 * escritorio): qué es, cuándo y cuántos días antes avisa, con Cambiar y
 * "A mi calendario".
 */
export function htmlRecordatorioDelDia(r) {
  const n = esc(r.concepto || 'Recordatorio');
  if (r.inversionId) {
    return `
          <div class="tev tev--recordatorio">
            <span class="tev__teja" aria-hidden="true">${_tejaVence()}</span>
            <div class="tev__txt">
              <p class="tev__n">${n}</p>
              <span class="tev__l">${_queHacer(r)}</span>
              <div class="tev__acc">
                <button type="button" class="taco-btn taco-btn--linea" data-action="inversion-detalle" data-id="${esc(r.inversionId)}" aria-haspopup="dialog" aria-label="Ver: ${n}">Ver</button>
              </div>
            </div>
          </div>`;
  }
  return `
          <div class="tev tev--recordatorio">
            <span class="tev__teja" aria-hidden="true">${tejaRecordatorio()}</span>
            <div class="tev__txt">
              <p class="tev__n">${n}</p>
              <span class="tev__l">${esc(_cap(textoCuando(r)))}</span>
              <span class="tev__l">${esc(textoAviso(r))}</span>
              <div class="tev__acc">
                <button type="button" class="taco-btn taco-btn--indigo" data-action="recordatorio-calendario" data-id="${esc(r.id)}"
                        aria-label="Agregar ${n} al calendario de tu teléfono">A mi calendario</button>
                <button type="button" class="taco-btn taco-btn--linea" data-action="recordatorio-editar" data-id="${esc(r.id)}"
                        aria-label="Cambiar el recordatorio ${n}">Cambiar</button>
              </div>
            </div>
          </div>`;
}

/** El mismo recordatorio en el detalle del día de escritorio. */
export function htmlRecordatorioDelDiaEscritorio(r) {
  const n = esc(r.concepto || 'Recordatorio');
  if (r.inversionId) {
    return `
    <li class="cal-detail__item cal-detail__item--recordatorio">
      <span class="cal-detail__icon" aria-hidden="true">${_tejaVence()}</span>
      <div class="cal-detail__body">
        <p class="cal-detail__name">${n}</p>
        <p class="cal-detail__sub">${_queHacer(r)}</p>
      </div>
      <div class="cal-detail__actions">
        <a class="btn btn-sm btn-ghost" href="#inversion" aria-label="${n}. Ver en Inversión">Ver</a>
      </div>
    </li>`;
  }
  return `
    <li class="cal-detail__item cal-detail__item--recordatorio">
      <span class="cal-detail__icon" aria-hidden="true">${tejaRecordatorio()}</span>
      <div class="cal-detail__body">
        <p class="cal-detail__name">${n}</p>
        <p class="cal-detail__sub">${esc(_conPunto(_cap(textoCuando(r))))} ${esc(textoAviso(r))}</p>
      </div>
      <div class="cal-detail__actions">
        <button type="button" class="btn btn-sm btn-ghost" data-action="recordatorio-editar" data-id="${esc(r.id)}"
                aria-label="Cambiar el recordatorio ${n}">Cambiar</button>
        <button type="button" class="btn btn-sm btn-dominio" data-dom="agenda" data-action="recordatorio-calendario" data-id="${esc(r.id)}"
                aria-label="Agregar ${n} al calendario de tu teléfono">A mi calendario</button>
      </div>
    </li>`;
}

/** El botón para crear un recordatorio en un día. */
export function htmlNuevoRecordatorioDelDia(fechaISO) {
  return `
          <button type="button" class="recordatorio-nuevo" data-action="recordatorio-nuevo" data-fecha="${esc(fechaISO)}">
            <svg class="icon" aria-hidden="true"><use href="#i-plus"/></svg>Agregar un recordatorio
          </button>`;
}

/**
 * "Tus recordatorios": todos, con su próxima fecha, al pie del Calendario.
 * Sin ninguno, dice para qué sirven y ofrece el primero.
 *
 * @param {object[]} lista
 * @param {string} hoyISO
 * @returns {string}
 */
export function htmlTusRecordatorios(lista, hoyISO) {
  const filas = (Array.isArray(lista) ? lista : [])
    .map(r => ({ r, fecha: proximaFecha(r, hoyISO) }))
    .sort((a, b) => (a.fecha ?? '9999').localeCompare(b.fecha ?? '9999'))
    .map(({ r, fecha }) => `
        <li>
          <button type="button" class="recordatorios__fila" data-action="recordatorio-editar" data-id="${esc(r.id)}">
            <span class="recordatorios__teja" aria-hidden="true">${tejaRecordatorio()}</span>
            <span class="recordatorios__txt">
              <span class="recordatorios__n">${esc(r.concepto || 'Recordatorio')}</span>
              <span class="recordatorios__l">${fecha ? `${esc(_cap(fechaLegible(fecha)))}, ${esc(textoCuando(r))}` : 'Ya pasó'}</span>
            </span>
            <svg class="icon" aria-hidden="true"><use href="#i-chevron-right"/></svg>
          </button>
        </li>`)
    .join('');
  return `
    <section class="recordatorios" aria-labelledby="recordatorios-titulo">
      <div class="recordatorios__cab">
        <h2 class="recordatorios__titulo" id="recordatorios-titulo">Tus recordatorios</h2>
        <button type="button" class="btn btn-sm btn-ghost" data-action="recordatorio-nuevo">
          <svg class="icon" aria-hidden="true"><use href="#i-plus"/></svg>Nuevo
        </button>
      </div>
      ${filas
        ? `<ul class="recordatorios__lista" role="list">${filas}</ul>`
        : '<p class="recordatorios__vacio">Pon un recordatorio y Finko te avisa. Si lo agregas al calendario de tu teléfono, te avisa aunque Finko esté cerrada.</p>'}
    </section>`;
}

// ── ACCIONES ─────────────────────────────────────────────────────

function _abrir({ r, editando }) {
  if (esPerfilNino()) return;
  const overlay = _overlay();
  const cuerpo = _cuerpo();
  if (!overlay || !cuerpo) return;
  const t = _titulo();
  if (t) t.textContent = editando ? 'Cambiar recordatorio' : 'Nuevo recordatorio';
  cuerpo.innerHTML = htmlHojaRecordatorio({ r, editando });
  abrirModal(overlay);
}

function _nuevo(el) {
  const fecha = /^\d{4}-\d{2}-\d{2}$/.test(el?.dataset?.fecha ?? '') ? el.dataset.fecha : hoy();
  _abrir({ r: { fecha, hora: HORA_POR_DEFECTO, repeticion: 'una-vez', anticipacion: 0 }, editando: false });
}

function _editar(el) {
  const r = _buscar(el?.dataset?.id);
  if (r) _abrir({ r, editando: true });
}

function _mostrarErrores(form, errores) {
  form.querySelectorAll('[data-error]').forEach((p) => {
    const msg = errores[p.dataset.error] ?? '';
    p.textContent = msg;
    p.hidden = !msg;
    form.elements[p.dataset.error]?.setAttribute('aria-invalid', msg ? 'true' : 'false');
  });
  const primero = Object.keys(errores)[0];
  if (primero) {
    form.elements[primero]?.focus();
    announce(errores[primero], 'assertive');
  }
}

/**
 * Pide el permiso de notificaciones con el primer recordatorio (ADR 292 D3),
 * dentro del toque de Guardar: nunca al abrir la app.
 */
function _pedirPermisoSiHaceFalta() {
  if (S.config?.notificaciones === true || estadoPermiso() !== 'default') return;
  pedirPermiso().then((resultado) => {
    if (resultado !== 'granted') return;
    if (!S.config) S.config = {};
    S.config.notificaciones = true;
    save();
    EventBus.emit('state:change', { section: 'config' });
  });
}

function _guardar(form) {
  const datos = Object.fromEntries(new FormData(form));
  const v = validarRecordatorio(datos);
  if (!v.ok) { _mostrarErrores(form, v.errores); return; }
  const id = form.dataset.id;
  const anterior = id ? _buscar(id) : null;
  let r;
  if (anterior) {
    r = editar('recordatorios', id, { ...v.valor, version: (Number(anterior.version) || 0) + 1 });
  } else {
    if (!Array.isArray(S.recordatorios)) S.recordatorios = [];
    _pedirPermisoSiHaceFalta();
    r = guardar('recordatorios', { ...v.valor, version: 0 });
  }
  if (!r) return;
  // Ya quedó guardado: cerrar la hoja no debe pedir confirmar descartar cambios (ui/hojas.js).
  const overlay = _overlay();
  if (overlay) delete overlay.dataset.cambios;
  const cuerpo = _cuerpo();
  const t = _titulo();
  if (t) t.textContent = anterior ? 'Recordatorio cambiado' : 'Recordatorio guardado';
  if (cuerpo) cuerpo.innerHTML = htmlRecordatorioListo(r, { cambiado: Boolean(anterior) });
  cuerpo?.querySelector('[data-action="recordatorio-calendario"]')?.focus();
  announce(anterior ? `Cambiaste el recordatorio ${r.concepto}.` : `Guardaste el recordatorio ${r.concepto}.`);
}

function _eliminar(el) {
  const id = el?.dataset?.id;
  const i = _lista().findIndex(r => r.id === id);
  if (i === -1) return;
  const [quitado] = S.recordatorios.splice(i, 1);
  save();
  EventBus.emit('state:change', { section: 'recordatorios' });
  const overlay = _overlay();
  if (overlay && 'open' in overlay.dataset) cerrarModal(overlay);
  mostrarToast({
    titulo: 'Eliminaste el recordatorio',
    detalle: `${quitado.concepto}. Si lo tenías en el calendario de tu teléfono, bórralo también allá.`,
    icono: 'bell',
    accion: {
      texto: 'Deshacer',
      alTocar: () => {
        if (_buscar(quitado.id)) return;
        S.recordatorios.splice(Math.min(i, S.recordatorios.length), 0, quitado);
        save();
        EventBus.emit('state:change', { section: 'recordatorios' });
      },
    },
  });
}

/** Descarga el .ics del recordatorio: el calendario del teléfono lo abre y lo guarda. */
async function _alCalendario(el) {
  const r = _buscar(el?.dataset?.id);
  if (!r) return;
  const nombre = String(r.concepto || 'recordatorio')
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'recordatorio';
  let como;
  try {
    const eventos = eventosDelRecordatorio(r, hoy());
    if (eventos.length === 0) {
      mostrarToast({ titulo: 'Ese recordatorio ya pasó', detalle: 'Cámbiale el día para llevarlo a tu calendario.', icono: 'bell' });
      return;
    }
    const texto = calendarioICS(eventos, { nombre: 'Recordatorios de Finko' });
    como = await entregarArchivo(`finko-${nombre}.ics`, texto, 'text/calendar;charset=utf-8', { titulo: r.concepto, compartir: esIOS() });
  } catch (err) {
    console.error('[agenda] recordatorio al calendario falló:', err);
    announce('No se pudo crear el archivo del calendario. Intenta de nuevo.', 'assertive');
    return;
  }
  if (como === 'cancelado') return;
  const overlay = _overlay();
  if (overlay && 'open' in overlay.dataset) cerrarModal(overlay);
  mostrarToast(como === 'compartido'
    ? { titulo: 'Archivo listo', detalle: 'Si lo guardaste en Archivos, tócalo allí y elige Agregar.', icono: 'bell' }
    : { titulo: 'Abre el archivo y elige Agregar', detalle: 'Así tu teléfono te avisa aunque Finko esté cerrada.', icono: 'bell' });
}

export function initRecordatorios() {
  registrarAccion('recordatorio-nuevo', _nuevo);
  registrarAccion('recordatorio-editar', _editar);
  registrarAccion('recordatorio-eliminar', _eliminar);
  registrarAccion('recordatorio-calendario', _alCalendario);
  document.addEventListener('submit', (e) => {
    const form = e.target?.closest?.('[data-recordatorio-form]');
    if (!form) return;
    e.preventDefault();
    _guardar(form);
  });
}
