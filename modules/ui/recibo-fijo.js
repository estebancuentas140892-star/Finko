/**
 * recibo-fijo.js - lo que pasa al tocar un pago fijo en el teléfono (ADR
 * 277): pagarlo de una vez, su detalle, que se corrige dato por dato, y el
 * mes que se quiere ver. Sirve en Fijos, en Inicio y desde el buscador.
 *
 * Todo va en una sola hoja (`#modal-fijo`); lo que se corrige, en una hoja
 * chica encima, igual que el recibo de un gasto. El HTML está en
 * `fijo-vista.js`; pagar, cambiar y borrar, en `compromisos/acciones-fijo.js`.
 */

import { S } from '../core/state.js';
import { DIA_DEL_IPC } from '../core/constants.js';
import { announce } from '../infra/a11y.js';
import { leerAdjunto } from '../infra/adjuntos.js';
import { aumentoDelArriendo, mesDelContrato, seCumple } from '../infra/arriendo.js';
import { NO_CAMBIA, cobroDelFijo, cobroDelGasto, fijoEnMoneda, fijoEnPesos, filasDelCobro, loQueCobroDeMas, pesosEstimados, valorDelDia } from '../infra/cobro-textos.js';
import { logoEnElNombre, marcaDePago } from '../infra/fila-pago.js';
import { icon } from '../infra/icons.js';
import { textoPorcentaje } from '../infra/indicadores.js';
import { htmlMeses, htmlOpcionMes, prefijoMesBloque, primerMesFinko } from '../infra/mes-bloque.js';
import { desdeMiles, miles } from '../infra/miles.js';
import { esFijoEnOtraMoneda, redondearEnMoneda, textoEnMoneda } from '../infra/monedas.js';
import { nivelActual, seMuestra } from '../infra/nivel.js';
import { nombreArreglado } from '../infra/nombre-escrito.js';
import { fechaPagoDelMes } from '../infra/pago-compromiso.js';
import { montosOcultos } from '../infra/privacidad.js';
import { SALDO_MASCARA, renderAll } from '../infra/render.js';
import { esc, f, hoy } from '../infra/utils.js';
import { guardarConElGasto } from '../dominio/documentos/index.js';
import {
  borrarFijo, cambiarFijo, corregirPago, cuentaDelFijo, deshacerPago, fijoPorId, fondoDelPago, losDentroDe, pagarFijo, pausarFijo, reactivarFijo,
} from '../dominio/compromisos/acciones-fijo.js';
import { puedeSerDeuda } from '../dominio/compromisos/acciones-deuda.js';
import { conArticulo, fechaLarga, lista, mayuscula, mesDe, nombreDelFijo } from '../dominio/compromisos/fijos-textos.js';
import { cambiaElValor, cambiosDeCuando, fijosDelMes, mesMas, mesesQueToca, pagadoAntesDe, promedioDePagos, proximoDespuesDe, situacionDelPago, MESES_DE } from '../dominio/compromisos/logic/fijos-mes.js';
import { htmlParaPagar } from '../dominio/compromisos/views/detalle.js';
import { resumenDelMes } from '../dominio/compromisos/views/fijos.js';
import { accionRegistrada, dispatch, registrarAccion } from './actions.js';
import { activas } from './anotar-datos.js';
import * as anotar from './anotar-vista.js';
import { irAMesDelBloque } from './bloque-gastos.js';
import { hojaCobro, hojaMoneda } from './en-moneda.js';
import * as vista from './fijo-vista.js';
import { htmlFotoDe } from './anotar-reparto.js';
import { abrirMiniHoja, cerrarMiniHoja, htmlMiniHoja } from './mini-hoja.js';
import { abrirModal, cerrarModal } from './modales.js';
import { devolverADiaADia, eraSoloEstaVez } from './pasar-a-fijos.js';
import { pasarADeudas } from './recibo-deuda.js';
import { ponerFoto } from './reparto.js';
import { mostrarToast } from './toast.js';

const _el = id => document.getElementById(id);
const _overlay = () => _el('modal-fijo');
const _mini = () => _el('fijo-mini').firstElementChild;
const _enTelefono = () => window.matchMedia?.('(max-width: 1023.98px)').matches === true;
const _oculto = () => montosOcultos('fijos') || montosOcultos();
const _plata = n => (_oculto() ? SALDO_MASCARA : f(n));

/** El detalle abierto: el fijo, el mes en que se mira y, si se tocó uno ya hecho, su pago. */
let _visto = { id: '', mes: '', pagoId: '' };
/** El pago que se está haciendo, mientras falte algo por saber. */
let _pago = null;
/** Lo elegido en "¿Cuándo se paga?" y "Cómo es este pago". */
let _elegido = {};
let _foto = '';

/** Pone una hoja y, si no estaba abierta, la abre. */
/** `marca`: el logo de la empresa delante del título. */
function _mostrar(titulo, cuerpo, pie = '', marca = null) {
  _el('fijo-hoja-titulo').innerHTML = logoEnElNombre(marca) + esc(titulo);
  _el('fijo-hoja-cuerpo').innerHTML = cuerpo;
  _el('fijo-hoja-pie').innerHTML = pie;
  _overlay().querySelector('.ini-hoja__interior').scrollTop = 0;
  if (_overlay().hasAttribute('data-open')) _el('fijo-hoja-titulo').focus({ preventScroll: true });
  else abrirModal(_overlay());
}

const _cerrar = () => { if (_overlay().hasAttribute('data-open')) cerrarModal(_overlay()); };

/** Cierra la hoja y hace otra acción de Finko con este fijo. */
function _irA(accion, datos = {}) {
  _cerrar();
  const puente = document.createElement('button');
  Object.assign(puente.dataset, { action: accion, ...datos });
  dispatch(puente, new Event('click'));
}

// ── PAGAR ────────────────────────────────────────────────────────

/** Lo que falta saber de un pago se pregunta de a una cosa; si no falta nada, queda pagado. */
function _pagar(id, { veces = 1, mes = '' } = {}) {
  const c = fijoPorId(id);
  if (!c) return;
  const s = situacionDelPago(c, S.gastos ?? [], { hoyISO: hoy(), prefijoMes: mes || hoy().slice(0, 7) });
  _pago = { id, veces: s.estimado ? 1 : veces, mes, s, monto: s.estimado || esFijoEnOtraMoneda(c) ? 0 : s.monto * veces, enMoneda: _loQueCobran(c, veces, mes), cuentaId: cuentaDelFijo(c)?.id ?? '', conFondo: false };
  _seguirPagando();
}

/** Lo que cobran esta vez en otra moneda, con la tasa del día en que se paga; null si es en pesos. */
function _loQueCobran(c, veces, mes) {
  const cobro = cobroDelFijo(c);
  if (!cobro) return null;
  const dia = mes && mes !== hoy().slice(0, 7) ? fechaPagoDelMes(c, mes) : null;
  return { ...cobro, cot: (dia && valorDelDia(c.moneda, dia).cot) || cobro.cot, montoOriginal: redondearEnMoneda(cobro.montoOriginal * veces, cobro.moneda) };
}

function _seguirPagando() {
  const c = fijoPorId(_pago.id);
  if (!(_pago.monto > 0)) { _preguntarCuanto(c); return; }
  const cuentas = activas(S.cuentas ?? []);
  if (!cuentas.length) _pago.cuentaId = null;
  if (_pago.cuentaId !== null) {
    const cuenta = cuentas.find(x => x.id === _pago.cuentaId);
    if (!cuenta || (Number(cuenta.saldo) || 0) < _pago.monto) { _preguntarConQue(); return; }
    const fondo = _pago.conFondo ? null : fondoDelPago(_pago.monto);
    if (fondo) { const h = vista.htmlUsaElFondo(fondo, _oculto()); _mostrar('Este pago usa tu fondo', h.cuerpo, h.pie); return; }
  }
  _hacerElPago(c);
}

function _preguntarCuanto(c) {
  if (_pago.enMoneda) {
    const h = hojaCobro({ ..._pago.enMoneda, texto: 'Ya lo pagué', parte: 'fijos', alListo: (monto) => { _pago.monto = monto; _seguirPagando(); } });
    _mostrar(h.titulo, `<p class="moneda-de">${esc(nombreDelFijo(c))}</p>${h.cuerpo}`, h.pie);
    _el('cobro-monto').focus({ preventScroll: true });
    return;
  }
  const anterior = _pago.s.pagos.at(-1);
  const h = vista.htmlCuantoLlego({
    mes: _pago.s.fecha ? `en ${mesDe(_pago.s.fecha)}` : 'esta vez', valor: '', leer: nivelActual() !== 'principiante',
    anterior: anterior && !_oculto() ? { mes: mesDe(anterior.vence ?? anterior.fecha), monto: Math.round(anterior.monto / anterior.veces) } : null,
  });
  _mostrar(nombreDelFijo(c), h.cuerpo, h.pie, marcaDePago(c));
  _el('fijo-monto').focus({ preventScroll: true });
}

function _preguntarConQue({ volver = false } = {}) {
  const cuentas = activas(S.cuentas ?? []);
  const alguna = cuentas.some(c => (Number(c.saldo) || 0) >= _pago.monto);
  const suma = cuentas.reduce((t, c) => t + Math.max(0, Number(c.saldo) || 0), 0);
  const h = vista.htmlConQue({ cuentas, monto: _pago.monto, oculto: _oculto(), varias: !alguna && suma >= _pago.monto, volver });
  _mostrar('¿Con qué lo pagaste?', h.cuerpo, h.pie);
}

function _hacerElPago(c) {
  const { id, monto, cuentaId, veces, mes, enMoneda } = _pago;
  const delMes = mes && mes !== hoy().slice(0, 7) ? fechaPagoDelMes(c, mes) : null;
  const fondo = cuentaId ? fondoDelPago(monto) : null;
  const r = pagarFijo({ id, monto, cuentaId, veces, enMoneda, fecha: delMes ?? hoy() });
  if (!r.ok) { _preguntarConQue(); return; }
  _pago = null;
  _cerrar();
  avisarPago({ id, cuentaId, fondo, deshacer: r.deshacer });
}

/** "Pagaste el arriendo": cómo queda la cuenta, y Deshacer. `desdeAnotar`: dice también dónde quedó. */
export function avisarPago({ id, cuentaId, fondo = null, deshacer }, { desdeAnotar = false } = {}) {
  const cuenta = (S.cuentas ?? []).find(x => x.id === cuentaId);
  mostrarToast({
    titulo: `Pagaste ${conArticulo(nombreDelFijo(fijoPorId(id)))}`,
    detalle: !cuenta ? ['Quedó en Fijos', 'Tus cuentas no cambian'] : _oculto() ? 'Quedó en Fijos' : [`${cuenta.nombre} queda en ${f(cuenta.saldo)}`, ...(fondo ? [`Tu fondo queda en ${f(fondo.queda)}`] : []), ...(desdeAnotar ? ['Quedó en Fijos'] : [])],
    accion: { texto: 'Deshacer', alTocar: deshacer },
  });
}

function _montoEscrito() {
  const campo = _el('fijo-monto');
  const monto = desdeMiles(campo.value);
  if (monto > 0) return monto;
  campo.focus();
  announce('Escribe cuánto llegó.', 'assertive');
  return 0;
}

/** Llegó la cuenta pero se paga después: queda el valor, ya no es un estimado. */
function _guardarElValor() {
  const monto = _montoEscrito();
  if (!monto) return;
  const { id, s } = _pago;
  const deshacer = cambiarFijo(id, { monto, valorDe: s.fecha });
  _pago = null;
  _cerrar();
  mostrarToast({ titulo: `Guardaste el valor de ${conArticulo(nombreDelFijo(fijoPorId(id)))}`, detalle: 'Cuando lo pagues, márcalo con un toque', accion: { texto: 'Deshacer', alTocar: deshacer } });
}

// ── EL DETALLE ───────────────────────────────────────────────────

const _situacion = c => situacionDelPago(c, S.gastos ?? [], { hoyISO: hoy(), prefijoMes: _visto.mes, pagoId: _visto.pagoId });
const _momento = () => (_visto.mes === hoy().slice(0, 7) ? 'ahora' : _visto.mes < hoy().slice(0, 7) ? 'antes' : 'despues');

/** Lo que cobran en otra moneda, calculado en pesos; null si es en pesos. */
function _estimado(c) {
  const cobro = cobroDelFijo(c);
  return cobro && { ...cobro, estimado: Boolean(cobro.cot) };
}

/** Lo que va debajo de la tarjeta, según cómo es el pago. */
function _aparte(c, s) {
  const oculto = _oculto();
  const nivel = nivelActual();
  const enMoneda = _estimado(c);
  const partes = [];
  const falta = s.estado === 'falta' || s.estado === 'vencido';
  if (falta && _momento() !== 'despues') {
    const fondo = s.estimado || esFijoEnOtraMoneda(c) ? null : fondoDelPago(s.monto);
    if (fondo) partes.push(vista.htmlDeDondeSale(fondo, oculto));
    partes.push(htmlParaPagar(c, oculto));
  }
  if (s.pago?.enMoneda && !oculto) partes.push(vista.htmlNota([loQueCobroDeMas(s.pago.enMoneda, nivel), NO_CAMBIA(s.pago.enMoneda.moneda)]));
  if (falta && enMoneda && !oculto) partes.push(anotar.htmlDelValor({ enMoneda, tipo: 'fijos' }, { nivel }));
  if (s.pago?.servicios) partes.push(vista.htmlLoQueTrae(s.pago.servicios, oculto));
  if (cambiaElValor(c) && s.pagos.length > 1) partes.push(vista.htmlUltimos(s.pagos, promedioDePagos(s.pagos), oculto));
  if (s.cuota) {
    partes.push(vista.htmlCuotas({
      c, cuota: s.cuota, hechas: s.cuota.n - (falta ? 1 : 0), monto: Number(c.monto) || 0, oculto, hoyISO: hoy(),
      pagado: Math.max((Number(c.monto) || 0) * s.cuota.total, s.pagos.reduce((t, p) => t + p.monto, 0)),
    }));
  } else if ((MESES_DE[c.frecuencia] ?? 0) > 1 && s.estado !== 'pausado') {
    partes.push(vista.htmlMeses({ c, meses: mesesQueToca(c, hoy()), vuelve: falta ? null : s.vuelve, hoyISO: hoy() }));
  }
  if (c.debitoAutomatico && s.estado === 'pagado') partes.push(vista.htmlNota('El banco lo descontó solo', anotar.enlace({ texto: '¿No te lo descontaron?', accion: 'fijo-no-pague' })));
  else if (c.debitoAutomatico && falta) partes.push(vista.htmlNota(['El banco lo descuenta solo', s.fecha > hoy() ? 'Ese día lo confirmas con un toque' : 'Confírmalo cuando lo veas en tu cuenta']));
  const subida = aumentoDelArriendo(c, hoy(), { valorDeAntes: fecha => pagadoAntesDe(c, S.gastos ?? [], fecha) });
  if (subida && !(subida.yaCambio && (subida.tope === null || subida.monto <= subida.tope))) partes.push(vista.htmlNota(_textoSubida(subida, nivel)));
  if (s.estado === 'pausado') partes.push(vista.htmlNota(['No se suma ni sale en Inicio', s.vuelve ? `Si lo reactivas, vuelve el ${fechaLarga(s.vuelve, hoy())}` : '']));
  return partes.join('');
}

/** Cerca de la fecha del contrato, cuánto puede subir el arriendo (ADR 297). */
function _textoSubida(a, nivel) {
  const cuando = fechaLarga(a.fecha, hoy());
  if (a.tope === null) return [`Desde el ${cuando} puede subir`, `Cuánto, se sabe cerca del ${DIA_DEL_IPC} de enero`];
  return [`Desde el ${cuando} puede subir hasta <b>${esc(_plata(a.tope))}</b>`, nivel === 'principiante' ? '' : `Es ${textoPorcentaje(a.ipc)} más, lo que subieron los precios en ${a.anio - 1}`];
}

function _pie(c, s) {
  const datos = { id: c.id };
  const botones = [];
  const enlaces = [];
  const enlace = (accion, dibujo, texto) => `<button type="button" class="ini-hoja__enlace" data-action="${accion}" data-id="${esc(c.id)}">${icon(dibujo)}<span>${texto}</span></button>`;
  // Lo que descuenta el banco se confirma ese día, no antes.
  if ((s.estado === 'falta' || s.estado === 'vencido') && _momento() !== 'despues' && !(c.debitoAutomatico && s.fecha > hoy())) {
    const texto = s.estimado ? 'Anotar cuánto llegó' : c.debitoAutomatico ? 'Ya lo descontaron' : 'Ya lo pagué';
    botones.push(vista.botonFijo({ texto, icono: s.estimado ? 'boton-agrega' : 'boton-listo', accion: 'fijo-pagar', datos: { ...datos, mes: _visto.mes } }));
  }
  if (s.estado === 'pausado') botones.push(vista.botonFijo({ texto: 'Reactivar', icono: 'boton-listo', accion: 'fijo-reactivar-ya', datos }));
  if (s.estado === 'pagado' && !c.debitoAutomatico) enlaces.push(enlace('fijo-no-pague', 'refresh', 'Todavía no lo he pagado'));
  if (s.estado === 'pagado' && eraSoloEstaVez(c)) enlaces.push(enlace('fijo-solo-una', 'transferencia', 'Era solo esta vez'));
  if (puedeSerDeuda(c)) enlaces.push(enlace('fijo-a-deudas', 'deudas', 'Pasarla a Deudas'));
  if (s.estado !== 'pausado' && s.estado !== 'termino' && !c.cuotasTotal) enlaces.push(enlace('fijo-pausa', 'pausa', 'Pausar'));
  enlaces.push(enlace('fijo-borrar', 'trash', 'Borrar'));
  return `${botones.join('')}<div class="fijo-pie">${enlaces.join('')}</div>`;
}

/**
 * Abre el detalle de un fijo.
 * @param {string} id
 * @param {{ mes?: string, pagoId?: string }} [d] El mes en que se mira y, si se tocó uno ya hecho, su pago.
 */
export function abrirFijo(id, { mes = hoy().slice(0, 7), pagoId = '' } = {}) {
  const c = fijoPorId(id);
  if (!c) return;
  _visto = { id, mes, pagoId };
  _pago = null;
  const s = _situacion(c);
  const cuenta = s.pago ? (S.cuentas ?? []).find(x => x.id === s.pago.cuentaId) : cuentaDelFijo(c);
  const extranjero = esFijoEnOtraMoneda(c);
  const enMoneda = !s.pago && !_oculto() ? _estimado(c) : null;
  const cobrado = _oculto() ? null : s.pago?.enMoneda ?? null;
  const valor = enMoneda && !(s.monto > 0) ? textoEnMoneda(c.montoOriginal, c.moneda) : _plata(s.monto);
  _mostrar(c.cuotasTotal ? 'Tu compra' : 'Tu pago', vista.htmlFijo({
    c, s, valor, cerca: s.pago ? s.pago.enMoneda?.cobroEstimado : s.estimado || enMoneda?.estimado, debajo: enMoneda ? anotar.htmlEnMoneda(enMoneda, null, nivelActual()) : cobrado ? vista.htmlComoSeCobro(filasDelCobro(cobrado, nivelActual())) : '',
    cobro: cobrado && s.pago.partes === 1 ? `${cobrado.cobroEstimado ? 'Poner' : 'Cambiar'} lo que cobró el banco` : '', oculto: _oculto(), hoyISO: hoy(), momento: _momento(), cuenta, hayCuentas: activas(S.cuentas ?? []).length > 0, basico: nivelActual() === 'principiante', personalizadas: S.categoriasPersonalizadas ?? [],
    proximo: s.vuelve ?? s.fecha ?? proximoDespuesDe(c, S.gastos ?? [], hoy(), hoy()), corregible: Boolean(s.pago) || !extranjero,
  }) + _aparte(c, s), _pie(c, s));
}

/** Vuelve a pintar el detalle después de un cambio y deja el foco donde estaba. */
function _repintar(hoja) {
  abrirFijo(_visto.id, { mes: _visto.mes, pagoId: _visto.pagoId });
  const donde = hoja === 'foto' || hoja === 'factura' ? '[data-hoja="foto"], [data-hoja="factura"]' : `[data-hoja="${hoja}"]`;
  _el('fijo-hoja-cuerpo').querySelector(donde)?.focus({ preventScroll: true });
}

// ── LAS HOJAS CHICAS ─────────────────────────────────────────────

const _LISTO = accion => vista.botonFijo({ texto: 'Listo', accion, icono: 'boton-listo' });

const HOJAS = {
  cuenta: (c, s) => ({
    titulo: s.pago ? '¿Con qué lo pagaste?' : c.debitoAutomatico ? '¿De qué cuenta lo descuentan?' : '¿Con qué lo pagas?',
    cuerpo: anotar.htmlHojaCuenta({ cuentas: activas(S.cuentas ?? []), tarjetas: [], elegida: s.pago ? s.pago.cuentaId : cuentaDelFijo(c)?.id, ocultos: _oculto(), accion: 'fijo-poner-cuenta' }),
  }),
  cuando: (c) => {
    const proximo = proximoDespuesDe(c, S.gastos ?? [], hoy(), hoy()) ?? hoy();
    _elegido = { frecuencia: c.frecuencia ?? 'Mensual', dia: Number(c.diaPago) || Number(hoy().slice(8)), mes: proximo.slice(0, 7), semana: new Date(`${proximo}T12:00:00`).getDay() };
    return { titulo: '¿Cuándo se paga?', cuerpo: _htmlCuando(c), pie: _LISTO('fijo-guardar-cuando') };
  },
  contrato: (c) => {
    const cumple = seCumple(c);
    _elegido = { mes: cumple?.mes ?? 0, anio: Number(mesDelContrato(c)?.slice(0, 4)) || 0, vivienda: !c.noEsVivienda, dia: cumple?.dia ?? (Number(c.diaPago) || 1) };
    return { titulo: '¿En qué mes empezó tu contrato?', cuerpo: vista.htmlContrato(_elegido, { hoyISO: hoy(), accion: 'fijo-contrato' }), pie: _LISTO('fijo-guardar-contrato') };
  },
  como: (c) => {
    _elegido = { automatico: c.debitoAutomatico === true, cambia: cambiaElValor(c), mensual: !c.frecuencia || c.frecuencia === 'Mensual' };
    return { titulo: 'Cómo es este pago', cuerpo: vista.htmlComo(_elegido), pie: _LISTO('fijo-guardar-como') };
  },
  cobro: (c, s) => hojaCobro({ ...cobroDelGasto(s.pago.enMoneda), parte: 'fijos', monto: s.pago.enMoneda.cobroEstimado ? null : s.monto, alListo: (monto) => { if (_corregirPago({ monto })) _listo(); } }),
  moneda: c => hojaMoneda({
    parte: 'fijos',
    moneda: c.moneda, montoOriginal: c.montoOriginal, monto: c.monto,
    alListo: (r) => { cambiarFijo(c.id, r.moneda ? fijoEnMoneda({ ...r, cot: valorDelDia(r.moneda).cot }) : fijoEnPesos(r.monto)); _listo(); },
  }),
  corregir: (c, s) => ({
    titulo: 'Corregir',
    cuerpo: `
      ${esFijoEnOtraMoneda(c) ? vista.htmlCadaVez({ cuanto: textoEnMoneda(c.montoOriginal, c.moneda), pesos: pesosEstimados(cobroDelFijo(c)) }) : ''}
      ${_seCorrigeElValor(c, s) ? `<div class="dia-dato"><label for="fijo-corregir-monto">${s.pago ? 'Cuánto pagaste' : s.estimado ? 'Cuánto llega, más o menos' : 'Cuánto es'}</label><span class="dia-dato__valor"><span aria-hidden="true">$</span><input type="text" id="fijo-corregir-monto" inputmode="numeric" autocomplete="off" data-miles value="${esc(miles(s.monto))}"></span></div>` : ''}
      <div class="dia-dato"><label for="fijo-corregir-nombre">Cómo se llama</label><input type="text" id="fijo-corregir-nombre" maxlength="60" autocomplete="off" value="${esc(nombreDelFijo(c))}"></div>
      ${!esFijoEnOtraMoneda(c) && !c.cuotasTotal && !cambiaElValor(c) && seMuestra('otra-moneda') ? anotar.htmlFichaDeLaMoneda(null, 'fijo-hoja') : ''}
      ${nivelActual() === 'principiante' ? '' : anotar.enlace({ texto: 'Ver todos los datos', accion: 'fijo-datos' })}`,
    pie: vista.botonFijo({ texto: 'Guardar', accion: 'fijo-guardar', icono: 'boton-listo' }),
  }),
  factura: () => ({
    titulo: 'La factura de este pago', cuerpo: '<p class="ano-privacidad">Queda guardada en tu celular, con este pago.</p>',
    pie: vista.botonFijo({ texto: 'Elegir una foto o un PDF', accion: 'fijo-archivo', datos: { fuente: 'archivo' }, principal: false }) + vista.botonFijo({ texto: 'Tomar la foto', accion: 'fijo-archivo', datos: { fuente: 'camara' }, icono: 'camara' }),
  }),
  foto: () => ({
    titulo: 'Tu factura', cuerpo: '<div id="fijo-foto" aria-live="polite"><p class="ano-privacidad">Buscando tu factura.</p></div>',
    pie: `<div class="ano-dias">${vista.botonFijo({ texto: 'Quitar', accion: 'fijo-quitar-factura', principal: false })}${vista.botonFijo({ texto: 'Cambiarla', accion: 'fijo-hoja', datos: { hoja: 'factura' }, principal: false })}</div>`,
  }),
};

/** Un pago repartido entre cuentas o en otra moneda no cambia de valor aquí. */
const _seCorrigeElValor = (c, s) => !esFijoEnOtraMoneda(c) && !(s.pago && (s.pago.partes > 1 || s.pago.veces > 1));
const _htmlCuando = c => vista.htmlCuando(_elegido, { hoyISO: hoy(), compra: Boolean(c.cuotasTotal) });

function _cerrarHoja() {
  if (_mini()) cerrarMiniHoja(_mini());
}

function _soltarFoto() {
  if (_foto) URL.revokeObjectURL(_foto);
  _foto = '';
}

function _abrirHoja(nombre, origen) {
  const c = fijoPorId(_visto.id);
  if (!c) return;
  const s = _situacion(c);
  // Una factura que falta por pagar se lee: de ella sale cuánto llegó.
  if (nombre === 'factura' && !s.pago && !s.factura) { _leerFactura(c.id); return; }
  _cerrarHoja();
  _el('fijo-mini').innerHTML = htmlMiniHoja({ id: 'fijo-hoja-chica', ...HOJAS[nombre](c, s) });
  _mini().dataset.hoja = nombre;
  abrirMiniHoja(_mini(), { origen, alCerrar: () => { _soltarFoto(); _el('fijo-mini').replaceChildren(); } });
  if (nombre === 'cuando' || nombre === 'como') _mini().querySelector('[aria-pressed="true"]')?.focus({ preventScroll: true });
  if (nombre === 'foto') _verFactura(s.pago ?? { ...s.factura, id: c.id });
}

const _leerFactura = id => _irA('fijo-anotar', { como: 'foto', id });

async function _verFactura(pago) {
  const guardado = await leerAdjunto(pago.adjuntoId).catch(() => null);
  const donde = _el('fijo-foto');
  if (!donde) return;
  if (!guardado) { donde.innerHTML = '<p class="ano-privacidad">Esta factura ya no está en tu celular. Puedes poner otra.</p>'; return; }
  const { archivo, vista: previa, ficha } = guardado;
  const pdf = archivo.type === 'application/pdf';
  _soltarFoto();
  if (!pdf) _foto = URL.createObjectURL(archivo);
  donde.innerHTML = anotar.htmlHojaFoto({ vista: pdf ? previa ?? '' : _foto, nombre: ficha?.nombre }) + htmlFotoDe(pago, _oculto());
}

/** En la hoja chica, por qué no se pudo. */
function _decirError(texto) {
  const cuerpo = _mini().querySelector('.mini-hoja__cuerpo');
  cuerpo.querySelector('.pu-fallo')?.parentElement.remove();
  cuerpo.insertAdjacentHTML('afterbegin', `<div role="alert">${anotar.htmlAviso('No se cambió.', ` ${texto}`)}</div>`);
  cuerpo.scrollTo?.({ top: 0 });
}

function _listo() {
  const hoja = _mini()?.dataset.hoja;
  _cerrarHoja();
  _repintar(hoja);
  announce('Listo, quedó corregido.');
}

/** Corrige el pago que se está viendo. */
function _corregirPago(cambios) {
  const s = _situacion(fijoPorId(_visto.id));
  const r = corregirPago(s.pago.id, cambios);
  if (_visto.pagoId) _visto.pagoId = r.gastoId;
  if (!r.ok) { _decirError(`En esa cuenta faltan ${_plata(r.falta)}.`); return null; }
  return r;
}

function _ponerCuenta(id) {
  const c = fijoPorId(_visto.id);
  if (_situacion(c).pago) { if (_corregirPago({ cuentaId: id })) _listo(); return; }
  cambiarFijo(c.id, c.debitoAutomatico ? { cuentaDebitoId: id } : { cuentaPagoId: id });
  _listo();
}

function _guardarCuando() {
  const c = fijoPorId(_visto.id);
  const r = cambiosDeCuando(c, _elegido, { gastos: S.gastos ?? [], hoyISO: hoy() });
  if (r.error) { _decirError(r.error); return; }
  if (Object.keys(r.cambios).length) cambiarFijo(c.id, r.cambios);
  _listo();
}

/** El mes del contrato del arriendo y si es para vivir (ADR 297). */
function _guardarContrato() {
  const d = _elegido;
  if (d.vivienda && !(d.mes && d.anio)) { _decirError(d.mes ? 'Elige el año.' : 'Elige el mes.'); return; }
  cambiarFijo(_visto.id, { contratoDesde: d.mes && d.anio ? `${d.anio}-${String(d.mes).padStart(2, '0')}` : null, noEsVivienda: !d.vivienda });
  _listo();
}

function _guardarComo() {
  const c = fijoPorId(_visto.id);
  const { automatico, cambia } = _elegido;
  const cambios = {};
  if (cambia !== cambiaElValor(c)) Object.assign(cambios, { montoVariable: cambia, valorDe: null });
  if (automatico !== (c.debitoAutomatico === true)) {
    const cuenta = cuentaDelFijo(c)?.id ?? null;
    Object.assign(cambios, automatico ? { debitoAutomatico: true, cuentaDebitoId: cuenta } : { debitoAutomatico: false, cuentaDebitoId: null, cuentaPagoId: cuenta });
  }
  if (Object.keys(cambios).length) cambiarFijo(c.id, cambios);
  _listo();
  if (automatico && !fijoPorId(c.id).cuentaDebitoId && activas(S.cuentas ?? []).length) _abrirHoja('cuenta', _el('fijo-hoja-cuerpo').querySelector('[data-hoja="cuenta"]'));
}

function _guardarCorregido() {
  const c = fijoPorId(_visto.id);
  const s = _situacion(c);
  const escrito = _el('fijo-corregir-nombre').value.trim();
  // Si lo completo es lo que ya tenía, la persona lo quiso más corto.
  const completo = nombreArreglado(escrito, { fijo: true });
  const nombre = completo === nombreDelFijo(c) ? escrito : completo;
  const campo = _el('fijo-corregir-monto');
  const monto = campo ? desdeMiles(campo.value) : s.monto;
  if (!(monto > 0)) { campo.focus(); announce('Escribe un valor.', 'assertive'); return; }
  if (!nombre) { _el('fijo-corregir-nombre').focus(); announce('Escribe un nombre.', 'assertive'); return; }
  if (s.pago && monto !== s.monto && !_corregirPago({ monto })) return;
  const cambios = { ...(nombre === nombreDelFijo(c) ? {} : { descripcion: nombre }), ...(!s.pago && monto !== s.monto ? { monto } : {}) };
  if (Object.keys(cambios).length) cambiarFijo(c.id, cambios);
  _listo();
}

/** El pago que se está viendo: su gasto o, si falta pagarlo, el fijo que lo espera. */
function _elPago() {
  const fijo = fijoPorId(_visto.id);
  const { pago, fecha } = _situacion(fijo);
  return pago ? { gasto: S.gastos.find(g => g.id === pago.id) } : { fijo, vence: fecha };
}

function _ponerFactura(archivo) {
  if (!archivo) return;
  ponerFoto(_elPago(), guardarConElGasto({ archivo }));
  _listo();
}

function _quitarFactura() {
  const pago = _elPago();
  const volver = ponerFoto(pago, null);
  _listo();
  mostrarToast({ titulo: 'Quitaste la factura', detalle: pago.gasto ? 'Lo que pagaste sigue igual' : 'El pago sigue igual', accion: { texto: 'Deshacer', alTocar: () => { volver(); if (_overlay().hasAttribute('data-open')) _repintar('foto'); } } });
}

// ── PAUSAR, REACTIVAR, BORRAR Y DEVOLVER UN PAGO ─────────────────

/** Un cambio del fijo que cierra la hoja y se puede deshacer. */
function _yaEsta(titulo, detalle, deshacer) {
  _cerrar();
  mostrarToast({ titulo, detalle, accion: { texto: 'Deshacer', alTocar: deshacer } });
}

const _elNombre = id => conArticulo(nombreDelFijo(fijoPorId(id)));

function _pausar(id) {
  const pagado = situacionDelPago(fijoPorId(id), S.gastos ?? [], { hoyISO: hoy() }).estado === 'pagado';
  const deshacer = pausarFijo(id);
  _yaEsta(`Pausaste ${_elNombre(id)}`, [pagado ? `Lo de ${mesDe(hoy())} queda pagado` : 'No se suma ni sale en Inicio'], deshacer);
}

function _reactivar(id) {
  const deshacer = reactivarFijo(id);
  const fecha = proximoDespuesDe(fijoPorId(id), S.gastos ?? [], '', hoy());
  _yaEsta(`Reactivaste ${_elNombre(id)}`, fecha ? `Vuelve el ${fechaLarga(fecha, hoy())}` : 'Ya vuelve a sumar', deshacer);
}

function _borrar(id) {
  const titulo = `Borraste ${_elNombre(id)}`;
  const pagos = (S.gastos ?? []).some(g => g.compromisoId === id);
  const adentro = losDentroDe(id).map(c => conArticulo(nombreDelFijo(c)));
  const vuelven = adentro.length ? `${mayuscula(lista(adentro))} ${adentro.length > 1 ? 'vuelven' : 'vuelve'} a estar aparte` : '';
  _yaEsta(titulo, vuelven || pagos ? vuelven || 'Lo que ya pagaste sigue en Movimientos' : 'Ya no se suma en tus fijos', borrarFijo(id));
}

function _noLoPague() {
  const s = _situacion(fijoPorId(_visto.id));
  if (!s.pago) return;
  const cuenta = (S.cuentas ?? []).find(x => x.id === s.pago.cuentaId);
  deshacerPago(s.pago.id);
  _cerrar();
  mostrarToast({ titulo: `Falta pagar ${_elNombre(_visto.id)}`, detalle: cuenta && !_oculto() ? `${cuenta.nombre} vuelve a ${f((S.cuentas ?? []).find(x => x.id === cuenta.id).saldo)}` : 'Volvió a tus pagos por hacer' });
}

// ── EL MES ───────────────────────────────────────────────────────

function _elegirMes() {
  const visto = prefijoMesBloque();
  const primero = primerMesFinko();
  const desde = `${primero.anio}-${String(primero.mes + 1).padStart(2, '0')}`;
  const filas = [];
  for (let p = mesMas(hoy().slice(0, 7), 1); p >= desde; p = mesMas(p, -1)) {
    const [anio, mes] = p.split('-').map(Number);
    filas.push(htmlOpcionMes({ accion: 'fijo-ir-mes', anio, mes: mes - 1, dato: resumenDelMes(p), elegido: p === visto }));
  }
  _mostrar('¿Qué mes quieres ver?', htmlMeses(filas));
}

function _irAlMes({ anio, mes }) {
  _cerrar();
  irAMesDelBloque(Number(anio), Number(mes));
  renderAll();
  document.querySelector('#sec-compromisos .dia-mes')?.focus({ preventScroll: true });
}

// ── CONECTAR ─────────────────────────────────────────────────────

/** Cuántos pagos de ese fijo faltan este mes: el botón de Inicio los cobra juntos. */
function _faltan(id) {
  const m = fijosDelMes({ compromisos: [fijoPorId(id)], gastos: S.gastos ?? [], prefijoMes: hoy().slice(0, 7), hoyISO: hoy() });
  return Math.max(1, m.cuantos - m.hechos);
}

/** Se llama una vez desde bootstrap.js, con las acciones de los dominios ya registradas. */
export function initReciboFijo() {
  if (!_overlay()) return;
  const enElTelefono = (deSiempre, fn) => (el, e) => (_enTelefono() && fijoPorId(el?.dataset?.id) ? fn(el) : deSiempre?.(el, e));
  const ficha = accionRegistrada('compromiso-detalle');
  const acciones = {
    'compromiso-detalle': enElTelefono(ficha, el => abrirFijo(el.dataset.id, { mes: el.dataset.mes || undefined })),
    'inicio-pagar-uno': enElTelefono(accionRegistrada('inicio-pagar-uno'), el => _pagar(el.dataset.id, { veces: _faltan(el.dataset.id) })),
    'fijo-dato': (el) => { const { id, hoja } = el.dataset; abrirFijo(id); _abrirHoja(hoja, document.querySelector(`#modal-fijo [data-hoja="${hoja}"]`)); },
    'fijo-ver': el => abrirFijo(el.dataset.id, { mes: el.dataset.mes || prefijoMesBloque(), pagoId: el.dataset.pago ?? '' }),
    'fijo-pagar': el => _pagar(el.dataset.id, { mes: el.dataset.mes ?? '' }),
    'fijo-si': () => { _pago.conFondo = true; _seguirPagando(); },
    'fijo-otra': () => { _pago.avisado = true; _preguntarConQue({ volver: true }); },
    'fijo-volver': _seguirPagando,
    'fijo-con': (el) => { _pago.cuentaId = el.dataset.cuenta || null; _pago.conFondo = Boolean(_pago.avisado); _seguirPagando(); },
    'fijo-repartir': () => _irA('agenda-marcar-pagado-fijo', { id: _pago.id, monto: String(_pago.monto) }),
    'fijo-igual': (el) => { _el('fijo-monto').value = miles(el.dataset.monto); _el('fijo-monto').focus(); },
    'fijo-llego-pagado': () => { const monto = _montoEscrito(); if (monto) { _pago.monto = monto; _seguirPagando(); } },
    'fijo-llego-despues': _guardarElValor,
    'fijo-leer': () => _leerFactura(_pago.id),
    'fijo-hoja': el => _abrirHoja(el.dataset.hoja, el),
    'fijo-poner-cuenta': el => _ponerCuenta(el.dataset.valor),
    'fijo-cuando': (el) => {
      const { campo, valor } = el.dataset;
      _elegido[campo] = campo === 'dia' || campo === 'semana' ? Number(valor) : valor;
      _mini().querySelector('.mini-hoja__cuerpo').innerHTML = _htmlCuando(fijoPorId(_visto.id));
      _mini().querySelector(`[data-campo="${campo}"][data-valor="${valor}"]`)?.focus({ preventScroll: true });
    },
    'fijo-como': (el) => {
      _elegido[el.dataset.campo] = Boolean(el.dataset.valor);
      _mini().querySelector('.mini-hoja__cuerpo').innerHTML = vista.htmlComo(_elegido);
      _mini().querySelector(`[data-campo="${el.dataset.campo}"][data-valor="${el.dataset.valor}"]`)?.focus({ preventScroll: true });
    },
    'fijo-contrato': (el) => {
      const { campo, valor } = el.dataset;
      _elegido[campo] = campo === 'vivienda' ? Boolean(valor) : Number(valor);
      _mini().querySelector('.mini-hoja__cuerpo').innerHTML = vista.htmlContrato(_elegido, { hoyISO: hoy(), accion: 'fijo-contrato' });
      _mini().querySelector(`[data-campo="${campo}"][data-valor="${valor}"]`)?.focus({ preventScroll: true });
    },
    'fijo-guardar-contrato': _guardarContrato,
    'fijo-guardar-cuando': _guardarCuando,
    'fijo-guardar-como': _guardarComo,
    'fijo-guardar': _guardarCorregido,
    // La ficha completa: pausas con fechas, saltar un pago, el último pago y editar.
    'fijo-datos': (el, e) => { Object.assign(el.dataset, { id: _visto.id, mes: _visto.mes }); _cerrar(); ficha?.(el, e); },
    'fijo-archivo': (el) => { const campo = _el(el.dataset.fuente === 'camara' ? 'fijo-camara' : 'fijo-archivo'); campo.value = ''; campo.click(); },
    'fijo-quitar-factura': _quitarFactura,
    'fijo-no-pague': _noLoPague,
    'fijo-solo-una': () => { const { id } = _visto; _cerrar(); devolverADiaADia(id); },
    'fijo-a-deudas': () => { const { id } = _visto; _cerrar(); pasarADeudas(id); },
    'fijo-pausa': el => _pausar(el.dataset.id),
    'fijo-reactivar-ya': el => _reactivar(el.dataset.id),
    'fijo-borrar': el => _borrar(el.dataset.id),
    'fijo-elegir-mes': _elegirMes,
    'fijo-ir-mes': el => _irAlMes(el.dataset),
  };
  for (const [nombre, fn] of Object.entries(acciones)) registrarAccion(nombre, fn);
  for (const id of ['fijo-camara', 'fijo-archivo']) _el(id).addEventListener('change', e => _ponerFactura(e.target.files?.[0]));
  _overlay().addEventListener('keydown', (e) => {
    if (e.key !== 'Enter' || e.target.tagName !== 'INPUT') return;
    e.preventDefault();
    if (e.target.id === 'fijo-monto') { const monto = _montoEscrito(); if (monto) { _pago.monto = monto; _seguirPagando(); } } else _guardarCorregido();
  });
}
