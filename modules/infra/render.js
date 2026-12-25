/**
 * render.js - orquestador de renders y actualizaciones del DOM.
 *
 * Principios:
 * - `renderSmart` evita trabajo si la sección no está visible.
 * - `updSaldo` lee S directamente y actualiza el saldo total del dashboard.
 * - `renderAll` es el punto de entrada único para re-renderizar todo.
 * - Los renders de dominio (Fases 7-11) se registran vía `registrarRender`.
 */

import { S } from '../core/state.js';
import { f, esc as _esc, hoy } from './utils.js';
import { countUp, stopCount } from './animate.js';
import { ajustarCifra } from './cifra-que-cabe.js';
import { bancoAvatar, bancoClase } from './bancos.js';
// INI.3 (ADR 153 D1 y D3): el total y el nombre corto salen de la lógica pura
// de Mis cuentas, como en `ui/menu-mas.js`: una sola suma del dinero disponible.
import { calcularTotalCuentas, cuentasActivas as activasDe, nombreCortoCuenta, repartoBancosEfectivo } from '../dominio/tesoreria/logic/cuentas.js';
// INI.6a (ADR 181 D1): qué es efectivo lo dice una sola regla, la de Retirar efectivo.
import { esCuentaEfectivo } from '../dominio/tesoreria/logic/transferencias.js';
import { montosOcultos } from './privacidad.js';
import { nivelActual, ve } from './nivel.js';
import { conQueAlcanza, cualesPagos, dineroDeInicio, pagosDeInicio, primeraCifra } from './inicio.js';
import { seccionDelHash } from './router.js';

/**
 * Máscara del saldo cuando el usuario lo oculta (IN.2, estilo app bancaria).
 * Largo fijo: no revela la magnitud del monto real.
 */
export const SALDO_MASCARA = '$••••••';

/** Máscara por fila del detalle por cuenta (IN.8c): más corta que la del
 *  total, igual que el mockup del ADR 034; tampoco revela magnitud. */
export const SALDO_MASCARA_CUENTA = '••••';

/** @type {Array<() => void>} Funciones de render registradas por los dominios. */
const _renders = [];

/** Último saldo mostrado: permite animar solo cuando el valor cambia. */
let _prevSaldo = null;

/**
 * Registra una función de render de dominio para que `renderAll` la invoque.
 * Cada dominio llama a esto en su `index.js` durante el bootstrap.
 *
 * @param {() => void} fn
 */
export function registrarRender(fn) {
  if (typeof fn === 'function') _renders.push(fn);
}

// ── RENDER CONDICIONAL ───────────────────────────────────────────

/**
 * Ejecuta `fn` solo si la sección `key` corresponde al hash actual de la URL.
 *
 * Por qué chequea hash y no `.active`:
 *   Los listeners de `hashchange` corren en orden de registro. Los dominios
 *   registran su listener ANTES que el router, así que cuando el listener del
 *   dominio se ejecuta, el router aún no ha actualizado la clase `.active`.
 *   En cambio, `location.hash` se actualiza sincrónicamente ANTES de que
 *   se disparen los listeners de hashchange, así que es el único valor
 *   confiable en ese momento.
 *
 * Compara por sección y no por hash (ADR 179 D1): `#fijos` y `#deudas` son
 * lentes de `compromisos`, así que su render corre en los tres.
 *
 * @param {() => void} fn - función de render del dominio.
 * @param {string} key - hash de la sección (ej. `'gast'`, `'metas'`).
 */
export function renderSmart(fn, key) {
  const hashActual = location.hash.slice(1) || 'dash';
  if (seccionDelHash(hashActual) === key) fn();
}

// ── COALESCER DE RENDERS REACTIVOS (PERF.6) ─────────────────────

/**
 * Cola de renders agendados para el final del tick. `Set` porque la
 * deduplicación es por identidad de la función: agendar dos veces el mismo
 * render en el mismo tick pinta una sola vez.
 * @type {Set<() => void>}
 */
const _cola = new Set();

/** Hay un vaciado ya agendado para este tick. */
let _colaAgendada = false;

/**
 * Agenda `fn` para correr una sola vez al final del tick actual.
 *
 * Por qué existe (PERF.6, medido en `scripts/perf/BASELINE.md`): una sola
 * acción del usuario que muta varias colecciones emite un `state:change` por
 * mutación (contrato de `infra/crud.js`), y cada emisión repinta los paneles
 * que observan esa sección. Una distribución del ingreso estando en Inicio
 * emite 12 veces y pintaba los paneles del dashboard 6 veces: ~398 ms con
 * 10.000 gastos. Colapsado a un render por tick, ~62 ms.
 *
 * Solo para renders REACTIVOS (listeners de `state:change`). Los renders
 * directos (navegación, arranque, `renderAll`) siguen síncronos: ahí el
 * usuario espera ver el resultado en el mismo tick y no hay ráfaga que
 * colapsar.
 *
 * La `fn` que se pasa debe tener identidad estable entre llamadas (una función
 * de módulo, no una flecha creada en el propio listener), o la cola no puede
 * deduplicarla.
 *
 * @param {() => void} fn - render del dominio, idempotente.
 */
export function programarRender(fn) {
  if (typeof fn !== 'function') return;
  _cola.add(fn);
  if (_colaAgendada) return;
  _colaAgendada = true;
  queueMicrotask(vaciarRendersProgramados);
}

/**
 * Corre y limpia la cola de renders agendados. La llama el microtask de
 * `programarRender`; se exporta para los tests, que necesitan un punto de
 * vaciado síncrono sin depender del planificador de microtasks.
 *
 * Cada render se aísla con try/catch por la misma razón que `renderAll`: uno
 * que falla no puede dejar sin pintar a los demás de la cola.
 */
export function vaciarRendersProgramados() {
  _colaAgendada = false;
  // Copia y limpieza antes de correr: si un render agenda otro render, ese
  // entra en la cola del tick siguiente en vez de mutar la que se recorre.
  const pendientes = [..._cola];
  _cola.clear();
  for (const fn of pendientes) {
    try {
      fn();
    } catch (err) {
      console.error('[render] programarRender: un render agendado falló:', err);
    }
  }
}

// ── ACTUALIZACIONES DE ESTADO GLOBAL ────────────────────────────

/**
 * Lo que va debajo de la cifra de Inicio. En el teléfono depende de la cifra
 * (ADR 270 D2): los días que quedan, o una frase sobre los pagos. En escritorio sigue la línea de Principiante (ADR 230 D15).
 *
 * @param {ReturnType<typeof dineroDeInicio>} dinero null si no hay nada que decir.
 * @param {{ primera: string, oculto: boolean }} opciones
 */
function _pintarLibre(dinero, { primera, oculto }) {
  const el = document.getElementById('saldo-libre');
  if (!el) return;
  let html = '';
  if (dinero && _enEscritorio()) html = oculto || !ve('puedes-gastar') ? '' : _libreEscritorio(dinero);
  else if (dinero && primera === 'gastar') html = _diasQueQuedan(dinero);
  else if (dinero && !oculto) html = _fraseDeTuDinero(dinero);
  el.innerHTML = html;
  el.hidden = !html;
}

function _libreEscritorio(dinero) {
  const { queda, minimo, pagos, guardado, dias, porDia } = dinero;
  if (minimo < 0) {
    return `<span class="hero-inicio__libre-t hero-inicio__libre-t--falta">Tus pagos suman más que tu dinero libre</span>
       <span class="hero-inicio__libre-sub">Te faltan <strong>${f(-minimo)}</strong> para tus pagos ${cualesPagos(dinero)}</span>`;
  }
  if (queda < 0) {
    return `<span class="hero-inicio__libre-t">Te alcanza para tus pagos con ${conQueAlcanza(dinero)}</span>
       <span class="hero-inicio__libre-sub">Suman ${f(pagos)} hasta fin de mes</span>`;
  }
  const sin = [pagos > 0 && `después de pagar ${f(pagos)}`, guardado > 0 && 'sin tocar tu fondo'].filter(Boolean).join(' y ');
  return `<span class="hero-inicio__libre-t">Puedes gastar <strong>${f(queda)}</strong> hasta fin de mes</span>
       <span class="hero-inicio__libre-sub">${dias > 1 ? `Unos ${f(porDia)} al día` : 'Hoy es el último día'}${sin && `, ${sin}`}</span>`;
}

/** Un cuadro por día de hoy a fin de mes: hoy en girasol, los de pago aparte. */
function _diasQueQuedan({ dias, porDia, ultimoDia }) {
  const { delMes } = pagosDeInicio({ compromisos: S.compromisos, gastos: S.gastos, hoyISO: hoy() });
  const conPago = new Set(delMes.map(p => p.dias));
  const cuadros = Array.from({ length: dias }, (_, i) =>
    `<i${i === 0 ? ' class="es-hoy"' : conPago.has(i) ? ' class="con-pago"' : ''}>${ultimoDia - dias + 1 + i}</i>`).join('');
  return `<span class="ini-dias${dias > 14 ? ' ini-dias--muchos' : ''}" aria-hidden="true">${cuadros}</span>
       <span class="ini-dias__frase">${dias > 1 ? `Son <b>${f(porDia)}</b> para cada día, hasta el&nbsp;${ultimoDia}` : 'Hoy es el último día del mes'}</span>`;
}

/** Lo que se dice de los pagos. Lo que falta va en su caja (`ui/inicio-mes.js`). */
function _fraseDeTuDinero(dinero) {
  const { pagos, queda, minimo, ultimoDia } = dinero;
  const frase = pagos <= 0 ? ''
    : queda > 0 ? `Puedes gastar <b>${f(queda)}</b> después de pagar`
    : queda === 0 ? `Te alcanza justo para tus pagos hasta el&nbsp;${ultimoDia}`
    : minimo >= 0 ? `Te alcanza para tus pagos con ${conQueAlcanza(dinero).replace(/ (\d)/, '&nbsp;$1')}` : '';
  return frase && `<span class="ini-frase">${frase}</span>`;
}

/** Desde cuántas letras un monto ya no cabe al lado del otro: "$100.000.000". */
const _MONTO_LARGO = 12;

/** Con un solo banco se dice cuál, si su nombre cabe en la ficha. */
function _rotuloDeBancos(cuentas) {
  const unico = cuentas.length === 1 ? nombreCortoCuenta(cuentas[0]) : '';
  return unico && unico.length <= 20 ? unico : 'Bancos';
}

/** Con más de tres bancos, dos logos y "+N": ocupan lo mismo que tres. */
const _logosDeBancos = cuentas => fichasCuentas(cuentas, cuentas.length > FICHAS_MAX ? FICHAS_MAX - 1 : FICHAS_MAX);

/**
 * Dónde está el dinero disponible, en el teléfono: Bancos y Efectivo, que lo
 * suman, y debajo lo que de ahí es del fondo. Una sola figura; el lado que no
 * tiene cuentas no sale. Lo que hay que ir a sacar (`aparte`) está en el banco,
 * y si allá no alcanza se descuenta del efectivo: la suma cuadra siempre.
 *
 * @param {ReturnType<typeof repartoBancosEfectivo>} reparto
 * @param {ReturnType<typeof dineroDeInicio>} dinero
 * @param {boolean} oculto
 * @returns {string} HTML.
 */
function _partesDeTuDinero({ bancos, efectivo }, { total, disponible, guardado, aLaMano }, oculto) {
  // Los puntos no se leen: el lector oye "Oculto", como en la cifra grande.
  const cifra = n => (oculto ? `<b aria-hidden="true">${SALDO_MASCARA_CUENTA}</b><span class="sr-only">Oculto</span>` : `<b>${f(n)}</b>`);
  const aparte = total - disponible;
  const delBanco = Math.min(aparte, Math.max(0, bancos.total));
  const lado = ([rotulo, logos, monto]) => `<a class="ini-parte" href="#tesoreria">
      <span class="ini-parte__cab"><span>${_esc(rotulo)}</span><span class="ini-parte__logos" aria-hidden="true">${logos}</span></span>
      ${cifra(monto)}
    </a>`;
  const lados = [
    bancos.cuentas.length && [_rotuloDeBancos(bancos.cuentas), _logosDeBancos(bancos.cuentas), bancos.total - delBanco],
    efectivo.cuentas.length && ['Efectivo', bancoAvatar('Efectivo'), efectivo.total - (aparte - delBanco)],
  ].filter(Boolean);
  const fondo = guardado > 0 && aLaMano
    ? `<a class="ini-parte ini-parte--fondo" href="#fondo"><span>De ese dinero, en&nbsp;tu&nbsp;fondo</span>${cifra(guardado)}</a>` : '';
  const largas = !oculto && lados.some(([, , monto]) => f(monto).length >= _MONTO_LARGO) ? ' ini-partes--largas' : '';
  return `<div class="ini-partes ${lados.length > 1 ? 'juntas-en-dos' : 'juntas'}${largas}">${lados.map(lado).join('')}${fondo}</div>`;
}

/** Lo que dice la cifra. El saludo va arriba, junto al logo. */
function _rotuloDeInicio(primera, nivel) {
  if (_enEscritorio()) return 'Tu dinero disponible';
  return primera === 'gastar' ? 'Puedes gastar' : nivel === 'avanzado' ? 'Disponible' : 'Tu dinero disponible';
}

/**
 * Dónde está tu dinero, en el teléfono (ADR 270 D4). Cuando la cifra es lo que
 * puedes gastar, una línea dice el total: es lo que suman las fichas.
 */
function _pintarDonde(dinero, { conTotal, oculto }) {
  const partes = document.getElementById('saldo-partes');
  const nota = document.getElementById('saldo-en-total');
  if (!partes || !nota) return;
  const visible = Boolean(dinero) && !_enEscritorio();
  partes.hidden = !visible;
  partes.innerHTML = visible ? _partesDeTuDinero(repartoBancosEfectivo(S.cuentas), dinero, oculto) : '';
  nota.hidden = !visible || !conTotal;
  nota.innerHTML = nota.hidden ? '' : `Tienes <b>${f(dinero.disponible)}</b> en total`;
}

/**
 * Recalcula el saldo total visible en el dashboard.
 *
 * - Suma `saldo` de todas las `S.cuentas` activas.
 * - Actualiza `#saldo-total` con el valor formateado, o con `SALDO_MASCARA`
 *   si el usuario ocultó el saldo con el ojo del hero (IN.2). La preferencia
 *   vive en `S.config.ocultarSaldo` (lectura defensiva: solo `true` oculta).
 * - Sincroniza el botón `#saldo-ojo`: icono ojo/ojo tachado + `aria-pressed`.
 * - Si el usuario aún no registró cuentas, muestra la guía de primeros pasos
 *   (`#hero-guia-saldo`) y oculta la descripción (`#saldo-desc`); con cuentas,
 *   al revés. Así un usuario nuevo sabe qué hacer ante el saldo en $0.
 */
export function updSaldo() {
  const cuentasActivas = activasDe(S.cuentas);
  const totalCuentas   = calcularTotalCuentas(S.cuentas);
  const sinCuentas     = cuentasActivas.length === 0;
  const oculto         = montosOcultos('dash');
  const nivel          = nivelActual();
  const enTelefono     = !_enEscritorio();
  const dinero = sinCuentas ? null : dineroDeInicio({
    disponible: totalCuentas, ahorro: S.ahorro, compromisos: S.compromisos, gastos: S.gastos,
    ingresos: S.ingresos, ingresosPuntuales: S.ingresosPuntuales, hoyISO: hoy(),
  });
  // ADR 270 D2: qué cifra va primero. Con el ojo puesto siempre es el
  // disponible: el rótulo tampoco dice si te alcanza.
  const primera = enTelefono && !oculto ? primeraCifra(dinero, nivel) : 'disponible';
  // D9: en el teléfono, el fondo que no se puede usar hoy va en su pieza.
  const disponible = enTelefono && dinero ? dinero.disponible : totalCuentas;
  const cifraGrande = primera === 'gastar' ? dinero.queda : disponible;

  const elSaldo = document.getElementById('saldo-total');
  if (elSaldo) {
    // INI.2a (ADR 152 D1): el "$" va volado en su propio span y la cifra en
    // otro. El texto del párrafo sigue siendo el monto entero ("$3.894.400").
    const { signo, cifra } = _partesSaldo(elSaldo);
    signo.textContent = cifraGrande < 0 && !oculto && !sinCuentas ? '-$' : '$';
    elSaldo.classList.toggle('hero-inicio__valor--largo', !oculto && _sinSigno(cifraGrande).length > 11);
    delete cifra.dataset.cabeFinal;
    if (sinCuentas) {
      stopCount(cifra);
      cifra.textContent = _sinSigno(0);
    } else if (oculto) {
      // El monto real nunca toca el DOM mientras está oculto. stopCount
      // cancela un countUp en vuelo que sobreescribiría la máscara.
      stopCount(cifra);
      cifra.textContent = SALDO_MASCARA.slice(1);
    } else {
      const onDash = (location.hash.slice(1) || 'dash') === 'dash';
      // TEL.1b (ADR 199 D9): la cifra se mide con su valor final, no con
      // el del conteo: así no cambia de tamaño a mitad de camino.
      cifra.dataset.cabeFinal = _sinSigno(cifraGrande);
      cifra.textContent = _sinSigno(cifraGrande);
      ajustarCifra(elSaldo);
      // countUp respeta prefers-reduced-motion por su cuenta.
      if (onDash && _prevSaldo !== cifraGrande) {
        countUp(cifra, cifraGrande, { from: _prevSaldo ?? 0, formato: _sinSigno });
      } else {
        cifra.textContent = _sinSigno(cifraGrande);
      }
    }
    _prevSaldo = cifraGrande;
    // ADR 126 D2: los seis puntos no se leen; el lector oye "Oculto" en su
    // línea propia, así el texto del monto sigue siendo la máscara.
    const enmascarado = oculto && !sinCuentas;
    elSaldo.setAttribute('aria-hidden', String(enmascarado));
    const srOculto = document.getElementById('saldo-oculto-sr');
    if (srOculto) srOculto.hidden = !enmascarado;
  }

  // Con cuentas: muestra el saldo normal y oculta la guía de primeros pasos.
  // Sin cuentas: oculta label, valor y ojo para no confundir; muestra la guía
  //              de onboarding con el CTA a Mis cuentas. (El ícono decorativo
  //              i-saldo del hero se eliminó en IN.8b, ADR 034 D2.)
  const guia  = document.getElementById('hero-guia-saldo');
  const desc  = document.getElementById('saldo-desc');
  const label = document.getElementById('hero-saldo-label');
  const valor = document.getElementById('saldo-total');

  _pintarLibre(dinero, { primera, oculto });
  _pintarDonde(dinero, { conTotal: cifraGrande !== disponible, oculto });
  const hero = valor?.closest('.hero-inicio');
  // La pieza verde es de Principiante; en los otros la cifra va suelta.
  hero?.classList.toggle('hero-inicio--pieza', nivel === 'principiante' && !sinCuentas);
  hero?.classList.toggle('hero-inicio--gastar', primera === 'gastar');
  if (label) label.textContent = _rotuloDeInicio(primera, nivel);

  if (guia)  guia.hidden  = !sinCuentas;
  if (desc)  desc.hidden  =  sinCuentas;
  if (label) label.hidden =  sinCuentas;
  if (valor) valor.hidden =  sinCuentas;

  // Botón del ojo (IN.2): estado presionado = saldo oculto. El icono refleja
  // el estado actual (ojo tachado mientras el monto está enmascarado).
  // Puede haber más de un ojo a la vez (hero de Inicio + cinta de la barra
  // superior, INT.1d): mismo patrón que _syncThemeButton (shell.js), un
  // solo selector por data-action en vez de un id.
  document.querySelectorAll('[data-action="saldo-visibilidad"]').forEach((ojo) => {
    ojo.hidden = sinCuentas;
    ojo.setAttribute('aria-pressed', String(oculto));
    const use = ojo.querySelector('use');
    if (use) use.setAttribute('href', oculto ? '#i-eye-off' : '#i-eye');
  });

  // Cinta de saldo de la barra superior (INT.1d, ADR 059 D9): no se pinta en
  // Inicio, donde el hero ya muestra el mismo dato (R27), ni sin cuentas.
  const cinta      = document.getElementById('topbar-saldo');
  const cintaValor = document.getElementById('topbar-saldo-value');
  if (cinta && cintaValor) {
    const enDash = (location.hash.slice(1) || 'dash') === 'dash';
    cinta.hidden = sinCuentas || enDash;
    cintaValor.textContent = oculto ? SALDO_MASCARA : f(totalCuentas);
  }

  // Columna propia de escritorio (IN.9c, ADR 057 D3). Vacía su lista al
  // ocultarse: nada de saldos en un DOM que no se ve. En el teléfono lo dice
  // la figura de la portada (`_partesDeTuDinero`).
  const panelCuentas = document.getElementById('panel-cuentas-detalle');
  if (panelCuentas) {
    const visible = !enTelefono && !sinCuentas;
    panelCuentas.hidden = !visible;
    const lista = document.getElementById('cuentas-detalle-lista');
    if (lista) lista.innerHTML = visible ? _filasCuentas(cuentasActivas, oculto) : '';
  }

  // "efectivo + N cuentas bancarias": se ve en escritorio.
  if (desc && !sinCuentas) desc.textContent = _descCuentas(cuentasActivas);
}

/**
 * El monto sin su "$" ni su signo: "3.894.400". Lo usa la cifra del hero, que
 * lleva el "$" aparte (INI.2a).
 * @param {number} n
 * @returns {string}
 */
function _sinSigno(n) {
  return f(Math.abs(Number(n) || 0)).replace('$', '');
}

/**
 * Los dos spans del monto del hero (INI.2a, ADR 152 D1): el "$" y la cifra.
 * Si el párrafo llega con texto plano (HTML viejo, tests), los crea.
 * @param {HTMLElement} el - `#saldo-total`.
 * @returns {{ signo: HTMLElement, cifra: HTMLElement }}
 */
function _partesSaldo(el) {
  let signo = el.querySelector('.hero-inicio__signo');
  let cifra = el.querySelector('.hero-inicio__cifra');
  if (!signo || !cifra) {
    el.innerHTML = '<span class="hero-inicio__signo">$</span><span class="hero-inicio__cifra"></span>';
    signo = el.querySelector('.hero-inicio__signo');
    cifra = el.querySelector('.hero-inicio__cifra');
  }
  return { signo, cifra };
}

/**
 * Cómo se lee el tipo de una cuenta en las listas de Inicio (INI.2a, ADR 152
 * D2): el banco dice su tipo ("Ahorros", "Corriente"); la billetera es un
 * depósito de bajo monto; el efectivo no lleva línea (su nombre ya lo dice).
 * `largo` escribe "Cuenta de ahorros", como la hoja del pago.
 *
 * @param {import('../core/state.js').Cuenta} c
 * @param {boolean} [largo]
 * @returns {string} '' si no hay nada que decir.
 */
export function tipoDeCuenta(c, largo = false) {
  const clase = c?.banco ? bancoClase(c.banco) : (/^efectivo$/i.test(c?.tipo ?? '') ? 'efectivo' : 'otro');
  if (clase === 'billetera') return 'Depósito de bajo monto';
  if (clase === 'efectivo') return '';
  if (c?.tipo === 'Ahorros') return largo ? 'Cuenta de ahorros' : 'Ahorros';
  if (c?.tipo === 'Corriente') return largo ? 'Cuenta corriente' : 'Corriente';
  return '';
}

/**
 * ¿El ancho da para la columna propia del detalle por cuenta?
 *
 * Mismo umbral y misma forma que `_limiteRecientes()` de
 * `movimientos/view.js` y `_lanzarConfetti()` de `logros/index.js`: el corte
 * de escritorio de la app es 1024px.
 *
 * Se lee en cada `updSaldo()`. Un cambio de ancho sin cambio de estado no
 * repinta, así que el hero se queda con el reparto del último render hasta la
 * siguiente acción; misma limitación aceptada en IN.9b.
 *
 * @returns {boolean}
 */
function _enEscritorio() {
  return !window.matchMedia?.('(max-width: 1023.98px)').matches;
}

/**
 * Decide si el cierre de Inicio se ve, según el ancho (DSK.1a, ADR 070 D2, que
 * acota IN.9d / ADR 057 D4; extendido a móvil por el ADR 087).
 *
 * De los tres módulos que el ADR 070 D2 retiró de Inicio en escritorio, dos
 * salieron también de móvil con el ADR 087, porque sus argumentos no eran de
 * ancho: el resumen semanal es tendencia (vive en Análisis) y la actividad
 * reciente cuenta el pasado (vive en Movimientos). Los dos se retiraron del
 * DOM, no se ocultan, así que acá ya no queda nada que decidir sobre ellos.
 *
 * Queda **Accesos rápidos**, cuyo motivo sí es de ancho: existe porque en móvil
 * no hay barra lateral, y en monitor la barra ya muestra 15 destinos con su
 * nombre. Se fuerza oculto desde 1024px y nunca al revés: revelar acá dejaría
 * la celda visible en un ancho donde no le toca.
 *
 * Se lee en cada `renderAll()`, misma limitación aceptada en IN.9b/IN.9c: un
 * cambio de ancho sin cambio de estado no repinta.
 */
function _repartoCierreInicio() {
  const movil = document.getElementById('accesos-actividad-movil');
  if (movil) movil.hidden = _enEscritorio();
}

/**
 * Filas de la columna de escritorio: teja del banco + nombre + saldo, con la
 * máscara de privacidad.
 *
 * @param {import('../core/state.js').Cuenta[]} cuentas - activas.
 * @param {boolean} oculto - `S.config.ocultarSaldo`.
 * @returns {string} HTML de los `<li>`.
 */
function _filasCuentas(cuentas, oculto) {
  return cuentas.map(c => {
    const bancoId  = _bancoDeTeja(c);
    const saldoTxt = oculto ? SALDO_MASCARA_CUENTA : f(c.saldo ?? 0);
    return `
      <li class="hero-inicio__cuenta">
        ${bancoAvatar(bancoId, c.icono)}
        <span class="hero-inicio__cuenta-nombre">${_esc(c.nombre ?? '')}</span>
        <span class="hero-inicio__cuenta-saldo">${saldoTxt}</span>
      </li>`;
  }).join('');
}

/** Cuentas viejas sin `banco` pero de efectivo caen a la teja Efectivo. */
function _bancoDeTeja(c) {
  return c.banco ?? (esCuentaEfectivo(c) ? 'Efectivo' : undefined);
}

/** Tejas que caben en la ficha de cuentas antes del "+N". */
const FICHAS_MAX = 3;

/**
 * Tejas de marca de la ficha de cuentas (ADR 126 D2): las cuentas primero y
 * el efectivo al final, hasta tres; si hay más, un disco "+N". Decorativas:
 * el rótulo de la ficha ya dice cuántas son. Desde INI.6a (ADR 181 D1) la
 * ficha le pasa solo los bancos.
 *
 * @param {import('../core/state.js').Cuenta[]} cuentas - activas.
 * @param {number} [max] cuántas tejas antes del "+N".
 * @returns {string} HTML.
 */
export function fichasCuentas(cuentas, max = FICHAS_MAX) {
  const orden = [...cuentas.filter(c => !esCuentaEfectivo(c)), ...cuentas.filter(esCuentaEfectivo)];
  const tejas = orden.slice(0, max).map(c => bancoAvatar(_bancoDeTeja(c), c.icono)).join('');
  const resto = orden.length - max;
  return resto > 0 ? `${tejas}<span class="hero-inicio__fichas-mas">+${resto}</span>` : tejas;
}

/**
 * Texto del conteo bajo el saldo (IN.8c): describe la composición real en
 * vez del "efectivo + cuentas bancarias" fijo de antes. Desde el ADR 126 solo
 * se ve en escritorio: en el teléfono lo dice la ficha de cuentas.
 * @param {import('../core/state.js').Cuenta[]} cuentas - activas.
 * @returns {string}
 */
function _descCuentas(cuentas) {
  const efectivo  = cuentas.filter(esCuentaEfectivo).length;
  const bancarias = cuentas.length - efectivo;
  const txtBancarias = bancarias === 1 ? '1 cuenta bancaria' : `${bancarias} cuentas bancarias`;
  if (efectivo > 0 && bancarias > 0) return `efectivo + ${txtBancarias}`;
  if (bancarias > 0) return txtBancarias;
  return 'solo efectivo';
}

/**
 * Saludo dinámico del Inicio según la hora local (IN.6a, ADR 028 D3),
 * en dos líneas desde IN.8d (ADR 034 D8): franja horaria arriba
 * ("Buenas tardes,") y nombre abajo, junto al avatar de iniciales.
 * Usa `S.perfil.nombre` (ya existe desde el onboarding); sin nombre, la
 * franja saluda sola (sin coma) y nombre y avatar se ocultan.
 * Franjas: 5-11 días, 12-18 tardes, resto (19-23 y 0-4) noches.
 */
export function updSaludo() {
  const elFranja = document.getElementById('saludo-franja');
  const elNombre = document.getElementById('saludo-inicio');
  const avatar   = document.getElementById('perfil-avatar');
  const boton    = document.getElementById('perfil-boton');
  if (!elFranja && !elNombre) return;

  const hora = new Date().getHours();
  const momento = hora >= 5 && hora < 12  ? 'Buenos días'
    :             hora >= 12 && hora < 19 ? 'Buenas tardes'
    :                                       'Buenas noches';

  const nombre = typeof S.perfil?.nombre === 'string' ? S.perfil.nombre.trim() : '';
  const enSaludo = _enEscritorio() ? nombre : _nombreParaSaludar(nombre);

  if (elFranja) elFranja.textContent = enSaludo ? `${momento},` : momento;
  if (elNombre) {
    elNombre.textContent = enSaludo;
    elNombre.hidden = !enSaludo;
  }
  if (avatar) {
    avatar.hidden = !nombre;
    avatar.textContent = nombre ? inicialesDe(nombre) : '';
  }
  // MV2.15c (ADR 099 D6): el avatar de móvil es la puerta a tu perfil, así
  // que existe aunque falte el nombre; entonces lleva un dibujo de persona.
  // ADR 126 D1: el dibujo es un disco de 36px dentro de la zona de 44; con
  // dos letras la letra baja un punto para que quepan.
  if (boton) {
    const iniciales = nombre ? inicialesDe(nombre) : '';
    const dentro = nombre ? _esc(iniciales) : '<svg class="icon" aria-hidden="true"><use href="#i-personales"/></svg>';
    const dos = [...iniciales].length > 1 ? ' perfil-inicio__avatar-disco--dos' : '';
    boton.innerHTML = `<span class="perfil-inicio__avatar-disco${dos}">${dentro}</span>`;
    boton.setAttribute('aria-label', nombre ? `${nombre}: tu perfil, Familia y Ajustes` : 'Tu perfil, Familia y Ajustes');
  }
}

/**
 * El nombre que cabe al lado del logo, en el teléfono: completo si es corto;
 * si no, el primero. Uno de una sola palabra larguísima no se corta: se saluda
 * sin él, y entero está en su perfil.
 */
function _nombreParaSaludar(nombre) {
  if (nombre.length <= 18 && nombre.split(/\s+/).every(p => p.length <= 14)) return nombre;
  const primero = nombre.split(/\s+/)[0];
  return primero.length <= 14 ? primero : '';
}

/**
 * Iniciales para la teja de perfil (IN.8d): primera letra de las dos
 * primeras palabras del nombre, en mayúsculas ("Esteban" → "E",
 * "Juan Pérez" → "JP"). Spread para no partir caracteres de dos unidades.
 * La hoja de perfil (MV2.15c) las reusa para su avatar grande.
 *
 * @param {string} nombre - ya validado no vacío.
 * @returns {string}
 */
export function inicialesDe(nombre) {
  return nombre
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map(p => [...p][0].toUpperCase())
    .join('');
}

// ── ORQUESTADOR ──────────────────────────────────────────────────

/**
 * Re-renderiza todo: métricas globales + todos los dominios registrados.
 * Se invoca tras cualquier mutación de S que afecte múltiples secciones.
 */
export function renderAll() {
  updSaldo();
  updSaludo();
  for (const fn of _renders) {
    try {
      fn();
    } catch (err) {
      console.error('[render] renderAll: un render de dominio falló:', err);
    }
  }
  // Después de los renders de dominio: _repartoCierreInicio() solo fuerza el
  // oculto del Resumen semanal en escritorio, nunca al revés, para no pisar
  // el oculto por falta de datos que ya aplicó resumen/view.js (registrado
  // arriba, en _renders).
  _repartoCierreInicio();
}
