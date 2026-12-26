/**
 * mano-datos.js - las cuentas de "Llenar a mano" (ADR 288): qué falta para
 * guardar, qué conviene revisar y cómo queda todo si se guarda. Puro: recibe
 * lo que se llena (`m`), los datos de Finko (`s`) y cómo se ven (`d`).
 *
 * El HTML que sale de aquí ya va escapado.
 */

import { BANCOS_CO, SUBCATEGORIAS_GASTO, TARJETA_PREFIJO } from '../core/constants.js';
import { calcularMontoTotalFondo, calcularObjetivoFondo } from '../dominio/ahorro/logic.js';
import { avisoTasaAlta, tasaMensualToEA } from '../dominio/compromisos/logic/modelo.js';
import { fijoDicho } from '../dominio/documentos/apartado.js';
import { fijosDelMes } from '../dominio/compromisos/logic/fijos-mes.js';
import { diaSemana, fechaLarga, mesDe } from '../dominio/compromisos/fijos-textos.js';
import { nombreDeuda } from '../dominio/compromisos/deudas-textos.js';
import { calcularPendiente } from '../dominio/personales/logic.js';
import { calcularProgreso, gastadoDeLaParte } from '../dominio/presupuesto/logic.js';
import { normal } from '../dominio/documentos/entender.js';
import { gastosFijosMensuales } from '../infra/bolsas.js';
import { costoGMF, retirosGMFDelMes, trasladoMismoBanco } from '../infra/gmf.js';
import { interesDelPago } from '../infra/interes-deuda.js';
import { proyectarInversion } from '../infra/portafolio.js';
import { hijosDeCategoria } from '../infra/taxonomia.js';
import { diaCorto, esc, f } from '../infra/utils.js';
import { ocurrenciasEnRango } from '../infra/vencimientos.js';
import * as datos from './anotar-datos.js';
import { A_QUIEN, CLASES_FIJO } from './mano-opciones.js';
import { FORMULARIOS } from './mano-tipos.js';

/**
 * @typedef {object} Mano  Lo que se está llenando.
 * @property {string} tipo        Uno de FORMULARIOS.
 * @property {number|null} monto
 * @property {string} nombre
 * @property {string} fecha
 * @property {string|null} [cuentaId]   '' es una que no está en Finko.
 * @property {string|null} [destinoId]  A dónde llega (Entre cuentas).
 * @property {string|null} [categoria]
 * @property {string} [id]        La deuda, la meta, la reserva o el préstamo que ya existe.
 * @property {string|null} [hasta] Para cuándo: el último día del mes elegido.
 * @property {number|null} [diaPago]
 * @property {string} [frecuencia]
 * @property {'persona'|'banco'|'tienda'|'otra'|'tarjeta'} [aQuien]
 * @property {'servicio'|'suscripcion'|'arriendo'|'otro'} [clase]  De un pago fijo; en una inversión, qué es.
 * @property {boolean} [porLlegar] Un ingreso que todavía no llega.
 * @property {Llega} [llega]
 * @property {string|null} [proximo] El día en que se espera.
 * @property {boolean} [soloParte] Un límite de una parte de la categoría.
 * @property {string|null} [parteId]
 * @property {number|null} [meses]  Para cuántos meses es el fondo.
 * @property {'mensual'|'EA'} [interesUnidad]
 * @property {string} [pago]       La llave o la cuenta para pagarle.
 * @property {string} [cuentaDebitoId]
 * @property {number|null} [cuota]
 * @property {string} [cambia]     El límite que se vino a cambiar: su categoría.
 * @property {{ categoria: string, monto: number, porque: string }|null} [sugerido] El valor con que se abrió un límite.
 * @property {string} [interes]    Como se escribió, en %.
 */

/** @typedef {{ frecuencia: 'Única vez'|'Semanal'|'Quincenal'|'Mensual', dia: number, semana: number, fecha?: string }} Llega  Cuándo se espera un ingreso. */
/** @typedef {{ hoyISO: string, nivel: string, ocultos: boolean, plata: (n: number) => string }} Como */

/** La cuenta de efectivo que se crea al guardar, si la persona no tiene una. */
export const EFECTIVO_NUEVO = 'efectivo-nuevo';

const _n = v => Number(v) || 0;
const _b = t => `<b>${esc(t)}</b>`;
export const mesYAnio = iso => `${mesDe(iso)} de ${iso.slice(0, 4)}`;
export const cuentaDe = (m, s, id = m.cuentaId) => datos.activas(s.cuentas).find(c => c.id === id) ?? null;
export const tasaDe = m => Number(String(m.interes ?? '').replace(',', '.').replace(/[^\d.]/g, '')) || 0;

/** El interés de una deuda como lo guarda Finko: una entidad, al año; una persona, como se dijo. */
export const tasaDeLaDeuda = m => (m.aQuien !== 'persona' && m.interesUnidad !== 'EA' ? Math.round(tasaMensualToEA(tasaDe(m) / 100) * 10_000) / 100 : tasaDe(m));

// ── LO QUE SE PREGUNTA ───────────────────────────────────────────

/** Las preguntas de un formulario, según lo que ya se dijo. @returns {{ cuanto: string, que: string, ejemplo: string }} */
export function preguntasDe(m) {
  const t = FORMULARIOS[m.tipo];
  const suyo = m.tipo === 'fijos' ? CLASES_FIJO[m.clase] : m.tipo === 'deudas' ? A_QUIEN[m.aQuien] : null;
  const cuanto = m.tipo === 'ingreso' && m.porLlegar ? '¿Cuánto te va a llegar?' : m.tipo === 'deudas' && m.aQuien === 'persona' ? '¿Cuánto le debes?' : m.tipo === 'fijos' && m.cuotas > 1 ? '¿Cuánto es cada cuota?' : t.cuanto;
  return { cuanto, que: suyo?.que ?? t.que ?? '', ejemplo: suyo?.ejemplo ?? t.ejemplo ?? '' };
}

const _CLASE_DE = { 'Servicios públicos': 'servicio', 'Internet y TV': 'servicio', Celular: 'servicio', Streaming: 'suscripcion', Suscripciones: 'suscripcion', Arriendo: 'arriendo' };
const _CATEGORIA_DE = { servicio: 'Servicios públicos', suscripcion: 'Suscripciones', arriendo: 'Arriendo' };

/** Lo que el nombre de un pago fijo dice de él: "Luz" es un servicio público. */
const _fijoDicho = m => (m.nombre?.trim() ? fijoDicho(normal(m.nombre), { documento: true }) : null);

/** La clase que dice el nombre, o null si no se sabe. */
export const claseDelFijo = (m) => { const dicho = _fijoDicho(m); return dicho ? _CLASE_DE[dicho.categoria] ?? 'otro' : null; };

/** La categoría y la marca con que se guarda un pago fijo. Lo que se eligió gana sobre lo que dice el nombre. */
export function categoriaDelFijo(m) {
  const dicho = _fijoDicho(m);
  const sirve = dicho && (!m.claseDicha || (_CLASE_DE[dicho.categoria] ?? 'otro') === m.clase);
  return { categoria: m.categoria ?? (sirve ? dicho.categoria : _CATEGORIA_DE[m.clase]) ?? null, marca: sirve ? dicho.marca ?? null : null };
}

/** La luz y el agua cambian cada vez; el internet y el arriendo, no. */
export const sueleCambiar = m => m.clase === 'servicio' && !(m.cuotas > 1) && categoriaDelFijo(m).categoria === 'Servicios públicos';

/** Las partes de una categoría que pueden llevar su límite. */
export const partesDe = categoria => hijosDeCategoria(SUBCATEGORIAS_GASTO, categoria);
const _parte = m => partesDe(m.categoria).find(h => h.id === m.parteId) ?? null;

// ── UN INGRESO QUE TODAVÍA NO LLEGA ──────────────────────────────

const _masDias = (iso, n) => { const [a, m, d] = iso.split('-').map(Number); return new Date(Date.UTC(a, m - 1, d + n)).toISOString().slice(0, 10); };

/** Lo que el Calendario necesita para saber cuándo cae. */
export function cuandoSeEspera({ frecuencia, dia, semana, fecha }, hoyISO) {
  if (frecuencia === 'Única vez') return { frecuencia, diaPago: Number(fecha.slice(8)), fechaInicio: fecha };
  if (frecuencia !== 'Semanal') return { frecuencia, diaPago: dia };
  const primera = _masDias(hoyISO, (semana - new Date(`${hoyISO}T12:00:00`).getDay() + 7) % 7);
  return { frecuencia, diaPago: Number(primera.slice(8)), fechaInicio: primera };
}

/** El día en que se espera, o null si no se ha dicho. */
export function proximoQueLlega(m, hoyISO) {
  if (!m.llega) return null;
  if (m.llega.fecha && m.llega.frecuencia === 'Única vez') return m.llega.fecha;
  // Todo lo que se repite cae al menos una vez al mes.
  return ocurrenciasEnRango(cuandoSeEspera(m.llega, hoyISO), hoyISO, _masDias(hoyISO, 40))[0] ?? null;
}

/** "Cada mes, el 30", "Cada quincena, 15 y 30", "El 30 de diciembre". */
export function cuandoLlega({ frecuencia, dia, semana, fecha }, hoyISO) {
  if (frecuencia === 'Única vez') return `El ${fechaLarga(fecha, hoyISO)}`;
  if (frecuencia === 'Quincenal') return `Cada quincena, ${dia} y ${dia + 15}`;
  // El 4 de enero de 2026 fue domingo.
  return frecuencia === 'Semanal' ? `Cada ${diaSemana(`2026-01-${String(4 + semana).padStart(2, '0')}`)}` : `Cada mes, el ${dia}`;
}

/** Cuántos meses hay de una fecha a otra; mínimo uno. */
export function mesesHasta(hasta, desde) {
  const [a, m] = desde.split('-').map(Number);
  const [b, n] = hasta.split('-').map(Number);
  return Math.max(1, (b - a) * 12 + n - m);
}

// ── LO QUE YA EXISTE ─────────────────────────────────────────────

const _VIVOS = {
  abono: s => (s.compromisos ?? []).filter(c => String(c.tipo).startsWith('deuda') && c.activo !== false && _n(c.saldoTotal) > 0)
    .map(c => ({ id: c.id, nombre: nombreDeuda(c), debe: _n(c.saldoTotal), cuota: _n(c.cuotaMensual), clase: c.categoria === 'Tarjeta de crédito' ? 'tarjeta' : c.tipo })),
  'metas-aporte': s => (s.metas ?? []).filter(m => !m.completada).map(_bolsa),
  'apartados-aporte': s => (s.apartados ?? []).filter(a => !a.completado).map(_bolsa),
  'me-pagaron': s => (s.personales ?? []).filter(p => !p.liquidado).map(p => ({ id: p.id, nombre: p.persona, debe: calcularPendiente(p) })),
};
function _bolsa(b) { return { id: b.id, nombre: b.nombre, lleva: _n(b.montoActual), meta: _n(b.montoObjetivo) }; }

/** Entre qué se puede elegir en un abono, un aporte o un pago que llegó. */
export const deCuales = (tipo, s) => _VIVOS[tipo]?.(s) ?? [];
const _elegido = (m, s) => deCuales(m.tipo, s).find(x => x.id === m.id) ?? null;

export const totalDelFondo = s => calcularMontoTotalFondo(s.ahorro?.fondoEmergencia?.montoActual, s.ahorro?.aportes);

/** ¿Hay algo a qué abonarle, de dónde sacar o a qué sumarle? */
export const hayDe = (tipo, s) => (tipo === 'fondo-sacar' ? totalDelFondo(s) > 0 : deCuales(tipo, s).length > 0);

/** ¿Se vino a cambiar el límite que ya tiene esa categoría? */
export const cambiaSuLimite = m => m.tipo === 'presupuesto' && Boolean(m.cambia) && m.cambia === m.categoria;

/** El límite que ya tiene esa categoría entera. */
export const limiteDe = (categoria, s) => (s.presupuestos ?? []).find(p => p.categoria === categoria && !p.soloParte) ?? null;

/** El límite de una sola parte que ya tiene esa categoría: ahí se suma la otra. */
export const limiteDeParte = (categoria, s) => (s.presupuestos ?? []).find(p => p.activo !== false && p.categoria === categoria && p.soloParte) ?? null;

/** El banco o la app que nombra una cuenta: "Nequi", "la de Bancolombia". */
export function bancoDelNombre(nombre) {
  const dicho = ` ${normal(nombre)} `;
  return BANCOS_CO.find(b => b.id !== 'Otro' && [b.id, ...(b.aliases ?? [])].some(a => dicho.includes(` ${normal(a)} `)))?.id ?? null;
}

// ── LO QUE SALE ──────────────────────────────────────────────────

/** Los que sacan dinero de una cuenta. */
const _SACAN = new Set(['gasto', 'transferir', 'abono', 'metas-aporte', 'apartados-aporte', 'inversion', 'presto']);
/** Los que lo suben. */
const _SUBEN = new Set(['ingreso', 'me-pagaron']);

/** El 4x1000 de pasar dinero, como lo cobra el banco (ADR 165). */
export function cobroDelGobierno(m, s) {
  const origen = cuentaDe(m, s);
  const destino = m.destinoId === EFECTIVO_NUEVO ? { banco: 'Efectivo' } : cuentaDe(m, s, m.destinoId);
  if (!origen || !destino || trasladoMismoBanco(origen, destino)) return 0;
  return costoGMF(origen, m.monto, retirosGMFDelMes(origen.id, s, m.fecha));
}

/** Todo lo que sale de la cuenta, o 0. */
export function loQueSale(m, s) {
  if (m.tipo === 'fijos' ? !m.yaPago : !_SACAN.has(m.tipo)) return 0;
  return _n(m.monto) + (m.tipo === 'transferir' ? _n(m.comision) + cobroDelGobierno(m, s) : 0);
}

// ── QUÉ FALTA ────────────────────────────────────────────────────

/**
 * Lo primero que falta para guardar, o null.
 * @param {Mano} m
 * @param {object} s
 * @returns {{ campo: string, texto: string }|null}
 */
export function falta(m, s) {
  const t = FORMULARIOS[m.tipo];
  // Una cuenta puede estar en cero, y un cobro en otra moneda sin su tasa se calcula después.
  const sinValor = m.tipo === 'cuenta' ? m.monto === null : !(m.monto > 0) && !(m.tipo === 'fijos' && m.moneda && !m.yaPago);
  if (sinValor) return { campo: 'monto', texto: t.faltaValor };
  if (t.que && t.faltaNombre && !m.nombre.trim() && !(m.tipo === 'cuenta' && m.banco)) return { campo: 'nombre', texto: t.faltaNombre };
  if (t.cual && !(m.tipo === 'presupuesto' ? m.categoria : _elegido(m, s))) return { campo: 'cual', texto: t.faltaNombre };
  if (m.soloParte && !_parte(m)) return { campo: 'parte', texto: 'Elige cuál parte.' };
  if (m.porLlegar && !m.proximo) return { campo: 'llega', texto: 'Elige cuándo llega.' };
  if (m.tipo === 'deudas' && m.automatico && !(m.cuota > 0)) return { campo: 'cuota', texto: 'Para que se pague sola, escribe la cuota.' };
  if (m.tipo === 'deudas' && m.automatico && !m.diaPago) return { campo: 'dia', texto: 'Para que se pague sola, elige el día.' };
  if (m.tipo === 'transferir') {
    if (!cuentaDe(m, s)) return { campo: 'cuenta', texto: 'Elige de qué cuenta salió.' };
    if (!m.destinoId || m.destinoId === m.cuentaId) return { campo: 'destino', texto: 'Elige a qué cuenta llegó.' };
  }
  if (_SUBEN.has(m.tipo) && !m.porLlegar && !m.cuentaId && !m.bancoNuevo) return { campo: 'cuenta', texto: 'Elige a dónde llegó.' };
  if (m.tipo === 'cuenta' && !m.banco) return { campo: 'banco', texto: 'Elige dónde está ese dinero.' };
  return null;
}

// ── QUÉ CONVIENE REVISAR ─────────────────────────────────────────

const _boton = (texto, accion, con = {}) => ({ texto, accion, datos: con });

/** La cuenta no alcanza: nunca queda debajo de cero (ADR 163). */
function _noAlcanza(m, s, d) {
  const sale = loQueSale(m, s);
  const cuenta = cuentaDe(m, s);
  if (!sale || !cuenta || _n(cuenta.saldo) >= sale) return null;
  const otra = datos.activas(s.cuentas).filter(c => c.id !== m.cuentaId && c.id !== m.destinoId && _n(c.saldo) >= sale).sort((a, b) => _n(b.saldo) - _n(a.saldo))[0];
  return {
    clave: 'alcanza', frena: true, titulo: d.ocultos ? `En ${cuenta.nombre} no alcanza` : `En ${cuenta.nombre} tienes ${f(Math.max(0, _n(cuenta.saldo)))}`,
    texto: `Te faltan ${f(sale - _n(cuenta.saldo))}. ${otra ? '¿Fue con otra cuenta?' : '¿Tenías más dinero del que dice Finko?'}`,
    botones: [otra && _boton(`Usar ${otra.nombre}`, 'mano-poner', { campo: 'cuentaId', valor: otra.id }), _boton(otra ? 'Corregir lo que tengo' : `Corregir lo que tienes en ${cuenta.nombre}`, 'mano-hoja', { hoja: 'saldo' })].filter(Boolean),
  };
}

/** Lo más que se puede abonar: lo que se debe y el interés del mes que falta. */
function _loMaximo(m, s) {
  const c = s.compromisos.find(x => x.id === m.id);
  return _n(c.saldoTotal) + interesDelPago(c, s.gastos ?? [], Number.MAX_SAFE_INTEGER, m.fecha);
}

/** Un valor mayor que lo que se debe, lo que deben o lo que hay en el fondo. */
function _sePasa(m, s, d) {
  const x = _elegido(m, s);
  const tope = m.tipo === 'abono' && x ? _loMaximo(m, s) : m.tipo === 'me-pagaron' && x ? x.debe : m.tipo === 'fondo-sacar' ? totalDelFondo(s) : null;
  if (tope === null || !(m.monto > tope)) return null;
  const frase = m.tipo === 'abono' ? `Debes ${d.plata(tope)}` : m.tipo === 'me-pagaron' ? `${x.nombre} te debe ${d.plata(tope)}` : `En tu fondo tienes ${d.plata(tope)}`;
  return { clave: 'pasa', frena: true, titulo: frase, texto: 'Escribe un valor menor.', botones: [_boton('Usar todo', 'mano-poner', { campo: 'monto', valor: tope })] };
}

const _mismo = (a, b) => Boolean(normal(a)) && normal(a) === normal(b);

/** Lo que ya está anotado y se parece. No frena: el botón dice que se guarda otro. */
function _yaEsta(m, s, d) {
  if (m.tipo === 'gasto') {
    const igual = datos.gastoIgual(m, s.gastos);
    return igual && { clave: 'repetido', titulo: `${diaCorto(m.fecha, d.hoyISO)} ya anotaste uno igual`, texto: `${m.nombre}, ${f(m.monto)}. ¿Es otro?`, guardar: 'Guardar otro', botones: [] };
  }
  if (m.tipo === 'fijos') {
    const c = (s.compromisos ?? []).find(x => x.tipo === 'fijo' && x.activo !== false && _mismo(x.descripcion, m.nombre));
    return c && { clave: 'repetido', titulo: `${c.descripcion} ya está en Fijos`, texto: `Pagas ${f(_n(c.monto))}.`, guardar: 'Crear otro', botones: [_boton('Ya lo pagué', 'mano-ya-pague', { id: c.id })] };
  }
  if (m.tipo === 'deudas') {
    const c = _VIVOS.abono(s).find(x => _mismo(x.nombre, m.nombre));
    return c && { clave: 'repetido', titulo: `Ya le debes a ${c.nombre}`, texto: `Son ${d.plata(c.debe)}. ¿Es más dinero de lo mismo?`, guardar: 'Guardar otra deuda', botones: [_boton('Sumarlo', 'mano-sumar', { id: c.id })] };
  }
  if (m.porLlegar) {
    const i = (s.ingresos ?? []).find(x => x.activo !== false && _mismo(x.descripcion, m.nombre));
    return i && { clave: 'repetido', titulo: `Ya esperas ${i.descripcion}`, texto: `Son ${d.plata(_n(i.monto))}. ¿Es otro ingreso?`, guardar: 'Guardar otro', botones: [] };
  }
  if (m.tipo === 'cuenta') {
    const c = datos.activas(s.cuentas).find(x => _mismo(x.nombre, m.nombre));
    return c && { clave: 'repetido', titulo: `Ya tienes una cuenta ${c.nombre}`, texto: 'Ponle otro nombre para no confundirlas.', botones: [] };
  }
  return null;
}

/**
 * El aviso que toca, o null: uno a la vez. `frena`: así no se guarda.
 * `guardar`: lo que dice el botón mientras el aviso está.
 * @param {Mano} m
 * @param {object} s
 * @param {Como} d
 * @returns {{ clave: string, titulo: string, texto: string, frena?: boolean, suave?: boolean, guardar?: string, botones: object[] }|null}
 */
export function aviso(m, s, d) {
  if (!(m.monto > 0)) return null;
  const deMas = _sePasa(m, s, d) ?? _noAlcanza(m, s, d);
  if (deMas) return deMas;
  if (m.tipo === 'deudas' && avisoTasaAlta({ tipo: m.aQuien === 'persona' ? 'deuda-personal' : 'deuda-entidad', tasa: tasaDeLaDeuda(m) || '' })) {
    return { clave: 'interes', titulo: 'El interés parece muy alto', texto: 'Revisa que esté bien.', botones: [] };
  }
  const deParte = m.soloParte ? _n(limiteDeParte(m.categoria, s)?.subcategorias?.[m.parteId]) : 0;
  if (deParte) return { clave: 'limite', suave: true, guardar: 'Cambiar límite', titulo: `Ya tienes un límite de ${_parte(m).nombre}`, texto: `Es de ${f(deParte)} al mes. Si guardas, cambia por este.`, botones: [] };
  const limite = m.tipo === 'presupuesto' && !m.soloParte && !cambiaSuLimite(m) ? limiteDe(m.categoria, s) : null;
  if (limite) {
    return { clave: 'limite', suave: true, guardar: 'Cambiar límite', titulo: `Ya tienes un límite de ${limite.categoria}`, texto: `Es de ${f(_n(limite.montoMensual))} al mes. Si guardas, cambia por este.`, botones: [] };
  }
  return _yaEsta(m, s, d) || null;
}

// ── CÓMO QUEDA ───────────────────────────────────────────────────

const _progresoDelLimite = (m, s, d) => {
  const [anio, mes] = d.hoyISO.split('-').map(Number);
  if (m.soloParte) {
    const gastado = gastadoDeLaParte({ categoria: m.categoria, subcategorias: { [m.parteId]: _n(m.monto) } }, s.gastos ?? [], anio, mes);
    return { gastado, restante: _n(m.monto) - gastado };
  }
  return calcularProgreso({ categoria: m.categoria, montoMensual: _n(m.monto) }, s.gastos ?? [], anio, mes);
};

const _alMes = m => m.monto / mesesHasta(m.hasta, m.desde);
const _inversion = (m) => ({ tipo: m.clase ?? 'Otro', monto: m.monto, tasaEA: tasaDe(m), plazoMeses: m.hasta ? mesesHasta(m.hasta, m.fecha) : 0 });

/**
 * Lo que ayuda a decidir, en una línea, o ''.
 * @returns {string}
 */
export function detalle(m, s, d) {
  if (!(m.monto > 0)) return '';
  const avanzado = d.nivel === 'avanzado';
  const dinero = signo => datos.dineroConEsto(signo * m.monto, { ...s, hoyISO: d.hoyISO });
  switch (m.tipo) {
    case 'gasto': {
      const limite = d.nivel === 'principiante' ? null : datos.limiteDelGasto(m, { presupuestos: s.presupuestos, gastos: s.gastos, hoyISO: d.hoyISO });
      if (limite) return limite.pasa > 0 ? `Pasas tu límite de ${esc(limite.nombre)} por ${_b(f(limite.pasa))}.` : `${esc(limite.nombre)} llega a ${_b(f(limite.gastado))} de ${esc(f(limite.limite))} este mes.`;
      if (!avanzado || !m.categoria || !m.fecha.startsWith(d.hoyISO.slice(0, 7))) return '';
      return `${esc(m.categoria)} llega a ${_b(f(_progresoDelLimite(m, s, d).gastado + m.monto))} este mes.`;
    }
    case 'ingreso': {
      if (m.porLlegar) return m.proximo ? `${m.llega.frecuencia === 'Única vez' ? 'Lo esperas' : 'El próximo es'} el ${_b(fechaLarga(m.proximo, d.hoyISO))}. Ese día Finko te pregunta si llegó.` : '';
      const { antes, despues } = dinero(1);
      if (!despues?.conPagos || antes.queda >= 0) return '';
      return despues.queda < 0 ? `Va para tus pagos. Todavía te faltarían ${_b(d.plata(-despues.queda))}.` : `Cubres los ${_b(d.plata(-antes.queda))} que te faltaban para tus pagos.`;
    }
    case 'transferir': {
      const cobro = cobroDelGobierno(m, s);
      const partes = [m.comision > 0 && `El banco te cobró ${_b(f(m.comision))} por pasarlo.`, cobro > 0 && `El 4x1000 son ${_b(f(cobro))}.`].filter(Boolean);
      return partes.length ? partes.join(' ') : 'Solo cambia de lugar. Tienes el mismo dinero.';
    }
    case 'fijos': {
      if (m.cambia) return 'Como cambia cada vez, Finko te pregunta cuánto llegó.';
      if (m.cuotas > 1) return `En total son ${_b(f(m.monto * m.cuotas))}. Al pagar la última, sale de tus fijos.`;
      if (d.nivel === 'principiante' || (m.frecuencia ?? 'Mensual') !== 'Mensual') return '';
      const mes = fijosDelMes({ compromisos: s.compromisos, gastos: s.gastos, prefijoMes: d.hoyISO.slice(0, 7), hoyISO: d.hoyISO });
      return `Con este, tus fijos suman ${_b(f(mes.falta + mes.pagado + m.monto))} en ${mesDe(d.hoyISO)}.`;
    }
    case 'deudas': {
      if (!(m.cuota > 0)) return '';
      const deDonde = m.automatico && m.diaPago ? cuentaDe(m, s, m.cuentaDebitoId) : null;
      if (deDonde) return `El ${m.diaPago} de cada mes sale de ${esc(deDonde.nombre)}. Ese día lo confirmas con un toque.`;
      if (avanzado) return `La cuota es el ${Math.round((m.cuota / m.monto) * 100)} % de lo que debes.`;
      const n = Math.ceil(m.monto / m.cuota);
      return `La pagas en cerca de ${n === 1 ? 'un mes' : `${n} meses`}, sin contar intereses.`;
    }
    case 'abono': { const c = cuentaDe(m, s); return c ? `En ${esc(c.nombre)} te quedan ${_b(d.plata(_n(c.saldo) - m.monto))}.` : ''; }
    case 'presupuesto': return avanzado && m.categoria ? `Vas en el ${_progresoDelLimite(m, s, d).porcentaje} % del límite.` : '';
    case 'fondo': {
      const queda = (dinero(0).antes?.queda ?? 0) - m.monto;
      return dinero(0).antes?.conPagos && queda < 0 ? `Si lo guardas, te faltarían ${_b(d.plata(-queda))} para tus pagos.` : '';
    }
    case 'apartados': case 'metas': return avanzado && m.hasta ? `Son cerca de ${_b(f(Math.round((_alMes(m) * 12) / 52)))} por semana.` : '';
    case 'metas-aporte': case 'apartados-aporte': case 'presto': {
      const c = cuentaDe(m, s);
      return c ? `En ${esc(c.nombre)} te quedan ${_b(d.plata(_n(c.saldo) - m.monto))}.` : '';
    }
    case 'inversion': {
      const r = proyectarInversion(_inversion(m));
      return r?.rendimiento > 0 ? `Al ${esc(m.interes)} % al año ganarías cerca de ${_b(f(Math.round(r.rendimiento)))} en ${mesesHasta(m.hasta, m.fecha)} meses.` : 'Queda aparte: no suma en tu dinero disponible.';
    }
    case 'me-pagaron': { const c = cuentaDe(m, s); return c ? `${esc(c.nombre)} sube a ${_b(d.plata(_n(c.saldo) + m.monto))}.` : ''; }
    case 'presupuesto': { const entera = m.soloParte && m.parteId ? limiteDe(m.categoria, s) : null; return entera ? `${esc(m.categoria)} sigue con su límite de ${esc(f(_n(entera.montoMensual)))}.` : ''; }
    case 'cuenta': {
      const total = datos.activas(s.cuentas).reduce((t, c) => t + _n(c.saldo), 0) + m.monto;
      return avanzado && total > m.monto ? `Sería el ${Math.round((m.monto / total) * 100)} % de tu dinero.` : '';
    }
    default: return '';
  }
}

/**
 * La línea que va sobre el botón: cómo queda si se guarda.
 * @returns {string} '' si todavía no hay valor.
 */
export function comoQueda(m, s, d) {
  if (m.tipo === 'fijos' && m.moneda && !(m.monto > 0)) return 'Lo calculamos en pesos el día que lo pagues.';
  if (m.porLlegar) return 'No suma a tu dinero disponible hasta que digas que llegó.';
  if (!(m.monto > 0)) return '';
  const cuenta = cuentaDe(m, s);
  const x = _elegido(m, s);
  const quedan = c => `En ${esc(c.nombre)} te quedan ${esc(d.plata(_n(c.saldo) - loQueSale(m, s)))}.`;
  switch (m.tipo) {
    case 'gasto': {
      if (datos.esTarjeta(m.cuentaId)) {
        const t = (s.compromisos ?? []).find(c => TARJETA_PREFIJO + c.id === m.cuentaId);
        return t ? `Tu tarjeta sube a ${esc(d.plata(_n(t.saldoTotal) + m.monto))}. Tus cuentas no cambian.` : '';
      }
      return cuenta ? quedan(cuenta) : 'Tus cuentas no cambian.';
    }
    case 'ingreso': return cuenta ? `${esc(cuenta.nombre)} sube a ${esc(d.plata(_n(cuenta.saldo) + m.monto))}.` : m.bancoNuevo ? `Finko agrega tu cuenta ${esc(m.bancoNuevo)} con ${esc(f(m.monto))}.` : '';
    case 'transferir': {
      const destino = m.destinoId === EFECTIVO_NUEVO ? { nombre: 'Efectivo', saldo: 0 } : cuentaDe(m, s, m.destinoId);
      return cuenta && destino && cuenta.id !== destino.id ? `${esc(cuenta.nombre)} queda en ${esc(d.plata(_n(cuenta.saldo) - loQueSale(m, s)))} y ${esc(destino.nombre)} en ${esc(d.plata(_n(destino.saldo) + m.monto))}.` : '';
    }
    case 'fijos': {
      if (m.yaPago) return cuenta ? quedan(cuenta) : 'Tus cuentas no cambian.';
      if (m.primera === d.hoyISO) return 'Es para hoy. Lo ves en Inicio.';
      return `${m.primera ? `El ${fechaLarga(m.primera, d.hoyISO)}` : 'Cada vez'} ${m.automatico ? 'se descuentan' : 'pagas'} ${esc(f(m.monto))}${cuenta ? ` ${m.automatico ? 'de' : 'desde'} ${esc(cuenta.nombre)}` : ''}. Lo verás en Inicio unos días antes.`;
    }
    case 'deudas': return `En total debes ${esc(d.plata(_VIVOS.abono(s).reduce((t, c) => t + c.debe, 0) + m.monto))}.`;
    case 'abono': {
      if (!x) return '';
      const c = s.compromisos.find(y => y.id === x.id);
      const saldo = x.debe - (m.monto - interesDelPago(c, s.gastos ?? [], m.monto, m.fecha));
      return saldo > 0 ? `Quedas debiendo ${esc(d.plata(saldo))}.` : 'Con este abono, terminas de pagarla.';
    }
    case 'presupuesto': {
      if (!m.categoria || (m.soloParte && !m.parteId)) return '';
      const { gastado, restante } = _progresoDelLimite(m, s, d);
      if (!gastado) return 'Lo verás en Inicio cuando te acerques.';
      return restante >= 0 ? `Este mes llevas ${esc(f(gastado))}. Te quedan ${esc(f(restante))}.` : `Este mes ya llevas ${esc(f(gastado))}. Quedaría pasado.`;
    }
    case 'fondo': {
      const meta = s.ahorro?.fondoEmergencia?.activo ? 0 : calcularObjetivoFondo(gastosFijosMensuales(s.compromisos ?? []), m.meses ?? 3);
      if (meta > 0) return `Llevas ${esc(d.plata(totalDelFondo(s) + m.monto))} de ${esc(f(meta))}. El dinero sigue en ${cuenta ? esc(cuenta.nombre) : 'tus cuentas'}.`;
      return `Tu fondo queda en ${esc(d.plata(totalDelFondo(s) + m.monto))}. El dinero sigue en ${cuenta ? esc(cuenta.nombre) : 'tus cuentas'}.`;
    }
    case 'fondo-sacar': return `En tu fondo quedan ${esc(d.plata(totalDelFondo(s) - m.monto))}. El dinero sigue en tus cuentas.`;
    case 'apartados': case 'metas':
      return m.hasta ? `Guarda ${esc(f(Math.ceil(_alMes(m))))} al mes y en ${mesYAnio(m.hasta)} ${m.tipo === 'metas' ? 'la' : 'lo'} tienes.` : '¿Para cuándo es? Con la fecha te decimos cuánto guardar al mes.';
    case 'metas-aporte': case 'apartados-aporte': {
      if (!x) return '';
      const lleva = x.lleva + m.monto;
      return lleva >= x.meta ? `Con esto completas ${esc(x.nombre)}.` : `Llevas ${esc(f(lleva))} de ${esc(f(x.meta))}. Te faltan ${esc(f(x.meta - lleva))}.`;
    }
    case 'inversion': return cuenta ? quedan(cuenta) : 'Tus cuentas no cambian.';
    case 'presto': return `${esc(m.nombre.trim() || 'Esa persona')} te debe ${esc(f(m.monto))}.`;
    case 'me-pagaron': return x ? (x.debe - m.monto > 0 ? `${esc(x.nombre)} te queda debiendo ${esc(d.plata(x.debe - m.monto))}.` : `${esc(x.nombre)} queda a paz y salvo.`) : '';
    case 'cuenta': return `Tu dinero disponible sube a ${esc(d.plata(datos.activas(s.cuentas).reduce((t, c) => t + _n(c.saldo), 0) + m.monto))}.`;
    default: return '';
  }
}

// ── CAMBIAR DE TIPO ──────────────────────────────────────────────

/** El campo del nombre es una persona: "Droguería" no sirve ahí. */
const _DE_ALGUIEN = new Set(['deudas', 'presto']);

/**
 * Lo mismo, como otra cosa: queda el valor, el nombre, la cuenta y la fecha.
 * @param {Mano} m
 * @param {string} tipo
 * @returns {Partial<Mano>}
 */
export function loQueQueda(m, tipo) {
  const nombre = _DE_ALGUIEN.has(tipo) === _DE_ALGUIEN.has(m.tipo) ? m.nombre : '';
  const cuentaId = datos.esTarjeta(m.cuentaId) && tipo !== 'gasto' ? undefined : m.cuentaId;
  return { monto: m.monto, nombre, fecha: m.fecha, ...(cuentaId === undefined ? {} : { cuentaId }), ...(m.nota ? { nota: m.nota } : {}) };
}

/**
 * Lo que Finko entendió de una frase o un archivo, para seguir a mano. En un
 * préstamo, una meta o una reserva la fecha que se dice es para cuándo.
 * @param {object} a La anotación de `entender()`.
 * @returns {Partial<Mano>}
 */
export function deLaAnotacion(a) {
  const paraCuando = ['presto', 'metas', 'apartados'].includes(a.tipo);
  const limpio = {
    tipo: a.personaId ? 'me-pagaron' : a.tipo, monto: a.monto > 0 ? a.monto : null, nombre: a.nombre ?? '', categoria: a.categoria ?? null, cuentaId: a.cuentaId ?? undefined,
    destinoId: a.destinoId, cuotas: a.cuotas ?? undefined, cuota: a.cuota ?? undefined, diaPago: a.diaPago ?? undefined, frecuencia: a.frecuencia ?? undefined, yaPago: a.yaPago ?? undefined, id: a.deudaId ?? a.personaId,
    ...(paraCuando ? { hasta: a.fecha ?? null } : { fecha: a.fecha ?? undefined }), ...(a.bancoNuevo && a.tipo === 'ingreso' ? { bancoNuevo: a.bancoNuevo } : {}),
    ...(a.moneda ? { moneda: a.moneda, montoOriginal: a.montoOriginal, pesosDichos: a.monto > 0 && !a.enMoneda?.estimado } : {}),
    ...(a.categoria ? { categoriaDicha: true } : {}), ...(a.frecuencia ? { repiteDicho: true } : {}),
    ...(a.deTipo ? { aQuien: a.categoria === 'Tarjeta de crédito' ? 'tarjeta' : a.deTipo === 'deuda-personal' ? 'persona' : 'banco' } : {}),
  };
  return Object.fromEntries(Object.entries(limpio).filter(([, v]) => v !== undefined));
}

/** ¿Hay algo que valga la pena guardar como borrador? */
export const llevaAlgo = m => m.monto > 0 || Boolean(m.nombre.trim());

/** "Gasto: Droguería, $100.000". */
export const resumen = (m) => {
  const que = [m.nombre.trim() || (m.soloParte && _parte(m)?.nombre) || m.categoria || '', m.monto > 0 ? f(m.monto) : ''].filter(Boolean).join(', ');
  return `${FORMULARIOS[m.tipo].nombre}: ${que}`;
};
