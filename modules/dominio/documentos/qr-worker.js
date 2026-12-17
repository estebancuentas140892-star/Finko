/* global importScripts, jsQR, self */
/**
 * documentos/qr-worker.js - lee el código QR de una imagen fuera del hilo de
 * la pantalla (ADR 228 D4). Es un worker clásico (no módulo) porque jsQR se
 * publica como script UMD: `importScripts` lo deja en el ámbito del worker y
 * nada de eso toca la página (regla 8 del ADN: cero `window.X`).
 *
 * Recibe `{ id, datos, ancho, alto }` (los píxeles RGBA, transferidos) y
 * responde `{ id, texto }`, con `texto` null si no hay QR legible.
 */

importScripts('../../../vendor/qr/jsQR.js');

self.onmessage = (e) => {
  const { id, datos, ancho, alto } = e.data ?? {};
  let texto = null;
  try {
    const qr = jsQR(new Uint8ClampedArray(datos), ancho, alto, { inversionAttempts: 'dontInvert' });
    texto = qr?.data ? String(qr.data) : null;
  } catch {
    texto = null;
  }
  self.postMessage({ id, texto });
};
