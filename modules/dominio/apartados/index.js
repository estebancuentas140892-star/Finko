/**
 * apartados/index.js - API pública del dominio de apartados.
 *
 * Responsabilidades:
 * - Registrar acciones data-action propias del dominio.
 * - Inyectar los formularios en sus modales.
 * - Suscribirse a EventBus para re-renderizar cuando el estado cambia.
 * - Coordinar logic.js + view.js sin hacer cálculos ni generar HTML aquí.
 */

import { ponerSabido } from '../../ui/formulario-sabido.js';
import { validarGuardadoEn, cuentaDeGuardado } from '../../infra/guardado-en.js';
import { S, EventBus } from '../../core/state.js';
import { guardar, editar, eliminar, filasDeAporte, genId } from '../../infra/crud.js';
import { registrarAccion } from '../../ui/actions.js';
import { abrirModal, cerrarModal } from '../../ui/modales.js';
import { renderSmart, updSaldo, SALDO_MASCARA_CUENTA } from '../../infra/render.js';
import { announce } from '../../infra/a11y.js';
import { mostrarErroresForm } from '../../infra/form-errors.js';
import { confirmar } from '../../ui/confirm.js';
import { resolverPagoConPreferida, mensajeSinSaldo } from '../../infra/cuenta-helper.js';
import { wireIconoPicker, setIconoPickerValor } from '../../infra/icon-picker.js';
import { f, fechaLegible, hoy, esc as _esc } from '../../infra/utils.js';
import { mostrarToast } from '../../ui/toast.js';
import { iconoCategoria } from '../../infra/icons.js';
import { montarCalendario } from '../../ui/calendario-finko.js';
import { saleViva } from '../../ui/tarjeta-viva.js';
import { htmlFilaPapel } from '../../ui/papel.js';
import { montosOcultos } from '../../infra/privacidad.js';
import {
  validarApartado, normalizarApartado, validarAbonoApartado,
  calcularProgreso, calcularAporteSugerido, reiniciarCiclo,
  frecuenciaPrincipalIngresos, alternarRecurrencia, gastoDeReservaUsada, PLANTILLAS_APARTADO,
} from './logic.js';
import {
  renderListaApartados, renderFormApartado, renderFormAporteApartado,
  renderNudgeApartadosProximos, desdeMiles, SUGERENCIA_INICIAL, reservasEnTelefono, renderUsarReserva,
} from './view.js';
import { renderBannerProposito } from '../../ui/proposito.js';
import {
  htmlDetalleApartado, vivaNuevaReserva, fechaCortaReserva,
  vivaAporteReserva, avisoAporteReserva, vivaUsarReserva,
} from './detalle.js';

// ── HANDLERS: CREAR / ELIMINAR ───────────────────────────────────

function _nuevoApartado(el) {
  const overlay = document.getElementById('modal-apartado');
  if (!overlay) return;

  const titulo = overlay.querySelector('.modal__title');
  if (titulo) titulo.textContent = 'Nueva reserva';

  // Re-inyectar para actualizar la frecuencia pre-seleccionada según ingresos actuales.
  _inyectarFormApartado();
  _resetSugerenciaLive();
  const { nombre, monto, fecha } = el?.dataset ?? {};
  ponerSabido(overlay.querySelector('#form-apartado'), { nombre, montoObjetivo: monto, fechaObjetivo: fecha });
  abrirModal(overlay);
}

/**
 * Abre el modal de apartado en modo edición (EDIT.1) con los datos actuales
 * prellenados. No toca `montoActual` ni `recurrente`/`periodoMeses` (ver
 * `normalizarApartado`, `logic.js`): solo nombre, ícono, objetivo, fecha,
 * frecuencia y nota son editables aquí.
 * @param {HTMLElement} el - botón con data-id del apartado.
 */
function _editarApartado(el) {
  const id = el.dataset.id;
  if (!id) return;

  const apartado = S.apartados.find(a => a.id === id);
  if (!apartado) return;

  const overlay = document.getElementById('modal-apartado');
  if (!overlay) return;

  const titulo = overlay.querySelector('.modal__title');
  if (titulo) titulo.textContent = 'Editar reserva';

  _inyectarFormApartado(apartado);
  abrirModal(overlay);
}

function _guardarApartado() {
  const form = document.getElementById('form-apartado');
  if (!form) return;

  const datos = Object.fromEntries(new FormData(form));
  // T9 (A6/R16): el campo es `type="text"` con separador de miles, así que lo
  // que llega es "980.000". `desdeMiles` devuelve null si no quedó ningún
  // dígito: la validación lo rechaza igual que antes rechazaba el vacío.
  datos.montoObjetivo = desdeMiles(datos.montoObjetivo) ?? '';
  // AH.9 (ADR 174 D2): "¿Dónde lo guardas?" se valida con las cuentas de hoy.
  const errores = [...validarApartado(datos), ...validarGuardadoEn(datos, S.cuentas)];

  if (errores.length > 0) {
    mostrarErroresForm(form, errores, undefined, () => {
      const d = Object.fromEntries(new FormData(form));
      return [...validarApartado({ ...d, montoObjetivo: desdeMiles(d.montoObjetivo) ?? '' }), ...validarGuardadoEn(d, S.cuentas)];
    });
    return;
  }

  const idEdit = form.dataset.id || null;

  let nuevaId = null;
  if (idEdit) {
    const existente = S.apartados.find(a => a.id === idEdit);
    editar('apartados', idEdit, normalizarApartado(datos, existente));
  } else {
    nuevaId = guardar('apartados', normalizarApartado(datos))?.id ?? null;
  }

  const overlay = document.getElementById('modal-apartado');
  if (overlay) cerrarModal(overlay);

  renderListaApartados();
  // AHO.4f (ADR 216 D9 y D10): con la tarjeta viva, el aviso dice el primer
  // aporte y trae "Deshacer".
  if (form.matches('[data-papel-viva]') && nuevaId) {
    const viva = vivaNuevaReserva({ objetivo: datos.montoObjetivo, fecha: datos.fechaObjetivo ?? '', frecuencia: datos.frecuenciaAporte });
    mostrarToast({
      titulo: `Creaste la reserva ${datos.nombre.trim()}`,
      detalle: viva.aviso,
      tono: 'ok',
      accion: {
        texto: 'Deshacer',
        alTocar: () => {
          eliminar('apartados', nuevaId);
          renderListaApartados();
        },
      },
    });
    return;
  }
  // T11 (A9): crear un apartado no mueve dinero (nace en $0 y no toca ninguna
  // cuenta). El anuncio dice cuál es el paso que falta, en vez de dar por
  // hecho que el usuario ya apartó algo.
  announce(idEdit ? 'Reserva actualizada.' : 'Reserva creada. Registra tu primer aporte para empezar a separar el dinero.');
}

/** @param {HTMLElement} el */
async function _eliminarApartado(el) {
  const id = el.dataset.id;
  if (!id) return;

  const apartado = S.apartados.find(a => a.id === id);
  if (!apartado) return;

  const ok = await confirmar({
    titulo:         'Eliminar reserva',
    mensaje:        `¿Quieres eliminar la reserva "${apartado.nombre}"? Esta acción no se puede deshacer.`,
    confirmarTexto: 'Eliminar',
    peligroso:      true,
  });
  if (!ok) return;

  eliminar('apartados', id);
  renderListaApartados();
  announce(`Reserva "${apartado.nombre}" eliminada.`);
}

/**
 * El usuario ya usó el dinero de un apartado recurrente (pagó el SOAT): se
 * reinicia el ciclo para el próximo periodo.
 *
 * T8 (hallazgo A5, regla R26): era el único handler destructivo del dominio
 * sin `confirmar()`. Un toque ponía el apartado en su excedente (normalmente
 * $0) y avanzaba la fecha un periodo completo, sin preguntar y sin deshacer,
 * mientras eliminar el apartado (que destruye menos, porque ahí el dinero ya
 * no está en juego) sí abría un modal. Va sin `peligroso: true`: cerrar un
 * ciclo no es borrar datos.
 *
 * @param {HTMLElement} el
 */
async function _reiniciarApartado(el) {
  const id = el.dataset.id;
  if (!id) return;

  const apartado = S.apartados.find(a => a.id === id);
  if (!apartado) return;

  // AHO.4g (ADR 216 D11): en el teléfono, la hoja corta en tinta y coral.
  if (reservasEnTelefono()) {
    _abrirUsarReserva(apartado);
    return;
  }

  const reiniciado = reiniciarCiclo(apartado, hoy());
  const liberado   = (apartado.montoActual ?? 0) - (reiniciado.montoActual ?? 0);

  const ok = await confirmar({
    titulo:  'Ya usé este dinero',
    mensaje: `"${apartado.nombre}" vuelve a ${f(reiniciado.montoActual ?? 0)}`
      + (reiniciado.fechaObjetivo ? ` y su próxima fecha será el ${fechaLegible(reiniciado.fechaObjetivo)}` : '')
      + (liberado > 0
        ? `. Los ${f(liberado)} quedan como un gasto en "Otros", sin tocar tus cuentas: ese dinero salió cuando lo apartaste. Puedes cambiarle la categoría en Gastos.`
        : '.'),
    confirmarTexto: 'Sí, ya lo usé',
  });
  if (!ok) return;

  _usarReserva(apartado);

  renderListaApartados();
  announce(`Reserva "${apartado.nombre}" reiniciada para el próximo ciclo.`);
}

/**
 * Marca la reserva como usada y arranca su ciclo siguiente. Devuelve lo
 * necesario para deshacerlo (AHO.4g).
 *
 * V5 (HF.1c, ADR 145 D4): lo que se usó queda como gasto. `sinEfectoSaldo`:
 * el dinero ya había salido de las cuentas con cada aporte.
 *
 * @param {import('../../core/state.js').Apartado} apartado
 * @returns {{ antes: object, gastoId: string|null }}
 */
function _usarReserva(apartado) {
  const reiniciado = reiniciarCiclo(apartado, hoy());
  const liberado   = (apartado.montoActual ?? 0) - (reiniciado.montoActual ?? 0);
  const gasto = gastoDeReservaUsada(apartado, liberado, hoy());
  const gastoId = gasto ? genId() : null;
  if (gasto) guardar('gastos', { id: gastoId, ...gasto });

  const antes = {
    montoActual:     apartado.montoActual,
    completado:      apartado.completado,
    fechaObjetivo:   apartado.fechaObjetivo,
    fechaInicioPlan: apartado.fechaInicioPlan,
  };
  editar('apartados', apartado.id, {
    montoActual:     reiniciado.montoActual,
    completado:      reiniciado.completado,
    fechaObjetivo:   reiniciado.fechaObjetivo,
    fechaInicioPlan: reiniciado.fechaInicioPlan,
  });
  return { antes, gastoId };
}

/**
 * "Deshacer" del aviso de "Ya la usé" (AHO.4g): el gasto se va y la reserva
 * vuelve a como estaba.
 * @param {string} id
 * @param {{ antes: object, gastoId: string|null }} hecho
 */
function _deshacerUsoReserva(id, hecho) {
  if (hecho.gastoId) eliminar('gastos', hecho.gastoId);
  if (S.apartados.some(a => a.id === id)) editar('apartados', id, hecho.antes);
  renderListaApartados();
  announce('La reserva vuelve a como estaba.');
}

/**
 * "Ya la usé" en el teléfono (AHO.4g, ADR 216 D11): la hoja corta con la
 * tarjeta de la salida, en tinta y coral. "Sí, ya la usé" la marca como
 * usada y el aviso trae "Deshacer"; "Cancelar" no cambia nada.
 * @param {import('../../core/state.js').Apartado} apartado
 */
function _abrirUsarReserva(apartado) {
  const overlay = document.getElementById('modal-aporte-apartado');
  const body = overlay?.querySelector('.modal__body');
  if (!overlay || !body) return;
  const titulo = overlay.querySelector('.modal__title');
  if (titulo) titulo.textContent = 'Usar la reserva';
  body.innerHTML = renderUsarReserva(apartado);
  body.querySelector('[data-usar-si]')?.addEventListener('click', () => {
    const actual = S.apartados.find(a => a.id === apartado.id);
    if (!actual) return;
    const { aviso } = vivaUsarReserva(actual);
    const hecho = _usarReserva(actual);
    cerrarModal(overlay);
    renderListaApartados();
    mostrarToast({
      ...aviso,
      tono: 'ok',
      accion: { texto: 'Deshacer', alTocar: () => _deshacerUsoReserva(actual.id, hecho) },
    });
  }, { once: true });
  abrirModal(overlay);
}

/**
 * AP.5: la recurrencia sale del registro inicial y pasa a ser un toggle sobre
 * el apartado ya creado (acción secundaria de la tarjeta). Activar fija
 * `periodoMeses` en el default anual (SOAT, impuestos) si el apartado nunca
 * tuvo uno; desactivar conserva el valor guardado, por si se reactiva después.
 * @param {HTMLElement} el
 */
async function _toggleRecurrenteApartado(el) {
  const id = el.dataset.id;
  if (!id) return;

  const apartado = S.apartados.find(a => a.id === id);
  if (!apartado) return;

  const patch = alternarRecurrencia(apartado);

  // Un apartado completado y no recurrente desaparece de la lista (logic.js,
  // apartadosActivos). Avisar antes de que se esfume por un toque.
  if (!patch.recurrente && apartado.completado === true) {
    const ok = await confirmar({
      titulo:  'Desactivar recurrencia',
      mensaje: `"${apartado.nombre}" ya está completa: al desactivar la recurrencia, dejará de aparecer en tu lista de reservas.`,
      confirmarTexto: 'Desactivar',
    });
    if (!ok) return;
  }

  editar('apartados', id, patch);

  renderListaApartados();
  // ADR 133 D4: el interruptor de la hoja cambia sin cerrarla; la hoja se
  // vuelve a armar con el dato nuevo y el foco vuelve al interruptor.
  const cuerpo = document.getElementById('detalle-fila-body');
  if (cuerpo?.querySelector('[data-reserva-id]')?.dataset.reservaId === id) {
    const actual = S.apartados.find(a => a.id === id);
    if (actual) {
      cuerpo.innerHTML = htmlDetalleApartado(actual);
      document.getElementById(`reserva-repite-${id}`)?.focus();
    }
  }
  announce(patch.recurrente
    ? `Recurrencia activada para "${apartado.nombre}".`
    : `Recurrencia desactivada para "${apartado.nombre}".`);
}

// ── HANDLERS: PLANTILLAS + SUGERENCIA EN VIVO ────────────────────

/**
 * Rellena nombre e icono del form con una plantilla rápida (SOAT, etc.).
 * El ícono de una plantilla es un emoji curado propio de `PLANTILLAS_APARTADO`
 * (no vive en el catálogo genérico del picker compartido, CAT.2c): se fija
 * directo con `setIconoPickerValor` en vez de pasar por la grilla, igual que
 * un ícono elegido a mano se fijaría con un clic.
 * @param {HTMLElement} el
 */
function _aplicarPlantilla(el) {
  const form = document.getElementById('form-apartado');
  if (!form) return;
  const nombre = el.dataset.nombre ?? '';
  const icono  = el.dataset.icono ?? '';
  const nombreInput = form.querySelector('[name="nombre"]');
  if (nombreInput) nombreInput.value = nombre;
  // AHO.4f (ADR 216 D10): la plantilla trae un ícono de Finko, no un emoji.
  setIconoPickerValor(form.querySelector('[data-icono-picker="apartado-icono"]'), icono, /^[a-z]-/.test(icono) ? iconoCategoria(icono) : _esc(icono));
  form.querySelector('[name="montoObjetivo"]')?.focus();
}

/**
 * Recalcula el hint en vivo del aporte sugerido a partir de lo que el usuario
 * lleva escrito en el form (monto objetivo + fecha + frecuencia).
 */
function _actualizarSugerenciaLive() {
  const form = document.getElementById('form-apartado');
  const hint = document.getElementById('apartado-sugerencia-live');
  if (!form || !hint) return;

  const datos    = Object.fromEntries(new FormData(form));
  const objetivo = Number(desdeMiles(datos.montoObjetivo));

  if (!Number.isFinite(objetivo) || objetivo <= 0 || !datos.fechaObjetivo) {
    hint.textContent = SUGERENCIA_INICIAL;
    return;
  }

  const sugerido = calcularAporteSugerido({
    montoObjetivo:    objetivo,
    montoActual:      0,
    fechaObjetivo:    datos.fechaObjetivo,
    frecuenciaAporte: datos.frecuenciaAporte,
  }, hoy());

  hint.textContent = sugerido
    ? `Aparta ${f(sugerido.aportePorPeriodo)} ${sugerido.etiquetaPeriodo} (${sugerido.numPeriodos} ${sugerido.numPeriodos === 1 ? 'aporte' : 'aportes'}) para llegar a tiempo.`
    : 'Revisa la fecha: debe ser futura para calcular el aporte.';
}

function _resetSugerenciaLive() {
  const hint = document.getElementById('apartado-sugerencia-live');
  if (hint) hint.textContent = SUGERENCIA_INICIAL;
}

// ── HANDLERS: APORTAR ────────────────────────────────────────────

/** @param {HTMLElement} el */
function _abrirAporte(el) {
  const id = el.dataset.id;
  if (!id) return;

  const apartado = S.apartados.find(a => a.id === id);
  if (!apartado) return;

  const overlay = document.getElementById('modal-aporte-apartado');
  if (!overlay) return;

  // AHO.4g (ADR 216 D11): en el teléfono la hoja dice la operación y la
  // tarjeta, la reserva; el escritorio la nombra en el título.
  const papel = reservasEnTelefono();
  const titulo = overlay.querySelector('.modal__title');
  if (titulo) titulo.textContent = papel ? 'Aportar a una reserva' : `Aportar a ${apartado.nombre}`;

  // AP.5a: mismo cálculo que el hint en vivo del formulario de creación
  // (`_actualizarSugerenciaLive`), aplicado aquí al apartado ya guardado para
  // prellenar el monto en vez de dejarlo en blanco.
  const sugerencia = calcularAporteSugerido(apartado, hoy());

  const body = overlay.querySelector('.modal__body');
  if (body) {
    body.innerHTML = renderFormAporteApartado(apartado, sugerencia, { papel });
    const form = body.querySelector('#form-aporte-apartado');
    form?.addEventListener('submit', (e) => {
      e.preventDefault();
      _guardarAporte();
    });
    if (form && papel) {
      const pintar = () => _pintarVivaAporteReserva(form, apartado);
      form.addEventListener('input', pintar);
      form.addEventListener('change', pintar);
      // Si la cuenta no alcanza, el botón lleva a elegir otra (ADR 216 D5).
      form.addEventListener('preguntas:seguir', (e) => {
        if (e.detail?.id !== 'monto' || _alcanzaAporteReserva(form)) return;
        e.preventDefault();
        form.querySelector('#aporte-reserva-sale [data-preguntas-ir]')?.click();
      });
      pintar();
    } else {
      // ADR 133 D4: el botón dice el monto que se va a aportar.
      const monto  = body.querySelector('#aporte-apartado-monto');
      const enviar = body.querySelector('#aporte-apartado-enviar span');
      monto?.addEventListener('input', () => {
        const n = Number(desdeMiles(monto.value)) || 0;
        if (enviar) enviar.textContent = n > 0 ? `Aportar ${f(n)}` : 'Aportar a la reserva';
      });
      monto?.focus();
    }
  }

  abrirModal(overlay);
}

/**
 * ¿La cuenta elegida alcanza para el aporte escrito? Sin cuenta o sin
 * cifra, sí: lo que falta lo dice el motor (AHO.4g).
 * @param {HTMLFormElement} form
 * @returns {boolean}
 */
function _alcanzaAporteReserva(form) {
  const monto = desdeMiles(form.querySelector('[name="monto"]')?.value ?? '') ?? 0;
  const cuentaId = form.querySelector('[name="cuentaId"]:checked')?.value ?? '';
  const cuenta = (S.cuentas ?? []).find(c => c.id === cuentaId);
  return !cuenta || !(monto > 0) || (Number(cuenta.saldo) || 0) >= monto;
}

/**
 * AHO.4g (ADR 216 D11): pinta la tarjeta viva del aporte a una reserva (la
 * cifra, la barra con la rayita de hoy y la consecuencia), "Sale de" en la
 * bandeja con lo que le queda, y el botón: "Aportar $86.700", apagado sin
 * cifra, o "Elegir otra cuenta" si la cuenta no alcanza. El patrón del
 * aporte a una meta (`metas/index.js`). Sin tarjeta no hace nada.
 * @param {HTMLFormElement} form
 * @param {import('../../core/state.js').Apartado} apartado
 */
function _pintarVivaAporteReserva(form, apartado) {
  if (!form.querySelector('[data-papel-hoja]')) return;
  const poner = (sel, html, nombre) => {
    const el = form.querySelector(sel);
    if (!el) return;
    if (el.innerHTML !== html) el.innerHTML = html;
    if (nombre) el.setAttribute('aria-label', nombre);
  };
  const monto = desdeMiles(form.querySelector('[name="monto"]')?.value ?? '') ?? 0;
  const viva = vivaAporteReserva(apartado, monto);
  poner('#aporte-reserva-papel-monto', viva.cifra, monto > 0 ? `Aportas ${f(monto)}. Cambiar` : 'Aportas: sin responder');
  poner('#aporte-reserva-barra', viva.barra);
  poner('#aporte-reserva-consec', viva.consec);
  form.toggleAttribute('data-viva-logro', viva.reune);
  const cuentaId = form.querySelector('[name="cuentaId"]:checked')?.value ?? '';
  const cuenta = (S.cuentas ?? []).find(c => c.id === cuentaId);
  if (cuenta) {
    const guardada = cuentaDeGuardado(apartado.guardadoEn, S.cuentas)?.id === cuenta.id;
    const sale = saleViva({ cuenta, monto, nota: guardada ? 'es donde la guardas' : '', oculto: montosOcultos('apartados'), mascara: SALDO_MASCARA_CUENTA });
    poner('#aporte-reserva-sale', sale.html);
    poner('#aporte-reserva-papel-cuenta', htmlFilaPapel({ icono: 'i-cuentas', rotulo: 'Sale de', valor: cuenta.nombre, sub: sale.sub, alerta: !sale.alcanza, chev: true }),
      `Sale de ${cuenta.nombre}. ${sale.sub}. Cambiar`);
    form.querySelector('#aporte-reserva-papel-cuenta')?.classList.toggle('papel__fila--alerta', !sale.alcanza);
  }
  const alcanza = _alcanzaAporteReserva(form);
  const bloque = form.querySelector('[data-pregunta-id="monto"]');
  if (bloque) {
    bloque.dataset.seguirGuarda = !(monto > 0) ? 'Aportar' : alcanza ? `Aportar ${f(monto)}` : 'Elegir otra cuenta';
    bloque.toggleAttribute('data-seguir-apagado', !(monto > 0));
    if (monto > 0 && !alcanza) bloque.dataset.seguirIcono = 'i-cuentas';
    else delete bloque.dataset.seguirIcono;
  }
  const remate = form.querySelector('[data-aporte-remate]');
  if (remate) remate.textContent = monto > 0 ? `Aportar ${f(monto)}` : 'Aportar';
}

/**
 * AHO.4g: "Deshacer" del aviso del aporte: la reserva vuelve a como estaba
 * (lo reunido y sus filas de aporte) y cada cuenta recupera lo que puso.
 * @param {string} id
 * @param {object} antes
 * @param {{ cuentaId: string, monto: number }[]} splits
 */
function _deshacerAporteReserva(id, antes, splits) {
  if (!S.apartados.some(a => a.id === id)) return;
  editar('apartados', id, antes);
  for (const s of splits) _ajustarSaldoCuenta(s.cuentaId, s.monto);
  renderListaApartados();
  updSaldo();
  announce('Aporte deshecho.');
}

async function _guardarAporte() {
  const form = document.getElementById('form-aporte-apartado');
  if (!form) return;
  const viva = form.matches('[data-papel-viva]');

  const datos   = Object.fromEntries(new FormData(form));
  // T9 (A6/R16): el campo llega como "220.000".
  const monto   = desdeMiles(datos.monto) ?? '';
  const errores = validarAbonoApartado(monto);
  if (errores.length > 0) {
    mostrarErroresForm(form, errores, undefined, () => validarAbonoApartado(desdeMiles(form.elements.monto?.value) ?? ''));
    return;
  }

  const apartado = S.apartados.find(a => a.id === datos.apartadoId);
  if (!apartado) return;

  const aporte = Number(monto);
  const cuentasActivas = (S.cuentas ?? []).filter(c => c.activa !== false);

  // Resolver de qué cuenta(s) sale el dinero, reusando el patrón compartido:
  // usa la cuenta elegida en el selector y, si no alcanza y hay más, reparte.
  // Con 0 cuentas activas el aporte vale como seguimiento (no descuenta nada).
  let splits = [];
  if (cuentasActivas.length > 0) {
    splits = await resolverPagoConPreferida(
      S.cuentas,
      aporte,
      datos.cuentaId,
      `registrar el aporte a "${apartado.nombre}"`,
    );
    if (splits === null) return; // canceló o fue redirigido a Mis Cuentas

    // SAL.1 (ADR 163): una sola cuenta que no alcanza no se sobregira.
    if (splits.length === 1) {
      const c = S.cuentas.find(x => x.id === splits[0].cuentaId);
      const saldoCuenta = c?.saldo ?? 0;
      if (saldoCuenta < splits[0].monto) {
        await confirmar({
          titulo:         'Saldo insuficiente',
          mensaje:        mensajeSinSaldo(c, splits[0].monto),
          confirmarTexto: 'Entendido',
          soloAceptar:    true,
        });
        return;
      }
    }
  }

  const antes = {
    montoActual: apartado.montoActual ?? 0,
    completado:  Boolean(apartado.completado),
    aportes:     Array.isArray(apartado.aportes) ? [...apartado.aportes] : [],
  };
  const nuevoMonto = (apartado.montoActual ?? 0) + aporte;
  const { completado } = calcularProgreso({ ...apartado, montoActual: nuevoMonto });

  // HF.1c (ADR 145 D1): el aporte deja su fila, una por cuenta del reparto.
  const aportes = [...(Array.isArray(apartado.aportes) ? apartado.aportes : []), ...filasDeAporte(splits, aporte, hoy())];
  editar('apartados', datos.apartadoId, { montoActual: nuevoMonto, completado, aportes });

  // Descontar el aporte de cada cuenta del reparto.
  for (const s of splits) {
    _ajustarSaldoCuenta(s.cuentaId, -s.monto);
  }

  const overlay = document.getElementById('modal-aporte-apartado');
  if (overlay) cerrarModal(overlay);

  renderListaApartados();
  updSaldo();
  // AHO.4g (ADR 216 D11): en el teléfono, el aviso con "Deshacer".
  if (viva) {
    mostrarToast({
      ...avisoAporteReserva(apartado, aporte, nuevoMonto),
      tono: 'ok',
      accion: { texto: 'Deshacer', alTocar: () => _deshacerAporteReserva(apartado.id, antes, splits) },
    });
    return;
  }
  announce(completado
    ? `¡Reserva "${apartado.nombre}" completada! 🎉`
    : `Aporte de ${f(aporte)} registrado en "${apartado.nombre}".`
  );
}

/**
 * Ajusta el saldo de la cuenta indicada en `delta` (positivo o negativo).
 * No-op si `cuentaId` es null/undefined o la cuenta no existe.
 * @param {string|null|undefined} cuentaId
 * @param {number} delta
 */
function _ajustarSaldoCuenta(cuentaId, delta) {
  if (!cuentaId || delta === 0) return;
  const cuenta = (S.cuentas ?? []).find(c => c.id === cuentaId);
  if (!cuenta) return;
  editar('cuentas', cuentaId, { saldo: (cuenta.saldo ?? 0) + delta });
}

// ── INICIALIZACIÓN ───────────────────────────────────────────────

/**
 * (Re)Inyecta el HTML del formulario de apartado en el modal y cablea sus
 * listeners locales. Único punto de entrada para crear (`apartado` null) y
 * editar (EDIT.1, `apartado` presente).
 * @param {import('../../core/state.js').Apartado|null} [apartado] modo edición si se pasa.
 */
function _inyectarFormApartado(apartado = null) {
  const body = document.getElementById('modal-apartado-body');
  if (!body) return;

  const frecuenciaPreferida = frecuenciaPrincipalIngresos(S.ingresos);
  // GUI.6 (ADR 219 D8): en el teléfono, crear y editar con la tarjeta viva.
  const papel = reservasEnTelefono();
  body.innerHTML = renderFormApartado(apartado, frecuenciaPreferida, { papel });

  const form = body.querySelector('#form-apartado');
  if (!form) return;

  if (apartado) form.dataset.id = apartado.id;

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    _guardarApartado();
  });
  if (papel) {
    _wireReservaPapel(form);
    return;
  }

  // Recalcular el aporte sugerido cada vez que cambian monto, fecha o frecuencia.
  form.addEventListener('input', _actualizarSugerenciaLive);
  form.addEventListener('change', _actualizarSugerenciaLive);

  // CAT.2c: selector compacto de ícono. El form se re-renderiza completo en
  // cada apertura (arriba en esta misma función), así que basta wirearlo aquí:
  // no hace falta resetIconoPicker (a diferencia de Metas, que reusa un form
  // singleton entre aperturas).
  wireIconoPicker(form.querySelector('[data-icono-picker="apartado-icono"]'));
}

/** AHO.4f: qué se ve de la tarjeta en cada pregunta; lo demás es la tarjeta completa. */
const _FASE_RESERVA = { plantilla: 'que', nombre: 'escribe', objetivo: 'cifra', fecha: 'cuando', frecuencia: 'cuando' };

/**
 * AHO.4f (ADR 216 D10): cablea la reserva nueva con la tarjeta viva. Tocar
 * una plantilla pone el nombre y su ícono (el motor sigue a lo que falta);
 * "Escribir otro" deja el nombre para escribirlo en la tarjeta; "14 más"
 * muestra las demás. Elegir un día o "Sin fecha" sigue. Cada pregunta dice
 * qué se ve de la tarjeta (`data-viva-fase`).
 * @param {HTMLFormElement} form
 */
function _wireReservaPapel(form) {
  const pintar = () => _pintarVivaReserva(form);
  form.addEventListener('preguntas:ir', (e) => _faseVivaReserva(form, e.detail?.id));
  const nombre = form.querySelector('#apartado-nombre');
  const icono = form.querySelector('#apartado-icono');
  form.querySelector('.reserva-que')?.addEventListener('change', (e) => {
    const r = e.target.closest('input[name="plantilla"]');
    if (!r || !nombre || !icono) return;
    if (r.value) nombre.value = r.value;
    // "Escribir otro" borra el nombre de una plantilla; uno propio se queda.
    else if (PLANTILLAS_APARTADO.some(p => p.nombre === nombre.value.trim())) nombre.value = '';
    icono.value = r.dataset.icono ?? '';
    nombre.dispatchEvent(new Event('input', { bubbles: true }));
  });
  form.querySelector('[data-reserva-mas]')?.addEventListener('click', (e) => {
    const mas = e.currentTarget;
    const extras = [...form.querySelectorAll('.reserva-teja--extra')];
    extras.forEach((t) => { t.hidden = false; });
    mas.hidden = true;
    mas.setAttribute('aria-expanded', 'true');
    form.dispatchEvent(new CustomEvent('preguntas:medir'));
    extras[0]?.querySelector('input')?.focus();
  });

  const fecha = form.querySelector('#apartado-fecha');
  const sinFecha = form.querySelector('[data-reserva-sin-fecha]');
  const dicho = form.querySelector('#apartado-fecha-resumen');
  const calendario = form.querySelector('#apartado-calendario');
  const elegir = (iso, origen) => {
    if (!fecha) return;
    fecha.value = iso;
    sinFecha?.setAttribute('aria-pressed', String(!iso));
    if (dicho) dicho.textContent = iso ? fechaCortaReserva(iso) : 'Sin fecha';
    fecha.dispatchEvent(new Event('input', { bubbles: true }));
    origen?.dispatchEvent(new CustomEvent('preguntas:elegido', { bubbles: true }));
  };
  // ENT.5 (ADR 218 D10): una fecha por venir; lo que ya pasó se apaga.
  const mostrarFecha = montarCalendario(calendario, {
    valor: fecha?.value ?? '',
    futura: true,
    alElegir: (iso) => elegir(iso, calendario),
  });
  sinFecha?.addEventListener('click', () => {
    mostrarFecha('');
    elegir('', sinFecha);
  });
  form.addEventListener('input', pintar);
  form.addEventListener('change', pintar);
  pintar();
}

/**
 * AHO.4f (ADR 216 D3): con cada pregunta, la tarjeta dice lo de ahora: "Tu
 * reserva" con el nombre grande, o "Necesitas" con la cifra mientras se
 * escribe cuánto y se elige cuándo. Corre antes de que el motor pinte (así
 * la tira dice lo mismo).
 * @param {HTMLFormElement} form
 * @param {string} [id]
 */
function _faseVivaReserva(form, id) {
  const fase = _FASE_RESERVA[id] ?? 'lista';
  form.dataset.vivaFase = fase;
  const k = form.querySelector('#reserva-viva-k');
  if (k) k.textContent = fase === 'cifra' || fase === 'cuando' ? 'Necesitas' : 'Tu reserva';
}

/**
 * AHO.4f (ADR 216 D10): pinta la tarjeta viva de la reserva nueva con lo
 * respondido: la teja, el nombre, la cifra, el camino y las fichas.
 * @param {HTMLFormElement} form
 */
function _pintarVivaReserva(form) {
  if (!form.querySelector('[data-papel-hoja]')) return;
  const valor = (sel) => form.querySelector(sel)?.value ?? '';
  const nombre = valor('#apartado-nombre').trim();
  const objetivo = desdeMiles(valor('#apartado-objetivo')) ?? 0;
  const viva = vivaNuevaReserva({
    nombre,
    // GUI.6b (ADR 219 D8): una reserva guardada sin ícono, si su nombre es
    // una plantilla, muestra el de la plantilla (solo en la tarjeta).
    icono: valor('#apartado-icono') || (form.querySelector('input[name="plantilla"]:checked')?.dataset.icono ?? ''),
    objetivo,
    fecha: valor('#apartado-fecha'),
    sinFecha: form.querySelector('[data-reserva-sin-fecha]')?.getAttribute('aria-pressed') === 'true',
    frecuencia: form.querySelector('input[name="frecuenciaAporte"]:checked')?.value ?? 'Mensual',
    // GUI.6b: al editar, lo ya apartado descuenta del camino.
    actual: form.dataset.id ? (S.apartados ?? []).find(a => a.id === form.dataset.id)?.montoActual ?? 0 : 0,
  });
  const poner = (sel, html) => {
    const el = form.querySelector(sel);
    if (el && el.innerHTML !== html) el.innerHTML = html;
  };
  poner('#reserva-viva-teja', viva.teja);
  poner('#reserva-viva-nombre', _esc(nombre));
  poner('#reserva-viva-objetivo', viva.cifra);
  poner('#reserva-viva-cuando', viva.cuando);
  poner('#reserva-viva-chips', viva.chips);
  const lema = form.querySelector('#reserva-viva-lema');
  if (lema) lema.hidden = Boolean(nombre);
  form.querySelector('#reserva-viva-teja')?.setAttribute('aria-label', nombre ? `${nombre}. Elegir otro pago` : 'Elegir para qué pago es');
  form.querySelector('#reserva-viva-nombre')?.setAttribute('aria-label', `${nombre}. Cambiar el nombre`);
  form.querySelector('#reserva-viva-objetivo')?.setAttribute('aria-label', objetivo > 0 ? `Necesitas ${f(objetivo)}. Cambiar` : 'Cuánto necesitas');
}

export function initApartados() {
  registrarAccion('nuevo-apartado',            _nuevoApartado);
  registrarAccion('editar-apartado',           _editarApartado);
  registrarAccion('eliminar-apartado',         _eliminarApartado);
  registrarAccion('aportar-apartado',          _abrirAporte);
  registrarAccion('reiniciar-apartado',        _reiniciarApartado);
  registrarAccion('apartado-plantilla',        _aplicarPlantilla);
  registrarAccion('toggle-recurrente-apartado', _toggleRecurrenteApartado);

  // ADR 133 D4: en el teléfono cada reserva es una fila que abre su hoja
  // (`#modal-detalle-fila`), armada con los datos de la reserva.
  registrarAccion('reserva-detalle', (el) => {
    const apartado = S.apartados.find(a => a.id === el.dataset.id);
    const hoja = document.getElementById('modal-detalle-fila');
    const cuerpo = document.getElementById('detalle-fila-body');
    if (!apartado || !hoja || !cuerpo) return;
    cuerpo.innerHTML = htmlDetalleApartado(apartado);
    abrirModal(hoja);
  });
  window.matchMedia?.('(max-width: 1023.98px)').addEventListener?.('change', () => {
    renderSmart(renderListaApartados, 'apartados');
  });

  _inyectarFormApartado();

  EventBus.on('state:change', ({ section }) => {
    if (section === 'apartados') {
      renderBannerProposito('apartados', S.apartados.length > 0);
      renderSmart(renderListaApartados, 'apartados');
      renderNudgeApartadosProximos();
    }
  });

  // "Distribuir mi ingreso" (ADR 012, MC.4a): aplica los aportes a apartados del
  // plan. Solo suma a montoActual y recalcula `completado`; el descuento de la
  // cuenta de origen lo hace tesorería de forma centralizada (no aquí).
  EventBus.on('distribucion:aplicar', ({ items, cuentaOrigenId = null }) => {
    const aportesDelPlan = (items ?? []).filter(i => i.tipo === 'apartado' && i.monto > 0);
    for (const it of aportesDelPlan) {
      const apartado = S.apartados.find(a => a.id === it.id);
      if (!apartado) continue;
      const nuevoMonto = (apartado.montoActual ?? 0) + it.monto;
      const { completado } = calcularProgreso({ ...apartado, montoActual: nuevoMonto });
      // HF.1c: la fila lleva la cuenta de la que Distribuir descontó.
      const aportes = [
        ...(Array.isArray(apartado.aportes) ? apartado.aportes : []),
        ...filasDeAporte(cuentaOrigenId ? [{ cuentaId: cuentaOrigenId, monto: it.monto }] : [], it.monto, hoy(), { origen: 'distribucion' }),
      ];
      editar('apartados', it.id, { montoActual: nuevoMonto, completado, aportes });
    }
  });

  // Re-render al navegar a #apartados (no hay state:change que lo dispare).
  window.addEventListener('hashchange', () => {
    renderBannerProposito('apartados', S.apartados.length > 0);
    renderSmart(renderListaApartados, 'apartados');
    renderNudgeApartadosProximos();
  });

  renderBannerProposito('apartados', S.apartados.length > 0);
  renderSmart(renderListaApartados, 'apartados');
  renderNudgeApartadosProximos();
}
