/**
 * menu-mas.js - la pantalla "Más" del teléfono (Ubicarse, ADR 273).
 *
 * Tres grupos con nombre: "Tu dinero", "Tus fechas y tu resumen" y "Tú y
 * Finko". Cada parte lleva su color y su figura, y una línea que depende del
 * nivel: a Principiante le dice para qué sirve; a Intermedio, qué hay hoy; a
 * Avanzado, la cifra. Es una sección más (`#mas`), no una hoja: el botón atrás
 * vuelve a ella y la barra de abajo sigue a la vista.
 *
 * `lineasMas()` es pura respecto al DOM. "Guardar una copia" vive en
 * `ui/copia.js` y el buscador en `ui/buscar.js`.
 */

import { S, EventBus } from '../core/state.js';
import { f, esc, hoy, formateadorFecha, pideTodoElRenglon } from '../infra/utils.js';
import { icon } from '../infra/icons.js';
import { memoizar } from '../infra/memo.js';
import { montosOcultos } from '../infra/privacidad.js';
import { nivelActual, datosNivel } from '../infra/nivel.js';
import { pagosDeInicio } from '../infra/inicio.js';
import { esConsumo, saleDelIngreso } from '../infra/naturaleza.js';
import { parte } from '../infra/partes.js';
import { registrarRender, programarRender } from '../infra/render.js';
import { calcularTotalCuentas, cuentasActivas } from '../dominio/tesoreria/logic/cuentas.js';
import { esCuentaEfectivo } from '../dominio/tesoreria/logic/transferencias.js';
import { calcularResumen, calcularPendiente } from '../dominio/personales/logic.js';
import { repartirPorcentajes } from '../dominio/analisis/logic.js';
import { lineaCopia } from '../dominio/config/view.js';
import { MASCARA } from './inicio-mes.js';

/** Desde cuántas cuentas ya no se cuentan por separado los bancos y el efectivo. */
const MUCHAS_CUENTAS = 5;

const _pagos = memoizar(pagosDeInicio, ['compromisos', 'gastos'],
  (d) => [d.compromisos, d.gastos, d.hoyISO]);

/**
 * Los gastos de este mes: cuántos, cuánto salió y en qué más se gastó. Un
 * recorrido. Con las dos lentes del ADR 139: al total no entra la compra con
 * tarjeta (sale con su pago) ni lo que pagó una meta o una reserva, y a la categoría no entra el pago de una deuda,
 * como en Análisis.
 */
export function gastosDelMes(gastos, prefijo) {
  let cuantos = 0;
  let total = 0;
  let consumo = 0;
  const porCategoria = new Map();
  for (const g of gastos ?? []) {
    if (!String(g?.fecha).startsWith(prefijo)) continue;
    const monto = Number(g.monto) || 0;
    cuantos += 1;
    if (saleDelIngreso(g)) total += monto;
    if (!esConsumo(g)) continue;
    consumo += monto;
    porCategoria.set(g.categoria, (porCategoria.get(g.categoria) ?? 0) + monto);
  }
  let mayor = null;
  for (const [nombre, monto] of porCategoria) {
    if (nombre && monto > (mayor?.monto ?? 0)) mayor = { nombre, monto };
  }
  return { cuantos, total, consumo, mayor };
}
const _gastosDelMes = memoizar(gastosDelMes, ['gastos'], (gastos, prefijo) => [gastos, prefijo]);

const _plural = (n, uno, varios) => `${n.toLocaleString('es-CO')} ${n === 1 ? uno : varios}`;
const _enNombre = (c) => (esCuentaEfectivo(c) ? 'efectivo' : c.nombre);

/** "2 bancos y efectivo", "En Nequi", "9 cuentas". */
function _cuales(cuentas, avanzado) {
  if (cuentas.length === 1) return `En ${_enNombre(cuentas[0])}`;
  if (avanzado || cuentas.length >= MUCHAS_CUENTAS) return `${cuentas.length} cuentas`;
  const efectivo = cuentas.filter(esCuentaEfectivo).length;
  const bancos = cuentas.length - efectivo;
  if (bancos === 0) return `${efectivo} cuentas`;
  return `${_plural(bancos, 'banco', 'bancos')}${efectivo ? ' y efectivo' : ''}`;
}

/** "87 % en Bancolombia, 10 % en Nequi y 3 % en efectivo". */
function _reparto(cuentas, partes) {
  const lista = cuentas.map((c, i) => ({ nombre: _enNombre(c), pct: partes[i] })).filter(p => p.pct > 0);
  const dichas = lista.length > 3 ? lista.slice(0, 2) : lista;
  const resto = lista.length - dichas.length;
  const frases = dichas.map(p => `${p.pct}\u00a0% en ${p.nombre}`);
  if (resto > 0) frases.push(`${100 - dichas.reduce((s, p) => s + p.pct, 0)}\u00a0% en ${resto} más`);
  return frases.length > 1 ? `${frases.slice(0, -1).join(', ')} y ${frases.at(-1)}` : '';
}

/** "Hoy toca Arriendo", "El sábado toca Arriendo". */
function _toca(pago, fecha) {
  if (pago.dias === 0) return `Hoy toca ${pago.descripcion || 'un pago'}`;
  if (pago.dias === 1) return `Mañana toca ${pago.descripcion || 'un pago'}`;
  const dia = new Date(fecha.getFullYear(), fecha.getMonth(), fecha.getDate() + pago.dias);
  return `El ${formateadorFecha('es-CO', { weekday: 'long' }).format(dia)} toca ${pago.descripcion || 'un pago'}`;
}

/**
 * Lo que dice cada parte de Más.
 *
 * @param {typeof S} [state]
 * @param {string} [hoyISO] YYYY-MM-DD
 */
export function lineasMas(state = S, hoyISO = hoy()) {
  const nivel = nivelActual(state.config);
  const [principiante, avanzado] = [nivel === 'principiante', nivel === 'avanzado'];
  // Mientras nadie toque el ojo de Más, no se destapa lo que otra sección tapó.
  const conOjo = Object.hasOwn(state.config?.ocultarPorSeccion ?? {}, 'mas');
  const m = (valor, seccion = 'mas') => (montosOcultos(conOjo ? 'mas' : seccion, state.config) ? MASCARA : f(valor));
  const [anio, mes, dia] = hoyISO.split('-').map(Number);
  const fecha = new Date(anio, mes - 1, dia);

  // Mis cuentas: el total y dónde está. La barra es una parte por cuenta.
  const cuentas = [...cuentasActivas(state.cuentas ?? [])].sort((a, b) => (b.saldo || 0) - (a.saldo || 0));
  const partes = repartirPorcentajes(cuentas.map(c => Math.max(0, Number(c.saldo) || 0)));
  const tesoreria = cuentas.length === 0
    ? { vacia: 'Dinos dónde está tu dinero y Finko lo suma.' }
    : {
      total: m(calcularTotalCuentas(state.cuentas), 'tesoreria'),
      cuales: _cuales(cuentas, avanzado),
      barra: partes.filter(p => p > 0),
      reparto: avanzado ? _reparto(cuentas, partes) : '',
    };

  const mesActual = _gastosDelMes(state.gastos, hoyISO.slice(0, 7));
  let movimientos = avanzado ? 'Entradas, salidas y traslados' : parte('movimientos').para;
  if (!principiante && mesActual.cuantos > 0) {
    movimientos = _plural(mesActual.cuantos, 'gasto', 'gastos')
      + (avanzado ? `, ${m(Math.round(mesActual.total / dia), 'movimientos')} al día` : ' este mes');
  }

  // Me deben: el mismo total que muestra su sección.
  let personales = parte('personales').para;
  if (!principiante) {
    const porCobrar = calcularResumen(state.personales ?? [], fecha).totalPendiente ?? 0;
    const quienes = new Set((state.personales ?? []).filter(p => calcularPendiente(p, fecha) > 0).map(p => p.persona));
    if (porCobrar <= 0) personales = '¿Prestaste dinero? Anótalo aquí';
    else if (avanzado) personales = `Te deben ${m(porCobrar, 'personales')}`;
    else if (quienes.size === 1) personales = `${[...quienes][0]} te debe ${m(porCobrar, 'personales')}`;
    else personales = `${quienes.size} personas te deben ${m(porCobrar, 'personales')}`;
  }

  // Calendario: lo vencido va en su aviso; la línea habla de lo que viene.
  const pagos = _pagos({ compromisos: state.compromisos ?? [], gastos: state.gastos ?? [], hoyISO });
  const vencidos = pagos.ahora.filter(p => p.dias < 0).length;
  const vienen = [...pagos.ahora.filter(p => p.dias === 0), ...pagos.delMes, ...pagos.despues];
  const semana = vienen.filter(p => p.dias <= 7);
  let agenda = parte('agenda').para;
  if (avanzado) {
    const falta = [...pagos.ahora, ...pagos.delMes].reduce((s, p) => s + p.monto, 0);
    if (falta > 0) agenda = `Salen ${m(falta, 'agenda')} hasta el ${new Date(anio, mes, 0).getDate()}`;
  } else if (!principiante && semana.length > 0) {
    agenda = semana.length === 1 ? _toca(semana[0], fecha) : `${semana.length} por pagar esta semana`;
  }

  let analisis = parte('analisis').para;
  if (!principiante && mesActual.mayor) {
    analisis = avanzado
      ? `${mesActual.mayor.nombre}: ${Math.round((mesActual.mayor.monto / mesActual.consumo) * 100)}\u00a0% de tus gastos`
      : `${mesActual.mayor.nombre} es tu mayor gasto`;
  }

  return {
    tesoreria, movimientos, personales, agenda, vencidos, analisis,
    copia: lineaCopia(state.config?.ultimoRespaldoISO, hoyISO),
    config: `Nivel ${datosNivel(nivel).nombre}, avisos, familia y datos`,
    // Las figuras se llenan cuando ya hay algo que contar.
    conGastos: mesActual.cuantos > 0,
    conPagos: semana.length > 0 ? semana[0].dias : null,
  };
}

// ── LAS FIGURAS ──────────────────────────────────────────────────

const _FIGURA = {
  movimientos: ({ conGastos }) => `<span class="mas-fig mas-fig--renglones">${'<i></i>'.repeat(conGastos ? 3 : 1)}</span>`,
  personales: () => '<svg class="mas-fig" width="72" height="36" viewBox="0 0 92 46" fill="none"><path d="M0 18C0 8 8 0 18 0h14a4 4 0 0 1 4 4v24c0 10-8 18-18 18H4a4 4 0 0 1-4-4z" fill="currentColor"/><path d="M88 23H50M61 11L49 23l12 12" stroke="currentColor" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  // Los siete días que vienen: se llena el del próximo pago.
  agenda: ({ conPagos }) => `<span class="mas-fig mas-fig--dias">${Array.from({ length: 7 }, (_, i) => `<i${conPagos === i || (i === 6 && conPagos === 7) ? ' class="es-dia"' : ''}></i>`).join('')}</span>`,
  analisis: ({ conGastos }) => `<span class="mas-fig mas-fig--barras">${'<i></i>'.repeat(conGastos ? 5 : 1)}</span>`,
};

function _htmlParte(id, linea, d) {
  const aviso = id === 'agenda' && d.vencidos > 0
    ? `<span class="mas-vencido">${icon('alert')}${_plural(d.vencidos, 'vencido', 'vencidos')}</span>` : '';
  return `
        <a class="mas-parte" data-parte="${id}" href="#${id}">
          <span class="mas-parte__figura" aria-hidden="true">${_FIGURA[id](d)}</span>
          <span class="mas-parte__textos"><span class="mas-parte__nombre">${parte(id).nombre}</span><span class="mas-parte__linea">${esc(linea)}</span>${aviso}</span>
        </a>`;
}

/** Dos partes en un renglón, o una debajo de otra si lo que dicen no cabe en media. */
const _htmlPareja = (ids, d) => `
      <div class="mas-pareja ${ids.some(id => pideTodoElRenglon(d[id])) ? 'juntas' : 'juntas-en-dos'}">${ids.map(id => _htmlParte(id, d[id], d)).join('')}
      </div>`;

function _htmlCuentas(t) {
  if (t.vacia) {
    return `
      <a class="mas-parte mas-cuentas" data-parte="tesoreria" href="#tesoreria">
        <span class="mas-parte__nombre">Mis cuentas</span><span class="mas-cuentas__vacia">${t.vacia}</span>
      </a>`;
  }
  return `
      <a class="mas-parte mas-cuentas" data-parte="tesoreria" href="#tesoreria">
        <span class="mas-cuentas__cabeza"><span class="mas-parte__nombre">Mis cuentas</span><span class="mas-cuentas__cuales">${esc(t.cuales)}</span></span>
        <span class="mas-cuentas__total" data-cabe="tarjeta">${t.total}</span>
        ${t.barra.length ? `<span class="mas-cuentas__barra" aria-hidden="true">${t.barra.map(p => `<i style="flex-grow:${p}"></i>`).join('')}</span>` : ''}
        ${t.reparto ? `<span class="mas-parte__linea">${esc(t.reparto)}</span>` : ''}
      </a>`;
}

/** El contenido de Más. Puro respecto al DOM. */
export function htmlMas(d, aviso = null) {
  const estadoCopia = { falta: icon('alert'), bien: icon('check'), '': '' }[d.copia.estado];
  return `
    <button type="button" class="mas-buscar portada" data-action="buscar-abrir" aria-haspopup="dialog">${icon('search')}<span>Busca en todo Finko</span></button>
    ${aviso ? `<div class="mas-aviso"><span class="mas-aviso__icono">${icon('check')}</span><p><b>${esc(aviso.titulo)}</b>${esc(aviso.texto)}</p></div>` : ''}
    <section class="mas-grupo" aria-labelledby="mas-dinero">
      <h2 class="mas-grupo__titulo" id="mas-dinero">Tu dinero</h2>${_htmlCuentas(d.tesoreria)}${_htmlPareja(['movimientos', 'personales'], d)}
    </section>
    <section class="mas-grupo" aria-labelledby="mas-fechas">
      <h2 class="mas-grupo__titulo" id="mas-fechas">Tus fechas y tu resumen</h2>${_htmlPareja(['agenda', 'analisis'], d)}
    </section>
    <section class="mas-grupo" aria-labelledby="mas-finko">
      <h2 class="mas-grupo__titulo" id="mas-finko">Tú y Finko</h2>
      <button type="button" class="mas-renglon${d.copia.estado === 'bien' ? ' mas-renglon--bien' : ''}" data-parte="copia" data-action="copia-abrir" aria-haspopup="dialog">
        ${icon('download', 'icon mas-renglon__icono')}
        <span class="mas-parte__textos"><span class="mas-renglon__nombre">Guardar una copia</span><span class="mas-parte__linea">${estadoCopia}<span>${d.copia.texto}</span></span></span>
        ${icon('chevron-right', 'icon mas-renglon__ir')}
      </button>
      <a class="mas-renglon" data-parte="config" href="#config">
        ${icon('ajustes', 'icon mas-renglon__icono')}
        <span class="mas-parte__textos"><span class="mas-renglon__nombre">Ajustes</span><span class="mas-parte__linea"><span>${esc(d.config)}</span></span></span>
        ${icon('chevron-right', 'icon mas-renglon__ir')}
      </a>
    </section>`;
}

/** Un aviso verde arriba, hasta salir de la pantalla. */
let _aviso = null;
export function avisarEnMas(aviso) {
  _aviso = aviso;
  renderMas();
}

const _aLaVista = () => location.hash === '#mas';

/** Pinta Más si está a la vista. */
export function renderMas() {
  const panel = document.getElementById('panel-mas');
  if (!panel || !_aLaVista()) return;
  const html = htmlMas(lineasMas(), _aviso);
  // Igual que antes: no se toca, para no soltar el foco.
  if (panel.dataset.pintado === html) return;
  panel.innerHTML = html;
  panel.dataset.pintado = html;
}

/** Deja hechos los cálculos en idle, para que el primer toque en "Más" sea inmediato. */
export function precalentarMas() {
  lineasMas();
}

/** Más es del teléfono: al ensanchar la ventana, Inicio. */
function _soloTelefono() {
  if (_aLaVista() && _ANCHO?.matches) location.replace('#dash');
}
const _ANCHO = globalThis.matchMedia?.('(min-width: 1024px)') ?? null;

/** Se llama una sola vez desde bootstrap.js. */
export function initMenuMas() {
  const alLlegar = () => { _soloTelefono(); renderMas(); };
  alLlegar();
  window.addEventListener('hashchange', () => {
    if (!_aLaVista()) _aviso = null;
    alLlegar();
  });
  _ANCHO?.addEventListener?.('change', _soloTelefono);
  registrarRender(renderMas);
  EventBus.on('state:change', () => { if (_aLaVista()) programarRender(renderMas); });
}
