/**
 * anotar-vista.js - el HTML de "¿Qué anotamos?" (ADR 275). Funciones puras:
 * `ui/anotar.js` les da los datos y ellas devuelven texto escapado.
 */

import { htmlTinoSol } from '../infra/ilustraciones.js';
import { BANCOS_CO, CARRO_O_MOTO, TARJETA_PREFIJO, iconoDeCategoriaGasto } from '../core/constants.js';
import { bancoAvatar } from '../infra/bancos.js';
import { logoEnElNombre, marcaPorNombre } from '../infra/fila-pago.js';
import { icon, iconoCategoria } from '../infra/icons.js';
import { conQueAlcanza } from '../infra/inicio.js';
import { tejaMarca } from '../infra/marcas.js';
import { miles } from '../infra/miles.js';
import { avisoDeSinTasa, avisoDeTasaVieja, enQueMoneda, lineaDelCobro, queEsLaTrm } from '../infra/cobro-textos.js';
import { textoEnMoneda } from '../infra/monedas.js';
import { parte } from '../infra/partes.js';
import { iconoDelServicio } from '../infra/servicios-publicos.js';
import { diaCorto, esc, f, formateadorFecha } from '../infra/utils.js';
import { primeroLosVehiculos } from '../infra/vehiculo.js';
import { faltaLaTarjeta } from './anotar-datos.js';
import { DONDE_VA, TIPOS, cadaCuanto } from './anotar-tipos.js';
import { datoDeLaCategoria, datoDeLaCuenta, datoDeLaFecha, datoDeLoQueSeRepite, htmlLeido, htmlPapel, htmlPorLlenar, htmlRenglones, recordarRenglones } from './factura-viva.js';

// ── LAS PALABRAS ─────────────────────────────────────────────────

export { diaCorto };

const _hora = (hhmm) => {
  const m = /^(\d{2}):(\d{2})$/.exec(hhmm ?? '');
  return m ? `${Number(m[1]) % 12 || 12}:${m[2]} ${Number(m[1]) < 12 ? 'a. m.' : 'p. m.'}` : '';
};

const _MASCARA = '••••••';
/** Un saldo de la persona: con el ojo cerrado no se dice. */
const _saldo = (n, ocultos) => `<b>${ocultos ? _MASCARA : esc(f(n))}</b>`;

// ── PIEZAS ───────────────────────────────────────────────────────

const _iconoDe = tipo => TIPOS[tipo].icono ?? parte(TIPOS[tipo].parte).icono;
const _icono = tipo => `<span class="parte-icono" aria-hidden="true">${icon(_iconoDe(tipo))}</span>`;

/** Una línea de lo que pasa: ícono y texto (HTML ya escapado). */
const _linea = ({ icono, html, aviso = false }) => `<li class="ano-linea${aviso ? ' ano-linea--aviso' : ''}">${icon(icono)}<span>${html}</span></li>`;

export const htmlLineas = (titulo, lineas) => (lineas.length ? `
  <section class="ano-si">
    ${titulo ? `<h3 class="ano-titulo">${titulo}</h3>` : ''}
    <ul role="list">${lineas.map(_linea).join('')}</ul>
  </section>` : '');

/** Un aviso que pide una decisión: título, texto y, si hace falta, algo más. */
export const htmlAviso = (titulo, texto, extra = '') => `
  <div class="pu-fallo ano-aviso">${icon('alert')}<div><p><b>${esc(titulo)}</b>${esc(texto)}</p>${extra}</div></div>`;

/** Un ingreso o una compra a cuotas en otra moneda: Finko no los calcula, y falta cuánto son en pesos. */
export const avisoDeMoneda = a => (a?.moneda && !a.enMoneda && !(a.monto > 0)
  ? htmlAviso(a.montoOriginal > 0 ? `Son ${textoEnMoneda(a.montoOriginal, a.moneda)}` : 'Está en otra moneda', a.tipo === 'ingreso' ? 'Finko lleva tus cuentas en pesos. Escribe cuánto te llegó en pesos.' : 'Finko lleva tus cuentas en pesos. Escribe cuánto es en pesos.')
  : '');

/** Lo que hay que saber de la tasa con que se calculó: si es vieja, si falta y, en Avanzado, qué es la TRM (ADR 280). */
export function htmlDelValor({ enMoneda: e, tipo, monto }, { nivel }) {
  if (!e || (monto > 0 && !e.estimado)) return '';
  const lineas = [];
  if (e.vieja) lineas.push({ icono: 'sin-internet', html: esc(avisoDeTasaVieja(e.moneda)) });
  if (!e.cot && !e.buscando && tipo === 'fijos') lineas.push({ icono: 'sin-internet', html: esc(avisoDeSinTasa(e.moneda)) });
  const trm = queEsLaTrm(e.cot, nivel);
  if (trm) lineas.push({ icono: 'info', html: trm });
  return htmlLineas('', lineas);
}

/** Una ficha blanca de la tarjeta: abre su hoja. */
export function htmlFicha(hoja, contenido, { nombre = '', flecha = true, contorno = false, accion = 'anotar-hoja' } = {}) {
  return `<button type="button" class="ano-ficha${contorno ? ' ano-ficha--contorno' : ''}" data-action="${accion}" data-hoja="${hoja}" aria-haspopup="dialog"${nombre ? ` aria-label="${esc(nombre)}"` : ''}>${contenido}${flecha ? icon('chevron-down') : ''}</button>`;
}

/** Un botón del pie. */
/** `parte`: el botón lleva el color de ese apartado (ADR 309 D8); sin ella, el verde de Finko. */
export const boton = ({ texto, accion, datos = {}, icono = '', principal = true, id = '', parte = '' }) =>
  `<button type="button" class="ini-boton${parte ? (principal ? ' ini-boton--parte' : ' ini-boton--tono') : principal ? ' ini-boton--dinero' : ' ano-boton-suave'}"${parte ? ` data-parte="${parte}"` : ''} data-action="${accion}"${id ? ` id="${id}"` : ''}${Object.entries(datos).map(([k, v]) => ` data-${k}="${esc(v)}"`).join('')}>${icono ? icon(icono) : ''}<span>${esc(texto)}</span></button>`;

export const enlace = ({ texto, accion, datos = {}, extra = '' }) =>
  `<button type="button" class="ano-enlace" data-action="${accion}"${Object.entries(datos).map(([k, v]) => ` data-${k}="${esc(v)}"`).join('')}${extra}>${esc(texto)}</button>`;

/** "¿Lo pagas cada mes?" (ADR 279). @param {{ elegido: ''|'si'|'no', frase: string }} d `frase`: la diferencia, la primera vez. */
export const htmlCadaMes = ({ elegido, frase }) => `
  <section class="ano-cada" data-parte="fijos" aria-labelledby="ano-cada-t">
    <h3 id="ano-cada-t"><span class="parte-icono" aria-hidden="true">${icon('recurring')}</span><span>¿Lo pagas cada mes?</span></h3>
    ${frase ? `<p>${frase}</p>` : ''}
    <div class="ano-dias">${[['si', 'Sí, cada mes'], ['no', 'No, solo esta vez']].map(([valor, texto]) => `<button type="button" class="ini-boton" data-action="anotar-cada-mes" data-valor="${valor}" aria-pressed="${elegido === valor}">${texto}</button>`).join('')}</div>
  </section>`;

// ── LA CAJA ──────────────────────────────────────────────────────

const _forma = ({ accion, icono, texto, datos = {} }, i) => `<button type="button" class="ano-forma${i ? '' : ' ano-forma--principal'}" data-action="${accion}"${Object.entries(datos).map(([k, v]) => ` data-${k}="${v}"`).join('')}${accion === 'anotar-hoja' ? ' aria-haspopup="dialog"' : ''}>${icon(icono)}<span>${texto}</span></button>`;

/**
 * Con texto, corregirlo; vacía, las otras formas de contarlo.
 * @param {{ texto: boolean, voz: boolean, mano: boolean, formas: import('./anotar-seccion.js').Forma[] }} d `mano`: lo escrito se puede pasar a su formulario.
 */
export function htmlBotonesDeLaCaja({ texto, voz, mano, formas }) {
  return texto
    ? `<button type="button" class="ano-caja__boton" data-action="anotar-borrar">Borrar</button>${mano ? '<button type="button" class="ano-caja__boton" data-action="anotar-formulario">Llenar a mano</button>' : ''}${voz ? `<button type="button" class="ano-caja__micro" data-action="anotar-hablar" aria-label="Hablar">${icon('micro')}</button>` : ''}`
    : `<div class="ano-formas">${formas.map((x, i) => (voz || x.accion !== 'anotar-hablar' ? _forma(x, i) : '')).join('')}</div>`;
}

/** El mensaje pegado, en lugar de la caja. */
export const htmlMensaje = ({ texto, de, completo }) => `
  <div class="ano-caja ano-caja--mensaje">
    <p class="ano-caja__de">${icon('nota')}<b>${de ? `Mensaje de ${esc(de)}` : 'El mensaje'}</b></p>
    <p class="ano-caja__mensaje${completo ? '' : ' ano-caja__mensaje--corto'}" id="anotar-mensaje">${esc(texto)}</p>
    <div class="ano-caja__pie">
      <button type="button" class="ano-caja__boton" data-action="anotar-borrar">Borrar</button>
      <button type="button" class="ano-caja__boton" data-action="anotar-ver-mensaje" aria-expanded="${completo}" aria-controls="anotar-mensaje">${completo ? 'Ver menos' : 'Ver completo'}</button>
    </div>
  </div>`;

/** Las ondas: solo se ven con el micrófono encendido. */
export const htmlOndas = () => '<span class="ano-ondas" aria-hidden="true"><i></i><i></i><i></i><i></i></span>';

/**
 * Hablar: antes de empezar, cómo decirlo o lo que ya se llevaba; después, lo que se va oyendo.
 * @param {{ previo: string, oido: string, oye: boolean, ejemplo: string }} d `oye`: el micrófono está encendido (ADR 338).
 */
export const htmlEscucha = ({ previo, oido, oye, ejemplo }) => `
  ${htmlTinoSol('oreja', { clase: 'oye-tino' })}
  <div class="ano-caja ano-caja--oye">
    <p class="ano-caja__de">${oye ? `${htmlOndas()}<b>Te escucho</b>` : `<b>${previo ? 'Llevas esto' : 'Puedes decir'}</b>`}</p>
    <p class="ano-oido" id="anotar-oido">${oye ? htmlOido([previo, oido].filter(Boolean).join(' ')) : esc(previo || ejemplo)}</p>
  </div>`;

/** Lo oído, con la última palabra más clara: todavía puede cambiar. */
export function htmlOido(texto) {
  if (!texto) return '<span class="ano-oido__ultima">Cuéntame qué pasó.</span>';
  const corte = texto.lastIndexOf(' ') + 1;
  return `${esc(texto.slice(0, corte))}<span class="ano-oido__ultima">${esc(texto.slice(corte))}</span>`;
}

// ── AL ABRIR ─────────────────────────────────────────────────────

const _seguido = (lista, accion) => lista.map(g => `
  <li><button type="button" class="ano-seguido" data-action="${accion}" data-id="${esc(g.id)}">
    ${g.logo}<span class="ano-seguido__nombre">${esc(g.nombre)}</span><b>${esc(f(g.monto))}</b>
  </button></li>`).join('');

/** El logo de la marca del gasto o, si no, el dibujo de su categoría. */
export function logoDelGasto(g, nombre, personalizadas) {
  const marca = marcaPorNombre(nombre);
  return `<span class="ano-logo" aria-hidden="true">${marca ? tejaMarca(marca) : iconoCategoria(iconoDeCategoriaGasto(g.categoria, personalizadas))}</span>`;
}

/** Los gastos que se repiten, listos para un toque. */
export const htmlSeguido = (titulo, lista, partida, accion = 'anotar-seguido') => (lista.length ? `
  <section data-parte="${partida}">
    <h3 class="ano-titulo">${titulo}</h3>
    <ul class="ano-lista juntas" role="list">${_seguido(lista, accion)}</ul>
  </section>` : '');

/** Lo primero que ve quien no ha anotado nada. */
export const htmlPista = () => `<p class="ano-pista">${icon('lightbulb')}<span>Cuéntale a Finko qué pasó, o llénalo a mano.</span></p>`;

// ── LA TARJETA DEL RESULTADO ─────────────────────────────────────

const _cambiar = tipo => (TIPOS[tipo].elegir ? '<button type="button" class="ano-tarjeta__cambiar" data-action="anotar-hoja" data-hoja="parte" aria-haspopup="dialog" aria-label="Cambiar dónde va">Cambiar</button>' : '');

/** El valor: un botón que lo corrige o, si falta, el campo para escribirlo. */
export const htmlValor = (monto, pregunta = '¿Cuánto fue?', hoja = 'monto') => (monto > 0
  ? `<button type="button" class="ano-valor" style="--n:${f(monto).length}" data-action="anotar-hoja" data-hoja="${hoja}" aria-haspopup="dialog" aria-label="${esc(f(monto))}. Cambiar el valor">${esc(f(monto))}</button>`
  : `<div class="ano-falta"><label for="anotar-monto">${pregunta}</label><span class="ano-falta__campo"><span aria-hidden="true">$</span><input type="text" id="anotar-monto" inputmode="numeric" autocomplete="off" data-miles placeholder="0" /></span></div>`);

/** La otra moneda, debajo de los pesos: de dónde salen (ADR 280). */
export const htmlEnMoneda = (e, monto, nivel) => `<p class="moneda-linea">${icon('saldo')}<span>${esc(lineaDelCobro({ ...e, monto }, nivel))}</span></p>`;

/** El valor de lo que se anota; si lo cobran en otra moneda, los pesos en grande y ella debajo. */
export function htmlCuanto(a, { nivel }, pregunta) {
  const e = a.enMoneda;
  if (!e) return htmlValor(a.monto, pregunta);
  const nuevo = a.tipo === 'fijos';
  const valor = a.monto > 0 || !e.buscando
    ? htmlValor(a.monto, nuevo ? '¿Cuánto te cobran en pesos?' : '¿Cuánto te cobraron en pesos?', nuevo ? 'moneda' : 'cobro')
    : `<p class="ano-valor" data-cabe="tarjeta">${esc(textoEnMoneda(e.montoOriginal, e.moneda))}</p>`;
  return `<div class="moneda-cuanto">${e.estimado ? '<p class="moneda-cerca">Cerca de</p>' : ''}${valor}${htmlEnMoneda(e, a.monto, nivel)}</div>`;
}

/** "Poner lo que cobró el banco". */
export const htmlFichaDelCobro = ({ estimado }, accion) => htmlFicha('cobro', `${icon('edit')}<span>${estimado ? 'Poner' : 'Cambiar'} lo que cobró el banco</span>`, { flecha: false, accion });

/** "En dólares" o, si es en pesos, "Me lo cobran en otra moneda". */
export const htmlFichaDeLaMoneda = (moneda, accion) => (moneda
  ? htmlFicha('moneda', `${icon('saldo')}<span>${esc(enQueMoneda(moneda))}</span>`, { accion })
  : htmlFicha('moneda', `${icon('saldo')}<span>Me lo cobran en otra moneda</span>`, { flecha: false, contorno: true, accion }));

export const htmlNombre = (nombre, vacio) => `<button type="button" class="ano-nombre" data-action="anotar-hoja" data-hoja="nombre" aria-haspopup="dialog" aria-label="${esc(nombre || vacio)}. Cambiar el nombre"><span>${logoEnElNombre(marcaPorNombre(nombre))}${esc(nombre || vacio)}</span></button>`;

/** La ficha de la cuenta: su logo y su nombre, la tarjeta o la cuenta por crear. */
export function htmlFichaDeLaCuenta(a, { cuentas, tarjetas, accion }) {
  if (a.bancoNuevo && a.tipo === 'ingreso') return htmlFicha('cuenta', `${bancoAvatar(a.bancoNuevo)}<span>${esc(a.bancoNuevo)}</span>`);
  const id = String(a.cuentaId ?? '');
  const tarjeta = tarjetas.find(t => TARJETA_PREFIJO + t.id === id);
  if (tarjeta) {
    return htmlFicha('cuenta', `${icon('deudas')}<span>${esc(tarjeta.descripcion || 'Tarjeta')}</span>`, { accion })
      + htmlFicha('cuotas', `<span>${a.cuotas > 1 ? `${a.cuotas} cuotas` : 'Una cuota'}</span>`, { accion });
  }
  const c = cuentas.find(x => x.id === id);
  if (c) return htmlFicha('cuenta', `${bancoAvatar(c.banco, c.icono)}<span>${esc(c.nombre)}</span>`, { accion });
  return a.tipo === 'ingreso' || cuentas.length ? htmlFicha('cuenta', `${icon('cuentas')}<span>${a.tipo === 'ingreso' ? '¿A dónde llegó?' : '¿Con qué pagaste?'}</span>`, { accion }) : '';
}

export const htmlFichaDeLaFecha = (a, { hoyISO, accion }) => htmlFicha('fecha', `${icon('agenda')}<span>${esc(diaCorto(a.fecha, hoyISO))}</span>`, { accion });

export const htmlFichaDeLaCategoria = (a, { personalizadas, accion, sinElegir = '¿En qué fue?' }) => htmlFicha('categoria', `${a.categoria ? iconoCategoria(iconoDeCategoriaGasto(a.categoria, personalizadas)) : icon('filtro')}<span>${a.categoria === CARRO_O_MOTO ? '¿Moto o carro?' : esc(a.categoria ?? sinElegir)}</span>`, { accion });

const _ACCION = 'anotar-hoja';
const _TIPO = { gasto: 'Gasto', ingreso: 'Ingreso' };
const _LAPIZ = `<span class="fac__lapiz" aria-hidden="true">${icon('edit')}</span>`;
const _recuerda = recordarRenglones();

/**
 * Lo que lleva la factura de un gasto o de un ingreso (ADR 326).
 * @param {object} d `conFactura`: hay una foto o un PDF. `repite`: cada cuánto llega un ingreso. `hora`: la del papel.
 * @returns {import('./factura-viva.js').Dato[]}
 */
export function datosDeLaFactura(a, d) {
  const gasto = a.tipo === 'gasto';
  const conCuenta = !gasto || d.cuentas.length || d.tarjetas.length;
  return [
    ...(gasto ? [datoDeLaCategoria(a, d.personalizadas)] : []),
    ...(conCuenta ? datoDeLaCuenta(a, { ...d, rotulo: gasto ? 'Pagaste con' : 'Llegó a', falta: gasto ? '¿Con qué pagaste?' : '¿A dónde llegó?' }) : []),
    datoDeLaFecha(a, d.hoyISO, d.hora),
    ...(gasto || a.personaId ? [] : [datoDeLoQueSeRepite(d.repite?.frecuencia)]),
    ...(gasto || d.colilla ? [{ hoja: d.conFactura ? 'foto' : 'archivo', rotulo: d.colilla ? 'Colilla' : 'Factura', valor: d.conFactura ? (d.esPdf ? 'Ver el archivo' : 'Ver la foto') : '', falta: 'Agregar factura', icono: 'camara' }] : []),
    ...(gasto && a.enMoneda && a.monto > 0 ? [{ hoja: 'cobro', rotulo: '', falta: `${a.enMoneda.estimado ? 'Poner' : 'Cambiar'} lo que cobró el banco`, icono: 'edit' }] : []),
  ];
}

/** Los botones de lo que falta, sobre Guardar. */
export const htmlLoQueFalta = (a, d) => htmlPorLlenar(datosDeLaFactura(a, d), { accion: _ACCION });

const _factura = ({ a, d, parte: parteDe, tipo, rotulo = tipo, valor, sinNombre, leido = '' }) => {
  const lista = datosDeLaFactura(a, d);
  return `
  <section class="ano-tarjeta fac" data-parte="${parteDe}" aria-label="${esc(rotulo)}">${htmlPapel({
    tipo,
    cambiar: TIPOS[a.tipo].elegir && !a.personaId ? `<button type="button" class="ano-tarjeta__cambiar" data-action="${_ACCION}" data-hoja="parte" aria-haspopup="dialog" aria-label="${tipo}. Cambiar dónde va">${tipo}${icon('chevron-down')}</button>` : '',
    cuerpo: `
    <div class="fac__que">${htmlNombre(a.nombre, sinNombre)}${_LAPIZ}</div>
    <div class="fac__cuanto">${valor}${_LAPIZ}</div>
    <div>${htmlRenglones(lista, { accion: _ACCION, nuevos: _recuerda(lista, a.texto ?? a.tipo) })}</div>
    ${leido}`,
  })}</section>`;
};

/** La factura de un gasto o de un ingreso contado con palabras. */
export function htmlTarjeta(a, d) {
  const t = TIPOS[a.tipo];
  return _factura({ a, d, parte: a.personaId ? 'personales' : t.parte, tipo: a.personaId ? 'Te pagaron' : _TIPO[a.tipo], rotulo: a.personaId ? 'Te pagaron' : t.rotulo, valor: htmlCuanto(a, d), sinNombre: a.tipo === 'gasto' ? 'Gasto sin nombre' : 'Ingreso sin nombre' });
}

/** La tarjeta de lo que se revisa en su formulario: solo lo que Finko entendió. */
export function htmlTarjetaDeOtro(a) {
  const t = TIPOS[a.tipo];
  const detalles = (t.detalles?.(a) ?? []).filter(Boolean);
  return `
  <section class="ano-tarjeta" data-parte="${t.parte}" aria-label="${t.rotulo}">
    <div class="ano-tarjeta__cabeza">${_icono(a.tipo)}<span>${t.rotulo}</span>${_cambiar(a.tipo)}</div>
    ${a.monto > 0 ? `<p class="ano-valor" data-cabe="tarjeta">${esc(f(a.monto))}</p>` : ''}
    <p class="ano-nombre"><span>${esc(a.nombre || TIPOS[a.tipo].elegir)}</span></p>
    ${detalles.length ? `<p class="ano-tarjeta__detalle">${detalles.map(esc).join('. ')}.</p>` : ''}
  </section>`;
}

/** Varios gastos de una sola vez. */
export function htmlVarios(lista, { cuentas, tarjetas, hoyISO }) {
  const de = a => cuentas.find(c => c.id === a.cuentaId)?.nombre ?? tarjetas.find(t => TARJETA_PREFIJO + t.id === a.cuentaId)?.descripcion ?? (faltaLaTarjeta(a) ? 'Falta la tarjeta' : '');
  const total = lista.reduce((s, a) => s + (a.monto || 0), 0);
  return `
  <ul class="ano-lista juntas" role="list" data-parte="gast">${lista.map((a, i) => `
    <li><button type="button" class="ano-varios" data-action="anotar-abrir-uno" data-n="${i}">
      <span class="parte-icono" aria-hidden="true">${icon('gastos')}</span>
      <span class="ano-varios__textos"><b>${logoEnElNombre(marcaPorNombre(a.nombre))}${esc(a.nombre || 'Gasto sin nombre')}</b><span>${esc([a.enMoneda ? textoEnMoneda(a.montoOriginal, a.moneda) : '', de(a), diaCorto(a.fecha, hoyISO).toLowerCase()].filter(Boolean).join(', '))}</span></span>
      <b class="ano-varios__monto">${esc(a.monto > 0 || !a.moneda ? `${a.enMoneda?.estimado ? 'Cerca de ' : ''}${f(a.monto)}` : 'Sin valor')}</b>${icon('chevron-right')}
    </button></li>`).join('')}
  </ul>
  <p class="ano-suma"><span>Son ${lista.length} gastos</span><b>${lista.some(a => a.enMoneda?.estimado) ? 'Cerca de ' : ''}${esc(f(total))}</b></p>
  ${lista.some(a => a.moneda && !(a.monto > 0)) ? htmlAviso('Hay un cobro en otra moneda', 'Tócalo y escribe cuánto te cobraron en pesos.') : ''}`;
}

// ── LO QUE PASA SI SE GUARDA ─────────────────────────────────────

/**
 * "Si lo guardas", de un gasto. Principiante solo ve la cuenta.
 * @param {{ nivel: string, ocultos: boolean, cuenta: object|null, limite: object|null, libre: number|null, promedio: object|null, cerca?: boolean }} d
 *   `cerca`: el valor es un estimado.
 */
export function htmlSiGuardasElGasto({ nivel, ocultos, cuenta, limite, libre, promedio, cerca = false }) {
  const lineas = [];
  if (cuenta) {
    lineas.push({
      icono: 'cuentas',
      html: ocultos ? 'Tus saldos siguen ocultos.' : nivel === 'avanzado' && libre !== null
        ? `${esc(cuenta.nombre)}: ${cerca ? 'cerca de ' : ''}${_saldo(cuenta.saldo)}. Libre: ${_saldo(libre)}.`
        : `En ${esc(cuenta.nombre)} ${cerca ? 'te quedarían cerca de' : 'te quedan'} ${_saldo(cuenta.saldo)}.`,
    });
  }
  if (nivel !== 'principiante' && limite) {
    const porcentaje = nivel === 'avanzado' ? ` Es el ${limite.porcentaje} %.` : '';
    lineas.push(limite.pasa > 0
      ? { icono: 'alert', aviso: true, html: `Pasas tu límite de ${esc(limite.nombre)} por <b>${esc(f(limite.pasa))}</b>.${porcentaje}` }
      : { icono: 'presupuesto', html: `${esc(limite.nombre)} llega a <b>${esc(f(limite.gastado))}</b>. Tu límite es ${esc(f(limite.limite))}.${porcentaje}` });
  }
  if (nivel === 'avanzado' && promedio) lineas.push({ icono: 'trending-up', html: `Promedio diario: de ${esc(f(promedio.antes))} a <b>${esc(f(promedio.despues))}</b>.` });
  return htmlLineas(cuenta || limite ? 'Si lo guardas' : '', lineas);
}

/** "Así te queda", de un ingreso. */
export function htmlSiGuardasElIngreso({ nivel, ocultos, dinero, repite, proximo }) {
  const { antes, despues } = dinero;
  const lineas = [];
  const sube = `Tu dinero disponible sube a ${_saldo(despues?.total ?? 0, ocultos)}.`;
  if (repite.fijo && repite.frecuencia) lineas.push({ icono: 'check', html: `Es tu ${esc(repite.fijo.descripcion)} de este mes: Finko no lo vuelve a esperar.` });
  else if (repite.frecuencia) lineas.push({ icono: 'recurring', html: `Finko lo espera otra vez en ${esc(proximo)}.` });
  if (!despues) return htmlLineas('Si lo guardas', lineas);
  if (nivel === 'principiante' || !despues.conPagos) {
    lineas.unshift({ icono: 'cuentas', html: sube });
    if (despues.conPagos && antes.minimo < 0 && despues.minimo >= 0) lineas.push({ icono: 'check', html: 'Ya te alcanza para tus pagos de este mes.' });
    else if (despues.conPagos && despues.minimo < 0) lineas.push({ icono: 'agenda', html: `Para tus pagos de este mes te faltan ${_saldo(-despues.minimo, ocultos)}.` });
    return htmlLineas('Si lo guardas', lineas);
  }
  if (nivel === 'avanzado' && antes.total > 0) {
    const subida = Math.round(((despues.total - antes.total) / antes.total) * 100);
    lineas.unshift({ icono: 'cuentas', html: `Disponible: ${_saldo(despues.total, ocultos)}.${ocultos ? '' : ` Es ${subida} % más que hoy.`}` });
    if (despues.guardado > 0 && !ocultos) lineas.push({ icono: 'ahorro', html: `Tu fondo pasa de ser el ${Math.round((antes.guardado / antes.total) * 100)} % al ${Math.round((despues.guardado / despues.total) * 100)} % de lo que tienes.` });
  } else {
    lineas.unshift({ icono: 'cuentas', html: sube });
  }
  const falta = despues.minimo < 0;
  // Lo que falta lo cubre un ingreso que llega antes: no es dinero para gastar.
  const que = falta ? 'Te faltan' : despues.queda < 0 ? `Lo cubre ${conQueAlcanza(despues)}` : 'Puedes gastar';
  return `
  <h3 class="ano-titulo">Así te queda</h3>
  <div class="ano-queda juntas-en-dos">
    <p class="ano-queda__pagos"><span>${icon('agenda')}Para tus pagos</span>${_saldo(despues.pagos, ocultos)}</p>
    <p class="ano-queda__gastar"><span>${icon(falta ? 'alert' : 'check')}${que}</span>${_saldo(falta ? -despues.minimo : Math.abs(despues.queda), ocultos)}</p>
  </div>
  ${htmlLineas('', lineas)}`;
}

// ── LA FACTURA Y LOS OTROS ARCHIVOS ──────────────────────────────

/** Lo que Finko va encontrando mientras lee. */
export const htmlLeyendo = ({ vista }) => `
  <div class="ano-leyendo" data-parte="gast">${vista ? `<img src="${esc(vista)}" alt="Tu archivo" />` : `<span class="ano-leyendo__papel" aria-hidden="true">${icon('gastos')}</span>`}</div>
  <div class="ano-leyendo__barra" role="progressbar" aria-label="Leyendo" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"><i id="anotar-barra"></i></div>
  <p class="ano-leyendo__frase" id="anotar-frase" role="status">Abriendo el archivo</p>`;

export const filaPapel = (rotulo, valor) => `<p class="ano-papel__fila"><span>${rotulo}</span><b>${esc(valor)}</b></p>`;

/**
 * La factura leída: lo que se puede cambiar y, aparte, lo que dice el papel.
 * @param {object} a La anotación.
 * @param {object} d Lo de la tarjeta más `rotulo`, `dudoso` y `compra`.
 */
export function htmlFactura(a, d) {
  const valor = d.dudoso ? `
    <div class="ano-duda">
      <p>${icon('alert')}<b>¿El total es este?</b></p>
      <p class="ano-duda__valor">${esc(f(a.monto))}</p>
      <p>Una cifra no se lee bien en la foto.</p>
      <button type="button" class="ini-boton" data-action="anotar-hoja" data-hoja="monto" aria-haspopup="dialog">Corregir el total</button>
    </div>` : htmlValor(a.monto);
  const { nit, factura } = d.compra ?? {};
  // A quien empieza no se le llena de datos que no necesita: están en la foto.
  const leido = d.nivel === 'principiante' ? [] : [
    ...(factura ? [['Número', factura]] : []), ...(nit ? [['NIT', nit]] : []), ...(d.impuestos ?? []).map(i => [i.nombre, f(i.valor)]),
  ];
  return _factura({ a, d: { ...d, conFactura: true, hora: _hora(d.compra?.hora) }, parte: 'gast', tipo: _TIPO.gasto, rotulo: d.rotulo, valor, sinNombre: 'Compra sin nombre', leido: htmlLeido('Lo que dice tu factura', leido) });
}

/** La colilla de pago leída: un ingreso, con lo que se ganó y lo que se descontó. */
export function htmlColilla(a, d) {
  const { empresa, ganaste, descuentos } = d.colilla;
  const leido = [...(empresa ? [['Empresa', empresa]] : []), ...(ganaste ? [['Ganaste', f(ganaste)]] : []), ...(descuentos ? [['Te descontaron', f(descuentos)]] : [])];
  return _factura({ a, d: { ...d, conFactura: true, esPdf: true }, parte: 'tesoreria', tipo: _TIPO.ingreso, rotulo: 'Colilla leída', valor: htmlValor(a.monto), sinNombre: 'Ingreso sin nombre', leido: htmlLeido('Lo que dice tu colilla', leido) });
}

const _filaMovimiento = (m, marcado) => `
  <li><label class="ano-mov">
    <input type="checkbox" data-anotar-mov="${m.n}"${marcado ? ' checked' : ''} />
    <span class="ano-mov__textos"><b>${esc(m.nombre)}</b><span>${esc([m.dia, m.categoria].filter(Boolean).join(', '))}</span></span>
    <b class="ano-mov__monto">${m.sentido === 'entra' ? '+' : ''}${esc(f(m.monto))}</b>
  </label></li>`;

/**
 * El extracto del banco: lo que falta en Finko, marcado; lo demás, plegado.
 * @param {{ extracto: object, ya: Set<number>, marcados: Set<number>, cuenta: object|null, cuentas: object[], hoyISO: string }} d
 */
export function htmlExtractoLeido({ extracto, ya, marcados, cuenta, cuentas, hoyISO }) {
  const con = m => ({ ...m, dia: diaCorto(m.fecha, hoyISO) });
  const nuevos = extracto.movimientos.filter(m => !ya.has(m.n)).map(con);
  const viejos = extracto.movimientos.filter(m => ya.has(m.n)).map(con);
  const suma = nuevos.filter(m => marcados.has(m.n)).reduce((s, m) => s + (m.sentido === 'entra' ? m.monto : -m.monto), 0);
  const n = nuevos.length;
  return `
  <section class="ano-tarjeta ano-tarjeta--papel" data-parte="movimientos" aria-label="Extracto leído">
    <div class="ano-tarjeta__cabeza"><span class="parte-icono" aria-hidden="true">${icon('saldo')}</span><span>${extracto.banco ? `Extracto de ${esc(extracto.banco)}` : 'Extracto del banco'}</span></div>
    <h3 class="ano-extracto__titulo">${n === 0 ? 'Ya tenías todo' : n === 1 ? 'Un movimiento nuevo' : `${n} movimientos nuevos`}</h3>
    <p class="ano-tarjeta__detalle">Del ${esc(_soloDia(extracto.desde))} al ${esc(_soloDia(extracto.hasta))}.${viejos.length && n ? ` ${viejos.length === 1 ? 'El otro ya lo tenías' : `Los otros ${viejos.length} ya los tenías`}.` : ''}</p>
    ${n ? `<div class="ano-papel"><div class="ano-papel__hoja"><ul role="list">${nuevos.map(m => _filaMovimiento(m, marcados.has(m.n))).join('')}</ul>
      <p class="ano-papel__fila ano-papel__fila--suma"><span>${suma < 0 ? 'Salió' : 'Entró'}</span><b id="anotar-suma">${esc(f(Math.abs(suma)))}</b></p></div></div>` : ''}
    ${cuentas.length && n ? `<div class="ano-fichas">${htmlFicha('cuenta', cuenta ? `${bancoAvatar(cuenta.banco, cuenta.icono)}<span>${esc(cuenta.nombre)}</span>` : `${icon('cuentas')}<span>¿De qué cuenta es?</span>`)}</div>` : ''}
  </section>
  ${extracto.cuadra === false ? htmlAviso('Revisa los valores', 'Algunos no cuadran con los saldos del banco.') : ''}
  ${n ? htmlLineas('Si los agregas', [{ icono: 'cuentas', html: 'El saldo de tu cuenta no cambia: el banco ya lo descontó o lo sumó.' }]) : ''}
  ${viejos.length && n ? `<details class="ano-viejos"><summary>Ver ${viejos.length === 1 ? 'el que ya tenías' : `los ${viejos.length} que ya tenías`}</summary><ul role="list">${viejos.map(m => _filaMovimiento(m, false)).join('')}</ul></details>` : ''}`;
}

const _soloDia = iso => formateadorFecha('es-CO', { day: 'numeric', month: 'long' }).format(new Date(`${iso}T12:00:00`));

// ── LAS HOJAS CHICAS ─────────────────────────────────────────────

export const opcion = ({ accion = 'anotar-poner', campo, valor, html, sub = '', elegida = false }) => `
  <li><button type="button" class="ano-opcion" data-action="${accion}" data-campo="${campo}" data-valor="${esc(valor)}" aria-pressed="${elegida}">
    ${html}${sub ? `<span class="ano-opcion__sub">${sub}</span>` : ''}${elegida ? icon('check') : ''}
  </button></li>`;

export const htmlHojaParte = elegido => `
  <div class="ano-otros">${DONDE_VA.map(([tipo, nombre]) => `
    <button type="button" class="ficha-parte" data-action="anotar-poner" data-campo="tipo" data-valor="${tipo}" data-parte="${TIPOS[tipo].parte}" aria-pressed="${tipo === elegido}">${_icono(tipo)}<span>${nombre}</span>${tipo === elegido ? icon('check') : ''}</button>`).join('')}
  </div>`;

export function htmlHojaCuenta({ cuentas, tarjetas, elegida, ocultos, otra, otraTarjeta = '', accion, porFuera = false }) {
  return `
  <ul class="ano-opciones juntas" role="list">
    ${cuentas.map(c => opcion({ accion, campo: 'cuentaId', valor: c.id, elegida: c.id === elegida, html: `${bancoAvatar(c.banco, c.icono)}<b>${esc(c.nombre)}</b>`, sub: ocultos ? '' : `Tienes ${esc(f(c.saldo ?? 0))}` })).join('')}
    ${tarjetas.map(t => opcion({ accion, campo: 'cuentaId', valor: TARJETA_PREFIJO + t.id, elegida: TARJETA_PREFIJO + t.id === elegida, html: `<span class="ano-logo" aria-hidden="true">${icon('deudas')}</span><b>${esc(t.descripcion || 'Tarjeta')}</b>`, sub: 'Tarjeta de crédito' })).join('')}
    ${otra ? `<li><button type="button" class="ano-opcion" data-action="${otra}"><span class="ano-logo" aria-hidden="true">${icon('plus')}</span><b>Agregar otra cuenta</b></button></li>` : ''}
    ${otraTarjeta ? `<li><button type="button" class="ano-opcion" data-action="${otraTarjeta}"><span class="ano-logo" aria-hidden="true">${icon('plus')}</span><b>Agregar tarjeta de crédito</b></button></li>` : ''}
    ${porFuera ? opcion({ accion, campo: 'cuentaId', valor: '', elegida: elegida === '', html: `<span class="ano-logo" aria-hidden="true">${icon('cuentas')}</span><b>Una que no está en Finko</b>`, sub: 'Tus cuentas no cambian' }) : ''}
  </ul>`;
}

/** Dónde llegó el dinero cuando la cuenta todavía no está en Finko. */
export const htmlHojaBancos = ({ accion, campo = 'bancoNuevo', elegido = '', otro = false } = {}) => `
  <ul class="ano-opciones juntas" role="list">${BANCOS_CO.filter(b => otro || b.id !== 'Otro').map(b => opcion({ accion, campo, valor: b.id, elegida: b.id === elegido, html: `${bancoAvatar(b.id)}<b>${esc(b.id)}</b>` })).join('')}</ul>`;

export const htmlHojaFecha = ({ fecha, hoyISO, ayerISO, calendario, accion = 'anotar-poner' }) => `
  <div class="ano-dias">
    <button type="button" class="ini-boton" data-action="${accion}" data-campo="fecha" data-valor="${hoyISO}" aria-pressed="${fecha === hoyISO}">Hoy</button>
    <button type="button" class="ini-boton" data-action="${accion}" data-campo="fecha" data-valor="${ayerISO}" aria-pressed="${fecha === ayerISO}">Ayer</button>
  </div>
  <h4 class="ano-titulo">Otro día</h4>
  ${calendario}`;

export const htmlHojaCategoria = ({ categorias, elegida, accion = 'anotar-poner' }) => `
  <div class="ano-categorias juntas-en-dos">${primeroLosVehiculos(categorias, elegida).map(c => `
    <button type="button" class="ano-categoria" data-action="${accion}" data-campo="categoria" data-valor="${esc(c.nombre)}" aria-pressed="${c.nombre === elegida}">${iconoCategoria(c.icono)}<span>${esc(c.nombre)}</span></button>`).join('')}
  </div>`;

export function htmlHojaRepite({ elegida, frecuencia, accion }) {
  const opciones = [['', 'Solo esta vez', ''], ['Mensual', 'Cada mes', ''], ['Quincenal', 'Cada quincena', 'El 15 y el último día del mes']];
  if (frecuencia && !opciones.some(([v]) => v === frecuencia)) opciones.push([frecuencia, cadaCuanto(frecuencia), '']);
  return `<ul class="ano-opciones juntas" role="list">${opciones.map(([valor, texto, sub]) => opcion({ accion, campo: 'frecuencia', valor, elegida: valor === elegida, html: `<b>${esc(texto)}</b>`, sub })).join('')}</ul>`;
}

export const htmlHojaCuotas = (elegida, accion = 'anotar-poner') => `
  <div class="ano-dias ano-dias--cuotas">${[1, 2, 3, 6, 12, 18, 24, 36, 48].map(n => `
    <button type="button" class="ini-boton" data-action="${accion}" data-campo="cuotas" data-valor="${n}" aria-pressed="${n === elegida}" aria-label="${n === 1 ? 'Una cuota' : `${n} cuotas`}">${n}</button>`).join('')}
  </div>`;

/** Una sola casilla: el valor o el nombre. */
export const htmlHojaDato = ({ campo, rotulo, valor }) => `
  <div class="ano-dato">
    <label for="anotar-dato">${esc(rotulo)}</label>
    ${campo === 'monto' || campo === 'saldo'
    ? `<span class="ano-falta__campo"><span aria-hidden="true">$</span><input type="text" id="anotar-dato" inputmode="numeric" autocomplete="off" data-miles value="${esc(miles(valor || ''))}" /></span>`
    : `<input type="text" id="anotar-dato" class="ano-dato__texto" maxlength="60" autocomplete="off" value="${esc(valor)}" />`}
  </div>`;

const _archivo = (parteDe, icono, titulo, texto, llega) => `
  <li><button type="button" class="ano-archivo" data-action="anotar-archivo" data-fuente="archivo" data-parte="${parteDe}">
    <span class="parte-icono" aria-hidden="true">${icon(icono)}</span>
    <span class="ano-archivo__textos"><b>${titulo}</b><span>${texto}</span><span class="ano-archivo__llega">Queda en ${llega}</span></span>
    ${icon('chevron-right')}
  </button></li>`;

/** Qué archivos lee Finko y a dónde llega cada uno. */
/** @param {string} soloFactura A dónde llega, si solo se espera la factura de lo que se está anotando. */
export const htmlHojaArchivo = soloFactura => `
  <ul class="ano-lista juntas" role="list">
    ${soloFactura === 'Deudas' ? _archivo('deudas', 'deudas', 'Recibo o factura', 'Una foto guardada o un PDF', 'Deudas') : _archivo('gast', 'gastos', 'Factura o recibo', 'Una foto guardada o un PDF', soloFactura || 'Día a día')}
    ${soloFactura ? '' : _archivo('tesoreria', 'entra', 'Colilla de pago', 'El PDF que te da tu empresa', 'Mis cuentas')}
    ${soloFactura ? '' : _archivo('movimientos', 'saldo', 'Extracto del banco', 'El PDF que descargas del banco', 'Movimientos')}
  </ul>
  <p class="ini-hoja__nota">Antes de guardar, revisas lo que Finko leyó.</p>`;

/** Antes de la primera foto: a dónde va (política de privacidad, 4.6). */
export const htmlHojaAviso = () => `
  <p class="ano-privacidad">Para leer tu factura, Finko envía la foto a un servicio de inteligencia artificial. No la guarda en la nube.</p>
  <p class="ano-privacidad">Si no tienes internet, la lee tu celular y la foto no sale de él.</p>
  <button type="button" class="ano-enlace ano-enlace--izquierda" data-action="abrir-legal" data-doc="politica-de-privacidad">Política de privacidad</button>`;

/** La foto guardada con el gasto. */
export const htmlHojaFoto = ({ vista, nombre }) => (vista
  ? `<img class="ano-foto" src="${esc(vista)}" alt="La factura" />`
  : `<p class="ano-privacidad">${icon('doc')} ${esc(nombre || 'Tu archivo PDF')}</p>`);

export const htmlHojaCompraste = ({ productos, suma, total }) => `
  <ul class="ano-compras" role="list">${productos.map(p => `<li><span>${esc(p.descripcion)}</span><b>${esc(f(p.valor))}</b></li>`).join('')}</ul>
  <p class="ano-suma"><span>${suma === total ? 'Suma el total' : 'Suman'}</span><b>${esc(f(suma))}</b></p>
  <p class="ini-hoja__nota">No tienes que anotar todo. El total del gasto no cambia.</p>`;

/** Los servicios con su valor, sin nada que tocar. `este`: el id del pago desde el que se mira. */
export const htmlServicios = (servicios, { este = '', oculto = '' } = {}) => `
    <ul class="rep-lista" role="list">${servicios.map(s => `<li${este && s.id === este ? ' data-este' : ''}>${icon(iconoDelServicio(s.nombre))}<span>${esc(s.nombre)}${este && s.id === este ? ' · este pago' : ''}</span><b>${esc(oculto || f(s.monto))}</b></li>`).join('')}</ul>`;
