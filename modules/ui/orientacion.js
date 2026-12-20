/**
 * orientacion.js - la orientación del teléfono (ORI.1, ADR 215).
 *
 * Que cada lugar se explique solo y diga a dónde ir cuando lo que se busca
 * vive en otro. Tres piezas, todas puras salvo el cableado del final:
 *
 * - La hoja "¿Para qué sirve?" (D2): la abre el (?) del encabezado, con datos
 *   o sin ellos. Arriba el texto aprobado del ADR 016 (que en el teléfono deja
 *   de ser el vacío), luego lo que conviene saber y las filas que llevan al
 *   lugar correcto.
 * - El puente (D3): una fila punteada que habla con la duda ("¿Alguien te
 *   debe a ti?") y nombra la ruta tal como se ve en la barra ("Más › Me
 *   deben"). La teja lleva el color y el ícono del destino.
 * - La primera visita (D4): qué lugares ya abriste, en `S.config` con lectura
 *   defensiva, para separar "es la primera vez" de "ya lo conoces y sigue
 *   vacío".
 *
 * Solo existe bajo 1024px: el (?) no se ve en escritorio, que no cambia.
 */

import { S } from '../core/state.js';
import { seOfreceLugar } from '../infra/nivel.js';
import { save } from '../core/storage.js';
import { esc } from '../infra/utils.js';
import { icon } from '../infra/icons.js';
import { htmlTinoSol } from '../infra/ilustraciones.js';
import { navigate } from '../infra/router.js';
import { PROPOSITOS_SECCION } from './proposito.js';
import { registrarAccion } from './actions.js';
import { abrirModal, cerrarModal } from './modales.js';

/**
 * Cada lugar del teléfono: su nombre, la ruta como se ve en la barra y su
 * teja (color e ícono). La clave es el hash del lugar.
 */
export const LUGARES = Object.freeze({
  gast:        { nombre: 'Día a día',   ruta: 'Gastos › Día a día', dom: 'gastos',      icono: 'gastos' },
  fijos:       { nombre: 'Fijos',       ruta: 'Gastos › Fijos',     dom: 'agenda',      icono: 'recurring' },
  deudas:      { nombre: 'Deudas',      ruta: 'Gastos › Deudas',    dom: 'compromisos', icono: 'deudas' },
  presupuesto: { nombre: 'Límites',     ruta: 'Gastos › Límites',   dom: 'presupuesto', icono: 'presupuesto' },
  fondo:       { nombre: 'Fondo',       ruta: 'Ahorro › Fondo',     dom: 'ahorro',      icono: 'ahorro' },
  apartados:   { nombre: 'Reservas',    ruta: 'Ahorro › Reservas',  dom: 'ahorro',      icono: 'apartados' },
  metas:       { nombre: 'Metas',       ruta: 'Ahorro › Metas',     dom: 'metas',       icono: 'metas' },
  inversion:   { nombre: 'Inversión',   ruta: 'Ahorro › Inversión', dom: 'inversion',   icono: 'inversion' },
  tesoreria:   { nombre: 'Mis cuentas', ruta: 'Más › Mis cuentas',  dom: 'tesoreria',   icono: 'cuentas' },
  personales:  { nombre: 'Me deben',    ruta: 'Más › Me deben',     dom: 'personales',  icono: 'personales' },
  movimientos: { nombre: 'Movimientos', ruta: 'Más › Movimientos',  dom: '',            icono: 'saldo' },
  agenda:      { nombre: 'Calendario',  ruta: 'Más › Calendario',   dom: 'agenda',      icono: 'agenda' },
  analisis:    { nombre: 'Análisis',    ruta: 'Más › Análisis',     dom: 'analisis',    icono: 'analisis' },
});

/** Los cuatro lugares de Ahorro, con lo que los distingue (D2). */
const _AHORRO = [
  ['fondo', 'Para lo que no esperas', 'Aportar no descuenta saldo'],
  ['apartados', 'Para lo que sabes que viene', 'Sale de la cuenta que elijas'],
  ['metas', 'Para algo que quieres lograr', 'Sale de la cuenta que elijas · tus aportes salen en Calendario'],
  ['inversion', 'Para hacer crecer lo que no necesitas pronto', 'Sale de la cuenta, si la eliges'],
];
const _GRUPO_AHORRO = { titulo: 'En Ahorro hay cuatro lugares', filas: _AHORRO, corto: true };

/** Cuántos lugares, en palabras, para el título de Ahorro cuando el nivel deja menos (ADR 230 D12). */
const _CUANTOS = ['', 'un lugar', 'dos lugares', 'tres lugares', 'cuatro lugares'];

/** Lo que se llena solo dice de dónde se llena (D2): dónde se anota cada cosa. */
const _SE_ANOTA = {
  titulo: 'Se llena con lo que anotas en',
};

/**
 * El contenido de cada hoja. `texto` es el aprobado del ADR 016 (Fijos y
 * Deudas parten el de "Por pagar" en sus dos mitades; Movimientos no tenía).
 * `tambien`: dónde más se ve lo que se anota aquí. `grupo`: filas que llevan
 * a otro lugar, cada una `[hash, para qué, nota?]`.
 */
export const HOJAS_PARA_QUE = Object.freeze({
  gast: {
    texto: PROPOSITOS_SECCION.gast.texto,
    tambien: [['movimientos'], ['presupuesto'], ['analisis'], ['tesoreria', 'Saldo de tu cuenta']],
    grupo: { titulo: 'No va aquí', filas: [
      ['fijos', 'Lo que pagas cada mes: arriendo, servicios'],
      ['deudas', 'Cuotas de créditos y lo que debes'],
      ['personales', 'Dinero que prestaste'],
    ] },
    boton: 'El botón + de abajo registra un gasto aquí.',
  },
  fijos: {
    texto: '¿Se te ha pasado un pago? Aquí está lo que pagas cada mes: el arriendo, los servicios y las suscripciones. Un solo lugar para saber qué falta pagar este mes.',
    bueno: ['Cuando pagas un fijo, queda como gasto en Movimientos.'],
    tambien: [['agenda'], ['movimientos'], ['fondo', 'Los meses del Fondo']],
    grupo: { titulo: 'No va aquí', filas: [
      ['deudas', 'La cuota de un crédito: ahí ves cuánto te falta'],
      ['gast', 'Lo que pagas una sola vez'],
    ] },
    boton: 'El botón + de abajo agrega un gasto fijo o una deuda.',
  },
  deudas: {
    texto: '¿Pagas y pagas y la deuda no baja? Aquí están tus deudas con su plan de salida para que pagues menos intereses. Un solo lugar para saber cuánto debes y en qué orden conviene pagar.',
    bueno: ['Aquí va lo que tú debes. Lo que otros te deben va en Me deben.', 'La tarjeta de crédito también aparece en Mis cuentas.'],
    tambien: [['agenda'], ['movimientos'], ['analisis', 'Tu situación']],
    grupo: { titulo: 'No va aquí', filas: [
      ['personales', 'Lo que otros te deben a ti'],
      ['fijos', 'Un servicio que pagas cada mes'],
    ] },
    boton: 'El botón + de abajo agrega un gasto fijo o una deuda.',
  },
  presupuesto: {
    texto: PROPOSITOS_SECCION.presupuesto.texto,
    bueno: ['Un límite se mide con lo que anotas en Día a día.', 'Finko te avisa cuando llegues al 75 % del límite.'],
    grupo: { titulo: '¿Buscabas otra cosa?', filas: [
      ['gast', 'Donde anotas cada gasto'],
      ['apartados', 'Para apartar dinero de un gasto que ya sabes que viene'],
    ] },
    boton: 'El botón + de abajo crea un límite aquí.',
  },
  fondo: {
    texto: PROPOSITOS_SECCION.ahorro.texto,
    bueno: ['Este dinero sigue en tus cuentas: solo queda apartado.', 'Los meses se miden con tus gastos fijos.'],
    grupo: _GRUPO_AHORRO,
    boton: 'El botón + de abajo empieza tu fondo o aporta a él.',
  },
  apartados: {
    texto: PROPOSITOS_SECCION.apartados.texto,
    bueno: ['Al aportar, el dinero sale de la cuenta que elijas.'],
    grupo: _GRUPO_AHORRO,
    boton: 'El botón + de abajo crea una reserva aquí.',
  },
  metas: {
    texto: PROPOSITOS_SECCION.metas.texto,
    bueno: ['Al aportar, el dinero sale de la cuenta que elijas.'],
    grupo: _GRUPO_AHORRO,
    boton: 'El botón + de abajo crea una meta aquí.',
  },
  inversion: {
    texto: PROPOSITOS_SECCION.inversion.texto,
    bueno: ['Antes de invertir, conviene tener tu fondo de emergencia completo.'],
    grupo: _GRUPO_AHORRO,
    boton: 'El botón + de abajo registra una inversión aquí.',
  },
  tesoreria: {
    texto: PROPOSITOS_SECCION.tesoreria.texto,
    bueno: ['La tarjeta de crédito es dinero prestado: también aparece en Deudas.', 'Tu ingreso fijo también va aquí: Calendario e Inicio lo usan.'],
    tambien: [['movimientos'], ['analisis', 'Tu situación']],
    grupo: { titulo: '¿Buscabas otra cosa?', filas: [
      ['deudas', 'Lo que debes, con su plan de salida'],
      ['personales', 'Dinero que prestaste'],
    ] },
    boton: 'El botón + de abajo agrega una cuenta aquí.',
  },
  personales: {
    texto: PROPOSITOS_SECCION.personales.texto,
    bueno: ['Aquí va lo que otros te deben. Lo que tú debes va en Deudas.', 'Toca el círculo cuando te paguen, aunque sea una parte.'],
    tambien: [['movimientos'], ['analisis', 'Tu situación']],
    grupo: { titulo: 'No va aquí', filas: [
      ['deudas', 'Lo que tú le debes a alguien'],
    ] },
    boton: 'El botón + de abajo registra un préstamo aquí.',
  },
  movimientos: {
    texto: '¿Dónde quedó ese pago? Movimientos guarda todo lo que mueve tu dinero, por fecha: gastos, ingresos, pagos, transferencias, aportes y préstamos. Aquí no se anota: se llena solo con lo que registras en otros lugares, y después puedes buscar cualquiera.',
    grupo: { ..._SE_ANOTA, filas: [
      ['gast', 'Lo que compras en el día'],
      ['fijos', 'Lo que pagas cada mes'],
      ['tesoreria', 'Tus cuentas, tu ingreso y las transferencias'],
    ] },
    boton: 'El botón + de abajo abre Registrar.',
  },
  agenda: {
    texto: PROPOSITOS_SECCION.agenda.texto,
    grupo: { ..._SE_ANOTA, filas: [
      ['fijos', 'Lo que pagas cada mes'],
      ['deudas', 'Las cuotas de tus deudas'],
      ['tesoreria', 'El día en que te pagan'],
      ['metas', 'El plan de aportes de tus metas'],
    ] },
    boton: 'El botón + de abajo abre Registrar.',
  },
  analisis: {
    texto: PROPOSITOS_SECCION.analisis.texto,
    grupo: { ..._SE_ANOTA, filas: [
      ['gast', 'Tus gastos'],
      ['tesoreria', 'Lo que tienes'],
      ['deudas', 'Lo que debes'],
    ] },
    boton: 'El botón + de abajo abre Registrar.',
  },
});

// ── PURAS ────────────────────────────────────────────────────────

/**
 * El lugar de un hash ('#fijos' o 'fijos'), o '' si no tiene hoja.
 * @param {string} hash
 * @returns {string}
 */
export function lugarDeHash(hash) {
  const h = String(hash ?? '').replace(/^#/, '').split(/[?&]/)[0];
  return Object.hasOwn(HOJAS_PARA_QUE, h) ? h : '';
}

/**
 * El título de la hoja: el nombre del lugar, salvo el Fondo, que se llama
 * entero como en su texto.
 * @param {string} lugar
 * @returns {string}
 */
export function tituloParaQue(lugar) {
  if (lugar === 'fondo') return '¿Para qué sirve el Fondo de emergencia?';
  return `¿Para qué sirve ${LUGARES[lugar]?.nombre ?? ''}?`;
}

/** La teja de un lugar: su color y su ícono. */
function _teja(lugar, clase) {
  const l = LUGARES[lugar];
  const dom = l?.dom ? ` data-dom="${l.dom}"` : '';
  return `<span class="cat-teja ${clase}"${dom} aria-hidden="true">${icon(l?.icono ?? 'info')}</span>`;
}

/**
 * Un puente (D3): la fila punteada que lleva al lugar correcto. Habla con la
 * duda (`pregunta`) y nombra el destino (`destino`, por defecto la ruta del
 * lugar). Navega con su `href`; si trae `accion`, la fila es un botón con ese
 * `data-action` y sus `datos` (llega con el formulario abierto).
 *
 * @param {{ lugar: string, pregunta: string, destino?: string, accion?: string, datos?: Record<string, string>, clase?: string }} p
 * @returns {string}
 */
export function htmlPuente({ lugar, pregunta, destino = null, accion = '', datos = {}, clase = '' }) {
  const ruta = destino ?? `Eso va en ${LUGARES[lugar]?.ruta ?? ''}`;
  const extra = Object.entries(datos).map(([k, v]) => ` data-${esc(k)}="${esc(v)}"`).join('');
  const cuerpo = `
        ${_teja(lugar, 'puente__teja')}
        <span class="puente__t">${esc(pregunta)} <strong>${esc(ruta)}</strong></span>
        ${icon('chevron-right', 'icon puente__seguir')}`;
  const cls = `puente${clase ? ` ${esc(clase)}` : ''}`;
  return accion
    ? `<button type="button" class="${cls}" data-action="${esc(accion)}" data-lugar="${esc(lugar)}"${extra}>${cuerpo}
      </button>`
    : `<a class="${cls}" href="#${esc(lugar)}"${extra}>${cuerpo}
      </a>`;
}

/**
 * "Ver para qué sirve" (D4): el enlace al pie del vacío en la primera visita.
 * @param {string} lugar
 * @returns {string}
 */
export function htmlVerParaQue(lugar) {
  return `<button type="button" class="ver-para-que" data-action="para-que-sirve" data-lugar="${esc(lugar)}">${icon('ayuda')}Ver para qué sirve</button>`;
}

/**
 * El (?) del encabezado (D2): solo bajo 1024px, en el color de acción. Sin
 * `lugar`, la hoja es la del lugar a la vista (el bloque Gastos y el de
 * Ahorro comparten encabezado entre sus pestañas).
 * @param {string} [clase]
 * @returns {string}
 */
export function htmlBotonAyuda(clase = '') {
  return `<button type="button" class="boton-ayuda${clase ? ` ${esc(clase)}` : ''}" data-action="para-que-sirve" aria-label="Para qué sirve esta pantalla">${icon('ayuda')}</button>`;
}

/**
 * La hoja "¿Para qué sirve?" de un lugar. Pura.
 * @param {string} lugar
 * @returns {string}
 */
export function htmlHojaParaQue(lugar) {
  const h = HOJAS_PARA_QUE[lugar];
  if (!h) return '';
  const bueno = h.bueno?.length ? `
    <h3 class="para-que__k">Bueno saber</h3>
    <ul class="para-que__bueno">${h.bueno.map(t => `<li>${esc(t)}</li>`).join('')}</ul>` : '';
  const tambien = h.tambien?.length ? `
    <h3 class="para-que__k">Lo verás también en</h3>
    <div class="para-que__chips">${h.tambien.map(([l, etiqueta]) => `<a class="para-que__chip" href="#${esc(l)}" data-action="para-que-ir">${esc(etiqueta ?? LUGARES[l].nombre)}</a>`).join('')}</div>` : '';
  // ADR 230 D12: un lugar que el nivel no ofrece no se lista (el propio sí).
  const filasGrupo = (h.grupo?.filas ?? []).filter(([l]) => l === lugar || seOfreceLugar(l));
  const titulo = h.grupo === _GRUPO_AHORRO && filasGrupo.length !== _AHORRO.length
    ? `En Ahorro hay ${_CUANTOS[filasGrupo.length]}`
    : h.grupo?.titulo;
  const filas = filasGrupo.map(([l, para, nota]) => {
    const aqui = l === lugar;
    const nombre = h.grupo.corto ? LUGARES[l].nombre : LUGARES[l].ruta;
    const textos = `
          <span class="para-que__textos">
            <span class="para-que__t">${esc(nombre)}${aqui ? ' · estás aquí' : ''}</span>
            <span class="para-que__s">${esc(para)}</span>${nota ? `
            <span class="para-que__nota">${esc(nota)}</span>` : ''}
          </span>`;
    return aqui
      ? `
        <div class="para-que__fila para-que__fila--aqui">${_teja(l, 'para-que__teja')}${textos}
        </div>`
      : `
        <a class="para-que__fila" href="#${esc(l)}" data-action="para-que-ir">${_teja(l, 'para-que__teja')}${textos}
          ${icon('chevron-right', 'icon para-que__seguir')}
        </a>`;
  }).join('');
  const grupo = filas ? `
    <h3 class="para-que__k">${esc(titulo)}</h3>
    <div class="para-que__filas">${filas}
    </div>` : '';
  return `
    <div class="para-que__cab">
      ${htmlTinoSol('explica', { tamano: 48, clase: 'para-que__tino' })}
      <h2 class="para-que__titulo" id="para-que-titulo">${esc(tituloParaQue(lugar))}</h2>
    </div>
    <p class="para-que__texto">${esc(h.texto)}</p>${bueno}${tambien}${grupo}
    <p class="para-que__boton">${esc(h.boton)}</p>`;
}

// ── PRIMERA VISITA (D4) ──────────────────────────────────────────

/**
 * Los lugares ya abiertos. Lectura defensiva: un estado viejo no trae el
 * campo, y uno raro no rompe nada.
 * @param {typeof S} [state=S]
 * @returns {string[]}
 */
export function lugaresVistos(state = S) {
  const v = state?.config?.seccionesVistas;
  return Array.isArray(v) ? v.filter(x => typeof x === 'string') : [];
}

/** El lugar que se está viendo por primera vez, mientras siga a la vista. */
let _primera = '';

/** El lugar a la vista según el hash. */
const _lugarActual = () => (typeof location === 'undefined' ? '' : lugarDeHash(location.hash));

/**
 * ¿Es la primera vez que se abre `lugar`? La primera vez que se pregunta con
 * el lugar a la vista lo anota como visto, pero sigue diciendo "sí" hasta que
 * se va a otro lugar: el vacío no cambia mientras se mira.
 *
 * @param {string} lugar
 * @param {typeof S} [state=S]
 * @returns {boolean}
 */
export function esPrimeraVisita(lugar, state = S) {
  if (_primera === lugar && _lugarActual() === lugar) return true;
  const vistos = lugaresVistos(state);
  if (vistos.includes(lugar)) return false;
  if (_lugarActual() !== lugar) return true;
  if (state.config) {
    state.config.seccionesVistas = [...vistos, lugar];
    save();
  }
  _primera = lugar;
  return true;
}

/** Al ir a otro lugar, la primera visita en curso termina. */
export function alCambiarDeLugar() {
  if (_lugarActual() !== _primera) _primera = '';
}

/** Solo para pruebas: olvida la primera visita en curso. */
export function _reiniciarPrimeraVisita() {
  _primera = '';
}

// ── EL VACÍO CORTO (D1, D4, D6) ──────────────────────────────────

/**
 * Un botón del vacío: navega si trae `href`, si no dispara su `accion`. El
 * secundario viste el color de su lugar (`dom`, ADR 107 D1).
 */
function _botonVacio({ texto, accion = '', href = '', icono = 'plus', dom = '' }, cls) {
  const ic = icono ? icon(icono) : '';
  const d = dom ? ` data-dom="${esc(dom)}"` : '';
  return href
    ? `<a class="${cls}" href="${esc(href)}"${d}>${ic}${esc(texto)}</a>`
    : `<button type="button" class="${cls}" data-action="${esc(accion)}"${d}>${ic}${esc(texto)}</button>`;
}

/**
 * El vacío de un lugar en el teléfono (D1): Tino con su pose al lado del
 * título, una línea con un ejemplo y la acción, que hace lo mismo que el +
 * de la barra. La primera visita (D4) trae la línea, Tino grande y "Ver para
 * qué sirve"; al volver queda el título, Tino pequeño y la acción más arriba.
 * El tamaño de Tino según el ancho y la letra (D6) lo pone el CSS.
 *
 * Marca el lugar como visto si está a la vista: llamarla solo bajo 1024px.
 *
 * @param {{
 *   lugar: string, pose: string, titulo: string, linea?: string,
 *   lineaFija?: boolean,
 *   primaria?: { texto: string, accion?: string, href?: string, icono?: string } | null,
 *   secundaria?: { texto: string, accion?: string, href?: string, icono?: string } | null,
 *   extra?: string, pie?: string, puentes?: string[], suelto?: boolean,
 *   state?: typeof S,
 * }} p - `extra` va dentro de la tarjeta, bajo el título; `pie`, bajo la
 *   acción; `lineaFija` deja la línea también al volver (cuando es la razón
 *   del botón). Sin `primaria` no hay botón: la acción va en `pie` (los
 *   tipos de Mis cuentas, ORI.1c); `suelto` quita la tarjeta.
 * @returns {string}
 */
export function htmlVacioCorto({
  lugar, pose, titulo, linea = '', lineaFija = false, primaria = null, secundaria = null,
  extra = '', pie = '', puentes = [], suelto = false, state = S,
}) {
  const primera = esPrimeraVisita(lugar, state);
  const id = `vacio-${esc(lugar)}-titulo`;
  const verLinea = linea && (primera || lineaFija);
  const dom = LUGARES[lugar]?.dom ? ` data-dom="${LUGARES[lugar].dom}"` : '';
  return `
    <section class="vacio-corto${suelto ? ' vacio-corto--suelto' : ''}" data-lugar="${esc(lugar)}"${dom} data-visita="${primera ? 'primera' : 'vuelta'}" aria-labelledby="${id}">
      <div class="vacio-corto__tarjeta">
        <div class="vacio-corto__cab">
          ${htmlTinoSol(pose, { tamano: primera ? 104 : 56, clase: 'vacio-corto__tino' })}
          <div class="vacio-corto__textos">
            <h2 class="vacio-corto__titulo" id="${id}">${esc(titulo)}</h2>${verLinea ? `
            <p class="vacio-corto__linea">${esc(linea)}</p>` : ''}
          </div>
        </div>${extra}
      </div>${primaria ? `
      <div class="vacio-corto__acciones">
        ${_botonVacio(primaria, 'btn btn-primary vacio-corto__primaria')}${secundaria ? `
        ${_botonVacio(secundaria, 'btn-dominio vacio-corto__secundaria')}` : ''}
      </div>` : ''}${pie}${puentes.join('')}${primera ? `
      ${htmlVerParaQue(lugar)}` : ''}
    </section>`;
}

// ── DOM ──────────────────────────────────────────────────────────

function _abrir(el) {
  const lugar = lugarDeHash(el?.dataset?.lugar || location.hash);
  const hoja = document.getElementById('modal-para-que');
  const cuerpo = document.getElementById('para-que-body');
  if (!lugar || !hoja || !cuerpo) return;
  cuerpo.innerHTML = htmlHojaParaQue(lugar);
  hoja.dataset.lugar = lugar;
  abrirModal(hoja);
}

/** Se llama una vez desde bootstrap.js. */
export function initOrientacion() {
  window.addEventListener('hashchange', alCambiarDeLugar);
  registrarAccion('para-que-sirve', _abrir);
  // Las filas y chips de la hoja son enlaces: cierran la hoja y el hash hace
  // el resto. Si el destino es el lugar de la hoja, solo la cierra.
  registrarAccion('para-que-ir', (el, e) => {
    const overlay = el.closest('.modal-overlay');
    if (overlay) cerrarModal(overlay);
    const destino = lugarDeHash(el.getAttribute('href'));
    if (!destino) return;
    e?.preventDefault?.();
    navigate(destino);
  });
}
