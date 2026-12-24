/**
 * sin-zoom.js - la pantalla no se agranda con los dedos (ADR 249).
 *
 * Una persona mayor pellizca o toca dos veces sin querer y la página queda
 * ampliada, cortada a los lados y sin saber cómo volver. Finko ya es legible
 * a su tamaño, y quien necesita letra más grande la sube en "Tu letra"
 * (ADR 229), que agranda todo sin cortar nada.
 *
 * Dos frentes, porque cada navegador entiende uno:
 * - Chrome en Android y el doble toque en iOS: `touch-action: pan-x pan-y`
 *   en `<html>` (reset.css). Deja desplazar y quita el pellizco y el doble
 *   toque.
 * - Safari en iOS no respeta eso para el pellizco: avisa el gesto con
 *   `gesturestart` y `gesturechange`, y cancelarlos lo detiene. Es lo que hace
 *   este módulo.
 *
 * No se toca el `maximum-scale` del viewport: iOS lo ignora desde la versión
 * 10 y bajarlo a 1 lo marca axe como falla de accesibilidad (meta-viewport).
 * El zoom del navegador en el computador (Ctrl y +) sigue funcionando.
 */

/** Gestos de Safari que agrandan la página. */
export const GESTOS_ZOOM = ['gesturestart', 'gesturechange', 'gestureend'];

/** Cancela el gesto: la página se queda a su tamaño. */
export function cancelarGesto(e) {
  e.preventDefault();
}

/** Escucha los gestos de pellizco de Safari y los cancela. */
export function initSinZoom(raiz = document) {
  for (const tipo of GESTOS_ZOOM) {
    raiz.addEventListener(tipo, cancelarGesto, { passive: false });
  }
}
