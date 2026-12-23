/**
 * mano-tipos.js - lo que se puede llenar a mano desde el + (ADR 288): el
 * nombre, el color y las palabras de cada formulario. Puro. Los tipos se
 * llaman igual que en `anotar-tipos.js`: lo que Finko entendió de una frase
 * pasa aquí sin traducirse.
 */

/**
 * @typedef {object} Formulario
 * @property {string} nombre    El título de la pantalla ("Pago fijo").
 * @property {string} parte     La parte de infra/partes.js: da el color y, casi siempre, el ícono.
 * @property {string} [icono]
 * @property {string} para      Qué es, en una línea ("Algo que pagaste").
 * @property {string} cuanto    La pregunta del valor.
 * @property {string} [que]     La pregunta del nombre.
 * @property {string} [cual]    En vez del nombre, se elige entre lo que ya existe.
 * @property {string} guardar   Lo que dice el botón.
 * @property {string} faltaValor
 * @property {string} [faltaNombre]
 * @property {Array<{ tipo: string, titulo: string, para: string, icono: string }>} [caminos]
 *   Las dos cosas que se pueden anotar de esa parte; el segundo se ofrece si ya hay algo.
 */

/** @type {Readonly<Record<string, Formulario>>} */
export const FORMULARIOS = Object.freeze({
  gasto: {
    nombre: 'Gasto', parte: 'gast', para: 'Algo que pagaste', cuanto: '¿Cuánto fue?', que: '¿Qué fue?', guardar: 'Guardar gasto',
    faltaValor: 'Escribe cuánto fue.',
  },
  ingreso: {
    nombre: 'Ingreso', parte: 'tesoreria', icono: 'entra', para: 'Dinero que te llegó', cuanto: '¿Cuánto te llegó?', que: '¿De qué fue?', guardar: 'Guardar ingreso',
    faltaValor: 'Escribe cuánto te llegó.',
  },
  transferir: {
    nombre: 'Entre cuentas', parte: 'tesoreria', icono: 'transferencia', para: 'De una cuenta tuya a otra', cuanto: '¿Cuánto pasaste?', guardar: 'Guardar',
    faltaValor: 'Escribe cuánto pasaste.',
  },
  fijos: {
    nombre: 'Pago fijo', parte: 'fijos', para: 'Se repite: arriendo, internet', cuanto: '¿Cuánto es?', que: '¿Qué pagas?', guardar: 'Guardar pago fijo',
    faltaValor: 'Escribe cuánto es.', faltaNombre: 'Escribe qué pagas.',
  },
  deudas: {
    nombre: 'Deuda', parte: 'deudas', para: 'Lo que debes o un abono', cuanto: '¿Cuánto debes?', que: '¿A quién le debes?', guardar: 'Guardar deuda',
    faltaValor: 'Escribe cuánto debes.', faltaNombre: 'Escribe a quién le debes.',
    caminos: [
      { tipo: 'deudas', titulo: 'Una deuda nueva', para: 'Le debes a alguien, a un banco o a una tienda', icono: 'deudas' },
      { tipo: 'abono', titulo: 'Un abono', para: 'Pagaste una parte de lo que ya debes', icono: 'trending-down' },
    ],
  },
  abono: {
    nombre: 'Abono', parte: 'deudas', icono: 'trending-down', para: 'Pagaste una parte de lo que ya debes', cuanto: '¿Cuánto abonaste?', cual: '¿Cuál pagaste?', guardar: 'Guardar abono',
    faltaValor: 'Escribe cuánto abonaste.', faltaNombre: 'Elige cuál pagaste.',
  },
  presupuesto: {
    nombre: 'Límite', parte: 'presupuesto', para: 'Lo máximo que quieres gastar', cuanto: '¿Cuánto es lo máximo al mes?', cual: '¿En qué?', guardar: 'Guardar límite',
    faltaValor: 'Escribe lo máximo al mes.', faltaNombre: 'Elige en qué.',
  },
  fondo: {
    nombre: 'Fondo', parte: 'fondo', para: 'Para una emergencia', cuanto: '¿Cuánto guardas?', guardar: 'Guardar en el fondo', faltaValor: 'Escribe cuánto guardas.',
    caminos: [
      { tipo: 'fondo', titulo: 'Guardar', para: 'Le sumas a tu fondo', icono: 'entra' },
      { tipo: 'fondo-sacar', titulo: 'Sacar', para: 'Usas una parte de tu fondo', icono: 'sale' },
    ],
  },
  'fondo-sacar': {
    nombre: 'Fondo', parte: 'fondo', icono: 'sale', para: 'Usas una parte de tu fondo', cuanto: '¿Cuánto sacas?', guardar: 'Sacar del fondo', faltaValor: 'Escribe cuánto sacas.',
  },
  apartados: {
    nombre: 'Reserva', parte: 'apartados', para: 'Para un gasto que viene', cuanto: '¿Cuánto vas a necesitar?', que: '¿Para qué es?', guardar: 'Guardar reserva',
    faltaValor: 'Escribe cuánto vas a necesitar.', faltaNombre: 'Escribe para qué es.',
    caminos: [
      { tipo: 'apartados', titulo: 'Una reserva nueva', para: 'Para un gasto que viene', icono: 'apartados' },
      { tipo: 'apartados-aporte', titulo: 'Dinero para una reserva', para: 'Guardas para una que ya tienes', icono: 'entra' },
    ],
  },
  'apartados-aporte': {
    nombre: 'Reserva', parte: 'apartados', icono: 'entra', para: 'Guardas para una que ya tienes', cuanto: '¿Cuánto guardas?', cual: '¿Para cuál reserva?', guardar: 'Guardar en la reserva',
    faltaValor: 'Escribe cuánto guardas.', faltaNombre: 'Elige para cuál es.',
  },
  metas: {
    nombre: 'Meta', parte: 'metas', para: 'Algo que quieres lograr', cuanto: '¿Cuánto necesitas?', que: '¿Qué quieres lograr?', guardar: 'Guardar meta',
    faltaValor: 'Escribe cuánto necesitas.', faltaNombre: 'Escribe qué quieres lograr.',
    caminos: [
      { tipo: 'metas', titulo: 'Una meta nueva', para: 'Algo que quieres lograr', icono: 'metas' },
      { tipo: 'metas-aporte', titulo: 'Dinero para una meta', para: 'Guardas para una que ya tienes', icono: 'entra' },
    ],
  },
  'metas-aporte': {
    nombre: 'Meta', parte: 'metas', icono: 'entra', para: 'Guardas para una que ya tienes', cuanto: '¿Cuánto guardas?', cual: '¿Para cuál meta?', guardar: 'Guardar en la meta',
    faltaValor: 'Escribe cuánto guardas.', faltaNombre: 'Elige para cuál es.',
  },
  inversion: {
    nombre: 'Inversión', parte: 'inversion', para: 'Un CDT o algo parecido', cuanto: '¿Cuánto pusiste?', que: '¿En qué?', guardar: 'Guardar inversión',
    faltaValor: 'Escribe cuánto pusiste.', faltaNombre: 'Escribe en qué.',
  },
  presto: {
    nombre: 'Me deben', parte: 'personales', para: 'Dinero que prestaste', cuanto: '¿Cuánto prestaste?', que: '¿Quién te debe?', guardar: 'Guardar',
    faltaValor: 'Escribe cuánto prestaste.', faltaNombre: 'Escribe quién te debe.',
    caminos: [
      { tipo: 'presto', titulo: 'Alguien me debe', para: 'Prestaste dinero', icono: 'personales' },
      { tipo: 'me-pagaron', titulo: 'Me pagaron', para: 'Te devolvieron todo o una parte', icono: 'entra' },
    ],
  },
  'me-pagaron': {
    nombre: 'Me deben', parte: 'personales', icono: 'entra', para: 'Te devolvieron todo o una parte', cuanto: '¿Cuánto te pagaron?', cual: '¿Quién te pagó?', guardar: 'Guardar',
    faltaValor: 'Escribe cuánto te pagaron.', faltaNombre: 'Elige quién te pagó.',
  },
  cuenta: {
    nombre: 'Cuenta', parte: 'tesoreria', para: 'Un banco, una app o efectivo', cuanto: '¿Cuánto tienes ahí?', que: '¿Cómo se llama?', guardar: 'Guardar cuenta',
    faltaValor: 'Escribe cuánto tienes ahí.', faltaNombre: 'Escribe cómo se llama.',
  },
});

/** Los de siempre, debajo del que se sugiere. */
export const DE_SIEMPRE = Object.freeze(['gasto', 'ingreso', 'transferir', 'fijos', 'deudas']);

/** "¿Qué es?": todos, por lo que la persona quiere hacer. */
export const GRUPOS = Object.freeze([
  ['Dinero que se mueve', ['gasto', 'ingreso', 'transferir']],
  ['Lo que pago', ['fijos', 'deudas', 'presupuesto']],
  ['Lo que guardo', ['fondo', 'apartados', 'metas', 'inversion']],
  ['Otros', ['presto', 'cuenta']],
]);

/** Cómo se llama en una ficha, donde cabe más que en el título. */
export const nombreEnFicha = tipo => (tipo === 'transferir' ? 'Pasar entre mis cuentas' : FORMULARIOS[tipo].nombre);

/** Lo que se sugiere primero según el lugar donde se tocó el +. */
const _DE_LUGAR = { fijos: 'fijos', deudas: 'deudas', presupuesto: 'presupuesto', fondo: 'fondo', apartados: 'apartados', metas: 'metas', inversion: 'inversion', personales: 'presto', tesoreria: 'cuenta' };
export const sugeridoEn = lugar => _DE_LUGAR[lugar] ?? 'gasto';

/** El tipo que se marca en "¿Qué es?": un abono es de Deuda. */
export const grandeDe = tipo => Object.keys(FORMULARIOS).find(t => FORMULARIOS[t].caminos?.some(c => c.tipo === tipo)) ?? tipo;

/** Los que preguntan primero cuál de las dos cosas es. */
export const loQueSeElige = tipo => FORMULARIOS[tipo].caminos?.[1].tipo ?? null;
