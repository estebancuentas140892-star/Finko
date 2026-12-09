/**
 * apartados/detalle.js - la hoja de una reserva y su fila en el teléfono
 * (ADR 133 D4).
 *
 * El tablero "rediseño2" lleva cada reserva a una fila compacta: su emoji, lo
 * reunido de lo que necesita, la fecha, la barra con la rayita de dónde
 * deberías ir hoy y, si va atrás, cuántos aportes; a la derecha un círculo
 * "+" que abre "Aportar" (o un visto si ya está lista). Tocar la fila abre esta
 * hoja con lo que la tarjeta grande decía: cuánto reponer, cuándo vence, el
 * plan y lo que falta, la recurrencia como interruptor y las acciones de
 * siempre. Desde 1024px sigue la tarjeta (DIS.15).
 *
 * Las acciones viajan por `registrar-abrir`: cierra la hoja y recién ahí abre
 * el aporte, el formulario o la confirmación, con el mismo `data-id`. El
 * interruptor de la recurrencia actúa sin cerrar la hoja.
 *
 * Puede leer S. No puede mutarlo.
 */

import { f, fechaLegible, hoy, esc as _esc } from '../../infra/utils.js';
import { iconoCategoria } from '../../infra/icons.js';
import { SALDO_MASCARA_CUENTA } from '../../infra/render.js';
import { estadoDeBolsa, diasHastaFecha } from '../../infra/bolsas.js';
import { fechasAportePlan } from '../../infra/vencimientos.js';
import { htmlCifraViva, htmlCaminoViva, htmlLineaViva, htmlFichaViva, htmlBarraViva, htmlConsecuenciaViva } from '../../ui/tarjeta-viva.js';
import {
  estaListoParaReiniciar,
  calcularProgreso,
  calcularAporteSugerido,
  planDeReferencia,
  etiquetaPeriodoMeses,
  PERIODO_RECURRENCIA_DEFAULT,
  ICONO_APARTADO_DEFAULT,
  reiniciarCiclo,
} from './logic.js';
import { montosOcultos } from '../../infra/privacidad.js';
import { lugarGuardado } from '../../infra/guardado-en.js';
import { S } from '../../core/state.js';

/** Hasta cuántos días la fecha dice además "en N días" (dos veces el umbral de 30). */
const DIAS_CON_CUENTA = 60;

const _icono = (id) => `<svg class="icon" aria-hidden="true"><use href="#${id}"/></svg>`;

/** El emoji o el símbolo de la reserva (mismo criterio que la tarjeta). */
export function glifoApartado(apartado) {
  const valor = apartado.icono ?? ICONO_APARTADO_DEFAULT;
  return /^[a-z]-/.test(valor) ? iconoCategoria(valor) : _esc(valor);
}

/**
 * La fecha como la dice la fila: "10 de dic, en 27 días", "vence hoy",
 * "venció hace 3 días", o solo la fecha cuando falta mucho.
 *
 * @param {string|null} fechaISO
 * @param {number|null} dias
 * @returns {string}
 */
export function cuandoReserva(fechaISO, dias) {
  if (!fechaISO || dias === null) return 'sin fecha';
  if (dias === 0) return `${fechaLegible(fechaISO)}, vence hoy`;
  if (dias < 0) return `${fechaLegible(fechaISO)}, venció hace ${Math.abs(dias)} ${dias === -1 ? 'día' : 'días'}`;
  if (dias <= DIAS_CON_CUENTA) return `${fechaLegible(fechaISO)}, en ${dias} ${dias === 1 ? 'día' : 'días'}`;
  return fechaLegible(fechaISO);
}

/**
 * Si va atrás o adelante del plan, en aportes enteros: la misma regla del
 * veredicto de la tarjeta (calla por debajo de un aporte de diferencia).
 *
 * @param {ReturnType<typeof planDeReferencia>} plan
 * @returns {{ texto: string, tono: 'warning'|'ok' } | null}
 */
export function ritmoReserva(plan) {
  if (!plan) return null;
  const n = Math.abs(plan.delta);
  const cuantos = n === 1 ? 'un aporte' : `${n} aportes`;
  if (plan.delta <= -1) return { texto: `Vas ${cuantos} atrás`, tono: 'warning' };
  if (plan.delta >= 1) return { texto: `Vas ${cuantos} adelante`, tono: 'ok' };
  return null;
}

/** La barra con la rayita de dónde deberías ir hoy (`planPct`). */
function _barra(pct, planPct, clase) {
  const rayita = planPct === null || planPct >= 100 ? '' : `<i style="left:${planPct}%"></i>`;
  return `<span class="${clase}" aria-hidden="true"><span style="width:${pct}%"></span>${rayita}</span>`;
}

/**
 * La fila de una reserva en el teléfono. La fila entera abre su hoja
 * (`reserva-detalle`); el círculo de la derecha aporta, o la marca como usada
 * si ya está lista.
 *
 * @param {import('../../core/state.js').Apartado} apartado
 * @param {boolean} oculto `S.config.ocultarSaldo` (R20).
 * @returns {string}
 */
export function htmlFilaReserva(apartado, oculto) {
  const hoyISO = hoy();
  const id     = _esc(apartado.id);
  const nombre = _esc(apartado.nombre ?? 'Reserva');
  const m      = (n) => (oculto ? SALDO_MASCARA_CUENTA : f(n));
  const acumulado = Number(apartado.montoActual) || 0;
  const objetivo  = Number(apartado.montoObjetivo) || 0;
  const listo  = estaListoParaReiniciar(apartado);
  const { pct, planPct, dias } = estadoDeBolsa(apartado, hoyISO);

  let dato;
  let estado = '';
  let boton;
  if (listo) {
    dato = `<span class="reserva-fila__lista">Lista</span> · <span class="reserva-fila__cifra">${m(acumulado)}</span>${apartado.fechaObjetivo ? ` · ${fechaLegible(apartado.fechaObjetivo)}` : ''}`;
    boton = `
      <button type="button" class="bolsa-circulo bolsa-circulo--hecho" data-action="reiniciar-apartado" data-id="${id}"
              aria-label="Ya usé ${nombre}">${_icono('i-check')}</button>`;
  } else {
    const repite = apartado.recurrente
      ? ` · ${_esc(etiquetaPeriodoMeses(apartado.periodoMeses ?? PERIODO_RECURRENCIA_DEFAULT))}`
      : '';
    dato = `<strong>${m(acumulado)}</strong> de <span class="reserva-fila__cifra">${m(objetivo)}</span> · ${cuandoReserva(apartado.fechaObjetivo, dias)}${repite}`;
    const ritmo = ritmoReserva(planDeReferencia(apartado, hoyISO));
    if (ritmo) estado = `<p class="reserva-fila__estado reserva-fila__estado--${ritmo.tono}">${ritmo.texto}</p>`;
    const sugerido = calcularAporteSugerido(apartado, hoyISO);
    const cuanto = sugerido?.aportePorPeriodo > 0 && !oculto ? f(sugerido.aportePorPeriodo) : 'dinero';
    boton = `
      <button type="button" class="bolsa-circulo" data-action="aportar-apartado" data-id="${id}"
              aria-label="Aportar ${cuanto} a ${nombre}">${_icono('i-plus')}</button>`;
  }

  return `
    <article class="reserva-fila list-item--detalle" data-id="${id}" data-dom="ahorro">
      <button type="button" class="list-item__detalle" data-action="reserva-detalle" data-id="${id}"
              aria-label="Ver detalle: ${nombre}"></button>
      <span class="reserva-fila__glifo" aria-hidden="true">${glifoApartado(apartado)}</span>
      <div class="reserva-fila__info">
        <p class="reserva-fila__nombre">${nombre}</p>
        <p class="reserva-fila__dato">${dato}</p>
        ${listo ? '' : _barra(pct, planPct, 'reserva-fila__barra')}
        ${estado}
      </div>${boton}
    </article>`;
}

/**
 * HTML de la hoja de una reserva. El título lleva el id que nombra a la hoja
 * (`#modal-detalle-fila`, `aria-labelledby`).
 *
 * @param {import('../../core/state.js').Apartado} apartado
 * @returns {string}
 */
export function htmlDetalleApartado(apartado) {
  const hoyISO = hoy();
  const oculto = montosOcultos('apartados');
  const m      = (n) => (oculto ? SALDO_MASCARA_CUENTA : f(n));
  const id     = _esc(apartado.id);
  const nombre = _esc(apartado.nombre ?? 'Reserva');
  const acumulado = Number(apartado.montoActual) || 0;
  const objetivo  = Number(apartado.montoObjetivo) || 0;
  const listo  = estaListoParaReiniciar(apartado);
  const { faltante, completado } = calcularProgreso(apartado);
  const { pct, planPct, dias } = estadoDeBolsa(apartado, hoyISO);
  const plan     = planDeReferencia(apartado, hoyISO);
  const sugerido = listo ? null : calcularAporteSugerido(apartado, hoyISO);

  const leyenda = `
    <p class="detalle-reserva__leyenda">
      <span><i class="detalle-reserva__punto" aria-hidden="true"></i>Reunido: ${pct}%</span>
      ${planPct !== null && !listo ? `<span><i class="detalle-reserva__raya" aria-hidden="true"></i>Deberías ir en ${planPct}% hoy</span>` : ''}
    </p>`;

  let veredicto = '';
  if (listo) {
    veredicto = `<p class="detalle-reserva__veredicto">Ya la reuniste. Cuando pagues, márcala como usada y arranca el ciclo siguiente.</p>`;
  } else if (plan && plan.delta <= -1) {
    const n = Math.abs(plan.delta);
    veredicto = `<p class="detalle-reserva__veredicto detalle-reserva__veredicto--warning">Vas ${n === 1 ? 'un aporte' : `${n} aportes`} atrás. Repón ${m(plan.cuotaPrevista * n)} y quedas al día.</p>`;
  } else if (plan && plan.delta >= 1) {
    const n = plan.delta;
    veredicto = `<p class="detalle-reserva__veredicto detalle-reserva__veredicto--ok">Vas ${n === 1 ? 'un aporte' : `${n} aportes`} adelante.</p>`;
  }

  const vence = !apartado.fechaObjetivo
    ? 'Sin fecha'
    : dias === null ? fechaLegible(apartado.fechaObjetivo)
      : dias === 0 ? `${fechaLegible(apartado.fechaObjetivo)} · hoy`
        : dias < 0 ? `${fechaLegible(apartado.fechaObjetivo)} · hace ${Math.abs(dias)} ${dias === -1 ? 'día' : 'días'}`
          : `${fechaLegible(apartado.fechaObjetivo)} · en ${dias} ${dias === 1 ? 'día' : 'días'}`;
  const datos = [
    ['Vence', vence],
    sugerido && ['Tu plan', `${sugerido.numPeriodos} ${sugerido.numPeriodos === 1 ? 'aporte' : 'aportes'} de ${m(sugerido.aportePorPeriodo)} ${_esc(sugerido.etiquetaPeriodo)}`],
    !apartado.fechaObjetivo && ['Tu plan', 'Ponle fecha y Finko calcula cuánto separar en cada aporte'],
    ['Te faltan', m(faltante)],
    // AH.9 (ADR 174 D3): "Guardado en Nequi, bolsillo SOAT".
    lugarGuardado(apartado.guardadoEn, S.cuentas) && ['Guardado en', _esc(lugarGuardado(apartado.guardadoEn, S.cuentas))],
  ].filter(Boolean).map(([k, v]) => `
      <div class="detalle-gasto__dato"><dt>${k}</dt><dd>${v}</dd></div>`).join('');

  const periodo = _esc(etiquetaPeriodoMeses(apartado.periodoMeses ?? PERIODO_RECURRENCIA_DEFAULT));
  const recurrente = apartado.recurrente === true;
  // Apagar la recurrencia de una reserva ya reunida pide confirmar (se va de
  // la lista): esa confirmación no se apila sobre la hoja, la cierra primero.
  const accionSwitch = recurrente && completado
    ? 'data-action="registrar-abrir" data-target-action="toggle-recurrente-apartado"'
    : 'data-action="toggle-recurrente-apartado"';
  const interruptor = `
    <label class="detalle-reserva__repite" for="reserva-repite-${id}">
      ${_icono('i-recurring')}
      <span class="detalle-reserva__repite-textos">
        <span class="detalle-reserva__repite-titulo">Se repite ${periodo}</span>
        <span class="detalle-reserva__repite-sub">Cuando la uses, vuelve a empezar sola</span>
      </span>
      <span class="toggle">
        <input id="reserva-repite-${id}" type="checkbox" role="switch"${recurrente ? ' checked' : ''}
               ${accionSwitch} data-id="${id}" />
        <span class="toggle__track" aria-hidden="true"></span>
      </span>
    </label>`;

  const boton = (accion, etiqueta, clase) => `
        <button type="button" class="${clase} detalle-fila__accion" data-dom="ahorro"
                data-action="registrar-abrir" data-target-action="${accion}" data-id="${id}">${etiqueta}</button>`;
  const principal = listo
    ? boton('reiniciar-apartado', `${_icono('i-check')}Ya la usé`, 'btn-dominio btn-dominio--bloque')
    : completado ? ''
      : boton('aportar-apartado', `${_icono('i-plus')}${sugerido?.aportePorPeriodo > 0 && !oculto ? `Aportar ${f(sugerido.aportePorPeriodo)}` : 'Aportar'}`, 'btn-dominio btn-dominio--bloque');

  return `
    <div class="detalle-fila__cabeza" data-reserva-id="${id}">
      <div class="detalle-fila__icono reserva-fila__glifo" aria-hidden="true">${glifoApartado(apartado)}</div>
      <div class="detalle-fila__textos">
        <h2 class="detalle-fila__titulo" id="detalle-fila-titulo">${nombre}</h2>
        <p class="detalle-fila__sub">Reserva</p>
      </div>
    </div>
    <div class="detalle-limite__cifra">
      <p class="detalle-fila__monto">${m(acumulado)}</p>
      <span class="detalle-limite__tope">de ${m(objetivo)}</span>
    </div>
    ${_barra(pct, listo ? null : planPct, 'detalle-reserva__barra')}
    ${leyenda}
    ${veredicto}
    <dl class="detalle-gasto__datos">${datos}
    </dl>
    ${interruptor}
    <div class="detalle-fila__acciones detalle-compromiso__acciones">${principal}${boton('editar-apartado', `${_icono('i-edit')}Editar la reserva`, 'btn btn-secondary')}
    </div>
    <div class="detalle-fila__peligro">${boton('eliminar-apartado', `${_icono('i-trash')}Eliminar esta reserva`, 'btn btn-ghost detalle-fila__accion--peligro')}
      <p class="detalle-gasto__al-borrar">Te pediremos confirmar.</p>
    </div>`;
}

// ── AHO.4f (ADR 216 D10): la reserva nueva con la tarjeta viva ────

const _MES_LARGO = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];

/** "15 mar": la fecha corta del final del camino. */
function _fechaCamino(iso) {
  return `${Number(iso.slice(8, 10))} ${_MES_LARGO[Number(iso.slice(5, 7)) - 1].slice(0, 3)}`;
}

const _CADA = { Diario: 'Cada día', Semanal: 'Cada semana', Quincenal: 'Cada quincena', Mensual: 'Cada mes' };

/**
 * "Cada mes": cada cuánto aportas, como lo dice la ficha de la tarjeta y su
 * pregunta (AHO.4f).
 * @param {string} frecuencia una de `FRECUENCIAS_APORTE`.
 * @returns {string}
 */
export function cadaFrecuencia(frecuencia) {
  return _CADA[frecuencia] ?? _CADA.Mensual;
}

/**
 * "15 de marzo" o, a 330 días o más, "15 de marzo de 2028": la fecha de la
 * ficha de la tarjeta y del aviso (AHO.4f).
 * @param {string} iso
 * @param {string} [hoyISO=hoy()]
 * @returns {string}
 */
export function fechaCortaReserva(iso, hoyISO = hoy()) {
  const lejos = (diasHastaFecha(iso, hoyISO) ?? 0) >= 330;
  return `${Number(iso.slice(8, 10))} de ${_MES_LARGO[Number(iso.slice(5, 7)) - 1]}${lejos ? ` de ${iso.slice(0, 4)}` : ''}`;
}

/**
 * La tarjeta viva de "Nueva reserva" (AHO.4f, ADR 216 D10): lo que dice
 * cada pieza mientras se responde. La teja con el ícono de Finko del pago
 * (punteada hasta que se elige), la cifra con su lectura, el camino de
 * aportes que caben antes de la fecha ("3 aportes de $173.334 · uno al
 * mes") y las fichas de la tarjeta completa, que se tocan; "Cada mes" sale
 * de tu cobro y se toca para cambiarlo. También el aviso al crearla. Lo
 * pinta `apartados/index.js`; qué se ve en cada pregunta lo decide el CSS
 * (`data-viva-fase`). GUI.6b (ADR 219 D8): al editar, `actual` (lo ya
 * apartado) descuenta del camino, como en el detalle.
 *
 * @param {{ nombre?: string, icono?: string, objetivo: number, fecha: string,
 *   sinFecha?: boolean, frecuencia: string, actual?: number }} d
 * @param {string} [hoyISO=hoy()]
 * @returns {{ teja: string, cifra: string, cuando: string, chips: string, aviso: string }}
 *   HTML de cada pieza; `aviso`, la línea de debajo del aviso al crearla.
 */
export function vivaNuevaReserva(d, hoyISO = hoy()) {
  const objetivo = Math.max(0, Number(d.objetivo) || 0);
  const actual = Math.max(0, Number(d.actual) || 0);
  const frecuencia = _CADA[d.frecuencia] ? d.frecuencia : 'Mensual';
  const dias = d.fecha ? diasHastaFecha(d.fecha, hoyISO) : null;

  // El pago al final del camino: los aportes que caben antes (D10).
  let cuando = '';
  let aviso = 'Aporta cuando quieras';
  if (d.fecha && dias !== null && dias <= 0) {
    cuando = htmlLineaViva({ texto: 'Elige un día después de hoy: así caben tus aportes.', icono: 'i-alert', tono: 'alerta' });
  } else if (d.fecha && objetivo > 0) {
    const sug = calcularAporteSugerido({ montoObjetivo: objetivo, montoActual: actual, fechaObjetivo: d.fecha, frecuenciaAporte: frecuencia }, hoyISO);
    if (sug) {
      const n = sug.numPeriodos;
      cuando = htmlCaminoViva({
        n,
        hasta: _fechaCamino(d.fecha),
        plan: `${n} ${n === 1 ? 'aporte' : 'aportes'} de ${f(sug.aportePorPeriodo)}`,
        resto: n === 1 ? '' : ` · uno ${sug.etiquetaPeriodo}`,
        despues: dias > 1 ? ` · en ${dias} días` : '',
      });
      const primero = fechasAportePlan({ faltante: Math.max(0, objetivo - actual), fechaObjetivoISO: d.fecha, frecuencia, hoyISO })[0];
      if (primero) aviso = `Tu primer aporte: ${f(sug.aportePorPeriodo)} el ${fechaCortaReserva(primero.fecha, hoyISO)}`;
    }
  } else if (d.sinFecha) {
    cuando = htmlLineaViva({ texto: 'Sin fecha: aportas cuando quieras, sin plan de aportes.', icono: 'i-info' });
  }

  // Completa, la tarjeta es el resumen: cada dato se toca (D2).
  const fechaTxt = d.fecha ? fechaCortaReserva(d.fecha, hoyISO) : '';
  const cada = cadaFrecuencia(frecuencia);
  const chips = [
    objetivo > 0 ? htmlFichaViva({ texto: f(objetivo), pregunta: 'objetivo', etiqueta: `Necesitas ${f(objetivo)}. Cambiar` }) : '',
    d.fecha || d.sinFecha ? htmlFichaViva({ texto: d.fecha ? fechaTxt : 'Sin fecha', pregunta: 'fecha', etiqueta: `${d.fecha ? `Para el ${fechaTxt}` : 'Sin fecha'}. Cambiar` }) : '',
    htmlFichaViva({ texto: cada, pregunta: 'frecuencia', etiqueta: `Aportas ${cada.toLowerCase()}. Cambiar`, icono: 'i-chevron-down', clase: 'reserva-viva__frec' }),
  ].join('');

  return {
    teja: d.icono ? iconoCategoria(d.icono) : '',
    cifra: htmlCifraViva(objetivo, { caret: 'objetivo', vacio: 'Escribe la cifra' }),
    cuando,
    chips,
    aviso,
  };
}

// ── AHO.4g (ADR 216 D11): aportar a una reserva y "Ya la usé" ─────

/**
 * "SOAT · para el 15 de marzo": la reserva como la nombra la tarjeta del
 * aporte (AHO.4g). Sin fecha, o si ya pasó, solo el nombre.
 *
 * @param {import('../../core/state.js').Apartado} apartado
 * @param {string} [hoyISO=hoy()]
 * @returns {string} Texto plano.
 */
export function tituloAporteReserva(apartado, hoyISO = hoy()) {
  const nombre = String(apartado?.nombre ?? '').trim() || 'Reserva';
  const fecha = apartado?.fechaObjetivo;
  const dias = fecha ? diasHastaFecha(fecha, hoyISO) : null;
  return dias !== null && dias >= 0 ? `${nombre} · para el ${fechaCortaReserva(fecha, hoyISO)}` : nombre;
}

/**
 * La tarjeta viva del aporte a una reserva (AHO.4g, ADR 216 D11): el patrón
 * del aporte a una meta con la barra de la reserva. Lleno lo que llevas,
 * rayado lo que suma el aporte y la rayita de hoy donde deberías ir según tu
 * plan; arriba la cifra y debajo una sola línea: "Te pones al día", "Sigues
 * un aporte atrás" o "Con esto la reúnes completa". Atrás se cuenta en
 * aportes enteros, como la fila y la hoja (`ritmoReserva`). Con el ojo
 * cerrado no dice los pesos que ya existen; la cifra que escribes sí (D13).
 *
 * @param {import('../../core/state.js').Apartado} apartado
 * @param {number} monto
 * @param {string} [hoyISO=hoy()]
 * @returns {{ barra: string, cifra: string, consec: string, reune: boolean }}
 */
export function vivaAporteReserva(apartado, monto, hoyISO = hoy()) {
  const m = (n) => (montosOcultos('apartados') ? SALDO_MASCARA_CUENTA : f(n));
  const nombre = String(apartado?.nombre ?? '').trim() || 'Reserva';
  const objetivo = Math.max(0, Number(apartado?.montoObjetivo) || 0);
  const antes = Math.max(0, Number(apartado?.montoActual) || 0);
  const n = Math.max(0, Number(monto) || 0);
  const despues = antes + n;
  const pct = (v) => (objetivo > 0 ? Math.min(100, (v / objetivo) * 100) : 0);
  // Redondeado como la lista, sin decir 100 % antes de tiempo.
  const r = (x) => (x >= 100 ? 100 : Math.min(99, Math.round(x)));
  const reune = n > 0 && objetivo > 0 && despues >= objetivo;

  // Dónde deberías ir hoy: los aportes del plan que ya pasaron.
  const plan = planDeReferencia(apartado, hoyISO);
  const esperado = plan ? Math.min(objetivo, plan.aportesEsperados * plan.cuotaPrevista) : 0;
  const atras = (v) => (plan ? Math.max(0, plan.aportesEsperados - Math.min(plan.totalAportes, Math.floor(v / plan.cuotaPrevista))) : 0);
  const cuantos = (k) => (k === 1 ? 'un aporte' : `${k} aportes`);
  const hoyPct = plan && esperado > 0 && esperado < objetivo ? pct(esperado) : null;

  const etiqueta = `${nombre}: llevas el ${r(pct(antes))} %`
    + (n > 0 ? ` y con este aporte llegas al ${r(pct(despues))} %` : '')
    + (hoyPct !== null ? `; hoy deberías ir en el ${r(hoyPct)} %` : '');
  const barra = htmlBarraViva({
    antes: pct(antes), suma: pct(despues) - pct(antes), hoy: hoyPct,
    izq: `Llevas ${m(antes)}`, der: `de ${m(objetivo)}`, etiqueta,
  });

  const faltan = m(Math.max(0, objetivo - despues));
  let consec;
  if (reune) {
    consec = htmlConsecuenciaViva({ pill: 'Reunida', tono: 'logro', texto: 'Con esto la reúnes completa' });
  } else if (n > 0 && !plan) {
    consec = htmlConsecuenciaViva({ pill: `${r(pct(antes))} % → ${r(pct(despues))} %`, texto: `Después te faltan ${faltan}` });
  } else if (n > 0 && atras(despues) === 0) {
    consec = htmlConsecuenciaViva({ pill: 'Al día', tono: 'bien', texto: `${atras(antes) > 0 ? 'Te pones al día' : 'Sigues al día'} · después te faltan ${faltan}` });
  } else if (n > 0) {
    const k = atras(despues);
    consec = htmlConsecuenciaViva({ pill: k === 1 ? 'Un aporte atrás' : `${k} aportes atrás`, texto: `Sigues ${cuantos(k)} atrás · te faltan ${faltan}` });
  } else {
    const k = atras(antes);
    consec = `<p class="papel__falta"><span class="papel__falta-ico" aria-hidden="true"></span><span>Falta cuánto aportas${k > 0 ? ` · vas ${cuantos(k)} atrás` : ''}</span></p>`;
  }
  return { barra, cifra: htmlCifraViva(n, { caret: 'monto' }), consec, reune };
}

/**
 * El aviso del aporte a una reserva (AHO.4g): cuánto aportaste y cómo
 * queda. La que no se repite se cierra al reunirla (AP.5): el aviso lo dice.
 *
 * @param {import('../../core/state.js').Apartado} apartado
 * @param {number} aporte
 * @param {number} montoActual Lo que la reserva tiene después del aporte.
 * @returns {{ titulo: string, detalle: string }}
 */
export function avisoAporteReserva(apartado, aporte, montoActual) {
  const m = (n) => (montosOcultos('apartados') ? SALDO_MASCARA_CUENTA : f(n));
  const nombre = String(apartado?.nombre ?? '').trim() || 'Reserva';
  const objetivo = Math.max(0, Number(apartado?.montoObjetivo) || 0);
  const titulo = `Aportaste ${f(aporte)} a ${nombre}`;
  if (objetivo > 0 && montoActual >= objetivo) {
    return { titulo, detalle: apartado?.recurrente === true ? 'La reuniste completa' : 'La reuniste completa: se cierra porque no se repite' };
  }
  return { titulo, detalle: `Llevas ${m(montoActual)} de ${m(objetivo)}` };
}

/**
 * "Ya la usé" (AHO.4g, ADR 216 D11): la única salida de una reserva, en
 * tinta y coral. Lo que sale ("−$520.000"), la barra vacía y punteada, qué
 * pasa después (empieza otra vez para la próxima fecha, o se cierra si no se
 * repite) y que queda como gasto en Otros sin tocar tus cuentas. También el
 * aviso. Con el ojo cerrado no dice los pesos: ya existen (D13).
 *
 * @param {import('../../core/state.js').Apartado} apartado
 * @param {string} [hoyISO=hoy()]
 * @returns {{ titulo: string, cifra: string, barra: string, lineas: string, aviso: { titulo: string, detalle: string } }}
 */
export function vivaUsarReserva(apartado, hoyISO = hoy()) {
  const m = (n) => (montosOcultos('apartados') ? SALDO_MASCARA_CUENTA : f(n));
  const nombre = String(apartado?.nombre ?? '').trim() || 'Reserva';
  const objetivo = Math.max(0, Number(apartado?.montoObjetivo) || 0);
  const tenia = Math.max(0, Number(apartado?.montoActual) || 0);
  const sigue = apartado?.recurrente === true ? reiniciarCiclo(apartado, hoyISO) : null;
  // Lo reunido de más se queda para el ciclo que empieza (`reiniciarCiclo`).
  const queda = sigue ? Math.max(0, Number(sigue.montoActual) || 0) : 0;
  const sale = Math.max(0, tenia - queda);

  const texto = `−${m(sale)}`;
  const cifra = `<span class="papel__monto tviva__big tviva__big--salida" style="--tv-largo:${texto.length}">${_esc(texto)}</span>`;
  const barra = htmlBarraViva({
    antes: objetivo > 0 ? Math.min(100, (queda / objetivo) * 100) : 0,
    salida: true,
    izq: `Tenías ${m(tenia)}`,
    der: `Queda en ${m(queda)}`,
    etiqueta: `${nombre}: tenías ${m(tenia)} y queda en ${m(queda)}`,
  });
  const periodo = etiquetaPeriodoMeses(Number(apartado?.periodoMeses) > 0 ? Number(apartado.periodoMeses) : PERIODO_RECURRENCIA_DEFAULT);
  const despues = sigue?.fechaObjetivo
    ? htmlLineaViva({ negrita: 'Empieza otra vez', texto: ` para el ${fechaCortaReserva(sigue.fechaObjetivo, hoyISO)}: se repite ${periodo}.`, icono: 'i-recurring', tono: 'claro' })
    : htmlLineaViva({ negrita: 'Se cierra', texto: ': no se repite.', icono: 'i-check-circle', tono: 'claro' });
  const lineas = despues + htmlLineaViva({ texto: 'Queda como gasto en Otros y no toca tus cuentas.', icono: 'c-otros' });

  return {
    titulo: `${nombre} · la reuniste completa`,
    cifra,
    barra,
    lineas,
    aviso: { titulo: `Usaste ${m(sale)} de ${nombre}`, detalle: sigue ? 'Quedó como gasto en Otros · vuelve a empezar' : 'Quedó como gasto en Otros' },
  };
}
