/**
 * consejos.js - "Finko te aconseja" en Inicio, en el teléfono ([ADR 286](../../docs/DECISIONS/286-finko-te-aconseja-en-inicio.md)).
 *
 * Un consejo a la vez, en el grupo Consejos ([ADR 309](../../docs/DECISIONS/309-inicio-por-grupos.md)),
 * y su hoja: por qué se lo dice, guardar para una emergencia, ponerle un
 * límite a una categoría y ver los servicios de video. Cuál toca lo decide
 * `consejos-cuales.js`; acá están el HTML y lo que hace cada botón.
 *
 * "Ahora no" lo calla una semana (`S.config.consejosDejados`, `{ clave: día }`)
 * y ese día no sale otro.
 */

import { iconoDeCategoriaGasto } from '../core/constants.js';
import { S, EventBus } from '../core/state.js';
import { save } from '../core/storage.js';
import { announce } from '../infra/a11y.js';
import { bancoAvatar } from '../infra/bancos.js';
import { eliminar, genId, guardar } from '../infra/crud.js';
import { logoEnElNombre, marcaDePago } from '../infra/fila-pago.js';
import { icon, iconoCategoria } from '../infra/icons.js';
import { conQueAlcanza, cualesPagos } from '../infra/inicio.js';
import { desdeMiles, miles as conPuntos } from '../infra/miles.js';
import { esc, f, hoy } from '../infra/utils.js';
import { gastosFijosMensuales } from '../infra/bolsas.js';
import { calcularMontoTotalFondo, calcularObjetivoFondo, calcularProgresoFondo } from '../dominio/ahorro/logic.js';
import { normalizarPresupuesto } from '../dominio/presupuesto/logic.js';
import { cuentasActivas } from '../dominio/tesoreria/logic/cuentas.js';
import { accionRegistrada, registrarAccion } from './actions.js';
import { htmlBarraDelFondo } from './barra-del-fondo.js';
import { dejadosVigentes, limiteParaEmpezar, serviciosDeVideo } from './consejos-cuales.js';
import { MASCARA } from './inicio-mes.js';
import { abrirModal, cerrarModal } from './modales.js';
import { mostrarToast } from './toast.js';

// ── HTML (puro) ──────────────────────────────────────────────────

/** Un texto con su día junto: "hasta el 31" no deja el 31 solo en otro renglón. */
const _texto = t => esc(t).replace(/\bel (\d)/g, 'el&nbsp;$1');

/** De qué sección habla cada consejo. */
const _PARTE = { deudas: 'deudas', 'deudas-vencida': 'deudas', avances: 'deudas', video: 'fijos', limite: 'presupuesto', emergencia: 'fondo' };

/**
 * El consejo como una cosa de Inicio, igual en los tres niveles.
 * @param {ReturnType<typeof import('./consejos-cuales.js').consejoDeHoy>} c
 * @returns {import('./inicio-grupos.js').Cosa}
 */
export function cosaDelConsejo(c) {
  const clave = `consejo:${c.clave}`;
  const [de, categoria] = c.clave.split(':');
  return {
    clave, parte: _PARTE[de] ?? 'gast', dibujo: categoria ? iconoCategoria(iconoDeCategoriaGasto(categoria, S.categoriasPersonalizadas ?? [])) : '', que: c.titulo, monto: c.monto, porcion: c.porcion, lineas: c.lineas, porque: Boolean(c.porque && c.boton),
    // Sin otro botón, "Ver por qué" es el principal.
    botones: [{ texto: c.cerrar ?? 'Ahora no', accion: 'cosa-dejar', datos: { clave }, salta: true }, ...(c.boton ? [c.boton] : c.porque ? [{ texto: 'Ver por qué', accion: 'consejo-porque', ventana: true, hace: 'porque' }] : [])],
  };
}

const _cabeza = (titulo, sub = '') => `<header class="ini-hoja__cabeza"><h2 class="ini-hoja__titulo" id="consejo-titulo" tabindex="-1">${esc(titulo)}</h2>${sub ? `<p class="ini-hoja__sub">${esc(sub)}</p>` : ''}</header>`;

/** Los pedazos de un renglón, a la misma escala que los demás. Su nombre y su valor van encima. */
const _linea = (pedazos, de) => `<span class="cons-linea" aria-hidden="true">${pedazos.filter(([, n]) => n > 0).map(([parte, n]) => `<i data-pedazo="${parte}" style="--mide:${((n / de) * 100).toFixed(2)}%"></i>`).join('')}</span>`;
const _marca = parte => (parte ? `<i class="cons-marca" data-pedazo="${parte}" aria-hidden="true"></i>` : '');

/** "Por qué te lo decimos": la cuenta en renglones, con una línea que se va gastando de uno al otro (ADR 362). */
export function htmlPorque(c, { oculto }) {
  const { cifra, renglones, cierre, pie = 'Lo calculamos con lo que has anotado.', boton } = c.porque;
  const de = Math.max(1, ...renglones.map(r => (r.linea ?? []).reduce((s, [, n]) => s + n, 0)));
  const textos = (nombre, nota) => `<span class="cons-renglon__textos"><b>${_texto(nombre)}</b>${nota ? `<span>${_texto(nota)}</span>` : ''}</span>`;
  // Con el ojo cerrado no hay línea: lo que mide también dice cuánto es.
  const conLinea = x => (oculto ? '' : x);
  const html = `
    ${cifra ? `<header class="ini-hoja__cabeza ini-hoja__cabeza--valor cons-cabeza">
      <h2 class="ini-hoja__titulo" id="consejo-titulo" tabindex="-1"><span class="valor-que">Por qué te lo decimos</span> <span class="valor-luz">${f(cifra.monto)}</span></h2>
      <p class="ini-hoja__sub">${conLinea(_marca(cifra.parte))}<span>${_texto(cifra.texto)}</span></p>
    </header>` : _cabeza('Por qué te lo decimos')}
    <div class="ini-hoja__cuerpo cons-cuenta">
      <ul class="cons-renglones" role="list">${renglones.map(r => `
        <li class="cons-renglon"><p>${conLinea(_marca(r.parte))}${textos(r.nombre, r.nota)}${r.monto === undefined ? '' : ` <b class="cons-renglon__valor">${r.signo ? `${r.signo} ` : ''}${f(r.monto)}</b>`}</p>${r.linea ? conLinea(_linea(r.linea, de)) : ''}</li>`).join('')}${cierre ? `
        <li class="cons-renglon cons-renglon--cierre"><p>${textos(cierre.titulo, cierre.texto)}</p></li>` : ''}
      </ul>
      ${c.boton && !c.boton.href ? `<button type="button" class="ini-boton ini-boton--dinero" data-action="${c.boton.accion}">${boton ? icon('check') : ''}${esc(oculto || !boton ? c.boton.texto : boton)}</button>` : ''}
    </div>
    <p class="ini-hoja__candado"><span>${esc(pie)}</span></p>`;
  // Con el ojo cerrado tampoco se dicen aquí.
  return oculto ? html.replace(/\$\s?[\d.]*\d/g, MASCARA) : html;
}

const _campo = (id, titulo, valor) => `<div class="dia-dato"><label for="${id}">${titulo}</label><span class="dia-dato__valor"><span aria-hidden="true">$</span><input type="text" id="${id}" inputmode="numeric" autocomplete="off" data-miles placeholder="0" value="${esc(conPuntos(valor || ''))}"></span></div>`;

/** El valor arriba, en grande, y se escribe ahí mismo (ADR 374). `--n`: cuántos signos tiene, para que quepa. */
export const htmlGuardar = ({ monto, cuentas, cuentaId }) => `
    <header class="ini-hoja__cabeza ini-hoja__cabeza--valor cons-cabeza">
      <h2 class="ini-hoja__titulo" id="consejo-titulo" tabindex="-1"><span class="valor-que">Guarda para una emergencia</span></h2>
      <label class="cons-monto" for="consejo-monto"><span class="cons-monto__valor" aria-hidden="true">$</span><input class="cons-monto__valor" type="text" id="consejo-monto" aria-label="Cuánto guardas" inputmode="numeric" autocomplete="off" data-miles placeholder="0" value="${esc(conPuntos(monto || ''))}"><span class="cons-monto__lapiz" aria-hidden="true">${icon('edit')}</span></label>
    </header>
    <div class="ini-hoja__cuerpo cons-cuenta">
      <h3 class="cons-de" id="consejo-de">¿De qué cuenta?</h3>
      <div class="cons-cuentas" role="group" aria-labelledby="consejo-de"><div>${cuentas.map(c => `<button type="button" class="tema-tecla" data-action="consejo-cuenta" data-id="${esc(c.id)}" aria-pressed="${c.id === cuentaId}">${bancoAvatar(c.banco, c.icono)}<span>${esc(c.nombre)}</span></button>`).join('')}</div></div>
      <div id="consejo-resultado" aria-live="polite"></div>
      <button type="button" class="ini-boton ini-boton--dinero" data-action="consejo-guardar-listo">${icon('check')}Guardar</button>
    </div>
    <p class="ini-hoja__candado">${icon('lock')}<span id="consejo-sigue"></span></p>`;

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

/** Lo que pasa `atencion-hoy.js`: el consejo de este momento con sus cifras. */
let _deAhora = () => ({ consejo: null, dinero: null, oculto: false });
/** Lo que se está guardando en la hoja. */
let _guarda = null;
let _limite = null;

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

/** "Ahora no": qué se le dice y cómo volver atrás. Una buena noticia se cierra y ya. */
export function dejarConsejo(clave) {
  const antes = _responder(clave);
  return { titulo: clave.startsWith('menos:') ? 'Listo, lo cerramos' : 'Listo, no vuelve en una semana', deshacer: () => _volver(antes) };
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
  const texto = (icono, t) => `<p class="cons-renglon cons-renglon--texto">${icon(icono)}<span>${_texto(t)}</span></p>`;
  let html = '';
  if (impide) html = texto('alert', impide);
  else if (monto > 0 && dinero && !oculto) {
    if (queda >= 0) html = `<div class="cons-renglon">${htmlBarraDelFondo({ queda, usa: monto, guarda: true })} <p>${_texto(queda > 0 ? `Son ${f(Math.floor(queda / dinero.dias))} para cada día, hasta el ${dinero.ultimoDia}` : `Te quedan ${f(0)} hasta el ${dinero.ultimoDia}`)}</p></div>`;
    else html = falta <= 0 ? texto('saldo', `Para tus pagos te alcanza con ${conQueAlcanza(dinero)}.`) : texto('alert', `Te faltarían ${f(falta)} para tus pagos ${cualesPagos(dinero)}.`);
  }
  _el('consejo-resultado').innerHTML = html;
  _el('consejo-sigue').textContent = `Sigue en ${cuentas.find(c => c.id === cuentaId).nombre}, guardado en tu fondo`;
  _el('consejo-monto').parentElement.style.setProperty('--n', String(conPuntos(monto || '').length + 1));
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
    titulo: `${categoria} ya tiene límite`, detalle: _deAhora().oculto ? '' : [`Son ${f(monto)} al mes`, ...(queda >= 0 ? [`Te quedan ${f(queda)}`] : [])],
    accion: { texto: 'Deshacer', alTocar: () => { _volver(antes); eliminar('presupuestos', id); } },
  });
}

/**
 * Se llama una vez desde `initAtencionHoy()`.
 * @param {typeof _deAhora} deAhora
 */
export function initConsejos(deAhora) {
  _deAhora = deAhora;
  const cerrarY = (nombre, el) => { cerrarModal(_hoja()); accionRegistrada(nombre)?.(el); };
  const acciones = {
    'consejo-porque': () => { const { consejo, oculto } = _deAhora(); if (consejo?.porque) _mostrar(htmlPorque(consejo, { oculto })); },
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
}
