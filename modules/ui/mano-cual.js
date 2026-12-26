/**
 * mano-cual.js - al crear un pago fijo se escoge en vez de escribir (ADR 312):
 * "¿Cuál suscripción es?", "¿Qué servicio es?", "¿Qué pagas?" y "¿Qué empresa
 * es?". También a cuál banco se le debe (ADR 315). Un toque deja puestos el nombre, el logo y lo que Finko ya sabe.
 */

import { icon, iconoCategoria } from '../infra/icons.js';
import { empresasDelPago, grupoDeMarcas, tejaMarca } from '../infra/marcas.js';
import { esc } from '../infra/utils.js';
import { grupoDeBancos } from './anotar-vista.js';
import { htmlCuadricula } from './cuadricula.js';

/**
 * @typedef {object} Pago
 * @property {string} nombre
 * @property {string} icono     Con su prefijo del sprite.
 * @property {string} categoria
 * @property {string} [queda]   Cómo se llama en el formulario, si no es igual.
 */

/** @type {Readonly<Record<string, readonly Pago[]>>} */
const _PAGOS = Object.freeze({
  servicio: [
    { nombre: 'Luz', icono: 'i-lightbulb', categoria: 'Servicios públicos' },
    { nombre: 'Agua', icono: 'i-gota', categoria: 'Servicios públicos' },
    { nombre: 'Gas', icono: 'i-llama', categoria: 'Servicios públicos' },
    { nombre: 'Internet', icono: 'c-internet', categoria: 'Internet y TV' },
    { nombre: 'Celular', queda: 'Plan del celular', icono: 'c-telefono', categoria: 'Celular' },
    { nombre: 'Televisión', icono: 'c-streaming', categoria: 'Internet y TV' },
  ],
  otro: [
    { nombre: 'Administración', icono: 'c-edificio', categoria: 'Administración' },
    { nombre: 'Colegio', icono: 'c-libro', categoria: 'Educación' },
    { nombre: 'Gimnasio', icono: 'c-pesa', categoria: 'Gimnasio' },
    { nombre: 'Seguro', icono: 'c-escudo', categoria: 'Seguros' },
    { nombre: 'Prepagada', queda: 'Medicina prepagada', icono: 'c-salud', categoria: 'Medicina prepagada' },
    { nombre: 'A cuotas', icono: 'i-bolsa', categoria: '' },
  ],
});

/** Las suscripciones, en el orden en que salen, con la categoría que llevan. */
const _SUSCRIPCIONES = Object.freeze([
  ['streaming', 'Streaming'], ['musica', 'Streaming'],
  ...['ia', 'nube', 'software', 'gaming', 'educacion', 'domicilios'].map(tag => [tag, 'Suscripciones']),
]);

/** Lo que se pregunta después de decir qué se crea. El arriendo no tiene entre qué escoger. */
export const PREGUNTA_CUAL = Object.freeze({ servicio: '¿Qué servicio es?', suscripcion: '¿Cuál suscripción es?', otro: '¿Qué pagas?', compra: '¿Cómo la pagas?', banco: '¿Cuál banco es?' });

const _datos = (clase, { nombre = '', marca = '', categoria = '' } = {}) => `data-action="mano-cual" data-clase="${clase}" data-nombre="${esc(nombre)}" data-marca="${esc(marca)}" data-categoria="${esc(categoria)}"`;
const _deMarca = (m, datos) => ({ nombre: m.nombre, dibujo: tejaMarca(m), datos });

/**
 * @param {'servicio'|'suscripcion'|'otro'|'banco'} clase
 * @param {import('../core/state.js').Cuenta[]} [cuentas] Las de la persona: sus bancos salen primero.
 */
export function htmlCual(clase, cuentas = []) {
  const grupos = clase === 'banco' ? [grupoDeBancos(id => _datos(clase, { nombre: id }), { cuentas })] : clase === 'suscripcion'
    ? _SUSCRIPCIONES.map(([tag, categoria]) => ({ ...grupoDeMarcas(tag), categoria })).map(g => ({ titulo: g.titulo, opciones: g.marcas.map(m => _deMarca(m, _datos(clase, { nombre: m.nombre, marca: m.id, categoria: g.categoria }))) }))
    : [{ opciones: _PAGOS[clase].map(p => ({
      nombre: p.nombre, dibujo: `<span class="parte-icono" aria-hidden="true">${iconoCategoria(p.icono)}</span>`,
      datos: p.nombre === 'A cuotas' ? 'data-action="mano-abrir" data-tipo="fijos" data-clase="compra"' : _datos(clase, { nombre: p.queda ?? p.nombre, categoria: p.categoria }),
    })) }];
  return htmlCuadricula(grupos, { datos: _datos(clase), dicho: 'Escribe el nombre' });
}

/** Con qué se paga una compra a cuotas: aparte va en Fijos; con tarjeta, en Deudas. */
export const htmlComoLaPagas = () => {
  const una = (datos, dibujo, parte, titulo, texto) => `<button type="button" class="mano-opcion" ${datos} data-parte="${parte}"><span class="parte-icono" aria-hidden="true">${icon(dibujo)}</span><span class="mano-textos"><b>${titulo}</b><span>${texto}</span></span>${icon('chevron-right')}</button>`;
  return `<div class="mano-lista juntas">
    ${una(_datos('compra'), 'bolsa', 'fijos', 'Aparte, al almacén', 'Va en Fijos, como la nevera')}
    ${una('data-action="mano-con-tarjeta"', 'deudas', 'deudas', 'Con tarjeta de crédito', 'Va en Deudas, dentro de la tarjeta')}
  </div><p class="mano-detalle">${icon('info')}<span>Así no queda anotada dos veces.</span></p>`;
};

/** ¿Hay empresas para escoger en ese pago? */
export const tieneEmpresas = pago => empresasDelPago(pago).length > 0;

/**
 * "¿Qué empresa es?": solo las que cobran ese pago.
 * @param {{ nombre?: string, categoria?: string|null }} pago
 * @param {{ accion: string, elegida?: string|null }} d `accion`: la que recibe `data-campo="marca"`.
 */
export function htmlEmpresas(pago, { accion, elegida = null }) {
  const poner = marca => `data-action="${accion}" data-campo="marca" data-valor="${esc(marca)}"`;
  const grupos = empresasDelPago(pago);
  return htmlCuadricula(grupos.map(g => ({
    titulo: grupos.length > 1 ? g.titulo : '',
    opciones: g.marcas.map(m => ({ ..._deMarca(m, poner(m.id)), elegido: m.id === elegida })),
  })), { datos: poner(''), dicho: 'Queda sin logo' });
}
