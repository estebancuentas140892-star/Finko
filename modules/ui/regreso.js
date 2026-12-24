/**
 * regreso.js - "Qué bueno verte": la tarjeta de Inicio para quien vuelve
 * después de varios días y la hoja "Ponte al día" (REG.1,
 * [ADR 268](../../docs/DECISIONS/268-regreso-sin-regano.md)).
 *
 * La hoja trae lo que Finko ya sabe (el saldo de cada cuenta y los pagos
 * pendientes) y la persona cambia solo lo que no esté bien. Nada se guarda
 * hasta "Listo". Las reglas viven en `infra/regreso.js`.
 *
 * "Cuéntaselo a Finko" y "Usar el extracto" cierran la hoja: lo escrito queda
 * en `_borrador` y la tarjeta sigue en Inicio con "Seguir", porque lo que se
 * anote por ese camino cambia la diferencia que falta por explicar.
 *
 * Solo en el teléfono, como "Tus primeros pasos".
 */

import { S, EventBus } from '../core/state.js';
import { save } from '../core/storage.js';
import { esc, f, hoy } from '../infra/utils.js';
import { icon } from '../infra/icons.js';
import { htmlTinoSol } from '../infra/ilustraciones.js';
import { registrarRender, programarRender, SALDO_MASCARA_CUENTA } from '../infra/render.js';
import { montosOcultos } from '../infra/privacidad.js';
import { nombreCortoCuenta } from '../infra/cuenta-helper.js';
import { guardar, editar } from '../infra/crud.js';
import { miles, desdeMiles } from '../infra/miles.js';
import { pagosPendientesDelMes } from '../infra/estado-obligacion.js';
import { loQueBaja } from '../infra/interes-deuda.js';
import { gastoDePagoCompromiso, bajarSaldoDeuda, esCompromisoDeuda, cambioDelPago } from '../infra/pago-compromiso.js';
import { situacionDelFijo } from '../infra/vencimientos.js';
import { esFijoEnOtraMoneda } from '../infra/monedas.js';
import { diaDelProximo } from '../infra/fila-pago.js';
import { compromisosProximos } from '../dominio/compromisos/logic.js';
import { regresoPendiente, planDelRegreso, fraseDelRegreso } from '../infra/regreso.js';
import { registrarAccion, dispatch } from './actions.js';
import { abrirModal, cerrarModal } from './modales.js';

const MQ_TELEFONO = '(max-width: 1023.98px)';

/** Lo escrito en la hoja cuando se salió a contar un gasto o a leer el extracto. */
let _borrador = null;

const _m = (n) => (montosOcultos('dash') ? SALDO_MASCARA_CUENTA : f(n));
const _overlay = () => document.getElementById('modal-regreso');
const _cuentas = () => (S.cuentas ?? []).filter(c => c.activa !== false);
const _pagos = () => pagosPendientesDelMes(S.compromisos ?? [], S.gastos ?? [], hoy().slice(0, 7), hoy());

// ── LA TARJETA ───────────────────────────────────────────────────

/**
 * @param {'corto'|'largo'} tipo
 * @param {{ nombre?: string, sigue?: boolean }} [datos] `sigue`: hay algo a medio llenar.
 * @returns {string}
 */
export function htmlTarjetaRegreso(tipo, { nombre = '', sigue = false } = {}) {
  const largo = tipo === 'largo';
  const titulo = sigue ? 'Sigue donde ibas' : `Qué bueno verte${nombre ? `, ${esc(nombre)}` : ''}`;
  let texto = largo
    ? 'No tienes que llenar lo que pasó. Dinos cuánto tienes hoy y seguimos.'
    : 'Pongámonos al día en un minuto, con lo que recuerdes.';
  if (sigue) texto = 'Lo que cambiaste sigue ahí. Falta tocar «Listo».';
  let boton = largo ? 'Empezar desde hoy' : 'Ponerme al día';
  if (sigue) boton = 'Seguir';
  return `
      <div class="regreso__cabeza">
        ${htmlTinoSol('saluda', { tamano: 72, clase: 'regreso__tino' })}
        <div class="regreso__textos">
          <h2 class="regreso__titulo" id="regreso-t">${titulo}</h2>
          <p class="regreso__d">${texto}</p>
        </div>
      </div>
      <div class="regreso__botones">
        <button type="button" class="btn btn-primary" data-action="regreso-abrir">${boton}</button>
        <button type="button" class="btn btn-secondary" data-action="regreso-ahora-no">Ahora no</button>
      </div>`;
}

/** Pinta `#panel-regreso` en el teléfono; sin nada que decir queda oculta. */
export function renderRegreso() {
  const el = document.getElementById('panel-regreso');
  if (!el) return;
  const movil = window.matchMedia?.(MQ_TELEFONO).matches === true;
  const tipo = movil ? (_borrador?.tipo ?? regresoPendiente(S, hoy())) : null;
  const html = tipo ? htmlTarjetaRegreso(tipo, { nombre: S.perfil?.nombre, sigue: _borrador !== null }) : '';
  el.hidden = !html;
  if (el.innerHTML !== html) el.innerHTML = html;
  if (html) el.setAttribute('aria-labelledby', 'regreso-t');
  else el.removeAttribute('aria-labelledby');
}

/** El campo mide lo que su valor, para que el $ quede pegado a la cifra. */
const _ancho = (valor) => Math.max(3, String(valor).length);

// ── LA HOJA ──────────────────────────────────────────────────────

/**
 * @param {{ tipo: 'corto'|'largo', cuentas: Array<{ id: string, nombre: string, saldo: number }>,
 *   pagos: Array<{ id: string, descripcion: string, monto: number, periodos?: number }>,
 *   borrador?: { saldos: Record<string, string>, pagados: string[] } | null }} datos
 * @returns {string}
 */
export function htmlPonteAlDia({ tipo, cuentas, pagos, borrador = null }) {
  const filasCuenta = cuentas.map((c) => {
    const valor = borrador?.saldos?.[c.id] ?? miles(Math.round(c.saldo));
    return `
          <label class="regreso__fila">
            <span class="regreso__nombre">${esc(c.nombre)}</span>
            <span class="regreso__monto"><span aria-hidden="true">$</span><input class="regreso__campo" type="text" style="--cifras:${_ancho(valor)}" inputmode="numeric" autocomplete="off"
              data-miles data-regreso-cuenta="${esc(c.id)}" value="${esc(valor)}" aria-label="Cuánto tienes en ${esc(c.nombre)}">${icon('edit')}</span>
          </label>`;
  }).join('');
  const filasPago = pagos.map((p) => {
    const si = borrador?.pagados?.includes(p.id) === true;
    const opcion = (valor, texto, marcada) => `
              <label class="regreso__opcion"><input type="radio" class="sr-only" name="regreso-pago-${esc(p.id)}" value="${valor}"${marcada ? ' checked' : ''}><span>${icon('check')}${texto}</span></label>`;
    return `
          <fieldset class="regreso__fila" data-regreso-pago="${esc(p.id)}">
            <legend class="sr-only">¿Ya pagaste ${esc(p.descripcion)}?</legend>
            <span class="regreso__nombre">${esc(p.descripcion)}<small>${p.periodos > 1 ? `${p.periodos} pagos, ` : ''}${f(p.monto)}</small></span>
            <span class="regreso__opciones">${opcion('si', 'Sí', si)}${opcion('no', 'Todavía no', !si && borrador !== null)}
            </span>
          </fieldset>`;
  }).join('');
  const fila = (accion, icono, titulo, sub) => `
          <button type="button" class="regreso__fila" data-action="regreso-ir" data-destino="${accion}">
            <span class="regreso__teja" aria-hidden="true">${icon(icono)}</span>
            <span class="regreso__nombre">${titulo}<small>${sub}</small></span>
            ${icon('chevron-right')}
          </button>`;
  return `
      <form class="regreso-hoja" id="form-regreso" novalidate>
        <section>
          <h3 class="regreso__pregunta">¿Tienes esto hoy?</h3>
          <div class="regreso__caja">${filasCuenta}
          </div>
        </section>${pagos.length ? `
        <section>
          <h3 class="regreso__pregunta">${pagos.length === 1 ? '¿Ya lo pagaste?' : '¿Ya los pagaste?'}</h3>
          <div class="regreso__caja">${filasPago}
          </div>
        </section>` : ''}
        <p class="regreso__diferencia" id="regreso-diferencia" role="status"></p>${tipo === 'largo' ? '' : `
        <section>
          <h3 class="regreso__pregunta">Si recuerdas algo más</h3>
          <div class="regreso__caja">${fila('gasto-elegir-forma', 'micro', 'Cuéntaselo a Finko', 'Hablando o escribiendo')}${fila('escanear-abrir', 'doc', 'Usar el extracto del banco', 'Finko lo lee por ti')}
          </div>
        </section>`}
        <button type="button" class="btn btn-primary regreso__listo" data-action="regreso-listo">Listo, estoy al día</button>
      </form>`;
}

/**
 * El cierre: cuánto tienes y qué sigue.
 * @param {{ total: string, faltan: string[], proximo: { nombre: string, monto: string, cuando: string } | null }} datos
 */
export function htmlRegresoListo({ total, faltan, proximo }) {
  let sigue = '';
  if (faltan.length) {
    sigue = faltan.length === 1 ? ` Queda por pagar ${esc(faltan[0])}.` : ` Quedan ${faltan.length} pagos por hacer.`;
  } else if (proximo) {
    sigue = ` Lo próximo es ${esc(proximo.nombre)}, <b>${proximo.monto}</b>, el ${esc(proximo.cuando)}.`;
  }
  return `
      <div class="regreso-fin">
        ${htmlTinoSol('celebra', { tamano: 120 })}
        <h3 class="regreso-fin__titulo" id="regreso-fin-t" tabindex="-1">${faltan.length ? 'Tus cuentas están al día' : 'Ya estás al día'}</h3>
        <p class="regreso-fin__d">Tienes <b>${total}</b>.${sigue}</p>
        <button type="button" class="btn btn-primary regreso__listo" data-action="modal-close">Ver mi Inicio</button>
      </div>`;
}

/** Lo que dice la hoja ahora. Un campo vacío deja la cuenta como estaba. */
function _leer(form) {
  const cuentas = _cuentas().map((c) => {
    const saldo = Number(c.saldo) || 0;
    const campo = form.querySelector(`[data-regreso-cuenta="${CSS.escape(c.id)}"]`);
    const escrito = desdeMiles(campo?.value ?? '');
    const igual = escrito === '' || Number(escrito) === Math.round(saldo);
    return { id: c.id, saldo, real: igual ? saldo : Number(escrito) };
  });
  const marcados = new Set([...form.querySelectorAll('[data-regreso-pago]')]
    .filter(x => x.querySelector('input:checked')?.value === 'si').map(x => x.dataset.regresoPago));
  const pendientes = _pagos();
  return { cuentas, pendientes, pagos: pendientes.filter(p => marcados.has(p.id)) };
}

function _decirDiferencia() {
  const form = document.getElementById('form-regreso');
  const el = document.getElementById('regreso-diferencia');
  if (!form || !el) return;
  form.querySelectorAll('.regreso__campo').forEach((c) => { c.style.setProperty('--cifras', _ancho(c.value)); });
  const { cuentas, pagos } = _leer(form);
  const texto = fraseDelRegreso(planDelRegreso(cuentas, pagos), pagos.map(p => ({ id: p.id, nombre: p.descripcion })));
  if (el.textContent !== texto) el.textContent = texto;
}

function _abrir() {
  const overlay = _overlay();
  const cuerpo = overlay?.querySelector('.modal__body');
  if (!cuerpo) return;
  const tipo = _borrador?.tipo ?? regresoPendiente(S, hoy()) ?? 'corto';
  overlay.dataset.tipo = tipo;
  overlay.classList.remove('regreso--fin');
  cuerpo.innerHTML = htmlPonteAlDia({
    tipo,
    cuentas: _cuentas().map(c => ({ id: c.id, nombre: nombreCortoCuenta(c), saldo: Number(c.saldo) || 0 })),
    pagos: _pagos(),
    borrador: _borrador,
  });
  _borrador = null;
  _decirDiferencia();
  abrirModal(overlay);
}

/** Sale a contar un gasto o a leer el extracto, sin perder lo escrito. */
function _irA(el, e) {
  const form = document.getElementById('form-regreso');
  if (!form) return;
  const { cuentas, pagos } = _leer(form);
  // Solo lo que cambió: el saldo de las demás puede moverse con lo que se anote.
  const saldos = Object.fromEntries(cuentas.filter(c => c.real !== c.saldo).map(c => [c.id, miles(c.real)]));
  _borrador = { tipo: _overlay().dataset.tipo, saldos, pagados: pagos.map(p => p.id) };
  cerrarModal(_overlay());
  renderRegreso();
  const b = document.createElement('button');
  b.dataset.action = el.dataset.destino;
  dispatch(b, e);
}

function _anotarVisto() {
  if (!S.config) S.config = {};
  S.config.regresoVisto = hoy();
  save();
  EventBus.emit('state:change', { section: 'config' });
}

/** Anota los pagos y deja cada cuenta en lo que la persona tiene. */
function _guardar(plan, pagos) {
  for (const { id, monto, cuentaId } of plan.pagos) {
    const comp = S.compromisos.find(c => c.id === id);
    if (!comp) continue;
    const periodos = pagos.find(p => p.id === id)?.periodos ?? 1;
    const periodo = esFijoEnOtraMoneda(comp) ? situacionDelFijo(comp, S.gastos ?? [], hoy()).fecha : null;
    // Sin 4x1000: la cuenta queda en el saldo que la persona dijo, que ya lo trae.
    const g = gastoDePagoCompromiso(comp, { monto, fecha: hoy(), cuentaId, periodos, cambio: cambioDelPago(comp, { pesos: monto, total: monto, periodos, periodo }) });
    if (esCompromisoDeuda(comp)) bajarSaldoDeuda(comp, loQueBaja(g));
    const cuenta = cuentaId && S.cuentas.find(c => c.id === cuentaId);
    if (cuenta) editar('cuentas', cuentaId, { saldo: (Number(cuenta.saldo) || 0) - monto });
  }
  // Lo que queda sin explicar deja su fila, como igualar el saldo a mano (ADR 143 D3).
  for (const { cuentaId, monto } of plan.ajustes) {
    const saldoAntes = Number(S.cuentas.find(c => c.id === cuentaId)?.saldo) || 0;
    const saldoDespues = Math.round((saldoAntes + monto) * 100) / 100;
    editar('cuentas', cuentaId, { saldo: saldoDespues });
    guardar('ajustesSaldo', { cuentaId, fecha: hoy(), monto, saldoAntes, saldoDespues });
  }
}

function _listo() {
  const overlay = _overlay();
  const form = document.getElementById('form-regreso');
  if (!form) return;
  const { cuentas, pagos } = _leer(form);
  _guardar(planDelRegreso(cuentas, pagos), pagos);
  _anotarVisto();
  delete overlay.dataset.cambios;

  const [p] = compromisosProximos(S.compromisos ?? [], 31, new Date(), S.gastos ?? []).filter(c => c.diasRestantes > 0);
  overlay.classList.add('regreso--fin');
  overlay.querySelector('.modal__body').innerHTML = htmlRegresoListo({
    total: _m(_cuentas().reduce((a, c) => a + (Number(c.saldo) || 0), 0)),
    faltan: _pagos().map(x => x.descripcion),
    proximo: p ? { nombre: p.descripcion, monto: _m(Number(p.monto ?? p.cuotaMensual) || 0), cuando: diaDelProximo(p.diasRestantes) } : null,
  });
  document.getElementById('regreso-fin-t')?.focus();
}

/** Identidad estable para el coalescer de renders (PERF.6). */
function _render() {
  renderRegreso();
}

/** Se llama una vez desde bootstrap.js. */
export function initRegreso() {
  registrarRender(_render);
  EventBus.on('state:change', () => programarRender(_render));
  window.matchMedia?.(MQ_TELEFONO).addEventListener?.('change', () => programarRender(_render));
  registrarAccion('regreso-abrir', _abrir);
  registrarAccion('regreso-ahora-no', () => { _borrador = null; _anotarVisto(); });
  registrarAccion('regreso-ir', _irA);
  registrarAccion('regreso-listo', _listo);
  const overlay = _overlay();
  overlay?.addEventListener('input', _decirDiferencia);
  overlay?.addEventListener('change', _decirDiferencia);
  overlay?.addEventListener('submit', (e) => { e.preventDefault(); _listo(); });
}
