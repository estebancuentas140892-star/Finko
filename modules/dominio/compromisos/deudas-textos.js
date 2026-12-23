/**
 * compromisos/deudas-textos.js - cómo se dicen las cosas de Deudas en el
 * teléfono (ADR 283): el nombre de una deuda dentro de una frase, la razón
 * del plan, qué hacer con cada una y qué cambió en el orden. Puro.
 */

import { f } from '../../infra/utils.js';
import { conArticulo, diaDelMes, fechaLarga, mayuscula, mesDe } from './fijos-textos.js';
import { esTarjeta } from './logic/deudas-plan.js';

const _minuscula = t => (/^[^a-záéíóúñ]{2,}/.test(t) ? t : t[0].toLowerCase() + t.slice(1));

/** Su nombre en la lista. Una tarjeta que solo tiene el del banco lo dice. */
export function nombreDeuda(c) {
  const nombre = c.descripcion?.trim() || (c.tipo === 'deuda-personal' ? 'Una persona' : 'Deuda');
  return esTarjeta(c) && !/tarjeta|visa|master/i.test(nombre) ? `Tarjeta ${nombre}` : nombre;
}

const _EL = /^(?:pr[eé]stamo|cr[eé]dito|leasing|adelanto|libranza)\b/i;
const _LA = /^(?:libre inversi[oó]n|tienda|cooperativa|compra|casa|financiera|hipoteca|matr[ií]cula)\b/i;
const _FAMILIA = /^(?:mam[aá]|pap[aá]|t[ií][oa]|abuel[oa]|herman[oa]|prim[oa]|suegr[oa]|cu[ñn]ad[oa]|jef[ea]|vecin[oa]|amig[oa]|novi[oa]|espos[oa])\b/i;

/**
 * El nombre dentro de una frase: "la tarjeta", "tu mamá", "el préstamo rápido", "Davivienda".
 * @param {object[]} [todas] Las deudas vivas: si hay varias tarjetas, dice cuál.
 */
export function enFrase(c, todas = []) {
  const nombre = nombreDeuda(c);
  if (esTarjeta(c)) return todas.filter(esTarjeta).length > 1 ? `la ${_minuscula(nombre)}` : 'la tarjeta';
  if (/^mi\s+/i.test(nombre)) return `tu ${nombre.replace(/^mi\s+/i, '')}`;
  if (_FAMILIA.test(nombre)) return `tu ${_minuscula(nombre)}`;
  if (_LA.test(nombre)) return `la ${_minuscula(nombre)}`;
  if (_EL.test(nombre)) return `el ${_minuscula(nombre)}`;
  return conArticulo(nombre);
}

const _contrae = (letra, frase) => (frase.startsWith('el ') ? `${letra === 'a' ? 'al' : 'del'} ${frase.slice(3)}` : `${letra} ${frase}`);
/** "a tu mamá", "al préstamo", "a la tarjeta". */
export const aQuien = (c, todas) => _contrae('a', enFrase(c, todas));
/** "de Davivienda", "del préstamo", "de la tarjeta". */
export const deQuien = (c, todas) => _contrae('de', enFrase(c, todas));

/** "marzo de 2028": un mes siempre lleva su año. */
export const mesYAnio = ym => `${mesDe(ym)} de ${ym.slice(0, 4)}`;
export const meses = n => (n === 1 ? '1 mes' : `${n} meses`);
export const miles = n => Math.round(n / 1000) * 1000;
/** Un día con su mes; si es de otro año, también el año. */
export const fechaConAnio = (iso, hoyISO) => (iso.slice(0, 4) === hoyISO.slice(0, 4) ? `${diaDelMes(iso)} de ${mesDe(iso)}` : `${diaDelMes(iso)} de ${mesYAnio(iso)}`);

/** "1,4 % al mes": un decimal, dos si hacen falta. */
export const porciento = decimal => `${(Math.round(decimal * 1000) / 10).toLocaleString('es-CO', { maximumFractionDigits: 1 })}\u00a0%`;

/** El estado de una cuota: "Venció el 18", "Hoy", "En 6 días". */
export function cuandoVence({ fecha, dias }, hoyISO) {
  if (dias < 0) return `Venció el ${fecha.slice(0, 7) === hoyISO.slice(0, 7) ? diaDelMes(fecha) : fechaConAnio(fecha, hoyISO)}`;
  return dias === 0 ? 'Hoy' : dias === 1 ? 'Mañana' : `En ${dias} días`;
}

// ── EL PLAN ──────────────────────────────────────────────────────

export const NOMBRE_FORMA = Object.freeze({ avalancha: 'Avalancha', bolaNieve: 'Bola de nieve' });
export const QUE_HACE = Object.freeze({
  avalancha: 'Primero la que más interés cobra. Pagas menos intereses.',
  bolaNieve: 'Primero la más pequeña. Terminas una deuda más rápido.',
});

/** Cuándo termina una forma frente a la otra. */
const _frenteA = (a, b) => (a.meses === b.meses ? 'terminas en el mismo mes' : a.meses < b.meses ? `terminas ${meses(b.meses - a.meses)} antes` : `terminas ${meses(a.meses - b.meses)} después`);

/**
 * La recomendación y su razón, con los números de la persona.
 * @returns {{ titulo: string, razon: string }}
 */
export function recomendacion({ plan, deudas }) {
  const vivas = deudas.map(d => d.c);
  const { avalancha: a, bolaNieve: b } = plan.formas;
  const sinInteres = deudas.every(d => d.tasaEA === 0);
  if (plan.recomendada === 'igual') {
    const primera = deudas.find(d => d.id === a.orden[0]);
    if (plan.vencidas.length && plan.vencidas[0] !== primera.id) return { titulo: 'Primero ponte al día', razon: 'Las dos formas de pagar dan el mismo orden.' };
    const razon = sinInteres ? 'Es la más pequeña y ninguna cobra interés.' : primera.tasaEA ? 'Es la deuda que más interés cobra y también la más pequeña.' : 'Es la más pequeña.';
    return { titulo: `Primero ${enFrase(primera.c, vivas)}`, razon: `${razon} Las dos formas de pagar dan el mismo orden.` };
  }
  if (plan.recomendada === 'avalancha') {
    if (!b.completo) return { titulo: 'Te conviene la avalancha', razon: 'Con esta forma sí terminas de pagar.' };
    return { titulo: 'Te conviene la avalancha', razon: `Pagas ${f(miles(b.intereses - a.intereses) || b.intereses - a.intereses)} menos en intereses y ${_frenteA(a, b)}.` };
  }
  if (plan.recomendada === 'bolaNieve') {
    if (!a.completo) return { titulo: 'Te conviene la bola de nieve', razon: 'Con esta forma sí terminas de pagar.' };
    const antes = a.primera.meses - b.primera.meses;
    const costo = sinInteres ? 'Ninguna cobra interés' : b.intereses <= a.intereses ? 'Pagas lo mismo en intereses' : 'Pagas casi lo mismo en intereses';
    return { titulo: 'Te conviene la bola de nieve', razon: antes > 0 ? `${costo} y acabas la primera deuda ${meses(antes)} antes.` : `${costo} y empiezas por la más pequeña.` };
  }
  return { titulo: 'Este es el orden', razon: 'Con estas cuotas las deudas no terminan. Si abonas un poco más, sí.' };
}

/** La recomendación en una frase, para la vista corta: "Te conviene la avalancha: pagas $45.000 menos en intereses." */
export function enUnaFrase(m) {
  const { plan, deudas } = m;
  const { avalancha: a, bolaNieve: b } = plan.formas;
  const { recomendada, elegida } = plan;
  if (recomendada === 'igual') {
    const primera = deudas.find(d => d.id === a.orden[0]);
    const quien = enFrase(primera.c, deudas.map(d => d.c));
    if (plan.vencidas.length && plan.vencidas[0] !== primera.id) return `Primero ponte al día. Después sigue ${quien}.`;
    return `Primero ${quien}: es la deuda ${primera.tasaEA ? 'que más interés cobra' : 'más pequeña'}.`;
  }
  if (!recomendada) return 'Con estas cuotas las deudas no terminan. Si abonas un poco más, sí.';
  const antes = a.completo ? a.primera.meses - b.primera?.meses : 0;
  const ventaja = !(recomendada === 'avalancha' ? b : a).completo ? 'sí terminas de pagar'
    : recomendada === 'avalancha' ? `pagas ${f(miles(b.intereses - a.intereses) || b.intereses - a.intereses)} menos en intereses`
      : antes > 0 ? `acabas la primera deuda ${meses(antes)} antes` : 'empiezas por la más pequeña';
  const laForma = id => `la ${NOMBRE_FORMA[id].toLowerCase()}`;
  return elegida === recomendada ? `Te conviene ${laForma(recomendada)}: ${ventaja}.` : `Vas con ${laForma(elegida)}. Con ${laForma(recomendada)} ${ventaja}.`;
}

/** "Davivienda va primero hasta que te pongas al día. Después sigue la tarjeta." */
export function vaPrimero({ plan, deudas }) {
  if (!plan.vencidas.length) return '';
  const de = id => enFrase(deudas.find(d => d.id === id).c, deudas.map(d => d.c));
  const [una, ...otras] = plan.vencidas;
  if (otras.length) return 'Las vencidas van primero hasta que te pongas al día.';
  // Si la vencida ya era la primera del plan, no hay nada que aclarar.
  return plan.con.orden[0] === una ? '' : `${mayuscula(de(una))} va primero hasta que te pongas al día.${plan.sigue ? ` Después sigue ${de(plan.sigue)}.` : ''}`;
}

/** Qué hacer con una deuda: la orden en negrita y, si es la primera, cuánto. */
export function queHacer(d, { n, hoyISO, extra, plata }) {
  const antes = mesDe(hoyISO);
  const siguiente = mesDe(`2000-${String((Number(hoyISO.slice(5, 7)) % 12) + 1).padStart(2, '0')}-01`);
  if (d.que === 'al-dia') return { orden: n === 1 ? 'Págala primero' : 'Ponte al día', cuanto: `Este mes: ${plata(d.monto)}${d.acaba ? '. Con eso la terminas' : ', para ponerte al día'}` };
  if (d.que === 'sube') return { orden: 'Sube la cuota', cuanto: 'Con la de ahora, la deuda no baja' };
  if (d.que === 'cuota' || d.que === 'espera') return { orden: n === 1 ? 'Va primero' : d.que === 'cuota' ? 'Paga solo la cuota' : 'Puede esperar', cuanto: n !== 1 ? '' : d.que === 'cuota' ? `En ${antes}, paga solo la cuota` : 'Abona cuando puedas' };
  const cuando = d.que === 'luego' ? `En ${siguiente}` : 'Este mes';
  if (d.acaba) return { orden: 'Págala primero', cuanto: `${cuando}: ${plata(d.monto)}. Con eso la terminas` };
  if (!d.cuota) return { orden: 'Págala primero', cuanto: `${cuando}: ${plata(d.monto)}` };
  return { orden: 'Págala primero', cuanto: d.que === 'ademas' ? `${cuando}: ${plata(d.monto)}, además de la cuota` : `${cuando}: ${plata(d.monto)}, la cuota y ${plata(extra)} más` };
}

/**
 * Qué cambió en el orden después de un pago, de elegir otra forma o de agregar una deuda.
 * @param {{ ids: string[], plan: object|null }} antes Cómo estaba.
 * @param {ReturnType<typeof import('./logic/deudas-plan.js').planDeDeudas>} ahora
 * @param {{ tipo: 'forma'|'pago'|'nueva'|'quita', id?: string }} que
 */
export function queCambio(antes, ahora, { tipo, id }) {
  const ids = ahora.orden.map(d => d.id);
  if (!ids.length) return '';
  const vivas = ahora.deudas.map(d => d.c);
  const de = x => enFrase(ahora.deudas.find(d => d.id === x).c, vivas);
  const lugar = antes.ids.indexOf(id) + 1;
  if (tipo === 'forma') {
    const { vencidas, sigue } = ahora.plan;
    if (!sigue) return '';
    return `${vencidas.length === 1 ? `Después ${_contrae('de', de(vencidas[0]))} sigue ${de(sigue)}` : `Ahora sigue ${de(sigue)}`}. Tu dinero no se movió.`;
  }
  if (tipo === 'nueva') return ids.length < 2 ? '' : ids[0] === id ? 'La nueva es la 1.' : `La nueva es la ${ids.indexOf(id) + 1}. La 1 sigue siendo ${de(ids[0])}.`;
  if (!ids.includes(id)) {
    if (!lugar || antes.ids.length < 2) return '';
    const verbo = tipo === 'quita' ? 'Sacaste' : 'Terminaste';
    if (ids.length === 1) return `${verbo} la ${lugar}. Solo te queda ${de(ids[0])}.`;
    return lugar === 1 ? `${verbo} la 1. Ahora sigue ${de(ids[0])}.` : `${verbo} la ${lugar}. La 1 sigue siendo ${de(ids[0])}.`;
  }
  if (antes.ids[0] === id && antes.plan?.vencidas.includes(id) && ids[0] !== id && !ahora.plan.vencidas.includes(id)) return `Ya estás al día con ${de(id)}. Ahora sigue ${de(ids[0])}.`;
  return '';
}

/** Cuántas cuotas faltan, sin inventar cuántas eran. */
export function cuotasQueFaltan({ cuotas, estimadas }) {
  if (!cuotas) return '';
  return `${cuotas === 1 ? 'Te queda' : 'Te quedan'} ${estimadas ? 'cerca de ' : ''}${cuotas === 1 ? '1 cuota' : `${cuotas} cuotas`}`;
}

export { diaDelMes, fechaLarga, mayuscula, mesDe };
