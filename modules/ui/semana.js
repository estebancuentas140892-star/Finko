/**
 * semana.js - "Tu semana con Tino": la tarjeta del lunes en Inicio y su hoja
 * de tres pasos (SEM.1, [ADR 269](../../docs/DECISIONS/269-tu-semana-con-tino.md)):
 * cómo te fue, lo que hiciste bien y lo que sigue.
 *
 * Los datos se calculan al abrir (`infra/semana.js`) y no cambian mientras la
 * hoja está abierta. Un paso sin nada que decir no sale. Llegar al último
 * paso, o "Ahora no", guarda la tarjeta hasta el otro lunes.
 *
 * Solo en el teléfono, y espera a que se atiendan "Qué bueno verte" y "Tus
 * primeros pasos".
 */

import { S, EventBus } from '../core/state.js';
import { save } from '../core/storage.js';
import { esc, f, hoy, fechaLocalISO } from '../infra/utils.js';
import { icon } from '../infra/icons.js';
import { htmlTinoSol } from '../infra/ilustraciones.js';
import { registrarRender, programarRender, SALDO_MASCARA_CUENTA } from '../infra/render.js';
import { ingresosPorLlegar, loMasBajo } from '../infra/inicio.js';
import { montosOcultos } from '../infra/privacidad.js';
import { nivelActual } from '../infra/nivel.js';
import { regresoPendiente } from '../infra/regreso.js';
import {
  semanaPendiente, resumenSemana, loBueno, comoTeFue, opcionesParaCuidar, pagosDeLaSemana, lunesDe,
} from '../infra/semana.js';
import { calcularTotalCuentas } from '../dominio/tesoreria/logic.js';
import { llegada } from './primeros-pasos.js';
import { registrarAccion } from './actions.js';
import { htmlRenglon } from './inicio-mes.js';
import { abrirModal, cerrarModal } from './modales.js';

const MQ_TELEFONO = '(max-width: 1023.98px)';
const _DIAS = ['lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado', 'domingo'];
const _INICIALES = ['L', 'M', 'M', 'J', 'V', 'S', 'D'];

/** Pagos a la vista en "Lo que viene"; el resto se cuenta. */
const _MAX_PAGOS = 3;

/** Lo que la hoja está contando y en qué paso va. */
let _datos = null;
let _paso = 0;

const _m = (n) => (montosOcultos('dash') ? SALDO_MASCARA_CUENTA : f(n));
const _overlay = () => document.getElementById('modal-semana');

/** ¿Está la tarjeta en Inicio? "Atención hoy" la mira para no repetir a Tino. */
export function semanaALaVista() {
  return llegada(S) === null
    && semanaPendiente(S, hoy())
    // Quien acaba de atender "Qué bueno verte" no recibe otra tarjeta ese día.
    && regresoPendiente(S, hoy()) === null && fechaLocalISO(S.config?.regresoVisto) !== hoy();
}

// ── LA TARJETA ───────────────────────────────────────────────────

/** La semana que pasó: "Del 14 al 20 de diciembre". */
function _fechas() {
  const lunes = new Date(`${lunesDe(hoy())}T12:00:00`);
  const dia = (resta) => new Date(lunes.getFullYear(), lunes.getMonth(), lunes.getDate() - resta);
  const fin = dia(1);
  const inicio = dia(7);
  const mes = (d) => d.toLocaleDateString('es-CO', { month: 'long' });
  return `Del ${inicio.getDate()}${inicio.getMonth() === fin.getMonth() ? '' : ` de ${mes(inicio)}`} al ${fin.getDate()} de ${mes(fin)}`;
}

const _htmlTarjeta = () => `
      <div class="regreso__textos">
        <p class="regreso__d">${_fechas()}</p>
        <h2 class="regreso__titulo" id="semana-t">Tu semana está lista</h2>
        <p class="regreso__d">Mírala en un minuto.</p>
        <div class="regreso__botones">
          <button type="button" class="btn btn-primary" data-action="semana-abrir" aria-haspopup="dialog">Verla</button>
          <button type="button" class="btn btn-secondary" data-action="semana-ahora-no">Ahora no</button>
        </div>
      </div>
      ${htmlTinoSol('con-calendario', { tamano: 104, clase: 'semana-tino' })}`;

/** En Avanzado, una sola línea (ADR 270 D10). */
const _HTML_LINEA = () => htmlRenglon({ parte: 'gast', icono: icon('agenda'), titulo: '<span id="semana-t">Tu semana está lista</span>', accion: 'semana-abrir', ventana: true });

/** Pinta `#panel-semana` en el teléfono; sin nada que decir queda oculta. */
export function renderSemana() {
  const el = document.getElementById('panel-semana');
  if (!el) return;
  const toca = window.matchMedia?.(MQ_TELEFONO).matches === true && semanaALaVista();
  const enLinea = nivelActual() === 'avanzado';
  el.hidden = !toca;
  if (!toca) el.innerHTML = '';
  else if (!el.innerHTML || el.classList.contains('regreso--linea') !== enLinea) el.innerHTML = enLinea ? _HTML_LINEA() : _htmlTarjeta();
  el.classList.toggle('regreso--linea', enLinea);
  if (toca) el.setAttribute('aria-labelledby', 'semana-t');
  else el.removeAttribute('aria-labelledby');
}

// ── LOS PASOS ────────────────────────────────────────────────────

const _fila = (icono, titulo, sub, monto = '') => `
          <li class="regreso__fila">
            <span class="regreso__teja" aria-hidden="true">${icon(icono)}</span>
            <span class="regreso__nombre">${titulo}<small>${sub}</small></span>${monto && `
            <span class="regreso__monto">${monto}</span>`}
          </li>`;

function _htmlComparacion({ total, anterior }) {
  if (anterior === null) return '';
  const delta = total - anterior;
  if (delta === 0) return '<p class="semana__cambio">Igual que la semana anterior</p>';
  const baja = delta < 0;
  return `
          <p class="semana__cambio${baja ? ' semana__cambio--baja' : ''}">${icon(baja ? 'trending-down' : 'trending-up')}<span><b>${_m(Math.abs(delta))}</b> ${baja ? 'menos' : 'más'} que la semana anterior</span></p>`;
}

/** Lo que explica la semana: qué subió, o el día de más gasto. */
function _htmlPorque({ total, anterior, subio, mayor }) {
  if (anterior !== null && total > anterior && subio) {
    const calma = subio.categoria === 'Mercado' ? ' Puede ser normal si compraste para varios días.' : '';
    return `Lo que más subió fue ${esc(subio.categoria)}: <b>${_m(subio.delta)}</b> más.${calma}`;
  }
  let en = '';
  if (mayor.parte === 1) en = `, todo en ${esc(mayor.categoria)}`;
  else if (mayor.parte >= 0.8) en = `, casi todo en ${esc(mayor.categoria)}`;
  else if (mayor.parte >= 0.5) en = `, la mayor parte en ${esc(mayor.categoria)}`;
  return `El ${_DIAS[mayor.dia]} fue el día de más gasto: <b>${_m(mayor.total)}</b>${en}.`;
}

/** Paso 1: cuánto gastaste, contra la semana anterior y día por día. */
export function htmlComoTeFue(resumen) {
  const { total, dias, mayor } = resumen;
  const barras = dias.map((d, i) => `
            <span class="semana__dia${i === mayor.dia ? ' semana__dia--mayor' : ''}"><i style="--alto:${(d / mayor.total).toFixed(3)}"></i>${_INICIALES[i]}</span>`).join('');
  return `
        <div>
          <h3 class="semana__rotulo" id="semana-paso-t" tabindex="-1">La semana pasada, en tu día a día gastaste</h3>
          <p class="semana__cifra">${_m(total)}</p>${_htmlComparacion(resumen)}
        </div>
        <div class="semana__barras" role="img" aria-label="${dias.map((d, i) => `${_DIAS[i]} ${_m(d)}`).join(', ')}">${barras}
        </div>
        <p class="semana__d">${_htmlPorque(resumen)}</p>`;
}

/** Paso 2: hechos, sin puntos. '' si no hay ninguno. */
export function htmlLoBueno({ cuidado, pagos, guardado, diasAnotados }) {
  const suma = (lista) => _m(lista.reduce((a, x) => a + x.monto, 0));
  const filas = [];
  if (cuidado) {
    filas.push(_fila('star', `Cuidaste ${esc(cuidado.categoria)}`, cuidado.ahora > 0
      ? `Bajaste de ${_m(cuidado.antes)} a ${_m(cuidado.ahora)}` : 'No gastaste nada en eso'));
  }
  if (pagos.length === 1) filas.push(_fila('check-circle', `Pagaste ${esc(pagos[0].nombre)} a tiempo`, 'La semana pasada', suma(pagos)));
  if (pagos.length > 1) filas.push(_fila('check-circle', `Hiciste ${pagos.length} pagos a tiempo`, esc(pagos.map(p => p.nombre).join(', ')), suma(pagos)));
  if (guardado.length) filas.push(_fila('ahorro', 'Guardaste dinero', `Para ${esc(guardado.map(g => g.nombre).join(', '))}`, suma(guardado)));
  if (diasAnotados) filas.push(_fila('edit', `Anotaste gastos en ${diasAnotados} días`, 'Por eso este resumen es tan claro'));
  if (!filas.length) return '';
  return `
        <div class="regreso__cabeza">
          ${htmlTinoSol('celebra', { tamano: 84, clase: 'regreso__tino' })}
          <h3 class="semana__titulo" id="semana-paso-t" tabindex="-1">Esto lo hiciste muy bien</h3>
        </div>
        <ul class="regreso__caja semana__lista" role="list">${filas.join('')}
        </ul>`;
}

function _cuando(dias) {
  if (dias < 0) return 'Ya venció';
  if (dias === 0) return 'Hoy';
  if (dias === 1) return 'Mañana';
  const d = new Date();
  return `El ${_DIAS[(d.getDay() + 6 + dias) % 7]}`;
}

function _htmlPagos(pagos, disponible, llegan) {
  if (!pagos.length) return '<p class="semana__d">No tienes pagos esta semana.</p>';
  const total = pagos.reduce((a, p) => a + p.monto, 0);
  const queda = disponible - total;
  const uno = pagos.length === 1;
  // Lo que entra antes de un pago también lo cubre (ADR 302).
  const hasta = Math.max(0, ...pagos.map(p => p.dias));
  const { minimo } = loMasBajo({ libre: disponible, llegan, hasta, pagosHasta: d => pagos.filter(p => p.dias <= d).reduce((a, p) => a + p.monto, 0) });
  const falta = minimo < 0 ? `Te faltan <b>${_m(-minimo)}</b> para ${uno ? 'pagarlo' : 'pagarlos'}.` : 'Te alcanza con lo que te llega antes.';
  const resto = pagos.length - _MAX_PAGOS;
  return `
          <ul class="regreso__caja semana__lista" role="list">${pagos.slice(0, _MAX_PAGOS).map(p => _fila('agenda', esc(p.nombre), _cuando(p.dias), _m(p.monto))).join('')}
          </ul>
          <p class="semana__d">${resto > 0 ? `Y ${resto} más. En total son <b>${_m(total)}</b>. ` : ''}${queda >= 0
            ? `Después de ${uno ? 'pagarlo' : 'pagarlos'} te quedan <b>${_m(queda)}</b>.`
            : falta}</p>`;
}

/** Cómo le fue con lo que eligió, cuando no bajó; lo que bajó ya se celebró. */
function _fraseCuidado(fue) {
  if (!fue || fue.logrado) return '';
  const categoria = esc(fue.categoria);
  if (fue.ahora === null) return `Esta vez no alcanzan los datos para saber cómo te fue con ${categoria}.`;
  if (fue.ahora === fue.antes) return `${categoria} quedó igual: <b>${_m(fue.ahora)}</b>. Puedes intentarlo otra vez.`;
  return `${categoria} pasó de <b>${_m(fue.antes)}</b> a <b>${_m(fue.ahora)}</b>. Puedes intentarlo otra vez.`;
}

/** Paso 3: los pagos de esta semana y qué se quiere cuidar. */
export function htmlLoQueSigue({ pagos, disponible, llegan = [], opciones, fue, conResumen }) {
  const opcion = (valor, titulo, sub, marcada) => `
            <label class="regreso__fila semana__opcion"><input type="radio" class="sr-only" name="semana-cuidar" value="${esc(valor)}"${marcada ? ' checked' : ''}><span class="semana__marca" aria-hidden="true">${icon('check')}</span><span class="regreso__nombre">${esc(titulo)}${sub && `<small>${sub}</small>`}</span></label>`;
  const frase = _fraseCuidado(fue);
  return `${conResumen ? '' : `
        <div class="regreso__cabeza">
          ${htmlTinoSol('saluda', { tamano: 72, clase: 'regreso__tino' })}
          <h3 class="semana__titulo" id="semana-paso-t" tabindex="-1">Esta semana viene así</h3>
        </div>`}
        <section>
          <h3 class="regreso__pregunta"${conResumen ? ' id="semana-paso-t" tabindex="-1"' : ''}>Lo que viene</h3>
          ${_htmlPagos(pagos, disponible, llegan)}
        </section>${frase ? `
        <p class="semana__d">${frase}</p>` : ''}${opciones.length ? `
        <fieldset class="semana__cuidar">
          <legend class="regreso__pregunta">¿Quieres cuidar algo esta semana?</legend>
          <div class="regreso__caja">${opciones.map(o => opcion(o.categoria, o.categoria, `Gastaste ${_m(o.total)}`, false)).join('')}${opcion('', 'Nada por ahora', '', true)}
          </div>
          <p class="semana__d" id="semana-promesa" role="status"></p>
        </fieldset>` : ''}`;
}

/** El paso con su avance arriba y sus botones abajo. */
export function htmlPaso(contenido, n, total) {
  const avance = total > 1 ? `
        <div class="semana__avance">${Array.from({ length: total }, (_, i) => `<i${i < n ? ' class="on"' : ''}></i>`).join('')}<span><span class="sr-only">Paso </span>${n} de ${total}</span></div>` : '';
  return `
      <div class="regreso-hoja">${avance}${contenido}
        <div class="semana__botones">${n > 1 ? `
          <button type="button" class="btn btn-secondary" data-action="semana-atras">Atrás</button>` : ''}
          <button type="button" class="btn btn-primary" data-action="${n < total ? 'semana-siguiente' : 'semana-listo'}">${n < total ? 'Siguiente' : 'Listo'}</button>
        </div>
      </div>`;
}

// ── LO QUE HACE ──────────────────────────────────────────────────

function _guardarEnConfig(cambios) {
  S.config = Object.assign(S.config ?? {}, cambios);
  save();
  EventBus.emit('state:change', { section: 'config' });
}

const _atendida = () => _guardarEnConfig({ semanaVista: lunesDe(hoy()) });

function _calcular() {
  const resumen = resumenSemana(S.gastos, hoy());
  const opciones = opcionesParaCuidar(resumen, S.categoriasPersonalizadas);
  const sigue = {
    pagos: pagosDeLaSemana(S, hoy()), disponible: calcularTotalCuentas(S.cuentas ?? []),
    llegan: ingresosPorLlegar({ ingresos: S.ingresos, ingresosPuntuales: S.ingresosPuntuales, hoyISO: hoy(), dias: 6 }), opciones, fue: comoTeFue(S, resumen, hoy()), conResumen: resumen !== null,
  };
  const pasos = resumen
    ? [htmlComoTeFue(resumen), htmlLoBueno(loBueno(S, resumen, hoy())), htmlLoQueSigue(sigue)].filter(Boolean)
    : [htmlLoQueSigue(sigue)];
  return { opciones, pasos, cuidar: '' };
}

function _pintarPaso(enfocar = true) {
  const cuerpo = _overlay().querySelector('.modal__body');
  const total = _datos.pasos.length;
  cuerpo.innerHTML = htmlPaso(_datos.pasos[_paso], _paso + 1, total);
  cuerpo.scrollTop = 0;
  for (const r of cuerpo.querySelectorAll('[name="semana-cuidar"]')) r.checked = r.value === _datos.cuidar;
  _prometer();
  if (enfocar) document.getElementById('semana-paso-t')?.focus();
  if (_paso === total - 1) _atendida();
}

function _prometer() {
  const el = document.getElementById('semana-promesa');
  if (el) el.textContent = _datos.cuidar ? 'Listo. El próximo lunes Tino te cuenta cómo te fue.' : '';
}

function _abrir() {
  if (!_overlay()) return;
  _datos = _calcular();
  _paso = 0;
  _pintarPaso(false);
  abrirModal(_overlay());
}

function _mover(pasos) {
  _paso = Math.min(Math.max(_paso + pasos, 0), _datos.pasos.length - 1);
  _pintarPaso();
}

/** Lo elegido se guarda al tocarlo, con lo que se gastó como punto de partida. */
function _cuidar(e) {
  if (e.target.name !== 'semana-cuidar') return;
  _datos.cuidar = e.target.value;
  const o = _datos.opciones.find(x => x.categoria === _datos.cuidar);
  _guardarEnConfig({ semanaCuidar: o ? { categoria: o.categoria, base: o.total, desde: lunesDe(hoy()) } : null });
  _prometer();
}

/** Identidad estable para el coalescer de renders (PERF.6). */
function _render() {
  renderSemana();
}

/** Se llama una vez desde bootstrap.js. */
export function initSemana() {
  registrarRender(_render);
  EventBus.on('state:change', () => programarRender(_render));
  window.matchMedia?.(MQ_TELEFONO).addEventListener?.('change', () => programarRender(_render));
  registrarAccion('semana-abrir', _abrir);
  registrarAccion('semana-ahora-no', _atendida);
  registrarAccion('semana-siguiente', () => _mover(1));
  registrarAccion('semana-atras', () => _mover(-1));
  registrarAccion('semana-listo', () => cerrarModal(_overlay()));
  _overlay()?.addEventListener('change', _cuidar);
}
