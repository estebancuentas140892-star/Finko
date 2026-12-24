/**
 * personales/index.js - API pública del dominio de préstamos personales.
 *
 * Responsabilidades:
 * - Registrar acciones data-action (nuevo, pagar, eliminar).
 * - Inyectar el formulario del modal al arranque.
 * - Suscribirse a EventBus para re-renderizar cuando cambia S.personales.
 * - Coordinar logic.js + view.js sin hacer cálculos ni generar HTML aquí.
 */

import { ponerSabido } from '../../ui/formulario-sabido.js';
import { S, EventBus } from '../../core/state.js';
import { guardar, editar, eliminar, genId } from '../../infra/crud.js';
import { registrarAccion } from '../../ui/actions.js';
import { abrirModal, cerrarModal } from '../../ui/modales.js';
import { renderSmart, registrarRender } from '../../infra/render.js';
import { announce } from '../../infra/a11y.js';
import { mostrarErroresForm } from '../../infra/form-errors.js';
import { confirmar } from '../../ui/confirm.js';
import { mensajeSinSaldo } from '../../infra/cuenta-helper.js';
import {
  validarPersonal,
  normalizarPersonal,
  aplicarPago,
  desglosarPago,
  calcularPendiente,
  tieneInteres,
  reversionAlBorrar,
} from './logic.js';
import { f, fechaDiaMes } from '../../infra/utils.js';
import { desdeMiles } from '../../infra/miles.js';
import { updSaldo } from '../../infra/render.js';
import { renderListaPersonales, renderFormPersonal, renderFormPagoPersonal } from './view.js';
import { htmlDetallePrestamo, htmlEfectosBorrarPrestamo } from './telefono.js';
import { abrirEnPaso } from '../../ui/preguntas.js';
import { htmlCifraPapel, htmlFilaPapel, htmlRenglonPapel } from '../../ui/papel.js';
import { inicialesPersona } from './telefono.js';
import { renderBannerProposito } from '../../ui/proposito.js';

/**
 * Ajusta el saldo de una cuenta en `delta` (positivo suma, negativo descuenta).
 * No-op si no hay cuenta o no existe. Mismo helper que usan Compromisos (D.14)
 * y Apartados: `personales` no puede importar de otro dominio (ADN 10), así que
 * la copia es intencional (candidata a unificarse en ARQ.2).
 *
 * @param {string|null|undefined} cuentaId
 * @param {number} delta
 */
function _ajustarSaldoCuenta(cuentaId, delta) {
  if (!cuentaId || delta === 0) return;
  const cuenta = (S.cuentas ?? []).find(c => c.id === cuentaId);
  if (!cuenta) return;
  editar('cuentas', cuentaId, { saldo: (cuenta.saldo ?? 0) + delta });
}

/**
 * Devuelve el foco a un ancla visible DESPUÉS de repintar la lista (DIS.3, V-5 y
 * V-6, regla R13).
 *
 * `cerrarModal()` llama `releaseFocus()`, que devuelve el foco al botón que abrió
 * el modal, y acto seguido `renderListaPersonales()` reemplaza el `innerHTML` de
 * `#lista-personales`: ese botón deja de existir y el foco cae al `body`. Con
 * teclado eso obliga a tabular desde el principio de la página en cada alta,
 * cobro o borrado. Llamar esto siempre después del render, nunca antes.
 *
 * @param {string|null} id id del préstamo a enfocar; `null` vuelve al encabezado.
 */
function _enfocarTrasRender(id) {
  const destino = id
    ? document.querySelector(`#lista-personales article[data-id="${id}"]`)
    : document.getElementById('sec-personales');
  destino?.focus();
}

// ── HANDLERS NUEVO / GUARDAR ─────────────────────────────────────

function _nuevoPersonal(el) {
  const overlay = document.getElementById('modal-personal');
  if (!overlay) return;
  const titulo = overlay.querySelector('.modal__title');
  if (titulo) titulo.textContent = 'Nuevo préstamo';
  // PE.7: re-inyectar en cada apertura, no solo al arrancar. El form ahora
  // depende de `S.cuentas` (selector de cuenta de origen): si se inyectara una
  // sola vez en el init, crear una cuenta después dejaría el selector invisible
  // hasta recargar la app. Mismo patrón que `_nuevoApartado`.
  //
  // Re-inyectar YA deja el form pristino, así que `resetModal()` sobra y además
  // estorbaba: pone `checked = false` en todos los radios (borraría la cuenta
  // preseleccionada) y vacía los `value` del HTML (dejaba en blanco la fecha
  // del préstamo, que el propio form rellena con hoy).
  _inyectarForm();
  // MCD.1h (ADR 210 D11): en el teléfono la cuenta se pregunta; la de mayor
  // saldo queda elegida solo en escritorio (PE.7).
  if (window.matchMedia?.('(max-width: 1023.98px)').matches === true) {
    for (const r of document.querySelectorAll('#form-personal input[name="cuentaId"]')) r.checked = false;
    _pintarPapelPrestamo(document.getElementById('form-personal'));
  }
  const { nombre, monto, fecha } = el?.dataset ?? {};
  ponerSabido(document.getElementById('form-personal'), { persona: nombre, monto, fechaLimite: fecha });
  abrirModal(overlay);
}

/**
 * Abre el modal de préstamo en modo edición (EDIT.1) con los datos actuales
 * prellenados. La cuenta de origen no se vuelve a preguntar (ver
 * `_renderCuentaEditable` en `view.js`).
 * @param {HTMLElement} el - botón con data-id del préstamo.
 */
function _editarPersonal(el) {
  const id = el.dataset.id;
  if (!id) return;

  const prestamo = S.personales.find(p => p.id === id);
  if (!prestamo) return;

  const overlay = document.getElementById('modal-personal');
  if (!overlay) return;
  const titulo = overlay.querySelector('.modal__title');
  if (titulo) titulo.textContent = 'Editar préstamo';

  _inyectarForm(prestamo);
  abrirModal(overlay);
  // MCD.1g (ADR 210 D10): desde el vale, el renglón tocado abre su pregunta.
  abrirEnPaso(document.getElementById('form-personal'), el.dataset.paso);
}

function _inyectarForm(prestamo = null) {
  const body = document.getElementById('modal-personal-body');
  if (!body) return;
  body.innerHTML = renderFormPersonal({ prestamo });

  const form = body.querySelector('#form-personal');
  if (!form) return;
  if (prestamo) form.dataset.id = prestamo.id;
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    _guardarPersonal();
  });
  // MCD.1h (ADR 210 D11): el vale se arma con lo que se responde; una ficha
  // escribe a quién.
  form.addEventListener('input', () => _pintarPapelPrestamo(form));
  form.addEventListener('change', () => _pintarPapelPrestamo(form));
  form.addEventListener('click', (e) => {
    const ficha = e.target.closest('[data-persona-ficha]');
    if (!ficha) return;
    const campo = form.querySelector('[name="persona"]');
    if (!campo) return;
    campo.value = ficha.dataset.personaFicha;
    campo.dispatchEvent(new Event('input', { bubbles: true }));
    form.querySelector('[data-preguntas-seguir]')?.click();
  });
  _pintarPapelPrestamo(form);
}

/**
 * MCD.1h (ADR 210 D11): pinta el vale del formulario: las iniciales y a
 * quién, "Le prestaste", "Salió de" con lo que le queda a la cuenta y, en el
 * talón, "Te debe". Sin papel (escritorio, o aún sin montar) no hace nada.
 * @param {HTMLFormElement|null} form
 */
function _pintarPapelPrestamo(form) {
  const hoja = form?.querySelector('[data-papel-hoja]');
  if (!hoja) return;
  const renglon = (sel, html, nombre) => {
    const el = form.querySelector(sel);
    if (!el) return;
    if (el.innerHTML !== html) el.innerHTML = html;
    if (nombre) el.setAttribute('aria-label', nombre);
  };
  const persona = form.querySelector('[name="persona"]')?.value.trim() ?? '';
  renglon('#pers-papel-teja', persona
    ? `<span class="papel__teja papel__teja--persona">${inicialesPersona(persona).replace(/[<>&"]/g, '')}</span>`
    : '<span class="papel__teja papel__teja--persona papel__teja--vacia"></span>');
  renglon('#pers-papel-persona', htmlRenglonPapel('A quién le prestaste', persona),
    persona ? `${persona}. Cambiar` : 'A quién le prestaste: sin responder');
  const n = desdeMiles(form.querySelector('[name="monto"]')?.value) ?? 0;
  renglon('#pers-papel-monto', htmlCifraPapel('Le prestaste', n, { caret: 'monto' }),
    n > 0 ? `Le prestaste ${f(n)}. Cambiar` : 'Le prestaste: sin responder');
  const radio = form.querySelector('input[name="cuentaId"]:checked');
  if (form.querySelector('#pers-papel-cuenta')) {
    const cuenta = radio?.value ? (S.cuentas ?? []).find(c => c.id === radio.value) : null;
    const saldo = Number(cuenta?.saldo) || 0;
    renglon('#pers-papel-cuenta', cuenta
      ? htmlFilaPapel({ icono: 'i-cuentas', rotulo: 'Salió de', valor: cuenta.nombre, sub: saldo >= n ? `Te quedan ${f(saldo - n)}` : `Tiene ${f(saldo)}, faltan ${f(n - saldo)}`, alerta: saldo < n, chev: true })
      : radio
        ? htmlFilaPapel({ icono: 'i-doc', rotulo: 'Salió de', valor: 'No salió de una cuenta', sub: 'Solo para llevar el registro', chev: true })
        : '<span class="papel__ico" aria-hidden="true"><svg class="icon" aria-hidden="true"><use href="#i-cuentas"/></svg></span><span class="papel__barra" aria-hidden="true"></span><span class="papel__txt"><span class="papel__k-fila">Salió de</span><span class="papel__puntos" aria-hidden="true"></span></span>',
    cuenta ? `Salió de ${cuenta.nombre}. Cambiar` : radio ? 'No salió de una cuenta. Cambiar' : 'Salió de: sin responder');
  }
  const talon = form.querySelector('#pers-papel-talon');
  if (talon) {
    talon.hidden = !(n > 0);
    const html = `<span class="papel__k-cifra">Te debe</span><span class="papel__monto vale__talon-monto">${f(n)}</span>`;
    if (talon.innerHTML !== html) talon.innerHTML = html;
  }
}

async function _guardarPersonal() {
  const form = document.getElementById('form-personal');
  if (!form) return;

  const datos   = Object.fromEntries(new FormData(form));
  const errores = validarPersonal(datos);

  if (errores.length > 0) {
    mostrarErroresForm(form, errores, undefined, () => validarPersonal(Object.fromEntries(new FormData(form))));
    return;
  }

  const idEdit = form.dataset.id || null;

  if (idEdit) {
    const existente = S.personales.find(p => p.id === idEdit);
    if (!existente) return;

    const actualizado = normalizarPersonal(datos, existente);

    // ADR 053 I3: con cuenta de origen, el monto editado ajusta el saldo por
    // delta contra lo que ya estaba descontado, no solo la cifra guardada.
    // `delta` > 0 devuelve dinero a la cuenta (monto bajó); < 0 descuenta de
    // más (monto subió).
    let delta = 0;
    if (actualizado.cuentaId) {
      delta = existente.monto - actualizado.monto;
      if (delta < 0) {
        const cuenta = (S.cuentas ?? []).find(c => c.id === actualizado.cuentaId);
        const saldo  = cuenta?.saldo ?? 0;
        // SAL.1 (ADR 163): subir el préstamo no deja la cuenta bajo $0.
        if (saldo + delta < 0) {
          await confirmar({
            titulo:         'Saldo insuficiente',
            mensaje:        mensajeSinSaldo(cuenta, -delta),
            confirmarTexto: 'Entendido',
            soloAceptar:    true,
          });
          return;
        }
      }
    }

    editar('personales', idEdit, actualizado);

    if (delta !== 0) {
      _ajustarSaldoCuenta(actualizado.cuentaId, delta);
      updSaldo();
    }

    const overlay = document.getElementById('modal-personal');
    if (overlay) cerrarModal(overlay);

    renderListaPersonales();
    _enfocarTrasRender(idEdit);
    announce(`Préstamo a ${actualizado.persona} actualizado.`);
    return;
  }

  const nuevo    = normalizarPersonal(datos);
  const guardado = guardar('personales', nuevo);

  // PE.7: prestar saca el dinero de la cuenta elegida. No destruye riqueza (el
  // capital pendiente entra al patrimonio como "Por cobrar", ver
  // `calcularTotalPorCobrar`): convierte efectivo en un derecho de cobro.
  // Sin cuenta vinculada, el préstamo vale como seguimiento y no toca saldos.
  if (nuevo.cuentaId) {
    _ajustarSaldoCuenta(nuevo.cuentaId, -nuevo.monto);
    updSaldo();
  }

  const overlay = document.getElementById('modal-personal');
  if (overlay) cerrarModal(overlay);

  renderListaPersonales();
  _enfocarTrasRender(guardado.id);
  announce(nuevo.cuentaId
    ? `Préstamo guardado. Se descontaron ${f(nuevo.monto)} de tu cuenta.`
    : 'Préstamo guardado correctamente.'
  );
}

// ── HANDLERS PAGAR ───────────────────────────────────────────────

function _abrirPagoPersonal(el) {
  const id = el.dataset.id;
  if (!id) return;
  const prestamo = S.personales.find(p => p.id === id);
  if (!prestamo) return;

  const overlay = document.getElementById('modal-pago-personal');
  const body    = document.getElementById('modal-pago-personal-body');
  if (!overlay || !body) return;

  body.innerHTML = renderFormPagoPersonal(prestamo);
  const form = body.querySelector('#form-pago-personal');
  form?.addEventListener('submit', (e) => {
    e.preventDefault();
    _confirmarPagoPersonal();
  });
  // MCD.1i (ADR 210 D12): la hoja se llama "Me pagó" (el vale dice quién) y
  // el botón, cuánto se registra.
  const titulo = document.getElementById('modal-pago-personal-title');
  if (titulo) titulo.textContent = 'Me pagó';
  form?.addEventListener('input', (e) => {
    _pintarPapelPago(form, prestamo);
    if (e.target.name !== 'monto') return;
    const texto = form.querySelector('[data-pago-texto]');
    const monto = desdeMiles(e.target.value) ?? 0;
    if (texto) texto.textContent = monto > 0 ? `Registrar ${f(monto)}` : 'Registrar el pago';
  });
  form?.addEventListener('change', () => _pintarPapelPago(form, prestamo));
  _pintarPapelPago(form, prestamo);

  abrirModal(overlay);
}

/**
 * MCD.1i (ADR 210 D12): pinta el vale de "Me pagó": lo que te paga hoy, la
 * barra con lo que habrá devuelto, lo que queda ("Después te debe", "Con esto
 * te pagó todo" o, si se escribe de más, "Solo te debe"), los pagos de antes
 * y a qué cuenta entra con lo que tendrá. Sin papel no hace nada.
 * @param {HTMLFormElement|null} form
 * @param {import('./logic.js').Personal} prestamo
 */
function _pintarPapelPago(form, prestamo) {
  if (!form?.querySelector('[data-papel-hoja]')) return;
  const renglon = (sel, html, nombre) => {
    const el = form.querySelector(sel);
    if (!el) return;
    if (el.innerHTML !== html) el.innerHTML = html;
    if (nombre) el.setAttribute('aria-label', nombre);
  };
  const pendiente = calcularPendiente(prestamo);
  const devuelto = Number(prestamo.pagado) || 0;
  const total = devuelto + pendiente;
  const n = desdeMiles(form.querySelector('[name="monto"]')?.value) ?? 0;
  const aplicado = Math.min(n, pendiente);
  renglon('#pago-papel-monto', htmlCifraPapel('Te paga hoy', n, { caret: 'monto' }),
    n > 0 ? `Te paga hoy ${f(n)}. Cambiar` : 'Te paga hoy: sin responder');
  const queda = pendiente - aplicado;
  const linea = n > pendiente ? `Solo te debe <strong>${f(pendiente)}</strong>`
    : n > 0 && queda <= 0 ? 'Con esto te pagó todo'
      : `Después te debe <strong>${f(queda)}</strong>`;
  const q = form.querySelector('#pago-papel-queda');
  if (q) {
    if (q.innerHTML !== linea) q.innerHTML = linea;
    q.classList.toggle('vale__queda--todo', n > 0 && n <= pendiente && queda <= 0);
    q.classList.toggle('vale__queda--sobra', n > pendiente);
  }
  const pct = total > 0 ? Math.round(((devuelto + aplicado) / total) * 100) : 0;
  const barra = form.querySelector('#pago-papel-barra');
  if (barra) barra.style.width = `${pct}%`;
  renglon('#pago-papel-habra', `Te habrá devuelto el ${pct}%`);
  const previos = (prestamo.abonos ?? []).filter(a => Number(a?.monto) > 0);
  const fechas = previos.map(a => a.fecha).filter(Boolean).sort();
  const dias = [...new Set(fechas.map(x => fechaDiaMes(x)))];
  // "10 y 24 de nov" si son del mismo mes.
  const partes = dias.map(d => d.split(' de '));
  const mismoMes = partes.length === 2 && partes[0][1] && partes[0][1] === partes[1][1];
  const cuando = dias.length > 2 ? `${dias.length} fechas` : mismoMes ? `${partes[0][0]} y ${partes[1][0]} de ${partes[0][1]}` : dias.join(' y ');
  renglon('#pago-papel-previos', previos.length === 0 ? ''
    : `<span class="vale__pago-ico" aria-hidden="true"><svg class="icon" aria-hidden="true"><use href="#i-check"/></svg></span><span class="vale__pago-txt"><span class="vale__pago-f">${cuando}</span><span class="vale__pago-d">${previos.length === 1 ? '1 pago' : `${previos.length} pagos`}</span></span><span class="vale__pago-v">+${f(devuelto)}</span>`);
  const radio = form.querySelector('input[name="cuentaId"]:checked');
  const cuenta = radio?.value ? (S.cuentas ?? []).find(c => c.id === radio.value) : null;
  renglon('#pago-papel-cuenta', cuenta
    ? htmlFilaPapel({ icono: 'i-cuentas', rotulo: 'Entra a', valor: cuenta.nombre, sub: `Tendrás ${f((Number(cuenta.saldo) || 0) + aplicado)}`, chev: true })
    : '', cuenta ? `Entra a ${cuenta.nombre}. Cambiar` : null);
}

/**
 * Guarda el pago de un préstamo y lo suma a la cuenta donde entró.
 * @param {object} prestamo
 * @param {number} monto
 * @param {string|null} cuentaDestinoId
 * @param {string} [fecha]
 */
function _aplicarPagoPersonal(prestamo, monto, cuentaDestinoId, fecha) {
  const { id } = prestamo;
  const desglose    = desglosarPago(prestamo, monto, fecha);
  // PE.6b: la cuenta destino entra al abono del historial, no solo al saldo. Es
  // lo que permite saber después por dónde volvió el dinero de cada cobro.
  const actualizado = aplicarPago(prestamo, monto, fecha, cuentaDestinoId);
  // ADR 143 D5: el abono nuevo trae su id (su fila en Movimientos lo usa).
  const abonoNuevo = actualizado.abonos?.at(-1);
  if (abonoNuevo && !abonoNuevo.id && abonoNuevo !== prestamo.abonos?.at(-1)) abonoNuevo.id = genId();
  const patch = {
    pagado:     actualizado.pagado,
    liquidado:  actualizado.liquidado,
    ultimoPago: actualizado.ultimoPago,
    abonos:     actualizado.abonos ?? prestamo.abonos ?? [],
  };
  if (tieneInteres(prestamo)) {
    patch.capitalPagado    = actualizado.capitalPagado;
    patch.interesPagado    = actualizado.interesPagado;
    patch.interesPendiente = actualizado.interesPendiente;
  }
  editar('personales', id, patch);

  // PE.7: el dinero cobrado vuelve a entrar a la cuenta elegida. Se acredita
  // `desglose.aplicado` (ya recortado al pendiente por `desglosarPago`), no el
  // monto tecleado: si el usuario escribe de más, no se infla el saldo.
  if (cuentaDestinoId && desglose.aplicado > 0) {
    _ajustarSaldoCuenta(cuentaDestinoId, desglose.aplicado);
    updSaldo();
  }

  return { desglose, actualizado };
}

/**
 * Anota lo que alguien pagó de lo que debe, ya revisado en "¿Qué anotamos?"
 * (ADR 275 D5).
 * @param {{ id: string, monto: number, cuentaId: string|null, fecha: string }} pago
 * @returns {{ deshacer: () => void }}
 */
export function anotarPagoPersonal({ id, monto, cuentaId, fecha }) {
  const antes = { ...S.personales.find(p => p.id === id) };
  const { desglose } = _aplicarPagoPersonal(antes, monto, cuentaId, fecha);
  renderListaPersonales();
  return {
    deshacer: () => {
      editar('personales', id, {
        abonos: [], liquidado: false, ultimoPago: null, capitalPagado: 0, interesPagado: 0, interesPendiente: 0, ...antes,
      });
      if (cuentaId) _ajustarSaldoCuenta(cuentaId, -desglose.aplicado);
      updSaldo();
      renderListaPersonales();
      announce('Listo: el pago no quedó anotado.');
    },
  };
}

function _confirmarPagoPersonal() {
  const form = document.getElementById('form-pago-personal');
  if (!form) return;

  const datosForm = new FormData(form);
  const id    = form.dataset.id;
  const monto = Number(datosForm.get('monto'));
  const cuentaDestinoId = String(datosForm.get('cuentaId') ?? '').trim() || null;

  const prestamo = S.personales.find(p => p.id === id);
  if (!prestamo) return;

  if (!Number.isFinite(monto) || monto <= 0) {
    announce('Pon un monto mayor a 0.', 'assertive');
    return;
  }

  const pendiente = calcularPendiente(prestamo);
  if (pendiente <= 0) {
    announce('Este préstamo ya está liquidado.', 'assertive');
    return;
  }

  const { desglose, actualizado } = _aplicarPagoPersonal(prestamo, monto, cuentaDestinoId);

  const overlay = document.getElementById('modal-pago-personal');
  if (overlay) cerrarModal(overlay);

  renderListaPersonales();
  _enfocarTrasRender(id);
  // Con tasa, el anuncio informa cuánto del abono fue a capital y cuánto a
  // interés (PE.1); sin tasa, el copy de siempre.
  if (actualizado.liquidado) {
    announce(`Préstamo de ${prestamo.persona} marcado como liquidado.`);
  } else if (tieneInteres(prestamo) && desglose.aInteres > 0) {
    announce(`Pago de ${prestamo.persona} registrado: ${f(desglose.aCapital)} a capital y ${f(desglose.aInteres)} a interés.`);
  } else {
    announce(`Pago de ${prestamo.persona} registrado.`);
  }
}

// ── HANDLER ELIMINAR ─────────────────────────────────────────────

/** @param {HTMLElement} el */
async function _eliminarPersonal(el) {
  const id = el.dataset.id;
  if (!id) return;

  const prestamo = S.personales.find(p => p.id === id);
  if (!prestamo) return;

  // HF.1d-1 (ADR 143 D4, cambia PE.7): borrar deja las cuentas como si el
  // préstamo no hubiera existido. Desde PE.6b cada abono guarda su cuenta, así
  // que el desembolso vuelve a la suya y cada abono sale de donde entró; uno
  // sin cuenta no movió ninguna. La confirmación lo dice antes.
  // MCD.1g (ADR 210 D10): la confirmación dice qué vuelve a cada cuenta.
  const { deltas, abonosSinCuenta } = reversionAlBorrar(prestamo);
  const ok = await confirmar({
    titulo:         `¿Borrar el préstamo a ${prestamo.persona}?`,
    mensaje:        abonosSinCuenta > 0 ? 'Los cobros que no anotaste en una cuenta no se tocan.' : 'No se puede deshacer.',
    confirmarTexto: 'Borrar el préstamo',
    peligroso:      true,
    icono:          'trash',
    apilado:        true,
    tarjeta:        htmlEfectosBorrarPrestamo(prestamo, deltas),
  });
  if (!ok) return;

  for (const [cid, d] of Object.entries(deltas)) _ajustarSaldoCuenta(cid, d);
  if (Object.keys(deltas).length > 0) updSaldo();
  eliminar('personales', id);
  renderListaPersonales();
  // La tarjeta ya no existe: el ancla es la sección (V-6).
  _enfocarTrasRender(null);
  announce(`Préstamo a ${prestamo.persona} eliminado.`);
}

// ── INIT ─────────────────────────────────────────────────────────

export function initPersonales() {
  registrarAccion('nuevo-personal',    _nuevoPersonal);
  // ORI.1d (ADR 215 D3): "¿Es al revés y te debe a ti?" desde la deuda con
  // una persona abre el préstamo con el nombre ya escrito.
  registrarAccion('prestamo-desde-deuda', (el) => {
    const nombre = el?.closest('form')?.querySelector('[name="descripcion"]')?.value?.trim() ?? '';
    const deuda = el?.closest('.modal-overlay');
    if (deuda) cerrarModal(deuda);
    _nuevoPersonal();
    const campo = document.querySelector('#form-personal [name="persona"]');
    if (campo && nombre) {
      campo.value = nombre;
      campo.dispatchEvent(new Event('input', { bubbles: true }));
    }
  });
  registrarAccion('pagar-personal',    _abrirPagoPersonal);
  // ADR 135 D8: en el teléfono cada préstamo es una fila que abre su hoja
  // (`#modal-detalle-fila`).
  registrarAccion('personal-detalle', (el) => {
    const prestamo = (S.personales ?? []).find(p => p.id === el?.dataset?.id);
    const hoja   = document.getElementById('modal-detalle-fila');
    const cuerpo = document.getElementById('detalle-fila-body');
    if (!prestamo || !hoja || !cuerpo) return;
    cuerpo.innerHTML = htmlDetallePrestamo(prestamo);
    abrirModal(hoja);
  });
  // ADR 135 D7: bajo 1024px la sección tiene otra anatomía; al cruzar el
  // ancho se vuelve a pintar (patrón de Análisis, ADR 134 D7).
  window.matchMedia?.('(max-width: 1023.98px)').addEventListener?.('change', () => {
    renderSmart(renderListaPersonales, 'personales');
  });
  registrarAccion('editar-personal',   _editarPersonal);
  registrarAccion('eliminar-personal', _eliminarPersonal);

  _inyectarForm();

  EventBus.on('state:change', ({ section }) => {
    if (section === 'personales') {
      renderBannerProposito('personales', S.personales.length > 0);
      renderSmart(renderListaPersonales, 'personales');
    }
  });

  // Re-render en cada navegación a #personales (sigue patrón de calculadoras).
  window.addEventListener('hashchange', () => {
    renderBannerProposito('personales', S.personales.length > 0);
    renderSmart(renderListaPersonales, 'personales');
  });

  // Render inicial: si la sección está activa al bootstrap.
  // registrarRender garantiza que renderAll() lo dispare después del initRouter.
  registrarRender(() => renderSmart(renderListaPersonales, 'personales'));
  renderBannerProposito('personales', S.personales.length > 0);
  renderSmart(renderListaPersonales, 'personales');
}
