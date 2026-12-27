/**
 * gastos/detalle.js - la hoja de un gasto (ADR 119 D2, MV2.3 tanda 4).
 *
 * Hasta acá la hoja de la fila copiaba lo que la fila ya decía y sus tres
 * botones (ADR 098 D4). La pantalla "Detalle de un gasto" del canvas pide lo
 * que se viene a preguntar al tocar un gasto: de qué cuenta salió, cómo va el
 * límite de su categoría ese mes, cuántos gastos más hay de esa categoría y qué
 * pasa si se borra. Se arma acá, con los datos del gasto y no del DOM.
 *
 * Las acciones viajan por `registrar-abrir`, el mismo puente de la hoja
 * genérica: cierra la hoja y recién ahí abre el formulario o la confirmación.
 *
 * Puede leer S. No puede mutarlo.
 */

import { S } from '../../core/state.js';
import { f, hoy, formateadorFecha, esc as _esc } from '../../infra/utils.js';
import { icon, tejaCategoria } from '../../infra/icons.js';
import { SALDO_MASCARA_CUENTA } from '../../infra/render.js';
import { iconoDeCategoriaGasto, tonoDeCategoria } from '../../core/constants.js';
import { calcularProgreso, cubreLaCategoria, presupuestosActivos } from '../presupuesto/logic.js';
import { iconoPorOrigen, deltasPorEdicionDeGasto, horaDicha } from './logic.js';
import { mismaOperacion } from '../../infra/deshacer.js';
import { caracterDeGasto, aprendidosDe } from '../../infra/hormiga.js';
import { naturalezaDeGasto, NATURALEZA_GASTO } from '../../infra/naturaleza.js';
import { montosOcultos } from '../../infra/privacidad.js';

const _MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio',
  'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];

/** Fecha ISO de hace `dias` días, en hora local. */
function _isoHace(dias) {
  const d = new Date();
  d.setDate(d.getDate() - dias);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/**
 * "Ayer, martes 27 de octubre": hoy y ayer se nombran; el año, solo si no es
 * el actual. Mediodía UTC para que el día no se corra en GMT-5.
 *
 * @param {string} iso 'YYYY-MM-DD'
 * @returns {string}
 */
export function cuandoGasto(iso) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso ?? '')) return '';
  const opciones = { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' };
  if (iso.slice(0, 4) !== hoy().slice(0, 4)) opciones.year = 'numeric';
  const fecha = formateadorFecha('es-CO', opciones).format(new Date(`${iso}T12:00:00Z`)).replace(/,/g, '');
  if (iso === hoy()) return `Hoy, ${fecha}`;
  if (iso === _isoHace(1)) return `Ayer, ${fecha}`;
  return fecha.charAt(0).toUpperCase() + fecha.slice(1);
}

/**
 * "¿Fue una necesidad o un deseo?" en el gasto (SUS.2d; GAS.5c, ADR 162 D2):
 * dice qué es este gasto para Finko y deja corregirlo con un toque. La
 * respuesta vale solo para este gasto, no para su concepto. El pago de un fijo
 * o de una deuda no lo trae: no es una compra. Lo guarda la acción
 * `gasto-caracter` (index.js).
 *
 * @param {import('../../core/state.js').Gasto} gasto
 * @returns {string}
 */
export function htmlCaracterGasto(gasto) {
  const naturaleza = naturalezaDeGasto(gasto);
  if (naturaleza !== NATURALEZA_GASTO.CONSUMO && naturaleza !== NATURALEZA_GASTO.CONSUMO_TARJETA) return '';
  const caracter = caracterDeGasto(gasto, S.categoriasPersonalizadas ?? [], aprendidosDe(S.config));
  const estado = {
    // GAS.11b (ADR 186 D5): el carácter no decide si es hormiga.
    gusto:     'Este gasto fue un deseo.',
    necesidad: 'Este gasto fue una necesidad.',
    depende:   'Todavía no dice si fue una necesidad o un deseo.',
  }[caracter];
  const boton = (respuesta, texto) => `
        <button type="button" class="btn btn-secondary btn-sm" data-action="gasto-caracter" data-id="${_esc(gasto.id)}"
                data-respuesta="${respuesta}" aria-pressed="${caracter === respuesta}">${texto}</button>`;
  return `
    <div class="detalle-gasto__caracter" role="group" aria-labelledby="detalle-caracter-t">
      <p class="detalle-gasto__caracter-t" id="detalle-caracter-t">¿Fue una necesidad o un deseo?</p>
      <p class="detalle-gasto__caracter-s">${_esc(estado)}</p>
      <div class="detalle-gasto__caracter-botones">${boton('necesidad', 'Necesidad')}${boton('gusto', 'Deseo')}
      </div>
    </div>`;
}

/**
 * LEC.5b ([ADR 232](../../../docs/DECISIONS/232-guardar-documentos-en-el-telefono.md)
 * D6): el gasto que se registró desde un recibo escaneado lo abre. Pasa por
 * `registrar-abrir` a la hoja del escáner, sin importar `documentos/`.
 *
 * @param {import('../../core/state.js').Gasto} gasto
 * @returns {string} '' si el gasto no tiene documento.
 */
export function htmlDocumentoDelGasto(gasto) {
  if (!gasto?.adjuntoId) return '';
  return `
    <button type="button" class="detalle-gasto__ver detalle-gasto__documento" data-action="registrar-abrir"
            data-target-action="escanear-ver-documento" data-id="${_esc(gasto.adjuntoId)}">
      <span class="detalle-gasto__ver-textos">
        <span class="detalle-gasto__ver-titulo">Ver el documento</span>
        <span class="detalle-gasto__ver-sub">El recibo con que lo registraste</span>
      </span>
      ${icon('chevron-right')}
    </button>`;
}

/**
 * Lo que la ficha editable del teléfono conserva de la hoja (FORM.2d, ADR
 * 142 D6): cómo va el límite de su categoría ese mes. GAS.15f (ADR 194 D1):
 * lo de hormiga va en el papel y la salida a Movimientos al pie
 * (`htmlSalidaFichaGasto`). LEC.5b: el documento del recibo, si lo tiene.
 *
 * @param {import('../../core/state.js').Gasto} gasto
 * @returns {string}
 */
export function htmlExtrasDetalleGasto(gasto) {
  const oculto = montosOcultos();
  const m = (n) => (oculto ? SALDO_MASCARA_CUENTA : f(n));
  const catKey = gasto.categoria ?? 'Otros';
  const anio = Number(String(gasto.fecha).slice(0, 4));
  const mesNum = Number(String(gasto.fecha).slice(5, 7));
  const mes = _MESES[mesNum - 1] ?? '';
  const tope = presupuestosActivos(S.presupuestos).find(p => cubreLaCategoria(p, catKey));
  const limite = tope
    ? (() => {
        const { gastado, asignado } = calcularProgreso(tope, S.gastos ?? [], anio, mesNum);
        return `<p class="detalle-gasto__limite">${_esc(tope.categoria)} lleva <strong>${m(gastado)}</strong> de su límite de ${m(asignado)} en ${mes}.</p>`;
      })()
    : '';
  return limite + htmlDocumentoDelGasto(gasto);
}

/**
 * GAS.15f ([ADR 194](../../../docs/DECISIONS/194-el-historial-del-lienzo.md)
 * D1): la salida de la ficha, como el lienzo: "Ver los 2 gastos de Café en
 * Movimientos", con los gastos de su categoría en su mes. Abre Movimientos con
 * la categoría y el mes puestos.
 *
 * @param {import('../../core/state.js').Gasto} gasto
 * @returns {string}
 */
export function htmlSalidaFichaGasto(gasto) {
  const catKey = gasto.categoria ?? 'Otros';
  const cat = _esc(catKey);
  const anio = Number(String(gasto.fecha).slice(0, 4));
  const mesNum = Number(String(gasto.fecha).slice(5, 7));
  const prefijo = String(gasto.fecha).slice(0, 7);
  const ultimo = new Date(anio, mesNum, 0).getDate();
  const n = (S.gastos ?? []).filter(g => (g.categoria ?? 'Otros') === catKey && String(g.fecha ?? '').startsWith(prefijo)).length;
  const texto = n <= 1 ? `Ver el gasto de ${cat} en Movimientos` : `Ver los ${n} gastos de ${cat} en Movimientos`;
  return `
    <button type="button" class="detalle-gasto__ver detalle-gasto__ver--enlace ficha__salida" data-action="gasto-ver-categoria"
            data-categoria="${cat}" data-desde="${prefijo}-01" data-hasta="${prefijo}-${String(ultimo).padStart(2, '0')}">${texto}${icon('chevron-right')}</button>`;
}

/**
 * HTML de la hoja de un gasto. El título lleva el id que nombra a la hoja
 * (`#modal-detalle-fila`, `aria-labelledby`).
 *
 * MOV.3 (ADR 154 D1): abierta desde Movimientos, el botón de abajo es
 * "Deshacer movimiento" (`deshacer-movimiento`), que quita también las otras
 * partes de un pago repartido. Desde Gastos sigue "Borrar este gasto".
 *
 * @param {import('../../core/state.js').Gasto} gasto
 * @param {{ desdeMovimientos?: boolean }} [opciones]
 * @returns {string}
 */
export function htmlDetalleGasto(gasto, { desdeMovimientos = false } = {}) {
  const oculto = montosOcultos();
  const m = (n) => (oculto ? SALDO_MASCARA_CUENTA : f(n));
  const id = _esc(gasto.id);
  const catKey = gasto.categoria ?? 'Otros';
  const cat = _esc(catKey);
  const simbolo = iconoPorOrigen(gasto, S.compromisos, S.categoriasPersonalizadas)
    ?? iconoDeCategoriaGasto(catKey, S.categoriasPersonalizadas);

  const cuenta = (S.cuentas ?? []).find(c => c.id === gasto.cuentaId)?.nombre ?? '';
  // GAS.14c (ADR 189 D3): una compra con tarjeta dice con cuál.
  const tarjeta = !cuenta && gasto.consumoTC ? (S.compromisos ?? []).find(c => c.id === gasto.compromisoId)?.descripcion ?? '' : '';
  const nota = [gasto.descripcion?.trim(), gasto.nota?.trim()].filter(Boolean).join(' · ');
  const datos = [
    cuenta && ['Salió de', cuenta],
    tarjeta && ['Con la tarjeta', tarjeta],
    gasto.compra?.negocio && ['Negocio', gasto.compra.negocio],
    nota && ['Nota', nota],
    ['Categoría', catKey],
    // ADR 258 D2: lo de la factura que la persona usa, solo si existe.
    gasto.compra?.hora && ['Hora', horaDicha(gasto.compra.hora)],
    gasto.compra?.pagaste > 0 && ['Pagaste con', `${m(gasto.compra.pagaste)}${gasto.compra.pagaste > gasto.monto ? `, te devolvieron ${m(gasto.compra.pagaste - gasto.monto)}` : ''}`],
    gasto.compra?.factura && ['Factura', `N.º ${gasto.compra.factura}`],
    gasto.compra?.nit && ['NIT', gasto.compra.nit],
  ].filter(Boolean).map(([k, v]) => `
      <div class="detalle-gasto__dato"><dt>${k}</dt><dd>${_esc(v)}</dd></div>`).join('');

  // El mes del gasto, no el actual: un gasto de septiembre habla de septiembre.
  const anio = Number(String(gasto.fecha).slice(0, 4));
  const mesNum = Number(String(gasto.fecha).slice(5, 7));
  const mes = _MESES[mesNum - 1] ?? '';
  const prefijo = String(gasto.fecha).slice(0, 7);
  const ultimo = new Date(anio, mesNum, 0).getDate();

  const tope = presupuestosActivos(S.presupuestos).find(p => cubreLaCategoria(p, catKey));
  const limite = tope
    ? (() => {
        const { gastado, asignado } = calcularProgreso(tope, S.gastos ?? [], anio, mesNum);
        return `
      <p class="detalle-gasto__limite">${_esc(tope.categoria)} lleva <strong>${m(gastado)}</strong> de su límite de ${m(asignado)} en ${mes}.
        <a class="link" href="#presupuesto" data-action="ir-a-seccion" data-target="presupuesto">Ver límite</a></p>`;
      })()
    : '';

  const delMes = (S.gastos ?? []).filter(g => g.fecha?.startsWith(prefijo) && (g.categoria ?? 'Otros') === catKey).length;
  const cuantos = delMes === 1 ? `El único gasto de ${cat} en ${mes}` : `Los ${delMes} gastos de ${cat} en ${mes}`;

  // Lo que dice la confirmación, dicho antes: borrar devuelve el monto a su
  // cuenta (un gasto importado no mueve saldos, HF.0c).
  const devuelve = Object.entries(deltasPorEdicionDeGasto(gasto, null));
  // MOV.3: deshacer puede llevarse otras partes (un pago repartido): la
  // confirmación dice lo que vuelve a cada cuenta.
  // MOV.3b: borrar desde Gastos también se lleva las otras partes.
  const repartido = (S.gastos ?? []).filter(g => mismaOperacion(gasto, g)).length > 1;
  const alBorrar = desdeMovimientos || repartido
    ? 'Te pediremos confirmar y te diremos qué vuelve a cada cuenta.'
    : devuelve.length === 1 && cuenta
      ? `Te pediremos confirmar. Los ${m(devuelve[0][1])} vuelven a ${_esc(cuenta)}.`
      : 'Te pediremos confirmar.';

  const boton = (accion, etiqueta, simboloBtn, clase = 'btn-secondary') => `
        <button type="button" class="btn ${clase} detalle-fila__accion"
                data-action="registrar-abrir" data-target-action="${accion}" data-id="${id}">
          <svg class="icon" aria-hidden="true"><use href="#${simboloBtn}"/></svg>${etiqueta}</button>`;

  return `
    <div class="detalle-fila__cabeza">
      <div class="detalle-fila__icono" aria-hidden="true">${tejaCategoria(simbolo, 'gastos', tonoDeCategoria(gasto.categoria ?? 'Otros'))}</div>
      <div class="detalle-fila__textos">
        <h2 class="detalle-fila__titulo" id="detalle-fila-titulo">${cat}</h2>
      </div>
    </div>
    <div class="detalle-gasto__monto">
      <p class="detalle-fila__monto" data-cabe="tarjeta">${m(Number(gasto.monto) || 0)}</p>
      <p class="detalle-fila__cuando">${_esc(cuandoGasto(gasto.fecha))}</p>
    </div>
    <dl class="detalle-gasto__datos">${datos}
    </dl>${limite}${htmlCaracterGasto(gasto)}${htmlDocumentoDelGasto(gasto)}
    <div class="detalle-fila__acciones detalle-gasto__acciones">${boton('repetir-gasto', 'Repetir este gasto', 'i-recurring')}${boton('editar-gasto', 'Editar', 'i-edit')}
    </div>
    <button type="button" class="detalle-gasto__ver" data-action="gasto-ver-categoria"
            data-categoria="${cat}" data-desde="${prefijo}-01" data-hasta="${prefijo}-${String(ultimo).padStart(2, '0')}">
      <span class="detalle-gasto__ver-textos">
        <span class="detalle-gasto__ver-titulo">${cuantos}</span>
        <span class="detalle-gasto__ver-sub">Se abre Movimientos con el filtro puesto</span>
      </span>
      ${icon('chevron-right')}
    </button>
    <div class="detalle-fila__peligro">${desdeMovimientos
      ? boton('deshacer-movimiento', 'Deshacer movimiento', 'i-trash', 'btn-ghost detalle-fila__accion--peligro')
      : boton('eliminar-gasto', 'Borrar este gasto', 'i-trash', 'btn-ghost detalle-fila__accion--peligro')}
      <p class="detalle-gasto__al-borrar">${alBorrar}</p>
    </div>`;
}
