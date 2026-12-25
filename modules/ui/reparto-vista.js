/**
 * reparto-vista.js - el HTML de una factura o un pago con varios servicios
 * (ADR 278). Recibe el reparto y sus cuentas (`ui/reparto.js`) y devuelve
 * texto escapado; no lee S.
 */

import { icon } from '../infra/icons.js';
import { iconoDelServicio } from '../infra/servicios-publicos.js';
import { miles } from '../infra/miles.js';
import { esc, f } from '../infra/utils.js';
import { conArticulo, fechaLarga, lista, mayuscula, mesDe } from '../dominio/compromisos/fijos-textos.js';
import { boton, enlace, htmlAviso, htmlFicha, htmlFichaDeLaFecha, htmlLineas, htmlServicios } from './anotar-vista.js';
import { htmlFichaCuenta } from './fijo-vista.js';
import { conMonto, conArticulos } from './reparto.js';

const _fem = nombre => conArticulo(nombre).startsWith('la ') || /^agua\b/i.test(nombre);
const _servicio = nombre => `<span class="rep-servicio" aria-hidden="true">${icon(iconoDelServicio(nombre))}</span>`;

// ── PIEZAS ───────────────────────────────────────────────────────

const _cabeza = (rotulo, cambiar = '') => `
    <div class="ano-tarjeta__cabeza rep-cabeza"><span class="parte-icono" aria-hidden="true">${icon('recurring')}</span><span>${esc(rotulo)}</span>${cambiar}</div>`;

const _enlaceDeCabeza = (texto, modo, dicho) => `<button type="button" class="ano-tarjeta__cambiar" data-action="reparto-modo" data-modo="${modo}" aria-label="${dicho}">${texto}</button>`;

/** El total y, debajo, una pieza por servicio: su ancho es lo que pesa. */
function _total(rotulo, valor, r, falta) {
  const partes = conMonto(r);
  const dicho = [...partes.map(p => `${p.nombre} ${f(p.monto)}`), ...(falta > 0 ? [`falta repartir ${f(falta)}`] : [])].join(', ');
  return `
    <div class="rep-total">
      <p>${esc(rotulo)}</p>
      <p class="ano-valor" style="--n:${f(valor).length}">${esc(f(valor))}</p>
    </div>
    ${dicho ? `<div class="rep-barra" role="img" aria-label="${esc(dicho)}">${partes.map(p => `<i style="flex-grow:${p.monto / r.total}">${icon(iconoDelServicio(p.nombre))}</i>`).join('')}${falta > 0 ? `<i class="rep-barra__falta" style="flex-grow:${falta / r.total}"></i>` : ''}</div>` : ''}`;
}

function _como(p, c, siempre) {
  if (c.reemplaza.has(p.fijoId) && p.monto > 0) return `Reemplaza ${f(c.reemplaza.get(p.fijoId))}`;
  if (p.destino === 'gasto') return 'Solo esta vez, en Día a día';
  if (p.destino === 'nuevo') return 'Pago fijo nuevo';
  if (!(p.monto > 0)) return siempre ? `Cerca de ${f(siempre)}` : 'Toca si lo pagaste';
  return p.monto === siempre ? 'Lo de siempre' : _queda(p);
}
const _queda = p => `Queda ${_fem(p.nombre) ? 'pagada' : 'pagado'}`;

const _editar = p => `<button type="button" class="rep-valor" data-action="reparto-hoja" data-hoja="valor" data-k="${p.k}" aria-haspopup="dialog" aria-label="${esc(`${p.nombre}, ${f(p.monto)}. Cambiar`)}"><b>${esc(f(p.monto))}</b>${icon('edit')}</button>`;

/** Un servicio de la factura. El que no está en Fijos pregunta si se crea. */
function _deLaFactura(p, c, siempre, soloValor) {
  const elegir = (destino, texto) => `<button type="button" class="ini-boton" data-action="reparto-destino" data-k="${p.k}" data-destino="${destino}" aria-pressed="${p.destino === destino}">${texto}</button>`;
  return `
      <li class="rep-parte">${_servicio(p.nombre)}
        <span class="rep-parte__textos"><b>${esc(p.nombre)}</b><span>${p.destino !== 'fijo' ? 'No está en Fijos' : soloValor ? 'Queda su valor' : esc(_como(p, c, siempre).replace('Lo de siempre', _queda(p)))}</span></span>${_editar(p)}
        ${p.destino === 'fijo' ? '' : `<span class="rep-parte__elegir" role="group" aria-label="${esc(p.nombre)}">${elegir('nuevo', 'Crear pago fijo')}${elegir('gasto', 'Solo esta vez')}</span>`}
      </li>`;
}

/** Un pago que se marca: con lo de siempre, si no se sabe cuánto fue. */
const _paraMarcar = (p, c, siempre) => `
      <li class="rep-parte">
        <button type="button" class="rep-marca" role="checkbox" aria-checked="${p.monto > 0}" data-action="reparto-marcar" data-k="${p.k}">
          <span class="rep-casilla casilla" aria-hidden="true">${p.monto > 0 ? icon('check') : ''}</span>
          <span class="rep-parte__textos"><b>${esc(p.nombre)}</b><span>${esc(_como(p, c, siempre))}</span></span>
        </button>${p.monto > 0 ? _editar(p) : ''}
      </li>`;

const _otroPago = falta => `
      <li><button type="button" class="ano-cual rep-otro" data-action="reparto-hoja" data-hoja="cual" aria-haspopup="dialog">${icon('plus')}<span class="ano-cual__textos"><b>Otro pago</b><span>Para los ${esc(f(falta))} que faltan</span></span>${icon('chevron-right')}</button></li>`;

const _fichas = (a, d, c) => `
    <div class="ano-fichas">
      ${d.cuentas.length ? htmlFichaCuenta({ cuenta: c.cuenta, porFuera: c.cuentaId === null, accion: 'anotar-hoja' }) : ''}
      ${htmlFichaDeLaFecha(a, { hoyISO: d.hoyISO })}
      ${htmlFicha(d.adjunto ? 'foto' : 'archivo', `${icon(d.adjunto ? 'check' : 'camara')}<span>${d.adjunto ? 'Con factura' : 'Factura'}</span>`, { flecha: false, contorno: !d.adjunto })}
    </div>`;

const _tarjeta = (rotulo, cuerpo) => `
  <section class="ano-tarjeta rep-tarjeta" data-parte="fijos" aria-label="${esc(rotulo)}">${cuerpo}
  </section>`;

// ── LAS PANTALLAS ────────────────────────────────────────────────

const _modo = (modo, titulo, texto) => `
    <li><button type="button" class="ano-cual rep-otro" data-action="reparto-modo" data-modo="${modo}"><span class="ano-cual__textos"><b>${titulo}</b><span>${esc(texto)}</span></span>${icon('chevron-right')}</button></li>`;

function _comoQuedarian(r, soloValor) {
  const [hay, nuevos] = [r.partes.filter(p => p.destino === 'fijo'), r.partes.filter(p => p.destino !== 'fijo')];
  return [
    hay.length && soloValor ? `${mayuscula(conArticulos(hay))} ${hay.length > 1 ? 'quedan' : 'queda'} con su valor.` : hay.length ? `${mayuscula(conArticulos(hay))} ${hay.length > 1 ? 'quedan' : 'queda'} ${hay.every(p => _fem(p.nombre)) ? 'pagada' : 'pagado'}${hay.length > 1 ? 's' : ''}.` : '',
    nuevos.length ? `${mayuscula(conArticulos(nuevos))} ${nuevos.length > 1 ? 'los' : 'lo'} puedes crear.` : '',
  ].filter(Boolean).join(' ');
}

/** "¿Cómo la guardas?": se pregunta una sola vez por empresa. */
function _elegir(r, soloValor) {
  const rotulo = `Trae ${r.partes.length} ${r.partes.some(p => p.nombre === 'Otros cobros') ? 'cobros' : 'servicios'}`;
  return `${_tarjeta(rotulo, `${_cabeza(rotulo)}${_total('Total de la factura', r.total, r, 0)}${htmlServicios(r.partes)}`)}
  <section><h3 class="ano-titulo">¿Cómo la guardas?</h3>
  <ul class="ano-lista juntas" role="list" data-parte="fijos">
    ${_modo('repartir', 'Repartirla entre mis pagos', _comoQuedarian(r, soloValor))}
    ${_modo('uno', 'Guardarla como un solo pago', `Queda como ${r.empresa}, con todo adentro.`)}
  </ul></section>
  ${r.marca ? htmlLineas('', [{ icono: 'info', html: `Finko lo recuerda para tu próxima factura de ${esc(r.empresa)}.` }]) : ''}`;
}

function _repartir(r, a, d, c, siempre, soloValor) {
  const partes = conMonto(r);
  const rotulo = !r.deFactura ? '¿A cuáles corresponde?' : c.falta > 0 ? 'Repartida entre tus pagos' : `Repartida en ${partes.length} pagos${r.recordado ? ', como la vez pasada' : ''}`;
  const cambiar = r.deFactura ? _enlaceDeCabeza('Cambiar', '', 'Cambiar cómo se guarda') : _enlaceDeCabeza('Un solo pago', 'uno', 'Guardarlo como un solo pago');
  const fila = r.deFactura ? _deLaFactura : _paraMarcar;
  return `${_tarjeta(rotulo, `${_cabeza(rotulo, cambiar)}
    ${_total(c.falta > 0 ? 'Falta repartir' : r.deFactura ? 'Total de la factura' : 'Todo repartido', c.falta > 0 ? c.falta : r.total, r, c.falta)}
    <ul class="rep-partes juntas casillas" role="list">${r.partes.map(p => fila(p, c, siempre(p.fijoId), soloValor)).join('')}${c.falta > 0 ? _otroPago(c.falta) : ''}</ul>
    ${c.listo && !soloValor ? _fichas(a, d, c) : ''}`)}
  ${!r.deFactura && !d.adjunto && c.falta > 0 ? `
  <button type="button" class="ano-factura" data-action="anotar-hoja" data-hoja="archivo" data-parte="fijos" aria-haspopup="dialog"><span class="ano-factura__icono" aria-hidden="true">${icon('camara')}</span><span class="ano-factura__textos"><b>Leer la factura</b><span>Así Finko pone cada valor</span></span>${icon('chevron-right')}</button>` : ''}`;
}

function _uno(r, a, d, c, soloValor) {
  const cambiar = r.deFactura ? _enlaceDeCabeza('Cambiar', '', 'Cambiar cómo se guarda') : _enlaceDeCabeza('Repartirlo', 'repartir', 'Repartirlo entre tus pagos');
  return _tarjeta('Un solo pago', `${_cabeza(`Un solo pago${r.recordado ? ', como la vez pasada' : ''}`, cambiar)}
    ${_total(`${r.empresa} de ${mesDe(a.fecha)}`, r.total, r.deFactura ? r : { ...r, partes: [] }, 0)}
    ${r.deFactura ? htmlServicios(r.partes) : ''}
    ${soloValor ? '' : _fichas(a, d, c)}`);
}

const _aFijos = r => conMonto(r).filter(p => p.destino !== 'gasto');

/** En el + de Fijos la factura deja sus valores: se paga después, desde cada uno (ADR 298). */
function _siSeGuardanLosValores(r, adentro) {
  const sueltos = r.modo === 'uno' ? [] : conMonto(r).filter(p => p.destino === 'gasto');
  const varios = r.modo !== 'uno' && _aFijos(r).length > 1;
  return htmlLineas(varios ? 'Si los guardas' : 'Si lo guardas', [
    ...(r.modo === 'uno' && adentro.length ? [_pasanAdentro(r, adentro)] : []),
    { icono: 'recurring', html: varios ? 'Quedan sus valores en Fijos, sin pagar. Cuando los pagues, los marcas ahí.' : 'Queda su valor en Fijos, sin pagar. Cuando lo pagues, lo marcas ahí.' },
    ...(sueltos.length ? [{ icono: 'info', html: `${esc(mayuscula(conArticulos(sueltos)))} no ${sueltos.length > 1 || sueltos[0].nombre === 'Otros cobros' ? 'quedan' : 'queda'} todavía: se ${sueltos.length > 1 || sueltos[0].nombre === 'Otros cobros' ? 'anotan' : 'anota'} al pagar.` }] : []),
  ]);
}

const _pasanAdentro = (r, adentro) => ({ icono: 'info', html: `${esc(mayuscula(lista(adentro.map(conArticulo))))} ${adentro.length > 1 ? 'pasan' : 'pasa'} a estar dentro de ${esc(r.empresa)}. Así no se ${adentro.length > 1 ? 'suman' : 'suma'} dos veces.` });

function _siSeGuarda(r, d, c, adentro) {
  const fijos = conMonto(r).filter(p => p.destino !== 'gasto');
  const sueltos = conMonto(r).filter(p => p.destino === 'gasto');
  const lineas = [];
  if (r.modo === 'uno') {
    if (adentro.length) lineas.push(_pasanAdentro(r, adentro));
    else lineas.push({ icono: 'recurring', html: 'Queda en Fijos. No se suma en Día a día.' });
  } else {
    if (d.adjunto && fijos.length > 1) lineas.push({ icono: 'camara', html: `La foto se guarda una vez y se ve en los ${fijos.length} pagos.` });
    lineas.push({
      icono: 'recurring',
      html: sueltos.length ? `${fijos.length ? `${esc(mayuscula(conArticulos(fijos)))} ${fijos.length > 1 ? 'quedan' : 'queda'} en Fijos. ` : ''}${esc(mayuscula(conArticulos(sueltos)))}, en Día a día.` : 'Queda en Fijos. No se suma en Día a día.',
    });
  }
  if (c.fondo) lineas.push({ icono: 'alert', aviso: true, html: d.ocultos ? 'Este pago usa tu fondo.' : `Usa <b>${esc(f(c.fondo.usa))}</b> de tu fondo. Quedaría en ${esc(f(c.fondo.queda))}.` });
  if (d.bancoSinAnotar) lineas.push({ icono: 'info', html: `No tienes una cuenta de ${esc(d.bancoSinAnotar)}. Revisa con cuál pagaste.` });
  return htmlLineas('Si lo guardas', lineas);
}

/** Lo que va sobre el botón: cuánto sale o qué falta. */
function _nota(r, d, c) {
  const con = (icono, html, alerta = false) => `<p class="rep-nota" role="${alerta ? 'alert' : 'status'}">${icon(icono)}<span>${html}</span></p>`;
  if (!c.listo) return con(r.fallo ? 'alert' : 'info', `${r.fallo ? 'Todavía no. Falta' : 'Falta'} repartir <b>${esc(f(c.falta))}</b>.`, Boolean(r.fallo));
  if (c.cuentaId === '') return con('info', 'Elige con qué pagaste.');
  if (!c.cuenta) return con('info', 'Tus cuentas no cambian.');
  const nombre = esc(c.cuenta.nombre);
  if (c.corto > 0) return con('alert', d.ocultos ? `En ${nombre} no alcanza. ¿Pagaste con otra cuenta?` : `En ${nombre} te faltan <b>${esc(f(c.corto))}</b>. ¿Pagaste con otra cuenta?`, true);
  const queda = d.ocultos ? '' : ` Te quedan <b>${esc(f(c.queda))}</b>.`;
  if (c.sale === r.total) return con('cuentas', `De ${nombre} salen <b>${esc(f(c.sale))}</b>, una sola vez.${queda}`);
  if (c.sale <= 0) return con('cuentas', `De ${nombre} no sale nada más: ya lo habías anotado.${queda}`);
  return con('cuentas', `De ${nombre} salen <b>${esc(f(c.sale))}</b> más. Lo demás ya lo habías anotado.${queda}`);
}

function _pie(r, d, c, soloValor) {
  const n = conMonto(r).length;
  if (soloValor && c.listo) return [{ texto: r.modo !== 'uno' && _aFijos(r).length > 1 ? 'Guardar los valores' : 'Guardar el valor', accion: 'reparto-guardar-valores' }];
  const texto = r.modo === 'uno' || n === 1 ? 'Guardar pago' : n ? `Guardar los ${n} pagos` : 'Guardar';
  const nota = { html: _nota(r, d, c) };
  if (c.listo && c.corto > 0) return [nota, { texto: 'Elegir con qué pagaste', accion: 'anotar-hoja', datos: { hoja: 'cuenta' } }];
  return [nota, { texto, accion: 'reparto-guardar', principal: c.listo }];
}

/**
 * @param {import('./reparto.js').Reparto} r
 * @param {object} a La anotación: su fecha y su cuenta.
 * @param {object} d El contexto de `ui/anotar.js`.
 * @param {ReturnType<typeof import('./reparto.js').cuentasDelReparto>} c
 * @param {{ siempre: (fijoId: string|null) => number, adentro: string[], traia: string }} mas `siempre`: lo que suele
 *   llegar en un fijo; `adentro`: los que quedarían dentro del pago único; `traia`: lo de la factura ya guardada.
 */
export function pantallaDelReparto(r, a, d, c, { siempre, adentro, traia }) {
  const titulo = r.deFactura ? 'Tu factura' : 'Tu pago';
  if (c.repetida) {
    const que = r.deFactura ? 'Esta factura ya está guardada' : 'Este pago ya está guardado';
    return {
      titulo, decir: `${que}.`, cuerpo: htmlAviso(que, `Son ${f(r.total)}${traia ? `, repartidos en ${traia}` : ''}. No ${r.deFactura ? 'la' : 'lo'} sumamos otra vez.`),
      pie: [r.deFactura ? { texto: 'Leer otra', accion: 'anotar-hoja', datos: { hoja: 'archivo' }, principal: false } : { texto: 'Escribir otro', accion: 'anotar-escribir', principal: false }, { texto: 'Volver sin guardar', accion: 'anotar-cerrar' }],
    };
  }
  // Sigue siendo un pago si algo de esa factura ya se pagó (reemplaza lo anotado) o si nada va a Fijos.
  const soloValor = Boolean(a.soloValor) && r.deFactura && !c.reemplaza.size && (r.modo !== 'repartir' || _aFijos(r).length > 0);
  if (!r.modo) return { titulo, decir: `La factura trae ${conArticulos(r.partes)}. ¿Cómo la guardas?`, cuerpo: _elegir(r, soloValor), pie: [] };
  const cuerpo = r.modo === 'uno' ? _uno(r, a, d, c, soloValor) : _repartir(r, a, d, c, siempre, soloValor);
  return {
    titulo, cuerpo: cuerpo + (!c.listo ? '' : soloValor ? _siSeGuardanLosValores(r, adentro) : _siSeGuarda(r, d, c, adentro)), pie: _pie(r, d, c, soloValor),
    decir: c.falta > 0 && r.modo === 'repartir' ? `Falta repartir ${f(c.falta)}.` : `${r.empresa}, ${f(r.total)}.`,
  };
}

// ── LAS HOJAS CHICAS ─────────────────────────────────────────────

const _sugerencia = (campo, valor, texto) => `<button type="button" class="ficha-parte" data-parte="fijos" data-action="reparto-usar" data-campo="${campo}" data-valor="${esc(valor)}"><span>${esc(texto)}</span></button>`;

const _campoMonto = valor => `
    <div class="ano-dato"><label for="reparto-monto">Cuánto fue</label><span class="ano-falta__campo"><span aria-hidden="true">$</span><input type="text" id="reparto-monto" inputmode="numeric" autocomplete="off" data-miles aria-describedby="reparto-error" value="${esc(miles(valor || ''))}" /></span></div>
    <p class="rep-error" id="reparto-error" role="alert"></p>`;

/** Cuánto fue una parte, con lo de siempre y lo que falta a un toque. */
export function hojaValor({ p, siempre, maximo }) {
  const usar = [
    siempre > 0 && siempre !== p.monto && siempre <= maximo ? _sugerencia('monto', siempre, `Lo de siempre: ${f(siempre)}`) : '',
    maximo !== p.monto ? _sugerencia('monto', maximo, `Sumar lo que falta: ${f(maximo)}`) : '',
  ].join('');
  return {
    titulo: p.nombre, cuerpo: `${_campoMonto(p.monto)}${usar ? `<div class="ano-otros">${usar}</div>` : ''}`,
    pie: boton({ texto: 'Listo', accion: 'reparto-dato' }) + enlace({ texto: 'Va a otro pago', accion: 'reparto-hoja', datos: { hoja: 'cual', k: p.k } }),
  };
}

/** Uno que no está en Fijos: cómo se llama y cuánto fue. */
export const hojaNuevo = ({ nombre, monto, destino, sugeridos }) => ({
  titulo: destino === 'gasto' ? 'Solo esta vez' : 'Pago fijo nuevo',
  cuerpo: `
    <div class="ano-dato"><label for="reparto-nombre">Qué es</label><input type="text" id="reparto-nombre" class="ano-dato__texto" maxlength="60" autocomplete="off" value="${esc(nombre)}" /></div>
    ${sugeridos.length ? `<div class="ano-otros">${sugeridos.map(n => _sugerencia('nombre', n, n)).join('')}</div>` : ''}
    ${_campoMonto(monto)}`,
  pie: boton({ texto: 'Listo', accion: 'reparto-dato' }),
});

/** "¿Cuál pagaste?", con lo que no está en Finko abajo. */
export const pieDeCual = `<div class="ano-dias">${boton({ texto: 'Crear pago fijo', accion: 'reparto-hoja', datos: { hoja: 'nuevo' }, principal: false })}${boton({ texto: 'Solo esta vez', accion: 'reparto-hoja', datos: { hoja: 'gasto' }, principal: false })}</div>`;

/** Lo que se ve bajo la foto de una factura que está en varios pagos. */
export const htmlFotoDeVarios = ({ cobro, pagos, este, oculto, hoyISO }) => (pagos.length < 2 ? '' : `
  <section class="rep-foto" tabindex="0" aria-label="Los pagos de esta factura">
  <p class="ano-papel__fila"><span>${esc(cobro.de)}, ${fechaLarga(cobro.fecha, hoyISO)}</span><b>${esc(oculto || f(cobro.total))}</b></p>
  ${htmlServicios(pagos, { este, oculto })}
  <p class="ano-privacidad">Es una sola foto para los ${pagos.length} pagos. Si la cambias o la quitas, cambia en todos.</p>
  </section>`);
