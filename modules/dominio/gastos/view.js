/**
 * gastos/view.js - generación de HTML para el dominio de gastos.
 * Puede leer S. No puede mutarlo. Sin lógica de negocio.
 */

import { S } from '../../core/state.js';
import { f, hoy, formateadorFecha, esc as _esc } from '../../infra/utils.js';
import { ve } from '../../infra/nivel.js';
import { icon, tejaCategoria } from '../../infra/icons.js';
import { SALDO_MASCARA, SALDO_MASCARA_CUENTA } from '../../infra/render.js';
import { CATEGORIAS_GASTO_USUARIO, ICONOS_CATEGORIA_GASTO_PROPIA, SUBCATEGORIAS_GASTO, iconoDeCategoriaGasto, tonoDeCategoria, CUOTAS_COMPRA } from '../../core/constants.js';
import { categoriasConHijos, hijosDeCategoria, hijoPorId } from '../../infra/taxonomia.js';
import { renderSelectorCuenta } from '../../infra/cuenta-helper.js';
import { presupuestosActivos } from '../presupuesto/logic.js';
import { renderIconoPicker } from '../../infra/icon-picker.js';
import { htmlTinoSol } from '../../infra/ilustraciones.js';
import { topeHormiga, aprendidosDe, preguntaHormiga, gastosHormiga, caracterDeGasto } from '../../infra/hormiga.js';
import { mesBloque, navegarMesBloque, irAMesActualBloque } from '../../infra/mes-bloque.js';
import { CATEGORIAS_INTERNAS_GASTO, esDelDiaADia, gastosMes, filtrarGastos, ordenarRecientesPrimero, agruparPorDia, totalGastos, variacionMensualGasto, detectarHormigas, iconoPorOrigen, gastosFrecuentes, tarjetasDeCredito, detectarGastosRecurrentes } from './logic.js';
import { montosOcultos } from '../../infra/privacidad.js';
import { htmlAbajo, htmlArriba } from './dia.js';

// ── CONSTANTES ───────────────────────────────────────────────────

const MONTHS = [
  'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
  'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre',
];

/** Valor especial del `<select>` de categoría que revela los campos de "Otra categoría" (TX.9b). */
export const CATEGORIA_NUEVA_VALUE = '__nueva__';

/**
 * Categorías internas que el código asigna a pagos de deuda ('Deudas') y de
 * fijos del Calendario ('Gastos fijos'), no gasto cotidiano (TX.8b, ADR 028).
 * Gastos deja de listarlas para enfocarse en lo que el usuario sí decide
 * gastar día a día; siguen viviendo en `S.gastos` sin cambios, así que
 * Análisis y Límites (que leen todo el historial) no se ven afectados.
 */
const _CATEGORIAS_INTERNAS = CATEGORIAS_INTERNAS_GASTO;

/** El teléfono y la tableta: donde el bloque Gastos tiene su encabezado. */
const MQ_TELEFONO = '(max-width: 1023.98px)';

/**
 * Lo que es del día a día. Fuera las categorías internas y, desde GAS.9b
 * (ADR 183 D2), todo pago de un fijo o de una deuda aunque su categoría se
 * haya cambiado a mano: lo dice `compromisoId` sin `consumoTC`. Una compra
 * con la tarjeta (`consumoTC`) sí es día a día.
 *
 * @param {import('../../core/state.js').Gasto[]} gastos
 */
function _sinInternas(gastos) {
  return gastos.filter(esDelDiaADia);
}

// ── ESTADO LOCAL DE VISTA ────────────────────────────────────────

/**
 * Mes visualizado. Desde la ficha 07 (ADR 069 D8, hallazgo G4) el estado ya no
 * vive acá: sube a `infra/mes-bloque.js` y lo comparten las tres lentes del
 * bloque Gastos, para que navegar el mes en una no deje a las otras en otro.
 * Estos dos getters conservan los nombres que el resto del archivo usaba.
 */
function _mesVisible() { return mesBloque(); }

/** Categoría activa en el filtro de chips. `null` = "Todos". */
let _filtroCategoria = null;

/** El teléfono, donde Día a día es otra pantalla (`dia.js`, ADR 276). */
function _enTelefono() {
  return window.matchMedia?.(MQ_TELEFONO).matches === true;
}

/**
 * Mueve el mes visualizado en `delta` pasos (positivo = adelante, negativo = atrás).
 * Resetea el filtro de categoría al cambiar de mes (las categorías del nuevo mes
 * pueden ser distintas). El caller debe llamar renderFiltrosGastos + renderListaGastos.
 *
 * El mes lo mueve `infra/mes-bloque.js`; lo propio de esta lente es el reset
 * del filtro.
 *
 * @param {number} delta
 */
export function navegarMesGastos(delta) {
  navegarMesBloque(delta);
  _filtroCategoria = null; // reset al cambiar mes
}

/** Actualiza el filtro activo. Llamado desde index.js al hacer clic en un chip. */
export function setFiltroCategoria(cat) {
  _filtroCategoria = cat || null;
}

/**
 * Vuelve al mes corriente (DIS.4/G7): CTA del estado vacío de un mes que no
 * es el actual, donde "Registrar gasto" guardaría en un mes distinto al que
 * se está mirando. Resetea el filtro, igual que `navegarMesGastos`.
 */
export function irAMesActual() {
  irAMesActualBloque();
  _filtroCategoria = null;
}

/**
 * Último mes que la navegación puede alcanzar (DIS.4/G7, hallazgo H8): el mes
 * corriente o, si hay gastos fechados más adelante, el del gasto más reciente.
 * Más allá no hay nada que ver y el vacío ofrecía registrar en la fecha de
 * HOY, así que el gasto caía en el mes corriente y desaparecía de la pantalla
 * que lo pidió. Se mide sobre los mismos gastos que la sección muestra (sin
 * las categorías internas de TX.8b).
 *
 * Exportada desde la ficha 07 (ADR 069 D8): el selector de mes sube al
 * encabezado del bloque y necesita el mismo tope que usaba el hero, para que
 * los dos controles no discrepen sobre hasta dónde se puede navegar.
 *
 * @returns {{ anio: number, mes: number }} mes 0-indexed, como Date.getMonth().
 */
export function mesTopeGastos() {
  return _mesTope();
}

function _mesTope() {
  const hoyDate = new Date();
  let anio = hoyDate.getFullYear();
  let mes  = hoyDate.getMonth();

  for (const g of _sinInternas(S.gastos ?? [])) {
    if (typeof g.fecha !== 'string' || g.fecha.length < 7) continue;
    const y = Number(g.fecha.slice(0, 4));
    const m = Number(g.fecha.slice(5, 7)) - 1;
    if (!Number.isFinite(y) || !Number.isFinite(m)) continue;
    if (y > anio || (y === anio && m > mes)) { anio = y; mes = m; }
  }

  return { anio, mes };
}

// ── HERO DEL MES + BARRA DE FILTROS ──────────────────────────────

/**
 * Renderiza el hero del mes + chips de categoría en `#panel-filtros-gastos`
 * (GAS.1a, ADR 039 D1/D2/D9). El hero integra la navegación de mes
 * (‹ Mes Año ›), el label contextual ("Gastaste este mes", o "Gastaste en
 * {categoría}" con un filtro activo), el total protagonista de lo visible
 * (regla existente: el total describe lo visible) y el chip comparativo
 * contra el mes anterior. Los chips filtran por categoría dentro del mes
 * seleccionado. Auto-resetea `_filtroCategoria` si la categoría activa ya
 * no existe en el mes.
 */
export function renderFiltrosGastos() {
  const el = document.getElementById('panel-filtros-gastos');
  if (!el) return;
  if (_enTelefono()) { _filtroCategoria = null; _pintarDia(el, htmlArriba()); return; }
  _pintado.delete(el);

  const { anio: _viewYear, mes: _viewMonth } = _mesVisible();

  const delMes = _sinInternas(gastosMes(S.gastos, _viewYear, _viewMonth + 1)); // gastosMes usa mes 1-indexed

  // Chips primero (solo si hay gastos en el mes): normalizan el filtro
  // activo antes de que el hero calcule el total de lo visible.
  let chipsHtml = '';
  if (delMes.length > 0) {
    const cats = [...new Set(delMes.map(g => g.categoria ?? 'Otros'))].sort();

    // Si la categoría activa desapareció, resetear a "Todos".
    if (_filtroCategoria !== null && !cats.includes(_filtroCategoria)) {
      _filtroCategoria = null;
    }

    // D5 (ADR 039): el chip activo viste la identidad de la sección
    // (modificador chip--gastos, patrón tinte+ink de D.16b); los chips de
    // otras secciones no cambian. En escritorio la barra envuelve y es el
    // índice alfabético (ADR 072 D1).
    const todosActivo = _filtroCategoria === null;
    // GAS.8b (ADR 182 D2): el chip solo filtra; su total salió.
    const chips = cats.map(cat => {
      const activo = _filtroCategoria === cat;
      return `
        <button type="button"
                class="chip chip--gastos${activo ? ' chip--active' : ''}"
                data-action="gastos-filtrar-cat"
                data-cat="${_esc(cat)}"
                aria-pressed="${activo}"
                aria-label="Filtrar por ${_esc(cat)}">
          ${_esc(cat)}
        </button>`;
    }).join('');

    chipsHtml = `
      <div class="filtros-bar" role="group" aria-label="Filtrar gastos por categoría">
        <button type="button"
                class="chip chip--gastos${todosActivo ? ' chip--active' : ''}"
                data-action="gastos-filtrar-cat"
                data-cat=""
                aria-pressed="${todosActivo}"
                aria-label="Ver todos los gastos">
          Todos
        </button>
        ${chips}
      </div>`;
  } else {
    _filtroCategoria = null;
  }

  // DIS.4/G8 (hallazgo H9): con cero gastos registrados la pantalla apilaba
  // banner de propósito + hero de "$0" + card de vacío para decir lo mismo
  // tres veces. Un hero en $0 sin nada detrás no informa; con historial se
  // queda aunque el mes visible esté vacío (ahí $0 sí es un dato).
  const sinHistorial = (S.gastos ?? []).length === 0;

  const tarjeta = sinHistorial ? '' : _renderHeroGastos(delMes);
  // GAS.10a (ADR 185 D1): lo vencido ya no tiene franja en Día a día: lo
  // avisan Atención hoy, en Inicio, y el punto rojo de su pestaña.
  el.innerHTML = tarjeta + chipsHtml;
}

/**
 * Hero del mes (GAS.1a, ADR 039 D1/D2/D9): navegación de mes integrada +
 * total protagonista de lo visible + comparativo contra el mes anterior.
 * Sexto consumidor del estreno parcial del ADR 033 (degradado de identidad
 * + sombra en reposo), espejo de _renderHeroMes() de Calendario (CAL.4a).
 *
 * - Total enmascarado con `SALDO_MASCARA` cuando `S.config.ocultarSaldo`
 *   es true (mismo flag que el ojo de Inicio, Mis cuentas, Deudas,
 *   Calendario y Análisis: un solo control, IN.2).
 * - El label nombra el MES VISIBLE, no "este mes" (DIS.4/G1, hallazgo H1):
 *   la nav de mes vive en el mismo hero, así que un label fijo atribuía el
 *   total al mes equivocado en cuanto se tocaba "‹". Con filtro de categoría
 *   activo pasa a "{categoría} en {mes}" y el comparativo se oculta (comparar
 *   una categoría contra el mes completo confundiría).
 * - "›" se deshabilita en el último mes navegable (DIS.4/G7, hallazgo H8).
 *
 * @param {import('../../core/state.js').Gasto[]} delMes gastos del mes visible, sin internas.
 * @returns {string}
 */
function _renderHeroGastos(delMes) {
  const { anio: _viewYear, mes: _viewMonth } = _mesVisible();
  const visibles   = filtrarGastos(delMes, _filtroCategoria);
  const total      = totalGastos(visibles);
  const oculto     = montosOcultos('gast');
  const totalTxt   = oculto ? SALDO_MASCARA : f(total);
  const mesVisible = MONTHS[_viewMonth].toLowerCase();
  const label      = _filtroCategoria
    ? `${_esc(_filtroCategoria)} en ${mesVisible}`
    : `Gastaste en ${mesVisible}`;

  const tope   = _mesTope();
  const enTope = _viewYear === tope.anio && _viewMonth === tope.mes;

  const ojo = `
        <button class="hero-gastos__ojo" type="button" id="gastos-saldo-ojo"
                data-action="gastos-saldo-visibilidad"
                aria-pressed="${oculto}"
                aria-label="${oculto ? 'Mostrar tus saldos' : 'Ocultar tus saldos'}">
          <svg class="icon" aria-hidden="true"><use href="#i-eye${oculto ? '-off' : ''}"/></svg>
        </button>`;
  return `
    <div class="hero-gastos">
      <div class="hero-gastos__top">
        <div class="hero-gastos__mes" role="group" aria-label="Seleccionar mes">
          <button type="button" class="hero-gastos__mes-btn"
                  data-action="gastos-prev-mes"
                  aria-label="Mes anterior">${icon('chevron-right', 'icon hero-gastos__chev-prev')}</button>
          <span class="hero-gastos__mes-label">${MONTHS[_viewMonth]} ${_viewYear}</span>
          <button type="button" class="hero-gastos__mes-btn"
                  data-action="gastos-next-mes"
                  ${enTope ? 'disabled aria-disabled="true"' : ''}
                  aria-label="Mes siguiente">${icon('chevron-right', 'icon')}</button>
        </div>
        <a href="#analisis" class="hero-gastos__link"
           aria-label="Ver el desglose por categoría en Análisis">En qué gastaste</a>${ojo}
      </div>
      <p class="hero-gastos__label">${label}</p>
      <p class="hero-gastos__valor">${_conSigno(totalTxt)}</p>
      ${_filtroCategoria ? _lecturaFiltro(visibles.length, _filtroCategoria, oculto) : ''}
      ${_renderComparativo(delMes)}
    </div>`;
}

/**
 * El signo de pesos en su propia caja (GAS.4b, ADR 157 D4): en el teléfono
 * va más chico y arriba, como en el tablero. La máscara también empieza por
 * "$", así que el ojo no mueve la cifra.
 * @param {string} txt
 */
function _conSigno(txt) {
  return txt.startsWith('$') ? `<span class="hero-gastos__signo">$</span>${txt.slice(1)}` : txt;
}

/**
 * ADR 122 D5: con una categoría filtrada, bajo el total, cuántos gastos son y,
 * si la categoría tiene límite, cuál es: "8 gastos · tu límite es $250.000".
 * Es la lectura que el canvas pone en lugar del comparativo, que con filtro se
 * oculta.
 *
 * @param {number} n Gastos de la categoría en el mes.
 * @param {string} categoria
 * @param {boolean} oculto
 */
function _lecturaFiltro(n, categoria, oculto) {
  const tope = presupuestosActivos(S.presupuestos).find(p => p.categoria === categoria);
  const cuantos = n === 1 ? '1 gasto' : `${n} gastos`;
  const limite = tope ? ` · tu límite es ${oculto ? SALDO_MASCARA : f(Number(tope.montoMensual) || 0)}` : '';
  return `<p class="hero-gastos__lectura">${cuantos}${limite}</p>`;
}

/**
 * Chip comparativo del hero (GAS.1a, ADR 039 D2), con el criterio único
 * IV.3/ADR 038 D4: verde solo cuando el gasto baja, neutro al subir o sin
 * cambio, nunca alarmante. Ícono + texto siempre que hay dirección
 * (SC 1.4.1). No se muestra con filtro activo, con el mes visible vacío,
 * ni sin base de comparación (mes anterior en cero).
 *
 * @param {import('../../core/state.js').Gasto[]} delMes gastos del mes visible, sin internas.
 * @returns {string}
 */
function _renderComparativo(delMes) {
  if (_filtroCategoria || delMes.length === 0) return '';

  const { anio: _viewYear, mes: _viewMonth } = _mesVisible();
  const prevMonth = _viewMonth === 0 ? 11 : _viewMonth - 1;
  const prevYear  = _viewMonth === 0 ? _viewYear - 1 : _viewYear;
  const totalPrev = totalGastos(_sinInternas(gastosMes(S.gastos, prevYear, prevMonth + 1)));

  const totalMes = totalGastos(delMes);
  const v = variacionMensualGasto(totalMes, totalPrev);
  if (v === null) return '';
  // ADR 230 D13: Principiante lee la diferencia en pesos; con el ojo puesto, nada.
  const enPesos = !ve('porcentajes');
  if (enPesos && montosOcultos('gast')) return '';
  const cuanto = enPesos ? f(Math.abs(totalMes - totalPrev)) : `${v.pct}%`;

  const mesPrev = MONTHS[prevMonth].toLowerCase();
  const baja    = v.direccion === 'menos';
  const icono   = v.direccion === 'igual'
    ? ''
    : icon(baja ? 'trending-down' : 'trending-up', 'icon');
  const texto   = v.direccion === 'igual'
    ? `Igual que ${mesPrev}`
    : `${cuanto} ${baja ? 'menos' : 'más'} que ${mesPrev}`;

  return `
    <p class="hero-gastos__comp">
      <span class="chip${baja ? ' chip-success' : ''}">${icono}${texto}</span>
    </p>`;
}

// ── LISTA DE GASTOS ──────────────────────────────────────────────

/**
 * Renderiza la lista de gastos en `#lista-gastos`, aplicando el mes
 * seleccionado (`_viewYear`/`_viewMonth`) y el filtro de categoría activo.
 * Desde GAS.1b (ADR 039 D3) la lista va agrupada por día: encabezado
 * "Hoy / Ayer / Vie 11 jul" + total del día, ítems en su orden de siempre
 * (`ordenarRecientesPrimero`). No-op si el contenedor no existe.
 */
export function renderListaGastos() {
  const el = document.getElementById('lista-gastos');
  if (!el) return;
  if (_enTelefono()) { _pintarDia(el, htmlAbajo(_sugerencia())); return; }
  _pintado.delete(el);

  const { anio: _viewYear, mes: _viewMonth } = _mesVisible();

  const delMes = _sinInternas(gastosMes(S.gastos, _viewYear, _viewMonth + 1)); // 1-indexed

  if (delMes.length === 0) {
    el.innerHTML = _renderEmptyState();
    return;
  }

  // No hay rama de "filtro sin resultados" (DIS.4/G10, hallazgo H12):
  // `renderFiltrosGastos()` normaliza el filtro (lo resetea a "Todos" si su
  // categoría ya no está en el mes) y corre ANTES que esta función en todos
  // los call-sites, así que un filtro activo siempre tiene al menos un gasto.
  const filtrados = filtrarGastos(delMes, _filtroCategoria);

  // Más recientes primero: el último gasto registrado queda al tope, visible
  // sin desplazarse. El total de lo visible vive en el hero (GAS.1a, ADR 039
  // D1); el ojo de privacidad enmascara también los montos de la lista (D9:
  // dejarlos visibles reconstruiría el total oculto sumándolos). El insight
  // de hormigas solo aparece en la vista "Todos" (GAS.1c, D4).
  const oculto    = montosOcultos('gast');
  const insight   = _filtroCategoria ? '' : _renderInsightHormigas(delMes, oculto);
  const dias = agruparPorDia(ordenarRecientesPrimero(filtrados));
  el.innerHTML = insight + dias.map(grupo => _renderGrupoDia(grupo, oculto)).join('') + _renderSalidaHistorial();
}

const _pintado = new WeakMap();

/** Pinta un pedazo de Día a día solo si cambió; las piezas crecen una vez por mes visto. */
function _pintarDia(el, html) {
  if (_pintado.get(el) === html) return;
  const { anio, mes } = _mesVisible();
  el.classList.toggle('dia-quieto', el.dataset.mes === `${anio}-${mes}`);
  el.dataset.mes = `${anio}-${mes}`;
  el.innerHTML = html;
  _pintado.set(el, html);
}

/** Lo que Finko propone en Día a día del teléfono, una sola cosa por vez. */
function _sugerencia() {
  const oculto = montosOcultos('gast');
  const { anio, mes } = _mesVisible();
  return _renderRecurrente(oculto) || _renderInsightHormigas(_sinInternas(gastosMes(S.gastos, anio, mes + 1)), oculto);
}

/**
 * Salida al historial completo (ficha 15, M3). Esta lista solo ve el mes que
 * marca el reloj del bloque y solo ve gastos; la pregunta "y el mes pasado" o
 * "buscar por texto" no tiene respuesta acá. Es el mismo patrón de acceso
 * contextual prefiltrado que la ficha 07 definió y que ya usan Límites,
 * Mis cuentas y Calendario: el botón manda a Movimientos con su chip puesto.
 *
 * Va al pie y no al encabezado a propósito: es la salida de quien ya recorrió
 * el mes y no encontró lo que buscaba, no una opción que compita con la lista.
 *
 * @returns {string}
 */
function _renderSalidaHistorial() {
  return `
    <p class="lista-gastos__salida">
      <button class="btn btn-ghost btn-sm lista-gastos__historial"
              data-action="gastos-ver-historial"
              aria-label="Ver historial completo de movimientos">Ver historial completo<svg class="icon" aria-hidden="true"><use href="#i-chevron-right"/></svg></button>
    </p>`;
}

/**
 * Tarjeta insight de gastos hormiga (GAS.1c, ADR 039 D4): pone por fin en
 * pantalla `detectarHormigas()` (existía en logic.js sin ninguna vista).
 * Toma la categoría con mayor total hormiga del mes visible. Solo se pide
 * en la vista "Todos" (el caller la omite con filtro activo). Tono
 * informativo, no alarmante (ADR 019); la comparación tangible del mockup
 * ("más que tu recibo de luz") quedó fuera (pendiente 1 del ADR 039:
 * pertenece al motor de interpretación de ANL.1).
 *
 * @param {import('../../core/state.js').Gasto[]} delMes gastos del mes visible, sin internas.
 * @param {boolean} oculto flag de privacidad ya leído por el caller (D9).
 * @returns {string}
 */
function _renderInsightHormigas(delMes, oculto) {
  // GAS.11b (ADR 186 D5): lo pequeño que se repite, mirado sobre todo el
  // historial (una repetición que cruza el cambio de mes cuenta).
  const opciones = {
    tope: topeHormiga(S.config),
    personalizadas: S.categoriasPersonalizadas ?? [],
    aprendidos: aprendidosDe(S.config),
  };
  // SUS.2c (ADR 147 D1): si algo "depende" se está repitiendo y el usuario
  // todavía no dijo qué es, se pregunta antes de mostrar cifras.
  const { anio, mes } = _mesVisible();
  const pregunta = preguntaHormiga(S.gastos ?? [], `${anio}-${String(mes + 1).padStart(2, '0')}`, opciones);
  if (pregunta) return htmlPreguntaHormiga(pregunta, oculto);
  // ADR 230 D16: Gastos fantasma es un consejo; Avanzado ya sabe qué es y no
  // lo ve. La pregunta de arriba sí: es un dato que falta, no un consejo.
  if (!ve('consejos')) return '';

  const hormigas = detectarHormigas(delMes, opciones.tope, undefined, {
    historial: S.gastos ?? [],
    personalizadas: opciones.personalizadas,
    aprendidos: opciones.aprendidos,
  });
  if (hormigas.length === 0) return '';
  if (_enTelefono()) return _renderFantasma(hormigas, oculto);

  const top      = hormigas[0];
  const totalTxt = oculto ? SALDO_MASCARA_CUENTA : f(top.total);

  return `
    <div class="gastos-insight" role="note">
      <span class="gastos-insight__icon" aria-hidden="true">
        <svg class="icon" aria-hidden="true"><use href="#i-lightbulb"/></svg>
      </span>
      <div class="gastos-insight__body">
        <p class="gastos-insight__title">Gastos hormiga: ${_esc(top.categoria)}</p>
        <p class="gastos-insight__desc">${top.cantidad} compras pequeñas suman <strong>${totalTxt}</strong> este mes. Pequeñas, pero se acumulan.</p>
      </div>
    </div>`;
}

/**
 * REC.1: "¿Es un gasto fijo?", la sugerencia girasol con Tino para un gasto
 * que se repite con el mismo valor cada quincena o cada mes
 * (`detectarGastosRecurrentes`). Solo en el mes en curso; una a la vez.
 * REC.2: lo nombra por su concepto ("Netflix") si lo tiene; si el valor
 * varía, dice el promedio.
 * "Agregar a mis fijos" abre el gasto fijo ya lleno y "No es fijo" no lo
 * vuelve a sugerir (los dos guardan la clave en
 * `S.config.recurrentesDescartados`).
 *
 * @param {boolean} oculto
 * @returns {string}
 */
function _renderRecurrente(oculto) {
  const { anio, mes } = _mesVisible();
  const hoyDate = new Date();
  if (anio !== hoyDate.getFullYear() || mes !== hoyDate.getMonth()) return '';
  // REC.2: lo que ya es un gasto fijo no se sugiere (lectura de S, ADR 060).
  const [r] = detectarGastosRecurrentes(S.gastos ?? [], hoy(), { descartados: S.config?.recurrentesDescartados ?? [], fijos: S.compromisos ?? [] });
  if (!r) return '';
  const nombre = r.concepto ?? hijoPorId(SUBCATEGORIAS_GASTO, r.subcategoriaId)?.nombre ?? r.categoria;
  const cada = r.frecuencia === 'Quincenal' ? 'cada quincena' : 'cada mes';
  const valor = oculto ? SALDO_MASCARA_CUENTA : f(r.monto);
  const clave = _esc(r.clave);
  return `
    <div class="sugerencia gastos-recurrente" role="note" aria-labelledby="gastos-recurrente-t">
      ${htmlTinoSol('pensando', { tamano: 58, clase: 'sugerencia__tino' })}
      <div class="sugerencia__textos">
        <p class="sugerencia__titulo" id="gastos-recurrente-t">¿Es un gasto fijo?</p>
        <p class="sugerencia__texto">Pagas ${r.varia ? 'unos ' : ''}${valor} en ${_esc(nombre)} ${cada}: ya van ${r.veces} veces. Si lo agregas a tus fijos, Finko te lo recuerda.</p>
        <button type="button" class="sugerencia__enlace" data-action="gastos-recurrente-agregar" data-clave="${clave}">Agregar a mis fijos</button>
      </div>
      <button type="button" class="sugerencia__cerrar" data-action="gastos-recurrente-descartar" data-clave="${clave}"
              aria-label="No es un gasto fijo">${icon('x')}</button>
    </div>`;
}

/** Las categorías que caben en "cafés y antojos" (la frase del tablero). */
const _ANTOJOS = new Set(['Café', 'Antojos', 'Gastos hormiga']);

/**
 * Gastos fantasma (GAS.8c, ADR 182 D3): la sugerencia girasol con Tino que,
 * en el teléfono, reemplaza el aviso de gastos hormiga. Suma todas las
 * compras pequeñas que se repiten en el mes ("9 cafés y antojos pequeños ya suman
 * $86.500 este mes"); "Ver cuáles" abre la hoja de Análisis y la equis la
 * descarta en ese mes (`S.config.fantasmaDescartado`).
 *
 * @param {{ categoria: string, cantidad: number, total: number }[]} hormigas
 * @param {boolean} oculto
 * @returns {string}
 */
function _renderFantasma(hormigas, oculto) {
  const { anio, mes } = _mesVisible();
  const clave = `${anio}-${String(mes + 1).padStart(2, '0')}`;
  if (S.config?.fantasmaDescartado === clave) return '';
  const n = hormigas.reduce((acc, h) => acc + (Number(h.cantidad) || 0), 0);
  const total = hormigas.reduce((acc, h) => acc + (Number(h.total) || 0), 0);
  const antojos = hormigas.every(h => _ANTOJOS.has(h.categoria));
  const que = antojos
    ? (n === 1 ? 'antojo pequeño' : 'cafés y antojos pequeños')
    : (n === 1 ? 'gasto pequeño' : 'gastos pequeños');
  const hoyDate = new Date();
  const cuando = anio === hoyDate.getFullYear() && mes === hoyDate.getMonth() ? 'este mes' : `en ${MONTHS[mes].toLowerCase()}`;
  const suma = oculto ? SALDO_MASCARA_CUENTA : f(total);
  return `
    <div class="sugerencia gastos-fantasma" role="note" aria-labelledby="gastos-fantasma-t">
      ${htmlTinoSol('fantasma', { tamano: 58, clase: 'sugerencia__tino' })}
      <div class="sugerencia__textos">
        <p class="sugerencia__titulo" id="gastos-fantasma-t">Gastos fantasma</p>
        <p class="sugerencia__texto">${n} ${que} ${n === 1 ? 'ya suma' : 'ya suman'} ${suma} ${cuando}.</p>
        <button type="button" class="sugerencia__enlace" data-action="analisis-hoja" data-hoja="hormiga" aria-haspopup="dialog">Ver cuáles</button>
      </div>
      <button type="button" class="sugerencia__cerrar" data-action="gastos-fantasma-descartar" data-mes="${clave}"
              aria-label="Descartar Gastos fantasma">${icon('x')}</button>
    </div>`;
}

/**
 * "¿Fue una necesidad o un deseo?" (SUS.2c, ADR 147 D1): la tarjeta del
 * aviso de la lista pregunta por el concepto que se repite sin respuesta.
 * La respuesta la guarda la acción `gastos-gusto-o-necesidad` (index.js) en
 * esos gastos; desde GAS.5c (ADR 162 D2) no se aprende para los que vienen,
 * que se preguntan al registrarlos. Nunca dice "hormiga".
 *
 * @param {{ concepto: string, etiqueta: string, veces: number, total: number }} pregunta
 * @param {boolean} oculto - el ojo de privacidad tapa el total.
 * @returns {string}
 */
export function htmlPreguntaHormiga(pregunta, oculto) {
  const totalTxt = oculto ? SALDO_MASCARA_CUENTA : f(pregunta.total);
  const boton = (respuesta, texto) => `
          <button type="button" class="btn btn-secondary btn-sm" data-action="gastos-gusto-o-necesidad"
                  data-concepto="${_esc(pregunta.concepto)}" data-etiqueta="${_esc(pregunta.etiqueta)}" data-respuesta="${respuesta}">${texto}</button>`;
  return `
    <div class="gastos-insight gastos-insight--pregunta" role="group" aria-labelledby="gastos-pregunta-t">
      <span class="gastos-insight__icon" aria-hidden="true">
        <svg class="icon" aria-hidden="true"><use href="#i-lightbulb"/></svg>
      </span>
      <div class="gastos-insight__body">
        <p class="gastos-insight__title" id="gastos-pregunta-t">${_esc(pregunta.etiqueta)}: ¿fue una necesidad o un deseo?</p>
        <p class="gastos-insight__desc">Va ${pregunta.veces} ${pregunta.veces === 1 ? 'vez' : 'veces'} este mes y suma <strong>${totalTxt}</strong>. Tu respuesta queda en esos gastos.</p>
        <div class="gastos-insight__acciones">${boton('necesidad', 'Necesidad')}${boton('gusto', 'Deseo')}
        </div>
      </div>
    </div>`;
}

/**
 * Grupo de un día de la lista (GAS.1b, ADR 039 D3): encabezado con el label
 * humano del día + total del día, y los ítems `.list-item` de siempre.
 *
 * @param {{ fecha: string, items: import('../../core/state.js').Gasto[], total: number }} grupo
 * @param {boolean} oculto flag de privacidad ya leído por el caller.
 * @returns {string}
 */
function _renderGrupoDia(grupo, oculto) {
  const label    = labelDiaGastos(grupo.fecha);
  const totalTxt = oculto ? SALDO_MASCARA_CUENTA : f(grupo.total);
  // GAS.7c (ADR 179 D3): con un chip, la fila no repite la categoría.
  const conCategoria = !_filtroCategoria;
  return `
    <section class="gastos-dia" aria-label="${_esc(label)}, total ${_esc(totalTxt)}">
      <div class="gastos-dia__header" aria-hidden="true">
        <span class="gastos-dia__label">${_esc(label)}</span>
        <span class="gastos-dia__total">${totalTxt}</span>
      </div>
      ${grupo.items.map(g => _renderGastoItem(g, oculto, conCategoria)).join('')}
    </section>`;
}

/**
 * Fecha local de ayer en formato ISO 'YYYY-MM-DD' (mismos getters locales
 * que hoy()). Exportada desde FORM.1a: el wiring del form (index.js) la usa
 * para el atajo "Ayer" de los chips de fecha (ADR 042 D1).
 */
export function ayerIso() {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

/**
 * Label humano del encabezado de día (GAS.1b, ADR 039 D3): "Hoy", "Ayer"
 * o el día de la semana completo con su número, "Martes 10" (ADR 132 D3): la
 * lista es siempre la del mes del selector, así que el mes sobra. Formateador
 * cacheado (PERF.7a); UTC mediodía para evitar off-by-one en GMT-N (mismo
 * criterio que fechaLegible).
 *
 * @param {string} iso 'YYYY-MM-DD'
 * @returns {string}
 */
export function labelDiaGastos(iso) {
  const hoyIso = hoy();
  if (iso === hoyIso) return 'Hoy';
  if (iso === ayerIso()) return 'Ayer';

  const d   = new Date(`${iso}T12:00:00Z`);
  const txt = formateadorFecha('es-CO', { weekday: 'long', day: 'numeric', timeZone: 'UTC' })
    .format(d).replace(/[.,]/g, '').replace(/\s+/g, ' ').trim();
  return txt.charAt(0).toUpperCase() + txt.slice(1);
}

/**
 * Título y subtítulo de la fila de un gasto (ADR 132 D4). Lo que la persona
 * escribió (la descripción de antes de TX.9a o la nota) es lo que distingue
 * dos gastos de la misma categoría el mismo día, así que va arriba; debajo,
 * "Categoría · Cuenta". Sin texto propio, el título es la categoría y debajo
 * queda solo la cuenta (ADR 072 D2: la fila nunca esconde de dónde salió).
 * Un gasto viejo con descripción y nota pone la nota al final del subtítulo.
 *
 * SUS.2a (ADR 147 D5): sin texto propio, la subcategoría es el título
 * ("Helado", y debajo "Antojos · Nequi"); con texto propio, la subcategoría
 * acompaña a la categoría en el subtítulo.
 *
 * SIT.1a (ADR 202 D1): el teléfono no une los datos con puntos; lee
 * `clasificacion` (lo más específico que el título no dice: la subcategoría
 * bajo lo que la persona escribió, la categoría bajo la subcategoría, nada
 * bajo la categoría) y `cuenta` (la cuenta entera, para su logo, su nombre
 * corto y su tipo) en renglones propios. La nota no va en la fila. El
 * `subtitulo` unido sigue siendo el de escritorio.
 *
 * @param {import('../../core/state.js').Gasto} gasto
 * @param {ReadonlyArray<{ id: string, nombre: string }>} [cuentas]
 * @returns {{ titulo: string, subtitulo: string, clasificacion: string, cuenta: object|null }}
 *   textos planos, sin escapar.
 */
export function textosFilaGasto(gasto, cuentas = [], { conCategoria = true } = {}) {
  const categoria = gasto?.categoria ?? 'Otros';
  const laCuenta = gasto?.cuentaId ? cuentas.find(c => c.id === gasto.cuentaId) ?? null : null;
  const propios = [gasto?.descripcion, gasto?.nota || gasto?.compra?.negocio].map(t => String(t ?? '').trim()).filter(Boolean);
  const sub = nombreSubcategoriaGasto(gasto);
  const titulo = propios[0] ?? sub ?? categoria;
  const subtitulo = [
    (propios.length || sub) && conCategoria ? categoria : null,
    propios.length ? sub : null,
    laCuenta?.nombre,
    ...propios.slice(1),
  ]
    .filter(Boolean)
    .join(' · ');
  // Lo que el título ya dice no se repite debajo ("Taxi" escrito sobre la
  // subcategoría Taxi lleva la categoría).
  const subDistinta = sub && sub.toLowerCase() !== titulo.toLowerCase() ? sub : null;
  const clasificacion = propios.length
    ? (subDistinta ?? (conCategoria ? categoria : ''))
    : (sub && conCategoria ? categoria : '');
  return { titulo, subtitulo, clasificacion, cuenta: laCuenta };
}

/**
 * Nombre de la subcategoría de un gasto, o null si no tiene una válida para
 * su categoría (ADR 147 D3).
 * @param {{ categoria?: string, subcategoriaId?: string|null }} gasto
 * @returns {string|null}
 */
export function nombreSubcategoriaGasto(gasto) {
  const sub = hijoPorId(SUBCATEGORIAS_GASTO, gasto?.subcategoriaId);
  return sub && sub.categorias.includes(gasto?.categoria) ? sub.nombre : null;
}

/**
 * Lo que va debajo de las categorías (SUS.2a, ADR 147 D3 a D5): un grupo
 * "¿En qué fue?" por cada categoría con subcategorías, con "Otra cosa" al
 * final, y la pregunta "¿Fue una necesidad o un deseo?" (GAS.5c, ADR 162
 * D2) cuando lo elegido depende del día (Taxi, Domicilio, Otros) y en las
 * categorías propias que todavía no lo dicen. Todo nace `hidden` **y** `disabled`: un `<fieldset
 * disabled>` saca sus radios de `FormData`, así que cambiar de categoría no
 * deja una subcategoría colgada de otra (mismo patrón que Metas, ADR 064).
 * `sincronizarDetalleCategoria` (index.js) deja a la vista el que toca.
 *
 * Lo comparten el formulario de escritorio (en línea) y el del teléfono
 * (su etapa "¿En qué fue?", GAS.5c), así los dos guardan los mismos campos.
 *
 * @returns {string}
 */
export function htmlDetalleCategoriaGasto() {
  // GAS.15e (ADR 193 D1): Necesidad y Deseo llevan su ícono (el teléfono lo
  // muestra; escritorio, no).
  const chip = (name, valor, etiqueta, simbolo = '') => `
          <label class="chip-cat">
            <input type="radio" name="${name}" class="chip-cat__radio" value="${_esc(valor)}" />
            ${simbolo ? `<svg class="icon chip-cat__icono" aria-hidden="true"><use href="#${simbolo}"/></svg>` : ''}<span class="chip-cat__label">${_esc(etiqueta)}</span>
          </label>`;
  const grupos = categoriasConHijos(SUBCATEGORIAS_GASTO).map((cat, i) => `
      <fieldset class="subcategoria-fieldset" data-sub-grupo="${_esc(cat)}" hidden disabled>
        <legend id="gasto-sub-l${i}">¿En qué fue? <span class="form-optional">Opcional</span></legend>
        <div class="chips-cat" role="radiogroup" aria-labelledby="gasto-sub-l${i}">${hijosDeCategoria(SUBCATEGORIAS_GASTO, cat).map(h => chip('subcategoriaId', h.id, h.nombre)).join('')}${chip('subcategoriaId', '', 'Otra cosa')}
        </div>
      </fieldset>`).join('');
  return `${grupos}
      <fieldset class="subcategoria-fieldset subcategoria-fieldset--caracter" data-caracter-grupo hidden disabled>
        <legend id="gasto-caracter-l">¿Fue una necesidad o un deseo?</legend>
        <div class="chips-cat chips-cat--2col" role="radiogroup" aria-labelledby="gasto-caracter-l">${chip('caracter', 'necesidad', 'Necesidad', 'i-check-circle')}${chip('caracter', 'gusto', 'Deseo', 'i-star')}
        </div>
        <p class="form-hint" data-caracter-ayuda>Depende del día: tu respuesta vale solo para este gasto.</p>
      </fieldset>`;
}

/**
 * La fila de un gasto (ADR 132 D4, ver `textosFilaGasto`). Desde GAS.1b la
 * fecha vive en el encabezado del grupo del día, no en el subtítulo.
 *
 * @param {import('../../core/state.js').Gasto} gasto
 * @param {boolean} oculto flag de privacidad ya leído por el caller (D9).
 */
/**
 * GAS.13f (ADR 188 D6): los gastos que dependen del momento, sin contestar y
 * que Finko ve repetirse (hormiga, ADR 186 D5). Se calcula una vez por lista.
 */
let _preguntan = { gastos: null, ids: new Set() };
function _preguntaCaracter(gasto) {
  if (_preguntan.gastos !== S.gastos) {
    const pers = S.categoriasPersonalizadas ?? [];
    const apr = aprendidosDe(S.config);
    const ids = new Set();
    for (const g of gastosHormiga(S.gastos ?? [])) {
      if (!g.caracter && caracterDeGasto(g, pers, apr) === 'depende') ids.add(g.id);
    }
    _preguntan = { gastos: S.gastos, ids };
  }
  return _preguntan.ids.has(gasto.id);
}

function _renderGastoItem(gasto, oculto, conCategoria = true) {
  const catKey = gasto.categoria ?? 'Otros';
  const { titulo, subtitulo: detalle } = textosFilaGasto(gasto, Array.isArray(S.cuentas) ? S.cuentas : [], { conCategoria });
  const cat = _esc(titulo);
  const pregunta = _preguntaCaracter(gasto);
  const montoTxt  = oculto ? SALDO_MASCARA_CUENTA : f(gasto.monto);
  const subtitulo = pregunta
    ? `<p class="list-item__subtitle list-item__subtitle--pregunta">¿Necesidad o deseo?</p>`
    : detalle ? `<p class="list-item__subtitle">${_esc(detalle)}</p>` : '';

  // TX.6/TX.7: un gasto nacido de un fijo o de un abono a deuda hereda el
  // ícono de su compromiso de origen (categoría de Agenda, o i-cuentas /
  // i-personales por tipo de deuda); solo sin origen aplica el de la
  // categoría del gasto (nativa o personalizada, TX.9b). ID.3: el glifo va
  // en la teja teñida del dominio.
  const simbolo = iconoPorOrigen(gasto, S.compromisos, S.categoriasPersonalizadas) ?? iconoDeCategoriaGasto(catKey, S.categoriasPersonalizadas);

  // ADR 098 D4: en móvil la fila entera abre la hoja de detalle y las tres
  // acciones viven ahí. En escritorio el botón no se ve. ADR 119 D2: la hoja
  // del gasto la arma `detalle.js` con sus datos, no la copia de la fila.
  return `
    <article class="list-item list-item--detalle" data-id="${_esc(gasto.id)}">
      <button class="list-item__detalle" type="button" data-action="gasto-detalle"
              data-id="${_esc(gasto.id)}" aria-label="Ver detalle: ${cat}, ${montoTxt}"></button>
      <div class="list-item__icon" aria-hidden="true">${tejaCategoria(simbolo, 'gastos', tonoDeCategoria(catKey))}</div>
      <div class="list-item__body">
        <p class="list-item__title">${cat}</p>
        ${subtitulo}
      </div>
      <div class="list-item__meta">
        <p class="list-item__amount">${montoTxt}</p>
      </div>
      <div class="list-item__action">
        <button class="btn btn-ghost btn-icon"
                data-action="repetir-gasto"
                data-id="${_esc(gasto.id)}"
                aria-label="Repetir este gasto"><svg class="icon" aria-hidden="true"><use href="#i-recurring"/></svg></button>
        <button class="btn btn-ghost btn-icon"
                data-action="editar-gasto"
                data-id="${_esc(gasto.id)}"
                aria-label="Editar gasto"><svg class="icon" aria-hidden="true"><use href="#i-edit"/></svg></button>
        <button class="btn btn-ghost btn-icon"
                data-action="eliminar-gasto"
                data-id="${_esc(gasto.id)}"
                aria-label="Eliminar gasto"><svg class="icon" aria-hidden="true"><use href="#i-trash"/></svg></button>
      </div>
    </article>`;
}

/**
 * Empty states v2 (GAS.1c, ADR 039 D7): misma anatomía que `.cal-empty`
 * (CAL.4b): card con teja de dominio + título + descripción + CTA.
 *
 * Dos textos, según el mes visible (DIS.4/G5 y G7):
 * - Mes corriente: "Anota tu primera compra", con Tino y, en el teléfono,
 *   el halo que late en el botón central; sin botón propio (GAS.3, ADR 156
 *   D2; GAS.5a, ADR 161 D1). La pose con libreta la dibuja Esteban: hasta
 *   que llegue su SVG, Tino explica.
 * - Cualquier otro mes: el CTA de registrar engañaba, porque el formulario
 *   abre con la fecha de HOY y el gasto caía en el mes corriente,
 *   desapareciendo de la pantalla que lo pidió. El vacío dice de qué mes
 *   habla y ofrece volver al mes donde el gasto sí va a caer (hallazgo H8).
 */
function _renderEmptyState() {
  const { anio: _viewYear, mes: _viewMonth } = _mesVisible();
  const hoyDate      = new Date();
  const mesCorriente = MONTHS[hoyDate.getMonth()].toLowerCase();

  if (_viewYear !== hoyDate.getFullYear() || _viewMonth !== hoyDate.getMonth()) {
    return `
    <div class="gastos-empty">
      <span class="gastos-empty__teja gastos-empty__teja--neutra" aria-hidden="true"><svg class="icon" aria-hidden="true"><use href="#i-search"/></svg></span>
      <p class="gastos-empty__title">No registraste gastos en ${MONTHS[_viewMonth].toLowerCase()}</p>
      <p class="gastos-empty__desc">Cualquier gasto que anotes hoy entra en ${mesCorriente}, el mes que ves al abrir la sección.</p>
      <button type="button" class="btn btn-secondary" data-action="gastos-mes-actual">Volver a ${mesCorriente}</button>
    </div>`;
  }

  // GAS.3 (ADR 156 D2): sin botón propio. Registrar es del botón central de
  // la barra (ADR 148), y el halo late en él; en escritorio, del primario
  // del encabezado. Cada ancho lee su frase (CSS). GAS.5a (ADR 161 D1):
  // la flecha punteada se fue (era ruido). ORI.2 (ADR 215 D7): Tino anota
  // en su libreta, el dibujo de Esteban.
  return `
    <div class="gastos-empty gastos-empty--primera">
      ${htmlTinoSol('anota', { tamano: 136, clase: 'gastos-empty__tino' })}
      <p class="gastos-empty__title">Anota tu primera compra</p>
      <p class="gastos-empty__desc gastos-empty__desc--movil">Toca el botón <b class="gastos-empty__mas">+</b> de abajo y regístrala en tres pasos.</p>
      <p class="gastos-empty__desc gastos-empty__desc--escritorio">Usa «Registrar gasto», arriba, y verás aquí a dónde se va tu dinero.</p>
      <span class="gastos-empty__guia gastos-empty__guia--halo" aria-hidden="true"></span>
    </div>`;
}

// ── GASTOS FRECUENTES (TX.12) ────────────────────────────────────

/**
 * Chips de un toque con los gastos frecuentes del historial (TX.12): cada
 * chip trae el monto/categoría/cuenta ya calculados en `data-*`, que
 * `gastos/index.js` lee para prellenar el formulario sin volver a derivar
 * nada (la vista no repite el cálculo de `gastosFrecuentes`, solo lo pinta).
 * Solo se ofrecen al crear (`_montarFormGasto` no la pide en modo edición):
 * repetir un patrón no tiene sentido mientras se edita un registro puntual.
 *
 * Van DESPUÉS del bloque `.monto-hero` (DIS.4/G9, hallazgo H10): TX.12 los
 * insertó antes y el formulario dejó de abrir con el monto, que es lo que
 * fija el [ADR 042](docs/DECISIONS/042-formularios-v2-visual.md) D2. El atajo
 * sigue arriba del pliegue y se lee como lo que es: una alternativa.
 *
 * @returns {string} '' si no hay ningún patrón repetido en el historial.
 */
function _renderChipsFrecuentes() {
  const frecuentes = gastosFrecuentes(S.gastos ?? [], hoy());
  if (frecuentes.length === 0) return '';

  const chips = frecuentes.map(gr => {
    const nombre = gr.descripcion || gr.categoria;
    return `
      <button type="button" class="gastos-frecuentes__chip"
              data-action="gastos-repetir-frecuente"
              data-categoria="${_esc(gr.categoria)}"
              data-monto="${gr.monto}"
              data-cuenta-id="${_esc(gr.cuentaId ?? '')}"
              aria-label="Repetir ${_esc(nombre)} de ${f(gr.monto)}">
        <svg class="icon" aria-hidden="true"><use href="#i-recurring"/></svg>
        <span class="gastos-frecuentes__nombre">${_esc(nombre)}</span>
        <span class="gastos-frecuentes__monto">${f(gr.monto)}</span>
      </button>`;
  }).join('');

  return `
    <div class="form-group">
      <span class="label" id="gasto-frecuentes-label">O repite un gasto frecuente</span>
      <div class="gastos-frecuentes__lista" role="group" aria-labelledby="gasto-frecuentes-label">
        ${chips}
      </div>
    </div>`;
}

// ── FORMULARIO DEL MODAL ─────────────────────────────────────────

/**
 * Devuelve el HTML del formulario de nuevo gasto.
 *
 * Selección de cuenta:
 *   - 0 cuentas: empty state guiado con CTA "Crear una cuenta".
 *   - Creación (`modoEdicion=false`): sin selector inline; la(s) cuenta(s) se
 *     se eligen al confirmar (reparto multi-cuenta).
 *
 * El formulario muestra el selector de cuenta (tarjetas con icono de entidad)
 * tanto en creación como en edición. En creación, si la cuenta elegida no
 * alcanza, el reparto entre varias se resuelve al confirmar (sin negativos);
 * en edición el registro sigue siendo de una sola cuenta. La pre-selección la
 * ajusta el caller (`_editarGasto`) en modo edición.
 *
 * MC.16b (ADR 051 D4): si hay tarjetas de crédito operables, el selector las
 * ofrece en un grupo aparte y la pregunta pasa a ser "¿con qué pagaste?": ya
 * no todas las respuestas son una cuenta. Gastos es el único formulario que
 * las ofrece (no se ahorra ni se transfiere con cupo de crédito).
 *
 * MC.16d: con una tarjeta elegida, revela "¿A cuántas cuotas?" (index.js la
 * oculta/muestra por delegación de `change`, mismo patrón que "Otra categoría").
 *
 * BUG-038: el pago de un fijo ("Gastos fijos") o el abono a una deuda
 * ("Deudas") llega con `categoriaFija`. Esas categorías no son chips del
 * catálogo, así que sin ella el formulario no tenía ninguna marcada y no
 * guardaba. Con ella la categoría se muestra sola y marcada (no se cambia: es
 * la que lo vincula a su compromiso) y el origen no ofrece tarjetas, porque
 * elegir una lo convertiría en una compra con la tarjeta.
 *
 * @param {{ sugerencias?: boolean, categoriaFija?: string|null }} [opciones]
 *   `sugerencias: false` omite los chips de gastos frecuentes (TX.12): el
 *   caller la pasa en modo edición.
 * @returns {string}
 */
export function renderFormGasto({ sugerencias = true, categoriaFija = null } = {}) {
  const cuentas = (S.cuentas ?? []).filter(c => c.activa !== false);

  // Si no hay cuentas activas, mostramos un estado vacío en lugar del form.
  // El gasto no puede existir sin cuenta de origen.
  if (cuentas.length === 0) {
    return `
      <div class="form-empty">
        ${htmlTinoSol('pensando', { tamano: 104, clase: 'form-empty__tino' })}
        <p class="form-empty__title">Primero necesitas una cuenta</p>
        <p class="form-empty__desc">Un gasto necesita una cuenta de donde salga el dinero. Créala aquí y sigues sin perder el hilo.</p>
        <a class="btn btn-primary btn-lg" href="#tesoreria" data-action="ir-a-crear-cuenta">${icon('cuentas')} Crear una cuenta</a>
      </div>`;
  }

  // MC.16b: las tarjetas operables las pasa el caller, el helper nunca lee
  // S.compromisos (ADR 051 D4). Leer el singleton de otro dominio sí es la
  // norma (ADN 10 prohíbe importar el módulo, no leer S).
  const tarjetas    = categoriaFija ? [] : tarjetasDeCredito(S.compromisos);
  const labelOrigen = tarjetas.length > 0 ? '¿Con qué pagaste?' : '¿De qué cuenta sale?';

  // FORM.1a (ADR 042 D2/D3): la categoría se elige con chips de ícono, no
  // con un desplegable. Radios reales name="categoria" dentro del label:
  // el contrato FormData y validarGasto() no cambian. Catálogo completo
  // visible (nativas + personalizadas TX.9b) y "Otra categoría" al final
  // revela los campos de categoría nueva, igual que antes.
  const personalizadas = S.categoriasPersonalizadas ?? [];
  // ADR 229 D4: una propia archivada va con `data-archivada`: el CSS la
  // esconde salvo que el gasto que se edita ya la tenga elegida.
  const chipCat = (valor, etiqueta, simbolo, checked = false, archivada = false) => `
        <label class="chip-cat"${archivada ? ' data-archivada' : ''}>
          <input type="radio" name="categoria" class="chip-cat__radio" value="${_esc(valor)}"${checked ? ' checked' : ''} />
          <svg class="icon" aria-hidden="true"><use href="#${_esc(simbolo)}"/></svg>
          <span class="chip-cat__label">${_esc(etiqueta)}</span>
        </label>`;
  const chipsCategoria = categoriaFija
    ? chipCat(categoriaFija, categoriaFija, iconoDeCategoriaGasto(categoriaFija, personalizadas), true)
    : [
      ...CATEGORIAS_GASTO_USUARIO.map(c => chipCat(c, c, iconoDeCategoriaGasto(c, personalizadas))),
      ...personalizadas.map(c => chipCat(c.nombre, c.nombre, iconoDeCategoriaGasto(c.nombre, personalizadas), false, c.archivada === true)),
      chipCat(CATEGORIA_NUEVA_VALUE, 'Otra categoría', 'i-plus'),
    ].join('');
  const hintCategoriaFija = categoriaFija
    ? '<p class="form-hint form-hint--muted">Es el pago de un fijo o de una deuda: su categoría no cambia.</p>'
    : '';

  // ADR 042 D1: atajos de fecha. Radios de presentación (name="fechaOpcion");
  // el input date real (name="fecha") queda oculto y sincronizado por
  // _montarFormGasto(); "Otra fecha" lo revela. Hoy por defecto (CAT.4).
  const chipFecha = (valor, etiqueta, checked) => `
        <label class="chip-fecha">
          <input type="radio" name="fechaOpcion" class="chip-cat__radio" value="${valor}"${checked ? ' checked' : ''} />
          ${etiqueta}
        </label>`;

  return `
    <form id="form-gasto" novalidate>
      <div class="monto-hero">
        <label class="monto-hero__label" for="gasto-monto">¿Cuánto gastaste?</label>
        <div class="monto-hero__box">
          <span class="monto-hero__prefijo" aria-hidden="true">$</span>
          <input id="gasto-monto" name="monto" class="input input--big-amount" type="text" placeholder="0" required aria-required="true"
                 autocomplete="off" inputmode="numeric" data-miles />
        </div>
      </div>
      ${sugerencias ? _renderChipsFrecuentes() : ''}
      <div class="form-group">
        <span class="label" id="gasto-categoria-label">¿En qué?</span>
        <div class="chips-cat" role="radiogroup" aria-labelledby="gasto-categoria-label">
          ${chipsCategoria}
        </div>
        ${hintCategoriaFija}
      </div>
      <div class="form-group" id="categoria-nueva-fields" hidden>
        <label for="categoria-nueva-nombre" class="label">Nombre de tu categoría</label>
        <input data-texto="entidad" id="categoria-nueva-nombre" name="categoriaNuevaNombre" class="input" type="text"
               placeholder="Ej. Gimnasio" autocomplete="off" />
        ${renderIconoPicker(ICONOS_CATEGORIA_GASTO_PROPIA, { id: 'categoria-nueva-icono', nombreCampo: 'categoriaNuevaIcono' })}
      </div>
      ${categoriaFija ? '' : htmlDetalleCategoriaGasto()}
      ${renderSelectorCuenta(cuentas, { tarjetas, label: labelOrigen })}
      <div class="form-group" id="grupo-gasto-cuotas" hidden>
        <span class="label" id="gasto-cuotas-label">¿A cuántas cuotas?</span>
        <div class="fecha-chips" role="radiogroup" aria-labelledby="gasto-cuotas-label">
          ${CUOTAS_COMPRA.map(n => `
          <label class="chip-fecha">
            <input type="radio" name="cuotas" class="chip-cat__radio" value="${n}"${n === 1 ? ' checked' : ''} />
            ${n === 1 ? '1 cuota' : `${n} cuotas`}
          </label>`).join('')}
        </div>
      </div>
      <div class="form-group form-group--checkbox" id="grupo-gasto-avance" hidden>
        <label class="checkbox-row">
          <input type="checkbox" name="avanceTC" value="1" />
          <span>Lo pagué con un avance</span>
        </label>
        <p class="form-hint form-hint--info" id="gasto-avance-nudge" hidden>
          Un avance cobra intereses desde el mismo día: no tiene los días sin intereses de una compra, y casi siempre suma un cobro fijo. Si el dinero llegó a tu cuenta o lo sacaste en efectivo, regístralo en la tarjeta, con Sacar un avance.
        </p>
      </div>
      <p class="form-hint form-hint--info" id="gasto-sobrecupo-nudge" aria-live="polite" hidden></p>
      <div class="form-group">
        <span class="label" id="gasto-fecha-label">¿Cuándo?</span>
        <div class="fecha-chips" role="radiogroup" aria-labelledby="gasto-fecha-label">
          ${chipFecha('hoy', 'Hoy', true)}
          ${chipFecha('ayer', 'Ayer', false)}
          ${chipFecha('otra', 'Otra fecha', false)}
        </div>
        <div class="fecha-otra" id="gasto-fecha-otra" hidden>
          <label for="gasto-fecha" class="sr-only">Fecha exacta</label>
          <input id="gasto-fecha" name="fecha" class="input" type="date"
                 value="${hoy()}" required aria-required="true" />
        </div>
      </div>
      <div class="form-group">
        <label for="gasto-nota" class="label">Nota <span class="form-optional">Opcional</span></label>
        <input id="gasto-nota" name="nota" class="input" type="text"
               placeholder="Ej.: almuerzo con el equipo" autocomplete="off" />
      </div>
      <div class="modal__footer modal__footer--principal">
        <button type="button" class="btn btn-ghost" data-action="modal-close">Cancelar</button>
        <button type="submit" class="btn btn-primary">${icon('check-circle')} Guardar gasto</button>
      </div>
    </form>`;
}

