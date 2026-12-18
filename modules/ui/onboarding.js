/**
 * onboarding.js - wizard inicial para usuarios nuevos.
 *
 * Fase 6: stub funcional que auto-completaba el onboarding.
 * Fase 13: wizard real de 2 pasos (nombre + bienvenida) usando el sistema de modales.
 * LEG.2: paso 2, aceptación obligatoria del paquete legal antes de entrar.
 *
 * Contrato:
 * - Si el usuario ya completó el wizard, no hace nada.
 * - Si cierra con Escape en cualquier paso, S.onboarded queda en false y
 *   nada se guarda → el wizard reaparece desde el paso 1 en la próxima visita.
 * - Solo aceptar el paso legal (paso 2) persiste el onboarding.
 * - APR.6a (ADR 100 D1): antes del nombre, "¿Quién va a usar Finko?". El
 *   adulto sigue por aquí; el niño, por onboarding-nino.js, dentro del mismo
 *   overlay; el código de la familia (NUBE.3) sube a esa primera pantalla.
 * - MEJ.2b (ADR 227 D3): aceptados los documentos, y sin cuentas, Tino
 *   pregunta dónde manejas tu dinero. Es opcional: "Lo hago después" entra a
 *   Inicio. El onboarding ya quedó guardado al aceptar.
 * - NIV.1 (ADR 230 D4): antes de esa pregunta, "¿Cómo quieres usar Finko?",
 *   con los tres niveles. Un toque; sin elegir, queda Principiante, que se
 *   guarda al aceptar los documentos por si cierran aquí.
 */

import { S, EventBus } from '../core/state.js';
import { navigate } from '../infra/router.js';
import { save } from '../core/storage.js';
import { abrirModal, cerrarModal } from './modales.js';
import { renderAll } from '../infra/render.js';
import { announce } from '../infra/a11y.js';
import { mostrarErroresForm } from '../infra/form-errors.js';
import { esc, hoy } from '../infra/utils.js';
import { icon, isotipo } from '../infra/icons.js';
import { htmlTino, htmlTinoSol } from '../infra/ilustraciones.js';
import { registrarAccion } from './actions.js';
import { renderBloqueAceptacion, registrarAceptacion } from './aceptacion-legal.js';
import { empezarCaminoNino, manejarFormNino, volverEnCaminoNino } from './onboarding-nino.js';
import { NIVELES, NIVEL_AL_EMPEZAR, elegirNivel } from '../infra/nivel.js';

/** Nombre capturado en el paso 1, en memoria hasta que el paso 2 lo persiste. */
let _nombreTemp = '';

/**
 * Inicializa el flujo de onboarding.
 * Si el usuario ya completó el wizard, retorna inmediatamente.
 */
export function initOnboarding() {
  if (S.onboarded) return;
  registrarAccion('onboarding-adulto', () => _pintarPaso1());
  registrarAccion('onboarding-nino', () => empezarCaminoNino());
  registrarAccion('onboarding-volver', (el) => {
    if (!volverEnCaminoNino(el)) volverAlInicio();
  });
  registrarAccion('onboarding-primera-cuenta', (el) => {
    _entrar();
    navigate('tesoreria');
    EventBus.emit('cuenta:crear', { tipo: el?.dataset?.tipo ?? '', nomina: el?.dataset?.nomina === '1' });
  });
  registrarAccion('onboarding-despues', () => _entrar());
  // NIV.1 (ADR 230 D4): elegir un nivel, o "Lo elijo después" sin
  // `data-nivel`, sigue a la primera cuenta.
  registrarAccion('onboarding-nivel', (el) => {
    elegirNivel(el?.dataset?.nivel ?? '');
    _despuesDelNivel();
  });
  _mostrarWizard();
}

/**
 * La primera pantalla y el camino del niño llevan la piel del niño a toda la
 * pantalla; el camino del adulto vuelve al diálogo de siempre (ADR 124 D9).
 *
 * @param {boolean} si
 */
function _pielNino(si) {
  document.getElementById('onboarding')?.classList.toggle('kid-piel', si);
}

function _pintarPaso1() {
  const body = document.querySelector('#onboarding #onboarding-body');
  if (!body) return;
  _pielNino(false);
  body.innerHTML = htmlPasoNombre();
  body.querySelector('input')?.focus();
}

// ── WIZARD ───────────────────────────────────────────────────────

function _mostrarWizard() {
  const overlay = document.getElementById('onboarding');
  if (!overlay) return;

  _nombreTemp = '';

  // Inyectar el contenido del wizard en el body del modal: primero, quién
  // va a usar Finko (ADR 100 D1).
  const body = overlay.querySelector('#onboarding-body');
  if (body) body.innerHTML = _renderQuien();
  _pielNino(true);

  abrirModal(overlay);

  // Listener del formulario - delegado dentro del overlay.
  overlay.addEventListener('submit', _onSubmitWizard);
}

function _onSubmitWizard(e) {
  e.preventDefault();
  const form = e.target;

  if (manejarFormNino(form)) return;
  if (form.id === 'form-onboarding') {
    _onSubmitPaso1(form);
  } else if (form.id === 'form-onboarding-legal') {
    _onSubmitPaso2(form);
  }
}

function _onSubmitPaso1(form) {
  const nombre = form.querySelector('[name="nombre"]')?.value?.trim() ?? '';

  // ADR 098 D10 (hallazgo N14): el aviso solo llegaba al lector de pantalla y
  // "Continuar" parecía no hacer nada. Ahora se ve, con el mismo bloque de
  // errores de todos los formularios (que también lo anuncia).
  if (!nombre) {
    mostrarErroresForm(form, ['Escribe tu nombre para continuar.'], 'Falta un dato:');
    return;
  }

  _nombreTemp = nombre;

  const overlay = document.getElementById('onboarding');
  const body = overlay?.querySelector('#onboarding-body');
  if (body) {
    body.innerHTML = _renderPaso2(nombre);
    body.querySelector('input, button')?.focus();
  }
}

function _onSubmitPaso2(form) {
  const acepto = form.querySelector('[name="acepto"]')?.checked === true;
  if (!acepto) {
    mostrarErroresForm(form, ['Marca la casilla para confirmar que aceptas los documentos.'], 'Falta un paso:');
    return;
  }

  // Guardar perfil, aceptación legal y marcar onboarding completo.
  S.perfil.nombre = _nombreTemp;
  registrarAceptacion();
  S.onboarded = true;
  // Referencia del aviso de respaldo atrasado si el usuario nunca exporta uno
  // (CFG.4b, ADR 043 D2.2): el reloj arranca acá, no antes.
  if (!S.config || typeof S.config !== 'object') S.config = {};
  S.config.primerUsoISO = hoy();
  // NIV.1 (ADR 230 D4): quien empieza y no elige, o cierra en el paso del
  // nivel, queda en el más sencillo. Elegir otro lo cambia enseguida.
  S.config.nivel = NIVEL_AL_EMPEZAR;
  save();
  EventBus.emit('onboarding:completado');
  renderAll();

  const body = document.querySelector('#onboarding #onboarding-body');
  if (!body) {
    _entrar();
    return;
  }
  body.innerHTML = htmlPasoNivel();
  body.querySelector('h2')?.focus({ preventScroll: true });
}

/**
 * Lo que sigue al nivel. MEJ.2b (ADR 227 D3): sin cuentas, la primera se
 * ofrece antes de entrar.
 */
function _despuesDelNivel() {
  const body = document.querySelector('#onboarding #onboarding-body');
  if (body && !(S.cuentas ?? []).some(c => c.activa !== false)) {
    body.innerHTML = htmlPasoPrimeraCuenta(_nombreTemp);
    body.querySelector('h2')?.focus({ preventScroll: true });
    return;
  }
  _entrar();
}

/** Cierra el onboarding y deja Inicio arriba, con la bienvenida. */
function _entrar() {
  const overlay = document.getElementById('onboarding');
  if (overlay) cerrarModal(overlay);
  _arrancarArriba();
  announce(`¡Bienvenido a Finko, ${_nombreTemp}!`);
}

/**
 * Inicio arranca arriba al terminar el onboarding (Etapa 1, ADR 226 D2). En
 * el teléfono, el teclado del paso del nombre podía dejar la página corrida
 * hacia arriba al cerrarse: se suelta el foco del campo y se salta a 0, otra
 * vez en el cuadro siguiente por si el teclado termina de bajar después.
 */
function _arrancarArriba() {
  const activo = document.activeElement;
  if (activo?.matches?.('input, textarea, select')) activo.blur();
  const saltar = () => window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
  saltar();
  window.requestAnimationFrame?.(saltar);
}

// ── TEMPLATES ────────────────────────────────────────────────────

/**
 * Paso 1 del wizard. El hero lleva la marca "F" de NAV2.1b (ADR 040 D4) y
 * no un emoji: el 💚 se renderizaba distinto en cada sistema operativo, así
 * que la primera impresión de la app cambiaba de dibujo según el teléfono
 * (DIS.6/C2, hallazgo H2). Los estilos de las clases .onboarding__* viven
 * en styles/modals.css.
 */
/**
 * Primera pantalla (APR.6a, ADR 100 D1): quién va a usar Finko. El niño que
 * descarga la app solo no cae en el formulario de un adulto; el código de la
 * familia (NUBE.3) sube acá desde el paso del nombre.
 */
function _renderQuien() {
  return `
    <div class="onboarding-quien">
      <div class="onboarding__hero" aria-hidden="true">${isotipo()}</div>
      <h2 class="onboarding__title" id="onboarding-quien-titulo" tabindex="-1">Te damos la bienvenida a Finko</h2>
      <p class="onboarding__desc">¿Quién va a usar Finko en este teléfono?</p>
      <div class="onboarding-quien__opciones">
        <button type="button" class="onboarding-quien__opcion" data-action="onboarding-adulto">
          <span class="onboarding-quien__icono" aria-hidden="true">${icon('cuentas')}</span>
          <span class="onboarding-quien__textos">
            <span class="onboarding-quien__t">Soy adulto</span>
            <span class="onboarding-quien__s">Tu dinero, tus gastos, tus deudas y tus metas</span>
          </span>
        </button>
        <button type="button" class="onboarding-quien__opcion" data-action="onboarding-nino">
          <span class="onboarding-quien__icono onboarding-quien__icono--nino" aria-hidden="true">${htmlTino('saluda', { tamano: 64 })}</span>
          <span class="onboarding-quien__textos">
            <span class="onboarding-quien__t">Soy niño o niña</span>
            <span class="onboarding-quien__s">De 7 a 12 años: aprende y cuida tu alcancía</span>
          </span>
        </button>
      </div>
      <p class="onboarding__note">
        <button type="button" class="btn btn-ghost btn-sm onboarding-quien__codigo" data-action="nube-codigo-nino">Tengo un código de mi familia</button>
      </p>
      <p class="onboarding__note onboarding-quien__pie">Todo se guarda en este teléfono. La cuenta en la nube es opcional.</p>
    </div>`;
}

/**
 * El paso del nombre del adulto. Tino saluda en el lugar del isotipo
 * (ADR 130 D1): es la primera vez que la persona ve la app por dentro. El
 * isotipo sigue en "¿Quién va a usar Finko?", la pantalla de la marca.
 * @returns {string}
 */
export function htmlPasoNombre() {
  return `
    <form id="form-onboarding" novalidate>
      <button type="button" class="btn btn-ghost btn-sm onboarding__volver" data-action="onboarding-volver">${icon('arrow-left')}Volver</button>
      ${htmlTinoSol('saluda', { tamano: 96, clase: 'onboarding__tino' })}
      <h2 class="onboarding__title">¡Bienvenido a Finko!</h2>
      <p class="onboarding__desc">
        Tu gestión financiera personal, en tu idioma y sin complicaciones.
        Primero, ¿cómo te llamas?
      </p>
      <div class="form-group">
        <label for="onboarding-nombre" class="label">Tu nombre</label>
        <input id="onboarding-nombre" name="nombre" class="input" type="text"
               placeholder="Ej. Camilo" required aria-required="true"
               autocomplete="given-name" />
      </div>
      <div class="onboarding__footer">
        <button type="submit" class="btn btn-primary btn-lg">Siguiente →</button>
      </div>
      <p class="onboarding__note">
        Tus datos se guardan en tu dispositivo. La cuenta en la nube es opcional.
      </p>
    </form>`;
}

/**
 * Vuelve a la primera pantalla, "¿Quién va a usar Finko?" (ADR 100 D1): la
 * usan el "Volver" del adulto y del niño, y la pantalla del código del niño
 * (`config/nube.js`, NUBE.3).
 */
export function volverAlInicio() {
  const body = document.querySelector('#onboarding #onboarding-body');
  if (!body) return;
  body.innerHTML = _renderQuien();
  _pielNino(true);
  body.querySelector('#onboarding-quien-titulo')?.focus({ preventScroll: true });
}

/**
 * "¿Cómo quieres usar Finko?" (NIV.1, ADR 230 D4): los tres niveles con la
 * frase de cada uno y "Lo elijo después" pegado al pie, como la primera
 * cuenta. Tino explica; la nota dice que se cambia cuando quieras.
 * @returns {string}
 */
export function htmlPasoNivel() {
  const opcion = (n) => `
        <button type="button" class="onboarding-quien__opcion" data-action="onboarding-nivel" data-nivel="${n.id}">
          <span class="onboarding-quien__icono" aria-hidden="true"><svg class="icon"><use href="#${n.icono}"/></svg></span>
          <span class="onboarding-quien__textos">
            <span class="onboarding-quien__t">${n.nombre}</span>
            <span class="onboarding-quien__s">${n.frase}</span>
          </span>
        </button>`;
  return `
    <div class="onboarding-nivel">
      ${htmlTinoSol('explica', { tamano: 88, clase: 'onboarding__tino' })}
      <h2 class="onboarding__title" id="onboarding-nivel-titulo" tabindex="-1">¿Cómo quieres usar Finko?</h2>
      <p class="onboarding__desc" id="onboarding-nivel-pregunta">Elige cuánta información quieres ver. Tus datos son los mismos en los tres.</p>
      <div class="onboarding-quien__opciones" role="group" aria-labelledby="onboarding-nivel-pregunta">${NIVELES.map(opcion).join('')}
      </div>
      <p class="onboarding__note">Puedes cambiarlo cuando quieras en Ajustes.</p>
      <div class="onboarding__footer onboarding-cuenta__salida">
        <button type="button" class="btn btn-ghost btn-lg" data-action="onboarding-nivel">Lo elijo después</button>
      </div>
    </div>`;
}

/** Las opciones de "¿Dónde manejas tu dinero?" (MEJ.2b, ADR 227 D3). */
const _PRIMERA_CUENTA = [
  { tipo: 'ahorros', nomina: true, titulo: 'Cuenta de nómina', sub: 'Donde te pagan el sueldo', icono: 'i-saldo' },
  { tipo: 'ahorros', titulo: 'Cuenta de ahorros', sub: 'En un banco o en Nequi, Daviplata...', icono: 'i-ahorro' },
  { tipo: 'corriente', titulo: 'Cuenta corriente', sub: 'Para pagos frecuentes', icono: 'i-cuentas' },
  { tipo: 'efectivo', titulo: 'Efectivo', sub: 'Billetes y monedas que llevas contigo', icono: 'c-billete' },
  { tipo: '', titulo: 'Otra', sub: 'Una tarjeta de crédito u otra cuenta', icono: 'i-plus' },
];

/**
 * El paso opcional de la primera cuenta (MEJ.2b, ADR 227 D3): Tino pregunta
 * dónde recibes o manejas tu dinero. Cada opción abre "Agregar" ya en ese
 * tipo; la de nómina, además, ofrece anotar el salario al guardarla.
 * @param {string} nombre
 * @returns {string}
 */
export function htmlPasoPrimeraCuenta(nombre) {
  const opcion = (x) => `
        <button type="button" class="onboarding-quien__opcion" data-action="onboarding-primera-cuenta" data-tipo="${x.tipo}"${x.nomina ? ' data-nomina="1"' : ''}>
          <span class="onboarding-quien__icono" aria-hidden="true"><svg class="icon"><use href="#${x.icono}"/></svg></span>
          <span class="onboarding-quien__textos">
            <span class="onboarding-quien__t">${x.titulo}</span>
            <span class="onboarding-quien__s">${x.sub}</span>
          </span>
        </button>`;
  return `
    <div class="onboarding-cuenta">
      ${htmlTinoSol('anima', { tamano: 88, clase: 'onboarding__tino' })}
      <h2 class="onboarding__title" id="onboarding-cuenta-titulo" tabindex="-1">¡Listo, ${esc(nombre)}!</h2>
      <p class="onboarding__desc" id="onboarding-cuenta-pregunta">Empecemos organizando tu dinero. ¿Dónde lo recibes o lo manejas principalmente?</p>
      <div class="onboarding-quien__opciones" role="group" aria-labelledby="onboarding-cuenta-pregunta">${_PRIMERA_CUENTA.map(opcion).join('')}
      </div>
      <div class="onboarding__footer onboarding-cuenta__salida">
        <button type="button" class="btn btn-ghost btn-lg" data-action="onboarding-despues">Lo hago después</button>
      </div>
    </div>`;
}

/**
 * Paso 2 del wizard (LEG.2): aceptación obligatoria del paquete legal antes
 * de entrar. El bloque de checkbox + enlaces es compartido con el gate de
 * re-aceptación de usuarios existentes (aceptacion-legal.js).
 * @param {string} nombre - ya validado en el paso 1, solo para personalizar el saludo.
 */
function _renderPaso2(nombre) {
  return `
    <form id="form-onboarding-legal" novalidate>
      <h2 class="onboarding__title">Gracias, ${esc(nombre)}</h2>
      <p class="onboarding__desc">
        Un último paso antes de entrar: revisa y acepta estos documentos.
      </p>
      ${renderBloqueAceptacion()}
      <div class="onboarding__footer">
        <button type="submit" class="btn btn-primary btn-lg">Entrar a Finko</button>
      </div>
    </form>`;
}
