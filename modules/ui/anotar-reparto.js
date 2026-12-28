/**
 * anotar-reparto.js - lo que "¿Qué anotamos?" hace con una factura o un pago
 * de varios servicios (ADR 278): cuándo se reparte, qué hoja se abre y qué
 * pasa con cada toque. El reparto está en `reparto.js`; su HTML, en
 * `reparto-vista.js`.
 */

import { announce } from '../infra/a11y.js';
import { desdeMiles, miles } from '../infra/miles.js';
import { marcaPorId } from '../infra/marcas.js';
import { SALDO_MASCARA } from '../infra/render.js';
import { f, hoy } from '../infra/utils.js';
import { fijoPorId } from '../dominio/compromisos/acciones-fijo.js';
import { nombreDelFijo } from '../dominio/compromisos/fijos-textos.js';
import { hojaCual } from './anotar-fijo.js';
import * as reparto from './reparto.js';
import * as vista from './reparto-vista.js';
import { mostrarToast } from './toast.js';

const _el = id => document.getElementById(id);
const _siempre = id => Number(id ? fijoPorId(id)?.monto : 0) || 0;

/**
 * El reparto de lo que se está anotando, o null si va a un solo pago.
 * @param {object|null} a La anotación.
 * @param {object|null} leido La factura leída.
 * @param {(import('./reparto.js').Reparto & { clave: string })|null} previo El que se venía armando: sigue mientras hable del mismo pago.
 */
export function repartoDe(a, leido, previo) {
  if (a?.tipo !== 'pago-fijo' || a.fijoId) return null;
  const clave = `${a.monto}|${(a.cuales ?? []).join()}`;
  if (previo?.clave === clave) return previo;
  const servicios = leido?.servicios ?? [];
  const marca = leido ? leido.nuevoFijo?.marca ?? null : a.marca ?? null;
  const datos = { empresa: marcaPorId(marca)?.nombre ?? (leido ? a.nombre : ''), marca, total: a.monto };
  if (servicios.length > 1) {
    const i = leido.interpretacion;
    return { ...reparto.repartoDeFactura({ ...datos, servicios, fecha: i.fecha?.valor ?? i.vencimiento?.valor ?? a.fecha }), clave };
  }
  return reparto.sonVarios(a.monto, a.cuales ?? []) ? { ...reparto.repartoDelTotal({ ...datos, fecha: a.fecha, cuales: a.cuales }), clave } : null;
}

export function pantallaDelReparto(r, a, d) {
  const c = reparto.cuentasDelReparto(r, a, d.cuentas);
  return vista.pantallaDelReparto(r, a, { ...d, bancoSinAnotar: a.cuentaDicha ? '' : a.bancoNuevo }, c, {
    siempre: _siempre, adentro: reparto.losDeAdentro(r).map(nombreDelFijo), traia: c.repetida ? reparto.loQueTrajo(c.repetida) : '',
  });
}

/** Lo que se corrige en la hoja chica: una parte, o una nueva si `k` está vacío. */
let _hoja = { nombre: '', k: '' };

function _contenido(r, nombre, k, d, a) {
  const p = r.partes.find(x => x.k === k);
  if (nombre === 'valor') return vista.hojaValor({ p, siempre: _siempre(p.fijoId), maximo: reparto.maximoDe(r, k) });
  if (nombre === 'cual') {
    const puestos = r.partes.filter(x => x.k !== k && x.monto > 0).map(x => x.fijoId);
    return { ...hojaCual(d, { sin: [...puestos, p?.fijoId], soloValor: Boolean(a?.soloValor) }), pie: vista.pieDeCual };
  }
  return vista.hojaNuevo({ nombre: p && p.destino !== 'fijo' ? p.nombre : '', monto: p?.monto ?? reparto.faltaRepartir(r), destino: nombre === 'gasto' ? 'gasto' : 'nuevo', sugeridos: p && p.destino !== 'fijo' ? [] : reparto.nombresSugeridos(r) });
}

/**
 * Las acciones de la pantalla.
 * @param {{ reparto: () => object, poner: (r: object, foco?: string) => void, contexto: () => object, anotacion: () => object,
 *   pedirLugar: (seguir: () => void) => boolean, hoja: (contenido: object, origen: HTMLElement) => void, cerrarHoja: () => void, elegirCuenta: () => void, factura: () => string|null, cerrar: () => void }} en
 */
export function accionesDelReparto(en) {
  const poner = (r, foco) => { en.cerrarHoja(); en.poner({ ...r, fallo: false }, foco); };
  const deLaParte = k => `[data-k="${k}"]`;
  const guardar = (soloValor) => {
    const [r, d, a] = [en.reparto(), en.contexto(), en.anotacion()];
    const c = reparto.cuentasDelReparto(r, a, d.cuentas);
    if (!c.listo) { en.poner({ ...r, fallo: true }, '[data-action="reparto-guardar"]'); return; }
    if (!soloValor && en.pedirLugar(() => guardar(false))) return;
    if (!soloValor && (c.cuentaId === '' || c.corto > 0)) { en.elegirCuenta(); return; }
    const { titulo, queda, detalle, deshacer } = reparto.guardarReparto(r, { ...a, cuentas: d.cuentas }, en.factura, { soloValor });
    en.cerrar();
    mostrarToast({ titulo, detalle: [d.ocultos ? '' : queda, detalle], accion: { texto: 'Deshacer', alTocar: deshacer } });
  };
  /** "Listo" de la hoja del valor o del pago nuevo. */
  const dato = () => {
    const r = en.reparto();
    const { nombre: cual, k } = _hoja;
    const campo = _el('reparto-monto');
    const monto = desdeMiles(campo.value);
    const maximo = reparto.maximoDe(r, k);
    const mal = !(monto > 0) ? 'Escribe un valor.' : monto > maximo ? `Es más de lo que falta. Máximo ${f(maximo)}.` : '';
    if (mal) { _el('reparto-error').textContent = mal; campo.focus(); return; }
    if (cual === 'valor') { poner(reparto.ponerMonto(r, k, monto), deLaParte(k)); return; }
    const nombre = _el('reparto-nombre').value.trim();
    if (!nombre) { _el('reparto-nombre').focus(); announce('Escribe qué es.', 'assertive'); return; }
    poner(reparto.ponerNuevo(r, k, { nombre, monto, destino: cual === 'gasto' ? 'gasto' : 'nuevo' }), k ? deLaParte(k) : '[data-action="reparto-guardar"]');
  };
  return {
    'reparto-modo': (el) => { const { modo } = el.dataset; poner({ ...en.reparto(), modo, recordado: false }, modo ? '[data-action="reparto-modo"]' : '[data-modo="repartir"]'); },
    'reparto-marcar': el => poner(reparto.marcar(en.reparto(), el.dataset.k), deLaParte(el.dataset.k)),
    'reparto-destino': el => poner(reparto.ponerDestino(en.reparto(), el.dataset.k, el.dataset.destino), `${deLaParte(el.dataset.k)}[data-destino="${el.dataset.destino}"]`),
    'reparto-hoja': (el) => {
      const seguimos = Boolean(el.closest('.mini-hoja')) && el.dataset.hoja !== 'cual';
      _hoja = { nombre: el.dataset.hoja, k: el.dataset.k ?? (seguimos ? _hoja.k : '') };
      en.hoja(_contenido(en.reparto(), _hoja.nombre, _hoja.k, en.contexto(), en.anotacion()), el);
    },
    'reparto-usar': (el) => { const campo = _el(`reparto-${el.dataset.campo}`); campo.value = el.dataset.campo === 'monto' ? miles(el.dataset.valor) : el.dataset.valor; campo.focus(); },
    'reparto-dato': dato,
    'reparto-guardar': () => guardar(false),
    'reparto-guardar-valores': () => guardar(true),
  };
}

/** Se tocó uno de sus pagos fijos en "¿Cuál pagaste?". */
export const alElegirFijo = (r, id) => reparto.ponerFijo(r, _hoja.k, id);
/** Bajo la foto: los demás pagos de esa factura, si se repartió. */
export const htmlFotoDe = (pago, oculto) => (pago.cobro ? vista.htmlFotoDeVarios({
  cobro: pago.cobro, pagos: reparto.pagosDeLaFactura(pago.cobro), este: pago.id, oculto: oculto ? SALDO_MASCARA : '', hoyISO: hoy(),
}) : '');
export { cuentaDelReparto } from './reparto.js';
