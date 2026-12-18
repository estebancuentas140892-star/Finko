# vendor: librerías de terceros del lector de documentos

> Revisado: 2026-12-17. Decisión: [ADR 228](../docs/DECISIONS/228-lector-de-documentos-en-el-telefono.md).

Copias fijas de paquetes de npm, servidas por Finko mismo (sin CDN). Ninguna se carga al abrir la app: `modules/dominio/documentos/motor.js` las pide con `import()` o como Web Worker la primera vez que alguien escanea, y el service worker las guarda en su propio caché (`fk-lector-*`).

| Carpeta | Paquete npm | Versión | Licencia | Para qué |
|---|---|---|---|---|
| `ocr/` | `tesseract.js` (`dist/tesseract.esm.min.js`, `dist/worker.min.js`) | 7.0.0 | Apache 2.0 | Reconocer texto en una imagen, dentro de un Web Worker |
| `ocr/core/` | `tesseract.js-core` (las tres variantes LSTM: `lstm`, `simd-lstm`, `relaxedsimd-lstm`) | 7.0.0 | Apache 2.0 | El motor Tesseract compilado a WebAssembly; el worker elige la variante que el teléfono soporta |
| `ocr/lang/` | `@tesseract.js-data/spa` (`4.0.0_best_int/spa.traineddata.gz`) | 1.0.0 | Apache 2.0 (tessdata) | Modelo de español |
| `pdf/` | `pdfjs-dist` (`build/pdf.min.mjs`, `build/pdf.worker.min.mjs`) | 6.5.438 | Apache 2.0 | Sacar el texto de un PDF y pasar a imagen un PDF escaneado |
| `qr/` | `jsqr` (`dist/jsQR.js`) | 1.4.0 | Apache 2.0 | Leer el código QR de una factura electrónica |

Cada carpeta trae el `LICENSE` del paquete. `SHA256SUMS` guarda la huella de cada archivo; `tests/unit/vendor.test.js` la verifica, así que un archivo cambiado a mano rompe las pruebas.

## Cómo actualizar una librería

1. Leer [`docs/SECURITY.md`](../docs/SECURITY.md) sección 4 y las notas de la versión nueva.
2. Bajar el paquete sin instalarlo: `npm pack <paquete>@<versión>` en una carpeta temporal, y copiar solo los archivos de la tabla.
3. Cambiar la carpeta de la versión en `motor.js` si el nombre de un archivo cambió, regenerar `SHA256SUMS` (`cd vendor && sha256sum ocr/*.js ocr/core/*.js ocr/lang/* pdf/*.mjs qr/*.js > SHA256SUMS`) y subir `LECTOR_CACHE` en `service-worker.js`, para que los teléfonos bajen la copia nueva.
4. Correr `pnpm test` y la prueba de punta a punta del lector.
