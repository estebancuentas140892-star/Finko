/**
 * repartir-selectores.js - Hace más rápido el CSS al publicar, sin cambiar qué pinta (PERF.21).
 *
 * El navegador archiva cada regla por la clase o el id de su última pieza, y a
 * cada elemento solo le prueba las de sus propias clases. Una regla que termina
 * en `:is(.a, .b)` no tiene dónde archivarse: se le prueba a TODOS los elementos,
 * en cada toque. `repartirSelectores` la escribe como `.a, .b` en lo que se
 * publica; en `styles/` se sigue escribiendo con `:is()`, que se lee mejor.
 *
 * `:is()` pesa lo que su opción más fuerte. Al separarla, cada opción se completa
 * hasta ese mismo peso (`:not(._)` suma una clase y nunca descarta nada), así que
 * gana la misma regla que antes.
 */

/** Índice del paréntesis, corchete o comilla que cierra lo que abre en `i`. */
function cierre(s, i) {
  const abre = s[i];
  if (abre === '"' || abre === "'") {
    for (let j = i + 1; j < s.length; j++) {
      if (s[j] === '\\') j++;
      else if (s[j] === abre) return j;
    }
  } else {
    const fin = abre === '(' ? ')' : ']';
    for (let j = i + 1; j < s.length; j++) {
      if (s[j] === '\\') j++;
      else if (s[j] === fin) return j;
      else if ('(["\''.includes(s[j])) j = cierre(s, j);
    }
  }
  throw new Error(`repartir-selectores: algo quedó sin cerrar en "${s.slice(i, i + 60)}"`);
}

/** Separa una lista de selectores por sus comas de afuera. */
export function porComas(s) {
  const partes = [];
  let desde = 0;
  for (let i = 0; i < s.length; i++) {
    if (s[i] === '\\') i++;
    else if ('(["\''.includes(s[i])) i = cierre(s, i);
    else if (s[i] === ',') { partes.push(s.slice(desde, i).trim()); desde = i + 1; }
  }
  partes.push(s.slice(desde).trim());
  return partes.filter(Boolean);
}

/** Dónde empieza la última pieza: lo que va después del último espacio, `>`, `+` o `~`. */
function inicioDeLaUltima(s) {
  let ini = 0;
  for (let i = 0; i < s.length; i++) {
    if (s[i] === '\\') i++;
    else if ('(["\''.includes(s[i])) i = cierre(s, i);
    else if (' >+~\n\t\r'.includes(s[i])) ini = i + 1;
  }
  return ini;
}

const SIMPLE = /^(?:::?[\w-]+|[.#]?(?:[\w-]|[^\x00-\x7F]|\\.)+|\*|&)/;

/** Parte una pieza (`button.a:is(.b)::before`) en sus selectores simples. */
function simples(pieza) {
  const out = [];
  let i = 0;
  while (i < pieza.length) {
    let fin;
    if (pieza[i] === '[') fin = cierre(pieza, i) + 1;
    else {
      const m = SIMPLE.exec(pieza.slice(i));
      if (!m) throw new Error(`repartir-selectores: no se entiende "${pieza}"`);
      fin = i + m[0].length;
      if (pieza[fin] === '(') fin = cierre(pieza, fin) + 1;
    }
    out.push(pieza.slice(i, fin));
    i = fin;
  }
  return out;
}

const adentro = (simple) => simple.slice(simple.indexOf('(') + 1, -1);
const sumar = (a, b) => a.map((n, i) => n + b[i]);
const comparar = (a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2];
const mayor = (lista) => lista.map(peso).reduce((a, b) => (comparar(a, b) >= 0 ? a : b), [0, 0, 0]);

/** Peso (especificidad) de un selector: [ids, clases, etiquetas]. */
export function peso(selector) {
  let total = [0, 0, 0];
  let resto = selector.trim();
  while (resto) {
    const ini = inicioDeLaUltima(resto);
    for (const s of simples(resto.slice(ini))) {
      if (s === '*' || /^:where\(/.test(s)) continue;
      if (/^:(?:is|not|has)\(/.test(s)) total = sumar(total, mayor(porComas(adentro(s))));
      else if (s[0] === '#') total = sumar(total, [1, 0, 0]);
      else if (/^:nth-(?:last-)?child\(.*\sof\s/s.test(s)) throw new Error(`repartir-selectores: "${s}" no se sabe pesar`);
      else if (s.startsWith('::') || /^[^.:[]/.test(s)) total = sumar(total, [0, 0, 1]);
      else total = sumar(total, [0, 1, 0]);
    }
    resto = resto.slice(0, ini).replace(/[\s>+~]+$/, '');
  }
  return total;
}

/** ¿El navegador la puede archivar? Tiene clase, id, atributo o etiqueta a la vista. */
const seArchiva = (pieza) => simples(pieza).some((s) => /^[^:*&]/.test(s));

/** `opcion` con el peso exacto de `meta`, sin cambiar a quién alcanza. */
function conPeso(opcion, meta) {
  const p = peso(opcion);
  const sobra = p.some((n, i) => n > meta[i]);
  const falta = sobra ? meta : meta.map((n, i) => n - p[i]);
  return (sobra ? `:where(${opcion})` : opcion)
    + ':not(#_)'.repeat(falta[0]) + ':not(._)'.repeat(falta[1]) + ':not(_)'.repeat(falta[2]);
}

/** Un selector como la lista de selectores equivalentes que sí se pueden archivar. */
export function repartir(selector) {
  const ini = inicioDeLaUltima(selector);
  const antes = selector.slice(0, ini);
  const pieza = selector.slice(ini);
  if (seArchiva(pieza)) return [selector];
  const partes = simples(pieza);
  const donde = partes.findIndex((s) => /^:(?:is|where)\(/.test(s) && porComas(adentro(s)).length > 1);
  if (donde < 0) return [selector];

  const funcion = partes[donde].slice(0, partes[donde].indexOf('('));
  const opciones = porComas(adentro(partes[donde]));
  const meta = funcion === ':where' ? [0, 0, 0] : mayor(opciones);
  const otras = [...partes.slice(0, donde), ...partes.slice(donde + 1)].filter((s) => s !== '*').join('');

  // Una opción con espacios (`.a > .b`) solo se puede sacar si no hay nada antes.
  const sale = (o) => {
    const u = inicioDeLaUltima(o);
    return (u === 0 || !antes) && (seArchiva(o.slice(u)) || /:(?:is|where)\(/.test(o.slice(u)));
  };
  const salen = opciones.filter(sale);
  if (!salen.length) return [selector];
  const quedan = opciones.filter((o) => !sale(o));
  const nuevos = salen.flatMap((o) => repartir(`${antes}${conPeso(o, meta)}${otras}`));
  if (quedan.length) nuevos.push(`${antes}${conPeso(`${funcion}(${quedan.join(',')})`, meta)}${otras}`);
  return nuevos;
}

/** Reglas cuyo bloque no lleva selectores adentro. */
const SIN_SELECTORES = /^@(?:-webkit-)?(?:keyframes|font-face|property|page|counter-style|view-transition|font-feature-values)/;

/** Sin comentarios: una comilla suelta en uno se leería como texto abierto. */
const sinComentarios = (css) => css.replace(/("(?:\\[\s\S]|[^"\\])*"|'(?:\\[\s\S]|[^'\\])*')|\/\*[\s\S]*?\*\//g, (_, texto) => texto ?? ' ');

/**
 * El mismo CSS con sus selectores repartidos. No admite reglas anidadas.
 * @param {string} fuente
 * @param {(selector: string) => string[]} [cadaUno] - qué se hace con cada selector.
 * @returns {string}
 */
export function repartirSelectores(fuente, cadaUno = repartir) {
  const css = sinComentarios(fuente);
  let out = '';
  let desde = 0;
  for (let i = 0; i < css.length; i++) {
    const c = css[i];
    if (c === '\\') i++;
    else if ('(["\''.includes(c)) i = cierre(css, i);
    else if (c === ';' || c === '}') { out += css.slice(desde, i + 1); desde = i + 1; }
    else if (c === '{') {
      const cabeza = css.slice(desde, i);
      const grupo = cabeza.trim().startsWith('@');
      if (grupo && !SIN_SELECTORES.test(cabeza.trim())) { out += css.slice(desde, i + 1); desde = i + 1; continue; }
      // El bloque se copia tal cual hasta su llave.
      let hondo = 1;
      let j = i + 1;
      for (; hondo; j++) {
        if (j >= css.length) throw new Error(`repartir-selectores: falta cerrar "${cabeza.trim().slice(0, 60)}"`);
        if (css[j] === '\\') j++;
        else if ('(["\''.includes(css[j])) j = cierre(css, j);
        else if (css[j] === '{') hondo++;
        else if (css[j] === '}') hondo--;
      }
      out += (grupo ? cabeza : [...new Set(porComas(cabeza).flatMap((s) => cadaUno(s)))].join(',')) + css.slice(i, j);
      i = j - 1;
      desde = j;
    }
  }
  return out + css.slice(desde);
}

/** Un `:is()` de una sola opción sí se archiva: el navegador mira adentro. */
const quedaArchivada = (pieza) => seArchiva(pieza) || simples(pieza).some((s) => {
  if (!/^:(?:is|where)\(/.test(s)) return false;
  const opciones = porComas(adentro(s));
  return opciones.length === 1 && quedaArchivada(opciones[0].slice(inicioDeLaUltima(opciones[0])));
});

/**
 * Las reglas de un CSS que se le prueban a todos los elementos, en cada toque.
 * @param {string} css
 * @returns {string[]}
 */
export function sinArchivar(css) {
  const lista = new Set();
  repartirSelectores(css, (s) => {
    if (!quedaArchivada(s.slice(inicioDeLaUltima(s)))) lista.add(s);
    return [s];
  });
  return [...lista];
}
