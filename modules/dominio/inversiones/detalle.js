/**
 * inversiones/detalle.js - Inversión en el teléfono (ADR 133 D6): lo que
 * pusiste a crecer, la tarjeta de la etapa con una barra partida, las
 * inversiones en filas y la hoja de una inversión.
 *
 * El tablero "rediseño2" dice lo mismo que la tarjeta del momento (DIS.17),
 * en otro orden: el total arriba y suelto con lo que suma el tiempo en una
 * pastilla; la etapa con su frase y una barra partida (lo que pusiste y lo que
 * pone el tiempo; con varias, por tipo) en vez de las dos columnas; el aviso
 * del fondo como tarjeta; y cada inversión como una fila que abre su hoja con
 * lo que tendrías al vencer, la tasa, el plazo y de dónde salió el dinero.
 * Registrar va al "+ Inversión" del encabezado. Desde 1024px sigue la tarjeta
 * del momento con su acción.
 *
 * Las acciones de la hoja viajan por `registrar-abrir`.
 *
 * Puede leer S. No puede mutarlo.
 */

import { S } from '../../core/state.js';
import { f, fechaLegible, formateadorFecha, hoy, esc as _esc } from '../../infra/utils.js';
import { iconoCategoria } from '../../infra/icons.js';
import { bancoAvatar } from '../../infra/bancos.js';
import { marcaPorId, tejaMarca } from '../../infra/marcas.js';
import { BANCOS_CO } from '../../core/constants.js';
import { SALDO_MASCARA_CUENTA, tipoDeCuenta } from '../../infra/render.js';
import { htmlBarraViva, htmlConsecuenciaViva, htmlLineaViva, htmlFichaViva, htmlCifraViva } from '../../ui/tarjeta-viva.js';
import {
  calcularTotalInvertido,
  ordenarInversionesPorMonto,
  proyectarInversion,
  columnasPortafolio,
  momentoInversion,
  fechaVencimientoInversion,
  yaVencio,
  rasgoTipo,
} from './logic.js';
import { montosOcultos } from '../../infra/privacidad.js';
import { coberturaFondo, mesesEnPalabras } from '../../infra/bolsas.js';

const _m = (valor) => (montosOcultos('inversion') ? SALDO_MASCARA_CUENTA : f(valor));
const _icono = (id) => `<svg class="icon" aria-hidden="true"><use href="#${id}"/></svg>`;
const MES_CORTO = formateadorFecha('es-CO', { month: 'short', year: 'numeric', timeZone: 'UTC' });

/** "jun de 2027": el vencimiento sin día, como lo dice el tablero. */
export function mesCorto(iso) {
  return MES_CORTO.format(new Date(`${iso}T12:00:00Z`)).replace('.', '');
}

/** 12 → "12", 12.5 → "12,5", 7.2816 → "7,28" (mismo criterio que la vista). */
export function fmtTasa(n) {
  const num = Math.round((Number(n) || 0) * 100) / 100;
  const entero = Math.abs(num - Math.round(num)) < 0.005;
  return entero ? String(Math.round(num)) : num.toString().replace('.', ',');
}

/**
 * Lo que dice la fila bajo el nombre: el monto, el tipo y su rasgo, la tasa y
 * cuándo vence ("$5.000.000 · CDT · 10,2% al año · vence en jun de 2027").
 * Una de las que suben o bajan dice desde cuándo la tienes.
 *
 * @param {import('../../core/state.js').Inversion} inv
 * @returns {string}
 */
export function datoInversion(inv) {
  const partes = [`<strong>${_m(Number(inv.monto) || 0)}</strong>`, _esc(inv.tipo)];
  if (Number(inv.tasaEA) > 0) partes.push(`${fmtTasa(inv.tasaEA)}% al año`);
  else if (rasgoTipo(inv.tipo)) partes.push(_esc(rasgoTipo(inv.tipo)));
  const vence = fechaVencimientoInversion(inv);
  if (vence) partes.push(`${yaVencio(inv, hoy()) ? 'venció' : 'vence'} en ${mesCorto(vence)}`);
  else if (Number(inv.tasaEA) > 0) partes.push('sin plazo fijo');
  else if (inv.fechaInicio) partes.push(`desde ${mesCorto(inv.fechaInicio)}`);
  return partes.join(' · ');
}

/**
 * El dato de la fila en el teléfono (AHO.1g, ADR 212 D10), sin la cifra (va
 * a la derecha): la tasa y cuándo vence ("10,2% EA · vence el 3 de jun de
 * 2027"; "venció" si ya pasó, BUG-047) o, sin plazo, dónde está ("Sin plazo ·
 * en Bancolombia").
 *
 * @param {import('../../core/state.js').Inversion} inv
 * @returns {string}
 */
export function datoFilaInversion(inv) {
  const partes = [];
  const tasa = Number(inv.tasaEA) > 0;
  if (tasa) partes.push(`${fmtTasa(inv.tasaEA)}% EA`);
  const vence = fechaVencimientoInversion(inv);
  if (vence) partes.push(`${yaVencio(inv, hoy()) ? 'venció' : 'vence'} el ${Number(vence.slice(8, 10))} de ${mesCorto(vence)}`);
  else partes.push('sin plazo');
  const entidad = inv.entidad ? (marcaPorId(inv.entidad)?.nombre ?? inv.entidad) : '';
  if (!vence && entidad) partes.push(`en ${_esc(entidad)}`);
  else if (!vence && !tasa && inv.fechaInicio) partes.push(`desde ${mesCorto(inv.fechaInicio)}`);
  const texto = partes.join(' · ');
  return texto.charAt(0).toUpperCase() + texto.slice(1);
}

/** La fila de una inversión: la fila entera abre su hoja. */
/**
 * La teja de una inversión (MK.3b, ADR 172 D5): el avatar del banco o la
 * teja de la plataforma si dice dónde está; si no, el ícono de inversión.
 * @param {import('../../core/state.js').Inversion} inv
 * @returns {string}
 */
export function tejaInversion(inv) {
  const id = inv?.entidad;
  if (id && BANCOS_CO.some(b => b.id === id)) return bancoAvatar(id, null);
  const marca = id ? marcaPorId(id) : null;
  if (marca) return tejaMarca(marca);
  return iconoCategoria('i-inversion', 'icon');
}

function _fila(inv) {
  const id = _esc(inv.id);
  const nombre = _esc(inv.nombre || 'Sin nombre');
  const conMarca = Boolean(inv.entidad) && !tejaInversion(inv).includes('i-inversion');
  return `
    <article class="inv-fila list-item--detalle" data-id="${id}" data-dom="inversion">
      <button type="button" class="list-item__detalle" data-action="inversion-detalle" data-id="${id}"
              aria-label="Ver detalle: ${nombre}"></button>
      <span class="inv-fila__teja${conMarca ? ' inv-fila__teja--marca' : ''}" aria-hidden="true">${tejaInversion(inv)}</span>
      <div class="inv-fila__info">
        <p class="inv-fila__ln"><span class="inv-fila__nombre">${nombre}</span><span class="inv-fila__monto">${_m(Number(inv.monto) || 0)}</span></p>
        <p class="inv-fila__dato">${datoFilaInversion(inv)}</p>
      </div>
    </article>`;
}

/**
 * Inversión en el teléfono. AHO.1g (ADR 212 D10): la etapa es la del lienzo,
 * lo que pusiste y lo que pone el tiempo; la lección de cada momento (la
 * frase, la nota de la inflación y lo que sigue) queda en escritorio.
 *
 * @param {import('../../core/state.js').Inversion[]} inversiones
 * @returns {string}
 */
export function htmlInversionTelefono(inversiones) {
  const fondo = S.ahorro?.fondoEmergencia;
  const momento = momentoInversion(inversiones, {
    fondoActivo: fondo?.activo === true,
    fondoCompletado: fondo?.completado === true,
  });
  const total = calcularTotalInvertido(inversiones);
  const cols = columnasPortafolio(inversiones);

  // AHO.1g (ADR 212 D10): lo que suma el tiempo en una etiqueta verde; la
  // etapa con lo que pusiste y lo que pone el tiempo, en una barra; y el aviso
  // del fondo con cuánto lleva.
  const tiempo = cols && cols.rendimiento > 0 ? cols.rendimiento : 0;
  const pastilla = tiempo > 0
    ? `<p class="inv-resumen__tag">+${_m(tiempo)} al vencer</p>`
    : '';

  let etapa = '';
  if (momento) {
    const tuyo = cols ? cols.totalInvertido : total;
    const escala = tuyo + tiempo;
    const pct = (n) => (escala > 0 ? Math.round((n / escala) * 1000) / 10 : 0);
    const barra = tiempo > 0
      ? `<span class="inv-etapa__barra" role="img" aria-label="${_m(tuyo)} tuyos y ${_m(tiempo)} del tiempo"><span class="inv-etapa__tuyo" style="width:${pct(tuyo)}%"></span><span class="inv-etapa__tiempo" style="width:${pct(tiempo)}%"></span></span>`
      : `<span class="inv-etapa__barra" role="img" aria-label="${_m(tuyo)} tuyos"><span class="inv-etapa__tuyo" style="width:100%"></span></span>`;
    etapa = `
    <article class="inv-etapa" data-dom="inversion" aria-labelledby="inv-etapa-titulo">
      <div class="inv-etapa__cabeza">
        <h2 class="inv-etapa__kicker" id="inv-etapa-titulo">Tu etapa</h2>
        <span class="inv-etapa__tag">${_esc(momento.etapa)}</span>
      </div>
      <p class="inv-etapa__frase">${tiempo > 0 ? 'Lo que pusiste y lo que pone el tiempo' : 'Lo que pusiste a crecer'}</p>
      ${barra}
      <p class="inv-etapa__lg"><span>Tú <b>${_m(tuyo)}</b></span>${tiempo > 0 ? `<span>El tiempo <b class="inv-tiempo">${_m(tiempo)}</b></span>` : ''}</p>
    </article>`;
  }

  // El aviso del fondo dice cuánto lleva, como en Metas (AHO.1b).
  const cob = momento?.aviso ? coberturaFondo(S.ahorro, S.compromisos) : null;
  const avisoTexto = cob
    ? `Tu fondo de emergencia va en <b>${_esc(mesesEnPalabras(cob.meses))} de ${cob.metaMeses} ${cob.metaMeses === 1 ? 'mes' : 'meses'}</b>. Conviene completarlo antes de invertir más.`
    : momento?.aviso ? `${_esc(momento.aviso.titulo)}. ${_esc(momento.aviso.desc)}` : '';
  const aviso = avisoTexto ? `
    <p class="metas-fondo">${_icono('i-ahorro')}<span class="metas-fondo__texto">${avisoTexto}</span> <a class="link metas-fondo__ir" href="#fondo">Ir al fondo</a></p>` : '';

  const ordenadas = ordenarInversionesPorMonto(inversiones);
  const pie = cols && cols.proyectables > 0
    ? '<p class="inv-pie">Son cálculos con la tasa y el plazo que registraste, no una promesa. Confírmalos con tu entidad.</p>'
    : '';

  return `
    <section class="reservas-resumen" aria-labelledby="inv-resumen-titulo">
      <h2 class="reservas-resumen__rotulo" id="inv-resumen-titulo">Pusiste a crecer</h2>
      <p class="reservas-resumen__total" data-cabe="tarjeta">${_m(total)}</p>
      ${pastilla}
    </section>
    ${etapa}
    ${aviso}
    <section class="bolsa-grupo" aria-labelledby="inv-lista-titulo">
      <div class="bolsa-grupo__head">
        <h2 class="bolsa-grupo__titulo inv-lista__titulo" id="inv-lista-titulo">Tus inversiones</h2>
      </div>
      <div class="bolsa-lista">${ordenadas.map(_fila).join('')}</div>
    </section>
    ${pie}`;
}

/**
 * HTML de la hoja de una inversión. El título lleva el id que nombra a la
 * hoja (`#modal-detalle-fila`, `aria-labelledby`).
 *
 * @param {import('../../core/state.js').Inversion} inv
 * @returns {string}
 */
export function htmlDetalleInversion(inv) {
  const id = _esc(inv.id);
  const nombre = _esc(inv.nombre || 'Sin nombre');
  const monto = Number(inv.monto) || 0;
  const proy = proyectarInversion(inv);
  const vence = fechaVencimientoInversion(inv);
  const vencida = yaVencio(inv, hoy());

  const sub = [_esc(inv.tipo), inv.fechaInicio ? `desde el ${fechaLegible(inv.fechaInicio)}` : ''].filter(Boolean).join(' · ');

  let cifra;
  if (proy) {
    const escala = monto + Math.max(0, proy.rendimiento);
    const ancho = Math.round((monto / escala) * 10000) / 100;
    cifra = `
    <p class="detalle-inv__rotulo">${vencida ? `Venció en ${mesCorto(vence)}. Con lo que ganó serían` : `Al vencer${vence ? `, en ${mesCorto(vence)},` : ''} tendrías`}</p>
    <p class="detalle-fila__monto" data-cabe="tarjeta">${_m(proy.valorFuturo)}</p>
    <span class="inv-barra" aria-hidden="true"><span data-seg="0" style="width:${ancho}%"></span><span data-seg="tiempo" style="width:${Math.round((100 - ancho) * 100) / 100}%"></span></span>
    <ul class="inv-leyenda" role="list">
      <li><i data-seg="0"></i><span>Lo pusiste tú</span><strong>${_m(monto)}</strong></li>
      <li><i data-seg="tiempo"></i><span>Lo pone el tiempo</span><strong class="inv-tiempo">${_m(proy.rendimiento)}</strong></li>
    </ul>
    <p class="detalle-inv__nota">Es un cálculo con la tasa y el plazo que registraste, no una promesa.</p>`;
  } else {
    cifra = `
    <p class="detalle-inv__rotulo">Lo que pusiste</p>
    <p class="detalle-fila__monto" data-cabe="tarjeta">${_m(monto)}</p>
    <p class="detalle-inv__nota">${Number(inv.tasaEA) > 0
      ? 'Agrega el plazo y Finko calcula cuánto tendrías al final.'
      : 'Es de las que suben o bajan: no tiene una ganancia fija que calcular.'}</p>`;
  }

  const cuenta = inv.cuentaId ? (S.cuentas ?? []).find(c => c.id === inv.cuentaId) : null;
  // BUG-047: lo que se puede hacer con una que ya venció, con lo que ya existe.
  const quePasa = vencida ? `
    <p class="detalle-inv__nota">Si se renovó, edítala y pon la fecha en que volvió a empezar. Si ya te devolvieron el dinero, elimínala${cuenta
      ? `: lo que pusiste vuelve a ${_esc(cuenta.nombre)}, y lo que ganaste lo anotas como un ingreso`
      : ' y pon al día el saldo de la cuenta donde llegó'}.</p>` : '';
  const datos = [
    ['Tasa', Number(inv.tasaEA) > 0 ? `${fmtTasa(inv.tasaEA)}% efectivo anual` : 'Variable'],
    ['Plazo', Number(inv.plazoMeses) > 0
      ? `${inv.plazoMeses} ${Number(inv.plazoMeses) === 1 ? 'mes' : 'meses'}${vence ? ` · ${vencida ? 'venció' : 'vence'} el ${fechaLegible(vence)}` : ''}`
      : 'Sin plazo fijo'],
    ['Origen del dinero', inv.cuentaId
      ? `Salió de ${_esc(cuenta?.nombre ?? 'una de tus cuentas')}`
      : 'Ya existía, no salió de tus cuentas'],
  ].map(([k, v]) => `
      <div class="detalle-gasto__dato"><dt>${k}</dt><dd>${v}</dd></div>`).join('');

  const boton = (accion, etiqueta, clase) => `
        <button type="button" class="${clase} detalle-fila__accion" data-dom="inversion"
                data-action="registrar-abrir" data-target-action="${accion}" data-id="${id}">${etiqueta}</button>`;

  return `
    <div class="detalle-fila__cabeza">
      <div class="detalle-fila__icono inv-fila__teja${inv.entidad && !tejaInversion(inv).includes('i-inversion') ? ' inv-fila__teja--marca' : ''}" aria-hidden="true">${tejaInversion(inv)}</div>
      <div class="detalle-fila__textos">
        <h2 class="detalle-fila__titulo" id="detalle-fila-titulo">${nombre}</h2>
        <p class="detalle-fila__sub">${sub}</p>
      </div>
    </div>
    ${cifra}
    <dl class="detalle-gasto__datos">${datos}
    </dl>${quePasa}
    <div class="detalle-fila__acciones detalle-compromiso__acciones">${boton('inversion-editar', `${_icono('i-edit')}Editar la inversión`, 'btn btn-secondary')}
    </div>
    <div class="detalle-fila__peligro">${boton('inversion-eliminar', `${_icono('i-trash')}Eliminar esta inversión`, 'btn btn-ghost detalle-fila__accion--peligro')}
      <p class="detalle-gasto__al-borrar">Te pediremos confirmar.</p>
    </div>`;
}

// ── AHO.4h (ADR 216 D15): registrar una inversión con la tarjeta viva ──

/**
 * Las cinco clases de inversión en tejas (AHO.4h, ADR 216 D15), en el orden
 * de `TIPOS_INVERSION`: cada una con la línea que la distingue, su ícono de
 * Finko y el ejemplo de nombre que sigue.
 */
export const TEJAS_INVERSION = [
  { tipo: 'CDT', sub: 'Plazo y tasa fijos', icono: 'i-lock', ej: 'Ej. CDT Bancolombia' },
  { tipo: 'Fondo', sub: 'Entra y sale', icono: 'i-inversion', ej: 'Ej. Fondo de renta fija' },
  { tipo: 'Acciones', sub: 'Rentabilidad variable', icono: 'i-trending-up', ej: 'Ej. Acciones de Ecopetrol' },
  { tipo: 'Cripto', sub: 'Rentabilidad variable', icono: 'i-saldo', ej: 'Ej. Bitcoin' },
  { tipo: 'Otro', sub: 'Lo nombras tú', icono: 'c-etiqueta', ej: 'Ej. Un lote' },
];

/** "Bancolombia Ahorros" → "Bancolombia": la línea de abajo ya dice el tipo. */
function _nombreSinTipo(c, tipo) {
  const nombre = String(c?.nombre ?? '').trim() || 'Cuenta';
  return tipo && nombre.toLowerCase().endsWith(` ${tipo.toLowerCase()}`) ? nombre.slice(0, -(tipo.length + 1)) : nombre;
}

/**
 * El nombre corto de la cuenta de la que salió una inversión (AHO.4h).
 * @param {{ nombre?: string }|null} cuenta
 * @returns {string}
 */
export function nombreCuentaInversion(cuenta) {
  return cuenta ? _nombreSinTipo(cuenta, tipoDeCuenta(cuenta)) : 'una cuenta';
}

/**
 * "¿De dónde salió el dinero?" (AHO.4h, ADR 216 D15): tus cuentas con lo que
 * les quedaría ("Te quedan $2.460.000") y, si no alcanzan, en ámbar con lo
 * que tienen ("No alcanza · tiene $1.230.000"); esas no se eligen (SAL.1,
 * ADR 163). "Ya la tenía", punteada, es una opción más: no mueve tus
 * cuentas. Lo que sugiere la fecha de inicio (`origenSugerido`) va primero.
 * Con el ojo cerrado no dice los saldos (D13). Pura.
 *
 * @param {Array} cuentas Las activas.
 * @param {number} monto
 * @param {string|null} [elegida] El id de la cuenta, '' ("Ya la tenía") o null.
 * @param {{ oculto?: boolean, yaPrimero?: boolean }} [opciones]
 * @returns {string}
 */
export function htmlOrigenesInversion(cuentas, monto, elegida = null, { oculto = false, yaPrimero = false } = {}) {
  const m = Math.max(0, Number(monto) || 0);
  const $ = (n) => (oculto ? SALDO_MASCARA_CUENTA : f(n));
  const filas = (cuentas ?? []).map((c) => {
    const tiene = Number(c.saldo) || 0;
    const alcanza = tiene >= m;
    const tipo = tipoDeCuenta(c);
    const der = alcanza ? `Te quedan ${$(tiene - m)}` : `No alcanza · tiene ${$(tiene)}`;
    return `
          <label class="inv-origen-op${alcanza ? '' : ' inv-origen-op--no'}">
            <input type="radio" name="cuentaId" class="inv-origen-op__radio" value="${_esc(c.id)}" required${alcanza && elegida === c.id ? ' checked' : ''}${alcanza ? '' : ' disabled'} />
            <span class="inv-origen-op__logo" aria-hidden="true">${bancoAvatar(c.banco, c.icono ?? null)}</span>
            <span class="inv-origen-op__txt"><span class="inv-origen-op__n">${_esc(_nombreSinTipo(c, tipo))}</span>${tipo ? `<span class="inv-origen-op__s">${_esc(tipo)}</span>` : ''}</span>
            <span class="inv-origen-op__der">${_esc(der)}</span>
          </label>`;
  }).join('');
  const ya = `
          <label class="inv-origen-op inv-origen-op--ya">
            <input type="radio" name="cuentaId" class="inv-origen-op__radio" value="" required${elegida === '' ? ' checked' : ''} />
            <span class="inv-origen-op__logo" aria-hidden="true">${_icono('i-inversion')}</span>
            <span class="inv-origen-op__txt"><span class="inv-origen-op__n">Ya la tenía</span><span class="inv-origen-op__s">No mueve tus cuentas</span></span>
          </label>`;
  return yaPrimero ? ya + filas : filas + ya;
}

/** Lo que dice la tarjeta arriba en cada pregunta; completa, depende de si proyecta. */
const _K_FASE = { que: 'Tu inversión', escribe: 'Tu inversión', cifra: 'Invertiste', origen: 'Invertiste', tasa: 'Te dan', plazo: 'La dejas' };

/** "12 meses", "1 mes". */
const _meses = (n) => `${n} ${n === 1 ? 'mes' : 'meses'}`;

/**
 * La tarjeta viva de la inversión que se registra o se edita (AHO.4h, ADR
 * 216 D15): lo que pusiste y lo que pone el tiempo, en la misma barra. Cada
 * pregunta dice lo suyo (`fase`): "Tu inversión" mientras eliges en qué y la
 * nombras, "Invertiste" con la cifra, "Te dan" con la tasa y "La dejas" con
 * el plazo; completa, "Al vencer, el 5 de diciembre de 2027" con lo que
 * tendrás y sus datos en fichas. La proyección es la de la lista
 * (`proyectarInversion`: el CDT, neto de retención) y solo aparece con tasa
 * y plazo; sin ellos, la tarjeta lo dice en vez de mostrar ceros. Pura salvo
 * el reloj.
 *
 * @param {{ tipo?: string, nombre?: string, monto?: number, tasa?: string, plazo?: string, fechaInicio?: string,
 *   origen?: { ya?: boolean, cuenta?: object|null, fijo?: boolean }|null }} d
 *   `tasa` y `plazo`: lo escrito ("10,2", "12"). `origen.fijo`: al editar,
 *   el origen no se cambia.
 * @param {'que'|'escribe'|'cifra'|'origen'|'tasa'|'plazo'|'lista'} [fase]
 * @param {string} [hoyISO]
 * @returns {{ teja: string, k: string, extra: string, cifra: string, barra: string, consec: string, linea: string, chips: string, proyecta: boolean }}
 */
export function vivaNuevaInversion(d, fase = 'lista', hoyISO = hoy()) {
  const teja = TEJAS_INVERSION.find(t => t.tipo === d.tipo) ?? null;
  const monto = Math.max(0, Number(d.monto) || 0);
  const tasaCruda = String(d.tasa ?? '').trim();
  const plazoCrudo = String(d.plazo ?? '').trim();
  const tasa = Math.max(0, Number(tasaCruda.replace(',', '.')) || 0);
  const plazo = Math.max(0, Math.floor(Number(plazoCrudo) || 0));
  const proy = proyectarInversion({ tipo: d.tipo, monto, tasaEA: tasa, plazoMeses: plazo });
  const vence = proy ? fechaVencimientoInversion({ fechaInicio: d.fechaInicio || hoyISO, plazoMeses: plazo }) : null;
  const tasaTxt = tasa > 0 ? `${fmtTasa(tasa)} % EA` : '';
  const plazoTxt = plazo > 0 ? _meses(plazo) : '';
  const fin = proy ? Math.round(proy.valorFuturo) : monto;
  const tiempo = Math.max(0, fin - monto);

  const k = _K_FASE[fase] ?? (vence ? `Al vencer, el ${fechaLegible(vence)}` : 'Invertiste');
  const extra = fase === 'tasa' ? plazoTxt : fase === 'plazo' ? tasaTxt : '';

  // La cifra manda: lo que escribes; completa, lo que tendrás al vencer.
  let cifra;
  if (fase === 'tasa' || fase === 'plazo') {
    const crudo = fase === 'tasa' ? tasaCruda : plazoCrudo;
    const texto = fase === 'tasa' ? `${crudo || '0'} % EA` : `${crudo || '0'} ${crudo === '1' ? 'mes' : 'meses'}`;
    const cero = !((fase === 'tasa' ? tasa : plazo) > 0);
    cifra = `<span class="papel__monto tviva__big${cero ? ' tviva__big--cero' : ''}" data-papel-caret-de="${fase}" style="--tv-largo:${texto.length}">${_esc(texto)}</span>`;
  } else {
    cifra = htmlCifraViva(fase === 'lista' ? fin : monto, { caret: 'monto', vacio: 'Escribe la cifra' });
  }

  // Lo tuyo lleno y lo del tiempo rayado en la misma barra.
  let barra = '';
  if (monto > 0 && (fase === 'tasa' || fase === 'plazo' || fase === 'lista')) {
    const tu = fin > 0 ? (monto / fin) * 100 : 100;
    const sin = tasa > 0 ? 'Sin plazo, no se proyecta' : 'Sin tasa, no se proyecta';
    barra = htmlBarraViva({
      antes: tu,
      suma: 100 - tu,
      tiempo: true,
      izq: `Tú ${f(monto)}`,
      der: proy ? `El tiempo +${f(tiempo)}` : sin,
      etiqueta: proy ? `Lo tuyo, ${f(monto)}, y lo del tiempo, ${f(tiempo)}: al vencer tendrás ${f(fin)}` : `Lo tuyo, ${f(monto)}. ${sin}`,
    });
  }
  const consec = proy && (fase === 'tasa' || fase === 'plazo')
    ? htmlConsecuenciaViva({ pill: `+${f(tiempo)}`, texto: `Al vencer tendrás ${f(fin)}`, tono: 'tiempo' })
    : '';

  let linea = '';
  if (fase === 'origen') linea = htmlLineaViva({ texto: 'Con la tasa y el plazo, Finko te dice cuánto pone el tiempo.', icono: 'i-trending-up' });
  else if (fase === 'tasa' && tasa > 0 && !plazo) linea = htmlLineaViva({ texto: 'Con el plazo, Finko te dice cuánto pone el tiempo.', icono: 'i-trending-up' });
  else if (fase === 'plazo' && plazo > 0 && !tasa) linea = htmlLineaViva({ texto: 'Con la tasa, Finko te dice cuánto pone el tiempo.', icono: 'i-trending-up' });
  else if (fase === 'lista' && proy) linea = htmlLineaViva({ texto: 'Es un cálculo con tu tasa, no una promesa.' });

  // Completa, cada dato es una ficha que abre su pregunta (D2); al editar,
  // de dónde salió el dinero se lee pero no se cambia.
  const o = d.origen ?? null;
  const origenTxt = !o ? '' : o.ya ? 'Ya la tenías' : `Salió de ${nombreCuentaInversion(o.cuenta)}`;
  const chipOrigen = !o ? ''
    : o.fijo ? `<span class="tviva__chip tviva__chip--fijo">${_esc(origenTxt)}</span>`
      : htmlFichaViva({ texto: origenTxt, pregunta: 'origen', etiqueta: `${origenTxt}${o.ya ? ': no mueve tus cuentas' : ''}. Cambiar` });
  const chips = [
    tasaTxt ? htmlFichaViva({ texto: tasaTxt, pregunta: 'tasa', etiqueta: `Te dan ${tasaTxt}. Cambiar la tasa` }) : '',
    plazoTxt ? htmlFichaViva({ texto: plazoTxt, pregunta: 'plazo', etiqueta: `A ${plazoTxt}. Cambiar el plazo` }) : '',
    chipOrigen,
  ].join('');

  return { teja: teja ? _icono(teja.icono) : '', k, extra, cifra, barra, consec, linea, chips, proyecta: Boolean(proy) };
}

/**
 * El aviso de una inversión guardada (AHO.4h, ADR 216 D9 y D15): "Guardaste
 * CDT Bancolombia" y cómo quedó la cuenta de la que salió ("Bancolombia
 * queda con $2.460.000"); sin cuenta que cambie, lo que tendrás al vencer o
 * que no movió tus cuentas. Con el ojo cerrado no dice el saldo (D13).
 *
 * @param {{ nombre?: string, tipo?: string, monto?: number, tasaEA?: number, plazoMeses?: number }} inv
 * @param {{ cuenta?: { nombre?: string, saldo?: number }|null, editada?: boolean }} [opciones]
 *   `cuenta`: la que cambió, con su saldo de ahora.
 * @returns {{ titulo: string, detalle: string }}
 */
export function avisoInversion(inv, { cuenta = null, editada = false } = {}) {
  const titulo = `Guardaste ${String(inv?.nombre ?? '').trim() || 'tu inversión'}`;
  if (cuenta) return { titulo, detalle: `${nombreCuentaInversion(cuenta)} queda con ${_m(cuenta.saldo ?? 0)}` };
  const p = proyectarInversion(inv);
  if (p) return { titulo, detalle: `Al vencer tendrás ${f(Math.round(p.valorFuturo))}` };
  return { titulo, detalle: editada ? 'Tus cambios quedaron guardados' : 'No movió tus cuentas' };
}
