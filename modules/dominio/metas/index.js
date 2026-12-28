/**
 * metas/index.js - API pública del dominio de metas de ahorro.
 *
 * Responsabilidades:
 * - Registrar acciones data-action propias del dominio.
 * - Inyectar el formulario en el modal cada vez que se abre (crear o editar).
 * - Suscribirse a EventBus para re-renderizar cuando el estado cambia.
 * - Coordinar logic.js + view.js sin hacer cálculos ni generar HTML aquí.
 */

import { ponerSabido } from '../../ui/formulario-sabido.js';
import { S, EventBus } from '../../core/state.js';
import { guardar, editar, eliminar, filasDeAporte } from '../../infra/crud.js';
import { registrarAccion } from '../../ui/actions.js';
import { abrirModal, cerrarModal } from '../../ui/modales.js';
import { renderSmart, registrarRender, updSaldo, SALDO_MASCARA_CUENTA } from '../../infra/render.js';
import { announce } from '../../infra/a11y.js';
import { mostrarErroresForm } from '../../infra/form-errors.js';
import { confirmar } from '../../ui/confirm.js';
import { mostrarToast } from '../../ui/toast.js';
import { f, hoy, esc as _esc } from '../../infra/utils.js';
import { resolverPagoConPreferida, mensajeSinSaldo } from '../../infra/cuenta-helper.js';
import { wireIconoPicker, resetIconoPicker } from '../../infra/icon-picker.js';
import { validarGuardadoEn, cuentaDeGuardado } from '../../infra/guardado-en.js';
import { validarMeta, normalizarMeta, validarAbono, calcularProgreso, avisoDeAporte, generarPlanAportes, gastoDeMetaUsada } from './logic.js';
import { renderListaMetas, renderFormMeta, renderFormAbonoMeta, metasEnTelefono } from './view.js';
import { renderBannerProposito } from '../../ui/proposito.js';
import { htmlDetalleMeta, htmlFechaMeta, planFechaMeta, htmlPlanFechaMeta, vivaNuevaMeta, fechaLargaMeta, fechaDiaMes, vivaAporteMeta } from './detalle.js';
import { htmlFilaPapel } from '../../ui/papel.js';
import { saleViva } from '../../ui/tarjeta-viva.js';
import { htmlTinoSol } from '../../infra/ilustraciones.js';
import { montarCalendario } from '../../ui/calendario-finko.js';
import { abrirEnPaso } from '../../ui/preguntas.js';
import { desdeMiles } from '../../infra/miles.js';
import { montosOcultos } from '../../infra/privacidad.js';

// ── HANDLERS DE ACCIÓN ───────────────────────────────────────────

/**
 * Alterna el selector de ícono (CAT.2b, ex MT.3 con campo de emoji libre) y
 * el grupo de subcategoría (MT.6b) cuando cambia el chip de categoría.
 *
 * Ícono: solo tiene sentido con la categoría "Otra" (las demás ya traen su
 * ícono, ver `normalizarMeta`). Al ocultarlo resetea el picker
 * (`resetIconoPicker`) para que un ícono elegido con "Otra" no sobreviva un
 * cambio posterior a otra categoría (`FormData` sigue enviando los campos
 * ocultos, y `normalizarMeta` prioriza el ícono explícito sobre el de la
 * categoría).
 *
 * Subcategoría: cada categoría con hijos tiene su propio `<fieldset>`
 * (`view.js`, `_gruposSubcategoria`). Al cambiar de chip, solo el que
 * coincide con la categoría elegida queda visible y habilitado; los demás
 * quedan `hidden` + `disabled`, que es lo que evita que `FormData` mande un
 * `subcategoriaId` de un padre distinto al enviado.
 *
 * @param {HTMLFormElement} form
 */
function _syncCategoriaMeta(form) {
  const chipsCategoria = form.querySelector('#meta-categoria-chips');
  const grupoIcono     = form.querySelector('#form-group-meta-icono');
  const pickerIcono    = form.querySelector('[data-icono-picker="meta-icono"]');
  if (!chipsCategoria || !grupoIcono || !pickerIcono) return;

  const categoria = chipsCategoria.querySelector('input[name="categoria"]:checked')?.value ?? '';

  const esOtra = categoria === 'Otra';
  grupoIcono.hidden = !esOtra;
  if (!esOtra) resetIconoPicker(pickerIcono);

  for (const grupo of form.querySelectorAll('[data-subcategoria-grupo]')) {
    const visible = grupo.dataset.subcategoriaGrupo === categoria;
    grupo.hidden   = !visible;
    grupo.disabled = !visible;
  }
}

function _nuevaMeta(el) {
  const overlay = document.getElementById('modal-meta');
  if (!overlay) return;

  const titulo = overlay.querySelector('.modal__title');
  // AHO.1d (ADR 212 D7): en el teléfono la hoja se llama como el lienzo.
  if (titulo) titulo.textContent = metasEnTelefono() ? 'Nueva meta' : 'Nueva meta de ahorro';

  _inyectarFormMeta();
  const { nombre, monto, fecha } = el?.dataset ?? {};
  ponerSabido(overlay.querySelector('#form-meta'), { nombre, montoObjetivo: monto, fechaLimite: fecha });
  abrirModal(overlay);
}

/**
 * Abre el modal de meta en modo edición (EDIT.1) con los datos actuales
 * prellenados. **No toca `montoActual` ni el histórico de aportes**: solo
 * nombre, objetivo, fecha y categoría son editables aquí; lo ya aportado se
 * conserva tal cual (ver `normalizarMeta`, `logic.js`).
 * @param {HTMLElement} el - botón con data-id de la meta.
 */
function _editarMeta(el) {
  const id = el.dataset.id;
  if (!id) return;

  const meta = S.metas.find(m => m.id === id);
  if (!meta) return;

  const overlay = document.getElementById('modal-meta');
  if (!overlay) return;

  const titulo = overlay.querySelector('.modal__title');
  if (titulo) titulo.textContent = 'Editar meta';

  _inyectarFormMeta(meta);
  abrirModal(overlay);
  // AHO.1d (ADR 212 D7): desde la libreta, el renglón tocado abre su pregunta.
  abrirEnPaso(document.getElementById('form-meta'), el.dataset.paso);
}

function _guardarMeta() {
  const form = document.getElementById('form-meta');
  if (!form) return;

  const datos = Object.fromEntries(new FormData(form));
  // AH.9 (ADR 174 D2): "¿Dónde lo guardas?" se valida con las cuentas de hoy.
  const validar = (d) => [...validarMeta(d), ...validarGuardadoEn(d, S.cuentas)];
  const errores = validar(datos);

  if (errores.length > 0) {
    mostrarErroresForm(form, errores, undefined, () => validar(Object.fromEntries(new FormData(form))));
    return;
  }

  const idEdit    = form.dataset.id || null;
  const existente = idEdit ? S.metas.find(m => m.id === idEdit) : null;
  const normalizado  = normalizarMeta(datos, existente);
  // MT.6c (ADR 048 D3): fecha límite, objetivo o histórico cambiaron, el plan
  // se regenera completo, nunca se parcha.
  const planAportes  = generarPlanAportes(normalizado, S.ingresos);

  // AHO.4b (ADR 216 D9): con la tarjeta viva, el aviso trae "Deshacer".
  const viva = form.matches('[data-papel-viva]');
  const antes = existente ? JSON.parse(JSON.stringify(existente)) : null;
  let nuevaId = null;
  if (idEdit) {
    editar('metas', idEdit, { ...normalizado, planAportes });
  } else {
    nuevaId = guardar('metas', { ...normalizado, planAportes })?.id ?? null;
  }

  const overlay = document.getElementById('modal-meta');
  if (overlay) cerrarModal(overlay);

  renderListaMetas();
  if (!viva) {
    announce(idEdit ? 'Meta actualizada.' : 'Meta creada correctamente.');
    return;
  }
  const primero = planAportes[0];
  mostrarToast({
    titulo: `Guardaste «${normalizado.nombre}»`,
    detalle: primero ? `Tu primer aporte: ${f(primero.monto)} el ${fechaDiaMes(primero.fecha)}` : 'Aporta cuando quieras desde Metas',
    tono: 'ok',
    accion: {
      texto: 'Deshacer',
      alTocar: () => {
        if (antes) {
          // Lo que la edición agregó (una nota, dónde la guardas) también se va.
          const ahora = S.metas.find(m => m.id === antes.id) ?? {};
          editar('metas', antes.id, { ...Object.fromEntries(Object.keys(ahora).map(k => [k, undefined])), ...antes });
        } else if (nuevaId) eliminar('metas', nuevaId);
        renderListaMetas();
      },
    },
  });
}

/** @param {HTMLElement} el */
async function _eliminarMeta(el) {
  const id = el.dataset.id;
  if (!id) return;

  const meta = S.metas.find(m => m.id === id);
  if (!meta) return;

  const ok = await confirmar({
    titulo:         'Eliminar meta',
    mensaje:        `¿Quieres eliminar la meta "${meta.nombre}"? Esta acción no se puede deshacer.`,
    confirmarTexto: 'Eliminar',
    peligroso:      true,
  });
  if (!ok) return;

  eliminar('metas', id);
  renderListaMetas();
  announce(`Meta "${meta.nombre}" eliminada.`);
}

/**
 * "Ya la usé" de una meta cumplida (ADR 295 D1): sale de lo que tienes y lo
 * reunido queda como gasto en Otros, igual que en una reserva (ADR 145 D4).
 * El aviso trae "Deshacer".
 * @param {HTMLElement} el
 */
async function _usarMeta(el) {
  const meta = S.metas.find(m => m.id === el.dataset.id);
  if (!meta || meta.usadaEl) return;

  const reunido = montosOcultos('metas') ? SALDO_MASCARA_CUENTA : f(Number(meta.montoActual) || 0);
  const ok = await confirmar({
    titulo:         'Ya usé este dinero',
    mensaje:        `Los ${reunido} de "${meta.nombre}" quedan como un gasto en "Otros", sin tocar tus cuentas: ese dinero salió cuando lo apartaste. Puedes cambiarle la categoría en Gastos.`,
    confirmarTexto: 'Sí, ya lo usé',
  });
  if (!ok) return;

  const gasto = gastoDeMetaUsada(meta, hoy());
  const gastoId = gasto ? guardar('gastos', gasto).id : null;
  editar('metas', meta.id, { usadaEl: hoy() });
  renderListaMetas();
  mostrarToast({
    titulo:  `Usaste ${reunido} de ${meta.nombre}`,
    detalle: 'Quedó como gasto en Otros',
    tono:    'ok',
    accion:  {
      texto: 'Deshacer',
      alTocar: () => {
        if (gastoId) eliminar('gastos', gastoId);
        if (S.metas.some(m => m.id === meta.id)) editar('metas', meta.id, { usadaEl: undefined });
        renderListaMetas();
        announce('La meta vuelve a como estaba.');
      },
    },
  });
}

/** @param {HTMLElement} el */
function _abrirAbonoMeta(el) {
  const id = el.dataset.id;
  if (!id) return;

  const meta = S.metas.find(m => m.id === id);
  if (!meta) return;

  const overlay = document.getElementById('modal-abono-meta');
  if (!overlay) return;

  // AHO.1e (ADR 212 D8): en el teléfono la hoja dice la operación y el
  // papel, la meta; el escritorio la nombra en el título.
  const papel = metasEnTelefono();
  const titulo = overlay.querySelector('.modal__title');
  if (titulo) titulo.textContent = papel ? 'Aportar a una meta' : `Aportar a ${meta.nombre}`;

  const body = overlay.querySelector('.modal__body');
  if (body) {
    body.innerHTML = renderFormAbonoMeta(meta, { papel });
    const form = body.querySelector('#form-abono-meta');
    form?.addEventListener('submit', (e) => {
      e.preventDefault();
      _guardarAbonoMeta();
    });
    if (form && papel) {
      const pintar = () => _pintarVivaAporteMeta(form, meta);
      form.addEventListener('input', pintar);
      form.addEventListener('change', pintar);
      // AHO.4a (ADR 216 D5): si la cuenta no alcanza, el botón lleva a elegir otra.
      form.addEventListener('preguntas:seguir', (e) => {
        if (e.detail?.id !== 'monto' || _alcanzaAporte(form)) return;
        e.preventDefault();
        form.querySelector('#aporte-meta-sale [data-preguntas-ir]')?.click();
      });
      pintar();
    } else {
      body.querySelector('#abono-meta-monto')?.focus();
    }
  }

  abrirModal(overlay);
}

/**
 * ¿La cuenta elegida alcanza para el aporte escrito? Sin cuenta o sin
 * cifra, sí: lo que falta lo dice el motor.
 * @param {HTMLFormElement} form
 * @returns {boolean}
 */
function _alcanzaAporte(form) {
  const monto = desdeMiles(form.querySelector('[name="monto"]')?.value ?? '') ?? 0;
  const cuentaId = form.querySelector('[name="cuentaId"]:checked')?.value ?? '';
  const cuenta = (S.cuentas ?? []).find(c => c.id === cuentaId);
  return !cuenta || !(monto > 0) || (Number(cuenta.saldo) || 0) >= monto;
}

/**
 * AHO.4a (ADR 216 D3 a D5): pinta la tarjeta viva del aporte (la figura, la
 * cifra, la consecuencia y el paso a logro), "Sale de" en la bandeja con lo
 * que le queda, y el botón: "Aportar $100.000", apagado sin cifra, o
 * "Elegir otra cuenta" si la cuenta no alcanza. Sin tarjeta no hace nada.
 * @param {HTMLFormElement} form
 * @param {import('../../core/state.js').Meta} meta
 */
function _pintarVivaAporteMeta(form, meta) {
  if (!form.querySelector('[data-papel-hoja]')) return;
  const poner = (sel, html, nombre) => {
    const el = form.querySelector(sel);
    if (!el) return;
    if (el.innerHTML !== html) el.innerHTML = html;
    if (nombre) el.setAttribute('aria-label', nombre);
  };
  const monto = desdeMiles(form.querySelector('[name="monto"]')?.value ?? '') ?? 0;
  const viva = vivaAporteMeta(meta, monto);
  poner('#aporte-meta-fig', viva.figura);
  poner('#aporte-meta-papel-monto', viva.cifra, monto > 0 ? `Aportas ${f(monto)}. Cambiar` : 'Aportas: sin responder');
  poner('#aporte-meta-consec', viva.consec);
  // ADR 369: en un viaje, el avión va a donde llega con este aporte.
  form.querySelectorAll('.ruta-viaje').forEach(r => r.style.setProperty('--p', String(viva.llega)));
  form.toggleAttribute('data-viva-logro', viva.logra);
  const cuentaId = form.querySelector('[name="cuentaId"]:checked')?.value ?? '';
  const cuenta = (S.cuentas ?? []).find(c => c.id === cuentaId);
  if (cuenta) {
    const guardada = cuentaDeGuardado(meta.guardadoEn, S.cuentas)?.id === cuenta.id;
    const sale = saleViva({ cuenta, monto, nota: guardada ? 'es donde la guardas' : '', oculto: montosOcultos('metas'), mascara: SALDO_MASCARA_CUENTA });
    poner('#aporte-meta-sale', sale.html);
    poner('#aporte-meta-papel-cuenta', htmlFilaPapel({ icono: 'i-cuentas', rotulo: 'Sale de', valor: cuenta.nombre, sub: sale.sub, alerta: !sale.alcanza, chev: true }),
      `Sale de ${cuenta.nombre}. ${sale.sub}. Cambiar`);
    form.querySelector('#aporte-meta-papel-cuenta')?.classList.toggle('papel__fila--alerta', !sale.alcanza);
  }
  const alcanza = _alcanzaAporte(form);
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
 * AHO.4a (ADR 216 D9): la meta lograda se celebra en la misma hoja, con
 * Tino junto a su frasco lleno: "Lograste tu meta", lo reunido, "Listo" y
 * "Ver la meta". `data-celebra-meta` le dice a `ui/celebraciones.js` que
 * este logro ya se está celebrando.
 * @param {HTMLElement} overlay
 * @param {import('../../core/state.js').Meta} meta
 * @param {number} reunido
 */
function _celebrarMeta(overlay, meta, reunido) {
  const body = overlay.querySelector('.modal__body');
  if (!body) { cerrarModal(overlay); return; }
  // Lo escrito ya se guardó: cerrar no pregunta si se descarta.
  delete overlay.dataset.cambios;
  const titulo = overlay.querySelector('.modal__title');
  if (titulo) titulo.textContent = meta.nombre;
  const monto = montosOcultos('metas') ? SALDO_MASCARA_CUENTA : f(reunido);
  body.innerHTML = `
    <div class="tviva-celebra" data-celebra-meta>
      ${htmlTinoSol('meta-cumplida', { tamano: 150 })}
      <h3 class="tviva-celebra__t" tabindex="-1">Lograste tu meta</h3>
      <p class="tviva-celebra__s">Reuniste <b>${_esc(monto)}</b> para ${_esc(meta.nombre)}.</p>
      <div class="tviva-celebra__pie">
        <button type="button" class="btn btn-primary" data-action="modal-close">Listo</button>
        <button type="button" class="btn btn-ghost" data-celebra-ver>Ver la meta</button>
      </div>
    </div>`;
  body.querySelector('[data-celebra-ver]')?.addEventListener('click', () => {
    cerrarModal(overlay);
    document.querySelector(`[data-action="meta-detalle"][data-id="${CSS.escape(meta.id)}"]`)?.click();
  });
  body.querySelector('.tviva-celebra__t')?.focus({ preventScroll: true });
  announce(`Lograste tu meta. Reuniste ${monto} para ${meta.nombre}.`);
}

/**
 * AHO.4a (ADR 216 D9): "Deshacer" del aviso: la meta vuelve a como estaba
 * (lo reunido, el plan y sus filas de aporte) y cada cuenta recupera lo que
 * puso.
 * @param {string} id
 * @param {object} antes
 * @param {{ cuentaId: string, monto: number }[]} splits
 */
function _deshacerAporte(id, antes, splits) {
  if (!S.metas.some(m => m.id === id)) return;
  editar('metas', id, antes);
  for (const s of splits) _ajustarSaldoCuenta(s.cuentaId, s.monto);
  renderListaMetas();
  updSaldo();
  announce('Aporte deshecho.');
}

/**
 * Guarda el aporte a una meta. MT.5: mismo patrón que `_guardarAporte` de
 * Apartados (AP.1): resuelve la cuenta con `resolverPagoConPreferida`
 * (usa la elegida en el selector de tarjetas y, si no alcanza y hay más
 * cuentas, reparte sin dejar ninguna en negativo). Con 0 cuentas activas
 * el aporte vale como seguimiento y no descuenta nada.
 *
 * DIS.14: solo cambió el copy visible ("aporte" en vez de "abono", la palabra
 * que ya usan Apartados y Fondo). Los ids del DOM y las `data-action` siguen
 * llamándose `abono`/`abonar-meta`.
 */
async function _guardarAbonoMeta() {
  const form = document.getElementById('form-abono-meta');
  if (!form) return;

  const datos = Object.fromEntries(new FormData(form));
  const errores = validarAbono(datos.monto);
  if (errores.length > 0) {
    mostrarErroresForm(form, errores, undefined, () => validarAbono(Object.fromEntries(new FormData(form)).monto));
    return;
  }

  const meta = S.metas.find(m => m.id === datos.metaId);
  if (!meta) return;

  const abono = Number(datos.monto);
  const cuentasActivas = (S.cuentas ?? []).filter(c => c.activa !== false);

  let splits = [];
  if (cuentasActivas.length > 0) {
    splits = await resolverPagoConPreferida(
      S.cuentas,
      abono,
      datos.cuentaId,
      `registrar el aporte a "${meta.nombre}"`,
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
    montoActual: meta.montoActual ?? 0,
    completada: Boolean(meta.completada),
    planAportes: meta.planAportes,
    aportes: Array.isArray(meta.aportes) ? [...meta.aportes] : [],
  };
  const nuevoMonto = (meta.montoActual ?? 0) + abono;
  const { completada } = calcularProgreso({ ...meta, montoActual: nuevoMonto });
  // MT.6c: el aporte cambia el faltante, el plan se regenera completo.
  const planAportes = generarPlanAportes({ ...meta, montoActual: nuevoMonto, completada }, S.ingresos);

  // HF.1c (ADR 145 D1): el aporte deja su fila, una por cuenta del reparto.
  const aportes = [...(Array.isArray(meta.aportes) ? meta.aportes : []), ...filasDeAporte(splits, abono, hoy())];
  editar('metas', datos.metaId, { montoActual: nuevoMonto, completada, planAportes, aportes });

  for (const s of splits) {
    _ajustarSaldoCuenta(s.cuentaId, -s.monto);
  }

  // AHO.4a (ADR 216 D9): la meta lograda se celebra en la hoja; lo demás,
  // con el aviso y "Deshacer".
  const overlay = document.getElementById('modal-abono-meta');
  const celebra = completada && !antes.completada && Boolean(overlay?.querySelector('[data-papel-viva]'));
  if (overlay) {
    if (celebra) _celebrarMeta(overlay, meta, nuevoMonto);
    else cerrarModal(overlay);
  }

  renderListaMetas();
  updSaldo();
  if (celebra) return;

  // ADR 062: mismo patron de gastos (GAS.2a/2b), el toast sustituye a announce().
  const aviso = avisoDeAporte({
    nombre: meta.nombre,
    abono,
    montoActual: nuevoMonto,
    montoObjetivo: meta.montoObjetivo,
    ocultarSaldo: montosOcultos('metas'),
    mascara: SALDO_MASCARA_CUENTA,
  });
  mostrarToast({
    ...aviso,
    tono: 'ok',
    accion: { texto: 'Deshacer', alTocar: () => _deshacerAporte(meta.id, antes, splits) },
  });
}

/**
 * Ajusta el saldo de la cuenta indicada en `delta` (positivo o negativo).
 * No-op si `cuentaId` es null/undefined o la cuenta no existe.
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

// ── INICIALIZACIÓN ───────────────────────────────────────────────

/**
 * (Re)Inyecta el HTML del formulario de meta en el modal y cablea sus
 * listeners locales. Único punto de entrada para crear (`meta` null) y
 * editar (EDIT.1, `meta` presente): se llama en cada apertura, así que el
 * DOM nace limpio cada vez y no hace falta resetear campos ni el picker de
 * ícono a mano entre una apertura y otra (antes el form era un singleton
 * reusado; con el picker de ícono ya no alcanza con limpiar valores, hay
 * que reflejar también la meta que se está editando).
 * @param {import('../../core/state.js').Meta|null} [meta] modo edición si se pasa.
 */
function _inyectarFormMeta(meta = null) {
  const body = document.getElementById('modal-meta-body');
  if (!body) return;

  const papel = metasEnTelefono();
  body.innerHTML = renderFormMeta(meta, { papel });

  const form = body.querySelector('#form-meta');
  if (!form) return;

  if (meta) form.dataset.id = meta.id;

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    _guardarMeta();
  });
  form.querySelector('#meta-categoria-chips')?.addEventListener('change', () => _syncCategoriaMeta(form));
  const picker = form.querySelector('[data-icono-picker="meta-icono"]');
  if (!papel) {
    wireIconoPicker(picker);
    return;
  }
  // AHO.4b (ADR 216): la tarjeta viva se arma con lo que se responde;
  // elegir el ícono, un día o "Sin fecha" sigue a lo que falta. Cada
  // pregunta dice qué se ve de la tarjeta (`data-viva-fase`).
  const pintar = () => _pintarVivaMeta(form, meta);
  form.addEventListener('preguntas:ir', (e) => _faseVivaMeta(form, e.detail?.id));
  wireIconoPicker(picker, {
    onSeleccionar: () => {
      pintar();
      picker?.dispatchEvent(new CustomEvent('preguntas:elegido', { bubbles: true }));
    },
  });
  const fecha = form.querySelector('#meta-fecha');
  const sinFecha = form.querySelector('[data-meta-sin-fecha]');
  const dicho = form.querySelector('#meta-fecha-resumen');
  const calendario = form.querySelector('#meta-calendario');
  const elegir = (iso, origen) => {
    if (!fecha) return;
    fecha.value = iso;
    sinFecha?.setAttribute('aria-pressed', String(!iso));
    if (dicho) dicho.textContent = iso ? fechaLargaMeta(iso) : 'Sin fecha';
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

/** AHO.4b: qué se ve de la tarjeta en cada pregunta; lo demás es la tarjeta completa. */
const _FASE_META = { nombre: 'escribe', categoria: 'que', icono: 'que', objetivo: 'cifra', fecha: 'cuando' };

/**
 * AHO.4b (ADR 216 D3): con cada pregunta, la tarjeta dice lo de ahora:
 * "Tu meta" con el nombre grande, o "Necesitas" con la cifra mientras se
 * escribe cuánto y se elige cuándo. Corre antes de que el motor pinte (así
 * la tira dice lo mismo).
 * @param {HTMLFormElement} form
 * @param {string} [id]
 */
function _faseVivaMeta(form, id) {
  const fase = _FASE_META[id] ?? 'lista';
  form.dataset.vivaFase = fase;
  const k = form.querySelector('#meta-viva-k');
  if (k) k.textContent = fase === 'cifra' || fase === 'cuando' ? 'Necesitas' : 'Tu meta';
}

/**
 * AHO.4b (ADR 216): pinta la tarjeta viva de la meta con lo respondido: la
 * figura, el nombre, qué es, la cifra, el camino y los datos de la tarjeta
 * completa. Sin tarjeta (escritorio) no hace nada.
 * @param {HTMLFormElement} form
 * @param {import('../../core/state.js').Meta|null} meta
 */
function _pintarVivaMeta(form, meta) {
  if (!form.querySelector('[data-papel-hoja]')) return;
  const valor = (sel) => form.querySelector(sel)?.value ?? '';
  const radio = form.querySelector('input[name="categoria"]:checked');
  const nombre = valor('#meta-nombre').trim();
  const objetivo = desdeMiles(valor('#meta-objetivo')) ?? 0;
  const viva = vivaNuevaMeta({
    id: meta?.id,
    nombre,
    categoria: radio?.value ?? '',
    elegida: Boolean(radio),
    icono: radio?.value === 'Otra' ? valor('#meta-icono') : '',
    objetivo,
    fecha: valor('#meta-fecha'),
    sinFecha: form.querySelector('[data-meta-sin-fecha]')?.getAttribute('aria-pressed') === 'true',
    montoActual: meta?.montoActual ?? 0,
  });
  const poner = (sel, html) => {
    const el = form.querySelector(sel);
    if (el && el.innerHTML !== html) el.innerHTML = html;
  };
  poner('#meta-viva-fig', viva.figura);
  poner('#meta-viva-nombre', _esc(nombre));
  poner('#meta-viva-que', _esc(viva.que));
  poner('#meta-viva-objetivo', viva.cifra);
  poner('#meta-viva-cuando', viva.cuando);
  poner('#meta-viva-chips', viva.chips);
  form.querySelector('#meta-viva-nombre')?.setAttribute('aria-label', `${nombre}. Cambiar el nombre`);
  form.querySelector('#meta-viva-objetivo')?.setAttribute('aria-label', objetivo > 0 ? `Necesitas ${f(objetivo)}. Cambiar` : 'Cuánto necesitas');
}

/**
 * AHO.4c (ADR 216 D2): pinta la ficha de una meta en la hoja abierta y, si
 * se pide, devuelve el foco a uno de sus botones.
 * @param {string} id
 * @param {string} [foco] selector dentro de la hoja.
 */
function _pintarFichaMeta(id, foco = '') {
  const meta = (S.metas ?? []).find(m => m.id === id);
  const cuerpo = document.getElementById('detalle-fila-body');
  if (!meta || !cuerpo) return;
  cuerpo.innerHTML = htmlDetalleMeta(meta);
  if (foco) cuerpo.querySelector(foco)?.focus();
}

/**
 * AHO.4c (ADR 216 D2): "Para el" abre solo el calendario en la misma hoja.
 * La tarjeta compara el plan de antes con el de ahora y el botón dice el
 * cambio; "Cancelar" vuelve a la ficha.
 * @param {string} id
 */
function _abrirFechaMeta(id) {
  const meta = (S.metas ?? []).find(m => m.id === id);
  const cuerpo = document.getElementById('detalle-fila-body');
  if (!meta || !cuerpo) return;
  cuerpo.innerHTML = htmlFechaMeta(meta);
  const plan = cuerpo.querySelector('#meta-fecha-plan');
  const boton = cuerpo.querySelector('[data-meta-fecha-cambiar]');
  let elegida = '';
  montarCalendario(cuerpo.querySelector('#meta-fecha-cal'), {
    valor: meta.fechaLimite ?? '',
    alElegir: (iso) => {
      elegida = iso;
      const p = planFechaMeta(meta, iso);
      plan.innerHTML = htmlPlanFechaMeta(p);
      boton.textContent = p.boton;
      boton.disabled = !p.valida;
    },
  });
  cuerpo.querySelector('[data-meta-fecha-cancelar]')?.addEventListener('click', () => _pintarFichaMeta(id, '[data-action="meta-fecha"]'));
  boton?.addEventListener('click', () => _cambiarFechaMeta(id, elegida));
  cuerpo.scrollTop = 0;
  cuerpo.querySelector('#meta-fecha-q')?.focus();
}

/**
 * AHO.4c (ADR 216 D2 y D9): guarda la fecha nueva con su plan, vuelve a la
 * ficha y avisa con "Deshacer", que devuelve la fecha y el plan de antes.
 * @param {string} id
 * @param {string} iso
 */
function _cambiarFechaMeta(id, iso) {
  const meta = (S.metas ?? []).find(m => m.id === id);
  if (!meta || !iso) return;
  const { ahora, valida } = planFechaMeta(meta, iso);
  if (!valida) return;
  const antes = { fechaLimite: meta.fechaLimite, planAportes: meta.planAportes };
  const nombre = meta.nombre;
  editar('metas', id, { fechaLimite: iso, planAportes: generarPlanAportes({ ...meta, fechaLimite: iso }, S.ingresos) });
  _pintarFichaMeta(id, '[data-action="meta-fecha"]');
  mostrarToast({
    titulo: `Cambiaste la fecha de «${nombre}»`,
    detalle: `Ahora: ${ahora}`,
    tono: 'ok',
    accion: {
      texto: 'Deshacer',
      alTocar: () => {
        editar('metas', id, antes);
        if (document.querySelector(`#detalle-fila-body [data-meta-ficha="${CSS.escape(id)}"]`)) _pintarFichaMeta(id);
      },
    },
  });
}

export function initMetas() {
  registrarAccion('nueva-meta',    _nuevaMeta);
  registrarAccion('editar-meta',   _editarMeta);
  registrarAccion('eliminar-meta', _eliminarMeta);
  registrarAccion('abonar-meta',   _abrirAbonoMeta);
  registrarAccion('usar-meta',     _usarMeta);
  registrarAccion('meta-fecha',    (el) => _abrirFechaMeta(el.dataset.id));

  // ADR 133 D5: en el teléfono cada meta es una fila que abre su hoja
  // (`#modal-detalle-fila`), armada con los datos de la meta.
  registrarAccion('meta-detalle', (el) => {
    const meta = (S.metas ?? []).find(m => m.id === el.dataset.id);
    const hoja = document.getElementById('modal-detalle-fila');
    const cuerpo = document.getElementById('detalle-fila-body');
    if (!meta || !hoja || !cuerpo) return;
    cuerpo.innerHTML = htmlDetalleMeta(meta);
    abrirModal(hoja);
  });
  window.matchMedia?.('(max-width: 1023.98px)').addEventListener?.('change', () => {
    renderSmart(renderListaMetas, 'metas');
  });

  EventBus.on('state:change', ({ section }) => {
    if (section === 'metas') {
      renderBannerProposito('metas', S.metas.length > 0);
      renderSmart(renderListaMetas, 'metas');
    }

    // MT.6c: la frecuencia real de cobro cambió (Tesorería). El plan de cada
    // meta activa con fecha límite se regenera completo, no se parcha.
    // ADN 10: Metas no importa Tesorería, escucha el evento genérico de crud.js.
    if (section === 'ingresos') {
      for (const meta of S.metas) {
        if (!meta.fechaLimite || meta.completada === true) continue;
        editar('metas', meta.id, { planAportes: generarPlanAportes(meta, S.ingresos) });
      }
    }
  });

  // "Distribuir mi ingreso" (ADR 012, MC.4a): aplica los abonos a metas del plan.
  // Solo suma a montoActual y recalcula `completada`; el descuento de la cuenta
  // de origen lo hace tesorería de forma centralizada (no aquí).
  EventBus.on('distribucion:aplicar', ({ items, cuentaOrigenId = null }) => {
    const abonos = (items ?? []).filter(i => i.tipo === 'meta' && i.monto > 0);
    for (const it of abonos) {
      const meta = S.metas.find(m => m.id === it.id);
      if (!meta) continue;
      const nuevoMonto = (meta.montoActual ?? 0) + it.monto;
      const { completada } = calcularProgreso({ ...meta, montoActual: nuevoMonto });
      const planAportes = generarPlanAportes({ ...meta, montoActual: nuevoMonto, completada }, S.ingresos);
      // HF.1c: la fila lleva la cuenta de la que Distribuir descontó.
      const aportes = [
        ...(Array.isArray(meta.aportes) ? meta.aportes : []),
        ...filasDeAporte(cuentaOrigenId ? [{ cuentaId: cuentaOrigenId, monto: it.monto }] : [], it.monto, hoy(), { origen: 'distribucion' }),
      ];
      editar('metas', it.id, { montoActual: nuevoMonto, completada, planAportes, aportes });
    }
  });

  // Re-render al navegar a #metas - sin esto la sección aparece vacía
  // cuando el usuario llega navegando desde otra (no hay state:change que la dispare).
  window.addEventListener('hashchange', () => {
    renderBannerProposito('metas', S.metas.length > 0);
    renderSmart(renderListaMetas, 'metas');
  });

  // El ojo repinta con renderAll(): sin esto se cerraba y los montos seguían
  // a la vista (ADR 335).
  registrarRender(() => renderSmart(renderListaMetas, 'metas'));

  renderBannerProposito('metas', S.metas.length > 0);
  renderSmart(renderListaMetas, 'metas');
}
