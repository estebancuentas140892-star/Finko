/**
 * agenda/view.js - render del dominio Agenda (calendario mensual).
 * Puede leer S. No puede mutarlo. Sin lógica de negocio (delega a logic.js).
 *
 * Estado local de la vista:
 *   _viewYear / _viewMonth identifican el mes actualmente visualizado.
 *   _diaSeleccionado     identifica el día con detalle expandido (o null).
 *   Mutado solo por navegarMes(), resetearVistaAlMesActual() y mostrarDia().
 *   _entradaInicialPendiente (CAL.3) arma el auto-selección de "hoy" en el
 *   próximo renderAgenda(); solo lo activa marcarEntradaSeccion(), llamada
 *   por index.js al entrar a la sección (nunca por un renderAgenda() suelto).
 */

import { S } from '../../core/state.js';
import { f, esc as _esc, hoy, fechaLegible } from '../../infra/utils.js';
import { icon, tejaCategoria } from '../../infra/icons.js';
import { marcaDePago } from '../../infra/fila-pago.js';
import { tejaMarca } from '../../infra/marcas.js';
import { CATEGORIA_INGRESO_ICONO, iconoDeCategoriaGasto } from '../../core/constants.js';
import { SALDO_MASCARA, SALDO_MASCARA_CUENTA } from '../../infra/render.js';
import { LABEL_TIPO, ICONO_TIPO, calcularAbonosDelMes, estadoPagoMes } from '../compromisos/logic.js';
import { atrasoDeOtrosMeses, pagosPendientesDelMes, resumenObligaciones, tituloObligaciones } from '../../infra/estado-obligacion.js';
import { eventosDelMes, eventosIngresosDelMes, eventosMetasDelMes, totalEventosDelMes, totalDia, tiposPresentesEnMes, flujoDelMes, pendientesDePagoDelMes } from './logic.js';
import { avisosDelMes, hayVencimientos } from './recordatorios.js';
import { htmlRecordatorioDelDiaEscritorio, htmlNuevoRecordatorioDelDia, htmlTusRecordatorios } from './hoja-recordatorio.js';
import { fraseLoProximo } from './listas.js';
import { htmlCalendarioTelefono, htmlTacoDia } from './telefono.js';
import { montosOcultos } from '../../infra/privacidad.js';
import { vencimientoCubierto } from '../../infra/vencimientos.js';

/**
 * GAS.12b (ADR 187 D2): si el pago de un compromiso en un día del calendario
 * está hecho. Un fijo, por su vencimiento (cada pago salda el más viejo, y
 * una quincena puede estar pagada y la otra no); una deuda, por su mes.
 *
 * @param {import('../../core/state.js').Gasto[]} gastos
 * @param {import('../../core/state.js').Compromiso} c
 * @param {string} prefijo 'YYYY-MM'
 * @param {number} dia
 * @returns {boolean}
 */
function _pagadoEnElDia(gastos, c, prefijo, dia) {
  if ((c.tipo ?? 'fijo') === 'fijo' && Number.isInteger(dia)) {
    return vencimientoCubierto(c, gastos, `${prefijo}-${String(dia).padStart(2, '0')}`);
  }
  return estadoPagoMes(gastos, c, prefijo) === 'completo';
}

// ── ESTADO LOCAL ─────────────────────────────────────────────────

let _viewYear         = null;
let _viewMonth        = null;
let _diaSeleccionado  = null;
let _entradaInicialPendiente = false;
/**
 * DSK.2c (ADR 071 D7): el día abierto no es el de hoy sino el próximo con
 * eventos, elegido por la app y no por el usuario. Solo cambia el subtítulo
 * del panel, que lo dice en vez de dejar creer que ese día es hoy.
 */
let _autoProximo      = false;

const MONTHS = [
  'Enero',     'Febrero', 'Marzo',   'Abril',
  'Mayo',      'Junio',   'Julio',   'Agosto',
  'Septiembre','Octubre', 'Noviembre','Diciembre',
];

const DOW_LARGO = [
  'Domingo', 'Lunes', 'Martes', 'Miércoles',
  'Jueves', 'Viernes', 'Sábado',
];

function _ensureFecha() {
  if (_viewYear === null || _viewMonth === null) {
    const hoy = new Date();
    _viewYear  = hoy.getFullYear();
    _viewMonth = hoy.getMonth();
  }
}

/**
 * Mueve el mes visualizado en N (positivo o negativo). Wrappa años.
 * No re-renderiza; el caller debe llamar `renderAgenda()` después.
 * @param {number} delta
 */
export function navegarMes(delta) {
  _ensureFecha();
  let m = _viewMonth + delta;
  let y = _viewYear;
  while (m < 0)  { m += 12; y -= 1; }
  while (m > 11) { m -= 12; y += 1; }
  _viewYear         = y;
  _viewMonth        = m;
  _diaSeleccionado  = null;
  _autoProximo      = false;
}

/** Lleva la vista al mes actual real (botón "hoy" futuro o test setup). */
export function resetearVistaAlMesActual() {
  const hoy = new Date();
  _viewYear         = hoy.getFullYear();
  _viewMonth        = hoy.getMonth();
  _diaSeleccionado  = null;
  _autoProximo      = false;
}

/**
 * Selecciona el día `dia` para mostrar su detalle, o lo cierra si ya está
 * seleccionado (toggle). No-op si `dia` no es un entero válido.
 * El caller debe llamar `renderAgenda()` después.
 * @param {number} dia
 */
export function mostrarDia(dia) {
  if (!Number.isInteger(dia)) return;
  _diaSeleccionado = (_diaSeleccionado === dia) ? null : dia;
  // A partir de acá el día abierto lo eligió el usuario (DSK.2c).
  _autoProximo = false;
}

/**
 * ADR 118: en el teléfono el día vive en una hoja, así que tocarlo otra vez
 * la vuelve a abrir en vez de cerrarlo (sin toggle). El caller repinta.
 * @param {number} dia
 */
export function abrirDia(dia) {
  if (!Number.isInteger(dia)) return;
  _diaSeleccionado = dia;
  _autoProximo = false;
}

/** ADR 118: la hoja del día se cerró; el día deja de estar marcado. */
export function soltarDia() {
  _diaSeleccionado = null;
  _autoProximo = false;
}

/**
 * Corte de escritorio de la app, el mismo de `render.js`, `movimientos/view.js`
 * y `logros/index.js`: 1024px.
 *
 * Se lee una sola vez por render y decide el auto-abierto de entrada (ADR 071
 * D7) y, desde el ADR 118, dónde va el detalle del día: bajo el mes en
 * escritorio, en su hoja en el teléfono. `agenda/index.js` repinta al cruzar
 * el corte, así que un cambio de ancho no deja la pantalla a medias.
 *
 * @returns {boolean}
 */
function _enEscritorio() {
  return !window.matchMedia?.('(max-width: 1023.98px)').matches;
}

/**
 * Primer día posterior a `desde` que tiene algún evento en el mes visible, o
 * `null` si no queda ninguno por delante (DSK.2c, ADR 071 D7).
 *
 * @param {Record<number, any[]>} eventos Mapa día → eventos ya mergeado.
 * @param {number} desde Día actual, excluido.
 * @returns {number|null}
 */
function _proximoDiaConEventos(eventos, desde) {
  const dias = Object.keys(eventos)
    .map(Number)
    .filter(d => Number.isInteger(d) && d > desde && eventos[d]?.length > 0)
    .sort((a, b) => a - b);
  return dias.length > 0 ? dias[0] : null;
}

/**
 * CAL.3: marca que el usuario acaba de navegar hacia la sección desde otra
 * (no una carga inicial de la app directo en #agenda: agenda/index.js solo
 * la llama en el listener de `hashchange`, no en el render de arranque).
 * El próximo `renderAgenda()` intenta auto-seleccionar el día de hoy si
 * tiene compromisos/ingresos y no hay ningún día ya seleccionado; se
 * consume una sola vez, así que navegar entre meses/días dentro de la
 * sección o un re-render por cambio de datos no vuelve a forzar la
 * selección.
 * Debe llamarla el caller (agenda/index.js) antes de renderAgenda(), nunca
 * el propio renderAgenda(): así los tests que llaman renderAgenda()
 * directo no disparan el auto-select por accidente.
 */
export function marcarEntradaSeccion() {
  _entradaInicialPendiente = true;
}

// ── RENDER PRINCIPAL ─────────────────────────────────────────────

/**
 * Renderiza la vista calendario en `#panel-agenda`.
 * No-op si el contenedor no existe.
 */
export function renderAgenda() {
  const el = document.getElementById('panel-agenda');
  if (!el) return;

  _ensureFecha();

  const compromisos = Array.isArray(S.compromisos) ? S.compromisos : [];
  const eventosComp = eventosDelMes(compromisos, _viewYear, _viewMonth);

  // ADR 021: los días de pago de los ingresos activos también son eventos
  // (recordatorio de apartar para los objetivos). Se mergean por día, con el
  // ingreso primero: es el "dinero que entra" del día.
  const ingresos    = Array.isArray(S.ingresos) ? S.ingresos : [];
  const eventosIng  = eventosIngresosDelMes(ingresos, _viewYear, _viewMonth);

  // MT.6d (ADR 048 D3): el plan de aportes de cada meta activa, ya generado y
  // guardado por Metas (MT.6c). Igual que el ingreso, es recordatorio, no
  // pago: entra al mismo mapa mergeado para compartir grilla, detalle del
  // día y leyenda, pero `totalDia`/`totalesDelMes` lo excluyen de la suma.
  const metas       = Array.isArray(S.metas) ? S.metas : [];
  const eventosMeta = eventosMetasDelMes(metas, _viewYear, _viewMonth);

  /** @type {Record<number, any[]>} */
  const eventos = {};
  for (const [d, evs] of Object.entries(eventosIng)) eventos[d] = [...evs];
  for (const [d, evs] of Object.entries(eventosMeta)) {
    eventos[d] = eventos[d] ? [...eventos[d], ...evs] : [...evs];
  }
  for (const [d, evs] of Object.entries(eventosComp)) {
    eventos[d] = eventos[d] ? [...eventos[d], ...evs] : [...evs];
  }

  // MEJ.6c (ADR 292): los recordatorios propios van en su propio mapa. No son
  // dinero: ninguna suma, ni el lote, ni lo vencido los ve.
  const listaRecs = Array.isArray(S.recordatorios) ? S.recordatorios : [];
  // BUG-047: el día en que vence una inversión va con ellos, sin guardarse.
  const inversiones = Array.isArray(S.inversiones) ? S.inversiones : [];
  const recordatorios = avisosDelMes(listaRecs, inversiones, _viewYear, _viewMonth, hoy());
  const nRecsMes = Object.values(recordatorios).reduce((n, rs) => n + rs.length, 0);

  // CAL.3: al entrar a la sección, si hoy tiene compromisos/ingresos y no
  // hay ningún día ya seleccionado, cargar su detalle automáticamente. Solo
  // se dispara si `marcarEntradaSeccion()` armó el flag (ver su doc); un
  // renderAgenda() disparado por navegar meses/días o por state:change no
  // lo activa, así que no pisa lo que el usuario ya tenía abierto.
  // DSK.2c (ADR 071 D7): si hoy no tiene nada, en escritorio el panel abre el
  // próximo día con eventos del mes visible en vez de quedarse vacío. La
  // columna del día ya está en pantalla y vacía no dice nada; con el próximo
  // vencimiento contesta la pregunta antes de que el usuario haga clic.
  // Acotado a escritorio: en móvil el panel nace bajo la grilla y abrirlo sin
  // que el usuario lo pida lo obligaría a desplazarse.
  // ADR 118: en el teléfono tampoco se abre "hoy" solo. El día es una hoja
  // sobre la rejilla, y abrirla al entrar taparía el mes que se vino a ver.
  const enEscritorio = _enEscritorio();
  if (_entradaInicialPendiente) {
    _entradaInicialPendiente = false;
    _autoProximo = false;
    const hoy = new Date();
    const esMesVisibleHoy = _viewYear === hoy.getFullYear() && _viewMonth === hoy.getMonth();
    if (enEscritorio && esMesVisibleHoy && _diaSeleccionado === null) {
      if (eventos[hoy.getDate()]?.length > 0) {
        _diaSeleccionado = hoy.getDate();
      } else {
        const proximo = _proximoDiaConEventos(eventos, hoy.getDate());
        if (proximo !== null) {
          _diaSeleccionado = proximo;
          _autoProximo     = true;
        }
      }
    }
  }

  // Si el día seleccionado se quedó sin eventos (ej. se eliminó el
  // compromiso desde otra sección, o el usuario seleccionó a propósito un
  // día vacío), `_renderDetalleDia` muestra un estado vacío explícito en
  // vez de cerrarse solo (CAL.3).
  const detalleHtml = enEscritorio && _diaSeleccionado !== null
    ? _renderDetalleDia(eventos[_diaSeleccionado] ?? [], _viewYear, _viewMonth, _diaSeleccionado, recordatorios[_diaSeleccionado] ?? [])
    : '';
  // ADR 118: en el teléfono el detalle va en la hoja del día, no bajo el mes.
  // ADR 211 D6: y la hoja es un taco (agenda/telefono.js).
  const hojaDia = document.getElementById('dia-calendario-body');
  if (hojaDia) {
    hojaDia.innerHTML = !enEscritorio && _diaSeleccionado !== null
      ? htmlTacoDia({ eventos, year: _viewYear, month: _viewMonth, dia: _diaSeleccionado, hoyISO: hoy(), recordatorios })
      : '';
  }

  // DIS.11 C1/V-3 (revisa AG.6): la leyenda pasa a pie de la tarjeta del
  // calendario (dentro de .cal-card, sin sticky) y el detalle del día queda
  // inmediatamente después de la tarjeta: nace pegado al mes que lo abrió y
  // 78px más arriba, que es el presupuesto vertical que le faltaba.
  // CAL.4a (ADR 037 D1): el hero del mes encabeza la sección con el total a
  // pagar y el progreso pagado/falta del mes visible.
  const prefijoMes = `${_viewYear}-${String(_viewMonth + 1).padStart(2, '0')}`;

  // Gastos fijos y deudas ya vencidos y sin pagar del mes visible (para
  // marcar cada día de la grilla con el punto de "vencido", DIS.11 C2/V-5).
  // El pago en lote es de "Por pagar" desde la ficha 05 (ADR 069): Agenda ya
  // no ofrece la tarjeta. DSK.2a (ADR 071 D4) le devuelve la ENTRADA en la
  // banda de escritorio, no el flujo.
  const gastosS   = Array.isArray(S.gastos) ? S.gastos : [];
  const pendientes = pendientesDePagoDelMes(eventos, gastosS, prefijoMes, hoy());

  /** @type {Record<number, number>} */
  const vencidosPorDia = {};
  // ADR 134 D3 (con el ADR 132): lo que vence hoy todavía no venció; el
  // día de hoy se marca como hoy, no como vencido.
  const diaHoyMes = esMesDeHoy(_viewYear, _viewMonth) ? new Date().getDate() : null;
  for (const p of pendientes) {
    if (p.dia === diaHoyMes) continue;
    vencidosPorDia[p.dia] = (vencidosPorDia[p.dia] ?? 0) + 1;
  }

  // La grilla marca el día del vencimiento y le basta la lista de arriba; la
  // banda muestra un CONTEO al usuario y ahí manda el conjunto del lote
  // (`pagosPendientesDelMes`, OB.1): el mismo de Atención hoy, de "Pendientes
  // del mes" en Inicio y de la tarjeta de lote. Con otro conjunto, la banda
  // anunciaría un pago más de los que el modal termina ofreciendo.
  //
  // Solo el mes en curso: el conjunto razona contra hoy, y el modal de "Por
  // pagar" hace lo mismo, así que ofrecer el botón sobre un mes navegado
  // abriría un lote vacío.
  const hoyD = new Date();
  const esMesEnCurso = _viewYear === hoyD.getFullYear() && _viewMonth === hoyD.getMonth();
  const vencidosBanda = esMesEnCurso ? pagosPendientesDelMes(compromisos, gastosS, prefijoMes, hoy()) : [];
  // ADR 402: en el mes en curso también sale lo atrasado de antes, como en Inicio.
  const atraso = esMesEnCurso ? atrasoDeOtrosMeses(compromisos, gastosS, hoy()) : 0;

  // CAL.4b (ADR 037 D6): mes sin ningún evento → card de guía a la acción
  // bajo el calendario. La grilla sigue visible (se puede navegar) y los
  // días vacíos siguen clickeables (CAL.3 intacta).
  const emptyMesHtml = totalEventosDelMes(eventos) === 0 && !(atraso > 0)
    ? _renderEmptyMes(_viewMonth)
    : '';
  // ADR 211: el teléfono tiene su propia pantalla (agenda/telefono.js): la
  // banda en el bosque, el mes con cuatro marcas y la agenda partida por tu
  // próximo ingreso. Mismos mapas y el mismo lote; el día sigue en su hoja.
  if (!enEscritorio) {
    const sinNada = compromisos.length === 0 && ingresos.length === 0 && totalEventosDelMes(eventos) === 0
      && listaRecs.length === 0 && !hayVencimientos(inversiones);
    el.innerHTML = htmlCalendarioTelefono({
      eventos, year: _viewYear, month: _viewMonth, hoyISO: hoy(), diaSel: _diaSeleccionado,
      vencidosPorDia, lote: vencidosBanda, atraso, pendientes, sinNada, recordatorios, listaRecordatorios: listaRecs,
    });
    return;
  }

  // DSK.2a (ADR 071 D1/D4): dos envoltorios nuevos, `display: contents` bajo
  // 1024px, así que móvil no cambia ni un nodo. Desde 1024px la banda funde
  // el hero con lo vencido en una superficie, y la fila reparte el mes (8) y
  // el día (4).
  el.innerHTML = `
    ${_renderBandaMes(eventos, _viewYear, _viewMonth, prefijoMes, vencidosBanda, atraso)}
    <div class="cal-fila">
      <article class="cal-card">
        ${_renderCabecera(_viewYear, _viewMonth, eventosComp, eventosIng, eventosMeta, nRecsMes)}
        ${_renderDiasSemana()}
        ${_renderGrid(_viewYear, _viewMonth, eventos, vencidosPorDia, recordatorios)}
        ${_renderLeyenda(eventos, { vencidos: Object.keys(vencidosPorDia).length > 0, esMesEnCurso, recordatorios: nRecsMes > 0 })}
      </article>
      ${detalleHtml}
    </div>
    ${emptyMesHtml}
    ${htmlTusRecordatorios(listaRecs, hoy())}`;
}

/** true si el mes visible es el de hoy. */
function esMesDeHoy(year, month) {
  const d = new Date();
  return year === d.getFullYear() && month === d.getMonth();
}

/**
 * Resumen hablado del mes visible, para `announce()` tras repintar
 * (DIS.11 V-4, regla "repintar también se anuncia"): "Julio 2026, 9
 * compromisos y 1 ingreso". Recorre los mismos mapas de eventos que
 * `renderAgenda()`; index.js no conoce `_viewYear`/`_viewMonth`, que son
 * privados de la vista.
 * @returns {string}
 */
export function resumenMesVisible() {
  _ensureFecha();
  const compromisos = Array.isArray(S.compromisos) ? S.compromisos : [];
  const ingresos    = Array.isArray(S.ingresos) ? S.ingresos : [];
  const metas       = Array.isArray(S.metas) ? S.metas : [];
  const nComp = totalEventosDelMes(eventosDelMes(compromisos, _viewYear, _viewMonth));
  const nIng  = totalEventosDelMes(eventosIngresosDelMes(ingresos, _viewYear, _viewMonth));
  const nMeta = totalEventosDelMes(eventosMetasDelMes(metas, _viewYear, _viewMonth));

  const partes = [
    nComp === 0 ? 'sin compromisos'
      : nComp === 1 ? '1 compromiso'
      : `${nComp} compromisos`,
  ];
  if (nIng > 0)  partes.push(nIng === 1 ? '1 ingreso' : `${nIng} ingresos`);
  if (nMeta > 0) partes.push(nMeta === 1 ? '1 aporte a meta' : `${nMeta} aportes a metas`);

  return `${MONTHS[_viewMonth]} ${_viewYear}, ${partes.join(' y ')}`;
}

/**
 * Día con detalle abierto, o `null`. Lo consulta agenda/index.js después de
 * repintar para decidir a dónde va el foco (DIS.11 V-1): al título del panel
 * si el día se abrió, de vuelta a la celda si se cerró.
 * @returns {number|null}
 */
export function diaSeleccionado() {
  return _diaSeleccionado;
}

// ── PARTES ───────────────────────────────────────────────────────

/**
 * Hero del mes (CAL.4a, ADR 037 D1/D7): total a pagar del mes visible +
 * barra de progreso pagado/falta + ojo de privacidad. Cuarto consumidor del
 * estreno parcial del ADR 033 (degradado de identidad + sombra en reposo),
 * espejo de renderHeroCompromisos() (D.16a).
 *
 * - Enmascarado con `SALDO_MASCARA`/`SALDO_MASCARA_CUENTA` cuando
 *   `S.config.ocultarSaldo` es true (mismo flag que el ojo de Inicio, Mis
 *   cuentas y Deudas: un solo control, IN.2).
 * - Mes sin pagos programados pero con algún evento (ej. solo ingresos):
 *   variante de guía sin cifra, sin barra y sin ojo (nada que enmascarar,
 *   disciplina ADR 034/035).
 * - Mes sin ningún evento (DIS.11 C8/V-8): no se renderiza. La card
 *   `.cal-empty` ya dice lo mismo y con el banner de propósito arriba eran
 *   tres bloques con un solo mensaje.
 * - La barra es decorativa (`aria-hidden`); los montos en texto portan la
 *   información (SC 1.4.11).
 *
 * @param {Record<number, any[]>} eventos Mapa día → eventos ya mergeado.
 * @param {number} year
 * @param {number} month 0-indexed.
 * @param {number} atraso Lo que falta pagar de meses anteriores (ADR 402).
 * @returns {string}
 */
function _renderHeroMes(eventos, year, month, atraso) {
  const oculto = montosOcultos('agenda');
  const { entra, sale, queda, diaPrimeraSalida, diaPrimerIngreso } = flujoDelMes(eventos, atraso);

  // El mes sin ninguna cifra: o no tiene nada (lo dice `_renderEmptyMes`) o
  // solo tiene aportes de meta, que son recordatorios y no dinero movido.
  if (entra <= 0 && sale <= 0) {
    // DIS.11 C8/V-8: mes completamente vacío → guía una sola vez, en la card.
    if (totalEventosDelMes(eventos) === 0) return '';
    return `
      <div class="hero-agenda">
        <p class="hero-agenda__label">${MONTHS[month]} ${year}</p>
        <p class="hero-agenda__titulo">Sin pagos programados</p>
        <p class="hero-agenda__guia">Agrega un gasto fijo o una deuda desde <a class="link" href="#compromisos">Por pagar</a> y aparecerán aquí en su fecha.</p>
      </div>`;
  }

  const mes = MONTHS[month].toLowerCase();

  // `queda` negativo no es un error: en el mes sale más de lo que entra, y
  // decirlo es el trabajo de esta pantalla. Se nombra sin color de alarma
  // (ADR 019: deber un pago no es un error del usuario).
  const enRojo = queda < 0;
  const label  = enRojo ? `Te falta en ${mes}` : `Te queda en ${mes}`;
  const cifra  = oculto ? SALDO_MASCARA : f(Math.abs(queda));

  const entraTxt = oculto ? SALDO_MASCARA_CUENTA : f(entra);
  const saleTxt  = oculto ? SALDO_MASCARA_CUENTA : f(sale);

  // La frase que ninguna otra sección puede escribir: cuándo cae lo primero
  // que sale y cuándo lo primero que entra (K4). El ojo no la enmascara: son
  // fechas, no montos.
  const partes = [];
  if (diaPrimeraSalida !== null) partes.push(`lo primero vence el ${diaPrimeraSalida}`);
  if (diaPrimerIngreso !== null) partes.push(`tu primer ingreso llega el ${diaPrimerIngreso}`);
  // ADR 134 D2: en el mes en curso la frase dice lo próximo desde hoy, con su
  // nombre, y el ingreso que sigue aunque caiga el mes que viene.
  const hoyD = new Date();
  const esMesEnCurso = year === hoyD.getFullYear() && month === hoyD.getMonth();
  const proximo = esMesEnCurso ? fraseLoProximo({ eventos, year, month, hoyISO: hoy() }) : '';
  const lineaHtml = proximo
    ? `<p class="hero-agenda__linea">${proximo}</p>`
    : partes.length
      ? `<p class="hero-agenda__linea">${partes.join('; ').replace(/^./, c => c.toUpperCase())}.</p>`
      : '';

  return `
    <div class="hero-agenda">
      <button class="hero-agenda__ojo" type="button" id="agenda-saldo-ojo"
              data-action="agenda-saldo-visibilidad"
              aria-pressed="${oculto}"
              aria-label="${oculto ? 'Mostrar tus saldos' : 'Ocultar tus saldos'}">
        <svg class="icon" aria-hidden="true"><use href="#i-eye${oculto ? '-off' : ''}"/></svg>
      </button>
      <p class="hero-agenda__label">${label}</p>
      <p class="hero-agenda__valor">${cifra}</p>
      <p class="hero-agenda__flujo">
        <svg class="icon" aria-hidden="true"><use href="#i-agenda"/></svg>
        <span class="hero-agenda__flujo-item">Entra <strong>${entraTxt}</strong></span>
        <span class="hero-agenda__flujo-sep" aria-hidden="true">·</span>
        <span class="hero-agenda__flujo-item">sale <strong>${saleTxt}</strong></span>
      </p>
      ${lineaHtml}
    </div>`;
}

/**
 * Banda del mes (DSK.2a, ADR 071 D4): el hero y lo vencido en una sola
 * superficie desde 1024px.
 *
 * El envoltorio es `display: contents` bajo ese ancho (responsive.css), así
 * que en móvil el hero sigue siendo el hijo directo de `#panel-agenda` que
 * era y el bloque de vencidos no se pinta. La banda no existe si no hay nada
 * que decir: un mes sin pagos programados y sin vencidos no deja envoltorio
 * vacío.
 *
 * @param {Record<number, any[]>} eventos Mapa día → eventos ya mergeado.
 * @param {number} year
 * @param {number} month 0-indexed.
 * @param {string} prefijoMes 'YYYY-MM' del mes visible.
 * @param {Array<{dia:number, monto:number}>} pendientes Vencidos y sin cubrir.
 * @param {number} atraso Lo que falta pagar de meses anteriores (ADR 402).
 * @returns {string}
 */
function _renderBandaMes(eventos, year, month, prefijoMes, pendientes, atraso) {
  const heroHtml = _renderHeroMes(eventos, year, month, atraso);
  const vencHtml = _renderVencidosMes(pendientes, prefijoMes);
  if (!heroHtml && !vencHtml) return '';
  return `<div class="banda-agenda">${heroHtml}${vencHtml}</div>`;
}

/**
 * Bloque derecho de la banda: cuánto de lo que falta ya venció, y la entrada
 * al pago en lote (DSK.2a, ADR 071 D4).
 *
 * Es entrada, no flujo: emite `compromisos-pagar-lote` con el mes visible,
 * la misma acción que ya usan la tarjeta de "Por pagar" y "Pendientes del
 * mes" en Inicio. El formulario, el motor y el modal siguen siendo de
 * `compromisos` (ficha 05, ADR 069) y acá no se duplica ni una línea de eso,
 * ni se agrega un import: la entrada es marcado con `data-action`.
 *
 * El total **no** se enmascara con el ojo: no es un saldo, es el precio de la
 * acción que se está ofreciendo, mismo criterio que `renderLoteCard` y que
 * los montos del modal de pago.
 *
 * Precisión del conteo: la lista es `pagosPendientesDelMes` (OB.1), la que
 * arma `renderAgenda()`. Así la banda dice el mismo número que Atención hoy,
 * "Pendientes del mes" en Inicio y el modal que abre este botón. El rótulo
 * dice el estado real del conjunto: "ya se venció" era falso sobre lo que
 * vence hoy.
 *
 * @param {Array<{dia:number, monto:number, estado:string}>} pendientes
 * @param {string} prefijoMes 'YYYY-MM' del mes visible.
 * @returns {string}
 */
function _renderVencidosMes(pendientes, prefijoMes) {
  const items = Array.isArray(pendientes) ? pendientes : [];
  if (items.length === 0) return '';

  const n     = items.length;
  const total = items.reduce((acc, p) => acc + (Number(p.monto) || 0), 0);
  const dias  = [...new Set(items.map(p => Number(p.dia)).filter(Number.isInteger))]
    .sort((a, b) => a - b);

  // Hasta tres días se nombran ("días 6 y 7"): es la información que deja
  // buscar el pago en la grilla sin abrir el modal. Con más, la enumeración
  // es más larga que la fila y deja de ayudar.
  const cuando = dias.length === 0 ? ''
    : dias.length === 1 ? ` &middot; día ${dias[0]}`
    : dias.length <= 3 ? ` &middot; días ${dias.slice(0, -1).join(', ')} y ${dias[dias.length - 1]}`
    : '';
  const sub = `${n} ${n === 1 ? 'pago' : 'pagos'}${cuando}`;

  return `
    <div class="cal-venc">
      <div class="cal-venc__body">
        <p class="cal-venc__label">${tituloObligaciones(resumenObligaciones(items))}</p>
        <p class="cal-venc__valor">${f(total)}</p>
        <p class="cal-venc__sub">${sub}</p>
      </div>
      <button type="button" class="cal-venc__cta"
              data-action="compromisos-pagar-lote" data-mes="${_esc(prefijoMes)}"
              aria-label="${n === 1 ? 'Pagar este pago' : `Pagar juntos los ${n} pagos`}">
        ${n === 1 ? 'Pagar' : `Pagar los ${n}`}
      </button>
    </div>`;
}

/**
 * Subtítulo de una fila de la hoja de pagos automáticos: la fecha real del
 * movimiento y, cuando la fila está bloqueada, por qué no se puede confirmar.
 * PA.1b: un crédito (`tipo === 'ingreso'`) no tiene bloqueo por saldo, solo
 * por cuenta, y su verbo es "llegar" en vez de "salir".
 *
 * @param {{tipo:string, fecha:string, cuentaNombre:string|null, bloqueo:string|null, falta:number}} it
 * @returns {string}
 */
function _subFilaAutomatico(it) {
  const esCredito = it.tipo === 'ingreso';
  const cuando = `${esCredito ? 'Debía llegar el' : 'Venció el'} ${fechaLegible(it.fecha)}`;
  if (it.bloqueo === 'cuenta') {
    return esCredito
      ? `${cuando} &middot; sin cuenta asignada: edítalo y elige a cuál llega`
      : `${cuando} &middot; sin cuenta asignada: edítalo y elige de cuál sale`;
  }
  if (it.bloqueo === 'saldo') {
    return `${cuando} &middot; a ${_esc(it.cuentaNombre ?? 'la cuenta')} le faltan ${f(it.falta)}`;
  }
  return `${cuando} &middot; ${_esc(it.cuentaNombre ?? 'tu cuenta')}`;
}

/**
 * Cuerpo de la hoja "Pagos automáticos" (PA.1a débitos + PA.1b créditos, ADR
 * 052 D1-D3): lo que el banco movió solo mientras la app estaba cerrada,
 * listo para confirmar.
 *
 * Reusa el lenguaje visual del pago en lote (`lote-*`): es la misma operación
 * vista desde los dos lados, y darle un componente propio sería vocabulario
 * nuevo sin nada nuevo que decir. La diferencia real está en el intro (acá el
 * usuario no eligió el movimiento: viene a revisar lo que ya pasó), en la fila
 * bloqueada (explica qué falta en vez de dejar registrar a ciegas) y en el
 * signo del monto (`+` para un crédito, PA.1b).
 *
 * Las filas bloqueadas van desmarcadas y deshabilitadas, nunca ocultas: el
 * usuario tiene que enterarse de que ese movimiento no se pudo cubrir (esa es
 * la alerta accionable que pedía el brief), no descubrirlo por ausencia.
 *
 * @param {Array<{id:string, descripcion:string, monto:number, fecha:string,
 *   tipo:string, cuentaNombre:string|null, bloqueo:string|null, falta:number}>} items
 * @returns {string}
 */
export function renderFormAutomaticos(items) {
  const lista = items ?? [];

  const filas = lista.map(it => `
    <label class="lote-row${it.bloqueo ? ' lote-row--bloqueada' : ''}">
      <input type="checkbox" class="lote-row__check"${it.bloqueo ? ' disabled' : ' checked'}
             data-auto-id="${_esc(it.id)}" data-auto-fecha="${_esc(it.fecha)}"
             data-lote-monto="${Number(it.monto) || 0}" />
      <span class="lote-row__body">
        <span class="lote-row__name">${_esc(it.descripcion || 'Sin nombre')}</span>
        <span class="lote-row__sub">${_subFilaAutomatico(it)}</span>
      </span>
      <span class="lote-row__amount">${it.tipo === 'ingreso' ? '+' : ''}${f(Number(it.monto) || 0)}</span>
    </label>`).join('');

  const bloqueadas = lista.filter(it => it.bloqueo).length;
  const aviso = bloqueadas === 0 ? '' : `
    <p class="form-hint form-hint--danger">${bloqueadas === 1
      ? 'Uno de estos movimientos no se puede registrar todavía. La fila dice qué falta.'
      : `${bloqueadas} de estos movimientos no se pueden registrar todavía. Cada fila dice qué falta.`}</p>`;

  return `
    <p class="lote-intro">Estos movimientos entran o salen solos de tus cuentas y ya vencieron. Confírmalos para registrarlos con su fecha real, o desmarca los que tu banco no haya movido.</p>
    <div class="lote-lista">${filas}</div>
    ${aviso}
    <p class="lote-total" data-role="auto-total" aria-live="polite"></p>
    <div class="modal__footer modal__footer--principal">
      <button type="button" class="btn btn-ghost" data-action="modal-close">Ahora no</button>
      <button type="button" class="btn btn-primary" data-action="agenda-confirmar-automaticos">
        <svg class="icon" aria-hidden="true"><use href="#i-check-circle"/></svg>
        <span data-role="auto-cta-texto">Confirmar movimientos</span>
      </button>
    </div>`;
}

function _renderCabecera(year, month, eventos, eventosIng = {}, eventosMeta = {}, nRecs = 0) {
  const total = totalEventosDelMes(eventos);
  // CAL.4b (ADR 037 D2): el subtítulo separa compromisos de ingresos; el
  // día de ingreso no es un pago y no debe contarse como tal (ADR 021).
  // MT.6d: los aportes de meta se cuentan aparte, mismo criterio.
  const nIng  = totalEventosDelMes(eventosIng);
  const nMeta = totalEventosDelMes(eventosMeta);
  // MV2.27b (ADR 111 D4): bajo "Octubre 2026" el "este mes" sobra y en el
  // teléfono partía la línea; va en su span para que el CSS lo calle bajo
  // 1024px sin cambiar el texto que se lee.
  const esteMes = '<span class="cal-card__sub-mes"> este mes</span>';
  const partes = [
    total === 0
      ? `Sin pagos${esteMes}`
      : total === 1
      ? `1 pago${esteMes}`
      : `${total} pagos${esteMes}`,
  ];
  if (nIng > 0)  partes.push(nIng === 1 ? '1 ingreso' : `${nIng} ingresos`);
  if (nMeta > 0) partes.push(nMeta === 1 ? '1 aporte a meta' : `${nMeta} aportes a metas`);
  if (nRecs > 0) partes.push(nRecs === 1 ? '1 recordatorio' : `${nRecs} recordatorios`);
  const subtitle = partes.join(' · ');

  return `
    <header class="cal-card__header">
      <button type="button" class="cal-card__nav"
              data-action="agenda-prev-mes"
              aria-label="Mes anterior">‹</button>
      <div class="cal-card__title-wrap">
        <h2 class="cal-card__title">${MONTHS[month]} ${year}</h2>
        <p class="cal-card__subtitle">${subtitle}</p>
      </div>
      <button type="button" class="cal-card__nav"
              data-action="agenda-next-mes"
              aria-label="Mes siguiente">›</button>
    </header>`;
}

function _renderDiasSemana() {
  // Convención CO: semana empieza en lunes.
  const dias = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];
  return `
    <div class="cal-grid cal-grid--header" aria-hidden="true">
      ${dias.map(d => `<span class="cal-grid__dow">${d}</span>`).join('')}
    </div>`;
}

/**
 * Grilla del mes.
 *
 * DIS.11 V-6: sin `role="grid"` ni `role="gridcell"`. El patrón grid exige
 * filas (`role="row"`) y un teclado de flechas; acá hay una lista de botones,
 * cada uno con su aria-label completo, y eso es lo que se anuncia. `role
 * ="group"` conserva el nombre accesible del conjunto sin prometer una
 * navegación que no existe.
 *
 * @param {number} year
 * @param {number} month 0-indexed.
 * @param {Record<number, any[]>} eventos
 * @param {Record<number, number>} [vencidosPorDia] Pagos vencidos y sin
 *   registrar por día (DIS.11 C2/V-5), calculados una sola vez en
 *   `renderAgenda()` a partir de `pendientesDePagoDelMes`.
 * @returns {string}
 */
function _renderGrid(year, month, eventos, vencidosPorDia = {}, recordatorios = {}) {
  const diasEnMes  = new Date(year, month + 1, 0).getDate();
  const firstDay   = new Date(year, month, 1).getDay();        // 0=Dom
  const startOffset = firstDay === 0 ? 6 : firstDay - 1;        // si dom, ponemos en col 7

  const hoy           = new Date();
  const esMesActual   = hoy.getFullYear() === year && hoy.getMonth() === month;
  const diaHoy        = hoy.getDate();
  // DSK.2b (ADR 071 D3): el estado de pago de cada fila de la celda se lee
  // contra el mes visible, igual que en el detalle del día.
  const prefijo       = `${year}-${String(month + 1).padStart(2, '0')}`;

  let html = '<div class="cal-grid" role="group" aria-label="Días del mes">';

  for (let i = 0; i < startOffset; i++) {
    html += '<div class="cal-day cal-day--empty" aria-hidden="true"></div>';
  }

  for (let d = 1; d <= diasEnMes; d++) {
    const evs       = eventos[d] || [];
    const nRec      = (recordatorios[d] ?? []).length;
    const hayEvs    = evs.length > 0 || nRec > 0;
    const esHoy     = esMesActual && d === diaHoy;
    const esPasado  = esMesActual && d < diaHoy;
    const esSelecc  = d === _diaSeleccionado;
    // DIS.11 C2/V-5: día con pagos ya vencidos y sin registrar. Toma el
    // amarillo de aviso (familia warning, nunca danger: deber un pago no es
    // un error del usuario, ADR 019) y queda fuera de la atenuación de
    // "pasado", que pintaba lo que hay que atender como lo más tenue del mes.
    const nVencidos = vencidosPorDia?.[d] ?? 0;
    // Ficha 08 (K4): el día en que entra dinero se marca, no solo se puntea.
    // Era la única razón por la que esta sección existe y era lo que menos se
    // veía: un punto verde de 4px entre otros puntos. Mismo mecanismo que el
    // vencido, con el color de "entra" que la leyenda ya usa.
    const hayIngreso = evs.some(e => e?.tipo === 'ingreso');

    const cls = [
      'cal-day',
      esHoy    && 'cal-day--today',
      hayEvs   && 'cal-day--has-events',
      esSelecc && 'cal-day--selected',
      esPasado && !esHoy && 'cal-day--past',
      hayIngreso && 'cal-day--ingreso',
      nVencidos > 0 && 'cal-day--vencido',
    ].filter(Boolean).join(' ');

    // ADR 021: el aria-label distingue día de ingreso de compromisos a pagar.
    // MT.6d: un aporte de meta tampoco es un compromiso, se nombra aparte.
    const nIng  = evs.filter(e => e?.tipo === 'ingreso').length;
    const nMeta = evs.filter(e => e?.tipo === 'meta').length;
    const nComp = evs.length - nIng - nMeta;
    const partes = [];
    if (nIng > 0)  partes.push('día de ingreso');
    if (nMeta > 0) partes.push(`${nMeta} ${nMeta === 1 ? 'aporte a meta' : 'aportes a metas'}`);
    if (nComp > 0) partes.push(`${nComp} ${nComp === 1 ? 'compromiso' : 'compromisos'}`);
    if (nVencidos > 0) partes.push(`${nVencidos} ${nVencidos === 1 ? 'vencido' : 'vencidos'}`);
    if (nRec > 0) partes.push(`${nRec} ${nRec === 1 ? 'recordatorio' : 'recordatorios'}`);
    const aria = hayEvs
      ? `Día ${d}, ${partes.join(', ')}`
      : `Día ${d}, sin compromisos`;

    // CAL.3: todos los días son interactivos, con o sin eventos. Un día
    // vacío también se puede seleccionar; el detalle muestra "sin
    // compromisos este día" en vez de no responder al click.
    // CAL.4b: la fila de dots se pinta siempre (vacía si no hay eventos)
    // para que el número quede a la misma altura en todas las celdas del
    // grid centrado.
    html += `
      <button type="button" class="${cls}"
              aria-label="${aria}"
              data-action="agenda-mostrar-dia" data-day="${d}">
        <span class="cal-day__num">${d}</span>
        ${hayEvs ? _renderDots(evs, nRec) : '<div class="cal-day__dots" aria-hidden="true"></div>'}
        ${hayEvs ? _renderEventosCelda(evs, prefijo, d, recordatorios[d]) : ''}
      </button>`;
  }

  html += '</div>';
  return html;
}

/**
 * Hasta 3 dots por celda, uno por compromiso, coloreado por tipo.
 * Si hay > 3, el último muestra "+N".
 */
function _renderDots(evs, nRec = 0) {
  // MEJ.6c (ADR 292): los recordatorios, después de los eventos.
  const tipos = [...evs.map(c => c.tipo ?? 'fijo'), ...Array.from({ length: nRec }, () => 'recordatorio')];
  let dots = tipos.slice(0, 3).map(tipo => `<span class="cal-dot cal-dot--${tipo}" aria-hidden="true"></span>`).join('');

  if (tipos.length > 3) {
    dots += `<span class="cal-day__more" aria-hidden="true">+${tipos.length - 3}</span>`;
  }

  return `<div class="cal-day__dots">${dots}</div>`;
}

/** Máximo de filas que caben en una celda de 80px sin desbordarla. */
const _MAX_FILAS_CELDA = 3;

/**
 * Contenido de la celda en escritorio (DSK.2b, ADR 071 D3): qué pasa ese día y
 * por cuánto.
 *
 * Se emite en **todos los anchos** y es CSS quien decide qué se ve: bajo
 * 1024px estas filas están ocultas y manda la fila de puntos de móvil; desde
 * 1024px es al revés. Decidirlo en CSS y no en JavaScript es deliberado: la
 * vista no repinta al cambiar el ancho de la ventana (limitación aceptada en
 * IN.9b y DSK.1a), así que un reparto hecho en JS dejaría la celda equivocada
 * hasta la siguiente acción del usuario.
 *
 * La regla de contenido, medida contra el mes de quincena colombiano (el 15 y
 * el 30 concentran casi todo):
 * - **Ingresos y aportes a meta nunca se agregan.** El ingreso entra o no
 *   entra, y es el dato que más decide (ADR 021); el aporte a meta es
 *   recordatorio y no suma al total del día (ADR 048 D3).
 * - **Hasta dos pagos se nombran** con su monto.
 * - **Desde tres, la celda pasa a agregado**: cuántos y cuánto suman. Listar 2
 *   de 9 es arbitrario y no contesta "¿cuánto sale el 15?", que es la pregunta
 *   de la sección.
 *
 * Las filas son `aria-hidden`: el nombre accesible del día lo da el
 * `aria-label` del botón, que ya cuenta ingresos, aportes, compromisos y
 * vencidos, y duplicarlo acá haría que el lector lo leyera dos veces.
 *
 * @param {any[]} evs Eventos del día, ya mergeados.
 * @param {string} prefijo 'YYYY-MM' del mes visible.
 * @returns {string}
 */
function _renderEventosCelda(evs, prefijo, dia, recs = []) {
  const gastos = Array.isArray(S.gastos) ? S.gastos : [];
  const oculto = montosOcultos('agenda');

  const recordatorios = evs.filter(e => e?.tipo === 'ingreso' || e?.tipo === 'meta');
  const pagos         = evs.filter(e => e?.tipo !== 'ingreso' && e?.tipo !== 'meta');

  const filas = recordatorios.map(e => {
    const esIngreso = e.tipo === 'ingreso';
    const monto     = Number(e.monto) || 0;
    const montoTxt  = oculto ? SALDO_MASCARA_CUENTA : f(monto);
    return _filaCelda({
      tipo:  e.tipo ?? 'ingreso',
      nombre: e.descripcion ?? (esIngreso ? 'Ingreso' : 'Aporte a meta'),
      monto: esIngreso ? `+${montoTxt}` : montoTxt,
      clase: esIngreso ? ' cal-day__ev-monto--in' : '',
    });
  });

  if (pagos.length > 0 && pagos.length <= 2) {
    for (const c of pagos) {
      const tipo  = c.tipo ?? 'fijo';
      const deuda = tipo === 'deuda-entidad' || tipo === 'deuda-personal';
      const monto = Number(deuda ? c.cuotaMensual : c.monto) || 0;
      // CAL.4c: un pago ya completo del mes visible se tacha y se apaga, en vez
      // de desaparecer: el día conserva lo que pasa en él.
      const pagado = _pagadoEnElDia(gastos, c, prefijo, dia);
      filas.push(_filaCelda({
        tipo,
        nombre: c.descripcion ?? 'Sin nombre',
        monto:  oculto ? SALDO_MASCARA_CUENTA : f(monto),
        clase:  pagado ? ' cal-day__ev-monto--pagado' : '',
      }));
    }
  } else if (pagos.length >= 3) {
    // Un punto por tipo presente, no uno por pago: con nueve pagos la tira de
    // puntos sería más ancha que la cifra que importa.
    const tipos = [...new Set(pagos.map(c => c.tipo ?? 'fijo'))].slice(0, 3);
    const mix   = tipos.map(t => `<span class="cal-dot cal-dot--${t}"></span>`).join('');
    const suma  = oculto ? SALDO_MASCARA_CUENTA : f(totalDia(pagos));
    filas.push(`
      <span class="cal-day__ev cal-day__ev--agg">
        <span class="cal-day__ev-name"><span class="cal-day__mix">${mix}</span><span>${pagos.length} pagos</span></span>
        <span class="cal-day__ev-monto">${suma}</span>
      </span>`);
  }

  // MEJ.6c: el recordatorio dice su nombre y no lleva cifra (no es dinero).
  for (const r of recs ?? []) filas.push(_filaCelda({ tipo: 'recordatorio', nombre: r.concepto, monto: '', clase: '' }));

  const visibles = filas.slice(0, _MAX_FILAS_CELDA);
  const resto    = filas.length - visibles.length;
  const mas      = resto > 0
    ? `<span class="cal-day__ev-mas">+${resto}</span>`
    : '';

  return `<span class="cal-day__evs" aria-hidden="true">${visibles.join('')}${mas}</span>`;
}

/**
 * Una fila de la celda: punto de tipo, nombre y monto.
 * @param {{tipo:string, nombre:string, monto:string, clase:string}} fila
 * @returns {string}
 */
function _filaCelda({ tipo, nombre, monto, clase }) {
  return `
    <span class="cal-day__ev">
      <span class="cal-day__ev-name"><span class="cal-dot cal-dot--${_esc(tipo)}"></span><span>${_esc(nombre)}</span></span>
      <span class="cal-day__ev-monto${clase}">${monto}</span>
    </span>`;
}

/** Etiqueta de leyenda por tipo de evento (color e ícono ya los da `cal-dot--*`, CSS). */
/** Cada cuánto se repite un pago, en palabras (ADR 134 D5). */
const _CADA = { Mensual: 'cada mes', Quincenal: 'cada quincena', Semanal: 'cada semana', Diario: 'cada día', Anual: 'cada año', Bimestral: 'cada dos meses', Trimestral: 'cada tres meses', Semestral: 'cada seis meses' };

const _LABEL_LEYENDA = {
  'ingreso':        'Día de ingreso',
  'meta':           'Aporte a meta',
  'fijo':           'Gasto fijo',
  'deuda-entidad':  'Deuda entidad',
  'deuda-personal': 'Deuda personal',
};

/**
 * Leyenda de tipos (CAL.2): dinámica, solo lista los tipos de evento que
 * realmente aparecen en el mes visible, en el orden canónico de
 * `tiposPresentesEnMes`. Color, ícono y nomenclatura son los oficiales de
 * cada tipo (`cal-dot--*`, ya usados en los puntos del calendario); esta
 * función solo decide qué entradas mostrar, no cómo se ven.
 *
 * DIS.11 C6/V-3 (revisa AG.6): se emite DENTRO de `.cal-card`, como pie de la
 * tarjeta que explica, y sin sticky. La clave queda junto al mapa y el panel
 * del día sube 78px.
 *
 * @param {ReturnType<import('./logic.js').eventosDelMes>} eventos
 */
function _renderLeyenda(eventos, { vencidos = false, esMesEnCurso = false, recordatorios = false } = {}) {
  const tipos = tiposPresentesEnMes(eventos);
  if (tipos.length === 0 && !recordatorios) return '';

  // ADR 134 D3: la leyenda dice lo que sale y lo que entra, no los tipos de
  // pago (cada pago dice su tipo en su fila); el día vencido y hoy también.
  const sale = tipos.some(t => t !== 'ingreso' && t !== 'meta');
  const items = [
    sale && ['cal-dot cal-dot--sale', 'Sale un pago'],
    tipos.includes('ingreso') && ['cal-dot cal-dot--ingreso', 'Entra un ingreso'],
    tipos.includes('meta') && ['cal-dot cal-dot--meta', _LABEL_LEYENDA.meta],
    recordatorios && ['cal-dot cal-dot--recordatorio', 'Recordatorio'],
    vencidos && ['cal-legend__dia cal-legend__dia--vencido', 'Vencido'],
    esMesEnCurso && ['cal-legend__dia cal-legend__dia--hoy', 'Hoy'],
  ].filter(Boolean).map(([cls, txt]) => `
      <span class="cal-legend__item">
        <span class="${cls}" aria-hidden="true"></span> ${txt}
      </span>`).join('');

  return `<div class="cal-legend" aria-label="Leyenda del calendario">${items}</div>`;
}

/**
 * Empty state del mes (CAL.4b, ADR 037 D6): mes visible sin ningún evento.
 * Guía a la acción en vez de dejar la pantalla vacía: teja índigo de la
 * sección + enlace a "Por pagar" (ficha 05, ADR 069), dueña de crear un
 * gasto fijo o una deuda desde que esa ficha centralizó ahí la alta.
 *
 * @param {number} month 0-indexed.
 * @returns {string}
 */
function _renderEmptyMes(month) {
  // ADR 134 D5: quien todavía no tiene ni pagos ni ingresos no viene a ver un
  // mes despejado: viene a empezar. El botón abre el gasto fijo de una vez.
  const sinNada = (S.compromisos ?? []).length === 0 && (S.ingresos ?? []).length === 0;
  if (sinNada) {
    return `
    <div class="cal-empty cal-empty--inicio">
      <span class="cal-empty__teja" aria-hidden="true"><svg class="icon" aria-hidden="true"><use href="#i-agenda"/></svg></span>
      <p class="cal-empty__title">Tus pagos del mes, en un solo lugar</p>
      <p class="cal-empty__desc">Agrega en Por pagar tu arriendo, tus servicios o tus deudas. Aquí vas a ver qué día sale cada uno y qué día entra tu ingreso, para que no se te pase ninguno.</p>
      <button type="button" class="btn btn-primary cal-empty__agregar" data-action="comp-elegir-tipo-nuevo-ir" data-tipo="fijo">
        <svg class="icon" aria-hidden="true"><use href="#i-plus"/></svg>Agregar un pago fijo
      </button>
    </div>`;
  }
  return `
    <div class="cal-empty">
      <span class="cal-empty__teja" aria-hidden="true"><svg class="icon" aria-hidden="true"><use href="#i-agenda"/></svg></span>
      <p class="cal-empty__title">${MONTHS[month]} está despejado</p>
      <p class="cal-empty__desc">No hay nada con fecha este mes: ni pagos programados ni ingresos previstos. Cuando programes alguno, aparecerá aquí.</p>
      <a class="btn btn-primary" href="#compromisos">
        Programar en Por pagar
      </a>
    </div>`;
}

// ── DETALLE DEL DÍA ──────────────────────────────────────────────

/**
 * Panel del día seleccionado. El título lleva `tabindex="-1"` porque
 * agenda/index.js le manda el foco después de abrir un día (DIS.11 C1/V-1):
 * el navegador lo trae a pantalla y el lector lo anuncia. Sin eso, tocar un
 * día no cambiaba nada visible: el panel nacía fuera del viewport.
 */
function _renderDetalleDia(evs, year, month, dia, recs = []) {
  const fecha   = new Date(year, month, dia);
  const dow     = DOW_LARGO[fecha.getDay()];
  // MV2.27c (ADR 111 D5): el mes en minúscula, como en el resto de la app.
  // ADR 134 D5: hoy, mañana y ayer se nombran antes del día.
  const ahora   = new Date();
  const dif     = Math.round((fecha - new Date(ahora.getFullYear(), ahora.getMonth(), ahora.getDate())) / 86_400_000);
  const relativo = { 0: 'Hoy', 1: 'Mañana', [-1]: 'Ayer' }[dif];
  const titulo  = relativo
    ? `${relativo}, ${dow.toLowerCase()} ${dia} de ${MONTHS[month].toLowerCase()}`
    : `${dow} ${dia} de ${MONTHS[month].toLowerCase()}`;

  // CAL.3: día seleccionado sin compromisos ni ingresos (a propósito, o
  // porque se eliminó el compromiso desde otra sección). En vez de no
  // mostrar nada, decirlo explícito: mismo encabezado, sin total ni lista.
  // MEJ.6c (ADR 292): los recordatorios del día y, de hoy en adelante, uno nuevo.
  const isoDia = `${year}-${String(month + 1).padStart(2, '0')}-${String(dia).padStart(2, '0')}`;
  const recsHtml = recs.map(htmlRecordatorioDelDiaEscritorio).join('');
  const nuevoRec = dif >= 0 ? htmlNuevoRecordatorioDelDia(isoDia) : '';

  if (evs.length === 0) {
    return `
      <section class="cal-detail" aria-label="Compromisos del ${titulo}">
        <header class="cal-detail__header">
          <div class="cal-detail__title-wrap">
            <h3 class="cal-detail__title" id="cal-detail-titulo" tabindex="-1">${titulo}</h3>
            <p class="cal-detail__subtitle">${recs.length ? (recs.length === 1 ? '1 recordatorio' : `${recs.length} recordatorios`) : 'Sin compromisos ni ingresos este día'}</p>
          </div>
          <button type="button" class="cal-detail__close"
                  data-action="agenda-mostrar-dia"
                  data-day="${dia}"
                  aria-label="Cerrar detalle del día"><svg class="icon" aria-hidden="true"><use href="#i-x"/></svg></button>
        </header>
        ${recsHtml ? `<ul class="cal-detail__list">${recsHtml}</ul>` : ''}
        ${nuevoRec}
      </section>`;
  }

  // ADR 021: el resumen separa el día de ingreso de los compromisos a pagar.
  // MT.6d: el aporte de meta se nombra aparte, mismo criterio.
  const nIng    = evs.filter(e => e?.tipo === 'ingreso').length;
  const nMeta   = evs.filter(e => e?.tipo === 'meta').length;
  const nComp   = evs.length - nIng - nMeta;
  const partes  = [];
  if (nIng > 0)  partes.push('día de ingreso');
  if (nMeta > 0) partes.push(nMeta === 1 ? '1 aporte a meta' : `${nMeta} aportes a metas`);
  if (nComp > 0) partes.push(nComp === 1 ? '1 pago' : `${nComp} pagos`);
  if (recs.length > 0) partes.push(recs.length === 1 ? '1 recordatorio' : `${recs.length} recordatorios`);
  // DSK.2c (ADR 071 D7): cuando el panel lo abrió la app (hoy no tenía nada),
  // el subtítulo lo dice. Sin eso, el usuario podría leer ese día como si
  // fuera hoy.
  const resumen = _autoProximo
    ? ['Lo próximo con fecha', ...partes].join(' · ')
    : partes.join(' · ');
  // AG.5: total a pagar ese día, visible de inmediato junto al título (no
  // hay que desplazarse por la lista de items para verlo).
  // CAL.4c (ADR 037 D5): cuando todos los compromisos del día están
  // completos, el label cambia a "Pagado este día" (verde): refuerzo en
  // positivo, no alarma (ADR 019).
  // CAL.4c (ADR 037 D7): el ojo del hero también enmascara este total.
  const prefijo = `${year}-${String(month + 1).padStart(2, '0')}`;
  const gastos  = Array.isArray(S.gastos) ? S.gastos : [];
  const oculto  = montosOcultos('agenda');
  const comps   = evs.filter(e => e?.tipo !== 'ingreso' && e?.tipo !== 'meta');
  const todoPagado = comps.length > 0 &&
    comps.every(c => _pagadoEnElDia(gastos, c, prefijo, Number(dia)));

  // Ficha 08 (K1): el día se mide igual que el mes, con sus dos lados. Antes
  // decía solo "Total a pagar" incluso en un día que solo traía un ingreso,
  // así que el resumen del día repetía el defecto del hero en pequeño.
  // `flujoDelMes` acepta un mapa día → eventos, así que un solo día es un mapa
  // de una entrada: cero cálculo nuevo.
  const { entra: entraDia, sale: saleDia } = flujoDelMes({ [dia]: evs });
  const entraTxt = oculto ? SALDO_MASCARA_CUENTA : f(entraDia);
  const saleTxt  = oculto ? SALDO_MASCARA_CUENTA : f(saleDia);

  // CAL.4c (ADR 037 D5) se conserva: con todo cubierto el label afirma el
  // pago en vez de pedirlo (refuerzo en positivo, ADR 019).
  const lados = [];
  if (entraDia > 0) lados.push(`entra <strong>${entraTxt}</strong>`);
  if (saleDia > 0) {
    lados.push(todoPagado ? `pagado este día <strong>${saleTxt}</strong>` : `sale <strong>${saleTxt}</strong>`);
  }
  // Con un solo lado se dice el otro en voz alta: "sale X" a secas deja al
  // usuario sin saber si ese día además entraba algo.
  if (lados.length === 1) lados.push(entraDia > 0 ? 'no sale nada' : 'no entra nada');

  // MV2.27b (ADR 111 D4): cada lado en un span que no se parte, con el
  // separador pegado al primero ("Entra $X ·" / "sale $Y"): si no cabe, baja
  // la pieza entera y no el monto solo. El texto que se lee es el mismo.
  if (lados.length) lados[0] = lados[0].replace(/^./, c => c.toUpperCase());
  const resumenDia = lados
    .map((l, i) => `<span class="cal-detail__lado">${l}${i < lados.length - 1 ? ' ·' : ''}</span>`)
    .join(' ');

  const totalPagarHtml = resumenDia
    ? `<p class="cal-detail__total${todoPagado ? ' cal-detail__total--pagado' : ''}">${resumenDia}</p>`
    : '';

  const items = evs.map(c => {
    if (c?.tipo === 'ingreso') return _renderDetalleItemIngreso(c);
    if (c?.tipo === 'meta')    return _renderDetalleItemMeta(c);
    return _renderDetalleItem(c, year, month, Number(dia));
  }).join('');

  return `
    <section class="cal-detail" aria-label="Compromisos del ${titulo}">
      <header class="cal-detail__header">
        <div class="cal-detail__title-wrap">
          <h3 class="cal-detail__title" id="cal-detail-titulo" tabindex="-1">${titulo}</h3>
          <p class="cal-detail__subtitle">${resumen}</p>
          ${totalPagarHtml}
        </div>
        <button type="button" class="cal-detail__close"
                data-action="agenda-mostrar-dia"
                data-day="${dia}"
                aria-label="Cerrar detalle del día"><svg class="icon" aria-hidden="true"><use href="#i-x"/></svg></button>
      </header>
      <ul class="cal-detail__list">
        ${items}${recsHtml}
      </ul>
      ${comps.length > 0 ? '<p class="cal-detail__nota">Desde Por pagar lo marcas como pagado. Al volver, el día sigue abierto.</p>' : ''}
      ${nuevoRec}
    </section>`;
}

/**
 * Item de detalle para un día de ingreso (ADR 021). Muestra el ingreso que
 * llega ese día y el recordatorio de apartar para los objetivos, con el CTA
 * que abre el asistente "Distribuir mi ingreso" de Mis cuentas (una sola
 * fuente de verdad para los montos sugeridos: sin réplica del motor aquí).
 *
 * @param {{ id:string, descripcion?:string, monto?:number, frecuencia?:string }} ing
 * @returns {string}
 */
function _renderDetalleItemIngreso(ing) {
  const desc  = _esc(ing.descripcion ?? 'Ingreso');
  const frec  = _esc(ing.frecuencia ?? '');
  const monto = Number(ing.monto) || 0;
  // CAL.4c (ADR 037 D7): el ojo del hero también enmascara el monto.
  const oculto   = montosOcultos('agenda');
  const montoTxt = oculto ? SALDO_MASCARA_CUENTA : f(monto);

  // CAL.4c (ADR 037 D4): el recordatorio de apartar (ADR 021) pasa de línea
  // de texto a callout verde con ícono, fuera del cuerpo para ocupar el
  // ancho completo de la tarjeta.
  return `
    <li class="cal-detail__item cal-detail__item--ingreso">
      <span class="cal-detail__icon cal-detail__icon--ingreso" aria-hidden="true">${tejaCategoria(CATEGORIA_INGRESO_ICONO[ing.categoria] ?? 'i-saldo', 'ingresos')}</span>
      <div class="cal-detail__body">
        <p class="cal-detail__name">${desc}</p>
        <p class="cal-detail__sub">Ingreso${frec ? ` · ${frec}` : ''}</p>
      </div>
      ${monto > 0 ? `<p class="cal-detail__amount text-success">+${montoTxt}</p>` : ''}
      <div class="cal-detail__callout-ingreso" role="status">
        <svg class="icon" aria-hidden="true"><use href="#i-lightbulb"/></svg>
        <p>Hoy llega tu dinero: recuerda apartar para tus objetivos antes de gastarlo.</p>
      </div>
      <div class="cal-detail__actions">
        <button type="button" class="btn btn-sm btn-dominio" data-dom="tesoreria"
                data-action="agenda-distribuir-ingreso"
                aria-label="Distribuir el ingreso ${desc} entre tus objetivos">
          Distribuir →
        </button>
      </div>
    </li>`;
}

/**
 * Item de detalle para un aporte del plan de una meta (MT.6d, ADR 048 D3).
 * El plan es **visible y recordatorio, nunca ejecución**: no hay botón que
 * registre el aporte solo, el CTA abre el mismo modal de aporte que ya usa
 * Metas (`data-action="abonar-meta"`, registrado por `metas/index.js` en el
 * bootstrap de la app). Agenda no importa Metas (ADN #10): solo reutiliza la
 * acción global ya cableada.
 *
 * @param {{ id:string, descripcion?:string, monto?:number }} m
 * @returns {string}
 */
function _renderDetalleItemMeta(m) {
  const desc  = _esc(m.descripcion || 'Meta');
  const monto = Number(m.monto) || 0;
  const oculto   = montosOcultos('agenda');
  const montoTxt = oculto ? SALDO_MASCARA_CUENTA : f(monto);

  return `
    <li class="cal-detail__item cal-detail__item--meta">
      <span class="cal-detail__icon cal-detail__icon--meta" aria-hidden="true">${tejaCategoria('i-metas', 'metas')}</span>
      <div class="cal-detail__body">
        <p class="cal-detail__name">${desc}</p>
        <p class="cal-detail__sub">Aporte sugerido a tu meta</p>
      </div>
      ${monto > 0 ? `<p class="cal-detail__amount">${montoTxt}</p>` : ''}
      <div class="cal-detail__actions">
        <button type="button" class="btn btn-sm btn-dominio" data-dom="metas"
                data-action="abonar-meta" data-id="${_esc(m.id)}"
                aria-label="Aportar a ${desc}">
          Aportar →
        </button>
      </div>
    </li>`;
}

function _renderDetalleItem(c, viewYear, viewMonth, dia) {
  const tipo  = c.tipo ?? 'fijo';
  const label = _esc(LABEL_TIPO[tipo] ?? tipo);
  const desc  = _esc(c.descripcion ?? '(sin descripción)');
  // ADR 134 D5: "cada mes", no "Mensual".
  const frec  = _esc(_CADA[c.frecuencia] ?? c.frecuencia ?? '');
  // MK.2 (ADR 025): si el nombre menciona una marca conocida (Netflix, Claro,
  // Bancolombia...), la teja de marca es el ícono principal. Con categoría
  // predefinida el nombre que escribió el usuario vive en `nota` (AG.4), por
  // eso se buscan ambos campos. Sin marca aplica AG.2/ID.3: con categoría,
  // la teja de categoría es el ícono principal (izquierda), como en Gastos;
  // sin categoría (o en deudas, campo exclusivo de tipo=fijo), el ícono
  // genérico del tipo. Con categoría, la teja usa el color de esa
  // categoría (dominio "presupuesto", igual que en Gastos); sin ella, el
  // círculo genérico de "fijo" usa el índigo propio del calendario
  // (IV.2c, ADR 031): el color que .cal-dot--fijo ya usa para "fijo".
  const marca = marcaDePago(c);
  // CAT.2f: categoría "Otro" con ícono elegido por el usuario prevalece
  // sobre el fijo por categoría (mismo patrón que Deudas, CAT.2d).
  const simboloCategoria = (!marca && tipo === 'fijo')
    ? (c.icono || (c.categoria ? iconoDeCategoriaGasto(c.categoria, S.categoriasPersonalizadas) : null))
    : null;
  const icono   = marca ? tejaMarca(marca)
    : simboloCategoria ? tejaCategoria(simboloCategoria, 'fijos')
    : icon(ICONO_TIPO[tipo] ?? 'recurring');
  // AG.4: con categoría predefinida, el título (desc) ya ES la categoría
  // (normalizarCompromiso), así que repetirla aquí sería redundante. Solo se
  // muestra cuando difieren (p. ej. categoría "Otro" con nombre propio).
  const catLabel = (tipo === 'fijo' && c.categoria && c.categoria !== c.descripcion)
    ? ` · ${_esc(c.categoria)}`
    : '';
  const notaLabel = (tipo === 'fijo' && c.nota) ? ` · ${_esc(c.nota)}` : '';
  // CAL.4c (ADR 037 D7): el ojo del hero también enmascara los montos del
  // detalle, con la máscara corta por item (mismo criterio que el hero de
  // Inicio, IN.8c).
  const oculto = montosOcultos('agenda');
  // Una deuda sin cuota fija (ej. fiado, D.13) no muestra "$0": se abona libre.
  const montoRaw = tipo === 'fijo' ? c.monto : c.cuotaMensual;
  const monto = Number.isFinite(Number(montoRaw)) && Number(montoRaw) > 0
    ? (oculto ? SALDO_MASCARA_CUENTA : f(Number(montoRaw)))
    : '';
  const idEsc = _esc(c.id ?? '');

  // Badge de estado de pago: distingue cuota cubierta, abono parcial y sin pago.
  // Para deudas se compara el total abonado contra cuotaMensual; para fijos
  // basta con que exista cualquier gasto vinculado ese mes.
  // CAL.4c (ADR 037 D5): pagado como pill verde con ícono; el estado parcial
  // se preserva como pill neutra (mandato explícito del doc de diseño).
  // MV2.27c (ADR 111 D5): la pill sale del cuerpo y ocupa su renglón, a lo
  // ancho del día: dentro del cuerpo el abono parcial tomaba tres renglones.
  const prefijo    = `${viewYear}-${String(viewMonth + 1).padStart(2, '0')}`;
  const gastos     = Array.isArray(S.gastos) ? S.gastos : [];
  // GAS.12b: un fijo dice lo de su vencimiento de este día.
  const estadoPago = (c.tipo ?? 'fijo') === 'fijo' && Number.isInteger(dia)
    ? (_pagadoEnElDia(gastos, c, prefijo, dia) ? 'completo' : 'ninguno')
    : estadoPagoMes(gastos, c, prefijo);

  let badgeHtml = '';
  if (estadoPago === 'completo') {
    badgeHtml = `<p class="cal-detail__badge-abono" role="status"><svg class="icon" aria-hidden="true"><use href="#i-check-circle"/></svg>Ya pagaste este mes</p>`;
  } else if (estadoPago === 'parcial') {
    const abonadoTxt = oculto ? SALDO_MASCARA_CUENTA : f(calcularAbonosDelMes(gastos, c.id, prefijo));
    const cuotaTxt   = oculto ? SALDO_MASCARA_CUENTA : f(Number(c.cuotaMensual) || 0);
    badgeHtml = `<p class="cal-detail__badge-abono cal-detail__badge-abono--parcial" role="status">Abonado ${abonadoTxt} de ${cuotaTxt} este mes</p>`;
  }

  // Ficha 08 (K3): la fila tenía cuatro acciones -editar, eliminar, y marcar
  // pagado o abonar- y con eso mantenía dos verdades en pie a la vez: que "Por
  // pagar" es donde se pagan las cosas y que también se pagan acá. Cuatro
  // atajos no son un atajo: son la interfaz de administración que la ficha 05
  // dio por mudada. Queda una salida, prefiltrada a este compromiso, que es el
  // patrón que la ficha 06 estrenó con la tarjeta de crédito.
  //
  // La fila de ingreso NO pierde su acción (`_renderDetalleItemIngreso`): un
  // reparto no tiene otra casa dentro del mes, y esa asimetría es la decisión.
  const accionesHtml = `
      <div class="cal-detail__actions">
        <button type="button" class="btn btn-sm btn-ghost"
                data-action="agenda-ver-en-por-pagar" data-id="${idEsc}"
                aria-label="Ver ${desc} en Por pagar">Ver en Por pagar</button>
      </div>`;

  return `
    <li class="cal-detail__item cal-detail__item--${tipo}">
      <span class="cal-detail__icon cal-detail__icon--${tipo}" aria-hidden="true">${icono}</span>
      <div class="cal-detail__body">
        <p class="cal-detail__name">${desc}</p>
        <p class="cal-detail__sub">${label}${frec ? ` · ${frec}` : ''}${catLabel}${notaLabel}</p>
      </div>
      ${monto ? `<p class="cal-detail__amount">${monto}</p>` : ''}
      ${badgeHtml}
      ${accionesHtml}
    </li>`;
}


