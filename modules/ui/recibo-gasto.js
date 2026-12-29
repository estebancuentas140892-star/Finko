/**
 * recibo-gasto.js - lo que se abre al tocar algo en Día a día del teléfono
 * (ADR 276): los gastos de una categoría, las otras categorías, el mes y el
 * recibo de un gasto, que se corrige dato por dato sin formulario.
 *
 * Todo va en una sola hoja (`#modal-dia`); lo que se corrige, en una hoja
 * chica encima, igual que en "¿Qué anotamos?". Aquí no se calcula nada del
 * dinero: `corregirGasto` y `borrarGasto` son de `gastos/index.js`.
 */

import { S } from '../core/state.js';
import { TARJETA_PREFIJO, iconoDeCategoriaGasto } from '../core/constants.js';
import { announce } from '../infra/a11y.js';
import { leerAdjunto } from '../infra/adjuntos.js';
import { NO_CAMBIA, cobroDelGasto, filasDelCobro, loQueCobroDeMas } from '../infra/cobro-textos.js';
import { logoEnElNombre, marcaPorNombre } from '../infra/fila-pago.js';
import { icon, iconoCategoria, sello } from '../infra/icons.js';
import { TINO_DE_CATEGORIA, htmlTinoSol } from '../infra/ilustraciones.js';
import { htmlMeses, htmlOpcionMes, mesBloque, primerMesFinko } from '../infra/mes-bloque.js';
import { desdeMiles, miles } from '../infra/miles.js';
import { nivelActual } from '../infra/nivel.js';
import { montosOcultos } from '../infra/privacidad.js';
import { renderAll } from '../infra/render.js';
import { esc, hoy } from '../infra/utils.js';
import { guardarConElGasto, tarjetasConCupo } from '../dominio/documentos/index.js';
import { gastosDelDia, htmlFilaGasto, nombreDelGasto, origenDelGasto, plata } from '../dominio/gastos/dia.js';
import { limiteDeLaCategoria, piezasDelMes } from '../dominio/gastos/dia-datos.js';
import { borrarGasto, corregirGasto } from '../dominio/gastos/index.js';
import { esDelDiaADia, totalGastos } from '../dominio/gastos/logic.js';
import { mesTopeGastos } from '../dominio/gastos/view.js';
import { accionRegistrada, dispatch, registrarAccion } from './actions.js';
import { activas, ayer, categoriasParaElegir, detalleDe } from './anotar-datos.js';
import * as vista from './anotar-vista.js';
import { htmlFotoDe } from './anotar-reparto.js';
import { abrirFactura } from './factura-sellada.js';
import { irAMesDelBloque } from './bloque-gastos.js';
import { htmlCalendario, montarCalendario } from './calendario-finko.js';
import { hojaCobro } from './en-moneda.js';
import { abrirMiniHoja, cerrarMiniHoja, htmlMiniHoja } from './mini-hoja.js';
import { abrirModal, cerrarModal } from './modales.js';
import { accionesDePasar, sePuedePasar } from './pasar-a-fijos.js';
import { ponerFoto } from './reparto.js';
import { mostrarToast } from './toast.js';

const _el = id => document.getElementById(id);
const _overlay = () => _el('modal-dia');
const _mini = () => _el('dia-mini').firstElementChild;
const _enTelefono = () => window.matchMedia?.('(max-width: 1023.98px)').matches === true;

/** Desde su sección, todos; desde Movimientos o el buscador, los del día a día. */
const _tieneFactura = ({ id, desde }) => desde !== 'movimientos' || (S.gastos ?? []).some(g => g.id === id && esDelDiaADia(g));

/** El gasto del recibo abierto. */
let _id = '';
/** La foto que se está viendo; se suelta al cerrar su hoja. */
let _foto = '';
const _gasto = () => (S.gastos ?? []).find(g => g.id === _id);

/** Pone una hoja y, si no estaba abierta, la abre. */
function _mostrar(titulo, cuerpo, tino = '') {
  _overlay().querySelector('.tino-asomado')?.remove();
  if (tino) _overlay().querySelector('.ini-hoja__interior').insertAdjacentHTML('beforebegin', htmlTinoSol(tino, { clase: 'tino-asomado' }));
  _el('dia-hoja-titulo').textContent = titulo;
  _el('dia-hoja-cuerpo').innerHTML = cuerpo;
  if (_overlay().hasAttribute('data-open')) _el('dia-hoja-titulo').focus({ preventScroll: true });
  else abrirModal(_overlay());
}

// ── UNA CATEGORÍA, LAS OTRAS Y EL MES ────────────────────────────

/** Su límite: la barra y cuánto queda. Si se pasó, la parte de más va en ámbar. */
function _elLimite(categoria) {
  const limite = limiteDeLaCategoria(categoria, { presupuestos: S.presupuestos, gastos: S.gastos ?? [], ...mesBloque() });
  if (!limite || montosOcultos('gast')) return '';
  const { gastado, limite: tope, queda } = limite;
  const barra = queda < 0
    ? `<i style="width:${((tope / gastado) * 100).toFixed(1)}%"></i><i class="dia-barra__mas"></i>`
    : `<i style="width:${((gastado / tope) * 100).toFixed(1)}%"></i>`;
  return `<span class="dia-barra${queda < 0 ? ' dia-barra--paso' : ''}" aria-hidden="true">${barra}</span>
      ${queda < 0 ? `<p class="dia-resumen__paso">${icon('alert')}<span>Te pasaste ${esc(plata(-queda))}</span></p>` : `<p>Te quedan ${esc(plata(queda))} de tu límite</p>`}`;
}

/** Una hoja con su total arriba y una lista en su tarjeta. */
const _htmlDesglose = (total, debajo, filas) => `
    <div class="dia-resumen"><p class="dia-resumen__total" style="--n:${plata(total).length}"><b>${esc(plata(total))}</b></p>${debajo}</div>
    <ul class="dia-tarjeta dia-lista alternan" role="list">${filas.join('')}</ul>`;

function _abrirCategoria(categoria) {
  const suyos = gastosDelDia().filter(g => (g.categoria ?? 'Otros') === categoria).sort((a, b) => b.fecha.localeCompare(a.fecha));
  _mostrar(categoria, _htmlDesglose(totalGastos(suyos), _elLimite(categoria), suyos.map(g => htmlFilaGasto(g, vista.diaCorto(g.fecha, hoy()), { enHoja: true }))), TINO_DE_CATEGORIA[categoria]);
}

function _abrirOtras() {
  const { otras = [], total = 0 } = piezasDelMes(gastosDelDia()).find(p => !p.categoria) ?? {};
  _mostrar(`Otras ${otras.length}`, _htmlDesglose(total, '', otras.map(o => `
      <li><button type="button" class="dia-gasto dia-otra" data-action="dia-categoria" data-categoria="${esc(o.categoria)}">
        <span class="dia-otra__icono" aria-hidden="true">${iconoCategoria(iconoDeCategoriaGasto(o.categoria, S.categoriasPersonalizadas ?? []))}</span>
        <span class="dia-gasto__textos"><b>${esc(o.categoria)}</b></span>
        <span class="dia-gasto__fin"><b class="dia-gasto__monto">${esc(plata(o.total))}</b>${icon('chevron-right')}</span>
      </button></li>`)));
}

function _elegirMes() {
  const visto = mesBloque();
  const { anio: desdeAnio, mes: desdeMes } = primerMesFinko();
  const filas = [];
  for (let { anio, mes } = mesTopeGastos(); anio * 12 + mes >= desdeAnio * 12 + desdeMes; [anio, mes] = mes ? [anio, mes - 1] : [anio - 1, 11]) {
    const total = totalGastos(gastosDelDia({ anio, mes }));
    filas.push(htmlOpcionMes({ accion: 'dia-ir-mes', anio, mes, dato: total > 0 ? esc(plata(total)) : 'Sin gastos', elegido: anio === visto.anio && mes === visto.mes }));
  }
  _mostrar('¿Qué mes quieres ver?', htmlMeses(filas));
}

// ── EL RECIBO ────────────────────────────────────────────────────

const _contexto = () => ({
  accion: 'recibo-hoja', hoyISO: hoy(), cuentas: activas(S.cuentas ?? []), tarjetas: tarjetasConCupo(), personalizadas: S.categoriasPersonalizadas ?? [],
});

function _htmlRecibo(g) {
  const d = _contexto();
  const a = { ...g, tipo: 'gasto', cuentaId: origenDelGasto(g), categoria: g.categoria ?? 'Otros' };
  const nivel = nivelActual();
  const basico = nivel === 'principiante';
  // Con los montos ocultos, tampoco se dice cuánto fue en la otra moneda.
  const enMoneda = Boolean(g.moneda) && !montosOcultos('gast');
  const factura = g.adjuntoId
    ? vista.htmlFicha('foto', `${icon('check')}<span>Con factura</span>`, { flecha: false, accion: d.accion })
    : basico ? '' : vista.htmlFicha('factura', `${icon('camara')}<span>Factura</span>`, { flecha: false, contorno: true, accion: d.accion });
  return `
    <section class="ano-tarjeta dia-recibo" data-parte="gast" aria-label="Gasto del día a día">
      <div class="ano-tarjeta__cabeza">${sello('gast')}<span>Gasto del día a día</span><button type="button" class="ano-tarjeta__cambiar" data-action="recibo-hoja" data-hoja="corregir" aria-haspopup="dialog" aria-label="Corregir el valor o el nombre">Corregir</button></div>
      <div class="ano-papel"><div class="ano-papel__hoja">
        <p class="ano-nombre"><span>${logoEnElNombre(marcaPorNombre(nombreDelGasto(g)))}${esc(nombreDelGasto(g))}</span></p>
        ${enMoneda && g.cobroEstimado ? '<p class="moneda-cerca">Cerca de</p>' : ''}
        <p class="ano-valor" data-cabe="tarjeta">${esc(plata(g.monto))}</p>
        ${enMoneda ? `<div class="moneda-filas">${filasDelCobro(g, nivel).map(([rotulo, valor]) => vista.filaPapel(esc(rotulo), valor)).join('')}</div>` : ''}
      </div></div>
      <div class="ano-fichas">${vista.htmlFichaDeLaCuenta(a, d)}${vista.htmlFichaDeLaFecha(a, d)}${vista.htmlFichaDeLaCategoria(a, d)}${factura}${enMoneda ? vista.htmlFichaDelCobro({ estimado: g.cobroEstimado }, d.accion) : ''}</div>
    </section>
    ${enMoneda ? `<p class="moneda-nota">${esc(`${loQueCobroDeMas(g, nivel)} ${NO_CAMBIA(g.moneda)}`.trim())}</p>` : ''}
    <div class="dia-recibo__pie">
      <div class="fijo-pie">
        ${sePuedePasar(g) ? `<button type="button" class="ini-hoja__enlace" data-action="pasar-a-fijos">${icon('recurring')}<span>Pasar a Fijos</span></button>` : ''}
        <button type="button" class="ini-hoja__enlace" data-action="recibo-borrar">${icon('trash')}<span>Borrar gasto</span></button>
      </div>
      ${basico ? '' : '<button type="button" class="ano-enlace" data-action="recibo-datos">Ver todos los datos</button>'}
    </div>`;
}

export function abrirRecibo(id) {
  _id = id;
  const g = _gasto();
  if (g) _mostrar('Corregir tu gasto', _htmlRecibo(g));
}

const _lista = (titulo, cuerpo) => ({ titulo, cuerpo });

/** Las hojas chicas del recibo. */
const HOJAS = {
  cuenta: (g, d) => _lista('¿Con qué pagaste?', vista.htmlHojaCuenta({ ...d, elegida: origenDelGasto(g), ocultos: montosOcultos('gast') })),
  cuotas: (g, d) => _lista('¿A cuántas cuotas?', vista.htmlHojaCuotas(Number(g.cuotas) || 1, d.accion)),
  fecha: (g, d) => _lista('¿Cuándo fue?', vista.htmlHojaFecha({ ...d, fecha: g.fecha, ayerISO: ayer(d.hoyISO), calendario: htmlCalendario() })),
  cobro: g => hojaCobro({ ...cobroDelGasto(g), monto: g.cobroEstimado ? null : g.monto, alListo: monto => _poner({ monto, cobrado: true }) }),
  categoria: (g, d) => _lista('¿En qué fue?', vista.htmlHojaCategoria({ ...d, categorias: categoriasParaElegir(S), elegida: g.categoria ?? 'Otros' })),
  corregir: g => ({
    titulo: 'Corregir',
    cuerpo: `
      <div class="dia-dato"><label for="recibo-monto">Cuánto fue</label><span class="dia-dato__valor"><span aria-hidden="true">$</span><input type="text" id="recibo-monto" inputmode="numeric" autocomplete="off" data-miles value="${esc(miles(g.monto))}"></span></div>
      <div class="dia-dato"><label for="recibo-nombre">Qué fue</label><input type="text" id="recibo-nombre" maxlength="80" autocomplete="off" value="${esc(nombreDelGasto(g))}"></div>`,
    pie: vista.boton({ texto: 'Guardar', accion: 'recibo-guardar', icono: 'boton-listo', parte: 'gast' }),
  }),
  factura: () => ({
    titulo: 'La factura de este gasto', cuerpo: '<p class="ano-privacidad">Queda guardada en tu celular, con este gasto.</p>',
    pie: vista.boton({ texto: 'Elegir una foto o un PDF', accion: 'recibo-archivo', datos: { fuente: 'archivo' }, principal: false, parte: 'gast' }) + vista.boton({ texto: 'Tomar la foto', accion: 'recibo-archivo', datos: { fuente: 'camara' }, icono: 'camara', parte: 'gast' }),
  }),
  foto: () => ({
    titulo: 'Tu factura', cuerpo: '<div id="recibo-foto" aria-live="polite"><p class="ano-privacidad">Buscando tu factura.</p></div>',
    pie: `<div class="ano-dias">${vista.boton({ texto: 'Quitar', accion: 'recibo-quitar-factura', datos: { metal: 'rojo' }, principal: false })}${vista.boton({ texto: 'Cambiarla', accion: 'recibo-hoja', datos: { hoja: 'factura', metal: 'acero' }, principal: false })}</div>`,
  }),
};

function _cerrarHoja() {
  if (_mini()) cerrarMiniHoja(_mini());
}

function _soltarFoto() {
  if (_foto) URL.revokeObjectURL(_foto);
  _foto = '';
}

function _alCerrarHoja() {
  _soltarFoto();
  _el('dia-mini').replaceChildren();
}

function _ponerHoja(contenido, nombre, origen) {
  _cerrarHoja();
  _el('dia-mini').innerHTML = htmlMiniHoja({ id: 'recibo-hoja', ...contenido });
  _mini().dataset.hoja = nombre;
  abrirMiniHoja(_mini(), { origen, alCerrar: _alCerrarHoja });
}

function _abrirHoja(nombre, origen) {
  const g = _gasto();
  if (!g) return;
  _ponerHoja(HOJAS[nombre](g, { ..._contexto(), accion: 'recibo-poner' }), nombre, origen);
  if (nombre === 'fecha') montarCalendario(_mini().querySelector('[data-calendario-finko]'), { valor: g.fecha, alElegir: iso => _poner({ fecha: iso }) });
  if (nombre === 'foto') _verFactura(g);
}

async function _verFactura(g) {
  const guardado = await leerAdjunto(g.adjuntoId).catch(() => null);
  const donde = _el('recibo-foto');
  if (!donde) return;
  if (!guardado) { donde.innerHTML = '<p class="ano-privacidad">Esta factura ya no está en tu celular. Puedes poner otra.</p>'; return; }
  const { archivo, vista: previa, ficha } = guardado;
  const pdf = archivo.type === 'application/pdf';
  _soltarFoto();
  if (!pdf) _foto = URL.createObjectURL(archivo);
  donde.innerHTML = vista.htmlHojaFoto({ vista: pdf ? previa ?? '' : _foto, nombre: ficha?.nombre }) + htmlFotoDe(g, montosOcultos('gast') || montosOcultos());
}

/** El recibo al día, con el foco donde estaba. */
function _listo() {
  const hoja = _mini()?.dataset.hoja;
  _cerrarHoja();
  abrirRecibo(_id);
  const vuelve = hoja === 'factura' || hoja === 'foto' ? '[data-hoja="foto"], [data-hoja="factura"]' : `[data-hoja="${hoja}"]`;
  _el('dia-hoja-cuerpo').querySelector(vuelve)?.focus({ preventScroll: true });
  announce('Listo, quedó corregido.');
}

/**
 * Un dato corregido: si se puede, el recibo queda al día; si no, la hoja dice
 * por qué. `alListo` recibe cómo deshacerlo.
 */
function _poner(cambios, alListo = _listo) {
  const r = corregirGasto(_id, cambios);
  if (!r.ok) {
    _mini()?.querySelector('.pu-fallo')?.remove();
    _mini()?.querySelector('.mini-hoja__cuerpo')?.insertAdjacentHTML('afterbegin', `<div role="alert">${vista.htmlAviso('No se cambió.', ` ${r.falta}`)}</div>`);
    _mini()?.querySelector('.mini-hoja__cuerpo')?.scrollTo?.({ top: 0 });
    return;
  }
  alListo(r.deshacer);
}

function _ponerCampo({ campo, valor }) {
  const g = _gasto();
  if (campo === 'categoria') _poner({ categoria: valor, ...detalleDe(nombreDelGasto(g), valor) });
  else if (campo === 'cuentaId') _poner({ cuentaId: valor, cuotas: valor.startsWith(TARJETA_PREFIJO) ? Number(g.cuotas) || 1 : undefined });
  else _poner({ [campo]: campo === 'cuotas' ? Number(valor) : valor });
}

function _guardarCorregido() {
  const g = _gasto();
  const monto = desdeMiles(_el('recibo-monto').value);
  const nombre = _el('recibo-nombre').value.trim();
  if (!(monto > 0)) { _el('recibo-monto').focus(); announce('Escribe un valor.', 'assertive'); return; }
  const otroNombre = Boolean(nombre) && nombre !== nombreDelGasto(g);
  const otroMonto = monto !== Number(g.monto);
  if (!otroNombre && !otroMonto) { _cerrarHoja(); return; }
  _poner({ monto, ...(otroNombre ? { nota: nombre } : {}) }, deshacer => _decirQueCambio(otroMonto, deshacer));
}

/** Cerró el recibo: qué quedó corregido, cuánto hay ahora en la cuenta y cómo volver. */
function _decirQueCambio(otroMonto, deshacer) {
  const g = _gasto();
  const cuenta = (S.cuentas ?? []).find(c => c.id === g.cuentaId);
  _cerrarHoja();
  cerrarModal(_overlay());
  mostrarToast({
    titulo: `Corregiste ${nombreDelGasto(g)}`,
    detalle: !otroMonto ? 'El valor sigue igual' : cuenta && !g.sinEfectoSaldo ? `${cuenta.nombre} queda en ${plata(cuenta.saldo)}` : `Quedó en ${plata(g.monto)}`,
    accion: { texto: 'Deshacer', alTocar: deshacer },
  });
}

function _ponerFactura(archivo) {
  if (!archivo) return;
  ponerFoto(_gasto(), guardarConElGasto({ archivo }));
  _listo();
}

function _quitarFactura() {
  const id = _id;
  const volver = ponerFoto(_gasto(), null);
  _listo();
  mostrarToast({ titulo: 'Quitaste la factura', detalle: 'El gasto sigue igual.', accion: { texto: 'Deshacer', alTocar: () => { volver(); if (_id === id && _overlay().hasAttribute('data-open')) abrirRecibo(id); } } });
}

/** Cierra la hoja y hace otra acción de Finko con este gasto. */
function _irA(accion) {
  cerrarModal(_overlay());
  const puente = document.createElement('button');
  Object.assign(puente.dataset, { action: accion, id: _id });
  dispatch(puente, new Event('click'));
}

function _borrar() {
  const r = borrarGasto(_id);
  // Un pago repartido o de algo más: se confirma, con lo que se devuelve.
  if (!r) { _irA('eliminar-gasto'); return; }
  cerrarModal(_overlay());
  const cuenta = (S.cuentas ?? []).find(c => c.id === r.cuentaId);
  mostrarToast({
    titulo: `Borraste ${nombreDelGasto(r.gasto)}`,
    detalle: cuenta ? `${cuenta.nombre} vuelve a ${plata(cuenta.saldo)}` : 'Ya no cuenta en este mes',
    accion: { texto: 'Deshacer', alTocar: r.deshacer },
  });
}

// ── CONECTAR ─────────────────────────────────────────────────────

/** Se llama una vez desde bootstrap.js, con las acciones de los dominios ya registradas. */
export function initReciboGasto() {
  if (!_overlay()) return;
  const detalleDeSiempre = accionRegistrada('gasto-detalle');
  const acciones = {
    // Su factura con el sello (ADR 381). Lo que no es del día a día (un pago, un abono) sigue en su hoja.
    'gasto-detalle': (el, e) => { if (!_enTelefono() || !_tieneFactura(el.dataset) || !abrirFactura(el.dataset.id, { fila: el })) detalleDeSiempre?.(el, e); },
    'recibo-abrir': el => abrirRecibo(el.dataset.id),
    'dia-categoria': el => _abrirCategoria(el.dataset.categoria),
    'dia-otras': _abrirOtras,
    'dia-elegir-mes': _elegirMes,
    'dia-ir-mes': (el) => { cerrarModal(_overlay()); irAMesDelBloque(Number(el.dataset.anio), Number(el.dataset.mes)); renderAll(); document.querySelector('.dia-mes')?.focus({ preventScroll: true }); },
    'recibo-hoja': el => _abrirHoja(el.dataset.hoja, el),
    'recibo-poner': el => _ponerCampo(el.dataset),
    'recibo-guardar': _guardarCorregido,
    'recibo-archivo': (el) => { const campo = _el(el.dataset.fuente === 'camara' ? 'dia-camara' : 'dia-archivo'); campo.value = ''; campo.click(); },
    'recibo-quitar-factura': _quitarFactura,
    'recibo-borrar': _borrar,
    'recibo-datos': () => _irA('editar-gasto'),
    ...accionesDePasar({ mostrar: _mostrar, hoja: _ponerHoja, mini: _mini, cerrarHoja: _cerrarHoja, cerrar: () => cerrarModal(_overlay()), gastoId: () => _id }),
  };
  for (const [nombre, fn] of Object.entries(acciones)) registrarAccion(nombre, fn);
  for (const id of ['dia-camara', 'dia-archivo']) _el(id).addEventListener('change', e => _ponerFactura(e.target.files?.[0]));
  _overlay().addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && (e.target.id === 'recibo-monto' || e.target.id === 'recibo-nombre')) { e.preventDefault(); _guardarCorregido(); }
    if (e.key === 'Enter' && ['pasar-monto', 'pasar-nombre'].includes(e.target.id)) { e.preventDefault(); _mini().querySelector('[data-action="pasar-corregido"]').click(); }
  });
}
