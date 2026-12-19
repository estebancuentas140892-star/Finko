/**
 * tesoreria/index.js - API publica del dominio de tesoreria.
 *
 * El dominio esta dividido en 3 subsistemas, cada uno con su logica pura
 * (logic/), su vista (views/) y sus handlers (acciones/):
 *   - cuentas      -> cuentas bancarias, cuota de manejo, GMF, bank picker
 *   - ingresos     -> ingresos recurrentes y puntuales, nudge de proximo cobro
 *   - distribucion -> asistente "Distribuir mi ingreso" (pasos, aplicar, deshacer)
 *
 * Este archivo solo coordina: registra los handlers de cada subsistema,
 * inyecta el formulario del modal, se suscribe al EventBus y hace el primer
 * render. Sin calculos ni HTML aqui.
 */

import { S, EventBus } from '../../core/state.js';
import { renderSmart, registrarRender, updSaldo, programarRender } from '../../infra/render.js';
import { renderBannerProposito } from '../../ui/proposito.js';
import { initAccionesCuentas, inyectarFormCuenta } from './acciones/cuentas.js';
import { initAccionesIngresos } from './acciones/ingresos.js';
import { initAccionesDistribucion, abrirAsistenteDistribucion } from './acciones/distribucion.js';
import { initAccionesTransferencias } from './acciones/transferencias.js';
import { renderTesoreria, renderNudgeDistribucionInicio } from './view.js';

/**
 * Render reactivo del dominio (seccion + nudge del dashboard), con identidad
 * estable para el coalescer de PERF.6: 7 secciones observadas y varias de ellas
 * se emiten dentro de una misma accion del usuario.
 */
function _renderReactivo() {
  renderBannerProposito('tesoreria', _tieneDatosTesoreria());
  renderSmart(renderTesoreria, 'tesoreria');
  renderSmart(renderNudgeDistribucionInicio, 'dash');
}

/**
 * Inicializa el dominio de tesoreria.
 * Registra acciones, inyecta el form, suscribe al EventBus y hace el primer render.
 */
export function initTesoreria() {
  initAccionesCuentas();
  initAccionesIngresos();
  initAccionesDistribucion();
  initAccionesTransferencias();

  inyectarFormCuenta();

  EventBus.on('state:change', ({ section }) => {
    if (
      section === 'cuentas'    ||
      section === 'tesoreria'  ||
      section === 'compromisos' ||
      section === 'ingresos'   ||
      section === 'ingresosPuntuales' ||
      section === 'ahorro'     ||
      section === 'inversiones'
    ) {
      // Los renders se agendan (PERF.6): una distribución del ingreso emite 5
      // de estas 7 secciones en el mismo tick. `updSaldo()` sigue directo: es
      // O(cuentas), no barre historial, y es el que anima el hero.
      programarRender(_renderReactivo);
      updSaldo();
    }
  });

  // Re-render al navegar a #tesoreria o #dash - sin esto la sección aparece
  // vacía cuando el usuario llega navegando desde otra (no hay state:change
  // que la dispare).
  window.addEventListener('hashchange', () => {
    renderBannerProposito('tesoreria', _tieneDatosTesoreria());
    renderSmart(renderTesoreria, 'tesoreria');
    renderSmart(renderNudgeDistribucionInicio, 'dash');
  });

  // ORI.1c (ADR 215 D1): bajo 1024px Mis cuentas vacía tiene otro vacío; al
  // cruzar el ancho se vuelve a pintar (patrón de Límites, ADR 132 D8).
  window.matchMedia?.('(max-width: 1023.98px)').addEventListener?.('change', () => {
    renderSmart(renderTesoreria, 'tesoreria');
  });

  // Para que renderAll() (bootstrap) también pinte el nudge de Inicio.
  registrarRender(() => renderSmart(renderNudgeDistribucionInicio, 'dash'));
  // El ojo del encabezado en el teléfono (`bloque-saldo-visibilidad`, ADR 166)
  // tapa la sección y repinta con renderAll(): sin esto el ojo se encendía y
  // los saldos de Mis cuentas seguían a la vista. Igual que en Límites.
  registrarRender(() => renderSmart(renderTesoreria, 'tesoreria'));

  // ADR 021 (recordatorio de día de ingreso) y el nudge de Inicio (CAL.1) piden
  // abrir el asistente. Puede llegar desde otra sección: se navega primero y el
  // panel se abre tras el re-render del hashchange (por eso el setTimeout, que
  // además fija el monto ya renderizado).
  //
  // ADR 110 D1 (MV2.19a): bajo 1024px no se navega. El asistente se arma solo
  // con S, así que se abre sobre la pantalla en que estás y cerrar te deja ahí.
  EventBus.on('distribuir:abrir', () => {
    if (!_enMovil() && (location.hash.slice(1) || 'dash') !== 'tesoreria') {
      location.hash = '#tesoreria';
    }
    setTimeout(() => abrirAsistenteDistribucion(), 0);
  });

  // Render inicial si ya estamos en #tesoreria o #dash al cargar.
  renderBannerProposito('tesoreria', _tieneDatosTesoreria());
  renderSmart(renderTesoreria, 'tesoreria');
  renderSmart(renderNudgeDistribucionInicio, 'dash');
}

/** Bajo el corte de escritorio de la app (1024px), el mismo de `infra/render.js`. */
function _enMovil() {
  return window.matchMedia?.('(max-width: 1023.98px)').matches === true;
}

/** true si ya hay alguna cuenta o algún ingreso registrado. */
function _tieneDatosTesoreria() {
  return (S.cuentas ?? []).length > 0 || (S.ingresos ?? []).length > 0;
}
