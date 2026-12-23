/**
 * recibo-limite.js - lo que se abre al tocar algo en Límites del teléfono
 * (ADR 290): un límite por dentro, cambiarlo o quitarlo, el mes y los gastos
 * pequeños. Todo va en una sola hoja (`#modal-limite`); poner y cambiar un
 * límite se hace en el formulario del + (`ui/mano.js`).
 */

import { S } from '../core/state.js';
import { eliminar, guardar } from '../infra/crud.js';
import { icon } from '../infra/icons.js';
import { mesBloque, nombreMes, primerMesFinko } from '../infra/mes-bloque.js';
import { renderAll } from '../infra/render.js';
import { diaCorto, esc, f, hoy } from '../infra/utils.js';
import { htmlFilaGasto } from '../dominio/gastos/dia.js';
import { mesTopeGastos } from '../dominio/gastos/view.js';
import { gastosDelLimite, limiteEnElMes, limitesDelMes, mesesAnteriores, partesDelLimite, primerLimite, promedioDe, valorSugerido } from '../dominio/presupuesto/limites-mes.js';
import { alternarSinLimite, comoVa, datosDelMes, deTanto, elMes, htmlBarraLimite, iconoDe, ocultoLimites, pequenosDelMes, plataLimites } from '../dominio/presupuesto/telefono.js';
import { accionRegistrada, registrarAccion } from './actions.js';
import { boton } from './anotar-vista.js';
import { irAMesDelBloque } from './bloque-gastos.js';
import { abrirMano } from './mano.js';
import { abrirModal, cerrarModal } from './modales.js';
import { mostrarToast } from './toast.js';

const _el = id => document.getElementById(id);
const _overlay = () => _el('modal-limite');
const _enTelefono = () => window.matchMedia?.('(max-width: 1023.98px)').matches === true;
const _limite = id => (S.presupuestos ?? []).find(p => p.id === id);

/** El límite que se está viendo. */
let _id = '';

function _mostrar(titulo, cuerpo, pie = '') {
  _el('limite-hoja-titulo').textContent = titulo;
  _el('limite-hoja-cuerpo').innerHTML = cuerpo;
  _el('limite-hoja-pie').innerHTML = pie;
  _overlay().querySelector('.ini-hoja__interior').scrollTop = 0;
  if (_overlay().hasAttribute('data-open')) _el('limite-hoja-titulo').focus({ preventScroll: true });
  else abrirModal(_overlay());
}

const _cerrar = () => { if (_overlay().hasAttribute('data-open')) cerrarModal(_overlay()); };
const _parte = (titulo, contenido) => `<section class="lim-dentro"><h3>${titulo}</h3>${contenido}</section>`;

// ── UN LÍMITE POR DENTRO ─────────────────────────────────────────

function _htmlEstado(x, d, pasado) {
  const cifra = plataLimites(Math.abs(x.queda));
  const ultimo = new Date(d.anio, d.mes + 1, 0).getDate();
  const sigue = pasado ? '' : x.paso ? `Vuelve a empezar el\u00a01 de\u00a0${nombreMes((d.mes + 1) % 12).toLowerCase()}.` : x.porDia ? `Puedes gastar ${plataLimites(x.porDia)} por\u00a0día hasta el\u00a0${ultimo}.` : '';
  return `
    <div class="lim-estado">
      ${x.parteDe ? `<p class="lim-sub">Parte de ${esc(x.parteDe)}</p>` : ''}
      <p class="lim-estado__como${x.paso ? ' lim-paso' : ''}">${x.paso ? icon('alert') : ''}${comoVa({ ...x, pasado })}</p>
      <p class="lim-estado__cifra${x.paso ? ' lim-paso' : ''}"><span class="dia-cifra" style="--n:${cifra.length}">${esc(cifra)}</span></p>
      ${htmlBarraLimite(x)}
      <p>${pasado ? 'Gastaste' : 'Llevas'} ${esc(deTanto(x.gastado, x.limite))}${pasado ? ` en ${elMes(d)}` : ''}.</p>
      ${sigue ? `<p><b>${esc(sigue)}</b></p>` : ''}
    </div>`;
}

function _htmlPartes(p, x, d, pasado) {
  const partes = partesDelLimite(p, d);
  if (!partes.length) return '';
  return _parte(pasado ? 'En qué se fue' : 'En qué se va', `<ul class="lim-lista" role="list">${partes.map(y => `
    <li class="lim-parte"><span><b>${esc(y.nombre)}</b><b class="lim-parte__monto">${esc(plataLimites(y.gastado))}</b></span>
      ${ocultoLimites() ? '' : `<span class="lim-barra lim-barra--fina" aria-hidden="true"><i style="width:${((y.gastado / x.gastado) * 100).toFixed(1)}%"></i></span>`}
      ${y.limite ? `<span class="lim-sub">Su límite es ${esc(plataLimites(y.limite))}</span>` : ''}</li>`).join('')}</ul>`);
}

function _htmlAntes(p, d, pasado) {
  const meses = mesesAnteriores(p, d);
  if (!meses.length) return pasado ? '' : `<p class="lim-nota">Cuando termine ${elMes(d)}, aquí vas a ver cómo te fue.</p>`;
  const promedio = promedioDe(meses);
  const como = ({ limite, gastado }) => {
    if (limite === null) return '';
    const queda = limite - gastado;
    return `<span class="${queda < 0 ? 'lim-paso' : 'lim-sub'}">${queda < 0 ? icon('alert') : ''}${comoVa({ queda, pasado: true })} ${esc(plataLimites(Math.abs(queda)))}</span>`;
  };
  return _parte('Los meses anteriores', `
    <ul class="lim-antes" role="list">${meses.map(y => `<li><span><b>${nombreMes(y.mes)}${y.anio === d.anio ? '' : ` de ${y.anio}`}</b>${como(y)}</span><b class="lim-parte__monto">${esc(plataLimites(y.gastado))}</b></li>`).join('')}</ul>
    ${promedio ? `<p class="lim-nota">En promedio gastas cerca de ${esc(plataLimites(promedio))} al mes.</p>` : ''}`);
}

/** @returns {boolean} false si ese límite ya no está. */
export function abrirLimite(id) {
  const p = _limite(id);
  const d = datosDelMes();
  const x = p && limiteEnElMes(p, d);
  if (!x) return false;
  _id = id;
  const pasado = limitesDelMes(d).pasado;
  const suyos = gastosDelLimite(p, d);
  const gastos = suyos.length ? _parte(suyos.length === 1 ? 'Un gasto' : `${suyos.length} gastos`, `<ul class="dia-lista" role="list">${suyos.map(g => htmlFilaGasto(g, diaCorto(g.fecha, hoy()))).join('')}</ul>`) : '';
  _mostrar(x.nombre, _htmlEstado(x, d, pasado) + _htmlPartes(p, x, d, pasado) + gastos + _htmlAntes(p, d, pasado), pasado ? ''
    : boton({ texto: 'Cambiar límite', accion: 'limite-cambiar' }) + `<button type="button" class="ini-hoja__enlace lim-quitar" data-action="limite-quitar">${icon('trash')}<span>Quitar límite</span></button>`);
  return true;
}

// ── PONER, CAMBIAR Y QUITAR ──────────────────────────────────────

/** El + con la categoría puesta y un valor que deja aire. */
function _poner(categoria, monto = valorSugerido(S.gastos, categoria, hoy())) {
  _cerrar();
  const conGastos = (S.gastos ?? []).some(g => (g.categoria ?? 'Otros') === categoria);
  abrirMano({ tipo: 'presupuesto', con: { categoria: categoria || null, monto: monto || null, sugerido: monto ? { categoria, monto, porque: conGastos ? 'por lo que has gastado' : 'para empezar' } : null } });
}

function _cambiar() {
  const p = _limite(_id);
  _cerrar();
  // El que va por partes se cambia parte por parte, en su formulario.
  if (p.subcategorias) { accionRegistrada('editar-presupuesto')?.({ dataset: { id: p.id } }); return; }
  abrirMano({ tipo: 'presupuesto', con: { categoria: p.categoria, monto: Number(p.montoMensual), cambia: p.categoria } });
}

const _tus = (n, si, no) => (n === 1 ? `Tu gasto ${si}` : `Tus ${n} gastos ${no}`);

function _preguntarQuitar() {
  const p = _limite(_id);
  const d = datosDelMes();
  const { nombre, parteDe } = limiteEnElMes(p, d);
  const n = gastosDelLimite(p, d).length;
  const gastos = n ? `${_tus(n, 'no se borra: sigue', 'no se borran: siguen')} en Día a día. ` : '';
  const queda = !parteDe ? `${nombre} pasa a “Sin límite” y se lo puedes volver a poner.`
    : d.presupuestos.some(x => x !== p && x.activo !== false && x.categoria === parteDe) ? `${parteDe} sigue con su límite.` : 'Se lo puedes volver a poner cuando quieras.';
  _mostrar(`¿Quitar el límite de ${nombre}?`, `<p class="lim-nota">${esc(gastos + queda)}</p>`,
    boton({ texto: 'Quitar límite', accion: 'limite-quitar-si' }) + boton({ texto: 'Dejarlo', accion: 'limite-dejar', principal: false }));
}

function _quitar() {
  const p = { ..._limite(_id) };
  const d = datosDelMes();
  const { nombre } = limiteEnElMes(p, d);
  const n = gastosDelLimite(p, d).length;
  _cerrar();
  eliminar('presupuestos', p.id);
  renderAll();
  mostrarToast({
    titulo: `Quitaste el límite de ${nombre}`, detalle: n ? `${_tus(n, 'sigue', 'siguen')} en Día a día.` : '',
    accion: { texto: 'Deshacer', alTocar: () => { guardar('presupuestos', p); renderAll(); } },
  });
}

// ── EL MES Y LOS GASTOS PEQUEÑOS ─────────────────────────────────

function _elegirMes() {
  const visto = mesBloque();
  const { anio: desdeAnio, mes: desdeMes } = primerMesFinko();
  const filas = [];
  for (let { anio, mes } = mesTopeGastos(); anio * 12 + mes >= desdeAnio * 12 + desdeMes; [anio, mes] = mes ? [anio, mes - 1] : [anio - 1, 11]) {
    const m = limitesDelMes(datosDelMes({ anio, mes }));
    const elegido = anio === visto.anio && mes === visto.mes;
    filas.push(`
      <li><button type="button" class="dia-opcion-mes" data-action="limite-ir-mes" data-anio="${anio}" data-mes="${mes}" aria-pressed="${elegido}">
        <b>${nombreMes(mes)}${anio === Number(hoy().slice(0, 4)) ? '' : ` de ${anio}`}</b><span>${m.filas.length ? `${comoVa(m)} ${esc(plataLimites(Math.abs(m.queda)))}` : 'Sin límites'}</span>${elegido ? icon('check') : ''}
      </button></li>`);
  }
  _mostrar('¿Qué mes quieres ver?', `<ul class="dia-meses" role="list">${filas.join('')}</ul>`);
}

function _verPequenos() {
  const r = pequenosDelMes();
  if (!r) return;
  _mostrar('Gastos pequeños', `
    <div class="lim-estado">
      <p class="lim-estado__como">Suman</p>
      <p class="lim-estado__cifra"><span class="dia-cifra" style="--n:${plataLimites(r.total).length}">${esc(plataLimites(r.total))}</span></p>
      <p>${r.cuantos} gastos de hasta ${esc(f(r.tope))}. Ya están contados en su categoría.</p>
    </div>
    <ul class="lim-antes lim-antes--iconos" role="list">${r.grupos.map(x => `<li><span class="lim-teja lim-teja--sin" aria-hidden="true">${iconoDe(x.categoria)}</span><span><b>${esc(x.nombre)}</b><span class="lim-sub">${x.veces === 1 ? 'Una vez' : `${x.veces} veces`}</span></span><b class="lim-parte__monto">${esc(plataLimites(x.total))}</b></li>`).join('')}</ul>`,
  r.paraLimite ? boton({ texto: `Ponerle un límite a ${r.paraLimite}`, accion: 'limite-de-pequenos', datos: { categoria: r.paraLimite } }) : '');
}

// ── CONECTAR ─────────────────────────────────────────────────────

/** Se llama una vez desde bootstrap.js, con las acciones de los dominios ya registradas. */
export function initReciboLimite() {
  if (!_overlay()) return;
  const detalleDeSiempre = accionRegistrada('limite-detalle');
  const nuevoDeSiempre = accionRegistrada('nuevo-presupuesto');
  const acciones = {
    'limite-detalle': (el, e) => { if (!_enTelefono() || !abrirLimite(el.dataset.id)) detalleDeSiempre?.(el, e); },
    // El de una sola parte sigue en su formulario: el del + todavía no la pregunta.
    'nuevo-presupuesto': (el, e) => { if (!_enTelefono() || el?.dataset?.sub) nuevoDeSiempre?.(el, e); else _poner(el?.dataset?.categoria ?? ''); },
    // Una sola parte (solo domicilios): su formulario sigue siendo el de antes.
    'limite-por-parte': (el) => {
      nuevoDeSiempre?.(el);
      accionRegistrada('limite-modo')?.({ dataset: { modo: 'parte' } });
    },
    'limite-primero': () => { const { categoria, monto } = primerLimite(datosDelMes()); _poner(categoria, monto); },
    'limite-de-pequenos': el => _poner(el.dataset.categoria),
    'limite-cambiar': _cambiar,
    'limite-quitar': _preguntarQuitar,
    'limite-quitar-si': _quitar,
    'limite-dejar': () => abrirLimite(_id),
    'limite-pequenos': _verPequenos,
    'limite-ver-todas': () => { alternarSinLimite(); renderAll(); document.querySelector('[data-action="limite-ver-todas"]')?.focus({ preventScroll: true }); },
    'limite-elegir-mes': _elegirMes,
    'limite-ir-mes': (el) => { _cerrar(); irAMesDelBloque(Number(el.dataset.anio), Number(el.dataset.mes)); renderAll(); document.querySelector('#panel-presupuesto .dia-mes')?.focus({ preventScroll: true }); },
  };
  for (const [nombre, fn] of Object.entries(acciones)) registrarAccion(nombre, fn);
  // Un gasto abre su recibo en otra hoja: esta se quita antes.
  _overlay().addEventListener('click', (e) => { if (e.target.closest('[data-action="gasto-detalle"]')) cerrarModal(_overlay()); }, true);
}
