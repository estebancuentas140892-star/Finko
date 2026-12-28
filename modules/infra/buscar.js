/**
 * buscar.js - entender lo que la gente escribe en "Buscar en Finko" (ADR 273).
 *
 * Cuatro respuestas: partes de Finko (con sus palabras o con las de la gente),
 * pagos, personas que te deben y movimientos. "mercado de diciembre", "pagué con
 * Nequi" y "más de 100 mil" se entienden como los diría una persona.
 *
 * Puro: sin DOM y sin estado. Los movimientos llegan preparados, con su
 * `texto` ya en minúsculas y sin tildes (`movimientos/filtros.js`).
 */

import { PARTES, SOLO_AL_BUSCAR } from './partes.js';

const _TODAS = [...PARTES, ...SOLO_AL_BUSCAR];

const _MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];

/** Palabras que no dicen qué se busca. */
const _RELLENO = new Set(('a al buscar con cuanto de del donde el en es este esta fue gaste hice la las lo los me mi mis '
  + 'cuando le pague para por que se su un una ya y yo').split(' '));

/** Minúsculas, sin tildes y con un solo espacio. */
export function llano(texto) {
  return String(texto ?? '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\s+/g, ' ').trim();
}

/** "100 mil", "100.000", "$100.000" o "1 millón" en pesos; null si no es un valor. */
export function valorDicho(texto) {
  const m = /^\$?\s*(\d{1,3}(?:\.\d{3})+|\d+(?:,\d+)?)\s*(mil|millon(?:es)?)?$/.exec(llano(texto));
  if (!m) return null;
  const n = Number(m[1].replace(/\./g, '').replace(',', '.')) * (m[2] === 'mil' ? 1e3 : m[2] ? 1e6 : 1);
  return n > 0 ? Math.round(n) : null;
}

const _VALOR = '\\$?\\s*\\d[\\d.,]*(?:\\s*(?:mil|millon(?:es)?))?';

/**
 * Lo que se pide a los movimientos: palabras, mes, y desde o hasta qué valor.
 *
 * @param {string} texto
 * @returns {{ palabras: string[], mes: number|null, anio: number|null, min: number|null, max: number|null, valor: number|null }}
 */
export function pedidoDe(texto) {
  let q = llano(texto);
  let min = null;
  let max = null;
  q = q.replace(new RegExp(`\\b(mas|menos) de (${_VALOR})(?=\\s|$)`, 'g'), (todo, cual, v) => {
    const n = valorDicho(v);
    if (n == null) return todo;
    if (cual === 'mas') min = n; else max = n;
    return ' ';
  }).trim();
  const valor = valorDicho(q);
  if (valor != null) return { palabras: [], mes: null, anio: null, min, max, valor };

  let mes = null;
  let anio = null;
  const palabras = q.split(' ').filter((p) => {
    if (!p) return false;
    const i = _MESES.indexOf(p);
    if (i >= 0) { mes = i + 1; return false; }
    if (mes && /^20\d\d$/.test(p)) { anio = Number(p); return false; }
    return !_RELLENO.has(p);
  });
  return { palabras, mes, anio, min, max, valor: null };
}

/** Los movimientos que responden al pedido, en el orden en que llegan. */
export function movimientosDe(movimientos, texto) {
  const p = pedidoDe(texto);
  const pide = p.palabras.length > 0 || p.mes || p.min != null || p.max != null || p.valor != null;
  if (!pide) return [];
  return (movimientos ?? []).filter((m) => {
    const monto = Number(m.monto) || 0;
    if (p.valor != null && monto !== p.valor) return false;
    // "Más de 100 mil" deja por fuera los 100 mil exactos.
    if (p.min != null && monto <= p.min) return false;
    if (p.max != null && monto >= p.max) return false;
    if (p.mes && Number(m.fecha.slice(5, 7)) !== p.mes) return false;
    if (p.anio && Number(m.fecha.slice(0, 4)) !== p.anio) return false;
    return p.palabras.every(w => (m.texto ?? '').includes(w));
  });
}

/** ¿`frase` está en `q` por palabras completas, o `q` es el comienzo de `frase`? */
function _dice(q, frase) {
  const t = llano(frase);
  return (q.length >= 3 && t.startsWith(q)) || ` ${q} `.includes(` ${t} `);
}

/**
 * Las partes que se llaman así o que la gente llama así. Primero las que
 * coinciden por su nombre.
 *
 * @param {string} texto
 * @param {{ ofrece?: (id: string) => boolean, cuentas?: string[] }} [opciones]
 *   `cuentas`: los nombres de las cuentas de la persona: "Nequi" abre Mis cuentas.
 * @returns {Readonly<import('./partes.js').Parte>[]}
 */
export function partesDe(texto, { ofrece = () => true, cuentas = [] } = {}) {
  const q = llano(texto);
  if (q.length < 2) return [];
  const porNombre = [];
  const porPalabra = [];
  for (const p of _TODAS) {
    if (!ofrece(p.id)) continue;
    const palabras = p.id === 'tesoreria' ? [...p.palabras, ...cuentas] : p.palabras;
    if (llano(p.nombre).startsWith(q) || _dice(q, p.nombre)) porNombre.push(p);
    else if (palabras.some(w => w && _dice(q, w))) porPalabra.push(p);
  }
  return [...porNombre, ...porPalabra];
}

/** Los fijos y las deudas que se llaman así. */
export function pagosDe(compromisos, texto) {
  const palabras = pedidoDe(texto).palabras;
  if (palabras.length === 0) return [];
  return (compromisos ?? []).filter(c => c?.activo !== false && palabras.every(w => llano(`${c.descripcion} ${c.categoria ?? ''}`).includes(w)));
}

/** Las personas que todavía te deben y se llaman así, con lo que falta. */
export function personasDe(prestamos, texto) {
  const palabras = pedidoDe(texto).palabras;
  if (palabras.length === 0) return [];
  return (prestamos ?? []).filter(p => palabras.every(w => llano(p.persona).includes(w)));
}

/** En cuántas letras se diferencian dos palabras. */
function _distancia(a, b) {
  let fila = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const nueva = [i];
    for (let j = 1; j <= b.length; j++) {
      nueva[j] = Math.min(fila[j] + 1, nueva[j - 1] + 1, fila[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
    fila = nueva;
  }
  return fila[b.length];
}

/**
 * Las tres partes más cercanas cuando no se encontró nada: las que se
 * escriben casi igual ("metaz") y, si faltan, donde suele estar lo que la
 * gente busca.
 */
export function partesCercanas(texto, { ofrece = () => true } = {}) {
  const q = llano(texto).slice(0, 30);
  const parecidas = _TODAS
    .filter(p => ofrece(p.id))
    .map(p => ({ p, d: Math.min(...[p.nombre, ...p.palabras].map(w => _distancia(q, llano(w)))) }))
    .filter(({ d }) => d <= Math.max(1, Math.floor(q.length / 3)))
    .sort((a, b) => a.d - b.d)
    .map(({ p }) => p);
  const comunes = ['movimientos', 'gast', 'apartados'].map(id => PARTES.find(p => p.id === id));
  return [...new Set([...parecidas, ...comunes])].slice(0, 3);
}

/** Lo que muestra la caja vacía, uno distinto cada vez (en orden). */
export const EJEMPLOS_BUSCAR = Object.freeze(['Netflix', 'mercado de diciembre', 'pagué con Nequi', 'más de 100 mil', 'cambiar mi nivel']);
