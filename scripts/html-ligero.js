/**
 * html-ligero.js - Lo que el teléfono no tiene que preparar al abrir la app (PERF.22).
 *
 * `index.html` trae todos los dibujos (`<symbol>`) al principio, y el navegador le
 * calcula el estilo y el lugar a cada trazo aunque nadie lo esté usando. Dentro de
 * un `<svg>` con `display: none` se los salta, y `<use>` los sigue encontrando.
 *
 * Los degradados y los patrones no se mueven: apagados dejan de pintar. Por eso un
 * dibujo que trae los suyos adentro también se queda donde estaba.
 */

const SPRITE = /<svg width="0" height="0"[^>]*>([\s\S]*?)<\/svg>/;
const SYMBOL = /<symbol\b[\s\S]*?<\/symbol>/g;
/** Lo que se pinta por referencia (`url(#...)`) y necesita estar encendido. */
const RECURSO = /<(?:linearGradient|radialGradient|pattern|clipPath|mask|filter|marker)\b/;

/**
 * Aparta los dibujos en un `<svg>` apagado. Lanza un error si no encuentra el bloque.
 * @param {string} html
 * @returns {string}
 */
export function apartarDibujos(html) {
  const bloque = SPRITE.exec(html);
  if (!bloque) throw new Error('html-ligero: no aparece el bloque de dibujos en index.html');
  const apagados = [];
  const quedan = bloque[1].replace(SYMBOL, (s) => (RECURSO.test(s) ? s : (apagados.push(s), '')));
  if (!apagados.length) throw new Error('html-ligero: no hay dibujos que apartar');
  const nuevo = `<svg aria-hidden="true" focusable="false" style="display:none">${apagados.join('')}</svg>\n${bloque[0].replace(bloque[1], () => quedan)}`;
  return html.replace(bloque[0], () => nuevo);
}

/** Sin comentarios ni sangría: es texto que el teléfono lee en cada apertura. */
export const sinRelleno = (html) => html.replace(/<!--[\s\S]*?-->/g, '').replace(/\n\s+/g, '\n');
