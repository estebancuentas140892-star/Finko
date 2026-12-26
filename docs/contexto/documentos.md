# Ficha de contexto: el lector de documentos (escanear recibos)

> Revisado: 2026-12-21 (lo que sirve de la factura).

> Leer recibos, facturas y comprobantes en el teléfono para registrar movimientos sin escribirlos ([ADR 228](../DECISIONS/228-lector-de-documentos-en-el-telefono.md)). Reglas de uso en [`README.md`](README.md).
>
> **Qué NO buscar acá:** el formulario de gasto que se prellena (`gastos-registro.md`); la hoja Registrar y sus tejas de destino (`sistema-visual.md`, navegación).

---

## El motor, la hoja, lo que Finko encontró, qué registrar y qué guardar

- **Objetivo**          : leer una foto o un PDF en el teléfono, sin nube, y mostrar lo que encontró (total, lugar, fecha y demás) con "Revisa" donde duda, y abrir el gasto, el abono a una deuda o el pago de un gasto fijo con esos datos. Nada se registra sin que la persona confirme. El documento se puede guardar en el teléfono sin registrar nada, o quedar unido al gasto que se registra con él ([ADR 232](../DECISIONS/232-guardar-documentos-en-el-telefono.md)).
- **Estado actual**     : en evolución (LEC). Etapas 2 y 3 aplicadas; la 4 completa: "Registrar como gasto" (LEC.4a), el abono a una deuda (LEC.4b) y el pago de un gasto fijo (LEC.4c). Etapa 5 completa: LEC.5a guarda, lista, descarga y borra documentos; LEC.5b los une al gasto, el abono o el pago del fijo que se registra desde el recibo. LEC.6a lee fotos difíciles (las limpia antes de leer) y cualquier cuenta por su código de barras de pago o sus rótulos ([ADR 234](../DECISIONS/234-leer-documentos-reales.md)). LEC.7 lee lo entregado y el cambio, y ofrece pasar el cambio a otra cuenta (ADR 228 D11). LEC.8: con internet, con cuenta o sin ella (sesión anónima propia), la foto la lee Qwen3.8-27B (gratis en Groq) desde la función `leer-recibo` de Supabase y Tesseract queda para sin conexión ([ADR 241](../DECISIONS/241-leer-recibos-con-ia-abierta.md), se activa al publicar la función). El extracto del banco en PDF se reconoce y abre su lista para agregar movimientos ([ADR 264](../DECISIONS/264-leer-el-extracto-del-banco.md)). Sigue LEC.6b (calidad e informe).
- **Verificado contra** : commit del ADR 264 (2026-12-21). Antes: ADR 257, corpus LEC.6b, LEC.8, `59763a3` (LEC.7).

**Dónde vive**

| Pieza | Archivo | Ancla |
|---|---|---|
| Entrada en Registrar | `index.html` | `.registrar__escanear`, `data-target-action="escanear-abrir"` |
| Hoja y los dos `input` de archivo | `index.html` | `#modal-escaner`, `#escaner-input-camara`, `#escaner-input-archivo` |
| Acciones y ciclo de una lectura | `modules/dominio/documentos/index.js` | `initDocumentos()`, `_leer()`, `_turno`, `_cancelar()` |
| Estados de la hoja | `modules/dominio/documentos/view.js` | `htmlInicioEscaner()`, `htmlLeyendo()`, `htmlResultado()`, `htmlErrorEscaner()` |
| Mensajes de error y de calidad | `modules/dominio/documentos/view.js` | `MENSAJES_ERROR`, `CONSEJOS_CALIDAD`, `avisosDeLectura()` |
| Lo que Finko encontró (total y filas) | `modules/dominio/documentos/view.js` | `_htmlHallado()`, `filasDelDocumento()`, `MEDIOS_PAGO` |
| Interpretación de campos (puro) | `modules/dominio/documentos/logic.js` | `interpretarDocumento()`, `leerQrDian()`, `_NO_TOTAL`; el efectivo, `_totalConEfectivo()`; el NIT del lugar, `_lineaDelNit()`, `_PIE_DEL_PROGRAMA` |
| Una cuenta: código de barras, rótulos, empresa y referencia (puro) | `modules/dominio/documentos/logic.js` | `leerCodigoDeRecaudo()`, `_CLASES_CUENTA`, `_montoDeLinea()`, `_alFinal()`, `_empresaQueCobra()`, `_referenciaConCodigo()` |
| "Registrar como gasto" | `modules/dominio/documentos/view.js`, `logic.js` | `_htmlRegistrarGasto()`, `propuestaDeGasto()`, `_CATEGORIA_POR_LUGAR` |
| Lo entregado y el cambio (puro) | `modules/dominio/documentos/logic.js` | `_entregadoYCambio()` con `_ROTULO_ENTREGADO` y `_ROTULO_CAMBIO` (los mismos de `_pagadoEnEfectivo()`); `propuestaDeGasto().cambio` |
| "El cambio quedó en otra cuenta" y la transferencia del cambio | `documentos/view.js`, `index.js`; `tesoreria/acciones/transferencias.js` | `htmlCasillaCambio()`, `data-cambio`; `_prepararCambio()`, `_ofrecerCambio()` (observa `#modal-gasto`), `_cambio`; `abrir-transferencia` con `data-monto`, `data-origen-id`, `data-nota` y `data-intro` |
| El gasto que recibe los datos | `modules/dominio/gastos/index.js` | `_nuevoGasto()` lee `data-monto`, `data-nota` y `data-revisar-monto`; `_marcarFechaGasto()` |
| "¿A qué deuda abonas?" | `modules/dominio/documentos/view.js`, `index.js` | `htmlElegirDeuda()`, `_elegirDeuda()`, `_ultimo` (la última lectura, para "Volver") |
| El abono que recibe los datos | `modules/dominio/compromisos/index.js`, `views/formularios.js` | `_abrirAbono()` lee `data-monto`, `data-fecha` y `data-nota`; `renderFormAbono(deuda, recibo)` |
| "¿Qué gasto fijo pagaste?" y "Pago de X" | `modules/dominio/documentos/view.js`, `index.js` | `htmlElegirFijo()`, `htmlRevisarFijo()`, `fechaDelPagoFijo()`, `_alCorregirValor()`, `cambiaCadaMes()` y `textoDelValorFijo()` (ADR 257); los fijos, `destinosPagoFijo()` en `ui/registrar.js` |
| El pago del fijo que recibe los datos | `modules/dominio/agenda/index.js` | `_marcarPagadoGastoFijo()` lee `data-monto` y `data-fecha` (de ese mes y no futura); con `data-actualizar-valor` deja ese valor en el fijo y `_avisarValorNuevo()` ofrece Deshacer (ADR 257) |
| Montos, fechas, horas y NIT de un texto (puro, compartido) | `modules/infra/lector-pesos.js` | `buscarMontos()`, `buscarFechas()`, `buscarHoras()`, `leerNit()` |
| Lector: foto, PDF, QR, límites | `modules/dominio/documentos/motor.js` | `leerDocumento()`, `RUTAS_LECTOR`, `ErrorLector`, `MAX_BYTES` |
| Mejora de imagen y calidad (puro) | `modules/dominio/documentos/imagen.js` | `tamanoParaLeer()`, `estirarContraste()`, `evaluarCalidad()` |
| Limpiar la foto antes de leer (puro; el motor la dibuja) | `imagen.js`, `motor.js` | `zonaDelPapel()`, `limpiarParaLeer()` (`tintaLocal()`, `trazosQueEstorban()`, `aplanarLuz()`, `estirarPorFranjas()`, `fondoEnLaOrilla()`), `escalaPorLetra()`, `modoDePagina()`, `trozosParaLeer()`, `inclinacion()`; `_limpiarParaOcr()`, `_ocrPorTrozos()`, `_enderezado()` |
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

**Dependencias y relaciones**: ninguna con otros dominios. Usa `ui/actions.js` (`registrarAccion`), `ui/modales.js` (`abrirModal`), `ui/confirm.js` (`confirmar`, al borrar un documento), `ui/toast.js` (si no se pudo guardar al registrar), `infra/adjuntos.js` (el almacén), `infra/crud.js` (`genId`, el id del documento antes de guardarlo), `state:change` de `gastos` (para unir el documento), `infra/a11y.js` (`announce`) e `infra/marcas.js` (`resolverMarca`, el lugar). MEJ.4 reusa `infra/lector-pesos.js`. `registrar-abrir` cierra la hoja Registrar y llama `escanear-abrir`; el mismo camino lleva del resultado a `nuevo-gasto`, `abrir-abono` y `agenda-marcar-pagado-fijo` sin importar `gastos/`, `compromisos/` ni `agenda/`; y de vuelta, "Ver el documento" de `gastos/detalle.js` abre la hoja sin importar `documentos/`. Las deudas con saldo salen de `destinosAbono()` y los fijos por pagar, de `destinosPagoFijo()` (`ui/registrar.js`). El motor y `logic.js` se cargan con `import()` al abrir la hoja; Tesseract y PDF.js, solo al leer.

**Riesgos**:
- `RUTAS_LECTOR` arma las rutas con `new URL(..., _AQUI)`: el literal `import.meta.url` dentro de `new URL()` lo reescribe Vite en las pruebas y pierde `vendor/`.
- Cambiar un archivo de `vendor/` exige regenerar `SHA256SUMS` y subir `LECTOR_CACHE`, o los teléfonos siguen con la copia vieja.
- Sin `'wasm-unsafe-eval'` en la CSP el lector no arranca: `tests/e2e/escaner.test.js` lo prueba con las cabeceras de `vercel.json`.
- En localhost el service worker no se registra (`infra/sw-register.js`): la prueba sin conexión lo registra a mano.
- La fila de Registrar cambia la lista de etiquetas que espera `tests/e2e/registrar-destinos.test.js`.
- La foto se lee por trozos de `TROZO_EN_LETRAS` letras (2026-12-19): un trozo muy corto pierde contexto y uno largo vuelve a desordenarse. Para medir un cambio, comparar con el texto real en varias versiones de la misma foto: una sola varía tanto como el cambio.
- Una foto reenviada por WhatsApp llega comprimida y el lector saca otro texto que con la original de la cámara (2026-12-19): probar las dos. `_PALABRAS_DE_LUGAR` repara a una letra solo esas 26 palabras; `_fechaDeTiquete()` solo con la hora al lado; sin año limpio, pone el de hoy (o el anterior).
- `logic.js` e `imagen.js` se ajustaron con 3 documentos reales (una foto de notaría, dos cuentas en PDF, que no están en el repo) y los sintéticos de las pruebas: con otros documentos pueden fallar. Las palancas: los rótulos del total, `_NO_TOTAL`, `_CLASES_CUENTA` y los topes de `trazosQueEstorban()`.
- Limpiar la foto suma de 0,3 a 2 s en escritorio; en teléfono no está medido (LEC.6b). El QR se busca en la imagen sin limpiar: uno cruzado por un trazo no se lee.
- En una cuenta, un rótulo fuerte al final de su línea toma el monto con `$` de la línea de abajo y gana el mayor "total a pagar": un PDF con otro orden de columnas puede dar otro valor, que queda de alternativa. Con el código de barras de pago no hay duda.
- El total del QR de la DIAN manda sobre el del texto. Sin rótulo, el mayor monto se propone con "Revisa".
- En un recibo en efectivo, lo entregado (el mayor leído) menos el cambio corrige un total que no cuadra solo si otra línea trae ese mismo valor; sin ese testigo, no toca nada. Un total ya confirmado (subtotal, productos, QR) no se cruza.
- Lo escrito a mano (montos de un talonario) Tesseract no lo lee: sin internet, el total queda para escribirlo. Se probó PaddleOCR (PP-OCRv4, unos 16 MB más el motor) con una factura real: leyó lo impreso pero no el total a mano; no se adoptó (2026-12-19). Con internet lo lee la IA (LEC.8).
- Sin IVA, un total a un dígito de la base exenta se cambia por la base (`_totalConLaBaseExenta()`); con dos entregados distintos y sin cambio impreso gana el menor que alcanza. Las dos cosas salen con "Revisa" (2026-12-19).
- La colilla (2026-12-19): `_ultimo.editando` dice qué casilla está abierta. Enter y Escape de la casilla se atienden en captura en `#modal-escaner`, con `preventDefault`: si no, `ui/teclado.js` no envía y Chrome toma Escape como el atrás (CloseWatcher) y cierra la hoja. Al cerrar la casilla se borra `data-cambios` del overlay (ADR 142 D8).
- `fondoEnLaOrilla()` borra una orilla de más de una letra de ancho con un 35 % oscuro por franja: un texto en bloque pegado al borde podría caer ahí. Se midió con una sola foto real.
- Cambiar el contrato de `lector-pesos.js` rompe al lector y a MEJ.4.
- LEC.7: el cambio espera a que `#modal-gasto` se cierre (aria-hidden) y toma el gasto nuevo que no estaba al tocar "Registrar como gasto". Cambiar el id de esa hoja, o abrir otra hoja encima antes de cerrarla, deja el cambio sin ofrecer. La transferencia se abre un `setTimeout` después: abrirla mientras la hoja del gasto suelta el foco rompe la trampa de foco.
- LEC.7: un rótulo de efectivo o de cambio sin monto en su línea toma el de la línea de abajo si no tiene letras. Un recibo con otro orden puede dar un cambio que no cuadra: sale con "Revisa" y la transferencia se corrige en su formulario.
- `_nuevoGasto()`, `_abrirAbono()` y `_marcarPagadoGastoFijo()` reciben los `data-*` del botón: renombrarlos en `gastos/`, `compromisos/` o `agenda/` rompe el registro desde un recibo (lo cubren `documentos-registrar-gasto.test.js` y `escaner.test.js`).
- El pago del fijo no tiene formulario propio: "Pago de X" es su confirmación. En una cuenta de servicios, Internet y TV o Celular, pagar deja el valor nuevo en el fijo (ADR 257); en el resto, el fijo sigue con el suyo. Con una sola cuenta, "Pagar" registra de una vez; con varias, sale la hoja de la cuenta. Los fijos en otra moneda no se ofrecen (piden la tasa, MON.1).
- Un documento en otra moneda no ofrece registrar: Finko lleva pesos y no convierte.
- Los documentos no están en el respaldo JSON ni en la nube (ADR 232 D5): cambiar de teléfono los pierde, salvo los que la persona descargue.
- `borrarTodo()` (`core/storage.js`) no toca `fk_adjuntos`: sus dos llamadores llaman también `borrarBaseAdjuntos()`. Un llamador nuevo debe hacer lo mismo.
- La vista de un documento guardado es `data:` porque la CSP no permite imágenes `blob:`; la descarga sí usa `blob:` y se suelta al salir (`_soltarDescarga()`).
- Subir la versión de `fk_adjuntos` exige un `onupgradeneeded` que solo cree lo que falta.
- El documento se guarda al tocar el botón que registra, antes de confirmar el formulario (D6): si la persona cancela, queda guardado solo, sin "Registrado". Se une al gasto cuando `state:change` de `gastos` trae uno con su `adjuntoId`.
- `_prepararDocumento()` escucha clics en la hoja y corre antes que `registrar-abrir`, que escucha en `document` y cierra la hoja: mover esa delegación a la fase de captura rompe el paso del id (lo cubre `escaner.test.js`).
- Borrar o deshacer el gasto no borra su documento en el acto: queda suelto y `_listar()` lo borra la próxima vez que se abre la hoja. Borrar el documento, o que no se haya podido guardar al registrar (sale un aviso), deja el `adjuntoId` en el gasto: "Ver el documento" dice que no está en este teléfono (`htmlDocumentoAusente()`), igual que con un gasto que llegó por la nube.
- Un abono o un pago repartido entre varias cuentas deja un gasto por cuenta, todos con el mismo `adjuntoId`: "Registrado" suma sus montos.

**Cambios pendientes**: extracto (ADR 264): PDF con contraseña, Excel/CSV del banco, tarjeta de crédito y afinar con extractos de otros bancos; desplegar `leer-recibo` con las instrucciones del corpus y volver a leer el corpus con IA; Tesseract pierde la línea grande y suelta del total y las columnas de un tiquete angosto (7 de 24 totales en el corpus); LEC.6b (tiempos y memoria en teléfono, 320 a 430 px, sin conexión e informe final); verificar en un iPhone que `capture` abra la cámara con `Permissions-Policy: camera=()` y que "Descargar" funcione con Finko instalado; corrección de perspectiva (ADR 228 D3) si los recibos reales la piden.

**Cambios realizados**: 2026-12-17 LEC.2 (`0005175`): motor, hoja del escáner, caché del lector y CSP. 2026-12-17 LEC.3 (`2c2fb18`): interpretación de campos y su vista. 2026-12-17 LEC.4a (`2b0dda7`): "Registrar como gasto". 2026-12-17 LEC.4b (`3a2d0ed`): abono a una deuda. 2026-12-18 LEC.4c (`28d592f`): pago de un gasto fijo. 2026-12-18 LEC.5a (`d91a9a7`): guardar documentos, "Tus documentos", descargar y borrar. 2026-12-18 LEC.5b (`faece8b`): el documento unido al gasto, al abono o al pago del fijo, y "Ver el documento" desde el gasto. 2026-12-18 LEC.6a (`a125600`): limpiar la foto antes de leer y entender cualquier cuenta (detalle en CHANGELOG). 2026-12-18 (`b3ba968`): la factura de la notaría en foto, el efectivo cruza el total y el NIT del pie no cuenta (detalle en CHANGELOG). 2026-12-18 LEC.7 (`59763a3`): lo entregado, el cambio y su transferencia a otra cuenta. 2026-12-19 LEC.8: leer la foto con IA abierta cuando hay internet y sesión. 2026-12-19: la IA lee sin cuenta, con una sesión anónima que Finko crea sola. 2026-12-19 LEC.6b: corpus de facturas reales con los dos lectores (`tests/unit/datos/lector-corpus.json`) y lo que destapó (detalle en CHANGELOG). 2026-12-21 ADR 257: la cuenta que cambia cada mes deja su valor nuevo en el fijo. 2026-12-20 CUO.1 ([ADR 244](../DECISIONS/244-compras-a-cuotas-dichas-y-a-la-vista.md)): lo dicho entiende las cuotas y la tarjeta (`tarjetaDelDictado`), y la colilla suma "Con" y "Cuotas". 2026-12-21 ([ADR 258](../DECISIONS/258-lo-que-sirve-de-la-factura.md)): `propuestaDeGasto()` manda `compra` (hora, lo entregado, número y NIT con dígito válido) y "Registrar como gasto" la lleva en `data-compra-*`. 2026-12-21 ([ADR 263](../DECISIONS/263-el-negocio-arriba-en-la-factura.md)): `compra.negocio` con el lugar; corregir "Lugar" de un mensaje lo cambia también. 2026-12-21 ([ADR 264](../DECISIONS/264-leer-el-extracto-del-banco.md)): el PDF del extracto del banco abre su propia hoja (`documentos/extracto.js`, `filasDeTextoPdf()` con la `x` de cada trozo).

**Observaciones**: la precisión no está validada con recibos reales (ADR 228 D9); no se publican porcentajes hasta medirlos.

---

## Los mensajes del banco: pegar o compartir

- **Objetivo**          : anotar el pago que avisa el banco (SMS, correo o notificación) sin escribir el monto: la persona pega o comparte el mensaje y Finko propone el gasto, el ingreso, el abono o el pago del fijo ([ADR 231](../DECISIONS/231-los-pagos-que-avisa-tu-banco.md)). Nada se lee en segundo plano y el texto no se guarda.
- **Estado actual**     : aplicado (MEJ.4 y MEJ.4b). Pegar en todos los teléfonos; "Compartir con Finko" solo en Android con la app instalada (iPhone no tiene `share_target`).
- **Verificado contra** : BUG-051 (2026-12-24, SW v1080). Antes: ADR 255, MEJ.4b.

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

**Cambios realizados**: 2026-12-18 MEJ.4 (`bc15a43`): pegar y compartir el mensaje del banco. 2026-12-18 MEJ.4b: el comercio de cualquier banco y la cuenta del banco que escribe (detalle en CHANGELOG). 2026-12-21 ([ADR 255](../DECISIONS/255-el-mensaje-de-cualquier-empresa.md)): "Un mensaje que te llegó" de cualquier empresa; la que lo manda es quien cobra (`empresaDicha()`). 2026-12-24 BUG-051: un retiro abre "Retirar efectivo", no un gasto.

---

## Cuéntale a Finko: lo dicho, en su apartado

- **Objetivo**          : anotar un gasto diciéndolo ("ayer gasté 120.000 pesos en el supermercado con mi mamá"): Finko saca el valor, la fecha, la categoría y la nota, y lo pone en su apartado (gasto, pago de un fijo, abono, gasto fijo nuevo, deuda nueva, ingreso o ingreso fijo), que abre su formulario lleno, en la factura ([ADR 242](../DECISIONS/242-cuentale-a-finko.md), [ADR 243](../DECISIONS/243-cuentale-a-finko-en-cada-apartado.md), [ADR 245](../DECISIONS/245-cada-apartado-con-su-forma.md)). Reglas en el teléfono, sin IA; lo dicho no se guarda.
- **Estado actual**     : aplicado (DIC.1, DIC.1b, DIC.3, DIC.4, DIC.5). Lo dicho abre de una vez la factura de su apartado; la del gasto, completa y sin preguntas (en qué fue y necesidad o deseo los pone Finko); la colilla ya no vuelve: lo dicho, el aviso, "¿Va en otro lado?" y "Decirlo otra vez" van en una franja bajo el título de la factura ([ADR 248](../DECISIONS/248-de-lo-dicho-a-la-factura-en-un-paso.md), [ADR 256](../DECISIONS/256-un-solo-formulario-al-hablar.md)). Tres botones: "Hablar" (API de voz del navegador donde exista), "Escanear un recibo" y "Pegar un mensaje"; "Listo" solo con texto escrito; "Escribir a mano" al final. Deudas y Por pagar preguntan antes qué es (entidad, persona o fijo). Puerta de Gastos, Por pagar (Fijos y Deudas) e Ingresos. Reconoce la empresa que cobra (Claro, EPM, Tigo) y la lleva a su fijo.
- **Verificado contra** : commit del ADR 256 (2026-12-21). Antes: ADR 253. Antes: DIC.5b, DIC.5. Antes: PRU.1, el arreglo del micrófono y DIC.4.

**Dónde vive**

| Pieza | Archivo | Ancla |
|---|---|---|
| Entrada (D4) | `index.html`; `documentos/view.js` | `gasto-elegir-forma`: "Registrar gasto" de `#sec-gast` (y el botón central) y la teja `data-kind="gasto"` de Registrar; debajo de `htmlDictar()`, `dictar-escanear` y `[data-escaner-a-mano]` (al formulario) |
| Entrada de Por pagar e Ingresos (ADR 243 D3) | `compromisos/index.js`; `tesoreria/views/ingresos.js`; `documentos/index.js` | `_elegirTipoNuevo()` emite `dictado:abrir` (`contexto` y `aMano: 'comp-elegir-tipo-nuevo-mano'`); `dictar-abrir` con `data-contexto="ingreso"` en `renderAltasIngreso()` y el vacío; `_puerta`, `DICTAR_SEGUN` (view.js) |
| La pregunta antes de hablar (ADR 245 D2) | `documentos/view.js`, `index.js`, `apartado.js` | `PREGUNTA_ANTES`, `htmlAntesDeDictar()`, `dictar-elegir-tipo` (`_elegirTipoDictado()`); `_puerta.aManoTipo` a `comp-elegir-tipo-nuevo-ir`; `apartadoDelDictado({ tipoDeuda })` |
| El orden del escáner por sección (ADR 245 D3) | `documentos/view.js` | `_accionesDelRecibo()`, `pareceFijo()`; `htmlResultado({ contexto })` con `_puerta.contexto` |
| Recuadro y "Hablar" | `documentos/view.js`, `index.js` | `htmlDictar()`, `_pintarDictar()`, `_alternarEscucha()` (`_Reconocedor()`, `_AVISO_VOZ`, `_soltarMicrofono()`), `[data-escaner-form-dictado]` |
| Entender lo dicho (puro) | `documentos/dictado.js` | `interpretarDictado()`: `_numeros()` (palabras y cifras, `_MULTIPLOS`, `_sigueElNumero()`), `_monto()`, `_fecha()`, `_lugar()`, `_compania()`, `_CATEGORIA_POR_PALABRA`; `propuestaDelDictado()` |
| El apartado (puro) | `documentos/apartado.js` | `apartadoDelDictado()` (el orden de D1), `otrosApartados()`, `frecuenciaDicha()`, `diaDicho()`, `fijoDicho()` (`_FIJO_POR_PALABRA`), `nombradoEnLaFrase()`, `_DEBE`, `_ENTIDADES`, `_RELACION`, `_persona()`, `_cuota()`; `fijoDelDocumento()` (D4); `valoresDichos()` en `dictado.js` |
| La empresa que cobra (D5) | `documentos/apartado.js`, `index.js`, `view.js` | `empresaDicha()` (`MARCAS`, `_RAZON_SOCIAL`, `_CLARO_EMPRESA`, `_DEL_CELULAR`); `_fijos()` suma `marca` y `empresa`; `fijoDeLaCuenta` en `htmlResultado()`; fila "Empresa" de `_colillaDelApartado()`; `data-marca` a `_nuevoGastoFijo({ marcaId })` |
| La colilla y "¿Va en otro lado?" | `documentos/view.js`, `index.js` | `htmlResultadoDictado()`, `_colillaDelApartado()`, `NOMBRE_APARTADO`; `_leerDictado()`, `dictar-apartado`; `_pintarResultado()` según `fuente: 'dictado'` |
| En qué fue y necesidad o deseo de lo dicho (ADR 248 D3, puro) | `documentos/dictado.js`; `documentos/view.js`; `gastos/index.js` | `detalleDelDictado()` (`_SUB_POR_PALABRA`, `_DICHO_NECESIDAD`, `_DICHO_DESEO`, `_DESEO_SI_NO_SE_DICE`); `propuestaDelDictado()` pone Otros sin categoría; `_htmlRegistrarGasto({ aLaFactura })`; `_nuevoGasto()` con `data-a-la-factura` |
| Directo a la factura y su franja (ADR 248, 254) | `documentos/index.js`; `documentos/view.js` | `_irALaFactura()` (toca el `.btn-primary` de la colilla), `_ponerFranja()` tras `.modal__header`, `_quitarFranja()`, `_hojaDicha` (copia de lo dicho y su puerta); `htmlFranjaDicho()` |
| Los formularios que reciben los datos | `compromisos/index.js`; `tesoreria/acciones/ingresos.js`; `ui/preguntas.js` | `comp-nuevo-fijo-con-datos` (`_nuevoGastoFijoConDatos()`), `comp-nueva-deuda-con-datos` (`_nuevaDeudaConDatos()`); `_ponerIngresoSabido()`; `data-preguntas-inicio="pendiente"` |
| Estilos | `styles/components/domain.css`; `styles/identidad.css` | `.escaner__boton--escuchando` (borde que late; quieto con movimiento reducido), `.escaner__apartado`, `.escaner__otro-lado`; `.ingresos-vacio__voz` |

**Riesgos**:
- `_FIN_DEL_LUGAR` corta el lugar en palabras comunes ("donde", "de", "con"): "en Donde Juan" no saca lugar. Sumar ahí solo conectores, nunca nombres.
- La "y" une números solo en "treinta y cinco" o "y medio" (`_sigueElNumero()`): si se afloja, "50 mil y 20 mil" vuelve a dar 70.000.
- Chrome trae `SpeechRecognition` sin prefijo y se prefiere a `webkitSpeechRecognition`: una prueba que simule la voz debe cambiar los dos.
- En el iPhone instalado, la API puede responder `service-not-allowed`: la hoja manda al teclado, no reintenta.
- `vercel.json` debe dejar `microphone=(self)` en `Permissions-Policy`: con `microphone=()` "Hablar" falla siempre con `not-allowed` (pasó hasta 2026-12-20). Lo cuida `dictado.test.js`. Cambiar una cabecera pide bump del SW: la página guardada conserva las viejas.
- Con `not-allowed`, `_pedirMicrofono()` pregunta el permiso una vez por toque (`_yaPidioPermiso`) y reintenta con `reintento: true`; si la voz se niega con permiso dado, el aviso es `voz-negada`. Sin verificar aún en un Android real.
- "Escribir a mano" (en "dictar" y en el resultado) lleva el mismo `data-target-action` que el botón de crear: para el botón del resultado usar `[data-escaner-registra]`.
- `_nuevaDeudaConDatos()` llena el formulario antes de `abrirModal()`: el armazón de preguntas se monta al abrir y calcula "pendiente" con lo puesto. Llenarlo después lo abre en la primera pregunta.
- La pista de la pestaña sale de `filtroDeLente()`. En Deudas y Por pagar la hoja pregunta el tipo antes de hablar (ADR 245 D2): `_puerta.contexto` queda en `deuda-entidad`, `deuda-personal` o `fijo`; a `apartadoDelDictado()` llega como `contexto: 'deuda'` más `tipoDeuda`.
- "Listo" se muestra con el evento `input` del recuadro: lo que escribe "Hablar" no lo dispara (la voz lee sola al terminar).
- Las entidades de `_ENTIDADES` no salen de `BANCOS_CO`: un banco nuevo va en los dos.
- Un banco con `tambienCobra` (Mercado Pago, PayPal) es una cuenta solo con "con", "en" o "desde": su nombre también sale en las compras ([ADR 315](../DECISIONS/315-los-bancos-para-escoger.md) D3).
- La persona de una deuda se reconoce con "mi" o con mayúscula: dicho en minúscula ("le debo a juan") queda sin nombre y el formulario lo pregunta.
- "Claro" dicho cuenta como la empresa solo con `_CLARO_EMPRESA` ("la de Claro", "pagué Claro"); sin eso, la palabra se quita antes de buscar el fijo por nombre. Una empresa nueva con nombre de palabra común necesita la misma regla.
- Un fijo con la empresa en su nombre o en "¿Cuál plataforma?" gana sobre el nombrado: con dos fijos de Claro (internet y celular), decide el nombre.
- ADR 248: el salto toca el primer `.btn-primary` de `.escaner__acciones`. Un botón primario nuevo antes del de la colilla cambiaría el destino. `_nuevoGasto()` lee `data-a-la-factura`, `data-subcategoria-id` y `data-caracter`: renombrarlos rompe la factura completa. Un id de `_SUB_POR_PALABRA` que no esté en `SUBCATEGORIAS_GASTO` no marca nada y la factura vuelve a preguntar. ADR 254: la franja vive tras `.modal__header` de la hoja que abre; un formulario que repinte su cabecera la borraría.

**Cambios pendientes**: verlo en un iPhone y un Android reales; varios gastos en una frase; afinar las palabras de categoría y de apartado con frases reales; unir el documento escaneado al gasto fijo creado con él.

**Cambios realizados**: 2026-12-19 DIC.1: Cuéntale a Finko. 2026-12-19 DIC.1b: la voz es la puerta del gasto nuevo. 2026-12-20 DIC.3: cada apartado y su factura, y la empresa que cobra. 2026-12-20 DIC.4: cada apartado con su forma (detalle en CHANGELOG). 2026-12-20: "Hablar" ya usa el micrófono (`Permissions-Policy` lo bloqueaba) y, con `not-allowed`, pide el permiso con `getUserMedia`. 2026-12-20 PRU.1: la factura de EPM o Claro dicha en Gastos va al gasto fijo nuevo, como en el escáner. 2026-12-20 DIC.5 ([ADR 248](../DECISIONS/248-de-lo-dicho-a-la-factura-en-un-paso.md)): de lo dicho a la factura en un paso. 2026-12-20 DIC.5b (D3): la factura del gasto dicho abre completa, sin preguntas. 2026-12-20 ([ADR 253](../DECISIONS/253-finko-llena-y-la-persona-corrige.md)): el ingreso fijo y la deuda dichos salen completos (`diaSinDecir()`). 2026-12-20 ([ADR 256](../DECISIONS/256-un-solo-formulario-al-hablar.md)): un solo formulario al hablar, la colilla no vuelve.
