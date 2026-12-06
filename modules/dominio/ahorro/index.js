/**
 * ahorro/index.js - API pública del dominio Ahorro (J.1).
 *
 * Responsabilidades:
 * - Registrar acciones: ahorro-activar-fondo, ahorro-editar, ahorro-desactivar.
 * - Calcular `gastosFijosMensuales` localmente desde S.compromisos para no
 *   importar de otro dominio (regla ADN #10). Replica el `FACTOR_MENSUAL`
 *   de compromisos en una constante local con el mismo comentario explicativo.
 * - Coordinar logic.js + view.js. Persistir con save().
 * - Suscribirse a EventBus para re-render cuando cambia el ahorro o cuando
 *   cambian compromisos (porque el objetivo del fondo depende de los gastos fijos).
 */

import { leerGuardadoEn, validarGuardadoEn } from '../../infra/guardado-en.js';
import { miles, desdeMiles } from '../../infra/miles.js';
import { S, EventBus }              from '../../core/state.js';
import { save }                     from '../../core/storage.js';
import { registrarAccion }          from '../../ui/actions.js';
import { abrirModal, cerrarModal }  from '../../ui/modales.js';
import { renderSmart, registrarRender, programarRender } from '../../infra/render.js';
import { gastosFijosMensuales }     from '../../infra/bolsas.js';
import { announce }                 from '../../infra/a11y.js';
import { mostrarErroresForm }       from '../../infra/form-errors.js';
import { confirmar }                from '../../ui/confirm.js';
import { mostrarToast }             from '../../ui/toast.js';
import { f, hoy }                   from '../../infra/utils.js';
import { genId }                    from '../../infra/crud.js';
import { frecuenciaPrincipalIngresos } from '../../infra/vencimientos.js';
import {
  validarMetaMeses, validarMontoActual,
  normalizarMetaMeses, normalizarMontoActual,
  validarMontoAporte, validarFechaAporte, normalizarMontoAporte,
  validarCompromisoMensual, normalizarCompromisoMensual,
  calcularTasaAhorro,
  gastoDelMesQueSaleDelIngreso,
  calcularObjetivoFondo, calcularProgresoFondo, calcularMontoTotalFondo,
  calcularAporteSugerido, calcularTotalAportes,
} from './logic.js';
import {
  renderAhorro, renderFormFondo,
  renderFormAporte, renderFormCompromisoMensual,
  renderCajaSugerencia, fondoEnTelefono, papelAporteFondo,
  vivaFondo, faseVivaFondo, textoCoberturaFondo,
} from './view.js';
import { renderBannerProposito } from '../../ui/proposito.js';

// ── FACTOR DE FRECUENCIA ─────────────────────────────────────────

/**
 * Cuántas veces ocurre cada frecuencia en un mes calendario promedio.
 * Replicado localmente desde compromisos/logic.js para no crear dependencia
 * cruzada entre dominios (regla ADN #10).
 */
const FACTOR_MENSUAL = {
  'Diario':     30,
  'Semanal':    4.33,
  'Quincenal':  2,
  'Mensual':    1,
  'Bimestral':  0.5,
  'Trimestral': 1 / 3,
  'Semestral':  1 / 6,
  'Anual':      1 / 12,
  'Única vez':  0,
};

/**
 * Suma los gastos fijos mensuales del usuario a partir de S.compromisos.
 *
 * Solo cuenta compromisos activos de tipo `'fijo'` (las deudas no son
 * "gastos fijos" en el sentido del fondo de emergencia: son obligaciones
 * a saldar, no costos recurrentes a cubrir). Aplica `FACTOR_MENSUAL` para
 * proyectar a unidad mensual frecuencias no-mensuales.
 *
 * @returns {number} COP/mes.
 */
function _gastosFijosMensuales() {
  // ADR 116 D5: el cálculo vive en infra/bolsas.js, que también leen Metas y Aprende.
  return gastosFijosMensuales(S.compromisos);
}

// ── APORTE SUGERIDO (AH.2) ───────────────────────────────────────

/**
 * Cuotas mínimas mensuales de todas las deudas activas. Réplica del cálculo
 * de `construirContextoDistribucion` (tesorería, ADR 013) para no importar
 * de otro dominio (regla ADN #10).
 * @returns {number} COP/mes
 */
function _cuotasDeudaMensuales() {
  return (Array.isArray(S.compromisos) ? S.compromisos : [])
    .filter(c => c && c.activo !== false
      && (c.tipo === 'deuda-entidad' || c.tipo === 'deuda-personal'))
    .reduce((sum, c) => sum + (Number(c.cuotaMensual) || 0), 0);
}

/**
 * COP/mes que piden las metas y apartados con fecha objetivo: el faltante de
 * cada uno repartido entre los meses que quedan. Réplica compacta de
 * `calcularAporteMensualObjetivos` (tesorería, ADR 013), misma fórmula.
 * @returns {number} COP/mes
 */
function _aporteMensualObjetivos() {
  const tsHoy = Date.now();
  const ritmo = (montoObjetivo, montoActual, fecha) => {
    const faltante = Math.max(0, (Number(montoObjetivo) || 0) - (Number(montoActual) || 0));
    if (faltante <= 0 || !fecha) return 0;
    const msRestantes = new Date(fecha).getTime() - tsHoy;
    if (msRestantes <= 0) return 0;
    const mesesRestantes = Math.max(1, Math.round(msRestantes / (1000 * 60 * 60 * 24 * 30.44)));
    return Math.ceil(faltante / mesesRestantes);
  };

  const deMetas = (Array.isArray(S.metas) ? S.metas : [])
    .filter(m => m && !m.completada && m.fechaLimite)
    .reduce((sum, m) => sum + ritmo(m.montoObjetivo, m.montoActual, m.fechaLimite), 0);
  const deApartados = (Array.isArray(S.apartados) ? S.apartados : [])
    .filter(a => a && !a.completado && a.fechaObjetivo)
    .reduce((sum, a) => sum + ritmo(a.montoObjetivo, a.montoActual, a.fechaObjetivo), 0);
  return deMetas + deApartados;
}

/**
 * Arma el aporte sugerido (AH.2) con los datos reales de S. Devuelve null si
 * no se puede calcular un objetivo del fondo (fondo inactivo o sin gastos
 * fijos registrados): sin objetivo no hay faltante que planear.
 *
 * @param {number|null} [ingresoOverride] Ingreso mensual escrito por el
 *   usuario en el form (cuando no hay ingresos registrados). No se persiste.
 * @returns {ReturnType<typeof calcularAporteSugerido>|null}
 */
function _construirSugerenciaAporte(ingresoOverride = null) {
  const fondo = S.ahorro?.fondoEmergencia;
  if (!fondo?.activo) return null;

  const gastosFijos = _gastosFijosMensuales();
  const objetivo    = calcularObjetivoFondo(gastosFijos, fondo.metaMeses ?? 3);
  if (objetivo <= 0) return null;

  const aportes  = Array.isArray(S.ahorro?.aportes) ? S.ahorro.aportes : [];
  const total    = calcularMontoTotalFondo(fondo.montoActual, aportes);
  const faltante = Math.max(0, objetivo - total);

  return calcularAporteSugerido({
    faltanteFondo:          faltante,
    ingresosMensuales:      ingresoOverride ?? _calcularIngresosMensuales(),
    gastosFijosMensuales:   gastosFijos,
    cuotasDeudaMensuales:   _cuotasDeudaMensuales(),
    aporteMensualObjetivos: _aporteMensualObjetivos(),
  });
}

// ── CÁLCULO TASA DE AHORRO (J.1b) ────────────────────────────────

/**
 * Suma los ingresos recurrentes activos proyectados a unidad mensual.
 * Replica FACTOR_MENSUAL localmente (igual que _gastosFijosMensuales):
 * ahorro no puede importar lógica de otro dominio (regla ADN #10).
 *
 * @returns {number} COP/mes
 */
function _calcularIngresosMensuales() {
  const ingresos = Array.isArray(S.ingresos) ? S.ingresos : [];
  let total = 0;
  for (const ing of ingresos) {
    if (!ing || ing.activo === false) continue;
    const factor = FACTOR_MENSUAL[ing.frecuencia] ?? 0;
    total += (Number(ing.monto) || 0) * factor;
  }
  return total;
}

/**
 * Frecuencia real de cobro del usuario (AH.5, ADR 049 D4): el compromiso de
 * aporte se pregunta y se mide en esta frecuencia, no en mensual asumido.
 * `frecuenciaPrincipalIngresos` es infra compartida (no otro dominio, ADN
 * #10): la misma que ya usan Metas y Apartados para su propio ritmo de aporte.
 * @returns {string} una de FRECUENCIAS_APORTE. 'Mensual' sin ingresos activos.
 */
function _frecuenciaCompromiso() {
  return frecuenciaPrincipalIngresos(S.ingresos);
}

/**
 * Lo que salió del ingreso en el mes calendario actual (ADR 139 D2).
 * @returns {number} COP
 */
function _calcularGastosEsteMes() {
  const ahora = new Date();
  const mesStr = `${ahora.getFullYear()}-${String(ahora.getMonth() + 1).padStart(2, '0')}`;
  return gastoDelMesQueSaleDelIngreso(S.gastos, mesStr);
}

/**
 * Tasa de ahorro mensual: (ingresos - gastos) / ingresos.
 * Devuelve null si no hay ingresos activos registrados.
 *
 * @returns {number|null}
 */
function _calcularTasaAhorro() {
  const ingresos = _calcularIngresosMensuales();
  const gastos   = _calcularGastosEsteMes();
  return calcularTasaAhorro(ingresos, gastos);
}

// ── COMPLETADO FLAG (J.1c) ────────────────────────────────────────

/**
 * Recalcula y persiste el flag `completado` en S.ahorro.fondoEmergencia.
 * Llamar ANTES de save() en cualquier mutacion que afecte el progreso del fondo.
 * El flag es leido por el logro `fondo-emergencia` y por el Score de Salud.
 */
function _actualizarCompletado() {
  const fondo = S.ahorro?.fondoEmergencia;
  if (!fondo) return;
  if (!fondo.activo) {
    fondo.completado = false;
    return;
  }
  const aportes    = Array.isArray(S.ahorro?.aportes) ? S.ahorro.aportes : [];
  const montoTotal = calcularMontoTotalFondo(fondo.montoActual, aportes);
  const objetivo   = calcularObjetivoFondo(_gastosFijosMensuales(), fondo.metaMeses);
  const { completado } = calcularProgresoFondo(montoTotal, objetivo);
  fondo.completado = completado;
}

// ── HELPERS DE MODAL ─────────────────────────────────────────────

function _getOverlay() {
  return document.getElementById('modal-ahorro');
}

function _setBody(html) {
  const body = document.getElementById('modal-ahorro-body');
  if (body) body.innerHTML = html;
}

function _wireForm() {
  const form = document.getElementById('form-fondo');
  if (!form) return;
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    _guardarFondo(form);
  });
}

function _abrirFormFondo(editando) {
  const overlay = _getOverlay();
  if (!overlay) return;

  const fondo = S.ahorro?.fondoEmergencia ?? { metaMeses: 3, montoActual: 0 };
  // AHO.4d (ADR 216 D6): en el teléfono, con la tarjeta viva.
  const papel = fondoEnTelefono();
  const titulo = overlay.querySelector('.modal__title');
  if (titulo) {
    titulo.textContent = papel
      ? (editando ? 'Ajustar tu fondo' : 'Activar tu fondo')
      : (editando ? 'Editar fondo de emergencia' : 'Activar fondo de emergencia');
  }

  _setBody(renderFormFondo({
    editando,
    metaMeses:           fondo.metaMeses   ?? 3,
    montoActual:         fondo.montoActual ?? 0,
    gastosFijosMensuales: _gastosFijosMensuales(),
    guardadoEn:          fondo.guardadoEn ?? null,
    papel,
  }));
  _wireForm();
  if (papel) _wireFondoPapel(editando);
  abrirModal(overlay);
}

/**
 * AHO.4d (ADR 216 D6): la tarjeta viva del fondo se arma con lo que se
 * responde. Tocar un mes lo elige y sigue; "Nada todavía", o "Listo" sin
 * cifra, deja lo que tienes en $0 (y la pregunta, respondida). Cada
 * pregunta dice qué se ve de la tarjeta (`data-viva-fase`).
 * @param {boolean} editando
 */
function _wireFondoPapel(editando) {
  const form = document.getElementById('form-fondo');
  if (!form?.querySelector('[data-papel-hoja]')) return;
  const meses = form.querySelector('#fondo-meta-meses');
  const monto = form.querySelector('#fondo-monto-actual');
  const dichoMeses = form.querySelector('#fondo-meses-resumen');
  const dichoMonto = form.querySelector('#fondo-monto-resumen');
  const aportes = calcularTotalAportes(S.ahorro?.aportes);
  let respondido = Boolean(dichoMonto?.textContent.trim());
  form.dataset.vivaFase = editando ? 'lista' : 'meses';

  const pintar = () => {
    const n = desdeMiles(monto?.value ?? '') ?? 0;
    if (dichoMonto) dichoMonto.textContent = n > 0 || respondido ? f(n) : '';
    _pintarVivaFondo(form, { metaMeses: Number(meses?.value) || 3, monto: n, aportes, editando });
  };
  form.addEventListener('preguntas:ir', (e) => {
    form.dataset.vivaFase = faseVivaFondo(e.detail?.id);
    pintar();
  });
  form.querySelector('.fondo-meses__rejilla')?.addEventListener('click', (e) => {
    const b = e.target.closest('[data-fondo-meses]');
    if (!b || !meses) return;
    meses.value = b.dataset.fondoMeses;
    for (const x of form.querySelectorAll('[data-fondo-meses]')) x.setAttribute('aria-pressed', String(x === b));
    if (dichoMeses) dichoMeses.textContent = b.getAttribute('aria-label') ?? '';
    meses.dispatchEvent(new Event('input', { bubbles: true }));
    b.dispatchEvent(new CustomEvent('preguntas:elegido', { bubbles: true }));
  });
  // "Nada todavía" es una respuesta: $0 (la ficha escribe la cifra después).
  form.addEventListener('click', (e) => {
    if (e.target.closest('[data-atajo-monto="0"]')) respondido = true;
  });
  form.addEventListener('preguntas:seguir', (e) => {
    if (e.detail?.id !== 'monto') return;
    respondido = true;
    pintar();
  });
  form.addEventListener('input', pintar);
  pintar();
}

/**
 * AHO.4d: pinta la tarjeta viva del fondo con lo respondido.
 * @param {HTMLFormElement} form
 * @param {{ metaMeses: number, monto: number, aportes: number, editando: boolean }} d
 */
function _pintarVivaFondo(form, { metaMeses, monto, aportes, editando }) {
  const viva = vivaFondo({
    fase: form.dataset.vivaFase || 'meses',
    metaMeses,
    monto,
    aportes,
    fijos: _gastosFijosMensuales(),
    editando,
  });
  const poner = (sel, html) => {
    const el = form.querySelector(sel);
    if (el && el.innerHTML !== html) el.innerHTML = html;
  };
  const k = form.querySelector('#fondo-viva-k');
  if (k && k.textContent !== viva.k) k.textContent = viva.k;
  const sub = form.querySelector('#fondo-viva-meses-sub');
  if (sub && sub.textContent !== viva.mesesSub) sub.textContent = viva.mesesSub;
  poner('#fondo-viva-meses', viva.meses);
  poner('#fondo-viva-cifra', viva.cifra);
  poner('#fondo-viva-cubre', viva.cubre);
  poner('#fondo-viva-bloques', viva.bloques);
  poner('#fondo-viva-lineas', viva.lineas);
  poner('#fondo-viva-chips', viva.chips);
  const quien = editando || aportes > 0 ? 'Al empezar tenías' : 'Tienes';
  form.querySelector('#fondo-viva-cifra')?.setAttribute('aria-label', `${quien} ${f(monto)}. Cambiar`);
}

// ── HANDLERS DE ACCIÓN ───────────────────────────────────────────

function _activarFondo() {
  _abrirFormFondo(/* editando */ false);
}

function _editarFondo() {
  _abrirFormFondo(/* editando */ true);
}

/** @param {HTMLFormElement} form */
function _guardarFondo(form) {
  const datos   = Object.fromEntries(new FormData(form));
  const validar = (d) => [...validarMetaMeses(d.metaMeses), ...validarMontoActual(d.montoActual), ...validarGuardadoEn(d, S.cuentas)];
  const errores = validar(datos);

  if (errores.length > 0) {
    mostrarErroresForm(form, errores, undefined, () => validar(Object.fromEntries(new FormData(form))));
    return;
  }

  const metaMeses   = normalizarMetaMeses(datos.metaMeses);
  const montoActual = normalizarMontoActual(datos.montoActual);

  const yaActivo = S.ahorro?.fondoEmergencia?.activo === true;
  // AH.9 (ADR 174 D2): dónde está, solo referencia.
  S.ahorro.fondoEmergencia = { activo: true, metaMeses, montoActual, guardadoEn: leerGuardadoEn(datos) };
  _actualizarCompletado();
  save();
  EventBus.emit('state:change', { section: 'ahorro' });

  const overlay = _getOverlay();
  if (overlay) cerrarModal(overlay);

  _renderAhorroBound();
  // AHO.4d (ADR 216 D6): en el teléfono, el aviso dice cuánto te cubre.
  if (form.matches('[data-papel-viva]')) {
    const fijos = _gastosFijosMensuales();
    const total = calcularMontoTotalFondo(montoActual, S.ahorro?.aportes);
    mostrarToast({
      titulo: yaActivo ? 'Guardaste los cambios del fondo' : 'Activaste tu fondo de emergencia',
      detalle: fijos > 0 ? textoCoberturaFondo(total / fijos, metaMeses) : `Tu meta: ${metaMeses} ${metaMeses === 1 ? 'mes' : 'meses'} de gastos fijos`,
      tono: 'ok',
    });
    return;
  }
  announce(yaActivo
    ? 'Fondo de emergencia actualizado.'
    : '¡Fondo de emergencia activado!'
  );
}

async function _desactivarFondo() {
  const ok = await confirmar({
    titulo:         'Desactivar fondo de emergencia',
    mensaje:        'Vas a quitar el fondo del seguimiento. Los datos se guardan, pero la sección vuelve a mostrar la pantalla inicial para activarlo. ¿Continuar?',
    confirmarTexto: 'Desactivar',
    peligroso:      true,
  });
  if (!ok) return;

  if (S.ahorro?.fondoEmergencia) {
    S.ahorro.fondoEmergencia.activo = false;
  }
  _actualizarCompletado();
  save();
  EventBus.emit('state:change', { section: 'ahorro' });

  const overlay = _getOverlay();
  if (overlay) cerrarModal(overlay);

  _renderAhorroBound();
  announce('Fondo de emergencia desactivado.');
}

// ── ACCIONES: APORTES (J.1b) ─────────────────────────────────────

function _nuevoAporte() {
  const overlay = _getOverlay();
  if (!overlay) return;

  // AHO.1f (ADR 212 D9): en el teléfono, "Aportar al fondo" en papel.
  const papel = fondoEnTelefono();
  const titulo = overlay.querySelector('.modal__title');
  if (titulo) titulo.textContent = papel ? 'Aportar al fondo' : 'Registrar aporte';

  // AH.5a: mismo cálculo (AH.2) que ya se sugiere para el compromiso mensual,
  // aplicado aquí para prellenar el aporte real en vez de dejarlo en blanco.
  _setBody(renderFormAporte({ fecha: hoy(), sugerencia: _construirSugerenciaAporte(), papel }));

  const form = document.getElementById('form-aporte');
  if (form) {
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      _guardarAporte(form);
    });
    if (papel) {
      const pintar = () => _pintarPapelAporteFondo(form);
      form.addEventListener('input', pintar);
      form.addEventListener('change', pintar);
      pintar();
    }
  }
  abrirModal(overlay);
}

/**
 * AHO.1f (ADR 212 D9): pinta la libreta del aporte al fondo: "Apartas", los
 * días que ganas, el compromiso, la fecha y la cifra en el botón.
 * @param {HTMLFormElement} form
 */
function _pintarPapelAporteFondo(form) {
  if (!form.querySelector('[data-papel-hoja]')) return;
  const poner = (sel, html, nombre) => {
    const el = form.querySelector(sel);
    if (!el) return;
    if (el.innerHTML !== html) el.innerHTML = html;
    if (nombre) el.setAttribute('aria-label', nombre);
  };
  const monto = desdeMiles(form.querySelector('[name="monto"]')?.value ?? '') ?? 0;
  const fecha = form.querySelector('[name="fecha"]')?.value || hoy();
  const papel = papelAporteFondo(monto, fecha);
  poner('#aporte-fondo-papel-monto', papel.cifra, monto > 0 ? `Apartas ${f(monto)}. Cambiar` : 'Apartas: sin responder');
  const dif = form.querySelector('#aporte-fondo-papel-dif');
  if (dif) {
    dif.hidden = !papel.dif;
    if (dif.innerHTML !== papel.dif) dif.innerHTML = papel.dif;
  }
  poner('#aporte-fondo-papel-compromiso', papel.compromiso);
  const ok = /Con esto lo cumples|Ya lo habías cumplido/.test(papel.compromiso);
  form.querySelector('#aporte-fondo-papel-compromiso')?.classList.toggle('fondo-papel__ren--ok', ok);
  poner('#aporte-fondo-papel-fecha', papel.fecha, `Fecha: ${papel.fechaDicha}. Cambiar`);
  const remate = form.querySelector('[data-aporte-remate]');
  if (remate) remate.textContent = monto > 0 ? `Aportar ${f(monto)}` : 'Aportar';
}

/** @param {HTMLFormElement} form */
function _guardarAporte(form) {
  const datos   = Object.fromEntries(new FormData(form));
  const validar = (d) => [...validarMontoAporte(d.monto), ...validarFechaAporte(d.fecha)];
  const errores = validar(datos);

  if (errores.length > 0) {
    mostrarErroresForm(form, errores, undefined, () => validar(Object.fromEntries(new FormData(form))));
    return;
  }

  const aporte = {
    id:    genId(),
    monto: normalizarMontoAporte(datos.monto),
    fecha: datos.fecha.trim(),
    nota:  datos.nota?.trim() || undefined,
  };

  if (!Array.isArray(S.ahorro.aportes)) S.ahorro.aportes = [];
  S.ahorro.aportes.push(aporte);
  _actualizarCompletado();
  save();
  EventBus.emit('state:change', { section: 'ahorro' });

  const overlay = _getOverlay();
  if (overlay) cerrarModal(overlay);

  _renderAhorroBound();
  announce(`Aporte de ${aporte.monto.toLocaleString('es-CO', { style: 'currency', currency: 'COP', maximumFractionDigits: 0 })} registrado.`);
}

/** @param {HTMLElement} el */
async function _eliminarAporte(el) {
  const id = el.dataset.id;
  if (!id) return;

  const aportes = Array.isArray(S.ahorro?.aportes) ? S.ahorro.aportes : [];
  const aporte  = aportes.find(a => a.id === id);
  if (!aporte) return;

  const ok = await confirmar({
    titulo:         'Eliminar aporte',
    // Ficha 15 (M4): decir qué se lleva el borrado. El aporte no movió ninguna
    // cuenta (su dinero ya estaba dentro de `cuentas`, es la razón de que el
    // fondo no cuente como activo aparte), así que el único efecto es el total
    // del fondo, y quien borra desde el ledger de Movimientos no lo está viendo.
    mensaje:        `¿Quieres eliminar el aporte de ${aporte.monto.toLocaleString('es-CO', { style: 'currency', currency: 'COP', maximumFractionDigits: 0 })} del ${aporte.fecha}? Borrarlo baja ese monto del total del fondo, sin tocar el saldo de ninguna cuenta, y esta acción no se puede deshacer.`,
    confirmarTexto: 'Eliminar',
    peligroso:      true,
  });
  if (!ok) return;

  S.ahorro.aportes = S.ahorro.aportes.filter(a => a.id !== id);
  _actualizarCompletado();
  save();
  EventBus.emit('state:change', { section: 'ahorro' });

  _renderAhorroBound();
  announce('Aporte eliminado.');
}

// ── ACCIONES: COMPROMISO MENSUAL (J.1b) ──────────────────────────

function _editarCompromisoMensual() {
  const overlay = _getOverlay();
  if (!overlay) return;

  const titulo = overlay.querySelector('.modal__title');
  if (titulo) titulo.textContent = 'Compromiso de ahorro';

  const compromisoActual = Number(S.ahorro?.compromisoMensual) || 0;
  const frecuencia = _frecuenciaCompromiso();
  _setBody(renderFormCompromisoMensual(compromisoActual, _construirSugerenciaAporte(), frecuencia));

  const form = document.getElementById('form-compromiso');
  if (form) {
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      _guardarCompromisoMensual(form);
    });
  }

  // AH.2: sin ingresos registrados, el form pide el promedio mensual y la
  // caja de sugerencia se recalcula en vivo mientras el usuario escribe.
  const inputIngreso = document.getElementById('sugerencia-ingreso');
  if (inputIngreso) {
    inputIngreso.addEventListener('input', () => {
      const caja = document.getElementById('caja-sugerencia');
      if (!caja) return;
      const val = desdeMiles(inputIngreso.value) ?? 0;
      const override = Number.isFinite(val) && val > 0 ? val : null;
      caja.innerHTML = renderCajaSugerencia(_construirSugerenciaAporte(override), frecuencia);
    });
  }

  abrirModal(overlay);
}

/**
 * Copia el monto sugerido (AH.2) al campo del compromiso mensual.
 * @param {HTMLElement} el botón con data-monto.
 */
function _usarAporteSugerido(el) {
  const monto = Number(el.dataset.monto);
  const input = document.getElementById('compromiso-monto');
  if (!input || !Number.isFinite(monto) || monto <= 0) return;
  input.value = miles(monto);
  input.focus();
}

/** @param {HTMLFormElement} form */
function _guardarCompromisoMensual(form) {
  const datos   = Object.fromEntries(new FormData(form));
  const errores = validarCompromisoMensual(datos.compromisoMensual);

  if (errores.length > 0) {
    mostrarErroresForm(form, errores, undefined, () => validarCompromisoMensual(Object.fromEntries(new FormData(form)).compromisoMensual));
    return;
  }

  S.ahorro.compromisoMensual = normalizarCompromisoMensual(datos.compromisoMensual);
  save();
  EventBus.emit('state:change', { section: 'ahorro' });

  const overlay = _getOverlay();
  if (overlay) cerrarModal(overlay);

  _renderAhorroBound();
  announce(S.ahorro.compromisoMensual > 0
    ? `Compromiso mensual de ${S.ahorro.compromisoMensual.toLocaleString('es-CO', { style: 'currency', currency: 'COP', maximumFractionDigits: 0 })} guardado.`
    : 'Compromiso mensual eliminado.'
  );
}

// ── INIT ─────────────────────────────────────────────────────────

/**
 * Wrapper que renderSmart/registrarRender pueden invocar sin argumentos.
 * Calcula gastosFijosMensuales al vuelo desde S.compromisos.
 */
function _renderAhorroBound() {
  const gastosFijos = _gastosFijosMensuales();
  renderAhorro(gastosFijos, _calcularTasaAhorro(), _construirSugerenciaAporte(), _frecuenciaCompromiso());
  // APR.2a (ADR 092 D6): la tarjeta dejó los huecos de la lección que ofrece
  // el Fondo; Aprende los llena con este dato al oírlo (ADN 10).
  EventBus.emit('seccion:pintada', { seccion: 'fondo', datos: { gastosFijos } });
}

/**
 * Render condicionado a la sección visible: la tarjeta del fondo en `#fondo`.
 * La casa de Ahorro que vivía en `#ahorro` (DIS.18) se retiró con el ADR 125:
 * Ahorro abre directo en el fondo y se recorre con la barra de lentes.
 */
function _renderSegunSeccion() {
  // El banner de propósito conserva la clave 'ahorro': su copy es el del fondo
  // (el dominio no cambió de nombre, cambió su ruta) y su slot es
  // #proposito-ahorro, que sigue viviendo dentro de la sección del fondo.
  renderBannerProposito('ahorro', _tieneDatosAhorro());
  renderSmart(_renderAhorroBound, 'fondo');
}

export function initAhorro() {
  registrarAccion('ahorro-activar-fondo',     _activarFondo);
  registrarAccion('ahorro-editar',            _editarFondo);
  registrarAccion('ahorro-desactivar',        _desactivarFondo);
  registrarAccion('ahorro-nuevo-aporte',      _nuevoAporte);
  registrarAccion('ahorro-eliminar-aporte',   _eliminarAporte);
  registrarAccion('ahorro-editar-compromiso', _editarCompromisoMensual);
  registrarAccion('ahorro-usar-sugerido',     _usarAporteSugerido);

  // El objetivo del fondo depende de gastos fijos: re-render ante cambios en
  // ahorro, compromisos, ingresos o gastos (la tasa de ahorro usa los 3 últimos).
  // Metas, reservas e inversiones ya no se observan: solo alimentaban la casa
  // de Ahorro, retirada con el ADR 125.
  EventBus.on('state:change', ({ section }) => {
    if (
      section === 'ahorro'      ||
      section === 'compromisos' ||
      section === 'ingresos'    ||
      section === 'gastos'
    ) {
      // Agendado (PERF.6): una distribución del ingreso toca varias de estas
      // secciones en el mismo tick. `_renderSegunSeccion` tiene identidad
      // estable, así que la cola lo colapsa a un solo pintado.
      programarRender(_renderSegunSeccion);
    }
  });

  // "Distribuir mi ingreso" (ADR 012, MC.4a): tesorería emite el plan y cada
  // dominio aplica su porción. Aquí, los aportes al fondo de emergencia. El
  // aporte NO descuenta cuenta (su dinero "se queda" donde está, ADR 009):
  // tesorería solo descuenta lo de metas/apartados, no lo del fondo.
  EventBus.on('distribucion:aplicar', ({ items }) => {
    const aportesFondo = (items ?? []).filter(i => i.tipo === 'fondo' && i.monto > 0);
    if (aportesFondo.length === 0) return;
    if (!S.ahorro?.fondoEmergencia?.activo) return;
    if (!Array.isArray(S.ahorro.aportes)) S.ahorro.aportes = [];
    for (const it of aportesFondo) {
      S.ahorro.aportes.push({ id: genId(), monto: it.monto, fecha: hoy(), nota: 'Distribución de ingreso' });
    }
    _actualizarCompletado();
    save();
    EventBus.emit('state:change', { section: 'ahorro' });
  });

  // Para que renderAll() también dibuje esta sección.
  registrarRender(_renderAhorroBound);

  // Re-render al llegar al fondo (patrón de metas/presupuesto).
  window.addEventListener('hashchange', _renderSegunSeccion);

  // ADR 133 D2: bajo 1024px el Fondo tiene otra anatomía; al cruzar el ancho
  // se vuelve a pintar (patrón de Límites, ADR 132 D8).
  window.matchMedia?.('(max-width: 1023.98px)').addEventListener?.('change', () => {
    renderSmart(_renderAhorroBound, 'fondo');
  });

  _renderSegunSeccion();
}

/** true si el fondo de emergencia está activo o ya hay algún aporte registrado. */
function _tieneDatosAhorro() {
  return Boolean(S.ahorro?.fondoEmergencia?.activo) || (S.ahorro?.aportes ?? []).length > 0;
}
