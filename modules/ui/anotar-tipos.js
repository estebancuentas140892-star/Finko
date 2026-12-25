/**
 * anotar-tipos.js - lo que se puede anotar en "¿Qué anotamos?" (ADR 275): el
 * nombre y el color de cada cosa, sus ejemplos y el formulario donde se
 * revisa cuando no se guarda ahí mismo. Puro.
 */

import { f } from '../infra/utils.js';

/**
 * @typedef {object} Tipo
 * @property {string} parte      La parte de infra/partes.js: da el color y el ícono.
 * @property {string} elegir     Cómo se llama al elegirlo ("Una deuda").
 * @property {string} titulo     El título con el resultado ("Tu deuda").
 * @property {string} rotulo     Lo que dice la tarjeta del resultado.
 * @property {string} [icono]    Si no es el de su parte.
 * @property {string[]} ejemplos
 * @property {(a: object) => { accion: string, datos?: Record<string, any> }} [formulario]
 *   Sin él, se guarda en la misma pantalla o en "Llenar a mano".
 * @property {(a: object) => string[]} [detalles] Lo que Finko entendió, además del valor y el nombre.
 */

const _dia = a => (a.diaPago ? `El día ${a.diaPago}` : '');
const _CADA = { Mensual: 'Cada mes', Quincenal: 'Cada quincena', Semanal: 'Cada semana', Bimestral: 'Cada dos meses', Trimestral: 'Cada tres meses', Semestral: 'Cada seis meses', Anual: 'Cada año' };
export const cadaCuanto = frecuencia => _CADA[frecuencia] ?? frecuencia ?? '';

/** "2027-06-30" como "30 de junio de 2027". */
const _MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const _paraCuando = (iso) => {
  if (!iso) return '';
  const [anio, mes, dia] = iso.split('-').map(Number);
  return `Para el ${dia} de ${_MESES[mes - 1]} de ${anio}`;
};

/** @type {Readonly<Record<string, Tipo>>} */
export const TIPOS = Object.freeze({
  gasto: {
    parte: 'gast', elegir: 'Un gasto', titulo: 'Tu gasto', rotulo: 'Gasto del día a día',
    ejemplos: ['"Almuerzo, 22 mil con Nequi"', '"Ayer, taxi 16.800"', '"Mercado, 186 mil con Bancolombia"', '"Un helado de 8 mil"'],
  },
  ingreso: {
    parte: 'tesoreria', elegir: 'Un ingreso', titulo: 'Tu ingreso', rotulo: 'Dinero que entra', icono: 'entra',
    ejemplos: ['"Me llegó el sueldo, 1 millón 800"', '"El viernes me llegó la prima"', '"Vendí la bici en 300 mil"'],
  },
  'ingreso-fijo': {
    parte: 'tesoreria', elegir: 'Un ingreso', titulo: 'Lo que te llega siempre', rotulo: 'Dinero que entra', icono: 'entra', ejemplos: [],
    // Lo que va a llegar siempre no es dinero que llegó hoy: "Llenar a mano" lo sumaría a la cuenta.
    formulario: a => ({ accion: 'nuevo-ingreso', datos: { categoria: a.categoria, nombre: a.nombre, monto: a.monto, frecuencia: a.frecuencia, diaPago: a.diaPago } }),
    detalles: a => [cadaCuanto(a.frecuencia), _dia(a)],
  },
  fijos: {
    parte: 'fijos', elegir: 'Un pago fijo', titulo: 'Tu pago fijo', rotulo: 'Pago fijo nuevo',
    ejemplos: ['"Internet, 120 mil cada 6"', '"El arriendo, 900 mil, el 5"', '"Netflix, 27 mil cada mes"', '"El internet de Claro, 89 mil"'],
  },
  deudas: {
    parte: 'deudas', elegir: 'Una deuda', titulo: 'Tu deuda', rotulo: 'Lo que debes',
    ejemplos: ['"Le debo 300 mil a mi hermana"', '"Un crédito de 5 millones a 24 cuotas"'],
    detalles: a => [a.cuotas > 1 ? `${a.cuotas} cuotas` : '', a.cuota ? `Cuota de ${f(a.cuota)}` : '', _dia(a)],
  },
  presto: {
    parte: 'personales', elegir: 'Presté dinero', titulo: 'Lo que prestaste', rotulo: 'Te deben',
    ejemplos: ['"Le presté 200 mil a Camila"', '"Mi primo me debe 50 mil"'],
    detalles: a => [_paraCuando(a.fecha)],
  },
  fondo: {
    parte: 'fondo', elegir: 'Guardar para el fondo', titulo: 'Para tu fondo', rotulo: 'Se guarda en tu fondo',
    ejemplos: ['"Guardé 100 mil en el fondo"', '"50 mil para emergencias"'],
  },
  'fondo-sacar': {
    parte: 'fondo', elegir: 'Sacar del fondo', titulo: 'De tu fondo', rotulo: 'Sale de tu fondo', icono: 'sale', ejemplos: [],
  },
  transferir: {
    parte: 'movimientos', elegir: 'Pasé dinero entre cuentas', titulo: 'Entre tus cuentas', rotulo: 'No es un gasto', icono: 'transferencia',
    ejemplos: ['"Pasé 200 mil de Bancolombia a Nequi"', '"Saqué 100 mil del cajero"'],
  },
  presupuesto: {
    parte: 'presupuesto', elegir: 'Un límite', titulo: 'Tu límite', rotulo: 'Lo máximo al mes',
    ejemplos: ['"Máximo 300 mil en restaurantes"', '"No más de 150 mil en ropa"'],
  },
  metas: {
    parte: 'metas', elegir: 'Una meta', titulo: 'Tu meta', rotulo: 'Quieres juntar',
    ejemplos: ['"Un viaje, 3 millones para diciembre"', '"Quiero una moto de 8 millones"'],
    detalles: a => [_paraCuando(a.fecha)],
  },
  apartados: {
    parte: 'apartados', elegir: 'Una reserva', titulo: 'Tu reserva', rotulo: 'Para tener a tiempo',
    ejemplos: ['"El SOAT, 700 mil para junio"', '"Apartar 300 mil para los regalos"'],
    detalles: a => [_paraCuando(a.fecha)],
  },
  inversion: {
    parte: 'inversion', elegir: 'Una inversión', titulo: 'Tu inversión', rotulo: 'Dinero que crece',
    ejemplos: ['"Un CDT de 2 millones"', '"Invertí 500 mil en acciones"'],
  },
  'pago-fijo': {
    parte: 'fijos', elegir: '¿Qué pagaste?', titulo: 'Tu pago fijo', rotulo: 'Pago fijo que ya tienes',
    ejemplos: ['"Ya pagué la luz, 92 mil con Nequi"', '"Pagué el arriendo ayer"', '"Internet, 120 mil con Bancolombia"'],
    // Uno en dólares o repartido entre cuentas se termina en su hoja.
    formulario: a => ({ accion: 'agenda-marcar-pagado-fijo', datos: { id: a.fijoId, mes: a.mes, fecha: a.fecha, monto: a.monto, actualizarValor: a.actualizarValor, adjuntoId: a.adjuntoId } }),
  },
  abono: {
    parte: 'deudas', elegir: '', titulo: 'Un abono', rotulo: 'Va a tu deuda', ejemplos: [],
  },
});

/** Las respuestas de "¿Dónde va?", en el orden de la app. */
export const DONDE_VA = Object.freeze([
  ['gasto', 'Día a día'], ['fijos', 'Fijos'], ['deudas', 'Deudas'], ['presupuesto', 'Límites'], ['fondo', 'Fondo'],
  ['apartados', 'Reservas'], ['metas', 'Metas'], ['inversion', 'Inversión'], ['ingreso', 'Dinero que entra'], ['presto', 'Me deben'],
  ['transferir', 'Entre tus cuentas'],
]);
