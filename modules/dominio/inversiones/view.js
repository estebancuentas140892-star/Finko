/**
 * inversiones/view.js - HTML del dominio Inversión (J.2).
 * Puede leer S. No puede mutarlo. Sin lógica de negocio.
 */

import { miles } from '../../infra/miles.js';
import { S } from '../../core/state.js';
import { f, fechaLegible, formateadorFecha, hoy, esc as _esc } from '../../infra/utils.js';
import { emptyArt } from '../../infra/icons.js';
import { SALDO_MASCARA_CUENTA } from '../../infra/render.js';
import { ipcObservadoVigente } from '../../core/constants.js';
import { calcularRegla72 } from '../../infra/financiero.js';
import { renderSelectorCuenta } from '../../infra/cuenta-helper.js';
import {
  calcularTotalInvertido,
  ordenarInversionesPorMonto,
  proyectarInversion,
  calcularRentabilidadRealPortafolio,
  columnasPortafolio,
  momentoInversion,
  origenSugerido,
  fechaVencimientoInversion,
  rasgoTipo,
  TIPOS_INVERSION,
  entidadesInversion,
} from './logic.js';
import { htmlInversionTelefono } from './detalle.js';
import { montosOcultos } from '../../infra/privacidad.js';
import { htmlVacioCorto } from '../../ui/orientacion.js';

/** IPC observado más reciente (E.5): el descuento real de poder adquisitivo. */
const IPC_VIGENTE = ipcObservadoVigente();
const IPC_PCT     = IPC_VIGENTE.valor * 100;

/** "marzo de 2027": la etiqueta de vencimiento, sin día, que es lo que importa. */
/**
 * Un monto de Inversión, o la máscara si el ojo está cerrado (R20, ADR 106
 * D3: el ojo del encabezado llega a esta pantalla).
 * @param {number} valor
 * @returns {string}
 */
const _m = valor => (montosOcultos('inversion') ? SALDO_MASCARA_CUENTA : f(valor));

const MES_ANIO = formateadorFecha('es-CO', { month: 'long', year: 'numeric', timeZone: 'UTC' });

/** @param {string} iso 'YYYY-MM-DD' @returns {string} 'marzo de 2027'. */
function _mesAnio(iso) {
  return MES_ANIO.format(new Date(`${iso}T12:00:00Z`));
}

// ── RENDER PRINCIPAL ─────────────────────────────────────────────

/**
 * Renderiza el panel de Inversión en `#panel-inversion`.
 * No-op si el contenedor no existe.
 */
export function renderInversion() {
  const el = document.getElementById('panel-inversion');
  if (!el) return;

  const inversiones = Array.isArray(S.inversiones) ? S.inversiones : [];

  if (inversiones.length === 0) {
    el.innerHTML = window.matchMedia?.('(max-width: 1023.98px)').matches === true ? _vacioTelefono() : _renderEmptyState();
    return;
  }

  // ADR 133 D6: bajo 1024px, lo que pusiste a crecer arriba, la etapa con su
  // barra (AHO.1g: lo tuyo y lo del tiempo) y las inversiones en filas con su
  // hoja (detalle.js).
  if (inversionEnTelefono()) {
    el.innerHTML = htmlInversionTelefono(inversiones);
    return;
  }

  el.innerHTML = `
    ${_renderMomento(inversiones)}
    ${_renderLista(inversiones)}`;
}

/** Bajo 1024px Inversión se pinta con la anatomía del tablero (ADR 133 D6). */
export function inversionEnTelefono() {
  return window.matchMedia?.('(max-width: 1023.98px)').matches === true;
}

// ── EMPTY STATE ──────────────────────────────────────────────────

/**
 * Estado vacío, con la jerarquía del momento 1 (ficha 13, hallazgo N2).
 *
 * El defecto: sin fondo de emergencia y sin inversiones, el primario era
 * "+ Registrar inversión" y el consejo de abajo decía que primero asegures el
 * fondo. O sea que **la app era más prudente después de que el usuario invirtió
 * que antes**, que es justo cuando el consejo sirve, y en la misma tarjeta el
 * botón y el tip decían cosas opuestas: quien leía solo el botón hacía lo que
 * el tip desaconsejaba.
 *
 * La solución ya estaba escrita doce líneas más abajo, en `_renderAcciones()`:
 * cuando hay una inversión y falta el fondo, el primario lleva al Fondo y
 * registrar baja a secundario. Acá se aplica el mismo reparto, sin patrón
 * nuevo y sin quitarle al usuario la opción de invertir igual.
 *
 * Y el tip desaparece en los dos casos: cuando falta el fondo, el consejo **es**
 * el botón; cuando el fondo ya está, el consejo no aplica. Con él se va la
 * frase que nombraba una posición de pantalla (regla R85).
 *
 * Lee `S` sin importar el dominio Ahorro (ADN #10), igual que `_renderMomento()`.
 */
function _renderEmptyState() {
  const fondo = S.ahorro?.fondoEmergencia;
  const faltaFondo = fondo?.activo !== true;

  const acciones = faltaFondo
    ? `<a class="btn btn-primary" href="#fondo">Ir al Fondo de emergencia</a>
      <button class="btn btn-ghost btn-sm" type="button" data-action="inversion-nueva">Registrar inversión</button>`
    : '<button class="btn btn-primary inversion-vacio__registrar" data-action="inversion-nueva"><svg class="icon" aria-hidden="true"><use href="#i-plus"/></svg>Registrar una inversión</button>';

  const desc = faltaFondo
    ? 'Primero asegura tu fondo de emergencia: invierte el dinero que no vas a necesitar a corto plazo.'
    : 'CDT, fondos, acciones o cripto. Anótalos y ves cuánto le suma el tiempo a lo que pusiste.';

  // ADR 133 D6: con el fondo empezado pero sin completar, el consejo va en
  // una tarjeta aparte, debajo; sin fondo, el consejo sigue siendo el botón
  // (ADR 086 D2).
  const avisoFondo = !faltaFondo && fondo?.completado !== true
    ? `
    <p class="metas-fondo inversion-vacio__fondo"><svg class="icon" aria-hidden="true"><use href="#i-ahorro"/></svg><span class="metas-fondo__texto">Antes de invertir, conviene tener tu fondo de emergencia completo.</span> <a class="link metas-fondo__ir" href="#fondo">Ver mi fondo</a></p>`
    : '';

  return `
    <div class="empty-state">
      <div class="empty-state__icon">${emptyArt('inversion')}</div>
      <p class="empty-state__title">${faltaFondo ? 'Registra tus inversiones' : 'Lleva el registro de lo que inviertes'}</p>
      <p class="empty-state__desc">${desc}</p>
      ${acciones}
    </div>${avisoFondo}`;
}

/**
 * Inversión vacía en el teléfono (ORI.1b, ADR 215 D1): Tino siembra y la
 * línea dice por qué ir primero al Fondo; sin fondo, "Ir a mi fondo" es el
 * primario y registrar queda a la mano como secundario (la jerarquía del
 * ADR 086). Mientras el fondo no esté completo la línea se queda también al
 * volver: es la razón del botón.
 */
function _vacioTelefono() {
  const fondo = S.ahorro?.fondoEmergencia;
  const faltaFondo = fondo?.activo !== true;
  const completo = fondo?.completado === true;
  const registrar = { texto: 'Registrar una inversión', accion: 'inversion-nueva' };
  return htmlVacioCorto({
    lugar: 'inversion',
    pose: 'sembrar',
    titulo: 'Haz crecer lo que no vas a necesitar pronto',
    linea: completo
      ? 'CDT, fondos, acciones o cripto: anótalos y ves cuánto le suma el tiempo.'
      : 'Antes de invertir, conviene tener tu fondo de emergencia completo.',
    lineaFija: !completo,
    primaria: faltaFondo ? { texto: 'Ir a mi fondo', href: '#fondo', icono: 'ahorro' } : registrar,
    secundaria: faltaFondo ? { ...registrar, dom: 'ahorro' } : null,
  });
}

// ── LA TARJETA DEL MOMENTO (DIS.17) ──────────────────────────────

/**
 * DIS.17 (arquitectura O con el gráfico de N): la cabecera de la sección deja
 * de ser un total y pasa a ser **la etapa en la que está el usuario**. El total
 * invertido no enseñaba nada por sí solo: no decía de qué está hecho ni qué le
 * aporta el tiempo, que es la única razón para invertir.
 *
 * Tres piezas hacen el trabajo que antes repartían el hero, la card de
 * proyección, la lista de porcentajes, los nudges y el tip permanente:
 *
 * - **La etapa y su frase** dicen quién es el usuario hoy, y la lección cambia
 *   cuando él cambia: con una inversión se explica qué compró, con varias se
 *   explica por qué conviene repartir. Una explicación que se repite para
 *   siempre deja de educar.
 * - **El gráfico de dos columnas** compara hoy contra al vencer, con la primera
 *   partida por tipo: diversificación y rendimiento en una sola figura.
 * - **El anticipo** dice qué va a ver después, no cuánto va a ganar. Es la
 *   única forma honesta de motivar en una sección de inversión.
 *
 * Ninguna barra de progreso: una inversión no tiene meta, y ponerle una sería
 * inventársela.
 */
function _renderMomento(inversiones) {
  // La vista puede leer S (no muta). Lee el estado del fondo sin importar el
  // dominio Ahorro (regla ADN #10): solo consulta el slice de estado.
  const fondo   = S.ahorro?.fondoEmergencia;
  const momento = momentoInversion(inversiones, {
    fondoActivo:     fondo?.activo === true,
    fondoCompletado: fondo?.completado === true,
  });
  if (!momento) return '';

  const total = calcularTotalInvertido(inversiones);
  const cols  = columnasPortafolio(inversiones);

  // En el momento 1 la segunda columna se rotula con el vencimiento real de la
  // única inversión ("marzo de 2027"), que dice mucho más que "al vencer".
  const unica       = momento.numero === 1
    ? inversiones.find(i => Number(i?.monto) > 0)
    : null;
  const vencimiento = unica ? fechaVencimientoInversion(unica) : null;

  const sumaHtml = cols && cols.rendimiento > 0
    ? `<p class="inversion-momento__suma">y el tiempo le suma <strong>${_m(cols.rendimiento)}</strong> más</p>`
    : '';

  const avisoHtml = momento.aviso
    ? `<p class="inversion-momento__aviso"><strong>${_esc(momento.aviso.titulo)}.</strong> ${_esc(momento.aviso.desc)}</p>`
    : '';

  const pieHtml = cols && cols.proyectables > 0
    ? `<p class="inversion-momento__pie">Es un cálculo con la tasa y el plazo que registraste, no una promesa: confírmalo con tu entidad.</p>`
    : '';

  return `
    <article class="inversion-momento" data-dom="inversion" aria-label="Tu momento como inversionista">
      <div class="inversion-momento__cabecera">
        <span class="inversion-momento__kicker">${_esc(momento.etapa)}</span>
        <span class="inversion-momento__chip">${_esc(momento.chip)}</span>
      </div>

      <div class="inversion-momento__intro">
        <p class="inversion-momento__titulo">${_esc(momento.titulo)}</p>
        <p class="inversion-momento__frase">${_esc(momento.frase)}</p>
      </div>

      ${_renderDuo(cols, vencimiento ? _mesAnio(vencimiento) : 'al vencer', Boolean(unica))}

      <div class="inversion-momento__construido">
        <p class="inversion-momento__kicker">Lo que has construido</p>
        <p class="inversion-momento__monto">${_m(total)}</p>
        ${sumaHtml}
      </div>

      ${_renderNotaMomento(inversiones, cols, momento)}

      <div class="inversion-momento__anticipo">
        <p class="inversion-momento__kicker">${_esc(momento.anticipoKicker)}</p>
        <p class="inversion-momento__frase">${_esc(momento.anticipo)}</p>
      </div>

      ${avisoHtml}
      ${pieHtml}
      ${_renderAcciones(momento)}
    </article>`;
}

/**
 * El gráfico: dos columnas de altura comparada. La de hoy está partida por tipo
 * de inversión, así que la composición se ve sin nombrarla; la de al vencer
 * repite ese cuerpo y le añade encima lo que pone el tiempo. Ese segmento es
 * pequeño en un portafolio joven, y es honesto: invertir no es rápido, y quien
 * lo vea crecer con los años entiende el interés compuesto sin que se lo
 * expliquen.
 *
 * Sin nada proyectable (todo de retorno variable) la segunda columna no se
 * dibuja: repetir la primera fingiría una comparación que no existe.
 */
function _renderDuo(cols, etiquetaFuturo, esUnica) {
  if (!cols || cols.segmentos.length === 0) return '';

  const segs = cols.segmentos.map((s, i) => `
            <span class="inversion-momento__seg" data-seg="${Math.min(i, 4)}" style="height:${s.alto}%"></span>`).join('');

  const colFuturo = cols.altoTiempo > 0
    ? `
        <div class="inversion-momento__col" aria-hidden="true">
          <div class="inversion-momento__stack">
            <span class="inversion-momento__seg inversion-momento__seg--tiempo" style="height:${cols.altoTiempo}%"></span>${segs}
          </div>
          <span class="inversion-momento__col-lb">${_esc(etiquetaFuturo)}</span>
        </div>`
    : '';

  // La leyenda es la que lleva el dato: por eso las columnas van ocultas al
  // lector de pantalla y esta lista no.
  const leyenda = [];
  if (cols.altoTiempo > 0) leyenda.push({ seg: 'tiempo', tx: 'lo pone el tiempo' });
  if (esUnica) {
    leyenda.push({ seg: '0', tx: 'lo pusiste tú' });
  } else {
    cols.segmentos.forEach((s, i) => {
      const rasgo = rasgoTipo(s.tipo);
      leyenda.push({
        seg: String(Math.min(i, 4)),
        tx:  `${s.tipo} · ${s.pct}%${rasgo ? ` · ${rasgo}` : ''}`,
      });
    });
  }

  const leyendaHtml = leyenda.map(l => `
          <span class="inversion-momento__leg">
            <span class="inversion-momento__leg-sw" data-seg="${l.seg}" aria-hidden="true"></span>
            <span>${_esc(l.tx)}</span>
          </span>`).join('');

  return `
      <div class="inversion-momento__duo">
        <div class="inversion-momento__col" aria-hidden="true">
          <div class="inversion-momento__stack">${segs}</div>
          <span class="inversion-momento__col-lb">hoy</span>
        </div>
        ${colFuturo}
        <div class="inversion-momento__leyenda">${leyendaHtml}</div>
      </div>`;
}

/**
 * El matiz de la inflación, en palabras (E.5, el cálculo no cambia). La frase
 * de banco ("rentabilidad nominal 10,1% EA a real 4,7%") era la más difícil de
 * la app para quien está aprendiendo, y decía lo mismo.
 */
function _renderNotaMomento(inversiones, cols, momento) {
  if (!cols) return '';

  if (cols.proyectables === 0) {
    return `
      <p class="inversion-momento__nota">Agrega la tasa y el plazo de tus inversiones de plazo fijo (CDT, fondos) para ver cuánto tendrías al final.</p>`;
  }

  const partes = [];
  const real   = calcularRentabilidadRealPortafolio(inversiones, IPC_PCT);

  if (real) {
    partes.push(`Tu dinero crece ${_fmtTasa(real.tasaNominalPct)}% al año. Como los precios suben ${_fmtTasa(IPC_PCT)}%, lo que de verdad ganas es ${_fmtTasa(real.tasaRealPct)}%.`);
    // La regla del 72 solo en el momento 1: con una sola inversión duplicar es
    // una idea nueva; con varias, la nota ya dice bastante.
    if (momento.numero === 1) {
      const r72 = _fraseRegla72(real.tasaNominalPct);
      if (r72) partes.push(r72);
    }
  }

  if (cols.noProyectables > 0) {
    partes.push(cols.noProyectables === 1
      ? 'Una de tus inversiones no tiene una ganancia fija, así que no entra en ese cálculo.'
      : `${cols.noProyectables} de tus inversiones no tienen una ganancia fija, así que no entran en ese cálculo.`);
  }

  if (partes.length === 0) return '';
  return `
      <p class="inversion-momento__nota">${partes.join(' ')}</p>`;
}

/**
 * Cuánto tarda el dinero en duplicarse a esa tasa (regla del 72, ya
 * implementada en `infra/financiero.js`).
 *
 * @param {number} tasaNominalPct - Tasa EA en % (ej. 12).
 * @returns {string} '' si la tasa no da un plazo que valga la pena contar.
 */
function _fraseRegla72(tasaNominalPct) {
  if (!(tasaNominalPct > 0)) return '';
  const r = calcularRegla72(tasaNominalPct);
  if (!Number.isFinite(r.aniosExactos) || r.aniosExactos >= 100) return '';
  const anios = Math.max(1, Math.round(r.aniosExactos));
  return `Si no lo tocas, este dinero se duplica en unos ${anios} ${anios === 1 ? 'año' : 'años'}.`;
}

/**
 * La acción principal del conjunto, a lo ancho. En el momento 1, si el fondo de
 * emergencia todavía no existe, lo que la sección ofrece primero es ir al
 * fondo: registrar otra inversión sigue disponible, un peldaño más abajo.
 */
function _renderAcciones(momento) {
  const irAlFondo = momento.numero === 1 && momento.aviso?.id === 'fondo-primero';

  if (irAlFondo) {
    return `
      <div class="inversion-momento__acciones">
        <a class="inversion-momento__principal" href="#fondo">Ir al Fondo de emergencia</a>
        <button class="btn btn-ghost btn-sm inversion-momento__secundaria" type="button" data-action="inversion-nueva">
          ${_esc(momento.accion)}
        </button>
      </div>`;
  }

  return `
      <div class="inversion-momento__acciones">
        <button class="inversion-momento__principal" type="button" data-action="inversion-nueva">
          ${_esc(momento.accion)}
        </button>
      </div>`;
}

// ── LISTA DE HOLDINGS ────────────────────────────────────────────

function _renderLista(inversiones) {
  const ordenadas = ordenarInversionesPorMonto(inversiones);

  // DIS.17: el botón de registrar se fue de este encabezado. La acción principal
  // de la sección vive en la tarjeta del momento, a ancho completo, y tenerla
  // dos veces en la misma pantalla la volvía ruido (regla R1: un primario).
  return `
    <section class="inversion-lista" aria-label="Mis inversiones">
      <div class="inversion-lista__header">
        <h2 class="inversion-lista__title">Mis inversiones</h2>
      </div>
      <ul class="inversion-lista__items" role="list">
        ${ordenadas.map(_renderItem).join('')}
      </ul>
    </section>`;
}

/**
 * @param {{id:string, tipo:string, nombre:string, monto:number,
 *          tasaEA:number, plazoMeses:number, fechaInicio:string}} inv
 */
function _renderItem(inv) {
  const tasaHtml = Number(inv.tasaEA) > 0
    ? `<span class="inversion-item__chip">Crece ${_fmtTasa(inv.tasaEA)}% al año</span>`
    : '';
  const plazoHtml = Number(inv.plazoMeses) > 0
    ? `<span class="inversion-item__chip">termina en ${inv.plazoMeses} ${inv.plazoMeses === 1 ? 'mes' : 'meses'}</span>`
    : '';
  const fechaHtml = inv.fechaInicio
    ? `<span class="inversion-item__fecha">Desde ${fechaLegible(inv.fechaInicio)}</span>`
    : '';

  // Proyección al vencimiento (solo holdings con tasa + plazo). La línea nombra
  // el mes en el que pasa y separa lo que puso el usuario de lo que pone el
  // tiempo: es la primera vez que la app explica de dónde sale una ganancia.
  const proy  = proyectarInversion(inv);
  const vence = proy ? fechaVencimientoInversion(inv) : null;
  const proyHtml = proy
    ? `<p class="inversion-item__proy">
        ${vence ? `En ${_esc(_mesAnio(vence))} tendrías` : 'Al vencer tendrías'} <strong>${_m(proy.valorFuturo)}</strong>.
        De eso, <strong>${_m(proy.rendimiento)}</strong> los pone el tiempo.
      </p>`
    : '';

  return `
    <li class="list-item" data-id="${_esc(inv.id)}">
      <div class="list-item__body">
        <p class="list-item__title">${_esc(inv.nombre)}</p>
        <p class="list-item__subtitle">
          <span class="inversion-item__tipo">${_esc(inv.tipo)}</span>
          ${tasaHtml}${plazoHtml}${fechaHtml}
        </p>
        ${proyHtml}
      </div>
      <div class="list-item__action">
        <span class="list-item__value">${_m(inv.monto)}</span>
        <button class="btn btn-ghost btn-icon"
                data-action="inversion-editar"
                data-id="${_esc(inv.id)}"
                aria-label="Editar inversión ${_esc(inv.nombre)}">
          <svg class="icon" aria-hidden="true"><use href="#i-edit"/></svg>
        </button>
        <button class="btn btn-ghost btn-icon"
                data-action="inversion-eliminar"
                data-id="${_esc(inv.id)}"
                aria-label="Eliminar inversión ${_esc(inv.nombre)}">
          <svg class="icon" aria-hidden="true"><use href="#i-trash"/></svg>
        </button>
      </div>
    </li>`;
}

// ── FORMULARIO MODAL - ALTA ──────────────────────────────────────

/**
 * HTML del formulario de inversión: registra una nueva o edita una existente.
 *
 * EDIT.1: `inversion` (opcional) distingue crear de editar. Al editar se
 * prellenan tipo, nombre, monto, tasa, plazo y fecha; el origen del dinero
 * **no se vuelve a preguntar** (`_renderOrigenEditable`, solo lectura), ya que
 * se decide una sola vez al crear (ADR 053) y reabrir la pregunta permitiría
 * mover el descuento histórico de una cuenta a otra sin dejar rastro. Si la
 * inversión tiene cuenta de origen, cambiar el monto sí ajusta su saldo
 * (`_guardarInversion` en index.js).
 *
 * @param {{ fechaInicio: string, inversion?: import('../../core/state.js').Inversion|null }} opts
 *   `fechaInicio` en YYYY-MM-DD (default: hoy al crear, la propia al editar).
 * @returns {string}
 */
export function renderFormInversion({ fechaInicio, inversion = null }) {
  const opciones = TIPOS_INVERSION
    .map(t => `<option value="${_esc(t)}"${inversion?.tipo === t ? ' selected' : ''}>${_esc(t)}</option>`)
    .join('');

  const botonTexto = inversion ? 'Actualizar inversión' : 'Guardar inversión';

  return `
    <form id="form-inversion" novalidate data-preguntas="${inversion ? 'Tu inversión' : 'Nueva inversión'}"
          data-resumen-titulo="Así queda tu inversión" data-preguntas-inicio="${inversion ? 'resumen' : ''}">
      <div class="form-group" data-pregunta="¿En qué inviertes?" data-pregunta-id="tipo" data-resumen="Tipo"
           data-falta="Elige el tipo de inversión.">
        <label for="inv-tipo" class="label">Tipo de inversión</label>
        <select id="inv-tipo" name="tipo" class="input" required aria-required="true">
          ${opciones}
        </select>
      </div>

      <div class="form-group" data-pregunta="¿Cómo la reconoces?" data-pregunta-id="nombre" data-resumen="Nombre"
           data-falta="Ponle un nombre para reconocerla.">
        <label for="inv-nombre" class="label">Nombre</label>
        <input id="inv-nombre" name="nombre" class="input" type="text"
               maxlength="60" placeholder="Ej. CDT Bancolombia, ETF S&amp;P 500, Bitcoin"
               required aria-required="true" autocomplete="off" autofocus
               value="${_esc(inversion?.nombre ?? '')}" />
      </div>

      <div class="form-group" data-pregunta="¿Cuánto invertiste?" data-pregunta-id="monto" data-resumen="Monto"
           data-falta="Escribe cuánto invertiste. Por ejemplo: 1.000.000">
        <label for="inv-monto" class="label">Monto invertido</label>
        <input id="inv-monto" name="monto" class="input" type="text" placeholder="1000000"
               required aria-required="true" inputmode="numeric" data-miles autocomplete="off"
               value="${miles(inversion ? Number(inversion.monto) || '' : '')}" />
      </div>

      ${_campoEntidad(inversion?.entidad ?? '')}

      <div class="form-group" data-opcional="Tasa" data-resumen-sufijo=" % al año">
        <label for="inv-tasa" class="label">Tasa EA estimada (%) <span class="form-optional">Opcional</span></label>
        <input id="inv-tasa" name="tasaEA" class="input" type="number"
               min="0" max="100" step="0.1" placeholder="0"
               inputmode="decimal"
               value="${inversion && Number(inversion.tasaEA) > 0 ? inversion.tasaEA : ''}" />
        <p class="form-hint">Déjalo en 0 si la rentabilidad es variable (acciones, cripto).</p>
      </div>

      <div class="form-group" data-opcional="Plazo" data-resumen-sufijo=" meses">
        <label for="inv-plazo" class="label">Plazo (meses) <span class="form-optional">Opcional</span></label>
        <input id="inv-plazo" name="plazoMeses" class="input" type="number"
               min="0" step="1" placeholder="0" inputmode="numeric"
               value="${inversion && Number(inversion.plazoMeses) > 0 ? inversion.plazoMeses : ''}" />
        <p class="form-hint">Pon 0 si no tiene un plazo fijo.</p>
      </div>

      <div class="form-group" data-opcional="Fecha de inicio">
        <label for="inv-fecha" class="label">Fecha de inicio</label>
        <input id="inv-fecha" name="fechaInicio" class="input" type="date"
               value="${_esc(fechaInicio)}" required aria-required="true" />
      </div>

      ${(() => {
        const origen = inversion ? _renderOrigenEditable(inversion) : _renderOrigen(fechaInicio);
        return origen ? `<div data-opcional="De qué cuenta salió">${origen}</div>` : '';
      })()}

      <div class="modal__footer modal__footer--principal">
        <button type="button" class="btn btn-ghost" data-action="modal-close">Cancelar</button>
        <button type="submit" class="btn btn-primary">${botonTexto}</button>
      </div>
    </form>`;
}

/**
 * Nota de solo lectura del origen del dinero al editar (EDIT.1). Ver el
 * porqué de no reabrir la pregunta en `renderFormInversion`.
 * @param {import('../../core/state.js').Inversion} inversion
 * @returns {string} '' si la inversión no tiene cuenta de origen.
 */
function _renderOrigenEditable(inversion) {
  if (!inversion.cuentaId) return '';
  const cuenta = (S.cuentas ?? []).find(c => c.id === inversion.cuentaId);
  return `
      <p class="form-hint">Este dinero salió de <strong>${_esc(cuenta?.nombre ?? 'una cuenta')}</strong>. Si cambias el monto, Finko ajusta el saldo de esa cuenta.</p>`;
}

/**
 * La pregunta del origen del dinero (INV.1, [ADR 053](../../../docs/DECISIONS/053-invariante-de-patrimonio.md)).
 *
 * Hasta INV.1 el dominio Inversión no tocaba cuentas mientras `analisis` daba por
 * hecho que sí: comprar un CDT con saldo de una cuenta registrada sumaba el mismo
 * dinero dos veces al patrimonio, en la cuenta y en la inversión, de forma
 * permanente y silenciosa. Esta pregunta es donde se cierra ese hueco, y va en la
 * **captura** y no en el análisis: la app no puede deducir la respuesta y
 * cambiarla después sería inventarla.
 *
 * **Dos ramas explícitas, no una casilla.** No hay default seguro: descontar de
 * más borra dinero real y descontar de menos infla el patrimonio, así que el
 * usuario elige. Lo que sí se puede es sugerir, y la sugerencia sale de la fecha
 * de inicio que el formulario ya pide (`origenSugerido()`): así la pregunta nueva
 * se vive como una confirmación y no como un campo más.
 *
 * **Sin cuentas activas no se pregunta.** La rama "salió de una de mis cuentas"
 * no existiría, y ofrecer una sola opción es ruido: el `origen` llega ausente y
 * `validarOrigenInversion()` lo trata como preexistente, que es la rama que no
 * mueve dinero.
 *
 * Reusa los chips de fecha de Gastos (ADR 042 D1, `.fecha-chips` + `.chip-fecha`)
 * y su bloque revelable: es el mismo patrón de "dos atajos y una sección que
 * aparece con uno de ellos", así que no hace falta CSS nuevo. El cableado del
 * revelado vive en `index.js`.
 *
 * @param {string} fechaInicio YYYY-MM-DD prellenado en el formulario.
 * @returns {string} '' si el usuario no tiene ninguna cuenta activa.
 */
function _renderOrigen(fechaInicio) {
  const activas = (S.cuentas ?? []).filter(c => c.activa !== false);
  if (activas.length === 0) return '';

  const sugerido  = origenSugerido(fechaInicio, hoy());
  const esCuenta  = sugerido === 'cuenta';
  const cuentaHtml = renderSelectorCuenta(activas, {
    label: '¿De qué cuenta salió?',
  });

  return `
      <div class="form-group">
        <span class="label" id="inv-origen-label">¿De dónde sale este dinero?</span>
        <div class="fecha-chips" role="radiogroup" aria-labelledby="inv-origen-label">
          <label class="chip-fecha">
            <input type="radio" name="origen" class="chip-cat__radio" value="cuenta"${esCuenta ? ' checked' : ''} />
            Salió de mi cuenta
          </label>
          <label class="chip-fecha">
            <input type="radio" name="origen" class="chip-cat__radio" value="preexistente"${esCuenta ? '' : ' checked'} />
            Ya la tenía
          </label>
        </div>
        <p class="form-hint">Si salió de una cuenta tuya, Finko le descuenta ese dinero: ya no está disponible, está invertido. Si ya la tenías (o el dinero vino de otra parte), los saldos no se tocan.</p>
      </div>

      <div class="fecha-otra" id="inv-origen-cuenta"${esCuenta ? '' : ' hidden'}>
        ${cuentaHtml}
      </div>`;
}

// ── HELPERS ──────────────────────────────────────────────────────

/**
 * Formatea una tasa a máximo 2 decimales, suprimiendo el ".0" cuando es entera
 * y usando coma decimal. 12 → "12", 12.5 → "12,5", 7.2816 → "7,28".
 */
function _fmtTasa(n) {
  const num = Math.round((Number(n) || 0) * 100) / 100;
  const entero = Math.abs(num - Math.round(num)) < 0.005;
  return entero ? String(Math.round(num)) : num.toString().replace('.', ',');
}

/**
 * "¿Dónde la tienes?" (MK.3b, ADR 172 D5): bancos y billeteras, y aparte las
 * plataformas de inversión. Opcional; en el teléfono va en "Agrega si
 * quieres" y es el desplegable de Finko.
 * @param {string} actual - el id guardado, o ''.
 * @returns {string}
 */
function _campoEntidad(actual) {
  const entidades = entidadesInversion();
  const opcion = (e) => `<option value="${_esc(e.id)}"${e.id === actual ? ' selected' : ''}>${_esc(e.nombre)}</option>`;
  return `
      <div class="form-group" data-opcional="Dónde la tienes" data-resumen="Dónde la tienes">
        <label for="inv-entidad" class="label">¿Dónde la tienes? <span class="form-optional">Opcional</span></label>
        <select id="inv-entidad" name="entidad" class="input">
          <option value=""${actual ? '' : ' selected'}>Sin elegir</option>
          <optgroup label="Bancos y billeteras">${entidades.filter(e => e.grupo === 'banco').map(opcion).join('')}</optgroup>
          <optgroup label="Plataformas de inversión">${entidades.filter(e => e.grupo === 'plataforma').map(opcion).join('')}</optgroup>
        </select>
        <p class="form-hint">El banco o la plataforma donde está. Finko no recomienda ninguna.</p>
      </div>`;
}
