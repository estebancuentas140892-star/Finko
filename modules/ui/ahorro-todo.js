/**
 * ahorro-todo.js - la lente Todo del bloque Ahorro (`#ahorro`).
 *
 * AHO.1a ([ADR 212](../../docs/DECISIONS/212-ahorro-del-lienzo.md) D2, revisa el
 * ADR 125): Ahorro abría en el fondo y ninguna pantalla decía cuánto tienes
 * guardado. Todo lo dice arriba, en la banda de marca, partido en las cuatro
 * formas (cada píldora lleva a su lente). Debajo: tus metas en un estante,
 * lo que pide tu atención (una reserva que vence pronto, una lista para usar,
 * el compromiso del fondo que falta) y los últimos aportes, con "Ver todos"
 * hacia Movimientos.
 *
 * Suma cuatro dominios, por eso vive en ui/ y no en uno de ellos (ADN 10: un
 * dominio no importa a otro; ui sí lee la lógica de todos). Las acciones de
 * cada fila son las de su dominio (`meta-detalle`, `aportar-apartado`,
 * `reiniciar-apartado`, `ahorro-nuevo-aporte`): nada de lo de acá muta S.
 *
 * Metas cuenta solo las metas en curso, como la franja de Metas: una meta
 * cumplida ya no es dinero que estés guardando para algo.
 */

import { S, EventBus } from '../core/state.js';
import { f, fechaLegible, hoy, esc } from '../infra/utils.js';
import { registrarRender, renderSmart, programarRender, SALDO_MASCARA_CUENTA } from '../infra/render.js';
import { montosOcultos } from '../infra/privacidad.js';
import { frecuenciaPrincipalIngresos } from '../infra/vencimientos.js';
import { registrarAccion } from './actions.js';
import {
  MODALIDADES_AHORRO, partirEtiquetaModalidad, calcularMontoTotalFondo, aportadoEnPeriodo, progresoCompromiso, tituloCompromiso,
} from '../dominio/ahorro/logic.js';
import {
  apartadosActivos, apartadosProximos, estaListoParaReiniciar, calcularAporteSugerido, planDeReferencia, diasHastaFecha,
} from '../dominio/apartados/logic.js';
import { glifoApartado, ritmoReserva } from '../dominio/apartados/detalle.js';
import { resumenMetas, ordenarMetasPorPlazo, calcularProgreso } from '../dominio/metas/logic.js';
import { figuraMeta } from '../dominio/metas/detalle.js';

/** Cuántas metas caben en el estante y cuántos aportes en la lista. */
const EN_ESTANTE = 3;
const ULTIMOS = 3;

/** Desde qué porcentaje una meta lleva "Casi" en el estante. */
const CASI = 80;

const _DIAS = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];

/** El ícono de cada forma de ahorro, en el orden de `MODALIDADES_AHORRO`. */
const _ICONO = { fondo: 'i-ahorro', apartados: 'i-apartados', metas: 'i-metas', inversion: 'i-inversion' };

const _svg = (id, clase = 'icon') => `<svg class="${clase}" aria-hidden="true"><use href="#${id}"/></svg>`;

/**
 * El día de un aporte: "Hoy", "Ayer" o "Martes 1 de dic".
 * @param {string} iso
 * @param {string} hoyISO
 * @returns {string}
 */
export function diaDelAporte(iso, hoyISO) {
  const d = String(iso ?? '').slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(d)) return '';
  const dias = diasHastaFecha(d, hoyISO);
  if (dias === 0) return 'Hoy';
  if (dias === -1) return 'Ayer';
  const [a, m, dd] = d.split('-').map(Number);
  return `${_DIAS[new Date(a, m - 1, dd).getDay()]} ${fechaLegible(d)}`;
}

/**
 * Lo que Todo pinta, sin DOM. Pura respecto al DOM: recibe el estado y la
 * fecha, así que se prueba sin app.
 *
 * @param {typeof S} [state=S]
 * @param {string} [hoyISO=hoy()]
 */
export function modeloAhorroTodo(state = S, hoyISO = hoy()) {
  const fondoCfg = state.ahorro?.fondoEmergencia ?? {};
  const aportesFondo = Array.isArray(state.ahorro?.aportes) ? state.ahorro.aportes : [];
  const fondo = fondoCfg.activo === true ? calcularMontoTotalFondo(fondoCfg.montoActual, aportesFondo) : 0;

  const reservasActivas = apartadosActivos(state.apartados ?? []);
  const reservas = reservasActivas.reduce((s, a) => s + Math.max(0, Number(a.montoActual) || 0), 0);
  const rm = resumenMetas(state.metas ?? []);
  const inversion = (state.inversiones ?? []).reduce((s, i) => s + Math.max(0, Number(i?.monto) || 0), 0);
  const porForma = { fondo, apartados: reservas, metas: rm.reunido, inversion };

  const { conPlazo, sinPlazo } = ordenarMetasPorPlazo(state.metas ?? []);
  const estante = [...conPlazo, ...sinPlazo].slice(0, EN_ESTANTE)
    .map(meta => ({ meta, pct: calcularProgreso(meta).porcentaje }));

  // Pide tu atención: lo que vence en 30 días y aún no está reunido, lo que
  // ya está listo para usar y el compromiso del fondo que falta.
  const atencion = [];
  for (const a of apartadosProximos(state.apartados ?? [], hoyISO)) {
    if (estaListoParaReiniciar(a)) continue;
    const ritmo = ritmoReserva(planDeReferencia(a, hoyISO));
    atencion.push({
      tipo: 'reserva', apartado: a, dias: diasHastaFecha(a.fechaObjetivo, hoyISO),
      atras: ritmo?.tono === 'warning' ? ritmo.texto : null,
      sugerido: calcularAporteSugerido(a, hoyISO)?.aportePorPeriodo ?? 0,
    });
  }
  for (const a of reservasActivas.filter(estaListoParaReiniciar)) atencion.push({ tipo: 'lista', apartado: a });
  const compromiso = Number(state.ahorro?.compromisoMensual) || 0;
  if (fondoCfg.activo === true && compromiso > 0) {
    const frecuencia = frecuenciaPrincipalIngresos(state.ingresos ?? []);
    const p = progresoCompromiso(compromiso, aportadoEnPeriodo(aportesFondo, hoyISO, frecuencia), hoyISO, frecuencia);
    if (p && !p.completo) {
      atencion.push({ tipo: 'compromiso', titulo: tituloCompromiso(frecuencia, hoyISO), faltante: p.faltante, dias: p.diasRestantes });
    }
  }

  // Los últimos aportes de las tres bolsas que los guardan (la inversión no
  // lleva aportes: su monto se edita).
  const cuentas = new Map((state.cuentas ?? []).map(c => [c.id, c.nombre]));
  const aportes = [];
  const sumar = (tipo, dueno, lista) => {
    for (const a of Array.isArray(lista) ? lista : []) {
      const monto = Number(a?.monto) || 0;
      if (monto <= 0 || typeof a?.fecha !== 'string') continue;
      aportes.push({ tipo, dueno, monto, fecha: a.fecha, desde: cuentas.get(a.cuentaId) ?? null });
    }
  };
  for (const meta of state.metas ?? []) sumar('meta', meta, meta.aportes);
  for (const ap of state.apartados ?? []) sumar('reserva', ap, ap.aportes);
  if (fondoCfg.activo === true) sumar('fondo', null, aportesFondo);
  aportes.sort((x, y) => (x.fecha < y.fecha ? 1 : x.fecha > y.fecha ? -1 : 0));

  return {
    total: fondo + reservas + rm.reunido + inversion,
    porForma,
    metas: { enCurso: rm.enCurso, porcentaje: rm.porcentaje, estante },
    atencion,
    aportes: aportes.slice(0, ULTIMOS),
  };
}

// ── HTML ─────────────────────────────────────────────────────────

function _banda(modelo, m) {
  const pildoras = MODALIDADES_AHORRO.map(mod => `
        <a class="ahorro-pildora" href="#${mod.seccion}">${_svg(_ICONO[mod.seccion])}
          <span><span class="ahorro-pildora__k">${esc(partirEtiquetaModalidad(mod).corto)}</span><span class="ahorro-pildora__v">${m(modelo.porForma[mod.seccion] ?? 0)}</span></span>
        </a>`).join('');
  return `
    <section class="ahorro-banda" aria-labelledby="ahorro-banda-rotulo">
      <p class="ahorro-banda__rotulo" id="ahorro-banda-rotulo">Tienes guardado</p>
      <p class="ahorro-banda__total">${m(modelo.total)}</p>
      <div class="ahorro-banda__pildoras">${pildoras}
      </div>
    </section>`;
}

function _estante({ enCurso, porcentaje, estante }) {
  if (enCurso === 0) return '';
  const frascos = estante.map(({ meta, pct }) => {
    const nombre = esc(meta.nombre ?? 'Meta');
    return `
        <button type="button" class="ahorro-frasco" data-action="meta-detalle" data-id="${esc(meta.id)}"
                aria-label="${nombre}: ${pct}% reunido">
          <span class="ahorro-frasco__fig" aria-hidden="true">${figuraMeta(meta, pct, 'estante')}</span>
          <span class="ahorro-frasco__pct" aria-hidden="true">${pct}%${pct >= CASI ? '<span class="ahorro-etiqueta">Casi</span>' : ''}</span>
          <span class="ahorro-frasco__nombre" aria-hidden="true">${nombre}</span>
        </button>`;
  }).join('');
  const mas = enCurso > EN_ESTANTE
    ? `<a class="ahorro-todo__mas" href="#metas">Ver tus ${enCurso} metas${_svg('i-chevron-right')}</a>`
    : '';
  return `
    <section class="ahorro-todo__sec" aria-labelledby="ahorro-metas-titulo">
      <div class="ahorro-todo__cab">
        <h2 class="ahorro-todo__titulo" id="ahorro-metas-titulo">Tus metas</h2>
        <span class="ahorro-todo__dato">${enCurso} en curso · ${porcentaje}% reunido</span>
      </div>
      <div class="ahorro-todo__tarjeta">
        <div class="ahorro-estante" style="--frascos:${estante.length}">
          <span class="ahorro-estante__tabla" aria-hidden="true"></span>${frascos}
        </div>${mas}
      </div>
    </section>`;
}

function _filaAtencion(it, m, oculto) {
  if (it.tipo === 'compromiso') {
    const quedan = it.dias <= 1 ? 'hoy cierra' : `quedan ${it.dias} días`;
    return `
        <article class="ahorro-fila list-item--detalle">
          <a class="list-item__detalle" href="#fondo" aria-label="Ver tu compromiso"></a>
          <span class="ahorro-fila__teja">${_svg('i-recurring')}</span>
          <div class="ahorro-fila__info">
            <p class="ahorro-fila__nombre">${esc(it.titulo)}</p>
            <p class="ahorro-fila__dato">Te faltan <strong>${m(it.faltante)}</strong> · ${quedan}</p>
          </div>
          <button type="button" class="bolsa-circulo" data-action="ahorro-nuevo-aporte" aria-label="Aportar al fondo">${_svg('i-plus')}</button>
        </article>`;
  }
  const a = it.apartado;
  const id = esc(a.id);
  const nombre = esc(a.nombre ?? 'Reserva');
  let datos;
  let boton;
  if (it.tipo === 'lista') {
    datos = '<p class="ahorro-fila__dato">Ya la reuniste: márcala cuando la uses</p>';
    boton = `<button type="button" class="bolsa-circulo bolsa-circulo--hecho" data-action="reiniciar-apartado" data-id="${id}"
                  aria-label="Ya usé ${nombre}">${_svg('i-check')}</button>`;
  } else {
    const cuando = it.dias === 0 ? 'Vence hoy' : `Vence el ${fechaLegible(a.fechaObjetivo)}, en ${it.dias} ${it.dias === 1 ? 'día' : 'días'}`;
    datos = `<p class="ahorro-fila__dato">${cuando}</p>${it.atras ? `<p class="ahorro-fila__dato ahorro-fila__dato--atras">${esc(it.atras)}</p>` : ''}`;
    const cuanto = it.sugerido > 0 && !oculto ? f(it.sugerido) : 'dinero';
    boton = `<button type="button" class="bolsa-circulo" data-action="aportar-apartado" data-id="${id}"
                  aria-label="Aportar ${cuanto} a ${nombre}">${_svg('i-plus')}</button>`;
  }
  return `
        <article class="ahorro-fila list-item--detalle">
          <button type="button" class="list-item__detalle" data-action="reserva-detalle" data-id="${id}" aria-label="Ver detalle: ${nombre}"></button>
          <span class="ahorro-fila__teja ahorro-fila__teja--glifo" aria-hidden="true">${glifoApartado(a)}</span>
          <div class="ahorro-fila__info">
            <p class="ahorro-fila__nombre">${nombre}</p>
            ${datos}
          </div>
          ${boton}
        </article>`;
}

function _atencion(atencion, m, oculto) {
  if (atencion.length === 0) return '';
  return `
    <section class="ahorro-todo__sec" aria-labelledby="ahorro-atencion-titulo">
      <div class="ahorro-todo__cab">
        <h2 class="ahorro-todo__titulo" id="ahorro-atencion-titulo">Pide tu atención</h2>
      </div>
      <div class="ahorro-todo__tarjeta">${atencion.map(it => _filaAtencion(it, m, oculto)).join('')}
      </div>
    </section>`;
}

function _filaAporte(ap, m, hoyISO) {
  let teja;
  let nombre;
  let lado;
  if (ap.tipo === 'meta') {
    const pct = calcularProgreso(ap.dueno).porcentaje;
    teja = `<span class="ahorro-fila__teja ahorro-fila__teja--metas" aria-hidden="true">${figuraMeta(ap.dueno, ap.dueno.completada ? 100 : pct, 'aporte')}</span>`;
    nombre = esc(ap.dueno.nombre ?? 'Meta');
  } else if (ap.tipo === 'reserva') {
    teja = `<span class="ahorro-fila__teja ahorro-fila__teja--glifo" aria-hidden="true">${glifoApartado(ap.dueno)}</span>`;
    nombre = esc(ap.dueno.nombre ?? 'Reserva');
  } else {
    teja = `<span class="ahorro-fila__teja" aria-hidden="true">${_svg('i-ahorro')}</span>`;
    nombre = 'Fondo de emergencia';
  }
  if (ap.tipo === 'fondo') lado = 'sigue en tus cuentas';
  else lado = ap.desde ? `desde ${esc(ap.desde)}` : '';
  const dia = diaDelAporte(ap.fecha, hoyISO);
  const monto = m(ap.monto);
  return `
        <div class="ahorro-fila ahorro-fila--aporte">
          ${teja}
          <div class="ahorro-fila__info">
            <div class="ahorro-fila__linea">
              <p class="ahorro-fila__nombre">${nombre}</p>
              <span class="ahorro-fila__monto${ap.tipo === 'meta' ? ' ahorro-fila__monto--metas' : ''}">${monto.startsWith('$') ? `+${monto}` : monto}</span>
            </div>
            <p class="ahorro-fila__dato">${[dia, lado].filter(Boolean).join(' · ')}</p>
          </div>
        </div>`;
}

function _aportes(aportes, m, hoyISO) {
  if (aportes.length === 0) return '';
  return `
    <section class="ahorro-todo__sec" aria-labelledby="ahorro-aportes-titulo">
      <div class="ahorro-todo__cab">
        <h2 class="ahorro-todo__titulo" id="ahorro-aportes-titulo">Últimos aportes</h2>
        <button type="button" class="ahorro-todo__enlace" data-action="ahorro-ver-aportes">Ver todos${_svg('i-chevron-right')}</button>
      </div>
      <div class="ahorro-todo__tarjeta">${aportes.map(ap => _filaAporte(ap, m, hoyISO)).join('')}
      </div>
    </section>`;
}

/**
 * El HTML de la lente Todo.
 * @param {ReturnType<typeof modeloAhorroTodo>} modelo
 * @param {boolean} oculto el ojo de la lente (`montosOcultos('ahorro')`).
 * @param {string} [hoyISO=hoy()]
 * @returns {string}
 */
export function htmlAhorroTodo(modelo, oculto, hoyISO = hoy()) {
  const m = (n) => (oculto ? SALDO_MASCARA_CUENTA : f(n));
  return `${_banda(modelo, m)}${_estante(modelo.metas)}${_atencion(modelo.atencion, m, oculto)}${_aportes(modelo.aportes, m, hoyISO)}`;
}

// ── INIT ─────────────────────────────────────────────────────────

function _pintar() {
  const panel = document.getElementById('panel-ahorro-todo');
  if (!panel) return;
  panel.innerHTML = htmlAhorroTodo(modeloAhorroTodo(), montosOcultos('ahorro'));
}

const _pintarSiToca = () => renderSmart(_pintar, 'ahorro');

/** Las colecciones que mueven alguna cifra de Todo. */
const _OBSERVA = new Set(['ahorro', 'metas', 'apartados', 'inversiones', 'cuentas', 'ingresos']);

/**
 * Registra el render y la acción "Ver todos". Se llama una vez desde
 * bootstrap.js.
 */
export function initAhorroTodo() {
  // "Ver todos": Movimientos con "Ahorro y metas" (fondo, reservas y metas).
  registrarAccion('ahorro-ver-aportes', () => EventBus.emit('movimientos:ver', { dominio: 'ahorro' }));

  registrarRender(_pintarSiToca);
  window.addEventListener('hashchange', _pintarSiToca);
  EventBus.on('state:change', ({ section } = {}) => {
    if (_OBSERVA.has(section)) programarRender(_pintarSiToca);
  });
  _pintarSiToca();
}
