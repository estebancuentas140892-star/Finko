/**
 * agenda/index.js - API pública del dominio Agenda.
 *
 * Responsabilidades:
 * - Registrar acciones data-action (navegación mes anterior/siguiente).
 * - Re-renderizar cuando cambia S.compromisos o el usuario llega al hash.
 * - Coordinar logic.js + view.js sin generar HTML ni hacer cálculos aquí.
 *
 * Crear/editar/eliminar un gasto fijo y el pago en lote son de `compromisos/`
 * (ficha 05 de la auditoría móvil, ADR 069): Agenda ya no es su dueña, aunque
 * el modal `#modal-gasto-fijo` y el botón "Editar"/"Eliminar" del detalle del
 * día lo sigan abriendo (mismo patrón que "Abonar" con una deuda: la acción
 * está registrada por `compromisos/index.js`, el botón vive acá).
 *
 * Marcar pagado este mes (el único trigger de pago que sigue siendo de
 * Agenda, por depender del mes VISIBLE del calendario, BUG-015):
 * - Usa resolverPagoConSelector. Con varias cuentas muestra el selector de
 *   tarjetas para elegir la cuenta preferida y solo abre el reparto si no
 *   alcanza (reparto-fallback, sin dejar negativos); con una sola cuenta no
 *   pregunta. Registra un gasto por cada cuenta usada, vinculado al
 *   compromiso vía compromisoId, para que el badge "Ya pagaste este mes"
 *   aparezca automáticamente en el calendario.
 */

import { esFijoEnOtraMoneda } from '../../infra/monedas.js';
import { pedirCobroDeFijos } from '../../ui/cobro-moneda.js';
import { S, EventBus } from '../../core/state.js';
import { save } from '../../core/storage.js';
import { editar } from '../../infra/crud.js';
import { recordarDinero } from '../../infra/guardado.js';
import { fechaPagoDelMes, aplicarPagosCompromisos } from '../../infra/pago-compromiso.js';
import { estadoDelFijoEnMes } from '../../infra/vencimientos.js';
import { ingresoPuntualDeCreditoAutomatico } from '../../infra/credito-ingreso.js';
import { renderSmart, updSaldo, programarRender } from '../../infra/render.js';
import { announce } from '../../infra/a11y.js';
import { registrarAccion } from '../../ui/actions.js';
import { abrirModal, cerrarModal } from '../../ui/modales.js';
import { hoy, f } from '../../infra/utils.js';
import { confirmar } from '../../ui/confirm.js';
import { mostrarToast } from '../../ui/toast.js';
import { quedoElPago } from '../../ui/pago-sin-guardar.js';
import { resolverPagoConSelector, cuentaHabitualDe, mensajeSinSaldo } from '../../infra/cuenta-helper.js';
import { tejaDePago } from '../../infra/fila-pago.js';
import { htmlPapelPago } from '../../ui/papel.js';
import { renderBannerProposito } from '../../ui/proposito.js';
import { debitosAutomaticosVencidos, creditosAutomaticosVencidos, resolverDebitosContraCuentas, MESES_CATCHUP_AUTOMATICOS } from './logic.js';
import { renderAgenda, renderFormAutomaticos, navegarMes, mostrarDia, abrirDia, soltarDia, marcarEntradaSeccion, resumenMesVisible, diaSeleccionado, resetearVistaAlMesActual } from './view.js';
import { alternarPagados, cerrarPagados } from './telefono.js';
import { initRecordatorios } from './hoja-recordatorio.js';
import { alternarMontosOcultos, repintarConElOjo } from '../../infra/privacidad.js';

// ── HANDLERS DE NAVEGACIÓN ───────────────────────────────────────

/**
 * DIS.11 V-1/V-4: `renderAgenda()` reemplaza el innerHTML entero de
 * `#panel-agenda`, así que el control que el usuario acababa de activar deja
 * de existir y el foco cae al body. Tras cada repintado se devuelve el foco a
 * su equivalente en el DOM nuevo. No-op si el selector no existe (los tests
 * unitarios repintan sin haber tocado nada).
 * @param {string} selector
 */
function _devolverFoco(selector) {
  document.querySelector(`#panel-agenda ${selector}`)?.focus();
}

function _prevMes() {
  navegarMes(-1);
  cerrarPagados();
  renderAgenda();
  _devolverFoco('[data-action="agenda-prev-mes"]');
  announce(resumenMesVisible());
}

function _nextMes() {
  navegarMes(+1);
  cerrarPagados();
  renderAgenda();
  _devolverFoco('[data-action="agenda-next-mes"]');
  announce(resumenMesVisible());
}

// ── EL DÍA EN SU HOJA (ADR 118) ──────────────────────────────────

const _MQ_MOVIL = '(max-width: 1023.98px)';
const _enMovil = () => window.matchMedia?.(_MQ_MOVIL).matches === true;
const _hojaDia = () => document.getElementById('modal-dia-calendario');

/**
 * La hoja se cierra por un camino que no suelta el día: "Ver en Por pagar"
 * (al volver se reabre) o el paso a escritorio (el día sigue bajo el mes).
 */
let _conservarDia = false;

/**
 * El día que se dejó abierto al ir a "Por pagar" y la entrada del historial
 * de la que se salió. Al volver a esa misma entrada, la hoja se reabre
 * (RN3 del canvas: "el Calendario sigue en octubre con el 25 abierto").
 * @type {{ dia: number, entrada: string | null } | null}
 */
let _volverAlDia = null;

function _abrirHojaDia() {
  const hoja = _hojaDia();
  if (!hoja) return;
  if (!('open' in hoja.dataset)) abrirModal(hoja);
  // El título trae el día al lector; el foco vuelve a la celda al cerrar.
  hoja.querySelector('.cal-detail__title')?.focus();
}

/**
 * La hoja se cerró (la ✕, deslizar, el atrás, Escape o el fondo): el día deja
 * de estar marcado y el foco vuelve a su celda, que el repintado reemplazó.
 */
function _alCerrarHojaDia() {
  if (_conservarDia) { _conservarDia = false; return; }
  const dia = diaSeleccionado();
  soltarDia();
  renderSmart(renderAgenda, 'agenda');
  // La celda que la abrió ya no existe (abrir el día repinta la rejilla), así
  // que el trap no tiene a quién devolver el foco: se queda en la hoja cerrada
  // o en el body. Se lleva a la celda nueva del mismo día.
  const activo = document.activeElement;
  if (dia !== null && (!activo || activo === document.body || _hojaDia()?.contains(activo))) {
    _devolverFoco(`[data-action="agenda-mostrar-dia"][data-day="${dia}"]`);
  }
}

function _mostrarDia(el) {
  const dia = parseInt(el?.dataset?.day, 10);
  if (!Number.isInteger(dia)) return;
  // La ✕ del detalle, dentro de la hoja, la cierra (la hoja trae la suya).
  const hoja = el.closest('#modal-dia-calendario');
  if (hoja) { cerrarModal(hoja); return; }
  if (_enMovil()) {
    abrirDia(dia);
    renderAgenda();
    _abrirHojaDia();
    return;
  }
  mostrarDia(dia);
  renderAgenda();
  // Día abierto: el foco va al título del panel (lo trae a pantalla y lo
  // anuncia). Día cerrado (toggle): vuelve a la celda que lo cerró.
  _devolverFoco(diaSeleccionado() === dia
    ? '.cal-detail__title'
    : `[data-action="agenda-mostrar-dia"][data-day="${dia}"]`);
}

// ── HANDLER: MARCAR PAGADO ESTE MES ─────────────────────────────

/**
 * Registra el pago de un gasto fijo en el mes que el usuario está viendo en el
 * calendario (BUG-015), que no siempre es el actual: el botón trae ese mes en
 * `data-mes` y `_fechaPagoDelMes` decide la fecha del gasto.
 *
 * Usa resolverPagoConSelector: con varias cuentas pide elegir la cuenta
 * preferida (selector de tarjetas) y solo reparte si esa cuenta no alcanza,
 * sin dejar ninguna en negativo. Con una sola cuenta no pregunta.
 *
 * **El descuento de la cuenta siempre ocurre ahora, aunque el gasto quede
 * fechado en un mes pasado, y es lo correcto**: el saldo de una cuenta es un
 * valor "de hoy". Si el usuario pagó el arriendo en marzo y no lo registró, el
 * saldo que Finko muestra está inflado; registrarlo ahora lo pone al día con la
 * realidad del banco. No "corregir" esto descontando en la fecha del gasto: los
 * saldos no son históricos.
 *
 * LEC.4c (ADR 228 D9): desde un recibo escaneado, el botón trae además
 * `data-monto` y `data-fecha`: el pago lleva el valor del recibo (el fijo
 * sigue con el suyo) y su fecha si es de ese mes y no es futura.
 *
 * ADR 257: con `data-actualizar-valor` (la factura de una cuenta que cambia
 * cada mes, como la luz o el internet), el fijo queda además con el valor
 * pagado, y un aviso dice "Antes $X, ahora $Y" con "Deshacer".
 *
 * @param {HTMLElement} el - botón con data-id del compromiso y data-mes del mes visible.
 */
const _MESES_LARGOS = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];

async function _marcarPagadoGastoFijo(el) {
  const id = el.dataset.id;
  if (!id) return;

  const comp = S.compromisos.find(c => c.id === id);
  if (!comp || comp.tipo !== 'fijo') return;

  // BUG-015: el pago pertenece al mes VISIBLE del calendario (el botón lo trae
  // en `data-mes`), no al mes actual. Antes se validaba y se fechaba siempre
  // contra hoy: marcar un mes pasado creaba un gasto de ESTE mes, el badge del
  // mes visible no viraba y el botón seguía invitando a re-clickear.
  const prefijo = el.dataset.mes || _prefijoMesActual();

  const fechaDelMes = fechaPagoDelMes(comp, prefijo);
  if (!fechaDelMes) return; // mes futuro o prefijo inválido: no hay nada que pagar
  const fechaRecibo = String(el.dataset.fecha ?? '');
  const fechaPago = /^\d{4}-\d{2}-\d{2}$/.test(fechaRecibo) && fechaRecibo.startsWith(`${prefijo}-`) && fechaRecibo <= hoy()
    ? fechaRecibo
    : fechaDelMes;

  // Verificar que no esté pagado ya ese mes (defensa ante doble clic).
  // GAS.12b (ADR 187 D2): pagado es que todos sus vencimientos del mes tengan
  // pago; un pago de este mes que saldó uno de antes no lo deja pagado.
  const yaPagado = estadoDelFijoEnMes(comp, S.gastos ?? [], prefijo) === 'completo';
  if (yaPagado) {
    announce('Este gasto ya está marcado como pagado este mes.');
    return;
  }

  // MON.1 (ADR 222): un fijo en otra moneda abre "¿Cuánto te cobraron?"
  // antes de elegir la cuenta: la tasa de referencia y lo estimado, que se
  // corrige con lo que de verdad cobró el banco.
  let cobro = null;
  if (esFijoEnOtraMoneda(comp)) {
    cobro = await pedirCobroDeFijos([{ comp }]);
    if (!cobro) return;
  }
  // Un fijo en otra moneda no toma el valor del recibo: lo dice "¿Cuánto te cobraron?".
  const delRecibo = cobro ? 0 : Number(el.dataset.monto) || 0;
  const monto = cobro ? cobro.reales[comp.id] : (delRecibo > 0 ? delRecibo : Number(comp.monto) || 0);

  // Elegir la cuenta preferida (si hay varias) y resolver el reparto-fallback.
  // HF.2a: el selector abre en la cuenta del último pago de este compromiso.
  const splits = await resolverPagoConSelector(
    S.cuentas,
    monto,
    `registrar el pago de "${comp.descripcion}"`,
    // PAG.1 (ADR 175 D2): a dónde se paga, arriba de las cuentas.
    // GAS.20f (ADR 209 D12): en el teléfono, la hoja es el papel del pago.
    {
      preferidaId: cuentaHabitualDe(comp.id, S.gastos, S.cuentas),
      datosPago: comp.datosPago ?? null,
      papel: {
        titulo: `Pagar ${comp.descripcion}`,
        pintar: (cuenta) => htmlPapelPago({
          teja: tejaDePago(comp, comp.descripcion, S.categoriasPersonalizadas),
          nombre: comp.descripcion,
          sub: `Gasto fijo de ${_MESES_LARGOS[Number(prefijo.slice(5, 7)) - 1] ?? ''}`,
          monto,
          cuenta,
        }),
      },
    },
  );
  if (splits === null) return; // canceló o fue redirigido a Mis Cuentas

  // SAL.1 (ADR 163): una sola cuenta que no alcanza no se sobregira; se
  // avisa por qué y no se registra nada.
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

  // LEC.5b (ADR 232 D6): el documento del recibo con que se pagó.
  const adjuntoId = el.dataset.adjuntoId || null;
  const deshacer = recordarDinero();
  aplicarPagosCompromisos([{ comp, fecha: fechaPago, partes: splits, adjuntoId, ...(cobro ? { cotizacion: cobro.cotizaciones[comp.moneda] } : {}) }]);

  const antes = Number(comp.monto) || 0;
  const actualiza = 'actualizarValor' in el.dataset && delRecibo > 0 && delRecibo !== antes;
  if (actualiza) editar('compromisos', comp.id, { monto: delRecibo });
  const quedo = quedoElPago({ id, deshacer, reintentar: () => _marcarPagadoGastoFijo(el) });

  renderAgenda();
  updSaldo();
  if (!quedo) return;
  announce(`Pago de ${f(monto)} registrado para "${comp.descripcion}".`);
  if (actualiza) _avisarValorNuevo(comp, antes, delRecibo);
}

/**
 * ADR 257: el fijo tomó el valor de su factura. El aviso lo dice y
 * "Deshacer" le devuelve el de antes (el pago queda registrado).
 * @param {{ id: string, descripcion: string }} comp
 * @param {number} antes
 * @param {number} ahora
 */
function _avisarValorNuevo(comp, antes, ahora) {
  mostrarToast({
    titulo: `${comp.descripcion}: antes ${f(antes)}, ahora ${f(ahora)}`,
    detalle: 'Tu gasto fijo quedó con el valor de esta factura.',
    accion: {
      texto: 'Deshacer',
      alTocar: () => {
        const c = S.compromisos.find(x => x.id === comp.id);
        if (!c || Number(c.monto) !== ahora) return;
        editar('compromisos', comp.id, { monto: antes });
        renderAgenda();
        announce(`${comp.descripcion} vuelve a ${f(antes)}.`);
      },
    },
  });
}

// ── HANDLERS: PAGOS AUTOMÁTICOS (PA.1a, ADR 052) ────────────────

/**
 * Los débitos automáticos vencidos, resueltos contra las cuentas de S: cuál
 * paga cada uno y si alcanza el saldo.
 *
 * La cascada vive en `resolverDebitosContraCuentas` (logic.js, HF.2b): el
 * motor de avisos la usa igual. El saldo se consume **en cascada y en orden
 * de vencimiento**: si la misma
 * cuenta debe cubrir tres débitos, el tercero se bloquea cuando el dinero se
 * acabó en los dos primeros. Sumar cada uno contra el saldo completo diría que
 * los tres caben y el banco solo pudo cobrar dos.
 *
 * Motivos de bloqueo (la fila los explica, nunca se ocultan):
 *   - `'cuenta'`: el compromiso no dice de qué cuenta sale, o esa cuenta ya no
 *     existe o está inactiva. Registrarlo obligaría a elegir por el usuario.
 *   - `'saldo'`: la cuenta no alcanza. Finko no simula un débito que el banco
 *     no pudo hacer (ADR 052 D2).
 *
 * @returns {Array<{id:string, descripcion:string, monto:number, fecha:string,
 *   tipo:string, cuentaDebitoId:string|null, cuentaNombre:string|null,
 *   bloqueo:'cuenta'|'saldo'|null, falta:number}>}
 */
function _debitosPendientes() {
  const vencidos = debitosAutomaticosVencidos(S.compromisos ?? [], S.gastos ?? [], hoy());
  if (vencidos.length === 0) return [];
  return resolverDebitosContraCuentas(vencidos, S.cuentas ?? []);
}

/**
 * Los créditos automáticos vencidos, resueltos contra las cuentas de S (PA.1b,
 * ADR 052 D2/D3): mismo criterio que `_debitosPendientes` visto desde el otro
 * lado, sin cascada de saldo porque abonar dinero nunca puede "no alcanzar".
 *
 * Único motivo de bloqueo: `'cuenta'`, el ingreso no dice a qué cuenta llega,
 * o esa cuenta ya no existe o está inactiva.
 *
 * Lo que "Distribuir mi ingreso" ya acreditó no se ofrece: es el mismo cobro y
 * sumarlo otra vez es un doble abono. Desde HF.1d-2 lo dice su `IngresoPuntual`
 * (`origen: 'distribucion'`); lo de antes, `S.config.cobrosDistribuidos`
 * (BUG-032), que ya nadie escribe y acá solo se lee.
 *
 * @returns {Array<{id:string, descripcion:string, monto:number, fecha:string,
 *   tipo:'ingreso', cuentaId:string|null, cuentaNombre:string|null,
 *   bloqueo:'cuenta'|null, falta:number}>}
 */
function _creditosPendientes() {
  const vencidos = creditosAutomaticosVencidos(
    S.ingresos ?? [], S.ingresosPuntuales ?? [], hoy(),
    MESES_CATCHUP_AUTOMATICOS, S.config?.cobrosDistribuidos ?? [],
  );

  return vencidos.map((v) => {
    const cuenta = (S.cuentas ?? []).find(c => c.id === v.cuentaId && c.activa !== false);
    return cuenta
      ? { ...v, cuentaNombre: cuenta.nombre, bloqueo: null, falta: 0 }
      : { ...v, cuentaNombre: null, bloqueo: 'cuenta', falta: 0 };
  });
}

/**
 * Débitos y créditos automáticos vencidos, combinados para la hoja "Pagos
 * automáticos" (PA.1b une lo que PA.1a dejó solo del lado del débito). Se
 * distinguen por `tipo`: `'ingreso'` es siempre un crédito, cualquier otro
 * valor (`'fijo'`, `'deuda-entidad'`, `'deuda-personal'`) es un débito.
 */
function _automaticosPendientes() {
  return [..._debitosPendientes(), ..._creditosPendientes()];
}

/**
 * Abre la hoja de pagos automáticos si hay algo que confirmar: débitos de
 * compromisos (PA.1a) y créditos de ingreso fijo (PA.1b), la misma hoja para
 * los dos lados (ADR 052 D3). El nombre quedó del alcance original (PA.1a);
 * renombrarlo no cambia el contrato que ya consume `bootstrap.js`. La llama al
 * arrancar, detrás de los gates (ADR 052 D1).
 *
 * No se apila sobre otro overlay abierto (candado, aceptación legal, novedades):
 * dos diálogos modales se pelean el foco. Si hay uno, la hoja espera a la
 * siguiente apertura, y no se pierde nada porque no había nada escrito.
 */
export function revisarDebitosAutomaticos() {
  const overlay = document.getElementById('modal-automaticos');
  const body    = document.getElementById('modal-automaticos-body');
  if (!overlay || !body) return;
  if (document.querySelector('.modal-overlay[aria-hidden="false"]')) return;

  const items = _automaticosPendientes();
  if (items.length === 0) return;

  body.innerHTML = renderFormAutomaticos(items);
  _actualizarTotalAutomaticos();
  abrirModal(overlay);
}

/**
 * Recalcula el total y el texto del botón de la hoja según lo que quede
 * marcado. Mismo criterio que `_actualizarTotalLote`: solo toca los nodos del
 * resumen, repintar el cuerpo desmarcaría las casillas del usuario.
 */
function _actualizarTotalAutomaticos() {
  const body = document.getElementById('modal-automaticos-body');
  if (!body) return;

  const marcados = [...body.querySelectorAll('.lote-row__check:checked')];
  const total    = marcados.reduce((acc, ch) => acc + (Number(ch.dataset.loteMonto) || 0), 0);

  const totalEl = body.querySelector('[data-role="auto-total"]');
  if (totalEl) {
    totalEl.textContent = marcados.length === 0
      ? 'Selecciona al menos un movimiento.'
      : `Total a mover: ${f(total)}`;
    totalEl.classList.toggle('lote-total--vacio', marcados.length === 0);
  }

  const textoEl = body.querySelector('[data-role="auto-cta-texto"]');
  if (textoEl) {
    textoEl.textContent = marcados.length === 1 ? 'Confirmar 1 movimiento' : `Confirmar ${marcados.length} movimientos`;
  }

  const btn = body.querySelector('[data-action="agenda-confirmar-automaticos"]');
  if (btn) btn.disabled = marcados.length === 0;
}

/**
 * Registra los créditos automáticos confirmados: un ingreso puntual vinculado
 * por cuenta (mismo criterio de batching que `aplicarPagosCompromisos`, un
 * solo `editar` de saldo por cuenta al final) más el abono de esa cuenta.
 *
 * @param {Array<{ing:import('../../core/state.js').Ingreso, fecha:string,
 *   monto:number, cuentaId:string|null}>} cobros
 */
function _registrarCobrosIngresos(cobros) {
  /** @type {Map<string, number>} Total a abonar por cuenta. */
  const porCuenta = new Map();

  for (const { ing, fecha, monto, cuentaId } of cobros) {
    ingresoPuntualDeCreditoAutomatico(ing, { monto, fecha, cuentaId });
    if (cuentaId) porCuenta.set(cuentaId, (porCuenta.get(cuentaId) ?? 0) + monto);
  }

  for (const [cuentaId, total] of porCuenta) {
    const cuenta = S.cuentas.find(x => x.id === cuentaId);
    if (cuenta) editar('cuentas', cuentaId, { saldo: (cuenta.saldo ?? 0) + total });
  }
}

/** El título del aviso, según lo que no cupo. */
const _noSeGuardo = (pagos, cobros) => {
  if (pagos + cobros > 1) return cobros ? 'No se guardaron los movimientos' : 'No se guardaron los pagos';
  return cobros ? 'No se guardó el ingreso' : undefined;
};

/**
 * Registra los débitos y créditos automáticos que el usuario confirmó (PA.1a +
 * PA.1b, misma hoja).
 *
 * A diferencia del lote, **no pregunta de qué cuenta sale ni a cuál llega**:
 * eso es lo que el usuario ya declaró al marcar el compromiso o el ingreso
 * como automático, y volver a preguntarlo anularía el sentido de la hoja. Por
 * lo mismo no hay reparto entre cuentas ni confirmación de sobregiro: lo que
 * no alcanza (débito) o no tiene cuenta (crédito) llega bloqueado desde
 * `_automaticosPendientes` y no se puede marcar.
 *
 * Cada movimiento se fecha con su vencimiento real (el 5, no hoy) y el ajuste
 * de la cuenta ocurre ahora, mismo criterio que `_marcarPagadoGastoFijo`: el
 * saldo de una cuenta es un valor de hoy, no un histórico.
 */
function _confirmarAutomaticos() {
  const body = document.getElementById('modal-automaticos-body');
  if (!body) return;

  const marcados = [...body.querySelectorAll('.lote-row__check:checked')]
    .map(ch => `${ch.dataset.autoId}|${ch.dataset.autoFecha}`);
  if (marcados.length === 0) return;

  const overlay = document.getElementById('modal-automaticos');
  if (overlay) cerrarModal(overlay);

  // La fuente de verdad es S, no el DOM con el que se pintó la hoja: entre
  // abrirla y confirmar, el usuario pudo registrar uno desde otra pestaña.
  const items = _automaticosPendientes()
    .filter(it => !it.bloqueo && marcados.includes(`${it.id}|${it.fecha}`));
  if (items.length === 0) {
    announce('No quedan movimientos automáticos por confirmar.');
    return;
  }

  const pagos = [];
  const cobros = [];
  for (const it of items) {
    if (it.tipo === 'ingreso') {
      const ing = S.ingresos.find(i => i.id === it.id);
      if (!ing) continue;
      cobros.push({ ing, fecha: it.fecha, monto: it.monto, cuentaId: it.cuentaId });
      continue;
    }
    const comp = S.compromisos.find(c => c.id === it.id);
    if (!comp) continue;
    pagos.push({ comp, fecha: it.fecha, partes: [{ cuentaId: it.cuentaDebitoId, monto: it.monto }], periodos: it.periodos ?? 1 });
  }
  if (pagos.length === 0 && cobros.length === 0) return;

  const deshacer = recordarDinero();
  if (pagos.length > 0) aplicarPagosCompromisos(pagos);
  if (cobros.length > 0) _registrarCobrosIngresos(cobros);

  const total = pagos.reduce((acc, p) => acc + p.partes[0].monto, 0)
    + cobros.reduce((acc, c) => acc + c.monto, 0);
  const cantidad = pagos.length + cobros.length;
  const quedaron = quedoElPago({ id: null, titulo: _noSeGuardo(pagos.length, cobros.length), deshacer, reintentar: revisarDebitosAutomaticos });
  renderAgenda();
  updSaldo();
  if (!quedaron) return;
  announce(cantidad === 1
    ? `1 movimiento automático confirmado por ${f(total)}.`
    : `${cantidad} movimientos automáticos confirmados por ${f(total)}.`);
}

// ── HANDLER: DISTRIBUIR DESDE EL DÍA DE INGRESO (ADR 021) ───────

/**
 * CTA del evento de día de ingreso: delega en tesorería vía EventBus
 * (`distribuir:abrir`), que navega a Mis cuentas y abre el asistente
 * "Distribuir mi ingreso". Agenda no conoce el panel ni el motor de reparto.
 */
function _distribuirDesdeAgenda() {
  EventBus.emit('distribuir:abrir');
}

// ── HELPERS ──────────────────────────────────────────────────────

/** Devuelve el prefijo YYYY-MM del mes actual para comparar fechas. */
function _prefijoMesActual() {
  const d = new Date();
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  return `${yyyy}-${mm}`;
}

/**
 * Render reactivo del calendario, con identidad estable para el coalescer de
 * PERF.6: observa 4 secciones y un lote de pagos emite `compromisos` y `gastos`
 * varias veces dentro del mismo tick.
 */
function _renderReactivo() {
  renderBannerProposito('agenda', S.compromisos.length > 0);
  renderSmart(renderAgenda, 'agenda');
}

// ── INIT ─────────────────────────────────────────────────────────

export function initAgenda() {
  registrarAccion('agenda-prev-mes',          _prevMes);
  registrarAccion('agenda-next-mes',          _nextMes);
  registrarAccion('agenda-mostrar-dia',       _mostrarDia);
  registrarAccion('agenda-marcar-pagado-fijo', _marcarPagadoGastoFijo);
  registrarAccion('agenda-distribuir-ingreso', _distribuirDesdeAgenda);
  // MEJ.6c (ADR 292): crear, cambiar y llevar al teléfono un recordatorio.
  initRecordatorios();

  // ADR 211 D8: fuera del mes en curso, "Volver a hoy" trae el mes de hoy.
  registrarAccion('agenda-volver-hoy', () => {
    resetearVistaAlMesActual();
    cerrarPagados();
    renderAgenda();
    _devolverFoco('.cal-mes__n');
    announce(resumenMesVisible());
  });

  // ADR 211 D6 y D9: dentro del taco, ‹ y › saltan al día anterior o
  // siguiente con algo, y el día vacío lleva a lo siguiente con fecha. La
  // hoja sigue abierta; el foco va al nombre del día nuevo.
  registrarAccion('agenda-saltar-dia', (el) => {
    const dia = parseInt(el?.dataset?.day, 10);
    if (!Number.isInteger(dia)) return;
    abrirDia(dia);
    renderAgenda();
    _hojaDia()?.querySelector('.cal-detail__title')?.focus();
  });

  // ADR 211 D5: lo ya pagado del mes se dobla en una fila; tocarla lo abre.
  registrarAccion('agenda-ver-pagados', () => {
    alternarPagados();
    renderAgenda();
    _devolverFoco('[data-action="agenda-ver-pagados"]');
  });

  // Ficha 08 (K3): el detalle del día pasa a ser lectura. Su única salida
  // manda el id a "Por pagar", que es la lente dueña de los tres tipos, y allá
  // se pone el chip y se trae la tarjeta a pantalla. Emitir y no importar:
  // ningún dominio importa a otro (ADN 10).
  registrarAccion('agenda-ver-en-por-pagar', (el) => {
    const id = el?.dataset?.id;
    if (!id) return;
    // ADR 118: desde la hoja, el día queda guardado para reabrirlo al volver.
    const hoja = el.closest('#modal-dia-calendario');
    if (hoja) {
      _volverAlDia = { dia: diaSeleccionado(), entrada: history.state?.fkEntrada ?? null };
      _conservarDia = true;
      cerrarModal(hoja);
    }
    EventBus.emit('porPagar:ver-compromiso', { id });
  });

  // ADR 118: la hoja del día se cierra por muchos caminos (la ✕ genérica,
  // Escape, deslizar, el atrás). Se mira el atributo y no cada camino.
  const hojaDia = _hojaDia();
  if (hojaDia) {
    new MutationObserver(() => {
      if (!('open' in hojaDia.dataset)) _alCerrarHojaDia();
    }).observe(hojaDia, { attributes: true, attributeFilter: ['data-open'] });
    // Lo que abre otra hoja (aportar a una meta, distribuir, una inversión) cierra antes la
    // del día: dos hojas no se apilan, y esta, última en el documento,
    // taparía a la nueva. Va en captura, antes de que la acción corra.
    hojaDia.addEventListener('click', (e) => {
      const accion = e.target.closest?.('[data-action]')?.dataset.action;
      if (['abonar-meta', 'agenda-distribuir-ingreso', 'inversion-detalle'].includes(accion)) cerrarModal(hojaDia);
    }, true);
  }

  // Al cruzar 1024px el detalle cambia de lugar: la hoja se cierra sin soltar
  // el día (en escritorio queda bajo el mes) y se repinta.
  window.matchMedia?.(_MQ_MOVIL).addEventListener?.('change', () => {
    const hoja = _hojaDia();
    if (hoja && 'open' in hoja.dataset) { _conservarDia = true; cerrarModal(hoja); }
    renderSmart(renderAgenda, 'agenda');
  });
  registrarAccion('agenda-confirmar-automaticos', _confirmarAutomaticos);

  // PA.1a: contenedor persistente, cuerpo re-inyectado en cada apertura.
  document.getElementById('modal-automaticos-body')
    ?.addEventListener('change', (e) => {
      if (e.target.classList?.contains('lote-row__check')) _actualizarTotalAutomaticos();
    });

  // CAL.4a (ADR 037 D7): el ojo del hero del mes comparte el flag
  // S.config.ocultarSaldo con Inicio (IN.2), Mis cuentas (MC.18a) y Deudas
  // (D.16a): un solo control de privacidad en toda la app. El flip con
  // `!== true` es defensivo, igual que en 'saldo-visibilidad' (ui/actions.js).
  // updSaldo() mantiene el hero de Inicio en sincronía.
  registrarAccion('agenda-saldo-visibilidad', (el) => {
    alternarMontosOcultos('agenda');
    save();
    updSaldo();
    repintarConElOjo(el, () => renderSmart(renderAgenda, 'agenda'));
  });

  // ADR 021: el calendario también muestra los días de ingreso, así que un
  // cambio en S.ingresos (alta, edición de diaPago, baja) debe re-renderizar.
  // CAL.4a: el hero (pagado del mes) y los badges de estado de pago leen
  // S.gastos, así que un abono o pago registrado/eliminado desde otra
  // sección también refresca (renderSmart solo pinta si la sección está
  // visible; con el calendario cerrado no cuesta nada).
  EventBus.on('state:change', ({ section }) => {
    // MT.6d: el plan de aportes de una meta (generado/regenerado por Metas)
    // también se pinta acá, así que un cambio de metas repinta el calendario.
    // MEJ.6c: y los recordatorios propios. BUG-047: y el día en que vence una inversión.
    if (section === 'compromisos' || section === 'ingresos' || section === 'gastos' || section === 'metas'
      || section === 'recordatorios' || section === 'inversiones') {
      programarRender(_renderReactivo);
    }
  });

  // Re-render al navegar a #agenda. CAL.3: llegar desde OTRA sección arma
  // el auto-select de "hoy" (marcarEntradaSeccion); un state:change con la
  // sección ya abierta (arriba) no lo arma, para no pisar la selección del
  // usuario. La carga inicial de la app directo en #agenda (recarga,
  // deep-link) queda fuera a propósito: no es el caso de uso real que pidió
  // la tarjeta (navegar hacia la sección desde otra), y evita el efecto
  // extraño de auto-abrir el detalle en el primer pintado de la página.
  window.addEventListener('hashchange', () => {
    if ((location.hash.slice(1) || 'dash') === 'agenda') {
      // ADR 118 (RN3): de vuelta desde "Ver en Por pagar" a la misma entrada,
      // el día que estaba abierto se reabre en su hoja.
      const volver = _volverAlDia;
      _volverAlDia = null;
      const reabrir = volver && _enMovil() && history.state?.fkEntrada === volver.entrada;
      if (reabrir) abrirDia(volver.dia);
      else marcarEntradaSeccion();
      renderBannerProposito('agenda', S.compromisos.length > 0);
      renderSmart(renderAgenda, 'agenda');
      if (reabrir) _abrirHojaDia();
    }
  });

  renderBannerProposito('agenda', S.compromisos.length > 0);
  renderSmart(renderAgenda, 'agenda');
}
