/**
 * misma-vuelta.js - una cuenta de dinero se hace una sola vez por pintada (PERF.22, ADR 379).
 *
 * Al pintar Inicio, unas diez piezas preguntan lo mismo: qué pagos faltan este mes.
 * Cada una recorría todos los fijos, las deudas y los gastos. Mientras dura una
 * pintada los datos no cambian, así que la primera respuesta sirve para las demás.
 *
 * Lo guardado vive solo ese rato: se borra al terminar la pintada y con cada
 * `state:change`. Fuera de una pintada no se guarda nada y todo se calcula como
 * siempre, así que una cifra nunca puede quedar vieja.
 */

import { EventBus } from '../core/state.js';

let _abiertas = 0;
/** @type {Map<Function, { clave: unknown[], valor: unknown }[]>} */
const _guardado = new Map();

EventBus.on('state:change', () => _guardado.clear());

const _cerrar = () => {
  _abiertas -= 1;
  if (_abiertas === 0) _guardado.clear();
};

/**
 * Corre `fn` como una sola pintada.
 * @template T
 * @param {() => T} fn
 * @returns {T}
 */
export function enLaMismaVuelta(fn) {
  _abiertas += 1;
  try {
    return fn();
  } finally {
    _cerrar();
  }
}

/** Como `enLaMismaVuelta()`, para el arranque: dura lo que tarda el código que corre ahora. */
export function abrirVueltaDeArranque() {
  _abiertas += 1;
  queueMicrotask(_cerrar);
}

/**
 * Envuelve una cuenta pura para que se haga una vez por pintada.
 *
 * @template {(...args: any[]) => any} F
 * @param {F} fn
 * @param {(valor: ReturnType<F>) => ReturnType<F>} copiar - cada quien recibe su copia: si la ordena, no toca la de los demás.
 * @param {(...args: Parameters<F>) => unknown[]} [clave] - lo que decide el resultado; por defecto, los argumentos.
 * @returns {F}
 */
export function unaPorVuelta(fn, copiar, clave = (...args) => args) {
  return (...args) => {
    if (!_abiertas) return fn(...args);
    const suya = clave(...args);
    const hechas = _guardado.get(fn) ?? [];
    let hecha = hechas.find((h) => h.clave.length === suya.length && h.clave.every((v, i) => v === suya[i]));
    if (!hecha) {
      hecha = { clave: suya, valor: fn(...args) };
      hechas.push(hecha);
      _guardado.set(fn, hechas);
    }
    return copiar(hecha.valor);
  };
}
