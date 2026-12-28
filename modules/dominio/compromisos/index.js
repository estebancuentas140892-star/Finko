/**
 * compromisos/index.js - API pública del dominio de compromisos.
 *
 * Responsabilidades:
 * - Registrar acciones data-action propias del dominio.
 * - Inyectar el formulario en el modal en el arranque.
 * - Suscribirse a EventBus para re-renderizar cuando el estado cambia.
 * - Coordinar logic.js + view.js sin hacer cálculos ni generar HTML aquí.
 */

import { esFijoEnOtraMoneda, decimalCO, textoTasa, textoEnMoneda, infoMoneda, leerDecimal, pesosDe, MONEDA_BASE } from '../../infra/monedas.js';
import { cotizacionDe, debeConsultarse, actualizarCotizaciones, actualizarCatalogo, textoCotizacion, estadoCotizacion } from '../../infra/cotizaciones.js';
import { usuraHoy } from '../../infra/indicadores.js';
import { pedirCobroDeFijos } from '../../ui/cobro-moneda.js';
import { miles, desdeMiles } from '../../infra/miles.js';
import { S, EventBus } from '../../core/state.js';
import { save } from '../../core/storage.js';
import { guardar, editar, eliminar, genId } from '../../infra/crud.js';
import { aplicarDeshacer, planDeshacer } from '../../infra/deshacer.js';
import { soltarLosDeAdentro } from './acciones-fijo.js';
import { registrarAccion } from '../../ui/actions.js';
import { prepararHojaTelefono, refrescarCampoFinko, fechaCorta } from '../../ui/captura-telefono.js';
import { abrirModal, cerrarModal } from '../../ui/modales.js';
import { deshacerConConfirmacion } from '../../ui/deshacer-movimiento.js';
import { copiarTexto } from '../../infra/portapapeles.js';
import { datosDePago, nombreDatoPago, textoLlave, limpiarLlave } from '../../infra/llaves.js';
import { renderSmart, updSaldo, registrarRender, programarRender, inicialesDe } from '../../infra/render.js';
import { seccionDelHash } from '../../infra/router.js';
import { announce } from '../../infra/a11y.js';
import { resaltarFilaNueva } from '../../infra/animate.js';
import { mostrarErroresForm } from '../../infra/form-errors.js';
import { f, hoy, esc as _esc, fechaLegible, fechaDiaMes } from '../../infra/utils.js';
import { confirmar } from '../../ui/confirm.js';
import { mostrarToast } from '../../ui/toast.js';
import { quedoElPago } from '../../ui/pago-sin-guardar.js';
import { resolverPagoConPreferida, resolverPagoConSelector, wireToggleDebitoAutomatico, cuentaHabitualDe, cuentaPropuesta, nombreCortoCuenta, VOLVER, mensajeSinSaldo } from '../../infra/cuenta-helper.js';
import { asignarSplitsPorItem } from '../../infra/distribuir-pago.js';
import { interesDelPago, loQueBaja, tarjetaEnCero } from '../../infra/interes-deuda.js';
import { gastoDePagoCompromiso, bajarSaldoDeuda, fechaPagoDelMes, aplicarPagosCompromisos, gmfDeRetiro, anotarPagadoPorFuera } from '../../infra/pago-compromiso.js';
import { vencimientosSinPagar, ocurrenciasEnRango } from '../../infra/vencimientos.js';
import { wireIconoPicker } from '../../infra/icon-picker.js';
import { iconoCategoria } from '../../infra/icons.js';
import { marcaDePago } from '../../infra/fila-pago.js';
import { resolverMarca, marcaEnCategoriaAgenda, marcaPorId, tejaMarca } from '../../infra/marcas.js';
import { htmlFilaPapel, fechaPapel, saleDePapel, apilarParPapel, htmlTarjetaPapel, htmlMedidorPapel } from '../../ui/papel.js';
import { renderBannerProposito } from '../../ui/proposito.js';
import { abrirEnPaso, irAPregunta } from '../../ui/preguntas.js';
import { marcarCambios } from '../../ui/hojas.js';
import { prefijoMesBloque } from '../../infra/mes-bloque.js';
import { esCategoriaAgenda, datoPagoDeFijo, DATO_PAGO_FIJO_OTROS } from '../../core/constants.js';
import { validarCategoriaPersonalizada } from '../gastos/logic.js';
import { pagosPendientesDelMes, resumenObligaciones, tituloObligaciones } from '../../infra/estado-obligacion.js';
import { pausasConNueva, pausasAlReactivar, pausasSinLa, validarFechaFin, primerPagoTrasElFin } from './logic.js';
import { validarCompromiso, datosDeFormaPago, avisoTasaAlta, avisoTasaBaja, normalizarCompromiso, validarAbono, ajustarMontoAbono, consecuenciaDeAbono, detectarDeudaCreciente, filtrarDeudasPagables, compararEstrategias, simularRenegociacion, simularConsolidacion, repartirExtraEnCuotas, tasaMensualToEA, tasaMensualDecimal, reversionAvancesAlBorrar, validarAvance, normalizarAvance, aplicarAvance, costoDeAvance, textoCostoDeAvance, leerTasaEscrita, erroresTasaEscrita, esTarjetaOperable, cuentaEfectivoNueva, EFECTIVO_NUEVO, tasaEADe, deudasSimulables, deudasUnibles, efectoAbonoUnico } from './logic.js';
import {
  renderHeroCompromisos,
  renderListaCompromisos,
  renderFormDeuda,
  ENTIDADES_DEUDA,
  nombreDeudaEntidad,
  etiquetaCategoriaDeuda,
  fechaLargaDeuda,
  htmlRenglonPapel,
  htmlTejaPapelDeuda,
  htmlCifraPapel,
  htmlPagoPapel,
  htmlSePagaPapel,
  renderFormAbono,
  renderFormAvance,
  renderFormGastoFijo,
  textoBannerGastoFijo,
  textoFrecuenciaGastoFijo,
  textoSePagaFijo,
  htmlFacturaQuienFijo,
  htmlContextoGastoFijo,
  CATEGORIA_NUEVA_VALUE_FIJO,
  FRECUENCIAS_CHIP_FIJO,
  FRECUENCIA_OTRA_FIJO,
  renderEstrategiaPago,
  renderEntradaPlanSalida,
  setEstrategiaUI,
  getEstrategiaUI,
  renderPanelVencidos,
  renderLoteCard,
  renderFormPagoLote,
  setFiltroPorPagar,
  getFiltroPorPagar,
  filtroDeLente,
  lentePorPagar,
  setGrupoDeudas,
} from './view.js';
import { montarCalendario } from '../../ui/calendario-finko.js';
import { renderResumenExtra, renderComparativaRenegociacion, renderComparativaConsolidacion } from './views/estrategia-impacto.js';
import { htmlDetalleCompromiso } from './views/detalle.js';
import { montoDeLaHoja } from './views/lista.js';
import { refrescarExtraPlan, analisisDelPlan, eleccionDelPlan } from './views/plan-salida.js';
import { montosOcultos, alternarMontosOcultos, ojoDePorPagar } from '../../infra/privacidad.js';

/** Personalizadas de sección 'fijo' (CAT.3c): mismo criterio de oferta por sección del ADR 058 D2. */
function _personalizadasFijo() {
  return (S.categoriasPersonalizadas ?? []).filter(c => c.seccion === 'fijo');
}

/** Devuelve el prefijo YYYY-MM del mes actual para comparar fechas. */
function _prefijoMesActual() {
  const d = new Date();
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  return `${yyyy}-${mm}`;
}

/**
 * Re-renderiza los paneles del dashboard que dependen de compromisos.
 * Se invoca en cada renderAll() (via registrarRender) para que el dashboard
 * refleje cambios cross-domain (ej. al pagar un gasto que cierra un compromiso).
 */
function _renderDashboardPanels() {
  renderPanelVencidos();
}

/**
 * Ficha 05 (ADR 069): la tarjeta de "paga de una vez lo vencido" vive en
 * "Por pagar", no en el Calendario. Siempre el mes en curso: esta sección no
 * navega meses.
 */
function _renderLoteEnPorPagar() {
  const el = document.getElementById('lote-compromisos');
  if (!el) return;
  // Ficha 08: el lote liquida el mes que la lente está mostrando. Es la puerta
  // que sustituye al "Marcar pagado" del Calendario para un mes pasado.
  const prefijo = prefijoMesBloque();
  el.innerHTML = renderLoteCard(_pendientesDelMes(prefijo), prefijo);
}

/**
 * Re-renderiza ambas vistas del dominio. Se usa cuando cambian datos o
 * el estado UI de la estrategia (extra mensual, toggle).
 */
function _renderTodo() {
  // ADR 179 D1: la pestaña (Fijos o Deudas) marca la sección para que los
  // estilos apaguen lo que no es de ella (el simulador y sus avisos son de
  // las deudas).
  const sec = document.getElementById('sec-compromisos');
  if (sec) sec.dataset.lente = filtroDeLente() ?? '';
  // D.16a: el hero con el total de deuda encabeza la sección (ADR 036 D1).
  renderHeroCompromisos();
  _renderLoteEnPorPagar();
  // En v6 la card de estrategia va ARRIBA de la lista (define el orden de pago).
  renderEstrategiaPago();
  renderListaCompromisos();
  renderEntradaPlanSalida();
}

// ── EL PLAN DE SALIDA EN SU HOJA (ADR 119 D1) ──────────────────────

const _MQ_MOVIL = '(max-width: 1023.98px)';

/** Bajo 1024px, donde el bloque Gastos muestra sus pestañas. */
function _enMovil() {
  return window.matchMedia?.(_MQ_MOVIL).matches === true;
}

/**
 * ADR 179 D1: en el teléfono `#compromisos` no tiene pestaña; se queda en la
 * de Fijos o la de Deudas según `lentePorPagar()`. `replaceState` y no
 * `location.hash`: corre dentro del `hashchange`, antes que el router, que
 * lee el hash ya corregido y marca la pestaña. Sin entrada nueva en el
 * historial, así que "atrás" no vuelve a `#compromisos`.
 */
function _quedarseEnLaPestana() {
  if ((location.hash.slice(1) || 'dash') !== 'compromisos' || !_enMovil()) return;
  history.replaceState(null, '', `#${lentePorPagar()}`);
}

/**
 * Lleva a Por pagar: en el teléfono, a la pestaña que toca; en escritorio, a
 * la sección con su chip. Devuelve si hubo que navegar.
 *
 * @param {string} [lente] Pestaña del teléfono; sin ella, `lentePorPagar()`.
 * @returns {boolean}
 */
function _irAPorPagar(lente) {
  const destino = _enMovil() ? (lente ?? lentePorPagar()) : 'compromisos';
  if ((location.hash.slice(1) || 'dash') === destino) return false;
  location.hash = `#${destino}`;
  return true;
}

/**
 * Bajo 1024px el simulador (`#estrategia-pago`) se muda a su hoja; desde
 * 1024px vuelve a su sitio en la sección, donde lo ubica la rejilla de
 * escritorio (ADR 073). Una sola copia: sus campos guardan el estado de la
 * simulación (BUG-011), y dos dirían cosas distintas.
 */
function _ubicarEstrategia() {
  const est = document.getElementById('estrategia-pago');
  const sitio = document.getElementById('estrategia-pago-sitio');
  const hoja = document.getElementById('plan-salida-body');
  if (!est || !sitio || !hoja) return;
  if (window.matchMedia?.(_MQ_MOVIL).matches === true) {
    if (est.parentElement !== hoja) hoja.appendChild(est);
    return;
  }
  const overlay = document.getElementById('modal-plan-salida');
  if (overlay && 'open' in overlay.dataset) cerrarModal(overlay);
  if (est.previousElementSibling !== sitio) sitio.after(est);
}

/** El pago y su dato que nombra un botón (`data-id` y `data-dato`). */
function _datoPagoDe(el) {
  const c = (S.compromisos ?? []).find(x => x.id === el?.dataset?.id);
  const d = datosDePago(c?.datosPago).find(x => x.dato === el?.dataset?.dato);
  return c && d ? { ...d, compromiso: c } : null;
}

/** "Copiaste la llave de Martha Gómez"; si no se pudo, el dato a la vista. */
async function _copiarDatoPago(el) {
  const d = _datoPagoDe(el);
  if (!d) return;
  const que = nombreDatoPago(d.dato, d.compromiso.datosPago?.titular || d.compromiso.descripcion);
  if (await copiarTexto(d.valor)) {
    mostrarToast({ titulo: `Copiaste ${que}` });
    return;
  }
  mostrarToast({ titulo: 'No se pudo copiar', detalle: `Aquí está ${que}: ${d.valor}`, tono: 'alerta' });
}

function _verPlanSalida() {
  const overlay = document.getElementById('modal-plan-salida');
  if (!overlay) return;
  // GAS.15a (ADR 190): la hoja abre en la recomendación.
  setEstrategiaUI({ vistaPlan: 'recomendacion', alternativaActiva: null, extraOtro: false });
  // AVC.1c (ADR 169 D8): el aviso de avances seguidos lo pide desde Inicio, y
  // el plan se pinta en Por pagar. Se navega y se abre después del re-render
  // del `hashchange`, como `_verCompromisoEnPorPagar`; en escritorio el plan
  // vive en la página, así que se trae a la vista.
  // ADR 179 D1: el plan es de las deudas; en el teléfono va a su pestaña.
  if (_irAPorPagar('deudas')) {
    setTimeout(() => {
      renderSmart(_renderTodo, 'compromisos');
      _ubicarEstrategia();
      if (window.matchMedia?.(_MQ_MOVIL).matches === true) abrirModal(overlay);
      else document.getElementById('estrategia-pago')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 0);
    return;
  }
  _ubicarEstrategia();
  abrirModal(overlay);
}

/**
 * Cambia el chip activo de la lente (ADR 080 D6). Repinta solo la lista: el
 * hero, la estrategia y el lote hablan del mes completo y no del filtro, así
 * que un `_renderTodo()` los haría parpadear sin cambiar nada.
 *
 * @param {HTMLElement} el Elemento con `data-filtro`.
 */
function _filtrarPorPagar(el) {
  const id = el?.dataset?.filtro;
  if (!id || id === getFiltroPorPagar()) return;
  setFiltroPorPagar(id);
  renderListaCompromisos();
}

/**
 * Llegada prefiltrada desde otro dominio (ADR 080 D5, ampliada por la ficha 08).
 * La usan la tarjeta de crédito de Mis cuentas y cada fila del detalle del día
 * del Calendario, que dejó de tener acciones propias.
 *
 * El chip lo decide **este** dominio, no el emisor: el que llama sabe de qué
 * compromiso habla pero no de la taxonomía de esta lente, y hacerlo al revés
 * obligaría a cada emisor a saber que un fijo y una deuda se filtran distinto.
 * Un id que no existe cae en "todo": mejor la lista entera que una vacía.
 *
 * Pone el chip, navega si hace falta y trae la tarjeta a pantalla. El
 * `setTimeout` es el mismo apaño que usa `distribuir:abrir` en tesoreria: si
 * venimos de otra sección, el nodo al que hay que desplazarse no existe hasta
 * después del re-render del `hashchange`.
 *
 * `scrollIntoView` y no un cálculo de offset, igual que los chips de la casa
 * de Ahorro: el contenedor que hace scroll cambia entre móvil y escritorio y el
 * navegador ya sabe cuál es.
 *
 * @param {{ id?: string }} payload
 */
function _verCompromisoEnPorPagar({ id } = {}) {
  const compromiso = (S.compromisos ?? []).find(c => c.id === id);
  setFiltroPorPagar(compromiso?.tipo === 'fijo' ? 'fijo'
    : compromiso ? 'deuda'
    : 'todo');
  // GAS.9b (ADR 183 D2): en el teléfono, a la pestaña de su tipo: el fijo
  // en Fijos y la deuda (con su cuota) en Deudas.
  _irAPorPagar(compromiso && compromiso.tipo !== 'fijo' ? 'deudas' : 'fijos');
  setTimeout(() => {
    renderSmart(_renderTodo, 'compromisos');
    if (!id) return;
    // En el teléfono, los fijos y las deudas van en su lista propia (ADR 277 y 283).
    const destino = document.querySelector(`#lista-compromisos .deuda-card[data-id="${CSS.escape(id)}"]`)
      ?? document.querySelector(`#sec-compromisos [data-action="fijo-ver"][data-id="${CSS.escape(id)}"]`)?.closest('li, section')
      ?? document.querySelector(`#lista-compromisos .deu-lista [data-id="${CSS.escape(id)}"]`)?.closest('li');
    if (!destino) return;
    destino.scrollIntoView({ behavior: 'smooth', block: 'center' });
    // N7 (ADR 116 D1): con 20 filas a la vista nada decía cuál era la pedida.
    // El destello va cuando la tarjeta ya llegó: antes se gastaba en camino.
    let marcada = false;
    const marcar = () => { if (!marcada) { marcada = true; resaltarFilaNueva(destino, 'compromisos'); } };
    window.addEventListener('scrollend', marcar, { once: true });
    setTimeout(marcar, 450);
  }, 0);
}

/**
 * Los dos renders reactivos del dominio, con identidad estable para que el
 * coalescer de PERF.6 los deduplique: una acción que paga varios compromisos
 * de una vez emite `compromisos` y `gastos` varias veces en el mismo tick.
 */
function _renderSeccionReactivo() {
  renderBannerProposito('compromisos', S.compromisos.length > 0);
  renderSmart(_renderTodo, 'compromisos');
}

function _renderDashboardReactivo() {
  renderSmart(_renderDashboardPanels, 'dash');
}

/**
 * Ajusta el saldo de una cuenta en `delta` (positivo suma, negativo descuenta).
 * No-op si la cuenta no existe. Espejo del helper de ingresos puntuales
 * (NAV.A1, `tesoreria/acciones/ingresos.js`): D.14 reutiliza el mismo patrón
 * para acreditar/revertir la cuenta de origen de una deuda.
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

// ── HANDLERS DE ACCIÓN ───────────────────────────────────────────

/**
 * FORM.1b (ADR 042 D4): monta el form de deuda en el modal y cablea sus
 * listeners locales. Único punto de entrada para las tres formas de llegar
 * al form (crear con el tipo por defecto, cambiar de tipo con el segmented,
 * editar): evita triplicar el wiring.
 * @param {HTMLElement} overlay - el modal-overlay ya resuelto.
 * @param {'deuda-entidad'|'deuda-personal'} tipo
 * @param {import('../../core/state.js').Compromiso|null} [deuda] - modo edición si se pasa.
 */
function _mostrarFormDeuda(overlay, tipo, deuda = null, { conTipo = false } = {}) {
  const body = overlay.querySelector('.modal__body');
  if (!body) return;

  // GAS.9d (ADR 183 D4): una tarjeta de crédito nace en Mis cuentas. Desde
  // Deudas el formulario no la ofrece (dice dónde se agrega); la abren "Agregar
  // cuenta" (`data-desde="cuentas"`) y la edición de una tarjeta que ya existe.
  const conTarjeta = deuda
    ? deuda.categoria === 'Tarjeta de crédito'
    : overlay.dataset.desde === 'cuentas';
  body.innerHTML = renderFormDeuda(tipo, deuda, { sinTarjeta: !conTarjeta, conTipo, tarjeta: conTarjeta });

  body.querySelector('#form-compromiso')?.addEventListener('submit', (e) => {
    e.preventDefault();
    _guardarCompromiso();
  });
  _wireDeudaLienzo(body);
  _wireIconoOtraCategoria(body);
  _wireCupoTarjeta(body);
  _wireCondicionesColapsable(body);
  _wireDatosPago(body.querySelector('#form-compromiso'), 'comp');
  // PA.1a: el débito automático sí aplica al editar (una deuda existente puede
  // pasar a debitarse sola, o dejar de hacerlo), a diferencia de la cuenta de
  // origen, que solo se fija al crear.
  wireToggleDebitoAutomatico(body, 'comp-debito');

  // El segmented y el foco inicial en descripción solo aplican al crear:
  // editar no permite cambiar el tipo (ver renderFormDeuda) ni necesita
  // acreditar cuenta de origen otra vez.
  if (!deuda) _wireToggleOrigen(body);

  // ADR 142 D5: elegir el tipo vuelve a pintar el formulario con la hoja
  // abierta; el armazón de preguntas sigue en la siguiente.
  if ('open' in overlay.dataset) prepararHojaTelefono(overlay);
}

/**
 * PAG.1 (ADR 175): "Para pagar" en el resumen del teléfono dice el dato
 * principal ("Llave · 300 123 4567"); sin dato, queda como ficha de "Agrega
 * si quieres". Se repinta al escribir y al cambiar el tipo de la llave.
 * @param {HTMLFormElement|null} form
 * @param {string} prefijo
 */
function _wireDatosPago(form, prefijo) {
  if (!form) return;
  const pintar = () => {
    const destino = form.querySelector(`#${prefijo}-pago-resumen`);
    if (!destino) return;
    const tipo = form.querySelector('[name="pagoLlaveTipo"]:checked')?.value ?? '';
    const llave = limpiarLlave(tipo, form.querySelector('[name="pagoLlaveValor"]')?.value);
    const dp = {
      llave: llave ? { tipo, valor: llave } : null,
      numeroCuenta: form.querySelector('[name="pagoNumeroCuenta"]')?.value.trim(),
      referencia: form.querySelector('[name="pagoReferencia"]')?.value.trim(),
    };
    const principal = datosDePago(dp)[0];
    // GAS.13c (ADR 188 D3): en el fijo la fila ya dice qué dato es.
    destino.textContent = !principal ? ''
      : prefijo === 'gfijo' && principal.dato === 'referencia' ? principal.valor
      : `${principal.rotulo} · ${textoLlave(principal.tipo, principal.valor)}`;
  };
  form.addEventListener('input', pintar);
  form.addEventListener('change', pintar);
  pintar();
}

/**
 * Pone lo guardado de "Para pagar" en el formulario del fijo (el de la deuda
 * lo trae de `renderFormDeuda`).
 * @param {HTMLFormElement} form
 * @param {import('../../core/state.js').DatosPago|null|undefined} dp
 */
function _prellenarDatosPago(form, dp) {
  if (!dp) return;
  const poner = (nombre, valor) => { const el = form.querySelector(`[name="${nombre}"]`); if (el) el.value = valor ?? ''; };
  poner('pagoTitular', dp.titular);
  poner('pagoLlaveValor', dp.llave?.valor);
  poner('pagoNumeroCuenta', dp.numeroCuenta);
  poner('pagoEntidad', dp.entidad);
  poner('pagoReferencia', dp.referencia);
  const radio = dp.llave ? form.querySelector(`[name="pagoLlaveTipo"][value="${CSS.escape(dp.llave.tipo)}"]`) : null;
  if (radio) radio.checked = true;
}

/**
 * DEU.1a (ADR 207 D2): la hoja dice qué deuda es ("Deuda con una entidad",
 * "Deuda con una persona"), con la teja de su tipo. `titulo` la reemplaza
 * donde todavía no se sabe o es otra cosa (editar, la tarjeta).
 * @param {HTMLElement} overlay
 * @param {'deuda-entidad'|'deuda-personal'} tipo
 * @param {string|null} [titulo]
 */
function _rotularHojaDeuda(overlay, tipo, titulo = null) {
  const t = overlay.querySelector('.modal__title');
  if (t) t.textContent = titulo ?? (tipo === 'deuda-personal' ? 'Deuda con una persona' : 'Deuda con una entidad');
  overlay.querySelector('.modal__teja use')?.setAttribute('href', tipo === 'deuda-personal' ? '#i-personales' : '#i-deudas');
}

function _nuevoCompromiso() {
  const overlay = document.getElementById('modal-compromiso');
  if (!overlay) return;
  // Sin pista del tipo, la hoja pregunta "¿Con quién es?" y se llama como siempre.
  _rotularHojaDeuda(overlay, 'deuda-entidad', 'Nueva deuda');
  delete overlay.dataset.desde;
  // FORM.1b: arranca directo en el form (Entidad por defecto); el segmented
  // inline reemplaza el chooser de dos pasos.
  _mostrarFormDeuda(overlay, 'deuda-entidad');
  abrirModal(overlay);
}

async function _guardarCompromiso() {
  const form = document.getElementById('form-compromiso');
  if (!form) return;

  // GAS.15b (ADR 191): "Cómo pagas" va a los campos de siempre.
  const datos = datosDeFormaPago(Object.fromEntries(new FormData(form)));
  const errores = validarCompromiso(datos);

  if (errores.length > 0) {
    mostrarErroresForm(form, errores, undefined, () => validarCompromiso(datosDeFormaPago(Object.fromEntries(new FormData(form)))));
    return;
  }

  // Alerta: la cuota no cubre el interés mensual, la deuda no baja o crece.
  const alerta = detectarDeudaCreciente(datos);
  if (alerta) {
    const titulo  = alerta.deficit === 0
      ? 'La cuota solo cubre los intereses'
      : 'La cuota no alcanza para cubrir los intereses';
    const mensaje = alerta.deficit === 0
      ? `Con este pago de ${f(alerta.cuotaMensual)}, solo cubrirás los intereses del mes. El saldo de la deuda se quedará igual y nunca bajará mientras mantengas esta cuota. Para empezar a reducir lo que debes, necesitas aumentar el pago mensual. ¿Quieres registrarla de todas formas?`
      : `Con este pago de ${f(alerta.cuotaMensual)}, no cubres los intereses mensuales de ${f(alerta.interesMensual)}. El saldo crecerá ${f(alerta.deficit)} cada mes en lugar de bajar: mientras más tiempo pase, más deberás. Para que la deuda empiece a bajar, necesitas pagar al menos ${f(alerta.interesMensual)} al mes. ¿Quieres registrarla de todas formas?`;
    const ok = await confirmar({ titulo, mensaje, confirmarTexto: 'Registrar igual', peligroso: false });
    if (!ok) return;
  }

  const idEdit = form.dataset.id || null;

  if (idEdit) {
    const antes = S.compromisos.find(c => c.id === idEdit);
    const cambios = normalizarCompromiso(datos);
    // ADR 340: el formulario no muestra desde cuándo se paga la tarjeta: sigue igual, o desde hoy si no debía nada.
    if (cambios.categoria === 'Tarjeta de crédito') cambios.fechaInicio = tarjetaEnCero(antes) && cambios.saldoTotal > 0 ? hoy() : antes?.fechaInicio ?? null;
    editar('compromisos', idEdit, cambios);
  } else {
    const nuevo = normalizarCompromiso(datos);

    // D.14: si el usuario indicó que recibió el dinero en una cuenta, se
    // acredita el saldo total de la deuda a esa cuenta (espejo del ingreso
    // puntual, NAV.A1). `montoAcreditado` congela el monto acreditado para
    // poder revertirlo exacto si la deuda se elimina, sin depender de
    // abonos posteriores que ya modificaron saldoTotal.
    const cuentaOrigenId = (datos.recibioDinero === 'on' && datos.cuentaId) ? datos.cuentaId : null;
    if (cuentaOrigenId) {
      nuevo.cuentaOrigenId  = cuentaOrigenId;
      nuevo.montoAcreditado = nuevo.saldoTotal;
      _ajustarSaldoCuenta(cuentaOrigenId, nuevo.saldoTotal);
      updSaldo();
    }

    guardar('compromisos', nuevo);
  }

  const overlay = document.getElementById('modal-compromiso');
  if (overlay) cerrarModal(overlay);

  _renderTodo();
  announce(idEdit ? 'Deuda actualizada.' : 'Compromiso guardado correctamente.');
}

/** @param {HTMLElement} el */
function _editarCompromiso(el) {
  const id = el.dataset.id;
  if (!id) return;

  const comp = S.compromisos.find(c => c.id === id);
  if (!comp) return;

  const overlay = document.getElementById('modal-compromiso');
  if (!overlay) return;

  _rotularHojaDeuda(overlay, comp.tipo, 'Editar deuda');

  _mostrarFormDeuda(overlay, comp.tipo, comp);

  const formEl = overlay.querySelector('#form-compromiso');
  if (formEl) formEl.dataset.id = id;

  abrirModal(overlay);
  // GAS.20g (ADR 209 D13): desde la ficha de la deuda, el renglón tocado abre
  // su pregunta con el valor puesto, como en la ficha del fijo.
  abrirEnPaso(formEl, el.dataset.paso);
}

/**
 * GAS.15b (ADR 191), DEU.1 (ADR 207) y DEU.2 (ADR 208): lo que el formulario
 * de deuda mantiene al día mientras se responde. El papel (`_htmlPapelDeuda`)
 * escribe cada renglón: la teja, quién, qué es, la cifra y cómo se paga.
 * Con una entidad: "Otra" pregunta cuál y el nombre de la deuda sale del
 * tipo de crédito y la entidad ("Libre inversión Davivienda") mientras no se
 * haya escrito otro. Con una persona: lo que pide la forma de pagar elegida
 * (la cuota y su día, o la fecha), con los campos de siempre, "Te cobra
 * interés" y la fecha del préstamo.
 * @param {HTMLElement} body - contenedor del form ya inyectado.
 */
function _wireDeudaLienzo(body) {
  const form = body.querySelector('#form-compromiso');
  if (!form) return;
  const tipo = form.querySelector('input[name="tipo"]')?.value;
  const saldo = form.querySelector('#comp-saldo');
  const cuota = form.querySelector('#comp-cuota');
  const dia = form.querySelector('#comp-dia');
  const decir = (sel, t) => { const el = form.querySelector(sel); if (el) el.textContent = t; };
  const marcada = (name) => form.querySelector(`input[name="${name}"]:checked`)?.value ?? '';
  // Un renglón del papel: su contenido (sin volver a pintarlo si no cambió)
  // y el nombre que lo dice para quien no lo ve.
  const renglon = (sel, html, nombre) => {
    const el = form.querySelector(sel);
    if (!el) return;
    if (el.innerHTML !== html) el.innerHTML = html;
    if (nombre) el.setAttribute('aria-label', nombre);
  };
  const dicho = (k, v) => (v ? `${k}: ${v}. Cambiar` : `${k}: sin responder`);
  const pintarCifra = (k) => {
    const n = desdeMiles(saldo?.value) ?? 0;
    renglon('#comp-papel-saldo', htmlCifraPapel(k, n), dicho(k, n > 0 ? f(n) : ''));
  };
  const diaTxt = (d) => (d >= 31 ? 'el último día de cada mes' : `el ${d} de cada mes`);

  if (tipo === 'deuda-entidad') {
    const desc = form.querySelector('#comp-descripcion');
    const otra = form.querySelector('#comp-entidad-otra');
    const bloqueOtra = form.querySelector('#grupo-comp-entidad-otra');
    const pintar = (e) => {
      const cat = marcada('categoria');
      const ent = marcada('entidad');
      const esOtra = ent === 'otra';
      // DEU.2 (ADR 208 D3): "Otra" pregunta cuál.
      if (bloqueOtra) bloqueOtra.hidden = !esOtra;
      if (otra) otra.required = esOtra;
      const nombreEnt = esOtra ? (otra?.value.trim() ?? '') : ent;
      // Cambiar el crédito o la entidad vuelve a nombrar la deuda.
      if (e?.target && desc && (e.target.name === 'categoria' || e.target.name === 'entidad' || e.target === otra)) desc.dataset.auto = '';
      if (desc && 'auto' in desc.dataset) desc.value = nombreEnt ? nombreDeudaEntidad(cat, nombreEnt) : '';
      const corto = ENTIDADES_DEUDA.find(([id]) => id === ent)?.[1] ?? nombreEnt;
      const que = cat ? etiquetaCategoriaDeuda(cat) : '';
      let enCero = false;
      renglon('#comp-papel-teja', htmlTejaPapelDeuda({ tipo, entidad: nombreEnt }));
      renglon('#comp-papel-entidad', htmlRenglonPapel('Entidad', corto), dicho('Entidad', corto));
      renglon('#comp-papel-credito', htmlRenglonPapel('Tipo de crédito', que), dicho('Tipo de crédito', que));
      if (form.querySelector('#comp-papel-tarjeta')) {
        // MCD.1e (ADR 210 D7): la tarjeta dibujada con su cupo y, bajo lo que
        // debes, cuánto te queda o en cuánto pasaste el cupo.
        const cupo = desdeMiles(form.querySelector('#comp-cupo')?.value) ?? 0;
        const n = desdeMiles(saldo?.value) ?? 0;
        renglon('#comp-papel-tarjeta', htmlTarjetaPapel({ logo: htmlTejaPapelDeuda({ tipo, entidad: nombreEnt }), banco: corto || 'Tu banco', cupo: cupo > 0 ? f(cupo) : '' }),
          dicho('Cupo', cupo > 0 ? `${corto}, ${f(cupo)}` : ''));
        const pasa = cupo > 0 && n > cupo;
        const medidor = cupo > 0 && n > 0 ? htmlMedidorPapel({
          pct: (n / cupo) * 100,
          leyenda: pasa ? `Pasaste el cupo por <strong>${f(n - cupo)}</strong>` : `Te queda disponible <strong>${f(cupo - n)}</strong>`,
          alerta: pasa,
        }) : '';
        // ADR 340: sin deber nada no hay un mínimo que preguntar; sale de lo que se compre.
        enCero = saldo?.value.trim() !== '' && n === 0;
        renglon('#comp-papel-saldo', `${htmlCifraPapel('Debes hoy', n, { cero: enCero })}${medidor}`, dicho('Debes hoy', n > 0 || enCero ? f(n) : ''));
        const bloqueCuota = form.querySelector('#grupo-comp-cuota');
        if (bloqueCuota) bloqueCuota.hidden = enCero;
        if (cuota) { cuota.required = !enCero; if (enCero) cuota.value = ''; }
        const pago = form.querySelector('#comp-papel-pago');
        if (pago) Object.assign(pago.dataset, enCero ? { preguntasIr: 'dia', papelFalta: 'qué día la pagas' } : { preguntasIr: 'cuota', papelFalta: 'cuánto pagas y qué día' });
      } else pintarCifra('Debes hoy');
      const c = desdeMiles(cuota?.value) ?? 0;
      const d = Number(dia?.value);
      if (enCero) renglon('#comp-papel-pago', htmlPagoPapel({ dia: d, soloDia: true }), dicho('La pagas', d ? diaTxt(d) : ''));
      else renglon('#comp-papel-pago', htmlPagoPapel({ cuota: c, dia: d }),
        dicho('Cuota', c > 0 && d ? `${f(c)} ${diaTxt(d)}` : c > 0 ? f(c) : ''));
    };
    form.addEventListener('change', pintar);
    form.addEventListener('input', pintar);
    pintar();
    return;
  }

  // Con una persona.
  const nombre = form.querySelector('#comp-descripcion');
  const fechaUnica = form.querySelector('#comp-fecha-unica');
  const fechaInicio = form.querySelector('#comp-fecha-inicio');
  const frecuencia = form.querySelector('#comp-frecuencia');
  const cobra = form.querySelector('#comp-cobra-interes');
  const ayudaInteres = form.querySelector('#comp-cobra-interes-ayuda');
  const tasa = form.querySelector('#comp-tasa');
  const prestamo = form.querySelector('#comp-fecha-prestamo');
  const pintar = () => {
    const n = nombre?.value.trim() ?? '';
    const cat = marcada('categoria');
    const relacion = cat ? etiquetaCategoriaDeuda(cat) : '';
    renglon('#comp-papel-teja', htmlTejaPapelDeuda({ tipo, nombre: n }));
    renglon('#comp-papel-nombre', htmlRenglonPapel('A quién le debes', n), dicho('A quién le debes', n));
    renglon('#comp-papel-relacion', htmlRenglonPapel('Quién es para ti', relacion), dicho('Quién es para ti', relacion));
    pintarCifra('Le debes');
    // DEU.2 (ADR 208 D6): lo que pide cada forma de pagar es su pregunta.
    const forma = marcada('formaPago');
    const mostrar = (sel, on) => { const b = form.querySelector(sel); if (b) b.hidden = !on; };
    mostrar('#grupo-comp-cuota', forma === 'cuota');
    mostrar('#grupo-comp-dia', forma === 'cuota');
    mostrar('#grupo-comp-fecha', forma === 'fecha');
    if (cuota) cuota.required = forma === 'cuota';
    if (dia) dia.required = forma === 'cuota';
    if (fechaUnica) fechaUnica.required = forma === 'fecha';
    // La cuota, el día y la fecha de siempre; `datosDeFormaPago` deja el
    // resto como lo pide cada forma al guardar.
    if (fechaInicio) fechaInicio.value = forma === 'fecha' ? (fechaUnica?.value ?? '') : '';
    if (frecuencia) {
      if (forma === 'fecha') frecuencia.value = 'Única vez';
      else if (frecuencia.value === 'Única vez') frecuencia.value = 'Mensual';
    }
    const c = desdeMiles(cuota?.value) ?? 0;
    const d = Number(dia?.value);
    const leGa = forma === 'cuota' ? (c > 0 ? `${f(c)}${d ? ` ${diaTxt(d)}` : ''}` : '')
      : forma === 'fecha' ? (fechaUnica?.value ? `Todo el ${fechaLargaDeuda(fechaUnica.value, { conDia: true })}` : '')
        : forma === 'cuando' ? 'Cuando pueda' : '';
    renglon('#comp-papel-pago', htmlPagoPapel({ le: true, forma, cuota: c, dia: d, fecha: fechaUnica?.value ?? '' }), dicho('Le pagas', leGa));
    const grupoTasa = form.querySelector('#grupo-comp-tasa-valor');
    if (grupoTasa && cobra) grupoTasa.hidden = !cobra.checked;
    if (cobra && !cobra.checked && tasa) tasa.value = '';
    // "Te cobra interés" dice la tasa ("2 % al mes") en el papel.
    const t = String(tasa?.value ?? '').trim().replace('.', ',');
    decir('#comp-interes-resumen', cobra?.checked ? (t ? `${t} % al mes` : 'Sí') : '');
    // DEU.1c (ADR 207 D10): lo que suelen cobrar los prestamistas, solo a quien eligió Prestamista.
    if (ayudaInteres) ayudaInteres.hidden = cat !== 'Prestamista particular';
    decir('#comp-prestamo-resumen', fechaLargaDeuda(prestamo?.value, { hoyPrimero: true }));
  };
  // DEU.1c (ADR 207 D9): la fecha única, en el calendario de Finko a la vista.
  // DEU.2: elegirla sigue a lo que falta, como elegir un día.
  const calendario = form.querySelector('#comp-calendario');
  // ENT.5 (ADR 218 D10): es un pago por venir; lo que ya pasó se apaga.
  montarCalendario(calendario, {
    valor: fechaUnica?.value ?? '',
    futura: true,
    alElegir: (iso) => {
      if (!fechaUnica) return;
      fechaUnica.value = iso;
      fechaUnica.dispatchEvent(new Event('input', { bubbles: true }));
      calendario?.dispatchEvent(new CustomEvent('preguntas:elegido', { bubbles: true }));
    },
  });
  form.addEventListener('change', pintar);
  form.addEventListener('input', pintar);
  pintar();
}

/**
 * CAT.2d: el picker de ícono solo tiene sentido con la categoría 'Otra'
 * (entidad) / 'Otro' (personal); se revela/oculta el grupo al cambiar el
 * chip elegido. El form se re-renderiza completo en cada apertura (como
 * Gastos y Apartados, no como Metas): no hace falta `resetIconoPicker`.
 * @param {HTMLElement} body - contenedor del form ya inyectado.
 */
function _wireIconoOtraCategoria(body) {
  const form   = body.querySelector('#form-compromiso');
  const grupo  = body.querySelector('#grupo-comp-icono');
  const picker = body.querySelector('[data-icono-picker="comp-icono"]');
  if (!form || !grupo || !picker) return;

  const esEntidad     = form.querySelector('input[name="tipo"]')?.value === 'deuda-entidad';
  const categoriaOtra = esEntidad ? 'Otra' : 'Otro';

  const aplicar = (valor) => { grupo.hidden = valor !== categoriaOtra; };
  form.addEventListener('change', (e) => {
    if (e.target.name === 'categoria') aplicar(e.target.value);
  });
  aplicar(form.querySelector('input[name="categoria"]:checked')?.value ?? null); // estado inicial (ej. edición de una deuda ya guardada como 'Otra')
  wireIconoPicker(picker);
}

/**
 * MC.16a (ADR 051 D1): el campo `cupoTotal` solo tiene sentido con categoría
 * 'Tarjeta de crédito' (entidad). Se revela/oculta al cambiar el chip, mismo
 * patrón que `_wireIconoOtraCategoria`.
 * @param {HTMLElement} body - contenedor del form ya inyectado.
 */
function _wireCupoTarjeta(body) {
  const form  = body.querySelector('#form-compromiso');
  const grupo = body.querySelector('#grupo-comp-cupo');
  if (!form || !grupo) return;
  if (form.querySelector('input[name="tipo"]')?.value !== 'deuda-entidad') return;

  // El corte y la cuota de manejo (ADR 372) son de la tarjeta, como el cupo.
  const grupos = [grupo, ...form.querySelectorAll('[data-solo-tarjeta]')];
  const aplicar = (valor) => { for (const g of grupos) g.hidden = valor !== 'Tarjeta de crédito'; };
  form.addEventListener('change', (e) => {
    if (e.target.name === 'categoria') aplicar(e.target.value);
  });
  aplicar(form.querySelector('input[name="categoria"]:checked')?.value ?? null); // estado inicial (ej. edición de una tarjeta existente)
}

/**
 * FORM.1b (ADR 042 D4): despliega/colapsa "Condiciones del crédito" (tasa).
 * Frecuencia y día de pago quedan fuera del colapsable a propósito (ver
 * renderFormDeuda): son obligatorios y el día no tiene un valor por defecto
 * seguro para ocultar.
 * @param {HTMLElement} body - contenedor del form ya inyectado.
 */
/**
 * ENT.2 y ENT.4 (ADR 218 D6): una tasa E.A. de una entidad bajo 1 % pone su
 * grupo en ámbar y el aviso ofrece "Usar 28 %" o "Dejar 0,28 %". Nunca
 * corrige solo; "Dejar" respeta lo escrito hasta que cambie.
 * @param {HTMLInputElement} tasa
 * @param {HTMLElement} baja `.aviso-tasa-baja`
 * @param {string} tipo El tipo de deuda (`deuda-entidad` para el avance).
 */
function _vigilarTasaBaja(tasa, baja, tipo) {
  let dejada = null;
  const usar = baja.querySelector('[data-tasa-baja="usar"]');
  const dejar = baja.querySelector('[data-tasa-baja="dejar"]');
  const pintar = () => {
    const a = avisoTasaBaja({ tipo, tasa: tasa.value });
    const ver = Boolean(a) && tasa.value !== dejada;
    baja.hidden = !ver;
    tasa.closest('.form-group')?.classList.toggle('form-group--ambar', ver);
    if (!ver) return;
    baja.querySelector('.aviso-tasa-baja__t').textContent = a.texto;
    usar.textContent = `Usar ${a.propuesta} %`;
    usar.dataset.valor = a.valor;
    dejar.textContent = `Dejar ${a.escrita} %`;
  };
  tasa.addEventListener('input', pintar);
  baja.addEventListener('click', (e) => {
    const b = e.target.closest('[data-tasa-baja]');
    if (!b) return;
    if (b.dataset.tasaBaja === 'usar') {
      // En el teléfono la tasa se ve con coma; en escritorio puede ser un número.
      tasa.value = tasa.type === 'text' ? usar.dataset.valor.replace('.', ',') : usar.dataset.valor;
      tasa.dispatchEvent(new Event('input', { bubbles: true }));
      if (e.isTrusted) marcarCambios(tasa);
    } else {
      dejada = tasa.value;
      pintar();
    }
  });
}

function _wireCondicionesColapsable(body) {
  // ADR 142 D9: una tasa muy alta avisa en ámbar mientras se escribe; se
  // puede guardar igual.
  const tasa  = body.querySelector('#comp-tasa');
  const aviso = body.querySelector('#comp-tasa-aviso');
  const tipo  = body.querySelector('[name="tipo"]')?.value;
  // IND.2 (ADR 225 D4): también si pasa la tasa de usura vigente, solo con
  // la cifra oficial que llegó de la fuente.
  if (tasa && aviso) {
    const usura = usuraHoy()?.valor ?? null;
    const pintar = () => {
      const texto = avisoTasaAlta({ tipo, tasa: tasa.value, usura });
      aviso.textContent = texto ?? '';
      aviso.hidden = !texto;
    };
    tasa.addEventListener('input', pintar);
    pintar();
  }
  // ENT.2 (ADR 218 D6): 0,28 % E.A. es casi siempre 28 %.
  const baja = body.querySelector('#comp-tasa-baja');
  if (tasa && baja) _vigilarTasaBaja(tasa, baja, tipo);
  // ENT.2 (ADR 218 D5): el interés mensual dice cuánto es al año.
  const equivale = body.querySelector('#comp-tasa-equivale');
  if (tasa && equivale) {
    const pintar = () => {
      const n = Number(String(tasa.value).replace(',', '.'));
      const ver = Number.isFinite(n) && n > 0;
      equivale.hidden = !ver;
      if (ver) equivale.textContent = `Equivale a ${(Math.round(tasaMensualToEA(n / 100) * 1000) / 10).toLocaleString('es-CO', { maximumFractionDigits: 1 })} % efectivo anual`;
    };
    tasa.addEventListener('input', pintar);
    pintar();
  }
  const trigger = body.querySelector('.form-disclosure__trigger');
  const panel   = body.querySelector('.form-disclosure__panel');
  if (!trigger || !panel) return;
  trigger.addEventListener('click', () => {
    const abierto = trigger.getAttribute('aria-expanded') === 'true';
    trigger.setAttribute('aria-expanded', String(!abierto));
    panel.hidden = abierto;
  });
}

/**
 * D.14: conecta el checkbox "Recibí este dinero en una de mis cuentas" con
 * el selector de cuenta destino, que arranca oculto. No-op si el bloque no
 * se renderizó (modo edición o sin cuentas activas, ver `renderFormDeuda`).
 * @param {HTMLElement} body - contenedor del form ya inyectado.
 */
function _wireToggleOrigen(body) {
  const cb    = body.querySelector('#comp-recibio-dinero');
  const grupo = body.querySelector('#grupo-comp-cuenta-origen');
  if (!cb || !grupo) return;
  cb.addEventListener('change', () => { grupo.hidden = !cb.checked; });
}

/** @param {HTMLElement} el */
async function _eliminarCompromiso(el) {
  const id = el.dataset.id;
  if (!id) return;

  const compromiso = S.compromisos.find(c => c.id === id);
  if (!compromiso) return;

  const ok = await confirmar({
    titulo:         'Eliminar compromiso',
    mensaje:        `¿Quieres eliminar "${compromiso.descripcion}"? Esta acción no se puede deshacer.`,
    confirmarTexto: 'Eliminar',
    peligroso:      true,
  });
  if (!ok) return;

  // D.14: si esta deuda acreditó una cuenta al crearse, revertir ese crédito
  // (espejo de eliminar un ingreso puntual, NAV.A1).
  if (compromiso.cuentaOrigenId) {
    _ajustarSaldoCuenta(compromiso.cuentaOrigenId, -(compromiso.montoAcreditado ?? 0));
    updSaldo();
  }
  // AVC.1a (ADR 169, I3 del ADR 053): el dinero de los avances de la tarjeta
  // entró a sus cuentas; sin la tarjeta no queda fila que lo explique.
  const reversion = Object.entries(reversionAvancesAlBorrar(compromiso));
  for (const [cuentaId, delta] of reversion) _ajustarSaldoCuenta(cuentaId, delta);
  if (reversion.length) updSaldo();

  soltarLosDeAdentro(id);
  eliminar('compromisos', id);
  _renderTodo();
  announce(`Compromiso "${compromiso.descripcion}" eliminado.`);
}

// ── HANDLER DEL SEGMENTED ENTIDAD/PERSONAL (FORM.1b) ─────────────

/**
 * Cambia el tipo de deuda (Entidad/Personal) sin cerrar el modal: el
 * segmented vive inline al tope del form (ADR 042 D4), ya no hay un paso
 * de chooser aparte. Solo aparece al crear (ver renderFormDeuda).
 * @param {HTMLElement} el - botón con data-tipo
 */
function _elegirTipoDeuda(el) {
  const tipo = el.dataset.tipo;
  if (tipo !== 'deuda-entidad' && tipo !== 'deuda-personal') return;

  const overlay = document.getElementById('modal-compromiso');
  if (!overlay) return;

  _rotularHojaDeuda(overlay, tipo);
  _mostrarFormDeuda(overlay, tipo);
}

// ── CHOOSER "+ AGREGAR" (ficha 05, ADR 069) ──────────────────────

/**
 * "Por pagar" cubre tres tipos (fijo, deuda-entidad, deuda-personal) que no
 * caben en un solo formulario (un fijo no tiene tasa ni saldo total): en vez
 * de forzarlos dentro de `renderFormDeuda`, un solo botón de encabezado abre
 * esta hoja de tres chips y cada uno lleva a su propio modal ya existente
 * (FD6: un solo verbo, un solo botón de entrada).
 *
 * REV.1 (ADR 137 D1): el botón sabe dónde estás. Con el chip "Fijos" abre de
 * una vez el gasto fijo; con "Deudas", el formulario de deuda, que ya pregunta
 * entidad o personal. Con "Todo" o "Pagado" no hay pista: la hoja de siempre.
 */
/**
 * "Agregar" de Por pagar (y el botón central en Fijos y Deudas): DIC.3 (ADR
 * 243 D3) abre "Cuéntale a Finko" con la pista de la pestaña; "Escribir a
 * mano" vuelve aquí, a `_elegirTipoNuevoAMano`. Ningún dominio importa a
 * otro: la hoja llega por el bus.
 */
function _elegirTipoNuevo() {
  const filtro = filtroDeLente() ?? getFiltroPorPagar();
  const contexto = filtro === 'fijo' ? 'fijo' : filtro === 'deuda' ? 'deuda' : 'porpagar';
  EventBus.emit('dictado:abrir', { contexto, aMano: 'comp-elegir-tipo-nuevo-mano' });
}

function _elegirTipoNuevoAMano() {
  // ADR 179 D1: la pestaña (Fijos o Deudas) también es pista, como el chip.
  const filtro = filtroDeLente() ?? getFiltroPorPagar();
  if (filtro === 'fijo')  { _nuevoGastoFijo(); return; }
  if (filtro === 'deuda') {
    _nuevoCompromiso();
    return;
  }
  const overlay = document.getElementById('modal-compromiso-tipo');
  if (overlay) abrirModal(overlay);
}

/** @param {HTMLElement} el - chip con data-tipo dentro de la hoja de elección. */
function _elegirTipoNuevoIr(el) {
  const overlay = document.getElementById('modal-compromiso-tipo');
  if (overlay) cerrarModal(overlay);

  const tipo = el.dataset.tipo;
  if (tipo === 'fijo') _nuevoGastoFijo();
  else if (tipo === 'deuda-entidad' || tipo === 'deuda-personal') {
    const destino = document.getElementById('modal-compromiso');
    if (!destino) return;
    // GAS.9d (ADR 183 D4): la tarjeta llega de "Agregar cuenta" en Mis
    // cuentas, con su categoría puesta; es la única puerta que la crea.
    const tarjeta = el.dataset.desde === 'cuentas' && el.dataset.categoria === 'Tarjeta de crédito';
    if (tarjeta) destino.dataset.desde = 'cuentas';
    else delete destino.dataset.desde;
    _rotularHojaDeuda(destino, tipo, tarjeta ? 'Nueva tarjeta de crédito' : null);
    // GAS.15b (ADR 191): el tipo ya se eligió; no se vuelve a preguntar.
    _mostrarFormDeuda(destino, tipo, null, { conTipo: true });
    const categoria = el.dataset.categoria;
    const cat = categoria
      ? destino.querySelector(`#form-compromiso [name="categoria"][value="${CSS.escape(categoria)}"]`)
      : null;
    if (cat) {
      cat.checked = true;
      cat.dispatchEvent(new Event('change', { bubbles: true }));
    }
    abrirModal(destino);
  }
}

// ── HANDLERS DEL MODAL "GASTO FIJO" (ficha 05: mudado desde Agenda) ──

function _nuevoGastoFijo({ categoria = '', nombre = '', monto = 0, frecuencia = '', diaPago = 0, pendiente = false, marcaId = '' } = {}) {
  const overlay = document.getElementById('modal-gasto-fijo');
  if (!overlay) return;

  // Resetear modo edición y título.
  const titulo = overlay.querySelector('.modal__title');
  if (titulo) titulo.textContent = 'Nuevo gasto fijo';

  // Re-inyectamos el form en cada apertura para restablecer defaults.
  _inyectarFormGastoFijo();
  // GAS.7d (ADR 179 D4): un camino del vacío de Fijos llega con su
  // categoría ya elegida y, si la categoría es más amplia (Energía en
  // Servicios públicos), con su nombre.
  const form = document.getElementById('form-gasto-fijo');
  if (form && categoria) {
    const cat = form.querySelector(`[name="categoria"][value="${CSS.escape(categoria)}"]`);
    if (cat) cat.checked = true;
    cat?.dispatchEvent(new Event('change', { bubbles: true }));
  }
  const desc = form?.querySelector('[name="descripcion"]');
  if (desc && nombre) desc.value = nombre;
  // REC.1: un gasto que se repite llega con su valor, cada cuánto y el día
  // del último pago; el formulario guiado salta lo que ya va puesto.
  const campoMonto = form?.querySelector('[name="monto"]');
  if (campoMonto && Number(monto) > 0) campoMonto.value = miles(Math.round(Number(monto)));
  const campoFrec = form?.querySelector('[name="frecuencia"]');
  if (campoFrec && frecuencia) {
    campoFrec.value = frecuencia;
    const chip = form.querySelector(`[name="frecuenciaOpcion"][value="${CSS.escape(frecuencia)}"]`);
    if (chip) {
      chip.checked = true;
      chip.dispatchEvent(new Event('change', { bubbles: true }));
    } else campoFrec.dispatchEvent(new Event('change', { bubbles: true }));
  }
  const campoDia = form?.querySelector('[name="diaPago"]');
  if (campoDia && Number(diaPago) > 0) campoDia.value = String(diaPago);
  // DIC.3 (ADR 243 D2): lo dicho o leído abre en lo que falta o, con todo,
  // en la factura para revisarla casilla por casilla.
  if (form && pendiente) {
    form.dataset.preguntasInicio = 'pendiente';
    // La empresa dicha o leída ("Netflix", "EPM", "COMCEL" es Claro) queda
    // elegida en "¿Cuál plataforma?".
    const marca = marcaPorId(marcaId) ?? (nombre ? resolverMarca(nombre) : null);
    const radioMarca = marca ? form.querySelector(`fieldset:not([disabled]) [name="marcaId"][value="${CSS.escape(marca.id)}"]`) : null;
    if (radioMarca) {
      radioMarca.checked = true;
      radioMarca.dispatchEvent(new Event('change', { bubbles: true }));
    }
    // Con categoría, el campo es la nota: no repite la empresa ni la categoría.
    if (desc && (radioMarca || nombre.trim().toLowerCase() === String(categoria).toLowerCase())) desc.value = '';
  }
  abrirModal(overlay);
}

/**
 * DIC.3 (ADR 243 D2): el gasto fijo que se le contó a Finko o que salió de
 * una cuenta escaneada, con lo entendido puesto (`data-*` del botón).
 * @param {HTMLElement} el
 */
function _nuevoGastoFijoConDatos(el) {
  const d = el?.dataset ?? {};
  _nuevoGastoFijo({
    categoria: d.categoria ?? '', nombre: d.nombre ?? '', monto: Number(d.monto) || 0,
    frecuencia: d.frecuencia ?? '', diaPago: Number(d.diaPago) || 0, pendiente: true, marcaId: d.marca ?? '',
  });
  const form = document.querySelector('#modal-gasto-fijo #form-gasto-fijo');
  if (!form || !d.moneda) return;
  // Dicho en dólares o euros: queda en su moneda, con la tasa del día.
  form.querySelector('[name="montoOriginal"]').value = decimalCO(Number(d.original) || 0, 2);
  _ponerMonedaGastoFijo(form, d.moneda);
}

/**
 * DIC.3 (ADR 243 D2): la deuda que se le contó a Finko, con lo entendido
 * puesto: la entidad o la persona, el tipo, cuánto se debe, la cuota, su día
 * y las cuotas que faltan. Lo que no se dijo lo pregunta el formulario.
 * @param {HTMLElement} el
 */
function _nuevaDeudaConDatos(el) {
  const d = el?.dataset ?? {};
  const tipo = d.tipo === 'deuda-personal' ? 'deuda-personal' : 'deuda-entidad';
  const overlay = document.getElementById('modal-compromiso');
  if (!overlay) return;
  delete overlay.dataset.desde;
  _rotularHojaDeuda(overlay, tipo, null);
  _mostrarFormDeuda(overlay, tipo, null, { conTipo: true });
  const form = overlay.querySelector('#form-compromiso');
  if (form) {
    const poner = (nombre, valor) => {
      if (valor === undefined || valor === null || valor === '') return;
      const radio = [...form.querySelectorAll(`input[type="radio"][name="${nombre}"]`)].find(r => r.value === String(valor));
      const campo = radio ?? form.querySelector(`[name="${nombre}"]:not([type="radio"])`);
      if (!campo) return;
      if (radio) radio.checked = true;
      else campo.value = String(valor);
      campo.dispatchEvent(new Event('input', { bubbles: true }));
      campo.dispatchEvent(new Event('change', { bubbles: true }));
    };
    const pesos = v => (Number(v) > 0 ? miles(Math.round(Number(v))) : '');
    if (tipo === 'deuda-entidad') {
      poner('entidad', d.entidad);
      poner('entidadOtra', d.entidadOtra);
    } else {
      poner('descripcion', d.nombre);
      // ADR 253 D2: lo dicho trae la forma ("Cuando pueda" sin cuota ni día).
      poner('formaPago', d.forma === 'cuando' || d.forma === 'cuota' ? d.forma
        : (Number(d.cuota) > 0 || Number(d.diaPago) > 0 ? 'cuota' : ''));
    }
    poner('categoria', d.categoria);
    poner('saldoTotal', pesos(d.saldo));
    poner('cuotaMensual', pesos(d.cuota));
    poner('diaPago', Number(d.diaPago) > 0 ? String(d.diaPago) : '');
    poner('cuotasRestantes', Number(d.cuotas) > 0 ? String(d.cuotas) : '');
    form.dataset.preguntasInicio = 'pendiente';
  }
  abrirModal(overlay);
}

/**
 * Abre el modal de gasto fijo en modo edición con los datos del compromiso pre-rellenados.
 * @param {HTMLElement} el - botón con data-id del compromiso.
 */
function _editarGastoFijo(el) {
  const id = el.dataset.id;
  if (!id) return;

  const comp = S.compromisos.find(c => c.id === id);
  if (!comp) return;

  const overlay = document.getElementById('modal-gasto-fijo');
  if (!overlay) return;

  const titulo = overlay.querySelector('.modal__title');
  if (titulo) titulo.textContent = 'Editar gasto fijo';

  _inyectarFormGastoFijo(comp);
  abrirModal(overlay);
  // GAS.15g (ADR 194 D3): desde la ficha del fijo, el dato tocado abre su
  // pregunta, que vuelve a la factura al seguir (como tocarlo en ella).
  abrirEnPaso(document.getElementById('form-gasto-fijo'), el.dataset.paso);
}

/**
 * (Re)Inyecta el form de gasto fijo en el modal.
 * Si se pasa `compromiso`, pre-rellena los campos y activa el modo edición
 * guardando el id en `form.dataset.id`.
 * @param {object|null} [compromiso]
 */
function _inyectarFormGastoFijo(compromiso = null) {
  const body = document.getElementById('modal-gasto-fijo-body');
  if (!body) return;

  body.innerHTML = renderFormGastoFijo({ categoriaActual: compromiso?.categoria ?? '' });

  const form = body.querySelector('#form-gasto-fijo');
  if (!form) return;

  // Modo edición: pre-rellenar campos y guardar id. En el teléfono abre en
  // el resumen de las preguntas (ADR 142 D5).
  if (compromiso) {
    form.dataset.id = compromiso.id;
    // ORI.1d: el puente a Deudas es para crear; editar un fijo no lo cambia de lugar.
    form.querySelector('.gfijo-puente')?.remove();
    form.dataset.preguntas = 'Tu gasto fijo';
    form.dataset.preguntasInicio = 'resumen';
    const f_desc = form.querySelector('[name="descripcion"]');
    const f_monto = form.querySelector('[name="monto"]');
    const f_frec = form.querySelector('[name="frecuencia"]');
    const f_dia = form.querySelector('[name="diaPago"]');
    const f_btn = form.querySelector('[type="submit"]');
    const categoria = compromiso.categoria ?? '';
    const nombreAuto = categoria
      && (esCategoriaAgenda(categoria) || _personalizadasFijo().some(c => c.nombre === categoria));
    // FORM.1c: la categoría es un chip de radio, no un select; se marca el
    // que corresponda (si `categoria` no está en el catálogo, ninguno queda
    // marcado, igual que antes con un <select> sin esa opción).
    const f_cat = form.querySelector(`[name="categoria"][value="${CSS.escape(categoria)}"]`);
    if (f_cat) f_cat.checked = true;
    // SUS.1a (ADR 146 D4): la plataforma guardada; un fijo de antes de v51
    // propone la que su nombre o su nota ya mencionan (si es de su
    // categoría), y queda guardada solo si el usuario guarda.
    if (nombreAuto) {
      const sugerida = marcaDePago(compromiso)?.id;
      const marcaId = marcaEnCategoriaAgenda(sugerida, categoria) ? sugerida : null;
      const f_marca = marcaId
        ? form.querySelector(`[data-plataforma-grupo="${CSS.escape(categoria)}"] [name="marcaId"][value="${CSS.escape(marcaId)}"]`)
        : null;
      if (f_marca) f_marca.checked = true;
    }
    // AG.4: con categoría de nombre automático, el campo de texto muestra la
    // nota (no la descripción, que ya es la categoría); si no, la descripción.
    if (f_desc) f_desc.value = nombreAuto ? (compromiso.nota ?? '') : (compromiso.descripcion ?? '');
    if (f_monto) f_monto.value = miles(compromiso.monto);
    if (f_frec) f_frec.value = compromiso.frecuencia ?? 'Mensual';
    // REV.2b (ADR 141 D2): el chip de la frecuencia guardada, u "Otra" con
    // el desplegable a la vista si no es una de las tres de chip.
    const frecuencia = f_frec?.value ?? 'Mensual';
    const opcion = FRECUENCIAS_CHIP_FIJO.includes(frecuencia) ? frecuencia : FRECUENCIA_OTRA_FIJO;
    const f_opcion = form.querySelector(`[name="frecuenciaOpcion"][value="${CSS.escape(opcion)}"]`);
    if (f_opcion) f_opcion.checked = true;
    if (f_dia) f_dia.value = compromiso.diaPago ?? '';
    // GAS.12d (ADR 187 D4): la fecha del primer pago, si la tiene.
    const f_inicio = form.querySelector('[name="fechaInicio"]');
    if (f_inicio) f_inicio.value = compromiso.fechaInicio ?? '';
    // GAS.15i (ADR 195 D5): el día de la semana de un semanal es el de su
    // ancla (el día de pago en el mes de su primer pago o de su alta).
    form.dataset.anclaSemana = compromiso.frecuencia === 'Semanal' ? _anclaSemanal(compromiso) : '';
    if (f_btn) f_btn.textContent = 'Actualizar gasto fijo';
    // MON.1: la moneda, el valor y la tasa que tenía, si es en otra moneda.
    if (esFijoEnOtraMoneda(compromiso)) {
      form.querySelector('[name="montoOriginal"]').value = decimalCO(compromiso.montoOriginal, infoMoneda(compromiso.moneda).decimales);
      form.querySelector('[name="tasaCambio"]').value = decimalCO(compromiso.tasaCambio, 4);
      form.querySelector('[name="tasaFecha"]').value = compromiso.tasaFecha ?? '';
      form.querySelector('[name="tasaFuente"]').value = compromiso.tasaFuente ?? '';
      form.querySelector('[name="tasaIndirecta"]').value = String(compromiso.tasaIndirecta === true);
      form.dataset.tasaEscrita = compromiso.moneda;
      _ponerMonedaGastoFijo(form, compromiso.moneda, { ir: false });
    }

    // PA.1a: el débito automático y su cuenta, si el compromiso ya los tenía.
    // El bloque no existe cuando no hay cuentas activas (ver
    // `renderBloqueDebitoAutomatico`), por eso todo es opcional-safe.
    if (compromiso.debitoAutomatico === true) {
      const check = form.querySelector('#gfijo-debito-check');
      if (check) check.checked = true;
      const cuenta = compromiso.cuentaDebitoId
        ? form.querySelector(`[name="cuentaDebitoId"][value="${CSS.escape(compromiso.cuentaDebitoId)}"]`)
        : null;
      if (cuenta) cuenta.checked = true;
    }
  }

  wireToggleDebitoAutomatico(form, 'gfijo-debito');
  _wireMasOpcionesGastoFijo(form);
  // GF.2 (ADR 177 D4): en el teléfono, "Crea tu categoría" no sigue sin nombre
  // ni ícono (el armazón mira los `required` del bloque).
  const iconoNueva = form.querySelector('#gfijo-categoria-nueva-icono');
  if (iconoNueva) iconoNueva.required = true;

  _syncCategoriaGastoFijo(form);
  _pintarDatoPagoFijo(form);
  _syncFrecuenciaGastoFijo(form);
  // PAG.1: a dónde se paga, guardado.
  if (compromiso) _prellenarDatosPago(form, compromiso.datosPago);
  _wireDatosPago(form, 'gfijo');
  // Al editar, "Más opciones" se abre si guarda algo: una nota escrita, el
  // débito automático o a dónde se paga. Lo que se guardó no se esconde.
  if (compromiso && (form.querySelector('#gfijo-ranura-nota [name="descripcion"]')?.value
      || compromiso.debitoAutomatico === true || compromiso.datosPago)) {
    _abrirMasOpcionesGastoFijo(form, true);
  }
  _syncMonedaGastoFijo(form);
  _actualizarBannerGastoFijo(form);
  _pintarContextoGastoFijo(form);
  _pintarPapelFijo(form);
  // FORM.1c: la categoría son chips-radio; un listener delegado de `change`
  // en el form cubre cualquiera de ellos (mismo patrón de Gastos/Deuda,
  // ADR 042). El banner se recalcula con cualquier `input` del form (tipeo
  // del día, cambio de frecuencia): más barato que filtrar por campo.
  form.addEventListener('change', (e) => {
    // GF.2 (ADR 177 D3): en el teléfono la empresa es su propia pantalla; ya
    // no hace falta traerla a la vista al elegir la categoría.
    if (e.target.name === 'categoria') { _syncCategoriaGastoFijo(form); _pintarDatoPagoFijo(form); }
    if (e.target.name === 'categoria' || e.target.name === 'marcaId') _syncSinEmpresaGastoFijo(form);
    if (e.target.name === 'marcaId') _rotularQueEsGastoFijo(form);
    // GAS.10f (ADR 185 D7): un chip de "Otra" escribe la frecuencia.
    if (e.target.name === 'frecuenciaOtra') {
      const select = form.querySelector('[name="frecuencia"]');
      if (select) {
        select.value = e.target.value;
        select.dispatchEvent(new Event('change'));
      }
      _actualizarBannerGastoFijo(form);
    }
    if (e.target.name === 'frecuenciaOpcion') {
      _syncFrecuenciaGastoFijo(form);
      // `input` corre antes que `change`: el banner se rehace con el valor nuevo.
      _actualizarBannerGastoFijo(form);
    }
    // GF.3: el desplegable de Finko (teléfono, frecuencia "Otra") despacha
    // solo `change`; sin esto, el aviso y el resumen decían la de antes.
    if (e.target.name === 'frecuencia') _actualizarBannerGastoFijo(form);
    // GAS.12d (ADR 187 D4): el día de pago es el de la fecha del primer pago.
    // En el teléfono se toca ese día de la rejilla: queda marcado y sigue,
    // como elegirlo (GF.3); en escritorio se escribe en el campo.
    if (e.target.name === 'fechaInicio') {
      const dia = Number(String(e.target.value).slice(8, 10));
      const f_dia = form.querySelector('[name="diaPago"]');
      const enRejilla = dia ? form.querySelector(`[data-control="dia"] [data-dia="${dia}"]:not(.dia--ancho)`) : null;
      if (enRejilla) enRejilla.click();
      else if (dia && f_dia) f_dia.value = String(dia);
      _actualizarBannerGastoFijo(form);
    }
    // GAS.15i (ADR 195 D5): el día de la semana fija el primer pago en la
    // próxima fecha que cae ese día (hoy incluido); su día del mes es el de
    // pago, como en el semanal de siempre (GAS.11c).
    if (e.target.name === 'diaSemana') {
      const f_inicio = form.querySelector('[name="fechaInicio"]');
      if (f_inicio) {
        f_inicio.value = _proximoDiaSemana(Number(e.target.value));
        f_inicio.dispatchEvent(new Event('change', { bubbles: true }));
        refrescarCampoFinko(f_inicio);
      }
    }
    _syncCuandoGastoFijo(form);
    _pintarContextoGastoFijo(form);
    _pintarPapelFijo(form);
    // GAS.20b (ADR 209 D7): en el papel, la fecha de "Una sola vez" es elegir.
    if (e.target.name === 'fechaInicio' && form.querySelector('[name="frecuencia"]')?.value === 'Única vez') {
      e.target.dispatchEvent(new CustomEvent('preguntas:elegido', { bubbles: true }));
    }
  });
  form.addEventListener('input', (e) => {
    // MON.1: una tasa escrita es de la persona y de hoy.
    if (e.target.name === 'tasaCambio') {
      form.dataset.tasaEscrita = form.querySelector('[name="moneda"]')?.value ?? '';
      form.querySelector('[name="tasaFecha"]').value = hoy();
      form.querySelector('[name="tasaFuente"]').value = 'usuario';
      form.querySelector('[name="tasaIndirecta"]').value = 'false';
    }
    if (e.target.name === 'montoOriginal' || e.target.name === 'tasaCambio') _syncMonedaGastoFijo(form);
    _actualizarBannerGastoFijo(form);
    if (e.target.name === 'categoriaNuevaNombre' || e.target.name === 'nombreServicio') _rotularQueEsGastoFijo(form);
    if (e.target.name === 'nombreServicio') _pintarTejaSinEmpresa(form);
    _pintarContextoGastoFijo(form);
    _pintarPapelFijo(form);
  });
  wireIconoPicker(form.querySelector('[data-icono-picker="gfijo-categoria-nueva-icono"]'), {
    onSeleccionar: () => { _rotularQueEsGastoFijo(form); _pintarContextoGastoFijo(form); _pintarPapelFijo(form); },
  });
  form.addEventListener('preguntas:ir', () => _pintarPapelFijo(form));
  // MON.1: "¿Te lo cobran en otra moneda?", "Es en pesos", "Cambiar la
  // tasa" y elegir la moneda.
  form.addEventListener('click', (e) => {
    const b = e.target.closest('[data-moneda]');
    if (b) {
      const elegida = form.querySelector('[name="moneda"]')?.value;
      _ponerMonedaGastoFijo(form, b.dataset.moneda === 'COP' ? MONEDA_BASE : (elegida && elegida !== MONEDA_BASE ? elegida : 'USD'));
      return;
    }
    if (e.target.closest('[data-cambiar-tasa]')) {
      const grupo = form.querySelector('#gfijo-tasa-grupo');
      if (grupo) grupo.hidden = false;
      form.querySelector('[name="tasaCambio"]')?.focus();
    }
  });
  form.querySelector('[name="moneda"]')?.addEventListener('change', (e) => {
    delete form.dataset.tasaEscrita;
    const grupo = form.querySelector('#gfijo-tasa-grupo');
    if (grupo) grupo.hidden = true;
    _ponerMonedaGastoFijo(form, e.target.value, { ir: false });
  });

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    _guardarGastoFijo();
  });
}

/**
 * MON.1 (ADR 222): pesos u otra moneda. "¿Te lo cobran en otra moneda?"
 * muestra "¿Cuánto te cobran?" con el dólar elegido; "Es en pesos" vuelve.
 * En el teléfono, lleva a la pregunta que va.
 * @param {HTMLFormElement} form
 * @param {string} moneda 'COP' o un código ISO.
 * @param {{ ir?: boolean }} [opciones]
 */
function _ponerMonedaGastoFijo(form, moneda, { ir = true } = {}) {
  const otra = moneda !== MONEDA_BASE;
  const select = form.querySelector('[name="moneda"]');
  if (select) {
    if (otra && ![...select.options].some(o => o.value === moneda)) {
      const o = document.createElement('option');
      o.value = moneda;
      o.textContent = moneda;
      select.append(o);
    }
    select.value = moneda;
  }
  const bloqueMonto = form.querySelector('[data-pregunta-id="monto"]');
  const bloqueOtra = form.querySelector('#gfijo-otra');
  if (bloqueMonto) bloqueMonto.hidden = otra;
  if (bloqueOtra) bloqueOtra.hidden = !otra;
  if (otra) _tasaParaGastoFijo(form, moneda);
  _syncMonedaGastoFijo(form);
  _pintarPapelFijo(form);
  if (ir) irAPregunta(form, otra ? 'moneda' : 'monto');
}

/**
 * MON.1: pone la tasa guardada de la moneda elegida y, si toca, pide una al
 * día (sin bloquear: con lo que llegue se repinta). Una tasa que la persona
 * cambió a mano no se pisa.
 * @param {HTMLFormElement} form
 * @param {string} moneda
 */
function _tasaParaGastoFijo(form, moneda) {
  const poner = () => {
    if (form.querySelector('[name="moneda"]')?.value !== moneda || form.dataset.tasaEscrita === moneda) return;
    const cot = cotizacionDe(moneda);
    const campo = form.querySelector('[name="tasaCambio"]');
    if (campo) campo.value = cot ? decimalCO(cot.tasa, 4) : '';
    form.querySelector('[name="tasaFecha"]').value = cot?.fecha ?? '';
    form.querySelector('[name="tasaFuente"]').value = cot?.fuente ?? '';
    form.querySelector('[name="tasaIndirecta"]').value = cot ? String(cot.indirecta === true) : '';
    _syncMonedaGastoFijo(form);
    _pintarPapelFijo(form);
  };
  poner();
  if (debeConsultarse(cotizacionDe(moneda))) {
    form.dataset.buscandoTasa = moneda;
    _syncMonedaGastoFijo(form);
    actualizarCotizaciones([moneda]).then(() => {
      if (form.dataset.buscandoTasa === moneda) delete form.dataset.buscandoTasa;
      poner();
      _syncMonedaGastoFijo(form);
    });
  }
  // El catálogo completo llega para la próxima vez que se abra el formulario.
  actualizarCatalogo();
}

/**
 * MON.1: con el valor y la tasa, "¿Cuánto pagas?" dice los pesos, el
 * resumen "USD 15,99 ≈ $56.048" y la cuenta, de dónde sale la tasa. Sin
 * tasa, abre su campo para escribirla. Sin los dos, no toca el monto.
 * @param {HTMLFormElement} form
 */
function _syncMonedaGastoFijo(form) {
  const moneda = form.querySelector('[name="moneda"]')?.value || MONEDA_BASE;
  const otra = moneda !== MONEDA_BASE;
  const original = leerDecimal(form.querySelector('[name="montoOriginal"]')?.value);
  const tasa = leerDecimal(form.querySelector('[name="tasaCambio"]')?.value) ?? 0;
  const pesos = otra ? pesosDe(original, tasa) : 0;
  const info = infoMoneda(moneda);
  const rotulo = form.querySelector('#gfijo-original-label');
  if (rotulo && otra) rotulo.textContent = `Valor en ${info.nombre.toLowerCase()} (${moneda})`;
  const rotuloTasa = form.querySelector('#gfijo-tasa-label');
  if (rotuloTasa && otra) rotuloTasa.textContent = `Un ${info.nombre.toLowerCase()} en pesos`;
  const resumen = form.querySelector('#gfijo-otra-resumen');
  if (resumen) resumen.textContent = pesos > 0 ? `${textoEnMoneda(original, moneda)} ≈ ${f(pesos)}` : '';
  // La tasa a la vista solo si hace falta (no hay) o si se pidió cambiarla.
  const grupoTasa = form.querySelector('#gfijo-tasa-grupo');
  if (grupoTasa && otra && !(tasa > 0)) grupoTasa.hidden = false;
  const cot = {
    tasa, fecha: form.querySelector('[name="tasaFecha"]')?.value,
    fuente: form.querySelector('[name="tasaFuente"]')?.value, indirecta: form.querySelector('[name="tasaIndirecta"]')?.value === 'true',
  };
  const cuenta = form.querySelector('#gfijo-otra-cuenta');
  if (cuenta && otra) {
    const origen = cot.fuente && cot.fuente !== 'usuario' ? textoCotizacion(cot) : '';
    const aviso = origen && estadoCotizacion(cot) === 'desactualizada' ? ' No se pudo actualizar: revísala.' : '';
    cuenta.textContent = !(tasa > 0)
      ? (form.dataset.buscandoTasa === moneda ? 'Buscando la tasa de hoy…' : 'Sin conexión y sin una tasa guardada: escribe a cuánto está.')
      : pesos > 0
        ? `${textoEnMoneda(original, moneda)} × ${textoTasa(tasa)} ≈ ${f(pesos)}.${origen ? ` ${origen}.` : ''}${aviso} Al pagarlo, escribes lo que de verdad te cobraron.`
        : `${origen ? `${origen}: ` : ''}${textoTasa(tasa)} por ${moneda}.${aviso}`;
  }
  const campo = form.querySelector('[name="monto"]');
  if (!campo || pesos <= 0) return;
  const valor = miles(pesos);
  if (campo.value === valor) return;
  campo.value = valor;
  campo.dispatchEvent(new Event('input', { bubbles: true }));
  refrescarCampoFinko(campo);
}

/**
 * FORM.1c (ADR 042 D5): recalcula el banner "Aparecerá cada X en tu
 * calendario el día N" leyendo la frecuencia y el día actuales del form.
 * @param {HTMLFormElement} form
 */
function _actualizarBannerGastoFijo(form) {
  const banner = form.querySelector('#gfijo-banner');
  if (!banner) return;
  const frecuencia = form.querySelector('[name="frecuencia"]')?.value ?? 'Mensual';
  const diaPago = form.querySelector('[name="diaPago"]')?.value ?? '';
  banner.textContent = textoBannerGastoFijo(frecuencia, diaPago);
  // GF.2 (ADR 177 D6): "Cada mes" en la fila del resumen del teléfono.
  const enResumen = form.querySelector('#gfijo-resumen-frecuencia');
  if (enResumen) enResumen.textContent = textoFrecuenciaGastoFijo(frecuencia);
  // GAS.15i (ADR 195 D6): "Se paga: El 24 de cada mes · próximo 24 nov" en
  // la factura (antes "Fecha de pago: El día 15", GAS.10f, y "desde el 15
  // de jul", GAS.12d).
  const dia = form.querySelector('#gfijo-resumen-dia');
  const inicio = form.querySelector('#gfijo-resumen-inicio');
  if (dia || inicio) {
    const sePaga = textoSePagaFijo(frecuencia, diaPago, _proximoPagoGastoFijo(form));
    if (dia) dia.textContent = sePaga.valor;
    if (inicio) inicio.textContent = sePaga.sub;
  }
}

/** Frecuencias que no piden el día del mes (GAS.15i, ADR 195 D5). */
const _SIN_DIA_DEL_MES = new Set(['Semanal', 'Diario', 'Única vez']);

/** 'YYYY-MM-DD' de una fecha local. */
const _isoLocal = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

/**
 * La próxima fecha (hoy incluido) que cae en ese día de la semana.
 * @param {number} n 0 domingo ... 6 sábado (`Date#getDay()`).
 * @param {string} [desdeISO]
 * @returns {string} 'YYYY-MM-DD'
 */
function _proximoDiaSemana(n, desdeISO = hoy()) {
  const [a, m, d] = desdeISO.split('-').map(Number);
  const fecha = new Date(a, m - 1, d);
  fecha.setDate(fecha.getDate() + ((((n - fecha.getDay()) % 7) + 7) % 7));
  return _isoLocal(fecha);
}

/**
 * El ancla de un semanal guardado: su día de pago en el mes de su primer
 * pago o, sin él, de su alta (leída en hora local), como lo cuenta
 * `ocurrenciasEnMes` (GAS.11c).
 * @param {import('../../core/state.js').Compromiso} c
 * @returns {string} 'YYYY-MM-DD' o ''.
 */
function _anclaSemanal(c) {
  const dia = Number(c.diaPago);
  const conInicio = /^\d{4}-\d{2}-\d{2}/.test(String(c.fechaInicio ?? ''));
  const base = conInicio ? new Date(`${String(c.fechaInicio).slice(0, 10)}T00:00:00`)
    : c.fechaCreacion ? new Date(c.fechaCreacion) : null;
  if (!base || Number.isNaN(base.getTime()) || !(dia >= 1 && dia <= 31)) return '';
  const ultimo = new Date(base.getFullYear(), base.getMonth() + 1, 0).getDate();
  return _isoLocal(new Date(base.getFullYear(), base.getMonth(), Math.min(dia, ultimo)));
}

/**
 * GAS.15i (ADR 195 D6): el próximo pago del fijo que se está escribiendo
 * (hoy incluido): el que dice la factura y la fila "Primer pago" vacía.
 * @param {HTMLFormElement} form
 * @returns {string} 'YYYY-MM-DD' o ''.
 */
function _proximoPagoGastoFijo(form) {
  const frecuencia = form.querySelector('[name="frecuencia"]')?.value || 'Mensual';
  const dia = Number(form.querySelector('[name="diaPago"]')?.value) || 0;
  const inicio = form.querySelector('[name="fechaInicio"]')?.value ?? '';
  const hoyIso = hoy();
  if (frecuencia === 'Única vez' && inicio) return inicio;
  if (!dia) return '';
  const desde = inicio > hoyIso ? inicio : hoyIso;
  const [a, m, d] = desde.split('-').map(Number);
  const fin = _isoLocal(new Date(a + 1, m - 1, d));
  const item = { tipo: 'fijo', frecuencia, diaPago: dia, fechaInicio: inicio || null, fechaCreacion: form.dataset.anclaSemana || hoyIso };
  return ocurrenciasEnRango(item, desde, fin)[0] ?? '';
}

/**
 * GAS.15i (ADR 195 D5): lo que pide "¿Cuándo lo pagas?" según cada cuánto:
 * los días del mes; en el semanal, "Qué día de la semana" (con el día de su
 * primer pago marcado); todos los días y una sola vez, solo la fila de la
 * fecha, y su día de pago sale de ella (o de hoy).
 * @param {HTMLFormElement} form
 */
function _syncCuandoGastoFijo(form) {
  const frecuencia = form.querySelector('[name="frecuencia"]')?.value || 'Mensual';
  const semana = form.querySelector('#gfijo-semana');
  const delMes = form.querySelector('#gfijo-cuando [data-control="dia"]');
  if (semana) semana.hidden = frecuencia !== 'Semanal';
  if (delMes) delMes.hidden = _SIN_DIA_DEL_MES.has(frecuencia);
  const inicio = form.querySelector('[name="fechaInicio"]')?.value ?? '';
  const f_dia = form.querySelector('[name="diaPago"]');
  if (f_dia && (frecuencia === 'Diario' || frecuencia === 'Única vez')) {
    f_dia.value = String(Number((inicio || hoy()).slice(8, 10)));
  }
  if (frecuencia === 'Semanal') {
    const base = inicio || form.dataset.anclaSemana || '';
    const n = base ? new Date(`${base}T00:00:00`).getDay() : -1;
    for (const r of form.querySelectorAll('[name="diaSemana"]')) r.checked = Number(r.value) === n;
  }
  const rotulo = document.getElementById('gfijo-fecha-inicio-finko')?.querySelector('.campo-finko__k');
  if (rotulo) rotulo.textContent = frecuencia === 'Única vez' ? 'Fecha del pago' : 'Primer pago';
  // GAS.20b (ADR 209 D7) y PAU.1 (ADR 252 D1): en el papel, "Cada cuánto y
  // qué día" solo pide la fecha de lo que se paga una vez o todos los días.
  // Lo demás empieza en su próximo día de pago, sin preguntar fechas: el
  // primer pago ya no es un opcional de "Agrega si quieres".
  const bloqueInicio = form.querySelector('#gfijo-inicio');
  if (bloqueInicio && 'papel' in form.dataset && (window.matchMedia?.('(max-width: 1023px)').matches ?? false)) {
    bloqueInicio.hidden = frecuencia !== 'Única vez' && frecuencia !== 'Diario';
  }
}

/**
 * GAS.20b (ADR 209 D7): el papel del gasto fijo (`_htmlPapelFijo`). La cifra
 * con "cada mes" en cuanto se pregunta cuándo; qué es: con una categoría de
 * empresas, la empresa ("EPM", o "Empresa ......" mientras se elige) y la
 * categoría debajo; sin empresas, la categoría; la teja, el logo, las
 * iniciales del nombre escrito o el ícono de la categoría; y "Se paga" con
 * el próximo pago. El armazón (`ui/preguntas.js`) decide qué se ve.
 * @param {HTMLFormElement} form
 */
function _pintarPapelFijo(form) {
  if (!form.querySelector('[data-papel-hoja]')) return;
  const renglon = (sel, html, nombre) => {
    const el = form.querySelector(sel);
    if (!el) return;
    if (el.innerHTML !== html) el.innerHTML = html;
    if (nombre) el.setAttribute('aria-label', nombre);
  };
  const dicho = (k, v) => (v ? `${k}: ${v}. Cambiar` : `${k}: sin responder`);
  const monto = desdeMiles(form.querySelector('[name="monto"]')?.value ?? '') ?? 0;
  const frec = form.querySelector('[name="frecuencia"]')?.value || 'Mensual';
  const dia = Number(form.querySelector('[name="diaPago"]')?.value) || 0;
  const actual = form.dataset.preguntaActual ?? '';
  const sufijo = dia > 0 || actual === 'cuando' || actual === 'resumen' ? textoFrecuenciaGastoFijo(frec).toLowerCase() : '';
  // USD.1: en dólares, la cifra es la de "¿Cuánto te cobran en dólares?".
  const deMonto = (form.querySelector('[name="moneda"]')?.value || MONEDA_BASE) !== MONEDA_BASE ? 'moneda' : 'monto';
  const lineaMonto = form.querySelector('#gfijo-papel-monto');
  if (lineaMonto) { lineaMonto.dataset.papelDe = deMonto; lineaMonto.dataset.preguntasIr = deMonto; }
  renglon('#gfijo-papel-monto', htmlCifraPapel('Pagas', monto, { caret: deMonto, sufijo }), dicho('Pagas', monto > 0 ? `${f(monto)} ${sufijo}`.trim() : ''));
  const elegida = _categoriaElegidaGastoFijo(form);
  const conEmpresa = form.querySelector('#gfijo-empresa')?.hidden === false;
  const servicio = form.querySelector('#gfijo-sin-empresa:not([hidden]) [name="nombreServicio"]')?.value.trim() ?? '';
  const n = form.querySelector('#gfijo-papel-que');
  const s = form.querySelector('#gfijo-papel-cat');
  if (n && s) {
    if (conEmpresa) {
      const empresa = elegida?.marca?.nombre || servicio;
      n.dataset.papelDe = 'empresa';
      n.dataset.preguntasIr = 'empresa';
      n.dataset.papelFalta = 'la empresa';
      renglon('#gfijo-papel-que', htmlRenglonPapel('Empresa', empresa), dicho('Empresa', empresa));
      s.dataset.papelDe = 'que nueva';
      s.dataset.papelFalta = 'qué es';
      renglon('#gfijo-papel-cat', htmlRenglonPapel('Qué pagas', elegida?.categoria ?? ''), dicho('Qué pagas', elegida?.categoria ?? ''));
    } else {
      n.dataset.papelDe = 'que nueva';
      n.dataset.preguntasIr = 'que';
      n.dataset.papelFalta = 'qué es';
      renglon('#gfijo-papel-que', htmlRenglonPapel('Qué pagas', elegida?.categoria ?? ''), dicho('Qué pagas', elegida?.categoria ?? ''));
      delete s.dataset.papelDe;
      s.hidden = true;
    }
  }
  const teja = !elegida ? ''
    : elegida.marca ? tejaMarca(elegida.marca)
      : servicio ? `<span class="gfijo-servicio__iniciales" data-familia="${_esc(elegida.familia)}">${_esc(_inicialesServicio(servicio))}</span>`
        : `<span class="familia-ico" data-familia="${_esc(elegida.familia)}">${iconoCategoria(_esc(elegida.simbolo))}</span>`;
  renglon('#gfijo-papel-teja', teja ? `<span class="papel__teja">${teja}</span>` : '');
  const sePaga = textoSePagaFijo(frec, dia, _proximoPagoGastoFijo(form));
  renglon('#gfijo-papel-cuando', htmlSePagaPapel({ frecuencia: frec, dia, proximo: _proximoPagoGastoFijo(form) }), dicho('Se paga', sePaga.valor));
}

/**
 * Lo que el gasto fijo ya sabe de la categoría elegida (GF.2): su rótulo, su
 * familia, su ícono y la marca, si eligió una. La categoría nueva se nombra
 * con lo escrito y su ícono elegido, en "Tus categorías".
 * @param {HTMLFormElement} form
 * @returns {{ categoria: string, familia: string, nombreFamilia: string, simbolo: string, marca: object|null }|null}
 */
function _categoriaElegidaGastoFijo(form) {
  const radio = form.querySelector('[name="categoria"]:checked');
  if (!radio) return null;
  if (radio.value === CATEGORIA_NUEVA_VALUE_FIJO) {
    return {
      categoria: form.querySelector('[name="categoriaNuevaNombre"]')?.value.trim() || 'Tu categoría',
      familia: 'propias',
      nombreFamilia: 'Tus categorías',
      simbolo: form.querySelector('#gfijo-categoria-nueva-icono')?.value || 'c-etiqueta',
      marca: null,
    };
  }
  const chip = radio.closest('label');
  const familia = radio.closest('[data-familia]');
  return {
    categoria: chip?.querySelector('.chip-cat__label')?.textContent.trim() ?? radio.value,
    familia: familia?.dataset.familia ?? 'otros',
    nombreFamilia: familia?.querySelector('.familia-cat__t')?.textContent.trim() ?? '',
    simbolo: chip?.querySelector('use')?.getAttribute('href')?.slice(1) ?? 'c-otros',
    marca: marcaPorId(form.querySelector('[data-plataforma-grupo]:not([disabled]) [name="marcaId"]:checked')?.value) ?? null,
  };
}

/**
 * GF.2 (ADR 177 D1): lo ya respondido, que el teléfono pone sobre cada
 * pregunta. GAS.10e (ADR 185 D6): "Qué es", la empresa y "Crea tu categoría"
 * ya no lo llevan. Queda la empresa (o la categoría) con el monto en
 * "¿Cuándo lo pagas?". En escritorio no se ve. GAS.15h (ADR 195 D3): lo
 * elegido va en la barra de pasos, no bajo el título de la hoja.
 * @param {HTMLFormElement} form
 */
function _pintarContextoGastoFijo(form) {
  const monto = desdeMiles(form.querySelector('[name="monto"]')?.value ?? '') ?? 0;
  const elegida = _categoriaElegidaGastoFijo(form);
  const poner = (sel, html) => { const el = form.querySelector(sel); if (el) el.innerHTML = html; };
  poner('#gfijo-ctx-cuando', elegida ? htmlContextoGastoFijo('cuando', { monto, ...elegida }) : '');
  // La cifra bajo el título: el CSS la muestra solo en el teléfono, fuera
  // del monto y del resumen.
  const titulo = document.getElementById('modal-gasto-fijo-title');
  if (titulo) {
    const base = titulo.querySelector('[data-titulo-base]')?.textContent ?? titulo.textContent;
    // GAS.10f (ADR 185 D7): en la factura, la cabecera dice "Gasto fijo".
    // GAS.15h (ADR 195 D3): sin la cifra debajo: ya la dice su paso.
    titulo.innerHTML = `<span data-titulo-base>${_esc(base)}</span><span class="modal__titulo-resumen">Gasto fijo</span>`;
  }
  // GAS.15h (ADR 195 D3): lo elegido en cada paso, para la barra de pasos:
  // "$185.000", la empresa, el nombre escrito sin empresa o la categoría
  // ("EPM", "Agua del conjunto", "Servicios públicos") y el día ("Día 24").
  poner('#gfijo-etapa-monto', monto > 0 ? _esc(f(monto)) : '');
  const servicio = form.querySelector('#gfijo-sin-empresa:not([hidden]) [name="nombreServicio"]')?.value.trim();
  poner('#gfijo-etapa-que', elegida ? _esc(elegida.marca?.nombre ?? (servicio || elegida.categoria)) : '');
  const dia = Number(form.querySelector('[name="diaPago"]')?.value) || 0;
  const frec = form.querySelector('[name="frecuencia"]')?.value || 'Mensual';
  const cuando = frec === 'Mensual'
    ? (dia >= 31 ? 'Último día' : dia > 0 ? `Día ${dia}` : '')
    : (form.querySelector('[name="frecuenciaOtra"]:checked')?.closest('label')?.textContent.trim()
      || form.querySelector('[name="frecuenciaOpcion"]:checked')?.closest('label')?.textContent.trim() || frec);
  poner('#gfijo-etapa-cuando', _esc(cuando));
  // GAS.15i (ADR 195 D5): con el día (o el día de la semana) elegido, la
  // pantalla pide "Continuar"; la fila "Primer pago" vacía dice el próximo.
  const listo = frec === 'Semanal' ? Boolean(form.querySelector('[name="diaSemana"]:checked'))
    : frec === 'Diario' || frec === 'Única vez' || dia > 0;
  form.toggleAttribute('data-cuando-listo', listo);
  const f_inicio = form.querySelector('[name="fechaInicio"]');
  if (f_inicio && 'fila' in f_inicio.dataset) {
    const proximo = _proximoPagoGastoFijo(form);
    f_inicio.dataset.vacio = proximo ? fechaCorta(proximo) : 'Elegir fecha';
    refrescarCampoFinko(f_inicio);
  }
  // GAS.15i (ADR 195 D6): la cabecera de la factura (la teja, el nombre y la
  // categoría) y "cada mes" bajo la cifra.
  poner('#gfijo-factura-quien', elegida
    ? htmlFacturaQuienFijo({ ...elegida, servicio: servicio ?? '', iniciales: servicio ? _inicialesServicio(servicio) : '' })
    : '');
  const bloqueMonto = form.querySelector('[data-pregunta-id="monto"]');
  if (bloqueMonto) bloqueMonto.dataset.resumen = textoFrecuenciaGastoFijo(frec).toLowerCase();
}

/**
 * GAS.10e (ADR 185 D6) y GAS.15h (ADR 195 D4): "No está aquí" abre, en la
 * misma pantalla de las empresas, la tarjeta del nombre con la teja de la
 * categoría. Elegir una empresa (o cambiar de categoría) la esconde y borra
 * lo escrito: el fijo se llama como la empresa.
 * @param {HTMLFormElement} form
 */
function _syncSinEmpresaGastoFijo(form) {
  const bloque = form.querySelector('#gfijo-sin-empresa');
  if (!bloque) return;
  const grupo = form.querySelector('[data-plataforma-grupo]:not([disabled])');
  const sinEmpresa = Boolean(grupo?.querySelector('[name="marcaId"][value=""]:checked'));
  const cambia = bloque.hidden === sinEmpresa;
  bloque.hidden = !sinEmpresa;
  // GUI.5b (ADR 219 D7): el nombre se escribe con las letras de Finko; el
  // motor pone o quita el teclado cuando la tarjeta aparece o se va.
  if (cambia) form.dispatchEvent(new CustomEvent('preguntas:letras'));
  const campo = bloque.querySelector('[name="nombreServicio"]');
  if (!sinEmpresa && campo) campo.value = '';
  _pintarTejaSinEmpresa(form);
  if (!sinEmpresa) return;
  // La tarjeta del nombre cae debajo de las tejas: se trae a la vista antes
  // del foco, que no desplaza (el teclado del teléfono ya lo haría a saltos).
  // Si la tarjeta no cabe (GUI.5b, la pregunta se desliza sobre las letras),
  // al menos el campo.
  setTimeout(() => {
    bloque.scrollIntoView?.({ block: 'nearest' });
    campo?.scrollIntoView?.({ block: 'nearest' });
    if (campo && !campo.value) campo.focus({ preventScroll: true });
  }, 0);
}

/** Palabras que no dan letra a las iniciales, como en las tejas de las empresas ("Gases del Caribe", GC). */
const _CONECTORES_INICIALES = new Set(['de', 'del', 'la', 'las', 'los', 'el', 'y', 'e']);

/**
 * GAS.15h (ADR 195 D4): las iniciales de un servicio sin empresa: "Agua del
 * conjunto" da "AC". Si todo son conectores, cuentan todas.
 * @param {string} nombre
 * @returns {string}
 */
function _inicialesServicio(nombre) {
  const palabras = nombre.split(/\s+/).filter(Boolean);
  const llenas = palabras.filter(p => !_CONECTORES_INICIALES.has(p.toLowerCase()));
  return inicialesDe((llenas.length ? llenas : palabras).join(' '));
}

/**
 * GAS.15h (ADR 195 D4): la teja del nombre sin empresa: sus iniciales en el
 * tono de la familia ("AC" de "Agua del conjunto"); sin nombre, el ícono de
 * la categoría.
 * @param {HTMLFormElement} form
 */
function _pintarTejaSinEmpresa(form) {
  const teja = form.querySelector('#gfijo-servicio-teja');
  if (!teja) return;
  const elegida = _categoriaElegidaGastoFijo(form);
  const nombre = form.querySelector('[name="nombreServicio"]')?.value.trim() ?? '';
  teja.dataset.familia = elegida?.familia ?? 'otros';
  if (nombre) {
    teja.innerHTML = `<span class="gfijo-servicio__iniciales">${_esc(_inicialesServicio(nombre))}</span>`;
    return;
  }
  const tmp = document.createElement('div');
  tmp.innerHTML = elegida ? htmlContextoGastoFijo('cuando', { monto: 0, ...elegida, marca: null }) : '';
  teja.innerHTML = tmp.querySelector('.familia-ico')?.outerHTML ?? '';
}

/**
 * AG.4: alterna el rol del campo de texto según la categoría elegida.
 * Con una categoría predefinida (también "Otros" desde GF.1, ADR 167 D3), el
 * nombre lo da la categoría: el campo pasa a ser una nota opcional. Sin
 * categoría, el campo vuelve a ser el nombre obligatorio del registro.
 * @param {HTMLFormElement} form
 */
/**
 * El dato para pagar del tipo de fijo (GAS.13c, ADR 188 D3), en el teléfono:
 * la fila y la pantalla llevan su nombre ("Número de contrato") y la ayuda va
 * dentro del campo. Lo que se cobra solo (Streaming, Suscripciones, Gimnasio,
 * Cuota de manejo) no pide dato: el pago automático queda sugerido y se
 * prende con su interruptor (ADR 254 D2). En escritorio no cambia nada.
 * @param {HTMLFormElement} form
 */
function _pintarDatoPagoFijo(form) {
  const bloque = form.querySelector('#gfijo-pago');
  if (!bloque) return;
  const categoria = form.querySelector('[name="categoria"]:checked')?.value ?? '';
  const dato = datoPagoDeFijo(categoria);
  const tel = window.matchMedia?.('(max-width: 1023px)').matches ?? false;
  const debito = form.querySelector('#gfijo-ranura-debito');
  const cobra = tel && Boolean(dato.cobra) && Boolean(debito);
  const delCampo = dato.cobra ? DATO_PAGO_FIJO_OTROS : dato;
  bloque.dataset.resumen = delCampo.rotulo;
  bloque.dataset.tituloOpcional = delCampo.rotulo;
  const k = bloque.querySelector('.pago-datos__k-tel');
  if (k) k.textContent = delCampo.rotulo;
  const campo = bloque.querySelector('[name="pagoReferencia"]');
  if (campo && tel) campo.placeholder = delCampo.ayuda;
  if (tel) bloque.hidden = cobra;
  if (!debito) return;
  const grupo = debito.querySelector('#grupo-gfijo-debito-cuenta');
  const check = debito.querySelector('#gfijo-debito-check');
  // ADR 254 D2: también lo que se cobra solo se prende con su interruptor;
  // el papel lo marca como sugerido.
  if (cobra) debito.dataset.papelSugerida = '';
  else delete debito.dataset.papelSugerida;
  if (grupo && check) grupo.hidden = !check.checked;
}

function _syncCategoriaGastoFijo(form) {
  const nombre   = form.querySelector('[name="descripcion"]');
  const etiqueta = form.querySelector('#gfijo-descripcion-label');
  if (!nombre || !etiqueta) return;

  // FORM.1c: la categoría son chips-radio; ninguno marcado equivale al
  // `<select>` vacío de antes.
  const categoria   = form.querySelector('[name="categoria"]:checked')?.value ?? '';
  // GF.2 (ADR 177 D4): la categoría nueva también da el nombre.
  const nombreAuto  = categoria
    && (esCategoriaAgenda(categoria) || categoria === CATEGORIA_NUEVA_VALUE_FIJO
      || _personalizadasFijo().some(c => c.nombre === categoria));

  if (nombreAuto) {
    etiqueta.innerHTML   = 'Nota <span class="form-optional">Opcional</span>';
    nombre.placeholder   = 'Ej. Apartamento 302, plan familiar…';
    nombre.required      = false;
    nombre.removeAttribute('aria-required');
  } else {
    etiqueta.textContent = 'Descripción';
    nombre.placeholder   = 'Ej. Arriendo, Netflix, agua';
    nombre.required      = true;
    nombre.setAttribute('aria-required', 'true');
  }

  // CAT.3c: nombre + ícono de la categoría nueva solo con el chip sentinela.
  const camposNueva = form.querySelector('#gfijo-categoria-nueva-fields');
  if (camposNueva) camposNueva.hidden = categoria !== CATEGORIA_NUEVA_VALUE_FIJO;

  // SUS.1a (ADR 146 D2): el selector de plataforma de la categoría elegida, y
  // ninguno más. `disabled` saca de FormData el `marcaId` de los otros grupos.
  let conEmpresa = null;
  for (const grupo of form.querySelectorAll('[data-plataforma-grupo]')) {
    const visible = nombreAuto && grupo.dataset.plataformaGrupo === categoria;
    grupo.hidden = !visible;
    grupo.disabled = !visible;
    if (visible) conEmpresa = grupo;
  }
  // GF.2 (ADR 177 D3): la empresa es su propia pregunta, solo si la
  // categoría tiene empresas; su título es la pregunta del grupo.
  const empresa = form.querySelector('#gfijo-empresa');
  if (empresa) {
    empresa.hidden = !conEmpresa;
    if (conEmpresa) empresa.dataset.pregunta = conEmpresa.dataset.plataformaPregunta;
  }
  _rotularQueEsGastoFijo(form);

  // REV.2b (ADR 141 D3): obligatorio, el campo va bajo "¿Qué es?"; nota, va
  // dentro de "Más opciones". Se muda el mismo nodo: lo escrito no se pierde,
  // y si ya tenía texto el plegable se abre para que no desaparezca de la vista.
  const grupo = form.querySelector('#gfijo-grupo-descripcion');
  const destino = form.querySelector(nombreAuto ? '#gfijo-ranura-nota' : '#gfijo-ranura-nombre');
  if (grupo && destino && grupo.parentElement !== destino) {
    destino.appendChild(grupo);
    if (nombreAuto && nombre.value.trim()) _abrirMasOpcionesGastoFijo(form, true);
  }
  _rotularMasOpcionesGastoFijo(form);
}

/**
 * SUS.1a: lo que el resumen del teléfono dice en "Qué es". Sin plataforma, el
 * rótulo del chip de categoría (lo que `valorDeBloque` leía antes); con
 * plataforma, los dos: "Streaming · Netflix".
 * @param {HTMLFormElement} form
 */
function _rotularQueEsGastoFijo(form) {
  const destino = form.querySelector('#gfijo-resumen-que');
  if (!destino) return;
  const elegida = _categoriaElegidaGastoFijo(form);
  // GAS.10e: sin empresa, el nombre escrito. GAS.10f (ADR 185 D7): la
  // factura dice el servicio ("Netflix") y a su lado la categoría.
  const servicio = elegida && !elegida.marca ? form.querySelector('[name="nombreServicio"]')?.value?.trim() : '';
  const nombre = elegida ? (elegida.marca?.nombre || servicio || elegida.categoria) : '';
  destino.textContent = nombre;
  const sub = form.querySelector('#gfijo-resumen-que-sub');
  if (sub) sub.textContent = elegida && nombre !== elegida.categoria ? elegida.categoria : '';
  // GF.2 (ADR 177 D6): la fila lleva la teja de la empresa o el ícono de la
  // categoría en el color de su familia (la misma teja del contexto).
  const icono = form.querySelector('#gfijo-resumen-que-icono');
  if (!icono) return;
  const tmp = document.createElement('div');
  tmp.innerHTML = elegida ? htmlContextoGastoFijo('cuando', { monto: 0, ...elegida }) : '';
  icono.innerHTML = tmp.querySelector('.bank-avatar, .familia-ico')?.outerHTML ?? '';
}

/**
 * REV.2b (ADR 141 D2): los chips de "¿Cada cuánto?" escriben en el
 * `<select name="frecuencia">`, que es el dato; "Otra" lo deja a la vista con
 * la frecuencia que ya tenía, para elegir entre las nueve.
 * @param {HTMLFormElement} form
 */
function _syncFrecuenciaGastoFijo(form) {
  const opcion = form.querySelector('[name="frecuenciaOpcion"]:checked')?.value ?? 'Mensual';
  const select = form.querySelector('[name="frecuencia"]');
  const otra   = form.querySelector('#gfijo-frecuencia-otra');
  if (!select || !otra) return;
  const esOtra = opcion === FRECUENCIA_OTRA_FIJO;
  if (!esOtra && select.value !== opcion) {
    select.value = opcion;
    // GF.3: el desplegable de Finko del teléfono se refresca con su `change`.
    // Sin burbujear: no es una elección (no avanza ni repinta el formulario).
    select.dispatchEvent(new Event('change'));
  }
  otra.hidden = !esOtra;
  // GAS.10f (ADR 185 D7): los chips de "Otra" dicen la que está guardada.
  for (const r of form.querySelectorAll('[name="frecuenciaOtra"]')) r.checked = esOtra && r.value === select.value;
  _syncCuandoGastoFijo(form);
}

/**
 * REV.2b (ADR 141 D3): "Más opciones" se pliega y despliega con el mismo
 * patrón de "Condiciones del crédito" (`_wireCondicionesColapsable`).
 * @param {HTMLFormElement} form
 */
function _wireMasOpcionesGastoFijo(form) {
  const trigger = form.querySelector('#gfijo-mas .form-disclosure__trigger');
  if (!trigger) return;
  trigger.addEventListener('click', () => {
    _abrirMasOpcionesGastoFijo(form, trigger.getAttribute('aria-expanded') !== 'true');
  });
}

/** Abre o cierra "Más opciones" del gasto fijo. */
function _abrirMasOpcionesGastoFijo(form, abrir) {
  const trigger = form.querySelector('#gfijo-mas .form-disclosure__trigger');
  const panel   = form.querySelector('#gfijo-mas-panel');
  if (!trigger || !panel) return;
  trigger.setAttribute('aria-expanded', String(abrir));
  panel.hidden = !abrir;
}

/**
 * El rótulo de "Más opciones" dice lo que guarda adentro: la nota (cuando la
 * categoría ya da el nombre) y el débito automático (cuando hay cuentas). Sin
 * ninguna de las dos, el plegable no se pinta.
 * @param {HTMLFormElement} form
 */
function _rotularMasOpcionesGastoFijo(form) {
  const mas  = form.querySelector('#gfijo-mas');
  const desc = form.querySelector('#gfijo-mas-desc');
  if (!mas || !desc) return;
  const conNota   = !!form.querySelector('#gfijo-ranura-nota #gfijo-grupo-descripcion');
  const conDebito = !!form.querySelector('#gfijo-debito-check');
  // PAG.1: "Para pagar" siempre está, así que el plegable siempre se pinta.
  const partes = [conNota && 'nota', 'a dónde pagar', conDebito && 'débito automático'].filter(Boolean);
  mas.hidden = false;
  // GF.2 (ADR 177 D6): sin nota, el teléfono no la ofrece en "Agrega si quieres".
  const ranuraNota = form.querySelector('#gfijo-ranura-nota');
  if (ranuraNota) ranuraNota.hidden = !conNota;
  const lista = partes.length > 1 ? `${partes.slice(0, -1).join(', ')} y ${partes.at(-1)}` : partes[0];
  desc.textContent = `${lista.charAt(0).toUpperCase()}${lista.slice(1)} · opcional`;
}

function _guardarGastoFijo() {
  const form = document.getElementById('form-gasto-fijo');
  if (!form) return;

  const datos = Object.fromEntries(new FormData(form));
  const esCategoriaNueva = datos.categoria === CATEGORIA_NUEVA_VALUE_FIJO;
  const personalizadasFijo = _personalizadasFijo();

  // CAT.3c: mismo patrón que "Otra categoría" en Gastos (gastos/index.js). El
  // sentinela no es una categoría real todavía, así que se valida como si no
  // hubiera categoría elegida (categoria: '' no dispara el rechazo del catálogo).
  // GF.2 (ADR 177 D4): con la categoría nueva no se pide descripción: el
  // fijo se llama como ella. Lo que falte de su nombre lo dice su propio error.
  const validar = (d) => {
    const nueva = d.categoria === CATEGORIA_NUEVA_VALUE_FIJO;
    const e = validarCompromiso(nueva ? { ...d, categoria: '', descripcion: d.categoriaNuevaNombre?.trim() || '-' } : d, personalizadasFijo);
    if (nueva) {
      e.push(...validarCategoriaPersonalizada(
        { nombre: d.categoriaNuevaNombre, icono: d.categoriaNuevaIcono },
        S.categoriasPersonalizadas,
      ));
    }
    return e;
  };
  const errores = validar(datos);

  if (errores.length > 0) {
    mostrarErroresForm(form, errores, undefined, () => validar(Object.fromEntries(new FormData(form))));
    return;
  }

  // Crear y persistir la categoría antes de normalizar el compromiso, igual
  // que en Gastos: `datos.categoria` pasa a ser su nombre.
  if (esCategoriaNueva) {
    const nueva = guardar('categoriasPersonalizadas', {
      nombre:  datos.categoriaNuevaNombre.trim(),
      icono:   datos.categoriaNuevaIcono,
      seccion: 'fijo',
    });
    datos.categoria = nueva.nombre;
    personalizadasFijo.push(nueva);
  }

  const idEdit = form.dataset.id || null;
  const normalizado = normalizarCompromiso(datos, personalizadasFijo);

  // ADR 236 D9: un fijo nuevo sin fecha de primer pago empieza en su próximo
  // vencimiento; un último pago anterior lo dejaría sin pagos.
  const primero = idEdit ? null : primerPagoTrasElFin(normalizado, hoy());
  if (primero) {
    mostrarErroresForm(form, [`El último pago no puede ser antes del primero, el ${fechaLegible(primero)}.`]);
    return;
  }

  // GAS.14b (ADR 189 D2): cambiar cada cuánto se paga un fijo con pagos. Con
  // vencimientos pendientes no se deja (repartiría los pagos de antes en el
  // calendario nuevo); al día, el calendario nuevo empieza hoy y lo pagado
  // antes queda como historia (`reinicio`).
  const anterior = idEdit ? (S.compromisos ?? []).find(c => c.id === idEdit) : null;
  if (anterior && anterior.frecuencia !== normalizado.frecuencia) {
    const pendientes = vencimientosSinPagar(anterior, S.gastos ?? [], hoy()).pendientes;
    if (pendientes.length > 0) {
      const n = pendientes.length;
      mostrarErroresForm(form, [`${anterior.descripcion} tiene ${n === 1 ? 'un pago pendiente' : `${n} pagos pendientes`}. Págalos o anótalos con "Ya lo había pagado" antes de cambiar cada cuánto se paga.`]);
      return;
    }
    if ((S.gastos ?? []).some(g => g.compromisoId === anterior.id)) normalizado.reinicio = hoy();
  }

  if (idEdit) {
    editar('compromisos', idEdit, normalizado);
  } else {
    guardar('compromisos', normalizado);
  }

  const overlay = document.getElementById('modal-gasto-fijo');
  if (overlay) cerrarModal(overlay);

  _renderTodo();
  announce(idEdit ? 'Gasto fijo actualizado.' : 'Gasto fijo guardado correctamente.');
}

// ── HANDLERS ABONO A DEUDAS (ADR 002) ───────────────────────────

/** @param {HTMLElement} el */
function _abrirAbono(el) {
  const compromisoId = el.dataset.id;
  if (!compromisoId) return;

  const deuda = S.compromisos.find(c => c.id === compromisoId);
  if (!deuda) return;

  const overlay = document.getElementById('modal-abono');
  if (!overlay) return;

  // GAS.20c (ADR 209 D9): en el teléfono la hoja dice la operación y el
  // papel, la deuda; escritorio, sin papel, la nombra en el título.
  const titulo = overlay.querySelector('.modal__title');
  const tel = window.matchMedia?.('(max-width: 1023px)').matches ?? false;
  if (titulo) titulo.textContent = tel ? 'Abonar a una deuda' : `Abonar: ${deuda.descripcion}`;

  const body = overlay.querySelector('.modal__body');
  if (body) {
    // LEC.4b (ADR 228 D9): el lector de recibos manda monto, fecha y nota.
    const { monto, fecha, nota } = el.dataset;
    body.innerHTML = renderFormAbono(deuda, { monto: Number(monto) || 0, fecha, nota });
    const form = body.querySelector('#form-abono');
    // LEC.5b (ADR 232 D6): el documento del recibo viaja con el abono.
    if (form && el.dataset.adjuntoId) form.dataset.adjuntoId = el.dataset.adjuntoId;

    form?.addEventListener('submit', (e) => {
      e.preventDefault();
      _guardarAbono();
    });

    body.querySelector('#abono-monto')?.addEventListener('input', _actualizarTipProyeccion);
    _actualizarTipProyeccion();
    if (form) {
      const pintar = () => _pintarPapelAbono(form, deuda);
      form.addEventListener('input', pintar);
      form.addEventListener('change', pintar);
      // GAS.20e (ADR 209 D4): el par se mide ya a la vista (el motor lo
      // muestra después de avisar que cambió de pregunta).
      form.addEventListener('preguntas:ir', () => requestAnimationFrame(pintar));
      pintar();
    }
  }

  abrirModal(overlay);
}

/**
 * GAS.20c (ADR 209 D9): el papel del abono (`_htmlPapelAbono`): la cifra que
 * se abona y lo que falta después, la cuenta con lo que le queda (en ámbar si
 * no alcanza) y la fecha. El remate dice la cifra: "Abonar $410.000".
 * @param {HTMLFormElement} form
 * @param {import('../../core/state.js').Compromiso} deuda
 */
function _pintarPapelAbono(form, deuda) {
  if (!form.querySelector('[data-papel-hoja]')) return;
  const renglon = (sel, html, nombre) => {
    const el = form.querySelector(sel);
    if (!el) return;
    if (el.innerHTML !== html) el.innerHTML = html;
    if (nombre) el.setAttribute('aria-label', nombre);
  };
  const monto = desdeMiles(form.querySelector('[name="monto"]')?.value ?? '') ?? 0;
  const saldo = Number(deuda.saldoTotal) || 0;
  renglon('#abono-papel-monto', htmlCifraPapel('Abonas', monto, { caret: 'monto' }), monto > 0 ? `Abonas ${f(monto)}. Cambiar` : 'Abonas: sin responder');
  const faltan = form.querySelector('#abono-papel-faltan');
  if (faltan) {
    faltan.hidden = !(monto > 0);
    const fecha = form.querySelector('[name="fecha"]')?.value || hoy();
    const despues = Math.max(saldo - monto + interesDelPago(deuda, S.gastos, monto, fecha), 0);
    const html = htmlFilaPapel({ icono: 'i-saldo', rotulo: despues > 0 ? 'Después te faltan' : 'Con este abono', valor: despues > 0 ? f(despues) : 'Saldas la deuda' });
    if (faltan.innerHTML !== html) faltan.innerHTML = html;
  }
  const cuentaId = form.querySelector('[name="cuentaId"]:checked')?.value ?? '';
  const cuenta = (S.cuentas ?? []).find(c => c.id === cuentaId);
  if (cuenta) {
    const sale = saleDePapel(cuenta, monto);
    renglon('#abono-papel-cuenta', sale.html, `Sale de ${cuenta.nombre}. ${sale.sub}. Cambiar`);
    form.querySelector('#abono-papel-cuenta')?.classList.toggle('papel__fila--alerta', !sale.alcanza);
  }
  const fecha = form.querySelector('[name="fecha"]')?.value ?? '';
  const dicha = fechaPapel(fecha, hoy());
  renglon('#abono-papel-fecha', htmlFilaPapel({ icono: 'i-agenda', rotulo: 'Fecha', valor: dicha }), `Fecha: ${dicha}. Cambiar`);
  // GAS.20e (ADR 209 D4): si un nombre no cabe en su mitad, uno debajo del otro.
  const par = form.querySelector('#abono-papel-cuenta')?.closest('.papel__par') ?? null;
  if (par?.getClientRects().length) apilarParPapel(par);
  const remate = form.querySelector('[data-abono-remate]');
  if (remate) remate.textContent = monto > 0 ? `Abonar ${f(monto)}` : 'Abonar';
}

async function _guardarAbono() {
  const form = document.getElementById('form-abono');
  if (!form) return;

  const datos = Object.fromEntries(new FormData(form));
  const deudaId = datos.compromisoId;
  const deuda   = S.compromisos.find(c => c.id === deudaId);

  const errores = validarAbono(datos, deuda);
  if (errores.length > 0) {
    mostrarErroresForm(form, errores, undefined, () => validarAbono(Object.fromEntries(new FormData(form)), deuda));
    return;
  }

  const { montoAjustado, saldaDeuda } = ajustarMontoAbono(
    Number(datos.monto),
    Number(deuda.saldoTotal),
  );

  // Usa la cuenta elegida; si no alcanza y hay más cuentas, abre el reparto.
  const splits = await resolverPagoConPreferida(
    S.cuentas,
    montoAjustado,
    datos.cuentaId,
    `registrar el abono a "${deuda.descripcion}"`,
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

  // Aplicar cada split: un gasto-abono vinculado + descuento de su cuenta.
  const repartido = splits.length > 1;
  const notaBase  = datos.nota?.trim() || '';
  const adjuntoId = form.dataset.adjuntoId || null;
  // MOV.3 (ADR 154 D3): las partes del abono se deshacen juntas.
  const operacionId = repartido ? genId() : null;
  let bajaLaDeuda = 0;
  for (const s of splits) {
    // GMF.1b (ADR 165 D4): el abono también paga su 4x1000.
    const gmf = gmfDeRetiro(s.cuentaId, s.monto, datos.fecha);
    bajaLaDeuda += loQueBaja(gastoDePagoCompromiso(deuda, {
      monto:    s.monto,
      fecha:    datos.fecha,
      cuentaId: s.cuentaId,
      nota:     repartido ? [notaBase, 'Abono repartido entre varias cuentas'].filter(Boolean).join(' · ') : notaBase,
      operacionId,
      costoGMF: gmf,
      adjuntoId,
    }));
    const cuenta = S.cuentas.find(x => x.id === s.cuentaId);
    if (cuenta) {
      editar('cuentas', s.cuentaId, { saldo: (cuenta.saldo ?? 0) - s.monto - gmf });
    }
  }

  // El saldo baja una vez, sin el interés del mes (ARQ.2 punto 2, ADR 283).
  bajarSaldoDeuda(deuda, bajaLaDeuda);

  const overlay = document.getElementById('modal-abono');
  if (overlay) cerrarModal(overlay);

  _renderTodo();
  updSaldo();

  // ADR 062: mismo patron de gastos (GAS.2a/2b), el toast sustituye a announce().
  const detalle = consecuenciaDeAbono({
    saldaDeuda,
    saldoRestante: deuda.saldoTotal,
    ocultarSaldo:  montosOcultos(ojoDePorPagar()),
  });

  mostrarToast({
    titulo:  `Abono ${f(montoAjustado)} a ${deuda.descripcion}`,
    detalle: detalle?.texto,
    tono:    detalle?.tono ?? 'ok',
  });
}

// ── SACAR UN AVANCE (AVC.1b, ADR 169 D1 a D3) ────────────────────

/**
 * Abre "Sacar un avance" de una tarjeta operable. Usa la hoja del abono
 * (`#modal-abono`), como "Abonar": mismo dominio, otro formulario.
 * @param {HTMLElement} el - lleva `data-id` de la tarjeta.
 */
function _abrirAvance(el) {
  const tarjeta = S.compromisos.find(c => c.id === el.dataset.id);
  if (!esTarjetaOperable(tarjeta)) return;

  const overlay = document.getElementById('modal-abono');
  const body = overlay?.querySelector('.modal__body');
  if (!overlay || !body) return;

  const titulo = overlay.querySelector('.modal__title');
  if (titulo) titulo.textContent = `Sacar un avance: ${tarjeta.descripcion}`;

  body.innerHTML = renderFormAvance(tarjeta);
  const form = body.querySelector('#form-avance');
  // MC.20c (ADR 171 D3): desde "Retirar efectivo" llega con el monto escrito.
  const montoPrevio = Number(el.dataset.monto) || 0;
  const campoMonto = form.querySelector('[name="monto"]');
  if (montoPrevio > 0 && campoMonto) campoMonto.value = miles(montoPrevio);
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    _guardarAvance();
  });
  form.addEventListener('input', _actualizarCostoAvance);
  form.addEventListener('change', _actualizarCostoAvance);
  _actualizarCostoAvance();
  // ENT.4 (ADR 218 D6 y D8): la tasa que se pide trae el aviso de la tasa baja.
  const tasaAvance = form.querySelector('#avance-tasa');
  const bajaAvance = form.querySelector('#avance-tasa-baja');
  if (tasaAvance && bajaAvance) _vigilarTasaBaja(tasaAvance, bajaAvance, 'deuda-entidad');

  abrirModal(overlay);
}

/**
 * El costo en pesos y el aviso de cupo mientras se escribe (D2). Lee los
 * campos con `desdeMiles`: el valor visible lleva separador de miles.
 */
function _actualizarCostoAvance() {
  const form = document.getElementById('form-avance');
  if (!form) return;
  const monto    = desdeMiles(form.querySelector('[name="monto"]')?.value) ?? 0;
  const comision = desdeMiles(form.querySelector('[name="comision"]')?.value) ?? 0;
  const cuotas   = Number(form.querySelector('[name="cuotas"]:checked')?.value) || 0;
  const campoTasa = form.querySelector('[name="tasa"]');
  const pct = campoTasa ? leerTasaEscrita(campoTasa.value) : null;
  const tasaEA = campoTasa ? (pct > 0 ? pct / 100 : 0) : (Number(form.dataset.tasaEa) || 0);

  const costo = form.querySelector('#avance-costo');
  if (costo) {
    const texto = textoCostoDeAvance({ monto, tasaEA, cuotas, comision });
    costo.querySelector('[data-avance-costo]').textContent = texto;
    costo.hidden = !texto;
  }

  // Lo mismo que el consumo (ADR 051 D7): avisa que pasa del cupo, no bloquea.
  const sobre = form.querySelector('#avance-sobrecupo');
  if (sobre) {
    const disponible = Number(form.dataset.disponible) || 0;
    const exceso = monto + comision - disponible;
    const pasa = monto > 0 && exceso > 0;
    sobre.textContent = pasa
      ? `Este avance pasa del cupo en ${f(exceso)}: te quedan ${f(disponible)} disponibles. Puedes registrarlo, pero tu banco decide si lo aprueba.`
      : '';
    sobre.hidden = !pasa;
  }
}

/**
 * Los errores del avance: los de `validarAvance` con la tasa que se acaba de
 * escribir (si la tarjeta no tenía) y la cuenta Efectivo que se crearía.
 * @param {HTMLFormElement} form
 * @returns {string[]}
 */
function _erroresAvance(form) {
  const datos = Object.fromEntries(new FormData(form));
  const tarjeta = S.compromisos.find(c => c.id === datos.tarjetaId);
  const errTasa = 'tasa' in datos ? erroresTasaEscrita(datos.tasa) : [];
  const pct = 'tasa' in datos ? leerTasaEscrita(datos.tasa) : null;
  const conTasa = tarjeta && pct > 0 && errTasa.length === 0
    ? { ...tarjeta, tasa: pct / 100, tasaUnidad: 'EA' }
    : tarjeta;
  const cuentas = datos.cuentaId === EFECTIVO_NUEVO
    ? [...(S.cuentas ?? []), { id: EFECTIVO_NUEVO, activa: true }]
    : S.cuentas;
  const errores = validarAvance(datos, { tarjeta: conTasa, cuentas });
  // Una tasa mal escrita ya dice qué hacer: no se repite "escribe la tasa".
  return errTasa.length > 0
    ? [...errTasa, ...errores.filter(e => !e.startsWith('Escribe la tasa de tu tarjeta'))]
    : errores;
}

/**
 * Guarda el avance (D4): la tasa escrita queda en la tarjeta, la cuenta
 * Efectivo se crea si hacía falta, y la tarjeta y la cuenta suben con
 * `aplicarAvance`. Ni el avance ni la comisión son un gasto.
 */
function _guardarAvance() {
  const form = document.getElementById('form-avance');
  if (!form) return;

  const errores = _erroresAvance(form);
  if (errores.length > 0) {
    mostrarErroresForm(form, errores, undefined, () => _erroresAvance(form));
    return;
  }

  const datos = Object.fromEntries(new FormData(form));
  const pct = 'tasa' in datos ? leerTasaEscrita(datos.tasa) : null;
  if (pct > 0) editar('compromisos', datos.tarjetaId, { tasa: pct / 100, tasaUnidad: 'EA' });

  const cuentaId = datos.cuentaId === EFECTIVO_NUEVO
    ? guardar('cuentas', cuentaEfectivoNueva()).id
    : datos.cuentaId;

  const tarjeta = S.compromisos.find(c => c.id === datos.tarjetaId);
  const avance = { id: genId(), ...normalizarAvance({ ...datos, cuentaId }, tarjeta) };
  const r = aplicarAvance(tarjeta, S.cuentas, avance);
  if (!r) {
    mostrarToast({ titulo: 'No se pudo guardar el avance', detalle: 'Revisa la tarjeta y la cuenta, y vuelve a intentarlo.', tono: 'peligro' });
    return;
  }
  editar('compromisos', tarjeta.id, r.tarjeta);
  editar('cuentas', r.cuenta.id, { saldo: r.cuenta.saldo });

  const overlay = document.getElementById('modal-abono');
  if (overlay) cerrarModal(overlay);
  _renderTodo();
  updSaldo();

  const cuenta = S.cuentas.find(c => c.id === r.cuenta.id);
  const { costo } = costoDeAvance({ monto: avance.monto, tasaEA: tasaEADe(tarjeta), cuotas: avance.cuotas, comision: avance.comision });
  mostrarToast({
    titulo:  `Avance de ${f(avance.monto)} a ${cuenta?.nombre ?? 'tu cuenta'}`,
    detalle: montosOcultos(ojoDePorPagar())
      ? `Queda en ${tarjeta.descripcion}.`
      : [`${tarjeta.descripcion} queda en ${f(r.tarjeta.saldoTotal)}`, `Te cuesta unos ${f(Math.round(costo / 100) * 100)}`],
  });
}

/** @param {HTMLElement} el */
async function _archivarCompromiso(el) {
  const id = el.dataset.id;
  if (!id) return;

  const compromiso = S.compromisos.find(c => c.id === id);
  if (!compromiso) return;

  const ok = await confirmar({
    titulo:         'Archivar deuda saldada',
    mensaje:        `"${compromiso.descripcion}" tiene saldo $0. ¿Quieres archivarla para que no aparezca más en la lista?`,
    confirmarTexto: 'Archivar',
    peligroso:      false,
  });
  if (!ok) return;

  editar('compromisos', id, { activo: false });
  _renderTodo();
  announce(`Deuda "${compromiso.descripcion}" archivada.`);
}

/**
 * D.15a: refuerzo psicológico siempre presente mientras el monto sea válido,
 * en vez de quedar en blanco cuando no hay una proyección de meses que mostrar
 * (deudas sin cuota fija, Fiado/D.13, o un abono chico que no adelanta un mes
 * completo). Prioridad de mensajes (el primero que aplique):
 *   1. El abono salda la deuda por completo → la reafirmación más fuerte.
 *   2. MC.16e: es una tarjeta y queda saldo → qué cuesta no pagar el total.
 *   3. Hay cuota registrada y el abono adelanta al menos un mes → cuánto antes.
 *   4. Cualquier otro abono válido → refuerzo genérico, nunca deja el campo vacío.
 * Tono ADR 003/008: afirma el progreso real, sin presión ni comparación.
 *
 * El caso 2 es el nudge de pago mínimo del ADR 051 D7, derivado y no capturado:
 * el mínimo del extracto cambia cada mes y quedaría viejo, mientras que "lo que
 * no pagues genera intereses" vale para cualquier abono que no cubra el saldo.
 * Con `tasa` registrada el aviso trae el monto; sin ella explica el mecanismo,
 * pero nunca inventa una cifra. Explica el costo, no califica la decisión.
 */
function _actualizarTipProyeccion() {
  const montoInput = document.getElementById('abono-monto');
  const tipEl      = document.getElementById('abono-tip-proyeccion');
  const form       = document.getElementById('form-abono');
  if (!montoInput || !tipEl || !form) return;

  const monto = desdeMiles(montoInput.value) ?? 0;
  const cuota = Number(form.dataset.cuota);
  const saldo = Number(form.dataset.saldo);

  if (saldo <= 0 || !Number.isFinite(monto) || monto <= 0) {
    tipEl.textContent = '';
    tipEl.classList.remove('form-hint--info');
    tipEl.classList.add('form-hint--muted');
    return;
  }

  const montoEfectivo = Math.min(monto, saldo);
  tipEl.classList.remove('form-hint--muted');
  tipEl.classList.add('form-hint--info');

  if (montoEfectivo >= saldo) {
    tipEl.textContent = '¡Con este abono saldas esta deuda por completo!';
    return;
  }

  if (form.dataset.tarjeta === '1') {
    const resto       = saldo - montoEfectivo;
    const tasaMensual = tasaMensualDecimal(form.dataset.tasa, form.dataset.tasaUnidad);
    const interes     = Math.round(resto * tasaMensual);
    tipEl.textContent = interes > 0
      ? `Quedan ${f(resto)} en la tarjeta. Con la tasa que registraste, ese saldo genera unos ${f(interes)} de intereses el próximo mes.`
      : `Quedan ${f(resto)} en la tarjeta: lo que no pagues del total genera intereses hasta el próximo corte.`;
    return;
  }

  if (cuota > 0) {
    // GAS.14e (ADR 189 D5, regla 5): los meses salen con los intereses (antes
    // saldo / cuota, sin ellos). Con una entidad que cobra interés el abono
    // tiene dos formas y la entidad decide cuál ofrece. Sin tasa no se inventa.
    const id = form.querySelector('[name="compromisoId"]')?.value;
    const deuda = (S.compromisos ?? []).find(c => c.id === id);
    const entidad = deuda?.tipo === 'deuda-entidad';
    const tasaConocida = !(entidad && (deuda.tasa === null || deuda.tasa === undefined));
    const tasaEA = deuda && tasaConocida ? tasaEADe(deuda) : 0;
    const efecto = efectoAbonoUnico({ saldo, tasaEA, cuota }, montoEfectivo);
    const mesesMenos = efecto?.plazo.mesesMenos ?? 0;
    if (mesesMenos > 0) {
      const etiqueta = mesesMenos === 1 ? '1 mes antes' : `${mesesMenos} meses antes`;
      if (entidad && tasaEA > 0) {
        tipEl.textContent = `Si tu entidad lo abona a plazo, terminas ${etiqueta} y te ahorras unos ${f(efecto.plazo.interesesMenos)} en intereses. Si lo abona a cuota, la cuota baja a unos ${f(efecto.cuota.cuotaNueva)}. Pregúntale cuál ofrece.`;
      } else if (!tasaConocida) {
        tipEl.textContent = `Con este abono terminas unos ${etiqueta}, sin contar intereses: no registraste la tasa.`;
      } else {
        tipEl.textContent = `Con este abono terminas ${etiqueta}.`;
      }
      return;
    }
  }

  tipEl.textContent = 'Cada abono reduce lo que debes, sin importar el monto.';
}

// ── HANDLERS ESTRATEGIA ──────────────────────────────────────────

// Handlers de la card de estrategia (F.4). En v6 la estrategia también
// define el orden de la lista de deudas, así que re-renderizamos ambas.
function _elegirEstrategia(el) {
  const estrategia = el.dataset.estrategia;
  if (estrategia !== 'avalancha' && estrategia !== 'bolaNieve') return;
  setEstrategiaUI({ estrategia });
  renderEstrategiaPago();
  renderListaCompromisos();
}

function _actualizarResumenEnVivo(el) {
  const extra = desdeMiles(el.value) ?? 0;
  // ADR 132 D10: la hoja del teléfono tiene su propio recuadro y su botón.
  if (refrescarExtraPlan(extra, getEstrategiaUI())) return;
  const resumen = document.querySelector('.estrategia-card__resumen-extra');
  if (!resumen) return;

  // GAS.14e (ADR 189 D5): las mismas deudas que compara la tarjeta.
  const deudas = deudasSimulables(S.compromisos);
  if (deudas.length < 2) return;

  const sinExtra = compararEstrategias(deudas, 0);
  const conExtra = extra > 0 ? compararEstrategias(deudas, extra) : null;
  const tmp = document.createElement('div');
  tmp.innerHTML = renderResumenExtra(sinExtra, conExtra, extra);
  const nuevo = tmp.firstElementChild;
  if (nuevo) resumen.replaceWith(nuevo);

  // D.9/D.15d-2: el botón "Aplicar este aumento" vive en la palanca "Aumentar la
  // cuota", siempre visible. Se habilita con cualquier extra > 0 (subir la cuota
  // siempre ayuda). Solo actúa si el input de la palanca está en pantalla.
  const btn = document.querySelector('[data-action="aplicar-aumento-cuota"]');
  if (btn) btn.disabled = !(extra > 0);
}

// ── HANDLERS PANEL DE ALTERNATIVAS (D.8) ─────────────────────────

/** Alterna el panel de alternativas del bloque inviable (botón único). */
function _abrirPanelAlternativas() {
  const { panelAlternativasAbierto } = getEstrategiaUI();
  setEstrategiaUI({ panelAlternativasAbierto: !panelAlternativasAbierto });
  renderEstrategiaPago();
}

/** Cambia la alternativa visible en el selector (una a la vez). */
function _elegirAlternativa(el) {
  const alternativa = el.dataset.alternativa;
  if (alternativa !== 'aumentar' && alternativa !== 'renegociar' && alternativa !== 'consolidar') return;
  // ADR 132 D10: en la hoja del teléfono cada opción es una fila que se abre
  // y se cierra; en la tarjeta de escritorio siempre hay una activa.
  const cerrar = el.dataset.plegable === '1' && getEstrategiaUI().alternativaActiva === alternativa;
  setEstrategiaUI({ alternativaActiva: cerrar ? null : alternativa });
  renderEstrategiaPago();
}

// ── HANDLERS AUMENTAR LA CUOTA (D.9) ─────────────────────────────

/**
 * Input del extra dentro del bloque inviable ("Aumenta tu cuota"). Commitea el
 * valor a estado en vivo (sin re-render) para no perder el clic en "Aplicar",
 * y actualiza el resumen + el estado del botón. Usa su propia acción para no
 * disparar el re-render que sí hace el acelerador del plan viable al blur.
 */
function _actualizarRemedioExtraEnVivo(el) {
  // GAS.15a: escrito en "Otro", el extra queda elegido (aunque sea 0).
  setEstrategiaUI({ extraMensual: desdeMiles(el.value) ?? 0, extraElegido: true });
  _actualizarResumenEnVivo(el);
}

/**
 * Aplica el aumento de cuota (D.9): reparte el extra automáticamente
 * (`repartirExtraEnCuotas`: cubre déficits, remanente a la mayor tasa) y escribe
 * la nueva `cuotaMensual` sobre cada deuda afectada. Es la tercera superficie de
 * "simular → aplicar" (tras D.3a/D.3b); muta `S`, por eso pide confirmación que
 * nombra cada deuda y su nueva cuota. Lee el extra del input en vivo al hacer clic.
 */
async function _aplicarAumentoCuota() {
  const input = document.getElementById('estrategia-extra');
  const extra = input ? (desdeMiles(input.value) ?? 0) : getEstrategiaUI().extraMensual;
  await _aumentarCuotas(extra, getEstrategiaUI().estrategia ?? 'avalancha');
}

/**
 * Reparte `extra` en las cuotas (cubre lo que crece y el resto a la deuda que
 * el orden ataca primero) y lo guarda tras confirmar. Devuelve true si se
 * aplicó. Lo usan la palanca de escritorio y "Aplicar este plan" (GAS.15a).
 *
 * @param {number} extra
 * @param {'avalancha'|'bolaNieve'} estrategia
 * @returns {Promise<boolean>}
 */
async function _aumentarCuotas(extra, estrategia) {
  if (!Number.isFinite(extra) || extra <= 0) return false;

  // GAS.14e (ADR 189 D5): el reparto, sobre las deudas que simuló el plan.
  const deudas = deudasSimulables(S.compromisos);
  const { incrementos } = repartirExtraEnCuotas(deudas, extra, estrategia);
  if (incrementos.length === 0) return false;

  const lista = incrementos
    .map(i => `${i.descripcion} sube de ${f(i.cuotaActual)} a ${f(i.cuotaNueva)}/mes`)
    .join('; ');
  const ok = await confirmar({
    titulo:         'Aumentar tu cuota',
    mensaje:        `Repartiremos ${f(extra)} extra al mes así: ${lista}. Esa nueva cuota se usará en tus pagos programados y al distribuir tu ingreso. Aplícalo solo si puedes sostener el aumento.`,
    confirmarTexto: 'Aplicar aumento',
    peligroso:      false,
  });
  if (!ok) return false;

  for (const i of incrementos) {
    editar('compromisos', i.id, { cuotaMensual: i.cuotaNueva });
  }

  // El extra ya quedó incorporado a las cuotas: se resetea para no contarlo dos
  // veces en la simulación. Se cierra el panel para volver al estado limpio.
  setEstrategiaUI({ extraMensual: 0, panelAlternativasAbierto: false });
  _renderTodo();

  const n = incrementos.length;
  announce(n === 1
    ? 'Tu cuota mensual aumentó. Finko la usará en tus próximos pagos.'
    : `Aumentaste la cuota de ${n} deudas. Finko las usará en tus próximos pagos.`);
  return true;
}

// ── HANDLERS: LA HOJA DEL PLAN (GAS.15a, ADR 190) ───────────────

/** Cambia de vista dentro de la hoja y lleva el foco a su título. */
function _irVistaPlan(vista) {
  setEstrategiaUI({ vistaPlan: vista, alternativaActiva: null });
  renderEstrategiaPago();
  const body = document.getElementById('plan-salida-body');
  if (body) body.scrollTop = 0;
  document.getElementById('plan-hoja-titulo')?.focus({ preventScroll: true });
}

/** Un chip de "Puedes poner de más cada mes"; "Otro" abre el monto. */
function _elegirExtraPlan(el) {
  const v = el.dataset.monto;
  if (v === 'otro') setEstrategiaUI({ extraOtro: true });
  else setEstrategiaUI({ extraMensual: Number(v) || 0, extraElegido: true, extraOtro: false });
  renderEstrategiaPago();
  if (v === 'otro') document.getElementById('estrategia-extra')?.focus();
}

/**
 * "Aplicar este plan": con extra, sube las cuotas (confirma antes) con el
 * reparto del orden elegido; sin extra, deja ese orden para tus deudas.
 */
async function _aplicarPlan() {
  const ui = getEstrategiaUI();
  const { estrategia, extra, nombre } = eleccionDelPlan(analisisDelPlan(), ui);
  if (extra > 0) {
    const ok = await _aumentarCuotas(extra, estrategia);
    if (!ok) return;
  }
  setEstrategiaUI({ estrategia, extraMensual: 0, extraElegido: false, extraOtro: false, vistaPlan: 'recomendacion', alternativaActiva: null });
  const overlay = document.getElementById('modal-plan-salida');
  if (overlay && 'open' in overlay.dataset) cerrarModal(overlay);
  renderSmart(_renderTodo, 'compromisos');
  mostrarToast({
    titulo: `Plan aplicado: ${nombre}`,
    detalle: extra > 0
      ? `Tus cuotas suben ${f(extra)} al mes en total.`
      : 'Tus deudas quedan en ese orden; lo que liberes pasa a la siguiente.',
  });
}

// ── HANDLERS RENEGOCIAR TASA (D.3a) ──────────────────────────────

/** Cambia la deuda elegida en la herramienta de renegociar; resetea la tasa
 *  escrita (su unidad puede diferir entre entidad y personal). */
function _cambiarRenegociarDeuda(el) {
  setEstrategiaUI({ renegociarDeudaId: el.value, renegociarTasaPct: 0 });
  renderEstrategiaPago();
}

/**
 * Actualiza en vivo la comparación de renegociación al escribir la nueva tasa.
 * Commitea el valor a estado (sin re-render) por dos razones: que sobreviva a
 * un re-render por otra causa, y que el clic en "Aplicar" no compita con un
 * re-render por `change` (blur) que reemplazaría el botón a mitad de clic.
 */
function _actualizarRenegociacionEnVivo(el) {
  setEstrategiaUI({ renegociarTasaPct: el.value });

  const cont = document.querySelector('.estrategia-card__renegociar-comparativa');
  if (!cont) return;

  const deudaId = el.dataset.deuda;
  const unidad  = el.dataset.unidad;
  const pct     = Number(el.value) || 0;

  const deuda = filtrarDeudasPagables(S.compromisos).find(d => d.id === deudaId);
  if (!deuda) return;

  const nuevaEA = unidad === 'mensual' ? tasaMensualToEA(pct / 100) : pct / 100;
  const sim = pct > 0 ? simularRenegociacion(deuda, nuevaEA) : null;
  cont.innerHTML = renderComparativaRenegociacion(sim, pct, unidad);

  const btn = document.querySelector('[data-action="aplicar-renegociacion"]');
  if (btn) btn.disabled = !(sim && sim.mejora);
}

/**
 * Aplica la nueva tasa a la deuda: escribe `tasa` + `tasaUnidad` en S. Es la
 * única acción de la simulación que muta datos (ADR 011, Revisión D.3); por eso
 * pide confirmación explícita. Lee el valor del input en vivo al hacer clic.
 */
async function _aplicarRenegociacion(el) {
  const deudaId = el.dataset.deuda;
  const unidad  = el.dataset.unidad === 'mensual' ? 'mensual' : 'EA';
  if (!deudaId) return;

  const input = document.getElementById('renegociar-tasa');
  const pct = Number(input?.value);
  if (!Number.isFinite(pct) || pct < 0) return;

  const deuda = S.compromisos.find(c => c.id === deudaId);
  if (!deuda) return;

  const ok = await confirmar({
    titulo:         'Aplicar nueva tasa',
    mensaje:        `¿Actualizar la tasa de "${deuda.descripcion}" a ${pct}% ${unidad}? Reemplaza la tasa registrada y recalcula tu plan. Confírmala con tu entidad antes de hacerlo.`,
    confirmarTexto: 'Aplicar',
    peligroso:      false,
  });
  if (!ok) return;

  editar('compromisos', deudaId, { tasa: pct / 100, tasaUnidad: unidad });
  setEstrategiaUI({ renegociarTasaPct: 0 });
  _renderTodo();
  announce(`Tasa de "${deuda.descripcion}" actualizada a ${pct}% ${unidad}.`);
}

// ── HANDLERS CONSOLIDAR DEUDAS (D.3b) ────────────────────────────

/**
 * Actualiza en vivo la comparación de consolidación al escribir la tasa o la
 * cuota del crédito nuevo. Lee ambos inputs (no solo el que disparó el evento)
 * y commitea a estado, sin re-render, por la misma razón que renegociar: que el
 * clic en "Consolidar" no compita con un re-render por `change` (blur).
 */
function _actualizarConsolidacionEnVivo() {
  const cont = document.querySelector('.estrategia-card__consolidar-comparativa');
  if (!cont) return;

  const tasaPct = Number(document.getElementById('consolidar-tasa')?.value) || 0;
  const cuota   = desdeMiles(document.getElementById('consolidar-cuota')?.value) ?? 0;
  const costos  = desdeMiles(document.getElementById('consolidar-costos')?.value) ?? 0;
  setEstrategiaUI({ consolidarTasaPct: tasaPct, consolidarCuota: cuota, consolidarCostos: costos });

  // GAS.14e (ADR 189 D5, regla 6): solo las deudas con interés y tasa conocida.
  const deudas = deudasUnibles(S.compromisos);
  const sim = (tasaPct > 0 && cuota > 0)
    ? simularConsolidacion(deudas, { tasaEA: tasaPct / 100, cuota, costos })
    : null;
  cont.innerHTML = renderComparativaConsolidacion(sim);

  const btn = document.querySelector('[data-action="aplicar-consolidacion"]');
  if (btn) btn.disabled = !(sim && sim.mejora);
}

/**
 * Aplica la consolidación: crea una deuda nueva (crédito de consolidación) con
 * el saldo sumado y archiva (activo:false) las deudas consolidadas. Muta varios
 * registros, así que pide una confirmación explícita y clara.
 */
async function _aplicarConsolidacion() {
  const tasaPct = Number(document.getElementById('consolidar-tasa')?.value);
  const cuota   = desdeMiles(document.getElementById('consolidar-cuota')?.value) ?? 0;
  if (!(tasaPct >= 0) || !(cuota > 0)) return;
  const costos = desdeMiles(document.getElementById('consolidar-costos')?.value) ?? 0;

  // GAS.14e (ADR 189 D5, regla 6): se juntan y se archivan solo las deudas con
  // interés y tasa conocida; una personal sin interés queda como está.
  const deudas = deudasUnibles(S.compromisos);
  if (deudas.length < 2) return;

  // Confirmar contra la simulación real: solo aplicar si mejora.
  const sim = simularConsolidacion(deudas, { tasaEA: tasaPct / 100, cuota, costos });
  if (!sim || !sim.mejora) return;

  const saldoTotal = deudas.reduce((a, d) => a + (Number(d.saldo) || 0), 0);
  const n = deudas.length;
  const nombres = deudas.map(d => d.descripcion).join(', ');

  const ok = await confirmar({
    titulo:         'Consolidar tus deudas',
    mensaje:        `¿Crear un crédito de consolidación de ${f(saldoTotal)} a ${tasaPct}% EA con cuota ${f(cuota)}/mes y archivar estas ${n} deudas (${nombres})? Hazlo solo cuando tengas el crédito aprobado: cambia tus deudas registradas.`,
    confirmarTexto: 'Consolidar',
    peligroso:      false,
  });
  if (!ok) return;

  // Crear el crédito nuevo (entidad: tasa EA) antes de archivar las consolidadas.
  guardar('compromisos', {
    descripcion:  'Crédito de consolidación',
    frecuencia:   'Mensual',
    diaPago:      Math.min(new Date().getDate(), 28),
    tipo:         'deuda-entidad',
    activo:       true,
    saldoTotal,
    cuotaMensual: cuota,
    categoria:    null,
    tasa:         tasaPct / 100,
    tasaUnidad:   'EA',
  });
  for (const d of deudas) {
    editar('compromisos', d.id, { activo: false });
  }

  setEstrategiaUI({ consolidarTasaPct: 0, consolidarCuota: 0, consolidarCostos: 0 });
  _renderTodo();
  updSaldo();
  announce(`${n} deudas consolidadas en un crédito nuevo de ${f(saldoTotal)}.`);
}

// ── HANDLERS: PAGO EN LOTE (ficha 05, ADR 069: mudado desde Agenda) ──

/**
 * Pagos pendientes (vencidos o de hoy, sin cubrir) del mes, leídos de S. Se
 * recalcula en cada paso del flujo (abrir el modal, confirmar) en vez de
 * confiar en lo que el DOM traía: entre una cosa y otra el usuario pudo pagar
 * uno desde el detalle del día del Calendario, o eliminarlo.
 *
 * El conjunto, el monto y el estado de cada fila son los de
 * `pagosPendientesDelMes` (OB.1, ADR 151): la misma fuente que Atención hoy,
 * el panel de Inicio y la banda del Calendario.
 *
 * @param {string} prefijoMes 'YYYY-MM'
 * @returns {ReturnType<typeof pagosPendientesDelMes>}
 */
function _pendientesDelMes(prefijoMes) {
  return pagosPendientesDelMes(S.compromisos ?? [], S.gastos ?? [], prefijoMes, hoy());
}

/**
 * Abre el modal del lote con todos los pendientes marcados. Es la puerta que
 * usa tanto el CTA propio de "Por pagar" como "Pagar los N" de "Pendientes
 * del mes" en Inicio (mismo dominio ahora: llamada directa, sin EventBus).
 *
 * @param {string} prefijoMes 'YYYY-MM' del mes a liquidar.
 */
function _abrirLote(prefijoMes, marcados = null, tipo = null) {
  const prefijo    = prefijoMes || _prefijoMesActual();
  // ADR 179 D1: desde una pestaña, el lote trae solo los de su tipo.
  const tipoDe     = new Map((S.compromisos ?? []).map(c => [c.id, c.tipo]));
  const pendientes = _pendientesDelMes(prefijo).filter(p => !tipo
    || (tipo === 'fijo' ? tipoDe.get(p.id) === 'fijo' : tipoDe.get(p.id) !== 'fijo'));

  if (pendientes.length === 0) {
    // El estado cambió desde otra pestaña/sección: repintar y no abrir nada.
    announce('No quedan pagos pendientes sin registrar.');
    _renderTodo();
    return;
  }

  const overlay = document.getElementById('modal-pago-lote');
  const body    = document.getElementById('modal-pago-lote-body');
  if (!overlay || !body) return;

  // OB.1: el título dice el estado del conjunto ("Pagos vencidos" o "Pagos
  // para hoy", también con lo vencido dentro, AH.1e), como el grupo de
  // Atención hoy que abrió este modal.
  const titulo = document.getElementById('modal-pago-lote-title');
  if (titulo) titulo.textContent = tituloObligaciones(resumenObligaciones(pendientes));
  // GAS.20f (ADR 209 D12): en el teléfono, el lote es su papel.
  const tel = window.matchMedia?.('(max-width: 1023px)').matches ?? false;
  body.innerHTML   = renderFormPagoLote(pendientes, marcados, { papel: tel });
  body.dataset.mes = prefijo;
  _actualizarTotalLote();
  abrirModal(overlay);
}

/**
 * CTA de la tarjeta del lote en "Por pagar".
 * @param {HTMLElement} el - botón con data-mes del mes a liquidar.
 */
function _pagarLote(el) {
  _abrirLote(el?.dataset?.mes || _prefijoMesActual(), null, el?.dataset?.tipo || null);
}

/**
 * GAS.20f (ADR 209 D12): la cuenta que propone el lote: la habitual si todos
 * los marcados la comparten (HF.2a); si no, la de mayor saldo. La misma que
 * traía marcada "¿Desde qué cuenta pagas?".
 * @param {string[]} ids
 * @returns {import('../../core/state.js').Cuenta|null}
 */
function _cuentaDelLote(ids) {
  const activas = (S.cuentas ?? []).filter(c => c.activa !== false);
  if (activas.length === 0) return null;
  const habituales = new Set(ids.map(id => cuentaHabitualDe(id, S.gastos, S.cuentas)));
  return cuentaPropuesta(activas, habituales.size === 1 ? [...habituales][0] : null) ?? null;
}

/**
 * Recalcula el total y el texto del botón según lo que quede marcado.
 * Solo toca los nodos del resumen: repintar el cuerpo entero desmarcaría las
 * casillas del usuario.
 */
function _actualizarTotalLote() {
  const body = document.getElementById('modal-pago-lote-body');
  if (!body) return;

  const todos    = body.querySelectorAll('.lote-row__check').length;
  const marcados = [...body.querySelectorAll('.lote-row__check:checked')];
  const total    = marcados.reduce((acc, ch) => acc + (Number(ch.dataset.loteMonto) || 0), 0);

  // INI.2c (ADR 152 D5): el pie dice "Total a pagar", cuántos van de cuántos
  // y la cifra; el botón, "Pagar los N". Sin nada marcado, el botón se
  // apaga y pide elegir uno.
  const vacio   = marcados.length === 0;
  const totalEl = body.querySelector('[data-role="lote-total"]');
  if (totalEl) totalEl.textContent = f(total);
  const conteo = body.querySelector('[data-role="lote-conteo"]');
  if (conteo) conteo.textContent = `${marcados.length} de ${todos} ${todos === 1 ? 'seleccionado' : 'seleccionados'}`;

  // GAS.20f (ADR 209 D12): en el papel, el botón dice cuántos pagos.
  const papel = body.querySelector('.pago-papel') !== null;
  const textoEl = body.querySelector('[data-role="lote-cta-texto"]');
  if (textoEl) {
    textoEl.textContent = vacio
      ? 'Elige al menos un pago'
      : marcados.length === 1 ? 'Pagar 1 pago' : papel ? `Pagar ${marcados.length} pagos` : `Pagar los ${marcados.length}`;
  }

  const btn = body.querySelector('.lote-pie__pagar');
  if (btn) btn.disabled = marcados.length === 0;
  if (papel) _pintarPapelLote(body, marcados.map(ch => ch.dataset.loteId), total);
}

/**
 * GAS.20f (ADR 209 D12): "Pagas en total" con su lectura y "Sale de" con lo
 * que le queda a la cuenta (en ámbar si no alcanza). Con una sola cuenta,
 * "Sale de" no se toca: no hay otra que elegir.
 * @param {HTMLElement} body
 * @param {string[]} ids los marcados.
 * @param {number} total
 */
function _pintarPapelLote(body, ids, total) {
  const cifra = body.querySelector('[data-role="lote-cifra"]');
  if (cifra) cifra.innerHTML = htmlCifraPapel('Pagas en total', total);
  const sale = body.querySelector('[data-role="lote-sale"]');
  const caja = body.querySelector('[data-role="lote-sale-caja"]');
  const cuenta = ids.length > 0 ? _cuentaDelLote(ids) : null;
  if (caja) caja.hidden = !cuenta;
  if (!sale || !cuenta) return;
  const varias = (S.cuentas ?? []).filter(c => c.activa !== false).length > 1;
  const nombre = nombreCortoCuenta(cuenta);
  const s = saleDePapel({ nombre, saldo: cuenta.saldo }, total, { chev: varias });
  sale.innerHTML = s.html;
  sale.disabled = !varias;
  sale.classList.toggle('papel__fila--alerta', !s.alcanza);
  sale.setAttribute('aria-label', `Sale de ${nombre}. ${s.sub}.${varias ? ' Elegir otra cuenta' : ''}`);
}

/**
 * Registra en un solo movimiento los pagos marcados en el modal.
 *
 * Resuelve la cuenta **una sola vez para el grupo** (ese es el punto de la
 * tarjeta: hoy son ~5 toques por gasto) usando el mismo
 * `resolverPagoConSelector` del pago individual de Agenda, y después reparte
 * esos splits entre los items con `asignarSplitsPorItem`: cada compromiso
 * conserva su propio gasto vinculado, que es lo que hace funcionar el badge
 * "Ya pagaste este mes" del Calendario y el progreso del hero. Un item puede
 * quedar a caballo entre dos cuentas; entonces genera dos gastos, igual que
 * un pago individual repartido.
 *
 * La fecha de cada pago sigue la regla de BUG-015 (`fechaPagoDelMes`, en
 * `infra/pago-compromiso.js`): mes en curso → hoy; mes pasado → la ocurrencia
 * de ese mes. El descuento de las cuentas ocurre ahora en ambos casos.
 *
 * El modal se cierra ANTES de pedir la cuenta: el selector es otro overlay con
 * su propio `trapFocus`, y apilarlos dejaría el foco atrapado en el de abajo al
 * cerrarse el de arriba. Si el usuario cancela ahí, vuelve a "Por pagar" con la
 * tarjeta del lote intacta (un toque para reintentar).
 */
async function _confirmarLote(_el, { elegir = false } = {}) {
  const body = document.getElementById('modal-pago-lote-body');
  if (!body) return;
  // GAS.20f (ADR 209 D12): en el papel, "Sale de" ya dice de dónde sale.
  const papel = body.querySelector('.pago-papel') !== null;

  const prefijo = body.dataset.mes || _prefijoMesActual();
  const ids = [...body.querySelectorAll('.lote-row__check:checked')]
    .map(ch => ch.dataset.loteId)
    .filter(Boolean);
  if (ids.length === 0) return;

  const overlay = document.getElementById('modal-pago-lote');
  if (overlay) cerrarModal(overlay);

  // La fuente de verdad es S, no el DOM que se pintó al abrir el modal.
  const pendientes = _pendientesDelMes(prefijo).filter(p => ids.includes(p.id));
  if (pendientes.length === 0) {
    announce('No quedan pagos pendientes sin registrar.');
    _renderTodo();
    return;
  }

  // MON.1 (ADR 222): los fijos en otra moneda del lote abren "¿Cuánto te
  // cobraron?": una tasa por moneda (la de referencia, al día si hay red) y
  // lo cobrado de cada uno, que trae lo estimado. `montoAntes` es lo que dijo
  // el conjunto, para la defensa de INI.3 de abajo.
  const montoAntes = new Map(pendientes.map(p => [p.id, p.monto]));
  const enOtra = pendientes
    .map(p => ({ p, comp: (S.compromisos ?? []).find(c => c.id === p.id) }))
    .filter(x => esFijoEnOtraMoneda(x.comp));
  let cobro = null;
  if (enOtra.length > 0) {
    cobro = await pedirCobroDeFijos(enOtra.map(x => ({ comp: x.comp, periodos: Number(x.p.periodos) || 1 })));
    if (!cobro) return;
    for (const { p, comp } of enOtra) p.monto = cobro.reales[comp.id];
  }

  const total = pendientes.reduce((acc, p) => acc + p.monto, 0);
  // HF.2a: si todos los del lote salen de la misma cuenta habitual, el
  // selector abre en ella; si no coinciden, no hay una que proponer.
  const habituales = new Set(pendientes.map(p => cuentaHabitualDe(p.id, S.gastos, S.cuentas)));
  const preferidaId = habituales.size === 1 ? [...habituales][0] : null;
  // GAS.20f: con el papel, "Pagar 3 pagos" sale de la cuenta que dice "Sale
  // de" si le alcanza; tocar "Sale de", o una que no alcanza, abre la hoja de
  // la cuenta, que sigue diciendo qué hacer si no alcanza (INI.3).
  const propuesta = papel && !elegir ? _cuentaDelLote(ids) : null;
  const directo = propuesta && (Number(propuesta.saldo) || 0) >= total
    ? [{ cuentaId: propuesta.id, monto: total }]
    : null;
  // OB.1: el contexto no repite cuántos ni en qué estado (el usuario los
  // acaba de marcar) y no puede decir "vencidos" de lo que vence hoy.
  // INI.2d (ADR 152 D6): la hoja de la cuenta trae "Volver", que regresa a
  // esta hoja con las mismas casillas.
  const splits = directo ?? await resolverPagoConSelector(
    S.cuentas,
    total,
    pendientes.length === 1 ? 'registrar este pago' : 'registrar estos pagos',
    { preferidaId, volver: true },
  );
  if (splits === VOLVER) {
    _abrirLote(prefijo, ids);
    return;
  }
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

  // INI.3 (ADR 153 D6): mientras el usuario elegía la cuenta pudo entrar el
  // mismo pago por otro lado (otra pestaña, la nube, un segundo toque). Se
  // vuelve a mirar S: si algún pago ya no está pendiente o cambió su monto,
  // no se registra nada y la lista se repinta. Así nada se paga dos veces.
  const vigentes = new Map(_pendientesDelMes(prefijo).map(p => [p.id, p.monto]));
  if (pendientes.some(p => vigentes.get(p.id) !== montoAntes.get(p.id))) {
    announce('Algunos de estos pagos cambiaron mientras elegías la cuenta. Revisa la lista y vuelve a intentarlo.');
    _renderTodo();
    _renderDashboardPanels();
    return;
  }

  const pagos = [];
  for (const asignado of asignarSplitsPorItem(pendientes, splits)) {
    if (asignado.partes.length === 0) continue;
    const comp = S.compromisos.find(c => c.id === asignado.id);
    if (!comp) continue;
    const fecha = fechaPagoDelMes(comp, prefijo);
    if (!fecha) continue; // mes futuro: defensa en profundidad (BUG-015)
    // GAS.12b (ADR 187 D2): un fijo con varios vencimientos pendientes los
    // paga todos; el gasto dice cuántos cubre.
    const periodos = pendientes.find(p => p.id === asignado.id)?.periodos ?? 1;
    pagos.push({ comp, fecha, partes: asignado.partes, periodos, ...(cobro && esFijoEnOtraMoneda(comp) ? { cotizacion: cobro.cotizaciones[comp.moneda] } : {}) });
  }
  if (pagos.length === 0) return;

  const deAntes = new Set(S.gastos.map(g => g.id));
  const tasas = pagos.filter(p => p.cotizacion).map(({ comp: { id, monto, tasaCambio = null, tasaFecha = null, tasaFuente = null, tasaIndirecta = null } }) => ({ id, monto, tasaCambio, tasaFecha, tasaFuente, tasaIndirecta }));
  aplicarPagosCompromisos(pagos);
  const quedaron = quedoElPago({
    id: null,
    deshacer: () => {
      for (const { id } of S.gastos.filter(g => !deAntes.has(g.id))) aplicarDeshacer(planDeshacer(S, id));
      for (const { id, ...antes } of tasas) editar('compromisos', id, antes);
    },
    reintentar: () => _abrirLote(prefijo, ids),
  });

  _renderTodo();
  _renderDashboardPanels();
  updSaldo();
  if (!quedaron) return;
  announce(pagos.length === 1
    ? `1 pago registrado por ${f(total)}.`
    : `${pagos.length} pagos registrados por ${f(total)}.`);
}

// ── INICIALIZACIÓN ───────────────────────────────────────────────

/**
 * MON.1 (ADR 222): pone al día la tasa de los fijos en otra moneda (una
 * consulta por moneda, a lo sumo cada 12 horas) y sus pesos estimados, que
 * leen el calendario, los presupuestos y "Por pagar". Los pagos ya hechos no
 * cambian. Sin red, todo queda como estaba.
 */
async function _refrescarFijosEnOtraMoneda() {
  const fijos = (S.compromisos ?? []).filter(c => c.activo !== false && esFijoEnOtraMoneda(c));
  if (fijos.length === 0) return;
  await actualizarCotizaciones(fijos.map(c => c.moneda));
  for (const c of fijos) {
    const cot = cotizacionDe(c.moneda);
    if (!cot || (cot.tasa === Number(c.tasaCambio) && cot.fecha === c.tasaFecha)) continue;
    editar('compromisos', c.id, {
      tasaCambio: cot.tasa, tasaFecha: cot.fecha, tasaFuente: cot.fuente, tasaIndirecta: cot.indirecta === true,
      monto: pesosDe(c.montoOriginal, cot.tasa),
    });
  }
}

export function initCompromisos() {
  // MON.1: al abrir y al volver la conexión, las tasas de los fijos en otra moneda.
  setTimeout(_refrescarFijosEnOtraMoneda, 0);
  window.addEventListener('online', () => { _refrescarFijosEnOtraMoneda(); });
  registrarAccion('nuevo-compromiso',        _nuevoCompromiso);
  registrarAccion('editar-compromiso',       _editarCompromiso);
  registrarAccion('eliminar-compromiso',     _eliminarCompromiso);
  registrarAccion('abrir-abono',             _abrirAbono);
  registrarAccion('abrir-avance',            _abrirAvance);
  registrarAccion('archivar-compromiso',     _archivarCompromiso);
  registrarAccion('elegir-estrategia',       _elegirEstrategia);
  registrarAccion('abrir-panel-alternativas', _abrirPanelAlternativas);
  registrarAccion('elegir-alternativa',      _elegirAlternativa);
  registrarAccion('aplicar-aumento-cuota',   _aplicarAumentoCuota);
  registrarAccion('aplicar-plan',            _aplicarPlan);
  registrarAccion('plan-ver-comparar',       () => _irVistaPlan('comparar'));
  registrarAccion('plan-ver-como',           () => _irVistaPlan('como'));
  registrarAccion('plan-volver',             () => _irVistaPlan('recomendacion'));
  registrarAccion('plan-elegir-extra',       _elegirExtraPlan);
  registrarAccion('aplicar-renegociacion',   _aplicarRenegociacion);
  registrarAccion('aplicar-consolidacion',   _aplicarConsolidacion);
  registrarAccion('comp-elegir-tipo',        _elegirTipoDeuda);

  // ADR 080 D6: los cuatro chips de la lente, que la ficha 05 especificó y
  // dejó sin construir.
  registrarAccion('comp-filtrar',            _filtrarPorPagar);
  // GAS.8e (ADR 182 D5): las dos puertas de Deudas (entidades y personas).
  registrarAccion('deudas-grupo', (el) => {
    setGrupoDeudas(el?.dataset?.grupo);
    _renderTodo();
  });

  // Ficha 05 (ADR 069): "Por pagar" es la única entrada para crear un
  // compromiso, de cualquiera de los tres tipos. Un botón abre la hoja de
  // elección; cada chip lleva a su modal (deuda reusa el ya existente; fijo
  // el suyo, mudado de Agenda).
  registrarAccion('comp-elegir-tipo-nuevo',    _elegirTipoNuevo);
  registrarAccion('comp-elegir-tipo-nuevo-mano', _elegirTipoNuevoAMano);
  // DIC.3 (ADR 243): lo que se le cuenta a Finko (o una cuenta escaneada)
  // llega con sus datos por `registrar-abrir`.
  registrarAccion('comp-nuevo-fijo-con-datos', _nuevoGastoFijoConDatos);
  registrarAccion('comp-nueva-deuda-con-datos', _nuevaDeudaConDatos);
  registrarAccion('comp-elegir-tipo-nuevo-ir', _elegirTipoNuevoIr);
  // ORI.1d (ADR 215 D3): "¿Es la cuota de un crédito?" desde el fijo abre la
  // deuda con una entidad con lo que pagas ya puesto como cuota.
  registrarAccion('comp-fijo-a-deuda', (el) => {
    const monto = el?.closest('form')?.querySelector('[name="monto"]')?.value ?? '';
    const fijo = document.getElementById('modal-gasto-fijo');
    if (fijo) cerrarModal(fijo);
    _elegirTipoNuevoIr({ dataset: { tipo: 'deuda-entidad' } });
    const cuota = document.querySelector('#form-compromiso [name="cuotaMensual"]');
    if (cuota && monto) {
      cuota.value = monto;
      cuota.dispatchEvent(new Event('input', { bubbles: true }));
    }
  });

  // Gasto fijo (ficha 05, ADR 069): crear/editar son de "Por pagar"; el botón
  // "Editar" del detalle del día del Calendario sigue abriendo el mismo
  // modal (mismo patrón que "Abonar" con una deuda). Eliminar reusa el
  // handler genérico `_eliminarCompromiso` (ya soporta cualquier tipo).
  registrarAccion('nuevo-gasto-fijo',    _nuevoGastoFijo);
  registrarAccion('agenda-editar-fijo',  _editarGastoFijo);
  registrarAccion('agenda-eliminar-fijo', _eliminarCompromiso);

  // Pago en lote (ficha 05, ADR 069: mudado desde Agenda). "Pagar los N" de
  // "Pendientes del mes" en Inicio y el CTA propio de "Por pagar" llaman al
  // mismo handler directo: mismo dominio, ya no hace falta EventBus.
  registrarAccion('inicio-pagar-lote',        () => _abrirLote(hoy().slice(0, 7)));
  // INI.7b (ADR 184 D2): la fila de un pago en Atención hoy abre el lote con
  // solo ese pago marcado.
  registrarAccion('inicio-pagar-uno', (el) => _abrirLote(hoy().slice(0, 7), el?.dataset?.id ? [el.dataset.id] : null));
  registrarAccion('compromisos-pagar-lote',   _pagarLote);
  registrarAccion('compromisos-ver-plan',     _verPlanSalida);
  registrarAccion('comp-nuevo-fijo-sugerido', (el) => _nuevoGastoFijo({
    categoria: el?.dataset?.categoria ?? '',
    nombre: el?.dataset?.nombre ?? '',
  }));
  // PAG.1 (ADR 175 D2 y D3): copiar y ver el dato para pagar, en la ficha del
  // pago. Copiar no cierra la hoja: al volver del banco, se marca pagado.
  registrarAccion('pago-copiar', _copiarDatoPago);
  registrarAccion('pago-ver', (el) => {
    const d = _datoPagoDe(el);
    if (!d) return;
    const span = document.createElement('span');
    span.className = 'detalle-cuenta__valor';
    span.textContent = textoLlave(d.tipo, d.valor, { ver: true });
    el.replaceWith(span);
  });
  // AVC.1d (ADR 169 D6): deshacer un avance desde la hoja de su tarjeta, con
  // el mismo recorrido de "Deshacer movimiento" (MOV.3).
  registrarAccion('deshacer-avance', async (el) => {
    const hecho = await deshacerConConfirmacion(el.dataset.id, {
      titulo: 'Deshacer avance', confirmarTexto: 'Deshacer', listo: 'Avance deshecho',
    });
    if (hecho) _renderTodo();
  });
  registrarAccion('compromisos-confirmar-lote', _confirmarLote);
  // GAS.20f (ADR 209 D12): tocar "Sale de" en el papel del lote.
  registrarAccion('compromisos-lote-cuenta', (el) => _confirmarLote(el, { elegir: true }));

  // ADR 132 D7: la fila de Por pagar abre su hoja, armada con los datos del
  // compromiso (la cuota del mes, cuánto falta, la tasa y el día de pago). Es
  // la hoja de la fila (`#modal-detalle-fila`), como la del gasto (ADR 119 D2).
  registrarAccion('compromiso-detalle', (el) => {
    const c = S.compromisos.find(x => x.id === el.dataset.id);
    const hoja = document.getElementById('modal-detalle-fila');
    const cuerpo = document.getElementById('detalle-fila-body');
    if (!c || !hoja || !cuerpo) return;
    const prefijoMes = el.dataset.mes || prefijoMesBloque();
    // GAS.9d (ADR 183 D4): la fila de la tarjeta en Mis cuentas abre esta
    // misma hoja sin traer el monto: se calcula como en la fila de Deudas.
    cuerpo.innerHTML = htmlDetalleCompromiso(c, {
      prefijoMes,
      monto: el.dataset.monto !== undefined ? Number(el.dataset.monto) || 0 : montoDeLaHoja(c, prefijoMes),
    });
    abrirModal(hoja);
  });

  // GAS.12c (ADR 187 D3): "Ya lo había pagado" anota el vencimiento más
  // viejo como pagado por fuera de Finko, sin tocar ningún saldo, y deja la
  // hoja abierta con lo que falta. El aviso trae "Deshacer".
  // GAS.14c (ADR 189 D3): los pagos de un fijo o una deuda, en Movimientos.
  registrarAccion('compromiso-ver-pagos', (el) => {
    const id = el?.dataset?.id;
    if (id) EventBus.emit('movimientos:ver', { compromisoId: id });
  });
  // ETP.1 (ADR 236 D3 a D6): pausar, saltar un pago, reactivar y el último
  // pago, desde la ficha del fijo. Cada cambio repinta la ficha abierta y
  // trae "Deshacer", que devuelve las pausas y el último pago de antes.
  const _cambiarEtapa = (el, calcular) => {
    const c = S.compromisos.find(x => x.id === el.dataset.id && x.tipo === 'fijo');
    if (!c) return;
    const r = calcular(c, el.closest('.ficha-fijo__etapas'));
    if (!r) return;
    if (r.error) {
      announce(r.error);
      mostrarToast({ titulo: r.error, tono: 'alerta' });
      return;
    }
    const antes = { pausas: c.pausas ?? [], fechaFin: c.fechaFin ?? null };
    editar('compromisos', c.id, r.cambios);
    const repintar = () => {
      _renderTodo();
      _renderDashboardPanels();
      const hoja = document.getElementById('modal-detalle-fila');
      const cuerpo = document.getElementById('detalle-fila-body');
      if (hoja?.hasAttribute('data-open') && cuerpo?.querySelector('.ficha-fijo__etapas')) {
        const prefijoMes = prefijoMesBloque();
        cuerpo.innerHTML = htmlDetalleCompromiso(c, { prefijoMes, monto: montoDeLaHoja(c, prefijoMes) });
      }
    };
    repintar();
    announce(`${r.texto}: ${c.descripcion}.`);
    mostrarToast({
      titulo: r.texto,
      detalle: c.descripcion,
      accion: { texto: 'Deshacer', alTocar: () => { editar('compromisos', c.id, antes); repintar(); } },
    });
  };
  // Lo plegado de "Pausar o terminar": un botón con su panel, sin <details>.
  registrarAccion('fijo-etapas-mas', (el) => {
    const panel = document.getElementById(el.getAttribute('aria-controls'));
    if (!panel) return;
    const abrir = panel.hidden;
    panel.hidden = !abrir;
    el.setAttribute('aria-expanded', String(abrir));
  });
  registrarAccion('fijo-saltar', (el) => _cambiarEtapa(el, (c) => {
    const r = pausasConNueva(c, el.dataset.fecha, el.dataset.fecha);
    return r.error ? r : { cambios: { pausas: r.pausas }, texto: `Saltaste el pago del ${fechaLegible(el.dataset.fecha)}` };
  }));
  registrarAccion('fijo-pausar', (el) => _cambiarEtapa(el, (c, caja) => {
    const desde = caja?.querySelector('#fijo-pausa-desde')?.value ?? '';
    const hasta = caja?.querySelector('#fijo-pausa-hasta')?.value ?? '';
    // ETP.2 (ADR 236 D8): "Repetir cada año en estas fechas".
    const cadaAnio = Boolean(caja?.querySelector('#fijo-pausa-cada-anio')?.checked);
    const r = pausasConNueva(c, desde, hasta, { cadaAnio });
    if (r.error) return r;
    if (cadaAnio) return { cambios: { pausas: r.pausas }, texto: `En pausa cada año del ${fechaDiaMes(desde)} al ${fechaDiaMes(hasta)}` };
    return { cambios: { pausas: r.pausas }, texto: hasta ? `En pausa del ${fechaLegible(desde)} al ${fechaLegible(hasta)}` : `En pausa desde el ${fechaLegible(desde)}` };
  }));
  // PAU.1 (ADR 252 D2): pausar en un toque, desde hoy y hasta reanudarlo.
  registrarAccion('fijo-pausar-ya', (el) => _cambiarEtapa(el, (c) => {
    const r = pausasConNueva(c, hoy(), null);
    return r.error ? r : { cambios: { pausas: r.pausas }, texto: 'En pausa hasta que lo reanudes' };
  }));
  // PAU.1 (ADR 252 D3): "Ya no lo pago" pone el último pago ayer: lo de hoy
  // en adelante no vence y lo que ya se debía se sigue debiendo.
  registrarAccion('fijo-terminar', (el) => _cambiarEtapa(el, (c) => {
    const [a, m, d] = hoy().split('-').map(Number);
    const x = new Date(a, m - 1, d - 1);
    const ayer = `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`;
    const r = validarFechaFin(c, ayer);
    if (r.error) return { error: 'Todavía no empieza. Si ya no lo vas a pagar, elimínalo con la papelera.' };
    return { cambios: { fechaFin: r.fechaFin }, texto: 'Ya no lo pagas: no vuelve a vencer' };
  }));
  registrarAccion('fijo-reactivar', (el) => _cambiarEtapa(el, (c) =>
    ({ cambios: { pausas: pausasAlReactivar(c, hoy()) }, texto: 'Gasto fijo reanudado' })));
  registrarAccion('fijo-quitar-pausa', (el) => _cambiarEtapa(el, (c) =>
    ({ cambios: { pausas: pausasSinLa(c, el.dataset.desde, hoy()) }, texto: 'Pausa quitada' })));
  registrarAccion('fijo-fin', (el) => _cambiarEtapa(el, (c, caja) => {
    const r = validarFechaFin(c, caja?.querySelector('#fijo-fecha-fin')?.value ?? '');
    return r.error ? r : { cambios: { fechaFin: r.fechaFin }, texto: `Último pago el ${fechaLegible(r.fechaFin)}` };
  }));
  registrarAccion('fijo-quitar-fin', (el) => _cambiarEtapa(el, () =>
    ({ cambios: { fechaFin: null }, texto: 'Sin último pago' })));

  registrarAccion('fijo-ya-pagado', (el) => {
    const c = S.compromisos.find(x => x.id === el.dataset.id && x.tipo === 'fijo');
    if (!c) return;
    const [masViejo] = vencimientosSinPagar(c, S.gastos ?? [], hoy()).pendientes;
    if (!masViejo) {
      announce('No quedan pagos vencidos de este gasto fijo.');
      return;
    }
    const gastoId = anotarPagadoPorFuera(c, masViejo);
    const repintar = () => {
      _renderTodo();
      _renderDashboardPanels();
      const hoja = document.getElementById('modal-detalle-fila');
      const cuerpo = document.getElementById('detalle-fila-body');
      if (hoja?.hasAttribute('data-open') && cuerpo) {
        const prefijoMes = el.dataset.mes || prefijoMesBloque();
        cuerpo.innerHTML = htmlDetalleCompromiso(c, { prefijoMes, monto: montoDeLaHoja(c, prefijoMes) });
      }
    };
    repintar();
    const cuando = fechaLegible(masViejo);
    announce(`Anotaste el pago del ${cuando} de ${c.descripcion} como hecho por fuera de Finko.`);
    mostrarToast({
      titulo: `Pago del ${cuando} anotado`,
      detalle: 'Sin mover dinero de tus cuentas.',
      accion: {
        texto: 'Deshacer',
        alTocar: () => {
          if (!S.gastos.some(g => g.id === gastoId)) return;
          eliminar('gastos', gastoId);
          repintar();
        },
      },
    });
  });

  // El cuerpo del modal del lote se re-inyecta en cada apertura, pero el
  // contenedor persiste; por eso el listener del total cuelga de él una sola
  // vez aquí (colgarlo dentro de `_abrirLote` acumularía uno por apertura).
  document.getElementById('modal-pago-lote-body')
    ?.addEventListener('change', (e) => {
      if (e.target.classList?.contains('lote-row__check')) _actualizarTotalLote();
    });

  // D.16a (ADR 036 D7): el ojo del hero de Deudas comparte el flag
  // S.config.ocultarSaldo con el ojo de Inicio (IN.2) y el de Mis cuentas
  // (MC.18a): un solo control de privacidad en toda la app. El flip con
  // `!== true` es defensivo, igual que en 'saldo-visibilidad' (ui/actions.js).
  // updSaldo() mantiene el hero de Inicio en sincronía; el re-render de la
  // sección enmascara el total (y, cuando D.16d extienda la máscara, los
  // saldos por deuda).
  registrarAccion('compromisos-saldo-visibilidad', () => {
    alternarMontosOcultos(ojoDePorPagar());
    save();
    updSaldo();
    renderSmart(_renderTodo, 'compromisos');
  });

  // El extra mensual y la tasa/cuota de las palancas reaccionan en vivo al
  // escribir. Todos commitean su valor a estado en el `input` y actualizan su
  // bloque SIN re-render, para no perder el clic en su botón "Aplicar" (que el
  // blur dispararía, reemplazando el botón a mitad de clic):
  //   - extra (palanca "Aumentar la cuota", D.9/D.15d-2): resumen + botón.
  //   - renegociar tasa: comparación + botón.
  //   - consolidar: comparación + botón (lee tasa y cuota).
  // El único `change` que re-renderiza es el selector de deuda a renegociar
  // (un <select> sin botón "Aplicar" en juego mientras se abre).
  document.addEventListener('input', (e) => {
    const t = e.target;
    if (!(t instanceof HTMLInputElement)) return;
    if (t.dataset.action === 'cambiar-extra-remedio')        _actualizarRemedioExtraEnVivo(t);
    else if (t.dataset.action === 'cambiar-renegociar-tasa') _actualizarRenegociacionEnVivo(t);
    else if (t.dataset.action === 'cambiar-consolidar')      _actualizarConsolidacionEnVivo();
  });
  document.addEventListener('change', (e) => {
    const t = e.target;
    if (t instanceof HTMLSelectElement && t.dataset.action === 'cambiar-renegociar-deuda') {
      _cambiarRenegociarDeuda(t);
    }
  });

  // Los paneles de Dashboard (Vencidos + Prioridades) se actualizan en cada
  // renderAll() para reflejar cambios cross-domain (ej. al cerrar un compromiso
  // desde otra sección). renderSmart corta si el dashboard no está activo.
  registrarRender(() => renderSmart(_renderDashboardPanels, 'dash'));

  // El reloj del bloque Gastos (ficha 07, ADR 069 D8) mueve el mes y repinta
  // con renderAll(): sin esto la lente se queda en el mes anterior.
  registrarRender(() => renderSmart(_renderTodo, 'compromisos'));

  // ADR 117 D1: la lista cambia de anatomía en 1024px (filas por urgencia en
  // el teléfono, tarjetas por tipo en escritorio). Al cruzar el corte se
  // repinta, y el simulador cambia de casa (ADR 119 D1).
  _ubicarEstrategia();
  window.matchMedia?.(_MQ_MOVIL).addEventListener?.('change', () => {
    _ubicarEstrategia();
    // ADR 179 D1: al pasar al teléfono en `#compromisos`, a su pestaña.
    if (_enMovil() && (location.hash.slice(1) || 'dash') === 'compromisos') {
      location.replace(`#${lentePorPagar()}`);
      return;
    }
    renderSmart(_renderTodo, 'compromisos');
  });

  // `gastos` entra por dos motivos distintos, y los dos vienen de que pagar un
  // fijo o abonar una deuda escribe en `gastos` y no en `compromisos`:
  //
  // - **La lista** (ficha 08): el "Marcar pagado" del fijo vive acá desde que
  //   el detalle del día del Calendario dejó de tener acciones. Sin esto la
  //   fila conserva su botón después del pago y su chip no vira, así que la
  //   pantalla invita a re-pagar un mes ya pagado.
  // - **El dashboard** (CAL.5b): "Pendientes del mes" esconde lo ya pagado
  //   (`vencidosSinPagar`), así que un pago desde el lote, desde el calendario
  //   o desde esta lista tiene que repintarlo.
  //
  // Los dos renders cortan solos con `renderSmart` si su sección no es la
  // activa, así que llamarlos siempre es barato.
  EventBus.on('state:change', ({ section }) => {
    if (section !== 'compromisos' && section !== 'gastos') return;
    programarRender(_renderSeccionReactivo);
    programarRender(_renderDashboardReactivo);
  });

  // ADR 080 D5 y ficha 08: quien tiene un compromiso a la vista y no puede
  // operarlo manda su id, y esta lente pone el chip y lo trae a pantalla. El
  // emisor no puede filtrar acá porque ningún dominio importa a otro (ADN 10).
  EventBus.on('porPagar:ver-compromiso', _verCompromisoEnPorPagar);

  // "Distribuir mi ingreso" (ADR 012, MC.4b): aplica los abonos extra a deudas
  // del plan. Registra el gasto-abono (mismo shape que el abono individual y que
  // `_aplicarNecesidad` de tesorería, BUG-006: sin él el abono era invisible
  // para Análisis, el ejecutado de Límites y el guard "ya pagado este periodo")
  // y baja `saldoTotal` (topado en 0). El descuento de la cuenta de origen lo
  // centraliza tesorería (el monto ya viene en `descontable`); aquí NO se toca
  // la cuenta. Los montos ya vienen topados al saldo.
  EventBus.on('distribucion:aplicar', ({ items, cuentaOrigenId = null }) => {
    const abonos = (items ?? []).filter(i => i.tipo === 'deuda' && i.monto > 0);
    for (const it of abonos) {
      const deuda = S.compromisos.find(c => c.id === it.id);
      if (!deuda) continue;
      bajarSaldoDeuda(deuda, loQueBaja(gastoDePagoCompromiso(deuda, { monto: it.monto, fecha: hoy(), cuentaId: cuentaOrigenId })));
    }
  });

  // Re-render al navegar a #compromisos (o a sus pestañas #fijos y #deudas,
  // ADR 179 D1) o a #dash.
  window.addEventListener('hashchange', () => {
    _quedarseEnLaPestana();
    const hash = location.hash.slice(1) || 'dash';
    if (seccionDelHash(hash) === 'compromisos') {
      renderBannerProposito('compromisos', S.compromisos.length > 0);
      renderSmart(_renderTodo, 'compromisos');
    }
    if (hash === 'dash') renderSmart(_renderDashboardPanels, 'dash');
  });

  _quedarseEnLaPestana();
  renderBannerProposito('compromisos', S.compromisos.length > 0);
  renderSmart(_renderTodo, 'compromisos');
  renderSmart(_renderDashboardPanels, 'dash');
}
