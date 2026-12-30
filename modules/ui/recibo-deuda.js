/**
 * recibo-deuda.js - lo que pasa al tocar una deuda en el teléfono (ADR 283):
 * pagar su cuota de una vez, abonarle, su detalle, que se corrige dato por
 * dato, y qué pagar primero. Sirve en Deudas, en Inicio y desde el buscador.
 *
 * Todo va en una sola hoja (`#modal-deuda`); lo que se corrige, en una hoja
 * chica encima, como en un pago fijo. El HTML está en `deuda-vista.js`; pagar,
 * cambiar y borrar, en `compromisos/acciones-deuda.js`.
 */

import { htmlTinoSol } from '../infra/ilustraciones.js';
import { S } from '../core/state.js';
import { announce } from '../infra/a11y.js';
import { interesDelPago, loQueBaja, tasaDelMes } from '../infra/interes-deuda.js';
import { tejaDePago } from '../infra/fila-pago.js';
import { usuraHoy } from '../infra/indicadores.js';
import { desdeMiles, miles as conPuntos } from '../infra/miles.js';
import { nivelActual } from '../infra/nivel.js';
import { montosOcultos } from '../infra/privacidad.js';
import { SALDO_MASCARA, renderAll } from '../infra/render.js';
import { f, htmlEnLineas, hoy } from '../infra/utils.js';
import { fondoDelPago } from '../dominio/compromisos/acciones-fijo.js';
import {
  anotarCargo, borrarDeuda, cambiarDeuda, cuentaDeLaDeuda, cuotaPendiente, deshacerPagoDeuda, deudaPorId, deudasDeHoy, elegirPlan, loMaximo, pagarDeuda, pagosDeLaDeuda, pasarDeudaAFijos, pasarDeudaAMeDeben, pasarFijoADeudas,
} from '../dominio/compromisos/acciones-deuda.js';
import { aQuien, deQuien, enFrase, mesDe, meses, queCambio } from '../dominio/compromisos/deudas-textos.js';
import { conArticulo, nombreDelFijo } from '../dominio/compromisos/fijos-textos.js';
import { comprasACuotas } from '../dominio/compromisos/logic/compras.js';
import { comoVa, cuotaQueLaBaja, esTarjeta, mesesMenos, proximaFecha } from '../dominio/compromisos/logic/deudas-plan.js';
import { alternarOtraForma, decirQueCambio, htmlPlanCorto } from '../dominio/compromisos/views/deudas-telefono.js';
import { accionRegistrada, dispatch, registrarAccion } from './actions.js';
import { activas } from './anotar-datos.js';
import { boton } from './anotar-vista.js';
import { cifrasDelPago } from './cifras-del-pago.js';
import * as vista from './deuda-vista.js';
import { abrirMiniHoja, cerrarMiniHoja, htmlMiniHoja } from './mini-hoja.js';
import { abrirModal, cerrarModal } from './modales.js';
import { quedoElPago } from './pago-sin-guardar.js';
import { pedirAlGuardar } from './pedir-lugar.js';
import { mostrarToast } from './toast.js';

const _el = id => document.getElementById(id);
const _overlay = () => _el('modal-deuda');
const _mini = () => _el('deuda-mini').firstElementChild;
const _enTelefono = () => window.matchMedia?.('(max-width: 1023.98px)').matches === true;
const _oculto = () => montosOcultos('deudas') || montosOcultos();
const _plata = n => (_oculto() ? SALDO_MASCARA : f(n));
const _con = () => ({ plata: _plata, oculto: _oculto(), hoyISO: hoy(), nivel: nivelActual() });
const _vivas = () => (S.compromisos ?? []).filter(c => deudaPorId(c.id) && c.activo !== false && Number(c.saldoTotal) > 0);

/** La deuda que se está viendo. */
let _id = '';
/** El abono que se está haciendo: `demas` dice qué es lo que pasa de la cuota. */
let _abono = null;
/** El pago al que se le anota lo que cobraron de más. */
let _cargo = null;
/** Lo elegido en "¿Cuánto interés te cobran?". */
let _unidad = 'mensual';

function _mostrar(titulo, { cuerpo, pie = '', tino = '' }) {
  _cerrarHoja();
  // Tino se asoma por encima de la hoja en el plan (ADR 332) y al terminar una deuda (ADR 339).
  _overlay().querySelector('.tino-asomado')?.remove();
  if (tino) _overlay().querySelector('.ini-hoja__interior').insertAdjacentHTML('beforebegin', htmlTinoSol(tino, { clase: 'tino-asomado' }));
  _el('deuda-hoja-titulo').textContent = titulo;
  _el('deuda-hoja-cuerpo').innerHTML = cuerpo;
  _el('deuda-hoja-pie').innerHTML = pie;
  _overlay().querySelector('.ini-hoja__interior').scrollTop = 0;
  if (_overlay().hasAttribute('data-open')) _el('deuda-hoja-titulo').focus({ preventScroll: true });
  else abrirModal(_overlay());
}

const _cerrar = () => { if (_overlay().hasAttribute('data-open')) cerrarModal(_overlay()); };

function _irA(accion, datos = {}) {
  _cerrar();
  const puente = document.createElement('button');
  Object.assign(puente.dataset, { action: accion, ...datos });
  dispatch(puente, new Event('click'));
}

/** Hace un cambio y, si movió el orden, Deudas lo dice. */
function _conElOrden(tipo, id, cambio) {
  const antes = deudasDeHoy();
  const r = cambio();
  if (r?.ok === false) return r;
  decirQueCambio(queCambio({ ids: antes.orden.map(d => d.id), plan: antes.plan }, deudasDeHoy(), { tipo, id }));
  renderAll();
  return r;
}

const _deshacer = volver => ({ texto: 'Deshacer', alTocar: () => { volver(); decirQueCambio(''); renderAll(); } });

// ── PAGAR Y ABONAR ───────────────────────────────────────────────

/** "Ya lo pagué": si se sabe de dónde salió y alcanza, queda pagado; si no, se pregunta. */
function _pagarCuota(id) {
  const c = deudaPorId(id);
  if (!c) return;
  const monto = cuotaPendiente(c)?.monto ?? 0;
  const cuentas = activas(S.cuentas ?? []);
  const cuenta = cuentaDeLaDeuda(c);
  if (monto > 0 && !cuentas.length) { _pedirLugar({ id, monto }); return; }
  const directo = monto > 0 && cuenta && (Number(cuenta.saldo) || 0) >= monto && !fondoDelPago(monto);
  if (!directo) { _abrirAbono(id, monto); return; }
  _guardarPago({ id, monto, cuentaId: cuenta.id });
}

/** Sin ninguna cuenta: de dónde salió, y después se guarda (ADR 364). */
function _pedirLugar(pago, alVolver) {
  _cerrar();
  pedirAlGuardar({ que: 'pago', sale: pago.monto, alListo: cuentaId => _guardarPago({ ...pago, cuentaId }), alVolver });
}

function _guardarPago({ id, monto, cuentaId, cargo = null }) {
  const c = deudaPorId(id);
  const antes = { frase: enFrase(c, _vivas()), a: aQuien(c, _vivas()), de: deQuien(c, _vivas()), cuota: cuotaPendiente(c), mensual: Number(c.cuotaMensual) || 0, m: deudasDeHoy() };
  const fondo = cuentaId ? fondoDelPago(monto) : null;
  const r = _conElOrden('pago', id, () => pagarDeuda({ id, monto, cuentaId, cargo }));
  if (!r.ok) { _abrirAbono(id, monto); return; }
  if (!quedoElPago({ id, deshacer: () => _deshacer(r.deshacer).alTocar(), reintentar: () => _guardarPago({ id, monto, cuentaId, cargo }) })) { _cerrar(); return; }
  const cuenta = (S.cuentas ?? []).find(x => x.id === cuentaId);
  const queda = !cuenta ? ['Tus cuentas no cambian'] : _oculto() ? [] : [`${cuenta.nombre} queda en ${f(cuenta.saldo)}`, ...(fondo ? [`Tu fondo queda en ${f(fondo.queda)}`] : [])];
  if (r.saldo <= 0) {
    _celebrar(c, { ...antes, cuentas: queda, deshacer: r.deshacer });
    return;
  }
  _cerrar();
  const esLaCuota = antes.cuota && monto - (cargo?.monto ?? 0) === antes.cuota.monto;
  mostrarToast({
    titulo: esLaCuota ? `Pagaste ${esTarjeta(c) ? `el mínimo ${antes.de}` : `la cuota ${antes.de}`}` : `Abonaste ${antes.a}`,
    detalle: cuenta ? '' : 'Tus cuentas no cambian.',
    cifras: _oculto() ? [] : [{ logo: tejaDePago(c, '', S.categoriasPersonalizadas ?? []), texto: 'Te falta por pagar', valor: f(r.saldo), debe: true }, ...cifrasDelPago(cuenta, fondo)],
    enlace: c.tipo === 'deuda-entidad' && !cargo ? { texto: 'Me cobraron más', metal: 'cobre', alTocar: () => _abrirCargo(r.gastoId) } : null,
    accion: _deshacer(r.deshacer),
  });
}

function _abrirAbono(id, monto = 0) {
  const c = deudaPorId(id);
  if (!c) return;
  const cuentas = activas(S.cuentas ?? []);
  const pendiente = cuotaPendiente(c);
  const total = loMaximo(c);
  const tarjeta = esTarjeta(c);
  const cuota = pendiente?.monto ?? 0;
  const atajos = [
    cuota > 0 && cuota < total ? { texto: tarjeta ? 'Pago mínimo' : 'La cuota', monto: cuota } : null,
    tarjeta || !cuota || total <= cuota * 3 ? { texto: tarjeta ? 'Pago total' : 'Todo', monto: total } : null,
  ].filter(Boolean);
  _id = id;
  _abono = { id, monto: Math.min(monto, total), cuota, total, tarjeta, atajos, cuentas, cuentaId: cuentaDeLaDeuda(c)?.id ?? (cuentas.length ? '' : null), demas: '' };
  const aquien = aQuien(c, _vivas());
  _mostrar(tarjeta ? '¿Cuánto pagas de la tarjeta?' : aquien.length > 30 ? '¿Cuánto abonas?' : `¿Cuánto le abonas ${aquien}?`, { cuerpo: vista.htmlAbonar(_abono, _con()), pie: boton({ texto: 'Guardar pago', accion: 'deuda-guardar-pago', id: 'deuda-guardar-pago' }) });
  _decirResultado();
  if (!(monto > 0)) _el('deuda-monto').focus({ preventScroll: true });
}

/** Lo que pasa de la cuota, si puede ser mora o seguros: solo con un banco y pocos pesos. */
const _pasaDeLaCuota = a => (deudaPorId(a.id).tipo === 'deuda-entidad' && !a.tarjeta && a.cuota > 0 && a.monto > a.cuota && a.monto - a.cuota < a.cuota / 2 ? a.monto - a.cuota : 0);
const _cargoDelAbono = a => (a.demas === 'cargo' && _pasaDeLaCuota(a) ? { tipo: 'otro', monto: _pasaDeLaCuota(a) } : null);

/** Por qué no se puede guardar, o ''. */
function _loQueImpide(a) {
  const cuenta = a.cuentas.find(x => x.id === a.cuentaId);
  if (!(a.monto > 0)) return 'Escribe cuánto pagaste.';
  if (a.monto - (_cargoDelAbono(a)?.monto ?? 0) > a.total) return 'Es más de lo que debes.';
  if (a.cuentaId === '') return 'Elige de dónde sale.';
  if (cuenta && (Number(cuenta.saldo) || 0) < a.monto) return `En ${cuenta.nombre} no alcanza.`;
  return '';
}

/** Lo que pasa si se guarda, mientras se escribe. */
function _decirResultado() {
  const a = _abono;
  const c = deudaPorId(a.id);
  const partes = [];
  const demas = _pasaDeLaCuota(a);
  if (demas) partes.push(vista.htmlQueEsLoDeMas({ demas, es: a.demas }, _con()));
  const cargo = _cargoDelAbono(a);
  const cuenta = a.cuentas.find(x => x.id === a.cuentaId);
  if (a.monto > 0 && a.monto - (cargo?.monto ?? 0) > a.total) {
    partes.push(vista.htmlPasa('Es más de lo que debes', `Para terminarla faltan ${_plata(a.total)}. Te sobran ${_plata(a.monto - a.total)}.`, boton({ texto: `Pagar solo ${_plata(a.total)}`, accion: 'deuda-atajo', datos: { valor: a.total }, principal: false })));
  } else if (cuenta && (Number(cuenta.saldo) || 0) < a.monto) {
    partes.push(vista.htmlPasa(_oculto() ? `En ${cuenta.nombre} no alcanza` : `En ${cuenta.nombre} tienes ${f(cuenta.saldo ?? 0)}. No alcanza.`, 'Elige otra cuenta o cambia el valor.'));
  } else if (a.monto > 0) {
    const capital = a.monto - (cargo?.monto ?? 0);
    const interes = interesDelPago(c, S.gastos ?? [], capital, hoy());
    const baja = loQueBaja({ monto: a.monto, interes, cargo });
    const saldo = Math.max(0, Number(c.saldoTotal) - baja);
    const va = comoVa(c, { gastos: S.gastos ?? [], hoyISO: hoy(), faltaEsteMes: Boolean(a.cuota) });
    const menos = a.cuota && capital < a.cuota ? 0 : mesesMenos({ ...va, cuota: va.cuota }, baja);
    const fondo = cuenta ? fondoDelPago(a.monto) : null;
    partes.push(vista.htmlLineas('', [
      { icono: 'deudas', html: `<b>${saldo > 0 ? `Quedas debiendo ${_plata(saldo)}.` : 'Con esto terminas de pagar.'}</b>` },
      interes > 0 && saldo > 0 ? { icono: 'percent', html: `${_plata(interes)} son el interés del mes.` } : null,
      a.cuota && capital < a.cuota && saldo > 0 ? { icono: 'info', html: `Todavía faltan ${_plata(a.cuota - capital)} ${a.tarjeta ? 'del mínimo' : 'de la cuota'}.` } : null,
      menos > 0 && saldo > 0 ? { icono: 'agenda', html: `Terminas ${meses(menos)} antes.` } : null,
      cuenta && !_oculto() ? { icono: 'cuentas', html: `${_seguro(cuenta.nombre)} queda en ${f(cuenta.saldo - a.monto)}.` } : null,
      fondo ? { icono: 'ahorro', html: htmlEnLineas([`Usa ${_plata(fondo.usa)} de tu fondo`, `Quedaría en ${_plata(fondo.queda)}`]) } : null,
      a.tarjeta ? { icono: 'info', html: 'No suma otra vez en tus gastos.' } : null,
    ].filter(Boolean)));
  }
  _el('deuda-resultado').innerHTML = partes.join('');
  _el('deuda-guardar-pago').classList.toggle('deu-quieto', Boolean(_loQueImpide(a)));
  for (const b of _el('deuda-hoja-cuerpo').querySelectorAll('[data-action="deuda-atajo"][aria-pressed]')) b.setAttribute('aria-pressed', String(Number(b.dataset.valor) === a.monto));
}

const _seguro = (t) => { const x = document.createElement('i'); x.textContent = t; return x.innerHTML; };

function _guardarAbono() {
  const impide = _loQueImpide(_abono);
  if (impide) {
    announce(impide, 'assertive');
    (_abono.cuentaId === '' && _abono.monto > 0 ? _el('deuda-hoja-cuerpo').querySelector('[data-action="deuda-con"]') : _el('deuda-monto')).focus();
    return;
  }
  const { id, monto, cuentaId } = _abono;
  const pago = { id, monto, cuentaId, cargo: _cargoDelAbono(_abono) };
  if (_abono.cuentas.length) _guardarPago(pago);
  else _pedirLugar(pago, () => _abrirAbono(id, monto));
}

// ── LO QUE COBRARON DE MÁS ───────────────────────────────────────

function _abrirCargo(gastoId) {
  const g = S.gastos.find(x => x.id === gastoId);
  if (!g) return;
  _cargo = { gastoId, tipo: 'mora', monto: Number(g.monto) };
  _mostrar('¿Te cobraron más?', vista.htmlCobraronMas(_cargo));
  _el('deuda-cargo').focus({ preventScroll: true });
}

function _guardarCargo() {
  const campo = _el('deuda-cargo');
  const monto = desdeMiles(campo.value);
  if (!(monto > 0)) { campo.focus(); announce('Escribe cuánto más te cobraron.', 'assertive'); return; }
  const r = anotarCargo(_cargo.gastoId, { tipo: _cargo.tipo, monto });
  _cargo.gastoId = r.gastoId;
  if (!r.ok) { _el('deuda-cargo-total').textContent = `En esa cuenta faltan ${_plata(r.falta)}.`; campo.focus(); return; }
  _cerrar();
  renderAll();
  mostrarToast({ titulo: 'Quedó anotado', detalle: _oculto() ? 'Lo de más no baja la deuda.' : [`Pagaste ${f(_cargo.monto + monto)} en total`, `${f(monto)} no bajan la deuda`], accion: _deshacer(r.deshacer) });
}

// ── EL DETALLE ───────────────────────────────────────────────────

/** La deuda con todo lo que su detalle necesita. */
function _datos(c) {
  const falta = Number(c.saldoTotal) > 0 ? cuotaPendiente(c) : null;
  const va = comoVa(c, { gastos: S.gastos ?? [], hoyISO: hoy(), faltaEsteMes: Boolean(falta) });
  const pagos = pagosDeLaDeuda(c.id);
  return {
    ...va, c, falta, pagos, tarjeta: esTarjeta(c), terminada: !(va.saldo > 0), tasaMes: tasaDelMes(va.tasaEA),
    proxima: va.cuota ? proximaFecha(c, Boolean(falta), hoy()) : '',
    pagadoEsteMes: !falta && va.cuota > 0 && pagos[0]?.fecha.slice(0, 7) === hoy().slice(0, 7),
  };
}

/** ¿Cobra más que el máximo legal de hoy? Sin el dato oficial, no se dice nada (ADR 225). */
const _pasaElMaximo = (c, tasaEA) => {
  const tope = usuraHoy();
  return Boolean(tope) && tasaEA > tope.valor && c.interesRevisado !== c.tasa;
};

function _porDentroDeLaTarjeta(d, c) {
  // Lo de este mes ya se pagó: el próximo pago trae otro mes de interés.
  const interes = d.falta || !d.proxima ? interesDelPago(c, S.gastos ?? [], Number.MAX_SAFE_INTEGER, hoy()) : d.interes;
  const trae = comprasACuotas(c, S.gastos ?? [], hoy()).map(x => ({
    nombre: x.nombre, monto: x.valorCuota, detalle: `${x.vas > 0 ? `Cuota ${x.vas} de ${x.cuotas}` : `${x.cuotas} cuotas, desde ${mesDe(`${x.empieza}-01`)}`}. ${x.falta > x.valorCuota ? `Después faltan ${_plata(x.falta - x.valorCuota)}` : 'Es la última'}`,
  }));
  return vista.htmlTarjetaPorDentro({
    d, cupo: Number(c.cupoTotal) || 0, mes: mesDe(d.falta?.fecha ?? (d.proxima || hoy())), minimo: d.falta?.monto ?? Math.min(d.cuota, d.saldo), total: d.saldo + interes, interes, trae,
  }, { ..._con(), basico: nivelActual() === 'principiante' });
}

/** Abre el detalle de una deuda. @returns {boolean} false si ya no está. */
export function abrirDeuda(id) {
  const c = deudaPorId(id);
  if (!c) return false;
  _id = id;
  const d = _datos(c);
  const con = _con();
  const basico = con.nivel === 'principiante';
  const partes = [vista.htmlPapelDeuda(d, con)];
  if (!d.terminada) {
    if (d.noBaja) partes.push(vista.htmlNoBaja(d, cuotaQueLaBaja(d), con));
    if (_pasaElMaximo(c, d.tasaEA)) partes.push(vista.htmlPasaElMaximo());
    if (d.tarjeta) partes.push(_porDentroDeLaTarjeta(d, c));
    else partes.push(vista.htmlComoVas(d, con), d.noBaja ? '' : vista.htmlADondeVa(d, { ...con, explica: con.nivel !== 'avanzado' }));
  }
  if (!basico || d.terminada) partes.push(vista.htmlPagos(d.pagos, con));
  _mostrar(d.tarjeta ? 'Tu tarjeta' : 'Tu deuda', { cuerpo: partes.join(''), pie: vista.htmlPieDeuda({ ...d, puedePasar: !d.tarjeta && !d.terminada }) });
  return true;
}

function _noLaPague() {
  const [pago] = pagosDeLaDeuda(_id);
  const c = deudaPorId(_id);
  if (!pago) return;
  const cuenta = (S.cuentas ?? []).find(x => x.id === pago.cuentaId);
  deshacerPagoDeuda(pago.id);
  decirQueCambio('');
  _cerrar();
  renderAll();
  mostrarToast({ titulo: `Falta pagar la cuota ${deQuien(c, _vivas())}`, detalle: cuenta && !_oculto() ? `${cuenta.nombre} vuelve a ${f((S.cuentas ?? []).find(x => x.id === cuenta.id).saldo)}.` : 'Volvió a lo que toca este mes.' });
}

// ── LAS HOJAS CHICAS ─────────────────────────────────────────────

const _tasaEscrita = () => Number(String(_el('deuda-interes').value).replace(',', '.').replace(/[^\d.]/g, ''));
const _pct = decimal => String(Math.round(decimal * 10_000) / 100).replace('.', ',');

const HOJAS = {
  cuota: c => vista.htmlUnValor({ titulo: '¿Cuánto pagas cada mes?', id: 'deuda-cuota', rotulo: 'La cuota', valor: c.cuotaMensual, pie: boton({ texto: 'Listo', accion: 'deuda-guardar-cuota' }) + boton({ texto: 'No tiene cuota', accion: 'deuda-sin-cuota', principal: false }) }),
  dia: c => vista.htmlDia(Number(c.cuotaMensual) > 0 ? Number(c.diaPago) : 0),
  interes: (c) => {
    _unidad = c.tasa > 0 ? (c.tasaUnidad === 'mensual' ? 'mensual' : 'EA') : 'mensual';
    return vista.htmlInteres({ valor: c.tasa > 0 ? _pct(c.tasa) : '', unidad: _unidad });
  },
  corregir: c => vista.htmlCorregir({ saldo: c.saldoTotal, nombre: c.descripcion ?? '', persona: c.tipo === 'deuda-personal' }),
  extra: () => vista.htmlUnValor({ titulo: '¿Cuánto más cada mes?', id: 'deuda-extra', rotulo: 'Además de tus cuotas', valor: '', pie: boton({ texto: 'Listo', accion: 'deuda-guardar-extra' }) }),
};

function _cerrarHoja() {
  if (_mini()) cerrarMiniHoja(_mini());
}

function _abrirHoja(nombre, origen) {
  const c = deudaPorId(_id);
  if (!c && nombre !== 'extra') return;
  _cerrarHoja();
  _el('deuda-mini').innerHTML = htmlMiniHoja({ id: 'deuda-hoja-chica', ...HOJAS[nombre](c) });
  _mini().dataset.hoja = nombre;
  abrirMiniHoja(_mini(), { origen, alCerrar: () => { _el('deuda-mini').replaceChildren(); } });
  if (nombre === 'interes') _decirInteres();
  if (nombre === 'dia') _mini().querySelector('[aria-pressed="true"]')?.focus({ preventScroll: true });
}

/** Cierra la hoja chica, vuelve a pintar el detalle y deja el foco donde estaba. */
function _cambiar(cambios) {
  const hoja = _mini()?.dataset.hoja;
  cambiarDeuda(_id, cambios);
  decirQueCambio('');
  _cerrarHoja();
  renderAll();
  abrirDeuda(_id);
  _el('deuda-hoja-cuerpo').querySelector(`[data-hoja="${hoja}"]`)?.focus({ preventScroll: true });
  announce('Listo, quedó corregido.');
}

/** Lo que significa el interés que se escribe, en pesos. */
function _decirInteres() {
  const n = _tasaEscrita() / 100;
  const donde = _el('deuda-interes-dice');
  if (!(n > 0)) { donde.innerHTML = ''; return; }
  const ea = _unidad === 'mensual' ? Math.pow(1 + n, 12) - 1 : n;
  const tope = usuraHoy();
  donde.innerHTML = `<p class="fijo-resumen">Por cada $100.000 que debes, te cobran cerca de ${f(Math.round(tasaDelMes(ea) * 1000) * 100)} al mes.</p>${tope && ea > tope.valor ? vista.htmlPasa('Parece más alto que el máximo legal', vista.TEXTO_DEL_MAXIMO) : ''}`;
}

function _guardarInteres() {
  const n = _tasaEscrita();
  const techo = _unidad === 'mensual' ? 100 : 1000;
  if (!(n > 0) || n > techo) { _el('deuda-interes').focus(); announce(n > techo ? 'Ese interés es demasiado alto. Revísalo.' : 'Escribe el interés.', 'assertive'); return; }
  _cambiar({ tasa: Math.round(n * 1e6) / 1e8, tasaUnidad: _unidad });
}

function _valorDe(id, falta) {
  const campo = _el(id);
  const valor = desdeMiles(campo.value);
  if (valor > 0) return valor;
  campo.focus();
  announce(falta, 'assertive');
  return 0;
}

function _guardarCuota() {
  const cuota = _valorDe('deuda-cuota', 'Escribe la cuota.');
  if (cuota) _cambiar({ cuotaMensual: cuota, cuotasRestantes: null, ...(deudaPorId(_id).diaPago ? {} : { diaPago: Number(hoy().slice(8)) }) });
}

function _elegirDia(dia) {
  const c = deudaPorId(_id);
  // Sin cuota no hay nada que venza: un día sin cuota pide primero cuánto se paga.
  if (!dia) { _cambiar({ cuotaMensual: 0, cuotasRestantes: null }); return; }
  _cambiar({ diaPago: dia, frecuencia: 'Mensual', ...(esTarjeta(c) ? {} : { fechaInicio: null }) });
  if (!(Number(c.cuotaMensual) > 0)) _abrirHoja('cuota', _el('deuda-hoja-cuerpo').querySelector('[data-hoja="cuota"]'));
}

function _guardarCorregido() {
  const saldo = _valorDe('deuda-corregir-saldo', 'Escribe cuánto debes.');
  if (!saldo) return;
  const nombre = _el('deuda-corregir-nombre').value.trim();
  if (!nombre) { _el('deuda-corregir-nombre').focus(); announce('Escribe un nombre.', 'assertive'); return; }
  const c = deudaPorId(_id);
  _cambiar({ descripcion: nombre, ...(saldo === Number(c.saldoTotal) ? {} : { saldoTotal: saldo, cuotasRestantes: null }) });
}

// ── QUÉ PAGAR PRIMERO ────────────────────────────────────────────

/** @returns {boolean} false si no hay dos deudas que ordenar. */
function _abrirPlan() {
  const m = deudasDeHoy();
  if (!m.plan) return false;
  const orden = m.orden.map(d => ({ ...d, tasaMes: tasaDelMes(d.tasaEA) }));
  const corto = htmlPlanCorto(m);
  _mostrar(corto ? 'Tu plan' : 'Qué pagar primero', { ...vista.htmlPlan({ ...m, orden }, { ..._con(), avanzado: nivelActual() === 'avanzado' }, corto), tino: 'piensa' });
  return true;
}

/** Vuelve a pintar el plan abierto sin moverlo, con el foco en lo que se tocó. */
function _repintarPlan(selector) {
  const interior = _overlay().querySelector('.ini-hoja__interior');
  const donde = interior.scrollTop;
  _abrirPlan();
  interior.scrollTop = donde;
  _el('deuda-hoja-cuerpo').querySelector(selector)?.focus({ preventScroll: true });
}

/** ¿Se tocó dentro del plan abierto? En Principiante las formas de pagar viven ahí. */
const _enElPlan = el => Boolean(el?.closest('#modal-deuda'));

function _elegirExtra(extra) {
  elegirPlan({ extra });
  _cerrarHoja();
  renderAll();
  _repintarPlan('[data-action="deuda-extra"][aria-pressed="true"], [data-hoja="extra"]');
}

function _elegirForma(el) {
  const { forma } = el.dataset;
  const enElPlan = _enElPlan(el);
  _conElOrden('forma', '', () => elegirPlan({ forma }));
  if (enElPlan) { _repintarPlan(`[data-action="deuda-forma"][data-forma="${forma}"]`); return; }
  document.querySelector(`#sec-compromisos [data-action="deuda-forma"][data-forma="${forma}"]`)?.focus({ preventScroll: true });
}

// ── DÓNDE VA, BORRAR Y EL FINAL ──────────────────────────────────

function _otraParte() {
  const c = deudaPorId(_id);
  _mostrar('¿En qué parte va?', vista.htmlOtraParte({ saldo: Number(c.saldoTotal), cuota: Number(c.cuotaMensual) || 0, persona: c.tipo === 'deuda-personal' }, _con()));
}

function _yaEsta(titulo, detalle, volver) {
  _cerrar();
  mostrarToast({ titulo, detalle, accion: _deshacer(volver) });
}

function _aFijos() {
  const nombre = enFrase(deudaPorId(_id), _vivas());
  const volver = _conElOrden('quita', _id, () => pasarDeudaAFijos(_id));
  _yaEsta(`Pasaste ${nombre} a Fijos`, 'Ahora solo ves la cuota. Tus cuentas no cambian.', volver);
}

function _aMeDeben() {
  const c = deudaPorId(_id);
  const nombre = deQuien(c, _vivas());
  const saldo = Number(c.saldoTotal);
  const volver = _conElOrden('quita', _id, () => pasarDeudaAMeDeben(_id));
  _yaEsta(`Pasaste lo ${nombre} a Me deben`, `Sale de Deudas. Ahora cuenta como dinero que te deben${_oculto() ? '' : `: ${f(saldo)}`}. Tus cuentas no cambian.`, volver);
}

/** Desde el detalle de un pago fijo: una compra a cuotas que falta por terminar es una deuda. */
export function pasarADeudas(id) {
  const nombre = conArticulo(nombreDelFijo(S.compromisos.find(c => c.id === id)));
  const volver = _conElOrden('nueva', id, () => pasarFijoADeudas(id));
  mostrarToast({ titulo: `Pasaste ${nombre} a Deudas`, detalle: [...(_oculto() ? [] : [`Debes ${f(deudaPorId(id).saldoTotal)}`]), 'Tus cuentas no cambian'], accion: _deshacer(volver) });
}

function _borrar() {
  const c = deudaPorId(_id);
  const nombre = deQuien(c, _vivas());
  const pagos = pagosDeLaDeuda(_id).length > 0;
  const entro = c.cuentaOrigenId ? 'El dinero que había entrado con ella sale de su cuenta.' : '';
  const volver = _conElOrden('quita', _id, () => borrarDeuda(_id));
  _yaEsta(`Borraste la deuda ${nombre}`, entro || (pagos ? 'Lo que ya pagaste sigue en Movimientos.' : 'Ya no se suma en lo que debes.'), volver);
}

/** Terminó una deuda: se celebra y se dice qué queda libre. */
function _celebrar(c, { frase, a, mensual, m, cuentas, deshacer }) {
  const quedan = deudasDeHoy();
  const pagos = pagosDeLaDeuda(c.id);
  const tarjeta = esTarjeta(c);
  const pagado = pagos.reduce((s, g) => s + Number(g.monto), 0);
  const sigue = quedan.orden[0];
  const libera = !tarjeta && mensual > 0 ? mensual : 0;
  let antes = 0;
  if (libera && quedan.plan?.con.completo) {
    const con = deudasDeHoy({ extra: libera + quedan.extra });
    antes = con.plan.con.completo ? quedan.plan.con.meses - con.plan.con.meses : 0;
  }
  _abono = { libera, sigueA: sigue ? aQuien(sigue.c, _vivas()) : '', deshacer };
  _mostrar(tarjeta ? 'Tarjeta en ceros' : 'Terminaste', { tino: 'avion', ...vista.htmlTermino({
    titulo: tarjeta ? 'Tu tarjeta quedó en ceros' : `Ya no le debes nada ${a}`,
    detalle: tarjeta ? 'Ya pagaste todas tus compras.' : pagos.length > 1 ? `Hiciste ${pagos.length} pagos: ${_plata(pagado)}.` : `Le pagaste ${_plata(pagado)}.`,
    pagos: tarjeta ? 0 : pagos.length, libera,
    sigue: libera && sigue ? { a: _abono.sigueA, antes } : null,
    quedan: quedan.deudas.length ? `Te ${quedan.deudas.length === 1 ? 'queda 1 deuda' : `quedan ${quedan.deudas.length} deudas`}: debes ${_plata(quedan.debes)}.` : m.deudas.length ? 'Ya no debes nada.' : '',
    cuentas,
  }, _con()) });
  announce(`Terminaste la deuda con ${frase}.`);
}

function _pasarLaCuota() {
  const { libera, sigueA } = _abono;
  const volver = elegirPlan({ extra: libera });
  _cerrar();
  renderAll();
  mostrarToast({ titulo: `Cada mes, ${_plata(libera)} más ${sigueA}`, detalle: ['Tu plan ya lo tiene en cuenta', 'Tu dinero no se movió'], accion: _deshacer(volver) });
}

// ── CONECTAR ─────────────────────────────────────────────────────

/** Qué formulario abre "¿A quién le debes?": lo que no es un banco pregunta el nombre de una vez. */
const _QUIEN = {
  persona: ['comp-nueva-deuda-con-datos', { tipo: 'deuda-personal' }], banco: ['comp-nueva-deuda-con-datos', { tipo: 'deuda-entidad' }],
  cooperativa: ['comp-nueva-deuda-con-datos', { tipo: 'deuda-entidad', entidad: 'otra' }],
  almacen: ['comp-nueva-deuda-con-datos', { tipo: 'deuda-entidad', entidad: 'otra', categoria: 'Compra a cuotas' }],
  tienda: ['comp-nueva-deuda-con-datos', { tipo: 'deuda-personal', nombre: 'La tienda' }],
};

/** Se llama una vez desde bootstrap.js, después de los pagos fijos. */
export function initReciboDeuda() {
  if (!_overlay()) return;
  const deDeuda = (nombre, fn) => {
    const deSiempre = accionRegistrada(nombre);
    // Desde Mis cuentas, la tarjeta abre su ficha: el cupo y los avances viven ahí.
    const ficha = el => nombre === 'compromiso-detalle' && el.closest('#sec-tesoreria');
    // Lo leído de una factura o dicho en Registrar trae fecha y nota: va a la hoja que las guarda.
    const conMas = el => nombre === 'abrir-abono' && Boolean(el.dataset.fecha || el.dataset.nota || el.dataset.adjuntoId);
    return (el, e) => (_enTelefono() && deudaPorId(el?.dataset?.id) && !ficha(el) && !conMas(el) ? fn(el) : deSiempre?.(el, e));
  };
  const ficha = accionRegistrada('compromiso-detalle');
  const verPlan = accionRegistrada('compromisos-ver-plan');
  const acciones = {
    'compromiso-detalle': deDeuda('compromiso-detalle', el => abrirDeuda(el.dataset.id)),
    'inicio-pagar-uno': deDeuda('inicio-pagar-uno', el => _pagarCuota(el.dataset.id)),
    'abrir-abono': deDeuda('abrir-abono', el => _abrirAbono(el.dataset.id, desdeMiles(el.dataset.monto ?? '') || cuotaPendiente(deudaPorId(el.dataset.id))?.monto)),
    'compromisos-ver-plan': (el, e) => { if (!_enTelefono() || !_abrirPlan()) verPlan?.(el, e); },
    'deuda-ver': el => abrirDeuda(el.dataset.id),
    'deuda-pagar': el => _pagarCuota(el.dataset.id || _id),
    'deuda-abonar': el => _abrirAbono(el.dataset.id || _id, Number(el.dataset.monto) || 0),
    'deuda-atajo': (el) => { _abono.monto = Number(el.dataset.valor); _el('deuda-monto').value = conPuntos(_abono.monto); _decirResultado(); },
    'deuda-con': (el) => {
      _abono.cuentaId = el.dataset.valor || null;
      for (const b of _el('deuda-hoja-cuerpo').querySelectorAll('[data-action="deuda-con"]')) b.setAttribute('aria-pressed', String(b === el));
      _decirResultado();
    },
    'deuda-demas': (el) => { _abono.demas = el.dataset.valor; _decirResultado(); _el('deuda-resultado').querySelector(`[data-valor="${el.dataset.valor}"]`)?.focus({ preventScroll: true }); },
    'deuda-guardar-pago': _guardarAbono,
    'deuda-tipo-cargo': (el) => { _cargo.tipo = el.dataset.valor; for (const b of el.parentElement.children) b.setAttribute('aria-pressed', String(b === el)); },
    'deuda-guardar-cargo': _guardarCargo,
    'deuda-no-pague': _noLaPague,
    'deuda-hoja': el => _abrirHoja(el.dataset.hoja, el),
    // Desde Inicio: la deuda se abre con la hoja del dato que le falta.
    'deuda-dato': (el) => { const { id, hoja } = el.dataset; if (abrirDeuda(id)) _abrirHoja(hoja, _el('deuda-hoja-cuerpo').querySelector(`[data-hoja="${hoja}"]`)); },
    'deuda-unidad': (el) => { _unidad = el.dataset.valor; for (const b of el.parentElement.children) b.setAttribute('aria-pressed', String(b === el)); _decirInteres(); },
    'deuda-guardar-interes': _guardarInteres,
    'deuda-sin-interes': () => _cambiar({ tasa: 0 }),
    'deuda-no-se': () => (deudaPorId(_id).tipo === 'deuda-entidad' ? _cambiar({ tasa: null }) : _cerrarHoja()),
    'deuda-revise': () => { cambiarDeuda(_id, { interesRevisado: deudaPorId(_id).tasa }); abrirDeuda(_id); announce('Listo. No te lo volvemos a decir con este interés.'); },
    'deuda-guardar-cuota': _guardarCuota,
    'deuda-sin-cuota': () => _cambiar({ cuotaMensual: 0, cuotasRestantes: null }),
    'deuda-dia': el => _elegirDia(Number(el.dataset.valor)),
    'deuda-guardar': _guardarCorregido,
    'deuda-datos': (el, e) => { Object.assign(el.dataset, { id: _id }); _cerrar(); ficha?.(el, e); },
    'deuda-plan': _abrirPlan,
    'deuda-extra': el => _elegirExtra(Number(el.dataset.valor)),
    'deuda-guardar-extra': () => { const n = _valorDe('deuda-extra', 'Escribe cuánto más.'); if (n) _elegirExtra(n); },
    'deuda-forma': _elegirForma,
    'deuda-otra-forma': () => { alternarOtraForma(); _repintarPlan('[data-action="deuda-otra-forma"]'); },
    'deuda-otra-parte': _otraParte,
    'deuda-dejar': () => abrirDeuda(_id),
    'deuda-a-fijos': () => { const c = deudaPorId(_id); _mostrar(`¿Pasar ${enFrase(c, _vivas())} a Fijos?`, vista.htmlSeguroAFijos({ saldo: Number(c.saldoTotal), cuota: Number(c.cuotaMensual) }, _con())); },
    'deuda-si-a-fijos': _aFijos,
    'deuda-a-deben': _aMeDeben,
    'deuda-borrar': _borrar,
    'deuda-pasar-cuota': _pasarLaCuota,
    'deuda-deshacer-final': () => { _abono.deshacer(); decirQueCambio(''); _cerrar(); renderAll(); announce('Listo. El pago se deshizo.'); },
    'deuda-al-fondo': () => { _cerrar(); location.hash = '#fondo'; },
    'deuda-agregar': (el) => { const [accion, datos] = _QUIEN[el.dataset.quien] ?? ['comp-elegir-tipo-nuevo-mano']; _irA(accion, datos); },
  };
  for (const [nombre, fn] of Object.entries(acciones)) registrarAccion(nombre, fn);
  _overlay().addEventListener('input', (e) => {
    if (e.target.id === 'deuda-monto') { _abono.monto = desdeMiles(e.target.value) || 0; _decirResultado(); }
    if (e.target.id === 'deuda-interes') _decirInteres();
    if (e.target.id === 'deuda-cargo') { const n = desdeMiles(e.target.value); _el('deuda-cargo-total').textContent = n > 0 && !_oculto() ? `En total pagaste ${f(_cargo.monto + n)}.` : ''; }
  });
  const alEntrar = { 'deuda-monto': _guardarAbono, 'deuda-cargo': _guardarCargo, 'deuda-interes': _guardarInteres, 'deuda-cuota': _guardarCuota, 'deuda-extra': () => acciones['deuda-guardar-extra'](), 'deuda-corregir-saldo': _guardarCorregido, 'deuda-corregir-nombre': _guardarCorregido };
  _overlay().addEventListener('keydown', (e) => {
    if (e.key !== 'Enter' || !alEntrar[e.target.id]) return;
    e.preventDefault();
    alEntrar[e.target.id]();
  });
}
