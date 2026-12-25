/**
 * inversiones/index.js - API pública del dominio Inversión (J.2).
 *
 * Responsabilidades:
 * - Registrar acciones: inversion-nueva, inversion-eliminar.
 * - Coordinar logic.js + view.js. Persistir vía crud.js (inversiones es una
 *   colección top-level de S, así que guardar()/eliminar() aplican directo).
 * - Suscribirse a EventBus para re-render cuando cambian las inversiones.
 *
 * Desde INV.1 este dominio **mueve dinero real**: es el último de las cuatro
 * bolsas de ahorro en cruzar esa línea. Lo hace siempre vía `editar('cuentas',
 * ...)` de `infra/crud.js` y nunca importando tesorería (regla ADN #10,
 * precedente exacto PE.7 en `personales`). El motivo y la regla que lo obliga
 * están en el [ADR 053](../../../docs/DECISIONS/053-invariante-de-patrimonio.md).
 */

import { ponerSabido } from '../../ui/formulario-sabido.js';
import { S, EventBus }               from '../../core/state.js';
import { guardar, editar, eliminar, filasDeAporte } from '../../infra/crud.js';
import { registrarAccion }           from '../../ui/actions.js';
import { abrirModal, cerrarModal }   from '../../ui/modales.js';
import { renderSmart, registrarRender, updSaldo } from '../../infra/render.js';
import { announce }                  from '../../infra/a11y.js';
import { mostrarErroresForm }        from '../../infra/form-errors.js';
import { confirmar }                 from '../../ui/confirm.js';
import { mensajeSinSaldo }           from '../../infra/cuenta-helper.js';
import { f, hoy, esc as _esc }       from '../../infra/utils.js';
import { desdeMiles }                from '../../infra/miles.js';
import { mostrarToast }              from '../../ui/toast.js';
import { montosOcultos }             from '../../infra/privacidad.js';
import { validarInversion, normalizarInversion, origenSugerido, tipoSugeridoPorEntidad, loQueVuelve } from './logic.js';
import { renderInversion, renderFormInversion, inversionEnTelefono } from './view.js';
import { htmlDetalleInversion, vivaNuevaInversion, htmlOrigenesInversion, avisoInversion } from './detalle.js';
import { renderBannerProposito } from '../../ui/proposito.js';

// ── HELPERS DE MODAL ─────────────────────────────────────────────

function _getOverlay() {
  return document.getElementById('modal-inversion');
}

function _setBody(html) {
  const body = document.getElementById('modal-inversion-body');
  if (body) body.innerHTML = html;
}

// ── SALDO DE CUENTAS (INV.1) ─────────────────────────────────────

/**
 * Ajusta el saldo de una cuenta en `delta` (positivo suma, negativo descuenta).
 * No-op si no hay cuenta o si ya no existe.
 *
 * Copia literal del helper de Compromisos, Apartados, Metas y `personales`: ADN
 * #10 impide que un dominio importe a otro, así que la duplicación es
 * intencional y ya está registrada como candidata a unificarse en **ARQ.2**.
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
 * Cablea el revelado del selector de cuenta según la rama de origen elegida, y
 * la sugerencia que sigue a la fecha de inicio (INV.1).
 *
 * **La sugerencia solo se mueve mientras el usuario no haya contestado.** Cambiar
 * la fecha reubica la rama sugerida, porque la fecha es de donde sale la
 * sugerencia; pero en cuanto el usuario toca los chips, la fecha deja de
 * mandar: pisarle su respuesta convertiría una confirmación en una trampa.
 *
 * @param {HTMLFormElement} form
 */
function _wireOrigen(form) {
  const bloque = form.querySelector('#inv-origen-cuenta');
  const fecha  = form.querySelector('#inv-fecha');
  if (!bloque) return; // sin cuentas activas no se dibujó la pregunta

  let elegidoAMano = false;

  const aplicar = (origen) => {
    const radio = form.querySelector(`input[name="origen"][value="${origen}"]`);
    if (radio) radio.checked = true;
    bloque.hidden = origen !== 'cuenta';
  };

  form.addEventListener('change', (e) => {
    const t = e.target;
    if (t.name === 'origen') {
      elegidoAMano = true;
      bloque.hidden = t.value !== 'cuenta';
      return;
    }
    if (t === fecha && !elegidoAMano) {
      aplicar(origenSugerido(fecha.value, hoy()));
    }
  });
}

/**
 * MK.3b (ADR 172 D5): elegir Wenia sugiere el tipo Cripto, que se puede
 * cambiar después. En el teléfono (AHO.4h) el tipo es una teja.
 * @param {HTMLFormElement} form
 */
function _wireEntidad(form) {
  form.addEventListener('change', (e) => {
    if (e.target.name !== 'entidad') return;
    const sugerido = tipoSugeridoPorEntidad(e.target.value);
    if (!sugerido) return;
    const teja = form.querySelector(`input[name="tipo"][type="radio"][value="${CSS.escape(sugerido)}"]`);
    if (teja) {
      if (teja.checked) return;
      teja.checked = true;
      teja.dispatchEvent(new Event('input', { bubbles: true }));
      return;
    }
    const tipo = form.querySelector('[name="tipo"]');
    if (!tipo || tipo.value === sugerido) return;
    tipo.value = sugerido;
    tipo.dispatchEvent(new Event('change', { bubbles: true }));
  });
}

/** AHO.4h: qué dice la tarjeta en cada pregunta; lo demás es la tarjeta completa. */
const _FASE_INV = { clase: 'que', nombre: 'escribe', monto: 'cifra', origen: 'origen', tasa: 'tasa', plazo: 'plazo' };

/**
 * AHO.4h (ADR 216 D15): cablea la inversión con la tarjeta viva. Cada
 * pregunta dice qué muestra la tarjeta (`data-viva-fase`) antes de que el
 * motor la pinte (así la tira dice lo mismo); la tasa ajusta su ayuda a la
 * clase y el nombre, su ejemplo. Elegir una cuenta o "Ya la tenía" dice el
 * origen.
 * @param {HTMLFormElement} form
 * @param {import('../../core/state.js').Inversion|null} inversion
 */
function _wireInversionPapel(form, inversion) {
  const pintar = () => _pintarVivaInversion(form, inversion);
  form.addEventListener('preguntas:ir', (e) => {
    form.dataset.vivaFase = _FASE_INV[e.detail?.id] ?? 'lista';
    pintar();
  });
  const origen = form.querySelector('#inv-origen');
  form.querySelector('#inv-origenes')?.addEventListener('change', (e) => {
    const r = e.target.closest('input[name="cuentaId"]');
    if (r && origen) origen.value = r.value ? 'cuenta' : 'preexistente';
  });
  form.querySelector('.inv-tejas')?.addEventListener('change', (e) => {
    const r = e.target.closest('input[name="tipo"]');
    if (!r) return;
    const nombre = form.querySelector('#inv-nombre');
    if (nombre && r.dataset.ej) nombre.placeholder = r.dataset.ej;
    const tasa = form.querySelector('.inv-tasa');
    if (tasa) tasa.dataset.ayuda = r.value === 'CDT' ? 'La efectiva anual (EA) que dice tu CDT.' : 'La efectiva anual (EA) que te dan o esperas.';
  });
  form.addEventListener('input', pintar);
  form.addEventListener('change', pintar);
  _wireEntidad(form);
  pintar();
}

/**
 * AHO.4h (ADR 216 D15): pinta la tarjeta viva con lo respondido y, si
 * cambió la cifra o la fecha, las cuentas de "¿De dónde salió el dinero?"
 * con lo que les quedaría. La elegida que ya no alcanza se desmarca: la
 * pregunta vuelve a faltar. Sin tarjeta (escritorio) no hace nada.
 * @param {HTMLFormElement} form
 * @param {import('../../core/state.js').Inversion|null} inversion
 */
function _pintarVivaInversion(form, inversion) {
  if (!form.querySelector('[data-papel-hoja]')) return;
  const valor = (sel) => form.querySelector(sel)?.value ?? '';
  const fase = form.dataset.vivaFase || 'lista';
  const nombre = valor('#inv-nombre').trim();
  const monto = desdeMiles(valor('#inv-monto')) ?? 0;
  const fechaInicio = valor('#inv-fecha') || hoy();

  const caja = form.querySelector('#inv-origenes');
  if (caja) {
    const oculto = montosOcultos('inversion');
    const yaPrimero = origenSugerido(fechaInicio, hoy()) === 'preexistente';
    const clave = `${monto}|${yaPrimero}|${oculto}`;
    if (caja.dataset.clave !== clave) {
      caja.dataset.clave = clave;
      const antes = caja.querySelector('input[name="cuentaId"]:checked')?.value ?? null;
      const activas = (S.cuentas ?? []).filter(c => c.activa !== false);
      caja.innerHTML = `<legend class="sr-only">De dónde salió el dinero</legend>${htmlOrigenesInversion(activas, monto, antes, { oculto, yaPrimero })}`;
    }
  }
  const marcado = form.querySelector('input[name="cuentaId"]:checked');
  let origen = null;
  if (inversion) {
    const cuenta = inversion.cuentaId ? (S.cuentas ?? []).find(c => c.id === inversion.cuentaId) ?? null : null;
    origen = inversion.cuentaId ? { cuenta, fijo: true } : { ya: true, fijo: true };
  } else if (marcado) {
    origen = marcado.value ? { cuenta: (S.cuentas ?? []).find(c => c.id === marcado.value) ?? null } : { ya: true };
  }

  const viva = vivaNuevaInversion({
    tipo: form.querySelector('input[name="tipo"]:checked')?.value ?? '',
    nombre,
    monto,
    tasa: valor('#inv-tasa'),
    plazo: valor('#inv-plazo'),
    fechaInicio,
    origen,
  }, fase);
  const poner = (sel, html) => {
    const el = form.querySelector(sel);
    if (el && el.innerHTML !== html) el.innerHTML = html;
  };
  poner('#inv-viva-teja', viva.teja);
  poner('#inv-viva-k', _esc(viva.k));
  poner('#inv-viva-nombre', `${_esc(nombre)}${viva.extra ? `<span class="inv-viva__extra"> · ${_esc(viva.extra)}</span>` : ''}`);
  poner('#inv-viva-cifra', viva.cifra);
  poner('#inv-viva-barra', viva.barra);
  poner('#inv-viva-consec', viva.consec);
  poner('#inv-viva-linea', viva.linea);
  poner('#inv-viva-chips', viva.chips);
  const lema = form.querySelector('#inv-viva-lema');
  if (lema) lema.hidden = Boolean(nombre);
  const tipo = form.querySelector('input[name="tipo"]:checked')?.value ?? '';
  form.querySelector('#inv-viva-teja')?.setAttribute('aria-label', tipo ? `${tipo}. Elegir otra clase` : 'Elegir en qué inviertes');
  form.querySelector('#inv-viva-nombre')?.setAttribute('aria-label', `${nombre}. Cambiar el nombre`);
  const cifra = form.querySelector('#inv-viva-cifra');
  if (cifra) {
    cifra.dataset.preguntasIr = fase === 'tasa' || fase === 'plazo' ? fase : 'monto';
    cifra.setAttribute('aria-label', monto > 0 ? `Invertiste ${f(monto)}. Cambiar` : 'Cuánto invertiste');
  }
}

// ── HANDLERS DE ACCIÓN ───────────────────────────────────────────

function _nuevaInversion(el) {
  const overlay = _getOverlay();
  if (!overlay) return;

  // AHO.4h (ADR 216 D15): en el teléfono, la tarjeta viva.
  const papel = inversionEnTelefono();
  const titulo = overlay.querySelector('.modal__title');
  if (titulo) titulo.textContent = papel ? 'Nueva inversión' : 'Registrar inversión';

  // INV.1: el form ahora depende de `S.cuentas` (pregunta el origen del dinero),
  // así que re-inyectarlo en cada apertura es obligatorio y no una comodidad:
  // crear una cuenta después dejaría la pregunta invisible hasta recargar la app.
  // Mismo motivo que en `_nuevoPersonal()` y `_nuevoApartado()`.
  _setBody(renderFormInversion({ fechaInicio: hoy(), papel }));

  const form = document.getElementById('form-inversion');
  if (form) {
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      _guardarInversion(form);
    });
    if (papel) {
      _wireInversionPapel(form, null);
      const { nombre, monto } = el?.dataset ?? {};
      ponerSabido(form, { nombre, monto });
    } else {
      _wireOrigen(form);
      _wireEntidad(form);
    }
  }
  abrirModal(overlay);
}

/**
 * Abre el modal de inversión en modo edición (EDIT.1) con los datos actuales
 * prellenados. El origen del dinero no se vuelve a preguntar (ver
 * `_renderOrigenEditable` en `view.js`): `_wireOrigen()` no aplica aquí.
 * @param {HTMLElement} el - botón con data-id de la inversión.
 */
function _editarInversion(el) {
  const id = el.dataset.id;
  if (!id) return;

  const inversion = (S.inversiones ?? []).find(x => x.id === id);
  if (!inversion) return;

  const overlay = _getOverlay();
  if (!overlay) return;

  const titulo = overlay.querySelector('.modal__title');
  if (titulo) titulo.textContent = 'Editar inversión';

  const papel = inversionEnTelefono();
  _setBody(renderFormInversion({ fechaInicio: inversion.fechaInicio, inversion, papel }));

  const form = document.getElementById('form-inversion');
  if (form) {
    form.dataset.id = inversion.id;
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      _guardarInversion(form);
    });
    if (papel) _wireInversionPapel(form, inversion);
    else _wireEntidad(form);
  }
  abrirModal(overlay);
}

/** @param {HTMLFormElement} form */
async function _guardarInversion(form) {
  const datos   = Object.fromEntries(new FormData(form));
  const errores = validarInversion(datos);

  if (errores.length > 0) {
    mostrarErroresForm(form, errores, undefined, () => validarInversion(Object.fromEntries(new FormData(form))));
    return;
  }

  const idEdit = form.dataset.id || null;
  // AHO.4h (ADR 216 D9 y D15): con la tarjeta viva, el aviso trae "Deshacer".
  const viva = form.matches('[data-papel-viva]');

  if (idEdit) {
    const existente = (S.inversiones ?? []).find(x => x.id === idEdit);
    if (!existente) return;
    const antes = JSON.parse(JSON.stringify(existente));

    const inversion = normalizarInversion(datos, existente);

    // ADR 053 I3: si la inversión tiene cuenta de origen, el monto editado
    // recalcula cuánto debería estar descontado hoy, no solo la cifra
    // guardada. `delta` > 0 devuelve dinero a la cuenta (monto bajó); < 0
    // descuenta de más (monto subió).
    let delta = 0;
    if (inversion.cuentaId) {
      delta = existente.monto - inversion.monto;
      if (delta < 0) {
        const cuenta = (S.cuentas ?? []).find(c => c.id === inversion.cuentaId);
        const saldo  = cuenta?.saldo ?? 0;
        // SAL.1 (ADR 163): subir la inversión no deja la cuenta bajo $0.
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

    editar('inversiones', idEdit, inversion);

    if (delta !== 0) {
      _ajustarSaldoCuenta(inversion.cuentaId, delta);
      updSaldo();
    }

    const overlay = _getOverlay();
    if (overlay) cerrarModal(overlay);

    if (viva) {
      const cuenta = delta !== 0 ? (S.cuentas ?? []).find(c => c.id === inversion.cuentaId) ?? null : null;
      mostrarToast({
        ...avisoInversion(inversion, { cuenta, editada: true }),
        tono: 'ok',
        accion: {
          texto: 'Deshacer',
          alTocar: () => {
            // Lo que la edición agregó (dónde la tienes) también se va.
            const ahora = (S.inversiones ?? []).find(x => x.id === idEdit) ?? {};
            editar('inversiones', idEdit, { ...Object.fromEntries(Object.keys(ahora).map(k => [k, undefined])), ...antes });
            if (delta !== 0) {
              _ajustarSaldoCuenta(inversion.cuentaId, -delta);
              updSaldo();
            }
          },
        },
      });
      return;
    }
    announce(`Inversión "${inversion.nombre}" actualizada.`);
    return;
  }

  const inversion = normalizarInversion(datos);

  // INV.1: con cuenta de origen, registrar la inversión saca el dinero de esa
  // cuenta. No destruye riqueza (el monto entra al patrimonio como inversión,
  // ver `calcularActivos()`): convierte dinero disponible en dinero invertido.
  // Sin cuenta de origen, la inversión vale como registro y no toca saldos.
  if (inversion.cuentaId) {
    const cuenta = (S.cuentas ?? []).find(c => c.id === inversion.cuentaId);
    const saldo  = cuenta?.saldo ?? 0;

    // SAL.1 (ADR 163): el saldo no alcanza y no se registra. Antes se
    // confirmaba el sobregiro porque la cifra de la app podía estar
    // atrasada; ahora el aviso dice cómo corregirla en Mis cuentas.
    if (saldo < inversion.monto) {
      await confirmar({
        titulo:         'Saldo insuficiente',
        mensaje:        mensajeSinSaldo(cuenta, inversion.monto),
        confirmarTexto: 'Entendido',
        soloAceptar:    true,
      });
      return;
    }
  }

  const nuevaId = guardar('inversiones', inversion)?.id ?? null;

  if (inversion.cuentaId) {
    _ajustarSaldoCuenta(inversion.cuentaId, -inversion.monto);
    updSaldo();
  }

  const overlay = _getOverlay();
  if (overlay) cerrarModal(overlay);

  if (viva && nuevaId) {
    const cuenta = inversion.cuentaId ? (S.cuentas ?? []).find(c => c.id === inversion.cuentaId) ?? null : null;
    mostrarToast({
      ...avisoInversion(inversion, { cuenta }),
      tono: 'ok',
      accion: {
        texto: 'Deshacer',
        alTocar: () => {
          eliminar('inversiones', nuevaId);
          if (inversion.cuentaId) {
            _ajustarSaldoCuenta(inversion.cuentaId, inversion.monto);
            updSaldo();
          }
        },
      },
    });
    return;
  }

  announce(inversion.cuentaId
    ? `Inversión "${inversion.nombre}" registrada. Se descontaron ${f(inversion.monto)} de tu cuenta.`
    : `Inversión "${inversion.nombre}" registrada por ${f(inversion.monto)}.`
  );
}

/** @param {HTMLElement} el */
async function _eliminarInversion(el) {
  const id = el.dataset.id;
  if (!id) return;

  const inversiones = Array.isArray(S.inversiones) ? S.inversiones : [];
  const inv = inversiones.find(x => x.id === id);
  if (!inv) return;

  // INV.1 (ADR 053 I3): lo que descontó al crearse tiene que volver al
  // eliminarse. Vuelve el `monto` actual y no el original, porque lo que sumó
  // Distribuir también salió de una cuenta: cada parte vuelve a la suya, igual
  // que sus filas de Movimientos (BUG-046).
  const partes = loQueVuelve(inv);
  const vuelve = partes
    .map(p => ({ ...p, cuenta: (S.cuentas ?? []).find(c => c.id === p.cuentaId) }))
    .filter(p => p.cuenta);

  // La cuenta de origen ya no existe: no se devuelve el dinero a ninguna otra.
  // Elegir una cuenta cualquiera inventaría un movimiento que nunca ocurrió, y
  // es peor que dejar el hueco a la vista.
  const nota = (vuelve.length ? ` Se devolverán ${vuelve.map(p => `${f(p.monto)} a ${p.cuenta.nombre}`).join(' y ')}.` : '')
    + (vuelve.length < partes.length
      ? ` La cuenta de la que salió ${vuelve.length ? 'el resto ' : ''}ya no existe, así que ${vuelve.length ? 'eso' : 'el dinero'} no se devuelve a ninguna.`
      : '');

  const ok = await confirmar({
    titulo:         'Eliminar inversión',
    mensaje:        `¿Quieres eliminar "${inv.nombre}" (${f(inv.monto)})?${nota} Esta acción no se puede deshacer.`,
    confirmarTexto: 'Eliminar',
    peligroso:      true,
  });
  if (!ok) return;

  eliminar('inversiones', id);

  for (const p of vuelve) _ajustarSaldoCuenta(p.cuentaId, p.monto);
  if (vuelve.length) updSaldo();

  announce(vuelve.length
    ? `Inversión eliminada. Se devolvieron ${f(vuelve.reduce((t, p) => t + p.monto, 0))} a ${vuelve.length === 1 ? 'tu cuenta' : 'tus cuentas'}.`
    : 'Inversión eliminada.'
  );
}

// ── INIT ─────────────────────────────────────────────────────────

function _renderInversionBound() {
  renderInversion();
}

export function initInversiones() {
  registrarAccion('inversion-nueva',     _nuevaInversion);
  registrarAccion('inversion-editar',    _editarInversion);
  registrarAccion('inversion-eliminar',  _eliminarInversion);

  // ADR 133 D6: en el teléfono cada inversión es una fila que abre su hoja
  // (`#modal-detalle-fila`), armada con los datos de la inversión.
  registrarAccion('inversion-detalle', (el) => {
    const inv = (S.inversiones ?? []).find(i => i.id === el.dataset.id);
    const hoja = document.getElementById('modal-detalle-fila');
    const cuerpo = document.getElementById('detalle-fila-body');
    if (!inv || !hoja || !cuerpo) return;
    cuerpo.innerHTML = htmlDetalleInversion(inv);
    abrirModal(hoja);
  });
  window.matchMedia?.('(max-width: 1023.98px)').addEventListener?.('change', () => {
    renderSmart(renderInversion, 'inversion');
  });

  // Re-render ante cambios en la colección de inversiones.
  EventBus.on('state:change', ({ section }) => {
    if (section === 'inversiones') {
      renderBannerProposito('inversion', S.inversiones.length > 0);
      renderSmart(_renderInversionBound, 'inversion');
    }
  });

  // "Distribuir mi ingreso" (ADR 012, MC.4e): aplica los aportes a inversiones del
  // plan. Solo incrementa el capital (`monto`) del holding; el descuento de la
  // cuenta de origen lo centraliza tesorería (no aquí), igual que metas/apartados.
  EventBus.on('distribucion:aplicar', ({ items, cuentaOrigenId = null }) => {
    const aportes = (items ?? []).filter(i => i.tipo === 'inversion' && i.monto > 0);
    for (const it of aportes) {
      const inv = (S.inversiones ?? []).find(x => x.id === it.id);
      if (!inv) continue;
      editar('inversiones', it.id, {
        monto: (Number(inv.monto) || 0) + it.monto,
        // BUG-046: la fila de Movimientos, con la cuenta de la que Distribuir descontó.
        ...(cuentaOrigenId ? { aportes: [...(inv.aportes ?? []), ...filasDeAporte([{ cuentaId: cuentaOrigenId, monto: it.monto }], it.monto, hoy(), { origen: 'distribucion' })] } : {}),
      });
    }
  });

  // Para que renderAll() también dibuje esta sección.
  registrarRender(_renderInversionBound);

  // Re-render al navegar a #inversion (mismo patrón que ahorro/metas).
  window.addEventListener('hashchange', () => {
    renderBannerProposito('inversion', S.inversiones.length > 0);
    renderSmart(_renderInversionBound, 'inversion');
  });

  renderBannerProposito('inversion', S.inversiones.length > 0);
  renderSmart(_renderInversionBound, 'inversion');
}
