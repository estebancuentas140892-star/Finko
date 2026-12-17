/**
 * categorias-view.js - "Tus categorías" en Ajustes (MEJ.3b y 3c, ADR 229 D3
 * a D5): la lista de las propias, su ficha para cambiar nombre e ícono,
 * archivarla o borrarla, y la hoja de una nueva. Las de Finko no se tocan.
 *
 * Solo HTML: las acciones viven en `categorias.js`. Lee `S` como el resto de
 * las vistas de Ajustes.
 */

import { S } from '../../core/state.js';
import { CATEGORIAS_GASTO_USUARIO, CATEGORIAS_AGENDA, ICONOS_CATEGORIA_PERSONALIZADA, ICONOS_CATEGORIA_GASTO_PROPIA } from '../../core/constants.js';
import { esc as _esc, f } from '../../infra/utils.js';
import { icon, tejaCategoria } from '../../infra/icons.js';
import { renderIconoPicker } from '../../infra/icon-picker.js';
import { usosDeCategoria, textoUsos, destinosDeCategoria } from '../../infra/categorias-propias.js';

const _SECCION = { gasto: 'Gastos', fijo: 'Gastos fijos' };
const _seccion = (c) => (c?.seccion === 'fijo' ? 'fijo' : 'gasto');
const _iconos = (seccion) => (seccion === 'fijo' ? ICONOS_CATEGORIA_PERSONALIZADA : ICONOS_CATEGORIA_GASTO_PROPIA);

/** Las propias, primero las activas, cada grupo por nombre. */
function _propias() {
  return [...(S.categoriasPersonalizadas ?? [])]
    .sort((a, b) => Number(!!a.archivada) - Number(!!b.archivada) || a.nombre.localeCompare(b.nombre, 'es'));
}

/** La línea de estado de la fila de Ajustes en el teléfono. */
export function estadoCategorias() {
  const n = (S.categoriasPersonalizadas ?? []).length;
  return n === 0 ? 'Solo las de Finko' : `${n} ${n === 1 ? 'tuya' : 'tuyas'}`;
}

/** El bloque de Ajustes. */
export function htmlCategorias() {
  const propias = _propias();
  const nativas = CATEGORIAS_GASTO_USUARIO.length + CATEGORIAS_AGENDA.length;
  const filas = propias.map(c => {
    const usos = usosDeCategoria(c.nombre, S);
    const nombre = _esc(c.nombre);
    const sub = [c.archivada ? 'Archivada' : _SECCION[_seccion(c)], textoUsos(usos)].join(' · ');
    return `
        <li>
          <button type="button" class="cats-propias__fila${c.archivada ? ' cats-propias__fila--archivada' : ''}"
                  data-action="categoria-propia-abrir" data-id="${_esc(c.id)}" aria-label="${nombre}: ${_esc(sub)}">
            ${tejaCategoria(c.icono, 'gastos')}
            <span class="cats-propias__textos">
              <span class="cats-propias__nombre">${nombre}</span>
              <span class="cats-propias__sub">${_esc(sub)}</span>
            </span>
            ${icon('chevron-right', 'icon icon--sm cats-propias__flecha')}
          </button>
        </li>`;
  }).join('');
  return `
    <section class="config-section config-section--categorias" aria-labelledby="config-categorias-title">
      <h2 class="config-section__title" id="config-categorias-title">Tus categorías</h2>
      ${propias.length
        ? `<ul class="cats-propias">${filas}
      </ul>`
        : '<p class="cats-propias__vacio">Todavía no has creado categorías. Puedes crearlas aquí o al anotar un gasto.</p>'}
      <button type="button" class="btn btn-secondary cats-propias__nueva" data-action="categoria-propia-nueva">${icon('plus')}Nueva categoría</button>
      <p class="form-hint">Las ${nativas} categorías de Finko están protegidas: no se cambian ni se borran. Las tuyas puedes cambiarlas, archivarlas o borrarlas sin perder ningún registro.</p>
    </section>`;
}

/** Cabecera de una hoja de categorías, con el título que la nombra. */
function _cabeza(titulo, teja = '') {
  return `
    <div class="ficha-fijo__cab">
      ${teja}
      <div class="ficha-fijo__cab-txt">
        <h2 class="detalle-fila__titulo ficha-fijo__titulo" id="detalle-fila-titulo">${_esc(titulo)}</h2>
      </div>
    </div>`;
}

/** Campo del nombre, compartido por la nueva y la ficha. */
function _campoNombre(valor = '') {
  return `
      <div class="form-group">
        <label for="cat-propia-nombre" class="label">Nombre</label>
        <input id="cat-propia-nombre" name="nombre" class="input" type="text" data-texto="entidad"
               value="${_esc(valor)}" placeholder="Ej. Gimnasio" autocomplete="off" enterkeyhint="done" maxlength="40" />
      </div>`;
}

/** La hoja de una categoría nueva (D3). */
export function htmlNuevaCategoria() {
  const opciones = Object.entries(_SECCION).map(([id, nombre], i) => `
          <label class="familia-segmento__op"><input class="sr-only" type="radio" name="seccion" value="${id}"${i === 0 ? ' checked' : ''} /><span>${_esc(nombre)}</span></label>`).join('');
  return `
    ${_cabeza('Nueva categoría')}
    <form id="form-cat-propia" class="cats-ficha" novalidate data-modo="nueva">
      ${_campoNombre()}
      <fieldset class="form-group cats-ficha__seccion">
        <legend class="label">¿Dónde la usas?</legend>
        <div class="familia-segmento cats-ficha__segmento">${opciones}
        </div>
      </fieldset>
      ${renderIconoPicker(_iconos('gasto'), { id: 'cat-propia-icono', nombreCampo: 'icono', label: 'Ícono', abierto: true })}
      <div class="modal__footer modal__footer--principal">
        <button type="submit" class="btn btn-primary">${icon('check-circle')}Crear categoría</button>
      </div>
    </form>`;
}

/**
 * La ficha de una propia (D3 a D5): cambiar nombre e ícono, y archivarla o
 * borrarla.
 * @param {{ id: string, nombre: string, icono: string, seccion?: string, archivada?: boolean }} c
 */
export function htmlFichaCategoria(c) {
  const usos = usosDeCategoria(c.nombre, S);
  const sub = `${_SECCION[_seccion(c)]} · ${textoUsos(usos)}`;
  return `
    ${_cabeza(c.nombre, tejaCategoria(c.icono, 'gastos'))}
    <p class="cats-ficha__sub">${_esc(c.archivada ? `Archivada · ${textoUsos(usos)}` : sub)}</p>
    <form id="form-cat-propia" class="cats-ficha" novalidate data-modo="editar" data-id="${_esc(c.id)}">
      ${_campoNombre(c.nombre)}
      ${renderIconoPicker(_iconos(_seccion(c)), { id: 'cat-propia-icono', nombreCampo: 'icono', label: 'Ícono', valorActual: c.icono, abierto: true })}
      ${usos.total ? `<p class="form-hint">Si cambias el nombre, ${_esc(textoUsos(usos))} pasan al nombre nuevo.</p>` : ''}
      <div class="modal__footer modal__footer--principal">
        <button type="submit" class="btn btn-primary">${icon('check-circle')}Guardar cambios</button>
      </div>
    </form>
    <div class="cats-ficha__acciones">
      ${c.archivada
        ? `<button type="button" class="btn btn-secondary" data-action="categoria-propia-reactivar" data-id="${_esc(c.id)}">${icon('refresh')}Reactivar</button>`
        : `<button type="button" class="btn btn-secondary" data-action="categoria-propia-archivar" data-id="${_esc(c.id)}">${icon('archive')}Archivar</button>`}
      <button type="button" class="btn btn-ghost cats-ficha__borrar" data-action="categoria-propia-borrar" data-id="${_esc(c.id)}">${icon('trash')}Borrar</button>
    </div>`;
}

/**
 * Borrar una propia que tiene registros (D5): pasarlos a otra o archivarla.
 * @param {{ id: string, nombre: string, icono: string, seccion?: string }} c
 */
export function htmlBorrarCategoria(c) {
  const usos = usosDeCategoria(c.nombre, S);
  const destinos = destinosDeCategoria(c, S.categoriasPersonalizadas ?? []);
  const limite = (S.presupuestos ?? []).find(p => p.categoria === c.nombre);
  const opciones = destinos.map(d => `<option value="${_esc(d)}">${_esc(d)}</option>`).join('');
  return `
    ${_cabeza(`Borrar ${c.nombre}`, tejaCategoria(c.icono, 'gastos'))}
    <p class="cats-ficha__sub">Tiene ${_esc(textoUsos(usos))}. Ninguno se borra: elige qué hacer con ellos.</p>
    <form id="form-cat-borrar" class="cats-ficha" novalidate data-id="${_esc(c.id)}">
      <div class="form-group">
        <label for="cat-borrar-destino" class="label">Pasarlos a</label>
        <select id="cat-borrar-destino" name="destino" class="input select">${opciones}</select>
      </div>
      ${limite ? `<p class="form-hint" data-cat-limite data-monto="${_esc(f(limite.montoMensual))}">Su límite de ${_esc(f(limite.montoMensual))} pasa a la categoría que elijas, si esa no tiene uno.</p>` : ''}
      <div class="modal__footer modal__footer--principal cats-ficha__pie">
        <button type="submit" class="btn btn-primary">Pasarlos y borrar ${_esc(c.nombre)}</button>
        <button type="button" class="btn btn-secondary" data-action="categoria-propia-archivar" data-id="${_esc(c.id)}">${icon('archive')}Mejor archivarla</button>
      </div>
    </form>`;
}
