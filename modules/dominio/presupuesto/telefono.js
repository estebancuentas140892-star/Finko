/**
 * presupuesto/telefono.js - Límites en el teléfono (ADR 290): cuánto queda
 * para gastar, cada límite y lo que todavía no tiene. `view.js` lo llama en
 * vez de lo del computador. Lee S; no lo cambia. Las cuentas:
 * `limites-mes.js`; lo que se abre al tocar: `ui/recibo-limite.js`.
 */

import { S } from '../../core/state.js';
import { iconoDeCategoriaGasto } from '../../core/constants.js';
import { limiteHormiga, topeHormiga } from '../../infra/hormiga.js';
import { icon, iconoCategoria } from '../../infra/icons.js';
import { htmlTinoSol } from '../../infra/ilustraciones.js';
import { mesBloque, nombreMes } from '../../infra/mes-bloque.js';
import { nivelActual } from '../../infra/nivel.js';
import { htmlOjoTarjeta, montosOcultos } from '../../infra/privacidad.js';
import { SALDO_MASCARA } from '../../infra/render.js';
import { esc, f, hoy } from '../../infra/utils.js';
import { nombreDelGasto } from '../gastos/dia.js';
import { gastosPequenos, limitesDelMes, mesesAnteriores, partesDelLimite, primerLimite, sinLimite } from './limites-mes.js';
import { UMBRAL_ALERTA, progresoHormiga } from './logic.js';

/** Cuántas categorías sin límite se ven antes de "Ver todas". */
const SIN_LIMITE_A_LA_VISTA = 3;
/** Cuántas partes caben en la fila de Avanzado; las demás se ven al abrirlo. */
const PARTES_A_LA_VISTA = 3;

/** ¿Se abrieron todas las que no tienen límite? */
let _todas = false;
export const alternarSinLimite = () => { _todas = !_todas; };

export const ocultoLimites = () => montosOcultos('presupuesto');
export const plataLimites = n => (ocultoLimites() ? SALDO_MASCARA : f(n));

/** Lo que necesitan las cuentas de `limites-mes.js`, en el mes que se mira. */
export const datosDelMes = ({ anio, mes } = mesBloque()) => ({
  presupuestos: S.presupuestos ?? [], gastos: S.gastos ?? [], personalizadas: S.categoriasPersonalizadas ?? [], anio, mes, hoyISO: hoy(),
});

/** "diciembre"; de otro año, "diciembre de 2025". */
export const elMes = ({ anio, mes }) => nombreMes(mes).toLowerCase() + (anio === Number(hoy().slice(0, 4)) ? '' : ` de ${anio}`);

/** Los gastos pequeños de este mes; null si son menos de dos o ya llevan su propio límite. */
export function pequenosDelMes(d = datosDelMes()) {
  const tope = topeHormiga(S.config);
  const r = gastosPequenos(d, tope, nombreDelGasto);
  return r.cuantos > 1 && !limiteHormiga(S.config) ? { ...r, tope } : null;
}

/** "Te quedan", "Te sobraron" o "Te pasaste". */
export const comoVa = ({ queda, pasado }) => (queda < 0 ? 'Te pasaste' : pasado ? 'Te sobraron' : 'Te quedan');

/** "$186.000 de $150.000": "de" no se queda solo al final del renglón. */
export const deTanto = (usado, limite) => `${plataLimites(usado)} de\u00a0${plataLimites(limite)}`;

const _palabraLarga = texto => Math.min(18, Math.max(7, ...texto.split(/\s+/).map(t => t.length)));

/** La barra: si se pasó, el límite y, aparte, lo de más. Con los montos ocultos no sale. */
export function htmlBarraLimite({ gastado, limite }) {
  if (ocultoLimites()) return '';
  const paso = gastado > limite;
  const pct = (paso ? limite / gastado : gastado / limite) * 100;
  return `<span class="lim-barra" aria-hidden="true"><i style="width:${pct.toFixed(1)}%"></i>${paso ? '<i class="lim-barra__mas"></i>' : ''}</span>`;
}

// ── LA CIFRA ─────────────────────────────────────────────────────

function _cabeza(m, llevas) {
  const visto = mesBloque();
  const nombre = elMes(visto);
  const hay = m.filas.length > 0;
  const cifra = hay ? plataLimites(Math.abs(m.queda)) : llevas > 0 ? plataLimites(llevas) : '';
  const rotulo = hay ? `${comoVa(m)} en` : llevas > 0 ? (m.pasado ? 'Gastaste en' : 'Llevas en') : 'Estás en';
  const pie = hay ? `<p class="lim-usaste">Usaste ${esc(deTanto(m.usado, m.total))}</p>${m.dias ? `<p>${m.dias === 1 ? 'Hoy termina el mes' : `Faltan ${m.dias} días, contando hoy`}</p>` : ''}`
    : `${cifra ? '<p>' : '<p class="lim-todavia">'}${m.pasado ? 'En ese mes no tenías límites' : 'Todavía no tienes límites'}</p>${cifra || m.pasado ? '' : '<p>Pon uno y aquí verás cuánto te queda.</p>'}`;
  return `
    <div class="dia-cabeza portada" data-parte="presupuesto">
      <p class="dia-cabeza__mes">${rotulo} <button type="button" class="dia-mes" data-action="limite-elegir-mes" aria-haspopup="dialog" aria-label="Cambiar de mes, ahora ${nombre}">${nombre}${icon('chevron-down')}</button></p>
      ${cifra ? `<p class="dia-cabeza__total"><span class="dia-total dia-cifra" style="--n:${cifra.length}">${esc(cifra)}</span>${htmlOjoTarjeta(montosOcultos('presupuesto'), 'ojo-cifra')}</p>` : ''}
      ${hay ? htmlBarraLimite({ gastado: m.usado, limite: m.total }) : ''}
      ${pie}
    </div>`;
}

// ── TUS LÍMITES ──────────────────────────────────────────────────

const _teja = (dibujo, clase = '') => `<span class="lim-teja${clase}" aria-hidden="true">${dibujo}</span>`;
export const iconoDe = categoria => iconoCategoria(iconoDeCategoriaGasto(categoria, S.categoriasPersonalizadas ?? []));

function _mesesDeLaFila(p, d) {
  const meses = mesesAnteriores(p, d);
  if (!meses.length) return '';
  // Con cifras de muchos millones, uno debajo del otro.
  const largos = meses.some(x => plataLimites(x.gastado).length > 10);
  return `<span class="lim-meses${largos ? ' lim-meses--filas' : ''}">${meses.map(x => `<span><span>${nombreMes(x.mes).slice(0, 3)}</span><b>${esc(plataLimites(x.gastado))}</b>${x.limite !== null && x.gastado > x.limite ? `<span class="lim-paso">${icon('alert')}Se pasó</span>` : ''}</span>`).join('')}</span>`;
}

const _partesDeLaFila = (p, d) => {
  const partes = partesDelLimite(p, d);
  return partes.length ? `<span class="lim-partes">${partes.slice(0, PARTES_A_LA_VISTA).map(x => `<span><span>${esc(x.nombre)}</span><b>${esc(plataLimites(x.gastado))}</b></span>`).join('')}</span>` : '';
};

/** @param {{ nombre: string, sub?: string, dibujo: string, accion: string, id?: string, gastado: number, limite: number, queda: number, paso: boolean, cerca: boolean, porDia: number, pasado: boolean, mas?: string }} x */
function _fila(x, nivel) {
  const como = comoVa(x);
  const llevas = `${x.pasado ? 'Gastaste' : 'Llevas'} ${deTanto(x.gastado, x.limite)}`;
  const cifra = plataLimites(Math.abs(x.queda));
  const dicho = ocultoLimites() ? `${x.nombre}. ${como}, monto oculto. Ver detalle` : `${x.nombre}. ${x.sub ? `${x.sub}. ` : ''}${como} ${cifra}. ${llevas}. ${x.cerca && !x.pasado ? 'Cerca de su límite. ' : ''}Ver detalle`;
  return `
      <li><button type="button" class="lim-fila" data-action="${x.accion}"${x.id ? ` data-id="${esc(x.id)}"` : ''} aria-haspopup="dialog" aria-label="${esc(dicho)}">
        <span class="lim-fila__arriba">
          ${_teja(x.dibujo)}
          <span class="lim-fila__textos" style="--p:${_palabraLarga(x.nombre)}"><b class="lim-nombre">${esc(x.nombre)}</b>${x.sub ? `<span class="lim-sub">${esc(x.sub)}</span>` : ''}
            <span class="lim-queda${x.paso ? ' lim-paso' : ''}">${x.paso ? icon('alert') : ''}${como} <b>${esc(cifra)}</b></span></span>
          ${icon('chevron-right')}
        </span>
        ${htmlBarraLimite(x)}
        <span class="lim-llevas"><span>${llevas}</span>${x.cerca && !x.pasado ? `<b class="lim-cerca">${icon('presupuesto')}Cerca de su límite</b>` : ''}</span>
        ${x.porDia && nivel !== 'principiante' ? `<b class="lim-dia">Puedes gastar ${esc(plataLimites(x.porDia))} por&nbsp;día</b>` : ''}
        ${x.mas ?? ''}
      </button></li>`;
}

/** El límite de gastos pequeños, si la persona lo puso (ADR 092): va de último y no suma, porque ya están en su categoría. */
function _filaPequenos(d) {
  const [anio, mes] = d.hoyISO.split('-').map(Number);
  if (anio !== d.anio || mes !== d.mes + 1) return '';
  const p = progresoHormiga(d.gastos, S.config, anio, mes, d.personalizadas);
  if (!p.limite) return '';
  return _fila({
    nombre: 'Gastos pequeños', sub: 'Ya están contados en su categoría', dibujo: icon('saldo'), accion: 'hormiga-detalle', gastado: p.gastado, limite: p.limite, queda: p.restante,
    paso: p.restante < 0, cerca: p.restante >= 0 && p.gastado >= p.limite * UMBRAL_ALERTA, porDia: 0, pasado: false,
  }, nivelActual());
}

function _tusLimites(m, d) {
  const nivel = nivelActual();
  const filas = m.filas.map(x => _fila({
    ...x, pasado: m.pasado, dibujo: iconoDe(x.p.categoria), accion: 'limite-detalle', id: x.p.id,
    sub: x.parteDe ? `Parte de ${x.parteDe}${x.yaSumada ? ', ya está sumada ahí' : ''}` : '',
    mas: nivel === 'avanzado' ? _partesDeLaFila(x.p, d) + _mesesDeLaFila(x.p, d) : '',
  }, nivel)).join('') + _filaPequenos(d);
  return filas ? `<section class="lim-bloque" aria-labelledby="lim-tus"><div class="dia-titulo"><h2 id="lim-tus">Tus límites</h2></div><ul class="lim-lista alternan" role="list">${filas}</ul></section>` : '';
}

/** Sin ninguno: qué es un límite y por cuál empezar. */
function _elPrimero(d) {
  const { categoria, gastado } = primerLimite(d);
  return `
    ${htmlTinoSol('cierra', { clase: 'lim-primero__tino' })}
    <section class="lim-primero">
      <h2>Un límite es lo máximo que quieres gastar en algo durante el mes.</h2>
      <p>Te sugerimos empezar por ${esc(categoria)}${gastado > 0 ? `: llevas ${esc(plataLimites(gastado))} este mes.` : '. Lo puedes cambiar.'}</p>
      <button type="button" class="ini-boton ini-boton--dinero" data-action="limite-primero" aria-haspopup="dialog">Poner mi primer límite</button>
    </section>`;
}

// ── LO QUE NO TIENE LÍMITE ───────────────────────────────────────

function _sinLimite(lista, pasado) {
  if (!lista.length) return '';
  const sobran = lista.length > SIN_LIMITE_A_LA_VISTA;
  const ver = sobran && !_todas ? lista.slice(0, SIN_LIMITE_A_LA_VISTA) : lista;
  const fila = ({ categoria, gastado }) => {
    const dentro = `${_teja(iconoDe(categoria), ' lim-teja--sin')}<span class="lim-sin__textos" style="--p:${_palabraLarga(categoria)}"><b>${esc(categoria)}</b><b class="lim-sin__monto">${esc(plataLimites(gastado))}</b></span>`;
    // En un mes que ya pasó no hay límite que poner.
    return pasado ? `<li><div class="lim-sin">${dentro}</div></li>`
      : `<li><button type="button" class="lim-sin" data-action="nuevo-presupuesto" data-categoria="${esc(categoria)}" aria-haspopup="dialog" aria-label="${esc(`${categoria}, ${ocultoLimites() ? 'monto oculto' : `llevas ${f(gastado)}`}. Ponerle un límite`)}">${dentro}${icon('chevron-right')}</button></li>`;
  };
  return `
    <section class="lim-bloque" aria-labelledby="lim-sin">
      <div class="dia-titulo"><h2 id="lim-sin">Sin límite</h2>${sobran ? `<button type="button" class="dia-enlace lim-ver" data-action="limite-ver-todas" aria-expanded="${_todas}">${_todas ? 'Ver menos' : `Ver todas (${lista.length})`}</button>` : ''}</div>
      ${pasado ? '' : '<p class="lim-lead">Lo que llevas este mes. Toca una para ponerle un límite.</p>'}
      <ul class="lim-lista alternan" role="list">${ver.map(fila).join('')}</ul>
    </section>`;
}

function _pequenos(d) {
  const r = pequenosDelMes(d);
  if (!r) return '';
  return `
    <button type="button" class="lim-pequenos" data-action="limite-pequenos" aria-haspopup="dialog">
      ${_teja(icon('saldo'), ' lim-teja--pequenos')}
      <span class="lim-pequenos__textos"><b>Gastos pequeños</b><span>${r.cuantos} gastos de <span class="lim-junto">hasta ${esc(f(r.tope))}</span></span></span>
      <b class="lim-sin__monto">${esc(plataLimites(r.total))}</b>${icon('chevron-right')}
    </button>`;
}

/** Todo lo de Límites, de arriba abajo. */
export function htmlLimitesTelefono() {
  const d = datosDelMes();
  const m = limitesDelMes(d);
  const sin = sinLimite(d);
  const enCurso = m.dias > 0;
  const tus = _tusLimites(m, d);
  return `${_cabeza(m, sin.reduce((s, x) => s + x.gastado, 0))}
    <div class="lim-hoja" data-parte="presupuesto">
      ${tus || (enCurso ? _elPrimero(d) : '')}
      ${_sinLimite(sin, m.pasado)}
      ${enCurso ? _pequenos(d) : ''}
    </div>`;
}
