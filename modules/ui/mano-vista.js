/**
 * mano-vista.js - el HTML de "Llenar a mano" (ADR 288). Todos los formularios
 * se arman con las mismas piezas y en el mismo orden: el valor, el nombre, los
 * datos en fichas, lo que conviene saber y cómo queda. Funciones puras.
 */

import { TARJETA_PREFIJO } from '../core/constants.js';
import { bancoAvatar } from '../infra/bancos.js';
import { icon } from '../infra/icons.js';
import { logoEnElNombre, marcaPorNombre } from '../infra/fila-pago.js';
import { miles } from '../infra/miles.js';
import { parte } from '../infra/partes.js';
import { esc, f } from '../infra/utils.js';
import { boton, htmlFicha } from './anotar-vista.js';
import { EFECTIVO_NUEVO, preguntasDe } from './mano-datos.js';
import { htmlCalendario } from './calendario-finko.js';
import { DE_SIEMPRE, FORMULARIOS, GRUPOS, nombreEnFicha } from './mano-tipos.js';

const _icono = tipo => `<span class="parte-icono" aria-hidden="true">${icon(FORMULARIOS[tipo].icono ?? parte(FORMULARIOS[tipo].parte).icono)}</span>`;
const _LO_TUYO = { transferir: 'lo que pasaste', presto: 'lo que te deben', 'me-pagaron': 'lo que te pagaron' };
const _listo = `<span class="mano-listo" aria-hidden="true">${icon('check')}</span>`;
const _datos = con => Object.entries(con).map(([k, v]) => ` data-${k}="${esc(v)}"`).join('');

// ── ELEGIR QUÉ ES ────────────────────────────────────────────────

/**
 * "Llenar a mano", en la hoja del +: lo que se sugiere, en grande, y los de
 * siempre.
 * @param {{ sugerido: string, donde: string }} d `donde`: "Estás en Fijos", o ''.
 */
export const htmlLlenarAMano = ({ sugerido, donde }) => `
  <section class="mano-elegir" aria-labelledby="mano-elegir-t">
    <h3 class="ano-titulo" id="mano-elegir-t">Llenar a mano</h3>
    <button type="button" class="mano-sugerido" data-action="mano-abrir" data-tipo="${sugerido}" data-parte="${FORMULARIOS[sugerido].parte}">
      ${_icono(sugerido)}<span class="mano-textos"><b>${FORMULARIOS[sugerido].nombre}</b><span>${esc(donde || FORMULARIOS[sugerido].para)}</span></span>${_listo}
    </button>
    <div class="mano-tejas">
      ${DE_SIEMPRE.filter(t => t !== sugerido).slice(0, 4).map(t => `<button type="button" class="mano-teja" data-action="mano-abrir" data-tipo="${t}" data-parte="${FORMULARIOS[t].parte}">${_icono(t)}<b>${nombreEnFicha(t)}</b></button>`).join('')}
    </div>
    <button type="button" class="mano-todas" data-action="mano-abrir" data-tipo="">Ver todas${icon('chevron-right')}</button>
  </section>`;

/** Lo que se dejó a medias: seguir o descartarlo. */
export const htmlBorrador = (m, texto) => `
  <div class="mano-borrador">
    <span class="mano-textos"><b>Seguir con ${_LO_TUYO[m.tipo] ?? `tu ${FORMULARIOS[m.tipo].nombre.toLowerCase()}`}</b><span>${esc(texto)}</span></span>
    <button type="button" class="mano-borrador__quitar" data-action="mano-quitar-borrador" aria-label="Descartar lo que llevabas">${icon('trash')}</button>
    <button type="button" class="mano-borrador__ir" data-action="mano-seguir-borrador">Seguir</button>
  </div>`;

/** "¿Qué es?": todo lo que se puede llenar. */
export const htmlTodas = ({ elegido, ofrece }) => GRUPOS.map(([titulo, tipos]) => [titulo, tipos.filter(ofrece)]).filter(([, tipos]) => tipos.length).map(([titulo, tipos]) => `
  <section class="mano-elegir">
    <h3 class="ano-titulo">${titulo}</h3>
    <div class="mano-tejas">${tipos.map(t => `
      <button type="button" class="mano-teja mano-teja--alta" data-action="mano-tipo" data-tipo="${t}" data-parte="${FORMULARIOS[t].parte}" aria-pressed="${t === elegido}">
        <span class="mano-teja__cab">${_icono(t)}${t === elegido ? _listo : ''}</span><b>${nombreEnFicha(t)}</b><span>${FORMULARIOS[t].para}</span>
      </button>`).join('')}
    </div>
  </section>`).join('');

/** Las dos cosas que se pueden anotar de una parte. */
export const htmlCaminos = tipo => FORMULARIOS[tipo].caminos.map(c => `
  <button type="button" class="mano-camino" data-action="mano-camino" data-tipo="${c.tipo}">
    <span class="mano-camino__icono" aria-hidden="true">${icon(c.icono)}</span><span class="mano-textos"><b>${c.titulo}</b><span>${c.para}</span></span>${icon('chevron-right')}
  </button>`).join('');

// ── EL VALOR Y EL NOMBRE ─────────────────────────────────────────

export const htmlError = (campo, error) => (error ? `<p class="mano-error" id="mano-error-${campo}" role="alert">${icon('alert')}<span>${error}</span></p>` : '');

/** El ancho de una cifra, en letras: así queda centrada con su $. */
export const anchoDelValor = texto => [...(texto || '0')].reduce((n, c) => n + (c === '.' ? 0.27 : 0.6), 0.04).toFixed(2);

export const htmlValor = (m, error) => `
  <label for="mano-monto">${preguntasDe(m).cuanto}</label>
  <span class="mano-valor__campo" style="--n:${anchoDelValor(miles(m.monto ?? ''))}"><span aria-hidden="true">$</span><input type="text" id="mano-monto" inputmode="numeric" autocomplete="off" data-miles placeholder="0" value="${esc(m.monto === null ? '' : miles(m.monto) || '0')}"${error ? ' aria-invalid="true" aria-describedby="mano-error-monto"' : ''}></span>
  ${htmlError('monto', error)}`;

export const htmlNombre = (m, error, { que, ejemplo } = preguntasDe(m)) => `
  <div class="mano-nombre"${error ? ' data-error' : ''}>
    <label for="mano-nombre">${que}</label>
    <textarea id="mano-nombre" rows="1" maxlength="60" autocomplete="off" autocapitalize="sentences"${ejemplo ? ` placeholder="Ejemplo: ${ejemplo}"` : ''}${error ? ' aria-invalid="true" aria-describedby="mano-error-nombre"' : ''}>${esc(m.nombre)}</textarea>
    ${htmlError('nombre', error)}
  </div>`;

/** Elegir entre lo que ya existe. @param {{ id: string, nombre: string, sub: string }[]} lista */
export const htmlCual = (m, lista, error) => `
  <section class="mano-cual" aria-labelledby="mano-cual-t"${error ? ' data-error' : ''}>
    <h3 id="mano-cual-t">${FORMULARIOS[m.tipo].cual}</h3>
    ${htmlError('cual', error)}
    <ul role="list">${lista.map(x => `
      <li><button type="button" class="mano-opcion" data-action="mano-poner" data-campo="id" data-valor="${esc(x.id)}" aria-pressed="${x.id === m.id}">
        <span class="mano-textos"><b>${logoEnElNombre(marcaPorNombre(x.nombre))}${esc(x.nombre)}</b><span>${x.sub}</span></span>${x.id === m.id ? _listo : ''}
      </button></li>`).join('')}</ul>
  </section>`;

/** "¿En qué?", de un límite: las categorías que más se usan. @param {{ nombre: string, html: string }[]} categorias */
export const htmlEnQue = (m, categorias, error) => `
  <section class="mano-cual" aria-labelledby="mano-cual-t"${error ? ' data-error' : ''}>
    <h3 id="mano-cual-t">${FORMULARIOS[m.tipo].cual}</h3>
    ${htmlError('cual', error)}
    <div class="ano-fichas">${categorias.map(c => `<button type="button" class="ano-ficha" data-action="mano-poner" data-campo="categoria" data-valor="${esc(c.nombre)}" aria-pressed="${c.nombre === m.categoria}">${c.html}<span>${esc(c.nombre)}</span></button>`).join('')}
      ${htmlFicha('categoria', `${icon('plus')}<span>Otra</span>`, { flecha: false, accion: 'mano-hoja' })}</div>
  </section>`;

/** "¿Cuál parte?", de un límite. @param {{ id: string, nombre: string }[]} partes */
export const htmlCualParte = (m, partes, error) => `
  <section class="mano-cual" aria-labelledby="mano-parte-t"${error ? ' data-error' : ''}>
    <h3 id="mano-parte-t">¿Cuál parte?</h3>
    ${htmlError('parte', error)}
    <div class="ano-fichas">${partes.map(p => `<button type="button" class="ano-ficha" data-action="mano-poner" data-campo="parteId" data-valor="${esc(p.id)}" aria-pressed="${p.id === m.parteId}"><span>${esc(p.nombre)}</span></button>`).join('')}</div>
  </section>`;

/**
 * Una pregunta con sus respuestas a la vista.
 * @param {string} titulo
 * @param {{ accion: string, campo: string, valor: string, texto: string, elegida: boolean }[]} respuestas
 * @param {{ hoja: string, texto: string, elegida: boolean }|null} [otra] La que abre las demás.
 */
export const htmlRespuestas = (titulo, respuestas, otra = null, { iguales = false } = {}) => `
  <section class="mano-cual">
    <h3>${titulo}</h3>
    <div class="ano-fichas${iguales ? ' mano-iguales' : ''}" role="group" aria-label="${titulo}">${respuestas.map(r => `<button type="button" class="ano-ficha" data-action="${r.accion}" data-campo="${r.campo}" data-valor="${r.valor}" aria-pressed="${r.elegida}">${iguales && r.elegida ? icon('check') : ''}<span>${r.texto}</span></button>`).join('')}${otra ? `
      <button type="button" class="ano-ficha" data-action="mano-hoja" data-hoja="${otra.hoja}" aria-haspopup="dialog" aria-pressed="${otra.elegida}"><span>${otra.texto}</span></button>` : ''}</div>
  </section>`;

const _lado = (hoja, rotulo, c) => `
  <button type="button" class="mano-lado" data-action="mano-hoja" data-hoja="${hoja}" aria-haspopup="dialog">
    ${c ? bancoAvatar(c.banco, c.icono) : `<span class="ano-logo" aria-hidden="true">${icon('cuentas')}</span>`}<span class="mano-textos"><span>${rotulo}</span><b>${c ? esc(c.nombre) : 'Elige una cuenta'}</b></span>${icon('chevron-down')}
  </button>`;

/** De qué cuenta sale y a cuál llega. */
export const htmlEntre = (m, cuentas, error) => {
  const de = id => (id === EFECTIVO_NUEVO ? { banco: 'Efectivo', nombre: 'Efectivo' } : cuentas.find(c => c.id === id));
  return `
  <div class="mano-entre"${error ? ' data-error' : ''}>
    ${_lado('cuenta', 'Sale de', de(m.cuentaId))}${_lado('destino', 'Llega a', de(m.destinoId))}
    <button type="button" class="mano-voltear" data-action="mano-voltear" aria-label="Cambiar el orden de las cuentas">${icon('transferencia')}</button>
  </div>${htmlError('cuenta', error)}`;
};

// ── LOS DATOS ────────────────────────────────────────────────────

export const logoDelBanco = banco => bancoAvatar(banco);

/** La ficha de la cuenta: la suya, la tarjeta, "Con otra cuenta" o la pregunta. */
export function htmlFichaCuenta(m, { cuentas, tarjetas, pregunta }) {
  const id = String(m.cuentaId ?? '');
  const c = cuentas.find(x => x.id === id);
  const t = tarjetas.find(x => TARJETA_PREFIJO + x.id === id);
  const contenido = m.bancoNuevo ? `${bancoAvatar(m.bancoNuevo)}<span>${esc(m.bancoNuevo)}</span>`
    : c ? `${bancoAvatar(c.banco, c.icono)}<span>${esc(c.nombre)}</span>`
      : t ? `${icon('deudas')}<span>${esc(t.descripcion || 'Tarjeta')}</span>`
        : `${icon('cuentas')}<span>${m.cuentaId === '' ? 'Con otra cuenta' : pregunta}</span>`;
  return htmlFicha('cuenta', contenido, { accion: 'mano-hoja' });
}

export const ficha = (hoja, icono, texto, opciones = {}) => htmlFicha(hoja, `${icono ? icon(icono) : ''}<span>${esc(texto)}</span>`, { accion: 'mano-hoja', ...opciones });

/** Dos respuestas cortas, una al lado de la otra ("Lo pago yo" / "Se descuenta solo"). */
export const fichaQueCambia = (campo, icono, texto, valor) => `<button type="button" class="ano-ficha" data-action="mano-poner" data-campo="${campo}" data-valor="${valor}">${icon(icono)}<span>${esc(texto)}</span>${icon('cambia')}</button>`;

/** Lo que ayuda a decidir, en una línea. */
export const htmlDetalle = html => (html ? `<p class="mano-detalle">${icon('info')}<span>${html}</span></p>` : '');

export const htmlAviso = a => (a ? `
  <section class="mano-aviso" role="status">
    ${icon(a.suave ? 'info' : 'alert')}<div class="mano-textos"><b>${esc(a.titulo)}</b><span>${esc(a.texto)}</span></div>
    ${a.botones.length ? `<div class="mano-aviso__botones">${a.botones.map(b => `<button type="button" data-action="${b.accion}"${_datos(b.datos)}>${esc(b.texto)}</button>`).join('')}</div>` : ''}
  </section>` : '');

const _fila = x => ('puesto' in x
  ? `<button type="button" role="switch" class="mano-fila" data-action="mano-poner" data-campo="${x.campo}" data-valor="${x.puesto ? '' : '1'}" aria-checked="${x.puesto}">${icon(x.icono)}<span class="mano-fila__rotulo">${x.rotulo}</span><span class="mano-switch" aria-hidden="true"></span></button>`
  : `<button type="button" class="mano-fila" data-action="mano-hoja" data-hoja="${x.hoja}" aria-haspopup="dialog">${icon(x.icono)}<span class="mano-fila__rotulo">${x.rotulo}</span><b>${esc(x.valor || 'Agregar')}</b>${icon('chevron-right')}</button>`);

/** Datos que casi siempre hay a mano, con su pregunta. */
export const htmlGrupo = (titulo, sub, filas) => `
  <section class="mano-cual">
    <h3>${titulo}</h3><p class="mano-cual__sub">${sub}</p>
    <div class="mano-caja">${filas.map(_fila).join('')}</div>
  </section>`;

/** "Agregar más datos": lo que no hace falta para guardar. */
export function htmlMas(filas, abierto) {
  if (!filas.length) return '';
  const n = filas.filter(x => (x.valor || x.puesto) && !x.deSiempre).length;
  const texto = n ? `${n === 1 ? 'Un dato agregado' : `${n} datos agregados`}` : 'Agregar más datos';
  return `<div class="mano-mas"${abierto ? ' data-abierto' : ''}>
    <button type="button" class="mano-mas__ver" data-action="mano-mas" aria-expanded="${abierto}">${icon(abierto ? 'chevron-up' : 'chevron-down')}<span>${texto}</span></button>
    ${abierto ? filas.map(_fila).join('') : ''}
  </div>`;
}

/** Cómo queda y el botón. */
export const htmlPie = (queda, texto) => `
  ${queda ? `<p class="mano-queda" id="mano-queda">${icon(queda.startsWith('¿') ? 'agenda' : queda.endsWith('pasado.') ? 'alert' : 'check-circle')}<span>${queda}</span></p>` : ''}
  ${boton({ texto, accion: 'mano-guardar' })}`;

// ── LAS HOJAS CHICAS ─────────────────────────────────────────────

const _MESES = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];
const _LARGOS = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];

/** Para cuándo: un mes, sin pedir el día. @param {{ anio: number, hasta: string|null, hoyISO: string, sin: string }} d */
export const htmlHojaMes = ({ anio, hasta, hoyISO, sin }) => `
  <div class="mano-anio">
    <button type="button" class="ano-ficha" data-action="mano-anio" data-valor="${anio - 1}" aria-label="${anio - 1}"${anio <= Number(hoyISO.slice(0, 4)) ? ' disabled' : ''}>${icon('arrow-left')}</button>
    <b aria-live="polite">${anio}</b>
    <button type="button" class="ano-ficha" data-action="mano-anio" data-valor="${anio + 1}" aria-label="${anio + 1}">${icon('arrow-right')}</button>
  </div>
  <div class="ano-dias ano-dias--cuotas">${_MESES.map((mes, i) => {
    const ym = `${anio}-${String(i + 1).padStart(2, '0')}`;
    return `<button type="button" class="ini-boton" data-action="mano-mes" data-valor="${ym}" aria-pressed="${Boolean(hasta?.startsWith(ym))}" aria-label="${_LARGOS[i]} de ${anio}"${ym <= hoyISO.slice(0, 7) ? ' disabled' : ''}>${mes}</button>`;
  }).join('')}</div>
  <button type="button" class="ano-enlace" data-action="mano-mes" data-valor="">${sin}</button>`;

/** El día del mes en que se paga una deuda. */
export const htmlHojaDia = (elegido, sin) => `
  <div class="fijo-opciones fijo-opciones--dias" role="group" aria-label="Qué día">${Array.from({ length: 31 }, (_, i) => `<button type="button" data-action="mano-poner" data-campo="diaPago" data-valor="${i + 1}" aria-pressed="${i + 1 === elegido}" aria-label="Día ${i + 1}">${i + 1}</button>`).join('')}</div>
  <button type="button" class="ano-enlace" data-action="mano-poner" data-campo="diaPago" data-valor="">${sin}</button>`;

/** Una sola casilla: pesos, porcentaje o texto. @param {{ tipo: 'pesos'|'porcentaje'|'texto', rotulo: string, valor: any }} d */
export const htmlHojaCasilla = ({ tipo, rotulo, valor }) => `
  <div class="ano-dato"><label for="mano-casilla">${rotulo}</label>${tipo === 'texto'
    ? `<input type="text" id="mano-casilla" class="ano-dato__texto" maxlength="120" autocomplete="off" value="${esc(valor ?? '')}">`
    : `<span class="ano-falta__campo">${tipo === 'pesos' ? '<span aria-hidden="true">$</span>' : ''}<input type="text" id="mano-casilla" inputmode="${tipo === 'pesos' ? 'numeric' : 'decimal'}" autocomplete="off"${tipo === 'pesos' ? ' data-miles' : ' placeholder="0"'} value="${esc(tipo === 'pesos' ? miles(valor || '') : valor ?? '')}">${tipo === 'porcentaje' ? '<span aria-hidden="true">%</span>' : ''}</span>`}
  </div><p class="mano-casilla-error" id="mano-casilla-error" role="alert"></p>`;

const _chip = (accion, campo, valor, texto, elegido, dicho = '') => `<button type="button" data-action="${accion}" data-campo="${campo}" data-valor="${valor}" aria-pressed="${elegido}"${dicho ? ` aria-label="${dicho}"` : ''}>${texto}</button>`;

/** Al mes o al año. */
export const htmlUnidad = unidad => `<div class="fijo-opciones" role="group" aria-label="Cada cuánto">${[['mensual', 'Al mes'], ['EA', 'Al año']].map(([v, t]) => _chip('mano-unidad', 'interesUnidad', v, t, v === unidad)).join('')}</div>`;

const _SEMANA = [[1, 'Lunes'], [2, 'Martes'], [3, 'Miércoles'], [4, 'Jueves'], [5, 'Viernes'], [6, 'Sábado'], [0, 'Domingo']];

/** "¿Cuándo llega?", de un ingreso. @param {import('./mano-datos.js').Llega} d */
export function htmlLlega({ frecuencia, dia, semana }) {
  const chip = (campo, valor, texto, elegido, dicho) => _chip('mano-llega', campo, valor, texto, elegido, dicho);
  const que = {
    'Única vez': () => htmlCalendario(),
    Semanal: () => `<div class="fijo-opciones" role="group" aria-label="Qué día">${_SEMANA.map(([v, t]) => chip('semana', v, t, v === semana)).join('')}</div>`,
    Quincenal: () => `<div class="fijo-opciones" role="group" aria-label="Qué días">${[[15, '15 y 30'], [1, '1 y 16'], [5, '5 y 20']].map(([v, t]) => chip('dia', v, t, v === dia)).join('')}</div>`,
    Mensual: () => `<div class="fijo-opciones fijo-opciones--dias" role="group" aria-label="Qué día">${Array.from({ length: 31 }, (_, i) => chip('dia', i + 1, i + 1, i + 1 === dia, `Día ${i + 1}`)).join('')}</div>`,
  };
  return `
  <h4 class="ano-titulo">Cada cuánto</h4>
  <div class="fijo-opciones" role="group" aria-label="Cada cuánto">${[['Única vez', 'Solo una vez'], ['Semanal', 'Semana'], ['Quincenal', 'Quincena'], ['Mensual', 'Mes']].map(([v, t]) => chip('frecuencia', v, t, v === frecuencia)).join('')}</div>
  <h4 class="ano-titulo">Qué día</h4>${que[frecuencia]()}`;
}

/** Lo que se sabe de cada cosa que ya existe. */
export const subDe = (tipo, x, plata) => (tipo === 'abono' ? `Debes ${esc(plata(x.debe))}.${x.cuota ? ` Cuota ${esc(f(x.cuota))}` : ''}`
  : tipo === 'me-pagaron' ? `Te debe ${esc(plata(x.debe))}` : `Llevas ${esc(plata(x.lleva))} de ${esc(f(x.meta))}`);
