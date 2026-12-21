/**
 * apartados/view.js - generación de HTML para el dominio de apartados.
 * Puede leer S. No puede mutarlo. Sin lógica de negocio.
 */

import { miles, desdeMiles } from '../../infra/miles.js';
import { S } from '../../core/state.js';
import { f, fechaLegible, hoy, esc as _esc } from '../../infra/utils.js';
import { iconoCategoria, emptyArt, icon } from '../../infra/icons.js';
import { SALDO_MASCARA_CUENTA } from '../../infra/render.js';
import { renderSelectorCuenta } from '../../infra/cuenta-helper.js';
import { htmlCampoGuardadoEn, cuentaDeGuardado } from '../../infra/guardado-en.js';
import { renderIconoPicker } from '../../infra/icon-picker.js';
import { htmlComparador, pieComparador } from '../../ui/comparador.js';
import { estadoDeBolsa } from '../../infra/bolsas.js';
import { ICONOS_CATEGORIA_PERSONALIZADA } from '../../core/constants.js';
import { atributoSugerencias, NOTA_LISTA } from '../../infra/sugerencias-nombres.js';
import { htmlFilaReserva } from './detalle.js';
import {
  agruparApartadosPorUrgencia,
  estaListoParaReiniciar,
  calcularProgreso,
  calcularAporteSugerido,
  planDeReferencia,
  diasHastaFecha,
  etiquetaPeriodoMeses,
  apartadosProximos,
  DIAS_PROXIMO,
  FRECUENCIAS_APORTE,
  PLANTILLAS_APARTADO,
  PLANTILLAS_APARTADO_FRECUENTES,
  PERIODO_RECURRENCIA_DEFAULT,
  ICONO_APARTADO_DEFAULT,
} from './logic.js';
import { montosOcultos } from '../../infra/privacidad.js';
import { htmlVacioCorto, htmlPuente } from '../../ui/orientacion.js';
import { htmlCalendario } from '../../ui/calendario-finko.js';
import { cadaFrecuencia, fechaCortaReserva, glifoApartado, tituloAporteReserva, vivaUsarReserva } from './detalle.js';

/**
 * Tope de casillas que se dibujan para el plan (DIS.15). Un apartado a dos años
 * con aporte semanal preveía más de cien: dejarían de leerse como un camino y
 * pasarían a ser ruido de 1px. Pasado el tope, la segunda carrera se dibuja como
 * barra continua con la misma proporción, y su encabezado sigue diciendo el
 * conteo exacto ("34 de 104 aportes").
 */
const MAX_CASILLAS = 24;

// ── FORMATO DE MONTOS EN CAPTURA (T9, hallazgo A6, regla R16) ────
//
// El par formatear / leer vive en infra desde el ADR 120: lo usan todos los
// campos de dinero. Se reexporta con el nombre de siempre.
export { miles, desdeMiles };

// ── LISTA DE APARTADOS ───────────────────────────────────────────

/**
 * Renderiza la lista de apartados en `#lista-apartados`.
 * No-op si el contenedor no existe.
 */
export function renderListaApartados() {
  const el = document.getElementById('lista-apartados');
  if (!el) return;

  const { listas, proximas, adelante, sinFecha } = agruparApartadosPorUrgencia(S.apartados, hoy());
  const activos = [...listas, ...proximas, ...adelante, ...sinFecha];
  const oculto  = montosOcultos('apartados');

  if (activos.length === 0) {
    el.innerHTML = reservasEnTelefono() ? _vacioTelefono() : _renderEmptyState();
    return;
  }

  if (reservasEnTelefono()) {
    el.innerHTML = _renderListaTelefono({ listas, proximas, adelante, sinFecha }, activos, oculto);
    return;
  }

  // Los divisores solo se pintan cuando hay más de un grupo que separar: con
  // todas las reservas en el mismo cajón el rótulo nombraría lo único que hay.
  // Mismo criterio que la lista de Metas (ficha 09).
  const grupos = [
    ['Listas para usar',                  listas,   a => _renderFilaLista(a, oculto)],
    [`Vencen en ${DIAS_PROXIMO} días`,    proximas, a => _renderApartadoCard(a, oculto)],
    ['Más adelante',                      adelante, a => _renderApartadoCard(a, oculto)],
    ['Sin fecha',                         sinFecha, a => _renderApartadoCard(a, oculto)],
  ].filter(([, items]) => items.length > 0);

  const conDivisor = grupos.length > 1;

  el.innerHTML = _renderComparador(activos) + grupos
    .map(([rotulo, items, render]) =>
      (conDivisor ? _divisorGrupo(rotulo) : '') + items.map(render).join(''))
    .join('');
}

/** Bajo 1024px la lista se pinta en filas con su hoja (ADR 133 D4). */
export function reservasEnTelefono() {
  return window.matchMedia?.('(max-width: 1023.98px)').matches === true;
}

/**
 * La lista en el teléfono (ADR 133 D4): arriba lo reservado con la pastilla
 * de lo que vence en 30 días; debajo los grupos en frase, cada uno una
 * tarjeta con una fila por reserva. AHO.1g (ADR 212 D10): la pista de la
 * rayita va al pie, con "Nueva reserva" al final, como en el lienzo. El aviso de
 * proximidad y el comparador quedan para escritorio: la pastilla dice lo mismo
 * que el aviso y cada barra ya trae su rayita.
 */
function _renderListaTelefono({ listas, proximas, adelante, sinFecha }, activos, oculto) {
  const m = (n) => (oculto ? SALDO_MASCARA_CUENTA : f(n));
  const total = activos.reduce((s, a) => s + (Number(a.montoActual) || 0), 0);
  const faltaProximas = proximas.reduce((s, a) => s + calcularProgreso(a).faltante, 0);
  const vencen = apartadosProximos(S.apartados, hoy()).length;

  const pastilla = vencen > 0
    ? `<p class="reservas-resumen__pastilla"><svg class="icon" aria-hidden="true"><use href="#i-agenda"/></svg>${vencen} ${vencen === 1 ? 'vence' : 'vencen'} en ${DIAS_PROXIMO} días · faltan <strong>${m(faltaProximas)}</strong></p>`
    : '';
  const pista = activos.some(a => !estaListoParaReiniciar(a))
    ? '<p class="bolsa-pista bolsa-pista--pie">La rayita marca dónde deberías ir hoy.</p>'
    : '';

  const grupos = [
    ['Listas para usar', listas, ''],
    [`Vencen en ${DIAS_PROXIMO} días`, proximas, faltaProximas > 0 ? `Faltan ${m(faltaProximas)}` : ''],
    ['Más adelante', adelante, ''],
    ['Sin fecha', sinFecha, '', 'Ponles fecha y Finko calcula cuánto separar'],
  ].filter(([, items]) => items.length > 0);
  const conTitulo = grupos.length > 1;

  const gruposHtml = grupos.map(([titulo, items, suma, sub]) => `
    <section class="bolsa-grupo"${conTitulo ? ` aria-label="${_esc(titulo)}"` : ''}>
      ${conTitulo ? `
      <div class="bolsa-grupo__head">
        <h2 class="bolsa-grupo__titulo">${_esc(titulo)}</h2>
        ${suma ? `<p class="bolsa-grupo__suma">${suma}</p>` : ''}
      </div>
      ${sub ? `<p class="bolsa-grupo__sub">${_esc(sub)}</p>` : ''}` : ''}
      <div class="bolsa-lista">${items.map(a => htmlFilaReserva(a, oculto)).join('')}</div>
    </section>`).join('');

  return `
    <section class="reservas-resumen" aria-labelledby="reservas-resumen-titulo">
      <h2 class="reservas-resumen__rotulo" id="reservas-resumen-titulo">Tienes reservado</h2>
      <p class="reservas-resumen__total">${m(total)}</p>
      ${pastilla}
    </section>
    ${gruposHtml}
    ${pista}
    <div class="bolsa-lista metas-nueva"><button type="button" class="metas-nueva__btn" data-action="nuevo-apartado"><svg class="icon" aria-hidden="true"><use href="#i-plus"/></svg>Nueva reserva</button></div>`;
}

/**
 * Divisor de grupo de la lista (ficha 10). Es el mismo componente con el que
 * Por pagar separa fijos de deudas y con el que la lista de Metas separa lo que
 * tiene plazo de lo que no.
 *
 * @param {string} rotulo
 * @returns {string}
 */
function _divisorGrupo(rotulo) {
  return `
    <div class="grupo-eyebrow-fila">
      <p class="grupo-eyebrow">${_esc(rotulo)}</p>
    </div>`;
}

/**
 * Fila compacta de una reserva ya reunida (ficha 10, hallazgo V2).
 *
 * La tarjeta completa medía 307px para decir una sola cosa: úsala y reinicia.
 * Y no es una impresión, está en el cálculo: `_renderCarreras()` hace
 * `aportesEsperados = listo ? totalAportes : plan.aportesEsperados`, así que
 * con el dinero reunido **la segunda carrera se iguala a la primera por
 * definición**. Dos barras llenas comparándose entre sí no informan de nada.
 *
 * Dos diferencias deliberadas con la fila de una meta cumplida (ADR 082 D3),
 * y las dos salen del comportamiento, no del estilo:
 *
 * - **Conserva su acción.** Una meta cumplida es historia; una reserva reunida
 *   está esperando un toque, y ese toque es lo único que se puede resolver hoy
 *   en la sección.
 * - **Va arriba, no al final.** Enterrar lo que hay que usar es como se acaba
 *   pagando el SOAT dos veces.
 *
 * @param {import('../../core/state.js').Apartado} apartado
 * @param {boolean} oculto `S.config.ocultarSaldo` (regla R20).
 * @returns {string}
 */
function _renderFilaLista(apartado, oculto) {
  const id     = _esc(apartado.id);
  const nombre = _esc(apartado.nombre ?? 'Reserva');
  const m      = valor => (oculto ? SALDO_MASCARA_CUENTA : f(valor));

  const acumulado = Number(apartado.montoActual) || 0;
  const vence = apartado.fechaObjetivo ? ` · vence el ${fechaLegible(apartado.fechaObjetivo)}` : '';

  return `
    <div class="apartado-fila" data-id="${id}" data-dom="apartados">
      <span class="apartado-fila__glifo" aria-hidden="true">${_iconoApartado(apartado)}</span>
      <span class="apartado-fila__cuerpo">
        <span class="apartado-fila__nombre">${nombre}</span>
        <span class="apartado-fila__dato">${m(acumulado)} listos${vence}</span>
      </span>
      <button class="apartado-fila__accion" type="button"
              data-action="reiniciar-apartado" data-id="${id}"
              aria-label="Marcar ${nombre} como usado y reiniciar el ciclo">Ya lo usé</button>
    </div>`;
}

/**
 * El comparador, encima de la lista (DIS.19, item 5 del informe de gráficos).
 *
 * Cada tarjeta responde bien "¿cómo va este apartado?" y ninguna responde "de
 * los cuatro, ¿cuál va mal?": para saberlo hay que recorrer la lista y recordar
 * lo que decía la anterior. El comparador pone las columnas contra la misma
 * escala y esa pregunta se contesta de un vistazo. Las tarjetas de abajo no
 * cambian: la vista de conjunto y el detalle hacen trabajos distintos.
 *
 * No es interactivo. Tocar una columna no tendría a dónde llevar (las tarjetas
 * ya están debajo, en el mismo orden), así que el gráfico va `aria-hidden` y su
 * lectura la da el pie en palabras, que además nombra a los atrasados.
 *
 * Con un solo apartado no se dibuja: comparar una columna con nada es ruido, y
 * su tarjeta ya dice todo lo que el gráfico diría.
 *
 * @param {Array<import('../../core/state.js').Apartado>} activos
 * @returns {string}
 */
function _renderComparador(activos) {
  if (activos.length < 2) return '';

  const columnas = activos.map(a => _columnaComparador(a));

  return `
    <div class="apartados-comparador">
      ${htmlComparador(columnas, {
        titulo: 'Todos, uno al lado del otro',
        medida: 'altura = lo reunido',
        pie:    pieComparador(columnas),
      })}
    </div>`;
}

/**
 * Traduce un apartado a la columna que el comparador sabe dibujar.
 *
 * La altura es el dinero reunido y la marca es el plan, las dos en porcentaje de
 * su propio objetivo: así una bolsa de $800.000 y otra de $1.900.000 se comparan
 * por qué tan cerca están de lo suyo, que es la pregunta, y no por su tamaño.
 *
 * Un apartado ya reunido lleva su marca al 100%: el plan está cumplido aunque el
 * calendario no haya corrido entero (se pueden adelantar cuotas), el mismo
 * criterio que la segunda carrera de su tarjeta.
 *
 * @param {import('../../core/state.js').Apartado} apartado
 * @returns {Object} columna para `htmlComparador()`.
 */
function _columnaComparador(apartado) {
  const e = estadoDeBolsa(apartado, hoy());

  return {
    id:        apartado.id,
    nombre:    apartado.nombre,
    iconoHtml: _iconoApartado(apartado),
    pct:       e.pct,
    plan:      e.planPct,
    nota:      _notaColumna(e),
    estado:    e.reunido ? 'listo' : e.atrasada ? 'atras' : '',
  };
}

/**
 * La nota bajo el nombre de la columna: el plazo en la unidad más corta que
 * quepa. Sin fecha no se inventa un plazo, se dice que falta.
 */
function _notaColumna({ reunido, dias }) {
  if (reunido)       return 'listo';
  if (dias === null) return 'sin fecha';
  if (dias > 0)      return dias === 1 ? '1 día' : `${dias} días`;
  if (dias === 0)    return 'es hoy';
  return 'vencido';
}

/**
 * Ícono de un apartado (CAT.2c): `apartado.icono` puede tener dos formatos,
 * sin bump de schema. Un id de símbolo del sprite (elegido con el picker
 * compartido desde esta rebanada, ej. 'c-carro') o un emoji crudo (plantillas
 * rápidas de `PLANTILLAS_APARTADO`, que conservan su propio catálogo curado
 * de emojis por ser más específicas que el catálogo genérico del picker; o
 * apartados viejos creados con el campo de texto libre anterior a CAT.2c).
 * Se distingue por el patrón `letra-` que ningún emoji real produce (mismo
 * criterio que `_iconoMeta()` en metas/view.js, CAT.2b).
 *
 * @param {import('../../core/state.js').Apartado} apartado
 * @returns {string}
 */
function _iconoApartado(apartado) {
  const valor = apartado.icono ?? ICONO_APARTADO_DEFAULT;
  return /^[a-z]-/.test(valor) ? iconoCategoria(valor) : _esc(valor);
}

/**
 * DIS.15 (arquitectura E, "las dos carreras"): el apartado deja de ser una fila
 * de Metas con datos añadidos y pasa a ser una tarjeta propia. Un apartado no es
 * una meta: la fecha no es una aspiración sino un **vencimiento externo**, y el
 * logro no es llegar al 100% algún día sino no quedar corto el día del cobro.
 * De ahí sale toda la estructura:
 *
 * - **El protagonista es el plazo, no el dinero.** El bloque grande dice cuántos
 *   días faltan; el anillo de progreso se retira y el badge de días deja de ser
 *   un badge al final del subtítulo.
 * - **Dos carreras enfrentadas:** arriba el dinero reunido, abajo lo que el plan
 *   preveía tener hecho a hoy, dibujado en aportes. Se comparan por longitud,
 *   así que la tarjeta se entiende sin leer un solo número. Las dos filas usan
 *   la misma tinta a propósito: si una se dibujara más vistosa, ganaría el
 *   vistazo y la comparación se invertiría.
 * - **El veredicto habla solo con un aporte completo de diferencia.** Por debajo
 *   de eso calla y las barras hablan solas: sin ese umbral, quien aporta
 *   puntualmente aparecería atrasado los días previos a cada aporte.
 * - **Un dato que no existe se ofrece, no se rellena (regla R57):** sin fecha
 *   objetivo no hay días, ni plan, ni sugerencia, así que el monto reunido sube
 *   al lugar protagonista y la tarjeta dice qué ganaría con una fecha, en vez de
 *   fingir la segunda carrera.
 * - **El estado terminal cambia el dato, no solo el botón:** al completarse, el
 *   bloque grande pasa de "cuánto falta" a "cuánto sobró" y la acción principal
 *   deja de ser aportar para ser cerrar el ciclo.
 * - **Regla R20:** toda cifra en pesos pasa por la máscara del ojo. El
 *   porcentaje, las barras, los días y el conteo de aportes no: no revelan
 *   cuánto dinero hay.
 *
 * @param {import('../../core/state.js').Apartado} apartado
 * @param {boolean} [oculto=false] `S.config.ocultarSaldo`.
 */
function _renderApartadoCard(apartado, oculto = false) {
  const nombre = _esc(apartado.nombre);
  const id     = _esc(apartado.id);
  const icono  = _iconoApartado(apartado);
  const hoyISO = hoy();

  const { porcentaje, faltante, completado } = calcularProgreso(apartado);
  const listo    = estaListoParaReiniciar(apartado);
  const sugerido = listo ? null : calcularAporteSugerido(apartado, hoyISO);
  const plan     = planDeReferencia(apartado, hoyISO);
  const dias     = diasHastaFecha(apartado.fechaObjetivo, hoyISO);

  const objetivo  = apartado.montoObjetivo ?? 0;
  const acumulado = apartado.montoActual ?? 0;
  const enCero    = acumulado <= 0;
  const m         = (n) => oculto ? SALDO_MASCARA_CUENTA : f(n);

  const chipHtml = apartado.recurrente
    ? `<span class="apartado-card__chip">${_esc(etiquetaPeriodoMeses(apartado.periodoMeses ?? PERIODO_RECURRENCIA_DEFAULT))}</span>`
    : '';

  return `
    <article class="apartado-card${listo ? ' apartado-card--listo' : ''}" data-id="${id}" data-dom="ahorro">
      <div class="apartado-card__head">
        <p class="apartado-card__nombre"><span class="apartado-card__glifo" aria-hidden="true">${icono}</span> ${nombre}</p>
        ${chipHtml}
      </div>
      ${_renderFoco(apartado, { listo, dias, acumulado, objetivo, m })}
      ${_renderCarreras({ porcentaje, plan, listo, enCero })}
      ${_renderVeredicto({ apartado, plan, listo, enCero, m })}
      <div class="apartado-card__datos">
        ${_renderDatos({ apartado, listo, enCero, sugerido, acumulado, objetivo, faltante, m })}
      </div>
      ${apartado.fechaObjetivo || listo ? '' : `
      <p class="apartado-card__nota">Con una fecha objetivo, Finko calcula cuánto separar en cada pago para llegar a tiempo.</p>`}
      <div class="apartado-card__acciones">
        ${_renderAccionPrincipal({ nombre, id, listo, completado, enCero, sugerido, oculto })}
        <div class="apartado-card__secundarias">
          <button class="btn btn-ghost btn-sm apartado-card__secundaria"
                  type="button"
                  data-action="toggle-recurrente-apartado"
                  data-id="${id}"
                  aria-pressed="${apartado.recurrente === true ? 'true' : 'false'}"
                  aria-label="${apartado.recurrente === true ? 'Desactivar' : 'Activar'} recurrencia de ${nombre}">${apartado.recurrente === true ? 'Recurrente' : 'Hacer recurrente'}</button>
          <button class="btn btn-ghost btn-sm apartado-card__secundaria"
                  type="button"
                  data-action="editar-apartado"
                  data-id="${id}"
                  aria-label="Editar reserva ${nombre}">Editar</button>
          <button class="btn btn-ghost btn-sm apartado-card__secundaria"
                  type="button"
                  data-action="eliminar-apartado"
                  data-id="${id}"
                  aria-label="Eliminar reserva ${nombre}">Eliminar</button>
        </div>
      </div>
    </article>`;
}

/**
 * Bloque protagonista de la tarjeta. Cambia de dato, no solo de formato: días
 * que faltan mientras el apartado corre, cuánto sobró cuando ya está reunido, y
 * el monto acumulado cuando no hay fecha contra la que contar días.
 */
function _renderFoco(apartado, { listo, dias, acumulado, objetivo, m }) {
  let dato = '';
  let nota = '';
  let clase = '';

  if (listo) {
    clase = ' apartado-card__foco-dato--texto';
    dato  = 'Ya lo reuniste';
    nota  = dias !== null && dias >= 0
      ? `con ${dias === 1 ? '1 día' : `${dias} días`} de sobra`
      : 'listo para usar';
  } else if (!apartado.fechaObjetivo) {
    clase = ' apartado-card__foco-dato--monto';
    dato  = m(acumulado);
    nota  = `de ${m(objetivo)} reunidos`;
  } else if (dias === null) {
    return '';
  } else if (dias > 0) {
    dato = String(dias);
    nota = `${dias === 1 ? 'día' : 'días'} para el ${fechaLegible(apartado.fechaObjetivo)}`;
  } else if (dias === 0) {
    clase = ' apartado-card__foco-dato--texto';
    dato  = 'Es hoy';
    nota  = `vence el ${fechaLegible(apartado.fechaObjetivo)}`;
  } else {
    dato = String(Math.abs(dias));
    nota = `${dias === -1 ? 'día' : 'días'} de retraso · vencía el ${fechaLegible(apartado.fechaObjetivo)}`;
  }

  return `
      <div class="apartado-card__foco">
        <p class="apartado-card__foco-dato${clase}">${dato}</p>
        <p class="apartado-card__foco-nota">${nota}</p>
      </div>`;
}

/**
 * Las dos carreras. La primera siempre; la segunda solo cuando hay plan que
 * dibujar (necesita fecha objetivo). Pasado `MAX_CASILLAS` el plan se dibuja
 * como barra continua: el encabezado sigue diciendo el conteo exacto.
 */
function _renderCarreras({ porcentaje, plan, listo, enCero }) {
  const dinero = `
        <div class="apartado-card__carrera">
          <p class="apartado-card__carrera-head"><span>Dinero reunido</span><span>${porcentaje}%</span></p>
          <div class="apartado-card__barra"><div class="apartado-card__barra-fill" style="width:${porcentaje}%"></div></div>
        </div>`;

  if (!plan) {
    return `<div class="apartado-card__carreras">${dinero}</div>`;
  }

  const rotulo = listo ? 'Deberían estar hechos' : enCero ? 'Tu plan' : 'Deberías llevar';
  const { totalAportes } = plan;
  // Con el dinero ya reunido las dos carreras se igualan: el plan está cumplido
  // aunque el calendario no haya corrido entero (se puede adelantar cuotas).
  const aportesEsperados = listo ? totalAportes : plan.aportesEsperados;

  const planHtml = totalAportes <= MAX_CASILLAS
    ? `<div class="apartado-card__casillas" style="--fk-casillas:${totalAportes}">
             ${Array.from({ length: totalAportes }, (_, i) =>
               `<span class="apartado-card__casilla${i < aportesEsperados ? ' apartado-card__casilla--on' : ''}"></span>`).join('')}
           </div>`
    : `<div class="apartado-card__barra"><div class="apartado-card__barra-fill" style="width:${Math.round((aportesEsperados / totalAportes) * 100)}%"></div></div>`;

  return `
      <div class="apartado-card__carreras">
        ${dinero}
        <div class="apartado-card__carrera">
          <p class="apartado-card__carrera-head"><span>${rotulo}</span><span>${aportesEsperados} de ${totalAportes} aportes</span></p>
          ${planHtml}
        </div>
      </div>`;
}

/**
 * El veredicto: la única línea de la tarjeta que emite un juicio. Solo aparece
 * cuando hay algo que decir, y con el atraso el umbral es un aporte completo.
 */
function _renderVeredicto({ apartado, plan, listo, enCero, m }) {
  let texto = '';

  if (listo) {
    texto = `Cuando pagues ${_esc(apartado.nombre)}, marca "Ya lo usé" y arranca el ciclo siguiente.`;
  } else if (plan && plan.delta <= -1) {
    const cuantos = Math.abs(plan.delta);
    texto = `Vas ${cuantos === 1 ? 'un aporte' : `${cuantos} aportes`} atrás del plan. Repón ${m(plan.cuotaPrevista * cuantos)} y quedas al día.`;
  } else if (plan && plan.delta >= 1) {
    const cuantos = plan.delta;
    texto = `Vas ${cuantos === 1 ? 'un aporte' : `${cuantos} aportes`} adelante. Con ${m(calcularProgreso(apartado).faltante)} más quedas cubierto antes de la fecha.`;
  } else if (plan && enCero) {
    texto = 'Vas al día: el plan arranca ahora. Empieza con el primer aporte y el resto sale solo.';
  }

  return texto === '' ? '' : `<p class="apartado-card__veredicto">${texto}</p>`;
}

/** Las dos líneas de detalle del pie, distintas en cada estado. */
function _renderDatos({ apartado, listo, enCero, sugerido, acumulado, objetivo, faltante, m }) {
  const planLinea = sugerido
    ? `<p class="apartado-card__dato">${sugerido.numPeriodos} ${sugerido.numPeriodos === 1 ? 'aporte' : 'aportes'} de ${m(sugerido.aportePorPeriodo)} ${_esc(sugerido.etiquetaPeriodo)}</p>`
    : '';

  if (listo) {
    const vence = apartado.fechaObjetivo ? ` · vence el ${fechaLegible(apartado.fechaObjetivo)}` : '';
    return `<p class="apartado-card__dato apartado-card__dato--fuerte">${m(acumulado)} listos${vence}</p>`;
  }

  if (!apartado.fechaObjetivo) {
    return `<p class="apartado-card__dato apartado-card__dato--fuerte">Faltan ${m(faltante)}</p>
        <p class="apartado-card__dato apartado-card__dato--suave">Sin fecha objetivo</p>`;
  }

  if (enCero) {
    return `<p class="apartado-card__dato apartado-card__dato--fuerte">Objetivo ${m(objetivo)}</p>
        ${planLinea}`;
  }

  return `<p class="apartado-card__dato apartado-card__dato--fuerte">${m(acumulado)} de ${m(objetivo)} · faltan ${m(faltante)}</p>
        ${planLinea}`;
}

/**
 * La acción principal es contextual: cerrar el ciclo cuando el dinero ya está,
 * nombrar el primer paso cuando no hay nada aportado, y traer el monto ya
 * decidido cuando hay plan (con el saldo oculto el monto no se imprime: el
 * botón es la última cifra en pesos que quedaría a la vista).
 */
function _renderAccionPrincipal({ nombre, id, listo, completado, enCero, sugerido, oculto }) {
  if (listo) {
    return `<button class="apartado-card__principal"
                type="button"
                data-action="reiniciar-apartado"
                data-id="${id}"
                aria-label="Marcar ${nombre} como usado y reiniciar el ciclo">Ya lo usé</button>`;
  }
  if (completado) return '';

  // ADR 107 D2: sin "+", que es de crear una ficha; aportar mueve dinero.
  const etiqueta = enCero
    ? 'Hacer el primer aporte'
    : (sugerido && !oculto ? `Aportar ${f(sugerido.aportePorPeriodo)}` : 'Aportar');

  return `<button class="apartado-card__principal"
                type="button"
                data-action="aportar-apartado"
                data-id="${id}"
                aria-label="Aportar a ${nombre}">${etiqueta}</button>`;
}

/**
 * Estado vacío (T11 y T12, hallazgos A9 y A10).
 *
 * Antes eran cinco bloques de texto con el botón en el medio (562px medidos),
 * y encima el banner de propósito: seis párrafos seguidos para el usuario
 * nuevo. El tip educativo se fusiona con la descripción y ahí mismo se cierra
 * el hueco de A9: crear un apartado NO mueve dinero (`normalizarApartado()`
 * nace en `montoActual: 0` y no toca ninguna cuenta), el dinero se aparta en
 * el primer aporte, y ninguna pantalla lo decía mientras el copy sugería lo
 * contrario. La desambiguación con Límites de gasto se queda (son dos
 * secciones que se confunden) en una línea debajo del CTA, que baja a
 * secundario porque "+ Apartado" del encabezado ya es el primario (regla R1).
 */
function _renderEmptyState() {
  // ADR 133 D4: en el teléfono el botón vive dentro de la tarjeta del banner y
  // es el primario (el "+ Reserva" del encabezado se esconde mientras está
  // vacía); la salida a Límites va al pie, fuera de la tarjeta.
  return `
    <div class="empty-state">
      <div class="empty-state__icon">${emptyArt('apartados')}</div>
      <p class="empty-state__title">Sin reservas todavía</p>
      <p class="empty-state__desc">Ponle nombre, monto y fecha a un gasto que viene, y Finko te dice cuánto separar en cada pago. El dinero se aparta cuando registras el primer aporte.</p>
      <button class="btn btn-secondary reservas-vacio__crear" data-action="nuevo-apartado"><svg class="icon" aria-hidden="true"><use href="#i-plus"/></svg>Crear mi primera reserva</button>
    </div>
    <div class="reservas-vacio__pie">
      <p>¿Buscabas ponerle tope a lo que gastas? Eso va en Límites, dentro de Gastos.</p>
      <a class="fondo-vacio__salida" href="#presupuesto">Ir a Límites<svg class="icon" aria-hidden="true"><use href="#i-chevron-right"/></svg></a>
    </div>`;
}

/**
 * Reservas vacía en el teléfono (ORI.1b, ADR 215 D1): Tino reparte en
 * frascos, para qué es con un ejemplo, "Crear mi primera reserva" y el
 * puente a Límites, la confusión de siempre. Que el dinero se aparta al
 * aportar lo dice el aporte, donde ocurre.
 */
function _vacioTelefono() {
  return htmlVacioCorto({
    lugar: 'apartados',
    pose: 'frasco',
    titulo: 'Separa hoy lo que pagarás después',
    linea: 'Como el champú, el desodorante o la ropa: Finko te dice cuánto apartar en cada pago.',
    primaria: { texto: 'Crear mi primera reserva', accion: 'nuevo-apartado' },
    puentes: [htmlPuente({ lugar: 'presupuesto', pregunta: '¿Buscabas ponerle tope a lo que gastas?' })],
  });
}

// ── NUDGE DE PROXIMIDAD ──────────────────────────────────────────

/**
 * Renderiza un aviso cuando hay apartados con fecha objetivo dentro de
 * `DIAS_PROXIMO`. No-op si el contenedor no existe o no hay ninguno.
 */
export function renderNudgeApartadosProximos() {
  const el = document.getElementById('apartados-nudge-proximos');
  if (!el) return;

  const proximos = apartadosProximos(S.apartados, hoy());
  if (proximos.length === 0) { el.innerHTML = ''; return; }

  el.innerHTML = _renderNudgeProximos(proximos, montosOcultos('apartados'));
}

/**
 * Aviso de proximidad (T7, hallazgo A3, reglas R25 y R27).
 *
 * Antes mostraba el apartado más urgente con su fecha y su aporte sugerido, y
 * ese mismo apartado aparecía 60px más abajo en la lista con los mismos dos
 * datos: 86px para no agregar nada. Ahora hace lo único que la lista no puede,
 * que es sumar: cuántos vencen dentro del umbral y cuánto falta reunir entre
 * todos. Con la lista ordenada por urgencia, el primero es el que apura.
 * Sin `role="status"`: se repinta en cada render (T6, regla R24).
 *
 * DIS.15 (regla R20): la suma que este aviso muestra también es dinero, así que
 * respeta el ojo de privacidad como el resto de la sección.
 *
 * @param {import('../../core/state.js').Apartado[]} proximos - ordenados de más urgente.
 * @param {boolean} [oculto=false] `S.config.ocultarSaldo`.
 * @returns {string}
 */
function _renderNudgeProximos(proximos, oculto = false) {
  const cuantos  = proximos.length;
  const faltante = proximos.reduce((acc, a) => acc + calcularProgreso(a).faltante, 0);
  const monto    = oculto ? SALDO_MASCARA_CUENTA : f(faltante);

  const tituloStr = cuantos === 1
    ? `1 reserva vence en los próximos ${DIAS_PROXIMO} días`
    : `${cuantos} reservas vencen en los próximos ${DIAS_PROXIMO} días`;

  const descStr = cuantos === 1
    ? `Te falta reunir <strong>${monto}</strong>.`
    : `Te falta reunir <strong>${monto}</strong> entre los ${cuantos}.`;

  return `
    <div class="nudge nudge-info">
      <span class="nudge__icon" aria-hidden="true">${icon('agenda')}</span>
      <div class="nudge__body">
        <p class="nudge__title">${tituloStr}</p>
        <p class="nudge__desc">${descStr}</p>
      </div>
    </div>`;
}

// ── FORMULARIO: NUEVO APARTADO ───────────────────────────────────

/** Lo que dice la pista bajo la fecha antes de que haya monto y fecha. */
export const SUGERENCIA_INICIAL = 'Con fecha, Finko calcula cuánto separar en cada aporte.';

/**
 * Devuelve el HTML del formulario de apartado, con plantillas rápidas y un
 * hint en vivo del aporte sugerido (lo actualiza el listener en index.js).
 *
 * EDIT.1: `apartado` (opcional) distingue crear de editar. Al editar se
 * prellenan nombre, ícono, objetivo, fecha, frecuencia y nota; las plantillas
 * rápidas se ocultan (ya no hace falta elegir de cero) y no se toca
 * `montoActual` ni `recurrente`/`periodoMeses` (los preserva
 * `normalizarApartado(datos, apartadoExistente)`, la recurrencia vive en su
 * propio toggle sobre la tarjeta).
 *
 * AHO.4f (ADR 216 D10): en el teléfono (`papel`), la reserva nueva es la
 * tarjeta viva (`_formApartadoPapel`). GUI.6 (ADR 219 D8): editar también,
 * con la reserva puesta y la tarjeta completa primero.
 *
 * @param {import('../../core/state.js').Apartado|null} [apartado] modo edición si se pasa.
 * @param {string} [frecuenciaPreferida] Pre-selección derivada de S.ingresos (solo al crear).
 * @param {{ papel?: boolean }} [opciones]
 * @returns {string}
 */
export function renderFormApartado(apartado = null, frecuenciaPreferida = 'Mensual', { papel = false } = {}) {
  if (papel) return _formApartadoPapel(apartado?.frecuenciaAporte ?? frecuenciaPreferida, apartado);
  // T4 (A8): las 6 frecuentes a la vista, las otras 14 plegadas.
  // AP.5b (ADR 042 D9): lenguaje de chips-cat compartido en vez del `.chip`
  // pildora suelto. No son radios: el nombre sigue siendo texto libre debajo
  // (no hay un valor final fijo que "quede marcado"), la plantilla solo
  // prellena nombre + icono, igual que antes.
  const chip = (p) => `
      <button type="button" class="chip-cat"
              data-action="apartado-plantilla"
              data-nombre="${_esc(p.nombre)}" data-icono="${_esc(p.icono)}">
        <span class="chip-cat__icono" aria-hidden="true">${iconoCategoria(p.icono)}</span>
        <span class="chip-cat__label">${_esc(p.nombre)}</span>
      </button>`;

  const frecuentes = PLANTILLAS_APARTADO.filter(p => PLANTILLAS_APARTADO_FRECUENTES.includes(p.nombre));
  const resto      = PLANTILLAS_APARTADO.filter(p => !PLANTILLAS_APARTADO_FRECUENTES.includes(p.nombre));

  // ADR 133 D7: las otras plantillas se abren desde un chip más ("14 más"),
  // al final de la fila, en vez de un enlace aparte.
  const plantillasHtml = frecuentes.map(chip).join('');
  const restoHtml      = resto.length === 0 ? '' : `
        <details class="chips-mas">
          <summary class="chip-cat chip-cat--mas" aria-label="Ver las otras ${resto.length} plantillas">${resto.length} más</summary>
          <div class="chips-cat" role="group" aria-label="Más plantillas de reserva">
            ${resto.map(chip).join('')}
          </div>
        </details>`;

  // ADR 133 D7: la frecuencia en cuatro botones a la vista, no en una lista.
  const frecuenciaActual = apartado?.frecuenciaAporte ?? frecuenciaPreferida;
  const frecOpts = FRECUENCIAS_APORTE
    .map(fr => `
          <label class="familia-segmento__op"><input class="sr-only" type="radio" name="frecuenciaAporte" value="${_esc(fr)}"${fr === frecuenciaActual ? ' checked' : ''} /><span>${_esc(fr)}</span></label>`)
    .join('');

  const botonTexto = apartado ? `${icon('check')} Actualizar reserva` : `${icon('check')} Crear reserva`;

  return `
    <form id="form-apartado" novalidate data-preguntas="${apartado ? 'Tu reserva' : 'Nueva reserva'}"
          data-resumen-titulo="Así queda tu reserva" data-preguntas-inicio="${apartado ? 'resumen' : ''}">
      <div data-pregunta="¿Para qué pago te quieres preparar?" data-pregunta-id="nombre" data-resumen="Reserva" data-no-avanza
           data-ayuda="Toca uno para llenar el nombre, o escribe el tuyo." data-falta="Ponle un nombre a la reserva.">
      ${apartado ? '' : `
      <p class="reserva-form__pregunta">¿Para qué pago te quieres preparar?</p>
      <p class="form-hint reserva-form__sub">Toca uno para llenar el nombre, o escribe el tuyo.</p>
      <div class="chips-cat" role="group" aria-label="Plantillas de reserva">
        ${plantillasHtml}${restoHtml}
      </div>`}

      <div class="form-group">
        <label for="apartado-nombre" class="label">Nombre</label>
        <div class="apartado-nombre-row">
          ${renderIconoPicker(ICONOS_CATEGORIA_PERSONALIZADA, { id: 'apartado-icono', nombreCampo: 'icono', label: '', valorActual: _valorIconoEditable(apartado) })}
          <input data-texto="entidad" id="apartado-nombre" name="nombre" class="input apartado-nombre-row__nombre" type="text"
                 placeholder="Ej. Aseo personal, SOAT" required aria-required="true" autocomplete="off"
                 value="${_esc(apartado?.nombre ?? '')}" />
        </div>
      </div>
      </div>
      <div class="monto-hero" data-pregunta="¿Cuánto necesitas reunir?" data-pregunta-id="objetivo" data-resumen="Necesitas"
           data-falta="Escribe cuánto necesitas. Por ejemplo: 520.000">
        <label class="monto-hero__label" for="apartado-objetivo">¿Cuánto necesitas reunir?</label>
        <div class="monto-hero__box">
          <span class="monto-hero__prefijo" aria-hidden="true">$</span>
          <input id="apartado-objetivo" name="montoObjetivo" class="input input--big-amount" type="text"
                 placeholder="0" required aria-required="true"
                 inputmode="numeric" autocomplete="off" data-miles
                 value="${apartado ? miles(String(apartado.montoObjetivo ?? '')) : ''}" />
        </div>
        <span class="monto-hero__hint">COP</span>
      </div>
      <div class="form-group" data-opcional="Para cuándo">
        <label for="apartado-fecha" class="label">¿Para cuándo lo necesitas? <span class="form-optional">Opcional</span></label>
        <input id="apartado-fecha" name="fechaObjetivo" class="input" type="date" value="${_esc(apartado?.fechaObjetivo ?? '')}" />
        <p id="apartado-sugerencia-live" class="form-hint" aria-live="polite">${SUGERENCIA_INICIAL}</p>
      </div>
      <fieldset class="form-group reserva-form__frecuencia" data-opcional="Cada cuánto aportas" data-resumen="Cada cuánto aportas">
        <legend class="label">¿Cada cuánto puedes aportar?</legend>
        <div class="familia-segmento bolsa-frecuencia">${frecOpts}
        </div>
      </fieldset>

      ${htmlCampoGuardadoEn({ guardadoEn: apartado?.guardadoEn, cuentas: S.cuentas, prefijo: 'apartado' })}
      <div class="form-group" data-opcional="Nota">
        <label for="apartado-nota" class="label">Nota <span class="form-optional">Opcional</span></label>
        <input data-texto="nota" id="apartado-nota" name="nota" class="input" type="text" maxlength="80"
               placeholder="Ej.: la moto de Andrés"
               value="${_esc(apartado?.nota ?? '')}" />
      </div>

      <div class="modal__footer modal__footer--principal">
        <button type="button" class="btn btn-ghost" data-action="modal-close">Cancelar</button>
        <button type="submit" class="btn btn-primary">${botonTexto}</button>
      </div>
    </form>`;
}

/**
 * Reserva nueva con la tarjeta viva (AHO.4f, ADR 216 D10). La tarjeta arriba
 * se arma con lo que respondes (la pinta `apartados/index.js` con
 * `vivaNuevaReserva`): "Lo que no tienes presente y suma mucho" hasta que eliges
 * para qué pago es; luego su teja con el ícono de Finko, la cifra mientras
 * se escribe y el camino de aportes con la fecha. Abajo, una pregunta a la
 * vez: las plantillas en tejas (seis a la vista, "14 más" y "Escribir
 * otro", que escribe en la tarjeta); "¿Cuánto necesitas reunir?" con el
 * teclado de Finko, sin fichas; "¿Para cuándo lo necesitas?" con el
 * calendario y "Sin fecha". La frecuencia viene de tu cobro y se cambia
 * tocando "Cada mes" en la tarjeta. Completa, la tarjeta es el resumen y
 * abajo esperan "Agrega si quieres" y "Crear reserva". Los campos son los de
 * siempre: el `FormData` no cambia (la plantilla elegida no se guarda).
 *
 * GUI.6 (ADR 219 D8): con `apartado`, la misma tarjeta para editar: los
 * datos puestos, la plantilla marcada si el nombre es una ("Escribir otro"
 * si no), la tarjeta completa primero y "Actualizar reserva". El `FormData`
 * es el del formulario de siempre (`normalizarApartado` conserva lo demás).
 *
 * @param {string} frecuencia la de tu cobro (`frecuenciaPrincipalIngresos`) o la de la reserva.
 * @param {import('../../core/state.js').Apartado|null} [apartado] la reserva que se edita.
 * @returns {string}
 */
function _formApartadoPapel(frecuencia, apartado = null) {
  const plantilla = apartado ? (PLANTILLAS_APARTADO.find(p => p.nombre === apartado.nombre)?.nombre ?? '') : null;
  const fecha = apartado?.fechaObjetivo ?? '';
  const frecs = FRECUENCIAS_APORTE.slice().reverse().map(fr => `
          <label class="teja-op reserva-teja reserva-teja--frec">
            <input type="radio" name="frecuenciaAporte" value="${_esc(fr)}"${fr === frecuencia ? ' checked' : ''} />
            <span class="teja-op__t">${_esc(cadaFrecuencia(fr))}</span>
          </label>`).join('');
  return `
    <form id="form-apartado" novalidate data-preguntas="${apartado ? 'Tu reserva' : 'Nueva reserva'}" data-resumen-titulo="Así queda tu reserva"
          data-preguntas-inicio="${apartado ? 'resumen' : ''}"
          data-papel data-papel-viva="reservas" data-papel-vacio="Nueva reserva" data-resumen-opcionales="Dónde lo guardas|Nota">
      ${_htmlVivaReserva()}
      <input type="hidden" id="apartado-icono" name="icono" value="${_esc(_valorIconoEditable(apartado) ?? '')}" />
      <div class="reserva-que" data-pregunta="¿Para qué pago te quieres preparar?" data-pregunta-id="plantilla"
           data-ayuda="Toca uno o escribe el tuyo.">
        <div class="tejas reserva-tejas" role="radiogroup" aria-label="Para qué pago" data-tejas-ancha=".teja-op">
          ${_tejasReserva(plantilla)}
        </div>
      </div>
      <div class="form-group" data-pregunta="¿Cómo se llama ese pago?" data-pregunta-id="nombre" data-papel-escribe data-letras${_sugierePlantillas()}
           data-ayuda="El aseo personal, el SOAT, la matrícula." data-falta="Ponle un nombre a la reserva.">
        <label for="apartado-nombre" class="label deuda-escribe__k">¿Cómo se llama ese pago?</label>
        <textarea data-texto="entidad" id="apartado-nombre" name="nombre" class="input deuda-escribe__in" rows="1" data-enter-sigue
               placeholder="Ej. Revisión de la moto" required aria-required="true" autocomplete="off"
               autocapitalize="sentences" enterkeyhint="next" maxlength="60">${_esc(apartado?.nombre ?? '')}</textarea>
      </div>
      <div class="form-group reserva-monto" data-pregunta="¿Cuánto necesitas reunir?" data-pregunta-id="objetivo" data-resumen="Necesitas"
           data-falta="Escribe cuánto necesitas. Por ejemplo: 520.000">
        <label for="apartado-objetivo" class="label">Monto objetivo</label>
        <input id="apartado-objetivo" name="montoObjetivo" class="input" type="text" inputmode="numeric" data-miles autocomplete="off" placeholder="0" required aria-required="true"
               value="${apartado ? miles(String(apartado.montoObjetivo ?? '')) : ''}" />
      </div>
      <div class="meta-cuando reserva-cuando" data-pregunta="¿Para cuándo lo necesitas?" data-pregunta-id="fecha" data-elige data-resumen="Para el">
        <span hidden data-resumen-valor id="apartado-fecha-resumen">${apartado ? _esc(fecha ? fechaCortaReserva(fecha) : 'Sin fecha') : ''}</span>
        <input type="hidden" id="apartado-fecha" name="fechaObjetivo" value="${_esc(fecha)}" />
        <div class="meta-cuando__chips">
          <button type="button" class="meta-cuando__sin" data-reserva-sin-fecha aria-pressed="${apartado && !fecha ? 'true' : 'false'}">Sin fecha</button>
        </div>
        ${htmlCalendario({ id: 'apartado-calendario' })}
      </div>
      <div class="reserva-frec" data-pregunta="¿Cada cuánto puedes aportar?" data-pregunta-id="frecuencia"
           data-ayuda="Viene de tu cobro. Con otra, cambia el plan de aportes.">
        <div class="tejas reserva-tejas reserva-frecs" role="radiogroup" aria-label="Cada cuánto aportas">${frecs}
        </div>
      </div>
      ${htmlCampoGuardadoEn({ guardadoEn: apartado?.guardadoEn ?? null, cuentas: S.cuentas, prefijo: 'apartado', papel: true })}
      <div class="form-group" data-opcional="Nota" data-pregunta-id="nota" data-titulo-opcional="¿Quieres anotar algo?" data-papel-mas-sub="Por ejemplo: la moto de Andrés">
        <label for="apartado-nota" class="label">Nota <span class="form-optional">Opcional</span></label>
        <input data-texto="nota" id="apartado-nota" name="nota" class="input" type="text" maxlength="80"
               placeholder="Ej.: la moto de Andrés" value="${_esc(apartado?.nota ?? '')}" />
      </div>
      <p class="tviva-pista">Toca un dato de tu reserva para cambiarlo.</p>
      <div class="tviva-agrega" data-papel-extra></div>
      <div class="modal__footer modal__footer--principal">
        <button type="button" class="btn btn-ghost" data-action="modal-close">Cancelar</button>
        <button type="submit" class="btn btn-primary">${icon('check-circle')}${apartado ? 'Actualizar reserva' : 'Crear reserva'}</button>
      </div>
    </form>`;
}

/**
 * AHO.4f (ADR 216 D10): la tarjeta viva de la reserva nueva (oculta: en el
 * teléfono la arma `ui/preguntas.js`). La teja (se toca para elegir otro
 * pago), lo que dice arriba ("Tu reserva", "Necesitas"), el nombre (se
 * escribe aquí con "Escribir otro"), la cifra, el camino y las fichas los
 * pinta `apartados/index.js` con `vivaNuevaReserva` (`detalle.js`).
 * @returns {string}
 */
function _htmlVivaReserva() {
  return `
      <div class="tviva tviva--reserva" data-papel-hoja hidden>
        <div class="papel__hoja tviva__tarjeta" id="reserva-viva">
          <div class="tviva__cab">
            <button type="button" class="tviva__teja" id="reserva-viva-teja" data-preguntas-ir="plantilla" data-papel-de="plantilla" data-papel-tira-teja aria-label="Elegir para qué pago es"></button>
            <div class="tviva__cab-txt">
              <p class="tviva__eyebrow" id="reserva-viva-k" data-papel-tira-k>Tu reserva</p>
              <p class="tviva__titulo reserva-viva__lema" id="reserva-viva-lema">Lo que no tienes presente y suma mucho</p>
              <button type="button" class="papel__l tviva__titulo meta-viva__nombre" id="reserva-viva-nombre" data-preguntas-ir="nombre" data-papel-de="nombre" data-papel-cede="nombre" data-papel-falta="para qué pago" data-papel-tira-t></button>
              <div class="tviva__ranura" data-papel-ranura="nombre"></div>
              <button type="button" class="papel__l tviva__cifra" id="reserva-viva-objetivo" data-preguntas-ir="objetivo" data-papel-de="objetivo" data-papel-falta="cuánto" data-papel-cifra></button>
            </div>
          </div>
          <div class="tviva__cuando" id="reserva-viva-cuando" data-papel-de="fecha" data-papel-falta="para cuándo"></div>
          <div class="tviva__chips" id="reserva-viva-chips"></div>
        </div>
      </div>`;
}

/**
 * GUI.5 (ADR 219 D6 y D7): en "Escribir otro", las plantillas como
 * sugerencias: tocar una la elige, como su teja (pone el nombre y el ícono).
 * @returns {string}
 */
function _sugierePlantillas() {
  return atributoSugerencias(PLANTILLAS_APARTADO.map(p => ({
    n: p.nombre, nota: NOTA_LISTA, icono: p.icono, elige: `plantilla=${p.nombre}`,
  })));
}

/**
 * AHO.4f (ADR 216 D10): las plantillas en tejas con su ícono de Finko. Las
 * seis frecuentes a la vista; las demás esperan detrás de "14 más"; al
 * final, "Escribir otro" (su nombre se escribe en la tarjeta).
 * GUI.6: al editar, `elegida` marca la plantilla de la reserva (y la deja a
 * la vista aunque sea de las otras); '' marca "Escribir otro".
 * @param {string|null} [elegida]
 * @returns {string}
 */
function _tejasReserva(elegida = null) {
  const teja = (p, extra) => `
          <label class="teja-op reserva-teja${extra ? ' reserva-teja--extra' : ''}"${extra && p.nombre !== elegida ? ' hidden' : ''}>
            <input type="radio" name="plantilla" value="${_esc(p.nombre)}" data-icono="${_esc(p.icono)}"${p.nombre === elegida ? ' checked' : ''} />
            <span class="teja-op__teja" aria-hidden="true">${iconoCategoria(p.icono)}</span>
            <span class="teja-op__t" data-teja-nombre>${_esc(p.nombre)}</span>
          </label>`;
  const frecuentes = PLANTILLAS_APARTADO_FRECUENTES.map(n => PLANTILLAS_APARTADO.find(p => p.nombre === n)).filter(Boolean);
  const resto = PLANTILLAS_APARTADO.filter(p => !PLANTILLAS_APARTADO_FRECUENTES.includes(p.nombre));
  const mas = resto.length === 0 ? '' : `
          <button type="button" class="teja-op reserva-teja reserva-teja--punteada reserva-teja--mas" data-reserva-mas aria-expanded="false" aria-label="Ver las otras ${resto.length} plantillas">
            <span class="teja-op__teja" aria-hidden="true">${icon('chevron-down')}</span>
            <span class="reserva-teja__txt" aria-hidden="true"><span class="teja-op__t">${resto.length} más</span><span class="reserva-teja__s">Impuestos, mascotas…</span></span>
          </button>`;
  return frecuentes.map(p => teja(p, false)).join('')
    + resto.map(p => teja(p, true)).join('')
    + mas
    + `
          <label class="teja-op reserva-teja reserva-teja--punteada reserva-teja--otro">
            <input type="radio" name="plantilla" value="" data-icono="i-apartados"${elegida === '' ? ' checked' : ''} />
            <span class="teja-op__teja" aria-hidden="true">${icon('edit')}</span>
            <span class="reserva-teja__txt"><span class="teja-op__t">Escribir otro</span><span class="reserva-teja__s">Con tu nombre</span></span>
          </label>`;
}

/**
 * Valor a prellenar en el selector de ícono al editar. Un apartado creado
 * desde una plantilla rápida guarda el emoji curado tal cual (`_aplicarPlantilla`
 * en index.js, no pasa por el picker), y un emoji no es un `data-icon` válido
 * del catálogo: el picker arrancaría con el recuadro vacío en vez de romperse
 * intentando resolverlo como símbolo (mismo criterio de `metas/view.js`).
 * @param {import('../../core/state.js').Apartado|null} apartado
 * @returns {string|null}
 */
function _valorIconoEditable(apartado) {
  if (!apartado?.icono) return null;
  return /^[a-z]-/.test(apartado.icono) ? apartado.icono : null;
}

// ── FORMULARIO: APORTAR A UN APARTADO ────────────────────────────

/**
 * Devuelve el HTML del formulario para aportar dinero a un apartado existente.
 * Reusa el patrón 0/1/varias cuentas: con una sola cuenta activa la asume.
 *
 * @param {import('../../core/state.js').Apartado} apartado
 * @param {{aportePorPeriodo:number, etiquetaPeriodo:string}|null} [sugerencia]
 *   Salida de `calcularAporteSugerido()` (AP.5a): con fecha objetivo y
 *   frecuencia, el monto ya calculado prellena el campo en vez de dejarlo en
 *   blanco (el usuario ya vio este número en el hint del propio apartado; no
 *   tiene sentido pedirle que lo vuelva a escribir). Sigue siendo editable.
 * @param {{ papel?: boolean }} [opciones] AHO.4g (ADR 216 D11): en el
 *   teléfono, el aporte con la tarjeta viva (`_formAporteReservaPapel`).
 * @returns {string}
 */
export function renderFormAporteApartado(apartado, sugerencia = null, { papel = false } = {}) {
  if (papel) return _formAporteReservaPapel(apartado, sugerencia);
  const { faltante } = calcularProgreso(apartado);

  // T10 (A12): una sola línea de contexto, legible, arriba del campo. Antes
  // iba con `form-hint--muted` (la clase de las ayudas atenuadas) y decía
  // "faltan" por tercera vez, después de la fila que el usuario acaba de tocar
  // y del anillo; el porcentaje entre paréntesis tampoco agregaba. La fecha,
  // que es el dato que faltaba en esta hoja, entra en su lugar.
  // ADR 133 D4: antes del monto, cuánto llevas con la barra y su rayita, y si
  // vas atrás; las preguntas en frase, como "Nuevo gasto" (ADR 132 D9).
  const { pct, planPct } = estadoDeBolsa(apartado, hoy());
  const plan = planDeReferencia(apartado, hoy());
  const atras = plan && plan.delta <= -1
    ? ` · <span class="aporte-reserva__atras">vas ${Math.abs(plan.delta) === 1 ? 'un aporte' : `${Math.abs(plan.delta)} aportes`} atrás</span>`
    : '';
  const faltanteStr = faltante > 0
    ? `<p class="aporte-reserva__falta">Te faltan ${f(faltante)}${apartado.fechaObjetivo ? ` para el ${fechaLegible(apartado.fechaObjetivo)}` : ''}${atras}</p>`
    : '';
  const rayita = planPct === null || planPct >= 100 ? '' : `<i style="left:${planPct}%"></i>`;

  const cuentasActivas = (S.cuentas ?? []).filter(c => c.activa !== false);
  // AH.9 (ADR 174 D4): si dice dónde está, el aporte sale de esa cuenta.
  const cuentaHtml     = renderSelectorCuenta(cuentasActivas, { label: '¿De qué cuenta sale?', selectedId: cuentaDeGuardado(apartado.guardadoEn, cuentasActivas)?.id ?? null });

  const montoSugerido = sugerencia?.aportePorPeriodo > 0 ? sugerencia.aportePorPeriodo : null;
  const valorHtml   = montoSugerido ? ` value="${miles(montoSugerido)}"` : '';
  const hintPrefill = montoSugerido
    ? `<p class="form-hint">Es lo que te toca aportar ${_esc(sugerencia.etiquetaPeriodo)} para llegar a tiempo. Puedes cambiarlo.</p>`
    : '';

  return `
    <form id="form-aporte-apartado" novalidate data-etapas-monto="¿Cuánto vas a aportar?"
          data-atajos="${_esc(JSON.stringify(faltante > 0 ? [{ t: 'Lo que falta', v: faltante }] : []))}">
      <input type="hidden" name="apartadoId" value="${_esc(apartado.id)}" />
      <div class="aporte-reserva__contexto">
        <p class="aporte-reserva__llevas">Llevas <strong>${f(apartado.montoActual ?? 0)}</strong> de ${f(apartado.montoObjetivo ?? 0)}</p>
        <span class="detalle-reserva__barra" aria-hidden="true"><span style="width:${pct}%"></span>${rayita}</span>
        ${faltanteStr}
      </div>
      <div class="monto-hero">
        <label for="aporte-apartado-monto" class="monto-hero__label">¿Cuánto vas a aportar?</label>
        <div class="monto-hero__box">
          <span class="monto-hero__prefijo" aria-hidden="true">$</span>
          <input id="aporte-apartado-monto" name="monto" class="input input--big-amount" type="text"
                 placeholder="0"${valorHtml}
                 required aria-required="true"
                 autocomplete="off" inputmode="numeric" data-miles />
        </div>
        ${hintPrefill}
      </div>
      ${cuentaHtml}
      <div class="modal__footer modal__footer--principal">
        <button type="button" class="btn btn-ghost" data-action="modal-close">Cancelar</button>
        <button type="submit" class="btn btn-primary" id="aporte-apartado-enviar"><svg class="icon" aria-hidden="true"><use href="#i-check"/></svg><span>${montoSugerido ? `Aportar ${f(montoSugerido)}` : 'Aportar a la reserva'}</span></button>
      </div>
    </form>`;
}

/**
 * Aportar a una reserva con la tarjeta viva (AHO.4g, ADR 216 D11): el
 * patrón del aporte a una meta, con la barra de la reserva. Arriba la
 * tarjeta verde: su teja, "Aportas", "SOAT · para el 15 de marzo", la
 * cifra, la barra con lo que llevas y la rayita de hoy, y una línea de
 * consecuencia (la pinta `apartados/index.js`). Abajo "¿Cuánto aportas?"
 * con "Sale de" ya elegido (donde la guardas o la de más saldo, se toca
 * para cambiarla), las fichas "Te toca" (lo de este período) y "Lo que
 * falta" y el teclado de Finko. Viene con lo que te toca, y un toque
 * guarda: el botón dice la cifra ("Aportar $86.700").
 *
 * @param {import('../../core/state.js').Apartado} apartado
 * @param {{aportePorPeriodo:number}|null} sugerencia
 * @returns {string}
 */
function _formAporteReservaPapel(apartado, sugerencia) {
  const { faltante } = calcularProgreso(apartado);
  const cuentasActivas = (S.cuentas ?? []).filter(c => c.activa !== false);
  const cuota = sugerencia?.aportePorPeriodo > 0 ? Math.min(sugerencia.aportePorPeriodo, faltante) : 0;
  const atajos = [
    ...(cuota > 0 ? [{ t: 'Te toca', v: cuota }] : []),
    ...(faltante > 0 && faltante !== cuota ? [{ t: 'Lo que falta', v: faltante }] : []),
  ];
  const cuentaHtml = renderSelectorCuenta(cuentasActivas, {
    label: '¿De qué cuenta sale el aporte?',
    selectedId: cuentaDeGuardado(apartado.guardadoEn, cuentasActivas)?.id ?? null,
    plegable: false,
  });
  const remate = cuota > 0 ? `Aportar ${f(cuota)}` : 'Aportar';
  return `
    <form id="form-aporte-apartado" novalidate data-preguntas="Aportar a una reserva" data-papel data-papel-viva="reservas"
          data-papel-vacio="${_esc(apartado.nombre ?? 'Reserva')}">
      <input type="hidden" name="apartadoId" value="${_esc(apartado.id)}" />
      ${_htmlVivaAporteReserva(apartado, Boolean(cuentaHtml))}
      <div class="form-group reserva-aporta" data-pregunta="¿Cuánto aportas?" data-pregunta-id="monto" data-resumen=""
           data-atajos="${_esc(JSON.stringify(atajos))}" data-falta="Escribe cuánto aportas. Por ejemplo: 100.000"
           data-seguir-guarda="${_esc(remate)}"${cuota > 0 ? '' : ' data-seguir-apagado'}>
        <label for="aporte-apartado-monto" class="label">Monto del aporte</label>
        <input id="aporte-apartado-monto" name="monto" class="input" type="text" placeholder="0" value="${cuota > 0 ? miles(cuota) : ''}"
               required aria-required="true" autocomplete="off" inputmode="numeric" data-miles />
        ${cuentaHtml ? '<div class="tviva-sale-caja" id="aporte-reserva-sale"></div>' : ''}
      </div>
      ${cuentaHtml ? `<div data-pregunta="¿De qué cuenta sale?" data-pregunta-id="cuenta" data-resumen="" data-falta="Elige de qué cuenta sale el aporte.">
      ${cuentaHtml}
      </div>` : ''}
      <div class="modal__footer modal__footer--principal">
        <button type="button" class="btn btn-ghost" data-action="modal-close">Cancelar</button>
        <button type="submit" class="btn btn-primary">${icon('check-circle')}<span data-aporte-remate>${_esc(remate)}</span></button>
      </div>
    </form>`;
}

/**
 * AHO.4g: la tarjeta del aporte (oculta: en el teléfono la arma
 * `ui/preguntas.js`). La teja de la reserva, "Aportas", su nombre con la
 * fecha, la cifra, la barra y la consecuencia; "Sale de" va en la tarjeta
 * completa (`data-papel-resumen`), después de cambiar la cuenta.
 * @param {import('../../core/state.js').Apartado} apartado
 * @param {boolean} conCuenta
 * @returns {string}
 */
function _htmlVivaAporteReserva(apartado, conCuenta) {
  return `
      <div class="tviva tviva--reservas" data-papel-hoja hidden>
        <div class="papel__hoja tviva__tarjeta" id="aporte-reserva-viva">
          <div class="tviva__cab">
            <span class="tviva__teja" data-papel-tira-teja aria-hidden="true">${glifoApartado(apartado)}</span>
            <div class="tviva__cab-txt">
              <p class="tviva__eyebrow" data-papel-tira-k>Aportas</p>
              <p class="tviva__titulo tviva__titulo--chico">${_esc(tituloAporteReserva(apartado))}</p>
              <button type="button" class="papel__l tviva__cifra" id="aporte-reserva-papel-monto" data-preguntas-ir="monto" data-papel-de="monto" data-papel-falta="cuánto aportas" data-papel-cifra></button>
            </div>
          </div>
          <div id="aporte-reserva-barra"></div>
          <div class="tviva__consecs" id="aporte-reserva-consec"></div>${conCuenta ? `
          <button type="button" class="papel__l tviva__fila" id="aporte-reserva-papel-cuenta" data-preguntas-ir="cuenta" data-papel-de="cuenta" data-papel-falta="de qué cuenta sale" data-papel-resumen></button>` : ''}
        </div>
      </div>`;
}

/**
 * "Ya la usé" en el teléfono (AHO.4g, ADR 216 D11): una hoja corta en tinta
 * y coral, sin preguntas. La tarjeta dice lo que sale ("−$520.000"), la
 * barra vacía y punteada, qué pasa después y que queda como gasto en Otros
 * sin tocar tus cuentas; abajo "Sí, ya la usé" y "Cancelar". Lo guarda
 * `apartados/index.js`.
 *
 * @param {import('../../core/state.js').Apartado} apartado
 * @returns {string}
 */
export function renderUsarReserva(apartado) {
  const v = vivaUsarReserva(apartado);
  return `
    <div class="tviva-usar" data-usar-reserva="${_esc(apartado.id)}">
      <div class="tviva tviva--salida">
        <div class="tviva__tarjeta" id="usar-reserva-viva">
          <div class="tviva__cab">
            <span class="tviva__teja" aria-hidden="true">${glifoApartado(apartado)}</span>
            <div class="tviva__cab-txt">
              <p class="tviva__eyebrow">Sale de la reserva</p>
              <p class="tviva__titulo tviva__titulo--chico">${_esc(v.titulo)}</p>
              ${v.cifra}
            </div>
          </div>
          ${v.barra}
          ${v.lineas}
        </div>
      </div>
      <div class="modal__footer modal__footer--principal">
        <button type="button" class="btn btn-ghost" data-action="modal-close">Cancelar</button>
        <button type="button" class="btn btn-primary" data-usar-si>${icon('check')}<span>Sí, ya la usé</span></button>
      </div>
    </div>`;
}
