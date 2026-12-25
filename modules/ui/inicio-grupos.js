/**
 * inicio-grupos.js - Inicio en grupos y una cosa a la vez, en el teléfono ([ADR 309](../../docs/DECISIONS/309-inicio-por-grupos.md)).
 *
 * Tres cuadros dicen cuánto hay: Urgente (un pago vencido), Pendientes (lo que
 * tiene fecha o le falta un dato) y Consejos (lo demás). Uno vacío no sale. Debajo va una sola cosa, con la etiqueta de su sección; en Avanzado,
 * la lista del grupo abierto. Lo demás, en "Ver todos".
 *
 * "Ahora no" pasa a la siguiente. Lo urgente y lo pendiente vuelven al otro
 * día y siguen contando; un consejo no vuelve en una semana. Lo que se dejó va
 * en `S.config.cosasDejadas` (`{ clave: día }`).
 *
 * Todo es puro. Una "cosa" es lo que arman `por-resolver.js`, `inicio-cuidado.js`,
 * `consejos.js`, `semana.js` y `atencion-hoy.js`:
 *
 * @typedef {object} Cosa
 * @property {string} clave
 * @property {string} parte       De qué sección es (`infra/partes.js`): su etiqueta y su color.
 * @property {''|'rojo'|'ambar'} [tono] Rojo es solo lo vencido.
 * @property {string} [dibujo]    El logo o el ícono de su categoría, ya en HTML.
 * @property {string} que         La frase, que puede seguir en `pasa`, `cifra` y `luego`.
 * @property {string} [antes]
 * @property {string} [pasa]
 * @property {number} [cifra]
 * @property {string} [luego]
 * @property {number} [monto]
 * @property {boolean} [cerca]    El valor es aproximado.
 * @property {string[]} [lineas]  Un dato por línea.
 * @property {string} [sub]
 * @property {[number, number]} [llevas] Cuánto va y de cuánto.
 * @property {number} [barra]     Cuánto va de su límite, de 0 a 100.
 * @property {string} [tino]      El Tino que la acompaña, ya en HTML.
 * @property {boolean} [porque]   Tiene "Ver por qué".
 * @property {boolean} [iguales]  Ningún botón pesa más que otro.
 * @property {{ texto: string, largo?: string, accion?: string, href?: string, datos?: object, ventana?: boolean, salta?: boolean }[]} botones
 *   El último es el que resuelve. `salta`: la deja para después.
 */

import { icon, sello } from '../infra/icons.js';
import { parte } from '../infra/partes.js';
import { esc, f, htmlEnLineas, traeEnlaceLargo } from '../infra/utils.js';
import { MASCARA } from './inicio-mes.js';

export const GRUPOS = Object.freeze([
  { id: 'urgente', nombre: 'Urgente', icono: 'sello-urgente', para: 'Lo que ya venció.' },
  { id: 'pendientes', nombre: 'Pendientes', icono: 'sello-pendientes', para: 'Lo que toca pronto y los datos que faltan.' },
  { id: 'consejos', nombre: 'Consejos', icono: 'sello-consejos', para: 'Ideas para tu dinero y lo que ha cambiado.' },
]);

/** Un consejo que se deja no vuelve en estos días. */
export const DIAS_SIN_CONSEJO = 7;
/** Las que se ven de una en Avanzado; el resto, en la hoja. */
export const MAX_EN_LISTA = 5;

const _van = (dia, hoyISO) => Math.round((Date.parse(hoyISO) - Date.parse(dia)) / 86_400_000);

/** Lo que se dejó y todavía cuenta, sin lo de hace más de una semana. */
export function dejadasVigentes(dejadas, hoyISO) {
  return Object.fromEntries(Object.entries(dejadas ?? {}).filter(([, dia]) => { const van = _van(dia, hoyISO); return van >= 0 && van < DIAS_SIN_CONSEJO; }));
}

/**
 * Reparte lo de hoy en sus grupos. Lo que se dejó hoy va al final del suyo, en
 * el orden en que se dejó; `quedan` cuenta lo que falta por ver.
 *
 * @param {{ lista: Cosa[], consejos: Cosa[], dejadas?: Record<string, string>|null, hoyISO: string }} datos
 * @returns {{ id: string, nombre: string, icono: string, para: string, cosas: Cosa[], quedan: number }[]} Sin los vacíos.
 */
export function enGrupos({ lista, consejos, dejadas = null, hoyISO }) {
  const vigentes = dejadasVigentes(dejadas, hoyISO);
  const deHoy = Object.keys(vigentes).filter(clave => vigentes[clave] === hoyISO);
  const cosas = {
    urgente: lista.filter(c => c.tono === 'rojo'),
    pendientes: lista.filter(c => c.tono !== 'rojo'),
    consejos: consejos.filter(c => !vigentes[c.clave]),
  };
  return GRUPOS.map((g) => {
    const faltan = cosas[g.id].filter(c => !deHoy.includes(c.clave));
    const luego = cosas[g.id].filter(c => deHoy.includes(c.clave)).sort((a, b) => deHoy.indexOf(a.clave) - deHoy.indexOf(b.clave));
    return { ...g, cosas: [...faltan, ...luego], quedan: faltan.length };
  }).filter(g => g.cosas.length > 0);
}

/** El que está abierto: el que tocó la persona o el primero con algo por ver. Null si ya vio todo. */
export const grupoAbierto = (grupos, elegido) => grupos.find(g => g.id === elegido) ?? grupos.find(g => g.quedan > 0) ?? null;

// ── HTML ─────────────────────────────────────────────────────────

/** El sello de una sección. La copia lleva el de Ajustes, donde está. */
const _sello = id => sello(id === 'copia' ? 'config' : id);

/** De qué sección es: su sello y su nombre. */
export function htmlEtiqueta(id) {
  const p = parte(id);
  return p ? `<span class="etiqueta-parte">${_sello(p.id)}<span>${esc(p.nombre)}</span></span>` : '';
}

/** Ni la cifra ni el día quedan solos en el renglón de abajo. */
const _junto = t => esc(t ?? '').replace(/ (\d)/g, '&nbsp;$1');

/** Un dato suelto va sin punto final; una explicación de varias frases lo conserva. */
const _sinPunto = t => (/\. /.test(t) ? t : t.replace(/\.$/, ''));

/** Con el ojo cerrado, las cifras que van dentro de un texto también se tapan. */
const _tapado = (html, oculto) => (oculto ? html.replace(/\$\s?[\d.]*\d/g, MASCARA) : html);

function _textos(c, oculto) {
  const m = n => (oculto ? MASCARA : f(n));
  const que = _tapado([c.antes, c.que].filter(Boolean).map(_junto).join(' '), oculto);
  const pasa = [_junto(c.pasa), c.cifra !== undefined ? `<span class="res-cifra">${m(c.cifra)}</span>` : '', _junto(c.luego)].filter(Boolean).join(' ');
  const frase = [c.antes, c.que, c.pasa, c.cifra !== undefined ? m(c.cifra) : '', c.luego].filter(Boolean).join(' ');
  const lineas = c.llevas ? [`Llevas ${m(c.llevas[0])} de ${m(c.llevas[1])}`] : c.lineas ?? [c.sub].filter(Boolean);
  return {
    que, pasa, frase: _tapado(frase, oculto),
    datos: _tapado(htmlEnLineas(lineas.map(t => _junto(_sinPunto(t)))), oculto),
    monto: c.monto > 0 ? `${c.cerca && !oculto ? 'Cerca de ' : ''}${m(c.monto)}` : '',
    barra: c.barra > 0 && !oculto ? `<span class="ini-limite__barra" style="--hasta:${c.barra.toFixed(1)}%" aria-hidden="true"></span>` : '',
  };
}

function _boton(b, frase, peso) {
  const clase = `ini-boton res-boton${peso ? ` res-boton--${peso}` : ''}`;
  const nombre = esc(b.largo ?? `${b.texto}. ${frase}`);
  if (b.href) return `<a class="${clase}" href="${esc(b.href)}" aria-label="${nombre}">${esc(b.texto)}</a>`;
  const datos = Object.entries(b.datos ?? {}).map(([k, v]) => ` data-${k}="${esc(v)}"`).join('');
  return `<button type="button" class="${clase}" data-action="${b.accion}"${datos}${b.ventana ? ' aria-haspopup="dialog"' : ''} aria-label="${nombre}">${esc(b.texto)}</button>`;
}

const _PORQUE = '<button type="button" class="gru-porque" data-action="consejo-porque" aria-haspopup="dialog">Ver por qué</button>';

/** "Ahora no" para lo que no trae su propia manera de dejarlo. */
const _conSalida = c => (c.botones.some(b => b.salta) ? c.botones : [{ texto: 'Ahora no', accion: 'cosa-dejar', datos: { clave: c.clave }, salta: true }, ...c.botones]);

/** Una sola cosa: de qué sección es, qué pasa, cuánto y qué se puede hacer. */
export function htmlCosa(c, { oculto }) {
  const t = _textos(c, oculto);
  const botones = _conSalida(c);
  const resuelve = botones.at(-1);
  const [salidas, otros] = [botones.filter(b => b.salta && b !== resuelve), botones.filter(b => !b.salta && b !== resuelve)];
  // Primero lo que resuelve y de último lo que la deja.
  const enOrden = c.iguales ? [...otros, resuelve, ...salidas] : [resuelve, ...otros, ...salidas];
  const peso = b => (c.iguales && !b.salta ? '' : b === resuelve ? 'principal' : 'texto');
  return `
    <article class="gru-cosa${c.tino ? ' gru-cosa--tino' : ''}" data-clave="${esc(c.clave)}" data-parte="${esc(c.parte)}">
      <div class="gru-cosa__cab">${htmlEtiqueta(c.parte)}${c.dibujo ? `<span class="ini-icono" aria-hidden="true">${c.dibujo}</span>` : ''}</div>
      <h3 class="gru-cosa__que${traeEnlaceLargo(t.frase) ? ' res-enlace' : ''}" tabindex="-1">${[t.que, t.pasa].filter(Boolean).join(' ')}</h3>
      ${t.monto ? `<p class="gru-cosa__monto">${t.monto}</p>` : ''}${t.barra}${t.datos ? `<p class="gru-cosa__dato">${t.datos}</p>` : ''}${c.porque ? _PORQUE : ''}
      <div class="gru-cosa__botones">${enOrden.map(b => _boton(b, t.frase, peso(b))).join('')}</div>${c.tino ?? ''}
    </article>`;
}

/** El último botón es el que resuelve; la primera de la lista lo lleva lleno. */
function _pesoEnFila(c, i, primera) {
  if (i === c.botones.length - 1) return primera && !c.iguales ? 'principal' : '';
  return c.iguales ? '' : 'texto';
}

function _fila(c, { oculto, primera }) {
  const t = _textos(c, oculto);
  const fuerte = c.fuerte ? icon('alert') : '';
  const sub = t.datos ? `<p class="res-sub">${t.datos}</p>` : '';
  const monto = t.monto ? `<b class="ini-cifra res-monto">${t.monto.replace('Cerca de ', '<small>Cerca de</small> ')}</b>` : '';
  return `
      <li class="res-fila${c.tono ? ` res-fila--${c.tono}` : ''}${primera ? ' res-fila--primera' : ''}" data-clave="${esc(c.clave)}" data-parte="${esc(c.parte)}">
        ${c.dibujo ? `<span class="ini-icono" aria-hidden="true">${c.dibujo}</span>` : _sello(c.parte)}
        <div class="res-textos">${c.dibujo ? htmlEtiqueta(c.parte) : `<span class="etiqueta-parte">${esc(parte(c.parte)?.nombre ?? '')}</span>`}<p${traeEnlaceLargo(t.frase) ? ' class="res-enlace"' : ''}><b class="res-que">${t.que}</b>${t.pasa ? ` <span class="res-pasa${c.fuerte ? ' res-pasa--fuerte' : ''}">${fuerte}<span>${t.pasa}</span></span>` : ''}</p>${t.barra}${monto ? sub : ''}${c.porque ? _PORQUE : ''}</div>
        <div class="res-pie${c.botones.length > 1 ? ' res-pie--dos' : ''}">${monto || sub}<span class="res-botones">${c.botones.map((b, i) => _boton(b, t.frase, _pesoEnFila(c, i, primera))).join('')}</span></div>
      </li>`;
}

/** Una lista. `alFinal`: el renglón que la cierra. */
function _lista(cosas, { oculto, alFinal = '' }) {
  return `<ul class="res-lista" role="list">${cosas.map((c, i) => _fila(c, { oculto, primera: i === 0 })).join('')}${alFinal ? `<li class="res-final">${alFinal}</li>` : ''}</ul>`;
}

const _ficha = (g, abierto) => `<button type="button" class="gru-ficha" data-grupo="${g.id}" data-action="grupo-abrir" aria-pressed="${g.id === abierto?.id}">${icon(g.icono)}<span class="gru-ficha__nombre">${g.nombre}</span> <b class="gru-ficha__cuantas">${g.cosas.length}</b></button>`;

/**
 * Lo que va debajo de la portada.
 *
 * @param {ReturnType<typeof enGrupos>} grupos
 * @param {{ elegido?: string|null, oculto: boolean, enLista?: boolean, primeraVez?: boolean, calendario?: string }} opciones
 *   `enLista`: el grupo abierto muestra varias (Avanzado). `calendario`: el renglón que va cuando no queda nada por ver.
 */
export function htmlGrupos(grupos, { elegido = null, oculto, enLista = false, primeraVez = false, calendario = '' }) {
  const abierto = grupoAbierto(grupos, elegido);
  const alDia = !grupos.some(g => g.id !== 'consejos');
  const titulo = alDia
    ? `<h2 class="ini-titulo res-al-dia" id="atencion-hoy-titulo"><span class="ini-hecho" aria-hidden="true">${icon('check')}</span>Estás al día</h2>`
    : '<h2 class="sr-only" id="atencion-hoy-titulo">Lo que hay para hoy</h2>';
  const renglon = calendario ? `<ul class="ini-renglones alternan" role="list"><li>${calendario}</li></ul>` : '';
  const fichas = grupos.length ? `<div class="gru-marco"><div class="gru-fichas" role="group" aria-labelledby="atencion-hoy-titulo">${grupos.map(g => _ficha(g, abierto)).join('')}</div></div>` : '';
  if (!abierto) {
    const visto = grupos.length ? `<div class="gru-visto"><h3 class="ini-titulo res-al-dia" tabindex="-1"><span class="ini-hecho" aria-hidden="true">${icon('check')}</span>Por hoy es todo</h3><p>Lo que dejaste sigue arriba, para cuando quieras.</p></div>` : '';
    return `${titulo}${fichas}${visto}${renglon}`;
  }
  const aLaVista = abierto.cosas.slice(0, enLista ? MAX_EN_LISTA : 1);
  const faltan = abierto.cosas.length - aLaVista.length;
  const despues = `Después ${faltan === 1 ? 'sigue 1 más' : `siguen ${faltan} más`}`;
  const todos = faltan > 0
    ? `<button type="button" class="gru-todos" data-action="resolver-todos" data-grupo="${abierto.id}" aria-haspopup="dialog" aria-label="${despues}. Ver todos los de ${abierto.nombre}">${despues}${icon('chevron-right')}</button>` : '';
  return `${titulo}${fichas}
    ${primeraVez ? `<p class="gru-para">${abierto.para}</p>` : ''}${enLista ? _lista(aLaVista, { oculto, alFinal: abierto.id === 'pendientes' && !faltan ? calendario : '' }) : htmlCosa(aLaVista[0], { oculto })}${todos}${alDia ? renglon : ''}`;
}

/** Todo lo de un grupo, en la hoja. `juntos`: cuántos pagos se pueden marcar de una vez. `calendario`: el renglón que cierra Pendientes. */
export function htmlTodos(grupo, { oculto, juntos = 0, calendario = '' }) {
  const cabeza = (titulo, sub) => `<header class="ini-hoja__cabeza"><h2 class="ini-hoja__titulo" id="resolver-titulo" tabindex="-1">${titulo}</h2><p class="ini-hoja__sub">${sub}</p></header>`;
  if (!grupo?.cosas.length) return `${cabeza('Listo', 'No queda nada por ver aquí.')}<div class="ini-hoja__cuerpo"></div>`;
  const lote = juntos > 1 && grupo.cosas.some(c => c.clave.startsWith('pago:'))
    ? '<button type="button" class="ini-boton ini-boton--borde" data-action="inicio-pagar-lote">Marcar varios pagos juntos</button>' : '';
  return `
    ${cabeza(grupo.nombre, grupo.para)}
    <div class="ini-hoja__cuerpo">${_lista(grupo.cosas, { oculto, alFinal: grupo.id === 'pendientes' ? calendario : '' })}${lote}</div>`;
}
