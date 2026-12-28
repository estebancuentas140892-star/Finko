/**
 * atencion-hoy.js - lo que Inicio reúne de los avisos del motor.
 *
 * En el teléfono junta los pagos, lo que falta, los avisos de hoy, los datos a
 * medias, el consejo y las novedades, y los reparte en Urgente, Pendientes y
 * Consejos, una cosa a la vez ([ADR 309](../../docs/DECISIONS/309-inicio-por-grupos.md)).
 * En escritorio pinta "Novedades": lo que no pide nada hoy sino que conviene
 * saber (una reserva o una meta que se completó, el respaldo, las
 * suscripciones; ADR 149 D2).
 *
 * - La clase de un aviso es su sección de origen (`seccion` del motor), la
 *   misma granularidad del interruptor de Ajustes (CFG.3c).
 * - "Hoy es hoy" (ADR 099 D2): lo que apunta a una fecha futura no entra; los
 *   pagos de la semana los cuenta `pagosDeInicio()`.
 * - No hay acción nueva de dominio: "Distribuir" es `distribuir-desde-inicio`,
 *   "Aportar" es `ahorro-nuevo-aporte` (ADR 214 D2) y "Ver" navega.
 *
 * Los paneles de escritorio siguen en el DOM; responsive.css decide cuál se ve.
 */

import { S, EventBus } from '../core/state.js';
import { save } from '../core/storage.js';
import { f, esc, hoy, fechaLegible } from '../infra/utils.js';
import { icon } from '../infra/icons.js';
import { bancoAvatar, logoDeEntidad } from '../infra/bancos.js';
import { avisosDeHoy } from '../infra/avisos.js';
import { tejaDePago } from '../infra/fila-pago.js';
import { calcularTotalCuentas } from '../dominio/tesoreria/logic/cuentas.js';
import { repetidos } from '../dominio/gastos/logic.js';
import { tituloCompromiso } from '../dominio/ahorro/logic.js';
import {
  textoEstadoObligacion, diasRestantesDeAviso, resumenObligaciones,
  fraseObligaciones, detalleObligaciones, tituloObligaciones,
} from '../infra/estado-obligacion.js';
import { registrarRender, programarRender, programarRenderDeInicio, SALDO_MASCARA_CUENTA } from '../infra/render.js';
import { registrarAccion } from './actions.js';
import { montosOcultos } from '../infra/privacidad.js';
import { nivelActual } from '../infra/nivel.js';
import { dineroDeInicio, pagosDeInicio, portadaDeInicio } from '../infra/inicio.js';
import { fechaLarga } from '../dominio/compromisos/fijos-textos.js';
import { usuraHoy } from '../infra/indicadores.js';
import { cosaDelFondoUsado, htmlCalendario, htmlPortada, htmlPlan } from './inicio-mes.js';
import { enGrupos, htmlGrupos } from './inicio-grupos.js';
import { pendientesDeHoy } from './por-completar.js';
import { cuandoVence, franjaDe, grupoElegido, haceCuanto, initPorResolver, pendientesDeInicio, refrescarTodos, verGrupo } from './por-resolver.js';
import { deudasDeHoy } from '../dominio/compromisos/acciones-deuda.js';
import { cosaDelConsejo, initConsejos } from './consejos.js';
import { consejoDeHoy, dejadosVigentes } from './consejos-cuales.js';
import { planDeInicio } from './inicio-plan.js';
import { conPagoSinGuardar, htmlPagoSinGuardar, initPagoSinGuardar, olvidarPagoSinGuardar, pagoSinGuardar } from './pago-sin-guardar.js';
import { cuidadosDeHoy } from './inicio-cuidado.js';
import { cosaDeLaSemana } from './semana.js';
import { horaLegible } from '../dominio/agenda/recordatorios.js';

/**
 * Los montos de la lista y de su hoja obedecen al ojo de la pantalla (ADR 106
 * D3). El ADR 099 los dejó sin máscara hasta que el ojo subiera al
 * encabezado; el ADR 116 D2 cierra ese pendiente.
 * @param {number} n
 */
const _m = (n) => (montosOcultos('dash') ? SALDO_MASCARA_CUENTA : f(n));

/**
 * El dominio de cada sección de aviso, para la teja y para el botón que mueve
 * dinero (ADR 126 D3). Respaldo y nube son de la app entera: tono de Análisis.
 */
const _DOM_POR_SECCION = {
  compromisos: 'compromisos',
  presupuesto: 'presupuesto',
  tesoreria:   'tesoreria',
  apartados:   'ahorro',
  personales:  'personales',
  respaldo:    'analisis',
  nube:        'analisis',
  // HF.2b: lo que se hace con un débito sin saldo es mover dinero entre cuentas.
  debitos:     'tesoreria',
  // SUS.1c: las suscripciones son fijos de Por pagar.
  suscripciones: 'compromisos',
  // INI.1: la meta alcanzada (ADR 149 D4).
  metas:       'metas',
  // AVC.1c: los avances son de la tarjeta, en Por pagar.
  avances:     'compromisos',
  // AHO.3: el compromiso del fondo (ADR 214 D2).
  fondo:       'ahorro',
  // CUO.2: la compra a cuotas que terminaste de pagar es de la tarjeta.
  cuotas:      'compromisos',
  // MEJ.6c (ADR 292): tus recordatorios viven en el Calendario.
  agenda:      'agenda',
  // BUG-047: la inversión que ya venció.
  inversion:   'inversion',
};

/** De qué sección es cada aviso en el teléfono: su etiqueta y su color (ADR 272). */
const _PARTE = {
  metas: 'metas', apartados: 'apartados', suscripciones: 'fijos', cuotas: 'deudas', tesoreria: 'tesoreria', debitos: 'fijos',
  personales: 'personales', fondo: 'fondo', agenda: 'agenda', inversion: 'inversion', respaldo: 'copia', nube: 'copia',
};

/** La severidad dicha con palabras: la hoja la muestra, el lector la oye. */
const _SEVERIDAD_TEXTO = {
  urgente: 'Urgente',
  alta:    'Importante',
  media:   'Para revisar',
  baja:    'Para tu información',
};

/**
 * Los tipos de aviso que son novedad y no urgencia (ADR 149 D2): no piden
 * hacer algo hoy, piden enterarse. Van a "Novedades", nunca a "Atención hoy".
 */
export const TIPOS_NOVEDAD = Object.freeze([
  'limite-excedido',
  'limite-alerta',
  'apartado-listo',
  'meta-alcanzada',
  'respaldo-atrasado',
  'suscripciones-varias',
  // AVC.1c (ADR 169 D8): un patrón para enterarse, no un pago para hoy.
  'avances-seguidos',
  // CUO.2 (ADR 247 D3): la cuota ya bajó; no hay nada que hacer hoy.
  'cuota-terminada',
]);

/**
 * @param {import('../infra/avisos.js').Aviso} aviso
 * @returns {boolean}
 */
export function esNovedad(aviso) {
  return TIPOS_NOVEDAD.includes(aviso?.tipo);
}

/** @param {string} seccion */
const _dom = (seccion) => _DOM_POR_SECCION[seccion] ?? 'analisis';

// ── PURAS ────────────────────────────────────────────────────────

/**
 * Un aviso es de hoy si no apunta a una fecha futura (D2): lo vencido, lo que
 * vence hoy y lo que no tiene fecha (límites, apartado listo, el ingreso por
 * distribuir, el respaldo).
 *
 * El débito sin saldo (HF.2b) es de hoy aunque el débito sea en tres días: lo
 * que falta es dinero en la cuenta, y eso se resuelve ahora. Esperar a la
 * fecha para mostrarlo es mostrarlo cuando ya no hay tiempo.
 *
 * @param {import('../infra/avisos.js').Aviso} aviso
 * @returns {boolean}
 */
export function esDeHoy(aviso) {
  if (aviso?.tipo === 'debito-sin-saldo') return true;
  // MEJ.6c (ADR 292): la persona eligió cuántos días antes quiere enterarse.
  if (aviso?.tipo === 'recordatorio') return true;
  return aviso?.sentido !== 'restante' || aviso?.dias === 0;
}

/**
 * La fila a la que va un aviso. Es la sección de origen, salvo el débito sin
 * saldo (HF.2b): es de "Deudas y pagos fijos" para el interruptor de Ajustes,
 * pero su acción no es pagar sino pasar dinero a la cuenta, así que no entra
 * al lote de "Pagos para hoy".
 *
 * @param {import('../infra/avisos.js').Aviso} aviso
 * @returns {string}
 */
function _fila(aviso) {
  if (aviso.tipo === 'debito-sin-saldo') return 'debitos';
  // SUS.1c: es de "Deudas y pagos fijos" para el interruptor, pero no es un
  // pago para hoy: no entra al lote de "Pagar".
  if (aviso.tipo === 'suscripciones-varias') return 'suscripciones';
  // AVC.1c: tampoco es un pago: no entra al lote de "Pagar".
  if (aviso.tipo === 'avances-seguidos') return 'avances';
  // CUO.2: tampoco es un pago: la cuota de la tarjeta ya bajó.
  if (aviso.tipo === 'cuota-terminada') return 'cuotas';
  return aviso.seccion;
}

/**
 * Agrupa los avisos de hoy por sección de origen, en el orden del motor.
 *
 * Una sola deduplicación (D3): si el ingreso por distribuir es de hoy, el
 * "te llega hoy" del mismo cobro sobra.
 *
 * @param {import('../infra/avisos.js').Aviso[]} avisos salida de `avisosDeHoy`, ya ordenada
 * @returns {Array<{ seccion: string, severidad: string, avisos: object[] }>}
 */
export function gruposAtencionHoy(avisos) {
  const deHoy = (Array.isArray(avisos) ? avisos : []).filter(a => esDeHoy(a) && !esNovedad(a));
  const repartoHoy = deHoy.some(a => a.tipo === 'ingreso-por-distribuir' && a.extra?.esHoy);
  const lista = repartoHoy ? deHoy.filter(a => a.tipo !== 'dia-de-pago') : deHoy;
  return _agrupar(lista);
}

/**
 * Las novedades (ADR 149 D2), agrupadas por clase igual que "Atención hoy" y
 * en el orden del motor. No pasan por `esDeHoy`: ninguna apunta a una fecha.
 *
 * @param {import('../infra/avisos.js').Aviso[]} avisos salida de `avisosDeHoy`
 * @returns {ReturnType<typeof gruposAtencionHoy>}
 */
export function gruposNovedades(avisos) {
  return _agrupar((Array.isArray(avisos) ? avisos : []).filter(esNovedad));
}

/** Una fila por clase, en el orden en que llega la lista. */
function _agrupar(lista) {
  const grupos = new Map();
  for (const a of lista) {
    const fila = _fila(a);
    if (!grupos.has(fila)) {
      grupos.set(fila, { seccion: fila, severidad: a.severidad, avisos: [] });
    }
    grupos.get(fila).avisos.push(a);
  }
  return [...grupos.values()];
}

/**
 * Cuántos avisos hay detrás de las filas: el único número de la superficie.
 *
 * @param {ReturnType<typeof gruposAtencionHoy>} grupos
 * @returns {number}
 */
export function totalAvisosHoy(grupos) {
  return grupos.reduce((n, g) => n + g.avisos.length, 0);
}

/**
 * SUS.1c: "Revisarlas" anota el mes (el aviso calla hasta el siguiente) y
 * lleva a Por pagar, donde viven los fijos. La comparten Atención hoy y el
 * panel de avisos de Inicio en escritorio.
 */
export function revisarSuscripciones() {
  S.config.suscripcionesRevisadas = hoy().slice(0, 7);
  save();
  EventBus.emit('state:change', { section: 'config' });
  location.hash = '#compromisos';
}

/** "hace 1 día", "hace 12 días". */
function _hace(dias) {
  const d = Number(dias) || 0;
  return d === 1 ? 'hace 1 día' : `hace ${d} días`;
}

function _suma(avisos) {
  return avisos.reduce((s, a) => s + (Number(a.monto) || 0), 0);
}

/**
 * "Recibiste tu ingreso del 30 de oct" (INI.2b, ADR 152 D9): la fecha como en
 * el resto de la app (ADR 102 D1), con el año solo si no es el de hoy.
 */
function _tituloReparto(a) {
  return a.extra?.esHoy ? 'Hoy recibes tu ingreso' : `Recibiste tu ingreso del ${fechaLegible(a.extra?.periodoISO)}`;
}

/**
 * Pagos: lo vencido y lo que vence hoy forman un lote. El estado de cada pago
 * y la forma de decirlo salen de `estado-obligacion.js` (OB.1, ADR 151), la
 * misma fuente del lote que abre "Pagar": dos vencidos son "2 pagos
 * vencidos", no "2 pagos para hoy". El desglose solo aparece si los estados
 * se mezclan; con uno solo, el título ya lo dice.
 *
 * INI.2b (ADR 152 D3): lo vencido junto con lo de hoy es "3 pagos para hoy ·
 * 1 ya vencido", como lo escribe el tablero (el mismo caso que AH.1e tituló
 * "Pagos para hoy"); la mezcla con lo próximo sigue con el desglose de OB.1.
 */
function _contenidoPagos(avisos) {
  const n = avisos.length;
  const total = _suma(avisos);
  const primero = avisos[0];
  const estados = avisos.map(a => textoEstadoObligacion(diasRestantesDeAviso(a)));
  const r = resumenObligaciones(estados);
  const paraHoy = r.vencidos > 0 && r.hoy > 0 && r.proximos === 0;
  const desglose = paraHoy
    ? (r.vencidos === 1 ? '1 ya vencido' : `${r.vencidos} ya vencidos`)
    : detalleObligaciones(r);
  const [e1] = estados;
  return {
    icono: 'deudas',
    titulo: n === 1
      ? (e1?.estado === 'vencido' ? `${primero.nombre}: ${_minuscula(e1.texto)}` : `${primero.nombre} vence hoy`)
      : (paraHoy ? `${n} pagos para hoy` : fraseObligaciones(r)),
    detalle: _m(total),
    // INI.2b (ADR 152 D3): el total se lee en el color del texto.
    detalleMonto: true,
    // ADR 126 D3: el estado del lote se lee en su color, aparte del monto.
    estado: desglose ? { texto: desglose, tono: r.vencidos > 0 ? 'danger' : 'warning' } : null,
    cta: {
      texto: 'Pagar',
      largo: n === 1 ? `Pagar ${primero.nombre}` : `Pagar los ${n} ${r.vencidos === n ? 'pagos vencidos' : 'pagos para hoy'}`,
      accion: 'inicio-pagar-lote',
      mueve: true,
      // INI.2b (ADR 152 D3): el botón del destacado dice solo "Pagar".
      corto: true,
    },
    grupo: {
      titulo: tituloObligaciones(r),
      cta: n === 1 ? `Pagar · ${_m(total)}` : `Pagar los ${n} · ${_m(total)}`,
    },
    item: (a) => {
      const e = textoEstadoObligacion(diasRestantesDeAviso(a));
      return {
        t: a.nombre,
        s: e?.texto ?? '',
        tono: e?.tono ?? '',
        estado: e?.estado ?? null,
        v: _m(Number(a.monto) || 0),
      };
    },
  };
}

/** "Venció ayer" → "venció ayer", para ir después de dos puntos. */
function _minuscula(texto) {
  return texto.charAt(0).toLowerCase() + texto.slice(1);
}

/** Límites: el primero manda la frase; el segundo, el detalle. */
function _contenidoLimites(avisos) {
  const n = avisos.length;
  const [a, b] = avisos;
  const excedido = (x) => x.tipo === 'limite-excedido';
  const pct = (x) => x.extra?.porcentaje ?? 0;
  const queda = (x) => Math.max(0, (Number(x.extra?.asignado) || 0) - (Number(x.monto) || 0));
  let detalle;
  if (n === 1) {
    detalle = `${excedido(a) ? 'Gastaste' : 'Llevas'} ${_m(Number(a.monto) || 0)} de ${_m(Number(a.extra?.asignado) || 0)}`;
  } else if (n === 2) {
    detalle = excedido(b) ? `Y ${b.nombre} también pasó su límite` : `Y ${b.nombre} va en el ${pct(b)} % de su límite`;
  } else {
    detalle = `Y ${n - 1} límites más`;
  }
  return {
    icono: 'presupuesto',
    titulo: excedido(a) ? `${a.nombre} pasó su límite` : `${a.nombre} va en el ${pct(a)} % de su límite`,
    detalle,
    cta: { texto: 'Ver', largo: n === 1 ? `Ver el límite de ${a.nombre}` : `Ver los ${n} límites`, href: '#presupuesto' },
    grupo: { titulo: 'Límites de gasto', cta: 'Ver los límites de gasto' },
    item: (x) => ({
      t: x.nombre,
      s: excedido(x) ? `Pasó su límite · ${pct(x)}%` : `Al ${pct(x)}% · quedan ${_m(queda(x))}`,
      tono: excedido(x) ? 'danger' : 'warning',
      v: _m(Number(x.monto) || 0),
    }),
  };
}

/** Tu ingreso: distribuir manda; el día de pago solo, si no hay reparto. */
function _contenidoIngreso(avisos) {
  const reparto = avisos.find(a => a.tipo === 'ingreso-por-distribuir');
  const pagos = avisos.filter(a => a.tipo === 'dia-de-pago');
  const item = (a) => (a.tipo === 'ingreso-por-distribuir'
    ? { t: _tituloReparto(a), s: 'Distribúyelo antes de empezar a gastarlo', tono: '', v: '' }
    : { t: a.nombre, s: 'Te llega hoy', tono: '', v: _m(Number(a.monto) || 0) });

  if (reparto) {
    return {
      icono: 'bolt',
      titulo: _tituloReparto(reparto),
      detalle: 'Distribúyelo antes de empezar a gastarlo',
      cta: { texto: 'Distribuir', largo: 'Distribuir tu ingreso', accion: 'distribuir-desde-inicio', mueve: true },
      grupo: { titulo: 'Tu ingreso', cta: 'Distribuir ahora' },
      item,
    };
  }
  return {
    icono: 'saldo',
    titulo: pagos.length === 1 ? `${pagos[0].nombre} te llega hoy` : `${pagos.length} ingresos te llegan hoy`,
    detalle: _m(_suma(pagos)),
    cta: { texto: 'Ver', largo: 'Ver tus ingresos', href: '#tesoreria' },
    grupo: { titulo: 'Tu ingreso', cta: 'Ver tus ingresos' },
    item,
  };
}

function _contenidoApartados(avisos) {
  const a = avisos[0];
  const listo = (x) => x.tipo === 'apartado-listo';
  const n = avisos.length;
  const resto = n > 1 ? `, y ${n - 1} más` : '';
  return {
    icono: 'apartados',
    titulo: listo(a) ? `${a.nombre}: ya reuniste el dinero` : `${a.nombre} es para hoy`,
    detalle: (listo(a) ? _m(Number(a.monto) || 0) : (Number(a.monto) > 0 ? `Te faltan ${_m(a.monto)}` : 'Ya está completo')) + resto,
    cta: { texto: 'Ver', largo: n === 1 ? `Ver ${a.nombre}` : 'Ver tus reservas', href: '#apartados' },
    grupo: { titulo: 'Reservas', cta: 'Ver tus reservas' },
    item: (x) => ({
      t: x.nombre,
      s: listo(x) ? 'Ya reuniste el dinero' : 'Su fecha es hoy',
      tono: '',
      v: _m(Number(x.monto) || 0),
    }),
  };
}

/** Me deben: recuerda la fecha pactada sin lenguaje de cobro (ADR 047). */
function _contenidoPersonales(avisos) {
  const a = avisos[0];
  const n = avisos.length;
  const cuando = (x) => (x.sentido === 'atraso' ? `Acordaron esta fecha ${_hace(x.dias)}` : 'Acordaron esta fecha para hoy');
  // ADR 126 D3: el nombre puede ser largo; el monto va en el detalle, que
  // nunca lo corta.
  const fecha = a.sentido === 'atraso' ? `fecha acordada ${_hace(a.dias)}` : 'fecha acordada para hoy';
  return {
    icono: 'personales',
    titulo: a.nombre,
    detalle: `Te debe ${_m(Number(a.monto) || 0)}, ${fecha}` + (n > 1 ? `, y ${n - 1} más` : ''),
    cta: { texto: 'Ver', largo: n === 1 ? `Ver lo que te debe ${a.nombre}` : 'Ver lo que te deben', href: '#personales' },
    grupo: { titulo: 'Me deben', cta: 'Ver lo que te deben' },
    item: (x) => ({ t: x.nombre, s: cuando(x), tono: '', v: _m(Number(x.monto) || 0) }),
  };
}

function _contenidoRespaldo(avisos) {
  const a = avisos[0];
  const hace = a.extra?.nunca ? 'Todavía no tienes ninguna copia' : `Hace ${Number(a.dias) || 0} días que no lo haces`;
  // La hoja "Guardar una copia" es del teléfono; en escritorio se hace en Ajustes.
  const ir = _enEscritorio()
    ? { largo: 'Ir a respaldar tus datos', href: '#config' }
    : { largo: 'Guardar una copia de tus datos', accion: 'copia-abrir' };
  return {
    icono: 'ajustes',
    titulo: 'Respalda tus datos',
    detalle: hace,
    cta: { texto: 'Ver', ...ir },
    grupo: { titulo: 'Respaldo de tus datos', cta: ir.largo },
    item: () => ({ t: 'Respaldo de tus datos', s: hace, tono: '', v: '' }),
  };
}

/** "hoy", "mañana", "en 3 días". */
function _cuandoDebito(dias) {
  const d = Number(dias) || 0;
  if (d === 0) return 'hoy';
  if (d === 1) return 'mañana';
  return `en ${d} días`;
}

/**
 * Débitos automáticos que la cuenta no alcanza a cubrir (HF.2b). La acción es
 * ver las cuentas, donde está Transferir: Finko no mueve el dinero solo.
 */
function _contenidoDebitos(avisos) {
  const n = avisos.length;
  const a = avisos[0];
  const cuenta = (x) => x.extra?.cuentaNombre || 'Tu cuenta';
  const falta = (x) => Number(x.extra?.falta) || 0;
  return {
    icono: 'saldo',
    titulo: n === 1
      ? `${cuenta(a)} no alcanza para ${a.nombre}`
      : `${n} débitos automáticos no alcanzan`,
    detalle: n === 1
      ? `Se debita ${_cuandoDebito(a.dias)} y faltan ${_m(falta(a))}`
      : `El primero, ${a.nombre}, ${_cuandoDebito(a.dias)}`,
    cta: { texto: 'Ver', largo: 'Ver tus cuentas', href: '#tesoreria' },
    grupo: { titulo: 'Débitos sin saldo', cta: 'Ver tus cuentas' },
    item: (x) => ({
      t: x.nombre,
      s: `${cuenta(x)} · se debita ${_cuandoDebito(x.dias)} · faltan ${_m(falta(x))}`,
      tono: 'warning',
      v: _m(Number(x.monto) || 0),
    }),
  };
}

/**
 * SUS.1c (ADR 146 D6): varias suscripciones. Pregunta, no acusa: Finko no
 * sabe si se usan. "Revisarlas" lleva a Por pagar y las calla hasta el mes
 * siguiente.
 */
function _contenidoSuscripciones(avisos) {
  const a = avisos[0];
  const n = Number(a.extra?.cuantas) || 0;
  const mensual = Number(a.monto) || 0;
  const anual = Number(a.extra?.anual) || mensual * 12;
  return {
    icono: 'recurring',
    titulo: `Pagas ${n} suscripciones`,
    detalle: `${_m(mensual)} al mes, ${_m(anual)} al año. ¿Las usas todas?`,
    cta: { texto: 'Revisar', largo: 'Revisar tus suscripciones', accion: 'suscripciones-revisar' },
    grupo: { titulo: 'Tus suscripciones', cta: 'Revisarlas' },
    item: (x) => ({ t: 'Tus suscripciones', s: (x.extra?.nombres ?? []).join(', '), tono: '', v: _m(Number(x.monto) || 0) }),
  };
}

/**
 * AVC.1c (ADR 169 D8): varios avances en tres meses. Dice el patrón sin
 * acusar y lleva al plan de salida, donde se ve cómo salir de la deuda.
 */
function _contenidoAvances(avisos) {
  const a = avisos[0];
  const n = Number(a.extra?.cuantos) || 0;
  const meses = Math.round((Number(a.extra?.dias) || 90) / 30);
  const enMeses = meses === 3 ? 'tres meses' : `${meses} meses`;
  return {
    icono: 'deudas',
    titulo: `Llevas ${n} avances en ${enMeses}`,
    detalle: `Suman ${_m(Number(a.monto) || 0)}. Es señal de que el mes no alcanza.`,
    cta: { texto: 'Ver', largo: 'Ver tu plan de salida', accion: 'compromisos-ver-plan' },
    grupo: { titulo: 'Tus avances', cta: 'Ver tu plan de salida' },
    item: (x) => ({ t: `${Number(x.extra?.cuantos) || 0} avances en ${enMeses}`, s: 'Es señal de que el mes no alcanza', tono: 'warning', v: _m(Number(x.monto) || 0) }),
  };
}

/**
 * CUO.2 (ADR 247 D3): la compra a cuotas que terminaste de pagar y lo que
 * bajó la cuota de la tarjeta. Lleva a Deudas, donde está la tarjeta.
 */
function _contenidoCuotas(avisos) {
  const a = avisos[0];
  const n = avisos.length;
  const tarjeta = (x) => x.extra?.tarjeta || 'tu tarjeta';
  const bajo = avisos.reduce((s, x) => s + (Number(x.monto) || 0), 0);
  const unaTarjeta = avisos.every(x => tarjeta(x) === tarjeta(a));
  return {
    icono: 'deudas',
    titulo: n === 1 ? `Terminaste de pagar ${a.nombre}` : `Terminaste de pagar ${n} compras a cuotas`,
    detalle: unaTarjeta
      ? `La cuota de ${tarjeta(a)} bajó ${_m(bajo)}: ahora es de ${_m(Number(a.extra?.cuotaNueva) || 0)}`
      : `Tus cuotas bajaron ${_m(bajo)} en total`,
    cta: { texto: 'Ver', largo: unaTarjeta ? `Ver ${tarjeta(a)}` : 'Ver tus tarjetas', href: '#deudas' },
    grupo: { titulo: 'Compras que terminaste de pagar', cta: 'Ver tus deudas' },
    item: (x) => ({ t: x.nombre, s: `Pagaste sus ${Number(x.extra?.cuotas) || 0} cuotas con ${tarjeta(x)}`, tono: '', v: `-${_m(Number(x.monto) || 0)}` }),
  };
}

/** INI.1 (ADR 149 D4): la meta que se completó en la última semana. */
function _contenidoMetas(avisos) {
  const a = avisos[0];
  const n = avisos.length;
  const cuando = (x) => (Number(x.dias) === 0 ? 'hoy' : _hace(x.dias));
  return {
    icono: 'metas',
    titulo: n === 1 ? `Completaste tu meta: ${a.nombre}` : `Completaste ${n} metas`,
    detalle: n === 1 ? `Ya tienes los ${_m(Number(a.monto) || 0)}` : `La última, ${a.nombre}, ${cuando(a)}`,
    cta: { texto: 'Ver', largo: n === 1 ? `Ver tu meta ${a.nombre}` : 'Ver tus metas', href: '#metas' },
    grupo: { titulo: 'Metas alcanzadas', cta: 'Ver tus metas' },
    item: (x) => ({ t: x.nombre, s: `Alcanzada ${cuando(x)}`, tono: '', v: _m(Number(x.monto) || 0) }),
  };
}

/**
 * AHO.3 (ADR 214 D2): el compromiso del fondo, el día que cierra su período.
 * Se nombra como en la tarjeta del Fondo ("Tu compromiso de esta quincena") y
 * "Aportar" abre el papel de Aportar al fondo: mueve dinero, viste Ahorro.
 */
function _contenidoFondo(avisos) {
  const a = avisos[0];
  const titulo = tituloCompromiso(a.extra?.frecuencia, hoy());
  const falta = _m(Number(a.monto) || 0);
  return {
    icono: 'ahorro',
    titulo: `${titulo} cierra hoy`,
    detalle: `Te faltan ${falta}`,
    cta: { texto: 'Aportar', largo: 'Aportar al fondo de emergencia', accion: 'ahorro-nuevo-aporte', mueve: true },
    grupo: { titulo: 'Fondo de emergencia', cta: 'Aportar al fondo' },
    item: () => ({ t: titulo, s: 'Cierra hoy', tono: '', v: falta }),
  };
}

/** "Hoy, 3:00 p. m.", "Mañana" o "En 3 días". */
function _cuandoRecordatorio(a) {
  const d = Number(a.dias) || 0;
  if (d === 0) return a.extra?.hora ? `Hoy, ${horaLegible(a.extra.hora)}` : 'Hoy';
  return d === 1 ? 'Mañana' : `En ${d} días`;
}

/** MEJ.6c (ADR 292): lo que la persona pidió recordar. Lleva al Calendario. */
function _contenidoRecordatorios(avisos) {
  const a = avisos[0];
  const n = avisos.length;
  return {
    icono: 'bell',
    titulo: n === 1 ? a.nombre : `${n} recordatorios`,
    detalle: n === 1 ? _cuandoRecordatorio(a) : `El primero: ${a.nombre}`,
    cta: { texto: 'Ver', largo: n === 1 ? `Ver el recordatorio ${a.nombre}` : 'Ver tus recordatorios', href: '#agenda' },
    grupo: { titulo: 'Tus recordatorios', cta: 'Ver el calendario' },
    item: (x) => ({ t: x.nombre, s: _cuandoRecordatorio(x), tono: '', v: '' }),
  };
}

/** ADR 122 D6: este teléfono y la nube tienen datos distintos. */
function _contenidoNube() {
  return {
    icono: 'alert',
    titulo: 'Falta decidir qué hacer con tus datos',
    detalle: 'Este teléfono y la nube tienen datos distintos',
    cta: { texto: 'Decidir', largo: 'Decidir qué hacer con tus datos en la nube', href: '#config' },
    grupo: { titulo: 'Tu copia en la nube', cta: 'Ir a decidir' },
    item: () => ({ t: 'Tu copia en la nube', s: 'Falta decidir qué hacer con tus datos', tono: 'warning', v: '' }),
  };
}

const _CONTENIDO_POR_SECCION = {
  compromisos: _contenidoPagos,
  presupuesto: _contenidoLimites,
  tesoreria:   _contenidoIngreso,
  apartados:   _contenidoApartados,
  personales:  _contenidoPersonales,
  respaldo:    _contenidoRespaldo,
  nube:        _contenidoNube,
  debitos:     _contenidoDebitos,
  suscripciones: _contenidoSuscripciones,
  metas:       _contenidoMetas,
  avances:     _contenidoAvances,
  cuotas:      _contenidoCuotas,
  fondo:       _contenidoFondo,
  agenda:      _contenidoRecordatorios,
};

/**
 * Lo que dice una fila y su grupo en la hoja. Puro: el copy es de esta
 * superficie (ADR 066 D2) y sale solo de los datos del motor.
 *
 * @param {ReturnType<typeof gruposAtencionHoy>[number]} grupo
 */
export function contenidoGrupo(grupo) {
  const fn = _CONTENIDO_POR_SECCION[grupo.seccion];
  if (fn) return fn(grupo.avisos);
  const a = grupo.avisos[0];
  return {
    icono: 'info',
    titulo: a.nombre || 'Aviso',
    detalle: '',
    cta: { texto: 'Ver', largo: `Ver ${a.nombre || 'el aviso'}`, href: `#${grupo.seccion}` },
    grupo: { titulo: a.nombre || 'Avisos', cta: 'Ver' },
    item: (x) => ({ t: x.nombre || 'Aviso', s: '', tono: '', v: '' }),
  };
}

/** El detalle de una fila, con el estado del lote en su color si lo hay. */
function _htmlDetalle(c) {
  if (!c.detalle && !c.estado) return '';
  // SIT.1c (ADR 202 D2): el estado en su renglón, sin punto; el par "$X de
  // $Y", las cifras y los porcentajes no se parten.
  const estado = c.estado
    ? `<span class="atencion-hoy__estado atencion-hoy__estado--${c.estado.tono}">${esc(c.estado.texto)}</span>`
    : '';
  const detalle = c.detalleMonto && c.detalle
    ? `<span class="atencion-hoy__monto">${esc(c.detalle)}</span>`
    : _unidades(esc(c.detalle ?? ''));
  return `${detalle ? `<span class="atencion-hoy__detalle">${detalle}</span>` : ''}${estado}`;
}

/** Marca como unidad el par "$X de $Y", las cifras y los porcentajes de un texto ya escapado. */
function _unidades(html) {
  return html
    .replace(/\$[\d.]+ de \$[\d.]+|\$[\d.]+|\d+ %/g, m => `<span class="fk-unidad">${m}</span>`);
}

/** La teja de la sección del aviso. */
function _teja(c, dom) {
  return `<span class="cat-teja atencion-hoy__icono" data-dom="${dom}" aria-hidden="true">${icon(c.icono)}</span>`;
}

/**
 * La teja de una fila (AH.1, ADR 150 D2): el débito sin saldo de una sola
 * cuenta lleva el logo de esa cuenta, que es la que hay que llenar; lo demás,
 * la teja de su sección.
 */
function _tejaGrupo(g, c, dom) {
  if (g.seccion === 'debitos') {
    const ids = new Set(g.avisos.map(a => a.extra?.cuentaId));
    const cuenta = ids.size === 1 ? (S.cuentas ?? []).find(x => x.id === [...ids][0]) : null;
    if (cuenta) return `<span class="atencion-hoy__icono atencion-hoy__logo">${bancoAvatar(cuenta.banco, cuenta.icono)}</span>`;
  }
  return _teja(c, dom);
}

/**
 * El id del compromiso de un aviso: el motor arma el del aviso como
 * `tipo:idDelItem` (`infra/avisos.js`).
 */
function _idCompromiso(a) {
  const id = String(a?.id ?? '');
  const i = id.indexOf(':');
  return i >= 0 ? id.slice(i + 1) : id;
}

/**
 * El orden de "Atención hoy" y de su hoja (AH.1b, ADR 150 D7): los pagos,
 * después tu ingreso, después lo demás en el orden del motor. Estable: dentro
 * de cada tramo no se mueve nada. Pura.
 *
 * @param {ReturnType<typeof gruposAtencionHoy>} grupos
 * @returns {ReturnType<typeof gruposAtencionHoy>}
 */
export function ordenarGruposAtencion(grupos) {
  const tramo = (g) => (g.seccion === 'compromisos' ? 0 : g.seccion === 'tesoreria' ? 1 : 2);
  return [...grupos].sort((a, b) => tramo(a) - tramo(b));
}

/** Una fila que se toca entera: lleva a su sección o abre su acción. */
function _htmlFila(g, i, prefijo = 'atencion-hoy') {
  const c = contenidoGrupo(g);
  const dom = _dom(g.seccion);
  const id = `${prefijo}-frase-${i}`;
  // SIT.1c (ADR 202 D7): sin "Ver" escrito, solo la flecha (el nombre
  // accesible ya lo dice); otro verbo ("Pagar", "Revisar") sí se escribe.
  const texto = c.cta.texto === 'Ver' ? '' : esc(c.cta.texto);
  const verbo = `<span class="atencion-hoy__verbo${c.cta.mueve ? ` atencion-hoy__verbo--dom" data-dom="${dom}` : ''}" aria-hidden="true">${texto}${icon('chevron-right', 'icon icon--sm')}</span>`;
  const dentro = `
            ${_tejaGrupo(g, c, dom)}
            <span class="atencion-hoy__textos" id="${id}">
              <span class="atencion-hoy__frase fk-balance"><span class="sr-only">${_SEVERIDAD_TEXTO[g.severidad] ?? ''}: </span>${_unidades(esc(c.titulo))}</span>
              ${_htmlDetalle(c)}
            </span>
            ${verbo}`;
  const comun = `class="atencion-hoy__accion atencion-hoy__control" aria-label="${esc(c.cta.largo)}" aria-describedby="${id}"`;
  const control = c.cta.accion
    ? `<button type="button" ${comun} data-action="${c.cta.accion}">${dentro}</button>`
    : `<a ${comun} href="${c.cta.href}">${dentro}</a>`;
  return `
        <li class="atencion-hoy__fila" data-seccion="${esc(g.seccion)}">${control}</li>`;
}

/** El logo o el ícono de un pago, por su id. */
const _logoDelPago = (id) => { const c = (S.compromisos ?? []).find(x => x.id === id); return c ? tejaDePago(c, '', S.categoriasPersonalizadas ?? []) : ''; };

/**
 * Los avisos de hoy que no son un pago, como pendientes de "Por resolver"
 * (ADR 284). El débito sin saldo va con los pagos: esperar es que lo rechacen.
 *
 * @param {ReturnType<typeof gruposAtencionHoy>[number]} g
 * @returns {ReturnType<typeof pendientesDeInicio>}
 */
export function pendientesDeGrupo(g) {
  const { cta } = contenidoGrupo(g);
  const boton = { texto: cta.texto, largo: cta.largo, ...(cta.accion ? { accion: cta.accion } : { href: cta.href }) };
  const como = (x, que, pasa, cuando, titulo) => ({ clave: `aviso:${x.id}`, tono: '', parte: _PARTE[g.seccion] ?? 'config', que, pasa, cuando, titulo, monto: Number(x.monto) || 0, botones: [boton] });
  const reparto = g.avisos.find(x => x.tipo === 'ingreso-por-distribuir');
  if (reparto) return [como(reparto, reparto.extra?.esHoy ? 'Tu ingreso de hoy' : `Tu ingreso del ${fechaLarga(reparto.extra?.periodoISO, hoy())}`, 'está sin repartir')];
  // La frase de la lista y, para la tarjeta, lo que dice su franja y su nombre.
  const frase = {
    debitos: x => [`El pago automático de ${x.nombre}`, `no alcanza con lo que hay en ${x.extra?.cuentaNombre || 'tu cuenta'}`, x.dias === 0 ? 'Se cobra hoy' : x.dias === 1 ? 'Se cobra mañana' : `Se cobra en ${x.dias} días`],
    tesoreria: x => [x.nombre || 'Tu ingreso', 'te llega hoy', 'Te llega hoy', x.nombre || 'Tu ingreso'],
    apartados: x => [x.nombre, 'es para hoy. Te falta esto por guardar', 'Es para hoy', `Te falta guardar para ${x.nombre}`],
    personales: x => [x.nombre, x.sentido === 'atraso' ? `acordó pagarte ${_hace(x.dias)}` : 'acordó pagarte hoy', `Acordó pagarte ${x.sentido === 'atraso' ? haceCuanto(x.dias) : 'hoy'}`, x.nombre],
    nube: () => ['Tu copia en la nube', 'espera que decidas qué hacer'],
    fondo: x => [tituloCompromiso(x.extra?.frecuencia, hoy()), 'cierra hoy. Te falta esto', 'Cierra hoy', `Te falta para ${tituloCompromiso(x.extra?.frecuencia, hoy()).replace(/^Tu /, 'tu ')}`],
    agenda: x => [x.nombre, _cuandoRecordatorio(x).toLowerCase(), _cuandoRecordatorio(x), x.nombre],
  }[g.seccion] ?? (x => [x.nombre, '']);
  // BUG-047: Finko no sabe si se renovó sola. Se puede dejar para otro mes.
  if (g.seccion === 'inversion') {
    return g.avisos.map((x) => {
      const id = x.id.slice('inversion-vencida:'.length);
      return {
        ...como(x, x.nombre, cuandoVence(-x.dias, hoy()), franjaDe(-x.dias), x.nombre), dibujo: logoDeEntidad((S.inversiones ?? []).find(i => i.id === id)?.entidad), sub: 'Mira si se renovó o si ya te devolvieron el dinero.',
        botones: [
          { texto: 'Ahora no', accion: 'resolver-dejar', datos: { clave: `inversion:${id}` }, salta: true },
          { texto: 'Revisar', accion: 'inversion-detalle', datos: { id }, ventana: true },
        ],
      };
    });
  }
  return g.avisos.map(x => ({ ...como(x, ...frase(x)), ...(g.seccion === 'debitos' ? { tono: 'ambar', urgente: true, dibujo: _logoDelPago(x.id.slice('debito-sin-saldo:'.length)) } : {}) }));
}

/**
 * Las novedades como cosas de Inicio, en el teléfono. Los límites y los avances
 * van con lo que se está saliendo (`inicio-cuidado.js`), y las suscripciones
 * callan si el consejo ya habla de ellas.
 */
export function cosasDeNovedades(grupos, { consejo = null, hoyISO }) {
  const yaDicho = consejo?.clave === 'video' || dejadosVigentes(S.config?.consejosDejados, hoyISO).video;
  return grupos.filter(g => !['presupuesto', 'avances'].includes(g.seccion) && !(yaDicho && g.seccion === 'suscripciones')).map((g) => {
    const c = contenidoGrupo(g);
    const clave = `novedad:${g.avisos.map(a => a.id).sort().join('|')}`;
    return {
      clave, parte: _PARTE[g.seccion] ?? 'config', que: c.titulo, lineas: [c.detalle, c.estado?.texto].filter(Boolean),
      botones: [{ texto: 'Cerrar', accion: 'cosa-dejar', datos: { clave }, salta: true }, { texto: c.cta.texto, largo: c.cta.largo, ...(c.cta.accion ? { accion: c.cta.accion } : { href: c.cta.href }) }],
    };
  });
}

/**
 * HTML de "Novedades" en escritorio (ADR 149 D2). Puro respecto al estado. Sin
 * destacado ni urgencia escrita: nada de esto es para hoy, así que todas las
 * clases van como filas que se tocan enteras, sin tope (son seis clases como
 * mucho). Sin novedades no hay bloque: quien llama oculta la celda.
 *
 * @param {ReturnType<typeof gruposNovedades>} grupos
 * @returns {string}
 */
export function htmlNovedades(grupos) {
  return `
    <div class="atencion-hoy__cabeza">
      <h2 class="atencion-hoy__titulo" id="novedades-titulo">Novedades</h2>
    </div>
    <ul class="atencion-hoy__lista" role="list">${grupos.map((g, i) => _htmlFila(g, i, 'novedades')).join('')}</ul>`;
}

// ── DOM ──────────────────────────────────────────────────────────

/** Mismo umbral que el resto de Inicio (DSK.1, ADR 070 D1). */
function _enEscritorio() {
  return window.matchMedia?.('(min-width: 1024px)').matches === true;
}

/** Todo lo de este momento: lo pendiente y las cifras con que se dice. */
function _deAhora() {
  const hoyISO = hoy();
  const nivel = nivelActual();
  const datos = { compromisos: S.compromisos ?? [], gastos: S.gastos ?? [], ingresos: S.ingresos ?? [], ingresosPuntuales: S.ingresosPuntuales ?? [], hoyISO };
  const pagos = pagosDeInicio(datos);
  const dinero = dineroDeInicio({ disponible: calcularTotalCuentas(S.cuentas), ahorro: S.ahorro, ...datos });
  const oculto = montosOcultos('dash');
  const avisos = avisosDeHoy(S, hoyISO);
  const grupos = ordenarGruposAtencion(gruposAtencionHoy(avisos)).filter(g => g.seccion !== 'compromisos');
  const cuidado = cuidadosDeHoy(S, { hoyISO, avisos });
  const pendientes = pendientesDeInicio(S, {
    hoyISO, nivel, pagos, usura: usuraHoy(),
    descontado: !oculto && nivel === 'principiante' && portadaDeInicio(dinero) === 'gastar',
    otras: [...grupos.flatMap(pendientesDeGrupo), ...cuidado.pendientes],
    sinSaldo: grupos.filter(g => g.seccion === 'debitos').flatMap(g => g.avisos.map(a => a.id.replace('debito-sin-saldo:', ''))),
    // Avanzado ya sabe qué es un fijo: lo pasa desde el recibo (ADR 279).
    repetido: nivel === 'avanzado' ? null : repetidos(S, hoyISO)[0] ?? null,
    completar: pendientesDeHoy(S, hoyISO),
  });
  const consejo = consejoDeHoy(S, { hoyISO, nivel, oculto, dinero, hayVencidos: pagos.ahora.some(p => p.dias < 0), avisos, deudas: deudasDeHoy });
  // Si el consejo ya habla de esos gastos, la pregunta por ellos espera.
  const yaDicho = new Set((consejo?.conceptos ?? []).map(c => `gusto:${c}`));
  // Lo que ya dice el consejo no se repite como aviso.
  const _loDiceElConsejo = c => (c.clave === 'avances' && consejo?.clave === 'avances') || (c.parte === 'presupuesto' && consejo?.clave.startsWith('limite:') && c.que.startsWith(`${consejo.clave.slice('limite:'.length)} `));
  const consejos = [
    ...pendientes.consejos.filter(c => !yaDicho.has(c.clave)), ...cuidado.consejos.filter(c => !_loDiceElConsejo(c)), cosaDelFondoUsado(dinero),
    consejo && cosaDelConsejo(consejo), ...cosasDeNovedades(gruposNovedades(avisos), { consejo, hoyISO }), cosaDeLaSemana(),
  ].filter(Boolean);
  const conPagos = datos.compromisos.some(c => c.activo !== false);
  const sinFechas = pendientes.lista.some(c => /^dato:(?:cuando|dia):/.test(c.clave));
  return {
    grupos: conPagoSinGuardar(enGrupos({ lista: pendientes.lista, consejos, dejadas: S.config?.cosasDejadas, hoyISO }), pagoSinGuardar()?.id),
    oculto, juntos: pagos.ahora.length, nivel, dinero, consejo, calendario: conPagos ? htmlCalendario(dinero, pagosDelMes(pagos), { oculto, sinFechas }) : '',
  };
}

/** Lo último que se pintó: sin cambios no se toca, y el foco se queda donde estaba. */
let _pintado = null;

/** Los pagos que faltan este mes: uno que venció y vuelve a tocar cuenta por dos. */
const pagosDelMes = ({ ahora, delMes }) => ahora.length + delMes.length;

const _conElPago = (grupos, id) => grupos.find(g => g.cosas.some(c => c.clave === `pago:${id}`));

/** El pago que no se guardó, a la vista y con el foco en lo que pasó. `false` si no está en Inicio. */
function _mostrarPagoSinGuardar(id) {
  const grupo = _enEscritorio() || !document.getElementById('sec-dash')?.classList.contains('active') ? null : _conElPago(_deAhora().grupos, id);
  if (!grupo) return false;
  verGrupo(grupo.id);
  renderAtencionHoy();
  document.getElementById('pago-sin-guardar')?.focus();
  return true;
}

/**
 * Los grupos de Inicio, en `#panel-atencion-hoy`. Sin cuentas y sin nada
 * pendiente no hay nada que decir: manda la guía del hero (IN.9e). En
 * escritorio no se pinta. No-op si el contenedor no existe.
 */
export function renderAtencionHoy() {
  const el = document.getElementById('panel-atencion-hoy');
  if (!el) return;
  const ahora = _enEscritorio() ? null : _deAhora();
  const hayCuentas = (S.cuentas ?? []).some(c => c.activa !== false);
  if (!ahora || (!ahora.grupos.some(g => g.id !== 'consejos') && !hayCuentas && !(S.compromisos ?? []).length)) {
    _pintado = null;
    el.innerHTML = '';
    el.hidden = true;
    return;
  }
  el.hidden = false;
  const { grupos, oculto, nivel, calendario } = ahora;
  // Se pagó, se borró o se dejó por otro lado: ya no hay nada que intentar.
  if (pagoSinGuardar() && !_conElPago(grupos, pagoSinGuardar().id)) olvidarPagoSinGuardar(pagoSinGuardar().id);
  const aviso = pagoSinGuardar() ? htmlPagoSinGuardar(pagoSinGuardar()) : '';
  // ORI.1f (ADR 215 D5): sin fijos ni deudas no hay calma que celebrar; una
  // línea dice qué va a mostrar.
  const html = `<section class="ini-parte-hoja" aria-labelledby="atencion-hoy-titulo">${grupos.length || calendario ? htmlGrupos(grupos, {
    elegido: grupoElegido(), oculto, calendario, aviso, enLista: nivel === 'avanzado', primeraVez: !S.config?.gruposVistos,
  }) : `<h2 class="sr-only" id="atencion-hoy-titulo">Lo que hay para hoy</h2>
    <div class="atencion-hoy__explica">
      ${icon('agenda')}
      <p class="atencion-hoy__explica-t">Aquí verás lo que tienes que pagar o decidir, cuando anotes tus fijos y deudas.</p>
    </div>`}</section>`;
  if (_pintado?.el !== el || _pintado.html !== html || !el.firstChild) {
    el.innerHTML = html;
    _pintado = { el, html };
  }
  refrescarTodos();
}

/** Pinta "Novedades" en `#panel-novedades`, en escritorio. Sin novedades la celda se oculta: nada de tarjetas vacías. */
export function renderNovedades() {
  const el = document.getElementById('panel-novedades');
  if (!el) return;
  const grupos = _enEscritorio() ? gruposNovedades(avisosDeHoy(S, hoy())) : [];
  el.hidden = grupos.length === 0;
  el.innerHTML = grupos.length ? htmlNovedades(grupos) : '';
}

/**
 * Lo que va debajo de la cifra de la portada (ADR 314): qué dejar para los
 * pagos, las opciones si no alcanza o el plan guardado.
 */
export function renderLoQueFalta() {
  const el = document.getElementById('panel-falta');
  if (!el) return;
  const hayCuentas = (S.cuentas ?? []).some(c => c.activa !== false);
  const dinero = _enEscritorio() || !hayCuentas ? null : dineroDeInicio({
    disponible: calcularTotalCuentas(S.cuentas), ahorro: S.ahorro, compromisos: S.compromisos, gastos: S.gastos,
    ingresos: S.ingresos, ingresosPuntuales: S.ingresosPuntuales, hoyISO: hoy(),
  });
  const oculto = montosOcultos('dash');
  const plan = dinero && portadaDeInicio(dinero) === 'falta' ? planDeInicio() : null;
  const html = plan ? htmlPlan(dinero, oculto ? { titulo: plan.titulo.replace(/\$[\d.]+/, 'dinero'), texto: '' } : plan)
    : htmlPortada(dinero, { oculto, principiante: nivelActual() === 'principiante', vencido: pagosDeInicio({ compromisos: S.compromisos ?? [], gastos: S.gastos ?? [], hoyISO: hoy() }).ahora.some(p => p.dias < 0) });
  // Sin cambios no se toca: el foco se queda donde estaba.
  if (el.dataset.html !== html) {
    el.innerHTML = html;
    el.dataset.html = html;
  }
  el.hidden = !html;
}

/** Identidad estable para el coalescer de renders (PERF.6). */
function _render() {
  renderAtencionHoy();
  renderNovedades();
  renderLoQueFalta();
}

/** Se llama una vez desde bootstrap.js. */
export function initAtencionHoy() {
  initPorResolver(_deAhora, renderAtencionHoy);
  initConsejos(_deAhora);
  initPagoSinGuardar(_mostrarPagoSinGuardar);
  registrarAccion('suscripciones-revisar', revisarSuscripciones);
  registrarRender(_render);
  EventBus.on('state:change', () => programarRenderDeInicio(_render));
  // Cruzar los 1024px sin cambio de estado no repinta nada más.
  window.matchMedia?.('(min-width: 1024px)').addEventListener?.('change', () => programarRender(_render));
}
