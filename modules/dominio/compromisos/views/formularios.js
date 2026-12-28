/**
 * compromisos/views/formularios.js - formularios modales del dominio.
 *
 * Cuatro formularios:
 *   - Form de gasto fijo (ficha 05, ADR 069: mudado desde Agenda)
 *   - Segmented Entidad/Personal inline + form tailored de deuda
 *   - Form de abono a deuda existente (ADR 002)
 *   - Form de "Sacar un avance" de una tarjeta (AVC.1b, ADR 169)
 *
 * Puede leer S. No puede mutarlo. Sin lógica de negocio.
 */

import { miles } from '../../../infra/miles.js';
import { catalogoMonedas, MONEDA_BASE } from '../../../infra/monedas.js';
import { seMuestra } from '../../../infra/nivel.js';
import { codigosGuardados } from '../../../infra/cotizaciones.js';
import { S } from '../../../core/state.js';
import { inicialesDe } from '../../../infra/render.js';
import { f, esc as _esc, hoy } from '../../../infra/utils.js';
import {
  FRECUENCIAS,
  GRUPOS_CATEGORIA_AGENDA,
  CATEGORIAS_AGENDA_RETIRADAS,
  CATEGORIAS_DEUDA,
  CATEGORIAS_DEUDA_PERSONAL,
  CATEGORIAS_DEUDA_PERSONAL_USUARIO,
  CATEGORIA_DEUDA_ICONO,
  CATEGORIA_DEUDA_PERSONAL_ICONO,
  ICONOS_CATEGORIA_PERSONALIZADA,
  TAGS_CATEGORIA_AGENDA,
  TIPOS_LLAVE,
  BANCOS_CO,
  iconoDeCategoriaGasto,
} from '../../../core/constants.js';
import { iconoCategoria } from '../../../infra/icons.js';
import { marcasDeCategoriaAgenda, tejaMarca, resolverMarca } from '../../../infra/marcas.js';
import { atributoSugerencias, fuentesEntidades, fuentesPersonas } from '../../../infra/sugerencias-nombres.js';
import { renderSelectorCuenta, renderBloqueDebitoAutomatico, cuentaHabitualDe } from '../../../infra/cuenta-helper.js';
import { renderIconoPicker } from '../../../infra/icon-picker.js';
import { propiasParaElegir } from '../../../infra/categorias-propias.js';
import { htmlMiniHoja, htmlAyudaTino } from '../../../ui/mini-hoja.js';
import { htmlCalendario } from '../../../ui/calendario-finko.js';
import { htmlFacturaSello } from '../../../ui/factura.js';
import { htmlRenglonPapel, htmlCifraPapel } from '../../../ui/papel.js';
import { htmlPuente } from '../../../ui/orientacion.js';

// GAS.20d: viven en ui/papel.js (las usa también el límite); se reexportan.
export { htmlRenglonPapel, htmlCifraPapel };
import { CUOTAS_AVANCE, EFECTIVO_NUEVO, tasaEADe } from '../logic.js';

// ── FORMULARIO MODAL: NUEVO GASTO FIJO (ficha 05, mudado desde Agenda) ──

/**
 * Frase "cada X" (o "una vez") de cada frecuencia, para el banner dinámico
 * del gasto fijo (ver `textoBannerGastoFijo`). Cubre las 9 FRECUENCIAS;
 * "Única vez" es la única sin ritmo de repetición.
 */
const _FRASE_FRECUENCIA = {
  'Diario':     'cada día',
  'Semanal':    'cada semana',
  'Quincenal':  'cada quincena',
  'Mensual':    'cada mes',
  'Bimestral':  'cada dos meses',
  'Trimestral': 'cada tres meses',
  'Semestral':  'cada seis meses',
  'Anual':      'cada año',
  'Única vez':  'una vez',
};

/**
 * Texto del banner informativo del form de gasto fijo (FORM.1c, ADR 042 D5):
 * lee la frecuencia y el día de pago elegidos y arma "Aparecerá cada mes en
 * tu calendario el día 5." Sin día válido (campo vacío o fuera de 1-31),
 * usa un cierre neutro en vez de inventar una fecha.
 * @param {string} frecuencia
 * @param {string|number} diaPago
 * @returns {string}
 */
export function textoBannerGastoFijo(frecuencia, diaPago) {
  const frase = _FRASE_FRECUENCIA[frecuencia] ?? 'cada mes';
  const dia = Number(diaPago);
  // GAS.11c (ADR 186 D6): el semanal empieza ese día y sigue cada 7 días.
  const desde = frecuencia === 'Semanal' ? 'desde ' : '';
  const diaTexto = Number.isInteger(dia) && dia >= 1 && dia <= 31
    ? `${desde}el día ${dia}`
    : `${desde}el día que elijas`;
  return `Aparecerá ${frase} en tu calendario ${diaTexto}.`;
}

/**
 * La frecuencia como la dice el resumen del gasto fijo (GF.2, ADR 177 D6):
 * "Cada mes", "Una vez". Frecuencia desconocida: "Cada mes", como el banner.
 * @param {string} frecuencia
 * @returns {string}
 */
export function textoFrecuenciaGastoFijo(frecuencia) {
  const frase = _FRASE_FRECUENCIA[frecuencia] ?? 'cada mes';
  return frase.charAt(0).toUpperCase() + frase.slice(1);
}

const _DIA_NOMBRE_FIJO = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
const _MES_CORTO_FIJO = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];

/**
 * GAS.15i ([ADR 195](../../../../docs/DECISIONS/195-los-fijos-del-lienzo.md)
 * D6): "Se paga" en la factura del fijo, con el próximo pago a su lado: "El
 * 24 de cada mes" y "próximo 24 nov"; "Cada sábado"; "Todos los días"; "El
 * 24 nov" y "una sola vez".
 *
 * @param {string} frecuencia
 * @param {string|number} diaPago
 * @param {string} [proximoISO] el próximo pago, 'YYYY-MM-DD'.
 * @returns {{ valor: string, sub: string }}
 */
export function textoSePagaFijo(frecuencia, diaPago, proximoISO = '') {
  const n = Number(diaPago);
  const prox = /^\d{4}-\d{2}-\d{2}$/.test(proximoISO ?? '') ? proximoISO : '';
  const [pa, pm, pd] = prox ? prox.split('-').map(Number) : [];
  const corta = prox ? `${pd} ${_MES_CORTO_FIJO[pm - 1]}` : '';
  const sub = prox ? `próximo ${corta}` : '';
  if (frecuencia === 'Diario') return { valor: 'Todos los días', sub };
  if (frecuencia === 'Semanal') return { valor: prox ? `Cada ${_DIA_NOMBRE_FIJO[new Date(pa, pm - 1, pd).getDay()]}` : 'Cada semana', sub };
  if (frecuencia === 'Única vez') return prox ? { valor: `El ${corta}`, sub: 'una sola vez' } : { valor: 'Una sola vez', sub: '' };
  if (frecuencia === 'Anual') return { valor: prox ? `El ${corta}, cada año` : 'Cada año', sub };
  if (!Number.isInteger(n) || n < 1 || n > 31) return { valor: '', sub: '' };
  const elDia = n >= 31 ? 'El último día' : `El ${n}`;
  if (frecuencia === 'Quincenal') {
    const a = n <= 15 ? n : n - 15;
    return { valor: `El ${a} y el ${a + 15} de cada mes`, sub };
  }
  if (!frecuencia || frecuencia === 'Mensual') return { valor: `${elDia} de cada mes`, sub };
  return { valor: `${elDia}, ${_FRASE_FRECUENCIA[frecuencia] ?? 'cada mes'}`, sub };
}

/**
 * GAS.15i (ADR 195 D6): la cabecera de la factura del fijo, como la de su
 * ficha: la teja (el logo de la empresa; sin empresa, las iniciales del
 * nombre escrito en el tono de la familia; sin nombre, el ícono de la
 * categoría), el nombre y, debajo, la categoría.
 *
 * @param {{ categoria?: string, familia?: string, simbolo?: string, marca?: {nombre:string}|null, servicio?: string, iniciales?: string }} elegida
 * @returns {string} '' sin categoría.
 */
export function htmlFacturaQuienFijo({ categoria = '', familia = 'otros', simbolo = 'c-otros', marca = null, servicio = '', iniciales = '' }) {
  if (!categoria) return '';
  const escrito = String(servicio ?? '').trim();
  const nombre = marca?.nombre || escrito || categoria;
  const teja = marca
    ? tejaMarca(marca)
    : escrito && iniciales
      ? `<span class="gfijo-servicio__iniciales" data-familia="${_esc(familia)}">${_esc(iniciales)}</span>`
      : `<span class="familia-ico" data-familia="${_esc(familia)}">${iconoCategoria(_esc(simbolo))}</span>`;
  return `<span class="factura__quien-teja">${teja}</span>`
    + `<span class="factura__quien-txt"><span class="factura__quien-n">${_esc(nombre)}</span>`
    + `${nombre !== categoria ? `<span class="factura__quien-s">${_esc(categoria)}</span>` : ''}</span>`;
}

/** Sentinela del chip "Categoría nueva" del formulario de gasto fijo (CAT.3c). */
export const CATEGORIA_NUEVA_VALUE_FIJO = '__nueva__';

/**
 * Las tres frecuencias que van en chip en "¿Cada cuánto?" (REV.2b, ADR 141
 * D2). El resto de `FRECUENCIAS` vive detrás de "Otra", en el desplegable de
 * siempre: un arriendo, una quincena o un seguro anual son casi todos los
 * fijos, y los otros seis no se esconden, se piden con un toque más.
 */
export const FRECUENCIAS_CHIP_FIJO = Object.freeze(['Mensual', 'Quincenal', 'Anual']);

/** Valor del chip "Otra" en "¿Cada cuánto?": no es una frecuencia. */
export const FRECUENCIA_OTRA_FIJO = 'otra';

/**
 * Lo que despliega "Otra" en el teléfono (GAS.10f, ADR 185 D7): las que
 * faltan, sin repetir Mensual. GAS.15i (ADR 195 D5): las seis del lienzo,
 * con "Todos los días" y "Una sola vez". Escritorio conserva el desplegable
 * con las nueve.
 */
export const FRECUENCIAS_OTRA_FIJO = Object.freeze([
  ['Semanal', 'Cada semana'],
  ['Bimestral', 'Cada 2 meses'],
  ['Trimestral', 'Cada 3 meses'],
  ['Semestral', 'Cada 6 meses'],
  ['Diario', 'Todos los días'],
  ['Única vez', 'Una sola vez'],
]);

/**
 * GAS.15i (ADR 195 D5): "Qué día de la semana" del pago semanal, de lunes a
 * domingo: [número de `Date#getDay()`, letra, nombre].
 */
export const DIAS_SEMANA_FIJO = Object.freeze([
  [1, 'L', 'lunes'], [2, 'M', 'martes'], [3, 'M', 'miércoles'], [4, 'J', 'jueves'],
  [5, 'V', 'viernes'], [6, 'S', 'sábado'], [0, 'D', 'domingo'],
]);

/** La pregunta del selector de plataforma, por categoría (SUS.1a, GF.1). */
/** GAS.10e (ADR 185 D6): el rótulo de cada grupo de marcas, por etiqueta. */
const _GRUPO_MARCAS = {
  streaming: 'Series y películas',
  musica:    'Música',
  telefonia: 'Operadores',
  tv:        'Televisión',
  internet:  'Internet satelital',
  movil:     'Operadores virtuales',
  ia:        'Inteligencia artificial',
  nube:      'Nube',
  software:  'Programas',
  gaming:    'Videojuegos',
  educacion: 'Aprender',
  domicilios: 'Domicilios',
};

const _PREGUNTA_PLATAFORMA = {
  'Servicios públicos': '¿Qué empresa es?',
  'Internet y TV':      '¿Qué empresa es?',
  'Celular':            '¿Qué empresa es?',
  'Streaming':          '¿Cuál plataforma?',
  'Suscripciones':      '¿Cuál servicio?',
  'Seguros':            '¿Con qué aseguradora?',
  'Medicina prepagada': '¿Con qué entidad?',
  'Gimnasio':           '¿Cuál gimnasio?',
};

/**
 * Selector de plataforma del gasto fijo (SUS.1a, ADR 146 D2): un grupo de
 * chips con la teja de cada marca por cada categoría que tiene tags en
 * `TAGS_CATEGORIA_AGENDA`. Mismo patrón que la subcategoría de Metas
 * (`_gruposSubcategoria`, ADR 064): solo el grupo de la categoría elegida se
 * ve, el resto viaja `hidden` **y** `disabled`, así que `FormData` nunca lleva
 * un `marcaId` de otra categoría. `_syncCategoriaGastoFijo` (index.js) alterna
 * cuál queda a la vista.
 *
 * "Sin empresa" (valor vacío; "Otra" hasta GF.2, ADR 177 D3) es "ninguna de
 * estas": el fijo se llama como lo que se escriba en "Nombre del servicio"
 * o, sin nombre, como la categoría. `data-plataforma-pregunta` es la
 * pregunta del grupo (el nombre accesible de la pantalla).
 *
 * GAS.10e ([ADR 185](../../../../docs/DECISIONS/185-gastos-movil-cada-lugar-con-una-funcion.md) D6):
 * las marcas van por grupo ("Series y películas", "Música") cuando la
 * categoría junta más de uno, y "Sin empresa: escribir el nombre" cierra la
 * lista (en el teléfono, punteado; lleva a su pantalla).
 *
 * @returns {string}
 */
function _gruposPlataforma() {
  return Object.keys(TAGS_CATEGORIA_AGENDA).map(cat => {
    const marcas = marcasDeCategoriaAgenda(cat);
    if (marcas.length === 0) return '';
    const legendId = `gfijo-plataforma-${cat.normalize('NFD').replace(/[^a-zA-Z]/g, '').toLowerCase()}`;
    const pregunta = _PREGUNTA_PLATAFORMA[cat] ?? '¿Cuál es?';
    const chip = (m) => `
          <label class="chip-cat chip-cat--marca">
            <input type="radio" name="marcaId" class="chip-cat__radio" value="${_esc(m.id)}" />
            ${tejaMarca(m)}
            <span class="chip-cat__label">${_esc(m.nombre)}</span>
            <svg class="icon chip-cat__ok" aria-hidden="true"><use href="#i-check"/></svg>
          </label>`;
    // GAS.10e (ADR 185 D6): por grupo, en el orden de las etiquetas de la
    // categoría; cada marca, en el primero que la nombra.
    const tags = TAGS_CATEGORIA_AGENDA[cat];
    const grupos = tags
      .map(tag => ({ tag, marcas: marcas.filter(m => (m.categorias ?? []).find(t => tags.includes(t)) === tag) }))
      .filter(g => g.marcas.length > 0);
    const chips = grupos.length > 1
      ? grupos.map(g => `
          <p class="marcas-grupo__t" aria-hidden="true">${_esc(_GRUPO_MARCAS[g.tag] ?? g.tag)}</p>${g.marcas.map(chip).join('')}`).join('')
      : marcas.map(chip).join('');
    return `
      <fieldset class="subcategoria-fieldset" data-plataforma-grupo="${_esc(cat)}" data-plataforma-pregunta="${_esc(pregunta)}" hidden disabled>
        <legend id="${legendId}">${_esc(pregunta)} <span class="form-optional">Opcional</span></legend>
        <div class="chips-cat" role="radiogroup" aria-labelledby="${legendId}" data-tejas=".chip-cat__label">${chips}
          <label class="chip-cat chip-cat--sin" data-no-avanza>
            <input type="radio" name="marcaId" class="chip-cat__radio" value="" />
            <span class="chip-cat__lapiz" aria-hidden="true"><svg class="icon" aria-hidden="true"><use href="#i-edit"/></svg></span>
            <span class="chip-cat__label">No está aquí</span>
          </label>
        </div>
      </fieldset>`;
  }).join('');
}

/**
 * MON.1 (ADR 222): el gasto fijo que se cobra en otra moneda. "¿Te lo cobran
 * en otra moneda?" bajo "¿Cuánto pagas?" cambia esa pregunta por esta; "Es en
 * pesos" vuelve. Se elige la moneda (las frecuentes primero, después todas
 * las que tienen tasa), se escribe el valor y Finko dice los pesos con la
 * tasa de referencia y su fecha (`_syncMonedaGastoFijo`). La tasa se puede
 * cambiar y, sin una guardada ni red, se pide. En pesos, el formulario es el
 * de siempre.
 *
 * @param {string[]} [codigos] los del catálogo guardado.
 * @returns {string}
 */
export function htmlCamposMoneda(codigos = []) {
  const { frecuentes, otras } = catalogoMonedas(codigos);
  const opcion = (m) => `<option value="${_esc(m.codigo)}">${_esc(`${m.nombre} (${m.codigo})`)}</option>`;
  return `
      <div class="form-group gfijo-otra" id="gfijo-otra" data-pregunta="¿Cuánto te cobran?" data-pregunta-id="moneda" data-paso="Monto"
           data-resumen="Moneda" data-resumen-orden="2" data-no-avanza
           data-falta="Elige la moneda y escribe cuánto te cobran." hidden>
        <span hidden data-resumen-valor id="gfijo-otra-resumen"></span>
        <div class="form-group">
          <label for="gfijo-moneda" class="label">Moneda</label>
          <select id="gfijo-moneda" name="moneda" class="input select">
            <option value="${MONEDA_BASE}">Peso colombiano (${MONEDA_BASE})</option>
            <optgroup label="Las más usadas">${frecuentes.map(opcion).join('')}</optgroup>
            ${otras.length ? `<optgroup label="Todas">${otras.map(opcion).join('')}</optgroup>` : ''}
          </select>
        </div>
        <div class="form-group">
          <label for="gfijo-original" class="label" id="gfijo-original-label">Valor</label>
          <input id="gfijo-original" name="montoOriginal" class="input" type="text" inputmode="decimal" data-teclado-flotante="decimal" autocomplete="off" placeholder="Ej. 15,99" required />
        </div>
        <p class="form-hint gfijo-otra__cuenta" id="gfijo-otra-cuenta" aria-live="polite"></p>
        <div class="form-group" id="gfijo-tasa-grupo" hidden>
          <label for="gfijo-tasa" class="label" id="gfijo-tasa-label">A cuánto está, en pesos</label>
          <input id="gfijo-tasa" name="tasaCambio" class="input" type="text" inputmode="decimal" data-teclado-flotante="decimal" data-teclado-decimales="4" autocomplete="off" placeholder="Ej. 4.000" required />
        </div>
        <input type="hidden" name="tasaFecha" value="" />
        <input type="hidden" name="tasaFuente" value="" />
        <input type="hidden" name="tasaIndirecta" value="" />
        <div class="gfijo-otra__acciones">
          <button type="button" class="gfijo-moneda" data-cambiar-tasa>Cambiar la tasa</button>
          <button type="button" class="gfijo-moneda" data-moneda="COP">Es en pesos</button>
        </div>
      </div>`;
}

/**
 * "Para pagar" (PAG.1, [ADR 175](../../../../docs/DECISIONS/175-a-donde-se-paga.md)
 * D1): a dónde se le paga a alguien, en el gasto fijo y en la deuda con una
 * persona. El titular, una llave de Bre-B (tipo en chips, como en Mis
 * cuentas), la entidad y el número de cuenta, y la referencia. Es un bloque
 * opcional: en el teléfono, una ficha de "Agrega si quieres". `data-no-avanza`:
 * elegir el tipo de la llave no cierra la pregunta.
 * @param {string} prefijo el de los ids del formulario ('gfijo', 'comp')
 * @param {import('../../../core/state.js').DatosPago|null} [dp] lo guardado, al editar
 * @returns {string}
 */
export function htmlCamposPago(prefijo, dp = null) {
  const tipo = dp?.llave?.tipo ?? 'Celular';
  const chips = TIPOS_LLAVE.map(t => `
            <label class="chip-fecha">
              <input type="radio" class="chip-cat__radio" name="pagoLlaveTipo" value="${_esc(t)}"${t === tipo ? ' checked' : ''} />
              ${_esc(t)}
            </label>`).join('');
  const entidades = BANCOS_CO.filter(b => b.clase !== 'efectivo')
    .map(b => `<option value="${_esc(b.id)}"${b.id === dp?.entidad ? ' selected' : ''}>${_esc(b.id)}</option>`).join('');
  const valor = (v) => _esc(v ?? '');
  // GAS.13c (ADR 188 D3): en el gasto fijo, el teléfono pide un solo campo con
  // el nombre del dato de su tipo (`datoPagoDeFijo`, lo pinta el dominio al
  // elegir la categoría). Lo demás queda en el formulario: lo guardado no se
  // pierde al editar y escritorio no cambia.
  const fijo = prefijo === 'gfijo';
  return `
      <div class="form-group pago-datos${fijo ? ' pago-datos--fijo' : ''}" id="${prefijo}-pago" data-opcional="Para pagar" data-no-avanza${fijo ? '' : ' data-resumen-hint="Llave o número de cuenta"'}>
        <span hidden data-resumen-valor id="${prefijo}-pago-resumen"></span>${fijo ? `
        <span hidden data-resumen-icono><svg class="icon" aria-hidden="true"><use href="#i-doc"/></svg></span>` : ''}
        <p class="form-hint pago-datos__extra">El dato que usas para pagarle: su llave de Bre-B, su cuenta o la referencia del recibo. Lo copias desde el pago.</p>
        <div class="form-group pago-datos__extra"${prefijo === 'comp' ? ' hidden' : ''}>
          <label for="${prefijo}-pago-titular" class="label">¿A nombre de quién? <span class="form-optional">Opcional</span></label>
          <input data-texto="persona" id="${prefijo}-pago-titular" name="pagoTitular" class="input" type="text" autocomplete="off"
                 placeholder="Ej. Martha Gómez, Conjunto Los Pinos" value="${valor(dp?.titular)}" />
        </div>
        <div class="form-group pago-datos__extra">
          <span class="label" id="${prefijo}-pago-llave-label">Su llave de Bre-B</span>
          <div class="fecha-chips fecha-chips--rejilla" role="radiogroup" aria-labelledby="${prefijo}-pago-llave-label">${chips}
          </div>
          <label for="${prefijo}-pago-llave" class="sr-only">Llave</label>
          <input data-texto="llave" data-texto-tipo="pagoLlaveTipo" id="${prefijo}-pago-llave" name="pagoLlaveValor" class="input" type="text" autocomplete="off"
                 placeholder="Ej. 300 123 4567, @martha" value="${valor(dp?.llave?.valor)}" />
        </div>
        <div class="form-group pago-datos__extra">
          <label for="${prefijo}-pago-numero" class="label">O su número de cuenta</label>
          <input data-texto="identificador" id="${prefijo}-pago-numero" name="pagoNumeroCuenta" class="input" type="text" autocomplete="off"
                 placeholder="Ej. 1234567890" value="${valor(dp?.numeroCuenta)}" />
          <label for="${prefijo}-pago-entidad" class="sr-only">Banco o billetera de esa cuenta</label>
          <select id="${prefijo}-pago-entidad" name="pagoEntidad" class="input">
            <option value="">Banco o billetera</option>${entidades}
          </select>
        </div>
        <div class="form-group pago-datos__dato">
          <label for="${prefijo}-pago-referencia" class="label"><span class="pago-datos__k-esc">${prefijo === 'comp' ? 'Otra referencia' : 'Referencia o número de contrato'}</span>${fijo ? '<span class="pago-datos__k-tel">Dato para pagar</span>' : ''}</label>
          <input data-texto="referencia" id="${prefijo}-pago-referencia" name="pagoReferencia" class="input" type="text" autocomplete="off"
                 placeholder="Ej. el número de contrato del recibo" value="${valor(dp?.referencia)}" />
        </div>
      </div>`;
}

/**
 * Las categorías del gasto fijo en familias (GF.2, ADR 177 D2): las de
 * `GRUPOS_CATEGORIA_AGENDA`, "Tus categorías" (las propias de sección fijo y
 * la retirada del fijo que se edita) antes de "¿No está en la lista?", que
 * cierra con "Crear categoría". En el teléfono, tocar cualquiera lleva a la
 * pantalla siguiente (GF.3, ADR 178 D1); "Crear categoría", a la suya. Cada
 * familia es su propio grupo de radios con su rótulo; todos los radios son
 * `name="categoria"`, como siempre.
 * @param {string[]} propias nombres de "Tus categorías"
 * @returns {string}
 */
function _familiasCategoria(propias) {
  const chip = (valor, etiqueta, simbolo, { crear = false } = {}) => `
          <label class="chip-cat${crear ? ' chip-cat--crear' : ''}">
            <input type="radio" name="categoria" class="chip-cat__radio" value="${_esc(valor)}" />
            ${iconoCategoria(_esc(simbolo))}
            <span class="chip-cat__label">${_esc(etiqueta)}</span>
            <svg class="icon chip-cat__ok" aria-hidden="true"><use href="#i-check"/></svg>
          </label>`;
  const icono = (c) => iconoDeCategoriaGasto(c, S.categoriasPersonalizadas);
  const familia = ({ familia: clave, nombre, categorias }) => {
    const chips = categorias.map(c => chip(c, c, icono(c)));
    if (clave === 'otros') chips.push(chip(CATEGORIA_NUEVA_VALUE_FIJO, 'Crear categoría', 'i-plus', { crear: true }));
    return `
        <section class="familia-cat" data-familia="${_esc(clave)}">
          <h4 class="familia-cat__t" id="gfijo-familia-${_esc(clave)}">${_esc(nombre)}</h4>
          <div class="chips-cat" role="radiogroup" aria-labelledby="gfijo-familia-${_esc(clave)}">${chips.join('')}
          </div>
        </section>`;
  };
  const grupos = [...GRUPOS_CATEGORIA_AGENDA];
  if (propias.length) grupos.splice(grupos.length - 1, 0, { familia: 'propias', nombre: 'Tus categorías', categorias: propias });
  return grupos.map(familia).join('');
}

/**
 * El contexto del gasto fijo en el teléfono (GF.2, ADR 177 D1): lo ya
 * respondido, sobre la pregunta. `pastilla` en "¿Qué es?" y "Crea tu
 * categoría" ("Pagas $85.000"); `tarjeta` en la empresa (la categoría, su
 * familia y el monto, con "Cambiar"); `cuando` en "¿Cuándo lo pagas?" (la
 * empresa o la categoría y el monto). El armazón lo copia sobre el título.
 * @param {'pastilla'|'tarjeta'|'cuando'} forma
 * @param {{ monto: number, categoria?: string, familia?: string, nombreFamilia?: string, simbolo?: string, marca?: object|null }} datos
 * @returns {string}
 */
export function htmlContextoGastoFijo(forma, { monto, categoria = '', familia = 'otros', nombreFamilia = '', simbolo = 'c-otros', marca = null }) {
  const cuanto = f(monto || 0);
  const teja = marca
    ? tejaMarca(marca)
    : `<span class="familia-ico" data-familia="${_esc(familia)}">${iconoCategoria(_esc(simbolo))}</span>`;
  if (forma === 'tarjeta') {
    return `
        <div class="gfijo-ctx gfijo-ctx--tarjeta">
          ${teja}
          <span class="gfijo-ctx__txt">
            <span class="gfijo-ctx__k">${_esc([nombreFamilia, cuanto].filter(Boolean).join(' · '))}</span>
            <span class="gfijo-ctx__v">${_esc(categoria)}</span>
          </span>
          <button type="button" class="gfijo-ctx__cambiar" data-preguntas-volver>Cambiar</button>
        </div>`;
  }
  if (forma === 'cuando') {
    return `<span class="gfijo-ctx gfijo-ctx--pastilla">${teja}${_esc(`${marca?.nombre ?? categoria} · ${cuanto}`)}</span>`;
  }
  return `<span class="gfijo-ctx gfijo-ctx--pastilla"><svg class="icon" aria-hidden="true"><use href="#i-recurring"/></svg>Pagas ${_esc(cuanto)}</span>`;
}

/**
 * GAS.20b (ADR 209 D7): el papel del gasto fijo (oculto: en el teléfono lo
 * arma `ui/preguntas.js`; escritorio no lo usa). La cifra ("Pagas ... cada
 * mes"), qué es (la empresa con su categoría debajo, o la categoría) y "Se
 * paga". `_pintarPapelFijo` (index.js) escribe cada renglón y decide si el
 * primero dice la empresa o la categoría.
 * @returns {string} HTML.
 */
function _htmlPapelFijo() {
  const corte = (clase) => `<div class="papel__corte papel__corte--${clase}" aria-hidden="true"></div>`;
  return `
      <div class="papel" data-papel-hoja hidden>
        <div class="papel__hoja">
        ${htmlFacturaSello('Gasto fijo')}
        ${corte('puntos')}
        <button type="button" class="papel__l papel__cifra" id="gfijo-papel-monto" data-preguntas-ir="monto" data-papel-de="monto" data-papel-falta="cuánto pagas" data-papel-cifra></button>
        ${corte('guiones')}
        <div class="papel__quien">
          <span class="papel__teja-caja" id="gfijo-papel-teja" aria-hidden="true" data-papel-tira-teja></span>
          <div class="papel__quien-txt">
            <button type="button" class="papel__l papel__l--n" id="gfijo-papel-que" data-preguntas-ir="que" data-papel-de="que nueva" data-papel-falta="qué es" data-papel-tira-t></button>
            <button type="button" class="papel__l papel__l--s" id="gfijo-papel-cat" data-preguntas-ir="que" hidden></button>
          </div>
        </div>
        ${corte('guiones')}
        <button type="button" class="papel__l papel__fila" id="gfijo-papel-cuando" data-preguntas-ir="cuando" data-papel-de="cuando" data-papel-falta="cuándo se paga"></button>
        <div class="papel__extra" data-papel-extra></div>
        </div>
      </div>`;
}

/**
 * Devuelve el HTML del formulario de gasto fijo.
 *
 * Orden (REV.2b, ADR 141, que ajusta el ADR 042 D5): "¿Cuánto pagas?" (el
 * monto, primero, como en Registrar gasto, ADR 042 D2), "¿Qué es?" (todas las
 * categorías en chips), "¿Cada cuánto?" (Mensual, Quincenal, Anual u Otra),
 * "¿Qué día?" con el banner, y "Más opciones" plegado con la nota y el débito
 * automático.
 *
 * `tipo` va como input hidden con valor 'fijo' para que `normalizarCompromiso`
 * lo guarde como un compromiso de tipo fijo en S.compromisos.
 *
 * AG.4: con una categoría predefinida (también "Otros" desde GF.1), el nombre
 * del registro es la propia categoría, así que pedirlo aparte es redundante;
 * el campo de texto pasa a ser una nota opcional. `_syncCategoriaGastoFijo`
 * (en index.js) alterna el label/placeholder/`required` de este campo según
 * la categoría elegida y lo muda: obligatorio, va bajo "¿Qué es?"; nota, va
 * dentro de "Más opciones". El HTML nace en el estado por defecto (sin
 * categoría, nombre obligatorio) y ese handler ajusta el resto en cada apertura.
 *
 * `frecuenciaOpcion` es un radio de presentación (mismo patrón que
 * `fechaOpcion` de Registrar gasto, ADR 042 D1): el dato real es el
 * `<select name="frecuencia">`, que los chips mantienen al día y que "Otra"
 * deja a la vista. `normalizarCompromiso` no lee `frecuenciaOpcion`.
 *
 * GF.1 (ADR 167): "¿Cuánto pagas?" lleva `data-cifra`: en el teléfono el
 * armazón de preguntas lo viste como el monto de Registrar gasto (la cifra
 * grande al centro y el teclado de Finko abajo). "Otros" ya no pide ícono ni
 * nombre. Al editar un fijo de una categoría retirada (Mercado, Transporte,
 * Mascotas), su chip va en "Tus categorías" para no perderla.
 *
 * GF.2 (ADR 177): en el teléfono, cuatro pasos con nombre (`data-pasos`):
 * Monto, Qué es (las familias; la empresa y la categoría nueva son pantallas
 * de este paso), Cuándo (la frecuencia y el día juntos) y Revisar. En
 * escritorio son los mismos bloques, uno debajo del otro. Los `[data-contexto]`
 * los llena `_pintarContextoGastoFijo` (index.js).
 *
 * GF.3 (ADR 178): en el teléfono, elegir es seguir. La categoría, la empresa
 * y el día llevan a la pantalla siguiente sin "Siguiente"; cada cuánto espera
 * al día (o sigue, si ya está). Solo "Otra" frecuencia (`data-no-avanza`) se
 * queda, porque pide el desplegable; elegir en él también sigue.
 *
 * GAS.20b ([ADR 209](../../../../docs/DECISIONS/209-un-papel-para-cada-operacion.md)
 * D7): en el teléfono, papel y teclado (`data-papel`, `_htmlPapelFijo`): sin
 * pasos ni Revisar. Cuánto, qué pagas (las categorías en dos columnas, la
 * teja ancha toma la fila), la empresa solo si es un servicio, y cada cuánto
 * con qué día en una sola pregunta; lo opcional al final del papel.
 *
 * @param {{ categoriaActual?: string }} [opciones]
 * @returns {string}
 */
export function renderFormGastoFijo({ categoriaActual = '' } = {}) {
  const frecOpts = FRECUENCIAS
    .map(fr => `<option value="${_esc(fr)}"${fr === 'Mensual' ? ' selected' : ''}>${_esc(fr)}</option>`)
    .join('');

  // FORM.1c (ADR 042 D5): la categoría son chips de ícono, no un
  // desplegable. Radios reales name="categoria" dentro del label: el
  // contrato FormData y validarCompromiso() no cambian. CAT.3c: las
  // personalizadas de sección 'fijo' y "Crear categoría" (el sentinela).
  // GF.2 (ADR 177 D2): agrupadas en familias.
  // ADR 229 D4: sin las archivadas, salvo la que el fijo ya tiene.
  const personalizadasFijo = propiasParaElegir((S.categoriasPersonalizadas ?? []).filter(c => c.seccion === 'fijo'), categoriaActual);
  const retirada = CATEGORIAS_AGENDA_RETIRADAS.includes(categoriaActual) ? [categoriaActual] : [];
  const familias = _familiasCategoria([...retirada, ...personalizadasFijo.map(c => c.nombre)]);

  const chipFrecuencia = (valor, etiqueta, checked) => `
          <label class="chip-fecha"${valor === FRECUENCIA_OTRA_FIJO ? ' data-no-avanza' : ''}>
            <input type="radio" name="frecuenciaOpcion" class="chip-cat__radio" value="${_esc(valor)}"${checked ? ' checked' : ''} />
            ${_esc(etiqueta)}${valor === FRECUENCIA_OTRA_FIJO ? '<svg class="icon chip-fecha__chev" aria-hidden="true"><use href="#i-chevron-down"/></svg>' : ''}
          </label>`;
  // GAS.10f (ADR 185 D7): "Otra" despliega cuatro chips en el teléfono.
  // GAS.20b (ADR 209 D7): elegir es seguir cuando la pregunta queda
  // respondida; "Una sola vez" espera su fecha.
  const chipsOtra = FRECUENCIAS_OTRA_FIJO.map(([valor, etiqueta]) => `
              <label class="chip-fecha"${valor === 'Única vez' ? ' data-no-avanza' : ''}>
                <input type="radio" name="frecuenciaOtra" class="chip-cat__radio" value="${_esc(valor)}" />
                ${_esc(etiqueta)}
              </label>`).join('');
  const chipsFrecuencia = [
    ...FRECUENCIAS_CHIP_FIJO.map(fr => chipFrecuencia(fr, fr, fr === 'Mensual')),
    chipFrecuencia(FRECUENCIA_OTRA_FIJO, 'Otra', false),
  ].join('');

  // Sin cuentas activas no hay débito automático que ofrecer, y "Más
  // opciones" solo guarda la nota (cuando la hay).
  const debito = renderBloqueDebitoAutomatico(S.cuentas ?? [], { id: 'gfijo-debito' });

  // GF.2 (ADR 177 D5 y D6): el ícono de cada fila del resumen y el aviso del
  // calendario, que también se repite en el resumen.
  const icono = (simbolo) => `<span hidden data-resumen-icono><svg class="icon" aria-hidden="true"><use href="#${simbolo}"/></svg></span>`;

  return `
    <form id="form-gasto-fijo" novalidate data-preguntas="Nuevo gasto fijo" data-papel data-papel-color="indigo"
          data-resumen-titulo="Así queda tu gasto fijo" data-resumen-agregar="También puedes hacerlo después."
          data-factura-titulo="Nuevo gasto fijo" data-resumen-opcionales="Pago automático|Para pagar|Nota" data-resumen-opcionales-dos>
      <input type="hidden" name="tipo" value="fijo" />
      <div hidden data-factura-quien id="gfijo-factura-quien"></div>
      ${_htmlPapelFijo()}

      <div class="monto-hero" data-pregunta="¿Cuánto pagas?" data-pregunta-id="monto" data-paso="Monto"
           data-resumen="cada mes" data-resumen-orden="2"
           data-falta="Escribe cuánto pagas. Por ejemplo: 1.200.000">
        <span hidden data-resumen-icono><span class="recibo__signo-ico">$</span></span>
        <span hidden data-etapa-valor id="gfijo-etapa-monto"></span>
        <label class="monto-hero__label" for="gfijo-monto">¿Cuánto pagas?</label>
        <div class="monto-hero__box">
          <span class="monto-hero__prefijo" aria-hidden="true">$</span>
          <input id="gfijo-monto" name="monto" class="input input--big-amount" type="text" placeholder="0" required aria-required="true"
                 autocomplete="off" inputmode="numeric" data-miles />
        </div>
        ${seMuestra('otra-moneda') ? '<button type="button" class="gfijo-moneda" data-moneda="otra">¿Te lo cobran en otra moneda?</button>' : ''}
      </div>
      ${htmlCamposMoneda(codigosGuardados())}

      <div data-pregunta="¿Qué pagas?" data-pregunta-id="que" data-paso="Qué es" data-resumen="" data-resumen-orden="1"
           data-falta="Elige qué es: toca una de las categorías.">
        <span hidden data-contexto id="gfijo-ctx-que"></span>
        <span hidden data-resumen-icono id="gfijo-resumen-que-icono"></span>
        <span hidden data-etapa-valor id="gfijo-etapa-que"></span>
        <div class="form-group">
          <span class="label" id="gfijo-categoria-label">¿Qué es?</span>
          <div class="familias-cat" data-tejas-ancha=".chip-cat">${familias}
          </div>
          <span hidden data-resumen-valor id="gfijo-resumen-que"></span>
          <span hidden data-resumen-sub id="gfijo-resumen-que-sub"></span>
        </div>
        ${htmlPuente({
    lugar: 'deudas', pregunta: '¿Es la cuota de un crédito?', destino: 'Anótala como deuda y verás cuánto te falta',
    accion: 'comp-fijo-a-deuda', clase: 'gfijo-puente',
  })}

        <div id="gfijo-ranura-nombre">
          <div class="form-group" id="gfijo-grupo-descripcion">
            <label for="gfijo-descripcion" class="label" id="gfijo-descripcion-label">Descripción</label>
            <input data-texto="nota" id="gfijo-descripcion" name="descripcion" class="input" type="text"
                   placeholder="Ej. Arriendo, Netflix, agua" required aria-required="true"
                   autocomplete="off" />
          </div>
        </div>
      </div>

      <div id="gfijo-empresa" data-pregunta="¿Con qué empresa?" data-pregunta-id="empresa" data-paso="Qué es" data-resumen=""
           data-seguir="Continuar" data-letras hidden>
        ${_gruposPlataforma()}
        <div class="gfijo-sin-empresa" id="gfijo-sin-empresa" data-letras-parte hidden>
          <label class="gfijo-sin-empresa__k" for="gfijo-servicio">Nombre de la empresa o del servicio</label>
          <span class="gfijo-servicio">
            <span class="gfijo-servicio__teja" id="gfijo-servicio-teja" aria-hidden="true"></span>
            <input data-texto="entidad" id="gfijo-servicio" name="nombreServicio" class="gfijo-servicio__campo" type="text"
                   placeholder="Ej. Agua del conjunto" autocomplete="off" enterkeyhint="next" maxlength="60" />
          </span>
          <p class="gfijo-sin-empresa__ayuda">Sin logo, Finko usa sus iniciales en el tono de la categoría.</p>
        </div>
      </div>

      <div class="form-group" id="gfijo-categoria-nueva-fields" data-pregunta="Crea tu categoría" data-pregunta-id="nueva" data-letras
           data-paso="Qué es" data-resumen="" data-seguir="Usar esta categoría"
           data-ayuda="Para lo que no está en la lista. Queda guardada para la próxima vez."
           data-falta="Escribe un nombre para tu categoría y elige su ícono." hidden>
        <span hidden data-contexto id="gfijo-ctx-nueva"></span>
        <div class="gfijo-nueva__campo">
          <label for="gfijo-categoria-nueva-nombre" class="label">¿Cómo se llama?</label>
          <input data-texto="entidad" id="gfijo-categoria-nueva-nombre" name="categoriaNuevaNombre" class="input" type="text"
                 placeholder="Ej. Clases de inglés, Lavandería" autocomplete="off" required aria-required="true" />
        </div>
        ${renderIconoPicker(ICONOS_CATEGORIA_PERSONALIZADA, { id: 'gfijo-categoria-nueva-icono', nombreCampo: 'categoriaNuevaIcono', label: 'Elige un ícono', abierto: true })}
        <p class="form-hint">La encontrarás en «Tus categorías» al registrar otro gasto fijo.</p>
      </div>

      <div id="gfijo-cuando" data-pregunta="¿Cada cuánto y qué día?" data-pregunta-id="cuando" data-paso="Cuándo" data-resumen-orden="3"
           data-falta="Toca el día de pago.">
        <span hidden data-contexto id="gfijo-ctx-cuando"></span>
        <span hidden data-etapa-valor id="gfijo-etapa-cuando"></span>
        <div class="form-group">
          <span class="label" id="gfijo-frecuencia-label">Cada cuánto</span>
          <span hidden id="gfijo-resumen-frecuencia"></span>
          <div class="fecha-chips" role="radiogroup" aria-labelledby="gfijo-frecuencia-label">
            ${chipsFrecuencia}
          </div>
          <div class="fecha-otra" id="gfijo-frecuencia-otra" hidden>
            <div class="fecha-chips gfijo-otras" role="radiogroup" aria-label="Otra periodicidad">${chipsOtra}
            </div>
            <label for="gfijo-frecuencia" class="sr-only">Frecuencia</label>
            <select id="gfijo-frecuencia" name="frecuencia" class="input" required aria-required="true">
              ${frecOpts}
            </select>
          </div>
        </div>

        <div class="form-group gfijo-semana" id="gfijo-semana" hidden>
          <span class="label" id="gfijo-semana-label">Qué día de la semana</span>
          <div class="gfijo-semana__dias" role="radiogroup" aria-labelledby="gfijo-semana-label">${DIAS_SEMANA_FIJO.map(([n, letra, nombre]) => `
            <label class="gfijo-semana__dia"><input type="radio" name="diaSemana" class="chip-cat__radio" value="${n}" /><span aria-hidden="true">${letra}</span><span class="sr-only">${nombre}</span></label>`).join('')}
          </div>
        </div>

        <div class="form-group" data-control="dia" data-resumen-parte="Se paga" data-resumen-orden="3">
          ${icono('i-agenda')}
          <span hidden data-resumen-valor id="gfijo-resumen-dia"></span>
          <span hidden data-resumen-sub id="gfijo-resumen-inicio"></span>
          <label for="gfijo-dia" class="label">Qué día</label>
          <input id="gfijo-dia" name="diaPago" class="input" type="number" inputmode="numeric"
                 min="1" max="31" step="1" placeholder="Del 1 al 31" required aria-required="true"
                 aria-describedby="gfijo-banner" />
        </div>

        <div class="form-group" id="gfijo-inicio">
          <label for="gfijo-fecha-inicio" class="label">¿Desde cuándo lo pagas? <span class="form-optional">Opcional</span></label>
          <input id="gfijo-fecha-inicio" name="fechaInicio" class="input" type="date" aria-describedby="gfijo-inicio-ayuda"
                 data-vacio="Primer pago (opcional)" data-fila="Primer pago" />
          <p class="form-hint" id="gfijo-inicio-ayuda">Si ya lo venías pagando, la fecha del primer pago. Sin ella, el primero es el próximo día de pago.</p>
        </div>

        <div class="aviso-cal" data-resumen-aviso>
          <svg class="icon" aria-hidden="true"><use href="#i-agenda"/></svg>
          <p class="form-hint form-hint--info" id="gfijo-banner" aria-live="polite">${textoBannerGastoFijo('Mensual', '')}</p>
        </div>
      </div>

      <div class="form-disclosure" id="gfijo-mas">
        <button type="button" class="form-disclosure__trigger" aria-expanded="false" aria-controls="gfijo-mas-panel">
          <svg class="icon" aria-hidden="true"><use href="#i-mas"/></svg>
          <span class="form-disclosure__text">
            <span class="form-disclosure__title">Más opciones</span>
            <span class="form-disclosure__desc" id="gfijo-mas-desc">${debito ? 'Pago automático' : 'Nota'} &middot; opcional</span>
          </span>
          <svg class="icon form-disclosure__chevron" aria-hidden="true"><use href="#i-chevron-right"/></svg>
        </button>
        <div class="form-disclosure__panel" id="gfijo-mas-panel" hidden>
          <div id="gfijo-ranura-nota" data-opcional="Nota" hidden></div>
          ${htmlCamposPago('gfijo')}
          ${debito ? `<div id="gfijo-ranura-debito" data-opcional="Pago automático" data-titulo-opcional="¿Se descuenta solo de tu cuenta?">${debito}</div>` : ''}
        </div>
      </div>

      <div class="modal__footer modal__footer--principal">
        <button type="button" class="btn btn-ghost" data-action="modal-close">Cancelar</button>
        <button type="submit" class="btn btn-primary"><svg class="icon" aria-hidden="true"><use href="#i-check-circle"/></svg>Guardar gasto fijo</button>
      </div>
    </form>`;
}

// ── FORMULARIO MODAL: ABONAR A DEUDA (ADR 002) ───────────────────

/**
 * Devuelve el HTML del formulario para registrar un abono a una deuda.
 *
 * Incluye el selector de tarjetas (mismo patrón que Gastos): el usuario elige
 * la cuenta de origen y, si no alcanza para cubrir el abono, el reparto entre
 * varias cuentas se resuelve al confirmar (`resolverPagoConPreferida`), sin
 * dejar ninguna en negativo. Si no hay ninguna cuenta activa, muestra un
 * estado vacío con instrucción.
 *
 * LEC.4b (ADR 228 D9): desde un recibo escaneado llegan el monto, la fecha y
 * una nota; el abono se guarda solo cuando la persona lo confirma.
 *
 * @param {import('../../../core/state.js').Compromiso} deuda
 * @param {{ monto?: number, fecha?: string, nota?: string }} [recibo] lo que
 *   trae un recibo escaneado; sin él, la cuota y hoy, como siempre.
 * @returns {string}
 */
export function renderFormAbono(deuda, recibo = {}) {
  const cuentas = (S.cuentas ?? []).filter(c => c.activa !== false);
  if (cuentas.length === 0) {
    return `
      <div class="empty-state">
        <p class="empty-state__desc">Un abono necesita una cuenta activa de donde salga el dinero. Créala aquí y sigues sin perder el hilo.</p>
        <div class="modal__footer">
          <button type="button" class="btn btn-ghost" data-action="modal-close">Ahora no</button>
          <button type="button" class="btn btn-primary" data-action="ir-a-crear-cuenta">Crear una cuenta</button>
        </div>
      </div>`;
  }

  const saldo = Number(deuda.saldoTotal) || 0;
  const cuota = Number(deuda.cuotaMensual) || 0;
  // `hoy()` y no `toISOString()`: Colombia es UTC-5 y desde las 7 p.m. la fecha
  // UTC ya es mañana, así que el abono quedaba guardado un día adelante
  // (BUG-018). El helper usa los getters locales de Date.
  const fechaHoy = hoy();
  const fechaRecibo = /^\d{4}-\d{2}-\d{2}$/.test(recibo.fecha ?? '') && recibo.fecha <= fechaHoy ? recibo.fecha : '';
  const montoRecibo = Number(recibo.monto) > 0 ? Number(recibo.monto) : 0;

  const atajos = _esc(JSON.stringify([
    ...(cuota > 0 && cuota < saldo ? [{ t: 'La cuota', v: cuota }] : []),
    ...(saldo > 0 ? [{ t: 'Toda la deuda', v: saldo }] : []),
  ]));
  const montoInicial = montoRecibo || (cuota > 0 ? Math.min(cuota, saldo) : 0);

  return `
    <form id="form-abono" novalidate
          data-preguntas="Abonar a una deuda" data-papel data-resumen-opcionales="Nota"
          data-saldo="${saldo}"
          data-cuota="${cuota}"
          data-tarjeta="${(Number(deuda.cupoTotal) || 0) > 0 ? '1' : ''}"
          data-tasa="${deuda.tasa != null ? Number((Number(deuda.tasa) * 100).toFixed(4)) : ''}"
          data-tasa-unidad="${_esc(deuda.tasaUnidad ?? '')}">
      <input type="hidden" name="compromisoId" value="${_esc(deuda.id)}" />
      ${_htmlPapelAbono(deuda)}

      <p class="form-hint form-hint--muted">
        Saldo pendiente de <strong>${_esc(deuda.descripcion)}</strong>:
        <strong>${f(saldo)}</strong>
      </p>

      <div class="form-group abono-monto" data-pregunta="¿Cuánto abonas?" data-pregunta-id="monto" data-resumen=""
           data-atajos="${atajos}" data-falta="Escribe cuánto abonas. Por ejemplo: 400.000">
        <label for="abono-monto" class="label">Monto del abono</label>
        <input id="abono-monto" name="monto" class="input" type="text" placeholder="0"
               value="${montoInicial > 0 ? miles(montoInicial) : ''}"
               required aria-required="true"
               autocomplete="off" inputmode="numeric" data-miles />
        <p class="form-hint form-hint--muted">${montoRecibo ? 'El valor del recibo. ' : (cuota > 0 ? `Pre-llenado con tu cuota mensual. ` : '')}Máximo ${f(saldo)}.</p>
        <p id="abono-tip-proyeccion" class="form-hint form-hint--muted" aria-live="polite"></p>
      </div>

      <div data-pregunta="¿De qué cuenta sale?" data-pregunta-id="cuenta" data-resumen="" data-falta="Elige de qué cuenta sale el abono.">
      ${renderSelectorCuenta(cuentas, {
        label: '¿De qué cuenta sale el abono?',
        // HF.2a: abre en la cuenta del último abono a esta deuda.
        selectedId: cuentaHabitualDe(deuda.id, S.gastos, S.cuentas),
        // GAS.20c (ADR 209 D9): en el papel, la cuenta es su pregunta.
        plegable: false,
      })}
      </div>

      <div class="form-group" data-pregunta="¿Cuándo abonaste?" data-pregunta-id="fecha" data-resumen="" data-falta="Elige la fecha del abono.">
        <label for="abono-fecha" class="label">Fecha del abono</label>
        <input id="abono-fecha" name="fecha" class="input" type="date"
               value="${_esc(fechaRecibo || fechaHoy)}" required aria-required="true" />
      </div>

      <div class="form-group" data-opcional="Nota">
        <label for="abono-nota" class="label">Nota <span class="form-optional">Opcional</span></label>
        <input data-texto="nota" id="abono-nota" name="nota" class="input" type="text"
               placeholder="Ej. Cuota extra de mayo" autocomplete="off" value="${_esc(recibo.nota ?? '')}" />
      </div>

      <p class="form-hint form-hint--info">
        Cada abono, grande o pequeño, es un paso real hacia quedar libre de esta deuda.
      </p>

      <div class="modal__footer modal__footer--principal">
        <button type="button" class="btn btn-ghost" data-action="modal-close">Cancelar</button>
        <button type="submit" class="btn btn-primary" id="abono-guardar"><svg class="icon" aria-hidden="true"><use href="#i-check-circle"/></svg><span data-abono-remate>${montoInicial > 0 ? `Abonar ${_esc(f(montoInicial))}` : 'Abonar'}</span></button>
      </div>
    </form>`;
}

/**
 * GAS.20c (ADR 209 D9): el papel del abono (oculto: en el teléfono lo arma
 * `ui/preguntas.js`; escritorio no lo usa). La deuda con su teja, "Abonas"
 * con lo que falta después, y "Sale de" con "Fecha" en un par. Sus renglones
 * los pinta `_pintarPapelAbono` (index.js).
 * @param {import('../../../core/state.js').Compromiso} deuda
 * @returns {string} HTML.
 */
function _htmlPapelAbono(deuda) {
  const corte = (clase) => `<div class="papel__corte papel__corte--${clase}" aria-hidden="true"></div>`;
  const { teja, nombre, sub } = quienPapelDeuda(deuda);
  return `
      <div class="papel" data-papel-hoja hidden>
        <div class="papel__hoja">
        ${htmlFacturaSello('Abono')}
        ${corte('puntos')}
        <div class="papel__quien">
          <span class="papel__teja-caja" aria-hidden="true" data-papel-tira-teja>${teja}</span>
          <div class="papel__quien-txt">
            <p class="papel__l papel__l--n papel__l--quieto"><span class="papel__v">${_esc(nombre)}</span></p>
            ${sub ? `<p class="papel__l papel__l--s papel__l--quieto"><span class="papel__v">${_esc(sub)}</span></p>` : ''}
          </div>
        </div>
        ${corte('guiones')}
        <button type="button" class="papel__l papel__cifra" id="abono-papel-monto" data-preguntas-ir="monto" data-papel-de="monto" data-papel-falta="cuánto abonas" data-papel-cifra></button>
        <div class="papel__fila papel__fila--quieta" id="abono-papel-faltan" hidden></div>
        ${corte('guiones')}
        <div class="papel__par">
          <button type="button" class="papel__l papel__fila" id="abono-papel-cuenta" data-preguntas-ir="cuenta" data-papel-de="cuenta" data-papel-falta="de qué cuenta sale" data-papel-resumen></button>
          <button type="button" class="papel__l papel__fila" id="abono-papel-fecha" data-preguntas-ir="fecha" data-papel-de="fecha" data-papel-falta="la fecha" data-papel-resumen></button>
        </div>
        <div class="papel__extra" data-papel-extra></div>
        </div>
      </div>`;
}

/**
 * GAS.20c (ADR 209 D9): quién es la deuda en el papel: su teja (el logo de la
 * entidad o las iniciales) y dos renglones. Con una entidad, qué crédito es
 * y con quién ("Libre inversión" / "Davivienda"); con una persona, su nombre
 * y quién es ("Andrés" / "Familiar").
 * @param {import('../../../core/state.js').Compromiso} deuda
 * @returns {{ teja: string, nombre: string, sub: string }}
 */
export function quienPapelDeuda(deuda) {
  const desc = String(deuda?.descripcion ?? '').trim();
  const persona = deuda?.tipo === 'deuda-personal';
  const que = deuda?.categoria ? etiquetaCategoriaDeuda(deuda.categoria) : '';
  const teja = htmlTejaPapelDeuda({ tipo: persona ? 'deuda-personal' : 'deuda-entidad', entidad: desc, nombre: desc });
  if (persona) return { teja, nombre: desc, sub: que };
  const resto = que && desc.toLowerCase().startsWith(que.toLowerCase()) ? desc.slice(que.length).trim() : '';
  return que && resto ? { teja, nombre: que, sub: resto } : { teja, nombre: desc, sub: que && que !== desc ? que : '' };
}

// ── FORMULARIO MODAL: SACAR UN AVANCE (AVC.1b, ADR 169) ──────────

/**
 * Lo que tiene el Fondo de emergencia, si está activo: su monto más sus
 * aportes. La misma cuenta que hace Distribuir (`tesoreria/logic/distribucion.js`):
 * se lee del estado sin importar el dominio de Ahorro (ADR 060).
 * @returns {number} 0 si no hay fondo activo.
 */
function _montoFondo() {
  const ahorro = S.ahorro;
  if (ahorro?.fondoEmergencia?.activo !== true) return 0;
  return (Number(ahorro.fondoEmergencia.montoActual) || 0)
    + (ahorro.aportes ?? []).reduce((acc, a) => acc + (Number(a?.monto) || 0), 0);
}

/**
 * "Sacar un avance" (ADR 169 D1 a D3): un formulario de mover dinero. En el
 * teléfono, `data-etapas-monto` lo pasa a Monto · Revisar con el teclado de
 * Finko (ADR 142 D4); en escritorio se ve entero.
 *
 * - ¿A dónde llegó?: las cuentas de dinero con Efectivo primero. Sin cuenta
 *   Efectivo, la primera opción es una nueva (`EFECTIVO_NUEVO`), que se crea
 *   al guardar.
 * - Las cuotas, sin ninguna marcada: el plazo cambia el costo y lo decide
 *   quien sacó el avance.
 * - La tasa solo se pide si la tarjeta no la tiene, y se guarda en ella.
 * - El costo en pesos (`#avance-costo`) y la línea del fondo van al final,
 *   antes de guardar. Los llena `compromisos/index.js` mientras se escribe.
 *
 * @param {import('../../../core/state.js').Compromiso} tarjeta  Una tarjeta operable.
 * @returns {string}
 */
export function renderFormAvance(tarjeta) {
  const activas = (S.cuentas ?? []).filter(c => c.activa !== false);
  const efectivo = activas.find(c => c.banco === 'Efectivo');
  const destinos = efectivo
    ? [efectivo, ...activas.filter(c => c !== efectivo)]
    : [{ id: EFECTIVO_NUEVO, nombre: 'Efectivo', banco: 'Efectivo', saldo: 0, activa: true }, ...activas];
  const disponible = Math.max((Number(tarjeta.cupoTotal) || 0) - (Number(tarjeta.saldoTotal) || 0), 0);
  const tasaEA = tasaEADe(tarjeta);
  const pideTasa = !(tasaEA > 0);
  const fondo = _montoFondo();

  return `
    <form id="form-avance" novalidate
          data-etapas-monto="¿Cuánto sacaste?"
          data-tasa-ea="${pideTasa ? '' : tasaEA}"
          data-disponible="${disponible}">
      <input type="hidden" name="tarjetaId" value="${_esc(tarjeta.id)}" />

      <p class="form-hint form-hint--muted">
        Sale del cupo de <strong>${_esc(tarjeta.descripcion)}</strong>: te quedan
        <strong>${f(disponible)}</strong> disponibles.
      </p>

      <div class="form-group">
        <label for="avance-monto" class="label">¿Cuánto sacaste?</label>
        <input id="avance-monto" name="monto" class="input" type="text" placeholder="0"
               required aria-required="true"
               autocomplete="off" inputmode="numeric" data-miles />
        <p id="avance-sobrecupo" class="form-hint form-hint--info" aria-live="polite" hidden></p>
      </div>

      ${renderSelectorCuenta(destinos, { label: '¿A dónde llegó?', selectedId: destinos[0].id })}

      <div class="form-group" id="grupo-avance-cuotas">
        <span class="label" id="avance-cuotas-label">¿A cuántas cuotas?</span>
        <div class="fecha-chips fecha-chips--rejilla" role="radiogroup" aria-labelledby="avance-cuotas-label">
          ${CUOTAS_AVANCE.map(n => `
          <label class="chip-fecha">
            <input type="radio" name="cuotas" class="chip-cat__radio" value="${n}" />
            ${n === 1 ? '1 cuota' : `${n} cuotas`}
          </label>`).join('')}
        </div>
      </div>
${pideTasa ? `
      <div class="form-group" data-fila="Tasa">
        <label for="avance-tasa" class="label">¿Qué tasa tiene tu tarjeta?</label>
        <input id="avance-tasa" name="tasa" class="input" type="text" placeholder="Ej. 25,5"
               autocomplete="off" inputmode="decimal"
               data-teclado="porcentaje" data-teclado-unidad="EA" data-teclado-decimales="2" data-teclado-max="3" />
        <p class="form-hint form-hint--muted">Está en el extracto, como EA. Queda guardada en la tarjeta.</p>
        <div class="aviso-ambar aviso-tasa-baja" id="avance-tasa-baja" role="group" aria-labelledby="avance-tasa-baja-t" hidden>
          <p class="aviso-tasa-baja__t" id="avance-tasa-baja-t" role="status"></p>
          <div class="aviso-tasa-baja__b">
            <button type="button" class="btn btn-secondary" data-tasa-baja="usar"></button>
            <button type="button" class="btn btn-ghost" data-tasa-baja="dejar"></button>
          </div>
        </div>
      </div>` : ''}
      <div class="form-group" data-fila="Comisión">
        <label for="avance-comision" class="label">¿Cuánto te cobraron de comisión? <span class="form-optional">Opcional</span></label>
        <input id="avance-comision" name="comision" class="input" type="text" placeholder="0"
               autocomplete="off" inputmode="numeric" data-miles />
        <p class="form-hint form-hint--muted">Lo que dice el banco, con IVA. Si lo sacaste de un cajero de otra red, ese retiro tiene su propio costo aparte.</p>
      </div>

      <div class="form-group">
        <label for="avance-fecha" class="label">Fecha del avance</label>
        <input id="avance-fecha" name="fecha" class="input" type="date"
               value="${_esc(hoy())}" required aria-required="true" />
      </div>

      <p class="aviso-ambar" id="avance-costo" aria-live="polite" hidden><svg class="icon" aria-hidden="true"><use href="#i-alert"/></svg><span data-avance-costo></span></p>
${fondo > 0 ? `
      <p class="form-hint form-hint--muted" id="avance-fondo">Tu fondo de emergencia tiene ${f(fondo)}. Es para esto.</p>` : ''}
      <div class="modal__footer modal__footer--principal">
        <button type="button" class="btn btn-ghost" data-action="modal-close">Cancelar</button>
        <button type="submit" class="btn btn-primary">Guardar avance</button>
      </div>
    </form>`;
}

/**
 * Las entidades del paso "Entidad" (DEU.1a, ADR 207 D3), con su nombre corto
 * bajo el logo ("Bogotá" y "Popular", como Occidente y Colpatria). Lo que no
 * está se escribe en "Otra".
 */
export const ENTIDADES_DEUDA = Object.freeze([
  ['Bancolombia', 'Bancolombia'], ['Davivienda', 'Davivienda'], ['BBVA Colombia', 'BBVA'],
  ['Banco de Bogotá', 'Bogotá'], ['Banco Popular', 'Popular'], ['Scotiabank Colpatria', 'Colpatria'],
  ['Banco de Occidente', 'Occidente'], ['Banco AV Villas', 'AV Villas'], ['Nubank', 'Nubank'],
  ['Lulo Bank', 'Lulo Bank'], ['Daviplata', 'Daviplata'],
]);

/**
 * Cómo se lee cada categoría guardada en los chips del lienzo. El valor
 * guardado no cambia (no se migra nada): "Educativo" se lee "Estudio".
 */
export const ETIQUETA_CATEGORIA_DEUDA = Object.freeze({
  'Educativo': 'Estudio',
  'Otra': 'Otro',
  'Prestamista particular': 'Prestamista',
  'Fiado': 'La tienda (fiado)',
});
export const etiquetaCategoriaDeuda = (c) => ETIQUETA_CATEGORIA_DEUDA[c] ?? c;

/** El nombre de una deuda con entidad: lo que es y con quién ("Libre inversión Davivienda"). */
export function nombreDeudaEntidad(categoria, entidad) {
  const que = categoria === 'Tarjeta de crédito' ? 'Tarjeta'
    : categoria === 'Otra' || !categoria ? 'Crédito'
      : etiquetaCategoriaDeuda(categoria);
  return [que, String(entidad ?? '').trim()].filter(Boolean).join(' ');
}

/** Cómo se paga una deuda guardada: 'cuota', 'fecha' o 'cuando' (GAS.15b). */
export function formaPagoDeDeuda(deuda) {
  if (!deuda) return null;
  if (deuda.frecuencia === 'Única vez' && deuda.fechaInicio) return 'fecha';
  return (Number(deuda.cuotaMensual) || 0) > 0 ? 'cuota' : 'cuando';
}

/**
 * GUI.4 (ADR 219 D6): las entidades que se sugieren en "¿Cuál entidad?": la
 * lista de Finko, las de Mis cuentas primero. Las que el formulario tiene
 * como teja se eligen con ella ("Davivienda": marca su logo y sigue).
 * @returns {string}
 */
function _sugiereEntidades() {
  const tejas = new Map(ENTIDADES_DEUDA);
  return atributoSugerencias(fuentesEntidades(BANCOS_CO, {
    cuentas: S.cuentas,
    alias: Object.fromEntries(ENTIDADES_DEUDA),
    elige: (id) => (tejas.has(id) ? `entidad=${id}` : undefined),
  }));
}

/** GUI.4: las personas de Deudas y Me deben, para "¿A quién le debes?". */
const _sugierePersonas = () => atributoSugerencias(fuentesPersonas(S.compromisos, S.personales));

/** Las iniciales de un nombre ("Juan Diego" → "JD"). */
export function inicialesNombre(nombre) {
  return inicialesDe(String(nombre ?? ''));
}

/**
 * La cabecera de la factura de una deuda (GAS.15b): la teja (el logo de la
 * entidad, la de su tipo o las iniciales de la persona), lo que es y de
 * quién. '' si todavía no hay nada que decir.
 *
 * @param {{ tipo: string, categoria?: string|null, entidad?: string, nombre?: string }} d
 * @returns {string}
 */
export function htmlFacturaQuienDeuda({ tipo, categoria = null, entidad = '', nombre = '' }) {
  if (tipo === 'deuda-personal') {
    const n = String(nombre ?? '').trim();
    if (!n) return '';
    return `<span class="factura__quien-teja factura__quien-teja--persona">${_esc(inicialesNombre(n))}</span>`
      + `<span class="factura__quien-txt"><span class="factura__quien-n">${_esc(n)}</span>`
      + `${categoria ? `<span class="factura__quien-s">${_esc(etiquetaCategoriaDeuda(categoria))}</span>` : ''}</span>`;
  }
  const ent = String(entidad ?? '').trim();
  if (!categoria && !ent) return '';
  const marca = ent ? resolverMarca(ent) : null;
  const teja = marca ? tejaMarca(marca)
    : `<span class="factura__quien-ico"><svg class="icon" aria-hidden="true"><use href="#${_esc(CATEGORIA_DEUDA_ICONO[categoria] ?? 'c-otros')}"/></svg></span>`;
  const que = categoria === 'Tarjeta de crédito' ? 'Tarjeta de crédito'
    : categoria && categoria !== 'Otra' ? etiquetaCategoriaDeuda(categoria) : 'Crédito';
  const corto = ENTIDADES_DEUDA.find(([id]) => id === ent)?.[1] ?? ent;
  return `<span class="factura__quien-teja">${teja}</span>`
    + `<span class="factura__quien-txt"><span class="factura__quien-n">${_esc(que)}</span>`
    + `${corto ? `<span class="factura__quien-s">${_esc(corto)}</span>` : ''}</span>`;
}

const _MESES_LARGOS = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio',
  'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const _DIAS_LARGOS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];

/**
 * Una fecha con su mes completo (DEU.1, ADR 207 D9 y D10): "martes 15 de
 * diciembre" o, con `hoyPrimero`, "Hoy, 30 de noviembre". El año solo si no
 * es el de hoy. Pura salvo por `hoyIso`, que se puede pasar.
 *
 * @param {string} iso YYYY-MM-DD
 * @param {{ conDia?: boolean, hoyPrimero?: boolean, hoyIso?: string }} [opciones]
 * @returns {string} '' si `iso` no es una fecha.
 */
export function fechaLargaDeuda(iso, { conDia = false, hoyPrimero = false, hoyIso = hoy() } = {}) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso ?? '').slice(0, 10));
  if (!m) return '';
  const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  const base = `${Number(m[3])} de ${_MESES_LARGOS[Number(m[2]) - 1]}${m[1] === hoyIso.slice(0, 4) ? '' : ` de ${m[1]}`}`;
  if (hoyPrimero && iso.slice(0, 10) === hoyIso) return `Hoy, ${base}`;
  return conDia ? `${_DIAS_LARGOS[d.getDay()]} ${base}` : base;
}

/**
 * La línea que confirma cómo se paga (DEU.1, ADR 207 D5 y D9), con las
 * cifras en negrita: "Pagas $400.000 el 28 de cada mes.", "Le pagas todo el
 * martes 15 de diciembre." '' mientras falte algo. Pura salvo por `hoyIso`.
 *
 * @param {{ le?: boolean, forma?: 'cuota'|'fecha'|'cuando', cuota?: number, dia?: number, fecha?: string, hoyIso?: string }} d
 * @returns {string} HTML.
 */
export function htmlConfirmaPagoDeuda({ le = false, forma = 'cuota', cuota = 0, dia = 0, fecha = '', hoyIso = hoy() }) {
  const verbo = le ? 'Le pagas' : 'Pagas';
  if (forma === 'cuando') return 'Sin cuota ni fecha: abonas cuando puedas.';
  if (forma === 'fecha') {
    const larga = fechaLargaDeuda(fecha, { conDia: true, hoyIso });
    return larga ? `${verbo} todo el <b>${_esc(larga)}</b>.` : '';
  }
  if (!(cuota > 0) || !(dia > 0)) return '';
  const cuando = dia >= 31 ? '<b>último día</b> de cada mes' : `<b>${dia}</b> de cada mes`;
  return `${verbo} <b>${_esc(f(cuota))}</b> el ${cuando}.`;
}

// ── EL PAPEL DE LA DEUDA (DEU.2, ADR 208) ────────────────────────
// Lo que el papel dice en cada renglón mientras se responde. Puras salvo
// por `hoyIso`; `_wireDeudaLienzo` las pinta en sus renglones.

const _PUNTOS = '<span class="papel__puntos" aria-hidden="true"></span>';
const _HUECO = '<span class="papel__hueco" aria-hidden="true"></span>';


/**
 * La teja del papel: el logo de la entidad, las iniciales de otra entidad o
 * de la persona, o el recuadro punteado mientras no hay nada.
 * @param {{ tipo: string, entidad?: string, nombre?: string }} d
 * @returns {string} HTML.
 */
export function htmlTejaPapelDeuda({ tipo, entidad = '', nombre = '' }) {
  const persona = tipo === 'deuda-personal';
  const texto = String((persona ? nombre : entidad) ?? '').trim();
  const marca = !persona && texto ? resolverMarca(texto) : null;
  if (marca) return `<span class="papel__teja">${tejaMarca(marca)}</span>`;
  const ini = inicialesNombre(texto);
  const clases = `papel__teja${persona ? ' papel__teja--persona' : ' papel__teja--otra'}${ini ? '' : ' papel__teja--vacia'}`;
  return `<span class="${clases}">${_esc(ini)}</span>`;
}


/**
 * GAS.20b (ADR 209 D7): "Se paga" en el papel del fijo: "El 15 de cada mes"
 * y, debajo, "El próximo, el 15 de diciembre". Sin el día todavía, el hueco
 * punteado en su lugar ("El ...... de cada mes").
 *
 * @param {{ frecuencia?: string, dia?: number|string, proximo?: string, hoyIso?: string }} d
 * @returns {string} HTML.
 */
export function htmlSePagaPapel({ frecuencia = 'Mensual', dia = 0, proximo = '', hoyIso = hoy() } = {}) {
  const frec = frecuencia || 'Mensual';
  const ico = '<span class="papel__ico" aria-hidden="true"><svg class="icon" aria-hidden="true"><use href="#i-agenda"/></svg></span><span class="papel__barra" aria-hidden="true"></span>';
  const { valor } = textoSePagaFijo(frec, dia, proximo);
  let v = valor ? _esc(valor) : '';
  if (!v) {
    const frase = frec === 'Mensual' || frec === 'Quincenal' ? 'de cada mes' : (_FRASE_FRECUENCIA[frec] ?? 'de cada mes');
    v = frec === 'Semanal' ? `Cada ${_HUECO}` : frec === 'Única vez' ? `El ${_HUECO}` : `El ${_HUECO} <span class="papel__nw">${_esc(frase)}</span>`;
  }
  const larga = frec !== 'Única vez' && valor ? fechaLargaDeuda(proximo, { hoyIso }) : '';
  const sub = larga ? `<span class="papel__sub">El próximo, el ${_esc(larga)}</span>` : '';
  return `${ico}<span class="papel__txt"><span class="papel__k-chico">Se paga</span><span class="papel__v-fila">${v}</span>${sub}</span>`
    + (valor ? '<svg class="icon papel__chev" aria-hidden="true"><use href="#i-chevron-right"/></svg>' : '');
}

const _ICONO_FORMA = { cuota: 'i-recurring', fecha: 'i-agenda', cuando: 'i-clock' };

/**
 * El renglón de cómo se paga (ADR 208 D4 y D7): "Cuota / $400.000 el 28 de
 * cada mes", "Le pagas / Todo el martes 15 de diciembre"; lo que falta va
 * punteado ("$400.000 el ...... de cada mes"). Sin nada todavía, su rótulo
 * ("Cuota y día", "Cómo le pagas") sobre la línea.
 *
 * @param {{ le?: boolean, forma?: ''|'cuota'|'fecha'|'cuando', cuota?: number, dia?: number, fecha?: string, hoyIso?: string }} d
 * @returns {string} HTML.
 */
export function htmlPagoPapel({ le = false, forma = 'cuota', cuota = 0, dia = 0, fecha = '', soloDia = false, hoyIso = hoy() }) {
  const c = Number(cuota) || 0;
  const d = Number(dia) || 0;
  const vacio = !forma || (soloDia && !(d > 0)) || (forma === 'cuota' && !le && !(c > 0) && !(d > 0));
  const ico = `<span class="papel__ico" aria-hidden="true"><svg class="icon" aria-hidden="true"><use href="#${le ? (_ICONO_FORMA[forma] ?? 'i-recurring') : 'i-saldo'}"/></svg></span><span class="papel__barra" aria-hidden="true"></span>`;
  if (vacio) return `${ico}<span class="papel__txt"><span class="papel__k-fila">${soloDia ? 'Qué día la pagas' : le ? 'Cómo le pagas' : 'Cuota y día'}</span>${_PUNTOS}</span>`;
  let v;
  if (soloDia) v = `<span class="papel__nw">El ${d >= 31 ? 'último día' : d} de cada mes</span>`;
  else if (forma === 'cuando') v = 'Cuando pueda';
  else if (forma === 'fecha') {
    const larga = fechaLargaDeuda(fecha, { conDia: true, hoyIso });
    v = `Todo el ${larga ? `<span class="papel__nw">${_esc(larga)}</span>` : _HUECO}`;
  } else {
    const monto = `<span data-papel-caret-de="cuota">${c > 0 ? _esc(f(c)) : _HUECO}</span>`;
    const cuando = d >= 31 ? 'último día' : d > 0 ? String(d) : _HUECO;
    v = `${monto} <span class="papel__nw">el ${cuando} de cada mes</span>`;
  }
  const completo = soloDia || forma === 'cuando' || (forma === 'fecha' ? Boolean(fecha) : c > 0 && d > 0);
  return `${ico}<span class="papel__txt"><span class="papel__k-chico">${soloDia ? 'La pagas' : le ? 'Le pagas' : 'Cuota'}</span><span class="papel__v-fila">${v}</span></span>`
    + (completo ? '<svg class="icon papel__chev" aria-hidden="true"><use href="#i-chevron-right"/></svg>' : '');
}

/**
 * El papel de la deuda (oculto: en el teléfono lo arma `ui/preguntas.js`;
 * escritorio no lo usa). Sus renglones los pinta `_wireDeudaLienzo`.
 * @param {boolean} esEntidad
 * @returns {string} HTML.
 */
function _htmlPapelDeuda(esEntidad, { tarjeta = false } = {}) {
  const corte = (clase) => `<div class="papel__corte papel__corte--${clase}" aria-hidden="true"></div>`;
  // MCD.1e (ADR 210 D7): la tarjeta se dibuja con su banco y su cupo; la
  // cifra lleva el medidor de lo usado. La entidad y el tipo ya vienen puestos.
  if (tarjeta) {
    return `
      <div class="papel" data-papel-hoja hidden>
        <div class="papel__hoja">
        ${htmlFacturaSello('Tarjeta de crédito')}
        ${corte('puntos')}
        <span class="papel__teja-caja" id="comp-papel-teja" aria-hidden="true" data-papel-tira-teja hidden></span>
        <button type="button" class="papel__l papel__tarjeta" id="comp-papel-tarjeta" data-preguntas-ir="cupo" data-papel-de="entidad cupo" data-papel-falta="el cupo" data-papel-tira-t></button>
        <button type="button" class="papel__l papel__cifra" id="comp-papel-saldo" data-preguntas-ir="saldo" data-papel-de="saldo" data-papel-falta="cuánto debes" data-papel-cifra></button>
        ${corte('guiones')}
        <button type="button" class="papel__l papel__fila" id="comp-papel-pago" data-preguntas-ir="cuota" data-papel-de="cuota dia" data-papel-falta="cuánto pagas y qué día"></button>
        <div class="papel__extra" data-papel-extra></div>
        </div>
      </div>`;
  }
  const [uno, dos] = esEntidad ? ['entidad', 'credito'] : ['nombre', 'relacion'];
  // GAS.20a (ADR 209 D2 y D8): lo que falta se dice en una línea al final
  // (`data-papel-falta`); la tira lleva la teja, la cifra o quién es.
  const [faltaUno, faltaDos, faltaSaldo, faltaPago] = esEntidad
    ? ['la entidad', 'qué crédito es', 'cuánto debes', 'la cuota y su día']
    : ['a quién le debes', 'quién es para ti', 'cuánto le debes', 'cómo le pagas'];
  return `
      <div class="papel" data-papel-hoja hidden>
        <div class="papel__hoja">
        ${htmlFacturaSello(esEntidad ? 'Deuda' : 'Deuda personal')}
        ${corte('puntos')}
        <div class="papel__quien">
          <span class="papel__teja-caja" id="comp-papel-teja" aria-hidden="true" data-papel-tira-teja></span>
          <div class="papel__quien-txt">
            <button type="button" class="papel__l papel__l--n" id="comp-papel-${uno}" data-preguntas-ir="${uno}" data-papel-de="${uno}" data-papel-cede="${esEntidad ? 'otra' : 'nombre'}" data-papel-falta="${faltaUno}" data-papel-tira-t></button>
            <div class="papel__ranura" data-papel-ranura="${esEntidad ? 'otra' : 'nombre'}"></div>
            <button type="button" class="papel__l papel__l--s" id="comp-papel-${dos}" data-preguntas-ir="${dos}" data-papel-de="${dos}" data-papel-falta="${faltaDos}"></button>
          </div>
        </div>
        ${corte('guiones')}
        <button type="button" class="papel__l papel__cifra" id="comp-papel-saldo" data-preguntas-ir="saldo" data-papel-de="saldo" data-papel-falta="${faltaSaldo}" data-papel-cifra></button>
        ${corte('guiones')}
        <button type="button" class="papel__l papel__fila" id="comp-papel-pago" data-preguntas-ir="${esEntidad ? 'cuota' : 'como'}" data-papel-de="${esEntidad ? 'cuota dia' : 'como cuota dia fecha'}" data-papel-falta="${faltaPago}"></button>
        <div class="papel__extra" data-papel-extra></div>
        </div>
      </div>`;
}

// ── FORMULARIO DEL MODAL: NUEVA DEUDA ────────────────────────────

/**
 * Devuelve el HTML del formulario de deuda.
 *
 * DEU.2 ([ADR 208](../../../../docs/DECISIONS/208-papel-y-teclado.md)), sobre
 * GAS.15b (ADR 191) y DEU.1 (ADR 207): papel y teclado. Cada dato es una
 * pregunta y el papel (`_htmlPapelDeuda`) lo va escribiendo. Con una
 * entidad: la entidad (11 logos y "Otra", que se escribe en el papel), qué
 * crédito es, cuánto debes hoy, la cuota y su día. Con una persona: a quién
 * (se escribe en el papel), quién es para ti, cuánto le debes, cómo le vas a
 * pagar y, según eso, la cuota y su día o la fecha. Lo opcional va al final
 * del papel. El nombre de la deuda con entidad sale de lo elegido ("Libre
 * inversión Davivienda"). "¿Con quién es?" solo se pregunta cuando no se
 * sabe (`conTipo` en false): desde la pestaña de Deudas no se pregunta.
 *
 * @param {'deuda-entidad'|'deuda-personal'} tipo
 * @param {import('../../../core/state.js').Compromiso|null} [deuda] Cuando se pasa, activa el modo edición (pre-rellena los campos).
 * @param {{ sinTarjeta?: boolean, conTipo?: boolean }} [opciones]
 * @returns {string}
 */
export function renderFormDeuda(tipo, deuda = null, { sinTarjeta = false, conTipo = false, tarjeta = false } = {}) {
  const esEntidad = tipo === 'deuda-entidad';
  // GAS.9d (ADR 183 D4): sin la tarjeta, el formulario dice dónde se agrega.
  const ofreceTarjeta = esEntidad && !sinTarjeta;
  const modoEdit  = deuda !== null;
  const frecSel   = modoEdit ? (deuda.frecuencia || 'Mensual') : 'Mensual';
  const frecOpts  = FRECUENCIAS
    .map(fr => `<option value="${_esc(fr)}"${fr === frecSel ? ' selected' : ''}>${_esc(fr)}</option>`)
    .join('');

  const vSaldo = modoEdit ? (deuda.saldoTotal ?? '') : '';
  const vCuota = modoEdit && deuda.cuotaMensual > 0 ? deuda.cuotaMensual : '';
  // GAS.14a (ADR 189 D1): la tasa se guarda en decimal y el campo es en porcentaje.
  const vTasa  = modoEdit && deuda.tasa != null && !(tipo === 'deuda-personal' && !(Number(deuda.tasa) > 0))
    ? Number((Number(deuda.tasa) * 100).toFixed(4)) : '';
  const vDia   = modoEdit ? (deuda.diaPago ?? '') : '';
  const vCupo  = modoEdit && deuda.cupoTotal != null ? deuda.cupoTotal : '';
  const vCorte = modoEdit && deuda.diaCorte ? deuda.diaCorte : '';
  const vManejo = modoEdit && deuda.cuotaManejo != null ? deuda.cuotaManejo : '';
  const vNota  = modoEdit ? _esc(deuda.nota ?? '') : '';
  const catSel = modoEdit ? deuda.categoria : null;

  // CAT.5 (ADR 259 D5): la natillera ya no se ofrece; la que ya la tiene la conserva.
  const catalogo  = !esEntidad
    ? CATEGORIAS_DEUDA_PERSONAL.filter(c => CATEGORIAS_DEUDA_PERSONAL_USUARIO.includes(c) || c === catSel)
    : ofreceTarjeta ? CATEGORIAS_DEUDA : CATEGORIAS_DEUDA.filter(c => c !== 'Tarjeta de crédito');
  const iconoCat  = esEntidad ? CATEGORIA_DEUDA_ICONO : CATEGORIA_DEUDA_PERSONAL_ICONO;
  const categoriaOtra = esEntidad ? 'Otra' : 'Otro';
  const chipsCategoria = catalogo.map(c => `
          <label class="chip-cat">
            <input type="radio" name="categoria" class="chip-cat__radio" value="${_esc(c)}"${c === catSel ? ' checked' : ''} required />
            <svg class="icon" aria-hidden="true"><use href="#${_esc(iconoCat[c])}"/></svg>
            <span class="chip-cat__label">${_esc(etiquetaCategoriaDeuda(c))}</span>
          </label>`).join('');
  // CAT.2d: con 'Otra' / 'Otro', el ícono del picker compartido. DEU.2: en
  // el teléfono es un opcional del papel (elegir el tipo ya avanza).
  const iconoOculto = !(modoEdit && deuda.categoria === categoriaOtra);
  const vIcono = modoEdit ? (deuda.icono ?? null) : null;
  const pickerIcono = `
        <div class="form-group" data-opcional="Ícono"${iconoOculto ? ' hidden' : ''} id="grupo-comp-icono">
          ${renderIconoPicker(ICONOS_CATEGORIA_PERSONALIZADA, { id: 'comp-icono', valorActual: vIcono, label: 'Ícono' })}
        </div>`;

  // D.14: solo al crear y con cuentas activas: el dinero de la deuda entró a una cuenta.
  const cuentasActivas = (S.cuentas ?? []).filter(c => c.activa !== false);
  const bloqueOrigen = (modoEdit || tarjeta || cuentasActivas.length === 0) ? '' : `
      <div data-opcional="Recibí este dinero">
      <div class="form-group">
        <label class="toggle-row">
          <span class="toggle">
            <input type="checkbox" id="comp-recibio-dinero" name="recibioDinero" />
            <span class="toggle__track" aria-hidden="true"></span>
          </span>
          <span class="toggle-row__text">
            <span class="toggle-row__label">Recibí este dinero en una cuenta</span>
            <span class="toggle-row__hint">Actívalo si esta deuda te dio dinero disponible ahora, por ejemplo un préstamo o un giro. Si es una tarjeta ya usada, una deuda vieja o el dinero fue directo a otra persona, déjalo desactivado.</span>
          </span>
        </label>
      </div>
      <div id="grupo-comp-cuenta-origen" hidden>
        ${renderSelectorCuenta(cuentasActivas, { label: '¿En qué cuenta entró el dinero?' })}
      </div>
      </div>`;
  const debitoHtml = renderBloqueDebitoAutomatico(cuentasActivas, {
    id:         'comp-debito',
    activo:     modoEdit && deuda.debitoAutomatico === true,
    selectedId: modoEdit ? (deuda.cuentaDebitoId ?? null) : null,
  });

  // "¿Con quién es?" (DeudaInicio del lienzo): solo cuando no se sabe.
  const logos = ['Bancolombia', 'Davivienda', 'BBVA Colombia', 'Banco de Bogotá']
    .map(id => resolverMarca(id)).filter(Boolean)
    .map(m => `<span class="deuda-con__logo">${tejaMarca(m)}</span>`).join('');
  const avatares = ['AM', 'L', 'R'].map(i => `<span class="deuda-con__avatar">${i}</span>`).join('');
  const conQuien = (modoEdit || conTipo) ? '' : `
      <div class="deuda-con" role="group" aria-label="Con quién es la deuda"
           data-pregunta="¿Con quién es?" data-pregunta-id="tipo" data-resumen="" data-sin-paso>
        <button type="button" class="deuda-con__op${esEntidad ? ' active' : ''}"
                data-action="comp-elegir-tipo" data-tipo="deuda-entidad" data-pregunta-avanza aria-pressed="${esEntidad}">
          <span class="deuda-con__ico" aria-hidden="true"><svg class="icon" aria-hidden="true"><use href="#c-edificio"/></svg></span>
          <span class="deuda-con__txt"><span class="deuda-con__t">Con un banco o entidad</span>
          <span class="deuda-con__s">Libre inversión, vivienda, vehículo, estudio, compras a cuotas</span>
          <span class="deuda-con__fila" aria-hidden="true">${logos}</span></span>
          <svg class="icon deuda-con__chev" aria-hidden="true"><use href="#i-chevron-right"/></svg>
        </button>
        <button type="button" class="deuda-con__op${esEntidad ? '' : ' active'}"
                data-action="comp-elegir-tipo" data-tipo="deuda-personal" data-pregunta-avanza aria-pressed="${!esEntidad}">
          <span class="deuda-con__ico" aria-hidden="true"><svg class="icon" aria-hidden="true"><use href="#i-personales"/></svg></span>
          <span class="deuda-con__txt"><span class="deuda-con__t">Con una persona</span>
          <span class="deuda-con__s">Familia, amigos, tu jefe, prestamista o la tienda que fía</span>
          <span class="deuda-con__fila" aria-hidden="true">${avatares}</span></span>
          <svg class="icon deuda-con__chev" aria-hidden="true"><use href="#i-chevron-right"/></svg>
        </button>
        ${sinTarjeta ? `<button type="button" class="deuda-con__tarjeta" data-action="tc-agregar"><svg class="icon" aria-hidden="true"><use href="#i-deudas"/></svg><span>¿Es una tarjeta de crédito? <b>Se agrega en Mis cuentas</b></span><svg class="icon" aria-hidden="true"><use href="#i-chevron-right"/></svg></button>` : ''}
      </div>`;

  // DEU.2 (ADR 208 D3): una de las dos ayudas que quedan.
  const saldo = `
      <div class="monto-hero" data-pregunta="${tarjeta ? '¿Cuánto debes hoy en ella?' : esEntidad ? '¿Cuánto debes hoy?' : '¿Cuánto le debes?'}" data-pregunta-id="saldo"
           data-resumen="" id="grupo-comp-saldo"
           ${tarjeta ? `data-atajos="${_esc(JSON.stringify([{ t: 'No debo nada', v: 0, cero: true }]))}"` : ''}
           data-ayuda="${tarjeta ? 'Lo que has usado y aún no pagas.' : esEntidad ? 'Lo que te falta, no lo que te prestaron.' : 'Lo que te falta, no lo que te prestó.'}" data-falta="Escribe cuánto debes hoy. Por ejemplo: 3.200.000">
        <label class="monto-hero__label" for="comp-saldo">¿Cuánto debes en total?</label>
        <div class="monto-hero__box">
          <span class="monto-hero__prefijo" aria-hidden="true">$</span>
          <input id="comp-saldo" name="saldoTotal" class="input input--big-amount" type="text" inputmode="numeric" data-miles placeholder="0" required aria-required="true"${tarjeta ? ' data-cero' : ''}
                 autocomplete="off" value="${miles(vSaldo)}" />
        </div>
        <span class="monto-hero__hint">COP</span>
      </div>`;

  // MCD.1e (ADR 210 D7): en la tarjeta, el cupo se pregunta primero (se
  // dibuja en el papel); fuera de ella, opcional y oculto.
  const cupoHtml = tarjeta ? `
      <div class="form-group" id="grupo-comp-cupo" data-pregunta="¿Cuál es el cupo de tu tarjeta?" data-pregunta-id="cupo" data-resumen=""
           data-ayuda="Lo que el banco te deja usar. Está en tu extracto o en la app." data-falta="Escribe el cupo de la tarjeta. Por ejemplo: 4.000.000">
        <label for="comp-cupo" class="label">Cupo aprobado de la tarjeta</label>
        <div class="input-group">
          <span class="input-prefix" aria-hidden="true">$</span>
          <input id="comp-cupo" name="cupoTotal" class="input input--has-prefix" type="text" inputmode="numeric" data-miles placeholder="0"
                 autocomplete="off" value="${miles(vCupo)}" required aria-required="true" />
        </div>
        <p class="form-hint">Con el cupo, Finko calcula tu disponible y habilita pagar con esta tarjeta desde Gastos.</p>
      </div>` : `
      <div class="form-group" id="grupo-comp-cupo" data-opcional="Cupo de la tarjeta"${catSel === 'Tarjeta de crédito' ? '' : ' hidden'}>
        <label for="comp-cupo" class="label">Cupo aprobado de la tarjeta <span class="form-optional">Opcional</span></label>
        <div class="input-group">
          <span class="input-prefix" aria-hidden="true">$</span>
          <input id="comp-cupo" name="cupoTotal" class="input input--has-prefix" type="text" inputmode="numeric" data-miles placeholder="0"
                 autocomplete="off" value="${miles(vCupo)}" />
        </div>
        <p class="form-hint">Con el cupo, Finko calcula tu disponible y habilita pagar con esta tarjeta desde Gastos.</p>
      </div>`;

  // ADR 370: lo que la tarjeta dice de sí misma en Mis cuentas. Las dos están
  // en el extracto; ninguna crea un gasto: ya vienen en el pago mínimo.
  const oculta = catSel === 'Tarjeta de crédito' || tarjeta ? '' : ' hidden';
  const extrasTarjeta = !esEntidad ? '' : `
      <div class="form-group" id="grupo-comp-corte" data-opcional="Fecha de corte" data-titulo-opcional="¿Qué día es el corte?" data-control="dia" data-solo-tarjeta${oculta}>
        <label for="comp-corte" class="label">Fecha de corte <span class="form-optional">Opcional</span></label>
        <input id="comp-corte" name="diaCorte" class="input" type="number" min="1" max="31" step="1" placeholder="Del 1 al 31" value="${vCorte}" />
        <p class="form-hint">El día en que cierra tu extracto. No es el día en que pagas.</p>
      </div>
      <div class="form-group" id="grupo-comp-manejo" data-opcional="Cuota de manejo" data-titulo-opcional="¿Cuánto te cobran de cuota de manejo?" data-solo-tarjeta
           data-atajos="${_esc(JSON.stringify([{ t: 'No me cobran', v: 0, cero: true }]))}"${oculta}>
        <label for="comp-manejo" class="label">Cuota de manejo al mes <span class="form-optional">Opcional</span></label>
        <div class="input-group">
          <span class="input-prefix" aria-hidden="true">$</span>
          <input id="comp-manejo" name="cuotaManejo" class="input input--has-prefix" type="text" inputmode="numeric" data-miles data-cero placeholder="0"
                 autocomplete="off" value="${vManejo === 0 ? '0' : miles(vManejo)}" />
        </div>
        <p class="form-hint">Está en tu extracto. Si no te la cobran, escribe 0.</p>
      </div>`;

  const nota = `
      <div class="form-group" data-opcional="Nota">
        <label for="comp-nota" class="label">Nota <span class="form-optional">Opcional</span></label>
        <input data-texto="nota" id="comp-nota" name="nota" class="input" type="text" maxlength="80"
               placeholder="Ej. Número de cuenta, referencia de pago"
               value="${vNota}" />
        <p class="form-hint">Se muestra junto a la deuda en el asistente de "Distribuir mi ingreso".</p>
      </div>`;
  const frecuencia = `
      <div class="form-group" id="grupo-comp-frecuencia" data-opcional="Frecuencia"${frecSel === 'Mensual' || frecSel === 'Única vez' ? ' hidden' : ''}>
        <label for="comp-frecuencia" class="label">Frecuencia de pago</label>
        <select id="comp-frecuencia" name="frecuencia" class="input" required aria-required="true">
          ${frecOpts}
        </select>
      </div>`;
  const debito = debitoHtml ? `<div data-opcional="Pago automático" data-titulo-opcional="¿Se descuenta solo de tu cuenta?">${debitoHtml}</div>` : '';
  const pie = `
      <div class="modal__footer modal__footer--principal">
        <button type="button" class="btn btn-ghost" data-action="modal-close">Cancelar</button>
        ${tarjeta ? '<p class="deuda-tarjeta-nota"><svg class="icon" aria-hidden="true"><use href="#i-deudas"/></svg>Al pagar con ella, lo que debes sale solo en Deudas.</p>' : ''}
        <button type="submit" class="btn btn-primary"><svg class="icon" aria-hidden="true"><use href="#i-check-circle"/></svg>${modoEdit ? 'Actualizar deuda' : tarjeta ? 'Guardar tarjeta' : 'Guardar deuda'}</button>
      </div>`;

  if (esEntidad) {
    // El nombre sale de lo elegido; al editar, se conserva el que tenía hasta
    // cambiar el crédito o la entidad.
    const marcaGuardada = modoEdit ? resolverMarca(deuda.descripcion) : null;
    const entidadGuardada = marcaGuardada && ENTIDADES_DEUDA.some(([id]) => id === marcaGuardada.id) ? marcaGuardada.id : null;
    const otraGuardada = modoEdit && !entidadGuardada;
    const vDesc = modoEdit ? (deuda.descripcion ?? '') : '';
    const auto = !modoEdit || vDesc === nombreDeudaEntidad(deuda.categoria, entidadGuardada ?? '');
    const opcionesEntidad = ENTIDADES_DEUDA.map(([id, corto]) => {
      const m = resolverMarca(id);
      return `
          <label class="deuda-entidad__op">
            <input type="radio" class="deuda-entidad__radio" name="entidad" value="${_esc(id)}"${id === entidadGuardada ? ' checked' : ''} required />
            <span class="deuda-entidad__teja" aria-hidden="true">${m ? tejaMarca(m) : ''}</span>
            <span class="deuda-entidad__n">${_esc(corto)}</span>
          </label>`;
    }).join('');
    const tasaHint = 'La encuentras en tu extracto, contrato o la app del banco. ¿No conoces tu tasa? Puedes continuar sin este dato, pero te recomendamos consultarla con tu banco o entidad financiera para obtener recomendaciones más precisas sobre tus deudas.';
    const preguntaDia = tarjeta ? '¿Qué día pagas la tarjeta?' : '¿Qué día pagas la cuota?';
    // DEU.2 (ADR 208 D3): cada dato es una pregunta. La entidad lleva "Otra"
    // como su teja número doce: elegirla pregunta cuál, y se escribe en el
    // papel. Después, qué crédito es (con la salida a Mis cuentas), cuánto
    // debes, la cuota y su día.
    return `
    <form id="form-compromiso" novalidate
          data-preguntas="${modoEdit ? 'Tu deuda' : 'Nueva deuda'}" data-resumen-titulo="Así queda tu ${tarjeta ? 'tarjeta' : 'deuda'}"
          data-preguntas-inicio="${modoEdit ? 'resumen' : tarjeta ? 'cupo' : ''}" data-papel
          data-factura-tipo="Deuda" data-resumen-opcionales="Tasa de interés|Fecha de corte|Cuota de manejo|Cuotas que faltan|Cupo de la tarjeta|Frecuencia|Pago automático|Recibí este dinero|Nota|Ícono">
      <input type="hidden" name="tipo" value="${_esc(tipo)}" />
      <input type="hidden" id="comp-descripcion" name="descripcion" value="${_esc(vDesc)}"${auto ? ' data-auto' : ''} />
      ${_htmlPapelDeuda(true, { tarjeta })}
      ${conQuien}

      <div class="deuda-credito" data-pregunta="¿Con qué entidad es?" data-pregunta-id="entidad" data-resumen="" data-falta="Elige la entidad.">
        <h4 class="deuda-paso__k deuda-k-escritorio" id="comp-entidad-label">¿Con qué entidad es?</h4>
        <div class="deuda-entidad" role="radiogroup" aria-labelledby="comp-entidad-label" data-tejas=".deuda-entidad__n">
          ${opcionesEntidad}
          <label class="deuda-entidad__op deuda-entidad__op--otra">
            <input type="radio" class="deuda-entidad__radio" name="entidad" value="otra" id="comp-entidad-otra-radio"${otraGuardada ? ' checked' : ''} required />
            <span class="deuda-entidad__teja deuda-entidad__teja--otra" aria-hidden="true"><svg class="icon" aria-hidden="true"><use href="#i-plus"/></svg></span>
            <span class="deuda-entidad__n">Otra</span>
          </label>
        </div>
        <p class="deuda-entidad__pista">En «Otra»: cooperativas, almacenes, apps y fondos.</p>
      </div>

      <div class="deuda-otra" id="grupo-comp-entidad-otra" data-pregunta="¿Cuál entidad?" data-pregunta-id="otra" data-papel-escribe data-letras${_sugiereEntidades()}
           data-resumen="" data-falta="Escribe el nombre de la entidad."${otraGuardada ? '' : ' hidden'}>
        <label for="comp-entidad-otra" class="deuda-escribe__k">¿Cuál entidad?</label>
        <input data-texto="entidad" id="comp-entidad-otra" name="entidadOtra" class="input deuda-escribe__in" type="text" autocomplete="off" autocapitalize="words" enterkeyhint="next"
               placeholder="Cooperativa, almacén o app" value="${otraGuardada ? _esc(vDesc) : ''}"${otraGuardada ? ' required' : ''} />
      </div>

      <div class="deuda-tipo" data-pregunta="¿Qué crédito es?" data-pregunta-id="credito" data-resumen="" data-falta="Elige qué crédito es.">
        <h4 class="deuda-paso__k deuda-k-escritorio" id="comp-categoria-label">¿Qué crédito es?</h4>
        <div class="deuda-chips deuda-tejas" role="radiogroup" aria-labelledby="comp-categoria-label">
          ${chipsCategoria}
        </div>
        ${sinTarjeta ? '<p class="deuda-sin-tarjeta"><svg class="icon" aria-hidden="true"><use href="#i-deudas"/></svg><span>¿Es una tarjeta de crédito? <button type="button" class="link" data-action="tc-agregar">Agrégala en Mis cuentas</button></span></p>' : ''}
      </div>
      ${pickerIcono}

      ${tarjeta ? cupoHtml : ''}
      ${saldo}

${tarjeta ? '' : cupoHtml}

      <div class="deuda-cuota" id="grupo-comp-cuota" data-pregunta="${tarjeta ? '¿Cuánto es el pago mínimo?' : '¿Cuánto pagas cada mes?'}" data-pregunta-id="cuota"
           data-resumen="" data-falta="${tarjeta ? 'Escribe el pago mínimo. Está en tu extracto. Por ejemplo: 120.000' : 'Escribe la cuota de cada mes. Por ejemplo: 400.000'}">
        <label class="deuda-monto" for="comp-cuota">
          <span class="deuda-monto__k">${tarjeta ? 'Pago mínimo' : 'Cuota de cada mes'}</span>
          <span class="deuda-monto__caja"><span class="deuda-monto__signo" aria-hidden="true">$</span>
          <input id="comp-cuota" name="cuotaMensual" class="deuda-monto__in" type="text" inputmode="numeric" data-miles placeholder="0" required aria-required="true"
                 autocomplete="off" value="${miles(vCuota)}" /></span>
        </label>
      </div>

      <div class="deuda-dia" id="grupo-comp-dia" data-pregunta="${preguntaDia}" data-pregunta-id="dia" data-control="dia"
           data-resumen="" data-falta="Elige el día en que pagas ${tarjeta ? 'la tarjeta' : 'la cuota'}.">
        <label for="comp-dia" class="deuda-paso__k deuda-k-escritorio">${preguntaDia}</label>
        <input id="comp-dia" name="diaPago" class="input" type="number" min="1" max="31" step="1" placeholder="Del 1 al 31" required aria-required="true" value="${vDia}" />
      </div>

      ${frecuencia}

      <div class="form-group" id="grupo-comp-tasa" data-opcional="Tasa de interés" data-papel-sugerida data-resumen-sufijo=" % E.A." data-ayuda-tino="comp-tasa-ayuda">
        <label for="comp-tasa" class="label">Tasa de interés anual (% E.A.) <span class="form-optional">Opcional</span></label>
        <input id="comp-tasa" name="tasa" class="input" type="number" min="0" max="200" step="0.01" placeholder="28.5"
               data-teclado="porcentaje" data-teclado-unidad="EA" data-teclado-max="3"
               aria-describedby="comp-tasa-hint" autocomplete="off" value="${vTasa}" />
        <input type="hidden" name="tasaUnidad" value="EA" />
        <p id="comp-tasa-hint" class="form-hint">Está en tu extracto o en la app del banco.
          <button type="button" class="ayuda-tino__btn" data-mini-ayuda="comp-tasa-ayuda" aria-label="¿Dónde encuentro la tasa?"><svg class="icon" aria-hidden="true"><use href="#i-info"/></svg></button></p>
        <p class="aviso-ambar" id="comp-tasa-aviso" role="status" hidden></p>
        <div class="aviso-ambar aviso-tasa-baja" id="comp-tasa-baja" role="group" aria-labelledby="comp-tasa-baja-t" hidden>
          <p class="aviso-tasa-baja__t" id="comp-tasa-baja-t" role="status"></p>
          <div class="aviso-tasa-baja__b">
            <button type="button" class="btn btn-secondary" data-tasa-baja="usar"></button>
            <button type="button" class="btn btn-ghost" data-tasa-baja="dejar"></button>
          </div>
        </div>
      </div>

      <div class="form-group" data-opcional="Cuotas que faltan" data-resumen-sufijo=" cuotas" data-ayuda-tino="comp-cuotas-ayuda"${tarjeta ? ' hidden' : ''}>
        <label for="comp-cuotas-restantes" class="label">¿Cuántas cuotas te faltan? <span class="form-optional">Opcional</span></label>
        <input id="comp-cuotas-restantes" name="cuotasRestantes" class="input" type="number" min="1" max="600" step="1" inputmode="numeric"
               data-teclado="entero" data-teclado-unidad="cuotas" data-teclado-max="3"
               placeholder="Ej. 24" autocomplete="off" value="${modoEdit && deuda.cuotasRestantes ? _esc(deuda.cuotasRestantes) : ''}" />
        <p class="form-hint">Está en tu extracto o en la app del banco. Si no lo sabes, déjalo en blanco.</p>
      </div>

      ${extrasTarjeta}
      ${nota}
      ${bloqueOrigen}
      ${debito}
      ${pie}
      ${htmlMiniHoja({
        id: 'comp-tasa-ayuda',
        titulo: '¿Dónde está la tasa?',
        cuerpo: `<div class="ayuda-tino"><p class="ayuda-tino__txt">${_esc(tasaHint)}</p></div>`,
        tino: true,
        pie: '<button type="button" class="btn btn-primary" data-mini-cerrar>Entendido</button>',
      })}
      ${htmlAyudaTino({
        id: 'comp-cuotas-ayuda',
        titulo: 'Cuotas que faltan',
        texto: 'Las cuotas que te quedan por pagar de este crédito. Está en tu extracto o en la app del banco. Si no lo sabes, déjalo en blanco.',
      })}
    </form>`;
  }

  // ── Con una persona ──
  const vNombre = modoEdit ? _esc(deuda.descripcion ?? '') : '';
  const forma = modoEdit ? formaPagoDeDeuda(deuda) : null;
  const vFechaUnica = forma === 'fecha' ? _esc(deuda.fechaInicio) : '';
  const vPrestamo = modoEdit ? _esc(deuda.fechaPrestamo ?? String(deuda.fechaCreacion ?? '').slice(0, 10)) : hoy();
  const cobra = modoEdit && Number(deuda.tasa) > 0;
  // DEU.1c (ADR 207 D10): el débito automático es de los bancos. Solo se
  // queda en una deuda guardada que ya lo tiene, para poder apagarlo.
  const debitoPersona = modoEdit && deuda.debitoAutomatico === true ? debito : '';
  // DEU.2 (ADR 208 D6): las tres formas de pagar, una por renglón con su
  // ícono; elegir una pregunta lo que pide (la cuota y su día, o la fecha).
  const opcionForma = (valor, texto, icono) => `
          <label class="deuda-forma">
            <input type="radio" class="deuda-forma__radio" name="formaPago" value="${valor}"${forma === valor ? ' checked' : ''} required />
            <span class="deuda-forma__ico" aria-hidden="true"><svg class="icon" aria-hidden="true"><use href="#${icono}"/></svg></span>
            <span class="deuda-forma__t">${texto}</span>
            <svg class="icon deuda-forma__chev" aria-hidden="true"><use href="#i-chevron-right"/></svg>
          </label>`;
  return `
    <form id="form-compromiso" novalidate
          data-preguntas="${modoEdit ? 'Tu deuda' : 'Nueva deuda'}" data-resumen-titulo="Así queda tu deuda"
          data-preguntas-inicio="${modoEdit ? 'resumen' : ''}" data-papel
          data-factura-tipo="Deuda personal" data-resumen-opcionales="Te prestó el|Te cobra interés|Para pagar|Frecuencia|Pago automático|Recibí este dinero|Nota|Ícono">
      <input type="hidden" name="tipo" value="${_esc(tipo)}" />
      ${_htmlPapelDeuda(false)}
      <p class="deuda-direccion"><svg class="icon" aria-hidden="true"><use href="#i-sale"/></svg>Tú le debes a esta persona</p>
      ${conQuien}

      <div class="deuda-quien" id="grupo-comp-nombre" data-pregunta="¿A quién le debes?" data-pregunta-id="nombre" data-papel-escribe data-letras${_sugierePersonas()}
           data-resumen="" data-falta="Escribe el nombre de quien te prestó.">
        <label for="comp-descripcion" class="deuda-escribe__k">¿A quién le debes?</label>
        <input data-texto="persona" id="comp-descripcion" name="descripcion" class="input deuda-escribe__in" type="text" placeholder="Ej. Mamá, Juan Pérez"
               required aria-required="true" autocomplete="off" autocapitalize="words" enterkeyhint="next" value="${vNombre}" />
      </div>${modoEdit ? '' : `
      ${htmlPuente({
    lugar: 'personales', pregunta: '¿Es al revés y te debe a ti?', destino: 'Anótalo en Me deben',
    accion: 'prestamo-desde-deuda', clase: 'deuda-puente',
  })}`}

      <div class="deuda-relacion" data-pregunta="¿Quién es para ti?" data-pregunta-id="relacion" data-resumen="" data-falta="Elige quién es para ti.">
        <h4 class="deuda-paso__k deuda-k-escritorio" id="comp-categoria-label">¿Quién es para ti?</h4>
        <div class="deuda-chips deuda-tejas deuda-tejas--quien" role="radiogroup" aria-labelledby="comp-categoria-label">
          ${chipsCategoria}
        </div>
      </div>
      ${pickerIcono}

      ${saldo}

      <div class="deuda-como" data-pregunta="¿Cómo le vas a pagar?" data-pregunta-id="como" data-resumen="" data-falta="Elige cómo le vas a pagar.">
        <input type="hidden" id="comp-fecha-inicio" name="fechaInicio" value="${vFechaUnica}" />
        <h4 class="deuda-paso__k deuda-k-escritorio" id="comp-como-label">¿Cómo le vas a pagar?</h4>
        <div class="deuda-formas" role="radiogroup" aria-labelledby="comp-como-label">${opcionForma('cuota', 'Una cuota cada mes', 'i-recurring')}${opcionForma('fecha', 'Todo en una fecha', 'i-agenda')}${opcionForma('cuando', 'Cuando pueda', 'i-clock')}
        </div>
      </div>

      <div class="deuda-cuota" id="grupo-comp-cuota" data-pregunta="¿Cuánto le pagas cada mes?" data-pregunta-id="cuota"
           data-resumen="" data-falta="Escribe cuánto le pagas cada mes."${forma === 'cuota' ? '' : ' hidden'}>
        <label class="deuda-monto" for="comp-cuota">
          <span class="deuda-monto__k">Cuota de cada mes</span>
          <span class="deuda-monto__caja"><span class="deuda-monto__signo" aria-hidden="true">$</span>
          <input id="comp-cuota" name="cuotaMensual" class="deuda-monto__in" type="text" inputmode="numeric" data-miles placeholder="0"
                 autocomplete="off" value="${forma === 'cuota' ? miles(vCuota) : ''}" /></span>
        </label>
      </div>

      <div class="deuda-dia" id="grupo-comp-dia" data-pregunta="¿Qué día le pagas?" data-pregunta-id="dia" data-control="dia"
           data-resumen="" data-falta="Elige el día en que le pagas."${forma === 'cuota' ? '' : ' hidden'}>
        <label for="comp-dia" class="deuda-paso__k deuda-k-escritorio">¿Qué día le pagas?</label>
        <input id="comp-dia" name="diaPago" class="input" type="number" min="1" max="31" step="1" placeholder="Del 1 al 31" value="${forma === 'cuota' ? _esc(vDia) : ''}" />
      </div>

      <div class="deuda-fecha" id="grupo-comp-fecha" data-pregunta="¿Qué día le pagas todo?" data-pregunta-id="fecha" data-elige
           data-resumen="" data-falta="Elige el día en que le pagas todo."${forma === 'fecha' ? '' : ' hidden'}>
        <h4 class="deuda-paso__k deuda-k-escritorio">¿Qué día le pagas todo?</h4>
        <input type="hidden" id="comp-fecha-unica" value="${vFechaUnica}" />
        ${htmlCalendario({ id: 'comp-calendario' })}
      </div>

      ${frecuencia}

      <div class="form-group" data-opcional="Te prestó el" data-resumen-fila>
        <span hidden data-resumen-valor id="comp-prestamo-resumen"></span>
        <label for="comp-fecha-prestamo" class="label">¿Cuándo te prestó?</label>
        <input id="comp-fecha-prestamo" name="fechaPrestamo" class="input" type="date" value="${vPrestamo}" max="${hoy()}" />
      </div>

      <div class="form-group" id="grupo-comp-tasa" data-opcional="Te cobra interés">
        <span hidden data-resumen-valor id="comp-interes-resumen"></span>
        <label class="toggle-row">
          <span class="toggle">
            <input type="checkbox" id="comp-cobra-interes" name="cobraInteres"${cobra ? ' checked' : ''} />
            <span class="toggle__track" aria-hidden="true"></span>
          </span>
          <span class="toggle-row__text">
            <span class="toggle-row__label">Te cobra interés</span>
            <span class="toggle-row__hint" id="comp-cobra-interes-ayuda" hidden>Los prestamistas particulares suelen cobrar entre 5 % y 20 % al mes.</span>
          </span>
        </label>
        <div class="form-group" id="grupo-comp-tasa-valor"${cobra ? '' : ' hidden'}>
          <label for="comp-tasa" class="label">Tasa de interés mensual (%)</label>
          <input id="comp-tasa" name="tasa" class="input" type="number" min="0" max="100" step="0.01" placeholder="10"
                 data-teclado="porcentaje" data-teclado-unidad="mensual" data-teclado-max="3"
                 autocomplete="off" value="${cobra ? vTasa : ''}" />
          <input type="hidden" name="tasaUnidad" value="mensual" />
          <p class="kp-cifra__equivale" id="comp-tasa-equivale" hidden></p>
          <p class="aviso-ambar" id="comp-tasa-aviso" role="status" hidden></p>
        </div>
      </div>

      ${htmlCamposPago('comp', deuda?.datosPago ?? null)}
      ${bloqueOrigen}
      ${debitoPersona}
      ${nota}
      ${pie}
    </form>`;
}
