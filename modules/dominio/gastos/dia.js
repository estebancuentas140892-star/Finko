/**
 * dia.js - Día a día en el teléfono (ADR 276): cuánto va en el mes, en qué se
 * va y lo gastado día por día. `view.js` lo llama en vez de lo del
 * computador. Lee S; no lo cambia. Las cuentas: `dia-datos.js`; lo que se
 * abre al tocar algo: `ui/recibo-gasto.js`.
 */

import { S } from '../../core/state.js';
import { TARJETA_PREFIJO, iconoDeCategoriaGasto } from '../../core/constants.js';
import { bancoAvatar } from '../../infra/bancos.js';
import { marcaPorNombre } from '../../infra/fila-pago.js';
import { icon, iconoCategoria } from '../../infra/icons.js';
import { tejaMarca } from '../../infra/marcas.js';
import { mesBloque, nombreMes } from '../../infra/mes-bloque.js';
import { nivelActual } from '../../infra/nivel.js';
import { montosOcultos } from '../../infra/privacidad.js';
import { SALDO_MASCARA } from '../../infra/render.js';
import { FIJO_O_DIA, enFrase } from '../../infra/suele-ser-fijo.js';
import { esc, f, formateadorFecha, hoy } from '../../infra/utils.js';
import { acomodo, limiteDeLaCategoria, piezasDelMes, rangoDeLaSemana, ritmoDelMes, semanasDelDia } from './dia-datos.js';
import { esDelDiaADia, gastosMes, repetidos, totalGastos } from './logic.js';

/** Las filas de un día antes de "Ver N más". */
const FILAS_POR_DIA = 6;

/** Los días largos y las semanas que la persona abrió en esta visita. */
const _diasAbiertos = new Set();
const _semanasAbiertas = new Set();

export const abrirDia = fecha => _diasAbiertos.add(fecha);
export const alternarSemana = clave => { if (!_semanasAbiertas.delete(clave)) _semanasAbiertas.add(clave); };

/** Los gastos del día a día de un mes (0-indexado). */
export const gastosDelDia = ({ anio, mes } = mesBloque()) => gastosMes(S.gastos ?? [], anio, mes + 1).filter(esDelDiaADia);

export const plata = n => (montosOcultos('gast') ? SALDO_MASCARA : f(n));
export const cuantosGastos = n => (n === 1 ? '1 gasto' : `${n} gastos`);

// ── LA CIFRA ─────────────────────────────────────────────────────

/** Una cifra que baja de tamaño si no cabe: `--n` es cuántas letras tiene. */
const _cifra = (texto, clase) => `<span class="${clase} dia-cifra" style="--n:${texto.length}">${esc(texto)}</span>`;

function _cabeza(delMes) {
  const { anio, mes } = mesBloque();
  const nombre = nombreMes(mes).toLowerCase() + (anio === new Date().getFullYear() ? '' : ` de ${anio}`);
  const n = delMes.length;
  const enCurso = hoy().startsWith(_prefijo());
  return `
    <div class="dia-cabeza">
      <p class="dia-cabeza__mes">Gastaste en <button type="button" class="dia-mes" data-action="dia-elegir-mes" aria-haspopup="dialog" aria-label="Cambiar de mes, ahora ${nombre}">${nombre}${icon('chevron-down')}</button></p>
      <p class="dia-cabeza__total">${_cifra(plata(totalGastos(delMes)), 'dia-total')}</p>
      <p class="dia-cabeza__cuantos">${n ? `${cuantosGastos(n)}, sin contar fijos ni deudas` : enCurso ? 'Todavía no hay gastos anotados' : 'Sin gastos anotados'}</p>
    </div>`;
}

const _prefijo = () => { const { anio, mes } = mesBloque(); return `${anio}-${String(mes + 1).padStart(2, '0')}`; };

// ── LO QUE YA SE REPITIÓ (ADR 279) ───────────────────────────────

const _NUMEROS = ['', '', '', 'tres', 'cuatro', 'cinco', 'seis', 'siete', 'ocho', 'nueve'];

/** Un solo gasto por vez, en el mes en curso. En Avanzado no se propone: está en el recibo. */
function _elRepetido() {
  if (!hoy().startsWith(_prefijo()) || nivelActual() === 'avanzado') return null;
  return repetidos(S, hoy())[0] ?? null;
}
export const hayTarjetaDeRepetido = () => Boolean(_elRepetido());

function _tarjetaDelRepetido() {
  const r = _elRepetido();
  if (!r) return '';
  const quincena = r.frecuencia === 'Quincenal';
  const cuantos = _NUMEROS[r.veces] ?? r.veces;
  const mes = formateadorFecha('es-CO', { month: 'short' });
  const hojitas = r.fechas.slice(-3).map(d => `<li><span>${quincena ? Number(d.slice(8)) : ''} ${mes.format(_diaDe(d)).replace('.', '')}</span>${icon('check')}</li>`).join('');
  const clave = esc(r.clave);
  return `
    <section class="dia-repetido" data-parte="fijos" aria-labelledby="dia-repetido-t">
      <ul class="dia-repetido__meses" role="list" aria-label="Cuándo lo pagaste">${hojitas}</ul>
      <h2 id="dia-repetido-t">Pagaste ${esc(enFrase(r.nombre))} ${cuantos} ${quincena ? 'quincenas seguidas' : 'meses seguidos'}. ¿Lo pasamos a Fijos?</h2>
      <p>Quedaría en ${r.varia ? 'cerca de ' : ''}<b>${esc(plata(r.monto))}</b>. ${quincena ? 'Cada quincena' : `Cada mes, el ${r.diaPago}`}.</p>
      ${nivelActual() === 'principiante' && !S.config?.fijoExplicado ? `<p>${FIJO_O_DIA}</p>` : ''}
      <div class="dia-repetido__botones">
        <button type="button" class="ini-boton ini-boton--dinero" data-action="repetido-pasar" data-clave="${clave}">Pasarlo</button>
        <button type="button" class="ini-boton dia-repetido__no" data-action="repetido-no" data-clave="${clave}">No es fijo</button>
      </div>
    </section>`;
}

// ── EN QUÉ SE VA ─────────────────────────────────────────────────

const _palabraLarga = texto => Math.max(...texto.split(/\s+/).map(t => t.length));
const _PASO = `<span class="dia-pieza__paso">${icon('alert')}Pasó su límite</span>`;

/** Lo que dice la pieza más grande debajo de su cifra. */
function _pieDeLaGrande(p, limite, nivel) {
  if (limite && limite.queda < 0) return _PASO;
  if (nivel === 'principiante') return '<span>Es donde más se te va</span>';
  if (nivel === 'intermedio' && limite) return `<span>Quedan ${esc(plata(limite.queda))} de tu límite</span>`;
  return `<span>${cuantosGastos(p.cuantos)}</span>`;
}

function _pieza(p, i, { nivel, oculto, grande, sola }) {
  const nombre = p.categoria ?? `Otras ${p.otras.length}`;
  const monto = plata(p.total);
  const limite = p.categoria ? limiteDeLaCategoria(p.categoria, { presupuestos: S.presupuestos, gastos: S.gastos ?? [], ...mesBloque() }) : null;
  const paso = Boolean(limite && limite.queda < 0);
  const pct = nivel === 'avanzado' && !oculto && !sola ? `<span class="dia-pieza__pct">${p.pct} %</span>` : '';
  const larga = _palabraLarga(nombre);
  const pie = sola
    ? '<span>Por ahora, todo está aquí. Con más gastos verás cómo se reparte.</span>'
    : grande ? _pieDeLaGrande(p, limite, nivel) : paso ? _PASO : '';
  return `
      <button type="button" class="dia-pieza${grande ? ' dia-pieza--grande' : ''}${p.categoria ? '' : ' dia-pieza--otras'}" style="--parte-de:${Math.max(1, Math.round(p.parte * 1000))};--p:${larga};--i:${i}"
              data-action="${p.categoria ? 'dia-categoria' : 'dia-otras'}"${p.categoria ? ` data-categoria="${esc(p.categoria)}"` : ''} aria-haspopup="dialog"
              aria-label="${esc(`${nombre}, ${oculto ? 'monto oculto' : monto}${pct ? `, ${p.pct} por ciento` : ''}${paso ? ', pasó su límite' : ''}. Ver sus gastos`)}">
        <span class="dia-pieza__arriba">
          ${grande && !oculto ? `<span class="parte-icono" aria-hidden="true">${iconoCategoria(iconoDeCategoriaGasto(p.categoria, S.categoriasPersonalizadas ?? []))}</span>` : ''}
          <span class="dia-pieza__nombre"><span>${esc(nombre)}</span>${pct}</span>
        </span>
        <span class="dia-pieza__abajo">${sola ? '' : _cifra(monto, 'dia-pieza__monto')}${pie}</span>
      </button>`;
}

function _enQueSeVa(delMes, nivel) {
  const piezas = piezasDelMes(delMes);
  if (!piezas.length) return '';
  const oculto = montosOcultos('gast');
  // Con el ojo cerrado, el tamaño también se calla: todas iguales.
  const { forma, izquierda, ancho } = oculto ? { forma: piezas.length > 1 ? 'iguales' : 'una', izquierda: 0, ancho: 1 } : acomodo(piezas);
  const html = piezas.map((p, i) => _pieza(p, i, { nivel, oculto, grande: !oculto && i < izquierda, sola: forma === 'una' }));
  const dentro = forma === 'lado'
    ? `<div class="dia-columna">${html.slice(0, izquierda).join('')}</div><div class="dia-columna">${html.slice(izquierda).join('')}</div>`
    : forma === 'arriba'
      ? `<div class="dia-columna">${html[0]}</div><div class="dia-fila-piezas">${html.slice(1).join('')}</div>`
      : html.join('');
  return `
    <div class="dia-titulo"><h2 id="dia-en-que">En qué se va</h2><a class="dia-enlace" href="#analisis">Análisis${icon('chevron-right')}</a></div>
    <div class="dia-piezas dia-piezas--${forma}" style="--ancho:${(ancho * 100).toFixed(1)}%" role="group" aria-label="En qué se va: una pieza más grande te llevó más dinero">${dentro}
    </div>`;
}

/** Avanzado: cuánto por día y a cuánto se llegaría. */
function _ritmo(delMes) {
  const { anio, mes } = mesBloque();
  const r = ritmoDelMes(delMes, { anio, mes, hoyISO: hoy() });
  return `
    <div class="dia-ritmo">
      <p><b>Promedio diario</b>${_cifra(plata(r.promedio), 'dia-ritmo__monto')}<span>En ${r.dias === 1 ? 'un día' : `${r.dias} días`} de ${nombreMes(mes).toLowerCase()}</span></p>
      ${r.estimado === null ? '' : `<p><span class="dia-ritmo__frase"><b>Es un estimado.</b> Si sigues gastando igual, llegarías a</span>${_cifra(plata(r.estimado), 'dia-ritmo__monto')}</p>`}
    </div>`;
}

const _CONTORNOS = `<div class="dia-piezas dia-piezas--lado dia-piezas--vacias" style="--ancho:46%" aria-hidden="true"><div class="dia-columna"><i></i></div><div class="dia-columna"><i></i><i></i><i></i></div></div>`;

function _sinGastos() {
  const { mes } = mesBloque();
  const enCurso = hoy().startsWith(_prefijo());
  const nunca = !(S.gastos ?? []).some(esDelDiaADia);
  const actual = nombreMes(new Date().getMonth()).toLowerCase();
  const [frase, accion, boton] = !enCurso ? [`No anotaste gastos en ${nombreMes(mes).toLowerCase()}.`, 'gastos-mes-actual', `Volver a ${actual}`]
    : [nunca ? 'Anota lo que gastas y aquí verás en qué se te va. Cada pieza crece con lo que le pones.' : `Cuando anotes algo en ${actual}, aquí verás en qué se te va.`, 'registrar-segun-seccion', 'Anotar un gasto'];
  return `${_CONTORNOS}
    <p class="dia-vacio">${frase}</p>
    <button type="button" class="ini-boton ini-boton--dinero dia-vacio__boton" data-action="${accion}">${boton}</button>`;
}

/** Lo de arriba: la cifra, las piezas y, en Avanzado, el ritmo. */
export function htmlArriba() {
  const delMes = gastosDelDia();
  const nivel = nivelActual();
  if (!delMes.length) return _cabeza(delMes) + _tarjetaDelRepetido() + _sinGastos();
  return _cabeza(delMes) + _tarjetaDelRepetido() + _enQueSeVa(delMes, nivel) + (nivel === 'avanzado' ? _ritmo(delMes) : '');
}

// ── DÍA POR DÍA ──────────────────────────────────────────────────

/** El logo de la empresa, con el banco de donde salió en la esquina; sin empresa, el banco, la tarjeta o la categoría. */
export function logoDelGasto(g) {
  const c = (S.cuentas ?? []).find(x => x.id === g.cuentaId);
  const marca = marcaPorNombre(nombreDelGasto(g));
  if (marca) return `<span class="dia-logo dia-logo--marca" aria-hidden="true">${tejaMarca(marca)}${c ? bancoAvatar(c.banco, c.icono) : ''}</span>`;
  if (c) return `<span class="dia-logo" aria-hidden="true">${bancoAvatar(c.banco, c.icono)}</span>`;
  const dibujo = g.consumoTC ? icon('deudas') : iconoCategoria(iconoDeCategoriaGasto(g.categoria ?? 'Otros', S.categoriasPersonalizadas ?? []));
  return `<span class="dia-logo ano-logo" aria-hidden="true">${dibujo}</span>`;
}

/** Cómo se llama un gasto: lo que la persona escribió, el negocio o su categoría. */
export const nombreDelGasto = g => [g.descripcion, g.nota, g.compra?.negocio].map(t => String(t ?? '').trim()).find(Boolean) ?? g.categoria ?? 'Otros';

/** De dónde salió, con el nombre del selector (`tc:` para una tarjeta). */
export const origenDelGasto = g => (g.consumoTC ? TARJETA_PREFIJO + g.compromisoId : g.cuentaId ?? '');

/**
 * La fila de un gasto. `sub`: lo que va debajo del nombre. `--p` es la palabra
 * más larga: el monto baja de renglón antes que partirla (un enlace sí se parte).
 */
export function htmlFilaGasto(g, sub) {
  const nombre = nombreDelGasto(g);
  const larga = Math.min(16, _palabraLarga(nombre));
  return `
        <li><button type="button" class="dia-gasto" data-action="gasto-detalle" data-id="${esc(g.id)}" aria-haspopup="dialog">
          ${logoDelGasto(g)}
          <span class="dia-gasto__textos" style="--p:${larga}"><b>${esc(nombre)}</b>${sub && sub !== nombre ? `<span>${esc(sub)}</span>` : ''}</span>
          <b class="dia-gasto__monto">${esc(plata(g.monto))}</b>
        </button></li>`;
}

const _diaDe = iso => new Date(`${iso}T12:00:00`);
const _semanaDe = (iso, largo) => formateadorFecha('es-CO', { weekday: largo }).format(_diaDe(iso)).replace('.', '');

function _nombreDelDia(iso) {
  const dias = Math.round((_diaDe(hoy()) - _diaDe(iso)) / 86_400_000);
  if (dias === 0) return 'Hoy';
  if (dias === 1) return 'Ayer';
  const t = _semanaDe(iso, 'long');
  return t[0].toUpperCase() + t.slice(1);
}

function _dia({ fecha, items, total }, nivel) {
  const corto = items.length > FILAS_POR_DIA + 1 && !_diasAbiertos.has(fecha);
  const filas = corto ? items.slice(0, FILAS_POR_DIA) : items;
  const nombre = _nombreDelDia(fecha);
  return `
      <section class="dia-dia" aria-label="${nombre} ${Number(fecha.slice(8))}">
        <span class="dia-hoja${nombre === 'Hoy' ? ' dia-hoja--hoy' : ''}" aria-hidden="true">${Number(fecha.slice(8))}<span>${_semanaDe(fecha, 'short')}</span></span>
        <div class="dia-dia__cuerpo">
          <h3>${nombre}${items.length > 1 ? `<span>${esc(plata(total))}</span>` : ''}</h3>
          ${items.length ? `<ul role="list">${filas.map(g => htmlFilaGasto(g, nivel === 'principiante' ? '' : g.categoria ?? 'Otros')).join('')}</ul>` : '<p>No has anotado gastos.</p>'}
          ${corto ? `<button type="button" class="dia-enlace dia-enlace--mas" data-action="gastos-dia-mas" data-fecha="${fecha}">Ver ${items.length - FILAS_POR_DIA} más${icon('chevron-down')}</button>` : ''}
        </div>
      </section>`;
}

const _dias = (semana, nivel) => `<div class="dia-dias">${semana.dias.map(d => _dia(d, nivel)).join('')}</div>`;

function _semana(s, { nivel, delMes, oculto }) {
  const abierta = _semanasAbiertas.has(s.clave);
  const parte = delMes > 0 ? s.total / delMes : 0;
  return `
      <li>
        <button type="button" class="dia-semana" style="--llega:${oculto ? 0 : (parte * 100).toFixed(1)}%" data-action="gastos-semana" data-semana="${s.clave}" aria-expanded="${abierta}">
          <span class="dia-semana__textos"><b>${rangoDeLaSemana(s)}</b><span>${cuantosGastos(s.cantidad)}${nivel === 'avanzado' && !oculto ? `, ${Math.round(parte * 100)} % del mes` : ''}</span></span>
          <b class="dia-semana__total">${esc(plata(s.total))}</b>${icon('chevron-down')}
        </button>
        ${abierta ? _dias(s, nivel) : ''}
      </li>`;
}

const _tituloSemana = (texto, total) => `<div class="dia-titulo"><h2>${texto}</h2>${total > 0 ? `<b>${esc(plata(total))}</b>` : ''}</div>`;

/**
 * Lo de abajo: esta semana, las anteriores y la salida a Movimientos.
 * @param {string} sugerencia Lo que Finko propone, si hay algo (HTML).
 */
export function htmlAbajo(sugerencia = '') {
  const delMes = gastosDelDia();
  if (!delMes.length) return '';
  const nivel = nivelActual();
  const s = semanasDelDia(delMes, { ...mesBloque(), hoyISO: hoy() });
  const total = totalGastos(delMes);
  const oculto = montosOcultos('gast');
  return `
    ${_tituloSemana(s.titulo, s.abierta.cantidad > 1 ? s.abierta.total : 0)}${_dias(s.abierta, nivel)}
    ${s.solas.map(x => _tituloSemana(rangoDeLaSemana(x), x.cantidad > 1 ? x.total : 0) + _dias(x, nivel)).join('')}
    ${sugerencia}
    ${s.plegadas.length ? `${_tituloSemana(s.hayDespues ? 'Otras semanas' : 'Semanas anteriores', 0)}<ul class="dia-semanas" role="list">${s.plegadas.map(x => _semana(x, { nivel, delMes: total, oculto })).join('')}</ul>` : ''}
    <button type="button" class="dia-enlace dia-enlace--fin" data-action="gastos-ver-historial">Ver todo en Movimientos</button>`;
}
