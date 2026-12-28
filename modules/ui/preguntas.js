/**
 * preguntas.js - crear algo nuevo: una pregunta por pantalla y un resumen
 * (ADR 142 D5, FORM.2e). El armazón de los formularios de "crear" en el
 * teléfono; precedente: el asistente paginado de Distribuir (ADR 018).
 *
 * El formulario de siempre lo pide con atributos, sin otro HTML:
 *
 * - `form[data-preguntas="Nueva deuda"]`: el nombre que dice el progreso.
 *   `data-resumen-titulo="Así queda tu deuda"`; `data-preguntas-inicio=
 *   "resumen"` abre en el resumen (editar); `"pendiente"` (DIC.3, ADR 243),
 *   en la primera pregunta sin respuesta o, si no falta ninguna, en el resumen.
 * - `[data-pregunta="¿Cuánto debes hoy?"]` sobre cada bloque obligatorio, en
 *   el orden del DOM, con `data-ayuda` (una línea), `data-falta` (qué decir
 *   si se sigue sin responder) y `data-resumen` (su rótulo en el resumen).
 *   Un bloque `hidden` no se pregunta.
 * - `[data-opcional="Tasa de interés"]`: no se pregunta. En el resumen es
 *   una fila si ya tiene valor, o una ficha de "Agrega si quieres" que lo
 *   abre como pregunta suelta.
 * - `[data-pregunta-avanza]` dentro de un bloque: tocarlo responde y sigue,
 *   aunque el dominio vuelva a pintar el formulario (el tipo de deuda).
 * - `data-control="dia"` en el bloque de un día del mes: 31 botones y
 *   "Último día del mes" que escriben el campo de siempre.
 * - `data-cifra` en el bloque del dinero (GF.1, ADR 167 D1): se ve como el
 *   monto de Registrar gasto (`gastos/telefono.js`). La pregunta va al
 *   centro sobre la cifra grande, debajo su lectura en palabras y abajo el
 *   teclado de Finko, sin la salida al del teléfono (ADR 156 D4). Lo que
 *   falta se dice en la lectura, en rojo.
 *
 *
 * Pasos con nombre (GF.2, ADR 177 D1), opciones que solo pide quien las usa:
 *
 * - `data-pasos="Monto|Qué es|Cuándo|Revisar"` en el formulario: en lugar de
 *   la barra y "2 de 4", los pasos rotulados (`.etapas`). El último es el
 *   resumen. Cada bloque dice el suyo con `data-paso`; varios bloques pueden
 *   ser del mismo paso (la empresa es una pantalla de "Qué es"). Desde el
 *   resumen, una pregunta lleva a las demás de su paso antes de volver.
 * - `[data-contexto]` (oculto) dentro de un bloque: lo ya respondido, que va
 *   sobre el título ("Pagas $85.000"). El dominio lo mantiene al día; un
 *   botón `[data-preguntas-volver]` dentro vuelve a la pregunta anterior.
 * - `data-saltar="Sin empresa"`: la pregunta es opcional (lleva la pastilla)
 *   y el pie suma ese botón, que la deja sin respuesta y sigue.
 * - `data-seguir="Usar esta categoría"`: lo que dice el botón de seguir.
 * - `[data-avanza]` en una opción de un bloque `data-no-avanza`: esa sí
 *   avanza al tocarla ("Crear categoría").
 * - Un `data-control="dia"` puede ir dentro de un bloque; si el bloque es
 *   `data-no-avanza`, tocar un día no avanza.
 * - En el resumen: `data-resumen-orden` ordena las filas (las que no lo
 *   tienen van después); `[data-resumen-parte="Cada cuánto"]` parte un
 *   bloque en filas; `data-resumen=""` no tiene fila (la dice otra);
 *   `[data-resumen-icono]` (oculto) es el ícono de la fila;
 *   `[data-resumen-aviso]` se repite como aviso bajo las filas; y
 *   `data-resumen-agregar` en el formulario es la línea de "Agrega si quieres".
 * - El resumen es una factura (FAC.1, ADR 180, `ui/factura.js`): el sello, el
 *   título (`data-factura-titulo` del formulario o, si no, su nombre), la
 *   cifra principal con "COP" y su rótulo (el bloque `data-cifra` o, si no,
 *   el primer bloque de dinero respondido; su fila no se repite), las filas
 *   con su ícono de contorno, la nota aparte y un código de barras.
 * - GAS.10f (ADR 185 D7), para quien lo pide: `data-resumen-opcionales=
 *   "Débito automático|Para pagar|Nota"` en el formulario pone lo opcional
 *   en la factura, en ese orden, tras un filete, en lugar de "Agrega si
 *   quieres": una línea con "+ Agregar", su valor o, si es un interruptor,
 *   el interruptor. `[data-resumen-sub]` es lo que va al lado del valor
 *   ("Netflix  Streaming"); `data-resumen-orden` en una parte la ordena.
 *
 * - DEU.1 (ADR 207): `data-resumen-hint` en un opcional de la línea es su
 *   ayuda en un renglón bajo el rótulo ("Hace más preciso tu plan");
 *   `data-resumen-fila` en un opcional con valor lo pone con las filas.
 *
 * GAS.15b (ADR 191), para quien lo pide:
 *
 * - `data-pasos-elegido` en el formulario: los pasos ya hechos dicen lo
 *   elegido ("Davivienda", "$6.000.000") y se tocan para volver a ellos. Lo
 *   dice el `[data-etapa-valor]` del primer bloque del paso o, si no, su
 *   respuesta.
 * - `data-titulo-oculto` en un bloque: la pantalla no lleva título grande;
 *   sus rótulos van adentro ("Tipo de crédito", "Entidad"). El título queda
 *   para el lector de pantalla.
 * - `data-sin-teclado` en un bloque con dinero: sin el teclado de Finko (la
 *   cuota con su día en la misma pantalla usa el del teléfono).
 * - `[data-factura-quien]` (oculto) en el formulario: la cabecera de la
 *   factura (la teja, el nombre y lo que es), con la cifra a la derecha, en
 *   lugar del título.
 *
 * DEU.2 (ADR 208), papel y teclado, para quien lo pide con `data-papel` en
 * el formulario y un `[data-papel-hoja]` (oculto) adentro:
 *
 * - El papel va siempre arriba y el teclado de Finko abajo: la pregunta de
 *   ahora y su control. No hay pasos, "Siguiente" ni resumen aparte: elegir
 *   lleva a lo que falta y, con todo respondido, el papel ya es el resumen y
 *   abajo queda el botón de guardar.
 * - El renglón de ahora va en frambuesa: los `[data-papel-de="saldo"]` del
 *   papel (uno o varios ids) se marcan cuando esa es la pregunta. Tocar un
 *   renglón (`data-preguntas-ir`) vuelve a su control con el valor puesto.
 * - `data-papel-escribe` en un bloque de texto: va al `[data-papel-ranura]`
 *   de su id y se escribe en el papel, con el teclado del teléfono; el
 *   renglón `[data-papel-cede]` de ese id se esconde mientras tanto.
 * - `[data-papel-caret-de]`: lo que se escribe abajo lleva el cursor arriba.
 * - `[data-papel-extra]`: con todo respondido, lo opcional con valor como
 *   filas y lo demás bajo "Agrega si quieres" (`data-papel-sugerida`: con la
 *   estrella girasol), en el orden de `data-resumen-opcionales`.
 * - Un control que elige fuera del motor (el calendario) avisa con el evento
 *   `preguntas:elegido`.
 * - AHO.1d (ADR 212 D7): `data-papel-mas-sub="La cuenta y el bolsillo"` en
 *   un opcional es su línea de debajo en "Agrega si quieres", y
 *   `data-papel-mas="Dónde lo guardas"`, lo que dice ahí si no es su rótulo
 *   de fila ("Guardado en").
 *
 * GAS.20a (ADR 209), el papel crece con lo que respondes:
 *
 * - Un renglón `[data-papel-de]` se ve si es el de ahora o si alguna de sus
 *   preguntas ya tiene respuesta. Los que faltan no se ven: su
 *   `data-papel-falta` ("la categoría") va a una sola línea al final ("Falta
 *   la categoría y el máximo"). Una parte del papel sin renglones a la vista
 *   se esconde, y los cortes solo van entre partes que se ven.
 * - GAS.20c: `data-papel-resumen` en un renglón que ya viene puesto ("Sale
 *   de", "Fecha"): no se ve mientras se responde lo demás; sí al final.
 * - GAS.20c (ADR 209 D5): `data-atajos='[{"t":"La cuota","v":410000}]'` en
 *   un bloque de dinero pone esas fichas sobre el teclado de Finko; tocar
 *   una escribe su cifra (no sigue: se confirma con "Listo"). El dominio
 *   puede cambiarlas: se leen cada vez que la pregunta se muestra.
 * - MCD.1c (ADR 210 D3): `data-seguir-guarda="Guardar efectivo"` en la
 *   última pregunta pone ese texto en su botón y guarda al confirmarla, sin
 *   pasar por el papel completo (el efectivo tiene una sola pregunta).
 * - MCD.1d (ADR 210 D3): `data-opcional-abre="cuota cuotaDia"` en un
 *   opcional: su ficha de "Agrega si quieres" prende el interruptor del
 *   opcional (el dominio muestra esas preguntas) y las recorre en fila hasta
 *   volver al papel. `data-saltar-quita="#interruptor"` en una pregunta: su
 *   botón de saltar apaga ese interruptor y vuelve al papel.
 * - AHO.4f (ADR 216 D3): el evento `preguntas:medir` en el formulario
 *   vuelve a medir si el papel cabe (el dominio agrandó la pregunta).
 * - AHO.4a (ADR 216): `data-papel-viva="metas"` en el formulario es la
 *   tarjeta viva de Ahorro, otra piel del mismo papel. Si no cabe, primero
 *   se compacta (`form-papel--compacta`) y después se recoge; su tira lleva
 *   arriba `[data-papel-tira-k]` ("Aportas"). La teja de la tira conserva su
 *   recorte (ids con `-tira`). El botón de `data-seguir-guarda` se rotula de
 *   nuevo con cada cambio (`data-seguir-icono`, `data-seguir-apagado`) y,
 *   antes de seguir, el evento cancelable `preguntas:seguir` deja al dominio
 *   hacer otra cosa.
 * - AHO.4b (ADR 216): `textarea[data-enter-sigue]` es una línea que baja
 *   de renglón (un nombre largo): sin saltos y Enter sigue.
 * - AHO.4b (ADR 216): en la tarjeta viva, lo que se escribe en ella lleva
 *   abajo su pregunta y su ayuda, y "Agrega si quieres"
 *   (`[data-papel-extra]`) puede ir en la bandeja, fuera de la tarjeta.
 * - AHO.4d (ADR 216): una ficha con `"cero": true` vale $0 ("Nada
 *   todavía"); sin esa marca, las fichas en cero no se ponen. Si el campo
 *   es obligatorio, `data-cero` en él acepta $0 como respuesta (ADR 340). Lo que lleva
 *   `data-tras-pie` (hijo del formulario) va debajo del botón de guardar
 *   ("Desactivar fondo").
 * - AHO.4h (ADR 216 D15): `input[data-teclado="decimal"]` (una tasa) o
 *   `"entero"` (meses) también lleva el teclado de Finko, con la coma o sin
 *   "000"; `data-teclado-max` dice cuántas cifras enteras caben. Lo escrito
 *   queda tal cual ("10,2"). `data-papel-en-tarjeta` en un opcional: con
 *   valor lo dice la tarjeta (sus fichas) y no va en las filas; sin valor,
 *   sigue en "Agrega si quieres".
 * - GUA.1 (ADR 217 D2): un opcional puede tener sus propias preguntas, una
 *   por pantalla ("¿Dónde lo guardas?": la cuenta, saldo o separado, el
 *   espacio y el nombre). `data-sigue-a="guardadoLugar"` en un bloque lleva
 *   ahí al seguir, si se ve (el dominio lo pone según lo respondido); los
 *   pasos sin fila propia llevan `data-resumen=""`. `data-opcional-elige`:
 *   el opcional se responde eligiendo (sin "Listo"). `data-saltar` también
 *   vale en un opcional ("Omitir"), y lo deja vacío. `[data-papel-sub]` en
 *   un opcional con valor son los renglones de debajo de su fila.
 * - Si el papel no cabe sobre el control (un control alto, una pantalla
 *   baja), se recoge en una tira: la teja (`[data-papel-tira-teja]`), la
 *   cifra (`[data-papel-cifra]`, con `.papel__monto`) o lo primero respondido
 *   (`[data-papel-tira-t]`) o, sin nada, `data-papel-vacio` del formulario, y
 *   lo que falta. Tocarla abre el papel; abajo queda "Sigues en" con su
 *   pregunta y un botón que la vuelve a recoger. Con la tira, se desliza la
 *   bandeja (el teclado), con un desvanecido abajo.
 *
 * GUI.1 (ADR 219 D1 y D2), la bandeja dice dónde estás: en el papel, sobre
 * la pregunta, "Anterior", "N de M" y sus segmentos (cuentan las preguntas
 * obligatorias que aplican); lo opcional dice "Opcional · vuelve al resumen",
 * una corrección desde el papel completo "Corrigiendo · vuelve al resumen" y
 * el papel completo "Todo listo", con su título. Lo que se escribe sigue con
 * "Siguiente"; "Listo" queda para lo que vuelve al papel completo.
 * `data-sin-paso` en un bloque (la puerta "¿Con quién es?"): no cuenta.
 * GUI.2 (ADR 219 D3): con el teclado de números a la vista, el mismo botón
 * de seguir pasa a ser su cuarta columna y el pie se va (`data-pie-vacio`);
 * sin escribir se ve gris, salvo en lo opcional (`data-vacio-sigue`).
 * Guardar (`data-seguir-guarda`) sigue siendo el botón ancho del pie.
 * GUI.7 (ADR 219 D9): `data-ayuda-tino="id"` en un bloque pone, en el papel,
 * una ⓘ junto a la pregunta que abre la mini-hoja `#id` de Tino
 * (`data-mini-ayuda`).
 * GUI.3 (ADR 219 D4): `data-letras` en un bloque de nombre que el flujo abre
 * solo: el teclado de letras de Finko, uno por formulario en la bandeja
 * (`[data-kl-zona]`, antes del pie), se une al campo de la pregunta de ahora;
 * su pregunta se ve en la bandeja aunque se escriba en el papel y "Siguiente"
 * va al final de su cuarta fila.
 *
 * Con pasos con nombre, elegir es seguir (GF.3, ADR 178): tocar una opción,
 * un día o una opción del desplegable de Finko lleva a la pantalla siguiente
 * cuando la pantalla queda respondida (en "¿Cuándo lo pagas?", cada cuánto
 * espera al día; con el día ya puesto, sigue). La opción elegida se ve un
 * instante antes de pasar, y cada pantalla entra con un fundido corto. Una
 * pantalla de elegir no lleva botón de seguir, tampoco desde el resumen
 * (Atrás vuelve sin cambiar nada); "Sin empresa" sí queda en el pie. Lo que
 * se escribe (el monto, la categoría nueva) conserva su botón.
 *
 * Elegir avanza al tocar; escribir lleva "Siguiente" a la vista. Atrás vuelve
 * a la pregunta anterior con la respuesta puesta. En el resumen, cada fila
 * vuelve a su pregunta y "Listo" regresa; el botón de guardar del formulario
 * va ahí. Un error al guardar lleva a la pregunta de su campo.
 */

import { esc as _esc, f } from '../infra/utils.js';
import { desdeMiles, miles } from '../infra/miles.js';
import { mostrarErroresForm } from '../infra/form-errors.js';
import { marcarCambios } from './hojas.js';
import { htmlTecladoFinko, montarTecladoFinko, recogerBandeja, ubicarAccion, UNIDADES_TASA, UNIDADES_CANTIDAD } from './teclado-finko.js';
import { htmlTecladoLetras, montarTecladoLetras } from './teclado-letras.js';
import { vigilarToques } from './toque.js';
import { vigilarTejas, medirTejas } from './tejas.js';
import { ajustarCifra } from '../infra/cifra-que-cabe.js';
import { htmlFacturaSello, htmlFacturaBarras } from './factura.js';
import { paraQueSirve } from '../core/constants.js';

/**
 * El ícono de contorno de una fila de la factura sin ícono propio, por lo
 * que dice su rótulo (FAC.1, ADR 180 D4). Sin pista, un documento.
 * @param {string} rotulo
 * @returns {string} id del símbolo del sprite.
 */
export function simboloDeFilaFactura(rotulo) {
  const r = String(rotulo ?? '').toLowerCase();
  if (/nota/.test(r)) return 'i-nota';
  if (/d[eé]bito|se cobra|autom[aá]tico/.test(r)) return 'i-bolt';
  // DEU.1 (ADR 207 D10): la llave con la que se le paga a alguien.
  if (/para pagar/.test(r)) return 'i-key';
  if (/cada cu[aá]nto|frecuencia/.test(r)) return 'i-recurring';
  if (/d[ií]a|fecha|cu[aá]ndo|plazo|mes(es)?\b|te prest[oó]/.test(r)) return 'i-agenda';
  if (/cuenta|sale de|llega|debita|banco|entidad|guardad|recib[ií]/.test(r)) return 'i-cuentas';
  if (/tasa|inter[eé]s|rendimiento/.test(r)) return 'i-percent';
  if (/qui[eé]n|persona/.test(r)) return 'i-users';
  if (/cuota|cupo|monto|cu[aá]nto|debes|saldo|necesitas|valor|l[ií]mite|le pagas/.test(r)) return 'i-saldo';
  if (/nombre|qu[eé] es|tipo|c[oó]mo|categor[ií]a|para qu[eé]|empresa|meta|reserva/.test(r)) return 'c-etiqueta';
  return 'i-doc';
}

/**
 * El contenido de un elemento para repetirlo en otro lugar (el contexto, el
 * ícono de una fila, el aviso del resumen): sin `id`, que no se repiten, y
 * sin `aria-live`, que ya anuncia el original.
 * @param {HTMLElement} el
 * @returns {string}
 */
const _copia = (el) => {
  const c = el.cloneNode(true);
  c.querySelectorAll('[id], [aria-live]').forEach(x => { x.removeAttribute('id'); x.removeAttribute('aria-live'); });
  return c.innerHTML.trim();
};

/**
 * AHO.4a (ADR 216 D3): la copia de la teja para la tira. Una figura con
 * recorte o rayado (`clipPath`, `pattern`) los nombra por su id: quitarlo la
 * deja sin forma. Aquí cada id cambia a `<id>-tira` y sus referencias con él.
 * @param {HTMLElement} el
 * @returns {string}
 */
const _copiaTeja = (el) => {
  const c = el.cloneNode(true);
  const ids = new Map();
  c.querySelectorAll('[id]').forEach(x => { ids.set(x.id, `${x.id}-tira`); x.id = `${x.id}-tira`; });
  c.querySelectorAll('[aria-live]').forEach(x => x.removeAttribute('aria-live'));
  if (ids.size) {
    for (const x of c.querySelectorAll('[clip-path], [fill], [mask], [href]')) {
      for (const a of ['clip-path', 'fill', 'mask', 'href']) {
        const v = x.getAttribute(a);
        if (v?.includes('#')) x.setAttribute(a, v.replace(/#([\w-]+)/g, (m, id) => (ids.has(id) ? `#${ids.get(id)}` : m)));
      }
    }
  }
  return c.innerHTML.trim();
};

/** El texto de un rótulo sin la pastilla "Opcional". */
const _rotulo = (el) => {
  if (!el) return '';
  const copia = el.cloneNode(true);
  copia.querySelectorAll('.form-optional, .sr-only, .tipo-segmented__sub').forEach(x => x.remove());
  return copia.textContent.replace(/\s+/g, ' ').trim();
};

/**
 * Lo que dice una respuesta en el resumen. Lee los campos del bloque.
 * @param {HTMLElement} bloque
 * @returns {string} '' si no tiene respuesta.
 */
export function valorDeBloque(bloque) {
  const propio = bloque.querySelector('[data-resumen-valor]');
  if (propio) return propio.textContent.replace(/\s+/g, ' ').trim();
  if (bloque.dataset.control === 'dia') {
    const n = Number(bloque.querySelector('input')?.value);
    if (!n) return '';
    return n >= 31 ? 'El último día de cada mes' : `El ${n} de cada mes`;
  }
  // Un desplegable o una fecha de Finko ya dicen su valor en su botón; la
  // lista que aparece con "Otra" manda sobre la opción "Otra".
  const finko = [...bloque.querySelectorAll('.campo-finko:not(.campo-finko--vacio)')]
    .find(b => !b.parentElement.closest('[hidden]'));
  if (finko) return finko.querySelector('.campo-finko__v').textContent.trim();
  const pulsado = bloque.querySelector('[aria-pressed="true"]');
  // Un botón sin texto (el ícono elegido) dice su nombre accesible.
  if (pulsado && !bloque.querySelector('input:not([type="hidden"]), select')) return _rotulo(pulsado) || pulsado.getAttribute('aria-label') || '';
  // Un interruptor con su cuenta ("Se debita sola", "Recibí este dinero").
  const casilla = bloque.querySelector('input[type="checkbox"]');
  if (casilla) {
    if (!casilla.checked) return '';
    const cuenta = bloque.querySelector('input[type="radio"]:checked')?.closest('label')
      ?.querySelector('.cuenta-picker__nombre')?.textContent.trim();
    // ADR 254 D1: el pago automático dice de dónde se descuenta.
    if (casilla.name === 'debitoAutomatico') return cuenta ? `Se descuenta de ${cuenta}` : 'Activado';
    return cuenta ? `Sí · ${cuenta}` : 'Sí';
  }
  const radio = bloque.querySelector('input[type="radio"]:checked');
  if (radio) return _rotulo(radio.closest('label')?.querySelector('.chip-cat__label, .opt__t') ?? radio.closest('label'));
  const sufijo = bloque.dataset.resumenSufijo ?? '';
  // ENT.2: una tasa se dice con coma ("28,5 % E.A."), aunque el campo tenga punto.
  const tasa = bloque.querySelector('input[data-teclado="porcentaje"]');
  if (tasa) return tasa.value.trim() ? `${tasa.value.trim().replace('.', ',')}${sufijo}` : '';
  const dinero = bloque.querySelector('input[data-miles]');
  if (dinero) {
    const n = desdeMiles(dinero.value) ?? 0;
    return n > 0 ? `${f(n)}${sufijo}` : '';
  }
  const select = bloque.querySelector('select');
  if (select) return [...select.options].find(o => o.value === select.value && o.value !== '')?.textContent.trim() ?? '';
  const texto = bloque.querySelector('input:not([type="hidden"]):not([type="radio"]):not([type="checkbox"]), textarea');
  if (texto?.value.trim()) return `${texto.value.trim()}${sufijo}`;
  return '';
}

/**
 * GF.3 (ADR 178 D2): lo que la opción elegida se queda a la vista, con su
 * visto, antes de pasar a la pantalla siguiente. Sin pasos con nombre se
 * sigue al momento, como siempre.
 */
export const PAUSA_ELEGIR_MS = 180;

/** Estado por hoja: sobrevive a que el dominio vuelva a pintar el formulario. */
const _estados = new WeakMap();
const _montados = new WeakSet();

/**
 * Monta el armazón sobre un formulario `[data-preguntas]`.
 * @param {HTMLFormElement} form
 * @param {HTMLElement} overlay
 * @param {{ reabierta: boolean }} opciones `reabierta`: la hoja se está
 *   abriendo (no es el mismo formulario vuelto a pintar).
 */
export function montarPreguntas(form, overlay, { reabierta }) {
  const estado = (reabierta || !_estados.has(overlay)) ? { id: null, avanzar: false } : _estados.get(overlay);
  _estados.set(overlay, estado);
  if (_montados.has(form)) {
    _controles.get(form)?.ir(reabierta ? null : estado.id);
    return;
  }
  _montados.add(form);

  const nombre = form.dataset.preguntas;
  const tituloResumen = form.dataset.resumenTitulo || 'Revisa antes de guardar';
  // GF.2 (ADR 177 D1): los pasos con nombre; el último es el resumen.
  const pasos = form.dataset.pasos ? form.dataset.pasos.split('|') : null;
  // DEU.2 (ADR 208): papel y teclado.
  const papel = 'papel' in form.dataset ? form.querySelector('[data-papel-hoja]') : null;
  const cab = overlay.querySelector('.modal__header');
  const cuerpo = form.closest('.modal__body');
  const pie = [...form.children].find(el => el.matches('.modal__footer--principal'));
  // DEU.2: en el papel, lo que se escribe en él cambia de lugar; el orden de
  // las preguntas sigue siendo el del formulario (`data-pregunta-orden`).
  const enOrden = (lista) => (papel ? lista.sort((a, b) => Number(a.dataset.preguntaOrden) - Number(b.dataset.preguntaOrden)) : lista);
  const todos = () => enOrden([...form.querySelectorAll('[data-pregunta], [data-opcional]')]);
  const preguntas = () => enOrden([...form.querySelectorAll('[data-pregunta]')]).filter(b => !b.hidden);
  const idDe = (b) => b.dataset.preguntaId || (b.dataset.preguntaId = `p${todos().indexOf(b)}`);
  // GUI.6c (ADR 219 D8): pasos respondidos fuera, en la hoja que abre el
  // formulario, y las preguntas de aquí que esa hoja ya respondió.
  const pasosAntes = () => Math.max(0, Number(form.dataset.pasosAntes) || 0);
  const pasosFuera = () => (form.dataset.pasosFuera || '').split(/\s+/).filter(Boolean);
  todos().forEach(idDe);
  if (papel) todos().forEach((b, i) => { b.dataset.preguntaOrden = String(i); });

  const progreso = papel ? ''
    : pasos
      ? `<ol class="etapas" aria-label="Pasos" data-preguntas-pasos>${pasos.map(p => `<li class="etapa" data-paso-de="${_esc(p)}">${_esc(p)}</li>`).join('')}</ol>`
      : `<div class="prog" role="progressbar" aria-label="${_esc(nombre)}" aria-valuemin="1"></div>`;
  form.classList.add('form-preguntas');
  if (papel) form.classList.add('form-papel');
  // AHO.4a (ADR 216): la tarjeta viva de Ahorro es una piel del papel.
  const viva = Boolean(papel) && 'papelViva' in form.dataset;
  // GUI.1 (ADR 219 D1): en el papel, la bandeja dice dónde estás: "Anterior",
  // "N de M" y sus segmentos, sobre la pregunta.
  const filaPaso = papel ? `
        <div class="preg__paso" data-preguntas-paso-fila>
          <button type="button" class="preg__anterior" data-preguntas-volver aria-label="Volver a la pregunta anterior" hidden><svg class="icon" aria-hidden="true"><use href="#i-chevron-right"/></svg></button>
          <p class="preg__paso-t" data-preguntas-paso-t></p>
          <span class="preg__segs" aria-hidden="true" data-preguntas-segs></span>
        </div>` : '';
  form.insertAdjacentHTML('afterbegin', `
      <div class="preguntas__cab">
        ${progreso}${filaPaso}
        <p class="preg__n" data-preguntas-n></p>
        <div class="preguntas__ctx" data-preguntas-ctx hidden></div>
        <div class="preg__fila">
          <h3 class="preg__t" tabindex="-1" id="${_esc(form.id || 'preguntas')}-t" data-preguntas-t></h3>
          <span class="form-optional preg__opcional" data-preguntas-opcional hidden>Opcional</span>
        </div>
        <p class="preg__s" data-preguntas-s></p>
      </div>`);
  // En el papel, el resumen es el papel mismo (DEU.2): sin factura aparte.
  form.insertAdjacentHTML('beforeend', papel ? `
      <div class="preguntas__resumen" data-preguntas-resumen hidden></div>
      <div class="modal__footer modal__footer--principal preguntas__pie" data-preguntas-pie>
        <button type="button" class="btn btn-secondary preguntas__saltar" data-preguntas-saltar hidden></button>
        <button type="button" class="btn btn-primary" data-preguntas-seguir></button>
      </div>` : `
      <div class="preguntas__resumen" data-preguntas-resumen>
        <div class="factura factura--resumen">
          <div class="factura__papel">
            ${htmlFacturaSello(form.dataset.facturaTipo || (form.id === 'form-gasto-fijo' ? 'Gasto fijo' : /compromiso|deuda/.test(form.id) ? 'Deuda' : 'Comprobante'))}
            <p class="factura__titulo" data-resumen-factura-titulo>${_esc(form.dataset.facturaTitulo || nombre || '')}</p>
            <div class="factura__quien" data-resumen-quien hidden></div>
            <button type="button" class="factura__cifra" data-resumen-cifra hidden>
              <span class="factura__monto" data-resumen-monto></span>
              <span class="factura__moneda">COP</span>
              <span class="factura__que" data-resumen-que></span>
            </button>
            <div class="recibo factura__filas" data-resumen-filas></div>
            <div class="recibo factura__filas factura__filas--nota" data-resumen-notas hidden></div>
            ${htmlFacturaBarras(form.id || nombre || 'finko')}
          </div>
        </div>
        <div class="preguntas__aviso" data-resumen-aviso-caja hidden></div>
        <div class="preguntas__agregar" data-resumen-agregar hidden>
          <p class="preguntas__agregar-t" id="${_esc(form.id)}-agregar">Agrega si quieres</p>
          <p class="preguntas__agregar-s">${_esc(form.dataset.resumenAgregar || 'Mejoran los cálculos. También puedes hacerlo después.')}</p>
          <div class="agregar" role="group" aria-labelledby="${_esc(form.id)}-agregar" data-resumen-fichas></div>
        </div>
      </div>
      <div class="modal__footer modal__footer--principal preguntas__pie" data-preguntas-pie>
        <button type="button" class="btn btn-secondary preguntas__saltar" data-preguntas-saltar hidden></button>
        <button type="button" class="btn btn-primary" data-preguntas-seguir></button>
      </div>`);
  // El pie de guardar va al final, para el resumen.
  if (pie) form.appendChild(pie);
  // AHO.4d: lo que va debajo del botón de guardar.
  for (const el of form.querySelectorAll(':scope > [data-tras-pie]')) form.appendChild(el);
  if (papel) _armarPapel(form, papel);
  // GAS.20a (ADR 209 D3): la tira, la línea de lo que falta y "Sigues en".
  const zona = papel ? form.querySelector('.papel-zona') : null;
  const tira = papel ? form.querySelector('[data-papel-tira]') : null;
  // ADR 369: lo que la tarjeta marca con `data-papel-tira-extra` (la ruta de un
  // viaje) va también en la tira, en vez de la teja.
  const extra = tira && papel.querySelector('[data-papel-tira-extra]');
  if (extra) {
    tira.classList.add('papel-tira--extra');
    tira.querySelector('.papel-tira__abre').before(extra.cloneNode(true));
  }
  const teclado = papel ? form.querySelector('.papel-teclado') : null;
  const sigues = papel ? form.querySelector('[data-papel-sigues]') : null;
  const cabTxt = form.querySelector('.preguntas__cab');
  // GF.3 (ADR 178 D3): lo que entra con cada pantalla, además del bloque (la
  // barra de pasos se queda quieta).
  const entran = pasos ? [...cabTxt.children].filter(el => !el.matches('.etapas')) : [];
  const resumen = form.querySelector('[data-preguntas-resumen]');
  const pieSeguir = form.querySelector('[data-preguntas-pie]');
  const btnSeguir = pieSeguir.querySelector('[data-preguntas-seguir]');
  const btnSaltar = pieSeguir.querySelector('[data-preguntas-saltar]');

  // Controles propios: el teclado de Finko en el dinero y el selector de día.
  for (const bloque of todos()) {
    const dinero = bloque.querySelector('input[data-miles], input[data-teclado]');
    if (dinero && !bloque.querySelector('[data-kp-zona]') && !('sinTeclado' in bloque.dataset)) {
      if ('cifra' in bloque.dataset) {
        _montarCifra(bloque, dinero);
      } else {
        // GAS.20c: en el papel, las fichas de cifras que ya conoces van encima.
        const fichas = papel ? '<div class="riel-chips papel-fichas" role="group" aria-label="Cifras que ya conoces" data-atajos-de hidden></div>' : '';
        // AHO.4h: una tasa o unos meses, con su teclado.
        const modo = dinero.dataset.teclado ?? '';
        // ENT.1 (ADR 218 D1 y D2): la salida al teclado del teléfono es
        // siempre el ícono, con "Ocultar" al lado; sin papel, el teclado va
        // en su propia bandeja.
        const kp = `<div class="kp-zona" data-kp-zona>${htmlTecladoFinko({ icono: true, modo })}</div>`;
        // ENT.2 (ADR 218 D5): la tasa lleva su "%", su unidad y su lectura, y
        // su teclado va con su grupo (el interés de una persona se esconde
        // con su interruptor). En la tarjeta viva la cifra ya se ve arriba.
        // ENT.3 (ADR 218 D7): una cantidad con su unidad ("24 cuotas") también.
        const tasa = modo === 'porcentaje' || (modo === 'entero' && dinero.dataset.tecladoUnidad in UNIDADES_CANTIDAD);
        const lee = tasa && !('papelEnTarjeta' in bloque.dataset) ? vestirCifra(dinero) : null;
        const grupo = tasa ? dinero.closest('.form-group') : null;
        const destino = grupo && grupo !== bloque && bloque.contains(grupo) ? grupo : bloque;
        destino.insertAdjacentHTML('beforeend', papel ? `${fichas}${kp}` : `<div class="bandeja bandeja--suelta">${kp}</div>`);
        montarTecladoFinko(destino.querySelector('[data-kp-zona]'), dinero, lee, { modo, max: Number(dinero.dataset.tecladoMax) || 3 });
      }
    }
    // El día puede ser el bloque o ir dentro de él (GF.2: con la frecuencia).
    for (const dia of [bloque, ...bloque.querySelectorAll('[data-control="dia"]')]) {
      if (dia.dataset.control === 'dia') _montarDia(dia);
    }
  }
  vigilarTejas(form);

  // GUI.3 (ADR 219 D4): un solo teclado de letras para los nombres que el
  // flujo abre solo; el campo lo dice (`data-teclado-letras`) para que su
  // propósito no le devuelva el teclado del teléfono.
  const conLetras = papel && teclado ? todos().filter(b => 'letras' in b.dataset) : [];
  // GUI.5b (ADR 219 D7): si las letras son de una parte de la pregunta
  // (`data-letras-parte`, "No está aquí"), su campo es el de esa parte.
  const campoTexto = (b) => b?.querySelector('[data-letras-parte] :is(input[type="text"], textarea)')
    ?? b?.querySelector('input[type="text"], input:not([type]), textarea') ?? null;
  for (const b of conLetras) campoTexto(b)?.setAttribute('data-teclado-letras', '');
  if (conLetras.length) pieSeguir.insertAdjacentHTML('beforebegin', htmlTecladoLetras());
  const zonaLetras = conLetras.length ? pieSeguir.previousElementSibling : null;
  const letras = zonaLetras ? montarTecladoLetras(zonaLetras) : null;
  /** ¿El bloque escribe con el teclado de letras? */
  const usaLetras = (b) => Boolean(zonaLetras && b && 'letras' in b.dataset && !b.querySelector('[data-letras-parte][hidden]'));

  // Atrás en la cabecera.
  let atras = cab?.querySelector('[data-preguntas-atras]');
  if (cab && !atras) {
    cab.insertAdjacentHTML('afterbegin', '<button type="button" class="btn btn-icon btn-ghost modal__atras" data-preguntas-atras aria-label="Volver a la pregunta anterior" hidden><svg class="icon" aria-hidden="true"><use href="#i-arrow-left"/></svg></button>');
    atras = cab.querySelector('[data-preguntas-atras]');
  }

  let actual = null;      // id de la pregunta, o 'resumen'
  let desdeResumen = false;
  let espera = null;      // el paso pendiente tras elegir (GF.3)
  let grupoPapel = null;  // DEU.2: los ids del renglón tocado ("cuota dia")
  let haciaAtras = false; // GUI.1: "Anterior" hace entrar la pregunta desde la izquierda

  const mostrar = (on) => {
    for (const el of [...todos(), resumen, pie, pieSeguir, zonaLetras].filter(Boolean)) el.toggleAttribute('data-pregunta-on', on.includes(el));
  };

  /** ¿Los dos bloques son del mismo paso con nombre? */
  const mismoPaso = (a, b) => Boolean(pasos && a && b && a.dataset.paso && a.dataset.paso === b.dataset.paso);

  /**
   * Adónde lleva "Siguiente" desde un bloque: la pregunta que sigue o el
   * resumen. Desde el resumen, solo las del mismo paso (GF.2).
   */
  const destinoDe = (bloque) => {
    // GUA.1 (ADR 217 D2): un opcional que sigue en otra pregunta suya, si
    // se ve ("¿Dónde lo guardas?": la cuenta, saldo o separado, el espacio y
    // el nombre, una por pantalla). El dominio pone `data-sigue-a` según lo
    // respondido; sin él, al resumen como siempre.
    const sigueA = bloque.dataset.sigueA;
    const sigue = sigueA ? todos().find(b => idDe(b) === sigueA && !b.hidden) : null;
    if (sigue) return idDe(sigue);
    const lista = preguntas();
    const i = lista.indexOf(bloque);
    // DEU.2 (ADR 208): en el papel, a lo que falta (después de esta y, si no,
    // desde el principio); con todo respondido, el papel ya es el resumen.
    if (papel) {
      // Desde un renglón de varios datos, sus preguntas van en fila.
      if (grupoPapel?.includes(idDe(bloque))) {
        const delGrupo = lista.slice(i + 1).find(b => grupoPapel.includes(idDe(b)));
        if (delGrupo) return idDe(delGrupo);
      }
      // GAS.20b: lo que falta es lo que no tiene respuesta (la empresa del
      // fijo no tiene campo obligatorio y también se pregunta).
      const pendiente = (b) => b !== bloque && !respondido(b);
      const sig = lista.slice(i + 1).find(pendiente) ?? lista.slice(0, Math.max(i, 0)).find(pendiente);
      return sig ? idDe(sig) : 'resumen';
    }
    if (i < 0) return 'resumen';
    const sig = lista[i + 1];
    if (desdeResumen) return mismoPaso(bloque, sig) ? idDe(sig) : 'resumen';
    return sig ? idDe(sig) : 'resumen';
  };

  /** GAS.15b: lo elegido en un paso, para su etapa ("Davivienda"). */
  const elegidoDe = (paso) => {
    // El bloque que dice lo elegido; si ninguno lo dice, el primero del paso.
    const delPaso = preguntas().filter(x => x.dataset.paso === paso);
    const b = delPaso.find(x => x.querySelector('[data-etapa-valor]')) ?? delPaso[0];
    if (!b) return null;
    const propio = b.querySelector('[data-etapa-valor]');
    const valor = propio ? propio.textContent.replace(/\s+/g, ' ').trim() : valorDeBloque(b);
    return valor ? { valor, id: idDe(b) } : null;
  };

  const pintarProgreso = (i, total, paso) => {
    if (papel) return;
    if (pasos) {
      const n = paso ? Math.max(0, pasos.indexOf(paso)) : pasos.length - 1;
      const conElegido = 'pasosElegido' in form.dataset;
      cabTxt.querySelectorAll('[data-paso-de]').forEach((li, j) => {
        li.classList.toggle('etapa--hecha', j < n);
        li.classList.toggle('etapa--on', j === n);
        if (j === n) li.setAttribute('aria-current', 'step');
        else li.removeAttribute('aria-current');
        if (!conElegido) return;
        const nombrePaso = li.dataset.pasoDe;
        const elegido = j < n ? elegidoDe(nombrePaso) : null;
        // GAS.15h (ADR 195 D3): con `data-pasos-elegido="actual"`, el paso en
        // curso también dice lo elegido mientras se responde una pantalla que
        // no es la primera del paso ("Streaming" sobre las empresas).
        const primera = preguntas().find(b => b.dataset.paso === nombrePaso);
        const enCurso = j === n && form.dataset.pasosElegido === 'actual' && primera && idDe(primera) !== actual
          ? elegidoDe(nombrePaso) : null;
        li.innerHTML = elegido
          ? `<button type="button" class="etapa__b" data-preguntas-paso="${_esc(elegido.id)}" aria-label="${_esc(`${elegido.valor}, ${nombrePaso.toLowerCase()}: volver a este paso`)}"><span class="etapa__t">${_esc(elegido.valor)}</span></button>`
          : `<span class="etapa__t">${_esc(enCurso?.valor || nombrePaso)}</span>`;
      });
      return;
    }
    const prog = cabTxt.querySelector('.prog');
    prog.style.setProperty('--n', String(total));
    prog.innerHTML = Array.from({ length: total }, (_, j) => `<span class="prog__s${j <= i ? ' prog__s--on' : ''}"></span>`).join('');
    prog.setAttribute('aria-valuemax', String(total));
    prog.setAttribute('aria-valuenow', String(Math.min(i + 1, total)));
  };

  /**
   * GUI.1 (ADR 219 D1): la fila de paso del papel. Cuentan las preguntas
   * obligatorias que aplican (las que el dominio no esconde); lo opcional, una
   * corrección desde el papel completo y el papel completo dicen lo suyo.
   * @param {string} id La pregunta de ahora o 'resumen'.
   * @param {HTMLElement[]} todas Las preguntas obligatorias a la vista.
   */
  const pintarPaso = (id, todas) => {
    const fila = cabTxt.querySelector('[data-preguntas-paso-fila]');
    if (!fila) return;
    // La puerta que elige el formulario ("¿Con quién es?", `data-sin-paso`)
    // no es un dato: no cuenta, y en ella la fila no dice nada.
    const puerta = todas.some(b => idDe(b) === id && 'sinPaso' in b.dataset);
    fila.hidden = puerta;
    // GUI.6c (ADR 219 D8): los pasos que respondió la hoja que abrió el
    // formulario ("Agregar cuenta") cuentan antes; sus preguntas, ya
    // respondidas allá, no cuentan otra vez (se corrigen desde el papel).
    const antes = pasosAntes();
    const fuera = pasosFuera();
    const lista = todas.filter(b => !('sinPaso' in b.dataset) && !fuera.includes(idDe(b)));
    const total = lista.length + antes;
    const j = lista.findIndex(b => idDe(b) === id);
    const deFuera = fuera.includes(id) && todas.some(b => idDe(b) === id);
    const i = id === 'resumen' ? total : j < 0 ? -1 : j + antes;
    const opcional = id !== 'resumen' && j < 0 && !deFuera;
    const corrige = !opcional && id !== 'resumen' && (desdeResumen || deFuera);
    const texto = id === 'resumen' ? 'Todo listo'
      : opcional ? 'Opcional · vuelve al resumen'
        : corrige ? 'Corrigiendo · vuelve al resumen'
          : total === 1 ? 'Un dato' : `${i + 1} de ${total}`;
    fila.querySelector('[data-preguntas-paso-t]').textContent = texto;
    const segs = fila.querySelector('[data-preguntas-segs]');
    const conSegs = total > 1 && !opcional && !corrige;
    segs.hidden = !conSegs;
    segs.innerHTML = conSegs
      ? Array.from({ length: total }, (_, j) => `<span class="preg__seg${j < i ? ' preg__seg--hecho' : j === i ? ' preg__seg--on' : ''}"></span>`).join('')
      : '';
    // "Anterior" vuelve con la respuesta puesta: no en la primera pregunta ni
    // en el papel completo (ahí se corrige tocando el renglón).
    const previo = todos().some(b => !b.hidden && b.dataset.sigueA === id);
    fila.querySelector('[data-preguntas-volver]').hidden = id === 'resumen' || (!opcional && !corrige && i <= 0 && !previo);
  };

  const pintarResumen = () => {
    const filas = [];
    const notas = [];
    const fichas = [];
    // FAC.1 (ADR 180 D4): cada fila lleva un ícono; el propio del bloque o
    // uno de contorno según lo que dice su rótulo.
    const ico = (rotulo, icono) => `<span class="recibo__ico${icono ? '' : ' recibo__ico--contorno'}" aria-hidden="true">${icono || `<svg class="icon" aria-hidden="true" focusable="false"><use href="#${simboloDeFilaFactura(rotulo)}"/></svg>`}</span>`;
    const fila = (b, rotulo, valor, icono, sub = '') => `<button type="button" class="recibo__fila" data-preguntas-ir="${idDe(b)}">${ico(rotulo, icono)}<span class="recibo__txt"><span class="recibo__k">${_esc(rotulo)}</span><span class="recibo__v">${_esc(valor || 'Sin responder')}</span>${sub ? `<span class="recibo__s">${_esc(sub)}</span>` : ''}</span><svg class="icon recibo__chev" aria-hidden="true"><use href="#i-chevron-right"/></svg></button>`;
    const subDe = (el) => el.querySelector('[data-resumen-sub]')?.textContent.trim() ?? '';
    // GAS.10f: lo opcional como una línea de la factura.
    const enLinea = form.dataset.resumenOpcionales ? form.dataset.resumenOpcionales.split('|') : null;
    const filaOpcional = (b, rotulo, dicho, icono) => {
      // ADR 254 D2: lo que se cobra solo también lleva su interruptor.
      const casilla = b.querySelector('input[type="checkbox"]');
      const valor = dicho;
      const fin = casilla
        ? `<span class="recibo__interruptor${casilla.checked ? ' recibo__interruptor--on' : ''}" aria-hidden="true"></span>`
        : valor ? `<span class="recibo__linea-v">${_esc(valor)}</span>`
          : '<span class="recibo__agregar"><svg class="icon" aria-hidden="true"><use href="#i-plus"/></svg>Agregar</span>';
      const nombre = casilla ? `${rotulo}: ${valor || 'No'}` : valor ? `${rotulo}: ${valor}` : `Agregar ${rotulo.toLowerCase()}`;
      // ADR 254 D1: para qué sirve, mientras esté vacía (o apagada).
      const paraQue = b.dataset.resumenHint || b.dataset.papelMasSub || paraQueSirve(rotulo, b.dataset.opcional);
      // GAS.15i (ADR 195 D6): con `data-resumen-opcionales-dos`, en dos
      // líneas, como la ficha del fijo: el rótulo arriba y debajo lo dicho
      // ("Desde Bancolombia", el contrato) u "Opcional".
      if ('resumenOpcionalesDos' in form.dataset) {
        const debajo = casilla ? (casilla.checked ? valor : paraQue) : (valor || paraQue || 'Opcional');
        const finDos = casilla || !valor ? fin : '<svg class="icon recibo__chev" aria-hidden="true"><use href="#i-chevron-right"/></svg>';
        return `<button type="button" class="recibo__fila recibo__fila--dos${valor ? '' : ' recibo__fila--vacia'}" data-preguntas-ir="${idDe(b)}" aria-label="${_esc(nombre)}">${ico(rotulo, icono)}<span class="recibo__txt"><span class="recibo__k">${_esc(rotulo)}</span>${debajo ? `<span class="recibo__v">${_esc(debajo)}</span>` : ''}</span>${finDos}</button>`;
      }
      // DEU.1 (ADR 207 D6): `data-resumen-hint` dice para qué sirve, en un
      // renglón bajo el rótulo, mientras no tenga valor (o es un interruptor).
      const hint = paraQue && (casilla || !valor) ? `<span class="recibo__hint">${_esc(paraQue)}</span>` : '';
      return `<button type="button" class="recibo__fila recibo__fila--linea${valor ? '' : ' recibo__fila--vacia'}" data-preguntas-ir="${idDe(b)}" aria-label="${_esc(nombre)}">${ico(rotulo, icono)}<span class="recibo__txt"><span class="recibo__k">${_esc(rotulo)}</span>${hint}</span>${fin}</button>`;
    };
    const icono = (el) => {
      const i = el.querySelector('[data-resumen-icono]');
      return i ? _copia(i) : '';
    };
    // La cifra de la factura: el bloque `data-cifra` o el primer bloque de
    // dinero con respuesta. Va arriba, grande, y su fila no se repite.
    const conDinero = (b) => !b.hidden && b.dataset.resumen !== '' && !b.querySelector('[data-resumen-parte]')
      && (desdeMiles(b.querySelector('input[data-miles]')?.value) ?? 0) > 0;
    const heroe = todos().find(b => 'cifra' in b.dataset && conDinero(b)) ?? todos().find(conDinero) ?? null;
    const caja = form.querySelector('[data-resumen-cifra]');
    if (caja) {
      caja.hidden = !heroe;
      if (heroe) {
        const rotuloHeroe = heroe.dataset.resumen || heroe.dataset.opcional || heroe.dataset.pregunta || '';
        caja.dataset.preguntasIr = idDe(heroe);
        // GAS.17 (ADR 198): el nombre empieza por lo que se ve, la cifra.
        caja.setAttribute('aria-label', `${f(desdeMiles(heroe.querySelector('input[data-miles]').value))} ${rotuloHeroe}. Cambiar`);
        form.querySelector('[data-resumen-monto]').textContent = f(desdeMiles(heroe.querySelector('input[data-miles]').value));
        form.querySelector('[data-resumen-que]').textContent = rotuloHeroe;
      }
    }
    // GAS.15b: la cabecera con teja; la cifra va a su derecha.
    const fuenteQuien = form.querySelector('[data-factura-quien]');
    const cajaQuien = form.querySelector('[data-resumen-quien]');
    if (cajaQuien) {
      const html = fuenteQuien ? _copia(fuenteQuien) : '';
      cajaQuien.innerHTML = html;
      cajaQuien.hidden = !html;
      form.querySelector('.factura__papel')?.classList.toggle('factura__papel--quien', Boolean(html));
      if (caja) {
        if (html) cajaQuien.appendChild(caja);
        else if (caja.parentElement === cajaQuien) cajaQuien.after(caja);
      }
    }
    for (const b of todos()) {
      // Lo que el dominio esconde (el cupo sin tarjeta) no se ofrece; lo que
      // ya dice otra fila (la empresa va con "Qué es") tampoco; la cifra de
      // la factura tampoco (FAC.1).
      if (b.hidden || b.dataset.resumen === '' || b === heroe) continue;
      const orden = 'resumenOrden' in b.dataset ? Number(b.dataset.resumenOrden) : Infinity;
      const opcional = 'opcional' in b.dataset;
      const partes = [...b.querySelectorAll('[data-resumen-parte]')];
      if (partes.length) {
        for (const p of partes) {
          const ordenParte = 'resumenOrden' in p.dataset ? Number(p.dataset.resumenOrden) : orden;
          filas.push({ orden: ordenParte, html: fila(b, p.dataset.resumenParte, valorDeBloque(p), icono(p), subDe(p)) });
        }
        continue;
      }
      const valor = valorDeBloque(b);
      const rotulo = b.dataset.resumen || b.dataset.opcional || b.dataset.pregunta;
      // DEU.1 (ADR 207 D10): un opcional con valor de partida ("Te prestó el",
      // hoy) va con las filas: el rótulo arriba y su valor entero abajo.
      if (opcional && 'resumenFila' in b.dataset && valor) {
        filas.push({ orden, html: fila(b, rotulo, valor, icono(b), subDe(b)) });
        continue;
      }
      if (opcional && enLinea) {
        const i = enLinea.indexOf(b.dataset.opcional);
        notas.push({ orden: i < 0 ? Infinity : i, html: filaOpcional(b, rotulo, valor, icono(b)) });
        continue;
      }
      if (opcional && !valor) {
        fichas.push(`<button type="button" class="add" data-preguntas-ir="${idDe(b)}"><svg class="icon" aria-hidden="true"><use href="#i-plus"/></svg>${_esc(b.dataset.opcional)}</button>`);
        continue;
      }
      // La nota va aparte, tras otro corte, como en la factura.
      (/^nota\b/i.test(rotulo) ? notas : filas).push({ orden, html: fila(b, rotulo, valor, icono(b), subDe(b)) });
    }
    // Las filas con orden van primero, en ese orden; las demás, como vienen.
    const porOrden = (a, b) => (a.orden === b.orden ? 0 : (a.orden < b.orden ? -1 : 1));
    filas.sort(porOrden);
    if (enLinea) notas.sort(porOrden);
    form.querySelector('[data-resumen-filas]').innerHTML = filas.map(x => x.html).join('');
    const cajaNotas = form.querySelector('[data-resumen-notas]');
    if (cajaNotas) {
      cajaNotas.innerHTML = notas.map(x => x.html).join('');
      cajaNotas.hidden = notas.length === 0;
    }
    form.querySelector('[data-resumen-fichas]').innerHTML = fichas.join('');
    form.querySelector('[data-resumen-agregar]').hidden = fichas.length === 0;
    // El aviso se repite con su vestido (la clase del original).
    const aviso = form.querySelector('[data-resumen-aviso]');
    const cajaAviso = form.querySelector('[data-resumen-aviso-caja]');
    cajaAviso.className = `preguntas__aviso ${aviso?.className ?? ''}`.trim();
    cajaAviso.innerHTML = aviso ? _copia(aviso) : '';
    cajaAviso.hidden = !cajaAviso.innerHTML;
  };

  /**
   * DEU.2 (ADR 208): el papel dice dónde vas. Marca el renglón de ahora, cede
   * el renglón al bloque que se escribe en él, pone el cursor y, con todo lo
   * obligatorio respondido, pinta lo opcional al final.
   */
  const pintarPapel = () => {
    if (!papel) return;
    papel.dataset.papelActual = actual ?? '';
    const de = (el, attr) => (el.getAttribute(attr) ?? '').split(/\s+/).includes(actual);
    // GAS.20a (ADR 209 D2): se ve lo respondido y el renglón de ahora; lo
    // demás se dice en la línea de lo que falta.
    const porId = new Map(todos().map(b => [idDe(b), b]));
    const hecho = (id) => { const b = porId.get(id); return Boolean(b) && respondido(b); };
    const faltan = [];
    const hechos = new Set();
    let deAhora = null;
    for (const l of papel.querySelectorAll('[data-papel-de]')) {
      const on = de(l, 'data-papel-de');
      l.classList.toggle('papel__l--on', on);
      if (on) l.setAttribute('aria-current', 'true');
      else l.removeAttribute('aria-current');
      const tiene = l.dataset.papelDe.split(/\s+/).some(hecho);
      if (tiene) hechos.add(l);
      else if (on) deAhora = l;
      // GAS.20c: lo que ya viene puesto ("Sale de", "Fecha") va al final.
      const alFinal = 'papelResumen' in l.dataset && actual !== 'resumen' && !on;
      l.hidden = !(on || tiene) || alFinal || de(l, 'data-papel-cede');
      if (!on && !tiene && l.dataset.papelFalta) faltan.push(l.dataset.papelFalta);
    }
    for (const l of papel.querySelectorAll('[data-papel-cede]:not([data-papel-de])')) l.hidden = de(l, 'data-papel-cede');
    for (const c of papel.querySelectorAll('[data-papel-caret-de]')) c.classList.toggle('papel__caret', de(c, 'data-papel-caret-de'));
    pintarExtra();
    // Las partes sin renglones a la vista se esconden; un corte va solo
    // entre una parte que se ve y otra que se ve después.
    const cuerpo = papel.querySelector('.papel__hoja') ?? papel;
    const linea = [...cuerpo.children].find(el => el.matches('[data-papel-falta-linea]')) ?? null;
    const seVe = (el) => {
      if (el === linea) return false;
      if (el.matches('[data-papel-extra]')) return el.innerHTML.trim() !== '';
      if (el.matches('[data-papel-de]')) return !el.hidden;
      const filas = [...el.querySelectorAll('[data-papel-de]')];
      if (!filas.length) return !el.hidden;
      const si = filas.some(x => !x.hidden) || Boolean(el.querySelector('[data-pregunta-on]'));
      el.hidden = !si;
      return si;
    };
    const partes = [...cuerpo.children];
    const visibles = partes.map(el => (el.matches('.papel__corte') ? null : seVe(el)));
    let antes = false;
    partes.forEach((el, i) => {
      if (visibles[i] !== null) { if (visibles[i]) antes = true; return; }
      el.hidden = !(antes && visibles.slice(i + 1).some(Boolean));
      if (!el.hidden) antes = false;
    });
    const dicho = faltaEnPalabras(faltan);
    if (linea) {
      linea.hidden = !dicho;
      linea.querySelector('[data-papel-falta-t]').textContent = dicho;
    }
    // La tira dice lo de ahora y lo que falta (dos, para que quepa).
    if (tira) {
      const sub = faltaEnPalabras([...new Set([deAhora?.dataset.papelFalta, ...faltan].filter(Boolean))].slice(0, 2));
      const cifra = [...papel.querySelectorAll('[data-papel-cifra]')].find(l => hechos.has(l))?.querySelector('.papel__monto');
      const primero = [...papel.querySelectorAll('[data-papel-tira-t]')].find(l => hechos.has(l));
      const titulo = cifra?.textContent.trim() || primero?.textContent.replace(/\s+/g, ' ').trim() || form.dataset.papelVacio || nombre || '';
      const teja = papel.querySelector('[data-papel-tira-teja]');
      const htmlTeja = teja && teja.innerHTML.trim() && !teja.querySelector('.papel__teja--vacia') ? _copiaTeja(teja) : '';
      const cajaTeja = tira.querySelector('[data-tira-teja]');
      if (cajaTeja.innerHTML !== htmlTeja) cajaTeja.innerHTML = htmlTeja;
      cajaTeja.classList.toggle('papel-tira__teja--vacia', !htmlTeja);
      const t = tira.querySelector('[data-tira-t]');
      t.textContent = titulo;
      t.classList.toggle('papel-tira__t--cifra', Boolean(cifra));
      // AHO.4a (ADR 216 D14): la cifra de la tira tampoco baja de línea: su
      // largo decide la letra (captura.css).
      if (viva) t.style.setProperty('--tv-largo', String(titulo.length));
      // AHO.4a (ADR 216 D3): la tira de la tarjeta viva lleva arriba lo que
      // dice la tarjeta ("Aportas") y abajo la cifra.
      const k = viva ? papel.querySelector('[data-papel-tira-k]')?.textContent.trim() : '';
      tira.querySelector('[data-tira-s]').textContent = k || sub || (viva ? 'Toca para ver la tarjeta' : 'Toca para ver el papel');
      tira.setAttribute('aria-label', `${k ? `${k} ` : ''}${titulo}. ${sub ? `${sub}. ` : ''}${viva ? 'Ver la tarjeta completa' : 'Ver el papel completo'}`);
    }
    // AHO.4a (ADR 216 D5): el botón que guarda dice lo que guarda mientras
    // se escribe ("Aportar $100.000").
    const ahora = actual && actual !== 'resumen' ? todos().find(b => idDe(b) === actual) : null;
    if (ahora && ahora.dataset.seguirGuarda && destinoDe(ahora) === 'resumen') rotularSeguir(ahora, { guarda: true });
  };

  /**
   * MCD.1c (ADR 210 D3): la última pregunta con `data-seguir-guarda` dice en
   * su botón cómo se guarda. AHO.4a (ADR 216 D5): `data-seguir-icono` cambia
   * su ícono ("Elegir otra cuenta") y `data-seguir-apagado` lo deja apagado
   * sin desactivarlo: tocarlo dice lo que falta. GUI.1 (ADR 219 D2): lo
   * demás dice "Siguiente" entre preguntas y "Listo" solo al volver al papel
   * completo (una corrección o un opcional).
   * @param {HTMLElement|null} bloque
   * @param {{ guarda?: boolean, listo?: boolean }} [como]
   */
  const rotularSeguir = (bloque, { guarda: conGuarda = false, listo = true } = {}) => {
    const guarda = conGuarda ? (bloque?.dataset.seguirGuarda ?? '') : '';
    const ico = guarda ? (bloque.dataset.seguirIcono || 'i-check-circle') : listo ? 'i-check-circle' : 'i-arrow-right';
    const svg = `<svg class="icon" aria-hidden="true"><use href="#${_esc(ico)}"/></svg>`;
    const html = guarda ? `${svg}${_esc(guarda)}`
      : listo ? `${svg}Listo`
        : `Siguiente${svg}`;
    if (btnSeguir.innerHTML !== html) btnSeguir.innerHTML = html;
    btnSeguir.dataset.seguirDice = guarda ? 'guarda' : listo ? 'listo' : 'siguiente';
    btnSeguir.classList.toggle('preguntas__seguir--apagado', Boolean(guarda) && 'seguirApagado' in bloque.dataset);
    // GUI.2 (ADR 219 D3): con el teclado de números de la pregunta, la acción
    // es su cuarta columna y el pie se va. Guardar no es una tecla: vuelve al
    // pie, ancho. El teclado de una tasa anidada (en su grupo) no la lleva.
    const zona = guarda || !bloque ? null : [...bloque.children].find(el => el.matches('[data-kp-zona]'));
    // GUI.3: en un nombre, al final de la cuarta fila del teclado de letras.
    const kp = zona ? [...zona.children].find(el => el.classList.contains('kp')) ?? null
      : (!guarda && usaLetras(bloque) ? zonaLetras.querySelector('.kl') : null);
    ubicarAccion(btnSeguir, kp, pieSeguir);
    pieSeguir.toggleAttribute('data-pie-vacio', Boolean(kp) && btnSaltar.hidden);
  };

  /** Lo opcional al final del papel, con todo lo obligatorio respondido. */
  const pintarExtra = () => {
    // AHO.4b (ADR 216): la tarjeta viva lo pone en la bandeja.
    const extra = papel.querySelector('[data-papel-extra]') ?? (viva ? form.querySelector('[data-papel-extra]') : null);
    if (!extra) return;
    // GAS.20c: con lo obligatorio ya puesto desde el principio (el abono),
    // lo opcional espera al final: se ve en el papel completo o al volver de él.
    const alFinal = actual === 'resumen' || desdeResumen || !preguntas().some(b => idDe(b) === actual);
    if (preguntas().some(falta) || !alFinal) { extra.innerHTML = ''; return; }
    const orden = form.dataset.resumenOpcionales ? form.dataset.resumenOpcionales.split('|') : [];
    const pos = (b) => { const i = orden.indexOf(b.dataset.opcional); return i < 0 ? Infinity : i; };
    const con = [];
    const sin = [];
    for (const b of todos()) {
      if (!('opcional' in b.dataset) || b.hidden || b.dataset.resumen === '') continue;
      const valor = valorDeBloque(b);
      // AHO.4h: con valor, lo dice la tarjeta.
      if (valor && 'papelEnTarjeta' in b.dataset) continue;
      (valor ? con : sin).push({ b, valor });
    }
    // "Te prestó el" (`data-resumen-fila`) va primero, con las filas.
    con.sort((x, y) => (Number('resumenFila' in y.b.dataset) - Number('resumenFila' in x.b.dataset)) || (pos(x.b) - pos(y.b)));
    sin.sort((x, y) => pos(x.b) - pos(y.b));
    const ico = (b, rotulo) => {
      const propio = b.querySelector('[data-resumen-icono]');
      return propio ? _copia(propio) : `<svg class="icon" aria-hidden="true" focusable="false"><use href="#${simboloDeFilaFactura(rotulo)}"/></svg>`;
    };
    const filas = con.map(({ b, valor }) => {
      const rotulo = b.dataset.resumen || b.dataset.opcional;
      const id = idDe(b);
      // GUA.1 (ADR 217 D5): `[data-papel-sub]` son los renglones de debajo
      // ("«Viaje a Cartagena»", cómo encontrarlo en la app).
      const subs = [...b.querySelectorAll('[data-papel-sub]')].map(s => s.textContent.replace(/\s+/g, ' ').trim()).filter(Boolean);
      const htmlSubs = subs.map((s, i) => `<span class="papel__sub${i > 0 ? ' papel__sub--nota' : ''}">${_esc(s)}</span>`).join('');
      return `<button type="button" class="papel__l papel__fila${id === actual ? ' papel__l--on' : ''}" data-preguntas-ir="${_esc(id)}" aria-label="${_esc(`${rotulo}: ${[valor, ...subs].map(x => x.replace(/\.$/, '')).join('. ')}. Cambiar`)}"><span class="papel__ico" aria-hidden="true">${ico(b, rotulo)}</span><span class="papel__barra" aria-hidden="true"></span><span class="papel__txt"><span class="papel__k-chico">${_esc(rotulo)}</span><span class="papel__v-fila">${_esc(valor)}</span>${htmlSubs}</span><svg class="icon papel__chev" aria-hidden="true"><use href="#i-chevron-right"/></svg></button>`;
    });
    const mas = sin.map(({ b }) => {
      // GAS.20b: el dato para pagar del fijo dice el suyo ("Número de contrato").
      const rotulo = b.dataset.papelMas || b.dataset.resumen || b.dataset.opcional;
      const id = idDe(b);
      const sugerida = 'papelSugerida' in b.dataset;
      // ADR 254 D1: debajo, para qué sirve.
      const sub = b.dataset.papelMasSub || paraQueSirve(rotulo, b.dataset.opcional);
      return `<button type="button" class="papel__mas${id === actual ? ' papel__mas--on' : ''}" data-preguntas-ir="${_esc(id)}" aria-label="${_esc(`Agregar ${rotulo.toLowerCase()}${sub ? `: ${sub.toLowerCase()}` : ''}${sugerida ? ', sugerida' : ''}`)}"><span class="papel__mas-ico" aria-hidden="true"><svg class="icon" aria-hidden="true"><use href="#i-plus"/></svg></span><span class="papel__mas-t">${_esc(rotulo)}${sub ? `<small class="papel__mas-s">${_esc(sub)}</small>` : ''}</span>${sugerida ? '<span class="papel__sugerida" aria-hidden="true"><svg class="icon" aria-hidden="true"><use href="#i-star"/></svg>Sugerida</span>' : ''}</button>`;
    });
    const corte = '<div class="papel__corte papel__corte--puntos" aria-hidden="true"></div>';
    extra.innerHTML = (filas.length ? `${corte}<div class="papel__filas">${filas.join('')}</div>` : '')
      + (mas.length ? `${corte}<p class="papel__agrega">Agrega si quieres</p><div class="papel__agregar" role="group" aria-label="Agrega si quieres">${mas.join('')}</div>` : '');
  };

  /** GAS.20a (ADR 209 D3): ¿cabe el papel entero sobre el control? Si no, la tira. */
  let escribeAhora = false;
  const finTeclado = () => {
    if (teclado) teclado.classList.toggle('papel-teclado--fin', teclado.scrollTop + teclado.clientHeight >= teclado.scrollHeight - 2);
  };
  const ajustarTira = () => {
    if (!tira || !zona) return;
    form.classList.remove('form-papel--tira', 'form-papel--compacta');
    const sobra = () => zona.scrollHeight > zona.clientHeight + 2;
    if (actual !== 'resumen' && !escribeAhora && !form.classList.contains('form-papel--abierta') && sobra()) {
      // AHO.4a (ADR 216 D3): la tarjeta viva primero se compacta (la figura
      // más chica, sin la lectura en palabras) y solo después se recoge.
      if (viva) form.classList.add('form-papel--compacta');
      if (!viva || sobra()) form.classList.add('form-papel--tira');
    }
    finTeclado();
  };
  /** Abre el papel entero desde la tira; abajo queda "Sigues en". */
  const abrirPapel = (abrir) => {
    if (!tira) return;
    form.classList.toggle('form-papel--abierta', abrir);
    teclado?.toggleAttribute('data-abierta', abrir);
    tira.setAttribute('aria-expanded', String(abrir));
    const t = cabTxt.querySelector('[data-preguntas-t]');
    if (abrir) {
      form.classList.remove('form-papel--tira');
      const bloque = todos().find(b => idDe(b) === actual);
      sigues.querySelector('[data-sigues-t]').textContent = t.textContent;
      sigues.querySelector('[data-sigues-b]').firstChild.textContent = bloque && _esEleccion(bloque) ? 'Elegir' : 'Escribir';
      zona.scrollTop = 0;
      papel.focus({ preventScroll: true });
      return;
    }
    ajustarTira();
    t.focus({ preventScroll: true });
  };
  if (teclado) teclado.addEventListener('scroll', finTeclado, { passive: true });
  if (tira) {
    const alCambiar = () => {
      if (!form.isConnected) { window.removeEventListener('resize', alCambiar); return; }
      ajustarTira();
    };
    window.addEventListener('resize', alCambiar);
    // AHO.4f (ADR 216 D3): el dominio que agranda la pregunta ("14 más")
    // pide medir otra vez si la tarjeta cabe.
    form.addEventListener('preguntas:medir', ajustarTira);
    // ENT.1 (ADR 218 D3): recogida, la bandeja deja al papel todo el alto.
    form.addEventListener('bandeja:cambio', ajustarTira);
  }

  // TEL.1c (ADR 199 D15): los frenos del toque; cada pantalla nueva vuelve
  // a contar la gracia (ui/toque.js).
  const esToque = vigilarToques(form);
  const ir = (id, { foco = true } = {}) => {
    clearTimeout(espera);
    espera = null;
    esToque.nuevaPantalla();
    const lista = preguntas();
    const total = lista.length;
    // GAS.8h (ADR 182 D8): también en una pregunta (la cuenta con su entidad
    // ya elegida abre en el saldo).
    if (!id) {
      const inicio = form.dataset.preguntasInicio;
      // DIC.3 (ADR 243 D2): lo dicho o leído ya llenó parte; se abre en lo
      // primero que falta o, con todo, en el resumen (la factura).
      const falta = inicio === 'pendiente' ? lista.find(b => !respondido(b)) : null;
      id = inicio === 'resumen' ? 'resumen'
        : inicio === 'pendiente' ? (falta ? idDe(falta) : 'resumen')
          : (inicio && lista.some(b => idDe(b) === inicio)) ? inicio : idDe(lista[0]);
    }
    const antes = actual;
    actual = id;
    form.dataset.preguntaActual = id;
    // ENT.1 (ADR 218 D3): cada pregunta abre con su bandeja abierta.
    for (const b of form.querySelectorAll('[data-recogida]')) recogerBandeja(b, false, { foco: false });
    // GAS.20b: el dominio que pinta su papel según la pregunta ("cada mes"
    // en cuanto se pregunta cuándo) lo hace antes que el armazón.
    if (papel) form.dispatchEvent(new CustomEvent('preguntas:ir', { detail: { id } }));
    const t = cabTxt.querySelector('[data-preguntas-t]');
    const s = cabTxt.querySelector('[data-preguntas-s]');
    const n = cabTxt.querySelector('[data-preguntas-n]');
    const ctx = cabTxt.querySelector('[data-preguntas-ctx]');
    const opc = cabTxt.querySelector('[data-preguntas-opcional]');
    // La cifra lleva su propia pregunta, al centro: el título no se repite.
    const cifra = id === 'resumen' ? null : todos().find(b => idDe(b) === id && 'cifra' in b.dataset);
    cabTxt.classList.toggle('preguntas__cab--cifra', Boolean(cifra));
    // GAS.15b: la pantalla sin título grande (sus rótulos van adentro).
    const sinTitulo = id !== 'resumen' && todos().some(b => idDe(b) === id && 'tituloOculto' in b.dataset && b.dataset.pregunta);
    cabTxt.classList.toggle('preguntas__cab--sin-titulo', sinTitulo);
    ctx.hidden = true;
    opc.hidden = true;
    btnSaltar.hidden = true;
    // DEU.2: lo que se escribe en el papel no lleva la pregunta abajo (su
    // renglón la dice) y el papel completo tampoco: abajo queda el botón.
    let enPapel = null;
    if (papel) {
      enPapel = id === 'resumen' ? null : todos().find(b => idDe(b) === id && 'papelEscribe' in b.dataset) ?? null;
      escribeAhora = Boolean(enPapel);
      // GUI.3 (ADR 219 D4): con el teclado de letras, la pregunta se ve en la
      // bandeja aunque se escriba en el papel.
      const letrasAhora = usaLetras(id === 'resumen' ? null : todos().find(b => idDe(b) === id));
      form.classList.toggle('form-papel--letras', letrasAhora);
      // AHO.4b (ADR 216): en la tarjeta viva la pregunta se queda abajo.
      // GUI.1 (ADR 219 D1): el papel completo también dice dónde estás ("Todo
      // listo", su título y "Toca un dato para cambiarlo.").
      cabTxt.hidden = Boolean(enPapel) && !viva && !form.classList.contains('form-papel--letras');
      form.classList.toggle('form-papel--escribe', Boolean(enPapel));
      form.classList.toggle('form-papel--listo', id === 'resumen');
      // GAS.20a: cada pantalla empieza con la tira recogida.
      form.classList.remove('form-papel--abierta');
      teclado?.removeAttribute('data-abierta');
      tira?.setAttribute('aria-expanded', 'false');
      if (teclado) teclado.scrollTop = 0;
    }
    if (id === 'resumen') {
      desdeResumen = false;
      grupoPapel = null;
      if (papel) {
        mostrar([pie]);
        letras?.conectar(null);
        ubicarAccion(btnSeguir, null, pieSeguir);
        pieSeguir.removeAttribute('data-pie-vacio');
      } else {
        pintarResumen();
        mostrar([resumen, pie]);
      }
      pintarProgreso(total, total, null);
      n.textContent = '';
      t.textContent = tituloResumen;
      s.textContent = 'Toca un dato para cambiarlo.';
      s.hidden = false;
    } else {
      const bloque = todos().find(b => idDe(b) === id);
      if (!bloque) return;
      const i = lista.indexOf(bloque);
      const opcional = i < 0;
      // Lo opcional se abre entero (la tasa vivía en un plegable), también si
      // vive dentro de uno ("Más opciones" del gasto fijo).
      if (opcional) {
        bloque.querySelectorAll('.form-disclosure__panel').forEach(p => { p.hidden = false; });
        const plegado = bloque.closest('.form-disclosure__panel');
        if (plegado) plegado.hidden = false;
      }
      mostrar(usaLetras(bloque) ? [bloque, pieSeguir, zonaLetras] : [bloque, pieSeguir]);
      letras?.conectar(usaLetras(bloque) ? campoTexto(bloque) : null);
      if (papel) _pintarAtajos(bloque);
      medirTejas(bloque);
      pintarProgreso(opcional ? total : i, total, opcional ? null : bloque.dataset.paso);
      if (pasos || papel) n.textContent = '';
      else n.textContent = opcional ? (nombre ?? '') : `${nombre ? `${nombre} · ` : ''}${i + 1} de ${total}${i + 1 === total ? ' · la última' : ''}`;
      const fuente = opcional ? null : bloque.querySelector('[data-contexto]');
      ctx.innerHTML = fuente ? _copia(fuente) : '';
      ctx.hidden = !ctx.innerHTML;
      t.textContent = bloque.dataset.pregunta || bloque.dataset.tituloOpcional || bloque.dataset.opcional || '';
      // GUI.7 (ADR 219 D9): un término financiero lleva su ⓘ junto a la pregunta.
      const ayuda = papel ? bloque.dataset.ayudaTino : '';
      if (ayuda && form.querySelector(`#${CSS.escape(ayuda)}`)) {
        t.insertAdjacentHTML('beforeend', ` <button type="button" class="preg__que" data-mini-ayuda="${_esc(ayuda)}" aria-label="¿Qué significa?"><svg class="icon" aria-hidden="true"><use href="#i-info"/></svg></button>`);
      }
      s.textContent = bloque.dataset.ayuda || '';
      s.hidden = !bloque.dataset.ayuda;
      // GUA.1 (ADR 217 D2): un opcional también puede saltarse ("Omitir"
      // el nombre de tu Bolsillo): queda sin respuesta y vuelve al resumen.
      const saltable = 'saltar' in bloque.dataset;
      opc.hidden = !saltable;
      btnSaltar.hidden = !saltable;
      btnSaltar.textContent = saltable ? bloque.dataset.saltar : '';
      const destino = destinoDe(bloque);
      const listo = opcional || (desdeResumen && destino === 'resumen');
      // DEU.2 (ADR 208): en el papel, escribir se confirma con "Listo".
      // MCD.1c (ADR 210 D3): la última pregunta con `data-seguir-guarda`
      // dice cómo se guarda ("Guardar efectivo") y guarda al confirmarla.
      const guarda = papel && !opcional && destino === 'resumen' ? bloque.dataset.seguirGuarda : '';
      if (papel) {
        rotularSeguir(bloque, { guarda: Boolean(guarda), listo });
        // GUI.2: un opcional vuelve al papel aun sin escribir: no se ve gris.
        btnSeguir.toggleAttribute('data-vacio-sigue', opcional);
      } else {
        btnSeguir.classList.remove('preguntas__seguir--apagado');
        btnSeguir.innerHTML = _esc(listo ? 'Listo' : (bloque.dataset.seguir || (destino === 'resumen' ? 'Ver el resumen' : 'Siguiente')));
        if (!listo && (destino !== 'resumen' || pasos)) btnSeguir.insertAdjacentHTML('beforeend', '<svg class="icon" aria-hidden="true"><use href="#i-arrow-right"/></svg>');
      }
      // Elegir avanza al tocar: el pie sobra salvo que haya algo que escribir.
      // Con pasos con nombre, también desde el resumen; "Sin empresa" se
      // queda solo en el pie (GF.3, ADR 178 D1). En el papel, igual.
      // GUA.1 (ADR 217 D2): un opcional `data-opcional-elige` se responde
      // eligiendo, como una pregunta: sin "Listo", elegir sigue.
      const eleccion = _esEleccion(bloque)
        && (opcional ? 'opcionalElige' in bloque.dataset : (!desdeResumen || Boolean(pasos) || Boolean(papel)));
      pieSeguir.classList.toggle('preguntas__pie--suave', eleccion && !saltable);
      btnSeguir.hidden = eleccion && saltable;
    }
    const iActual = lista.findIndex(b => idDe(b) === id);
    const anterior = id === 'resumen' ? lista.at(-1) : lista[iActual - 1];
    if (atras) {
      // DEU.2: en el papel se corrige tocando el renglón, sin Atrás.
      atras.hidden = papel ? true : id === 'resumen'
        ? form.dataset.preguntasInicio === 'resumen'
        : !anterior && !desdeResumen;
      atras.setAttribute('aria-label', id === 'resumen' ? 'Volver a la última pregunta' : 'Volver a la pregunta anterior');
    }
    if (cuerpo) cuerpo.scrollTop = 0;
    if (papel) {
      pintarPaso(id, lista);
      // GUI.1 (ADR 219 D1): la pregunta nueva entra desde la derecha y, con
      // "Anterior", desde la izquierda. La fila de paso se queda quieta.
      if (antes !== id) {
        const entra = [...cabTxt.children].filter(el => !el.matches('[data-preguntas-paso-fila]'));
        entra.forEach(el => el.classList.remove('preguntas__entra', 'preguntas__entra--atras'));
        void cabTxt.offsetWidth;
        entra.forEach(el => el.classList.add('preguntas__entra', ...(haciaAtras ? ['preguntas__entra--atras'] : [])));
      }
      haciaAtras = false;
      pintarPapel();
      ajustarTira();
      // GUI.5b (ADR 219 D7): con las letras, si la bandeja no cabe ni con la
      // pregunta en su alto mínimo, empieza abajo: el teclado se ve entero.
      if (teclado && form.classList.contains('form-papel--letras')) {
        teclado.scrollTop = teclado.scrollHeight;
        finTeclado();
      }
      // El renglón de ahora, a la vista dentro del papel.
      const linea = papel.querySelector('.papel__l--on:not([hidden]), [data-pregunta-on]');
      linea?.scrollIntoView?.({ block: 'nearest' });
      if (foco) {
        const campo = enPapel?.querySelector('input:not([type="hidden"]):not([type="radio"]):not([type="checkbox"]), textarea');
        (campo ?? (id === 'resumen' ? papel : t)).focus({ preventScroll: true });
      }
      return;
    }
    // GF.3 (ADR 178 D3): el bloque entra solo (pasa de oculto a visible); la
    // cabecera es la misma, así que su animación se reinicia a mano.
    if (entran.length) {
      entran.forEach(el => el.classList.remove('preguntas__entra'));
      void cabTxt.offsetWidth;
      entran.forEach(el => el.classList.add('preguntas__entra'));
    }
    if (foco) (cifra?.querySelector('[data-cifra-foco]') ?? t).focus({ preventScroll: true });
  };

  /** ¿Falta algo obligatorio en el bloque? Sin decirlo. */
  const falta = (bloque) => [...bloque.querySelectorAll('[required]')].some(c => {
    if (c.type === 'radio') return !bloque.querySelector(`input[name="${CSS.escape(c.name)}"]:checked`);
    // ADR 340: con `data-cero`, $0 es una respuesta; sin nada escrito, no.
    if (c.matches('[data-miles]')) return 'cero' in c.dataset ? desdeMiles(c.value) === null : !((desdeMiles(c.value) ?? 0) > 0);
    return !String(c.value ?? '').trim();
  });
  /** GAS.20a: ¿la pregunta ya tiene respuesta? Sin campos obligatorios, si dice algo. */
  const respondido = (bloque) => !bloque.hidden
    && (bloque.querySelector('[required]') ? !falta(bloque) : Boolean(valorDeBloque(bloque)));

  const respondida = (bloque) => {
    if (!falta(bloque)) return true;
    // La cifra lo dice en su lectura, como Registrar gasto.
    const pmonto = bloque.querySelector('.pmonto');
    if (pmonto) {
      const lee = pmonto.querySelector('.pmonto__lee');
      pmonto.classList.add('pmonto--error');
      lee.classList.remove('pmonto__lee--vacia');
      lee.textContent = bloque.dataset.falta || 'Escribe cuánto. Por ejemplo: 50.000';
      return false;
    }
    mostrarErroresForm(form, [bloque.dataset.falta || 'Responde para seguir.']);
    return false;
  };

  const seguir = () => {
    if (actual === 'resumen') return;
    const bloque = todos().find(b => idDe(b) === actual);
    if (!bloque || !respondida(bloque)) return;
    // ENT.3 (ADR 218 D7): una cantidad fuera de su mínimo o su máximo no
    // sigue; se valida al confirmar, no en cada tecla, y no se borra.
    if (_fueraDeRango(bloque)) return;
    // AHO.4a (ADR 216 D5): el dominio puede decidir otra cosa antes de
    // seguir (la cuenta no alcanza: "Elegir otra cuenta").
    if (papel && !form.dispatchEvent(new CustomEvent('preguntas:seguir', { cancelable: true, detail: { id: actual } }))) return;
    const destino = destinoDe(bloque);
    ir(destino);
    // MCD.1c (ADR 210 D3): una sola pregunta (el efectivo) guarda al confirmarla.
    if (papel && destino === 'resumen' && bloque.dataset.seguirGuarda) {
      if (typeof form.requestSubmit === 'function') form.requestSubmit();
      else form.querySelector('button[type="submit"]')?.click();
    }
  };

  /**
   * Tras elegir, sigue. Con pasos con nombre (GF.3, ADR 178 D2), después de
   * la pausa y solo si la pantalla quedó respondida, sin marcar error: elegir
   * cada cuánto antes del día no es un error. Un segundo toque durante la
   * pausa no salta otra pantalla, y Atrás o un cambio de pantalla la anulan.
   * Sin pasos, como siempre: al momento, después del `change` del toque.
   */
  const seguirTrasElegir = () => {
    // DEU.2: en el papel también se ve lo elegido un instante.
    if (!pasos && !papel) { setTimeout(seguir, 0); return; }
    if (espera) return;
    const desde = actual;
    espera = setTimeout(() => {
      espera = null;
      if (actual !== desde) return;
      const bloque = todos().find(b => idDe(b) === actual);
      if (bloque && !falta(bloque)) seguir();
    }, PAUSA_ELEGIR_MS);
  };

  /** "Sin empresa": la pregunta opcional queda sin respuesta y se sigue. */
  const saltar = () => {
    const bloque = todos().find(b => idDe(b) === actual);
    if (!bloque) return;
    for (const c of bloque.querySelectorAll('input[type="radio"]:checked, input[type="checkbox"]:checked')) {
      c.checked = false;
      c.dispatchEvent(new Event('change', { bubbles: true }));
    }
    // GUA.1 (ADR 217 D2): saltar un opcional de escribir lo deja vacío.
    if ('opcional' in bloque.dataset) {
      for (const c of bloque.querySelectorAll('input[type="text"], textarea')) {
        if (!c.value) continue;
        c.value = '';
        c.dispatchEvent(new Event('input', { bubbles: true }));
        marcarCambios(c);
      }
    }
    // MCD.1d: "Quitar la cuota" apaga su interruptor; sus preguntas se van.
    const quita = bloque.dataset.saltarQuita ? form.querySelector(bloque.dataset.saltarQuita) : null;
    if (quita?.checked) {
      quita.checked = false;
      quita.dispatchEvent(new Event('change', { bubbles: true }));
      marcarCambios(quita);
      grupoPapel = null;
    }
    ir(destinoDe(bloque));
  };

  const volverA = () => {
    const lista = preguntas();
    const fuera = pasosFuera();
    if (actual === 'resumen') return idDe(lista.at(-1));
    // GUA.1 (ADR 217 D2): a un opcional que vino de otro suyo, Atrás vuelve
    // a ese (del nombre al espacio, del espacio a saldo o separado).
    const previo = todos().find(b => !b.hidden && b.dataset.sigueA === actual);
    if (previo) return idDe(previo);
    const i = lista.findIndex(b => idDe(b) === actual);
    if (desdeResumen) return i > 0 && mismoPaso(lista[i], lista[i - 1]) ? idDe(lista[i - 1]) : 'resumen';
    // GUI.6c: lo que respondió la hoja que abrió el formulario se salta.
    const previa = lista.slice(0, Math.max(i, 0)).reverse().find(b => !fuera.includes(idDe(b)));
    return previa ? idDe(previa) : null;
  };
  const volver = () => {
    const id = volverA();
    // GUI.6c: antes de la primera pregunta propia, "Anterior" vuelve a la
    // hoja que abrió el formulario; ella sabe a qué paso.
    if (!id && pasosAntes() > 0 && preguntas().some(b => idDe(b) === actual)) {
      form.dispatchEvent(new CustomEvent('preguntas:antes', { bubbles: true }));
      return;
    }
    if (!id) return;
    // GUI.1 (ADR 219 D1): con "Anterior", la pregunta entra desde la izquierda.
    haciaAtras = true;
    ir(id);
    haciaAtras = false;
  };

  form.addEventListener('click', (e) => {
    if (e.target.closest('[data-papel-tira]')) { abrirPapel(true); return; }
    // GAS.20c: una ficha escribe su cifra en el campo de su pregunta.
    const ficha = e.target.closest('[data-atajo-monto]');
    if (ficha && papel) {
      const campo = ficha.closest('[data-pregunta], [data-opcional]')?.querySelector('input[data-miles], input[data-teclado]');
      if (campo) {
        // ENT.2 y ENT.3: en un número que no es dinero, la ficha escribe la cifra tal cual.
        const n = Number(ficha.dataset.atajoMonto) || 0;
        campo.value = 'teclado' in campo.dataset ? String(n) : miles(n);
        campo.dispatchEvent(new Event('input', { bubbles: true }));
        if (e.isTrusted) marcarCambios(campo);
      }
      return;
    }
    if (e.target.closest('[data-sigues-b]')) { abrirPapel(false); return; }
    if (e.target.closest('[data-preguntas-seguir]')) { seguir(); return; }
    if (e.target.closest('[data-preguntas-saltar]')) { saltar(); return; }
    if (e.target.closest('[data-preguntas-volver]')) { volver(); return; }
    const etapa = e.target.closest('[data-preguntas-paso]');
    if (etapa) { desdeResumen = false; ir(etapa.dataset.preguntasPaso); return; }
    const a = e.target.closest('[data-preguntas-ir]');
    // MCD.1d: un opcional que abre sus propias preguntas.
    const abre = a && papel ? todos().find(b => idDe(b) === a.dataset.preguntasIr)?.dataset.opcionalAbre : '';
    if (abre) {
      const ids = abre.split(/\s+/).filter(Boolean);
      const sw = todos().find(b => idDe(b) === a.dataset.preguntasIr)?.querySelector('input[type="checkbox"]');
      if (sw && !sw.checked) {
        sw.checked = true;
        sw.dispatchEvent(new Event('change', { bubbles: true }));
        if (e.isTrusted) marcarCambios(sw);
      }
      desdeResumen = true;
      grupoPapel = ids;
      ir(ids[0]);
      return;
    }
    if (a) {
      desdeResumen = true;
      grupoPapel = a.dataset.papelDe ? a.dataset.papelDe.split(/\s+/) : null;
      ir(a.dataset.preguntasIr);
      return;
    }
    const avanza = e.target.closest('[data-pregunta-avanza]');
    if (avanza) { estado.id = actual; estado.avanzar = !desdeResumen; estado.alResumen = desdeResumen; return; }
    // Una opción tocada con el dedo responde y sigue (ui/toque.js), salvo en
    // un bloque que no avanza; ahí, solo la opción `data-avanza`.
    const radio = e.target.closest('input[type="radio"]');
    const freno = radio?.closest('[data-avanza], [data-no-avanza]');
    if (radio && esToque(e, radio) && radio.closest('[data-pregunta-on]') && (!freno || 'avanza' in freno.dataset)) {
      seguirTrasElegir();
    }
  }, true);
  // GF.3 (ADR 178 D2): con pasos con nombre, una opción del desplegable de
  // Finko (la frecuencia "Otra") también es elegir. Solo en la pregunta a la
  // vista: el dominio que escribe un `<select>` al abrir no avanza nada.
  form.addEventListener('change', (e) => {
    if (!pasos || !e.target.matches?.('select')) return;
    const bloque = e.target.closest('[data-pregunta]');
    if (bloque?.matches('[data-pregunta-on]') && !e.target.closest('[data-no-avanza]')) seguirTrasElegir();
  });
  if (papel) {
    // DEU.2: lo que se escribe o se elige se ve en el papel al momento; un
    // control que elige fuera del motor (el calendario) avisa con su evento.
    form.addEventListener('input', pintarPapel);
    form.addEventListener('change', pintarPapel);
    // AHO.4b (ADR 216 D14): lo que se escribe en una línea que baja de
    // renglón no lleva saltos y mide lo que su texto.
    const medirLinea = (ta) => {
      ta.style.height = 'auto';
      ta.style.height = `${ta.scrollHeight}px`;
    };
    form.addEventListener('input', (e) => {
      const ta = e.target;
      if (!ta.matches?.('textarea[data-enter-sigue]')) return;
      if (/[\r\n]/.test(ta.value)) ta.value = ta.value.replace(/[\r\n]+/g, ' ');
      medirLinea(ta);
    });
    form.addEventListener('preguntas:ir', () => {
      requestAnimationFrame(() => form.querySelectorAll('[data-pregunta-on] textarea[data-enter-sigue]').forEach(medirLinea));
    });
    form.addEventListener('preguntas:elegido', (e) => {
      if (e.target.closest?.('[data-pregunta-on]')) seguirTrasElegir();
    });
    // GUI.5b (ADR 219 D7): la parte con letras de la pregunta apareció o se
    // fue ("No está aquí"): la pregunta se repinta con o sin el teclado.
    form.addEventListener('preguntas:letras', () => {
      if (actual && actual !== 'resumen') ir(actual, { foco: false });
    });
  }
  form.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter' || e.isComposing || actual === 'resumen') return;
    // AHO.4b: un nombre largo baja de renglón (`textarea[data-enter-sigue]`)
    // y Enter igual sigue.
    if (e.target.matches('textarea:not([data-enter-sigue]), button')) return;
    if (e.target.closest('[data-pregunta-on]')) { e.preventDefault(); seguir(); }
  });
  atras?.addEventListener('click', volver);
  // Un error al guardar lleva a la pregunta de su campo.
  new MutationObserver(() => {
    if (actual !== 'resumen') return;
    const invalido = form.querySelector('[aria-invalid="true"]');
    const bloque = invalido?.closest('[data-pregunta], [data-opcional]');
    if (bloque) { desdeResumen = true; ir(idDe(bloque)); }
  }).observe(form, { attributes: true, subtree: true, attributeFilter: ['aria-invalid'] });

  _controles.set(form, {
    ir: (id) => ir(id),
    // GAS.20g: desde una ficha, como tocar su renglón: al seguir, el resumen.
    irDesdeResumen: (id) => { desdeResumen = true; grupoPapel = null; ir(id); },
    pasos: Boolean(pasos) || Boolean(papel),
    elegido: seguirTrasElegir,
  });
  // Primera vez, o el mismo formulario vuelto a pintar por el dominio.
  if (estado.id && estado.avanzar) {
    const lista = preguntas();
    const i = lista.findIndex(b => idDe(b) === estado.id);
    ir(i >= 0 && i < lista.length - 1 ? idDe(lista[i + 1]) : 'resumen', { foco: true });
  } else if (estado.id && estado.alResumen) {
    ir('resumen');
  } else {
    ir(null, { foco: false });
  }
  estado.avanzar = false;
  estado.alResumen = false;
}

const _controles = new WeakMap();

/**
 * USD.1: lleva un formulario de preguntas ya montado a otra pregunta, como
 * el camino normal (no vuelve al resumen al seguir). Sin preguntas montadas
 * (escritorio), no hace nada.
 * @param {HTMLFormElement} form
 * @param {string} id `data-pregunta-id`.
 */
export function irAPregunta(form, id) {
  _controles.get(form)?.ir(id);
}

/**
 * GAS.20g (ADR 209 D13): lleva un formulario de preguntas ya montado a una
 * pregunta, como si se hubiera tocado su renglón en el resumen: al seguir,
 * vuelve al resumen. Para el dato que no tiene renglón propio en el papel
 * (el día de la cuota va en el de la cuota).
 * @param {HTMLFormElement} form
 * @param {string} id `data-pregunta-id` (o el id que el motor le dio).
 */
export function irAPreguntaDesdeResumen(form, id) {
  _controles.get(form)?.irDesdeResumen(id);
}

/**
 * Lleva un formulario de preguntas recién abierto a la pregunta de un dato:
 * su id (`data-pregunta-id`) o, si es opcional, su rótulo (`data-opcional`).
 * Va por el mismo renglón del papel que se tocaría (`data-preguntas-ir`), así
 * que al seguir vuelve al papel completo; sin renglón, desde el resumen.
 * GAS.15g (el fijo) y GAS.20g (la deuda); MCD.1b (la cuenta) lo comparte.
 * @param {HTMLFormElement|null} form
 * @param {string|undefined} paso
 */
export function abrirEnPaso(form, paso) {
  if (!form || !paso) return;
  const bloque = form.querySelector(`[data-pregunta-id="${CSS.escape(paso)}"]`)
    ?? form.querySelector(`[data-opcional="${CSS.escape(paso)}"]`);
  // MCD.1d: un opcional que abre sus preguntas y ya está puesto (oculto en
  // "Agrega si quieres") va a la primera, por su renglón.
  const abre = bloque?.hidden ? bloque.dataset.opcionalAbre?.split(/\s+/).filter(Boolean)[0] : '';
  const pid = abre || bloque?.dataset.preguntaId;
  if (!pid) return;
  const fila = form.querySelector(`[data-preguntas-ir="${CSS.escape(pid)}"]`);
  if (fila) fila.click();
  else irAPreguntaDesdeResumen(form, pid);
}

/**
 * DEU.2 (ADR 208): arma papel y teclado. El papel (`[data-papel-hoja]`) va
 * en su zona, que se desplaza si no cabe; debajo, la ranura de donde sale, y
 * el teclado de Finko con la pregunta, los bloques y los pies. Los bloques
 * `data-papel-escribe` pasan a su renglón del papel. Los campos ocultos se
 * quedan donde estaban: el `FormData` no cambia.
 * @param {HTMLFormElement} form
 * @param {HTMLElement} hoja
 */
function _armarPapel(form, hoja) {
  hoja.hidden = false;
  hoja.tabIndex = -1;
  if (!hoja.hasAttribute('aria-label')) hoja.setAttribute('aria-label', form.dataset.resumenTitulo || 'Revisa antes de guardar');
  for (const b of form.querySelectorAll('[data-papel-escribe]')) {
    const ranura = hoja.querySelector(`[data-papel-ranura="${CSS.escape(b.dataset.preguntaId ?? '')}"]`);
    if (ranura) ranura.appendChild(b);
  }
  const zona = document.createElement('div');
  zona.className = 'papel-zona';
  hoja.before(zona);
  zona.appendChild(hoja);
  // GAS.20a (ADR 209 D2 y D3): la línea de lo que falta, al final del papel,
  // y la tira en que se recoge cuando no cabe.
  (hoja.querySelector('.papel__hoja') ?? hoja).insertAdjacentHTML('beforeend',
    '<p class="papel__falta" data-papel-falta-linea hidden><span class="papel__falta-ico" aria-hidden="true"></span><span data-papel-falta-t></span></p>');
  zona.insertAdjacentHTML('afterbegin', `
      <button type="button" class="papel-tira" data-papel-tira aria-expanded="false">
        <span class="papel-tira__hoja">
          <span class="papel-tira__teja" data-tira-teja aria-hidden="true"></span>
          <span class="papel-tira__txt"><span class="papel-tira__t" data-tira-t></span><span class="papel-tira__s" data-tira-s></span></span>
          <span class="papel-tira__abre" aria-hidden="true"><svg class="icon" aria-hidden="true"><use href="#i-chevron-up"/></svg></span>
        </span>
      </button>`);
  const ranura = document.createElement('div');
  ranura.className = 'papel-ranura';
  ranura.setAttribute('aria-hidden', 'true');
  const teclado = document.createElement('div');
  teclado.className = 'papel-teclado';
  teclado.setAttribute('role', 'group');
  teclado.setAttribute('aria-labelledby', `${form.id || 'preguntas'}-t`);
  // La mini-hoja se queda en el formulario: se ubica contra la hoja entera.
  for (const el of [...form.children]) {
    if (el === zona || el.matches('input[type="hidden"], .mini-hoja')) continue;
    teclado.appendChild(el);
  }
  teclado.insertAdjacentHTML('afterbegin', `
      <div class="papel-sigues" data-papel-sigues>
        <p class="papel-sigues__txt"><span class="papel-sigues__k">Sigues en</span><span class="papel-sigues__t" data-sigues-t></span></p>
        <button type="button" class="btn papel-sigues__b" data-sigues-b>Elegir<svg class="icon" aria-hidden="true"><use href="#i-chevron-down"/></svg></button>
      </div>`);
  form.append(zona, ranura, teclado);
}

/**
 * GAS.20a (ADR 209 D2): lo que falta en una línea: "Falta la categoría",
 * "Falta qué es y cuándo se paga", "Falta a, b y c", "Falta cuánto debes, la
 * cuota y su día".
 * @param {string[]} lista
 * @returns {string} '' si no falta nada.
 */
export function faltaEnPalabras(lista) {
  const u = [...new Set(lista.filter(Boolean))];
  if (!u.length) return '';
  // Si el último ya lleva su "y" ("la cuota y su día"), va tras una coma.
  const y = / y /.test(u.at(-1)) ? ', ' : ' y ';
  return `Falta ${u.length > 1 ? `${u.slice(0, -1).join(', ')}${y}${u.at(-1)}` : u[0]}`;
}

/**
 * GAS.20c (ADR 209 D5): las fichas de un bloque de dinero, desde su
 * `data-atajos` (JSON `[{ t, v }]`): "La cuota $410.000". Sin fichas, el
 * riel no se ve. AHO.4d: `cero: true` deja una ficha de $0 ("Nada todavía").
 * ENT.2 y ENT.3 (ADR 218): en un número que no es dinero (`data-teclado`) la
 * ficha dice su cifra con su unidad (`u`: "0 %", "12 meses") y el cero vale.
 * @param {HTMLElement} bloque
 */
function _pintarAtajos(bloque) {
  const riel = bloque.querySelector('[data-atajos-de]');
  if (!riel) return;
  let atajos = [];
  try { atajos = JSON.parse(bloque.dataset.atajos || '[]'); } catch { atajos = []; }
  const numero = Boolean(bloque.querySelector('input[data-teclado]'));
  const validos = atajos.filter(a => a && a.t && (Number(a.v) > 0 || ((a.cero === true || numero) && Number(a.v) === 0)));
  const dice = (a) => numero ? `${String(Number(a.v)).replace('.', ',')}${a.u ?? ''}` : f(Number(a.v));
  riel.innerHTML = validos.map(a => `<button type="button" class="atajo-monto" data-atajo-monto="${Number(a.v)}"><span class="atajo-monto__k">${_esc(a.t)}</span><span class="atajo-monto__v">${_esc(dice(a))}</span></button>`).join('');
  riel.hidden = validos.length === 0;
}

/**
 * ENT.2 (ADR 218 D5): la tasa con su "%" y su unidad pegados a la cifra
 * ("28,5 % E.A.", que aparecen con la primera tecla) y su lectura debajo. El
 * campo es el mismo: lo que se ve y lo que se guarda quedan separados.
 * @param {HTMLInputElement} input
 * @returns {HTMLElement} donde va la lectura.
 */
export function vestirCifra(input) {
  const caja = document.createElement('span');
  caja.className = 'kp-cifra';
  input.before(caja);
  caja.append(input);
  // ENT.3: una cantidad dice su unidad en singular o plural ("1 cuota", "24 cuotas").
  const cantidad = input.dataset.teclado === 'entero' ? UNIDADES_CANTIDAD[input.dataset.tecladoUnidad] : null;
  const unidad = () => (cantidad ? (input.value.trim() === '1' ? cantidad.una : cantidad.varias) : UNIDADES_TASA[input.dataset.tecladoUnidad]?.corta ?? '%');
  caja.insertAdjacentHTML('beforeend', `<span class="kp-cifra__u" aria-hidden="true">${_esc(unidad())}</span>`);
  if (cantidad) input.addEventListener('input', () => { caja.querySelector('.kp-cifra__u').textContent = unidad(); });
  caja.insertAdjacentHTML('afterend', `<p class="kp-cifra__lee" id="${_esc(input.id || 'tasa')}-lee" aria-live="polite"></p>`);
  input.setAttribute('aria-describedby', [input.getAttribute('aria-describedby'), `${input.id || 'tasa'}-lee`].filter(Boolean).join(' '));
  return caja.nextElementSibling;
}

/**
 * ENT.3 (ADR 218 D7): ¿la cantidad escrita se sale de su `min` o su `max`?
 * Si se sale, el campo va en ámbar y la bandeja dice qué hacer ("600 cuotas
 * es lo máximo."); al escribir otra vez, el aviso se va.
 * @param {HTMLElement} bloque
 * @returns {boolean}
 */
function _fueraDeRango(bloque) {
  const campo = bloque.querySelector('input[data-teclado="entero"][min], input[data-teclado="entero"][max]');
  if (!campo) return false;
  const v = campo.value.trim();
  const n = Number(v);
  const min = campo.hasAttribute('min') ? Number(campo.getAttribute('min')) : -Infinity;
  const max = campo.hasAttribute('max') ? Number(campo.getAttribute('max')) : Infinity;
  const u = UNIDADES_CANTIDAD[campo.dataset.tecladoUnidad];
  const nombre = (k) => (u ? ` ${k === 1 ? u.una : u.varias}` : '');
  let texto = '';
  if (v !== '' && Number.isFinite(n)) {
    if (n > max) texto = `${max}${nombre(max)} es lo máximo.`;
    else if (n < min) texto = `Lo mínimo es ${min}${nombre(min)}.`;
  }
  let aviso = bloque.querySelector('[data-rango-aviso]');
  if (!aviso && texto) {
    const zona = campo.closest('.form-group')?.querySelector('.kp-zona') ?? null;
    const p = document.createElement('p');
    p.className = 'aviso-ambar kp-cifra__rango';
    p.setAttribute('role', 'status');
    p.dataset.rangoAviso = '';
    if (zona) zona.before(p); else campo.closest('.kp-cifra, .form-group')?.after(p);
    aviso = p;
    campo.addEventListener('input', () => {
      p.hidden = true;
      campo.closest('.form-group')?.classList.remove('form-group--ambar');
    });
  }
  if (aviso) {
    aviso.textContent = texto;
    aviso.hidden = !texto;
  }
  campo.closest('.form-group')?.classList.toggle('form-group--ambar', Boolean(texto));
  return Boolean(texto);
}

/** ¿La pregunta se responde eligiendo (y avanza al tocar)? */
function _esEleccion(bloque) {
  if ('noAvanza' in bloque.dataset) return false;
  // DEU.2: `data-elige`, un control que elige fuera del motor (el calendario).
  return Boolean(bloque.querySelector('input[type="radio"], [data-pregunta-avanza]')) || bloque.dataset.control === 'dia' || 'elige' in bloque.dataset;
}

/**
 * El dinero de un bloque `data-cifra` vestido como el monto de Registrar
 * gasto (GF.1): el mismo campo `data-miles`, dentro de la cifra grande que
 * crece con lo escrito; su rótulo y su caja de siempre quedan ocultos.
 * @param {HTMLElement} bloque
 * @param {HTMLInputElement} campo
 */
function _montarCifra(bloque, campo) {
  const id = campo.id || `cifra-${Math.random().toString(36).slice(2, 8)}`;
  campo.id = id;
  bloque.insertAdjacentHTML('afterbegin', `
      <div class="pmonto form-group">
        <label class="pmonto__q" id="${_esc(id)}-q" for="${_esc(id)}" tabindex="-1" data-cifra-foco>${_esc(bloque.dataset.pregunta || '¿Cuánto?')}</label>
        <span class="pmonto__v" data-cabe="monto">
          <span class="pmonto__signo" aria-hidden="true">$</span>
          <span class="pmonto__caja" data-valor="0"></span>
        </span>
        <p class="pmonto__lee" id="${_esc(id)}-lee" aria-live="polite"></p>
      </div>`);
  const pmonto = bloque.querySelector('.pmonto');
  const caja = pmonto.querySelector('.pmonto__caja');
  caja.appendChild(campo);
  campo.classList.remove('input', 'input--big-amount');
  campo.classList.add('pmonto__in');
  campo.size = 1;
  campo.setAttribute('enterkeyhint', 'next');
  campo.setAttribute('aria-describedby', `${id}-lee`);
  bloque.querySelectorAll(`label[for="${CSS.escape(id)}"]:not(.pmonto__q), .monto-hero__box`)
    .forEach(el => { el.hidden = true; });

  bloque.insertAdjacentHTML('beforeend', `<div class="kp-zona" data-kp-zona>${htmlTecladoFinko({ sistema: false })}</div>`);
  montarTecladoFinko(bloque.querySelector('[data-kp-zona]'), campo, pmonto.querySelector('.pmonto__lee'), {
    vacio: 'Márcalo con el teclado de abajo',
    sistema: false,
  });
  const pintar = () => {
    caja.dataset.valor = campo.value || '0';
    pmonto.classList.toggle('pmonto--vacio', !campo.value);
    pmonto.classList.toggle('pmonto--largo', campo.value.length > 9);
    pmonto.classList.remove('pmonto--error');
    ajustarCifra(pmonto.querySelector('.pmonto__v'));
  };
  campo.addEventListener('input', pintar);
  pintar();
}

/**
 * El selector de día: 31 botones y "Último día del mes" sobre el campo de
 * siempre. Tocar un día responde y sigue, salvo dentro de un bloque
 * `data-no-avanza`. Con pasos con nombre, sigue como cualquier elección
 * (GF.3, ADR 178 D2: la pausa y la pantalla respondida).
 * @param {HTMLElement} bloque el `[data-control="dia"]`
 */
function _montarDia(bloque) {
  const campo = bloque.querySelector('input');
  if (!campo || bloque.querySelector('.dias')) return;
  campo.type = 'hidden';
  const boton = (v, t, ancho = false) => `<button type="button" class="dia${ancho ? ' dia--ancho' : ''}" data-dia="${v}" aria-pressed="false">${t}</button>`;
  // TEL.1b (ADR 199 D8): la rejilla va dentro de un contenedor que mide su
  // ancho; con menos de 332 px pasa a seis columnas (cada día, 44 o más).
  campo.insertAdjacentHTML('afterend', `
      <div class="dias">
        <div class="dias__rejilla" role="group" aria-label="Día del mes">
          ${Array.from({ length: 31 }, (_, i) => boton(i + 1, i + 1)).join('')}
          ${boton(31, 'Último día del mes', true)}
        </div>
      </div>`);
  const pintar = () => {
    const v = Number(campo.value);
    const botones = [...bloque.querySelectorAll('[data-dia]')];
    // El 31 se marca como "Último día del mes".
    botones.forEach((b, i) => b.setAttribute('aria-pressed', String(v > 0 && (v === 31 ? i === 31 : Number(b.dataset.dia) === v))));
  };
  bloque.addEventListener('click', (e) => {
    const b = e.target.closest('[data-dia]');
    if (!b) return;
    campo.value = b.dataset.dia;
    campo.dispatchEvent(new Event('input', { bubbles: true }));
    campo.dispatchEvent(new Event('change', { bubbles: true }));
    if (e.isTrusted) marcarCambios(campo);
    pintar();
    if (bloque.closest('[data-no-avanza]')) return;
    const form = bloque.closest('form');
    const control = form && _controles.get(form);
    if (control?.pasos) { control.elegido(); return; }
    form?.querySelector('[data-preguntas-seguir]')?.click();
  });
  pintar();
}
