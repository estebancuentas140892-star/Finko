/**
 * lo-dicho.js - una frase, leída con lo que la persona tiene en Finko: sus
 * cuentas, sus pagos fijos, sus deudas y quién le debe. La usan "¿Qué
 * anotamos?" y "Apunte rápido", para que entiendan lo mismo (ADR 293).
 */

import { S } from '../core/state.js';
import { hoy } from '../infra/utils.js';
import { vehiculoQueUsa } from '../infra/vehiculo.js';
import { entender } from '../dominio/documentos/entender.js';
import { tarjetasConCupo } from '../dominio/documentos/index.js';
import * as datos from './anotar-datos.js';
import { fijosPagables } from './anotar-fijo.js';
import { destinosAbono } from './registrar.js';

/**
 * @param {string} texto
 * @param {{ tipo?: string, firme?: boolean, enFijos?: boolean, sinSuponer?: boolean }} [como]
 *   `sinSuponer`: si no se dijo la cuenta, se pregunta en vez de poner la de siempre.
 */
export function leerFrase(texto, { sinSuponer = false, ...como } = {}) {
  const cuentas = datos.activas(S.cuentas);
  return entender({
    texto, ...como, hoy: hoy(), cuentas, tarjetas: tarjetasConCupo(), fijos: fijosPagables(hoy()), deudas: destinosAbono(S.compromisos), personales: S.personales ?? [],
    cuentaDeSiempre: sinSuponer ? undefined : categoria => datos.cuentaDeSiempre(cuentas, S.gastos, categoria),
    categoriaDeSiempre: nombre => datos.categoriaDeSiempre(S.gastos, nombre),
    vehiculo: vehiculoQueUsa(S.gastos),
    categoriaDelLugar: lugar => datos.categoriaDeSiempre(S.gastos, lugar),
  });
}

/** ¿Lo oído no da para anotar nada? Un nombre corto sin valor sí da: se pregunta cuánto fue. */
export const noSeEntendio = a => ['gasto', 'ingreso'].includes(a?.tipo) && !(a.monto > 0) && (!a.nombre || a.nombre.split(' ').length > 3);

const _FALLOS = {
  'no-entendio': ['Finko no entendió', 'Esto fue lo que oyó. Dilo otra vez o corrígelo en la caja. Prueba así: "Almuerzo, 22 mil con Nequi".'],
  'no-speech': ['Finko no oyó nada', 'Acércate un poco al celular o busca un lugar con menos ruido.'],
  'not-allowed': ['Finko no puede oírte', 'Tu celular no le dio permiso al micrófono. Actívalo en los ajustes del celular o escríbelo aquí.'],
  'service-not-allowed': ['Finko no puede oírte', 'Tu celular no dejó usar el micrófono aquí. Escríbelo o usa el micrófono del teclado.'],
  'audio-capture': ['Finko no puede oírte', 'No encontró un micrófono. Escríbelo aquí.'],
  network: ['Hace falta internet', 'Para oírte, tu celular necesita internet. Escríbelo o usa el micrófono del teclado.'],
  'voz-negada': ['Finko no puede oírte', 'Cierra Finko y ábrelo otra vez. Mientras tanto, escríbelo aquí.'],
};
/** Por qué no se pudo oír o entender: título y qué hacer. @returns {[string, string]} */
export const queFalloAlOir = fallo => _FALLOS[fallo] ?? _FALLOS['no-speech'];
