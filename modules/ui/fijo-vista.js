/**
 * fijo-vista.js - el HTML de lo que se abre al tocar un pago fijo en el
 * teléfono (ADR 277): su detalle, cuánto llegó, el aviso del fondo, con qué
 * se pagó, cuándo se paga y cómo es. Recibe los datos listos; no lee S. Lo
 * que hace cada botón: `recibo-fijo.js`.
 */

import { diaQueSeDice, seCumple } from '../infra/arriendo.js';
import { bancoAvatar } from '../infra/bancos.js';
import { logoEnElNombre, marcaDePago } from '../infra/fila-pago.js';
import { icon, iconoCategoria } from '../infra/icons.js';
import { miles } from '../infra/miles.js';
import { esFijoEnOtraMoneda } from '../infra/monedas.js';
import { SALDO_MASCARA } from '../infra/render.js';
import { iconoDelServicio, serviciosEn } from '../infra/servicios-publicos.js';
import { iconoDeCategoriaGasto } from '../core/constants.js';
import { esc, f, htmlEnLineas, sinPunto } from '../infra/utils.js';
import { cadaCuanto, cuandoSePaga, cuandoToca, diaDelMes, diaSemana, fechaLarga, franjaDe, mayuscula, mesDe, mesesEnPalabras, nombreDelFijo, textoCambia } from '../dominio/compromisos/fijos-textos.js';
import { MESES_DE, cambiaElValor, mesMas } from '../dominio/compromisos/logic/fijos-mes.js';
import { boton, enlace, filaPapel, htmlFicha, htmlFichaDeLaMoneda, htmlServicios } from './anotar-vista.js';

/** Un botón de Fijos: lleva su color (ADR 309 D8). */
export const botonFijo = d => boton({ ...d, parte: 'fijos' });

const _plata = (n, oculto) => (oculto ? SALDO_MASCARA : f(n));

// ── EL DETALLE ───────────────────────────────────────────────────

/** El día arriba del papel: "Sábado 26" este mes, "20 de enero" en otro. */
function _dia(s, hoyISO) {
  if (!s.fecha) return s.estado === 'pausado' ? 'Sin fecha por ahora' : 'Sin día de pago';
  return s.fecha.slice(0, 7) === hoyISO.slice(0, 7) ? mayuscula(`${diaSemana(s.fecha)} ${diaDelMes(s.fecha)}`) : fechaLarga(s.fecha, hoyISO);
}

/** Cómo va: "En 4 días", "Pagado". Lo vencido, con su ícono y en rojo, dice hace cuánto. */
function _estado(s, hoyISO, momento) {
  if (s.estado === 'pagado') return 'Pagado';
  if (s.estado === 'termino') return 'Terminado';
  if (s.estado === 'pausado') return 'En pausa';
  if (s.estado === 'no-toca') return momento === 'ahora' ? 'Este mes no toca' : 'Ese mes no toca';
  return s.estado === 'vencido' ? franjaDe(_diasPara(s.fecha, hoyISO)) : cuandoToca(s.fecha, hoyISO);
}

const _diasPara = (fecha, hoyISO) => Math.round((Date.parse(fecha) - Date.parse(hoyISO)) / 86400000);

/** El papel del pago: el nombre, cuándo, cómo va y el valor. `alerta`: lo vencido. */
export function htmlPapelFijo({ nombre, marca = null, fecha, estado = '', valor, cerca = false, alerta = false, debajo = '' }) {
  return `
      <div class="ano-papel"><div class="ano-papel__hoja">
        <p class="ano-nombre"><span>${logoEnElNombre(marca)}${esc(nombre)}</span></p>
        <p class="ano-papel__fecha">${esc(fecha)}</p>
        ${estado ? `<p class="ano-papel__fecha${alerta ? ' fijo-vencio' : ''}">${alerta ? icon('alert') : ''}${esc(estado)}</p>` : ''}
        ${cerca ? '<p class="moneda-cerca">Cerca de</p>' : ''}
        <p class="ano-valor dia-cifra" style="--n:${valor.length}">${esc(valor)}</p>${debajo}
      </div></div>`;
}

/** Lo que es, en un dibujo: el de lo que se paga, el de su categoría o la pausa. */
export function dibujoDelFijo(c, { pausa = false, personalizadas = [] } = {}) {
  if (pausa) return icon('pausa');
  if (Number(c.cuotasTotal) > 0) return icon('bolsa');
  const [servicio] = c.categoria === 'Servicios públicos' ? serviciosEn(c.descripcion) : [];
  return servicio ? icon(iconoDelServicio(c.descripcion)) : iconoCategoria(c.icono || iconoDeCategoriaGasto(c.categoria, personalizadas));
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
 * @param {Array} d.personalizadas `S.categoriasPersonalizadas`.
 * @param {string} [d.cobro] En otra moneda y ya pagado: cómo se corrige lo que cobró el banco.
 */
export function htmlFijo({ c, s, valor, cerca = false, debajo = '', oculto, hoyISO, momento, cuenta, hayCuentas, basico, proximo, corregible, personalizadas, cobro = '' }) {
  const compra = Number(c.cuotasTotal) > 0;
  const pagado = Boolean(s.pago);
  const fichas = [
    hayCuentas || cuenta ? htmlFichaCuenta({ cuenta, partes: s.pago?.partes, porFuera: pagado }) : '',
    htmlFicha('cuando', `${icon('agenda')}<span>${esc(cuandoSePaga(c, proximo))}</span>`, { accion: 'fijo-hoja' }),
  ];
  // En este orden van juntas las cortas.
  if (!basico && !compra) fichas.push(htmlFicha('como', `${icon(c.debitoAutomatico ? 'recurring' : 'persona')}<span>${c.debitoAutomatico ? 'Se descuenta solo' : 'Lo pago yo'}</span>`, { accion: 'fijo-hoja' }));
  if (!basico && (s.pago ?? s.factura)?.adjuntoId) fichas.push(htmlFicha('foto', `${icon('check')}<span>Con factura</span>`, { flecha: false, accion: 'fijo-hoja' }));
  else if (!basico && ['pagado', 'falta', 'vencido'].includes(s.estado) && corregible) fichas.push(htmlFicha('factura', `${icon('camara')}<span>Factura</span>`, { flecha: false, accion: 'fijo-hoja' }));
  if (!basico && !compra && cambiaElValor(c)) fichas.push(htmlFicha('como', `${icon('cambia')}<span>${textoCambia(c)}</span>`, { accion: 'fijo-hoja' }));
  if (esFijoEnOtraMoneda(c)) fichas.push(htmlFichaDeLaMoneda(c.moneda, 'fijo-hoja'));
  if (cobro) fichas.push(htmlFicha('cobro', `${icon('edit')}<span>${esc(cobro)}</span>`, { flecha: false, accion: 'fijo-hoja' }));
  if (c.categoria === 'Arriendo' && !compra && !esFijoEnOtraMoneda(c)) fichas.push(htmlFicha('contrato', `${icon('doc')}<span>${esc(_textoContrato(c))}</span>`, { accion: 'fijo-hoja' }));
  return `
    <section class="ano-tarjeta dia-recibo" data-parte="fijos" aria-label="${compra ? 'Compra a cuotas' : 'Pago fijo'}">
      <div class="ano-tarjeta__cabeza"><span class="sello" aria-hidden="true">${dibujoDelFijo(c, { pausa: s.estado === 'pausado', personalizadas })}</span><span>${compra ? 'Compra a cuotas' : 'Pago fijo'}</span><button type="button" class="ano-tarjeta__cambiar" data-action="fijo-hoja" data-hoja="corregir" aria-haspopup="dialog" aria-label="Corregir el valor o el nombre">Corregir</button></div>
      ${htmlPapelFijo({ nombre: nombreDelFijo(c), marca: marcaDePago(c), fecha: _dia(s, hoyISO), estado: _estado(s, hoyISO, momento), valor, cerca: cerca && !oculto, alerta: s.estado === 'vencido', debajo })}
      <div class="ano-fichas">${fichas.join('')}</div>
    </section>`;
}

const _aparte = (titulo, cuerpo) => `<section class="fijo-dato">${titulo ? `<h3>${esc(titulo)}</h3>` : ''}${cuerpo}</section>`;
const _par = (rotulo, valor, clase = '') => `<p class="fijo-par${clase}"><span>${rotulo}</span><b>${esc(valor)}</b></p>`;

/** Lo que cambia al pasar algo a Fijos: cada cosa en su renglón. @param {([string, string]|[string])[]} filas */
export const htmlQueCambia = filas => _aparte('Qué cambia', filas.map(([rotulo, valor]) => (valor ? _par(esc(rotulo), valor) : `<p class="fijo-par">${esc(rotulo)}</p>`)).join(''));

/** Un pago con varios servicios: cuánto fue cada uno. */
export const htmlLoQueTrae = (servicios, oculto) => _aparte('Lo que trae', htmlServicios(servicios, { oculto: oculto ? SALDO_MASCARA : '' }));

/** Lo que cobraron en otra moneda y a cómo (ADR 280), dentro del papel. @param {[string, string][]} filas */
export const htmlComoSeCobro = filas => `<div class="fijo-cobro">${filas.map(([rotulo, valor]) => filaPapel(esc(rotulo), valor)).join('')}</div>`;

/** "USD 10 cada vez", para cambiarlo. */
export const htmlCadaVez = ({ cuanto, pesos }) => `
      <button type="button" class="fijo-como" data-action="fijo-hoja" data-hoja="moneda" aria-haspopup="dialog">${icon('saldo')}<span class="fijo-como__textos"><b>${esc(cuanto)} cada vez</b>${pesos ? `<span>Cerca de ${esc(f(pesos))}</span>` : ''}</span>${icon('edit')}</button>`;

/** De dónde sale el dinero, si el pago usa el fondo. */
export const htmlDeDondeSale = ({ libre, usa, queda }, oculto) => _aparte('De dónde sale', `
      ${libre > 0 ? _par('De lo libre', _plata(libre, oculto)) : ''}${_par('De tu fondo', _plata(usa, oculto))}
      ${_par('Tu fondo queda en', _plata(queda, oculto), ' fijo-par--suma')}`);

const _TRES = { 2: 'Los últimos dos', 3: 'Los últimos tres' };

/** Lo que ha llegado en uno que cambia, y el promedio. Con los montos ocultos tampoco va la barra: la proporción es un dato. */
export function htmlUltimos(pagos, promedio, oculto) {
  const tres = pagos.slice(-3);
  const porMes = new Set(tres.map(p => (p.vence ?? p.fecha).slice(0, 7))).size === tres.length;
  const mayor = Math.max(...tres.map(p => p.monto));
  return _aparte(`${_TRES[tres.length]} ${porMes ? 'meses' : 'pagos'}`, `
      <ul class="fijo-ultimos" role="list">${tres.map(p => `<li><span>${porMes ? mayuscula(mesDe(p.vence ?? p.fecha)) : `${diaDelMes(p.fecha)} de ${mesDe(p.fecha)}`}</span>${oculto ? '' : `<i style="--v:${Math.round(p.monto / mayor * 100)}%"></i>`}<b>${esc(_plata(p.monto, oculto))}</b></li>`).join('')}</ul>
      ${oculto ? '' : `<p>En promedio, ${esc(f(promedio))} ${porMes ? 'al mes' : 'cada vez'}</p>`}`);
}

/** Con el año, si no es este. */
const _conAnio = (fecha, hoyISO) => (fecha.slice(0, 4) === hoyISO.slice(0, 4) ? fechaLarga(fecha, hoyISO) : `${diaDelMes(fecha)} de ${mesDe(fecha)} de ${fecha.slice(0, 4)}`);

/** En qué cuota va la compra. */
export function htmlCuotas({ c, cuota, hechas, monto, pagado, oculto, hoyISO }) {
  const quedan = cuota.total - hechas;
  return _aparte(`Cuota ${cuota.n} de ${cuota.total}`, `
      <div class="fijo-cuotas" aria-hidden="true">${Array.from({ length: cuota.total }, (_, i) => `<i${i < hechas ? ' data-lista' : ''}></i>`).join('')}</div>
      ${quedan > 0
        ? `${_par(quedan === 1 ? 'Te queda 1 cuota' : `Te quedan ${quedan} cuotas`, _plata(quedan * monto, oculto))}<p>La última es el ${_conAnio(c.fechaFin, hoyISO)}</p>`
        : `${_par(`Pagaste ${cuota.total} cuotas`, _plata(pagado, oculto))}<p>Terminaste. Ya no vuelve.</p>`}`);
}

/** Los meses del año en que toca uno que no es de cada mes. */
export const htmlMeses = ({ c, meses, vuelve, hoyISO }) => _aparte(cadaCuanto(c), `
      <div class="fijo-anio" aria-hidden="true">${[...'EFMAMJJASOND'].map((letra, i) => `<i${meses.includes(i) ? ' data-toca' : ''}>${letra}</i>`).join('')}</div>
      <p>${htmlEnLineas([vuelve ? `Vuelve el ${fechaLarga(vuelve, hoyISO)}` : `Toca en ${mesesEnPalabras(meses)}`, 'En los meses que no toca, no se suma'])}</p>`);

/** Lo que conviene saber de este pago, un dato por línea. @param {string|string[]} lineas HTML. */
export const htmlNota = (lineas, extra = '') => `<div class="fijo-nota">${icon('info')}<div><p>${htmlEnLineas(sinPunto(lineas))}</p>${extra}</div></div>`;

// ── PAGAR ────────────────────────────────────────────────────────

/** Cuánto llegó en uno que cambia. */
export const htmlCuantoLlego = ({ mes, valor, anterior, leer }) => ({
  cuerpo: `
    <div class="dia-dato"><label for="fijo-monto">Cuánto llegó ${mes}</label><span class="dia-dato__valor"><span aria-hidden="true">$</span><input type="text" id="fijo-monto" inputmode="numeric" autocomplete="off" data-miles placeholder="0" value="${esc(miles(valor || ''))}"></span></div>
    ${leer ? `<button type="button" class="ano-ficha fijo-leer" data-action="fijo-leer" aria-haspopup="dialog">${icon('camara')}<span>Leer la factura</span></button>` : ''}
    ${anterior ? `<button type="button" class="ano-ficha fijo-leer" data-action="fijo-igual" data-monto="${esc(anterior.monto)}">${icon('cambia')}<span>Igual que en ${anterior.mes}: ${esc(f(anterior.monto))}</span></button>` : ''}`,
  pie: botonFijo({ texto: 'Ya lo pagué', accion: 'fijo-llego-pagado', icono: 'boton-listo' }) + botonFijo({ texto: 'Guardar el valor y pagar después', accion: 'fijo-llego-despues', principal: false }),
});

/** El pago se lleva algo del fondo: se dice antes. */
export const htmlUsaElFondo = ({ usa, queda }, oculto) => ({
  cuerpo: `
    <p class="fijo-aviso">${htmlEnLineas([`Usarías <b>${esc(_plata(usa, oculto))}</b> de tu fondo`, `Quedaría en <b>${esc(_plata(queda, oculto))}</b>`])}</p>
    ${oculto ? '' : `<div class="fijo-barra" aria-hidden="true"><i style="flex-grow:${queda}"></i><i style="flex-grow:${usa}"></i></div>`}`,
  pie: botonFijo({ texto: 'Sí, ya lo pagué', accion: 'fijo-si', icono: 'boton-listo' }) + botonFijo({ texto: 'Lo pagué con otra cuenta', accion: 'fijo-otra', principal: false }),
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

// En pantalla van 2, 3 y 2: la última no queda sola.
const _CADA = [['Semanal', 'Semana'], ['Quincenal', 'Quincena'], ['Mensual', 'Mes'], ['Bimestral', '2 meses'], ['Trimestral', '3 meses'], ['Semestral', '6 meses'], ['Anual', 'Año']];
const _SEMANA = [[1, 'Lunes'], [2, 'Martes'], [3, 'Miércoles'], [4, 'Jueves'], [5, 'Viernes'], [6, 'Sábado'], [0, 'Domingo']];
/** `marca`: con lugar para el ✓ de la elegida. */
const _opcion = accion => (campo, valor, texto, elegido, { dicho = '', marca = true } = {}) => `<button type="button" data-action="${accion}" data-campo="${campo}" data-valor="${valor}" aria-pressed="${elegido}"${dicho ? ` aria-label="${esc(dicho)}"` : ''}>${marca && elegido ? icon('check') : ''}<span>${esc(texto)}</span></button>`;
/** Las opciones forman una sola figura. `reparto`: cuántas van en cada renglón, como "2-3-2". */
const _grupo = (titulo, reparto, opciones) => `<h4 class="ano-titulo">${titulo}</h4><div class="fijo-opciones fijo-figura" data-reparto="${reparto}" role="group" aria-label="${titulo}">${opciones.join('')}</div>`;
const _corto = m => mayuscula(_MES(m)).slice(0, 3);

/** Los días del mes, como en un calendario. */
const _dias = (opcion, dia) => `<h4 class="ano-titulo">Qué día</h4><div class="fijo-dias" role="group" aria-label="Qué día">${Array.from({ length: 31 }, (_, i) => opcion('dia', i + 1, String(i + 1), i + 1 === dia, { dicho: `Día ${i + 1}`, marca: false })).join('')}</div>`;
const _resumenFijo = texto => `<div class="fijo-nota">${icon('info')}<p class="fijo-resumen" aria-live="polite">${esc(texto)}</p></div>`;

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
  if (!compra) partes.push(_grupo('Cada cuánto', '2-3-2', _CADA.map(([v, t]) => opcion('frecuencia', v, t, v === d.frecuencia))));
  if (n > 1 && !pagado) {
    // Con dos caben enteros; con más, abreviados.
    const enteros = n === 2;
    partes.push(_grupo('Cuándo vuelve', enteros ? '2' : n === 12 ? '4-4-4' : n === 6 ? '3-3' : '3', Array.from({ length: n }, (_, i) => mesMas(hoyISO.slice(0, 7), i)).map(m => opcion('mes', m, enteros ? mayuscula(mesDe(m)) : _corto(Number(m.slice(5))), m === d.mes, enteros ? {} : { dicho: mesDe(m), marca: false }))));
  }
  if (d.frecuencia === 'Semanal') partes.push(_grupo('Qué día', '2-3-2', _SEMANA.map(([v, t]) => opcion('semana', v, t, v === d.semana, { marca: false }))));
  else partes.push(_dias(opcion, d.dia));
  return `${partes.join('')}${_resumenFijo(pagado || _resumen(d, n))}`;
}

/**
 * "¿En qué mes empezó tu contrato?" ([ADR 297](../../docs/DECISIONS/297-el-tope-del-arriendo-con-el-ipc.md)):
 * el mes, el año y si es para vivir. Antes de tres años atrás da igual cuál: va en "Antes".
 * @param {{ mes: number, anio: number, vivienda: boolean, dia: number }} d Lo elegido hasta ahora.
 */
export function htmlContrato(d, { hoyISO, accion }) {
  const opcion = _opcion(accion);
  const anio = Number(hoyISO.slice(0, 4));
  const anios = [anio, anio - 1, anio - 2].map(a => opcion('anio', a, String(a), d.anio === a, { marca: false }));
  return `
    ${_grupo('Mes', '4-4-4', Array.from({ length: 12 }, (_, i) => opcion('mes', i + 1, _corto(i + 1), d.mes === i + 1, { dicho: mayuscula(_MES(i + 1)), marca: false })))}
    ${_grupo('Año', '4', [...anios, opcion('anio', anio - 3, 'Antes', d.anio > 0 && d.anio <= anio - 3, { dicho: `Antes de ${anio - 2}`, marca: false })])}
    ${_grupo('¿Para qué es?', '2', [opcion('vivienda', '1', 'Para vivir', d.vivienda), opcion('vivienda', '', 'Local u oficina', !d.vivienda)])}
    ${_resumenFijo(_resumenContrato(d))}`;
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
  if (d.frecuencia === 'Semanal') return `Toca cada ${_SEMANA.find(([v]) => v === d.semana)?.[1].toLowerCase() ?? 'semana'}`;
  if (d.frecuencia === 'Quincenal') {
    const primero = d.dia > 15 ? d.dia - 15 : d.dia;
    return `Toca el ${primero} y el ${primero === 15 ? 'último día' : primero + 15} de cada mes`;
  }
  if (n === 1) return d.dia > 28 ? `Toca el ${d.dia} de cada mes. Si el mes es más corto, el último día.` : `Toca el ${d.dia} de cada mes`;
  const m = Number(d.mes.slice(5, 7)) - 1;
  const meses = Array.from({ length: 12 / n }, (_, i) => (m + i * n) % 12).sort((a, b) => a - b);
  return `Toca el ${d.dia} de ${mesesEnPalabras(meses)}`;
}

const _como = (campo, valor, dibujo, titulo, texto, elegido) => `
    <button type="button" class="fijo-como" data-action="fijo-como" data-campo="${campo}" data-valor="${valor}" aria-pressed="${elegido}">${icon(dibujo)}<span class="fijo-como__textos"><b>${titulo}</b><span>${texto}</span></span><span class="fijo-como__marca casilla casilla--derecha" aria-hidden="true">${icon('check')}</span></button>`;

/** "Cómo es este pago": quién lo paga y si cambia. */
export const htmlComo = ({ automatico, cambia, mensual }) => `
    <h4 class="ano-titulo">¿Quién lo paga?</h4>
    <div class="fijo-comos juntas casillas">${_como('automatico', '', 'persona', 'Lo pago yo', 'Lo verás en Inicio unos días antes', !automatico)}${_como('automatico', '1', 'cuentas', 'El banco lo descuenta solo', 'Ese día lo confirmas con un toque', automatico)}</div>
    <h4 class="ano-titulo">¿Cuánto llega?</h4>
    <div class="fijo-comos juntas casillas">${_como('cambia', '', 'home', 'Siempre lo mismo', 'Como el arriendo', !cambia)}${_como('cambia', '1', 'lightbulb', mensual ? 'Cambia cada mes' : 'Cambia cada vez', 'Como la luz. Finko te pregunta cuánto llegó.', cambia)}</div>`;
