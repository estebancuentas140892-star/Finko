/**
 * inicio-grupos.js - Inicio en grupos y una cosa a la vez, en el teléfono ([ADR 309](../../docs/DECISIONS/309-inicio-por-grupos.md)).
 *
 * Tres cuadros dicen cuánto hay: Urgente (un pago vencido), Pendientes (lo que
 * tiene fecha o le falta un dato) y Consejos (lo demás). Uno vacío no sale.
 * Debajo va una sola cosa, y en Avanzado la siguen las otras del grupo, en
 * renglones. Lo demás, en "Ver todos".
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
 * @property {string} [cuando]    Lo que dice su franja: "Venció hace 2 días". Solo lo que tiene fecha.
 * @property {string} [titulo]    Su nombre solo, cuando la franja ya dice lo demás.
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
 * @property {{ parte: number, de: number }} [porcion] Cuánto es `monto` de lo que sobra, en una barra.
 * @property {string} [tino]      El Tino que la acompaña, ya en HTML.
 * @property {boolean} [porque]   Tiene "Ver por qué".
 * @property {boolean} [iguales]  Ningún botón pesa más que otro.
 * @property {{ texto: string, largo?: string, accion?: string, href?: string, datos?: object, ventana?: boolean, salta?: boolean, hace?: string }[]} botones
 *   El último es el que resuelve. `salta`: la deja para después. `hace`: su
 *   ícono (`boton-*` del sprite), si no es llevar a otra parte.
 */

import { icon, sello } from '../infra/icons.js';
import { parte } from '../infra/partes.js';
import { esc, f, htmlEnLineas, traeEnlaceLargo } from '../infra/utils.js';
import { mayuscula } from '../dominio/compromisos/fijos-textos.js';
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
/** Con más letras entre sus botones, van uno debajo del otro en un celular angosto. */
const LETRAS_JUNTAS = 21;
/** Lo que cabe en el renglón del nombre y el valor, en letras. */
const LETRAS_CON_VALOR = 28;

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

/** De qué sección es. A la vista lo dicen el color y el ícono (ADR 345); el nombre lo dice el lector de pantalla. */
export function htmlEtiqueta(id) {
  const p = parte(id);
  return p ? `<span class="etiqueta-parte sr-only">${esc(p.nombre)}</span>` : '';
}

/** De qué se trata: el logo de la empresa, el ícono de su categoría o, sin ninguno, el sello de su sección. La copia lleva el de Ajustes, donde está. */
const _cuadro = c => (c.dibujo ? `<span class="sello" aria-hidden="true">${c.dibujo}</span>` : sello(c.parte === 'copia' ? 'config' : c.parte));

/** El ícono de su sección, en la esquina del logo. Deudas espera su dibujo: el de hoy es una tarjeta de crédito. */
const _esquina = c => (c.dibujo && parte(c.parte) ? `<span class="gru-logo">${_cuadro(c)}<span class="gru-logo__parte" aria-hidden="true">${icon(c.parte === 'deudas' ? 'trending-down' : `sello-${c.parte}`)}</span></span>` : _cuadro(c));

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
  // En la tarjeta la cifra va aparte y en grande: lo que sigue de ella baja a los datos.
  const titulo = c.titulo ? _junto(c.titulo) : [c.antes, c.que, c.pasa, c.cifra === undefined ? c.luego : ''].filter(Boolean).map(_junto).join(' ');
  const lineas = c.llevas ? [`Llevas ${m(c.llevas[0])} de ${m(c.llevas[1])}`] : c.lineas ?? [c.sub].filter(Boolean);
  const enDatos = l => _tapado(htmlEnLineas(l.map(t => _junto(_sinPunto(t)))), oculto);
  return {
    que, pasa, titulo: _tapado(titulo, oculto), frase: _tapado(frase, oculto),
    datos: enDatos(lineas), datosTarjeta: enDatos([c.cifra !== undefined && c.luego ? mayuscula(c.luego) : '', ...lineas].filter(Boolean)),
    monto: c.monto > 0 ? `${c.cerca && !oculto ? 'Cerca de ' : ''}${m(c.monto)}` : '',
    barra: c.barra > 0 && !oculto ? `<span class="ini-limite__barra" style="--hasta:${c.barra.toFixed(1)}%" aria-hidden="true"></span>` : '',
    // Cuánto pesa el valor en lo que sobra (ADR 358): lo dice también el dato, con la cifra en negrita.
    porcion: c.porcion && !oculto ? `<span class="gru-porcion" style="--parte:${Math.max(4, (c.porcion.parte / c.porcion.de) * 100).toFixed(1)}%" aria-hidden="true"></span>` : '',
  };
}

function _boton(b, frase, peso) {
  const clase = `ini-boton res-boton${peso ? ` res-boton--${peso}` : ''}`;
  const nombre = esc(b.largo ?? `${b.texto}. ${frase}`);
  const texto = `${peso === 'principal' ? icon(`boton-${b.hace ?? 'ir'}`) : ''}${esc(b.texto)}`;
  if (b.href) return `<a class="${clase}" href="${esc(b.href)}"${b.accion ? ` data-action="${b.accion}"` : ''} aria-label="${nombre}">${texto}</a>`;
  // Cada metal dice qué hace el botón (ADR 350): lo que deja como está va en plata; otra opción, en acero.
  const metal = peso || b.salta ? '' : ' data-metal="acero"';
  const datos = Object.entries(b.datos ?? {}).map(([k, v]) => ` data-${k}="${esc(v)}"`).join('');
  return `<button type="button" class="${clase}" data-action="${b.accion}"${metal}${datos}${b.ventana ? ' aria-haspopup="dialog"' : ''} aria-label="${nombre}">${texto}</button>`;
}

const _PORQUE = '<button type="button" class="gru-porque" data-action="consejo-porque" aria-haspopup="dialog">Ver por qué</button>';

/** "Ahora no" para lo que no trae su propia manera de dejarlo. */
const _conSalida = c => (c.botones.some(b => b.salta) ? c.botones : [{ texto: 'Ahora no', accion: 'cosa-dejar', datos: { clave: c.clave }, salta: true }, ...c.botones]);

/** Cuándo toca, encima de la tarjeta: en rojo lo vencido y en ámbar lo demás. */
function _franja(c) {
  if (!c.cuando) return '';
  const grupo = c.tono === 'rojo' ? 'urgente' : 'pendientes';
  return `<p class="gru-franja" data-grupo="${grupo}">${icon(`sello-${grupo}`)}<span>${esc(c.cuando)}</span></p>`;
}

/** El valor en grande, con cuántas letras tiene para que baje de tamaño antes de cortarse. */
function _valor(c, oculto) {
  const n = c.monto > 0 ? c.monto : c.cifra;
  if (n === undefined || n === 0) return '';
  const texto = oculto ? MASCARA : f(n);
  return `<p class="gru-cosa__monto" style="--n:${texto.length}">${c.cerca && !oculto ? '<small>Cerca de</small> ' : ''}${texto}</p>`;
}

/** Una sola cosa: cuándo toca, de qué se trata, cuánto y qué se puede hacer. */
export function htmlCosa(c, { oculto }) {
  const t = _textos(c, oculto);
  const botones = _conSalida(c);
  const resuelve = botones.at(-1);
  const [salidas, otros] = [botones.filter(b => b.salta && b !== resuelve), botones.filter(b => !b.salta && b !== resuelve)];
  // Primero lo que resuelve y de último lo que la deja.
  const enOrden = c.iguales ? [...otros, resuelve, ...salidas] : [resuelve, ...otros, ...salidas];
  // En esmeralda lo que resuelve. Dos respuestas iguales van las dos llenas.
  const peso = b => (!b.salta && (c.iguales || b === resuelve) ? 'principal' : '');
  const valor = _valor(c, oculto);
  // El valor va al lado si el nombre cabe de corrido; si no, debajo y en grande. Una cifra ocupa casi el doble que una letra.
  const alLado = valor && LETRAS_CON_VALOR >= t.titulo.length + 1.7 * f(c.monto > 0 ? c.monto : c.cifra).length;
  const largos = enOrden.slice(0, 2).reduce((n, b) => n + b.texto.length, 0) > LETRAS_JUNTAS;
  return `
    <article class="gru-cosa" data-clave="${esc(c.clave)}" data-parte="${esc(c.parte)}">${_franja(c)}
      <div class="gru-cosa__hoja${c.tino ? ' gru-cosa__hoja--tino' : ''}">
      <div class="gru-cosa__cab">${_esquina(c)}<div class="gru-cosa__nombre">${htmlEtiqueta(c.parte)}<h3 class="gru-cosa__que${traeEnlaceLargo(t.frase) ? ' res-enlace' : ''}" tabindex="-1">${t.titulo}</h3></div>${alLado ? valor : ''}</div>
      ${alLado ? '' : valor}${t.barra}${t.porcion}${t.datosTarjeta ? `<p class="gru-cosa__dato">${t.porcion ? t.datosTarjeta.replace(/\$[\d.]*\d/g, '<b>$&</b>') : t.datosTarjeta}</p>` : ''}${c.porque ? _PORQUE : ''}
      <div class="gru-cosa__botones juntas-en-dos${c.iguales ? ' gru-cosa__botones--iguales' : ''}${largos ? ' gru-cosa__botones--largos' : ''}">${enOrden.map(b => _boton(b, t.frase, peso(b))).join('')}</div>${c.tino ?? ''}
      </div>
    </article>`;
}

/** El último botón es el que resuelve; la primera de la lista lo lleva lleno. El que la deja va sin fondo, si no es el único. */
function _pesoEnFila(c, i, primera) {
  if (c.botones[i].salta) return c.botones.length > 1 ? 'texto' : '';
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
        ${_esquina(c)}
        <div class="res-textos">${htmlEtiqueta(c.parte)}<p${traeEnlaceLargo(t.frase) ? ' class="res-enlace"' : ''}><b class="res-que">${t.que}</b>${t.pasa ? ` <span class="res-pasa${c.fuerte ? ' res-pasa--fuerte' : ''}">${fuerte}<span>${t.pasa}</span></span>` : ''}</p>${t.barra}${monto ? sub : ''}${c.porque ? _PORQUE : ''}</div>
        <div class="res-pie${c.botones.length > 1 ? ' res-pie--dos' : ''}">${monto || sub}<span class="res-botones">${c.botones.map((b, i) => _boton(b, t.frase, _pesoEnFila(c, i, primera))).join('')}</span></div>
      </li>`;
}

/** Una lista. `alFinal`: el renglón que la cierra. `sigue`: la primera de todas ya salió arriba, en su tarjeta. */
function _lista(cosas, { oculto, alFinal = '', sigue = false }) {
  if (!cosas.length && !alFinal) return '';
  return `<ul class="res-lista" role="list">${cosas.map((c, i) => _fila(c, { oculto, primera: i === 0 && !sigue })).join('')}${alFinal ? `<li class="res-final">${alFinal}</li>` : ''}</ul>`;
}

const _ficha = (g, abierto) => `<button type="button" class="cuadro gru-ficha" data-grupo="${g.id}" data-action="grupo-abrir" aria-pressed="${g.id === abierto?.id}">${icon(g.icono)}<span class="cuadro__nombre gru-ficha__nombre">${g.nombre}</span> <b class="cuadro__dato gru-ficha__cuantas">${g.cosas.length}</b></button>`;

/**
 * Lo que va debajo de la portada.
 *
 * @param {ReturnType<typeof enGrupos>} grupos
 * @param {{ elegido?: string|null, oculto: boolean, enLista?: boolean, primeraVez?: boolean, calendario?: string, aviso?: string }} opciones
 *   `enLista`: debajo de la primera van las que siguen (Avanzado). `calendario`: el renglón que va cuando no queda nada por ver.
 *   `aviso`: lo que va encima de los grupos, ya en HTML.
 */
export function htmlGrupos(grupos, { elegido = null, oculto, enLista = false, primeraVez = false, calendario = '', aviso = '' }) {
  const abierto = grupoAbierto(grupos, elegido);
  const alDia = !grupos.some(g => g.id !== 'consejos');
  const titulo = alDia
    ? `<h2 class="ini-titulo res-al-dia" id="atencion-hoy-titulo" tabindex="-1"><span class="ini-hecho" aria-hidden="true">${icon('check')}</span>Estás al día</h2>`
    : '<h2 class="sr-only" id="atencion-hoy-titulo">Lo que hay para hoy</h2>';
  const renglon = calendario ? `<ul class="ini-renglones alternan" role="list"><li>${calendario}</li></ul>` : '';
  const fichas = grupos.length ? `<div class="cuadros gru-marco"><div class="cuadros__fila gru-fichas" role="group" aria-labelledby="atencion-hoy-titulo">${grupos.map(g => _ficha(g, abierto)).join('')}</div></div>` : '';
  if (!abierto) {
    const visto = grupos.length ? `<div class="gru-visto"><h3 class="ini-titulo res-al-dia" tabindex="-1"><span class="ini-hecho" aria-hidden="true">${icon('check')}</span>Por hoy es todo</h3><p>Lo que dejaste sigue arriba, para cuando quieras.</p></div>` : '';
    return `${titulo}${aviso}${fichas}${visto}${renglon}`;
  }
  const aLaVista = abierto.cosas.slice(0, enLista ? MAX_EN_LISTA : 1);
  const faltan = abierto.cosas.length - aLaVista.length;
  const despues = `Después ${faltan === 1 ? 'sigue 1 más' : `siguen ${faltan} más`}`;
  const todos = faltan > 0
    ? `<button type="button" class="gru-todos" data-action="resolver-todos" data-grupo="${abierto.id}" aria-haspopup="dialog" aria-label="${despues}. Ver todos los de ${abierto.nombre}">${despues}${icon('chevron-right')}</button>` : '';
  return `${titulo}${aviso}${fichas}
    ${primeraVez ? `<p class="gru-para">${abierto.para}</p>` : ''}${htmlCosa(aLaVista[0], { oculto })}${enLista ? _lista(aLaVista.slice(1), { oculto, sigue: true, alFinal: abierto.id === 'pendientes' && !faltan ? calendario : '' }) : ''}${todos}${alDia ? renglon : ''}`;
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
