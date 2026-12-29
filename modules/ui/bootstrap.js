/**
 * bootstrap.js - entry point de la aplicación.
 *
 * Orden de inicialización (no cambiar sin revisar dependencias):
 * 1. loadData()        - hidrata S desde localStorage antes de cualquier render.
 * 1b. initFlushOnHide() - flush inmediato de save() si la pestaña se oculta/cierra.
 * 1c. capturarEnlaceDeAcceso() - guarda la sesión que trae el enlace del correo de
 *                          la nube (NUBE.1) y limpia el hash antes del router.
 * 2. initAcciones()    - registra delegación data-action en document.
 * 3. aplicarDetalle() - en un equipo limitado, el diseño sencillo (ADR 313).
 *    initShell()     - aplica tema guardado.
 * 3b. initBloqueGastos() e initBloqueAhorro() - inyectan la franja de lentes
 *                          del bloque Gastos y la fila de chips del bloque
 *                          Ahorro, que markActiveNav necesita en el DOM desde
 *                          la primera pasada del router.
 * 4. initRouter()    - activa la sección del hash actual y escucha hashchange.
 * 4b. initVolver()   - en móvil, volver al origen real y recuperar el scroll
 *                      (ADR 098), y a Inicio tras 30 minutos fuera (ADR 226
 *                      D2). Detrás del router: su hashchange corre con la
 *                      sección ya visible.
 * 5. initOnboarding()      - wizard si es primera vez, no-op si ya completó.
 * 5b. initPerfiles() o initBloqueoAcceso() - con niños, "¿Quién usa Finko?"
 *                            (APR.3a); si no, el candado de acceso (CFG.5a) si
 *                            el usuario activó PIN. Va antes del gate legal:
 *                            mientras esté cerrado, ese gate y las novedades
 *                            esperan.
 * 6. renderAll()     - pinta el estado inicial en el DOM.
 * 6b. initAceptacionLegal()- gate de re-aceptación si el usuario existente
 *                            quedó con una versión legal vieja (LEG.2).
 * 6c. revisarDebitosAutomaticos() - hoja de pagos automáticos vencidos (PA.1a).
 *                            Va detrás de todos los gates y no escribe nada.
 */

import { loadData, initFlushOnHide } from '../core/storage.js';
import { abrirVueltaDeArranque } from '../infra/misma-vuelta.js';
import { capturarEnlaceDeAcceso } from '../infra/nube.js';
import { S, EventBus } from '../core/state.js';
import { aplicarDetalle } from '../infra/equipo.js';
import { initShell, ponerTemaDeLlegada, markActiveNav, initSidebarCollapse, apartarDegradados } from './shell.js';
import { initFranja } from './franja.js';
import { initRouter } from '../infra/router.js';
import { initAcciones } from './actions.js';
import { initOnboarding } from './onboarding.js';
import { initAceptacionLegal, faltaAceptarLegal } from './aceptacion-legal.js';
import { initBloqueoAcceso, faltaDesbloquear } from './bloqueo-acceso.js';
import { initPerfiles } from './quien-usa.js';
import { renderAll, updSaludo } from '../infra/render.js';
import { vigilarCambioDeMes } from '../infra/mes-bloque.js';
import { verificarYNotificar, initInsignia } from '../infra/notificaciones.js';
import { tomarAccionDeArranque, ejecutarAccionDeArranque } from './accion-arranque.js';
import { precalentarAnalisis } from '../dominio/analisis/view.js';
import { precalentarMovimientos } from '../dominio/movimientos/view.js';
import { initTesoreria } from '../dominio/tesoreria/index.js';
import { initGastos } from '../dominio/gastos/index.js';
import { initDocumentos } from '../dominio/documentos/index.js';
import { initInformes } from '../dominio/informes/index.js';
import { initMetas } from '../dominio/metas/index.js';
import { initApartados } from '../dominio/apartados/index.js';
import { initAhorro } from '../dominio/ahorro/index.js';
import { initInversiones } from '../dominio/inversiones/index.js';
import { initCompromisos } from '../dominio/compromisos/index.js';
import { actualizarIndicadores } from '../infra/indicadores.js';
import { initResumen } from '../dominio/resumen/index.js';
import { initMovimientos } from '../dominio/movimientos/index.js';
import { initAgenda, revisarDebitosAutomaticos } from '../dominio/agenda/index.js';
import { initPersonales } from '../dominio/personales/index.js';
import { initPresupuesto } from '../dominio/presupuesto/index.js';
import { initAnalisis } from '../dominio/analisis/index.js';
import { initConfig } from '../dominio/config/index.js';
import { initImport } from '../dominio/import/index.js';
import { initLogros } from '../dominio/logros/index.js';
import { initAprende } from '../dominio/aprende/index.js';
import { initNino } from '../dominio/nino/index.js';
import { initMenuMas, precalentarMas } from './menu-mas.js';
import { initBuscar } from './buscar.js';
import { initCopia } from './copia.js';
import { despertarOverlaysEnIdle } from './modales.js';
import { initBloqueGastos } from './bloque-gastos.js';
import { initBloqueAhorro } from './bloque-ahorro.js';
import { initPiezas } from './piezas.js';
import { initVolver } from './volver.js';
import { initDetalleFila } from './detalle-fila.js';
import { initAtencionHoy } from './atencion-hoy.js';
import { vigilarCifras } from '../infra/cifra-que-cabe.js';
import { vigilarEnvios } from './toque.js';
import { initPorCompletar } from './por-completar.js';
import { initPrimerosPasos } from './primeros-pasos.js';
import { initRegreso, saludarAlVolver } from './regreso.js';
import { initSemana } from './semana.js';
import { initInicioPlan } from './inicio-plan.js';
import { initHojaPerfil } from './hoja-perfil.js';
import { initCompartirFinko } from './compartir-finko.js';
import { initOrientacion } from './orientacion.js';
import { initTeclado } from './teclado.js';
import { initTecladoFlotante } from './teclado-flotante.js';
import { initSinZoom } from './sin-zoom.js';
import { initHojas } from './hojas.js';
import { initCapturaTelefono } from './captura-telefono.js';
import { initMiniHojas } from './mini-hoja.js';
import { initMiles } from './miles.js';
import { initTelefonoAdulto } from './telefono-adulto.js';
import { initRegistrar } from './registrar.js';
import { initAnotar } from './anotar-puerta.js';
import { initFacturaSellada } from './factura-sellada.js';
import { initReciboGasto } from './recibo-gasto.js';
import { initReciboFijo } from './recibo-fijo.js';
import { initReciboDeuda } from './recibo-deuda.js';
import { initReciboLimite } from './recibo-limite.js';
import { initInstallPrompt } from './install-prompt.js';
import { initSwAviso } from './sw-aviso.js';
import { mostrarNovedadesSiHay } from './novedades.js';
import { initCelebraciones } from './celebraciones.js';

loadData();
abrirVueltaDeArranque();
initFlushOnHide();
// El enlace del correo de acceso (NUBE.1) trae la sesión en el hash: se
// guarda y se limpia antes de que el router lo lea como una ruta.
capturarEnlaceDeAcceso();
// ADR 144 D4: el acceso directo del ícono trae `?accion=`. Se lee y se borra de
// la dirección ya, para que recargar no lo repita; se ejecuta tras los gates.
const _accionDeArranque = tomarAccionDeArranque();
initAcciones();

// Dominios: registran sus acciones antes de que el usuario pueda interactuar.
initTesoreria();
initGastos();
initDocumentos();
initInformes();
initMetas();
initApartados();
initAhorro();
initInversiones();
initCompromisos();
initResumen();
initMovimientos();
initAgenda();
initPersonales();
initPresupuesto();
initAnalisis();
initConfig();
initImport();
initAprende();
initNino();
// IND.1 (ADR 224): el dólar y los demás valores que cambian, una vez al día y
// sin frenar el arranque; al volver la conexión, otra vez (si toca).
// Lo que llegó se avisa: Ajustes ya pintado con lo de ayer se repinta.
const _indicadoresAlDia = () => actualizarIndicadores().then(() => EventBus.emit('indicadores:actualizados'));
setTimeout(_indicadoresAlDia, 0);
window.addEventListener('online', _indicadoresAlDia);

aplicarDetalle();
if (!S.onboarded) ponerTemaDeLlegada();
initShell();
initFranja();
initSidebarCollapse();
// La franja de lentes del bloque Gastos (ADR 069) se inyecta ANTES del
// router: markActiveNav corre en la primera pasada de initRouter y necesita
// las pestañas ya en el DOM para marcar la activa.
initBloqueGastos();
initBloqueAhorro();
initPiezas(); // ADR 230 D12: despues de inyectar las pestanas de Ahorro
initRouter(markActiveNav);
// ADR 098 D1-D2: el volver de móvil (origen real y scroll recuperado). Va
// detrás del router para que su `hashchange` corra con la sección ya visible.
initVolver();
initDetalleFila();
// TEL.1b (ADR 199 D9): las cifras grandes caben con su ojo.
vigilarCifras();
// TEL.1c (ADR 199 D15): Guardar, Crear y Pagar no anotan dos veces.
vigilarEnvios();
// ADR 115 (MV2.5): con el teclado abierto, la hoja se apoya encima y su pie
// con "Guardar" queda a la vista.
initTeclado();
initTecladoFlotante();
// ADR 249: la pantalla no se agranda con los dedos (pellizco de Safari).
initSinZoom();
// ADR 118 (RN8): toda hoja se cierra también deslizándola y con el atrás del
// sistema en Android.
initHojas();
// ADR 142 D2 y D4 (FORM.2c): mover dinero en dos etapas con el teclado de
// Finko, y los controles de Finko en vez de los del sistema.
initCapturaTelefono();
initMiniHojas();
// ADR 120 (R16): los campos de dinero muestran el separador de miles
// mientras se escribe y llegan como dígitos a su formulario.
initMiles();
// ADR 099 D1: "Atención hoy" de móvil en una lista, con su hoja. ADR 149 D2:
// también pinta "Novedades", en los dos anchos.
initAtencionHoy();
// ADR 149 D3: "Por completar" de Inicio, en los dos anchos.
initPorCompletar();
// ADR 271 D5: lo que Inicio muestra mientras no hay casi nada anotado.
initPrimerosPasos();
// REG.1 (ADR 268): "Qué bueno verte", para quien vuelve tras varios días.
initRegreso();
initSemana();
initInicioPlan();
// ADR 099 D6: el avatar de Inicio en móvil abre la hoja de perfil.
initHojaPerfil();
// ADR 226 D4: "Comparte Finko", en Ajustes y en la hoja de perfil.
initCompartirFinko();
initOrientacion();
// ADR 100 D5: "Este teléfono es de un adulto" desde la app del niño.
initTelefonoAdulto();
initOnboarding();
// APR.3a (ADR 093 D1): con niños en el dispositivo, Finko abre en "¿Quién usa
// Finko?" y el adulto da su PIN ahí; sin niños, el candado de siempre.
if (!initPerfiles()) initBloqueoAcceso();
initMenuMas();
initBuscar();
initCopia();
initRegistrar();
initAnotar();
initReciboGasto();
initFacturaSellada();
initReciboFijo();
initReciboDeuda();
initReciboLimite();
initInstallPrompt();
renderAll();
// MES.1 (ADR 235 D3): la app que vuelve a la vista en otro mes se repinta
// sola, sin esperar a que la persona toque algo.
vigilarCambioDeMes(renderAll);
// El saludo de Inicio va con la hora: quien vuelve en la mañana no lee "Buenas noches".
document.addEventListener('visibilitychange', () => { if (!document.hidden) updSaludo(); });
// ADR 127 D9: la foto de los logros se toma antes de que initLogros evalúe,
// para que el logro que se gana al abrir la app también se celebre.
initCelebraciones();
initLogros();
initSwAviso();
// Gates que van DETRÁS del candado (CFG.5a): dos overlays bloqueantes a la vez
// se pelean el foco y el opaco del candado taparía al de aceptación legal, así
// que si hay PIN pendiente esperan a que se abra.
// Si el gate de aceptación legal queda abierto (usuario existente con versión
// vieja), las novedades esperan: aceptacion-legal.js las dispara al aceptar.
function _gatesTrasCandado() {
  initAceptacionLegal();
  // ADR 144 D4: lo que pidió el acceso directo va antes que las novedades y la
  // hoja de débitos: es lo que la persona vino a hacer. Esas dos esperan a la
  // próxima apertura (la hoja de débitos se salta sola con un modal abierto).
  if (faltaAceptarLegal()) {
    if (_accionDeArranque) {
      // `legal:aceptado` sale antes de que el gate se cierre y abra las
      // novedades: la acción espera un tick y no se apila sobre otro modal.
      const _alAceptar = () => {
        EventBus.off('legal:aceptado', _alAceptar);
        setTimeout(() => {
          if (document.querySelector('.modal-overlay[data-open]')) return;
          ejecutarAccionDeArranque(_accionDeArranque);
        }, 0);
      };
      EventBus.on('legal:aceptado', _alAceptar);
    }
  } else if (!ejecutarAccionDeArranque(_accionDeArranque)) {
    mostrarNovedadesSiHay();
  }
  // ADR 337: quien vuelve encuentra primero el saludo; con otra ventana
  // abierta no sale, y la de los débitos espera a la próxima apertura.
  saludarAlVolver();
  // PA.1a (ADR 052 D1): el catch-up de pagos automáticos va al final de la
  // cadena y no escribe nada: solo abre la hoja de confirmación si hay débitos
  // vencidos. Si alguno de los gates de arriba dejó su overlay abierto, la hoja
  // se salta sola esta apertura (no se apilan dos diálogos modales).
  revisarDebitosAutomaticos();
}

if (faltaDesbloquear()) {
  const _alDesbloquear = () => {
    EventBus.off('bloqueo:abierto', _alDesbloquear);
    _gatesTrasCandado();
  };
  EventBus.on('bloqueo:abierto', _alDesbloquear);
} else {
  _gatesTrasCandado();
}

// CFG.3a (ADR 066): recolectar los avisos del día con el motor único y mostrar
// una notificación si el usuario optó-in y hay algo grave. Se ejecuta después
// del primer render para no bloquear el arranque.
verificarYNotificar();
// ADR 144 D2: el número del ícono de la app instalada, al día con los avisos.
initInsignia();

// PERF.7c: precalienta en idle el bundle memoizado de Análisis y el
// historial completo de Movimientos, para que la primera navegación a esas
// secciones caiga en caché en vez de pagar el cómputo frío. Fallback
// `setTimeout` para navegadores sin `requestIdleCallback` (ej. Safari).
const _idleWarmUp = typeof window.requestIdleCallback === 'function'
  ? window.requestIdleCallback
  : (fn) => setTimeout(fn, 1);
// MV2.28: cada precalentado en su propio turno de idle, para que entre los
// tres no armen una sola tarea larga.
_idleWarmUp(precalentarAnalisis);
_idleWarmUp(precalentarMovimientos);
_idleWarmUp(precalentarMas);
// PERF.16: los overlays cerrados no se maquetan en el arranque; las hojas más
// usadas se despiertan después, para que su primera apertura no lo pague.
_idleWarmUp(() => despertarOverlaysEnIdle(_idleWarmUp));
_idleWarmUp(apartarDegradados);
