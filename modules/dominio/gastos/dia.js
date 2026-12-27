/**
 * dia.js - Día a día en el teléfono (ADR 276): cuánto va en el mes y, debajo,
 * dos cuadros con uno abierto a la vez (ADR 317): lo gastado día por día y en
 * qué se va. `view.js` lo llama en vez de lo del computador. Lee S; no lo cambia. Las cuentas: `dia-datos.js`; lo que se
 * abre al tocar algo: `ui/recibo-gasto.js`.
 */

import { S } from '../../core/state.js';
import { TARJETA_PREFIJO, iconoDeCategoriaGasto, tonoDeCategoria } from '../../core/constants.js';
import { bancoAvatar } from '../../infra/bancos.js';
import { htmlCuadros } from '../../infra/cuadros.js';
import { categoriaALaVista, marcaPorNombre } from '../../infra/fila-pago.js';
import { icon, iconoCategoria, sello } from '../../infra/icons.js';
import { tejaMarca } from '../../infra/marcas.js';
import { mesBloque, nombreMes } from '../../infra/mes-bloque.js';
import { nivelActual } from '../../infra/nivel.js';
import { htmlOjoTarjeta, montosOcultos } from '../../infra/privacidad.js';
import { SALDO_MASCARA } from '../../infra/render.js';
import { esc, f, formateadorFecha, hoy, parteEnPorciento } from '../../infra/utils.js';
import { acomodo, limiteDeLaCategoria, piezasDelMes, rangoDeLaSemana, ritmoDelMes, semanasDelDia } from './dia-datos.js';
import { esDelDiaADia, gastosMes, totalGastos } from './logic.js';

/** Las filas de un día antes de "Ver N más". */
const FILAS_POR_DIA = 6;

/** Los días largos y las semanas que la persona abrió en esta visita. */
const _diasAbiertos = new Set();
const _semanasAbiertas = new Set();

export const abrirDia = fecha => _diasAbiertos.add(fecha);
export const alternarSemana = clave => { if (!_semanasAbiertas.delete(clave)) _semanasAbiertas.add(clave); };

/** Los dos cuadros; `para` dice para qué sirve el que está abierto. */
const CUADROS = [
  { id: 'historial', nombre: 'Historial', para: 'Lo que gastaste, día por día.' },
  { id: 'en-que', nombre: 'En qué se va', para: 'Dónde se te va más dinero.' },
];
const PRIMERO = CUADROS[0].id;
let _abierto = PRIMERO;
/** El que abre la próxima entrada a Día a día, si alguien lo pidió. */
let _pedido = null;

export const cuadroAbierto = () => _abierto;
export const abrirCuadro = (id = PRIMERO) => { _abierto = id; };
/** Un consejo de Inicio pide un cuadro antes de llevar a Día a día. */
export const pedirCuadro = id => { _pedido = id; };
/** Al entrar abre Historial, salvo que se haya pedido el otro. */
export const entrarADia = () => { _abierto = _pedido ?? PRIMERO; _pedido = null; };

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
    <div class="dia-cabeza portada">
      <p class="dia-cabeza__mes">Gastaste en <button type="button" class="dia-mes" data-action="dia-elegir-mes" aria-haspopup="dialog" aria-label="Cambiar de mes, ahora ${nombre}">${nombre}${icon('chevron-down')}</button></p>
      <p class="dia-cabeza__total">${_cifra(plata(totalGastos(delMes)), 'dia-total')}${htmlOjoTarjeta(montosOcultos('gast'), 'ojo-cifra')}</p>
      <p class="dia-cabeza__cuantos">${n ? 'Sin contar fijos ni deudas' : enCurso ? 'Todavía no hay gastos anotados' : 'Sin gastos anotados'}</p>
    </div>`;
}

const _prefijo = () => { const { anio, mes } = mesBloque(); return `${anio}-${String(mes + 1).padStart(2, '0')}`; };

// ── LOS DOS CUADROS (ADR 317 y 327) ────────────────────────────────────

function _cuadros(delMes) {
  const [mayor] = piezasDelMes(delMes);
  const datos = { historial: cuantosGastos(delMes.length), 'en-que': mayor?.categoria ?? mayor?.otras?.[0]?.categoria ?? '' };
  // La frase sale solo la primera vez que se ve cada cuadro.
  const explica = !(S.config?.cuadrosVistos ?? []).includes(_abierto);
  return `${htmlCuadros({
    accion: 'dia-cuadro', rotulo: 'Tus gastos, en dos partes', abierto: _abierto,
    cuadros: CUADROS.map(({ id, nombre }) => ({ id, nombre, dato: datos[id], icono: `sello-${id}` })),
  })}${explica ? `
    <p class="gru-para dia-para">${CUADROS.find(c => c.id === _abierto).para}</p>` : ''}`;
}

// ── EN QUÉ SE VA ─────────────────────────────────────────────────

const _palabraLarga = texto => Math.max(...texto.split(/\s+/).map(t => t.length));
/** Desde cuántas letras una cifra ya no cabe en media pantalla. */
const CIFRA_LARGA = 13;

const _icono = p => (p.categoria ? iconoCategoria(iconoDeCategoriaGasto(p.categoria, S.categoriasPersonalizadas ?? [])) : icon('mas'));

/** Debajo de la cifra más grande: que es donde más se va o, desde Intermedio, cuánto queda de su límite. */
function _pieDeLaGrande(limite, nivel) {
  if (nivel === 'principiante') return '<span>Es donde más se te va</span>';
  if (!limite) return '';
  return `<span>Quedan ${esc(plata(limite.queda))} de tu límite</span><span class="dia-barra" aria-hidden="true"><i style="width:${Math.min(100, (limite.gastado / limite.limite) * 100).toFixed(1)}%"></i></span>`;
}

/**
 * Una pieza. `forma`: `sola` (la única categoría), `grande` (la que más
 * lleva), `par` (la que casi empata con ella), `linea` (a lo ancho y baja) o
 * `''` (de a dos en un renglón).
 */
function _pieza(p, i, { nivel, oculto, forma }) {
  const nombre = p.categoria ?? `Otras ${p.otras.length}`;
  const monto = plata(p.total);
  const limite = p.categoria && !oculto ? limiteDeLaCategoria(p.categoria, { presupuestos: S.presupuestos, gastos: S.gastos ?? [], ...mesBloque() }) : null;
  const paso = Boolean(limite && limite.queda < 0);
  const pct = nivel === 'avanzado' && !oculto && forma !== 'sola' ? `<span class="dia-pieza__pct">${parteEnPorciento(p.pct, p.total, ' ')}</span>` : '';
  const fuerte = ['sola', 'grande', 'par'].includes(forma);
  const icono = `<span class="${fuerte ? 'parte-icono' : 'dia-pieza__icono'}" aria-hidden="true">${_icono(p)}</span>`;
  const titulo = `<span class="dia-pieza__nombre">${esc(nombre)}</span>`;
  const cifra = _cifra(monto, 'dia-pieza__monto');
  const dentro = {
    sola: `<span class="dia-pieza__arriba">${icono}${titulo}</span><span class="dia-pieza__abajo"><span>Por ahora, todo está aquí. Con más gastos verás cómo se reparte.</span></span>`,
    grande: `<span class="dia-pieza__arriba">${icono}${titulo}${pct}</span><span class="dia-pieza__abajo">${cifra}${paso ? '' : _pieDeLaGrande(limite, nivel)}</span>`,
    par: `<span class="dia-pieza__arriba">${icono}${pct}</span><span class="dia-pieza__abajo">${titulo}${cifra}</span>`,
    linea: `<span class="dia-pieza__arriba">${icono}${titulo}</span><span class="dia-pieza__fin">${pct}${cifra}</span>`,
    '': `<span class="dia-pieza__arriba">${icono}${pct}</span>${titulo}${cifra}`,
  }[forma];
  const sePaso = paso ? `<span class="dia-pieza__paso">${icon('alert')}<span>Te pasaste <b>${esc(plata(-limite.queda))}</b></span></span>` : '';
  return `
      <button type="button" class="dia-pieza${forma ? ` dia-pieza--${forma}` : ''}${fuerte ? ' dia-pieza--fuerte' : ''}${p.categoria || oculto ? '' : ' dia-pieza--otras'}" style="--parte-de:${Math.max(1, Math.round(p.parte * 1000))};--i:${i}${p.categoria ? `;--cat:var(--fk-cat-${tonoDeCategoria(p.categoria)})` : ''}"
              data-action="${p.categoria ? 'dia-categoria' : 'dia-otras'}"${p.categoria ? ` data-categoria="${esc(p.categoria)}"` : ''} aria-haspopup="dialog"
              aria-label="${esc(`${nombre}, ${oculto ? 'monto oculto' : monto}${pct ? `, ${p.pct > 0 ? p.pct : 'menos del 1'} por ciento` : ''}${paso ? `, te pasaste ${plata(-limite.queda)}` : ''}. Ver sus gastos`)}">
        ${dentro}${sePaso}
      </button>`;
}

const _VER_ANALISIS = `<ul class="dia-tarjeta dia-semanas dia-semanas--sola" role="list"><li><a class="dia-semana dia-semana--todo" href="#analisis">${sello('analisis')}<span class="dia-semana__textos"><b>Ver más en Análisis</b></span>${icon('chevron-right')}</a></li></ul>`;

function _enQueSeVa(delMes, nivel) {
  const piezas = piezasDelMes(delMes);
  if (!piezas.length) return '';
  const oculto = montosOcultos('gast');
  const { grandes, filas } = acomodo(piezas);
  // Con el ojo cerrado, el tamaño y el orden de lado también se callan: todas iguales.
  const enLinea = oculto || piezas.slice(grandes).some(p => plata(p.total).length >= CIFRA_LARGA);
  const formaDe = (i, fila) => (oculto ? 'linea'
    : piezas.length === 1 ? 'sola'
      : i < grandes ? (grandes === 2 ? 'par' : 'grande')
        : enLinea || fila.length === 1 ? 'linea' : '');
  const renglones = oculto ? piezas.map((_, i) => [i]) : filas;
  return `
    <h2 class="sr-only">En qué se va</h2>
    <div class="dia-piezas" role="group" aria-label="En qué se va: una pieza más grande te llevó más dinero">${renglones.map(fila => `
    <div class="dia-fila">${fila.map(i => _pieza(piezas[i], i, { nivel, oculto, forma: formaDe(i, fila) })).join('')}</div>`).join('')}
    </div>${nivel === 'avanzado' ? _ritmo(delMes) : ''}${_VER_ANALISIS}`;
}

/** Avanzado: cuánto por día y a cuánto se llegaría. */
function _ritmo(delMes) {
  const { anio, mes } = mesBloque();
  const r = ritmoDelMes(delMes, { anio, mes, hoyISO: hoy() });
  return `
    <div class="dia-tarjeta dia-media">
      <p><b>Promedio diario</b>${_cifra(plata(r.promedio), 'dia-ritmo__monto')}<span>En ${r.dias === 1 ? 'un día' : `${r.dias} días`} de ${nombreMes(mes).toLowerCase()}</span></p>
      ${r.estimado === null ? '' : `<p><span class="dia-ritmo__frase"><b>Es un estimado.</b> Si sigues gastando igual, llegarías a</span>${_cifra(plata(r.estimado), 'dia-ritmo__monto')}</p>`}
    </div>`;
}

const _CONTORNOS = `<div class="dia-piezas dia-piezas--vacias" aria-hidden="true">${[[1], [137, 135], [104, 167]].map(fila => `<div class="dia-fila">${fila.map(n => `<i style="--parte-de:${n}"></i>`).join('')}</div>`).join('')}</div>`;

function _sinGastos() {
  const { mes } = mesBloque();
  const enCurso = hoy().startsWith(_prefijo());
  const nunca = !(S.gastos ?? []).some(esDelDiaADia);
  const actual = nombreMes(new Date().getMonth()).toLowerCase();
  const [frase, accion, boton] = !enCurso ? [`No anotaste gastos en ${nombreMes(mes).toLowerCase()}.`, 'gastos-mes-actual', `Volver a ${actual}`]
    : [nunca ? 'Anota lo que gastas y aquí verás en qué se te va. Cada pieza crece con lo que le pones.' : `Cuando anotes algo en ${actual}, aquí verás en qué se te va.`, 'registrar-segun-seccion', 'Anotar un gasto'];
  return `${_CONTORNOS}
    <p class="dia-vacio">${frase}</p>
    <button type="button" class="ini-boton ini-boton--parte dia-vacio__boton" data-parte="gast" data-action="${accion}">${icon(accion === 'registrar-segun-seccion' ? 'boton-agrega' : 'boton-ir')}<span>${boton}</span></button>`;
}

/** Lo de arriba, que no se mueve al cambiar de cuadro: la cifra y los dos cuadros. */
export function htmlArriba() {
  const delMes = gastosDelDia();
  return _cabeza(delMes) + (delMes.length ? _cuadros(delMes) : _sinGastos());
}

// ── DÍA POR DÍA ──────────────────────────────────────────────────

/**
 * En qué fue: el logo de la empresa si Finko la conoce (ADR 281) o el dibujo de
 * su categoría. Con qué se pagó va aparte, junto al valor, para no tapar el
 * dibujo (ADR 353). `conQue`: con qué se pagó en su lugar, para una lista que ya
 * es de una categoría.
 * @returns {{ logo: string, banco: string }}
 */
function _logosDelGasto(g, conQue) {
  const c = (S.cuentas ?? []).find(x => x.id === g.cuentaId);
  const banco = c ? bancoAvatar(c.banco, c.icono) : g.consumoTC ? `<span class="dia-logo__tarjeta">${icon('deudas')}</span>` : '';
  const marca = marcaPorNombre(nombreDelGasto(g));
  const enCuadro = dibujo => `<span class="dia-logo" aria-hidden="true">${dibujo}</span>`;
  if (conQue && banco && !marca) return { logo: enCuadro(banco), banco: '' };
  const dibujo = marca ? tejaMarca(marca) : `<span class="dia-logo__de">${iconoCategoria(iconoDeCategoriaGasto(g.categoria ?? 'Otros', S.categoriasPersonalizadas ?? []))}</span>`;
  return { logo: enCuadro(dibujo), banco: banco && `<span class="dia-gasto__banco" aria-hidden="true">${banco}</span>` };
}

/** Cómo se llama un gasto: lo que la persona escribió, el negocio o su categoría. */
export const nombreDelGasto = g => [g.descripcion, g.nota, g.compra?.negocio].map(t => String(t ?? '').trim()).find(Boolean) ?? g.categoria ?? 'Otros';

/** De dónde salió, con el nombre del selector (`tc:` para una tarjeta). */
export const origenDelGasto = g => (g.consumoTC ? TARJETA_PREFIJO + g.compromisoId : g.cuentaId ?? '');

/**
 * La fila de un gasto. `sub`: lo que va debajo del nombre; sin él, un lector de
 * pantalla oye la categoría que el dibujo muestra. `enHoja`: en la hoja
 * de una categoría, con su flecha y con qué se pagó. `--p` es la palabra más
 * larga: el monto baja de renglón antes que partirla (un enlace sí se parte).
 */
export function htmlFilaGasto(g, sub, { enHoja = false } = {}) {
  const nombre = nombreDelGasto(g);
  const larga = Math.max(Math.min(16, _palabraLarga(nombre)), _palabraLarga(sub || ''));
  const { logo, banco } = _logosDelGasto(g, enHoja);
  const callada = !enHoja && !sub && g.categoria && g.categoria !== nombre ? `<span class="sr-only">, ${esc(g.categoria)}</span>` : '';
  return `
        <li><button type="button" class="dia-gasto" data-action="gasto-detalle" data-id="${esc(g.id)}" aria-haspopup="dialog">
          ${logo}
          <span class="dia-gasto__textos" style="--p:${larga}"><b>${esc(nombre)}</b>${callada}${sub && sub !== nombre ? `<span>${esc(sub)}</span>` : ''}</span>
          <span class="dia-gasto__fin">${banco}<b class="dia-gasto__monto">${esc(plata(g.monto))}</b>${enHoja ? icon('chevron-right') : ''}</span>
        </button></li>`;
}

const _diaDe = iso => new Date(`${iso}T12:00:00`);

/** "Hoy martes 22", "Ayer lunes 21" o "Sábado 19": lo primero, en el color de Gastos. */
function _nombreDelDia(iso) {
  const dias = Math.round((_diaDe(hoy()) - _diaDe(iso)) / 86_400_000);
  const semana = formateadorFecha('es-CO', { weekday: 'long' }).format(_diaDe(iso));
  const n = Number(iso.slice(8));
  if (dias === 0) return ['Hoy', `${semana} ${n}`];
  if (dias === 1) return ['Ayer', `${semana} ${n}`];
  return [semana[0].toUpperCase() + semana.slice(1), `${n}`];
}

function _dia({ fecha, items, total }) {
  const corto = items.length > FILAS_POR_DIA + 1 && !_diasAbiertos.has(fecha);
  const filas = corto ? items.slice(0, FILAS_POR_DIA) : items;
  const [dia, resto] = _nombreDelDia(fecha);
  return `
      <section class="dia-dia" aria-label="${dia} ${resto}">
        <h3><span><b>${dia}</b> ${resto}</span>${items.length > 1 ? `<span class="dia-dia__total">${esc(plata(total))}</span>` : ''}</h3>
        ${items.length ? `<ul class="alternan" role="list">${filas.map(g => htmlFilaGasto(g, categoriaALaVista(g.categoria, nombreDelGasto(g)))).join('')}</ul>` : '<p>No has anotado gastos</p>'}
        ${corto ? `<button type="button" class="dia-enlace dia-enlace--mas" data-action="gastos-dia-mas" data-fecha="${fecha}">Ver ${items.length - FILAS_POR_DIA} más${icon('chevron-down')}</button>` : ''}
      </section>`;
}

const _dias = (semana, clase = 'dia-tarjeta ') => `<div class="${clase}dia-dias">${semana.dias.map(_dia).join('')}</div>`;

function _semana(s, { nivel, delMes, oculto }) {
  const abierta = _semanasAbiertas.has(s.clave);
  return `
      <li>
        <button type="button" class="dia-semana" data-action="gastos-semana" data-semana="${s.clave}" aria-expanded="${abierta}">
          <span class="dia-semana__textos"><b>${rangoDeLaSemana(s)}</b><span>${cuantosGastos(s.cantidad)}</span>${nivel === 'avanzado' && !oculto && delMes > 0 ? `<span>${parteEnPorciento(Math.round((s.total / delMes) * 100), s.total, ' ')} del mes</span>` : ''}</span>
          <span class="dia-semana__fin"><b class="dia-semana__total">${esc(plata(s.total))}</b>${icon('chevron-down')}</span>
        </button>
        ${abierta ? _dias(s, '') : ''}
      </li>`;
}

const _tituloSemana = (texto, total) => `<div class="dia-titulo"><h2>${texto}</h2>${total > 0 ? `<b>${esc(plata(total))}</b>` : ''}</div>`;

const _VER_TODO = `<li><button type="button" class="dia-semana dia-semana--todo" data-action="gastos-ver-historial">${sello('movimientos')}<span class="dia-semana__textos"><b>Ver todo en Movimientos</b></span>${icon('chevron-right')}</button></li>`;

/** Lo de abajo: lo que lleva el cuadro abierto. */
export function htmlAbajo() {
  const delMes = gastosDelDia();
  if (!delMes.length) return '';
  return _abierto === 'en-que' ? _enQueSeVa(delMes, nivelActual()) : _historial(delMes, nivelActual());
}

/** Esta semana, las anteriores y la salida a Movimientos. */
function _historial(delMes, nivel) {
  const s = semanasDelDia(delMes, { ...mesBloque(), hoyISO: hoy() });
  const total = totalGastos(delMes);
  const oculto = montosOcultos('gast');
  return `
    ${_tituloSemana(s.titulo, s.abierta.total)}${_dias(s.abierta)}
    ${s.solas.map(x => _tituloSemana(rangoDeLaSemana(x), x.total) + _dias(x)).join('')}
    ${s.plegadas.length ? _tituloSemana(s.hayDespues ? 'Otras semanas' : 'Semanas anteriores', 0) : ''}
    <ul class="dia-tarjeta dia-semanas${s.plegadas.length ? '' : ' dia-semanas--sola'}" role="list">${s.plegadas.map(x => _semana(x, { nivel, delMes: total, oculto })).join('')}${_VER_TODO}</ul>`;
}
