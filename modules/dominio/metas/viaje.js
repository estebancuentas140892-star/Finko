/**
 * metas/viaje.js - la meta de un viaje: una ruta con un avión (ADR 369).
 *
 * El avión empieza en 0, avanza con cada aporte y llega al otro punto cuando
 * la meta se completa. Solo en el teléfono y solo en las metas cuya figura es
 * el avión; las demás conservan su silueta (DIS.19).
 *
 * La ruta es decorativa: el porcentaje y las cifras van escritos al lado.
 * Puras: reciben la meta y devuelven HTML.
 */

import { f, fechaLegible, hoy, esc as _esc } from '../../infra/utils.js';
import { SILUETAS } from '../../infra/svg.js';
import { diasHastaFecha } from '../../infra/bolsas.js';
import { SALDO_MASCARA_CUENTA } from '../../infra/render.js';
import { calcularProgreso, calcularAhorroPorPeriodo } from './logic.js';

/** Lo que espera el avión para salir y lo que tarda (ms), igual que en viaje.css. */
const _ESPERA = 350;
const _VUELO = 1000;

/**
 * La ruta: de un punto a otro, lo volado lleno y lo que falta punteado.
 *
 * @param {{ porcentaje: number, desde?: number, pasado?: number, clase?: string }} d
 *   `desde`: dónde estaba el avión, si acaba de moverse; `pasado`: ms desde
 *   que se movió, para que otra pintada siga el vuelo en vez de repetirlo.
 * @returns {string} HTML decorativo.
 */
export function rutaViaje({ porcentaje, desde = porcentaje, pasado = 0, clase = '' }) {
  const p = Math.max(0, Math.min(100, Number(porcentaje) || 0));
  const vuela = desde !== p && pasado < _ESPERA + _VUELO;
  const estilo = vuela ? `--p:${p};--desde:${desde};--espera:${Math.round(_ESPERA - pasado)}ms` : `--p:${p}`;
  return `<span class="ruta-viaje${clase ? ` ${clase}` : ''}${p >= 100 ? ' ruta-viaje--llego' : ''}${vuela ? ' ruta-viaje--vuela' : ''}" style="${estilo}" aria-hidden="true">`
    + '<span class="ruta-viaje__falta"></span><span class="ruta-viaje__hecho"></span>'
    + '<span class="ruta-viaje__punto ruta-viaje__punto--sale"></span><span class="ruta-viaje__punto ruta-viaje__punto--llega"></span>'
    + `<svg class="ruta-viaje__avion" viewBox="0 0 24 24" focusable="false"><path d="${SILUETAS.avion}"/></svg></span>`;
}

/**
 * La tarjeta de un viaje: la ruta arriba, con lo que llevas y lo que
 * necesitas, y abajo lo que falta, la fecha y "Aportar". Completa y sin usar,
 * dice "¡Llegaste!" y ofrece "Ya la usé".
 *
 * @param {import('../../core/state.js').Meta} meta
 * @param {{ frecuencia: string, oculto?: boolean, vuelo?: { desde?: number, pasado?: number }, hoyISO?: string, cuando: (dias: number|null) => string }} d
 *   `cuando`: `cuandoMeta()` de detalle.js.
 * @returns {string}
 */
export function htmlTarjetaViaje(meta, { frecuencia, oculto = false, vuelo = {}, hoyISO = hoy(), cuando }) {
  const id     = _esc(meta.id);
  const nombre = _esc(meta.nombre || 'Meta');
  const m      = (n) => (oculto ? SALDO_MASCARA_CUENTA : f(n));
  const { porcentaje, faltante, completada } = calcularProgreso(meta);
  const llego  = meta.completada === true || completada;
  const avance = llego ? 100 : porcentaje;
  const ahorro = llego ? null : calcularAhorroPorPeriodo(meta, frecuencia);
  const falta  = cuando(diasHastaFecha(meta.fechaLimite, hoyISO));
  const fecha  = fechaLegible(meta.fechaLimite ?? '');
  const plan   = !ahorro ? '' : `<p class="viaje__plan">${ahorro.numPeriodos === 1
    ? 'Con 1 aporte llegas' : `${ahorro.numPeriodos} aportes, uno ${_esc(ahorro.etiqueta)}`}</p>`;

  const pie = llego ? `
        <p class="viaje__plan">Ya reuniste todo para tu viaje</p>
        <button type="button" class="meta-sig__aportar" data-action="usar-meta" data-id="${id}"
                aria-label="Ya usé ${nombre}">Ya la usé</button>` : `
        <div class="viaje__datos">
          <p><span class="viaje__k">Te faltan</span><b class="viaje__falta">${m(faltante)}</b></p>
          ${fecha ? `<p><span class="viaje__k">${falta}</span><b>${fecha}</b></p>` : ''}
        </div>
        <button type="button" class="meta-sig__aportar" data-action="abonar-meta" data-id="${id}"
                aria-label="Aportar a ${nombre}"><svg class="icon" aria-hidden="true"><use href="#i-plus"/></svg>${ahorro && !oculto ? `Aportar ${f(ahorro.montoPorPeriodo)}` : 'Aportar'}</button>${plan}`;

  return `
    <article class="meta-sig meta-sig--viaje list-item--detalle" data-id="${id}" data-dom="metas">
      <button type="button" class="list-item__detalle" data-action="meta-detalle" data-id="${id}"
              aria-label="Ver detalle: ${nombre}"></button>
      <div class="viaje__cielo">
        <div class="viaje__cab"><p class="viaje__nombre">${nombre}</p><p class="viaje__pct">${llego ? '¡Llegaste!' : `${porcentaje}%`}</p></div>
        ${rutaViaje({ porcentaje: avance, ...vuelo })}
        <div class="viaje__datos">
          <p><span class="viaje__k">Llevas</span><b>${m(Number(meta.montoActual) || 0)}</b></p>
          <p><span class="viaje__k">Necesitas</span><b>${m(Number(meta.montoObjetivo) || 0)}</b></p>
        </div>
      </div>
      <div class="viaje__pie">${pie}
      </div>
    </article>`;
}
