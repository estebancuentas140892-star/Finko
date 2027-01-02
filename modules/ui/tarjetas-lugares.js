/**
 * tarjetas-lugares.js - mueve las tarjetas de "Anota dónde está tu dinero" y pone la
 * pantalla al día sin volver a pintarla
 * ([ADR 411](../../docs/DECISIONS/411-anotar-el-dinero-con-tarjetas.md)).
 *
 * - Las tarjetas se pasan con el dedo, la rueda, las flechas o tocando la de al lado.
 * - Tocar la del frente la abre: lo decide ui/onboarding.js.
 * - Solo se mueve con `transform`, y solo las que se ven: en un Android económico va suave.
 *
 * El HTML sale de ui/lugares.js.
 */

import {
  billeteDe, dicho, encabezado, enOrden, htmlAnotado, htmlCuanto, htmlCuenta, htmlHace, htmlPie, htmlReverso, htmlTarjetas, htmlTodos, OTRO_NUEVO, vuelveA,
} from './lugares.js';
import { f } from '../infra/utils.js';

/** La pista de ahora y por dónde va: `_pos` es la tarjeta del frente, con decimales. */
/** El último lugar que se abrió. */
let _ultimo = '';
let _pista = null;
let _pos = 0;
let _meta = 0;
let _cuadro = 0;
let _luego = 0;
/** Lo que se movió fue un arrastre, no un toque. */
let _arrastro = false;
/** @type {((lado: number) => void) | null} Pasar de tarjeta mientras se escribe. */
let _alPasar = null;

const _tarjetas = () => [...(_pista?.children ?? [])];
const _tope = (p) => Math.max(0, Math.min(_tarjetas().length - 1, p));
const _quieto = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches === true;
const _escribe = () => _pista?.querySelector('[data-abierta]') != null;

/** Lo que se aleja cada vecina, en anchos de tarjeta: la de al lado y las que siguen. */
const _AL_LADO = 0.944;
const _MAS_ALLA = 0.77;

function _pintar() {
  const frente = Math.round(_tope(_pos));
  const abierta = _escribe();
  _tarjetas().forEach((t, i) => {
    const d = i - _pos;
    const lejos = Math.abs(d);
    const u = Math.min(lejos, 1);
    const lado = Math.sign(d);
    t.style.visibility = lejos > 2.2 ? 'hidden' : '';
    t.toggleAttribute('data-frente', i === frente);
    t.firstElementChild.firstElementChild.tabIndex = i === frente && !abierta ? 0 : -1;
    if (lejos > 2.2) return;
    const x = lado * (u * _AL_LADO + Math.max(0, lejos - 1) * _MAS_ALLA);
    t.style.zIndex = String(10 - Math.round(lejos * 2));
    t.style.transform = `translateX(${(x * 100 - 50).toFixed(2)}%) perspective(1100px) rotateY(${(-Math.max(-1, Math.min(1, d)) * 14).toFixed(2)}deg) rotateZ(${(lado * u * 2).toFixed(2)}deg) scale(${(1 - 0.18 * u).toFixed(3)})`;
    t.style.setProperty('--lado', (lado * u).toFixed(3));
    t.style.setProperty('--lejos', u.toFixed(3));
  });
}

function _paso() {
  _cuadro = 0;
  _pos += (_meta - _pos) * 0.17;
  if (_quieto() || Math.abs(_meta - _pos) < 0.004) _pos = _meta;
  _pintar();
  if (_pos !== _meta) _cuadro = requestAnimationFrame(_paso);
}

function _ir(p) {
  _meta = _tope(p);
  if (!_cuadro) _cuadro = requestAnimationFrame(_paso);
}

/** Lleva un lugar al frente. `ya`: sin moverse, al pintar. */
export function irALaTarjeta(id, { ya = false } = {}) {
  clearTimeout(_luego);
  const i = _tarjetas().findIndex(t => t.dataset.tarjeta === id);
  if (i < 0) return;
  if (!ya) { _ir(i); return; }
  cancelAnimationFrame(_cuadro);
  _cuadro = 0;
  _pos = _meta = i;
  _pintar();
}

/** Después de mostrar lo anotado, trae la tarjeta que sigue. Cualquier toque lo cancela. */
export function seguirLuego(id, ms = 1300) {
  clearTimeout(_luego);
  _luego = setTimeout(() => { if (_pista?.isConnected && !_escribe()) irALaTarjeta(id); }, ms);
}

/** El lugar que está al frente. */
export const lugarDelFrente = () => _tarjetas()[Math.round(_tope(_meta))]?.dataset.tarjeta ?? null;

/** Un empujoncito, una sola vez, para que se note que hay más a los lados. */
function _asomar() {
  _luego = setTimeout(() => {
    if (!_pista?.isConnected || _escribe() || _pos !== 0 || _meta !== 0) return;
    _pista.animate?.([{ transform: 'none' }, { transform: 'translateX(-46px)', offset: 0.35 }, { transform: 'translateX(12px)', offset: 0.7 }, { transform: 'none' }], { duration: 1100, easing: 'ease-in-out' });
  }, 900);
}

/** El clic que el ratón manda al terminar un arrastre no toca nada, ni cierra el teclado. */
function _sinClic() {
  const parar = (e) => { e.preventDefault(); e.stopImmediatePropagation(); };
  window.addEventListener('click', parar, { capture: true, once: true });
  setTimeout(() => window.removeEventListener('click', parar, { capture: true }), 0);
}

function _vigilar(pista) {
  let a = null;
  pista.addEventListener('pointerdown', (e) => {
    clearTimeout(_luego);
    _arrastro = false;
    if (e.button > 0 || a) return;
    if (e.target.closest('input')) return;
    const escribe = _escribe();
    if (!escribe) { cancelAnimationFrame(_cuadro); _cuadro = 0; }
    a = { id: e.pointerId, x: e.clientX, y: e.clientY, ux: e.clientX, t: e.timeStamp, v: 0, de: _pos, ancho: (_tarjetas()[0]?.offsetWidth || 200) * _AL_LADO, escribe };
  });
  pista.addEventListener('pointermove', (e) => {
    if (!a || e.pointerId !== a.id) return;
    const x = e.clientX - a.x;
    if (!_arrastro) {
      if (Math.abs(x) < 6 || Math.abs(x) < Math.abs(e.clientY - a.y)) return;
      _arrastro = true;
      pista.setPointerCapture?.(a.id);
    }
    if (a.escribe) return;
    a.v = 0.6 * ((e.clientX - a.ux) / Math.max(1, e.timeStamp - a.t)) + 0.4 * a.v;
    a.ux = e.clientX;
    a.t = e.timeStamp;
    _pos = _meta = Math.max(-0.25, Math.min(_tarjetas().length - 0.75, a.de - x / a.ancho));
    _pintar();
  });
  const soltar = (e) => {
    if (!a || e.pointerId !== a.id) return;
    const { x, de, v, t, escribe } = a;
    const fue = e.clientX - x;
    a = null;
    if (_arrastro) _sinClic();
    if (escribe) { if (_arrastro && e.type === 'pointerup' && Math.abs(fue) > 36) _alPasar?.(-Math.sign(fue)); return; }
    // Un roce corto también pasa una; quien lo lanza pasa varias.
    const rapido = e.timeStamp - t > 90 ? 0 : v;
    let p = Math.round(_arrastro ? _pos - rapido * 1.6 : _pos);
    if (_arrastro && p === Math.round(de) && Math.abs(fue) > 28) p -= Math.sign(fue);
    _ir(p);
  };
  pista.addEventListener('pointerup', soltar);
  pista.addEventListener('pointercancel', soltar);
  pista.addEventListener('wheel', (e) => {
    if (_escribe()) return;
    e.preventDefault();
    clearTimeout(_luego);
    if (!_cuadro) _ir(Math.round(_pos) + Math.sign(Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY));
  }, { passive: false });
  pista.addEventListener('keydown', (e) => {
    const a = { ArrowLeft: -1, ArrowRight: 1, Home: -99, End: 99 }[e.key];
    if (!a || _escribe()) return;
    e.preventDefault();
    clearTimeout(_luego);
    _ir(Math.round(_meta) + a);
    _tarjetas()[Math.round(_meta)].querySelector('.tl-cara').focus({ preventScroll: true });
  });
}

/**
 * Da vida a las tarjetas recién pintadas.
 * @param {HTMLElement} form `#form-lugares`
 * @param {{ frente: string|null, asomar?: boolean, alPasar: (lado: number) => void }} d
 */
export function montarTarjetas(form, { frente, asomar = false, alPasar }) {
  cancelAnimationFrame(_cuadro);
  clearTimeout(_luego);
  _cuadro = 0;
  _pista = form.querySelector('.tl-pista');
  _alPasar = alPasar;
  _vigilar(_pista);
  irALaTarjeta(frente ?? _tarjetas()[0].dataset.tarjeta, { ya: true });
  if (asomar && !_quieto()) _asomar();
}

/** Lo que tarda en voltearse: hasta entonces el otro lado conserva lo escrito. */
const _VUELTA_MS = 600;

/** Lo último que se puso en cada parte: lo que no cambió no se toca. */
const _puesto = new WeakMap();
const _poner = (el, html) => { if (_puesto.get(el) !== html) { _puesto.set(el, html); el.innerHTML = html; } };

/** Cierra la tarjeta que estaba abierta. Lo suyo pierde el nombre ya, para que no haya dos iguales. */
function _cerrar(t) {
  delete t.dataset.abierta;
  const reverso = t.querySelector('.tl-reverso');
  reverso.inert = true;
  for (const el of reverso.querySelectorAll('[id], [name]')) { el.removeAttribute('id'); el.removeAttribute('name'); }
  setTimeout(() => { if (!('abierta' in t.dataset)) reverso.innerHTML = ''; }, _quieto() ? 0 : _VUELTA_MS);
}

/** Abre una tarjeta para escribir en ella. */
function _abrir(t, html) {
  t.dataset.abierta = '';
  const reverso = t.querySelector('.tl-reverso');
  reverso.inert = false;
  reverso.innerHTML = html;
}

/**
 * Pone la pantalla al día con el borrador: lo que no cambió no se toca, así las
 * tarjetas se voltean en vez de aparecer.
 * @param {HTMLElement} form
 * @param {ReturnType<typeof import('./lugares.js').leerBorrador>} b
 * @param {import('./lugares.js').Momento} m
 */
export function ponerAlDia(form, b, m) {
  const { vista = 'tarjetas', nombra = null, duda = null, volver = 'Tu nombre' } = m;
  const abierta = nombra ?? b.abierto;
  const { chico, titulo } = encabezado(b, m);
  const saludo = form.querySelector('.pu-globo > b');
  delete saludo.dataset.completo;
  _poner(saludo, chico);
  const h = form.querySelector('#lugares-titulo');
  _poner(h, titulo);
  h.style.setProperty('--letras', String(h.textContent.length));

  form.querySelector('.pu__volver').setAttribute('aria-label', vuelveA(volver));

  form.dataset.vista = vista;
  form.toggleAttribute('data-escribe', abierta !== null);
  form.toggleAttribute('data-nombra', nombra !== null);
  form.toggleAttribute('data-duda', duda !== null);

  // Un lugar propio nuevo, o uno que se quitó: se arman otra vez.
  const ids = enOrden(b);
  const nombres = ids.map(id => b.lugares.find(l => l.id === id)?.nombre ?? '').join('|');
  if (_pista.dataset.nombres !== nombres || ids.length !== _tarjetas().length) {
    const frente = lugarDelFrente();
    const habia = _tarjetas().length > 0;
    _pista.innerHTML = htmlTarjetas(b);
    _pista.dataset.nombres = nombres;
    if (habia) irALaTarjeta(ids.includes(frente) ? frente : ids[Math.min(Math.round(_meta), ids.length - 1)], { ya: true });
  }
  for (const t of _tarjetas()) {
    const id = t.dataset.tarjeta;
    const l = b.lugares.find(x => x.id === id) ?? { id, monto: null, nombre: '' };
    const esta = id === abierta;
    // Mientras se escribe, la de atrás conserva lo que había: cambia al voltearse.
    if (!esta) {
      t.toggleAttribute('data-anotado', l.monto !== null);
      if (id === 'efectivo') t.dataset.billetes = String(billeteDe(l.monto));
      const cuanto = t.querySelector('.tl-cuanto');
      cuanto.style.setProperty('--letras', String(f(l.monto ?? 0).length));
      _poner(cuanto, htmlCuanto(l));
      t.querySelector('.tl-cara').setAttribute('aria-label', dicho(l));
    }
    const que = nombra ? 'nombre' : 'monto';
    if (esta && t.dataset.abierta !== que) {
      _abrir(t, htmlReverso(b, m));
      t.dataset.abierta = que;
    } else if (!esta && 'abierta' in t.dataset) _cerrar(t);
  }
  // Desde los logos la tarjeta puede estar lejos: se muestra de una vez, para poder escribir en ella.
  if (abierta) irALaTarjeta(abierta, { ya: Math.abs(ids.indexOf(abierta) - _pos) > 1.5 });

  const todos = form.querySelector('.tl-todos');
  todos.hidden = vista === 'tarjetas';
  todos.toggleAttribute('data-muchos', vista === 'todos' && ids.length > 15);
  _poner(todos, vista === 'todos' ? htmlTodos(b) : vista === 'lista' ? htmlAnotado(b) : '');
  // Con muchos, la lista se desliza: queda a la vista el último que se tocó.
  if (abierta) _ultimo = abierta;
  const suyo = 'muchos' in todos.dataset && !abierta ? todos.querySelector(`[data-lugar="${_ultimo}"]`) : null;
  if (suyo) { todos.scrollTop = suyo.offsetTop + suyo.offsetHeight - todos.clientHeight; _ultimo = ''; }
  const hace = form.querySelector('.tl-hace');
  hace.hidden = abierta === null;
  _poner(hace, abierta === null ? '' : htmlHace(b, m));
  _poner(form.querySelector('.tl-cuenta'), htmlCuenta(b, vista));
  _poner(form.querySelector('.pu__pie'), htmlPie(b, m));
  form.toggleAttribute('data-con', form.querySelector('.tl-total') !== null);
  _pintar();
}

/** El primero que falta por anotar, desde uno dado: el que conviene mostrar. */
export function elQueFalta(b, desde = null) {
  const ids = enOrden(b).filter(id => id !== OTRO_NUEVO);
  const falta = (id) => b.lugares.find(l => l.id === id)?.monto == null;
  return ids.slice(ids.indexOf(desde) + 1).find(falta) ?? ids.find(falta) ?? OTRO_NUEVO;
}

