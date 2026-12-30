/**
 * tesoreria/views/cuentas.js - lista de cuentas, formulario del modal e indicador GMF.
 *
 * Sub-modulo de tesoreria/view.js (barrel). Reglas de la capa:
 * - Puede leer S. No puede mutarlo.
 * - Devuelve strings HTML o escribe en el DOM (no ambas cosas en la misma funcion).
 * - Sin logica de negocio: delegar a logic/.
 */

import { S } from '../../../core/state.js';
import { regimenGMF, esBajoMonto, textoRegimenGMF, TOPE_GMF_MARCADA, AYUDA_GMF_EXENTA } from '../../../infra/gmf.js';
import { f, hoy, esc as _esc } from '../../../infra/utils.js';
import { icon, emptyArt } from '../../../infra/icons.js';
import { htmlTinoSol } from '../../../infra/ilustraciones.js';
import { bancoAvatar, bancoClase } from '../../../infra/bancos.js';
import { coloresDeTarjeta, resolverMarca, tejaMarca } from '../../../infra/marcas.js';
import { SALDO_MASCARA, SALDO_MASCARA_CUENTA } from '../../../infra/render.js';
import { htmlCifraPapel, htmlFilaPapel } from '../../../ui/papel.js';
import { htmlFacturaSello } from '../../../ui/factura.js';
import { htmlVacioCorto } from '../../../ui/orientacion.js';
import { BANCOS_CO, TIPOS_LLAVE, MAX_LLAVES_CUENTA, ICONOS_CATEGORIA_PERSONALIZADA, paraQueSirve } from '../../../core/constants.js';
import { renderIconoPicker } from '../../../infra/icon-picker.js';
import { htmlAyudaTino } from '../../../ui/mini-hoja.js';
import {
  cuentasActivas,
  calcularTotalCuentas,
  composicionCuentas,
  resumenCuentas,
  calcularCostoGMF,
  detectarNudgeGMF,
  tarjetasCredito,
  pagoDeTarjeta,
  textoLlave,
  cuentasConGastoGMF,
  nombreCortoCuenta,
  cuentasArchivadas,
} from '../logic/cuentas.js';
import { ve } from '../../../infra/nivel.js';
import { tasaDelMes, tasaSabida } from '../../../infra/interes-deuda.js';
import { montosOcultos } from '../../../infra/privacidad.js';
import { guardadoEnCuenta, espacioEnPalabras } from '../../../infra/guardado-en.js';

// ── HERO: TOTAL EN CUENTAS (MC.18a, ADR 035 D1+D3+D5) ────────────

/**
 * Opacidad de los segmentos de la barra de composición, por peso
 * (mayor saldo = más opaco).
 *
 * MC-DIS.9 C4: eran [1, 0.62, 0.34] con 0,2 de la cuarta en adelante, es
 * decir contrastes de 5,74 · 3,01 · 1,77 · 1,36 contra el fondo del hero: los
 * dos últimos por debajo del umbral no textual de 3:1 (SC 1.4.11) y entre sí
 * indistinguibles (1,3:1). `composicionCuentas()` deja de devolver una entrada
 * por cuenta (como máximo tres, con el resto agrupado en "otras"), así que
 * estos tres valores cubren la barra completa.
 *
 * El piso es 0,62 y no el 0,55 que pedía el informe: medido sobre el fondo real
 * del hero, 0,55 rinde 2,65:1 y no llega al umbral que la propia corrección
 * invoca. 0,62 es el primer paso que lo alcanza. Contrastes medidos con los
 * tres valores: 5,74 · 4,22 · 3,01.
 */
const _COMPO_OPACIDAD = [1, 0.81, 0.62];

/**
 * Renderiza el hero con el total en cuentas en `#tesoreria-hero`.
 * No-op si el contenedor no existe (sección no montada).
 *
 * - Total protagonista con `calcularTotalCuentas()`; enmascarado con
 *   `SALDO_MASCARA` cuando `S.config.ocultarSaldo` es true (mismo flag
 *   que el ojo de Inicio, IN.2: un solo control de privacidad).
 * - Ojo de privacidad anclado a la esquina (posición estable, solo cambia
 *   el contenido). Sin cuentas no se pinta: no hay nada que enmascarar
 *   (misma disciplina que updSaldo() en el hero de Inicio).
 * - Barra de composición (D3): un segmento por cuenta con saldo positivo hasta
 *   el tope de `composicionCuentas()` (MC-DIS.9 C4), ancho proporcional; el
 *   resumen en texto dice lo mismo que la barra (SC 1.4.11, regla R23).
 */
export function renderHeroTesoreria() {
  const el = document.getElementById('tesoreria-hero');
  if (!el) return;

  const activas    = cuentasActivas(S.cuentas);
  const sinCuentas = activas.length === 0;
  const oculto     = montosOcultos('tesoreria');

  const label    = sinCuentas ? 'Aún no tienes cuentas' : 'Tu dinero en cuentas';
  const totalTxt = sinCuentas ? f(0)
                 : oculto     ? SALDO_MASCARA
                 :              f(calcularTotalCuentas(S.cuentas));

  const ojoHtml = sinCuentas ? '' : `
      <button class="hero-tesoreria__ojo" type="button" id="tesoreria-saldo-ojo"
              data-action="tesoreria-saldo-visibilidad"
              aria-pressed="${oculto}"
              aria-label="${oculto ? 'Mostrar tus saldos' : 'Ocultar tus saldos'}">
        <svg class="icon" aria-hidden="true"><use href="#i-eye${oculto ? '-off' : ''}"/></svg>
      </button>`;

  const compo = sinCuentas ? [] : composicionCuentas(S.cuentas);
  const compoHtml = compo.length === 0 ? '' : `
      <div class="hero-tesoreria__compo" aria-hidden="true">
        ${compo.map(() => '<div class="hero-tesoreria__compo-seg"></div>').join('')}
      </div>`;

  const resumen     = sinCuentas ? '' : resumenCuentas(S.cuentas);
  const resumenHtml = resumen
    ? `<p class="hero-tesoreria__resumen">${_esc(resumen)}</p>`
    : '';

  el.innerHTML = `
    <div class="hero-tesoreria portada">
      <svg class="decor decor--bottom-right" aria-hidden="true"><use href="#d-onda"/></svg>
      <p class="hero-tesoreria__label">${label}</p>
      <div class="cifra-y-ojo"><p class="hero-tesoreria__valor" data-cabe="tarjeta">${totalTxt}</p>${ojoHtml}</div>
      ${compoHtml}
      ${resumenHtml}
    </div>`;

  // Ancho y opacidad por peso van como propiedad JS tras el innerHTML
  // (cero style="" en el HTML generado, regla del proyecto).
  el.querySelectorAll('.hero-tesoreria__compo-seg').forEach((seg, i) => {
    seg.style.width   = `${compo[i].pct.toFixed(2)}%`;
    seg.style.opacity = String(_COMPO_OPACIDAD[i] ?? 0.62);
  });
}

// ── LISTA DE CUENTAS ─────────────────────────────────────────────

/**
 * Renderiza la lista de cuentas en `#lista-tesoreria`.
 * No-op si el contenedor no existe (sección no montada).
 *
 * MC.18b (ADR 035 D5): el ojo del hero enmascara también el saldo de cada
 * tarjeta, mismo flag `S.config.ocultarSaldo` que el total y el saldo de Inicio.
 */
/** MCD.1c (ADR 210 D5): la cuenta recién guardada, hasta salir de la sección. */
let _cuentaNueva = null;

/**
 * Marca la cuenta recién guardada (o ninguna, con `null`): va arriba de la
 * lista con fondo azul y "Nueva" bajo su saldo.
 * @param {string|null} id
 */
export function marcarCuentaNueva(id) {
  _cuentaNueva = id ?? null;
  _abierta = id ?? null;
}

// ── LAS TARJETAS DE BANCO, EN EL TELÉFONO (ADR 372) ───────────────

/** La cuenta o tarjeta que está abierta; las demás, solo su franja. null: la primera. */
let _abierta = null;

/**
 * Abre una y cierra las demás, sin volver a pintar: el foco no se pierde. La
 * abierta, al tocarla, lleva a su ficha; una cerrada se abre.
 * @param {string} [id]
 */
export function abrirTarjetaDeBanco(id = _abierta) {
  const todas = [...document.querySelectorAll('#lista-tesoreria .cuenta-card, #tesoreria-tarjetas .cuenta-card')];
  _abierta = id;
  const abierta = todas.find(t => t.dataset.id === id) ?? todas[0];
  for (const t of todas) {
    const si = t === abierta;
    const boton = t.querySelector('.list-item__detalle');
    t.classList.toggle('cuenta-card--abierta', si);
    boton.dataset.action = si ? boton.dataset.ficha : 'cuenta-abrir';
    boton.setAttribute('aria-expanded', String(si));
  }
}

/**
 * Lo que la tarjeta dice abierta: su cifra y sus datos. Un dato que falta se
 * pide ahí mismo (`pide`), con el botón que abre su pregunta.
 * @param {{ simbolo?: string, k: string, cifra: string, pct?: number|null, datos: Array<{ k: string, v: string, pide?: string }> }} d
 */
function _htmlPorDentro({ simbolo, k, cifra, pct = null, datos }) {
  const marca = simbolo ? `
      <svg class="cuenta-card__marca" aria-hidden="true"><use href="#${simbolo}"/></svg>` : '';
  const filas = datos.map(d => `
          <div class="cuenta-card__dato"><dt>${d.k}</dt><dd>${d.pide ? `<button type="button" class="cuenta-card__pide" ${d.pide}>${d.v}</button>` : d.v}</dd></div>`).join('');
  return `${marca}
      <div class="cuenta-card__cuerpo">
        <p class="cuenta-card__k">${k}</p>
        <p class="cuenta-card__cifra" data-cabe="tarjeta">${cifra}</p>${pct === null ? '' : `
        <span class="cuenta-card__barra" aria-hidden="true"><span class="cuenta-card__barra-uso" data-pct="${pct}"></span></span>`}${filas ? `
        <dl class="cuenta-card__datos">${filas}
        </dl>` : ''}
      </div>`;
}

/** El 4x1000 y la cuota de manejo de una cuenta. El efectivo no tiene ninguno. */
function _datosDeCuenta(cuenta, m) {
  const regimen = regimenGMF(cuenta).tipo;
  if (regimen === 'no-aplica') return [];
  const pide = (paso, que) => `data-action="editar-cuenta" data-id="${_esc(cuenta.id)}" data-paso="${paso}" aria-label="${_esc(`${que} de ${nombreCortoCuenta(cuenta)}`)}"`;
  const gmf = { exenta: 'Exenta', sujeta: 'Lo paga' }[regimen];
  const cuota = cuenta.cuotaManejo ? `${m(cuenta.cuotaManejo.monto)} al mes`
    : cuenta.sinCuotaManejo || esBajoMonto(cuenta) ? 'No cobra' : '';
  return [
    { k: '4x1000', v: gmf ?? '¿Es exenta?', pide: gmf ? '' : pide('gmf', 'Di si es exenta del 4x1000 la cuenta') },
    { k: 'Cuota de manejo', v: cuota || 'Agrégala', pide: cuota ? '' : pide('Cuota de manejo', 'Agrega la cuota de manejo') },
  ];
}

/** El tipo de cuenta entero, para la tarjeta abierta. */
const _LARGO = { Ahorros: 'Cuenta de ahorros', Corriente: 'Cuenta corriente' };

const _MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];

/** Lo que se paga, el cupo, el corte y la cuota de manejo; en Avanzado, también el interés. */
function _datosDeTarjeta(t, m) {
  const cupo = Number(t.cupoTotal) || 0;
  const debe = Number(t.saldoTotal) || 0;
  const pide = (paso, que) => `data-action="editar-compromiso" data-id="${_esc(t.id)}" data-paso="${paso}" aria-label="${_esc(`${que} de ${t.descripcion ?? ''}`)}"`;
  const pago = pagoDeTarjeta(t, S.gastos ?? [], hoy());
  const dia = pago ? `${Number(pago.fecha.slice(8))} de ${_MESES[Number(pago.fecha.slice(5, 7)) - 1]}` : '';
  const datos = [
    pago ? { k: `${pago.vencido ? 'Venció' : 'Paga'} el ${dia}`, v: m(pago.monto) }
      : { k: 'Este mes', v: debe > 0 ? 'Sin pago anotado' : 'Nada por pagar' },
    debe > cupo ? { k: 'Pasaste el cupo por', v: m(debe - cupo) } : { k: 'Cupo que te queda', v: m(cupo - debe) },
    t.diaCorte ? { k: 'Fecha de corte', v: `Día ${t.diaCorte}` }
      : { k: 'Fecha de corte', v: 'Agrégala', pide: pide('Fecha de corte', 'Agrega la fecha de corte') },
    t.cuotaManejo == null ? { k: 'Cuota de manejo', v: 'Agrégala', pide: pide('Cuota de manejo', 'Agrega la cuota de manejo') }
      : { k: 'Cuota de manejo', v: t.cuotaManejo > 0 ? `${m(t.cuotaManejo)} al mes` : 'No cobra' },
  ];
  if (!ve('tarjeta-detalle')) return datos;
  const tasa = tasaSabida(t);
  return [...datos,
    tasa === null ? { k: 'Interés', v: 'Agrégalo', pide: pide('Tasa de interés', 'Agrega el interés') }
      : { k: 'Interés', v: `${(tasaDelMes(tasa) * 100).toFixed(2).replace(/0$/, '').replace('.', ',')} % al mes` },
    { k: 'Cupo total', v: m(cupo) },
  ];
}

export function renderListaCuentas() {
  const el = document.getElementById('lista-tesoreria');
  if (!el) return;

  const activas = cuentasActivas(S.cuentas);
  const nueva = activas.find(c => c.id === _cuentaNueva);
  const cuentas = nueva ? [nueva, ...activas.filter(c => c !== nueva)] : activas;
  const oculto  = montosOcultos('tesoreria');
  // MCD.1a (ADR 210 D1): en el teléfono la lista cierra con "+ Agregar
  // cuenta"; en escritorio no se ve (el primario vive en la barra de arriba).
  el.innerHTML = (cuentas.length === 0
    ? (window.matchMedia?.('(max-width: 1023.98px)').matches === true ? _vacioTelefono() : _renderEmptyState())
    : cuentas.map(c => _renderCuentaItem(c, oculto, c === nueva)).join('') + `
    <button type="button" class="cuentas-mas" data-action="nueva-cuenta">${icon('plus')}Agregar cuenta</button>`)
    + _htmlEnlaceArchivadas();
  abrirTarjetaDeBanco();
}

/**
 * MEJ.2d (ADR 227 D6): al pie de la lista, cuántas cuentas archivadas hay;
 * abre la hoja que las reactiva. Sin archivadas, nada.
 * @returns {string}
 */
function _htmlEnlaceArchivadas() {
  const n = cuentasArchivadas(S.cuentas).length;
  if (n === 0) return '';
  return `
    <button type="button" class="cuentas-archivadas" data-action="cuentas-archivadas">
      ${icon('archive')}<span>${n === 1 ? '1 cuenta archivada' : `${n} cuentas archivadas`}</span>${icon('chevron-right')}
    </button>`;
}

/**
 * MEJ.2d (ADR 227 D6): la hoja de las cuentas archivadas, cada una con su
 * saldo y "Reactivar". Va en `#modal-detalle-fila`.
 * @returns {string}
 */
export function htmlCuentasArchivadas() {
  const oculto = montosOcultos('tesoreria');
  const filas = cuentasArchivadas(S.cuentas).map(c => {
    const nombre = _esc(nombreCortoCuenta(c));
    return `
        <li class="archivadas__fila">
          <span class="archivadas__logo" aria-hidden="true">${_bankAvatarHtml(c.banco, c.icono)}</span>
          <span class="archivadas__textos">
            <span class="archivadas__nombre">${nombre}</span>
            <span class="archivadas__saldo">${oculto ? SALDO_MASCARA_CUENTA : f(Number(c.saldo) || 0)}</span>
          </span>
          <button type="button" class="btn btn-secondary btn-sm" data-action="reactivar-cuenta" data-id="${_esc(c.id)}"
                  aria-label="Reactivar ${nombre}">Reactivar</button>
        </li>`;
  }).join('');
  return `
    <div class="ficha-fijo__cab">
      <div class="ficha-fijo__cab-txt">
        <h2 class="detalle-fila__titulo ficha-fijo__titulo" id="detalle-fila-titulo">Cuentas archivadas</h2>
      </div>
    </div>
    <p class="archivadas__nota">No suman a tu dinero ni salen en los formularios. Sus movimientos siguen en tu historial.</p>
    <ul class="archivadas">${filas}
    </ul>`;
}

/**
 * Etiqueta descriptiva del tipo de cuenta para la tarjeta (MC.18b): a
 * diferencia de `cuenta.tipo` (que para billeteras guarda el propio banco,
 * ej. tipo="Nequi", y para efectivo guarda "Efectivo"), esta etiqueta
 * siempre describe la CLASE de forma legible, sin duplicar el nombre que
 * ya se muestra arriba.
 *
 * MC-DIS.9 C11: para la clase efectivo devuelve '' y la tarjeta omite el
 * subtítulo. "Efectivo / Dinero en efectivo" decía lo mismo dos veces con más
 * palabras; es el caso que MC.15a resolvió para los bancos y que quedó
 * pendiente acá.
 *
 * @param {import('../../../core/state.js').Cuenta} cuenta
 * @returns {string}
 */
function _tipoLabel(cuenta) {
  const clase = bancoClase(cuenta.banco);
  if (clase === 'billetera') return 'Billetera digital';
  // ADR 135 D1: el efectivo vuelve a tener línea, pero una que dice algo.
  if (clase === 'efectivo')  return 'Lo que llevas encima';
  return cuenta.tipo || 'Cuenta';
}

/**
 * @param {import('../../../core/state.js').Cuenta} cuenta
 * @param {boolean} oculto - S.config.ocultarSaldo (MC.18b, ADR 035 D5).
 * @returns {string}
 */
function _renderCuentaItem(cuenta, oculto, nueva = false) {
  const banco = cuenta.banco;
  const tipo  = cuenta.tipo;

  // MC.15a: el form actual no ofrece un campo para escribir un nombre
  // propio, así que `nombre` sale siempre de `_autoNombre(banco, tipo)`
  // (logic/cuentas.js) y ya contiene banco + tipo ("Banco de Bogotá
  // Ahorros"). MC.18b separa la tarjeta en dos líneas (nombre arriba, tipo
  // debajo): con nombre autogenerado, el nombre se reduce al banco solo
  // ("Banco de Bogotá") y el tipo aporta la info real (`_tipoLabel()`), sin
  // repetir palabras. `normalizarCuenta()` sí respeta un nombre explícito si
  // algún día se habilita ese campo (ver sus tests): ahí el nombre completo
  // se conserva y el subtítulo vuelve a ser "banco · tipo" (informa a qué
  // cuenta real corresponde el nombre elegido).
  // MCD.1a (ADR 210 D13): un nombre igual al banco ("Bancolombia") también es
  // el del banco: la línea dice qué es, sin repetirlo ni cortarse.
  const esAutoNombre = nombreCortoCuenta(cuenta).trim().toLowerCase() === String(banco ?? '').trim().toLowerCase();
  const nombre    = _esc(esAutoNombre ? banco : cuenta.nombre);
  // ADR 135 D1: con nombre propio, qué es y de qué banco ("Ahorros ·
  // Bancolombia"), en ese orden.
  const subtitulo = esAutoNombre ? _tipoLabel(cuenta) : `${tipo} · ${banco}`;

  const saldoTxt = oculto ? SALDO_MASCARA_CUENTA : f(cuenta.saldo);

  const chips = [];
  if (cuenta.cuotaManejo) {
    chips.push({ icon: 'i-agenda', label: `Cuota ${f(cuenta.cuotaManejo.monto)} · día ${cuenta.cuotaManejo.diaCobro}` });
  }
  // GMF.1 (ADR 165): el chip dice cómo paga el 4x1000.
  const regimen = regimenGMF(cuenta);
  if (regimen.tipo === 'sujeta') {
    chips.push({ icon: 'i-percent', label: '4x1000' });
  } else if (regimen.tipo === 'exenta') {
    chips.push({ icon: 'i-percent', label: esBajoMonto(cuenta) ? 'Bajo monto' : 'Exenta 4x1000' });
  }
  // MC.19 (ADR 170 D4): el chip de la llave copia lo que muestra.
  const transferencia = _primerDatoTransferencia(cuenta, oculto);
  if (transferencia) {
    chips.push({ icon: 'i-key', label: transferencia.label, copiar: transferencia });
  }
  // MC-DIS.9 C1 (regla R19): la etiqueta viaja en `.chip__label` y no como nodo
  // de texto suelto, para que pueda truncarse con elipsis cuando el dato es
  // largo (un nodo suelto dentro del inline-flex del chip no lo acepta).
  const chipsHtml = chips.map(ch => (ch.copiar ? `
          <button type="button" class="chip chip--copiar" data-action="cuenta-llave-copiar"
                  data-cuenta-id="${_esc(cuenta.id)}" data-llave="${ch.copiar.llave}" aria-label="Copiar ${_esc(ch.copiar.nombre)}">
            <svg class="icon icon--sm" aria-hidden="true"><use href="#${ch.icon}"/></svg>
            <span class="chip__label">${ch.label}</span>
          </button>` : `
          <span class="chip">
            <svg class="icon icon--sm" aria-hidden="true"><use href="#${ch.icon}"/></svg>
            <span class="chip__label">${ch.label}</span>
          </span>`)).join('');

  // MC-DIS.9 C11: sin subtítulo (clase efectivo) el párrafo no se emite.
  const subtituloHtml = subtitulo
    ? `<p class="cuenta-card__tipo">${_esc(subtitulo)}</p>${_LARGO[subtitulo] ? `<p class="cuenta-card__largo">${_LARGO[subtitulo]}</p>` : ''}`
    : '';
  // ADR 372: en el teléfono es la tarjeta de su banco, con sus datos adentro.
  const marca = banco === 'Otro' ? null : BANCOS_CO.find(b => b.id === banco);
  const porDentro = _htmlPorDentro({
    simbolo: marca?.simbolo, k: 'Tienes', cifra: saldoTxt, datos: _datosDeCuenta(cuenta, n => (oculto ? SALDO_MASCARA_CUENTA : f(n))),
  });

  // ADR 109 (MV2.9): en móvil la tarjeta es una fila de una línea que abre la
  // hoja de detalle (ui/detalle-fila.js) con sus acciones y sus chips. En
  // escritorio el botón no se ve y la tarjeta sigue como siempre.
  return `
    <article class="cuenta-card list-item--detalle${nueva ? ' cuenta-card--nueva' : ''}" data-id="${_esc(cuenta.id)}" style="${coloresDeTarjeta(marca)}">
      <button class="list-item__detalle" type="button" data-action="cuenta-detalle" data-ficha="cuenta-detalle" data-id="${_esc(cuenta.id)}"
              aria-label="Ver detalle: ${nombre}, ${saldoTxt}${nueva ? ', nueva' : ''}"></button>
      <div class="cuenta-card__top">
        <div class="cuenta-card__icon" aria-hidden="true">${_bankAvatarHtml(cuenta.banco, cuenta.icono)}</div>
        <div class="cuenta-card__info">
          <p class="cuenta-card__nombre">${nombre}</p>
          ${subtituloHtml}
        </div>
        <span class="cuenta-card__saldo">${saldoTxt}</span>
      </div>${porDentro}
      <div class="cuenta-card__bottom">
        <div class="cuenta-card__chips">${chipsHtml}</div>
        <div class="cuenta-card__actions">
          <!-- Ficha 15 (M3): de un saldo a los movimientos que lo explican. Es
               la pregunta natural despues de mirar una cuenta, y hasta ahora
               costaba dos toques mas escribir el nombre en el buscador. Mismo
               patron de salida prefiltrada que la tarjeta de credito usa hacia
               "Por pagar" (ADR 080 D5). -->
          <button class="btn btn-ghost btn-sm"
                  data-action="cuenta-ver-movimientos"
                  data-id="${_esc(cuenta.id)}"
                  aria-label="Ver los movimientos de ${nombre}">Ver sus movimientos</button>
          <button class="btn btn-ghost btn-icon btn-sm"
                  data-action="editar-cuenta"
                  data-id="${_esc(cuenta.id)}"
                  aria-label="Editar cuenta: ${nombre}"><svg class="icon" aria-hidden="true"><use href="#i-edit"/></svg></button>
          <button class="btn btn-ghost btn-icon btn-sm"
                  data-action="archivar-cuenta"
                  data-id="${_esc(cuenta.id)}"
                  aria-label="Archivar cuenta: ${nombre}"><svg class="icon" aria-hidden="true"><use href="#i-archive"/></svg></button>
          <button class="btn btn-ghost btn-icon btn-sm cuenta-card__eliminar"
                  data-action="eliminar-cuenta"
                  data-id="${_esc(cuenta.id)}"
                  aria-label="Eliminar cuenta: ${nombre}"><svg class="icon" aria-hidden="true"><use href="#i-trash"/></svg></button>
        </div>
      </div>
    </article>`;
}

/**
 * MCD.1b (ADR 210 D6): la ficha de una cuenta es su papel. Arriba, su nombre
 * con la papelera junto a la ✕. El papel "Cuenta" (o "Efectivo"): quién, la
 * cifra "Tienes" y las filas del 4x1000, la cuota de manejo, "Para recibir"
 * (con "Copiar") y "Guardado aquí"; lo que le falta, en "Agrega si quieres".
 * Cada renglón se toca para cambiarlo: abre "Editar cuenta" en su pregunta
 * (`editar-cuenta` con `data-paso`, por `registrar-abrir`, que cierra la
 * hoja antes). Abajo, "Ver sus movimientos". Antes (ADR 135 D4), una tabla
 * con "Editar la cuenta" y "Eliminar la cuenta".
 *
 * @param {import('../../../core/state.js').Cuenta} cuenta
 * @returns {string}
 */
export function htmlDetalleCuenta(cuenta) {
  const oculto = montosOcultos('tesoreria');
  const m      = (n) => (oculto ? SALDO_MASCARA_CUENTA : f(n));
  const id     = _esc(cuenta.id);
  const banco  = cuenta.banco;
  const esAuto = nombreCortoCuenta(cuenta).trim().toLowerCase() === String(banco ?? '').trim().toLowerCase();
  const nombre = esAuto ? banco : cuenta.nombre;
  const clase  = bancoClase(banco);
  const efectivo = clase === 'efectivo';
  const queEs = efectivo ? 'Lo que llevas encima'
    : clase === 'billetera' ? 'Billetera digital'
      : cuenta.tipo === 'Ahorros' ? 'Cuenta de ahorros'
        : cuenta.tipo === 'Corriente' ? 'Cuenta corriente'
          : (cuenta.tipo || 'Cuenta');
  const sub = esAuto ? queEs : `${queEs} · ${banco}`;
  const saldo = Number(cuenta.saldo) || 0;
  const corte = (c) => `<div class="papel__corte papel__corte--${c}" aria-hidden="true"></div>`;
  const renglon = (paso, contenido, { clase: cl = 'papel__l papel__fila', etiqueta }) => `<button type="button" class="${cl}" data-dom="tesoreria"
                data-action="registrar-abrir" data-target-action="editar-cuenta" data-id="${id}" data-paso="${_esc(paso)}"
                aria-label="${_esc(etiqueta)}">${contenido}</button>`;

  // Quién: el logo, el nombre y qué es; se toca para cambiar la entidad.
  const quien = renglon('banco', `
              <span class="papel__teja-caja" aria-hidden="true"><span class="papel__teja">${_bankAvatarHtml(banco, cuenta.icono)}</span></span>
              <span class="papel__quien-txt">
                <span class="papel__l--n"><span class="papel__v">${_esc(nombre)}</span></span>
                <span class="papel__l--s"><span class="papel__v">${_esc(sub)}</span></span>
              </span>
              <svg class="icon papel__chev" aria-hidden="true"><use href="#i-chevron-right"/></svg>`,
  { clase: 'papel__quien papel__quien--toca', etiqueta: `${nombre}, ${sub}. Cambiar` });

  // La cifra: "Tienes"; con el ojo cerrado o en cero, sin su lectura.
  const cifra = oculto || saldo <= 0
    ? `<span class="papel__k-cifra">Tienes</span><span class="papel__monto">${_esc(m(saldo))}</span>`
    : htmlCifraPapel('Tienes', saldo);

  const filas = [];
  const agrega = [];
  if (!efectivo) {
    const regimen = regimenGMF(cuenta);
    const marcada = regimen.tipo === 'exenta' && !esBajoMonto(cuenta);
    const gmfRotulo = marcada ? '4x1000 · tu cuenta exenta' : '4x1000';
    const gmfValor = marcada ? `Exenta hasta ${f(TOPE_GMF_MARCADA)} al mes` : (textoRegimenGMF(cuenta, f) || 'No aplica');
    filas.push(renglon('gmf', htmlFilaPapel({ icono: 'i-percent', rotulo: gmfRotulo, valor: gmfValor, chev: true }),
      { etiqueta: `${gmfRotulo}: ${gmfValor}. Cambiar` }));

    if (cuenta.cuotaManejo) {
      const cuota = `${m(cuenta.cuotaManejo.monto)} el día ${cuenta.cuotaManejo.diaCobro}`;
      filas.push(renglon('Cuota de manejo', htmlFilaPapel({ icono: 'i-agenda', rotulo: 'Cuota de manejo', valor: cuota, chev: true }),
        { etiqueta: `Cuota de manejo: ${oculto ? 'monto oculto' : cuota}. Cambiar` }));
    } else if (cuenta.sinCuotaManejo) {
      filas.push(renglon('Cuota de manejo', htmlFilaPapel({ icono: 'i-agenda', rotulo: 'Cuota de manejo', valor: 'No te cobran', chev: true }),
        { etiqueta: 'Cuota de manejo: no te cobran. Cambiar' }));
    } else agrega.push('Cuota de manejo');

    // Para recibir: cada dato con su "Copiar" (el dato enmascarado no va en
    // el HTML: el botón lleva `data-llave` y la acción lo busca en S).
    const datos = datosParaRecibir(cuenta);
    for (const d of datos) {
      const nombreDato = nombreDatoRecibir(d.tipo);
      const texto = textoLlave(d.tipo, d.valor, { oculto });
      // El dato enmascarado (MC.19, ADR 170 D5) se ve completo al tocarlo.
      const enmascarado = texto !== textoLlave(d.tipo, d.valor, { ver: true });
      const valor = enmascarado && !oculto
        ? `<button type="button" class="papel__ver" data-action="cuenta-llave-ver" data-cuenta-id="${id}" data-llave="${d.llave}" aria-label="Ver ${_esc(nombreDato)} completo">${_esc(texto)}</button>`
        : _esc(texto);
      filas.push(`<div class="papel__l papel__fila papel__fila--quieta papel__fila--copia">
              <span class="papel__ico" aria-hidden="true"><svg class="icon" aria-hidden="true"><use href="#i-key"/></svg></span>
              <span class="papel__barra" aria-hidden="true"></span>
              <span class="papel__txt"><span class="papel__k-chico">${_esc(`Para recibir · ${nombreDato.replace(/^tu /, '')}`)}</span><span class="papel__v-fila">${valor}</span></span>
              <button type="button" class="papel__copiar" data-action="cuenta-llave-copiar" data-cuenta-id="${id}"
                      data-llave="${d.llave}" aria-label="Copiar ${_esc(nombreDato)}">Copiar</button>
            </div>`);
    }
    if (datos.length === 0) agrega.push('Datos para que te consignen');
    else if (!cuenta.datosTransferencia?.numeroCuenta) agrega.push('Número de cuenta');
  }

  // Guardado aquí (AH.9, ADR 174 D3): lo que una meta, una reserva o el
  // fondo dicen tener en esta cuenta.
  const { bolsas, fondo } = guardadoEnCuenta(cuenta.id, { metas: S.metas, apartados: S.apartados, ahorro: S.ahorro });
  // El fondo está dentro del saldo (ADR 020); metas y reservas ya salieron.
  // GUA.1 (ADR 217 D5): el espacio con el nombre de su entidad ("Bolsillo
  // «Viaje»", "en el saldo disponible").
  const guardados = [
    ...(fondo ? [{ nombre: 'Fondo de emergencia', tipo: '', donde: espacioEnPalabras(fondo.guardadoEn, cuenta), monto: fondo.monto, estado: 'está dentro de este saldo' }] : []),
    ...bolsas.map(b => ({ nombre: b.nombre, tipo: b.tipo === 'meta' ? 'Meta' : 'Reserva', donde: espacioEnPalabras(b.guardadoEn, cuenta), monto: b.monto, estado: 'ya salió de este saldo' })),
  ];
  for (const g of guardados) {
    const partes = [g.tipo, g.donde].filter(Boolean).join(' · ');
    const sub = partes ? `${partes.charAt(0).toUpperCase()}${partes.slice(1)}: ${g.estado}` : `${g.estado.charAt(0).toUpperCase()}${g.estado.slice(1)}`;
    filas.push(`<div class="papel__l papel__fila papel__fila--quieta papel__fila--guardado">${htmlFilaPapel({
      icono: 'i-ahorro', rotulo: 'Guardado aquí', valor: `${g.nombre} · ${m(g.monto)}`, sub,
    })}</div>`);
  }

  // Lo que falta, como en la ficha de la deuda. "Número de cuenta" y los
  // datos para recibir abren la misma pregunta opcional.
  const rotuloAgrega = (r) => (r === 'Datos para que te consignen' ? 'Datos para recibir' : r);
  const pasoAgrega = (r) => (r === 'Número de cuenta' ? 'Datos para que te consignen' : r);
  const agregaHtml = agrega.length === 0 ? '' : `
          ${corte('puntos')}
          <p class="papel__agrega">Agrega si quieres</p>
          <div class="papel__agregar">${agrega.map(r => renglon(pasoAgrega(r),
            `<span class="papel__mas-ico" aria-hidden="true"><svg class="icon" aria-hidden="true"><use href="#i-plus"/></svg></span><span class="papel__mas-t">${_esc(rotuloAgrega(r))}${paraQueSirve(pasoAgrega(r)) ? `<small class="papel__mas-s">${_esc(paraQueSirve(pasoAgrega(r)))}</small>` : ''}</span>`,
            { clase: 'papel__mas', etiqueta: `Agregar: ${rotuloAgrega(r)}` })).join('')}
          </div>`;

  const puente = (accion) => `data-action="registrar-abrir" data-target-action="${accion}" data-id="${id}"`;
  return `
    <div class="ficha-fijo__cab ficha-cuenta__cab" data-cuenta-id="${id}">
      <div class="ficha-fijo__cab-txt">
        <h2 class="detalle-fila__titulo ficha-fijo__titulo" id="detalle-fila-titulo">${_esc(nombre)}</h2>
      </div>
      <button type="button" class="btn btn-icon btn-ghost ficha-fijo__papelera" data-dom="tesoreria"
              ${puente('eliminar-cuenta')} aria-label="Eliminar la cuenta">${icon('trash')}</button>
    </div>
    <div class="form-papel ficha-papel" data-papel-color="azul">
      <div class="papel-zona">
        <div class="papel" aria-label="${_esc(`Tu cuenta: ${nombre}`)}">
          <div class="papel__hoja">
          ${htmlFacturaSello(efectivo ? 'Efectivo' : 'Cuenta')}
          ${corte('puntos')}
          ${quien}
          ${corte('guiones')}
          ${renglon('saldo', cifra, { clase: 'papel__l papel__cifra', etiqueta: `Tienes ${oculto ? 'un monto oculto' : f(saldo)}. Cambiar el saldo` })}${filas.length ? `
          ${corte('guiones')}
          <div class="papel__filas">${filas.join('')}
          </div>` : ''}${agregaHtml}
          </div>
        </div>
      </div>
      <div class="papel-ranura" aria-hidden="true"></div>
      <div class="papel-teclado ficha-papel__bandeja">
        <div class="ficha-papel__acciones">
          <button type="button" class="btn btn-secondary" data-dom="tesoreria" ${puente('cuenta-ver-movimientos')}>${icon('doc')}Ver sus movimientos</button>
          <button type="button" class="btn btn-ghost" data-dom="tesoreria" ${puente('archivar-cuenta')}>${icon('archive')}Archivar la cuenta</button>
        </div>
      </div>
    </div>`;
}

/**
 * MCD.1b (ADR 210 D6): lo que cambia al eliminar una cuenta, para la
 * confirmación: su saldo sale de tu dinero en cuentas y, si tiene cuota de
 * manejo, esa cuota deja de estar en tus gastos fijos.
 *
 * @param {import('../../../core/state.js').Cuenta} cuenta
 * @param {{ cuota?: number }} [opciones] `cuota`: el monto de la cuota de manejo vinculada.
 * @returns {string} HTML ya escapado (la `tarjeta` de `confirmar`).
 */
export function htmlEfectosEliminarCuenta(cuenta, { cuota = 0 } = {}) {
  const oculto = montosOcultos('tesoreria');
  const m = (n) => (oculto ? SALDO_MASCARA_CUENTA : f(n));
  const saldo = Number(cuenta.saldo) || 0;
  const efectos = [`
            <span class="confirm__efecto">
              <span class="confirm__efecto-ico" aria-hidden="true">${_bankAvatarHtml(cuenta.banco, cuenta.icono)}</span>
              <span class="confirm__efecto-t">Tu dinero en cuentas</span>
              <span class="confirm__efecto-v confirm__efecto-v--menos">${saldo > 0 ? '\u2212' : ''}${m(saldo)}</span>
            </span>`];
  if (cuota > 0) {
    efectos.push(`
            <span class="confirm__efecto">
              <span class="confirm__efecto-ico confirm__efecto-ico--peligro" aria-hidden="true">${icon('agenda')}</span>
              <span class="confirm__efecto-t">Su cuota de manejo de ${m(cuota)} deja de estar en tus gastos fijos</span>
            </span>`);
  }
  return `<span class="confirm__efectos">${efectos.join('')}
          </span>`;
}

/**
 * MEJ.2d (ADR 227 D6): lo que cambia al archivar una cuenta, para la
 * confirmación: su saldo sale de tu dinero, su cuota de manejo se apaga y lo
 * que sigue llegando o saliendo de ella se nombra para cambiarlo después.
 *
 * @param {import('../../../core/state.js').Cuenta} cuenta
 * @param {{ cuota?: number, unidos?: string[] }} [opciones]
 * @returns {string} HTML ya escapado (la `tarjeta` de `confirmar`).
 */
export function htmlEfectosArchivarCuenta(cuenta, { cuota = 0, unidos = [] } = {}) {
  const oculto = montosOcultos('tesoreria');
  const m = (n) => (oculto ? SALDO_MASCARA_CUENTA : f(n));
  const saldo = Number(cuenta.saldo) || 0;
  const efecto = (ico, texto, valor = '') => `
            <span class="confirm__efecto">
              <span class="confirm__efecto-ico" aria-hidden="true">${ico}</span>
              <span class="confirm__efecto-t">${texto}</span>${valor}
            </span>`;
  const efectos = [
    efecto(_bankAvatarHtml(cuenta.banco, cuenta.icono), 'Sale de tu dinero en cuentas',
      saldo !== 0 ? `
              <span class="confirm__efecto-v confirm__efecto-v--menos">${saldo > 0 ? '\u2212' : ''}${m(saldo)}</span>` : ''),
    efecto(icon('doc'), 'Sus movimientos se conservan'),
  ];
  if (cuota > 0) efectos.push(efecto(icon('agenda'), `Su cuota de manejo de ${m(cuota)} se apaga mientras esté archivada`));
  if (unidos.length > 0) {
    const nombres = unidos.map(_esc).join(', ');
    efectos.push(efecto(icon('alert'), `${unidos.length === 1 ? 'Sigue unido a ella' : 'Siguen unidos a ella'}: ${nombres}. Cámbialos a otra cuenta cuando puedas`));
  }
  return `<span class="confirm__efectos">${efectos.join('')}
          </span>`;
}

/**
 * Los datos para recibir de una cuenta, en orden (MC.19, ADR 170 D4): cada
 * llave y el número de cuenta. `llave` es el índice en `llaves` o 'numero':
 * es lo que viaja en `data-llave` para copiar o ver el dato sin ponerlo en el
 * HTML.
 * @param {import('../../../core/state.js').Cuenta} cuenta
 * @returns {Array<{ llave: string, tipo: string, valor: string }>}
 */
export function datosParaRecibir(cuenta) {
  const dt = cuenta?.datosTransferencia;
  if (!dt) return [];
  const llaves = (Array.isArray(dt.llaves) ? dt.llaves : [])
    .map((l, i) => ({ llave: String(i), tipo: l.tipo || 'Otro', valor: String(l.valor ?? '') }))
    .filter(l => l.valor);
  if (dt.numeroCuenta) llaves.push({ llave: 'numero', tipo: 'Número de cuenta', valor: String(dt.numeroCuenta) });
  return llaves;
}

/**
 * Cómo se nombra un dato al copiarlo: "tu llave de celular", "tu número de
 * cuenta" (ADR 170 D4: "Copiaste tu llave de celular de Nequi").
 * @param {string} tipo
 * @returns {string}
 */
export function nombreDatoRecibir(tipo) {
  if (tipo === 'Número de cuenta') return 'tu número de cuenta';
  if (tipo === 'Alfanumérica') return 'tu llave alfanumérica';
  if (tipo === 'Otro' || !tipo) return 'tu llave';
  return `tu llave de ${tipo.toLowerCase()}`;
}

/**
 * El dato del chip de la tarjeta de escritorio (MC.14, chip desde MC.18b):
 * UNO, el primero de los datos para recibir (MC-DIS.9 C1: con todos, el chip
 * se salía de la tarjeta). Desde MC.19 el chip lo copia.
 * @param {import('../../../core/state.js').Cuenta} cuenta
 * @param {boolean} oculto el ojo de Mis cuentas cerrado
 * @returns {{ label: string, llave: string, nombre: string }|null}
 */
function _primerDatoTransferencia(cuenta, oculto) {
  const d = datosParaRecibir(cuenta)[0];
  if (!d) return null;
  const etiqueta = d.tipo === 'Número de cuenta' ? 'N.°' : d.tipo;
  return {
    label: `${_esc(etiqueta)} ${_esc(textoLlave(d.tipo, d.valor, { oculto }))}`,
    llave: d.llave,
    nombre: nombreDatoRecibir(d.tipo),
  };
}


/**
 * Una llave del formulario (MC.19, ADR 170 D6): su tipo en chips y su valor,
 * con el botón para quitarla. Cada fila es su propio grupo de radios.
 * @param {{ tipo?: string, valor?: string }} [llave]
 * @returns {string}
 */
export function htmlFilaLlave({ tipo = 'Celular', valor = '' } = {}) {
  const uid = Math.random().toString(36).slice(2, 8);
  const chips = TIPOS_LLAVE.map(t => `
            <label class="chip-fecha">
              <input type="radio" class="chip-cat__radio" name="llaveTipo-${uid}" value="${_esc(t)}"${t === tipo ? ' checked' : ''} />
              ${_esc(t)}
            </label>`).join('');
  return `
        <div class="llave-fila" data-llave-fila>
          <div class="fecha-chips fecha-chips--rejilla llave-fila__tipos" role="radiogroup" aria-label="Tipo de llave">${chips}
          </div>
          <div class="llave-fila__valor">
            <label class="sr-only" for="llave-${uid}">Llave</label>
            <input data-texto="llave" id="llave-${uid}" name="llaveValor" class="input" type="text" autocomplete="off"
                   value="${_esc(valor)}" placeholder="Ej. 300 123 4567, @maria123" />
            <button type="button" class="btn btn-icon btn-ghost" data-action="cuenta-llave-quitar" aria-label="Quitar esta llave">
              <svg class="icon" aria-hidden="true"><use href="#i-trash"/></svg>
            </button>
          </div>
        </div>`;
}

/**
 * El vacío de escritorio (R51). En el teléfono va `_vacioTelefono()`.
 */
function _renderEmptyState() {
  return `
    <div class="empty-state">
      <div class="empty-state__icon">${emptyArt('cuentas')}</div>
      <p class="empty-state__title">Agrega tu primera cuenta</p>
      <p class="empty-state__desc">Bancaria, billetera digital o efectivo: verás tu saldo real en Inicio.</p>
      <button class="btn btn-primary" data-action="nueva-cuenta">+ Agregar cuenta</button>
      <p class="empty-state__tip">${icon('lightbulb')} Tip: Nequi, Daviplata y el efectivo también cuentan. Todo lo que tienes, en un solo lugar.</p>
    </div>`;
}

/** Cada tipo en el vacío del teléfono: su nombre corto y una línea. */
const _TIPOS_VACIO = {
  efectivo:  { corto: 'Efectivo', sub: 'Lo que llevas encima' },
  ahorros:   { corto: 'Ahorros', sub: 'En un banco o en Nequi' },
  corriente: { corto: 'Corriente', sub: 'Para pagos frecuentes' },
  tarjeta:   { corto: 'Tarjeta de crédito', sub: 'Dinero prestado: también aparece en Deudas' },
};

/**
 * Mis cuentas vacía en el teléfono (ORI.1c, ADR 215 D1; antes MCD.1a, ADR
 * 210 D2): Tino al lado de "Empieza por dónde tienes tu dinero" y los cuatro
 * tipos de "Agregar" en tejas de 2 x 2, cada una con su etiqueta "Tuyo" o
 * "Prestado"; tocar una abre la hoja ya en ese tipo. Va suelto, sin tarjeta:
 * las tejas son la acción. Con poco ancho (la letra grande) cada teja queda
 * en su nombre corto y la línea baja a la hoja del siguiente paso.
 *
 * Marca Mis cuentas como vista: llamarla solo bajo 1024px.
 */
function _vacioTelefono() {
  const teja = (clave) => {
    const x = _TIPOS_AGREGAR[clave];
    const v = _TIPOS_VACIO[clave];
    const dibujo = clave === 'tarjeta' ? _tarjetaDibujada('')
      : `<span class="agregar-cuenta__teja${clave === 'efectivo' ? ' agregar-cuenta__teja--efectivo' : ''}" aria-hidden="true"><svg class="icon"><use href="#${x.icono}"/></svg></span>`;
    const titulo = v.corto === x.titulo ? x.titulo
      : `<span class="vacio-cuentas__largo">${x.titulo}</span><span class="vacio-cuentas__corto">${v.corto}</span>`;
    return `
        <li>
          <button type="button" class="vacio-cuentas__tipo" data-action="cuenta-agregar-tipo" data-tipo="${clave}">
            ${dibujo}
            <span class="vacio-cuentas__titulo">${titulo}</span>
            <span class="vacio-cuentas__sub">${v.sub}</span>
            <span class="vacio-cuentas__grupo">${x.grupo === 'prestado' ? 'Prestado' : 'Tuyo'}</span>
          </button>
        </li>`;
  };
  const tejas = `
      <ul class="vacio-cuentas" aria-label="¿Qué quieres agregar?">${['efectivo', 'ahorros', 'corriente', 'tarjeta'].map(teja).join('')}
      </ul>`;
  return `
    <div class="cuentas-vacio">${htmlVacioCorto({
    lugar: 'tesoreria',
    pose: 'cuenta',
    titulo: 'Empieza por dónde tienes tu dinero',
    linea: 'Con tus cuentas, Finko sabe cuánto tienes hoy. Empieza por la que más usas.',
    suelto: true,
    pie: tejas,
  })}
    </div>`;
}


// ── TARJETAS DE CRÉDITO (MC.16c, ADR 051 D6) ──────────────────────

/**
 * Renderiza el bloque de tarjetas de crédito en `#tesoreria-tarjetas`.
 * No-op si el contenedor no existe o no hay tarjetas operables.
 *
 * Fuera del total de dinero disponible (D6, la tarjeta no es un activo), con
 * cupo usado/disponible. GAS.9d (ADR 183 D4): la tarjeta nace aquí ("Agregar
 * cuenta") y su fila abre la hoja de la tarjeta (pagar, avance, editar,
 * eliminar); la deuda se consulta en Deudas.
 */
export function renderTarjetasTC() {
  const el = document.getElementById('tesoreria-tarjetas');
  if (!el) return;

  const tarjetas = tarjetasCredito(S.compromisos);
  if (tarjetas.length === 0) {
    el.innerHTML = '';
    return;
  }

  const oculto = montosOcultos('tesoreria');

  // MCD.1a (ADR 210 D1): en el teléfono el bloque sube bajo las cuentas, con
  // "Dinero prestado: no suma" al lado del rótulo (CSS ordena la sección).
  el.innerHTML = `
    <div class="tesoreria-sec">
      <h2 class="tesoreria-lb">Tus tarjetas<span class="tesoreria-lb__largo"> de crédito</span></h2>
      <p class="tesoreria-sec__s">Dinero prestado: no suma</p>
    </div>
    ${tarjetas.map(t => _renderTarjetaTC(t, oculto)).join('')}`;
  // Cero style="" en el HTML generado: el ancho de lo usado va por JS.
  el.querySelectorAll('.cuenta-card__barra-uso[data-pct]').forEach(b => { b.style.width = `${b.dataset.pct}%`; });
  abrirTarjetaDeBanco();
}

/**
 * Reusa la anatomía de `.cuenta-card` (MC.18b): mismo componente visual que
 * el resto de la sección, sin vocabulario CSS nuevo. La diferencia es de
 * contenido, no de tarjeta: cupo como subtítulo, disponible como cifra
 * prominente, usado como chip, y la salida a "Por pagar" donde iban editar/eliminar.
 *
 * @param {import('../../../core/state.js').Compromiso} tarjeta
 * @param {boolean} oculto - S.config.ocultarSaldo (mismo flag que el resto de la sección).
 * @returns {string}
 */
function _renderTarjetaTC(tarjeta, oculto) {
  const cupoTotal   = Number(tarjeta.cupoTotal) || 0;
  const usado       = Number(tarjeta.saldoTotal) || 0;
  const disponible  = Math.max(cupoTotal - usado, 0);
  // GAS.9g (ADR 183 D4): una deuda guarda su nombre en `descripcion`; leer
  // `nombre` (MC.16c) dejaba la fila sin nombre. Y el logo de su banco, como en
  // Deudas, cuando el nombre lo dice.
  const nombre      = _esc(tarjeta.descripcion ?? tarjeta.nombre ?? '');
  const marca       = resolverMarca(tarjeta.descripcion ?? tarjeta.nombre ?? '');

  const disponibleTxt = oculto ? SALDO_MASCARA_CUENTA : f(disponible);
  const usadoTxt       = oculto ? SALDO_MASCARA_CUENTA : f(usado);
  const pctUsado       = cupoTotal > 0 ? Math.min(100, Math.round((usado / cupoTotal) * 100)) : 0;
  const logo           = marca ? tejaMarca(marca) : _bankAvatarHtml('otro');

  // ADR 372: en el teléfono, la tarjeta de su banco. "Tarjeta" ya lo dice la línea de abajo.
  const sinTarjeta = nombre.replace(/^(tarjeta\s+(?:de\s+)?(?:cr[eé]dito\s+)?(?:de\s+)?)(?=\S)(?!cr[eé]dito$|de\b)/i, '<span class="cuenta-card__sobra">$1</span>');
  const m = n => (oculto ? SALDO_MASCARA_CUENTA : f(n));
  const porDentro = _htmlPorDentro({
    simbolo: marca?.simbolo, k: usado > 0 ? 'Debes' : 'No debes nada', cifra: usadoTxt, pct: oculto ? 0 : pctUsado, datos: _datosDeTarjeta(tarjeta, m),
  });

  // ADR 109: misma fila con hoja que las cuentas; lo usado viaja como nota.
  return `
    <article class="cuenta-card list-item--detalle cuenta-card--tarjeta" data-id="${_esc(tarjeta.id)}" style="${coloresDeTarjeta(marca)}">
      <button class="list-item__detalle" type="button" data-action="compromiso-detalle" data-ficha="compromiso-detalle" data-id="${_esc(tarjeta.id)}"
              aria-label="Ver detalle: ${nombre}, debes ${usadoTxt}"></button>
      <div class="cuenta-card__top">
        <div class="cuenta-card__icon" aria-hidden="true">${logo}</div>
        <div class="cuenta-card__info">
          <p class="cuenta-card__nombre">${sinTarjeta}</p>
          <p class="cuenta-card__tipo"><span class="cuenta-card__cupo">Cupo ${f(cupoTotal)}</span><span class="cuenta-card__credito">Crédito</span></p><p class="cuenta-card__largo">Tarjeta de crédito</p>
        </div>
        <span class="cuenta-card__saldo" aria-label="Disponible ${disponibleTxt}">${disponibleTxt}</span>
        <span class="cuenta-card__debes">${usadoTxt}<span>debes</span></span>
        <span class="cuenta-card__chip" aria-hidden="true"></span>
      </div>${porDentro}
      <div class="cuenta-card__bottom">
        <div class="cuenta-card__chips">
          <span class="chip"><span class="chip__label">Usado ${usadoTxt}</span></span>
        </div>
        <div class="cuenta-card__actions">
          <!-- ADR 080 D5: el hash ya era el correcto (la lente "Por pagar" es
               #compromisos desde el ADR 069 D1), lo que mentía era el rótulo.
               Y no basta con renombrarlo: la tarjeta habla de UNA deuda, así
               que la salida llega con el chip "Deudas" puesto y esa deuda a la
               vista. Botón y no enlace, porque además de navegar fija un
               filtro: mismo criterio que los chips de la casa de Ahorro. -->
          <button type="button" class="btn btn-ghost btn-sm"
                  data-action="tc-ver-en-por-pagar" data-id="${_esc(tarjeta.id)}">
            Ver la deuda
          </button>
        </div>
      </div>
    </article>`;
}

// ── FORMULARIO DEL MODAL ─────────────────────────────────────────

/**
 * MCD.1c (ADR 210 D4): el papel de la cuenta (oculto: en el teléfono lo arma
 * `ui/preguntas.js`; escritorio no lo usa). El sello dice qué se agrega
 * ("Efectivo", "Cuenta de ahorros"); quién, la cifra "Tienes hoy" y el
 * 4x1000. Sus renglones los pinta `_pintarPapelCuenta` (acciones).
 * @returns {string} HTML.
 */
function _htmlPapelCuenta() {
  const corte = (clase) => `<div class="papel__corte papel__corte--${clase}" aria-hidden="true"></div>`;
  return `
      <div class="papel" data-papel-hoja hidden>
        <div class="papel__hoja">
        ${htmlFacturaSello('Cuenta')}
        ${corte('puntos')}
        <div class="papel__quien">
          <span class="papel__teja-caja" id="cuenta-papel-teja" aria-hidden="true" data-papel-tira-teja></span>
          <div class="papel__quien-txt">
            <button type="button" class="papel__l papel__l--n" id="cuenta-papel-banco" data-preguntas-ir="banco" data-papel-de="banco" data-papel-falta="dónde está" data-papel-tira-t></button>
            <button type="button" class="papel__l papel__l--s" id="cuenta-papel-tipo" data-preguntas-ir="banco" data-papel-de="banco tipo"></button>
          </div>
        </div>
        ${corte('guiones')}
        <button type="button" class="papel__l papel__cifra" id="cuenta-papel-saldo" data-preguntas-ir="saldo" data-papel-de="saldo" data-papel-falta="cuánto tienes" data-papel-cifra></button>
        ${corte('guiones')}
        <button type="button" class="papel__l papel__fila" id="cuenta-papel-gmf" data-preguntas-ir="gmf" data-papel-de="gmf" data-papel-falta="si está exenta del 4x1000"></button>
        <button type="button" class="papel__l papel__fila" id="cuenta-papel-cuota" data-preguntas-ir="cuota" data-papel-de="cuota cuotaDia"></button>
        <button type="button" class="papel__l papel__fila" id="cuenta-papel-llaves" data-preguntas-ir="llaves" data-papel-de="llaves"></button>
        <div class="papel__extra" data-papel-extra></div>
        </div>
      </div>`;
}

/**
 * Devuelve el HTML del formulario de nueva cuenta para inyectar en `#modal-cuenta-body`.
 * La función es pura: no toca el DOM.
 *
 * @returns {string}
 */
export function renderFormCuenta() {
  const bancoItems = BANCOS_CO.map(b => `
    <li role="option"
        class="bank-picker__item"
        data-value="${_esc(b.id)}"
        aria-selected="false"
        tabindex="-1">
      ${_bankAvatarHtml(b.id)}
      <span>${_esc(b.id)}</span>
    </li>`).join('');

  return `
    <form id="form-cuenta" novalidate data-preguntas="Nueva cuenta" data-resumen-titulo="Así queda tu cuenta"
          data-papel data-papel-color="azul" data-papel-vacio="Tu cuenta" data-resumen-opcionales="Cuota de manejo|Datos para que te consignen">
      ${_htmlPapelCuenta()}
      ${htmlAyudaTino({
        id: 'cuenta-4x1000-ayuda',
        titulo: 'El 4x1000',
        texto: `Es el impuesto de $4 por cada $1.000 que sacas o le envías a otra persona. Entre cuentas a tu nombre no se paga. Puedes inscribir en tu banco una sola cuenta como exenta, entre todos tus bancos; casi siempre es la de nómina. Esa no paga 4x1000 hasta ${f(TOPE_GMF_MARCADA)} al mes. Las demás pagan en cada retiro.`,
      })}
      ${htmlAyudaTino({
        id: 'cuenta-cuota-ayuda',
        titulo: 'La cuota de manejo',
        texto: 'Lo que el banco te descuenta cada mes por tener la cuenta. Queda en tus gastos fijos y en el Calendario.',
      })}
      <div data-pregunta="¿Dónde tienes este dinero?" data-pregunta-id="banco" data-resumen="Banco o billetera"
           data-ayuda="Tu banco, tu billetera o el efectivo." data-falta="Elige el banco o la billetera.">
      <div class="form-group">
        <label id="label-banco" class="label">Banco o billetera</label>
        <div class="bank-picker"
             role="combobox"
             aria-expanded="false"
             aria-haspopup="listbox"
             aria-labelledby="label-banco">
          <button type="button"
                  class="bank-picker__trigger"
                  aria-controls="banco-list"
                  aria-expanded="false">
            <span class="bank-picker__display" data-resumen-valor>
              <span class="bank-picker__placeholder">Seleccionar…</span>
            </span>
            <span class="bank-picker__chevron" aria-hidden="true">
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                <path d="M4 6l4 4 4-4" stroke="currentColor" stroke-width="1.5"
                      stroke-linecap="round" stroke-linejoin="round"/>
              </svg>
            </span>
          </button>
          <input type="hidden" name="banco" value="" required />
          <ul class="bank-picker__list"
              id="banco-list"
              role="listbox"
              aria-label="Banco o billetera"
              tabindex="-1"
              hidden>
            ${bancoItems}
          </ul>
        </div>
      </div>

      <div class="form-group" id="form-group-icono" hidden>
        ${renderIconoPicker(ICONOS_CATEGORIA_PERSONALIZADA, { id: 'cuenta-icono', label: 'Ícono' })}
      </div>

      </div>

      <div class="form-group" id="cuenta-entidad-grupo" data-pregunta="¿Cómo se llama tu entidad?" data-pregunta-id="entidad" data-letras
           data-resumen="Entidad" data-ayuda="Una cooperativa, un fondo o un banco que no está en la lista." data-falta="Escribe el nombre de tu entidad." hidden>
        <label for="cuenta-entidad-nombre" class="label">Nombre de la entidad</label>
        <input id="cuenta-entidad-nombre" name="nombre" data-agregar-nombre data-texto="entidad" class="input" type="text" autocomplete="off" placeholder="Ej. Cooperativa Confiar" required disabled />
      </div>

      <div class="form-group" id="form-group-tipo" data-pregunta="¿Qué tipo de cuenta es?" data-pregunta-id="tipo"
           data-resumen="Tipo" data-falta="Elige el tipo de cuenta." hidden>
        <label for="cuenta-tipo" class="label">Tipo de cuenta</label>
        <select id="cuenta-tipo" name="tipo" class="input" required aria-required="true">
          <option value="">Seleccionar…</option>
        </select>
      </div>
      <div class="form-group" data-pregunta="¿Cuánto tienes hoy en esta cuenta?" data-pregunta-id="saldo" data-resumen="Saldo"
           data-ayuda="Míralo en la app de tu banco. Si está en cero, sigue.">
        <label for="cuenta-saldo" class="label">Saldo actual</label>
        <input id="cuenta-saldo" name="saldo" class="input" type="text" inputmode="numeric" data-miles autocomplete="off" placeholder="0" value="0" />
      </div>

      <div class="form-group" id="form-group-4x1000" data-pregunta="¿Esta cuenta está exenta del 4x1000 (GMF)?" data-pregunta-id="gmf" data-ayuda-tino="cuenta-4x1000-ayuda"
           data-resumen="4x1000" data-falta="Dinos si esta cuenta está exenta del 4x1000."
           data-ayuda="Es la que inscribiste en tu banco, casi siempre la de nómina. Solo puede haber una." hidden>
        <span class="label" id="cuenta-4x1000-label">¿Esta cuenta está exenta del 4x1000 (GMF)?</span>
        <div class="chips-cat chips-cat--2col" role="radiogroup" aria-labelledby="cuenta-4x1000-label">
          <label class="chip-cat cuenta-op">
            <input type="radio" name="exenta4x1000" value="si" class="chip-cat__radio" required />
            <span class="cuenta-op__ico" aria-hidden="true">${icon('check-circle')}</span>
            <span class="chip-cat__label">Sí, está exenta<span class="cuenta-op__sub">No paga 4x1000 hasta ${f(TOPE_GMF_MARCADA)} al mes</span></span>
            <span class="cuenta-op__chev" aria-hidden="true">${icon('chevron-right')}</span>
          </label>
          <label class="chip-cat cuenta-op">
            <input type="radio" name="exenta4x1000" value="no" class="chip-cat__radio" />
            <span class="cuenta-op__ico cuenta-op__ico--gris" aria-hidden="true">${icon('percent')}</span>
            <span class="chip-cat__label">No está exenta<span class="cuenta-op__sub">Paga 4x1000 en cada retiro</span></span>
            <span class="cuenta-op__chev" aria-hidden="true">${icon('chevron-right')}</span>
          </label>
        </div>
        <p class="form-hint" id="cuenta-4x1000-hint">${AYUDA_GMF_EXENTA}</p>
      </div>

      <!-- MCD.1d (ADR 210 D3): en el papel, "Agrega si quieres" abre la cuota
           en dos preguntas (cuánto, con el teclado de Finko, y qué día) y los
           datos para recibir en la suya; tocarlo prende su interruptor. En
           escritorio, el interruptor y sus campos de siempre. -->
      <div data-opcional="Cuota de manejo" data-opcional-abre="cuota cuotaDia" id="cuenta-cuota-opcional">
      <span hidden data-resumen-valor></span>
      <input type="hidden" name="sinCuotaManejo" value="" />
      <div class="form-group form-group--checkbox">
        <label class="checkbox-row">
          <input type="checkbox"
                 id="cuenta-cuota-toggle"
                 name="cuotaManejoActiva"
                 data-cuota-toggle />
          <span>Esta cuenta cobra cuota de manejo mensual</span>
        </label>
        <p class="form-hint form-hint--muted" id="cuenta-cuota-hint">
          ¿Seguro que esta cuenta no cobra cuota de manejo, seguros u otros costos periódicos?
        </p>
      </div>
      </div>

      <fieldset id="cuenta-cuota-fieldset" class="cuota-fieldset" hidden>
        <div class="form-group" data-pregunta="¿Cuánto te cobran de cuota de manejo?" data-pregunta-id="cuota" data-resumen="Cuota de manejo" data-ayuda-tino="cuenta-cuota-ayuda"
             data-ayuda="Lo que el banco te descuenta cada mes por tener la cuenta." data-falta="Escribe cuánto te cobran de cuota de manejo."
             data-saltar="No me cobran" data-saltar-quita="#cuenta-cuota-toggle" hidden>
          <label for="cuenta-cuota-monto" class="label">
            Monto de la cuota
          </label>
          <input id="cuenta-cuota-monto"
                 name="cuotaManejoMonto"
                 class="input"
                 type="text" inputmode="numeric" data-miles autocomplete="off"
                 placeholder="Ej. 15000" required />
        </div>
        <div class="form-group" data-pregunta="¿Qué día te la cobran?" data-pregunta-id="cuotaDia" data-control="dia" data-resumen=""
             data-ayuda="Queda en tus gastos fijos y en el Calendario." data-falta="Elige el día en que te la cobran." hidden>
          <label for="cuenta-cuota-dia" class="label">Día de cobro</label>
          <input id="cuenta-cuota-dia"
                 name="cuotaManejoDia"
                 class="input"
                 type="number"
                 min="1" max="31" step="1"
                 placeholder="Ej. 15" required />
        </div>
        <p class="form-hint form-hint--muted cuota-fieldset__nota">
          Finko crea un gasto fijo mensual con este monto y día. Lo verás en Por pagar y en tu Calendario.
        </p>
      </fieldset>

      <div data-opcional="Datos para que te consignen" data-opcional-abre="llaves" id="cuenta-transferencia-opcional">
      <span hidden data-resumen-valor></span>
      <div class="form-group form-group--checkbox" id="form-group-transferencia">
        <label class="checkbox-row">
          <input type="checkbox"
                 id="cuenta-transferencia-toggle"
                 name="transferenciaActiva"
                 data-transferencia-toggle />
          <span>Guardar los datos que compartes cuando alguien te va a consignar</span>
        </label>
      </div>
      </div>

      <fieldset id="cuenta-transferencia-fieldset" class="cuota-fieldset" hidden>
        <div class="cuenta-recibir" data-pregunta="¿Qué llave de Bre‑B compartes?" data-pregunta-id="llaves" data-resumen="Para recibir" data-no-avanza
             data-ayuda="Finko solo la guarda para que la copies rápido. No hace transferencias ni pide claves."
             data-saltar="Quitar estos datos" data-saltar-quita="#cuenta-transferencia-toggle" hidden>
        <span hidden data-resumen-valor id="cuenta-recibir-resumen"></span>
        <div class="form-group llaves" id="cuenta-llaves" data-no-avanza>
          <span class="label" id="cuenta-llaves-label">Tus llaves de Bre-B <span class="form-optional">Opcional</span></span>
          <div class="llaves__lista" data-llaves-lista>${htmlFilaLlave()}
          </div>
          <div class="cuenta-recibir__mas">
            <button type="button" class="btn btn-ghost llaves__agregar" data-action="cuenta-llave-agregar" data-max="${MAX_LLAVES_CUENTA}">
              <svg class="icon" aria-hidden="true"><use href="#i-plus"/></svg><span class="llaves__agregar-esc">Agregar otra llave</span><span class="llaves__agregar-tel">Otra llave</span>
            </button>
            <button type="button" class="btn btn-ghost cuenta-recibir__numero-mas" data-action="cuenta-numero-mostrar">
              <svg class="icon" aria-hidden="true"><use href="#i-plus"/></svg>N.° de cuenta
            </button>
          </div>
        </div>
        <div class="form-group cuenta-recibir__numero" id="cuenta-numero-grupo">
          <label for="cuenta-numero" class="label">
            Número de cuenta <span class="form-optional">Opcional</span>
          </label>
          <input data-texto="identificador" id="cuenta-numero"
                 name="numeroCuenta"
                 class="input"
                 type="text"
                 autocomplete="off"
                 placeholder="Ej. 1234567890" />
        </div>
        <p class="form-hint form-hint--muted cuota-fieldset__nota">
          Finko solo guarda estos datos como referencia para que los consultes rápido. No ejecuta transferencias ni pide contraseñas o claves.
        </p>
        </div>
      </fieldset>
      </div>

      <div class="modal__footer modal__footer--principal">
        <button type="button" class="btn btn-ghost" data-action="modal-close">
          Cancelar
        </button>
        <button type="submit" class="btn btn-primary">${icon('check-circle')}Guardar cuenta</button>
      </div>
    </form>`;
}

// ── INDICADOR GMF (K.1, tarjeta insight desde MC.18c) ─────────────

/**
 * Renderiza la tarjeta insight de costo del GMF en `#tesoreria-gmf`.
 * Muestra el costo estimado del 4x1000 para el mes actual basado en
 * los gastos registrados desde cuentas con GMF. No-op si el contenedor
 * no existe o si no hay costo que reportar este mes.
 *
 * VIS.1a (ADR 168 D2): la pregunta de la cuenta marcada va aparte, en
 * `#tesoreria-gmf-marcada`, bajo las cuentas: pide algo, no es informativa.
 */
export function renderGMFIndicador() {
  const pregunta = document.getElementById('tesoreria-gmf-marcada');
  if (pregunta) pregunta.innerHTML = _renderPreguntaMarcada();
  const el = document.getElementById('tesoreria-gmf');
  if (!el) return;

  const fechaHoy = hoy();
  const anio = Number(fechaHoy.slice(0, 4));
  const mes  = Number(fechaHoy.slice(5, 7));

  const gmfData = calcularCostoGMF(S.gastos, S.cuentas, anio, mes);
  const nudge   = detectarNudgeGMF(gmfData);

  el.innerHTML = nudge ? _renderGMFInsight({ ...nudge, cuentasIds: cuentasConGastoGMF(S.gastos, S.cuentas, anio, mes) }) : '';
}

/**
 * GMF.1 (ADR 165): si ninguna cuenta es la marcada y alguna puede serlo sin
 * haberlo dicho (las de antes de GMF.1), Finko lo pregunta acá con la salida
 * a esa cuenta. Mientras tanto no cobra el 4x1000 en ella.
 * @returns {string}
 */
function _renderPreguntaMarcada() {
  const activas = cuentasActivas(S.cuentas);
  if (activas.some(c => c.exenta4x1000 === true)) return '';
  const pendiente = activas.find(c => regimenGMF(c).tipo === 'sin-definir');
  if (!pendiente) return '';
  return `
    <div class="gmf-insight gmf-insight--pregunta">
      <span class="gmf-insight__icon" aria-hidden="true">
        <svg class="icon" aria-hidden="true"><use href="#i-percent"/></svg>
      </span>
      <div class="gmf-insight__body">
        <p class="gmf-insight__title">¿Cuál de tus cuentas está exenta del 4x1000?</p>
        <p class="gmf-insight__desc">Dínoslo para descontar el 4x1000 como tu banco: la exenta no lo paga hasta ${f(TOPE_GMF_MARCADA)} al mes.</p>
        <button type="button" class="btn btn-secondary btn-sm" data-action="editar-cuenta" data-id="${_esc(pendiente.id)}">Revisar ${_esc(pendiente.nombre)}</button>
      </div>
    </div>`;
}

/**
 * MC.18c (ADR 035 D4): antes nudge suelto (`.nudge nudge-info`), ahora
 * tarjeta insight compacta con tinte tesorería, pegada bajo la lista de
 * cuentas que generan el gravamen. Copy y cálculo sin cambios.
 *
 * MC-DIS.9 C10 (regla R24): sin `role="status"`. Es una tarjeta informativa
 * estable, no la respuesta a una acción, y `renderGMFIndicador()` corre en cada
 * `state:change` de la sección: registrar un gasto o guardar un ingreso hacía
 * que el lector de pantalla la volviera a anunciar con la cifra sin cambiar.
 *
 * @param {{ icono: string, nivel: string, cantidadCuentasGMF: number,
 *           gastosGravados: number, costoGMF: number }} nudge
 * @returns {string}
 */
function _renderGMFInsight(nudge) {
  // MCD.1a (ADR 210 D1): de qué cuenta salieron, por su nombre ("desde
  // Davivienda", "desde Davivienda y Nequi"); con tres o más, cuántas. La
  // frase de la nómina y la AFC se va: la marcada ya lo resuelve (ADR 165).
  const nombres = (nudge.cuentasIds ?? [])
    .map(id => (S.cuentas ?? []).find(c => c.id === id))
    .filter(Boolean)
    .map(c => nombreCortoCuenta(c));
  const desde = nombres.length === 1 ? nombres[0]
    : nombres.length === 2 ? `${nombres[0]} y ${nombres[1]}`
    : `${nudge.cantidadCuentasGMF} cuentas`;
  // El ojo de la sección tapa también lo que dice de tus gastos.
  const m = (n) => (montosOcultos('tesoreria') ? SALDO_MASCARA_CUENTA : f(n));
  return `
    <div class="gmf-insight">
      <span class="gmf-insight__icon" aria-hidden="true">
        <svg class="icon" aria-hidden="true"><use href="#i-percent"/></svg>
      </span>
      <div class="gmf-insight__body">
        <p class="gmf-insight__title">4x1000 estimado este mes: ${m(nudge.costoGMF)}</p>
        <p class="gmf-insight__desc">Por ${m(nudge.gastosGravados)} en gastos desde ${_esc(desde)}.</p>
      </div>
    </div>`;
}

// ── HELPERS ──────────────────────────────────────────────────────

/**
 * Devuelve el HTML de la teja de marca del banco (glifo oficial o iniciales
 * sobre el color corporativo, ADR 025). Si el banco no se encuentra en
 * BANCOS_CO, devuelve una teja generica con "?" y color gris.
 *
 * @param {string} bancoId - valor guardado en cuenta.banco.
 * @param {string|null} [icono] - `cuenta.icono` elegido para el banco "Otro" (CAT.2e).
 * @returns {string} HTML span de la teja.
 */
function _bankAvatarHtml(bancoId, icono = null) {
  return bancoAvatar(bancoId, icono);
}

// ── AGREGAR CUENTA EN EL TELÉFONO (GAS.8h, ADR 182 D8) ────────────

/** Los tipos del primer paso, en dos grupos. */
const _TIPOS_AGREGAR = {
  efectivo:  { titulo: 'Efectivo', sub: 'Billetes y monedas que llevas contigo', nota: 'Solo te preguntamos cuánto tienes', icono: 'c-billete', grupo: 'tuyo' },
  ahorros:   { titulo: 'Cuenta de ahorros', sub: 'En un banco o en una billetera como Nequi', icono: 'i-ahorro', grupo: 'tuyo' },
  corriente: { titulo: 'Cuenta corriente', sub: 'Para pagos frecuentes; suele tener chequera', icono: 'i-cuentas', grupo: 'tuyo' },
  tarjeta:   { titulo: 'Tarjeta de crédito', sub: 'Un cupo que usas y pagas después', nota: 'También aparece en Deudas', notaIcono: 'deudas', grupo: 'prestado' },
};

/**
 * MEJ.2a (ADR 227 D1): el dinero que entra, en la misma hoja. Cada fila
 * cierra la hoja y abre el formulario de siempre (`registrar-abrir`): el
 * ingreso de hoy se cuenta en "¿Qué anotamos?" (ADR 282 D2) y el que se
 * repite es la fuente fija.
 */
const _INGRESOS_AGREGAR = [
  { accion: 'dictar-abrir', datos: 'data-contexto="ingreso" data-a-mano="nuevo-ingreso-puntual"', titulo: 'Un ingreso', sub: 'Dinero que te llegó: una venta, un pago, un regalo', icono: 'i-saldo' },
  { accion: 'nuevo-ingreso', titulo: 'Un ingreso que se repite', sub: 'Como tu sueldo o un arriendo que te pagan', icono: 'i-recurring' },
];

/**
 * Los tipos de "¿Qué quieres agregar?" en sus dos grupos (ADR 182 D8). MCD.1a
 * (ADR 210 D3): cada uno con su nota ("Solo te preguntamos cuánto tienes",
 * "También aparece en Deudas"). Los usa la hoja "Agregar"; el vacío de la
 * sección los pone en tejas (ORI.1c). `subtitulos` pone la frase de cada
 * grupo. `conIngresos` suma el tercero, "Dinero que entra" (MEJ.2a).
 *
 * @param {{ subtitulos?: boolean, conIngresos?: boolean }} [opciones]
 * @returns {string}
 */
function _htmlTiposAgregar({ subtitulos = false, conIngresos = false } = {}) {
  const fila = (clave) => {
    const x = _TIPOS_AGREGAR[clave];
    const teja = clave === 'tarjeta' ? _tarjetaDibujada('')
      : `<span class="agregar-cuenta__teja${clave === 'efectivo' ? ' agregar-cuenta__teja--efectivo' : ''}" aria-hidden="true"><svg class="icon"><use href="#${x.icono}"/></svg></span>`;
    const nota = x.nota ? `<span class="agregar-cuenta__nota-tipo">${x.notaIcono ? icon(x.notaIcono, 'icon icon--sm') : ''}${x.nota}</span>` : '';
    return `
          <li>
            <button type="button" class="agregar-cuenta__tipo${clave === 'tarjeta' ? ' agregar-cuenta__tipo--prestado' : ''}" data-action="cuenta-agregar-tipo" data-tipo="${clave}">
              ${teja}
              <span class="agregar-cuenta__textos">
                <span class="agregar-cuenta__titulo">${x.titulo}</span>
                <span class="agregar-cuenta__sub">${x.sub}</span>${nota}
              </span>
              ${icon('chevron-right')}
            </button>
          </li>`;
  };
  return `
      <section class="agregar-cuenta__grupo" aria-labelledby="agregar-tuyo">
        <p class="agregar-cuenta__grupo-t" id="agregar-tuyo">Dinero tuyo</p>${subtitulos ? `
        <p class="agregar-cuenta__grupo-s">Lo que tienes guardado o a la mano.</p>` : ''}
        <ul class="agregar-cuenta__lista">${['efectivo', 'ahorros', 'corriente'].map(fila).join('')}</ul>
      </section>
      <section class="agregar-cuenta__grupo" aria-labelledby="agregar-prestado">
        <p class="agregar-cuenta__grupo-t" id="agregar-prestado">Dinero prestado</p>${subtitulos ? `
        <p class="agregar-cuenta__grupo-s">El banco te presta y tú le pagas después.</p>` : ''}
        <ul class="agregar-cuenta__lista agregar-cuenta__lista--sola">${fila('tarjeta')}</ul>
      </section>${conIngresos ? _htmlIngresosAgregar(subtitulos) : ''}`;
}

/** El grupo "Dinero que entra" de la hoja (MEJ.2a, ADR 227 D1). */
function _htmlIngresosAgregar(subtitulos) {
  const fila = (x) => `
          <li>
            <button type="button" class="agregar-cuenta__tipo" data-action="registrar-abrir" data-target-action="${x.accion}"${x.datos ? ` ${x.datos}` : ''}>
              <span class="agregar-cuenta__teja agregar-cuenta__teja--ingreso" aria-hidden="true"><svg class="icon"><use href="#${x.icono}"/></svg></span>
              <span class="agregar-cuenta__textos">
                <span class="agregar-cuenta__titulo">${x.titulo}</span>
                <span class="agregar-cuenta__sub">${x.sub}</span>
              </span>
              ${icon('chevron-right')}
            </button>
          </li>`;
  return `
      <section class="agregar-cuenta__grupo" aria-labelledby="agregar-entra">
        <p class="agregar-cuenta__grupo-t" id="agregar-entra">Dinero que entra</p>${subtitulos ? `
        <p class="agregar-cuenta__grupo-s">Lo que recibes y entra a tus cuentas.</p>` : ''}
        <ul class="agregar-cuenta__lista">${_INGRESOS_AGREGAR.map(fila).join('')}</ul>
      </section>`;
}

/**
 * GUI.6c (ADR 219 D8): cuántos pasos tiene "Agregar cuenta" contando los de
 * la hoja (qué agregas y dónde está) y los del formulario que siguen (cuánto
 * tienes y el 4x1000). El efectivo descuenta la entidad y el 4x1000; "¿No
 * está tu entidad?" suma su nombre (el formulario lo cuenta solo).
 */
const _PASOS_AGREGAR = 4;
/** La tarjeta: qué y qué banco, y en su deuda el cupo, cuánto debes, la cuota y el día. */
const _PASOS_TARJETA = 6;

/**
 * La fila de paso del motor de preguntas (GUI.1) en la hoja: "Anterior",
 * "N de M" y sus segmentos, la misma que sigue en el formulario.
 * @param {number} n
 * @param {number} total
 * @param {boolean} [atras]
 * @returns {string}
 */
function _filaPasoAgregar(n, total, atras = false) {
  const segs = Array.from({ length: total }, (_, j) => `<span class="preg__seg${j < n - 1 ? ' preg__seg--hecho' : j === n - 1 ? ' preg__seg--on' : ''}"></span>`).join('');
  return `
      <div class="preg__paso agregar-cuenta__paso">${atras ? `
        <button type="button" class="preg__anterior" data-action="cuenta-agregar-atras" aria-label="Volver a la pregunta anterior">${icon('chevron-right')}</button>` : ''}
        <p class="preg__paso-t">${n} de ${total}</p>
        <span class="preg__segs" aria-hidden="true">${segs}</span>
      </div>`;
}

/** Nombres cortos para la grilla de entidades. */
const _NOMBRE_CORTO = { 'BBVA Colombia': 'BBVA', 'Banco AV Villas': 'AV Villas' };

/** La tarjeta dibujada, con el logo del banco si ya se eligió. */
function _tarjetaDibujada(banco, { grande = false } = {}) {
  const logo = banco ? `<span class="agregar-cuenta__tarjeta-logo">${_bankAvatarHtml(banco)}</span>` : '';
  if (!grande) {
    return `<span class="agregar-cuenta__tarjeta-mini" aria-hidden="true"><span class="agregar-cuenta__tarjeta-chip"></span><span class="agregar-cuenta__tarjeta-raya"></span></span>`;
  }
  return `
      <div class="agregar-cuenta__tarjeta" aria-hidden="true">
        <span class="agregar-cuenta__tarjeta-rotulo">Tarjeta de crédito</span>${logo}
        <span class="agregar-cuenta__tarjeta-chip"></span>
        <span class="agregar-cuenta__tarjeta-pie">
          <span class="agregar-cuenta__tarjeta-banco">${banco ? _esc(_NOMBRE_CORTO[banco] ?? banco) : 'Tu banco'}</span>
          <span class="agregar-cuenta__tarjeta-cupo">Cupo · lo defines después</span>
        </span>
      </div>`;
}

/** Una entidad de la grilla: su logo y su nombre. */
function _entidadAgregar(b, elegido) {
  const on = b.id === elegido;
  return `
          <button type="button" class="agregar-cuenta__entidad${on ? ' agregar-cuenta__entidad--on' : ''}" data-action="cuenta-agregar-entidad"
                  data-banco="${_esc(b.id)}" data-buscar="${_esc(`${b.id} ${(b.aliases ?? []).join(' ')}`.toLowerCase())}" aria-pressed="${on}">
            <span class="agregar-cuenta__logo">${_bankAvatarHtml(b.id)}${on ? `<span class="agregar-cuenta__check" aria-hidden="true">${icon('check')}</span>` : ''}</span>
            <span class="agregar-cuenta__entidad-nombre">${_esc(_NOMBRE_CORTO[b.id] ?? b.id)}</span>
          </button>`;
}

/**
 * La hoja "Agregar cuenta" del teléfono (ADR 182 D8): el paso 1 pregunta
 * qué se agrega en dos grupos (Dinero tuyo y Dinero prestado); el paso 2,
 * en qué banco o billetera (con buscador) o, en la tarjeta, qué banco la
 * dio, con la tarjeta dibujada. El paso 3 son los datos de siempre: el
 * formulario de la cuenta (o el de la deuda, en la tarjeta). GUI.6c (ADR
 * 219 D8): los dos pasos llevan la fila de paso del formulario, que sigue
 * contando desde ellos; "¿No está tu entidad?" abre en el formulario la
 * pregunta de su nombre, con las letras de Finko.
 *
 * MEJ.2b (ADR 227 D3): `nomina` es la cuenta donde te pagan, elegida al
 * empezar; el segundo paso la nombra así.
 *
 * @param {{ tipo?: string, banco?: string, nomina?: boolean }} [estado]
 * @returns {string}
 */
export function htmlAgregarCuenta({ tipo = '', banco = '', nomina = false } = {}) {
  const t = _TIPOS_AGREGAR[tipo];
  // MCD.1c (ADR 210 D3): sin "Paso 1 de 3"; en el segundo paso queda la
  // pastilla de qué dinero es.
  const cabeza = (paso, pastilla = '') => (pastilla ? `
      <div class="agregar-cuenta__cabeza"><p class="agregar-cuenta__grupo-de">${pastilla}</p></div>` : '');

  if (!t) {
    const primera = !(S.cuentas ?? []).some(c => c.activa !== false);
    const tino = primera ? `
      <p class="agregar-cuenta__primera">${htmlTinoSol('saluda', { tamano: 48, clase: 'agregar-cuenta__tino' })}<span>¿Es tu primera cuenta? Empieza por la que usas más, como la de tu sueldo.</span></p>` : '';
    return `
    <div class="agregar-cuenta" data-paso="1">${_filaPasoAgregar(1, _PASOS_AGREGAR)}
      ${cabeza(1)}
      <h3 class="limite-pasos__pregunta">¿Qué quieres agregar?</h3>${_htmlTiposAgregar({ subtitulos: true, conIngresos: !primera })}${tino}
    </div>`;
  }

  const prestado = t.grupo === 'prestado';
  const pastilla = ` <span class="agregar-cuenta__pastilla agregar-cuenta__pastilla--${t.grupo}">${prestado ? 'Dinero prestado' : 'Dinero tuyo'}</span>`;
  const bancos = BANCOS_CO.filter(b => b.clase === 'banco');
  const billeteras = BANCOS_CO.filter(b => b.clase === 'billetera');

  if (prestado) {
    const opciones = [...bancos, ...billeteras.filter(b => b.id === 'Nubank')];
    const nombre = banco ? _esc(_NOMBRE_CORTO[banco] ?? banco) : '';
    return `
    <div class="agregar-cuenta" data-paso="2" data-tipo="tarjeta">${_filaPasoAgregar(2, _PASOS_TARJETA, true)}
      <div class="agregar-cuenta__titulo-fila"><p class="agregar-cuenta__nombre">${t.titulo}</p></div>
      ${cabeza(2, pastilla)}
      ${_tarjetaDibujada(banco, { grande: true })}
      <h3 class="limite-pasos__pregunta">¿Qué banco te dio la tarjeta?</h3>
      <div class="agregar-cuenta__grilla" role="group" aria-label="Bancos">${opciones.map(b => _entidadAgregar(b, banco)).join('')}</div>
      <p class="agregar-cuenta__nota">${icon('deudas')}<span>Luego pones el cupo y el día de pago. Lo que uses aparecerá en <strong>Deudas · Con entidades</strong>.</span></p>
      <button type="button" class="btn btn-primary limite-pasos__principal" data-action="cuenta-agregar-continuar"${banco ? '' : ' disabled'}>${banco ? `Continuar con ${nombre}` : 'Elige el banco'}${icon('arrow-right')}</button>
    </div>`;
  }

  const conBilleteras = tipo === 'ahorros';
  const escribe = `
      <button type="button" class="agregar-cuenta__otra" data-action="cuenta-agregar-escribir">
        <span class="agregar-cuenta__otra-mas" aria-hidden="true">${icon('plus')}</span>
        <span class="agregar-cuenta__otra-texto">¿No está tu entidad? Escríbela</span>
        ${icon('chevron-right')}
      </button>`;
  return `
    <div class="agregar-cuenta" data-paso="2" data-tipo="${_esc(tipo)}">${_filaPasoAgregar(2, _PASOS_AGREGAR, true)}
      <div class="agregar-cuenta__titulo-fila"><p class="agregar-cuenta__nombre">${nomina ? 'Cuenta de nómina' : t.titulo}</p></div>
      ${cabeza(2, pastilla)}
      <h3 class="limite-pasos__pregunta">${conBilleteras ? '¿En qué banco o billetera está?' : '¿En qué banco está?'}</h3>
      <label class="agregar-cuenta__buscar">
        ${icon('search')}
        <span class="sr-only">Busca tu banco${conBilleteras ? ' o billetera' : ''}</span>
        <input type="search" class="agregar-cuenta__buscar-input" data-agregar-buscar autocomplete="off"
               placeholder="Busca tu banco${conBilleteras ? ' o billetera' : ''}" />
      </label>
      <section class="agregar-cuenta__grupo" data-agregar-grupo>
        <p class="agregar-cuenta__grupo-t">Bancos</p>
        <div class="agregar-cuenta__grilla" role="group" aria-label="Bancos">${bancos.map(b => _entidadAgregar(b, banco)).join('')}</div>
      </section>
      ${conBilleteras ? `
      <section class="agregar-cuenta__grupo" data-agregar-grupo>
        <p class="agregar-cuenta__grupo-t">Billeteras digitales</p>
        <div class="agregar-cuenta__grilla" role="group" aria-label="Billeteras digitales">${billeteras.map(b => _entidadAgregar(b, banco)).join('')}</div>
      </section>` : ''}
      <p class="agregar-cuenta__sin" data-agregar-sin hidden>No la encontramos. Escríbela abajo.</p>
      ${escribe}
    </div>`;
}
