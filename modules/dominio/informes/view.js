/**
 * informes/view.js - la hoja "Tu informe" (ADR 233 D1).
 *
 * El periodo (este mes, el mes pasado, los últimos tres meses, este año o
 * unas fechas), el formato (PDF o Excel), cuánto trae y el botón para
 * descargarlo. Solo HTML: el cableado vive en `informes/index.js`.
 */

import { esc } from '../../infra/utils.js';
import { PERIODOS_INFORME } from './logic.js';

/** Los formatos, en su orden: el PDF primero porque cualquier teléfono lo abre. */
export const FORMATOS_INFORME = Object.freeze([
  ['pdf', 'PDF'],
  ['xlsx', 'Excel'],
]);

/** El texto del botón según el formato. */
export function textoDelBoton(formato) {
  return formato === 'xlsx' ? 'Descargar en Excel' : 'Descargar en PDF';
}

/**
 * Lo que el periodo trae, en una línea: "1 al 18 de diciembre de 2026: 23
 * movimientos." Sin movimientos, dice que igual van las cuentas y las deudas.
 *
 * @param {{ etiqueta: string, movimientos: number } | null} resumen null si las fechas no sirven.
 * @returns {string}
 */
export function textoDelPeriodo(resumen) {
  if (!resumen) return 'Elige desde y hasta qué día: la primera fecha no puede ser después de la segunda ni pasar de hoy.';
  const { etiqueta, movimientos } = resumen;
  if (!movimientos) return `${etiqueta}: sin movimientos. El informe trae tus cuentas y tus deudas.`;
  return `${etiqueta}: ${movimientos} movimiento${movimientos === 1 ? '' : 's'}.`;
}

/**
 * La hoja con su formulario.
 *
 * @param {{ periodo?: string, formato?: string, desde?: string, hasta?: string, hoyISO: string, resumen: { etiqueta: string, movimientos: number } | null }} estado
 * @returns {string}
 */
export function htmlHojaInforme({ periodo = 'mes', formato = 'pdf', desde = '', hasta = '', hoyISO, resumen }) {
  const opciones = PERIODOS_INFORME
    .map(([id, nombre]) => `<option value="${id}"${id === periodo ? ' selected' : ''}>${esc(nombre)}</option>`)
    .join('');
  const fechas = periodo === 'fechas';
  const formatos = FORMATOS_INFORME
    .map(([id, nombre]) => `
          <label class="familia-segmento__op"><input class="sr-only" type="radio" name="formato" value="${id}" data-informe-formato${id === formato ? ' checked' : ''} /><span>${esc(nombre)}</span></label>`)
    .join('');
  return `
    <form class="informe" data-informe-form novalidate>
      <p class="informe__lead">Lo que registraste en Finko, en un archivo para ti o para quien te ayuda con tus cuentas.</p>
      <div class="form-group">
        <label for="informe-periodo" class="label">Periodo</label>
        <select id="informe-periodo" name="periodo" class="input" data-informe-periodo>${opciones}</select>
      </div>
      <div class="informe__fechas" data-informe-fechas${fechas ? '' : ' hidden'}>
        <div class="form-group">
          <label for="informe-desde" class="label">Desde</label>
          <input id="informe-desde" name="desde" class="input" type="date" max="${esc(hoyISO)}" value="${esc(desde)}" data-informe-fecha />
        </div>
        <div class="form-group">
          <label for="informe-hasta" class="label">Hasta</label>
          <input id="informe-hasta" name="hasta" class="input" type="date" max="${esc(hoyISO)}" value="${esc(hasta)}" data-informe-fecha />
        </div>
      </div>
      <fieldset class="form-group informe__formato">
        <legend class="label">Formato</legend>
        <div class="familia-segmento informe__formatos">${formatos}
        </div>
      </fieldset>
      <p class="informe__cuenta" data-informe-cuenta aria-live="polite">${esc(textoDelPeriodo(resumen))}</p>
      <ul class="informe__trae" role="list">
        <li>Resumen con lo que entró, lo que salió y tus gastos por categoría</li>
        <li>Movimientos, gastos e ingresos con sus totales</li>
        <li>Tus cuentas y tus deudas</li>
      </ul>
      <p class="form-hint">No es un extracto bancario: solo trae lo que registraste.</p>
      <div class="modal__footer modal__footer--principal">
        <button type="button" class="btn btn-ghost" data-action="modal-close">Cancelar</button>
        <button type="submit" class="btn btn-primary" data-informe-descargar>${esc(textoDelBoton(formato))}</button>
      </div>
    </form>`;
}
