/**
 * infra/privacidad.js - el ojo de ocultar montos, uno por sección (OJO.1,
 * [ADR 166](../../docs/DECISIONS/166-un-ojo-por-seccion.md)).
 *
 * Hasta OJO.1 un solo flag (`S.config.ocultarSaldo`) tapaba los montos de
 * toda la app: ocultar el saldo en Inicio tapaba también Gastos, Mis cuentas
 * y el resto. Ahora cada sección guarda el suyo en `S.config.ocultarPorSeccion`
 * (clave: el id de la sección en la URL, `gast`, `tesoreria`, `dash`...). Una
 * sección que todavía no tiene el suyo sigue lo que decía el flag de antes,
 * así nadie que tenía todo oculto lo ve aparecer al actualizar.
 *
 * Una pieza que pertenece a una sección pide su clave; una hoja o un
 * formulario que se abre desde cualquier lado (el detalle de un gasto, el
 * registro) sigue a la sección que está a la vista.
 */

import { S } from '../core/state.js';
import { seccionDelHash } from './router.js';

/** Inicio responde a `#dash` y a la URL vacía. */
const _ALIAS = Object.freeze({ '': 'dash', inicio: 'dash' });

/**
 * La sección a la vista, por su id en la URL (`#gast` → `gast`).
 * @returns {string}
 */
export function seccionVisible() {
  const h = String(globalThis.location?.hash ?? '').slice(1).split(/[/?]/)[0];
  // GAS.13d (ADR 188 D4): `#fijos` y `#deudas` son lentes de `compromisos`,
  // pero cada pestaña tiene su ojo.
  if (Object.hasOwn(_PADRE, h)) return h;
  return _ALIAS[h] ?? seccionDelHash(h);
}

/**
 * GAS.13d (ADR 188 D4, un ojo por pestaña): Fijos y Deudas guardan el suyo;
 * sin él siguen lo que decía el de Por pagar (`compromisos`), y sin ese, el
 * flag de antes. Más empieza como Mis cuentas, que es la cifra que muestra.
 */
const _PADRE = Object.freeze({ fijos: 'compromisos', deudas: 'compromisos', mas: 'tesoreria' });

/**
 * La clave del ojo de Por pagar a la vista: la pestaña (`fijos`, `deudas`) o,
 * en escritorio (`#compromisos`), la sección entera.
 * @returns {'fijos'|'deudas'|'compromisos'}
 */
export function ojoDePorPagar() {
  const h = String(globalThis.location?.hash ?? '').slice(1).split(/[/?]/)[0];
  return Object.hasOwn(_PADRE, h) ? h : 'compromisos';
}

/**
 * ¿Los montos de esta sección van tapados?
 * @param {string} [seccion] - id de la sección; sin él, la que está a la vista.
 * @param {{ ocultarPorSeccion?: Record<string, boolean>, ocultarSaldo?: boolean } | undefined} [config]
 * @returns {boolean}
 */
export function montosOcultos(seccion = seccionVisible(), config = S.config) {
  const propio = config?.ocultarPorSeccion;
  if (propio && Object.hasOwn(propio, seccion)) return propio[seccion] === true;
  const padre = _PADRE[seccion];
  if (padre && propio && Object.hasOwn(propio, padre)) return propio[padre] === true;
  return config?.ocultarSaldo === true;
}

/**
 * El ojo que va junto a la cifra que tapa (ADR 335), con la clase `ojo-cifra`. Es el mismo control que el de los encabezados de las demás
 * secciones (`bloque-saldo-visibilidad`, ADR 166), que tapa la sección donde
 * está; `sincronizarBloqueGastos()` (ui) lo mantiene al día.
 *
 * @param {boolean} oculto
 * @param {string} [clase]
 * @returns {string} HTML.
 */
export function htmlOjoTarjeta(oculto, clase = '') {
  return `
      <button class="tarjeta-ojo${clase ? ` ${clase}` : ''}" type="button"
              data-action="bloque-saldo-visibilidad" aria-pressed="${oculto}"
              aria-label="${oculto ? 'Mostrar tus saldos' : 'Ocultar tus saldos'}">
        <svg class="icon" aria-hidden="true"><use href="#i-eye${oculto ? '-off' : ''}"/></svg>
      </button>`;
}

/**
 * El ojo de una sección: tapa o destapa sus montos y nada más. Devuelve el
 * estado nuevo. Quien llama guarda y repinta.
 * @param {string} [seccion]
 * @returns {boolean}
 */
export function alternarMontosOcultos(seccion = seccionVisible()) {
  const nuevo = !montosOcultos(seccion);
  S.config.ocultarPorSeccion = { ...(S.config.ocultarPorSeccion ?? {}), [seccion]: nuevo };
  return nuevo;
}

/**
 * Repinta después de tocar un ojo que va dentro de lo que se repinta (junto a
 * la cifra, ADR 335) y devuelve el foco al ojo nuevo: sin esto, quien usa
 * teclado o lector de pantalla volvería al principio.
 * @param {Element | null | undefined} ojo
 * @param {() => void} pintar
 */
export function repintarConElOjo(ojo, pintar) {
  const seccion = ojo?.closest?.('.section');
  const clase = [...(ojo?.classList ?? [])].find(c => /ojo/.test(c));
  pintar();
  if (seccion && clase && !ojo.isConnected) seccion.querySelector(`.${clase}`)?.focus({ preventScroll: true });
}
