/**
 * en-moneda.js - las dos hojas de un cobro en otra moneda en el teléfono (ADR
 * 280): "¿Cuánto te cobraron?", con el estimado puesto, y "¿En qué moneda te
 * lo cobran?". Las usan Registrar, el recibo de un gasto y el de un fijo:
 * cada uno las pone en su hoja y recibe la respuesta en `alListo`.
 */

import { announce } from '../infra/a11y.js';
import {
  OTRAS_MONEDAS, aComoLoCobraron, conLaTasa, esMuyDistinto, lineaDelCobro, nombreDeMoneda, pesosEstimados, valorDelDia,
} from '../infra/cobro-textos.js';
import { actualizarCotizaciones } from '../infra/cotizaciones.js';
import { icon } from '../infra/icons.js';
import { desdeMiles, miles } from '../infra/miles.js';
import { MONEDA_BASE, decimalCO, infoMoneda, leerDecimal, textoEnMoneda } from '../infra/monedas.js';
import { nivelActual } from '../infra/nivel.js';
import { esc, f } from '../infra/utils.js';
import { registrarAccion } from './actions.js';
import { boton, htmlAviso } from './anotar-vista.js';

const _el = id => document.getElementById(id);
const _linea = (id, html) => `<p class="moneda-linea" id="${id}" aria-live="polite">${html}</p>`;
const _conIcono = html => (html ? `${icon('saldo')}<span>${html}</span>` : '');

function _faltaElValor(campo) {
  campo.focus();
  announce('Escribe un valor.', 'assertive');
}

// ── "¿CUÁNTO TE COBRARON?" ───────────────────────────────────────

/** @type {(import('../infra/cobro-textos.js').EnMoneda & { texto: string, alListo: (monto: number) => void, revisado: number })|null} */
let _cobro = null;

const _aComo = () => {
  const monto = desdeMiles(_el('cobro-monto')?.value ?? '');
  return monto > 0 && monto !== pesosEstimados(_cobro) ? _conIcono(esc(aComoLoCobraron(_cobro, monto, nivelActual()))) : '';
};

/**
 * @param {import('../infra/cobro-textos.js').EnMoneda & { monto?: number|null, texto?: string, parte?: string, alListo: (monto: number) => void }} d
 *   `monto`: lo que ya se sabía que cobraron. `texto`: el del botón; `parte`: su color.
 * @returns {{ titulo: string, cuerpo: string, pie: string }}
 */
export function hojaCobro({ moneda, montoOriginal, cot, monto = null, texto = 'Listo', parte = '', alListo }) {
  _conectar();
  _cobro = { moneda, montoOriginal, cot, texto, alListo, revisado: 0 };
  const estimado = pesosEstimados(_cobro);
  const real = monto > 0 && monto !== estimado;
  const { el, uno } = nombreDeMoneda(moneda);
  return {
    titulo: '¿Cuánto te cobraron?',
    cuerpo: `
      <div id="cobro-aviso" role="alert"></div>
      ${_linea('cobro-de', _conIcono(esc(lineaDelCobro({ moneda, montoOriginal, cot, estimado: true }, nivelActual()))))}
      <div class="dia-dato"><label for="cobro-monto">En pesos, según tu banco</label><span class="dia-dato__valor"><span aria-hidden="true">$</span><input type="text" id="cobro-monto" inputmode="numeric" autocomplete="off" data-miles placeholder="0" value="${esc(miles(monto || estimado || ''))}"></span></div>
      ${_linea('cobro-a-como', real ? _conIcono(esc(aComoLoCobraron(_cobro, monto, nivelActual()))) : '')}
      ${cot ? `<p class="moneda-nota">El banco puede cobrar un poco más que ${el} ${uno} de ${valorDelDia(moneda).cot?.fecha === cot.fecha ? 'hoy' : 'ese día'}.</p>` : ''}`,
    pie: boton({ texto, accion: 'cobro-listo', parte, icono: parte && 'boton-listo' }),
  };
}

function _cobroListo() {
  const campo = _el('cobro-monto');
  const monto = desdeMiles(campo.value);
  if (!(monto > 0)) { _faltaElValor(campo); return; }
  const estimado = pesosEstimados(_cobro);
  if (esMuyDistinto(monto, estimado) && _cobro.revisado !== monto) {
    _cobro.revisado = monto;
    _el('cobro-aviso').innerHTML = htmlAviso('Revisa el valor.', ` ${textoEnMoneda(_cobro.montoOriginal, _cobro.moneda)} son cerca de ${f(estimado)}. Si está bien, toca “${_cobro.texto}” otra vez.`);
    campo.focus();
    return;
  }
  _cobro.alListo(monto);
}

// ── "¿EN QUÉ MONEDA TE LO COBRAN?" ───────────────────────────────

/** @type {{ codigo: string, otras: boolean, valor: string, pesos: number|null, texto: string, alListo: (r: { moneda: string|null, montoOriginal?: number, monto?: number }) => void }|null} */
let _moneda = null;

const _chip = (valor, texto, elegido) => `<button type="button" data-action="moneda-elegir" data-valor="${valor}" aria-pressed="${elegido}">${esc(texto)}</button>`;
const _mayuscula = t => t[0].toUpperCase() + t.slice(1);

function _htmlEnPesos() {
  const { codigo, valor } = _moneda;
  if (codigo === MONEDA_BASE) return '';
  const { cot } = valorDelDia(codigo);
  const montoOriginal = leerDecimal(valor);
  const { el, uno } = nombreDeMoneda(codigo);
  if (!cot) return _conIcono(`Todavía no sabemos a cómo está ${el} ${esc(uno)}. Puedes seguir.`);
  const tasa = esc(conLaTasa(codigo, cot, nivelActual()));
  return _conIcono(montoOriginal ? `Cerca de <b>${esc(f(pesosEstimados({ moneda: codigo, montoOriginal, cot })))}</b>, ${tasa}.` : `${_mayuscula(tasa)}.`);
}

function _htmlMoneda() {
  const { codigo, otras, valor } = _moneda;
  const enPesos = codigo === MONEDA_BASE;
  const lista = OTRAS_MONEDAS.includes(codigo) || ['USD', 'EUR', MONEDA_BASE].includes(codigo) ? OTRAS_MONEDAS : [...OTRAS_MONEDAS, codigo];
  return `
    <div class="fijo-opciones" role="group" aria-label="Moneda">
      ${_chip('USD', 'Dólar', codigo === 'USD')}${_chip('EUR', 'Euro', codigo === 'EUR')}${_chip('otras', 'Otras', otras)}${_chip(MONEDA_BASE, 'En pesos', enPesos)}
    </div>
    ${otras ? `<div class="fijo-opciones" role="group" aria-label="Otras monedas">${lista.map(m => _chip(m, _mayuscula(nombreDeMoneda(m).uno), m === codigo)).join('')}</div>` : ''}
    <div class="dia-dato"><label for="moneda-monto">Cuánto te cobran, en ${esc(enPesos ? 'pesos' : nombreDeMoneda(codigo).varios)}</label><span class="dia-dato__valor moneda-valor"><span aria-hidden="true">${enPesos ? '$' : codigo}</span><input type="text" id="moneda-monto" inputmode="${enPesos ? 'numeric' : 'decimal'}" autocomplete="off"${enPesos ? ' data-miles' : ''} placeholder="0" value="${esc(valor)}"></span></div>
    ${_linea('moneda-en-pesos', _htmlEnPesos())}`;
}

/** La tasa que falta, sin frenar: con lo que llegue se cuenta otra vez. */
function _buscarTasa(codigo) {
  if (codigo === MONEDA_BASE) return;
  actualizarCotizaciones([codigo]).then(() => {
    const linea = _el('moneda-en-pesos');
    if (linea && _moneda.codigo === codigo) linea.innerHTML = _htmlEnPesos();
  });
}

/**
 * @param {{ moneda?: string|null, montoOriginal?: number|null, monto?: number|null, texto?: string, parte?: string, alListo: (r: { moneda: string|null, montoOriginal?: number, monto?: number }) => void }} d
 *   Cómo va; `monto`, sus pesos. `alListo` recibe la moneda y su valor o, en pesos, `moneda: null` y `monto`.
 * @returns {{ titulo: string, cuerpo: string, pie: string }}
 */
export function hojaMoneda({ moneda = null, montoOriginal = null, monto = null, texto = 'Listo', parte = '', alListo }) {
  _conectar();
  const codigo = moneda ?? 'USD';
  _moneda = { codigo, otras: !['USD', 'EUR'].includes(codigo), valor: moneda ? decimalCO(montoOriginal, infoMoneda(codigo).decimales) : '', pesos: monto, texto, alListo };
  _buscarTasa(codigo);
  return { titulo: '¿En qué moneda te lo cobran?', cuerpo: `<div id="moneda-hoja">${_htmlMoneda()}</div>`, pie: boton({ texto, accion: 'moneda-lista', parte, icono: parte && 'boton-listo' }) };
}

function _elegirMoneda(valor) {
  const antes = _moneda.codigo;
  const codigo = valor === 'otras' ? (OTRAS_MONEDAS.includes(antes) ? antes : OTRAS_MONEDAS[0]) : valor;
  const escrito = _el('moneda-monto').value;
  // Diez dólares pueden ser diez euros, pero no diez pesos.
  const enOtraEscala = (codigo === MONEDA_BASE) !== (antes === MONEDA_BASE);
  Object.assign(_moneda, { codigo, otras: !['USD', 'EUR', MONEDA_BASE].includes(codigo), valor: !enOtraEscala ? escrito : codigo === MONEDA_BASE ? miles(_moneda.pesos || '') : '' });
  _el('moneda-hoja').innerHTML = _htmlMoneda();
  _el('moneda-hoja').querySelector(`[data-valor="${valor}"]`)?.focus({ preventScroll: true });
  _buscarTasa(codigo);
}

function _monedaLista() {
  const campo = _el('moneda-monto');
  if (_moneda.codigo === MONEDA_BASE) {
    const monto = desdeMiles(campo.value);
    if (monto > 0) _moneda.alListo({ moneda: null, monto }); else _faltaElValor(campo);
    return;
  }
  const montoOriginal = leerDecimal(campo.value);
  if (montoOriginal) _moneda.alListo({ moneda: _moneda.codigo, montoOriginal }); else _faltaElValor(campo);
}

// ── CONECTAR ─────────────────────────────────────────────────────

let _listo = false;

function _conectar() {
  if (_listo) return;
  _listo = true;
  registrarAccion('cobro-listo', _cobroListo);
  registrarAccion('moneda-elegir', el => _elegirMoneda(el.dataset.valor));
  registrarAccion('moneda-lista', _monedaLista);
  document.addEventListener('input', ({ target }) => {
    if (target.id === 'cobro-monto') { _el('cobro-a-como').innerHTML = _aComo(); _el('cobro-aviso').replaceChildren(); }
    if (target.id === 'moneda-monto') { _moneda.valor = target.value; _el('moneda-en-pesos').innerHTML = _htmlEnPesos(); }
  });
  // Antes que la hoja que las contiene, que con Enter guarda lo suyo.
  document.addEventListener('keydown', (e) => {
    const listo = e.key === 'Enter' && { 'cobro-monto': _cobroListo, 'moneda-monto': _monedaLista }[e.target.id];
    if (listo) { e.preventDefault(); e.stopPropagation(); listo(); }
  }, true);
}
