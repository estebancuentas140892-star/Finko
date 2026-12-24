/**
 * documentos/servicios.js - los servicios que trae una factura y cuánto es
 * cada uno (ADR 278): luz, agua, gas y aseo en una sola cuenta, como la de EPM.
 * Puro.
 *
 * Una factura así nombra cada servicio varias veces: en el resumen, en su
 * detalle y en las gráficas. Se toman los valores que, juntos, dan el total.
 * Si no dan, no se adivina: la persona lo reparte.
 */

import { buscarMontos } from '../../infra/lector-pesos.js';
import { SERVICIOS } from '../../infra/servicios-publicos.js';

export const OTROS_COBROS = 'Otros cobros';

const _sinTildes = t => String(t ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '');

/** Cuánto pueden sumar los demás cobros (alumbrado, seguros, lo atrasado) para seguir siendo creíble. */
const MAXIMO_OTROS = 0.6;
/** Lo que se pierde al redondear los centavos de cada servicio. */
const REDONDEO = 3;
const VALORES_POR_CONCEPTO = 4;

/** Los valores que un concepto tiene en la factura: primero los de su total y los que más se repiten. */
function _valores(lineas, concepto, total) {
  const rotulo = new RegExp(`^\\W*(?:(TOTAL|VALOR|SUBTOTAL)\\s+(?:DE\\s+|DEL\\s+)?)?(?:SERVICIO\\s+(?:DE\\s+)?)?(?:${concepto.source})\\b`);
  const vistos = new Map();
  lineas.forEach((linea, k) => {
    const m = rotulo.exec(linea);
    if (!m) return;
    const enPesos = t => buscarMontos(t).filter(x => x.valor >= 100 && x.valor <= total);
    const resto = linea.slice(m[0].length);
    // El rótulo solo en su línea: el valor va en la de abajo.
    const [monto] = (enPesos(resto).length || /[A-Z]{3,}/.test(resto) ? enPesos(resto) : enPesos(lineas[k + 1] ?? '').filter(() => !/[A-Z]{3,}/.test(lineas[k + 1]))).slice(-1);
    if (monto) vistos.set(monto.valor, (vistos.get(monto.valor) ?? 0) + (m[1] ? 3 : 1));
  });
  return [...vistos].sort((a, b) => b[1] - a[1]).slice(0, VALORES_POR_CONCEPTO).map(([valor]) => valor);
}

/** De cada concepto, el valor con que la suma da el total o, si hay otros cobros, el mejor. */
function _elegir(listas, total) {
  let combinaciones = [{ suma: 0, valores: [] }];
  for (const lista of listas) {
    combinaciones = combinaciones.flatMap(c => (lista.length ? lista : [0]).map(v => ({ suma: c.suma + v, valores: [...c.valores, v] }))).filter(c => c.suma <= total + REDONDEO);
  }
  return combinaciones.find(c => Math.abs(c.suma - total) <= REDONDEO) ?? combinaciones.find(c => total - c.suma <= total * MAXIMO_OTROS) ?? null;
}

/**
 * @param {string} texto Lo que se leyó.
 * @param {number|null} total
 * @returns {{ nombre: string, monto: number }[]} Suman el total. Vacío si trae menos de dos o si no cuadran.
 */
export function serviciosDeLaFactura(texto, total) {
  if (!(total > 0)) return [];
  const lineas = _sinTildes(texto).toUpperCase().split('\n').map(l => l.trim());
  const conceptos = SERVICIOS.flatMap(s => s.conceptos.map(rx => ({ nombre: s.nombre, valores: _valores(lineas, rx, total) })));
  const elegido = _elegir(conceptos.map(c => c.valores), total);
  if (!elegido) return [];
  const montos = new Map();
  conceptos.forEach((c, i) => { if (elegido.valores[i]) montos.set(c.nombre, (montos.get(c.nombre) ?? 0) + elegido.valores[i]); });
  if (montos.size < 2) return [];
  const lista = [...montos].map(([nombre, monto]) => ({ nombre, monto: Math.round(monto) }));
  const falta = total - lista.reduce((s, x) => s + x.monto, 0);
  // Los pesos del redondeo van en el más grande; lo demás es otro cobro.
  if (Math.abs(falta) <= REDONDEO) lista.reduce((a, b) => (b.monto > a.monto ? b : a)).monto += falta;
  else lista.push({ nombre: OTROS_COBROS, monto: falta });
  return lista;
}
