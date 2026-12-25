/**
 * primeros-pasos.js - lo que Inicio muestra en el teléfono mientras no hay
 * casi nada anotado (INI.10,
 * [ADR 271](../../docs/DECISIONS/271-primer-uso-nombre-y-donde-esta-tu-dinero.md)).
 *
 * Una sola cosa por vez, según los datos y sin guardar marcas:
 * - Sin cuentas: "¿Dónde tienes tu dinero?" y los lugares para tocar.
 * - Con cuentas y nada más: la pieza de Tino con lo primero que conviene
 *   anotar: un gasto o, si todo está en $0, el dinero que llegue.
 * - Con el primer gasto: ese gasto y cómo corregirlo.
 * Con algo más anotado, Inicio es el de siempre.
 *
 * En la misma celda, a quien sigue en Principiante y ya anota seguido, Finko
 * le propone una sola vez ver más detalle.
 *
 * Mientras tanto `#sec-dash` lleva `data-llegada` y styles/inicio.css deja a
 * la vista solo la cifra y esta celda. El escritorio no cambia.
 */

import { S, EventBus } from '../core/state.js';
import { save } from '../core/storage.js';
import { iconoDeCategoriaGasto } from '../core/constants.js';
import { bancoAvatar } from '../infra/bancos.js';
import { icon, iconoCategoria } from '../infra/icons.js';
import { htmlTinoSol } from '../infra/ilustraciones.js';
import { elegirNivel, nivelActual } from '../infra/nivel.js';
import { montosOcultos } from '../infra/privacidad.js';
import { registrarRender, programarRender, SALDO_MASCARA_CUENTA } from '../infra/render.js';
import { diasEntre } from '../infra/cotizaciones.js';
import { esc, f, fechaLegible, hoy, htmlEnLineas } from '../infra/utils.js';
import { registrarAccion } from './actions.js';
import { htmlTejasLugares } from './lugares.js';
import { mostrarToast } from './toast.js';

const MQ_TELEFONO = '(max-width: 1023.98px)';

/** Desde cuántos gastos y días tiene sentido proponer más detalle. */
const GASTOS_PARA_MAS_DETALLE = 12;
const DIAS_PARA_MAS_DETALLE = 14;

const _activas = (state) => (state.cuentas ?? []).filter(c => c.activa !== false);
const _hay = (lista) => (lista ?? []).length > 0;

/**
 * En qué momento de la llegada está la persona. Pura.
 * @param {typeof S} [state=S]
 * @returns {'lugares' | 'empezar' | 'primer-gasto' | null}
 */
export function llegada(state = S) {
  const algoMas = [state.ingresos, state.ingresosPuntuales, state.metas, state.apartados, state.inversiones, state.personales].some(_hay)
    || (state.compromisos ?? []).some(c => c.activo !== false)
    || Number(state.ahorro?.fondoEmergencia?.montoActual) > 0;
  const gastos = (state.gastos ?? []).length;
  if (algoMas || gastos > 1) return null;
  if (_activas(state).length === 0) return gastos ? null : 'lugares';
  return gastos ? 'primer-gasto' : 'empezar';
}

/** "En Nequi", o "En 3 lugares", con sus logos: va al pie de la pieza verde. */
export function htmlEnDonde(cuentas) {
  if (!cuentas.length) return '';
  const logos = cuentas.slice(0, 3).map(c => bancoAvatar(c.banco, c.icono)).join('');
  return `<span class="ini-donde__logos" aria-hidden="true">${logos}</span><span>En ${cuentas.length === 1 ? esc(cuentas[0].nombre) : `${cuentas.length} lugares`}</span>`;
}

/** Lo primero que conviene anotar. */
function _htmlEmpezar(state) {
  const enCero = _activas(state).every(c => !(Number(c.saldo) > 0));
  const [titulo, texto, accion, boton] = enCero
    ? ['Anota el dinero que te llegue', 'Tu pago, una venta o un regalo.', 'nuevo-ingreso-puntual', 'Anotar un ingreso']
    : ['Anota tu primer gasto', 'Un café, el bus o el almuerzo.', 'nuevo-gasto', 'Anotar un gasto'];
  return `
      <div class="ini-empezar${enCero ? ' ini-empezar--ingreso' : ''}">
        ${htmlTinoSol('anota', { tamano: 104, clase: 'ini-empezar__tino' })}
        <div class="ini-empezar__textos">
          <h2 class="ini-empezar__titulo" id="primeros-pasos-t">${titulo}</h2>
          <p>${texto}</p>
        </div>
        <button type="button" class="ini-boton ini-boton--dinero" data-action="${accion}">${boton}</button>
      </div>`;
}

function _htmlPrimerGasto(state, { oculto, hoyISO }) {
  const [g] = state.gastos;
  const cuenta = (state.cuentas ?? []).find(c => c.id === g.cuentaId);
  const cuando = g.fecha === hoyISO ? 'Hoy' : fechaLegible(g.fecha);
  return `
      <h2 class="ini-titulo ini-primer__titulo" id="primeros-pasos-t">Tu primer gasto</h2>
      <ul class="ini-renglones alternan" role="list"><li>
        <button type="button" class="ini-fila" data-parte="gast" data-action="editar-gasto" data-id="${esc(g.id)}">
          <span class="ini-icono" aria-hidden="true">${iconoCategoria(iconoDeCategoriaGasto(g.categoria, state.categoriasPersonalizadas))}</span>
          <span class="ini-fila__textos">
            <span class="ini-nombre">${esc(g.nota || g.compra?.negocio || g.categoria)}</span>
            <span class="ini-fila__dato">${htmlEnLineas([cuando, ...(cuenta ? [`Desde ${esc(cuenta.nombre)}`] : [])])}</span>
          </span>
          <span class="ini-fila__fin"><span class="ini-cifra">${oculto ? SALDO_MASCARA_CUENTA : f(g.monto)}</span></span>
        </button>
      </li></ul>
      <p class="ini-primer__nota">${icon('info')}<span>Si algo quedó mal, toca el gasto y corrígelo.</span></p>`;
}

/**
 * ¿Toca proponer más detalle? Una vez, a quien lleva dos semanas anotando y
 * sigue en Principiante. Pura.
 * @param {typeof S} state
 * @param {string} hoyISO
 */
export function tocaMasDetalle(state, hoyISO) {
  const { masDetalleVisto, primerUsoISO } = state.config ?? {};
  return nivelActual() === 'principiante' && !masDetalleVisto
    && (state.gastos ?? []).length >= GASTOS_PARA_MAS_DETALLE
    && (!primerUsoISO || diasEntre(primerUsoISO, hoyISO) >= DIAS_PARA_MAS_DETALLE);
}

function _htmlMasDetalle(state) {
  return `
      <div class="ini-detalle">
        <span class="ini-icono" aria-hidden="true">${icon('lightbulb')}</span>
        <div>
          <h2 class="ini-detalle__titulo" id="primeros-pasos-t">¿Quieres ver más detalle?</h2>
          <p>${htmlEnLineas([`Ya anotaste ${state.gastos.length} gastos`, 'Puedes ver límites, metas y comparaciones'])}</p>
        </div>
        <div class="ini-detalle__botones">
          <button type="button" class="ini-boton" data-action="mas-detalle" data-probar>Probar</button>
          <button type="button" class="ini-hoja__enlace" data-action="mas-detalle">Así estoy bien</button>
        </div>
        <p class="ini-detalle__nota">Lo cambias cuando quieras en Ajustes.</p>
      </div>`;
}

/**
 * Lo que va en la celda, o ''.
 * @param {typeof S} [state=S]
 * @param {{ oculto?: boolean, hoyISO?: string }} [opciones]
 */
export function htmlPrimerosPasos(state = S, { oculto = false, hoyISO = hoy() } = {}) {
  const momento = llegada(state);
  if (momento === 'empezar') return _htmlEmpezar(state);
  if (momento === 'primer-gasto') return _htmlPrimerGasto(state, { oculto, hoyISO });
  if (momento === null && tocaMasDetalle(state, hoyISO)) return _htmlMasDetalle(state);
  return '';
}

/** Pinta los lugares, el pie de la cifra y la celda; en el computador, nada. */
export function renderPrimerosPasos() {
  const enTelefono = window.matchMedia?.(MQ_TELEFONO).matches === true;
  const momento = enTelefono ? llegada(S) : null;
  const seccion = document.getElementById('sec-dash');
  if (momento) seccion?.setAttribute('data-llegada', momento);
  else seccion?.removeAttribute('data-llegada');

  const lugares = document.getElementById('hero-lugares');
  if (lugares) lugares.innerHTML = enTelefono && _activas(S).length === 0 ? htmlTejasLugares() : '';
  const nombre = document.getElementById('hero-lugares-nombre');
  if (nombre) nombre.textContent = S.perfil?.nombre ? `Hola, ${S.perfil.nombre}` : 'Hola';
  const donde = document.getElementById('hero-en-donde');
  if (donde) {
    donde.innerHTML = momento ? htmlEnDonde(_activas(S)) : '';
    donde.hidden = !donde.innerHTML;
  }

  const el = document.getElementById('panel-primeros-pasos');
  if (!el) return;
  const html = enTelefono ? htmlPrimerosPasos(S, { oculto: montosOcultos('dash') }) : '';
  el.hidden = !html;
  el.innerHTML = html;
  // El nombre de la celda es su título, que solo existe con contenido.
  if (html) el.setAttribute('aria-labelledby', 'primeros-pasos-t');
  else el.removeAttribute('aria-labelledby');
}

function _responderMasDetalle(el) {
  S.config.masDetalleVisto = true;
  save();
  if (el?.hasAttribute('data-probar') && elegirNivel('intermedio')) {
    mostrarToast({ titulo: 'Ahora ves más detalle', detalle: 'Estás en Intermedio. Lo cambias en Ajustes.' });
  }
  EventBus.emit('state:change', { section: 'config' });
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
  registrarAccion('mas-detalle', _responderMasDetalle);
}
