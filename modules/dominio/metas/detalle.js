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
import { CATEGORIA_META_ICONO, CATEGORIA_META_SILUETA, SUBCATEGORIAS_META } from '../../core/constants.js';
import { hijoPorId } from '../../infra/taxonomia.js';
import { htmlTinoSol } from '../../infra/ilustraciones.js';
import { htmlFacturaSello } from '../../ui/factura.js';
import { htmlFilaPapel, fechaPapel } from '../../ui/papel.js';
import { calcularProgreso, calcularAhorroPorPeriodo, frecuenciaPrincipalIngresos, fechaMetaAlcanzada } from './logic.js';
import { montosOcultos } from '../../infra/privacidad.js';
import { cuentaDeGuardado } from '../../infra/guardado-en.js';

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

/** "Miércoles 30 de diciembre", con el año solo si no es este; nunca "Hoy". */
const _fechaLarga = (iso, hoyISO) => fechaPapel(iso, `${String(hoyISO).slice(0, 4)}-00-00`);
const _MES_CORTO = ['ENE', 'FEB', 'MAR', 'ABR', 'MAY', 'JUN', 'JUL', 'AGO', 'SEP', 'OCT', 'NOV', 'DIC'];

/**
 * Los aportes de la libreta (AHO.1c, ADR 212 D5): del más nuevo al más viejo,
 * cada uno con el saldo que dejó, y al final "Antes", lo que la meta ya tenía
 * cuando empezó a anotar aportes (lo anterior a la v50, o lo que se puso al
 * crearla). Puro: recibe la meta y los nombres de las cuentas.
 *
 * @param {import('../../core/state.js').Meta} meta
 * @param {Map<string, string>} [cuentas] id → nombre.
 * @returns {{ filas: { fecha: string, monto: number, desde: string|null, distribucion: boolean, saldo: number }[], antes: number }}
 */
export function libretaMeta(meta, cuentas = new Map()) {
  const aportes = (Array.isArray(meta?.aportes) ? meta.aportes : [])
    .filter(a => a && /^\d{4}-\d{2}-\d{2}/.test(String(a.fecha ?? '')) && Number(a.monto) > 0)
    .map((a, i) => ({ a, i }))
    .sort((x, y) => (String(y.a.fecha).slice(0, 10).localeCompare(String(x.a.fecha).slice(0, 10))) || (y.i - x.i))
    .map(({ a }) => a);
  let saldo = Math.max(0, Number(meta?.montoActual) || 0);
  const filas = aportes.map((a) => {
    const fila = {
      fecha: String(a.fecha).slice(0, 10),
      monto: Number(a.monto),
      desde: a.cuentaId ? (cuentas.get(a.cuentaId) ?? null) : null,
      distribucion: a.origen === 'distribucion',
      saldo,
    };
    saldo -= Number(a.monto);
    return fila;
  });
  return { filas, antes: Math.max(0, saldo) };
}

/** Un renglón de la libreta que se toca: abre el editar de la meta. */
function _renglonMeta(id, contenido, etiqueta, clase = '') {
  return `<button type="button" class="papel__l papel__fila${clase}" data-dom="metas"
                data-action="registrar-abrir" data-target-action="editar-meta" data-id="${id}"
                aria-label="${_esc(etiqueta)}">${contenido}</button>`;
}

/**
 * La ficha de una meta es su libreta (AHO.1c, ADR 212 D5 y D6). El papel con
 * lomo morado y el sello "META": la silueta de 96 con lo reunido y el
 * porcentaje; los renglones que se tocan para cambiarlos (Necesitas, Para el,
 * Guardado en, Es para) y el plan, que no se toca; la perforación y "Tus
 * aportes", cada uno con su día, de dónde salió y el saldo que dejó, y al
 * final "Antes". Abajo, "Toca un renglón para cambiarlo." y "Aportar". La
 * lograda: Tino arriba, la silueta llena en verde, el sello "LOGRADA" con su
 * fecha y "Necesitabas" en verde; sin plan ni "Aportar". Antes (ADR 133 D5),
 * una tabla con "Editar la meta" y "Eliminar esta meta".
 *
 * El título lleva el id que nombra a la hoja (`#modal-detalle-fila`).
 *
 * @param {import('../../core/state.js').Meta} meta
 * @param {string} [hoyISO=hoy()]
 * @returns {string}
 */
export function htmlDetalleMeta(meta, hoyISO = hoy()) {
  const oculto = montosOcultos('metas');
  const m      = (n) => (oculto ? SALDO_MASCARA_CUENTA : f(n));
  const id     = _esc(meta.id);
  const nombre = String(meta.nombre ?? 'Meta');
  const { porcentaje, faltante, completada } = calcularProgreso(meta);
  const cumplida  = meta.completada === true || completada;
  const acumulado = Number(meta.montoActual) || 0;
  const objetivo  = Number(meta.montoObjetivo) || 0;
  const ahorro    = cumplida ? null : calcularAhorroPorPeriodo(meta, frecuenciaPrincipalIngresos(S.ingresos));
  const corte     = (c) => `<div class="papel__corte papel__corte--${c}" aria-hidden="true"></div>`;
  const cuentas   = new Map((S.cuentas ?? []).map(c => [c.id, c.nombre]));
  const lograda   = cumplida ? fechaMetaAlcanzada(meta) : null;

  // Lo reunido, con la silueta.
  const lectura = cumplida
    ? (lograda ? _esc(_fechaLarga(lograda, hoyISO)) : 'Lograste tu meta')
    : `<b>${porcentaje}%</b> de tu meta`;
  const cabeza = `
          <div class="libreta__hero">
            <span class="libreta__sil" aria-hidden="true">${figuraMeta(meta, cumplida ? 100 : porcentaje, 'lib')}</span>
            <div class="libreta__hero-tx">
              <p class="libreta__eyb">Reuniste</p>
              <p class="libreta__cifra">${_esc(m(acumulado))}</p>
              <p class="libreta__lee">${lectura}</p>
            </div>
          </div>${cumplida && lograda ? `
          <div class="libreta__sellito" aria-hidden="true">Lograda<small>${Number(lograda.slice(8, 10))} ${_MES_CORTO[Number(lograda.slice(5, 7)) - 1]} ${lograda.slice(0, 4)}</small></div>` : ''}`;

  // Los renglones.
  const renglones = [];
  const agrega = [];
  renglones.push(_renglonMeta(id, htmlFilaPapel({ icono: 'i-metas', rotulo: cumplida ? 'Necesitabas' : 'Necesitas', valor: m(objetivo), chev: true }),
    `${cumplida ? 'Necesitabas' : 'Necesitas'} ${oculto ? 'un monto oculto' : f(objetivo)}. Cambiar`, cumplida ? ' libreta__ren--ok' : ''));
  if (!cumplida) {
    const fecha = _fechaLarga(meta.fechaLimite ?? '', hoyISO);
    if (fecha) {
      const cuando = cuandoMeta(diasHastaFecha(meta.fechaLimite, hoyISO));
      renglones.push(_renglonMeta(id, htmlFilaPapel({ icono: 'i-agenda', rotulo: 'Para el', valor: fecha, sub: cuando, chev: true }),
        `Para el ${fecha}${cuando ? `, ${cuando.toLowerCase()}` : ''}. Cambiar`, cuando === 'La fecha ya pasó' ? ' papel__fila--alerta' : ''));
      if (ahorro) {
        const valor = ahorro.numPeriodos === 1 ? `1 aporte de ${m(ahorro.montoPorPeriodo)}` : `${ahorro.numPeriodos} aportes de ${m(ahorro.montoPorPeriodo)}`;
        const sub = `${ahorro.numPeriodos === 1 ? 'Para' : `Uno ${ahorro.etiqueta} para`} llegar a tiempo · te faltan ${m(faltante)}`;
        renglones.push(`<div class="papel__l papel__fila papel__fila--quieta">${htmlFilaPapel({ icono: 'i-refresh', rotulo: 'Tu plan', valor, sub })}</div>`);
      } else {
        renglones.push(`<div class="papel__l papel__fila papel__fila--quieta">${htmlFilaPapel({ icono: 'i-refresh', rotulo: 'Te faltan', valor: m(faltante) })}</div>`);
      }
    } else {
      agrega.push('Para cuándo');
    }
  }
  const cuenta = cuentaDeGuardado(meta.guardadoEn, S.cuentas);
  if (cuenta) {
    const bolsillo = meta.guardadoEn?.bolsillo ? `Bolsillo ${meta.guardadoEn.bolsillo}` : '';
    renglones.push(_renglonMeta(id, htmlFilaPapel({ icono: 'i-cuentas', rotulo: 'Guardado en', valor: cuenta.nombre, sub: bolsillo, chev: true }),
      `Guardado en ${cuenta.nombre}${bolsillo ? `, ${bolsillo.toLowerCase()}` : ''}. Cambiar`));
  } else if (!cumplida) {
    agrega.push('Dónde lo guardas');
  }
  if (meta.categoria) {
    const sub = hijoPorId(SUBCATEGORIAS_META, meta.subcategoriaId)?.nombre ?? '';
    renglones.push(_renglonMeta(id, `<span class="papel__ico" aria-hidden="true">${iconoMeta(meta, 'icon')}</span>`
      + '<span class="papel__barra" aria-hidden="true"></span>'
      + `<span class="papel__txt"><span class="papel__k-chico">Es para</span><span class="papel__v-fila">${_esc(meta.categoria)}</span>${sub ? `<span class="papel__sub">${_esc(sub)}</span>` : ''}</span>`
      + '<svg class="icon papel__chev" aria-hidden="true"><use href="#i-chevron-right"/></svg>',
    `Es para ${meta.categoria}${sub ? `, ${sub}` : ''}. Cambiar`));
  } else if (!cumplida) {
    agrega.push('Qué es');
  }
  const agregaHtml = agrega.length === 0 ? '' : `
          ${corte('puntos')}
          <p class="papel__agrega">Agrega si quieres</p>
          <div class="papel__agregar">${agrega.map(r => _renglonMeta(id,
            `<span class="papel__mas-ico" aria-hidden="true"><svg class="icon" aria-hidden="true"><use href="#i-plus"/></svg></span><span class="papel__mas-t">${_esc(r)}</span>`,
            `Agregar: ${r}`, '').replace('papel__l papel__fila', 'papel__mas')).join('')}
          </div>`;

  // Los aportes, con su saldo.
  const { filas, antes } = libretaMeta(meta, cuentas);
  const anio = hoyISO.slice(0, 4);
  const filasHtml = filas.map((a) => {
    const desde = a.desde ? `desde ${a.desde}` : 'sin cuenta';
    const mes = `${_MES_CORTO[Number(a.fecha.slice(5, 7)) - 1]}${a.fecha.slice(0, 4) === anio ? '' : ` ${a.fecha.slice(2, 4)}`}`;
    return `
            <li class="libreta__fila">
              <span class="libreta__dia"><b>${Number(a.fecha.slice(8, 10))}</b><small>${mes}</small></span>
              <span class="libreta__de"><b>+${_esc(m(a.monto))}</b><small>${_esc(a.distribucion ? `Distribuir, ${desde}` : desde)}</small></span>
              <span class="libreta__saldo"><b>${_esc(m(a.saldo))}</b><small>saldo</small></span>
            </li>`;
  }).join('') + (antes > 0 ? `
            <li class="libreta__fila libreta__fila--antes">
              <span class="libreta__dia"><b>·</b><small>ANTES</small></span>
              <span class="libreta__de"><b>${_esc(m(antes))}</b><small>Lo que ya tenías al empezar a anotar</small></span>
              <span class="libreta__saldo"><b>${_esc(m(antes))}</b><small>saldo</small></span>
            </li>` : '');
  const aportes = filasHtml
    ? `<ol class="libreta__aportes" role="list">${filasHtml}
          </ol>`
    : '<p class="libreta__nada">Todavía no le has aportado.</p>';

  const aportar = cumplida ? '' : `
        <div class="ficha-papel__acciones">
          <button type="button" class="btn btn-primary" data-dom="metas" data-action="registrar-abrir" data-target-action="abonar-meta" data-id="${id}">${_icono('i-plus')}${ahorro && !oculto ? `Aportar ${f(ahorro.montoPorPeriodo)}` : 'Aportar'}</button>
        </div>`;

  const logro = cumplida ? `
    <div class="libreta__logro">
      ${htmlTinoSol('meta-cumplida', { tamano: 84 })}
      <div>
        <p class="libreta__logro-t">Lograste tu meta</p>
        <p class="libreta__logro-s">Reuniste todo el dinero que te propusiste.</p>
      </div>
    </div>` : '';

  return `
    <div class="ficha-fijo__cab ficha-deuda__cab" data-meta-id="${id}">
      <div class="ficha-fijo__cab-txt">
        <h2 class="detalle-fila__titulo ficha-fijo__titulo" id="detalle-fila-titulo">${_esc(nombre)}</h2>
      </div>
      <button type="button" class="btn btn-icon btn-ghost ficha-fijo__papelera" data-dom="metas" data-action="registrar-abrir" data-target-action="eliminar-meta" data-id="${id}" aria-label="Eliminar esta meta">${_icono('i-trash')}</button>
    </div>${logro}
    <div class="form-papel ficha-papel" data-papel-color="morado">
      <div class="papel-zona">
        <div class="papel libreta${cumplida ? ' libreta--lograda' : ''}" aria-label="${_esc(`La meta ${nombre}`)}">
          <div class="libreta__lomo" aria-hidden="true"></div>
          <div class="papel__hoja">
          ${htmlFacturaSello(cumplida ? '' : 'Meta')}
          ${corte('puntos')}${cabeza}
          ${corte('guiones')}
          <div class="papel__filas">${renglones.join('')}
          </div>${agregaHtml}
          <div class="libreta__perfora" aria-hidden="true"></div>
          <p class="libreta__eyb">Tus aportes</p>
          ${aportes}
          </div>
        </div>
      </div>
      <div class="papel-ranura" aria-hidden="true"></div>
      <div class="papel-teclado ficha-papel__bandeja">
        <p class="libreta__pista">Toca un renglón para cambiarlo.</p>${aportar}
      </div>
    </div>`;
}
