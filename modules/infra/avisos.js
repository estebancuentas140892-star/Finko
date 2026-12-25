/**
 * infra/avisos.js - motor único de avisos
 * (CFG.3a, [ADR 066](../../docs/DECISIONS/066-motor-unico-de-avisos.md)).
 *
 * Responde una sola pregunta: **de todo lo que le pasa a este usuario hoy, qué
 * merece avisarle**. Los `nudge` de cada sección siguen siendo la señal en
 * contexto dentro de su pantalla; este motor es el que puede comparar un
 * arriendo vencido contra un tope excedido y decir cuál va primero.
 *
 * **Devuelve datos, nunca frases** (ADR 066 D2, mismo criterio que
 * `infra/sugerencias-categoria.js`): el copy es de cada superficie, dentro del
 * [ADR 003](../../docs/DECISIONS/003-tono-neutral-profesional.md).
 *
 * **No detecta nada nuevo** (ADR 066 D3): cada tipo se apoya en la función que
 * ya vive en su dominio, ya testeada. Acá solo se filtra, se clasifica por
 * severidad y se ordena. Por eso este archivo importa siete `logic.js` de
 * dominios: es un recolector, y un recolector está encima de sus fuentes. Lo
 * hace por la vía que autoriza el
 * [ADR 060](../../docs/DECISIONS/060-lectura-cross-domain-de-solo-lectura.md):
 * solo `logic.js` puros, nunca `index.js`/`view.js`, y solo lectura (desde
 * HF.2b también `agenda/logic.js`, por los débitos automáticos). El
 * precedente ya estaba en `infra/notificaciones.js`.
 *
 * **No recorta la lista** (ADR 066 D4): cuántos avisos mostrar lo decide cada
 * superficie, que es la que sabe cuánto espacio tiene.
 *
 * Puro y testeable en Node: no lee `S`, no toca el DOM, la fecha entra como
 * `hoyISO`.
 */

import { vencidosSinPagar, compromisosProximos, resumenSuscripciones, MINIMO_SUSCRIPCIONES_AVISO, avancesRecientes, MINIMO_AVANCES_AVISO, DIAS_AVANCES_RECIENTES } from '../dominio/compromisos/logic.js';
import { alertasLimites } from '../dominio/presupuesto/logic.js';
import { apartadosProximos, estaListoParaReiniciar } from '../dominio/apartados/logic.js';
import { estadoPrestamo, calcularPendiente } from '../dominio/personales/logic.js';
import { estadoDistribucion } from '../dominio/tesoreria/logic.js';
import { estadosDebitosAutomaticos } from '../dominio/agenda/logic.js';
import { recordatoriosParaAvisar } from '../dominio/agenda/recordatorios.js';
import { fechaMetaAlcanzada } from '../dominio/metas/logic.js';
import { fechaVencimientoInversion, nombreDeInversion, yaVencio } from '../dominio/inversiones/logic.js';
import { progresoCompromiso, aportadoEnPeriodo } from '../dominio/ahorro/logic.js';
import { diasHastaFecha } from './bolsas.js';
import { ve, nivelActual } from './nivel.js';
import { ocurrenciasEnMes, frecuenciaPrincipalIngresos } from './vencimientos.js';
import { pagosPendientesDelMes } from './estado-obligacion.js';
import { leerSesion } from './nube.js';

// ── VOCABULARIO DEL MOTOR ────────────────────────────────────────

/**
 * Los tipos de aviso, en el orden de la tabla del ADR 066 D3; los últimos
 * llegaron después (CFG.4b, MV2.15a con el ADR 099 D4, el conflicto de la
 * nube con el ADR 122 D6 y el compromiso del fondo con el ADR 214).
 */
export const TIPOS_AVISO = Object.freeze([
  'compromiso-vencido',
  'compromiso-proximo',
  'limite-excedido',
  'limite-alerta',
  'apartado-proximo',
  'apartado-listo',
  'prestamo-vencido',
  'prestamo-proximo',
  'dia-de-pago',
  'respaldo-atrasado',
  'ingreso-por-distribuir',
  'nube-por-decidir',
  'debito-sin-saldo',
  'suscripciones-varias',
  'meta-alcanzada',
  'avances-seguidos',
  'fondo-compromiso',
  'cuota-terminada',
  // MEJ.6c (ADR 292): los recordatorios que la persona puso en el Calendario.
  'recordatorio',
  // BUG-047: la inversión cuyo plazo ya pasó y sigue anotada igual.
  'inversion-vencida',
]);

/** Severidades de mayor a menor. El orden del array ES el ranking. */
export const SEVERIDADES = Object.freeze(['urgente', 'alta', 'media', 'baja']);

/**
 * Severidades que justifican interrumpir con una notificación del sistema
 * operativo (ADR 066 D5). Todo lo demás espera dentro de la app: un apartado a
 * seis días no despierta el teléfono.
 */
export const SEVERIDADES_QUE_INTERRUMPEN = Object.freeze(['urgente', 'alta']);

/** Días de anticipación de `compromiso-proximo`. El umbral histórico del motor. */
export const DIAS_COMPROMISO_PROXIMO = 3;

/**
 * Días de anticipación de `debito-sin-saldo` (HF.2b): los mismos tres de
 * `compromiso-proximo`, que es el aviso al que reemplaza cuando la cuenta no
 * alcanza.
 */
export const DIAS_DEBITO_SIN_SALDO = 3;

/**
 * Días de anticipación de `apartado-proximo`. **No es el `DIAS_PROXIMO` (30) del
 * dominio**: 30 días es el umbral correcto para listar en la sección, pero como
 * aviso del día no distingue nada porque casi siempre habría uno (ADR 066,
 * alternativas rechazadas). El dominio conserva su constante intacta.
 */
export const DIAS_APARTADO_PROXIMO = 7;

/**
 * Días que una meta alcanzada sigue siendo novedad (INI.1, ADR 149 D4). Una
 * semana: lo bastante para verla aunque no se abra Finko todos los días, y se
 * va sola, sin pedir que nadie la descarte.
 */
export const DIAS_META_ALCANZADA = 7;

/**
 * Días que una compra a cuotas recién pagada sigue siendo novedad (CUO.2,
 * ADR 247 D3): la misma semana de la meta alcanzada, y por la misma razón.
 */
export const DIAS_CUOTA_TERMINADA = 7;

/**
 * Días antes del cierre del período en que el compromiso del fondo que falta
 * empieza a avisar (AHO.3, ADR 214 D1): la misma semana de
 * `apartado-proximo`. Antes, al período le queda tiempo y lo dice la tarjeta
 * del compromiso en la lente Fondo.
 */
export const DIAS_FONDO_COMPROMISO = 7;

/** Días de anticipación de `prestamo-proximo` (fecha pactada de devolución). */
export const DIAS_PRESTAMO_PROXIMO = 3;

/**
 * Días sin un respaldo (JSON) exportado que activan `respaldo-atrasado` en
 * severidad `media` (CFG.4b, ADR 043 D2.2). Un mes de margen: bastante para no
 * molestar por un respaldo reciente, poco para dejar pasar el problema que
 * abrió el ADR (perder el historial por no acordarse de exportar).
 */
export const DIAS_RESPALDO_ATRASADO = 30;

/**
 * Días sin respaldo que escalan el aviso a `alta` (interrumpe con notificación
 * del sistema, ADR 066 D5). Tres meses: bastante más que el umbral base, para
 * que solo escale quien de verdad dejó pasar mucho tiempo.
 */
export const DIAS_RESPALDO_CRITICO = 90;

/**
 * Las cinco secciones de origen de un aviso (CFG.3c, ADR 066 nota 2026-08-13).
 * Es la granularidad que expone la preferencia del usuario: por sección, no
 * por los nueve `TIPOS_AVISO` uno por uno. Un compromiso vencido y uno próximo
 * son la misma fuente para quien decide si quiere o no avisos de esa fuente;
 * separarlos en el interruptor multiplicaría los controles sin agregar una
 * decisión real (ver ADR 066, alternativas rechazadas).
 */
export const SECCIONES_AVISO = Object.freeze(['compromisos', 'presupuesto', 'apartados', 'personales', 'tesoreria', 'respaldo']);

/** Etiqueta legible de cada sección, para el interruptor de Ajustes (CFG.3c). */
export const LABEL_SECCION_AVISO = Object.freeze({
  compromisos: 'Deudas y pagos fijos',
  presupuesto: 'Límites de gasto',
  apartados:   'Apartados',
  personales:  'Préstamos personales',
  tesoreria:   'Día de pago',
  respaldo:    'Respaldo de tus datos',
});

const _RX_HOY = /^(\d{4})-(\d{2})-(\d{2})$/;

/** Mapea la severidad de `vencidosSinPagar` a la escala del motor. */
const _SEVERIDAD_ATRASO = { leve: 'media', moderada: 'alta', urgente: 'urgente' };

// ── HELPERS ──────────────────────────────────────────────────────

/**
 * Un aviso ya armado. `nombre` es dato del usuario (el nombre del compromiso, la
 * categoría del tope), nunca una frase; `dias` se lee junto a `sentido`.
 *
 * @param {object} datos
 * @returns {Aviso}
 */
function _aviso({ tipo, severidad, id, nombre, monto = null, dias = null, sentido = null, seccion, extra = null }) {
  return { id: `${tipo}:${id}`, tipo, severidad, nombre: nombre ?? '', monto, dias, sentido, seccion, extra };
}

/**
 * Urgencia temporal comparable entre tipos distintos, para el orden dentro de
 * una misma severidad: un atraso de 12 días pesa más que uno de 2, y los dos
 * pesan más que algo que todavía no vence. El atraso entra en negativo, así que
 * un solo orden ascendente sirve para las dos direcciones del tiempo.
 */
function _urgencia(aviso) {
  if (aviso.dias === null) return 0;
  return aviso.sentido === 'atraso' ? -aviso.dias : aviso.dias;
}

/** Date a mediodía local desde 'YYYY-MM-DD': mismo criterio que `estadoPrestamo`. */
function _fechaRef(hoyISO) {
  return new Date(`${hoyISO}T12:00:00`);
}

/** Si la fecha que cae `dias` después de `hoyISO` es del mismo mes. */
function _mismoMesQueHoy(hoyISO, dias) {
  const ref = _fechaRef(hoyISO);
  const fecha = new Date(ref.getFullYear(), ref.getMonth(), ref.getDate() + (Number(dias) || 0), 12);
  return fecha.getMonth() === ref.getMonth() && fecha.getFullYear() === ref.getFullYear();
}

// ── RECOLECTORES POR FUENTE ──────────────────────────────────────

/**
 * Compromisos cuyo día de pago ya pasó y siguen sin cubrirse.
 *
 * Pide `umbralDiasAtraso: 1` a propósito: con atraso 0 el compromiso vence
 * **hoy**, no está atrasado, y ese caso ya lo cubre `compromiso-proximo` con
 * `dias: 0`. Así ningún compromiso genera dos avisos el mismo día sin necesidad
 * de de-duplicar nada después.
 *
 * El conjunto y el monto son los del lote (OB.1, ADR 151): lo que falta del
 * mes, no la cuota completa. Una deuda con un abono parcial decía en Atención
 * hoy la cuota entera y el lote que abre su botón cobraba el resto; y una
 * deuda personal sin cuota (D.13) salía "vencida" por $0 y el lote no la
 * traía. Lo que no tiene nada que pagar este mes no es un pago vencido.
 *
 * @param {Map<string, number>} montoPendiente id → monto de `pagosPendientesDelMes`.
 */
function _deCompromisosVencidos(compromisos, gastos, hoyISO, montoPendiente) {
  return vencidosSinPagar(compromisos, gastos, hoyISO, { umbralDiasAtraso: 1 })
    .filter(v => montoPendiente.has(v.id))
    .map(v => _aviso({
      tipo:      'compromiso-vencido',
      severidad: _SEVERIDAD_ATRASO[v.severidad] ?? 'media',
      id:        v.id,
      nombre:    v.descripcion,
      monto:     montoPendiente.get(v.id),
      dias:      v.diasAtraso,
      sentido:   'atraso',
      seccion:   'compromisos',
    }));
}

/**
 * Compromisos que vencen dentro de los próximos tres días (hoy incluido) y
 * siguen sin pagar. La fecha y el estado de pago son los del Calendario
 * (HF.0d, BUG-031): lo pagado antes de vencer no avisa, y un bimestral solo
 * avisa en su mes.
 *
 * Lo que vence hoy entra al lote: su conjunto y su monto son los del lote,
 * como el vencido.
 *
 * @param {Map<string, number>} montoPendiente id → monto de `pagosPendientesDelMes`.
 */
function _deCompromisosProximos(compromisos, gastos, hoyISO, montoPendiente) {
  return compromisosProximos(compromisos, DIAS_COMPROMISO_PROXIMO, _fechaRef(hoyISO), gastos)
    .filter(c => c.diasRestantes > 0 || (c.diasRestantes === 0 && montoPendiente.has(c.id)))
    .map(c => _aviso({
      // Hoy y mañana interrumpen; dos o tres días esperan en la app.
      tipo:      'compromiso-proximo',
      severidad: c.diasRestantes <= 1 ? 'alta' : 'media',
      id:        c.id,
      nombre:    c.descripcion,
      // Las deudas no tienen `monto` desde v6: lo que vence es la cuota (mismo
      // criterio `monto ?? cuotaMensual` de `sumarMontos`).
      monto:     (c.diasRestantes === 0 ? montoPendiente.get(c.id) : undefined)
        ?? Number(c.monto ?? c.cuotaMensual ?? 0),
      dias:      c.diasRestantes,
      sentido:   'restante',
      seccion:   'compromisos',
    }));
}

/**
 * Débitos automáticos de hoy a tres días cuya cuenta no alcanza (HF.2b, nota
 * al ADR 052; era la PA.1c). El banco los va a intentar cobrar solo, así que
 * lo que se puede hacer es hoy: pasar dinero a esa cuenta. Por eso `alta` aun
 * a tres días, a diferencia de `compromiso-proximo`, que a esa distancia es
 * `media`: un débito rechazado suele costar una multa o un recargo.
 *
 * El saldo es el de hoy, consumido en cascada primero por lo vencido sin
 * registrar y después por fecha (`estadosDebitosAutomaticos`, la misma regla de
 * la hoja "Pagos automáticos"). No cuenta ingresos que lleguen antes de la
 * fecha: Finko no los da por hechos.
 *
 * Lo vencido sin saldo no avisa acá: lo pide la hoja al abrir y ya lo cubre
 * `compromiso-vencido`.
 */
function _deDebitosSinSaldo(compromisos, gastos, cuentas, hoyISO) {
  return estadosDebitosAutomaticos(compromisos, gastos, cuentas, hoyISO, DIAS_DEBITO_SIN_SALDO)
    .filter(d => d.estado === 'sin-saldo' && d.fecha >= hoyISO)
    .map(d => _aviso({
      tipo:      'debito-sin-saldo',
      severidad: 'alta',
      id:        d.id,
      nombre:    d.descripcion,
      monto:     d.monto,
      dias:      diasHastaFecha(d.fecha, hoyISO),
      sentido:   'restante',
      seccion:   'compromisos',
      extra:     { cuentaId: d.cuentaDebitoId, cuentaNombre: d.cuentaNombre, falta: d.falta, fecha: d.fecha },
    }));
}

/** Categorías con el tope excedido o cerca de excederse, en el mes en curso. */
function _deLimites(presupuestos, gastos, anio, mes) {
  return alertasLimites(presupuestos, gastos, anio, mes).map(a => _aviso({
    tipo:      a.estado === 'excedido' ? 'limite-excedido' : 'limite-alerta',
    severidad: a.estado === 'excedido' ? 'alta' : 'media',
    id:        a.categoria,
    nombre:    a.categoria,
    // El monto del aviso es lo gastado, que es la cifra que el usuario
    // reconoce; el tope viaja en `extra` para quien quiera comparar.
    monto:     a.gastado,
    seccion:   'presupuesto',
    extra:     { porcentaje: a.porcentaje, asignado: a.asignado, estado: a.estado },
  }));
}

/**
 * Apartados con fecha cerca y apartados que ya reunieron el dinero.
 *
 * `apartado-listo` es la versión útil del "meta alcanzada" que pedía el brief:
 * es un estado que **persiste** hasta que el usuario usa el dinero y reinicia el
 * ciclo, no una noticia de hace un rato (ADR 066, alternativas rechazadas).
 */
function _deApartados(apartados, hoyISO) {
  const out = [];

  for (const a of apartadosProximos(apartados, hoyISO, DIAS_APARTADO_PROXIMO)) {
    out.push(_aviso({
      tipo:      'apartado-proximo',
      severidad: 'media',
      id:        a.id,
      nombre:    a.nombre,
      monto:     Math.max(0, (Number(a.montoObjetivo) || 0) - (Number(a.montoActual) || 0)),
      dias:      diasHastaFecha(a.fechaObjetivo, hoyISO),
      sentido:   'restante',
      seccion:   'apartados',
    }));
  }

  for (const a of Array.isArray(apartados) ? apartados : []) {
    if (!a || !estaListoParaReiniciar(a)) continue;
    out.push(_aviso({
      tipo:      'apartado-listo',
      severidad: 'baja',
      id:        a.id,
      nombre:    a.nombre,
      monto:     Number(a.montoActual) || 0,
      seccion:   'apartados',
    }));
  }

  return out;
}

/**
 * Los recordatorios propios (MEJ.6c, ADR 292), desde sus días de aviso hasta
 * el día. Interrumpen (severidad alta): la persona pidió que le avisaran. No
 * son de dinero: los pagos ya avisan por su lado.
 */
function _deRecordatorios(recordatorios, hoyISO) {
  return recordatoriosParaAvisar(recordatorios, hoyISO).map(({ recordatorio: r, fecha, dias }) => _aviso({
    tipo:      'recordatorio',
    severidad: 'alta',
    id:        r.id,
    nombre:    r.concepto,
    dias,
    sentido:   'restante',
    seccion:   'agenda',
    extra:     { fecha, hora: r.hora ?? null },
  }));
}

/**
 * Las inversiones cuyo plazo ya pasó (BUG-047): hay que ver si se renovó o si
 * ya devolvieron el dinero. Las que están por vencer van en "Ten cuidado"
 * (`ui/inicio-cuidado.js`). Severidad media: no despierta el teléfono. Quien
 * la dejó para después (`dejadas`) no la ve hasta el mes siguiente.
 */
function _deInversiones(inversiones, dejadas, hoyISO) {
  return (Array.isArray(inversiones) ? inversiones : [])
    .filter(i => Number(i?.monto) > 0 && yaVencio(i, hoyISO) && dejadas?.[`inversion:${i.id}`] !== hoyISO.slice(0, 7))
    .map((i) => {
      const fecha = fechaVencimientoInversion(i);
      return _aviso({
        tipo:      'inversion-vencida',
        severidad: 'media',
        id:        i.id,
        nombre:    nombreDeInversion(i),
        dias:      _diasTranscurridos(fecha, hoyISO),
        sentido:   'atraso',
        seccion:   'inversion',
        extra:     { fecha },
      });
    });
}

/**
 * Metas alcanzadas en la última semana (INI.1, ADR 149 D4). Revisa la
 * alternativa que el ADR 066 había rechazado ("meta alcanzada" como noticia
 * de hace un rato): ahora es una novedad con fecha de vencimiento, no un
 * estado que persiste. La fecha es la del aporte que la completó
 * (`fechaMetaAlcanzada`). Severidad baja: nunca despierta el teléfono.
 */
function _deMetas(metas, hoyISO) {
  const out = [];
  for (const m of Array.isArray(metas) ? metas : []) {
    const fecha = fechaMetaAlcanzada(m);
    if (!fecha) continue;
    const dias = _diasTranscurridos(fecha, hoyISO);
    if (dias === null || dias > DIAS_META_ALCANZADA || fecha > hoyISO) continue;
    out.push(_aviso({
      tipo:      'meta-alcanzada',
      severidad: 'baja',
      id:        m.id,
      nombre:    m.nombre,
      monto:     Number(m.montoActual) || 0,
      dias,
      sentido:   'atraso',
      seccion:   'metas',
    }));
  }
  return out;
}

/**
 * Compras a cuotas que terminaste de pagar en la última semana (CUO.2,
 * ADR 247 D3). La fecha es el día en que Finko bajó la cuota de la tarjeta
 * (`cuotaTerminada`, la pone `gastos/index.js`); `monto` es lo que bajó.
 * Severidad baja: es para enterarse, nunca despierta el teléfono.
 */
function _deCuotasTerminadas(compromisos, gastos, hoyISO) {
  const out = [];
  for (const g of Array.isArray(gastos) ? gastos : []) {
    if (!g?.consumoTC || !g.cuotaTerminada || !(Number(g.cuotas) > 1)) continue;
    const tarjeta = (compromisos ?? []).find(c => c?.id === g.compromisoId);
    if (!tarjeta) continue;
    const dias = _diasTranscurridos(g.cuotaTerminada, hoyISO);
    if (dias === null || dias > DIAS_CUOTA_TERMINADA || g.cuotaTerminada > hoyISO) continue;
    out.push(_aviso({
      tipo:      'cuota-terminada',
      severidad: 'baja',
      id:        g.id,
      nombre:    String(g.nota ?? '').trim() || String(g.compra?.negocio ?? '').trim() || g.categoria || 'Tu compra',
      monto:     Math.round((Number(g.monto) || 0) / Number(g.cuotas)),
      dias,
      sentido:   'atraso',
      seccion:   'compromisos',
      extra:     { tarjeta: tarjeta.descripcion ?? '', cuotas: Number(g.cuotas), cuotaNueva: Number(tarjeta.cuotaMensual) || 0 },
    }));
  }
  return out;
}

/**
 * El compromiso del fondo que falta cuando su período está por cerrar (AHO.3,
 * [ADR 214](../../docs/DECISIONS/214-compromiso-del-fondo-en-inicio.md) D1). Lo decía la lente Todo de
 * Ahorro, que se retiró (ADR 213). La medida es la de la tarjeta del
 * compromiso en la lente Fondo: lo prometido contra lo aportado en el período
 * de la frecuencia de cobro (`progresoCompromiso`, `aportadoEnPeriodo`).
 *
 * Avisa desde `DIAS_FONDO_COMPROMISO` días antes del cierre; `dias` es cuántos
 * faltan para el último día del período (0, el último) y `monto`, lo que
 * falta para cumplirlo. Severidad media: no despierta el teléfono. Sin
 * interruptor en Ajustes, como la meta alcanzada: lo apaga quitar el
 * compromiso.
 *
 * Exportada: "Esta semana" y la tarjeta de escritorio pintan la misma fecha y
 * la misma cifra sin pedir el motor entero.
 *
 * @param {{ ahorro?: object|null, ingresos?: Array, hoyISO: string }} params
 *        `S.ahorro` (con `fondoEmergencia`, `compromisoMensual` y `aportes`) y
 *        `S.ingresos` (la frecuencia de cobro).
 * @returns {Aviso|null}
 */
export function avisoCompromisoFondo({ ahorro = null, ingresos = [], hoyISO } = {}) {
  if (!_RX_HOY.test(String(hoyISO ?? ''))) return null;
  if (ahorro?.fondoEmergencia?.activo !== true) return null;
  const compromiso = Number(ahorro.compromisoMensual) || 0;
  if (compromiso <= 0) return null;

  const frecuencia = frecuenciaPrincipalIngresos((Array.isArray(ingresos) ? ingresos : []).filter(Boolean));
  const aportes = Array.isArray(ahorro.aportes) ? ahorro.aportes : [];
  const p = progresoCompromiso(compromiso, aportadoEnPeriodo(aportes, hoyISO, frecuencia), hoyISO, frecuencia);
  if (!p || p.completo) return null;

  // `diasRestantes` cuenta hoy: el último día del período vale 1.
  const dias = Math.max(0, p.diasRestantes - 1);
  if (dias > DIAS_FONDO_COMPROMISO) return null;

  return _aviso({
    tipo:      'fondo-compromiso',
    severidad: 'media',
    id:        'fondo',
    nombre:    '',
    monto:     p.faltante,
    dias,
    sentido:   'restante',
    seccion:   'fondo',
    extra:     { frecuencia, objetivo: p.objetivo, aportado: p.aportado },
  });
}

/**
 * Préstamos personales con fecha pactada: la que ya pasó y la que está cerca.
 *
 * **Nunca pasan de `media`**, ni con un año de atraso: el ADR 047 fija que el
 * lenguaje de esta sección recuerda y no presiona, y una notificación del
 * sistema por dinero que le debe un amigo es exactamente la presión que ese ADR
 * rechaza. Interrumpir el teléfono queda para lo que el usuario debe, no para lo
 * que le deben.
 */
function _dePrestamos(personales, hoyISO) {
  const ref = _fechaRef(hoyISO);
  const out = [];

  for (const p of Array.isArray(personales) ? personales : []) {
    if (!p || p.liquidado === true) continue;

    const estado = estadoPrestamo(p, ref);
    const esProximo = (estado.tipo === 'proximo' && estado.dias <= DIAS_PRESTAMO_PROXIMO)
      || estado.tipo === 'hoy';
    if (estado.tipo !== 'vencido' && !esProximo) continue;

    out.push(_aviso({
      tipo:      estado.tipo === 'vencido' ? 'prestamo-vencido' : 'prestamo-proximo',
      severidad: estado.tipo === 'vencido' ? 'media' : 'baja',
      id:        p.id,
      nombre:    p.persona,
      monto:     calcularPendiente(p, ref),
      dias:      estado.dias,
      sentido:   estado.tipo === 'vencido' ? 'atraso' : 'restante',
      seccion:   'personales',
    }));
  }

  return out;
}

/**
 * Ingresos fijos que caen hoy. La regla de frecuencias es la del motor de
 * vencimientos (`ocurrenciasEnMes`), no una copia: un quincenal cae dos veces al
 * mes y un anual solo en su mes del ciclo.
 */
function _deDiaDePago(ingresos, anio, mes, dia) {
  return (Array.isArray(ingresos) ? ingresos : [])
    .filter(i => i && i.activo !== false && ocurrenciasEnMes(i, anio, mes - 1).includes(dia))
    .map(i => _aviso({
      tipo:      'dia-de-pago',
      severidad: 'media',
      id:        i.id,
      nombre:    i.descripcion,
      monto:     Number(i.monto) || 0,
      dias:      0,
      sentido:   'restante',
      seccion:   'tesoreria',
    }));
}

/**
 * El cobro del periodo llegó y todavía no se distribuye (MV2.15a, ADR 099 D4).
 *
 * Es el mismo guard del aviso de distribuir de Inicio (CAL.1) y del panel de
 * Mis cuentas, `estadoDistribucion`, con sus mismas entradas: el último
 * periodo distribuido y el cobro que el usuario confirmó (MC.13f). Solo
 * `listo` avisa: 'por-confirmar' pregunta en Mis cuentas, no acá.
 *
 * Es opcional: sin `distribucion` no se calcula, así que las notificaciones y
 * las superficies que no lo piden ven el motor de siempre. `media` no
 * interrumpe (ADR 066 D5).
 */
/**
 * ADR 122 D6 (tablero 3, sincronización): un conflicto entre este teléfono y
 * la nube se avisa una vez en "Atención hoy", con su acción. Mientras está por
 * decidir, la nube no sincroniza (`config/nube.js`). Severidad media: no
 * despierta el teléfono. No tiene interruptor propio en Ajustes: un conflicto
 * no es algo que se pueda dejar de decidir.
 *
 * @param {boolean} porDecidir
 */
function _deNube(porDecidir) {
  if (!porDecidir) return [];
  return [_aviso({
    tipo:      'nube-por-decidir',
    severidad: 'media',
    id:        'nube',
    nombre:    'Tu copia en la nube',
    seccion:   'nube',
  })];
}

function _deIngresoPorDistribuir(ingresos, distribucion, hoyISO) {
  if (!distribucion) return [];
  const estado = estadoDistribucion(
    Array.isArray(ingresos) ? ingresos : [],
    distribucion.ultimaPeriodo ?? null,
    _fechaRef(hoyISO),
    distribucion.cobroConfirmadoPeriodo ?? null,
  );
  if (estado.estado !== 'listo') return [];

  return [_aviso({
    tipo:      'ingreso-por-distribuir',
    severidad: 'media',
    id:        estado.periodoISO,
    nombre:    '',
    dias:      _diasTranscurridos(estado.periodoISO, hoyISO),
    sentido:   'atraso',
    seccion:   'tesoreria',
    extra:     { periodoISO: estado.periodoISO, esHoy: estado.esHoy },
  })];
}

/**
 * Varias suscripciones a la vez (SUS.1c, ADR 146 D6): con
 * `MINIMO_SUSCRIPCIONES_AVISO` o más, cuántas son y cuánto suman al mes y al
 * año. Finko no sabe si se usan: el aviso pregunta, no acusa. Severidad baja:
 * nunca despierta el teléfono. Una vez revisadas (`revisadasMes`, la acción
 * de Inicio), callan hasta el mes siguiente: un aviso de todos los días deja
 * de leerse. Va con el interruptor de "Deudas y pagos fijos": son fijos.
 *
 * @param {Array} compromisos
 * @param {string} mesISO - 'YYYY-MM' de hoy.
 * @param {string|null} revisadasMes - `S.config.suscripcionesRevisadas`.
 */
function _deSuscripciones(compromisos, mesISO, revisadasMes) {
  if (revisadasMes === mesISO) return [];
  const r = resumenSuscripciones(compromisos);
  if (r.cuantas < MINIMO_SUSCRIPCIONES_AVISO) return [];
  return [_aviso({
    tipo:      'suscripciones-varias',
    severidad: 'baja',
    id:        'suscripciones',
    nombre:    'Tus suscripciones',
    monto:     r.mensual,
    seccion:   'compromisos',
    extra:     { cuantas: r.cuantas, anual: r.anual, nombres: r.nombres, mesISO },
  })];
}

/**
 * AVC.1c (ADR 169 D8): dos o más avances con tarjeta en 90 días, contando los
 * que llegaron a una cuenta y los gastos pagados con un avance. Es el patrón,
 * no el caso: un solo aviso para todas las tarjetas. Severidad media: no
 * interrumpe (ADR 066 D5). Va con "Deudas y pagos fijos".
 *
 * @param {Array} compromisos
 * @param {Array} gastos
 * @param {string} hoyISO
 */
function _deAvances(compromisos, gastos, hoyISO) {
  const r = avancesRecientes(compromisos, gastos, hoyISO);
  if (r.cuantos < MINIMO_AVANCES_AVISO) return [];
  return [_aviso({
    tipo:      'avances-seguidos',
    severidad: 'media',
    id:        'avances',
    nombre:    'Tus avances',
    monto:     r.monto,
    seccion:   'compromisos',
    extra:     { cuantos: r.cuantos, dias: DIAS_AVANCES_RECIENTES },
  })];
}

/**
 * Días transcurridos entre `desde` (pasado) y `hoyISO`, siempre positivo o
 * cero. Reusa `diasHastaFecha`, escrita para fechas futuras: para una fecha
 * pasada devuelve negativo, así que acá se invierte el signo.
 */
function _diasTranscurridos(desde, hoyISO) {
  const d = diasHastaFecha(desde, hoyISO);
  return d === null ? null : Math.max(0, -d);
}

/**
 * Aviso de respaldo atrasado (CFG.4b, ADR 043 D2.2).
 *
 * A diferencia de los demás recolectores, no detecta un registro nuevo: mide
 * una **ausencia** (cuánto hace que nadie exporta), así que el disparador es
 * el paso del tiempo. `desde` es el último respaldo si existe, o
 * `primerUsoISO` si nunca hubo uno: el reloj arranca cuando empezó a haber
 * algo que perder, no antes, para no molestar a un usuario que instaló la
 * app ayer y todavía no tiene con qué perder nada.
 *
 * Sin datos que perder (`hayDatos` falso), no hay nada que avisar.
 */
function _deRespaldo(ultimoRespaldoISO, primerUsoISO, hoyISO, hayDatos) {
  if (!hayDatos) return [];
  const desde = ultimoRespaldoISO ?? primerUsoISO;
  if (!desde) return [];

  const dias = _diasTranscurridos(desde, hoyISO);
  if (dias === null || dias < DIAS_RESPALDO_ATRASADO) return [];

  return [_aviso({
    tipo:      'respaldo-atrasado',
    severidad: dias >= DIAS_RESPALDO_CRITICO ? 'alta' : 'media',
    id:        'respaldo',
    nombre:    'Respaldo de tus datos',
    dias,
    sentido:   'atraso',
    seccion:   'respaldo',
    // Sin ninguna copia, `dias` cuenta desde el primer uso: no se puede decir "hace N días".
    extra:     { nunca: !ultimoRespaldoISO },
  })];
}

/**
 * true si hay algo que perder si el dispositivo se pierde sin respaldo
 * (CFG.4b). Cubre las seis colecciones financieras del estado: las cinco que
 * ya recibe el motor (`compromisos`, `presupuestos`, `apartados`,
 * `personales`, `ingresos`) más `gastos`, `cuentas`, `metas` e `inversiones`,
 * que ningún otro tipo de aviso necesita pero que sí son datos que perder.
 *
 * @param {object} colecciones
 * @returns {boolean}
 */
export function hayDatosParaRespaldar({
  compromisos = [], presupuestos = [], apartados = [], personales = [], ingresos = [],
  gastos = [], cuentas = [], metas = [], inversiones = [],
} = {}) {
  return [compromisos, presupuestos, apartados, personales, ingresos, gastos, cuentas, metas, inversiones]
    .some(col => Array.isArray(col) && col.length > 0);
}

// ── API PÚBLICA ──────────────────────────────────────────────────

/**
 * Todos los avisos que aplican hoy, ordenados por severidad, luego por urgencia
 * temporal y luego por monto. La lista **no se recorta**: el tope es de cada
 * superficie (ADR 066 D4).
 *
 * Cada colección se recibe por parámetro (el motor no lee `S`), y todas son
 * opcionales: un usuario sin apartados no necesita pasar `apartados`.
 *
 * @param {object} params
 * @param {Array}  [params.compromisos]  `S.compromisos`.
 * @param {Array}  [params.gastos]       `S.gastos` (para saber qué ya se pagó).
 * @param {Array}  [params.presupuestos] `S.presupuestos` (topes por categoría).
 * @param {Array}  [params.apartados]    `S.apartados`.
 * @param {Array}  [params.personales]   `S.personales` (lo que te deben).
 * @param {Array}  [params.ingresos]     `S.ingresos` (fijos, para el día de pago).
 * @param {Array}  [params.cuentas]      `S.cuentas` (HF.2b: si alcanza un débito automático).
 * @param {Array}  [params.metas]        `S.metas` (INI.1: la meta alcanzada en la última semana).
 * @param {string|null} [params.ultimoRespaldoISO] `S.config.ultimoRespaldoISO` (CFG.4b).
 * @param {string|null} [params.primerUsoISO]      `S.config.primerUsoISO` (CFG.4b), referencia
 *                                                  si nunca hubo un respaldo.
 * @param {boolean} [params.hayDatosParaRespaldar]  Si hay algo que perder (ver la función del
 *                                                  mismo nombre exportada por este módulo).
 * @param {{ultimaPeriodo: string|null, cobroConfirmadoPeriodo: string|null}|null} [params.distribucion]
 *        `S.config.ultimaDistribucionPeriodo` y `S.config.cobroConfirmadoPeriodo`. Sin él no
 *        hay `ingreso-por-distribuir` (MV2.15a, ADR 099 D4).
 * @param {string|null} [params.suscripcionesRevisadas] `S.config.suscripcionesRevisadas` ('YYYY-MM'):
 *        el mes en que el usuario ya revisó sus suscripciones (SUS.1c).
 * @param {object|null} [params.ahorro] `S.ahorro`: el compromiso del fondo (AHO.3, ADR 214).
 *        Sin él no hay `fondo-compromiso`.
 * @param {object[]} [params.recordatorios] `S.recordatorios` (MEJ.6c, ADR 292).
 * @param {object[]} [params.inversiones] `S.inversiones` (BUG-047).
 * @param {Record<string, string>|null} [params.dejadas] `S.config.dejadoEsteMes`: lo que la persona dejó para otro mes.
 * @param {string} params.hoyISO         'YYYY-MM-DD' de referencia (inyectable).
 * @returns {Aviso[]} `[]` si `hoyISO` no es una fecha con forma válida.
 */
export function recolectarAvisos({
  compromisos  = [],
  gastos       = [],
  presupuestos = [],
  apartados    = [],
  personales   = [],
  ingresos     = [],
  cuentas      = [],
  metas        = [],
  ultimoRespaldoISO = null,
  primerUsoISO = null,
  hayDatosParaRespaldar: hayDatos = false,
  distribucion = null,
  nubePorDecidir = false,
  suscripcionesRevisadas = null,
  ahorro       = null,
  recordatorios = [],
  inversiones  = [],
  dejadas      = null,
  hoyISO,
} = {}) {
  const m = _RX_HOY.exec(String(hoyISO ?? ''));
  if (!m) return [];

  const anio = +m[1];
  const mes  = +m[2];
  const dia  = +m[3];

  // HF.2b: un débito que no alcanza se avisa una sola vez (ADR 091). Su
  // "vence en N días" sobra: lo dice el aviso del débito.
  const sinSaldo = _deDebitosSinSaldo(compromisos, gastos, cuentas, hoyISO);
  const conAvisoDeDebito = new Set(sinSaldo.map(a => a.id.slice('debito-sin-saldo:'.length)));

  // OB.1: lo vencido y lo de hoy dicen el monto que cobra el lote.
  const montoPendiente = new Map(
    pagosPendientesDelMes(compromisos, gastos, hoyISO.slice(0, 7), hoyISO).map(p => [p.id, p.monto]),
  );

  // GAS.9c (ADR 183 D3): una obligación vencida ya avisa; su "vence en N
  // días" sobra si esa fecha es de este mes, porque el pago que la ponga al
  // día cubre todo el mes. La de otro mes es otro pago y sí avisa.
  const vencidos = _deCompromisosVencidos(compromisos, gastos, hoyISO, montoPendiente);
  const conAvisoDeVencido = new Set(vencidos.map(a => a.id.slice('compromiso-vencido:'.length)));
  const cubiertoPorElVencido = (a) => conAvisoDeVencido.has(a.id.slice('compromiso-proximo:'.length))
    && _mismoMesQueHoy(hoyISO, a.dias);

  const avisos = [
    ...vencidos,
    ..._deCompromisosProximos(compromisos, gastos, hoyISO, montoPendiente)
      .filter(a => !conAvisoDeDebito.has(a.id.slice('compromiso-proximo:'.length)))
      .filter(a => !cubiertoPorElVencido(a)),
    ...sinSaldo,
    ..._deLimites(presupuestos, gastos, anio, mes),
    ..._deApartados(apartados, hoyISO),
    ...[avisoCompromisoFondo({ ahorro, ingresos, hoyISO })].filter(Boolean),
    ..._deMetas(metas, hoyISO),
    ..._dePrestamos(personales, hoyISO),
    ..._deDiaDePago(ingresos, anio, mes, dia),
    ..._deRespaldo(ultimoRespaldoISO, primerUsoISO, hoyISO, hayDatos),
    ..._deIngresoPorDistribuir(ingresos, distribucion, hoyISO),
    ..._deNube(nubePorDecidir),
    ..._deSuscripciones(compromisos, hoyISO.slice(0, 7), suscripcionesRevisadas),
    ..._deAvances(compromisos, gastos, hoyISO),
    ..._deCuotasTerminadas(compromisos, gastos, hoyISO),
    ..._deRecordatorios(recordatorios, hoyISO),
    ..._deInversiones(inversiones, dejadas, hoyISO),
  ];

  return avisos.sort((a, b) => {
    const s = SEVERIDADES.indexOf(a.severidad) - SEVERIDADES.indexOf(b.severidad);
    if (s !== 0) return s;
    const u = _urgencia(a) - _urgencia(b);
    if (u !== 0) return u;
    return (Number(b.monto) || 0) - (Number(a.monto) || 0);
  });
}

/**
 * Los avisos que justifican una notificación del sistema operativo (ADR 066 D5).
 * Conserva el orden que trae la lista.
 *
 * @param {Aviso[]} avisos Salida de `recolectarAvisos`.
 * @returns {Aviso[]}
 */
export function avisosQueInterrumpen(avisos) {
  if (!Array.isArray(avisos)) return [];
  return avisos.filter(a => SEVERIDADES_QUE_INTERRUMPEN.includes(a?.severidad));
}

/**
 * Aplica la preferencia del usuario por sección (CFG.3c, `S.config.avisosPorSeccion`).
 * Conserva el orden. Sección ausente del mapa de preferencias = activada: el
 * campo es aditivo (schema v40) y un usuario que nunca tocó el interruptor
 * sigue viendo todo, mismo criterio que el resto de preferencias opcionales
 * de `S.config` (ver `contexto/inicio.md`, `ocultarSaldo`).
 *
 * @param {Aviso[]} avisos Salida de `recolectarAvisos`.
 * @param {Record<string, boolean>} [prefs] `S.config.avisosPorSeccion`.
 * @returns {Aviso[]}
 */
export function filtrarPorPreferencia(avisos, prefs) {
  if (!Array.isArray(avisos)) return [];
  return avisos.filter(a => (prefs?.[a?.seccion]) !== false);
}

/**
 * @typedef {object} Aviso
 * @property {string} id         `tipo:idDelItem`, único dentro de una recolección.
 * @property {string} tipo       Uno de `TIPOS_AVISO`.
 * @property {string} severidad  Una de `SEVERIDADES`.
 * @property {string} nombre     Dato del usuario (nombre del compromiso, categoría del tope).
 * @property {number|null} monto COP en juego, o null si el aviso no tiene cifra.
 * @property {number|null} dias  Cantidad de días; se lee junto a `sentido`.
 * @property {'atraso'|'restante'|null} sentido Hacia atrás o hacia adelante en el tiempo.
 * @property {string} seccion    Hash de la sección donde se resuelve (`compromisos`, `presupuesto`, ...).
 * @property {object|null} extra Datos propios del tipo (ej. `porcentaje` del tope).
 */

/**
 * Los avisos de hoy armados desde el estado completo y filtrados por la
 * preferencia de cada sección (CFG.3c). Es el mismo conjunto que lee "Atención
 * hoy": lo comparten el panel de avisos de Inicio y la pestaña "Hoy" del
 * bloque Inicio (APR.1c), para que no cuenten distinto.
 *
 * @param {object} state - `S`.
 * @param {string} hoyISO - `YYYY-MM-DD`.
 * @returns {Aviso[]}
 */
export function avisosDeHoy(state, hoyISO) {
  return filtrarPorPreferencia(
    recolectarAvisos({
      compromisos:  state.compromisos,
      gastos:       state.gastos,
      presupuestos: state.presupuestos,
      apartados:    state.apartados,
      personales:   state.personales,
      ingresos:     state.ingresos,
      cuentas:      state.cuentas,
      metas:        state.metas,
      ultimoRespaldoISO: state.config?.ultimoRespaldoISO ?? null,
      primerUsoISO:      state.config?.primerUsoISO ?? null,
      hayDatosParaRespaldar: hayDatosParaRespaldar({
        compromisos: state.compromisos, presupuestos: state.presupuestos, apartados: state.apartados,
        personales: state.personales, ingresos: state.ingresos, gastos: state.gastos,
        cuentas: state.cuentas, metas: state.metas, inversiones: state.inversiones,
      }),
      distribucion: {
        ultimaPeriodo:          state.config?.ultimaDistribucionPeriodo ?? null,
        cobroConfirmadoPeriodo: state.config?.cobroConfirmadoPeriodo ?? null,
      },
      nubePorDecidir: leerSesion()?.porDecidir === true,
      suscripcionesRevisadas: state.config?.suscripcionesRevisadas ?? null,
      ahorro:       state.ahorro ?? null,
      recordatorios: state.recordatorios ?? [],
      inversiones:  state.inversiones ?? [],
      dejadas:      state.config?.dejadoEsteMes ?? null,
      hoyISO,
    }),
    state.config?.avisosPorSeccion,
  ).filter(a => !_AVISOS_DE_CONSEJO.has(a.tipo) || ve('consejos', nivelActual(state.config)));
}

/**
 * Avisos que son un consejo y no un hecho (ADR 230 D14): Avanzado no los ve.
 * "Tus avances" cuenta un patrón para enseñar que cuesta; "Tus suscripciones"
 * invita a revisar lo que se cobra solo (D16). Quien ya lo sabe no necesita
 * que se lo repitan.
 */
const _AVISOS_DE_CONSEJO = new Set(['avances-seguidos', 'suscripciones-varias']);
