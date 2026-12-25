/**
 * pasar-a-fijos.js - cuando un gasto era un pago fijo, o al revés (ADR 279):
 * pasarlo desde su recibo o desde la tarjeta de lo que ya se repitió, y "Era
 * solo esta vez" en un fijo. El dinero no se mueve: solo cambia de lado.
 *
 * Las hojas son las del recibo (`recibo-gasto.js`), que pasa cómo mostrarlas.
 * Lo que se guarda: `compromisos/acciones-fijo.js`.
 */

import { S } from '../core/state.js';
import { save } from '../core/storage.js';
import { announce } from '../infra/a11y.js';
import { avisoDeSinTasa, pesosEstimados, valorDelDia } from '../infra/cobro-textos.js';
import { icon } from '../infra/icons.js';
import { marcaDePago } from '../infra/fila-pago.js';
import { desdeMiles, miles } from '../infra/miles.js';
import { textoEnMoneda } from '../infra/monedas.js';
import { montosOcultos } from '../infra/privacidad.js';
import { SALDO_MASCARA, renderAll } from '../infra/render.js';
import { claveDelGasto } from '../infra/suele-ser-fijo.js';
import { esc, f, hoy } from '../infra/utils.js';
import { crearFijo, elQueCubre, eraSoloEstaVez, fijoPorId, pasarFijoAGasto, pasarGastoAFijo } from '../dominio/compromisos/acciones-fijo.js';
import { conArticulo, cuandoSePaga, diaDelMes, diaSemana, fechaLarga, mayuscula, mesDe, nombreDelFijo } from '../dominio/compromisos/fijos-textos.js';
import { proximoDespuesDe } from '../dominio/compromisos/logic/fijos-mes.js';
import { entender } from '../dominio/documentos/entender.js';
import { pagoLeido } from '../dominio/documentos/pago-dicho.js';
import { gastosDelDia, nombreDelGasto } from '../dominio/gastos/dia.js';
import { repetidos, totalGastos } from '../dominio/gastos/logic.js';
import { fijosPagables } from './anotar-fijo.js';
import { categoriaDeSiempre, detalleDe } from './anotar-datos.js';
import { htmlFicha, htmlLineas } from './anotar-vista.js';
import { botonFijo, dibujoDelFijo, htmlCuando, htmlPapelFijo, htmlQueCambia } from './fijo-vista.js';
import { mostrarToast } from './toast.js';

const _el = id => document.getElementById(id);
const _plata = n => (montosOcultos('gast') || montosOcultos() ? SALDO_MASCARA : f(n));

/** Uno con la tarjeta va en su deuda y uno repartido entre cuentas son varios: esos no se pasan. */
export function sePuedePasar(g) {
  if (g.consumoTC || g.compromisoId || g.operacionId) return false;
  // De uno viejo quedarían vencidos los meses de en medio: ese se queda donde está.
  return g.fecha.startsWith(hoy().slice(0, 7)) || _vuelve({ frecuencia: 'Mensual', diaPago: Number(g.fecha.slice(8)) }, g.fecha) >= hoy();
}

const _comoQueda = p => ({ tipo: 'fijo', activo: true, frecuencia: p.frecuencia, diaPago: p.diaPago });
/** Cuándo vuelve a tocar, después de lo que se pagó el día `fecha`. */
const _vuelve = (p, fecha) => { const cubre = elQueCubre(fecha, p); return proximoDespuesDe({ ..._comoQueda(p), fechaInicio: cubre }, [], cubre, hoy()); };

/** En qué categoría de Fijos va y de qué empresa es, por su nombre. */
function _comoFijo(nombre, monto) {
  const [a] = entender({ texto: `${nombre} ${monto}`, tipo: 'fijos', firme: true, hoy: hoy(), cuentas: [] }).lista;
  return { categoria: a?.categoria ?? null, marca: a?.marca ?? null };
}

/** El fijo que ya existe y falta por pagar: el gasto es su pago, no uno nuevo. */
function _elQueYaTiene(nombre, monto) {
  const { fijoId } = pagoLeido({ nombre, monto, marca: null }, fijosPagables(hoy()).filter(x => x.pendiente), { porNombre: true });
  return fijoId ?? null;
}

/** Si el gasto fue en otra moneda, el fijo también lo es (ADR 280). */
const _enMoneda = g => (g?.moneda ? { moneda: g.moneda, montoOriginal: g.montoOriginal, cot: valorDelDia(g.moneda).cot } : null);

/** Lo que se está proponiendo. */
let _p = null;
let _cuando = {};
const _gasto = () => S.gastos.find(g => g.id === _p.gastoId);
const _alGuardar = p => ({ fijoId: p.fijoId, nombre: p.nombre, monto: p.monto, frecuencia: p.frecuencia, diaPago: p.diaPago, semana: p.semana, enMoneda: _enMoneda(_gasto()), ..._comoFijo(p.nombre, p.monto) });

/** Un pago que se descuenta de Día a día y queda pagado en Fijos. */
function _pasar(gastoId, datos) {
  const g = S.gastos.find(x => x.id === gastoId);
  const { id, deshacer } = pasarGastoAFijo(gastoId, datos);
  renderAll();
  const cuando = g.fecha.startsWith(hoy().slice(0, 7)) ? '' : `, y ${mesDe(g.fecha)} queda pagado`;
  const c = fijoPorId(id);
  _avisar(`${mayuscula(conArticulo(nombreDelFijo(c)))} pasó a Fijos`, [`${cuandoSePaga(c, proximoDespuesDe(c, S.gastos, '', hoy()))}${cuando}`, _comoSigue(g.cuentaId)], deshacer);
}

/** "Nequi sigue en $358.000": pasarlo no mueve dinero. */
function _comoSigue(cuentaId) {
  const cuenta = (S.cuentas ?? []).find(c => c.id === cuentaId);
  return cuenta && !montosOcultos() && !montosOcultos('gast') ? `${cuenta.nombre} sigue en ${f(cuenta.saldo)}` : 'Tu cuenta no cambia';
}

function _avisar(titulo, detalle, deshacer) {
  mostrarToast({ titulo, detalle, accion: { texto: 'Deshacer', alTocar: () => { deshacer(); renderAll(); } } });
}

// ── DESDE EL RECIBO ──────────────────────────────────────────────

function _html() {
  const g = _gasto();
  const ya = _p.fijoId ? fijoPorId(_p.fijoId) : null;
  const cuenta = (S.cuentas ?? []).find(c => c.id === g.cuentaId);
  const delMes = gastosDelDia({ anio: Number(g.fecha.slice(0, 4)), mes: Number(g.fecha.slice(5, 7)) - 1 });
  const esteMes = g.fecha.startsWith(hoy().slice(0, 7));
  const valor = _plata(_p.monto);
  const lineas = [];
  if (ya) lineas.push({ icono: 'info', html: `Ya tienes ${esc(conArticulo(nombreDelFijo(ya)))} en Fijos. Este gasto queda como su pago.` });
  const queda = `En Fijos queda pagado ${esteMes ? 'este mes' : `en ${mesDe(g.fecha)}`}`;
  const en = ya ? null : _enMoneda(g);
  if (en) lineas.push({ icono: 'saldo', html: `Son ${esc(textoEnMoneda(en.montoOriginal, en.moneda))} cada vez. ${en.cot ? `Hoy, cerca de <b>${esc(_plata(pesosEstimados(en)))}</b>.` : esc(avisoDeSinTasa(en.moneda))}` });
  if (!en && _p.monto !== g.monto) lineas.push({ icono: 'info', html: `${esteMes ? 'Este mes quedan' : `En ${mesDe(g.fecha)} quedan`} los <b>${esc(_plata(g.monto))}</b> que pagaste. El valor nuevo va desde ${mesDe(_proximo())}.` });
  return `
    <section class="ano-tarjeta dia-recibo" data-parte="fijos" aria-label="Así quedaría en Fijos">
      <div class="ano-tarjeta__cabeza"><span class="sello" aria-hidden="true">${dibujoDelFijo(ya ?? { descripcion: _p.nombre, ..._comoFijo(_p.nombre, _p.monto) }, { personalizadas: S.categoriasPersonalizadas })}</span><span>Así quedaría</span>${ya ? '' : '<button type="button" class="ano-tarjeta__cambiar" data-action="pasar-hoja" data-hoja="corregir" aria-haspopup="dialog" aria-label="Corregir el valor o el nombre">Corregir</button>'}</div>
      ${htmlPapelFijo({ nombre: ya ? nombreDelFijo(ya) : _p.nombre, marca: marcaDePago(ya, _p.nombre), fecha: esteMes ? mayuscula(`${diaSemana(g.fecha)} ${diaDelMes(g.fecha)}`) : fechaLarga(g.fecha, hoy()), estado: 'Pagado', valor })}
      ${ya ? '' : `<div class="ano-fichas">${htmlFicha('cuando', `${icon('agenda')}<span>${esc(cuandoSePaga(_comoQueda(_p), _proximo()))}</span>`, { accion: 'pasar-hoja' })}</div>`}
    </section>
    ${htmlQueCambia([['Día a día baja a', _plata(totalGastos(delMes) - g.monto)], [queda], cuenta && !montosOcultos() ? [`${cuenta.nombre} sigue en`, _plata(cuenta.saldo)] : ['Tu cuenta no cambia']])}
    ${htmlLineas('', lineas)}
    ${botonFijo({ texto: 'Pasarlo', accion: 'pasar-guardar', icono: 'boton-listo' })}`;
}

const _proximo = () => _vuelve(_p, _gasto().fecha);

/** Lo que Finko propone: cada mes, el día en que se pagó. */
function _proponer(gastoId) {
  const g = S.gastos.find(x => x.id === gastoId);
  const nombre = nombreDelGasto(g);
  _p = { gastoId, nombre, monto: g.monto, frecuencia: 'Mensual', diaPago: Number(g.fecha.slice(8)), semana: new Date(`${g.fecha}T12:00:00`).getDay(), fijoId: _elQueYaTiene(nombre, g.monto) };
}

const _HOJAS = {
  cuando: () => {
    _cuando = { frecuencia: _p.frecuencia, dia: _p.diaPago, mes: _gasto().fecha.slice(0, 7), semana: _p.semana };
    return { titulo: '¿Cuándo se paga?', cuerpo: _htmlCuando(), pie: botonFijo({ texto: 'Listo', accion: 'pasar-cuando-listo', icono: 'boton-listo' }) };
  },
  corregir: () => ({
    titulo: 'Corregir',
    cuerpo: `
      ${_enMoneda(_gasto()) ? '' : `<div class="dia-dato"><label for="pasar-monto">Cuánto es</label><span class="dia-dato__valor"><span aria-hidden="true">$</span><input type="text" id="pasar-monto" inputmode="numeric" autocomplete="off" data-miles value="${esc(miles(_p.monto))}"></span></div>`}
      <div class="dia-dato"><label for="pasar-nombre">Cómo se llama</label><input type="text" id="pasar-nombre" maxlength="60" autocomplete="off" value="${esc(_p.nombre)}"></div>`,
    pie: botonFijo({ texto: 'Listo', accion: 'pasar-corregido', icono: 'boton-listo' }),
  }),
};
const _deLaHoja = () => ({ frecuencia: _cuando.frecuencia, diaPago: _cuando.dia, semana: _cuando.semana });
const _htmlCuando = () => htmlCuando(_cuando, { hoyISO: hoy(), pagado: `Este ya está pagado. Vuelve el ${fechaLarga(_vuelve(_deLaHoja(), _gasto().fecha), hoy())}.`, accion: 'pasar-cuando' });

/**
 * @param {{ mostrar: (titulo: string, cuerpo: string) => void, hoja: (contenido: object, nombre: string, origen: HTMLElement) => void,
 *   mini: () => HTMLElement, cerrarHoja: () => void, cerrar: () => void, gastoId: () => string }} en Las hojas del recibo.
 */
export function accionesDePasar(en) {
  const pintar = (foco = '') => {
    en.cerrarHoja();
    en.mostrar('Pasar a Fijos', _html());
    if (foco) _el('dia-hoja-cuerpo').querySelector(`[data-hoja="${foco}"]`)?.focus({ preventScroll: true });
  };
  return {
    'pasar-a-fijos': () => { _proponer(en.gastoId()); pintar(); },
    'pasar-hoja': el => en.hoja(_HOJAS[el.dataset.hoja](), el.dataset.hoja, el),
    'pasar-cuando': (el) => {
      const { campo, valor } = el.dataset;
      _cuando[campo] = campo === 'frecuencia' ? valor : Number(valor);
      en.mini().querySelector('.mini-hoja__cuerpo').innerHTML = _htmlCuando();
      en.mini().querySelector(`[data-campo="${campo}"][data-valor="${valor}"]`)?.focus({ preventScroll: true });
    },
    'pasar-cuando-listo': () => { Object.assign(_p, _deLaHoja()); pintar('cuando'); },
    'pasar-corregido': () => {
      const [monto, nombre] = [_el('pasar-monto') ? desdeMiles(_el('pasar-monto').value) : _p.monto, _el('pasar-nombre').value.trim()];
      if (!(monto > 0)) { _el('pasar-monto').focus(); announce('Escribe un valor.', 'assertive'); return; }
      if (!nombre) { _el('pasar-nombre').focus(); announce('Escribe un nombre.', 'assertive'); return; }
      Object.assign(_p, { monto, nombre });
      pintar('corregir');
    },
    'pasar-guardar': () => { en.cerrar(); _pasar(_p.gastoId, _alGuardar(_p)); },
    'repetido-pasar': el => _pasarElRepetido(el.dataset.clave),
    'repetido-no': el => _noEsFijo(el.dataset.clave),
  };
}

// ── LO QUE YA SE REPITIÓ ─────────────────────────────────────────

const _repetido = clave => repetidos(S, hoy()).find(r => r.clave === clave);

/** Queda respondido: ni la tarjeta ni la explicación vuelven. @returns {() => void} Cómo volver atrás. */
function _responder(clave) {
  const { recurrentesDescartados = [], noSonFijos = [], fijoExplicado = false } = S.config;
  S.config.recurrentesDescartados = [...recurrentesDescartados, clave];
  S.config.fijoExplicado = true;
  save();
  return () => { Object.assign(S.config, { recurrentesDescartados, noSonFijos, fijoExplicado }); save(); };
}

function _pasarElRepetido(clave) {
  const r = _repetido(clave);
  if (!r) return;
  const datos = { nombre: r.nombre, monto: r.monto, frecuencia: r.frecuencia, diaPago: r.diaPago, enMoneda: _enMoneda(S.gastos.find(g => g.id === r.ultimoId)), ..._comoFijo(r.nombre, r.monto) };
  if (r.ultimaFecha.startsWith(hoy().slice(0, 7))) { _pasar(r.ultimoId, datos); return; }
  // El de este mes todavía no se ha pagado: los de antes se quedan en su mes.
  const { id, deshacer } = crearFijo({ ...datos, cuentaId: S.gastos.find(g => g.id === r.ultimoId)?.cuentaId ?? null });
  renderAll();
  const vuelve = proximoDespuesDe(fijoPorId(id), S.gastos, '', hoy());
  _avisar(`${mayuscula(conArticulo(nombreDelFijo(fijoPorId(id))))} pasó a Fijos`, [vuelve ? `Toca el ${fechaLarga(vuelve, hoy())}` : '', 'Lo que ya pagaste no cambia'], deshacer);
}

function _noEsFijo(clave) {
  const r = _repetido(clave);
  if (!r) return;
  const deshacer = _responder(clave);
  noPreguntarMas(r.nombre);
  renderAll();
  _avisar('Listo, sigue en Día a día', `No volvemos a preguntar por ${conArticulo(r.nombre)}.`, deshacer);
}

/** ¿Ya respondió que ese gasto no lo paga cada mes? Vale para la caja y para la mano. */
export const yaDijoQueNo = nombre => (S.config.noSonFijos ?? []).includes(claveDelGasto(nombre));

/** La persona dijo que no lo paga cada mes. */
export function noPreguntarMas(nombre) {
  const clave = claveDelGasto(nombre);
  const lista = S.config.noSonFijos ?? [];
  if (clave && !lista.includes(clave)) S.config.noSonFijos = [...lista, clave];
  S.config.fijoExplicado = true;
  save();
}

// ── "ERA SOLO ESTA VEZ" ──────────────────────────────────────────

export { eraSoloEstaVez };

export function devolverADiaADia(id) {
  const nombre = nombreDelFijo(fijoPorId(id));
  const categoria = categoriaDeSiempre(S.gastos, nombre) ?? entender({ texto: `${nombre} 1000`, tipo: 'gasto', firme: true, hoy: hoy(), cuentas: [] }).lista[0]?.categoria ?? 'Otros';
  const deshacer = pasarFijoAGasto(id, { categoria, ...detalleDe(nombre, categoria) });
  renderAll();
  _avisar(`Pasaste ${conArticulo(nombre)} a Día a día`, ['Sale de Fijos', 'Tu cuenta no cambia'], deshacer);
}
