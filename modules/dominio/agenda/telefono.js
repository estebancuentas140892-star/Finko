/**
 * agenda/telefono.js - el Calendario en el teléfono (ADR 211).
 *
 * Una herramienta de organización: la rejilla dice cuándo, la agenda dice qué
 * y cuánto, y el día se abre como una hoja de taco. Mismos datos y mismas
 * reglas que el escritorio: los mapas de eventos, `flujoDelMes`,
 * `pendientesDePagoDelMes` y el lote de Por pagar no cambian; cambia cómo se
 * presentan bajo 1024 px. Desde 1024 px sigue `view.js` (ADR 071).
 *
 * Puede leer S. No puede mutarlo.
 */

import { S } from '../../core/state.js';
import { f, esc as _esc, fechaLegible, traeEnlaceLargo } from '../../infra/utils.js';
import { tejaCategoria } from '../../infra/icons.js';
import { SALDO_MASCARA, SALDO_MASCARA_CUENTA } from '../../infra/render.js';
import { calcularAbonosDelMes, estadoPagoMes } from '../compromisos/logic.js';
import { montosOcultos } from '../../infra/privacidad.js';
import { vencimientoCubierto } from '../../infra/vencimientos.js';
import { flujoDelMes, totalEventosDelMes } from './logic.js';
import { iconoEvento, fraseLoProximo } from './listas.js';
import { htmlTinoSol } from '../../infra/ilustraciones.js';
import { htmlRecordatorioDelDia, htmlNuevoRecordatorioDelDia, htmlTusRecordatorios } from './hoja-recordatorio.js';

const _MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio',
  'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const _DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
const _CADA = { Mensual: 'cada mes', Quincenal: 'cada quincena', Semanal: 'cada semana', Diario: 'cada día', Anual: 'cada año', Bimestral: 'cada dos meses', Trimestral: 'cada tres meses', Semestral: 'cada seis meses' };
const _PALABRAS = ['cero', 'un', 'dos', 'tres', 'cuatro', 'cinco', 'seis', 'siete', 'ocho', 'nueve', 'diez'];

const _cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const _iso = (y, m, d) => `${y}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
const _dow = (y, m, d) => _DIAS[new Date(y, m, d).getDay()];

/** "un pago", "tres pagos", "12 pagos": hasta diez en palabras (D7). */
export function cuantos(n, singular, plural) {
  const num = n <= 10 ? _PALABRAS[n] : String(n);
  return `${num} ${n === 1 ? singular : plural}`;
}

/** "a, b y c". */
export function enLista(partes) {
  if (partes.length <= 1) return partes.join('');
  return `${partes.slice(0, -1).join(', ')} y ${partes.at(-1)}`;
}

/** Un chevron hacia atrás: el de adelante, volteado (como Análisis). */
const _chev = (atras = false) => `<svg class="icon${atras ? ' cal-chev--atras' : ''}" aria-hidden="true"><use href="#i-chevron-right"/></svg>`;

const _esIngreso = (e) => e?.tipo === 'ingreso';
const _esMeta = (e) => e?.tipo === 'meta';
const _esPago = (e) => e && !_esIngreso(e) && !_esMeta(e);
const _montoDe = (e) => Number(_esPago(e) && (e.tipo ?? 'fijo') !== 'fijo' ? e.cuotaMensual : e.monto) || 0;

/**
 * Si un pago de un día del mes ya está hecho (GAS.12b, ADR 187 D2): un fijo
 * por su vencimiento; una deuda por su mes. El mismo criterio de `view.js`.
 */
export function pagadoEnElDia(gastos, c, prefijo, dia) {
  if ((c.tipo ?? 'fijo') === 'fijo') return vencimientoCubierto(c, gastos, `${prefijo}-${String(dia).padStart(2, '0')}`);
  return estadoPagoMes(gastos, c, prefijo) === 'completo';
}

/**
 * El tiempo del mes visible respecto de hoy: 'curso', 'pasado' o 'futuro'
 * (D8), y el día de hoy si es el mes en curso.
 */
export function tiempoDelMes(year, month, hoyISO) {
  const hy = Number(hoyISO.slice(0, 4));
  const hm = Number(hoyISO.slice(5, 7)) - 1;
  const cuando = year === hy && month === hm ? 'curso'
    : (year < hy || (year === hy && month < hm)) ? 'pasado' : 'futuro';
  return { cuando, diaHoy: cuando === 'curso' ? Number(hoyISO.slice(8, 10)) : null };
}

// ── LA BANDA DEL MES (D2) ────────────────────────────────────────

/**
 * El total en el bosque, como los demás totales del teléfono: "Te queda en
 * diciembre" (o "Te falta"), Entra y Sale en dos pastillas y la frase de lo
 * próximo. En un mes por venir dice "Te quedaría"; en uno pasado, "Te quedó".
 */
function _htmlBanda({ eventos, year, month, hoyISO, atraso }) {
  const { cuando } = tiempoDelMes(year, month, hoyISO);
  const { entra, sale, queda, diaPrimeraSalida, diaPrimerIngreso } = flujoDelMes(eventos, atraso);
  if (entra <= 0 && sale <= 0) return '';
  const oculto = montosOcultos('agenda');
  const mes = _MESES[month];
  const falta = queda < 0;
  const verbo = cuando === 'futuro' ? (falta ? 'Te faltaría' : 'Te quedaría')
    : cuando === 'pasado' ? (falta ? 'Te faltó' : 'Te quedó')
      : (falta ? 'Te falta' : 'Te queda');
  const rotulo = `${verbo} en ${mes}`;

  let linea = '';
  if (cuando === 'curso') {
    linea = fraseLoProximo({ eventos, year, month, hoyISO, largo: true });
  } else if (cuando === 'futuro') {
    // Un mes que viene: cuándo empieza a salir y a entrar (D8). Uno pasado
    // ya no tiene "lo próximo".
    const partes = [];
    if (diaPrimeraSalida !== null) partes.push(`lo primero vence el ${diaPrimeraSalida}`);
    if (diaPrimerIngreso !== null) partes.push(`tu primer ingreso llega el ${diaPrimerIngreso}`);
    if (partes.length) linea = `${_cap(partes.join('; '))}.`;
    if (sale > 0) linea += `${linea ? ' ' : ''}Todo está programado: nada vence antes de su día.`;
  }

  const pastilla = (lado, k, v) => `
        <p class="cal-banda__pill">
          <span class="cal-banda__pill-ico cal-banda__pill-ico--${lado}" aria-hidden="true"><svg class="icon" aria-hidden="true"><use href="#i-${lado}"/></svg></span>
          <span class="cal-banda__pill-txt"><span class="cal-banda__pill-k">${k}</span><span class="cal-banda__pill-v">${oculto ? SALDO_MASCARA_CUENTA : f(v)}</span></span>
        </p>`;

  return `
    <section class="hero-agenda cal-banda portada" aria-label="${_esc(rotulo)}">
      <p class="hero-agenda__label">${rotulo}</p>
      <div class="cifra-y-ojo">
        <p class="hero-agenda__valor" data-cabe="tarjeta">${oculto ? SALDO_MASCARA : f(Math.abs(queda))}</p>
        <button class="hero-agenda__ojo" type="button" id="agenda-saldo-ojo"
                data-action="agenda-saldo-visibilidad"
                aria-pressed="${oculto}"
                aria-label="${oculto ? 'Mostrar tus saldos' : 'Ocultar tus saldos'}">
          <svg class="icon" aria-hidden="true"><use href="#i-eye${oculto ? '-off' : ''}"/></svg>
        </button>
      </div>
      <div class="cal-banda__pie">
        ${pastilla('entra', 'Entra', entra)}
        ${pastilla('sale', 'Sale', sale)}
      </div>
      ${linea ? `<p class="hero-agenda__linea">${linea}</p>` : ''}
    </section>`;
}

// ── EL MES (D1, D8) ──────────────────────────────────────────────

/**
 * Las marcas de un día (D1): qué pasa ese día, no de qué tipo es el pago.
 * Entra un ingreso, sale un pago, ya pagado y aporte a meta; hasta tres y
 * "+N". El orden pone primero lo que entra y al final el recordatorio.
 * MEJ.6c (ADR 292): los recordatorios propios van después, con su marca.
 */
export function marcasDelDia(evs, pagado, nRecordatorios = 0) {
  const marcas = [
    ...evs.filter(_esIngreso).map(() => 'entra'),
    ...evs.filter(e => _esPago(e) && !pagado(e)).map(() => 'sale'),
    ...evs.filter(e => _esPago(e) && pagado(e)).map(() => 'pagado'),
    ...evs.filter(_esMeta).map(() => 'meta'),
    ...Array.from({ length: Math.max(0, Number(nRecordatorios) || 0) }, () => 'aviso'),
  ];
  return { visibles: marcas.slice(0, 3), mas: Math.max(0, marcas.length - 3), presentes: new Set(marcas) };
}

/** El nombre accesible de un día: "Miércoles 2: tres pagos, dos vencidos". */
function _ariaDia({ y, m, d, evs, pagado, vencidos, esHoy, nRec = 0 }) {
  const nIng = evs.filter(_esIngreso).length;
  const pagos = evs.filter(_esPago);
  const nPag = pagos.filter(pagado).length;
  const nMeta = evs.filter(_esMeta).length;
  // "tres pagos, dos vencidos": el estado va pegado a los pagos.
  let deLosPagos = pagos.length > 0 ? cuantos(pagos.length, 'pago', 'pagos') : '';
  if (vencidos > 0) deLosPagos += `, ${cuantos(vencidos, 'vencido', 'vencidos')}`;
  else if (nPag > 0) deLosPagos += `, ${nPag === pagos.length ? (nPag === 1 ? 'ya pagado' : 'ya pagados') : cuantos(nPag, 'pagado', 'pagados')}`;
  const partes = [];
  if (nIng > 0) partes.push(nIng === 1 ? 'entra tu ingreso' : `entran ${cuantos(nIng, 'ingreso', 'ingresos')}`);
  if (deLosPagos) partes.push(deLosPagos);
  if (nMeta > 0) partes.push(cuantos(nMeta, 'aporte a meta', 'aportes a meta'));
  if (nRec > 0) partes.push(cuantos(nRec, 'recordatorio', 'recordatorios'));
  const dia = esHoy ? `Hoy, ${_dow(y, m, d)} ${d}` : `${_cap(_dow(y, m, d))} ${d}`;
  return `${dia}: ${partes.length ? enLista(partes) : 'nada'}`;
}

function _htmlMes({ eventos, year, month, hoyISO, diaSel, vencidosPorDia, pagado, recordatorios = {} }) {
  const { cuando, diaHoy } = tiempoDelMes(year, month, hoyISO);
  const diasEnMes = new Date(year, month + 1, 0).getDate();
  const inicio = (new Date(year, month, 1).getDay() + 6) % 7; // lunes primero
  const anterior = _MESES[(month + 11) % 12];
  const siguiente = _MESES[(month + 1) % 12];

  // El subtítulo cuenta lo del mes como la rejilla: pagos, ingresos y aportes.
  let nPagos = 0, nIng = 0, nMeta = 0, nRecs = 0;
  const presentes = new Set();
  const celdas = [];
  for (let i = 0; i < inicio; i++) celdas.push('<span class="cal-d cal-d--vacio" aria-hidden="true"></span>');
  for (let d = 1; d <= diasEnMes; d++) {
    const evs = eventos[d] ?? [];
    nIng += evs.filter(_esIngreso).length;
    nMeta += evs.filter(_esMeta).length;
    nPagos += evs.filter(_esPago).length;
    const nRec = (recordatorios[d] ?? []).length;
    nRecs += nRec;
    const pagadoDia = (e) => pagado(e, d);
    const { visibles, mas, presentes: p } = marcasDelDia(evs, pagadoDia, nRec);
    p.forEach(x => presentes.add(x));
    const esHoy = d === diaHoy;
    const venc = vencidosPorDia[d] ?? 0;
    const cls = ['cal-d',
      ((cuando === 'curso' && d < diaHoy) || cuando === 'pasado') && 'cal-d--pasado',
      esHoy && 'cal-d--hoy',
      evs.some(_esIngreso) && 'cal-d--ingreso',
      venc > 0 && 'cal-d--venc',
      d === diaSel && 'cal-d--abierto',
    ].filter(Boolean).join(' ');
    celdas.push(`<button type="button" class="${cls}" data-action="agenda-mostrar-dia" data-day="${d}" aria-label="${_esc(_ariaDia({ y: year, m: month, d, evs, pagado: pagadoDia, vencidos: venc, esHoy, nRec }))}"><span class="cal-d__n">${d}</span><span class="cal-d__m" aria-hidden="true">${visibles.map(x => `<span class="cal-m cal-m--${x}"></span>`).join('')}${mas ? `<span class="cal-d__mas">+${mas}</span>` : ''}</span></button>`);
  }

  const partes = [];
  if (nPagos > 0) partes.push(`${nPagos} ${nPagos === 1 ? 'pago' : 'pagos'}`);
  if (nIng > 0) partes.push(`${nIng} ${nIng === 1 ? 'ingreso' : 'ingresos'}`);
  if (nMeta > 0) partes.push(`${nMeta} ${nMeta === 1 ? 'aporte' : 'aportes'}`);
  if (nRecs > 0) partes.push(`${nRecs} ${nRecs === 1 ? 'recordatorio' : 'recordatorios'}`);
  const sub = partes.length ? enLista(partes) : 'Sin pagos ni ingresos';

  const hayVenc = Object.keys(vencidosPorDia).length > 0;
  const ley = [
    presentes.has('sale') && ['<span class="cal-m cal-m--sale"></span>', 'Sale un pago'],
    presentes.has('pagado') && ['<span class="cal-m cal-m--pagado"></span>', 'Ya pagado'],
    presentes.has('entra') && ['<span class="cal-m cal-m--entra"></span>', 'Entra un ingreso'],
    presentes.has('meta') && ['<span class="cal-m cal-m--meta"></span>', 'Aporte a meta'],
    presentes.has('aviso') && ['<span class="cal-m cal-m--aviso"></span>', 'Recordatorio'],
    hayVenc && ['<span class="cal-ley__c cal-ley__c--venc"></span>', 'Vencido'],
    cuando === 'curso' && presentes.size > 0 && ['<span class="cal-ley__c cal-ley__c--hoy"></span>', 'Hoy'],
  ].filter(Boolean);

  return `
    <section class="cal-mes" aria-label="${_cap(_MESES[month])} ${year}">
      <div class="cal-mes__cab">
        <button type="button" class="cal-mes__nav" data-action="agenda-prev-mes" aria-label="Mes anterior, ${anterior}">${_chev(true)}</button>
        <div class="cal-mes__t">
          <h2 class="cal-mes__n" tabindex="-1">${_cap(_MESES[month])} ${year}</h2>
          <p class="cal-mes__s">${sub}</p>
          ${cuando !== 'curso' ? '<button type="button" class="cal-mes__hoy" data-action="agenda-volver-hoy">Volver a hoy</button>' : ''}
        </div>
        <button type="button" class="cal-mes__nav" data-action="agenda-next-mes" aria-label="Mes siguiente, ${siguiente}">${_chev()}</button>
      </div>
      <div class="cal-semana" aria-hidden="true"><span>L</span><span>M</span><span>M</span><span>J</span><span>V</span><span>S</span><span>D</span></div>
      <div class="cal-rejilla" role="group" aria-label="Días de ${_MESES[month]}">${celdas.join('')}</div>
      ${ley.length ? `<div class="cal-ley" aria-label="Qué dice cada marca">${ley.map(([marca, txt]) => `<span class="cal-ley__i"><span class="cal-ley__marca" aria-hidden="true">${marca}</span>${txt}</span>`).join('')}</div>` : ''}
    </section>`;
}

// ── LA AGENDA (D3 a D5, D7) ──────────────────────────────────────

/** La línea de un pago: qué es y de dónde sale (un dato por renglón, R1 a R9). */
function _lineaPago(c) {
  const tipo = c.tipo ?? 'fijo';
  if (c.debitoAutomatico) {
    const cuenta = (S.cuentas ?? []).find(x => x.id === c.cuentaDebitoId);
    return cuenta ? `Pago automático desde ${_esc(cuenta.nombre)}` : 'Pago automático';
  }
  const cada = _CADA[c.frecuencia] ?? '';
  if (tipo === 'deuda-entidad') return `Cuota de deuda${cada ? `, ${cada}` : ''}`;
  if (tipo === 'deuda-personal') return 'Deuda con una persona';
  return `Gasto fijo${cada ? `, ${cada}` : ''}`;
}

function _lineaIngreso(ing) {
  const cuenta = ing.cuentaId ? (S.cuentas ?? []).find(c => c.id === ing.cuentaId) : null;
  return cuenta ? `Llega a ${_esc(cuenta.nombre)}` : `Ingreso${_CADA[ing.frecuencia] ? `, ${_CADA[ing.frecuencia]}` : ''}`;
}

/** La teja de un evento de la agenda: la del ingreso y la de la meta son las del lienzo. */
function _teja(e) {
  if (_esIngreso(e)) return tejaCategoria('i-trending-up', 'ingresos');
  if (_esMeta(e)) return tejaCategoria('i-metas', 'metas');
  return iconoEvento(e);
}

/**
 * Una fila de la agenda: teja, cifra arriba a la derecha, nombre a todo el
 * ancho y un dato por renglón. Abre su día.
 */
function _htmlEv(e, { dia, m, estado = '', linea, clase = '' }) {
  const ingreso = _esIngreso(e);
  const meta = _esMeta(e);
  const monto = _montoDe(e);
  const cifra = monto > 0 ? `${ingreso ? '+' : ''}${m(monto)}` : '';
  const cls = ingreso ? ' cal-ev__cifra--entra' : meta ? ' cal-ev__cifra--meta' : '';
  return `
        <button type="button" class="cal-ev${meta ? ' cal-ev--meta' : ''}${clase}" data-action="agenda-mostrar-dia" data-day="${dia}">
          <span class="cal-ev__teja" aria-hidden="true">${_teja(e)}</span>
          <span class="cal-ev__txt">
            ${cifra ? `<span class="cal-ev__cifra${cls}">${cifra}</span>` : ''}
            <span class="cal-ev__n${traeEnlaceLargo(e.descripcion) ? ' cal-ev__n--enlace' : ''}">${_esc(e.descripcion || (ingreso ? 'Ingreso' : meta ? 'Meta' : 'Sin nombre'))}</span>
            ${estado}
            <span class="cal-ev__l">${linea}</span>
          </span>
        </button>`;
}

const _est = (tono, icono, texto) => `<span class="cal-est cal-est--${tono}"><svg class="icon" aria-hidden="true"><use href="#${icono}"/></svg><span>${texto}</span></span>`;

/** El encabezado de un grupo: título, el tramo de fechas y lo que sale. */
function _htmlSec({ titulo, sub = '', suma = '', tono = '' }) {
  return `
    <div class="cal-sec">
      <div class="cal-sec__txt"><h2 class="cal-sec__t">${titulo}</h2>${sub ? `<p class="cal-sec__s">${sub}</p>` : ''}</div>
      ${suma ? `<p class="cal-sec__suma${tono ? ` cal-sec__suma--${tono}` : ''}">${suma}</p>` : ''}
    </div>`;
}

/**
 * Lo vencido primero (D3), con su suma en rojo y "Pagar los N" (el lote de
 * Por pagar), solo en el mes en curso. En un mes pasado se listan sin lote.
 */
function _htmlVencido({ vencidos, prefijo, m, cuando, diaHoy, year, month }) {
  if (vencidos.length === 0) return '';
  const total = vencidos.reduce((s, p) => s + (Number(p.monto) || 0), 0);
  const gastos = S.gastos ?? [];
  const filas = vencidos.map(p => {
    const c = (S.compromisos ?? []).find(x => x.id === p.id) ?? { id: p.id, descripcion: p.descripcion, tipo: p.tipo };
    const deAntes = p.desde && !p.desde.startsWith(prefijo);
    const diaVenc = deAntes ? null : p.dia;
    let cuandoTxt;
    if (deAntes) cuandoTxt = `Venció el ${fechaLegible(p.desde)}`;
    else if (cuando === 'pasado') cuandoTxt = `Venció el ${fechaLegible(`${prefijo}-${String(diaVenc).padStart(2, '0')}`)}`;
    else if (cuando === 'curso' && diaVenc === diaHoy - 1) cuandoTxt = `Venció ayer, ${_dow(year, month, diaVenc)} ${diaVenc}`;
    else cuandoTxt = `Venció el ${_dow(year, month, diaVenc)} ${diaVenc}`;
    if ((c.tipo ?? 'fijo') === 'fijo' && Number(p.periodos) > 1) cuandoTxt += `: ${p.periodos} pagos`;
    const deuda = (c.tipo ?? 'fijo') !== 'fijo';
    const abonado = deuda ? calcularAbonosDelMes(gastos, c.id, prefijo) : 0;
    const linea = deuda && abonado > 0
      ? `Abonaste <span class="cal-nb">${m(abonado)} de ${m(Number(c.cuotaMensual) || 0)}</span>`
      : _lineaPago(c);
    const dia = diaVenc ?? (Number(c.diaPago) || 1);
    return `<li>${_htmlEv({ ...c, monto: p.monto, cuotaMensual: p.monto }, {
      dia, m, estado: _est('peligro', 'i-alert', cuandoTxt), linea,
    })}</li>`;
  }).join('');
  const n = vencidos.length;
  const pie = cuando === 'curso' ? `
      <div class="cal-grupo__pie">
        <p>${n === 1 ? 'Se paga desde la cuenta que elijas.' : 'Se pagan juntos, desde la cuenta que elijas.'}</p>
        <button type="button" class="cal-pagar" data-action="compromisos-pagar-lote" data-mes="${_esc(prefijo)}"
                aria-label="${n === 1 ? 'Pagar este pago' : `Pagar juntos los ${n} pagos`}">${n === 1 ? 'Pagar' : `Pagar los ${n}`}</button>
      </div>` : '';
  return `
    ${_htmlSec({ titulo: 'Vencido', suma: `<span class="cal-cifra">${m(total)}</span>`, tono: 'peligro' })}
    <div class="cal-grupo">
      <ul class="cal-grupo__lista" role="list">${filas}</ul>${pie}
    </div>`;
}

/**
 * Lo que viene (D4), partido por tu próximo ingreso: "Antes de tu ingreso" y
 * "Desde tu ingreso del 15". Sin ingreso con fecha: "Esta semana" y "Más
 * adelante en diciembre". Encabezado por día y la fila R1 a R9.
 */
function _htmlLoQueViene({ eventos, year, month, hoyISO, m, pagado }) {
  const { cuando, diaHoy } = tiempoDelMes(year, month, hoyISO);
  if (cuando === 'pasado') return '';
  const desde = cuando === 'curso' ? diaHoy : 1;
  const ultimo = new Date(year, month + 1, 0).getDate();

  // Lo que queda por pasar, desde hoy: lo vencido ya quedó atrás y va en su
  // grupo; lo pagado se dobla al final.
  const dias = [];
  for (let d = desde; d <= ultimo; d++) {
    const evs = (eventos[d] ?? []).filter(e => !(_esPago(e) && pagado(e, d)));
    if (evs.length) dias.push({ d, evs: [...evs.filter(_esIngreso), ...evs.filter(_esPago), ...evs.filter(_esMeta)] });
  }
  if (dias.length === 0) return '';

  const diaIng = dias.find(x => x.evs.some(_esIngreso))?.d ?? null;
  const fecha = (d) => `${_dow(year, month, d)} ${d}`;
  const tramos = [];
  if (diaIng !== null) {
    const antes = dias.filter(x => x.d < diaIng);
    const despues = dias.filter(x => x.d >= diaIng);
    const delIng = cuando === 'curso' ? '' : ` del ${diaIng}`;
    if (antes.length) {
      tramos.push({
        titulo: `Antes de tu ingreso${delIng}`,
        sub: cuando === 'curso' ? `Hasta el ${fecha(diaIng - 1)}` : `Del ${fecha(desde)} al ${fecha(diaIng - 1)}`,
        dias: antes,
      });
    }
    tramos.push({
      titulo: diaIng === diaHoy ? 'Desde tu ingreso de hoy' : `Desde tu ingreso del ${diaIng}`,
      sub: `Hasta el ${fecha(ultimo)}`,
      dias: despues,
    });
  } else {
    // Sin ingreso con fecha: la semana en curso y lo demás del mes.
    const finSemana = cuando === 'curso' ? Math.min(ultimo, desde + ((7 - new Date(year, month, desde).getDay()) % 7)) : 0;
    const semana = dias.filter(x => x.d <= finSemana);
    const resto = dias.filter(x => x.d > finSemana);
    if (semana.length) tramos.push({ titulo: 'Esta semana', sub: `Hasta el ${fecha(finSemana)}`, dias: semana });
    if (resto.length) {
      tramos.push({
        titulo: cuando === 'curso' ? `Más adelante en ${_MESES[month]}` : _cap(_MESES[month]),
        sub: `Hasta el ${fecha(ultimo)}`,
        dias: resto,
      });
    }
  }

  let metaDicha = false;
  // "en 12 días" solo sobre tu próximo ingreso: es la fecha que parte la agenda.
  const diaProxIng = cuando === 'curso' ? (dias.find(x => x.d > diaHoy && x.evs.some(_esIngreso))?.d ?? null) : null;
  const htmlDia = ({ d, evs }) => {
    const esHoy = d === diaHoy;
    const manana = cuando === 'curso' && d === diaHoy + 1;
    const etiqueta = esHoy ? `<strong>Hoy</strong>, ${fecha(d)}`
      : manana ? `<strong>Mañana</strong>, ${fecha(d)}`
        : `<strong>${_cap(fecha(d))}</strong>`;
    const pagos = evs.filter(_esPago);
    let suma = '';
    if (d === diaProxIng) suma = `en ${d - diaHoy} ${d - diaHoy === 1 ? 'día' : 'días'}`;
    else if (pagos.length >= 3) suma = `${pagos.length} pagos, ${m(pagos.reduce((s, e) => s + _montoDe(e), 0))}`;
    const filas = evs.map(e => {
      if (_esIngreso(e)) return _htmlEv(e, { dia: d, m, linea: _lineaIngreso(e) });
      if (_esMeta(e)) {
        const linea = metaDicha ? 'Aporte sugerido' : 'Aporte sugerido: no cuenta en lo que sale';
        metaDicha = true;
        return _htmlEv(e, { dia: d, m, linea });
      }
      const deuda = (e.tipo ?? 'fijo') !== 'fijo';
      const prefijo = _iso(year, month, 1).slice(0, 7);
      const abonado = deuda ? calcularAbonosDelMes(S.gastos ?? [], e.id, prefijo) : 0;
      const linea = abonado > 0
        ? `Abonaste <span class="cal-nb">${m(abonado)} de ${m(Number(e.cuotaMensual) || 0)}</span>`
        : _lineaPago(e);
      const estado = esHoy ? _est('aviso', 'i-clock', 'Vence hoy') : '';
      return _htmlEv(e, { dia: d, m, estado, linea });
    }).join('');
    return `
      <section class="cal-ag__dia" aria-label="${_esc(esHoy ? `Hoy, ${fecha(d)}` : _cap(fecha(d)))}">
        <div class="cal-ag__fecha"><p class="cal-ag__f${esHoy ? ' cal-ag__f--hoy' : ''}">${etiqueta}</p>${suma ? `<p class="cal-ag__suma">${suma}</p>` : ''}</div>
        ${filas}
      </section>`;
  };

  return tramos.map(t => {
    const sale = t.dias.reduce((s, x) => s + x.evs.filter(_esPago).reduce((a, e) => a + _montoDe(e), 0), 0);
    return `
    ${_htmlSec({ titulo: t.titulo, sub: t.sub, suma: sale > 0 ? `<span class="cal-sec__s">Salen </span><span class="cal-cifra">${m(sale)}</span>` : '' })}
    <div class="cal-ag">${t.dias.map(htmlDia).join('')}</div>`;
  }).join('');
}

/** El estado de lo que se dobla al final: abierto o no (D5). */
let _pagadosAbiertos = false;
export function alternarPagados() { _pagadosAbiertos = !_pagadosAbiertos; }
export function cerrarPagados() { _pagadosAbiertos = false; }

/**
 * Lo ya pagado se dobla en una fila al final ("Ya pagaste 2 en diciembre:
 * Arriendo y Smart Fit", D5). Abierta, lista cada pago con su día.
 */
function _htmlPagados({ eventos, year, month, m, pagado }) {
  const vistos = new Set();
  const pagados = [];
  for (const [dRaw, evs] of Object.entries(eventos)) {
    const d = Number(dRaw);
    for (const e of evs ?? []) {
      if (!_esPago(e) || !pagado(e, d)) continue;
      const k = `${e.id}-${d}`;
      if (vistos.has(k)) continue;
      vistos.add(k);
      pagados.push({ e, d });
    }
  }
  if (pagados.length === 0) return '';
  pagados.sort((a, b) => a.d - b.d);
  const nombres = [...new Set(pagados.map(x => x.e.descripcion || 'Sin nombre'))];
  const n = pagados.length;
  const lista = _pagadosAbiertos ? `
    <div class="cal-ag cal-ag--pagado" id="cal-pagados">
      ${pagados.map(({ e, d }) => _htmlEv(e, {
    dia: d, m, clase: ' cal-ev--pagado',
    estado: _est('ok', 'i-check-circle', 'Ya lo pagaste'),
    linea: `${_cap(_dow(year, month, d))} ${d}`,
  })).join('')}
    </div>` : '';
  return `
    <button type="button" class="cal-pasado" data-action="agenda-ver-pagados" aria-expanded="${_pagadosAbiertos}" aria-controls="cal-pagados">
      <span class="cal-pasado__ico" aria-hidden="true"><svg class="icon" aria-hidden="true"><use href="#i-check"/></svg></span>
      <span class="cal-pasado__t">Ya pagaste ${n} en ${_MESES[month]}: <strong>${_esc(enLista(nombres))}</strong></span>
      <svg class="icon cal-pasado__chev" aria-hidden="true"><use href="#i-chevron-right"/></svg>
    </button>${lista}`;
}

// ── LA PANTALLA ──────────────────────────────────────────────────

/**
 * Sin nada con fecha (D9): Tino con su calendario, para qué sirve la pantalla
 * y por dónde se empieza. La rejilla va debajo, sin marcas.
 */
function _htmlVacio() {
  return `
    <section class="cal-vacio" aria-labelledby="cal-vacio-t">
      ${htmlTinoSol('con-calendario', { tamano: 128 })}
      <h2 class="cal-vacio__t" id="cal-vacio-t">Tus pagos del mes, en un solo lugar</h2>
      <p class="cal-vacio__s">Se llena solo con tus fijos, cuotas, ingresos y el plan de tus metas.</p>
      <button type="button" class="btn btn-primary cal-vacio__btn" data-action="comp-elegir-tipo-nuevo-ir" data-tipo="fijo">
        <svg class="icon" aria-hidden="true"><use href="#i-plus"/></svg>Agregar un pago fijo
      </button>
      <a class="cal-vacio__enlace" href="#tesoreria">Agregar tu ingreso fijo en Mis cuentas<svg class="icon" aria-hidden="true"><use href="#i-chevron-right"/></svg></a>
    </section>`;
}

/**
 * ORI.1e (ADR 215 D6): sin nada con fecha la rejilla se pliega a la semana de
 * hoy (la primera, en otro mes) y dice cuándo aparece el mes completo. Sin
 * flechas ni días que tocar: no hay nada que ver en otro mes ni en un día.
 *
 * @param {number} year
 * @param {number} month 0 a 11
 * @param {string} hoyISO
 * @returns {string}
 */
function _htmlSemanaVacia(year, month, hoyISO) {
  const { cuando, diaHoy } = tiempoDelMes(year, month, hoyISO);
  const inicio = (new Date(year, month, 1).getDay() + 6) % 7; // lunes primero
  const diasEnMes = new Date(year, month + 1, 0).getDate();
  const fila = Math.floor((inicio + (cuando === 'curso' ? diaHoy : 1) - 1) / 7);
  const celdas = [];
  for (let i = fila * 7; i < fila * 7 + 7; i++) {
    const d = i - inicio + 1;
    const esHoy = cuando === 'curso' && d === diaHoy;
    celdas.push(d >= 1 && d <= diasEnMes
      ? `<span class="cal-d${esHoy ? ' cal-d--hoy' : ''}"><span class="cal-d__n">${d}</span></span>`
      : '<span class="cal-d cal-d--vacio"></span>');
  }
  return `
    <section class="cal-mes cal-mes--semana" aria-labelledby="cal-semana-t">
      <h2 class="cal-mes__n" id="cal-semana-t">${_cap(_MESES[month])} ${year}</h2>
      <div class="cal-semana" aria-hidden="true"><span>L</span><span>M</span><span>M</span><span>J</span><span>V</span><span>S</span><span>D</span></div>
      <div class="cal-rejilla" aria-hidden="true">${celdas.join('')}</div>
      <p class="cal-mes__nota">El mes completo aparece cuando haya algo con fecha.</p>
    </section>`;
}

/**
 * El Calendario del teléfono: la banda, el mes y la agenda (D1 a D5, D8 y
 * D9).
 *
 * @param {{ eventos: Record<number, any[]>, year: number, month: number, hoyISO: string,
 *   diaSel: number|null, vencidosPorDia: Record<number, number>, sinNada?: boolean,
 *   lote: Array<{ id: string, estado?: string, monto: number, dia: number, desde?: string|null, periodos?: number, tipo?: string, descripcion?: string }>,
 *   pendientes: Array<{ id: string, monto: number, dia: number, tipo?: string, descripcion?: string }> }} p
 * @returns {string}
 */
export function htmlCalendarioTelefono({ eventos, year, month, hoyISO, diaSel, vencidosPorDia, lote, atraso = 0, pendientes, sinNada = false, recordatorios = {}, listaRecordatorios = [] }) {
  const oculto = montosOcultos('agenda');
  const m = (n) => (oculto ? SALDO_MASCARA_CUENTA : f(n));
  const prefijo = _iso(year, month, 1).slice(0, 7);
  const gastos = S.gastos ?? [];
  const pagado = (e, d) => _esPago(e) && pagadoEnElDia(gastos, e, prefijo, d);
  const { cuando, diaHoy } = tiempoDelMes(year, month, hoyISO);
  const mes = _htmlMes({ eventos, year, month, hoyISO, diaSel, vencidosPorDia, pagado, recordatorios });
  // MEJ.6c (ADR 292): "Tus recordatorios" cierra la pantalla en todos los casos.
  const tuyos = htmlTusRecordatorios(listaRecordatorios, hoyISO);

  if (sinNada) return `${_htmlVacio()}${_htmlSemanaVacia(year, month, hoyISO)}${tuyos}`;
  if (totalEventosDelMes(eventos) === 0 && !(atraso > 0)) {
    // D9: un mes despejado conserva la rejilla y lo dice. Con algo atrasado de
    // antes no está despejado (ADR 402).
    return `${mes}
    <p class="cal-despejado"><span class="cal-pasado__ico" aria-hidden="true"><svg class="icon" aria-hidden="true"><use href="#i-check"/></svg></span><span><strong>${_cap(_MESES[month])} está despejado.</strong> No hay pagos ni ingresos con fecha este mes.</span></p>${tuyos}`;
  }

  // Lo vencido del mes en curso es el del lote (`pagosPendientesDelMes`), el
  // mismo de la pastilla de Por pagar; en un mes pasado, lo que quedó sin
  // pagar (`pendientesDePagoDelMes`, el de los días en rojo), sin lote (D8).
  const vencidos = cuando === 'curso' ? (lote ?? []).filter(p => p.estado === 'vencido')
    : cuando === 'pasado' ? [...(pendientes ?? [])].sort((a, b) => a.dia - b.dia)
      : [];

  return `
    ${_htmlBanda({ eventos, year, month, hoyISO, atraso })}
    ${mes}
    <div class="cal-agenda">
      ${_htmlVencido({ vencidos, prefijo, m, cuando, diaHoy, year, month })}
      ${_htmlLoQueViene({ eventos, year, month, hoyISO, m, pagado })}
      ${_htmlPagados({ eventos, year, month, m, pagado })}
    </div>
    ${tuyos}`;
}

// ── EL DÍA COMO HOJA DE TACO (D6, D7, D9) ────────────────────────

const _DIA_CORTO = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];

/** Cuántos días hay de hoy a ese día (negativo si ya pasó). */
function _diasDesdeHoy(year, month, dia, hoyISO) {
  const hoyD = new Date(Number(hoyISO.slice(0, 4)), Number(hoyISO.slice(5, 7)) - 1, Number(hoyISO.slice(8, 10)));
  return Math.round((new Date(year, month, dia) - hoyD) / 86_400_000);
}

/** La relación con hoy, en la etiqueta del taco: "Hoy", "Ayer", "En 12 días". */
function _relacion(dif) {
  if (dif === 0) return 'Hoy';
  if (dif === 1) return 'Mañana';
  if (dif === -1) return 'Ayer';
  return dif > 1 ? `En ${dif} días` : `Hace ${-dif} días`;
}

/**
 * Un salto al día anterior o siguiente con algo, dentro del mes (D6):
 * "‹ Jue 10" y "Mar 22 ›". Hoy se dice "Hoy".
 */
function _htmlSalto({ year, month, dia, diaHoy, lado }) {
  if (dia === null) return '';
  const esHoy = dia === diaHoy;
  const corto = esHoy ? 'Hoy' : `${_DIA_CORTO[new Date(year, month, dia).getDay()]} ${dia}`;
  const largo = `${esHoy ? 'hoy, ' : ''}${_dow(year, month, dia)} ${dia}`;
  const atras = lado === 'atras';
  return `<button type="button" class="taco-salto${atras ? '' : ' taco-salto--der'}" data-action="agenda-saltar-dia" data-day="${dia}"
            aria-label="Día ${atras ? 'anterior' : 'siguiente'} con algo: ${largo}">${atras ? _chev(true) : ''}${corto}${atras ? '' : _chev()}</button>`;
}

/**
 * Un pago en el taco: su estado con verbo y día entero (D7), qué es y de
 * dónde sale. Lleva a Por pagar, la lente dueña de los pagos (ficha 08).
 */
function _htmlTevPago(c, { vencido, pagado, dif, m, abonado, prefijo }) {
  const deuda = (c.tipo ?? 'fijo') !== 'fijo';
  const cuota = _montoDe(c);
  const desc = _esc(c.descripcion || 'Sin nombre');
  const cuenta = c.debitoAutomatico ? (S.cuentas ?? []).find(x => x.id === c.cuentaDebitoId) : null;
  let est = '';
  let linea = _lineaPago(c);
  let aria = '';
  if (pagado) {
    est = _estTaco('ok', 'i-check-circle', 'Ya lo pagaste');
    aria = 'ya lo pagaste';
    if (c.debitoAutomatico) linea = cuenta ? `Se debitó solo de ${_esc(cuenta.nombre)}` : 'Se debitó solo';
  } else if (vencido) {
    if (deuda && abonado > 0) {
      const falta = Math.max(0, cuota - abonado);
      est = _estTaco('rojo', 'i-alert', `Te faltan <span class="cal-nb">${m(falta)}</span>`);
      linea = `Abonaste <span class="cal-nb">${m(abonado)} de ${m(cuota)}</span>`;
      aria = `abonaste ${m(abonado)}, te faltan ${m(falta)}`;
    } else {
      const cuando = dif === -1 ? 'Venció ayer' : `Venció el ${fechaLegible(`${prefijo}-${String(c.dia).padStart(2, '0')}`)}`;
      est = _estTaco('rojo', 'i-alert', cuando);
      aria = cuando.toLowerCase();
    }
  } else {
    if (dif === 0) { est = _estTaco('ambar', 'i-clock', 'Vence hoy'); aria = 'vence hoy'; }
    if (c.debitoAutomatico) {
      const solo = cuenta ? `Se debita solo de ${_esc(cuenta.nombre)}` : 'Se debita solo';
      if (!est) { est = _estTaco('', 'i-recurring', solo); aria = `débito automático${cuenta ? ` desde ${_esc(cuenta.nombre)}` : ''}`; }
      linea = _lineaPago({ ...c, debitoAutomatico: false });
    }
    if (deuda && abonado > 0) linea = `Abonaste <span class="cal-nb">${m(abonado)} de ${m(cuota)}</span>`;
  }
  const etiqueta = [desc, m(cuota), aria].filter(Boolean).join(', ');
  return `
          <button type="button" class="tev${pagado ? ' tev--pagado' : ''}" data-action="agenda-ver-en-por-pagar" data-id="${_esc(c.id)}"
                  aria-label="${etiqueta}. Ver en ${deuda ? 'Gastos › Deudas' : 'Gastos › Fijos'}">
            <span class="tev__teja" aria-hidden="true">${_teja(c)}</span>
            <span class="tev__txt">
              <span class="tev__cifra">${m(cuota)}</span>
              <span class="${_claseTev(c.descripcion)}">${desc}</span>
              ${est}
              <span class="tev__l">${linea}</span>
            </span>
            <svg class="icon tev__chev" aria-hidden="true"><use href="#i-chevron-right"/></svg>
          </button>`;
}

/** Un nombre pegado (un enlace, sin espacios) baja debajo de su cifra. */
const _claseTev = nombre => `tev__n${traeEnlaceLargo(nombre) ? ' tev__n--enlace' : ''}`;

/** El estado de un pago sobre el papel: los tonos del papel, no los de la app. */
const _estTaco = (tono, icono, texto) => `<span class="tev__est${tono ? ` tev__est--${tono}` : ''}"><svg class="icon" aria-hidden="true"><use href="#${icono}"/></svg><span>${texto}</span></span>`;

function _htmlTevIngreso(ing, m) {
  const desc = _esc(ing.descripcion || 'Ingreso');
  const cada = _CADA[ing.frecuencia];
  const cuenta = ing.cuentaId ? (S.cuentas ?? []).find(c => c.id === ing.cuentaId) : null;
  return `
          <div class="tev">
            <span class="tev__teja" aria-hidden="true">${_teja(ing)}</span>
            <div class="tev__txt">
              ${Number(ing.monto) > 0 ? `<span class="tev__cifra tev__cifra--entra">+${m(Number(ing.monto))}</span>` : ''}
              <p class="${_claseTev(ing.descripcion)}">${desc}</p>
              <span class="tev__l">Ingreso fijo${cada ? `, ${cada}` : ''}</span>
              ${cuenta ? `<span class="tev__l">Llega a ${_esc(cuenta.nombre)}</span>` : ''}
              <div class="tev__acc">
                <button type="button" class="taco-btn taco-btn--azul" data-action="agenda-distribuir-ingreso"
                        aria-label="Distribuir el ingreso ${desc} entre tus objetivos">Distribuir</button>
              </div>
            </div>
          </div>`;
}

function _htmlTevMeta(meta, m) {
  const desc = _esc(meta.descripcion || 'Meta');
  return `
          <div class="tev tev--meta">
            <span class="tev__teja" aria-hidden="true">${_teja(meta)}</span>
            <div class="tev__txt">
              ${Number(meta.monto) > 0 ? `<span class="tev__cifra tev__cifra--meta">${m(Number(meta.monto))}</span>` : ''}
              <p class="${_claseTev(meta.descripcion)}">${desc}</p>
              <span class="tev__l">Aporte sugerido a tu meta</span>
              <span class="tev__l">No cuenta en lo que sale</span>
              <div class="tev__acc">
                <button type="button" class="taco-btn taco-btn--morado" data-action="abonar-meta" data-id="${_esc(meta.id)}"
                        aria-label="Aportar a ${desc}">Aportar</button>
              </div>
            </div>
          </div>`;
}

/**
 * El día como una hoja de taco (D6): lomo índigo con dos anillas, el número
 * grande, la relación con hoy, Entra y Sale en pares (y "Falta pagar" si
 * algo venció), cada pago con su estado y la salida de cada tipo. Un día
 * sin nada dice lo siguiente con fecha y lleva a él (D9). Papel crema en
 * los dos temas.
 *
 * @param {{ eventos: Record<number, any[]>, year: number, month: number, dia: number, hoyISO: string }} p
 * @returns {string}
 */
export function htmlTacoDia({ eventos, year, month, dia, hoyISO, recordatorios = {} }) {
  const oculto = montosOcultos('agenda');
  const m = (n) => (oculto ? SALDO_MASCARA_CUENTA : f(n));
  const prefijo = _iso(year, month, 1).slice(0, 7);
  const gastos = S.gastos ?? [];
  const { cuando, diaHoy } = tiempoDelMes(year, month, hoyISO);
  const dif = _diasDesdeHoy(year, month, dia, hoyISO);
  const evs = eventos[dia] ?? [];
  const recs = recordatorios[dia] ?? [];
  const ultimo = new Date(year, month + 1, 0).getDate();
  const conAlgo = (d) => (eventos[d] ?? []).length > 0 || (recordatorios[d] ?? []).length > 0;
  let ant = null;
  let sig = null;
  for (let d = dia - 1; d >= 1; d--) if (conAlgo(d)) { ant = d; break; }
  for (let d = dia + 1; d <= ultimo; d++) if (conAlgo(d)) { sig = d; break; }

  const pagos = evs.filter(_esPago);
  const pagado = (c) => pagadoEnElDia(gastos, c, prefijo, dia);
  // Vencido: lo de antes de hoy sin pagar (lo de hoy todavía no vence).
  const yaPaso = cuando === 'pasado' || (cuando === 'curso' && dia < diaHoy);
  const abonos = new Map(pagos.map(c => [c.id, (c.tipo ?? 'fijo') !== 'fijo' ? calcularAbonosDelMes(gastos, c.id, prefijo) : 0]));
  const vencidos = yaPaso ? pagos.filter(c => !pagado(c)) : [];
  const falta = vencidos.reduce((s, c) => s + Math.max(0, _montoDe(c) - (abonos.get(c.id) ?? 0)), 0);

  const tono = dif < 0 && vencidos.length > 0 ? ' p-tag--rojo' : '';
  const cabeza = `
        <div class="taco__fecha">
          <p class="taco__num" aria-hidden="true">${dia}</p>
          <div class="taco__dia">
            <h2 class="taco__sem cal-detail__title" id="cal-detail-titulo" tabindex="-1">${_cap(_dow(year, month, dia))}<span class="sr-only"> ${dia} de ${_MESES[month]}</span></h2>
            <p class="taco__mes">${_MESES[month]} de ${year}</p>
            <p class="p-tag${tono}">${_relacion(dif)}</p>
          </div>
        </div>`;

  // MEJ.6c (ADR 292): hoy o un día que viene ofrecen un recordatorio nuevo.
  const nuevo = dif >= 0 ? htmlNuevoRecordatorioDelDia(_iso(year, month, dia)) : '';
  const filasRec = recs.map(htmlRecordatorioDelDia).join('');

  let cuerpo;
  if (evs.length === 0 && recs.length === 0) {
    // D9: el día vacío dice lo siguiente con fecha y lleva a él.
    let ir = '';
    if (sig !== null) {
      const e = eventos[sig]?.[0] ?? { descripcion: recordatorios[sig][0].concepto };
      const monto = _montoDe(e);
      const cifra = monto > 0 ? `, <span class="cal-nb">${_esIngreso(e) ? '+' : ''}${m(monto)}</span>` : '';
      ir = `
        <button type="button" class="taco-ir" data-action="agenda-saltar-dia" data-day="${sig}">
          <span class="taco-ir__txt">Lo siguiente con fecha<strong>${_cap(_dow(year, month, sig))} ${sig}: ${_esc(e.descripcion || 'Sin nombre')}${cifra}</strong></span>
          <svg class="icon" aria-hidden="true"><use href="#i-chevron-right"/></svg>
        </button>`;
    }
    cuerpo = `
        <p class="taco__vacio">No hay pagos ni ingresos este día.</p>${ir}${nuevo}`;
  } else {
    const { entra, sale } = flujoDelMes({ [dia]: evs });
    const nPagos = pagos.length;
    const par = (k, v, s = '', clase = '') => `<p class="par${clase}"><span class="par__k">${k}</span><span class="par__v">${v}</span>${s ? `<span class="par__s">${s}</span>` : ''}</p>`;
    const pares = [
      entra > 0 && par('Entra', `+${m(entra)}`, '', ' par--entra'),
      sale > 0 && par('Sale', m(sale), nPagos > 1 ? `en ${nPagos} pagos` : ''),
      falta > 0 && par('Falta pagar', m(falta), `${vencidos.length} ${vencidos.length === 1 ? 'vencido' : 'vencidos'}`, ' par--falta'),
    ].filter(Boolean).join('');
    const filas = [
      ...evs.filter(_esIngreso).map(e => _htmlTevIngreso(e, m)),
      // Lo que falta primero; lo ya pagado al final.
      ...[...pagos.filter(c => !pagado(c)), ...pagos.filter(pagado)].map(c => _htmlTevPago({ ...c, dia }, {
        vencido: vencidos.includes(c), pagado: pagado(c), dif, m, abonado: abonos.get(c.id) ?? 0, prefijo,
      })),
      ...evs.filter(_esMeta).map(e => _htmlTevMeta(e, m)),
    ].join('') + filasRec;
    const nota = nPagos === 0 ? ''
      : vencidos.length > 0 ? 'Lo vencido se paga en Gastos, junto o uno por uno. Al volver, este día sigue abierto.'
        : 'Los pagos se marcan en Gastos. Al volver, este día sigue abierto.';
    cuerpo = `
        ${pares ? `<div class="taco__pares">${pares}</div>` : ''}
        <div class="taco__corte" aria-hidden="true"></div>
        ${filas}
        ${nota ? `<p class="taco__nota">${nota}</p>` : ''}${nuevo}`;
  }

  return `
    <section class="taco-dia" aria-labelledby="cal-detail-titulo">
      <div class="taco-dia__saltos">
        ${_htmlSalto({ year, month, dia: ant, diaHoy, lado: 'atras' })}
        ${_htmlSalto({ year, month, dia: sig, diaHoy, lado: 'adelante' })}
      </div>
      <div class="taco">
        <div class="taco__lomo" aria-hidden="true"><span class="taco__anilla taco__anilla--i"></span><span class="taco__anilla taco__anilla--d"></span></div>
        <div class="taco__hoja">${cabeza}${cuerpo}
        </div>
      </div>
    </section>`;
}
