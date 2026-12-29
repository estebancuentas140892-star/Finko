/**
 * config/view.js - HTML del panel de configuración.
 * Puede leer S. No puede mutarlo. Sin lógica de negocio.
 */

import { miles, desdeMiles } from '../../infra/miles.js';
import { S } from '../../core/state.js';
import { f, hoy, esc as _esc } from '../../infra/utils.js';
import { icon } from '../../infra/icons.js';
import { estadoPermiso } from '../../infra/notificaciones.js';
import { SECCIONES_AVISO, LABEL_SECCION_AVISO, DIAS_RESPALDO_ATRASADO } from '../../infra/avisos.js';
import { estadoCuota } from '../../core/storage.js';
import { diasHastaFecha } from '../../infra/bolsas.js';
import { cifradoDisponible } from '../../infra/cripto-respaldo.js';
import { legalVigente, legalDelAnio, estadoVigenciaLegal, APP_VERSION } from '../../core/constants.js';
import { estaInstalada, instaladaDesdeEsteNavegador, esIOS } from '../../ui/install-prompt.js';
import { AVISOS_PREVIOS, HORA_AVISO } from '../../infra/calendario-ics.js';
import { DOCUMENTOS_LEGALES } from './legal.js';
import { candadoActivo, cryptoDisponible, PIN_LARGO_MIN, PIN_LARGO_MAX } from './bloqueo.js';
import { ninos, hayNinos } from '../../infra/perfiles.js';
import { NIVELES, nivelActual, datosNivel, ve } from '../../infra/nivel.js';
import { htmlFamilia } from './familia-view.js';
import { htmlNube } from './nube-view.js';
import { dolarHoy, inflacionHoy, usuraHoy, textoInflacion, textoVigenciaUsura, textoPorcentaje } from '../../infra/indicadores.js';
import { textoCotizacion } from '../../infra/cotizaciones.js';
import { textoTasa } from '../../infra/monedas.js';
import { estadoNube } from './nube.js';
import { textoFamilia } from '../../ui/hoja-perfil.js';
import { htmlCompartirFinko } from '../../ui/compartir-finko.js';
import { htmlCategorias, estadoCategorias } from './categorias-view.js';

// ── FORMATO DE MONTOS EN CAPTURA (B4/R16) ────────────────────────
//
// El par formatear / leer vive en infra desde el ADR 120: lo usan todos los
// campos de dinero. Se reexporta con el nombre de siempre.
export { miles, desdeMiles };

/**
 * Renderiza el panel de configuración completo en `#panel-config`.
 * No-op si el contenedor no existe.
 *
 * B1/R13: la pila plana de diez tarjetas iguales pasa a cinco grupos
 * rotulados, con lo más usado arriba (los dos interruptores) y lo opcional
 * plegado abajo (impuestos).
 */
export function renderPanelConfig() {
  const el = document.getElementById('panel-config');
  if (!el) return;

  const movil = _enMovil();
  // ADR 112 (CFG.6): en el teléfono se abre sola la nube que pide algo (D5).
  const nube = estadoNube();
  if (movil && (nube.eleccion || nube.sesion?.porDecidir || nube.paso === 'codigo' || nube.error)) {
    _filasAbiertas.add('nube');
  }

  // ADR 250: bloques en cuatro grupos, los mismos en los dos anchos. Lo que
  // decía lo mismo o se usa junto va en un solo bloque (`_unir()`).
  // ADR 265: fuera lo que ya está en otro lado o no se usaba (apariencia,
  // letra, atajos). Las categorías se crean en los formularios: "Tus
  // categorías" sale solo con alguna tuya, para cambiarle el nombre,
  // archivarla o borrarla. Centavos va con el nivel y no es de Principiante,
  // como Impuestos; actualizar va en "Acerca de Finko".
  const respaldo = textoUltimoRespaldo(S.config?.ultimoRespaldoISO).replace(/\.$/, '');
  const recordatorios = _estadoRecordatorios();
  const instalada = estaInstalada() || instaladaDesdeEsteNavegador();
  // ADR 267: en el teléfono, la pantalla del diseño nuevo.
  if (movil) {
    el.innerHTML = _renderTelefono(nube, recordatorios, instalada);
    return;
  }
  const grupos = [
    ['Tú y tu familia', [
      ['perfil', _unir([_renderPerfil(), _renderNivel(), ve('centavos') ? _renderCentavos() : '']), `${S.perfil.nombre || 'Sin nombre'}, nivel ${datosNivel().nombre.toLowerCase()}`, { inicial: (S.perfil.nombre || '?').trim().charAt(0).toUpperCase() || '?' }],
      ['familia', htmlFamilia(ninos(), hoy()), textoFamilia(ninos()), { icono: 'users' }],
      ['bloqueo', _renderBloqueo(), !cryptoDisponible() ? 'No disponible' : candadoActivo(S.config?.bloqueo) ? 'Activo' : 'Apagado', { icono: 'lock' }],
    ]],
    ['Tus datos', [
      ['nube', htmlNube(nube), _estadoNube(nube), { icono: 'cloud', aviso: nube.eleccion || nube.sesion?.porDecidir === true }],
      ['datos', _renderDatos(), respaldo, { icono: 'archive', aviso: _respaldoPideAtencion(S.config?.ultimoRespaldoISO) }],
      (S.categoriasPersonalizadas ?? []).length > 0 ? ['categorias', htmlCategorias(), estadoCategorias(), { icono: 'gastos' }] : null,
      ve('impuestos') ? ['impuestos', _renderImpuestos(), 'Opcional', { icono: 'percent' }] : null,
    ]],
    [movil ? 'La app en este teléfono' : 'La app', [
      ['recordatorios', _renderNotificaciones(), recordatorios, { icono: 'bell', aviso: recordatorios === 'Bloqueados en este dispositivo' }],
      ['app', _renderInstalarApp(), instalada ? 'Instalada' : 'Instálala en tu pantalla de inicio', { icono: 'download' }],
    ]],
    ['Información', [
      ['compartir', htmlCompartirFinko(), 'Recomiéndala a alguien', { icono: 'compartir' }],
      ['legal', _renderLegal(), `${DOCUMENTOS_LEGALES.length} documentos`, { icono: 'doc' }],
      ['acerca', _unir([_renderAcercaDe(), _renderActualizar(), _renderTasasEnInternet()]), `Versión ${APP_VERSION}`, { icono: 'info' }],
    ]],
  ];

  // ADR 136 D1: en el teléfono cada bloque es una fila con su teja y su
  // estado; desde 1024px se pinta abierto, como siempre.
  el.innerHTML = `
    ${_renderAvisoVigencia()}
    ${grupos.map(([rotulo, bloques]) => _grupo(rotulo, bloques.filter(Boolean).map(([id, html, estado, opciones]) =>
      movil ? _fila(id, html, estado, opciones) : html))).join('')}
  `;
}

/**
 * Ajustes en el teléfono (ADR 267, el diseño de "Ajustes de Finko"): cuatro
 * grupos (Tú, Valores al día, Tu información y Finko) y "Borrar todo" aparte,
 * al final y en rojo. Arriba, la tarjeta con tu nombre, que se cambia con el
 * lápiz. Lo que se hace de una vez (guardar o recuperar una
 * copia, compartir, buscar actualización) es una fila que lo hace; lo que
 * tiene más adentro se despliega en su sitio, como antes (ADR 112).
 *
 * @param {ReturnType<typeof estadoNube>} nube
 * @param {string} recordatorios - la línea de Recordatorios
 * @param {boolean} instalada
 * @returns {string}
 */
function _renderTelefono(nube, recordatorios, instalada) {
  const ultimo = S.config?.ultimoRespaldoISO;
  const atrasado = _respaldoPideAtencion(ultimo);
  const propias = (S.categoriasPersonalizadas ?? []).length > 0;
  const tu = [
    _filaTeclado(),
    ve('centavos') ? _filaCentavos() : '',
    ve('impuestos') ? _accion('abrir-perfil-fiscal', 'percent', 'Impuestos', 'Para saber si declaras renta') : '',
    propias ? _fila('categorias', htmlCategorias(), estadoCategorias(), { icono: 'gastos' }) : '',
    _fila('familia', htmlFamilia(ninos(), hoy()), textoFamilia(ninos()), { icono: 'users' }),
  ];
  const info = [
    _accion('copia-abrir', 'download', 'Guardar una copia', lineaCopia(ultimo).texto,
      { aviso: atrasado, estadoId: 'config-ultimo-respaldo' }),
    _accion('recuperar-abrir', 'refresh', 'Recuperar tus datos', 'Desde una copia que guardaste'),
    _fila('nube', htmlNube(nube), _estadoNube(nube), { icono: 'cloud', aviso: nube.eleccion || nube.sesion?.porDecidir === true }),
    _fila('bloqueo', _unir([_renderBloqueo(), _renderCuidarCopias()], 'Proteger tus datos'),
      !cryptoDisponible() ? 'Candado no disponible aquí' : candadoActivo(S.config?.bloqueo) ? 'Candado puesto' : 'Candado y contraseña de la copia',
      { icono: 'lock' }),
  ];
  const finko = [
    _fila('recordatorios', _renderNotificaciones(), recordatorios, { icono: 'bell', aviso: recordatorios === 'Bloqueados en este dispositivo' }),
    instalada ? '' : _fila('app', _renderInstalarApp(), 'Ponla en tu pantalla de inicio', { icono: 'download' }),
    _accion('compartir-finko', 'compartir', 'Compartir Finko', 'Recomiéndala a alguien'),
    _fila('legal', _renderLegal(), 'Términos y privacidad', { icono: 'doc' }),
    _filaActualizar(),
  ];
  return `
    ${_renderAvisoVigencia()}
    ${_grupoTel('tu', 'Tú', `${_htmlYo()}${_lista(tu)}`)}
    ${_grupoTel('valores', 'Valores al día', _htmlValoresTelefono())}
    ${_grupoTel('info', 'Tu información', `${_renderAvisoAlmacenamiento()}${_lista(info)}`)}
    ${_grupoTel('finko', 'Finko', _lista(finko))}
    <div class="config-peligro">
      <button type="button" class="config-fila__boton config-peligro__boton" data-action="resetear-app">
        <span class="config-fila__teja config-fila__teja--peligro" aria-hidden="true">${icon('trash')}</span>
        <span class="config-fila__textos">
          <span class="config-fila__nombre">Borrar todo</span>
          <span class="config-fila__estado">No se puede deshacer. Antes, Finko te ofrece guardar una copia.</span>
        </span>
      </button>
    </div>`;
}

/** Un grupo del teléfono: su título y lo que lleva (ADR 267). */
function _grupoTel(id, titulo, cuerpo) {
  return `
    <section class="config-grupo config-grupo--tel" aria-labelledby="config-grupo-${id}">
      <h2 class="config-grupo__label" id="config-grupo-${id}">${_esc(titulo)}</h2>
      ${cuerpo}
    </section>`;
}

/** Las filas de un grupo en una sola tarjeta; sin filas, nada. */
function _lista(filas) {
  const llenas = filas.filter(Boolean);
  return llenas.length ? `<div class="config-lista">${llenas.join('')}</div>` : '';
}

/**
 * Una fila que hace algo con un toque (ADR 267): ícono, nombre, una línea de
 * para qué sirve y la flecha. La acción es la de siempre (`data-action`).
 */
function _accion(accion, icono, nombre, linea, { aviso = false, estadoId = '' } = {}) {
  return `
        <button type="button" class="config-fila__boton config-accion" data-action="${accion}">
          <span class="config-fila__teja" aria-hidden="true">${icon(icono)}</span>
          <span class="config-fila__textos">
            <span class="config-fila__nombre">${_esc(nombre)}</span>
            <span class="config-fila__estado${aviso ? ' config-fila__estado--aviso' : ''}">${aviso ? icon('alert', 'icon icon--sm') : ''}<span${estadoId ? ` id="${estadoId}"` : ''}>${_esc(linea)}</span></span>
          </span>
          ${icon('chevron-right', 'icon icon--sm config-fila__flecha')}
        </button>`;
}

/**
 * El teclado de los valores (ADR 387 D3): su salida al del teléfono vive acá,
 * no encima de las teclas. Solo en el teléfono: en el computador se escribe con
 * el teclado físico.
 */
function _filaTeclado() {
  const activo = S.config?.tecladoTelefono === true;
  return `
        <label class="config-fila__boton config-accion" for="toggle-teclado">
          <span class="config-fila__teja" aria-hidden="true">${icon('teclado')}</span>
          <span class="config-fila__textos">
            <span class="config-fila__nombre">Usar el teclado del teléfono</span>
            <span class="config-fila__estado">${activo ? 'Escribes con el de tu celular' : 'Escribes con el de Finko, que hace cuentas'}</span>
          </span>
          <span class="toggle">
            <input id="toggle-teclado" type="checkbox" role="switch" data-action="toggle-teclado"${activo ? ' checked' : ''} />
            <span class="toggle__track" aria-hidden="true"></span>
          </span>
        </label>`;
}

/** "Mostrar centavos" como interruptor en la fila (ADR 267). */
function _filaCentavos() {
  const activo = S.config?.centavos === true;
  return `
        <label class="config-fila__boton config-accion" for="toggle-centavos">
          <span class="config-fila__teja" aria-hidden="true">${icon('saldo')}</span>
          <span class="config-fila__textos">
            <span class="config-fila__nombre">Mostrar centavos</span>
            <span class="config-fila__estado">${activo ? 'Ves valores como $5.000,60' : 'Los valores van redondeados'}</span>
          </span>
          <span class="toggle">
            <input id="toggle-centavos" type="checkbox" role="switch" data-action="toggle-centavos"${activo ? ' checked' : ''} />
            <span class="toggle__track" aria-hidden="true"></span>
          </span>
        </label>`;
}

/**
 * "Buscar actualización" con la versión en su línea (ADR 267). El resultado
 * lo escribe `config/index.js` en `#config-actualizar-estado`; "Reparar la
 * app" sale debajo solo si la búsqueda no trajo nada nuevo.
 */
function _filaActualizar() {
  return `
        <div class="config-actualizar-tel">
          <button type="button" class="config-fila__boton config-accion" id="config-actualizar-btn" data-action="buscar-actualizacion">
            <span class="config-fila__teja" aria-hidden="true">${icon('refresh')}</span>
            <span class="config-fila__textos">
              <span class="config-fila__nombre">Buscar actualización</span>
              <span class="config-fila__estado">Tienes la versión ${_esc(APP_VERSION)}<span id="config-version-instalada"></span></span>
            </span>
            ${icon('chevron-right', 'icon icon--sm config-fila__flecha')}
          </button>
          <p class="form-hint config-actualizar-tel__estado" id="config-actualizar-estado" role="status" aria-live="polite"></p>
          <button type="button" class="btn btn-ghost config-actualizar-tel__reparar" id="config-reparar-btn" data-action="reparar-app" hidden>
            ¿Sigues viendo una versión vieja? Reparar la app
          </button>
        </div>`;
}

/**
 * La tarjeta de arriba (ADR 267): tu inicial, tu nombre con el lápiz que
 * abre la mini-hoja para cambiarlo. El nivel se escoge en "Tu perfil", al
 * tocar la inicial de Inicio (ADR 384).
 */
function _htmlYo() {
  const nombre = (S.perfil.nombre || '').trim();
  return `
      <div class="config-yo">
        <div class="config-yo__cabeza">
          <span class="config-yo__inicial" aria-hidden="true">${_esc([...nombre][0]?.toUpperCase() || '?')}</span>
          <p class="config-yo__nombre" id="config-perfil-title">${_esc(nombre || 'Sin nombre')}</p>
          <button type="button" class="config-yo__editar" data-action="config-nombre" aria-label="Cambiar tu nombre">${icon('edit')}</button>
        </div>
        <!-- En el teléfono el formulario se vuelve una mini-hoja (ADR 142 D7):
             el lápiz la abre y la lista que pinta queda oculta (CSS). -->
        <div class="config-yo__form">
        <form id="form-perfil" class="config-form" novalidate data-ajustes>
          <div class="form-group">
            <label for="config-nombre" class="label">Tu nombre</label>
            <input id="config-nombre" name="nombre" class="input" type="text" value="${_esc(nombre)}"
                   placeholder="Tu nombre" autocomplete="given-name" />
          </div>
          ${_botonGuardar('config-perfil-ok', 'Guardar')}
        </form>
        </div>
      </div>`;
}

/**
 * "Valores al día" en el teléfono (ADR 267): solo para consultar, sin filas
 * que se toquen, cada valor con una línea en palabras simples. Debajo, el
 * interruptor de consultar en internet (INT.1, ADR 223 D4).
 */
function _htmlValoresTelefono() {
  const activo = S.config?.serviciosExternos !== false;
  return `
      <div class="config-valores">
        <dl class="config-valores__lista">${htmlValoresAlDia()}
        </dl>
        <label class="config-valores__pie" for="toggle-servicios-externos">
          <span class="config-valores__pie-txt">${activo ? 'Solo para consultar. Se ponen al día solos.' : 'Solo para consultar. No se ponen al día: está apagado.'}</span>
          <span class="toggle">
            <input id="toggle-servicios-externos" type="checkbox" role="switch" data-action="toggle-servicios-externos"
                   aria-label="Poner estos valores al día por internet"${activo ? ' checked' : ''} />
            <span class="toggle__track" aria-hidden="true"></span>
          </span>
        </label>
      </div>`;
}

/**
 * La contraseña de la copia y el borrado del navegador, como un bloque para
 * unir al candado en "Proteger tus datos" (ADR 267).
 */
function _renderCuidarCopias() {
  return `
    <section class="config-section" aria-labelledby="config-cuidar-title">
      <h2 class="config-section__title" id="config-cuidar-title">Contraseña de la copia</h2>
      ${_renderCifradoRespaldo()}
      ${_renderPersistencia()}
    </section>`;
}

/**
 * Une varios bloques en uno (ADR 250). El primero pone la tarjeta y el
 * título (o `titulo`, si se da); los demás entran como partes con su
 * subtítulo, y conservan sus ids, así que `config/index.js` los cablea igual.
 *
 * @param {string[]} bloques - HTML de cada `.config-section`
 * @param {string} [titulo] - nombre del bloque unido
 * @returns {string}
 */
function _unir([primero, ...resto], titulo) {
  let base = primero;
  if (titulo) base = base.replace(/(<h2 class="config-section__title"[^>]*>)[\s\S]*?<\/h2>/, `$1${_esc(titulo)}</h2>`);
  const partes = resto.filter(Boolean).map(html => html
    .replace('class="config-section', 'class="config-section config-section--parte')
    .replace('<h2 class="config-section__title"', '<h3 class="config-section__title config-section__title--parte"')
    .replace('</h2>', '</h3>'));
  const fin = base.lastIndexOf('</section>');
  return `${base.slice(0, fin)}${partes.join('')}
    ${base.slice(fin)}`;
}

/**
 * Bajo el corte de escritorio de la app (1024px). `config/index.js` repinta
 * el panel al cruzar el corte, así que basta con leer el ancho al pintarlo.
 */
function _enMovil() {
  return window.matchMedia?.('(max-width: 1023.98px)').matches === true;
}

/**
 * Filas abiertas por la persona (ADR 112 D2). Vive en el módulo y no en el
 * DOM porque el panel se repinta entero al guardar o al cambiar un
 * interruptor, y cambiar el tema no debe cerrar la fila de Apariencia.
 * @type {Set<string>}
 */
const _filasAbiertas = new Set();

/**
 * Convierte el HTML de un bloque en una fila que se despliega en su sitio
 * (ADR 112 D1-D2): el título pasa a ser un botón con `aria-expanded` (patrón
 * acordeón de WAI-ARIA) y lo demás, su cuerpo. Todo bloque de Ajustes abre
 * con su `<h2 class="config-section__title">` y cierra con `</section>`, así
 * que el contenido y los ids que cablea `config/index.js` no se tocan.
 *
 * @param {string} id - nombre de la fila (`data-fila`)
 * @param {string} html - el bloque tal como lo pinta su `_render*()`
 * @param {string} [estado] - una línea con lo que el bloque ya sabe
 * @returns {string}
 */
function _fila(id, html, estado = '', { icono = '', inicial = '', aviso = false } = {}) {
  const iH2     = html.indexOf('<h2');
  const iAbre   = html.indexOf('>', iH2) + 1;
  const iCierra = html.indexOf('</h2>', iAbre);
  const iFin    = html.lastIndexOf('</section>');
  if (iH2 < 0 || iCierra < 0 || iFin < iCierra) return html;

  const abierta = _filasAbiertas.has(id);
  const titulo  = html.slice(iAbre, iCierra).trim();
  const cabeza  = html.slice(0, iAbre).replace('class="config-section', 'class="config-section config-section--fila');
  return `${cabeza}
        <button type="button" class="config-fila__boton" data-action="config-fila" data-fila="${id}"
                aria-expanded="${abierta}" aria-controls="config-fila-${id}">
          ${inicial ? `<span class="config-fila__teja config-fila__teja--inicial" aria-hidden="true">${_esc(inicial)}</span>`
            : icono ? `<span class="config-fila__teja" aria-hidden="true">${icon(icono)}</span>` : ''}
          <span class="config-fila__textos">
            <span class="config-fila__nombre">${titulo}</span>
            ${estado ? `<span class="config-fila__estado${aviso ? ' config-fila__estado--aviso' : ''}">${aviso ? icon('alert', 'icon icon--sm') : ''}${_esc(estado)}</span>` : ''}
          </span>
          ${icon('chevron-down', 'icon icon--sm config-fila__flecha')}
        </button>
      </h2>
      <div class="config-fila__cuerpo" id="config-fila-${id}"${abierta ? '' : ' hidden'}>
        ${html.slice(iCierra + '</h2>'.length, iFin)}
      </div>
    ${html.slice(iFin)}`;
}

/**
 * Abre o cierra una fila sin repintar el panel (lo que la persona escribió
 * en otra fila se queda). Lo llama la acción `config-fila`.
 * @param {HTMLElement} boton
 */
export function alternarFila(boton) {
  const id = boton?.dataset?.fila;
  const cuerpo = id ? document.getElementById(`config-fila-${id}`) : null;
  if (!cuerpo) return;
  const abrir = boton.getAttribute('aria-expanded') !== 'true';
  boton.setAttribute('aria-expanded', String(abrir));
  cuerpo.hidden = !abrir;
  if (abrir) _filasAbiertas.add(id);
  else _filasAbiertas.delete(id);
}

/**
 * Si la línea de Respaldo pide atención: nunca guardaste uno, o el último
 * pasó el umbral del aviso de respaldo de Inicio (`DIAS_RESPALDO_ATRASADO`).
 *
 * @param {string|null|undefined} ultimoISO
 * @returns {boolean}
 */
function _respaldoPideAtencion(ultimoISO) {
  if (!ultimoISO) return true;
  const dias = diasHastaFecha(ultimoISO, hoy());
  return dias === null || -dias >= DIAS_RESPALDO_ATRASADO;
}

/** La línea de la fila de la nube: lo que falta, o si hay cuenta. */
function _estadoNube(e) {
  if (e.eleccion || e.sesion?.porDecidir) return 'Falta decidir qué hacer con tus datos';
  if (e.sesion) return 'Conectada';
  if (e.paso === 'codigo') return 'Falta el código del correo';
  return 'Sin cuenta';
}

/** La línea de Recordatorios: las mismas cuatro ramas de su bloque. */
function _estadoRecordatorios() {
  const permiso = estadoPermiso();
  if (permiso === 'unsupported') return 'Con el calendario del teléfono';
  if (permiso === 'denied') return 'Bloqueados en este dispositivo';
  return permiso === 'granted' && S.config?.notificaciones === true ? 'Activos' : 'Apagados';
}

/**
 * Envuelve un puñado de tarjetas bajo un rótulo de grupo (B1).
 * @param {string} rotulo
 * @param {string[]} secciones - HTML de cada `.config-section`
 * @returns {string}
 */
function _grupo(rotulo, secciones) {
  return `
    <div class="config-grupo">
      <span class="config-grupo__label">${_esc(rotulo)}</span>
      ${secciones.join('')}
    </div>`;
}

/**
 * Confirmación visible de guardado (B12/R14). Vive apagada junto al botón y
 * `config/index.js` la enciende unos segundos tras persistir. `aria-hidden`
 * a propósito: quien usa lector de pantalla ya recibe el `announce()`, y sin
 * esto lo escucharía dos veces.
 *
 * @param {string} id - id del chip, el que usa `_confirmarGuardado()`
 * @param {string} texto - etiqueta del botón de submit
 * @returns {string}
 */
function _botonGuardar(id, texto) {
  return `
    <div class="config-form__guardar">
      <button type="submit" class="btn btn-primary">${_esc(texto)}</button>
      <span class="chip chip-success" id="${id}" aria-hidden="true" hidden>
        ${icon('check-circle')} Guardado
      </span>
    </div>`;
}

/**
 * Aviso de vigencia (P1). Visible solo cuando empezó un año nuevo y todavía no
 * se cargaron los valores legales oficiales de ese año: la app usa los del año
 * anterior como referencia provisional. Devuelve '' mientras los valores estén
 * al día.
 */
function _renderAvisoVigencia() {
  const vig = estadoVigenciaLegal();
  if (!vig.desactualizado) return '';

  return `
    <div class="nudge nudge-medium" role="status">
      <span class="nudge__icon" aria-hidden="true">${icon('agenda')}</span>
      <div class="nudge__body">
        <p class="nudge__title">Valores legales de ${vig.anioActual} pendientes</p>
        <p class="nudge__desc">Finko todavía usa los valores oficiales de ${vig.anioVigente} (SMMLV, UVT y topes de renta) porque los de ${vig.anioActual} aún no se han cargado. Se muestran como referencia provisional hasta que se actualicen.</p>
      </div>
    </div>`;
}

/**
 * NIV.1 (ADR 230 D4): "Cómo ves Finko", los tres niveles con lo que cambia
 * en cada uno. Un radio por nivel; elegir otro repinta toda la app
 * (`config/index.js`, `_elegirNivel`). La frase de cada nivel es la de
 * `infra/nivel.js`, la misma fuente que el paso del onboarding.
 */
function _renderNivel() {
  const actual = nivelActual();
  return `
    <section class="config-section config-section--nivel" aria-labelledby="config-nivel-title">
      <h2 class="config-section__title" id="config-nivel-title">Cómo ves Finko</h2>
      <fieldset class="config-nivel">
        <legend class="form-hint config-nivel__ayuda">Elige cuánta información quieres ver. Tus datos son los mismos en los tres niveles.</legend>
        ${NIVELES.map(n => `
        <label class="config-nivel__opcion">
          <input type="radio" name="nivel" value="${n.id}" class="config-nivel__radio"
                 data-action="config-nivel"${n.id === actual ? ' checked' : ''} />
          <span class="config-nivel__teja" aria-hidden="true"><svg class="icon"><use href="#${n.icono}"/></svg></span>
          <span class="config-nivel__textos">
            <span class="config-nivel__nombre">${_esc(n.nombre)}</span>
            <span class="config-nivel__frase">${_esc(n.queCambia)}</span>
          </span>
        </label>`).join('')}
      </fieldset>
    </section>`;
}

/**
 * CEN.1 (ADR 221): "Mostrar centavos". Apagado (lo de siempre), el dinero va
 * redondeado ("$5.001"); encendido, lo que trae centavos los dice
 * ("$5.000,60").
 */
function _renderCentavos() {
  const activo = S.config?.centavos === true;
  return `
    <section class="config-section config-section--centavos" aria-labelledby="config-centavos-title">
      <h2 class="config-section__title" id="config-centavos-title">Centavos</h2>
      <label class="config-toggle" for="toggle-centavos">
        <span class="toggle">
          <input
            id="toggle-centavos"
            type="checkbox"
            role="switch"
            data-action="toggle-centavos"
            ${activo ? 'checked' : ''}
          />
          <span class="toggle__track" aria-hidden="true"></span>
        </span>
        <span class="config-toggle__label">Mostrar centavos</span>
      </label>
      <p class="form-hint">
        ${activo
          ? 'Ves y escribes valores como $5.000,60.'
          : 'Los valores van redondeados, como $5.001. Enciéndelo si pagas o recibes valores con centavos.'}
      </p>
    </section>`;
}

/**
 * IND.1 e IND.2 (ADR 224 y 225): "Valores al día". Lo que cambia con el tiempo y
 * Finko mantiene solo (el dólar de hoy, el salario mínimo del año, la
 * inflación y la tasa de usura), con su fecha y su fuente, y el interruptor
 * que apaga toda consulta a internet (INT.1, ADR 223 D4). Apagado, Finko usa
 * lo último guardado o lo que escribas. La inflación y la usura solo aparecen
 * con una cifra que llegó de la fuente y sigue vigente (ADR 225 D3): sin ella,
 * no hay fila.
 */
function _renderTasasEnInternet() {
  const activo = S.config?.serviciosExternos !== false;
  return `
    <section class="config-section config-section--tasas" aria-labelledby="config-tasas-title">
      <h2 class="config-section__title" id="config-tasas-title">Valores al día</h2>
      <dl class="config-info config-info--valores">${htmlValoresAlDia()}
      </dl>
      <label class="config-toggle" for="toggle-servicios-externos">
        <span class="toggle">
          <input
            id="toggle-servicios-externos"
            type="checkbox"
            role="switch"
            data-action="toggle-servicios-externos"
            ${activo ? 'checked' : ''}
          />
          <span class="toggle__track" aria-hidden="true"></span>
        </span>
        <span class="config-toggle__label">Consultar estos valores en internet</span>
      </label>
      <p class="form-hint">
        ${activo
          ? 'Finko trae la TRM del dólar y la usura de la Superintendencia Financiera, y las tasas de otras monedas de Frankfurter. Solo envía qué dato necesita, nunca tus valores.'
          : 'Finko no se conecta a ningún servicio. Usa los últimos valores guardados o los que escribas.'}
      </p>
    </section>`;
}

/**
 * Las filas de "Valores al día" (el dólar, el salario mínimo, la inflación y
 * la usura). Aparte para repintarlas solas cuando llegan (PRU.1), sin
 * rehacer Ajustes con algo a medio escribir.
 * @returns {string}
 */
export function htmlValoresAlDia() {
  const dolar = dolarHoy();
  const vigente = legalVigente();
  const inflacion = inflacionHoy();
  const usura = usuraHoy();
  const siguiente = legalDelAnio(vigente.anio + 1);
  const notaSalario = siguiente
    ? `Desde el 1 de enero de ${vigente.anio + 1} será ${f(siguiente.smmlv)}. Tus ingresos de salario mínimo se ponen al día solos`
    : 'Tus ingresos de salario mínimo se ponen al día solos';
  // ADR 267: en el teléfono, tres valores con su línea en palabras simples.
  if (_enMovil()) {
    const valor = (nombre, cifra, linea) => `
          <div class="config-valor">
            <dt class="config-valor__nombre">${nombre}</dt>
            <dd class="config-valor__cifra">${cifra}</dd>
            <dd class="config-valor__linea">${linea}</dd>
          </div>`;
    return [
      valor('Dólar oficial', dolar ? _esc(textoTasa(dolar.tasa)) : 'Sin consultar', 'La TRM de hoy. En Google ves el del mercado, que cambia a cada rato'),
      valor('Salario mínimo', f(vigente.smmlv), `Lo mínimo que se paga al mes en ${vigente.anio}${siguiente ? `. Desde el 1 de enero de ${vigente.anio + 1} será ${f(siguiente.smmlv)}` : ''}`),
      usura ? valor('Interés máximo', `${_esc(textoPorcentaje(usura.valor))} <span class="config-valor__unidad">al año</span>`, 'Lo más que te pueden cobrar (tasa de usura)') : '',
    ].join('');
  }
  return `
        <dt>Dólar hoy (TRM oficial)</dt>
        <dd>${dolar ? `${_esc(textoTasa(dolar.tasa))} <span class="config-info__nota">${_esc(textoCotizacion(dolar))}. El precio oficial, uno por día. Google y las casas de cambio muestran el del mercado, que cambia a cada rato</span>` : 'Todavía sin consultar'}</dd>
        <dt>Salario mínimo ${vigente.anio}</dt>
        <dd>${f(vigente.smmlv)} <span class="config-info__nota">${notaSalario}</span></dd>
        ${inflacion ? `<dt>Inflación anual</dt>
        <dd>${_esc(textoPorcentaje(inflacion.valor))} <span class="config-info__nota">${_esc(textoInflacion(inflacion))}</span></dd>` : ''}
        ${usura ? `<dt>Tasa de usura</dt>
        <dd>${_esc(textoPorcentaje(usura.valor))} E.A. <span class="config-info__nota">${_esc(textoVigenciaUsura(usura))}, Superintendencia Financiera</span></dd>` : ''}`;
}

// ── SECCIONES ────────────────────────────────────────────────────

function _renderInstalarApp() {
  // ADR 137 D3: también en la pestaña desde la que se instaló.
  if (estaInstalada() || instaladaDesdeEsteNavegador()) {
    return `
      <section class="config-section" aria-labelledby="config-install-title">
        <h2 class="config-section__title" id="config-install-title">Instalar app</h2>
        <p class="config-section__desc">
          Finko ya está instalada en este dispositivo. Puedes abrirla desde tu pantalla de inicio.
        </p>
      </section>`;
  }

  // B2/R11: es una oferta, no la acción principal de la sección.
  return `
    <section class="config-section" aria-labelledby="config-install-title">
      <h2 class="config-section__title" id="config-install-title">Instalar app</h2>
      <p class="config-section__desc">
        Instala Finko en tu pantalla de inicio para acceder más rápido, sin abrir el navegador,
        y para que funcione sin conexión a internet.
      </p>
      <button class="btn btn-secondary" data-action="install-pwa"
              aria-label="Instalar Finko en este dispositivo">
        Instalar Finko
      </button>
    </section>`;
}

/**
 * "Actualizar app" (UPD.3). La ruta normal es el aviso con botón que sale solo
 * cuando hay versión nueva (`ui/sw-aviso.js`); acá se busca a pedido y, plegado,
 * se repara una instalación trabada sin borrar los datos del navegador.
 * El resultado es asíncrono: lo escribe `config/index.js` en
 * `#config-actualizar-estado`, una live region que nace vacía.
 */
function _renderActualizar() {
  return `
    <section class="config-section" aria-labelledby="config-actualizar-title">
      <h2 class="config-section__title" id="config-actualizar-title">Actualizar app</h2>
      <p class="config-section__desc">
        Cuando hay una versión nueva, Finko te avisa con un botón para aplicarla.
        Tus datos se conservan: no necesitas desinstalar la app ni borrar nada.
      </p>
      <div class="config-actualizar">
        <button class="btn btn-secondary" type="button" id="config-actualizar-btn"
                data-action="buscar-actualizacion">
          Buscar actualización
        </button>
        <p class="form-hint" id="config-actualizar-estado" role="status" aria-live="polite"></p>
      </div>
      <details class="config-desplegable">
        <summary>
          ¿Sigues viendo una versión vieja?
          ${icon('chevron-right', 'icon icon--sm')}
        </summary>
        <p class="config-section__desc">
          Reparar descarga de nuevo los archivos de la app. Tus datos no se tocan.
          Necesitas conexión a internet.
        </p>
        <button class="btn btn-secondary" type="button" data-action="reparar-app">
          Reparar la app
        </button>
      </details>
    </section>`;
}

function _renderPerfil() {
  const nombre = _esc(S.perfil.nombre || 'Sin nombre');

  // ADR 263: "¿Cómo recibes tus ingresos?" salió de Ajustes. El dato
  // guardado (`S.perfil.situacionLaboral`) se conserva y lo sigue usando Renta.
  // B3: el resumen `<dl>` decía los mismos dos datos que los campos de
  // abajo ya muestran rellenados. Queda solo el formulario.
  return `
    <section class="config-section" aria-labelledby="config-perfil-title">
      <h2 class="config-section__title" id="config-perfil-title">Tu perfil</h2>
      <form id="form-perfil" class="config-form" novalidate data-ajustes>
        <div class="form-group">
          <label for="config-nombre" class="label">Tu nombre</label>
          <input id="config-nombre" name="nombre" class="input" type="text"
                 value="${nombre !== 'Sin nombre' ? nombre : ''}"
                 placeholder="Tu nombre" autocomplete="given-name" />
        </div>
        ${_botonGuardar('config-perfil-ok', 'Guardar perfil')}
      </form>
    </section>`;
}

/**
 * Candado de acceso local (CFG.5a, ADR 063).
 *
 * El alcance real va en el cuerpo de la tarjeta, no en un hint gris: el candado
 * tapa la pantalla frente a otra persona, no cifra los datos. Decirlo de frente
 * es la decisión 1 del ADR 063 y ADN 11.
 */
function _renderBloqueo() {
  const activo = candadoActivo(S.config?.bloqueo);

  if (!cryptoDisponible()) {
    return `
      <section class="config-section" aria-labelledby="config-bloqueo-title">
        <h2 class="config-section__title" id="config-bloqueo-title">Candado de acceso</h2>
        <p class="form-hint form-hint--muted">
          El candado necesita una conexión segura (https) o abrir Finko desde este mismo
          dispositivo. Acá no está disponible.
        </p>
      </section>`;
  }

  const explicacion = `
    <p class="form-hint">
      Pide un PIN al abrir Finko. Sirve para que otra persona que use tu dispositivo no
      vea tus cuentas de una. <strong>No cifra tus datos:</strong> siguen guardados en
      este navegador tal cual, así que quien sepa buscarlos ahí o abra un respaldo tuyo
      los va a ver igual.
    </p>`;

  if (!activo) {
    return `
      <section class="config-section" aria-labelledby="config-bloqueo-title">
        <h2 class="config-section__title" id="config-bloqueo-title">Candado de acceso</h2>
        ${explicacion}
        <form id="form-bloqueo-crear" class="config-form" novalidate>
          <div class="form-group">
            <label for="bloqueo-pin" class="label">PIN nuevo</label>
            <input id="bloqueo-pin" name="pin" class="input" type="password"
                   inputmode="numeric" autocomplete="new-password"
                   maxlength="${PIN_LARGO_MAX}" placeholder="${PIN_LARGO_MIN} a ${PIN_LARGO_MAX} números" />
          </div>
          <div class="form-group">
            <label for="bloqueo-pin2" class="label">Repite el PIN</label>
            <input id="bloqueo-pin2" name="pin2" class="input" type="password"
                   inputmode="numeric" autocomplete="new-password"
                   maxlength="${PIN_LARGO_MAX}" placeholder="Otra vez" />
            <p class="form-hint">Si lo olvidas, la única salida es borrar todo y empezar de cero.</p>
          </div>
          <div class="config-form__guardar">
            <button type="submit" class="btn btn-secondary">Activar candado</button>
          </div>
        </form>
      </section>`;
  }

  const creado = String(S.config.bloqueo.creado || '');
  return `
    <section class="config-section" aria-labelledby="config-bloqueo-title">
      <h2 class="config-section__title" id="config-bloqueo-title">Candado de acceso</h2>
      <p class="chip chip-success" id="config-bloqueo-estado">
        ${icon('check-circle')} Candado activo${creado ? ` desde el ${_esc(creado)}` : ''}
      </p>
      ${explicacion}
      <details class="config-desplegable">
        <summary>Cambiar o quitar el PIN</summary>
        <form id="form-bloqueo-cambiar" class="config-form" novalidate>
          <div class="form-group">
            <label for="bloqueo-actual" class="label">PIN actual</label>
            <input id="bloqueo-actual" name="pinActual" class="input" type="password"
                   inputmode="numeric" autocomplete="current-password"
                   maxlength="${PIN_LARGO_MAX}" />
          </div>
          <div class="form-group">
            <label for="bloqueo-nuevo" class="label">PIN nuevo</label>
            <input id="bloqueo-nuevo" name="pin" class="input" type="password"
                   inputmode="numeric" autocomplete="new-password"
                   maxlength="${PIN_LARGO_MAX}" />
          </div>
          <div class="form-group">
            <label for="bloqueo-nuevo2" class="label">Repite el PIN nuevo</label>
            <input id="bloqueo-nuevo2" name="pin2" class="input" type="password"
                   inputmode="numeric" autocomplete="new-password"
                   maxlength="${PIN_LARGO_MAX}" />
          </div>
          <div class="config-form__guardar">
            <button type="submit" class="btn btn-secondary">Cambiar PIN</button>
          </div>
        </form>
        ${hayNinos() ? `
        <p class="form-hint" id="config-bloqueo-obligatorio">
          Con niños en este teléfono el candado es obligatorio: protege tu perfil. Para quitarlo,
          primero elimina sus perfiles en Familia.
        </p>` : `
        <form id="form-bloqueo-quitar" class="config-form" novalidate>
          <div class="form-group">
            <label for="bloqueo-quitar-pin" class="label">Quitar el candado</label>
            <input id="bloqueo-quitar-pin" name="pinActual" class="input" type="password"
                   inputmode="numeric" autocomplete="current-password"
                   maxlength="${PIN_LARGO_MAX}" placeholder="Tu PIN actual" />
            <p class="form-hint">Finko vuelve a abrirse sin pedir nada. Tus datos no se tocan.</p>
          </div>
          <div class="config-form__guardar">
            <button type="submit" class="btn btn-secondary">Quitar candado</button>
          </div>
        </form>`}
      </details>
    </section>`;
}

function _renderNotificaciones() {
  const permiso = estadoPermiso();
  const habilitado = S.config?.notificaciones === true;

  if (permiso === 'unsupported') {
    return `
      <section class="config-section" aria-labelledby="config-notif-title">
        <h2 class="config-section__title" id="config-notif-title">Recordatorios</h2>
        <p class="config-section__desc">
          ${esIOS() && !estaInstalada()
            ? 'En iPhone, Finko puede avisarte al abrirla solo si la agregas a tu pantalla de inicio (iOS 16.4 o más reciente). Para que el aviso llegue aunque no la abras, usa tu calendario.'
            : 'Este navegador no muestra notificaciones. Para que el aviso llegue aunque no abras Finko, usa tu calendario.'}
        </p>
        ${_renderCalendarioPagos()}
      </section>`;
  }

  if (permiso === 'denied') {
    // B7/R18: instalada como PWA no hay barra de direcciones ni candado que
    // tocar, y la sección de arriba justamente invita a instalarla. El texto
    // se ramifica con la misma señal que decide si se ofrece la instalación.
    const comoDesbloquear = estaInstalada()
      ? 'Para activarlos, abre los ajustes de tu teléfono, busca Finko o tu navegador y permite las notificaciones.'
      : 'Para activarlos, toca el candado de la barra de direcciones, entra a Notificaciones y elige Permitir.';

    return `
      <section class="config-section" aria-labelledby="config-notif-title">
        <h2 class="config-section__title" id="config-notif-title">Recordatorios</h2>
        <div class="nudge nudge-medium" role="status">
          <span class="nudge__icon" aria-hidden="true">${icon('alert')}</span>
          <div class="nudge__body">
            <p class="nudge__title">Están bloqueados en este ${_enMovil() ? 'teléfono' : 'dispositivo'}</p>
            <p class="nudge__desc">Finko no puede volver a pedir el permiso. ${comoDesbloquear}</p>
          </div>
        </div>
        <p class="form-hint">
          Mientras tanto, lo que vence pronto sigue en Inicio y en
          <a href="#agenda" class="link">Calendario</a>.
        </p>
        ${_renderCalendarioPagos()}
      </section>`;
  }

  if (permiso === 'default') {
    // B2/R11: activar recordatorios es una oferta, no la acción principal.
    return `
      <section class="config-section" aria-labelledby="config-notif-title">
        <h2 class="config-section__title" id="config-notif-title">Recordatorios</h2>
        <p class="config-section__desc">
          Recibes una notificación al abrir Finko si hay algo importante: un pago
          por vencer, un tope superado, un préstamo con la fecha pactada cumplida.
        </p>
        <button class="btn btn-secondary" data-action="activar-notificaciones"
                aria-label="Activar recordatorios de compromisos">
          Activar recordatorios
        </button>
        ${_renderCalendarioPagos()}
      </section>`;
  }

  // permiso === 'granted'
  return `
    <section class="config-section" aria-labelledby="config-notif-title">
      <h2 class="config-section__title" id="config-notif-title">Recordatorios</h2>
      <label class="config-toggle" for="toggle-notif">
        <span class="toggle">
          <input
            id="toggle-notif"
            type="checkbox"
            data-action="toggle-notificaciones"
            ${habilitado ? 'checked' : ''}
            aria-label="Recordatorios de compromisos"
          />
          <span class="toggle__track" aria-hidden="true"></span>
        </span>
        <span class="config-toggle__label">
          ${habilitado ? 'Recordatorios activos' : 'Recordatorios desactivados'}
        </span>
      </label>
      <p class="form-hint">
        Recibes una notificación al abrir la app si hay algo importante y no te
        avisó ya hoy.
      </p>
      ${habilitado ? _renderPreferenciasAvisos() : ''}
      ${_renderCalendarioPagos()}
    </section>`;
}

/**
 * MEJ.6 (ADR 237 D1): los pagos en el calendario del teléfono, el único aviso
 * que llega con Finko cerrada. Va en los cuatro estados del permiso: no
 * depende de él, y es justo lo que le sirve a quien no puede activarlo (Safari
 * del iPhone sin instalar, permiso bloqueado). La hora y la anticipación no
 * se guardan: se eligen cada vez que se lleva el archivo.
 */
function _renderCalendarioPagos() {
  const avisos = AVISOS_PREVIOS
    .map(a => `<option value="${a.dias}">${_esc(a.label)}</option>`)
    .join('');
  return `
    <div class="config-bloque" id="config-calendario">
      <h3 class="config-bloque__title">En el calendario de tu teléfono</h3>
      <p class="config-section__desc">
        Tu calendario te avisa a la hora que elijas, aunque Finko esté cerrada.
        Lleva tus gastos fijos y tus deudas de los próximos 12 meses.
      </p>
      <div class="form-group">
        <label for="config-calendario-aviso" class="label">Avisarme</label>
        <select id="config-calendario-aviso" class="input">${avisos}</select>
      </div>
      <div class="form-group">
        <label for="config-calendario-hora" class="label">A esta hora</label>
        <input id="config-calendario-hora" class="input" type="time" value="${HORA_AVISO}" />
      </div>
      <button class="btn btn-secondary" type="button" data-action="calendario-pagos">
        ${icon('agenda')} Llevar a mi calendario
      </button>
      <p class="form-hint">
        Si cambias un pago o agregas uno nuevo, vuelve a llevarlo. El archivo se
        queda en tu teléfono: Finko no lo envía a ningún lado. Para algo que no
        es un pago, crea un recordatorio en <a href="#agenda" class="link">Calendario</a>.
      </p>
    </div>`;
}

/**
 * Interruptor por sección de aviso (CFG.3c, ADR 066 nota 2026-08-13). Solo se
 * muestra con los recordatorios activos: apagar la fuente sin apagar antes el
 * interruptor general no tiene sentido (nada se muestra de todos modos).
 * `<fieldset>`/`<legend>` en vez de un `<h3>` propio: agrupa los cinco
 * controles sin CSS nuevo (`fieldset` ya llega borderless por `reset.css`) y
 * `<legend>` reusa `.form-hint`, mismo criterio de "menos vocabulario nuevo".
 */
function _renderPreferenciasAvisos() {
  const prefs = S.config?.avisosPorSeccion ?? {};

  const filas = SECCIONES_AVISO.map(seccion => {
    const id     = `toggle-aviso-${seccion}`;
    const label  = LABEL_SECCION_AVISO[seccion];
    const activo = prefs[seccion] !== false;
    return `
      <label class="config-toggle" for="${id}">
        <span class="toggle">
          <input
            id="${id}"
            type="checkbox"
            data-action="toggle-aviso-seccion"
            data-seccion="${seccion}"
            ${activo ? 'checked' : ''}
            aria-label="Avisos de ${_esc(label)}"
          />
          <span class="toggle__track" aria-hidden="true"></span>
        </span>
        <span class="config-toggle__label">${_esc(label)}</span>
      </label>`;
  }).join('');

  return `
    <fieldset class="config-avisos-tipos">
      <legend class="form-hint">Qué te avisa</legend>
      ${filas}
    </fieldset>`;
}

/**
 * Bloque "Impuestos" (CFG.2c, ADR 050 D1): perfil fiscal y datos de renta
 * dejan de renderizarse permanentes en Ajustes (ni siquiera plegados) y pasan
 * a un asistente que se abre tras este botón. La interpretación sigue
 * viviendo solo en Análisis (K.3): acá no queda más que la puerta de entrada.
 */
function _renderImpuestos() {
  return `
    <section class="config-section" aria-labelledby="config-fiscal-title">
      <h2 class="config-section__title" id="config-fiscal-title">Impuestos</h2>
      <p class="config-section__desc">
        Perfil fiscal y datos de renta, opcionales. Si los registras, el monitor de renta
        de Análisis deja de mostrar "Sin datos".
      </p>
      <button class="btn btn-secondary" type="button" data-action="abrir-perfil-fiscal">
        Completar perfil fiscal
      </button>
    </section>`;
}

/**
 * Contenido del asistente fiscal (CFG.2c): los dos formularios que antes
 * vivían siempre montados en Ajustes, ahora inyectados en `#modal-fiscal-body`
 * solo cuando el usuario abre el modal. Mismo HTML, mismo contrato de guardado
 * (`config/index.js` los cablea al abrir); sin lógica fiscal nueva.
 */
export function renderModalFiscal() {
  return `${_renderPerfilFiscal()}${_renderDatosRenta()}`;
}

function _renderPerfilFiscal() {
  const pf   = (typeof S.config?.perfilFiscal === 'object' && S.config.perfilFiscal !== null)
    ? S.config.perfilFiscal : {};
  const iva  = pf.ivaResponsable       === true;
  const cont = pf.obligadoContabilidad === true;
  const decl = pf.declaranteObligado   === true;

  return `
    <div class="config-bloque">
      <h3 class="config-bloque__title">Perfil fiscal</h3>
      <p class="config-section__desc">
        Si alguna de estas situaciones aplica a tu caso, Finko agrega una
        recomendación en tu panel de Análisis para que consultes con un contador.
        No necesitas saber si debes declarar: eso lo estima Análisis con tus
        topes de renta.
      </p>
      <form id="form-perfil-fiscal" class="config-form" novalidate>
        <div class="form-group form-group--checkbox">
          <label class="checkbox-row">
            <input type="checkbox" name="ivaResponsable" ${iva ? 'checked' : ''} />
            <span>Soy responsable del IVA (régimen común o simplificado)</span>
          </label>
        </div>
        <div class="form-group form-group--checkbox">
          <label class="checkbox-row">
            <input type="checkbox" name="obligadoContabilidad" ${cont ? 'checked' : ''} />
            <span>Estoy obligado a llevar contabilidad</span>
          </label>
        </div>
        <div class="form-group form-group--checkbox">
          <label class="checkbox-row">
            <input type="checkbox" name="declaranteObligado" ${decl ? 'checked' : ''} />
            <span>La DIAN me notificó como declarante obligado de renta</span>
          </label>
          <p class="form-hint">
            Márcalo solo si ya recibiste esa notificación. Déjalo en blanco si no
            sabes: Análisis lo estima con tus topes de renta.
          </p>
        </div>
        ${_botonGuardar('config-fiscal-ok', 'Guardar perfil fiscal')}
      </form>
    </div>`;
}

function _renderDatosRenta() {
  const anio = Number(hoy().slice(0, 4));
  const df   = (typeof S.config?.datosFiscales === 'object' && S.config.datosFiscales !== null)
    ? (S.config.datosFiscales[anio] ?? {}) : {};
  const val = (k) =>
    (df[k] !== undefined && df[k] !== null && Number.isFinite(Number(df[k]))) ? miles(df[k]) : '';

  // B4/R16: `type="text" inputmode="numeric"` con separador de miles al
  // escribir. Con `type="number"` un ingreso anual se lee `72000000` y un
  // cero de más no se detecta a simple vista. El "(COP)" sale de la
  // etiqueta: su lugar lo ocupa una ayuda que dice de dónde sale el número.
  return `
    <div class="config-bloque">
      <h3 class="config-bloque__title">Datos de renta ${anio}</h3>
      <p class="config-section__desc">
        Finko estima tus ingresos brutos con los ingresos que ya registraste:
        llena ese campo solo si quieres reemplazar la estimación. Los otros dos
        no los puede calcular. Déjalos en blanco si no aplican.
      </p>
      <form id="form-datos-fiscales" class="config-form" novalidate>
        <div class="form-group">
          <label for="df-ingresos" class="label">Ingresos brutos del año</label>
          <input id="df-ingresos" name="ingresosBrutos" class="input" type="text"
                 inputmode="numeric" autocomplete="off" data-miles
                 value="${val('ingresosBrutos')}" placeholder="Ej: 50.000.000" />
          <p class="form-hint">Todo lo que te entró en ${anio} antes de descuentos. En blanco, Análisis usa su estimación.</p>
        </div>
        <div class="form-group">
          <label for="df-tc" class="label">Consumos con tarjeta de crédito</label>
          <input id="df-tc" name="consumosTC" class="input" type="text"
                 inputmode="numeric" autocomplete="off" data-miles
                 value="${val('consumosTC')}" placeholder="Ej: 20.000.000" />
          <p class="form-hint">La suma de lo que gastaste con tarjetas de crédito en ${anio}.</p>
        </div>
        <div class="form-group">
          <label for="df-consig" class="label">Consignaciones y depósitos</label>
          <input id="df-consig" name="consignaciones" class="input" type="text"
                 inputmode="numeric" autocomplete="off" data-miles
                 value="${val('consignaciones')}" placeholder="Ej: 60.000.000" />
          <p class="form-hint">Todo lo que entró a tus cuentas bancarias en ${anio}.</p>
        </div>
        ${_botonGuardar('config-renta-ok', 'Guardar datos de renta')}
      </form>
    </div>`;
}

/**
 * Aviso de almacenamiento (ADR 030). Solo aparece si el espacio local se está
 * agotando o si el último guardado falló: guía al usuario a exportar un
 * respaldo antes de perder información. En operación normal no se muestra.
 * @returns {string}
 */
function _renderAvisoAlmacenamiento() {
  const { nivel, ratio, falloUltimoGuardado } = estadoCuota();
  if (nivel === 'ok' && !falloUltimoGuardado) return '';

  const critico = nivel === 'critico' || falloUltimoGuardado;
  const clase   = critico ? 'nudge-critical' : 'nudge-medium';
  const pct     = Math.min(100, Math.round(ratio * 100));

  const titulo = falloUltimoGuardado
    ? 'No se pudo guardar tu último cambio'
    : critico
      ? 'Tu almacenamiento está casi lleno'
      : 'Tu almacenamiento se está llenando';

  const desc = falloUltimoGuardado
    ? 'El espacio de este dispositivo se llenó y tu último cambio no quedó guardado. Guarda un respaldo ahora y libera espacio para no perder información.'
    : `Estás usando cerca del ${pct}% del espacio disponible en este dispositivo. Guarda un respaldo para no arriesgar tus datos si el espacio se agota.`;

  return `
    <div class="nudge ${clase}" role="${critico ? 'alert' : 'status'}">
      <span class="nudge__icon" aria-hidden="true">${icon('alert')}</span>
      <div class="nudge__body">
        <p class="nudge__title">${titulo}</p>
        <p class="nudge__desc">${desc}</p>
        <button class="btn btn-primary nudge__cta" data-action="exportar-datos">Guardar respaldo (JSON)</button>
      </div>
    </div>`;
}

/**
 * Gestión de datos. B6: los cuatro botones eran indistinguibles y dos de
 * ellos mueven TODA la app mientras que los otros dos solo tocan los gastos;
 * ahora van en dos pares rotulados por ámbito, con verbos que dicen la
 * consecuencia. B5: el importador deja de ser un `<label>` con un input
 * `sr-only aria-hidden` que sí recibía foco.
 */
/**
 * Bloque de borrado automático del navegador (CFG.4a, ADR 043 D2.1).
 *
 * Nace `hidden` y con el cuerpo vacío a propósito: el estado real es asíncrono
 * (`navigator.storage.persisted()` devuelve una promesa) y `view.js` es
 * síncrono. Lo llena `_pintarPersistencia()` en `config/index.js` apenas
 * resuelve. La alternativa era pintar una afirmación provisional y corregirla
 * medio segundo después: en un bloque que habla de perder datos, eso no.
 */
function _renderPersistencia() {
  return `
    <div class="config-bloque" id="config-persistencia" hidden>
      <h3 class="config-bloque__title">Borrado automático del navegador</h3>
      <p class="config-section__desc" id="config-persistencia-estado"></p>
      <button class="btn btn-secondary" type="button" id="config-persistencia-btn"
              data-action="proteger-datos" hidden>
        Proteger mis datos
      </button>
    </div>`;
}

/**
 * Sello del último respaldo en lenguaje humano (CFG.4b, ADR 043 D2.2).
 * Exportada porque `config/index.js` la reusa para actualizar el texto tras
 * exportar, sin re-renderizar el panel (mismo criterio que el chip de
 * guardado y que el bloque de persistencia de CFG.4a).
 *
 * @param {string|null} ultimoRespaldoISO `S.config.ultimoRespaldoISO`.
 * @returns {string}
 */
export function textoUltimoRespaldo(ultimoRespaldoISO) {
  if (!ultimoRespaldoISO) return 'Nunca has guardado un respaldo.';

  const dias = diasHastaFecha(ultimoRespaldoISO, hoy());
  if (dias === null) return 'Nunca has guardado un respaldo.';

  const transcurridos = Math.max(0, -dias);
  if (transcurridos === 0) return 'Guardaste tu último respaldo hoy.';
  if (transcurridos === 1) return 'Guardaste tu último respaldo ayer.';
  return `Guardaste tu último respaldo hace ${transcurridos} días.`;
}

/** La copia en el teléfono (Más y Ajustes): "Todavía no tienes ninguna", "La última es de hoy", "La última es de hace 12 días". */
export function lineaCopia(ultimaISO, hoyISO = hoy()) {
  const dias = ultimaISO ? diasHastaFecha(ultimaISO, hoyISO) : null;
  if (dias === null) return { texto: 'Todavía no tienes ninguna', estado: 'falta' };
  const hace = Math.max(0, -dias);
  if (hace === 0) return { texto: 'La última es de hoy', estado: 'bien' };
  return { texto: hace === 1 ? 'La última es de ayer' : `La última es de hace ${hace} días`, estado: '' };
}

/**
 * Interruptor de respaldo cifrado (CFG.4c, ADR 043 D2.3). Vive dentro del
 * ámbito "Toda la app" porque solo cambia lo que hace **ese** botón de
 * respaldo: el CSV de gastos no se cifra.
 *
 * Reusa `.config-toggle` + `.toggle`, el switch único de la app (TX.11), como
 * los cuatro interruptores que ya existen. Sin contexto seguro no se ofrece:
 * `crypto.subtle` no existe, y un interruptor que no puede cumplir es peor que
 * ninguno (mismo criterio que `cryptoDisponible()` con el candado).
 *
 * El texto de ayuda **no** es `.form-hint`: ese selector rotula los dos ámbitos
 * de la sección y sumar un tercero rompería esa lectura.
 */
function _renderCifradoRespaldo() {
  if (!cifradoDisponible()) {
    return `
      <p class="config-section__desc">
        Este navegador no permite cifrar el respaldo (hace falta una conexión segura).
        El archivo se guarda sin contraseña.
      </p>`;
  }

  const activo = S.config?.respaldoCifrado === true;

  return `
    <label class="config-toggle" for="toggle-respaldo-cifrado">
      <span class="toggle">
        <input
          id="toggle-respaldo-cifrado"
          type="checkbox"
          data-action="toggle-respaldo-cifrado"
          ${activo ? 'checked' : ''}
        />
        <span class="toggle__track" aria-hidden="true"></span>
      </span>
      <span class="config-toggle__label">Protegerlo con contraseña</span>
    </label>
    <p class="config-section__desc">
      ${activo
        ? 'Al guardar el respaldo te vamos a pedir una contraseña. Si la olvidas, el archivo no se puede abrir: nadie puede recuperarlo, ni Finko.'
        : 'Sin contraseña, quien abra el archivo ve todo tu historial: va en texto plano.'}
    </p>`;
}

function _renderDatos() {
  // ADR 136 D3: arriba, qué pasa sin la nube y cuándo fue el último respaldo
  // (con aviso si pide atención); "Guardar respaldo ahora" como primario y la
  // contraseña debajo; restaurar y el borrado automático bajo "Más opciones",
  // a la vista; borrar todo aparte, con lo que borra. ADR 265: sin el CSV ni
  // el informe (vive en Análisis): el respaldo ya lleva todo.
  const ultimo = S.config?.ultimoRespaldoISO;
  const aviso  = _respaldoPideAtencion(ultimo);
  // El tablero mira el teléfono; en el computador se dice "dispositivo".
  const aqui   = _enMovil() ? 'este teléfono' : 'este dispositivo';
  const fila = (accion, titulo, sub, extra = '') => `
          <button class="respaldo-fila" type="button" data-action="${accion}"${extra}>
            <span class="respaldo-fila__textos">
              <span class="respaldo-fila__titulo">${titulo}</span>
              <span class="respaldo-fila__sub">${sub}</span>
            </span>
            ${icon('chevron-right', 'icon icon--sm')}
          </button>`;
  return `
    <section class="config-section" aria-labelledby="config-datos-title">
      <h2 class="config-section__title" id="config-datos-title">Respaldo de tus datos</h2>
      ${_renderAvisoAlmacenamiento()}
      <p class="config-section__desc">
        ${estadoNube().sesion
          ? 'Además de la nube, puedes guardar un respaldo en un archivo.'
          : `Sin la nube, todo vive solo en ${aqui}. Si lo pierdes o borras la app, tus datos se van con él.`}
      </p>
      <div class="respaldo-estado${aviso ? ' respaldo-estado--aviso' : ''}">
        <p class="respaldo-estado__titulo">${aviso ? icon('alert', 'icon icon--sm') : icon('check-circle', 'icon icon--sm')}<span id="config-ultimo-respaldo">${textoUltimoRespaldo(ultimo).replace(/\.$/, '')}</span></p>
        <p class="respaldo-estado__desc">Es un archivo con todo lo tuyo. Guárdalo en tu correo o en tu nube personal.</p>
      </div>
      <!-- R11: en escritorio el único primario de Ajustes sigue siendo "Guardar
           perfil"; en el teléfono, con la fila abierta, este se ve lleno (CSS). -->
      <button class="btn btn-secondary respaldo-guardar" data-action="exportar-datos">
        ${icon('download')} Guardar respaldo ahora
      </button>
      ${_renderCifradoRespaldo()}
      <div class="respaldo-mas">
        <p class="respaldo-mas__resumen">Más opciones</p>
        <div class="respaldo-mas__filas">
          ${fila('importar-datos', 'Restaurar desde un respaldo', `Reemplaza lo de ${aqui}`, ' aria-label="Restaurar todos tus datos desde un archivo de respaldo JSON"')}
        </div>
        ${_renderPersistencia()}
      </div>
      <input type="file" accept=".json" id="config-importar-json" hidden />
      <div class="config-danger">
        <button class="btn btn-danger" data-action="resetear-app">
          ${icon('trash')} Borrar todos mis datos
        </button>
        <p class="config-danger__desc">Gastos, cuentas, metas y compromisos de ${aqui}. No se puede deshacer; antes de borrar, Finko te ofrece descargar un respaldo.</p>
      </div>
    </section>`;
}

/**
 * Lo que se va al borrar todo, en la tarjeta de la hoja (ADR 226 D1): un
 * renglón por colección con su ícono y su cuenta, con la forma de los efectos
 * de "¿Eliminar la cuenta?" (`.confirm__efectos`, MCD.1b). Sin registros, una
 * sola línea.
 *
 * @param {Array<{ id: string, icono: string, texto: string }>} resumen `resumenParaBorrar(S)`.
 * @returns {string}
 */
export function htmlResumenBorrado(resumen) {
  const filas = resumen.length > 0
    ? resumen.map(r => `
            <span class="confirm__efecto" data-borra="${_esc(r.id)}">
              <span class="confirm__efecto-ico confirm__efecto-ico--peligro" aria-hidden="true">${icon(r.icono)}</span>
              <span class="confirm__efecto-t">${_esc(r.texto)}</span>
            </span>`).join('')
    : `
            <span class="confirm__efecto">
              <span class="confirm__efecto-t">Todavía no tienes registros: se borran tu nombre y tus ajustes.</span>
            </span>`;
  return `<span class="confirm__efectos">${filas}
          </span>`;
}

/**
 * Centro Legal (LEG.1): lista los documentos de `docs/legal/`, cada uno se
 * abre en un modal genérico (`modal-legal`) que trae el texto con `fetch`
 * y lo convierte con `infra/markdown.js`. Ver `config/legal.js` y `index.js`.
 *
 * B9: los dos documentos que la gente busca de verdad quedan arriba; los
 * otros ocho, a un toque dentro de un `<details>`.
 */
function _renderLegal() {
  const item = (doc) => `
    <li class="legal-lista__item">
      <button type="button" class="legal-lista__link" data-action="abrir-legal" data-doc="${doc.id}">
        <span>${_esc(doc.titulo)}</span>
        <svg class="icon icon--sm" aria-hidden="true"><use href="#i-chevron-right"/></svg>
      </button>
    </li>`;

  const destacados = DOCUMENTOS_LEGALES.filter(d => d.destacado === true);
  const resto      = DOCUMENTOS_LEGALES.filter(d => d.destacado !== true);

  return `
    <section class="config-section" aria-labelledby="config-legal-title">
      <h2 class="config-section__title" id="config-legal-title">Centro Legal</h2>
      <p class="config-section__desc">
        Aplican al modelo actual: tus datos solo en este dispositivo.
      </p>
      <ul class="legal-lista" role="list">
        ${destacados.map(item).join('')}
      </ul>
      <details class="config-desplegable">
        <summary>
          Más documentos (${resto.length})
          ${icon('chevron-right', 'icon icon--sm')}
        </summary>
        <ul class="legal-lista" role="list">
          ${resto.map(item).join('')}
        </ul>
      </details>
    </section>`;
}

/**
 * "Acerca de Finko". B10: "Vanilla JS · Sin framework · Offline-first" y
 * "localStorage" no le dicen nada a la persona para la que se hizo Finko, y
 * tapaban el único dato que sí importa. La promesa de privacidad pasa a ser
 * la primera fila, con su consecuencia práctica escrita al lado.
 */
function _renderAcercaDe() {
  // ADR 250: "Tus datos: solo en este dispositivo" y "No necesitas una
  // cuenta" dejaron de ser ciertos con la copia en la nube, y el salario
  // mínimo ya está en "Valores al día", que va en este mismo bloque.
  return `
    <section class="config-section" aria-labelledby="config-about-title">
      <h2 class="config-section__title" id="config-about-title">Acerca de Finko</h2>
      <p class="config-section__desc">
        Versión ${APP_VERSION}<span id="config-version-instalada"></span>. Tus datos viven en este teléfono; si activas la copia en la nube, también en tu cuenta.
      </p>
    </section>`;
}
