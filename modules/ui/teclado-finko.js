/**
 * teclado-finko.js - el teclado de Finko para todo lo que es dinero (ADR 142
 * D3 y ADR 387).
 *
 * En el teléfono, el teclado del sistema tapaba media hoja cada vez que se
 * pedía un monto. El de Finko es parte de la pantalla: botones reales que
 * escriben en el mismo `<input data-miles>` de siempre, con `inputmode="none"`.
 * El campo sigue aceptando foco, pegar y un teclado físico; `ui/miles.js` lo
 * formatea y el contrato `FormData` no cambia.
 *
 * ADR 387: es una calculadora, igual en los tres niveles. Las cuentas las hace
 * `ui/calculadora.js`; el campo lleva siempre el resultado y la operación se
 * lee debajo de la cifra (`.kp-cuenta`). Arriba de las teclas no va nada: "Usar
 * el teclado del teléfono" (la elección se recuerda en
 * `S.config.tecladoTelefono` y también vive en Ajustes) y "Ocultar el teclado"
 * quedan para el lector de pantalla y para quien llega con Tab.
 *
 * Solo bajo 1024 px: en escritorio el campo es el de siempre.
 *
 * El modo `codigo` (ADR 390) no es una cantidad: conserva los ceros de
 * adelante, y en vez de la coma lleva "Pegar", que avisa con `kp:pegar`.
 *
 * ENT.2 (ADR 218 D5): el modo `porcentaje` es el decimal con el "%" y la
 * unidad a la vista ("28,5 % E.A."). El campo se ve con coma y el formulario
 * entrega punto ("28.5", evento `formdata`), como el que dejaba
 * `mejorarNumero`. Una tasa o unas cuotas no llevan cuentas.
 */

import { S } from '../core/state.js';
import { save } from '../core/storage.js';
import { miles, desdeMiles } from '../infra/miles.js';
import { f } from '../infra/utils.js';
import { ve } from '../infra/nivel.js';
import { marcarCambios } from './hojas.js';
import {
  aplicarTecla, enCuenta, escogerPorcentaje, leerCuenta, MENU_PORCENTAJE, nuevaCuenta, problema, SIGNOS, teclear, total, valorDe,
} from './calculadora.js';

const MQ_MOVIL = '(max-width: 1023.98px)';

/**
 * ENT.2 (ADR 218 D5): la unidad de una tasa la pone el formulario
 * (`data-teclado-unidad`), no el teclado. Va junto a la cifra.
 */
export const UNIDADES_TASA = Object.freeze({
  EA:      '% E.A.',
  mensual: '% al mes',
  anual:   '% al año',
});

/**
 * ENT.3 (ADR 218 D7): la unidad de una cantidad, en singular y en plural.
 */
export const UNIDADES_CANTIDAD = Object.freeze({
  cuotas: { una: 'cuota', varias: 'cuotas' },
  meses:  { una: 'mes',   varias: 'meses' },
});

/** ¿El modo escribe una coma? */
const _conComa = (modo) => modo === 'decimal' || modo === 'porcentaje';

// ── DOM ──────────────────────────────────────────────────────────

const _esMovil = () => window.matchMedia?.(MQ_MOVIL).matches === true;

/** Las teclas, en su orden. El dinero lleva los signos en una columna, al lado de los números. */
const _TECLAS = {
  dinero: ['1', '2', '3', '÷', '4', '5', '6', '×', '7', '8', '9', '−', ',', '0', '000', '+', 'borrar', '%'],
  decimal: ['1', '2', '3', '4', '5', '6', '7', '8', '9', ',', '0', 'borrar'],
  entero: ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0', 'borrar'],
  codigo: ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'pegar', '0', 'borrar'],
};
/** Las cuatro puntas de afuera del teclado: superior e inferior, izquierda y derecha. */
const _ESQUINA = {
  dinero: { 1: ' kp__k--si', '÷': ' kp__k--sd', borrar: ' kp__k--ii', '%': ' kp__k--id' },
  numero: { 1: ' kp__k--si', 3: ' kp__k--sd', ',': ' kp__k--ii', pegar: ' kp__k--ii', borrar: ' kp__k--id' },
};
const _ICONO_SIGNO = { '÷': 'i-dividir', '×': 'i-x', '−': 'i-menos', '+': 'i-plus' };
/** Las teclas de un teclado físico que hacen cuentas. */
const _DEL_FISICO = { Backspace: 'borrar', ',': ',', '.': ',', '/': '÷', '*': '×', '-': '−', '+': '+', '%': '%' };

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
 * El teclado. `data-sin-arrastre`: tocarlo no arrastra la hoja.
 *
 * @param {{ etiqueta?: string, sistema?: boolean, modo?: ''|'decimal'|'entero'|'porcentaje'|'codigo', ocultar?: boolean, accion?: string }} [opciones]
 *   `sistema`: se puede cambiar por el teclado del teléfono (por defecto, sí).
 *   `ocultar`: se puede esconder para ver la pantalla completa. Ninguno de los
 *   dos se ve (ADR 387 D3): salen al llegar con Tab.
 *   `modo` (AHO.4h, ADR 216 D15): lo que no es dinero. `'decimal'` y
 *   `'porcentaje'` llevan la coma; `'entero'` (meses, cuotas), no.
 *   `accion` (GUI.2, ADR 219 D3): el HTML del botón que avanza ("Siguiente",
 *   "Listo"), una tecla más del conjunto. Guardar no es una tecla: va en su
 *   botón ancho, fuera del teclado.
 * @returns {string}
 */
export function htmlTecladoFinko({ etiqueta = '', sistema = true, modo = '', ocultar = sistema, accion = '' } = {}) {
  const nombre = etiqueta || (modo === 'porcentaje' ? 'Teclado para escribir la tasa' : modo === 'codigo' ? 'Teclado para escribir el código' : modo ? 'Teclado para escribir el número' : 'Teclado para escribir el valor');
  const icono = (id) => `<svg class="icon" aria-hidden="true"><use href="#${id}"/></svg>`;
  const tecla = (t) => {
    const clase = `kp__k${_ESQUINA[modo ? 'numero' : 'dinero'][t] ?? ''}`;
    if (t === 'borrar') return `<button type="button" class="${clase} kp__k--signo kp__k--palabra kp__k--ancha" data-tecla="borrar">Borrar</button>`;
    if (t === 'pegar') return `<button type="button" class="${clase} kp__k--signo kp__k--palabra" data-tecla="pegar">Pegar</button>`;
    if (t === '%') return `<button type="button" class="${clase} kp__k--signo kp__k--ancha" data-tecla="%" aria-label="Porcentaje" aria-pressed="false">%</button>`;
    if (t in SIGNOS) return `<button type="button" class="${clase} kp__k--signo" data-tecla="${t}" aria-label="${SIGNOS[t]}" aria-pressed="false">${icono(_ICONO_SIGNO[t])}</button>`;
    if (t === ',') return `<button type="button" class="${clase} kp__k--coma" data-tecla="," aria-label="Coma">,</button>`;
    if (t === '000') return `<button type="button" class="${clase} kp__k--ceros" data-tecla="000" aria-label="Tres ceros">000</button>`;
    return `<button type="button" class="${clase}${modo === 'entero' && t === '0' ? ' kp__k--ii' : ''}" data-tecla="${t}">${t}</button>`;
  };
  const teclas = _TECLAS[!modo ? 'dinero' : modo in _TECLAS ? modo : 'decimal'];
  const menu = modo ? '' : `
    <div class="kp-menu" role="group" aria-label="Porcentaje" data-sin-arrastre hidden>
      ${MENU_PORCENTAJE.map((m, i) => `<button type="button" class="kp-menu__op${[' kp__k--si', ' kp__k--sd'][i] ?? ''}" data-kp-porcentaje="${m.clave}">${icono(m.icono)}<span class="kp-menu__t">${m.titulo}</span><span class="kp-menu__e">${m.ejemplo}</span></button>`).join('')}
      <button type="button" class="kp__k kp__k--signo kp__k--palabra kp-menu__volver" data-kp-porcentaje="">Volver a los números</button>
    </div>`;
  const aparte = !sistema && !ocultar ? '' : `
    <div class="kp__aparte">${sistema ? '<button type="button" class="kp__sistema" data-kp-sistema>Usar el teclado del teléfono</button>' : ''}${ocultar ? '<button type="button" class="kp__sistema kp__ocultar-aparte" data-kp-ocultar>Ocultar el teclado</button>' : ''}</div>`;
  return `
    <div class="kp kp--${!modo ? 'dinero' : modo === 'entero' ? 'entero' : 'decimal'}${accion ? ' kp--accion' : ''}" role="group" aria-label="${nombre}" data-sin-arrastre>
      ${teclas.map(tecla).join('')}${accion}
    </div>${menu}${aparte}
    <p class="sr-only" aria-live="polite" data-kp-dice></p>`;
}

/**
 * GUI.2 (ADR 219 D3): pone el botón que avanza como una tecla más del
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
  // Un código se dice número por número.
  if (modo === 'codigo') return [...v].join(' ');
  const cantidad = UNIDADES_CANTIDAD[unidad];
  const u = modo === 'porcentaje' ? ` ${UNIDADES_TASA[unidad] ?? '%'}`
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
    // A la primera tecla; el de letras, a su "Ocultar".
    if (foco && antes) (bandeja.querySelector('[data-pregunta-on] .kp__k, .kp-zona:not([hidden]) .kp__k')
      ?? bandeja.querySelector('[data-kp-ocultar]'))?.focus({ preventScroll: true });
  }
  if (antes !== recoger) bandeja.dispatchEvent(new CustomEvent('bandeja:cambio', { bubbles: true, detail: { recogida: recoger, foco } }));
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
  return [...bandeja.querySelectorAll('.kp, .kp-menu, .kl')].some(k => k.getClientRects().length > 0);
}

/** Lo que rodea a un campo de dinero: la operación va debajo de eso. */
const _CAJA = '.input-group, .kp-cifra, .pu-monto, .mano-valor__campo, .limite-monto';

/** La línea de la operación de cada campo. */
const _lineas = new WeakMap();

/**
 * Pone la operación debajo de la cifra que se está mirando. En el papel y en
 * la tarjeta viva la cifra es la del dibujo, que el dominio repinta con cada
 * tecla: por eso se busca cada vez.
 * @param {HTMLInputElement} campo
 * @param {HTMLElement|null} lectura La línea propia de la cifra grande.
 * @param {ReturnType<typeof leerCuenta>} l
 */
function _pintarCuenta(campo, lectura, l) {
  const parte = (clase, t) => (t ? `<span class="kp-cuenta__${clase}">${t}</span>` : '');
  const html = parte('t kp-cuenta__mal', l.mal) + parte('t', l.pide) + parte('t', l.cuenta) + parte('t kp-cuenta__dato', l.dato) + l.notas.map(n => parte('nota', n)).join('');
  const zona = campo.closest('form') ?? campo.parentElement;
  const dibujada = zona?.querySelector('.papel__caret') ?? zona?.querySelector('.papel__l--on .papel__monto--vacio, .papel__cifra .papel__monto--vacio');
  let linea = _lineas.get(campo);
  // La tarjeta recogida en su tira (ADR 209 D3) también dice la operación.
  const tira = zona?.querySelector('[data-tira-s]');
  if (tira) { if (html) tira.dataset.cuenta = l.mal || l.pide || l.dato || l.cuenta; else delete tira.dataset.cuenta; }
  if (!html) { linea?.remove(); return; }
  if (!linea?.isConnected) {
    linea = document.createElement('span');
    linea.className = 'kp-cuenta';
    _lineas.set(campo, linea);
    linea.setAttribute('aria-hidden', 'true');
    if (dibujada?.matches('.papel__monto')) (dibujada.closest('.papel__monto-fila') ?? dibujada).after(linea);
    else if (dibujada) (dibujada.closest('.papel__l') ?? dibujada.parentElement).append(linea);
    else if (lectura) lectura.replaceChildren(linea);
    else (campo.closest(_CAJA) ?? campo).after(linea);
  }
  if (linea.innerHTML === html) return;
  linea.innerHTML = html;
  // En una hoja larga, la operación no queda debajo de un botón fijo.
  if (!('kpMontado' in campo.dataset)) linea.scrollIntoView?.({ block: 'nearest' });
}

/**
 * Conecta el teclado de `raiz` con su campo. En el teléfono el campo queda
 * con `inputmode="none"` (salvo que la persona haya elegido el del sistema) y
 * cada tecla escribe en él y despacha `input`, como si se hubiera tecleado:
 * `miles.js`, los avisos del formulario y la limpieza de errores lo oyen.
 *
 * @param {HTMLElement} raiz Contiene `.kp`.
 * @param {HTMLInputElement} campo El `<input data-miles>` del valor.
 * @param {HTMLElement | null} [lectura] La línea debajo de la cifra grande. Sin
 *   ella, la operación sale debajo del campo o de la cifra dibujada.
 * @param {{ vacio?: string, sistema?: boolean, modo?: ''|'decimal'|'entero'|'porcentaje'|'codigo', max?: number }} [opciones] `vacio`: lo que
 *   dice la lectura mientras no hay valor ("Márcalo con el teclado de abajo").
 *   `sistema: false`: el teclado de Finko siempre, sin mirar la preferencia
 *   guardada (va con `htmlTecladoFinko({ sistema: false })`).
 *   `modo` (AHO.4h, ADR 216 D15): el campo no es dinero y lo escrito queda
 *   tal cual ("10,2", "12"), con hasta `max` cifras enteras (3).
 * @returns {{ cerrar: () => void }|undefined} `cerrar`: la cuenta se queda en
 *   su resultado y la operación deja de verse.
 */
export function montarTecladoFinko(raiz, campo, lectura = null, { vacio = '', sistema = true, modo = '', max = 3 } = {}) {
  if (!raiz || !campo) return undefined;
  // ADR 251: este campo ya tiene su teclado; la bandeja flotante no lo toma.
  if (!raiz.closest('[data-kp-flotante]')) campo.dataset.kpMontado = '';
  const usarSistema = () => !_esMovil() || (sistema && S.config?.tecladoTelefono === true);
  const boton = raiz.querySelector('[data-kp-sistema]');
  const kp = raiz.querySelector('.kp');
  const menu = raiz.querySelector('.kp-menu');
  const dice = raiz.querySelector('[data-kp-dice]');
  const unidad = campo.dataset.tecladoUnidad ?? '';
  const cero = 'conCero' in campo.dataset;
  const decimales = _conComa(modo) ? decimalesDe(campo) : modo ? 0 : 2;
  // ENT.2: el porcentaje escribe con coma y deja punto en el campo.
  const escrito = () => (modo ? campo.value.replace('.', ',').replace(/[^\d,]/g, '') : campo.value.replace(/[^\d,-]/g, ''));
  if (modo === 'porcentaje') entregarConPunto(campo);

  // La cuenta vive mientras el campo diga lo que ella dejó. Si llega otro valor
  // (una ficha, pegar, un teclado físico), empieza de nuevo desde ese.
  let cuenta = nuevaCuenta(escrito());
  let dejado = campo.value;
  const alDia = () => { if (campo.value !== dejado) { cuenta = nuevaCuenta(escrito()); dejado = campo.value; } };

  // La coma va una sola vez; con los decimales llenos, los números se apagan.
  const apagar = () => {
    if (!modo) return;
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
    const delTelefono = usarSistema();
    campo.inputMode = delTelefono ? (modo === 'entero' || modo === 'codigo' ? 'numeric' : 'decimal') : 'none';
    raiz.classList.toggle('kp-oculto', delTelefono);
    if (boton) boton.textContent = delTelefono ? 'Usar el teclado de Finko' : 'Usar el teclado del teléfono';
  };
  const pintar = () => {
    apagar();
    const vacia = modo ? !campo.value.trim() : !((desdeMiles(campo.value) ?? 0) > 0);
    // GUI.2 (ADR 219 D3): sin escribir, la acción del teclado se ve gris (y
    // responde: tocarla dice qué falta).
    kp?.classList.toggle('kp--vacio', vacia);
    if (modo) return;
    const mal = Boolean(problema(cuenta));
    kp?.classList.toggle('kp--mal', mal);
    kp?.toggleAttribute('hidden', cuenta.menu);
    menu?.toggleAttribute('hidden', !cuenta.menu);
    const ultimo = cuenta.t[cuenta.t.length - 1];
    for (const k of raiz.querySelectorAll('.kp [aria-pressed]')) {
      k.setAttribute('aria-pressed', String(k.dataset.tecla === '%' ? cuenta.pct : k.dataset.tecla === ultimo));
    }
    const l = leerCuenta(cuenta);
    if (lectura) {
      lectura.classList.toggle('pmonto__lee--vacia', vacia);
      if (!l.mal && !l.pide && !l.cuenta) lectura.textContent = vacia ? vacio : '';
    }
    _pintarCuenta(campo, lectura, l);
  };
  const alLeer = () => { alDia(); pintar(); };

  /** Lo que oye quien no ve la pantalla: el valor y, si hay, la operación. */
  const decir = () => {
    if (!dice) return;
    const l = leerCuenta(cuenta);
    const porque = l.mal || l.pide || [l.cuenta, l.dato, ...l.notas].filter(Boolean).join('. ');
    dice.textContent = [l.mal ? '' : escritoEnBarra(campo.value, modo, unidad), porque].filter(Boolean).join('. ');
  };
  const escribir = (valor, e) => {
    campo.value = valor;
    dejado = campo.value;
    campo.dispatchEvent(new Event('input', { bubbles: true }));
    // Otro lector pudo recortarlo (la primera vez): se sigue desde lo que quedó.
    alLeer();
    decir();
    if (e?.isTrusted) marcarCambios(campo);
  };
  const ponerCuenta = (nueva, e) => {
    cuenta = nueva;
    const r = total(cuenta);
    // Quien escribe centavos los ve en toda la app, salvo que haya elegido que no.
    if (!Number.isNaN(r) && !Number.isInteger(r) && ve('centavos') && !S.config.centavos && !S.config.centavosElegido) {
      S.config.centavos = true;
      save();
    }
    escribir(miles(valorDe(cuenta, { cero })), e);
  };
  const tocar = (tecla, e) => {
    if (tecla === 'pegar') { campo.dispatchEvent(new Event('kp:pegar')); return; }
    if (modo === 'codigo' && tecla !== 'borrar') { if (escrito().length < max) escribir(escrito() + tecla, e); return; }
    if (modo) { escribir(aplicarTecla(escrito(), tecla, { decimales, max }), e); return; }
    alDia();
    ponerCuenta(teclear(cuenta, tecla, { cero }), e);
  };
  const cerrar = () => {
    if (modo || !enCuenta(cuenta)) return;
    dejado = campo.value;
    cuenta = nuevaCuenta(escrito());
    pintar();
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
      if (!campo.value && !enCuenta(cuenta)) return;
      vaciado = true;
      cuenta = nuevaCuenta();
      escribir('', e);
      navigator.vibrate?.(12);
    }, BORRAR_TODO_MS);
  });
  for (const tipo of ['pointerup', 'pointercancel', 'pointerleave']) raiz.addEventListener(tipo, soltar);
  raiz.addEventListener('contextmenu', (e) => { if (e.target.closest('.kp')) e.preventDefault(); });

  // Con una cuenta que no da, la acción no avanza: la cifra ya dice por qué.
  raiz.addEventListener('click', (e) => {
    if (!e.target.closest('.kp__accion')) return;
    if (problema(cuenta)) { e.stopPropagation(); e.preventDefault(); decir(); } else cerrar();
  }, true);

  const ocultar = (foco = true) => {
    const bandeja = _bandejaDe(raiz);
    recogerBandeja(bandeja, true, { pregunta: _preguntaDe(bandeja ?? raiz), valor: escritoEnBarra(campo.value, modo, unidad), foco });
  };
  raiz.addEventListener('click', (e) => {
    const deMenu = e.target.closest('[data-kp-porcentaje]');
    if (deMenu) {
      ponerCuenta(escogerPorcentaje(cuenta, deMenu.dataset.kpPorcentaje), e);
      // El menú se fue con el foco: vuelve a las teclas, no al principio de la página.
      if (document.activeElement !== campo) kp.querySelector('[data-tecla="%"]')?.focus({ preventScroll: true });
      return;
    }
    const tecla = e.target.closest('[data-tecla]');
    if (tecla) {
      if (vaciado && tecla.dataset.tecla === 'borrar') { vaciado = false; return; }
      vaciado = false;
      tocar(tecla.dataset.tecla, e);
      if (cuenta.menu && document.activeElement !== campo) menu?.querySelector('button')?.focus({ preventScroll: true });
      return;
    }
    if (e.target.closest('[data-kp-ocultar]')) {
      if (document.activeElement === campo) campo.blur();
      ocultar();
      return;
    }
    if (e.target.closest('[data-kp-sistema]')) {
      S.config.tecladoTelefono = S.config.tecladoTelefono !== true;
      save();
      cerrar();
      aplicarModo();
      if (usarSistema()) campo.focus();
    }
  });

  // Un teclado físico conectado al teléfono: los signos hacen cuentas y, con una
  // empezada, los números también son de ella. Escape esconde las teclas.
  campo.addEventListener('keydown', (e) => {
    if (usarSistema() || e.ctrlKey || e.metaKey || e.altKey || e.isComposing) return;
    // Solo el de la persona: el que despacha `cerrarComoEscape` cierra la hoja.
    if (e.key === 'Escape' && e.isTrusted && raiz.querySelector('[data-kp-ocultar]') && tecladoALaVista(_bandejaDe(raiz))) {
      e.stopPropagation();
      e.preventDefault();
      ocultar(false);
      return;
    }
    if (modo) return;
    alDia();
    const tecla = /^\d$/.test(e.key) ? e.key : _DEL_FISICO[e.key];
    if (!tecla || !(enCuenta(cuenta) || (campo.value && tecla in SIGNOS) || tecla === '%')) return;
    e.preventDefault();
    tocar(tecla, e);
  });

  campo.addEventListener('input', alLeer);
  const bandeja = _bandejaDe(raiz);
  if (bandeja) _vigilarBandeja(bandeja);
  aplicarModo();
  pintar();
  return { cerrar };
}
