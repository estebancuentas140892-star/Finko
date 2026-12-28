/**
 * mano-vista.js - el HTML de "Llenar a mano" (ADR 288). Todos los formularios
 * se arman con las mismas piezas y en el mismo orden: el valor, el nombre, los
 * datos en fichas, lo que conviene saber y cómo queda. Funciones puras.
 */

import { TARJETA_PREFIJO } from '../core/constants.js';
import { bancoAvatar } from '../infra/bancos.js';
import { icon, iconoCategoria } from '../infra/icons.js';
import { marcaPorNombre } from '../infra/fila-pago.js';
import { tejaMarca } from '../infra/marcas.js';
import { miles } from '../infra/miles.js';
import { parte } from '../infra/partes.js';
import { esc, f } from '../infra/utils.js';
import { boton, htmlFicha } from './anotar-vista.js';
import { CLASES, CON_MAS_DATOS, CON_OTRA_MONEDA, DE_SIEMPRE, FORMULARIOS, GRUPOS, GRUPOS_DEL_APUNTE, GRUPOS_DE_CLASES, claseDe, nombreEnFicha } from './mano-tipos.js';

const _icono = tipo => `<span class="parte-icono" aria-hidden="true">${icon(FORMULARIOS[tipo].icono ?? parte(FORMULARIOS[tipo].parte).icono)}</span>`;
const _LO_TUYO = { transferir: 'lo que pasaste', presto: 'lo que te deben', 'me-pagaron': 'lo que te pagaron' };
const _listo = `<span class="mano-listo casilla casilla--derecha" aria-hidden="true">${icon('check')}</span>`;
const _datos = con => Object.entries(con).map(([k, v]) => ` data-${k}="${esc(v)}"`).join('');

// ── ELEGIR QUÉ ES ────────────────────────────────────────────────

/**
 * "Llenar a mano", en la hoja del +: lo que se sugiere, en grande, y los de
 * siempre.
 * @param {{ sugerido: string, donde: string }} d `donde`: "Estás en Fijos", o ''.
 */
export const htmlLlenarAMano = ({ sugerido, donde }) => `
  <section class="mano-elegir" aria-labelledby="mano-elegir-t">
    <h3 class="ano-titulo" id="mano-elegir-t">Llenar a mano</h3>
    <button type="button" class="mano-sugerido" data-action="mano-abrir" data-tipo="${sugerido}" data-parte="${FORMULARIOS[sugerido].parte}">
      ${_icono(sugerido)}<span class="mano-textos"><b>${FORMULARIOS[sugerido].nombre}</b><span>${esc(donde || FORMULARIOS[sugerido].para)}</span></span>${_listo}
    </button>
    <div class="mano-tejas juntas-en-dos">
      ${DE_SIEMPRE.filter(t => t !== sugerido).slice(0, 4).map(t => `<button type="button" class="mano-teja" data-action="mano-abrir" data-tipo="${t}" data-parte="${FORMULARIOS[t].parte}">${_icono(t)}<b>${nombreEnFicha(t)}</b></button>`).join('')}
    </div>
    <button type="button" class="mano-todas" data-action="mano-abrir" data-tipo="">Ver todas${icon('chevron-right')}</button>
  </section>`;

/** Lo que se dejó a medias: seguir o descartarlo. @param {{ seguir?: string, quitar?: string }} [acciones] */
export const htmlBorrador = (m, texto, { seguir = 'mano-seguir-borrador', quitar = 'mano-quitar-borrador' } = {}) => `
  <div class="mano-borrador">
    <span class="mano-textos"><b>Seguir con ${_LO_TUYO[m.tipo] ?? `tu ${FORMULARIOS[m.tipo].nombre.toLowerCase()}`}</b><span>${esc(texto)}</span></span>
    <button type="button" class="mano-borrador__quitar" data-action="${quitar}" aria-label="Descartar lo que llevabas">${icon('trash')}</button>
    <button type="button" class="mano-borrador__ir" data-action="${seguir}">Seguir</button>
  </div>`;

/**
 * "¿Qué es?": todo lo que se puede llenar. Desde "Apunte rápido", lo que ya
 * se puede apuntar ahí va de último, por los datos que ahí no se piden.
 */
export const htmlTodas = ({ elegido, ofrece, delApunte = false, otraMoneda = true }) => (delApunte ? GRUPOS_DEL_APUNTE : GRUPOS).map(([titulo, tipos]) => [titulo, tipos.filter(ofrece)]).filter(([, tipos]) => tipos.length).map(([titulo, tipos]) => `
  <section class="mano-elegir">
    <h3 class="ano-titulo">${titulo}</h3>
    <div class="mano-tejas juntas-en-dos">${tipos.map(t => `
      <button type="button" class="mano-teja mano-teja--alta" data-action="mano-tipo" data-tipo="${t}" data-parte="${FORMULARIOS[t].parte}" aria-pressed="${t === elegido}">
        <span class="mano-teja__cab">${_icono(t)}${t === elegido ? _listo : ''}</span><b>${nombreEnFicha(t)}</b><span>${(delApunte && (otraMoneda ? CON_OTRA_MONEDA : CON_MAS_DATOS)[t]) || FORMULARIOS[t].para}</span>
      </button>`).join('')}
    </div>
  </section>`).join('') + (delApunte ? `<button type="button" class="mano-todas" data-action="apunte-mensaje">${icon('nota')}Pegar un mensaje del banco</button>` : '');

/** El dibujo de algo que ya existe: el logo de su marca o el de lo que es. */
const _logoDe = (tipo, x) => {
  const marca = marcaPorNombre(x.nombre);
  if (marca) return `<span class="ano-logo" aria-hidden="true">${tejaMarca(marca)}</span>`;
  const { icono } = CLASES.aQuien[x.aQuien] ?? {};
  return `<span class="parte-icono" aria-hidden="true">${icono ? iconoCategoria(icono) : icon(tipo === 'pago-fijo' ? 'agenda' : FORMULARIOS[tipo].icono ?? parte(FORMULARIOS[tipo].parte).icono)}</span>`;
};
const _textosDe = x => `<span class="mano-textos"><b>${esc(x.nombre)}</b><span>${x.sub}</span></span>`;

/** Lo nuevo que se puede crear, por lo que es. @param {string} tipo 'fijos' o 'deudas'. */
export function htmlClases(tipo) {
  const { clases, parte: parteDe } = FORMULARIOS[tipo];
  return GRUPOS_DE_CLASES[clases].map(([rotulo, ids]) => `
    ${rotulo ? `<p class="mano-rotulo">${rotulo}</p>` : ''}
    <div class="mano-tejas mano-tejas--clases juntas-en-dos">${ids.map((id) => {
    const c = CLASES[clases][id];
    return `<button type="button" class="mano-teja" data-action="mano-abrir" data-tipo="${tipo}" data-clase="${id}" data-parte="${parteDe}"><span class="parte-icono" aria-hidden="true">${iconoCategoria(c.icono)}</span><b>${c.nombre}</b>${ids.length === 1 ? icon('chevron-right') : ''}</button>`;
  }).join('')}</div>`).join('');
}

/** Guardar en el fondo o sacar de él. */
export const htmlCaminos = tipo => FORMULARIOS[tipo].caminos.map(c => `
  <button type="button" class="mano-camino" data-action="mano-camino" data-tipo="${c.tipo}">
    <span class="mano-camino__icono" aria-hidden="true">${icon(c.icono)}</span><span class="mano-textos"><b>${c.titulo}</b><span>${c.para}</span></span>${icon('chevron-right')}
  </button>`).join('');

// ── EL VALOR Y EL NOMBRE ─────────────────────────────────────────

export const htmlError = (campo, error) => (error ? `<p class="mano-error" id="mano-error-${campo}" role="alert">${icon('alert')}<span>${error}</span></p>` : '');

/** El ancho de una cifra, en letras: así queda centrada con su $. */
export const anchoDelValor = texto => [...(texto || '0')].reduce((n, c) => n + (c === '.' ? 0.3 : 0.64), 0.04).toFixed(2);

/** Con "Todavía no", se pregunta en futuro (ADR 376 D5). */
const _PREGUNTAS_POR_LLEGAR = { cuanto: '¿Cuánto te va a llegar?', que: '¿De qué es?' };
const _pregunta = (m, dicho, cual) => dicho[cual] ?? (m.porLlegar ? _PREGUNTAS_POR_LLEGAR[cual] : claseDe(m)?.[cual] ?? FORMULARIOS[m.tipo][cual]);

/** @param {{ cuanto?: string, que?: string, alLado?: string, enPapel?: boolean }} [dicho] Lo que aquí se pregunta distinto ("Apunte rápido"). `alLado`: lo que va junto al nombre. `enPapel`: en la factura la pregunta va dentro del campo. */
export const htmlValor = (m, error, dicho = {}) => `
  <label for="mano-monto">${_pregunta(m, dicho, 'cuanto')}</label>
  <span class="mano-valor__campo" style="--n:${anchoDelValor(miles(m.monto ?? ''))};--letras:${miles(m.monto ?? '').length || 1}"><span aria-hidden="true">$</span><input type="text" id="mano-monto" inputmode="numeric" autocomplete="off" data-miles placeholder="${dicho.enPapel ? '¿Cuánto?' : '0'}" value="${esc(m.monto === null ? '' : miles(m.monto) || '0')}"${error ? ' aria-invalid="true" aria-describedby="mano-error-monto"' : ''}></span>
  ${htmlError('monto', error)}`;

const _pista = (m, dicho) => (dicho.enPapel ? dicho.que ?? FORMULARIOS[m.tipo].que : claseDe(m)?.ejemplo && `Ejemplo: ${claseDe(m).ejemplo}`);

export const htmlNombre = (m, error, dicho = {}) => `
  <div class="mano-nombre"${error ? ' data-error' : ''}>
    <label for="mano-nombre">${_pregunta(m, dicho, 'que')}</label>
    <textarea id="mano-nombre" rows="1"${_pista(m, dicho) ? ` placeholder="${_pista(m, dicho)}"` : ''} maxlength="60" autocomplete="off" autocapitalize="sentences"${error ? ' aria-invalid="true" aria-describedby="mano-error-nombre"' : ''}>${esc(m.nombre)}</textarea>${dicho.alLado ?? ''}
    ${htmlError('nombre', error)}
  </div>`;

const _seccion = (titulo, cuerpo, error, campo, otra = '') => `
  <section class="mano-cual" aria-labelledby="mano-${campo}-t"${error ? ' data-error' : ''}>
    <div class="mano-cual__cab"><h3 id="mano-${campo}-t">${titulo}</h3>${otra}</div>
    ${htmlError(campo, error)}
    ${cuerpo}
  </section>`;

/**
 * Elegir entre lo que ya existe. Ya elegido, queda solo ese: tocarlo ofrece
 * los demás.
 * @param {{ id: string, nombre: string, sub: string, aQuien?: string }[]} lista
 */
export function htmlCual(m, lista, error) {
  const elegido = lista.find(x => x.id === m.id);
  const fila = (x, extra, final) => `<button type="button" class="mano-opcion" ${extra}>${_logoDe(m.tipo, x)}${_textosDe(x)}${final}</button>`;
  return _seccion(FORMULARIOS[m.tipo].cual, elegido
    ? fila(elegido, lista.length > 1 ? 'data-action="mano-hoja" data-hoja="cual" aria-haspopup="dialog"' : 'disabled', lista.length > 1 ? icon('chevron-down') : '')
    : `<ul class="mano-lista juntas" role="list">${lista.map(x => `<li>${fila(x, `data-action="mano-poner" data-campo="id" data-valor="${esc(x.id)}"`, icon('chevron-right'))}</li>`).join('')}</ul>`, error, 'cual');
}

/** Los mismos, en la hoja de cambiar cuál. */
export const htmlHojaCual = (m, lista) => `<ul class="mano-lista juntas" role="list">${lista.map(x => `<li><button type="button" class="mano-opcion" data-action="mano-poner" data-campo="id" data-valor="${esc(x.id)}" aria-pressed="${x.id === m.id}">${_logoDe(m.tipo, x)}${_textosDe(x)}${x.id === m.id ? _listo : ''}</button></li>`).join('')}</ul>`;

const _otra = (hoja, texto, dicho) => `<button type="button" class="mano-cual__otra" data-action="mano-hoja" data-hoja="${hoja}" aria-haspopup="dialog" aria-label="${esc(dicho)}">${esc(texto)}</button>`;
const _deUnToque = (campo, lista, elegido) => `<div class="ano-fichas">${lista.map(x => `<button type="button" class="ano-ficha" data-action="mano-poner" data-campo="${campo}" data-valor="${esc(x.id)}" aria-pressed="${x.id === elegido}">${x.html ?? ''}<span>${esc(x.nombre)}</span></button>`).join('')}</div>`;

/** "¿En qué?", de un límite: las categorías que más se usan. @param {{ nombre: string, html: string }[]} categorias */
export const htmlEnQue = (m, categorias, error) => _seccion(FORMULARIOS[m.tipo].cual, _deUnToque('categoria', categorias.map(c => ({ ...c, id: c.nombre })), m.categoria), error, 'cual', _otra('categoria', 'Otra', 'Otra categoría'));

/** "¿Cuál parte?", de un límite de una sola parte. @param {{ id: string, nombre: string }[]} partes `hayMas`: no caben todas. */
export const htmlCualParte = (m, partes, hayMas, error) => _seccion('¿Cuál parte?', _deUnToque('subcategoriaId', partes, m.subcategoriaId), error, 'parte', hayMas ? _otra('parte', 'Otra', 'Otra parte') : '');

const _CADA = [['Mensual', 'Mes'], ['Bimestral', '2 meses'], ['Anual', 'Año']];
/** "¿Cada cuánto se paga?": lo de siempre a un toque. @param {string} otro Cómo se dice, si no es una de esas. */
export const htmlCadaCuanto = (m, otro) => _seccion('¿Cada cuánto se paga?', _deUnToque('cada', _CADA.map(([id, nombre]) => ({ id, nombre })), m.frecuencia), '', 'cada', _otra('cuando', _CADA.some(([id]) => id === m.frecuencia) ? 'Otro' : otro, 'Otra frecuencia'));

const _lado = (hoja, rotulo, c, sinElegir = 'Elige una cuenta') => `
  <button type="button" class="mano-lado${c ? '' : ' mano-lado--falta'}" data-action="mano-hoja" data-hoja="${hoja}" aria-haspopup="dialog">
    ${c ? bancoAvatar(c.banco, c.icono) : `<span class="ano-logo" aria-hidden="true">${icon('cuentas')}</span>`}<span class="mano-textos"><span>${rotulo}</span><b>${c ? esc(c.nombre) : sinElegir}</b></span>${icon('chevron-down')}
  </button>`;

/** "¿Ya te llegó?", de un ingreso (ADR 376). */
export const htmlYaTeLlego = m => _seccion('¿Ya te llegó?', _deUnToque('porLlegar', [{ id: '', nombre: 'Sí' }, { id: '1', nombre: 'Todavía no' }], m.porLlegar ? '1' : ''), '', 'llego');

/** "¿Cuándo piensas pagarlo?", lo que fió la tienda. @param {string} dia "El 28 de enero", o ''. */
export const htmlCuandoPagas = (m, dia) => _seccion('¿Cuándo piensas pagarlo?', `<div class="ano-fichas">
    <button type="button" class="ano-ficha" data-action="mano-poner" data-campo="diaPago" data-valor="" aria-pressed="${!m.diaPago}"><span>Sin fecha</span></button>
    <button type="button" class="ano-ficha" data-action="mano-hoja" data-hoja="dia" aria-haspopup="dialog" aria-pressed="${Boolean(m.diaPago)}">${icon('agenda')}<span>${esc(dia || 'Elegir un día')}</span></button>
  </div>`, '', 'pagas');

/** De qué cuenta sale y a cuál llega. @param {{ sale: object|null, llega: object|null, sinElegir?: string }} cuentas */
export const htmlEntre = ({ sale, llega, sinElegir }, error) => `
  <div class="mano-entre"${error ? ' data-error' : ''}>
    ${_lado('cuenta', 'Sale de', sale)}${_lado('destino', 'Llega a', llega, sinElegir)}
    <button type="button" class="mano-voltear" data-action="mano-voltear" aria-label="Cambiar el orden de las cuentas">${icon('transferencia')}</button>
  </div>${htmlError('cuenta', error)}`;

// ── LOS DATOS ────────────────────────────────────────────────────

export const logoDelBanco = banco => bancoAvatar(banco);

/** La ficha de la cuenta: la suya, la tarjeta, "Con otra cuenta" o la pregunta. */
export function htmlFichaCuenta(m, { cuentas, tarjetas, pregunta }) {
  const id = String(m.cuentaId ?? '');
  const c = cuentas.find(x => x.id === id);
  const t = tarjetas.find(x => TARJETA_PREFIJO + x.id === id);
  const contenido = m.bancoNuevo ? `${bancoAvatar(m.bancoNuevo)}<span>${esc(m.bancoNuevo)}</span>`
    : c ? `${bancoAvatar(c.banco, c.icono)}<span>${esc(c.nombre)}</span>`
      : t ? `${icon('deudas')}<span>${esc(t.descripcion || 'Tarjeta')}</span>`
        : `${icon('cuentas')}<span>${m.cuentaId === '' ? 'Con otra cuenta' : pregunta}</span>`;
  return htmlFicha('cuenta', contenido, { accion: 'mano-hoja' });
}

export const ficha = (hoja, icono, texto, opciones = {}) => htmlFicha(hoja, `${icono ? icon(icono) : ''}<span>${esc(texto)}</span>`, { accion: 'mano-hoja', ...opciones });

/** Dos respuestas cortas, una al lado de la otra ("Lo pago yo" / "Se descuenta solo"). */
export const fichaQueCambia = (campo, icono, texto, valor) => `<button type="button" class="ano-ficha" data-action="mano-poner" data-campo="${campo}" data-valor="${valor}">${icon(icono)}<span>${esc(texto)}</span>${icon('cambia')}</button>`;

/** Lo que ayuda a decidir, en una línea. */
export const htmlDetalle = (html, icono = 'info') => (html ? `<p class="mano-detalle"${icono === 'alert' ? ' data-aviso' : ''}>${icon(icono)}<span>${html}</span></p>` : '');

export const htmlAviso = a => (a ? `
  <section class="mano-aviso" role="status">
    ${icon(a.suave ? 'info' : 'alert')}<div class="mano-textos"><b>${esc(a.titulo)}</b><span>${esc(a.texto)}</span></div>
    ${a.botones.length ? `<div class="mano-aviso__botones">${a.botones.map(b => `<button type="button" data-action="${b.accion}"${_datos(b.datos)}>${esc(b.texto)}</button>`).join('')}</div>` : ''}
  </section>` : '');

const _fila = x => ('puesto' in x
  ? `<button type="button" role="switch" class="mano-fila" data-action="mano-poner" data-campo="${x.campo}" data-valor="${x.puesto ? '' : '1'}" aria-checked="${x.puesto}">${icon(x.icono)}<span class="mano-fila__rotulo">${x.rotulo}</span><span class="mano-switch" aria-hidden="true"></span></button>`
  : `<button type="button" class="mano-fila" data-action="mano-hoja" data-hoja="${x.hoja}" aria-haspopup="dialog">${icon(x.icono)}<span class="mano-fila__rotulo">${x.rotulo}</span><b>${esc(x.valor || 'Agregar')}</b>${icon('chevron-right')}</button>`);

/** "¿Cómo la pagas?": lo que se puede dejar así si no se sabe. */
export const htmlComoLaPagas = (filas, sub, error = '') => `
  <section class="mano-cual" aria-labelledby="mano-como-t"${error ? ' data-error' : ''}>
    <div class="mano-cual__cab"><h3 id="mano-como-t">¿Cómo la pagas?</h3></div><p class="mano-cual__sub">${sub}</p>
    ${htmlError('como', error)}
    <div class="mano-bloque">${filas.map(_fila).join('')}</div>
  </section>`;

/** "Agregar más datos": lo que no hace falta para guardar. */
export function htmlMas(filas, abierto) {
  if (!filas.length) return '';
  const n = filas.filter(x => x.valor || x.puesto).length;
  const texto = n ? `${n === 1 ? 'Un dato agregado' : `${n} datos agregados`}` : 'Agregar más datos';
  return `<div class="mano-mas"${abierto ? ' data-abierto' : ''}>
    <button type="button" class="mano-mas__ver" data-action="mano-mas" aria-expanded="${abierto}">${icon(abierto ? 'chevron-up' : 'chevron-down')}<span>${texto}</span></button>
    ${abierto ? filas.map(_fila).join('') : ''}
  </div>`;
}

/** Cómo queda y el botón. */
export const htmlQueda = queda => (queda ? `<p class="mano-queda" id="mano-queda">${icon(queda.startsWith('¿') ? 'agenda' : queda.endsWith('pasado.') ? 'alert' : 'check-circle')}<span>${queda}</span></p>` : '');
export const htmlPie = (queda, texto) => `
  ${htmlQueda(queda)}
  ${boton({ texto, accion: 'mano-guardar' })}`;

// ── LAS HOJAS CHICAS ─────────────────────────────────────────────

const _MESES = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];
const _LARGOS = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];

/** Para cuándo: un mes, sin pedir el día. @param {{ anio: number, hasta: string|null, hoyISO: string, sin: string }} d */
export const htmlHojaMes = ({ anio, hasta, hoyISO, sin }) => `
  <div class="mano-anio">
    <button type="button" class="ano-ficha" data-action="mano-anio" data-valor="${anio - 1}" aria-label="${anio - 1}"${anio <= Number(hoyISO.slice(0, 4)) ? ' disabled' : ''}>${icon('arrow-left')}</button>
    <b aria-live="polite">${anio}</b>
    <button type="button" class="ano-ficha" data-action="mano-anio" data-valor="${anio + 1}" aria-label="${anio + 1}">${icon('arrow-right')}</button>
  </div>
  <div class="ano-dias ano-dias--cuotas">${_MESES.map((mes, i) => {
    const ym = `${anio}-${String(i + 1).padStart(2, '0')}`;
    return `<button type="button" class="ini-boton" data-action="mano-mes" data-valor="${ym}" aria-pressed="${Boolean(hasta?.startsWith(ym))}" aria-label="${_LARGOS[i]} de ${anio}"${ym <= hoyISO.slice(0, 7) ? ' disabled' : ''}>${mes}</button>`;
  }).join('')}</div>
  <button type="button" class="ano-enlace" data-action="mano-mes" data-valor="">${sin}</button>`;

/** El día del mes en que se paga una deuda. */
export const htmlHojaDia = (elegido, sin) => `
  <div class="fijo-opciones fijo-opciones--dias" role="group" aria-label="Qué día">${Array.from({ length: 31 }, (_, i) => `<button type="button" data-action="mano-poner" data-campo="diaPago" data-valor="${i + 1}" aria-pressed="${i + 1 === elegido}" aria-label="Día ${i + 1}">${i + 1}</button>`).join('')}</div>
  <button type="button" class="ano-enlace" data-action="mano-poner" data-campo="diaPago" data-valor="">${sin}</button>`;

/** El interés, al mes o al año: así viene en el extracto (ADR 376). @param {{ valor: string, alMes: boolean }} d */
export const htmlHojaInteres = ({ valor, alMes }) => `${htmlHojaCasilla({ tipo: 'porcentaje', rotulo: 'El interés', valor })}
  <div class="fijo-opciones" role="group" aria-label="Cada cuánto">${[['mensual', 'Al mes', alMes], ['EA', 'Al año', !alMes]].map(([valorDe, texto, va]) => `<button type="button" data-action="mano-unidad" data-valor="${valorDe}" aria-pressed="${va}">${texto}</button>`).join('')}</div>
  <button type="button" class="ano-enlace" data-action="mano-poner" data-campo="interes" data-valor="0">No me cobran interés</button>`;

/** Lo que Finko oyó, para corregirlo (ADR 338 D8). */
export const htmlHojaDicho = dicho => `
  <div class="ano-dato"><label for="mano-casilla">Finko oyó</label><textarea id="mano-casilla" class="ano-dato__texto apu-dicho__campo" rows="3" maxlength="500" autocomplete="off" autocapitalize="sentences">${esc(dicho)}</textarea></div>`;

/** Una sola casilla: pesos, porcentaje o texto. @param {{ tipo: 'pesos'|'porcentaje'|'texto'|'numero', rotulo: string, valor: any }} d */
export const htmlHojaCasilla = ({ tipo, rotulo, valor }) => `
  <div class="ano-dato"><label for="mano-casilla">${rotulo}</label>${tipo === 'texto'
    ? `<input type="text" id="mano-casilla" class="ano-dato__texto" maxlength="120" autocomplete="off" value="${esc(valor ?? '')}">`
    : `<span class="ano-falta__campo">${tipo === 'pesos' ? '<span aria-hidden="true">$</span>' : ''}<input type="text" id="mano-casilla" inputmode="${['pesos', 'numero'].includes(tipo) ? 'numeric' : 'decimal'}" autocomplete="off"${tipo === 'pesos' ? ' data-miles' : ' placeholder="0"'} value="${esc(tipo === 'pesos' ? miles(valor || '') : valor ?? '')}">${tipo === 'porcentaje' ? '<span aria-hidden="true">%</span>' : ''}</span>`}
  </div>`;

/** Lo que se sabe de cada cosa que ya existe. */
export const subDe = (tipo, x, plata) => (tipo === 'abono' ? `Debes ${esc(plata(x.debe))}.${x.cuota ? ` ${x.aQuien === 'tarjeta' ? 'Mínimo' : 'Cuota'} ${esc(f(x.cuota))}` : ''}`
  : tipo === 'pago-fijo' ? [x.cuando, x.son].filter(Boolean).map(t => `${esc(t)}.`).join(' ')
  : `Te debe ${esc(plata(x.debe))}`);
