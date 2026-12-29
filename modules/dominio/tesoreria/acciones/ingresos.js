/**
 * tesoreria/acciones/ingresos.js - handlers de ingresos recurrentes y puntuales:
 * formularios, toggles condicionales, acreditar saldo y oferta de distribucion.
 *
 * Sub-modulo de tesoreria/index.js. Reglas de la capa:
 * - Handlers de data-action y wiring de formularios del subsistema.
 * - Coordina logic/ + views/ sin hacer calculos ni generar HTML aqui.
 */

import { miles } from '../../../infra/miles.js';
import { S, EventBus } from '../../../core/state.js';
import { guardar, editar, eliminar } from '../../../infra/crud.js';
import { registrarAccion } from '../../../ui/actions.js';
import { abrirModal, cerrarModal } from '../../../ui/modales.js';
import { confirmar } from '../../../ui/confirm.js';
import { deshacerConConfirmacion } from '../../../ui/deshacer-movimiento.js';
import { mostrarToast } from '../../../ui/toast.js';
import { updSaldo, SALDO_MASCARA_CUENTA } from '../../../infra/render.js';
import { announce } from '../../../infra/a11y.js';
import { mostrarErroresForm } from '../../../infra/form-errors.js';
import { f, hoy } from '../../../infra/utils.js';
import {
  validarIngreso,
  normalizarIngreso,
  validarIngresoPuntual,
  normalizarIngresoPuntual,
  ingresoFijoParecido,
  montoSalarioMinimoPorPeriodo,
  salarioMinimoAlDia,
  cadaIngreso,
  FRECUENCIAS_CON_DIA,
} from '../logic/ingresos.js';
import {
  renderFormIngreso,
  ingresoEnTelefono,
  pintarPapelIngreso,
  renderListaIngresos,
  renderListaIngresosPuntuales,
  renderFormIngresoPuntual,
} from '../view.js';
import { montosOcultos } from '../../../infra/privacidad.js';
import { planDeshacer, aplicarDeshacer } from '../../../infra/deshacer.js';
import { nombreMes } from '../../../infra/mes-bloque.js';

// ── INGRESOS RECURRENTES ─────────────────────────────────────────

/**
 * GUI.6 (ADR 219 D8): el valor de un dato que en escritorio es un `<select>`
 * y en el papel del teléfono, tejas o fichas (radios con el mismo nombre).
 * @param {HTMLFormElement} form
 * @param {string} nombre
 * @returns {string}
 */
function _valorDe(form, nombre) {
  const campo = form.querySelector(`[name="${nombre}"]`);
  if (campo?.type === 'radio') return form.querySelector(`[name="${nombre}"]:checked`)?.value ?? '';
  return campo?.value ?? '';
}

/**
 * Conecta el toggle de visibilidad del campo diaPago al select de frecuencia.
 * Debe llamarse después de inyectar el HTML del form de ingreso.
 * Actualiza max/placeholder/label según la frecuencia seleccionada.
 *
 * @param {HTMLFormElement} form
 */
function _attachDiaPagoToggle(form) {
  const selFrec  = form.querySelector('[name="frecuencia"]');
  const grupoDia = form.querySelector('#form-group-dia-pago');
  const inputDia = form.querySelector('[name="diaPago"]');
  const labelDia = form.querySelector('#label-dia-pago');
  if (!selFrec || !grupoDia || !inputDia) return;

  const hintDia = grupoDia.querySelector('.form-hint');

  function _sync() {
    const frec    = _valorDe(form, 'frecuencia');
    const mostrar = FRECUENCIAS_CON_DIA.includes(frec);
    grupoDia.hidden = !mostrar;
    if (!mostrar) {
      inputDia.value = '';
    } else if (frec === 'Quincenal') {
      inputDia.max         = '15';
      inputDia.placeholder = 'Ej. 15';
      if (labelDia) labelDia.innerHTML = 'Día de la primera quincena <span class="form-optional">Opcional</span>';
      if (Number(inputDia.value) > 15) inputDia.value = '';
      if (hintDia) hintDia.textContent = 'Ingresa el primer día (1 a 15). Finko calcula el segundo sumando 15. Ejemplo: ingresa 15 y verás los días 15 y 30.';
    } else {
      inputDia.max         = '31';
      inputDia.placeholder = 'Ej. 30';
      if (labelDia) labelDia.innerHTML = 'Día de pago <span class="form-optional">Opcional</span>';
      if (hintDia) hintDia.textContent = '¿Qué día sueles recibir este pago? Del 1 al 31.';
    }
  }

  form.addEventListener('change', (e) => { if (e.target?.name === 'frecuencia') _sync(); });
  _sync();
}

/**
 * Conecta la lógica condicional de la categoría al form de ingreso:
 * - Muestra/oculta la pregunta del auxilio de transporte al elegir "Salario mínimo".
 * - Pre-llena el monto por período (salario mínimo dividido por la frecuencia).
 * - Re-pre-llena al responder lo del auxilio o cambiar la frecuencia de pago.
 * - Al elegir "Salario mínimo", también pre-llena la descripción.
 *
 * El salario mínimo es un ancla mensual; el campo `monto` guarda el valor por
 * período. Por eso Quincenal pre-llena la mitad y Semanal una cuarta parte aprox.
 *
 * @param {HTMLFormElement} form
 */
function _attachCategoriaToggle(form) {
  const grupoAux   = form.querySelector('#form-group-salario-min');
  const inputMonto = form.querySelector('[name="monto"]');
  const inputDesc  = form.querySelector('[name="descripcion"]');
  if (!form.querySelector('[name="categoria"]') || !grupoAux) return;

  // 2026-12-16: "¿Tu salario incluye el auxilio de transporte?" es una
  // pregunta con dos respuestas; sin responder, el monto va sin auxilio.
  const conAuxilio = () => _valorDe(form, 'conSubsidio') === 'si';

  function _prellenarMonto() {
    if (!inputMonto) return;
    const frec = _valorDe(form, 'frecuencia') || 'Mensual';
    inputMonto.value = miles(montoSalarioMinimoPorPeriodo(conAuxilio(), frec));
  }

  function _syncCategoria() {
    const esSalMin = _valorDe(form, 'categoria') === 'Salario mínimo';
    grupoAux.hidden = !esSalMin;
    if (!esSalMin) {
      for (const r of grupoAux.querySelectorAll('input[name="conSubsidio"]')) r.checked = false;
      return;
    }
    _prellenarMonto();
    if (inputDesc && !inputDesc.value.trim()) inputDesc.value = 'Salario mínimo';
  }

  // GUI.6: escucha en el formulario, así sirve el select y los radios.
  form.addEventListener('change', (e) => {
    const n = e.target?.name;
    if (n === 'categoria') _syncCategoria();
    else if ((n === 'frecuencia' || n === 'conSubsidio') && _valorDe(form, 'categoria') === 'Salario mínimo') _prellenarMonto();
  });
}

/**
 * Cablea el formulario de ingreso fijo: el día de pago, la categoría y, en el
 * teléfono, su papel (GUI.6, ADR 219 D8), que se escribe con lo que respondes.
 * @param {HTMLFormElement} form
 */
function _conectarFormIngreso(form) {
  _attachDiaPagoToggle(form);
  _attachCategoriaToggle(form);
  if (!form.matches('[data-papel]')) return;
  const pintar = () => pintarPapelIngreso(form);
  form.addEventListener('input', pintar);
  form.addEventListener('change', pintar);
  pintar();
}

/**
 * Abre el modal de ingreso en modo creación. MEJ.2b (ADR 227 D3): quien lo
 * abre puede traer el tipo y la cuenta (`data-categoria`, `data-cuenta-id`,
 * como la cuenta de nómina recién guardada): el tipo también es su nombre y
 * el formulario abre en cuánto, sin volver a preguntar lo que ya se sabe.
 *
 * @param {HTMLElement} [el]
 */
function _nuevoIngreso(el) {
  const overlay = document.getElementById('modal-ingreso');
  if (!overlay) return;
  const titulo = overlay.querySelector('.modal__title');
  if (titulo) titulo.textContent = 'Nuevo ingreso';
  const body = document.getElementById('modal-ingreso-body');
  if (body) {
    body.innerHTML = renderFormIngreso(null, { papel: ingresoEnTelefono() });
    const form = body.querySelector('#form-ingreso');
    form?.addEventListener('submit', (e) => {
      e.preventDefault();
      _guardarIngreso();
    });
    if (form) {
      _conectarFormIngreso(form);
      _ponerIngresoSabido(form, el?.dataset ?? {});
    }
  }
  abrirModal(overlay);
}

/**
 * Pone en el formulario nuevo el tipo y la cuenta que ya se saben. DIC.3
 * (ADR 243 D2): lo que se le contó a Finko trae también el nombre, cuánto,
 * cada cuánto y el día; el formulario abre en lo que falta o, con todo, en
 * su factura.
 */
function _ponerIngresoSabido(form, { categoria = '', cuentaId = '', nombre = '', monto = '', frecuencia = '', diaPago = '' }) {
  if (cuentaId) _ponerValor(form, 'cuentaId', cuentaId);
  const conTipo = Boolean(categoria) && _ponerValor(form, 'categoria', categoria);
  const campoNombre = form.querySelector('[name="descripcion"]');
  const nombreFinal = nombre || (conTipo ? categoria : '');
  if (campoNombre && !campoNombre.value && nombreFinal) {
    campoNombre.value = nombreFinal;
    campoNombre.dispatchEvent(new Event('input', { bubbles: true }));
  }
  if (Number(monto) > 0) {
    const campoMonto = form.querySelector('[name="monto"]');
    if (campoMonto) {
      campoMonto.value = miles(Math.round(Number(monto)));
      campoMonto.dispatchEvent(new Event('input', { bubbles: true }));
    }
    if (frecuencia) _ponerValor(form, 'frecuencia', frecuencia);
    if (Number(diaPago) > 0) _ponerValor(form, 'diaPago', String(diaPago));
    form.dataset.preguntasInicio = 'pendiente';
    return;
  }
  if (!conTipo) return;
  form.dataset.preguntasInicio = 'monto';
  form.dataset.pasosFuera = 'tipo nombre';
}

/**
 * Marca la opción `valor` del campo `nombre` (radio, select u oculto) y
 * avisa el cambio. false si el campo no la tiene.
 */
function _ponerValor(form, nombre, valor) {
  const radio = [...form.querySelectorAll(`input[type="radio"][name="${nombre}"]`)].find(r => r.value === valor);
  const campo = radio ?? form.querySelector(`[name="${nombre}"]`);
  if (!campo) return false;
  if (radio) radio.checked = true;
  else if (campo.tagName === 'SELECT' && ![...campo.options].some(o => o.value === valor)) return false;
  else if (campo.type === 'hidden' && campo.value !== valor) return false;
  else campo.value = valor;
  campo.dispatchEvent(new Event('change', { bubbles: true }));
  return true;
}

/** Lee el formulario, valida y guarda (o edita) el ingreso. */
function _guardarIngreso() {
  const form = document.getElementById('form-ingreso');
  if (!form) return;

  const datos = Object.fromEntries(new FormData(form));
  const errores = validarIngreso(datos);
  if (errores.length > 0) {
    mostrarErroresForm(form, errores, undefined, () => validarIngreso(Object.fromEntries(new FormData(form))));
    return;
  }

  const idEdit = form.dataset.id || null;
  if (idEdit) {
    editar('ingresos', idEdit, normalizarIngreso(datos));
  } else {
    guardar('ingresos', normalizarIngreso(datos));
  }

  const overlay = document.getElementById('modal-ingreso');
  if (overlay) cerrarModal(overlay);

  renderListaIngresos();
  EventBus.emit('state:change', { section: 'ingresos' });
  announce(idEdit ? 'Ingreso fijo actualizado.' : 'Ingreso fijo guardado.');
}

/** @param {HTMLElement} el */
function _editarIngreso(el) {
  const id = el.dataset.id;
  if (!id) return;
  const ing = (S.ingresos ?? []).find(i => i.id === id);
  if (!ing) return;

  const overlay = document.getElementById('modal-ingreso');
  if (!overlay) return;
  const titulo = overlay.querySelector('.modal__title');
  if (titulo) titulo.textContent = 'Editar ingreso fijo';
  const body = document.getElementById('modal-ingreso-body');
  if (body) {
    body.innerHTML = renderFormIngreso(ing, { papel: ingresoEnTelefono() });
    const form = body.querySelector('#form-ingreso');
    if (form) {
      form.dataset.id = id;
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        _guardarIngreso();
      });
      _conectarFormIngreso(form);
    }
  }
  abrirModal(overlay);
}

/** @param {HTMLElement} el */
async function _eliminarIngreso(el) {
  const id = el.dataset.id;
  if (!id) return;
  const ing = (S.ingresos ?? []).find(i => i.id === id);
  if (!ing) return;

  const ok = await confirmar({
    titulo:         'Eliminar ingreso fijo',
    mensaje:        `¿Quieres eliminar el ingreso fijo "${ing.descripcion}"? Esta acción no se puede deshacer.`,
    confirmarTexto: 'Eliminar',
    peligroso:      true,
  });
  if (!ok) return;

  eliminar('ingresos', id);
  renderListaIngresos();
  EventBus.emit('state:change', { section: 'ingresos' });
  announce(`Ingreso fijo "${ing.descripcion}" eliminado.`);
}

// ── INGRESOS PUNTUALES (NAV.A1) ──────────────────────────────────

/**
 * Ajusta el saldo de una cuenta en `delta` (positivo suma, negativo descuenta).
 * No-op si la cuenta no existe. Espejo del helper de Gastos: el ledger mueve el
 * saldo. Usa `editar()` para disparar save() + state:change.
 *
 * @param {string} cuentaId
 * @param {number} delta
 */
function _ajustarSaldoCuenta(cuentaId, delta) {
  if (!cuentaId || delta === 0) return;
  const cuenta = (S.cuentas ?? []).find(c => c.id === cuentaId);
  if (!cuenta) return;
  editar('cuentas', cuentaId, { saldo: (cuenta.saldo ?? 0) + delta });
}

/** Acredita la cuenta destino (espejo de un gasto, que la descuenta) y guarda el ingreso. */
function _acreditarIngreso(ingreso) {
  _ajustarSaldoCuenta(ingreso.cuentaId, +ingreso.monto);
  return guardar('ingresosPuntuales', ingreso);
}

/**
 * Anota un ingreso que ya se revisó en "¿Qué anotamos?" (ADR 275 D5).
 * @param {Record<string, any>} datos Lo de `normalizarIngresoPuntual`.
 * @param {{ repite?: { frecuencia: string, diaPago: number|null }|null, fijoId?: string|null,
 *   cuentaNueva?: object|null }} [opciones] `repite`: además lo deja como
 *   ingreso fijo. `fijoId`: es el de este mes de un fijo que ya existe (ADR
 *   227 D5). `cuentaNueva`: la cuenta que hay que crear, con saldo 0.
 * @returns {{ id: string, cuenta: string, deshacer: () => void }}
 */
export function anotarIngreso(datos, { repite = null, fijoId = null, cuentaNueva = null } = {}) {
  const creada = cuentaNueva ? guardar('cuentas', cuentaNueva) : null;
  const ingreso = normalizarIngresoPuntual({ ...datos, cuentaId: creada?.id ?? datos.cuentaId });
  const fijo = repite ? guardar('ingresos', normalizarIngreso({
    descripcion: ingreso.descripcion, monto: ingreso.monto, categoria: ingreso.categoria, cuentaId: ingreso.cuentaId, ...repite,
  })) : null;
  if (fijo || fijoId) ingreso.ingresoId = fijo?.id ?? fijoId;
  const { id } = _acreditarIngreso(ingreso);
  const pintar = () => { updSaldo(); renderListaIngresos(); renderListaIngresosPuntuales(); };
  pintar();
  return {
    id,
    cuenta: (S.cuentas ?? []).find(c => c.id === ingreso.cuentaId)?.nombre ?? '',
    deshacer: () => {
      const plan = planDeshacer(S, id);
      if (!plan.ok) { announce(plan.mensaje, 'assertive'); return; }
      aplicarDeshacer(plan);
      if (fijo) eliminar('ingresos', fijo.id);
      // La cuenta que nació con este ingreso se va con él, si nada más la usa.
      if (creada && !(S.cuentas.find(c => c.id === creada.id)?.saldo)) eliminar('cuentas', creada.id);
      pintar();
      announce('Listo: el ingreso no quedó anotado.');
    },
  };
}

const _pintarPuntuales = () => { updSaldo(); renderListaIngresosPuntuales(); };

/**
 * Corrige un ingreso ya anotado: las cuentas quedan como si se hubiera
 * anotado así desde el principio. Quien llama ya vio que no está repartido.
 * @param {string} id
 * @param {Record<string, any>} datos Lo de `normalizarIngresoPuntual`.
 * @returns {() => void} Vuelve a como estaba.
 */
export function corregirIngreso(id, datos) {
  const actual = () => S.ingresosPuntuales.find(i => i.id === id);
  const pasar = (nuevo) => {
    const i = actual();
    if (!i) return;
    if (!i.sinEfectoSaldo) { _ajustarSaldoCuenta(i.cuentaId, -i.monto); _ajustarSaldoCuenta(nuevo.cuentaId, +nuevo.monto); }
    editar('ingresosPuntuales', id, nuevo);
    _pintarPuntuales();
  };
  const { descripcion, monto, categoria = null, cuentaId, fecha } = actual();
  pasar(normalizarIngresoPuntual(datos));
  return () => pasar({ descripcion, monto, categoria, cuentaId, fecha });
}

/**
 * Quita un ingreso sin preguntar, porque se puede deshacer. null si no es
 * seguro (ya se repartió): "Deshacer movimiento" dice por qué.
 * @param {string} id
 * @returns {{ ingreso: object, cuentaId: string|undefined, deshacer: () => void }|null}
 */
export function borrarIngreso(id) {
  const plan = planDeshacer(S, id);
  if (!plan.ok) return null;
  const ingreso = { ...S.ingresosPuntuales.find(i => i.id === id) };
  if (!aplicarDeshacer(plan)) return null;
  _pintarPuntuales();
  return {
    ingreso,
    cuentaId: Object.keys(plan.cuentas)[0],
    deshacer: () => {
      if (S.ingresosPuntuales.some(i => i.id === id)) return;
      guardar('ingresosPuntuales', ingreso);
      for (const [c, d] of Object.entries(plan.cuentas)) _ajustarSaldoCuenta(c, -d);
      _pintarPuntuales();
      announce('Listo: el ingreso volvió.');
    },
  };
}

/** Abre el modal de ingreso puntual en modo creación. */
function _nuevoIngresoPuntual(el) {
  const overlay = document.getElementById('modal-ingreso-puntual');
  if (!overlay) return;
  const body = document.getElementById('modal-ingreso-puntual-body');
  if (body) {
    body.innerHTML = renderFormIngresoPuntual();
    const form = body.querySelector('#form-ingreso-puntual');
    if (form) {
      // La fecha por defecto es hoy (se puede cambiar). Un mensaje del banco
      // (ADR 231 D2) manda el monto, la fecha (nunca futura), de quién y, si
      // el banco que escribe tiene una sola cuenta tuya, esa cuenta.
      const { monto, fecha, nota, cuentaId } = el?.dataset ?? {};
      const radioCuenta = cuentaId ? form.querySelector(`input[name="cuentaId"][value="${CSS.escape(cuentaId)}"]`) : null;
      if (radioCuenta) {
        radioCuenta.checked = true;
        radioCuenta.dispatchEvent(new Event('change', { bubbles: true }));
      }
      const inputFecha = form.querySelector('[name="fecha"]');
      if (inputFecha) inputFecha.value = /^\d{4}-\d{2}-\d{2}$/.test(fecha ?? '') && fecha <= hoy() ? fecha : hoy();
      const inputMonto = form.querySelector('[name="monto"]');
      if (inputMonto && Number(monto) > 0) inputMonto.value = miles(Number(monto));
      const inputDesc = form.querySelector('[name="descripcion"]');
      if (inputDesc && nota) inputDesc.value = nota;
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        _guardarIngresoPuntual();
      });
    }
  }
  abrirModal(overlay);
}

/**
 * Lee el formulario, valida, acredita la cuenta destino y guarda el ingreso
 * puntual. Acreditar el saldo es el efecto principal (el registro solo lo hace
 * trazable). No toca Análisis ni el resumen semanal (v8.8: la app no rastrea
 * ingresos como flujo, solo su efecto vía patrimonio).
 *
 * MC.13e-1 (ADR 041, decisión (a) confirmada 2026-07-15): un ingreso
 * esporádico ya NO ofrece distribuirlo (revierte NAV.A2b s2 del ADR 024).
 * Solo acredita y registra; el asistente "Distribuir mi ingreso" sigue
 * disponible, pero como acceso manual desde Mis cuentas (MC.18e), nunca
 * como oferta automática tras este formulario.
 */
async function _guardarIngresoPuntual() {
  const form = document.getElementById('form-ingreso-puntual');
  if (!form) return;

  const datos = Object.fromEntries(new FormData(form));
  const errores = validarIngresoPuntual(datos);
  if (errores.length > 0) {
    mostrarErroresForm(form, errores, undefined, () => validarIngresoPuntual(Object.fromEntries(new FormData(form))));
    return;
  }

  const ingreso = normalizarIngresoPuntual(datos);

  // MEJ.2c (ADR 227 D5): si parece un ingreso fijo que aún no llegó este
  // mes, se pregunta si es ese. Unido (`ingresoId`), Finko lo da por
  // recibido y no lo vuelve a pedir ni a proponer.
  const fijo = ingresoFijoParecido(ingreso, S.ingresos, S.ingresosPuntuales);
  if (fijo) {
    const mes = nombreMes(Number(ingreso.fecha.slice(5, 7)) - 1).toLowerCase();
    const es = await confirmar({
      titulo:         `¿Es tu ${fijo.descripcion} de ${mes}?`,
      mensaje:        'Lo tienes como ingreso fijo. Si es ese, Finko lo da por recibido este mes y no te lo vuelve a pedir.',
      confirmarTexto: 'Sí, es ese',
      cancelarTexto:  'No, es otro',
    });
    if (es === true) ingreso.ingresoId = fijo.id;
  }

  _acreditarIngreso(ingreso);

  const overlay = document.getElementById('modal-ingreso-puntual');
  if (overlay) cerrarModal(overlay);

  updSaldo();
  renderListaIngresosPuntuales();
  // ADR 116 D8 (recorrido 1): el aviso dice a qué cuenta entró y cuánto tiene
  // ahora, como el de un gasto (ADR 062). Antes solo lo oía el lector.
  const cuenta = (S.cuentas ?? []).find(c => c.id === ingreso.cuentaId);
  const oculto = montosOcultos('tesoreria');
  mostrarToast({
    titulo:  `Ingreso de ${oculto ? SALDO_MASCARA_CUENTA : f(ingreso.monto)}`,
    detalle: cuenta
      ? `Entró a ${cuenta.nombre}${oculto ? '' : `: ahora tiene ${f(cuenta.saldo ?? 0)}`}`
      : '',
  });
}

/**
 * Eliminar un ingreso puntual (MOV.3b, ADR 154 D6): el mismo recorrido de
 * "Deshacer movimiento" de Movimientos, con las palabras de Mis cuentas. Lo
 * descuenta de su cuenta y no lo quita si ya se repartió con "Distribuir".
 * @param {HTMLElement} el
 */
async function _eliminarIngresoPuntual(el) {
  const ok = await deshacerConConfirmacion(el?.dataset?.id, { titulo: 'Eliminar ingreso', confirmarTexto: 'Eliminar', listo: 'Ingreso eliminado' });
  if (ok) renderListaIngresosPuntuales();
}

// ── REGISTRO ─────────────────────────────────────────────────────

/** Registra los data-action del subsistema de ingresos. */
/**
 * IND.1 (ADR 224 D3): al abrir, los ingresos "Salario mínimo" que siguen con
 * el valor de un año anterior pasan al del año vigente, con o sin auxilio
 * según lo tenían. Lo ya recibido no cambia. Un aviso por ingreso actualizado.
 *
 * @param {Date} [fecha]
 */
export function ponerSalarioMinimoAlDia(fecha = new Date()) {
  for (const ing of S.ingresos ?? []) {
    const nuevo = salarioMinimoAlDia(ing, fecha);
    if (!nuevo) continue;
    editar('ingresos', ing.id, { monto: nuevo.monto });
    mostrarToast({
      titulo: `Tu salario mínimo ya tiene el valor de ${nuevo.anio}`,
      detalle: `${ing.descripcion}: ahora recibes ${f(nuevo.monto)} ${cadaIngreso(ing.frecuencia)}${nuevo.conAuxilio ? ', con el auxilio de transporte' : ''}.`,
    });
  }
}

export function initAccionesIngresos() {
  setTimeout(() => ponerSalarioMinimoAlDia(), 0);
  registrarAccion('nuevo-ingreso',   _nuevoIngreso);
  registrarAccion('editar-ingreso',  _editarIngreso);
  registrarAccion('eliminar-ingreso', _eliminarIngreso);
  registrarAccion('nuevo-ingreso-puntual',    _nuevoIngresoPuntual);
  registrarAccion('eliminar-ingreso-puntual', _eliminarIngresoPuntual);
  // ADR 098 D7: en móvil la lista muestra los 5 más recientes y el resto se
  // consulta en el historial, con el filtro de ingresos puesto. Sin import
  // cruzado (ADN 10): va por EventBus, igual que la salida de una cuenta.
  registrarAccion('ingresos-ver-historial', () => {
    EventBus.emit('movimientos:ver', { dominio: 'ingresos' });
  });
}
