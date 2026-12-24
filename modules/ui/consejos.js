/**
 * consejos.js - "Finko te aconseja" en Inicio, en el teléfono ([ADR 286](../../docs/DECISIONS/286-finko-te-aconseja-en-inicio.md)).
 *
 * Una tarjeta debajo de "Por resolver", con un consejo a la vez, y su hoja:
 * por qué se lo dice, guardar para una emergencia, ponerle un límite a una
 * categoría y ver los servicios de video. Cuál toca lo decide
 * `consejos-cuales.js`; acá están el HTML y lo que hace cada botón.
 *
 * "Ahora no" lo calla una semana (`S.config.consejosDejados`, `{ clave: día }`)
 * y ese día no sale otro.
 */

import { S, EventBus } from '../core/state.js';
import { save } from '../core/storage.js';
import { announce } from '../infra/a11y.js';
import { bancoAvatar } from '../infra/bancos.js';
import { eliminar, genId, guardar } from '../infra/crud.js';
import { logoEnElNombre, marcaDePago } from '../infra/fila-pago.js';
import { icon } from '../infra/icons.js';
import { conQueAlcanza, cualesPagos } from '../infra/inicio.js';
import { desdeMiles, miles as conPuntos } from '../infra/miles.js';
import { esc, f, hoy } from '../infra/utils.js';
import { gastosFijosMensuales } from '../infra/bolsas.js';
import { calcularMontoTotalFondo, calcularObjetivoFondo, calcularProgresoFondo } from '../dominio/ahorro/logic.js';
import { normalizarPresupuesto } from '../dominio/presupuesto/logic.js';
import { cuentasActivas } from '../dominio/tesoreria/logic/cuentas.js';
import { accionRegistrada, registrarAccion } from './actions.js';
import { htmlLineas } from './anotar-vista.js';
import { dejadosVigentes, limiteParaEmpezar, serviciosDeVideo } from './consejos-cuales.js';
import { MASCARA } from './inicio-mes.js';
import { abrirModal, cerrarModal } from './modales.js';
import { mostrarToast } from './toast.js';

// ── HTML (puro) ──────────────────────────────────────────────────

/** Un texto con su día junto: "hasta el 31" no deja el 31 solo en otro renglón. */
const _texto = t => esc(t).replace(/\bel (\d)/g, 'el&nbsp;$1');

function _boton({ texto, accion, href, ventana }) {
  const clase = 'ini-boton res-boton';
  return href ? `<a class="${clase}" href="${esc(href)}">${esc(texto)}</a>`
    : `<button type="button" class="${clase}" data-action="${accion}"${ventana ? ' aria-haspopup="dialog"' : ''}>${esc(texto)}</button>`;
}

/**
 * La tarjeta. Principiante lee un título y su explicación; los demás, una frase.
 * @param {ReturnType<typeof import('./consejos-cuales.js').consejoDeHoy>} c
 * @param {{ nivel: string, dejado?: boolean }} d `dejado`: acaba de decir "Ahora no".
 */
export function htmlConsejo(c, { nivel, dejado = false }) {
  if (dejado) {
    return `
    <div class="cons-dejado" role="status"><p>Listo. Este consejo no vuelve en una semana.</p><button type="button" class="cons-enlace" data-action="consejo-deshacer">Deshacer</button></div>`;
  }
  if (!c) return '';
  const largo = nivel === 'principiante' && c.titulo;
  const textos = largo ? `<p class="cons-titulo">${esc(c.titulo)}</p>${c.parrafos.map(p => `<p>${_texto(p)}</p>`).join('')}` : `<p class="cons-frase">${esc(c.frase)}</p>`;
  return `
    <section class="cons-tarjeta${c.buena ? ' cons-tarjeta--buena' : ''}" aria-labelledby="consejo-t">
      <h2 class="cons-cabeza" id="consejo-t" tabindex="-1"><span class="cons-icono" aria-hidden="true">${icon('lightbulb')}</span>Finko te aconseja</h2>
      <div class="cons-textos">${textos}</div>
      <div class="cons-botones">${c.boton ? _boton(c.boton) : ''}<span>${c.porque ? '<button type="button" class="cons-enlace cons-enlace--raya" data-action="consejo-porque" aria-haspopup="dialog">Ver por qué</button>' : ''}<button type="button" class="cons-enlace" data-action="consejo-dejar">${esc(c.cerrar ?? 'Ahora no')}</button></span></div>
    </section>`;
}

const _cabeza = (titulo, sub = '') => `<header class="ini-hoja__cabeza"><h2 class="ini-hoja__titulo" id="consejo-titulo" tabindex="-1">${esc(titulo)}</h2>${sub ? `<p class="ini-hoja__sub">${esc(sub)}</p>` : ''}</header>`;

function _comparacion({ titulo, barras }, oculto) {
  const mayor = Math.max(...barras.map(b => b.monto));
  return `
      <section class="cons-compara" aria-label="${esc(titulo)}"><h3>${esc(titulo)}</h3>${barras.map(b => `
        <div class="cons-barra${b.buena ? ' cons-barra--buena' : ''}"><p><span>${esc(b.texto)}</span><b>${f(b.monto)}</b></p>
          ${oculto ? '' : `<span class="cons-barra__raya" aria-hidden="true"><i style="width:${Math.max(2, Math.min(100, Math.round((b.monto / (b.de ?? mayor)) * 100)))}%"></i></span>`}${b.nota ? `<small>${esc(b.nota)}</small>` : ''}</div>`).join('')}
      </section>`;
}

/** "Por qué te lo decimos": los números que Finko miró y la palabra nueva. */
export function htmlPorque(c, { oculto }) {
  const { filas, mas = 0, compara, textos, aviso, palabra } = c.porque;
  const html = `
    ${_cabeza('Por qué te lo decimos')}
    <div class="ini-hoja__cuerpo">
      ${filas.length ? `<h3 class="cons-parte">Lo que vimos</h3><ul class="cons-filas" role="list">${filas.map(x => `<li><span><b>${esc(x.nombre)}</b>${x.dato ? `<span>${esc(x.dato)}</span>` : ''}</span><b>${f(x.monto)}</b></li>`).join('')}</ul>${mas > 0 ? `<p>Y ${mas} más.</p>` : ''}` : ''}
      ${compara ? _comparacion(compara, oculto) : ''}
      ${textos.map(t => `<p>${_texto(t)}</p>`).join('')}
      ${aviso ? `<p><b>${esc(aviso)}</b></p>` : ''}
      ${palabra ? `<p class="cons-palabra"><b>${esc(palabra[0])}:</b> ${esc(palabra[1])}</p>` : ''}
      <p class="cons-nota">Lo calculamos con lo que has anotado. Si anotas algo nuevo, puede cambiar.</p>
    </div>
    ${c.boton && !c.boton.href ? `<div class="ini-hoja__pie"><button type="button" class="ini-boton ini-boton--dinero" data-action="${c.boton.accion}">${esc(c.boton.texto)}</button></div>` : ''}`;
  // Con el ojo cerrado tampoco se dicen aquí.
  return oculto ? html.replace(/\$\s?[\d.]*\d/g, MASCARA) : html;
}

const _campo = (id, titulo, valor) => `<div class="dia-dato"><label for="${id}">${titulo}</label><span class="dia-dato__valor"><span aria-hidden="true">$</span><input type="text" id="${id}" inputmode="numeric" autocomplete="off" data-miles placeholder="0" value="${esc(conPuntos(valor || ''))}"></span></div>`;

export const htmlGuardar = ({ monto, cuentas, cuentaId }) => `
    ${_cabeza('Para una emergencia')}
    <div class="ini-hoja__cuerpo">
      ${_campo('consejo-monto', 'Cuánto guardas', monto)}
      <div class="fijo-aparte"><h3 id="consejo-de">De qué cuenta</h3><div class="fijo-opciones deu-cuentas" role="group" aria-labelledby="consejo-de">${cuentas.map(c => `<button type="button" data-action="consejo-cuenta" data-id="${esc(c.id)}" aria-pressed="${c.id === cuentaId}">${bancoAvatar(c.banco, c.icono)}<span>${esc(c.nombre)}</span></button>`).join('')}</div></div>
      <div id="consejo-resultado" aria-live="polite"></div>
    </div>
    <div class="ini-hoja__pie"><button type="button" class="ini-boton ini-boton--dinero" data-action="consejo-guardar-listo">Guardar</button></div>`;

export const htmlPonerLimite = ({ categoria, gastado, propuesto }, { oculto }) => `
    ${_cabeza(`Límite para ${categoria === 'Café' ? 'café' : categoria}`, oculto ? '' : `Llevas ${f(gastado)} este mes.`)}
    <div class="ini-hoja__cuerpo">
      ${_campo('consejo-limite', 'Máximo al mes', oculto ? '' : propuesto)}
      <p class="cons-queda" id="consejo-resultado" aria-live="polite"></p>
    </div>
    <div class="ini-hoja__pie"><button type="button" class="ini-boton ini-boton--dinero" data-action="consejo-limite-listo">Guardar límite</button></div>`;

export function htmlVideo(servicios, { oculto }) {
  const m = n => (oculto ? MASCARA : f(n));
  return `
    ${_cabeza('Tus servicios de video')}
    <div class="ini-hoja__cuerpo">
      <ul class="cons-filas cons-filas--tocar" role="list">${servicios.map(x => `<li><button type="button" data-action="consejo-servicio" data-id="${esc(x.id)}" aria-haspopup="dialog"><span><b>${logoEnElNombre(marcaDePago(x.c, x.nombre))}${esc(x.nombre)}</b><span>${esc(x.cuando)}</span></span><b>${m(x.monto)}</b>${icon('chevron-right')}</button></li>`).join('')}</ul>
      <p class="cons-suma"><span>Suman al mes</span><b>${m(servicios.reduce((s, x) => s + x.alMes, 0))}</b></p>
      <p>Toca uno para pausarlo o borrarlo en Finko. Para que no te lo cobren, cancélalo también en su página.</p>
    </div>`;
}

// ── DOM ──────────────────────────────────────────────────────────

const _hoja = () => document.getElementById('modal-consejo');
const _cuerpo = () => document.getElementById('consejo-cuerpo');
const _el = id => document.getElementById(id);

/** Lo que pasa `atencion-hoy.js`: el consejo de este momento con sus cifras, y cómo repintar Inicio. */
let _deAhora = () => ({ consejo: null, dinero: null, oculto: false });
let _repintar = () => {};
/** Lo que se dejó recién: `{ antes }`, para deshacer. Al salir de Inicio la línea se va. */
let _dejado = null;
/** Lo que se está guardando en la hoja. */
let _guarda = null;
let _limite = null;

export const consejoRecienDejado = () => Boolean(_dejado);

const _cambio = (section) => { save(); EventBus.emit('state:change', { section }); };

function _mostrar(html) {
  _cuerpo().innerHTML = html;
  _cuerpo().scrollTop = 0;
  if (_hoja().hasAttribute('data-open')) _el('consejo-titulo').focus();
  else abrirModal(_hoja());
}

/** Lo marca como respondido hoy. Devuelve cómo estaba. */
function _responder(clave) {
  const antes = S.config.consejosDejados ?? null;
  S.config.consejosDejados = { ...dejadosVigentes(antes, hoy()), [clave]: hoy() };
  return antes;
}
const _volver = (antes) => { if (antes) S.config.consejosDejados = antes; else delete S.config.consejosDejados; };

function _dejar() {
  const { consejo } = _deAhora();
  if (!consejo) return;
  const antes = _responder(consejo.clave);
  _dejado = consejo.buena ? null : { antes };
  _cambio('config');
  _repintar();
  if (_dejado) document.querySelector('[data-action="consejo-deshacer"]')?.focus({ preventScroll: true });
  else announce('Listo, lo cerramos.');
}

function _deshacerDejar() {
  if (!_dejado) return;
  _volver(_dejado.antes);
  _dejado = null;
  _cambio('config');
  _repintar();
  _el('consejo-t')?.focus({ preventScroll: true });
}

// ── GUARDAR PARA UNA EMERGENCIA ──────────────────────────────────

const _saldo = c => Number(c?.saldo) || 0;

function _abrirGuardar() {
  const { consejo, oculto } = _deAhora();
  const cuentas = cuentasActivas(S.cuentas ?? []).filter(c => _saldo(c) > 0).sort((a, b) => _saldo(b) - _saldo(a));
  if (!consejo?.guarda || !cuentas.length) return;
  const guardadoEn = S.ahorro?.fondoEmergencia?.activo ? S.ahorro.fondoEmergencia.guardadoEn?.cuentaId : null;
  const cuenta = cuentas.find(c => c.id === guardadoEn) ?? cuentas[0];
  _guarda = { clave: consejo.clave, cuentas, cuentaId: cuenta.id, monto: oculto ? 0 : consejo.guarda };
  _mostrar(htmlGuardar(_guarda));
  _decirGuardar();
}

/** Por qué no se puede guardar, o ''. */
function _loQueImpide({ monto, cuentas, cuentaId }) {
  const cuenta = cuentas.find(c => c.id === cuentaId);
  if (!(monto > 0)) return 'Escribe cuánto guardas.';
  if (monto <= _saldo(cuenta)) return '';
  return `En ${cuenta.nombre} ${_deAhora().oculto ? 'no alcanza' : `tienes ${f(_saldo(cuenta))}`}. Escribe un valor menor${cuentas.length > 1 ? ' o elige otra cuenta' : ''}.`;
}

function _decirGuardar() {
  const { monto, cuentas, cuentaId } = _guarda;
  const { dinero, oculto } = _deAhora();
  const impide = monto > 0 ? _loQueImpide(_guarda) : '';
  const queda = (dinero?.queda ?? 0) - monto;
  const falta = monto - (dinero?.minimo ?? 0);
  const lineas = [
    dinero && !oculto ? { icono: 'saldo', html: queda >= 0 ? `Te quedan ${f(queda)}: ${f(Math.floor(queda / dinero.dias))} para cada día, hasta el ${dinero.ultimoDia}.`
      : falta <= 0 ? `Para tus pagos te alcanza con ${conQueAlcanza(dinero)}.` : `Te faltarían ${f(falta)} para tus pagos ${cualesPagos(dinero)}.` } : null,
    { icono: 'ahorro', html: `Siguen en ${esc(cuentas.find(c => c.id === cuentaId).nombre)}. Finko los aparta en tu fondo.` },
  ].filter(Boolean);
  _el('consejo-resultado').innerHTML = impide ? `<p class="deu-aviso">${icon('alert')}<span>${esc(impide)}</span></p>` : monto > 0 ? htmlLineas('', lineas) : '';
}

function _guardarFondo() {
  const impide = _loQueImpide(_guarda);
  if (impide) { announce(impide, 'assertive'); _el('consejo-monto').focus(); return; }
  const { clave, monto, cuentas, cuentaId } = _guarda;
  const cuenta = cuentas.find(c => c.id === cuentaId);
  const { ahorro } = S;
  const fondo = ahorro.fondoEmergencia;
  const fondoAntes = { ...fondo };
  const aporte = { id: genId(), monto, fecha: hoy() };
  // Su primer guardado empieza el fondo, en la cuenta donde está el dinero.
  if (!fondo.activo) Object.assign(fondo, { activo: true, guardadoEn: { cuentaId, lugar: 'disponible', espacio: null, bolsillo: null } });
  ahorro.aportes = [...(ahorro.aportes ?? []), aporte];
  fondo.completado = calcularProgresoFondo(calcularMontoTotalFondo(fondo.montoActual, ahorro.aportes), calcularObjetivoFondo(gastosFijosMensuales(S.compromisos), fondo.metaMeses)).completado;
  const antes = _responder(clave);
  _cambio('ahorro');
  cerrarModal(_hoja());
  const { oculto } = _deAhora();
  mostrarToast({
    titulo: oculto ? 'Guardaste para una emergencia' : `Guardaste ${f(monto)} para una emergencia`, detalle: `Siguen en ${cuenta.nombre}, en tu fondo.`,
    accion: { texto: 'Deshacer', alTocar: () => {
      ahorro.aportes = ahorro.aportes.filter(a => a.id !== aporte.id);
      if (fondoAntes.activo) fondo.completado = fondoAntes.completado;
      else {
        for (const k of Object.keys(fondo)) if (!(k in fondoAntes)) delete fondo[k];
        Object.assign(fondo, fondoAntes);
      }
      _volver(antes);
      _cambio('ahorro');
    } },
  });
}

// ── PONERLE UN LÍMITE ────────────────────────────────────────────

function _abrirLimite() {
  const { consejo, oculto } = _deAhora();
  if (!consejo?.categoria) return;
  _limite = { clave: consejo.clave, categoria: consejo.categoria, ...limiteParaEmpezar(S.gastos, consejo.categoria, hoy()) };
  _mostrar(htmlPonerLimite(_limite, { oculto }));
  _decirLimite();
}

const _ultimoDia = () => { const [a, m] = hoy().split('-').map(Number); return new Date(a, m, 0).getDate(); };

function _decirLimite() {
  const monto = desdeMiles(_el('consejo-limite').value) || 0;
  const queda = monto - _limite.gastado;
  _el('consejo-resultado').textContent = !(monto > 0) || _deAhora().oculto ? ''
    : queda >= 0 ? `Te quedarían ${f(queda)} hasta el ${_ultimoDia()}.` : `Ya llevas ${f(-queda)} más que ese valor.`;
}

function _guardarLimite() {
  const monto = desdeMiles(_el('consejo-limite').value);
  if (!(monto > 0)) { announce('Escribe un valor.', 'assertive'); _el('consejo-limite').focus(); return; }
  const { clave, categoria, gastado } = _limite;
  const antes = _responder(clave);
  const { id } = guardar('presupuestos', normalizarPresupuesto({ categoria, montoMensual: monto }));
  cerrarModal(_hoja());
  const queda = monto - gastado;
  mostrarToast({
    titulo: `${categoria} ya tiene límite`, detalle: _deAhora().oculto ? '' : `Son ${f(monto)} al mes.${queda >= 0 ? ` Te quedan ${f(queda)}.` : ''}`,
    accion: { texto: 'Deshacer', alTocar: () => { _volver(antes); eliminar('presupuestos', id); } },
  });
}

/**
 * Se llama una vez desde `initAtencionHoy()`.
 * @param {typeof _deAhora} deAhora
 * @param {() => void} repintar
 */
export function initConsejos(deAhora, repintar) {
  _deAhora = deAhora;
  _repintar = repintar;
  const cerrarY = (nombre, el) => { cerrarModal(_hoja()); accionRegistrada(nombre)?.(el); };
  const acciones = {
    'consejo-porque': () => { const { consejo, oculto } = _deAhora(); if (consejo?.porque) _mostrar(htmlPorque(consejo, { oculto })); },
    'consejo-dejar': _dejar,
    'consejo-deshacer': _deshacerDejar,
    'consejo-plan': el => cerrarY('deuda-plan', el),
    'consejo-guardar': _abrirGuardar,
    'consejo-guardar-listo': _guardarFondo,
    'consejo-cuenta': (el) => {
      _guarda.cuentaId = el.dataset.id;
      for (const b of _cuerpo().querySelectorAll('[data-action="consejo-cuenta"]')) b.setAttribute('aria-pressed', String(b === el));
      _decirGuardar();
    },
    'consejo-limite': _abrirLimite,
    'consejo-limite-listo': _guardarLimite,
    'consejo-video': () => _mostrar(htmlVideo(serviciosDeVideo(S.compromisos), { oculto: _deAhora().oculto })),
    'consejo-servicio': el => cerrarY('compromiso-detalle', el),
  };
  for (const [nombre, fn] of Object.entries(acciones)) registrarAccion(nombre, fn);
  _hoja()?.addEventListener('input', (e) => {
    if (e.target.id === 'consejo-monto') { _guarda.monto = desdeMiles(e.target.value) || 0; _decirGuardar(); }
    if (e.target.id === 'consejo-limite') _decirLimite();
  });
  _hoja()?.addEventListener('keydown', (e) => {
    const alEntrar = { 'consejo-monto': _guardarFondo, 'consejo-limite': _guardarLimite }[e.target.id];
    if (e.key !== 'Enter' || !alEntrar) return;
    e.preventDefault();
    alEntrar();
  });
  window.addEventListener('hashchange', () => { if (_dejado) { _dejado = null; _repintar(); } });
}
