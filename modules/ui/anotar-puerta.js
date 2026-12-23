/**
 * anotar-puerta.js - las entradas de "¿Qué anotamos?" (ADR 275). En el
 * celular, registrar, contar un gasto, leer una factura y pegar un mensaje
 * abren la misma pantalla; en el computador siguen sus hojas de siempre.
 *
 * La pantalla (`ui/anotar.js`) se carga cuando el navegador está libre o al
 * primer toque: abrir Finko no la espera.
 */

import { accionRegistrada, registrarAccion } from './actions.js';
import { filtroDeLente } from '../dominio/compromisos/view.js';
import { initBarraEnHojas } from './barra-en-hoja.js';
import { cerrarModal } from './modales.js';

const _esMovil = () => window.matchMedia?.('(max-width: 1023.98px)').matches === true;

/** La parte que se está viendo. Fijos y Deudas comparten sección. */
function _lugar() {
  const seccion = document.querySelector('.section.active')?.id.replace('sec-', '') ?? '';
  return seccion === 'compromisos' ? { fijo: 'fijos', deuda: 'deudas' }[filtroDeLente()] ?? '' : seccion;
}

/** Lo que se estaba viendo en el detalle desde donde se tocó el +. */
function _elegidoEn(hoja) {
  const id = hoja?.dataset.elegido;
  if (!id) return null;
  return hoja.id === 'modal-fijo' ? { lugar: 'fijos', elegido: { tipo: 'pago-fijo', id } } : { lugar: 'deudas', elegido: { tipo: 'abono', id } };
}

/** Cada acción y con qué abre la pantalla; null la deja como siempre. */
const PUERTAS = {
  'registrar-abrir-hoja': () => ({}),
  // El + pregunta lo de la sección donde está (ADR 293): en Inicio, un apunte rápido; en las que no tienen lo suyo, "¿Qué anotamos?".
  'registrar-segun-seccion': (el) => {
    const hoja = el?.closest?.('.modal-overlay');
    if (hoja) cerrarModal(hoja);
    return _elegidoEn(hoja) ?? (_lugar() === 'dash' ? { rapido: true } : { lugar: _lugar() });
  },
  'gasto-elegir-forma': () => (_lugar() === 'gast' ? { lugar: 'gast' } : { tipo: 'gasto' }),
  // Deudas sigue con su propia hoja para contar.
  'dictar-abrir': el => (el?.dataset?.contexto === 'ingreso' ? { tipo: 'ingreso' } : null),
  // Sin ingresos todavía, "¿Te entró dinero una sola vez?" lleva a lo mismo que el +.
  'nuevo-ingreso-puntual': el => (el?.closest?.('.ingresos-vacio') ? { tipo: 'ingreso' } : null),
  'escanear-abrir': () => ({ tipo: 'gasto', hoja: 'archivo' }),
  'mensaje-abrir': () => ({ pegar: true }),
  'mensaje-compartido': el => ({ mensaje: el?.dataset?.texto ?? '' }),
  // Fijos (ADR 277): leer la factura de uno, pagar uno que ya existe y agregar uno nuevo.
  'fijo-anotar': ({ dataset: { como, id } }) => ({ tipo: 'pago-fijo', hoja: como === 'foto' ? 'archivo' : '', fijoId: id ?? '' }),
  'comp-elegir-tipo-nuevo': () => (filtroDeLente() === 'fijo' ? { lugar: 'fijos' } : null),
  'comp-elegir-tipo-nuevo-ir': el => (el?.dataset?.tipo === 'fijo' ? { tipo: 'fijos' } : null),
  'fijo-agregar': el => ({ tipo: 'fijos', texto: el.dataset.nombre ?? '' }),
  'registrar-volver': (el) => {
    const hoja = el?.closest?.('.modal-overlay');
    if (hoja) cerrarModal(hoja);
    return {};
  },
};

/** Se llama una vez desde bootstrap.js, con las acciones de los dominios ya registradas. */
export function initAnotar() {
  if (!document.getElementById('modal-anotar')) return;
  initBarraEnHojas(_esMovil);
  const cargar = () => import('./anotar.js');
  for (const [accion, con] of Object.entries(PUERTAS)) {
    const deSiempre = accionRegistrada(accion);
    registrarAccion(accion, async (el, e) => {
      const opciones = _esMovil() ? con(el) : null;
      if (opciones) (await cargar()).abrirAnotar(opciones);
      else deSiempre?.(el, e);
    });
  }
  if (_esMovil()) (globalThis.requestIdleCallback ?? (fn => setTimeout(fn, 1500)))(() => cargar().catch(() => {}));
}
