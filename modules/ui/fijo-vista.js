/**
 * fijo-vista.js - el HTML de lo que se abre al tocar un pago fijo en el
 * teléfono (ADR 277): su detalle, cuánto llegó, el aviso del fondo, con qué
 * se pagó, cuándo se paga y cómo es. Recibe los datos listos; no lee S. Lo
 * que hace cada botón: `recibo-fijo.js`.
 */

import { diaQueSeDice, seCumple } from '../infra/arriendo.js';
import { bancoAvatar } from '../infra/bancos.js';
import { logoEnElNombre, marcaDePago } from '../infra/fila-pago.js';
import { icon } from '../infra/icons.js';
import { miles } from '../infra/miles.js';
import { esFijoEnOtraMoneda } from '../infra/monedas.js';
import { parte } from '../infra/partes.js';
import { SALDO_MASCARA } from '../infra/render.js';
import { esc, f, htmlEnLineas } from '../infra/utils.js';
import { cadaCuanto, cuandoSePaga, cuandoToca, diaDelMes, diaSemana, fechaLarga, mayuscula, mesDe, mesesEnPalabras, nombreDelFijo, textoCambia } from '../dominio/compromisos/fijos-textos.js';
import { MESES_DE, cambiaElValor, mesMas } from '../dominio/compromisos/logic/fijos-mes.js';
import { boton, enlace, filaPapel, htmlFicha, htmlFichaDeLaMoneda, htmlServicios } from './anotar-vista.js';

const _plata = (n, oculto) => (oculto ? SALDO_MASCARA : f(n));

// ── EL DETALLE ───────────────────────────────────────────────────

/** El día arriba del papel: "Sábado 26" este mes, "20 de enero" en otro. */
function _dia(s, hoyISO) {
  if (!s.fecha) return s.estado === 'pausado' ? 'Sin fecha por ahora' : 'Sin día de pago';
  return s.fecha.slice(0, 7) === hoyISO.slice(0, 7) ? mayuscula(`${diaSemana(s.fecha)} ${diaDelMes(s.fecha)}`) : fechaLarga(s.fecha, hoyISO);
}

function _estado(s, hoyISO, momento) {
  const con = (dibujo, texto) => `<span>${icon(dibujo)}${texto}</span>`;
  if (s.estado === 'pagado') return con('check', 'Pagado');
  if (s.estado === 'termino') return con('check', 'Terminado');
  if (s.estado === 'pausado') return con('pausa', 'En pausa');
  if (s.estado === 'no-toca') return `<span>${momento === 'ahora' ? 'Este mes no toca' : 'Ese mes no toca'}</span>`;
  if (s.estado === 'vencido') return con('alert', 'Vencido');
  return `<span>${cuandoToca(s.fecha, hoyISO)}</span>`;
}

/** La hoja de calendario con el nombre y el valor. */
export function htmlPapelFijo({ nombre, marca = null, fecha, estado = '', valor, cerca = false, clase = '', debajo = '' }) {
  return `
      <div class="fijo-papel${clase}">
        <p class="fijo-papel__fecha"><span>${esc(fecha)}</span>${estado}</p>
        <div class="fijo-papel__cuerpo">
          <p class="fijo-papel__nombre">${logoEnElNombre(marca)}${esc(nombre)}</p>
          ${cerca ? '<p>Cerca de</p>' : ''}
          <p class="fijo-papel__valor dia-cifra" style="--n:${valor.length}">${esc(valor)}</p>${debajo}
        </div>
      </div>`;
}

const _fija = contenido => `<span class="ano-ficha">${contenido}</span>`;

/** La cuenta de un pago, para tocarla y cambiarla. */
export function htmlFichaCuenta({ cuenta, partes = 1, porFuera, accion = 'fijo-hoja' }) {
  if (partes > 1) return _fija(`${icon('cuentas')}<span>${partes} cuentas</span>`);
  const contenido = cuenta ? `${bancoAvatar(cuenta.banco, cuenta.icono)}<span>${esc(cuenta.nombre)}</span>` : `${icon('cuentas')}<span>${porFuera ? 'Con otra cuenta' : '¿Con qué lo pagas?'}</span>`;
  return htmlFicha('cuenta', contenido, { accion });
}

/**
 * @param {object} d
 * @param {object} d.c El fijo.
 * @param {ReturnType<typeof import('../dominio/compromisos/logic/fijos-mes.js').situacionDelPago>} d.s
 * @param {string} d.valor El valor listo para leer.
 * @param {boolean} d.cerca Es un estimado.
 * @param {string} d.debajo Lo que lo explica (HTML).
 * @param {boolean} d.basico Principiante: solo la cuenta y la fecha.
 */
export function htmlFijo({ c, s, valor, cerca = false, debajo = '', oculto, hoyISO, momento, cuenta, hayCuentas, basico, proximo, corregible }) {
  const compra = Number(c.cuotasTotal) > 0;
  const pagado = Boolean(s.pago);
  const fichas = [
    hayCuentas || cuenta ? htmlFichaCuenta({ cuenta, partes: s.pago?.partes, porFuera: pagado }) : '',
    htmlFicha('cuando', `${icon('agenda')}<span>${esc(cuandoSePaga(c, proximo))}</span>`, { accion: 'fijo-hoja' }),
  ];
  if (esFijoEnOtraMoneda(c)) fichas.push(htmlFichaDeLaMoneda(c.moneda, 'fijo-hoja'));
  else if (c.categoria === 'Arriendo' && !compra) fichas.push(htmlFicha('contrato', `${icon('home')}<span>${esc(_textoContrato(c))}</span>`, { accion: 'fijo-hoja' }));
  if (!basico) {
    if (!compra) fichas.push(htmlFicha('como', `${icon(c.debitoAutomatico ? 'recurring' : 'personales')}<span>${c.debitoAutomatico ? 'Se descuenta solo' : 'Lo pago yo'}</span>`, { accion: 'fijo-hoja' }));
    if (!compra && cambiaElValor(c)) fichas.push(htmlFicha('como', `${icon('cambia')}<span>${textoCambia(c)}</span>`, { accion: 'fijo-hoja' }));
    if (s.pago?.adjuntoId) fichas.push(htmlFicha('foto', `${icon('check')}<span>Con factura</span>`, { flecha: false, accion: 'fijo-hoja' }));
    else if (['pagado', 'falta', 'vencido'].includes(s.estado) && corregible) fichas.push(htmlFicha('factura', `${icon('camara')}<span>Factura</span>`, { flecha: false, contorno: true, accion: 'fijo-hoja' }));
  }
  const clase = s.estado === 'vencido' ? ' fijo-papel--vencido' : s.estado === 'pausado' ? ' fijo-papel--pausa' : '';
  return `
    <section class="ano-tarjeta dia-recibo fijo-ficha" data-parte="fijos" aria-label="${compra ? 'Compra a cuotas' : 'Pago fijo'}">
      <div class="ano-tarjeta__cabeza"><span class="parte-icono" aria-hidden="true">${icon('recurring')}</span><span>${compra ? 'Compra a cuotas' : 'Pago fijo'}</span><button type="button" class="ano-tarjeta__cambiar" data-action="fijo-hoja" data-hoja="corregir" aria-haspopup="dialog" aria-label="Corregir el valor o el nombre">Corregir</button></div>
      ${htmlPapelFijo({ nombre: nombreDelFijo(c), marca: marcaDePago(c), fecha: _dia(s, hoyISO), estado: _estado(s, hoyISO, momento), valor, cerca: cerca && !oculto, clase, debajo })}
      <div class="ano-fichas">${fichas.join('')}</div>
    </section>`;
}

const _aparte = (titulo, cuerpo) => `<section class="fijo-aparte">${titulo ? `<h3>${esc(titulo)}</h3>` : ''}${cuerpo}</section>`;

/** Un pago con varios servicios: cuánto fue cada uno. */
export const htmlLoQueTrae = (servicios, oculto) => _aparte('Lo que trae', htmlServicios(servicios, { oculto: oculto ? SALDO_MASCARA : '' }));

/** Lo que cobraron en otra moneda y a cómo (ADR 280). @param {[string, string][]} filas */
export const htmlComoSeCobro = (filas, nota) => _aparte('Cómo se cobró', `<div class="moneda-cobro">${filas.map(([rotulo, valor]) => filaPapel(esc(rotulo), valor)).join('')}</div><p>${esc(nota)}</p>`);

/** "USD 10 cada vez", para cambiarlo. */
export const htmlCadaVez = ({ cuanto, pesos }) => `
      <button type="button" class="fijo-como" data-action="fijo-hoja" data-hoja="moneda" aria-haspopup="dialog">${icon('saldo')}<span class="fijo-como__textos"><b>${esc(cuanto)} cada vez</b>${pesos ? `<span>Cerca de ${esc(f(pesos))}</span>` : ''}</span>${icon('edit')}</button>`;

/** De dónde sale el dinero, si el pago usa el fondo. */
export const htmlDeDondeSale = ({ libre, usa }, oculto) => _aparte('De dónde sale', `
      ${libre > 0 ? `<p class="fijo-linea">${icon('home')}<span>De lo libre</span><b>${esc(_plata(libre, oculto))}</b></p>` : ''}
      <p class="fijo-linea">${icon(parte('fondo').icono)}<span>De tu fondo</span><b>${esc(_plata(usa, oculto))}</b></p>`);

const _TRES = { 2: 'Los últimos dos pagos', 3: 'Los últimos tres pagos' };

/** Lo que ha llegado en uno que cambia, y el promedio. */
export function htmlUltimos(pagos, promedio, oculto) {
  const tres = pagos.slice(-3);
  const meses = new Set(tres.map(p => (p.vence ?? p.fecha).slice(0, 7)));
  return _aparte(_TRES[tres.length], `
      <ul class="fijo-meses" role="list">${tres.map(p => `<li><span>${meses.size === tres.length ? mayuscula(mesDe(p.vence ?? p.fecha)) : `${diaDelMes(p.fecha)} de ${mesDe(p.fecha)}`}</span><b>${esc(_plata(p.monto, oculto))}</b></li>`).join('')}</ul>
      <p>En promedio, <b>${esc(_plata(promedio, oculto))}</b> cada vez.</p>`);
}

/** En qué cuota va la compra. */
export function htmlCuotas({ c, cuota, hechas, monto, pagado, oculto, hoyISO }) {
  const quedan = cuota.total - hechas;
  const total = `Terminaste. Pagaste ${cuota.total} cuotas, <b>${esc(_plata(pagado, oculto))}</b> en total. Ya no vuelve.`;
  const falta = `${quedan === 1 ? 'Te queda' : 'Te quedan'} <b>${quedan === 1 ? '1 cuota' : `${quedan} cuotas`}</b>, ${esc(_plata(quedan * monto, oculto))}. La última es el ${fechaLarga(c.fechaFin, hoyISO)}.`;
  return _aparte(`Cuota ${cuota.n} de ${cuota.total}`, `
      <div class="fijo-cuotas" aria-hidden="true">${Array.from({ length: cuota.total }, (_, i) => `<i${i < hechas ? ' data-lista' : ''}></i>`).join('')}</div>
      <p>${quedan > 0 ? falta : total}</p>`);
}

/** Los meses del año en que toca uno que no es de cada mes. */
export const htmlMeses = ({ c, meses, vuelve, hoyISO }) => _aparte(cadaCuanto(c), `
      <div class="fijo-anio" aria-hidden="true">${[...'EFMAMJJASOND'].map((letra, i) => `<i${meses.includes(i) ? ' data-toca' : ''}>${letra}</i>`).join('')}</div>
      <p>${vuelve ? `Vuelve el <b>${fechaLarga(vuelve, hoyISO)}</b>. ` : `Toca en ${mesesEnPalabras(meses)}. `}En los meses que no toca, no se suma.</p>`);

export const htmlNota = (texto, extra = '') => _aparte('', `<p>${texto}</p>${extra}`);

// ── PAGAR ────────────────────────────────────────────────────────

/** Cuánto llegó en uno que cambia. */
export const htmlCuantoLlego = ({ mes, valor, anterior, leer }) => ({
  cuerpo: `
    <div class="dia-dato"><label for="fijo-monto">Cuánto llegó ${mes}</label><span class="dia-dato__valor"><span aria-hidden="true">$</span><input type="text" id="fijo-monto" inputmode="numeric" autocomplete="off" data-miles placeholder="0" value="${esc(miles(valor || ''))}"></span></div>
    ${leer ? `<button type="button" class="ini-boton fijo-leer" data-action="fijo-leer" aria-haspopup="dialog">${icon('camara')}<span>Leer la factura</span></button>` : ''}
    ${anterior ? boton({ texto: `Igual que en ${anterior.mes}: ${f(anterior.monto)}`, accion: 'fijo-igual', datos: { monto: anterior.monto }, principal: false }) : ''}`,
  pie: boton({ texto: 'Ya lo pagué', accion: 'fijo-llego-pagado' }) + enlace({ texto: 'Guardar el valor y pagar después', accion: 'fijo-llego-despues' }),
});

/** El pago se lleva algo del fondo: se dice antes. */
export const htmlUsaElFondo = ({ usa, queda }, oculto) => ({
  cuerpo: `
    <div class="cifras-piezas">
      <div class="cifra-pieza"><span class="cifra-pieza__icono cifra-pieza__icono--oro" aria-hidden="true">${icon('sello-fondo')}</span><p><span>Sale de tu fondo</span> <b>${esc(_plata(usa, oculto))}</b></p></div>
      <div class="cifra-pieza"><span class="cifra-pieza__icono" aria-hidden="true">${icon('sello-fondo')}</span><p><span>Te queda en tu fondo</span> <b>${esc(_plata(queda, oculto))}</b></p>${oculto ? '' : `
        <span class="cifra-pieza__barra" aria-hidden="true">${queda > 0 ? `<i style="flex-grow:${queda}"></i>` : ''}<i class="usado" style="flex-grow:${usa}"></i></span>`}</div>
    </div>`,
  pie: `<div class="ano-dias">${boton({ texto: 'Con otra cuenta', accion: 'fijo-otra', datos: { metal: 'acero' }, principal: false })}${boton({ texto: 'Sí, ya lo pagué', accion: 'fijo-si', icono: 'check' })}</div>`,
});

const _cuenta = ({ id, dibujo, nombre, sub, elegida = false }) => `
    <li><button type="button" class="ano-opcion" data-action="fijo-con" data-cuenta="${esc(id)}" aria-pressed="${elegida}">${dibujo}<b>${esc(nombre)}</b>${sub ? `<span class="ano-opcion__sub">${esc(sub)}</span>` : ''}${icon(elegida ? 'check' : 'chevron-right')}</button></li>`;

/** Con qué se pagó. La que no alcanza lo dice y no se puede elegir. */
export function htmlConQue({ cuentas, monto, oculto, varias, volver }) {
  const alcanzan = cuentas.filter(c => (Number(c.saldo) || 0) >= monto);
  const cortas = cuentas.filter(c => !alcanzan.includes(c));
  return {
    cuerpo: `
    <ul class="ano-opciones juntas" role="list">
    ${alcanzan.map(c => _cuenta({ id: c.id, dibujo: bancoAvatar(c.banco, c.icono), nombre: c.nombre, sub: oculto ? '' : `Tienes ${f(c.saldo)}` })).join('')}
    ${varias ? `<li><button type="button" class="ano-opcion" data-action="fijo-repartir"><span class="ano-logo" aria-hidden="true">${icon('cuentas')}</span><b>Entre varias cuentas</b><span class="ano-opcion__sub">Una puso una parte y otra el resto</span>${icon('chevron-right')}</button></li>` : ''}
    ${_cuenta({ id: '', dibujo: `<span class="ano-logo" aria-hidden="true">${icon('cuentas')}</span>`, nombre: 'Una que no está en Finko', sub: 'Queda pagado y tus cuentas no cambian' })}
    ${cortas.map(c => `<li class="ano-opcion fijo-corta">${bancoAvatar(c.banco, c.icono)}<b>${esc(c.nombre)}</b><span class="ano-opcion__sub">${oculto ? 'No alcanza' : `Tienes ${esc(f(c.saldo ?? 0))}, no alcanza`}</span></li>`).join('')}
    </ul>`,
    pie: volver ? enlace({ texto: 'Volver', accion: 'fijo-volver' }) : '',
  };
}

// ── CUÁNDO Y CÓMO ────────────────────────────────────────────────

const _CADA = [['Semanal', 'Semana'], ['Quincenal', 'Quincena'], ['Mensual', 'Mes'], ['Bimestral', '2 meses'], ['Trimestral', '3 meses'], ['Semestral', '6 meses'], ['Anual', 'Año']];
const _SEMANA = [[1, 'Lunes'], [2, 'Martes'], [3, 'Miércoles'], [4, 'Jueves'], [5, 'Viernes'], [6, 'Sábado'], [0, 'Domingo']];
const _opcion = accion => (campo, valor, texto, elegido, dicho = '') => `<button type="button" data-action="${accion}" data-campo="${campo}" data-valor="${valor}" aria-pressed="${elegido}"${dicho ? ` aria-label="${esc(dicho)}"` : ''}>${esc(texto)}</button>`;
const _grupo = (titulo, clase, opciones) => `<h4 class="ano-titulo">${titulo}</h4><div class="fijo-opciones${clase}" role="group" aria-label="${titulo}">${opciones.join('')}</div>`;

/**
 * "¿Cuándo se paga?".
 * @param {{ frecuencia: string, dia: number, mes: string, semana: number }} d Lo elegido hasta ahora.
 * @param {{ hoyISO: string, compra?: boolean, pagado?: string, accion?: string }} con `compra`: una a cuotas solo cambia de día;
 *   `pagado`: si este ya se pagó, cuándo vuelve.
 */
export function htmlCuando(d, { hoyISO, compra = false, pagado = '', accion = 'fijo-cuando' }) {
  const opcion = _opcion(accion);
  const n = MESES_DE[d.frecuencia] ?? 0;
  const partes = [];
  if (!compra) partes.push(_grupo('Cada cuánto', '', _CADA.map(([v, t]) => opcion('frecuencia', v, t, v === d.frecuencia))));
  if (n > 1 && !pagado) partes.push(_grupo('Cuándo vuelve', '', Array.from({ length: n }, (_, i) => mesMas(hoyISO.slice(0, 7), i)).map(m => opcion('mes', m, mesDe(m), m === d.mes))));
  if (d.frecuencia === 'Semanal') partes.push(_grupo('Qué día', '', _SEMANA.map(([v, t]) => opcion('semana', v, t, v === d.semana))));
  else partes.push(_grupo('Qué día', ' fijo-opciones--dias', Array.from({ length: 31 }, (_, i) => opcion('dia', i + 1, String(i + 1), i + 1 === d.dia, `Día ${i + 1}`))));
  return `${partes.join('')}<p class="fijo-resumen" aria-live="polite">${esc(pagado || _resumen(d, n))}</p>`;
}

/**
 * "¿En qué mes empezó tu contrato?" ([ADR 297](../../docs/DECISIONS/297-el-tope-del-arriendo-con-el-ipc.md)):
 * el mes, el año y si es para vivir. Antes de tres años atrás da igual cuál: va en "Antes".
 * @param {{ mes: number, anio: number, vivienda: boolean, dia: number }} d Lo elegido hasta ahora.
 */
export function htmlContrato(d, { hoyISO, accion }) {
  const opcion = _opcion(accion);
  const anio = Number(hoyISO.slice(0, 4));
  const anios = [anio, anio - 1, anio - 2].map(a => opcion('anio', a, String(a), d.anio === a));
  return `
    ${_grupo('Mes', '', Array.from({ length: 12 }, (_, i) => opcion('mes', i + 1, mayuscula(_MES(i + 1)).slice(0, 3), d.mes === i + 1, mayuscula(_MES(i + 1)))))}
    ${_grupo('Año', '', [...anios, opcion('anio', anio - 3, 'Antes', d.anio > 0 && d.anio <= anio - 3, `Antes de ${anio - 2}`)])}
    ${_grupo('¿Para qué es?', '', [opcion('vivienda', '1', 'Para vivir', d.vivienda), opcion('vivienda', '', 'Local u oficina', !d.vivienda)])}
    <p class="fijo-resumen" aria-live="polite">${esc(_resumenContrato(d))}</p>`;
}

/** La ficha del arriendo: cuándo se cumple el contrato (ADR 297). */
function _textoContrato(c) {
  if (c.noEsVivienda) return 'Local u oficina';
  const cumple = seCumple(c);
  return cumple ? `Contrato: cada ${diaQueSeDice(cumple)} de ${_MES(cumple.mes)}` : 'Contrato: falta el mes';
}

const _MES = m => mesDe(`2000-${String(m).padStart(2, '0')}-01`);

function _resumenContrato(d) {
  if (!d.vivienda) return 'Un local u oficina tiene otras reglas: Finko no calcula cuánto puede subir.';
  if (!d.mes) return 'Elige el mes en que empezó.';
  return `Se cumple cada ${diaQueSeDice(d)} de ${_MES(d.mes)}. Desde ahí puede subir una vez al año.`;
}

function _resumen(d, n) {
  if (d.frecuencia === 'Semanal') return `Toca cada ${_SEMANA.find(([v]) => v === d.semana)?.[1].toLowerCase() ?? 'semana'}.`;
  if (d.frecuencia === 'Quincenal') {
    const primero = d.dia > 15 ? d.dia - 15 : d.dia;
    return `Toca el ${primero} y el ${primero === 15 ? 'último día' : primero + 15} de cada mes.`;
  }
  if (n === 1) return d.dia > 28 ? `Toca el ${d.dia} de cada mes. Si el mes es más corto, el último día.` : `Toca el ${d.dia} de cada mes.`;
  const m = Number(d.mes.slice(5, 7)) - 1;
  const meses = Array.from({ length: 12 / n }, (_, i) => (m + i * n) % 12).sort((a, b) => a - b);
  return `Toca el ${d.dia} de ${mesesEnPalabras(meses)}.`;
}

const _como = (campo, valor, dibujo, titulo, texto, elegido) => `
    <button type="button" class="fijo-como" data-action="fijo-como" data-campo="${campo}" data-valor="${valor}" aria-pressed="${elegido}">${icon(dibujo)}<span class="fijo-como__textos"><b>${titulo}</b><span>${texto}</span></span><span class="fijo-como__marca casilla casilla--derecha" aria-hidden="true">${icon('check')}</span></button>`;

/** "Cómo es este pago": quién lo paga y si cambia. */
export const htmlComo = ({ automatico, cambia, mensual }) => `
    <h4 class="ano-titulo">¿Quién lo paga?</h4>
    <div class="fijo-comos juntas casillas">${_como('automatico', '', 'personales', 'Lo pago yo', 'Finko te lo recuerda antes.', !automatico)}${_como('automatico', '1', 'cuentas', 'El banco lo descuenta solo', 'Ese día lo confirmas con un toque.', automatico)}</div>
    <h4 class="ano-titulo">¿Cuánto llega?</h4>
    <div class="fijo-comos juntas casillas">${_como('cambia', '', 'check', 'Siempre lo mismo', 'Como el arriendo.', !cambia)}${_como('cambia', '1', 'cambia', mensual ? 'Cambia cada mes' : 'Cambia cada vez', 'Como la luz. Finko te pregunta cuánto llegó.', cambia)}</div>`;
