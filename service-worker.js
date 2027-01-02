/**
 * service-worker.js - PWA offline-first para Finko.
 *
 * Estrategia: Cache First.
 *   install  → precachea CORE_ASSETS; OPTIONAL_ASSETS se cachean sin bloquear.
 *              Lo que no cambió se copia del caché anterior, sin red (PERF.18).
 *   activate → deja el caché de la versión anterior y borra los demás.
 *   fetch    → sirve desde cache; si no está, va a red y actualiza cache.
 *
 * Este archivo lista los módulos sueltos. Al publicar, `scripts/publicar.js` los
 * cambia en la copia de `dist/` por los dos archivos juntos (ADR 294).
 *
 * ⚠️  Bumpear CACHE_NAME cada vez que cambien assets en producción,
 *     o los usuarios seguirán viendo la versión vieja.
 */

const CACHE_NAME = 'finko-v1203';

// ── Qué cambió entre versiones (PERF.18) ──────────────────────────────────
// `huellas.js` trae `self.HUELLAS`: ruta → huella del contenido. Cada caché
// guarda la suya en HUELLAS_CLAVE, y la versión siguiente las compara.
importScripts('./huellas.js');
const HUELLAS_CLAVE = './__huellas';

// ── El lector de documentos (ADR 228 D5) ──────────────────────────────────
// Tesseract.js, su núcleo, el idioma, pdf.js y jsQR pesan unos 4 MB (más el
// PDF): no se precachean, porque frenarían la instalación de quien nunca
// escanea. Se guardan en un caché propio la primera vez que se piden, y ese
// caché no se borra al cambiar de versión (no empieza por `finko-`): una
// actualización de Finko no obliga a bajarlos otra vez. Se sube solo cuando
// cambian los archivos de `vendor/` (ver vendor/README.md).
const LECTOR_CACHE = 'fk-lector-1';
const LECTOR_RUTA = new URL('./vendor/', self.registration.scope).pathname;

// ── Assets críticos - si falla uno, el install falla (correcto) ───────────
const CORE_ASSETS = [
  // Raíz
  './',
  // `'./'` e `'./index.html'` son DOS claves de cache distintas aunque el
  // servidor devuelva el mismo cuerpo: una navegación a `/index.html` (enlace
  // directo, marcador viejo, `start_url` con nombre de archivo) no acierta con
  // la primera. Las dos van al precache, que es un cuerpo de 170 KB duplicado
  // y a cambio ninguna navegación se queda sin shell.
  './index.html',
  './manifest.json',

  // CSS
  './styles/main.css',
  './styles/tokens.css',
  './styles/iconos.css',
  './styles/reset.css',
  './styles/base.css',
  './styles/layout.css',
  './styles/components.css',
  './styles/components/buttons.css',
  './styles/components/forms.css',
  './styles/components/atoms.css',
  './styles/components/analysis.css',
  './styles/components/charts.css',
  './styles/components/nudges.css',
  './styles/components/domain.css',
  './styles/components/config.css',
  './styles/components/aprende.css',
  './styles/components/nino.css',
  './styles/components/captura.css',
  './styles/modals.css',
  './styles/themes.css',
  './styles/a11y.css',
  './styles/utils.css',
  './styles/responsive.css',
  './styles/identidad.css',
  './styles/inicio.css',
  './styles/aspecto.css',
  './styles/por-resolver.css',
  './styles/consejos.css',
  './styles/primer-uso.css',
  './styles/ubicarse.css',
  './styles/anotar.css',
  './styles/mano.css',
  './styles/apunte.css',
  './styles/entrada.css',
  './styles/factura-viva.css',
  './styles/factura-sellada.css',
  './styles/tres-preguntas.css',
  './styles/dia.css',
  './styles/piezas-metal.css',
  './styles/dinero-pasa.css',
  './styles/botones-y-ventanas.css',
  './styles/claro.css',
  './styles/oscuro.css',
  './styles/saludo.css',
  './styles/nombre.css',
  './styles/valor.css',
  './styles/tarjetas-de-lugares.css',
  './styles/carriel.css',
  './styles/fijos.css',
  './styles/deudas.css',
  './styles/limites.css',
  './styles/viaje.css',
  './styles/reparto.css',
  './styles/tarjetas-de-banco.css',

  // Core
  './modules/core/state.js',
  './modules/core/storage.js',
  './modules/core/constants.js',

  // Infra
  './modules/infra/miles.js',
  './modules/infra/lector-pesos.js',
  './modules/infra/utils.js',
  './modules/infra/vehiculo.js',
  './modules/infra/crud.js',
  './modules/infra/adjuntos.js',
  './modules/infra/taxonomia.js',
  './modules/infra/tonos.js',
  './modules/infra/cuenta-helper.js',
  './modules/infra/pago-compromiso.js',
  './modules/infra/interes-deuda.js',
  './modules/infra/deshacer.js',
  './modules/infra/credito-ingreso.js',
  './modules/infra/guardado.js',
  './modules/infra/regreso.js',
  './modules/infra/semana.js',
  './modules/infra/render.js',
  './modules/infra/memo.js',
  './modules/infra/misma-vuelta.js',
  './modules/infra/hormiga.js',
  './modules/infra/nivel.js',
  './modules/infra/nombre-persona.js',
  './modules/infra/equipo.js',
  './modules/infra/pendientes.js',
  './modules/infra/ruta-aprende.js',
  './modules/infra/ilustraciones.js',
  './modules/infra/perfiles.js',
  './modules/infra/mesada.js',
  './modules/infra/nube.js',
  './modules/infra/nube-sync.js',
  './modules/infra/mes-bloque.js',
  './modules/infra/vencimientos.js',
  './modules/infra/bolsas.js',
  './modules/infra/naturaleza.js',
  './modules/infra/portafolio.js',
  './modules/infra/router.js',
  './modules/infra/a11y.js',
  './modules/infra/calendario-ics.js',
  './modules/infra/csv.js',
  './modules/infra/zip.js',
  './modules/infra/xlsx.js',
  './modules/infra/pdf.js',
  './modules/infra/svg.js',
  './modules/infra/icons.js',
  './modules/infra/icon-picker.js',
  './modules/infra/bancos.js',
  './modules/infra/marcas.js',
  './modules/infra/cuadros.js',
  './modules/infra/fila-pago.js',
  './modules/infra/sugerencias-categoria.js',
  './modules/infra/sugerencias-nombres.js',
  './modules/infra/avisos.js',
  './modules/infra/estado-obligacion.js',
  './modules/infra/festivos.js',
  './modules/infra/inicio.js',
  './modules/infra/partes.js',
  './modules/infra/buscar.js',
  './modules/infra/ejemplos.js',
  './modules/infra/plan-pagos.js',
  './modules/infra/distribuir-pago.js',
  './modules/infra/animate.js',
  './modules/infra/cifra-que-cabe.js',
  './modules/infra/categorias-propias.js',
  './modules/infra/notificaciones.js',
  './modules/infra/sw-register.js',
  './modules/infra/llegada.js',
  './modules/infra/logo-suelto.js',
  './modules/infra/actualizacion.js',
  './modules/infra/form-errors.js',
  './modules/infra/gmf.js',
  './modules/infra/guardado-en.js',
  './modules/infra/privacidad.js',
  './modules/infra/portapapeles.js',
  './modules/infra/llaves.js',
  './modules/infra/monedas.js',
  './modules/infra/cotizaciones.js',
  './modules/infra/cobro-textos.js',
  './modules/infra/fuentes.js',
  './modules/infra/indicadores.js',
  './modules/infra/arriendo.js',
  './modules/infra/markdown.js',
  './modules/infra/persistencia.js',
  './modules/infra/cripto-respaldo.js',

  // UI
  './modules/ui/actions.js',
  './modules/ui/accion-arranque.js',
  './modules/ui/bootstrap.js',
  './modules/ui/agregar-tarjeta.js',
  './modules/ui/anotar-datos.js',
  './modules/ui/anotar-puerta.js',
  './modules/ui/recibo-gasto.js',
  './modules/ui/factura-sellada.js',
  './modules/ui/tres-preguntas.js',
  './modules/ui/pasar-a-fijos.js',
  './modules/ui/pedir-lugar.js',
  './modules/infra/suele-ser-fijo.js',
  './modules/ui/pago-sin-guardar.js',
  './modules/ui/recibo-fijo.js',
  './modules/ui/fijo-vista.js',
  './modules/ui/recibo-deuda.js',
  './modules/ui/recibo-limite.js',
  './modules/ui/deuda-vista.js',
  './modules/ui/anotar-reparto.js',
  './modules/ui/reparto.js',
  './modules/ui/reparto-vista.js',
  './modules/infra/servicios-publicos.js',
  './modules/dominio/documentos/servicios.js',
  './modules/dominio/compromisos/logic/reparto.js',
  './modules/ui/anotar-fijo.js',
  './modules/ui/anotar-seccion.js',
  './modules/ui/anotar-tipos.js',
  './modules/ui/anotar-vista.js',
  './modules/ui/barra-en-hoja.js',
  './modules/ui/quedo-en.js',
  './modules/ui/mano.js',
  './modules/ui/apunte.js',
  './modules/ui/entrada.js',
  './modules/ui/formas.js',
  './modules/ui/lo-dicho.js',
  './modules/ui/mano-tipos.js',
  './modules/ui/mano-datos.js',
  './modules/ui/mano-guardar.js',
  './modules/ui/mano-vista.js',
  './modules/ui/anotar.js',
  './modules/ui/formulario-sabido.js',
  './modules/ui/voz.js',
  './modules/ui/toast.js',
  './modules/ui/cifras-del-pago.js',
  './modules/ui/dinero-pasa.js',
  './modules/ui/celebraciones.js',
  './modules/ui/modales.js',
  './modules/ui/confirm.js',
  './modules/ui/cobro-moneda.js',
  './modules/ui/en-moneda.js',
  './modules/ui/deshacer-movimiento.js',
  './modules/ui/lugares.js',
  './modules/ui/tarjetas-lugares.js',
  './modules/ui/onboarding.js',
  './modules/ui/onboarding-nino.js',
  './modules/ui/telefono-adulto.js',
  './modules/ui/aceptacion-legal.js',
  './modules/ui/bloqueo-acceso.js',
  './modules/ui/quien-usa.js',
  './modules/ui/contrasena-respaldo.js',
  './modules/ui/shell.js',
  './modules/ui/franja.js',
  './modules/ui/menu-mas.js',
  './modules/ui/buscar.js',
  './modules/ui/copia.js',
  './modules/ui/bloque-gastos.js',
  './modules/ui/resumen-apartado.js',
  './modules/ui/bloque-ahorro.js',
  './modules/ui/piezas.js',
  './modules/ui/volver.js',
  './modules/ui/teclado.js',
  './modules/ui/sin-zoom.js',
  './modules/ui/factura.js',
  './modules/ui/factura-viva.js',
  './modules/ui/papel.js',
  './modules/ui/tarjeta-viva.js',
  './modules/ui/calculadora.js',
  './modules/ui/teclado-finko.js',
  './modules/ui/teclado-flotante.js',
  './modules/ui/teclado-letras.js',
  './modules/ui/mini-hoja.js',
  './modules/ui/calendario-finko.js',
  './modules/ui/texto-telefono.js',
  './modules/ui/captura-telefono.js',
  './modules/ui/preguntas.js',
  './modules/ui/hojas.js',
  './modules/ui/toque.js',
  './modules/ui/tejas.js',
  './modules/ui/placeholder.js',
  './modules/ui/miles.js',
  './modules/ui/detalle-fila.js',
  './modules/ui/atencion-hoy.js',
  './modules/ui/por-completar.js',
  './modules/ui/primeros-pasos.js',
  './modules/ui/regreso.js',
  './modules/ui/semana.js',
  './modules/ui/inicio-cuidado.js',
  './modules/ui/inicio-mes.js',
  './modules/ui/inicio-grupos.js',
  './modules/ui/barra-del-fondo.js',
  './modules/ui/inicio-plan.js',
  './modules/ui/por-resolver.js',
  './modules/ui/consejos.js',
  './modules/ui/consejos-cuales.js',
  './modules/ui/hoja-perfil.js',
  './modules/ui/compartir-finko.js',
  './modules/ui/letra.js',
  './modules/ui/orientacion.js',
  './modules/ui/registrar.js',
  './modules/ui/install-prompt.js',
  './modules/ui/sw-aviso.js',
  './modules/ui/novedades.js',
  './modules/ui/proposito.js',
  './modules/ui/comparador.js',

  // Dominios
  './modules/dominio/gastos/logic.js',
  './modules/dominio/gastos/view.js',
  './modules/dominio/gastos/dia.js',
  './modules/dominio/compromisos/acciones-fijo.js',
  './modules/dominio/compromisos/acciones-deuda.js',
  './modules/dominio/compromisos/deudas-textos.js',
  './modules/dominio/compromisos/logic/deudas-plan.js',
  './modules/dominio/compromisos/views/deudas-telefono.js',
  './modules/dominio/compromisos/fijos-textos.js',
  './modules/dominio/compromisos/logic/fijos-mes.js',
  './modules/dominio/compromisos/views/fijos.js',
  './modules/dominio/gastos/dia-datos.js',
  './modules/dominio/gastos/detalle.js',
  './modules/dominio/gastos/telefono.js',
  './modules/dominio/gastos/index.js',
  // ADR 228: la hoja del escáner y su motor (livianos). Las librerías de
  // `vendor/` NO van acá: llegan al primer escaneo y viven en LECTOR_CACHE.
  './modules/dominio/informes/index.js',
  './modules/dominio/informes/view.js',
  './modules/dominio/informes/logic.js',
  './modules/dominio/informes/extracto.js',
  './modules/dominio/informes/excel.js',
  './modules/dominio/informes/pdf.js',
  './modules/dominio/documentos/index.js',
  './modules/dominio/documentos/colilla.js',
  './modules/dominio/documentos/entender.js',
  './modules/dominio/documentos/pago-dicho.js',
  './modules/dominio/documentos/view.js',
  './modules/dominio/documentos/motor.js',
  './modules/dominio/documentos/imagen.js',
  './modules/dominio/documentos/logic.js',
  './modules/dominio/documentos/mensajes.js',
  './modules/dominio/documentos/extracto.js',
  './modules/dominio/documentos/dictado.js',
  './modules/dominio/documentos/apartado.js',
  './modules/dominio/documentos/qr-worker.js',
  './modules/dominio/compromisos/logic.js',
  './modules/dominio/compromisos/logic/modelo.js',
  './modules/dominio/compromisos/logic/alertas.js',
  './modules/dominio/compromisos/logic/estrategia.js',
  './modules/dominio/compromisos/logic/motor-deudas.js',
  './modules/dominio/compromisos/logic/abonos.js',
  './modules/dominio/compromisos/logic/avances.js',
  './modules/dominio/compromisos/logic/compras.js',
  './modules/dominio/compromisos/logic/etapas.js',
  './modules/dominio/compromisos/view.js',
  './modules/dominio/compromisos/views/lista.js',
  './modules/dominio/compromisos/views/detalle.js',
  './modules/dominio/compromisos/views/plan-salida.js',
  './modules/dominio/compromisos/views/formularios.js',
  './modules/dominio/compromisos/views/estrategia.js',
  './modules/dominio/compromisos/views/estrategia-impacto.js',
  './modules/dominio/compromisos/views/dashboard.js',
  './modules/dominio/compromisos/views/hero.js',
  './modules/dominio/compromisos/views/lote.js',
  './modules/dominio/compromisos/index.js',
  './modules/dominio/resumen/view.js',
  './modules/dominio/resumen/index.js',
  './modules/dominio/movimientos/logic.js',
  './modules/dominio/movimientos/view.js',
  './modules/dominio/movimientos/index.js',
  './modules/dominio/movimientos/filtros.js',
  './modules/dominio/movimientos/hoja.js',
  './modules/dominio/movimientos/busqueda.js',
  './modules/dominio/agenda/logic.js',
  './modules/dominio/agenda/view.js',
  './modules/dominio/agenda/listas.js',
  './modules/dominio/agenda/telefono.js',
  './modules/dominio/agenda/recordatorios.js',
  './modules/dominio/agenda/hoja-recordatorio.js',
  './modules/dominio/agenda/index.js',
  './modules/dominio/personales/logic.js',
  './modules/dominio/personales/view.js',
  './modules/dominio/personales/telefono.js',
  './modules/dominio/personales/index.js',
  './modules/dominio/tesoreria/logic.js',
  './modules/dominio/tesoreria/logic/cuentas.js',
  './modules/dominio/tesoreria/logic/ingresos.js',
  './modules/dominio/tesoreria/logic/distribucion.js',
  './modules/dominio/tesoreria/logic/transferencias.js',
  './modules/dominio/tesoreria/view.js',
  './modules/dominio/tesoreria/views/cuentas.js',
  './modules/dominio/tesoreria/views/ingresos.js',
  './modules/dominio/tesoreria/views/distribucion.js',
  './modules/dominio/tesoreria/views/transferencias.js',
  './modules/dominio/tesoreria/acciones/cuentas.js',
  './modules/dominio/tesoreria/acciones/ingresos.js',
  './modules/dominio/tesoreria/acciones/distribucion.js',
  './modules/dominio/tesoreria/acciones/transferencias.js',
  './modules/dominio/tesoreria/index.js',
  './modules/dominio/metas/logic.js',
  './modules/dominio/metas/view.js',
  './modules/dominio/metas/detalle.js',
  './modules/dominio/metas/viaje.js',
  './modules/dominio/metas/index.js',
  './modules/dominio/apartados/logic.js',
  './modules/dominio/apartados/view.js',
  './modules/dominio/apartados/detalle.js',
  './modules/dominio/apartados/index.js',
  './modules/dominio/analisis/logic.js',
  './modules/dominio/analisis/cierre-mes.js',
  './modules/dominio/analisis/view.js',
  './modules/dominio/analisis/telefono.js',
  './modules/dominio/analisis/esencial.js',
  './modules/dominio/analisis/index.js',
  './modules/infra/financiero.js',
  './modules/dominio/config/view.js',
  './modules/dominio/config/borrado.js',
  './modules/dominio/config/index.js',
  './modules/dominio/config/legal.js',
  './modules/dominio/config/bloqueo.js',
  './modules/dominio/config/familia.js',
  './modules/dominio/config/familia-view.js',
  './modules/dominio/config/categorias.js',
  './modules/dominio/config/categorias-view.js',
  './modules/dominio/config/nube.js',
  './modules/dominio/config/nube-view.js',

  // Centro Legal (LEG.1) - textos fuente, docs/legal/ es la fuente de verdad.
  './docs/legal/terminos-y-condiciones.md',
  './docs/legal/politica-de-privacidad.md',
  './docs/legal/tratamiento-de-datos-personales.md',
  './docs/legal/aviso-de-cookies.md',
  './docs/legal/descargo-de-responsabilidad.md',
  './docs/legal/propiedad-intelectual.md',
  './docs/legal/marcas-de-terceros.md',
  './docs/legal/licencias-de-terceros.md',
  './docs/legal/aviso-legal.md',
  './docs/legal/historial-de-cambios.md',
  './modules/dominio/presupuesto/limites-mes.js',
  './modules/dominio/presupuesto/telefono.js',
  './modules/dominio/presupuesto/logic.js',
  './modules/dominio/presupuesto/view.js',
  './modules/dominio/presupuesto/detalle.js',
  './modules/dominio/presupuesto/index.js',
  './modules/dominio/logros/logic.js',
  './modules/dominio/logros/index.js',
  './modules/dominio/aprende/logic.js',
  './modules/dominio/aprende/view.js',
  './modules/dominio/aprende/index.js',
  './modules/dominio/nino/index.js',
  './modules/dominio/nino/view.js',
  './modules/dominio/nino/logic.js',
  './modules/dominio/aprende/aplica.js',
  './modules/dominio/aprende/lecciones/u1.js',
  './modules/dominio/aprende/lecciones/u2.js',
  './modules/dominio/aprende/lecciones/u5.js',
  './modules/dominio/aprende/lecciones/u6.js',
  './modules/dominio/aprende/lecciones/u7.js',
  './modules/dominio/aprende/lecciones/u8.js',
  './modules/dominio/aprende/lecciones/u9.js',
  './modules/dominio/aprende/lecciones/ubicacion.js',
  './modules/dominio/aprende/lecciones/nino/k1.js',
  './modules/dominio/aprende/lecciones/nino/k2.js',
  './modules/dominio/aprende/lecciones/nino/k3.js',
  './modules/dominio/aprende/lecciones/nino/k4.js',
  './modules/dominio/aprende/lecciones/nino/k5.js',
  './modules/dominio/aprende/lecciones/nino/k6.js',
  './modules/dominio/aprende/lecciones/nino/k7.js',
  './modules/dominio/aprende/lecciones/nino/k8.js',
  './modules/dominio/aprende/lecciones/nino/ubicacion.js',
  './modules/dominio/aprende/lecciones/u3.js',
  './modules/dominio/aprende/lecciones/u4.js',
  './modules/dominio/ahorro/logic.js',
  './modules/dominio/ahorro/view.js',
  './modules/dominio/ahorro/index.js',
  './modules/dominio/inversiones/logic.js',
  './modules/dominio/inversiones/view.js',
  './modules/dominio/inversiones/detalle.js',
  './modules/dominio/inversiones/index.js',
];

// ── Assets opcionales - se intentan cachear pero no bloquean el install ───
const OPTIONAL_ASSETS = [
  // Fuentes self-hosted (WOFF2). No bloquean el install pero se pre-cachean
  // para disponibilidad offline inmediata. Ya están en CORE via main.css;
  // aquí se garantiza que el archivo esté en cache aunque main.css ya esté.
  './assets/fonts/onest-variable.woff2',
  './assets/fonts/inter-variable.woff2',
  './assets/fonts/plus-jakarta-sans-variable.woff2',
  './assets/fonts/dm-mono-400.woff2',
  './assets/fonts/dm-mono-500.woff2',

  // Tino, los dibujos originales (ADR 127 D6): con luz y pelo (ADR 325);
  // se precachean para que el vacío de una sección se vea sin red.
  './assets/lugares/anotado.svg',
  './assets/lugares/billete.webp',
  './assets/lugares/billete-acostado.webp',
  './assets/lugares/billetera-adelante.webp',
  './assets/lugares/billetera-atras.webp',
  './assets/lugares/billetes-1.webp',
  './assets/lugares/billetes-2.webp',
  './assets/lugares/billetes-3.webp',
  './assets/lugares/billetes-4.webp',
  './assets/lugares/billetes-5.webp',
  './assets/paisaje/dia.webp',
  './assets/paisaje/noche.webp',
  './assets/paisaje/sin-astro-dia.webp',
  './assets/paisaje/sin-astro-noche.webp',
  './assets/tino/tino.webp',
  './assets/tino/tino-saluda.webp',
  './assets/tino/tino-explica.webp',
  './assets/tino/tino-celebra.webp',
  './assets/tino/tino-celebra-grande.webp',
  './assets/tino/tino-anima.webp',
  // ADR 129: la ronda 2.
  './assets/tino/tino-pensando.webp',
  './assets/tino/tino-reserva.webp',
  './assets/tino/tino-sembrar.webp',
  './assets/tino/tino-compartir.webp',
  './assets/tino/tino-con-lupa.webp',
  './assets/tino/tino-con-calendario.webp',
  './assets/tino/tino-meta-cumplida.webp',
  './assets/tino/tino-tranquilo.webp',
  // ORI.2 (ADR 215 D7): la pose de cada lugar.
  './assets/tino/tino-anota.webp',
  './assets/tino/tino-mano.webp',
  './assets/tino/tino-asomado.webp',
  './assets/tino/tino-festeja.webp',
  './assets/tino/tino-catalejo.webp',
  './assets/tino/tino-grafica.webp',
  './assets/tino/tino-piensa.webp',
  './assets/tino/tino-carriel.webp',
  './assets/tino/tino-despertando.webp',
  './assets/tino/tino-foto.webp',
  './assets/tino/tino-enredado.webp',
  './assets/tino/tino-oreja.webp',
  './assets/tino/tino-cierra.webp',
  './assets/tino/tino-avion.webp',
  './assets/tino/tino-melena.webp',
  './assets/tino/tino-mercado.webp',
  './assets/tino/tino-restaurante.webp',
  './assets/tino/tino-cafe.webp',
  './assets/tino/tino-antojo.webp',
  './assets/tino/tino-bus.webp',
  './assets/tino/tino-gaste.webp',
  './assets/tino/tino-gaste-f.webp',
  './assets/tino/tino-balcon-dia.webp',
  './assets/tino/tino-balcon-f-dia.webp',
  './assets/tino/tino-balcon-noche.webp',
  './assets/tino/tino-balcon-f-noche.webp',
  './assets/tino/tino-escribe-dia.webp',
  './assets/tino/tino-escribe-f-dia.webp',
  './assets/tino/tino-escribe-noche.webp',
  './assets/tino/tino-escribe-f-noche.webp',
  './assets/tino/tino-libreta-dia.webp',
  './assets/tino/tino-libreta-noche.webp',
  './assets/tino/tino-donde-dia.webp',
  './assets/tino/tino-donde-noche.webp',
  './assets/tino/tino-donde-f-dia.webp',
  './assets/tino/tino-donde-f-noche.webp',
  './assets/tino/tino-retire.webp',
  './assets/tino/tino-retire-f.webp',
  './assets/tino/tino-ataja.webp',
  './assets/tino/tino-separa.webp',
  './assets/tino/tino-factura.webp',
  './assets/tino/tino-frasco.webp',
  './assets/tino/tino-cuenta.webp',
  // ADR 155: "Todo al día" en Inicio.

  './assets/icons/favicon.svg',
  './assets/icons/icon-192.png',
  './assets/icons/icon-512.png',
  './assets/icons/icon-maskable-192.png',
  './assets/icons/icon-maskable-512.png',
  './assets/icons/apple-touch-icon.png',
  './assets/screenshots/screenshot-1-dashboard.png',
  './assets/screenshots/screenshot-2-gastos.png',
  './assets/splash/splash-750x1334.png',
  './assets/splash/splash-1170x2532.png',
  './assets/splash/splash-1179x2556.png',
  './assets/splash/splash-1284x2778.png',
  './assets/splash/splash-1290x2796.png',
];

// ── INSTALL ────────────────────────────────────────────────────────────────
self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache  = await caches.open(CACHE_NAME);
    const previo = await _versionAnterior();

    // Core: fallo aquí = install falla = SW no se activa (comportamiento correcto).
    await Promise.all(CORE_ASSETS.map((url) => _guardar(cache, previo, url)));

    // Opcionales: un ícono que falte no bloquea el install.
    await Promise.allSettled(OPTIONAL_ASSETS.map((url) => _guardar(cache, previo, url)));

    // Al final: una instalación a medias no deja huellas en las que confiar.
    await cache.put(HUELLAS_CLAVE, new Response(JSON.stringify(self.HUELLAS)));
  })());

  // skipWaiting() SÍ, y acá está el porqué (UPD.1, revisa la decisión anterior
  // de este mismo bloque, que decía lo contrario).
  //
  // Sin skipWaiting el SW nuevo queda en "waiting" hasta que no quede NINGUNA
  // página controlada por el viejo. Eso no es "la próxima recarga": es cerrar
  // todas las pestañas de la app, y en una PWA instalada puede no pasar en
  // días. Medido en producción: con la v423 activa, un F5 instalaba la v424 y
  // seguía sirviendo la v423, así que un fix publicado no llegaba nunca.
  //
  // Peor, el arreglo no podía vivir del lado de la página: `sw-register.js` lo
  // sirve el SW viejo desde su propio cache, así que cualquier lógica nueva de
  // actualización queda atrapada detrás de la versión que intenta reemplazar.
  // Este archivo es el único que el navegador vuelve a pedir a la red en cada
  // carga (byte-compare + `Cache-Control: no-store`), así que es el único lugar
  // donde el desbloqueo funciona de verdad.
  //
  // El riesgo que la decisión anterior quería evitar (recargar la página en
  // medio de una interacción) NO lo causaba skipWaiting: lo causaba el listener
  // de 'controllerchange' que recargaba siempre, incluso en la primera visita.
  // La recarga vive ahora en sw-register.js con tres guardas, y un SW nuevo
  // tomando el control sin recargar no interrumpe nada: los assets ya cargados
  // siguen en memoria.
  self.skipWaiting();
});

/**
 * El caché de la versión anterior que terminó de instalarse, con sus huellas;
 * `null` si no hay (instalación nueva, o versión anterior a PERF.18).
 *
 * @returns {Promise<{ nombre: string, cache: Cache, huellas: Record<string, string> } | null>}
 */
async function _versionAnterior() {
  const nombres = (await caches.keys())
    .filter((n) => n.startsWith('finko-') && n !== CACHE_NAME)
    .reverse(); // `keys()` va en orden de creación: la más nueva primero
  for (const nombre of nombres) {
    const cache = await caches.open(nombre);
    const huellas = await cache.match(HUELLAS_CLAVE);
    if (huellas) return { nombre, cache, huellas: await huellas.json() };
  }
  return null;
}

/**
 * Deja `url` en el caché nuevo: copiada del anterior si su huella es la misma,
 * de la red si no.
 *
 * `cache: 'no-cache'` (PERF.17) pregunta siempre al origen, así que nunca sirve
 * una versión vieja del HTTP cache, pero con la copia que ya tiene: si no
 * cambió vuelve como 304, sin cuerpo.
 */
async function _guardar(cache, previo, url) {
  if (previo && self.HUELLAS[url] && previo.huellas[url] === self.HUELLAS[url]) {
    const copia = await previo.cache.match(url);
    if (copia) return cache.put(url, copia);
  }
  return cache.add(new Request(url, { cache: 'no-cache' }));
}

// ── ACTIVATE ───────────────────────────────────────────────────────────────
self.addEventListener('activate', (event) => {
  event.waitUntil(_purgarViejos().then(() => self.clients.claim()));

  // clients.claim() hace que este SW controle la página apenas se activa.
  // En la PRIMERA instalación (no había SW antes) eso habilita el modo offline
  // de inmediato. En una ACTUALIZACIÓN, junto con el skipWaiting del install,
  // es lo que hace que la página en curso pase a este SW y que se dispare
  // 'controllerchange': la señal que sw-register.js usa para avisar.
});

/**
 * Borra los cachés de versiones viejas, menos el de la anterior (ADR 294 D3).
 *
 * El anterior se queda porque sus archivos todavía hacen falta: los pide una
 * página que abrió antes de que esta versión tomara el control. Cada una recibe
 * así los archivos de su propia versión, nunca una mezcla de dos. También cubre
 * lo que cubría el traspaso de UPD.2: si a la lista le falta un archivo, el que
 * ya estaba en el teléfono sigue sirviendo sin red.
 *
 * Antes esos archivos se copiaban al caché nuevo, uno por uno. Abrir la app
 * mientras tanto esperaba a que la copia terminara: era parte de la demora
 * después de cada publicación.
 *
 * Si ninguno trae huellas (instalación anterior a PERF.18) no se sabe cuál
 * terminó de instalarse: se quedan todos hasta la próxima versión.
 */
async function _purgarViejos() {
  const anterior = await _versionAnterior();
  if (anterior) {
    const sobran = (await caches.keys())
      .filter((n) => n.startsWith('finko-') && n !== CACHE_NAME && n !== anterior.nombre);
    await Promise.all(sobran.map((n) => caches.delete(n)));
  }
  await _purgarLectoresViejos();
}

/** Borra las copias del lector de versiones anteriores de `vendor/` (ADR 228 D5). */
async function _purgarLectoresViejos() {
  const nombres = await caches.keys();
  await Promise.all(nombres
    .filter((n) => n.startsWith('fk-lector-') && n !== LECTOR_CACHE)
    .map((n) => caches.delete(n)));
}

/**
 * Un archivo del lector: primero su caché propio; si no está, la red, y se
 * guarda. Sin red y sin copia, el error llega al motor, que le explica a la
 * persona que la primera lectura necesita internet.
 */
async function _desdeLector(request) {
  const cache = await caches.open(LECTOR_CACHE);
  const guardada = await cache.match(request);
  if (guardada) return guardada;
  const respuesta = await fetch(request);
  if (respuesta && respuesta.status === 200 && respuesta.type !== 'opaque') {
    await cache.put(request, respuesta.clone());
  }
  return respuesta;
}

// ── NOTIFICATIONCLICK ──────────────────────────────────────────────────────
// ADR 144 D3: tocar la notificación abre la sección de su aviso. Si la app ya
// está abierta, la enfoca y la lleva ahí (cambia solo el hash: no recarga);
// si no, la abre en esa sección. Con candado, la app pide el PIN y queda ahí.
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const ruta = _rutaDeNotificacion(event.notification.data);
  const destino = new URL(ruta, self.registration.scope).href;

  event.waitUntil((async () => {
    const ventanas = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    const abierta = ventanas.find((c) => new URL(c.url).origin === self.location.origin);
    if (!abierta) {
      await self.clients.openWindow(destino);
      return;
    }
    await abierta.focus();
    if (abierta.url !== destino) await abierta.navigate(destino).catch(() => {});
  })());
});

/**
 * La ruta que trae la notificación, si tiene la forma que escribe
 * `infra/notificaciones.js` (`/#seccion`); si no, Inicio. El SW no confía en
 * lo que no escribió la app.
 *
 * @param {{ url?: unknown } | null | undefined} data
 * @returns {string}
 */
function _rutaDeNotificacion(data) {
  const url = data?.url;
  return typeof url === 'string' && /^\/#[a-z-]+$/.test(url) ? url : '/';
}

// ── FETCH ──────────────────────────────────────────────────────────────────

/**
 * Lo guardado para `request`: lo de esta versión y, si no lo trae, lo de la
 * anterior. El orden va escrito porque `caches.match()` solo empieza por el
 * caché más viejo.
 */
async function _guardado(request, opciones) {
  const propio = await caches.open(CACHE_NAME);
  return (await propio.match(request, opciones)) ?? caches.match(request, opciones);
}

self.addEventListener('fetch', (event) => {
  // Solo interceptar GETs del mismo origen.
  if (event.request.method !== 'GET') return;

  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;

  // ADR 228 D5: los archivos del lector viven en su caché propio.
  if (url.pathname.startsWith(LECTOR_RUTA)) {
    event.respondWith(_desdeLector(event.request));
    return;
  }

  // ADR 144 D4: un acceso directo del ícono abre `/?accion=...`. Es el mismo
  // shell que `/`: se sirve ese y no se guarda una copia aparte.
  if (event.request.mode === 'navigate' && url.search) {
    event.respondWith(
      _guardado(event.request, { ignoreSearch: true })
        .then((cached) => cached || fetch(event.request))
        .catch(() => _guardado('./')),
    );
    return;
  }

  event.respondWith(
    _guardado(event.request).then((cached) => {
      // Cache hit → devolver inmediatamente.
      if (cached) return cached;

      // Cache miss → red, y guardar la respuesta exitosa en cache.
      return fetch(event.request)
        .then((response) => {
          // No cachear respuestas no-200, opacas o de error.
          if (
            !response ||
            response.status !== 200 ||
            response.type === 'opaque'
          ) {
            return response;
          }

          const clone = response.clone();
          caches
            .open(CACHE_NAME)
            .then((cache) => cache.put(event.request, clone));

          return response;
        })
        .catch(() => {
          // Sin red y sin cache: para navegación, devolver el shell.
          if (event.request.mode === 'navigate') {
            return _guardado('./');
          }
          // Para otros recursos: dejar que el error llegue al cliente.
          return new Response('Sin conexión', {
            status: 503,
            statusText: 'Service Unavailable',
          });
        });
    })
  );
});
