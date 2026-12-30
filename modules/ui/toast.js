/**
 * ui/toast.js - aviso visual efimero, generico para toda la app.
 *
 * Hasta GAS.2a el unico toast visual de Finko era `.logro-toast`, propiedad
 * privada del dominio `logros` (nadie mas puede importar su index.js sin
 * violar ADN 10). Este modulo es el mismo patron (cola de uno a la vez,
 * autocierre pausable por hover, cierre manual con la X, `role="status"`)
 * pero vive en `ui/` para que cualquier dominio lo use sin acoplarse a otro.
 *
 * Primer consumidor: `gastos/index.js` (`_guardarGasto()`), GAS.2a.
 *
 * CSS requerido (styles/components/nudges.css, bloque "TOAST GENERICO"):
 *   .fk-toast, .fk-toast--ok/--alerta/--peligro, .fk-toast__icono,
 *   .fk-toast__body, .fk-toast__titulo, .fk-toast__detalle,
 *   .fk-toast__cerrar; reusa @keyframes toastIn/toastOut de base.css.
 */

import { esc as _esc, htmlEnLineas } from '../infra/utils.js';
import { icon } from '../infra/icons.js';
import { htmlTinoSol } from '../infra/ilustraciones.js';
import { bancoAvatar } from '../infra/bancos.js';
import { logoSuelto } from '../infra/logo-suelto.js';

const DURACION_MS = 5000;
/** Un aviso con Tino celebra algo y se lee con calma (ADR 127 D9). */
const DURACION_TINO_MS = 7000;
/** Un aviso con "Deshacer" da tiempo de leerlo y de tocarlo (ADR 142 D4). */
const DURACION_ACCION_MS = 8000;

/** Icono por tono cuando el caller no elige uno explicito. */
const _ICONO_POR_TONO = {
  ok:      'boton-listo',
  alerta:  'aviso-sombrero',
  peligro: 'aviso-sombrero',
};

// Un toast a la vez, igual que el de logros: todos se posicionan en el mismo
// punto fijo y con la pausa por hover la vida de un toast ya no es
// predecible como para escalonarlos con timers.
const _cola = [];
let _activo = false;
/** Desde cuándo un aviso ya se leyó, y le da paso a lo que la persona hizo después. */
const LEIDO_MS = 2000;
/** Los que llegan casi a la vez son de lo mismo: cada uno se queda su tiempo. */
const JUNTOS_MS = 300;
/** Cierra el que está a la vista, si es de los que ceden su lugar o ya se leyó. */
let _cederLugar = null;

/**
 * Encola un toast. Si ya hay uno visible, este espera su turno, hasta que el
 * otro se alcance a leer: lo último que hizo la persona no puede esperar los
 * 8 segundos del anterior (ADR 310).
 *
 * @param {{
 *   titulo:  string,
 *   detalle?: string | string[],
 *   cifras?:  { logo: string, texto: string, valor: string, debe?: boolean }[],
 *   tono?:    'ok' | 'alerta' | 'peligro',
 *   icono?:   string,
 *   tino?:    string,
 *   lugar?:   { banco: string, icono?: string|null },
 *   figura?:  string,
 *   accion?:  { texto: string, alTocar: () => void },
 *   enlace?:  { texto: string, metal?: string, alTocar: () => void }|null,
 *   cede?:    boolean,
 *   escena?:  string,
 * }} opciones - `detalle`: con una lista, cada dato va en su línea. Una frase
 *   sola pierde el punto final (regla del 2026-12-24, docs/DISENO.md). `cifras`:
 *   cómo quedó cada lugar, con su logo (HTML ya seguro), qué es y cuánto (ADR 349). `tino`: una pose de Tino (ADR 127 D9) en lugar del ícono.
 *   `lugar`: la cuenta de la que habla: su logo suelto, en el metal de su color (ADR 391 D6).
 *   `figura`: HTML ya seguro del dibujo de lo que se anotó, como su categoría (ADR 391 D7).
 *   `accion`: un botón de texto ("Deshacer", ADR 142 D4 y 062) que cierra
 *   el aviso y llama a `alTocar`. `enlace`: algo más que se puede hacer, al
 *   lado de la acción ("Me cobraron más", ADR 283 y 301). `cede`: se va
 *   apenas llega otro ("Queda para después" no puede tapar "Pagaste la luz").
 *   `escena`: HTML ya seguro que muestra lo que pasó, encima de las cifras (ADR 368).
 */
export function mostrarToast({ titulo, detalle = '', cifras = [], tono = 'ok', icono, tino, lugar = null, figura = '', accion = null, enlace = null, cede = false, escena = '' }) {
  _cola.push({ titulo, detalle, cifras, tono, icono: icono ?? _ICONO_POR_TONO[tono], tino, lugar, figura, accion, enlace, cede, escena });
  if (_activo) _cederLugar?.();
  else _siguiente();
}

function _siguiente() {
  const sig = _cola.shift();
  if (!sig) { _activo = false; return; }
  _activo = true;
  _crear(sig);
}

/** Una frase sola es un dato y va sin punto; varias son una explicación y conservan los suyos. */
const _sinPuntoSiEsUnDato = (t) => (/[.?!] /.test(t) ? t : t.replace(/\.$/, ''));

/** "Te queda en Bancolombia" y, debajo, "$2.460.000". */
const _htmlCifra = ({ logo, texto, valor, debe = false }) => `<div class="fk-toast__cifra cifra-pieza${debe ? ' cifra-pieza--debe' : ''}">${logo}<p><span>${_esc(texto)}</span> <b>${_esc(valor)}</b></p></div>`;
const _htmlBoton = (clase, { texto, metal }) => `<button type="button" class="fk-toast__${clase}"${metal || texto === 'Deshacer' ? ` data-metal="${metal ?? 'cielo'}"` : ''}>${texto === 'Deshacer' ? icon('deshacer') : ''}${_esc(texto)}</button>`;

function _crear({ titulo, detalle, cifras, tono, icono, tino, lugar: cuenta, figura: propia, accion, enlace, cede, escena }) {
  // Un "Otro lugar" sin dibujo propio no tiene logo que mostrar: va con el chulo.
  const lugar = !tino && cuenta && (cuenta.banco !== 'Otro' || cuenta.icono) ? cuenta : null;
  const toast = document.createElement('div');
  toast.className = `fk-toast fk-toast--${tono}${tino ? ' fk-toast--tino' : ''}${lugar ? ' fk-toast--lugar' : ''}`;
  toast.setAttribute('role', 'status');
  toast.setAttribute('aria-live', 'polite');
  const figura = tino
    ? htmlTinoSol(tino, { tamano: 64, clase: 'fk-toast__tino' })
    : lugar ? (lugar.banco === 'Otro' ? bancoAvatar(lugar.banco, lugar.icono) : logoSuelto(lugar.banco))
    : propia || `<span class="fk-toast__icono" aria-hidden="true">${icon(icono)}</span>`;
  const lineas = htmlEnLineas([detalle].flat().filter(Boolean).map(_sinPuntoSiEsUnDato).map(_esc));
  toast.innerHTML = `
    ${figura}
    <div class="fk-toast__body">
      <p class="fk-toast__titulo">${_esc(titulo)}</p>
      ${lineas ? `<p class="fk-toast__detalle">${lineas}</p>` : ''}
    </div>
    ${escena}
    ${cifras.length ? `<div class="fk-toast__cifras">${cifras.map(_htmlCifra).join('')}</div>` : ''}
    ${accion || enlace ? `<div class="fk-toast__pie">${accion ? _htmlBoton('accion', accion) : ''}${enlace ? _htmlBoton('enlace', enlace) : ''}</div>` : ''}
    <button type="button" class="fk-toast__cerrar" aria-label="Cerrar aviso">${icon('x')}</button>`;

  document.body.appendChild(toast);
  // Celular pequeño con letra grande: antes que tapar qué pasó, se va la escena.
  if (escena && toast.offsetTop < 0) {
    toast.querySelector('.escena').remove();
    if (toast.offsetTop < 0) Object.assign(toast.style, { maxHeight: `${toast.offsetHeight + toast.offsetTop - 8}px`, overflowY: 'auto' });
  }

  // Nota: NO armar un `animationend` defensivo global. La animacion de
  // entrada (`toastIn`) dispara `animationend` ~350ms despues; el listener
  // del fade se arma recien dentro de `cerrar()` para no confundirse con
  // la entrada (mismo cuidado que logros/index.js).
  let cerrado  = false;
  let removido = false;
  const cerrar = () => {
    if (cerrado || !toast.isConnected) return;
    cerrado = true;
    _cederLugar = null;
    toast.classList.add('fade');
    const onFin = () => {
      if (removido) return; // animationend + fallback no deben avanzar la cola 2 veces
      removido = true;
      toast.remove();
      _siguiente();
    };
    toast.addEventListener('animationend', onFin, { once: true });
    // Fallback por si animationend no dispara (prefers-reduced-motion).
    setTimeout(onFin, 400);
  };

  // Autocierre pausable: al entrar el cursor se congela el tiempo restante,
  // al salir se retoma (con un minimo para que no muera apenas salga).
  let restante = accion ? DURACION_ACCION_MS : (tino ? DURACION_TINO_MS : DURACION_MS);
  let inicio   = Date.now();
  let timer    = setTimeout(cerrar, restante);

  const pausar = () => {
    if (cerrado || timer === null) return;
    clearTimeout(timer);
    timer = null;
    restante -= Date.now() - inicio;
  };
  const seguir = () => {
    if (cerrado || timer !== null) return;
    // Con el foco adentro sigue en pausa aunque el dedo ya se haya ido.
    if (toast.contains(document.activeElement)) return;
    inicio = Date.now();
    timer = setTimeout(cerrar, Math.max(restante, 1000));
  };
  toast.addEventListener('mouseenter', pausar);
  toast.addEventListener('mouseleave', seguir);
  // TEL.1c (ADR 199 D16): en el teléfono no hay puntero encima. El aviso con
  // "Deshacer" también espera mientras el dedo o el foco están en él, y
  // sigue al soltar.
  toast.addEventListener('pointerdown', pausar);
  toast.addEventListener('focusin', pausar);
  toast.addEventListener('pointerup', (e) => { if (e.pointerType !== 'mouse') seguir(); });
  toast.addEventListener('pointercancel', seguir);
  toast.addEventListener('focusout', (e) => { if (!toast.contains(e.relatedTarget)) setTimeout(seguir, 0); });
  const cerrarYa = () => {
    if (timer !== null) clearTimeout(timer);
    cerrar();
  };
  // Con el dedo o el foco encima no se va: lo está usando.
  const daPaso = () => { if (timer !== null) cerrarYa(); };
  if (cede) _cederLugar = cerrarYa;
  else {
    let hayOtro = false;
    setTimeout(() => { if (!cerrado) _cederLugar = () => { hayOtro = true; }; }, JUNTOS_MS);
    setTimeout(() => {
      if (cerrado) return;
      _cederLugar = daPaso;
      if (hayOtro) daPaso();
    }, LEIDO_MS);
  }
  toast.querySelector('.fk-toast__cerrar').addEventListener('click', cerrarYa);
  for (const [clase, boton] of [['accion', accion], ['enlace', enlace]]) {
    toast.querySelector(`.fk-toast__${clase}`)?.addEventListener('click', () => {
      cerrarYa();
      boton.alTocar();
    });
  }
}
