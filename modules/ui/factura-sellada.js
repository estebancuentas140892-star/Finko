/**
 * factura-sellada.js - la factura de un gasto, con el sello de Finko (ADR 381
 * D1, D3 y D5). Sale al aprobar, como la que imprimen en la caja, y es la que
 * se abre después al tocar ese gasto. Se lee; se corrige en `recibo-gasto.js`.
 */

import { S } from '../core/state.js';
import { save } from '../core/storage.js';
import { TARJETA_PREFIJO } from '../core/constants.js';
import { filasDelCobro } from '../infra/cobro-textos.js';
import { isotipo } from '../infra/icons.js';
import { nivelActual } from '../infra/nivel.js';
import { montosOcultos } from '../infra/privacidad.js';
import { SALDO_MASCARA } from '../infra/render.js';
import { diaCorto, esc, f, hoy } from '../infra/utils.js';
import { nombreDelGasto, origenDelGasto } from '../dominio/gastos/dia.js';
import { borrarGasto } from '../dominio/gastos/index.js';
import { dispatch, registrarAccion } from './actions.js';
import { boton } from './anotar-vista.js';
import { htmlFacturaBarras } from './factura.js';
import { abrirModal, cerrarModal } from './modales.js';
import { mostrarToast } from './toast.js';

const _el = id => document.getElementById(id);
const _overlay = () => _el('modal-factura');
/** Sigue el ojo de la sección que está a la vista (ADR 166). */
const plata = n => (montosOcultos() ? SALDO_MASCARA : f(n));
const _quieto = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches === true;

/** Lo que está abierto: el gasto y, si acaba de salir, lo que se puede hacer con él. */
let _f = {};
let _anima = [];

// ── EL PAPEL ─────────────────────────────────────────────────────

const _MESES = ['ENE', 'FEB', 'MAR', 'ABR', 'MAY', 'JUN', 'JUL', 'AGO', 'SEP', 'OCT', 'NOV', 'DIC'];

/** Lo que le falta de tinta a un sello de caucho: puntos en espiral, siempre los mismos. */
const _GASTADO = Array.from({ length: 46 }, (_, i) => {
  const [a, r] = [i * 137.5, 8 + ((i * 29) % 50)];
  return `<circle cx="${(64 + Math.cos(a) * r).toFixed(1)}" cy="${(64 + Math.sin(a) * r).toFixed(1)}" r="${(0.5 + (i % 4) * 0.3).toFixed(1)}"/>`;
}).join('');

/** El sello, con el día del gasto. @param {string} fecha ISO */
export function htmlSello(fecha) {
  const [, mes, dia] = String(fecha).split('-').map(Number);
  return `<svg class="fsel__sello" viewBox="0 0 128 128" role="img" aria-label="Sello de Finko: anotado"><defs><path id="fsel-aro" d="M64 64m-46 0a46 46 0 1 1 92 0a46 46 0 1 1-92 0"/><mask id="fsel-gastado"><rect width="128" height="128" fill="white"/><g fill="black">${_GASTADO}</g></mask><filter id="fsel-tinta"><feFlood class="fsel__tinta"/><feComposite in2="SourceAlpha" operator="in"/></filter></defs>
    <g mask="url(#fsel-gastado)" fill="currentColor"><circle cx="64" cy="64" r="60" fill="none" stroke="currentColor" stroke-width="4"/><circle cx="64" cy="64" r="40" fill="none" stroke="currentColor" stroke-width="1.6"/>
    <text font-size="13" textLength="284" lengthAdjust="spacing"><textPath href="#fsel-aro">FINKO · FINKO · FINKO · FINKO ·</textPath></text>
    <g filter="url(#fsel-tinta)"><svg x="53" y="28" width="22" height="26">${isotipo()}</svg></g>
    <rect class="fsel__franja" x="8" y="58" width="112" height="25" rx="4" stroke="currentColor" stroke-width="2.6"/><text x="64" y="76.5" text-anchor="middle" font-size="17" letter-spacing="1.2">ANOTADO</text>
    <text x="64" y="96" text-anchor="middle" font-size="11.5">${mes ? `${dia} ${_MESES[mes - 1]}` : ''}</text></g></svg>`;
}

/** Con qué se pagó y, recién anotado, cómo quedó. @returns {[string, string][]} */
function _filasDeLaCuenta(g, recien) {
  const id = origenDelGasto(g);
  const tarjeta = (S.compromisos ?? []).find(c => TARJETA_PREFIJO + c.id === id);
  if (tarjeta) {
    return [['Pagaste con', tarjeta.descripcion || 'Tarjeta'], ...(Number(g.cuotas) > 1 ? [['Cuotas', String(g.cuotas)]] : []), ...(recien ? [['Debes', plata(Number(tarjeta.saldoTotal) || 0)]] : [])];
  }
  const cuenta = (S.cuentas ?? []).find(c => c.id === id);
  return [['Pagaste con', cuenta?.nombre ?? 'Otra cuenta'], ...(recien && cuenta && !g.sinEfectoSaldo ? [['Te quedan', plata(Number(cuenta.saldo) || 0)]] : [])];
}

/**
 * La factura de un gasto, en su papel. Cada dato va en su casilla.
 * @param {object} g
 * @param {{ recien?: boolean }} [d] `recien`: dice también cómo quedó la cuenta. Después ya cambió, y no se dice.
 */
export function htmlFacturaSellada(g, { recien = false } = {}) {
  const valor = plata(g.monto);
  const filas = [
    ['Categoría', g.categoria ?? 'Otros'],
    ..._filasDeLaCuenta(g, recien),
    ['Fecha', diaCorto(g.fecha, hoy())],
    ...(g.moneda && !montosOcultos() ? filasDelCobro(g, nivelActual()) : []),
    ...(g.adjuntoId ? [['Foto', 'Guardada']] : []),
  ];
  return `
    <article class="fac fsel__papel"${filas.length > 5 ? ' data-larga' : ''} aria-label="Factura de tu gasto">
      <div class="fac__hoja">
        <div class="fac__cab"><span>${isotipo()}Finko</span><b>Gasto</b></div>
        <p class="fsel__que">${esc(nombreDelGasto(g))}</p>
        <p class="fac__cuanto fsel__total"><span class="fac__total">Total</span><b style="--n:${valor.length}">${esc(valor)}</b></p>
        ${filas.map(([rotulo, dato]) => `<p class="fac__fila"><span>${esc(rotulo)}</span> <b>${esc(dato)}</b></p>`).join('')}
        <div class="fsel__pie"><span aria-hidden="true">${htmlFacturaBarras(g.id)}</span>${htmlSello(g.fecha)}</div>
        <p class="fsel__legal"><span>Tu registro en Finko</span> <span>No es comprobante de pago</span></p>
      </div>
    </article>`;
}

// ── LOS MOVIMIENTOS (D5) ─────────────────────────────────────────

const _corre = (el, cuadros, opciones) => { const a = el.animate(cuadros, { fill: 'both', ...opciones }); _anima.push(a); return a; };

/** Un toque la termina: nadie espera la animación. */
function _terminarYa() {
  for (const a of _anima) a.finish();
  _anima = [];
  delete _overlay().dataset.sale;
}

/** El sello cae, y el papel lo siente. */
function _golpe(papel, espera, dura) {
  _corre(papel.querySelector('.fsel__sello'), [
    { transform: 'rotate(-26deg) scale(2.6)', opacity: 0 }, { transform: 'rotate(-13deg) scale(0.94)', opacity: 1, offset: 0.72 }, { transform: 'rotate(-13deg) scale(1)', opacity: 1 },
  ], { delay: espera, duration: dura, easing: 'cubic-bezier(0.5, 0, 0.9, 0.6)' });
  _corre(papel.firstElementChild, [{ transform: 'none' }, { transform: 'translateY(5px) rotate(0.5deg)' }, { transform: 'none' }], { delay: espera + dura * 0.72, duration: 190 }).onfinish = _terminarYa;
}

/** Sale por la ranura: a saltos la primera del día; después, de una vez. */
function _imprimir(papel) {
  const primera = S.config.facturaVista !== hoy();
  if (primera) { S.config.facturaVista = hoy(); save(); }
  const alto = papel.offsetHeight + 20;
  if (!primera) {
    _corre(papel, [{ transform: `translateY(${-alto}px)` }, { transform: 'none' }], { duration: 240, easing: 'cubic-bezier(0.2, 0.8, 0.3, 1)' });
    _golpe(papel, 200, 190);
    return;
  }
  const SALTOS = 8;
  const cuadros = Array.from({ length: SALTOS + 1 }, (_, i) => {
    const transform = `translateY(${-alto * (1 - i / SALTOS)}px)`;
    return [{ transform, offset: i / SALTOS }, ...(i < SALTOS ? [{ transform, offset: (i + 0.35) / SALTOS }] : [])];
  }).flat();
  _corre(papel, cuadros, { duration: 1050, easing: 'linear' });
  _golpe(papel, 1130, 330);
}

/** La fila que se tocó se desenrolla. */
function _desenrollar(papel, fila) {
  const [r, q] = [fila.getBoundingClientRect(), papel.getBoundingClientRect()];
  const corte = `inset(0 0 ${Math.max(0, q.height - r.height)}px 0)`;
  _corre(papel, [{ transform: `translateY(${r.top - q.top}px)`, clipPath: corte, opacity: 0.25 }, { transform: 'none', clipPath: corte, opacity: 1, offset: 0.4 }, { transform: 'none', clipPath: 'inset(0)', opacity: 1 }], { duration: 420, easing: 'cubic-bezier(0.3, 0.7, 0.3, 1)' }).onfinish = _terminarYa;
}

/** "Ver dónde quedó": el papel se enrolla en su renglón de Día a día, que tarda unos cuadros en pintarse. */
function _enrollar(papel, caja, id, espera = 30) {
  const fila = document.querySelector(`#sec-gast.active .dia-gasto[data-id="${CSS.escape(id)}"]`);
  if (!fila) { if (espera) requestAnimationFrame(() => _enrollar(papel, caja, id, espera - 1)); else papel.remove(); return; }
  // La barra de abajo tapa lo último: si el renglón cae ahí, sube.
  if (fila.getBoundingClientRect().bottom > window.innerHeight - 110) fila.scrollIntoView({ block: 'center', behavior: 'instant' });
  const r = fila.getBoundingClientRect();
  papel.animate([
    { transform: 'none', clipPath: 'inset(0)', opacity: 1 },
    { transform: `translateY(${r.top - caja.top}px)`, clipPath: `inset(0 0 ${Math.max(0, caja.height - r.height)}px 0)`, opacity: 0.9, offset: 0.85 },
    { transform: `translateY(${r.top - caja.top}px)`, clipPath: `inset(0 0 ${Math.max(0, caja.height - r.height)}px 0)`, opacity: 0 },
  ], { duration: 440, easing: 'cubic-bezier(0.6, 0, 0.4, 1)', fill: 'both' }).onfinish = () => papel.remove();
}

function _verDonde() {
  const { id } = _f;
  if (_anima.length) _terminarYa();
  const papel = _el('factura-papel').firstElementChild;
  const caja = papel.getBoundingClientRect();
  _cerrar(() => {
    _hacer('ir-a-seccion', { target: 'gast' });
    if (_quieto() || typeof papel.animate !== 'function') return;
    papel.classList.add('fsel__rollo');
    papel.setAttribute('aria-hidden', 'true');
    Object.assign(papel.style, { left: `${caja.left}px`, top: `${caja.top}px`, width: `${caja.width}px` });
    document.body.append(papel);
    _enrollar(papel, caja, id);
  });
}

// ── ABRIR Y CERRAR ───────────────────────────────────────────────

const _par = (a, b) => `<div class="fsel__par">${a}${b}</div>`;
const _apoyo = (texto, accion, icono, metal = '') => boton({ texto, accion, icono, principal: false, datos: metal ? { metal } : {} });

function _pie(g, { recien, otro }) {
  if (!recien) return (g.adjuntoId ? _apoyo('Ver el documento', 'factura-documento', 'doc') : '') + _par(_apoyo('Corregir', 'factura-corregir', 'edit', 'cobre'), _apoyo('Borrar', 'factura-borrar', 'trash', 'rojo'));
  return boton({ texto: 'Ver dónde quedó', accion: 'factura-ver' })
    + (otro ? _par(_apoyo('Deshacer', 'factura-deshacer', 'refresh'), _apoyo('Anotar otro', 'factura-otro', 'plus')) : _apoyo('Deshacer', 'factura-deshacer', 'refresh'));
}

/**
 * @param {string} id El gasto.
 * @param {{ recien?: boolean, titulo?: string, deshacer?: () => void, otro?: () => void, volver?: () => void, despues?: () => void, fila?: HTMLElement|null }} [d]
 *   `recien`: acaba de anotarse. `volver`: a lo que se había llenado, al deshacer. `despues`: lo que se ofrece al cerrar. `fila`: la que se tocó.
 * @returns {boolean} false si ese gasto ya no está.
 */
export function abrirFactura(id, d = {}) {
  const g = (S.gastos ?? []).find(x => x.id === id);
  if (!g) return false;
  _f = { ...d, id };
  const overlay = _overlay();
  overlay.toggleAttribute('data-recien', Boolean(d.recien));
  _el('factura-titulo').textContent = d.titulo ?? (d.recien ? 'Quedó en Día a día' : 'Tu gasto');
  _el('factura-papel').innerHTML = htmlFacturaSellada(g, d);
  _el('factura-pie').innerHTML = _pie(g, d);
  abrirModal(overlay);
  _el('factura-titulo').focus({ preventScroll: true });
  const papel = _el('factura-papel').firstElementChild;
  if (_quieto() || typeof papel.animate !== 'function') return true;
  overlay.dataset.sale = '';
  if (d.recien) _imprimir(papel);
  else if (d.fila?.isConnected) _desenrollar(papel, d.fila);
  else _terminarYa();
  return true;
}

/** Cierra y hace lo que sigue: `luego` o, si solo se cerró, lo que se ofrece al terminar. */
function _cerrar(luego) {
  const { despues } = _f;
  _f = {};
  if (_overlay().hasAttribute('data-open')) cerrarModal(_overlay());
  if (luego) luego(); else despues?.();
}

function _hacer(accion, datos = {}) {
  const puente = document.createElement('button');
  Object.assign(puente.dataset, { action: accion, ...datos });
  dispatch(puente, new Event('click'));
}

function _deshacer() {
  const { deshacer, volver } = _f;
  _cerrar(() => {
    deshacer();
    volver?.();
    mostrarToast({ titulo: 'Deshecho', detalle: volver ? 'Tus datos siguen aquí' : 'Ese gasto ya no cuenta' });
  });
}

function _borrar() {
  const { id } = _f;
  const r = borrarGasto(id);
  _cerrar(() => {
    // Un pago repartido o de algo más: se confirma, con lo que se devuelve.
    if (!r) { _hacer('eliminar-gasto', { id }); return; }
    const cuenta = (S.cuentas ?? []).find(c => c.id === r.cuentaId);
    mostrarToast({
      titulo: `Borraste ${nombreDelGasto(r.gasto)}`,
      detalle: cuenta ? `${cuenta.nombre} vuelve a ${plata(cuenta.saldo)}` : 'Ya no cuenta en este mes',
      accion: { texto: 'Deshacer', alTocar: r.deshacer },
    });
  });
}

/** Se llama una vez desde bootstrap.js. */
export function initFacturaSellada() {
  const overlay = _overlay();
  if (!overlay) return;
  const acciones = {
    'factura-ver': _verDonde,
    'factura-deshacer': _deshacer,
    'factura-otro': () => _cerrar(_f.otro),
    'factura-corregir': () => { const { id } = _f; _cerrar(() => _hacer('recibo-abrir', { id })); },
    'factura-documento': () => { const id = S.gastos.find(g => g.id === _f.id)?.adjuntoId; _cerrar(() => _hacer('registrar-abrir', { targetAction: 'escanear-ver-documento', id })); },
    'factura-borrar': _borrar,
  };
  for (const [nombre, fn] of Object.entries(acciones)) registrarAccion(nombre, fn);
  overlay.addEventListener('pointerdown', () => { if (_anima.length) _terminarYa(); });
  // La X, Escape y atrás cierran como cualquier hoja: ahí se ofrece lo que sigue.
  new MutationObserver(() => { if (!overlay.hasAttribute('data-open') && _f.id) _cerrar(); }).observe(overlay, { attributes: true, attributeFilter: ['data-open'] });
}
