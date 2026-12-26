/**
 * reparto-vista.js - el HTML de una factura o un pago con varios servicios
 * (ADR 278 y 312). Recibe el reparto y sus cuentas (`ui/reparto.js`) y
 * devuelve texto escapado; no lee S.
 */

import { icon } from '../infra/icons.js';
import { marcaPorId } from '../infra/marcas.js';
import { iconoDelServicio } from '../infra/servicios-publicos.js';
import { miles } from '../infra/miles.js';
import { esc, f, htmlEnLineas } from '../infra/utils.js';
import { conArticulo, fechaLarga, lista, mayuscula } from '../dominio/compromisos/fijos-textos.js';
import { boton, enlace, htmlAviso, htmlFicha, htmlFichaDeLaFecha, htmlServicios } from './anotar-vista.js';
import { htmlFichaCuenta, htmlPapelFijo } from './fijo-vista.js';
import { conMonto, conArticulos } from './reparto.js';

const _fem = nombre => conArticulo(nombre).startsWith('la ') || /^agua\b/i.test(nombre);
const _teja = (icono, clase = '') => `<span class="rep-servicio${clase}" aria-hidden="true">${icon(icono)}</span>`;
const _suma = partes => partes.reduce((s, p) => s + p.monto, 0);

// ── PIEZAS ───────────────────────────────────────────────────────

const _fichas = (a, d, c) => `
    <div class="ano-fichas">
      ${d.cuentas.length ? htmlFichaCuenta({ cuenta: c.cuenta, porFuera: c.cuentaId === null, accion: 'anotar-hoja' }) : ''}
      ${htmlFichaDeLaFecha(a, { hoyISO: d.hoyISO })}
      ${d.adjunto ? '' : htmlFicha('archivo', `${icon('camara')}<span>Factura</span>`, { flecha: false, contorno: true })}
    </div>`;

/** La factura leída: su empresa, su día y su total, como un papel. */
function _papel(rotulo, r, d, fichas = '') {
  return `
  <section class="ano-tarjeta ano-tarjeta--papel dia-recibo" data-parte="fijos" aria-label="${esc(rotulo)}">
    <div class="ano-tarjeta__cabeza"><span class="sello" aria-hidden="true">${icon('gastos')}</span><span>${esc(rotulo)}</span><button type="button" class="ano-tarjeta__cambiar" data-action="anotar-hoja" data-hoja="foto" aria-haspopup="dialog">${d.esPdf ? 'Ver el PDF' : 'Ver la foto'}</button></div>
    ${htmlPapelFijo({ nombre: r.empresa, marca: marcaPorId(r.marca), fecha: fechaLarga(r.fecha, d.hoyISO), valor: f(r.total) })}${fichas}
  </section>`;
}

/** "Repartiste $153.400 de $191.400", con una parte de la barra por pago. */
function _avance(r, falta) {
  const partes = conMonto(r);
  const dicho = [...partes.map(p => `${p.nombre} ${f(p.monto)}`), ...(falta > 0 ? [`falta repartir ${f(falta)}`] : [])].join(', ');
  return `
  <div class="rep-avance">
    <p><span>Repartiste</span><b>${esc(`${f(_suma(partes))} de ${f(r.total)}`)}</b></p>
    <div class="rep-barra" role="img" aria-label="${esc(dicho)}">${partes.map(p => `<i style="flex-grow:${p.monto / r.total}"></i>`).join('')}${falta > 0 ? `<i class="rep-barra__falta" style="flex-grow:${falta / r.total}"></i>` : ''}</div>
  </div>`;
}

const _queda = p => `Queda ${_fem(p.nombre) ? 'pagada' : 'pagado'}`;

function _como(p, c, siempre) {
  if (c.reemplaza.has(p.fijoId) && p.monto > 0) return `Reemplaza ${f(c.reemplaza.get(p.fijoId))}`;
  if (p.destino === 'gasto') return 'Solo esta vez, en Día a día';
  if (p.destino === 'nuevo') return `Se crea y ${_queda(p).toLowerCase()}`;
  if (!(p.monto > 0)) return siempre ? `Cerca de ${f(siempre)}` : 'Toca si lo pagaste';
  return _queda(p);
}

const _editar = p => `<button type="button" class="rep-valor" data-action="reparto-hoja" data-hoja="valor" data-k="${p.k}" aria-haspopup="dialog" aria-label="${esc(`${p.nombre}, ${f(p.monto)}. Cambiar`)}"><b>${esc(f(p.monto))}</b>${icon('edit')}</button>`;

/** Un servicio de la factura. El que no está en Fijos pregunta si se crea. */
function _deLaFactura(p, c, siempre, soloValor) {
  const elegir = (destino, texto) => `<button type="button" data-action="reparto-destino" data-k="${p.k}" data-destino="${destino}" aria-pressed="${p.destino === destino}">${p.destino === destino ? icon('check') : ''}<span>${texto}</span></button>`;
  return `
      <li class="rep-parte">${_teja(iconoDelServicio(p.nombre))}
        <span class="rep-parte__textos"><b>${esc(p.nombre)}</b><span>${p.destino !== 'fijo' ? 'No está en Fijos' : soloValor ? 'Queda su valor' : esc(_como(p, c, siempre))}</span></span>${_editar(p)}
        ${p.destino === 'fijo' ? '' : `<span class="rep-parte__elegir fijo-opciones fijo-figura" data-reparto="2" role="group" aria-label="${esc(p.nombre)}">${elegir('nuevo', 'Crear pago fijo')}${elegir('gasto', 'Solo esta vez')}</span>`}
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

/** Una casilla que abre algo: su dibujo, qué es y qué pasa. */
const _opcion = ({ accion, datos, icono, titulo, lineas, hoja = false }) => `<button type="button" class="rep-opcion" data-action="${accion}"${Object.entries(datos).map(([k, v]) => ` data-${k}="${v}"`).join('')}${hoja ? ' aria-haspopup="dialog"' : ''}>${_teja(icono)}<span class="rep-parte__textos"><b>${esc(titulo)}</b><span>${htmlEnLineas(lineas.map(esc))}</span></span>${icon('chevron-right')}</button>`;

const _otroPago = falta => `<li>${_opcion({ accion: 'reparto-hoja', datos: { hoja: 'cual' }, icono: 'plus', titulo: 'Otro pago', lineas: [`Para los ${f(falta)} que faltan`], hoja: true })}</li>`;

/** Lo que pasa al guardar: una línea por cosa, en su casilla blanca. */
const _siLoGuardas = (titulo, lineas) => (lineas.length ? `
  <section class="rep-si"><h3 class="ano-titulo">${titulo}</h3>
  <ul role="list">${lineas.map(({ icono, html, aviso }) => `<li${aviso ? ' data-aviso' : ''}>${icon(icono)}<span>${html}</span></li>`).join('')}</ul></section>` : '');

/** Cambiar de idea: de repartida a uno solo, o al revés. */
const _alReves = (r) => {
  const uno = r.modo === 'uno';
  return `<div class="rep-reves">${enlace({ texto: `${uno ? 'Repartir' : 'Guardar'}${r.deFactura ? 'la' : 'lo'} ${uno ? 'entre mis pagos' : 'como un solo pago'}`, accion: 'reparto-modo', datos: { modo: uno ? 'repartir' : 'uno' } })}</div>`;
};

// ── LAS PANTALLAS ────────────────────────────────────────────────

const _CUANTOS = { 2: 'los dos', 3: 'los tres', 4: 'los cuatro', 5: 'los cinco' };

function _comoQuedarian(r) {
  const [hay, nuevos] = [r.partes.filter(p => p.destino === 'fijo'), r.partes.filter(p => p.destino !== 'fijo')];
  return [
    hay.length ? `${mayuscula(conArticulos(hay))} ya ${hay.length > 1 ? 'están' : 'está'}` : '',
    nuevos.length ? `${mayuscula(conArticulos(nuevos))} ${nuevos.length > 1 ? 'los' : 'lo'} puedes crear` : '',
  ].filter(Boolean);
}

/** "¿Cómo la guardas?": se pregunta una sola vez por empresa. */
function _elegir(r, d) {
  return `${_papel('Factura leída', r, d)}
  ${htmlServicios(r.partes)}
  <section class="rep-como" data-parte="fijos"><h3 class="ano-titulo">¿Cómo la guardas?</h3>
  <ul class="rep-partes juntas" role="list">
    <li>${_opcion({ accion: 'reparto-modo', datos: { modo: 'repartir' }, icono: 'analisis', titulo: 'Repartirla entre mis pagos', lineas: _comoQuedarian(r) })}</li>
    <li>${_opcion({ accion: 'reparto-modo', datos: { modo: 'uno' }, icono: 'recurring', titulo: 'Guardarla como un solo pago', lineas: [`Queda como ${r.empresa}, con ${_CUANTOS[r.partes.length] ?? 'todo'} adentro`] })}</li>
  </ul></section>
  ${r.marca ? `<p class="rep-nota">${icon('info')}<span>Finko lo recuerda para tu próxima factura de ${esc(r.empresa)}</span></p>` : ''}`;
}

const _comoLaVezPasada = r => (r.recordado ? ', como la vez pasada' : '');

function _repartir(r, a, d, c, siempre, soloValor) {
  const n = conMonto(r).length;
  const fila = r.deFactura ? _deLaFactura : _paraMarcar;
  const casillas = `<ul class="rep-partes juntas casillas" role="list" data-parte="fijos">${r.partes.map(p => fila(p, c, siempre(p.fijoId), soloValor)).join('')}${c.falta > 0 ? _otroPago(c.falta) : ''}</ul>`;
  if (r.deFactura) {
    return `${_papel(c.falta > 0 ? 'Repartida entre tus pagos' : `Repartida en ${n} pagos${_comoLaVezPasada(r)}`, r, d, c.listo && !soloValor ? _fichas(a, d, c) : '')}
  ${c.falta > 0 ? _avance(r, c.falta) : ''}${casillas}${_alReves(r)}`;
  }
  return `<section class="rep-cuales" data-parte="fijos" aria-label="¿A cuáles corresponde?"><h3 class="ano-titulo">¿A cuáles corresponde?</h3>
  ${_avance(r, c.falta)}${casillas}${c.listo && !soloValor ? _fichas(a, d, c) : ''}
  ${!d.adjunto && c.falta > 0 ? `<div class="rep-partes juntas"><div>${_opcion({ accion: 'anotar-hoja', datos: { hoja: 'archivo' }, icono: 'camara', titulo: 'Leer la factura', lineas: ['Así Finko pone cada valor'], hoja: true })}</div></div>` : ''}
  ${_alReves(r)}</section>`;
}

function _uno(r, a, d, c, soloValor) {
  const fichas = soloValor ? '' : _fichas(a, d, c);
  if (r.deFactura) return `${_papel(`Un solo pago${_comoLaVezPasada(r)}`, r, d, fichas)}${htmlServicios(r.partes)}${_alReves(r)}`;
  return `
  <section class="ano-tarjeta ano-tarjeta--papel dia-recibo" data-parte="fijos" aria-label="Un solo pago">
    <div class="ano-tarjeta__cabeza"><span class="sello" aria-hidden="true">${icon('recurring')}</span><span>Un solo pago</span></div>
    ${htmlPapelFijo({ nombre: r.empresa, marca: marcaPorId(r.marca), fecha: fechaLarga(a.fecha, d.hoyISO), valor: f(r.total) })}${fichas}
  </section>${_alReves(r)}`;
}

const _aFijos = r => conMonto(r).filter(p => p.destino !== 'gasto');

const _pasanAdentro = (r, adentro) => ({ icono: 'info', html: htmlEnLineas([
  `${esc(mayuscula(lista(adentro.map(conArticulo))))} ${adentro.length > 1 ? 'pasan' : 'pasa'} a estar dentro de ${esc(r.empresa)}`, `Así no se ${adentro.length > 1 ? 'suman' : 'suma'} dos veces`,
]) });

/** En el + de Fijos la factura deja sus valores: se paga después, desde cada uno (ADR 298). */
function _siSeGuardanLosValores(r, d, adentro) {
  const sueltos = r.modo === 'uno' ? [] : conMonto(r).filter(p => p.destino === 'gasto');
  const fijos = r.modo === 'uno' ? 1 : _aFijos(r).length;
  const varios = fijos > 1;
  const quedan = sueltos.length > 1 || sueltos[0]?.nombre === 'Otros cobros';
  return _siLoGuardas(varios ? 'Si los guardas' : 'Si lo guardas', [
    ...(r.modo === 'uno' && adentro.length ? [_pasanAdentro(r, adentro)] : []),
    { icono: 'recurring', html: varios ? 'Quedan sus valores en Fijos, sin pagar' : 'Queda su valor en Fijos, sin pagar' },
    { icono: 'check', html: varios ? 'Cuando los pagues, los marcas ahí' : 'Cuando lo pagues, lo marcas ahí' },
    ...(d.adjunto ? [{ icono: 'camara', html: varios ? `La foto se guarda una vez y se ve en los ${fijos} pagos` : 'La foto queda con ese pago' }] : []),
    ...(sueltos.length ? [{ icono: 'info', html: htmlEnLineas([`${esc(mayuscula(conArticulos(sueltos)))} no ${quedan ? 'quedan' : 'queda'} todavía`, `Se ${quedan ? 'anotan' : 'anota'} al pagar`]) }] : []),
  ]);
}

function _siSeGuarda(r, d, c, adentro) {
  const fijos = _aFijos(r);
  const sueltos = conMonto(r).filter(p => p.destino === 'gasto');
  const lineas = [];
  if (r.modo === 'uno') {
    lineas.push(adentro.length ? _pasanAdentro(r, adentro) : { icono: 'recurring', html: htmlEnLineas(['Queda en Fijos', 'No se suma en Día a día']) });
  } else {
    if (d.adjunto && fijos.length > 1) lineas.push({ icono: 'camara', html: `La foto se guarda una vez y se ve en los ${fijos.length} pagos` });
    lineas.push({
      icono: 'recurring',
      html: htmlEnLineas(sueltos.length
        ? [fijos.length ? `${esc(mayuscula(conArticulos(fijos)))} ${fijos.length > 1 ? 'quedan' : 'queda'} en Fijos` : '', `${esc(mayuscula(conArticulos(sueltos)))}, en Día a día`].filter(Boolean)
        : [fijos.length > 1 ? 'Quedan en Fijos' : 'Queda en Fijos', `No se ${fijos.length > 1 ? 'suman' : 'suma'} en Día a día`]),
    });
  }
  if (c.fondo) lineas.push({ icono: 'alert', aviso: true, html: d.ocultos ? 'Este pago usa tu fondo' : htmlEnLineas([`Usa <b>${esc(f(c.fondo.usa))}</b> de tu fondo`, `Quedaría en <b>${esc(f(c.fondo.queda))}</b>`]) });
  if (d.bancoSinAnotar) lineas.push({ icono: 'info', html: htmlEnLineas([`No tienes una cuenta de ${esc(d.bancoSinAnotar)}`, 'Revisa con cuál pagaste']) });
  return _siLoGuardas('Si lo guardas', lineas);
}

/** Lo que va sobre el botón: cómo queda la cuenta o qué falta. */
function _nota(r, d, c) {
  const con = (icono, lineas, alerta = false) => `<p class="rep-nota" role="${alerta ? 'alert' : 'status'}">${icon(icono)}<span>${htmlEnLineas(lineas.filter(Boolean))}</span></p>`;
  if (!c.listo) return con(r.fallo ? 'alert' : 'info', [`${r.fallo ? 'Todavía no: falta' : 'Falta'} repartir <b>${esc(f(c.falta))}</b>`], Boolean(r.fallo));
  if (c.cuentaId === '') return con('info', ['Elige con qué pagaste']);
  if (!c.cuenta) return con('info', ['Tus cuentas no cambian']);
  const nombre = esc(c.cuenta.nombre);
  if (c.corto > 0) return con('alert', [d.ocultos ? `En ${nombre} no alcanza` : `En ${nombre} te faltan <b>${esc(f(c.corto))}</b>`, '¿Pagaste con otra cuenta?'], true);
  const queda = d.ocultos ? '' : `${nombre} queda en <b>${esc(f(c.queda))}</b>`;
  if (c.sale === r.total) return con('check', [queda || `Sale de ${nombre}, una sola vez`]);
  return con('check', [queda, c.sale <= 0 ? 'No sale nada más: ya lo habías anotado' : `Salen <b>${esc(f(c.sale))}</b> más, lo demás ya lo habías anotado`]);
}

function _pie(r, d, c, soloValor) {
  const n = conMonto(r).length;
  const listo = { parte: 'fijos', icono: 'boton-listo' };
  if (soloValor && c.listo) return [{ ...listo, texto: r.modo !== 'uno' && _aFijos(r).length > 1 ? 'Guardar los valores' : 'Guardar el valor', accion: 'reparto-guardar-valores' }];
  const texto = r.modo === 'uno' || n === 1 ? 'Guardar pago' : n ? `Guardar los ${n} pagos` : 'Guardar';
  const nota = { html: _nota(r, d, c) };
  if (c.listo && c.corto > 0) return [nota, { parte: 'fijos', texto: 'Elegir con qué pagaste', accion: 'anotar-hoja', datos: { hoja: 'cuenta' } }];
  return [nota, { ...(c.listo ? listo : { parte: 'fijos' }), texto, accion: 'reparto-guardar', principal: c.listo }];
}

/**
 * @param {import('./reparto.js').Reparto} r
 * @param {object} a La anotación: su fecha y su cuenta.
 * @param {object} d El contexto de `ui/anotar.js`, con `esPdf`: la factura es un archivo.
 * @param {ReturnType<typeof import('./reparto.js').cuentasDelReparto>} c
 * @param {{ siempre: (fijoId: string|null) => number, adentro: string[], traia: string }} mas `siempre`: lo que suele
 *   llegar en un fijo; `adentro`: los que quedarían dentro del pago único; `traia`: lo de la factura ya guardada.
 */
export function pantallaDelReparto(r, a, d, c, { siempre, adentro, traia }) {
  const titulo = r.deFactura ? 'La factura' : 'Tu pago';
  if (c.repetida) {
    const que = r.deFactura ? 'Esta factura ya está guardada' : 'Este pago ya está guardado';
    return {
      titulo, decir: `${que}.`, cuerpo: htmlAviso(que, `Son ${f(r.total)}${traia ? `, repartidos en ${traia}` : ''}. No ${r.deFactura ? 'la' : 'lo'} sumamos otra vez.`),
      pie: [r.deFactura ? { texto: 'Leer otra', accion: 'anotar-hoja', datos: { hoja: 'archivo' }, principal: false } : { texto: 'Escribir otro', accion: 'anotar-escribir', principal: false }, { texto: 'Volver sin guardar', accion: 'anotar-cerrar' }],
    };
  }
  // Sigue siendo un pago si algo de esa factura ya se pagó (reemplaza lo anotado) o si nada va a Fijos.
  const soloValor = Boolean(a.soloValor) && r.deFactura && !c.reemplaza.size && (r.modo !== 'repartir' || _aFijos(r).length > 0);
  if (!r.modo) return { titulo, decir: `La factura trae ${conArticulos(r.partes)}. ¿Cómo la guardas?`, cuerpo: _elegir(r, d), pie: [] };
  const cuerpo = r.modo === 'uno' ? _uno(r, a, d, c, soloValor) : _repartir(r, a, d, c, siempre, soloValor);
  return {
    titulo, cuerpo: cuerpo + (!c.listo ? '' : soloValor ? _siSeGuardanLosValores(r, d, adentro) : _siSeGuarda(r, d, c, adentro)), pie: _pie(r, d, c, soloValor),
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
