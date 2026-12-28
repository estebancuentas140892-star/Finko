/**
 * ahorro/view.js - HTML del dominio Ahorro (J.1).
 * Puede leer S. No puede mutarlo. Sin lógica de negocio.
 */

import { miles } from '../../infra/miles.js';
import { S } from '../../core/state.js';
import { f, fechaLegible, formateadorFecha, hoy, esc as _esc } from '../../infra/utils.js';
import { ve } from '../../infra/nivel.js';
import { icon, emptyArt, tejaCategoria } from '../../infra/icons.js';
import { SALDO_MASCARA_CUENTA } from '../../infra/render.js';
import { siluetaMeta } from '../../infra/svg.js';
import {
  calcularObjetivoFondo,
  calcularProgresoFondo,
  mesesDeColchon,
  calcularMontoTotalFondo,
  ordenarAportesPorFecha,
  nivelesFondo,
  mesesEnPalabras,
  fechaCobertura,
  franjaCobertura,
  aportadoEnPeriodo,
  progresoCompromiso,
  etiquetaCadaPeriodo,
  montoPorPeriodo,
  NIVELES_FONDO,
  META_MESES_MIN,
  META_MESES_MAX,
  cifraCobertura,
  tramosCobertura,
  inicioPeriodoSiguiente,
  tituloCompromiso,
  normalizarMetaMeses,
} from './logic.js';
import { htmlOjoTarjeta, montosOcultos } from '../../infra/privacidad.js';
import { htmlCampoGuardadoEn, lugarGuardado } from '../../infra/guardado-en.js';
import { gastosFijosMensuales } from '../../infra/bolsas.js';
import { frecuenciaPrincipalIngresos, diasPorPeriodo } from '../../infra/vencimientos.js';
import { htmlVacioCorto, htmlPuente } from '../../ui/orientacion.js';
import { htmlFilaPapel, fechaPapel } from '../../ui/papel.js';
import { htmlBloquesViva, htmlLineaViva, htmlFichaViva, htmlCifraViva, htmlCaminoViva } from '../../ui/tarjeta-viva.js';
import { htmlCalendario } from '../../ui/calendario-finko.js';

/** Bajo 1024px el Fondo se pinta con la anatomía del tablero (ADR 133 D2). */
export function fondoEnTelefono() {
  return window.matchMedia?.('(max-width: 1023.98px)').matches === true;
}

// ── RENDER PRINCIPAL ─────────────────────────────────────────────

/**
 * Renderiza el panel de Ahorro en `#panel-ahorro`.
 *
 * @param {number}      gastosFijosMensuales COP/mes calculado por index.js desde
 *                                           S.compromisos (regla ADN #10: view no
 *                                           lee otros dominios).
 * @param {number|null} tasaAhorro           Tasa de ahorro mensual (%) calculada
 *                                           por index.js desde S.ingresos + S.gastos.
 *                                           null si no hay ingresos registrados.
 * @param {Object|null} sugerencia           Aporte sugerido (AH.2) calculado por
 *                                           index.js con calcularAporteSugerido.
 *                                           null si no se puede calcular.
 * @param {string}      frecuencia           Frecuencia real de cobro (AH.5, ADR
 *                                           049 D4), calculada por index.js con
 *                                           frecuenciaPrincipalIngresos(S.ingresos).
 *                                           Por defecto 'Mensual'.
 */
export function renderAhorro(gastosFijosMensuales, tasaAhorro = null, sugerencia = null, frecuencia = 'Mensual') {
  const el = document.getElementById('panel-ahorro');
  if (!el) return;

  const carrilEl = document.getElementById('fondo-carril');
  const fondo = S.ahorro?.fondoEmergencia ?? { activo: false, metaMeses: 3, montoActual: 0 };

  if (!fondo.activo) {
    el.innerHTML = fondoEnTelefono() ? _vacioTelefono(gastosFijosMensuales) : _renderEmptyState(gastosFijosMensuales);
    if (carrilEl) carrilEl.innerHTML = '';
    return;
  }

  el.innerHTML = fondoEnTelefono()
    ? _renderFondoTelefono(fondo, gastosFijosMensuales, tasaAhorro, sugerencia, frecuencia)
    : _renderFondoCard(fondo, gastosFijosMensuales, tasaAhorro, sugerencia, frecuencia);

  // INT.1g (ADR 059 D7, P1): el compromiso del mes es lo unico de esta
  // pagina que hoy exige bajar un pliegue para saber si el mes va cumplido.
  // Desde 1.680px se repite aqui, en el carril siempre visible; debajo de
  // esa ventana .section__carril queda oculto (responsive.css) y la copia
  // de _renderHabitoSection sigue siendo la unica visible.
  if (carrilEl) {
    const aportes = Array.isArray(S.ahorro?.aportes) ? S.ahorro.aportes : [];
    const compromisoMensual = Number(S.ahorro?.compromisoMensual) || 0;
    carrilEl.innerHTML = _renderCompromisoCarril(aportes, compromisoMensual, frecuencia);
  }
}

/**
 * Copia del medidor de compromiso para el carril derecho (INT.1g). Mismo
 * calculo que `_renderMedidorCompromiso` dentro de `_renderHabitoSection`;
 * CSS decide cual de las dos copias se ve segun el ancho de ventana, para
 * no perder la posicion actual en portatiles bajo 1.680px.
 */
function _renderCompromisoCarril(aportes, compromisoMensual, frecuencia) {
  if (compromisoMensual <= 0) return '';
  const medidor = _renderMedidorCompromiso(compromisoMensual, aportes, frecuencia);
  if (!medidor) return '';
  return `
    <section class="ahorro-habito ahorro-habito--carril" aria-label="Compromiso de este mes">
      <div class="ahorro-habito__header">
        <h2 class="ahorro-habito__title">Compromiso del mes</h2>
      </div>
      ${medidor}
    </section>`;
}

// ── EMPTY STATE ──────────────────────────────────────────────────

/**
 * Estado 1 (DIS.16): sin fondo todavía. La tarjeta no existe, así que hay que
 * explicar para qué sirve, y los tres niveles aparecen desde el primer momento
 * apagados: son la promesa de la sección. La última línea traduce el primer
 * nivel a pesos con los datos que Finko ya tiene, así que la decisión de
 * activarlo no se toma a ciegas.
 */
function _renderEmptyState(gastosFijosMensuales) {
  const primerNivel = calcularObjetivoFondo(gastosFijosMensuales, NIVELES_FONDO[0].meses);

  const nivelesHtml = NIVELES_FONDO.map(n => `
        <li class="fondo-card__nivel-fila fondo-card__nivel-fila--lejano">
          <span class="fondo-card__punto" aria-hidden="true"></span>
          <span class="fondo-card__nivel-tx"><span class="fondo-card__nivel-titulo">${_esc(n.titulo)}</span><span class="fondo-card__nivel-sep"> · </span>${_esc(n.consecuencia)}</span>
        </li>`).join('');

  // ADR 133 D3: sin gastos fijos la pista sale de la tarjeta y lleva a Por
  // pagar; con ellos dice cuánto sería el primer nivel.
  const pistaHtml = primerNivel > 0
    ? `<p class="fondo-card__veredicto">Con lo que pagas cada mes, tu primer nivel serían <strong>${f(primerNivel)}</strong>.</p>`
    : '';
  const pieHtml = primerNivel > 0 ? '' : `
    <div class="fondo-vacio__pie">
      <p>Los meses se miden con tus gastos fijos. Si aún no los tienes, agrégalos primero.</p>
      <a class="fondo-vacio__salida" href="#compromisos">Ir a Por pagar<svg class="icon" aria-hidden="true"><use href="#i-chevron-right"/></svg></a>
    </div>`;

  return `
    <article class="fondo-card fondo-card--vacio" data-dom="ahorro" aria-label="Fondo de emergencia">
      <div class="empty-state__icon">${emptyArt('ahorro')}</div>
      <p class="fondo-card__pregunta">¿Cuánto tiempo aguantarías sin ingresos?</p>
      <p class="fondo-card__explica">Un fondo de emergencia es dinero que apartas para cuando algo se dañe o dejes de recibir. No se gasta: está ahí para que un imprevisto no se convierta en deuda.</p>
      <div class="fondo-card__escalera">
        <p class="fondo-card__kicker">Los tres niveles</p>
        <ul class="fondo-card__niveles" role="list">${nivelesHtml}</ul>
      </div>
      ${pistaHtml}
      <div class="fondo-card__acciones">
        <button class="fondo-card__principal" type="button" data-action="ahorro-activar-fondo">Empezar mi fondo</button>
      </div>
    </article>${pieHtml}`;
}

/**
 * El Fondo vacío en el teléfono (ORI.1b, ADR 215 D1): Tino con su paraguas,
 * para qué es en una línea, los tres niveles en una barra apagada y "Empezar
 * mi fondo". Debajo, la nota que lo distingue de Reservas y Metas (no
 * descuenta saldo) y, si aún no hay fijos, el puente a Gastos › Fijos. El
 * texto largo del ADR 016 está en la hoja "¿Para qué sirve?".
 */
function _vacioTelefono(gastosFijosMensuales) {
  const primerNivel = calcularObjetivoFondo(gastosFijosMensuales, NIVELES_FONDO[0].meses);
  const extra = `
        <ol class="vacio-fondo__niveles" aria-label="Los tres niveles del fondo">${NIVELES_FONDO.map(n => `<li>${_esc(n.titulo)}</li>`).join('')}</ol>${primerNivel > 0 ? `
        <p class="vacio-fondo__pista">Con lo que pagas cada mes, tu primer nivel serían <strong>${f(primerNivel)}</strong>.</p>` : ''}`;
  const nota = `
      <p class="fondo-movil__nota">${icon('info')}<span>Este dinero sigue en tus cuentas: solo queda apartado. Aportar al fondo no descuenta saldo.</span></p>`;
  return htmlVacioCorto({
    lugar: 'fondo',
    pose: 'reserva',
    titulo: 'Tu colchón para imprevistos',
    linea: 'Aparta poco a poco hasta cubrir tres meses de tus gastos fijos.',
    // El mismo +, que ya pregunta para cuántos meses (ADR 376).
    primaria: { texto: 'Empezar mi fondo', accion: 'registrar-segun-seccion' },
    extra,
    pie: nota,
    puentes: primerNivel > 0 ? [] : [htmlPuente({
      lugar: 'fijos', pregunta: 'Los meses se miden con tus gastos fijos.', destino: 'Anótalos en Gastos › Fijos',
    })],
  });
}

// ── HERO DEL FONDO (estado activo) ───────────────────────────────

/**
 * DIS.16 (arquitectura I con la prueba de H): la tarjeta del fondo deja de
 * medirse en porcentaje y pasa a medirse en **tiempo**. El fondo no es ni una
 * meta ni un apartado, y eso obliga a resolver dos cosas que ninguna otra
 * sección tiene:
 *
 * - **El objetivo se mueve solo.** Si suben los gastos fijos, el porcentaje cae
 *   sin que el usuario haya gastado un peso. Con niveles definidos en meses eso
 *   se entiende: lo que cambió fue el costo de un mes, y **un nivel logrado no
 *   se retira**.
 * - **No hay final.** Llegar a la meta no apaga la tarjeta: el siguiente nivel
 *   sigue a la vista, porque tres meses no es el final del camino.
 *
 * Las cuatro piezas hacen un trabajo cada una: el **nombre del nivel** dice qué
 * logró, los **bloques de mes y la fecha** demuestran cuánto aguanta (una
 * afirmación de texto hay que creerla; agosto entero y casi todo septiembre se
 * ve), la **escalera** dice hacia dónde va y el **veredicto** dice qué hacer.
 *
 * El anillo de progreso se retira: el porcentaje pasa a ser un rótulo pequeño al
 * pie de los bloques, que es todo el peso que merece aquí.
 *
 * AH.5 (ADR 049 D3): antes del primer número va una línea que dice qué es esto
 * y por qué importa. Desde el ADR 133 D1 esa línea es el subtítulo de la
 * sección ("Para cuando algo se dañe o te quedes sin ingresos"), justo encima
 * de la tarjeta: repetirla adentro decía lo mismo dos veces.
 */
function _renderFondoCard(fondo, gastosFijosMensuales, tasaAhorro, sugerencia = null, frecuencia = 'Mensual') {
  const { metaMeses, montoActual: montoBase } = fondo;
  const aportes    = Array.isArray(S.ahorro?.aportes) ? S.ahorro.aportes : [];
  const montoTotal = calcularMontoTotalFondo(montoBase, aportes);
  const objetivo   = calcularObjetivoFondo(gastosFijosMensuales, metaMeses);
  const colchon    = mesesDeColchon(montoTotal, gastosFijosMensuales);
  const { faltante, completado } = calcularProgresoFondo(montoTotal, objetivo);

  const oculto = montosOcultos('fondo');
  const m      = (n) => oculto ? SALDO_MASCARA_CUENTA : f(n);
  const enCero = montoTotal <= 0;

  const niveles = nivelesFondo(colchon);
  const actual  = niveles.find(n => n.estado === 'actual') ?? null;
  const ultimoLogrado = [...niveles].reverse().find(n => n.estado === 'logrado') ?? null;

  // La oferta de seguir nombra su destino ("Subir mi meta a 6 meses"): un botón
  // que solo dice "subir" obliga a abrir el formulario para saber a cuánto.
  const siguienteNivel = NIVELES_FONDO.find(n => n.meses > metaMeses) ?? null;

  const compromisoMensual = Number(S.ahorro?.compromisoMensual) || 0;

  return `
    <article class="fondo-card" data-dom="ahorro" aria-label="Fondo de emergencia">
      ${_renderNivelActual({ enCero, completado, ultimoLogrado, actual })}
      ${_renderCobertura({ colchon, metaMeses, enCero })}
      ${_renderVeredictoFondo({ completado, faltante, objetivo, montoTotal, metaMeses, actual, sugerencia, enCero, m })}
      ${_renderDatosFondo({ montoTotal, objetivo, gastosFijosMensuales, compromisoMensual, tasaAhorro, metaMeses, enCero, m, frecuencia })}
      ${_renderCompromisoDelPeriodo(compromisoMensual, aportes, sugerencia, frecuencia)}
      <p class="fondo-card__colchon">Tu colchón para emergencias</p>
      <p class="fondo-card__nota">Este dinero sigue en tus cuentas. Solo queda apartado para emergencias: a diferencia de Metas y Reservas, no descuenta saldo.${_lineaGuardadoFondo(fondo)}</p>
      <div class="fondo-card__secundarias">
        <button class="btn-dominio fondo-card__secundaria" type="button"
                data-dom="ahorro" data-action="ahorro-nuevo-aporte">
          ${enCero ? 'Hacer mi primer aporte' : 'Aportar al fondo'}
        </button>
        <button class="btn btn-ghost btn-sm fondo-card__secundaria" type="button" data-action="ahorro-editar">
          ${completado && siguienteNivel ? `Subir mi meta a ${siguienteNivel.meses} meses` : 'Editar'}
        </button>
      </div>
    </article>

    ${_renderHabitoSection(aportes, tasaAhorro)}`;
}

/**
 * AH.9 (ADR 174 D3): " Guardado en Nequi, bolsillo Colchón." tras la nota
 * del fondo, si dice dónde está; '' si no.
 * @param {{ guardadoEn?: object|null }} fondo
 */
function _lineaGuardadoFondo(fondo) {
  const lugar = lugarGuardado(fondo?.guardadoEn, S.cuentas);
  return lugar ? ` <span class="fondo-guardado">Guardado en ${_esc(lugar)}.</span>` : '';
}

// ── EL FONDO EN EL TELÉFONO (ADR 133 D2) ─────────────────────────

/**
 * El Fondo bajo 1024px, en el orden del tablero "rediseño2": arriba y suelto,
 * cuánto tiempo te cubre con una barra partida en los meses de tu meta; los dos
 * botones (aportar con el tinte de la sección, no sólido: ADR 049 D2); la nota
 * de que el dinero no se mueve (ADR 009); el compromiso del período como
 * tarjeta; los aportes en filas que abren su hoja; y la tasa del mes. La franja
 * mes a mes y el medidor de gota siguen en escritorio (DIS.19), donde hay ancho
 * para la prueba y el carril repite el medidor (INT.1g).
 */
function _renderFondoTelefono(fondo, gastosFijosMensuales, tasaAhorro, sugerencia, frecuencia) {
  const aportes    = Array.isArray(S.ahorro?.aportes) ? S.ahorro.aportes : [];
  const montoTotal = calcularMontoTotalFondo(fondo.montoActual, aportes);
  const metaMeses  = fondo.metaMeses;
  const objetivo   = calcularObjetivoFondo(gastosFijosMensuales, metaMeses);
  const colchon    = mesesDeColchon(montoTotal, gastosFijosMensuales);
  const { faltante, completado } = calcularProgresoFondo(montoTotal, objetivo);

  const oculto = montosOcultos('fondo');
  const m      = (n) => oculto ? SALDO_MASCARA_CUENTA : f(n);
  const enCero = montoTotal <= 0;

  // La oferta de seguir nombra su destino (R67), como en escritorio.
  const siguienteNivel = NIVELES_FONDO.find(n => n.meses > metaMeses) ?? null;
  const ajustar = completado && siguienteNivel ? `Subir a ${siguienteNivel.meses} meses` : 'Ajustar';
  const compromisoMensual = Number(S.ahorro?.compromisoMensual) || 0;

  return `
    <section class="fondo-movil" data-dom="ahorro" aria-labelledby="fondo-movil-titulo">
      ${_cabezaFondoTelefono({ colchon, metaMeses, enCero, completado, montoTotal, objetivo, faltante, m })}
      <div class="fondo-movil__acciones">
        <button class="btn-dominio fondo-movil__aportar" type="button" data-dom="ahorro" data-action="ahorro-nuevo-aporte">
          <svg class="icon" aria-hidden="true"><use href="#i-plus"/></svg>${enCero ? 'Hacer mi primer aporte' : 'Aportar al fondo'}
        </button>
        <button class="btn btn-secondary fondo-movil__ajustar" type="button" data-action="ahorro-editar">
          <svg class="icon" aria-hidden="true"><use href="#i-edit"/></svg>${ajustar}
        </button>
      </div>
    </section>
    <p class="fondo-movil__nota">
      <svg class="icon" aria-hidden="true"><use href="#i-info"/></svg>
      <span>Este dinero sigue en tus cuentas: solo queda apartado. Aportar al fondo no descuenta saldo.${_lineaGuardadoFondo(fondo)}</span>
    </p>
    ${_compromisoTelefono(compromisoMensual, aportes, sugerencia, frecuencia, m)}
    ${_aportesTelefono(aportes)}
    ${tasaAhorro !== null && tasaAhorro >= 0 ? _renderNudgeTasa(tasaAhorro) : ''}`;
}

/**
 * Lo de arriba del Fondo en el teléfono. En cero la cifra grande es la meta,
 * no "0 meses" (la lectura que más desanima, DIS.16); sin gastos fijos no hay
 * meses que contar y va el bloqueo de siempre (ficha 11, E3).
 */
function _cabezaFondoTelefono({ colchon, metaMeses, enCero, completado, montoTotal, objetivo, faltante, m }) {
  if (colchon === null) {
    return `
      <h2 class="fondo-movil__rotulo" id="fondo-movil-titulo">Tu fondo</h2>
      ${_renderCobertura({ colchon, metaMeses, enCero })}
      <div class="cifra-y-ojo">
        <p class="fondo-movil__dato">Tienes ${m(montoTotal)}</p>${htmlOjoTarjeta(montosOcultos('fondo'), 'ojo-cifra')}
      </div>`;
  }

  const tramos = tramosCobertura(colchon, metaMeses).map(pct => `
        <span class="fondo-movil__tramo"><span style="width:${pct}%"></span></span>`).join('');
  const hasta = fechaCobertura(colchon, hoy());
  const frase = enCero || !hasta
    ? 'Todavía no tienes días cubiertos. El primer aporte ya te compra tiempo.'
    : `Si hoy dejaras de recibir ingresos, cubres tus gastos fijos hasta el <strong>${_esc(_diaYMes(hasta, hoy()))}</strong>.`;
  // AHO.1g (ADR 212 D10): "Tienes" y "Te faltan" en dos tarjetas; cumplida,
  // la segunda dice tu meta. En cero sigue la frase de la meta (DIS.16).
  const par = (k1, v1, k2, v2) => `
      <div class="fondo-movil__par">
        <p class="fondo-movil__par-c"><span class="fondo-movil__par-k">${k1}</span><span class="fondo-movil__par-v">${v1}</span></p>
        <p class="fondo-movil__par-c"><span class="fondo-movil__par-k">${k2}</span><span class="fondo-movil__par-v">${v2}</span></p>
      </div>`;
  const dato = enCero
    ? `<p class="fondo-movil__dato">Tu meta hoy son ${m(objetivo)}</p>`
    : completado
      ? par('Tienes', m(montoTotal), 'Cumpliste tu meta de', m(objetivo))
      : par('Tienes', m(montoTotal), 'Te faltan', m(faltante));

  return `
      <h2 class="fondo-movil__rotulo" id="fondo-movil-titulo">${enCero ? 'Tu meta es cubrir' : 'Tu fondo te cubre'}</h2>
      <p class="fondo-movil__cifra">
        <span class="fondo-movil__tiempo">${enCero ? `${metaMeses} ${metaMeses === 1 ? 'mes' : 'meses'}` : cifraCobertura(colchon)}</span>
        ${enCero ? '' : `<span class="fondo-movil__de">de ${metaMeses} ${metaMeses === 1 ? 'mes' : 'meses'}</span>`}${htmlOjoTarjeta(montosOcultos('fondo'), 'ojo-cifra')}
      </p>
      <span class="fondo-movil__tramos" aria-hidden="true">${tramos}</span>
      <p class="fondo-movil__frase">${frase}</p>
      ${dato}`;
}

/**
 * "Tu compromiso de noviembre" como tarjeta: lo aportado de lo prometido, si
 * se cumplió y cuándo vuelve a empezar (o lo que falta), una barra delgada y
 * "Cambiar". Sin compromiso, la misma tarjeta pregunta cuánto.
 */
function _compromisoTelefono(compromisoMensual, aportes, sugerencia, frecuencia, m) {
  const hoyISO = hoy();
  const titulo = tituloCompromiso(frecuencia, hoyISO);
  const p = compromisoMensual > 0
    ? progresoCompromiso(compromisoMensual, aportadoEnPeriodo(aportes, hoyISO, frecuencia), hoyISO, frecuencia)
    : null;

  let cuerpo;
  if (p) {
    const estado = p.completo
      ? `<span class="fondo-compromiso__ok">Cumplido</span> · el ${fechaLegible(inicioPeriodoSiguiente(frecuencia, hoyISO))} vuelve a empezar`
      : `${p.diasRestantes <= 1 ? 'Hoy cierra' : `Quedan ${p.diasRestantes} días`} · con ${m(p.faltante)} lo completas`;
    cuerpo = `
        <div class="fondo-compromiso__textos">
          <p class="fondo-compromiso__monto">${m(p.aportado)} de ${m(p.objetivo)}</p>
          <p class="fondo-compromiso__estado">${estado}</p>
          <span class="fondo-compromiso__barra" aria-hidden="true"><span style="width:${p.pct}%"></span></span>
        </div>
        <button class="fondo-compromiso__accion" type="button" data-action="ahorro-editar-compromiso"
                aria-label="Cambiar tu compromiso de ahorro">Cambiar</button>`;
  } else {
    const pista = sugerencia?.monto > 0
      ? `Según tus números, ${m(montoPorPeriodo(sugerencia.monto, frecuencia))} es un buen punto de partida.`
      : 'Un monto fijo hace que el fondo crezca sin pensarlo.';
    cuerpo = `
        <div class="fondo-compromiso__textos">
          <p class="fondo-compromiso__monto">¿Cuánto quieres apartar ${etiquetaCadaPeriodo(frecuencia)}?</p>
          <p class="fondo-compromiso__estado">${pista}</p>
        </div>
        <button class="fondo-compromiso__accion" type="button" data-action="ahorro-editar-compromiso">Definir</button>`;
  }

  return `
    <section class="fondo-compromiso" aria-labelledby="fondo-compromiso-titulo">
      <h2 class="fondo-movil__seccion" id="fondo-compromiso-titulo">${titulo}</h2>
      <div class="fondo-compromiso__tarjeta">
        <span class="fondo-compromiso__teja" aria-hidden="true">${tejaCategoria('i-recurring', 'ahorro')}</span>
        ${cuerpo}
      </div>
    </section>`;
}

/**
 * "Aportes" con cuántos van este año; cada fila abre su hoja (ADR 098 D4).
 * AHO.1g (ADR 212 D10): las filas sin teja, con el día de la semana, y solo
 * las tres últimas a la vista; las demás, tras "Ver los N aportes".
 */
function _aportesTelefono(aportes) {
  const ordenados = ordenarAportesPorFecha(aportes);
  const anio = hoy().slice(0, 4);
  const esteAnio = ordenados.filter(a => String(a.fecha ?? '').startsWith(anio)).length;
  const fila = (a) => _renderAporteItem(a, { telefono: true });
  const resto = ordenados.slice(3);
  const mas = resto.length > 0 ? `
      <details class="fondo-aportes__mas">
        <summary class="fondo-aportes__ver">Ver los ${ordenados.length} aportes<svg class="icon" aria-hidden="true"><use href="#i-chevron-down"/></svg></summary>
        <ul class="ahorro-habito__lista fondo-aportes__lista" role="list">${resto.map(fila).join('')}</ul>
      </details>` : '';
  const lista = ordenados.length === 0
    ? `<p class="ahorro-habito__empty">Aún no has registrado aportes. Cada vez que apartes dinero para el fondo, regístralo aquí.</p>`
    : `<div class="fondo-aportes__tarjeta"><ul class="ahorro-habito__lista fondo-aportes__lista" role="list">${ordenados.slice(0, 3).map(fila).join('')}</ul>${mas}</div>`;
  return `
    <section class="fondo-aportes" aria-labelledby="fondo-aportes-titulo">
      <div class="fondo-aportes__head">
        <h2 class="fondo-movil__seccion" id="fondo-aportes-titulo">Aportes</h2>
        ${esteAnio > 0 ? `<p class="fondo-aportes__cuenta">${esteAnio} este año</p>` : ''}
      </div>
      ${lista}
    </section>`;
}

/**
 * El bloque de identidad de la tarjeta. En cero no se dice "0 meses cubiertos"
 * como cifra grande: se nombra el nivel al que va, que es la única lectura que
 * no desanima en el momento más frágil.
 */
function _renderNivelActual({ enCero, completado, ultimoLogrado, actual }) {
  let kicker = 'Ya tienes';
  let nombre = ultimoLogrado?.logrado ?? '';

  if (enCero || (!ultimoLogrado && actual)) {
    // Sin ningún nivel logrado el próximo es siempre el primero, así que el
    // nombre no se deriva: es el paso que el usuario tiene enfrente.
    kicker = 'Vas a empezar';
    nombre = 'Tu primer mes';
  } else if (completado) {
    kicker = 'Lo lograste';
  }

  return `
      <div class="fondo-card__nivel">
        <p class="fondo-card__kicker">${kicker}</p>
        <p class="fondo-card__nivel-nombre">${_esc(nombre)}</p>
      </div>`;
}

/**
 * La franja de cobertura (DIS.19, item 6): la prueba y el camino en un dibujo.
 *
 * Hasta DIS.16 esto eran dos componentes. Los bloques de mes probaban cuánto
 * aguantas ("cubres un mes" es una afirmación que hay que creer; agosto entero y
 * casi todo septiembre se ve) y una lista aparte enumeraba los tres niveles con
 * su porcentaje. La lista costaba unos 90px de alto para decir algo que la
 * propia franja puede decir con un eje: **los niveles son posiciones en el
 * tiempo**, así que su sitio natural es debajo del mes en que caen.
 *
 * Los bloques crecen de abajo hacia arriba y no de izquierda a derecha: en
 * vertical los seis se comparan entre sí de un vistazo, que es lo que convierte
 * la franja en un gráfico y no en seis barras sueltas. Un mes sin nada cubierto
 * se dibuja con contorno punteado: la franja completa siempre está a la vista,
 * porque también es la promesa.
 *
 * La frase dice **"si hoy dejaras"** a propósito: la fecha es hipotética y sin
 * esa apertura parecería un pronóstico.
 */
function _renderCobertura({ colchon, metaMeses, enCero }) {
  // Ficha 11 (E3): sin gastos fijos no hay meses que contar, ni meta, ni fecha
  // de cobertura, ni franja. O sea que esto no es una nota al pie: es el
  // interruptor de la sección entera, y hasta ahora se decía como una frase
  // suelta donde iba el gráfico. Se dice como bloqueo, con la salida enlazada
  // (cuarta vez que esta auditoría convierte un nombre suelto en enlace) y sin
  // apagar la oferta de aportar: el dinero cuenta desde el primer día.
  if (colchon === null) {
    return `
      <div class="fondo-card__bloqueo">
        <p class="fondo-card__bloqueo-titulo">Falta un dato para calcular tu colchón</p>
        <p class="fondo-card__frase">El fondo se mide en meses de lo que pagas sí o sí. Sin tus gastos fijos registrados no hay meses que contar, ni meta, ni fecha de cobertura.</p>
        <a class="link fondo-card__bloqueo-salida" href="#compromisos">Registrar mis gastos fijos</a>
        <p class="fondo-card__bloqueo-nota">Mientras tanto puedes ir aportando: el dinero cuenta desde el primer día, aunque todavía no sepamos cuántos meses cubre.</p>
      </div>`;
  }

  const { bloques, eje, conRotulos } = franjaCobertura(colchon, metaMeses, hoy());
  if (bloques.length === 0) return '';

  const mesCorto = formateadorFecha('es-CO', { month: 'short', timeZone: 'UTC' });

  const bloquesHtml = bloques.map(b => `
          <span class="cov__mes${b.futuro ? ' cov__mes--futuro' : ''}">
            <span class="cov__fill" style="height:${b.pct}%"></span>
            ${conRotulos ? `<span class="cov__lb">${_esc(mesCorto.format(new Date(`${b.mesISO}T12:00:00Z`)))}</span>` : ''}
          </span>`).join('');

  const ejeHtml = eje.map(e => `
          <span class="cov__eje-seg">${e.rotulo ? `<span class="cov__nivel cov__nivel--${e.estado}">${_esc(e.rotulo)}</span>` : ''}</span>`).join('');

  const hasta = fechaCobertura(colchon, hoy());
  const frase = enCero || !hasta
    ? 'Todavía no tienes días cubiertos. El primer aporte ya te compra tiempo.'
    : `Si hoy dejaras de recibir ingresos, cubres tus gastos hasta el <strong>${fechaLegible(hasta)}</strong>`;

  return `
      <div class="fondo-card__cobertura">
        <p class="fondo-card__frase">${frase}</p>
        <div class="cov">
          <div class="cov__meses" aria-hidden="true">${bloquesHtml}</div>
          <div class="cov__eje" aria-hidden="true">${ejeHtml}</div>
          <p class="cov__pie">
            <span>${_pieCobertura(colchon, metaMeses)}</span>
          </p>
        </div>
      </div>`;
}

/**
 * El rótulo bajo los bloques. Con la meta cubierta "3 meses de 3 meses" repite
 * la cifra dos veces para decir una sola cosa: que están completos.
 *
 * @param {number} colchon   meses cubiertos.
 * @param {number} metaMeses meses que el usuario apunta a cubrir.
 * @returns {string}
 */
function _pieCobertura(colchon, metaMeses) {
  const plural = metaMeses === 1 ? 'mes' : 'meses';
  return colchon >= metaMeses
    ? `${metaMeses} ${plural} completos`
    : `${mesesEnPalabras(colchon)} de ${metaMeses} ${plural}`;
}

/**
 * La línea que dice qué hacer. Con la meta cumplida celebra primero y ofrece
 * después: seguir hasta el nivel siguiente es una oferta, no un reproche.
 */
function _renderVeredictoFondo({ completado, faltante, objetivo, montoTotal, metaMeses, actual, sugerencia, enCero, m }) {
  if (objetivo <= 0) return '';

  // Estado 2 (recién activado): en cero, "te faltan $4.382.700 para tu meta" es
  // la lectura que más desanima en el momento más frágil. El veredicto apunta al
  // primer nivel, que es el paso que el usuario tiene enfrente y cuesta un
  // tercio de la meta.
  if (enCero && actual) {
    const objetivoNivel = Math.round(actual.meses * (objetivo / metaMeses));
    if (sugerencia?.monto > 0 && objetivoNivel > 0) {
      const mesesNivel = Math.max(1, Math.ceil(objetivoNivel / sugerencia.monto));
      return `<p class="fondo-card__veredicto">Guardando ${m(sugerencia.monto)} al mes, en ${mesesNivel} ${mesesNivel === 1 ? 'mes' : 'meses'} llegas a tu primer nivel.</p>`;
    }
    return `<p class="fondo-card__veredicto">Tu primer nivel son ${m(objetivoNivel)}: un mes de lo que pagas sí o sí.</p>`;
  }

  if (completado) {
    if (!actual) {
      return `<p class="fondo-card__veredicto">Cumpliste tu meta de ${metaMeses} ${metaMeses === 1 ? 'mes' : 'meses'}. Cada aporte extra suma colchón.</p>`;
    }
    const costoMes      = objetivo / metaMeses;
    const objetivoNivel = Math.round(actual.meses * costoMes);
    const faltaNivel    = Math.max(0, objetivoNivel - montoTotal);
    return `<p class="fondo-card__veredicto">Cumpliste tu meta. Si quieres seguir, ${actual.titulo.toLowerCase()} son ${m(objetivoNivel)}: te faltan ${m(faltaNivel)}.</p>`;
  }

  const ritmo = sugerencia?.monto > 0 && sugerencia?.meses
    ? ` Guardando ${m(sugerencia.monto)} al mes llegas en ${sugerencia.meses} ${sugerencia.meses === 1 ? 'mes' : 'meses'}.`
    : '';

  return `<p class="fondo-card__veredicto">Te faltan ${m(faltante)} para tu meta.${ritmo}</p>`;
}

/** Las líneas de detalle del pie, en lenguaje de todos los días. */
function _renderDatosFondo({ montoTotal, objetivo, gastosFijosMensuales, compromisoMensual, tasaAhorro, metaMeses, enCero, m, frecuencia = 'Mensual' }) {
  const lineas = [];

  if (enCero && objetivo > 0) {
    // "Tienes $0 de $4.382.700" es la misma cifra dicha de la peor manera. El
    // "hoy" además advierte que el objetivo se mueve cuando cambian los gastos.
    lineas.push(`<p class="fondo-card__dato fondo-card__dato--fuerte">Tu meta es cubrir ${metaMeses} ${metaMeses === 1 ? 'mes' : 'meses'}: hoy son ${m(objetivo)}</p>`);
  } else {
    lineas.push(objetivo > 0
      ? `<p class="fondo-card__dato fondo-card__dato--fuerte">Tienes ${m(montoTotal)} de ${m(objetivo)}</p>`
      : `<p class="fondo-card__dato fondo-card__dato--fuerte">Tienes ${m(montoTotal)}</p>`);
  }

  if (gastosFijosMensuales > 0) {
    lineas.push(`<p class="fondo-card__dato">Cada nivel es un mes más de lo que pagas sí o sí (${m(gastosFijosMensuales)})</p>`);
  }

  const partesHabito = [];
  if (compromisoMensual > 0) partesHabito.push(`Te propusiste guardar ${m(compromisoMensual)} ${etiquetaCadaPeriodo(frecuencia)}`);
  // Una proporción no revela cuánto dinero hay, así que no se enmascara.
  if (tasaAhorro !== null && tasaAhorro > 0) partesHabito.push(`de cada $100 que recibes, guardas $${tasaAhorro}`);
  if (partesHabito.length > 0) {
    lineas.push(`<p class="fondo-card__dato">${partesHabito.join(' · ')}</p>`);
  }

  return `<div class="fondo-card__datos">${lineas.join('')}</div>`;
}

// ── SECCIÓN DE HÁBITO (aportes + compromiso + tasa) ──────────────

/**
 * El compromiso del período, al pie de la tarjeta (ficha 11, hallazgo E1).
 *
 * La tarjeta contesta "¿cuánto aguanto?", que se pregunta cada varios meses.
 * Esto contesta "¿voy al día con lo que me propuse?", que se pregunta cada
 * período. La frecuente vivía debajo de la ocasional, a una pantalla completa
 * de distancia, y **el propio código ya nombraba el defecto**: el comentario
 * del `<aside id="fondo-carril">` lo declara "lo único de esta página que hoy
 * exige bajar un pliegue" y lo promueve a un carril lateral **desde 1680px**.
 * El diagnóstico estaba hecho y validado; lo que faltaba era la respuesta
 * móvil, que no puede ser un carril.
 *
 * Sube el medidor y no la lista: el medidor es la pregunta del período, y el
 * historial es consulta.
 *
 * @param {number} compromisoMensual
 * @param {Array<{monto:number, fecha:string}>} aportes
 * @param {{monto:number}|null} sugerencia
 * @param {string} frecuencia una de FRECUENCIAS_APORTE.
 * @returns {string}
 */
function _renderCompromisoDelPeriodo(compromisoMensual, aportes, sugerencia, frecuencia) {
  if (compromisoMensual > 0) return _renderMedidorCompromiso(compromisoMensual, aportes, frecuencia);

  // AH.2: si no hay compromiso definido y hay una sugerencia con datos
  // reales, la pregunta viene acompañada del punto de partida. AH.5 (ADR 049
  // D4): el punto de partida se dice en la frecuencia real de cobro, no en
  // el mensual con el que razona internamente calcularAporteSugerido().
  const hintSugerido = (sugerencia && sugerencia.monto > 0)
    ? ` Según tus números, ${f(montoPorPeriodo(sugerencia.monto, frecuencia))} es un buen punto de partida.`
    : '';

  return `<p class="ahorro-habito__sin-compromiso">
        ¿Cuánto quieres apartar ${etiquetaCadaPeriodo(frecuencia)}?${hintSugerido}
        <button class="btn btn-ghost btn-sm" data-action="ahorro-editar-compromiso">Definir →</button>
      </p>`;
}

function _renderHabitoSection(aportes, tasaAhorro) {
  const ordenados = ordenarAportesPorFecha(aportes);

  const listaHtml = ordenados.length === 0
    ? `<p class="ahorro-habito__empty">Aún no has registrado aportes. Cada vez que apartes dinero para el fondo, regístralo aquí.</p>`
    : `<ul class="ahorro-habito__lista" role="list">
        ${ordenados.map(_renderAporteItem).join('')}
      </ul>`;

  const tasaHtml = tasaAhorro !== null
    ? _renderNudgeTasa(tasaAhorro)
    : '';

  // DIS.16: el botón de registrar se fue de este encabezado. La acción principal
  // de la sección vive ahora en la tarjeta, a ancho completo, y tenerla dos
  // veces en la misma pantalla la volvía ruido (regla R1: un primario). La
  // ficha 11 ejecutó por fin esa decisión y de paso subió el medidor del
  // compromiso a la tarjeta (E1), así que acá queda consulta pura: el título,
  // el historial y el aviso de tasa.
  return `
    <section class="ahorro-habito" aria-label="Historial de aportes">
      <div class="ahorro-habito__header">
        <h2 class="ahorro-habito__title">Aportes al fondo</h2>
      </div>
      ${listaHtml}
      ${tasaHtml}
    </section>`;
}

/** Copy del cierre del medidor por frecuencia (AH.5, ADR 049 D4). Mensual
 *  conserva el texto original tal cual estaba antes de AH.5. */
const _PERIODO_COPY = {
  Diario:    { cumplido: 'Día cumplido. Mañana vuelve a empezar.',
               cierra: 'Hoy cierra el día.', restante: (n) => `Quedan ${n} días.` },
  Semanal:   { cumplido: 'Semana cumplida. El lunes vuelve a empezar.',
               cierra: 'Hoy cierra la semana.', restante: (n) => `Quedan ${n} días de la semana.` },
  Quincenal: { cumplido: 'Quincena cumplida. Vuelve a empezar en la próxima.',
               cierra: 'Hoy cierra la quincena.', restante: (n) => `Quedan ${n} días de la quincena.` },
  Mensual:   { cumplido: 'Mes cumplido. El 1 vuelve a empezar.',
               cierra: 'Hoy cierra el mes.', restante: (n) => `Quedan ${n} días del mes.` },
};

/**
 * El medidor del compromiso del mes (DIS.19, item 7).
 *
 * "Compromiso mensual: $420.000" informaba sin medir: para saber si el mes iba
 * cumplido había que abrir la lista de aportes y sumar a mano, y el compromiso
 * quedaba como un recordatorio que nadie contesta. El medidor contesta: la gota
 * se llena con lo aportado este mes, y al lado va la cuenta en pesos y lo que
 * queda de mes para cerrarla.
 *
 * Se llena con `siluetaMeta()`, el mismo componente de las metas: el relleno por
 * altura tiene una sola implementación en la app y no dos que se parecen.
 *
 * El dibujo es decorativo: lo que dice está escrito al lado en palabras y en
 * pesos, y el porcentaje sobrepuesto es texto real que el lector ya anuncia.
 *
 * AH.5 (ADR 049 D4) generaliza el período a la frecuencia real de cobro: el
 * texto de cierre ("el 1 vuelve a empezar") cambia de fecha, no de idea.
 *
 * @param {number} compromisoMensual
 * @param {Array<{monto:number, fecha:string}>} aportes
 * @param {string} [frecuencia] una de FRECUENCIAS_APORTE. Por defecto 'Mensual'.
 */
function _renderMedidorCompromiso(compromisoMensual, aportes, frecuencia = 'Mensual') {
  const hoyISO = hoy();
  const p = progresoCompromiso(compromisoMensual, aportadoEnPeriodo(aportes, hoyISO, frecuencia), hoyISO, frecuencia);
  if (!p) return '';

  const oculto = montosOcultos('fondo');
  const m = (n) => oculto ? SALDO_MASCARA_CUENTA : f(n);

  // El período cerrado vuelve a cero, así que no dice "te faltan $0": dice que
  // se renueva. Y con el período corriendo la nota es una cuenta concreta, no
  // un ánimo. Cada frecuencia cierra en una fecha propia (ver _PERIODO_COPY).
  const cp = _PERIODO_COPY[frecuencia] ?? _PERIODO_COPY.Mensual;
  const nota = p.completo
    ? cp.cumplido
    : p.diasRestantes <= 1
      ? `${cp.cierra} Con ${m(p.faltante)} lo completas.`
      : `${cp.restante(p.diasRestantes)} Con ${m(p.faltante)} lo completas.`;

  return `
      <div class="ahorro-habito__compromiso">
        <span class="liq">
          ${siluetaMeta(p.pct, { forma: 'gota', clave: 'compromiso', decorativa: true })}
          <span class="liq__pct">${p.pct}%</span>
        </span>
        <div class="ahorro-habito__compromiso-txt">
          <p class="ahorro-habito__compromiso-monto">${m(p.aportado)} de ${m(p.objetivo)}</p>
          <p class="ahorro-habito__compromiso-nota">${nota}</p>
        </div>
        <button class="btn btn-ghost btn-sm" data-action="ahorro-editar-compromiso"
                aria-label="Editar compromiso de ahorro">Editar</button>
      </div>`;
}

/**
 * Fila de un aporte al fondo.
 *
 * DIS.12 (hallazgo A5, regla R2): antes el monto era el `list-item__title` y la
 * fecha el subtítulo, sin teja y sin `list-item__amount`. Quedaba una columna
 * de cifras grandes sin sujeto, alineadas a la izquierda, imposibles de
 * comparar de un vistazo. Acá vale la anatomía del resto de la app
 * (Movimientos, Deudas, Me deben): el título es el sujeto (la fecha), la nota
 * acompaña como subtítulo y el monto vive en su columna derecha, tabular.
 *
 * @param {{id:string, monto:number, fecha:string, nota?:string}} aporte
 */
const _DIA_SEMANA = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];

function _renderAporteItem(aporte, { telefono = false } = {}) {
  const nota = aporte.nota ? _esc(aporte.nota) : 'Aporte al fondo';
  const fecha = fechaLegible(aporte.fecha);
  // AHO.1g (ADR 212 D10): en el teléfono, sin teja y con el día ("Domingo 15 de nov").
  const [y, mm, d] = String(aporte.fecha ?? '').split('-').map(Number);
  const dia = telefono && y && mm && d ? `${_DIA_SEMANA[new Date(y, mm - 1, d).getDay()]} ${fecha}` : fecha;
  const teja = telefono ? '' : `
      <div class="list-item__icon" aria-hidden="true">${tejaCategoria('i-ahorro', 'ahorro')}</div>`;
  // ADR 133 D2: la nota arriba y la fecha debajo, como la fila de un gasto
  // (ADR 132 D4). En el teléfono la fila entera abre su hoja (ADR 098 D4),
  // que copia "Eliminar este aporte"; en escritorio el botón sigue a la vista.
  return `
    <li class="list-item list-item--detalle${telefono ? ' fondo-aporte' : ''}" data-id="${_esc(aporte.id)}">
      <button type="button" class="list-item__detalle" data-action="fila-detalle"
              aria-label="Ver aporte del ${fecha}"></button>${teja}
      <div class="list-item__body">
        <p class="list-item__title">${nota}</p>
        <p class="list-item__subtitle">${dia}</p>
      </div>
      <div class="list-item__meta">
        <p class="list-item__amount">+${f(aporte.monto)}</p>
      </div>
      <div class="list-item__action">
        <button class="btn btn-ghost btn-icon"
                data-action="ahorro-eliminar-aporte"
                data-id="${_esc(aporte.id)}"
                aria-label="Eliminar este aporte: ${f(aporte.monto)}">
          <svg class="icon" aria-hidden="true"><use href="#i-trash"/></svg>
        </button>
      </div>
    </li>`;
}

function _renderNudgeTasa(tasaAhorro) {
  let icono, titulo, desc, nivel;

  // ADR 133 D2: la tasa es lo que queda de lo que recibes según los gastos
  // registrados hasta hoy, no lo que ya se ahorró: se dice como lo que es.
  const queda = `Este mes te queda el ${tasaAhorro}% de lo que recibes`;
  if (tasaAhorro >= 20) {
    icono = icon('lightbulb'); nivel = 'nudge-success';
    titulo = queda;
    desc   = 'Según los gastos que registraste hasta hoy. Lo recomendado es guardar al menos el 20%.';
  } else if (tasaAhorro >= 10) {
    icono = icon('inversion'); nivel = 'nudge-info';
    titulo = queda;
    desc   = 'Según los gastos que registraste hasta hoy. Lo recomendado es guardar al menos el 20%: un poco más y llegas.';
  } else if (tasaAhorro > 0) {
    icono = icon('lightbulb'); nivel = 'nudge-medium';
    titulo = queda;
    desc   = 'Según los gastos que registraste hasta hoy. Antes de recortar el ahorro, revisa los gastos de estilo de vida (salidas, suscripciones): son los más fáciles de ajustar.';
  } else if (tasaAhorro === 0) {
    icono = icon('alert'); nivel = 'nudge-medium';
    titulo = 'Este mes tus gastos igualan tus ingresos.';
    desc   = 'Revisa primero tus gastos de estilo de vida: entretenimiento, salidas, suscripciones. Son más fáciles de reducir que los fijos.';
  } else {
    icono = icon('alert'); nivel = 'nudge-high';
    titulo = `Este mes tus gastos superan tus ingresos en ${Math.abs(tasaAhorro)}%.`;
    desc   = 'Antes de tocar el ahorro, reduce gastos de estilo de vida. Si no alcanza, revisa tus gastos fijos.';
  }

  // DIS.12 (hallazgo A7, regla R55): el nivel alto (los gastos del mes superan
  // los ingresos) interrumpe; `status` es un aviso cortés y el lector espera
  // una pausa. Mismo criterio que `_renderNudge()` en Límites de gasto.
  const rol = nivel === 'nudge-high' ? 'alert' : 'status';

  return `
    <div class="nudge ${nivel}" role="${rol}">
      <span class="nudge__icon" aria-hidden="true">${icono}</span>
      <div class="nudge__body">
        <p class="nudge__title">${titulo}</p>${ve('consejos') ? `
        <p class="nudge__desc">${desc}</p>` : ''}
      </div>
    </div>`;
}

// ── FORMULARIO MODAL - FONDO (activar / editar) ──────────────────

/**
 * HTML del formulario para activar el fondo o editarlo (monto base + meta de meses).
 *
 * @param {Object} opts
 * @param {boolean} opts.editando
 * @param {number}  opts.metaMeses
 * @param {number}  opts.montoActual
 * @param {number}  opts.gastosFijosMensuales
 * @returns {string}
 */
export function renderFormFondo({ editando, metaMeses, montoActual, gastosFijosMensuales, guardadoEn = null, papel = false }) {
  if (papel) return _formFondoPapel({ editando, metaMeses, montoActual, guardadoEn });
  const objetivoPreview = calcularObjetivoFondo(gastosFijosMensuales, metaMeses);
  const previewHtml = objetivoPreview > 0
    ? `<p class="form-hint">Con esa meta tu objetivo sería <strong>${f(objetivoPreview)}</strong>: ${metaMeses} ${metaMeses === 1 ? 'mes' : 'meses'} × ${f(gastosFijosMensuales)}, que es lo que suman al mes tus gastos fijos de Por pagar (arriendo, servicios, cuotas...).</p>`
    : `<p class="form-hint">Aún no hay gastos fijos registrados. Cuando los anotes, Finko calcula automáticamente el objetivo.</p>`;

  // DIS.12 (hallazgo A3, regla R53): al editar, "Desactivar fondo" ocupaba el
  // sitio de Cancelar con el mismo `btn-ghost` y el mismo aspecto, y Cancelar
  // no existía: en todos los demás formularios de Finko ese lugar es la salida
  // sin consecuencias. Ahora Cancelar vuelve a su sitio y la acción destructiva
  // baja a su propia fila, separada por un filete y con `.btn-danger`.
  const desactivarHtml = `
      <div class="modal__footer-secundario">
        <button type="button" class="btn btn-danger btn-sm" data-action="ahorro-desactivar">Desactivar fondo</button>
      </div>`;

  return `
    <form id="form-fondo" novalidate data-captura>
      <div class="form-group">
        <label for="fondo-meta-meses" class="label">Meses de gastos fijos que quieres cubrir</label>
        <input id="fondo-meta-meses" name="metaMeses" class="input" type="number"
               min="${META_MESES_MIN}" max="${META_MESES_MAX}" step="1"
               value="${metaMeses}" required aria-required="true"
               inputmode="numeric" />
        <p class="form-hint">Recomendado: 3 meses si tienes ingresos estables, 6 si son variables.</p>
      </div>

      <div class="form-group">
        <label for="fondo-monto-actual" class="label">¿Cuánto ya tienes apartado?</label>
        <input id="fondo-monto-actual" name="montoActual" class="input" type="text" value="${miles(montoActual)}"
               placeholder="0" required aria-required="true"
               inputmode="numeric" data-miles autocomplete="off" />
        <p class="form-hint">Si todavía no tienes nada, déjalo en 0. Lo vas a ir sumando con cada aporte.</p>
      </div>

      ${previewHtml}

      ${htmlCampoGuardadoEn({ guardadoEn, cuentas: S.cuentas, prefijo: 'fondo' })}

      <div class="modal__footer modal__footer--principal">
        <button type="button" class="btn btn-ghost" data-action="modal-close">Cancelar</button>
        <button type="submit" class="btn btn-primary">${editando ? 'Guardar fondo' : 'Activar fondo'}</button>
      </div>

      ${editando ? desactivarHtml : ''}
    </form>`;
}

// ── ACTIVAR Y AJUSTAR EL FONDO CON LA TARJETA VIVA (AHO.4d) ─────

/** AHO.4d: qué dice la tarjeta del fondo en cada pregunta; lo demás es la tarjeta completa. */
const _FASES_FONDO = { meses: 'meses', monto: 'cifra' };

/**
 * AHO.4d (ADR 216 D6): la fase de la tarjeta del fondo según la pregunta
 * (`data-viva-fase` del formulario).
 * @param {string} [id]
 * @returns {'meses'|'cifra'|'lista'}
 */
export function faseVivaFondo(id) {
  return _FASES_FONDO[id] ?? 'lista';
}

/**
 * "Te cubre 1 mes y 9 días de 3 meses": lo que el fondo cubre, para el aviso
 * y para quien no ve los bloques.
 * @param {number} cubiertos meses cubiertos (con decimales).
 * @param {number} metaMeses
 * @returns {string}
 */
export function textoCoberturaFondo(cubiertos, metaMeses) {
  const n = Math.round(Number(metaMeses) || 0);
  return `Te cubre ${_mesesYDias(cubiertos)} de ${n} ${n === 1 ? 'mes' : 'meses'}`;
}

/**
 * La tarjeta viva del fondo que se activa o se ajusta (AHO.4d, ADR 216 D6).
 * El fondo se mide en tiempo: los bloques son los meses que quieres cubrir y
 * se llenan con lo que tienes. Con cada pregunta dice lo de ahora: "Tu fondo
 * de emergencia" con los meses y lo que suman tus gastos fijos; "Ya tienes"
 * con la cifra que se escribe y hasta qué día te cubre; completa, "Te
 * cubre" con sus dos datos, que se tocan. Al ajustar (o con aportes ya
 * hechos), lo que se cambia es lo que tenías al empezar: los aportes se
 * cuentan aparte y lo dice. Sin gastos fijos no hay objetivo en pesos: lo
 * dice también. Con el ojo cerrado, lo que ya existe no se dice (R20); la
 * cifra que se escribe, sí (D13).
 *
 * @param {{ fase: string, metaMeses: number, monto: number, aportes?: number, fijos: number, editando?: boolean }} d
 *   `monto`: lo que tenías al empezar (el campo); `aportes`: lo que suman tus
 *   aportes.
 * @param {string} [hoyISO]
 * @returns {{ k: string, meses: string, mesesSub: string, cifra: string, cubre: string, bloques: string, lineas: string, chips: string }}
 *   HTML de cada parte (`k` y `mesesSub` en texto).
 */
export function vivaFondo({ fase, metaMeses, monto, aportes = 0, fijos, editando = false }, hoyISO = hoy()) {
  const m = (n) => (montosOcultos('fondo') ? SALDO_MASCARA_CUENTA : f(n));
  const meses = Math.min(META_MESES_MAX, Math.max(META_MESES_MIN, Math.round(Number(metaMeses) || 3)));
  const base = Math.max(0, Number(monto) || 0);
  const suma = Math.max(0, Number(aportes) || 0);
  const tiene = base + suma;
  const fij = Math.max(0, Number(fijos) || 0);
  const cov = fij > 0 ? tiene / fij : 0;
  const deMeses = `${meses} ${meses === 1 ? 'mes' : 'meses'}`;
  const alEmpezar = editando || suma > 0;
  const grande = (texto) => `<span class="tviva__big" style="--tv-largo:${texto.length}">${_esc(texto)}</span>`;
  const sinFijos = htmlLineaViva({ texto: 'Cuando anotes tus gastos fijos, Finko calcula cuánto te cubre.', icono: 'i-info' });
  const conAportes = alEmpezar && suma > 0
    ? htmlLineaViva({ texto: `Más tus aportes: ${m(suma)}. Se cuentan aparte y no cambian aquí.` })
    : '';

  let k = 'Tu fondo de emergencia';
  let lineas = '';
  if (fase === 'meses') {
    lineas = fij > 0
      ? htmlLineaViva({ texto: `Tus gastos fijos suman ${m(fij)} al mes.` })
      : htmlLineaViva({ texto: 'Cuando anotes tus gastos fijos, Finko calcula cuánto es.', icono: 'i-info' });
  } else if (fase === 'cifra') {
    k = alEmpezar ? 'Al empezar tenías' : 'Ya tienes';
    if (fij <= 0) lineas = sinFijos;
    else if (tiene > 0) {
      const hasta = fechaCobertura(cov, hoyISO);
      lineas = htmlLineaViva({ negrita: `Te cubre ${_mesesYDias(cov)} de ${deMeses}`, texto: '', tono: 'claro' })
        + (hasta ? htmlLineaViva({ texto: `Cubres tus gastos fijos hasta el ${_diaYMes(hasta, hoyISO)}.` }) : '');
    } else lineas = htmlLineaViva({ texto: `Empiezas en cero: tu meta es cubrir ${deMeses}.` });
    lineas += conAportes;
  } else {
    if (fij > 0) k = 'Te cubre';
    lineas = (fij > 0 ? '' : sinFijos) + conAportes;
  }

  const cubre = fij > 0
    ? `${grande(_mesesYDias(cov))}<span class="tviva__sub">${_esc(`de ${deMeses} · tienes ${m(tiene)} de ${m(meses * fij)}`)}</span>`
    : `${grande(deMeses)}<span class="tviva__sub">${_esc(`de gastos fijos · tienes ${m(tiene)}`)}</span>`;
  const dichoMonto = alEmpezar ? `Al empezar ${m(base)}` : `Tienes ${m(tiene)}`;
  return {
    k,
    meses: grande(deMeses),
    mesesSub: fij > 0 ? `de gastos fijos · ${m(meses * fij)}` : 'de gastos fijos',
    cifra: htmlCifraViva(base, { caret: 'monto', vacio: 'Si aún no tienes nada, deja $0' }),
    cubre,
    bloques: htmlBloquesViva({
      meses,
      antes: cov,
      despues: cov,
      etiqueta: fij > 0 ? textoCoberturaFondo(cov, meses) : `Tu meta: ${deMeses} de gastos fijos`,
    }),
    lineas,
    chips: htmlFichaViva({ texto: deMeses, pregunta: 'meses', etiqueta: `Quieres cubrir ${deMeses}. Cambiar` })
      + htmlFichaViva({ texto: dichoMonto, pregunta: 'monto', etiqueta: `${alEmpezar ? `Al empezar tenías ${m(base)}` : dichoMonto}. Cambiar` }),
  };
}

/**
 * Activar y ajustar el fondo en el teléfono (AHO.4d, ADR 216 D6; antes el
 * formulario de siempre): la tarjeta viva arriba (la pinta `ahorro/index.js`
 * con `vivaFondo`) y abajo una pregunta a la vez. "¿Cuántos meses quieres
 * cubrir?" con doce botones (tocar elige y sigue; puntos en el 3 y el 6 y
 * por qué); "¿Cuánto tienes apartado hoy?" con el teclado de Finko y la
 * ficha "Nada todavía". Completa, la tarjeta es el resumen y abajo esperan
 * "Dónde lo guardas" y "Activar fondo". Ajustar abre completo; "Desactivar
 * fondo" queda debajo, separado y con lo que pasa. Los campos son los de
 * siempre (`metaMeses`, `montoActual` y dónde lo guardas).
 *
 * @param {{ editando: boolean, metaMeses: number, montoActual: number, guardadoEn?: object|null }} d
 * @returns {string}
 */
function _formFondoPapel({ editando, metaMeses, montoActual, guardadoEn = null }) {
  const meses = normalizarMetaMeses(metaMeses);
  const monto = Math.max(0, Number(montoActual) || 0);
  // Ajustar abre completo; al activar de nuevo, lo que ya tenías cuenta.
  const conMonto = editando || monto > 0;
  const decir = (n) => `${n} ${n === 1 ? 'mes' : 'meses'}`;
  const botones = Array.from({ length: META_MESES_MAX - META_MESES_MIN + 1 }, (_, i) => META_MESES_MIN + i).map(n => `
          <button type="button" class="fondo-meses__b" data-fondo-meses="${n}" aria-pressed="${n === meses}" aria-label="${decir(n)}">${n}${n === 3 || n === 6 ? '<span class="fondo-meses__punto" aria-hidden="true"></span>' : ''}</button>`).join('');
  return `
    <form id="form-fondo" novalidate data-preguntas="${editando ? 'Ajustar tu fondo' : 'Activar tu fondo'}"
          data-resumen-titulo="Así queda tu fondo" data-preguntas-inicio="${editando ? 'resumen' : ''}"
          data-papel data-papel-viva="fondo" data-papel-vacio="Tu fondo de emergencia" data-resumen-opcionales="Dónde lo guardas">
      ${_htmlVivaFondo()}
      <div class="fondo-meses" data-pregunta="¿Cuántos meses quieres cubrir?" data-pregunta-id="meses" data-elige data-resumen="Quieres cubrir">
        <span hidden data-resumen-valor id="fondo-meses-resumen">${decir(meses)}</span>
        <input type="hidden" id="fondo-meta-meses" name="metaMeses" value="${meses}" />
        <div class="fondo-meses__rejilla" role="group" aria-label="Meses que quieres cubrir">${botones}
        </div>
        <p class="fondo-meses__por"><span class="fondo-meses__punto" aria-hidden="true"></span>3 si tus ingresos son estables · 6 si varían</p>
      </div>
      <div class="form-group fondo-monto" data-pregunta="¿Cuánto tienes apartado hoy?" data-pregunta-id="monto" data-resumen="Tienes"
           data-atajos="${_esc(JSON.stringify([{ t: 'Nada todavía', v: 0, cero: true }]))}">
        <span hidden data-resumen-valor id="fondo-monto-resumen">${conMonto ? _esc(f(monto)) : ''}</span>
        <label for="fondo-monto-actual" class="label">Lo que tienes apartado hoy</label>
        <input id="fondo-monto-actual" name="montoActual" class="input" type="text" value="${conMonto ? miles(monto) : ''}"
               placeholder="0" inputmode="numeric" data-miles autocomplete="off" />
      </div>
      ${htmlCampoGuardadoEn({ guardadoEn, cuentas: S.cuentas, prefijo: 'fondo', papel: true })}
      <p class="tviva-pista">Toca un dato para cambiarlo.</p>
      <div class="tviva-agrega" data-papel-extra></div>
      <div class="modal__footer modal__footer--principal">
        <button type="button" class="btn btn-ghost" data-action="modal-close">Cancelar</button>
        <button type="submit" class="btn btn-primary">${icon('check-circle')}${editando ? 'Guardar cambios' : 'Activar fondo'}</button>
      </div>${editando ? `
      <div class="fondo-viva__quitar" data-tras-pie>
        <button type="button" class="fondo-viva__quitar-b" data-action="ahorro-desactivar">Desactivar fondo</button>
        <p class="fondo-viva__quitar-s">Tus datos se guardan por si lo activas otra vez.</p>
      </div>` : ''}
    </form>`;
}

/**
 * AHO.4d: la tarjeta viva del fondo (oculta: en el teléfono la arma
 * `ui/preguntas.js`). Lo que dice arriba, los meses con su objetivo, la
 * cifra que se escribe, "Te cubre", los bloques, sus líneas y sus datos los
 * pinta `ahorro/index.js` con `vivaFondo`; qué se ve en cada pregunta lo
 * decide el CSS con `data-viva-fase` del formulario.
 * @returns {string}
 */
function _htmlVivaFondo() {
  return `
      <div class="tviva tviva--fondo" data-papel-hoja hidden>
        <div class="papel__hoja tviva__tarjeta" id="fondo-viva">
          <div class="tviva__cab-txt">
            <p class="tviva__eyebrow" id="fondo-viva-k" data-papel-tira-k>Tu fondo de emergencia</p>
            <p class="tviva__cifra fondo-viva__meses" id="fondo-viva-meses" data-papel-de="meses" data-papel-tira-t></p>
            <p class="tviva__sub fondo-viva__meses-sub" id="fondo-viva-meses-sub"></p>
            <button type="button" class="papel__l tviva__cifra" id="fondo-viva-cifra" data-preguntas-ir="monto" data-papel-de="monto" data-papel-falta="cuánto tienes hoy" data-papel-cifra></button>
            <p class="tviva__cifra fondo-viva__cubre" id="fondo-viva-cubre"></p>
          </div>
          <div class="fondo-viva__bloques" id="fondo-viva-bloques"></div>
          <div class="tviva__consecs fondo-viva__lineas" id="fondo-viva-lineas"></div>
          <div class="tviva__chips" id="fondo-viva-chips"></div>
        </div>
      </div>`;
}

// ── FORMULARIO MODAL - APORTE (J.1b) ─────────────────────────────

/**
 * HTML del formulario para registrar un nuevo aporte al fondo.
 *
 * @param {{ fecha: string, sugerencia?: {monto:number, base:string}|null }} opts
 *   `fecha` en YYYY-MM-DD (default: hoy). `sugerencia` (AH.5a) es la salida de
 *   `calcularAporteSugerido()` (AH.2): con un monto > 0 prellena el campo en
 *   vez de dejarlo en blanco (el mismo número que ya se sugiere para el
 *   compromiso mensual). Sigue siendo editable.
 *   AHO.1f (ADR 212 D9): con `papel`, en el teléfono, el aporte en papel y
 *   teclado (`_formAporteFondoPapel`).
 * @returns {string}
 */
export function renderFormAporte({ fecha, sugerencia = null, papel = false }) {
  if (papel) return _formAporteFondoPapel({ fecha, sugerencia });
  const montoSugerido = sugerencia?.monto > 0 ? sugerencia.monto : null;
  const valorHtml   = montoSugerido ? ` value="${montoSugerido}"` : '';
  const hintPrefill = montoSugerido
    ? 'Prellenado con lo que te conviene apartar este mes, según tus ingresos y gastos. Puedes cambiarlo. Registrarlo no descuenta tus cuentas: el dinero sigue ahí, solo queda marcado como reservado.'
    : '¿Cuánto apartaste para el fondo? Registrarlo no descuenta tus cuentas: el dinero sigue ahí, solo queda marcado como reservado.';

  return `
    <form id="form-aporte" novalidate data-etapas-monto="¿Cuánto apartaste?">
      <div class="form-group">
        <label for="aporte-monto" class="label">Monto del aporte</label>
        <input id="aporte-monto" name="monto" class="input" type="text" placeholder="100000"${valorHtml}
               required aria-required="true" inputmode="numeric" data-miles autocomplete="off" autofocus />
        <p class="form-hint">${hintPrefill}</p>
      </div>

      <div class="form-group">
        <label for="aporte-fecha" class="label">Fecha</label>
        <input id="aporte-fecha" name="fecha" class="input" type="date"
               value="${_esc(fecha)}" required aria-required="true" />
      </div>

      <div class="form-group">
        <label for="aporte-nota" class="label">Nota <span class="form-optional">Opcional</span></label>
        <input data-texto="nota" id="aporte-nota" name="nota" class="input" type="text"
               maxlength="80" placeholder="Ej. Parte de la quincena de mayo"
               autocomplete="off" />
      </div>

      <div class="modal__footer modal__footer--principal">
        <button type="button" class="btn btn-ghost" data-action="modal-close">Cancelar</button>
        <button type="submit" class="btn btn-primary">Guardar aporte</button>
      </div>
    </form>`;
}

// ── APORTAR AL FONDO EN PAPEL (AHO.1f, ADR 212 D9) ──────────────

const _DIAS_MES = 30.44;

/** "1 mes y 9 días", "3 semanas" no: meses y días, para leer la barra. */
function _mesesYDias(meses) {
  const n = Math.max(0, Number(meses) || 0);
  let enteros = Math.floor(n);
  let dias = Math.round((n - enteros) * _DIAS_MES);
  if (dias >= 30) { enteros += 1; dias = 0; }
  const partes = [];
  if (enteros > 0) partes.push(`${enteros} ${enteros === 1 ? 'mes' : 'meses'}`);
  if (dias > 0) partes.push(`${dias} ${dias === 1 ? 'día' : 'días'}`);
  return partes.join(' y ') || '0 días';
}

/** Días entre dos fechas ISO (b - a). */
function _diasEntre(a, b) {
  const [ay, am, ad] = a.split('-').map(Number);
  const [by, bm, bd] = b.split('-').map(Number);
  return Math.round((Date.UTC(by, bm - 1, bd) - Date.UTC(ay, am - 1, ad)) / 86_400_000);
}

/** El año se dice solo si la fecha está a casi un año o más. */
const _conAnio = (iso, hoyISO) => _diasEntre(hoyISO, iso) >= 330;

/** "12 de enero" (y el año, si está lejos). */
function _diaYMes(iso, hoyISO) {
  const [y, m, d] = String(iso).split('-').map(Number);
  const texto = formateadorFecha('es-CO', { day: 'numeric', month: 'long' }).format(new Date(y, m - 1, d));
  return _conAnio(iso, hoyISO) ? `${texto} de ${y}` : texto;
}

/**
 * Lo que el papel del fondo sabe del estado: lo apartado, los gastos fijos,
 * la meta en meses y el compromiso del período.
 * @param {string} hoyISO
 */
function _estadoFondoPapel(hoyISO) {
  const fondo = S.ahorro?.fondoEmergencia ?? {};
  const aportes = Array.isArray(S.ahorro?.aportes) ? S.ahorro.aportes : [];
  const total = calcularMontoTotalFondo(fondo.montoActual, aportes);
  const fijos = gastosFijosMensuales(S.compromisos);
  const metaMeses = Number(fondo.metaMeses) || 3;
  const { faltante } = calcularProgresoFondo(total, calcularObjetivoFondo(fijos, metaMeses));
  const frecuencia = frecuenciaPrincipalIngresos(S.ingresos);
  const compromisoMensual = Number(S.ahorro?.compromisoMensual) || 0;
  const compromiso = compromisoMensual > 0
    ? progresoCompromiso(compromisoMensual, aportadoEnPeriodo(aportes, hoyISO, frecuencia), hoyISO, frecuencia)
    : null;
  return { fondo, total, fijos, metaMeses, faltante, frecuencia, compromiso };
}

/** "de la quincena": el período del compromiso, dicho en una línea. */
const _DEL_PERIODO = { Diario: 'de hoy', Semanal: 'de la semana', Quincenal: 'de la quincena', Mensual: 'del mes' };

/**
 * La fecha del aporte al fondo (AHO.4e, ADR 216 D8): "Hoy, sábado 5 de
 * diciembre" o, en pantalla angosta, "Hoy, 5 de diciembre"; otro día,
 * "Lunes 30 de noviembre" y "30 de noviembre".
 *
 * @param {string} fechaISO
 * @param {string} [hoyISO]
 * @returns {{ larga: string, corta: string }}
 */
export function fechaAporteFondo(fechaISO, hoyISO = hoy()) {
  const sinDia = (t) => t.replace(/^\S+\s/, '');
  if (fechaISO === hoyISO) {
    const larga = fechaPapel(fechaISO, `${hoyISO.slice(0, 4)}-00-00`);
    return { larga: `Hoy, ${larga.charAt(0).toLowerCase()}${larga.slice(1)}`, corta: `Hoy, ${sinDia(larga)}` };
  }
  const larga = fechaPapel(fechaISO, hoyISO);
  return { larga, corta: sinDia(larga) };
}

/**
 * Aportar al fondo con la tarjeta viva (AHO.4e, ADR 216 D8; antes la
 * libreta de AHO.1f). "Apartas" con la cifra, los meses de tu meta con lo
 * que tenías lleno y lo que entra rayado, y lo que ganas en una línea:
 * "Cubres hasta el 16 de enero · 5 días más"; con compromiso, si lo cumples
 * o lo que le falta. La fecha y la nota son renglones de la tarjeta
 * completa. Lee el estado (S).
 *
 * @param {number} monto
 * @param {{ fecha?: string, nota?: string }} [datos]
 * @param {string} [hoyISO]
 * @returns {{ cifra: string, bloques: string, lineas: string, hasta: string, fecha: { larga: string, corta: string, fila: string }, nota: string }}
 */
export function vivaAporteFondo(monto, { fecha = '', nota = '' } = {}, hoyISO = hoy()) {
  const e = _estadoFondoPapel(hoyISO);
  const m = (x) => (montosOcultos('fondo') ? SALDO_MASCARA_CUENTA : f(x));
  const n = Math.max(0, Number(monto) || 0);
  const de = `${e.metaMeses} ${e.metaMeses === 1 ? 'mes' : 'meses'}`;
  let bloques = '';
  let hasta = '';
  const lineas = [];
  if (e.fijos > 0) {
    const antes = e.total / e.fijos;
    const despues = (e.total + n) / e.fijos;
    bloques = htmlBloquesViva({
      meses: e.metaMeses,
      antes,
      despues,
      etiqueta: n > 0 ? `Pasas de ${_mesesYDias(antes)} a ${_mesesYDias(despues)} de ${de}` : textoCoberturaFondo(antes, e.metaMeses),
    });
    const hastaD = n > 0 ? fechaCobertura(despues, hoyISO) : null;
    if (hastaD) {
      const hastaA = antes > 0 ? fechaCobertura(antes, hoyISO) : null;
      const mas = _diasEntre(hastaA ?? hoyISO, hastaD);
      hasta = _diaYMes(hastaD, hoyISO);
      lineas.push(htmlLineaViva({ negrita: `Cubres hasta el ${hasta}`, texto: ` · ${mas} ${mas === 1 ? 'día' : 'días'} más`, tono: 'claro' }));
    }
  } else if (n > 0) {
    lineas.push(htmlLineaViva({ texto: 'Cuando anotes tus gastos fijos, Finko calcula cuánto te cubre.', icono: 'i-info' }));
  }
  if (n > 0 && e.compromiso) {
    const { objetivo, aportado } = e.compromiso;
    const del = _DEL_PERIODO[e.frecuencia] ?? _DEL_PERIODO.Mensual;
    if (aportado >= objetivo) lineas.push(htmlLineaViva({ texto: `Ya habías cumplido tu compromiso ${del}`, icono: 'i-check-circle', tono: 'claro' }));
    else if (aportado + n >= objetivo) lineas.push(htmlLineaViva({ texto: `Cumples tu compromiso ${del}`, icono: 'i-check-circle', tono: 'claro' }));
    else lineas.push(htmlLineaViva({ texto: `A tu compromiso le faltan ${m(objetivo - aportado - n)}`, icono: 'i-refresh' }));
  }
  const dicha = fechaAporteFondo(fecha || hoyISO, hoyISO);
  return {
    cifra: htmlCifraViva(n, { caret: 'monto' }),
    bloques,
    lineas: lineas.join(''),
    hasta,
    fecha: { ...dicha, fila: htmlFilaPapel({ icono: 'i-agenda', rotulo: 'Fecha', valor: dicha.larga, chev: true }) },
    nota: htmlFilaPapel({ icono: 'i-edit', rotulo: 'Nota', valor: nota, chev: true }),
  };
}

/**
 * Aportar al fondo en el teléfono (AHO.4e, ADR 216 D8). Arriba la tarjeta
 * del fondo: "Apartas" con la pastilla "Sigue en tus cuentas", la cifra,
 * los meses de tu meta y lo que ganas. Abajo, "¿Cuánto apartas?" con las
 * fichas "Tu compromiso" y "Lo que falta", la fecha (hoy, se toca para
 * cambiarla) y "+ Nota" en una fila, y el teclado de Finko. Viene con lo
 * que falta del compromiso (o con el aporte sugerido) y un toque guarda:
 * el botón dice la cifra ("Aportar $300.000").
 *
 * @param {{ fecha: string, sugerencia?: {monto:number}|null }} opts
 * @returns {string}
 */
function _formAporteFondoPapel({ fecha, sugerencia }) {
  const hoyISO = hoy();
  const e = _estadoFondoPapel(hoyISO);
  const cuota = e.compromiso?.faltante > 0 ? e.compromiso.faltante : 0;
  const inicial = cuota > 0 ? cuota : (sugerencia?.monto > 0 ? sugerencia.monto : 0);
  const atajos = [
    ...(cuota > 0 ? [{ t: 'Tu compromiso', v: cuota }] : []),
    ...(e.faltante > 0 && e.faltante !== cuota ? [{ t: 'Lo que falta', v: e.faltante }] : []),
  ];
  const dicha = fechaAporteFondo(fecha, hoyISO);
  const remate = inicial > 0 ? `Aportar ${f(inicial)}` : 'Aportar';
  return `
    <form id="form-aporte" novalidate data-preguntas="Aportar al fondo" data-papel data-papel-viva="fondo"
          data-papel-vacio="Fondo de emergencia">
      ${_htmlVivaAporteFondo()}
      <div class="form-group fondo-aporta" data-pregunta="¿Cuánto apartas?" data-pregunta-id="monto" data-resumen=""
           data-atajos="${_esc(JSON.stringify(atajos))}" data-falta="Escribe cuánto apartas. Por ejemplo: 100.000"
           data-seguir-guarda="${_esc(remate)}"${inicial > 0 ? '' : ' data-seguir-apagado'}>
        <label for="aporte-monto" class="label">Monto del aporte</label>
        <input id="aporte-monto" name="monto" class="input" type="text" placeholder="0" value="${inicial > 0 ? miles(inicial) : ''}"
               required aria-required="true" inputmode="numeric" data-miles autocomplete="off" />
        <div class="fondo-aporta__cuando">
          <button type="button" class="fondo-aporta__fecha" id="aporte-fondo-fecha-b" data-preguntas-ir="fecha" aria-label="${_esc(`Fecha: ${dicha.larga}. Cambiar`)}">
            <svg class="icon" aria-hidden="true"><use href="#i-agenda"/></svg>
            <span class="fondo-aporta__fecha-t"><span class="fondo-aporta__larga">${_esc(dicha.larga)}</span><span class="fondo-aporta__corta">${_esc(dicha.corta)}</span></span>
            <svg class="icon fondo-aporta__chev" aria-hidden="true"><use href="#i-chevron-right"/></svg>
          </button>
          <button type="button" class="fondo-aporta__nota" id="aporte-fondo-nota-b" data-preguntas-ir="nota" aria-label="Agregar una nota">
            <svg class="icon" aria-hidden="true"><use href="#i-plus"/></svg><span class="fondo-aporta__nota-t">Nota</span>
          </button>
        </div>
      </div>
      <div class="fondo-aporta-dia" data-pregunta="¿Cuándo lo apartaste?" data-pregunta-id="fecha" data-elige data-resumen="Fecha">
        <span hidden data-resumen-valor id="aporte-fecha-resumen">${_esc(dicha.larga)}</span>
        <input type="hidden" id="aporte-fecha" name="fecha" value="${_esc(fecha)}" />
        <div class="meta-cuando__chips">
          <button type="button" class="meta-cuando__sin fondo-aporta-dia__hoy" data-aporte-hoy aria-pressed="${fecha === hoyISO}">Hoy</button>
        </div>
        ${htmlCalendario({ id: 'aporte-calendario' })}
      </div>
      <div class="form-group" data-opcional="Nota" data-pregunta-id="nota" data-titulo-opcional="¿Quieres anotar algo?">
        <label for="aporte-nota" class="label">Nota <span class="form-optional">Opcional</span></label>
        <input data-texto="nota" id="aporte-nota" name="nota" class="input" type="text"
               maxlength="80" placeholder="Ej. Parte de la quincena de mayo" autocomplete="off" />
      </div>
      <div class="modal__footer modal__footer--principal">
        <button type="button" class="btn btn-ghost" data-action="modal-close">Cancelar</button>
        <button type="submit" class="btn btn-primary">${icon('check-circle')}<span data-aporte-remate>${_esc(remate)}</span></button>
      </div>
    </form>`;
}

/**
 * AHO.4e: la tarjeta del aporte al fondo (oculta: en el teléfono la arma
 * `ui/preguntas.js`). La fecha y la nota van en la tarjeta completa
 * (`data-papel-resumen`), después de cambiarlas.
 * @returns {string}
 */
function _htmlVivaAporteFondo() {
  return `
      <div class="tviva tviva--fondo" data-papel-hoja hidden>
        <div class="papel__hoja tviva__tarjeta" id="aporte-fondo-viva">
          <div class="tviva__cab-txt">
            <div class="aporte-fondo-viva__k">
              <p class="tviva__eyebrow" data-papel-tira-k>Apartas</p>
              <span class="tviva__pill tviva__pill--cuentas"><svg class="icon" aria-hidden="true"><use href="#i-cuentas"/></svg>Sigue en tus cuentas</span>
            </div>
            <button type="button" class="papel__l tviva__cifra" id="aporte-fondo-papel-monto" data-preguntas-ir="monto" data-papel-de="monto" data-papel-falta="cuánto apartas" data-papel-cifra></button>
          </div>
          <div class="fondo-viva__bloques" id="aporte-fondo-viva-bloques"></div>
          <div class="tviva__consecs fondo-viva__lineas" id="aporte-fondo-viva-lineas"></div>
          <button type="button" class="papel__l papel__fila" id="aporte-fondo-papel-fecha" data-preguntas-ir="fecha" data-papel-de="fecha" data-papel-resumen></button>
          <button type="button" class="papel__l papel__fila" id="aporte-fondo-papel-nota" data-preguntas-ir="nota" data-papel-de="nota" data-papel-resumen></button>
        </div>
      </div>`;
}

// ── FORMULARIO MODAL - COMPROMISO MENSUAL (J.1b) ─────────────────

/**
 * HTML del formulario para definir o editar el compromiso mensual de ahorro
 * ("págate primero": cuánto se compromete el usuario a apartar cada mes).
 *
 * @param {number}      compromisoMensual Valor actual. 0 = sin compromiso.
 * @param {Object|null} sugerencia        Aporte sugerido (AH.2), salida de
 *                                        calcularAporteSugerido. null = sin caja.
 * @param {string}      [frecuencia]      Frecuencia real de cobro (AH.5, ADR
 *                                        049 D4), calculada por index.js. La
 *                                        pregunta y la caja de sugerencia se
 *                                        hacen en esa frecuencia, no en mensual
 *                                        asumido. Por defecto 'Mensual'.
 * @param {{ papel?: boolean }} [opciones] AHO.4e (ADR 216 D8): en el
 *   teléfono, con la tarjeta viva (`_formCompromisoPapel`).
 * @returns {string}
 */
export function renderFormCompromisoMensual(compromisoMensual, sugerencia = null, frecuencia = 'Mensual', { papel = false } = {}) {
  if (papel) return _formCompromisoPapel(compromisoMensual, sugerencia, frecuencia);
  // AH.2: sin ingresos registrados, la sugerencia pide el promedio mensual
  // para afinarse. El valor no se guarda: solo recalcula la caja en vivo.
  const inputIngresoHtml = sugerencia?.base === 'sin-ingreso'
    ? `
      <div class="form-group">
        <label for="sugerencia-ingreso" class="label">¿Cuánto recibes al mes, aproximadamente? <span class="form-optional">Opcional</span></label>
        <input id="sugerencia-ingreso" class="input" type="text" placeholder="Ej. 1500000" inputmode="numeric" data-miles autocomplete="off" />
        <p class="form-hint">Solo se usa para afinar la sugerencia de abajo. No se guarda.</p>
      </div>`
    : '';

  const cajaHtml = sugerencia
    ? `<div id="caja-sugerencia">${renderCajaSugerencia(sugerencia, frecuencia)}</div>`
    : '';

  return `
    <form id="form-compromiso" novalidate data-captura>
      <div class="form-group">
        <label for="compromiso-monto" class="label">¿Cuánto quieres apartar ${etiquetaCadaPeriodo(frecuencia)}?</label>
        <input id="compromiso-monto" name="compromisoMensual" class="input" type="text" value="${miles(Number(compromisoMensual) || 0)}"
               placeholder="0" inputmode="numeric" data-miles autocomplete="off" autofocus />
        <p class="form-hint">Pon 0 para quitar el compromiso. Es un recordatorio personal: no afecta tu saldo hasta que registres el aporte.</p>
      </div>

      ${inputIngresoHtml}
      ${cajaHtml}

      <div class="modal__footer modal__footer--principal">
        <button type="button" class="btn btn-ghost" data-action="modal-close">Cancelar</button>
        <button type="submit" class="btn btn-primary">Guardar compromiso</button>
      </div>
    </form>`;
}

/** "Esta quincena": el período que corre, para decir lo que llevas. */
const _ESTE_PERIODO = { Diario: 'Hoy', Semanal: 'Esta semana', Quincenal: 'Esta quincena', Mensual: 'Este mes' };
/** "quincena" y "quincenas": en cuántos aportes llegas. */
const _PERIODOS = { Diario: ['día', 'días'], Semanal: ['semana', 'semanas'], Quincenal: ['quincena', 'quincenas'], Mensual: ['mes', 'meses'] };

/**
 * Las fichas de "Tu compromiso" (AHO.4e, ADR 216 D8): "Sugerido", en tu
 * frecuencia de cobro, y "Sin compromiso" si hay uno que quitar.
 *
 * @param {{ monto: number }|null} sugerencia la mensual de AH.2.
 * @param {string} frecuencia
 * @param {number} actual el compromiso de hoy.
 * @returns {{ t: string, v: number, cero?: boolean }[]}
 */
export function atajosCompromiso(sugerencia, frecuencia, actual) {
  const sugerido = sugerencia?.monto > 0 ? montoPorPeriodo(sugerencia.monto, frecuencia) : 0;
  return [
    ...(sugerido > 0 ? [{ t: 'Sugerido', v: sugerido }] : []),
    ...(Number(actual) > 0 ? [{ t: 'Sin compromiso', v: 0, cero: true }] : []),
  ];
}

/** "mediados de abril" o "finales de abril de 2028". */
function _haciaFecha(iso, hoyISO) {
  const [y, mm, d] = iso.split('-').map(Number);
  const mes = formateadorFecha('es-CO', { month: 'long' }).format(new Date(y, mm - 1, 1));
  return `${d <= 15 ? 'mediados' : 'finales'} de ${mes}${String(y) === hoyISO.slice(0, 4) ? '' : ` de ${y}`}`;
}

/**
 * Tu compromiso con la tarjeta viva (AHO.4e, ADR 216 D8): "Cada quincena
 * apartas" con la cifra y lo que llevas en el período; con cifra, el
 * camino a la meta del fondo ("Llegas a tus 3 meses hacia mediados de
 * abril · en 11 quincenas"); sin ella, que Finko no te recuerda apartar.
 * Lee el estado (S).
 *
 * @param {number} monto
 * @param {string} frecuencia
 * @param {string} [hoyISO]
 * @returns {{ k: string, cifra: string, camino: string }}
 */
export function vivaCompromiso(monto, frecuencia, hoyISO = hoy()) {
  const e = _estadoFondoPapel(hoyISO);
  const m = (x) => (montosOcultos('fondo') ? SALDO_MASCARA_CUENTA : f(x));
  const n = Math.max(0, Number(monto) || 0);
  const cada = etiquetaCadaPeriodo(frecuencia);
  const aportes = Array.isArray(S.ahorro?.aportes) ? S.ahorro.aportes : [];
  const este = _ESTE_PERIODO[frecuencia] ?? _ESTE_PERIODO.Mensual;
  const cifra = htmlCifraViva(n, { caret: 'monto', sub: `${este} llevas ${m(aportadoEnPeriodo(aportes, hoyISO, frecuencia))}` });
  const uno = e.metaMeses === 1;
  const de = `${e.metaMeses} ${uno ? 'mes' : 'meses'}`;
  const tus = uno ? 'tu mes' : `tus ${de}`;
  let camino;
  if (!(n > 0)) {
    camino = htmlLineaViva({ texto: 'Sin compromiso: Finko no te recuerda apartar.', icono: 'i-info' });
  } else if (!(e.fijos > 0)) {
    camino = htmlLineaViva({ texto: 'Cuando anotes tus gastos fijos, Finko calcula cuándo llegas a tu meta.', icono: 'i-info' });
  } else if (!(e.faltante > 0)) {
    camino = htmlLineaViva({ texto: `Ya tienes ${tus}: con tu compromiso ${uno ? 'lo' : 'los'} mantienes.`, icono: 'i-check-circle', tono: 'claro' });
  } else {
    const veces = Math.ceil(e.faltante / n);
    const llega = new Date(`${hoyISO}T12:00:00Z`);
    llega.setUTCDate(llega.getUTCDate() + Math.round(veces * diasPorPeriodo(frecuencia)));
    const hacia = _haciaFecha(llega.toISOString().slice(0, 10), hoyISO);
    const [unPeriodo, periodos] = _PERIODOS[frecuencia] ?? _PERIODOS.Mensual;
    camino = htmlCaminoViva({
      n: veces,
      hasta: de,
      plan: `Llegas a ${tus} hacia ${hacia}`,
      resto: ` · en ${veces} ${veces === 1 ? unPeriodo : periodos}`,
      etiqueta: `${veces} ${veces === 1 ? 'aporte' : 'aportes'} de ${f(n)}: llegas a ${tus} hacia ${hacia}`,
    });
  }
  return { k: `${cada.charAt(0).toUpperCase()}${cada.slice(1)} apartas`, cifra, camino };
}

/**
 * Tu compromiso en el teléfono (AHO.4e, ADR 216 D8): una pregunta, cuánto
 * apartas cada quincena (tu frecuencia de cobro), con las fichas
 * "Sugerido" y "Sin compromiso" y el teclado de Finko; arriba, la tarjeta
 * con el camino a tu meta. Viene con el compromiso de hoy (vacío si no
 * hay) y un toque guarda: "Guardar compromiso" o, en $0, "Quitar
 * compromiso". Sin ingresos, "Afinar con tu ingreso" pregunta cuánto
 * recibes para afinar el sugerido (no se guarda).
 *
 * @param {number} compromisoMensual
 * @param {Object|null} sugerencia
 * @param {string} frecuencia
 * @returns {string}
 */
function _formCompromisoPapel(compromisoMensual, sugerencia, frecuencia) {
  const actual = Math.max(0, Number(compromisoMensual) || 0);
  const afinar = sugerencia?.base === 'sin-ingreso';
  return `
    <form id="form-compromiso" novalidate data-preguntas="Tu compromiso" data-papel data-papel-viva="fondo" data-papel-vacio="Tu compromiso">
      <div class="tviva tviva--fondo" data-papel-hoja hidden>
        <div class="papel__hoja tviva__tarjeta" id="compromiso-viva">
          <div class="tviva__cab-txt">
            <p class="tviva__eyebrow" id="compromiso-viva-k" data-papel-tira-k></p>
            <button type="button" class="papel__l tviva__cifra" id="compromiso-viva-cifra" data-preguntas-ir="monto" data-papel-de="monto" data-papel-cifra></button>
          </div>
          <div class="tviva__consecs fondo-viva__lineas" id="compromiso-viva-camino"></div>
        </div>
      </div>
      <div class="form-group compromiso-monto" data-pregunta="¿Cuánto quieres apartar ${_esc(etiquetaCadaPeriodo(frecuencia))}?" data-pregunta-id="monto" data-resumen=""
           data-atajos="${_esc(JSON.stringify(atajosCompromiso(sugerencia, frecuencia, actual)))}"
           data-ayuda="Finko te lo recuerda; el aporte lo anotas tú." data-falta="Escribe cuánto quieres apartar. Por ejemplo: 100.000"
           data-seguir-guarda="Guardar compromiso"${actual > 0 ? '' : ' data-seguir-apagado'}>
        <label for="compromiso-monto" class="label">Compromiso</label>
        <input id="compromiso-monto" name="compromisoMensual" class="input" type="text" value="${actual > 0 ? miles(actual) : ''}"
               placeholder="0" inputmode="numeric" data-miles autocomplete="off"${actual > 0 ? '' : ' required aria-required="true"'} />${afinar ? `
        <button type="button" class="compromiso-afinar" data-preguntas-ir="ingreso">Afinar con tu ingreso</button>` : ''}
      </div>${afinar ? `
      <div class="form-group compromiso-ingreso" data-opcional="Tu ingreso" data-pregunta-id="ingreso"
           data-titulo-opcional="¿Cuánto recibes al mes, aproximadamente?" data-ayuda="Solo afina el sugerido. No se guarda.">
        <label for="sugerencia-ingreso" class="label">Tu ingreso al mes</label>
        <input id="sugerencia-ingreso" class="input" type="text" placeholder="0" inputmode="numeric" data-miles autocomplete="off" />
      </div>` : ''}
      <div class="modal__footer modal__footer--principal">
        <button type="button" class="btn btn-ghost" data-action="modal-close">Cancelar</button>
        <button type="submit" class="btn btn-primary">${icon('check-circle')}<span data-compromiso-remate>Guardar compromiso</span></button>
      </div>
    </form>`;
}

/**
 * Caja con el aporte sugerido y su explicación (AH.2). Reutilizada por el
 * form del compromiso mensual (render inicial y recálculo en vivo cuando el
 * usuario escribe su ingreso promedio).
 *
 * @param {{ monto: number, base: string, razones: string[] }|null} sugerencia
 * @param {string} [frecuencia] una de FRECUENCIAS_APORTE (AH.5, ADR 049 D4):
 *   `sugerencia.monto` es mensual, el título y el botón se muestran en la
 *   frecuencia real de cobro. Por defecto 'Mensual'.
 * @returns {string}
 */
export function renderCajaSugerencia(sugerencia, frecuencia = 'Mensual') {
  if (!sugerencia) return '';
  const { monto, base, razones } = sugerencia;
  const razonesHtml = (razones ?? []).map(r => `<p class="nudge__desc">${r}</p>`).join('');

  if (monto <= 0) {
    const nivel = base === 'deficit' ? 'nudge-high' : 'nudge-success';
    const icono = base === 'deficit' ? icon('alert') : icon('trophy');
    return `
      <div class="nudge ${nivel}" role="status">
        <span class="nudge__icon" aria-hidden="true">${icono}</span>
        <div class="nudge__body">${razonesHtml}</div>
      </div>`;
  }

  const montoPeriodo = montoPorPeriodo(monto, frecuencia);
  return `
    <div class="nudge nudge-info" role="status">
      <span class="nudge__icon" aria-hidden="true">${icon('lightbulb')}</span>
      <div class="nudge__body">
        <p class="nudge__title">Sugerido: ${f(montoPeriodo)} ${etiquetaCadaPeriodo(frecuencia)}</p>
        ${razonesHtml}
        <button type="button" class="btn btn-ghost btn-sm"
                data-action="ahorro-usar-sugerido" data-monto="${montoPeriodo}">Usar este monto</button>
      </div>
    </div>`;
}

// `_fmtMeses` se retiró en DIS.16: decía "1,8 meses", que es lenguaje de hoja
// de cálculo para la cifra más importante de la sección. Lo reemplaza
// `mesesEnPalabras()` en logic.js, que dice "1 mes y 3 semanas".
