/**
 * anotar-datos.js - las cuentas de "¿Qué anotamos?" (ADR 275): qué pasa si se
 * guarda, qué falta para guardar y lo que se anota seguido. Puro: recibe los
 * datos y no toca el DOM ni el estado.
 */

import { caracterDeGasto } from '../infra/hormiga.js';
import { CATEGORIAS_GASTO_USUARIO, SUBCATEGORIAS_GASTO, TARJETA_PREFIJO, iconoDeCategoriaGasto } from '../core/constants.js';
import { dineroDeInicio } from '../infra/inicio.js';
import { cuentaHabitual, ordenarCategoriasPorUso, planSiNoAlcanza } from '../dominio/gastos/logic.js';
import { calcularProgreso, cubreLaCategoria } from '../dominio/presupuesto/logic.js';
import { ingresoFijoParecido } from '../dominio/tesoreria/logic/ingresos.js';
import { detalleDelDictado } from '../dominio/documentos/dictado.js';
import { normal } from '../dominio/documentos/entender.js';

/** @typedef {import('../dominio/documentos/entender.js').Anotacion & Record<string, any>} Anotacion */

const _DIA = 86_400_000;
const _ms = iso => Date.parse(`${iso}T12:00:00Z`);
const _haceDias = (iso, hoyISO) => Math.round((_ms(hoyISO) - _ms(iso)) / _DIA);

/** El nombre con que se ve un gasto: su nota, el negocio o su descripción. */
export const nombreDelGasto = g => g?.nota || g?.compra?.negocio || g?.descripcion || '';

export const activas = (cuentas = []) => cuentas.filter(c => c && c.activa !== false);

export const esTarjeta = cuentaId => String(cuentaId ?? '').startsWith(TARJETA_PREFIJO);

// ── LO QUE SE ANOTA SEGUIDO ──────────────────────────────────────

/** Cuántos días atrás se mira, y cuántas veces hace falta repetirlo. */
const VENTANA_SEGUIDO = 60;
const VECES_SEGUIDO = 2;

/**
 * Los gastos que la persona repite: el mismo nombre dos veces o más en 60
 * días. De cada uno, el último: con ese valor y esa cuenta se llena todo.
 * @param {object[]} gastos
 * @param {string} hoyISO
 * @param {number} [cuantos]
 * @returns {object[]} Los gastos, el más repetido primero.
 */
export function loQueMasAnotas(gastos = [], hoyISO, cuantos = 3) {
  const grupos = new Map();
  for (const g of gastos) {
    const clave = normal(nombreDelGasto(g));
    const dias = _haceDias(g?.fecha, hoyISO);
    if (!clave || (g.compromisoId && !g.consumoTC) || !(dias >= 0 && dias <= VENTANA_SEGUIDO)) continue;
    const grupo = grupos.get(clave) ?? { veces: 0, ultimo: g };
    grupo.veces += 1;
    if (String(g.fecha) >= String(grupo.ultimo.fecha)) grupo.ultimo = g;
    grupos.set(clave, grupo);
  }
  return [...grupos.values()].filter(x => x.veces >= VECES_SEGUIDO)
    .sort((a, b) => b.veces - a.veces || String(b.ultimo.fecha).localeCompare(String(a.ultimo.fecha)))
    .slice(0, cuantos).map(x => x.ultimo);
}

/** Lo último que llegó, sin repetir el nombre. Para "Un ingreso". */
export function loUltimoQueLlego(ingresos = [], hoyISO, cuantos = 3) {
  const vistos = new Set();
  return [...ingresos]
    .filter(i => i?.descripcion && _haceDias(i.fecha, hoyISO) <= 120)
    .sort((a, b) => String(b.fecha).localeCompare(String(a.fecha)))
    .filter(i => !vistos.has(normal(i.descripcion)) && vistos.add(normal(i.descripcion)))
    .slice(0, cuantos);
}

/**
 * La cuenta con que se paga casi siempre esa categoría y, sin historia de
 * ella, la de siempre.
 */
export function cuentaDeSiempre(cuentas, gastos = [], categoria = null) {
  const suyos = categoria ? gastos.filter(g => g.categoria === categoria && g.cuentaId) : [];
  return cuentaHabitual(cuentas, suyos.length >= 2 ? suyos : gastos);
}

/** La categoría que la persona le puso la última vez a un gasto con ese nombre. */
export function categoriaDeSiempre(gastos = [], nombre) {
  const clave = normal(nombre);
  if (!clave) return null;
  return gastos.filter(g => g.categoria && !g.compromisoId && normal(nombreDelGasto(g)) === clave)
    .sort((a, b) => String(b.fecha).localeCompare(String(a.fecha)))[0]?.categoria ?? null;
}

/** El monto del último ingreso de esa clase, para proponerlo cuando no se dijo. */
export function montoDeSiempre(a, { ingresos = [], ingresosPuntuales = [] }) {
  const igual = i => (a.categoria ? i.categoria === a.categoria : normal(i.descripcion) === normal(a.nombre) && a.nombre);
  const ultimo = [...ingresosPuntuales].filter(igual).sort((x, y) => String(y.fecha).localeCompare(String(x.fecha)))[0];
  return Number((ultimo ?? ingresos.find(i => i.activo !== false && igual(i)))?.monto) || null;
}

// ── QUÉ FALTA PARA GUARDAR ───────────────────────────────────────

/** El gasto igual que ya está anotado ese día: mismo valor y mismo nombre. */
export function gastoIgual(a, gastos = []) {
  if (!(a.monto > 0) || !a.nombre) return null;
  return gastos.find(g => g.fecha === a.fecha && Number(g.monto) === a.monto && normal(nombreDelGasto(g)) === normal(a.nombre)) ?? null;
}

/** La factura que ya se guardó: el mismo número y el mismo total. */
export function facturaYaAnotada(compra, monto, gastos = []) {
  if (!compra?.factura) return null;
  return gastos.find(g => g.compra?.factura === compra.factura && Number(g.monto) === monto) ?? null;
}

/** Dijo que pagó con una de sus tarjetas y falta saber con cuál (BUG-057). */
export const faltaLaTarjeta = a => a.tipo === 'gasto' && a.conCual === true && (a.cuentaId ?? null) === null;

/**
 * Lo que impide guardar un gasto, o null. Uno a la vez, en este orden: el
 * valor, la cuenta que no alcanza (nunca queda en negativo, ADR 163) y el
 * que ya está anotado.
 * @param {Anotacion} a
 * @param {{ cuentas: object[], gastos: object[], repetidoVisto?: boolean }} d
 */
export function problemaDelGasto(a, { cuentas, gastos, repetidoVisto = false }) {
  if (!(a.monto > 0)) return { tipo: 'monto' };
  const plan = a.partes ? null : planSiNoAlcanza(cuentas, a.monto, a.cuentaId);
  if (plan) {
    const otras = activas(cuentas).filter(c => c.id !== a.cuentaId).sort((x, y) => (y.saldo ?? 0) - (x.saldo ?? 0));
    return {
      tipo: 'alcanza', ...plan,
      usar: otras.find(c => (Number(c.saldo) || 0) >= a.monto) ?? null,
      completar: otras.find(c => (Number(c.saldo) || 0) >= plan.falta) ?? null,
    };
  }
  const igual = repetidoVisto ? null : gastoIgual(a, gastos);
  return igual ? { tipo: 'repetido', igual } : null;
}

/** La primera cuenta que no alcanza para varios gastos juntos. */
export function noAlcanzaParaVarios(lista, cuentas) {
  const porCuenta = new Map();
  for (const a of lista) if (a.cuentaId && !esTarjeta(a.cuentaId)) porCuenta.set(a.cuentaId, (porCuenta.get(a.cuentaId) ?? 0) + (a.monto || 0));
  for (const [id, total] of porCuenta) {
    const plan = planSiNoAlcanza(cuentas, total, id);
    if (plan) return plan;
  }
  return null;
}

// ── SI LO GUARDAS ────────────────────────────────────────────────

const _enElMes = (iso, mes) => String(iso ?? '').startsWith(mes);

/** El límite que toca este gasto: el de su parte o el de su categoría. */
export function limiteDelGasto(a, { presupuestos = [], gastos = [], hoyISO }) {
  if (!a.categoria || !_enElMes(a.fecha, hoyISO.slice(0, 7))) return null;
  const de = presupuestos.filter(p => cubreLaCategoria(p, a.categoria));
  const p = de.find(x => x.soloParte && a.subcategoriaId && Number(x.subcategorias?.[a.subcategoriaId]) > 0) ?? de.find(x => !x.soloParte);
  if (!p) return null;
  const [anio, mes] = hoyISO.split('-').map(Number);
  const r = calcularProgreso(p, [...gastos, { monto: a.monto, categoria: a.categoria, subcategoriaId: a.subcategoriaId, fecha: a.fecha }], anio, mes);
  if (!(r.asignado > 0)) return null;
  const nombre = p.soloParte ? SUBCATEGORIAS_GASTO.find(s => s.id === a.subcategoriaId)?.nombre ?? a.categoria : p.categoria;
  return { nombre, gastado: r.gastado, limite: r.asignado, pasa: Math.max(0, r.gastado - r.asignado), porcentaje: r.porcentaje };
}

/** Lo que queda en la cuenta, sin contar el 4x1000 (lo dice la ficha del gasto). */
export function quedaEnLaCuenta(a, cuentas) {
  const cuenta = activas(cuentas).find(c => c.id === a.cuentaId);
  return cuenta ? { nombre: cuenta.nombre ?? '', saldo: (Number(cuenta.saldo) || 0) - a.monto } : null;
}

/** Lo gastado por día este mes, antes y después (Avanzado). */
export function promedioDiario(a, gastos = [], hoyISO) {
  const mes = hoyISO.slice(0, 7);
  if (!_enElMes(a.fecha, mes)) return null;
  const dias = Number(hoyISO.slice(8));
  const antes = gastos.filter(g => _enElMes(g.fecha, mes) && (!g.compromisoId || g.consumoTC)).reduce((s, g) => s + (Number(g.monto) || 0), 0);
  return antes > 0 ? { antes: Math.round(antes / dias), despues: Math.round((antes + a.monto) / dias) } : null;
}

/**
 * El dinero antes y después de que algo entre (monto positivo) o salga (negativo).
 * @param {{ monto: number, fecha: string, ingresoId?: string|null }} [llego] El ingreso que se está anotando: ya no se espera (ADR 302).
 */
export function dineroConEsto(monto, { cuentas, ahorro, compromisos, gastos, ingresos, ingresosPuntuales = [], hoyISO }, llego) {
  const disponible = activas(cuentas).reduce((s, c) => s + (Number(c.saldo) || 0), 0);
  const con = (total, puntuales) => dineroDeInicio({ disponible: total, ahorro, compromisos, gastos, ingresos, ingresosPuntuales: puntuales, hoyISO });
  return { antes: con(disponible, ingresosPuntuales), despues: con(disponible + monto, llego ? [...ingresosPuntuales, llego] : ingresosPuntuales) };
}

// ── EL INGRESO ───────────────────────────────────────────────────

/** De qué llega casi siempre el dinero (ADR 381 D1), con el tipo de ingreso que le toca. */
export const FUENTES = Object.freeze([
  { nombre: 'Sueldo', categoria: 'Salario', icono: 'c-maletin' }, { nombre: 'Una venta', categoria: 'Venta', icono: 'c-bolsa' }, { nombre: 'Un servicio', categoria: 'Servicios prestados', icono: 'i-handshake' },
  { nombre: 'Trabajo extra', categoria: 'Trabajo independiente', icono: 'c-computador' }, { nombre: 'Arriendo', categoria: 'Arriendo', icono: 'i-home' }, { nombre: 'Pensión', categoria: 'Pensión', icono: 'c-paraguas' },
  { nombre: 'Subsidio', categoria: 'Subsidio', icono: 'c-subsidio' }, { nombre: 'Un regalo', categoria: 'Otro', icono: 'c-regalo' }, { nombre: 'Otro', categoria: 'Otro', icono: 'c-otros' },
]);

/** De qué fue: lo que se escogió o, de lo guardado, por su nombre y su tipo. '' si no se sabe. */
export const fuenteDe = ({ fuente, nombre = '', categoria }) => fuente
  ?? FUENTES.find(x => x.categoria === categoria && x.nombre === nombre.trim())?.nombre
  ?? (categoria === 'Otro' ? 'Otro' : FUENTES.find(x => x.categoria === categoria)?.nombre ?? categoria ?? '');

/**
 * Cada cuánto llega y a qué ingreso fijo pertenece. Si se parece a uno que
 * falta este mes, es ese (ADR 227 D5) hasta que la persona diga otra cosa.
 * @returns {{ frecuencia: string, fijo: object|null }} `frecuencia` '' = solo esta vez.
 */
export function repeticionDelIngreso(a, { ingresos = [], ingresosPuntuales = [] }) {
  if (a.frecuencia === '') return { frecuencia: '', fijo: null };
  const fijo = ingresoFijoParecido(a, ingresos, ingresosPuntuales);
  return { frecuencia: a.frecuencia || fijo?.frecuencia || '', fijo };
}

/** El día antes de `iso`. */
export const ayer = (iso) => { const d = new Date(`${iso}T12:00:00`); d.setDate(d.getDate() - 1); return [d.getFullYear(), d.getMonth() + 1, d.getDate()].map(n => String(n).padStart(2, '0')).join('-'); };

/** ¿Pudo ser una necesidad o un deseo? Mercado o Salud no se preguntan (ADR 162 D2). */
export const puedeSerDeseo = (nombre, categoria, personalizadas) => Boolean(categoria) && caracterDeGasto({ categoria, subcategoriaId: detalleDe(nombre, categoria).subcategoriaId }, personalizadas) === 'depende';
/** Lo que Finko sabe de un gasto por su nombre y su categoría: el detalle y si es necesidad o deseo. */
export function detalleDe(nombre, categoria) {
  if (!categoria) return { subcategoriaId: null, caracter: null };
  const dicho = String(nombre ?? '').trim().toLowerCase();
  const detalle = detalleDelDictado(dicho, categoria);
  // El que se tocó en "¿Qué fue?" llega con su nombre completo.
  const suyo = SUBCATEGORIAS_GASTO.find(s => s.categorias.includes(categoria) && s.nombre.toLowerCase() === dicho);
  return suyo ? { subcategoriaId: suyo.id, caracter: ['necesidad', 'gusto'].includes(suyo.caracter) ? suyo.caracter : detalle.caracter } : detalle;
}

/** Las categorías de un gasto, primero las que más se usan, con su dibujo. */
export function categoriasParaElegir({ gastos = [], categoriasPersonalizadas: propias = [] }) {
  const suyas = propias.filter(c => (c.seccion ?? 'gasto') === 'gasto').map(c => c.nombre);
  return ordenarCategoriasPorUso([...CATEGORIAS_GASTO_USUARIO, ...suyas], gastos).map(nombre => ({ nombre, icono: iconoDeCategoriaGasto(nombre, propias) }));
}
