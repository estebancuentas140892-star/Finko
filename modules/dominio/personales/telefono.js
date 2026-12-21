/**
 * personales/telefono.js - Me deben en el teléfono (ADR 135 D7; MCD.1f,
 * ADR 210 D8 y D9: el total en el bosque con las iniciales de quienes te
 * deben, las filas con sus iniciales y "Me pagó" bajo el círculo, "+ Registrar
 * un préstamo" y el puente a Gastos › Deudas).
 *
 * El tablero "rediseño4" dice lo mismo que la lista de escritorio, en filas:
 * arriba "Te deben" suelto con lo devuelto en una pastilla y su barra; los
 * grupos de urgencia en frase con su suma; cada préstamo una fila que abre su
 * hoja, con un círculo a la derecha para "Me pagó". Desde 1024px sigue la
 * lista de siempre (DSK.5, ADR 074).
 *
 * Puede leer S. No puede mutarlo.
 */

import { S } from '../../core/state.js';
import { f, fechaLegible, esc as _esc, tiempoRelativo } from '../../infra/utils.js';
import { icon } from '../../infra/icons.js';
import { paraQueSirve } from '../../core/constants.js';
import { SALDO_MASCARA, SALDO_MASCARA_CUENTA } from '../../infra/render.js';
import {
  calcularPendiente, estadoPrestamo, porcentajePagado, calcularResumen, agruparPersonalesPorUrgencia,
  historialAbonos, tieneInteres,
} from './logic.js';
import { montosOcultos } from '../../infra/privacidad.js';
import { htmlFacturaSello } from '../../ui/factura.js';
import { htmlFilaPapel } from '../../ui/papel.js';
import { bancoAvatar } from '../../infra/bancos.js';

/** Las iniciales de una persona ("Andrés Gómez" → "AG"). */
export function inicialesPersona(nombre) {
  return String(nombre ?? '').trim().split(/\s+/).filter(Boolean).slice(0, 2)
    .map(p => p.charAt(0).toUpperCase()).join('');
}

/** "Para el mercado" a mitad de frase: "para el mercado". */
const _enFrase = (s) => (s ? s.charAt(0).toLowerCase() + s.slice(1) : s);

/**
 * MCD.1f (ADR 210 D8 y D9): "¿Tú le debes a alguien? Eso va en Gastos ›
 * Deudas": lo que no es Me deben, a un toque.
 * @returns {string}
 */
export function htmlPuenteDeudas() {
  return `
    <a class="medeben-puente" href="#deudas">
      <span class="medeben-puente__ico" aria-hidden="true">${icon('deudas')}</span>
      <span class="medeben-puente__t">¿Tú le debes a alguien? Eso va en <strong>Gastos › Deudas</strong></span>
      ${icon('chevron-right')}
    </a>`;
}

/** Días enteros entre una fecha ISO y `hoy`, a medianoche. */
function _diasDesde(iso, hoy) {
  if (!iso) return 0;
  const a = new Date(`${String(iso).slice(0, 10)}T12:00:00`);
  const b = new Date(hoy);
  a.setHours(0, 0, 0, 0);
  b.setHours(0, 0, 0, 0);
  return Math.max(0, Math.round((b - a) / 86_400_000));
}

/**
 * Cuándo, en la línea de la fila (ADR 135 D7): lo pactado si hay fecha
 * ("Pactó devolver en 17 días", "Pactó devolver el 31 de oct") y, sin fecha,
 * desde cuándo ("Prestado hace 1 mes"). El tono dice la urgencia: rojo si ya
 * pasó, ámbar si es hoy o dentro de un mes.
 *
 * @param {import('./logic.js').Personal} prestamo
 * @param {Date} hoy
 * @returns {{ texto: string, tono: '' | 'atencion' | 'peligro' }}
 */
export function cuandoPrestamo(prestamo, hoy = new Date()) {
  const estado = estadoPrestamo(prestamo, hoy);
  if (prestamo?.fechaLimite && estado.tipo !== 'liquidado') {
    if (estado.tipo === 'vencido') return { texto: `Pactó devolver el ${fechaLegible(prestamo.fechaLimite)}`, tono: 'peligro' };
    if (estado.tipo === 'hoy') return { texto: 'Pactó devolver hoy', tono: 'atencion' };
    if (estado.dias === 1) return { texto: 'Pactó devolver mañana', tono: 'atencion' };
    if (estado.dias <= 30) return { texto: `Pactó devolver en ${estado.dias} días`, tono: 'atencion' };
    return { texto: `Pactó devolver el ${fechaLegible(prestamo.fechaLimite)}`, tono: '' };
  }
  return { texto: `Prestado ${tiempoRelativo(_diasDesde(prestamo?.fecha, hoy))}`, tono: '' };
}

/**
 * Una fila de préstamo. El cuerpo abre la hoja del préstamo
 * (`personal-detalle`); el círculo registra el pago (`pagar-personal`).
 *
 * @param {import('./logic.js').Personal} p
 * @param {Date} hoy
 * @param {(n: number) => string} m
 * @returns {string}
 */
function _fila(p, hoy, m) {
  const id        = _esc(p.id);
  const persona   = _esc(p.persona);
  const motivo    = (p.motivo ?? '').trim();
  const pendiente = calcularPendiente(p, hoy);
  const liquidado = pendiente <= 0;

  if (liquidado) {
    // MCD.1f (ADR 210 D8): "$150.000 · te pagó todo"; el motivo va en su vale.
    return `
        <li class="medeben-fila medeben-fila--pagado">
          <button type="button" class="medeben-fila__abrir" data-action="personal-detalle" data-id="${id}"
                  aria-haspopup="dialog" aria-label="Ver detalle: ${persona}">
            <span class="medeben-fila__teja medeben-fila__teja--pagado" aria-hidden="true">${icon('check')}</span>
            <span class="medeben-fila__textos">
              <span class="medeben-fila__nombre">${persona}</span>
              <span class="medeben-fila__linea"><strong class="medeben-fila__monto">${m(p.monto)}</strong> · te pagó todo</span>
            </span>
            <span class="medeben-fila__chev" aria-hidden="true">${icon('chevron-right')}</span>
          </button>
        </li>`;
  }

  const abonado = (Number(p.pagado) || 0) > 0;
  const pct     = porcentajePagado(p);
  const cuando  = cuandoPrestamo(p, hoy);
  const cuandoHtml = cuando.tono
    ? `<span class="medeben-fila__cuando medeben-fila__cuando--${cuando.tono}">${_esc(cuando.texto)}</span>`
    : _esc(cuando.texto);
  // MCD.1f (ADR 210 D8): con fecha pactada, la fecha; sin ella, desde cuándo
  // y para qué. "Solo seguimiento" es una etiqueta aparte.
  const detalle = [cuandoHtml, !p.fechaLimite && motivo && _esc(_enFrase(motivo))].filter(Boolean).join(' · ');
  const seguimiento = p.cuentaId ? '' : '<span class="medeben-fila__etiqueta">Solo seguimiento</span>';

  return `
        <li class="medeben-fila">
          <button type="button" class="medeben-fila__abrir" data-action="personal-detalle" data-id="${id}"
                  aria-haspopup="dialog" aria-label="Ver detalle: ${persona}">
            <span class="medeben-fila__teja medeben-fila__teja--ini" aria-hidden="true">${_esc(inicialesPersona(p.persona))}</span>
            <span class="medeben-fila__textos">
              <span class="medeben-fila__nombre">${persona}</span>
              <span class="medeben-fila__linea"><strong class="medeben-fila__monto">${m(pendiente)}</strong> por cobrar${abonado ? ` · de ${m(p.monto)}` : ''}</span>
              ${abonado ? `<span class="medeben-barra medeben-barra--fila" aria-hidden="true"><span style="width:${pct}%"></span></span>` : ''}
              <span class="medeben-fila__linea medeben-fila__detalle">${detalle}</span>${seguimiento}
            </span>
          </button>
          <button type="button" class="medeben-fila__pago" data-action="pagar-personal" data-id="${id}"
                  aria-label="Me pagó ${persona}">
            <span class="medeben-fila__circulo" aria-hidden="true">${icon('check')}</span>
            <span class="medeben-fila__pago-t" aria-hidden="true">Me pagó</span>
          </button>
        </li>`;
}

/**
 * Me deben en el teléfono.
 *
 * @param {{ lista: import('./logic.js').Personal[], hoy: Date, oculto: boolean, porPersona?: string }} p
 * @returns {string}
 */
export function htmlPersonalesTelefono({ lista, hoy, oculto, porPersona = '' }) {
  const m = (n) => (oculto ? SALDO_MASCARA_CUENTA : f(n));
  const r = calcularResumen(lista, hoy);
  const { vencidos, vencenHoy, sinFecha, adelante, liquidados } = agruparPersonalesPorUrgencia(lista, hoy);
  const pctDevuelto = r.totalPrestado > 0 ? Math.min(100, Math.round((r.totalCobrado / r.totalPrestado) * 100)) : 0;

  // MCD.1f (ADR 210 D8): quienes te deben, por sus iniciales (tres a la vista).
  const deudores = [...new Set(lista.filter(p => calcularPendiente(p, hoy) > 0).map(p => String(p.persona ?? '').trim()).filter(Boolean))];
  const caras = deudores.slice(0, 3).map(n => `<span class="medeben-total__cara">${_esc(inicialesPersona(n))}</span>`).join('');
  const quienes = deudores.length === 0 ? ''
    : `<p class="medeben-total__quienes"><span class="medeben-total__caras" aria-hidden="true">${caras}</span><span>${deudores.length === 1 ? '1 persona te debe' : `${deudores.length} personas te deben`}</span></p>`;
  const total = `
    <section class="medeben-total" aria-label="Te deben">
      <p class="medeben-total__rotulo">Te deben</p>
      <p class="medeben-total__cifra">${oculto ? SALDO_MASCARA : f(r.totalPendiente)}</p>
      <p class="medeben-total__chip"><span>Te han devuelto <strong>${m(r.totalCobrado)}</strong> de ${m(r.totalPrestado)}</span></p>
      <span class="medeben-barra" aria-hidden="true"><span style="width:${pctDevuelto}%"></span></span>
      ${quienes}
    </section>`;

  const grupo = (titulo, g, conSuma = true) => {
    if (g.length === 0) return '';
    const suma = g.reduce((s, p) => s + Math.max(0, calcularPendiente(p, hoy)), 0);
    return `
    <section class="medeben-grupo${titulo === 'La fecha ya pasó' ? ' medeben-grupo--vencido' : ''}" aria-label="${titulo}">
      <div class="medeben-grupo__cabeza">
        <h2 class="medeben-grupo__titulo${conSuma ? '' : ' medeben-grupo__titulo--pasado'}">${titulo}</h2>
        ${conSuma ? `<p class="medeben-grupo__suma">${m(suma)}</p>` : ''}
      </div>
      <ul class="medeben-lista" role="list">${g.map(p => _fila(p, hoy, m)).join('')}
      </ul>
    </section>`;
  };

  return `
    ${total}
    ${grupo('La fecha ya pasó', vencidos)}
    ${grupo('La fecha es hoy', vencenHoy)}
    ${grupo('Sin fecha pactada', sinFecha)}
    ${grupo('Con fecha por delante', adelante)}
    ${grupo('Ya te pagaron', liquidados, false)}
    <button type="button" class="medeben-mas" data-action="nuevo-personal">${icon('plus')}Registrar un préstamo</button>
    ${porPersona}
    ${htmlPuenteDeudas()}`;
}

/**
 * Un renglón del vale: se toca y abre "Editar préstamo" en su pregunta
 * (`data-paso`: el id de la pregunta o el rótulo de lo opcional), como la
 * ficha de la deuda (GAS.20g).
 */
function _renglonVale(id, paso, contenido, { clase = 'papel__l papel__fila', etiqueta, alerta = false } = {}) {
  return `<button type="button" class="${clase}${alerta ? ' papel__fila--alerta' : ''}" data-dom="personales"
                data-action="registrar-abrir" data-target-action="editar-personal" data-id="${id}" data-paso="${_esc(paso)}"
                aria-label="${_esc(etiqueta)}">${contenido}</button>`;
}

/**
 * MCD.1g (ADR 210 D10): la ficha de un préstamo es su vale. El cuerpo (sello
 * "Préstamo"): quién con para qué fue, "Le prestaste", cuándo y de qué cuenta
 * salió y lo pactado (en rojo si ya pasó). La perforación. El talón rosa: "Te
 * debe", cuánto te ha devuelto, su barra y cada pago; pagado, el talón va en
 * verde con el sello "Pagado" y cuánto tardó. Los renglones del cuerpo se
 * tocan para cambiarlos; abajo, "Me pagó"; la papelera, junto a la ✕. Antes
 * (ADR 135 D8), una tabla con "Editar el préstamo" y "Eliminar el préstamo".
 *
 * @param {import('./logic.js').Personal} prestamo
 * @param {Date} [hoy]
 * @returns {string}
 */
export function htmlDetallePrestamo(prestamo, hoy = new Date()) {
  const oculto    = montosOcultos('personales');
  const m         = (n) => (oculto ? SALDO_MASCARA_CUENTA : f(n));
  const id        = _esc(prestamo.id);
  const persona   = String(prestamo.persona ?? '');
  const motivo    = String(prestamo.motivo ?? '').trim();
  const pendiente = calcularPendiente(prestamo, hoy);
  const liquidado = pendiente <= 0;
  const pct       = porcentajePagado(prestamo);
  const corte = (c) => `<div class="papel__corte papel__corte--${c}" aria-hidden="true"></div>`;
  const nombreCuenta = (cid) => (S.cuentas ?? []).find(c => c.id === cid)?.nombre ?? '';
  const cuenta = prestamo.cuentaId ? (S.cuentas ?? []).find(c => c.id === prestamo.cuentaId) : null;

  // Quién y para qué fue.
  const quien = _renglonVale(id, 'persona', `
              <span class="papel__teja-caja" aria-hidden="true"><span class="papel__teja papel__teja--persona">${_esc(inicialesPersona(persona))}</span></span>
              <span class="papel__quien-txt">
                <span class="papel__l--n"><span class="papel__v">${_esc(persona)}</span></span>${motivo ? `
                <span class="papel__l--s"><span class="papel__v">${_esc(motivo)}</span></span>` : ''}
              </span>
              <svg class="icon papel__chev" aria-hidden="true"><use href="#i-chevron-right"/></svg>`,
  { clase: 'papel__quien papel__quien--toca', etiqueta: `${persona}${motivo ? `, ${motivo}` : ''}. Cambiar` });

  const cifra = _renglonVale(id, 'monto',
    `<span class="papel__k-cifra">Le prestaste</span><span class="papel__monto vale__prestado">${_esc(m(prestamo.monto))}</span>`,
    { clase: 'papel__l papel__cifra', etiqueta: `Le prestaste ${oculto ? 'un monto oculto' : f(prestamo.monto)}. Cambiar` });

  // Cuándo y de dónde salió (la cuenta no se cambia al editar, EDIT.1).
  const cuando = prestamo.fecha ? `El ${fechaLegible(prestamo.fecha)}` : 'Sin fecha';
  const salio = `<div class="papel__l papel__fila papel__fila--quieta">
              <span class="papel__ico${cuenta ? ' papel__ico--banco' : ''}" aria-hidden="true">${cuenta ? bancoAvatar(cuenta.banco, cuenta.icono) : icon('doc')}</span>
              <span class="papel__barra" aria-hidden="true"></span>
              <span class="papel__txt"><span class="papel__k-chico">${_esc(cuenta ? `${cuando} · salió de` : cuando)}</span><span class="papel__v-fila">${_esc(cuenta ? cuenta.nombre : 'No salió de una cuenta')}</span></span>
            </div>`;

  const filas = [salio];
  const agrega = [];
  const estado = estadoPrestamo(prestamo, hoy);
  if (prestamo.fechaLimite) {
    const rel = liquidado ? ''
      : estado.tipo === 'vencido' ? ` · hace ${estado.dias} ${estado.dias === 1 ? 'día' : 'días'}`
        : estado.tipo === 'hoy' ? ' · hoy'
          : estado.tipo === 'proximo' ? ` · en ${estado.dias} ${estado.dias === 1 ? 'día' : 'días'}` : '';
    const valor = `El ${fechaLegible(prestamo.fechaLimite)}${rel}`;
    filas.push(_renglonVale(id, 'Fecha pactada', htmlFilaPapel({ icono: 'i-agenda', rotulo: 'Pactó devolver', valor, chev: true }),
      { etiqueta: `Pactó devolver: ${valor}. Cambiar`, alerta: !liquidado && estado.tipo === 'vencido' }));
  } else if (!liquidado) agrega.push(['Fecha pactada', 'Cuándo te lo devuelve']);
  if (tieneInteres(prestamo)) {
    const tasa = `${String(prestamo.tasa).replace('.', ',')} % al mes`;
    filas.push(_renglonVale(id, 'Interés', htmlFilaPapel({ icono: 'i-percent', rotulo: 'Le cobras interés', valor: tasa, chev: true }),
      { etiqueta: `Le cobras interés: ${tasa}. Cambiar` }));
  } else if (!liquidado) agrega.push(['Interés', 'Le cobras interés']);
  if (!motivo) agrega.unshift(['Motivo', 'Para qué fue']);
  const agregaHtml = agrega.length === 0 ? '' : `
          ${corte('puntos')}
          <p class="papel__agrega">Agrega si quieres</p>
          <div class="papel__agregar">${agrega.map(([paso, r]) => _renglonVale(id, paso,
            `<span class="papel__mas-ico" aria-hidden="true"><svg class="icon" aria-hidden="true"><use href="#i-plus"/></svg></span><span class="papel__mas-t">${_esc(r)}${paraQueSirve(r, paso) ? `<small class="papel__mas-s">${_esc(paraQueSirve(r, paso))}</small>` : ''}</span>`,
            { clase: 'papel__mas', etiqueta: `Agregar: ${r}` })).join('')}
          </div>`;

  // El talón: lo que falta (o "Te pagó todo") y cada pago.
  const pagos = historialAbonos(prestamo).filter(a => Number(a.monto) > 0).map(a => {
    const fecha = a.agrupado ? 'Antes de este historial' : (a.fecha ? fechaLegible(a.fecha) : 'Sin fecha');
    const donde = a.cuentaId && nombreCuenta(a.cuentaId) ? `Entró a ${nombreCuenta(a.cuentaId)}` : 'No entró a una cuenta';
    return `
            <li class="vale__pago">
              <span class="vale__pago-ico" aria-hidden="true">${icon('check')}</span>
              <span class="vale__pago-txt"><span class="vale__pago-f">${_esc(fecha)}</span><span class="vale__pago-d">${_esc(donde)}</span></span>
              <span class="vale__pago-v">+${_esc(m(a.monto))}</span>
            </li>`;
  }).join('');
  let talon;
  if (liquidado) {
    const ultimo = historialAbonos(prestamo).find(a => a.fecha)?.fecha ?? '';
    const dias = prestamo.fecha && ultimo ? _diasDesde(prestamo.fecha, new Date(`${ultimo}T12:00:00`)) : null;
    const pactado = prestamo.fechaLimite && ultimo
      ? (ultimo <= prestamo.fechaLimite ? `, antes del ${fechaLegible(prestamo.fechaLimite)} que acordaron` : `, después del ${fechaLegible(prestamo.fechaLimite)} que acordaron`)
      : '';
    const tardo = dias === null ? '' : `Te pagó ${dias === 0 ? 'el mismo día' : `en ${dias} ${dias === 1 ? 'día' : 'días'}`}${pactado}`;
    talon = `
        <div class="vale__talon vale__talon--pagado">
          <span class="vale__sello" aria-hidden="true">Pagado</span>
          <span class="papel__k-cifra">Te pagó todo</span>
          <span class="papel__monto vale__talon-monto">${_esc(m(prestamo.monto))}</span>${tardo ? `
          <span class="vale__talon-s">${_esc(tardo)}</span>` : ''}${pagos ? `
          <ul class="vale__pagos" role="list">${pagos}
          </ul>` : ''}
        </div>`;
  } else {
    talon = `
        <div class="vale__talon">
          <span class="vale__talon-fila"><span class="papel__k-cifra">Te debe</span></span>
          <span class="vale__talon-fila vale__talon-fila--cifra"><span class="papel__monto vale__talon-monto">${_esc(m(pendiente))}</span><span class="vale__talon-pct">Te devolvió el ${pct}%</span></span>
          <span class="medeben-barra vale__barra" aria-hidden="true"><span style="width:${pct}%"></span></span>${pagos ? `
          <ul class="vale__pagos" role="list">${pagos}
          </ul>` : ''}
        </div>`;
  }

  const puente = (accion) => `data-dom="personales" data-action="registrar-abrir" data-target-action="${accion}" data-id="${id}"`;
  const pagar = liquidado ? '' : `
        <div class="ficha-papel__acciones">
          <button type="button" class="btn btn-primary" ${puente('pagar-personal')}><svg class="icon" aria-hidden="true"><use href="#i-check-circle"/></svg>Me pagó</button>
        </div>`;

  return `
    <div class="ficha-fijo__cab ficha-deuda__cab" data-prestamo-id="${id}">
      <div class="ficha-fijo__cab-txt">
        <h2 class="detalle-fila__titulo ficha-fijo__titulo" id="detalle-fila-titulo">${_esc(persona)}</h2>
      </div>
      <button type="button" class="btn btn-icon btn-ghost ficha-fijo__papelera" ${puente('eliminar-personal')} aria-label="Borrar este préstamo">${icon('trash')}</button>
    </div>
    <div class="form-papel ficha-papel" data-papel-color="frambuesa">
      <div class="papel-zona">
        <div class="papel vale${liquidado ? ' vale--pagado' : ''}" aria-label="${_esc(`El préstamo a ${persona}`)}">
          <div class="papel__hoja">
          ${htmlFacturaSello('Préstamo')}
          ${corte('puntos')}
          ${quien}
          ${corte('guiones')}
          ${cifra}
          <div class="papel__filas">${filas.join('')}
          </div>${agregaHtml}
          </div>
          <div class="vale__perfora" aria-hidden="true"></div>${talon}
        </div>
      </div>
      <div class="papel-ranura" aria-hidden="true"></div>${pagar ? `
      <div class="papel-teclado ficha-papel__bandeja">${pagar}
      </div>` : ''}
    </div>`;
}

/**
 * MCD.1g (ADR 210 D10): qué cambia al borrar un préstamo, para la tarjeta de
 * la confirmación: cuánto vuelve (o sale) de cada cuenta y, de la cuenta del
 * préstamo, lo prestado y lo devuelto a ella.
 * @param {import('./logic.js').Personal} prestamo
 * @param {Record<string, number>} deltas lo de `reversionAlBorrar`.
 * @returns {string}
 */
export function htmlEfectosBorrarPrestamo(prestamo, deltas) {
  const oculto = montosOcultos('personales');
  const m = (n) => (oculto ? SALDO_MASCARA_CUENTA : f(n));
  const cuentaDe = (cid) => (S.cuentas ?? []).find(c => c.id === cid);
  const pagos = (prestamo.abonos ?? []).filter(a => Number(a?.monto) > 0).length;
  const efectos = Object.entries(deltas).map(([cid, d]) => {
    const c = cuentaDe(cid);
    return `
            <span class="confirm__efecto">
              <span class="confirm__efecto-ico" aria-hidden="true">${c ? bancoAvatar(c.banco, c.icono) : icon('cuentas')}</span>
              <span class="confirm__efecto-t">${d > 0 ? 'Vuelven a' : 'Salen de'} ${_esc(c?.nombre ?? 'una cuenta')}</span>
              <span class="confirm__efecto-v${d > 0 ? ' confirm__efecto-v--mas' : ' confirm__efecto-v--menos'}">${d > 0 ? '+' : '−'}${_esc(m(Math.abs(d)))}</span>
            </span>`;
  }).join('');
  const c = prestamo.cuentaId ? cuentaDe(prestamo.cuentaId) : null;
  const devueltoAhi = (prestamo.abonos ?? []).filter(a => a?.cuentaId && a.cuentaId === prestamo.cuentaId).reduce((s, a) => s + (Number(a.monto) || 0), 0);
  const nota = c
    ? `Le prestaste ${m(prestamo.monto)} de ahí${devueltoAhi > 0 ? ` y te devolvió ${m(devueltoAhi)} a la misma cuenta` : ''}.`
    : 'No salió de una cuenta: ningún saldo cambia.';
  return `<p class="confirm__sub">Queda como si no hubiera existido${pagos > 0 ? `, también ${pagos === 1 ? 'su pago' : `sus ${pagos} pagos`}` : ''}.</p>${efectos ? `
          <span class="confirm__efectos">${efectos}
          </span>` : ''}
          <p class="confirm__nota">${_esc(nota)}</p>`;
}
