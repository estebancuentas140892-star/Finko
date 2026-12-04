/**
 * primeros-pasos.js - "Tus primeros pasos" de Inicio en el teléfono (ORI.1f,
 * [ADR 215](../../docs/DECISIONS/215-orientacion-vacios-y-tino-en-el-telefono.md) D5).
 *
 * La guía de tres pasos no se va con la primera cuenta. Sin cuentas la dice
 * el hero (index.html, "0 de 3"); con una cuenta y mientras falte un paso,
 * esta tarjeta dice "N de 3", los pasos hechos en una línea, el siguiente
 * abierto con Tino (anima, reconoce el avance sin celebrar) y lo que falta
 * con su ruta. Con los tres hechos no hay tarjeta.
 *
 * El estado sale de los datos (cuentas, gastos, fijos y deudas). Lo único
 * que se guarda son dos marcas en `config.seccionesVistas` (la lectura
 * defensiva de orientacion.js, sin subir el esquema): que la guía se vio
 * abierta en Inicio y que ya se mostró su cierre. El cierre (3 de 3, Tino
 * ofrece su grano de café) sale una sola vez y solo a quien vio la guía
 * abierta: quien ya tenía todo anotado no lo ve. Mientras la guía está abierta, Inicio no cuelga la hamaca
 * (ui/atencion-hoy.js): la calma se nota cuando hay pagos y están al día.
 * Escritorio no cambia: la celda queda [hidden] desde 1024px.
 */

import { S, EventBus } from '../core/state.js';
import { save } from '../core/storage.js';
import { esc } from '../infra/utils.js';
import { icon } from '../infra/icons.js';
import { htmlTinoSol } from '../infra/ilustraciones.js';
import { registrarRender, programarRender } from '../infra/render.js';
import { registrarAccion } from './actions.js';
import { lugaresVistos } from './orientacion.js';

const MQ_TELEFONO = '(max-width: 1023.98px)';
const VISTA = 'guia-inicio';
const CERRADA = 'guia-inicio-cerrada';

/** El cierre que se está mostrando: sigue mientras no te vayas de Inicio. */
let _cierre = false;

const _enInicio = () => ['', '#', '#dash'].includes(window.location.hash);

function _anotar(marca, state = S) {
  const vistos = lugaresVistos(state);
  if (vistos.includes(marca) || !state.config) return;
  state.config.seccionesVistas = [...vistos, marca];
  save();
}

/**
 * Qué pasos ya están hechos. Puro.
 * @param {typeof S} [state=S]
 * @returns {{ cuentas: Array<{ nombre?: string }>, gasto: boolean, pago: boolean, hechos: number }}
 */
export function pasosHechos(state = S) {
  const cuentas = (state.cuentas ?? []).filter(c => c.activa !== false);
  const gasto = (state.gastos ?? []).length > 0;
  const pago = (state.compromisos ?? []).some(c => c.activo !== false);
  return { cuentas, gasto, pago, hechos: Number(cuentas.length > 0) + Number(gasto) + Number(pago) };
}

/**
 * ¿La tarjeta tiene algo que decir? Con al menos una cuenta y sin los tres
 * pasos hechos. Pura.
 * @param {typeof S} [state=S]
 */
export function guiaAbierta(state = S) {
  const { cuentas, hechos } = pasosHechos(state);
  return cuentas.length > 0 && hechos < 3;
}

const _PASOS = [
  { id: 'gasto', titulo: 'Registra tu primer gasto', detalle: 'Con el botón + de abajo. Solo cuánto y en qué.',
    ruta: 'Con el botón + de abajo', listo: 'Registraste tu primer gasto' },
  { id: 'pago', titulo: 'Anota lo que pagas cada mes', detalle: 'Fijos y deudas: Inicio te avisa antes de que venzan.',
    ruta: 'Gastos › Fijos y Deudas', listo: 'Anotaste lo que pagas cada mes' },
];

/**
 * La tarjeta. '' si no tiene nada que decir. Pura respecto al DOM.
 * @param {typeof S} [state=S]
 * @returns {string}
 */
export function htmlPrimerosPasos(state = S) {
  if (!guiaAbierta(state)) return '';
  const p = pasosHechos(state);
  const hecho = { gasto: p.gasto, pago: p.pago };
  const abierto = _PASOS.find(x => !hecho[x.id]);
  const nombre = p.cuentas.length === 1 && p.cuentas[0].nombre
    ? `Agregaste ${p.cuentas[0].nombre}` : `Agregaste ${p.cuentas.length} cuentas`;

  const filaHecha = (texto) => `
        <li class="primeros-pasos__paso primeros-pasos__paso--hecho">
          <span class="primeros-pasos__n" aria-hidden="true">${icon('check')}</span>
          <span class="primeros-pasos__t">${esc(texto)}</span>
        </li>`;

  const filas = [filaHecha(nombre)];
  _PASOS.forEach((x, i) => {
    if (hecho[x.id]) { filas.push(filaHecha(x.listo)); return; }
    if (x === abierto) {
      const cuerpo = `
            ${htmlTinoSol('anima', { tamano: 56, clase: 'primeros-pasos__tino' })}
            <span class="primeros-pasos__textos">
              <span class="primeros-pasos__t">${x.titulo}</span>
              <span class="primeros-pasos__d">${x.detalle}</span>
            </span>`;
      const control = x.id === 'gasto'
        ? `<button type="button" class="primeros-pasos__abierto" data-action="nuevo-gasto">${cuerpo}
          </button>`
        : `<a class="primeros-pasos__abierto" href="#fijos">${cuerpo}
          </a>`;
      filas.push(`
        <li class="primeros-pasos__paso primeros-pasos__paso--ahora">
          ${control}
        </li>`);
      return;
    }
    filas.push(`
        <li class="primeros-pasos__paso">
          <span class="primeros-pasos__n" aria-hidden="true">${i + 2}</span>
          <span class="primeros-pasos__textos">
            <span class="primeros-pasos__t">${x.titulo}</span>
            <span class="primeros-pasos__d">${x.ruta}</span>
          </span>
        </li>`);
  });

  return `
      <p class="primeros-pasos__cuenta"><span class="fk-unidad">${p.hechos} de 3</span><span class="primeros-pasos__barra primeros-pasos__barra--${p.hechos}" aria-hidden="true"></span></p>
      <h2 class="primeros-pasos__titulo" id="primeros-pasos-t">Tus primeros pasos</h2>
      <ol class="primeros-pasos__lista">${filas.join('')}
      </ol>`;
}

/**
 * El cierre de la guía (3 de 3): Tino con su grano de café, una sola vez.
 * @returns {string}
 */
export function htmlCierrePasos() {
  return `
      <p class="primeros-pasos__cuenta"><span class="fk-unidad">3 de 3</span><span class="primeros-pasos__barra primeros-pasos__barra--3" aria-hidden="true"></span></p>
      <div class="primeros-pasos__cierre">
        ${htmlTinoSol('tino', { tamano: 56, clase: 'primeros-pasos__tino' })}
        <div class="primeros-pasos__textos">
          <h2 class="primeros-pasos__titulo" id="primeros-pasos-t">Completaste tus primeros pasos</h2>
          <p class="primeros-pasos__d">Finko ya sabe cuánto tienes, en qué gastas y qué pagas cada mes. Tino te ofrece su grano de café.</p>
        </div>
      </div>
      <button type="button" class="btn btn-secondary primeros-pasos__listo" data-action="primeros-pasos-listo">Listo</button>`;
}

/**
 * Qué va en la celda: la guía abierta, su cierre o nada. Anota las marcas
 * solo con Inicio a la vista: un repintado de fondo (un fijo nuevo desde
 * Gastos) no gasta el cierre.
 * @param {typeof S} [state=S]
 * @returns {string}
 */
export function contenidoPrimerosPasos(state = S) {
  if (guiaAbierta(state)) {
    if (_enInicio()) _anotar(VISTA, state);
    return htmlPrimerosPasos(state);
  }
  const vistos = lugaresVistos(state);
  const toca = pasosHechos(state).hechos === 3 && vistos.includes(VISTA) && !vistos.includes(CERRADA);
  if (!_cierre && !toca) return '';
  if (!_cierre && _enInicio()) {
    _cierre = true;
    _anotar(CERRADA, state);
  }
  return htmlCierrePasos();
}

/**
 * ¿El cierre está a la vista o por salir? Mientras tanto Inicio no cuelga la
 * hamaca (ui/atencion-hoy.js): el momento es del cierre. Pura salvo por el
 * cierre en curso.
 * @param {typeof S} [state=S]
 */
export function cierreEnCurso(state = S) {
  if (_cierre) return true;
  const vistos = lugaresVistos(state);
  return pasosHechos(state).hechos === 3 && vistos.includes(VISTA) && !vistos.includes(CERRADA);
}

/** Pinta `#panel-primeros-pasos` en el teléfono; desde 1024px la deja oculta. */
export function renderPrimerosPasos() {
  const el = document.getElementById('panel-primeros-pasos');
  if (!el) return;
  const html = window.matchMedia?.(MQ_TELEFONO).matches === true ? contenidoPrimerosPasos(S) : '';
  el.hidden = !html;
  el.innerHTML = html;
  // El nombre de la celda es su título, que solo existe con contenido.
  if (html) el.setAttribute('aria-labelledby', 'primeros-pasos-t');
  else el.removeAttribute('aria-labelledby');
}

/** Solo para pruebas: olvida el cierre en curso. */
export function _reiniciarCierre() {
  _cierre = false;
}

/** Identidad estable para el coalescer de renders (PERF.6). */
function _render() {
  renderPrimerosPasos();
}

/** Se llama una vez desde bootstrap.js. */
export function initPrimerosPasos() {
  registrarRender(_render);
  EventBus.on('state:change', () => programarRender(_render));
  window.matchMedia?.(MQ_TELEFONO).addEventListener?.('change', () => programarRender(_render));
  // El cierre se va al salir de Inicio, o con "Listo".
  window.addEventListener('hashchange', () => {
    if (_cierre && !_enInicio()) { _cierre = false; programarRender(_render); }
  });
  registrarAccion('primeros-pasos-listo', () => {
    _cierre = false;
    _anotar(CERRADA);
    renderPrimerosPasos();
    // "Atención hoy" vuelve a mirar si cuelga la hamaca.
    EventBus.emit('state:change', { section: 'config' });
  });
}
