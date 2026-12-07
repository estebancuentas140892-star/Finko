/**
 * captura-telefono.js - la forma de los formularios del teléfono que no
 * tienen una propia (ADR 142 D2 y D4, FORM.2c).
 *
 * Un formulario la pide con atributos y el dominio no aprende nada nuevo:
 *
 * - `data-etapas-monto="¿Cuánto abonas?"`: **mover dinero en dos etapas**
 *   (Monto · Revisar). El primer campo `data-miles` del formulario pasa a la
 *   etapa del monto, con el teclado de Finko y su lectura en palabras; lo
 *   demás queda tal cual en "Revisar", bajo el monto, que se toca para
 *   cambiarlo. `data-atajos='[{"t":"La cuota","v":350000}]'` pone atajos
 *   sobre el teclado que llevan directo a revisar.
 * - `data-captura`: **los controles de Finko** en vez de los del sistema. Un
 *   `<select>` pasa a ser el desplegable de Finko (con buscador desde 16
 *   opciones) y un `type="date"`, una fila que abre "Hoy", "Ayer" y el
 *   calendario de Finko. Los campos reales siguen ahí, ocultos, con su
 *   `name` y su valor: `FormData`, `validar*` y los listeners de `change`
 *   del dominio no cambian.
 *
 * Corre en `abrirModal` (registrado por `initCapturaTelefono`), después de
 * que el dominio llenó el formulario, así que vale para los formularios que
 * se pintan en cada apertura y para los que se reutilizan. Solo bajo 1024 px.
 */

import { esc as _esc, f, hoy } from '../infra/utils.js';
import { desdeMiles, miles } from '../infra/miles.js';
import { registrarAlAbrir } from './modales.js';
import { marcarCambios } from './hojas.js';
import { htmlTecladoFinko, montarTecladoFinko, montoEnPalabras, recogerBandeja, escritoEnBarra } from './teclado-finko.js';
import { htmlMiniHoja, abrirMiniHoja, cerrarMiniHoja, miniHojaAbierta } from './mini-hoja.js';
import { htmlCalendario, montarCalendario } from './calendario-finko.js';
import { montarPreguntas, valorDeBloque, vestirCifra } from './preguntas.js';
import { vestirTextos } from './texto-telefono.js';

const MQ_MOVIL = '(max-width: 1023.98px)';
const _esMovil = () => window.matchMedia?.(MQ_MOVIL).matches === true;

/** Desde cuántas opciones el desplegable trae buscador (ADR 142 D2). */
export const OPCIONES_CON_BUSCADOR = 16;

const _DIAS = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
const _MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto',
  'septiembre', 'octubre', 'noviembre', 'diciembre'];

/**
 * Cómo se lee una fecha ISO en la fila: "Hoy", "Ayer" o "Martes 3 de
 * noviembre" (con el año si no es el actual). Pura salvo el reloj.
 *
 * @param {string} iso
 * @param {string} [hoyIso]
 * @returns {string} '' si no es una fecha.
 */
export function fechaEnPalabras(iso, hoyIso = hoy()) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso ?? '')) return '';
  const [a, m, d] = iso.split('-').map(Number);
  const [ha, hm, hd] = hoyIso.split('-').map(Number);
  const ayer = new Date(ha, hm - 1, hd - 1);
  if (iso === hoyIso) return 'Hoy';
  if (new Date(a, m - 1, d).getTime() === ayer.getTime()) return 'Ayer';
  return _diaConNombre(iso, ha);
}

/** "Martes 3 de noviembre", con el año solo si no es `anioActual`. */
function _diaConNombre(iso, anioActual) {
  const [a, m, d] = iso.split('-').map(Number);
  return `${_DIAS[new Date(a, m - 1, d).getDay()]} ${d} de ${_MESES[m - 1]}${a !== anioActual ? ` de ${a}` : ''}`;
}

/**
 * GAS.15i (ADR 195 D5): la fecha corta de una fila, "Mar 24 nov" (con el año
 * si no es el actual). Pura salvo el reloj.
 *
 * @param {string} iso
 * @param {string} [hoyIso]
 * @returns {string} '' si no es una fecha.
 */
export function fechaCorta(iso, hoyIso = hoy()) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso ?? '')) return '';
  const [a, m, d] = iso.split('-').map(Number);
  const dia = _DIAS[new Date(a, m - 1, d).getDay()].slice(0, 3);
  return `${dia} ${d} ${_MESES[m - 1].slice(0, 3)}${a !== Number(hoyIso.slice(0, 4)) ? ` ${a}` : ''}`;
}

const _ayerIso = () => {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

/** El texto de un rótulo sin la pastilla "Opcional". */
const _rotulo = (label) => {
  if (!label) return '';
  const copia = label.cloneNode(true);
  copia.querySelectorAll('.form-optional, .sr-only').forEach(el => el.remove());
  return copia.textContent.replace(/\s+/g, ' ').trim();
};

let _secuencia = 0;
const _idPara = (el, prefijo) => {
  if (!el.id) el.id = `${prefijo}-${++_secuencia}`;
  return el.id;
};

/** Lo que cada control de Finko sabe hacer para volver a pintarse. */
const _refrescos = new WeakMap();

/**
 * GAS.15i: vuelve a pintar el control de Finko de un campo cuyo valor o
 * `data-vacio` cambió por código (sin él, el botón dice lo de antes).
 * @param {HTMLElement|null} campo
 */
export function refrescarCampoFinko(campo) {
  const boton = campo?.id ? document.getElementById(`${campo.id}-finko`) : null;
  if (boton) _refrescos.get(boton)?.();
}

/**
 * Inserta el botón que reemplaza un control del sistema y apunta su rótulo a él.
 * @returns {HTMLButtonElement}
 */
function _campoFinko(original, form) {
  const id = _idPara(original, 'campo');
  const label = form.querySelector(`label[for="${CSS.escape(id)}"]`);
  const boton = document.createElement('button');
  boton.type = 'button';
  boton.id = `${id}-finko`;
  boton.setAttribute('aria-haspopup', 'dialog');
  // GAS.15i (ADR 195 D5): con `data-fila`, una fila con su ícono y su rótulo
  // a la izquierda y el valor a la derecha ("Primer pago   Mar 24 nov  >").
  const fila = original.dataset.fila;
  boton.className = fila ? 'campo-finko campo-finko--fila' : 'campo-finko';
  boton.innerHTML = fila
    ? `<svg class="icon campo-finko__ico" aria-hidden="true"><use href="#i-agenda"/></svg><span class="campo-finko__k">${_esc(fila)}</span><span class="campo-finko__v"></span><svg class="icon campo-finko__chev" aria-hidden="true"><use href="#i-chevron-right"/></svg>`
    : '<span class="campo-finko__v"></span><svg class="icon campo-finko__chev" aria-hidden="true"><use href="#i-chevron-down"/></svg>';
  original.insertAdjacentElement('afterend', boton);
  if (label) label.htmlFor = boton.id;
  return boton;
}

// ── El desplegable de Finko ──────────────────────────────────────

/**
 * Un `<select>` pasa a ser el desplegable de Finko. Las opciones se leen al
 * abrir (el dominio puede cambiarlas); elegir una escribe el `<select>`,
 * despacha `change` y vuelve.
 *
 * @param {HTMLSelectElement} select
 * @param {HTMLFormElement} form
 */
export function mejorarSelect(select, form) {
  if ('finko' in select.dataset) return;
  select.dataset.finko = '';
  const boton = _campoFinko(select, form);
  select.hidden = true;
  select.tabIndex = -1;
  select.setAttribute('aria-hidden', 'true');
  const titulo = _rotulo(form.querySelector(`label[for="${boton.id}"]`)) || 'Elige una opción';
  form.insertAdjacentHTML('beforeend', htmlMiniHoja({
    id: `${select.id}-mini`,
    titulo,
    cuerpo: '<div class="desplegable" role="listbox" data-desplegable></div>',
  }));
  const mini = form.querySelector(`#${CSS.escape(select.id)}-mini`);
  const lista = mini.querySelector('[data-desplegable]');
  lista.setAttribute('aria-label', titulo);

  const opciones = () => [...select.options].filter(o => !o.disabled && !(o.value === '' && select.required));
  const refrescar = () => {
    const elegida = [...select.options].find(o => o.value === select.value);
    const vacia = !elegida || elegida.value === '';
    boton.querySelector('.campo-finko__v').textContent = vacia ? 'Elegir' : elegida.textContent.trim();
    boton.classList.toggle('campo-finko--vacio', vacia);
  };

  const pintar = (filtro = '') => {
    const norm = (s) => s.toLocaleLowerCase('es').normalize('NFD').replace(/\p{Diacritic}/gu, '');
    const ops = opciones();
    const buscador = ops.length >= OPCIONES_CON_BUSCADOR;
    const filas = [];
    let grupo = null;
    for (const o of ops) {
      if (filtro && !norm(o.textContent).includes(norm(filtro))) continue;
      const g = o.parentElement?.tagName === 'OPTGROUP' ? o.parentElement.label : null;
      if (g && g !== grupo) { filas.push(`<p class="desplegable__grupo">${_esc(g)}</p>`); grupo = g; }
      const sel = o.value === select.value;
      filas.push(`<button type="button" class="desplegable__f" role="option" aria-selected="${sel}" data-valor="${_esc(o.value)}"><span class="desplegable__txt"><span class="desplegable__t">${_esc(o.value === '' ? 'Sin elegir' : o.textContent.trim())}</span></span><span class="desplegable__ok" aria-hidden="true"></span></button>`);
    }
    if (filas.length === 0) filas.push('<p class="mini-hoja__ayuda">No hay nada con ese nombre.</p>');
    if (buscador && !mini.querySelector('[data-desplegable-buscar]')) {
      lista.insertAdjacentHTML('beforebegin', `<label class="buscar-finko"><svg class="icon" aria-hidden="true"><use href="#i-search"/></svg><span class="sr-only">Buscar</span><input type="search" class="buscar-finko__in" placeholder="Buscar" autocomplete="off" data-texto="busqueda" autocapitalize="off" autocorrect="off" spellcheck="false" inputmode="search" enterkeyhint="search" data-desplegable-buscar /></label>`);
      mini.querySelector('[data-desplegable-buscar]').addEventListener('input', (e) => pintar(e.target.value));
    }
    lista.innerHTML = filas.join('');
  };

  boton.addEventListener('click', () => {
    const buscar = mini.querySelector('[data-desplegable-buscar]');
    if (buscar) buscar.value = '';
    pintar();
    abrirMiniHoja(mini, { origen: boton });
    mini.querySelector('[aria-selected="true"]')?.focus({ preventScroll: true });
  });
  lista.addEventListener('click', (e) => {
    const fila = e.target.closest('[data-valor]');
    if (!fila) return;
    select.value = fila.dataset.valor;
    select.dispatchEvent(new Event('change', { bubbles: true }));
    if (e.isTrusted) marcarCambios(select);
    cerrarMiniHoja(mini);
    refrescar();
  });
  select.addEventListener('change', refrescar);
  _refrescos.set(boton, refrescar);
  refrescar();
}

// ── La fecha de Finko ────────────────────────────────────────────

/**
 * Un `type="date"` pasa a ser una fila que abre "Hoy", "Ayer" (si es la
 * fecha de algo que ya pasó, `name="fecha"`) y el calendario de Finko. El
 * campo queda `type="hidden"` con su `name` y su valor ISO.
 *
 * @param {HTMLInputElement} input
 * @param {HTMLFormElement} form
 */
export function mejorarFecha(input, form) {
  if ('finko' in input.dataset) return;
  input.dataset.finko = '';
  const boton = _campoFinko(input, form);
  const pasada = input.name === 'fecha';
  const opcional = !input.required;
  input.type = 'hidden';
  const titulo = _rotulo(form.querySelector(`label[for="${boton.id}"]`)) || '¿Qué fecha?';
  const atajos = pasada ? `
        <div class="fecha-chips" role="group" aria-label="Atajos">
          <button type="button" class="chip-fecha" data-fecha-atajo="hoy">Hoy</button>
          <button type="button" class="chip-fecha" data-fecha-atajo="ayer">Ayer</button>
        </div>` : '';
  form.insertAdjacentHTML('beforeend', htmlMiniHoja({
    id: `${input.id}-mini`,
    titulo,
    cuerpo: `${atajos}${htmlCalendario()}`,
    pie: opcional ? '<button type="button" class="btn btn-ghost" data-fecha-quitar>Quitar la fecha</button>' : '',
  }));
  const mini = form.querySelector(`#${CSS.escape(input.id)}-mini`);

  const refrescar = () => {
    const texto = fechaEnPalabras(input.value);
    const largo = 'fila' in input.dataset
      ? fechaCorta(input.value)
      : texto === 'Hoy' || texto === 'Ayer'
        ? `${texto} · ${_diaConNombre(input.value, Number(hoy().slice(0, 4))).toLowerCase()}`
        : texto;
    // GAS.12d: `data-vacio` dice qué fecha se pide cuando la pantalla no
    // muestra su rótulo ("Primer pago (opcional)").
    boton.querySelector('.campo-finko__v').textContent = largo || input.dataset.vacio || 'Elegir fecha';
    boton.classList.toggle('campo-finko--vacio', !texto);
  };
  const escribir = (iso) => {
    input.value = iso;
    input.dispatchEvent(new Event('input', { bubbles: true }));
    input.dispatchEvent(new Event('change', { bubbles: true }));
    marcarCambios(input);
    cerrarMiniHoja(mini);
    refrescar();
  };
  const mostrar = montarCalendario(mini.querySelector('[data-calendario-finko]'), {
    valor: input.value,
    alElegir: escribir,
  });

  boton.addEventListener('click', () => {
    mostrar(input.value || hoy());
    abrirMiniHoja(mini, { origen: boton });
  });
  mini.addEventListener('click', (e) => {
    const atajo = e.target.closest('[data-fecha-atajo]');
    if (atajo) escribir(atajo.dataset.fechaAtajo === 'ayer' ? _ayerIso() : hoy());
    if (e.target.closest('[data-fecha-quitar]')) escribir('');
  });
  _refrescos.set(boton, refrescar);
  refrescar();
}

// ── Números que no son dinero ───────────────────────────────────

/**
 * Un `type="number"` (una tasa) pasa a texto con el teclado numérico del
 * teléfono, sin las flechas del sistema. La coma se escribe como punto, que
 * es lo que leen `validar*` y `normalizar*`. ENT.2 (ADR 218 D5): una tasa con
 * el teclado de porcentaje se ve con coma y entrega punto (`entregarConPunto`).
 *
 * @param {HTMLInputElement} input
 */
export function mejorarNumero(input) {
  if ('finko' in input.dataset) return;
  input.dataset.finko = '';
  const decimal = String(input.step || '').includes('.') || input.step === 'any';
  input.type = 'text';
  // ENT.2 (ADR 218): con el teclado de Finko montado, su modo manda.
  if (!('teclado' in input.dataset)) input.inputMode = decimal ? 'decimal' : 'numeric';
  input.autocomplete = 'off';
  const coma = input.dataset.teclado === 'porcentaje';
  input.addEventListener('input', () => {
    if (coma) { if (input.value.includes('.')) input.value = input.value.replace(/\./g, ','); }
    else if (input.value.includes(',')) input.value = input.value.replace(/,/g, '.');
  });
}

// ── Mover dinero en dos etapas ───────────────────────────────────

const _etapas = new WeakMap();

/**
 * GUI.2 (ADR 219 D3): la acción de la bandeja es la cuarta columna del
 * teclado. "Siguiente" pasa a "Revisar" (antes "Continuar", GUI.1 D2: un
 * solo verbo); "Listo" cierra la mini-hoja de un monto suelto, que puede
 * quedar vacío (`data-vacio-sigue`).
 */
const _ACCION_SIGUIENTE = '<button type="button" class="btn btn-primary kp__accion" data-etapa-seguir>Siguiente<svg class="icon" aria-hidden="true"><use href="#i-arrow-right"/></svg></button>';
const _ACCION_LISTO = '<button type="button" class="btn btn-primary kp__accion" data-mini-cerrar data-vacio-sigue><svg class="icon" aria-hidden="true"><use href="#i-check"/></svg>Listo</button>';

/**
 * Monto · Revisar sobre un formulario de mover dinero que ya existe.
 * @param {HTMLFormElement} form `[data-etapas-monto]`
 */
export function montarEtapasMonto(form) {
  if (_etapas.has(form)) return;
  const campo = form.querySelector('input[data-miles]');
  if (!campo) return;
  const overlay = form.closest('.modal-overlay');
  const cab = overlay?.querySelector('.modal__header');
  const cuerpo = form.closest('.modal__body');
  const id = _idPara(campo, 'monto');
  const pregunta = form.dataset.etapasMonto || _rotulo(form.querySelector(`label[for="${CSS.escape(id)}"]`)) || '¿Cuánto?';
  let atajos = [];
  try { atajos = JSON.parse(form.dataset.atajos || '[]'); } catch { atajos = []; }

  // Lo que había queda en "Revisar"; el monto se muda a su etapa.
  const revisar = document.createElement('section');
  revisar.className = 'etapa-gasto';
  revisar.dataset.etapa = 'revisar';
  revisar.hidden = true;
  const contenedor = campo.closest('.monto-hero, .form-group');
  for (const hijo of [...form.childNodes]) {
    if (hijo.nodeType === 1 && hijo.matches('input[type="hidden"], .mini-hoja')) continue;
    revisar.appendChild(hijo);
  }
  form.classList.add('form-etapas');
  form.dataset.etapas = '';
  form.insertAdjacentHTML('afterbegin', `
      <ol class="etapas" aria-label="Etapas">
        <li class="etapa" data-etapa-de="monto">Monto</li>
        <li class="etapa" data-etapa-de="revisar">Revisar</li>
      </ol>
      <section class="etapa-gasto etapa-gasto--monto" data-etapa="monto" aria-labelledby="${id}-q">
        <div class="pmonto form-group">
          <span class="pmonto__v">
            <span class="pmonto__signo" aria-hidden="true">$</span>
            <span class="pmonto__caja" data-valor="0"></span>
          </span>
          <p class="pmonto__lee" id="${id}-lee" aria-live="polite"></p>
        </div>
        <div class="bandeja bandeja--etapa" role="group" aria-labelledby="${id}-q">
          <label class="bandeja__q pmonto__q" id="${id}-q" for="${id}" tabindex="-1" data-etapa-foco data-bandeja-q>${_esc(pregunta)}</label>
          ${atajos.length === 0 ? '' : `
          <div class="riel-chips" role="group" aria-label="Atajos">
            ${atajos.map(a => `<button type="button" class="atajo-monto" data-atajo-monto="${Number(a.v) || 0}"><span class="atajo-monto__k">${_esc(a.t)}</span><span class="atajo-monto__v">${f(Number(a.v) || 0)}</span></button>`).join('')}
          </div>`}
          <div class="kp-zona" data-kp-zona>${htmlTecladoFinko({ icono: true, accion: _ACCION_SIGUIENTE })}</div>
        </div>
      </section>`);
  form.querySelector('[data-etapa="monto"]').insertAdjacentElement('afterend', revisar);
  revisar.insertAdjacentHTML('afterbegin', `
      <button type="button" class="recibo__cab recibo__cab--suelta" data-etapa-ir="monto">
        <span class="recibo__monto" data-recibo-monto></span>
        <span class="recibo__lee" data-recibo-lee></span>
        <span class="sr-only">. Cambiar el monto</span>
      </button>`);

  // El campo de siempre, vestido de cifra grande.
  const caja = form.querySelector('.pmonto__caja');
  caja.appendChild(campo);
  campo.classList.remove('input', 'input--big-amount');
  campo.classList.add('pmonto__in');
  campo.size = 1;
  campo.setAttribute('enterkeyhint', 'next');
  campo.setAttribute('aria-describedby', `${id}-lee`);
  // Su rótulo y su caja quedan sin uso; las ayudas del campo siguen en "Revisar".
  contenedor?.querySelectorAll(`label[for="${CSS.escape(id)}"]:not(.pmonto__q), .monto-hero__label, .monto-hero__box`)
    .forEach(el => { el.hidden = true; });

  const pmonto = form.querySelector('.pmonto');
  const pintarMonto = () => {
    caja.dataset.valor = campo.value || '0';
    pmonto.classList.toggle('pmonto--vacio', !campo.value);
    pmonto.classList.toggle('pmonto--largo', campo.value.length > 9);
    const m = desdeMiles(campo.value) ?? 0;
    form.querySelector('[data-recibo-monto]').textContent = f(m);
    form.querySelector('[data-recibo-lee]').textContent = montoEnPalabras(m);
  };
  montarTecladoFinko(form.querySelector('[data-kp-zona]'), campo, form.querySelector(`#${CSS.escape(id)}-lee`), {
    vacio: 'Márcalo con el teclado de abajo',
  });
  campo.addEventListener('input', pintarMonto);

  // Cabecera: "Volver" en "Revisar".
  let atras = cab?.querySelector('[data-etapa-atras]');
  if (cab && !atras) {
    cab.insertAdjacentHTML('afterbegin', '<button type="button" class="btn btn-icon btn-ghost modal__atras" data-etapa-atras aria-label="Volver al monto" hidden><svg class="icon" aria-hidden="true"><use href="#i-arrow-left"/></svg></button>');
    atras = cab.querySelector('[data-etapa-atras]');
  }

  let actual = 'monto';
  const irA = (etapa, { foco = true } = {}) => {
    actual = etapa;
    // ENT.1 (ADR 218 D3): volver al monto abre la bandeja.
    recogerBandeja(form.querySelector('.bandeja--etapa'), false, { foco: false });
    form.dataset.etapaActual = etapa;
    for (const s of form.children) if (s.dataset.etapa) s.hidden = s.dataset.etapa !== etapa;
    for (const li of form.querySelectorAll('.etapa')) {
      const on = li.dataset.etapaDe === etapa;
      li.classList.toggle('etapa--on', on);
      li.classList.toggle('etapa--hecha', etapa === 'revisar' && li.dataset.etapaDe === 'monto');
      if (on) li.setAttribute('aria-current', 'step'); else li.removeAttribute('aria-current');
    }
    if (atras) atras.hidden = etapa === 'monto';
    pintarMonto();
    if (cuerpo) cuerpo.scrollTop = 0;
    if (foco) {
      const destino = etapa === 'monto'
        ? form.querySelector('[data-etapa-foco]')
        : revisar.querySelector('[data-etapa-ir]');
      destino?.focus({ preventScroll: true });
    }
  };
  const seguir = () => {
    if (!((desdeMiles(campo.value) ?? 0) > 0)) {
      pmonto.classList.add('pmonto--error');
      const lee = form.querySelector(`#${CSS.escape(id)}-lee`);
      lee.textContent = 'Escribe cuánto. Por ejemplo: 50.000';
      return;
    }
    pmonto.classList.remove('pmonto--error');
    irA('revisar');
  };

  form.addEventListener('click', (e) => {
    if (e.target.closest('[data-etapa-seguir]')) { seguir(); return; }
    if (e.target.closest('[data-etapa-ir]')) { irA('monto'); return; }
    const atajo = e.target.closest('[data-atajo-monto]');
    if (atajo) {
      campo.value = miles(Number(atajo.dataset.atajoMonto));
      campo.dispatchEvent(new Event('input', { bubbles: true }));
      if (e.isTrusted) marcarCambios(campo);
      seguir();
    }
  });
  form.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.isComposing && e.target === campo) { e.preventDefault(); seguir(); }
  });
  atras?.addEventListener('click', () => {
    if ([...form.querySelectorAll('.mini-hoja')].some(miniHojaAbierta)) return;
    irA('monto');
  });
  // Un error del monto al guardar lleva a su etapa.
  new MutationObserver(() => {
    if (campo.getAttribute('aria-invalid') === 'true' && actual !== 'monto') irA('monto');
  }).observe(campo, { attributes: true, attributeFilter: ['aria-invalid'] });

  // ENT.4 (ADR 218 D8): los montos sueltos y la tasa de "Revisar", en filas
  // que abren una mini-hoja con la bandeja.
  for (const suelto of [...revisar.querySelectorAll('input[data-miles], input[data-teclado="porcentaje"]')]) {
    if (suelto !== campo) _montarSuelto(form, suelto);
  }

  _etapas.set(form, { irA, pintarMonto });
}

// ── Montos sueltos en una mini-hoja (ENT.4, ADR 218 D8) ──────────

/**
 * ENT.4 (ADR 218 D8): un monto suelto de "Revisar" (la comisión del retiro o
 * del avance) o la tasa del avance se lee como una fila con su valor
 * ("Comisión $8.900", "Tasa 25,5 % E.A."); tocarla abre una mini-hoja con el
 * campo de siempre, la misma bandeja del teclado de Finko y "Listo". El campo
 * no cambia de nombre ni de formato. `data-fila` en el grupo da el nombre
 * corto de la fila; sin él, la fila dice el rótulo.
 *
 * @param {HTMLFormElement} form
 * @param {HTMLInputElement} campo
 */
function _montarSuelto(form, campo) {
  const grupo = campo.closest('.form-group');
  if (!grupo || grupo.closest('.mini-hoja')) return;
  const id = _idPara(campo, 'suelto');
  const modo = campo.dataset.teclado === 'porcentaje' ? 'porcentaje' : '';
  const unidad = campo.dataset.tecladoUnidad ?? '';
  const label = grupo.querySelector(`label[for="${CSS.escape(id)}"]`);
  const titulo = _rotulo(label) || 'Dato';
  const nombre = grupo.dataset.fila || titulo;

  // La fila va donde estaba el grupo; las sueltas seguidas, en el mismo recibo.
  let lista = grupo.previousElementSibling;
  if (!lista?.matches('.recibo--sueltos')) {
    lista = document.createElement('div');
    lista.className = 'recibo recibo--sueltos';
    grupo.before(lista);
  }
  const fila = document.createElement('button');
  fila.type = 'button';
  fila.className = 'recibo__fila campo-finko';
  fila.setAttribute('aria-haspopup', 'dialog');
  fila.innerHTML = `<span class="recibo__txt"><span class="recibo__k">${_esc(nombre)}</span><span class="recibo__v" data-suelto-valor></span></span><svg class="icon recibo__chev" aria-hidden="true"><use href="#i-chevron-right"/></svg>`;
  lista.appendChild(fila);

  // La mini-hoja: el título es la pregunta; el rótulo queda para el lector.
  form.insertAdjacentHTML('beforeend', htmlMiniHoja({ id: `${id}-mini`, titulo, cuerpo: '' }));
  const mini = form.querySelector(`#${CSS.escape(id)}-mini`);
  const cuerpo = mini.querySelector('.mini-hoja__cuerpo');
  cuerpo.appendChild(grupo);
  grupo.classList.add('suelto');
  label?.classList.add('sr-only');
  let lectura;
  if (modo === 'porcentaje') {
    lectura = vestirCifra(campo);
  } else {
    if (!campo.closest('.input-group')) {
      const caja = document.createElement('div');
      caja.className = 'input-group';
      campo.before(caja);
      caja.innerHTML = '<span class="input-prefix" aria-hidden="true">$</span>';
      caja.append(campo);
      campo.classList.add('input--has-prefix');
    }
    campo.closest('.input-group').insertAdjacentHTML('afterend', `<p class="kp-cifra__lee" id="${_esc(id)}-lee" aria-live="polite"></p>`);
    lectura = grupo.querySelector(`#${CSS.escape(id)}-lee`);
    campo.setAttribute('aria-describedby', [campo.getAttribute('aria-describedby'), `${id}-lee`].filter(Boolean).join(' '));
  }
  cuerpo.insertAdjacentHTML('beforeend', `
      <div class="bandeja bandeja--mini">
        <div class="kp-zona" data-kp-zona>${htmlTecladoFinko({ icono: true, ocultar: false, modo, accion: _ACCION_LISTO })}</div>
      </div>`);
  montarTecladoFinko(cuerpo.querySelector('[data-kp-zona]'), campo, lectura, { modo, max: Number(campo.dataset.tecladoMax) || 3 });

  const pintar = () => {
    const v = escritoEnBarra(campo.value, modo, unidad);
    fila.querySelector('[data-suelto-valor]').textContent = v;
    fila.classList.toggle('recibo__fila--vacia', v === 'Sin escribir');
  };
  pintar();
  _refrescos.set(fila, pintar);
  campo.addEventListener('input', pintar);
  fila.addEventListener('click', () => abrirMiniHoja(mini, { origen: fila, alCerrar: pintar }));
  // Enter en el campo es "Listo", no guardar el formulario.
  grupo.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.isComposing && e.target === campo) {
      e.preventDefault();
      cerrarMiniHoja(mini);
    }
  });
  // Un error del campo al guardar se ve en su fila.
  new MutationObserver(() => {
    fila.classList.toggle('recibo__fila--alerta', campo.getAttribute('aria-invalid') === 'true');
  }).observe(campo, { attributes: true, attributeFilter: ['aria-invalid'] });
}

// ── Ajustes: lista con su valor y una mini-hoja (ADR 142 D7) ──────

/**
 * Un formulario de Ajustes `[data-ajustes]` se lee como una lista: cada dato
 * es una fila con su valor a la derecha, y cambiarlo abre una mini-hoja con
 * ese campo y "Listo". Al cerrarla, si algo cambió, el formulario se envía
 * como siempre (su `submit` de Ajustes guarda y avisa "Guardado").
 *
 * @param {HTMLFormElement} form
 */
export function montarAjustes(form) {
  if ('ajustesMontados' in form.dataset) return;
  form.dataset.ajustesMontados = '';
  const grupos = [...form.children].filter(el => el.matches('.form-group, fieldset'));
  if (grupos.length === 0) return;
  const lista = document.createElement('div');
  lista.className = 'recibo ajustes-lista';
  form.prepend(lista);
  const firma = () => JSON.stringify([...new FormData(form)]);
  let antes = firma();

  grupos.forEach((grupo, i) => {
    const id = `${form.id || 'ajustes'}-dato-${i}`;
    const rotulo = _rotulo(grupo.querySelector(':scope > .label, :scope > legend') ?? grupo.querySelector('.label, legend')) || 'Dato';
    const fila = document.createElement('button');
    fila.type = 'button';
    fila.className = 'recibo__fila';
    fila.innerHTML = `<span class="recibo__txt"><span class="recibo__k">${_esc(rotulo)}</span><span class="recibo__v" data-ajuste-valor></span></span><svg class="icon recibo__chev" aria-hidden="true"><use href="#i-chevron-right"/></svg>`;
    lista.appendChild(fila);
    form.insertAdjacentHTML('beforeend', htmlMiniHoja({
      id: `${id}-mini`,
      titulo: rotulo,
      cuerpo: '',
      pie: '<button type="button" class="btn btn-primary" data-mini-cerrar>Listo</button>',
    }));
    const mini = form.querySelector(`#${CSS.escape(id)}-mini`);
    mini.querySelector('.mini-hoja__cuerpo').appendChild(grupo);
    const pintar = () => {
      const v = valorDeBloque(grupo);
      fila.querySelector('[data-ajuste-valor]').textContent = v || 'Sin escribir';
      fila.classList.toggle('recibo__fila--vacia', !v);
    };
    pintar();
    fila.addEventListener('click', () => {
      abrirMiniHoja(mini, {
        origen: fila,
        alCerrar: () => {
          pintar();
          const ahora = firma();
          if (ahora === antes) return;
          antes = ahora;
          form.requestSubmit();
        },
      });
    });
    // Enter en el campo de texto es "Listo".
    grupo.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && e.target.matches('input:not([type="radio"]):not([type="checkbox"])')) {
        e.preventDefault();
        cerrarMiniHoja(mini);
      }
    });
  });
}

// ── En cada apertura ─────────────────────────────────────────────

/**
 * Prepara los formularios de una hoja que se abre: etapas y controles de
 * Finko la primera vez; en cada apertura, vuelve al monto y repinta lo que
 * el dominio llenó.
 *
 * @param {HTMLElement} overlay
 */
const SELECTOR_FORMS = 'form[data-captura], form[data-etapas-monto], form[data-preguntas], form[data-ajustes]';

/** Formularios ya preparados: con la hoja abierta no se vuelven a tocar. */
const _preparados = new WeakSet();

/**
 * Prepara un formulario: armazón, etapas y controles de Finko. `overlay` es
 * null para los que no viven en una hoja (Ajustes).
 */
function _prepararForm(form, overlay, reabierta) {
  _preparados.add(form);
  // Primero el armazón: el día del mes deja de ser un número antes de mejorar los números.
  if (overlay && 'preguntas' in form.dataset) montarPreguntas(form, overlay, { reabierta });
  for (const s of form.querySelectorAll('select:not([data-finko])')) mejorarSelect(s, form);
  for (const d of form.querySelectorAll('input[type="date"]:not([data-finko])')) mejorarFecha(d, form);
  for (const n of form.querySelectorAll('input[type="number"]:not([data-finko])')) mejorarNumero(n);
  if ('etapasMonto' in form.dataset) {
    montarEtapasMonto(form);
    _etapas.get(form)?.irA('monto', { foco: false });
  }
  if ('ajustes' in form.dataset) montarAjustes(form);
  // ENT.5 (ADR 218 D9): cada texto con el teclado del teléfono que le sirve.
  vestirTextos(form);
  for (const b of form.querySelectorAll('.campo-finko')) _refrescos.get(b)?.();
}

export function prepararHojaTelefono(overlay) {
  if (!_esMovil()) return;
  const reabierta = !('open' in overlay.dataset);
  for (const form of overlay.querySelectorAll(SELECTOR_FORMS)) {
    // Con la hoja abierta, un formulario ya preparado no se toca: el armazón
    // perdería la pregunta en la que va.
    if (!reabierta && _preparados.has(form)) continue;
    _prepararForm(form, overlay, reabierta);
  }
}

/**
 * Un formulario que aparece después (el dominio vuelve a pintar con la hoja
 * abierta, o uno de Ajustes que no vive en una hoja) se prepara solo.
 * @param {MutationRecord[]} cambios
 */
function _alAparecer(cambios) {
  if (!_esMovil()) return;
  for (const c of cambios) {
    for (const n of c.addedNodes) {
      if (n.nodeType !== 1) continue;
      const forms = n.matches(SELECTOR_FORMS) ? [n] : [...n.querySelectorAll(SELECTOR_FORMS)];
      for (const form of forms) {
        if (_preparados.has(form) || !form.isConnected) continue;
        const overlay = form.closest('.modal-overlay');
        if (!overlay) _prepararForm(form, null, true);
        else if ('open' in overlay.dataset) prepararHojaTelefono(overlay);
      }
    }
  }
}

/** Se llama una vez desde bootstrap.js. */
export function initCapturaTelefono() {
  registrarAlAbrir(prepararHojaTelefono);
  new MutationObserver(_alAparecer).observe(document.body, { childList: true, subtree: true });
  // Los que ya están en la página (Ajustes se pinta antes de este init).
  if (_esMovil()) {
    for (const form of document.querySelectorAll(SELECTOR_FORMS)) {
      if (!form.closest('.modal-overlay') && !_preparados.has(form)) _prepararForm(form, null, true);
    }
  }
}
