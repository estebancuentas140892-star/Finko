/**
 * teclado-finko.js - el teclado de Finko para todo lo que es dinero (ADR 142 D3).
 *
 * En el teléfono, el teclado del sistema tapaba media hoja cada vez que se
 * pedía un monto. El de Finko es parte de la pantalla, no una capa: 12
 * botones reales ("000" para los ceros y borrar con su ícono) que escriben en
 * el mismo `<input data-miles>` de siempre, con `inputmode="none"`. El campo
 * sigue aceptando foco, pegar y un teclado físico; `ui/miles.js` lo formatea
 * y el contrato `FormData` no cambia.
 *
 * La cifra va grande y debajo su lectura en palabras ("un millón quinientos
 * mil pesos"), anunciada con `aria-live`. "Usar el teclado del teléfono" deja
 * el campo con `inputmode="numeric"` para quien usa lector de pantalla o lo
 * prefiere; la elección se recuerda en `S.config.tecladoTelefono` y el mismo
 * botón la deshace ("Usar el teclado de Finko"). Registrar gasto no ofrece
 * esa salida (GAS.3, ADR 156 D4: `sistema: false`): ahí el teclado de Finko es
 * la única entrada en el teléfono, también para quien antes eligió el otro.
 *
 * Solo bajo 1024 px: en escritorio el campo es el de siempre.
 *
 * ENT.2 (ADR 218 D5): el modo `porcentaje` es el decimal con el "%" y la
 * unidad a la vista ("28,5 % E.A."). El campo se ve con coma y el formulario
 * entrega punto ("28.5", evento `formdata`), como el que dejaba
 * `mejorarNumero`; la lectura dice la unidad completa.
 *
 * - Puras: `aplicarTecla` (qué produce cada tecla), `montoEnPalabras` y
 *   `porcentajeEnPalabras`.
 * - DOM: `htmlTecladoFinko` y `montarTecladoFinko`.
 */

import { S } from '../core/state.js';
import { save } from '../core/storage.js';
import { miles, desdeMiles } from '../infra/miles.js';
import { f } from '../infra/utils.js';
import { centavosActivos } from '../infra/nivel.js';
import { marcarCambios } from './hojas.js';

const MQ_MOVIL = '(max-width: 1023.98px)';

/** Lo más largo que se deja escribir: $999.999.999.999. */
export const DIGITOS_MAX = 12;

// ── PURAS ────────────────────────────────────────────────────────

/**
 * Lo que queda escrito al tocar una tecla. Pura.
 *
 * - Un dígito se agrega al final; "000" agrega tres ceros. Un monto no
 *   empieza en cero: "0" y "000" sobre un campo vacío no escriben nada, salvo
 *   con `cero` (`data-con-cero` en el campo: cuánto hay en una cuenta).
 * - "borrar" quita el último carácter.
 * - Con `decimales` (las tasas), "," agrega la coma una sola vez y después de
 *   ella caben hasta `decimales` dígitos; "0,5" sí empieza en cero.
 * - Nunca pasa de `max` dígitos enteros.
 *
 * @param {string} actual Lo escrito: solo dígitos (y una coma, con decimales).
 * @param {string} tecla '0'-'9', '000', ',' o 'borrar'.
 * @param {{ max?: number, decimales?: number, cero?: boolean }} [opciones]
 * @returns {string}
 */
export function aplicarTecla(actual, tecla, { max = DIGITOS_MAX, decimales = 0, cero = false } = {}) {
  const valor = String(actual ?? '');
  if (tecla === 'borrar') return valor.slice(0, -1);

  const [entero, fraccion] = valor.split(',');
  const conComa = valor.includes(',');

  if (tecla === ',') {
    if (!decimales || conComa) return valor;
    return (entero === '' ? '0' : entero) + ',';
  }
  if (!/^(\d|000)$/.test(tecla)) return valor;

  if (conComa) {
    const cabe = decimales - fraccion.length;
    return cabe > 0 ? valor + tecla.slice(0, cabe) : valor;
  }
  if (entero === '' && /^0+$/.test(tecla)) return cero ? '0' : valor;
  const nuevo = entero + tecla;
  return nuevo.length > max ? valor : nuevo;
}

const _UNIDADES = ['', 'un', 'dos', 'tres', 'cuatro', 'cinco', 'seis', 'siete', 'ocho', 'nueve',
  'diez', 'once', 'doce', 'trece', 'catorce', 'quince', 'dieciséis', 'diecisiete', 'dieciocho', 'diecinueve',
  'veinte', 'veintiún', 'veintidós', 'veintitrés', 'veinticuatro', 'veinticinco', 'veintiséis', 'veintisiete',
  'veintiocho', 'veintinueve'];
const _DECENAS = ['', '', '', 'treinta', 'cuarenta', 'cincuenta', 'sesenta', 'setenta', 'ochenta', 'noventa'];
const _CENTENAS = ['', 'ciento', 'doscientos', 'trescientos', 'cuatrocientos', 'quinientos', 'seiscientos',
  'setecientos', 'ochocientos', 'novecientos'];

/** De 1 a 999, con "un" apocopado (se usa delante de "mil", "millones" y "pesos"). */
function _hasta999(n) {
  if (n === 100) return 'cien';
  const c = Math.floor(n / 100);
  const resto = n % 100;
  let texto = _CENTENAS[c];
  if (resto > 0) {
    let dos;
    if (resto < 30) dos = _UNIDADES[resto];
    else {
      const d = Math.floor(resto / 10);
      const u = resto % 10;
      dos = _DECENAS[d] + (u ? ` y ${_UNIDADES[u]}` : '');
    }
    texto = texto ? `${texto} ${dos}` : dos;
  }
  return texto;
}

/** De 1 a 999.999. */
function _hasta999999(n) {
  const miles_ = Math.floor(n / 1000);
  const resto = n % 1000;
  const partes = [];
  if (miles_ === 1) partes.push('mil');
  else if (miles_ > 1) partes.push(`${_hasta999(miles_)} mil`);
  if (resto > 0) partes.push(_hasta999(resto));
  return partes.join(' ');
}

/**
 * Un monto en palabras, como se dice en Colombia: "un millón quinientos mil
 * pesos", "veintiún mil pesos", "un millón de pesos". Pura. Cero o un valor
 * que no es un entero positivo devuelve ''.
 *
 * @param {number} monto Pesos enteros.
 * @returns {string}
 */
export function montoEnPalabras(monto) {
  const n = Math.floor(Number(monto));
  // CEN.1 (ADR 221): "cinco mil pesos con sesenta centavos".
  const cent = Number.isFinite(n) && n >= 0 ? Math.round((Number(monto) - n) * 100) % 100 : 0;
  if (cent > 0) {
    const centavos = `${_hasta999(cent)} ${cent === 1 ? 'centavo' : 'centavos'}`;
    const texto = n > 0 ? `${montoEnPalabras(n)} con ${centavos}` : centavos;
    return texto.charAt(0).toUpperCase() + texto.slice(1);
  }
  if (!Number.isFinite(n) || n <= 0) return '';
  if (n === 1) return 'Un peso';
  const millones = Math.floor(n / 1_000_000);
  const resto = n % 1_000_000;
  const partes = [];
  if (millones === 1) partes.push('un millón');
  else if (millones > 1) partes.push(`${_hasta999999(millones)} millones`);
  if (resto > 0) partes.push(_hasta999999(resto));
  // "un millón de pesos": con millones exactos va "de".
  const texto = partes.join(' ') + (resto === 0 ? ' de pesos' : ' pesos');
  return texto.charAt(0).toUpperCase() + texto.slice(1);
}

/**
 * ENT.2 (ADR 218 D5): la unidad de una tasa la pone el formulario
 * (`data-teclado-unidad`), no el teclado: lo corto va junto a la cifra y lo
 * largo en la lectura.
 */
export const UNIDADES_TASA = Object.freeze({
  EA:      { corta: '% E.A.',   palabras: 'por ciento efectivo anual' },
  mensual: { corta: '% al mes', palabras: 'por ciento al mes' },
  anual:   { corta: '% al año', palabras: 'por ciento al año' },
});

/** De 0 a 999 sin apocopar: "uno", "veintiuno", "ciento uno". */
function _enteroEnPalabras(n) {
  if (n === 0) return 'cero';
  return _hasta999(n).replace(/veintiún$/, 'veintiuno').replace(/(^|\s)un$/, '$1uno');
}

/**
 * Una tasa en palabras: "Veintiocho coma cinco por ciento efectivo anual",
 * "Diez por ciento al mes", "Cero coma cero cinco por ciento al año". Pura.
 * Acepta coma o punto; lo que no es una tasa de hasta 999 devuelve ''.
 *
 * @param {string|number} valor
 * @param {'EA'|'mensual'|'anual'|string} [unidad]
 * @returns {string}
 */
export function porcentajeEnPalabras(valor, unidad = 'EA') {
  const s = String(valor ?? '').trim().replace('.', ',');
  if (!/^\d{1,3}(,\d*)?$/.test(s)) return '';
  const [e, d = ''] = s.split(',');
  let texto = _enteroEnPalabras(Number(e));
  if (d) {
    const ceros = d.match(/^0*/)[0].length;
    const partes = Array(ceros).fill('cero');
    if (d.length > ceros) partes.push(_enteroEnPalabras(Number(d.slice(ceros))));
    texto += ` coma ${partes.join(' ')}`;
  }
  texto += ` ${UNIDADES_TASA[unidad]?.palabras ?? 'por ciento'}`;
  return texto.charAt(0).toUpperCase() + texto.slice(1);
}

/**
 * ENT.3 (ADR 218 D7): la unidad de una cantidad, en singular y en plural, y
 * si la palabra es femenina ("veintiuna cuotas", "veintiún meses").
 */
export const UNIDADES_CANTIDAD = Object.freeze({
  cuotas: { una: 'cuota', varias: 'cuotas', femenina: true },
  meses:  { una: 'mes',   varias: 'meses',  femenina: false },
});

/**
 * Una cantidad en palabras con su unidad: "Veinticuatro cuotas", "Una
 * cuota", "Seiscientas cuotas", "Doce meses". Pura. Lo que no es un entero de
 * 1 a 999 devuelve ''.
 *
 * @param {string|number} valor
 * @param {'cuotas'|'meses'|string} unidad
 * @returns {string}
 */
export function cantidadEnPalabras(valor, unidad) {
  const s = String(valor ?? '').trim();
  if (!/^\d{1,3}$/.test(s) || Number(s) === 0) return '';
  const n = Number(s);
  const u = UNIDADES_CANTIDAD[unidad];
  let texto = _hasta999(n);
  if (u?.femenina) texto = texto.replace(/ientos/g, 'ientas').replace(/veintiún$/, 'veintiuna').replace(/(^|\s)un$/, '$1una');
  if (u) texto += ` ${n === 1 ? u.una : u.varias}`;
  return texto.charAt(0).toUpperCase() + texto.slice(1);
}

/** ¿El modo escribe una coma? */
const _conComa = (modo) => modo === 'decimal' || modo === 'porcentaje';

/** CEN.1 (ADR 221): el dinero lleva coma si se eligió "Mostrar centavos". */
const _dineroConCentavos = (modo) => !modo && centavosActivos();

// ── DOM ──────────────────────────────────────────────────────────

const _esMovil = () => window.matchMedia?.(MQ_MOVIL).matches === true;

const _TECLAS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '000', '0', 'borrar'];

/** ENT.1 (ADR 218 D4): lo que hay que mantener "borrar" para vaciar la cifra. */
export const BORRAR_TODO_MS = 550;

/** ENT.1 (ADR 218 D3): lo que hay que deslizar la bandeja para recogerla. */
export const RECOGER_PX = 56;

/** La bandeja que contiene un teclado: la del papel o la suelta. */
const _bandejaDe = (el) => el?.closest?.('.papel-teclado, .bandeja') ?? null;

/** La pregunta de ahora de una bandeja, para la barra recogida. */
function _preguntaDe(bandeja) {
  const q = bandeja.querySelector('[data-bandeja-q], [data-preguntas-t]')
    ?? bandeja.closest('.mini-hoja')?.querySelector('.mini-hoja__t')
    ?? bandeja.closest('form')?.querySelector('[data-preguntas-t]');
  return q?.textContent.trim() ?? '';
}

/**
 * El teclado de 12 botones. `data-sin-arrastre`: tocarlo no arrastra la hoja.
 *
 * @param {{ etiqueta?: string, sistema?: boolean, icono?: boolean, modo?: ''|'decimal'|'entero', ocultar?: boolean, accion?: string }} [opciones]
 *   `sistema`: ofrece "Usar el teclado del teléfono" (por defecto, sí).
 *   `icono` (DEU.2, ADR 208): esa salida es el ícono del teclado, junto a la
 *   pregunta, y su nombre lo dice. ENT.1 (ADR 218 D2): con la bandeja, los
 *   dos botones de su cabecera (`.kp__cab`): ese ícono y "Ocultar el
 *   teclado" (`ocultar`, que por defecto va con `icono`).
 *   `modo` (AHO.4h, ADR 216 D15): lo que no es dinero. `'decimal'` (una
 *   tasa) cambia "000" por la coma; `'entero'` (meses) lo deja vacío.
 *   ENT.2: `'porcentaje'` tiene las teclas del decimal.
 *   `accion` (GUI.2, ADR 219 D3): el HTML del botón que avanza ("Siguiente",
 *   "Listo"), que va como cuarta columna a todo el alto. Guardar no es una
 *   tecla: va en su botón ancho, fuera del teclado.
 * @returns {string}
 */
export function htmlTecladoFinko({ etiqueta = '', sistema = true, icono = false, modo = '', ocultar = icono, accion = '' } = {}) {
  const nombre = etiqueta || (modo === 'porcentaje' ? 'Teclado para escribir la tasa' : modo ? 'Teclado para escribir el número' : 'Teclado para escribir el monto');
  const tecla = (t) => {
    if (t === 'borrar') {
      return `<button type="button" class="kp__k kp__k--suave" data-tecla="borrar" aria-label="Borrar"><svg class="icon" aria-hidden="true"><use href="#i-borrar"/></svg></button>`;
    }
    if (t === '000' && (_conComa(modo) || _dineroConCentavos(modo))) return '<button type="button" class="kp__k kp__k--suave" data-tecla="," aria-label="Coma">,</button>';
    if (t === '000' && modo === 'entero') return '<span class="kp__k kp__k--nada" aria-hidden="true"></span>';
    if (t === '000') return '<button type="button" class="kp__k kp__k--suave" data-tecla="000" aria-label="000, tres ceros">000</button>';
    return `<button type="button" class="kp__k" data-tecla="${t}">${t}</button>`;
  };
  const salida = !sistema ? '' : icono
    ? '<button type="button" class="kp__sistema kp__sistema--icono" data-kp-sistema aria-label="Usar el teclado del teléfono"><svg class="icon" aria-hidden="true"><use href="#i-teclado"/></svg></button>'
    : '<button type="button" class="kp__sistema" data-kp-sistema>Usar el teclado del teléfono</button>';
  const boton = ocultar
    ? '<button type="button" class="kp__ocultar" data-kp-ocultar aria-label="Ocultar el teclado"><svg class="icon" aria-hidden="true"><use href="#i-chevron-down"/></svg></button>'
    : '';
  const cab = icono || ocultar ? `
    <div class="kp__cab">${icono ? salida : ''}${boton}</div>${icono ? '' : salida}` : salida;
  return `
    <div class="kp${accion ? ' kp--accion' : ''}" role="group" aria-label="${nombre}" data-sin-arrastre>
      ${_TECLAS.map(tecla).join('')}${accion}
    </div>${cab ? `
    ${cab.trim()}` : ''}`;
}

/**
 * GUI.2 (ADR 219 D3): pone el botón que avanza como cuarta columna del
 * teclado `kp` (`.kp--accion`, `.kp__accion`) o, con `kp` null, lo devuelve
 * al final de `pie`. Mueve el mismo botón: su rótulo, su estado y quien lo
 * escucha no cambian. GUI.3: también al final de la cuarta fila del teclado
 * de letras (`.kl`).
 * @param {HTMLElement|null} boton
 * @param {HTMLElement|null} kp El `.kp` (o el `.kl`) de la pregunta de ahora.
 * @param {HTMLElement|null} pie
 */
export function ubicarAccion(boton, kp, pie) {
  if (!boton) return;
  const antes = boton.parentElement;
  const destino = kp ?? pie;
  if (destino && antes !== destino) destino.appendChild(boton);
  if (antes !== kp && antes?.classList.contains('kp--accion')) antes.classList.remove('kp--accion');
  kp?.classList.add('kp--accion');
  boton.classList.toggle('kp__accion', Boolean(kp));
}

/**
 * Lo que dice la barra recogida de lo escrito: "$320.000", "28,5 % E.A.",
 * "24" o "Sin escribir". Pura salvo `f`.
 * @param {string} valor El valor del campo.
 * @param {''|'decimal'|'entero'|'porcentaje'|string} [modo]
 * @param {string} [unidad] La de una tasa (`UNIDADES_TASA`).
 * @returns {string}
 */
export function escritoEnBarra(valor, modo = '', unidad = '') {
  const v = String(valor ?? '').trim();
  if (!modo) {
    const n = desdeMiles(v) ?? 0;
    return n > 0 ? f(n) : 'Sin escribir';
  }
  if (!v) return 'Sin escribir';
  const cantidad = UNIDADES_CANTIDAD[unidad];
  const u = modo === 'porcentaje' ? ` ${UNIDADES_TASA[unidad]?.corta ?? '%'}`
    : cantidad ? ` ${v === '1' ? cantidad.una : cantidad.varias}` : '';
  return `${v.replace('.', ',')}${u}`;
}

/** Los campos que ya entregan su cifra con punto. */
const _conPunto = new WeakSet();

/**
 * ENT.2 (ADR 218 D5): una tasa se ve con coma ("28,5") y el formulario la
 * entrega con punto ("28.5"), que es lo que leen `validar*` y `normalizar*`.
 * `new FormData(form)` dispara `formdata` en el formulario: ahí se cambia la
 * coma, sin tocar lo que se ve. Lo que el campo ya traía se pasa a coma.
 * @param {HTMLInputElement} campo
 */
export function entregarConPunto(campo) {
  if (_conPunto.has(campo)) return;
  _conPunto.add(campo);
  if (campo.type === 'text') campo.value = campo.value.replace('.', ',');
  const form = campo.form;
  if (!form || !campo.name) return;
  form.addEventListener('formdata', (e) => {
    const valores = e.formData.getAll(campo.name);
    if (!valores.some(v => typeof v === 'string' && v.includes(','))) return;
    e.formData.delete(campo.name);
    for (const v of valores) e.formData.append(campo.name, typeof v === 'string' ? v.replace(',', '.') : v);
  });
}

/**
 * Cuántos decimales pide un campo: `data-teclado-decimales`, o los de su
 * `step` (0.01, dos; 0.1, uno). Sin nada, dos.
 * @param {HTMLInputElement} campo
 * @returns {number}
 */
export function decimalesDe(campo) {
  const propio = Number(campo.dataset.tecladoDecimales);
  if (Number.isInteger(propio) && propio >= 0) return propio;
  const paso = String(campo.getAttribute('step') ?? '');
  return /^\d*\.\d+$/.test(paso) ? paso.split('.')[1].length : 2;
}

/**
 * ENT.1 (ADR 218 D3): recoge la bandeja en una barra (la pregunta, lo escrito
 * y "Seguir") o la vuelve a abrir. Recoger no borra, no valida y no avanza:
 * solo deja ver el papel completo. La barra es un solo botón; tocarla en
 * cualquier parte abre la bandeja con lo escrito intacto. Avisa con el
 * evento `bandeja:cambio` (el papel vuelve a medir si cabe).
 *
 * @param {HTMLElement|null} bandeja `.papel-teclado` o `.bandeja`.
 * @param {boolean} recoger
 * @param {{ pregunta?: string, valor?: string, foco?: boolean }} [opciones]
 */
export function recogerBandeja(bandeja, recoger, { pregunta = '', valor = '', foco = true } = {}) {
  if (!bandeja) return;
  const antes = 'recogida' in bandeja.dataset;
  const suBarra = () => [...bandeja.children].find(el => el.classList.contains('bandeja-barra'));
  let barra = suBarra();
  if (recoger) {
    if (!barra) {
      bandeja.insertAdjacentHTML('beforeend', `
      <button type="button" class="bandeja-barra" data-bandeja-abrir aria-expanded="false">
        <span class="bandeja-barra__txt"><span class="bandeja-barra__q"></span><span class="bandeja-barra__v"></span></span>
        <span class="bandeja-barra__b" aria-hidden="true"><svg class="icon" aria-hidden="true"><use href="#i-chevron-up"/></svg>Seguir</span>
      </button>`);
      barra = suBarra();
    }
    barra.querySelector('.bandeja-barra__q').textContent = pregunta;
    barra.querySelector('.bandeja-barra__v').textContent = valor;
    barra.setAttribute('aria-label', `${pregunta ? `${pregunta} ` : ''}${valor}. Seguir escribiendo`);
    bandeja.dataset.recogida = '';
    if (foco) barra.focus({ preventScroll: true });
  } else {
    delete bandeja.dataset.recogida;
    if (foco && antes) bandeja.querySelector('[data-pregunta-on] [data-kp-ocultar], .kp-zona:not([hidden]) [data-kp-ocultar]')?.focus({ preventScroll: true });
  }
  if (antes !== recoger) bandeja.dispatchEvent(new CustomEvent('bandeja:cambio', { bubbles: true, detail: { recogida: recoger } }));
}

/** Las bandejas que ya escuchan la barra y el gesto de recoger. */
const _bandejasVivas = new WeakSet();

/** GUI.3 (ADR 219 D4): el teclado de letras vigila su bandeja igual. */
export { _vigilarBandeja as vigilarBandeja };

/**
 * La barra recogida se abre con un toque; deslizar hacia abajo la bandeja
 * con el teclado a la vista la recoge como su "Ocultar" (ADR 218 D3).
 * @param {HTMLElement} bandeja
 */
function _vigilarBandeja(bandeja) {
  if (_bandejasVivas.has(bandeja)) return;
  _bandejasVivas.add(bandeja);
  bandeja.addEventListener('click', (e) => {
    if (e.target.closest('[data-bandeja-abrir]')) recogerBandeja(bandeja, false);
  });
  bandeja.addEventListener('touchstart', (e) => {
    if (e.touches.length !== 1 || 'recogida' in bandeja.dataset || !tecladoALaVista(bandeja)) return;
    if (bandeja.scrollTop > 0 || e.target.closest('input, textarea, select')) return;
    const x0 = e.touches[0].clientX;
    const y0 = e.touches[0].clientY;
    const fin = (ev) => {
      bandeja.removeEventListener('touchend', fin);
      bandeja.removeEventListener('touchcancel', fin);
      if (ev.type !== 'touchend') return;
      const t = ev.changedTouches[0];
      const dy = t.clientY - y0;
      if (dy < RECOGER_PX || dy <= Math.abs(t.clientX - x0) * 1.5) return;
      [...bandeja.querySelectorAll('[data-kp-ocultar]')].find(b => b.getClientRects().length > 0)?.click();
    };
    bandeja.addEventListener('touchend', fin);
    bandeja.addEventListener('touchcancel', fin);
  }, { passive: true });
}

/**
 * ¿La bandeja muestra ahora un teclado de Finko? (Con él, deslizar hacia
 * abajo recoge la bandeja en vez de cerrar la hoja: `ui/hojas.js`.)
 * @param {HTMLElement|null} bandeja
 * @returns {boolean}
 */
export function tecladoALaVista(bandeja) {
  if (!bandeja || 'recogida' in bandeja.dataset) return false;
  // GUI.3: el teclado de letras también.
  return [...bandeja.querySelectorAll('.kp, .kl')].some(k => k.getClientRects().length > 0);
}

/**
 * Conecta el teclado de `raiz` con su campo. En el teléfono el campo queda
 * con `inputmode="none"` (salvo que la persona haya elegido el del sistema) y
 * cada tecla escribe en él y despacha `input`, como si se hubiera tecleado:
 * `miles.js`, los avisos del formulario y la limpieza de errores lo oyen.
 * La lectura en palabras se rehace con cada cambio, venga de donde venga.
 *
 * @param {HTMLElement} raiz Contiene `.kp` y `[data-kp-sistema]`.
 * @param {HTMLInputElement} campo El `<input data-miles>` del monto.
 * @param {HTMLElement | null} [lectura] Donde va el monto en palabras.
 * ENT.1 (ADR 218): "Ocultar el teclado" recoge la bandeja (con el del
 * teléfono, además lo baja) y mantener "borrar" vacía la cifra.
 *
 * @param {{ vacio?: string, sistema?: boolean, modo?: ''|'decimal'|'entero', max?: number }} [opciones] `vacio`: lo que
 *   dice la lectura mientras no hay monto ("Márcalo con el teclado de abajo").
 *   `sistema: false`: el teclado de Finko siempre, sin mirar la preferencia
 *   guardada (va con `htmlTecladoFinko({ sistema: false })`).
 *   `modo` (AHO.4h, ADR 216 D15): el campo no es dinero y lo escrito queda
 *   tal cual ("10,2", "12"), con hasta `max` cifras enteras (3).
 */
export function montarTecladoFinko(raiz, campo, lectura = null, { vacio = '', sistema = true, modo = '', max = 3 } = {}) {
  if (!raiz || !campo) return;
  // ADR 251: este campo ya tiene su teclado; la bandeja flotante no lo toma.
  if (!raiz.closest('[data-kp-flotante]')) campo.dataset.kpMontado = '';
  const usarSistema = () => !_esMovil() || (sistema && S.config?.tecladoTelefono === true);
  const boton = raiz.querySelector('[data-kp-sistema]');
  // ENT.2: el porcentaje escribe con coma y deja punto en el campo.
  const unidad = campo.dataset.tecladoUnidad ?? '';
  const cero = 'conCero' in campo.dataset;
  // CEN.1: con centavos, el dinero escribe la coma y hasta dos decimales.
  const centavos = _dineroConCentavos(modo);
  const coma = _conComa(modo) || centavos;
  const decimales = modo === 'porcentaje' || modo === 'decimal' ? decimalesDe(campo) : centavos ? 2 : 0;
  const escrito = () => (modo === 'porcentaje' ? campo.value.replace('.', ',') : campo.value).replace(/[^\d,]/g, '');
  if (modo === 'porcentaje') entregarConPunto(campo);
  // La coma va una sola vez; con los decimales llenos, los números se apagan.
  const apagar = () => {
    if (!coma) return;
    const v = escrito();
    const llenos = v.includes(',') && v.split(',')[1].length >= decimales;
    for (const k of raiz.querySelectorAll('.kp [data-tecla]')) {
      const t = k.dataset.tecla;
      const off = t === ',' ? v.includes(',') || decimales === 0 : /^\d$/.test(t) && llenos;
      k.classList.toggle('kp__k--off', off);
      if (off) k.setAttribute('aria-disabled', 'true'); else k.removeAttribute('aria-disabled');
    }
  };
  const aplicarModo = () => {
    const sistema = usarSistema();
    campo.inputMode = sistema ? (coma ? 'decimal' : 'numeric') : 'none';
    raiz.classList.toggle('kp-oculto', sistema);
    const dice = sistema ? 'Usar el teclado de Finko' : 'Usar el teclado del teléfono';
    if (boton?.classList.contains('kp__sistema--icono')) boton.setAttribute('aria-label', dice);
    else if (boton) boton.textContent = dice;
  };
  // GUI.2 (ADR 219 D3): sin escribir, la acción del teclado se ve gris (y
  // responde: tocarla dice qué falta).
  const kp = raiz.querySelector('.kp');
  const leer = () => {
    apagar();
    kp?.classList.toggle('kp--vacio', modo ? !campo.value.trim() : !((desdeMiles(campo.value) ?? 0) > 0));
    if (!lectura) return;
    const palabras = modo === 'porcentaje' ? porcentajeEnPalabras(campo.value, unidad)
      : modo === 'entero' ? cantidadEnPalabras(campo.value, unidad)
        : montoEnPalabras(desdeMiles(campo.value) ?? 0);
    lectura.textContent = palabras || vacio;
    lectura.classList.toggle('pmonto__lee--vacia', !palabras);
  };

  const escribir = (valor, e) => {
    campo.value = valor;
    campo.dispatchEvent(new Event('input', { bubbles: true }));
    if (e?.isTrusted) marcarCambios(campo);
  };
  // Mantener "borrar" vacía la cifra; el toque que sigue no borra de nuevo.
  let reloj = 0;
  let vaciado = false;
  const soltar = () => { clearTimeout(reloj); reloj = 0; };
  raiz.addEventListener('pointerdown', (e) => {
    if (!e.target.closest('[data-tecla="borrar"]') || e.button > 0) return;
    vaciado = false;
    soltar();
    reloj = setTimeout(() => {
      reloj = 0;
      if (!campo.value) return;
      vaciado = true;
      escribir('', e);
      navigator.vibrate?.(12);
    }, BORRAR_TODO_MS);
  });
  for (const tipo of ['pointerup', 'pointercancel', 'pointerleave']) raiz.addEventListener(tipo, soltar);
  raiz.addEventListener('contextmenu', (e) => { if (e.target.closest('.kp')) e.preventDefault(); });

  raiz.addEventListener('click', (e) => {
    const boton = e.target.closest('[data-tecla]');
    if (boton) {
      if (vaciado && boton.dataset.tecla === 'borrar') { vaciado = false; return; }
      vaciado = false;
      if (modo) {
        const nuevo = aplicarTecla(escrito(), boton.dataset.tecla, { decimales, max });
        campo.value = nuevo;
      } else if (centavos) {
        const nuevo = aplicarTecla(escrito(), boton.dataset.tecla, { decimales, cero });
        campo.value = nuevo ? miles(nuevo) : '';
      } else {
        const digitos = String(desdeMiles(campo.value) ?? '');
        const nuevo = aplicarTecla(digitos, boton.dataset.tecla, { cero });
        campo.value = nuevo ? miles(Number(nuevo)) : '';
      }
      campo.dispatchEvent(new Event('input', { bubbles: true }));
      if (e.isTrusted) marcarCambios(campo);
      return;
    }
    if (e.target.closest('[data-kp-ocultar]')) {
      if (document.activeElement === campo) campo.blur();
      recogerBandeja(_bandejaDe(raiz), true, { pregunta: _preguntaDe(_bandejaDe(raiz) ?? raiz), valor: escritoEnBarra(campo.value, modo, unidad) });
      return;
    }
    if (e.target.closest('[data-kp-sistema]')) {
      S.config.tecladoTelefono = S.config.tecladoTelefono !== true;
      save();
      aplicarModo();
      if (usarSistema()) campo.focus();
    }
  });
  campo.addEventListener('input', leer);
  const bandeja = _bandejaDe(raiz);
  if (bandeja) _vigilarBandeja(bandeja);
  aplicarModo();
  leer();
}
