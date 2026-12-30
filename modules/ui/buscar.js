/**
 * buscar.js - la pantalla "Buscar en Finko" (Ubicarse, ADR 273 D4). La abre
 * el campo de Más (ADR 335).
 *
 * Sin escribir, fichas para ir directo a cualquier parte. Al escribir, partes
 * de Finko, pagos, personas y movimientos; entiende las palabras de la gente
 * (`infra/buscar.js`). Movimientos conserva su propio campo, que filtra la
 * lista: esto lleva a cualquier lado.
 */

import { S, EventBus } from '../core/state.js';
import { f, esc, hoy, fechaLegible, formateadorFecha } from '../infra/utils.js';
import { icon, iconoCategoria, tejaCategoria } from '../infra/icons.js';
import { htmlTinoSol } from '../infra/ilustraciones.js';
import { montosOcultos } from '../infra/privacidad.js';
import { seOfreceLugar } from '../infra/nivel.js';
import { PARTES } from '../infra/partes.js';
import { partesDe, personasDe, pagosDe, movimientosDe, partesCercanas, EJEMPLOS_BUSCAR } from '../infra/buscar.js';
import { ejemploQueToca } from '../infra/ejemplos.js';
import { movimientosPreparados, tituloMovimiento } from '../dominio/movimientos/view.js';
import { conArticulo, cuandoToca, fechaLarga, nombreDelFijo } from '../dominio/compromisos/fijos-textos.js';
import { situacionDelPago } from '../dominio/compromisos/logic/fijos-mes.js';
import { calcularPendiente } from '../dominio/personales/logic.js';
import { cuentasActivas } from '../dominio/tesoreria/logic/cuentas.js';
import { esCuentaEfectivo } from '../dominio/tesoreria/logic/transferencias.js';
import { registrarAccion, dispatch } from './actions.js';
import { abrirModal, cerrarModal } from './modales.js';
import { MASCARA } from './inicio-mes.js';

/** Cuántos movimientos se ven de una vez. */
const TANDA = 30;
let _hasta = TANDA;

/** Tapa si el ojo está cerrado donde se busca o en la sección de ese dato. */
const _tapado = (seccion) => montosOcultos() || montosOcultos(seccion);

const _modal = () => document.getElementById('modal-buscar');
const _campo = () => document.getElementById('buscar-campo');

// ── PINTAR ───────────────────────────────────────────────────────

/** Las partes que abren una hoja, con su acción. */
const _HOJAS = { copia: 'copia-abrir', tema: 'perfil-abrir', nivel: 'perfil-abrir' };

/** Lleva a una parte: un enlace, o su hoja. */
function _ir(p, clase, dentro) {
  return _HOJAS[p.id]
    ? `<button type="button" class="${clase}" data-parte="${p.id}" data-action="buscar-ir-hoja" aria-haspopup="dialog">${dentro}</button>`
    : `<a class="${clase}" data-parte="${p.id}" href="#${p.id}">${dentro}</a>`;
}

/** El ícono de su parte (ADR 396). Lo que solo sale al buscar no es una parte y conserva el suyo. */
const _icono = p => (PARTES.includes(p) ? iconoCategoria(`p-parte-${p.id}`) : icon(p.icono));

const _ficha = (p) => `<li>${_ir(p, 'ficha-parte', `<span class="parte-icono" aria-hidden="true">${_icono(p)}</span>${p.nombre}`)}</li>`;

/** Antes de escribir: todas las partes, agrupadas como en la barra. */
export function htmlFichas(ofrece = seOfreceLugar) {
  return ['Gastos', 'Ahorro', 'Más'].map(grupo => `
      <h3 class="buscar__titulo">${grupo}</h3>
      <ul class="buscar__fichas alternan-sueltos" role="list">${PARTES.filter(p => p.grupo === grupo && ofrece(p.id)).map(_ficha).join('')}</ul>`).join('');
}

const _htmlParte = (p) => `<li>${_ir(p, 'buscar-parte', `
          <span class="parte-icono" aria-hidden="true">${_icono(p)}</span>
          <span class="buscar-parte__textos"><b>${p.nombre}</b><span>${p.para}</span></span>
          <span class="buscar-parte__donde">En ${p.grupo}</span>`)}</li>`;

/** "Hoy", "Ayer", "Miércoles 16", "16 de noviembre". */
function _cuando(iso, hoyISO) {
  const [a, m, d] = iso.split('-').map(Number);
  const [ha, hm, hd] = hoyISO.split('-').map(Number);
  const dias = Math.round((Date.UTC(ha, hm - 1, hd) - Date.UTC(a, m - 1, d)) / 864e5);
  if (dias === 0) return 'Hoy';
  if (dias === 1) return 'Ayer';
  if (a !== ha) return fechaLegible(iso);
  const fecha = new Date(a, m - 1, d);
  if (m !== hm) return `${d} de ${formateadorFecha('es-CO', { month: 'long' }).format(fecha)}`;
  const dia = formateadorFecha('es-CO', { weekday: 'long' }).format(fecha);
  return `${dia.charAt(0).toUpperCase()}${dia.slice(1)} ${d}`;
}

function _htmlMovimiento(m, hoyISO) {
  const oculto = _tapado('movimientos');
  const cuenta = S.cuentas?.find(c => c.id === m.cuentaId)?.nombre;
  const signo = m.direccion === 'ingreso' ? '+' : '';
  return `<li><button type="button" class="buscar-fila" data-action="buscar-ver" data-id="${esc(m.id)}" data-tipo="${m.tipo}">
          ${tejaCategoria(m.icono, m.dominio === 'neutro' ? '' : m.dominio)}
          <span class="buscar-fila__textos"><b>${esc(tituloMovimiento(m))}</b><span>${esc([_cuando(m.fecha, hoyISO), cuenta].filter(Boolean).join(', '))}</span></span>
          <span class="buscar-fila__monto">${oculto ? MASCARA : `${signo}${f(m.monto)}`}</span>
        </button></li>`;
}

function _htmlPersona(p) {
  const falta = _tapado('personales') ? MASCARA : f(calcularPendiente(p));
  return `<li><a class="buscar-fila" href="#personales">
          ${tejaCategoria('i-users', 'personales')}
          <span class="buscar-fila__textos"><b>${esc(p.persona)}</b><span>Te debe</span></span>
          <span class="buscar-fila__monto">${falta}</span>
        </a></li>`;
}

/** Cómo va un fijo este mes: "Falta pagarlo, en 4 días". */
function _comoVa(c) {
  const s = situacionDelPago(c, S.gastos ?? [], { hoyISO: hoy() });
  const ella = conArticulo(nombreDelFijo(c)).startsWith('la ');
  if (s.estado === 'falta') return `Falta ${ella ? 'pagarla' : 'pagarlo'}, ${cuandoToca(s.fecha, hoy()).toLowerCase()}`;
  if (s.estado === 'vencido') return cuandoToca(s.fecha, hoy());
  if (s.estado === 'pagado') return `Ya está ${ella ? 'pagada' : 'pagado'}, el ${fechaLarga(s.fecha, hoy())}`;
  if (s.estado === 'pausado') return 'En pausa';
  if (s.estado === 'termino') return 'Ya terminó';
  return s.vuelve ? `Este mes no toca. Vuelve el ${fechaLarga(s.vuelve, hoy())}` : 'En Fijos';
}

/** Un fijo o una deuda: abre su ficha, que dice si ya se pagó. */
function _htmlPago(c) {
  const fijo = c.tipo === 'fijo';
  const monto = Number(fijo ? c.monto : c.cuotaMensual) || 0;
  const oculto = _tapado(fijo ? 'fijos' : 'deudas');
  return `<li><button type="button" class="buscar-fila" data-parte="${fijo ? 'fijos' : 'deudas'}" data-action="buscar-pago" data-id="${esc(c.id)}">
          <span class="parte-icono" aria-hidden="true">${icon(fijo ? 'recurring' : 'deudas')}</span>
          <span class="buscar-fila__textos"><b>${esc(c.descripcion || 'Pago')}</b><span>${fijo ? _comoVa(c) : 'En Deudas'}</span></span>
          ${monto > 0 ? `<span class="buscar-fila__monto">${oculto ? MASCARA : f(monto)}</span>` : ''}
        </button></li>`;
}

function _htmlNada(texto) {
  return `
      <div class="buscar__nada">
        ${htmlTinoSol('carriel', { clase: 'buscar__tino' })}
        <div class="buscar__cuadro">
          <h3>No encontramos “${esc(texto)}”</h3>
          <p>Prueba con otra palabra o entra aquí:</p>
        </div>
        <ul class="buscar__fichas alternan-sueltos" role="list">${partesCercanas(texto, { ofrece: seOfreceLugar }).map(_ficha).join('')}</ul>
      </div>`;
}

function _pintar() {
  const cuerpo = document.getElementById('buscar-body');
  const cuenta = document.getElementById('buscar-cuenta');
  const campo = _campo();
  if (!cuerpo || !campo || !cuenta) return;
  const texto = campo.value.trim();
  document.querySelector('.buscar__borrar').hidden = !campo.value;
  // Lo nuevo se lee desde arriba: en un teléfono bajito quedaba a medias.
  document.getElementById('modal-buscar').scrollTop = 0;
  if (texto.length < 2) {
    cuenta.textContent = '';
    cuerpo.innerHTML = htmlFichas();
    return;
  }
  const partes = partesDe(texto, { ofrece: seOfreceLugar, cuentas: cuentasActivas(S.cuentas ?? []).map(c => c.nombre) });
  const personas = personasDe((S.personales ?? []).filter(p => calcularPendiente(p) > 0), texto);
  const pagos = pagosDe(S.compromisos, texto);
  const movs = movimientosDe(movimientosPreparados(), texto);
  const total = partes.length + pagos.length + personas.length + movs.length;
  if (total === 0) {
    // El título ya lo dice; el conteo queda para el lector de pantalla.
    cuenta.textContent = 'Sin resultados';
    cuerpo.innerHTML = _htmlNada(texto);
    return;
  }
  cuenta.textContent = total === 1 ? '1 resultado' : `${total.toLocaleString('es-CO')} resultados`;
  const hoyISO = hoy();
  const grupo = (titulo, clase, filas) => (filas.length ? `<h3 class="buscar__titulo">${titulo}</h3><ul class="${clase}" role="list">${filas.join('')}</ul>` : '');
  cuerpo.innerHTML = grupo('Partes de Finko', 'buscar__partes', partes.map(_htmlParte))
    + grupo('Pagos', 'buscar__lista', pagos.map(_htmlPago))
    + grupo('Personas', 'buscar__lista', personas.map(_htmlPersona))
    + grupo('Movimientos', 'buscar__lista', movs.slice(0, _hasta).map(m => _htmlMovimiento(m, hoyISO)))
    + (movs.length > _hasta ? '<button type="button" class="buscar__mas" data-action="buscar-mas">Ver más</button>' : '');
}

// ── ACCIONES ─────────────────────────────────────────────────────

/** El ejemplo con una cuenta que la persona sí tiene. */
function _ejemplos() {
  const cuentas = cuentasActivas(S.cuentas ?? []).filter(c => !esCuentaEfectivo(c)).map(c => c.nombre);
  if (cuentas.length === 0 || cuentas.includes('Nequi')) return EJEMPLOS_BUSCAR;
  return EJEMPLOS_BUSCAR.map(e => e.replace('Nequi', cuentas[0]));
}

function _abrir() {
  const modal = _modal();
  const campo = _campo();
  if (!modal || !campo) return;
  campo.value = '';
  campo.placeholder = ejemploQueToca('buscar', _ejemplos());
  _hasta = TANDA;
  _pintar();
  abrirModal(modal);
  // Dentro del mismo toque: así el teclado abre también en iPhone.
  campo.focus({ preventScroll: true });
}

/** Cierra el buscador y hace lo que haría el botón de esa sección. */
function _hacer(datos, e) {
  cerrarModal(_modal());
  const boton = document.createElement('button');
  Object.assign(boton.dataset, datos);
  dispatch(boton, e);
}

/** Un gasto abre su hoja; lo demás, Movimientos con su nombre puesto. */
function _ver(el, e) {
  const { id, tipo } = el.dataset;
  if (tipo === 'gasto') { _hacer({ action: 'gasto-detalle', id, desde: 'movimientos' }, e); return; }
  cerrarModal(_modal());
  const m = movimientosPreparados().find(x => x.id === id && x.tipo === tipo);
  EventBus.emit('movimientos:ver', { texto: m ? tituloMovimiento(m) : '' });
}

/** Se llama una sola vez desde bootstrap.js. */
export function initBuscar() {
  registrarAccion('buscar-abrir', _abrir);
  registrarAccion('buscar-ver', _ver);
  registrarAccion('buscar-mas', () => {
    const desde = _hasta;
    _hasta += TANDA;
    _pintar();
    document.querySelectorAll('#buscar-body [data-action="buscar-ver"]')[desde]?.focus({ preventScroll: true });
  });
  registrarAccion('buscar-borrar', () => {
    const campo = _campo();
    if (!campo) return;
    campo.value = '';
    _pintar();
    campo.focus({ preventScroll: true });
  });
  registrarAccion('buscar-ir-hoja', (el, e) => _hacer({ action: _HOJAS[el.dataset.parte] }, e));
  registrarAccion('buscar-pago', (el, e) => _hacer({ action: 'compromiso-detalle', id: el.dataset.id }, e));
  const modal = _modal();
  modal?.addEventListener('input', (e) => {
    if (e.target.id !== 'buscar-campo') return;
    _hasta = TANDA;
    _pintar();
  });
  // Buscar en el teclado del teléfono lo cierra para ver los resultados.
  modal?.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && e.target.id === 'buscar-campo') { e.preventDefault(); e.target.blur(); }
  });
  modal?.addEventListener('click', (e) => { if (e.target.closest('a[href]')) cerrarModal(modal); });
}
