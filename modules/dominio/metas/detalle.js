/**
 * metas/detalle.js - la fila de una meta en el teléfono y su hoja (ADR 133 D5).
 *
 * El tablero "rediseño2" lleva cada meta a una fila compacta: su silueta (que
 * se llena con lo reunido), lo reunido de su objetivo, la fecha, la barra y
 * cuántos aportes faltan; a la derecha un círculo "+" que abre el aporte.
 * Tocar la fila abre esta hoja con lo que la tarjeta del arco decía: la
 * silueta grande, lo reunido y el porcentaje, la fecha, el plan y lo que
 * falta, "Aportar", "Editar" y "Eliminar". Desde 1024px sigue la tarjeta
 * (DIS.14).
 *
 * También viven acá la forma de la silueta y el ícono de una meta, que la
 * tarjeta de `view.js` comparte (antes eran privados de esa vista).
 *
 * Las acciones de la hoja viajan por `registrar-abrir`: cierra la hoja y
 * recién ahí abre el aporte, el formulario o la confirmación.
 *
 * Puede leer S. No puede mutarlo.
 */

import { S } from '../../core/state.js';
import { f, fechaLegible, hoy, esc as _esc } from '../../infra/utils.js';
import { iconoCategoria } from '../../infra/icons.js';
import { siluetaMeta } from '../../infra/svg.js';
import { diasHastaFecha } from '../../infra/bolsas.js';
import { SALDO_MASCARA_CUENTA } from '../../infra/render.js';
import { CATEGORIA_META_ICONO, CATEGORIA_META_SILUETA } from '../../core/constants.js';
import { calcularProgreso, calcularAhorroPorPeriodo, frecuenciaPrincipalIngresos, fechaMetaAlcanzada } from './logic.js';
import { montosOcultos } from '../../infra/privacidad.js';
import { lugarGuardado } from '../../infra/guardado-en.js';

const _icono = (id) => `<svg class="icon" aria-hidden="true"><use href="#${id}"/></svg>`;
const _DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];

/** "miércoles 30 de dic": el día de la semana y la fecha de la app. */
function _conDia(iso) {
  const d = String(iso ?? '').slice(0, 10);
  const fecha = fechaLegible(d);
  if (!fecha) return '';
  const [a, mm, dd] = d.split('-').map(Number);
  return `${_DIAS[new Date(a, mm - 1, dd).getDay()]} ${fecha}`;
}

/**
 * Cuánto falta para la fecha de una meta, como lo dice la siguiente meta
 * (AHO.1b, ADR 212 D3): "En 27 días", "Mañana", "Hoy" o "La fecha ya pasó".
 *
 * @param {number|null} dias - de `diasHastaFecha()`.
 * @returns {string} '' sin fecha.
 */
export function cuandoMeta(dias) {
  if (dias === null || dias === undefined || Number.isNaN(dias)) return '';
  if (dias < 0) return 'La fecha ya pasó';
  if (dias === 0) return 'Hoy';
  if (dias === 1) return 'Mañana';
  return `En ${dias} días`;
}

/**
 * Forma de la silueta de una meta, o `null` si le toca conservar su ícono:
 * sin categoría, o 'Otra' con un ícono elegido a mano (DIS.14).
 * @param {import('../../core/state.js').Meta} meta
 * @returns {string|null} clave de `SILUETAS`.
 */
export function formaSilueta(meta) {
  if (!meta?.categoria) return null;
  if (meta.categoria === 'Otra' && meta.icono) return null;
  return CATEGORIA_META_SILUETA[meta.categoria] ?? null;
}

/**
 * Ícono de una meta (ID.3, CAT.2b): con categoría predefinida, el glifo del
 * sprite; con 'Otra' o sin categoría, lo que haya en `meta.icono` (un id del
 * sprite o un emoji heredado); sin nada, la caja c-otros o la diana i-metas.
 *
 * @param {import('../../core/state.js').Meta} meta
 * @param {string} [cls='icon icon--sm'] clase del `<svg>` del sprite.
 * @returns {string}
 */
export function iconoMeta(meta, cls = 'icon icon--sm') {
  if (meta.categoria && meta.categoria !== 'Otra') {
    const simbolo = CATEGORIA_META_ICONO[meta.categoria];
    if (simbolo) return iconoCategoria(simbolo, cls);
  }
  if (meta.icono) {
    return /^[a-z]-/.test(meta.icono)
      ? iconoCategoria(meta.icono, cls)
      : _esc(meta.icono);
  }
  return iconoCategoria(meta.categoria === 'Otra' ? 'c-otros' : 'i-metas', cls);
}

/**
 * La figura de la teja: la silueta llena con lo reunido, o el ícono. La clave
 * del `clipPath` lleva un prefijo propio: la tarjeta de escritorio usa el id
 * a secas y dos siluetas con la misma clave se recortan con la figura
 * equivocada. El estante de Todo la usa también (AHO.1a, ADR 212 D2).
 *
 * @param {import('../../core/state.js').Meta} meta
 * @param {number} porcentaje
 * @param {string} prefijo
 * @returns {string} HTML.
 */
export function figuraMeta(meta, porcentaje, prefijo) {
  const forma = formaSilueta(meta);
  return forma
    ? siluetaMeta(porcentaje, { forma, clave: `${prefijo}-${meta.id}`, decorativa: true })
    : iconoMeta(meta, 'icon');
}

/**
 * El plan dicho en una línea: "Faltan 2 aportes de $945.000, uno al mes",
 * "Falta 1 aporte de $300.000" o, en cero, "Tu primer aporte arranca el
 * camino: $700.000".
 */
export function planMeta(ahorro, enCero, m) {
  if (!ahorro) return '';
  const monto = m(ahorro.montoPorPeriodo);
  if (enCero) return `Tu primer aporte arranca el camino: ${monto}`;
  return ahorro.numPeriodos === 1
    ? `Falta 1 aporte de ${monto}`
    : `Faltan ${ahorro.numPeriodos} aportes de ${monto}, uno ${_esc(ahorro.etiqueta)}`;
}

/**
 * La fila de una meta en el teléfono (AHO.1b, ADR 212 D3). La fila entera
 * abre su hoja (`meta-detalle`); el círculo de la derecha aporta. Dice el
 * porcentaje con lo reunido de cuánto y, debajo, la fecha con su plan ("30 de
 * abr · 10 aportes de $266.000"); sin fecha, "Ponle fecha", que abre el
 * editar. La cumplida dice cuándo se logró y lo reunido a la derecha, sin
 * círculo.
 *
 * @param {import('../../core/state.js').Meta} meta
 * @param {string} frecuencia frecuencia de ingresos (MT.4).
 * @param {boolean} oculto `S.config.ocultarSaldo` (R20).
 * @returns {string}
 */
export function htmlFilaMeta(meta, frecuencia, oculto) {
  const id     = _esc(meta.id);
  const nombre = _esc(meta.nombre ?? 'Meta');
  const m      = (n) => (oculto ? SALDO_MASCARA_CUENTA : f(n));
  const nw     = (n) => `<span class="nw">${m(n)}</span>`;
  const { porcentaje, faltante, completada } = calcularProgreso(meta);
  const cumplida  = meta.completada === true || completada;
  const acumulado = Number(meta.montoActual) || 0;
  const objetivo  = Number(meta.montoObjetivo) || 0;

  let lineas;
  let derecha;
  if (cumplida) {
    const lograda = fechaLegible(fechaMetaAlcanzada(meta) ?? '');
    lineas = `<p class="meta-linea__dato">${lograda ? `Lograda el ${lograda}` : 'Meta lograda'}</p>`;
    derecha = `<span class="meta-linea__monto">${m(acumulado)}</span>`;
  } else {
    lineas = `<p class="meta-linea__dato"><strong>${porcentaje}%</strong> · ${nw(acumulado)} de ${nw(objetivo)}</p>`;
    const fecha = fechaLegible(meta.fechaLimite ?? '');
    if (fecha) {
      const ahorro = calcularAhorroPorPeriodo(meta, frecuencia);
      const plan = !ahorro ? `te faltan ${m(faltante)}`
        : ahorro.numPeriodos === 1 ? `1 aporte de&nbsp;${m(ahorro.montoPorPeriodo)}`
          : `${ahorro.numPeriodos} aportes de&nbsp;${m(ahorro.montoPorPeriodo)}`;
      lineas += `<p class="meta-linea__plan">${fecha} · ${plan}</p>`;
    } else {
      lineas += `<p class="meta-linea__plan"><button type="button" class="meta-linea__fecha" data-action="editar-meta" data-id="${id}"
              aria-label="Ponle fecha a ${nombre}">Ponle fecha</button></p>`;
    }
    derecha = `
      <button type="button" class="bolsa-circulo bolsa-circulo--metas" data-action="abonar-meta" data-id="${id}"
              aria-label="Aportar a ${nombre}">${_icono('i-plus')}</button>`;
  }

  return `
    <article class="meta-linea list-item--detalle${cumplida ? ' meta-linea--cumplida' : ''}" data-id="${id}" data-dom="metas">
      <button type="button" class="list-item__detalle" data-action="meta-detalle" data-id="${id}"
              aria-label="Ver detalle: ${nombre}"></button>
      <span class="meta-linea__teja" aria-hidden="true">${figuraMeta(meta, cumplida ? 100 : porcentaje, 'fila')}</span>
      <div class="meta-linea__info">
        <p class="meta-linea__nombre">${nombre}</p>
        ${lineas}
      </div>${derecha}
    </article>`;
}

/**
 * La siguiente meta, en grande (AHO.1b, ADR 212 D3): la de plazo más
 * cercano encabeza "Con plazo" con su silueta de 92 sobre la tabla, el
 * porcentaje, cuánto falta para la fecha, lo que te falta, lo reunido de
 * cuánto, la fecha entera, el plan y "Aportar" con la cuota. La tarjeta
 * entera abre su hoja; el botón aporta.
 *
 * @param {import('../../core/state.js').Meta} meta - con fecha límite.
 * @param {string} frecuencia frecuencia de ingresos (MT.4).
 * @param {boolean} oculto `S.config.ocultarSaldo` (R20).
 * @param {string} [hoyISO=hoy()]
 * @returns {string}
 */
export function htmlSiguienteMeta(meta, frecuencia, oculto, hoyISO = hoy()) {
  const id     = _esc(meta.id);
  const nombre = _esc(meta.nombre ?? 'Meta');
  const m      = (n) => (oculto ? SALDO_MASCARA_CUENTA : f(n));
  const nw     = (n) => `<span class="nw">${m(n)}</span>`;
  const { porcentaje, faltante } = calcularProgreso(meta);
  const acumulado = Number(meta.montoActual) || 0;
  const objetivo  = Number(meta.montoObjetivo) || 0;
  const cuando    = cuandoMeta(diasHastaFecha(meta.fechaLimite, hoyISO));
  const dia       = _conDia(meta.fechaLimite);
  const ahorro    = calcularAhorroPorPeriodo(meta, frecuencia);

  const plan = !ahorro ? '' : `
      <p class="meta-sig__plan">${_icono('i-refresh')}<span>${ahorro.numPeriodos === 1
    ? `<b>1 aporte de ${m(ahorro.montoPorPeriodo)}</b>`
    : `<b>${ahorro.numPeriodos} aportes de ${m(ahorro.montoPorPeriodo)}</b>, uno ${_esc(ahorro.etiqueta)}`}</span></p>`;
  const aportar = ahorro && !oculto ? `Aportar ${f(ahorro.montoPorPeriodo)}` : 'Aportar';

  return `
    <article class="meta-sig list-item--detalle" data-id="${id}" data-dom="metas">
      <button type="button" class="list-item__detalle" data-action="meta-detalle" data-id="${id}"
              aria-label="Ver detalle: ${nombre}"></button>
      <div class="meta-sig__hd">
        <div class="meta-sig__fig">
          <span class="meta-sig__sil" aria-hidden="true">${figuraMeta(meta, porcentaje, 'sig')}</span>
          <span class="meta-sig__tabla" aria-hidden="true"></span>
          <span class="meta-sig__pct">${porcentaje}%</span>
        </div>
        <div class="meta-sig__tx">
          ${cuando ? `<p class="meta-sig__cuando">${cuando}</p>` : ''}
          <p class="meta-sig__nombre">${nombre}</p>
          <p class="meta-sig__falta"><span class="meta-sig__k">Te faltan</span>${m(faltante)}</p>
          <p class="meta-sig__linea">Reuniste ${nw(acumulado)} de ${nw(objetivo)}</p>
          ${dia ? `<p class="meta-sig__linea">Para el ${dia}</p>` : ''}
        </div>
      </div>${plan}
      <button type="button" class="meta-sig__aportar" data-action="abonar-meta" data-id="${id}"
              aria-label="Aportar a ${nombre}">${_icono('i-plus')}${aportar}</button>
    </article>`;
}

/**
 * HTML de la hoja de una meta. El título lleva el id que nombra a la hoja
 * (`#modal-detalle-fila`, `aria-labelledby`).
 *
 * @param {import('../../core/state.js').Meta} meta
 * @returns {string}
 */
export function htmlDetalleMeta(meta) {
  const oculto = montosOcultos('metas');
  const m      = (n) => (oculto ? SALDO_MASCARA_CUENTA : f(n));
  const id     = _esc(meta.id);
  const nombre = _esc(meta.nombre ?? 'Meta');
  const { porcentaje, faltante, completada } = calcularProgreso(meta);
  const cumplida  = meta.completada === true || completada;
  const acumulado = Number(meta.montoActual) || 0;
  const ahorro    = cumplida ? null : calcularAhorroPorPeriodo(meta, frecuenciaPrincipalIngresos(S.ingresos));
  const dias      = diasHastaFecha(meta.fechaLimite, hoy());

  const sub = ['Meta', meta.categoria && meta.categoria !== 'Otra' ? _esc(meta.categoria) : ''].filter(Boolean).join(' · ');
  const fecha = !meta.fechaLimite
    ? 'Sin fecha'
    : dias === null || dias < 0 ? fechaLegible(meta.fechaLimite)
      : dias === 0 ? `${fechaLegible(meta.fechaLimite)} · hoy`
        : `${fechaLegible(meta.fechaLimite)} · en ${dias} ${dias === 1 ? 'día' : 'días'}`;
  // AH.9 (ADR 174 D3): "Guardado en Nequi, bolsillo Viaje".
  const lugar = lugarGuardado(meta.guardadoEn, S.cuentas);
  const datos = [...(cumplida
    ? [['Fecha de la meta', fecha], ['Reuniste', m(acumulado)]]
    : [
      ['Fecha de la meta', fecha],
      ['Para llegar', ahorro
        ? (ahorro.numPeriodos === 1 ? `1 aporte de ${m(ahorro.montoPorPeriodo)}` : `${ahorro.numPeriodos} aportes de ${m(ahorro.montoPorPeriodo)}, uno ${_esc(ahorro.etiqueta)}`)
        : 'Ponle fecha y Finko calcula cuánto guardar'],
      ['Te faltan', m(faltante)],
    ]), ...(lugar ? [['Guardado en', _esc(lugar)]] : [])].map(([k, v]) => `
      <div class="detalle-gasto__dato"><dt>${k}</dt><dd>${v}</dd></div>`).join('');

  const boton = (accion, etiqueta, clase) => `
        <button type="button" class="${clase} detalle-fila__accion" data-dom="metas"
                data-action="registrar-abrir" data-target-action="${accion}" data-id="${id}">${etiqueta}</button>`;
  const aportar = cumplida ? '' : boton('abonar-meta',
    `${_icono('i-plus')}${ahorro && !oculto ? `Aportar ${f(ahorro.montoPorPeriodo)}` : 'Aportar'}`, 'btn-dominio btn-dominio--bloque');

  return `
    <div class="detalle-fila__cabeza">
      <div class="detalle-fila__icono meta-linea__teja" aria-hidden="true">${iconoMeta(meta, 'icon')}</div>
      <div class="detalle-fila__textos">
        <h2 class="detalle-fila__titulo" id="detalle-fila-titulo">${nombre}</h2>
        <p class="detalle-fila__sub">${sub}</p>
      </div>
    </div>
    <div class="detalle-meta__cifra">
      <span class="detalle-meta__silueta" aria-hidden="true">${figuraMeta(meta, cumplida ? 100 : porcentaje, 'hoja')}</span>
      <div>
        <p class="detalle-fila__monto">${m(acumulado)}</p>
        <p class="detalle-meta__de">${cumplida ? 'Meta cumplida' : `de ${m(Number(meta.montoObjetivo) || 0)} · <strong>${porcentaje}%</strong>`}</p>
      </div>
    </div>
    <span class="meta-linea__barra detalle-meta__barra" aria-hidden="true"><span style="width:${cumplida ? 100 : porcentaje}%"></span></span>
    <dl class="detalle-gasto__datos">${datos}
    </dl>
    <div class="detalle-fila__acciones detalle-compromiso__acciones">${aportar}${boton('editar-meta', `${_icono('i-edit')}Editar la meta`, 'btn btn-secondary')}
    </div>
    <div class="detalle-fila__peligro">${boton('eliminar-meta', `${_icono('i-trash')}Eliminar esta meta`, 'btn btn-ghost detalle-fila__accion--peligro')}
      <p class="detalle-gasto__al-borrar">Te pediremos confirmar.</p>
    </div>`;
}
