/**
 * regreso.js - "Qué bueno verte": la ventana que recibe a quien vuelve
 * después de varios días ([ADR 337](../../docs/DECISIONS/337-que-bueno-verte-en-una-ventana.md))
 * y la hoja "Ponte al día" (REG.1, [ADR 268](../../docs/DECISIONS/268-regreso-sin-regano.md)).
 *
 * La hoja trae lo que Finko ya sabe (el saldo de cada cuenta y los pagos
 * pendientes) y la persona cambia solo lo que no esté bien. Nada se guarda
 * hasta "Listo". Las reglas viven en `infra/regreso.js`.
 *
 * "Cuéntaselo a Finko" y "Usar el extracto" cierran la hoja: lo escrito queda
 * en `_borrador`. Mientras no se toque "Listo", Inicio guarda una tarjeta con
 * "Seguir", porque lo que se anote por ese camino cambia la diferencia que
 * falta por explicar.
 *
 * Mientras no diga cuánto tiene, Inicio se lo pregunta en Pendientes:
 * "¿Todavía tienes eso?" ([ADR 377](../../docs/DECISIONS/377-los-tres-casos-de-inicio.md) D2).
 * Con una sola cuenta y nada más por revisar, contesta sin abrir la hoja.
 *
 * Solo en el teléfono, como "Tus primeros pasos".
 */

import { S, EventBus } from '../core/state.js';
import { save } from '../core/storage.js';
import { esc, f, hoy, fechaDiaMes } from '../infra/utils.js';
import { icon } from '../infra/icons.js';
import { htmlTinoSol } from '../infra/ilustraciones.js';
import { registrarRender, programarRender, programarRenderDeInicio, nombreParaSaludar, SALDO_MASCARA_CUENTA } from '../infra/render.js';
import { montosOcultos } from '../infra/privacidad.js';
import { nombreCortoCuenta } from '../infra/cuenta-helper.js';
import { guardar, editar, eliminar } from '../infra/crud.js';
import { cifraDeInicio } from '../infra/inicio.js';
import { announce } from '../infra/a11y.js';
import { miles, desdeMiles } from '../infra/miles.js';
import { pagosPendientesDelMes } from '../infra/estado-obligacion.js';
import { loQueBaja } from '../infra/interes-deuda.js';
import { gastoDePagoCompromiso, bajarSaldoDeuda, esCompromisoDeuda, cambioDelPago } from '../infra/pago-compromiso.js';
import { situacionDelFijo } from '../infra/vencimientos.js';
import { esFijoEnOtraMoneda } from '../infra/monedas.js';
import { diaDelProximo } from '../infra/fila-pago.js';
import { compromisosProximos, pendientesDeObligacion } from '../dominio/compromisos/logic.js';
import { regresoDesde, regresoPendiente, tipoDeRegreso, cobrosSinAnotar, planDelRegreso, fraseDelRegreso } from '../infra/regreso.js';
import { registrarAccion, dispatch } from './actions.js';
import { MASCARA } from './inicio-mes.js';
import { abrirModal, cerrarModal } from './modales.js';
import { mostrarEnHoja, repintarGrupos, seResolvio } from './por-resolver.js';
import { mostrarToast } from './toast.js';

const MQ_TELEFONO = '(max-width: 1023.98px)';

/** Lo escrito en la hoja cuando se salió a contar un gasto o a leer el extracto. */
let _borrador = null;

/** La hoja que se empezó y no se terminó: Inicio ofrece seguirla. Vive en memoria. */
let _empezada = null;

const _m = (n) => (montosOcultos('dash') ? SALDO_MASCARA_CUENTA : f(n));
const _overlay = () => document.getElementById('modal-regreso');
const _cuentas = () => (S.cuentas ?? []).filter(c => c.activa !== false);
/** Lo vencido o de hoy, con las fechas de cobro que siguen sin pagar. */
const _pagos = () => pagosPendientesDelMes(S.compromisos ?? [], S.gastos ?? [], hoy().slice(0, 7), hoy())
  .map(p => ({ ...p, fechas: pendientesDeObligacion(S.compromisos.find(c => c.id === p.id), S.gastos ?? [], hoy()).pendientes }));
const _cobros = () => cobrosSinAnotar(S, hoy());

// ── LA VENTANA ───────────────────────────────────────────────────

/**
 * Dice qué se va a revisar, para que se sepa cuánto cuesta. Nunca cuántos
 * días pasaron (ADR 268 D1).
 * @param {'corto'|'largo'} tipo
 * @param {{ nombre?: string, pagos?: number }} [datos] `pagos`: los que se preguntan.
 * @returns {string}
 */
export function htmlVerte(tipo, { nombre = '', pagos = 0 } = {}) {
  const largo = tipo === 'largo';
  const cuales = pagos === 0 ? '' : pagos === 1 ? ' y un pago' : ` y ${pagos} pagos`;
  const texto = largo
    ? 'No tienes que llenar lo que pasó. Dinos cuánto tienes hoy y seguimos.'
    : `Revisemos cuánto tienes hoy${cuales}. Es un minuto.`;
  return `
      ${htmlTinoSol('despertando', { clase: 'tino-asomado verte__tino' })}
      <div class="verte__cuerpo">
        <h2 class="verte__titulo" id="verte-t">Qué bueno verte${nombre ? `, ${esc(nombre)}` : ''}</h2>
        <p class="verte__d" id="verte-d">${texto}</p>
      </div>
      <button type="button" class="ini-boton ini-boton--dinero verte__si" data-action="regreso-abrir">${largo ? 'Empezar desde hoy' : 'Ponerme al día'}</button>
      <button type="button" class="ini-boton verte__no" data-action="regreso-ahora-no">Ahora no</button>`;
}

const _ventana = () => document.getElementById('modal-verte');

/**
 * Abre "Qué bueno verte" si toca, solo en Inicio y sin otra ventana abierta:
 * si hay una, saluda la próxima vez que se abra Finko. Una vez al día hasta
 * terminar "Ponte al día" (ADR 341): al abrirla ya queda vista por hoy.
 * @returns {boolean} Si se abrió.
 */
export function saludarAlVolver() {
  const ventana = _ventana();
  const tipo = regresoPendiente(S, hoy());
  if (!ventana || !tipo || !window.matchMedia?.(MQ_TELEFONO).matches) return false;
  if (document.body.classList.contains('kid') || !document.querySelector('#sec-dash.active')) return false;
  if (document.querySelector('.modal-overlay[data-open]')) return false;
  ventana.querySelector('.verte').innerHTML = htmlVerte(tipo, { nombre: nombreParaSaludar((S.perfil?.nombre ?? '').trim()), pagos: _pagos().length });
  abrirModal(ventana);
  _anotarVisto(regresoDesde(S, hoy()));
  return true;
}

// ── "¿TODAVÍA TIENES ESO?" ───────────────────────────────────────

/**
 * La pregunta de Inicio, en Pendientes. Si un sueldo debió llegar, no basta
 * con decir que sigue igual: hay que revisarlo.
 * @param {ReturnType<typeof import('../infra/inicio.js').dineroDeInicio>} dinero
 * @returns {import('./inicio-grupos.js').Cosa|null}
 */
export function cosaDelRegreso(dinero) {
  if (_empezada || !tipoDeRegreso(S, hoy())) return null;
  const cobros = _cobros();
  const total = _cuentas().reduce((a, c) => a + (Number(c.saldo) || 0), 0);
  return {
    clave: 'regreso', parte: 'tesoreria', que: '¿Todavía tienes eso?',
    // "Eso" es la cifra de la portada, si es el total. Si no, se dice cuál.
    monto: cifraDeInicio(dinero).rotulo === 'En total tienes' ? 0 : total,
    ...(cobros.length ? {
      sub: `Mira también si ya te llegó ${cobros.length === 1 ? cobros[0].descripcion : 'tu ingreso'}`,
      botones: [{ texto: 'Revisar', accion: 'regreso-abrir', ventana: true }],
    } : {
      sub: 'Con eso quedas al día. No tienes que anotar lo de antes', iguales: true,
      botones: [
        { texto: 'Sí, sigue igual', accion: 'regreso-igual', hace: 'listo' },
        { texto: 'No, cambió', accion: 'regreso-cambio', ventana: true },
      ],
    }),
  };
}

/** Lo que falta o sobra frente a lo que Finko tenía. Es un ajuste, no un gasto inventado (ADR 268 D3). */
const _diferencia = dif => (dif ? `Ahora hay ${f(Math.abs(dif))} ${dif < 0 ? 'menos' : 'más'}` : '');

/** "¿Cuánto tienes hoy?", con una sola cuenta. */
export function htmlCuantoTienes({ nombre, saldo }, { oculto }) {
  return `
    <header class="ini-hoja__cabeza"><h2 class="ini-hoja__titulo" id="resolver-titulo" tabindex="-1">¿Cuánto tienes hoy?</h2></header>
    <div class="ini-hoja__cuerpo">
      <div class="dia-dato"><label for="regreso-hoy">En ${esc(nombre)}</label><span class="dia-dato__valor"><span aria-hidden="true">$</span><input type="text" id="regreso-hoy" inputmode="numeric" autocomplete="off" data-miles data-regreso-hoy aria-describedby="regreso-hoy-dif"></span></div>
      <p class="regreso-hoy__dif" id="regreso-hoy-dif" role="status"><span>Tenías ${oculto ? MASCARA : f(saldo)}</span><span id="regreso-hoy-cambio"></span></p>
    </div>
    <div class="ini-hoja__pie">
      <button type="button" class="ini-boton ini-boton--dinero" data-action="resolver-cuanto-tienes">Escribe cuánto tienes</button>
    </div>`;
}

/** Lo escrito en "¿Cuánto tienes hoy?", o null si no hay nada. */
const _loDeHoy = () => desdeMiles(document.getElementById('regreso-hoy')?.value);

function _decirCambio() {
  const [c] = _cuentas();
  const real = _loDeHoy();
  const dif = real === null || montosOcultos('dash') ? '' : _diferencia(real - Math.round(Number(c.saldo) || 0));
  document.getElementById('regreso-hoy-cambio').textContent = dif && `${dif}\nNo tienes que decir por qué`;
  document.querySelector('[data-action="resolver-cuanto-tienes"]').textContent = real === null ? 'Escribe cuánto tienes' : `Guardar ${f(real)}`;
}

/** Queda al día y se puede deshacer. `real`: lo que tiene hoy en su única cuenta; sin él, todo sigue igual. */
function _quedarAlDia(real = null) {
  const { regresoDesde: desde, regresoVisto: visto } = S.config ?? {};
  const [c] = _cuentas();
  const saldo = Number(c?.saldo) || 0;
  const monto = real === null || real === Math.round(saldo) ? 0 : Math.round((real - saldo) * 100) / 100;
  if (monto) _guardar({ ingresos: [], pagos: [], ajustes: [{ cuentaId: c.id, monto }] }, [], []);
  const ajusteId = monto ? S.ajustesSaldo.at(-1).id : null;
  _anotarVisto(null);
  seResolvio();
  mostrarToast({
    titulo: 'Quedaste al día', detalle: !monto ? 'Todo sigue igual' : montosOcultos('dash') ? '' : _diferencia(monto),
    accion: {
      texto: 'Deshacer',
      alTocar: () => {
        if (ajusteId && eliminar('ajustesSaldo', ajusteId)) _moverSaldo(c.id, -monto);
        Object.assign(S.config, { regresoDesde: desde, regresoVisto: visto });
        save();
        EventBus.emit('state:change', { section: 'config' });
      },
    },
  });
}

/** "No, cambió": con una cuenta y nada más por revisar se pregunta solo cuánto hay; si no, "Ponte al día". */
function _cambio() {
  const cuentas = _cuentas();
  if (cuentas.length !== 1 || _pagos().length || _cobros().length) { _abrir(); return; }
  mostrarEnHoja(htmlCuantoTienes({ nombre: nombreCortoCuenta(cuentas[0]), saldo: Number(cuentas[0].saldo) || 0 }, { oculto: montosOcultos('dash') }));
  document.getElementById('regreso-hoy').focus({ preventScroll: true });
}

function _guardarHoy() {
  const real = _loDeHoy();
  if (real === null) { document.getElementById('regreso-hoy').focus(); announce('Escribe cuánto tienes.', 'assertive'); return; }
  _quedarAlDia(real);
}

// ── LA TARJETA ───────────────────────────────────────────────────

/**
 * Lo que queda en Inicio si la hoja se empezó y no se terminó.
 * @param {{ cambios?: boolean }} [datos] `cambios`: hay algo escrito sin guardar.
 * @returns {string}
 */
export function htmlTarjetaRegreso({ cambios = false } = {}) {
  const texto = cambios ? 'Lo que cambiaste sigue ahí. Falta tocar «Listo».' : 'Falta confirmar cuánto tienes hoy.';
  return `
      <div class="regreso__cabeza">
        ${htmlTinoSol('saluda', { tamano: 72, clase: 'regreso__tino' })}
        <div class="regreso__textos">
          <h2 class="regreso__titulo" id="regreso-t">Sigue donde ibas</h2>
          <p class="regreso__d">${texto}</p>
        </div>
      </div>
      <div class="regreso__botones">
        <button type="button" class="btn btn-primary" data-action="regreso-abrir">Seguir</button>
        <button type="button" class="btn btn-secondary" data-action="regreso-ahora-no">Ahora no</button>
      </div>`;
}

/** Pinta `#panel-regreso` en el teléfono; sin nada que decir queda oculta. */
export function renderRegreso() {
  const el = document.getElementById('panel-regreso');
  if (!el) return;
  const movil = window.matchMedia?.(MQ_TELEFONO).matches === true;
  const html = movil && _empezada ? htmlTarjetaRegreso({ cambios: _borrador !== null }) : '';
  el.hidden = !html;
  if (el.innerHTML !== html) el.innerHTML = html;
  if (html) el.setAttribute('aria-labelledby', 'regreso-t');
  else el.removeAttribute('aria-labelledby');
}

/** La tarjeta y la pregunta de Pendientes no salen a la vez. */
const _pintar = () => { renderRegreso(); repintarGrupos(); };

/** El campo mide lo que su valor, para que el $ quede pegado a la cifra. */
const _ancho = (valor) => Math.max(3, String(valor).length);

// ── LA HOJA ──────────────────────────────────────────────────────

/**
 * @param {{ tipo: 'corto'|'largo', cuentas: Array<{ id: string, nombre: string, saldo: number }>,
 *   pagos: Array<{ id: string, descripcion: string, monto: number, periodos?: number, fechas?: string[] }>,
 *   cobros?: Array<{ id: string, descripcion: string, monto: number, fecha: string }>,
 *   borrador?: { saldos: Record<string, string>, pagados: string[], llegaron?: string[], fechas?: Record<string, string> } | null }} datos
 * @returns {string}
 */
export function htmlPonteAlDia({ tipo, cuentas, pagos, cobros = [], borrador = null }) {
  const filasCuenta = cuentas.map((c) => {
    const valor = borrador?.saldos?.[c.id] ?? miles(Math.round(c.saldo));
    return `
          <label class="regreso__fila">
            <span class="regreso__nombre">${esc(c.nombre)}</span>
            <span class="regreso__monto"><span aria-hidden="true">$</span><input class="regreso__campo" type="text" style="--cifras:${_ancho(valor)}" inputmode="numeric" autocomplete="off"
              data-miles data-regreso-cuenta="${esc(c.id)}" value="${esc(valor)}" aria-label="Cuánto tienes en ${esc(c.nombre)}">${icon('edit')}</span>
          </label>`;
  }).join('');
  const pregunta = ({ tipo: que, id, titulo, nombre, detalle, si, extra = '' }) => {
    const opcion = (valor, texto, marcada) => `
              <label class="regreso__opcion"><input type="radio" class="sr-only" name="regreso-${que}-${esc(id)}" value="${valor}"${marcada ? ' checked' : ''}><span>${icon('check')}${texto}</span></label>`;
    return `
          <fieldset class="regreso__fila" data-regreso-${que}="${esc(id)}">
            <legend class="sr-only">${esc(titulo)}</legend>
            <span class="regreso__nombre">${esc(nombre)}<small>${detalle}</small></span>
            <span class="regreso__opciones">${opcion('si', 'Sí', si)}${opcion('no', 'Todavía no', !si && borrador !== null)}
            </span>${extra}
          </fieldset>`;
  };
  const filasCobro = cobros.map(c => pregunta({
    tipo: 'cobro', id: c.id, titulo: `¿Te llegó ${c.descripcion} del ${fechaDiaMes(c.fecha)}?`, nombre: c.descripcion,
    detalle: `${f(c.monto)}, el ${esc(fechaDiaMes(c.fecha))}`, si: borrador?.llegaron?.includes(c.id) === true,
  })).join('');
  const filasPago = pagos.map(p => pregunta({
    tipo: 'pago', id: p.id, titulo: `¿Ya pagaste ${p.descripcion}?`, nombre: p.descripcion,
    detalle: `${p.periodos > 1 ? `${p.periodos} pagos, ` : ''}${f(p.monto)}`, si: borrador?.pagados?.includes(p.id) === true,
    // ADR 295 D4: se anota el día en que vencía, y se puede cambiar.
    extra: p.fechas?.length === 1 ? `
            <label class="regreso__cuando">Lo pagaste el <input class="input" type="date" data-regreso-fecha max="${hoy()}" value="${esc(borrador?.fechas?.[p.id] ?? p.fechas[0])}" aria-label="Qué día pagaste ${esc(p.descripcion)}"></label>` : '',
  })).join('');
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
        </section>${cobros.length ? `
        <section>
          <h3 class="regreso__pregunta">${cobros.length === 1 ? '¿Ya te llegó?' : '¿Ya te llegaron?'}</h3>
          <div class="regreso__caja">${filasCobro}
          </div>
        </section>` : ''}${pagos.length ? `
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
        ${htmlTinoSol('festeja', { clase: 'tino-detras' })}
        <div class="regreso-fin__cuadro">
        <h3 class="regreso-fin__titulo" id="regreso-fin-t" tabindex="-1">${faltan.length ? 'Tus cuentas están al día' : 'Ya estás al día'}</h3>
        <p class="regreso-fin__d">Tienes <b>${total}</b>.${sigue}</p>
        </div>
        <button type="button" class="btn btn-primary regreso__listo" data-action="modal-close">Ver mi Inicio</button>
      </div>`;
}

/** Lo que dice la hoja ahora. Un campo vacío deja la cuenta como estaba. */
function _leer(form) {
  const cuentas = _cuentas().map((c) => {
    const saldo = Number(c.saldo) || 0;
    const campo = form.querySelector(`[data-regreso-cuenta="${CSS.escape(c.id)}"]`);
    const escrito = desdeMiles(campo?.value ?? '');
    const igual = escrito === null || escrito === Math.round(saldo);
    return { id: c.id, saldo, real: igual ? saldo : escrito };
  });
  const marcados = que => new Map([...form.querySelectorAll(`[data-regreso-${que}]`)]
    .filter(x => x.querySelector('input:checked')?.value === 'si')
    .map(x => [x.getAttribute(`data-regreso-${que}`), x.querySelector('[data-regreso-fecha]')?.value ?? '']));
  const pagados = marcados('pago');
  const llegaron = marcados('cobro');
  return {
    cuentas,
    cobros: _cobros().filter(c => llegaron.has(c.id))
      .map(c => ({ ...c, cuentaId: S.ingresos.find(i => i.id === c.ingresoId)?.cuentaId ?? null })),
    pagos: _pagos().filter(p => pagados.has(p.id)).map((p) => {
      const dicha = pagados.get(p.id);
      return dicha && dicha <= hoy() ? { ...p, fechas: [dicha] } : p;
    }),
  };
}

const _plan = ({ cuentas, pagos, cobros }) => planDelRegreso(cuentas, pagos, cobros);

function _decirDiferencia() {
  const form = document.getElementById('form-regreso');
  const el = document.getElementById('regreso-diferencia');
  if (!form || !el) return;
  form.querySelectorAll('.regreso__campo').forEach((c) => { c.style.setProperty('--cifras', _ancho(c.value)); });
  const dicho = _leer(form);
  const nombres = lista => lista.map(x => ({ id: x.id, nombre: x.descripcion }));
  const texto = fraseDelRegreso(_plan(dicho), nombres(dicho.pagos), nombres(dicho.cobros));
  if (el.textContent !== texto) el.textContent = texto;
}

function _abrir() {
  const overlay = _overlay();
  const cuerpo = overlay?.querySelector('.modal__body');
  if (!cuerpo) return;
  const tipo = _empezada ?? tipoDeRegreso(S, hoy()) ?? 'corto';
  if (_ventana() && 'open' in _ventana().dataset) cerrarModal(_ventana());
  _empezada = tipo;
  overlay.classList.remove('regreso--fin');
  cuerpo.innerHTML = htmlPonteAlDia({
    tipo,
    cuentas: _cuentas().map(c => ({ id: c.id, nombre: nombreCortoCuenta(c), saldo: Number(c.saldo) || 0 })),
    pagos: _pagos(),
    cobros: _cobros(),
    borrador: _borrador,
  });
  _borrador = null;
  _decirDiferencia();
  abrirModal(overlay);
  _pintar();
}

/** Sale a contar un gasto o a leer el extracto, sin perder lo escrito. */
function _irA(el, e) {
  const form = document.getElementById('form-regreso');
  if (!form) return;
  const { cuentas, pagos, cobros } = _leer(form);
  // Solo lo que cambió: el saldo de las demás puede moverse con lo que se anote.
  const saldos = Object.fromEntries(cuentas.filter(c => c.real !== c.saldo).map(c => [c.id, miles(c.real)]));
  _borrador = {
    saldos, pagados: pagos.map(p => p.id), llegaron: cobros.map(c => c.id),
    fechas: Object.fromEntries(pagos.filter(p => p.fechas.length === 1).map(p => [p.id, p.fechas[0]])),
  };
  cerrarModal(_overlay());
  _pintar();
  const b = document.createElement('button');
  b.dataset.action = el.dataset.destino;
  dispatch(b, e);
}

/** @param {string|null} desde Desde qué día falta ponerse al día; `null` si ya terminó. */
function _anotarVisto(desde) {
  if (!S.config) S.config = {};
  S.config.regresoDesde = desde;
  S.config.regresoVisto = hoy();
  save();
  EventBus.emit('state:change', { section: 'config' });
}

const _moverSaldo = (id, monto) => editar('cuentas', id, { saldo: (Number(S.cuentas.find(c => c.id === id)?.saldo) || 0) + monto });

/** Anota lo que llegó y los pagos, cada uno en su día, y deja cada cuenta en lo que la persona tiene. */
function _guardar(plan, pagos, cobros) {
  for (const { id, monto, cuentaId, enSaldo } of plan.ingresos) {
    const { ingresoId, descripcion, fecha } = cobros.find(c => c.id === id);
    const categoria = S.ingresos.find(i => i.id === ingresoId)?.categoria ?? null;
    guardar('ingresosPuntuales', { descripcion, monto, categoria, cuentaId, fecha, ingresoId, ...(enSaldo ? { sinEfectoSaldo: true } : {}) });
    if (!enSaldo) _moverSaldo(cuentaId, monto);
  }
  for (const { id, monto, cuentaId } of plan.pagos) {
    const comp = S.compromisos.find(c => c.id === id);
    if (!comp) continue;
    const { fechas = [] } = pagos.find(p => p.id === id) ?? {};
    // Un gasto fijo atrasado deja un pago por cada fecha. En una deuda, el de
    // la última cubre lo de antes (`pendientesDeObligacion`).
    const dias = esCompromisoDeuda(comp) ? [fechas.at(-1) ?? hoy()] : fechas.length ? fechas : [hoy()];
    dias.forEach((fecha, i) => {
      const parte = Math.round(monto / dias.length);
      const pesos = i === dias.length - 1 ? monto - parte * i : parte;
      const periodo = esFijoEnOtraMoneda(comp) ? situacionDelFijo(comp, S.gastos ?? [], hoy()).fecha : null;
      // Sin 4x1000: la cuenta queda en el saldo que la persona dijo, que ya lo trae.
      const g = gastoDePagoCompromiso(comp, { monto: pesos, fecha, cuentaId, cambio: cambioDelPago(comp, { pesos, total: pesos, periodos: 1, periodo }) });
      if (esCompromisoDeuda(comp)) bajarSaldoDeuda(comp, loQueBaja(g));
    });
    if (cuentaId) _moverSaldo(cuentaId, -monto);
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
  const dicho = _leer(form);
  _guardar(_plan(dicho), dicho.pagos, dicho.cobros);
  _empezada = null;
  _anotarVisto(null);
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
  EventBus.on('state:change', () => programarRenderDeInicio(_render));
  window.matchMedia?.(MQ_TELEFONO).addEventListener?.('change', () => programarRender(_render));
  registrarAccion('regreso-abrir', _abrir);
  registrarAccion('regreso-ahora-no', () => {
    if (_ventana() && 'open' in _ventana().dataset) cerrarModal(_ventana());
    _borrador = null;
    _empezada = null;
    _pintar();
  });
  registrarAccion('regreso-igual', () => _quedarAlDia());
  registrarAccion('regreso-cambio', _cambio);
  registrarAccion('resolver-cuanto-tienes', _guardarHoy);
  document.addEventListener('input', (e) => { if (e.target.matches?.('[data-regreso-hoy]')) _decirCambio(); });
  registrarAccion('regreso-ir', _irA);
  registrarAccion('regreso-listo', _listo);
  const overlay = _overlay();
  overlay?.addEventListener('input', _decirDiferencia);
  overlay?.addEventListener('change', _decirDiferencia);
  overlay?.addEventListener('submit', (e) => { e.preventDefault(); _listo(); });
}
