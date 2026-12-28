/**
 * metas/view.js - generación de HTML para el dominio de metas de ahorro.
 * Puede leer S. No puede mutarlo. Sin lógica de negocio.
 */

import { miles } from '../../infra/miles.js';
import { S } from '../../core/state.js';
import { f, fechaLegible, esc as _esc } from '../../infra/utils.js';
import { emptyArt, iconoCategoria, icon } from '../../infra/icons.js';
import { htmlCalendario } from '../../ui/calendario-finko.js';
import { coberturaFondo, mesesEnPalabras } from '../../infra/bolsas.js';
import { arcoProgreso, siluetaMeta } from '../../infra/svg.js';
import { SALDO_MASCARA_CUENTA } from '../../infra/render.js';
import { renderSelectorCuenta } from '../../infra/cuenta-helper.js';
import { htmlCampoGuardadoEn, cuentaDeGuardado } from '../../infra/guardado-en.js';
import { renderIconoPicker } from '../../infra/icon-picker.js';
import {
  CATEGORIAS_META_USUARIO, CATEGORIA_META_ICONO, CATEGORIA_META_SILUETA,
  ICONOS_CATEGORIA_PERSONALIZADA, SUBCATEGORIAS_META,
} from '../../core/constants.js';
import { categoriasConHijos, hijosDeCategoria } from '../../infra/taxonomia.js';
import {
  metasCumplidas, calcularProgreso, calcularAhorroPorPeriodo,
  etiquetaPeriodoAhorro, frecuenciaPrincipalIngresos,
  ordenarMetasPorPlazo, resumenMetas,
} from './logic.js';
import { rutaViaje } from './viaje.js';
import { esViaje, htmlFilaMeta, htmlSiguienteMeta, formaSilueta as _formaSilueta, iconoMeta as _iconoMeta, fechaLargaMeta } from './detalle.js';
import { htmlOjoTarjeta, montosOcultos } from '../../infra/privacidad.js';
import { htmlVacioCorto, htmlPuente } from '../../ui/orientacion.js';

// ── LISTA DE METAS ───────────────────────────────────────────────

/**
 * Renderiza la lista de metas en `#lista-metas`.
 * No-op si el contenedor no existe.
 *
 * **Ficha 09 de la auditoría móvil: la tarjeta no se toca, cambia la lista que
 * la contiene.** La sección cabía en tarjeta y media a 390px, así que sus tres
 * problemas eran de lista y no de pieza:
 *
 * - **Cabeza** (G2): la franja con lo reunido, lo que falta y cuántas metas
 *   son. La portada de Ahorro lo decía y la sección lo perdía al entrar.
 * - **Orden** (G1): urgencia primero, con divisores visibles, el mismo patrón
 *   que Por pagar. Antes salían en orden de creación, y con una sola tarjeta
 *   visible ese orden era la respuesta al azar a "¿a cuál le aporto?".
 * - **Final** (G3): la meta cumplida baja de tarjeta (290px) a fila compacta
 *   (52px). Comprimir no es desaparecer, que era el problema que DIS.13
 *   arregló.
 *
 * DIS.13 (MT.d, FM4): las metas cumplidas dejan de desaparecer. Van en un
 * bloque propio al final, apagadas pero presentes: el logro queda a la vista
 * y la fila sigue siendo editable y eliminable (antes su DOM ni se pintaba).
 * El estado vacío solo aparece cuando no hay ninguna meta, de ningún tipo:
 * "Sin metas de ahorro" encima de una lista de metas cumplidas se
 * contradiría (regla R51).
 *
 * DIS.13 (MT.b, FM5): toda cifra en pesos de la sección respeta
 * `S.config.ocultarSaldo`, el mismo flag del ojo de Inicio (regla R20). El
 * porcentaje del anillo no se enmascara: muestra proporción, no magnitud.
 */
export function renderListaMetas() {
  const el = document.getElementById('lista-metas');
  if (!el) return;

  const { conPlazo, sinPlazo } = ordenarMetasPorPlazo(S.metas);
  const cumplidas = metasCumplidas(S.metas);
  const hayActivas = conPlazo.length + sinPlazo.length > 0;

  if (!hayActivas && cumplidas.length === 0) {
    el.innerHTML = metasEnTelefono() ? _vacioTelefono() : _renderEmptyState();
    return;
  }

  // MT.4: el ritmo de ahorro sugerido usa la frecuencia real de ingreso del
  // usuario (quincenal, mensual...), no "por día" fijo. Se calcula una sola
  // vez para toda la lista: es la misma frecuencia para todas las metas.
  const frecuenciaIngresos = frecuenciaPrincipalIngresos(S.ingresos);
  const oculto = montosOcultos('metas');

  if (metasEnTelefono()) {
    el.innerHTML = _listaTelefono({ conPlazo, sinPlazo, cumplidas, hayActivas, frecuenciaIngresos, oculto });
    return;
  }

  const tarjeta = meta => _renderMetaCard(meta, frecuenciaIngresos, oculto);

  // El divisor del grupo con plazo solo sale cuando hay un segundo grupo con
  // el que contrastar: si todas las metas tienen fecha, el rótulo nombraría
  // lo único que hay. R89 pide decir el criterio del orden, no rotular por
  // rotular.
  // ADR 122 D1 (R89a): el divisor dice también el orden, como el canvas.
  const conPlazoHtml = conPlazo.length > 0
    ? (sinPlazo.length > 0 ? _divisorGrupo('Con plazo · la más cercana primero') : '') + conPlazo.map(tarjeta).join('')
    : '';

  const sinPlazoHtml = sinPlazo.length > 0
    ? _divisorGrupo('Sin plazo') + sinPlazo.map(tarjeta).join('')
    : '';

  const cumplidasHtml = cumplidas.length > 0
    ? _divisorGrupo('Cumplidas', String(cumplidas.length))
      + `<div class="metas-cumplidas">${cumplidas.map(meta => _renderFilaCumplida(meta, oculto)).join('')}</div>`
    : '';

  el.innerHTML = `
    ${hayActivas ? _lineaFondo() : ''}
    ${hayActivas ? _renderFranjaMetas(oculto) : ''}
    ${conPlazoHtml}
    ${sinPlazoHtml}
    ${cumplidasHtml}`;
}

/** Dónde iba el avión de cada viaje la última vez que se pintó (ADR 369). */
const _vuelos = new Map();

/**
 * De dónde a dónde vuela el avión de un viaje: si su avance cambió, sale de
 * donde estaba. La lista se pinta varias veces por aporte; `pasado` deja que
 * la segunda siga el vuelo.
 * @param {import('../../core/state.js').Meta} meta
 * @returns {{ desde?: number, pasado?: number }}
 */
function _vueloDe(meta) {
  if (!esViaje(meta)) return {};
  const { porcentaje } = calcularProgreso(meta);
  const antes = _vuelos.get(meta.id);
  if (!antes || antes.llega !== porcentaje) _vuelos.set(meta.id, { desde: antes?.llega ?? porcentaje, llega: porcentaje, cuando: Date.now() });
  const { desde, cuando } = _vuelos.get(meta.id);
  return { desde, pasado: Date.now() - cuando };
}

/** Bajo 1024px la lista se pinta en filas con su hoja (ADR 133 D5). */
export function metasEnTelefono() {
  return window.matchMedia?.('(max-width: 1023.98px)').matches === true;
}

/**
 * La lista en el teléfono (ADR 133 D5, AHO.1b del ADR 212 D3): la tarjeta de
 * identidad, el aviso del fondo y los grupos en frase. "Con plazo" abre con
 * la meta más cercana en grande (`htmlSiguienteMeta`) y sigue con las demás
 * en filas; "Sin plazo" ofrece ponerles fecha; "Cumplidas" dice cuándo se
 * lograron, y un viaje completo sin usar conserva su tarjeta con el avión en
 * el destino (ADR 369). Una nueva se agrega con el + (ADR 288). La pista "Toca + para aportar" sale: el
 * botón de la siguiente meta ya lo dice.
 */
function _listaTelefono({ conPlazo, sinPlazo, cumplidas, hayActivas, frecuenciaIngresos, oculto }) {
  const lista = metas => (metas.length === 0 ? ''
    : `<div class="bolsa-lista">${metas.map(meta => htmlFilaMeta(meta, frecuenciaIngresos, oculto, _vueloDe(meta))).join('')}</div>`);
  const grupo = (titulo, sub, cuerpo) => `
    <section class="bolsa-grupo metas-grupo" aria-label="${_esc(titulo)}">
      <div class="bolsa-grupo__head"><h2 class="bolsa-grupo__titulo">${_esc(titulo)}</h2>${sub ? `<span class="bolsa-grupo__sub">${_esc(sub)}</span>` : ''}</div>
      ${cuerpo}
    </section>`;

  const [siguiente, ...resto] = conPlazo;
  const grande = meta => htmlSiguienteMeta(meta, frecuenciaIngresos, oculto, undefined, _vueloDe(meta));
  const llegaron = cumplidas.filter(meta => esViaje(meta) && !meta.usadaEl);
  const demas = cumplidas.filter(meta => !llegaron.includes(meta));
  const grupos = [
    siguiente ? grupo('Con plazo', 'La más cercana primero', grande(siguiente) + lista(resto)) : '',
    sinPlazo.length > 0 ? grupo('Sin plazo', `Con fecha, Finko calcula cuánto guardar ${etiquetaPeriodoAhorro(frecuenciaIngresos)}`, lista(sinPlazo)) : '',
    cumplidas.length > 0 ? grupo(`Cumplidas · ${cumplidas.length}`, '', llegaron.map(grande).join('') + lista(demas)) : '',
  ].join('');

  return `
    ${hayActivas ? _renderFranjaMetas(oculto, true) : ''}
    ${hayActivas ? _lineaFondo() : ''}
    ${grupos}`;
}

/**
 * Media línea sobre la lista cuando el fondo de emergencia no está completo
 * (ADR 116 D5, AH4 del ADR 069 D7): conviene completarlo antes que una meta,
 * y la portada de Ahorro lo decía, pero aquí no. Sin montos a la vista: son
 * meses, no montos (R20). Fondo completo o sin gastos fijos que medir: nada.
 * @returns {string}
 */
function _lineaFondo() {
  const fondo = S.ahorro?.fondoEmergencia;
  // ADR 133 D5: el enlace va aparte, a la derecha; en el teléfono la línea
  // es una tarjeta con su teja.
  const ir = '<a class="link metas-fondo__ir" href="#fondo">Ir al fondo</a>';
  let frase = '';
  if (!fondo?.activo) {
    frase = 'Todavía no tienes fondo de emergencia. Conviene empezar por él.';
  } else {
    const c = coberturaFondo(S.ahorro, S.compromisos);
    if (!c || c.meses >= c.metaMeses) return '';
    frase = `Tu fondo de emergencia va en <b>${mesesEnPalabras(c.meses)} de ${c.metaMeses} ${c.metaMeses === 1 ? 'mes' : 'meses'}</b>. Conviene completarlo primero.`;
  }
  return `<p class="metas-fondo">${icon('ahorro')}<span class="metas-fondo__texto">${frase}</span> ${ir}</p>`;
}

/**
 * Franja que encabeza la lista (ficha 09, hallazgo G2): las tres cifras que la
 * portada de Ahorro ya anunciaba y que se perdían al entrar a la sección.
 *
 * Anatomía de `renderHeroCompromisos()`: rótulo, cifra grande, barra y línea
 * de contexto. No se duplica la fila de siluetas del carril: la ficha 04 dejó
 * a la portada comparando y a la sección administrando, así que lo que le
 * faltaba a la sección era cabeza, no un segundo carril.
 *
 * El rótulo **declara su alcance** ("en tus 3 metas", regla R82): la cifra no
 * cuenta el Fondo, ni las Reservas, ni las metas ya cumplidas. El conteo y el
 * porcentaje van sin máscara: no son magnitudes de dinero (regla R20).
 *
 * En el teléfono la línea dice también de cuánto es el porcentaje ("25% de
 * $31.300.000 · te faltan $23.400.000", AHO.1b del ADR 212 D3).
 *
 * @param {boolean} oculto `S.config.ocultarSaldo`.
 * @param {boolean} [telefono=false]
 * @returns {string}
 */
function _renderFranjaMetas(oculto, telefono = false) {
  const { reunido, faltante, objetivo, porcentaje, enCurso } = resumenMetas(S.metas);
  const m = valor => (oculto ? SALDO_MASCARA_CUENTA : f(valor));

  const alcance = enCurso === 1 ? 'en tu meta' : `en tus ${enCurso} metas`;

  return `
    <div class="hero-metas">
      <p class="hero-metas__label">Reunido ${alcance}</p>
      <div class="cifra-y-ojo"><p class="hero-metas__valor" data-cabe="tarjeta">${m(reunido)}</p>${telefono ? htmlOjoTarjeta(oculto, 'ojo-cifra') : ''}</div>
      <div class="hero-metas__barra" role="img" aria-label="${porcentaje}% de lo que suman tus objetivos">
        <div class="hero-metas__barra-fill" style="width:${porcentaje}%"></div>
      </div>
      <p class="hero-metas__meta"><strong>${porcentaje}%</strong>${telefono ? ` de ${m(objetivo)}` : ''} · te faltan ${m(faltante)}</p>
    </div>`;
}

/**
 * Divisor de grupo de la lista. Es el mismo componente con el que Por pagar
 * separa fijos de deudas (`.grupo-eyebrow-fila`), con su hueco de la derecha
 * para el dato del grupo: allá el indicador de estrategia, acá el contador de
 * metas cumplidas.
 *
 * @param {string} rotulo
 * @param {string} [extra] dato a la derecha; sin él, el hueco no se pinta.
 * @returns {string}
 */
function _divisorGrupo(rotulo, extra = '') {
  return `
    <div class="grupo-eyebrow-fila">
      <p class="grupo-eyebrow">${_esc(rotulo)}</p>
      ${extra ? `<span class="grupo-eyebrow-fila__extra">${_esc(extra)}</span>` : ''}
    </div>`;
}

/**
 * Fila compacta de una meta cumplida (ficha 09, hallazgo G3).
 *
 * DIS.14 decidió que "un estado terminal conserva su forma", y era la
 * respuesta correcta al problema de DIS.13: antes la meta cumplida
 * desaparecía. Pero conservar la tarjeta entera cobra 290px por cada meta
 * lograda, así que quien cumple metas es quien peor lo pasa. Comprimir no es
 * desaparecer: la fila mide 52px, aplica la regla R7 (un estado terminal apaga
 * sus indicadores de futuro) y conserva las dos acciones.
 *
 * Toma la anatomía del `.silbtn` del carril de Ahorro (figura, nombre y un
 * dato a la derecha) y le cambia ese dato: el porcentaje sería 100 en todas
 * las filas y no informaría de nada, así que su sitio lo ocupa el monto
 * logrado.
 *
 * **La fila entera abre el editar** y el eliminar queda en su propio botón de
 * ícono a la derecha: son dos botones hermanos, no uno dentro de otro. El
 * `renderFormMeta()` no tiene eliminar, así que sin ese botón borrar una meta
 * cumplida se quedaría sin puerta.
 *
 * **La fecha de cumplimiento no se pinta**: no existe en el modelo. `Meta` no
 * tiene `fechaCumplida` y `montoActual` es un campo cacheado sin ledger de
 * aportes, así que "Cumplida el 12 de mayo" exigiría dato nuevo y bump de
 * schema. Es el mismo hueco que `contexto/metas.md` ya declara como insumo de
 * ARQ.1, y esta ficha no lo abre.
 *
 * La clave del `clipPath` de la silueta es propia (`cumplida-<id>`): la
 * sección usa `<id>` y el carril `carril-<id>`, y dos siluetas con la misma
 * clave se recortan con la figura equivocada.
 *
 * @param {import('../../core/state.js').Meta} meta
 * @param {boolean} oculto `S.config.ocultarSaldo` (regla R20).
 * @returns {string}
 */
function _renderFilaCumplida(meta, oculto) {
  const id     = _esc(meta.id);
  const nombre = _esc(meta.nombre ?? 'Meta');
  const forma  = _formaSilueta(meta);
  const monto  = oculto ? SALDO_MASCARA_CUENTA : f(Number(meta.montoActual) || 0);

  const figura = forma
    ? siluetaMeta(100, { forma, clave: `cumplida-${meta.id}`, decorativa: true })
    : _iconoMeta(meta, 'icon meta-fila__glifo');

  // ADR 295 D1: la que ya se usó solo se lee; la otra se edita y ofrece usarla.
  const usada = meta.usadaEl ? ` · usada el ${fechaLegible(meta.usadaEl)}` : '';
  const datos = `
        <span class="meta-fila__fig" aria-hidden="true">${figura}</span>
        <span class="meta-fila__lb">${nombre}${usada}</span>
        <span class="meta-fila__monto">${monto}</span>`;

  return `
    <div class="meta-fila" data-id="${id}" data-dom="metas">
      ${usada ? `<div class="meta-fila__btn">${datos}
      </div>` : `<button class="meta-fila__btn" type="button"
              data-action="editar-meta" data-id="${id}"
              aria-label="Editar la meta cumplida ${nombre}, ${monto} logrados">${datos}
      </button>
      <button class="apartado-fila__accion" type="button"
              data-action="usar-meta" data-id="${id}"
              aria-label="Marcar ${nombre} como usada">Ya la usé</button>`}
      <button class="btn-icon meta-fila__eliminar" type="button"
              data-action="eliminar-meta" data-id="${id}"
              aria-label="Eliminar meta ${nombre}">
        <svg class="icon" aria-hidden="true"><use href="#i-trash"/></svg>
      </button>
    </div>`;
}

/**
 * DIS.14 (arquitectura A2): la meta deja de ser una fila horizontal y pasa a
 * ser una tarjeta vertical con medidor semicircular. El cambio no es de
 * estilo, es de arquitectura de información:
 *
 * - **El objetivo deja de competir con lo acumulado.** Antes eran dos cifras
 *   enfrentadas ("$1.200.000" contra "de $3.500.000") y la grande era la de lo
 *   que falta. Ahora el objetivo es el extremo derecho de la escala del arco y
 *   la única cifra grande es la que el usuario ya logró.
 * - **El ícono de la meta vive en el centro del arco**, no junto al nombre: el
 *   progreso rodea a lo que se persigue, y a 44px la meta se reconoce sin leer.
 *   Va sobrepuesto y no dentro del SVG porque `meta.icono` puede ser un emoji
 *   heredado (CAT.2b), que dentro de `<text>` conviviría mal con el símbolo del
 *   sprite (mismo criterio que `.apartado__anillo-icono`).
 * - **Un dato que no existe se ofrece, no se rellena:** sin fecha límite no hay
 *   plan de aportes, así que el hueco lo ocupa la invitación a ponerle fecha.
 * - **Un estado terminal conserva su forma:** la meta cumplida mantiene la
 *   tarjeta y cambia su contenido (arco cerrado, sin acción de aportar).
 * - La acción principal ocupa el ancho completo y las dos secundarias caen a un
 *   renglón de menor peso, ambas con los 44px de la regla R4 (antes "+ Abonar"
 *   era un `btn-sm` de 36px, el hallazgo MT.g).
 *
 * Se conserva de DIS.13 lo que la arquitectura no reemplaza: la máscara del ojo
 * de privacidad en toda cifra en pesos (regla R20; el porcentaje, el número de
 * aportes y las fechas no se enmascaran, que no son magnitudes de dinero) y el
 * anillo accesible sin `aria-hidden` en su contenedor (regla R11).
 *
 * @param {import('../../core/state.js').Meta} meta
 * @param {string} frecuenciaIngresos - una de FRECUENCIAS_AHORRO (MT.4).
 * @param {boolean} [oculto=false] `S.config.ocultarSaldo` (MT.b, regla R20).
 */
function _renderMetaCard(meta, frecuenciaIngresos, oculto = false) {
  const nombre  = _esc(meta.nombre);
  const id      = _esc(meta.id);
  const { porcentaje, faltante, completada } = calcularProgreso(meta);
  const ahorro  = calcularAhorroPorPeriodo(meta, frecuenciaIngresos);
  const m       = (n) => oculto ? SALDO_MASCARA_CUENTA : f(n);

  // El corte del bloque manda sobre el recálculo: una meta marcada como
  // cumplida se pinta como cumplida aunque su objetivo haya cambiado después.
  const cumplida  = meta.completada === true || completada;
  const claseArco = cumplida ? 'complete' : porcentaje >= 80 ? 'near' : 'default';
  const glifo     = _glifoMeta(meta, porcentaje, cumplida);
  const acumulado = meta.montoActual ?? 0;
  const enCero    = acumulado <= 0;

  // Con la meta en cero la cifra grande sería "$0" bajo un arco vacío: doble
  // señal de ausencia justo en el momento más frágil. Cede su línea a la frase
  // que nombra el primer paso, y el objetivo pasa a encabezar los datos.
  const heroHtml = (!cumplida && enCero)
    ? `<p class="meta-card__frase">Tu primer aporte arranca el camino</p>`
    : `<p class="meta-card__monto">${m(acumulado)}</p>`;

  const datos = [];
  if (cumplida) {
    datos.push({ texto: 'Meta cumplida', tono: 'fuerte' });
  } else {
    datos.push({
      texto: enCero ? `Objetivo: ${m(meta.montoObjetivo ?? 0)}` : `Faltan ${m(faltante)}`,
      tono:  'fuerte',
    });
    if (ahorro) {
      const plural = ahorro.numPeriodos === 1 ? 'aporte' : 'aportes';
      datos.push({ texto: `${ahorro.numPeriodos} ${plural} de ${m(ahorro.montoPorPeriodo)} ${_esc(ahorro.etiqueta)}` });
    }
    datos.push({
      texto: meta.fechaLimite ? `Meta: ${fechaLegible(meta.fechaLimite)}` : 'Sin fecha límite',
      tono:  'suave',
    });
  }

  const datosHtml = datos
    .map(d => `<p class="meta-card__dato${d.tono ? ` meta-card__dato--${d.tono}` : ''}">${d.texto}</p>`)
    .join('');

  // El hueco que deja el plan de aportes ausente no se rellena: se pide lo que
  // falta, en el mismo lugar donde iría. La invitación abre el formulario de
  // edición, que es donde vive el campo de fecha.
  const nudgeFechaHtml = (!cumplida && !meta.fechaLimite)
    ? `<p class="meta-card__nudge">Ponle una fecha y Finko calcula cuánto guardar ${_esc(etiquetaPeriodoAhorro(frecuenciaIngresos))}.
         <button class="meta-card__nudge-cta"
                 data-action="editar-meta"
                 data-id="${id}"
                 aria-label="Ponerle fecha límite a ${nombre}">Elegir fecha</button></p>`
    : '';

  // ADR 107 D2 (cerrado por el ADR 116 D3): con plan, el botón dice cuánto
  // aportar, como en Reservas. Con el ojo puesto, solo "Aportar".
  const etiquetaAportar = enCero
    ? 'Hacer el primer aporte'
    : (ahorro && !oculto ? `Aportar ${f(ahorro.montoPorPeriodo)}` : 'Aportar');
  const aportarHtml = !cumplida
    ? `<button class="meta-card__aportar"
                type="button"
                data-action="abonar-meta"
                data-id="${id}"
                aria-label="Aportar a ${nombre}">${etiquetaAportar}</button>`
    : '';

  return `
    <article class="meta-card${cumplida ? ' meta-card--cumplida' : ''}" data-id="${id}" data-dom="metas">
      <p class="meta-card__nombre">${nombre}</p>
      <div class="meta-card__medidor progress-ring-wrap progress-ring-wrap--${claseArco}">
        <div class="meta-card__arco">
          ${arcoProgreso(porcentaje, {
            ariaLabel: cumplida ? `${nombre}: meta cumplida` : `${nombre}: ${porcentaje}% de tu objetivo`,
          })}
          <span class="meta-card__arco-icono${glifo.esSilueta ? ' meta-card__arco-icono--silueta' : ''}" aria-hidden="true">${glifo.html}</span>
        </div>
        <p class="meta-card__escala">
          <span>${f(0)}</span>
          <span>${m(meta.montoObjetivo ?? 0)}</span>
        </p>
      </div>
      ${heroHtml}
      <div class="meta-card__datos">${datosHtml}</div>
      ${nudgeFechaHtml}
      <div class="meta-card__acciones">
        ${aportarHtml}
        <div class="meta-card__secundarias">
          <button class="btn btn-ghost btn-sm meta-card__secundaria"
                  type="button"
                  data-action="editar-meta"
                  data-id="${id}"
                  aria-label="Editar meta ${nombre}">Editar</button>
          <button class="btn btn-ghost btn-sm meta-card__secundaria"
                  type="button"
                  data-action="eliminar-meta"
                  data-id="${id}"
                  aria-label="Eliminar meta ${nombre}">Eliminar</button>
        </div>
      </div>
    </article>`;
}

/**
 * Metas vacía en el teléfono (ORI.1b, ADR 215 D1; antes AHO.1b, ADR 212 D4):
 * Tino mira su meta a lo lejos, para qué es con un ejemplo, "Crear mi primera
 * meta" y el puente a Reservas, que ya no es un aviso de 13 px.
 */
function _vacioTelefono() {
  return htmlVacioCorto({
    lugar: 'metas',
    pose: 'catalejo',
    titulo: 'Ponle fecha a lo que quieres lograr',
    linea: 'Un viaje, un computador: Finko te dice cuánto apartar y cuándo llegas.',
    primaria: { texto: 'Crear mi primera meta', accion: 'registrar-segun-seccion' },
    puentes: [htmlPuente({
      lugar: 'apartados', pregunta: '¿Algo que compras de vez en cuando, como el aseo personal?', destino: 'Va en Ahorro › Reservas',
    })],
  });
}

function _renderEmptyState() {
  return `
    <div class="empty-state pattern-dots">
      <div class="empty-state__icon">${emptyArt('metas')}</div>
      <p class="empty-state__title">Sin metas de ahorro</p>
      <p class="empty-state__desc">Crea tu primera meta: un viaje, una laptop, la boda o lo que quieras. Para lo que compras de vez en cuando y suma mucho (aseo personal, SOAT, impuestos), usa Reservas.</p>
      <button class="btn btn-primary" data-action="nueva-meta">+ Crear meta</button>
      <p class="empty-state__tip">Para lo que compras de vez en cuando y suma mucho (aseo personal, SOAT, impuestos), usa <a class="link" href="#apartados">Reservas</a>.</p>
    </div>`;
}

// ── FORMULARIO DEL MODAL ─────────────────────────────────────────

/**
 * Devuelve el HTML del formulario de aporte a una meta existente.
 * Si hay cuentas activas, incluye el selector de tarjetas compartido
 * (MT.5, mismo patrón que Apartados/AP.1): preselecciona la cuenta de
 * mayor saldo; `index.js` resuelve el reparto real con
 * `resolverPagoConPreferida` al guardar.
 *
 * DIS.14: el copy visible dice "aporte", no "abono". La arquitectura A2 cuenta
 * el avance en aportes ("9 aportes de $242.000 por quincena") y el botón de la
 * tarjeta dice "+ Aportar", que además es la palabra que ya usan las otras
 * bolsas de ahorro (Apartados, Fondo). Los identificadores del DOM y las
 * `data-action` conservan su nombre: renombrarlos sería un refactor sin efecto
 * para el usuario.
 * AHO.1e (ADR 212 D8): en el teléfono (`papel`), el aporte en papel y
 * teclado (`_formAporteMetaPapel`).
 *
 * @param {import('../../core/state.js').Meta} meta
 * @param {{ papel?: boolean }} [opciones]
 * @returns {string}
 */
export function renderFormAbonoMeta(meta, { papel = false } = {}) {
  if (papel) return _formAporteMetaPapel(meta);
  const { porcentaje, faltante } = calcularProgreso(meta);
  const faltanteHtml = faltante > 0
    ? ` · Faltante: <strong>${f(faltante)}</strong>`
    : '';

  const cuentasActivas = (S.cuentas ?? []).filter(c => c.activa !== false);
  // AH.9 (ADR 174 D4): si dice dónde está, el aporte sale de esa cuenta.
  const cuentaHtml     = renderSelectorCuenta(cuentasActivas, { label: '¿De qué cuenta sale el aporte?', selectedId: cuentaDeGuardado(meta.guardadoEn, cuentasActivas)?.id ?? null });

  const frecuenciaIngresos = frecuenciaPrincipalIngresos(S.ingresos);
  const ahorro        = calcularAhorroPorPeriodo(meta, frecuenciaIngresos);
  const montoSugerido = ahorro?.montoPorPeriodo > 0 ? ahorro.montoPorPeriodo : null;
  const valorHtml      = montoSugerido ? ` value="${montoSugerido}"` : '';
  const hintPrefill    = montoSugerido
    ? `<p class="form-hint">Es lo que te toca aportar ${_esc(ahorro.etiqueta)} para llegar a tiempo. Puedes cambiarlo.</p>`
    : '';

  return `
    <form id="form-abono-meta" novalidate data-etapas-monto="¿Cuánto aportas?"
          data-atajos="${_esc(JSON.stringify(faltante > 0 ? [{ t: 'Lo que falta', v: faltante }] : []))}">
      <input type="hidden" name="metaId" value="${_esc(meta.id)}" />
      <p class="form-hint form-hint--muted">
        Progreso de <strong>${_esc(meta.nombre)}</strong>:
        <strong>${f(meta.montoActual ?? 0)} de ${f(meta.montoObjetivo ?? 0)}</strong> (${porcentaje}%)${faltanteHtml}
      </p>
      <div class="form-group">
        <label for="abono-meta-monto" class="label">Monto del aporte</label>
        <input id="abono-meta-monto" name="monto" class="input" type="text" placeholder="0"${valorHtml}
               required aria-required="true"
               autocomplete="off" inputmode="numeric" data-miles />
        ${hintPrefill}
      </div>
      ${cuentaHtml}
      <div class="modal__footer modal__footer--principal">
        <button type="button" class="btn btn-ghost" data-action="modal-close">Cancelar</button>
        <button type="submit" class="btn btn-primary">Registrar aporte</button>
      </div>
    </form>`;
}

/**
 * Aportar a una meta con la tarjeta viva (AHO.4a, ADR 216; antes la libreta
 * de AHO.1e). Arriba la tarjeta morada de la meta: su figura con lo que
 * llevas lleno y lo que suma el aporte rayado, "Aportas" grande y una sola
 * línea de consecuencia (la pinta `metas/index.js`). Abajo, "¿Cuánto
 * aportas?" con "Sale de" ya elegido (donde la guardas o la de más saldo,
 * se toca para cambiarla), las fichas "Tu cuota" y "Lo que falta" y el
 * teclado de Finko. Viene con tu cuota, y un toque guarda: el botón dice la
 * cifra ("Aportar $100.000").
 *
 * @param {import('../../core/state.js').Meta} meta
 * @returns {string}
 */
function _formAporteMetaPapel(meta) {
  const { faltante } = calcularProgreso(meta);
  const cuentasActivas = (S.cuentas ?? []).filter(c => c.activa !== false);
  const guardada = cuentaDeGuardado(meta.guardadoEn, cuentasActivas);
  const ahorro = calcularAhorroPorPeriodo(meta, frecuenciaPrincipalIngresos(S.ingresos));
  const cuota = ahorro?.montoPorPeriodo > 0 ? Math.min(ahorro.montoPorPeriodo, faltante) : 0;
  const atajos = [
    ...(cuota > 0 ? [{ t: 'Tu cuota', v: cuota }] : []),
    ...(faltante > 0 && faltante !== cuota ? [{ t: 'Lo que falta', v: faltante }] : []),
  ];
  const cuentaHtml = renderSelectorCuenta(cuentasActivas, {
    label: '¿De qué cuenta sale el aporte?',
    selectedId: guardada?.id ?? null,
    plegable: false,
  });
  const remate = cuota > 0 ? `Aportar ${f(cuota)}` : 'Aportar';
  return `
    <form id="form-abono-meta" novalidate data-preguntas="Aportar a una meta" data-papel data-papel-viva="metas"
          data-papel-vacio="${_esc(meta.nombre)}">
      <input type="hidden" name="metaId" value="${_esc(meta.id)}" />
      ${_htmlVivaAporteMeta(meta, Boolean(cuentaHtml))}
      <div class="form-group meta-aporta" data-pregunta="¿Cuánto aportas?" data-pregunta-id="monto" data-resumen=""
           data-atajos="${_esc(JSON.stringify(atajos))}" data-falta="Escribe cuánto aportas. Por ejemplo: 100.000"
           data-seguir-guarda="${_esc(remate)}"${cuota > 0 ? '' : ' data-seguir-apagado'}>
        <label for="abono-meta-monto" class="label">Monto del aporte</label>
        <input id="abono-meta-monto" name="monto" class="input" type="text" placeholder="0" value="${cuota > 0 ? miles(cuota) : ''}"
               required aria-required="true" autocomplete="off" inputmode="numeric" data-miles />
        ${cuentaHtml ? '<div class="tviva-sale-caja" id="aporte-meta-sale"></div>' : ''}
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
 * AHO.4a: la tarjeta del aporte (oculta: en el teléfono la arma
 * `ui/preguntas.js`). La figura, "Aportas", el nombre de la meta, la cifra y
 * la consecuencia; "Sale de" va en la tarjeta completa (`data-papel-resumen`),
 * después de cambiar la cuenta.
 * @param {import('../../core/state.js').Meta} meta
 * @param {boolean} conCuenta
 * @returns {string}
 */
function _htmlVivaAporteMeta(meta, conCuenta) {
  return `
      <div class="tviva tviva--metas" data-papel-hoja hidden>
        <div class="papel__hoja tviva__tarjeta" id="aporte-meta-viva">
          <div class="tviva__cab">
            <span class="tviva__fig-caja" data-papel-tira-teja id="aporte-meta-fig"></span>
            <div class="tviva__cab-txt">
              <p class="tviva__eyebrow" data-papel-tira-k>Aportas</p>
              <p class="tviva__titulo tviva__titulo--chico">${_esc(meta.nombre)}</p>
              <button type="button" class="papel__l tviva__cifra" id="aporte-meta-papel-monto" data-preguntas-ir="monto" data-papel-de="monto" data-papel-falta="cuánto aportas" data-papel-cifra></button>
            </div>
          </div>
${esViaje(meta) ? `
          <span class="viaje__aporte" data-papel-tira-extra>${rutaViaje({ porcentaje: calcularProgreso(meta).porcentaje })}</span>` : ''}
          <div class="tviva__consecs" id="aporte-meta-consec"></div>${conCuenta ? `
          <button type="button" class="papel__l tviva__fila" id="aporte-meta-papel-cuenta" data-preguntas-ir="cuenta" data-papel-de="cuenta" data-papel-falta="de qué cuenta sale" data-papel-resumen></button>` : ''}
        </div>
      </div>`;
}

/**
 * Devuelve el HTML del formulario de meta: nueva si `meta` es null, edición
 * (EDIT.1) prellenada si se pasa una meta existente. `metas/index.js`
 * reinyecta este HTML en cada apertura del modal (crear o editar), así que
 * no hace falta resetear el form a mano entre una y otra: el DOM nace
 * limpio cada vez.
 *
 * **`montoActual` y el histórico de aportes no viven en este formulario a
 * propósito**: se editan el nombre, el objetivo, la fecha y la categoría,
 * nunca lo ya aportado (eso es lo que `normalizarMeta(datos, metaExistente)`
 * preserva al guardar).
 *
 * AHO.1d (ADR 212 D7): en el teléfono (`papel`), una pregunta a la vez con
 * el teclado de Finko (`_formMetaPapel`); desde AHO.4b (ADR 216), con la
 * tarjeta viva.
 *
 * @param {import('../../core/state.js').Meta|null} [meta] modo edición si se pasa.
 * @param {{ papel?: boolean }} [opciones]
 * @returns {string}
 */
export function renderFormMeta(meta = null, { papel = false } = {}) {
  if (papel) return _formMetaPapel(meta);
  const categoriaActual = meta?.categoria ?? '';
  const esOtra          = categoriaActual === 'Otra';
  const botonTexto      = meta ? 'Actualizar meta' : 'Guardar meta';

  return `
    <form id="form-meta" novalidate data-preguntas="${meta ? 'Tu meta' : 'Nueva meta'}"
          data-resumen-titulo="Así queda tu meta" data-preguntas-inicio="${meta ? 'resumen' : ''}">
      <p class="modal__intro">Escribe lo que quieres lograr. Con una fecha límite, Finko calcula cuánto guardar cada día para llegar a tiempo.</p>
      <div class="form-group" data-pregunta="¿Qué quieres lograr?" data-pregunta-id="nombre" data-resumen="Meta"
           data-ayuda="Un viaje, un computador, la cuota inicial de algo." data-falta="Ponle un nombre a tu meta.">
        <label for="meta-nombre" class="label">Nombre de la meta</label>
        <input data-texto="entidad" id="meta-nombre" name="nombre" class="input" type="text"
               placeholder="Ej. Viaje a la playa, laptop nueva, boda" required aria-required="true" autocomplete="off"
               value="${_esc(meta?.nombre ?? '')}" />
      </div>
      <div class="form-group" data-pregunta="¿Cuánto necesitas reunir?" data-pregunta-id="objetivo" data-resumen="Necesitas"
           data-falta="Escribe cuánto necesitas. Por ejemplo: 2.000.000">
        <label for="meta-objetivo" class="label">Monto objetivo</label>
        <input id="meta-objetivo" name="montoObjetivo" class="input" type="text" inputmode="numeric" data-miles autocomplete="off" placeholder="0" required aria-required="true"
               value="${miles(meta ? Number(meta.montoObjetivo) || '' : '')}" />
      </div>
      <div class="form-group" data-opcional="Fecha límite">
        <label for="meta-fecha" class="label">Fecha límite <span class="form-optional">Opcional</span></label>
        <input id="meta-fecha" name="fechaLimite" class="input" type="date" value="${_esc(meta?.fechaLimite ?? '')}" />
        <p class="form-hint">Sin fecha, la meta queda abierta. Con fecha, Finko muestra cuánto guardar por día para llegar a tiempo.</p>
      </div>
      <div data-opcional="Categoría">
      <div class="form-group">
        <span class="label" id="meta-categoria-label">Categoría <span class="form-optional">Opcional</span></span>
        <div class="chips-cat" id="meta-categoria-chips" role="radiogroup" aria-labelledby="meta-categoria-label">
          ${_chipsCategoria(categoriaActual)}
        </div>
        <p class="form-hint">Elige una categoría y Finko le pone el ícono automáticamente.</p>
      </div>
      ${_gruposSubcategoria(categoriaActual, meta?.subcategoriaId ?? null)}
      <!-- CAT.2b: el ícono ya no es un campo suelto para toda meta; solo con
           categoría "Otra" tiene sentido elegirlo (el resto ya trae el ícono
           de su categoría). index.js (_syncCategoriaMeta) alterna [hidden] al
           cambiar la categoría y resetea el picker al ocultarlo. -->
      <div class="form-group" id="form-group-meta-icono" ${esOtra ? '' : 'hidden'}>
        ${renderIconoPicker(ICONOS_CATEGORIA_PERSONALIZADA, { id: 'meta-icono', nombreCampo: 'icono', label: 'Elige un ícono para tu meta', valorActual: _valorIconoEditable(meta) })}
      </div>
      </div>
      ${htmlCampoGuardadoEn({ guardadoEn: meta?.guardadoEn, cuentas: S.cuentas, prefijo: 'meta' })}
      <div class="form-group" data-opcional="Nota">
        <label for="meta-nota" class="label">Nota <span class="form-optional">Opcional</span></label>
        <input data-texto="nota" id="meta-nota" name="nota" class="input" type="text" maxlength="80"
               placeholder="Ej. Cotización en Despegar, código de la reserva"
               value="${_esc(meta?.nota ?? '')}" />
        <p class="form-hint">Se muestra junto a la meta en el asistente de "Distribuir mi ingreso".</p>
      </div>
      <div class="modal__footer modal__footer--principal">
        <button type="button" class="btn btn-ghost" data-action="modal-close">Cancelar</button>
        <button type="submit" class="btn btn-primary">${botonTexto}</button>
      </div>
    </form>`;
}

/**
 * Nueva meta con la tarjeta viva (AHO.4b, ADR 216; antes la libreta de
 * AHO.1d). La tarjeta arriba se arma con lo que respondes (la pinta
 * `metas/index.js`): el nombre se escribe en ella, la figura aparece al
 * elegir qué es y se llena con lo que reúnas, la cifra manda mientras se
 * escribe y el camino de aportes sale con la fecha. Abajo, una pregunta a la
 * vez: "¿Qué es?" con las siluetas en tejas y "Prefiero no elegir"; "Otra"
 * pide su ícono; "¿Cuánto necesitas reunir?" con el teclado de Finko; "¿Para
 * cuándo la quieres?" con el calendario y "Sin fecha". Completa, la tarjeta
 * es el resumen (sus datos se tocan) y abajo esperan "Agrega si quieres" y
 * "Empezar mi meta". Los campos son los de siempre: el `FormData` no cambia.
 *
 * @param {import('../../core/state.js').Meta|null} meta
 * @returns {string}
 */
function _formMetaPapel(meta) {
  const categoriaActual = meta?.categoria ?? '';
  const esOtra = categoriaActual === 'Otra';
  const fecha = meta?.fechaLimite ?? '';
  const picker = renderIconoPicker(ICONOS_CATEGORIA_PERSONALIZADA, {
    id: 'meta-icono', nombreCampo: 'icono', label: '', valorActual: _valorIconoEditable(meta), abierto: true,
  }).replace('type="hidden" name="icono"', 'type="hidden" name="icono" required');
  return `
    <form id="form-meta" novalidate data-preguntas="${meta ? 'Tu meta' : 'Nueva meta'}"
          data-resumen-titulo="Así queda tu meta" data-preguntas-inicio="${meta ? 'resumen' : ''}"
          data-papel data-papel-viva="metas" data-papel-vacio="Tu meta" data-resumen-opcionales="Dónde lo guardas|Sé más específico|Nota">
      ${_htmlVivaMeta()}
      <div class="form-group" data-pregunta="¿Qué quieres lograr?" data-pregunta-id="nombre" data-papel-escribe data-letras
           data-ayuda="Un viaje, un computador, la cuota inicial de algo." data-falta="Ponle un nombre a tu meta.">
        <label for="meta-nombre" class="label deuda-escribe__k">¿Qué quieres lograr?</label>
        <textarea data-texto="entidad" id="meta-nombre" name="nombre" class="input deuda-escribe__in" rows="1" data-enter-sigue
               placeholder="Ej. Vacaciones en San Andrés" required aria-required="true" autocomplete="off"
               autocapitalize="sentences" enterkeyhint="next" maxlength="60">${_esc(meta?.nombre ?? '')}</textarea>
      </div>
      <div class="meta-que" data-pregunta="¿Qué es?" data-pregunta-id="categoria" data-resumen="Es para"
           data-ayuda="Le da su forma: se va llenando con lo que reúnas.">
        <div class="tejas meta-tejas" id="meta-categoria-chips" role="radiogroup" aria-label="Qué es" data-tejas-ancha=".teja-op">
          ${_tejasMeta(categoriaActual)}
        </div>
        <label class="meta-que__saltar">
          <input type="radio" name="categoria" value=""${meta && !categoriaActual ? ' checked' : ''} />
          Prefiero no elegir
        </label>
      </div>
      <div class="meta-icono" id="form-group-meta-icono" data-pregunta="¿Qué ícono le pones?" data-pregunta-id="icono"
           data-ayuda="Es el de tu meta en la lista." data-falta="Elige un ícono para tu meta." data-resumen=""${esOtra ? '' : ' hidden'}>
        ${picker}
      </div>
      <div class="form-group meta-monto" data-pregunta="¿Cuánto necesitas reunir?" data-pregunta-id="objetivo" data-resumen="Necesitas"
           data-falta="Escribe cuánto necesitas. Por ejemplo: 2.000.000">
        <label for="meta-objetivo" class="label">Monto objetivo</label>
        <input id="meta-objetivo" name="montoObjetivo" class="input" type="text" inputmode="numeric" data-miles autocomplete="off" placeholder="0" required aria-required="true"
               value="${miles(meta ? Number(meta.montoObjetivo) || '' : '')}" />
      </div>
      <div class="meta-cuando" data-pregunta="¿Para cuándo la quieres?" data-pregunta-id="fecha" data-elige data-resumen="Para el">
        <span hidden data-resumen-valor id="meta-fecha-resumen">${meta ? _esc(fecha ? fechaLargaMeta(fecha) : 'Sin fecha') : ''}</span>
        <input type="hidden" id="meta-fecha" name="fechaLimite" value="${_esc(fecha)}" />
        <div class="meta-cuando__chips">
          <button type="button" class="meta-cuando__sin" data-meta-sin-fecha aria-pressed="${meta && !fecha ? 'true' : 'false'}">Sin fecha</button>
        </div>
        ${htmlCalendario({ id: 'meta-calendario' })}
      </div>
      ${_gruposSubcategoria(categoriaActual, meta?.subcategoriaId ?? null, { papel: true })}
      ${htmlCampoGuardadoEn({ guardadoEn: meta?.guardadoEn, cuentas: S.cuentas, prefijo: 'meta', papel: true })}
      <div class="form-group" data-opcional="Nota" data-titulo-opcional="¿Quieres anotar algo?" data-papel-mas-sub="Se ve cuando repartes tu ingreso">
        <label for="meta-nota" class="label">Nota <span class="form-optional">Opcional</span></label>
        <input data-texto="nota" id="meta-nota" name="nota" class="input" type="text" maxlength="80"
               placeholder="Ej. Cotización en Despegar, código de la reserva"
               value="${_esc(meta?.nota ?? '')}" />
        <p class="form-hint">Se muestra junto a la meta en el asistente de "Distribuir mi ingreso".</p>
      </div>
      <p class="tviva-pista">Toca un dato de tu meta para cambiarlo.</p>
      <div class="tviva-agrega" data-papel-extra></div>
      <div class="modal__footer modal__footer--principal">
        <button type="button" class="btn btn-ghost" data-action="modal-close">Cancelar</button>
        <button type="submit" class="btn btn-primary">${icon('check-circle')}${meta ? 'Guardar cambios' : 'Empezar mi meta'}</button>
      </div>
    </form>`;
}

/**
 * AHO.4b (ADR 216 D1 a D4): la tarjeta viva de la meta que se crea o se
 * edita (oculta: en el teléfono la arma `ui/preguntas.js`). La figura, lo
 * que dice arriba ("Tu meta", "Necesitas"), el nombre (se escribe aquí), qué
 * es, la cifra, el camino y los datos de la tarjeta completa los pinta
 * `metas/index.js` con `vivaNuevaMeta` (`detalle.js`); qué se ve en cada
 * pregunta lo decide el CSS con `data-viva-fase` del formulario.
 * @returns {string}
 */
function _htmlVivaMeta() {
  return `
      <div class="tviva tviva--metas tviva--meta" data-papel-hoja hidden>
        <div class="papel__hoja tviva__tarjeta" id="meta-viva">
          <div class="tviva__cab">
            <span class="tviva__fig-caja" id="meta-viva-fig" data-papel-tira-teja></span>
            <div class="tviva__cab-txt">
              <p class="tviva__eyebrow" id="meta-viva-k" data-papel-tira-k>Tu meta</p>
              <button type="button" class="papel__l tviva__titulo meta-viva__nombre" id="meta-viva-nombre" data-preguntas-ir="nombre" data-papel-de="nombre" data-papel-cede="nombre" data-papel-falta="el nombre" data-papel-tira-t></button>
              <div class="tviva__ranura" data-papel-ranura="nombre"></div>
              <p class="tviva__que" id="meta-viva-que" data-papel-de="categoria icono" data-papel-falta="qué es"></p>
              <button type="button" class="papel__l tviva__cifra" id="meta-viva-objetivo" data-preguntas-ir="objetivo" data-papel-de="objetivo" data-papel-falta="cuánto" data-papel-cifra></button>
            </div>
          </div>
          <div class="tviva__cuando" id="meta-viva-cuando" data-papel-de="fecha" data-papel-falta="para cuándo"></div>
          <div class="tviva__chips" id="meta-viva-chips"></div>
        </div>
      </div>`;
}

/** AHO.1d: el orden de las tejas de "¿Qué es?", el del lienzo; "Otra" al final. */
const _ORDEN_TEJAS = ['Viajes', 'Vivienda', 'Vehículo', 'Computador', 'Celular', 'Educación', 'Hijo(s)', 'Boda', 'Emprendimiento'];

/**
 * AHO.1d (ADR 212 D7): "¿Qué es?" en tejas, cada una con la silueta vacía de
 * su categoría, y "Otra: eliges su ícono" a toda la fila. Una categoría ya
 * retirada se agrega solo si es la de la meta que se edita (CAT.1c).
 * @param {string} seleccionada
 * @returns {string}
 */
function _tejasMeta(seleccionada = '') {
  const lista = [
    ..._ORDEN_TEJAS.filter(c => CATEGORIAS_META_USUARIO.includes(c)),
    ...CATEGORIAS_META_USUARIO.filter(c => !_ORDEN_TEJAS.includes(c) && c !== 'Otra'),
  ];
  if (seleccionada && seleccionada !== 'Otra' && !lista.includes(seleccionada)) lista.push(seleccionada);
  const teja = (valor, nombre, clase = '') => `
          <label class="teja-op meta-teja${clase}">
            <input type="radio" name="categoria" value="${_esc(valor)}"${valor === seleccionada ? ' checked' : ''} />
            <span class="teja-op__teja" aria-hidden="true">${siluetaMeta(0, { forma: CATEGORIA_META_SILUETA[valor] ?? 'caja', decorativa: true })}</span>
            <span class="teja-op__t" data-teja-nombre>${nombre}</span>
          </label>`;
  return lista.map(c => teja(c, _esc(c))).join('')
    + teja('Otra', 'Otra<span class="meta-teja__s">: eliges su ícono</span>', ' meta-teja--otra');
}

// ── HELPERS ──────────────────────────────────────────────────────

/**
 * Chips de categoría (MT.6b, ADR 042 D6: "ningún formulario nuevo introduce
 * un select de categoría"). Mismo componente `.chips-cat`/`.chip-cat` del
 * lenguaje de formularios (FORM.1a), con radios reales `name="categoria"`:
 * el contrato FormData no cambia, solo el control visual.
 *
 * CAT.1c: si se edita una meta guardada con una categoría ya retirada
 * ('Cumpleaños', 'Vacaciones'), esa categoría se agrega al final como chip
 * propio. Sin eso el control caería en "Sin categoría" y corregir el nombre
 * de la meta le borraría la categoría y le cambiaría el ícono, que es
 * exactamente lo que EDIT.1 vino a evitar. La opción retirada no se ofrece
 * para metas nuevas: solo sobrevive donde ya estaba elegida.
 *
 * @param {string} [seleccionada] categoría a marcar `checked` (edición).
 * @returns {string}
 */
function _chipsCategoria(seleccionada = '') {
  const catalogo = seleccionada && !CATEGORIAS_META_USUARIO.includes(seleccionada)
    ? [...CATEGORIAS_META_USUARIO, seleccionada]
    : CATEGORIAS_META_USUARIO;

  const chip = (valor, etiqueta, simbolo) => `
        <label class="chip-cat">
          <input type="radio" name="categoria" class="chip-cat__radio" value="${_esc(valor)}"${valor === seleccionada ? ' checked' : ''} />
          ${iconoCategoria(simbolo, 'icon')}
          <span class="chip-cat__label">${_esc(etiqueta)}</span>
        </label>`;

  return [
    chip('', 'Sin categoría', 'i-metas'),
    ...catalogo.map(cat => chip(cat, cat, CATEGORIA_META_ICONO[cat] ?? 'i-metas')),
  ].join('');
}

/**
 * Segundo control del form (MT.6b, ADR 048 D1 / ADR 064): un grupo de chips
 * de subcategoría por cada categoría que tiene hijos declarados en
 * `SUBCATEGORIAS_META`. Solo el grupo de la categoría elegida se ve; el resto
 * viaja `hidden` **y** `disabled` en el mismo `<fieldset>`.
 *
 * El `disabled` no es solo visual: un `<fieldset disabled>` excluye a sus
 * radios de `FormData` sin JS adicional, así que cambiar de categoría no
 * puede dejar un `subcategoriaId` huérfano apuntando al padre anterior (el
 * riesgo que anotó la tarjeta MT.6b). `index.js` (`_syncCategoriaMeta`)
 * alterna cuál de los grupos queda visible/habilitado al cambiar de chip.
 *
 * AHO.1d: en el papel cada grupo es "Sé más específico" en "Agrega si
 * quieres", con sus opciones dichas debajo ("Vuelos, hospedaje, plan o
 * pasaporte").
 *
 * @param {string} categoriaActual
 * @param {string|null} subcategoriaActual
 * @param {{ papel?: boolean }} [opciones]
 * @returns {string}
 */
function _gruposSubcategoria(categoriaActual, subcategoriaActual, { papel = false } = {}) {
  return categoriasConHijos(SUBCATEGORIAS_META).map((cat, i) => {
    const hijos   = hijosDeCategoria(SUBCATEGORIAS_META, cat);
    const visible = cat === categoriaActual;
    const opcional = papel
      ? ` data-opcional="Sé más específico" data-pregunta-id="meta-sub-${i}" data-resumen="Qué es" data-papel-mas="Sé más específico" data-titulo-opcional="¿Qué es, exactamente?" data-papel-mas-sub="${_esc(_opcionesEnFrase(hijos))}"`
      : '';

    const chips = hijos.map(h => `
          <label class="chip-cat">
            <input type="radio" name="subcategoriaId" class="chip-cat__radio" value="${_esc(h.id)}"${h.id === subcategoriaActual ? ' checked' : ''} />
            <span class="chip-cat__label">${_esc(h.nombre)}</span>
          </label>`).join('');

    return `
      <fieldset class="subcategoria-fieldset" data-subcategoria-grupo="${_esc(cat)}"${opcional}${visible ? '' : ' hidden disabled'}>
        <legend>Sé más específico <span class="form-optional">Opcional</span></legend>
        <div class="chips-cat">${chips}</div>
      </fieldset>`;
  }).join('');
}

/**
 * AHO.1d: las opciones de "Sé más específico" en una frase, con la primera
 * palabra de cada una: "Vuelos, hospedaje, plan o pasaporte".
 * @param {{ nombre: string }[]} hijos
 * @returns {string}
 */
function _opcionesEnFrase(hijos) {
  const partes = hijos.map((h, i) => {
    const corta = h.nombre.split(/\s+(?:o|y)\s+/)[0];
    return i === 0 ? corta : corta.charAt(0).toLowerCase() + corta.slice(1);
  });
  return partes.length < 2 ? partes.join('') : `${partes.slice(0, -1).join(', ')} o ${partes.at(-1)}`;
}

/**
 * Valor a prellenar en el selector de ícono al editar. Las metas viejas
 * (MT.3, antes de CAT.2b) guardan a veces un emoji crudo en `icono` en vez
 * de un id de símbolo del sprite (mismo criterio de `_iconoMeta` para
 * distinguirlos): un emoji no es un `data-icon` válido del catálogo, así
 * que el picker arrancaría con el recuadro vacío en vez de romperse
 * intentando resolverlo como símbolo.
 * @param {import('../../core/state.js').Meta|null} meta
 * @returns {string|null}
 */
function _valorIconoEditable(meta) {
  if (!meta?.icono) return null;
  return /^[a-z]-/.test(meta.icono) ? meta.icono : null;
}

/**
 * Lo que va en el centro del arco (DIS.19, item 3 del informe de gráficos).
 *
 * La silueta gana cuando la categoría resuelve una forma, porque hace el trabajo
 * del ícono y uno más: se llena de abajo hacia arriba, así que a 62px la meta se
 * reconoce **y** se mide sin leer una cifra. El resto conserva su glifo de
 * siempre, y la precedencia es exactamente la de `_iconoMeta()` para que las dos
 * lecturas no se contradigan:
 *
 * - Categoría predefinida: manda la categoría, así que manda su silueta.
 * - Categoría 'Otra' con ícono propio: gana el ícono. El usuario eligió ese
 *   glifo a mano (MT.3/CAT.2b) y una caja genérica sería un retroceso.
 * - Categoría 'Otra' sin ícono propio: la caja, que es lo que ya mostraba.
 * - Sin categoría: la diana de siempre. "Sin categoría" no es una categoría, y
 *   darle la caja diría "Otra", que es una elección que el usuario no hizo.
 *
 * La silueta se emite decorativa: el arco que la rodea ya anuncia el porcentaje
 * con el nombre de la meta, y repetirlo lo diría dos veces.
 *
 * @param {import('../../core/state.js').Meta} meta
 * @param {number} porcentaje
 * @param {boolean} cumplida
 * @returns {{html: string, esSilueta: boolean}}
 */
function _glifoMeta(meta, porcentaje, cumplida) {
  const forma = _formaSilueta(meta);
  if (!forma) {
    return { html: _iconoMeta(meta, 'icon meta-card__glifo'), esSilueta: false };
  }

  // Una meta marcada como cumplida se dibuja llena aunque su objetivo haya
  // cambiado después, igual que su arco (el corte del bloque manda).
  return {
    html: siluetaMeta(cumplida ? 100 : porcentaje, {
      forma,
      clave:      meta.id,
      decorativa: true,
    }),
    esSilueta: true,
  };
}

