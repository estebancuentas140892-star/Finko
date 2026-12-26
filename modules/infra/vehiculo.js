/**
 * infra/vehiculo.js - Moto y Carro, cada una por su lado
 * ([ADR 319](../../docs/DECISIONS/319-los-iconos-propios-y-moto-aparte-de-carro.md)).
 *
 * "Gasolina" no dice de cuál fue. Va a la que la persona usa; si usa las dos o
 * ninguna, queda en "Carro o moto" y Finko se lo pregunta en Inicio. Puro.
 */

import { CARRO_O_MOTO, CATEGORIAS_GASTO, SUBCATEGORIAS_GASTO, VEHICULOS } from '../core/constants.js';
import { pasarRegistros } from './categorias-propias.js';
import { hijoPorId } from './taxonomia.js';

/** La única de las dos en la que la persona ha anotado, o null. */
export function vehiculoQueUsa(gastos) {
  const usa = VEHICULOS.filter(v => (gastos ?? []).some(g => g?.categoria === v));
  return usa.length === 1 ? usa[0] : null;
}

/** "Carro o moto" pasa a la que la persona usa; cualquier otra categoría queda igual. */
export const elVehiculo = (categoria, gastos) => (categoria === CARRO_O_MOTO ? vehiculoQueUsa(gastos) ?? categoria : categoria);

/** Al escoger la categoría de algo que quedó en "Carro o moto", Moto y Carro van primero. */
export const primeroLosVehiculos = (categorias, elegida) => (elegida === CARRO_O_MOTO
  ? [...categorias.filter(c => VEHICULOS.includes(c.nombre)), ...categorias.filter(c => !VEHICULOS.includes(c.nombre))]
  : categorias);

/**
 * Lo que sigue en "Carro o moto" y falta decir de cuál fue; null si no hay nada
 * o la persona ya dijo que es de los dos.
 * @returns {{ cuantos: number, total: number }|null}
 */
export function vehiculoPorDecir({ gastos = [], presupuestos = [], config = {} }) {
  if (config.vehiculoDeLosDos) return null;
  const suyos = gastos.filter(g => g?.categoria === CARRO_O_MOTO);
  if (!suyos.length && !presupuestos.some(p => p?.categoria === CARRO_O_MOTO && p.activo !== false)) return null;
  return { cuantos: suyos.length, total: suyos.reduce((s, g) => s + (Number(g.monto) || 0), 0) };
}

/** Un detalle que no es de esa categoría (un peaje, en Moto) deja su nombre en el gasto. */
function _soltarDetalle(g, a) {
  const sub = hijoPorId(SUBCATEGORIAS_GASTO, g.subcategoriaId);
  if (!sub || sub.categorias.includes(a)) return;
  if (![g.descripcion, g.nota, g.compra?.negocio].some(t => String(t ?? '').trim())) g.descripcion = sub.nombre;
  g.subcategoriaId = null;
}

/** El límite de un detalle que no existe allá deja de tenerlo; los demás conservan el suyo. */
function _limiteSin(p, a) {
  const { tambien: _, ...limite } = { ...p, categoria: a };
  if (!p.subcategorias) return limite;
  const quedan = Object.entries(p.subcategorias).filter(([id]) => hijoPorId(SUBCATEGORIAS_GASTO, id)?.categorias.includes(a));
  if (quedan.length === Object.keys(p.subcategorias).length) return limite;
  if (!quedan.length) return p.soloParte ? null : { ...limite, subcategorias: null };
  return { ...limite, subcategorias: Object.fromEntries(quedan), montoMensual: quedan.reduce((s, [, n]) => s + (Number(n) || 0), 0) };
}

/**
 * Pasa todo lo de "Carro o moto" a Moto o a Carro: gastos, límite y lo que Finko
 * aprendió de cada uno. Cambia el estado que recibe.
 *
 * @param {{ gastos?: object[], compromisos?: object[], presupuestos?: object[], config?: object }} estado
 * @param {'Moto'|'Carro'} a
 * @returns {{ registros: number, deshacer: () => void }}
 */
export function pasarElVehiculo(estado, a) {
  if (!VEHICULOS.includes(a) || !CATEGORIAS_GASTO.includes(a)) return { registros: 0, deshacer: () => {} };
  const suyos = (estado.gastos ?? []).filter(g => g?.categoria === CARRO_O_MOTO);
  const antes = suyos.map(g => ({ g, categoria: g.categoria, subcategoriaId: g.subcategoriaId, descripcion: g.descripcion }));
  const limites = (estado.presupuestos ?? []).map(p => ({ ...p }));
  const conceptos = estado.config?.hormiga?.conceptos;
  const aprendido = conceptos ? { ...conceptos } : null;

  suyos.forEach(g => _soltarDetalle(g, a));
  const presupuestos = estado.presupuestos ?? [];
  const yaTenia = presupuestos.some(p => p.categoria === a);
  for (let i = presupuestos.length - 1; i >= 0; i--) {
    if (presupuestos[i].categoria !== CARRO_O_MOTO || yaTenia) continue;
    const limite = _limiteSin(presupuestos[i], a);
    if (limite) presupuestos[i] = limite; else presupuestos.splice(i, 1);
  }
  const { registros } = pasarRegistros(estado, CARRO_O_MOTO, a);
  const vieja = `c:${CARRO_O_MOTO}|`;
  for (const k of Object.keys(conceptos ?? {}).filter(x => x.startsWith(vieja))) {
    conceptos[`c:${a}|${k.slice(vieja.length)}`] ??= conceptos[k];
    delete conceptos[k];
  }

  return {
    registros,
    deshacer: () => {
      for (const { g, ...era } of antes) {
        const actual = (estado.gastos ?? []).find(x => x.id === g.id);
        if (actual) Object.assign(actual, era);
      }
      presupuestos.splice(0, presupuestos.length, ...limites);
      if (aprendido) estado.config.hormiga.conceptos = aprendido;
    },
  };
}
