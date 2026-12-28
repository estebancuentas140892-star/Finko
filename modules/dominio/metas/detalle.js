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
import { figuraViva, htmlCifraViva, htmlConsecuenciaViva, htmlLineaViva, htmlCaminoViva, htmlFichaViva } from '../../ui/tarjeta-viva.js';
import { fechaPapel } from '../../ui/papel.js';
import { htmlCalendario } from '../../ui/calendario-finko.js';
import { htmlTarjetaViaje, rutaViaje } from './viaje.js';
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
 * ¿La meta es un viaje? Lo es la que lleva la figura del avión (ADR 369).
 * @param {import('../../core/state.js').Meta} meta
 * @returns {boolean}
 */
export function esViaje(meta) {
  return formaSilueta(meta) === 'avion';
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
 * editar. La cumplida dice cuándo se logró o se usó y lo reunido a la derecha,
 * sin círculo.
 *
 * @param {import('../../core/state.js').Meta} meta
 * @param {string} frecuencia frecuencia de ingresos (MT.4).
 * @param {boolean} oculto `S.config.ocultarSaldo` (R20).
 * @param {{ desde?: number, pasado?: number }} [vuelo] - de un viaje: ver `rutaViaje()`.
 * @returns {string}
 */
export function htmlFilaMeta(meta, frecuencia, oculto, vuelo = {}) {
  const id     = _esc(meta.id);
  const nombre = _esc(meta.nombre || 'Meta');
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
    lineas = `<p class="meta-linea__dato">${meta.usadaEl ? `Usada el ${fechaLegible(meta.usadaEl)}` : lograda ? `Lograda el ${lograda}` : 'Meta lograda'}</p>`;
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
      </div>${derecha}${esViaje(meta) && !cumplida ? rutaViaje({ porcentaje, clase: 'ruta-viaje--fila', ...vuelo }) : ''}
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
 * @param {{ desde?: number, pasado?: number }} [vuelo] - de un viaje: ver `rutaViaje()`.
 * @returns {string}
 */
export function htmlSiguienteMeta(meta, frecuencia, oculto, hoyISO = hoy(), vuelo = {}) {
  if (esViaje(meta)) return htmlTarjetaViaje(meta, { frecuencia, oculto, vuelo, hoyISO, cuando: cuandoMeta });
  const id     = _esc(meta.id);
  const nombre = _esc(meta.nombre || 'Meta');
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

/**
 * La fecha de una meta en su papel: "Miércoles 30 de diciembre", con el año
 * solo si no es este ("Miércoles 30 de junio de 2027"). Nunca "Hoy".
 * @param {string} iso
 * @param {string} [hoyISO=hoy()]
 * @returns {string} '' sin fecha.
 */
export function fechaLargaMeta(iso, hoyISO = hoy()) {
  return _fechaLarga(iso, hoyISO);
}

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

/**
 * Lo que hace tocar un dato de la ficha (AHO.4c, ADR 216 D2): "Para el" abre
 * solo el calendario en la misma hoja (`meta-fecha`); lo demás abre el
 * editar de la meta en su pregunta (`data-paso`: el id de la pregunta o el
 * opcional).
 */
function _accionDato(id, paso) {
  return paso === 'fecha'
    ? `data-action="meta-fecha" data-id="${id}"`
    : `data-dom="metas" data-action="registrar-abrir" data-target-action="editar-meta" data-id="${id}" data-paso="${_esc(paso)}"`;
}

/**
 * Un dato de la ficha: el rótulo, el valor y la flecha; se toca para
 * cambiarlo. Sin `paso` solo se lee: la meta ya se usó (ADR 295 D1).
 */
function _datoMeta(id, { k, v, paso, etiqueta, alerta = false }) {
  if (!paso) {
    return `<div class="meta-ficha__dato"><span class="meta-ficha__dato-txt"><span class="meta-ficha__k">${_esc(k)}</span><span class="meta-ficha__v">${_esc(v)}</span></span></div>`;
  }
  return `<button type="button" class="meta-ficha__dato${alerta ? ' meta-ficha__dato--alerta' : ''}" ${_accionDato(id, paso)} aria-label="${_esc(etiqueta)}">`
    + `<span class="meta-ficha__dato-txt"><span class="meta-ficha__k">${_esc(k)}</span><span class="meta-ficha__v">${_esc(v)}</span></span>`
    + '<svg class="icon meta-ficha__chev" aria-hidden="true"><use href="#i-chevron-right"/></svg></button>';
}

/** Un dato que falta: el "+" punteado y su nombre; se toca para agregarlo. */
function _masMeta(id, texto, paso) {
  return `<button type="button" class="meta-ficha__mas" ${_accionDato(id, paso)} aria-label="Agregar: ${_esc(texto)}">`
    + `<span class="meta-ficha__mas-ico" aria-hidden="true">${_icono('i-plus')}</span>${_esc(texto)}</button>`;
}

/**
 * La tarjeta de la ficha (AHO.4c): la figura de la meta con lo reunido,
 * "Reuniste" con la cifra y "80 % de $2.500.000"; debajo, lo que se le pase
 * (el plan en una línea, o el antes y el después al cambiar la fecha).
 */
function _tarjetaFicha(meta, cumplida, porcentaje, m, debajo) {
  const nombre = String(meta.nombre || 'Meta');
  const objetivo = Number(meta.montoObjetivo) || 0;
  const cifra = m(Number(meta.montoActual) || 0);
  // El porcentaje no es plata: se dice con el ojo cerrado (D13).
  const figura = figuraViva({ forma: formaSilueta(meta), antes: porcentaje, clave: `ficha-${meta.id}`, etiqueta: `${nombre}: ${cumplida ? 'la lograste' : `llevas el ${porcentaje} %`}` });
  return `
      <div class="tviva tviva--metas meta-ficha__viva">
        <div class="tviva__tarjeta">
          <div class="tviva__cab">
            <span class="tviva__fig-caja">${figura}</span>
            <div class="tviva__cab-txt">
              <p class="tviva__eyebrow">Reuniste</p>
              <p class="tviva__cifra meta-ficha__cifra"><span class="papel__monto tviva__big" style="--tv-largo:${cifra.length}">${_esc(cifra)}</span><span class="tviva__sub">${porcentaje} % de ${_esc(m(objetivo))}</span></p>
            </div>
          </div>${debajo}
        </div>
      </div>`;
}

/** La cabeza de la hoja: el nombre (que nombra a la hoja) y, si va, la papelera. */
function _cabFicha(meta, papelera) {
  const id = _esc(meta.id);
  return `
    <div class="ficha-fijo__cab ficha-deuda__cab" data-meta-id="${id}">
      <div class="ficha-fijo__cab-txt">
        <h2 class="detalle-fila__titulo ficha-fijo__titulo" id="detalle-fila-titulo">${_esc(String(meta.nombre || 'Meta'))}</h2>
      </div>${papelera ? `
      <button type="button" class="btn btn-icon btn-ghost ficha-fijo__papelera" data-dom="metas" data-action="registrar-abrir" data-target-action="eliminar-meta" data-id="${id}" aria-label="Eliminar esta meta">${_icono('i-trash')}</button>` : ''}
    </div>`;
}

/**
 * La ficha de una meta (AHO.4c, ADR 216 D2; antes la libreta de AHO.1c): la
 * misma tarjeta de crearla, en grande, con lo reunido y el plan en una
 * línea ("Te faltan $500.000 · 5 aportes de $100.000, uno por quincena").
 * Debajo, cada dato es un renglón que se toca: Necesitas, Para el (abre solo
 * el calendario), Es para, Guardado en y la nota; lo que falta, con "+".
 * "Tus aportes", del más nuevo al más viejo, con su día, de dónde salió y
 * cómo quedó; al final "Antes". "Aportar" fijo abajo; la papelera, junto a
 * la ✕. La lograda: Tino arriba, la figura llena en verde y "La lograste el
 * ...", con "Ya la usé" en vez de "Aportar" y sin datos por agregar; ya usada
 * (ADR 295 D1), solo se lee.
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
  const { porcentaje, faltante, completada } = calcularProgreso(meta);
  const cumplida  = meta.completada === true || completada;
  const objetivo  = Number(meta.montoObjetivo) || 0;
  const ahorro    = cumplida ? null : calcularAhorroPorPeriodo(meta, frecuenciaPrincipalIngresos(S.ingresos));
  const cuentas   = new Map((S.cuentas ?? []).map(c => [c.id, c.nombre]));
  const lograda   = cumplida ? fechaMetaAlcanzada(meta) : null;
  const usada     = Boolean(meta.usadaEl);
  const pct       = cumplida ? 100 : porcentaje;
  const dias      = meta.fechaLimite ? diasHastaFecha(meta.fechaLimite, hoyISO) : null;

  // El plan en una línea (D4).
  const faltan = `Te faltan ${m(faltante)}`;
  let linea;
  if (cumplida) {
    linea = htmlLineaViva({ texto: lograda ? `La lograste el ${_fechaLarga(lograda, hoyISO).toLowerCase()}.` : 'La lograste.', icono: 'i-check-circle', tono: 'claro' });
  } else if (dias !== null && dias < 0) {
    linea = htmlLineaViva({ negrita: faltan, texto: ' · la fecha ya pasó: elige otra para tener un plan.', icono: 'i-alert', tono: 'alerta' });
  } else if (ahorro) {
    const n = ahorro.numPeriodos;
    linea = htmlLineaViva({ negrita: faltan, texto: ` · ${n} ${n === 1 ? 'aporte' : 'aportes'} de ${m(ahorro.montoPorPeriodo)}${n === 1 ? '' : `, uno ${ahorro.etiqueta}`}`, icono: 'i-refresh', tono: 'claro' });
  } else {
    linea = htmlLineaViva({ negrita: faltan, texto: meta.fechaLimite ? '' : ' · sin fecha, aporta cuando quieras.', icono: 'i-info' });
  }

  // Los datos, que se tocan (D2); lo que falta, con "+".
  const datos = [];
  const mas = [];
  const paso = (p) => (usada ? '' : p);
  datos.push(_datoMeta(id, { k: cumplida ? 'Necesitabas' : 'Necesitas', v: m(objetivo), paso: paso('objetivo'),
    etiqueta: `${cumplida ? 'Necesitabas' : 'Necesitas'} ${oculto ? 'un monto oculto' : f(objetivo)}. Cambiar` }));
  if (!cumplida) {
    if (meta.fechaLimite) {
      const fecha = fechaDiaMes(meta.fechaLimite, hoyISO);
      const cuando = cuandoMeta(dias).toLowerCase();
      datos.push(_datoMeta(id, { k: 'Para el', v: cuando ? `${fecha} · ${cuando}` : fecha, paso: 'fecha',
        etiqueta: `Para el ${fecha}${cuando ? `, ${cuando}` : ''}. Cambiar la fecha`, alerta: dias !== null && dias < 0 }));
    } else {
      mas.push(_masMeta(id, 'Para cuándo', 'fecha'));
    }
  }
  if (meta.categoria) {
    const sub = hijoPorId(SUBCATEGORIAS_META, meta.subcategoriaId)?.nombre ?? '';
    datos.push(_datoMeta(id, { k: 'Es para', v: `${meta.categoria}${sub ? ` · ${sub}` : ''}`, paso: paso('categoria'),
      etiqueta: `Es para ${meta.categoria}${sub ? `, ${sub}` : ''}. Cambiar` }));
  } else if (!cumplida) {
    mas.push(_masMeta(id, 'Qué es', 'categoria'));
  }
  // GUA.1 (ADR 217 D5): "Nequi · Bolsillo «Viaje»", con el espacio de su entidad.
  const donde = lugarGuardado(meta.guardadoEn, S.cuentas);
  if (donde && !usada) {
    datos.push(_datoMeta(id, { k: 'Guardado en', v: donde, paso: 'Dónde lo guardas', etiqueta: `Guardado en ${donde}. Cambiar` }));
  } else if (!cumplida) {
    mas.push(_masMeta(id, 'Dónde lo guardas', 'Dónde lo guardas'));
  }
  const nota = String(meta.nota ?? '').trim();
  if (nota) {
    datos.push(_datoMeta(id, { k: 'Nota', v: nota, paso: paso('Nota'), etiqueta: `Nota: ${nota}. Cambiar` }));
  } else if (!cumplida) {
    mas.push(_masMeta(id, 'Nota', 'Nota'));
  }

  // Los aportes, con cómo quedó la meta.
  const { filas, antes } = libretaMeta(meta, cuentas);
  const filasHtml = filas.map((a) => {
    const de = a.distribucion
      ? (a.desde ? `Distribuir, desde ${a.desde}` : 'Distribuir')
      : (a.desde ? `Desde ${a.desde}` : 'Sin cuenta');
    return `
          <li class="meta-ficha__aporte">
            <span class="meta-ficha__aporte-txt"><span class="meta-ficha__dia">${_esc(_fechaLarga(a.fecha, hoyISO))}</span><span class="meta-ficha__de">${_esc(de)}</span></span>
            <span class="meta-ficha__aporte-m"><b>+${_esc(m(a.monto))}</b><small>Quedó en ${_esc(m(a.saldo))}</small></span>
          </li>`;
  }).join('') + (antes > 0 ? `
          <li class="meta-ficha__aporte meta-ficha__aporte--antes">
            <span class="meta-ficha__aporte-txt"><span class="meta-ficha__dia">Antes</span><span class="meta-ficha__de">Lo que ya tenías al empezar a anotar</span></span>
            <span class="meta-ficha__aporte-m"><b>${_esc(m(antes))}</b></span>
          </li>` : '');
  const n = filas.length;

  const logro = cumplida ? `
    <div class="libreta__logro">
      ${htmlTinoSol('meta-cumplida', { tamano: 84 })}
      <div>
        <p class="libreta__logro-t">Lograste tu meta</p>
        <p class="libreta__logro-s">${usada ? `La usaste el ${_fechaLarga(meta.usadaEl, hoyISO).toLowerCase()}.` : 'Cuenta en lo que tienes hasta que la uses.'}</p>
      </div>
    </div>` : '';

  const [accion, icono, rotulo] = cumplida
    ? ['usar-meta', 'i-check', 'Ya la usé']
    : ['abonar-meta', 'i-plus', ahorro && !oculto ? `Aportar ${f(ahorro.montoPorPeriodo)}` : 'Aportar'];
  const pie = usada ? '' : `
    <div class="meta-ficha__pie">
      <button type="button" class="btn btn-primary" data-dom="metas" data-action="registrar-abrir" data-target-action="${accion}" data-id="${id}">${_icono(icono)}${rotulo}</button>
    </div>`;

  return `${_cabFicha(meta, true)}${logro}
    <div class="meta-ficha${cumplida ? ' meta-ficha--lograda' : ''}" data-meta-ficha="${id}">${_tarjetaFicha(meta, cumplida, pct, m, `
          ${linea}`)}
      <div class="meta-ficha__datos">${datos.join('')}${mas.join('')}
      </div>
      <section class="meta-ficha__aportes" aria-labelledby="meta-ficha-aportes-t">
        <div class="meta-ficha__aportes-cab"><h3 class="meta-ficha__h" id="meta-ficha-aportes-t">Tus aportes</h3>${n > 0 ? `<span class="meta-ficha__n">${n} ${n === 1 ? 'aporte' : 'aportes'}</span>` : ''}</div>
        ${filasHtml ? `<ol class="meta-ficha__lista" role="list">${filasHtml}
        </ol>` : '<p class="meta-ficha__nada">Todavía no le has aportado.</p>'}
      </section>
    </div>${pie}`;
}

/**
 * El plan de una meta con otra fecha (AHO.4c, ADR 216 D2): lo que dice hoy
 * ("5 aportes de $100.000 para el 15 de febrero") y, con un día nuevo, lo que
 * diría ("4 aportes de $125.000 para el 30 de enero"). Un día que ya pasó (u
 * hoy) no vale: no deja plan. El botón dice el cambio.
 *
 * @param {import('../../core/state.js').Meta} meta
 * @param {string} iso El día elegido ('' sin elegir).
 * @param {string} [hoyISO=hoy()]
 * @returns {{ antes: string, ahora: string|null, valida: boolean, boton: string }}
 */
export function planFechaMeta(meta, iso, hoyISO = hoy()) {
  const m = (n) => (montosOcultos('metas') ? SALDO_MASCARA_CUENTA : f(n));
  const frecuencia = frecuenciaPrincipalIngresos(S.ingresos);
  const decir = (fecha) => {
    if (!fecha) return 'Sin fecha, sin plan de aportes';
    const dia = fechaDiaMes(fecha, hoyISO);
    const dias = diasHastaFecha(fecha, hoyISO);
    if (dias !== null && dias < 0) return `Para el ${dia}, que ya pasó`;
    const a = calcularAhorroPorPeriodo({ ...meta, fechaLimite: fecha }, frecuencia);
    if (!a) return `Para el ${dia}`;
    return `${a.numPeriodos} ${a.numPeriodos === 1 ? 'aporte' : 'aportes'} de ${m(a.montoPorPeriodo)} para el ${dia}`;
  };
  const actual = meta.fechaLimite ?? '';
  const antes = decir(actual);
  const quieto = { antes, ahora: null, valida: false, boton: 'Elige otro día' };
  if (!iso || iso === actual) return quieto;
  const dias = diasHastaFecha(iso, hoyISO);
  if (dias === null || dias < 1) return { ...quieto, ahora: 'Ese día ya pasó: elige uno que venga.' };
  return { antes, ahora: decir(iso), valida: true, boton: `Cambiar al ${fechaDiaMes(iso, hoyISO)}` };
}

/**
 * El antes y el después del plan en la tarjeta (AHO.4c): sin día nuevo, el
 * plan de hoy; con uno, "Antes" tachado y "Ahora".
 * @param {{ antes: string, ahora: string|null, valida: boolean }} plan De `planFechaMeta()`.
 * @returns {string}
 */
export function htmlPlanFechaMeta({ antes, ahora, valida }) {
  if (!valida) {
    return `<p class="meta-ficha__plan-l"><span class="meta-ficha__plan-k">Tu plan</span> · <b>${_esc(antes)}</b></p>`
      + (ahora ? `<p class="meta-ficha__plan-l meta-ficha__plan-l--alerta">${_esc(ahora)}</p>` : '');
  }
  return `<p class="meta-ficha__plan-l meta-ficha__plan-l--antes"><span class="meta-ficha__plan-k">Antes</span> · <s>${_esc(antes)}</s></p>`
    + `<p class="meta-ficha__plan-l"><span class="meta-ficha__plan-k meta-ficha__plan-k--ahora">Ahora</span> · <b>${_esc(ahora)}</b></p>`;
}

/**
 * Cambiar solo la fecha (AHO.4c, ADR 216 D2): en la misma hoja, la tarjeta
 * con el plan de hoy y, abajo, solo el calendario, "Cancelar" y el botón que
 * dice el cambio ("Cambiar al 30 de enero"), apagado hasta elegir otro día.
 * Lo mueve `metas/index.js`.
 *
 * @param {import('../../core/state.js').Meta} meta
 * @param {string} [hoyISO=hoy()]
 * @returns {string}
 */
export function htmlFechaMeta(meta, hoyISO = hoy()) {
  const oculto = montosOcultos('metas');
  const m = (n) => (oculto ? SALDO_MASCARA_CUENTA : f(n));
  const { porcentaje } = calcularProgreso(meta);
  const id = _esc(meta.id);
  return `${_cabFicha(meta, false)}
    <div class="meta-ficha meta-ficha--fecha" data-meta-fecha="${id}">${_tarjetaFicha(meta, false, porcentaje, m, `
          <div class="meta-ficha__plan" id="meta-fecha-plan" aria-live="polite">${htmlPlanFechaMeta(planFechaMeta(meta, '', hoyISO))}</div>`)}
      <div class="meta-ficha__bandeja">
        <h3 class="meta-ficha__q" id="meta-fecha-q" tabindex="-1">¿Para cuándo la quieres?</h3>
        ${htmlCalendario({ id: 'meta-fecha-cal' })}
        <div class="meta-ficha__botones">
          <button type="button" class="btn btn-secondary" data-meta-fecha-cancelar>Cancelar</button>
          <button type="button" class="btn btn-primary" data-meta-fecha-cambiar disabled>Elige otro día</button>
        </div>
      </div>
    </div>`;
}

const _MES_LARGO = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];

/** "30 jun": la fecha corta del final del camino. */
function _fechaCamino(iso) {
  return `${Number(iso.slice(8, 10))} ${_MES_LARGO[Number(iso.slice(5, 7)) - 1].slice(0, 3)}`;
}

/**
 * "15 de febrero" o, a 330 días o más, "30 de junio de 2027": la fecha de
 * una ficha de la tarjeta y del aviso (AHO.4b).
 * @param {string} iso
 * @param {string} [hoyISO=hoy()]
 * @returns {string}
 */
export function fechaDiaMes(iso, hoyISO = hoy()) {
  const lejos = (diasHastaFecha(iso, hoyISO) ?? 0) >= 330;
  return `${Number(iso.slice(8, 10))} de ${_MES_LARGO[Number(iso.slice(5, 7)) - 1]}${lejos ? ` de ${iso.slice(0, 4)}` : ''}`;
}

/**
 * La tarjeta viva de "Nueva meta" y de editar una meta (AHO.4b, ADR 216 D1 a
 * D4; antes el papel de AHO.1d): lo que dice cada pieza mientras se
 * responde. La figura (punteada hasta que se elige qué es; luego su silueta,
 * llena con lo ya reunido al editar), qué es ("Es para Viajes"), la cifra con
 * su lectura, el camino de aportes con la fecha (o "Sin fecha", o "La fecha
 * ya pasó") y los datos de la tarjeta completa, que se tocan. Lo pinta
 * `metas/index.js`; qué se ve en cada pregunta lo decide el CSS
 * (`data-viva-fase`).
 *
 * @param {{ id?: string, nombre: string, categoria: string, elegida: boolean,
 *   icono?: string, objetivo: number, fecha: string, sinFecha: boolean,
 *   montoActual?: number }} d `elegida`: ya se respondió qué es (también
 *   "Prefiero no elegir", con `categoria` '').
 * @param {string} [hoyISO=hoy()]
 * @returns {{ figura: string, que: string, cifra: string, cuando: string,
 *   chips: string, cuota: { monto: number, n: number }|null }} HTML de cada
 *   pieza; `cuota`, el plan si lo hay.
 */
export function vivaNuevaMeta(d, hoyISO = hoy()) {
  const objetivo = Math.max(0, Number(d.objetivo) || 0);
  const actual   = Math.max(0, Number(d.montoActual) || 0);
  const meta = {
    id: d.id || 'nueva',
    nombre: d.nombre,
    categoria: d.categoria || undefined,
    icono: d.icono || undefined,
    montoObjetivo: objetivo,
    montoActual: actual,
    fechaLimite: d.fecha || undefined,
  };
  const pct = objetivo > 0 ? Math.min(100, (actual / objetivo) * 100) : 0;
  const r = (x) => (x >= 100 ? 100 : Math.min(99, Math.round(x)));
  const nombre = d.nombre || 'Tu meta';
  const que = d.categoria || 'Sin categoría';

  // La figura aparece con qué es; al editar, llena con lo ya reunido (el
  // porcentaje no es plata: se dice con el ojo cerrado, D13).
  const figura = d.elegida
    ? figuraViva({ forma: formaSilueta(meta), antes: pct, clave: `meta-${meta.id}`, etiqueta: actual > 0 ? `${nombre}: llevas el ${r(pct)} %` : `${nombre}: empieza en $0` })
    : '<span class="tviva__fig-vacia papel__teja--vacia" aria-hidden="true"></span>';
  const queTxt = !d.elegida ? 'Elige qué es: le da su forma' : d.categoria ? `Es para ${d.categoria}` : 'Sin categoría';

  // El camino sale con la fecha (D4); sin fecha, la meta queda abierta.
  const dias = d.fecha ? diasHastaFecha(d.fecha, hoyISO) : null;
  let cuando = '';
  let cuota = null;
  if (d.fecha && dias !== null && dias < 0) {
    cuando = htmlLineaViva({ texto: 'La fecha ya pasó: elige otra para tener un plan.', icono: 'i-alert', tono: 'alerta' });
  } else if (d.fecha && objetivo > 0) {
    const ahorro = calcularAhorroPorPeriodo(meta, frecuenciaPrincipalIngresos(S.ingresos));
    if (ahorro) {
      const n = ahorro.numPeriodos;
      cuota = { monto: ahorro.montoPorPeriodo, n };
      cuando = htmlCaminoViva({
        n,
        hasta: _fechaCamino(d.fecha),
        plan: `${n} ${n === 1 ? 'aporte' : 'aportes'} de ${f(ahorro.montoPorPeriodo)}`,
        resto: n === 1 ? '' : ` · uno ${ahorro.etiqueta}`,
        despues: dias > 1 ? ` · en ${dias} días` : '',
      });
    }
  } else if (d.sinFecha) {
    cuando = htmlLineaViva({ texto: 'Sin fecha: la meta queda abierta, sin plan de aportes.', icono: 'i-info' });
  }

  // Completa, la tarjeta es el resumen: cada dato se toca (D2).
  const fechaTxt = d.fecha ? fechaDiaMes(d.fecha, hoyISO) : '';
  const chips = [
    d.elegida ? htmlFichaViva({ texto: que, pregunta: 'categoria', etiqueta: `${d.categoria ? `Es para ${d.categoria}` : 'Sin categoría'}. Cambiar` }) : '',
    objetivo > 0 ? htmlFichaViva({ texto: f(objetivo), pregunta: 'objetivo', etiqueta: `Necesitas ${f(objetivo)}. Cambiar` }) : '',
    d.fecha || d.sinFecha ? htmlFichaViva({ texto: d.fecha ? fechaTxt : 'Sin fecha', pregunta: 'fecha', etiqueta: `${d.fecha ? `Para el ${fechaTxt}` : 'Sin fecha'}. Cambiar` }) : '',
  ].join('');

  return {
    figura,
    que: queTxt,
    cifra: htmlCifraViva(objetivo, { caret: 'objetivo', vacio: 'Escribe la cifra' }),
    cuando,
    chips,
    cuota,
  };
}

/**
 * La tarjeta viva de "Aportar a una meta" (AHO.4a, ADR 216 D3 y D4): la
 * figura de la meta con lo que llevas lleno y lo que suma este aporte
 * rayado, "Aportas" grande con su lectura y, con una cifra, una sola línea
 * de consecuencia: "80 % → 84 %" · "Después te faltan $400.000". Si este
 * aporte la completa, la tarjeta pasa a logro: "100 %" · "Con este aporte
 * logras tu meta". Con el ojo cerrado, lo que ya existe no se dice (R20); el
 * avance y la cifra que se escribe, sí (D13).
 *
 * @param {import('../../core/state.js').Meta} meta
 * @param {number} monto
 * @returns {{ figura: string, cifra: string, consec: string, logra: boolean, llega: number }} HTML y
 *   `llega`: el porcentaje con este aporte.
 */
export function vivaAporteMeta(meta, monto) {
  const m = (n) => (montosOcultos('metas') ? SALDO_MASCARA_CUENTA : f(n));
  const objetivo = Math.max(0, Number(meta?.montoObjetivo) || 0);
  const antes = Math.max(0, Number(meta?.montoActual) || 0);
  const n = Math.max(0, Number(monto) || 0);
  const despues = antes + n;
  const pct = (v) => (objetivo > 0 ? Math.min(100, (v / objetivo) * 100) : 0);
  const pa = pct(antes);
  const pd = pct(despues);
  const logra = n > 0 && objetivo > 0 && despues >= objetivo;
  // Redondeado como la lista (calcularProgreso), sin decir 100 % antes de tiempo.
  const r = (x) => (x >= 100 ? 100 : Math.min(99, Math.round(x)));
  const etiqueta = n > 0 ? `${meta.nombre}: llevas el ${r(pa)} % y con este aporte llegas al ${r(pd)} %` : `${meta.nombre}: llevas el ${r(pa)} %`;
  const figura = figuraViva({ forma: formaSilueta(meta), antes: pa, suma: pd - pa, clave: `aporte-${meta.id}`, etiqueta });
  const cifra = htmlCifraViva(n, { caret: 'monto' });
  let consec = '';
  if (logra) {
    const sobra = despues - objetivo;
    consec = htmlConsecuenciaViva({ pill: '100 %', tono: 'logro', texto: `Con este aporte logras tu meta${sobra > 0 ? ` y te sobran ${m(sobra)}` : ''}` });
  } else if (n > 0) {
    consec = htmlConsecuenciaViva({ pill: `${r(pa)} % → ${r(pd)} %`, texto: `Después te faltan ${m(objetivo - despues)}` });
  } else {
    consec = '<p class="papel__falta"><span class="papel__falta-ico" aria-hidden="true"></span><span>Falta cuánto aportas</span></p>';
  }
  return { figura, cifra, consec, logra, llega: pd };
}
