/**
 * ui/inicio-plan.js - "Ver opciones" cuando no alcanza (INI.9b, [ADR 270](../../docs/DECISIONS/270-inicio-por-niveles-en-el-telefono.md) D8 y D9).
 *
 * Una sola hoja, con tres caras:
 * 1. ¿Puedes usar tu fondo? Solo si hay fondo y no se ha dicho.
 * 2. ¿Hasta cuándo? Solo si el fondo tiene una fecha.
 * 3. Las opciones, para guardar un plan.
 *
 * Guardar un plan no mueve dinero: Inicio lo recuerda en lugar de repetir
 * cuánto falta. Las cuentas y los textos salen de `infra/plan-pagos.js`.
 */

import { S, EventBus } from '../core/state.js';
import { save } from '../core/storage.js';
import { f, esc, hoy } from '../infra/utils.js';
import { icon } from '../infra/icons.js';
import { montosOcultos } from '../infra/privacidad.js';
import { cualesPagos, dineroDeInicio, ingresosPorLlegar, pagosDeInicio, yaCuentaIngresos } from '../infra/inicio.js';
import { opcionesParaPagar, pagoQueNoAlcanza, planVigente, recordarEl, textoDelPlan } from '../infra/plan-pagos.js';
import { calcularTotalCuentas } from '../dominio/tesoreria/logic/cuentas.js';
import { registrarAccion } from './actions.js';
import { MASCARA } from './inicio-mes.js';
import { abrirModal, cerrarModal } from './modales.js';

const _hoja = () => document.getElementById('modal-inicio-plan');

/** Las cifras de Inicio y el pago que no alcanza, con el estado de este momento. */
function _situacion() {
  const hoyISO = hoy();
  const datos = { compromisos: S.compromisos ?? [], gastos: S.gastos ?? [], ingresos: S.ingresos ?? [], ingresosPuntuales: S.ingresosPuntuales ?? [], hoyISO };
  const dinero = dineroDeInicio({ disponible: calcularTotalCuentas(S.cuentas), ahorro: S.ahorro, ...datos });
  const pagos = pagosDeInicio(datos);
  const pago = dinero?.minimo < 0 ? pagoQueNoAlcanza(pagos, dinero.libre, ingresosPorLlegar({ ...datos, dias: dinero.dias - 1 })) : null;
  return { dinero, pago, vencido: pagos.ahora.some(p => p.dias < 0), hoyISO };
}

/** El plan guardado, dicho con palabras; null si no hay o ya no sirve. */
export function planDeInicio() {
  const s = _situacion();
  const plan = planVigente(S.config?.planPagos, s.dinero, s.hoyISO);
  return plan ? textoDelPlan(plan, s) : null;
}

// ── LAS TRES CARAS (puras) ───────────────────────────────────────

const _RESPUESTAS = [
  { id: 'mano', icono: 'check', titulo: 'Sí, hoy mismo', texto: 'Está en una billetera, en una cuenta con tarjeta o en efectivo.' },
  { id: 'banco', icono: 'cuentas', titulo: 'Sí, pero tengo que ir al banco', texto: 'No se puede sacar por celular ni por cajero.' },
  { id: 'fecha', icono: 'lock', titulo: 'No, tiene una fecha', texto: 'Está en un CDT o en algo parecido.' },
];

const _cabeza = (titulo, sub) => `
    <header class="ini-hoja__cabeza">
      <h2 class="ini-hoja__titulo" id="inicio-plan-titulo" tabindex="-1">${titulo}</h2>
      <p class="ini-hoja__sub">${sub}</p>
    </header>`;

/** @param {string} actual la respuesta que ya había, si se está cambiando. */
export function htmlPregunta(actual = '') {
  const filas = _RESPUESTAS.map(r => `
      <li><button type="button" class="ini-opcion${r.id === actual ? ' ini-opcion--actual' : ''}" data-action="inicio-fondo-responder" data-acceso="${r.id}"${r.id === actual ? ' aria-current="true"' : ''}>
        ${icon(r.icono, 'icon ini-opcion__icono')}
        <span class="ini-opcion__textos"><b>${r.titulo}</b><span>${r.texto}</span></span>
        ${icon('chevron-right', 'icon ini-chev')}
      </button></li>`).join('');
  return `${_cabeza('¿Puedes usar tu fondo?', actual ? 'Cámbialo si ya no es así.' : 'Te lo preguntamos una sola vez.')}
    <ul class="ini-hoja__cuerpo juntas" role="list">${filas}</ul>
    <div class="ini-hoja__pie">
      ${actual
    ? '<a class="ini-hoja__enlace" href="#fondo" data-action="ir-a-seccion">Ver mi fondo</a>'
    : '<button type="button" class="ini-hoja__enlace" data-action="modal-close">Ahora no</button>'}
    </div>`;
}

export function htmlHastaCuando(hasta, hoyISO) {
  return `
    <form id="form-inicio-fondo-fecha" novalidate>
      ${_cabeza('¿Hasta qué día?', 'Ese día puedes volver a usar tu fondo.')}
      <div class="ini-hoja__cuerpo">
        <label class="ini-campo"><span>Fecha</span>
          <input class="input" type="date" name="hasta" value="${esc(hasta ?? '')}" min="${esc(hoyISO)}"></label>
      </div>
      <div class="ini-hoja__pie">
        <button type="submit" class="ini-boton ini-boton--dinero">Guardar</button>
        <button type="button" class="ini-hoja__enlace" data-action="inicio-fondo-sin-fecha">No sé la fecha</button>
      </div>
    </form>`;
}

export function htmlOpciones({ dinero, pago, vencido, hoyISO }, elegida = '') {
  const opciones = opcionesParaPagar({ dinero, pago, vencido, hoyISO });
  const sePuede = opciones.filter(o => o.id !== 'no');
  const marcada = sePuede.some(o => o.id === elegida) ? elegida : sePuede[0].id;
  const filas = opciones.map((o) => {
    const dentro = `${icon(o.icono, 'icon ini-opcion__icono')}
        <span class="ini-opcion__textos"><b>${o.titulo}</b><span>${esc(o.texto)}</span></span>`;
    return o.id === 'no'
      ? `<div class="ini-opcion ini-opcion--no">${dentro}</div>`
      : `<label class="ini-opcion ini-opcion--elegir"><input type="radio" class="sr-only" name="plan" value="${o.id}"${o.id === marcada ? ' checked' : ''}>${dentro}
        <span class="ini-opcion__marca casilla casilla--derecha" aria-hidden="true">${icon('check')}</span></label>`;
  }).join('');
  const nota = sePuede.some(o => o.id === 'fondo')
    ? '<p class="ini-hoja__nota">El fondo es para cuando algo no alcanza. Tú decides si es el momento.</p>' : '';
  return `
    <form id="form-inicio-plan" novalidate>
      ${_cabeza(`Te faltan ${f(-dinero.minimo)}`, `Para tus pagos ${cualesPagos(dinero)}${yaCuentaIngresos(dinero) ? ', contando lo que te llega antes' : ''}`)}
      <div class="ini-hoja__cuerpo"><div class="ini-opciones juntas casillas" role="radiogroup" aria-labelledby="inicio-plan-titulo">${filas}</div>${nota}</div>
      <div class="ini-hoja__pie">
        <button type="submit" class="ini-boton ini-boton--dinero">Guardar mi plan</button>
        <button type="button" class="ini-hoja__enlace" data-action="modal-close">Decidir después</button>
      </div>
    </form>`;
}

// ── DOM ──────────────────────────────────────────────────────────

function _pintar(html) {
  const cuerpo = document.getElementById('inicio-plan-body');
  if (!cuerpo) return;
  // Con el ojo cerrado tampoco se dicen aquí.
  cuerpo.innerHTML = montosOcultos('dash') ? html.replace(/\$\s?[\d.]+/g, MASCARA) : html;
  cuerpo.scrollTop = 0;
  if (_hoja().hasAttribute('data-open')) document.getElementById('inicio-plan-titulo')?.focus();
  else abrirModal(_hoja());
}

/** Las opciones o, si ya no falta nada, cierra. */
function _verOpciones() {
  const s = _situacion();
  if (!s.pago) { cerrarModal(_hoja()); return; }
  _pintar(htmlOpciones(s, S.config?.planPagos?.tipo));
}

function _abrirOpciones() {
  const { dinero } = _situacion();
  if (dinero?.guardado > 0 && !dinero.acceso) _pintar(htmlPregunta());
  else _verOpciones();
}

function _guardarAcceso(acceso, accesoHasta = null) {
  Object.assign(S.ahorro.fondoEmergencia, { acceso, accesoHasta });
  save();
  EventBus.emit('state:change', { section: 'ahorro' });
  _verOpciones();
}

function _responder(el) {
  const { acceso } = el.dataset;
  if (acceso === 'fecha') _pintar(htmlHastaCuando(S.ahorro.fondoEmergencia.accesoHasta, hoy()));
  else _guardarAcceso(acceso);
}

function _guardarPlan(tipo) {
  const { pago, hoyISO } = _situacion();
  if (!S.config || typeof S.config !== 'object') S.config = {};
  S.config.planPagos = { tipo, mes: hoyISO.slice(0, 7), hasta: tipo === 'esperar' ? recordarEl(pago?.dias ?? 0, hoyISO) : null };
  save();
  EventBus.emit('state:change', { section: 'config' });
  cerrarModal(_hoja());
}

/** @param {SubmitEvent} e */
function _alEnviar(e) {
  e.preventDefault();
  const datos = new FormData(e.target);
  if (e.target.id === 'form-inicio-plan') _guardarPlan(String(datos.get('plan')));
  // Una fecha que ya pasó es lo mismo que poder usarlo hoy.
  else {
    const hasta = String(datos.get('hasta') ?? '');
    if (hasta && hasta <= hoy()) _guardarAcceso('mano');
    else _guardarAcceso('fecha', hasta || null);
  }
}

/** Se llama una vez desde bootstrap.js. */
export function initInicioPlan() {
  registrarAccion('inicio-opciones', _abrirOpciones);
  registrarAccion('inicio-fondo-acceso', () => _pintar(htmlPregunta(_situacion().dinero?.acceso)));
  registrarAccion('inicio-fondo-responder', _responder);
  registrarAccion('inicio-fondo-sin-fecha', () => _guardarAcceso('fecha'));
  _hoja()?.addEventListener('submit', _alEnviar);
}
