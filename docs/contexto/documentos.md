# Ficha de contexto: el lector de documentos (escanear recibos)

> Revisado: 2026-12-18 (LEC.5a).

> Leer recibos, facturas y comprobantes en el teléfono para registrar movimientos sin escribirlos ([ADR 228](../DECISIONS/228-lector-de-documentos-en-el-telefono.md)). Reglas de uso en [`README.md`](README.md).
>
> **Qué NO buscar acá:** el formulario de gasto que se prellena (`gastos-registro.md`); la hoja Registrar y sus tejas de destino (`sistema-visual.md`, navegación).

---

## El motor, la hoja, lo que Finko encontró, qué registrar y qué guardar

- **Objetivo**          : leer una foto o un PDF en el teléfono, sin nube, y mostrar lo que encontró (total, lugar, fecha y demás) con "Revisa" donde duda, y abrir el gasto, el abono a una deuda o el pago de un gasto fijo con esos datos. Nada se registra sin que la persona confirme. El documento se puede guardar en el teléfono sin registrar nada ([ADR 232](../DECISIONS/232-guardar-documentos-en-el-telefono.md)).
- **Estado actual**     : en evolución (LEC). Etapas 2 y 3 aplicadas; la 4 completa: "Registrar como gasto" (LEC.4a), el abono a una deuda (LEC.4b) y el pago de un gasto fijo (LEC.4c). Etapa 5: LEC.5a guarda, lista, descarga y borra documentos; falta adjuntarlos al movimiento (LEC.5b).
- **Verificado contra** : commit `d91a9a7` (2026-12-18).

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
| "Registrar como gasto" | `modules/dominio/documentos/view.js`, `logic.js` | `_htmlRegistrarGasto()`, `propuestaDeGasto()`, `_CATEGORIA_POR_LUGAR` |
| El gasto que recibe los datos | `modules/dominio/gastos/index.js` | `_nuevoGasto()` lee `data-monto`, `data-nota` y `data-revisar-monto`; `_marcarFechaGasto()` |
| "¿A qué deuda abonas?" | `modules/dominio/documentos/view.js`, `index.js` | `htmlElegirDeuda()`, `_elegirDeuda()`, `_ultimo` (la última lectura, para "Volver") |
| El abono que recibe los datos | `modules/dominio/compromisos/index.js`, `views/formularios.js` | `_abrirAbono()` lee `data-monto`, `data-fecha` y `data-nota`; `renderFormAbono(deuda, recibo)` |
| "¿Qué gasto fijo pagaste?" y "Pago de X" | `modules/dominio/documentos/view.js`, `index.js` | `htmlElegirFijo()`, `htmlRevisarFijo()`, `fechaDelPagoFijo()`, `_alCorregirValor()`; los fijos, `destinosPagoFijo()` en `ui/registrar.js` |
| El pago del fijo que recibe los datos | `modules/dominio/agenda/index.js` | `_marcarPagadoGastoFijo()` lee `data-monto` y `data-fecha` (de ese mes y no futura) |
| Montos, fechas, horas y NIT de un texto (puro, compartido) | `modules/infra/lector-pesos.js` | `buscarMontos()`, `buscarFechas()`, `buscarHoras()`, `leerNit()` |
| Lector: foto, PDF, QR, límites | `modules/dominio/documentos/motor.js` | `leerDocumento()`, `RUTAS_LECTOR`, `ErrorLector`, `MAX_BYTES` |
| Mejora de imagen y calidad (puro) | `modules/dominio/documentos/imagen.js` | `tamanoParaLeer()`, `estirarContraste()`, `evaluarCalidad()` |
| QR en un worker | `modules/dominio/documentos/qr-worker.js` | `onmessage` |
| "Guardar el documento" y "Tus documentos" | `modules/dominio/documentos/index.js`, `view.js` | `_guardar()`, `_verDocumentos()`, `_verDocumento()`, `_borrarDocumento()`; `htmlGuardado()`, `htmlDocumentos()`, `htmlDocumento()`, `datosParaGuardar()` |
| Almacén de documentos (IndexedDB `fk_adjuntos`) | `modules/infra/adjuntos.js` | `guardarAdjunto()`, `listarAdjuntos()`, `leerAdjunto()`, `borrarAdjunto()`, `borrarBaseAdjuntos()` |
| La foto comprimida que se guarda | `modules/dominio/documentos/motor.js` | `archivoParaGuardar()`, `LADO_GUARDADO` |
| "Borrar todos mis datos" también borra los documentos | `modules/dominio/config/index.js`, `modules/ui/bloqueo-acceso.js` | `borrarBaseAdjuntos()` antes de recargar |
| Caché del lector | `service-worker.js` | `LECTOR_CACHE`, `_desdeLector()`, `_purgarLectoresViejos()` |
| Librerías y su huella | `vendor/` | `vendor/README.md`, `vendor/SHA256SUMS` |
| CSP | `vercel.json` | `'wasm-unsafe-eval'` |
| Estilos | `styles/components/domain.css` | bloque "ESCÁNER DE DOCUMENTOS", `.escaner__*` |

**Recursos**: `i-camara` (nuevo), `i-doc`, `i-archive`, `i-download` e `i-trash` del sprite; Tino `factura`, `con-lupa`, `pensando` y `reserva` (`htmlTinoSol`); `progress-bar` del sistema.

**Dependencias y relaciones**: ninguna con otros dominios. Usa `ui/actions.js` (`registrarAccion`), `ui/modales.js` (`abrirModal`), `ui/confirm.js` (`confirmar`, al borrar un documento), `infra/adjuntos.js` (el almacén), `infra/a11y.js` (`announce`) e `infra/marcas.js` (`resolverMarca`, el lugar). MEJ.4 reusa `infra/lector-pesos.js`. `registrar-abrir` cierra la hoja Registrar y llama `escanear-abrir`; el mismo camino lleva del resultado a `nuevo-gasto`, `abrir-abono` y `agenda-marcar-pagado-fijo` sin importar `gastos/`, `compromisos/` ni `agenda/`. Las deudas con saldo salen de `destinosAbono()` y los fijos por pagar, de `destinosPagoFijo()` (`ui/registrar.js`). El motor y `logic.js` se cargan con `import()` al abrir la hoja; Tesseract y PDF.js, solo al leer.

**Riesgos**:
- `RUTAS_LECTOR` arma las rutas con `new URL(..., _AQUI)`: el literal `import.meta.url` dentro de `new URL()` lo reescribe Vite en las pruebas y pierde `vendor/`.
- Cambiar un archivo de `vendor/` exige regenerar `SHA256SUMS` y subir `LECTOR_CACHE`, o los teléfonos siguen con la copia vieja.
- Sin `'wasm-unsafe-eval'` en la CSP el lector no arranca: `tests/e2e/escaner.test.js` lo prueba con las cabeceras de `vercel.json`.
- En localhost el service worker no se registra (`infra/sw-register.js`): la prueba sin conexión lo registra a mano.
- La fila de Registrar cambia la lista de etiquetas que espera `tests/e2e/registrar-destinos.test.js`.
- `logic.js` se ajustó con 7 recibos sintéticos (los de `documentos-logic.test.js`): con recibos reales puede fallar. Las palancas son los rótulos del total y `_NO_TOTAL`.
- El total del QR de la DIAN manda sobre el del texto. Sin rótulo, el mayor monto se propone con "Revisa".
- Cambiar el contrato de `lector-pesos.js` rompe al lector y a MEJ.4.
- `_nuevoGasto()`, `_abrirAbono()` y `_marcarPagadoGastoFijo()` reciben los `data-*` del botón: renombrarlos en `gastos/`, `compromisos/` o `agenda/` rompe el registro desde un recibo (lo cubren `documentos-registrar-gasto.test.js` y `escaner.test.js`).
- El pago del fijo no tiene formulario propio: "Pago de X" es su confirmación. Con una sola cuenta, "Pagar" registra de una vez; con varias, sale la hoja de la cuenta. Los fijos en otra moneda no se ofrecen (piden la tasa, MON.1).
- Un documento en otra moneda no ofrece registrar: Finko lleva pesos y no convierte.
- Los documentos no están en el respaldo JSON ni en la nube (ADR 232 D5): cambiar de teléfono los pierde, salvo los que la persona descargue.
- `borrarTodo()` (`core/storage.js`) no toca `fk_adjuntos`: sus dos llamadores llaman también `borrarBaseAdjuntos()`. Un llamador nuevo debe hacer lo mismo.
- La vista de un documento guardado es `data:` porque la CSP no permite imágenes `blob:`; la descarga sí usa `blob:` y se suelta al salir (`_soltarDescarga()`).
- Subir la versión de `fk_adjuntos` exige un `onupgradeneeded` que solo cree lo que falta.

**Cambios pendientes**: LEC.5b (adjuntar el documento al gasto, abono o pago al registrar, con la casilla marcada por defecto, y verlo desde el movimiento); verificar en un iPhone que `capture` abra la cámara con `Permissions-Policy: camera=()` y que "Descargar" funcione con Finko instalado; corrección de perspectiva (ADR 228 D3) si los recibos reales la piden.

**Cambios realizados**: 2026-12-17 LEC.2 (`0005175`): motor, hoja del escáner, caché del lector y CSP. 2026-12-17 LEC.3 (`2c2fb18`): interpretación de campos y su vista. 2026-12-17 LEC.4a (`2b0dda7`): "Registrar como gasto". 2026-12-17 LEC.4b (`3a2d0ed`): abono a una deuda. 2026-12-18 LEC.4c (`28d592f`): pago de un gasto fijo. 2026-12-18 LEC.5a (`d91a9a7`): guardar documentos, "Tus documentos", descargar y borrar (detalle en CHANGELOG).

**Observaciones**: la precisión no está validada con recibos reales (ADR 228 D9); no se publican porcentajes hasta medirlos.
