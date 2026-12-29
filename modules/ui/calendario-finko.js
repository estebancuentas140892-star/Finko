/**
 * calendario-finko.js - "Otra fecha" abre el calendario de Finko, no el
 * selector del sistema (ADR 142 D2: nunca `type="date"` en el teléfono).
 *
 * Un mes a la vez, semanas de lunes a domingo, días de 44 px como botones
 * reales, con el elegido y el de hoy marcados. Escribe la fecha ISO en el
 * mismo campo `name="fecha"` de siempre (oculto), así `validar*` y
 * `normalizar*` no cambian.
 *
 * ENT.5 (ADR 218 D10): tocar el nombre del mes cambia los días por los doce
 * meses, y las flechas cambian de año; elegir un mes vuelve a sus días con el
 * mismo alto. Con `futura`, los días y los meses que ya pasaron se apagan.
 *
 * Con `yaPaso` (ADR 381 D34), al revés: lo que todavía no llega se apaga.
 *
 * - Puras: `semanasDelMes` y `mesPasado`.
 * - DOM: `htmlCalendario` y `montarCalendario`.
 */

import { hoy } from '../infra/utils.js';

const MONTHS = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio',
  'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];
const _MESES_CORTOS = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];

const _DIAS = ['L', 'M', 'M', 'J', 'V', 'S', 'D'];
const _DIAS_LARGOS = ['lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado', 'domingo'];

const _dos = (n) => String(n).padStart(2, '0');

/**
 * Las semanas de un mes, de lunes a domingo, con `null` en los huecos. Pura.
 *
 * @param {number} anio
 * @param {number} mes0 Mes de 0 a 11.
 * @returns {(number|null)[][]}
 */
export function semanasDelMes(anio, mes0) {
  const primero = new Date(anio, mes0, 1).getDay(); // 0 = domingo
  const hueco = (primero + 6) % 7;                  // lunes primero
  const dias = new Date(anio, mes0 + 1, 0).getDate();
  const celdas = [...Array(hueco).fill(null), ...Array.from({ length: dias }, (_, i) => i + 1)];
  while (celdas.length % 7 !== 0) celdas.push(null);
  const semanas = [];
  for (let i = 0; i < celdas.length; i += 7) semanas.push(celdas.slice(i, i + 7));
  return semanas;
}

/**
 * ¿El mes ya pasó del todo frente a `hoyIso`? El mes de hoy no ha pasado.
 * Pura.
 *
 * @param {number} anio
 * @param {number} mes0
 * @param {string} hoyIso `AAAA-MM-DD`
 * @returns {boolean}
 */
export function mesPasado(anio, mes0, hoyIso) {
  const ha = Number(hoyIso.slice(0, 4));
  const hm = Number(hoyIso.slice(5, 7)) - 1;
  return anio < ha || (anio === ha && mes0 < hm);
}

const _flecha = (dato, valor, etiqueta, apagada) =>
  `<button type="button" class="btn btn-icon btn-ghost" ${dato}="${valor}" aria-label="${etiqueta}"${apagada ? ' disabled' : ''}><svg class="icon" aria-hidden="true"><use href="#i-arrow-${valor < 0 ? 'left' : 'right'}"/></svg></button>`;

/**
 * El mes de `vista` con `valor` elegido.
 *
 * @param {{ vista: { anio: number, mes0: number }, valor: string, futura: boolean, yaPaso: boolean }} estado
 * @returns {string}
 */
function _htmlMes({ vista, valor, futura, yaPaso }) {
  const { anio, mes0 } = vista;
  const hoyIso = hoy();
  const filas = semanasDelMes(anio, mes0).map(semana => `
        <div class="calf__semana" role="row">${semana.map((d, i) => {
    if (d === null) return '<span class="calf__hueco" role="gridcell"></span>';
    const iso = `${anio}-${_dos(mes0 + 1)}-${_dos(d)}`;
    const clases = ['calf__dia'];
    if (iso === hoyIso) clases.push('calf__dia--hoy');
    const pasado = (futura && iso < hoyIso) || (yaPaso && iso > hoyIso);
    if (pasado) clases.push('calf__dia--pasado');
    const elegido = iso === valor;
    return `<span role="gridcell"><button type="button" class="${clases.join(' ')}" data-calf-dia="${iso}" aria-pressed="${elegido}" aria-label="${_DIAS_LARGOS[i]} ${d} de ${MONTHS[mes0].toLowerCase()}${iso === hoyIso ? ', hoy' : ''}"${pasado ? ' disabled' : ''}>${d}</button></span>`;
  }).join('')}</div>`).join('');
  const antes = new Date(anio, mes0 - 1, 1);
  return `
      <div class="calf__cab">
        ${_flecha('data-calf-mover', -1, 'Mes anterior', futura && mesPasado(antes.getFullYear(), antes.getMonth(), hoyIso))}
        <button type="button" class="calf__mes" data-calf-meses aria-live="polite" aria-label="${MONTHS[mes0]} ${anio}. Saltar a otro mes o año">${MONTHS[mes0]} ${anio}<svg class="icon" aria-hidden="true"><use href="#i-chevron-down"/></svg></button>
        ${_flecha('data-calf-mover', 1, 'Mes siguiente', yaPaso && `${anio}-${_dos(mes0 + 1)}` >= hoyIso.slice(0, 7))}
      </div>
      <div class="calf__rejilla" role="grid" aria-label="${MONTHS[mes0]} ${anio}">
        <div class="calf__semana calf__semana--nombres" role="row">${_DIAS.map((d, i) => `<span class="calf__nombre" role="columnheader" aria-label="${_DIAS_LARGOS[i]}">${d}</span>`).join('')}</div>
        ${filas}
      </div>`;
}

/**
 * ENT.5: los doce meses del año de `vista`; el de `valor` marcado.
 *
 * @param {{ vista: { anio: number, mes0: number }, valor: string, futura: boolean, yaPaso: boolean }} estado
 * @returns {string}
 */
function _htmlMeses({ vista, valor, futura, yaPaso }) {
  const { anio } = vista;
  const hoyIso = hoy();
  const elegido = /^\d{4}-\d{2}/.test(valor) ? valor.slice(0, 7) : '';
  const meses = _MESES_CORTOS.map((corto, i) => {
    const pasado = (futura && mesPasado(anio, i, hoyIso)) || (yaPaso && `${anio}-${_dos(i + 1)}` > hoyIso.slice(0, 7));
    const clases = ['calf__m'];
    if (`${anio}-${_dos(i + 1)}` === hoyIso.slice(0, 7)) clases.push('calf__m--hoy');
    return `<button type="button" class="${clases.join(' ')}" data-calf-mes="${i}" aria-pressed="${`${anio}-${_dos(i + 1)}` === elegido}" aria-label="${MONTHS[i].toLowerCase()} de ${anio}"${pasado ? ' disabled' : ''}>${corto}</button>`;
  }).join('');
  return `
      <div class="calf__cab">
        ${_flecha('data-calf-anio', -1, 'Año anterior', futura && anio <= Number(hoyIso.slice(0, 4)))}
        <button type="button" class="calf__mes" data-calf-dias aria-live="polite" aria-label="${anio}. Volver a los días">${anio}<svg class="icon" aria-hidden="true"><use href="#i-chevron-up"/></svg></button>
        ${_flecha('data-calf-anio', 1, 'Año siguiente', yaPaso && anio >= Number(hoyIso.slice(0, 4)))}
      </div>
      <div class="calf__meses" role="group" aria-label="Meses de ${anio}">${meses}</div>`;
}

/**
 * El contenedor vacío del calendario; `montarCalendario` lo llena.
 *
 * @param {{ id?: string }} [opciones]
 * @returns {string}
 */
export function htmlCalendario({ id = '' } = {}) {
  return `<div class="calf"${id ? ` id="${id}"` : ''} data-calendario-finko></div>`;
}

/**
 * Pinta el mes de `valor` (o el de hoy) y atiende las flechas, el salto a
 * los meses y los días. Devuelve una función para mostrar otra fecha desde
 * afuera; con '' quita lo elegido y se queda en el mes que se ve (AHO.1d:
 * "Sin fecha").
 *
 * `futura` (ENT.5): una fecha por venir (una meta, una reserva, el pago único
 * de una deuda). Los días y los meses que ya pasaron se apagan.
 *
 * @param {HTMLElement} raiz `[data-calendario-finko]`
 * @param {{ valor?: string, futura?: boolean, yaPaso?: boolean, alElegir: (iso: string) => void }} opciones
 * @returns {(iso: string) => void}
 */
export function montarCalendario(raiz, { valor = '', futura = false, yaPaso = false, alElegir }) {
  if (!raiz) return () => {};
  const base = /^\d{4}-\d{2}-\d{2}$/.test(valor) ? valor : hoy();
  const estado = {
    valor,
    futura,
    yaPaso,
    meses: false,
    alto: 0,
    vista: { anio: Number(base.slice(0, 4)), mes0: Number(base.slice(5, 7)) - 1 },
  };
  const pintar = () => {
    // Los meses ocupan lo mismo que los días: la bandeja no salta, tampoco
    // al cambiar de año (el alto de los días se guarda al salir de ellos).
    const rejilla = raiz.querySelector('.calf__rejilla');
    if (estado.meses && rejilla) estado.alto = rejilla.offsetHeight;
    raiz.innerHTML = estado.meses ? _htmlMeses(estado) : _htmlMes(estado);
    raiz.dataset.calfVista = estado.meses ? 'meses' : 'dias';
    if (estado.meses && estado.alto > 0) raiz.querySelector('.calf__meses').style.minHeight = `${estado.alto}px`;
  };
  const enfocar = (selector) => raiz.querySelector(selector)?.focus();

  raiz.addEventListener('click', (e) => {
    const mover = e.target.closest('[data-calf-mover]');
    if (mover) {
      const d = new Date(estado.vista.anio, estado.vista.mes0 + Number(mover.dataset.calfMover), 1);
      estado.vista = { anio: d.getFullYear(), mes0: d.getMonth() };
      pintar();
      const misma = raiz.querySelector(`[data-calf-mover="${mover.dataset.calfMover}"]:not(:disabled)`);
      (misma ?? raiz.querySelector('[data-calf-meses]'))?.focus();
      return;
    }
    if (e.target.closest('[data-calf-meses]')) {
      estado.meses = true;
      pintar();
      enfocar('[data-calf-mes][aria-pressed="true"]:not(:disabled), [data-calf-mes]:not(:disabled)');
      return;
    }
    if (e.target.closest('[data-calf-dias]')) {
      estado.meses = false;
      pintar();
      enfocar('[data-calf-meses]');
      return;
    }
    const anio = e.target.closest('[data-calf-anio]');
    if (anio) {
      estado.vista = { ...estado.vista, anio: estado.vista.anio + Number(anio.dataset.calfAnio) };
      pintar();
      const misma = raiz.querySelector(`[data-calf-anio="${anio.dataset.calfAnio}"]:not(:disabled)`);
      (misma ?? raiz.querySelector('[data-calf-dias]'))?.focus();
      return;
    }
    const mes = e.target.closest('[data-calf-mes]');
    if (mes) {
      estado.vista = { anio: estado.vista.anio, mes0: Number(mes.dataset.calfMes) };
      estado.meses = false;
      pintar();
      enfocar('[data-calf-meses]');
      return;
    }
    const dia = e.target.closest('[data-calf-dia]');
    if (dia && !dia.disabled) {
      estado.valor = dia.dataset.calfDia;
      pintar();
      alElegir(estado.valor);
    }
  });
  pintar();

  return (iso) => {
    estado.meses = false;
    if (iso === '') { estado.valor = ''; pintar(); return; }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) return;
    estado.valor = iso;
    estado.vista = { anio: Number(iso.slice(0, 4)), mes0: Number(iso.slice(5, 7)) - 1 };
    pintar();
  };
}
