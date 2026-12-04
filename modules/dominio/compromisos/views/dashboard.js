/**
 * compromisos/views/dashboard.js - paneles del dashboard relacionados con compromisos.
 *
 * Renderiza dos paneles independientes:
 *   - Vencidos del mes (`#panel-vencidos`)
 *   - Próximas prioridades a 7 días (`#panel-prioridades`)
 *
 * Puede leer S. No puede mutarlo. Sin lógica de negocio (toda en logic.js).
 */

import { S } from '../../../core/state.js';
import { f, esc as _esc, formateadorFecha } from '../../../infra/utils.js';
import { ocurrenciasEnMes } from '../../../infra/vencimientos.js';
import { icon, tejaCategoria } from '../../../infra/icons.js';
import { SALDO_MASCARA_CUENTA } from '../../../infra/render.js';
import { tejaDePago, chipEstadoPago, diaDelProximo } from '../../../infra/fila-pago.js';
import {
  compromisosActivos,
  compromisosProximos,
  agruparPorDiasRestantes,
  sumarMontos,
  ICONO_TIPO,
} from '../logic.js';
import {
  pagosPendientesDelMes, textoEstadoObligacion, resumenObligaciones, tituloObligaciones,
} from '../../../infra/estado-obligacion.js';
import { montosOcultos } from '../../../infra/privacidad.js';
import { avisoCompromisoFondo } from '../../../infra/avisos.js';

/**
 * Los montos de Inicio obedecen al ojo de la pantalla (ADR 106 D3, ADR 116 D2).
 * @param {number} n
 */
const _m = (n) => (montosOcultos() ? SALDO_MASCARA_CUENTA : f(n));

// IV.2c (ADR 031): "el color nunca viaja solo" (D1). "Pendientes del mes"
// (IN.8e, ADR 034 D5), la lista del teléfono que hoy reemplaza "Atención
// hoy", lleva un badge corto con el tipo. En escritorio la fila ya no lo
// lleva (AH.1d, ADR 150 D6): la teja y la pastilla de estado dicen qué es y
// cómo está.
const _DOM_BADGE_POR_TIPO = {
  'fijo':           'agenda',
  'deuda-entidad':  'compromisos',
  'deuda-personal': 'personales',
};
function _tipoBadgeCorto(tipo) {
  const dom = _DOM_BADGE_POR_TIPO[tipo] ?? 'agenda';
  const label = tipo === 'fijo' ? 'Gasto fijo' : 'Deuda';
  return `<span class="dom-badge dom-badge--${dom}">${label}</span>`;
}

/**
 * Dirección del dinero de una fila, señalada con forma y no con color.
 *
 * MOV.1 ficha 14 (C3, candidata R90): en las dos tarjetas de obligaciones
 * conviven lo que sale (compromisos) y lo que entra (préstamos de Me deben),
 * y hasta acá la única diferencia entre ambos era el badge de 11px y el color
 * de la teja. El color no podía hacer ese trabajo: ya está comprometido en
 * decir de qué dominio es la fila, y el rosa de personales significa
 * "préstamo entre personas", no "entra".
 *
 * Dos señales redundantes, las dos de forma: una flecha en la esquina de la
 * teja y un signo en el monto. Sobreviven al gris, al daltonismo y al modo de
 * alto contraste. Ningún token nuevo.
 *
 * Un apartado no lleva ninguna de las dos: su fecha objetivo no mueve dinero
 * a nadie, solo lo pasa de un bolsillo tuyo a otro. Es el mismo `neutro` que
 * la lista de Movimientos deja sin signo. El compromiso del fondo (AHO.3,
 * ADR 214 D3) tampoco: es dinero tuyo que va a tu fondo.
 *
 * @param {string} tipo `it.tipo`: 'fijo' | 'deuda' | 'personal' | 'apartado' | 'ingreso'
 *   (el día de pago de "Esta semana", MV2.15b) | 'fondo' (ADR 214).
 * @returns {{ flecha: string, signo: string }} HTML del glifo y prefijo del monto.
 */
function _direccionFila(tipo) {
  if (tipo === 'apartado' || tipo === 'fondo') return { flecha: '', signo: '' };
  const entra = tipo === 'personal' || tipo === 'ingreso';
  return {
    flecha: `<span class="obligacion-dir" aria-hidden="true">${entra ? '↙' : '↗'}</span>`,
    signo:  entra ? '+' : '-',
  };
}

// ── DASHBOARD: OBLIGACIONES FUSIONADAS (escritorio) ──────────────

/**
 * Umbral de escritorio (DSK.1d, ADR 070 D1). Mismo valor que usa
 * `infra/render.js` para repartir el cierre de Inicio: la auditoría decide
 * desde 1024px y móvil conserva su reparto, que es territorio de MOV.1.
 */
function _enEscritorio() {
  return window.matchMedia?.('(min-width: 1024px)').matches === true;
}

/**
 * La teja de una fila de escritorio (ADR 150 D2): el logo de un pago (busca
 * su compromiso por id para leer la marca guardada y la categoría); lo que no
 * es un pago, la de su sección.
 *
 * @param {object} it item de vencidos o de próximos
 * @returns {string}
 */
function _tejaObligacion(it) {
  const tipo = it.tipo ?? 'fijo';
  if (tipo === 'personal') return tejaCategoria('i-personales', 'personales');
  if (tipo === 'fondo') return tejaCategoria('i-ahorro', 'ahorro');
  if (tipo === 'apartado') {
    // CAT.2c: `icono` es un id del catálogo o un emoji legacy.
    const v = it.icono;
    if (v && !/^[a-z]-/.test(v)) return `<span class="cat-teja" data-dom="ahorro" aria-hidden="true">${_esc(v)}</span>`;
    return tejaCategoria(v || 'i-apartados', 'ahorro');
  }
  const compromiso = (S.compromisos ?? []).find(c => c.id === it.id) ?? it;
  return tejaDePago(compromiso, it.descripcion, S.categoriasPersonalizadas);
}

/**
 * Fila de la línea de tiempo. Misma anatomía para lo vencido y lo que viene:
 * el código ya decía que la fila de un panel era "idéntica" a la del otro, y
 * fusionarlos sin unificar la fila habría dejado dos anatomías dentro de una
 * sola tarjeta.
 *
 * AH.1d (ADR 150 D6): la teja de 36 con el logo del pago, el nombre, el
 * estado en su propia columna (la pastilla de D1) y el monto a la derecha.
 * El pago va neutro, sin signo (D7); lo que entra conserva el "+".
 *
 * @param {object} it        item de vencidos o de próximos
 * @param {string} estadoHtml la pastilla de estado ya renderizada
 */
function _filaObligacion(it, estadoHtml) {
  const tipo  = it.tipo ?? 'fijo';
  const desc  = _esc(it.descripcion ?? '(sin descripción)');
  const valor = Number(it.monto ?? it.cuotaMensual);
  const monto = Number.isFinite(valor) ? _m(valor) : '';
  const { signo } = _direccionFila(tipo);
  return `
    <li class="prioridades-card__item prioridades-card__item--fila">
      <span class="prioridades-card__logo">${_tejaObligacion(it)}</span>
      <p class="prioridades-card__name">${desc}</p>
      <span class="prioridades-card__estado">${estadoHtml}</span>
      <p class="prioridades-card__amount">${monto ? `${signo === '+' ? '+' : ''}${monto}` : ''}</p>
    </li>`;
}

/**
 * Renderiza en `#panel-vencidos` la tarjeta única "Lo que tienes que pagar"
 * (DSK.1d, ADR 070 D8 y D9). Solo escritorio.
 *
 * Fusiona "Pendientes del mes" y "Próximas prioridades": misma pregunta
 * partida en dos, mismo origen, mismo eje (el tiempo) y mismo enlace. Para
 * saber cuánto debía en total el usuario tenía que sumar dos cifras de dos
 * tarjetas; acá la suma ya está hecha y va en el pie.
 *
 * La tarjeta **es** la celda (D9): `#panel-vencidos` pierde `--flat` y pinta
 * él la superficie, así que su borde cae a plomo con el de la banda de
 * contexto en vez de 24px por dentro.
 *
 * El primer grupo es exactamente lo que paga el botón de lote
 * (`pagosPendientesDelMes`, OB.1): si el grupo y el botón no listaran el
 * mismo conjunto, la cifra del botón dejaría de ser cierta, que es justamente
 * el defecto que D8 corrige. Por eso un compromiso que vence hoy se queda en
 * ese grupo y lo dice en su propia fila, en warning; y el rótulo del grupo
 * dice su estado real ("Pagos vencidos", "Pagos para hoy" o "Pagos
 * pendientes"), no "Ya se venció" sobre lo que vence hoy.
 */
function _renderObligaciones(el) {
  const hoyISO = _hoyISOLocal();
  const vencidos = pagosPendientesDelMes(S.compromisos, S.gastos, hoyISO.slice(0, 7), hoyISO);

  // Los que vencen hoy ya están en `vencidos`: sin este filtro un mismo
  // compromiso sale dos veces el día que vence (IN.7), ahora dentro de la
  // misma tarjeta en vez de en dos. Con los gastos, lo pagado antes de vencer
  // no sale (HF.0d).
  const proxComp = compromisosProximos(S.compromisos, 7, new Date(), S.gastos).filter(c => c.diasRestantes > 0);
  const proximos = [...proxComp, ..._personalesProximos(7), ..._apartadosProximos(7), ..._fondoProximo()]
    .sort((a, b) => a.diasRestantes - b.diasRestantes);

  const compActivos = compromisosActivos(S.compromisos).length > 0;
  if (vencidos.length === 0 && proximos.length === 0 && !compActivos) {
    el.innerHTML = '';
    el.hidden = true;
    return;
  }
  el.hidden = false;

  // D9: la celda deja de ser un marco vacío alrededor de una tarjeta.
  el.classList.remove('bento__cell--flat');
  el.classList.add('obligaciones-card');
  el.setAttribute('aria-label', 'Lo que tienes que pagar');

  const nVencidos = vencidos.length;
  const rVencidos = resumenObligaciones(vencidos);
  const grupoVencidos = nVencidos === 0 ? '' : (() => {
    const filas = vencidos.slice(0, MAX_VISIBLES).map(v => {
      // OB.1: el texto de la fila es el de toda la app ("Venció hace 2
      // días", "Vence hoy"); el rótulo del grupo ya no basta para decirlo,
      // porque el grupo puede mezclar lo vencido con lo de hoy.
      const e = textoEstadoObligacion(v.diasRestantes);
      return _filaObligacion(v, chipEstadoPago(e.estado, e.texto));
    }).join('');

    // Los que no caben no desaparecen en silencio (misma fila que tenía
    // "Pendientes del mes", hacia la lente "Por pagar" del ADR 069).
    const verMas = nVencidos > MAX_VISIBLES
      ? `<a href="#compromisos" class="vencidos-card__ver-mas">Ver los ${nVencidos}</a>`
      : '';

    return `
      <div class="prioridades-card__group">
        <p class="prioridades-card__group-label${rVencidos.vencidos > 0 ? ' obligaciones-card__lb--vencido' : ''}">${tituloObligaciones(rVencidos)}</p>
        <ul class="prioridades-card__list" role="list">${filas}</ul>
        ${verMas}
      </div>`;
  })();

  const gruposProximos = agruparPorDiasRestantes(proximos).map(g => {
    // ADR 150 D1: lo que viene es "próximo", en gris y sin fondo.
    const filas = g.items.map(c => _filaObligacion(c, chipEstadoPago('proximo', cuandoSemana(c.diasRestantes)))).join('');
    return `
      <div class="prioridades-card__group${g.dias === 0 ? ' prioridades-card__group--hoy' : ''}">
        <p class="prioridades-card__group-label">${_esc(g.label)}</p>
        <ul class="prioridades-card__list" role="list">${filas}</ul>
      </div>`;
  }).join('');

  const cuerpo = (grupoVencidos || gruposProximos)
    ? grupoVencidos + gruposProximos
    : `<p class="prioridades-card__empty">Todo al día. Sin vencimientos en los próximos 7 días.</p>`;

  // El botón conserva el umbral de CAL.5b (con uno solo el lote no ahorra
  // nada) y ahora lleva la cifra dentro: es la acción más importante de la
  // pantalla y decía "Pagar los 2" sin decir cuánto.
  // OB.1: "Pagar los N", como Atención hoy y "Por pagar": "lo vencido" no
  // es cierto cuando el lote trae lo que vence hoy.
  const pagar = nVencidos >= 2
    ? `<button type="button" class="vencidos-card__pagar" data-action="inicio-pagar-lote"
               aria-label="Pagar juntos los ${nVencidos} pagos">Pagar los ${nVencidos} · ${_m(sumarMontos(vencidos))}</button>`
    : '';

  // ADR 140 D2: "suman", no "en total debes". Es la suma de las filas de
  // arriba (lo vencido y los próximos 7 días); "Lo que debes en total" es el
  // saldo de las deudas, en el hero de Por pagar, y no puede llevar su nombre.
  const nTodos = nVencidos + proximos.length;
  const resto = nTodos === 0 ? '' : `
    <span class="obligaciones-card__resto">${nTodos === 1 ? '1 pago' : `${nTodos} pagos`} · suman ${_m(sumarMontos([...vencidos, ...proximos]))}</span>`;

  const pie = (pagar || resto)
    ? `<div class="obligaciones-card__pie">${pagar}${resto}</div>`
    : '';

  el.innerHTML = `
    <div class="card__header">
      <h2 class="card__title" id="obligaciones-titulo">Lo que tienes que pagar</h2>
      <a href="#agenda" class="vencidos-card__link" aria-label="Ir al calendario">Ver calendario</a>
    </div>
    <div class="obligaciones-card__body">
      ${cuerpo}
    </div>
    ${pie}`;
}

/**
 * Devuelve `#panel-vencidos` a su forma de móvil: celda plana que solo
 * reserva sitio, con `.vencidos-card` pintando su propia superficie dentro.
 * Sin esto, angostar la ventana tras haber pintado la fusión dejaría la
 * celda con superficie propia y la tarjeta dentro: caja dentro de caja.
 */
function _restaurarCeldaVencidos(el) {
  el.classList.add('bento__cell--flat');
  el.classList.remove('obligaciones-card');
  el.setAttribute('aria-label', 'Deudas y pagos vencidos');
}

// ── DASHBOARD: PANEL VENCIDOS ────────────────────────────────────

/** Filas visibles en "Pendientes del mes" antes de la fila "Ver los N". */
const MAX_VISIBLES = 4;

/**
 * Renderiza en `#panel-vencidos` la lista de compromisos vencidos del mes
 * (fijo, deuda, agenda con día de pago ya pasado). Vacío si no hay nada,
 * y limpia el panel para no ocupar espacio.
 *
 * Muestra hasta `MAX_VISIBLES` items; si hay más, el resto NO se esconde tras
 * un scroll interno (invisible en movil: el contador decia 5 y se veian 3, sin
 * ninguna pista), sino tras una fila explicita "Ver los N en el calendario".
 *
 * CAL.5b: la fuente pasa de `detectarVencidosCompletos` (calendario puro) a
 * `vencidosSinPagar` (además cruza el estado de pago del mes). Sin ese cruce el
 * panel listaba lo que el usuario ya había pagado, y el CTA nuevo habría
 * ofrecido registrar dos veces el mismo dinero.
 *
 * No-op si el contenedor no existe.
 */
export function renderPanelVencidos() {
  const el = document.getElementById('panel-vencidos');
  if (!el) return;

  // Desde 1024px esta celda deja de ser "Pendientes del mes" y pasa a ser la
  // tarjeta fusionada (DSK.1d, ADR 070 D8): las dos listas viven en una sola
  // línea de tiempo, con un total y un pie.
  if (_enEscritorio()) return _renderObligaciones(el);
  _restaurarCeldaVencidos(el);

  // OB.1: el conjunto, los montos y el estado del lote que abre "Pagar los N".
  const hoyISO = _hoyISOLocal();
  const vencidos = pagosPendientesDelMes(S.compromisos, S.gastos, hoyISO.slice(0, 7), hoyISO);

  if (vencidos.length === 0) {
    el.innerHTML = '';
    el.hidden = true;
    return;
  }
  el.hidden = false;

  const n = vencidos.length;
  // ADR 034 D5: el título deja de incluir el conteo ("2 pendientes del
  // mes"); el número vive solo en el badge circular del header.
  const contadorLabel = n === 1 ? '1 pendiente' : `${n} pendientes`;

  const items = vencidos.slice(0, MAX_VISIBLES).map(v => {
    const tipo  = v.tipo ?? 'fijo';
    const icono = icon(ICONO_TIPO[tipo] ?? 'recurring');
    const desc  = _esc(v.descripcion);
    const monto = _m(v.monto);
    // Sin línea roja lateral (D5): la urgencia vive SOLO en este texto,
    // nunca en el borde/fondo de la tarjeta (ADR 019, "gastar no es
    // incumplir"). "Vence hoy" en warning; ya vencido, en danger (OB.1:
    // texto y tono de `textoEstadoObligacion`).
    const e = textoEstadoObligacion(v.diasRestantes);
    const estadoTexto = e.texto;
    const estadoClase = `vencidos-card__estado--${e.tono}`;
    return `
      <li class="vencidos-card__item">
        <span class="vencidos-card__icon vencidos-card__icon--${tipo}" aria-hidden="true">${icono}</span>
        <div class="vencidos-card__body">
          <p class="vencidos-card__name">${desc}</p>
          <div class="vencidos-card__meta">
            ${_tipoBadgeCorto(tipo)}
            <span class="vencidos-card__estado ${estadoClase}">${estadoTexto}</span>
          </div>
        </div>
        <p class="vencidos-card__amount">${monto}</p>
      </li>`;
  }).join('');

  const total = _m(sumarMontos(vencidos));

  // Los que no caben no desaparecen en silencio: fila tactil hacia la lente
  // "Por pagar", que es donde estan todos desde el ADR 069. Antes iba al
  // calendario, que ya no es la duena del contenido y ademas bajo al menu.
  const verMas = n > MAX_VISIBLES
    ? `<a href="#compromisos" class="vencidos-card__ver-mas">Ver los ${n}</a>`
    : '';

  // CAL.5b: registrarlos juntos sin ir al calendario. Mismo umbral que la
  // tarjeta de lote del Calendario (con uno solo el lote no ahorra nada) y el
  // mismo orden: el total va arriba del boton, nunca dentro (DIS.11 C5).
  // El evento lo atiende Agenda, que es la duena del lote: aqui no se calcula
  // ni se escribe nada de dinero.
  const pagarJuntos = n >= 2
    ? `<button type="button" class="vencidos-card__pagar" data-action="inicio-pagar-lote"
               aria-label="Pagar juntos los ${n} pagos">Pagar los ${n}</button>`
    : '';

  el.innerHTML = `
    <section class="vencidos-card" aria-label="Pendientes del mes">
      <header class="vencidos-card__header">
        <h2 class="vencidos-card__title">
          Pendientes del mes
          <span class="vencidos-card__counter" aria-label="${contadorLabel}">${n}</span>
        </h2>
        <a href="#compromisos" class="vencidos-card__link"
           aria-label="Ver todo lo que tienes por pagar">Ver todos</a>
      </header>
      <ul class="vencidos-card__list" role="list">
        ${items}
      </ul>
      ${verMas}
      <p class="vencidos-card__total">
        <span>Total pendiente de pago</span>
        <span class="vencidos-card__total-amount">${total}</span>
      </p>
      ${pagarJuntos}
    </section>`;
}

// ── DASHBOARD: ESTA SEMANA (antes PRÓXIMAS PRIORIDADES) ──────────

/** Filas a la vista; el resto va al Calendario (MV2.15b, ADR 099 D5). */
const MAX_FILAS_SEMANA = 4;

/**
 * La segunda línea de cada fila dice el tipo con palabras, en minúscula: el
 * badge de color (IV.2c) se queda en escritorio, donde la fila tiene teja.
 */
const _TIPO_SEMANA = {
  'fijo':           'gasto fijo',
  'deuda-entidad':  'deuda',
  'deuda-personal': 'deuda personal',
  'personal':       'préstamo',
  'apartado':       'reserva',
  'ingreso':        'ingreso',
  'fondo':          'fondo de emergencia',
};

/** "Vie", "Lun": el día de la semana corto, sin punto. */
function _diaCorto(fecha) {
  const t = formateadorFecha('es-CO', { weekday: 'short' }).format(fecha).replace(/[^\p{L}]/gu, '');
  return t.charAt(0).toUpperCase() + t.slice(1);
}

/**
 * Cuándo, dicho como lo dice la pastilla de "próximo" (ADR 150 D1): "Mar 17 ·
 * mañana", "Jue 19 · en 3 días". Lo usan las filas de escritorio (AH.1d).
 *
 * La tarjeta de escritorio también trae lo de hoy (una reserva o el
 * compromiso del fondo que cierran hoy): "Vie 4 · hoy", no "en 0 días".
 *
 * @param {number} dias - de 0 a 7.
 * @param {Date} [hoy]
 * @returns {string}
 */
export function cuandoSemana(dias, hoy = new Date()) {
  const fecha = new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate() + dias);
  const cuando = dias === 0 ? 'hoy' : dias === 1 ? 'mañana' : `en ${dias} días`;
  return `${_diaCorto(fecha)} ${fecha.getDate()} · ${cuando}`;
}

/**
 * Una fila de "Esta semana" (INI.2b, ADR 152 D4, que vuelve al ADR 126 D4):
 * el día a la izquierda (sin encabezado por día),
 * qué es y cuándo, y el monto con su signo. ADR 126 D4: el recuadro del día
 * ya no lleva la flecha (el signo del monto dice la dirección, ADR 088 D3) y
 * el día se escribe una sola vez: la fila del mismo día que la anterior deja
 * un hueco en su lugar.
 *
 * @param {object} c - la cosa que vence.
 * @param {number} i - su posición en la lista.
 * @param {object[]} lista - la lista visible, para mirar la fila anterior.
 */
function _filaSemana(c, i, lista) {
  const tipo  = c.tipo ?? 'fijo';
  const dias  = c.diasRestantes;
  const hoy   = new Date();
  const fecha = new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate() + dias);
  const cuando = dias === 1 ? 'mañana' : `en ${dias} días`;
  // Las deudas guardan su cuota en `cuotaMensual` (v6); el resto, `monto`.
  const valor = Number(c.monto ?? c.cuotaMensual);
  const { signo } = _direccionFila(tipo);
  const monto = Number.isFinite(valor) ? `${signo}${_m(valor)}` : '';
  const mismoDia = i > 0 && lista[i - 1]?.diasRestantes === dias;
  // SIT.2c (ADR 203 D8, ajusta el ADR 202 D7): la teja de 44 dice el día y
  // el número ("Mañana" en el color de acción cuando falta un día); salen
  // "en N días" y el renglón del tipo, que ya dicen el signo y el color de
  // la cifra. El lector sigue oyendo el tipo, el día y el monto después del
  // nombre.
  const manana = dias === 1;
  const dia = mismoDia
    ? '<span class="esta-semana__cuando esta-semana__cuando--hueco" aria-hidden="true"></span>'
    : `<span class="esta-semana__cuando${manana ? ' esta-semana__cuando--manana' : ''}" aria-hidden="true"><i>${manana ? 'Mañana' : _diaCorto(fecha)}</i><b>${fecha.getDate()}</b></span>`;
  const tipoTxt = _TIPO_SEMANA[tipo] ?? tipo;
  const tipoCap = tipoTxt.charAt(0).toUpperCase() + tipoTxt.slice(1);
  return `
        <li class="esta-semana__fila">
          ${dia}
          <div class="esta-semana__textos fila__texto">
            ${monto ? `<span class="fila__der" aria-hidden="true"><span class="esta-semana__monto fila__cifra${signo === '+' ? ' esta-semana__monto--entra' : ''}">${monto}</span></span>` : ''}<p class="esta-semana__nombre fila__nombre">${_esc(c.descripcion ?? '(sin descripción)')}</p>
            <p class="esta-semana__lector sr-only">${_esc(tipoCap)}, ${_diaCorto(fecha)} ${fecha.getDate()}, ${cuando}${monto ? `: ${monto}` : ''}</p>
          </div>
        </li>`;
}

/**
 * Renderiza en `#panel-prioridades` "Esta semana" (MV2.15b, ADR 099 D5): lo
 * que entra y lo que sale de mañana a 7 días. Solo bajo 1024px.
 *
 * Fuentes de datos:
 *   - S.compromisos  (diaPago recurrente, sin lo ya pagado)
 *   - S.personales   (fechaLimite, si el préstamo no está liquidado)
 *   - S.apartados    (fechaObjetivo, si el apartado no está completado)
 *   - S.ingresos     (día de pago de los fijos activos)
 *   - S.ahorro       (el cierre del compromiso del fondo que falta, AHO.3,
 *                     ADR 214 D2)
 *
 * Lo de hoy no entra: vive en "Atención hoy" (ADR 099 D2). Tope de cuatro
 * filas; al pie, lo que entra y lo que sale en toda la semana (un apartado
 * no cuenta en ninguno de los dos lados: no le mueve dinero a nadie).
 *
 * Si no hay nada activo en ninguna fuente, o nada cae en la semana, limpia el
 * panel (INI.3: el vacío lo dice Tino, no una tarjeta).
 * No-op si el contenedor no existe.
 */
export function renderPanelPrioridades() {
  const el = document.getElementById('panel-prioridades');
  if (!el) return;

  // En escritorio esta celda no tiene contenido propio: lo que mostraba está
  // dentro de "Lo que tienes que pagar" (DSK.1d, ADR 070 D8). Se vacía en vez
  // de retirarse del marcado porque bajo 1024px es "Esta semana".
  if (_enEscritorio()) {
    el.innerHTML = '';
    el.hidden = true;
    return;
  }

  // Lo que vence hoy vive en "Atención hoy" (IN.7, ADR 099 D2): esta lista
  // empieza mañana para todas las fuentes. Con los gastos, lo pagado antes
  // de vencer no sale (HF.0d).
  const proxComp = compromisosProximos(S.compromisos, 7, new Date(), S.gastos).filter(c => c.diasRestantes > 0);
  const proxPers = _personalesProximos(7).filter(p => p.diasRestantes > 0);
  const proxApar = _apartadosProximos(7).filter(a => a.diasRestantes > 0);
  const proxIngr = _ingresosProximos(7);
  const proxFondo = _fondoProximo().filter(c => c.diasRestantes > 0);

  const compActivos = compromisosActivos(S.compromisos).length > 0;
  const ingrActivos = (Array.isArray(S.ingresos) ? S.ingresos : []).some(i => i && i.activo !== false);
  if (!compActivos && !ingrActivos && proxPers.length === 0 && proxApar.length === 0 && proxFondo.length === 0) {
    el.innerHTML = '';
    el.hidden = true;
    return;
  }
  // Por día; el mismo día, lo que entra primero (sort estable).
  const todos = [...proxIngr, ...proxPers, ...proxComp, ...proxApar, ...proxFondo]
    .sort((a, b) => a.diasRestantes - b.diasRestantes);

  // INI.3 (ADR 153 D7): sin nada en la semana el vacío lo dice Tino ("Todo
  // al día", identidad.css sección 12) cuando tampoco hay pagos hoy.
  // SIT.1d (ADR 202 D9): con pagos hoy, el bloque conserva su título y su
  // enlace con una fila que dice lo próximo (el CSS la esconde cuando
  // Atención hoy no trae un pago, y Tino lo dice).
  if (todos.length === 0) {
    el.hidden = false;
    el.innerHTML = _htmlSemanaSinPagos();
    return;
  }
  el.hidden = false;

  // ADR 126 D4 (de vuelta con INI.2b, ADR 152 D4): los totales van arriba,
  // antes de la tarjeta, y "Y N más" es la fila de pie de la tarjeta.
  const lado   = (c) => _direccionFila(c.tipo ?? 'fijo').signo;
  const entran = todos.filter(c => lado(c) === '+');
  const salen  = todos.filter(c => lado(c) === '-');
  const resto  = todos.length - MAX_FILAS_SEMANA;
  // SIT.2c (ADR 203 D8): "Entra $X" y "Sale $Y" en línea, dos unidades que
  // envuelven, sin punto (antes, el rótulo encima de su cifra).
  const par = (rotulo, cifra, clase = '') => `
        <p class="esta-semana__par fk-unidad">${rotulo} <b class="esta-semana__total${clase}">${cifra}</b></p>`;
  const partes = [];
  if (entran.length) partes.push(par('Entra', _m(sumarMontos(entran)), ' esta-semana__total--entra'));
  partes.push(salen.length
    ? par('Sale', _m(sumarMontos(salen)))
    : '<p class="esta-semana__par esta-semana__par--sin">Sin pagos esta semana</p>');
  const totales = `<div class="esta-semana__totales">${partes.join('')}
      </div>`;
  const visibles = todos.slice(0, MAX_FILAS_SEMANA);
  const restoHtml = resto > 0
    ? `<a href="#agenda" class="esta-semana__resto">Y ${resto} más en el Calendario${icon('chevron-right', 'icon icon--sm')}</a>`
    : '';
  const cuerpo = `
      <ul class="esta-semana__lista" role="list">${visibles.map(_filaSemana).join('')}
      </ul>${restoHtml}`;

  el.innerHTML = `
    <section class="esta-semana" aria-labelledby="esta-semana-titulo">
      <div class="esta-semana__cabeza">
        <h2 class="esta-semana__titulo" id="esta-semana-titulo">Esta semana</h2>
        <a href="#agenda" class="esta-semana__calendario" aria-label="Ir al calendario">Calendario${icon('chevron-right', 'icon icon--sm')}</a>
      </div>
      ${totales}
      <div class="esta-semana__cuerpo">${cuerpo}
      </div>
    </section>`;
}

/** "Nada más esta semana" y el día del próximo pago (ADR 202 D9). */
function _htmlSemanaSinPagos() {
  const [p] = compromisosProximos(S.compromisos, 62, new Date(), S.gastos).filter(c => c.diasRestantes > 7);
  const proximo = p ? `<p class="esta-semana__vacia-dato fila__dato">El próximo pago es el <span class="fk-unidad">${_esc(diaDelProximo(p.diasRestantes))}</span></p>` : '';
  return `
    <section class="esta-semana esta-semana--vacia" aria-labelledby="esta-semana-titulo">
      <div class="esta-semana__cabeza">
        <h2 class="esta-semana__titulo" id="esta-semana-titulo">Esta semana</h2>
        <a href="#agenda" class="esta-semana__calendario" aria-label="Ir al calendario">Calendario${icon('chevron-right', 'icon icon--sm')}</a>
      </div>
      <div class="esta-semana__cuerpo">
        <div class="esta-semana__vacia">
          <span class="cat-teja esta-semana__vacia-icono" data-dom="agenda" aria-hidden="true">${icon('agenda')}</span>
          <div class="fila__texto">
            <p class="esta-semana__vacia-titulo fila__nombre">Nada más esta semana</p>${proximo}
          </div>
        </div>
      </div>
    </section>`;
}

// ── HELPERS ──────────────────────────────────────────────────────

/**
 * Devuelve la fecha local (no UTC) en formato YYYY-MM-DD.
 * Necesario para que el cómputo de "vencido hoy" use el día visible al usuario,
 * no el día UTC. En Colombia (GMT-5), `toISOString` arroja un día más
 * entre 19:00 y 23:59 local.
 */
function _hoyISOLocal() {
  const d = new Date();
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

/**
 * Días desde hoy hasta una fecha ISO YYYY-MM-DD.
 * Devuelve null si la fecha es inválida. Negativo si ya pasó.
 * Usa comparación local (sin UTC) para consistencia con el resto de la UI.
 */
function _diasHastaFechaISO(fechaISO) {
  if (!fechaISO || typeof fechaISO !== 'string') return null;
  const partes = fechaISO.split('-').map(Number);
  if (partes.length !== 3 || partes.some(isNaN)) return null;
  const [yyyy, mm, dd] = partes;
  const hoy    = new Date();
  const hoyMs  = new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate()).getTime();
  const targetMs = new Date(yyyy, mm - 1, dd).getTime();
  return Math.round((targetMs - hoyMs) / 86_400_000);
}

/**
 * Items de S.personales cuya fechaLimite cae en los próximos `diasLimite` días.
 * Solo incluye préstamos no liquidados.
 */
function _personalesProximos(diasLimite) {
  const lista = Array.isArray(S.personales) ? S.personales : [];
  const resultado = [];
  for (const p of lista) {
    if (p.liquidado || !p.fechaLimite) continue;
    const dias = _diasHastaFechaISO(p.fechaLimite);
    if (dias === null || dias < 0 || dias > diasLimite) continue;
    resultado.push({
      diasRestantes: dias,
      tipo:          'personal',
      descripcion:   `${p.persona} te debe`,
      monto:         Math.max(0, (p.monto || 0) - (p.pagado || 0)),
    });
  }
  return resultado;
}

/**
 * Días de pago de los ingresos fijos activos de mañana a `diasLimite`
 * (MV2.15b, ADR 099 D5). La regla de frecuencias es la de `ocurrenciasEnMes`,
 * la misma del Calendario y del aviso de día de pago: un quincenal cae dos
 * veces al mes y un anual solo en su mes. Hoy no entra: si cobras hoy, lo
 * dice "Atención hoy".
 */
function _ingresosProximos(diasLimite) {
  const lista = (Array.isArray(S.ingresos) ? S.ingresos : []).filter(i => i && i.activo !== false);
  const hoy = new Date();
  const resultado = [];
  for (let n = 1; n <= diasLimite; n++) {
    const d = new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate() + n);
    for (const i of lista) {
      if (!ocurrenciasEnMes(i, d.getFullYear(), d.getMonth()).includes(d.getDate())) continue;
      resultado.push({
        diasRestantes: n,
        tipo:          'ingreso',
        descripcion:   i.descripcion,
        monto:         Number(i.monto) || 0,
      });
    }
  }
  return resultado;
}

/**
 * El compromiso del fondo que falta, en el día que cierra su período (AHO.3,
 * ADR 214 D2 y D3), como una fila más: la fecha y la cifra son las del aviso
 * del motor (`avisoCompromisoFondo`), una sola regla para Inicio entero. Trae
 * hoy (0); "Esta semana" lo filtra, porque lo de hoy vive en "Atención hoy".
 *
 * @returns {Array<{diasRestantes:number, tipo:'fondo', descripcion:string, monto:number}>}
 */
function _fondoProximo() {
  const a = avisoCompromisoFondo({ ahorro: S.ahorro, ingresos: S.ingresos, hoyISO: _hoyISOLocal() });
  return a ? [{ diasRestantes: a.dias, tipo: 'fondo', descripcion: 'Compromiso del fondo', monto: a.monto }] : [];
}

/**
 * Items de S.apartados cuya fechaObjetivo cae en los próximos `diasLimite` días.
 * Solo incluye apartados no completados con fecha pactada.
 */
function _apartadosProximos(diasLimite) {
  const lista = Array.isArray(S.apartados) ? S.apartados : [];
  const resultado = [];
  for (const a of lista) {
    if (a.completado || !a.fechaObjetivo) continue;
    const dias = _diasHastaFechaISO(a.fechaObjetivo);
    if (dias === null || dias < 0 || dias > diasLimite) continue;
    resultado.push({
      diasRestantes: dias,
      tipo:          'apartado',
      descripcion:   a.nombre,
      monto:         Math.max(0, (a.montoObjetivo || 0) - (a.montoActual || 0)),
      icono:         a.icono ?? null,
    });
  }
  return resultado;
}
