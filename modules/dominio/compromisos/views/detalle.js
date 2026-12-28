/**
 * compromisos/views/detalle.js - la hoja de un pago de "Por pagar" (ADR 132 D7).
 *
 * El tablero pide, al tocar una deuda, lo que se viene a preguntar: cuánto es
 * la cuota del mes y cuándo vence, cuánto falta, a qué tasa y qué día se paga,
 * con "Abonar" a la mano. Hasta acá la fila abría la hoja genérica, que copiaba
 * la fila y sus notas. Un gasto fijo abre la misma hoja con lo suyo. Se arma
 * con los datos del compromiso, no del DOM, como la hoja del gasto (ADR 119 D2).
 *
 * Las acciones viajan por `registrar-abrir`: cierra la hoja y recién ahí abre
 * el abono, el formulario o la confirmación, con el mismo `data-id`.
 *
 * Puede leer S. No puede mutarlo.
 */

import { S } from '../../../core/state.js';
import { f, esc as _esc, hoy, formateadorFecha, fechaLegible, fechaDiaMes } from '../../../infra/utils.js';
import { SALDO_MASCARA_CUENTA } from '../../../infra/render.js';
import { tasaEADe, estadoPagoMes, vencidosSinPagar, esTarjetaOperable, avanceDeDeuda, comprasACuotas } from '../logic.js';
import { situacionDelFijo, etapaDelFijo, pausasDelFijo } from '../../../infra/vencimientos.js';
import { proximoPagoParaSaltar, pausasAlReactivar } from '../logic.js';
import { tejaCompromiso, textoEtapaFijo } from './lista.js';
import { montosOcultos } from '../../../infra/privacidad.js';
import { datosDePago, nombreDatoPago, textoLlave } from '../../../infra/llaves.js';
import { esFijoEnOtraMoneda, textoEnMoneda, infoMoneda } from '../../../infra/monedas.js';
import { textoCotizacion } from '../../../infra/cotizaciones.js';
import { datoPagoDeFijo, DATO_PAGO_FIJO_OTROS, paraQueSirve } from '../../../core/constants.js';
import { htmlFacturaSello, htmlFacturaBarras } from '../../../ui/factura.js';
import { bancoAvatar } from '../../../infra/bancos.js';
import { htmlCifraPapel, htmlFilaPapel, htmlTarjetaPapel, htmlMedidorPapel } from '../../../ui/papel.js';
import { quienPapelDeuda, formaPagoDeDeuda, fechaLargaDeuda } from './formularios.js';

const _MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio',
  'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];

/**
 * La tasa como se lee en la hoja: "2,1 % mensual", "26 % EA", "Sin interés" o
 * "Por confirmar" (una deuda con entidad sin tasa se calcula como 0 %).
 *
 * @param {import('../../../core/state.js').Compromiso} c
 * @returns {string}
 */
export function textoTasa(c) {
  if ((c.tasa === null || c.tasa === undefined) && c.tipo === 'deuda-entidad') return 'Por confirmar';
  const t = Number(c.tasa) || 0;
  if (t <= 0) return 'Sin interés';
  const pct = (n) => (n * 100).toLocaleString('es-CO', { maximumFractionDigits: 2 });
  return c.tasaUnidad === 'mensual' ? `${pct(t)} % mensual` : `${pct(tasaEADe(c))} % EA`;
}

/**
 * Cuándo se paga: "El 25 de cada mes"; otra frecuencia la nombra.
 * @param {import('../../../core/state.js').Compromiso} c
 */
function _sePaga(c) {
  const dia = Number(c.diaPago);
  if (!dia) return _esc(c.frecuencia ?? '');
  return !c.frecuencia || c.frecuencia === 'Mensual'
    ? `El ${dia} de cada mes`
    : `${_esc(c.frecuencia)}, el día ${dia}`;
}

/**
 * La línea bajo el monto: "Vence el miércoles 25", "Vence hoy", "Venció el
 * sábado 1" o "Pagado este mes". Lo vencido sale de `vencidosSinPagar`, como
 * la fila y la pastilla de la pestaña, para que los tres digan lo mismo.
 *
 * @param {import('../../../core/state.js').Compromiso} c
 * @param {string} prefijoMes 'YYYY-MM'
 * @returns {string}
 */
export function cuandoCompromiso(c, prefijoMes) {
  // GAS.14b (ADR 189 D2): un fijo dice su vencimiento real (el más antiguo
  // sin pago o el próximo), no el día de pago en el mes que se mira: un anual
  // ya pagado decía "Vence el martes 10" con una fecha pasada.
  if (c.tipo === 'fijo' && prefijoMes === hoy().slice(0, 7)) {
    const sit = situacionDelFijo(c, S.gastos ?? [], hoy());
    if (sit.fecha) {
      // En el mes en curso, con el día de la semana ("el jueves 5"); de otro
      // mes, con el mes ("el 15 de jul").
      const enEsteMes = sit.fecha.slice(0, 7) === prefijoMes;
      const cuando = enEsteMes
        ? formateadorFecha('es-CO', { weekday: 'long', day: 'numeric', timeZone: 'UTC' }).format(new Date(`${sit.fecha}T12:00:00Z`)).replace(/,/g, '')
        : fechaLegible(sit.fecha);
      if (sit.vencido) return `Venció el ${cuando}${sit.pendientes > 1 ? ` · ${sit.pendientes} pagos` : ''}`;
      if (sit.fecha === hoy()) return 'Vence hoy';
      if (!enEsteMes && estadoPagoMes(S.gastos ?? [], c, prefijoMes) === 'completo') return 'Pagado este mes';
      return `Vence el ${cuando}`;
    }
  }
  if (estadoPagoMes(S.gastos ?? [], c, prefijoMes) === 'completo') {
    return prefijoMes === hoy().slice(0, 7) ? 'Pagado este mes' : `Pagado en ${_MESES[Number(prefijoMes.slice(5, 7)) - 1]}`;
  }
  const [anio, mes] = prefijoMes.split('-').map(Number);
  const ultimo = new Date(anio, mes, 0).getDate();
  const dia = Math.min(Math.max(Number(c.diaPago) || 1, 1), ultimo);
  const iso = `${prefijoMes}-${String(dia).padStart(2, '0')}`;
  const fecha = formateadorFecha('es-CO', { weekday: 'long', day: 'numeric', timeZone: 'UTC' })
    .format(new Date(`${iso}T12:00:00Z`)).replace(/,/g, '');
  const v = vencidosSinPagar(S.compromisos ?? [], S.gastos ?? [], hoy()).find(x => x.id === c.id);
  // GAS.12b (ADR 187 D2): en el mes en curso, lo vencido se dice desde el
  // vencimiento más viejo y, si son varios, cuántos: "Venció el 15 de julio ·
  // 5 pagos", no el día de este mes.
  if (v?.desde && v.desde < hoy() && prefijoMes === hoy().slice(0, 7)) {
    const cuando = v.desde.startsWith(prefijoMes) ? fecha : fechaLegible(v.desde);
    const cuantos = c.tipo === 'fijo' && v.pendientes > 1 ? ` · ${v.pendientes} pagos` : '';
    return `Venció el ${cuando}${cuantos}`;
  }
  if (iso === hoy()) return 'Vence hoy';
  return v ? `Venció el ${fecha}` : `Vence el ${fecha}`;
}

/**
 * "Para pagar" en la ficha del pago (PAG.1, ADR 175 D2 y D3): la llave, el
 * número de cuenta y la referencia, cada uno con Copiar, que no cierra la
 * hoja. El documento y el número van enmascarados hasta tocarlos; con el ojo
 * de Por pagar cerrado, todo. Las mismas filas de "Para recibir" (MC.19).
 * @param {import('../../../core/state.js').Compromiso} c
 * @param {boolean} oculto
 * @returns {string} '' sin dato para pagar.
 */
export function htmlParaPagar(c, oculto) {
  const datos = datosDePago(c.datosPago);
  if (datos.length === 0) return '';
  const id = _esc(c.id);
  const quien = c.datosPago?.titular || c.descripcion;
  const filas = datos.map(d => {
    const texto = textoLlave(d.tipo, d.valor, { oculto });
    const enmascarado = texto !== textoLlave(d.tipo, d.valor, { ver: true });
    const valor = enmascarado && !oculto
      ? `<button type="button" class="detalle-cuenta__ver" data-action="pago-ver" data-id="${id}" data-dato="${d.dato}" aria-label="Ver ${_esc(nombreDatoPago(d.dato, quien))} completo">${_esc(texto)}</button>`
      : `<span class="detalle-cuenta__valor">${_esc(texto)}</span>`;
    return `
      <div class="detalle-gasto__dato detalle-cuenta__llave">
        <dt>${_esc(d.rotulo)}</dt>
        <dd>${valor}</dd>
        <button type="button" class="btn btn-ghost detalle-cuenta__copiar" data-action="pago-copiar"
                data-id="${id}" data-dato="${d.dato}" aria-label="Copiar ${_esc(nombreDatoPago(d.dato, quien))}">Copiar</button>
      </div>`;
  }).join('');
  const titular = c.datosPago?.titular ? ` a ${_esc(c.datosPago.titular)}` : '';
  // GAS.13c (ADR 188 D3): el fijo nombra el dato de su tipo, nunca "Para pagar".
  const rotulo = c.tipo === 'fijo'
    ? `${_esc(datoPagoDeFijo(c.categoria).cobra ? DATO_PAGO_FIJO_OTROS.rotulo : datoPagoDeFijo(c.categoria).rotulo)}${c.datosPago?.titular ? ` · ${_esc(c.datosPago.titular)}` : ''}`
    : `Para pagar${titular}`;
  return `
    <p class="detalle-cuenta__rotulo">${rotulo}</p>
    <dl class="detalle-gasto__datos detalle-cuenta__llaves">${filas}
    </dl>`;
}

/**
 * Los avances de una tarjeta en su hoja (AVC.1d, ADR 169 D6), del más nuevo al
 * más viejo: la fecha, a qué cuenta llegó y el monto, con "Deshacer". La
 * acción viaja por `registrar-abrir` (cierra la hoja y pregunta) con el id del
 * avance: `deshacerConConfirmacion` ya sabe deshacerlo y frenar lo que no se
 * puede (el dinero ya salió de la cuenta, la tarjeta ya se pagó por debajo).
 *
 * @param {import('../../../core/state.js').Compromiso} c
 * @param {(n: number) => string} m el monto, o su máscara con el ojo cerrado
 * @returns {string} '' si la tarjeta no tiene avances.
 */
function _htmlAvances(c, m) {
  const avances = (Array.isArray(c.avances) ? c.avances : [])
    .slice()
    .sort((a, b) => String(b.fecha).localeCompare(String(a.fecha)));
  if (avances.length === 0) return '';
  const cuenta = (id) => (S.cuentas ?? []).find(x => x.id === id)?.nombre;
  const filas = avances.map(a => {
    const destino = cuenta(a.cuentaId);
    const cuando = [fechaLegible(a.fecha), destino && `a ${destino}`].filter(Boolean).join(' · ');
    return `
      <div class="detalle-gasto__dato detalle-compromiso__avance">
        <dt>${_esc(cuando)}</dt>
        <dd>${m(Number(a.monto) || 0)}</dd>
        <button type="button" class="btn btn-ghost detalle-compromiso__deshacer" data-dom="compromisos"
                data-action="registrar-abrir" data-target-action="deshacer-avance" data-id="${_esc(a.id)}"
                aria-label="Deshacer el avance de ${_esc(fechaLegible(a.fecha))}">Deshacer</button>
      </div>`;
  }).join('');
  return `
    <p class="detalle-compromiso__rotulo detalle-compromiso__rotulo--avances">${avances.length === 1 ? 'Tu avance' : 'Tus avances'}</p>
    <dl class="detalle-gasto__datos detalle-compromiso__avances">${filas}
    </dl>`;
}

/** "diciembre de 2027" de 'YYYY-MM'. */
const _mesLargo = (mes) => `${_MESES[Number(mes.slice(5, 7)) - 1] ?? ''} de ${mes.slice(0, 4)}`;

/**
 * Las compras a cuotas de una tarjeta en su hoja (ADR 244): en qué cuota va
 * cada una, cuánto le falta y cuándo termina. Solo lectura: la tarjeta sigue
 * siendo una deuda (ADR 051 D2) y cada compra se edita en Gastos.
 *
 * @param {import('../../../core/state.js').Compromiso} c
 * @param {(n: number) => string} m el monto, o su máscara con el ojo cerrado
 * @returns {string} '' si la tarjeta no tiene compras con cuotas por pagar.
 */
function _htmlComprasACuotas(c, m) {
  const compras = comprasACuotas(c, S.gastos, hoy());
  if (compras.length === 0) return '';
  const filas = compras.map(x => {
    const va = x.vas === 0 ? `Empieza en ${_mesLargo(x.empieza)}` : `Cuota ${x.vas} de ${x.cuotas}`;
    return `
      <div class="detalle-gasto__dato detalle-compromiso__avance detalle-compromiso__compra">
        <dt>${_esc(x.nombre)} · ${_esc(va)}<span class="detalle-compromiso__compra-sub">Terminas en ${_esc(_mesLargo(x.termina))}</span></dt>
        <dd>${m(x.falta)}</dd>
      </div>`;
  }).join('');
  return `
    <p class="detalle-compromiso__rotulo detalle-compromiso__rotulo--avances">${compras.length === 1 ? 'Tu compra a cuotas' : 'Tus compras a cuotas'}</p>
    <dl class="detalle-gasto__datos detalle-compromiso__avances detalle-compromiso__compras">${filas}
    </dl>
    <p class="detalle-compromiso__compras-nota">Lo que falta de cada una, sin intereses: el banco los suma con la tasa de tu tarjeta.</p>`;
}

/**
 * Desde cuándo se paga un fijo y su último pago (GAS.14b, ADR 189 D2): el
 * motor los conoce y la hoja no los decía.
 * @param {import('../../../core/state.js').Compromiso} c
 * @returns {Array<[string, string]>}
 */
function _fechasDelFijo(c) {
  const sit = situacionDelFijo(c, S.gastos ?? [], hoy());
  return [
    sit.inicio && ['Desde', _esc(fechaLegible(sit.inicio))],
    ['Último pago', sit.ultimoPago ? _esc(fechaLegible(sit.ultimoPago)) : 'Todavía ninguno'],
  ].filter(Boolean);
}

/**
 * "Pausar o terminar" en la ficha del fijo (ETP.1, ADR 236 D3 a D6; PAU.1,
 * ADR 252 D2 a D4): sin fechas. Activo: "Pausar" y "Ya no lo pago" a la
 * vista, y saltar solo el próximo pago. En pausa: "Reanudar". Terminado:
 * "Volver a pagarlo". Las pausas que vienen se listan con "Quitar" y las
 * fechas (pausa por fechas, cada año, último pago) quedan plegadas en
 * "Programar con fechas". Los campos se leen al tocar el botón.
 * @param {import('../../../core/state.js').Compromiso} c
 * @returns {string}
 */
function _htmlEtapas(c) {
  const id = _esc(c.id);
  const hoyIso = hoy();
  const e = etapaDelFijo(c, hoyIso);
  const btn = (accion, texto, clase = 'btn btn-secondary', extra = '') => `
        <button type="button" class="${clase} ficha-fijo__etapa-btn" data-dom="compromisos" data-action="${accion}" data-id="${id}"${extra}>${texto}</button>`;
  let cabeza;
  if (e.estado === 'pausado') {
    const vuelve = proximoPagoParaSaltar({ ...c, pausas: pausasAlReactivar(c, hoyIso) }, hoyIso);
    cabeza = `
      <h3 class="ficha-fijo__etapas-t" id="ficha-fijo-etapas-t">En pausa</h3>
      <p class="ficha-fijo__etapas-estado">${_esc(textoEtapaFijo(c))}. No vence, no te avisa y no suma en tus gastos del mes.</p>${btn('fijo-reactivar', 'Reanudar', 'btn btn-primary')}${vuelve ? `
      <p class="ficha-fijo__etapas-sub">Si lo reanudas hoy, el próximo pago es el ${_esc(fechaLegible(vuelve))}.</p>` : ''}`;
  } else if (e.estado === 'terminado') {
    cabeza = `
      <h3 class="ficha-fijo__etapas-t" id="ficha-fijo-etapas-t">Ya no lo pagas</h3>
      <p class="ficha-fijo__etapas-estado">${_esc(textoEtapaFijo(c))}. Su historia se queda en Movimientos.</p>${btn('fijo-quitar-fin', 'Volver a pagarlo', 'btn btn-primary')}`;
  } else {
    const saltar = proximoPagoParaSaltar(c, hoyIso);
    const fin = textoEtapaFijo(c);
    cabeza = `
      <h3 class="ficha-fijo__etapas-t" id="ficha-fijo-etapas-t">¿Lo dejas de pagar un tiempo?</h3>
      <p class="ficha-fijo__etapas-estado">${fin ? `${_esc(fin)}. ` : ''}Al pausarlo no vence, no te avisa y no suma en tus gastos del mes.</p>
      <div class="ficha-fijo__etapas-dos">${btn('fijo-pausar-ya', 'Pausar')}${btn('fijo-terminar', 'Ya no lo pago')}
      </div>${saltar ? `
      <button type="button" class="ficha-fijo__etapas-abrir ficha-fijo__etapas-saltar" data-dom="compromisos" data-action="fijo-saltar" data-id="${id}"
              data-fecha="${_esc(saltar)}">Solo saltar el pago del ${_esc(fechaLegible(saltar))}</button>` : ''}`;
  }
  // ETP.2 (ADR 236 D8): la de cada año se lista siempre, con sus días sin año.
  const programadas = pausasDelFijo(c).filter(p => p.cadaAnio || p.desde > hoyIso).map(p => `
        <li class="ficha-fijo__pausa">
          <span>${p.cadaAnio ? `Cada año, del ${_esc(fechaDiaMes(p.desde))} al ${_esc(fechaDiaMes(p.hasta))}`
            : p.hasta === p.desde ? `El ${_esc(fechaLegible(p.desde))}` : p.hasta ? `Del ${_esc(fechaLegible(p.desde))} al ${_esc(fechaLegible(p.hasta))}` : `Desde el ${_esc(fechaLegible(p.desde))}, sin fecha final`}</span>
          <button type="button" class="btn btn-ghost" data-dom="compromisos" data-action="fijo-quitar-pausa" data-id="${id}" data-desde="${_esc(p.desde)}"
                  aria-label="${p.cadaAnio ? `Dejar de repetir la pausa del ${_esc(fechaDiaMes(p.desde))}` : `Quitar la pausa que empieza el ${_esc(fechaLegible(p.desde))}`}">Quitar</button>
        </li>`).join('');
  return `
    <section class="ficha-fijo__etapas" aria-labelledby="ficha-fijo-etapas-t">${cabeza}${programadas ? `
      <p class="ficha-fijo__etapas-sub">Pausas programadas</p>
      <ul class="ficha-fijo__pausas">${programadas}
      </ul>` : ''}
      <button type="button" class="ficha-fijo__etapas-abrir" data-dom="compromisos" data-action="fijo-etapas-mas"
              aria-expanded="false" aria-controls="ficha-fijo-etapas-mas">Programar con fechas</button>
      <div class="ficha-fijo__etapas-mas" id="ficha-fijo-etapas-mas" hidden>
        <p class="ficha-fijo__etapas-sub">Para lo que ya sabes cuándo pasa, como las vacaciones del transporte escolar.</p>
        <div class="form-group">
          <label for="fijo-pausa-desde" class="label">Pausar desde</label>
          <input id="fijo-pausa-desde" class="input" type="date" value="${_esc(hoyIso)}" />
        </div>
        <div class="form-group">
          <label for="fijo-pausa-hasta" class="label">Hasta <span class="form-optional">Opcional</span></label>
          <input id="fijo-pausa-hasta" class="input" type="date" aria-describedby="fijo-pausa-ayuda" />
          <p class="form-hint" id="fijo-pausa-ayuda">Sin fecha final, queda en pausa hasta que lo reanudes. En la pausa no vence ni te avisa.</p>
        </div>
        <label class="ficha-fijo__cada-anio">
          <input id="fijo-pausa-cada-anio" type="checkbox" />
          <span>Repetir cada año en estas fechas</span>
        </label>${btn('fijo-pausar', 'Pausar en esas fechas')}
        <div class="form-group">
          <label for="fijo-fecha-fin" class="label">Último pago</label>
          <input id="fijo-fecha-fin" class="input" type="date" value="${_esc(e.fin ?? '')}" aria-describedby="fijo-fin-ayuda" />
          <p class="form-hint" id="fijo-fin-ayuda">Después de esta fecha deja de vencer. Su historia se queda en Movimientos.</p>
        </div>${btn('fijo-fin', 'Guardar el último pago')}${e.fin && e.estado !== 'terminado' ? btn('fijo-quitar-fin', 'Quitar el último pago', 'btn btn-ghost') : ''}
      </div>
    </section>`;
}

/**
 * HTML de la hoja de un pago de Por pagar. El título lleva el id que nombra
 * a la hoja (`#modal-detalle-fila`, `aria-labelledby`).
 *
 * @param {import('../../../core/state.js').Compromiso} c
 * @param {{ prefijoMes: string, monto: number }} contexto el mes del bloque y
 *   lo que falta ese mes (lo mismo que dice la fila).
 * @returns {string}
 */
export function htmlDetalleCompromiso(c, { prefijoMes, monto }) {
  // GAS.15g (ADR 194 D3): el gasto fijo tiene su ficha del lienzo.
  if (c.tipo === 'fijo') return htmlDetalleFijo(c, { prefijoMes });
  // GAS.20g (ADR 209 D13): la ficha de una deuda es su papel.
  return htmlFichaDeuda(c, { prefijoMes, monto });
}

/**
 * Un renglón de la ficha de la deuda: se toca y abre "Editar deuda" en su
 * pregunta (`data-paso`: el id de la pregunta o el rótulo de lo opcional),
 * como las filas de la ficha del fijo.
 */
function _renglonDeuda(id, paso, contenido, { clase = 'papel__l papel__fila', etiqueta, alerta = false } = {}) {
  return `<button type="button" class="${clase}${alerta ? ' papel__fila--alerta' : ''}" data-dom="compromisos"
                data-action="registrar-abrir" data-target-action="editar-compromiso" data-id="${id}" data-paso="${_esc(paso)}"
                aria-label="${_esc(etiqueta)}">${contenido}</button>`;
}

/**
 * GAS.20g ([ADR 209](../../../../docs/DECISIONS/209-un-papel-para-cada-operacion.md)
 * D13): la ficha de una deuda, como el lienzo. Arriba, su nombre con la
 * papelera junto a la ✕. El papel "Deuda" (o "Deuda personal"): quién es,
 * "Te falta" y los renglones que se tocan para cambiarlos (la cuota del mes
 * con su vencimiento, cuándo se paga, la tasa; en una tarjeta, el cupo), y
 * lo opcional que falta en "Agrega si quieres". Abajo, "Abonar $410.000" y
 * "Ver sus pagos"; lo de pagar (la llave) y los avances de una tarjeta van
 * encima de los botones.
 *
 * @param {import('../../../core/state.js').Compromiso} c
 * @param {{ prefijoMes: string, monto: number }} contexto
 * @returns {string}
 */
export function htmlFichaDeuda(c, { prefijoMes, monto }) {
  const oculto = montosOcultos();
  const m = (n) => (oculto ? SALDO_MASCARA_CUENTA : f(n));
  const id = _esc(c.id);
  const persona = c.tipo === 'deuda-personal';
  const saldo = Number(c.saldoTotal) || 0;
  const mes = _MESES[Number(prefijoMes.slice(5, 7)) - 1] ?? '';
  const pagado = estadoPagoMes(S.gastos ?? [], c, prefijoMes) === 'completo';
  const saldada = saldo <= 0;
  const tarjeta = esTarjetaOperable(c);
  const corte = (clase) => `<div class="papel__corte papel__corte--${clase}" aria-hidden="true"></div>`;

  // Quién: la teja y dos renglones ("Libre inversión" / "Davivienda"; "Andrés" / "Familiar").
  const quien = quienPapelDeuda(c);
  const bancoTarjeta = String(c.descripcion ?? '').replace(/^tarjeta\s+(de\s+cr[eé]dito\s+)?/i, '').trim() || c.descripcion;
  const partida = !persona && quien.nombre !== c.descripcion;
  const pasoUno = persona ? 'nombre' : (partida ? 'credito' : 'entidad');
  const pasoDos = persona ? 'relacion' : (partida ? 'entidad' : 'credito');
  const lineaQuien = (paso, texto, clase) => _renglonDeuda(id, paso, `<span class="papel__v">${_esc(texto)}</span>`, {
    clase: `papel__l ${clase}`, etiqueta: `${texto}. Cambiar`,
  });

  // La cifra: lo que falta de toda la deuda; con el ojo cerrado, tapada.
  const cupo = Number(c.cupoTotal) || 0;
  const cifraDeuda = saldada || oculto
    ? `<span class="papel__k-cifra">Te falta</span><span class="papel__monto">${_esc(m(saldada ? 0 : saldo))}</span>${saldada ? '<span class="papel__sub">Sin saldo pendiente</span>' : ''}`
    : htmlCifraPapel('Te falta', saldo);
  // MCD.1e (ADR 210 D7): la tarjeta dice lo que te queda del cupo y, en el
  // medidor, lo que usaste.
  // Lo pagado (DEU.1): con abonos, la barra dice
  // cuánto llevas de toda la deuda y en cuántos pagos.
  const progreso = avanceDeDeuda(c, S.gastos);
  const medidorPagado = tarjeta || progreso.pagado <= 0 ? '' : htmlMedidorPapel({
    pct: progreso.pct,
    leyenda: `Llevas pagado <strong>${_esc(m(progreso.pagado))}</strong> de ${_esc(m(progreso.total))} en ${progreso.pagos} ${progreso.pagos === 1 ? 'pago' : 'pagos'}`,
  });
  const cifra = !tarjeta ? `${cifraDeuda}${medidorPagado}`
    : `${oculto ? `<span class="papel__k-cifra">Te queda disponible</span><span class="papel__monto">${_esc(m(0))}</span>` : htmlCifraPapel('Te queda disponible', Math.max(cupo - saldo, 0))}${htmlMedidorPapel({
      pct: cupo > 0 ? (saldo / cupo) * 100 : 0,
      leyenda: saldo > cupo ? `Pasaste el cupo por <strong>${_esc(m(saldo - cupo))}</strong>` : `Usaste <strong>${_esc(m(saldo))}</strong> de tu cupo`,
      alerta: saldo > cupo,
    })}`;

  // Cómo se paga.
  const forma = persona ? formaPagoDeDeuda(c) : 'cuota';
  const cuando = saldada ? '' : cuandoCompromiso(c, prefijoMes);
  const vencida = !pagado && !saldada && cuando.startsWith('Venció');
  const filas = [];
  if (forma === 'cuota' && monto > 0 && !saldada) {
    filas.push(_renglonDeuda(id, 'cuota', htmlFilaPapel({
      icono: 'i-saldo', rotulo: `Cuota de ${mes}`, valor: m(monto), sub: cuando, alerta: vencida, chev: true,
    }), { etiqueta: `Cuota de ${mes}: ${oculto ? 'monto oculto' : f(monto)}. ${cuando}. Cambiar`, alerta: vencida }));
  }
  const sePaga = forma === 'fecha'
    ? (fechaLargaDeuda(c.fechaInicio, { conDia: true }) ? `Todo el ${fechaLargaDeuda(c.fechaInicio, { conDia: true })}` : 'En una fecha')
    : forma === 'cuando' ? 'Cuando pueda' : _sePaga(c).replace(/<[^>]+>/g, '');
  const pasoSePaga = persona ? (forma === 'cuota' ? 'dia' : forma === 'fecha' ? 'fecha' : 'como') : 'dia';
  filas.push(_renglonDeuda(id, pasoSePaga, htmlFilaPapel({ icono: 'i-agenda', rotulo: 'Se paga', valor: sePaga, chev: true }),
    { etiqueta: `Se paga: ${sePaga}. Cambiar` }));

  // La tasa y lo opcional: con valor, un renglón; sin él, "Agrega si quieres".
  const tasaConocida = persona ? Number(c.tasa) > 0 : !(c.tasa === null || c.tasa === undefined || c.tasa === '');
  const rotuloTasa = persona ? 'Te cobra interés' : 'Tasa de interés';
  const agrega = [];
  if (tasaConocida) {
    const tasa = textoTasa(c);
    filas.push(_renglonDeuda(id, rotuloTasa, htmlFilaPapel({ icono: 'i-percent', rotulo: rotuloTasa, valor: tasa, chev: true }),
      { etiqueta: `${rotuloTasa}: ${tasa}. Cambiar` }));
  } else agrega.push(rotuloTasa);
  // Las cuotas que faltan: las que diste o, sin ellas, las que salen de tu
  // cuota y tu tasa ("Unas 8 cuotas"). Tocarlas deja escribir las exactas.
  const cuotas = saldada || tarjeta ? (Number(c.cuotasRestantes) || 0) : (progreso.cuotas ?? 0);
  if (!persona && cuotas > 0) {
    const valorCuotas = !progreso.estimadas ? `${cuotas} ${cuotas === 1 ? 'cuota' : 'cuotas'}`
      : cuotas === 1 ? 'Una cuota' : `Unas ${cuotas} cuotas`;
    filas.push(_renglonDeuda(id, 'Cuotas que faltan', htmlFilaPapel({ icono: 'i-recurring', rotulo: 'Cuotas que faltan', valor: valorCuotas, sub: progreso.estimadas ? 'Con tu cuota y tu tasa' : '', chev: true }),
      { etiqueta: `Cuotas que faltan: ${valorCuotas}. Cambiar` }));
  } else if (!persona && !tarjeta) agrega.push('Cuotas que faltan');
  // ADR 370: el corte y la cuota de manejo de la tarjeta.
  if (tarjeta) {
    const dato = (rotulo, valor, dicho = valor) => {
      if (!valor) { agrega.push(rotulo); return; }
      filas.push(_renglonDeuda(id, rotulo, htmlFilaPapel({ icono: 'i-agenda', rotulo, valor, chev: true }), { etiqueta: `${rotulo}: ${dicho}. Cambiar` }));
    };
    dato('Fecha de corte', c.diaCorte ? `El ${c.diaCorte} de cada mes` : '');
    dato('Cuota de manejo', c.cuotaManejo == null ? '' : c.cuotaManejo > 0 ? `${m(c.cuotaManejo)} al mes` : 'No te cobran', oculto && c.cuotaManejo > 0 ? 'monto oculto' : undefined);
  }
  const nota = String(c.nota ?? '').trim();
  if (nota) {
    filas.push(_renglonDeuda(id, 'Nota', htmlFilaPapel({ icono: 'i-nota', rotulo: 'Nota', valor: nota, chev: true }),
      { etiqueta: `Nota: ${nota}. Cambiar` }));
  } else agrega.push('Nota');
  const agregaHtml = agrega.length === 0 ? '' : `
          ${corte('puntos')}
          <p class="papel__agrega">Agrega si quieres</p>
          <div class="papel__agregar">${agrega.map(r => _renglonDeuda(id, r,
            `<span class="papel__mas-ico" aria-hidden="true"><svg class="icon" aria-hidden="true"><use href="#i-plus"/></svg></span><span class="papel__mas-t">${_esc(r)}${paraQueSirve(r) ? `<small class="papel__mas-s">${_esc(paraQueSirve(r))}</small>` : ''}</span>`,
            { clase: 'papel__mas', etiqueta: `Agregar: ${r}` })).join('')}
          </div>`;

  // Abajo: lo principal y lo demás.
  const boton = (accion, etiqueta, clase, extra = '') => `
        <button type="button" class="${clase}" data-dom="compromisos"
                data-action="registrar-abrir" data-target-action="${accion}" data-id="${id}"${extra}>${etiqueta}</button>`;
  const ico = (simbolo) => `<svg class="icon" aria-hidden="true"><use href="#${simbolo}"/></svg>`;
  const principal = saldada
    ? boton('archivar-compromiso', `${ico('i-check-circle')}Archivar esta deuda`, 'btn btn-primary')
    : pagado ? ''
      : boton('abrir-abono', `${ico('i-check-circle')}${tarjeta ? 'Pagar' : 'Abonar'}${monto > 0 && !oculto ? ` ${f(monto)}` : ''}`, 'btn btn-primary');
  const verPagos = (S.gastos ?? []).some(g => g.compromisoId === c.id && !g.consumoTC)
    ? boton('compromiso-ver-pagos', `${ico('i-doc')}Ver sus pagos`, 'btn btn-secondary') : '';
  const avance = tarjeta ? boton('abrir-avance', 'Sacar un avance', 'btn btn-secondary') : '';
  // GAS.9d (ADR 183 D4): fuera de Mis cuentas, la tarjeta lleva a donde se
  // administra; en Mis cuentas, a su deuda.
  const enCuentas = typeof location !== 'undefined' && location.hash.slice(1) === 'tesoreria';
  const ir = !tarjeta ? '' : `
        <button type="button" class="btn btn-ghost" data-action="${enCuentas ? 'tc-ver-deuda' : 'tc-ver-en-cuentas'}"
                data-id="${id}">${enCuentas ? 'Ver en Deudas' : 'Ver en Mis cuentas'}</button>`;
  const paraPagar = htmlParaPagar(c, oculto);
  const avances = _htmlAvances(c, m) + (tarjeta ? _htmlComprasACuotas(c, m) : '');
  const papelera = saldada ? '' : `
      <button type="button" class="btn btn-icon btn-ghost ficha-fijo__papelera" data-dom="compromisos"
              data-action="registrar-abrir" data-target-action="eliminar-compromiso" data-id="${id}" aria-label="Eliminar esta deuda">${ico('i-trash')}</button>`;

  return `
    <div class="ficha-fijo__cab ficha-deuda__cab">
      <div class="ficha-fijo__cab-txt">
        <h2 class="detalle-fila__titulo ficha-fijo__titulo" id="detalle-fila-titulo">${_esc(c.descripcion)}</h2>
      </div>${papelera}
    </div>
    <div class="form-papel ficha-papel" data-papel-color="frambuesa">
      <div class="papel-zona">
        <div class="papel" aria-label="${_esc(`Tu deuda: ${c.descripcion}`)}">
          <div class="papel__hoja">
          ${htmlFacturaSello(tarjeta ? 'Tarjeta de crédito' : persona ? 'Deuda personal' : 'Deuda')}
          ${corte('puntos')}${tarjeta ? `
          ${_renglonDeuda(id, 'cupo', htmlTarjetaPapel({ logo: quien.teja, banco: bancoTarjeta, cupo: m(cupo) }), {
            clase: 'papel__l papel__tarjeta', etiqueta: `${c.descripcion}, cupo ${oculto ? 'oculto' : f(cupo)}. Cambiar el cupo`,
          })}` : `
          <div class="papel__quien">
            <span class="papel__teja-caja" aria-hidden="true">${quien.teja}</span>
            <div class="papel__quien-txt">
              ${lineaQuien(pasoUno, quien.nombre, 'papel__l--n')}${quien.sub ? `
              ${lineaQuien(pasoDos, quien.sub, 'papel__l--s')}` : ''}
            </div>
          </div>`}
          ${tarjeta ? '' : corte('guiones')}
          ${_renglonDeuda(id, 'saldo', cifra, { clase: 'papel__l papel__cifra', etiqueta: tarjeta
            ? `Te queda disponible ${oculto ? 'un monto oculto' : f(Math.max(cupo - saldo, 0))}; usaste ${oculto ? 'un monto oculto' : f(saldo)}. Cambiar lo que debes`
            : `Te falta ${oculto ? 'un monto oculto' : f(saldo)}. Cambiar` })}
          ${corte('guiones')}
          <div class="papel__filas">${filas.join('')}
          </div>${agregaHtml}
          </div>
        </div>
      </div>
      <div class="papel-ranura" aria-hidden="true"></div>
      <div class="papel-teclado ficha-papel__bandeja">${paraPagar}${avances}
        <div class="ficha-papel__acciones">${principal}${verPagos}${tarjeta ? `
          <div class="ficha-papel__par">${avance}${ir}
          </div>` : `${avance}${ir}`}
        </div>
      </div>
    </div>`;
}

const _MES_CORTO = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];

/** "cada mes", "cada año"...: lo que dice el monto de un fijo según su frecuencia. */
const _CADA = {
  Diario: 'cada día', Semanal: 'cada semana', Quincenal: 'cada quincena', Mensual: 'cada mes',
  Bimestral: 'cada dos meses', Trimestral: 'cada tres meses', Semestral: 'cada seis meses', Anual: 'cada año', 'Única vez': 'una vez',
};

/**
 * Una fila de la ficha del fijo: el ícono, el rótulo, el valor y lo que hace
 * al tocarla (abre "Editar gasto fijo" en ese dato).
 */
function _filaFijo({ id, paso, icono, k, v, vacia = false, fin = '', etiqueta = '' }) {
  return `
        <button type="button" class="ficha-fijo__fila${vacia ? ' ficha-fijo__fila--vacia' : ''}" data-dom="compromisos"
                data-action="registrar-abrir" data-target-action="agenda-editar-fijo" data-id="${id}" data-paso="${_esc(paso)}"
                aria-label="${_esc(etiqueta || `${k}: ${String(v).replace(/<[^>]+>/g, '')}. Cambiar`)}">
          <span class="ficha-fijo__ico" aria-hidden="true">${icono}</span>
          <span class="ficha-fijo__txt"><span class="ficha-fijo__k">${k}</span><span class="ficha-fijo__v">${v}</span></span>
          ${fin || '<svg class="icon ficha-fijo__chev" aria-hidden="true"><use href="#i-chevron-right"/></svg>'}
        </button>`;
}

/**
 * GAS.15g ([ADR 194](../../../../docs/DECISIONS/194-el-historial-del-lienzo.md)
 * D3): la ficha de un gasto fijo, como la página 5 del lienzo. Arriba, el
 * nombre y "Gasto fijo · toca un dato para cambiarlo" con la papelera; el
 * papel "Gasto fijo" con la teja, el nombre, la categoría y lo que cuesta
 * "cada mes"; filas que abren "Editar gasto fijo" en su dato (cuándo se
 * paga, el débito automático, el dato para pagar, la nota); debajo, los
 * pagos de cada mes, "Registrar el pago de noviembre" y la salida a
 * Movimientos.
 *
 * @param {import('../../../core/state.js').Compromiso} c
 * @param {{ prefijoMes: string }} contexto
 * @returns {string}
 */
export function htmlDetalleFijo(c, { prefijoMes }) {
  const oculto = montosOcultos();
  const m = (n) => (oculto ? SALDO_MASCARA_CUENTA : f(n));
  const id = _esc(c.id);
  const mes = _MESES[Number(prefijoMes.slice(5, 7)) - 1] ?? '';
  const pagado = estadoPagoMes(S.gastos ?? [], c, prefijoMes) === 'completo';
  const ico = (simbolo) => `<svg class="icon" aria-hidden="true"><use href="#${simbolo}"/></svg>`;

  const cuentaDebito = c.debitoAutomatico ? (S.cuentas ?? []).find(x => x.id === c.cuentaDebitoId) : null;
  const debito = c.debitoAutomatico
    ? _filaFijo({
      id, paso: 'Pago automático', icono: ico('i-bolt'), k: 'Pago automático',
      v: cuentaDebito ? `<span class="ficha-fijo__banco">${bancoAvatar(cuentaDebito.banco, cuentaDebito.icono)}</span>Se descuenta de ${_esc(cuentaDebito.nombre)}` : 'Activado',
      fin: '<span class="ficha-fijo__interruptor ficha-fijo__interruptor--on" aria-hidden="true"></span>',
      etiqueta: `Pago automático: activado${cuentaDebito ? `, se descuenta de ${cuentaDebito.nombre}` : ''}. Cambiar`,
    })
    : (S.cuentas ?? []).some(x => x.activa !== false)
      // ADR 254 D1: apagado, dice para qué sirve.
      ? _filaFijo({ id, paso: 'Pago automático', icono: ico('i-bolt'), k: 'Pago automático', v: 'Desactivado. Actívalo si tu banco lo descuenta solo', vacia: true,
        fin: '<span class="ficha-fijo__interruptor" aria-hidden="true"></span>', etiqueta: 'Pago automático: desactivado. Cambiar' })
      : '';
  // Los datos para pagar (el contrato, la llave, la cuenta): cada uno se
  // cambia al tocarlo y se copia con su botón (PAG.1, ADR 175).
  const rotuloDato = datoPagoDeFijo(c.categoria).cobra ? DATO_PAGO_FIJO_OTROS.rotulo : datoPagoDeFijo(c.categoria).rotulo;
  const quien = c.datosPago?.titular || c.descripcion;
  const titular = c.datosPago?.titular ? _filaFijo({ id, paso: 'Para pagar', icono: ico('i-doc'), k: _esc(rotuloDato), v: _esc(c.datosPago.titular) }) : '';
  const paraPagar = titular + datosDePago(c.datosPago).map(dato => `${_filaFijo({
    id, paso: 'Para pagar', icono: titular ? '' : ico('i-doc'),
    k: _esc(dato.dato === 'referencia' ? rotuloDato : dato.rotulo), v: _esc(textoLlave(dato.tipo, dato.valor, { oculto })),
  })}
        <button type="button" class="btn btn-ghost ficha-fijo__copiar" data-action="pago-copiar" data-id="${id}" data-dato="${dato.dato}"
                aria-label="Copiar ${_esc(nombreDatoPago(dato.dato, quien))}">Copiar</button>`).join('');
  // USD.1: un cobro en dólares dice su valor y la tasa con que Finko lo pasa a pesos.
  // MON.1 (ADR 222): un cobro en otra moneda dice su valor, lo estimado en
  // pesos y de dónde sale la tasa.
  const cot = { tasa: c.tasaCambio, fecha: c.tasaFecha, fuente: c.tasaFuente, indirecta: c.tasaIndirecta };
  const enDolares = esFijoEnOtraMoneda(c)
    ? _filaFijo({ id, paso: 'moneda', icono: ico('i-saldo'), k: `En ${infoMoneda(c.moneda).nombre.toLowerCase()}`,
      v: _esc([`${textoEnMoneda(c.montoOriginal, c.moneda)}${oculto ? '' : ` ≈ ${f(Number(c.monto) || 0)}`}`, textoCotizacion(cot)].filter(Boolean).join(' · ')) })
    : '';
  const nota = String(c.nota ?? '').trim();
  const filaNota = _filaFijo({
    id, paso: 'Nota', icono: ico('i-nota'), k: 'Nota', v: nota ? _esc(nota) : 'Opcional', vacia: !nota,
    fin: `<span class="ficha-fijo__agregar">${nota ? 'Cambiar' : `${ico('i-plus')}Agregar`}</span>`,
    etiqueta: nota ? `Nota: ${nota}. Cambiar` : 'Agregar nota',
  });

  // Los pagos de cada mes, del más nuevo al más viejo (los dos últimos, como el lienzo).
  const cuenta = (cid) => (S.cuentas ?? []).find(x => x.id === cid)?.nombre ?? '';
  const pagos = (S.gastos ?? [])
    .filter(g => g.compromisoId === c.id && !g.consumoTC && typeof g.fecha === 'string')
    .sort((a, b) => b.fecha.localeCompare(a.fecha))
    .slice(0, 2);
  const listaPagos = pagos.length === 0 ? '' : `
    <ul class="ficha-fijo__pagos" aria-label="Sus pagos">${pagos.map(g => {
      const d = g.fecha.slice(0, 10);
      const nombreMes = _MESES[Number(d.slice(5, 7)) - 1] ?? '';
      const sub = [`Pagado el ${Number(d.slice(8, 10))} ${_MES_CORTO[Number(d.slice(5, 7)) - 1]}`, cuenta(g.cuentaId)].filter(Boolean).join(' · ');
      return `
      <li class="ficha-fijo__pago">
        <span class="ficha-fijo__chulo" aria-hidden="true">${ico('i-check')}</span>
        <span class="ficha-fijo__pago-txt"><span class="ficha-fijo__pago-mes">${_esc(nombreMes.charAt(0).toUpperCase() + nombreMes.slice(1))}</span><span class="ficha-fijo__pago-sub">${_esc(sub)}</span></span>
        <span class="ficha-fijo__pago-monto">${m(Number(g.monto) || 0)}</span>
      </li>`;
    }).join('')}
    </ul>`;

  // ETP.1 (ADR 236 D2): en pausa o terminado no hay pago que registrar.
  const registrar = pagado || etapaDelFijo(c, hoy()).estado !== 'activo' ? '' : `
    <button type="button" class="btn btn-primary ficha-fijo__registrar detalle-fila__accion" data-dom="compromisos"
            data-action="registrar-abrir" data-target-action="agenda-marcar-pagado-fijo" data-id="${id}" data-mes="${_esc(prefijoMes)}">Registrar el pago de ${_esc(mes)}</button>`;
  const vencido = prefijoMes === hoy().slice(0, 7)
    ? vencidosSinPagar(S.compromisos ?? [], S.gastos ?? [], hoy()).find(x => x.id === c.id && x.desde < hoy())
    : null;
  const porFuera = !vencido ? '' : `
    <button type="button" class="btn btn-secondary detalle-fila__accion" data-dom="compromisos"
            data-action="fijo-ya-pagado" data-id="${id}" data-mes="${_esc(prefijoMes)}"
            aria-label="Ya lo había pagado: anotar el del ${_esc(fechaLegible(vencido.desde))} sin mover dinero">Ya lo había pagado</button>`;
  const verPagos = pagos.length === 0 ? '' : `
    <button type="button" class="ficha-fijo__salida" data-dom="compromisos"
            data-action="registrar-abrir" data-target-action="compromiso-ver-pagos" data-id="${id}">Ver todos los pagos en Movimientos<svg class="icon" aria-hidden="true"><use href="#i-chevron-right"/></svg></button>`;

  const cada = _CADA[c.frecuencia || 'Mensual'] ?? `cada ${String(c.frecuencia ?? '').toLowerCase()}`;
  // SIT.2b (ADR 203 D7): lo que la fila ya no dice ("3 pagos de $92.000")
  // queda en la factura, en su renglón, cuando debe más de un pago.
  const nPend = Number(vencido?.pendientes) || 0;
  const pendiente = nPend > 1
    ? `<span class="ficha-fijo__pendiente">Pendiente: <span class="fk-unidad">${nPend} pagos</span> de <span class="fk-unidad">${m(Number(c.monto) || 0)}</span></span>`
    : '';
  return `
    <div class="ficha-fijo__cab">
      <div class="ficha-fijo__cab-txt">
        <h2 class="detalle-fila__titulo ficha-fijo__titulo" id="detalle-fila-titulo">${_esc(c.descripcion)}</h2>
        <p class="ficha-fijo__cab-sub">Gasto fijo</p>
      </div>
      <button type="button" class="btn btn-icon btn-ghost ficha-fijo__papelera" data-dom="compromisos"
              data-action="registrar-abrir" data-target-action="agenda-eliminar-fijo" data-id="${id}" aria-label="Eliminar este gasto fijo">${ico('i-trash')}</button>
    </div>
    <div class="factura ficha-fijo__factura">
      <div class="factura__papel ficha-fijo__papel">
        ${htmlFacturaSello('Gasto fijo')}
        <button type="button" class="ficha-fijo__cabeza" data-dom="compromisos" data-action="registrar-abrir" data-target-action="agenda-editar-fijo"
                data-id="${id}" data-paso="monto" aria-label="${_esc(c.descripcion)}, ${_esc(c.categoria ?? '')}, ${_esc(oculto ? 'monto oculto' : f(Number(c.monto) || 0))} ${cada}. Cambiar">
          <span class="ficha-fijo__teja" aria-hidden="true">${tejaCompromiso(c)}</span>
          <span class="ficha-fijo__nombre"><span class="ficha-fijo__nombre-t">${_esc(c.descripcion)}</span><span class="ficha-fijo__nombre-s">${_esc(c.categoria ?? '')}</span></span>
          <span class="ficha-fijo__cifra"><span class="ficha-fijo__monto">${m(Number(c.monto) || 0)}</span><span class="ficha-fijo__cada fk-unidad">${cada}</span></span>${pendiente}
        </button>
        <div class="ficha-fijo__filas">
          ${_filaFijo({ id, paso: 'cuando', icono: ico('i-agenda'), k: 'Se paga', v: _sePaga(c) })}${enDolares}${debito}${paraPagar}
        </div>
        <div class="ficha-fijo__filas ficha-fijo__filas--nota">${filaNota}
        </div>
        ${htmlFacturaBarras(c.id)}
      </div>
    </div>
    <p class="ficha__pista ficha-fijo__pista" aria-hidden="true">Toca un dato para cambiarlo.</p>${vencido ? `
    <p class="detalle-fila__cuando ficha-fijo__vencido">${_esc(nPend > 1 ? cuandoCompromiso(c, prefijoMes).split(' · ')[0] : cuandoCompromiso(c, prefijoMes))}</p>` : ''}${listaPagos}
    <div class="detalle-fila__acciones ficha-fijo__acciones">${registrar}${porFuera}${verPagos}
    </div>${_htmlEtapas(c)}`;
}
