# Ficha de contexto: el lector de documentos (escanear recibos)

> Revisado: 2026-12-18 (LEC.7).

> Leer recibos, facturas y comprobantes en el teléfono para registrar movimientos sin escribirlos ([ADR 228](../DECISIONS/228-lector-de-documentos-en-el-telefono.md)). Reglas de uso en [`README.md`](README.md).
>
> **Qué NO buscar acá:** el formulario de gasto que se prellena (`gastos-registro.md`); la hoja Registrar y sus tejas de destino (`sistema-visual.md`, navegación).

---

## El motor, la hoja, lo que Finko encontró, qué registrar y qué guardar

- **Objetivo**          : leer una foto o un PDF en el teléfono, sin nube, y mostrar lo que encontró (total, lugar, fecha y demás) con "Revisa" donde duda, y abrir el gasto, el abono a una deuda o el pago de un gasto fijo con esos datos. Nada se registra sin que la persona confirme. El documento se puede guardar en el teléfono sin registrar nada, o quedar unido al gasto que se registra con él ([ADR 232](../DECISIONS/232-guardar-documentos-en-el-telefono.md)).
- **Estado actual**     : en evolución (LEC). Etapas 2 y 3 aplicadas; la 4 completa: "Registrar como gasto" (LEC.4a), el abono a una deuda (LEC.4b) y el pago de un gasto fijo (LEC.4c). Etapa 5 completa: LEC.5a guarda, lista, descarga y borra documentos; LEC.5b los une al gasto, el abono o el pago del fijo que se registra desde el recibo. LEC.6a lee fotos difíciles (las limpia antes de leer) y cualquier cuenta por su código de barras de pago o sus rótulos ([ADR 234](../DECISIONS/234-leer-documentos-reales.md)). LEC.7 lee lo entregado y el cambio de un recibo y, con el gasto guardado, ofrece pasar el cambio a otra cuenta ([ADR 239](../DECISIONS/239-lo-entregado-y-el-cambio.md)). Sigue LEC.6b (calidad e informe).
- **Verificado contra** : commit `c1d55aa` (2026-12-18).

**Dónde vive**

| Pieza | Archivo | Ancla |
|---|---|---|
| Entrada en Registrar | `index.html` | `.registrar__escanear`, `data-target-action="escanear-abrir"` |
| Hoja y los dos `input` de archivo | `index.html` | `#modal-escaner`, `#escaner-input-camara`, `#escaner-input-archivo` |
| Acciones y ciclo de una lectura | `modules/dominio/documentos/index.js` | `initDocumentos()`, `_leer()`, `_turno`, `_cancelar()` |
| Estados de la hoja | `modules/dominio/documentos/view.js` | `htmlInicioEscaner()`, `htmlLeyendo()`, `htmlResultado()`, `htmlErrorEscaner()` |
| Mensajes de error y de calidad | `modules/dominio/documentos/view.js` | `MENSAJES_ERROR`, `CONSEJOS_CALIDAD`, `avisosDeLectura()` |
| Lo que Finko encontró (total y filas) | `modules/dominio/documentos/view.js` | `_htmlHallado()`, `filasDelDocumento()`, `MEDIOS_PAGO` |
| Interpretación de campos (puro) | `modules/dominio/documentos/logic.js` | `interpretarDocumento()`, `leerQrDian()`, `_NO_TOTAL` |
| Una cuenta: código de barras, rótulos, empresa y referencia (puro) | `modules/dominio/documentos/logic.js` | `leerCodigoDeRecaudo()`, `_CLASES_CUENTA`, `_montoDeLinea()`, `_alFinal()`, `_empresaQueCobra()`, `_referenciaConCodigo()` |
| Lo entregado y el cambio (puro) y sus filas | `logic.js`, `view.js` | `_entregadoYCambio()`, `_ROTULO_ENTREGADO`, `_ROTULO_CAMBIO`, `_NO_CAMBIO`; filas "Entregaste" y "Cambio", `_notaDelCambio()`, `data-cambio` |
| "Pasar el cambio" después del gasto | `documentos/index.js`; `tesoreria/acciones/transferencias.js`, `views/transferencias.js` | `_anotarCambio()`, `_ofrecerCambio()`, `_abrirTransferenciaDelCambio()`, `ESPERA_CAMBIO_MS`; `abrir-transferencia` lee `data-monto` y `data-origen`; `renderFormTransferencia({ origenId })` |
| "Registrar como gasto" | `modules/dominio/documentos/view.js`, `logic.js` | `_htmlRegistrarGasto()`, `propuestaDeGasto()`, `_CATEGORIA_POR_LUGAR` |
| El gasto que recibe los datos | `modules/dominio/gastos/index.js` | `_nuevoGasto()` lee `data-monto`, `data-nota` y `data-revisar-monto`; `_marcarFechaGasto()` |
| "¿A qué deuda abonas?" | `modules/dominio/documentos/view.js`, `index.js` | `htmlElegirDeuda()`, `_elegirDeuda()`, `_ultimo` (la última lectura, para "Volver") |
| El abono que recibe los datos | `modules/dominio/compromisos/index.js`, `views/formularios.js` | `_abrirAbono()` lee `data-monto`, `data-fecha` y `data-nota`; `renderFormAbono(deuda, recibo)` |
| "¿Qué gasto fijo pagaste?" y "Pago de X" | `modules/dominio/documentos/view.js`, `index.js` | `htmlElegirFijo()`, `htmlRevisarFijo()`, `fechaDelPagoFijo()`, `_alCorregirValor()`; los fijos, `destinosPagoFijo()` en `ui/registrar.js` |
| El pago del fijo que recibe los datos | `modules/dominio/agenda/index.js` | `_marcarPagadoGastoFijo()` lee `data-monto` y `data-fecha` (de ese mes y no futura) |
| Montos, fechas, horas y NIT de un texto (puro, compartido) | `modules/infra/lector-pesos.js` | `buscarMontos()`, `buscarFechas()`, `buscarHoras()`, `leerNit()` |
| Lector: foto, PDF, QR, límites | `modules/dominio/documentos/motor.js` | `leerDocumento()`, `RUTAS_LECTOR`, `ErrorLector`, `MAX_BYTES` |
| Mejora de imagen y calidad (puro) | `modules/dominio/documentos/imagen.js` | `tamanoParaLeer()`, `estirarContraste()`, `evaluarCalidad()` |
| Limpiar la foto antes de leer (puro; el motor la dibuja) | `imagen.js`, `motor.js` | `zonaDelPapel()`, `limpiarParaLeer()` (`tintaLocal()`, `trazosQueEstorban()`, `aplanarLuz()`, `estirarPorFranjas()`), `escalaPorLetra()`, `modoDePagina()`; `_limpiarParaOcr()` |
| QR en un worker | `modules/dominio/documentos/qr-worker.js` | `onmessage` |
| "Guardar el documento" y "Tus documentos" | `modules/dominio/documentos/index.js`, `view.js` | `_guardar()`, `_verDocumentos()`, `_verDocumento()`, `_borrarDocumento()`; `htmlGuardado()`, `htmlDocumentos()`, `htmlDocumento()`, `datosParaGuardar()` |
| Almacén de documentos (IndexedDB `fk_adjuntos`) | `modules/infra/adjuntos.js` | `guardarAdjunto()`, `listarAdjuntos()`, `leerAdjunto()`, `borrarAdjunto()`, `borrarBaseAdjuntos()` |
| "Guardar también el documento" al registrar | `modules/dominio/documentos/view.js`, `index.js` | `htmlCasillaGuardar()`, `data-escaner-registra`; `_prepararDocumento()`, `_guardarParaRegistrar()`, `_vincularPendientes()`, `_pendientes` |
| El gasto que lleva el documento | `gastos/index.js`, `compromisos/index.js`, `agenda/index.js`, `infra/pago-compromiso.js` | `data-adjunto-id` del botón, `form.dataset.adjuntoId`, `gasto.adjuntoId`; `gastoDePagoCompromiso({ adjuntoId })` |
| "Ver el documento" desde el gasto | `modules/dominio/gastos/detalle.js` | `htmlDocumentoDelGasto()` en `htmlDetalleGasto()` y `htmlExtrasDetalleGasto()`: `registrar-abrir` a `escanear-ver-documento` |
| Unir, "Registrado" y limpiar los sueltos | `modules/infra/adjuntos.js`, `documentos/index.js`, `view.js` | `vincularAdjunto()`, `fichasSueltas()`; `_listar()`, `_registradoCon()`; `htmlDocumentoAusente()` |
| La foto comprimida que se guarda | `modules/dominio/documentos/motor.js` | `archivoParaGuardar()`, `LADO_GUARDADO` |
| "Borrar todos mis datos" también borra los documentos | `modules/dominio/config/index.js`, `modules/ui/bloqueo-acceso.js` | `borrarBaseAdjuntos()` antes de recargar |
| Caché del lector | `service-worker.js` | `LECTOR_CACHE`, `_desdeLector()`, `_purgarLectoresViejos()` |
| Librerías y su huella | `vendor/` | `vendor/README.md`, `vendor/SHA256SUMS` |
| CSP | `vercel.json` | `'wasm-unsafe-eval'` |
| Estilos | `styles/components/domain.css` | bloque "ESCÁNER DE DOCUMENTOS", `.escaner__*` |

**Recursos**: `i-camara` (nuevo), `i-doc`, `i-archive`, `i-download` e `i-trash` del sprite; Tino `factura`, `con-lupa`, `pensando` y `reserva` (`htmlTinoSol`); `progress-bar` del sistema.

**Dependencias y relaciones**: ninguna con otros dominios. Usa `ui/actions.js` (`registrarAccion` y `dispatch`, que abre Transferir con el cambio), `ui/modales.js` (`abrirModal`), `ui/confirm.js` (`confirmar`, al borrar un documento), `ui/toast.js` (si no se pudo guardar al registrar), `infra/adjuntos.js` (el almacén), `infra/crud.js` (`genId`, el id del documento antes de guardarlo), `state:change` de `gastos` (para unir el documento), `infra/a11y.js` (`announce`) e `infra/marcas.js` (`resolverMarca`, el lugar). MEJ.4 reusa `infra/lector-pesos.js`. `registrar-abrir` cierra la hoja Registrar y llama `escanear-abrir`; el mismo camino lleva del resultado a `nuevo-gasto`, `abrir-abono` y `agenda-marcar-pagado-fijo` sin importar `gastos/`, `compromisos/` ni `agenda/`; y de vuelta, "Ver el documento" de `gastos/detalle.js` abre la hoja sin importar `documentos/`. Las deudas con saldo salen de `destinosAbono()` y los fijos por pagar, de `destinosPagoFijo()` (`ui/registrar.js`). El motor y `logic.js` se cargan con `import()` al abrir la hoja; Tesseract y PDF.js, solo al leer.

**Riesgos**:
- `RUTAS_LECTOR` arma las rutas con `new URL(..., _AQUI)`: el literal `import.meta.url` dentro de `new URL()` lo reescribe Vite en las pruebas y pierde `vendor/`.
- Cambiar un archivo de `vendor/` exige regenerar `SHA256SUMS` y subir `LECTOR_CACHE`, o los teléfonos siguen con la copia vieja.
- Sin `'wasm-unsafe-eval'` en la CSP el lector no arranca: `tests/e2e/escaner.test.js` lo prueba con las cabeceras de `vercel.json`.
- En localhost el service worker no se registra (`infra/sw-register.js`): la prueba sin conexión lo registra a mano.
- La fila de Registrar cambia la lista de etiquetas que espera `tests/e2e/registrar-destinos.test.js`.
- `logic.js` e `imagen.js` se ajustaron con 3 documentos reales (una foto de notaría, dos cuentas en PDF, que no están en el repo) y los sintéticos de las pruebas: con otros documentos pueden fallar. Las palancas: los rótulos del total, `_NO_TOTAL`, `_CLASES_CUENTA` y los topes de `trazosQueEstorban()`.
- Limpiar la foto suma de 0,3 a 2 s en escritorio; en teléfono no está medido (LEC.6b). El QR se busca en la imagen sin limpiar: uno cruzado por un trazo no se lee.
- En una cuenta, un rótulo fuerte al final de su línea toma el monto con `$` de la línea de abajo y gana el mayor "total a pagar": un PDF con otro orden de columnas puede dar otro valor, que queda de alternativa. Con el código de barras de pago no hay duda.
- El total del QR de la DIAN manda sobre el del texto. Sin rótulo, el mayor monto se propone con "Revisa".
- Cambiar el contrato de `lector-pesos.js` rompe al lector y a MEJ.4.
- `_nuevoGasto()`, `_abrirAbono()` y `_marcarPagadoGastoFijo()` reciben los `data-*` del botón: renombrarlos en `gastos/`, `compromisos/` o `agenda/` rompe el registro desde un recibo (lo cubren `documentos-registrar-gasto.test.js` y `escaner.test.js`).
- El pago del fijo no tiene formulario propio: "Pago de X" es su confirmación. Con una sola cuenta, "Pagar" registra de una vez; con varias, sale la hoja de la cuenta. Los fijos en otra moneda no se ofrecen (piden la tasa, MON.1).
- Un documento en otra moneda no ofrece registrar: Finko lleva pesos y no convierte.
- Los documentos no están en el respaldo JSON ni en la nube (ADR 232 D5): cambiar de teléfono los pierde, salvo los que la persona descargue.
- `borrarTodo()` (`core/storage.js`) no toca `fk_adjuntos`: sus dos llamadores llaman también `borrarBaseAdjuntos()`. Un llamador nuevo debe hacer lo mismo.
- La vista de un documento guardado es `data:` porque la CSP no permite imágenes `blob:`; la descarga sí usa `blob:` y se suelta al salir (`_soltarDescarga()`).
- Subir la versión de `fk_adjuntos` exige un `onupgradeneeded` que solo cree lo que falta.
- El documento se guarda al tocar el botón que registra, antes de confirmar el formulario (D6): si la persona cancela, queda guardado solo, sin "Registrado". Se une al gasto cuando `state:change` de `gastos` trae uno con su `adjuntoId`.
- `_prepararDocumento()` escucha clics en la hoja y corre antes que `registrar-abrir`, que escucha en `document` y cierra la hoja: mover esa delegación a la fase de captura rompe el paso del id (lo cubre `escaner.test.js`).
- Borrar o deshacer el gasto no borra su documento en el acto: queda suelto y `_listar()` lo borra la próxima vez que se abre la hoja. Borrar el documento, o que no se haya podido guardar al registrar (sale un aviso), deja el `adjuntoId` en el gasto: "Ver el documento" dice que no está en este teléfono (`htmlDocumentoAusente()`), igual que con un gasto que llegó por la nube.
- Un abono o un pago repartido entre varias cuentas deja un gasto por cuenta, todos con el mismo `adjuntoId`: "Registrado" suma sus montos.
- "Pasar el cambio" busca el gasto por su `adjuntoId` o, sin documento guardado, el primero que no existía al tocar "Registrar" y llegó en los 15 minutos siguientes (`ESPERA_CAMBIO_MS`). Un gasto anotado por otro lado en esa espera podría tomarse por el del recibo; el monto y el origen igual se confirman en Transferir.
- `abrir-transferencia` recibe el monto y el origen por `data-monto` y `data-origen` (los lee `tesoreria/acciones/transferencias.js`): renombrarlos rompe "Pasar el cambio" (lo cubren `documentos-registrar-gasto.test.js` y `escaner.test.js`).
- El cambio solo se lee impreso y el cuadre es exacto (un peso de holgura): la foto real de la notaría leyó "$1.207" y quedó en "Revisa". Nada se corrige solo.

**Cambios pendientes**: LEC.6b (calidad, tiempos en teléfono, precisión con 10 a 20 recibos reales e informe final); verificar en un iPhone que `capture` abra la cámara con `Permissions-Policy: camera=()` y que "Descargar" funcione con Finko instalado; corrección de perspectiva (ADR 228 D3) si los recibos reales la piden.

**Cambios realizados**: 2026-12-17 LEC.2 (`0005175`): motor, hoja del escáner, caché del lector y CSP. 2026-12-17 LEC.3 (`2c2fb18`): interpretación de campos y su vista. 2026-12-17 LEC.4a (`2b0dda7`): "Registrar como gasto". 2026-12-17 LEC.4b (`3a2d0ed`): abono a una deuda. 2026-12-18 LEC.4c (`28d592f`): pago de un gasto fijo. 2026-12-18 LEC.5a (`d91a9a7`): guardar documentos, "Tus documentos", descargar y borrar. 2026-12-18 LEC.5b (`faece8b`): el documento unido al gasto, al abono o al pago del fijo, y "Ver el documento" desde el gasto. 2026-12-18 LEC.6a (`a125600`): limpiar la foto antes de leer y entender cualquier cuenta (detalle en CHANGELOG). 2026-12-18 LEC.7 (`c1d55aa`): lo entregado, el cambio y "Pasar el cambio".

**Observaciones**: la precisión no está validada con recibos reales (ADR 228 D9); no se publican porcentajes hasta medirlos.

---

## Los mensajes del banco: pegar o compartir

- **Objetivo**          : anotar el pago que avisa el banco (SMS, correo o notificación) sin escribir el monto: la persona pega o comparte el mensaje y Finko propone el gasto, el ingreso, el abono o el pago del fijo ([ADR 231](../DECISIONS/231-los-pagos-que-avisa-tu-banco.md)). Nada se lee en segundo plano y el texto no se guarda.
- **Estado actual**     : aplicado (MEJ.4 y MEJ.4b). Pegar en todos los teléfonos; "Compartir con Finko" solo en Android con la app instalada (iPhone no tiene `share_target`).
- **Verificado contra** : commit de MEJ.4b (2026-12-18).

**Dónde vive**

| Pieza | Archivo | Ancla |
|---|---|---|
| Entradas | `index.html`; `documentos/view.js` | `.registrar__mensaje` (`mensaje-abrir`); botón `escanear-pegar` en `htmlInicioEscaner()` |
| Campo para pegar y portapapeles | `documentos/view.js`, `index.js` | `htmlPegarMensaje()`, `_pintarPegar()`, `_pegarCopiado()`, `[data-escaner-form-mensaje]` |
| Leer el mensaje (puro) | `documentos/mensajes.js` | `interpretarMensaje()`: `_ENTRA`, `_SALE`, `_RECHAZADO`, `_RX_MONTO`, `_banco()`, `_medio()`; el comercio: `_RX_EN`, `_FIN_NOMBRE` (dónde termina, con el cierre de los bancos), `_comercio()` (`_PASARELA`, `_CIUDAD_AL_FINAL`) |
| La cuenta del banco que escribe (puro) | `documentos/mensajes.js`; `documentos/index.js` | `cuentaDelMensaje()`; `_leerTexto()` la pone en la propuesta y `_datosDelRecibo()` (view.js) la manda en `data-cuenta-id` al gasto y al ingreso |
| Categoría, ingreso y "ya lo anotaste" (puro) | `documentos/mensajes.js` | `categoriaDelComercio()`, `_CATEGORIA_POR_COMERCIO`, `propuestaDeIngreso()`, `gastoYaAnotado()` |
| La hoja con lo leído | `documentos/view.js`, `index.js` | `htmlResultadoMensaje()`, `_htmlAnotarIngreso()`, `_leerTexto()`; `_pintarResultado()` según `fuente: 'mensaje'` |
| El gasto y el ingreso que reciben los datos | `gastos/index.js`; `tesoreria/acciones/ingresos.js` | el alta de gasto marca `data-cuenta-id` en los dos caminos; `_nuevoIngresoPuntual(el)` lee `data-monto`, `data-fecha` (no futura), `data-nota` y `data-cuenta-id` |
| "Compartir con Finko" (Android) | `manifest.json`; `ui/accion-arranque.js` | `share_target` (GET, `fk_titulo`, `fk_texto`, `fk_url`); `mensajeCompartido()`, `ACCION_MENSAJE_COMPARTIDO`, `abrirMensajeCompartido()` |
| Estilos | `styles/components/domain.css` | `.escaner__mensaje`, `.escaner__recuadro` |

**Riesgos**:
- Las reglas se ajustaron con mensajes sintéticos (`tests/unit/mensajes-banco.test.js`): un banco con otra plantilla puede quedar en "No encontré un pago". Se arregla con un caso de prueba y su regla, no con otra pieza.
- `_ENTRA` se mira antes que `_SALE`: "Recibiste una transferencia" es ingreso. Cambiar el orden convierte ingresos en gastos.
- Una palabra nueva en `_FIN_NOMBRE` corta cualquier comercio que la lleve dentro ("LINEA DIRECTA" quedaría "Linea" si se sumara "LINEA"): sumar solo palabras de cierre, nunca nombres.
- `normalizarRotulo()` quita "¿?¡!": el cierre de un mensaje se reconoce por sus palabras, no por el signo.
- La hora con punto al final ("15:32.") se limpia en `mensajes.js`; `buscarHoras()` de `lector-pesos.js` no la acepta y su contrato no cambió.
- El texto compartido viaja en la dirección: `tomarAccionDeArranque()` lo borra con `?accion=` antes de cualquier render y espera los mismos gates (candado, legal, onboarding, perfil del niño).
- El destino de "Compartir" aparece cuando Chrome actualiza el manifest de la app instalada: puede tardar horas.

**Cambios pendientes**: afinar las reglas con más mensajes reales con los datos tapados; con dos cuentas del mismo banco, elegirla por los últimos dígitos (las cuentas no los guardan); el abono y el pago del fijo no reciben la cuenta; Atajos de iPhone, solo si Esteban los pide (ADR 231, alternativas).

**Cambios realizados**: 2026-12-18 MEJ.4 (`bc15a43`): pegar y compartir el mensaje del banco. 2026-12-18 MEJ.4b: el comercio de cualquier banco y la cuenta del banco que escribe (detalle en CHANGELOG).
