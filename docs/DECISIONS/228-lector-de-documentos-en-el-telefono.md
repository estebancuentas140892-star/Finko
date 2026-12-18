# ADR 228 - Lector de documentos en el teléfono, gratuito y sin nube

**Estado:** Aceptada. D1 a D8 aplicadas en la Etapa 2 (motor y hoja del escáner, 2026-12-17). La Etapa 3 (2026-12-17) aplica la parte de D9 que propone los campos; la Etapa 4 abre el gasto (LEC.4a), el abono a una deuda (LEC.4b) y el pago de un gasto fijo (LEC.4c) con lo leído; la Etapa 5 aplica D10 con el [ADR 232](232-guardar-documentos-en-el-telefono.md) (LEC.5a guarda, lista y borra; LEC.5b adjunta al movimiento). D11 (lo entregado y el cambio) aplicada en LEC.7 (2026-12-18).
**Fecha:** 2026-12-17
**Autores:** Esteban (pedido y reglas: solo herramientas gratuitas, ningún servicio con cobro por consumo ni tarjeta, ningún documento enviado a terceros, nada registrado sin confirmación, ninguna precisión inventada); Claude Opus 5.5 (auditoría, prueba y implementación).
**Relación:** Agrega una fila a la hoja Registrar ([ADR 024](024-reorganizacion-navegacion-movil.md) D2) sin tocar su lógica de destinos. El almacenamiento de D10 es la base de la tarjeta MEJ.7 (adjuntos). Cambia la CSP de `vercel.json` (D7) y suma dependencias distribuidas con la app (D2, [SECURITY.md](../SECURITY.md)). Sin migración de datos: no escribe en `fk_v1`.

---

## Contexto

Esteban pidió escanear recibos, facturas y comprobantes de pago para registrar movimientos sin escribirlos, con tres reglas: herramientas gratuitas y sin cobros sorpresa, los documentos financieros bajo control de la persona, y nada registrado sin que ella lo confirme. La app no podía perder velocidad de arranque ni la operación sin conexión.

La auditoría encontró que Finko no tenía ninguna pieza para imágenes, adjuntos ni archivos binarios: todo vive en `localStorage` como JSON. La hoja Registrar es la puerta de entrada de todo movimiento, y el formulario de gasto ya sabe prellenarse (`_prellenarCamposGasto`).

## Decisión

### D1. Todo se lee en el teléfono

El reconocimiento de texto corre en el navegador, dentro de un Web Worker. Ningún documento sale del teléfono.

Descartados:
- **APIs de OCR en la nube** (Google Vision, AWS Textract, Azure Document Intelligence, OCR.space, Mindee, Veryfi y similares): cobran por documento o piden tarjeta para empezar, y envían el documento a un tercero. Las dos cosas las prohibió Esteban.
- **Modelos de lenguaje con visión** (Claude, Gemini, GPT): cobro por consumo y el documento sale del teléfono.
- **Servidor propio con OCR**: rompería la regla 3 del ADN y tendría costo de hosting.

### D2. Librerías copiadas en `vendor/`, con huella

| Carpeta | Librería | Versión | Licencia | Descarga (gzip) |
|---|---|---|---|---|
| `vendor/ocr/` | Tesseract.js (módulo y worker) | 7.0.0 | Apache 2.0 | 42 KB |
| `vendor/ocr/core/` | tesseract.js-core, variantes LSTM normal, SIMD y relaxed SIMD | 7.0.0 | Apache 2.0 | 1,4 MB (el teléfono baja solo una) |
| `vendor/ocr/lang/` | Modelo `spa` de tessdata_best en versión entera | 4.0.0 | Apache 2.0 | 2,0 MB |
| `vendor/pdf/` | PDF.js (pdfjs-dist) | 6.5.438 | Apache 2.0 | 0,5 MB |
| `vendor/qr/` | jsQR | 1.4.0 | Apache 2.0 | 55 KB |

Leer una foto baja unos 3,6 MB la primera vez; un PDF con texto, 0,5 MB. Nada se carga al abrir Finko: `documentos/index.js` importa `motor.js` con `import()` al abrir la hoja, y el motor pide cada librería solo cuando la necesita.

Las librerías son copias byte a byte de los paquetes de npm, servidas por Finko mismo. `vendor/SHA256SUMS` guarda la huella de cada archivo y `tests/unit/vendor.test.js` la verifica, junto con un `LICENSE` por carpeta. Cómo actualizar: `vendor/README.md`.

Descartados:
- **CDN** (jsDelivr, unpkg): la CSP es `default-src 'self'`, sin red no funcionaría y un tercero vería cada descarga.
- **Dependencia de pnpm**: sin build step habría que copiar igual los archivos de `node_modules`; la copia fija con huella es más simple y no agrega scripts de instalación.
- **Scribe.js**: licencia AGPL-3.0, incompatible con distribuir Finko sin publicar todo bajo esa licencia.
- **PaddleOCR u otros modelos en ONNX**: necesitan onnxruntime-web (más de 10 MB) y no hay un modelo de recibos en español probado.
- **Modelo `fast` de Tesseract**: más liviano pero menos preciso; la versión entera de `best` es el punto medio (2 MB).

### D3. Mejora de imagen con canvas, sin OpenCV.js

OpenCV.js 5.0 pesa 13,3 MB (3,7 MB en gzip): duplicaría la descarga. Lo que el lector necesita se resuelve con canvas en `documentos/imagen.js` (funciones puras, sin DOM):

- **Tamaño:** reduce a 2000 px las fotos grandes y agranda hasta 3 veces (a 1600 px) las pequeñas. En la prueba, agrandar corrigió el único total mal leído.
- **Grises y contraste:** luminancia Rec. 601 y estiramiento entre los percentiles 1 y 99.
- **Giro:** la orientación EXIF la aplica `createImageBitmap` (`imageOrientation: 'from-image'`) y la inclinación leve la corrige Tesseract (`rotateAuto`).
- **Calidad:** brillo, contraste y nitidez (varianza del laplaciano) dan los avisos de foto oscura, borrosa o pequeña.

Queda fuera la corrección de perspectiva (una foto muy inclinada sobre la mesa). Si las pruebas con recibos reales la piden, se evalúa en la v2 una corrección propia con cuatro esquinas antes que OpenCV.

### D4. Qué se lee primero

1. **PDF con texto** (factura electrónica): PDF.js saca el texto exacto de hasta 3 páginas, sin OCR. Si trae menos de 20 caracteres útiles, es un PDF escaneado y sigue el paso 2.
2. **PDF escaneado o foto:** se prepara la imagen (D3) y la lee Tesseract.
3. **Código QR:** jsQR lo busca en un worker aparte, con 8 s de límite. La Resolución DIAN 165 de 2023 solo garantiza en el QR la dirección de consulta con el CUFE; los demás campos (número, fecha, total) se toman solo si vienen. Nunca se completan con supuestos.

### D5. Un caché propio para el lector

El service worker no precachea el lector: frenaría la instalación de quien nunca escanea. Lo guarda la primera vez que se pide en `fk-lector-1`, con estrategia cache-first. Ese caché no empieza por `finko-`, así que un cambio de versión de Finko no lo borra ni obliga a bajarlo otra vez. Se sube a `fk-lector-2` solo cuando cambian los archivos de `vendor/`; al activarse, el service worker borra los `fk-lector-*` viejos.

La hoja avisa la primera vez: "La primera vez Finko descarga su lector (unos 4 MB). Después funciona sin internet."

Costo: Vercel Hobby incluye 100 GB al mes de transferencia; a 4 MB por teléfono nuevo son unas 25.000 primeras descargas al mes. Si se superan, Vercel pausa el sitio: no cobra.

### D6. Dónde vive en la app

- **Entrada:** una fila "Escanear un recibo" al final de la hoja Registrar, en su propia lista, para no tocar la lógica de tejas de 0, 1 o varios destinos.
- **Hoja `#modal-escaner`:** dos caminos, "Tomar foto" (cámara trasera, `capture="environment"`) y "Elegir imagen o PDF". Estados: inicio, leyendo (vista previa, barra, frase con `aria-live`, cancelar), resultado y error. Tino acompaña con las poses factura, con lupa y pensando.
- **Dominio nuevo `modules/dominio/documentos/`:** `imagen.js` (puro), `motor.js` (lector), `qr-worker.js`, `view.js` e `index.js`. Se comunica solo por acciones (`data-action`), sin importar otros dominios.
- **Avisos de calidad** solo cuando importan: sin texto o con confianza menor a 60.

### D7. CSP: `'wasm-unsafe-eval'` en `script-src`

Sin esa palabra Chromium se niega a compilar el WebAssembly de Tesseract (verificado en la prueba y cubierto por `tests/e2e/escaner.test.js`, que aplica las cabeceras de `vercel.json`). Permite compilar WebAssembly y nada más: `eval()` y `new Function()` siguen bloqueados. Descartado `'unsafe-eval'`, que abriría también la evaluación de texto como JavaScript.

### D8. Límites y errores

15 MB por archivo, 3 páginas por PDF, 90 s por lectura. El worker de Tesseract se cierra tras 2 minutos sin uso para liberar memoria, y la lectura se cancela si se cierra la hoja. Cada error tiene un mensaje en lenguaje claro: formato no soportado, archivo muy grande, PDF con contraseña, sin conexión la primera vez, demasiado tiempo y falla del lector.

### D9. Nada se registra solo y la precisión no se inventa

La Etapa 2 solo muestra el texto leído. Las Etapas 3 y 4 proponen total, fecha, lugar y demás campos con el valor más probable y sus alternativas, y abren el formulario de gasto, fijo o abono prellenado: la persona revisa, corrige y confirma. Un campo que no se reconoce queda vacío.

La precisión no está validada con recibos reales. Lo medido (recibo sintético, CPU del servidor, no un teléfono):

| Caso | Tiempo | Confianza | Total |
|---|---|---|---|
| Limpio | 0,7 s | 93 | correcto |
| Girado 5 grados | 0,6 s | 88 | correcto |
| Oscuro y sin contraste | 0,6 s | 93 | correcto |
| Baja resolución | 0,3 s | 75 | incorrecto |
| Baja resolución agrandada 2 veces | 0,5 s | 91 | correcto |

En la app, la primera foto tardó 1,9 s (con la descarga y el arranque del motor) y un PDF con texto, 0,8 s. Los porcentajes de acierto se publican solo cuando se midan con recibos reales (Etapa 6).

### D10. Un solo almacén de documentos (Etapa 5)

Los documentos guardados van en una base IndexedDB propia, `fk_adjuntos`: imagen comprimida a unos 1600 px, PDF de hasta 5 MB, texto leído, tipo y el id del movimiento al que pertenecen. En `fk_v1` queda a lo sumo el id del adjunto. Es el mismo almacén que usará MEJ.7 para adjuntar archivos a cualquier movimiento: no se crea un segundo sistema. Se borra junto con el movimiento.

### D11. Lo entregado y el cambio (LEC.7)

Un recibo pagado en efectivo suele imprimir lo entregado ("EFECTIVO", "RECIBIDO", "PAGA CON") y el cambio ("CAMBIO", "VUELTAS", "DEVUELTA"). El lector los toma como campos propios, solo en una compra, y nunca como total. Con los dos impresos se confirman con el total (lo entregado menos el cambio da el total); si no cuadran, los dos dicen "Revisa". Con uno solo, el otro se calcula con el total. Pagar justo, con tarjeta o con cambio en cero no deja nada.

El gasto se registra por el total desde la cuenta que la persona elige, como siempre. Esteban eligió "gasto y cambio a donde elijas": si el cambio quedó en otra cuenta (una alcancía, el efectivo de la casa), la hoja ofrece la casilla "El cambio quedó en otra cuenta", desmarcada porque lo común es que vuelva a la misma billetera. Marcada, al guardar el gasto se abre "Transferir entre cuentas" con el cambio, la cuenta del gasto como origen y, con tres cuentas o más, el destino sin elegir. Nada se mueve hasta que la persona confirma; si cancela el gasto, no se ofrece nada. Con una sola cuenta la casilla no aparece.

Alternativas rechazadas: registrar el gasto por lo entregado y el cambio como ingreso (infla gastos e ingresos con dinero que nunca salió); mover el cambio sin preguntar (D9: nada se registra solo); preguntar siempre adónde fue el cambio (lo común es que no haya nada que mover).

## Consecuencias

- Costo recurrente: $0. Sin cuentas, claves ni tarjetas.
- El arranque no cambia: el motor no está en el precache del service worker ni se importa al abrir.
- La primera lectura necesita conexión; después, el lector funciona sin internet.
- Sube la superficie de código de terceros que corre en la app. Mitigación: copias fijas con huella, licencias en cada carpeta y en `docs/legal/licencias-de-terceros.md`, y la CSP sigue sin `'unsafe-eval'`.
- Pendiente de verificar en un teléfono: que `capture` abra la cámara con `Permissions-Policy: camera=()` (esa política bloquea `getUserMedia`, que Finko no usa), tiempos y memoria reales, y recibos largos.
